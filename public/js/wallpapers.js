/**
 * Veil Adaptive Chat Wallpapers
 * Default "veil-privacy" reproduces the gradient privacy doodle in Dark Mode
 * and automatically adapts to a crisp frost-pastel counterpart in Light Mode.
 * All 16 built-in presets plus custom gallery images adapt automatically
 * whenever the app theme changes between Dark, Light, or System.
 */

function svgDataUri(svgMarkup) {
  const clean = svgMarkup.replace(/\s+/g, " ").trim();
  const bytes = new TextEncoder().encode(clean);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}

// Tileable 360x360 privacy doodle matching Veil's signature security pattern:
// speech bubbles, padlocks, keys, fingerprints, envelopes, shields, ! alerts,
// smartphones, wifi arcs, audio waveforms, confetti dots, and micro squiggles.
const PRIVACY_DOODLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360">
  <g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <!-- Chat bubble (top-left) -->
    <g transform="translate(26 24) rotate(-12)">
      <path d="M12 2C5.9 2 1 6.1 1 11.2c0 2.7 1.3 5.1 3.4 6.8L3 22l4.7-1.6c1.3.4 2.8.6 4.3.6 6.1 0 11-4.1 11-9.2S18.1 2 12 2z"/>
    </g>
    <!-- Wifi waves (top-left-mid) -->
    <g transform="translate(88 20) rotate(24)">
      <path d="M2 8a14 14 0 0 1 20 0"/><path d="M5.5 12a9 9 0 0 1 13 0"/><path d="M9 16a4.5 4.5 0 0 1 6 0"/>
      <circle cx="12" cy="19.5" r="1.4" fill="#fff"/>
    </g>
    <!-- Padlock (top-mid) -->
    <g transform="translate(154 18) rotate(-8)">
      <rect x="4" y="10" width="16" height="12" rx="3"/>
      <path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3"/>
    </g>
    <!-- Key (upper-mid) -->
    <g transform="translate(182 54) rotate(28)">
      <circle cx="7" cy="12" r="5"/><circle cx="7" cy="12" r="1.6"/>
      <path d="M12 12h11v3.5m-4-3.5v2.8"/>
    </g>
    <!-- Envelope (top-right) -->
    <g transform="translate(248 20) rotate(14)">
      <rect x="2" y="5" width="22" height="15" rx="2.5"/>
      <path d="M3 6.5l10 7 10-7"/>
    </g>
    <!-- Padlock (far-top-right) -->
    <g transform="translate(324 18) rotate(16)">
      <rect x="4" y="10" width="15" height="11" rx="2.8"/>
      <path d="M7 10V7a4.2 4.2 0 0 1 8.4 0v3"/>
    </g>
    <!-- Fingerprint (upper-left) -->
    <g transform="translate(54 66) rotate(-24)">
      <path d="M5 17c-1.5-3.2-1.2-7.5 1.3-10.3 2.8-3 7.8-3 10.6 0 2.5 2.7 2.8 6.8 1.2 10"/>
      <path d="M8 18c-1.1-2.5-.9-5.8.9-7.8 1.9-2.1 5.3-2.1 7.2 0 1.7 1.9 1.9 5 .8 7.4"/>
      <path d="M11 18c-.6-1.7-.4-3.8.6-5 1-1.2 2.9-1.2 3.9 0 .9 1.1 1 3 .4 4.6"/>
      <path d="M13 15.5c0 1.4-.2 2.5-.6 3.5"/>
    </g>
    <!-- Smartphone (upper-left) -->
    <g transform="translate(96 86) rotate(-4)">
      <rect x="5" y="2" width="13" height="22" rx="2.5"/>
      <line x1="9.5" y1="5" x2="13.5" y2="5"/>
    </g>
    <!-- Alert ! (upper-right) -->
    <g transform="translate(236 74) rotate(-18)">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="7" x2="12" y2="13"/>
      <circle cx="12" cy="16.5" r="1" fill="#fff"/>
    </g>
    <!-- Shield (right-upper) -->
    <g transform="translate(302 58) rotate(22)">
      <path d="M12 2l9 3.6v6.2c0 5.4-3.8 9.8-9 11.4-5.2-1.6-9-6-9-11.4V5.6L12 2z"/>
    </g>
    <!-- Padlock (left-edge) -->
    <g transform="translate(20 100) rotate(-16)">
      <rect x="4" y="10" width="15" height="11" rx="2.8"/>
      <path d="M7.5 10V7a4 4 0 0 1 8 0v3"/>
    </g>
    <!-- Voice waveform (center-upper) -->
    <g transform="translate(152 108) rotate(8)">
      <line x1="4" y1="9" x2="4" y2="15"/><line x1="8" y1="6" x2="8" y2="18"/>
      <line x1="12" y1="3" x2="12" y2="21"/><line x1="16" y1="6" x2="16" y2="18"/>
      <line x1="20" y1="9" x2="20" y2="15"/>
    </g>
    <!-- Chat bubble (mid) -->
    <g transform="translate(188 128) rotate(-14)">
      <path d="M12 2C5.9 2 1 6.1 1 11.2c0 2.7 1.3 5.1 3.4 6.8L3 22l4.7-1.6c1.3.4 2.8.6 4.3.6 6.1 0 11-4.1 11-9.2S18.1 2 12 2z"/>
    </g>
    <!-- Shield (mid-left) -->
    <g transform="translate(26 154) rotate(-20)">
      <path d="M12 2l9 3.6v6.2c0 5.4-3.8 9.8-9 11.4-5.2-1.6-9-6-9-11.4V5.6L12 2z"/>
    </g>
    <!-- Alert ! (mid-left) -->
    <g transform="translate(110 146) rotate(12)">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="7" x2="12" y2="13"/>
      <circle cx="12" cy="16.5" r="1" fill="#fff"/>
    </g>
    <!-- Wifi waves (right) -->
    <g transform="translate(226 146) rotate(36)">
      <path d="M2 8a14 14 0 0 1 20 0"/><path d="M5.5 12a9 9 0 0 1 13 0"/><path d="M9 16a4.5 4.5 0 0 1 6 0"/>
      <circle cx="12" cy="19.5" r="1.4" fill="#fff"/>
    </g>
    <!-- Fingerprint (right-mid) -->
    <g transform="translate(274 162) rotate(18)">
      <path d="M5 17c-1.5-3.2-1.2-7.5 1.3-10.3 2.8-3 7.8-3 10.6 0 2.5 2.7 2.8 6.8 1.2 10"/>
      <path d="M8 18c-1.1-2.5-.9-5.8.9-7.8 1.9-2.1 5.3-2.1 7.2 0 1.7 1.9 1.9 5 .8 7.4"/>
      <path d="M11 18c-.6-1.7-.4-3.8.6-5 1-1.2 2.9-1.2 3.9 0 .9 1.1 1 3 .4 4.6"/>
    </g>
    <!-- Chat bubble (far-right) -->
    <g transform="translate(322 140) rotate(-18)">
      <path d="M12 2C5.9 2 1 6.1 1 11.2c0 2.7 1.3 5.1 3.4 6.8L3 22l4.7-1.6c1.3.4 2.8.6 4.3.6 6.1 0 11-4.1 11-9.2S18.1 2 12 2z"/>
    </g>
    <!-- Key (lower-left) -->
    <g transform="translate(34 224) rotate(-12)">
      <circle cx="7" cy="12" r="5"/><circle cx="7" cy="12" r="1.6"/>
      <path d="M12 12h11v3.5m-4-3.5v2.8"/>
    </g>
    <!-- Shield (center) -->
    <g transform="translate(172 198) rotate(-26)">
      <path d="M12 2l9 3.6v6.2c0 5.4-3.8 9.8-9 11.4-5.2-1.6-9-6-9-11.4V5.6L12 2z"/>
    </g>
    <!-- Padlock (right) -->
    <g transform="translate(274 224) rotate(12)">
      <rect x="4" y="10" width="15" height="11" rx="2.8"/>
      <path d="M7.5 10V7a4 4 0 0 1 8 0v3"/>
    </g>
    <!-- Smartphone (mid-lower) -->
    <g transform="translate(148 258) rotate(-28)">
      <rect x="5" y="2" width="13" height="22" rx="2.5"/>
      <line x1="9.5" y1="5" x2="13.5" y2="5"/>
    </g>
    <!-- Envelope (lower-mid) -->
    <g transform="translate(176 280) rotate(-18)">
      <rect x="2" y="5" width="22" height="15" rx="2.5"/>
      <path d="M3 6.5l10 7 10-7"/>
    </g>
    <!-- Key (lower-right) -->
    <g transform="translate(248 264) rotate(22)">
      <circle cx="7" cy="12" r="5"/><circle cx="7" cy="12" r="1.6"/>
      <path d="M12 12h11v3.5m-4-3.5v2.8"/>
    </g>
    <!-- Voice waveform (lower-left) -->
    <g transform="translate(102 222) rotate(32)">
      <line x1="4" y1="9" x2="4" y2="15"/><line x1="8" y1="6" x2="8" y2="18"/>
      <line x1="12" y1="3" x2="12" y2="21"/><line x1="16" y1="6" x2="16" y2="18"/>
      <line x1="20" y1="9" x2="20" y2="15"/>
    </g>
    <!-- Alert ! (bottom-left) -->
    <g transform="translate(36 286) rotate(-14)">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="7" x2="12" y2="13"/>
      <circle cx="12" cy="16.5" r="1" fill="#fff"/>
    </g>
    <!-- Fingerprint (bottom-center) -->
    <g transform="translate(114 300) rotate(14)">
      <path d="M5 17c-1.5-3.2-1.2-7.5 1.3-10.3 2.8-3 7.8-3 10.6 0 2.5 2.7 2.8 6.8 1.2 10"/>
      <path d="M8 18c-1.1-2.5-.9-5.8.9-7.8 1.9-2.1 5.3-2.1 7.2 0 1.7 1.9 1.9 5 .8 7.4"/>
      <path d="M11 18c-.6-1.7-.4-3.8.6-5 1-1.2 2.9-1.2 3.9 0 .9 1.1 1 3 .4 4.6"/>
    </g>
    <!-- Chat bubble (bottom-right-mid) -->
    <g transform="translate(226 308) rotate(-24)">
      <path d="M12 2C5.9 2 1 6.1 1 11.2c0 2.7 1.3 5.1 3.4 6.8L3 22l4.7-1.6c1.3.4 2.8.6 4.3.6 6.1 0 11-4.1 11-9.2S18.1 2 12 2z"/>
    </g>
    <!-- Shield (bottom-right) -->
    <g transform="translate(310 290) rotate(-14)">
      <path d="M12 2l9 3.6v6.2c0 5.4-3.8 9.8-9 11.4-5.2-1.6-9-6-9-11.4V5.6L12 2z"/>
    </g>
    <!-- Wifi waves (bottom-mid) -->
    <g transform="translate(158 326) rotate(-22)">
      <path d="M2 8a14 14 0 0 1 20 0"/><path d="M5.5 12a9 9 0 0 1 13 0"/><path d="M9 16a4.5 4.5 0 0 1 6 0"/>
      <circle cx="12" cy="19.5" r="1.4" fill="#fff"/>
    </g>
    <!-- Envelope (bottom-left-mid) -->
    <g transform="translate(70 330) rotate(-10)">
      <rect x="2" y="5" width="21" height="14" rx="2.5"/>
      <path d="M3 6.5l9.5 6.5L22 6.5"/>
    </g>
    <!-- Smartphone (bottom-right) -->
    <g transform="translate(278 326) rotate(12)">
      <rect x="5" y="2" width="13" height="22" rx="2.5"/>
      <line x1="9.5" y1="5" x2="13.5" y2="5"/>
    </g>
    <!-- Micro zig-zag squiggles -->
    <g stroke-width="1.4" opacity="0.65">
      <path d="M132 50l4-4 2 4 4-4"/>
      <path d="M226 106l4-3 2 4 4-3"/>
      <path d="M62 204l4-4 2 4 4-4"/>
      <path d="M210 232l4-3 2 4 4-3"/>
      <path d="M326 238l3-4 3 4 3-4"/>
      <path d="M90 278l4-3 2 4 4-3"/>
      <path d="M204 334l4-3 2 4 4-3"/>
    </g>
  </g>
  <!-- Scattered pastel confetti dots -->
  <g fill="#fff">
    <circle cx="16" cy="54" r="3"/><circle cx="70" cy="48" r="2.5"/><circle cx="136" cy="16" r="2.8"/>
    <circle cx="212" cy="30" r="3.2"/><circle cx="294" cy="44" r="2.6"/><circle cx="348" cy="68" r="2.8"/>
    <circle cx="48" cy="116" r="2.6"/><circle cx="144" cy="86" r="3.2"/><circle cx="204" cy="96" r="2.4"/>
    <circle cx="272" cy="118" r="3"/><circle cx="340" cy="110" r="2.5"/><circle cx="14" cy="186" r="2.8"/>
    <circle cx="78" cy="182" r="3"/><circle cx="146" cy="172" r="2.4"/><circle cx="256" cy="196" r="3.2"/>
    <circle cx="332" cy="194" r="2.6"/><circle cx="74" cy="252" r="2.6"/><circle cx="132" cy="236" r="2.8"/>
    <circle cx="212" cy="256" r="3"/><circle cx="308" cy="264" r="2.5"/><circle cx="18" cy="332" r="2.8"/>
    <circle cx="152" cy="306" r="2.4"/><circle cx="238" cy="296" r="2.8"/><circle cx="342" cy="336" r="3"/>
    <circle cx="52" cy="16" r="2.2"/><circle cx="288" cy="12" r="2.4"/><circle cx="182" cy="160" r="2.2"/>
  </g>
</svg>`;

const CLASSIC_DOODLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280">
  <g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M28 32c0-7 7-12 15-12s15 5 15 12-7 12-15 12c-2.5 0-4.8-.4-6.8-1.2L29 46l2.4-6.2C29.2 37.8 28 35 28 32z"/>
    <circle cx="122" cy="34" r="11"/><path d="M117 32h.01M127 32h.01M117 37c2.5 2.5 7.5 2.5 10 0"/>
    <path d="M204 22l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>
    <rect x="40" y="106" width="24" height="18" rx="4"/><circle cx="52" cy="115" r="4"/>
    <path d="M148 106a14 14 0 0 1 20 12c0 8-10 15-10 15s-10-7-10-15z"/>
    <path d="M214 114c0-7 6-12 14-12 7 0 13 4 14 11 4 1 7 4 7 8 0 5-4 9-9 9h-22c-5 0-9-4-9-9 0-4 2-7 5-7z"/>
    <path d="M36 206l10-14 10 14zM122 198h22v16h-22zM122 204h22"/>
    <path d="M210 198l18-6v16a4 4 0 1 1-3-3.8v-9l-12 4v11a4 4 0 1 1-3-3.8z"/>
  </g>
  <g fill="#fff">
    <circle cx="88" cy="76" r="2.2"/><circle cx="178" cy="72" r="2.2"/><circle cx="256" cy="74" r="2"/>
    <circle cx="20" cy="158" r="2.2"/><circle cx="104" cy="162" r="2.2"/><circle cx="186" cy="164" r="2.4"/>
    <circle cx="84" cy="246" r="2.2"/><circle cx="172" cy="252" r="2"/><circle cx="254" cy="248" r="2.2"/>
  </g>
</svg>`;

const TOPO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
  <g fill="none" stroke="#fff" stroke-width="1.5">
    <path d="M0 44c52-24 104 28 160 8s108-34 160-8"/>
    <path d="M0 88c56-30 112 24 160 6s104-38 160-6"/>
    <path d="M0 136c48-20 118 32 168 12s102-36 152-12"/>
    <path d="M0 188c60-26 108 26 164 4s102-30 156-4"/>
    <path d="M0 242c54-22 114 28 166 10s98-36 154-10"/>
    <path d="M0 292c50-24 110 24 162 4s106-28 158-4"/>
    <ellipse cx="98" cy="108" rx="42" ry="22" transform="rotate(-12 98 108)"/>
    <ellipse cx="228" cy="218" rx="48" ry="24" transform="rotate(14 228 218)"/>
  </g>
</svg>`;

const WAVES_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round">
    <path d="M0 30q60 30 120 0t120 0"/><path d="M0 70q60 30 120 0t120 0"/>
    <path d="M0 110q60 30 120 0t120 0"/><path d="M0 150q60 30 120 0t120 0"/>
    <path d="M0 190q60 30 120 0t120 0"/><path d="M0 230q60 30 120 0t120 0"/>
  </g>
</svg>`;

const CIRCUIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
  <g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 40h46l18 18h44M170 40h70M40 96h52l14-14h48l22 22h64"/>
    <path d="M20 156h64l18 18v34M140 156h48l24-24h28M60 220h100l24-24h56"/>
    <path d="M130 20v38M210 66v44M78 96v46"/>
  </g>
  <g fill="#fff">
    <circle cx="20" cy="40" r="3"/><circle cx="128" cy="58" r="3"/><circle cx="170" cy="40" r="3"/>
    <circle cx="40" cy="96" r="3"/><circle cx="154" cy="82" r="3"/><circle cx="240" cy="104" r="3"/>
    <circle cx="102" cy="208" r="3"/><circle cx="140" cy="156" r="3"/><circle cx="60" cy="220" r="3"/>
  </g>
</svg>`;

const STARS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280">
  <g fill="#fff">
    <path d="M44 36l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
    <path d="M188 78l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z"/>
    <path d="M96 186l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
    <path d="M236 218l2.2 6.5 6.5 2.2-6.5 2.2-2.2 6.5-2.2-6.5-6.5-2.2 6.5-2.2z"/>
    <circle cx="118" cy="36" r="2.2"/><circle cx="242" cy="42" r="2.6"/><circle cx="28" cy="118" r="2.4"/>
    <circle cx="136" cy="126" r="2"/><circle cx="256" cy="142" r="2.4"/><circle cx="40" cy="236" r="2.4"/>
    <circle cx="164" cy="242" r="2.6"/><circle cx="78" cy="96" r="1.8"/><circle cx="204" cy="166" r="1.8"/>
  </g>
</svg>`;

const BOTANICAL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280">
  <g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round">
    <g transform="translate(28 28) rotate(-20)">
      <path d="M18 42C8 30 8 12 22 4c14 8 14 26 4 38z"/><line x1="22" y1="8" x2="22" y2="44"/>
    </g>
    <g transform="translate(154 24) rotate(22)">
      <path d="M18 42C8 30 8 12 22 4c14 8 14 26 4 38z"/><line x1="22" y1="8" x2="22" y2="44"/>
    </g>
    <g transform="translate(88 126) rotate(14)">
      <path d="M18 42C8 30 8 12 22 4c14 8 14 26 4 38z"/><line x1="22" y1="8" x2="22" y2="44"/>
    </g>
    <g transform="translate(212 132) rotate(-28)">
      <path d="M18 42C8 30 8 12 22 4c14 8 14 26 4 38z"/><line x1="22" y1="8" x2="22" y2="44"/>
    </g>
    <g transform="translate(36 206) rotate(26)">
      <path d="M18 42C8 30 8 12 22 4c14 8 14 26 4 38z"/><line x1="22" y1="8" x2="22" y2="44"/>
    </g>
    <g transform="translate(166 212) rotate(-14)">
      <path d="M18 42C8 30 8 12 22 4c14 8 14 26 4 38z"/><line x1="22" y1="8" x2="22" y2="44"/>
    </g>
  </g>
</svg>`;

const GEO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <g fill="none" stroke="#fff" stroke-width="1.3">
    <path d="M80 0l80 40-80 40L0 40z"/><path d="M80 80l80 40-80 40L0 120z"/>
    <path d="M0 40l80 40-80 40"/><path d="M160 40l-80 40 80 40"/>
  </g>
</svg>`;

const PATTERN_URIS = {
  privacy: svgDataUri(PRIVACY_DOODLE_SVG),
  classic: svgDataUri(CLASSIC_DOODLE_SVG),
  topo: svgDataUri(TOPO_SVG),
  waves: svgDataUri(WAVES_SVG),
  circuit: svgDataUri(CIRCUIT_SVG),
  stars: svgDataUri(STARS_SVG),
  botanical: svgDataUri(BOTANICAL_SVG),
  geo: svgDataUri(GEO_SVG)
};

export const DEFAULT_CHAT_WALLPAPER_ID = "veil-privacy";

export const WALLPAPER_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "live", label: "Live Motion" },
  { id: "cosmic", label: "Cosmic" },
  { id: "aurora", label: "Aurora & Ocean" },
  { id: "neon", label: "Neon & Synth" },
  { id: "pastel", label: "Nature & Pastel" },
  { id: "doodles", label: "Doodles & Minimal" }
];

export const WALLPAPER_PRESETS = [
  {
    id: "veil-privacy",
    name: "Hussh Privacy",
    category: "doodles",
    dark: {
      baseBg: "#030306",
      patternId: "privacy",
      patternSize: "340px 340px",
      patternBg: "linear-gradient(175deg, #86e3ff 0%, #9ab8ff 36%, #c68dff 70%, #f07ae7 100%)",
      patternOpacity: 0.44
    },
    light: {
      baseBg: "linear-gradient(165deg, #edf4fc 0%, #f3f0fb 52%, #fcedf7 100%)",
      patternId: "privacy",
      patternSize: "340px 340px",
      patternBg: "linear-gradient(175deg, #0284c7 0%, #4f46e5 38%, #9333ea 72%, #db2777 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "live-aurora-flux",
    name: "Aurora Flux",
    category: "live",
    categories: ["live", "aurora"],
    live: true,
    dark: {
      baseBg: "#040814",
      patternId: "stars",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #a7f3d0 0%, #c4b5fd 100%)",
      patternOpacity: 0.24,
      orbs: [
        "radial-gradient(circle, rgba(16,185,129,0.44) 0%, rgba(16,185,129,0) 68%)",
        "radial-gradient(circle, rgba(139,92,246,0.42) 0%, rgba(139,92,246,0) 68%)",
        "radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(56,189,248,0) 70%)"
      ]
    },
    light: {
      baseBg: "#f2f8ff",
      patternId: "stars",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #059669 0%, #7c3aed 100%)",
      patternOpacity: 0.14,
      orbs: [
        "radial-gradient(circle, rgba(52,211,153,0.34) 0%, rgba(52,211,153,0) 68%)",
        "radial-gradient(circle, rgba(167,139,250,0.34) 0%, rgba(167,139,250,0) 68%)",
        "radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(56,189,248,0) 70%)"
      ]
    }
  },
  {
    id: "live-cosmic-nebula",
    name: "Cosmic Nebula",
    category: "live",
    categories: ["live", "cosmic"],
    live: true,
    dark: {
      baseBg: "#060312",
      patternId: "stars",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(180deg, #f9a8d4 0%, #93c5fd 100%)",
      patternOpacity: 0.34,
      orbs: [
        "radial-gradient(circle, rgba(217,70,239,0.38) 0%, rgba(217,70,239,0) 68%)",
        "radial-gradient(circle, rgba(59,130,246,0.42) 0%, rgba(59,130,246,0) 68%)",
        "radial-gradient(circle, rgba(244,63,94,0.28) 0%, rgba(244,63,94,0) 70%)"
      ]
    },
    light: {
      baseBg: "#faf5ff",
      patternId: "stars",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(180deg, #db2777 0%, #4f46e5 100%)",
      patternOpacity: 0.16,
      orbs: [
        "radial-gradient(circle, rgba(232,121,249,0.28) 0%, rgba(232,121,249,0) 68%)",
        "radial-gradient(circle, rgba(96,165,250,0.32) 0%, rgba(96,165,250,0) 68%)",
        "radial-gradient(circle, rgba(251,113,133,0.24) 0%, rgba(251,113,133,0) 70%)"
      ]
    }
  },
  {
    id: "live-ocean-tide",
    name: "Liquid Ocean",
    category: "live",
    categories: ["live", "aurora"],
    live: true,
    dark: {
      baseBg: "#030c18",
      patternId: "waves",
      patternSize: "240px 240px",
      patternBg: "linear-gradient(180deg, #67e8f9 0%, #3b82f6 100%)",
      patternOpacity: 0.24,
      orbs: [
        "radial-gradient(circle, rgba(6,182,212,0.44) 0%, rgba(6,182,212,0) 68%)",
        "radial-gradient(circle, rgba(37,99,235,0.44) 0%, rgba(37,99,235,0) 68%)",
        "radial-gradient(circle, rgba(20,184,166,0.32) 0%, rgba(20,184,166,0) 70%)"
      ]
    },
    light: {
      baseBg: "#ecfeff",
      patternId: "waves",
      patternSize: "240px 240px",
      patternBg: "linear-gradient(180deg, #0891b2 0%, #2563eb 100%)",
      patternOpacity: 0.15,
      orbs: [
        "radial-gradient(circle, rgba(34,211,238,0.34) 0%, rgba(34,211,238,0) 68%)",
        "radial-gradient(circle, rgba(96,165,250,0.32) 0%, rgba(96,165,250,0) 68%)",
        "radial-gradient(circle, rgba(45,212,191,0.28) 0%, rgba(45,212,191,0) 70%)"
      ]
    }
  },
  {
    id: "live-vapor-glow",
    name: "Sunset Drift",
    category: "live",
    categories: ["live", "neon"],
    live: true,
    dark: {
      baseBg: "#120612",
      patternId: "topo",
      patternSize: "300px 300px",
      patternBg: "linear-gradient(170deg, #fde047 0%, #fb7185 55%, #e879f9 100%)",
      patternOpacity: 0.22,
      orbs: [
        "radial-gradient(circle, rgba(249,115,22,0.4) 0%, rgba(249,115,22,0) 68%)",
        "radial-gradient(circle, rgba(236,72,153,0.42) 0%, rgba(236,72,153,0) 68%)",
        "radial-gradient(circle, rgba(168,85,247,0.34) 0%, rgba(168,85,247,0) 70%)"
      ]
    },
    light: {
      baseBg: "#fff7ed",
      patternId: "topo",
      patternSize: "300px 300px",
      patternBg: "linear-gradient(170deg, #ea580c 0%, #db2777 100%)",
      patternOpacity: 0.14,
      orbs: [
        "radial-gradient(circle, rgba(251,146,60,0.34) 0%, rgba(251,146,60,0) 68%)",
        "radial-gradient(circle, rgba(244,114,182,0.32) 0%, rgba(244,114,182,0) 68%)",
        "radial-gradient(circle, rgba(192,132,252,0.28) 0%, rgba(192,132,252,0) 70%)"
      ]
    }
  },
  {
    id: "live-cyber-neon",
    name: "Neon Pulse",
    category: "live",
    categories: ["live", "neon"],
    live: true,
    dark: {
      baseBg: "#040710",
      patternId: "circuit",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(165deg, #22d3ee 0%, #a855f7 100%)",
      patternOpacity: 0.26,
      orbs: [
        "radial-gradient(circle, rgba(34,211,238,0.38) 0%, rgba(34,211,238,0) 68%)",
        "radial-gradient(circle, rgba(192,38,211,0.36) 0%, rgba(192,38,211,0) 68%)",
        "radial-gradient(circle, rgba(16,185,129,0.26) 0%, rgba(16,185,129,0) 70%)"
      ]
    },
    light: {
      baseBg: "#f4f7ff",
      patternId: "circuit",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(165deg, #0284c7 0%, #9333ea 100%)",
      patternOpacity: 0.14,
      orbs: [
        "radial-gradient(circle, rgba(56,189,248,0.3) 0%, rgba(56,189,248,0) 68%)",
        "radial-gradient(circle, rgba(192,132,252,0.3) 0%, rgba(192,132,252,0) 68%)",
        "radial-gradient(circle, rgba(52,211,153,0.22) 0%, rgba(52,211,153,0) 70%)"
      ]
    }
  },
  {
    id: "live-solar-flare",
    name: "Solar Amber",
    category: "live",
    categories: ["live", "cosmic"],
    live: true,
    dark: {
      baseBg: "#120904",
      patternId: "stars",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #fde68a 0%, #fb923c 100%)",
      patternOpacity: 0.28,
      orbs: [
        "radial-gradient(circle, rgba(245,158,11,0.42) 0%, rgba(245,158,11,0) 68%)",
        "radial-gradient(circle, rgba(239,68,68,0.34) 0%, rgba(239,68,68,0) 68%)",
        "radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(251,191,36,0) 70%)"
      ]
    },
    light: {
      baseBg: "#fffbeb",
      patternId: "stars",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #d97706 0%, #ea580c 100%)",
      patternOpacity: 0.16,
      orbs: [
        "radial-gradient(circle, rgba(251,191,36,0.36) 0%, rgba(251,191,36,0) 68%)",
        "radial-gradient(circle, rgba(248,113,113,0.26) 0%, rgba(248,113,113,0) 68%)",
        "radial-gradient(circle, rgba(253,186,116,0.28) 0%, rgba(253,186,116,0) 70%)"
      ]
    }
  },
  {
    id: "live-sakura-breeze",
    name: "Sakura Mist",
    category: "live",
    categories: ["live", "pastel"],
    live: true,
    dark: {
      baseBg: "#140812",
      patternId: "botanical",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(170deg, #fbcfe8 0%, #f472b6 100%)",
      patternOpacity: 0.26,
      orbs: [
        "radial-gradient(circle, rgba(244,114,182,0.38) 0%, rgba(244,114,182,0) 68%)",
        "radial-gradient(circle, rgba(192,132,252,0.34) 0%, rgba(192,132,252,0) 68%)",
        "radial-gradient(circle, rgba(251,113,133,0.26) 0%, rgba(251,113,133,0) 70%)"
      ]
    },
    light: {
      baseBg: "#fdf2f8",
      patternId: "botanical",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(170deg, #db2777 0%, #9333ea 100%)",
      patternOpacity: 0.15,
      orbs: [
        "radial-gradient(circle, rgba(249,168,212,0.42) 0%, rgba(249,168,212,0) 68%)",
        "radial-gradient(circle, rgba(216,180,254,0.36) 0%, rgba(216,180,254,0) 68%)",
        "radial-gradient(circle, rgba(253,164,175,0.28) 0%, rgba(253,164,175,0) 70%)"
      ]
    }
  },
  {
    id: "live-emerald-flow",
    name: "Bio Emerald",
    category: "live",
    categories: ["live", "pastel"],
    live: true,
    dark: {
      baseBg: "#04100b",
      patternId: "botanical",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(170deg, #6ee7b7 0%, #10b981 100%)",
      patternOpacity: 0.24,
      orbs: [
        "radial-gradient(circle, rgba(16,185,129,0.42) 0%, rgba(16,185,129,0) 68%)",
        "radial-gradient(circle, rgba(20,184,166,0.36) 0%, rgba(20,184,166,0) 68%)",
        "radial-gradient(circle, rgba(132,204,22,0.22) 0%, rgba(132,204,22,0) 70%)"
      ]
    },
    light: {
      baseBg: "#ecfdf5",
      patternId: "botanical",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(170deg, #059669 0%, #0d9488 100%)",
      patternOpacity: 0.14,
      orbs: [
        "radial-gradient(circle, rgba(52,211,153,0.36) 0%, rgba(52,211,153,0) 68%)",
        "radial-gradient(circle, rgba(45,212,191,0.3) 0%, rgba(45,212,191,0) 68%)",
        "radial-gradient(circle, rgba(163,230,53,0.22) 0%, rgba(163,230,53,0) 70%)"
      ]
    }
  },
  {
    id: "whatsapp-doodle",
    name: "Chat Classic",
    category: "doodles",
    dark: {
      baseBg: "#0b141a",
      patternId: "classic",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #4b616e 0%, #3b4f5a 100%)",
      patternOpacity: 0.24
    },
    light: {
      baseBg: "#efeae2",
      patternId: "classic",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #9d9486 0%, #867d70 100%)",
      patternOpacity: 0.22
    }
  },
  {
    id: "emerald-cipher",
    name: "Emerald Cipher",
    category: "neon",
    dark: {
      baseBg: "linear-gradient(165deg, #040d09 0%, #020705 100%)",
      patternId: "privacy",
      patternSize: "340px 340px",
      patternBg: "linear-gradient(170deg, #5eead4 0%, #34d399 50%, #10b981 100%)",
      patternOpacity: 0.36
    },
    light: {
      baseBg: "linear-gradient(165deg, #ecfdf5 0%, #f0fdfa 100%)",
      patternId: "privacy",
      patternSize: "340px 340px",
      patternBg: "linear-gradient(170deg, #0d9488 0%, #059669 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    category: "aurora",
    dark: {
      baseBg: "linear-gradient(170deg, #040c1a 0%, #061326 100%)",
      patternId: "waves",
      patternSize: "240px 240px",
      patternBg: "linear-gradient(180deg, #38bdf8 0%, #3b82f6 100%)",
      patternOpacity: 0.28
    },
    light: {
      baseBg: "linear-gradient(170deg, #eff6ff 0%, #e0f2fe 100%)",
      patternId: "waves",
      patternSize: "240px 240px",
      patternBg: "linear-gradient(180deg, #0284c7 0%, #2563eb 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "sunset-silk",
    name: "Sunset Silk",
    category: "pastel",
    dark: {
      baseBg: "linear-gradient(165deg, #160710 0%, #0c0409 100%)",
      patternId: "topo",
      patternSize: "300px 300px",
      patternBg: "linear-gradient(170deg, #fbbf24 0%, #fb7185 55%, #d946ef 100%)",
      patternOpacity: 0.32
    },
    light: {
      baseBg: "linear-gradient(165deg, #fff7ed 0%, #fdf2f8 100%)",
      patternId: "topo",
      patternSize: "300px 300px",
      patternBg: "linear-gradient(170deg, #ea580c 0%, #e11d48 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "topography",
    name: "Topographic",
    category: "doodles",
    dark: {
      baseBg: "#090c10",
      patternId: "topo",
      patternSize: "320px 320px",
      patternBg: "linear-gradient(180deg, #94a3b8 0%, #64748b 100%)",
      patternOpacity: 0.25
    },
    light: {
      baseBg: "#f6f8fb",
      patternId: "topo",
      patternSize: "320px 320px",
      patternBg: "linear-gradient(180deg, #475569 0%, #64748b 100%)",
      patternOpacity: 0.15
    }
  },
  {
    id: "aurora-glow",
    name: "Aurora Glow",
    category: "aurora",
    dark: {
      baseBg: "radial-gradient(circle at 20% 20%, rgba(16,185,129,0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(139,92,246,0.24), transparent 55%), #050814",
      patternId: "stars",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(180deg, #a7f3d0 0%, #c4b5fd 100%)",
      patternOpacity: 0.34
    },
    light: {
      baseBg: "radial-gradient(circle at 20% 20%, rgba(16,185,129,0.16), transparent 55%), radial-gradient(circle at 80% 80%, rgba(139,92,246,0.16), transparent 55%), #f5f9ff",
      patternId: "stars",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(180deg, #059669 0%, #7c3aed 100%)",
      patternOpacity: 0.2
    }
  },
  {
    id: "lavender-dream",
    name: "Lavender Haze",
    category: "pastel",
    dark: {
      baseBg: "linear-gradient(165deg, #0d0718 0%, #07040e 100%)",
      patternId: "privacy",
      patternSize: "340px 340px",
      patternBg: "linear-gradient(170deg, #ddd6fe 0%, #a78bfa 55%, #e879f9 100%)",
      patternOpacity: 0.36
    },
    light: {
      baseBg: "linear-gradient(165deg, #f5f3ff 0%, #fdf4ff 100%)",
      patternId: "privacy",
      patternSize: "340px 340px",
      patternBg: "linear-gradient(170deg, #7c3aed 0%, #c026d3 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "cyber-circuit",
    name: "Cipher Circuit",
    category: "neon",
    dark: {
      baseBg: "#05090e",
      patternId: "circuit",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(165deg, #22d3ee 0%, #3b82f6 100%)",
      patternOpacity: 0.28
    },
    light: {
      baseBg: "#f4f8fc",
      patternId: "circuit",
      patternSize: "260px 260px",
      patternBg: "linear-gradient(165deg, #0284c7 0%, #4f46e5 100%)",
      patternOpacity: 0.15
    }
  },
  {
    id: "starfield",
    name: "Celestial",
    category: "cosmic",
    dark: {
      baseBg: "#03050a",
      patternId: "stars",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #f8fafc 0%, #93c5fd 100%)",
      patternOpacity: 0.42
    },
    light: {
      baseBg: "linear-gradient(165deg, #fafaf9 0%, #f1f5f9 100%)",
      patternId: "stars",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(180deg, #d97706 0%, #475569 100%)",
      patternOpacity: 0.24
    }
  },
  {
    id: "botanical-calm",
    name: "Botanical",
    category: "pastel",
    dark: {
      baseBg: "#060d09",
      patternId: "botanical",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(170deg, #86efac 0%, #34d399 100%)",
      patternOpacity: 0.28
    },
    light: {
      baseBg: "#f4f7f2",
      patternId: "botanical",
      patternSize: "280px 280px",
      patternBg: "linear-gradient(170deg, #15803d 0%, #0f766e 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "geo-prism",
    name: "Geometric",
    category: "doodles",
    dark: {
      baseBg: "#09090b",
      patternId: "geo",
      patternSize: "160px 160px",
      patternBg: "linear-gradient(180deg, #a1a1aa 0%, #71717a 100%)",
      patternOpacity: 0.22
    },
    light: {
      baseBg: "#f8fafc",
      patternId: "geo",
      patternSize: "160px 160px",
      patternBg: "linear-gradient(180deg, #64748b 0%, #94a3b8 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "amber-dusk",
    name: "Golden Hour",
    category: "cosmic",
    dark: {
      baseBg: "linear-gradient(165deg, #120b05 0%, #090603 100%)",
      patternId: "waves",
      patternSize: "240px 240px",
      patternBg: "linear-gradient(180deg, #fcd34d 0%, #f97316 100%)",
      patternOpacity: 0.28
    },
    light: {
      baseBg: "linear-gradient(165deg, #fefce8 0%, #fff7ed 100%)",
      patternId: "waves",
      patternSize: "240px 240px",
      patternBg: "linear-gradient(180deg, #d97706 0%, #ea580c 100%)",
      patternOpacity: 0.16
    }
  },
  {
    id: "ruby-velvet",
    name: "Ruby Velvet",
    category: "neon",
    dark: {
      baseBg: "linear-gradient(165deg, #130509 0%, #080204 100%)",
      patternId: "topo",
      patternSize: "300px 300px",
      patternBg: "linear-gradient(170deg, #fda4af 0%, #f43f5e 100%)",
      patternOpacity: 0.28
    },
    light: {
      baseBg: "linear-gradient(165deg, #fff1f2 0%, #fdf2f8 100%)",
      patternId: "topo",
      patternSize: "300px 300px",
      patternBg: "linear-gradient(170deg, #e11d48 0%, #be185d 100%)",
      patternOpacity: 0.15
    }
  },
  {
    id: "cobalt-studio",
    name: "Cobalt Studio",
    category: "cosmic",
    dark: {
      baseBg: "linear-gradient(165deg, #060a14 0%, #03060c 100%)",
      patternId: "geo",
      patternSize: "160px 160px",
      patternBg: "linear-gradient(170deg, #60a5fa 0%, #818cf8 100%)",
      patternOpacity: 0.26
    },
    light: {
      baseBg: "linear-gradient(165deg, #eff6ff 0%, #eef2ff 100%)",
      patternId: "geo",
      patternSize: "160px 160px",
      patternBg: "linear-gradient(170deg, #2563eb 0%, #4f46e5 100%)",
      patternOpacity: 0.15
    }
  },
  {
    id: "pure-minimal",
    name: "Pure Minimal",
    category: "doodles",
    dark: {
      baseBg: "linear-gradient(165deg, #121216 0%, #040406 100%)",
      patternId: null,
      patternOpacity: 0
    },
    light: {
      baseBg: "linear-gradient(165deg, #f8fafc 0%, #e9edf4 100%)",
      patternId: null,
      patternOpacity: 0
    }
  }
];

export function filterWallpapersByCategory(catId = "all") {
  if (!catId || catId === "all") return WALLPAPER_PRESETS;
  return WALLPAPER_PRESETS.filter(
    (w) => w.category === catId || (Array.isArray(w.categories) && w.categories.includes(catId))
  );
}

export function findWallpaperPreset(id) {
  return WALLPAPER_PRESETS.find((w) => w.id === id) || WALLPAPER_PRESETS[0];
}

export function renderWallpaperLayersHtml(prefs, isLight) {
  const wpId = prefs?.chatWallpaper || DEFAULT_CHAT_WALLPAPER_ID;
  const customUrl = prefs?.customWallpaper || "";

  if (wpId === "custom" && customUrl) {
    const safeUrl = customUrl.replace(/["'()\\]/g, "\\$&");
    const scrim = isLight ? "rgba(255, 255, 255, 0.34)" : "rgba(6, 6, 10, 0.44)";
    return `
      <div class="chat-bg-wrap" aria-hidden="true">
        <div class="chat-bg-custom-img" style="background-image:url('${safeUrl}');filter:${isLight ? "brightness(1.04) saturate(1.05)" : "brightness(0.86) contrast(1.04)"};"></div>
        <div class="chat-bg-scrim" style="background:${scrim};"></div>
      </div>
    `;
  }

  const preset = findWallpaperPreset(wpId);
  const spec = isLight ? preset.light : preset.dark;
  const uri = spec.patternId ? PATTERN_URIS[spec.patternId] : "";
  const patternStyle = uri
    ? `background:${spec.patternBg};opacity:${spec.patternOpacity};-webkit-mask-image:url("${uri}");mask-image:url("${uri}");-webkit-mask-repeat:repeat;mask-repeat:repeat;-webkit-mask-position:0 0;mask-position:0 0;-webkit-mask-size:${spec.patternSize};mask-size:${spec.patternSize};`
    : "";
  const orbsHtml = Array.isArray(spec.orbs)
    ? spec.orbs
        .map((bg, i) => `<div class="chat-bg-live-orb orb-${i + 1}" style="background:${bg};"></div>`)
        .join("")
    : "";

  return `
    <div class="chat-bg-wrap ${preset.live ? "is-live" : ""}" aria-hidden="true" style="background:${spec.baseBg};">
      ${orbsHtml}
      ${uri ? `<div class="chat-bg-pattern" style="${patternStyle}"></div>` : ""}
    </div>
  `;
}

export function renderWallpaperSwatchHtml(preset, isLight) {
  const spec = isLight ? preset.light : preset.dark;
  const uri = spec.patternId ? PATTERN_URIS[spec.patternId] : "";
  const miniSize = spec.patternSize === "340px 340px" ? "135px 135px" : "110px 110px";
  const patternStyle = uri
    ? `background:${spec.patternBg};opacity:${Math.min(0.8, spec.patternOpacity * 1.35)};-webkit-mask-image:url("${uri}");mask-image:url("${uri}");-webkit-mask-repeat:repeat;mask-repeat:repeat;-webkit-mask-position:0 0;mask-position:0 0;-webkit-mask-size:${miniSize};mask-size:${miniSize};`
    : "";
  const orbsHtml = Array.isArray(spec.orbs)
    ? spec.orbs
        .slice(0, 2)
        .map((bg, i) => `<span class="chat-bg-live-orb orb-${i + 1}" style="background:${bg};"></span>`)
        .join("")
    : "";

  return `
    <span class="wp-swatch-box" style="background:${spec.baseBg};">
      ${orbsHtml}
      ${uri ? `<span class="chat-bg-pattern" style="${patternStyle}"></span>` : ""}
      ${preset.live ? `<span class="wp-live-pill">LIVE</span>` : ""}
    </span>
  `;
}
