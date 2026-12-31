/**
 * Hussh Server-Authoritative Couple Games Engine
 * Shared by Cloudflare Workers Durable Objects (src/worker.js) and local dev/test bridge.
 * Handles couple authentication verification, session lifecycle, anti-cheat validation,
 * secret answer isolation, turn enforcement, server CSPRNG, and sanitization per viewer.
 */

export const GAME_CATEGORIES = ["romantic", "fun", "flirty"];
export const FLIRTY_LEVELS = ["cute", "romantic", "spicy"];
export const INVITE_TTL_MS = 5 * 60 * 1000;
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

export const GAME_DEFS = {
  "know-me": { id: "know-me", category: "romantic", title: "How Well Do You Know Me?", est: "5–8 min" },
  "this-or-that": { id: "this-or-that", category: "romantic", title: "This or That", est: "3–5 min" },
  "truth-time": { id: "truth-time", category: "romantic", title: "Truth Time", est: "5–10 min" },
  "emoji-story": { id: "emoji-story", category: "romantic", title: "Emoji Love Story", est: "5 min" },
  "complete-sentence": { id: "complete-sentence", category: "romantic", title: "Complete My Sentence", est: "5–8 min" },

  "tic-tac-toe": { id: "tic-tac-toe", category: "fun", title: "Tic-Tac-Toe", est: "2–4 min" },
  "rps": { id: "rps", category: "fun", title: "Rock Paper Scissors", est: "2–3 min" },
  "guess-word": { id: "guess-word", category: "fun", title: "Guess the Word", est: "4–6 min" },
  "draw-guess": { id: "draw-guess", category: "fun", title: "Draw & Guess", est: "5–8 min" },
  "couple-trivia": { id: "couple-trivia", category: "fun", title: "Couple Trivia Battle", est: "4–7 min" },

  "truth-or-dare": { id: "truth-or-dare", category: "flirty", title: "Truth or Dare — Couple Edition", est: "5–10 min" },
  "would-you-rather": { id: "would-you-rather", category: "flirty", title: "Would You Rather — Spicy Edition", est: "4–6 min" },
  "love-wheel": { id: "love-wheel", category: "flirty", title: "Spin the Love Wheel", est: "4–8 min" },
  "secret-desires": { id: "secret-desires", category: "flirty", title: "Secret Desires", est: "4–6 min" },
  "pick-a-card": { id: "pick-a-card", category: "flirty", title: "Pick a Card", est: "5–8 min" },
  "how-romantic": { id: "how-romantic", category: "flirty", title: "How Romantic Am I?", est: "4–6 min" }
};

export const KNOW_ME_PROMPTS = [
  { id: "km1", pack: "Favorites", q: "What's my favourite food?", options: ["Italian / Pasta", "Street Food", "Home-cooked Meal", "Sushi / Asian", "Desserts"] },
  { id: "km2", pack: "Dreams & Fears", q: "What's my biggest fear?", options: ["Losing loved ones", "Failure", "Heights / Dark", "Being misunderstood", "Missing out"] },
  { id: "km3", pack: "Dreams & Fears", q: "What's my dream destination?", options: ["Paris / Europe", "Maldives / Bali", "Swiss Alps", "Japan", "Road trip anywhere with you"] },
  { id: "km4", pack: "Favorites", q: "What's my favourite movie vibe?", options: ["Romantic Comedy", "Thriller / Mystery", "Sci-Fi / Action", "Feel-good Drama", "Animated"] },
  { id: "km5", pack: "About Us", q: "What's something that always makes me happy?", options: ["Your voice / call", "Surprise food or coffee", "Long hugs", "Music & late drives", "Quality uninterrupted time"] },
  { id: "km6", pack: "Dreams & Fears", q: "What's my biggest dream?", options: ["A peaceful happy home", "Travelling the world", "Building something big", "Making you proud", "Living stress-free together"] },
  { id: "km7", pack: "About Us", q: "What's my favourite way to spend time with you?", options: ["Cuddling & talking", "Late-night drive", "Cooking together", "Movie marathon", "Quiet walk holding hands"] },
  { id: "km8", pack: "About Us", q: "What's one thing I cannot live without?", options: ["You", "Music", "Coffee / Chai", "My phone", "Sleep"] }
];

export const THIS_OR_THAT_PROMPTS = [
  { id: "tt1", pack: "Classic", a: "Beach", b: "Mountains" },
  { id: "tt2", pack: "Classic", a: "Cuddles", b: "Kisses" },
  { id: "tt3", pack: "Dates", a: "Movie Night", b: "Long Drive" },
  { id: "tt4", pack: "Cozy", a: "Sunrise", b: "Sunset" },
  { id: "tt5", pack: "Cozy", a: "Coffee", b: "Tea" },
  { id: "tt6", pack: "Dates", a: "Stay In", b: "Go Out" },
  { id: "tt7", pack: "Love", a: "Gifts", b: "Quality Time" },
  { id: "tt8", pack: "Cozy", a: "Rainy Day", b: "Sunny Day" },
  { id: "tt9", pack: "Love", a: "Handwritten Note", b: "Voice Message" },
  { id: "tt10", pack: "Dates", a: "Candlelight Dinner", b: "Stargazing Picnic" }
];

export const TRUTH_TIME_PROMPTS = [
  { id: "tr1", cat: "Early Spark", q: "When did you first realize you liked me?" },
  { id: "tr2", cat: "Deep Love", q: "What's your favourite memory of us?" },
  { id: "tr3", cat: "Deep Love", q: "What do you miss most about me when we're apart?" },
  { id: "tr4", cat: "Deep Love", q: "What makes you feel most loved by me?" },
  { id: "tr5", cat: "Future Dreams", q: "What's one thing you want us to experience together?" },
  { id: "tr6", cat: "Little Things", q: "What's something little about me that always makes you smile?" },
  { id: "tr7", cat: "Early Spark", q: "What was your favourite moment from our first conversations?" },
  { id: "tr8", cat: "Future Dreams", q: "Where do you picture us five years from now?" }
];

export const EMOJI_STORY_HINTS = [
  "Think of a favourite trip or ride together",
  "A rainy or cozy evening memory",
  "One of our first dates or late calls",
  "A funny or unexpected moment we laughed about",
  "Create your own emoji story from our memories"
];

export const COMPLETE_SENTENCE_PROMPTS = [
  { id: "cs1", pack: "Sweet", stem: "My favourite thing about you is…" },
  { id: "cs2", pack: "Sweet", stem: "I feel happiest when…" },
  { id: "cs3", pack: "Dates", stem: "Our perfect date would be…" },
  { id: "cs4", pack: "Memories", stem: "One thing I never want to forget is…" },
  { id: "cs5", pack: "Sweet", stem: "You make me smile whenever…" },
  { id: "cs6", pack: "Love", stem: "I love it when you…" },
  { id: "cs7", pack: "Dates", stem: "If we could travel anywhere together, we would go to…" }
];

export const GUESS_WORDS = [
  { word: "Sunset", cat: "Nature", hint: "Golden evening sky together" },
  { word: "Coffee", cat: "Everyday", hint: "Warm morning drink" },
  { word: "Rainbow", cat: "Nature", hint: "Colours after rain" },
  { word: "Guitar", cat: "Music", hint: "Six-stringed instrument" },
  { word: "Passport", cat: "Travel", hint: "Needed to fly abroad" },
  { word: "Popcorn", cat: "Food", hint: "Cinema night snack" },
  { word: "Fireworks", cat: "Celebration", hint: "Lights up the night sky" },
  { word: "Chocolate", cat: "Food", hint: "Sweet romantic treat" },
  { word: "Pillow", cat: "Cozy", hint: "Soft head rest on bed" },
  { word: "Moonlight", cat: "Nature", hint: "Silver glow at night" },
  { word: "Headphones", cat: "Music", hint: "Listen to songs privately" },
  { word: "Campfire", cat: "Travel", hint: "Warm outdoor evening flame" }
];

export const DRAW_WORDS = [
  { word: "Heart", cat: "Romantic" },
  { word: "Coffee Cup", cat: "Cozy" },
  { word: "Umbrella", cat: "Weather" },
  { word: "Sunset", cat: "Nature" },
  { word: "Airplane", cat: "Travel" },
  { word: "Moon", cat: "Nature" },
  { word: "Pizza", cat: "Food" },
  { word: "Ring", cat: "Romantic" },
  { word: "Camera", cat: "Memories" },
  { word: "Mountain", cat: "Nature" },
  { word: "Gift Box", cat: "Celebration" },
  { word: "Bicycle", cat: "Fun" }
];

export const TRIVIA_BANK = [
  {
    id: "q1",
    cat: "Movies",
    diff: "easy",
    q: "In classic cinema, what colour pill does Neo take in The Matrix?",
    options: ["Blue Pill", "Red Pill", "Green Pill", "Gold Pill"],
    correct: 1
  },
  {
    id: "q2",
    cat: "General knowledge",
    diff: "easy",
    q: "Which planet is known as the Evening Star in our sky?",
    options: ["Mars", "Venus", "Jupiter", "Mercury"],
    correct: 1
  },
  {
    id: "q3",
    cat: "Music",
    diff: "easy",
    q: "How many notes are in a standard musical octave (do to ti)?",
    options: ["5", "6", "7", "8"],
    correct: 2
  },
  {
    id: "q4",
    cat: "Food",
    diff: "easy",
    q: "Which Italian dessert literally translates to 'pick me up'?",
    options: ["Cannoli", "Gelato", "Tiramisu", "Panna Cotta"],
    correct: 2
  },
  {
    id: "q5",
    cat: "Travel",
    diff: "easy",
    q: "Which city is famously divided between Europe and Asia across the Bosphorus?",
    options: ["Athens", "Istanbul", "Prague", "Venice"],
    correct: 1
  },
  {
    id: "q6",
    cat: "Relationships",
    diff: "easy",
    q: "Research on couples shows what small daily habit most strongly boosts closeness?",
    options: ["Ignoring small texts", "Turning toward small bids for attention", "Never disagreeing", "Only talking on weekends"],
    correct: 1
  },
  {
    id: "q7",
    cat: "Pop culture",
    diff: "medium",
    q: "Which Studio Ghibli film features a bathhouse for spirits?",
    options: ["My Neighbor Totoro", "Howl's Moving Castle", "Spirited Away", "Ponyo"],
    correct: 2
  },
  {
    id: "q8",
    cat: "Travel",
    diff: "medium",
    q: "Santorini's iconic white-and-blue cliffside villages overlook which sea?",
    options: ["Adriatic Sea", "Aegean Sea", "Red Sea", "Black Sea"],
    correct: 1
  },
  {
    id: "q9",
    cat: "Food",
    diff: "medium",
    q: "Real saffron spice comes from the dried stigmas of which flower?",
    options: ["Jasmine", "Marigold", "Crocus", "Orchid"],
    correct: 2
  },
  {
    id: "q10",
    cat: "Music",
    diff: "medium",
    q: "Which instrument has 88 keys on a standard modern concert model?",
    options: ["Harpsichord", "Grand Piano", "Accordion", "Celesta"],
    correct: 1
  }
];

export const TRUTH_OR_DARE_PROMPTS = {
  cute: {
    truths: [
      "What's one cute habit of mine you notice every day?",
      "What song reminds you of me right away?",
      "When did you feel shyest around me?"
    ],
    dares: [
      "Send me three genuine compliments right now.",
      "Send your cutest smile or heart emoji in our chat.",
      "Leave a 10-second voice note telling me what you appreciate about me."
    ]
  },
  romantic: {
    truths: [
      "What's the most attractive thing about me?",
      "What's your favourite romantic memory with me?",
      "What makes you feel closest to me?"
    ],
    dares: [
      "Plan our next ideal date in detail right here.",
      "Record a sweet romantic voice note just for me.",
      "Describe your perfect romantic evening with us."
    ]
  },
  spicy: {
    truths: [
      "What's one romantic thing you've always wanted us to try together?",
      "Which moment between us gave you the biggest butterflies?",
      "What look or outfit of mine drives you crazy?"
    ],
    dares: [
      "Whisper something teasing and romantic in a voice note (optional).",
      "Tell me three things you'd want to do on a private weekend getaway.",
      "Send a bold playful message about what you want next time we meet."
    ]
  }
};

export const WOULD_YOU_RATHER_PROMPTS = {
  cute: [
    { id: "wr1", a: "Long cuddle session", b: "Surprise warm hug" },
    { id: "wr2", a: "Handwritten love letter", b: "Romantic voice message" },
    { id: "wr3", a: "Late-night ice cream run", b: "Morning coffee in bed" }
  ],
  romantic: [
    { id: "wr4", a: "Long romantic kiss", b: "Surprise thoughtful date" },
    { id: "wr5", a: "Candlelight dinner", b: "Private movie night" },
    { id: "wr6", a: "Spontaneous getaway", b: "Carefully planned surprise" }
  ],
  spicy: [
    { id: "wr7", a: "Slow dancing in the dark", b: "Midnight balcony talk" },
    { id: "wr8", a: "Weekend cabin just the two of us", b: "City hotel staycation" },
    { id: "wr9", a: "Teasing whispered compliments", b: "Stealing kisses all evening" }
  ]
};

export const LOVE_WHEEL_WEDGES = {
  cute: [
    { label: "Kiss Emoji", prompt: "Send a sweet kiss emoji in chat right now." },
    { label: "3 Compliments", prompt: "Give your partner three specific compliments." },
    { label: "Favourite Thing", prompt: "Tell your partner your favourite thing about them." },
    { label: "Sweet Memory", prompt: "Share a favourite memory that still makes you smile." },
    { label: "Next Date", prompt: "Choose our next cute date activity." },
    { label: "Voice Note", prompt: "Send a short voice message saying something warm." },
    { label: "Secret Smile", prompt: "Share a harmless secret about when you fell for them." },
    { label: "Surprise Plan", prompt: "Plan a sweet little surprise for your partner this week." }
  ],
  romantic: [
    { label: "Love Note", prompt: "Write a mini love note to your partner." },
    { label: "First Moment", prompt: "Describe the exact moment you knew this was special." },
    { label: "Dream Evening", prompt: "Describe our dream romantic evening together." },
    { label: "Voice Whisper", prompt: "Record a tender voice message just for your partner." },
    { label: "3 Things", prompt: "Name three things you deeply adore about them." },
    { label: "Date Choice", prompt: "Pick our next romantic date spot." },
    { label: "Promise", prompt: "Make one heartfelt promise for our future." },
    { label: "Gratitude", prompt: "Thank your partner for one thing they do for you." }
  ],
  spicy: [
    { label: "Butterflies", prompt: "Share the moment you felt the strongest chemistry between us." },
    { label: "Tease Note", prompt: "Send a playful, flirty message you wouldn't send anyone else." },
    { label: "Getaway", prompt: "Pick a fantasy weekend getaway for just the two of us." },
    { label: "Slow Kiss", prompt: "Describe how you'd greet your partner next time you're alone." },
    { label: "Confession", prompt: "Share one bold romantic thing you've been wanting to say." },
    { label: "Dress Code", prompt: "Name the outfit you love seeing your partner wear most." },
    { label: "Tonight's Pick", prompt: "Choose whether tonight is cuddles, dancing, or movie in." },
    { label: "3 Cravings", prompt: "Name three affectionate moments you crave more of." }
  ]
};

export const SECRET_DESIRES_BANK = {
  cute: [
    "A surprise coffee or dessert delivery",
    "Stargazing together on a quiet blanket",
    "Cooking a meal from scratch together",
    "A handwritten note tucked in my pocket",
    "A rainy day movie marathon with snacks",
    "Taking a sunset photo walk holding hands"
  ],
  romantic: [
    "A surprise romantic date planned end-to-end",
    "A peaceful weekend getaway just for us",
    "A candlelit dinner with our playlist",
    "A private movie night curled up together",
    "A heartfelt handwritten love letter",
    "A special celebration with no phones"
  ],
  spicy: [
    "A private cabin or hotel staycation",
    "Slow dancing in our room at midnight",
    "Trying a brand-new intimate date idea together",
    "No-distractions evening starting with deep kisses",
    "A surprise bold compliment note out of nowhere",
    "Recreating our favourite chemistry-filled night"
  ]
};

export const PICK_A_CARD_BANK = {
  cute: [
    "Tell me something sweet you've never told me.",
    "What's your favourite everyday memory of us?",
    "Send me a quick voice message saying something warm.",
    "Tell me three tiny habits of mine you adore.",
    "Plan a cozy 1-hour date we can do this week.",
    "What song feels like 'our song' to you?"
  ],
  romantic: [
    "Describe your perfect romantic evening with me.",
    "Tell me three things you love most about who I am.",
    "When did you feel most proud to call me yours?",
    "Plan a surprise date for us from start to finish.",
    "Send me a voice note sharing your favourite memory of us.",
    "Tell me one future milestone with me you can't wait for."
  ],
  spicy: [
    "What's one bold romantic moment you've imagined for us?",
    "Tell me what pulls you toward me irresistibly.",
    "Describe our ideal private night with zero interruptions.",
    "Send a voice note saying something playfully tempting.",
    "Pick where we should escape for our next weekend alone.",
    "Tell me a secret wish you want us to share soon."
  ]
};

export const HOW_ROMANTIC_BANK = {
  cute: [
    {
      id: "hr1",
      q: "What would make me happiest after a stressful day?",
      options: ["A long quiet hug", "Warm comfort food", "Venting together on a call", "Distracting me with comedy"]
    },
    {
      id: "hr2",
      q: "Which little surprise would I smile at most?",
      options: ["Random handwritten note", "Surprise coffee / snack", "A sweet unexpected voice note", "Playlist made for me"]
    },
    {
      id: "hr3",
      q: "How do I recharge best with you?",
      options: ["Quiet cuddles", "Playful joking around", "Cooking or snacks", "Going for a breeze walk"]
    }
  ],
  romantic: [
    {
      id: "hr4",
      q: "What would be my ideal anniversary evening?",
      options: ["Candlelit dinner for two", "Private cozy night at home", "Weekend getaway trip", "Stargazing drive + music"]
    },
    {
      id: "hr5",
      q: "What makes me feel most appreciated?",
      options: ["Remembering tiny details", "Hearing loving words", "Physical affection & closeness", "Planning thoughtful time"]
    },
    {
      id: "hr6",
      q: "Which surprise wins me over instantly?",
      options: ["Flowers & a note", "Planned day trip", "Cooking my favourite meal", "Long uninterrupted evening"]
    }
  ],
  spicy: [
    {
      id: "hr7",
      q: "Which setting sparks the most romance for me?",
      options: ["Dim room & slow music", "Midnight drive & rain", "Private hotel suite", "Rooftop dinner under lights"]
    },
    {
      id: "hr8",
      q: "What playful move works on me every time?",
      options: ["Whispering close to my ear", "Pulling me into a sudden hug", "Confident eye contact", "Sending a daring text earlier in the day"]
    },
    {
      id: "hr9",
      q: "What kind of getaway excites me most?",
      options: ["Cozy mountain cabin", "Beachfront villa", "Boutique city hotel", "Spontaneous road trip"]
    }
  ]
};

export function csprngInt(maxExclusive) {
  if (maxExclusive <= 0) return 0;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

function makeSessionId() {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return "gs_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function clampText(val, maxLen = 500) {
  return String(val ?? "").trim().slice(0, maxLen);
}

function cleanPromptArray(raw, maxItems = 25, maxLen = 160) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, maxItems)) {
    const s = clampText(item, maxLen);
    if (s) out.push(s);
  }
  return out;
}

export function isEmojiOnlyText(str) {
  const trimmed = clampText(str, 160).replace(/\s+/g, "");
  if (!trimmed) return false;
  // Disallow ASCII letters/digits so only emojis/pictographs/symbols pass cleanly
  return !/[a-zA-Z0-9]/.test(trimmed);
}

export function checkTicTacToeWinner(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winnerMark: board[a], winLine: line };
    }
  }
  if (board.every((cell) => cell === "X" || cell === "O")) {
    return { winnerMark: "draw", winLine: null };
  }
  return null;
}

function evalRps(a, b) {
  if (a === b) return "draw";
  if (
    (a === "rock" && b === "scissors") ||
    (a === "paper" && b === "rock") ||
    (a === "scissors" && b === "paper")
  ) {
    return "p1";
  }
  return "p2";
}

function normalizeAnswer(str) {
  return clampText(str, 200).toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

function normalizeCouplePlayers(couple) {
  if (!couple || !Array.isArray(couple.playerIds)) return [];
  return couple.playerIds;
}

function initGameState(gameType, hostId, guestId, settings = {}) {
  const cleanSettings = {
    pack: clampText(settings.pack || "Default", 40),
    difficulty: ["easy", "medium", "hard", "mixed"].includes(settings.difficulty) ? settings.difficulty : "mixed",
    intensity: FLIRTY_LEVELS.includes(settings.intensity) ? settings.intensity : "cute",
    bestOf: settings.bestOf === 3 || settings.bestOf === 5 ? settings.bestOf : (gameType === "rps" ? 5 : 1),
    customItems: Array.isArray(settings.customItems) ? settings.customItems.slice(0, 20) : []
  };

  const base = {
    settings: cleanSettings,
    scores: { [hostId]: 0, [guestId]: 0 },
    round: 1,
    totalRounds: 5,
    phase: "playing",
    winnerId: null,
    summaryText: "",
    history: []
  };

  const def = GAME_DEFS[gameType];
  if (def?.category === "flirty") {
    base.intensity = cleanSettings.intensity;
    base.intensityConsent = { [hostId]: cleanSettings.intensity, [guestId]: null };
    base.phase = "consent";
  }

  switch (gameType) {
    case "know-me": {
      const customQs = cleanSettings.customItems
        .map((x, i) => (typeof x === "string" ? { id: `ckm_${i}`, pack: "Custom", q: clampText(x, 140), options: [] } : null))
        .filter((x) => x && x.q);
      const packQs =
        cleanSettings.pack && cleanSettings.pack !== "All" && cleanSettings.pack !== "Default"
          ? KNOW_ME_PROMPTS.filter((p) => p.pack === cleanSettings.pack)
          : KNOW_ME_PROMPTS;
      const pool = customQs.length > 0 ? customQs : (packQs.length ? packQs : KNOW_ME_PROMPTS);
      base.prompts = pool.slice(0, 6);
      base.totalRounds = base.prompts.length;
      base.round = 1;
      base.submissions = {}; // hidden until both submit: { [pid]: { selfAnswer, guessAnswer } }
      base.phase = "submit";
      base.manualMatched = { [hostId]: false, [guestId]: false };
      return base;
    }

    case "this-or-that": {
      const customPairs = cleanSettings.customItems
        .map((x, i) => (x && x.a && x.b ? { id: `ctt_${i}`, pack: "Custom", a: clampText(x.a, 60), b: clampText(x.b, 60) } : null))
        .filter(Boolean);
      const packPairs =
        cleanSettings.pack && cleanSettings.pack !== "All" && cleanSettings.pack !== "Default"
          ? THIS_OR_THAT_PROMPTS.filter((p) => p.pack === cleanSettings.pack)
          : THIS_OR_THAT_PROMPTS;
      const pool = customPairs.length > 0 ? customPairs : (packPairs.length ? packPairs : THIS_OR_THAT_PROMPTS);
      base.prompts = pool.slice(0, 8);
      base.totalRounds = base.prompts.length;
      base.matchCount = 0;
      base.submissions = {}; // hidden choice ('a'|'b')
      base.phase = "submit";
      return base;
    }

    case "truth-time": {
      const customQ = cleanPromptArray(cleanSettings.customItems, 15, 160).map((q, i) => ({ id: `ctr_${i}`, cat: "Custom", q }));
      const catQ =
        cleanSettings.pack && cleanSettings.pack !== "All" && cleanSettings.pack !== "Default"
          ? TRUTH_TIME_PROMPTS.filter((p) => p.cat === cleanSettings.pack)
          : TRUTH_TIME_PROMPTS;
      const pool = customQ.length > 0 ? customQ : (catQ.length ? catQ : TRUTH_TIME_PROMPTS);
      base.prompts = pool.slice(0, 8);
      base.totalRounds = base.prompts.length;
      base.turnPlayerId = hostId;
      base.favourites = [];
      base.phase = "answering";
      return base;
    }

    case "emoji-story": {
      base.totalRounds = 4;
      base.describerId = hostId;
      base.guesserId = guestId;
      base.emojis = "";
      base.secretMeaning = ""; // hidden from guesser until reveal!
      base.hintText = "";
      base.guesses = [];
      base.phase = "compose"; // compose -> guess -> revealed
      return base;
    }

    case "complete-sentence": {
      const customS = cleanPromptArray(cleanSettings.customItems, 12, 140).map((stem, i) => ({ id: `ccs_${i}`, pack: "Custom", stem }));
      const packS =
        cleanSettings.pack && cleanSettings.pack !== "All" && cleanSettings.pack !== "Default"
          ? COMPLETE_SENTENCE_PROMPTS.filter((p) => p.pack === cleanSettings.pack)
          : COMPLETE_SENTENCE_PROMPTS;
      const pool = customS.length > 0 ? customS : (packS.length ? packS : COMPLETE_SENTENCE_PROMPTS);
      base.prompts = pool.slice(0, 6);
      base.totalRounds = base.prompts.length;
      base.submissions = {}; // hidden sentence strings
      base.phase = "submit";
      base.memorySaveConsent = {}; // round -> { [pid]: boolean }
      return base;
    }

    case "tic-tac-toe": {
      base.bestOf = cleanSettings.bestOf === 3 ? 3 : 1;
      base.totalRounds = base.bestOf;
      base.board = Array(9).fill(null);
      base.marks = { [hostId]: "X", [guestId]: "O" };
      base.turnPlayerId = hostId;
      base.winLine = null;
      base.roundWinnerId = null;
      base.phase = "playing";
      return base;
    }

    case "rps": {
      base.bestOf = cleanSettings.bestOf === 1 || cleanSettings.bestOf === 3 || cleanSettings.bestOf === 5 ? cleanSettings.bestOf : 5;
      base.totalRounds = base.bestOf;
      base.submissions = {}; // hidden until both choose
      base.phase = "choose";
      base.roundWinnerId = null;
      return base;
    }

    case "guess-word": {
      const customW = cleanPromptArray(cleanSettings.customItems, 15, 40).map((w) => ({ word: w, cat: "Custom", hint: "Custom word from partner" }));
      const packW =
        cleanSettings.pack && cleanSettings.pack !== "All" && cleanSettings.pack !== "Default"
          ? GUESS_WORDS.filter((p) => p.cat === cleanSettings.pack)
          : GUESS_WORDS;
      const pool = customW.length > 0 ? customW : (packW.length ? packW : GUESS_WORDS);
      const picked = pool[csprngInt(pool.length)];
      base.wordPool = pool;
      base.totalRounds = 4;
      base.clueGiverId = hostId;
      base.guesserId = guestId;
      base.secretWord = picked.word; // STRIPPED for guesser until reveal!
      base.wordCategory = picked.cat;
      base.builtInHint = picked.hint;
      base.clues = [];
      base.guesses = [];
      base.revealedLetters = 0;
      base.hintRevealedText = "";
      base.roundStartedAt = Date.now();
      base.roundDurationMs = 60 * 1000;
      base.phase = "playing";
      return base;
    }

    case "draw-guess": {
      const customD = cleanPromptArray(cleanSettings.customItems, 15, 40).map((w) => ({ word: w, cat: "Custom" }));
      const pool = customD.length > 0 ? customD : DRAW_WORDS;
      const picked = pool[csprngInt(pool.length)];
      base.wordPool = pool;
      base.totalRounds = 4;
      base.drawerId = hostId;
      base.guesserId = guestId;
      base.secretWord = picked.word; // STRIPPED for guesser until reveal!
      base.wordCategory = picked.cat;
      base.strokes = []; // authoritative stroke list [{ id, color, width, erase, points: [{x,y}...] }]
      base.undoneStrokes = [];
      base.guesses = [];
      base.hintRevealed = false;
      base.roundStartedAt = Date.now();
      base.roundDurationMs = 75 * 1000;
      base.phase = "drawing";
      return base;
    }

    case "couple-trivia": {
      const customT = cleanSettings.customItems
        .map((x, i) =>
          x && x.q && Array.isArray(x.options) && x.options.length >= 2 && Number.isInteger(x.correct)
            ? { id: `ct_${i}`, cat: "Custom", diff: "easy", q: clampText(x.q, 160), options: x.options.slice(0, 4).map((o) => clampText(o, 60)), correct: x.correct }
            : null
        )
        .filter(Boolean);
      const filtered = TRIVIA_BANK.filter((q) => {
        const catOk = !cleanSettings.pack || cleanSettings.pack === "All" || cleanSettings.pack === "Default" || q.cat === cleanSettings.pack;
        const diffOk = cleanSettings.difficulty === "mixed" || q.diff === cleanSettings.difficulty;
        return catOk && diffOk;
      });
      const source = customT.length > 0 ? [...customT, ...filtered] : (filtered.length >= 3 ? filtered : TRIVIA_BANK);
      base.questions = source.slice(0, 6); // contains `correct` index — MUST strip until reveal!
      base.totalRounds = base.questions.length;
      base.submissions = {}; // hidden until both submit
      base.streaks = { [hostId]: 0, [guestId]: 0 };
      base.roundStartedAt = Date.now();
      base.roundDurationMs = 25 * 1000;
      base.phase = "question";
      return base;
    }

    case "truth-or-dare": {
      base.totalRounds = 8;
      base.turnPlayerId = hostId;
      base.choiceKind = null; // 'truth' | 'dare'
      base.currentPrompt = "";
      base.customTruths = cleanPromptArray(settings.customTruths, 12, 160);
      base.customDares = cleanPromptArray(settings.customDares, 12, 160);
      return base;
    }

    case "would-you-rather": {
      base.promptsByLevel = WOULD_YOU_RATHER_PROMPTS;
      base.customPairs = cleanSettings.customItems
        .map((x, i) => (x && x.a && x.b ? { id: `cwyr_${i}`, a: clampText(x.a, 80), b: clampText(x.b, 80) } : null))
        .filter(Boolean);
      base.totalRounds = 6;
      base.matchCount = 0;
      base.submissions = {};
      return base;
    }

    case "love-wheel": {
      const customW = cleanPromptArray(cleanSettings.customItems, 8, 120).map((p, i) => ({
        label: `Custom ${i + 1}`,
        prompt: p
      }));
      base.customChallenges = customW;
      base.totalRounds = 8;
      base.turnPlayerId = hostId;
      base.spinning = false;
      base.wheelIndex = 0;
      base.spinSerial = 0;
      base.currentChallenge = null;
      return base;
    }

    case "secret-desires": {
      const customList = cleanPromptArray(cleanSettings.customItems, 12, 100);
      base.customDesires = customList;
      base.totalRounds = 1;
      base.submissions = {}; // private array of selected indices until BOTH submit!
      base.bucketConsent = { [hostId]: false, [guestId]: false };
      return base;
    }

    case "pick-a-card": {
      base.totalRounds = 6;
      base.turnPlayerId = hostId;
      base.customCards = cleanPromptArray(cleanSettings.customItems, 12, 160);
      base.pickedIndices = [];
      base.activeCardIndex = null;
      base.activePrompt = "";
      return base;
    }

    case "how-romantic": {
      base.totalRounds = 4;
      base.submissions = {}; // hidden until both submit { selfOpt, predictOpt }
      return base;
    }

    default:
      return base;
  }
}

function getFlirtyLevelPrompts(session) {
  const lvl = FLIRTY_LEVELS.includes(session.state.intensity) ? session.state.intensity : "cute";
  return lvl;
}

/**
 * Strictly strips any hidden opponent answers, secret words, or future correct answers
 * BEFORE sending a session snapshot over WebSocket to `viewerId`.
 */
export function sanitizeSessionForViewer(session, viewerId) {
  if (!session) return null;
  const st = session.state;
  const clone = JSON.parse(JSON.stringify(session));
  delete clone.processedActionIds;
  const vst = clone.state;

  const mySub = st.submissions ? st.submissions[viewerId] : undefined;
  const submittedPlayerIds = st.submissions ? Object.keys(st.submissions) : [];

  if (session.gameType === "know-me") {
    if (vst.phase === "submit") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  } else if (session.gameType === "this-or-that" || session.gameType === "would-you-rather") {
    if (vst.phase === "submit") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  } else if (session.gameType === "complete-sentence") {
    if (vst.phase === "submit") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  } else if (session.gameType === "rps") {
    if (vst.phase === "choose") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  } else if (session.gameType === "emoji-story") {
    if (vst.phase !== "revealed" && viewerId !== st.describerId) {
      vst.secretMeaning = "";
    }
  } else if (session.gameType === "guess-word") {
    delete vst.wordPool;
    if (vst.phase !== "revealed" && viewerId !== st.clueGiverId) {
      vst.secretWord = "";
      vst.builtInHint = "";
    }
  } else if (session.gameType === "draw-guess") {
    delete vst.wordPool;
    if (vst.phase !== "revealed" && viewerId !== st.drawerId) {
      vst.secretWord = "";
    }
  } else if (session.gameType === "couple-trivia") {
    if (Array.isArray(vst.questions)) {
      vst.questions = vst.questions.map((q, idx) => {
        const isCurrentUnrevealed = idx === st.round - 1 && st.phase === "question";
        const isFuture = idx > st.round - 1;
        if (isCurrentUnrevealed || isFuture) {
          const copy = { ...q };
          delete copy.correct;
          return copy;
        }
        return q;
      });
    }
    if (vst.phase === "question") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  } else if (session.gameType === "secret-desires") {
    if (vst.phase !== "revealed") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  } else if (session.gameType === "how-romantic") {
    if (vst.phase !== "revealed") {
      vst.submissions = {};
      if (mySub !== undefined) vst.submissions[viewerId] = mySub;
    }
    vst.submittedBy = submittedPlayerIds;
  }

  return clone;
}

export class CoupleGameRoomEngine {
  constructor(roomHash) {
    this.roomHash = roomHash;
    this.couple = null; // { playerIds: [p1, p2], names: { [p]: name }, createdAt }
    this.sessions = new Map(); // sessionId -> session
    this.history = []; // [{ id, gameType, title, category, scores, winnerId, resultLabel, completedAt }]
    this.prefs = {}; // { [playerId]: { favourites: [] } }
  }

  exportSnapshot() {
    return {
      couple: this.couple,
      sessions: Array.from(this.sessions.values()).slice(-30),
      history: this.history.slice(0, 60),
      prefs: this.prefs
    };
  }

  importSnapshot(snap) {
    if (!snap || typeof snap !== "object") return;
    if (snap.couple && Array.isArray(snap.couple.playerIds)) this.couple = snap.couple;
    this.sessions.clear();
    if (Array.isArray(snap.sessions)) {
      for (const s of snap.sessions) {
        if (s && s.id) {
          if (!Array.isArray(s.processedActionIds)) s.processedActionIds = [];
          this.sessions.set(s.id, s);
        }
      }
    }
    if (Array.isArray(snap.history)) this.history = snap.history;
    if (snap.prefs && typeof snap.prefs === "object") this.prefs = snap.prefs;
  }

  bindAndAuthorizePlayer({ playerId, partnerId, displayName }) {
    if (!playerId || !partnerId || playerId === partnerId) {
      return { ok: false, error: "Invalid couple identities." };
    }
    if (!this.couple) {
      this.couple = {
        playerIds: [playerId, partnerId],
        names: { [playerId]: clampText(displayName || "Partner", 40) },
        createdAt: Date.now()
      };
    } else {
      const allowed = normalizeCouplePlayers(this.couple);
      if (!allowed.includes(playerId) || !allowed.includes(partnerId)) {
        return { ok: false, error: "Unauthorized: only the two paired partners can access this couple game room." };
      }
      this.couple.names[playerId] = clampText(displayName || this.couple.names[playerId] || "Partner", 40);
    }
    if (!this.prefs[playerId]) {
      this.prefs[playerId] = { favourites: [] };
    }
    return { ok: true };
  }

  expireStaleSessions(now = Date.now()) {
    let changed = false;
    for (const s of this.sessions.values()) {
      if ((s.status === "invited" || s.status === "active") && s.expiresAt && now > s.expiresAt) {
        s.status = "expired";
        s.updatedAt = now;
        changed = true;
      }
    }
    return changed;
  }

  getActiveOrInvitedSession(now = Date.now()) {
    this.expireStaleSessions(now);
    const list = Array.from(this.sessions.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list.find((s) => s.status === "active" || s.status === "invited") || null;
  }

  getStateForViewer(viewerId, now = Date.now()) {
    this.expireStaleSessions(now);
    const active = this.getActiveOrInvitedSession(now);
    return {
      couple: this.couple,
      activeSession: active ? sanitizeSessionForViewer(active, viewerId) : null,
      history: this.history.slice(0, 30),
      prefs: this.prefs[viewerId] || { favourites: [] }
    };
  }

  createInvite({ hostId, gameType, settings = {}, now = Date.now() }) {
    this.expireStaleSessions(now);
    const def = GAME_DEFS[gameType];
    if (!def) return { ok: false, error: "Unknown game type." };
    const players = normalizeCouplePlayers(this.couple);
    if (!players.includes(hostId)) return { ok: false, error: "Unauthorized player." };
    const guestId = players.find((p) => p !== hostId);
    if (!guestId) return { ok: false, error: "Missing partner." };

    // Prevent duplicate sessions if an active or invited session already exists for this couple
    const existing = this.getActiveOrInvitedSession(now);
    if (existing) {
      return {
        ok: true,
        deduped: true,
        session: existing
      };
    }

    const session = {
      id: makeSessionId(),
      gameType,
      category: def.category,
      title: def.title,
      hostId,
      guestId,
      status: "invited",
      createdAt: now,
      updatedAt: now,
      expiresAt: now + INVITE_TTL_MS,
      processedActionIds: [],
      state: initGameState(gameType, hostId, guestId, settings)
    };
    this.sessions.set(session.id, session);
    return { ok: true, deduped: false, session };
  }

  respondInvite({ sessionId, playerId, accept, now = Date.now() }) {
    this.expireStaleSessions(now);
    const s = this.sessions.get(sessionId);
    if (!s) return { ok: false, error: "Invitation not found." };
    if (s.status !== "invited") return { ok: false, error: `Invitation is already ${s.status}.` };
    if (s.guestId !== playerId && accept) {
      return { ok: false, error: "Only the invited partner can accept." };
    }
    if (s.hostId !== playerId && s.guestId !== playerId) {
      return { ok: false, error: "Unauthorized." };
    }

    if (accept) {
      s.status = "active";
      s.updatedAt = now;
      s.expiresAt = now + SESSION_TTL_MS;
      if (s.gameType === "draw-guess" || s.gameType === "guess-word" || s.gameType === "couple-trivia") {
        s.state.roundStartedAt = now;
      }
      if (s.gameType === "truth-or-dare") {
        s.state.phase = s.state.phase === "consent" ? "consent" : "choose-kind";
      }
      if (s.gameType === "would-you-rather" && s.state.phase !== "consent") {
        s.state.prompts = this.buildWouldYouRatherDeck(s);
        s.state.phase = "submit";
      }
      if (s.gameType === "secret-desires" && s.state.phase !== "consent") {
        s.state.prompts = this.buildSecretDesiresDeck(s);
        s.state.phase = "select";
      }
      if (s.gameType === "pick-a-card" && s.state.phase !== "consent") {
        s.state.cards = this.buildPickACardDeck(s);
        s.state.phase = "pick";
      }
      if (s.gameType === "how-romantic" && s.state.phase !== "consent") {
        s.state.prompts = this.buildHowRomanticDeck(s);
        s.state.phase = "submit";
      }
      if (s.gameType === "love-wheel" && s.state.phase !== "consent") {
        s.state.wedges = this.buildLoveWheelWedges(s);
        s.state.phase = "spin";
      }
    } else {
      s.status = playerId === s.hostId ? "cancelled" : "declined";
      s.updatedAt = now;
    }
    return { ok: true, session: s };
  }

  buildWouldYouRatherDeck(s) {
    const lvl = getFlirtyLevelPrompts(s);
    const base = WOULD_YOU_RATHER_PROMPTS[lvl] || WOULD_YOU_RATHER_PROMPTS.cute;
    const custom = Array.isArray(s.state.customPairs) ? s.state.customPairs : [];
    const deck = [...custom, ...base];
    s.state.totalRounds = Math.min(6, deck.length);
    return deck.slice(0, s.state.totalRounds);
  }

  buildLoveWheelWedges(s) {
    const lvl = getFlirtyLevelPrompts(s);
    const base = LOVE_WHEEL_WEDGES[lvl] || LOVE_WHEEL_WEDGES.cute;
    const custom = Array.isArray(s.state.customChallenges) ? s.state.customChallenges : [];
    const combined = [...custom, ...base].slice(0, 8);
    while (combined.length < 8) combined.push(base[combined.length % base.length]);
    return combined;
  }

  buildSecretDesiresDeck(s) {
    const lvl = getFlirtyLevelPrompts(s);
    const base = SECRET_DESIRES_BANK[lvl] || SECRET_DESIRES_BANK.cute;
    const custom = Array.isArray(s.state.customDesires) ? s.state.customDesires : [];
    return [...custom, ...base].slice(0, 10);
  }

  buildPickACardDeck(s) {
    const lvl = getFlirtyLevelPrompts(s);
    const base = PICK_A_CARD_BANK[lvl] || PICK_A_CARD_BANK.cute;
    const custom = Array.isArray(s.state.customCards) ? s.state.customCards : [];
    const deck = [...custom, ...base].slice(0, 6);
    s.state.totalRounds = deck.length;
    return deck;
  }

  buildHowRomanticDeck(s) {
    const lvl = getFlirtyLevelPrompts(s);
    const base = HOW_ROMANTIC_BANK[lvl] || HOW_ROMANTIC_BANK.cute;
    return base.slice(0, 4);
  }

  recordHistory(s, resultLabel, now = Date.now()) {
    if (!s || this.history.some((h) => h.sessionId === s.id)) return;
    this.history.unshift({
      id: `gh_${s.id}`,
      sessionId: s.id,
      gameType: s.gameType,
      title: s.title,
      category: s.category,
      scores: { ...s.state.scores },
      winnerId: s.state.winnerId || null,
      resultLabel: clampText(resultLabel || s.state.summaryText || "Completed", 120),
      completedAt: now
    });
    this.history = this.history.slice(0, 60);
  }

  finalizeSession(s, resultLabel, winnerId = null, now = Date.now()) {
    s.status = "completed";
    s.updatedAt = now;
    s.state.phase = "finished";
    s.state.winnerId = winnerId;
    s.state.summaryText = resultLabel;
    this.recordHistory(s, resultLabel, now);
  }

  applyAction({ sessionId, playerId, actionType, payload = {}, actionId = "", now = Date.now() }) {
    this.expireStaleSessions(now);
    const s = this.sessions.get(sessionId);
    if (!s) return { ok: false, error: "Game session not found." };
    if (playerId !== s.hostId && playerId !== s.guestId) {
      return { ok: false, error: "Unauthorized player for this session." };
    }
    if (s.status === "expired") {
      return { ok: false, error: "This session has expired." };
    }
    if (actionId) {
      if (!Array.isArray(s.processedActionIds)) s.processedActionIds = [];
      if (s.processedActionIds.includes(actionId)) {
        return { ok: true, duplicate: true, session: s };
      }
      s.processedActionIds.push(actionId);
      if (s.processedActionIds.length > 300) s.processedActionIds = s.processedActionIds.slice(-200);
    }

    const otherId = playerId === s.hostId ? s.guestId : s.hostId;
    const st = s.state;

    // Allow ending an active/invited session anytime
    if (actionType === "end-session") {
      if (s.status === "completed" || s.status === "ended") {
        return { ok: true, session: s };
      }
      s.status = "ended";
      s.updatedAt = now;
      st.phase = "finished";
      st.summaryText = "Session ended gracefully.";
      this.recordHistory(s, st.summaryText, now);
      return { ok: true, session: s };
    }

    if (s.status !== "active") {
      return { ok: false, error: `Cannot modify session in state '${s.status}'.` };
    }

    s.updatedAt = now;

    // Mutual Flirty consent & mid-game intensity controls
    if (s.category === "flirty") {
      if (actionType === "flirty-consent") {
        const chosen = FLIRTY_LEVELS.includes(payload.intensity) ? payload.intensity : st.intensity;
        st.intensityConsent[playerId] = chosen;
        const c1 = st.intensityConsent[s.hostId];
        const c2 = st.intensityConsent[s.guestId];
        if (c1 && c2) {
          // Always honour the gentler/lower mutually agreed intensity if partners chose differently!
          const finalIdx = Math.min(FLIRTY_LEVELS.indexOf(c1), FLIRTY_LEVELS.indexOf(c2));
          st.intensity = FLIRTY_LEVELS[Math.max(0, finalIdx)];
          if (s.gameType === "truth-or-dare") st.phase = "choose-kind";
          else if (s.gameType === "would-you-rather") {
            st.prompts = this.buildWouldYouRatherDeck(s);
            st.phase = "submit";
          } else if (s.gameType === "love-wheel") {
            st.wedges = this.buildLoveWheelWedges(s);
            st.phase = "spin";
          } else if (s.gameType === "secret-desires") {
            st.prompts = this.buildSecretDesiresDeck(s);
            st.phase = "select";
          } else if (s.gameType === "pick-a-card") {
            st.cards = this.buildPickACardDeck(s);
            st.phase = "pick";
          } else if (s.gameType === "how-romantic") {
            st.prompts = this.buildHowRomanticDeck(s);
            st.phase = "submit";
          }
        }
        return { ok: true, session: s };
      }
      if (actionType === "change-intensity") {
        const requested = FLIRTY_LEVELS.includes(payload.intensity) ? payload.intensity : "cute";
        // Lowering intensity takes effect immediately without forcing partner; raising requires mutual consent
        const curIdx = FLIRTY_LEVELS.indexOf(st.intensity);
        const reqIdx = FLIRTY_LEVELS.indexOf(requested);
        if (reqIdx <= curIdx) {
          st.intensity = requested;
          st.intensityConsent[s.hostId] = requested;
          st.intensityConsent[s.guestId] = requested;
          if (s.gameType === "love-wheel") st.wedges = this.buildLoveWheelWedges(s);
        } else {
          st.intensityConsent = { [playerId]: requested, [otherId]: null };
          st.phase = "consent";
        }
        return { ok: true, session: s };
      }
    }

    switch (s.gameType) {
      case "know-me":
        return this.stepKnowMe(s, playerId, otherId, actionType, payload, now);
      case "this-or-that":
        return this.stepChoiceMatch(s, playerId, otherId, actionType, payload, now);
      case "truth-time":
        return this.stepTruthTime(s, playerId, otherId, actionType, payload, now);
      case "emoji-story":
        return this.stepEmojiStory(s, playerId, otherId, actionType, payload, now);
      case "complete-sentence":
        return this.stepCompleteSentence(s, playerId, otherId, actionType, payload, now);
      case "tic-tac-toe":
        return this.stepTicTacToe(s, playerId, otherId, actionType, payload, now);
      case "rps":
        return this.stepRps(s, playerId, otherId, actionType, payload, now);
      case "guess-word":
        return this.stepGuessWord(s, playerId, otherId, actionType, payload, now);
      case "draw-guess":
        return this.stepDrawGuess(s, playerId, otherId, actionType, payload, now);
      case "couple-trivia":
        return this.stepCoupleTrivia(s, playerId, otherId, actionType, payload, now);
      case "truth-or-dare":
        return this.stepTruthOrDare(s, playerId, otherId, actionType, payload, now);
      case "would-you-rather":
        return this.stepChoiceMatch(s, playerId, otherId, actionType, payload, now);
      case "love-wheel":
        return this.stepLoveWheel(s, playerId, otherId, actionType, payload, now);
      case "secret-desires":
        return this.stepSecretDesires(s, playerId, otherId, actionType, payload, now);
      case "pick-a-card":
        return this.stepPickACard(s, playerId, otherId, actionType, payload, now);
      case "how-romantic":
        return this.stepHowRomantic(s, playerId, otherId, actionType, payload, now);
      default:
        return { ok: false, error: "Unsupported game." };
    }
  }

  stepKnowMe(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (act === "submit") {
      if (st.phase !== "submit") return { ok: false, error: "Round already revealed." };
      if (st.submissions[pid]) return { ok: false, error: "Already submitted this round." };
      const selfAnswer = clampText(payload.selfAnswer, 140);
      const guessAnswer = clampText(payload.guessAnswer, 140);
      if (!selfAnswer || !guessAnswer) return { ok: false, error: "Provide both your answer and your guess." };
      st.submissions[pid] = { selfAnswer, guessAnswer };
      if (st.submissions[s.hostId] && st.submissions[s.guestId]) {
        st.phase = "revealed";
        const aSub = st.submissions[s.hostId];
        const bSub = st.submissions[s.guestId];
        const aExact = normalizeAnswer(aSub.guessAnswer) === normalizeAnswer(bSub.selfAnswer);
        const bExact = normalizeAnswer(bSub.guessAnswer) === normalizeAnswer(aSub.selfAnswer);
        if (aExact) st.scores[s.hostId] += 10;
        if (bExact) st.scores[s.guestId] += 10;
        st.exactMatches = { [s.hostId]: aExact, [s.guestId]: bExact };
        st.manualMatched = { [s.hostId]: false, [s.guestId]: false };
      }
      return { ok: true, session: s };
    }
    if (act === "agree-match") {
      if (st.phase !== "revealed") return { ok: false, error: "Wait for answers to reveal." };
      // Only the subject (`pid`) can confirm that `otherId`'s guess closely matched `pid`'s truth
      if (!st.exactMatches?.[otherId] && !st.manualMatched[otherId]) {
        st.manualMatched[otherId] = true;
        st.scores[otherId] += 10;
      }
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal current round first." };
      const curQ = st.prompts[st.round - 1];
      st.history.push({ round: st.round, q: curQ?.q, submissions: { ...st.submissions } });
      if (st.round >= st.totalRounds) {
        const maxPossible = st.totalRounds * 20;
        const combined = (st.scores[s.hostId] || 0) + (st.scores[s.guestId] || 0);
        const pct = maxPossible > 0 ? Math.min(100, Math.round((combined / maxPossible) * 100)) : 100;
        this.finalizeSession(s, `You know each other ${pct}% ❤️`, null, now);
      } else {
        st.round += 1;
        st.submissions = {};
        st.exactMatches = {};
        st.manualMatched = { [s.hostId]: false, [s.guestId]: false };
        st.phase = "submit";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepChoiceMatch(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    if (act === "select") {
      if (st.phase !== "submit") return { ok: false, error: "Round already revealed." };
      if (st.submissions[pid]) return { ok: false, error: "Choice already locked." };
      const choice = payload.choice === "a" || payload.choice === "b" ? payload.choice : "";
      if (!choice) return { ok: false, error: "Invalid choice." };
      st.submissions[pid] = choice;
      if (st.submissions[s.hostId] && st.submissions[s.guestId]) {
        st.phase = "revealed";
        const matched = st.submissions[s.hostId] === st.submissions[s.guestId];
        st.lastMatched = matched;
        if (matched) {
          st.matchCount += 1;
          st.scores[s.hostId] += 10;
          st.scores[s.guestId] += 10;
        }
      }
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Both partners must answer first." };
      const item = st.prompts[st.round - 1];
      st.history.push({ round: st.round, item, submissions: { ...st.submissions }, matched: st.lastMatched });
      if (st.round >= st.totalRounds) {
        const pct = st.totalRounds > 0 ? Math.round((st.matchCount / st.totalRounds) * 100) : 100;
        this.finalizeSession(s, `${pct}% in sync (${st.matchCount}/${st.totalRounds} matches) ❤️`, null, now);
      } else {
        st.round += 1;
        st.submissions = {};
        st.lastMatched = false;
        st.phase = "submit";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepTruthTime(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (act === "toggle-fav") {
      const idx = st.round - 1;
      if (!st.favourites.includes(idx)) st.favourites.push(idx);
      else st.favourites = st.favourites.filter((x) => x !== idx);
      return { ok: true, session: s };
    }
    if (pid !== st.turnPlayerId) return { ok: false, error: "Not your turn." };
    if (act === "answer" || act === "skip") {
      const text = act === "skip" ? "(Skipped gracefully)" : clampText(payload.text, 500);
      const voice = act === "answer" && payload.voice && typeof payload.voice === "string" && payload.voice.startsWith("data:audio/")
        ? payload.voice.slice(0, 450000)
        : null;
      if (act === "answer" && !text && !voice) return { ok: false, error: "Enter a response or voice note." };
      const qObj = st.prompts[st.round - 1];
      st.history.push({
        round: st.round,
        playerId: pid,
        question: qObj?.q || "",
        answer: text,
        voice,
        skipped: act === "skip"
      });
      if (st.round >= st.totalRounds) {
        this.finalizeSession(s, `${st.history.filter((h) => !h.skipped).length} heartfelt truths shared ❤️`, null, now);
      } else {
        st.round += 1;
        st.turnPlayerId = otherId;
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepEmojiStory(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (act === "compose") {
      if (pid !== st.describerId || st.phase !== "compose") return { ok: false, error: "Not describer turn." };
      const emojis = clampText(payload.emojis, 120);
      const secretMeaning = clampText(payload.meaning, 180);
      if (!isEmojiOnlyText(emojis)) return { ok: false, error: "Please use only emojis in the story field." };
      if (!secretMeaning) return { ok: false, error: "Enter the hidden meaning so your partner can guess." };
      st.emojis = emojis;
      st.secretMeaning = secretMeaning;
      st.hintText = clampText(payload.hint || "", 100);
      st.phase = "guess";
      return { ok: true, session: s };
    }
    if (act === "guess") {
      if (pid !== st.guesserId || st.phase !== "guess") return { ok: false, error: "Cannot guess right now." };
      const guess = clampText(payload.guess, 180);
      if (!guess) return { ok: false, error: "Type a guess." };
      st.guesses.push({ playerId: pid, text: guess });
      return { ok: true, session: s };
    }
    if (act === "reveal") {
      if (pid !== st.describerId || st.phase !== "guess") return { ok: false, error: "Only the story creator can reveal." };
      const guessedCorrectly = Boolean(payload.matched);
      if (guessedCorrectly) st.scores[st.guesserId] += 10;
      st.phase = "revealed";
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal meaning first." };
      st.history.push({ round: st.round, emojis: st.emojis, meaning: st.secretMeaning, guesses: st.guesses });
      if (st.round >= st.totalRounds) {
        this.finalizeSession(s, `${st.totalRounds} emoji memories shared ❤️`, null, now);
      } else {
        st.round += 1;
        const prevDesc = st.describerId;
        st.describerId = st.guesserId;
        st.guesserId = prevDesc;
        st.emojis = "";
        st.secretMeaning = "";
        st.hintText = "";
        st.guesses = [];
        st.phase = "compose";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepCompleteSentence(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    if (act === "submit") {
      if (st.phase !== "submit") return { ok: false, error: "Already revealed." };
      if (st.submissions[pid]) return { ok: false, error: "Already submitted." };
      const text = clampText(payload.text, 240);
      if (!text) return { ok: false, error: "Complete the sentence first." };
      st.submissions[pid] = text;
      if (st.submissions[s.hostId] && st.submissions[s.guestId]) {
        st.phase = "revealed";
        st.scores[s.hostId] += 5;
        st.scores[s.guestId] += 5;
      }
      return { ok: true, session: s };
    }
    if (act === "consent-memory") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal first." };
      if (!st.memorySaveConsent[st.round]) st.memorySaveConsent[st.round] = {};
      st.memorySaveConsent[st.round][pid] = Boolean(payload.agree);
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Both partners must submit first." };
      const prompt = st.prompts[st.round - 1];
      st.history.push({ round: st.round, stem: prompt?.stem, submissions: { ...st.submissions } });
      if (st.round >= st.totalRounds) {
        this.finalizeSession(s, `Completed ${st.totalRounds} romantic sentences together ❤️`, null, now);
      } else {
        st.round += 1;
        st.submissions = {};
        st.phase = "submit";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepTicTacToe(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (act === "move") {
      if (st.phase !== "playing") return { ok: false, error: "Round already ended." };
      if (pid !== st.turnPlayerId) return { ok: false, error: "It is not your turn." };
      const idx = Number(payload.cell);
      if (!Number.isInteger(idx) || idx < 0 || idx > 8) return { ok: false, error: "Invalid board cell." };
      if (st.board[idx] !== null) return { ok: false, error: "Cell is already occupied." };

      const mark = st.marks[pid];
      st.board[idx] = mark;
      const result = checkTicTacToeWinner(st.board);
      if (result) {
        st.winLine = result.winLine;
        st.phase = "round-end";
        if (result.winnerMark === "draw") {
          st.roundWinnerId = null;
        } else {
          const wId = result.winnerMark === st.marks[s.hostId] ? s.hostId : s.guestId;
          st.roundWinnerId = wId;
          st.scores[wId] += 1;
        }
        const needed = Math.ceil(st.bestOf / 2);
        const matchDone =
          st.bestOf === 1 ||
          st.scores[s.hostId] >= needed ||
          st.scores[s.guestId] >= needed ||
          st.round >= st.bestOf;
        if (matchDone) {
          const finalWinner =
            st.scores[s.hostId] > st.scores[s.guestId]
              ? s.hostId
              : st.scores[s.guestId] > st.scores[s.hostId]
                ? s.guestId
                : null;
          const label = finalWinner
            ? `${this.couple?.names?.[finalWinner] || "Winner"} won (${st.scores[s.hostId]}–${st.scores[s.guestId]})`
            : `Draw (${st.scores[s.hostId]}–${st.scores[s.guestId]})`;
          this.finalizeSession(s, label, finalWinner, now);
        }
      } else {
        st.turnPlayerId = otherId;
      }
      return { ok: true, session: s };
    }
    if (act === "next-round") {
      if (st.phase !== "round-end") return { ok: false, error: "Round still in progress." };
      st.round += 1;
      st.board = Array(9).fill(null);
      st.winLine = null;
      st.roundWinnerId = null;
      // Swap X and O fairly each round
      const hostWasX = st.marks[s.hostId] === "X";
      st.marks = { [s.hostId]: hostWasX ? "O" : "X", [s.guestId]: hostWasX ? "X" : "O" };
      st.turnPlayerId = hostWasX ? s.guestId : s.hostId;
      st.phase = "playing";
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepRps(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    if (act === "choose") {
      if (st.phase !== "choose") return { ok: false, error: "Round already revealed." };
      if (st.submissions[pid]) return { ok: false, error: "Already locked in." };
      if (!["rock", "paper", "scissors"].includes(payload.choice)) return { ok: false, error: "Invalid move." };
      st.submissions[pid] = payload.choice;
      if (st.submissions[s.hostId] && st.submissions[s.guestId]) {
        st.phase = "revealed";
        const res = evalRps(st.submissions[s.hostId], st.submissions[s.guestId]);
        if (res === "p1") {
          st.scores[s.hostId] += 1;
          st.roundWinnerId = s.hostId;
        } else if (res === "p2") {
          st.scores[s.guestId] += 1;
          st.roundWinnerId = s.guestId;
        } else {
          st.roundWinnerId = null;
        }
        const needed = Math.ceil(st.bestOf / 2);
        if (st.scores[s.hostId] >= needed || st.scores[s.guestId] >= needed || st.round >= st.bestOf) {
          const finalW =
            st.scores[s.hostId] > st.scores[s.guestId]
              ? s.hostId
              : st.scores[s.guestId] > st.scores[s.hostId]
                ? s.guestId
                : null;
          st.history.push({ round: st.round, submissions: { ...st.submissions }, winnerId: st.roundWinnerId });
          const label = finalW
            ? `${this.couple?.names?.[finalW] || "Winner"} won (${st.scores[s.hostId]}–${st.scores[s.guestId]})`
            : `Tied (${st.scores[s.hostId]}–${st.scores[s.guestId]})`;
          this.finalizeSession(s, label, finalW, now);
        }
      }
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Submit choices first." };
      st.history.push({ round: st.round, submissions: { ...st.submissions }, winnerId: st.roundWinnerId });
      st.round += 1;
      st.submissions = {};
      st.roundWinnerId = null;
      st.phase = "choose";
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepGuessWord(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    if (act === "clue") {
      if (pid !== st.clueGiverId || st.phase !== "playing") return { ok: false, error: "Only clue giver can post hints." };
      const clue = clampText(payload.clue, 120);
      if (!clue) return { ok: false, error: "Enter a clue." };
      if (clue.toLowerCase().includes(st.secretWord.toLowerCase())) {
        return { ok: false, error: "Clue cannot contain the secret word!" };
      }
      st.clues.push(clue);
      return { ok: true, session: s };
    }
    if (act === "hint-letter") {
      if (st.phase !== "playing") return { ok: false, error: "Round already revealed." };
      if (st.revealedLetters < st.secretWord.length) {
        st.revealedLetters += 1;
        st.hintRevealedText = st.secretWord
          .split("")
          .map((ch, idx) => (ch === " " ? " " : idx < st.revealedLetters ? ch : "•"))
          .join("");
      }
      return { ok: true, session: s };
    }
    if (act === "guess") {
      if (pid !== st.guesserId || st.phase !== "playing") return { ok: false, error: "Wait for reveal or role." };
      if (now - st.roundStartedAt > st.roundDurationMs + 2500) {
        st.phase = "revealed";
        return { ok: true, session: s };
      }
      const guess = clampText(payload.guess, 60);
      if (!guess) return { ok: false, error: "Type your guess." };
      const correct = normalizeAnswer(guess) === normalizeAnswer(st.secretWord);
      st.guesses.push({ text: guess, correct });
      if (correct) {
        const pts = Math.max(4, 10 - st.revealedLetters * 2);
        st.scores[st.guesserId] += pts;
        st.scores[st.clueGiverId] += 5;
        st.phase = "revealed";
      }
      return { ok: true, session: s };
    }
    if (act === "skip-word" || act === "timeout") {
      if (st.phase !== "playing") return { ok: true, session: s };
      st.phase = "revealed";
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal current word first." };
      st.history.push({ round: st.round, word: st.secretWord, guesses: st.guesses.slice(-6) });
      if (st.round >= st.totalRounds) {
        const w = st.scores[s.hostId] > st.scores[s.guestId] ? s.hostId : st.scores[s.guestId] > st.scores[s.hostId] ? s.guestId : null;
        this.finalizeSession(s, `Final score ${st.scores[s.hostId]}–${st.scores[s.guestId]}`, w, now);
      } else {
        st.round += 1;
        const pool = st.wordPool || GUESS_WORDS;
        const nextWord = pool[csprngInt(pool.length)];
        const prevClue = st.clueGiverId;
        st.clueGiverId = st.guesserId;
        st.guesserId = prevClue;
        st.secretWord = nextWord.word;
        st.wordCategory = nextWord.cat;
        st.builtInHint = nextWord.hint || "";
        st.clues = [];
        st.guesses = [];
        st.revealedLetters = 0;
        st.hintRevealedText = "";
        st.roundStartedAt = now;
        st.phase = "playing";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepDrawGuess(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    if (act === "stroke-add") {
      if (pid !== st.drawerId || st.phase !== "drawing") return { ok: false, error: "Only drawer can draw." };
      const stroke = payload.stroke;
      if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) return { ok: false, error: "Empty stroke." };
      const sanitizedStroke = {
        id: clampText(stroke.id || `st_${now}`, 40),
        color: clampText(stroke.color || "#ffffff", 20),
        width: Math.max(1, Math.min(32, Number(stroke.width || 4))),
        erase: Boolean(stroke.erase),
        points: stroke.points.slice(0, 600).map((pt) => ({
          x: Math.max(0, Math.min(1, Number(pt.x || 0))),
          y: Math.max(0, Math.min(1, Number(pt.y || 0)))
        }))
      };
      st.strokes.push(sanitizedStroke);
      if (st.strokes.length > 400) st.strokes = st.strokes.slice(-300);
      st.undoneStrokes = [];
      return { ok: true, session: s };
    }
    if (act === "stroke-undo") {
      if (pid !== st.drawerId || st.phase !== "drawing") return { ok: false, error: "Only drawer can undo." };
      const last = st.strokes.pop();
      if (last) st.undoneStrokes.push(last);
      return { ok: true, session: s };
    }
    if (act === "stroke-redo") {
      if (pid !== st.drawerId || st.phase !== "drawing") return { ok: false, error: "Only drawer can redo." };
      const redone = st.undoneStrokes.pop();
      if (redone) st.strokes.push(redone);
      return { ok: true, session: s };
    }
    if (act === "canvas-clear") {
      if (pid !== st.drawerId || st.phase !== "drawing") return { ok: false, error: "Only drawer can clear." };
      st.strokes = [];
      st.undoneStrokes = [];
      return { ok: true, session: s };
    }
    if (act === "hint") {
      if (st.phase !== "drawing") return { ok: false, error: "Round already revealed." };
      st.hintRevealed = true;
      st.hintPattern = `${st.secretWord[0]}${"•".repeat(Math.max(1, st.secretWord.length - 1))} (${st.secretWord.length} chars)`;
      return { ok: true, session: s };
    }
    if (act === "guess") {
      if (pid !== st.guesserId || st.phase !== "drawing") return { ok: false, error: "Wait for reveal." };
      const guess = clampText(payload.guess, 60);
      if (!guess) return { ok: false, error: "Enter a guess." };
      const correct = normalizeAnswer(guess) === normalizeAnswer(st.secretWord);
      st.guesses.push({ text: guess, correct });
      if (correct) {
        st.scores[st.guesserId] += st.hintRevealed ? 8 : 10;
        st.scores[st.drawerId] += 8;
        st.phase = "revealed";
      }
      return { ok: true, session: s };
    }
    if (act === "reveal" || act === "timeout") {
      if (st.phase !== "drawing") return { ok: true, session: s };
      st.phase = "revealed";
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal current drawing first." };
      st.history.push({ round: st.round, word: st.secretWord, guessed: st.guesses.some((g) => g.correct) });
      if (st.round >= st.totalRounds) {
        const w = st.scores[s.hostId] > st.scores[s.guestId] ? s.hostId : st.scores[s.guestId] > st.scores[s.hostId] ? s.guestId : null;
        this.finalizeSession(s, `Draw & Guess Score ${st.scores[s.hostId]}–${st.scores[s.guestId]}`, w, now);
      } else {
        st.round += 1;
        const pool = st.wordPool || DRAW_WORDS;
        const nextWord = pool[csprngInt(pool.length)];
        const prevDrawer = st.drawerId;
        st.drawerId = st.guesserId;
        st.guesserId = prevDrawer;
        st.secretWord = nextWord.word;
        st.wordCategory = nextWord.cat;
        st.strokes = [];
        st.undoneStrokes = [];
        st.guesses = [];
        st.hintRevealed = false;
        st.hintPattern = "";
        st.roundStartedAt = now;
        st.phase = "drawing";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepCoupleTrivia(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    const q = st.questions[st.round - 1];
    if (!q) return { ok: false, error: "No active question." };

    const evaluateTriviaRound = () => {
      st.phase = "revealed";
      for (const p of [s.hostId, s.guestId]) {
        const sub = st.submissions[p];
        if (sub && sub.optionIdx === q.correct) {
          st.streaks[p] = (st.streaks[p] || 0) + 1;
          st.scores[p] += 10 + Math.min(5, (st.streaks[p] - 1) * 2);
        } else {
          st.streaks[p] = 0;
        }
      }
    };

    if (act === "answer") {
      if (st.phase !== "question") return { ok: false, error: "Question already revealed." };
      if (st.submissions[pid] !== undefined) return { ok: false, error: "Already answered." };
      const optionIdx = Number(payload.optionIdx);
      if (!Number.isInteger(optionIdx) || optionIdx < 0 || optionIdx >= q.options.length) {
        return { ok: false, error: "Invalid option." };
      }
      st.submissions[pid] = { optionIdx, ts: now };
      if (st.submissions[s.hostId] !== undefined && st.submissions[s.guestId] !== undefined) {
        evaluateTriviaRound();
      }
      return { ok: true, session: s };
    }
    if (act === "timeout") {
      if (st.phase === "question" && now - st.roundStartedAt >= st.roundDurationMs - 1000) {
        evaluateTriviaRound();
      }
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal current question first." };
      st.history.push({ round: st.round, q: q.q, correct: q.correct, submissions: { ...st.submissions } });
      if (st.round >= st.totalRounds) {
        const w = st.scores[s.hostId] > st.scores[s.guestId] ? s.hostId : st.scores[s.guestId] > st.scores[s.hostId] ? s.guestId : null;
        this.finalizeSession(s, `Trivia Final ${st.scores[s.hostId]}–${st.scores[s.guestId]}`, w, now);
      } else {
        st.round += 1;
        st.submissions = {};
        st.roundStartedAt = now;
        st.phase = "question";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepTruthOrDare(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (pid !== st.turnPlayerId) return { ok: false, error: "Not your turn." };
    const lvl = getFlirtyLevelPrompts(s);
    const bank = TRUTH_OR_DARE_PROMPTS[lvl] || TRUTH_OR_DARE_PROMPTS.cute;

    if (act === "pick-kind") {
      if (st.phase !== "choose-kind") return { ok: false, error: "Finish or skip current prompt first." };
      const kind = payload.kind === "dare" ? "dare" : "truth";
      const pool = kind === "dare"
        ? [...(st.customDares || []), ...bank.dares]
        : [...(st.customTruths || []), ...bank.truths];
      st.choiceKind = kind;
      st.currentPrompt = pool[csprngInt(pool.length)];
      st.phase = "respond";
      return { ok: true, session: s };
    }
    if (act === "complete" || act === "skip") {
      if (st.phase !== "respond") return { ok: false, error: "Pick Truth or Dare first." };
      const response = act === "skip" ? "(Passed gracefully)" : clampText(payload.text || "Completed!", 400);
      st.history.push({
        round: st.round,
        playerId: pid,
        kind: st.choiceKind,
        prompt: st.currentPrompt,
        response,
        skipped: act === "skip"
      });
      if (st.round >= st.totalRounds) {
        this.finalizeSession(s, `${st.history.filter((h) => !h.skipped).length} Truth & Dares played 😏`, null, now);
      } else {
        st.round += 1;
        st.turnPlayerId = otherId;
        st.choiceKind = null;
        st.currentPrompt = "";
        st.phase = "choose-kind";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepLoveWheel(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (pid !== st.turnPlayerId) return { ok: false, error: "Not your turn to spin." };
    if (act === "spin") {
      if (st.phase !== "spin") return { ok: false, error: "Finish or pass current challenge first." };
      const wedges = Array.isArray(st.wedges) && st.wedges.length ? st.wedges : this.buildLoveWheelWedges(s);
      st.wedges = wedges;
      const idx = csprngInt(wedges.length);
      st.wheelIndex = idx;
      st.spinSerial = (st.spinSerial || 0) + 1;
      st.currentChallenge = wedges[idx];
      st.phase = "challenge";
      return { ok: true, session: s };
    }
    if (act === "complete" || act === "skip") {
      if (st.phase !== "challenge") return { ok: false, error: "Spin the wheel first." };
      st.history.push({
        round: st.round,
        playerId: pid,
        challenge: st.currentChallenge,
        note: act === "skip" ? "(Skipped gracefully)" : clampText(payload.text || "Done ❤️", 300),
        skipped: act === "skip"
      });
      if (st.round >= st.totalRounds) {
        this.finalizeSession(s, `${st.totalRounds} Love Wheel spins completed ❤️`, null, now);
      } else {
        st.round += 1;
        st.turnPlayerId = otherId;
        st.currentChallenge = null;
        st.phase = "spin";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepSecretDesires(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    if (act === "submit") {
      if (st.phase !== "select") return { ok: false, error: "Desires already revealed." };
      if (st.submissions[pid]) return { ok: false, error: "Already submitted." };
      const raw = Array.isArray(payload.selectedIndices) ? payload.selectedIndices : [];
      const maxIdx = (st.prompts || []).length - 1;
      const cleanIdx = Array.from(new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= maxIdx)));
      st.submissions[pid] = cleanIdx;
      if (st.submissions[s.hostId] && st.submissions[s.guestId]) {
        const aSet = new Set(st.submissions[s.hostId]);
        st.mutualMatches = st.submissions[s.guestId].filter((idx) => aSet.has(idx));
        st.phase = "revealed";
      }
      return { ok: true, session: s };
    }
    if (act === "consent-bucket") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal first." };
      st.bucketConsent[pid] = Boolean(payload.agree);
      return { ok: true, session: s };
    }
    if (act === "finish") {
      if (st.phase !== "revealed") return { ok: false, error: "Submit selections first." };
      const cnt = (st.mutualMatches || []).length;
      this.finalizeSession(s, `${cnt} mutual secret desires discovered ❤️`, null, now);
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepPickACard(s, pid, otherId, act, payload, now) {
    const st = s.state;
    if (pid !== st.turnPlayerId) return { ok: false, error: "Wait for partner's turn." };
    if (act === "pick") {
      if (st.phase !== "pick") return { ok: false, error: "Complete or pass the open card first." };
      const idx = Number(payload.cardIndex);
      const cards = st.cards || [];
      if (!Number.isInteger(idx) || idx < 0 || idx >= cards.length || st.pickedIndices.includes(idx)) {
        return { ok: false, error: "Invalid or already picked card." };
      }
      st.pickedIndices.push(idx);
      st.activeCardIndex = idx;
      st.activePrompt = cards[idx];
      st.phase = "respond";
      return { ok: true, session: s };
    }
    if (act === "complete" || act === "skip") {
      if (st.phase !== "respond") return { ok: false, error: "Pick a card first." };
      st.history.push({
        round: st.round,
        playerId: pid,
        prompt: st.activePrompt,
        response: act === "skip" ? "(Passed gracefully)" : clampText(payload.text || "Shared!", 350),
        skipped: act === "skip"
      });
      if (st.pickedIndices.length >= (st.cards || []).length || st.round >= st.totalRounds) {
        this.finalizeSession(s, `Picked ${st.pickedIndices.length} cards together ❤️`, null, now);
      } else {
        st.round += 1;
        st.turnPlayerId = otherId;
        st.activeCardIndex = null;
        st.activePrompt = "";
        st.phase = "pick";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  stepHowRomantic(s, pid, _otherId, act, payload, now) {
    const st = s.state;
    const cur = st.prompts?.[st.round - 1];
    if (!cur) return { ok: false, error: "No active scenario." };
    if (act === "submit") {
      if (st.phase !== "submit") return { ok: false, error: "Already revealed." };
      if (st.submissions[pid]) return { ok: false, error: "Already submitted." };
      const selfOpt = Number(payload.selfOpt);
      const predictOpt = Number(payload.predictOpt);
      if (
        !Number.isInteger(selfOpt) || selfOpt < 0 || selfOpt >= cur.options.length ||
        !Number.isInteger(predictOpt) || predictOpt < 0 || predictOpt >= cur.options.length
      ) {
        return { ok: false, error: "Select both your choice and prediction." };
      }
      st.submissions[pid] = { selfOpt, predictOpt };
      if (st.submissions[s.hostId] && st.submissions[s.guestId]) {
        st.phase = "revealed";
        if (st.submissions[s.hostId].predictOpt === st.submissions[s.guestId].selfOpt) {
          st.scores[s.hostId] += 10;
        }
        if (st.submissions[s.guestId].predictOpt === st.submissions[s.hostId].selfOpt) {
          st.scores[s.guestId] += 10;
        }
      }
      return { ok: true, session: s };
    }
    if (act === "next") {
      if (st.phase !== "revealed") return { ok: false, error: "Reveal first." };
      st.history.push({ round: st.round, q: cur.q, submissions: { ...st.submissions } });
      if (st.round >= st.totalRounds) {
        const totalPossible = st.totalRounds * 20;
        const pct = totalPossible > 0 ? Math.min(100, Math.round(((st.scores[s.hostId] + st.scores[s.guestId]) / totalPossible) * 100)) : 100;
        this.finalizeSession(s, `Romance match: ${pct}% ❤️`, null, now);
      } else {
        st.round += 1;
        st.submissions = {};
        st.phase = "submit";
      }
      return { ok: true, session: s };
    }
    return { ok: false, error: "Invalid action." };
  }

  rematch({ oldSessionId, hostId, now = Date.now() }) {
    const old = this.sessions.get(oldSessionId);
    if (!old) return { ok: false, error: "Previous session not found." };
    if (old.hostId !== hostId && old.guestId !== hostId) return { ok: false, error: "Unauthorized." };
    return this.createInvite({
      hostId,
      gameType: old.gameType,
      settings: old.state?.settings || {},
      now
    });
  }

  toggleFavourite({ playerId, gameType }) {
    if (!GAME_DEFS[gameType]) return { ok: false, error: "Unknown game." };
    if (!this.prefs[playerId]) this.prefs[playerId] = { favourites: [] };
    const favs = this.prefs[playerId].favourites;
    if (favs.includes(gameType)) {
      this.prefs[playerId].favourites = favs.filter((g) => g !== gameType);
    } else {
      this.prefs[playerId].favourites.push(gameType);
    }
    return { ok: true, prefs: this.prefs[playerId] };
  }
}

export async function verifyGameAuthProof({ roomHash, playerId, partnerId, nonce, ecdsaPubJwk, sigB64 }) {
  try {
    if (!ecdsaPubJwk || !sigB64 || !nonce) return false;
    const canon = `${ecdsaPubJwk.crv}:${ecdsaPubJwk.x}:${ecdsaPubJwk.y}`;
    const fpBuf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon));
    const fpHex = Array.from(new Uint8Array(fpBuf), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 8).toUpperCase();
    if (`gp_${fpHex}` !== playerId) return false;

    const pubKey = await crypto.subtle.importKey(
      "jwk",
      ecdsaPubJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );
    const sigBin = atob(sigB64);
    const sigBytes = new Uint8Array(sigBin.length);
    for (let i = 0; i < sigBin.length; i++) sigBytes[i] = sigBin.charCodeAt(i);
    const payload = new TextEncoder().encode(`hussh-game-auth-v1:${roomHash}:${playerId}:${partnerId}:${nonce}`);
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pubKey, sigBytes, payload);
  } catch {
    return false;
  }
}
