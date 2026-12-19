import { CONFIG } from './config.js';

// The leaderboard lives in localStorage on the booth machine. If storage is
// unavailable (private mode, locked-down kiosk), it falls back to memory so
// the game still works for the session.
//
// Storage format (unchanged from v1): a JSON array of
//   { id, name, score, acc, time }   (time = Date.now() when submitted)
// Two views are derived from it:
//   'all'   – all-time top N
//   'today' – top N of entries whose `time` falls on the current local date
// Entries from older builds without `time` still count for all-time.
const memory = { entries: [] };

export const BOARD_SCOPES = ['today', 'all'];

// Local calendar date as YYYY-MM-DD (booth machine's timezone).
export function dayKey(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function valid(e) {
  return e && typeof e.name === 'string' && Number.isFinite(e.score);
}

function compare(a, b) {
  return b.score - a.score || (b.acc || 0) - (a.acc || 0) || (a.time || 0) - (b.time || 0);
}

function onDay(e, day) {
  return Number.isFinite(e.time) && dayKey(e.time) === day;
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

// Sorted top-N view of `list` for a scope.
function view(list, scope, at) {
  const sorted = list.slice().sort(compare);
  const day = dayKey(at);
  const scoped = scope === 'today' ? sorted.filter((e) => onDay(e, day)) : sorted;
  return scoped.slice(0, CONFIG.leaderboardSize);
}

export const Leaderboard = {
  // scope: 'all' (default) or 'today'. `at` lets tests pin "now".
  entries(scope = 'all', at = Date.now()) {
    return view(read(), scope, at);
  },

  qualifies(score, scope = 'all', at = Date.now()) {
    if (score <= 0) return false;
    const list = this.entries(scope, at);
    return list.length < CONFIG.leaderboardSize || score > list[list.length - 1].score;
  },

  projectedRank(score, scope = 'all', at = Date.now()) {
    return this.entries(scope, at).filter((e) => e.score >= score).length + 1;
  },

  // Stores the entry and prunes to what either tab can still show: the
  // all-time top N plus today's top N (at most 2N entries in storage).
  add(entry) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const item = { ...entry, id, time: Number.isFinite(entry.time) ? entry.time : Date.now() };
    const all = [...read(), item];
    const keep = new Set([...view(all, 'all', item.time), ...view(all, 'today', item.time)]);
    write(all.filter((e) => keep.has(e)).sort(compare));
    const rank = (scope) => view(all, scope, item.time).findIndex((e) => e.id === id) + 1;
    return { id, rank: rank('all'), rankToday: rank('today') };
  },

  clear() {
    write([]);
  },
};
