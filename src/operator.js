import { CONFIG } from './config.js';

// Booth operator settings (Shift+O panel). Stored separately from the
// leaderboard so clearing scores never touches setup, and vice versa.
// Falls back to memory when localStorage is unavailable.
const opDefaults = () => ({
  roundSeconds: CONFIG.roundSeconds,
  eventName: CONFIG.operator.eventNames[0] || '',
  muted: false,
});

let opSettings = loadSettings();

function loadSettings() {
  const s = opDefaults();
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.operator.storageKey) || '{}');
    if (CONFIG.operator.roundOptions.includes(saved.roundSeconds)) s.roundSeconds = saved.roundSeconds;
    if (typeof saved.eventName === 'string') s.eventName = saved.eventName.slice(0, 40);
    if (typeof saved.muted === 'boolean') s.muted = saved.muted;
  } catch {
    /* defaults */
  }
  return s;
}

function saveSettings() {
  try {
    localStorage.setItem(CONFIG.operator.storageKey, JSON.stringify(opSettings));
  } catch {
    /* memory only */
  }
}

// Step through a list relative to the current value (wraps around).
function cycle(list, current, dir) {
  const i = list.indexOf(current);
  const start = i < 0 ? (dir > 0 ? -1 : 0) : i;
  return list[(start + dir + list.length) % list.length];
}

export const Operator = {
  get roundSeconds() {
    return opSettings.roundSeconds;
  },
  get eventName() {
    return opSettings.eventName;
  },
  get muted() {
    return opSettings.muted;
  },

  cycleRound(dir) {
    opSettings.roundSeconds = cycle(CONFIG.operator.roundOptions, opSettings.roundSeconds, dir);
    saveSettings();
  },

  cycleEvent(dir) {
    opSettings.eventName = cycle(CONFIG.operator.eventNames, opSettings.eventName, dir);
    saveSettings();
  },

  setMuted(m) {
    opSettings.muted = !!m;
    saveSettings();
  },
};
