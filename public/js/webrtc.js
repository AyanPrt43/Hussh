/**
 * Veil Encrypted Relay & Direct P2P WebRTC Manager
 * - Signaling & chat envelopes are AES-256-GCM encrypted on-device before leaving.
 * - Voice & Video calls run direct P2P over DTLS-SRTP, with optional Encoded Transforms
 *   frame-level E2EE when supported by the browser.
 */

import {
  encryptWithKey,
  decryptWithKey,
  derivePairSession,
  deriveSyncSession,
  generateIdentityKeys,
  signString,
  verifyString,
  sha256Hex
} from "./crypto.js";
import {
  getRelayWsBase,
  isCapacitorNative,
  isDesktopDevice,
  listNativeAudioRoutes,
  setNativeAudioRoute,
  setNativeProximityEnabled,
  setNativeSpeakerMode,
  resetNativeAudioRoute
} from "./native.js";

export class VeilNetwork {
  constructor(callbacks) {
    this.cb = callbacks;
    this.sockets = new Map(); // channelHash -> { ws, kind, contactId, session, peerId }
    this.localDeviceId = "";
    this.pc = null;
    this.localStream = null;
    this.remoteStream = null;
    this.activeCall = null; // { contactId, kind, incoming, sdp, callId }
    this.screenTrack = null;
    this.facingMode = "user";
    this.frameE2eeActive = false;
    this.pendingIce = [];
    this.iceRestartTimer = null;
    this.lastIceRestartAt = 0;
    this.iceRestartAttempts = 0;
    this.activeCallContact = null;
    this.syncEntry = null;
    this.lastSyncVault = null;
    this.pendingSyncFrames = [];
    this.syncReconnectTimer = null;
    this.syncReconnectDelayMs = 1500;
    this.wsHeartbeatTimer = setInterval(() => {
      if (this.syncEntry?.ws?.readyState === WebSocket.OPEN) {
        try { this.syncEntry.ws.send('{"type":"ping"}'); } catch {}
      }
      for (const entry of this.sockets.values()) {
        if (entry?.ws?.readyState === WebSocket.OPEN) {
          try { entry.ws.send('{"type":"ping"}'); } catch {}
        }
      }
    }, 15000);
    this.relayChunkCache = new Map();
  }

  reassembleRelayPayload(channelKey, fromPeer, payload) {
    if (!payload || !payload.chunked) return payload;
    const cid = typeof payload.cid === "string" ? payload.cid : "";
    const idx = Number(payload.idx);
    const total = Number(payload.total);
    if (!cid || !Number.isInteger(idx) || !Number.isInteger(total) || total < 1 || total > 400 || idx < 0 || idx >= total || typeof payload.data !== "string") {
      return null;
    }
    const now = Date.now();
    if (this.relayChunkCache.size > 40) {
      for (const [k, v] of this.relayChunkCache.entries()) {
        if (!v || now - v.ts > 120000) this.relayChunkCache.delete(k);
      }
    }
    const mapKey = `${channelKey}:${fromPeer || "peer"}:${cid}`;
    let rec = this.relayChunkCache.get(mapKey);
    if (!rec || rec.total !== total) {
      rec = { total, slices: new Array(total), got: 0, ts: now };
      this.relayChunkCache.set(mapKey, rec);
    }
    rec.ts = now;
    if (rec.slices[idx] === undefined) {
      rec.slices[idx] = payload.data;
      rec.got += 1;
    }
    if (rec.got < total) return null;
    this.relayChunkCache.delete(mapKey);
    try {
      return JSON.parse(rec.slices.join(""));
    } catch {
      return null;
    }
  }

  sendSealedChunked(ws, sealed, { toPeerId = null, queue = true } = {}) {
    const sealedStr = JSON.stringify(sealed);
    // Stay safely below Cloudflare SQLite Durable Object's 128 KiB storage.put limit per queued chunk
    const MAX_CHUNK_CHARS = 48000;
    if (sealedStr.length <= MAX_CHUNK_CHARS) {
      const frame = { type: "relay", queue: Boolean(queue), payload: sealed };
      if (toPeerId) frame.to = toPeerId;
      ws.send(JSON.stringify(frame));
      return;
    }
    const total = Math.ceil(sealedStr.length / MAX_CHUNK_CHARS);
    const cid = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    for (let idx = 0; idx < total; idx += 1) {
      const chunkFrame = {
        type: "relay",
        queue: Boolean(queue),
        payload: {
          chunked: true,
          cid,
          idx,
          total,
          data: sealedStr.slice(idx * MAX_CHUNK_CHARS, (idx + 1) * MAX_CHUNK_CHARS)
        }
      };
      if (toPeerId) chunkFrame.to = toPeerId;
      ws.send(JSON.stringify(chunkFrame));
    }
  }

  wsUrl(channelHash, peerId) {
    return `${getRelayWsBase()}/ws/${channelHash}?peer=${encodeURIComponent(peerId)}`;
  }

  disconnectAll() {
    this.endCall(false);
    clearTimeout(this.syncReconnectTimer);
    this.syncReconnectTimer = null;
    this.lastSyncVault = null;
    this.pendingSyncFrames = [];
    this.relayChunkCache.clear();
    for (const entry of this.sockets.values()) {
      entry.closedByUser = true;
      clearTimeout(entry.reconnectTimer);
      try {
        entry.ws.close();
      } catch {
        // Ignore close error
      }
    }
    this.sockets.clear();
    if (this.syncEntry) {
      try {
        this.syncEntry.ws.close();
      } catch {
        // Ignore close error
      }
      this.syncEntry = null;
    }
  }

  /**
   * Step 1 of 1-Time Invite: open temporary invite channel(s) for both full token & optional 5-char code.
   */
  async openInviteChannel(inviteToken, myIdentity, myProfile, shortCode = "") {
    const tokens = [inviteToken];
    if (shortCode && shortCode.trim() && shortCode.trim().toUpperCase() !== inviteToken) {
      tokens.push(shortCode.trim().toUpperCase());
    }
    const openedHashes = [];
    for (const [h, entry] of [...this.sockets.entries()]) {
      if (entry?.kind === "invite") {
        try {
          entry.ws.close();
        } catch {}
        this.sockets.delete(h);
      }
    }

    let paired = false;
    for (const tok of tokens) {
      const channelHash = await sha256Hex(`veil-invite-v1:${tok}`);
      const peerId = `inv_${myIdentity.fingerprint}`;

      if (this.sockets.has(channelHash)) {
        this.sockets.get(channelHash).ws.close();
      }

      const ws = new WebSocket(this.wsUrl(channelHash, peerId));
      this.sockets.set(channelHash, { ws, kind: "invite", peerId });
      openedHashes.push(channelHash);

      const sendSignedHello = async () => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const helloBody = {
          displayName: myProfile.displayName,
          username: myProfile.username,
          statusNote: myProfile.statusNote,
          ecdhPubJwk: myIdentity.ecdhPubJwk,
          ecdsaPubJwk: myIdentity.ecdsaPubJwk
        };
        const sig = await signString(myIdentity.ecdsaPrivJwk, JSON.stringify(helloBody));
        ws.send(
          JSON.stringify({
            type: "relay",
            payload: { kind: "pair-hello", body: helloBody, sig }
          })
        );
      };

      ws.onopen = () => {
        this.cb.onRelayStatus?.("connected");
      };

      ws.onmessage = async (ev) => {
        if (paired) return;
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        if (msg.type === "peers" && msg.peers.length > 1) {
          await sendSignedHello();
        } else if (msg.type === "relay" && msg.payload?.kind === "pair-hello") {
          const { body, sig } = msg.payload;
          const ok = await verifyString(body.ecdsaPubJwk, JSON.stringify(body), sig);
          if (!ok || paired) return;
          paired = true;

          // Send our hello back so both sides pair cleanly
          await sendSignedHello();

          const session = await derivePairSession(
            myIdentity.ecdhPrivJwk,
            body.ecdhPubJwk,
            myIdentity.ecdhPubJwk
          );

          for (const h of openedHashes) {
            const e = this.sockets.get(h);
            if (e) {
              try {
                e.ws.close();
              } catch {}
              this.sockets.delete(h);
            }
          }
          this.cb.onPairSuccess?.({ peerProfile: body, session });
        }
      };

      ws.onclose = () => {
        this.sockets.delete(channelHash);
      };
    }

    return openedHashes[0];
  }

  /**
   * Device Linking — Secondary (new device) opens ephemeral link channel and waits
   * for Primary device to scan its QR / link code and push an encrypted vault snapshot.
   */
  async openDeviceLinkSecondary(linkToken, deviceInfo) {
    const channelHash = await sha256Hex(`veil-devlink-v1:${linkToken}`);
    const eph = await generateIdentityKeys();
    const peerId = `dl_sec_${deviceInfo.deviceId}`;

    if (this.sockets.has(channelHash)) {
      this.sockets.get(channelHash).ws.close();
    }

    const ws = new WebSocket(this.wsUrl(channelHash, peerId));
    this.sockets.set(channelHash, { ws, kind: "devlink-sec", peerId });

    const sendHello = () => {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "relay",
          payload: {
            kind: "link-hello",
            deviceId: deviceInfo.deviceId,
            deviceName: deviceInfo.deviceName,
            platform: deviceInfo.platform,
            ecdhPubJwk: eph.ecdhPubJwk
          }
        })
      );
    };

    ws.onopen = () => sendHello();

    ws.onmessage = async (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === "peers" && msg.peers.some((p) => p !== peerId)) {
        sendHello();
      } else if (msg.type === "relay" && msg.payload?.kind === "link-bundle") {
        try {
          const { primaryPubJwk, cipher } = msg.payload;
          const session = await derivePairSession(eph.ecdhPrivJwk, primaryPubJwk, eph.ecdhPubJwk);
          const bundle = await decryptWithKey(session.messageKey, cipher, channelHash);
          const ackCipher = await encryptWithKey(
            session.messageKey,
            { kind: "link-ack", deviceId: deviceInfo.deviceId },
            channelHash
          );
          ws.send(JSON.stringify({ type: "relay", payload: { kind: "link-ack", cipher: ackCipher } }));
          setTimeout(() => {
            try {
              ws.close();
            } catch {}
            this.sockets.delete(channelHash);
          }, 200);
          this.cb.onDeviceLinkBundle?.(bundle);
        } catch {
          // Ignore invalid/mismatched payload
        }
      }
    };

    ws.onclose = () => {
      this.sockets.delete(channelHash);
    };

    return channelHash;
  }

  /**
   * Device Linking — Primary device scans Secondary's QR / code and transfers
   * the encrypted account keys, contacts, and latest chat history.
   */
  async pairLinkedDeviceAsPrimary(linkToken, myDeviceId, buildBundleFn) {
    const channelHash = await sha256Hex(`veil-devlink-v1:${linkToken}`);
    const eph = await generateIdentityKeys();
    const peerId = `dl_pri_${myDeviceId}`;

    if (this.sockets.has(channelHash)) {
      this.sockets.get(channelHash).ws.close();
    }

    const ws = new WebSocket(this.wsUrl(channelHash, peerId));
    this.sockets.set(channelHash, { ws, kind: "devlink-pri", peerId });

    return new Promise((resolve, reject) => {
      let settled = false;
      let sharedSession = null;
      let targetDevice = null;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws.close();
          } catch {}
          this.sockets.delete(channelHash);
          reject(new Error("Device link timed out — make sure the other device has Link screen open."));
        }
      }, 45000);

      ws.onmessage = async (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        if (msg.type === "relay" && msg.payload?.kind === "link-hello" && !sharedSession) {
          try {
            const { deviceId, deviceName, platform, ecdhPubJwk } = msg.payload;
            targetDevice = { id: deviceId, name: deviceName, platform };
            sharedSession = await derivePairSession(eph.ecdhPrivJwk, ecdhPubJwk, eph.ecdhPubJwk);
            const bundle = await buildBundleFn(targetDevice);
            const cipher = await encryptWithKey(sharedSession.messageKey, bundle, channelHash);
            ws.send(
              JSON.stringify({
                type: "relay",
                payload: { kind: "link-bundle", primaryPubJwk: eph.ecdhPubJwk, cipher }
              })
            );
          } catch (err) {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              reject(err);
            }
          }
        } else if (msg.type === "relay" && msg.payload?.kind === "link-ack" && sharedSession) {
          try {
            await decryptWithKey(sharedSession.messageKey, msg.payload.cipher, channelHash);
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              ws.close();
              this.sockets.delete(channelHash);
              resolve(targetDevice);
            }
          } catch {
            // Ignore malformed ack
          }
        }
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error("Could not connect to relay for device linking."));
        }
      };
    });
  }

  /**
   * Connect to the user's private encrypted multi-device Sync Room.
   */
  async connectDeviceSync(vault) {
    if (!vault?.syncSecret || !vault?.keys?.fingerprint || !vault?.deviceId) return;
    this.lastSyncVault = vault;
    clearTimeout(this.syncReconnectTimer);
    this.syncReconnectTimer = null;
    const { syncChannelHash, syncKey } = await deriveSyncSession(vault.syncSecret, vault.keys.fingerprint);
    const peerId = `sync_${vault.deviceId}`;

    if (this.syncEntry && this.syncEntry.channelHash === syncChannelHash && this.syncEntry.ws.readyState <= WebSocket.OPEN) {
      return;
    }
    if (this.syncEntry) {
      try {
        this.syncEntry.ws.close();
      } catch {}
    }

    const ws = new WebSocket(this.wsUrl(syncChannelHash, peerId));
    this.syncEntry = { ws, channelHash: syncChannelHash, syncKey, peerId, onlinePeers: [] };

    ws.onopen = async () => {
      this.syncReconnectDelayMs = 1500;
      this.cb.onSyncSocketOpen?.();
      if (this.pendingSyncFrames.length > 0 && this.syncEntry?.ws === ws && ws.readyState === WebSocket.OPEN) {
        const queued = this.pendingSyncFrames.splice(0, this.pendingSyncFrames.length);
        for (const item of queued) {
          try {
            const sealed = await encryptWithKey(syncKey, item.innerPayload, syncChannelHash);
            this.sendSealedChunked(ws, sealed, item.opts);
          } catch {
            // Re-queue failed sync item once if socket dropped mid-flush
            if (this.pendingSyncFrames.length < 400) this.pendingSyncFrames.push(item);
            break;
          }
        }
      }
    };

    ws.onmessage = async (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === "peers") {
        if (!this.syncEntry) return;
        this.syncEntry.onlinePeers = msg.peers.filter((p) => p !== peerId);
        this.cb.onSyncPeers?.(this.syncEntry.onlinePeers);
        return;
      }
      if (msg.type === "relay" && msg.payload) {
        const resolved = this.reassembleRelayPayload(syncChannelHash, msg.from, msg.payload);
        if (resolved?.iv && resolved?.ct) {
          try {
            const decrypted = await decryptWithKey(syncKey, resolved, syncChannelHash);
            await this.cb.onSyncEvent?.(decrypted, msg.from);
          } catch {
            // Ignore unverified sync frame
          }
        }
      }
    };

    ws.onclose = () => {
      if (this.syncEntry && this.syncEntry.ws === ws) {
        this.syncEntry = null;
        this.cb.onSyncPeers?.([]);
        if (this.lastSyncVault) {
          const delay = this.syncReconnectDelayMs;
          this.syncReconnectDelayMs = Math.min(10000, Math.round(delay * 1.5));
          clearTimeout(this.syncReconnectTimer);
          this.syncReconnectTimer = setTimeout(() => {
            if (this.lastSyncVault) {
              this.connectDeviceSync(this.lastSyncVault).catch(() => {});
            }
          }, delay);
        }
      }
    };
  }

  async sendSyncEvent(innerPayload, { toPeerId = null, queue = true } = {}) {
    if (!this.syncEntry || this.syncEntry.ws.readyState !== WebSocket.OPEN) {
      if (queue && this.pendingSyncFrames.length < 400) {
        this.pendingSyncFrames.push({ innerPayload, opts: { toPeerId, queue } });
      }
      if (!this.syncEntry && this.lastSyncVault) {
        this.connectDeviceSync(this.lastSyncVault).catch(() => {});
      }
      return false;
    }
    const sealed = await encryptWithKey(
      this.syncEntry.syncKey,
      innerPayload,
      this.syncEntry.channelHash
    );
    this.sendSealedChunked(this.syncEntry.ws, sealed, { toPeerId, queue });
    return true;
  }

  /**
   * Connect to a saved contact's permanent private pair channel.
   */
  async connectContact(contact, myIdentity, deviceId = "") {
    if (deviceId) this.localDeviceId = deviceId;
    if (this.sockets.has(contact.channelHash)) return;

    const session = await derivePairSession(
      myIdentity.ecdhPrivJwk,
      contact.ecdhPubJwk,
      myIdentity.ecdhPubJwk
    );

    const ownPrefix = `p_${myIdentity.fingerprint}`;
    const peerId = deviceId ? `${ownPrefix}_${deviceId}` : ownPrefix;
    const ws = new WebSocket(this.wsUrl(session.channelHash, peerId));
    const entry = { ws, kind: "pair", contactId: contact.id, session, peerId, online: false, reconnectDelayMs: 1500, closedByUser: false, reconnectTimer: null };
    this.sockets.set(session.channelHash, entry);

    ws.onopen = () => {
      entry.reconnectDelayMs = 1500;
      this.cb.onRelayStatus?.("connected");
      this.cb.onSocketOpen?.(contact.id);
    };

    ws.onmessage = async (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }

      if (msg.type === "peers") {
        // Ignore our own linked devices when reporting whether the remote contact is online
        const otherOnline = msg.peers.some((p) => !p.startsWith(ownPrefix));
        entry.online = otherOnline;
        this.cb.onPeerPresence?.(contact.id, otherOnline);
        return;
      }

      if (msg.type === "relay" && msg.payload) {
        const resolved = this.reassembleRelayPayload(session.channelHash, msg.from, msg.payload);
        if (resolved?.iv && resolved?.ct) {
          try {
            const decrypted = await decryptWithKey(
              session.messageKey,
              resolved,
              session.channelHash
            );
            await this.handleDecryptedEvent(contact.id, decrypted, session);
          } catch {
            // Ignore tampered/unverified ciphertext
          }
        }
      }
    };

    ws.onclose = () => {
      const cur = this.sockets.get(session.channelHash);
      if (cur === entry) {
        this.sockets.delete(session.channelHash);
        this.cb.onPeerPresence?.(contact.id, false);
        if (!entry.closedByUser) {
          const delay = entry.reconnectDelayMs || 1500;
          entry.reconnectTimer = setTimeout(() => {
            if (!entry.closedByUser && !this.sockets.has(contact.channelHash)) {
              this.connectContact(contact, myIdentity, deviceId).catch(() => {});
            }
          }, delay);
        }
      }
    };
  }

  disconnectContact(contact) {
    if (!contact?.channelHash) return;
    const entry = this.sockets.get(contact.channelHash);
    if (entry) {
      entry.closedByUser = true;
      clearTimeout(entry.reconnectTimer);
      try {
        entry.ws.close();
      } catch {
        // Ignore close error
      }
      this.sockets.delete(contact.channelHash);
    }
  }

  async sendEncrypted(contact, innerPayload) {
    let entry = this.sockets.get(contact.channelHash);
    if (!entry || entry.ws.readyState !== WebSocket.OPEN) {
      throw new Error("Contact is not connected to relay right now.");
    }
    const queueKinds = new Set(["chat-msg", "msg-edit", "msg-delete", "msg-ack", "msg-react", "chat-setting-sync", "us-signal"]);
    const queue = queueKinds.has(innerPayload?.kind);
    const sealed = await encryptWithKey(entry.session.messageKey, innerPayload, contact.channelHash);
    this.sendSealedChunked(entry.ws, sealed, { queue });
    return { sent: true, peerOnline: Boolean(entry.online) };
  }

  async handleDecryptedEvent(contactId, ev, session) {
    if (!ev || !ev.kind) return;
    if (ev.kind === "game-signal") {
      this.cb.onGameSignal?.(contactId, ev);
      return;
    }
    if (ev.kind === "us-signal") {
      this.cb.onUsSignal?.(contactId, ev);
      return;
    }
    if (
      ev.kind === "chat-msg" ||
      ev.kind === "msg-edit" ||
      ev.kind === "msg-delete" ||
      ev.kind === "msg-ack" ||
      ev.kind === "msg-react" ||
      ev.kind === "chat-setting-sync" ||
      ev.kind === "chat-typing"
    ) {
      this.cb.onEncryptedChatEvent?.(contactId, ev);
      return;
    }
    if (ev.kind === "call-offer") {
      if (ev.senderDeviceId && this.localDeviceId && ev.senderDeviceId === this.localDeviceId) return;
      if (this.activeCall) return;
      this.pendingIce = [];
      this.activeCall = {
        contactId,
        callKind: ev.callKind,
        callId: ev.callId || null,
        incoming: true,
        offerSdp: ev.sdp,
        session
      };
      this.cb.onIncomingCall?.(contactId, ev.callKind, ev.callId || null);
      return;
    }
    if (ev.kind === "call-answer") {
      if (this.pc && this.activeCall && !this.activeCall.incoming) {
        await this.pc.setRemoteDescription(new RTCSessionDescription(ev.sdp));
        await this.flushPendingIce();
        if (this.pc.iceConnectionState === "connected" || this.pc.iceConnectionState === "completed" || this.pc.connectionState === "connected") {
          this.cb.onCallState?.("connected");
        } else {
          this.cb.onCallState?.("connecting");
        }
      } else if (
        this.activeCall?.incoming &&
        (!ev.senderDeviceId || ev.senderDeviceId !== this.localDeviceId)
      ) {
        const cid = ev.callId || this.activeCall?.callId || null;
        this.dismissIncomingCall(false);
        this.cb.onCallHandledElsewhere?.(contactId, cid, "accepted");
      }
      return;
    }
    if (ev.kind === "call-reoffer" && ev.sdp && this.pc && this.activeCall) {
      try {
        await this.pc.setRemoteDescription(new RTCSessionDescription(ev.sdp));
        await this.flushPendingIce();
        const rawAns = await this.pc.createAnswer();
        const answer = { type: rawAns.type, sdp: this.tuneHdOpusSdp(rawAns.sdp) };
        await this.pc.setLocalDescription(answer);
        await this.sendEncrypted(this.activeCallContact || { id: contactId, channelHash: session.channelHash }, {
          kind: "call-reanswer",
          callId: this.activeCall.callId,
          senderDeviceId: this.localDeviceId || undefined,
          sdp: answer
        });
      } catch {}
      return;
    }
    if (ev.kind === "call-reanswer" && ev.sdp && this.pc && this.activeCall) {
      try {
        await this.pc.setRemoteDescription(new RTCSessionDescription(ev.sdp));
        await this.flushPendingIce();
      } catch {}
      return;
    }
    if (ev.kind === "call-ice" && ev.candidate) {
      if (!this.pc || !this.pc.remoteDescription) {
        this.pendingIce.push(ev.candidate);
        return;
      }
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(ev.candidate));
      } catch {
        // Ignore stale candidate
      }
      return;
    }
    if (ev.kind === "call-end") {
      if (this.activeCall?.incoming && !this.pc && ev.senderDeviceId && ev.senderDeviceId !== this.localDeviceId && ev.fromCalleeSibling) {
        const cid = ev.callId || this.activeCall?.callId || null;
        this.dismissIncomingCall(false);
        this.cb.onCallHandledElsewhere?.(contactId, cid, "declined");
        return;
      }
      this.endCall(false);
    }
  }

  buildIceConfig(prefs) {
    if (prefs.p2pOnly) {
      return { iceServers: [], bundlePolicy: "max-bundle", rtcpMuxPolicy: "require" };
    }
    const iceServers = [];
    if (prefs.stunEnabled) {
      iceServers.push({ urls: "stun:stun.cloudflare.com:3478" });
      iceServers.push({ urls: "stun:stun.l.google.com:19302" });
      iceServers.push({ urls: "stun:stun1.l.google.com:19302" });
      iceServers.push({ urls: "stun:stun2.l.google.com:19302" });
      iceServers.push({ urls: "stun:stun.stunprotocol.org:3478" });
    }
    if (prefs.turnUrl) {
      iceServers.push({
        urls: prefs.turnUrl,
        username: prefs.turnUser || undefined,
        credential: prefs.turnPass || undefined
      });
    }
    return {
      iceServers,
      iceCandidatePoolSize: 4,
      bundlePolicy: "max-bundle",
      rtcpMuxPolicy: "require"
    };
  }

  async attemptIceRestart(contact, callKind) {
    if (!this.pc || !this.activeCall || !contact) return;
    const now = Date.now();
    if (now - (this.lastIceRestartAt || 0) < 4000 || (this.iceRestartAttempts || 0) >= 4) return;
    this.lastIceRestartAt = now;
    this.iceRestartAttempts = (this.iceRestartAttempts || 0) + 1;
    try {
      this.pc.restartIce?.();
      const rawOffer = await this.pc.createOffer({
        iceRestart: true,
        offerToReceiveAudio: true,
        offerToReceiveVideo: callKind === "video"
      });
      const offer = { type: rawOffer.type, sdp: this.tuneHdOpusSdp(rawOffer.sdp) };
      await this.pc.setLocalDescription(offer);
      await this.sendEncrypted(contact, {
        kind: "call-reoffer",
        callId: this.activeCall.callId,
        senderDeviceId: this.localDeviceId || undefined,
        sdp: offer
      });
    } catch {}
  }

  async flushPendingIce() {
    if (!this.pc || !this.pc.remoteDescription || this.pendingIce.length === 0) return;
    const queued = this.pendingIce.splice(0);
    for (const cand of queued) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // Ignore stale candidate
      }
    }
  }

  async preparePeerConnection(contact, prefs, callKind) {
    this.activeCallContact = contact;
    this.iceRestartAttempts = 0;
    clearTimeout(this.iceRestartTimer);
    this.iceRestartTimer = null;
    const iceConfig = this.buildIceConfig(prefs);
    this.frameE2eeActive = false;
    if (isCapacitorNative()) {
      await setNativeAudioRoute(callKind === "video" ? "speaker" : "earpiece").catch(() => null);
    }
    this.pc = new RTCPeerConnection(iceConfig);

    const hdAudio = {
      echoCancellation: { ideal: true },
      noiseSuppression: { ideal: true },
      autoGainControl: { ideal: true },
      sampleRate: { ideal: 48000 },
      sampleSize: { ideal: 16 },
      channelCount: { ideal: 1 }
    };
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: hdAudio,
        video: callKind === "video" ? { facingMode: this.facingMode } : false
      });
    } catch {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: callKind === "video" ? { facingMode: this.facingMode } : false
      });
    }

    this.localStream.getTracks().forEach((t) => {
      t.enabled = true;
      const sender = this.pc.addTrack(t, this.localStream);
      if (t.kind === "audio" && sender && typeof sender.getParameters === "function" && typeof sender.setParameters === "function") {
        try {
          const p = sender.getParameters();
          if (p.encodings && p.encodings.length > 0) {
            p.encodings[0].maxBitrate = 96000;
            sender.setParameters(p).catch(() => {});
          }
        } catch {}
      }
    });

    this.remoteStream = new MediaStream();
    this.pc.ontrack = (ev) => {
      if (ev.track) {
        ev.track.enabled = true;
        if (!this.remoteStream.getTracks().some((t) => t.id === ev.track.id)) {
          this.remoteStream.addTrack(ev.track);
        }
        ev.track.onunmute = () => {
          this.cb.onStreams?.(this.localStream, this.remoteStream, false);
        };
        this.cb.onStreams?.(this.localStream, this.remoteStream, false);
      }
    };

    this.pc.onicecandidate = async (ev) => {
      if (ev.candidate) {
        try {
          await this.sendEncrypted(contact, { kind: "call-ice", candidate: ev.candidate });
        } catch {
          // Ignore send error
        }
      }
    };

    const handleTransientDrop = (stateStr) => {
      if (!this.pc || !this.activeCall) return;
      clearTimeout(this.iceRestartTimer);
      if (stateStr === "connected" || stateStr === "completed") {
        this.iceRestartAttempts = 0;
        this.cb.onStreams?.(this.localStream, this.remoteStream, false);
        this.cb.onCallState?.("connected");
        return;
      }
      if (stateStr === "disconnected") {
        this.cb.onCallState?.("reconnecting");
        this.iceRestartTimer = setTimeout(() => {
          if (!this.pc || !this.activeCall) return;
          const st = this.pc.iceConnectionState;
          if (st === "disconnected" || st === "failed") {
            this.attemptIceRestart(contact, callKind);
          }
        }, 1200);
        return;
      }
      if (stateStr === "failed") {
        if ((this.iceRestartAttempts || 0) < 4) {
          this.cb.onCallState?.("reconnecting");
          this.attemptIceRestart(contact, callKind);
        } else {
          this.cb.onCallState?.("disconnected (check network/TURN)");
        }
      }
    };

    this.pc.oniceconnectionstatechange = () => {
      if (!this.pc) return;
      handleTransientDrop(this.pc.iceConnectionState);
    };

    this.pc.onconnectionstatechange = () => {
      if (!this.pc) return;
      const s = this.pc.connectionState;
      if (s === "connected" || s === "disconnected" || s === "failed") {
        handleTransientDrop(s);
      } else {
        this.cb.onCallState?.(s);
      }
    };

    this.cb.onStreams?.(this.localStream, this.remoteStream, false);
  }

  tuneHdOpusSdp(sdpStr) {
    if (!sdpStr) return sdpStr;
    try {
      const m = sdpStr.match(/a=rtpmap:(\d+)\s+opus\/48000/i);
      if (!m) return sdpStr;
      const pt = m[1];
      const fmtpRe = new RegExp(`(a=fmtp:${pt}\\s+)([^\\r\\n]+)`, "i");
      const hdParams = "maxaveragebitrate=96000;maxplaybackrate=48000;useinbandfec=1;usedtx=0;stereo=0";
      if (fmtpRe.test(sdpStr)) {
        return sdpStr.replace(fmtpRe, (_all, prefix, params) => {
          const cleaned = params
            .split(";")
            .map((x) => x.trim())
            .filter((x) => x && !/^(maxaveragebitrate|maxplaybackrate|useinbandfec|usedtx|stereo)=/i.test(x));
          cleaned.push(hdParams);
          return `${prefix}${cleaned.join(";")}`;
        });
      }
      return sdpStr.replace(m[0], `${m[0]}\r\na=fmtp:${pt} ${hdParams}`);
    } catch {
      return sdpStr;
    }
  }

  async startCall(contact, prefs, callKind, callId = null) {
    this.pendingIce = [];
    const cid = callId || `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.activeCall = { contactId: contact.id, callKind, callId: cid, incoming: false };
    await this.preparePeerConnection(contact, prefs, callKind);
    const rawOffer = await this.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: callKind === "video" });
    const offer = { type: rawOffer.type, sdp: this.tuneHdOpusSdp(rawOffer.sdp) };
    await this.pc.setLocalDescription(offer);
    await this.sendEncrypted(contact, {
      kind: "call-offer",
      callKind,
      callId: cid,
      senderDeviceId: this.localDeviceId || undefined,
      sdp: offer
    });
    this.cb.onCallState?.("ringing");
    return cid;
  }

  async acceptIncomingCall(contact, prefs) {
    if (!this.activeCall || !this.activeCall.offerSdp) return;
    const callKind = this.activeCall.callKind;
    const cid = this.activeCall.callId || null;
    await this.preparePeerConnection(contact, prefs, callKind);
    await this.pc.setRemoteDescription(new RTCSessionDescription(this.activeCall.offerSdp));
    await this.flushPendingIce();
    const rawAnswer = await this.pc.createAnswer();
    const answer = { type: rawAnswer.type, sdp: this.tuneHdOpusSdp(rawAnswer.sdp) };
    await this.pc.setLocalDescription(answer);
    await this.sendEncrypted(contact, {
      kind: "call-answer",
      callId: cid,
      senderDeviceId: this.localDeviceId || undefined,
      sdp: answer
    });
    this.activeCall.incoming = false;
    this.cb.onCallState?.("connecting");
  }

  toggleMute() {
    if (!this.localStream) return false;
    const audio = this.localStream.getAudioTracks()[0];
    if (!audio) return false;
    audio.enabled = !audio.enabled;
    return !audio.enabled;
  }

  toggleCamera() {
    if (!this.localStream) return false;
    const video = this.localStream.getVideoTracks()[0];
    if (!video) return false;
    video.enabled = !video.enabled;
    return !video.enabled;
  }

  async flipCamera() {
    if (!this.localStream || !this.pc) return;
    this.facingMode = this.facingMode === "user" ? "environment" : "user";
    const newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: this.facingMode } });
    const newTrack = newStream.getVideoTracks()[0];
    const sender = this.pc.getSenders().find((s) => s.track && s.track.kind === "video");
    if (sender && newTrack) await sender.replaceTrack(newTrack);
    this.localStream.getVideoTracks().forEach((t) => {
      t.stop();
      this.localStream.removeTrack(t);
    });
    if (newTrack) this.localStream.addTrack(newTrack);
    this.cb.onStreams?.(this.localStream, this.remoteStream, this.frameE2eeActive);
  }

  async toggleScreenShare() {
    if (!this.pc) return false;
    const sender = this.pc.getSenders().find((s) => s.track && s.track.kind === "video");
    clearTimeout(this.iceRestartTimer);
    this.iceRestartTimer = null;
    this.activeCallContact = null;
    if (this.screenTrack) {
      this.screenTrack.stop();
      this.screenTrack = null;
      const camTrack = this.localStream?.getVideoTracks()[0];
      if (sender && camTrack) await sender.replaceTrack(camTrack);
      return false;
    }
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
    this.screenTrack = screen.getVideoTracks()[0];
    if (sender && this.screenTrack) await sender.replaceTrack(this.screenTrack);
    this.screenTrack.onended = () => this.toggleScreenShare().catch(() => {});
    return true;
  }

  async getAvailableAudioRoutes() {
    if (isCapacitorNative()) {
      const nativeInfo = await listNativeAudioRoutes();
      return {
        isDesktop: false,
        supported: Boolean(nativeInfo?.supported),
        currentRoute: nativeInfo?.currentRoute || "earpiece",
        hasBluetooth: Boolean(nativeInfo?.hasBluetooth),
        bluetoothName: nativeInfo?.bluetoothName || "",
        routes: Array.isArray(nativeInfo?.routes)
          ? nativeInfo.routes
          : [
              { id: "earpiece", label: "Phone Earpiece", kind: "earpiece" },
              { id: "speaker", label: "Speaker", kind: "speaker" }
            ]
      };
    }

    const desktop = isDesktopDevice();
    const routes = [];
    let hasBluetooth = false;
    let bluetoothName = "";

    if (navigator.mediaDevices?.enumerateDevices) {
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        const outputs = all.filter((d) => d.kind === "audiooutput" && d.deviceId);
        // Desktop must never expose or route to a phone earpiece
        const clean = desktop
          ? outputs.filter((d) => !/earpiece|handset|receiver/i.test(d.label || ""))
          : outputs;

        const seenLabels = new Set();
        const defaultEntry = clean.find((d) => d.deviceId === "default");
        if (defaultEntry || clean.length === 0) {
          routes.push({
            id: "default",
            label: desktop ? "Speaker" : "Default Audio",
            kind: "speaker"
          });
        }
        for (const d of clean) {
          if (d.deviceId === "default" || d.deviceId === "communications") continue;
          const rawLbl = (d.label || "").trim();
          const normLbl = rawLbl.replace(/^Default\s*-\s*/i, "");
          if (defaultEntry && (defaultEntry.label || "").includes(normLbl) && normLbl) continue;
          if (normLbl && seenLabels.has(normLbl)) continue;
          if (normLbl) seenLabels.add(normLbl);
          const isBt = /bluetooth|airpods|buds|wf-|wh-|bose|jabra|jbl|sony|beats|headphone|headset|earbuds/i.test(normLbl);
          if (isBt && !hasBluetooth) {
            hasBluetooth = true;
            bluetoothName = normLbl || "Bluetooth Headset";
          }
          routes.push({
            id: d.deviceId,
            label: normLbl || `Audio Output ${routes.length + 1}`,
            kind: isBt ? "bluetooth" : "speaker"
          });
        }
      } catch {}
    }
    if (routes.length === 0) {
      routes.push({ id: "default", label: "Speaker", kind: "speaker" });
    }
    return {
      isDesktop: desktop,
      supported: routes.length > 1 || typeof navigator.mediaDevices?.selectAudioOutput === "function",
      currentRoute: "default",
      hasBluetooth,
      bluetoothName,
      routes
    };
  }

  async setAudioRoute(routeOrId, mediaElOrList) {
    const desktop = isDesktopDevice();
    let req = String(routeOrId || (desktop ? "speaker" : "earpiece"));
    if (desktop && req === "earpiece") {
      req = "speaker";
    }

    if (isCapacitorNative()) {
      const res = await setNativeAudioRoute(req);
      if (res.supported) {
        return res;
      }
    }

    const els = (Array.isArray(mediaElOrList) ? mediaElOrList : [mediaElOrList]).filter(Boolean);
    const sinkTarget = req === "speaker" || req === "earpiece" ? "default" : req;
    const sinkEls = els.filter((el) => typeof el.setSinkId === "function");
    const needsSinkSwitch = sinkEls.some((el) => {
      const cur = el.sinkId || "default";
      return cur !== sinkTarget;
    });
    if (sinkEls.length > 0 && !needsSinkSwitch) {
      return {
        supported: true,
        route: req,
        speakerOn: sinkTarget === "default" || req === "speaker",
        deviceLabel: ""
      };
    }
    if (sinkEls.length > 0) {
      try {
        for (const el of sinkEls) {
          await el.setSinkId(sinkTarget);
        }
        return {
          supported: true,
          route: req,
          speakerOn: sinkTarget === "default" || req === "speaker",
          deviceLabel: ""
        };
      } catch {
        // Fallback below
      }
    }

    if (desktop && els.length > 0 && typeof navigator.mediaDevices?.selectAudioOutput === "function") {
      try {
        const picked = await navigator.mediaDevices.selectAudioOutput();
        if (picked?.deviceId) {
          for (const el of sinkEls) {
            await el.setSinkId(picked.deviceId);
          }
          return {
            supported: true,
            route: picked.deviceId,
            speakerOn: picked.deviceId === "default",
            deviceLabel: picked.label || ""
          };
        }
      } catch {}
    }

    return {
      supported: desktop && (sinkTarget === "default" || req === "speaker"),
      route: req,
      speakerOn: desktop ? true : req === "speaker"
    };
  }

  async setProximitySensor(enabled) {
    if (!isCapacitorNative()) return;
    await setNativeProximityEnabled(Boolean(enabled));
  }

  async setSpeakerMode(useSpeaker, mediaEl) {
    const desktop = isDesktopDevice();
    return this.setAudioRoute(desktop ? "speaker" : (useSpeaker ? "speaker" : "earpiece"), mediaEl);
  }

  dismissIncomingCall(notifyEnded = false) {
    clearTimeout(this.iceRestartTimer);
    this.iceRestartTimer = null;
    this.activeCallContact = null;
    clearTimeout(this.iceRestartTimer);
    this.iceRestartTimer = null;
    this.activeCallContact = null;
    if (this.screenTrack) {
      this.screenTrack.stop();
      this.screenTrack = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    this.remoteStream = null;
    this.activeCall = null;
    this.pendingIce = [];
    this.frameE2eeActive = false;
    resetNativeAudioRoute().catch(() => {});
    if (notifyEnded) {
      this.cb.onCallEnded?.();
    }
  }

  async endCall(notifyContact = null, { fromCalleeSibling = false } = {}) {
    const cid = this.activeCall?.callId || null;
    if (notifyContact) {
      try {
        await this.sendEncrypted(notifyContact, {
          kind: "call-end",
          callId: cid,
          senderDeviceId: this.localDeviceId || undefined,
          fromCalleeSibling: Boolean(fromCalleeSibling)
        });
      } catch {
        // Ignore relay errors on hangup
      }
    }
    clearTimeout(this.iceRestartTimer);
    this.iceRestartTimer = null;
    this.activeCallContact = null;
    if (this.screenTrack) {
      this.screenTrack.stop();
      this.screenTrack = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    this.remoteStream = null;
    this.activeCall = null;
    this.pendingIce = [];
    this.frameE2eeActive = false;
    resetNativeAudioRoute().catch(() => {});
    this.cb.onCallEnded?.();
  }
}
