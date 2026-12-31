/**
 * Hussh Couple Games Gameplay Renderer & Interactive Controls (All 16 Games)
 * Responsive layouts tailored separately for Mobile & Desktop viewports.
 */

import {
  DRAW_COLORS,
  EMOJI_STORY_PALETTE,
  GAME_SVGS,
  getCategoryDef,
  getGameDef
} from "./catalog.js";

function playerNameById(ctrl, pid) {
  const me = ctrl.getPlayerContext();
  if (me && pid === me.playerId) return me.displayName || "You";
  return ctrl.partnerRef?.partnerName || "Partner";
}

function renderScoreHeaderHtml({ ctrl, s, esc, renderAvatar }) {
  const me = ctrl.getPlayerContext();
  const st = s.state;
  const hostScore = st.scores?.[s.hostId] ?? 0;
  const guestScore = st.scores?.[s.guestId] ?? 0;
  const isMeHost = me?.playerId === s.hostId;
  const hostOnline = (ctrl.serverState.onlinePlayerIds || []).includes(s.hostId);
  const guestOnline = (ctrl.serverState.onlinePlayerIds || []).includes(s.guestId);
  const p1Name = isMeHost ? me?.displayName || "You" : ctrl.partnerRef?.partnerName || "Partner";
  const p2Name = !isMeHost ? me?.displayName || "You" : ctrl.partnerRef?.partnerName || "Partner";
  const p1Avatar = isMeHost ? me?.avatarUrl || "" : ctrl.partnerRef?.partnerAvatar || "";
  const p2Avatar = !isMeHost ? me?.avatarUrl || "" : ctrl.partnerRef?.partnerAvatar || "";

  return `
    <div class="games-hud-players">
      <div class="games-hud-pcard ${st.turnPlayerId === s.hostId ? "turn" : ""}">
        ${renderAvatar({ name: p1Name, avatarUrl: p1Avatar }, 34)}
        <div style="min-width:0;">
          <div class="games-hud-pname"><span class="games-status-dot ${hostOnline ? "on" : ""}"></span><span>${esc(p1Name)}</span></div>
          <div class="games-hud-pscore">${hostScore} pts</div>
        </div>
      </div>
      <div class="games-hud-round">
        <div class="games-round-pill">Round ${st.round || 1}/${st.totalRounds || 1}</div>
        ${
          s.category === "flirty" && st.intensity
            ? `<div class="games-int-tag">${esc(st.intensity.toUpperCase())}</div>`
            : ""
        }
      </div>
      <div class="games-hud-pcard right ${st.turnPlayerId === s.guestId ? "turn" : ""}">
        <div style="min-width:0;text-align:right;">
          <div class="games-hud-pname" style="justify-content:flex-end;"><span>${esc(p2Name)}</span><span class="games-status-dot ${guestOnline ? "on" : ""}"></span></div>
          <div class="games-hud-pscore">${guestScore} pts</div>
        </div>
        ${renderAvatar({ name: p2Name, avatarUrl: p2Avatar }, 34)}
      </div>
    </div>
  `;
}

function renderFlirtyConsentGateHtml({ ctrl, s, myId, esc, icons }) {
  const st = s.state;
  const myConsent = st.intensityConsent?.[myId];
  const partnerId = myId === s.hostId ? s.guestId : s.hostId;
  const partnerConsent = st.intensityConsent?.[partnerId];
  const partnerName = playerNameById(ctrl, partnerId);

  return `
    <div class="games-stage-card games-consent-gate">
      <div class="games-consent-note" style="margin-bottom:14px;">
        ${icons.lock}
        <span>Just for the two of you. Play only what feels comfortable. You can skip anything, anytime.</span>
      </div>
      <div style="font-size:18px;font-weight:700;margin-bottom:6px;">Confirm Comfort &amp; Intensity</div>
      <div class="txt-muted" style="font-size:13px;margin-bottom:16px;">
        Suggested level: <strong>${esc((st.intensity || "cute").toUpperCase())}</strong>. If you pick a gentler level, it automatically sets the room to the gentler choice for both of you.
      </div>
      <div class="games-seg-3" style="max-width:440px;margin:0 auto 16px;">
        ${["cute", "romantic", "spicy"]
          .map(
            (lvl) => `
          <button type="button" data-act="game-act" data-type="flirty-consent" data-payload='${JSON.stringify({ intensity: lvl })}' class="games-seg-opt ${myConsent === lvl ? "active" : ""}">
            ${lvl[0].toUpperCase() + lvl.slice(1)}
          </button>
        `
          )
          .join("")}
      </div>
      <div class="txt-muted" style="font-size:12.5px;">
        ${
          myConsent
            ? `You confirmed <strong>${esc(myConsent)}</strong>. Waiting for ${esc(partnerName)}...`
            : partnerConsent
              ? `${esc(partnerName)} picked <strong>${esc(partnerConsent)}</strong>. Tap your choice to begin.`
              : `Tap your preferred level above to start.`
        }
      </div>
    </div>
  `;
}

function renderFinishedScreenHtml({ ctrl, s, myId, esc, icons }) {
  const st = s.state;
  const g = getGameDef(s.gameType);
  const hostName = playerNameById(ctrl, s.hostId);
  const guestName = playerNameById(ctrl, s.guestId);
  const winTxt =
    st.winnerId === myId
      ? "You won this round! 🎉"
      : st.winnerId
        ? `${playerNameById(ctrl, st.winnerId)} won!`
        : st.summaryText || "Game Completed ❤️";

  return `
    <div class="games-stage-card games-end-card">
      <div class="games-card-ico lg" style="margin:0 auto;">${GAME_SVGS[s.gameType] || icons.heartRed}</div>
      <div style="font-size:22px;font-weight:700;margin-top:12px;">${esc(g?.title || s.title)}</div>
      <div class="games-end-summary">${esc(st.summaryText || winTxt)}</div>
      <div class="games-end-scores">
        <div class="games-end-score-pill"><span>${esc(hostName)}</span><strong>${st.scores?.[s.hostId] ?? 0}</strong></div>
        <div class="games-end-score-pill"><span>${esc(guestName)}</span><strong>${st.scores?.[s.guestId] ?? 0}</strong></div>
      </div>

      ${
        s.gameType === "truth-time" && Array.isArray(st.history) && st.history.length > 0
          ? `
        <div class="games-end-memories">
          <div style="font-size:13.5px;font-weight:700;margin-bottom:8px;">Shared Responses</div>
          ${st.history
            .filter((h) => !h.skipped)
            .map(
              (h) => `
            <div class="games-mem-row">
              <div class="txt-muted" style="font-size:11.5px;">${esc(h.question)}</div>
              <div style="font-size:13px;margin-top:3px;"><strong>${esc(playerNameById(ctrl, h.playerId))}:</strong> ${esc(h.answer || (h.voice ? "Voice Note" : ""))}</div>
            </div>
          `
            )
            .join("")}
          <button type="button" data-act="game-save-summary-us" class="games-mini-pill active" style="margin-top:10px;">
            Save Summary to Us Notes
          </button>
        </div>
      `
          : ""
      }

      <div class="games-end-actions">
        <button type="button" data-act="game-back-home" class="liquid-capsule games-btn-sec">Return to Games</button>
        <button type="button" data-act="game-rematch" class="games-btn-primary">Play Again</button>
      </div>
    </div>
  `;
}

function renderKnowMeStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const q = st.prompts?.[st.round - 1] || {};
  const mySub = st.submissions?.[myId];
  const otherSub = st.submissions?.[otherId];
  const partnerName = playerNameById(ctrl, otherId);

  if (st.phase === "submit") {
    if (mySub) {
      return `
        <div class="games-stage-card games-center-box">
          <div style="font-size:16px;font-weight:700;">Answers locked in ✓</div>
          <div class="txt-muted" style="font-size:13px;margin-top:6px;">Waiting for ${esc(partnerName)} to answer "${esc(q.q)}"...</div>
        </div>
      `;
    }
    const opts = Array.isArray(q.options) && q.options.length > 0 ? q.options : [];
    return `
      <form id="game-knowme-form" class="games-stage-card">
        <div class="games-prompt-kicker">Question ${st.round} of ${st.totalRounds}</div>
        <div class="games-prompt-title">${esc(q.q || "")}</div>
        <div class="games-split-inputs">
          <div class="games-input-col">
            <label class="games-field-lbl">1. Your honest answer</label>
            ${
              opts.length
                ? `<div class="games-chips-wrap" style="margin-bottom:8px;">
                     ${opts.map((o) => `<button type="button" data-act="game-km-fill" data-target="self" data-val="${esc(o)}" class="games-mini-pill">${esc(o)}</button>`).join("")}
                   </div>`
                : ""
            }
            <input id="km-self-in" type="text" required maxlength="140" placeholder="Type your real answer..." class="us-input" />
          </div>
          <div class="games-input-col">
            <label class="games-field-lbl">2. Your guess for ${esc(partnerName)}</label>
            ${
              opts.length
                ? `<div class="games-chips-wrap" style="margin-bottom:8px;">
                     ${opts.map((o) => `<button type="button" data-act="game-km-fill" data-target="guess" data-val="${esc(o)}" class="games-mini-pill">${esc(o)}</button>`).join("")}
                   </div>`
                : ""
            }
            <input id="km-guess-in" type="text" required maxlength="140" placeholder="Guess ${esc(partnerName)}'s answer..." class="us-input" />
          </div>
        </div>
        <button type="submit" class="games-btn-primary" style="width:100%;margin-top:14px;">Lock Both Answers</button>
      </form>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim">
      <div class="games-prompt-kicker">Revealed · Round ${st.round}</div>
      <div class="games-prompt-title">${esc(q.q || "")}</div>
      <div class="games-compare-grid">
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">Your Guess vs ${esc(partnerName)}'s Truth</div>
          <div style="margin-top:8px;font-size:14px;"><strong>Your guess:</strong> ${esc(mySub?.guessAnswer || "")}</div>
          <div style="margin-top:4px;font-size:14px;color:var(--accent);"><strong>${esc(partnerName)}'s truth:</strong> ${esc(otherSub?.selfAnswer || "")}</div>
          <div class="games-match-tag ${st.exactMatches?.[myId] || st.manualMatched?.[myId] ? "yes" : ""}">
            ${st.exactMatches?.[myId] || st.manualMatched?.[myId] ? "+10 Points Matched ❤️" : "Different answers"}
          </div>
        </div>
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">${esc(partnerName)}'s Guess vs Your Truth</div>
          <div style="margin-top:8px;font-size:14px;"><strong>${esc(partnerName)}'s guess:</strong> ${esc(otherSub?.guessAnswer || "")}</div>
          <div style="margin-top:4px;font-size:14px;color:var(--accent);"><strong>Your truth:</strong> ${esc(mySub?.selfAnswer || "")}</div>
          ${
            st.exactMatches?.[otherId] || st.manualMatched?.[otherId]
              ? `<div class="games-match-tag yes">+10 Points Matched ❤️</div>`
              : `<button type="button" data-act="game-act" data-type="agree-match" class="games-mini-pill active" style="margin-top:10px;">Mark Close Match (+10)</button>`
          }
        </div>
      </div>
      <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:16px;">
        ${st.round >= st.totalRounds ? "See Compatibility Score" : "Next Question"}
      </button>
    </div>
  `;
}

function renderChoiceMatchStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const item = st.prompts?.[st.round - 1] || {};
  const myChoice = st.submissions?.[myId];
  const otherChoice = st.submissions?.[otherId];
  const partnerName = playerNameById(ctrl, otherId);
  const partnerLocked = (st.submittedBy || []).includes(otherId);

  if (st.phase === "submit") {
    return `
      <div class="games-stage-card">
        <div class="games-prompt-kicker">${s.gameType === "would-you-rather" ? "Would You Rather" : "This or That"} · ${st.round}/${st.totalRounds}</div>
        <div class="games-choice-duo">
          <button type="button" data-act="game-act" data-type="select" data-payload='{"choice":"a"}' class="games-duo-card ${myChoice === "a" ? "selected" : ""}" ${myChoice ? "disabled" : ""}>
            <span class="games-duo-tag">Option A</span>
            <span class="games-duo-text">${esc(item.a || "")}</span>
            ${myChoice === "a" ? `<span class="games-duo-lock">Locked ✓</span>` : ""}
          </button>
          <div class="games-duo-or">or</div>
          <button type="button" data-act="game-act" data-type="select" data-payload='{"choice":"b"}' class="games-duo-card ${myChoice === "b" ? "selected" : ""}" ${myChoice ? "disabled" : ""}>
            <span class="games-duo-tag">Option B</span>
            <span class="games-duo-text">${esc(item.b || "")}</span>
            ${myChoice === "b" ? `<span class="games-duo-lock">Locked ✓</span>` : ""}
          </button>
        </div>
        <div class="txt-muted" style="text-align:center;font-size:12.5px;margin-top:12px;">
          ${
            myChoice
              ? partnerLocked
                ? "Revealing..."
                : `Your choice is hidden until ${esc(partnerName)} chooses...`
              : partnerLocked
                ? `${esc(partnerName)} already locked in — pick yours!`
                : "Select your option privately."
          }
        </div>
      </div>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim">
      <div class="games-match-hero ${st.lastMatched ? "yes" : ""}">
        ${st.lastMatched ? "Same Wavelength! ❤️" : "Opposites Attract 😉"}
      </div>
      <div class="games-compare-grid" style="margin-top:12px;">
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">Your Pick</div>
          <div style="font-size:17px;font-weight:700;margin-top:6px;">${esc(myChoice === "a" ? item.a : item.b)}</div>
        </div>
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">${esc(partnerName)}'s Pick</div>
          <div style="font-size:17px;font-weight:700;margin-top:6px;">${esc(otherChoice === "a" ? item.a : item.b)}</div>
        </div>
      </div>
      <div class="txt-muted" style="text-align:center;font-size:12.5px;margin-top:10px;">
        Matches so far: ${st.matchCount || 0} / ${st.round}
      </div>
      <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:14px;">
        ${st.round >= st.totalRounds ? "Finish & View Sync %" : "Next Question"}
      </button>
    </div>
  `;
}

function renderTruthTimeStage(ctrl, s, myId, esc, icons) {
  const st = s.state;
  const qObj = st.prompts?.[st.round - 1] || {};
  const isMyTurn = st.turnPlayerId === myId;
  const isFav = (st.favourites || []).includes(st.round - 1);
  const activeName = playerNameById(ctrl, st.turnPlayerId);

  return `
    <div class="games-stage-card games-truth-layout">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <span class="games-prompt-kicker">${esc(qObj.cat || "Truth")} · Turn: ${esc(activeName)}</span>
        <button type="button" data-act="game-act" data-type="toggle-fav" class="games-fav-btn ${isFav ? "active" : ""}" aria-label="Favourite Question">
          ${isFav ? icons.heartRed : icons.heart}
        </button>
      </div>
      <div class="games-prompt-title" style="margin-top:8px;">${esc(qObj.q || "")}</div>

      ${
        isMyTurn
          ? `
        <form id="game-truth-form" style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">
          <textarea id="truth-ans-in" rows="3" placeholder="Share honestly from the heart..." maxlength="500" class="us-textarea"></textarea>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
            <button type="button" data-act="game-act" data-type="skip" class="liquid-capsule games-btn-sec">Skip Question</button>
            <button type="submit" class="games-btn-primary">Send Answer</button>
          </div>
        </form>
      `
          : `
        <div class="games-wait-pill">Listening... Waiting for ${esc(activeName)} to answer.</div>
      `
      }

      ${
        Array.isArray(st.history) && st.history.length > 0
          ? `
        <div class="games-history-feed">
          <div class="txt-muted" style="font-size:12px;font-weight:600;margin-bottom:6px;">Earlier Turns</div>
          ${st.history
            .slice(-3)
            .reverse()
            .map(
              (h) => `
            <div class="games-mem-row">
              <div class="txt-muted" style="font-size:11.5px;">${esc(h.question)}</div>
              <div style="font-size:13px;margin-top:2px;"><strong>${esc(playerNameById(ctrl, h.playerId))}:</strong> ${esc(h.answer)}</div>
            </div>
          `
            )
            .join("")}
        </div>
      `
          : ""
      }
    </div>
  `;
}

function renderEmojiStoryStage(ctrl, s, myId, esc) {
  const st = s.state;
  const isDescriber = st.describerId === myId;
  const describerName = playerNameById(ctrl, st.describerId);
  const guesserName = playerNameById(ctrl, st.guesserId);

  if (st.phase === "compose") {
    if (!isDescriber) {
      return `
        <div class="games-stage-card games-center-box">
          <div style="font-size:17px;font-weight:700;">${esc(describerName)} is crafting an Emoji Love Story...</div>
          <div class="txt-muted" style="font-size:13px;margin-top:6px;">Get ready to guess the shared memory!</div>
        </div>
      `;
    }
    return `
      <form id="game-emoji-compose-form" class="games-stage-card">
        <div class="games-prompt-kicker">Your Turn to Describe · Round ${st.round}/${st.totalRounds}</div>
        <div class="games-prompt-title">Tell a memory using emojis only</div>
        <div id="emoji-story-preview" class="games-emoji-box">Tap emojis below...</div>
        <input id="emoji-story-val" type="hidden" value="" />
        <div class="games-emoji-palette">
          ${EMOJI_STORY_PALETTE.map(
            (em) => `<button type="button" data-act="game-emoji-add" data-em="${em}" class="games-emoji-key">${em}</button>`
          ).join("")}
          <button type="button" data-act="game-emoji-bs" class="games-emoji-key aux">⌫</button>
          <button type="button" data-act="game-emoji-clr" class="games-emoji-key aux">Clear</button>
        </div>
        <label class="games-field-lbl" style="margin-top:12px;">Hidden Memory Meaning (kept secret from partner)</label>
        <input id="emoji-meaning-in" type="text" required maxlength="180" placeholder="e.g. Our rainy late night drive..." class="us-input" />
        <input id="emoji-hint-in" type="text" maxlength="100" placeholder="Optional hint..." class="us-input" style="margin-top:8px;" />
        <button type="submit" class="games-btn-primary" style="width:100%;margin-top:12px;">Send Emoji Story</button>
      </form>
    `;
  }

  if (st.phase === "guess") {
    return `
      <div class="games-stage-card">
        <div class="games-prompt-kicker">Guess the Memory · Round ${st.round}/${st.totalRounds}</div>
        <div class="games-emoji-stage-display">${esc(st.emojis)}</div>
        ${st.hintText ? `<div class="txt-muted" style="text-align:center;font-size:12.5px;margin-top:6px;">Hint: ${esc(st.hintText)}</div>` : ""}
        <div class="games-history-feed" style="margin-top:12px;">
          ${(st.guesses || []).map((g) => `<div class="games-mem-row"><strong>${esc(guesserName)}:</strong> ${esc(g.text)}</div>`).join("") || `<div class="txt-muted" style="font-size:12.5px;">No guesses submitted yet.</div>`}
        </div>
        ${
          !isDescriber
            ? `
          <form id="game-emoji-guess-form" style="display:flex;gap:8px;margin-top:12px;">
            <input id="emoji-guess-in" type="text" required maxlength="180" placeholder="What memory is this?" class="us-input" style="flex:1;" />
            <button type="submit" class="games-btn-primary">Guess</button>
          </form>
        `
            : `
          <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" data-act="game-act" data-type="reveal" data-payload='{"matched":true}' class="games-btn-primary" style="flex:1;">They Guessed It! (+10)</button>
            <button type="button" data-act="game-act" data-type="reveal" data-payload='{"matched":false}' class="liquid-capsule games-btn-sec" style="flex:1;">Reveal Answer</button>
          </div>
        `
        }
      </div>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim" style="text-align:center;">
      <div class="games-emoji-stage-display">${esc(st.emojis)}</div>
      <div class="txt-muted" style="font-size:12.5px;margin-top:8px;">Actual Memory:</div>
      <div style="font-size:19px;font-weight:700;margin-top:4px;color:var(--accent);">${esc(st.secretMeaning)}</div>
      <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:16px;">
        ${st.round >= st.totalRounds ? "Finish Game" : "Switch Roles · Next Round"}
      </button>
    </div>
  `;
}

function renderCompleteSentenceStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const prompt = st.prompts?.[st.round - 1] || {};
  const mySub = st.submissions?.[myId];
  const otherSub = st.submissions?.[otherId];
  const partnerName = playerNameById(ctrl, otherId);
  const myConsent = Boolean(st.memorySaveConsent?.[st.round]?.[myId]);
  const otherConsent = Boolean(st.memorySaveConsent?.[st.round]?.[otherId]);
  const bothAgreed = myConsent && otherConsent;

  if (st.phase === "submit") {
    return `
      <div class="games-stage-card">
        <div class="games-prompt-kicker">Complete My Sentence · ${st.round}/${st.totalRounds}</div>
        <div class="games-prompt-title">${esc(prompt.stem || "")}</div>
        ${
          mySub
            ? `<div class="games-wait-pill">Locked in: "${esc(mySub)}" · Waiting for ${esc(partnerName)}...</div>`
            : `<form id="game-cs-form" style="margin-top:12px;display:flex;flex-direction:column;gap:10px;">
                 <textarea id="cs-text-in" rows="3" required maxlength="240" placeholder="Finish the sentence..." class="us-textarea"></textarea>
                 <button type="submit" class="games-btn-primary">Lock Sentence</button>
               </form>`
        }
      </div>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim">
      <div class="games-prompt-kicker">Revealed Together</div>
      <div class="games-prompt-title">${esc(prompt.stem || "")}</div>
      <div class="games-compare-grid">
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">You wrote</div>
          <div style="font-size:15px;font-weight:600;margin-top:6px;">${esc(mySub || "")}</div>
        </div>
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">${esc(partnerName)} wrote</div>
          <div style="font-size:15px;font-weight:600;margin-top:6px;">${esc(otherSub || "")}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <button type="button" data-act="game-cs-consent" class="games-mini-pill ${myConsent ? "active" : ""}">
          ${bothAgreed ? "Mutual Consent Granted · Save Now" : myConsent ? `Waiting for ${esc(partnerName)} to agree...` : "Consent to Save to Memories"}
        </button>
        ${
          bothAgreed
            ? `<button type="button" data-act="game-save-round-memory" class="games-mini-pill active" style="background:#ef4444;color:#fff;border-color:#ef4444;">Save to Us Notes</button>`
            : ""
        }
      </div>
      <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:14px;">
        ${st.round >= st.totalRounds ? "Finish Game" : "Next Sentence"}
      </button>
    </div>
  `;
}

function renderTicTacToeStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const myMark = st.marks?.[myId] || "X";
  const partnerMark = st.marks?.[otherId] || "O";
  const isMyTurn = st.phase === "playing" && st.turnPlayerId === myId;
  const winSet = new Set(st.winLine || []);
  const partnerName = playerNameById(ctrl, otherId);

  const lineCoords = {
    "0,1,2": { x1: 16, y1: 50, x2: 284, y2: 50 },
    "3,4,5": { x1: 16, y1: 150, x2: 284, y2: 150 },
    "6,7,8": { x1: 16, y1: 250, x2: 284, y2: 250 },
    "0,3,6": { x1: 50, y1: 16, x2: 50, y2: 284 },
    "1,4,7": { x1: 150, y1: 16, x2: 150, y2: 284 },
    "2,5,8": { x1: 250, y1: 16, x2: 250, y2: 284 },
    "0,4,8": { x1: 20, y1: 20, x2: 280, y2: 280 },
    "2,4,6": { x1: 280, y1: 20, x2: 20, y2: 280 }
  };
  const winKey = st.winLine ? st.winLine.join(",") : "";
  const coords = lineCoords[winKey] || null;

  return `
    <div class="games-ttt-desktop-wrap">
      <div class="games-ttt-sidecard ${st.turnPlayerId === myId ? "active" : ""}">
        <div class="games-ttt-badge ${myMark === "X" ? "x" : "o"}">${myMark}</div>
        <div style="font-size:14px;font-weight:700;margin-top:6px;">You</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;">${st.scores?.[myId] ?? 0}</div>
      </div>

      <div class="games-stage-card games-ttt-center">
        <div class="games-ttt-status">
          ${
            st.phase === "round-end"
              ? st.roundWinnerId === myId
                ? "You won this round! 🎉"
                : st.roundWinnerId
                  ? `${esc(partnerName)} won this round`
                  : "Round ended in a Draw"
              : isMyTurn
                ? `Your Turn (${myMark})`
                : `${esc(partnerName)}'s Turn (${partnerMark})`
          }
        </div>
        <div class="games-ttt-board-wrap">
          <div class="games-ttt-board">
            ${(st.board || [])
              .map((cell, idx) => {
                const isWinCell = winSet.has(idx);
                return `
                  <button
                    type="button"
                    data-act="game-act"
                    data-type="move"
                    data-payload='${JSON.stringify({ cell: idx })}'
                    class="games-ttt-cell ${cell === "X" ? "is-x" : cell === "O" ? "is-o" : ""} ${isWinCell ? "win" : ""}"
                    ${cell !== null || !isMyTurn ? "disabled" : ""}
                    aria-label="Cell ${idx + 1}"
                  >
                    ${cell ? `<span class="games-ttt-mark">${cell}</span>` : ""}
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            coords
              ? `<svg class="games-ttt-win-svg" viewBox="0 0 300 300" aria-hidden="true">
                   <line x1="${coords.x1}" y1="${coords.y1}" x2="${coords.x2}" y2="${coords.y2}" />
                 </svg>`
              : ""
          }
        </div>
        ${
          st.phase === "round-end"
            ? `<button type="button" data-act="game-act" data-type="next-round" class="games-btn-primary" style="width:100%;margin-top:12px;">Next Round</button>`
            : ""
        }
      </div>

      <div class="games-ttt-sidecard ${st.turnPlayerId === otherId ? "active" : ""}">
        <div class="games-ttt-badge ${partnerMark === "X" ? "x" : "o"}">${partnerMark}</div>
        <div style="font-size:14px;font-weight:700;margin-top:6px;">${esc(partnerName)}</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;">${st.scores?.[otherId] ?? 0}</div>
      </div>
    </div>
  `;
}

function renderRpsStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const myChoice = st.submissions?.[myId];
  const otherChoice = st.submissions?.[otherId];
  const partnerName = playerNameById(ctrl, otherId);
  const partnerLocked = (st.submittedBy || []).includes(otherId);
  const emojiMap = { rock: "🪨", paper: "📄", scissors: "✂️" };

  if (st.phase === "choose") {
    return `
      <div class="games-stage-card" style="text-align:center;">
        <div class="games-prompt-kicker">Best of ${st.bestOf} · Round ${st.round}</div>
        <div class="games-prompt-title">Pick Your Move Privately</div>
        <div class="games-rps-grid">
          ${["rock", "paper", "scissors"]
            .map(
              (mv) => `
            <button type="button" data-act="game-act" data-type="choose" data-payload='${JSON.stringify({ choice: mv })}' class="games-rps-btn ${myChoice === mv ? "selected" : ""}" ${myChoice ? "disabled" : ""}>
              <span class="games-rps-ico">${emojiMap[mv]}</span>
              <span>${mv[0].toUpperCase() + mv.slice(1)}</span>
            </button>
          `
            )
            .join("")}
        </div>
        <div class="txt-muted" style="font-size:13px;margin-top:14px;">
          ${myChoice ? `Locked ${emojiMap[myChoice]} · Waiting for ${esc(partnerName)}...` : partnerLocked ? `${esc(partnerName)} locked in!` : "Neither choice is visible until both pick."}
        </div>
      </div>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim" style="text-align:center;">
      <div class="games-match-hero ${st.roundWinnerId === myId ? "yes" : ""}">
        ${st.roundWinnerId === myId ? "You won this round! 🎉" : st.roundWinnerId ? `${esc(partnerName)} won this round` : "Draw!"}
      </div>
      <div class="games-compare-grid" style="margin-top:14px;">
        <div class="games-compare-card">
          <div style="font-size:38px;">${emojiMap[myChoice] || "❓"}</div>
          <div style="font-weight:700;margin-top:6px;">You (${esc(myChoice || "")})</div>
        </div>
        <div class="games-compare-card">
          <div style="font-size:38px;">${emojiMap[otherChoice] || "❓"}</div>
          <div style="font-weight:700;margin-top:6px;">${esc(partnerName)} (${esc(otherChoice || "")})</div>
        </div>
      </div>
      <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:14px;">Next Round</button>
    </div>
  `;
}

function renderGuessWordStage(ctrl, s, myId, esc) {
  const st = s.state;
  const isClue = st.clueGiverId === myId;
  const remSec = st.phase === "playing" ? Math.max(0, Math.ceil(((st.roundStartedAt || Date.now()) + (st.roundDurationMs || 60000) - Date.now()) / 1000)) : 0;

  return `
    <div class="games-stage-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span class="games-prompt-kicker">Category: ${esc(st.wordCategory || "Word")}</span>
        ${st.phase === "playing" ? `<span class="games-timer-pill" data-round-deadline="${(st.roundStartedAt || Date.now()) + (st.roundDurationMs || 60000)}">${remSec}s</span>` : ""}
      </div>

      ${
        isClue || st.phase === "revealed"
          ? `
        <div class="games-secret-word-box">
          <div class="txt-muted" style="font-size:11.5px;">${st.phase === "revealed" ? "Secret Word" : "Your Secret Word (hidden from partner)"}</div>
          <div style="font-size:26px;font-weight:800;letter-spacing:0.04em;margin-top:2px;">${esc(st.secretWord || "")}</div>
        </div>
      `
          : `
        <div class="games-secret-word-box">
          <div class="txt-muted" style="font-size:11.5px;">Guess the hidden word</div>
          <div style="font-size:24px;font-weight:700;letter-spacing:0.18em;margin-top:4px;">${esc(st.hintRevealedText || "•••••")}</div>
        </div>
      `
      }

      <div class="games-history-feed" style="margin-top:12px;">
        <div class="txt-muted" style="font-size:12px;font-weight:600;margin-bottom:4px;">Clues from Clue Giver</div>
        ${(st.clues || []).map((cl) => `<div class="games-mem-row">💡 ${esc(cl)}</div>`).join("") || `<div class="txt-muted" style="font-size:12.5px;">No clues yet.</div>`}
      </div>

      <div class="games-history-feed" style="margin-top:10px;">
        <div class="txt-muted" style="font-size:12px;font-weight:600;margin-bottom:4px;">Guesses</div>
        ${(st.guesses || []).map((g) => `<div class="games-mem-row">${g.correct ? "✅" : "•"} ${esc(g.text)}</div>`).join("") || `<div class="txt-muted" style="font-size:12.5px;">No guesses yet.</div>`}
      </div>

      ${
        st.phase === "playing"
          ? isClue
            ? `
          <form id="game-gw-clue-form" style="display:flex;gap:8px;margin-top:12px;">
            <input id="gw-clue-in" type="text" required maxlength="120" placeholder="Give a clue without saying the word..." class="us-input" style="flex:1;" />
            <button type="submit" class="games-btn-primary">Send Clue</button>
          </form>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button type="button" data-act="game-act" data-type="hint-letter" class="liquid-capsule games-btn-sec" style="flex:1;">Reveal 1 Letter</button>
            <button type="button" data-act="game-act" data-type="skip-word" class="liquid-capsule games-btn-sec" style="flex:1;">Skip / Reveal</button>
          </div>
        `
            : `
          <form id="game-gw-guess-form" style="display:flex;gap:8px;margin-top:12px;">
            <input id="gw-guess-in" type="text" required maxlength="60" placeholder="Type your guess..." class="us-input" style="flex:1;" />
            <button type="submit" class="games-btn-primary">Guess</button>
          </form>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button type="button" data-act="game-act" data-type="hint-letter" class="liquid-capsule games-btn-sec" style="flex:1;">Get Letter Hint</button>
            <button type="button" data-act="game-act" data-type="skip-word" class="liquid-capsule games-btn-sec" style="flex:1;">Reveal Word</button>
          </div>
        `
          : `
        <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:14px;">
          ${st.round >= st.totalRounds ? "Finish Game" : "Switch Roles · Next Word"}
        </button>
      `
      }
    </div>
  `;
}

function renderDrawGuessStage(ctrl, s, myId, esc) {
  const st = s.state;
  const isDrawer = st.drawerId === myId;
  const drawerName = playerNameById(ctrl, st.drawerId);
  const remSec = st.phase === "drawing" ? Math.max(0, Math.ceil(((st.roundStartedAt || Date.now()) + (st.roundDurationMs || 75000) - Date.now()) / 1000)) : 0;

  return `
    <div class="games-draw-desktop-wrap">
      <div class="games-stage-card games-draw-canvas-panel">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <span class="games-prompt-kicker">${isDrawer ? `Draw: ${esc(st.secretWord || "")}` : `${esc(drawerName)} is drawing · ${esc(st.wordCategory || "")}`}</span>
          ${st.phase === "drawing" ? `<span class="games-timer-pill" data-round-deadline="${(st.roundStartedAt || Date.now()) + (st.roundDurationMs || 75000)}">${remSec}s</span>` : `<span class="games-round-pill">Word: ${esc(st.secretWord || "")}</span>`}
        </div>

        <div class="games-canvas-frame">
          <canvas id="hussh-game-draw-canvas" width="900" height="560"></canvas>
        </div>

        ${
          isDrawer && st.phase === "drawing"
            ? `
          <div class="games-draw-toolbar">
            <div class="games-draw-colors">
              ${DRAW_COLORS.map(
                (col) => `<button type="button" data-act="game-draw-color" data-col="${col}" class="games-color-dot ${ctrl.drawTool?.color === col && !ctrl.drawTool?.erase ? "active" : ""}" style="background:${col};"></button>`
              ).join("")}
            </div>
            <div class="games-draw-btns">
              ${[3, 7, 14]
                .map(
                  (w) => `<button type="button" data-act="game-draw-size" data-size="${w}" class="games-mini-pill ${(ctrl.drawTool?.width || 5) === w ? "active" : ""}">${w}px</button>`
                )
                .join("")}
              <button type="button" data-act="game-draw-eraser" class="games-mini-pill ${ctrl.drawTool?.erase ? "active" : ""}">Eraser</button>
              <button type="button" data-act="game-act" data-type="stroke-undo" class="games-mini-pill">Undo</button>
              <button type="button" data-act="game-act" data-type="stroke-redo" class="games-mini-pill">Redo</button>
              <button type="button" data-act="game-act" data-type="canvas-clear" class="games-mini-pill">Clear</button>
            </div>
          </div>
        `
            : ""
        }
      </div>

      <div class="games-stage-card games-draw-side-panel">
        <div style="font-size:14.5px;font-weight:700;">Live Guesses</div>
        ${st.hintPattern ? `<div class="games-mini-pill active" style="margin-top:8px;text-align:center;">Hint: ${esc(st.hintPattern)}</div>` : ""}
        <div class="games-history-feed" style="flex:1;min-height:130px;margin-top:10px;">
          ${(st.guesses || []).map((g) => `<div class="games-mem-row">${g.correct ? "✅" : "•"} ${esc(g.text)}</div>`).join("") || `<div class="txt-muted" style="font-size:12.5px;">Guesses appear here live.</div>`}
        </div>
        ${
          st.phase === "drawing"
            ? !isDrawer
              ? `
            <form id="game-dg-guess-form" style="display:flex;gap:8px;margin-top:10px;">
              <input id="dg-guess-in" type="text" required maxlength="60" placeholder="Guess the drawing..." class="us-input" style="flex:1;" />
              <button type="submit" class="games-btn-primary">Send</button>
            </form>
            <button type="button" data-act="game-act" data-type="hint" class="liquid-capsule games-btn-sec" style="width:100%;margin-top:8px;">Show Word Hint</button>
          `
              : `
            <div style="display:flex;gap:8px;margin-top:10px;">
              <button type="button" data-act="game-act" data-type="hint" class="liquid-capsule games-btn-sec" style="flex:1;">Send Hint</button>
              <button type="button" data-act="game-act" data-type="reveal" class="liquid-capsule games-btn-sec" style="flex:1;">Reveal</button>
            </div>
          `
            : `
          <div style="font-size:15px;font-weight:700;color:var(--accent);margin-top:10px;">Answer: ${esc(st.secretWord || "")}</div>
          <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:10px;">
            ${st.round >= st.totalRounds ? "Finish Game" : "Switch Roles · Next Drawing"}
          </button>
        `
        }
      </div>
    </div>
  `;
}

function renderCoupleTriviaStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const q = st.questions?.[st.round - 1] || {};
  const mySub = st.submissions?.[myId];
  const otherSub = st.submissions?.[otherId];
  const partnerName = playerNameById(ctrl, otherId);
  const remSec = st.phase === "question" ? Math.max(0, Math.ceil(((st.roundStartedAt || Date.now()) + (st.roundDurationMs || 25000) - Date.now()) / 1000)) : 0;

  return `
    <div class="games-trivia-desktop-wrap">
      <div class="games-stage-card" style="flex:1;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span class="games-prompt-kicker">${esc(q.cat || "Trivia")} · Q${st.round}/${st.totalRounds}</span>
          ${st.phase === "question" ? `<span class="games-timer-pill" data-round-deadline="${(st.roundStartedAt || Date.now()) + (st.roundDurationMs || 25000)}">${remSec}s</span>` : ""}
        </div>
        <div class="games-prompt-title" style="margin-top:8px;">${esc(q.q || "")}</div>
        <div class="games-trivia-opts">
          ${(q.options || [])
            .map((opt, idx) => {
              let cls = "";
              if (st.phase === "revealed") {
                if (idx === q.correct) cls = "correct";
                else if (mySub?.optionIdx === idx) cls = "wrong";
              } else if (mySub?.optionIdx === idx) {
                cls = "selected";
              }
              return `
                <button type="button" data-act="game-act" data-type="answer" data-payload='${JSON.stringify({ optionIdx: idx })}' class="games-trivia-opt ${cls}" ${mySub !== undefined || st.phase !== "question" ? "disabled" : ""}>
                  <span class="games-opt-letter">${String.fromCharCode(65 + idx)}</span>
                  <span>${esc(opt)}</span>
                </button>
              `;
            })
            .join("")}
        </div>
        <div class="txt-muted" style="font-size:12.5px;margin-top:12px;">
          ${
            st.phase === "question"
              ? mySub !== undefined
                ? `Answer locked! Waiting for ${esc(partnerName)}...`
                : "Tap an option before time runs out."
              : `${otherSub !== undefined ? `${esc(partnerName)} chose ${String.fromCharCode(65 + otherSub.optionIdx)}` : `${esc(partnerName)} timed out`}`
          }
        </div>
        ${
          st.phase === "revealed"
            ? `<button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:12px;">
                 ${st.round >= st.totalRounds ? "Final Standings" : "Next Question"}
               </button>`
            : ""
        }
      </div>

      <aside class="games-stage-card games-trivia-side">
        <div style="font-size:14px;font-weight:700;margin-bottom:10px;">Live Streaks</div>
        <div class="games-mem-row"><span>You:</span> <strong>${st.streaks?.[myId] || 0} 🔥</strong></div>
        <div class="games-mem-row" style="margin-top:8px;"><span>${esc(partnerName)}:</span> <strong>${st.streaks?.[otherId] || 0} 🔥</strong></div>
      </aside>
    </div>
  `;
}

function renderTruthOrDareStage(ctrl, s, myId, esc) {
  const st = s.state;
  const isMyTurn = st.turnPlayerId === myId;
  const activeName = playerNameById(ctrl, st.turnPlayerId);

  if (st.phase === "choose-kind") {
    return `
      <div class="games-stage-card" style="text-align:center;">
        <div class="games-prompt-kicker">Turn: ${esc(activeName)} · ${esc(st.intensity || "cute")}</div>
        <div class="games-prompt-title">Truth or Dare?</div>
        ${
          isMyTurn
            ? `
          <div class="games-choice-duo" style="margin-top:14px;">
            <button type="button" data-act="game-act" data-type="pick-kind" data-payload='{"kind":"truth"}' class="games-duo-card">
              <span class="games-duo-tag">Heart</span>
              <span class="games-duo-text">Truth</span>
            </button>
            <div class="games-duo-or">or</div>
            <button type="button" data-act="game-act" data-type="pick-kind" data-payload='{"kind":"dare"}' class="games-duo-card">
              <span class="games-duo-tag">Playful</span>
              <span class="games-duo-text">Dare</span>
            </button>
          </div>
        `
            : `<div class="games-wait-pill">Waiting for ${esc(activeName)} to pick Truth or Dare...</div>`
        }
      </div>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim">
      <div class="games-prompt-kicker">${esc((st.choiceKind || "truth").toUpperCase())} · ${esc(activeName)}</div>
      <div class="games-prompt-title">${esc(st.currentPrompt || "")}</div>
      ${
        isMyTurn
          ? `
        <form id="game-tod-form" style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">
          <textarea id="tod-resp-in" rows="2" placeholder="Write your response or note (optional for chat dares)..." maxlength="400" class="us-textarea"></textarea>
          <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
            <button type="button" data-act="game-act" data-type="skip" class="liquid-capsule games-btn-sec">Pass / Skip</button>
            <button type="submit" class="games-btn-primary">Done · Next Turn</button>
          </div>
        </form>
      `
          : `<div class="games-wait-pill">Waiting for ${esc(activeName)} to finish or pass...</div>`
      }
    </div>
  `;
}

function renderLoveWheelStage(ctrl, s, myId, esc) {
  const st = s.state;
  const wedges = st.wedges || [];
  const isMyTurn = st.turnPlayerId === myId;
  const activeName = playerNameById(ctrl, st.turnPlayerId);
  const n = Math.max(1, wedges.length);
  const segDeg = 360 / n;
  const targetRot = (st.spinSerial || 0) * 1080 + (360 - (st.wheelIndex || 0) * segDeg - segDeg / 2);
  const colors = ["#ef4444", "#ec4899", "#f43f5e", "#a855f7", "#e11d48", "#db2777", "#8b5cf6", "#f97316"];

  return `
    <div class="games-wheel-desktop-wrap">
      <div class="games-stage-card games-wheel-panel">
        <div class="games-prompt-kicker">Turn: ${esc(activeName)}</div>
        <div class="games-wheel-stage">
          <div class="games-wheel-pointer">▼</div>
          <svg class="games-wheel-svg" viewBox="0 0 260 260" style="transform:rotate(${targetRot}deg);">
            ${wedges
              .map((w, idx) => {
                const startAngle = ((idx * segDeg - 90) * Math.PI) / 180;
                const endAngle = (((idx + 1) * segDeg - 90) * Math.PI) / 180;
                const x1 = 130 + 120 * Math.cos(startAngle);
                const y1 = 130 + 120 * Math.sin(startAngle);
                const x2 = 130 + 120 * Math.cos(endAngle);
                const y2 = 130 + 120 * Math.sin(endAngle);
                const midDeg = idx * segDeg + segDeg / 2;
                return `
                  <g>
                    <path d="M130,130 L${x1.toFixed(1)},${y1.toFixed(1)} A120,120 0 0,1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${colors[idx % colors.length]}" fill-opacity="0.82" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
                    <text x="130" y="34" fill="#ffffff" font-size="9.5" font-weight="700" text-anchor="middle" transform="rotate(${midDeg} 130 130)">${esc(w.label || "")}</text>
                  </g>
                `;
              })
              .join("")}
            <circle cx="130" cy="130" r="22" fill="#0d0d12" stroke="#ffffff" stroke-width="2" />
          </svg>
        </div>
        ${
          st.phase === "spin"
            ? isMyTurn
              ? `<button type="button" data-act="game-act" data-type="spin" class="games-btn-primary" style="width:100%;margin-top:12px;">Spin Love Wheel</button>`
              : `<div class="games-wait-pill">Waiting for ${esc(activeName)} to spin...</div>`
            : ""
        }
      </div>

      <div class="games-stage-card games-wheel-side">
        <div style="font-size:15px;font-weight:700;">Challenge Details</div>
        ${
          st.phase === "challenge" && st.currentChallenge
            ? `
          <div class="games-reveal-anim" style="margin-top:12px;">
            <div class="games-mini-pill active" style="display:inline-block;">${esc(st.currentChallenge.label)}</div>
            <div style="font-size:18px;font-weight:700;margin-top:10px;line-height:1.4;">${esc(st.currentChallenge.prompt)}</div>
            ${
              isMyTurn
                ? `
              <div style="display:flex;gap:10px;margin-top:16px;">
                <button type="button" data-act="game-act" data-type="skip" class="liquid-capsule games-btn-sec" style="flex:1;">Pass / Skip</button>
                <button type="button" data-act="game-act" data-type="complete" class="games-btn-primary" style="flex:1;">Done · Next Turn</button>
              </div>
            `
                : `<div class="games-wait-pill">${esc(activeName)} is completing this challenge...</div>`
            }
          </div>
        `
            : `<div class="txt-muted" style="font-size:13px;margin-top:10px;">Spin the wheel to reveal a playful challenge selected randomly by the server.</div>`
        }
        ${
          Array.isArray(st.history) && st.history.length > 0
            ? `
          <div class="games-history-feed" style="margin-top:14px;">
            <div class="txt-muted" style="font-size:12px;font-weight:600;margin-bottom:6px;">Spin History</div>
            ${st.history.slice(-3).reverse().map((h) => `<div class="games-mem-row">${esc(playerNameById(ctrl, h.playerId))}: ${esc(h.challenge?.label || "")}</div>`).join("")}
          </div>
        `
            : ""
        }
      </div>
    </div>
  `;
}

function renderSecretDesiresStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const prompts = st.prompts || [];
  const mySub = st.submissions?.[myId];
  const partnerName = playerNameById(ctrl, otherId);
  const myBucket = Boolean(st.bucketConsent?.[myId]);
  const otherBucket = Boolean(st.bucketConsent?.[otherId]);
  const bothBucket = myBucket && otherBucket;

  if (st.phase === "select") {
    if (mySub) {
      return `
        <div class="games-stage-card games-center-box">
          <div style="font-size:17px;font-weight:700;">Selections Locked Privately ✓</div>
          <div class="txt-muted" style="font-size:13px;margin-top:6px;">Waiting for ${esc(partnerName)}. Only mutual matches are highlighted!</div>
        </div>
      `;
    }
    return `
      <form id="game-desires-form" class="games-stage-card">
        <div class="games-prompt-kicker">Secret Desires · Private Selection</div>
        <div class="games-prompt-title">Check experiences you'd love to try together</div>
        <div class="games-desires-list">
          ${prompts
            .map(
              (p, i) => `
            <label class="games-desire-opt">
              <input type="checkbox" name="desire-idx" value="${i}" />
              <span>${esc(p)}</span>
            </label>
          `
            )
            .join("")}
        </div>
        <button type="submit" class="games-btn-primary" style="width:100%;margin-top:14px;">Lock Selections Privately</button>
      </form>
    `;
  }

  const mutualSet = new Set(st.mutualMatches || []);
  const mutualItems = (st.mutualMatches || []).map((i) => prompts[i]).filter(Boolean);
  return `
    <div class="games-stage-card games-reveal-anim">
      <div class="games-match-hero yes">${mutualItems.length} Mutual Matches ❤️</div>
      <div class="games-desires-results" style="margin-top:12px;">
        ${prompts
          .map((p, i) => {
            const isMutual = mutualSet.has(i);
            const inMine = (st.submissions?.[myId] || []).includes(i);
            const inOther = (st.submissions?.[otherId] || []).includes(i);
            if (!inMine && !inOther) return "";
            return `
              <div class="games-mem-row ${isMutual ? "mutual" : ""}">
                <span>${isMutual ? "❤️ " : "• "}${esc(p)}</span>
                <span class="txt-muted" style="font-size:11.5px;">${isMutual ? "Both of you!" : inMine ? "Picked by you" : `Picked by ${esc(partnerName)}`}</span>
              </div>
            `;
          })
          .join("")}
      </div>
      ${
        mutualItems.length > 0
          ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
               <button type="button" data-act="game-desire-consent" class="games-mini-pill ${myBucket ? "active" : ""}">
                 ${bothBucket ? "Both Agreed" : myBucket ? `Waiting for ${esc(partnerName)} to agree` : "Consent to Save Matches to Bucket List"}
               </button>
               ${
                 bothBucket
                   ? `<button type="button" data-act="game-save-desires-bucket" class="games-mini-pill active" style="background:#ef4444;color:#fff;border-color:#ef4444;">Save to Us Notes</button>`
                   : ""
               }
             </div>`
          : ""
      }
      <button type="button" data-act="game-act" data-type="finish" class="games-btn-primary" style="width:100%;margin-top:14px;">Complete Session</button>
    </div>
  `;
}

function renderPickACardStage(ctrl, s, myId, esc) {
  const st = s.state;
  const cards = st.cards || [];
  const pickedSet = new Set(st.pickedIndices || []);
  const isMyTurn = st.turnPlayerId === myId;
  const activeName = playerNameById(ctrl, st.turnPlayerId);

  return `
    <div class="games-cards-desktop-wrap">
      <div class="games-stage-card">
        <div class="games-prompt-kicker">Turn: ${esc(activeName)} · Cards Picked ${pickedSet.size}/${cards.length}</div>
        <div class="games-deck-grid">
          ${cards
            .map((_, idx) => {
              const isPicked = pickedSet.has(idx);
              const isOpenNow = st.activeCardIndex === idx && st.phase === "respond";
              return `
                <button
                  type="button"
                  data-act="game-act"
                  data-type="pick"
                  data-payload='${JSON.stringify({ cardIndex: idx })}'
                  class="games-flip-card ${isOpenNow ? "flipped" : ""} ${isPicked && !isOpenNow ? "used" : ""}"
                  ${isPicked || !isMyTurn || st.phase !== "pick" ? "disabled" : ""}
                >
                  <div class="games-flip-inner">
                    <div class="games-flip-front">❤️</div>
                    <div class="games-flip-back">Revealed</div>
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>

      <div class="games-stage-card games-deck-side">
        ${
          st.phase === "respond"
            ? `
          <div class="games-reveal-anim">
            <div class="games-prompt-kicker">Card #${(st.activeCardIndex ?? 0) + 1}</div>
            <div class="games-prompt-title" style="margin-top:6px;">${esc(st.activePrompt || "")}</div>
            ${
              isMyTurn
                ? `
              <form id="game-card-resp-form" style="margin-top:12px;display:flex;flex-direction:column;gap:10px;">
                <textarea id="card-resp-in" rows="2" placeholder="Share your answer..." maxlength="350" class="us-textarea"></textarea>
                <div style="display:flex;gap:10px;">
                  <button type="button" data-act="game-act" data-type="skip" class="liquid-capsule games-btn-sec" style="flex:1;">Skip</button>
                  <button type="submit" class="games-btn-primary" style="flex:1;">Done</button>
                </div>
              </form>
            `
                : `<div class="games-wait-pill">${esc(activeName)} is answering this card...</div>`
            }
          </div>
        `
            : `<div class="txt-muted" style="font-size:13.5px;">${isMyTurn ? "Tap any face-down card to flip it!" : `Waiting for ${esc(activeName)} to pick a card...`}</div>`
        }
      </div>
    </div>
  `;
}

function renderHowRomanticStage(ctrl, s, myId, otherId, esc) {
  const st = s.state;
  const cur = st.prompts?.[st.round - 1] || {};
  const opts = cur.options || [];
  const mySub = st.submissions?.[myId];
  const otherSub = st.submissions?.[otherId];
  const partnerName = playerNameById(ctrl, otherId);

  if (st.phase === "submit") {
    if (mySub) {
      return `
        <div class="games-stage-card games-center-box">
          <div style="font-size:17px;font-weight:700;">Selections Locked ✓</div>
          <div class="txt-muted" style="font-size:13px;margin-top:6px;">Waiting for ${esc(partnerName)}...</div>
        </div>
      `;
    }
    return `
      <form id="game-howrom-form" class="games-stage-card">
        <div class="games-prompt-kicker">Scenario ${st.round}/${st.totalRounds}</div>
        <div class="games-prompt-title">${esc(cur.q || "")}</div>
        <div class="games-split-inputs" style="margin-top:12px;">
          <div class="games-input-col">
            <label class="games-field-lbl">What you personally want</label>
            ${opts
              .map(
                (o, i) => `
              <label class="games-radio-opt">
                <input type="radio" name="hr-self" value="${i}" required />
                <span>${esc(o)}</span>
              </label>
            `
              )
              .join("")}
          </div>
          <div class="games-input-col">
            <label class="games-field-lbl">What you predict ${esc(partnerName)} wants</label>
            ${opts
              .map(
                (o, i) => `
              <label class="games-radio-opt">
                <input type="radio" name="hr-pred" value="${i}" required />
                <span>${esc(o)}</span>
              </label>
            `
              )
              .join("")}
          </div>
        </div>
        <button type="submit" class="games-btn-primary" style="width:100%;margin-top:14px;">Lock Predictions</button>
      </form>
    `;
  }

  return `
    <div class="games-stage-card games-reveal-anim">
      <div class="games-prompt-title">${esc(cur.q || "")}</div>
      <div class="games-compare-grid" style="margin-top:12px;">
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">Your Prediction for ${esc(partnerName)}</div>
          <div style="margin-top:6px;"><strong>Predicted:</strong> ${esc(opts[mySub?.predictOpt] || "")}</div>
          <div><strong>${esc(partnerName)} wanted:</strong> ${esc(opts[otherSub?.selfOpt] || "")}</div>
          <div class="games-match-tag ${mySub?.predictOpt === otherSub?.selfOpt ? "yes" : ""}">
            ${mySub?.predictOpt === otherSub?.selfOpt ? "+10 Points Spot On ❤️" : "Good to know!"}
          </div>
        </div>
        <div class="games-compare-card">
          <div class="txt-muted" style="font-size:12px;">${esc(partnerName)}'s Prediction for You</div>
          <div style="margin-top:6px;"><strong>Predicted:</strong> ${esc(opts[otherSub?.predictOpt] || "")}</div>
          <div><strong>You wanted:</strong> ${esc(opts[mySub?.selfOpt] || "")}</div>
          <div class="games-match-tag ${otherSub?.predictOpt === mySub?.selfOpt ? "yes" : ""}">
            ${otherSub?.predictOpt === mySub?.selfOpt ? "+10 Points Spot On ❤️" : "Now you know!"}
          </div>
        </div>
      </div>
      <button type="button" data-act="game-act" data-type="next" class="games-btn-primary" style="width:100%;margin-top:14px;">
        ${st.round >= st.totalRounds ? "See Romance Score" : "Next Scenario"}
      </button>
    </div>
  `;
}

export function renderGamePlayHtml({ ctrl, isDesktop, bottomBarHtml, esc, renderAvatar, icons }) {
  const s = ctrl.serverState.activeSession;
  if (!s) return "";
  const me = ctrl.getPlayerContext();
  const myId = me?.playerId || s.hostId;
  const otherId = myId === s.hostId ? s.guestId : s.hostId;
  const cat = getCategoryDef(s.category);
  const st = s.state || {};
  const partnerOnline = (ctrl.serverState.onlinePlayerIds || []).includes(otherId);
  const partnerName = playerNameById(ctrl, otherId);

  let bodyHtml = "";
  if (s.status === "completed" || s.status === "ended" || st.phase === "finished") {
    bodyHtml = renderFinishedScreenHtml({ ctrl, s, myId, esc, icons });
  } else if (st.phase === "consent" && s.category === "flirty") {
    bodyHtml = renderFlirtyConsentGateHtml({ ctrl, s, myId, esc, icons });
  } else {
    switch (s.gameType) {
      case "know-me":
        bodyHtml = renderKnowMeStage(ctrl, s, myId, otherId, esc);
        break;
      case "this-or-that":
      case "would-you-rather":
        bodyHtml = renderChoiceMatchStage(ctrl, s, myId, otherId, esc);
        break;
      case "truth-time":
        bodyHtml = renderTruthTimeStage(ctrl, s, myId, esc, icons);
        break;
      case "emoji-story":
        bodyHtml = renderEmojiStoryStage(ctrl, s, myId, esc);
        break;
      case "complete-sentence":
        bodyHtml = renderCompleteSentenceStage(ctrl, s, myId, otherId, esc);
        break;
      case "tic-tac-toe":
        bodyHtml = renderTicTacToeStage(ctrl, s, myId, otherId, esc);
        break;
      case "rps":
        bodyHtml = renderRpsStage(ctrl, s, myId, otherId, esc);
        break;
      case "guess-word":
        bodyHtml = renderGuessWordStage(ctrl, s, myId, esc);
        break;
      case "draw-guess":
        bodyHtml = renderDrawGuessStage(ctrl, s, myId, esc);
        break;
      case "couple-trivia":
        bodyHtml = renderCoupleTriviaStage(ctrl, s, myId, otherId, esc);
        break;
      case "truth-or-dare":
        bodyHtml = renderTruthOrDareStage(ctrl, s, myId, esc);
        break;
      case "love-wheel":
        bodyHtml = renderLoveWheelStage(ctrl, s, myId, esc);
        break;
      case "secret-desires":
        bodyHtml = renderSecretDesiresStage(ctrl, s, myId, otherId, esc);
        break;
      case "pick-a-card":
        bodyHtml = renderPickACardStage(ctrl, s, myId, esc);
        break;
      case "how-romantic":
        bodyHtml = renderHowRomanticStage(ctrl, s, myId, otherId, esc);
        break;
      default:
        bodyHtml = `<div class="games-stage-card">Loading game...</div>`;
    }
  }

  return `
    <main class="main-pane us-main-pane games-main-pane" style="--g-accent:${cat.accent};">
      ${isDesktop ? '<div class="desktop-drag-bar"></div>' : ""}
      <div class="m-subpage-header games-header">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <button type="button" data-act="game-back-home" class="m-glass-circle" style="width:40px;height:40px;" aria-label="Back to Games">${icons.back}</button>
          <div style="min-width:0;">
            <div style="font-size:16.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.title)}</div>
            <div class="txt-muted" style="font-size:11.5px;">${partnerOnline ? `${esc(partnerName)} connected` : `${esc(partnerName)} temporarily away — session saved`}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          ${
            s.category === "flirty" && s.status === "active" && st.phase !== "consent"
              ? `<button type="button" data-act="game-cycle-intensity" class="games-mini-pill">${esc(st.intensity || "cute")}</button>`
              : ""
          }
          ${
            s.status === "active"
              ? `<button type="button" data-act="game-end-active" class="liquid-capsule games-btn-sec" style="padding:7px 12px;font-size:12px;">End</button>`
              : ""
          }
        </div>
      </div>

      <div class="scroll-area games-scroll-body games-play-body">
        ${!ctrl.authed ? `<div class="games-wait-pill" style="margin-bottom:10px;">Reconnecting to game session...</div>` : ""}
        ${renderScoreHeaderHtml({ ctrl, s, esc, renderAvatar })}
        ${bodyHtml}
      </div>

      ${!isDesktop ? bottomBarHtml : ""}
    </main>
  `;
}

let activeTimerLoop = null;

export function bindGamePlayEvents(ctrl) {
  clearInterval(activeTimerLoop);
  const timerEls = document.querySelectorAll(".games-timer-pill[data-round-deadline]");
  if (timerEls.length > 0) {
    activeTimerLoop = setInterval(() => {
      document.querySelectorAll(".games-timer-pill[data-round-deadline]").forEach((el) => {
        const dl = Number(el.dataset.roundDeadline || 0);
        const rem = Math.max(0, Math.ceil((dl - Date.now()) / 1000));
        el.textContent = `${rem}s`;
        if (rem === 0 && !el.dataset.timedOut) {
          el.dataset.timedOut = "1";
          ctrl.sendGameAction("timeout");
        }
      });
    }, 500);
  }

  const customRaw = document.getElementById("game-custom-raw");
  if (customRaw) {
    customRaw.oninput = (e) => {
      ctrl.uiState.customRaw = e.target.value;
    };
  }

  const kmForm = document.getElementById("game-knowme-form");
  if (kmForm) {
    kmForm.onsubmit = (e) => {
      e.preventDefault();
      const selfAnswer = document.getElementById("km-self-in")?.value?.trim();
      const guessAnswer = document.getElementById("km-guess-in")?.value?.trim();
      if (selfAnswer && guessAnswer) ctrl.sendGameAction("submit", { selfAnswer, guessAnswer });
    };
  }

  const truthForm = document.getElementById("game-truth-form");
  if (truthForm) {
    truthForm.onsubmit = (e) => {
      e.preventDefault();
      const text = document.getElementById("truth-ans-in")?.value?.trim();
      if (text) ctrl.sendGameAction("answer", { text });
    };
  }

  const emojiForm = document.getElementById("game-emoji-compose-form");
  if (emojiForm) {
    emojiForm.onsubmit = (e) => {
      e.preventDefault();
      const emojis = document.getElementById("emoji-story-val")?.value?.trim();
      const meaning = document.getElementById("emoji-meaning-in")?.value?.trim();
      const hint = document.getElementById("emoji-hint-in")?.value?.trim();
      if (!emojis) return ctrl.bridge.notifyToast?.("Tap emojis above to build your story");
      if (meaning) ctrl.sendGameAction("compose", { emojis, meaning, hint });
    };
  }

  const emojiGuessForm = document.getElementById("game-emoji-guess-form");
  if (emojiGuessForm) {
    emojiGuessForm.onsubmit = (e) => {
      e.preventDefault();
      const guess = document.getElementById("emoji-guess-in")?.value?.trim();
      if (guess) {
        ctrl.sendGameAction("guess", { guess });
        document.getElementById("emoji-guess-in").value = "";
      }
    };
  }

  const csForm = document.getElementById("game-cs-form");
  if (csForm) {
    csForm.onsubmit = (e) => {
      e.preventDefault();
      const text = document.getElementById("cs-text-in")?.value?.trim();
      if (text) ctrl.sendGameAction("submit", { text });
    };
  }

  const gwClueForm = document.getElementById("game-gw-clue-form");
  if (gwClueForm) {
    gwClueForm.onsubmit = (e) => {
      e.preventDefault();
      const clue = document.getElementById("gw-clue-in")?.value?.trim();
      if (clue) {
        ctrl.sendGameAction("clue", { clue });
        document.getElementById("gw-clue-in").value = "";
      }
    };
  }

  const gwGuessForm = document.getElementById("game-gw-guess-form");
  if (gwGuessForm) {
    gwGuessForm.onsubmit = (e) => {
      e.preventDefault();
      const guess = document.getElementById("gw-guess-in")?.value?.trim();
      if (guess) {
        ctrl.sendGameAction("guess", { guess });
        document.getElementById("gw-guess-in").value = "";
      }
    };
  }

  const dgGuessForm = document.getElementById("game-dg-guess-form");
  if (dgGuessForm) {
    dgGuessForm.onsubmit = (e) => {
      e.preventDefault();
      const guess = document.getElementById("dg-guess-in")?.value?.trim();
      if (guess) {
        ctrl.sendGameAction("guess", { guess });
        document.getElementById("dg-guess-in").value = "";
      }
    };
  }

  const todForm = document.getElementById("game-tod-form");
  if (todForm) {
    todForm.onsubmit = (e) => {
      e.preventDefault();
      const text = document.getElementById("tod-resp-in")?.value?.trim() || "Completed!";
      ctrl.sendGameAction("complete", { text });
    };
  }

  const cardRespForm = document.getElementById("game-card-resp-form");
  if (cardRespForm) {
    cardRespForm.onsubmit = (e) => {
      e.preventDefault();
      const text = document.getElementById("card-resp-in")?.value?.trim() || "Shared!";
      ctrl.sendGameAction("complete", { text });
    };
  }

  const desiresForm = document.getElementById("game-desires-form");
  if (desiresForm) {
    desiresForm.onsubmit = (e) => {
      e.preventDefault();
      const checked = Array.from(desiresForm.querySelectorAll('input[name="desire-idx"]:checked')).map((el) => Number(el.value));
      ctrl.sendGameAction("submit", { selectedIndices: checked });
    };
  }

  const hrForm = document.getElementById("game-howrom-form");
  if (hrForm) {
    hrForm.onsubmit = (e) => {
      e.preventDefault();
      const sOpt = hrForm.querySelector('input[name="hr-self"]:checked')?.value;
      const pOpt = hrForm.querySelector('input[name="hr-pred"]:checked')?.value;
      if (sOpt !== undefined && pOpt !== undefined) {
        ctrl.sendGameAction("submit", { selfOpt: Number(sOpt), predictOpt: Number(pOpt) });
      }
    };
  }

  bindDrawGuessCanvas(ctrl);
}

function renderStrokesToCanvas(canvas, strokes) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "#0b0b10";
  ctx.fillRect(0, 0, W, H);
  for (const st of strokes || []) {
    const pts = st.points || [];
    if (pts.length === 0) continue;
    ctx.strokeStyle = st.erase ? "#0b0b10" : (st.color || "#ffffff");
    ctx.lineWidth = st.erase ? Math.max(12, (st.width || 5) * 2) : (st.width || 5);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x * W, pts[0].y * H);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x * W, pts[i].y * H);
    }
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x * W + 0.1, pts[0].y * H + 0.1);
    }
    ctx.stroke();
  }
}

function bindDrawGuessCanvas(ctrl) {
  const canvas = document.getElementById("hussh-game-draw-canvas");
  if (!canvas) return;
  const s = ctrl.serverState.activeSession;
  if (!s || s.gameType !== "draw-guess") return;
  const st = s.state;
  if (!ctrl.drawTool) ctrl.drawTool = { color: "#ffffff", width: 5, erase: false };

  renderStrokesToCanvas(canvas, st.strokes || []);

  const me = ctrl.getPlayerContext();
  const isDrawer = st.drawerId === me?.playerId && st.phase === "drawing";
  if (!isDrawer) return;

  let activeStroke = null;
  const getNormPt = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
    };
  };

  canvas.onpointerdown = (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    const pt = getNormPt(e);
    activeStroke = {
      id: `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      color: ctrl.drawTool.color || "#ffffff",
      width: ctrl.drawTool.width || 5,
      erase: Boolean(ctrl.drawTool.erase),
      points: [pt]
    };
    renderStrokesToCanvas(canvas, [...(st.strokes || []), activeStroke]);
  };

  canvas.onpointermove = (e) => {
    if (!activeStroke) return;
    const pt = getNormPt(e);
    const prev = activeStroke.points[activeStroke.points.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.004) return;
    activeStroke.points.push(pt);
    renderStrokesToCanvas(canvas, [...(st.strokes || []), activeStroke]);
  };

  const endStroke = () => {
    if (!activeStroke) return;
    const completed = activeStroke;
    activeStroke = null;
    st.strokes = [...(st.strokes || []), completed];
    ctrl.sendGameAction("stroke-add", { stroke: completed });
  };
  canvas.onpointerup = endStroke;
  canvas.onpointercancel = endStroke;
}
