/* =====================================================================
 * Decision Hub – Soft Decision-Making (SDM) Engine
 * ---------------------------------------------------------------------
 * Line-by-line JavaScript ports of the MATLAB reference implementations
 * published with the fpfs-matrix configuration papers (Enginoğlu, Memiş
 * et al., 2018–2021) and PEM (Enginoğlu & Çağman, 2020).
 *
 * Conventions (identical to the MATLAB codes):
 *   - An fpfs-matrix a is an m x n array: row 0 holds the parameter
 *     membership degrees a(1,:) (= mu(x_j)), rows 1..m-1 hold the
 *     alternatives' membership degrees.
 *   - A stack of t fpfs-matrices (MATLAB at(:,:,k)) is an array of t
 *     m x n matrices: at[k][i][j].
 *   - A cell array of fpfs-matrices (MATLAB att{k}) is an array of
 *     matrices that share m but may differ in n.
 *   - Index sets (R) are given 1-based, exactly as in MATLAB.
 *   - Every function returns { s, dm, op } where op is 1-based.
 *
 * MATLAB quirks are reproduced on purpose (they are commented with
 * "faithful:") so that the web results coincide with the published
 * MATLAB outputs. Runs entirely client-side; no data leaves the page.
 * ===================================================================== */
(function (root) {
  'use strict';

  // ------------------------------------------------------------------
  // Helpers (MATLAB semantics)
  // ------------------------------------------------------------------
  const EPS = 0.0001; // "eps<<1 is a positive constant" in the MATLAB codes

  function vmax(v) { let r = NaN; for (const x of v) { if (!Number.isNaN(x) && (Number.isNaN(r) || x > r)) r = x; } return r; }
  function vmin(v) { let r = NaN; for (const x of v) { if (!Number.isNaN(x) && (Number.isNaN(r) || x < r)) r = x; } return r; }
  function vsum(v) { let r = 0; for (const x of v) r += x; return r; }
  function vprod(v) { let r = 1; for (const x of v) r *= x; return r; }
  function sign(x) { return x > 0 ? 1 : (x < 0 ? -1 : 0); }
  function col(A, j) { return A.map(r => r[j]); }
  function zeros(r, c) { return Array.from({ length: r }, () => new Array(c).fill(0)); }
  function argmaxFirst(v) { let k = 0; for (let i = 1; i < v.length; i++) if (v[i] > v[k]) k = i; return k; }
  function rows(A) { return A.length; }
  function cols(A) { return A[0].length; }

  // MATLAB normalise() used throughout the codes
  function normalise(a) {
    const mx = vmax(a), mn = vmin(a);
    if (mx !== mn) return a.map(x => (x - mn) / (mx - mn));
    return a.map(() => 1);
  }
  // dm(i)=s(i)/max(s) if max(s)~=0 else 1
  function dmByMax(s) {
    const mx = vmax(s);
    return s.map(x => (mx !== 0 ? x / mx : 1));
  }
  // MBR01-type: (s+|min|)/(max+|min|), all ones when max=min=0
  function dmShift(s) {
    const mx = vmax(s), mn = vmin(s);
    return s.map(x => (mx === 0 && mn === 0) ? 1 : (x + Math.abs(mn)) / (mx + Math.abs(mn)));
  }
  function opFrom(v) {
    const mx = vmax(v); const op = [];
    v.forEach((x, i) => { if (x === mx) op.push(i + 1); });
    return op;
  }
  function out(s, dm, opv, extra) { return Object.assign({ s, dm, op: opFrom(opv) }, extra ? { extra } : {}); }

  // MATLAB "and/or-product" of two fpfs-matrices: column p = n2*(j-1)+k
  function product(a, b, op) {
    const m = rows(a), n1 = cols(a), n2 = cols(b);
    const c = zeros(m, n1 * n2);
    for (let i = 0; i < m; i++) for (let j = 0; j < n1; j++) for (let k = 0; k < n2; k++) {
      const p = n2 * j + k, x = a[i][j], y = b[i][k];
      let v;
      switch (op) {
        case 'AND': v = Math.min(x, y); break;
        case 'OR': v = Math.max(x, y); break;
        case 'ANDNOT': v = Math.min(x, 1 - y); break;
        case 'ORNOT': v = Math.max(x, 1 - y); break;
        case 'AVG': v = (x + y) / 2; break;
        case 'MUL': v = x * y; break;
        default: throw new Error('Unknown product: ' + op);
      }
      c[i][p] = v;
    }
    return c;
  }
  function checkRows(...mats) {
    const m = rows(mats[0]);
    for (const M of mats) if (rows(M) !== m) throw new Error('Row numbers of the matrices must be the same.');
  }
  function checkSize(...mats) {
    const m = rows(mats[0]), n = cols(mats[0]);
    for (const M of mats) if (rows(M) !== m || cols(M) !== n) throw new Error('Row and column numbers of the matrices must be the same.');
  }
  // weighted products a(1,j)*a(i,j) restricted to index list
  function wp(a, i, idx) { return idx.map(j => a[0][j] * a[i][j]); }
  function cwp(a, i, idx) { return idx.map(j => (1 - a[0][j]) * (1 - a[i][j])); }
  function mean3(at, i, j) { let s = 0; for (const M of at) s += M[i][j]; return s / at.length; }
  function reduce3(at, f) { // elementwise reduction over the 3rd dimension
    const m = rows(at[0]), n = cols(at[0]);
    const b = zeros(m, n);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) b[i][j] = f(at.map(M => M[i][j]));
    return b;
  }
  function checkStack(at) {
    const m = rows(at[0]), n = cols(at[0]);
    for (const M of at) if (rows(M) !== m || cols(M) !== n) throw new Error('All fpfs-matrices in the stack must have the same size.');
  }

  // ------------------------------------------------------------------
  // Single fpfs-matrix methods
  // ------------------------------------------------------------------
  function MBR01(a) {
    const m = rows(a), n = cols(a);
    const b = zeros(m - 1, m - 1);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) for (let j = 0; j < n; j++)
      b[i - 1][k - 1] += a[0][j] * (a[i][j] >= a[k][j] ? 1 : 0);
    const c = b.map(r => vsum(r)), d = b[0].map((_, k) => vsum(col(b, k)));
    const s = c.map((x, i) => x - d[i]);
    const dm = dmShift(s);
    return out(s, dm, dm, { comparison: b });
  }
  function sMBR01(a) {
    const m = rows(a), n = cols(a);
    const s = new Array(m - 1).fill(0);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) for (let j = 0; j < n; j++)
      s[i - 1] += a[0][j] * sign(a[i][j] - a[k][j]);
    const dm = dmShift(s);
    return out(s, dm, dm);
  }
  function MRB02(a) {
    const m = rows(a), n = cols(a);
    const s = new Array(m - 1).fill(0);
    for (let i = 1; i < m; i++) for (let j = 0; j < n; j++) s[i - 1] += a[0][j] * a[i][j];
    const dm = dmByMax(s);
    return out(s, dm, dm);
  }
  function CCE10(a) {
    const m = rows(a), n = cols(a);
    const s = new Array(m - 1).fill(0);
    for (let i = 1; i < m; i++) { for (let j = 0; j < n; j++) s[i - 1] += a[0][j] * a[i][j]; s[i - 1] /= n; }
    const dm = dmByMax(s);
    return out(s, dm, dm);
  }
  function CCE11(a) {
    const m = rows(a);
    const den = vsum(a[0].map(sign));
    const s = []; for (let i = 1; i < m; i++) s.push(vsum(a[0].map((w, j) => w * a[i][j])) / den);
    const dm = dmByMax(s);
    return out(s, dm, dm);
  }
  function YE12(a) {
    const m = rows(a), n = cols(a), sw = vsum(a[0]);
    const s = new Array(m - 1).fill(0);
    for (let i = 1; i < m; i++) { for (let j = 0; j < n; j++) s[i - 1] += a[0][j] * a[i][j]; s[i - 1] /= sw; }
    const dm = dmByMax(s);
    return out(s, dm, dm);
  }
  function CEC11(a) {
    const m = rows(a), n = cols(a);
    const b = a[0].map((w, j) => (w / (m - 1)) * vsum(a.slice(1).map(r => r[j])));
    const s = a.slice(1).map(r => vsum(r.map((x, j) => x * b[j])) / n);
    const dm = dmByMax(s);
    return out(s, dm, s, { b });
  }
  function KKT13(a) {
    const m = rows(a), n = cols(a);
    if (m !== n + 1) throw new Error('Except for the first row, row and column numbers of the matrix must be the same.');
    const b = []; for (let i = 0; i < n; i++) b.push(vsum(a[i]) / n); // faithful: rows 1..n of a (incl. the weight row)
    const s = b.map((x, i) => a[0][i] * x);
    const dm = normalise(s);
    return out(s, dm, s);
  }
  function M11(a) {
    const m = rows(a);
    const s = new Array(m - 1).fill(0);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++)
      s[i - 1] += vsum(a[0].map((w, j) => w * (a[i][j] - a[k][j])));
    return { s, dm: null, op: opFrom(s) };
  }
  function PEM(a) {
    const m = rows(a), n = cols(a);
    const colMean = a[0].map((_, j) => vsum(a.slice(1).map(r => r[j])) / (m - 1));
    const s = new Array(m - 1).fill(0);
    for (let i = 1; i < m; i++) {
      const rowMean = vsum(a[i]) / n;
      for (let j = 0; j < n; j++) s[i - 1] += colMean[j] * rowMean * a[0][j] * a[i][j];
    }
    const dm = dmByMax(s);
    return out(s, dm, dm);
  }
  function A15(a) {
    const m = rows(a), n = cols(a), N = m - 1;
    const b = zeros(N, N);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) for (let j = 0; j < n; j++)
      if (i !== k) b[i - 1][k - 1] += a[0][j] * (a[i][j] > a[k][j] ? 1 : 0);
    const L = n * (m - 2);
    const c = zeros(N, N);
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++)
      c[i][k] = (i === k) ? L - vsum(col(b, k)) : b[i][k];
    // MATLAB: s = null(c - L*I). c is non-negative with all column sums equal to L,
    // so the null space is spanned by the Perron vector; we return it with a
    // positive orientation (MATLAB's null() may return either sign).
    const s = perronNull(c, L);
    const dm = normalise(s);
    return out(s, dm, dm, { c, lambda: L });
  }
  function perronNull(c, L) {
    const N = c.length;
    if (N === 1) return [1];
    // Solve (c - L I) x = 0 with sum(x) = 1 by Gaussian elimination
    const A = c.map((r, i) => r.map((x, k) => x - (i === k ? L : 0)));
    A[N - 1] = new Array(N).fill(1);
    const rhs = new Array(N).fill(0); rhs[N - 1] = 1;
    const x = gaussSolve(A, rhs);
    if (x && x.every(Number.isFinite)) {
      const nrm = Math.sqrt(vsum(x.map(v => v * v)));
      const sgn = vsum(x) >= 0 ? 1 : -1;
      return x.map(v => sgn * v / nrm);
    }
    // reducible case: power iteration on (c/L + I)/2
    let v = new Array(N).fill(1 / N);
    for (let it = 0; it < 5000; it++) {
      const w = c.map(r => vsum(r.map((x, k) => x * v[k])) / L);
      v = w.map((x, i) => (x + v[i]) / 2);
    }
    const nrm = Math.sqrt(vsum(v.map(t => t * t)));
    return v.map(t => t / nrm);
  }
  function gaussSolve(A0, b0) {
    const n = A0.length, A = A0.map(r => r.slice()), b = b0.slice();
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-12) return null;
      [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
      for (let r = 0; r < n; r++) if (r !== c) {
        const f = A[r][c] / A[c][c];
        for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    return b.map((x, i) => x / A[i][i]);
  }
  function ZZ15(a) {
    const m = rows(a), n = cols(a), sw = vsum(a[0]);
    const b = a.map(r => r.slice());
    b[0] = sw !== 0 ? a[0].map(x => x / sw) : a[0].map(() => 1 / n);
    return MRB02(b);
  }
  function thresholdMatrix(a, L) {
    return a.map((r, i) => i === 0 ? r.slice() : r.map((x, j) => (x >= L[j] ? 1 : 0)));
  }
  function ZZ15_2(a, L) { return ZZ15(thresholdMatrix(a, L)); }
  function FJLL10_2(a, L) { return MRB02(thresholdMatrix(a, L)); }
  function colMeansAlt(a) { const m = rows(a); return a[0].map((_, j) => vsum(a.slice(1).map(r => r[j])) / (m - 1)); }
  function FJLL10_2m(a) {
    const b = colMeansAlt(a), c = thresholdMatrix(a, b), m = rows(a);
    const s = []; for (let i = 1; i < m; i++) s.push(vsum(c[0].map((w, j) => w * c[i][j])));
    const dm = normalise(s);
    return out(s, dm, dm, { threshold: b });
  }
  function MLQFG19(a) {
    const b = colMeansAlt(a), m = rows(a);
    const s = []; for (let i = 1; i < m; i++) s.push(vsum(a[0].map((w, j) => w * (a[i][j] >= b[j] ? 1 : 0))));
    const dm = normalise(s);
    return out(s, dm, dm, { threshold: b });
  }
  function WQ19(a) {
    const m = rows(a);
    const s = [];
    for (let i = 1; i < m; i++) {
      const b = vmin(a[i].map((x, j) => (x >= a[0][j] ? 1 : x))); // faithful: ki(a,i,j,1) compares with row 1
      const c = vmax(a[i].map((x, j) => Math.min(a[0][j], x)));
      s.push(b + c);
    }
    const dm = normalise(s);
    return out(s, dm, dm);
  }
  function CXL13(a, os) {
    const m = rows(a), n = cols(a);
    const b = [];
    for (let i = 1; i < m; i++) { let t = 0; for (let j = 0; j < n; j++) t += Math.pow(os[j] - a[0][j] * a[i][j], 2); b.push(Math.sqrt(t)); }
    const mb = vmax(b), s = b.map(x => mb - x);
    const dm = normalise(s);
    return out(s, dm, dm, { distance: b });
  }
  function DC15(a, alpha) {
    const m = rows(a), n = cols(a);
    let R = []; for (let j = 0; j < n; j++) if (a[0][j] >= alpha) R.push(j);
    if (R.length === 0) { alpha = vsum(a[0]) / n; for (let j = 0; j < n; j++) if (a[0][j] >= alpha) R.push(j); }
    const n1 = R.length;
    const b = zeros(m, n1 * n1);
    for (let i = 0; i < m; i++) for (let j = 0; j < n1; j++) for (let k = 0; k < n1; k++)
      b[i][n1 * j + k] = Math.min(a[i][R[j]], a[i][R[k]]);
    const s = []; for (let i = 1; i < m; i++) s.push(vsum(b[0].map((w, p) => w * b[i][p])) / (n1 * n1));
    const dm = normalise(s);
    return out(s, dm, dm, { R: R.map(x => x + 1), alpha });
  }
  function idx0(R) { return R.map(r => r - 1); }
  function KM11(a, R) { // faithful: uses the first length(R) columns
    const m = rows(a), L = R.length, s = [];
    for (let i = 1; i < m; i++) { let p = 1; for (let j = 0; j < L; j++) p *= a[0][j] * a[i][j]; s.push(p); }
    const dm = normalise(s);
    return out(s, dm, dm);
  }
  function sumR(a, R) { const m = rows(a), I = idx0(R), s = []; for (let i = 1; i < m; i++) s.push(vsum(wp(a, i, I))); return s; }
  function prodR(a, R) { const m = rows(a), I = idx0(R), s = []; for (let i = 1; i < m; i++) s.push(vprod(wp(a, i, I))); return s; }
  function MS10(a, R) { const s = sumR(a, R), dm = normalise(s); return out(s, dm, dm); }
  function KT18(a, R) { return MS10(a, R); }
  function NRM16(a, R) { const s = prodR(a, R), dm = normalise(s); return out(s, dm, dm); }
  function TOD17(a, R) { return NRM16(a, R); }
  function KT18_2(a, R) { return NRM16(a, R); }
  function G17(a, R) {
    const b = sumR(a, R), c = sumR(a, a[0].map((_, j) => j + 1)), mb = vmax(b);
    const s = b.map((x, i) => (x === mb ? c[i] : x));
    const dm = normalise(s);
    return out(s, dm, dm);
  }
  function LQP17(a, w) {
    const m = rows(a), n = cols(a), sw = vsum(a[0]);
    const b0 = sw !== 0 ? a[0].map(x => x / sw) : a[0].map(() => 1 / n);
    const c = []; for (let i = 1; i < m; i++) c.push(vsum(b0.map((x, j) => x * Math.abs(w[j] - a[i][j]))));
    const mc = vmax(c), s = c.map(x => mc - x);
    const dm = normalise(s);
    return out(s, dm, dm);
  }
  function LL18(a, L) {
    const m = rows(a), n = cols(a), N = m - 1;
    // b(i,k,j)
    const bj = a[0].map(() => zeros(N, N));
    let total = 0;
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) for (let j = 0; j < n; j++) {
      const v = (i !== k) ? ((a[0][j] * a[i][j] >= a[0][j] * a[k][j]) ? 1 : 0) : 0;
      bj[j][i - 1][k - 1] = v; total += v;
    }
    const c = bj.map(B => total !== 0 ? vsum(B.map(r => vsum(r))) / total : 1 / n);
    const d = zeros(N, n);
    for (let i = 1; i < m; i++) for (let j = 0; j < n; j++) {
      let t = 0; for (let r = 1; r < m; r++) t += Math.pow(a[i][j] - a[r][j], 2);
      d[i - 1][j] = Math.sqrt(t);
    }
    const e = a[0].map((_, j) => vsum(col(d, j)));
    const f = a[0].map((_, j) => {
      let se = 0;
      for (let i = 0; i < N; i++) { const q = c[j] * ((EPS + d[i][j]) / (EPS + e[j])); se += q * Math.log(q); }
      return -(1 / (EPS + Math.log(m - 1))) * se;
    });
    const g = f.map(x => 1 - x), sg = vsum(g), h = g.map(x => x / sg);
    const v = a[0].map((x, j) => L * x + (1 - L) * h[j]);
    const x = []; for (let i = 1; i < m; i++) x.push(a[i].map((y, j) => v[j] * y));
    const xp = v.map((_, j) => vmax(col(x, j))), xn = v.map((_, j) => vmin(col(x, j)));
    const s = x.map(r => {
      const sp = Math.sqrt(vsum(r.map((y, j) => (y - xp[j]) ** 2))), sn = Math.sqrt(vsum(r.map((y, j) => (y - xn[j]) ** 2)));
      return (sp + sn) !== 0 ? sn / (sp + sn) : 1;
    });
    const dm = normalise(s);
    return out(s, dm, dm, { weights: v });
  }

  // -------- WQ14 (clustering-based parameter reduction) -----------------
  function wqSimilarity(a) {
    const m = rows(a), n = cols(a), N = m - 1;
    const b = zeros(N, N);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++)
      b[i - 1][k - 1] = 1 - vsum(a[0].map((w, j) => w * Math.abs(a[i][j] - a[k][j]))) / n;
    const c = zeros(N, N);
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
      let mx = -Infinity; for (let j = 0; j < N; j++) mx = Math.max(mx, Math.min(b[i][j], b[j][k]));
      c[i][k] = mx;
    }
    return c;
  }
  function wqClus(a, L) {
    const c = wqSimilarity(a), N = c.length;
    const M = c.map(r => r.map(x => (x >= L ? 1 : 0)));
    const same = (i) => { const idx = []; for (let r = 0; r < N; r++) if (M[r].every((x, k) => x === M[i][k])) idx.push(r + 1); return idx; };
    const sets = [];
    for (let i = 0; i < N; i++) {
      if (i === 0) { sets.push({ v: same(0), isCol: true }); }        // faithful: first cluster is a column vector
      else if (!sets.some(S => S.v.includes(i + 1))) sets.push({ v: same(i), isCol: false }); // others are row vectors
    }
    return sets;
  }
  function wqCPOS(cs, cs1) {
    let card = 0;
    for (const A of cs) {
      const [m1, n1] = A.isCol ? [A.v.length, 1] : [1, A.v.length];
      for (const B of cs1) {
        const [m2, n2] = B.isCol ? [B.v.length, 1] : [1, B.v.length];
        if (n1 === n2 && m1 === m2) {
          const eq = vsum(A.v.map((x, i) => (x === B.v[i] ? 1 : 0)));
          if (eq === Math.max(n1, n2)) card++; // faithful to sum(temp3)==max(n1,n2)
        }
      }
    }
    return card;
  }
  function WQ14(a, kappa) {
    const m = rows(a), n = cols(a);
    const c = wqSimilarity(a);
    const e = Array.from(new Set(c.flat())).sort((x, y) => y - x);
    let L;
    if (e.length > 1) {
      const g = e.map(level => {
        let cnt = 0;
        for (let k = 0; k < m - 1; k++) { const sc = vsum(c.map(r => (r[k] >= level ? 1 : 0))); if (sc > 1 && sc < m - 1) cnt++; }
        return cnt;
      });
      const h = []; for (let k = 0; k < e.length - 1; k++) h.push(g[k + 1] > g[k] ? (e[k] - e[k + 1]) / (g[k + 1] - g[k]) : 0);
      L = e[argmaxFirst(h) + 1];
    } else L = e[0];
    const cs = wqClus(a, L);
    const sigma = [];
    for (let r = 0; r < n; r++) {
      const ar = a.map(row => row.filter((_, j) => j !== r));
      sigma.push(1 - wqCPOS(cs, wqClus(ar, L)) / (m - 1));
    }
    const ss = vsum(sigma), beta = ss !== 0 ? sigma.map(x => x / ss) : sigma.map(() => 1 / n);
    const w = a[0].map((x, j) => kappa * x + (1 - kappa) * beta[j]);
    const a2 = a.map(r => r.slice()); a2[0] = w;
    const res = MRB02(a2); res.extra = { L, weights: w, beta };
    return res;
  }

  // -------- Grey-relational / Dempster–Shafer family -------------------
  function denom(x, y) { let t = 0; for (let k = 0; k < x.length; k++) for (let l = 0; l < x.length; l++) if (k !== l) t += x[k] * y[l]; return Math.abs(1 - t); }
  function bel(g, h) { // returns masses of the alternatives after combining all columns
    const mg = g.length, n = g[0].length;
    if (n < 2) throw new Error('This method needs at least two parameters.');
    let prev = [];
    const g1 = col(g, 0), g2 = col(g, 1), d0 = denom(g1, g2);
    for (let i = 0; i < mg; i++) prev.push((g[i][0] * g[i][1] + g[i][0] * h[1] + h[0] * g[i][1]) / d0);
    prev.push(h[0] * h[1] / d0);
    for (let j = 1; j < n - 1; j++) {
      const gj = col(g, j + 1), dj = denom(prev.slice(0, mg), gj), cur = [];
      for (let i = 0; i < mg; i++) cur.push((prev[i] * g[i][j + 1] + prev[i] * h[j + 1] + prev[mg] * g[i][j + 1]) / dj);
      cur.push(prev[mg] * h[j + 1] / dj);
      prev = cur;
    }
    return prev.slice(0, mg);
  }
  function WHXDD16(a) {
    const m = rows(a), n = cols(a);
    const S = a[0].map((_, j) => vsum(col(a, j)));
    const b = [];
    for (let i = 1; i < m; i++) b.push(a[0].map((_, j) => {
      const ok = a[0].every(w => w * S[j] !== 0); // faithful: if all(sum(a(1,:).*a(:,j))~=0)
      return ok ? (a[0][j] * a[i][j]) / (a[0][j] * S[j]) : 1 / (m - 1);
    }));
    const c = a[0].map((_, j) => -vsum(b.map(r => r[j] * Math.log2(EPS + r[j]))));
    const sc = vsum(c), d = c.map(x => sc !== 0 ? x / sc : 1 / n);
    const e = b.map(r => r.map((x, j) => x * (1 - d[j])));
    const f = d.map((_, j) => 1 - vsum(col(e, j)));
    const g = e.map(r => r.map((x, j) => (1 - x) * f[j]));
    const h = f.map((_, j) => 1 - vsum(col(g, j)));
    const s = bel(g, h), dm = normalise(s);
    return out(s, dm, dm);
  }
  function XWL14(a, alpha, q) {
    const m = rows(a), n = cols(a);
    const P = []; for (let i = 1; i < m; i++) P.push(a[i].map((x, j) => a[0][j] * x));
    const b = P.map(r => vsum(r) / n);
    const c = P.map((r, i) => r.map(x => Math.abs(x - b[i])));
    const cmx = a[0].map((_, j) => vmax(col(c, j))), cmn = a[0].map((_, j) => vmin(col(c, j)));
    const d = c.map(r => r.map((x, j) => cmx[j] !== 0 ? (cmn[j] + alpha * cmx[j]) / (x + alpha * cmx[j]) : 1));
    const e = a[0].map((_, j) => Math.pow(vsum(col(d, j).map(x => Math.pow(x, q))), 1 / q) / (m - 1));
    const SP = a[0].map((_, j) => vsum(col(P, j)));
    const f = P.map(r => r.map((x, j) => SP[j] !== 0 ? x / SP[j] : 1 / (m - 1)));
    const g = f.map(r => r.map((x, j) => x * (1 - e[j])));
    const h = a[0].map((_, j) => 1 - vsum(col(g, j)));
    const s = bel(g, h), dm = normalise(s);
    return out(s, dm, dm);
  }
  function XHL15(a, alpha, q) {
    const m = rows(a), n = cols(a);
    if (n < 2) throw new Error('XHL15 needs at least two parameters.');
    const b = []; for (let i = 1; i < m; i++) b.push(a[i].map((x, j) => (2 * a[0][j] - 1) * (2 * x - 1)));
    const c = b.map(r => vsum(r) / n);
    const d = b.map((r, i) => r.map(x => Math.abs(x - c[i])));
    const dmx = a[0].map((_, j) => vmax(col(d, j))), dmn = a[0].map((_, j) => vmin(col(d, j)));
    const e = d.map(r => r.map((x, j) => dmx[j] !== 0 ? (dmn[j] + alpha * dmx[j]) / (x + alpha * dmx[j]) : 1));
    const f = a[0].map((_, j) => Math.pow(vsum(col(e, j).map(x => Math.pow(x, q))), 1 / q) / (m - 1));
    const g = f.map(x => 1 - x);
    const h = b.map(r => r.map((x, j) => x * g[j]));
    const s = h.map(r => { let dl = (r[0] + r[1]) / (1 + r[0] * r[1]); for (let j = 2; j < n; j++) dl = (dl + r[j]) / (1 + dl * r[j]); return dl; });
    const dm = normalise(s);
    return out(s, dm, s);
  }
  function popVar(v) { const mu = vsum(v) / v.length; return vsum(v.map(x => (x - mu) ** 2)) / v.length; }
  function X18(a) {
    const m = rows(a), n = cols(a);
    const P = []; for (let i = 1; i < m; i++) P.push(a[i].map((x, j) => a[0][j] * x));
    const SP = a[0].map((_, j) => vsum(col(P, j)));
    const b = P.map(r => r.map((x, j) => SP[j] !== 0 ? x / SP[j] : 1 / (m - 1)));
    const c = a[0].map((_, j) => Math.exp(-vsum(col(b, j).map(x => x * Math.log2(EPS + x)))));
    const sc = vsum(c), d = c.map(x => x / sc);
    const without = (i) => d.filter((_, k) => k !== i);
    const e = zeros(n, n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (i === j || n === 2) e[i][j] = 0.5;
      else { const vi = popVar(without(i)), vj = popVar(without(j)); e[i][j] = (vi + vj) !== 0 ? vi / (vi + vj) : 0; }
    }
    const f = zeros(n, n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let t = 0; for (let k = 0; k < n; k++) t += e[i][k] + e[k][j]; f[i][j] = t / n - 0.5; }
    const g = f.map(r => (2 / (n * n)) * vsum(r));
    const h = g.map((x, j) => x * d[j]), sh = vsum(h), v = h.map(x => x / sh);
    const x = b.map(r => r.map((y, j) => y * (1 - v[j])));
    const y = a[0].map((_, j) => 1 - vsum(col(x, j)));
    const s = bel(x, y), dm = normalise(s);
    return out(s, dm, dm, { weights: v });
  }
  function YHX14(a, l1, l2) {
    const m = rows(a), n = cols(a);
    const L = colMeansAlt(a);
    const cc = []; for (let i = 1; i < m; i++) cc.push(vsum(a[i].map((x, j) => (x >= L[j] ? a[0][j] : 0))));
    const d = a[0].map((w, j) => vmax(col(a, j).map(x => w * x))); // faithful: includes row 1
    const ln = Math.log, e = [];
    for (let i = 1; i < m; i++) {
      let t = 0;
      for (let j = 0; j < n; j++) {
        const p = a[0][j] * a[i][j], dj = d[j];
        t += (1 / Math.log(2)) * (p * ln((EPS + p) / (EPS + (p + dj) / 2)) + (1 - p) * ln((1 + EPS - p) / (1 + EPS - (p + dj) / 2))
          + dj * ln(EPS + dj / (EPS + (dj + p) / 2)) + (1 - dj) * ln((1 + EPS - dj) / (1 + EPS - (dj + p) / 2)));
      }
      e.push(t);
    }
    const nc = cc.map(x => n - x), mxn = vmax(nc), mnn = vmin(nc), mxe = vmax(e), mne = vmin(e);
    const s = cc.map((_, i) => {
      const f = mxn !== 0 ? (mnn + l1 * mxn) / (nc[i] + l1 * mxn) : 1;
      const g = mxe !== 0 ? (mne + l1 * mxe) / (e[i] + l1 * mxe) : 1;
      return l2 * f + (1 - l2) * g;
    });
    const dm = normalise(s);
    return out(s, dm, dm);
  }
  function ZZ19(a, lambda, gamma) {
    const m = rows(a), n = cols(a), N = m - 1;
    const R = []; for (let k = 1; k < m; k++) { const r = []; for (let j = 0; j < n; j++) if (a[k][j] >= lambda) r.push(j); R.push(r); }
    const b = zeros(N, N), c = zeros(N, N);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) {
      b[i - 1][k - 1] = R[k - 1].length ? vmin(R[k - 1].map(j => a[0][j] * a[i][j])) : 0;
      c[i - 1][k - 1] = R[i - 1].length ? vmin(R[i - 1].map(j => a[0][j] * a[k][j])) : 0;
    }
    const s = [];
    for (let i = 0; i < N; i++) {
      const d = vmin(b.map((_, k) => Math.max(1 - b[k][i], 1 - c[k][i], gamma[k])));
      const e = vmax(b.map((_, k) => Math.min(b[k][i], c[k][i], gamma[k])));
      s.push(gamma[i] + d + e);
    }
    const dm = normalise(s);
    return out(s, dm, dm);
  }
  function A19(a, R, w, L1, L2, L3, L4, L5) {
    const c = a.map(r => r.map((x, j) => (x >= w[j] ? Math.exp(Math.pow(L1 * x ** 3 + L2 * x ** 2 + L3 * x + L4, L5)) : 0) * x));
    return MS10(c, R);
  }

  // ------------------------------------------------------------------
  // Two / three fpfs-matrices
  // ------------------------------------------------------------------
  function nzIdx(row) { const r = []; row.forEach((x, j) => { if (x !== 0) r.push(j); }); return r; }
  function nzIdxC(row) { const r = []; row.forEach((x, j) => { if (1 - x !== 0) r.push(j); }); return r; }
  function nzProdIdx(a) { // {j : exists i>=2, a(1,j)*a(i,j) ~= 0}
    const m = rows(a), r = [];
    for (let j = 0; j < cols(a); j++) { for (let i = 1; i < m; i++) if (a[0][j] * a[i][j] !== 0) { r.push(j); break; } }
    return r;
  }
  function EMO18a(a, b) {
    checkRows(a, b); const m = rows(a), Ia = nzIdx(a[0]), Ib = nzIdx(b[0]), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length ? Math.max(
      Math.min(vmax(wp(a, i, Ia)), vmin(wp(b, i, Ib))), Math.min(vmax(wp(b, i, Ib)), vmin(wp(a, i, Ia)))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function EMO18o(a, b) {
    checkRows(a, b); const m = rows(a), Ia = nzIdx(a[0]), Ib = nzIdx(b[0]), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length ? Math.max(
      Math.max(vmax(wp(a, i, Ia)), vmin(wp(b, i, Ib))), Math.max(vmax(wp(b, i, Ib)), vmin(wp(a, i, Ia)))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function EMA18an(a, b) {
    checkRows(a, b); const m = rows(a);
    const Ia = nzIdx(a[0]), Iac = nzIdxC(a[0]), Ib = nzIdx(b[0]), Ibc = nzIdxC(b[0]), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length && Iac.length && Ibc.length ? Math.max(
      Math.min(vmax(wp(a, i, Ia)), vmin(cwp(b, i, Ibc))), Math.min(vmax(wp(b, i, Ib)), vmin(cwp(a, i, Iac)))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function EMA18on(a, b) {
    checkRows(a, b); const m = rows(a);
    const Ia = nzIdx(a[0]), Iac = nzIdxC(a[0]), Ib = nzIdx(b[0]), Ibc = nzIdxC(b[0]), s = [];
    for (let i = 1; i < m; i++) {
      const x = (Ia.length && Ibc.length) ? Math.max(vmax(wp(a, i, Ia)), vmin(cwp(b, i, Ibc))) : 0;
      const y = (Ib.length && Iac.length) ? Math.max(vmax(wp(b, i, Ib)), vmin(cwp(a, i, Iac))) : 0;
      s.push(Math.max(x, y));
    }
    const dm = normalise(s); return out(s, dm, s);
  }
  function EMC19a(a, b) {
    checkRows(a, b); const m = rows(a), Ia = nzProdIdx(a), Ib = nzProdIdx(b), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length ? Math.min(vmax(wp(a, i, Ia)), vmin(wp(b, i, Ib))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function EMC19o(a, b) {
    checkRows(a, b); const m = rows(a), Ia = nzProdIdx(a), Ib = nzProdIdx(b), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length ? Math.max(vmax(wp(a, i, Ia)), vmin(wp(b, i, Ib))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function EM20a(a, b, c) {
    checkRows(a, b, c); const m = rows(a), Ia = nzProdIdx(a), Ib = nzProdIdx(b), Ic = nzProdIdx(c), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length && Ic.length ?
      Math.min(Math.min(vmax(wp(a, i, Ia)), vmin(wp(b, i, Ib))), vmin(wp(c, i, Ic))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function EM20o(a, b, c) {
    checkRows(a, b, c); const m = rows(a), Ia = nzProdIdx(a), Ib = nzProdIdx(b), Ic = nzProdIdx(c), s = [];
    for (let i = 1; i < m; i++) s.push(Ia.length && Ib.length && Ic.length ?
      Math.max(Math.max(vmax(wp(a, i, Ia)), vmin(wp(b, i, Ib))), vmin(wp(c, i, Ic))) : 0);
    const dm = normalise(s); return out(s, dm, s);
  }
  function CE10(a, b, Product) {
    checkRows(a, b);
    const m = rows(a), n2 = cols(b), Ia = nzIdx(a[0]), Ib = nzIdx(b[0]);
    const c = product(a, b, Product);
    const s = [];
    for (let i = 1; i < m; i++) {
      let x = 0, y = 0;
      if (Ia.length && Ib.length) {
        x = vmax(Ia.map(j => vmin(Ib.map(k => { const p = n2 * j + k; return c[0][p] * c[i][p]; }))));
        y = vmax(Ib.map(k => vmin(Ia.map(j => { const p = n2 * j + k; return c[0][p] * c[i][p]; }))));
      }
      s.push(Math.max(x, y));
    }
    const dm = dmByMax(s); return out(s, dm, dm);
  }
  // blocks of an n1*n2 product: block k = columns n2*k .. n2*k+n2-1 that are active
  function activeBlocks(c, nBlocks, blockSize, startRow, weighted) {
    const m = rows(c), I = [];
    for (let k = 0; k < nBlocks; k++) {
      const list = [];
      for (let p = blockSize * k; p < blockSize * (k + 1); p++) {
        for (let i = startRow; i < m; i++) { const v = weighted ? c[0][p] * c[i][p] : c[i][p]; if (v !== 0) { list.push(p); break; } }
      }
      I.push(list);
    }
    return I;
  }
  function CE12(a, b, Product) {
    checkRows(a, b);
    const m = rows(a), n1 = cols(a), n2 = cols(b), c = product(a, b, Product);
    const I = activeBlocks(c, n1, n2, 1, true), s = [];
    for (let i = 1; i < m; i++) s.push(vmax(I.map(L => L.length ? vmin(L.map(p => c[0][p] * c[i][p])) : 0)));
    const dm = normalise(s); return out(s, dm, s);
  }
  function CE12a(a, b) {
    checkRows(a, b);
    const n = cols(a), bb = b.map(r => r.slice(0, n)); // faithful: uses n of a for both
    return CE12(a, bb, 'AND');
  }
  function ICJ17(a, b, Product) {
    checkRows(a, b);
    const m = rows(a), n1 = cols(a), n2 = cols(b), c = product(a, b, Product);
    const I = activeBlocks(c, n1, n2, 1, true), s = [];
    for (let i = 1; i < m; i++) s.push(vmin(I.map(L => L.length ? vmax(L.map(p => c[0][p] * c[i][p])) : 0)));
    const dm = normalise(s); return out(s, dm, s);
  }
  function VMH16(a, b) {
    checkRows(a, b);
    const m = rows(a), n1 = cols(a), n2 = cols(b), c = product(a, b, 'AVG');
    const I = activeBlocks(c, n1, n2, 1, true), s = [];
    for (let i = 1; i < m; i++) s.push(vmax(I.map(L => L.length ? vmax(L.map(p => c[0][p] * c[i][p])) : 0)));
    const dm = normalise(s); return out(s, dm, s);
  }
  function AKO18(a, b, op) {
    checkRows(a, b);
    const m = rows(a), n1 = cols(a), n2 = cols(b);
    const f2 = op === 'AND' ? Math.min : Math.max;
    const c = product(a, b, op);
    const d = zeros(m, n1 * n2);
    for (let i = 0; i < m; i++) for (let j = 0; j < n1; j++) for (let k = 0; k < n2; k++) d[i][n1 * k + j] = f2(b[i][k], a[i][j]);
    const Jk = activeBlocks(c, n1, n2, 1, true), Jt = activeBlocks(d, n2, n1, 1, true);
    const s = [];
    for (let i = 1; i < m; i++) {
      const e = vmax(Jk.map(L => L.length ? vmin(L.map(p => c[0][p] * c[i][p])) : 0));
      const f = vmax(Jt.map(L => L.length ? vmin(L.map(p => d[0][p] * d[i][p])) : 0));
      s.push(Math.max(e, f));
    }
    const dm = normalise(s); return out(s, dm, s);
  }
  function AKO18a(a, b) { return AKO18(a, b, 'AND'); }
  function AKO18o(a, b) { return AKO18(a, b, 'OR'); }
  function VR13(a, b, Product) {
    checkRows(a, b);
    const m = rows(a), c = product(a, b, Product), d = product(a, b, 'AVG');
    const e = c.map((r, i) => r.map((x, p) => x + d[i][p]));
    const emax = e[0].map((_, p) => vmax(col(e, p))); // faithful: max over all rows
    const s = [];
    for (let i = 1; i < m; i++) s.push(vsum(e[0].map((w, p) => w * (e[i][p] >= emax[p] ? 1 : 0))));
    const dm = normalise(s); return out(s, dm, s);
  }
  function NS11(a, b) {
    checkSize(a, b);
    const m = rows(a), n = cols(a);
    const c = a.map((r, i) => r.map((x, j) => Math.max(x, b[i][j])));
    const d = a.map((r, i) => r.map((x, j) => Math.max(1 - x, 1 - b[i][j])));
    const s = []; for (let i = 1; i < m; i++) { let t = 0; for (let j = 0; j < n; j++) t += (c[0][j] - d[0][j]) * (c[i][j] - d[i][j]); s.push(t); }
    const dm = normalise(s); return out(s, dm, dm);
  }
  function HG13(a, b) {
    checkSize(a, b);
    const m = rows(a);
    const c = [], d = [];
    for (let i = 1; i < m; i++) { c.push(vsum(wp(a, i, a[0].map((_, j) => j)))); d.push(vsum(wp(b, i, b[0].map((_, j) => j)))); }
    const e = c.map((x, i) => x + d[i]), me = vmax(e);
    const W = []; e.forEach((x, i) => { if (x === me) W.push(i); }); // faithful: card(ui)==min(card(ui)) is always true
    const T = vsum(a[0]) + vsum(b[0]);
    const s = e.map((x, k) => W.includes(k) ? (1 + x) / (1 + T) : x / T);
    const dm = normalise(s); return out(s, dm, dm);
  }
  function K14(a, b) {
    checkSize(a, b);
    const m = rows(a), all = a[0].map((_, j) => j);
    const s = [];
    for (let i = 1; i < m; i++) {
      const cs = vsum(a[i].map((x, j) => Math.min(a[0][j] * x, b[0][j] * b[i][j])));
      const A = vsum(wp(a, i, all)), B = vsum(wp(b, i, all));
      s.push(cs !== 0 ? A * B - A - B : 0);
    }
    const dm = normalise(s); return out(s, dm, dm);
  }
  function RH17(a, b) {
    checkSize(a, b);
    const m = rows(a), n = cols(a);
    const c = a[0].map((w, j) => vsum(a.slice(1).map(r => w * r[j])) / (m - 1));
    const d = b[0].map((w, j) => vsum(b.slice(1).map(r => w * r[j])) / (m - 1));
    const s = [];
    for (let i = 1; i < m; i++) {
      const e = vsum(a[i].map((x, j) => x * c[j])) / n, f = vsum(b[i].map((x, j) => x * d[j])) / n;
      s.push(e + f - e * f);
    }
    const dm = normalise(s); return out(s, dm, dm);
  }
  function RH18(a, b) {
    checkSize(a, b);
    const m = rows(a), n = cols(a), sa = vsum(a[0].map(sign)), sb = vsum(b[0].map(sign)), all = a[0].map((_, j) => j);
    const s = [];
    for (let i = 1; i < m; i++) {
      const c = sa !== 0 ? vsum(wp(a, i, all)) / sa : 1 / n;
      const d = sb !== 0 ? vsum(wp(b, i, all)) / sb : 1 / n;
      s.push(c + d - c * d);
    }
    const dm = normalise(s); return out(s, dm, dm);
  }
  function X18_2(a, b) { checkRows(a, b); return X18(product(a, b, 'AND')); }
  function WHXDD16_2(a, b) { checkRows(a, b); return WHXDD16(product(a, b, 'AND')); }
  function XHL15_2(a, b, alpha, q) { checkRows(a, b); return XHL15(product(a, b, 'AND'), alpha, q); }
  function XWL14_2(a, b, alpha, q) { checkRows(a, b); return XWL14(product(a, b, 'AND'), alpha, q); }
  function HJ15(a, b, lambda) {
    checkSize(a, b);
    const c = a.map(r => r.map(x => (x >= lambda ? x : 0)));
    const d = a.map((r, i) => r.map((x, j) => (x >= lambda ? b[i][j] : 0))); // faithful: condition on a
    return CE10(c, d, 'AND');
  }
  function thresholdAlt(c, r) { return c.map((row, i) => i === 0 ? row.slice() : row.map(x => (x >= r ? x : 0))); }
  function ZZ16(a, b, r) {
    checkSize(a, b);
    const c = a.map((row, i) => row.map((x, j) => i === 0 ? (x * b[0][j]) / (2 - (x + b[0][j] - x * b[0][j])) : Math.min(x, b[i][j])));
    return CCE10(thresholdAlt(c, r));
  }
  function ZZ16_2(a, b, r) {
    checkSize(a, b);
    const c = a.map((row, i) => row.map((x, j) => i === 0 ? (x + b[0][j]) / (1 + x * b[0][j]) : Math.max(x, b[i][j])));
    return CCE10(thresholdAlt(c, r));
  }
  function ZXZ15(a, b, lambda) {
    checkSize(a, b);
    const c = a.map((row, i) => row.map((x, j) => i === 0 ? Math.sqrt((x * x + b[0][j] ** 2) / 2) : Math.max(x, b[i][j])));
    return CCE10(thresholdAlt(c, lambda));
  }
  function ZXZ15_2(a, b, lambda) {
    checkSize(a, b);
    const c = a.map((row, i) => row.map((x, j) => i === 0 ? Math.sqrt((x * x + b[0][j] ** 2) / 2) : Math.min(x, b[i][j])));
    return CCE10(thresholdAlt(c, lambda));
  }
  function CXL13_2(a, b, os) { checkSize(a, b); return CXL13(a.map((r, i) => r.map((x, j) => (x + b[i][j]) / 2)), os); }
  function RH16_3(a, b, R) { // R: list of [j,k] (1-based) parameter pairs
    checkRows(a, b);
    const m = rows(a);
    const d = a.map((_, i) => R.map(([j, k]) => Math.min(a[i][j - 1], b[i][k - 1])));
    const e = d.map((r, i) => i === 0 ? r.slice() : r.map((x, t) => d[0][t] * x));
    return MBR01(e);
  }
  function RM13(a, b, c, Product) {
    checkSize(a, b, c);
    const m = rows(a), n = cols(a), N = m - 1;
    const W = (M) => M.slice(1).map(r => r.map((x, j) => M[0][j] * x));
    const a1 = W(a), b1 = W(b), c1 = W(c);
    const f = Product === 'AND' ? Math.min : Math.max;
    const d = zeros(N, n * n);
    for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) d[i][n * j + k] = f(a1[i][j], b1[i][k]);
    const Ik = activeBlocks([new Array(n * n).fill(1)].concat(d), n, n, 1, false);
    const x = d.map(r => Ik.map(L => L.length ? vmin(L.map(p => r[p])) : 0));
    const e = zeros(N, n * n);
    for (let i = 0; i < N; i++) for (let k = 0; k < n; k++) for (let t = 0; t < n; t++) e[i][n * k + t] = Math.min(x[i][k], c1[i][t]);
    const It = activeBlocks([new Array(n * n).fill(1)].concat(e), n, n, 1, false);
    const y = e.map(r => It.map(L => L.length ? vmin(L.map(p => r[p])) : 0));
    const s = y.map(r => vmax(r));
    const dm = normalise(s); return out(s, dm, s);
  }

  // ------------------------------------------------------------------
  // Multiple fpfs-matrices (group decision): stack at[k] (same size)
  // ------------------------------------------------------------------
  function CD12(at, p) {
    checkStack(at); const m = rows(at[0]);
    const b = reduce3(at, v => Math.min(...v));
    b[0] = at[0][0].map((_, j) => Math.pow(vsum(at.map(M => Math.pow(M[0][j], p))) / at.length, 1 / p));
    return CCE10(b);
  }
  function CD12_2(at, p) {
    checkStack(at);
    const b = reduce3(at, v => Math.max(...v));
    b[0] = at[0][0].map((_, j) => Math.pow(vsum(at.map(M => Math.pow(M[0][j], p))) / at.length, 1 / p));
    return CCE10(b);
  }
  function DB12(at) { checkStack(at); return MBR01(reduce3(at, v => vsum(v) / v.length)); }
  function E15(at) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), s = [];
    for (let i = 1; i < m; i++) { let t = 0; for (let j = 0; j < n; j++) for (const M of at) t += M[0][j] * M[i][j]; s.push(t); }
    const dm = normalise(s); return out(s, dm, s);
  }
  function RS16(at) { const r = E15(at); r.op = opFrom(r.dm); return r; }
  function topsisLike(g) {
    const n = g[0].length;
    const gp = Array.from({ length: n }, (_, j) => vmax(col(g, j))), gm = Array.from({ length: n }, (_, j) => vmin(col(g, j)));
    return g.map(r => {
      const sp = Math.sqrt(vsum(r.map((x, j) => (x - gp[j]) ** 2))), sm = Math.sqrt(vsum(r.map((x, j) => (x - gm[j]) ** 2)));
      return sm / (sp + sm);
    });
  }
  function EK15(at) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), t = at.length;
    const nrm = at[0][0].map((_, j) => Math.sqrt(vsum(at.map(M => M[0][j] ** 2))));
    const d = at[0][0].map((_, j) => vsum(at.map(M => M[0][j] / nrm[j])) / t);
    const sd = vsum(d), e = d.map(x => x / sd);
    const g = []; for (let i = 1; i < m; i++) g.push(e.map((w, j) => w * mean3(at, i, j)));
    const s = topsisLike(g), dm = normalise(s);
    return out(s, dm, s, { weights: e });
  }
  function EMK19(at) {
    checkStack(at); const m = rows(at[0]);
    const b = reduce3(at, v => vsum(v) / v.length);
    const c = []; for (let i = 1; i < m; i++) c.push(b[i].map((x, j) => b[0][j] * x));
    const s = topsisLike(c), dm = normalise(s);
    return out(s, dm, s);
  }
  function EC17(at, alpha) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), t = at.length;
    const c = at.map(M => M[0].map((x, j) => { const q = vsum(at.map(N => N[0][j] ** 2)); return q !== 0 ? x / Math.sqrt(q) : 1 / Math.sqrt(t); }));
    const d = at[0][0].map((_, j) => vsum(c.map(r => r[j])) / t), sd = vsum(d), e = d.map(x => x / sd);
    const g = []; for (let i = 1; i < m; i++) g.push(e.map((w, j) => w * mean3(at, i, j)));
    const gp = e.map((_, j) => vmax(col(g, j))), gn = e.map((_, j) => vmin(col(g, j)));
    const AP = g.map(r => r.map((x, j) => Math.abs(gp[j] - x))), AN = g.map(r => r.map((x, j) => Math.abs(gn[j] - x)));
    const minminp = vmin(AP.map(vmin)), maxmaxp = vmax(AP.map(vmax)), minminn = vmin(AN.map(vmin)), maxmaxn = vmax(AN.map(vmax));
    const s = g.map((r, i) => {
      const hp = r.map((_, j) => maxmaxp !== 0 ? (minminp + alpha * maxmaxp) / (AP[i][j] + alpha * maxmaxp) : 1);
      const hn = r.map((_, j) => maxmaxn !== 0 ? (minminn + alpha * maxmaxn) / (AN[i][j] + alpha * maxmaxn) : 1);
      const sp = vsum(hp) / n, sn = vsum(hn) / n;
      return 1 - sn / (sp + sn);
    });
    const dm = normalise(s); return out(s, dm, dm, { weights: e });
  }
  function MR13(at) { checkStack(at); return CCE10(reduce3(at, v => Math.min(...v))); }
  function MR13_2(at) { checkStack(at); return CCE10(reduce3(at, vprod)); }
  function MR13_3(at) { checkStack(at); const t = at.length; return CCE10(reduce3(at, v => Math.max(vsum(v) - t + 1, 0))); }
  function Z14_2(at) { checkStack(at); return MRB02(reduce3(at, v => Math.max(...v))); }
  function NKY17(at, L) {
    checkStack(at);
    const b = reduce3(at, v => vsum(v) / v.length);
    const c = b.map((r, i) => i === 0 ? r.slice() : r.map(x => L[i - 1] * x));
    return MBR01(c);
  }
  function SMT16(at) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), s = new Array(m - 1).fill(0);
    for (const M of at) for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) for (let j = 0; j < n; j++)
      s[i - 1] += M[0][j] * (M[i][j] >= M[k][j] ? 1 : 0);
    const dm = normalise(s); return out(s, dm, dm);
  }
  function SM13(at, w, alpha) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), t = at.length;
    if (t < 2) throw new Error('SM13 needs at least two fpfs-matrices.');
    const s1 = vsum(at[0][0]);
    const b = at[0][0].map(x => s1 !== 0 ? x / s1 : 1 / n);
    const z = (j, k, r) => {
      const mx = vsum(at[k].map((row, i) => Math.max(row[j], at[r][i][j])));
      return mx !== 0 ? vsum(at[k].map((row, i) => Math.min(row[j], at[r][i][j]))) / mx : 1;
    };
    const c = zeros(t, t);
    for (let k = 0; k < t; k++) for (let r = 0; r < t; r++) c[k][r] = vsum(b.map((bj, j) => bj * z(j, k, r)));
    const d = c.map((row, k) => vsum(row.filter((_, r) => r !== k)) / (t - 1));
    const sd = vsum(d), e = d.map(x => sd !== 0 ? x / sd : 1 / t);
    const L = e.map((x, k) => alpha * w[k] + (1 - alpha) * x);
    const f = []; for (let i = 1; i < m; i++) f.push(b.map((_, j) => vsum(at.map((M, k) => L[k] * M[i][j]))));
    const fmax = b.map((_, j) => vmax(col(f, j)));
    const s = f.map(r => 1 - Math.sqrt(vsum(r.map((x, j) => b[j] * (x - fmax[j]) ** 2))));
    const dm = normalise(s); return out(s, dm, dm, { expertWeights: L });
  }
  function GLF13(at, R) {
    checkStack(at); const m = rows(at[0]), t = at.length;
    const c = Array.from({ length: m }, () => []);
    for (const r1 of R) {
      const j = r1 - 1, K = [];
      for (let k = 0; k < t; k++) { for (let i = 1; i < m; i++) if (at[k][0][j] * at[k][i][j] !== 0) { K.push(k); break; } }
      for (let i = 0; i < m; i++) c[i].push(K.length ? vmin(K.map(k => at[k][i][j])) : 1);
    }
    const s = []; for (let i = 1; i < m; i++) s.push(vmin(c[i].map((x, j) => c[0][j] * x)));
    const dm = normalise(s); return out(s, dm, dm);
  }
  function gradedMBR(c) { // MBR01 with ki=(a(i,j)-a(k,j))/max(a(2:m,j)), score = rows - cols
    const m = rows(c), n = cols(c);
    const mx = Array.from({ length: n }, (_, j) => vmax(c.slice(1).map(r => r[j])));
    const d = zeros(m - 1, m - 1);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) {
      let t = 0; for (let j = 0; j < n; j++) t += c[0][j] * (c[i][j] > c[k][j] ? (c[i][j] - c[k][j]) / mx[j] : 0);
      d[i - 1][k - 1] = t;
    }
    const s = d.map((r, i) => vsum(r) - vsum(col(d, i)));
    const dm = dmShift(s); return out(s, dm, dm);
  }
  function AT18(at, lambda) {
    checkStack(at);
    const b = reduce3(at, v => vsum(v.map((x, k) => Math.pow(lambda, k + 1) * x)) * ((1 - lambda) / lambda));
    return gradedMBR(b);
  }
  function ND18(at) {
    checkStack(at); const m = rows(at[0]), t = at.length;
    const s = at.map(M => vsum(M[0].map((w, j) => vsum(M.slice(1).map(r => w * r[j])) / ((m - 1) * t))));
    const dm = normalise(s);
    return Object.assign(out(s, dm, dm), { labelKind: 'matrix' });
  }
  function P18(at) { checkStack(at); return CEC11(reduce3(at, v => vsum(v) / v.length)); }
  function PS18(at) {
    checkStack(at); const m = rows(at[0]);
    const b = reduce3(at, v => vsum(v) / v.length);
    const c = []; for (let i = 1; i < m; i++) c.push(b[i].map((x, j) => b[0][j] * x));
    const cs = b[0].map((_, j) => vsum(col(c, j)));
    const s = c.map(r => vsum(r.map((x, j) => cs[j] !== 0 ? x / cs[j] : 1 / (m - 1))));
    const dm = normalise(s); return out(s, dm, dm);
  }
  function RHF18(at) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), s = [];
    for (let i = 1; i < m; i++) { let t = 0; for (const M of at) for (let j = 0; j < n; j++) t += (M[0][j] * M[i][j] > 0 ? 1 : 0); s.push(t); }
    const dm = normalise(s); return out(s, dm, dm);
  }
  function SS19(at) {
    checkStack(at); const b = reduce3(at, v => Math.max(...v)), m = rows(b), n = cols(b);
    const c = zeros(m - 1, m - 1);
    for (let i = 1; i < m; i++) for (let k = 1; k < m; k++) { let t = 0; for (let j = 0; j < n; j++) t += b[0][j] * (b[i][j] >= b[k][j] ? 1 : 0); c[i - 1][k - 1] = t; }
    const s = c.map((r, i) => vsum(r) + vsum(col(c, i))); // faithful: d + e
    const dm = normalise(s); return out(s, dm, dm);
  }
  function ss19base(at, colNorm) {
    checkStack(at); const b = reduce3(at, v => vsum(v) / v.length), m = rows(b), n = cols(b), s0 = vsum(b[0]);
    const c0 = b[0].map(x => s0 !== 0 ? x / s0 : 1 / n);
    const s = []; for (let i = 1; i < m; i++) s.push(vsum(c0.map((w, j) => w * colNorm(b, i, j))));
    const dm = normalise(s); return out(s, dm, dm);
  }
  function SS19_2(at) { return ss19base(at, (b, i, j) => { const cl = col(b, j); return vsum(cl) !== 0 ? b[i][j] / vmax(cl) : 1; }); }
  function SS19_3(at) { return ss19base(at, (b, i, j) => { const cl = col(b, j), m = b.length; return vsum(cl) !== 0 ? b[i][j] / vsum(cl) : 1 / (m - 1); }); }
  function SS19_4(at) {
    return ss19base(at, (b, i, j) => { const cl = col(b, j).slice(1), mx = vmax(cl), mn = vmin(cl); return mx !== mn ? (b[i][j] - mn) / (mx - mn) : 1; });
  }
  function SS19_5(at, w) {
    checkStack(at); const m = rows(at[0]), n = cols(at[0]), t = at.length;
    const B = zeros(t, t);
    const rowsUsed = (M) => M.slice(1, m - 1); // faithful: at(2:m-1,...)
    for (let k = 0; k < t; k++) for (let l = 0; l < t; l++) {
      let s1 = 0, s2 = 0, s3 = 0;
      for (let j = 0; j < n; j++) {
        const xk = rowsUsed(at[k]).map(r => at[k][0][j] * r[j]), xl = rowsUsed(at[l]).map(r => at[l][0][j] * r[j]);
        s1 += vsum(xk) * vsum(xl); s2 += vsum(xk.map(x => x * x)); s3 += vsum(xl.map(x => x * x));
      }
      s2 = Math.sqrt(s2); s3 = Math.sqrt(s3);
      B[k][l] = s2 * s3 !== 0 ? s1 / (s2 * s3) : 0;
    }
    const c = B.map((r, k) => vsum(r.filter((_, l) => l !== k)) / (t - 1));
    const sc = vsum(c), d = c.map(x => sc !== 0 ? x / sc : 1 / t);
    const s = []; for (let i = 1; i < m; i++) s.push(vsum(w.map((wj, j) => wj * vsum(at.map((M, k) => d[k] * M[i][j])))));
    const dm = normalise(s); return out(s, dm, dm, { expertWeights: d });
  }
  function ZCW19(at, delta, theta) {
    checkStack(at); const m = rows(at[0]), t = at.length, s = [];
    for (let i = 1; i < m; i++) {
      const c = at.map((M, k) => t * delta[k] * vsum(M[0].map((w, j) => w * M[i][j])));
      const d = c.slice().sort((x, y) => y - x);
      s.push(vsum(theta.map((th, k) => th * d[k])));
    }
    const dm = normalise(s); return out(s, dm, dm);
  }

  // ------------------------------------------------------------------
  // Cell arrays of fpfs-matrices (shared m, possibly different n)
  // ------------------------------------------------------------------
  function chainProduct(att, f) {
    let b = att[0];
    for (let r = 1; r < att.length; r++) {
      const a2 = att[r], m = rows(b), n1 = cols(b), n2 = cols(a2), t = zeros(m, n1 * n2);
      for (let i = 0; i < m; i++) for (let j = 0; j < n1; j++) for (let k = 0; k < n2; k++) t[i][n2 * j + k] = f(b[i][j], a2[i][k]);
      b = t;
    }
    return b;
  }
  function A16(att) {
    checkRows(...att);
    if (att.length < 2) throw new Error('A16 needs at least two fpfs-matrices.');
    return gradedMBR(chainProduct(att, Math.min));
  }
  function A19_2(att, R) {
    checkRows(...att);
    if (att.length < 2) throw new Error('A19_2 needs at least two fpfs-matrices.');
    const b = chainProduct(att, (x, y) => x * y), m = rows(b), I = idx0(R);
    const s = []; for (let i = 1; i < m; i++) s.push(vmax(I.map(p => b[0][p] * b[i][p])));
    const dm = normalise(s); return out(s, dm, s);
  }
  function am17(att, Rt, transform, aggregate) {
    checkRows(...att);
    const m = rows(att[0]);
    const c = zeros(m, att.length);
    att.forEach((a, k) => {
      const Rk = new Set(Rt[k] || []);
      const b = a.map(r => r.map((x, j) => Rk.has(j + 1) ? transform(x) : x)); // faithful: also applied to row 1
      for (let i = 0; i < m; i++) c[i][k] = aggregate(b[i]);
    });
    const res = gradedMBR(c); res.extra = { aggregated: c }; return res;
  }
  const amean = r => vsum(r) / r.length, gmean = r => Math.pow(vprod(r), 1 / r.length);
  function AM17(att, Rt) { return am17(att, Rt, x => 1 - x, amean); }
  function AM17_2(att, Rt) { return am17(att, Rt, x => 1 - x, gmean); }
  function AM17_3(att, Rt, L) { return am17(att, Rt, x => (1 - x) / (1 + L * x), amean); }
  function AM17_4(att, Rt, L) { return am17(att, Rt, x => (1 - x) / (1 + L * x), gmean); }
  function AM17_5(att, Rt, L) { return am17(att, Rt, x => Math.pow(1 - Math.pow(x, L), 1 / L), amean); }
  function AM17_6(att, Rt, L) { return am17(att, Rt, x => Math.pow(1 - Math.pow(x, L), 1 / L), gmean); }

  // ------------------------------------------------------------------
  // Soft sets over multiple universes (KAS18aa family)
  //   ast[g][u] : fpfs-matrix of group g over universe u,
  //               size (m_u + 1) x n_g
  // ------------------------------------------------------------------
  function transpose(A) { return A[0].map((_, j) => A.map(r => r[j])); }
  function kasPrepare(ast) {
    const S = ast.length, T = ast[0].length;
    if (T < 2) throw new Error('At least two universes are required.');
    const cT = [];
    for (let g = 0; g < S; g++) {
      const bT = ast[g].map(M => transpose(M.slice(1).map(r => r.map((x, j) => M[0][j] * x))));
      cT.push(transpose(chainProduct(bT, Math.min)));
    }
    const mu = ast[0].map(M => rows(M) - 1);
    return { cT, mu };
  }
  function tupleOf(p, mu) { // p 0-based -> 1-based mixed-radix tuple, last index fastest
    const t = new Array(mu.length); for (let k = mu.length - 1; k >= 0; k--) { t[k] = (p % mu[k]) + 1; p = Math.floor(p / mu[k]); }
    return t;
  }
  function KAS18aa(ast) {
    const { cT, mu } = kasPrepare(ast);
    const cp = cT.length > 1 ? chainProduct(cT, Math.min) : cT[0];
    const s = cp.map(r => vsum(r) / r.length), dm = normalise(s);
    const mx = vmax(s), op = []; s.forEach((x, i) => { if (x === mx) op.push(tupleOf(i, mu)); });
    return { s, dm, op, labels: s.map((_, i) => tupleOf(i, mu)), labelKind: 'tuple' };
  }
  function KAS18aa_2(ast) {
    if (ast.length !== 2) throw new Error('Number of the groups must be two.');
    const { cT, mu } = kasPrepare(ast);
    const e = cT[0], f = cT[1], M = rows(e), n1 = cols(e), n2 = cols(f);
    const g = zeros(M, n1 * n2), h = zeros(M, n1 * n2);
    for (let i = 0; i < M; i++) {
      for (let j = 0; j < n1; j++) for (let k = 0; k < n2; k++) g[i][n2 * j + k] = Math.min(e[i][j], f[i][k]);
      for (let j = 0; j < n2; j++) for (let k = 0; k < n1; k++) h[i][n1 * j + k] = Math.min(f[i][j], e[i][k]);
    }
    const Jk = activeBlocks([new Array(n1 * n2).fill(1)].concat(g), n1, n2, 1, false);
    const Jt = activeBlocks([new Array(n1 * n2).fill(1)].concat(h), n2, n1, 1, false);
    const s = g.map((r, i) => Math.max(
      vmax(Jk.map(L => L.length ? vmin(L.map(p => r[p])) : 0)),
      vmax(Jt.map(L => L.length ? vmin(L.map(p => h[i][p])) : 0))));
    const dm = normalise(s);
    const mx = vmax(s), op = []; s.forEach((x, i) => { if (x === mx) op.push(tupleOf(i, mu)); });
    return { s, dm, op, labels: s.map((_, i) => tupleOf(i, mu)), labelKind: 'tuple' };
  }

  const SDM = {
    MBR01, sMBR01, MRB02, CCE10, CCE11, YE12, CEC11, KKT13, M11, PEM, A15, ZZ15, ZZ15_2, FJLL10_2, FJLL10_2m,
    MLQFG19, WQ19, CXL13, DC15, KM11, MS10, KT18, NRM16, TOD17, KT18_2, G17, LQP17, LL18, WQ14, WHXDD16, XWL14,
    XHL15, X18, YHX14, ZZ19, A19,
    EMO18a, EMO18o, EMA18an, EMA18on, EMC19a, EMC19o, EM20a, EM20o, CE10, CE12, CE12a, ICJ17, VMH16, AKO18a, AKO18o,
    VR13, NS11, HG13, K14, RH17, RH18, X18_2, WHXDD16_2, XHL15_2, XWL14_2, HJ15, ZZ16, ZZ16_2, ZXZ15, ZXZ15_2,
    CXL13_2, RH16_3, RM13,
    CD12, CD12_2, DB12, E15, RS16, EK15, EMK19, EC17, MR13, MR13_2, MR13_3, Z14_2, NKY17, SMT16, SM13, GLF13, AT18,
    ND18, P18, PS18, RHF18, SS19, SS19_2, SS19_3, SS19_4, SS19_5, ZCW19,
    A16, A19_2, AM17, AM17_2, AM17_3, AM17_4, AM17_5, AM17_6,
    KAS18aa, KAS18aa_2
  };
  const api = { SDM, helpers: { normalise, dmByMax, dmShift, opFrom, product, bel, vmax, vmin, vsum } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DH_SDM = api;
})(typeof window !== 'undefined' ? window : globalThis);
