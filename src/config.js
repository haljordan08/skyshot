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

  // Difficulty ramp, interpolated from start to end over the round. Tuned with
  // a simulated-player pass (casual / average / strong): a drone's life is
  // what limits casual players, and the spawn rate is what limits strong ones. So
  // drones live long enough that a casual player still lands hits late in the round,
  // while faster spawns and more drones on screen keep pressure on strong players.
  spawn: {
    startInterval: 0.85,     // seconds between spawns at round start
    endInterval: 0.22,       // ...and at round end
    startLife: 2.1,          // seconds a drone stays before escaping
    endLife: 1.3,
    startRadius: 48,         // px at reference resolution (scaled to screen)
    endRadius: 32,
    maxDrift: 100,           // px/s drift speed reached by round end
    startMaxAlive: 3,
    endMaxAlive: 7,
    decoyChance: 0.14,
  },

  leaderboardSize: 10,       // rows on each tab (Today and All-time)
  boardDefaultTab: 'today',  // tab shown first after a round: 'today' or 'all'
  boardTabSeconds: 6,        // unattended board flips Today <-> All-time this often
  resultsAutoAdvance: 9,     // seconds before results move on by themselves
  entryIdleConfirm: 25,      // seconds before initials auto-submit
  idleResetSeconds: 15,      // leaderboard returns to attract mode after this
  attractPanelSeconds: 7,    // attract mode swaps title/leaderboard this often

  storageKey: 'skyshot.leaderboard.v1',

  // Booth operator panel (Shift+O). Choices made there are saved on the
  // machine and override roundSeconds above.
  operator: {
    roundOptions: [30, 45, 60],     // selectable round lengths, seconds
    // Event names the title card can show; '' shows none. Edit freely.
    eventNames: ['', 'FAN FEST', 'GAME NIGHT', 'LAN PARTY', 'SHOWCASE', 'OPEN HOUSE'],
    idleCloseSeconds: 45,           // panel closes itself if left open
    resetArmSeconds: 5,             // reset confirm cancels itself after this
    storageKey: 'skyshot.operator.v1',
  },
};
