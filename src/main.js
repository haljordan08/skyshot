import { CONFIG } from './config.js';
import { sfx, unlockAudio, toggleMute, setMuted, isMuted } from './audio.js';
import { Leaderboard } from './leaderboard.js';
import { settings, saveSettings } from './settings.js';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const TAU = Math.PI * 2;
const COLORS = {
  bgTop: '#030915',
  bgMid: '#0a2246',
  horizon: '#1b5fa3',
  sky: '#3ab4ff',
  skySoft: 'rgba(58,180,255,0.18)',
  white: '#f4f8ff',
  dim: 'rgba(244,248,255,0.55)',
  faint: 'rgba(244,248,255,0.28)',
  gold: '#ffd34d',
  ally: '#3dfcb0',
  red: '#ff4d6d',
  panel: 'rgba(3,10,24,0.78)',
};
const FONT = '"Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif';
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const STATE = {
  ATTRACT: 'attract',
  COUNTDOWN: 'countdown',
  PLAY: 'play',
  RESULTS: 'results',
  ENTRY: 'entry',
  BOARD: 'board',
};

let W = 0;
let H = 0;
let DPR = 1;
let S = 1; // UI scale relative to a 1280x760 reference screen

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  S = clamp(Math.min(W / 1280, H / 760), 0.45, 2);
  buildClouds();
}

if (new URLSearchParams(location.search).has('reset')) Leaderboard.clear();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function setFont(size, weight = 800) {
  ctx.font = `${weight} ${Math.round(size * S)}px ${FONT}`;
}

function text(str, x, y, opts = {}) {
  const {
    size = 24, weight = 800, color = COLORS.white, align = 'center',
    baseline = 'middle', alpha = 1, spacing = 0, glow = 0,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  setFont(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing * S}px`;
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glow * S;
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

function panel(x, y, w, h, { stroke = COLORS.skySoft, fill = COLORS.panel } = {}) {
  ctx.save();
  roundRect(x, y, w, h, 18 * S);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5 * S;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function fmtScore(n) {
  return Math.round(n).toLocaleString('en-US');
}

// ---------------------------------------------------------------------------
// World state
// ---------------------------------------------------------------------------
let state = STATE.ATTRACT;
let stateTime = 0;
let now = 0;      // game clock (seconds), advances only while frames run
let idle = 0;     // seconds since last player input

const pointer = { x: -100, y: -100, visible: false, type: 'mouse' };
let targets = [];
let particles = [];
let floaters = [];
let ripples = [];
let clouds = [];
let shake = 0;
let flash = { color: COLORS.red, t: 0 };

let round = null;
let lastResult = null;
let entry = null;
let highlightId = null;
let lastCount = -1;

const bot = { x: 0, y: 0, target: null, wait: 0, spawn: 0 };

function setState(s) {
  state = s;
  stateTime = 0;
  idle = 0;
}

// ---------------------------------------------------------------------------
// Background
// ---------------------------------------------------------------------------
function buildClouds() {
  clouds = [];
  const count = 7;
  for (let i = 0; i < count; i++) {
    const depth = rand(0.3, 1);
    const puffs = [];
    const n = Math.floor(rand(4, 7));
    for (let j = 0; j < n; j++) {
      puffs.push({ dx: rand(-90, 90), dy: rand(-18, 18), r: rand(35, 75) });
    }
    clouds.push({
      x: rand(0, W),
      y: lerp(H * 0.35, H * 0.95, Math.random()),
      depth,
      speed: lerp(6, 22, depth),
      puffs,
    });
  }
  clouds.sort((a, b) => a.depth - b.depth);
}

function drawBackground(overtime) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(0.6, COLORS.bgMid);
  g.addColorStop(1, overtime ? '#5a3a1a' : COLORS.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // subtle altitude lines
  ctx.save();
  ctx.strokeStyle = 'rgba(58,180,255,0.06)';
  ctx.lineWidth = 1;
  const gap = 60 * S;
  const off = (now * 12 * S) % gap;
  for (let y = H - off; y > H * 0.25; y -= gap) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();

  for (const c of clouds) {
    const s = S * lerp(0.6, 1.3, c.depth);
    for (const p of c.puffs) {
      const px = c.x + p.dx * s;
      const py = c.y + p.dy * s;
      const pr = p.r * s;
      const rg = ctx.createRadialGradient(px, py, 0, px, py, pr);
      const a = lerp(0.04, 0.11, c.depth);
      rg.addColorStop(0, `rgba(190,225,255,${a})`);
      rg.addColorStop(1, 'rgba(190,225,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, TAU);
      ctx.fill();
    }
  }

  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function updateClouds(dt) {
  for (const c of clouds) {
    c.x += c.speed * S * dt;
    if (c.x - 200 * S > W) c.x = -200 * S;
  }
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------
function burst(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = rand(0, TAU);
    const sp = rand(120, 420) * S;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      born: now, life: rand(0.3, 0.6), color, size: rand(2, 5) * S,
    });
  }
}

function floater(x, y, str, color = COLORS.white, size = 1) {
  floaters.push({ x, y, str, color, size, born: now, life: 0.9 });
}

function ripple(x, y, color = COLORS.dim) {
  ripples.push({ x, y, color, born: now, life: 0.35 });
}

function updateEffects(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-dt * 4);
    p.vy *= Math.exp(-dt * 4);
    p.vy += 200 * S * dt;
  }
  particles = particles.filter((p) => now - p.born < p.life);
  floaters = floaters.filter((f) => now - f.born < f.life);
  ripples = ripples.filter((r) => now - r.born < r.life);
  shake *= Math.exp(-dt * 14);
  flash.t = Math.max(0, flash.t - dt);
}

function drawEffects() {
  for (const p of particles) {
    const k = 1 - (now - p.born) / p.life;
    ctx.globalAlpha = k;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * k + 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of ripples) {
    const k = (now - r.born) / r.life;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2 * S;
    ctx.beginPath();
    ctx.arc(r.x, r.y, lerp(6, 34, k) * S, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    const k = (now - f.born) / f.life;
    text(f.str, f.x, f.y - k * 50 * S, {
      size: 22 * f.size, color: f.color, alpha: 1 - k * k, glow: 10,
    });
  }
}

// ---------------------------------------------------------------------------
// Targets
// ---------------------------------------------------------------------------
function difficulty(p) {
  const s = CONFIG.spawn;
  return {
    interval: lerp(s.startInterval, s.endInterval, p),
    life: lerp(s.startLife, s.endLife, p),
    r: lerp(s.startRadius, s.endRadius, p) * S,
    drift: lerp(0, s.maxDrift, p * p) * S,
    maxAlive: Math.round(lerp(s.startMaxAlive, s.endMaxAlive, p)),
  };
}

function playArea() {
  const top = 120 * S;
  const pad = 40 * S;
  return { x0: pad, x1: W - pad, y0: top, y1: H - pad };
}

function spawnTarget(p, demo = false) {
  const d = difficulty(p);
  const a = playArea();
  // At most one ally on screen, so the field never fills up with no-go targets.
  const allyAlive = targets.some((t) => t.kind === 'decoy');
  const decoy = !demo && !allyAlive && p > 0.08 && Math.random() < CONFIG.spawn.decoyChance;
  const r = d.r * (decoy ? 1.05 : 1);
  let x = 0;
  let y = 0;
  let ok = false;
  for (let i = 0; i < 16 && !ok; i++) {
    x = rand(a.x0 + r, a.x1 - r);
    y = rand(a.y0 + r, a.y1 - r);
    ok = targets.every((t) => Math.hypot(t.x - x, t.y - y) > t.r + r + 24 * S);
  }
  if (!ok) return;
  const ang = rand(0, TAU);
  targets.push({
    x, y, r,
    born: now,
    life: d.life * (decoy ? 1.2 : 1) * (demo ? 2.2 : 1),
    kind: decoy ? 'decoy' : 'drone',
    vx: Math.cos(ang) * d.drift,
    vy: Math.sin(ang) * d.drift,
    spin: rand(-1.5, 1.5),
  });
}

function moveTarget(t, dt) {
  const a = playArea();
  t.x += t.vx * dt;
  t.y += t.vy * dt;
  if (t.x < a.x0 + t.r || t.x > a.x1 - t.r) t.vx *= -1;
  if (t.y < a.y0 + t.r || t.y > a.y1 - t.r) t.vy *= -1;
  t.x = clamp(t.x, a.x0 + t.r, a.x1 - t.r);
  t.y = clamp(t.y, a.y0 + t.r, a.y1 - t.r);
}

function drawDrone(t) {
  const age = now - t.born;
  const sc = easeOutBack(clamp(age / 0.14, 0, 1));
  const remain = clamp(1 - age / t.life, 0, 1);
  const r = t.r * sc;
  if (r <= 0) return;
  ctx.save();
  ctx.translate(t.x, t.y);

  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.7);
  glow.addColorStop(0, 'rgba(58,180,255,0.35)');
  glow.addColorStop(1, 'rgba(58,180,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, TAU);
  ctx.fill();

  // rotor arms
  ctx.save();
  ctx.rotate(now * 6 * t.spin);
  ctx.strokeStyle = 'rgba(244,248,255,0.35)';
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    ctx.beginPath();
    ctx.moveTo(r * 1.02, 0);
    ctx.lineTo(r * 1.32, 0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = '#0d2a4f';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.strokeStyle = COLORS.sky;
  ctx.stroke();

  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.strokeStyle = 'rgba(244,248,255,0.45)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, TAU);
  ctx.stroke();

  ctx.fillStyle = COLORS.gold;
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 12 * S;
  ctx.beginPath();
  ctx.arc(0, 0, r * CONFIG.critRatio * 0.85, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = remain < 0.3 ? COLORS.red : COLORS.white;
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18, -Math.PI / 2, -Math.PI / 2 + TAU * remain);
  ctx.stroke();
  ctx.restore();
}

function drawDecoy(t) {
  const age = now - t.born;
  const sc = easeOutBack(clamp(age / 0.14, 0, 1));
  const r = t.r * sc;
  if (r <= 0) return;
  ctx.save();
  ctx.translate(t.x, t.y);

  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.7);
  glow.addColorStop(0, 'rgba(61,252,176,0.3)');
  glow.addColorStop(1, 'rgba(61,252,176,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.rotate(Math.PI / 4 + Math.sin(now * 2 + t.spin) * 0.15);
  roundRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56, r * 0.22);
  ctx.fillStyle = '#0b3a33';
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.strokeStyle = COLORS.ally;
  ctx.stroke();
  ctx.restore();

  // shield glyph
  ctx.strokeStyle = COLORS.ally;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.42);
  ctx.lineTo(r * 0.34, -r * 0.26);
  ctx.lineTo(r * 0.28, r * 0.14);
  ctx.lineTo(0, r * 0.42);
  ctx.lineTo(-r * 0.28, r * 0.14);
  ctx.lineTo(-r * 0.34, -r * 0.26);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  text('ALLY', t.x, t.y + r * 1.45, { size: 13, color: COLORS.ally, spacing: 3, alpha: 0.9 });
}

function drawTargets() {
  for (const t of targets) {
    if (t.kind === 'decoy') drawDecoy(t);
    else drawDrone(t);
  }
}

// ---------------------------------------------------------------------------
// Round logic
// ---------------------------------------------------------------------------
function newRound() {
  return {
    length: settings.roundSeconds, // fixed at start, so operator changes apply next round
    elapsed: 0,
    score: 0,
    shots: 0,
    hits: 0,
    crits: 0,
    quick: 0,
    decoys: 0,
    escaped: 0,
    streak: 0,
    bestStreak: 0,
    mult: 1,
    reactionSum: 0,
    spawnTimer: 0.35,
    overtimeAnnounced: false,
    lastTick: -1,
  };
}

function isOvertime() {
  return round && round.elapsed >= round.length - CONFIG.overtimeSeconds;
}

function breakCombo() {
  round.streak = 0;
  round.mult = 1;
}

function startGame() {
  targets = [];
  round = newRound();
  lastCount = -1;
  setState(STATE.COUNTDOWN);
}

function shoot(x, y) {
  const R = round;
  R.shots++;
  let hit = null;
  let hitDist = Infinity;
  for (const t of targets) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d <= t.r * 1.08 && d < hitDist) {
      hit = t;
      hitDist = d;
    }
  }

  if (!hit) {
    breakCombo();
    sfx.miss();
    ripple(x, y, COLORS.dim);
    return;
  }

  targets.splice(targets.indexOf(hit), 1);

  if (hit.kind === 'decoy') {
    R.decoys++;
    R.score = Math.max(0, R.score - CONFIG.points.decoyPenalty);
    breakCombo();
    sfx.decoy();
    shake = 14 * S;
    flash = { color: COLORS.red, t: 0.35 };
    burst(hit.x, hit.y, COLORS.red, 20);
    floater(hit.x, hit.y, `-${CONFIG.points.decoyPenalty} ALLY HIT`, COLORS.red, 1.1);
    return;
  }

  const crit = hitDist <= hit.r * CONFIG.critRatio;
  const reaction = now - hit.born;
  const quick = reaction <= CONFIG.quickWindow;
  R.hits++;
  if (crit) R.crits++;
  if (quick) R.quick++;
  R.reactionSum += reaction;
  R.streak++;
  R.bestStreak = Math.max(R.bestStreak, R.streak);

  const newMult = Math.min(CONFIG.maxCombo, 1 + Math.floor(R.streak / CONFIG.hitsPerComboStep));
  if (newMult > R.mult) {
    sfx.combo(newMult);
    floater(W - 150 * S, 140 * S, `COMBO x${newMult}`, COLORS.gold, 1.2);
  }
  R.mult = newMult;

  let pts = (crit ? CONFIG.points.crit : CONFIG.points.body) * R.mult;
  if (quick) pts *= CONFIG.quickBonus;
  if (isOvertime()) pts *= 2;
  pts = Math.round(pts);
  R.score += pts;

  sfx.hit(crit);
  burst(hit.x, hit.y, crit ? COLORS.gold : COLORS.sky, crit ? 22 : 14);
  const tags = [crit ? 'CRIT' : '', quick ? 'QUICK' : ''].filter(Boolean).join(' ');
  floater(hit.x, hit.y - hit.r, `+${pts}${tags ? ` ${tags}` : ''}`, crit ? COLORS.gold : COLORS.white, crit ? 1.2 : 1);
  shake = Math.max(shake, (crit ? 6 : 3) * S);
}

function updatePlay(dt) {
  const R = round;
  R.elapsed += dt;
  const p = clamp(R.elapsed / R.length, 0, 1);
  const d = difficulty(p);

  if (isOvertime() && !R.overtimeAnnounced) {
    R.overtimeAnnounced = true;
    sfx.overtime();
    flash = { color: COLORS.gold, t: 0.4 };
  }

  const remaining = R.length - R.elapsed;
  const sec = Math.ceil(remaining);
  if (remaining <= CONFIG.finalTickSeconds && sec !== R.lastTick && sec > 0) {
    R.lastTick = sec;
    sfx.tick();
  }

  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    moveTarget(t, dt);
    if (now - t.born >= t.life) {
      targets.splice(i, 1);
      if (t.kind === 'drone') {
        R.escaped++;
        breakCombo();
        sfx.escape();
        floater(t.x, t.y, 'ESCAPED', COLORS.dim, 0.8);
      }
    }
  }

  R.spawnTimer -= dt;
  if (!targets.some((t) => t.kind === 'drone')) R.spawnTimer = Math.min(R.spawnTimer, 0.12);
  if (R.spawnTimer <= 0) {
    const drones = targets.filter((t) => t.kind === 'drone').length;
    if (drones < d.maxAlive) spawnTarget(p);
    R.spawnTimer = d.interval * rand(0.8, 1.2);
  }

  if (R.elapsed >= R.length) endRound();
}

function endRound() {
  for (const t of targets) burst(t.x, t.y, COLORS.faint, 6);
  targets = [];
  const R = round;
  lastResult = {
    score: R.score,
    acc: R.shots ? R.hits / R.shots : 0,
    avg: R.hits ? Math.round((R.reactionSum / R.hits) * 1000) : 0,
    best: R.bestStreak,
    crits: R.crits,
    hits: R.hits,
    decoys: R.decoys,
    qualifies: Leaderboard.qualifies(R.score),
    rank: Leaderboard.projectedRank(R.score),
  };
  sfx.end();
  setState(STATE.RESULTS);
}

function advanceFromResults() {
  if (lastResult.qualifies) {
    entry = { letters: ['A', 'A', 'A'], idx: 0 };
    setState(STATE.ENTRY);
  } else {
    highlightId = null;
    setState(STATE.BOARD);
  }
}

function confirmEntry() {
  const name = entry.letters.join('');
  const { id } = Leaderboard.add({
    name,
    score: lastResult.score,
    acc: Math.round(lastResult.acc * 100),
    time: Date.now(),
  });
  highlightId = id;
  sfx.confirm();
  setState(STATE.BOARD);
}

function cycleLetter(i, dir) {
  const cur = ALPHABET.indexOf(entry.letters[i]);
  entry.letters[i] = ALPHABET[(cur + dir + ALPHABET.length) % ALPHABET.length];
  entry.idx = i;
  sfx.select();
}

// ---------------------------------------------------------------------------
// Attract mode (demo bot)
// ---------------------------------------------------------------------------
function updateAttract(dt) {
  bot.spawn -= dt;
  if (bot.spawn <= 0 && targets.length < 3) {
    spawnTarget(0.3, true);
    bot.spawn = rand(0.45, 0.9);
  }
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    moveTarget(t, dt);
    if (now - t.born >= t.life) targets.splice(i, 1);
  }
  if (!bot.target || !targets.includes(bot.target)) {
    bot.target = targets[0] || null;
    bot.wait = rand(0.12, 0.3);
  }
  if (bot.target) {
    const k = 1 - Math.exp(-dt * 7);
    bot.x += (bot.target.x - bot.x) * k;
    bot.y += (bot.target.y - bot.y) * k;
    if (Math.hypot(bot.target.x - bot.x, bot.target.y - bot.y) < bot.target.r * 0.3) {
      bot.wait -= dt;
      if (bot.wait <= 0) {
        const t = bot.target;
        targets.splice(targets.indexOf(t), 1);
        burst(t.x, t.y, COLORS.sky, 12);
        floater(t.x, t.y - t.r, '+100', COLORS.white, 0.9);
        bot.target = null;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Drawing: HUD and screens
// ---------------------------------------------------------------------------
function drawCrosshair(x, y, color = COLORS.white) {
  const g = 7 * S;
  const l = 14 * S;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2 * S;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4 * S;
  ctx.beginPath();
  ctx.moveTo(x - g - l, y); ctx.lineTo(x - g, y);
  ctx.moveTo(x + g, y); ctx.lineTo(x + g + l, y);
  ctx.moveTo(x, y - g - l); ctx.lineTo(x, y - g);
  ctx.moveTo(x, y + g); ctx.lineTo(x, y + g + l);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 1.8 * S, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHUD() {
  const R = round;
  const ot = isOvertime();
  const remaining = Math.max(0, R.length - R.elapsed);
  const acc = R.shots ? Math.round((R.hits / R.shots) * 100) : 100;

  // score
  text('SCORE', 40 * S, 40 * S, { size: 14, color: COLORS.dim, align: 'left', spacing: 3 });
  text(fmtScore(R.score), 40 * S, 78 * S, { size: 44, align: 'left', glow: 14, color: COLORS.white });
  text(`ACCURACY ${acc}%`, 40 * S, 112 * S, { size: 13, color: COLORS.dim, align: 'left', spacing: 2 });

  // timer
  const tStr = remaining < 10 ? remaining.toFixed(1) : String(Math.ceil(remaining));
  const tColor = ot ? COLORS.gold : COLORS.white;
  const pulse = ot ? 1 + Math.sin(now * 10) * 0.04 : 1;
  text(tStr, W / 2, 62 * S, { size: 56 * pulse, color: tColor, glow: ot ? 20 : 10 });
  const bw = 260 * S;
  const frac = remaining / R.length;
  ctx.fillStyle = 'rgba(244,248,255,0.12)';
  roundRect(W / 2 - bw / 2, 100 * S, bw, 6 * S, 3 * S);
  ctx.fill();
  ctx.fillStyle = ot ? COLORS.gold : COLORS.sky;
  roundRect(W / 2 - bw / 2, 100 * S, bw * frac, 6 * S, 3 * S);
  ctx.fill();
  if (ot) {
    text('OVERTIME  ·  2X POINTS', W / 2, 128 * S, {
      size: 15, color: COLORS.gold, spacing: 4, alpha: 0.75 + Math.sin(now * 8) * 0.25,
    });
  }

  // combo
  text('COMBO', W - 40 * S, 40 * S, { size: 14, color: COLORS.dim, align: 'right', spacing: 3 });
  const mColor = R.mult >= CONFIG.maxCombo ? COLORS.gold : R.mult > 1 ? COLORS.sky : COLORS.white;
  text(`x${R.mult}`, W - 40 * S, 78 * S, { size: 44, align: 'right', color: mColor, glow: R.mult > 1 ? 16 : 0 });
  const steps = CONFIG.hitsPerComboStep;
  const filled = R.mult >= CONFIG.maxCombo ? steps : R.streak % steps;
  for (let i = 0; i < steps; i++) {
    const px = W - 40 * S - (steps - 1 - i) * 18 * S - 5 * S;
    ctx.fillStyle = i < filled ? mColor : 'rgba(244,248,255,0.15)';
    ctx.beginPath();
    ctx.arc(px, 112 * S, 5 * S, 0, TAU);
    ctx.fill();
  }
}

function drawTitleCard() {
  const cx = W / 2;
  const cy = H / 2;
  const pw = Math.min(W - 60 * S, 640 * S);
  const ph = 360 * S;
  panel(cx - pw / 2, cy - ph / 2, pw, ph);
  if (settings.eventName) drawEventBanner(cx, cy - ph / 2 - 30 * S);

  text('SKYSHOT', cx, cy - 105 * S, { size: 86, color: COLORS.white, glow: 30, spacing: 10 });
  text(`${settings.roundSeconds}-SECOND AIM CHALLENGE`, cx, cy - 42 * S, { size: 17, color: COLORS.sky, spacing: 5 });

  const rows = [
    [COLORS.sky, 'Shoot the drones before they escape'],
    [COLORS.gold, 'Hit the gold core for a crit'],
    [COLORS.ally, "Don't hit ALLY shields"],
  ];
  rows.forEach(([c, label], i) => {
    const y = cy + 6 * S + i * 32 * S;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx - 170 * S, y, 6 * S, 0, TAU);
    ctx.fill();
    text(label, cx - 152 * S, y, { size: 18, weight: 600, align: 'left', color: COLORS.white });
  });

  const a = 0.55 + Math.sin(now * 4) * 0.45;
  text('CLICK OR TAP TO PLAY', cx, cy + 140 * S, { size: 22, color: COLORS.gold, spacing: 4, alpha: a, glow: 16 });
}

// Event name chosen in the operator panel, shown as a pill above the title card.
function drawEventBanner(cx, cy) {
  const label = settings.eventName.toUpperCase();
  setFont(15);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${5 * S}px`;
  const w = ctx.measureText(label).width + 44 * S;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  const h = 34 * S;
  ctx.save();
  roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = 'rgba(255,211,77,0.12)';
  ctx.fill();
  ctx.lineWidth = 1.5 * S;
  ctx.strokeStyle = 'rgba(255,211,77,0.6)';
  ctx.stroke();
  ctx.restore();
  text(label, cx, cy + 1 * S, { size: 15, color: COLORS.gold, spacing: 5 });
}

function drawBoard(cx, top, maxW, { highlight = null, title = 'TOP PILOTS' } = {}) {
  const list = Leaderboard.entries();
  const rowH = 40 * S;
  const pw = Math.min(maxW, 560 * S);
  const rows = Math.max(list.length, 1);
  const ph = 110 * S + rows * rowH;
  panel(cx - pw / 2, top, pw, ph);
  text(title, cx, top + 44 * S, { size: 28, spacing: 6, glow: 14 });

  if (!list.length) {
    text('No scores yet. Be the first.', cx, top + 100 * S, { size: 18, weight: 600, color: COLORS.dim });
    return ph;
  }

  const x0 = cx - pw / 2 + 36 * S;
  const x1 = cx + pw / 2 - 36 * S;
  list.forEach((e, i) => {
    const y = top + 100 * S + i * rowH;
    const hl = e.id && e.id === highlight;
    if (hl) {
      ctx.fillStyle = 'rgba(255,211,77,0.14)';
      roundRect(x0 - 14 * S, y - rowH / 2 + 3 * S, x1 - x0 + 28 * S, rowH - 6 * S, 8 * S);
      ctx.fill();
    }
    const c = hl ? COLORS.gold : i === 0 ? COLORS.white : 'rgba(244,248,255,0.85)';
    text(String(i + 1).padStart(2, '0'), x0, y, { size: 18, align: 'left', color: hl ? COLORS.gold : COLORS.dim });
    text(e.name, x0 + 60 * S, y, { size: 22, align: 'left', color: c, spacing: 4 });
    if (Number.isFinite(e.acc)) {
      text(`${e.acc}%`, x1 - 150 * S, y, { size: 15, weight: 600, align: 'right', color: COLORS.dim });
    }
    text(fmtScore(e.score), x1, y, { size: 22, align: 'right', color: c });
  });
  return ph;
}

function drawResults() {
  const r = lastResult;
  const cx = W / 2;
  const cy = H / 2;
  const pw = Math.min(W - 60 * S, 680 * S);
  const ph = 420 * S;
  panel(cx - pw / 2, cy - ph / 2, pw, ph);

  text('ROUND OVER', cx, cy - 160 * S, { size: 18, color: COLORS.sky, spacing: 6 });
  const k = clamp(stateTime / 0.8, 0, 1);
  const shown = Math.round(r.score * (1 - Math.pow(1 - k, 3)));
  text(fmtScore(shown), cx, cy - 95 * S, { size: 84, glow: 28 });

  const stats = [
    ['ACCURACY', `${Math.round(r.acc * 100)}%`],
    ['AVG REACTION', r.avg ? `${r.avg} ms` : '—'],
    ['BEST STREAK', String(r.best)],
    ['CRITS', String(r.crits)],
  ];
  const tw = (pw - 80 * S) / 4;
  stats.forEach(([label, val], i) => {
    const x = cx - pw / 2 + 40 * S + tw * i + tw / 2;
    text(val, x, cy + 5 * S, { size: 30 });
    text(label, x, cy + 40 * S, { size: 12, color: COLORS.dim, spacing: 2 });
  });

  if (r.qualifies) {
    text(`NEW TOP ${CONFIG.leaderboardSize} SCORE  ·  RANK #${r.rank}`, cx, cy + 100 * S, {
      size: 20, color: COLORS.gold, spacing: 3, glow: 14,
    });
  } else {
    const best = Leaderboard.entries()[0];
    if (best) text(`Top score: ${fmtScore(best.score)} by ${best.name}`, cx, cy + 100 * S, { size: 18, weight: 600, color: COLORS.dim });
  }
  if (r.decoys) {
    text(`${r.decoys} ally hit${r.decoys > 1 ? 's' : ''}`, cx, cy + 130 * S, { size: 14, weight: 600, color: COLORS.red });
  }

  if (stateTime > 1.5) {
    const a = 0.55 + Math.sin(now * 4) * 0.45;
    text(r.qualifies ? 'CLICK TO ENTER YOUR INITIALS' : 'CLICK TO CONTINUE', cx, cy + 175 * S, {
      size: 18, color: COLORS.white, spacing: 3, alpha: a,
    });
  }
}

function entryLayout() {
  const slotW = 104 * S;
  const slotH = 124 * S;
  const gap = 24 * S;
  const total = slotW * 3 + gap * 2;
  const x0 = W / 2 - total / 2;
  const y = H / 2 - 50 * S;
  const slots = [0, 1, 2].map((i) => {
    const x = x0 + i * (slotW + gap);
    return {
      rect: { x, y, w: slotW, h: slotH },
      up: { x, y: y - 58 * S, w: slotW, h: 50 * S },
      down: { x, y: y + slotH + 8 * S, w: slotW, h: 50 * S },
    };
  });
  const ok = { x: W / 2 - 120 * S, y: y + slotH + 86 * S, w: 240 * S, h: 62 * S };
  return { slots, ok, y };
}

function drawArrow(r, up) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const s = 12 * S;
  ctx.fillStyle = COLORS.dim;
  ctx.beginPath();
  if (up) {
    ctx.moveTo(cx - s, cy + s * 0.5); ctx.lineTo(cx + s, cy + s * 0.5); ctx.lineTo(cx, cy - s * 0.6);
  } else {
    ctx.moveTo(cx - s, cy - s * 0.5); ctx.lineTo(cx + s, cy - s * 0.5); ctx.lineTo(cx, cy + s * 0.6);
  }
  ctx.closePath();
  ctx.fill();
}

function drawEntry() {
  const L = entryLayout();
  text(`RANK #${lastResult.rank}  ·  ${fmtScore(lastResult.score)}`, W / 2, L.y - 150 * S, { size: 20, color: COLORS.gold, spacing: 4, glow: 12 });
  text('ENTER YOUR INITIALS', W / 2, L.y - 100 * S, { size: 34, spacing: 5, glow: 16 });

  L.slots.forEach((s, i) => {
    const active = i === entry.idx;
    panel(s.rect.x, s.rect.y, s.rect.w, s.rect.h, {
      stroke: active ? COLORS.gold : COLORS.skySoft,
      fill: active ? 'rgba(255,211,77,0.08)' : COLORS.panel,
    });
    text(entry.letters[i], s.rect.x + s.rect.w / 2, s.rect.y + s.rect.h / 2 + 4 * S, {
      size: 72, color: active ? COLORS.gold : COLORS.white, glow: active ? 18 : 0,
    });
    drawArrow(s.up, true);
    drawArrow(s.down, false);
  });

  panel(L.ok.x, L.ok.y, L.ok.w, L.ok.h, { stroke: COLORS.gold, fill: 'rgba(255,211,77,0.15)' });
  text('DONE', L.ok.x + L.ok.w / 2, L.ok.y + L.ok.h / 2, { size: 24, color: COLORS.gold, spacing: 5 });
  text('Type letters or tap the arrows  ·  Enter to confirm', W / 2, L.ok.y + L.ok.h + 34 * S, {
    size: 14, weight: 600, color: COLORS.dim,
  });
}

function drawFooter() {
  const hint = `F  fullscreen   ·   M  ${isMuted() ? 'unmute' : 'mute'}`;
  text(hint, W / 2, H - 22 * S, { size: 12, weight: 600, color: COLORS.faint, spacing: 2 });
}

// ---------------------------------------------------------------------------
// Operator panel (Shift+O): booth settings, hidden from players
// ---------------------------------------------------------------------------
// While the panel is open the game is paused (the game clock stops), so staff
// can open it mid-round without costing the player anything.
const OP_ROWS = ['round', 'event', 'sound', 'reset', 'close'];
const OP_LABELS = {
  round: 'ROUND LENGTH',
  event: 'EVENT NAME',
  sound: 'SOUND',
  reset: 'LEADERBOARD',
  close: 'CLOSE PANEL',
};
const OP_CYCLES = new Set(['round', 'event', 'sound']); // rows with ◀ ▶ arrows

const operator = {
  open: false,
  row: 0,
  idle: 0,          // real seconds since the last operator input
  t: 0,             // real-time clock for animations while the game is paused
  confirm: false,   // leaderboard reset waiting for an answer
  confirmFocus: 0,  // 0 = keep scores, 1 = erase
  editing: false,   // typing a custom event name
  draft: '',
  notice: '',
  noticeT: 0,
};

function openOperator() {
  Object.assign(operator, {
    open: true, row: 0, idle: 0, confirm: false, editing: false, notice: '', noticeT: 0,
  });
  sfx.select();
}

function closeOperator() {
  operator.open = false;
  operator.editing = false;
  operator.confirm = false;
  idle = 0;
}

function opNotice(msg) {
  operator.notice = msg;
  operator.noticeT = 2.5;
}

function roundActive() {
  return state === STATE.PLAY || state === STATE.COUNTDOWN;
}

function changeRoundLength(dir) {
  const opts = CONFIG.operator.roundOptions;
  const i = opts.indexOf(settings.roundSeconds);
  const next = i < 0 ? (dir > 0 ? 0 : opts.length - 1) : (i + dir + opts.length) % opts.length;
  settings.roundSeconds = opts[next];
  saveSettings();
  if (roundActive()) opNotice('New length applies from the next round');
}

function changeEventName(dir) {
  const names = CONFIG.operator.eventNames;
  const i = names.indexOf(settings.eventName);
  const next = i < 0 ? (dir > 0 ? 0 : names.length - 1) : (i + dir + names.length) % names.length;
  settings.eventName = names[next];
  saveSettings();
}

function toggleSound() {
  setMuted(!isMuted());
  settings.muted = isMuted();
  saveSettings();
}

function opChange(id, dir) {
  if (id === 'round') changeRoundLength(dir);
  else if (id === 'event') changeEventName(dir);
  else if (id === 'sound') toggleSound();
  else return;
  sfx.select();
}

function opActivate(id) {
  if (id === 'event') {
    operator.editing = true;
    operator.draft = settings.eventName;
    sfx.select();
  } else if (id === 'reset') {
    if (!Leaderboard.entries().length) {
      opNotice('Leaderboard is already empty');
      return;
    }
    operator.confirm = true;
    operator.confirmFocus = 0; // default to the safe answer
    sfx.select();
  } else if (id === 'close') {
    closeOperator();
  } else {
    opChange(id, 1);
  }
}

function opConfirmAnswer(erase) {
  operator.confirm = false;
  if (erase) {
    Leaderboard.clear();
    highlightId = null;
    sfx.confirm();
    opNotice('Leaderboard cleared');
  } else {
    sfx.select();
  }
}

function opCommitEdit(save) {
  if (save) {
    settings.eventName = operator.draft.trim().toUpperCase();
    saveSettings();
    opNotice(settings.eventName ? 'Event name saved' : 'Event name hidden');
  }
  operator.editing = false;
  sfx.select();
}

function updateOperator(dt) {
  operator.t += dt;
  operator.idle += dt;
  operator.noticeT = Math.max(0, operator.noticeT - dt);
  // A panel left open would block the booth, so it closes itself.
  if (operator.idle > CONFIG.operator.idleCloseSeconds) closeOperator();
}

function operatorLayout() {
  const w = Math.min(W - 40 * S, 640 * S);
  const rowH = 58 * S;
  const h = 132 * S + OP_ROWS.length * rowH + 56 * S;
  const x = W / 2 - w / 2;
  const y = Math.max(16 * S, H / 2 - h / 2);
  const arrowW = 52 * S;
  const rows = OP_ROWS.map((id, i) => {
    const rect = { x: x + 24 * S, y: y + 108 * S + i * rowH, w: w - 48 * S, h: rowH - 10 * S };
    const valueX0 = rect.x + rect.w * 0.42;
    return {
      id,
      rect,
      left: { x: valueX0, y: rect.y, w: arrowW, h: rect.h },
      right: { x: rect.x + rect.w - arrowW, y: rect.y, w: arrowW, h: rect.h },
      valueCx: (valueX0 + arrowW + rect.x + rect.w - arrowW) / 2,
    };
  });
  // in-canvas confirm dialog (no window.confirm at a kiosk)
  const cw = Math.min(w - 40 * S, 460 * S);
  const ch = 210 * S;
  const cx = W / 2 - cw / 2;
  const cy = y + h / 2 - ch / 2;
  const bw = (cw - 72 * S) / 2;
  const by = cy + ch - 76 * S;
  const dialog = {
    rect: { x: cx, y: cy, w: cw, h: ch },
    keep: { x: cx + 24 * S, y: by, w: bw, h: 52 * S },
    erase: { x: cx + 48 * S + bw, y: by, w: bw, h: 52 * S },
  };
  return { x, y, w, h, rows, dialog };
}

function opValue(id) {
  switch (id) {
    case 'round':
      return `${settings.roundSeconds} SECONDS`;
    case 'event':
      if (operator.editing) return `${operator.draft}${Math.floor(operator.t * 2) % 2 ? '_' : ' '}`;
      return settings.eventName || 'NONE';
    case 'sound':
      return isMuted() ? 'OFF' : 'ON';
    case 'reset': {
      const n = Leaderboard.entries().length;
      return n ? `ERASE ${n} SCORE${n > 1 ? 'S' : ''}…` : 'EMPTY';
    }
    default:
      return '';
  }
}

function drawChevron(r, dir, color) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const s = 8 * S;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.6 * dir, cy);
  ctx.lineTo(cx - s * 0.5 * dir, cy - s);
  ctx.lineTo(cx - s * 0.5 * dir, cy + s);
  ctx.closePath();
  ctx.fill();
}

function drawOperator() {
  const L = operatorLayout();
  const cx = W / 2;
  ctx.fillStyle = 'rgba(2,6,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(L.x, L.y, L.w, L.h, { stroke: 'rgba(255,211,77,0.55)', fill: 'rgba(3,10,24,0.96)' });

  text('OPERATOR PANEL', cx, L.y + 44 * S, { size: 26, color: COLORS.gold, spacing: 6, glow: 10 });
  const sub = roundActive() ? 'GAME PAUSED  ·  HIDDEN FROM PLAYERS' : 'BOOTH SETTINGS  ·  HIDDEN FROM PLAYERS';
  text(sub, cx, L.y + 76 * S, { size: 12, weight: 600, color: COLORS.dim, spacing: 3 });

  L.rows.forEach((r, i) => {
    const sel = i === operator.row && !operator.confirm;
    const mid = r.rect.y + r.rect.h / 2;
    if (sel) {
      ctx.save();
      roundRect(r.rect.x, r.rect.y, r.rect.w, r.rect.h, 10 * S);
      ctx.fillStyle = 'rgba(58,180,255,0.12)';
      ctx.fill();
      ctx.lineWidth = 1.5 * S;
      ctx.strokeStyle = operator.editing && r.id === 'event' ? COLORS.gold : 'rgba(58,180,255,0.6)';
      ctx.stroke();
      ctx.restore();
    }
    if (r.id === 'close') {
      text(OP_LABELS.close, cx, mid, { size: 16, spacing: 4, color: sel ? COLORS.white : COLORS.dim });
      return;
    }
    text(OP_LABELS[r.id], r.rect.x + 18 * S, mid, { size: 15, align: 'left', spacing: 2, color: sel ? COLORS.white : COLORS.dim });
    let color = COLORS.white;
    if (r.id === 'reset') color = Leaderboard.entries().length ? COLORS.red : COLORS.faint;
    if (r.id === 'event' && !settings.eventName && !operator.editing) color = COLORS.faint;
    if (r.id === 'event' && operator.editing) color = COLORS.gold;
    text(opValue(r.id), r.valueCx, mid, { size: 19, color, spacing: 2 });
    if (OP_CYCLES.has(r.id) && !(operator.editing && r.id === 'event')) {
      const c = sel ? COLORS.sky : COLORS.faint;
      drawChevron(r.left, -1, c);
      drawChevron(r.right, 1, c);
    }
  });

  let help = '↑ ↓  select   ·   ← →  change   ·   Enter  edit   ·   Esc  close';
  if (operator.editing) help = 'Type the event name   ·   Enter  save   ·   Esc  cancel   ·   empty = hidden';
  const footY = L.y + L.h - 30 * S;
  if (operator.noticeT > 0) {
    text(operator.notice, cx, footY, { size: 15, color: COLORS.gold, spacing: 2, alpha: Math.min(1, operator.noticeT * 2) });
  } else {
    text(help, cx, footY, { size: 12, weight: 600, color: COLORS.faint, spacing: 1 });
  }

  if (operator.confirm) {
    const D = L.dialog;
    ctx.fillStyle = 'rgba(2,6,14,0.6)';
    ctx.fillRect(L.x, L.y, L.w, L.h);
    panel(D.rect.x, D.rect.y, D.rect.w, D.rect.h, { stroke: COLORS.red, fill: 'rgba(24,6,12,0.97)' });
    const n = Leaderboard.entries().length;
    text(n > 1 ? `ERASE ALL ${n} SCORES?` : 'ERASE 1 SCORE?', cx, D.rect.y + 46 * S, { size: 22, color: COLORS.red, spacing: 3 });
    text('This cannot be undone.', cx, D.rect.y + 82 * S, { size: 14, weight: 600, color: COLORS.dim });
    [[D.keep, 'KEEP', 0, COLORS.white], [D.erase, 'ERASE', 1, COLORS.red]].forEach(([b, label, idx, c]) => {
      const focus = operator.confirmFocus === idx;
      panel(b.x, b.y, b.w, b.h, {
        stroke: focus ? c : 'rgba(244,248,255,0.18)',
        fill: focus ? 'rgba(244,248,255,0.08)' : 'rgba(3,10,24,0.6)',
      });
      text(label, b.x + b.w / 2, b.y + b.h / 2, { size: 18, color: focus ? c : COLORS.dim, spacing: 4 });
    });
  }
}

function operatorPress(x, y) {
  operator.idle = 0;
  const L = operatorLayout();
  const p = { x, y };
  if (operator.confirm) {
    if (inRect(p, L.dialog.keep)) opConfirmAnswer(false);
    else if (inRect(p, L.dialog.erase)) opConfirmAnswer(true);
    return;
  }
  if (operator.editing) opCommitEdit(true);
  L.rows.forEach((r, i) => {
    if (!inRect(p, r.rect)) return;
    operator.row = i;
    if (OP_CYCLES.has(r.id) && inRect(p, r.left)) opChange(r.id, -1);
    else if (OP_CYCLES.has(r.id) && inRect(p, r.right)) opChange(r.id, 1);
    else opActivate(r.id);
  });
}

function operatorKey(e) {
  operator.idle = 0;
  const k = e.key;
  if (operator.editing) {
    if (k === 'Enter') opCommitEdit(true);
    else if (k === 'Escape') opCommitEdit(false);
    else if (k === 'Backspace') operator.draft = operator.draft.slice(0, -1);
    else if (k.length === 1 && /^[ -~]$/.test(k) && operator.draft.length < CONFIG.operator.eventNameMax) {
      operator.draft += k.toUpperCase();
    }
    return;
  }
  if (operator.confirm) {
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Tab') {
      operator.confirmFocus = 1 - operator.confirmFocus;
      sfx.select();
    } else if (k === 'Enter' || k === ' ') {
      opConfirmAnswer(operator.confirmFocus === 1);
    } else if (k === 'Escape') {
      opConfirmAnswer(false);
    }
    return;
  }
  const id = OP_ROWS[operator.row];
  if (k === 'Escape' || (e.code === 'KeyO' && e.shiftKey)) {
    closeOperator();
  } else if (k === 'ArrowUp') {
    operator.row = (operator.row + OP_ROWS.length - 1) % OP_ROWS.length;
    sfx.select();
  } else if (k === 'ArrowDown' || k === 'Tab') {
    operator.row = (operator.row + 1) % OP_ROWS.length;
    sfx.select();
  } else if (k === 'ArrowLeft') {
    opChange(id, -1);
  } else if (k === 'ArrowRight') {
    opChange(id, 1);
  } else if (k === 'Enter' || k === ' ') {
    opActivate(id);
  }
}

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
function update(dt) {
  updateClouds(dt);
  updateEffects(dt);

  switch (state) {
    case STATE.ATTRACT:
      updateAttract(dt);
      break;
    case STATE.COUNTDOWN: {
      const n = Math.ceil(CONFIG.countdownSeconds - stateTime);
      if (n !== lastCount && n > 0) {
        lastCount = n;
        sfx.tick();
      }
      if (stateTime >= CONFIG.countdownSeconds) {
        sfx.go();
        floater(W / 2, H / 2, 'GO!', COLORS.gold, 3);
        setState(STATE.PLAY);
      }
      break;
    }
    case STATE.PLAY:
      updatePlay(dt);
      break;
    case STATE.RESULTS:
      if (stateTime > CONFIG.resultsAutoAdvance) advanceFromResults();
      break;
    case STATE.ENTRY:
      if (idle > CONFIG.entryIdleConfirm) confirmEntry();
      break;
    case STATE.BOARD:
      if (idle > CONFIG.idleResetSeconds) {
        highlightId = null;
        targets = [];
        setState(STATE.ATTRACT);
      }
      break;
    default:
      break;
  }
}

function render() {
  const ot = state === STATE.PLAY && isOvertime();
  ctx.save();
  if (shake > 0.3) ctx.translate(rand(-shake, shake), rand(-shake, shake));
  drawBackground(ot);
  drawTargets();
  drawEffects();
  ctx.restore();

  if (flash.t > 0) {
    ctx.save();
    ctx.globalAlpha = flash.t * 0.6;
    ctx.fillStyle = flash.color;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  switch (state) {
    case STATE.ATTRACT: {
      drawCrosshair(bot.x, bot.y, COLORS.sky);
      const hasScores = Leaderboard.entries().length > 0;
      const showBoard = hasScores && Math.floor(stateTime / CONFIG.attractPanelSeconds) % 2 === 1;
      if (showBoard) {
        const h = 110 * S + Leaderboard.entries().length * 40 * S;
        drawBoard(W / 2, Math.max(30 * S, H / 2 - h / 2 - 20 * S), W - 60 * S);
        const a = 0.55 + Math.sin(now * 4) * 0.45;
        text('CLICK OR TAP TO PLAY', W / 2, H - 60 * S, { size: 20, color: COLORS.gold, spacing: 4, alpha: a });
      } else {
        drawTitleCard();
      }
      drawFooter();
      break;
    }
    case STATE.COUNTDOWN: {
      const n = Math.ceil(CONFIG.countdownSeconds - stateTime);
      const frac = 1 - ((CONFIG.countdownSeconds - stateTime) % 1);
      text(String(Math.max(1, n)), W / 2, H / 2, {
        size: 160 * (1.25 - frac * 0.25), alpha: 1 - frac * 0.6, glow: 40,
      });
      text('GET READY', W / 2, H / 2 - 130 * S, { size: 20, color: COLORS.sky, spacing: 6 });
      break;
    }
    case STATE.PLAY:
      drawHUD();
      break;
    case STATE.RESULTS:
      drawResults();
      break;
    case STATE.ENTRY:
      drawEntry();
      break;
    case STATE.BOARD: {
      const h = 110 * S + Math.max(Leaderboard.entries().length, 1) * 40 * S;
      drawBoard(W / 2, Math.max(30 * S, H / 2 - h / 2 - 20 * S), W - 60 * S, { highlight: highlightId });
      if (stateTime > 1) {
        const a = 0.55 + Math.sin(now * 4) * 0.45;
        text('CLICK OR TAP TO PLAY AGAIN', W / 2, H - 60 * S, { size: 20, color: COLORS.gold, spacing: 4, alpha: a });
      }
      break;
    }
    default:
      break;
  }

  if (operator.open) drawOperator();

  if (pointer.visible && pointer.type === 'mouse') {
    drawCrosshair(pointer.x, pointer.y, ot ? COLORS.gold : COLORS.white);
  }
}

let last = performance.now();
function frame(ts) {
  const dt = clamp((ts - last) / 1000, 0, 0.05);
  last = ts;
  if (operator.open) {
    // paused: the game clock, state timers and idle timeouts all stand still
    updateOperator(dt);
    updateClouds(dt);
  } else {
    now += dt;
    stateTime += dt;
    idle += dt;
    update(dt);
  }
  render();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
function onPress(x, y) {
  unlockAudio();
  idle = 0;
  switch (state) {
    case STATE.ATTRACT:
      startGame();
      break;
    case STATE.PLAY:
      shoot(x, y);
      if (pointer.type !== 'mouse') ripple(x, y, COLORS.white);
      break;
    case STATE.RESULTS:
      if (stateTime > 1.5) advanceFromResults();
      break;
    case STATE.ENTRY: {
      const L = entryLayout();
      const p = { x, y };
      L.slots.forEach((s, i) => {
        if (inRect(p, s.up)) cycleLetter(i, -1);
        else if (inRect(p, s.down)) cycleLetter(i, 1);
        else if (inRect(p, s.rect)) {
          entry.idx = i;
          sfx.select();
        }
      });
      if (inRect(p, L.ok)) confirmEntry();
      break;
    }
    case STATE.BOARD:
      if (stateTime > 1) startGame();
      break;
    default:
      break;
  }
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  pointer.type = e.pointerType || 'mouse';
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.visible = true;
  if (operator.open) {
    unlockAudio();
    operatorPress(e.clientX, e.clientY);
    return;
  }
  onPress(e.clientX, e.clientY);
});

canvas.addEventListener('pointermove', (e) => {
  pointer.type = e.pointerType || 'mouse';
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.visible = true;
});

canvas.addEventListener('pointerleave', () => {
  pointer.visible = false;
});

window.addEventListener('keydown', (e) => {
  if (operator.open) {
    e.preventDefault();
    operatorKey(e);
    return;
  }
  // Shift+O opens the hidden operator panel from any screen except initials
  // entry, where a player holding Shift to type "O" must not land in it.
  if (state !== STATE.ENTRY && e.code === 'KeyO' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    unlockAudio();
    openOperator();
    return;
  }
  idle = 0;
  if (state === STATE.ENTRY) {
    const k = e.key;
    if (/^[a-z0-9]$/i.test(k)) {
      entry.letters[entry.idx] = k.toUpperCase();
      entry.idx = Math.min(2, entry.idx + 1);
      sfx.select();
    } else if (k === 'Backspace' || k === 'ArrowLeft') {
      entry.idx = Math.max(0, entry.idx - 1);
      sfx.select();
    } else if (k === 'ArrowRight') {
      entry.idx = Math.min(2, entry.idx + 1);
      sfx.select();
    } else if (k === 'ArrowUp') {
      cycleLetter(entry.idx, -1);
    } else if (k === 'ArrowDown') {
      cycleLetter(entry.idx, 1);
    } else if (k === 'Enter') {
      confirmEntry();
    }
    e.preventDefault();
    return;
  }

  const k = e.key.toLowerCase();
  if (k === 'f') {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  } else if (k === 'm') {
    settings.muted = toggleMute();
    saveSettings();
  } else if ((k === 'enter' || k === ' ') && state !== STATE.PLAY) {
    e.preventDefault();
    onPress(W / 2, H / 2);
  }
});

window.addEventListener('resize', resize);
resize();
bot.x = W / 2;
bot.y = H / 2;
requestAnimationFrame(frame);
