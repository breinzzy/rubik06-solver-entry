// Whole-cube rotations via 3D coordinates + facelet relabeling.
// Gives the 3 axis choices (identity, x-rotation, z-rotation) used as solver views.
import { Cube, FACES } from './cube.ts';

// Face normals and (r,c) -> 3D position, derived from the kit net (verified vs CORNER/EDGE tables).
const NORMAL = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
const POS = {
  U: (r, c) => [c - 1, 1, r - 1],
  R: (r, c) => [1, 1 - r, 1 - c],
  F: (r, c) => [c - 1, 1 - r, 1],
  D: (r, c) => [c - 1, -1, 1 - r],
  L: (r, c) => [-1, 1 - r, c - 1],
  B: (r, c) => [1 - c, 1 - r, -1],
};
// inverse: given face + 3D pos -> (r,c)
function rc(face, p) {
  const [x, y, z] = p;
  switch (face) {
    case 'U': return [z + 1, x + 1];
    case 'R': return [1 - y, 1 - z];
    case 'F': return [1 - y, x + 1];
    case 'D': return [1 - z, x + 1];
    case 'L': return [1 - y, z + 1];
    case 'B': return [1 - y, 1 - x];
  }
}
const key3 = (v) => v.join(',');
const NORMAL_BY_KEY = {};
for (const f of FACES) NORMAL_BY_KEY[key3(NORMAL[f])] = f;
function flat(face, r, c) { return FACES.indexOf(face) * 9 + r * 3 + c; }

// All 24 proper rotations: images of +x,+y,+z as signed axes with det +1.
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const ROTATIONS = [];
for (const ix of AXES) for (const iy of AXES) {
  if (ix[0] * iy[0] + ix[1] * iy[1] + ix[2] * iy[2] !== 0) continue;
  const iz = cross(ix, iy);
  if (!AXES.some((a) => a[0] === iz[0] && a[1] === iz[1] && a[2] === iz[2])) continue;
  ROTATIONS.push([ix, iy, iz]); // columns: images of e_x, e_y, e_z
}
function applyMat(M, v) {
  // M columns are images of basis vectors: M*v = vx*col0 + vy*col1 + vz*col2
  return [v[0] * M[0][0] + v[1] * M[1][0] + v[2] * M[2][0], v[0] * M[0][1] + v[1] * M[1][1] + v[2] * M[2][1], v[0] * M[0][2] + v[1] * M[1][2] + v[2] * M[2][2]];
}
// For rotation R (matrix M): face f -> face whose normal is M*normal(f); color relabel c -> that face letter.
// rotateFacelets: out[flat(n2,p2)] = Rcolor[str[flat(n,p)]].
export function makeRotation(M) {
  const faceMap = {}; // original face -> rotated face (where its normal goes)
  const colorMap = {}; // color letter -> relabeled letter
  for (const f of FACES) {
    const n2 = applyMat(M, NORMAL[f]);
    faceMap[f] = NORMAL_BY_KEY[key3(n2)];
    colorMap[f] = faceMap[f];
  }
  const perm = new Array(54); // perm[oldIndex] = newIndex
  for (let fi = 0; fi < 6; fi++) {
    const f = FACES[fi];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const p2 = applyMat(M, POS[f](r, c));
      const n2 = applyMat(M, NORMAL[f]);
      const f2 = NORMAL_BY_KEY[key3(n2)];
      const [r2, c2] = rc(f2, p2);
      perm[flat(f, r, c)] = flat(f2, r2, c2);
    }
  }
  // move face map: a move on rotated-frame face g = move on original face f with faceMap[f]=g
  const invFaceMap = {};
  for (const f of FACES) invFaceMap[faceMap[f]] = f;
  return {
    faceMap, colorMap, perm,
    rotate(str) {
      const out = new Array(54);
      for (let i = 0; i < 54; i++) out[perm[i]] = colorMap[str[i]];
      return out.join('');
    },
    // map a solution found in the rotated frame back to the original frame
    unmapMoves(moves) { return moves.map((m) => FACES.indexOf(invFaceMap[FACES[(m / 3) | 0]]) * 3 + (m % 3)); },
  };
}
export const ROT24 = ROTATIONS.map(makeRotation);
// The 3 axis choices: identity (UD stays UD), x-rotation (F becomes U), z-rotation (R becomes U).
// Find rotations whose faceMap sends U->U (identity-ish, 4 of them), U->F, U->R.
export function axisRotations() {
  const pick = (target) => ROT24.find((r) => r.faceMap.U === target);
  return [pick('U'), pick('F'), pick('R')];
}
