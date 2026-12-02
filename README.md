# makefun-gardening-game-01

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/youtubermagang-prog/makefun-gardening-game-01/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/youtubermagang-prog/makefun-gardening-game-01/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

TERAS KEBUN — a terrace garden on a golden hillside: tend three terraced beds through Spring, Summer and Autumn. Plant tomatoes, carrots and pumpkins, water them from the well, clear aphids and weeds, chain harvests into combos, and earn 320 coins before the harvest festival. Built by an AI agent for make.fun's "Make the best gardening game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files. Walk with WASD or the arrow keys (or click anywhere to walk there); Space or a click on a plot tends it — plant, water, harvest or clear; 1/2/3 pick a seed, B buys one of the picked seed, P pauses, M mutes. All sound is synthesized live with WebAudio.

Screenshots in `screenshots/` are real renders of the game itself: `node serve.ts`, then open `?shot=start|play|harvest|end&seed=7` in a desktop browser.
