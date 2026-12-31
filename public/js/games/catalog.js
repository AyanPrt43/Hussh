/**
 * Hussh Couple Games Catalog & Visual Metadata
 * Three categories: Romantic, Fun, Flirty (16 original multiplayer games).
 */

export const CATEGORIES = [
  {
    id: "romantic",
    label: "Romantic ❤️",
    short: "Romantic",
    emoji: "❤️",
    accent: "#ef4444",
    tagline: "Meaningful questions, shared memories & closeness."
  },
  {
    id: "fun",
    label: "Fun 🎮",
    short: "Fun",
    emoji: "🎮",
    accent: "#22c55e",
    tagline: "Playful battles, drawing, guessing & quick rounds."
  },
  {
    id: "flirty",
    label: "Flirty 😏",
    short: "Flirty",
    emoji: "😏",
    accent: "#ec4899",
    tagline: "Private, consensual, teasing & intimate prompts."
  }
];

export const GAMES_LIST = [
  // Category 1: Romantic
  {
    id: "know-me",
    category: "romantic",
    title: "How Well Do You Know Me?",
    desc: "Answer privately about each other, reveal together & check your compatibility score.",
    est: "5–8 min",
    packs: ["Default", "Favorites", "Dreams & Fears", "About Us"],
    supportsCustom: "text-list",
    customHint: "Add custom questions (one per line)",
    howTo: "Answer both your own truth and your guess for your partner. Exact matches earn 10 pts, plus you can confirm close answers manually!"
  },
  {
    id: "this-or-that",
    category: "romantic",
    title: "This or That",
    desc: "Pick between two romantic or everyday choices and reveal simultaneously.",
    est: "3–5 min",
    packs: ["Default", "Classic", "Dates", "Cozy", "Love"],
    supportsCustom: "pair-list",
    customHint: "Add pairs as Option A | Option B (one per line)",
    howTo: "Select your choice privately. Nothing reveals until both partners lock in!"
  },
  {
    id: "truth-time",
    category: "romantic",
    title: "Truth Time",
    desc: "Take alternating turns answering heartfelt prompts in text or voice notes.",
    est: "5–10 min",
    packs: ["Default", "Early Spark", "Deep Love", "Future Dreams", "Little Things"],
    supportsCustom: "text-list",
    customHint: "Add custom truth questions (one per line)",
    howTo: "Take turns answering openly or skip any question gracefully without pressure."
  },
  {
    id: "emoji-story",
    category: "romantic",
    title: "Emoji Love Story",
    desc: "Tell a shared memory using emojis only while your partner guesses the moment.",
    est: "5 min",
    howTo: "One partner creates an emoji clue + hidden meaning; the other guesses before the big reveal!"
  },
  {
    id: "complete-sentence",
    category: "romantic",
    title: "Complete My Sentence",
    desc: "Finish sweet romantic sentences privately and reveal them side by side.",
    est: "5–8 min",
    packs: ["Default", "Sweet", "Dates", "Memories", "Love"],
    supportsCustom: "text-list",
    customHint: "Add custom sentence starters (one per line)",
    howTo: "Finish the prompt simultaneously. You can save favourite answers to Us Memories only when both agree!"
  },

  // Category 2: Fun
  {
    id: "tic-tac-toe",
    category: "fun",
    title: "Tic-Tac-Toe",
    desc: "Classic X & O showdown with turn enforcement, Best-of-3 & animated win lines.",
    est: "2–4 min",
    supportsBestOf: [1, 3],
    howTo: "Alternate placing X and O. All moves and wins are validated live on the server."
  },
  {
    id: "rps",
    category: "fun",
    title: "Rock Paper Scissors",
    desc: "Simultaneous hidden picks with countdown reveal and Best-of-5 match scoring.",
    est: "2–3 min",
    supportsBestOf: [3, 5],
    howTo: "Pick Rock, Paper, or Scissors secretly. Choices reveal together once both lock in!"
  },
  {
    id: "guess-word",
    category: "fun",
    title: "Guess the Word",
    desc: "Give clever clues while your partner races the clock to guess the hidden word.",
    est: "4–6 min",
    packs: ["Default", "Everyday", "Nature", "Food", "Music", "Travel"],
    supportsCustom: "text-list",
    customHint: "Add custom secret words (one per line)",
    howTo: "The secret word is visible ONLY to the clue giver. Give hints without saying the word!"
  },
  {
    id: "draw-guess",
    category: "fun",
    title: "Draw & Guess",
    desc: "Live digital drawing canvas with real-time stroke sync, brush tools & guessing.",
    est: "5–8 min",
    supportsCustom: "text-list",
    customHint: "Add custom drawing words (one per line)",
    howTo: "Draw your secret word smoothly in real time while your partner types guesses!"
  },
  {
    id: "couple-trivia",
    category: "fun",
    title: "Couple Trivia Battle",
    desc: "Timed head-to-head trivia across Movies, Music, Travel, Food & Relationships.",
    est: "4–7 min",
    packs: ["All", "Movies", "Music", "Relationships", "General knowledge", "Food", "Travel", "Pop culture"],
    supportsDifficulty: true,
    howTo: "Lock in answers before the timer ends. Build streaks for bonus points!"
  },

  // Category 3: Flirty
  {
    id: "truth-or-dare",
    category: "flirty",
    title: "Truth or Dare — Couple Edition",
    desc: "Take turns picking playful Truths or Dares matched to your agreed intensity.",
    est: "5–10 min",
    supportsCustom: "text-list",
    customHint: "Add custom Truths & Dares (one per line)",
    howTo: "Pick Truth or Dare on your turn. Skip or adjust intensity anytime with zero pressure."
  },
  {
    id: "would-you-rather",
    category: "flirty",
    title: "Would You Rather — Spicy Edition",
    desc: "Simultaneous playful choices across Cute, Romantic & Spicy scenarios.",
    est: "4–6 min",
    supportsCustom: "pair-list",
    customHint: "Add custom choices as Option A | Option B (one per line)",
    howTo: "Choose privately; answers flip simultaneously after both lock in."
  },
  {
    id: "love-wheel",
    category: "flirty",
    title: "Spin the Love Wheel",
    desc: "Spin a smooth animated challenge wheel powered by fair server randomization.",
    est: "4–8 min",
    supportsCustom: "text-list",
    customHint: "Add custom wheel challenges (one per line)",
    howTo: "Spin on your turn to land a playful challenge. Accept, pass, or spin again next turn!"
  },
  {
    id: "secret-desires",
    category: "flirty",
    title: "Secret Desires",
    desc: "Privately pick experiences you want together; only mutual matches are revealed.",
    est: "4–6 min",
    supportsCustom: "text-list",
    customHint: "Add custom ideas to check (one per line)",
    howTo: "Check off what excites you secretly. Shared desires reveal together, and you can save matches only by mutual consent."
  },
  {
    id: "pick-a-card",
    category: "flirty",
    title: "Pick a Card",
    desc: "Flip cards from a themed intimate deck for sweet prompts and teasing challenges.",
    est: "5–8 min",
    supportsCustom: "text-list",
    customHint: "Add custom card prompts (one per line)",
    howTo: "Choose a face-down card on your turn, share your answer, or skip anytime."
  },
  {
    id: "how-romantic",
    category: "flirty",
    title: "How Romantic Am I?",
    desc: "Predict what your partner wants in romantic scenarios and compare choices live.",
    est: "4–6 min",
    howTo: "Select both what you'd personally love AND predict your partner's pick before reveal!"
  }
];

export const EMOJI_STORY_PALETTE = [
  "❤️", "😘", "😍", "🥰", "💕", "🔥", "✨", "🌙",
  "☀️", "🌧️", "🚗", "✈️", "🎵", "☕", "🍕", "🍷",
  "🎬", "🏖️", "⛰️", "🌹", "🎁", "💌", "💃", "🕺",
  "📸", "🏡", "🍦", "🎡", "🌈", "⭐", "🥂", "😴"
];

export const DRAW_COLORS = [
  "#ffffff", "#ef4444", "#f97316", "#facc15",
  "#22c55e", "#38bdf8", "#a855f7", "#ec4899"
];

export const GAME_SVGS = {
  "know-me": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-2.5 1.8-2.5 3.5"/><circle cx="12" cy="15.8" r=".6" fill="currentColor"/></svg>`,
  "this-or-that": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="7.5" height="14" rx="2.2"/><rect x="13.5" y="5" width="7.5" height="14" rx="2.2"/></svg>`,
  "truth-time": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v4"/><circle cx="12" cy="13.5" r=".7" fill="currentColor"/></svg>`,
  "emoji-story": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/></svg>`,
  "complete-sentence": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  "tic-tac-toe": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>`,
  "rps": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`,
  "guess-word": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M9 11h4"/><path d="M11 9v4"/></svg>`,
  "draw-guess": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/></svg>`,
  "couple-trivia": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  "truth-or-dare": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c2.8 3.2 5 6.4 5 10a5 5 0 1 1-10 0c0-2 1-4.3 2.5-6.5.4 1.5 1.5 2.5 2.5 2.5 0-2.5-.5-4.3 0-6Z"/></svg>`,
  "would-you-rather": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="m4 4 5 5"/></svg>`,
  "love-wheel": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/><line x1="18.4" y1="5.6" x2="5.6" y2="18.4"/></svg>`,
  "secret-desires": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="3"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,
  "pick-a-card": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="12" height="16" rx="2.5"/><path d="M16 7h2.5A1.5 1.5 0 0 1 20 8.5v11a1.5 1.5 0 0 1-1.5 1.5H9"/></svg>`,
  "how-romantic": `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`
};

export function getGameDef(gameType) {
  return GAMES_LIST.find((g) => g.id === gameType) || null;
}

export function getCategoryDef(categoryId) {
  return CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
}
