#!/usr/bin/env python3
"""Integration tests for Veil's zero-storage HTTP + WebSocket relay server."""

import base64
import hashlib
import json
import os
import socket
import struct
import threading
import time
import unittest
import urllib.request

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import dev_server


def ws_connect(host, port, path):
    sock = socket.create_connection((host, port), timeout=5)
    key = base64.b64encode(os.urandom(16)).decode("ascii")
    req = (
        f"GET {path} HTTP/1.1\r\n"
        f"Host: {host}:{port}\r\n"
        f"Upgrade: websocket\r\n"
        f"Connection: Upgrade\r\n"
        f"Sec-WebSocket-Key: {key}\r\n"
        f"Sec-WebSocket-Version: 13\r\n\r\n"
    )
    sock.sendall(req.encode("ascii"))
    buf = b""
    while b"\r\n\r\n" not in buf:
        ch = sock.recv(1)
        if not ch:
            break
        buf += ch
    assert b"101 Switching Protocols" in buf, f"Handshake failed: {buf!r}"
    return sock


def ws_send_json(sock, obj):
    payload = json.dumps(obj).encode("utf-8")
    mask = os.urandom(4)
    header = bytearray([0x81])
    n = len(payload)
    if n < 126:
        header.append(0x80 | n)
    elif n < 65536:
        header.append(0x80 | 126)
        header.extend(struct.pack("!H", n))
    else:
        header.append(0x80 | 127)
        header.extend(struct.pack("!Q", n))
    header.extend(mask)
    masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
    sock.sendall(bytes(header) + masked)


def ws_recv_json(sock):
    op, data = dev_server.ws_read_frame(sock)
    assert op == 0x01, f"Expected text frame, got {op}"
    return json.loads(data.decode("utf-8"))


class VeilServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = dev_server.ThreadingHTTPServer(("127.0.0.1", 0), dev_server.VeilHandler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def test_security_headers_and_static_assets(self):
        for path in ["/", "/styles.css", "/manifest.webmanifest", "/sw.js", "/js/jsqr.js", "/js/app.js", "/js/crypto.js", "/js/native.js", "/js/vault.js", "/js/qr.js", "/js/webrtc.js", "/js/games/catalog.js", "/js/games/client.js", "/js/games/ui_lobby.js", "/js/games/ui_play.js", "/health"]:
            with urllib.request.urlopen(f"http://127.0.0.1:{self.port}{path}") as resp:
                self.assertEqual(resp.status, 200)
                self.assertIn("default-src 'self'", resp.headers.get("Content-Security-Policy", ""))
                self.assertIn("script-src 'self'", resp.headers.get("Content-Security-Policy", ""))
                if path.endswith(".css"):
                    self.assertIn("text/css", resp.headers.get("Content-Type", ""))
                if path.endswith(".js"):
                    self.assertIn("javascript", resp.headers.get("Content-Type", ""))
                self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")
                self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")
                self.assertEqual(resp.headers.get("Referrer-Policy"), "no-referrer")

    def test_invalid_room_hash_rejected(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(f"http://127.0.0.1:{self.port}/ws/not-a-valid-hash?peer=alice123")
        self.assertEqual(ctx.exception.code, 400)

    def test_stateless_encrypted_relay_between_two_peers(self):
        room_hash = hashlib.sha256(b"test-room-pair").hexdigest()
        s1 = ws_connect("127.0.0.1", self.port, f"/ws/{room_hash}?peer=alice_01")
        try:
            peers1 = ws_recv_json(s1)
            self.assertEqual(peers1["type"], "peers")
            self.assertEqual(peers1["peers"], ["alice_01"])

            s2 = ws_connect("127.0.0.1", self.port, f"/ws/{room_hash}?peer=bob_02")
            try:
                peers1_b = ws_recv_json(s1)
                peers2 = ws_recv_json(s2)
                self.assertEqual(sorted(peers1_b["peers"]), ["alice_01", "bob_02"])
                self.assertEqual(sorted(peers2["peers"]), ["alice_01", "bob_02"])

                opaque_cipher = {"iv": "abc123", "ct": "deadbeef" * 8}
                ws_send_json(s1, {"type": "relay", "payload": opaque_cipher})
                relayed = ws_recv_json(s2)
                self.assertEqual(relayed["type"], "relay")
                self.assertEqual(relayed["from"], "alice_01")
                self.assertEqual(relayed["payload"], opaque_cipher)

                ws_send_json(s2, {"type": "ping"})
                pong = ws_recv_json(s2)
                self.assertEqual(pong["type"], "pong")
            finally:
                s2.close()
            time.sleep(0.05)
        finally:
            s1.close()

    def test_offline_blind_queue_delivers_once(self):
        room_hash = hashlib.sha256(b"offline-queue-pair").hexdigest()
        opaque_cipher = {"iv": "xyz987", "ct": "feedface" * 6}

        # Alice connects while Bob is closed/offline and sends a queued ciphertext
        s_alice = ws_connect("127.0.0.1", self.port, f"/ws/{room_hash}?peer=alice_01")
        try:
            peers_a = ws_recv_json(s_alice)
            self.assertEqual(peers_a["peers"], ["alice_01"])
            ws_send_json(s_alice, {"type": "relay", "queue": True, "payload": opaque_cipher})
            time.sleep(0.05)
        finally:
            # Alice disconnects BEFORE Bob opens the app
            s_alice.close()
        time.sleep(0.05)

        # Bob opens the app later and should receive peers + queued encrypted envelope
        s_bob = ws_connect("127.0.0.1", self.port, f"/ws/{room_hash}?peer=bob_02")
        try:
            peers_b = ws_recv_json(s_bob)
            self.assertEqual(peers_b["type"], "peers")
            queued = ws_recv_json(s_bob)
            self.assertEqual(queued["type"], "relay")
            self.assertEqual(queued["from"], "alice_01")
            self.assertEqual(queued["payload"], opaque_cipher)
        finally:
            s_bob.close()
        time.sleep(0.05)

        # Reconnecting again must NOT deliver duplicate queued messages
        s_bob2 = ws_connect("127.0.0.1", self.port, f"/ws/{room_hash}?peer=bob_02")
        try:
            peers_b2 = ws_recv_json(s_bob2)
            self.assertEqual(peers_b2["type"], "peers")
            ws_send_json(s_bob2, {"type": "ping"})
            pong = ws_recv_json(s_bob2)
            self.assertEqual(pong["type"], "pong")
        finally:
            s_bob2.close()

    def test_game_ws_multiplayer_and_auth_enforcement(self):
        import subprocess
        script = r"""
import crypto from "crypto";
function gen(label) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pubJwk = publicKey.export({ format: "jwk" });
  const privJwk = privateKey.export({ format: "jwk" });
  const canon = `${pubJwk.crv}:${pubJwk.x}:${pubJwk.y}`;
  const fp = crypto.createHash("sha256").update(canon).digest("hex").slice(0, 8).toUpperCase();
  return { label, playerId: `gp_${fp}`, pubJwk, privJwk };
}
async function signAuth(idObj, roomHash, partnerId, nonce) {
  const key = await globalThis.crypto.subtle.importKey("jwk", idObj.privJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const msg = new TextEncoder().encode(`hussh-game-auth-v1:${roomHash}:${idObj.playerId}:${partnerId}:${nonce}`);
  const sig = await globalThis.crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, msg);
  return Buffer.from(sig).toString("base64");
}
const p1 = gen("A");
const p2 = gen("B");
const p3 = gen("Eve");
const roomHash = crypto.createHash("sha256").update("e2e-couple-game").digest("hex");
console.log(JSON.stringify({ p1, p2, p3, roomHash }));
"""
        info = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script], text=True))
        room_hash = info["roomHash"]

        def sign_proof(id_obj, partner_id, nonce):
            helper = """
import crypto from "crypto";
const d = JSON.parse(process.argv[1]);
const key = await globalThis.crypto.subtle.importKey("jwk", d.privJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
const msg = new TextEncoder().encode(`hussh-game-auth-v1:${d.roomHash}:${d.playerId}:${d.partnerId}:${d.nonce}`);
const sig = await globalThis.crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, msg);
process.stdout.write(Buffer.from(sig).toString("base64"));
"""
            payload = json.dumps({
                "privJwk": id_obj["privJwk"],
                "roomHash": room_hash,
                "playerId": id_obj["playerId"],
                "partnerId": partner_id,
                "nonce": nonce,
            })
            return subprocess.check_output(["node", "--input-type=module", "-e", helper, payload], text=True)

        s1 = ws_connect("127.0.0.1", self.port, f"/game-ws/{room_hash}")
        s2 = ws_connect("127.0.0.1", self.port, f"/game-ws/{room_hash}")
        s3 = ws_connect("127.0.0.1", self.port, f"/game-ws/{room_hash}")
        try:
            c1 = ws_recv_json(s1)
            c2 = ws_recv_json(s2)
            c3 = ws_recv_json(s3)
            self.assertEqual(c1["type"], "game:challenge")

            ws_send_json(s1, {
                "type": "game:auth",
                "playerId": info["p1"]["playerId"],
                "partnerId": info["p2"]["playerId"],
                "displayName": "Ayan",
                "ecdsaPubJwk": info["p1"]["pubJwk"],
                "sig": sign_proof(info["p1"], info["p2"]["playerId"], c1["nonce"]),
            })
            st1 = ws_recv_json(s1)
            self.assertEqual(st1["type"], "game:state")

            ws_send_json(s2, {
                "type": "game:auth",
                "playerId": info["p2"]["playerId"],
                "partnerId": info["p1"]["playerId"],
                "displayName": "Reshu",
                "ecdsaPubJwk": info["p2"]["pubJwk"],
                "sig": sign_proof(info["p2"], info["p1"]["playerId"], c2["nonce"]),
            })
            _ = ws_recv_json(s1)
            st2 = ws_recv_json(s2)
            self.assertEqual(st2["type"], "game:state")

            # Unauthorized 3rd user must be rejected!
            ws_send_json(s3, {
                "type": "game:auth",
                "playerId": info["p3"]["playerId"],
                "partnerId": info["p1"]["playerId"],
                "displayName": "Eve",
                "ecdsaPubJwk": info["p3"]["pubJwk"],
                "sig": sign_proof(info["p3"], info["p1"]["playerId"], c3["nonce"]),
            })
            err3 = ws_recv_json(s3)
            self.assertEqual(err3["type"], "game:error")

            # Partner 1 invites Partner 2 to Tic-Tac-Toe, Partner 2 accepts, plays full round
            ws_send_json(s1, {"type": "game:create-invite", "gameType": "tic-tac-toe", "settings": {"bestOf": 1}})
            inv1 = ws_recv_json(s1)
            if inv1["type"] == "game:invite-created":
                inv1 = ws_recv_json(s1)
            inv2 = ws_recv_json(s2)
            sess_id = inv2["activeSession"]["id"]
            self.assertEqual(inv2["activeSession"]["status"], "invited")

            ws_send_json(s2, {"type": "game:respond-invite", "sessionId": sess_id, "accept": True})
            _ = ws_recv_json(s1)
            st_active = ws_recv_json(s2)
            self.assertEqual(st_active["activeSession"]["status"], "active")
        finally:
            s1.close()
            s2.close()
            s3.close()


if __name__ == "__main__":
    unittest.main()
