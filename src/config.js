// SKYSHOT tuning. Every gameplay number lives here so booth staff can tweak
// difficulty or round length without touching game logic.
export const CONFIG = {
  roundSeconds: 45,          // short rounds keep the booth line moving
  overtimeSeconds: 10,       // last N seconds score double
  countdownSeconds: 3,
  finalTickSeconds: 5,       // audible ticks in the last N seconds

  critRatio: 0.38,           // fraction of target radius that counts as a crit
  quickWindow: 0.5,          // hits faster than this (seconds) get the QUICK bonus
  quickBonus: 1.25,

  maxCombo: 5,               // highest multiplier
  hitsPerComboStep: 4,       // consecutive hits needed per multiplier step

  points: {
    body: 100,
    crit: 175,
    decoyPenalty: 250,
  },

  spawn: {
    startInterval: 0.85,     // seconds between spawns at round start
    endInterval: 0.36,       // ...and at round end
    startLife: 1.9,          // seconds a drone stays before escaping
    endLife: 0.95,
    startRadius: 48,         // px at reference resolution (scaled to screen)
    endRadius: 30,
    maxDrift: 70,            // px/s drift speed reached by round end
    startMaxAlive: 3,
    endMaxAlive: 5,
    decoyChance: 0.14,
  },

  leaderboardSize: 10,
  resultsAutoAdvance: 9,     // seconds before results move on by themselves
  entryIdleConfirm: 25,      // seconds before initials auto-submit
  idleResetSeconds: 15,      // leaderboard returns to attract mode after this
  attractPanelSeconds: 7,    // attract mode swaps title/leaderboard this often

  // Operator panel (Shift+O). Staff can change these at the booth; choices
  // persist in localStorage under settingsKey.
  operator: {
    roundOptions: [30, 45, 60],     // round lengths the panel cycles through
    eventNames: [                   // presets for the title-card banner ('' = none)
      '',
      'LIVE AT THE BOOTH',
      'FAN FEST',
      'COMMUNITY NIGHT',
      'LAN PARTY',
    ],
    eventNameMax: 24,               // characters allowed in a custom event name
    idleCloseSeconds: 30,           // panel closes itself if left open
  },

  storageKey: 'skyshot.leaderboard.v1',
  settingsKey: 'skyshot.settings.v1',
};
