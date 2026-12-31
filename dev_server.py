#!/usr/bin/env python3
"""Zero-dependency local development server for Veil.

Serves static files from ./public with the same strict security headers as
Cloudflare Workers, and provides an in-memory stateless WebSocket relay at
/ws/<64-hex-room-hash>?peer=<peerId> implementing RFC 6455.
"""

import base64
import hashlib
import http.server
import json
import mimetypes
import os
import re
import socketserver
import struct
import subprocess
import threading
import time
import urllib.parse
import uuid

PORT = int(os.environ.get("PORT", "8787"))
HOST = os.environ.get("HOST", "0.0.0.0")
PUBLIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
MAX_FRAME_BYTES = 4 * 1024 * 1024
MAX_QUEUE_ITEMS = 200
MAX_QUEUE_TTL_SEC = 7 * 24 * 60 * 60

ROOM_HASH_RE = re.compile(r"^[a-f0-9]{64}$")
PEER_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{4,64}$")

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: blob:; "
        "media-src 'self' data: blob:; "
        "connect-src 'self' https://veil-chat.ayanpratap5.workers.dev wss: ws:; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'none'"
    ),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(self), display-capture=(self)",
}

ROOMS_LOCK = threading.Lock()
ROOMS = {}  # room_hash -> dict[handler, str(peer_id)]
OFFLINE_QUEUES = {}  # room_hash -> list[dict] (blind E2EE ciphertext envelopes deleted on delivery)
GAME_ROOMS_LOCK = threading.Lock()
GAME_ROOMS = {}  # room_hash -> dict[handler, dict(meta)]
_BRIDGE_LOCK = threading.Lock()
_BRIDGE_PROC = None
_BRIDGE_REQ_ID = 0


def call_game_bridge(payload):
    global _BRIDGE_PROC, _BRIDGE_REQ_ID
    bridge_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "scripts", "local-game-bridge.mjs")
    with _BRIDGE_LOCK:
        if _BRIDGE_PROC is None or _BRIDGE_PROC.poll() is not None:
            _BRIDGE_PROC = subprocess.Popen(
                ["node", bridge_path],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True,
                bufsize=1,
            )
        _BRIDGE_REQ_ID += 1
        req_id = _BRIDGE_REQ_ID
        req_obj = dict(payload)
        req_obj["reqId"] = req_id
        _BRIDGE_PROC.stdin.write(json.dumps(req_obj) + "\n")
        _BRIDGE_PROC.stdin.flush()
        line = _BRIDGE_PROC.stdout.readline()
        if not line:
            return {"ok": False, "error": "Game engine bridge closed"}
        return json.loads(line)


def recv_exact(sock, n):
    buf = bytearray()
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk:
            return None
        buf.extend(chunk)
    return bytes(buf)


def ws_encode_frame(opcode, payload_bytes):
    length = len(payload_bytes)
    header = bytearray([0x80 | opcode])
    if length < 126:
        header.append(length)
    elif length < 65536:
        header.append(126)
        header.extend(struct.pack("!H", length))
    else:
        header.append(127)
        header.extend(struct.pack("!Q", length))
    return bytes(header) + payload_bytes


def ws_read_frame(sock):
    head = recv_exact(sock, 2)
    if not head:
        return None, None
    b1, b2 = head[0], head[1]
    opcode = b1 & 0x0F
    masked = (b2 & 0x80) != 0
    length = b2 & 0x7F

    if length == 126:
        ext = recv_exact(sock, 2)
        if not ext:
            return None, None
        length = struct.unpack("!H", ext)[0]
    elif length == 127:
        ext = recv_exact(sock, 8)
        if not ext:
            return None, None
        length = struct.unpack("!Q", ext)[0]

    if length > MAX_FRAME_BYTES:
        return 0x08, b""

    mask_key = recv_exact(sock, 4) if masked else None
    if masked and not mask_key:
        return None, None

    payload = recv_exact(sock, length) if length > 0 else b""
    if payload is None:
        return None, None

    if masked and length > 0:
        payload = bytes(b ^ mask_key[i % 4] for i, b in enumerate(payload))

    return opcode, payload


class VeilHandler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        # Zero payload/room logging; log only minimal startup/errors if needed
        pass

    def send_security_headers(self):
        for k, v in SECURITY_HEADERS.items():
            self.send_header(k, v)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)

        if parsed.path.startswith("/game-ws/"):
            self.handle_game_websocket(parsed)
            return

        if parsed.path.startswith("/ws/"):
            self.handle_websocket(parsed)
            return

        if parsed.path == "/health":
            body = json.dumps({"ok": True, "storage": "zero"}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_security_headers()
            self.end_headers()
            self.wfile.write(body)
            return

        rel = parsed.path.lstrip("/") or "index.html"
        safe_path = os.path.normpath(os.path.join(PUBLIC_DIR, rel))
        if not safe_path.startswith(PUBLIC_DIR) or not os.path.isfile(safe_path):
            # SPA fallback to index.html for unknown non-asset paths
            if "." not in os.path.basename(rel):
                safe_path = os.path.join(PUBLIC_DIR, "index.html")
            else:
                self.send_response(404)
                self.send_header("Content-Length", "0")
                self.send_security_headers()
                self.end_headers()
                return

        ctype, _ = mimetypes.guess_type(safe_path)
        ext = os.path.splitext(safe_path)[1].lower()
        explicit_types = {
            ".html": "text/html; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".svg": "image/svg+xml",
            ".json": "application/json; charset=utf-8",
            ".webmanifest": "application/manifest+json; charset=utf-8",
        }
        if ext in explicit_types:
            ctype = explicit_types[ext]
        with open(safe_path, "rb") as f:
            data = f.read()

        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.send_security_headers()
        self.end_headers()
        self.wfile.write(data)

    def send_ws_json(self, obj):
        frame = ws_encode_frame(0x01, json.dumps(obj).encode("utf-8"))
        with self._send_lock:
            self.connection.sendall(frame)

    def broadcast_peers(self, room_hash):
        with ROOMS_LOCK:
            room = ROOMS.get(room_hash, {})
            peers = list(room.values())
            targets = list(room.keys())
        for h in targets:
            try:
                h.send_ws_json({"type": "peers", "peers": peers})
            except OSError:
                pass

    def handle_game_websocket(self, parsed):
        room_hash = parsed.path[9:]
        if not ROOM_HASH_RE.match(room_hash):
            self.send_response(400)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        key = self.headers.get("Sec-WebSocket-Key")
        if not key or self.headers.get("Upgrade", "").lower() != "websocket":
            self.send_response(426)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        accept = base64.b64encode(
            hashlib.sha1((key.strip() + WS_GUID).encode("utf-8")).digest()
        ).decode("ascii")
        self.send_response(101, "Switching Protocols")
        self.send_header("Upgrade", "websocket")
        self.send_header("Connection", "Upgrade")
        self.send_header("Sec-WebSocket-Accept", accept)
        self.end_headers()

        self._send_lock = threading.Lock()
        nonce = str(uuid.uuid4())
        meta = {"nonce": nonce, "authed": False, "playerId": "", "partnerId": "", "displayName": ""}
        with GAME_ROOMS_LOCK:
            GAME_ROOMS.setdefault(room_hash, {})[self] = meta

        try:
            self.send_ws_json({"type": "game:challenge", "nonce": nonce})
            while True:
                opcode, payload = ws_read_frame(self.connection)
                if opcode is None or opcode == 0x08:
                    break
                if opcode == 0x09:
                    with self._send_lock:
                        self.connection.sendall(ws_encode_frame(0x0A, payload))
                    continue
                if opcode != 0x01:
                    continue
                try:
                    msg = json.loads(payload.decode("utf-8"))
                except Exception:
                    continue

                with GAME_ROOMS_LOCK:
                    room = GAME_ROOMS.get(room_hash, {})
                    online_ids = list({m["playerId"] for m in room.values() if m.get("authed") and m.get("playerId")})

                if msg.get("type") == "game:auth":
                    pid = str(msg.get("playerId") or "")
                    part_id = str(msg.get("partnerId") or "")
                    dname = str(msg.get("displayName") or "Partner")
                    viewers = list(set(online_ids + [pid]))
                    online_with_self = list(set(online_ids + [pid]))
                    res = call_game_bridge({
                        "op": "auth",
                        "roomHash": room_hash,
                        "playerId": pid,
                        "partnerId": part_id,
                        "displayName": dname,
                        "nonce": nonce,
                        "ecdsaPubJwk": msg.get("ecdsaPubJwk"),
                        "sig": msg.get("sig"),
                        "onlinePlayerIds": online_with_self,
                        "viewers": viewers,
                    })
                    if not res.get("ok"):
                        self.send_ws_json({"type": "game:error", "error": res.get("error", "Auth failed")})
                        break
                    meta["authed"] = True
                    meta["playerId"] = pid
                    meta["partnerId"] = part_id
                    meta["displayName"] = dname
                    with GAME_ROOMS_LOCK:
                        targets = list(GAME_ROOMS.get(room_hash, {}).items())
                    for sock_h, sock_meta in targets:
                        if sock_meta.get("authed") and sock_meta.get("playerId") in res.get("perViewer", {}):
                            try:
                                sock_h.send_ws_json(res["perViewer"][sock_meta["playerId"]])
                            except OSError:
                                pass
                    continue

                if not meta.get("authed"):
                    self.send_ws_json({"type": "game:error", "error": "Authenticate first."})
                    continue

                with GAME_ROOMS_LOCK:
                    room = GAME_ROOMS.get(room_hash, {})
                    viewers = list({m["playerId"] for m in room.values() if m.get("authed") and m.get("playerId")})

                res = call_game_bridge({
                    "op": "msg",
                    "roomHash": room_hash,
                    "playerId": meta["playerId"],
                    "msg": msg,
                    "onlinePlayerIds": viewers,
                    "viewers": viewers,
                })
                if not res.get("ok"):
                    self.send_ws_json({"type": "game:error", "error": res.get("error", "Invalid action")})
                    continue
                per_viewer = res.get("perViewer") or {}
                if res.get("onlySender"):
                    if meta["playerId"] in per_viewer:
                        self.send_ws_json(per_viewer[meta["playerId"]])
                else:
                    with GAME_ROOMS_LOCK:
                        targets = list(GAME_ROOMS.get(room_hash, {}).items())
                    for sock_h, sock_meta in targets:
                        v_id = sock_meta.get("playerId")
                        if sock_meta.get("authed") and v_id in per_viewer:
                            try:
                                sock_h.send_ws_json(per_viewer[v_id])
                            except OSError:
                                pass
                if res.get("inviteCreated"):
                    self.send_ws_json(res["inviteCreated"])
        except OSError:
            pass
        finally:
            was_authed = meta.get("authed")
            with GAME_ROOMS_LOCK:
                room = GAME_ROOMS.get(room_hash)
                if room and self in room:
                    del room[self]
                    if not room:
                        del GAME_ROOMS[room_hash]
                rem_targets = list(GAME_ROOMS.get(room_hash, {}).items())
                rem_ids = list({m["playerId"] for _, m in rem_targets if m.get("authed") and m.get("playerId")})
            if was_authed and rem_targets:
                res = call_game_bridge({
                    "op": "presence",
                    "roomHash": room_hash,
                    "onlinePlayerIds": rem_ids,
                    "viewers": rem_ids,
                })
                per_viewer = res.get("perViewer") or {}
                for sock_h, sock_meta in rem_targets:
                    v_id = sock_meta.get("playerId")
                    if sock_meta.get("authed") and v_id in per_viewer:
                        try:
                            sock_h.send_ws_json(per_viewer[v_id])
                        except OSError:
                            pass

    def handle_websocket(self, parsed):
        room_hash = parsed.path[4:]
        qs = urllib.parse.parse_qs(parsed.query)
        peer_id = (qs.get("peer") or [""])[0]

        if not ROOM_HASH_RE.match(room_hash) or not PEER_ID_RE.match(peer_id):
            self.send_response(400)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        key = self.headers.get("Sec-WebSocket-Key")
        if not key or self.headers.get("Upgrade", "").lower() != "websocket":
            self.send_response(426)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        accept = base64.b64encode(
            hashlib.sha1((key.strip() + WS_GUID).encode("utf-8")).digest()
        ).decode("ascii")

        self.send_response(101, "Switching Protocols")
        self.send_header("Upgrade", "websocket")
        self.send_header("Connection", "Upgrade")
        self.send_header("Sec-WebSocket-Accept", accept)
        self.end_headers()

        self._send_lock = threading.Lock()
        with ROOMS_LOCK:
            ROOMS.setdefault(room_hash, {})[self] = peer_id

        self.broadcast_peers(room_hash)

        # Flush any blind encrypted messages queued while this peer was offline
        to_deliver = []
        with ROOMS_LOCK:
            queue = OFFLINE_QUEUES.get(room_hash)
            if queue:
                cutoff = time.time() - MAX_QUEUE_TTL_SEC
                remaining = []
                for item in queue:
                    if item.get("ts", 0) < cutoff:
                        continue
                    is_target = item.get("from") != peer_id and (not item.get("to") or item.get("to") == peer_id)
                    if is_target:
                        to_deliver.append(item)
                    else:
                        remaining.append(item)
                if remaining:
                    OFFLINE_QUEUES[room_hash] = remaining[-MAX_QUEUE_ITEMS:]
                else:
                    OFFLINE_QUEUES.pop(room_hash, None)

        for idx, item in enumerate(to_deliver):
            try:
                self.send_ws_json({
                    "type": "relay",
                    "from": item["from"],
                    "to": item["to"],
                    "payload": item["payload"],
                })
            except OSError:
                with ROOMS_LOCK:
                    q = OFFLINE_QUEUES.setdefault(room_hash, [])
                    OFFLINE_QUEUES[room_hash] = (to_deliver[idx:] + q)[-MAX_QUEUE_ITEMS:]
                break

        try:
            while True:
                opcode, payload = ws_read_frame(self.connection)
                if opcode is None or opcode == 0x08:
                    break
                if opcode == 0x09:  # Ping -> Pong
                    with self._send_lock:
                        self.connection.sendall(ws_encode_frame(0x0A, payload))
                    continue
                if opcode != 0x01:
                    continue

                try:
                    msg = json.loads(payload.decode("utf-8"))
                except Exception:
                    continue

                if msg.get("type") == "ping":
                    self.send_ws_json({"type": "pong"})
                    continue

                envelope = {
                    "type": "relay",
                    "from": peer_id,
                    "to": msg.get("to") if isinstance(msg.get("to"), str) else None,
                    "payload": msg.get("payload"),
                }

                with ROOMS_LOCK:
                    room = ROOMS.get(room_hash, {})
                    targets = [
                        h for h, pid in room.items()
                        if h is not self and pid != peer_id and (not envelope["to"] or pid == envelope["to"])
                    ]

                delivered = 0
                for t in targets:
                    try:
                        t.send_ws_json(envelope)
                        delivered += 1
                    except OSError:
                        pass

                if delivered == 0 and msg.get("queue") is True and msg.get("payload") is not None:
                    with ROOMS_LOCK:
                        cutoff = time.time() - MAX_QUEUE_TTL_SEC
                        q = [i for i in OFFLINE_QUEUES.get(room_hash, []) if i.get("ts", 0) >= cutoff]
                        q.append({
                            "from": peer_id,
                            "to": envelope["to"],
                            "payload": envelope["payload"],
                            "ts": time.time(),
                        })
                        OFFLINE_QUEUES[room_hash] = q[-MAX_QUEUE_ITEMS:]
        except OSError:
            pass
        finally:
            with ROOMS_LOCK:
                room = ROOMS.get(room_hash)
                if room and self in room:
                    del room[self]
                    if not room:
                        del ROOMS[room_hash]
            self.broadcast_peers(room_hash)


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), VeilHandler)
    print(f"Veil local server running at http://localhost:{PORT}")
    print("Zero-storage E2EE relay active at ws://localhost:{0}/ws/<roomHash>".format(PORT))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Veil server.")
        server.shutdown()
