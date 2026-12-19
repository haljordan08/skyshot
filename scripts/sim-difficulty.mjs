// SKYSHOT difficulty simulator.
//
// Plays many rounds with three simulated players (casual, average, strong) and
// prints how each one scores, so a change to the spawn ramp in src/config.js
// can be checked before anyone plays it.
//
//   node scripts/sim-difficulty.mjs                     # 45 s rounds, current config
//   node scripts/sim-difficulty.mjs --seconds 30        # one of the operator round lengths
//   node scripts/sim-difficulty.mjs --set endLife=1.2 --set endMaxAlive=6
//   node scripts/sim-difficulty.mjs --rounds 1000 --seed 7
//
// --set changes a value for this run only (a CONFIG.spawn key, or a top-level
// CONFIG key such as hitsPerComboStep); it never edits config.js.
//
// Every tuning number comes from src/config.js, imported live. The game rules
// that sit in src/main.js rather than config (hit radius, ally size and life,
// play area, spawn spacing) are mirrored in RULES below at the reference
// resolution (1280x760, S = 1). If you change those in main.js, change them here.
//
// The player profiles are ESTIMATES, not measurements. They aim to model a
// first-time booth visitor, a regular gamer and a practised aim player. Use
// the results to compare tunings with each other, not as a prediction of real
// scores, and confirm any change with a few real players.

import { CONFIG } from '../src/config.js';

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const opts = { seconds: CONFIG.roundSeconds, rounds: 400, seed: 1 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const val = args[++i];
  if (a === '--seconds') opts.seconds = Number(val);
  else if (a === '--rounds') opts.rounds = Number(val);
  else if (a === '--seed') opts.seed = Number(val);
  else if (a === '--set') {
    const [key, raw] = String(val).split('=');
    const num = Number(raw);
    if (raw === undefined || raw === '' || !Number.isFinite(num)) fail(`--set ${key} needs a number`);
    if (key in CONFIG.spawn) CONFIG.spawn[key] = num;
    else if (key in CONFIG && typeof CONFIG[key] === 'number') CONFIG[key] = num;
    else fail(`unknown setting "${key}"`);
  } else fail(`unknown option "${a}"`);
}
if (!(opts.seconds > CONFIG.overtimeSeconds) || !(opts.rounds > 0)) fail('bad --seconds or --rounds');

function fail(msg) {
  console.error(`sim-difficulty: ${msg}`);
  console.error('usage: node scripts/sim-difficulty.mjs [--seconds N] [--rounds N] [--seed N] [--set key=value ...]');
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Rules mirrored from src/main.js (reference resolution, S = 1)
// ---------------------------------------------------------------------------
const W = 1280;
const H = 760;
const RULES = {
  area: { x0: 40, x1: W - 40, y0: 120, y1: H - 40 }, // playArea()
  hitSlop: 1.08,          // shoot(): a click counts within r * 1.08
  spacing: 24,            // spawnTarget(): min gap between targets
  allyMinProgress: 0.08,  // no allies in the first 8% of the round
  allyRadius: 1.05,
  allyLife: 1.2,
  firstSpawn: 0.35,       // newRound().spawnTimer
  emptyRespawn: 0.12,     // spawn quickly when no drone is on screen
};

// ---------------------------------------------------------------------------
// Player profiles (estimates)
//   react   seconds before a new drone is noticed
//   a, b    Fitts' law movement time: a + b * log2(distance / size + 1)
//   aim     base click error in px (gaussian sigma)
//   aimK    extra error per px travelled (fast flicks land wider)
//   lag     seconds of drift the player fails to lead
//   allyErr chance of mistaking an ally shield for a drone
// ---------------------------------------------------------------------------
const PLAYERS = {
  casual: { react: 0.42, a: 0.22, b: 0.19, aim: 8, aimK: 0.06, lag: 0.12, allyErr: 0.22 },
  average: { react: 0.34, a: 0.16, b: 0.14, aim: 6, aimK: 0.045, lag: 0.08, allyErr: 0.10 },
  strong: { react: 0.26, a: 0.10, b: 0.10, aim: 4, aimK: 0.03, lag: 0.04, allyErr: 0.03 },
};

// ---------------------------------------------------------------------------
// Helpers (seeded, so runs are repeatable)
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2;
let seed = opts.seed >>> 0;
function random() { // mulberry32
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (lo, hi) => lo + random() * (hi - lo);
const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random());

// Same ramp as difficulty() in main.js.
function difficulty(p) {
  const s = CONFIG.spawn;
  return {
    interval: lerp(s.startInterval, s.endInterval, p),
    life: lerp(s.startLife, s.endLife, p),
    r: lerp(s.startRadius, s.endRadius, p),
    drift: lerp(0, s.maxDrift, p * p),
    maxAlive: Math.round(lerp(s.startMaxAlive, s.endMaxAlive, p)),
  };
}

// ---------------------------------------------------------------------------
// One round
// ---------------------------------------------------------------------------
function playRound(P, roundSeconds) {
  const A = RULES.area;
  const dt = 1 / 120;
  const third = (t) => Math.min(2, Math.floor((3 * t) / roundSeconds));
  const R = {
    score: 0, shots: 0, hits: 0, allyHits: 0, escaped: 0,
    streak: 0, bestStreak: 0, mult: 1, maxMult: 1,
    hitsByThird: [0, 0, 0], escapesByThird: [0, 0, 0],
  };
  const breakCombo = () => { R.streak = 0; R.mult = 1; };
  let now = 0;
  let spawnTimer = RULES.firstSpawn;
  let targets = [];
  let cursor = { x: W / 2, y: H / 2 };
  let plan = null; // the drone the player is moving to, and when they click

  function spawn(p) {
    const d = difficulty(p);
    const allyAlive = targets.some((t) => t.kind === 'ally');
    const ally = !allyAlive && p > RULES.allyMinProgress && random() < CONFIG.spawn.decoyChance;
    const r = d.r * (ally ? RULES.allyRadius : 1);
    let x = 0;
    let y = 0;
    let ok = false;
    for (let i = 0; i < 16 && !ok; i++) {
      x = rand(A.x0 + r, A.x1 - r);
      y = rand(A.y0 + r, A.y1 - r);
      ok = targets.every((t) => Math.hypot(t.x - x, t.y - y) > t.r + r + RULES.spacing);
    }
    if (!ok) return;
    const ang = rand(0, TAU);
    targets.push({
      x, y, r, born: now,
      life: d.life * (ally ? RULES.allyLife : 1),
      kind: ally ? 'ally' : 'drone',
      vx: Math.cos(ang) * d.drift,
      vy: Math.sin(ang) * d.drift,
      judged: false,
      mistaken: false,
    });
  }

  function shoot(x, y) {
    R.shots++;
    let hit = null;
    let hitDist = Infinity;
    for (const t of targets) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d <= t.r * RULES.hitSlop && d < hitDist) { hit = t; hitDist = d; }
    }
    if (!hit) { breakCombo(); return; }
    targets.splice(targets.indexOf(hit), 1);
    if (hit.kind === 'ally') {
      R.allyHits++;
      R.score = Math.max(0, R.score - CONFIG.points.decoyPenalty);
      breakCombo();
      return;
    }
    const crit = hitDist <= hit.r * CONFIG.critRatio;
    const quick = now - hit.born <= CONFIG.quickWindow;
    R.hits++;
    R.hitsByThird[third(now)]++;
    R.streak++;
    R.bestStreak = Math.max(R.bestStreak, R.streak);
    R.mult = Math.min(CONFIG.maxCombo, 1 + Math.floor(R.streak / CONFIG.hitsPerComboStep));
    R.maxMult = Math.max(R.maxMult, R.mult);
    let pts = (crit ? CONFIG.points.crit : CONFIG.points.body) * R.mult;
    if (quick) pts *= CONFIG.quickBonus;
    if (now >= roundSeconds - CONFIG.overtimeSeconds) pts *= 2;
    R.score += Math.round(pts);
  }

  while (now < roundSeconds) {
    now += dt;
    const p = clamp(now / roundSeconds, 0, 1);
    const d = difficulty(p);

    // Move targets, let expired ones escape (same as updatePlay()).
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x < A.x0 + t.r || t.x > A.x1 - t.r) t.vx *= -1;
      if (t.y < A.y0 + t.r || t.y > A.y1 - t.r) t.vy *= -1;
      t.x = clamp(t.x, A.x0 + t.r, A.x1 - t.r);
      t.y = clamp(t.y, A.y0 + t.r, A.y1 - t.r);
      if (now - t.born >= t.life) {
        targets.splice(i, 1);
        if (t.kind === 'drone') {
          R.escaped++;
          R.escapesByThird[third(now)]++;
          breakCombo();
        }
      }
    }
    spawnTimer -= dt;
    if (!targets.some((t) => t.kind === 'drone')) spawnTimer = Math.min(spawnTimer, RULES.emptyRespawn);
    if (spawnTimer <= 0) {
      if (targets.filter((t) => t.kind === 'drone').length < d.maxAlive) spawn(p);
      spawnTimer = d.interval * rand(0.8, 1.2);
    }

    // The player: pick the nearest noticed drone, move to it, click.
    if (plan && !targets.includes(plan.target)) plan = null; // it escaped first
    if (!plan) {
      const seen = targets.filter((t) => {
        if (now - t.born < P.react) return false;
        if (t.kind === 'ally') {
          if (!t.judged) { t.judged = true; t.mistaken = random() < P.allyErr; }
          return t.mistaken;
        }
        return true;
      });
      let best = null;
      let bestDist = Infinity;
      for (const t of seen) {
        const dist = Math.hypot(t.x - cursor.x, t.y - cursor.y);
        if (dist < bestDist) { best = t; bestDist = dist; }
      }
      if (best) {
        const moveTime = P.a + P.b * Math.log2(bestDist / (2 * best.r) + 1);
        plan = { target: best, fireAt: now + moveTime, dist: bestDist };
      }
    } else if (now >= plan.fireAt) {
      const t = plan.target;
      const sigma = P.aim + P.aimK * plan.dist;
      cursor = { x: t.x - t.vx * P.lag + gauss() * sigma, y: t.y - t.vy * P.lag + gauss() * sigma };
      plan = null;
      shoot(cursor.x, cursor.y);
    }
  }
  return R;
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const pct = (sorted, q) => sorted[Math.floor(q * (sorted.length - 1))];
const percent = (n) => `${Math.round(100 * n)}%`;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const table = {};
const medians = {};

for (const [name, P] of Object.entries(PLAYERS)) {
  const rounds = Array.from({ length: opts.rounds }, () => playRound(P, opts.seconds));
  const mean = (f) => rounds.reduce((s, r) => s + f(r), 0) / rounds.length;
  const scores = rounds.map((r) => r.score).sort((a, b) => a - b);
  medians[name] = pct(scores, 0.5);
  table[name] = {
    'median score': fmt(medians[name]),
    'p10-p90': `${fmt(pct(scores, 0.1))}-${fmt(pct(scores, 0.9))}`,
    hits: mean((r) => r.hits).toFixed(1),
    escaped: mean((r) => r.escaped).toFixed(1),
    accuracy: percent(mean((r) => r.hits) / mean((r) => r.shots)),
    'hit rate by third': [0, 1, 2]
      .map((i) => percent(mean((r) => r.hitsByThird[i]) / mean((r) => r.hitsByThird[i] + r.escapesByThird[i])))
      .join(' / '),
    'best streak': mean((r) => r.bestStreak).toFixed(1),
    'reached x5': percent(rounds.filter((r) => r.maxMult >= CONFIG.maxCombo).length / rounds.length),
    'ally hits': mean((r) => r.allyHits).toFixed(2),
  };
}

console.log(`SKYSHOT difficulty sim: ${opts.seconds} s rounds, ${opts.rounds} per player, seed ${opts.seed}`);
console.table(table);
console.log(
  `strong / casual median: ${(medians.strong / medians.casual).toFixed(1)}x   ` +
  `average / casual: ${(medians.average / medians.casual).toFixed(1)}x`,
);
console.log('hit rate = drones hit / drones that appeared (hit or escaped). Profiles are estimates; see the header.');
