// Rubik's Cube solver v1 — G1-sandwich (depth-8 table) + Kociemba two-phase fallback.
// One program answers all 10 cubes in a single run, inside a 60s wall budget.
// Strategy: for each cube, try a G1-sandwich search (phase-1 DFS to depth 11,
// phase-2 read off a precomputed depth-8 table of the G1 subgroup) over 6
// views (3 whole-cube axes x {normal, inverse}). If no view yields a solution,
// fall back to a plain two-phase search. Everything is budgeted by node count,
// never by the clock, so two runs are byte-identical.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName, invertMoves } from './cube.ts';
import { initTables, solve as kitSolve } from './tables.ts';
import { buildG1Hash, sandwichFast } from './sandwich.ts';
import { axisRotations } from './rot.ts';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
const table = buildG1Hash(8);

for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  let bestLen = 99;
  const consider = (moves) => {
    if (moves && moves.length < bestLen) { best = moves; bestLen = moves.length; }
  };
  // Tier 1: G1-sandwich, phase-1 depth <= 11, over 6 views. Stop at 17 or better.
  for (const R of axisRotations()) {
    if (bestLen <= 17) break;
    const rotated = Cube.fromFacelets(R.rotate(facelets));
    for (const inv of [false, true]) {
      if (bestLen <= 17) break;
      const target = inv ? rotated.inverse() : rotated;
      const r = sandwichFast(target, table, 11);
      if (r.moves) {
        let m = inv ? invertMoves(r.moves) : r.moves;
        m = R.unmapMoves(m);
        consider(m);
      }
    }
  }
  // Fallback: plain two-phase over the same 6 views (best of, 1M nodes each).
  // first:false searches the whole phase-1 tree at each depth, so it finds
  // the shortest phase-2 tail per view instead of the first one in DFS order.
  if (bestLen > 19) {
    for (const R of axisRotations()) {
      if (bestLen <= 19) break;
      const rotated = Cube.fromFacelets(R.rotate(facelets));
      for (const inv of [false, true]) {
        if (bestLen <= 19) break;
        const target = inv ? rotated.inverse() : rotated;
        const r = kitSolve(target, { maxLength: 22, nodes: 1000000, first: false });
        if (r.moves) {
          let m = inv ? invertMoves(r.moves) : r.moves;
          m = R.unmapMoves(m);
          consider(m);
        }
      }
    }
  }
  // Last resort: first solution found, always answers.
  if (best === null) {
    const r = kitSolve(cube, { maxLength: 22, nodes: 50000000, first: true });
    if (r.moves) consider(r.moves);
  }
  if (best === null) best = [];
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
