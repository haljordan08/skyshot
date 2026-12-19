import { CONFIG } from './config.js';

// The leaderboard lives in localStorage on the booth machine. If storage is
// unavailable (private mode, locked-down kiosk), it falls back to memory so
// the game still works for the session.
const memory = { entries: [] };

function valid(e) {
  return e && typeof e.name === 'string' && Number.isFinite(e.score);
}

function compare(a, b) {
  return b.score - a.score || (b.acc || 0) - (a.acc || 0) || (a.time || 0) - (b.time || 0);
}

function read() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return memory.entries;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(valid) : memory.entries;
  } catch {
    return memory.entries;
  }
}

function write(list) {
  memory.entries = list;
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(list));
  } catch {
    /* memory fallback already updated */
  }
}

export const Leaderboard = {
  entries() {
    return read().slice().sort(compare).slice(0, CONFIG.leaderboardSize);
  },

  qualifies(score) {
    if (score <= 0) return false;
    const list = this.entries();
    return list.length < CONFIG.leaderboardSize || score > list[list.length - 1].score;
  },

  projectedRank(score) {
    return this.entries().filter((e) => e.score >= score).length + 1;
  },

  add(entry) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const list = [...read(), { ...entry, id }].sort(compare).slice(0, CONFIG.leaderboardSize);
    write(list);
    return { id, rank: list.findIndex((e) => e.id === id) + 1 };
  },

  clear() {
    write([]);
  },
};
