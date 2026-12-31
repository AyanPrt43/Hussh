#!/usr/bin/env node
/**
 * Comprehensive Automated Verification for All 16 Hussh Couple Games,
 * Multiplayer Session Lifecycle, Hidden-Answer Isolation & Security Rules.
 */

import assert from "assert";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  CoupleGameRoomEngine,
  GAME_DEFS,
  sanitizeSessionForViewer,
  verifyGameAuthProof,
  isEmojiOnlyText
} from "../src/games_engine.js";

async function makeTestIdentity(label) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pubJwk = publicKey.export({ format: "jwk" });
  const privJwk = privateKey.export({ format: "jwk" });
  const canon = `${pubJwk.crv}:${pubJwk.x}:${pubJwk.y}`;
  const fp = crypto.createHash("sha256").update(canon).digest("hex").slice(0, 8).toUpperCase();
  const signChallenge = async (roomHash, playerId, partnerId, nonce) => {
    const k = await globalThis.crypto.subtle.importKey("jwk", privJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    const msg = new TextEncoder().encode(`hussh-game-auth-v1:${roomHash}:${playerId}:${partnerId}:${nonce}`);
    const sig = await globalThis.crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, msg);
    return Buffer.from(sig).toString("base64");
  };
  return { label, playerId: `gp_${fp}`, pubJwk, signChallenge };
}

function setupBoundEngine(p1Id = "gp_AAA11111", p2Id = "gp_BBB22222") {
  const eng = new CoupleGameRoomEngine("a".repeat(64));
  assert.strictEqual(eng.bindAndAuthorizePlayer({ playerId: p1Id, partnerId: p2Id, displayName: "Ayan" }).ok, true);
  assert.strictEqual(eng.bindAndAuthorizePlayer({ playerId: p2Id, partnerId: p1Id, displayName: "Reshu" }).ok, true);
  return { eng, p1: p1Id, p2: p2Id };
}

function startActiveGame(eng, p1, p2, gameType, settings = {}) {
  const inv = eng.createInvite({ hostId: p1, gameType, settings });
  assert.strictEqual(inv.ok, true, `invite failed for ${gameType}: ${inv.error}`);
  assert.strictEqual(inv.session.status, "invited");
  const acc = eng.respondInvite({ sessionId: inv.session.id, playerId: p2, accept: true });
  assert.strictEqual(acc.ok, true, `accept failed for ${gameType}: ${acc.error}`);
  assert.strictEqual(acc.session.status, "active");
  return acc.session;
}

async function runTests() {
  // 1. Cryptographic Auth & Couple Isolation Security Checks
  const alice = await makeTestIdentity("Alice");
  const bob = await makeTestIdentity("Bob");
  const eve = await makeTestIdentity("Eve");
  const roomHash = "f".repeat(64);
  const nonce = "nonce-1234";

  const aliceSig = await alice.signChallenge(roomHash, alice.playerId, bob.playerId, nonce);
  assert.strictEqual(
    await verifyGameAuthProof({ roomHash, playerId: alice.playerId, partnerId: bob.playerId, nonce, ecdsaPubJwk: alice.pubJwk, sigB64: aliceSig }),
    true
  );
  // Spoofing playerId with wrong public key fails
  assert.strictEqual(
    await verifyGameAuthProof({ roomHash, playerId: bob.playerId, partnerId: alice.playerId, nonce, ecdsaPubJwk: alice.pubJwk, sigB64: aliceSig }),
    false
  );
  // Eve cannot enter bound Alice+Bob couple room
  const secEng = new CoupleGameRoomEngine(roomHash);
  assert.strictEqual(secEng.bindAndAuthorizePlayer({ playerId: alice.playerId, partnerId: bob.playerId, displayName: "Alice" }).ok, true);
  assert.strictEqual(secEng.bindAndAuthorizePlayer({ playerId: eve.playerId, partnerId: alice.playerId, displayName: "Eve" }).ok, false);

  // 2. Duplicate Invite Prevention, Decline, Cancel & Expiration
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const inv1 = eng.createInvite({ hostId: p1, gameType: "tic-tac-toe" });
    const inv2 = eng.createInvite({ hostId: p2, gameType: "rps" });
    assert.strictEqual(inv2.deduped, true, "Duplicate simultaneous invite must deduplicate");
    assert.strictEqual(inv2.session.id, inv1.session.id);

    // Host cannot accept own invite
    assert.strictEqual(eng.respondInvite({ sessionId: inv1.session.id, playerId: p1, accept: true }).ok, false);
    // Guest declines cleanly
    assert.strictEqual(eng.respondInvite({ sessionId: inv1.session.id, playerId: p2, accept: false }).session.status, "declined");

    // Expiration rejects late actions
    const t0 = 1000000;
    const invExp = eng.createInvite({ hostId: p1, gameType: "rps", now: t0 });
    assert.strictEqual(eng.respondInvite({ sessionId: invExp.session.id, playerId: p2, accept: true, now: t0 + 10 * 60 * 1000 }).ok, false);
    assert.strictEqual(invExp.session.status, "expired");
  }

  // 3. Test all 16 Games + Authoritative Rules & Hidden Answer Sanitization
  assert.strictEqual(Object.keys(GAME_DEFS).length, 16, "Catalog must contain all 16 games");

  // GAME 1: How Well Do You Know Me?
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "know-me", { customItems: ["Pizza?", "Coffee?"] });
    assert.strictEqual(s.state.totalRounds, 2);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "submit", payload: { selfAnswer: "Margherita", guessAnswer: "Latte" }, actionId: "a1" });
    // Duplicate replay protection
    const dup = eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "submit", payload: { selfAnswer: "Hacked", guessAnswer: "Hacked" }, actionId: "a1" });
    assert.strictEqual(dup.duplicate, true);

    // Hidden answer check BEFORE p2 submits
    const p2View = sanitizeSessionForViewer(s, p2);
    assert.strictEqual(p2View.state.submissions[p1], undefined, "p1 secret answers must NOT leak before both submit");

    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "submit", payload: { selfAnswer: "Latte", guessAnswer: "Cheese Pizza" } });
    assert.strictEqual(s.state.phase, "revealed");
    assert.strictEqual(s.state.scores[p1], 10); // exact match on Latte
    assert.strictEqual(s.state.scores[p2], 0);
    // Manual agreed close match from p1 confirms p2's guess!
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "agree-match" });
    assert.strictEqual(s.state.scores[p2], 10);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "next" });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "submit", payload: { selfAnswer: "Chai", guessAnswer: "Espresso" } });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "submit", payload: { selfAnswer: "Espresso", guessAnswer: "Chai" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "next" });
    assert.strictEqual(s.status, "completed");
    assert.ok(s.state.summaryText.includes("100%"));
  }

  // GAME 2: This or That
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "this-or-that", { customItems: [{ a: "Beach", b: "Mountains" }] });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "select", payload: { choice: "a" } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.submissions[p1], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "select", payload: { choice: "a" } });
    assert.strictEqual(s.state.lastMatched, true);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "next" });
    assert.strictEqual(s.status, "completed");
  }

  // GAME 3: Truth Time
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "truth-time", { customItems: ["Q1?", "Q2?"] });
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "answer", payload: { text: "Out of turn" } }).ok, false);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "toggle-fav" });
    assert.strictEqual(s.state.favourites.length, 1);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "skip" });
    assert.strictEqual(s.state.turnPlayerId, p2);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "answer", payload: { text: "Every morning call" } });
    assert.strictEqual(s.status, "completed");
  }

  // GAME 4: Emoji Love Story
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "emoji-story");
    assert.strictEqual(isEmojiOnlyText("hello"), false);
    assert.strictEqual(isEmojiOnlyText("🌧️🚗🎵❤️"), true);
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "compose", payload: { emojis: "text", meaning: "abc" } }).ok, false);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "compose", payload: { emojis: "🌧️🚗🎵❤️", meaning: "Rainy long drive" } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.secretMeaning, "", "Meaning must stay hidden until reveal");
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "guess", payload: { guess: "Rainy drive!" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "reveal", payload: { matched: true } });
    assert.strictEqual(s.state.scores[p2], 10);
  }

  // GAME 5: Complete My Sentence
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "complete-sentence", { customItems: ["You make me smile when..."] });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "submit", payload: { text: "you laugh" } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.submissions[p1], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "submit", payload: { text: "you sing" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "consent-memory", payload: { agree: true } });
    assert.strictEqual(s.state.memorySaveConsent[1][p2], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "consent-memory", payload: { agree: true } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "next" });
    assert.strictEqual(s.status, "completed");
  }

  // GAME 6: Tic-Tac-Toe
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "tic-tac-toe", { bestOf: 1 });
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "move", payload: { cell: 0 } }).ok, false, "Out of turn rejected");
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "move", payload: { cell: 0 } });
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "move", payload: { cell: 0 } }).ok, false, "Occupied cell rejected");
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "move", payload: { cell: 3 } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "move", payload: { cell: 1 } });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "move", payload: { cell: 4 } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "move", payload: { cell: 2 } });
    assert.strictEqual(s.status, "completed");
    assert.strictEqual(s.state.winnerId, p1);
    assert.deepStrictEqual(s.state.winLine, [0, 1, 2]);
    // Modifying completed game must be rejected
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "move", payload: { cell: 8 } }).ok, false);
  }

  // GAME 7: Rock Paper Scissors
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "rps", { bestOf: 3 });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "choose", payload: { choice: "rock" } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.submissions[p1], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "choose", payload: { choice: "scissors" } });
    assert.strictEqual(s.state.scores[p1], 1);
  }

  // GAME 8: Guess the Word
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "guess-word", { customItems: ["Sunset"] });
    assert.strictEqual(sanitizeSessionForViewer(s, p1).state.secretWord, "Sunset");
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.secretWord, "", "Secret word MUST NOT leak to guesser");
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "clue", payload: { clue: "It is a Sunset" } }).ok, false);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "clue", payload: { clue: "Golden evening sky" } });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "guess", payload: { guess: "sunset" } });
    assert.strictEqual(s.state.phase, "revealed");
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.secretWord, "Sunset");
  }

  // GAME 9: Draw & Guess
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "draw-guess", { customItems: ["Heart"] });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.secretWord, "");
    eng.applyAction({
      sessionId: s.id,
      playerId: p1,
      actionType: "stroke-add",
      payload: { stroke: { id: "s1", color: "#ef4444", width: 6, points: [{ x: 0.2, y: 0.3 }, { x: 0.5, y: 0.7 }] } }
    });
    assert.strictEqual(s.state.strokes.length, 1);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "stroke-undo" });
    assert.strictEqual(s.state.strokes.length, 0);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "stroke-redo" });
    assert.strictEqual(s.state.strokes.length, 1);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "guess", payload: { guess: "HEART" } });
    assert.strictEqual(s.state.phase, "revealed");
  }

  // GAME 10: Couple Trivia Battle
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "couple-trivia", { difficulty: "easy" });
    const v1 = sanitizeSessionForViewer(s, p1);
    assert.strictEqual(v1.state.questions[0].correct, undefined, "Correct option index MUST NOT be leaked before reveal");
    const actualCorrect = s.state.questions[0].correct;
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "answer", payload: { optionIdx: actualCorrect } });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "answer", payload: { optionIdx: (actualCorrect + 1) % 4 } });
    assert.strictEqual(s.state.phase, "revealed");
    assert.ok(s.state.scores[p1] >= 10);
    assert.strictEqual(s.state.scores[p2], 0);
  }

  // GAMES 11–16 (Flirty Category — Mutual Intensity Consent)
  // Verify gentler level wins when p1 requests spicy and p2 selects cute
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "truth-or-dare", { intensity: "spicy" });
    assert.strictEqual(s.state.phase, "consent");
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "flirty-consent", payload: { intensity: "cute" } });
    assert.strictEqual(s.state.intensity, "cute", "Gentler partner preference must be respected");
    assert.strictEqual(s.state.phase, "choose-kind");
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "pick-kind", payload: { kind: "truth" } });
    assert.strictEqual(s.state.phase, "respond");
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "skip" });
    assert.strictEqual(s.state.turnPlayerId, p2);
  }

  // GAME 12: Would You Rather — Spicy Edition
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "would-you-rather", { intensity: "romantic" });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "flirty-consent", payload: { intensity: "romantic" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "select", payload: { choice: "b" } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.submissions[p1], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "select", payload: { choice: "b" } });
    assert.strictEqual(s.state.lastMatched, true);
  }

  // GAME 13: Spin the Love Wheel
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "love-wheel", { intensity: "cute" });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "flirty-consent", payload: { intensity: "cute" } });
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "spin" }).ok, false);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "spin" });
    assert.strictEqual(s.state.phase, "challenge");
    assert.ok(s.state.currentChallenge && s.state.currentChallenge.prompt);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "complete" });
    assert.strictEqual(s.state.turnPlayerId, p2);
  }

  // GAME 14: Secret Desires
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "secret-desires", { intensity: "romantic" });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "flirty-consent", payload: { intensity: "romantic" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "submit", payload: { selectedIndices: [0, 2, 4] } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.submissions[p1], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "submit", payload: { selectedIndices: [2, 5] } });
    assert.deepStrictEqual(s.state.mutualMatches, [2]);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "finish" });
    assert.strictEqual(s.status, "completed");
    // Rematch test
    const rem = eng.rematch({ oldSessionId: s.id, hostId: p2 });
    assert.strictEqual(rem.ok, true);
    assert.strictEqual(rem.session.gameType, "secret-desires");
  }

  // GAME 15: Pick a Card
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "pick-a-card", { intensity: "cute" });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "flirty-consent", payload: { intensity: "cute" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "pick", payload: { cardIndex: 2 } });
    assert.ok(s.state.activePrompt);
    // Picking same card again fails cleanly
    assert.strictEqual(eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "pick", payload: { cardIndex: 2 } }).ok, false);
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "complete", payload: { text: "Love you!" } });
    assert.strictEqual(s.state.turnPlayerId, p2);
  }

  // GAME 16: How Romantic Am I?
  {
    const { eng, p1, p2 } = setupBoundEngine();
    const s = startActiveGame(eng, p1, p2, "how-romantic", { intensity: "romantic" });
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "flirty-consent", payload: { intensity: "romantic" } });
    eng.applyAction({ sessionId: s.id, playerId: p1, actionType: "submit", payload: { selfOpt: 1, predictOpt: 0 } });
    assert.strictEqual(sanitizeSessionForViewer(s, p2).state.submissions[p1], undefined);
    eng.applyAction({ sessionId: s.id, playerId: p2, actionType: "submit", payload: { selfOpt: 0, predictOpt: 1 } });
    assert.strictEqual(s.state.scores[p1], 10);
    assert.strictEqual(s.state.scores[p2], 10);
  }

  // 4. Static Security Audit: Games modules MUST NOT reference chat storage, private keys, or external origins
  const gameDir = path.resolve("public/js/games");
  for (const file of fs.readdirSync(gameDir)) {
    const content = fs.readFileSync(path.join(gameDir, file), "utf8");
    assert.strictEqual(/chatsByPeer|ecdsaPrivJwk|ecdhPrivJwk|encryptedVault|veil_encrypted_vaults_v1/.test(content), false, `Security boundary violated in ${file}`);
    assert.strictEqual(/https?:\/\/(?!veil-chat\.ayanpratap5\.workers\.dev)/.test(content), false, `No external third-party URLs allowed in ${file}`);
  }

  console.log("ALL 16 COUPLE GAMES, SECURITY, ISOLATION & MULTIPLAYER CHECKS PASSED!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
