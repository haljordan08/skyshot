# CLAUDE.md: SKYSHOT handoff

Context for a Claude Code session continuing this project. Read fully before changing anything.

## 1. What this is

**SKYSHOT** is a booth-ready browser aim game, our entry for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**, **Category 3: Event Mini Game**.

- Hackathon page: https://cloud9.devpost.com · Rules: https://cloud9.devpost.com/rules
- Entrant: solo, registered on Devpost (JetBrains trial codes arrive by email within 5 business days of registering).
- Status: the game is built, playable end to end, and tested headlessly with no console errors. What's left is polishing, the JetBrains-tool work, and the submission assets.

## 2. Hackathon facts (verified from the official pages, 2026-12-19)

### Deadline
- Submission period: **Nov 17, 2026 11:00 PT → Jan 12, 2027 11:00 PT** (= **Jan 13, 00:30 IST**). Target submitting by **Jan 10**.
- Judging Jan 27 – Feb 3, 2027; winners around Feb 8.
- Drafts can be edited until the deadline; nothing substantive after.

### Eligibility
- Above the age of majority where you live. India is eligible. (Excluded: Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, and sponsor/Devpost/JetBrains/GRID staff and their families.)

### Category 3 brief
"Build a mini game playable at a Cloud9 booth or event." Rider is recommended, not required. If it's inspired by a Riot title, it must use **original names, art and assets** and follow Riot's developer policies. **SKYSHOT uses no Riot or Cloud9 IP:** original name, all visuals drawn in code, all sound synthesized. Keep it that way: no Cloud9 logo, no VALORANT/LoL names, characters, maps or sounds.

### Hard requirements (a missing one = disqualified)
| Requirement | Detail | Status |
|---|---|---|
| Use ≥1 JetBrains tool | Any JetBrains IDE (WebStorm fits), JetBrains Air, or Junie. Stage 1 is pass/fail on "reasonably applies JetBrains tools" | **TODO, must be real** (see §6) |
| New or significantly updated during the period | Created Dec 19, 2026, so it's in the window | ✅ |
| Public repo | GitHub/GitLab/Bitbucket with all source, assets and run instructions | ✅ https://github.com/haljordan08/skyshot |
| Open-source license | LICENSE at the repo root, **visible in the repo's About section** (GitHub detects it automatically) | ✅ MIT, © 2026 Keda Thong |
| Commit `.idea` / `.junie` / `.air` | Encouraged as evidence of tool use | ✅ `.idea/` committed (`workspace.xml` gitignored). `.junie/` / `.air/` still TODO once used |
| Working demo | Website → live demo link | ✅ https://haljordan08.github.io/skyshot/ (GitHub Pages, main branch root) |
| Text description | Features + **which JetBrains tools were used and what each did** | Draft in `docs/DEVPOST.md` (fill the JetBrains section truthfully) |
| Methodology write-up | Approach + how it solves the category problem | ✅ Draft in `docs/METHODOLOGY.md` (add real playtest results) |
| Demo video | **Under 3 min**, public on YouTube, shows the project running on its intended device. **No third-party trademarks or copyrighted music** | TODO |
| Project matches its description | It must run as intended and match the video and text | Keep the docs in sync with the code |

### Judging
- Stage 1: pass/fail viability (fits the theme, reasonably applies JetBrains tools).
- Stage 2: **five equally weighted criteria**: technological implementation, design, potential impact, quality of idea, presentation.
- May include **automated AI-driven analysis** alongside human judges, so the repo itself should be clean, readable and well documented.

### Prizes
| Award | Cash | Extras |
|---|---|---|
| Category 3 winner | **$6,000** | $100 Cloud9 gift card, JetBrains All Products Pack (1 yr), GRID media package, GDC ticket + trip |
| Category 3 runner-up | **$2,000** | $100 gift card, JetBrains pack |
| Bonus: Best AI-Powered Workflow Story | **$1,000** | $100 gift card, JetBrains pack |

A project can win one category prize **plus** the bonus. The bonus entry is a short case study or video, with a URL, showing how AI or JetBrains tools (IDEs, Junie, Air) accelerated the build. The rules suggest something like an `AI_SHOWCASE.md` in the repo. The bonus is judged on how clearly it shows JetBrains/Junie/Air use.

### AI-assisted code
The rules don't prohibit it; they encourage it (the page mentions Air running agents like Junie, Codex and Claude). The general rules still apply: original work, owned by the entrant. **Never claim JetBrains tool use that didn't happen.**

## 3. The game

45-second rounds (configurable). The player shoots drones before they escape.

- Drone body = 100, gold core (crit) = 175. Hits within 0.5 s of spawn get the QUICK bonus (+25%).
- Combo: every 4 consecutive hits raises the multiplier, up to x5. A miss, an escaped drone or an ally hit resets it.
- Overtime: the last 10 s score double.
- ALLY shield (green diamond): shooting it costs -250 and resets the combo. At most one on screen.
- Difficulty ramps over the round: faster spawns, shorter life, smaller targets, drift, more drones alive.

Screens / state machine (`STATE` in `src/main.js`):
`ATTRACT` (demo bot + title card, alternating with the leaderboard) → `COUNTDOWN` (3-2-1) → `PLAY` → `RESULTS` (count-up + stats) → `ENTRY` (3-letter initials, if top 10) → `BOARD` → back to `ATTRACT` on idle.

Booth features: auto-timeouts on every post-round screen, top-10 localStorage leaderboard with memory fallback and **Today / All-time tabs**, a hidden **operator panel** (`Shift+O`: round length, event name, sound, leaderboard reset), `?reset` in the URL clears the board, `F` fullscreen, `M` mute, `Enter`/`Space` to start, mouse and touch both supported, a single-file offline build.

## 4. Code map

```
index.html                 entry page (loads src/main.js as an ES module)
src/config.js              ALL tuning numbers (round length, spawn curves, points, timeouts)
src/main.js                canvas game: setup, helpers, background, effects, targets,
                           round logic, attract-mode bot, HUD/screens, main loop, input
src/audio.js               Web Audio synth SFX (no audio files), mute toggle
src/leaderboard.js         localStorage top-10 with memory fallback, compare/qualify/rank, Today/All-time scopes
src/operator.js            operator-panel settings (round length, event name, mute), saved in their own localStorage key
src/style.css              full-screen canvas, cursor hidden, touch-action none
scripts/build-single.mjs   inlines everything → dist/skyshot.html (offline booth build)
scripts/sim-difficulty.mjs difficulty simulator: casual/average/strong player models vs live config.js
dist/skyshot.html          committed on purpose (judges/booth can double-click it)
docs/screenshot-*.png      README images
README.md                  player/booth docs; has a "Built with JetBrains tools" section to fill in
LICENSE                    MIT, © 2026 Keda Thong
```

Conventions:
- Plain ES modules, **no dependencies, no bundler** for development. Keep it that way.
- Everything is drawn on one `<canvas>`, with sizes scaled by `S` (reference resolution 1280×760, clamped 0.45–2).
- A game clock `now` advances by a clamped `dt` (≤50 ms), so hidden tabs don't skip time.
- Any new tunable goes in `src/config.js`.
- `build-single.mjs` strips `import` lines and `export` keywords and concatenates modules **in dependency order** (config → audio → leaderboard → operator → main). A new module must be added to its `modules` array in the right order, and must use only top-level `export const/function/let/class` forms. All modules share **one scope** in the single-file build, so top-level names must be unique across modules.
- After any change: `node scripts/build-single.mjs` and commit `dist/`.

## 5. Run and test

```bash
npx serve .                      # or: python3 -m http.server 8000  (ES modules need a server)
node scripts/build-single.mjs    # offline single-file build
```

A headless playtest is how we verified it. Make a test copy of `dist/skyshot.html` with `roundSeconds: 12`, `overtimeSeconds: 4`, and `let targets = []; window.__t = () => targets;` injected. Then use Playwright to click at `window.__t()` drone positions, screenshot each state, and assert no `pageerror` or console errors. Do this in a temp folder; don't commit the debug hook.

## 6. Next steps, in priority order

### A. Make the JetBrains usage genuine (required, Stage 1 gate)
Open this repo in **WebStorm** (or run this Claude Code session inside **JetBrains Air**, or from WebStorm's terminal; Air officially supports Claude as an agent) and do real work there. Give Junie/Air concrete tasks from list B and keep notes (prompt → what changed → what you fixed by hand). Commit `.idea/` (minus `workspace.xml`) and `.junie/`. These notes become the README section, the description and the bonus case study.

### B. Polish that moves the judging criteria
1. ✅ **Booth operator panel** (impact, design), done Dec 20: a hidden key (e.g. `Shift+O`) opens an overlay to set round length (30/45/60 s), reset the leaderboard with an in-game confirm (no `confirm()` dialogs), switch the event name shown on the title card, and toggle sound.
2. ✅ **Daily/session boards** (impact), done Dec 20: "Today" vs "All-time" tabs on the leaderboard.
3. ✅ **Difficulty sanity pass** (done Dec 20, see `scripts/sim-difficulty.mjs`) (implementation, quality of idea): check that a casual player scores something and a strong player clearly separates. Tune `config.js` only.
4. **Accessibility** (design): a colorblind-safe mode (ally shape already differs; add a pattern or outline option) and a reduced-flash option that respects `prefers-reduced-motion`.
5. **Gamepad support** via the Gamepad API (booths often use controllers): stick moves the crosshair, A shoots.
6. **Share card** (impact): on results, generate a PNG scorecard on a canvas the player can photograph, or show a QR code (generated in code, no network).
7. **Attract-mode polish**: the demo bot occasionally "misses", and the title card shows a rotating tip.

Do not add Riot/Cloud9 IP, external assets that need licenses, or network calls.

### C. Submission assets
1. `LICENSE`: real name ✅. README: fill in "Built with JetBrains tools" truthfully (TODO).
2. Draft ✅ (`AI_SHOWCASE.md`, fill the TODOs). `AI_SHOWCASE.md` for the bonus: timeline of the build, what AI (Claude, Junie/Air) did, what the human did, before/after examples, and time saved. Honest and specific.
3. Draft ✅. `docs/METHODOLOGY.md`: the booth problem (short sessions, no instructions, unattended screens, any hardware), design decisions, and how each feature solves it.
4. Deploy to a static host and add the link to the README.
5. Draft ✅ in `docs/VIDEO_SCRIPT.md`. Video script (under 2:45): hook → 20 s of gameplay → combo/overtime → initials + leaderboard → booth features (attract mode, timeouts, offline build, touch) → JetBrains workflow (show WebStorm/Junie on screen) → close. No copyrighted music (synth SFX only, or royalty-free with a license), no trademarks.
6. Devpost form: category 3, repo URL, demo URL, YouTube URL, description, methodology, bonus URL.

## 7. Guardrails
- Keep zero dependencies and zero network calls; the game must work offline.
- Keep `dist/skyshot.html` rebuilt and committed.
- Keep README and the description in sync with actual behavior (rule: the project must match its description).
- Don't use `alert`, `confirm` or `prompt`; build dialogs in-canvas.
- Run the headless playtest after every meaningful change.
