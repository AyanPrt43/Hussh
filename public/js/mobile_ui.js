/**
 * Hussh Mobile Liquid Glass UI Components (WhatsApp iOS / Android Modern Shell)
 * Supports: Chat dropdown menu, In-chat search, Contact info, Media/Links/Docs viewer,
 * Categorized Chat theme studio + bubble colors, Disappearing messages, Mute sheet,
 * Message long-press emoji reaction bar + vertical action menu, and Multi-select delete.
 */

import { DEFAULT_CHAT_WALLPAPER_ID, WALLPAPER_PRESETS, findWallpaperPreset, renderWallpaperLayersHtml } from "./wallpapers.js";

export const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "💯"];

export const BUBBLE_COLOR_THEMES = [
  { id: "emerald", name: "Forest Green", darkBg: "#144d37", lightBg: "#15803d" },
  { id: "cobalt", name: "Ocean Blue", darkBg: "#1d4ed8", lightBg: "#2563eb" },
  { id: "violet", name: "Iris Purple", darkBg: "#6d28d9", lightBg: "#7c3aed" },
  { id: "crimson", name: "Ruby Rose", darkBg: "#9f1239", lightBg: "#be123c" },
  { id: "amber", name: "Warm Amber", darkBg: "#9a3412", lightBg: "#c2410c" },
  { id: "graphite", name: "Slate Ink", darkBg: "#27272a", lightBg: "#18181b" }
];

export const CHAT_THEME_GROUPS = [
  {
    title: "Live Motion",
    items: [
      { wallpaperId: "live-aurora-flux", bubbleId: "emerald", label: "Aurora Flux", live: true },
      { wallpaperId: "live-cosmic-nebula", bubbleId: "violet", label: "Cosmic Nebula", live: true },
      { wallpaperId: "live-ocean-tide", bubbleId: "cobalt", label: "Liquid Ocean", live: true },
      { wallpaperId: "live-vapor-glow", bubbleId: "crimson", label: "Sunset Drift", live: true }
    ]
  },
  {
    title: "Cosmic & Neon",
    items: [
      { wallpaperId: "live-cyber-neon", bubbleId: "cobalt", label: "Neon Pulse", live: true },
      { wallpaperId: "live-solar-flare", bubbleId: "amber", label: "Solar Amber", live: true },
      { wallpaperId: "starfield", bubbleId: "graphite", label: "Celestial" },
      { wallpaperId: "cobalt-studio", bubbleId: "cobalt", label: "Cobalt Studio" }
    ]
  },
  {
    title: "Featured",
    items: [
      { wallpaperId: "veil-privacy", bubbleId: "emerald", label: "Hussh Default" },
      { wallpaperId: "ocean-breeze", bubbleId: "cobalt", label: "Ocean Dusk" },
      { wallpaperId: "aurora-glow", bubbleId: "graphite", label: "Midnight" },
      { wallpaperId: "emerald-cipher", bubbleId: "emerald", label: "Cipher Glow" }
    ]
  },
  {
    title: "Nature & Pastel",
    items: [
      { wallpaperId: "live-sakura-breeze", bubbleId: "crimson", label: "Sakura Mist", live: true },
      { wallpaperId: "live-emerald-flow", bubbleId: "emerald", label: "Bio Emerald", live: true },
      { wallpaperId: "sunset-silk", bubbleId: "crimson", label: "Red Canyon" },
      { wallpaperId: "lavender-dream", bubbleId: "violet", label: "Lavender Haze" }
    ]
  },
  {
    title: "Minimal & Doodle",
    items: [
      { wallpaperId: "whatsapp-doodle", bubbleId: "emerald", label: "Classic Green" },
      { wallpaperId: "topography", bubbleId: "cobalt", label: "Ridge Trail" },
      { wallpaperId: "pure-minimal", bubbleId: "graphite", label: "Obsidian" },
      { wallpaperId: "pure-minimal", bubbleId: "cobalt", label: "Deep Blue" }
    ]
  }
];

export function resolveBubbleBg(bubbleId, isLight) {
  const b = BUBBLE_COLOR_THEMES.find((x) => x.id === bubbleId) || BUBBLE_COLOR_THEMES[0];
  return isLight ? b.lightBg : b.darkBg;
}

export function resolveChatAppearancePrefs(contact, globalPrefs) {
  if (contact?.localCustomWallpaper) {
    return {
      chatWallpaper: "custom",
      customWallpaper: contact.localCustomWallpaper,
      bubbleId: contact?.chatTheme?.bubbleId || globalPrefs?.chatBubble || globalPrefs?.bubbleColor || "forest",
      isLocalCustom: true
    };
  }
  const wpId =
    contact?.chatTheme?.wallpaperId ||
    contact?.chatTheme?.chatWallpaper ||
    globalPrefs?.chatWallpaper ||
    DEFAULT_CHAT_WALLPAPER_ID;
  const customWp = wpId === "custom" ? (globalPrefs?.customWallpaper || "") : "";
  const bubbleId = contact?.chatTheme?.bubbleId || globalPrefs?.chatBubble || globalPrefs?.bubbleColor || "forest";
  return {
    chatWallpaper: wpId === "custom" && !customWp ? DEFAULT_CHAT_WALLPAPER_ID : wpId,
    customWallpaper: customWp,
    bubbleId,
    isLocalCustom: wpId === "custom"
  };
}

export function extractUrlsFromText(text) {
  if (!text) return [];
  const matches = String(text).match(/https?:\/\/[^\s<>"']+/gi);
  return matches ? [...new Set(matches)] : [];
}

export function formatMuteSummary(contact) {
  if (!contact?.muted) return "Off";
  if (!contact.mutedUntil) return "Always";
  const leftMs = contact.mutedUntil - Date.now();
  if (leftMs <= 0) return "Off";
  const hrs = Math.ceil(leftMs / 3600000);
  if (hrs > 24) return `${Math.ceil(hrs / 24)}d left`;
  return `${hrs}h left`;
}

export function renderMobileChatHeaderHtml({ c, online, icons, esc, renderAvatar, appState }) {
  if (appState.chatSearchOpen) {
    return `
      <div class="m-chat-search-bar">
        <div class="m-glass-pill m-chat-search-pill">
          <span class="txt-muted" style="display:inline-flex;flex-shrink:0;">${icons.search}</span>
          <input id="in-chat-search-in" type="search" value="${esc(appState.chatSearchQuery || "")}" placeholder="Search" autofocus style="flex:1;min-width:0;background:transparent;border:none;outline:none;font-size:15px;" />
        </div>
        <button data-act="close-chat-search" class="m-glass-circle m-top-bar-circle" aria-label="Close search">${icons.close}</button>
      </div>
    `;
  }

  if (appState.msgSelectMode) {
    return `
      <div class="m-chat-float-bar m-select-header-anim">
        <div class="m-glass-pill m-select-contact-pill">
          ${renderAvatar(c, 34)}
          <span style="font-size:15.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
        </div>
        <button data-act="exit-msg-select" class="m-glass-circle m-top-bar-circle" aria-label="Cancel selection">${icons.close}</button>
      </div>
    `;
  }

  return `
    <div class="m-chat-float-bar">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
        <button data-act="nav" data-screen="home" class="m-glass-circle m-top-bar-circle" aria-label="Back">${icons.back}</button>
        <button data-act="toggle-chat-menu" class="m-glass-pill m-chat-contact-pill">
          ${renderAvatar(c, 34)}
          <span class="m-chat-contact-name">${esc(c.name)}</span>
        </button>
      </div>
      <div class="m-glass-pill m-chat-call-pill">
        <button data-act="start-call" data-id="${esc(c.id)}" data-kind="video" class="m-pill-icon-btn" title="Video Call">${icons.video}</button>
        <button data-act="start-call" data-id="${esc(c.id)}" data-kind="voice" class="m-pill-icon-btn" title="Voice Call">${icons.phone}</button>
      </div>
    </div>
  `;
}

export function renderChatMenuSheetHtml({ c, icons, esc, renderAvatar }) {
  const rows = [
    { act: "open-chat-search", label: "Search", icon: icons.search },
    { act: "open-contact-info-view", label: "Contact info", icon: icons.info || icons.user },
    { act: "open-media-vault", label: "Media, links and docs", icon: icons.image },
    { act: "open-chat-theme-view", label: "Chat theme", icon: icons.palette },
    { act: "open-disappearing-view", label: "Disappearing messages", icon: icons.timer || icons.shield },
    { act: "open-mute-sheet", label: c.muted ? "Unmute / Mute" : "Mute", icon: icons.bell },
    c.locked
      ? { act: "lock-chat-now", label: "Lock chat now", icon: icons.lock }
      : { act: "toggle-contact-lock", label: "Lock chat", icon: icons.lock }
  ];
  return `
    <div class="m-sheet-backdrop" data-act="close-chat-menu">
      <div class="m-top-dropdown-sheet">
        <div class="m-top-dropdown-head">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            ${renderAvatar(c, 34)}
            <span style="font-size:16px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
          </div>
          <button data-act="close-chat-menu" class="m-glass-circle" aria-label="Close">${icons.close}</button>
        </div>
        <div class="m-top-dropdown-list">
          ${rows
            .map(
              (r) => `
            <button data-act="${r.act}" data-id="${esc(c.id)}" class="m-sheet-row">
              <span style="display:inline-flex;align-items:center;gap:14px;">${r.icon}<span>${r.label}</span></span>
              <span class="txt-muted" style="display:inline-flex;">${icons.chevron}</span>
            </button>
          `
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
}

export function renderContactInfoScreenHtml({ c, msgs, prefs, online, icons, esc, renderAvatar, animClass = "", inModal = false }) {
  const mediaCount = msgs.filter((m) => !m.deleted && !m.viewOnce && (m.photo || m.video || m.doc)).length;
  const starredCount = msgs.filter((m) => m.starred && !m.deleted).length;
  const disLabel = c.disappearing || prefs.disappearing || "Off";
  const muteLabel = formatMuteSummary(c);
  const tag = inModal ? "div" : "main";
  const rootCls = inModal ? `m-subpage m-subpage-in-modal ${animClass}` : `main-pane m-subpage ${animClass}`;

  return `
    <${tag} class="${rootCls}">
      <header class="m-subpage-header">
        <button data-act="${inModal ? "close-contact-info" : "mobile-sub-back"}" class="m-glass-circle" aria-label="${inModal ? "Close" : "Back"}">${inModal ? icons.close : icons.back}</button>
        <span style="font-size:16px;font-weight:700;">Contact info</span>
        <button data-act="rename-contact-prompt" class="m-glass-pill" style="padding:7px 14px;font-size:13.5px;font-weight:600;">Edit</button>
      </header>
      <div class="scroll-area m-subpage-scroll">
        <div class="m-info-hero">
          ${renderAvatar(c, 94)}
          <div style="font-size:24px;font-weight:700;margin-top:12px;letter-spacing:-0.02em;">${esc(c.name)}</div>
          <div class="txt-muted" style="font-size:14px;margin-top:2px;">${esc(c.username || "@hussh")} · ${online ? "Online" : "Offline"}</div>
          ${c.statusNote ? `<div class="txt-muted" style="font-size:12.5px;margin-top:4px;">${esc(c.statusNote)}</div>` : ""}

          <div class="m-quick-actions-grid">
            <button data-act="start-call" data-id="${esc(c.id)}" data-kind="voice" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.phone}</span>
              <span>Voice</span>
            </button>
            <button data-act="start-call" data-id="${esc(c.id)}" data-kind="video" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.video}</span>
              <span>Video</span>
            </button>
            <button data-act="toggle-verify" data-id="${esc(c.id)}" class="m-quick-action-btn">
              <span class="m-quick-action-circle" style="color:${c.verified ? "var(--accent)" : "#f59e0b"};">${icons.shield}</span>
              <span>${c.verified ? "Verified" : "Verify"}</span>
            </button>
            <button data-act="open-chat-search-from-info" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.search}</span>
              <span>Search</span>
            </button>
          </div>
        </div>

        <div class="m-card-group">
          <button data-act="open-media-vault" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.image}<span>Media, links and docs</span></span>
            <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${mediaCount ? mediaCount : "None"}${icons.chevron}</span>
          </button>
          <button data-act="open-starred-for-chat" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.star}<span>Starred</span></span>
            <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${starredCount ? starredCount : "None"}${icons.chevron}</span>
          </button>
        </div>

        <div class="m-card-group">
          <button data-act="open-mute-sheet" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.bell}<span>Notifications</span></span>
            <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${esc(muteLabel)}${icons.chevron}</span>
          </button>
          <button data-act="open-chat-theme-view" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.palette}<span>Chat theme</span></span>
            <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${icons.chevron}</span>
          </button>
          <button data-act="cycle-pref" data-key="autoMedia" data-opts="Wi-Fi Only,Always,Never" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.download}<span>Save media</span></span>
            <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${esc(prefs.autoMedia || "Default")}${icons.chevron}</span>
          </button>
        </div>

        <div class="m-card-group">
          <button data-act="open-disappearing-view" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.timer || icons.lock}<span>Disappearing messages</span></span>
            <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${esc(disLabel)}${icons.chevron}</span>
          </button>
          <div class="m-card-row" style="cursor:default;">
            <span style="display:inline-flex;align-items:center;gap:14px;">
              ${icons.lock}
              <span>
                <span style="display:block;">Lock chat</span>
                <span class="txt-muted" style="display:block;font-size:11.5px;margin-top:2px;">Hides messages &amp; auto-locks on minimize or 5m idle</span>
              </span>
            </span>
            <button data-act="toggle-contact-lock" data-id="${esc(c.id)}" style="width:44px;height:26px;border-radius:9999px;padding:2px;display:inline-flex;align-items:center;justify-content:${c.locked ? "flex-end" : "flex-start"};background:${c.locked ? "var(--accent)" : "var(--liquid-strong)"};transition:all 0.2s;flex-shrink:0;">
              <span style="width:22px;height:22px;border-radius:9999px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>
            </button>
          </div>
          ${
            c.locked
              ? `
            <button data-act="change-chat-lock-pass" data-id="${esc(c.id)}" class="m-card-row">
              <span style="display:inline-flex;align-items:center;gap:14px;">${icons.lock}<span>Change chat passcode</span></span>
              <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;">${icons.chevron}</span>
            </button>
            <button data-act="lock-chat-now" data-id="${esc(c.id)}" class="m-card-row m-row-green">
              <span>Lock chat now</span>
            </button>
          `
              : ""
          }
          <button data-act="toggle-verify" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">
              ${icons.shield}
              <span>
                <span style="display:block;">Encryption</span>
                <span class="txt-muted" style="display:block;font-size:11.5px;margin-top:2px;">Messages and calls are end-to-end encrypted. Tap to verify.</span>
                <span class="txt-muted" style="display:block;font-size:10.5px;font-family:monospace;margin-top:3px;">${esc(c.safetyNumber || "")}</span>
              </span>
            </span>
            <span style="color:${c.verified ? "var(--accent)" : "#f59e0b"};font-size:12px;font-weight:600;">${c.verified ? "Verified" : "Verify"}</span>
          </button>
        </div>

        <div class="m-card-group">
          <button data-act="share-contact-from-info" data-id="${esc(c.id)}" class="m-card-row m-row-green">
            <span>Share contact</span>
          </button>
          <button data-act="toggle-contact-favorite" data-id="${esc(c.id)}" class="m-card-row m-row-green">
            <span>${c.favorite ? "Remove from Favorites" : "Add to Favorites"}</span>
          </button>
          <button data-act="ctx-export-chat" data-id="${esc(c.id)}" class="m-card-row m-row-green">
            <span>Export chat</span>
          </button>
          <button data-act="ctx-clear-chat" data-id="${esc(c.id)}" class="m-card-row m-row-red">
            <span>Clear chat</span>
          </button>
        </div>

        <div class="m-card-group">
          <button data-act="ctx-toggle-block" data-id="${esc(c.id)}" class="m-card-row m-row-red">
            <span>${c.blocked ? `Unblock ${esc(c.name)}` : `Block ${esc(c.name)}`}</span>
          </button>
          <button data-act="ctx-delete-chat" data-id="${esc(c.id)}" class="m-card-row m-row-red">
            <span>Delete chat</span>
          </button>
        </div>
      </div>
    </${inModal ? "div" : "main"}>
  `;
}

export function renderMediaVaultScreenHtml({ c, msgs, tab, mediaUrlMap = null, icons, esc, animClass = "", inModal = false }) {
  const isVidMsg = (m) =>
    Boolean(
      (m.video && !(typeof m.video.src === "string" && m.video.src.startsWith("data:image/"))) ||
        m.localMediaRef?.type === "video"
    );
  const mediaMsgs = msgs.filter(
    (m) => !m.deleted && !m.viewOnce && (m.photo || m.video || m.localMediaRef?.type === "photo" || m.localMediaRef?.type === "video")
  );
  const linkItems = [];
  for (const m of msgs) {
    if (m.deleted) continue;
    for (const url of extractUrlsFromText(m.text)) {
      linkItems.push({ msgId: m.id, url, time: m.time, sender: m.me ? "You" : c.name });
    }
  }
  const docMsgs = msgs.filter((m) => !m.deleted && m.doc);

  let contentHtml = "";
  if (tab === "media") {
    contentHtml =
      mediaMsgs.length === 0
        ? `
      <div class="m-empty-center">
        <div style="color:var(--accent);transform:scale(1.8);margin-bottom:14px;">${icons.image}</div>
        <div style="font-size:18px;font-weight:700;">No media</div>
        <div class="txt-muted" style="font-size:13.5px;max-width:250px;margin-top:6px;">Tap "+" in a chat to share photos and videos with ${esc(c.name)}</div>
      </div>
    `
        : `
      <div class="m-media-grid">
        ${mediaMsgs
          .map((m) => {
            const vid = isVidMsg(m);
            const resolved = mediaUrlMap?.get?.(m.id) || "";
            if (vid) {
              const poster = m.video?.poster || m.mediaPreview || "";
              return `<button data-act="open-media-video" data-id="${esc(m.id)}" class="m-media-tile">${poster ? `<img src="${esc(poster)}" alt="Video" />` : ""}<span class="m-media-video-badge">${icons.play}</span></button>`;
            }
            const src = resolved || m.photo || m.video?.src || m.mediaPreview || "";
            return `<button data-act="view-photo" data-id="${esc(m.id)}" data-src="${esc(src)}" class="m-media-tile">${src ? `<img src="${esc(src)}" alt="Media" />` : ""}</button>`;
          })
          .join("")}
      </div>
    `;
  } else if (tab === "links") {
    contentHtml =
      linkItems.length === 0
        ? `
      <div class="m-empty-center">
        <div style="font-size:18px;font-weight:700;">No links</div>
        <div class="txt-muted" style="font-size:13.5px;margin-top:6px;">Shared links with ${esc(c.name)} will appear here</div>
      </div>
    `
        : `
      <div class="m-card-group">
        ${linkItems
          .map(
            (item) => `
          <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" class="m-card-row" style="text-decoration:none;color:inherit;">
            <span style="min-width:0;flex:1;">
              <span style="display:block;font-size:13.5px;font-weight:600;color:var(--accent);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(item.url)}</span>
              <span class="txt-muted" style="display:block;font-size:11.5px;margin-top:2px;">${esc(item.sender)} · ${esc(item.time || "")}</span>
            </span>
            <span class="txt-muted">${icons.chevron}</span>
          </a>
        `
          )
          .join("")}
      </div>
    `;
  } else {
    contentHtml =
      docMsgs.length === 0
        ? `
      <div class="m-empty-center">
        <div style="font-size:18px;font-weight:700;">No documents</div>
        <div class="txt-muted" style="font-size:13.5px;margin-top:6px;">Shared files with ${esc(c.name)} will appear here</div>
      </div>
    `
        : `
      <div class="m-card-group">
        ${docMsgs
          .map(
            (m) => `
          <a href="${esc(m.doc.url)}" download="${esc(m.doc.name)}" class="m-card-row" style="text-decoration:none;color:inherit;">
            <span style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
              <span class="liquid-capsule" style="width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;flex-shrink:0;">${esc((m.doc.ext || "FILE").slice(0, 4))}</span>
              <span style="min-width:0;flex:1;">
                <span style="display:block;font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.doc.name)}</span>
                <span class="txt-muted" style="display:block;font-size:11.5px;margin-top:2px;">${esc(m.doc.size)} · ${esc(m.time || "")}</span>
              </span>
            </span>
            <span class="txt-muted">${icons.download}</span>
          </a>
        `
          )
          .join("")}
      </div>
    `;
  }

  const tag = inModal ? "div" : "main";
  const rootCls = inModal ? `m-subpage m-subpage-in-modal ${animClass}` : `main-pane m-subpage ${animClass}`;

  return `
    <${tag} class="${rootCls}">
      <header class="m-subpage-header">
        <button data-act="mobile-sub-back" class="m-glass-circle" aria-label="Back">${icons.back}</button>
        <div class="m-seg-pill">
          <button data-act="set-media-vault-tab" data-tab="media" class="m-seg-btn ${tab === "media" ? "active" : ""}">Media</button>
          <button data-act="set-media-vault-tab" data-tab="links" class="m-seg-btn ${tab === "links" ? "active" : ""}">Links</button>
          <button data-act="set-media-vault-tab" data-tab="docs" class="m-seg-btn ${tab === "docs" ? "active" : ""}">Docs</button>
        </div>
        <span style="width:40px;"></span>
      </header>
      <div class="scroll-area m-subpage-scroll">${contentHtml}</div>
    </${tag}>
  `;
}

export function renderChatThemeScreenHtml({ c, prefs, isLight, resetMenuOpen, bubblePickerOpen, icons, esc, animClass = "", inModal = false }) {
  const active = resolveChatAppearancePrefs(c, prefs);
  const bubbleBg = resolveBubbleBg(active.bubbleId, isLight);
  const tag = inModal ? "div" : "main";
  const rootCls = inModal ? `m-subpage m-subpage-in-modal ${animClass}` : `main-pane m-subpage ${animClass}`;

  return `
    <${tag} class="${rootCls}">
      <header class="m-subpage-header">
        <button data-act="mobile-sub-back" class="m-glass-circle" aria-label="Back">${icons.back}</button>
        <span style="font-size:16px;font-weight:700;">Chat theme</span>
        <button data-act="toggle-theme-reset-menu" class="m-glass-circle" aria-label="Theme options">${icons.dots}</button>
      </header>

      ${
        resetMenuOpen
          ? `
        <div class="m-theme-reset-pop">
          <button data-act="reset-chat-theme" class="m-theme-reset-btn">
            <span>↺</span>
            <span>Reset theme</span>
          </button>
        </div>
      `
          : ""
      }

      <div class="scroll-area m-subpage-scroll">
        <div class="m-theme-quick-row">
          <button data-act="toggle-bubble-picker" class="m-theme-quick-item">
            <span class="m-theme-quick-circle" style="color:${esc(bubbleBg)};">${icons.chatsFill || icons.chatsOutline}</span>
            <span>Chat bubble</span>
          </button>
          <label class="m-theme-quick-item" style="cursor:pointer;">
            <span class="m-theme-quick-circle">${icons.image}</span>
            <span>Wallpaper</span>
            <input id="pick-wallpaper" type="file" accept="image/*" class="hidden" />
          </label>
          <button data-act="reset-chat-theme" class="m-theme-quick-item">
            <span class="m-theme-quick-circle">${icons.sparkles}</span>
            <span>Reset</span>
          </button>
        </div>

        ${
          bubblePickerOpen
            ? `
          <div class="m-card-group" style="padding:12px 14px;">
            <div style="font-size:12.5px;font-weight:600;margin-bottom:10px;">Select Bubble Color</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              ${BUBBLE_COLOR_THEMES.map((bt) => {
                const col = isLight ? bt.lightBg : bt.darkBg;
                const sel = active.bubbleId === bt.id;
                return `
                  <button data-act="set-bubble-color" data-id="${esc(bt.id)}" style="display:flex;flex-direction:column;align-items:center;gap:4px;">
                    <span style="width:36px;height:36px;border-radius:9999px;background:${col};border:${sel ? "2.5px solid #fff" : "1.5px solid rgba(255,255,255,0.2)"};display:inline-flex;align-items:center;justify-content:center;color:#fff;">${sel ? "✓" : ""}</span>
                    <span class="txt-muted" style="font-size:10.5px;">${esc(bt.name.split(" ")[0])}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        `
            : ""
        }

        ${
          active.customWallpaper
            ? `
          <div class="m-theme-section">
            <div class="m-theme-section-title">Custom Gallery</div>
            <div class="m-theme-shelf">
              <button data-act="apply-chat-theme-card" data-wp="custom" data-bubble="${esc(active.bubbleId)}" class="m-theme-card ${active.chatWallpaper === "custom" ? "active" : ""}">
                <span class="m-theme-card-bg" style="background-image:url('${esc(active.customWallpaper)}');background-size:cover;background-position:center;"></span>
                <span class="m-theme-mini-bubbles">
                  <span class="m-mini-b peer"></span>
                  <span class="m-mini-b me" style="background:${esc(bubbleBg)};"></span>
                </span>
                ${active.chatWallpaper === "custom" ? `<span class="m-theme-check">✓</span>` : ""}
              </button>
            </div>
          </div>
        `
            : ""
        }

        ${CHAT_THEME_GROUPS.map(
          (grp) => `
          <div class="m-theme-section">
            <div class="m-theme-section-title">${esc(grp.title)}</div>
            <div class="m-theme-shelf">
              ${grp.items
                .map((it) => {
                  const isSel = active.chatWallpaper === it.wallpaperId && active.bubbleId === it.bubbleId;
                  const preset = findWallpaperPreset(it.wallpaperId);
                  const bBg = resolveBubbleBg(it.bubbleId, isLight);
                  return `
                    <button data-act="apply-chat-theme-card" data-wp="${esc(it.wallpaperId)}" data-bubble="${esc(it.bubbleId)}" class="m-theme-card ${isSel ? "active" : ""}" title="${esc(it.label)}">
                      ${renderWallpaperLayersHtml({ chatWallpaper: preset.id }, isLight)}
                      <span class="m-theme-mini-bubbles">
                        <span class="m-mini-b peer"></span>
                        <span class="m-mini-b me" style="background:${esc(bBg)};"></span>
                      </span>
                      ${preset.live ? `<span class="wp-live-pill">LIVE</span>` : ""}
                      ${isSel ? `<span class="m-theme-check">✓</span>` : ""}
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `
        ).join("")}
        <div class="txt-muted" style="font-size:12px;padding:4px 4px 16px 4px;">Built-in themes sync between both partners. Custom gallery photos stay strictly private to your own chat screen.</div>
      </div>
    </${inModal ? "div" : "main"}>
  `;
}

export function renderDisappearingScreenHtml({ c, prefs, icons, esc, animClass = "", inModal = false }) {
  const cur = c?.disappearing || prefs.disappearing || "Off";
  const opts = ["Off", "24h", "7d", "90d", "30s", "5m", "1h"];
  const labels = {
    Off: "Off",
    "24h": "24 hours",
    "7d": "7 days",
    "90d": "90 days",
    "30s": "30 seconds",
    "5m": "5 minutes",
    "1h": "1 hour"
  };
  const tag = inModal ? "div" : "main";
  const rootCls = inModal ? `m-subpage m-subpage-in-modal ${animClass}` : `main-pane m-subpage ${animClass}`;

  return `
    <${tag} class="${rootCls}">
      <header class="m-subpage-header">
        <button data-act="mobile-sub-back" class="m-glass-circle" aria-label="Back">${icons.back}</button>
        <div style="text-align:center;">
          <div style="font-size:16px;font-weight:700;">Disappearing messages</div>
          ${c ? `<div class="txt-muted" style="font-size:11.5px;">You, ${esc(c.name)}</div>` : ""}
        </div>
        <span style="width:40px;"></span>
      </header>
      <div class="scroll-area m-subpage-scroll">
        <div style="display:flex;justify-content:center;padding:18px 0 22px 0;">
          <div style="width:76px;height:76px;border-radius:9999px;background:rgba(34,197,94,0.16);border:2px solid var(--accent);display:flex;align-items:center;justify-content:center;color:var(--accent);">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>
          </div>
        </div>
        <div class="txt-muted" style="font-size:14px;font-weight:600;padding:0 6px 8px 6px;">Message timer</div>
        <div class="m-card-group">
          ${opts
            .map(
              (o) => `
            <button data-act="set-disappearing-timer" data-val="${esc(o)}" class="m-card-row">
              <span>${esc(labels[o] || o)}</span>
              <span style="color:var(--accent);font-weight:700;font-size:16px;">${cur === o ? "✓" : ""}</span>
            </button>
          `
            )
            .join("")}
        </div>
        <div class="txt-muted" style="font-size:12px;padding:10px 6px 0 6px;line-height:1.45;">
          New messages in this chat will automatically expire locally after the selected duration.
        </div>
      </div>
    </${inModal ? "div" : "main"}>
  `;
}

export function renderMuteSheetHtml({ c, icons }) {
  const opts = [
    { val: "8h", label: "8 hours" },
    { val: "1w", label: "1 week" },
    { val: "always", label: "Always" }
  ];
  return `
    <div class="m-sheet-backdrop" data-act="close-mute-sheet">
      <div class="m-bottom-sheet">
        <div class="m-bottom-sheet-head">
          <span style="width:36px;"></span>
          <span style="font-size:16px;font-weight:700;">Mute notifications</span>
          <button data-act="close-mute-sheet" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>
        <div class="m-card-group" style="padding:13px 15px;">
          <div class="txt-muted" style="font-size:13px;line-height:1.4;">Other members won't see that you muted this chat, and you'll still stay synced locally.</div>
        </div>
        <div class="m-card-group">
          ${opts
            .map(
              (o) => `
            <button data-act="apply-mute-duration" data-dur="${o.val}" class="m-card-row">
              <span>${o.label}</span>
            </button>
          `
            )
            .join("")}
          ${
            c.muted
              ? `<button data-act="apply-mute-duration" data-dur="off" class="m-card-row m-row-green"><span>Unmute notifications</span></button>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

export function renderMsgActionOverlayHtml({ msg, anchor, moreOpen, icons, esc, focusedBubbleHtml }) {
  if (!msg) return "";
  const id = esc(msg.id);
  const myReact = Array.isArray(msg.reactions) ? msg.reactions.find((r) => r.me)?.emoji : "";
  const hasSelectableText = Boolean(
    (msg.text && msg.text.trim()) ||
    (msg.voiceTranscript && msg.voiceTranscript.trim()) ||
    msg.location?.label
  );
  const primaryRows = !msg.deleted
    ? [
        { act: "reply-msg", label: "Reply", icon: icons.reply },
        { act: "fwd-msg", label: "Forward", icon: icons.forward },
        { act: "copy-msg", label: "Copy", icon: icons.doc },
        ...(hasSelectableText ? [{ act: "select-msg-text", label: "Select text", icon: icons.selectText || icons.edit }] : []),
        ...(msg.me && msg.text ? [{ act: "edit-msg", label: "Edit", icon: icons.edit }] : []),
        { act: "enter-msg-select", label: "Select", icon: icons.check2 },
        { act: "open-delete-msg-sheet", label: "Delete", icon: icons.trash, danger: true }
      ]
    : [{ act: "del-me", label: "Delete for me", icon: icons.trash, danger: true }];

  const moreRows = [
    { act: "star-msg", label: msg.starred ? "Unstar" : "Star", icon: icons.star },
    { act: "msg-pin-toggle", label: msg.pinnedMsg ? "Unpin" : "Pin", icon: icons.pinChat },
    { act: "enter-msg-select", label: "Select multiple", icon: icons.check2 },
    { act: "open-delete-msg-sheet", label: "Delete", icon: icons.trash, danger: true }
  ];

  const rows = moreOpen ? moreRows : primaryRows;

  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  const reactH = msg.deleted ? 0 : 54;
  const menuH = Math.min(330, rows.length * 46 + (!msg.deleted ? 50 : 12));
  const bubbleH = Math.min(anchor?.height || 52, Math.round(vh * 0.34));
  const desiredBubbleTop = anchor ? anchor.top : Math.round((vh - bubbleH) * 0.42);
  let clusterTop = desiredBubbleTop - (reactH ? reactH + 10 : 0);
  const totalH = (reactH ? reactH + 10 : 0) + bubbleH + 10 + menuH;
  if (clusterTop + totalH > vh - 16) clusterTop = vh - 16 - totalH;
  if (clusterTop < 52) clusterTop = 52;

  const alignSide = msg.me
    ? `right:${Math.max(12, Math.min(vw - (anchor?.right || vw - 14), vw - 266))}px;align-items:flex-end;`
    : `left:${Math.max(12, Math.min(anchor?.left || 14, vw - 266))}px;align-items:flex-start;`;

  return `
    <div class="m-focus-backdrop" data-act="close-msg-overlay">
      <div class="m-focus-cluster" style="top:${Math.round(clusterTop)}px;${alignSide}">
        ${
          !msg.deleted
            ? `
          <div class="m-react-bar">
            ${REACTION_EMOJIS.map(
              (em) => `<button data-act="react-msg" data-id="${id}" data-emoji="${em}" class="m-react-btn ${myReact === em ? "active" : ""}">${em}</button>`
            ).join("")}
          </div>
        `
            : ""
        }

        <div class="m-focus-bubble-wrap" style="max-height:34vh;overflow:hidden;border-radius:22px;">
          ${focusedBubbleHtml || ""}
        </div>

        <div class="m-msg-action-card">
          ${rows
            .map(
              (r) => `
            <button data-act="${r.act}" data-id="${id}" class="m-msg-action-row ${r.danger ? "danger" : ""}">
              <span style="display:inline-flex;align-items:center;gap:14px;">${r.icon}<span>${r.label}</span></span>
            </button>
          `
            )
            .join("")}
          ${
            !msg.deleted
              ? `
            <button data-act="toggle-msg-more" class="m-msg-action-row" style="border-top:1px solid rgba(255,255,255,0.09);">
              <span style="display:inline-flex;align-items:center;gap:14px;">${icons.dots}<span>${moreOpen ? "Less..." : "More..."}</span></span>
            </button>
          `
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

export function renderMobileVoiceBarHtml({ locked, elapsedSec, slideArmed, icons }) {
  const m = Math.floor((elapsedSec || 0) / 60);
  const s = String((elapsedSec || 0) % 60).padStart(2, "0");
  const timerStr = `${m}:${s}`;

  if (locked) {
    return `
      <div class="m-voice-rec-bar">
        <button data-act="voice-cancel" class="m-glass-circle" style="color:#f87171;" title="Cancel">${icons.trash}</button>
        <div class="m-voice-status-pill">
          <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
            <span class="m-voice-dot"></span>
            <span id="voice-rec-timer" style="font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;">${timerStr}</span>
          </span>
          <span class="txt-muted" style="font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:4px;">${icons.lock}<span>Locked</span></span>
        </div>
        <button data-act="voice-send-locked" class="m-glass-circle" style="background:#22c55e;border-color:#22c55e;color:#052e16;" title="Send Voice">${icons.send}</button>
      </div>
    `;
  }

  return `
    <div class="m-voice-rec-bar">
      <div class="m-voice-lock-pill ${slideArmed ? "armed" : ""}" id="voice-lock-pill">
        ${icons.lock}<span>${slideArmed ? "Locking..." : "Slide left"}</span>
      </div>
      <div class="m-voice-status-pill">
        <span style="display:inline-flex;align-items:center;gap:8px;">
          <span class="m-voice-dot"></span>
          <span id="voice-rec-timer" style="font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;">${timerStr}</span>
        </span>
        <span class="txt-muted" style="font-size:12px;">◀ Release to send</span>
      </div>
      <div id="voice-hold-orb" class="m-voice-mic-hold">${icons.mic}</div>
    </div>
  `;
}

export function renderDeleteConfirmSheetHtml({ selectedMsgs, icons }) {
  const n = selectedMsgs.length;
  if (n === 0) return "";
  const allMine = selectedMsgs.every((m) => m.me && !m.deleted);
  return `
    <div class="m-sheet-backdrop" data-act="close-delete-sheet">
      <div class="m-bottom-sheet">
        <div class="m-bottom-sheet-head">
          <span style="width:36px;"></span>
          <span style="font-size:16px;font-weight:700;">Delete ${n} ${n === 1 ? "message" : "messages"}?</span>
          <button data-act="close-delete-sheet" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>
        <div class="m-card-group">
          <button data-act="confirm-delete-selected" data-scope="me" class="m-card-row m-row-red">
            <span>Delete ${n} for me</span>
          </button>
          ${
            allMine
              ? `<button data-act="confirm-delete-selected" data-scope="all" class="m-card-row m-row-red"><span>Delete ${n} for everyone</span></button>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

export const QUICK_STICKERS = ["👍", "❤️", "😂", "🔥", "😍", "🥳", "🙏", "😎", "🤩", "😭", "😮", "💯", "✨", "🎉", "🫶"];

export function renderPlusAttachMenuHtml({ icons, isMobile = false, anchor = null }) {
  const photosBadge = `<span class="m-plus-badge" style="background:#ffffff;"><svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="6.5" r="3.4" fill="#ff3b30"/><circle cx="16.2" cy="8.2" r="3.4" fill="#ff9500"/><circle cx="17.5" cy="12" r="3.4" fill="#ffcc00"/><circle cx="15.8" cy="15.8" r="3.4" fill="#34c759"/><circle cx="12" cy="17.5" r="3.4" fill="#00c7be"/><circle cx="8.2" cy="15.8" r="3.4" fill="#007aff"/><circle cx="6.5" cy="12" r="3.4" fill="#5856d6"/><circle cx="8.2" cy="8.2" r="3.4" fill="#af52de"/><circle cx="12" cy="12" r="2.2" fill="#fff"/></svg></span>`;
  const camBadge = `<span class="m-plus-badge" style="background:linear-gradient(155deg,#e5e7eb,#9ca3af);color:#111827;">${icons.camera}</span>`;
  const stickerBadge = `<span class="m-plus-badge" style="background:linear-gradient(155deg,#dbeafe,#60a5fa);color:#1e3a8a;">${icons.sticker}</span>`;
  const audioBadge = `<span class="m-plus-badge" style="background:linear-gradient(155deg,#fb923c,#ea580c);color:#ffffff;">${icons.waveform}</span>`;
  const docBadge = `<span class="m-plus-badge" style="background:linear-gradient(155deg,#818cf8,#4f46e5);color:#ffffff;">${icons.doc}</span>`;
  const locBadge = `<span class="m-plus-badge" style="background:linear-gradient(155deg,#22c55e,#16a34a);color:#ffffff;">${icons.pin}</span>`;
  const drawBadge = `<span class="m-plus-badge" style="background:#ffffff;color:#111827;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17c3-7 5-10 7-10s1 8 3 8 3-6 5-6 1 5 2 5"/></svg></span>`;
  const contactBadge = `<span class="m-plus-badge" style="background:linear-gradient(155deg,#38bdf8,#0284c7);color:#ffffff;">${icons.user}</span>`;
  const posStyle = !isMobile && anchor ? ` style="left:${anchor.left}px;bottom:${anchor.bottom}px;"` : "";

  return `
    <div class="m-plus-backdrop" data-act="close-plus-menu">
      <div class="m-plus-card" role="menu" aria-label="Attach menu"${posStyle}>
        <button data-act="plus-camera" class="m-plus-row" role="menuitem">
          ${camBadge}<span>Camera</span>
        </button>
        ${
          isMobile
            ? `<button data-act="open-mobile-gallery" class="m-plus-row" role="menuitem">
          ${photosBadge}<span>Photos</span>
        </button>`
            : `<label class="m-plus-row" role="menuitem">
          ${photosBadge}<span>Photos</span>
          <input id="pick-photos" type="file" accept="image/*" multiple class="hidden" />
        </label>`
        }
        <button data-act="plus-stickers" class="m-plus-row" role="menuitem">
          ${stickerBadge}<span>Stickers</span>
        </button>
        <button data-act="plus-audio" class="m-plus-row" role="menuitem">
          ${audioBadge}<span>Audio</span>
        </button>
        <label class="m-plus-row" role="menuitem">
          ${docBadge}<span>Document</span>
          <input id="pick-doc-any" type="file" accept="*/*" multiple class="hidden" />
        </label>
        <button data-act="plus-location" class="m-plus-row" role="menuitem">
          ${locBadge}<span>Location</span>
        </button>
        <button data-act="plus-drawing" class="m-plus-row" role="menuitem">
          ${drawBadge}<span>Drawing</span>
        </button>
        <button data-act="plus-contact" class="m-plus-row" role="menuitem">
          ${contactBadge}<span>Contact</span>
        </button>
      </div>
    </div>
  `;
}

export function renderInlineAudioComposerHtml({
  hasText = false,
  audioMode = "idle",
  draftText = "",
  elapsedSec = 0,
  previewDurSec = 0,
  previewPlaying = false,
  levels = [],
  previewPeaks = [],
  icons,
  esc
}) {
  const fmt = (sec) => `${Math.floor((sec || 0) / 60)}:${String((sec || 0) % 60).padStart(2, "0")}`;
  const barVals = Array.isArray(levels) && levels.length === 84 ? levels : Array(84).fill(0);
  const waveBarsHtml = barVals
    .map((pct) => {
      const h = pct > 0 ? Math.max(14, Math.min(100, pct)) : 12;
      return `<span class="m-audio-bar ${pct > 0 ? "active" : ""}" style="height:${h}%;"></span>`;
    })
    .join("");
  const peakVals = Array.isArray(previewPeaks) && previewPeaks.length > 0 ? previewPeaks.slice(0, 28) : Array(28).fill(32);
  const dotsHtml = Array.from({ length: 28 }, (_, i) => {
    const pct = peakVals[i] ?? 32;
    const px = Math.max(4, Math.round((Math.max(16, Math.min(100, pct)) / 100) * 20));
    return `<span class="m-audio-preview-dot" style="height:${px}px;"></span>`;
  }).join("");
  const timerLabel = audioMode === "preview" ? fmt(previewDurSec) : fmt(elapsedSec);

  return `
    <div id="composer-row" class="composer-row ${hasText ? "has-text" : ""}" data-mode="${esc(audioMode)}" data-playing="${previewPlaying ? "1" : "0"}">
      <button id="composer-left-btn" data-act="composer-left" class="liquid-bar liquid-bar-btn circle-btn m-comp-left-btn" title="Attach or Discard">
        <span class="m-icon-plus">${icons.plus}</span>
        <span class="m-icon-discard">${icons.close}</span>
      </button>

      <div id="msg-pill" class="msg-pill liquid-bar m-glass-morph-pill">
        <button data-act="toggle-preview-audio" class="m-pill-play-btn" aria-label="Play audio preview">
          <span class="m-play-icon">${icons.play}</span>
          <span class="m-pause-icon">${icons.pause}</span>
        </button>

        <div class="m-pill-mid">
          <textarea id="msg-in" rows="1" class="msg-input m-slot-input" placeholder="Message...">${esc(draftText)}</textarea>
          <div class="m-slot-wave" id="audio-live-bars">${waveBarsHtml}</div>
          <div class="m-slot-preview" id="audio-preview-track">${dotsHtml}</div>
        </div>

        <span id="voice-rec-timer" class="m-pill-timer">${timerLabel}</span>

        <button id="pill-morph-btn" data-act="pill-morph-action" class="m-pill-morph-btn" aria-label="Audio, Stop, or Send">
          <span class="m-morph-layer m-morph-wave">${icons.waveform}</span>
          <span class="m-morph-layer m-morph-stop"><span class="m-audio-stop-sq"></span></span>
          <span class="m-morph-layer m-morph-send">${icons.arrowUp || icons.send}</span>
        </button>
      </div>
    </div>
  `;
}

export function renderStickersSheetHtml({ icons }) {
  return `
    <div class="m-sheet-backdrop" data-act="close-stickers-sheet">
      <div class="m-bottom-sheet">
        <div class="m-bottom-sheet-head">
          <span style="width:36px;"></span>
          <span style="font-size:16px;font-weight:700;">Stickers</span>
          <button data-act="close-stickers-sheet" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>
        <div class="m-sticker-grid">
          ${QUICK_STICKERS.map((s) => `<button data-act="send-sticker" data-sticker="${s}" class="m-sticker-btn">${s}</button>`).join("")}
        </div>
      </div>
    </div>
  `;
}

export function renderDrawingModalHtml({ drawColor, icons }) {
  const colors = ["#ffffff", "#22c55e", "#3b82f6", "#f43f5e", "#facc15"];
  return `
    <div class="m-sheet-backdrop" data-act="close-drawing-modal" style="justify-content:center;align-items:center;padding:16px;">
      <div class="m-bottom-sheet" style="margin:0;width:min(420px,96vw);gap:12px;">
        <div class="m-bottom-sheet-head">
          <button data-act="clear-drawing-canvas" class="m-glass-pill" style="padding:6px 12px;font-size:12.5px;font-weight:600;">Clear</button>
          <span style="font-size:15px;font-weight:700;">Drawing</span>
          <button data-act="close-drawing-modal" class="m-glass-circle" style="width:34px;height:34px;">${icons.close}</button>
        </div>
        <div class="m-draw-canvas-wrap">
          <canvas id="hussh-draw-canvas" width="720" height="540" style="width:100%;height:100%;display:block;"></canvas>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${colors
              .map(
                (col) => `
              <button data-act="set-draw-color" data-color="${col}" style="width:26px;height:26px;border-radius:9999px;background:${col};border:${drawColor === col ? "2.5px solid #22c55e" : "1.5px solid rgba(255,255,255,0.3)"};"></button>
            `
              )
              .join("")}
          </div>
          <button data-act="send-drawing-canvas" class="liquid-orb" style="padding:8px 18px;border-radius:9999px;font-size:13px;font-weight:600;">Send Drawing</button>
        </div>
      </div>
    </div>
  `;
}

export function renderQuickGalleryBodyHtml({
  items = [],
  albums = null,
  hasMore = false,
  nativeStatus = "unsupported",
  selectedIds = [],
  tab = "photos",
  activeAlbum = null,
  activeAlbumTitle = "",
  singlePick = false,
  icons,
  esc
}) {
  const selSet = Array.isArray(selectedIds) ? selectedIds : [];
  const fmt = (sec) => {
    const s = Math.max(1, Math.round(sec || 1));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  if (nativeStatus === "denied") {
    return `
      <div style="padding:40px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
        <div style="color:var(--accent);transform:scale(1.6);">${icons.image}</div>
        <div style="font-size:15.5px;font-weight:700;">Allow Photo Library Access</div>
        <div class="txt-muted" style="font-size:12.5px;max-width:270px;line-height:1.45;">Grant access so all your phone photos, videos, and albums appear here automatically like WhatsApp.</div>
        <button data-act="grant-native-gallery" class="liquid-orb" style="padding:10px 20px;border-radius:9999px;font-size:13px;font-weight:600;margin-top:4px;">Allow Access</button>
        <label class="m-glass-pill" style="padding:8px 16px;font-size:12.5px;font-weight:600;cursor:pointer;">
          Choose Manually
          <input id="pick-gallery-device-empty" type="file" accept="image/*,video/*" multiple class="hidden" />
        </label>
      </div>
    `;
  }

  if (tab === "albums" && !activeAlbum) {
    const albumRows = Array.isArray(albums) && albums.length > 0
      ? albums.map((a) => ({
          id: a.id,
          title: a.title,
          count: a.count || 0,
          coverType: "photo",
          coverSrc: a.coverUrl || ""
        }))
      : [
          { id: "all", title: "Recents", count: items.length, coverType: items[0]?.type || "photo", coverSrc: items[0]?.thumbUrl || items[0]?.src || "" },
          { id: "videos", title: "Videos", count: items.filter((x) => x.type === "video").length, coverType: "video", coverSrc: (items.find((x) => x.type === "video")?.thumbUrl || items.find((x) => x.type === "video")?.src || "") },
          { id: "device", title: "Phone Library", count: items.filter((x) => x.source === "device").length, coverType: "photo", coverSrc: (items.find((x) => x.source === "device")?.src || "") },
          { id: "camera", title: "Camera", count: items.filter((x) => x.source === "camera").length, coverType: "photo", coverSrc: (items.find((x) => x.source === "camera")?.src || "") }
        ].filter((a) => a.id === "all" || a.count > 0);

    return `
      <div class="m-album-list-wa">
        ${albumRows
          .map(
            (a) => `
          <button data-act="open-gallery-album" data-album="${esc(a.id)}" data-title="${esc(a.title)}" class="m-album-row-wa">
            <span style="display:flex;align-items:center;gap:14px;min-width:0;flex:1;">
              <span class="m-album-row-thumb-wa">
                ${
                  a.coverSrc
                    ? a.coverType === "video" && !a.coverSrc.startsWith("data:image/")
                      ? `<video muted playsinline preload="metadata" src="${esc(a.coverSrc)}"></video>`
                      : `<img src="${esc(a.coverSrc)}" alt="${esc(a.title)}" />`
                    : `<span style="opacity:0.45;">${icons.image}</span>`
                }
              </span>
              <span style="min-width:0;flex:1;">
                <span style="display:block;font-size:15.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(a.title)}</span>
                ${a.count > 0 ? `<span class="txt-muted" style="display:block;font-size:12px;margin-top:2px;">${a.count}</span>` : ""}
              </span>
            </span>
            <span class="txt-muted" style="display:inline-flex;flex-shrink:0;">${icons.chevron}</span>
          </button>
        `
          )
          .join("")}
      </div>
      <div style="padding:0 14px 18px 14px;">
        <label class="m-card-group" style="margin:0;padding:13px 16px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
          <span style="display:flex;align-items:center;gap:12px;font-size:14px;font-weight:600;color:var(--accent);">
            ${icons.image}<span>Browse Files / Pick Manually</span>
          </span>
          <span class="txt-muted">${icons.chevron}</span>
          <input id="pick-gallery-device-col" type="file" accept="image/*,video/*" multiple class="hidden" />
        </label>
      </div>
    `;
  }

  let list = items;
  let albumHeader = "";
  if (tab === "albums" && activeAlbum) {
    albumHeader = `
      <div style="padding:4px 12px 10px 12px;display:flex;align-items:center;gap:8px;">
        <button data-act="back-gallery-albums" class="m-glass-pill" style="padding:5px 12px;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;">${icons.back}<span>Albums</span></button>
        <span style="font-size:14.5px;font-weight:700;">${esc(activeAlbumTitle || "Album")}</span>
      </div>
    `;
  }

  if (list.length === 0) {
    return `
      ${albumHeader}
      <div style="padding:36px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
        <div style="color:var(--accent);transform:scale(1.6);">${icons.image}</div>
        <div style="font-size:15px;font-weight:700;">No Photos or Videos Found</div>
        <div class="txt-muted" style="font-size:12.5px;max-width:260px;">Tap below to choose photos or videos from your phone library.</div>
        <label class="liquid-orb" style="padding:10px 18px;border-radius:9999px;font-size:13px;font-weight:600;cursor:pointer;margin-top:4px;">
          Open Phone Photos
          <input id="pick-gallery-device-empty" type="file" accept="image/*,video/*" multiple class="hidden" />
        </label>
      </div>
    `;
  }

  return `
    ${albumHeader}
    <div class="m-gallery-grid">
      ${list
        .map((it) => {
          const selIdx = selSet.indexOf(it.id);
          const isSel = selIdx >= 0;
          const previewSrc = it.thumbUrl || it.src || "";
          const isImgThumb = previewSrc.startsWith("data:image/") || it.type !== "video";
          const tapAct = singlePick ? "pick-gallery-single" : "toggle-gallery-item";
          return `
            <button data-act="${tapAct}" data-id="${esc(it.id)}" class="m-gallery-tile ${isSel ? "selected" : ""}">
              ${
                isImgThumb
                  ? `<img src="${esc(previewSrc)}" alt="Media" loading="lazy" />`
                  : `<video muted playsinline preload="metadata" src="${esc(previewSrc)}"></video>`
              }
              ${it.type === "video" ? `<span class="m-gallery-dur">${fmt(it.durationSec || 2)}</span>` : ""}
              ${!singlePick ? `<span class="m-gallery-num-badge">${isSel ? selIdx + 1 : ""}</span>` : ""}
            </button>
          `;
        })
        .join("")}
    </div>
    ${
      hasMore
        ? `<div style="padding:14px;display:flex;justify-content:center;"><button data-act="load-more-gallery" class="m-glass-pill" style="padding:8px 18px;font-size:13px;font-weight:600;">Load More</button></div>`
        : ""
    }
  `;
}

export function renderQuickGallerySheetHtml({
  items = [],
  albums = null,
  hasMore = false,
  nativeStatus = "unsupported",
  selectedIds = [],
  tab = "photos",
  activeAlbum = null,
  activeAlbumTitle = "",
  expanded = false,
  hd = true,
  singlePick = false,
  icons,
  esc
}) {
  const selSet = Array.isArray(selectedIds) ? selectedIds : [];
  return `
    <div class="m-gallery-backdrop" data-act="close-gallery-sheet">
      <div class="m-gallery-sheet ${expanded ? "expanded" : ""}" id="m-gallery-sheet">
        <div class="m-gallery-handle" data-act="toggle-gallery-expand" title="Expand"></div>
        <div class="m-gallery-head">
          <div class="m-gallery-head-row">
            <button data-act="close-gallery-sheet" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close gallery">${icons.close}</button>
            <div class="m-seg-pill">
              <button data-act="set-gallery-tab" data-tab="photos" class="m-seg-btn ${tab === "photos" ? "active" : ""}">Photos</button>
              <button data-act="set-gallery-tab" data-tab="albums" class="m-seg-btn ${tab === "albums" ? "active" : ""}">Albums</button>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button id="m-gallery-hd-btn" data-act="toggle-gallery-hd" class="m-hd-pill ${hd ? "active" : ""}" title="HD Quality">HD</button>
              ${
                !singlePick
                  ? `<button id="m-gallery-done-btn" data-act="send-gallery-selected" class="m-gallery-done-btn ${selSet.length > 0 ? "ready" : ""}" aria-label="Send selected">
                ${icons.check1 || icons.check2}
              </button>`
                  : ""
              }
            </div>
          </div>
        </div>

        <div class="m-gallery-scroll" id="m-gallery-scroll">
          ${renderQuickGalleryBodyHtml({ items, albums, hasMore, nativeStatus, selectedIds: selSet, tab, activeAlbum, activeAlbumTitle, singlePick, icons, esc })}
        </div>

        ${
          !singlePick
            ? `
        <div class="m-gallery-footer">
          <label class="m-glass-circle" style="width:40px;height:40px;cursor:pointer;" title="Add from Phone Library">
            ${icons.plus}
            <input id="pick-gallery-device" type="file" accept="image/*,video/*" multiple class="hidden" />
          </label>
          <label id="m-gallery-footer-pill" class="m-glass-pill" style="padding:9px 18px;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
            <span id="m-gallery-footer-label">${selSet.length > 0 ? `Selected (${selSet.length}) · Send or Add More` : "Browse System Photos"}</span>
            <input id="pick-gallery-device-2" type="file" accept="image/*,video/*" multiple class="hidden" />
          </label>
          <button data-act="toggle-gallery-expand" class="m-glass-circle" style="width:40px;height:40px;" title="${expanded ? "Half height" : "Full height"}">
            <span id="m-gallery-expand-ico" style="display:inline-flex;transform:rotate(${expanded ? "-90deg" : "90deg"});transition:transform 0.2s ease;">${icons.back}</span>
          </button>
        </div>
        `
            : ""
        }
      </div>
    </div>
  `;
}

export function renderBiometricLockOverlayHtml({
  bioLabel = "",
  digits = "",
  dotCount = 6,
  shake = false,
  fullKeyboard = false,
  subtitle = "",
  title = "Unlock Locked Chat",
  inputPlaceholder = "Enter chat password",
  esc
}) {
  const keys = [
    { d: "1", sub: "" },
    { d: "2", sub: "ABC" },
    { d: "3", sub: "DEF" },
    { d: "4", sub: "GHI" },
    { d: "5", sub: "JKL" },
    { d: "6", sub: "MNO" },
    { d: "7", sub: "PQRS" },
    { d: "8", sub: "TUV" },
    { d: "9", sub: "WXYZ" }
  ];
  const nDots = Math.max(4, Math.min(12, Math.max(Number(dotCount) || 6, digits.length)));

  return `
    <div class="m-lock-backdrop" role="dialog" aria-modal="true" aria-label="Locked Chat Passcode">
      <div class="m-lock-keypad-wrap">
        <div class="locked-chat-badge-ico">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="4"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
        <div style="font-size:20px;font-weight:600;color:#ffffff;letter-spacing:0.01em;">${esc(title)}</div>
        ${subtitle ? `<div style="font-size:13px;color:rgba(255,255,255,0.68);margin-top:-6px;">${esc(subtitle)}</div>` : ""}
        ${
          bioLabel
            ? `<button type="button" data-act="lock-retry-bio" class="m-lock-retry-pill" style="padding:8px 16px;font-size:12.5px;margin-top:2px;">Use ${esc(bioLabel)}</button>`
            : ""
        }

        ${
          fullKeyboard
            ? `
          <form id="lock-fullkb-form" style="width:min(280px,78vw);display:flex;flex-direction:column;gap:12px;margin:10px 0;">
            <input id="lock-fullkb-input" type="password" value="${esc(digits)}" placeholder="${esc(inputPlaceholder)}" autofocus class="m-lock-kb-input ${shake ? "shake" : ""}" />
            <div style="display:flex;gap:10px;justify-content:center;">
              <button type="button" data-act="lock-toggle-fullkb" class="m-lock-retry-pill" style="padding:10px 16px;font-size:13px;">Keypad</button>
              <button type="submit" class="m-lock-retry-pill" style="padding:10px 22px;font-size:13px;background:rgba(34,197,94,0.38);border-color:rgba(34,197,94,0.65);">Unlock</button>
            </div>
          </form>
        `
            : `
          <div class="m-pin-dots ${shake ? "shake" : ""}" id="m-pin-dots">
            ${Array.from({ length: nDots }, (_, i) => `<span class="m-pin-dot ${i < digits.length ? "filled" : ""}"></span>`).join("")}
          </div>

          <div class="m-keypad-grid">
            ${keys
              .map(
                (k) => `
              <button data-act="lock-key-digit" data-digit="${k.d}" class="m-keypad-btn">
                <span class="m-keypad-num">${k.d}</span>
                ${k.sub ? `<span class="m-keypad-sub">${k.sub}</span>` : ""}
              </button>
            `
              )
              .join("")}
            <button data-act="lock-toggle-fullkb" class="m-keypad-aux" title="Switch to password keyboard" aria-label="Keyboard">ABC</button>
            <button data-act="lock-key-digit" data-digit="0" class="m-keypad-btn">
              <span class="m-keypad-num">0</span>
            </button>
            <button data-act="lock-key-backspace" class="m-keypad-aux" aria-label="Backspace">
              ${digits.length > 0 ? "⌫" : ""}
            </button>
          </div>
        `
        }
      </div>
      <div class="m-lock-bottom-row">
        ${bioLabel ? `<button data-act="lock-retry-bio" class="m-lock-bottom-cancel" style="color:var(--accent);">${esc(bioLabel)}</button>` : `<span></span>`}
        <button data-act="lock-overlay-cancel" class="m-lock-bottom-cancel">Cancel</button>
      </div>
    </div>
  `;
}

export function renderAccountSwitcherSheetHtml({
  profiles = [],
  activeProfileId = null,
  getAcctMeta,
  icons,
  esc
}) {
  return `
    <div class="m-sheet-backdrop" data-act="close-account-switcher">
      <div class="m-bottom-sheet" role="dialog" aria-modal="true" aria-label="Accounts">
        <div class="m-bottom-sheet-head">
          <span style="width:36px;"></span>
          <span style="font-size:16px;font-weight:700;">Accounts</span>
          <button data-act="close-account-switcher" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>

        <div class="m-card-group">
          ${profiles
            .map((p) => {
              const meta = typeof getAcctMeta === "function" ? getAcctMeta(p) : null;
              const name = meta?.displayName || p.hintName || "Hussh User";
              const uname = meta?.username || "@hussh";
              const av = meta?.avatarUrl || "";
              const isCur = p.id === activeProfileId;
              const avatarHtml = av
                ? `<img src="${esc(av)}" alt="${esc(name)}" style="width:42px;height:42px;border-radius:9999px;object-fit:cover;border:1.5px solid rgba(255,255,255,0.2);" />`
                : `<span class="liquid-capsule" style="width:42px;height:42px;border-radius:9999px;display:inline-flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;">${esc((name || "H")[0].toUpperCase())}</span>`;
              return `
                <div class="m-card-row" style="cursor:default;gap:12px;">
                  <div style="display:flex;align-items:center;gap:11px;min-width:0;flex:1;">
                    ${avatarHtml}
                    <div style="min-width:0;">
                      <div style="font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(name)}</div>
                      <div class="txt-muted" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(uname)}</div>
                    </div>
                  </div>
                  ${
                    isCur
                      ? `<span style="padding:6px 12px;border-radius:9999px;background:rgba(34,197,94,0.18);color:var(--accent);font-size:12px;font-weight:700;flex-shrink:0;">Active</span>`
                      : `<button data-act="switch-account" data-id="${esc(p.id)}" class="liquid-orb" style="padding:7px 14px;border-radius:9999px;font-size:12.5px;font-weight:600;flex-shrink:0;">Switch</button>`
                  }
                </div>
              `;
            })
            .join("")}
        </div>

        <div class="m-card-group">
          <button data-act="add-new-account" class="m-card-row m-row-green" style="justify-content:center;gap:8px;font-weight:600;">
            <span>+</span>
            <span>Add Account</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderChatRowMoreSheetHtml({ c, icons, esc, renderAvatar }) {
  if (!c) return "";
  return `
    <div class="m-sheet-backdrop" data-act="close-chat-row-more">
      <div class="m-bottom-sheet m-chat-row-bounce" role="dialog" aria-modal="true" aria-label="${esc(c.name)}">
        <div class="m-bottom-sheet-head" style="justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            ${renderAvatar(c, 34)}
            <span style="font-size:17px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
          </div>
          <button data-act="close-chat-row-more" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>

        <div class="m-card-group">
          <button data-act="ctx-toggle-mute" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.bell}<span>${c.muted ? "Unmute" : "Mute"}</span></span>
          </button>
          <button data-act="ctx-contact-info" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.info}<span>Contact info</span></span>
          </button>
          <button data-act="toggle-contact-lock" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.lock}<span>${c.locked ? "Unlock chat" : "Lock chat"}</span></span>
          </button>
          <button data-act="toggle-contact-favorite" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.heart}<span>${c.favorite ? "Remove from Favorites" : "Add to Favorites"}</span></span>
          </button>
          <button data-act="ctx-clear-chat" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.close}<span>Clear chat</span></span>
          </button>
        </div>

        <div class="m-card-group">
          <button data-act="ctx-toggle-block" data-id="${esc(c.id)}" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.ban}<span>${c.blocked ? `Unblock ${esc(c.name)}` : `Block ${esc(c.name)}`}</span></span>
          </button>
          <button data-act="ctx-delete-chat" data-id="${esc(c.id)}" class="m-card-row m-row-danger">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.trash}<span>Delete chat</span></span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderCallRowMoreSheetHtml({ log, contact, icons, esc, renderAvatar }) {
  if (!log) return "";
  const cid = log.contactId || contact?.id || "";
  const name = contact?.name || log.name || "Peer";
  return `
    <div class="m-sheet-backdrop" data-act="close-call-row-more">
      <div class="m-bottom-sheet" role="dialog" aria-modal="true" aria-label="${esc(name)}">
        <div class="m-bottom-sheet-head" style="justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            ${renderAvatar(contact || { name }, 34)}
            <span style="font-size:17px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(name)}</span>
          </div>
          <button data-act="close-call-row-more" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>

        <div class="m-card-group">
          ${
            contact
              ? `
            <button data-act="toggle-contact-favorite" data-id="${esc(cid)}" class="m-card-row">
              <span style="display:inline-flex;align-items:center;gap:14px;">${icons.heart}<span>${contact.favorite ? "Remove from Favorites" : "Add to Favorites"}</span></span>
            </button>
            <button data-act="ctx-toggle-block" data-id="${esc(cid)}" class="m-card-row">
              <span style="display:inline-flex;align-items:center;gap:14px;">${icons.ban}<span>${contact.blocked ? `Unblock ${esc(name)}` : `Block ${esc(name)}`}</span></span>
            </button>
          `
              : ""
          }
          <button data-act="delete-call-entry" data-id="${esc(log.id)}" class="m-card-row m-row-danger">
            <span style="display:inline-flex;align-items:center;gap:14px;">${icons.trash}<span>Delete call</span></span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderCallRowActionMenuHtml({ log, contact, moreOpen, icons, esc, renderAvatar }) {
  if (!log) return "";
  const cid = log.contactId || contact?.id || "";
  const name = contact?.name || log.name || "Peer";
  return `
    <div class="m-focus-backdrop m-focus-backdrop-center" data-act="close-call-action-menu">
      <div class="m-focus-center-card" role="dialog" aria-modal="true" aria-label="Call options for ${esc(name)}">
        <div class="m-focus-call-preview">
          ${renderAvatar(contact || { name }, 42)}
          <div style="min-width:0;flex:1;">
            <div style="font-size:15px;font-weight:700;${log.status === "missed" ? "color:#ef4444;" : ""}overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(name)}</div>
            <div class="txt-muted" style="font-size:12px;">${log.kind === "video" ? "Video" : "Voice"} · ${log.status === "missed" ? "Missed" : log.dir === "incoming" ? "Incoming" : "Outgoing"} · ${esc(log.time)}</div>
          </div>
        </div>

        <div class="m-msg-action-card" style="width:100%;">
          ${
            cid
              ? `
            <button data-act="start-call" data-id="${esc(cid)}" data-kind="voice" class="m-msg-action-row">
              <span>Voice call</span><span style="display:inline-flex;opacity:0.85;">${icons.phone}</span>
            </button>
            <button data-act="start-call" data-id="${esc(cid)}" data-kind="video" class="m-msg-action-row" style="border-top:1px solid rgba(255,255,255,0.08);">
              <span>Video call</span><span style="display:inline-flex;opacity:0.85;">${icons.video}</span>
            </button>
            <button data-act="open-chat" data-id="${esc(cid)}" class="m-msg-action-row" style="border-top:1px solid rgba(255,255,255,0.08);">
              <span>Message</span><span style="display:inline-flex;opacity:0.85;">${icons.chatsOutline}</span>
            </button>
          `
              : ""
          }
          <button data-act="toggle-call-action-more" class="m-msg-action-row" style="border-top:1px solid rgba(255,255,255,0.12);">
            <span>More...</span>
            <span class="txt-muted" style="display:inline-flex;transform:rotate(${moreOpen ? "90deg" : "0deg"});transition:transform 0.16s ease;">${icons.chevron}</span>
          </button>
          ${
            moreOpen
              ? `
            <div class="m-call-more-subcard">
              ${
                contact
                  ? `
                <button data-act="toggle-contact-favorite" data-id="${esc(cid)}" class="m-msg-action-row" style="border-top:1px solid rgba(255,255,255,0.08);">
                  <span>${contact.favorite ? "Remove from Favorites" : "Add to Favorites"}</span><span style="display:inline-flex;opacity:0.85;">${icons.heart}</span>
                </button>
                <button data-act="ctx-toggle-block" data-id="${esc(cid)}" class="m-msg-action-row" style="border-top:1px solid rgba(255,255,255,0.08);">
                  <span>${contact.blocked ? `Unblock ${esc(name)}` : `Block ${esc(name)}`}</span><span style="display:inline-flex;opacity:0.85;">${icons.ban}</span>
                </button>
              `
                  : ""
              }
              <button data-act="delete-call-entry" data-id="${esc(log.id)}" class="m-msg-action-row danger" style="border-top:1px solid rgba(255,255,255,0.08);">
                <span>Delete call</span><span style="display:inline-flex;">${icons.trash}</span>
              </button>
            </div>
          `
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

export function renderCallInfoScreenHtml({ contactId, name, logs, contact, icons, esc, renderAvatar, animClass = "m-anim-push" }) {
  const displayName = contact?.name || name || "Peer";
  const subLabel = contact?.username ? `@${contact.username.replace(/^@+/, "")}` : "End-to-End Encrypted";
  const cid = contact?.id || contactId || "";
  const byDate = new Map();
  for (const item of logs) {
    const dk = item.dateLabel || "Recent";
    if (!byDate.has(dk)) byDate.set(dk, []);
    byDate.get(dk).push(item);
  }

  return `
    <main class="main-pane m-subpage ${animClass}">
      <header class="m-subpage-header">
        <button data-act="close-call-info" class="m-glass-circle m-top-bar-circle" aria-label="Back">${icons.back}</button>
        <span style="font-size:16px;font-weight:700;">Call info</span>
        <span style="width:46px;flex-shrink:0;"></span>
      </header>

      <div class="scroll-area m-subpage-scroll" style="padding-bottom:calc(108px + env(safe-area-inset-bottom));">
        <div class="m-info-hero">
          ${renderAvatar(contact || { name: displayName }, 84)}
          <div style="font-size:24px;font-weight:700;margin-top:12px;letter-spacing:-0.02em;">${esc(displayName)}</div>
          <div class="txt-muted" style="font-size:14px;margin-top:3px;">${esc(subLabel)}</div>

          <div class="m-quick-actions-grid" style="max-width:340px;">
            <button data-act="open-chat" data-id="${esc(cid)}" class="m-quick-action-btn" ${cid ? "" : "disabled"}>
              <span class="m-quick-action-circle">${icons.chatsOutline}</span>
              <span>Message</span>
            </button>
            <button data-act="start-call" data-id="${esc(cid)}" data-kind="voice" class="m-quick-action-btn" ${cid ? "" : "disabled"}>
              <span class="m-quick-action-circle">${icons.phone}</span>
              <span>Voice</span>
            </button>
            <button data-act="start-call" data-id="${esc(cid)}" data-kind="video" class="m-quick-action-btn" ${cid ? "" : "disabled"}>
              <span class="m-quick-action-circle">${icons.video}</span>
              <span>Video</span>
            </button>
            <button data-act="open-call-contact-info" data-id="${esc(cid)}" class="m-quick-action-btn" ${contact ? "" : "disabled"}>
              <span class="m-quick-action-circle">${icons.info}</span>
              <span>Info</span>
            </button>
          </div>
        </div>

        ${
          logs.length === 0
            ? `<div class="txt-muted" style="text-align:center;padding:24px 0;font-size:13px;">No call history for this contact.</div>`
            : Array.from(byDate.entries())
                .map(
                  ([dateLbl, items]) => `
              <div class="m-call-info-date">${esc(dateLbl)}</div>
              <div class="m-card-group">
                ${items
                  .map((l) => {
                    const missed = l.status === "missed";
                    const label = missed
                      ? `Missed ${l.kind === "video" ? "video" : "voice"} call`
                      : `${l.dir === "incoming" ? "Incoming" : "Outgoing"} ${l.kind === "video" ? "video" : "voice"} call`;
                    return `
                      <div class="m-card-row" style="cursor:default;gap:14px;">
                        <span style="display:inline-flex;color:${missed ? "#ef4444" : "var(--muted)"};flex-shrink:0;">
                          ${l.kind === "video" ? icons.video : icons.phone}
                        </span>
                        <div style="flex:1;min-width:0;">
                          <div style="font-size:15px;font-weight:600;${missed ? "color:#ef4444;" : ""}">${esc(label)}</div>
                          <div class="txt-muted" style="font-size:12.5px;margin-top:2px;">${esc(l.time || "")}${l.duration && l.duration !== "Missed" && l.duration !== "00:00" ? ` · ${esc(l.duration)}` : ""}</div>
                        </div>
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            `
                )
                .join("")
        }
      </div>
    </main>
  `;
}

function calcDaysBetweenIso(isoDate) {
  if (!isoDate) return null;
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - target.getTime()) / 86400000);
}

function calcNextAnnualCountdown(isoDate) {
  if (!isoDate) return null;
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), parts[1] - 1, parts[2]);
  if (next.getTime() < today.getTime()) {
    next = new Date(now.getFullYear() + 1, parts[1] - 1, parts[2]);
  }
  const days = Math.round((next.getTime() - today.getTime()) / 86400000);
  return days;
}

function formatUsIsoDisplay(isoDate) {
  if (!isoDate) return "";
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  try {
    return dt.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return isoDate;
  }
}

export function renderUsSectionPageHtml({
  isMobile = false,
  profile = {},
  us = {},
  activeTab = "notes",
  showForm = "",
  bioLabel = "",
  gamesStatusBadge = "",
  bottomBarHtml = "",
  icons,
  esc
}) {
  const partnerName = String(us.partnerName || "").trim();
  const togetherSince = String(us.togetherSince || "").trim();
  const daysTogether = calcDaysBetweenIso(togetherSince);
  const notes = Array.isArray(us.notes) ? us.notes : [];
  const memories = Array.isArray(us.memories) ? us.memories : [];
  const dates = Array.isArray(us.dates) ? us.dates : [];
  const pendingInv = us.pendingPartnerInvite || null;
  const acceptedNotice = us.acceptedLoveNotice || null;

  const titleLine = partnerName
    ? `${esc(profile.displayName || "You")} &amp; ${esc(partnerName)}`
    : "Private Us Space";

  let tabBodyHtml = "";
  if (activeTab === "memories") {
    tabBodyHtml = `
      <div class="us-section-toolbar">
        <div class="us-section-heading">${memories.length} ${memories.length === 1 ? "Memory" : "Memories"}</div>
        <label for="us-photo-pick" class="us-action-pill">
          <span>+ Add Photo</span>
          <input id="us-photo-pick" type="file" accept="image/*" multiple hidden />
        </label>
      </div>
      ${
        memories.length === 0
          ? `<div class="us-empty-box">
               <div class="us-empty-heart">${icons.heartRed}</div>
               <div style="font-size:15px;font-weight:600;">No photo memories yet</div>
               <div class="txt-muted" style="font-size:12.5px;max-width:260px;">Save special moments here. They stay inside your encrypted vault and sync across your devices.</div>
             </div>`
          : `<div class="us-photo-grid">
               ${memories
                 .map(
                   (m) => `
                 <div class="us-photo-tile">
                   <img src="${esc(m.src)}" alt="${esc(m.caption || "Memory")}" data-act="view-photo" data-src="${esc(m.src)}" />
                   <button type="button" data-act="us-del-memory" data-id="${esc(m.id)}" class="us-tile-del" title="Remove photo" aria-label="Remove photo">${icons.close}</button>
                   ${m.caption ? `<div class="us-photo-cap">${esc(m.caption)}</div>` : ""}
                 </div>
               `
                 )
                 .join("")}
             </div>`
      }
    `;
  } else if (activeTab === "dates") {
    tabBodyHtml = `
      <div class="us-section-toolbar">
        <div class="us-section-heading">${dates.length} Special ${dates.length === 1 ? "Date" : "Dates"}</div>
        <button type="button" data-act="us-toggle-form" data-form="date" class="us-action-pill">
          <span>${showForm === "date" ? "Close" : "+ Add Date"}</span>
        </button>
      </div>
      ${
        showForm === "date"
          ? `<form id="us-add-date-form" class="m-card-group us-inline-form">
               <input id="us-date-title-in" type="text" placeholder="Anniversary, first trip, birthday..." maxlength="80" required class="us-input" />
               <input id="us-date-val-in" type="date" required class="us-input" />
               <div style="display:flex;gap:8px;justify-content:flex-end;">
                 <button type="button" data-act="us-toggle-form" data-form="" class="liquid-capsule" style="padding:8px 14px;border-radius:9999px;font-size:12.5px;font-weight:600;">Cancel</button>
                 <button type="submit" class="us-save-btn">Save Date</button>
               </div>
             </form>`
          : ""
      }
      ${
        dates.length === 0
          ? `<div class="us-empty-box">
               <div class="us-empty-heart">${icons.heartRed}</div>
               <div style="font-size:15px;font-weight:600;">No special dates yet</div>
               <div class="txt-muted" style="font-size:12.5px;max-width:260px;">Track anniversaries, first dates, or upcoming milestones with automatic countdowns.</div>
             </div>`
          : `<div class="m-card-group">
               ${dates
                 .map((d) => {
                   const rem = calcNextAnnualCountdown(d.date);
                   const countdownLabel =
                     rem === null
                       ? ""
                       : rem === 0
                         ? "Today!"
                         : rem === 1
                           ? "Tomorrow"
                           : `In ${rem} days`;
                   return `
                     <div class="m-card-row us-date-row" style="cursor:default;">
                       <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
                         <span class="us-date-heart">${icons.heartRed}</span>
                         <div style="min-width:0;flex:1;">
                           <div style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(d.title)}</div>
                           <div class="txt-muted" style="font-size:12.5px;margin-top:2px;">${esc(formatUsIsoDisplay(d.date))}</div>
                         </div>
                       </div>
                       <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                         ${countdownLabel ? `<span class="us-countdown-pill">${esc(countdownLabel)}</span>` : ""}
                         <button type="button" data-act="us-del-date" data-id="${esc(d.id)}" class="us-mini-del" title="Delete date" aria-label="Delete date">${icons.trash}</button>
                       </div>
                     </div>
                   `;
                 })
                 .join("")}
             </div>`
      }
    `;
  } else {
    tabBodyHtml = `
      <div class="us-section-toolbar">
        <div class="us-section-heading">${notes.length} Private ${notes.length === 1 ? "Note" : "Notes"}</div>
        <button type="button" data-act="us-toggle-form" data-form="note" class="us-action-pill">
          <span>${showForm === "note" ? "Close" : "+ New Note"}</span>
        </button>
      </div>
      ${
        showForm === "note"
          ? `<form id="us-add-note-form" class="m-card-group us-inline-form">
               <textarea id="us-note-text-in" rows="3" placeholder="Write something sweet, a promise, or a private thought..." maxlength="1500" required class="us-textarea"></textarea>
               <div style="display:flex;gap:8px;justify-content:flex-end;">
                 <button type="button" data-act="us-toggle-form" data-form="" class="liquid-capsule" style="padding:8px 14px;border-radius:9999px;font-size:12.5px;font-weight:600;">Cancel</button>
                 <button type="submit" class="us-save-btn">Save Note</button>
               </div>
             </form>`
          : ""
      }
      ${
        notes.length === 0
          ? `<div class="us-empty-box">
               <div class="us-empty-heart">${icons.heartRed}</div>
               <div style="font-size:15px;font-weight:600;">No private notes yet</div>
               <div class="txt-muted" style="font-size:12.5px;max-width:260px;">Keep love notes, inside jokes, or reminders locked behind ${esc(bioLabel || "your password")}.</div>
             </div>`
          : `<div class="us-notes-stack">
               ${notes
                 .map(
                   (n) => `
                 <div class="us-note-card">
                   <div class="us-note-text">${esc(n.text)}</div>
                   <div class="us-note-foot">
                     <span class="txt-muted" style="font-size:11.5px;">${esc(n.timeLabel || "")}</span>
                     <button type="button" data-act="us-del-note" data-id="${esc(n.id)}" class="us-mini-del" title="Delete note" aria-label="Delete note">${icons.trash}</button>
                   </div>
                 </div>
               `
                 )
                 .join("")}
             </div>`
      }
    `;
  }

  return `
    <main class="main-pane us-main-pane">
      ${isMobile ? "" : '<div class="desktop-drag-bar"></div>'}
      <div class="m-subpage-header us-header-bar">
        <div class="us-header-title-pill liquid-capsule">
          <span style="display:inline-flex;align-items:center;">${icons.heartRed}</span>
          <span style="font-weight:700;font-size:16px;">Us</span>
        </div>
        <div class="us-header-actions">
          <button type="button" data-act="us-lock-now" class="m-glass-circle us-hdr-btn" title="Lock Us" aria-label="Lock Us">${icons.lock}</button>
          <button type="button" data-act="us-open-settings" class="m-glass-circle us-hdr-btn" title="Us Settings &amp; Security" aria-label="Us Settings">${icons.settings || icons.bio}</button>
        </div>
      </div>

      <div class="scroll-area us-scroll-body">
        ${
          pendingInv
            ? `
          <div class="us-love-card" role="region" aria-label="Us Love Invite">
            <div class="us-love-card-heart">${icons.heartRed}</div>
            <div style="font-size:17px;font-weight:700;">${esc(pendingInv.fromName || "Your partner")} invited you to Us ❤️</div>
            ${pendingInv.fromUsername ? `<div class="txt-muted" style="font-size:12px;">${esc(pendingInv.fromUsername)}</div>` : ""}
            <blockquote class="us-love-quote">“${esc(pendingInv.quote || "In every lifetime, I would still find my way back to you.")}”</blockquote>
            <div style="display:flex;gap:10px;width:100%;margin-top:8px;">
              <button type="button" data-act="us-decline-partner-invite" class="liquid-capsule" style="flex:1;padding:10px 14px;border-radius:9999px;font-size:13px;font-weight:600;">Not Now</button>
              <button type="button" data-act="us-accept-partner-invite" class="us-save-btn" style="flex:1;padding:10px 14px;font-size:13px;">Accept ❤️ </button>
            </div>
          </div>
        `
            : ""
        }
        ${
          acceptedNotice
            ? `
          <div class="us-love-card" role="region" aria-label="Love Invite Accepted">
            <div class="us-love-card-heart">${icons.heartRed}</div>
            <div style="font-size:17px;font-weight:700;">${esc(acceptedNotice.fromName || "Your partner")} accepted your love invite! ❤️</div>
            <blockquote class="us-love-quote">“${esc(acceptedNotice.quote || "Two hearts, one quiet place just for us.")}”</blockquote>
            <button type="button" data-act="us-dismiss-accepted-love" class="us-save-btn" style="margin-top:8px;">Continue Together ❤️</button>
          </div>
        `
            : ""
        }
        <div class="us-hero-card">
          <div class="us-hero-badge">${icons.heartRed}</div>
          <div class="us-hero-title">${titleLine}</div>
          <div class="us-hero-meta">
            ${
              daysTogether !== null && daysTogether >= 0
                ? `<span class="us-stat-chip">${daysTogether} ${daysTogether === 1 ? "day" : "days"} together</span>`
                : `<span class="us-stat-chip">Encrypted Space</span>`
            }
            <button type="button" data-act="us-open-settings" class="us-stat-chip us-stat-chip-btn">
              ${partnerName ? "Edit Partner" : "+ Set Partner"}
            </button>
          </div>
          <div class="txt-muted" style="font-size:11.5px;display:inline-flex;align-items:center;gap:5px;margin-top:8px;">
            <span style="display:inline-flex;transform:scale(0.8);">${icons.lock}</span>
            <span>Protected by ${esc(bioLabel ? `${bioLabel} & Password` : "Custom Password")}</span>
          </div>
        </div>

        <button type="button" data-act="us-open-games" class="us-games-entry-card">
          <div style="display:flex;align-items:center;gap:14px;min-width:0;text-align:left;">
            <span class="us-games-entry-ico">${icons.heartRed}</span>
            <div style="min-width:0;">
              <div style="font-size:16px;font-weight:700;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>Couple Games</span>
                ${gamesStatusBadge ? `<span class="us-countdown-pill">${esc(gamesStatusBadge)}</span>` : ""}
              </div>
              <div class="txt-muted" style="font-size:12.5px;margin-top:2px;">Romantic ❤️ · Fun 🎮 · Flirty 😏 — Live for two</div>
            </div>
          </div>
          <span class="txt-muted" style="flex-shrink:0;">${icons.chevron}</span>
        </button>

        <div class="us-seg-tabs" role="tablist">
          <button type="button" data-act="us-set-tab" data-tab="notes" class="us-seg-btn ${activeTab === "notes" ? "active" : ""}">Notes</button>
          <button type="button" data-act="us-set-tab" data-tab="memories" class="us-seg-btn ${activeTab === "memories" ? "active" : ""}">Memories</button>
          <button type="button" data-act="us-set-tab" data-tab="dates" class="us-seg-btn ${activeTab === "dates" ? "active" : ""}">Dates</button>
        </div>

        ${tabBodyHtml}
      </div>

      ${isMobile ? bottomBarHtml : ""}
    </main>
  `;
}

export function renderUsSettingsSheetHtml({
  us = {},
  contacts = [],
  bioLabel = "",
  bioSupported = false,
  icons,
  esc
}) {
  const partnerName = String(us.partnerName || "");
  const togetherSince = String(us.togetherSince || "");
  const bioOn = us.bioEnabled !== false;
  const linkedCid = us.partnerContactId || "";
  const sentToCid = us.sentPartnerInviteContactId || "";

  return `
    <div class="m-sheet-backdrop" data-act="close-us-settings">
      <div class="m-bottom-sheet m-chat-row-bounce" role="dialog" aria-modal="true" aria-label="Us Settings & Security">
        <div class="m-bottom-sheet-head">
          <span style="width:36px;"></span>
          <span style="font-size:16px;font-weight:700;display:inline-flex;align-items:center;gap:7px;">${icons.heartRed}<span>Us Partner &amp; Security</span></span>
          <button type="button" data-act="close-us-settings" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
        </div>

        <div class="m-card-group" style="padding:12px 14px;margin-bottom:10px;">
          <div style="font-size:12.5px;font-weight:700;color:var(--muted);margin-bottom:8px;">Invite Connected Contact as Us Partner</div>
          ${
            contacts.length === 0
              ? `<div class="txt-muted" style="font-size:12.5px;">No connected contacts yet. Add someone via 1-Time Invite first.</div>`
              : `<div style="display:flex;flex-direction:column;gap:8px;max-height:170px;overflow-y:auto;">
                   ${contacts
                     .map((c) => {
                       const isConnected = linkedCid === c.id;
                       const isSent = sentToCid === c.id;
                       return `
                         <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 4px;">
                           <div style="min-width:0;flex:1;">
                             <div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</div>
                             <div class="txt-muted" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.username || "")}</div>
                           </div>
                           ${
                             isConnected
                               ? `<span class="us-countdown-pill">Connected ❤️</span>`
                               : `<button type="button" data-act="us-send-partner-invite" data-id="${esc(c.id)}" class="us-save-btn" style="padding:6px 14px;font-size:12px;">${isSent ? "Re-invite" : "Invite ❤️"}</button>`
                           }
                         </div>
                       `;
                     })
                     .join("")}
                 </div>`
          }
        </div>

        <form id="us-partner-form" class="m-card-group us-inline-form" style="margin-bottom:12px;">
          <label style="font-size:12px;font-weight:600;color:var(--muted);">Partner Display Name</label>
          <input id="us-partner-name-in" type="text" value="${esc(partnerName)}" placeholder="Username or nickname" maxlength="50" class="us-input" />
          <label style="font-size:12px;font-weight:600;color:var(--muted);">Together Since (Optional)</label>
          <input id="us-together-since-in" type="date" value="${esc(togetherSince)}" class="us-input" />
          <button type="submit" class="us-save-btn" style="width:100%;margin-top:4px;">Save Details</button>
        </form>

        <div class="m-card-group">
          <button type="button" data-act="us-change-pass" class="m-card-row">
            <span style="display:inline-flex;align-items:center;gap:12px;">
              ${icons.lock}
              <span>Change Us Password</span>
            </span>
            <span class="txt-muted" style="font-size:12.5px;">Update</span>
          </button>
          ${
            bioSupported && bioLabel
              ? `<button type="button" data-act="us-toggle-bio" class="m-card-row">
                   <span style="display:inline-flex;align-items:center;gap:12px;">
                     ${icons.bio}
                     <span>Unlock with ${esc(bioLabel)}</span>
                   </span>
                   <span style="font-size:12.5px;font-weight:600;color:${bioOn ? "var(--accent)" : "var(--muted)"};">${bioOn ? "On" : "Off"}</span>
                 </button>`
              : ""
          }
          <button type="button" data-act="us-lock-now" class="m-card-row m-row-danger">
            <span style="display:inline-flex;align-items:center;gap:12px;">
              ${icons.lock}
              <span>Lock Us Now</span>
            </span>
            <span style="font-size:12.5px;">Lock</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function resolveLightboxItemUrl(item, playUrlOverride = "") {
  if (!item) return "";
  return playUrlOverride || item.playSrc || item.src || item.poster || "";
}

export function renderLightboxSlideInnerHtml(item, isCurr, icons, esc, playUrlOverride = "") {
  if (!item) return "";
  const url = resolveLightboxItemUrl(item, isCurr ? playUrlOverride : "");
  const poster = item.poster || item.thumb || "";
  if (item.isVideo) {
    if (isCurr) {
      return `
        <div class="wa-lb-media-wrap">
          <video id="view-once-video-el" src="${esc(url)}" poster="${esc(poster)}" preload="auto" ${item.asGif ? "autoplay loop muted" : ""} playsinline webkit-playsinline class="wa-lb-media"></video>
          ${!item.asGif ? `<button type="button" id="wa-lb-center-play" class="wa-lb-center-play" aria-label="Play video">${icons.play}</button>` : ""}
        </div>
      `;
    }
    const thumbSrc = poster || url;
    return `
      <div class="wa-lb-media-wrap">
        ${thumbSrc ? `<img src="${esc(thumbSrc)}" alt="Video" class="wa-lb-media" draggable="false" />` : `<div class="wa-lb-placeholder"></div>`}
        <span class="wa-lb-center-play passive" aria-hidden="true">${icons.play}</span>
      </div>
    `;
  }
  return `
    <div class="wa-lb-media-wrap">
      ${url ? `<img src="${esc(url)}" alt="Photo" class="wa-lb-media" draggable="false" />` : `<div class="wa-lb-placeholder"></div>`}
    </div>
  `;
}

export function renderLightboxVideoControlsHtml(item, icons) {
  if (!item || !item.isVideo || item.asGif) return "";
  return `
    <div class="video-fs-controls" style="margin-bottom:4px;">
      <button type="button" id="vid-fs-play-btn" class="vid-fs-icon-btn" aria-label="Play or Pause">${icons.play}</button>
      <span id="vid-fs-cur" class="vid-fs-time">0:00</span>
      <input id="vid-fs-seek" class="vid-fs-seek" type="range" min="0" max="1000" value="0" aria-label="Seek video" />
      <span id="vid-fs-dur" class="vid-fs-time">0:00</span>
      <button type="button" id="vid-fs-mute-btn" class="vid-fs-icon-btn" aria-label="Mute or Unmute">${icons.volOn}</button>
    </div>
  `;
}

export function renderLightboxActionsHtml(lightbox, cur, activeSrc, icons, esc) {
  const isVideo = Boolean(cur?.isVideo);
  return `
    <a href="${esc(activeSrc)}" download="${isVideo ? "hussh-video.mp4" : "hussh-photo.jpg"}" class="m-glass-circle wa-lb-act-btn" title="Save">${icons.shareSquare || icons.download}</a>
    ${
      lightbox.isChatMedia && cur?.id
        ? `
      <div class="m-glass-pill wa-lb-mid-pill">
        <button type="button" data-act="lightbox-forward" data-id="${esc(cur.id)}" class="wa-lb-pill-btn" title="Forward">${icons.forward}</button>
        ${isVideo && !cur.asGif ? `<button type="button" id="wa-lb-bottom-play" class="wa-lb-pill-btn" title="Play or Pause">${icons.play}</button>` : ""}
        <button type="button" data-act="lightbox-star" data-id="${esc(cur.id)}" class="wa-lb-pill-btn" style="color:${cur.starred ? "#facc15" : "inherit"};" title="${cur.starred ? "Unstar" : "Star"}">${cur.starred ? icons.starFill : icons.star}</button>
      </div>
      <button type="button" data-act="lightbox-delete" data-id="${esc(cur.id)}" class="m-glass-circle wa-lb-act-btn" style="color:#f87171;" title="Delete">${icons.trash}</button>
    `
        : `<span></span><span></span>`
    }
  `;
}

export function renderUnifiedMediaLightboxHtml({
  lightbox,
  playUrl = "",
  icons,
  esc
}) {
  if (!lightbox || !Array.isArray(lightbox.items) || lightbox.items.length === 0) return "";
  const idx = Math.max(0, Math.min(lightbox.index || 0, lightbox.items.length - 1));
  const cur = lightbox.items[idx];
  const senderLabel = cur.sender || "You";
  const tsLabel = cur.tsLabel || cur.time || "";
  const isVideo = Boolean(cur.isVideo);
  const activeSrc = playUrl || cur.playSrc || cur.src || cur.poster || "";
  const hiddenClass = lightbox.chromeHidden ? "chrome-hidden" : "";

  return `
    <div class="photo-lightbox wa-lightbox ${hiddenClass}" role="dialog" aria-modal="true" aria-label="Media Viewer">
      <div class="wa-lb-bg" id="wa-lb-bg"></div>
      <div class="wa-lb-stage" id="media-lightbox-stage">
        <div class="wa-lb-track" id="wa-lb-track" style="transform:translate3d(${-idx * 100}%, 0, 0);">
          ${lightbox.items
            .map((it, i) => {
              const inWindow = Math.abs(i - idx) <= 2;
              return `
                <div class="wa-lb-slide" data-idx="${i}" data-id="${esc(it.id)}">
                  ${inWindow ? renderLightboxSlideInnerHtml(it, i === idx, icons, esc, i === idx ? activeSrc : "") : '<div class="wa-lb-media-wrap"></div>'}
                </div>
              `;
            })
            .join("")}
        </div>
        <button type="button" id="wa-lb-arrow-left" data-act="lightbox-prev" class="wa-lb-arrow left" style="${lightbox.items.length > 1 && idx > 0 ? "" : "display:none;"}" aria-label="Previous media">${icons.back}</button>
        <button type="button" id="wa-lb-arrow-right" data-act="lightbox-next" class="wa-lb-arrow right" style="${lightbox.items.length > 1 && idx < lightbox.items.length - 1 ? "" : "display:none;"}" aria-label="Next media">${icons.chevron}</button>
      </div>

      <div class="wa-lb-topbar">
        <button type="button" data-act="close-media-lightbox" class="m-glass-circle wa-lb-btn" aria-label="Close">${icons.back}</button>
        <div class="wa-lb-meta">
          <div class="wa-lb-sender" id="wa-lb-sender">${esc(senderLabel)}</div>
          <div class="wa-lb-date" id="wa-lb-date">${esc(tsLabel)}</div>
        </div>
        ${
          lightbox.isChatMedia
            ? `<button type="button" data-act="toggle-lightbox-menu" class="m-glass-circle wa-lb-btn" aria-label="Media options">${icons.dots}</button>`
            : `<a id="wa-lb-save-top" href="${esc(activeSrc)}" download="${isVideo ? "hussh-video.mp4" : "hussh-photo.jpg"}" class="m-glass-circle wa-lb-btn" title="Save">${icons.download}</a>`
        }
      </div>

      ${
        lightbox.menuOpen && lightbox.isChatMedia && !lightbox.chromeHidden
          ? `
        <div class="wa-lb-menu" id="wa-lb-menu-slot" role="menu">
          <button type="button" data-act="lightbox-all-media" class="wa-lb-menu-row">
            ${icons.image}
            <span>All media</span>
          </button>
          <button type="button" data-act="lightbox-go-to-msg" data-id="${esc(cur.id)}" class="wa-lb-menu-row">
            ${icons.chatsOutline}
            <span>Go to message</span>
          </button>
        </div>
      `
          : ""
      }

      <div class="wa-lb-bottom">
        <div id="wa-lb-video-slot">${renderLightboxVideoControlsHtml(cur, icons)}</div>
        ${
          lightbox.items.length > 1
            ? `
          <div class="wa-lb-strip" id="wa-lb-strip">
            ${lightbox.items
              .map(
                (it, i) => `
              <button type="button" data-act="lightbox-jump-idx" data-idx="${i}" class="wa-lb-thumb ${i === idx ? "active" : ""}" aria-label="Media ${i + 1}">
                ${it.thumb ? `<img src="${esc(it.thumb)}" alt="" />` : `<span class="txt-muted" style="font-size:10px;">${it.isVideo ? "VID" : "IMG"}</span>`}
              </button>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }
        <div class="wa-lb-actions" id="wa-lb-actions-slot">
          ${renderLightboxActionsHtml(lightbox, cur, activeSrc, icons, esc)}
        </div>
      </div>
    </div>
  `;
}

export function renderMediaTileActionOverlayHtml({
  msg,
  src = "",
  isVideo = false,
  icons,
  esc
}) {
  if (!msg) return "";
  return `
    <div class="m-sheet-backdrop m-media-ctx-backdrop" data-act="close-media-tile-menu" role="dialog" aria-modal="true" aria-label="Media options">
      <div class="m-media-ctx-wrap">
        <div class="m-media-ctx-preview">
          ${
            src
              ? `<img src="${esc(src)}" alt="Preview" />`
              : `<div class="wa-lb-placeholder"></div>`
          }
          ${isVideo ? `<span class="m-media-ctx-vid-badge">${icons.play}</span>` : ""}
        </div>
        <div class="m-media-ctx-menu" role="menu">
          <button type="button" data-act="media-tile-go-to-msg" data-id="${esc(msg.id)}" class="m-media-ctx-row" role="menuitem">
            <span class="m-media-ctx-ico">${icons.chatsOutline}</span>
            <span>Go to message</span>
          </button>
          <button type="button" data-act="media-tile-share" data-id="${esc(msg.id)}" class="m-media-ctx-row" role="menuitem">
            <span class="m-media-ctx-ico">${icons.shareSquare || icons.download}</span>
            <span>Share</span>
          </button>
          <button type="button" data-act="media-tile-star" data-id="${esc(msg.id)}" class="m-media-ctx-row" role="menuitem">
            <span class="m-media-ctx-ico" style="color:${msg.starred ? "#facc15" : "inherit"};">${msg.starred ? icons.starFill : icons.star}</span>
            <span>${msg.starred ? "Unstar" : "Star"}</span>
          </button>
          <button type="button" data-act="media-tile-delete" data-id="${esc(msg.id)}" class="m-media-ctx-row danger" role="menuitem">
            <span class="m-media-ctx-ico">${icons.trash}</span>
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  `;
}
