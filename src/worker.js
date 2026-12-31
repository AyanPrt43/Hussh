import { DurableObject } from "cloudflare:workers";
import {
  CoupleGameRoomEngine,
  sanitizeSessionForViewer,
  verifyGameAuthProof
} from "./games_engine.js";

const MAX_FRAME_BYTES = 4 * 1024 * 1024;
const MAX_QUEUE_ITEMS = 4000;
const MAX_QUEUE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ROOM_HASH_RE = /^[a-f0-9]{64}$/;
const PEER_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

const SECURITY_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    "connect-src 'self' https://veil-chat.ayanpratap5.workers.dev wss: ws:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'none'"
  ].join("; "),
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(self), display-capture=(self)"
};

const OTA_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400"
};

function withSecurityHeaders(response, { allowCors = false, noStore = false } = {}) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  if (allowCors) {
    for (const [k, v] of Object.entries(OTA_CORS_HEADERS)) {
      headers.set(k, v);
    }
  }
  if (noStore) {
    headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

/**
 * WebSocket signaling & blind encrypted-envelope relay.
 * Holds only unreadable E2EE ciphertext envelopes temporarily when a recipient
 * is offline, flushing and deleting them immediately upon reconnect.
 */
export class VeilRelayRoom extends DurableObject {
  runSerialized(fn) {
    const next = (this._queueLock || Promise.resolve()).then(fn, fn);
    this._queueLock = next.catch(() => {});
    return next;
  }

  async flushQueued(ws, peerId, peekOnly = false) {
    return this.runSerialized(async () => {
      const map = await this.ctx.storage.list({ prefix: "q:" });
      if (!map || map.size === 0) return;

      const cutoff = Date.now() - MAX_QUEUE_TTL_MS;
      const toDelete = [];

      for (const [key, item] of map.entries()) {
        if (!item || !item.ts || item.ts < cutoff) {
          toDelete.push(key);
          continue;
        }
        const isTarget = item.from !== peerId && (!item.to || item.to === peerId);
        if (!isTarget) continue;
        try {
          ws.send(JSON.stringify({
            type: "relay",
            from: item.from,
            to: item.to || undefined,
            queued: true,
            payload: item.payload
          }));
          if (!peekOnly) {
            toDelete.push(key);
          }
        } catch {
          // Stop flushing if socket drops mid-delivery
          break;
        }
      }

      if (toDelete.length > 0) {
        await this.ctx.storage.delete(toDelete);
      }
    });
  }

  async enqueueBlindEnvelope(fromPeerId, toPeerId, payload) {
    if (JSON.stringify(payload).length > 1800000) return;
    return this.runSerialized(async () => {
      const now = Date.now();
      const cutoff = now - MAX_QUEUE_TTL_MS;
      const existing = await this.ctx.storage.list({ prefix: "q:" });
      const expiredKeys = [];
      const activeKeys = [];
      for (const [key, item] of existing.entries()) {
        if (!item || !item.ts || item.ts < cutoff) {
          expiredKeys.push(key);
        } else {
          activeKeys.push(key);
        }
      }
      if (activeKeys.length >= MAX_QUEUE_ITEMS) {
        expiredKeys.push(...activeKeys.slice(0, activeKeys.length - MAX_QUEUE_ITEMS + 1));
      }
      if (expiredKeys.length > 0) {
        await this.ctx.storage.delete(expiredKeys);
      }
      this._qSeq = (this._qSeq || 0) + 1;
      const seq = String(this._qSeq % 1000000).padStart(6, "0");
      const rand = Math.random().toString(36).slice(2, 6);
      const key = `q:${String(now).padStart(14, "0")}_${seq}_${rand}`;
      try {
        await this.ctx.storage.put(key, {
          from: fromPeerId,
          to: typeof toPeerId === "string" ? toPeerId : null,
          payload,
          ts: now
        });
      } catch {
        // Skip oversized single unchunked item without crashing queue loop
      }
    });
  }

  async ensureGameEngine(gameRoomHash) {
    if (this._gameEngine && this._gameEngine.roomHash === gameRoomHash) {
      return this._gameEngine;
    }
    const engine = new CoupleGameRoomEngine(gameRoomHash);
    const snap = await this.ctx.storage.get("g:snap");
    if (snap) {
      engine.importSnapshot(snap);
    }
    this._gameEngine = engine;
    return engine;
  }

  async saveGameSnapshot(engine) {
    await this.ctx.storage.put("g:snap", engine.exportSnapshot());
  }

  getGameOnlinePlayers() {
    const set = new Set();
    for (const sock of this.ctx.getWebSockets()) {
      const m = sock.deserializeAttachment();
      if (m && m.mode === "game" && m.authed && m.playerId) {
        set.add(m.playerId);
      }
    }
    return Array.from(set);
  }

  broadcastGameState(engine, eventType = "game:state", extra = {}) {
    const onlinePlayerIds = this.getGameOnlinePlayers();
    for (const sock of this.ctx.getWebSockets()) {
      const m = sock.deserializeAttachment();
      if (!m || m.mode !== "game" || !m.authed || !m.playerId) continue;
      try {
        sock.send(
          JSON.stringify({
            type: eventType,
            ...engine.getStateForViewer(m.playerId),
            onlinePlayerIds,
            ...extra
          })
        );
      } catch {
        // Ignore stale socket
      }
    }
  }

  async handleGameWebSocketFetch(request, gameRoomHash) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const nonce = crypto.randomUUID();

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      mode: "game",
      gameRoomHash,
      nonce,
      authed: false,
      playerId: "",
      partnerId: "",
      deviceId: "",
      displayName: ""
    });

    try {
      server.send(JSON.stringify({ type: "game:challenge", nonce }));
    } catch {}
    return new Response(null, { status: 101, webSocket: client });
  }

  async handleGameMessage(ws, meta, msg) {
    if (!msg || typeof msg.type !== "string") return;

    if (msg.type === "game:auth") {
      const playerId = String(msg.playerId || "");
      const partnerId = String(msg.partnerId || "");
      const deviceId = String(msg.deviceId || "");
      const displayName = String(msg.displayName || "Partner");
      const okSig = await verifyGameAuthProof({
        roomHash: meta.gameRoomHash,
        playerId,
        partnerId,
        nonce: meta.nonce,
        ecdsaPubJwk: msg.ecdsaPubJwk,
        sigB64: msg.sig
      });
      if (!okSig) {
        try {
          ws.send(JSON.stringify({ type: "game:error", error: "Game authentication failed." }));
          ws.close(4003, "Auth failed");
        } catch {}
        return;
      }

      await this.runSerialized(async () => {
        const engine = await this.ensureGameEngine(meta.gameRoomHash);
        const bind = engine.bindAndAuthorizePlayer({ playerId, partnerId, displayName });
        if (!bind.ok) {
          try {
            ws.send(JSON.stringify({ type: "game:error", error: bind.error }));
            ws.close(4003, "Unauthorized");
          } catch {}
          return;
        }
        const nextMeta = { ...meta, authed: true, playerId, partnerId, deviceId, displayName };
        ws.serializeAttachment(nextMeta);
        await this.saveGameSnapshot(engine);
        this.broadcastGameState(engine, "game:state", { authed: true });
      });
      return;
    }

    if (!meta.authed || !meta.playerId) {
      try {
        ws.send(JSON.stringify({ type: "game:error", error: "Authenticate before sending game actions." }));
      } catch {}
      return;
    }

    await this.runSerialized(async () => {
      const engine = await this.ensureGameEngine(meta.gameRoomHash);
      let res = null;
      let shouldBroadcast = false;

      if (msg.type === "game:sync-state") {
        const expired = engine.expireStaleSessions();
        if (expired) await this.saveGameSnapshot(engine);
        try {
          ws.send(
            JSON.stringify({
              type: "game:state",
              ...engine.getStateForViewer(meta.playerId),
              onlinePlayerIds: this.getGameOnlinePlayers()
            })
          );
        } catch {}
        return;
      } else if (msg.type === "game:create-invite") {
        res = engine.createInvite({
          hostId: meta.playerId,
          gameType: msg.gameType,
          settings: msg.settings || {}
        });
        shouldBroadcast = res.ok;
      } else if (msg.type === "game:respond-invite") {
        res = engine.respondInvite({
          sessionId: msg.sessionId,
          playerId: meta.playerId,
          accept: Boolean(msg.accept)
        });
        shouldBroadcast = res.ok;
      } else if (msg.type === "game:action") {
        res = engine.applyAction({
          sessionId: msg.sessionId,
          playerId: meta.playerId,
          actionType: msg.actionType,
          payload: msg.payload || {},
          actionId: String(msg.actionId || "")
        });
        shouldBroadcast = res.ok && !res.duplicate;
      } else if (msg.type === "game:rematch") {
        res = engine.rematch({
          oldSessionId: msg.oldSessionId,
          hostId: meta.playerId
        });
        shouldBroadcast = res.ok;
      } else if (msg.type === "game:toggle-fav") {
        res = engine.toggleFavourite({
          playerId: meta.playerId,
          gameType: msg.gameType
        });
        if (res.ok) {
          await this.saveGameSnapshot(engine);
          try {
            ws.send(
              JSON.stringify({
                type: "game:state",
                ...engine.getStateForViewer(meta.playerId),
                onlinePlayerIds: this.getGameOnlinePlayers()
              })
            );
          } catch {}
        }
        return;
      } else {
        return;
      }

      if (!res?.ok) {
        try {
          ws.send(JSON.stringify({ type: "game:error", error: res?.error || "Invalid game request." }));
        } catch {}
        return;
      }

      if (shouldBroadcast) {
        await this.saveGameSnapshot(engine);
        this.broadcastGameState(engine, "game:state");
        if (msg.type === "game:create-invite" && res.session) {
          try {
            ws.send(
              JSON.stringify({
                type: "game:invite-created",
                session: sanitizeSessionForViewer(res.session, meta.playerId),
                deduped: Boolean(res.deduped)
              })
            );
          } catch {}
        }
      }
    });
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/game-ws/")) {
      const gameRoomHash = url.pathname.slice(9);
      return this.handleGameWebSocketFetch(request, gameRoomHash);
    }

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const peerId = url.searchParams.get("peer") || "";
    const bgOnly = url.searchParams.get("bg") === "1";
    if (!PEER_ID_RE.test(peerId)) {
      return new Response("Invalid peer identifier", { status: 400 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ peerId, bgOnly });

    if (!bgOnly) {
      this.broadcastPeers();
    }
    await this.flushQueued(server, peerId, bgOnly);

    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastPeers() {
    const sockets = this.ctx.getWebSockets();
    const peerIds = [];
    for (const ws of sockets) {
      const meta = ws.deserializeAttachment();
      if (meta && meta.peerId && !meta.bgOnly) peerIds.push(meta.peerId);
    }
    const payload = JSON.stringify({ type: "peers", peers: peerIds });
    for (const ws of sockets) {
      const meta = ws.deserializeAttachment();
      if (meta && meta.bgOnly) continue;
      try {
        ws.send(payload);
      } catch {
        // Ignore stale socket during disconnect cleanup
      }
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MAX_FRAME_BYTES) {
      return;
    }

    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg && msg.type === "ping") {
      try {
        ws.send(JSON.stringify({ type: "pong" }));
      } catch {
        // Ignore closed socket
      }
      return;
    }

    const sender = ws.deserializeAttachment();
    if (!sender) return;
    if (sender.mode === "game") {
      await this.handleGameMessage(ws, sender, msg);
      return;
    }
    if (!sender.peerId) return;

    const envelope = JSON.stringify({
      type: "relay",
      from: sender.peerId,
      to: typeof msg.to === "string" ? msg.to : undefined,
      payload: msg.payload
    });

    let delivered = 0;
    for (const target of this.ctx.getWebSockets()) {
      if (target === ws) continue;
      const targetMeta = target.deserializeAttachment();
      if (!targetMeta || targetMeta.peerId === sender.peerId) continue;
      if (msg.to && targetMeta.peerId !== msg.to) continue;
      try {
        target.send(envelope);
        if (!targetMeta.bgOnly) {
          delivered += 1;
        }
      } catch {
        // Ignore dead socket
      }
    }

    if (delivered === 0 && msg.queue === true && msg.payload !== undefined) {
      await this.enqueueBlindEnvelope(sender.peerId, msg.to, msg.payload);
    }
  }

  async webSocketClose(ws) {
    const meta = ws.deserializeAttachment();
    try {
      ws.close();
    } catch {
      // Already closed
    }
    if (meta?.mode === "game") {
      if (meta.authed) {
        await this.runSerialized(async () => {
          const engine = await this.ensureGameEngine(meta.gameRoomHash);
          this.broadcastGameState(engine, "game:state");
        });
      }
      return;
    }
    if (!meta || !meta.bgOnly) {
      this.broadcastPeers();
    }
  }

  async webSocketError(ws) {
    const meta = ws.deserializeAttachment();
    try {
      ws.close(1011, "Socket error");
    } catch {
      // Already closed
    }
    if (meta?.mode === "game") {
      if (meta.authed) {
        await this.runSerialized(async () => {
          const engine = await this.ensureGameEngine(meta.gameRoomHash);
          this.broadcastGameState(engine, "game:state");
        });
      }
      return;
    }
    if (!meta || !meta.bgOnly) {
      this.broadcastPeers();
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/game-ws/")) {
      const roomHash = url.pathname.slice(9);
      if (!ROOM_HASH_RE.test(roomHash)) {
        return withSecurityHeaders(new Response("Invalid game room hash", { status: 400 }));
      }
      const id = env.RELAY_ROOM.idFromName(`game_${roomHash}`);
      const stub = env.RELAY_ROOM.get(id);
      return stub.fetch(request);
    }

    if (url.pathname.startsWith("/ws/")) {
      const roomHash = url.pathname.slice(4);
      if (!ROOM_HASH_RE.test(roomHash)) {
        return withSecurityHeaders(new Response("Invalid channel hash", { status: 400 }));
      }
      const id = env.RELAY_ROOM.idFromName(roomHash);
      const stub = env.RELAY_ROOM.get(id);
      return stub.fetch(request);
    }

    const isOta = url.pathname.startsWith("/ota/");
    const isTranscribe = url.pathname === "/api/transcribe";
    if (request.method === "OPTIONS" && (isOta || isTranscribe || url.pathname === "/health")) {
      return withSecurityHeaders(new Response(null, { status: 204 }), { allowCors: true, noStore: true });
    }

    if (isTranscribe && request.method === "POST") {
      if (!env.AI) {
        return withSecurityHeaders(
          new Response(JSON.stringify({ ok: false, error: "AI transcription binding not configured" }), {
            status: 503,
            headers: { "Content-Type": "application/json" }
          }),
          { allowCors: true, noStore: true }
        );
      }
      try {
        let bytes = null;
        const ctype = (request.headers.get("Content-Type") || "").toLowerCase();
        if (ctype.includes("application/json")) {
          const body = await request.json();
          const rawB64 = String(body?.audioBase64 || "").replace(/^data:[^,]+,/, "");
          if (rawB64) {
            const bin = atob(rawB64);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
            bytes = arr;
          }
        } else {
          const buf = await request.arrayBuffer();
          bytes = new Uint8Array(buf);
        }
        if (!bytes || bytes.length < 64 || bytes.length > MAX_FRAME_BYTES) {
          return withSecurityHeaders(
            new Response(JSON.stringify({ ok: false, error: "Invalid audio payload" }), {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }),
            { allowCors: true, noStore: true }
          );
        }
        let base64Audio = "";
        for (let i = 0; i < bytes.length; i += 0x8000) {
          base64Audio += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        base64Audio = btoa(base64Audio);

        let res = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
          audio: base64Audio,
          task: "transcribe"
        }).catch(() => null);
        if (!res || typeof res.text !== "string" || !res.text.trim()) {
          res = await env.AI.run("@cf/openai/whisper", {
            audio: Array.from(bytes)
          }).catch(() => null);
        }
        const originalText = String(res?.text || "").trim();
        let text = originalText;
        const detectedLang = String(res?.transcription_info?.language || res?.language || res?.detected_language || "").trim();
        const hasNonLatin = /[^\u0000-\u024F\s.,!?'"():;\-0-9]/.test(text);
        const likelyHinglish = /\b(bhai|kaise|kya|hai|hain|haan|nahi|tum|aap|mera|meri|tere|karo|raha|rha|hoon|hu|acha|accha|theek|thik|bolo|suno|kahan|kab|kyu|kyun|yaar|yrr|mast|batao|banao|jaldi|chalo|abhi|baad|kal|aaj)\b/i.test(text);
        if (text && (hasNonLatin || likelyHinglish || (detectedLang && !/^en/i.test(detectedLang)))) {
          let translated = "";
          try {
            const llm = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
              messages: [
                {
                  role: "system",
                  content: "You are a precise voice-note translator. Translate the given spoken transcript (including Hindi, Devanagari, Hinglish, Urdu, or any language) into clear, natural English. If it is already in English, output it cleanly in English. Output ONLY the English text with no quotes or commentary."
                },
                {
                  role: "user",
                  content: text
                }
              ],
              max_tokens: 256,
              temperature: 0.1
            });
            translated = String(llm?.response || llm?.result?.response || "").trim();
          } catch {}
          if (!translated && hasNonLatin) {
            try {
              const srcLang = detectedLang && detectedLang.length <= 5 ? detectedLang.toLowerCase() : "hi";
              const tr = await env.AI.run("@cf/meta/m2m100-1.2b", {
                text,
                source_lang: srcLang,
                target_lang: "en"
              });
              if (tr?.translated_text) translated = String(tr.translated_text).trim();
            } catch {}
          }
          if (translated) text = translated;
        }
        return withSecurityHeaders(
          new Response(JSON.stringify({ ok: true, text, originalText, language: detectedLang || "auto" }), {
            headers: { "Content-Type": "application/json" }
          }),
          { allowCors: true, noStore: true }
        );
      } catch (err) {
        return withSecurityHeaders(
          new Response(JSON.stringify({ ok: false, error: err?.message || "Transcription failed" }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          }),
          { allowCors: true, noStore: true }
        );
      }
    }

    if (url.pathname === "/health") {
      return withSecurityHeaders(
        new Response(JSON.stringify({ ok: true, storage: "zero" }), {
          headers: { "Content-Type": "application/json" }
        }),
        { allowCors: true, noStore: true }
      );
    }

    const assetRes = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetRes, {
      allowCors: isOta,
      noStore: isOta
    });
  }
};
