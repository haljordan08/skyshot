# Methodology

How SKYSHOT approaches Category 3: *build a mini game playable at a Cloud9 booth or event.*

## 1. The problem: a booth is not a living room

A game at an event booth is played under conditions most games aren't designed for:

| Booth reality | What it demands from the game |
|---|---|
| A line of people waiting | Short, fixed-length sessions with fast turnover |
| Passers-by who never read instructions | Rules that can be learned by watching for a few seconds |
| Screens often left unattended | Every screen must recover by itself, with no stuck states |
| Unknown hardware: laptop, kiosk touchscreen, TV, sometimes a controller | Any input, any resolution |
| Unreliable venue Wi-Fi | Must run fully offline |
| Staff who aren't developers | Settings changeable without touching code |
| Players who want to come back and win | A visible, fair, resettable leaderboard |
| A sponsor's brand on show | No third-party IP or licensing risk |

We treated each row as a requirement and designed against it, rather than starting from a game idea and adapting it afterwards.

## 2. Design decisions

### A 45-second aim challenge
Aiming is the one mechanic every visitor already understands, gamer or not. A fixed round length makes the booth's throughput predictable: about one player per minute including the leaderboard. The round length is configurable to 30, 45 or 60 s from the operator panel, so staff can speed up a long line.

### Depth for regulars, without extra rules for first-timers
The core loop is "click the drone." Everything else adds depth for skilled players without adding rules for new ones:
- **Gold core = crit.** You can see it without being told.
- **QUICK bonus** for fast reactions, and a **combo multiplier** up to x5 for consecutive hits, which rewards consistency.
- **Overtime:** the last 10 s score double, so every round ends at its most exciting point and late comebacks are possible.
- **ALLY shields:** one green "don't shoot" target at a time. It adds a decision to every click, which separates strong players from fast clickers, and it's the moment spectators react to.

### Learn by watching: attract mode
When nobody is playing, a demo bot plays the game on screen with the three rules shown, alternating with the leaderboard. People in line learn the game before their turn, and the screen draws people in.

### No stuck screens
Results, initials entry and the leaderboard all time out and return to attract mode. Initials auto-submit if a player walks away. The game clock is capped per frame, so a backgrounded tab can't skip a round.

### A leaderboard built for events
- An arcade-style **top 10 with 3-letter initials**, typed or entered with on-screen arrows on touch screens.
- **Today** and **All-time** tabs: every event day starts with a fresh board people can realistically top, while the record holders stay visible.
- Stored locally on the booth machine, with an in-memory fallback if storage is locked down. A `?reset` URL or the operator panel clears it.

### Staff control without code: the operator panel
`Shift+O` opens a hidden staff overlay: round length, the event name shown on the title card, sound, and a leaderboard reset with an in-game confirm that cancels itself. It closes itself if left open, and it can't be opened mid-round.

### Any hardware, any venue
- Everything is drawn on one canvas scaled to the screen, so it works from phones to large displays. Pointer events cover mouse, pen and touch.
- **Zero dependencies and zero network calls.** A build script inlines the whole game into one HTML file (`dist/skyshot.html`) that runs by double-clicking it, with no server or internet.

### No IP risk
The name, art and sound are all original. Visuals are drawn in code and every sound effect is synthesized with the Web Audio API, so there are no asset files to license. Nothing references Riot titles or uses the Cloud9 logo.

## 3. Tuning with data, not guesses

The hardest booth problem is difficulty. The game has to be fun for someone who has never played an aim game, and still separate the best players on the board.

We built a **difficulty simulator** (`scripts/sim-difficulty.mjs`). It plays hundreds of rounds with three player profiles (casual, average and strong), each with its own reaction time, mouse speed (Fitts' law), aim spread, ability to lead moving targets, and ally mistakes. It reads the live values from `src/config.js`, so any tuning change can be checked the same way.

Results with the current tuning (400 rounds each, 45 s):

| Player | Median score | Accuracy | Hit rate by third of the round |
|---|---|---|---|
| Casual | 5,275 | 70% | 84% / 50% / 21% |
| Average | 12,125 | 80% | 100% / 90% / 50% |
| Strong | 31,407 | 91% | 100% / 100% / 86% |

What this tells us:
- **Casual players still land hits at the end of the round.** A drone's lifetime limits them, so drones live long enough that late-round hits stay possible.
- **Strong players are clearly separated:** about 6x the casual median, and most reach the x5 combo. The spawn rate limits them, so spawns get faster and more drones appear on screen as the round goes on.
- **Even strong players drop drones in the final third**, so there's always room to improve, which keeps people coming back to the leaderboard.

The profiles are estimates, not measurements. The simulator compares one tuning against another rather than predicting real scores, so we confirm changes with real players.

<!-- TODO: replace with real playtest results before submitting -->
**Real playtests:** _N players, median score X, casual players' late-round hits: …, what we changed as a result: …_

## 4. Verification

- A headless browser playtest (Playwright) drives every screen, from attract mode through the round, overtime, results, initials and the leaderboard, on desktop and phone sizes, and checks for zero console errors after every change.
- The difficulty simulator is rerun after any tuning change.
- The live build is at https://haljordan08.github.io/skyshot/, with the offline build in `dist/`.

## 5. What we'd add with more time

- Separate leaderboards per round length, so 30 s and 60 s scores never compete.
- A second-screen "spectator" view showing the live leaderboard.
- Optional export of the day's leaderboard for prize draws.
