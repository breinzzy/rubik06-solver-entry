// Sandwich solver (my own implementation): G1 depth-8 table + single DFS to d1max.
// At every G1 node, look up optimal phase-2 tail in the table.
import { Cube } from './cube.ts';
import { initTables, COORD, cornerParity, NEXT1, NEXT2, MOVES2, PARITY_MOVE, N_SLICE1, TABLES as T } from './tables.ts';

export const g1Key = (a, b, c, p) => ((a * 20160 + b) * 24 + (c % 24)) * 2 + p;

// Typed-array hash table: key Float64, dist Uint8. Empty key = -1.
export function buildG1Hash(maxD) {
  initTables();
  const SZ = 1 << 23, MASK = SZ - 1;
  const keys = new Float64Array(SZ).fill(-1);
  const dist = new Uint8Array(SZ);
  const put = (k, d) => {
    let s = ((k * 2654435761) >>> 0) & MASK;
    while (keys[s] !== -1 && keys[s] !== k) s = (s + 1) & MASK;
    if (keys[s] === -1) { keys[s] = k; dist[s] = d; return true; }
    return false;
  };
  const get = (k) => {
    let s = ((k * 2654435761) >>> 0) & MASK;
    while (keys[s] !== -1) { if (keys[s] === k) return dist[s]; s = (s + 1) & MASK; }
    return undefined;
  };
  let cap = 1 << 20;
  let q = new Int32Array(cap * 6);
  const setQ = (i, a, b, c, p, l, d) => { const o = i * 6; q[o] = a; q[o + 1] = b; q[o + 2] = c; q[o + 3] = p; q[o + 4] = l; q[o + 5] = d; };
  setQ(0, 0, 0, 0, 0, 6, 0);
  put(0, 0);
  let head = 0, tail = 1, count = 1;
  while (head < tail) {
    const o = head * 6;
    const a = q[o], b = q[o + 1], c = q[o + 2], p = q[o + 3], l = q[o + 4], d = q[o + 5];
    head++;
    if (d >= maxD) continue;
    const nx2 = NEXT2[l];
    for (let i = 0; i < nx2.length; i++) {
      const m = nx2[i];
      const na = T.URFtoDLF[a * 18 + m], nb = T.URtoDF[b * 18 + m], nc = T.FRtoBR[c * 18 + m], np = PARITY_MOVE[p][m];
      const k = g1Key(na, nb, nc, np);
      if (put(k, d + 1)) {
        if (tail >= cap) { const nq = new Int32Array(cap * 2 * 6); nq.set(q); q = nq; cap *= 2; }
        setQ(tail, na, nb, nc, np, (m / 3) | 0, d + 1);
        tail++; count++;
      }
    }
  }
  return { get, size: count };
}

export function g1TailH(table, a, b, c, p) {
  const mv = [];
  let d = table.get(g1Key(a, b, c, p));
  if (d === undefined) return null;
  while (d > 0) {
    let ok = false;
    for (const m of MOVES2) {
      const na = T.URFtoDLF[a * 18 + m], nb = T.URtoDF[b * 18 + m], nc = T.FRtoBR[c * 18 + m], np = PARITY_MOVE[p][m];
      if (table.get(g1Key(na, nb, nc, np)) === d - 1) { mv.push(m); a = na; b = nb; c = nc; p = np; d--; ok = true; break; }
    }
    if (!ok) return null;
  }
  return mv;
}

// Fast sandwich: DFS tracks (flip, twist, slice, parity); G1 coords replayed at H-states.
export function sandwichFast(cube, table, d1max, nodeBudget = Infinity) {
  initTables();
  const fl0 = COORD.flip.get(cube), tw0 = COORD.twist.get(cube), fr0 = COORD.FRtoBR.get(cube);
  const sl0 = (fr0 / 24) | 0, pa0 = cornerParity(cube);
  const uf0 = COORD.URFtoDLF.get(cube), ul0 = COORD.URtoUL.get(cube), bd0 = COORD.UBtoDF.get(cube);
  const path = new Int8Array(32);
  let spent = 0, best = null, bestLen = 99, bd1 = -1, bd2 = -1, stop = false;
  const SF = T.sliceFlip, ST = T.sliceTwist, FL = T.flip, TW = T.twist, FR = T.FRtoBR, UF = T.URFtoDLF, UL = T.URtoUL, BD = T.UBtoDF, MG = T.merge, PM = PARITY_MOVE;
  function dfs(d, fl, tw, sl, last, pa) {
    if (++spent > nodeBudget) { stop = true; return; }
    const hA = SF[N_SLICE1 * fl + sl], hB = ST[N_SLICE1 * tw + sl];
    const h2 = hA > hB ? hA : hB;
    if (h2 > d1max - d) return;
    if (d + h2 >= bestLen) return;
    if (h2 === 0) {
      let uf = uf0, fr = fr0, ul = ul0, bd = bd0;
      for (let i = 0; i < d; i++) {
        const m = path[i];
        uf = UF[uf * 18 + m]; fr = FR[fr * 18 + m]; ul = UL[ul * 18 + m]; bd = BD[bd * 18 + m];
      }
      const ud = MG[ul * 336 + bd];
      if (ud >= 0) {
        const d2 = table.get(g1Key(uf, ud, fr, pa));
        if (d2 !== undefined && d + d2 < bestLen) {
          const tail = g1TailH(table, uf, ud, fr, pa);
          if (tail !== null) { best = Array.from(path.subarray(0, d)).concat(tail); bestLen = d + d2; bd1 = d; bd2 = d2; }
        }
      }
      if (d >= d1max) return;
    } else if (d >= d1max) return;
    const nx = NEXT1[last];
    for (let i = 0; i < nx.length; i++) {
      const m = nx[i];
      path[d] = m;
      dfs(d + 1, FL[fl * 18 + m], TW[tw * 18 + m], (FR[sl * 24 * 18 + m] / 24) | 0, (m / 3) | 0, PM[pa][m]);
      if (stop) return;
    }
  }
  dfs(0, fl0, tw0, sl0, 6, pa0);
  return { moves: best, nodes: spent, split: bd1 >= 0 ? [bd1, bd2] : null };
}
