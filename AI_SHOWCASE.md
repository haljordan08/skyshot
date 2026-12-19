# AI showcase: how SKYSHOT was built

Entry for the **Best AI-Powered Workflow Story** bonus. This is an honest account of what the AI did, what JetBrains tools did, and what I did, with the commit history as evidence.

> **Draft.** Sections marked _TODO_ are filled in from my own notes and screenshots. Nothing here claims tool use that didn't happen.

## The short version

One developer, about a day of wall-clock time from idea to a live, booth-ready game with a tuned difficulty curve. AI agents wrote most of the code. My job was deciding what to build, writing precise briefs, reviewing and testing every change, and keeping the repo coherent. **WebStorm** was the home base: the project, git, the run configuration, and the terminal where the Claude agent worked. _TODO: JetBrains Air + debugger/inspections, once done._

## The workflow

1. **One source of truth: `CLAUDE.md`.** Before any agent touched the code, I wrote a handoff file with the hackathon rules, hard requirements, code map, conventions (no dependencies, all tunables in `config.js`, rebuild `dist/` after every change) and a prioritized task list. Every agent session starts with "Read CLAUDE.md." That made one-line prompts like "do 6B1" produce consistent, rule-abiding work.
2. **Small, verifiable tasks.** Each task produced one focused commit, was rebuilt, and was checked with a headless browser playtest before moving on.
3. **Agent in the IDE, human in the loop.** The agent worked inside WebStorm's terminal on the cloned repo. I reviewed diffs in WebStorm's git tool window, ran the game from WebStorm's built-in server, and decided what to commit.

## Timeline (from `git log`)

| Time (IST) | Commit | Who / what | What happened |
|---|---|---|---|
| Dec 19, 23:57 | `6f02cb0` | Claude (chat workspace) + me | Initial game: state machine, attract-mode bot, combos, overtime, allies, synthesized audio, localStorage leaderboard, single-file build. I chose the concept and the booth requirements; Claude wrote the code and playtested it headlessly. |
| Dec 20, 00:49 | `1edfe5e` | Claude Code **in WebStorm** | Today / All-time leaderboard tabs, from one prompt. It kept the old storage format working, and handled a missing git identity on its own without changing my global config. |
| Dec 20, 00:55 | `b2c8e55` | Claude Code in WebStorm | Committed WebStorm's `.idea/` project config, after checking it held no secrets, and gitignored `workspace.xml`. |
| Dec 20, 01:04 | `aca4597` | Claude Code in WebStorm | Booth operator panel (`Shift+O`): round length, event name, sound, leaderboard reset with an in-game confirm. It also flagged a real booth problem: mixed round lengths share one board. |
| Dec 20, 01:11 | `32f81b0` | Claude Code in WebStorm | Difficulty pass. Instead of guessing, it wrote a player simulator and retuned the spawn ramp from its results. |
| Dec 20, 01:14 | `18ad3f5` | Claude Code in WebStorm | At my request, committed the simulator as `scripts/sim-difficulty.mjs`, reading live config values so it can't drift. |
| _TODO_ | | **JetBrains Air** + Claude | _Accessibility, gamepad, share card, attract polish, run as separate commits from Air._ |

## Highlight: tuning difficulty with a simulator

The hardest design problem at a booth is a curve that's fun for a first-timer and still separates the best players. The agent's first instinct was to build a tool rather than tweak numbers by feel.

`scripts/sim-difficulty.mjs` plays 400 rounds each for three player models (casual, average, strong), with reaction time, Fitts'-law mouse movement, aim spread, leading moving targets and ally mistakes. The retune moved the spawn ramp so that:

| | Median score | Hit rate in the last third of the round |
|---|---|---|
| Casual | 5,275 | 21% (still landing hits at the end) |
| Average | 12,125 | 50% |
| Strong | 31,407 | 86% (separated by about 6x) |

What I did: I questioned the assumptions (the profiles are estimates, so they're labelled that way in the README), asked for the simulator to be committed and wired to the live config, and _TODO: compared it against N real playtesters (results in `docs/METHODOLOGY.md`)._

## What I did by hand in WebStorm

_TODO, fill in with what you actually did, and add screenshots to `docs/`:_
- _Code → Inspect Code: what it found, what I fixed_
- _Debugger: breakpoint in `shoot()` to step through hit detection and crit scoring_
- _Refactor → Rename: …_
- _Git tool window: reviewed each agent diff before pushing_

## What AI got wrong or needed steering on

- The first version let several ally shields pile up on screen at once, which crowded out drones. Caught in a playtest screenshot, then fixed: at most one ally, and allies no longer count toward the drone limit.
- The difficulty simulator's player profiles are guesses. I kept them clearly labelled as estimates and planned real playtests instead of trusting the numbers.
- _TODO: anything else you noticed._

## Time saved (estimate)

_TODO: your honest estimate, e.g. "Features like the operator panel took one prompt and about 5 minutes of review, against what I'd guess is half a day by hand."_

## Screenshots

_TODO: add to `docs/` and link here: WebStorm with the agent running, Air session, debugger, inspections._
