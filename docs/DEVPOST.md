# Devpost submission text (copy-paste)

Fill in the **[brackets]** before submitting.

---

**Project name:** SKYSHOT

**Tagline:** A 45-second, booth-ready aim challenge that teaches itself, runs offline, and keeps the line moving.

**Category:** 3: Event Mini Game

**Links**
- Play: https://haljordan08.github.io/skyshot/
- Repo: https://github.com/haljordan08/skyshot
- Video: [YouTube link]
- Bonus (AI workflow story): https://github.com/haljordan08/skyshot/blob/main/AI_SHOWCASE.md

---

## Description

SKYSHOT is an aim game designed around how event booths actually work: a line of people, no time for instructions, screens left unattended, unknown hardware and unreliable Wi-Fi.

**How it plays.** Walk up, tap, and you have 45 seconds to shoot drones out of the sky before they escape. Hit the gold core for a crit, react fast for a QUICK bonus, and chain hits for up to a x5 combo. Don't shoot the green ALLY shields, which cost points and break your combo. The last 10 seconds are overtime at double points, so every round ends at its peak. Finish in the top 10 and enter your initials.

**Built for booths**
- **Teaches itself:** when idle, a demo bot plays with the three rules on screen, alternating with the leaderboard.
- **Never gets stuck:** results, initials and leaderboard all time out back to attract mode.
- **Today and All-time leaderboards:** each event day starts with a board new visitors can win, while records stay visible.
- **Hidden operator panel (Shift+O):** staff set round length (30/45/60 s), the event name, sound, and reset the board with an in-game confirm. No code needed.
- **Any hardware:** mouse, trackpad or touch, any resolution.
- **Fully offline:** zero dependencies and zero network calls; a one-file build runs by double-clicking it.
- **No IP risk:** original name and art drawn in code; every sound synthesized with the Web Audio API.

**Tuned with data.** A difficulty simulator plays hundreds of rounds with casual, average and strong player models against the live config. With the current tuning, casual players still land hits at the end of a round, while strong players score about 6x more and still drop drones in the final third.

## How we used JetBrains tools

[Fill in truthfully, for example:]
- **WebStorm:** the project's home: cloned from GitHub, ran the game on the built-in server, reviewed every agent diff in the git tool window, [debugger: breakpoint in `shoot()` to verify crit scoring], [Inspect Code: what it found and fixed]. The `.idea/` folder is committed.
- **[JetBrains Air with Claude]:** [which features it built, e.g. accessibility mode, gamepad support, share card], each as a separate commit.
- **Claude Code in WebStorm's terminal:** Today/All-time tabs, operator panel, difficulty simulator and retune.

## Methodology (short)

We listed what a booth demands (fast turnover, zero instructions, unattended screens, any hardware, offline, staff control, a fair leaderboard, no IP risk) and designed a feature against each. Aiming was chosen because everyone understands it; combos, crits, overtime and allies add depth for skilled players without adding rules for new ones. Difficulty was tuned with a player simulator and checked with real playtests [N players: results]. Every change is verified with a headless browser playtest. Full write-up: https://github.com/haljordan08/skyshot/blob/main/docs/METHODOLOGY.md

## Built with

JavaScript, HTML5 Canvas, Web Audio API, WebStorm, [JetBrains Air], Claude, Playwright (testing), GitHub Pages
