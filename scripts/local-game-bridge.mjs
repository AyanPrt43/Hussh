#!/usr/bin/env node
import readline from "readline";
import {
  CoupleGameRoomEngine,
  sanitizeSessionForViewer,
  verifyGameAuthProof
} from "../src/games_engine.js";

const engines = new Map();

function getEngine(roomHash) {
  let eng = engines.get(roomHash);
  if (!eng) {
    eng = new CoupleGameRoomEngine(roomHash);
    engines.set(roomHash, eng);
  }
  return eng;
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const { reqId, op, roomHash, playerId, partnerId, displayName, nonce, ecdsaPubJwk, sig, msg, onlinePlayerIds, viewers } = req;
  const eng = getEngine(roomHash);
  let out = { reqId, ok: false };

  try {
    if (op === "auth") {
      const okSig = await verifyGameAuthProof({
        roomHash,
        playerId,
        partnerId,
        nonce,
        ecdsaPubJwk,
        sigB64: sig
      });
      if (!okSig) {
        out = { reqId, ok: false, error: "Game authentication failed." };
      } else {
        const bind = eng.bindAndAuthorizePlayer({ playerId, partnerId, displayName });
        if (!bind.ok) {
          out = { reqId, ok: false, error: bind.error };
        } else {
          const perViewer = {};
          for (const vid of new Set([...(viewers || []), playerId])) {
            perViewer[vid] = { type: "game:state", ...eng.getStateForViewer(vid), onlinePlayerIds, authed: vid === playerId };
          }
          out = { reqId, ok: true, perViewer };
        }
      }
    } else if (op === "msg") {
      let res = { ok: false };
      let shouldBroadcast = false;
      if (msg.type === "game:sync-state") {
        const perViewer = {
          [playerId]: { type: "game:state", ...eng.getStateForViewer(playerId), onlinePlayerIds }
        };
        out = { reqId, ok: true, perViewer, onlySender: true };
        process.stdout.write(JSON.stringify(out) + "\n");
        return;
      } else if (msg.type === "game:create-invite") {
        res = eng.createInvite({ hostId: playerId, gameType: msg.gameType, settings: msg.settings || {} });
        shouldBroadcast = res.ok;
      } else if (msg.type === "game:respond-invite") {
        res = eng.respondInvite({ sessionId: msg.sessionId, playerId, accept: Boolean(msg.accept) });
        shouldBroadcast = res.ok;
      } else if (msg.type === "game:action") {
        res = eng.applyAction({
          sessionId: msg.sessionId,
          playerId,
          actionType: msg.actionType,
          payload: msg.payload || {},
          actionId: String(msg.actionId || "")
        });
        shouldBroadcast = res.ok && !res.duplicate;
      } else if (msg.type === "game:rematch") {
        res = eng.rematch({ oldSessionId: msg.oldSessionId, hostId: playerId });
        shouldBroadcast = res.ok;
      } else if (msg.type === "game:toggle-fav") {
        res = eng.toggleFavourite({ playerId, gameType: msg.gameType });
        if (res.ok) {
          out = {
            reqId,
            ok: true,
            perViewer: { [playerId]: { type: "game:state", ...eng.getStateForViewer(playerId), onlinePlayerIds } },
            onlySender: true
          };
          process.stdout.write(JSON.stringify(out) + "\n");
          return;
        }
      }
      if (!res.ok) {
        out = { reqId, ok: false, error: res.error || "Invalid game request." };
      } else {
        const perViewer = {};
        if (shouldBroadcast) {
          for (const vid of new Set([...(viewers || []), playerId])) {
            perViewer[vid] = { type: "game:state", ...eng.getStateForViewer(vid), onlinePlayerIds };
          }
        }
        out = {
          reqId,
          ok: true,
          perViewer,
          inviteCreated: msg.type === "game:create-invite" && res.session
            ? { type: "game:invite-created", session: sanitizeSessionForViewer(res.session, playerId), deduped: Boolean(res.deduped) }
            : null
        };
      }
    } else if (op === "presence") {
      const perViewer = {};
      for (const vid of new Set(viewers || [])) {
        perViewer[vid] = { type: "game:state", ...eng.getStateForViewer(vid), onlinePlayerIds };
      }
      out = { reqId, ok: true, perViewer };
    }
  } catch (err) {
    out = { reqId, ok: false, error: err?.message || "Bridge error" };
  }
  process.stdout.write(JSON.stringify(out) + "\n");
});
