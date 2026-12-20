/* =====================================================================
 * Decision Hub – Classical MCDM, Fuzzy MCDM and Hybrid engines
 * Pure functions, no DOM. Runs client-side.
 * ===================================================================== */
(function (root) {
  'use strict';
  const sum = v => v.reduce((x, y) => x + y, 0);
  const max = v => Math.max(...v), min = v => Math.min(...v);
  const col = (A, j) => A.map(r => r[j]);

  // Saaty's random index (n = 1..15)
  const RI = [0, 0, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49, 1.51, 1.48, 1.56, 1.57, 1.59];

  function competitionRank(scores, desc = true) {
    return scores.map(x => 1 + scores.filter(y => desc ? y > x : y < x).length);
  }

  // ------------------------------------------------------------------
  // AHP – principal right eigenvector (power iteration), λmax, CI, CR
  // ------------------------------------------------------------------
  function AHP(A) {
    const n = A.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (!(A[i][j] > 0)) throw new Error('Pairwise comparison entries must be positive.');
    }
    let w = new Array(n).fill(1 / n), lambda = n;
    for (let it = 0; it < 10000; it++) {
      const Aw = A.map(r => sum(r.map((x, j) => x * w[j])));
      const s = sum(Aw), wn = Aw.map(x => x / s);
      const diff = Math.max(...wn.map((x, i) => Math.abs(x - w[i])));
      w = wn; lambda = s; // since sum(w)=1, sum(Aw)=λ at convergence
      if (diff < 1e-14) break;
    }
    const Aw = A.map(r => sum(r.map((x, j) => x * w[j])));
    lambda = sum(Aw.map((x, i) => x / w[i])) / n;
    const CI = n > 1 ? (lambda - n) / (n - 1) : 0;
    const ri = RI[n - 1] !== undefined ? RI[n - 1] : 1.59;
    const CR = ri > 0 ? CI / ri : 0;
    return { weights: w, lambdaMax: lambda, CI, RI: ri, CR, consistent: CR <= 0.1, rank: competitionRank(w) };
  }

  // ------------------------------------------------------------------
  // TOPSIS (Hwang & Yoon, 1981) – vector normalisation
  // X: m x n, w: weights (normalised to sum 1), types: 'benefit'|'cost'
  // ------------------------------------------------------------------
  function TOPSIS(X, w, types) {
    const m = X.length, n = X[0].length, sw = sum(w), W = w.map(x => x / sw);
    const norm = Array.from({ length: n }, (_, j) => Math.sqrt(sum(col(X, j).map(x => x * x))) || 1);
    const V = X.map(r => r.map((x, j) => W[j] * x / norm[j]));
    const Ap = [], An = [];
    for (let j = 0; j < n; j++) {
      const c = col(V, j);
      if (types[j] === 'cost') { Ap.push(min(c)); An.push(max(c)); } else { Ap.push(max(c)); An.push(min(c)); }
    }
    const Dp = V.map(r => Math.sqrt(sum(r.map((x, j) => (x - Ap[j]) ** 2))));
    const Dn = V.map(r => Math.sqrt(sum(r.map((x, j) => (x - An[j]) ** 2))));
    const C = Dp.map((d, i) => (d + Dn[i]) === 0 ? 0 : Dn[i] / (d + Dn[i]));
    return { V, Ap, An, Dp, Dn, C, weights: W, rank: competitionRank(C) };
  }

  // ------------------------------------------------------------------
  // VIKOR (Opricovic & Tzeng, 2004)
  // ------------------------------------------------------------------
  function VIKOR(X, w, types, v = 0.5) {
    const m = X.length, n = X[0].length, sw = sum(w), W = w.map(x => x / sw);
    const fb = [], fw = [];
    for (let j = 0; j < n; j++) {
      const c = col(X, j);
      if (types[j] === 'cost') { fb.push(min(c)); fw.push(max(c)); } else { fb.push(max(c)); fw.push(min(c)); }
    }
    const term = X.map(r => r.map((x, j) => fb[j] === fw[j] ? 0 : W[j] * (fb[j] - x) / (fb[j] - fw[j])));
    const S = term.map(sum), R = term.map(max);
    const Sb = min(S), Sw = max(S), Rb = min(R), Rw = max(R);
    const Q = S.map((s, i) => v * (Sw === Sb ? 0 : (s - Sb) / (Sw - Sb)) + (1 - v) * (Rw === Rb ? 0 : (R[i] - Rb) / (Rw - Rb)));
    const order = Q.map((q, i) => i).sort((a, b) => Q[a] - Q[b]);
    const a1 = order[0], a2 = order[1];
    const DQ = m > 1 ? 1 / (m - 1) : 0;
    const C1 = m > 1 ? (Q[a2] - Q[a1]) >= DQ : true;
    const bestS = S.indexOf(Sb), bestR = R.indexOf(Rb);
    const C2 = (S[a1] === Sb) || (R[a1] === Rb);
    let compromise;
    if (C1 && C2) compromise = [a1];
    else if (C1 && !C2) compromise = [a1, a2];
    else { compromise = []; for (const k of order) { if (Q[k] - Q[a1] < DQ) compromise.push(k); } }
    return { S, R, Q, rankQ: competitionRank(Q, false), rankS: competitionRank(S, false), rankR: competitionRank(R, false),
      C1, C2, DQ, compromise, bestS, bestR, weights: W };
  }

  // ------------------------------------------------------------------
  // Fuzzy AHP – Chang's extent analysis (Chang, 1996)
  // M: n x n array of TFNs [l,m,u]
  // ------------------------------------------------------------------
  function FAHP(M) {
    const n = M.length;
    const rowSum = M.map(r => [sum(r.map(t => t[0])), sum(r.map(t => t[1])), sum(r.map(t => t[2]))]);
    const tot = [sum(rowSum.map(t => t[0])), sum(rowSum.map(t => t[1])), sum(rowSum.map(t => t[2]))];
    const S = rowSum.map(t => [t[0] / tot[2], t[1] / tot[1], t[2] / tot[0]]);
    const V = (a, b) => { // V(a >= b)
      if (a[1] >= b[1]) return 1;
      if (b[0] >= a[2]) return 0;
      return (b[0] - a[2]) / ((a[1] - a[2]) - (b[1] - b[0]));
    };
    const Vm = S.map((a, i) => S.map((b, k) => i === k ? null : V(a, b)));
    const d = Vm.map(r => min(r.filter(x => x !== null).concat(n === 1 ? [1] : [])));
    const sd = sum(d);
    const w = d.map(x => sd > 0 ? x / sd : 1 / n);
    // consistency of the defuzzified (middle) matrix as an indicative check
    const mid = AHP(M.map(r => r.map(t => t[1])));
    return { S, V: Vm, d, weights: w, rank: competitionRank(w), crispCR: mid.CR, zeroWeights: d.filter(x => x === 0).length };
  }

  // ------------------------------------------------------------------
  // Fuzzy TOPSIS (Chen, 2000)
  // R: m x n TFN ratings, W: n TFN weights, types: 'benefit'|'cost'
  // ------------------------------------------------------------------
  function FTOPSIS(R, W, types) {
    const m = R.length, n = R[0].length;
    const Rn = R.map(r => r.map(t => t.slice()));
    for (let j = 0; j < n; j++) {
      const c = col(R, j);
      if (types[j] === 'cost') {
        const am = min(c.map(t => t[0]));
        for (let i = 0; i < m; i++) { const t = R[i][j]; Rn[i][j] = [am / t[2], am / t[1], am / t[0]].map(x => Number.isFinite(x) ? x : 0); }
      } else {
        const cs = max(c.map(t => t[2])) || 1;
        for (let i = 0; i < m; i++) { const t = R[i][j]; Rn[i][j] = [t[0] / cs, t[1] / cs, t[2] / cs]; }
      }
    }
    const V = Rn.map(r => r.map((t, j) => [t[0] * W[j][0], t[1] * W[j][1], t[2] * W[j][2]]));
    const dist = (a, b) => Math.sqrt(((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) / 3);
    const Dp = V.map(r => sum(r.map(t => dist(t, [1, 1, 1]))));
    const Dn = V.map(r => sum(r.map(t => dist(t, [0, 0, 0]))));
    const CC = Dp.map((d, i) => Dn[i] / (d + Dn[i]));
    return { Rn, V, Dp, Dn, CC, rank: competitionRank(CC) };
  }

  // ------------------------------------------------------------------
  // DELPHI-AHP-PEM (Memiş & Yıldız, 2026, Management Decision)
  //   D: m x n Delphi matrix (m practices, n experts/firms)
  //   W: 1 x n experience vector, H: m x 1 AHP weights of the alternatives
  // Faithful to Algorithm 1 / DELPHI_AHP_PEM.m (plus the zero-column
  // guard of Definition 3).
  // ------------------------------------------------------------------
  function DELPHI_AHP_PEM(D, W, H) {
    const m = D.length, n = D[0].length;
    if (W.length !== n) throw new Error('W must have one entry per expert (column of D).');
    if (H.length !== m) throw new Error('H must have one entry per alternative (row of D).');
    const B = D.map(r => r.map((x, j) => { const c = max(col(D, j)); return c !== 0 ? x / c : 1; }));
    const mw = max(W), W1 = W.map(x => mw !== 0 ? x / mw : 1);
    const F = [W1].concat(B);
    const pep = Array.from({ length: n }, (_, j) => sum(col(B, j)) / m);
    const s = B.map((r, i) => sum(r.map((x, j) => pep[j] * H[i] * W1[j] * x)));
    const ms = max(s), dm = s.map(x => ms !== 0 ? x / ms : 1);
    const op = []; dm.forEach((x, i) => { if (x === max(dm)) op.push(i + 1); });
    return { B, W1, F, pep, s, dm, op, rank: competitionRank(dm) };
  }

  // Hierarchical AHP helper: categories matrix C and local matrices per category
  function hierarchicalAHP(C, locals) {
    const top = AHP(C);
    const parts = locals.map(L => AHP(L));
    const global = [];
    parts.forEach((p, g) => p.weights.forEach(w => global.push(top.weights[g] * w)));
    return { top, parts, global };
  }

  // Robustness: multiplicative Gaussian noise (MATLAB randn) on H or D
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gaussFactory(seed) { const r = mulberry32(seed); return () => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }; }
  function toRank(scores) { const idx = scores.map((x, i) => i).sort((a, b) => scores[b] - scores[a]); const r = new Array(scores.length); idx.forEach((k, p) => { r[k] = p + 1; }); return r; }
  function spearman(r1, r2) { const n = r1.length; if (n < 2) return 1; const d2 = sum(r1.map((x, i) => (x - r2[i]) ** 2)); return 1 - 6 * d2 / (n * (n * n - 1)); }
  function robustness(D, W, H, target = 'H', p = 0.10, iters = 500, seed = 1) {
    const g = gaussFactory(seed), base = toRank(DELPHI_AHP_PEM(D, W, H).dm), K = base.length;
    const rho = [], dSum = new Array(K).fill(0), dMax = new Array(K).fill(0);
    const colsum0 = D[0].map((_, j) => sum(col(D, j)));
    for (let t = 0; t < iters; t++) {
      let Dp = D, Hp = H;
      if (target === 'H') {
        Hp = H.map(x => Math.max(x * (1 + p * g()), 0)); const sh = sum(Hp); Hp = Hp.map(x => x / sh);
      } else {
        Dp = D.map(r => r.map(x => Math.max(x * (1 + p * g()), 0)));
        const cs = Dp[0].map((_, j) => sum(col(Dp, j)));
        Dp = Dp.map(r => r.map((x, j) => (cs[j] > 0 && colsum0[j] > 0) ? x * colsum0[j] / cs[j] : x));
      }
      const r = toRank(DELPHI_AHP_PEM(Dp, W, Hp).dm);
      rho.push(spearman(base, r));
      r.forEach((x, i) => { const d = Math.abs(x - base[i]); dSum[i] += d; dMax[i] = Math.max(dMax[i], d); });
    }
    const meanRho = sum(rho) / iters;
    return { meanRho, minRho: min(rho), share95: rho.filter(x => x >= 0.95).length / iters, meanShift: dSum.map(x => x / iters), maxShift: dMax, stability: dSum.map(x => 1 - (x / iters) / K) };
  }

  const api = { AHP, TOPSIS, VIKOR, FAHP, FTOPSIS, DELPHI_AHP_PEM, hierarchicalAHP, robustness, competitionRank, RI };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DH_MCDM = api;
})(typeof window !== 'undefined' ? window : globalThis);
