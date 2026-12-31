/**
 * Hussh Isolated Couple Games Multiplayer Controller
 * - Receives ONLY a narrow bridge object (no vault, no chat history, no raw private keys).
 * - Connects to /game-ws/<gameRoomHash> with ECDSA challenge verification.
 * - Handles invitation lifecycle, state synchronization, reconnects, and idempotent actions.
 */

import { sha256Hex, randomToken } from "../crypto.js";
import { getRelayWsBase } from "../native.js";
import { getGameDef } from "./catalog.js";

export class GamesController {
  constructor(bridge) {
    this.bridge = bridge;
    this.ws = null;
    this.roomHash = "";
    this.partnerRef = null; // { contactId, channelHash, partnerId, partnerName, partnerAvatar }
    this.authed = false;
    this.connecting = false;
    this.reconnectTimer = null;
    this.reconnectDelayMs = 1200;
    this.pingTimer = null;
    this.pendingInvite = null; // { sessionId, gameType, category, title, intensity, hostName, hostContactId, channelHash, expiresAt }
    this.serverState = {
      couple: null,
      activeSession: null,
      history: [],
      prefs: { favourites: [] },
      onlinePlayerIds: []
    };
    this.uiState = {
      open: false,
      view: "home", // 'home' | 'lobby' | 'play' | 'history'
      category: "romantic",
      selectedGameId: null,
      pack: "Default",
      difficulty: "mixed",
      intensity: "cute",
      bestOf: 3,
      customRaw: "",
      customTruthsRaw: "",
      customDaresRaw: "",
      statusText: ""
    };
    this.outbox = [];
    this.autoJoinSessionId = null;
  }

  async deriveGameRoomHash(channelHash) {
    return sha256Hex(`hussh-game-room-v1:${channelHash}`);
  }

  getPlayerContext() {
    const p = this.bridge.getPlayerInfo?.();
    if (!p || !p.fingerprint) return null;
    return {
      playerId: `gp_${p.fingerprint}`,
      displayName: p.displayName || "You",
      avatarUrl: p.avatarUrl || "",
      ecdsaPubJwk: p.ecdsaPubJwk || null
    };
  }

  isPartnerOnline() {
    const partnerId = this.partnerRef?.partnerId;
    if (!partnerId) return false;
    return (this.serverState.onlinePlayerIds || []).includes(partnerId);
  }

  setPartner(partnerSummary) {
    if (!partnerSummary || !partnerSummary.channelHash || !partnerSummary.partnerFingerprint) {
      return;
    }
    const nextPartnerId = `gp_${partnerSummary.partnerFingerprint}`;
    const changed = this.partnerRef?.channelHash !== partnerSummary.channelHash;
    this.partnerRef = {
      contactId: partnerSummary.contactId,
      channelHash: partnerSummary.channelHash,
      partnerId: nextPartnerId,
      partnerName: partnerSummary.partnerName || "Partner",
      partnerAvatar: partnerSummary.partnerAvatar || ""
    };
    if (changed) {
      this.serverState = {
        couple: null,
        activeSession: null,
        history: [],
        prefs: { favourites: [] },
        onlinePlayerIds: []
      };
      this.connect().catch(() => {});
    }
  }

  disconnect() {
    clearTimeout(this.reconnectTimer);
    clearInterval(this.pingTimer);
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.authed = false;
    this.connecting = false;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
  }

  resetOnVaultLock() {
    this.disconnect();
    this.partnerRef = null;
    this.roomHash = "";
    this.pendingInvite = null;
    this.outbox = [];
    this.autoJoinSessionId = null;
    this.uiState.open = false;
    this.uiState.view = "home";
    this.uiState.selectedGameId = null;
    this.serverState = {
      couple: null,
      activeSession: null,
      history: [],
      prefs: { favourites: [] },
      onlinePlayerIds: []
    };
  }

  async connect() {
    const me = this.getPlayerContext();
    if (!me || !this.partnerRef?.channelHash) return;
    const roomHash = await this.deriveGameRoomHash(this.partnerRef.channelHash);
    if (this.ws && this.roomHash === roomHash && this.ws.readyState <= WebSocket.OPEN) {
      return;
    }
    this.disconnect();
    this.roomHash = roomHash;
    this.connecting = true;
    this.bridge.onRender?.();

    const ws = new WebSocket(`${getRelayWsBase()}/game-ws/${roomHash}`);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectDelayMs = 1200;
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (this.ws === ws && ws.readyState === WebSocket.OPEN && this.authed) {
          ws.send(JSON.stringify({ type: "game:sync-state" }));
        }
      }, 20000);
    };

    ws.onmessage = async (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }

      if (msg.type === "game:challenge" && msg.nonce) {
        const curMe = this.getPlayerContext();
        const partnerId = this.partnerRef?.partnerId;
        if (!curMe || !partnerId) return;
        try {
          const sig = await this.bridge.signChallenge(roomHash, curMe.playerId, partnerId, msg.nonce);
          if (this.ws === ws && ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: "game:auth",
                playerId: curMe.playerId,
                partnerId,
                displayName: curMe.displayName,
                ecdsaPubJwk: curMe.ecdsaPubJwk,
                sig
              })
            );
          }
        } catch {
          this.bridge.notifyToast?.("Could not authenticate game session");
        }
        return;
      }

      if (msg.type === "game:state") {
        const wasAuthed = this.authed;
        this.authed = true;
        this.connecting = false;
        this.serverState = {
          couple: msg.couple || null,
          activeSession: msg.activeSession || null,
          history: Array.isArray(msg.history) ? msg.history : [],
          prefs: msg.prefs || { favourites: [] },
          onlinePlayerIds: Array.isArray(msg.onlinePlayerIds) ? msg.onlinePlayerIds : []
        };

        // Check incoming invite against server session status so declined/expired invites clear automatically
        const actSess = this.serverState.activeSession;
        if (actSess && actSess.status === "invited" && actSess.guestId === me.playerId) {
          if (!this.pendingInvite || this.pendingInvite.sessionId !== actSess.id) {
            const def = getGameDef(actSess.gameType);
            this.pendingInvite = {
              sessionId: actSess.id,
              gameType: actSess.gameType,
              category: actSess.category,
              title: def?.title || actSess.title,
              intensity: actSess.state?.intensity || "cute",
              hostName: this.partnerRef?.partnerName || "Partner",
              hostContactId: this.partnerRef?.contactId || "",
              channelHash: this.partnerRef?.channelHash || "",
              expiresAt: actSess.expiresAt
            };
          }
        } else if (this.pendingInvite && (!actSess || actSess.id !== this.pendingInvite.sessionId || actSess.status !== "invited")) {
          this.pendingInvite = null;
        }

        if (actSess && actSess.status === "active") {
          this.uiState.selectedGameId = actSess.gameType;
          if (this.uiState.open && (this.uiState.view === "lobby" || this.autoJoinSessionId === actSess.id)) {
            this.uiState.view = "play";
            this.autoJoinSessionId = null;
          }
        } else if (actSess && actSess.status === "invited" && actSess.hostId === me.playerId && this.uiState.open) {
          this.uiState.selectedGameId = actSess.gameType;
          this.uiState.view = "lobby";
        }

        if (!wasAuthed && this.outbox.length > 0 && ws.readyState === WebSocket.OPEN) {
          const items = this.outbox.splice(0, this.outbox.length);
          for (const frame of items) ws.send(JSON.stringify(frame));
        }
        this.bridge.onRender?.();
        return;
      }

      if (msg.type === "game:invite-created" && msg.session) {
        const s = msg.session;
        if (this.partnerRef?.contactId) {
          this.bridge.sendInvitePing?.(this.partnerRef.contactId, {
            op: "invite",
            sessionId: s.id,
            gameType: s.gameType,
            category: s.category,
            title: s.title,
            intensity: s.state?.intensity || "cute",
            expiresAt: s.expiresAt
          });
        }
        return;
      }

      if (msg.type === "game:error" && msg.error) {
        this.bridge.notifyToast?.(msg.error);
      }
    };

    ws.onclose = () => {
      clearInterval(this.pingTimer);
      this.authed = false;
      this.connecting = false;
      if (this.ws === ws) {
        this.ws = null;
        this.bridge.onRender?.();
        if (this.partnerRef?.channelHash && (this.uiState.open || this.serverState.activeSession)) {
          const d = this.reconnectDelayMs;
          this.reconnectDelayMs = Math.min(8000, Math.round(d * 1.5));
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = setTimeout(() => this.connect().catch(() => {}), d);
        }
      }
    };
  }

  sendFrame(frame) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authed) {
      this.ws.send(JSON.stringify(frame));
      return true;
    }
    if (this.outbox.length < 30) {
      this.outbox.push(frame);
    }
    this.connect().catch(() => {});
    return false;
  }

  handleIncomingPartnerSignal(contactSummary, sigPayload) {
    if (!sigPayload || !contactSummary) return;
    if (sigPayload.op === "invite" && sigPayload.sessionId) {
      const def = getGameDef(sigPayload.gameType);
      this.pendingInvite = {
        sessionId: sigPayload.sessionId,
        gameType: sigPayload.gameType,
        category: sigPayload.category || def?.category || "romantic",
        title: sigPayload.title || def?.title || "Couple Game",
        intensity: sigPayload.intensity || "cute",
        hostName: contactSummary.partnerName || "Partner",
        hostContactId: contactSummary.contactId,
        partnerFingerprint: contactSummary.partnerFingerprint || "",
        channelHash: contactSummary.channelHash,
        expiresAt: sigPayload.expiresAt || Date.now() + 300000
      };
      this.setPartner(contactSummary);
      this.bridge.triggerHaptic?.("medium");
      this.bridge.onRender?.();
    } else if (sigPayload.op === "cancel" && this.pendingInvite?.sessionId === sigPayload.sessionId) {
      this.pendingInvite = null;
      this.bridge.onRender?.();
    }
  }

  parseCustomItems(gameId) {
    const def = getGameDef(gameId);
    const lines = String(this.uiState.customRaw || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (def?.supportsCustom === "pair-list") {
      return lines
        .map((l) => {
          const parts = l.split("|");
          if (parts.length < 2) return null;
          return { a: parts[0].trim(), b: parts[1].trim() };
        })
        .filter((x) => x && x.a && x.b);
    }
    return lines;
  }

  startInviteForSelectedGame() {
    const gId = this.uiState.selectedGameId;
    if (!gId) return;
    const customItems = this.parseCustomItems(gId);
    const customTruths = String(this.uiState.customTruthsRaw || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const customDares = String(this.uiState.customDaresRaw || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    this.sendFrame({
      type: "game:create-invite",
      gameType: gId,
      settings: {
        pack: this.uiState.pack || "Default",
        difficulty: this.uiState.difficulty || "mixed",
        intensity: this.uiState.intensity || "cute",
        bestOf: Number(this.uiState.bestOf) || 3,
        customItems,
        customTruths,
        customDares
      }
    });
  }

  acceptPendingInvite() {
    const inv = this.pendingInvite;
    if (!inv) return;
    this.setPartner({
      contactId: inv.hostContactId,
      channelHash: inv.channelHash,
      partnerFingerprint: inv.partnerFingerprint || this.partnerRef?.partnerId?.replace(/^gp_/, ""),
      partnerName: inv.hostName
    });
    this.autoJoinSessionId = inv.sessionId;
    this.uiState.open = true;
    this.uiState.category = inv.category || "romantic";
    this.uiState.selectedGameId = inv.gameType;
    this.uiState.view = "play";
    this.pendingInvite = null;
    this.sendFrame({
      type: "game:respond-invite",
      sessionId: inv.sessionId,
      accept: true
    });
    this.bridge.onRender?.();
  }

  declinePendingInvite() {
    const inv = this.pendingInvite;
    if (!inv) return;
    this.pendingInvite = null;
    this.sendFrame({
      type: "game:respond-invite",
      sessionId: inv.sessionId,
      accept: false
    });
    this.bridge.onRender?.();
  }

  cancelActiveInvite() {
    const s = this.serverState.activeSession;
    if (!s || s.status !== "invited") return;
    this.sendFrame({ type: "game:respond-invite", sessionId: s.id, accept: false });
    if (this.partnerRef?.contactId) {
      this.bridge.sendInvitePing?.(this.partnerRef.contactId, { op: "cancel", sessionId: s.id });
    }
  }

  sendGameAction(actionType, payload = {}) {
    const s = this.serverState.activeSession;
    if (!s) return;
    this.sendFrame({
      type: "game:action",
      sessionId: s.id,
      actionType,
      payload,
      actionId: `ga_${randomToken(8)}`
    });
  }

  requestRematch() {
    const s = this.serverState.activeSession;
    if (!s) return;
    this.sendFrame({ type: "game:rematch", oldSessionId: s.id });
  }

  toggleFavourite(gameType) {
    this.sendFrame({ type: "game:toggle-fav", gameType });
  }
}
