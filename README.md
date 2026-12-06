# Rubik's Cube Solver — make.fun bounty entry

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/breinzzy/rubik06-solver-entry/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/breinzzy/rubik06-solver-entry/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

G1-sandwich solver: a backward BFS table holds every phase-2 (G1) state within
8 moves of solved; a phase-1 DFS from the cube looks each reached G1 state up
in the table, so d1 + table distance is an exact solution length. Run over six
views (three up-axes × cube/inverse), phase-1 depth ≤ 11, inside the 60 s
budget. Cubes the sandwich misses fall back to a plain Kociemba two-phase
search (best of six views, 1M nodes each). Deterministic: every search is
bounded by node counts, never the clock, so two runs write identical bytes.

Run: `node /bot/main.ts` (reads `$MAKEFUN_INPUT_DIR`, writes
`$MAKEFUN_OUTPUT_DIR`).

Practice set (10 cubes): lengths 19, 20, 21, 19, 19, 19, 20, 19, 20, 16
(avg 19.0), score 696,723, wall ~25 s. Unseen-set validation (kit generator,
3 fresh sets): 733,682 / 731,909 / 672,020.
