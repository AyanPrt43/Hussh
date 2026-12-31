/**
 * Hussh Couple Games Lobby, Categories, History & Incoming Invitation UI
 */

import { CATEGORIES, GAMES_LIST, GAME_SVGS, getCategoryDef, getGameDef } from "./catalog.js";

export function renderGamesInviteOverlayHtml({ pendingInvite, esc }) {
  if (!pendingInvite) return "";
  const cat = getCategoryDef(pendingInvite.category);
  const svg = GAME_SVGS[pendingInvite.gameType] || GAME_SVGS["know-me"];
  return `
    <div class="m-sheet-backdrop games-invite-backdrop" role="dialog" aria-modal="true" aria-label="Game Invitation">
      <div class="games-invite-card" style="--g-accent:${cat.accent};">
        <div class="games-invite-ico">${svg}</div>
        <div class="games-invite-kicker">${esc(cat.label)}</div>
        <div class="games-invite-title">❤️ ${esc(pendingInvite.hostName || "Your partner")} invited you to play ${esc(pendingInvite.title || "a game")}!</div>
        ${
          pendingInvite.category === "flirty"
            ? `<div class="games-invite-sub">Intensity suggested: <strong>${esc(pendingInvite.intensity || "cute")}</strong> · You can adjust or skip anytime.</div>`
            : `<div class="games-invite-sub">Join together in real time inside your private Us space.</div>`
        }
        <div class="games-invite-actions">
          <button type="button" data-act="game-decline-invite" class="liquid-capsule games-btn-sec">Not Now</button>
          <button type="button" data-act="game-accept-invite" class="games-btn-primary">Accept</button>
        </div>
      </div>
    </div>
  `;
}

function renderPartnerSelectorRow(ctrl, contacts, esc) {
  if (!contacts || contacts.length === 0) {
    return `
      <div class="games-empty-banner">
        <div style="font-weight:700;font-size:15px;">Pair with your partner first</div>
        <div class="txt-muted" style="font-size:12.5px;margin-top:4px;">Games run directly between two paired Hussh partners. Share a 1-Time Invite to connect!</div>
      </div>
    `;
  }
  const activeId = ctrl.partnerRef?.contactId || contacts[0].id;
  if (contacts.length === 1) {
    const c = contacts[0];
    const online = ctrl.isPartnerOnline();
    return `
      <div class="games-partner-bar">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="games-status-dot ${online ? "on" : ""}"></span>
          <span style="font-size:13px;font-weight:600;">Playing with ${esc(c.name)}</span>
        </div>
        <span class="txt-muted" style="font-size:12px;">${ctrl.connecting ? "Connecting..." : online ? "Partner in Games" : ctrl.authed ? "Connected · Ready to invite" : "Connecting..."}</span>
      </div>
    `;
  }
  return `
    <div class="games-partner-bar">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="txt-muted" style="font-size:12.5px;font-weight:600;">Partner:</span>
        ${contacts
          .map(
            (c) => `
          <button type="button" data-act="game-pick-partner" data-id="${esc(c.id)}" class="games-mini-pill ${c.id === activeId ? "active" : ""}">
            ${esc(c.name)}
          </button>
        `
          )
          .join("")}
      </div>
      <span class="txt-muted" style="font-size:12px;">${ctrl.isPartnerOnline() ? "Online in Games" : "Ready"}</span>
    </div>
  `;
}

export function renderGamesLandingHtml({ ctrl, contacts, isDesktop, bottomBarHtml, esc, icons }) {
  const ui = ctrl.uiState;
  const cat = getCategoryDef(ui.category);
  const favs = ctrl.serverState.prefs?.favourites || [];
  const gamesInCat = GAMES_LIST.filter((g) => g.category === cat.id);
  const activeSession = ctrl.serverState.activeSession;
  const me = ctrl.getPlayerContext();

  return `
    <main class="main-pane us-main-pane games-main-pane" style="--g-accent:${cat.accent};">
      ${isDesktop ? '<div class="desktop-drag-bar"></div>' : ""}
      <div class="m-subpage-header games-header">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <button type="button" data-act="game-exit-to-us" class="m-glass-circle" style="width:40px;height:40px;flex-shrink:0;" aria-label="Back to Us">${icons.back}</button>
          <div style="min-width:0;">
            <div style="font-size:19px;font-weight:700;letter-spacing:-0.02em;line-height:1.15;">Games</div>
            <div class="txt-muted" style="font-size:12px;margin-top:2px;">A little fun, a little love, just us.</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          ${
            activeSession && (activeSession.status === "active" || activeSession.status === "invited")
              ? `<button type="button" data-act="game-resume-active" class="games-active-pill">
                   <span class="games-status-dot on"></span>
                   <span>${activeSession.status === "active" ? "Resume Game" : "Pending Invite"}</span>
                 </button>`
              : ""
          }
          <button type="button" data-act="game-open-history" class="m-glass-circle" style="width:40px;height:40px;" title="Game History & Favourites" aria-label="Game History">${icons.timer}</button>
        </div>
      </div>

      <div class="scroll-area games-scroll-body">
        ${renderPartnerSelectorRow(ctrl, contacts, esc)}

        <div class="games-cat-bar" role="tablist" aria-label="Game Categories">
          ${CATEGORIES.map(
            (c) => `
            <button type="button" data-act="game-set-cat" data-cat="${c.id}" class="games-cat-pill ${ui.category === c.id ? "active" : ""}" style="--pill-accent:${c.accent};">
              <span>${esc(c.label)}</span>
            </button>
          `
          ).join("")}
        </div>

        <div class="games-cat-banner" style="--g-accent:${cat.accent};">
          <div style="font-size:14px;font-weight:700;">${esc(cat.label)}</div>
          <div class="txt-muted" style="font-size:12.5px;margin-top:3px;">${esc(cat.tagline)}</div>
          ${
            cat.id === "flirty"
              ? `<div class="games-consent-note">${icons.lock}<span>Just for the two of you. Play only what feels comfortable. You can skip anything, anytime.</span></div>`
              : ""
          }
        </div>

        ${
          activeSession && activeSession.status === "invited" && activeSession.guestId === me?.playerId
            ? `<div class="games-inline-invite">
                 <div>
                   <div style="font-weight:700;font-size:14px;">❤️ ${esc(ctrl.partnerRef?.partnerName || "Partner")} invited you to ${esc(activeSession.title)}</div>
                   <div class="txt-muted" style="font-size:12px;">Tap Accept to start playing together now.</div>
                 </div>
                 <div style="display:flex;gap:8px;">
                   <button type="button" data-act="game-decline-invite" class="liquid-capsule games-btn-sec">Not Now</button>
                   <button type="button" data-act="game-accept-invite" class="games-btn-primary">Accept</button>
                 </div>
               </div>`
            : ""
        }

        <div class="games-grid">
          ${gamesInCat
            .map((g) => {
              const isFav = favs.includes(g.id);
              const svg = GAME_SVGS[g.id] || "";
              return `
                <article class="games-card" style="--g-accent:${cat.accent};">
                  <div class="games-card-top">
                    <div class="games-card-ico">${svg}</div>
                    <button type="button" data-act="game-toggle-fav" data-id="${g.id}" class="games-fav-btn ${isFav ? "active" : ""}" title="${isFav ? "Remove Favourite" : "Favourite"}" aria-label="Favourite">
                      ${isFav ? icons.heartRed : icons.heart}
                    </button>
                  </div>
                  <div class="games-card-title">${esc(g.title)}</div>
                  <div class="games-card-desc">${esc(g.desc)}</div>
                  <div class="games-card-meta">
                    <span class="games-meta-chip">${esc(g.est)}</span>
                    <span class="games-meta-chip">2P Live</span>
                  </div>
                  <button type="button" data-act="game-open-lobby" data-id="${g.id}" class="games-play-btn" ${contacts.length === 0 ? "disabled" : ""}>
                    Play Together
                  </button>
                </article>
              `;
            })
            .join("")}
        </div>
      </div>

      ${!isDesktop ? bottomBarHtml : ""}
    </main>
  `;
}

export function renderGameLobbyHtml({ ctrl, isDesktop, bottomBarHtml, esc, renderAvatar, icons }) {
  const ui = ctrl.uiState;
  const g = getGameDef(ui.selectedGameId);
  if (!g) return "";
  const cat = getCategoryDef(g.category);
  const me = ctrl.getPlayerContext();
  const partnerName = ctrl.partnerRef?.partnerName || "Partner";
  const partnerOnline = ctrl.isPartnerOnline();
  const act = ctrl.serverState.activeSession;
  const isThisInvited = act && act.status === "invited" && act.gameType === g.id;
  const isHostWaiting = isThisInvited && act.hostId === me?.playerId;
  const isGuestInvited = isThisInvited && act.guestId === me?.playerId;
  const isActiveDifferent = act && (act.status === "active" || act.status === "invited") && act.gameType !== g.id;

  return `
    <main class="main-pane us-main-pane games-main-pane" style="--g-accent:${cat.accent};">
      ${isDesktop ? '<div class="desktop-drag-bar"></div>' : ""}
      <div class="m-subpage-header games-header">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <button type="button" data-act="game-back-home" class="m-glass-circle" style="width:40px;height:40px;" aria-label="Back to Games">${icons.back}</button>
          <div style="min-width:0;">
            <div style="font-size:17px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(g.title)}</div>
            <div class="txt-muted" style="font-size:12px;">${esc(cat.label)} · ${esc(g.est)}</div>
          </div>
        </div>
      </div>

      <div class="scroll-area games-scroll-body">
        <div class="games-lobby-layout">
          <section class="games-lobby-panel">
            <div class="games-lobby-hero">
              <div class="games-card-ico lg">${GAME_SVGS[g.id] || ""}</div>
              <div style="font-size:20px;font-weight:700;margin-top:8px;">${esc(g.title)}</div>
              <div class="txt-muted" style="font-size:13px;line-height:1.5;margin-top:4px;">${esc(g.howTo || g.desc)}</div>
            </div>

            <div class="games-players-vs">
              <div class="games-player-tile">
                ${renderAvatar({ name: me?.displayName || "You", avatarUrl: me?.avatarUrl || "" }, 48)}
                <div style="font-size:13.5px;font-weight:600;margin-top:6px;">${esc(me?.displayName || "You")}</div>
                <div class="games-status-tag on">Ready</div>
              </div>
              <div class="games-vs-heart">${icons.heartRed}</div>
              <div class="games-player-tile">
                ${renderAvatar({ name: partnerName, avatarUrl: ctrl.partnerRef?.partnerAvatar || "" }, 48)}
                <div style="font-size:13.5px;font-weight:600;margin-top:6px;">${esc(partnerName)}</div>
                <div class="games-status-tag ${partnerOnline ? "on" : ""}">
                  ${isHostWaiting ? "Invite Sent..." : partnerOnline ? "Online" : "Will notify in-app"}
                </div>
              </div>
            </div>
          </section>

          <section class="games-lobby-panel">
            <div style="font-size:14.5px;font-weight:700;margin-bottom:10px;">Session Setup</div>

            ${
              g.category === "flirty"
                ? `
              <div class="games-consent-note" style="margin-bottom:12px;">
                ${icons.lock}
                <span>Mutual Consent: Both partners must agree to the selected intensity before prompts start.</span>
              </div>
              <div style="margin-bottom:14px;">
                <label class="games-field-lbl">Intensity Level</label>
                <div class="games-seg-3">
                  ${["cute", "romantic", "spicy"]
                    .map(
                      (lvl) => `
                    <button type="button" data-act="game-set-intensity" data-val="${lvl}" class="games-seg-opt ${ui.intensity === lvl ? "active" : ""}">
                      ${lvl[0].toUpperCase() + lvl.slice(1)}
                    </button>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
                : ""
            }

            ${
              g.packs
                ? `
              <div style="margin-bottom:14px;">
                <label class="games-field-lbl">Question Pack / Category</label>
                <div class="games-chips-wrap">
                  ${g.packs
                    .map(
                      (pk) => `
                    <button type="button" data-act="game-set-pack" data-val="${esc(pk)}" class="games-mini-pill ${ui.pack === pk ? "active" : ""}">${esc(pk)}</button>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
                : ""
            }

            ${
              g.supportsDifficulty
                ? `
              <div style="margin-bottom:14px;">
                <label class="games-field-lbl">Difficulty</label>
                <div class="games-seg-3">
                  ${["easy", "mixed", "medium"]
                    .map(
                      (d) => `
                    <button type="button" data-act="game-set-diff" data-val="${d}" class="games-seg-opt ${ui.difficulty === d ? "active" : ""}">
                      ${d === "medium" ? "Hard" : d[0].toUpperCase() + d.slice(1)}
                    </button>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
                : ""
            }

            ${
              g.supportsBestOf
                ? `
              <div style="margin-bottom:14px;">
                <label class="games-field-lbl">Match Format</label>
                <div class="games-chips-wrap">
                  ${g.supportsBestOf
                    .map(
                      (n) => `
                    <button type="button" data-act="game-set-bestof" data-val="${n}" class="games-mini-pill ${Number(ui.bestOf) === n ? "active" : ""}">
                      ${n === 1 ? "Single Round" : `Best of ${n}`}
                    </button>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
                : ""
            }

            ${
              g.supportsCustom
                ? `
              <div style="margin-bottom:14px;">
                <label class="games-field-lbl">Custom Prompts (Optional)</label>
                <textarea id="game-custom-raw" rows="3" placeholder="${esc(g.customHint || "Add one item per line")}" class="us-textarea">${esc(ui.customRaw || "")}</textarea>
              </div>
            `
                : ""
            }

            <div class="games-lobby-cta-box">
              ${
                isHostWaiting
                  ? `
                <div style="text-align:center;margin-bottom:10px;font-size:13px;">
                  Waiting for <strong>${esc(partnerName)}</strong> to accept invitation...
                </div>
                <button type="button" data-act="game-cancel-invite" class="liquid-capsule games-btn-sec" style="width:100%;">Cancel Invitation</button>
              `
                  : isGuestInvited
                    ? `
                <div style="text-align:center;margin-bottom:10px;font-size:13px;">
                  <strong>${esc(partnerName)}</strong> invited you to this game!
                </div>
                <div style="display:flex;gap:10px;">
                  <button type="button" data-act="game-decline-invite" class="liquid-capsule games-btn-sec" style="flex:1;">Decline</button>
                  <button type="button" data-act="game-accept-invite" class="games-btn-primary" style="flex:1;">Accept & Join</button>
                </div>
              `
                    : isActiveDifferent
                      ? `
                <div class="txt-muted" style="font-size:12.5px;margin-bottom:10px;">
                  You currently have <strong>${esc(act.title)}</strong> (${esc(act.status)}). Resume it or end it before starting a new game.
                </div>
                <div style="display:flex;gap:10px;">
                  <button type="button" data-act="game-resume-active" class="games-btn-primary" style="flex:1;">Resume Active Game</button>
                  <button type="button" data-act="game-end-active" class="liquid-capsule games-btn-sec">End Old</button>
                </div>
              `
                      : `
                <button type="button" data-act="game-start-invite" class="games-btn-primary" style="width:100%;" ${!ctrl.authed ? "disabled" : ""}>
                  ${ctrl.authed ? `Invite ${esc(partnerName)} & Start` : "Connecting to Couple Room..."}
                </button>
              `
              }
            </div>
          </section>
        </div>
      </div>

      ${!isDesktop ? bottomBarHtml : ""}
    </main>
  `;
}

export function renderGamesHistoryHtml({ ctrl, isDesktop, bottomBarHtml, esc, icons }) {
  const favIds = ctrl.serverState.prefs?.favourites || [];
  const favGames = favIds.map((id) => getGameDef(id)).filter(Boolean);
  const hist = ctrl.serverState.history || [];

  return `
    <main class="main-pane us-main-pane games-main-pane">
      ${isDesktop ? '<div class="desktop-drag-bar"></div>' : ""}
      <div class="m-subpage-header games-header">
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" data-act="game-back-home" class="m-glass-circle" style="width:40px;height:40px;" aria-label="Back">${icons.back}</button>
          <div>
            <div style="font-size:18px;font-weight:700;">Game History</div>
            <div class="txt-muted" style="font-size:12px;">${hist.length} sessions · ${favGames.length} favourites</div>
          </div>
        </div>
      </div>

      <div class="scroll-area games-scroll-body">
        ${
          favGames.length > 0
            ? `
          <div class="us-section-heading" style="margin-bottom:8px;">Favourite Games</div>
          <div class="games-grid" style="margin-bottom:18px;">
            ${favGames
              .map(
                (g) => `
              <div class="games-card compact">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    <div class="games-card-ico sm">${GAME_SVGS[g.id] || ""}</div>
                    <div style="font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(g.title)}</div>
                  </div>
                  <button type="button" data-act="game-open-lobby" data-id="${g.id}" class="games-mini-pill active">Play</button>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }

        <div class="us-section-heading" style="margin-bottom:8px;">Recent Sessions</div>
        ${
          hist.length === 0
            ? `<div class="us-empty-box">
                 <div style="font-size:15px;font-weight:600;">No games completed yet</div>
                 <div class="txt-muted" style="font-size:12.5px;">Start any game together and your session summary will appear here.</div>
               </div>`
            : `<div class="m-card-group">
                 ${hist
                   .map((h) => {
                     const dt = h.completedAt ? new Date(h.completedAt).toLocaleDateString([], { month: "short", day: "numeric" }) : "";
                     return `
                       <div class="m-card-row" style="cursor:default;justify-content:space-between;">
                         <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
                           <div class="games-card-ico sm">${GAME_SVGS[h.gameType] || ""}</div>
                           <div style="min-width:0;">
                             <div style="font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(h.title)}</div>
                             <div class="txt-muted" style="font-size:12px;margin-top:2px;">${esc(h.resultLabel || "Completed")}</div>
                           </div>
                         </div>
                         <span class="txt-muted" style="font-size:12px;flex-shrink:0;">${esc(dt)}</span>
                       </div>
                     `;
                   })
                   .join("")}
               </div>`
        }
      </div>

      ${!isDesktop ? bottomBarHtml : ""}
    </main>
  `;
}
