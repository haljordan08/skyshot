# SKYSHOT

A 45-second aim challenge built for the Cloud9 booth.
**Entry for Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, Category 3 (Event Mini Game).**

**▶ Play it: https://haljordan08.github.io/skyshot/**

Walk up, tap the screen, and shoot drones out of the sky. Hit the gold core for a crit, chain hits for up to a 5x combo, survive overtime at double points, and put your initials on the board. Hit an ALLY shield and you lose points and your combo.

![SKYSHOT gameplay](docs/screenshot-play.png)

## Why it works at a booth

| Booth need | How SKYSHOT handles it |
|---|---|
| Short sessions, a moving line | 45-second rounds (configurable) |
| Zero instructions needed | Attract mode plays a demo and shows the three rules |
| Bragging rights | Arcade-style top-10 boards (**Today** and **All-time** tabs) with 3-letter initials |
| Unattended screens | Results, initials and leaderboard time out and return to attract mode |
| Any hardware | Mouse, trackpad or touchscreen; scales to any resolution |
| Offline venues | Single-file build runs with no server and no internet |
| No licensing risk | Original art drawn in code; all sound synthesized in the browser |

## How to play

- **Drones (blue):** shoot before the timer ring runs out. Body hit = 100, gold core = 175.
- **QUICK bonus:** hit within 0.5 s of a drone appearing for +25%.
- **Combo:** every 4 consecutive hits raises the multiplier, up to x5. A miss, an escaped drone or an ally hit resets it.
- **Overtime:** the last 10 seconds score double.
- **ALLY shields (green):** don't shoot them, -250 points.

## Run it

ES modules need a local server (opening `index.html` directly from disk won't load them):

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open the printed URL. In a JetBrains IDE, right-click `index.html` and choose **Open In > Browser** to use the built-in server.

### Single-file booth build

```bash
node scripts/build-single.mjs
```

This writes `dist/skyshot.html`, the whole game in one file. Copy it to the booth machine and double-click it. No server or internet needed.

## Booth controls

| Key | Action |
|---|---|
| `F` | Toggle fullscreen |
| `M` | Mute / unmute |
| `Enter` / `Space` | Start or continue (outside a round) |
| `←` / `→` / `Tab` | Switch the leaderboard between Today and All-time (or tap the tabs) |
| `Shift+O` | Open the operator panel (not shown on screen; see below) |
| `?reset` in the URL | Clears the leaderboard, both Today and All-time (e.g. before a new event) |

The leaderboard is stored in the browser's localStorage on the booth machine. **Today** shows only scores set on the machine's current local date, so every event day starts with a fresh board while **All-time** keeps the record holders. A score that makes either board gets an initials prompt. The unattended board flips between the two tabs every few seconds (`boardTabSeconds` in `src/config.js`).

## Operator panel

Press `Shift+O` on the title, results or leaderboard screen to open a staff-only overlay. Use the mouse or touch, or the keyboard: `↑`/`↓` select, `←`/`→` change, `Enter` apply, `Esc` close.

| Setting | What it does |
|---|---|
| Round length | 30, 45 or 60 seconds (overtime stays the last 10 s) |
| Event name | Shown above the title card; pick from the presets in `CONFIG.operator.eventNames`, or none |
| Sound | On / off (same as `M`) |
| Leaderboard | Reset scores, with an in-game confirm step; the confirm cancels itself after 5 s |

Settings are saved on the machine in their own localStorage key, separate from the scores. Screen timers pause while the panel is open, and the panel closes itself after 45 s without input. It can't be opened during a round or while initials are being entered.

Scores from different round lengths share one leaderboard, so pick a length for the event and leave it, or reset the board when you change it.

## Tuning

Every gameplay number is in [`src/config.js`](src/config.js): round length, overtime window, spawn rates, target sizes, combo steps, points, and idle timeouts.

## Difficulty tuning

[`scripts/sim-difficulty.mjs`](scripts/sim-difficulty.mjs) plays hundreds of rounds with three simulated players and prints how each one scores. It imports the live values from `src/config.js`, so it always tests the current tuning. It needs only Node, with no install.

```bash
node scripts/sim-difficulty.mjs                       # 45 s rounds, current config
node scripts/sim-difficulty.mjs --seconds 30          # check another round length
node scripts/sim-difficulty.mjs --set endLife=1.2     # try a value without editing config.js
```

`--set` works for any `spawn` key or top-level number in the config and can be repeated. `--rounds` and `--seed` control the sample size and make runs repeatable.

The three player profiles:

| Profile | Meant to be | Reaction | Typical accuracy |
|---|---|---|---|
| casual | a first-time visitor at the booth | ~0.42 s | ~70% |
| average | someone who plays games regularly | ~0.34 s | ~80% |
| strong | a practised aim-game player | ~0.26 s | ~90% |

Each profile also sets a mouse-movement speed (Fitts' law), how much wider fast flicks land, how well they lead drifting drones, and how often they shoot an ally by mistake.

**The profiles are estimates, not measurements.** Use the simulator to compare one tuning against another. It won't predict real scores, so confirm any change with a few real players. The current tuning aims for casual players to keep landing hits until the end of the round, and for strong players to still lose some drones in the final third while scoring several times what a casual player does.

The simulator copies a few rules that live in `src/main.js` rather than the config (hit radius, ally size and life, play area). If you change those, update `RULES` at the top of the script.

## Project structure

```
index.html              entry page
src/config.js           all tuning values
src/main.js             game loop, states, rendering, input
src/audio.js            synthesized sound effects (Web Audio API)
src/leaderboard.js      localStorage leaderboard (Today / All-time) with memory fallback
src/operator.js         operator-panel settings, saved on the booth machine
src/style.css           page styles
scripts/build-single.mjs  bundles everything into dist/skyshot.html
scripts/sim-difficulty.mjs  simulates casual/average/strong players against config.js
```

No dependencies and no build step needed for development.

## Built with JetBrains tools

<!-- Fill this in with what you actually did. Judges read this section. -->

- **WebStorm:** _how you used it (e.g. debugging the game loop, refactors, built-in server)_
- **Junie / JetBrains Air:** _the tasks you gave the agent and what it changed_

## License

MIT. See [LICENSE](LICENSE).
