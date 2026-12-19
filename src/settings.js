import { CONFIG } from './config.js';
import { setMuted } from './audio.js';

// Booth settings changed from the operator panel (Shift+O). They persist in
// localStorage, separate from the leaderboard, so a reboot or page reload
// keeps the event name, round length and sound choice the staff picked.
function settingsDefaults() {
  return {
    roundSeconds: CONFIG.roundSeconds,
    eventName: CONFIG.operator.eventNames[0] || '',
    muted: false,
  };
}

function loadSettings() {
  const s = settingsDefaults();
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.settingsKey) || '{}');
    const okLength = CONFIG.operator.roundOptions.includes(saved.roundSeconds) || saved.roundSeconds === CONFIG.roundSeconds;
    if (okLength) s.roundSeconds = saved.roundSeconds;
    if (typeof saved.eventName === 'string') s.eventName = saved.eventName.slice(0, CONFIG.operator.eventNameMax);
    if (typeof saved.muted === 'boolean') s.muted = saved.muted;
  } catch {
    /* storage unavailable or corrupt: defaults */
  }
  setMuted(s.muted);
  return s;
}

export const settings = loadSettings();

export function saveSettings() {
  try {
    localStorage.setItem(CONFIG.settingsKey, JSON.stringify(settings));
  } catch {
    /* settings still apply for this session */
  }
}
