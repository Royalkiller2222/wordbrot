// The maths: outline -> rational function f, and high-precision evaluation of f and of z^2+k orbits.
// A point c is in the "wordbrot" when k = f(c) is in the Mandelbrot set.
const FP = 1024;                       // fractional bits kept for positions (about 10^-308)
const B = BigInt;

// ---------- fixed-point helpers: value = X / 2^P ----------
function toFix(x, P = FP) {
  if (!x || !isFinite(x)) return 0n;
  const e = Math.floor(Math.log2(Math.abs(x))), sh = 52 - e;
  const m = B(Math.round(sh > 1000 ? x * 2 ** 1000 * 2 ** (sh - 1000) : x * 2 ** sh)), k = P - sh;
  return k >= 0 ? m << B(k) : m >> B(-k);
}
function toNum(X, P = FP) {
  if (X === 0n) return 0;
  const neg = X < 0n; if (neg) X = -X;
  const drop = Math.max(0, X.toString(16).length * 4 - 60), e = drop - P;
  let v = Number(X >> B(drop));
  v = e < -1000 ? v * 2 ** -1000 * 2 ** (e + 1000) : v * 2 ** e;
  return neg ? -v : v;
}
const near0 = 1n << 40n;
const fastNum = (X, P) => { const y = X >> B(P - 80); return (y < near0 && y > -near0) ? toNum(X, P) : Number(y) * 2 ** -80; };

// ---------- shape -> charges ----------
function contours(a, w, h) {                       // marching squares, inside kept on the left
  const next = new Map(), pt = new Map(), T = .5;
  const tab = { 1: ['LT'], 2: ['TR'], 4: ['RB'], 8: ['BL'], 3: ['LR'], 6: ['TB'], 12: ['RL'], 9: ['BT'], 7: ['LB'], 14: ['TL'], 13: ['RT'], 11: ['BR'], 5: ['LT', 'RB'], 10: ['TR', 'BL'] };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = y * w + x, tl = a[i], tr = a[i + 1], bl = a[i + w], br = a[i + w + 1];
    const c = (tl > T) + 2 * (tr > T) + 4 * (br > T) + 8 * (bl > T);
    if (!c || c === 15) continue;
    const edge = s => {
      const id = s === 'T' ? 2 * i : s === 'B' ? 2 * (i + w) : s === 'L' ? 2 * i + 1 : 2 * (i + 1) + 1;
      if (!pt.has(id)) pt.set(id, s === 'T' ? [x + (T - tl) / (tr - tl), y] : s === 'B' ? [x + (T - bl) / (br - bl), y + 1] : s === 'L' ? [x, y + (T - tl) / (bl - tl)] : [x + 1, y + (T - tr) / (br - tr)]);
      return id;
    };
    for (const g of tab[c]) next.set(edge(g[0]), edge(g[1]));
  }
  const loops = [];
  while (next.size) {
    const loop = []; let id = next.keys().next().value;
    while (next.has(id)) { loop.push(pt.get(id)); const n = next.get(id); next.delete(id); id = n; }
    loops.push(loop);
  }
  return loops;
}

function buildShape(mask, s) {                     // mask {a,w,h,U}: alpha 0..1, U pixels per unit
  const { a, w, h, U } = mask, d = s * .8, ch = [], outline = [], trace = [], q = 2 ** 40;
  const inside = (x, y) => { const X = Math.round(x * U + w / 2), Y = Math.round(h / 2 - y * U); return X >= 0 && Y >= 0 && X < w && Y < h && a[Y * w + X] > .5; };
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const px of contours(a, w, h)) {
    const p = px.map(([x, y]) => [(x - w / 2) / U, (h / 2 - y) / U]), n = p.length, len = [0];
    for (let i = 0; i < n; i++) len.push(len[i] + Math.hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]));
    const L = len[n]; if (L < 3 * s) continue;
    const at = t => { t = ((t % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; len[m] <= t ? lo = m : hi = m; } const u = (t - len[lo]) / (len[lo + 1] - len[lo] || 1), A = p[lo], C = p[(lo + 1) % n]; return [A[0] + (C[0] - A[0]) * u, A[1] + (C[1] - A[1]) * u]; };
    for (let t = 0; t < L; t += .009) { const m = at(t); trace.push(m[0], m[1], t / L); }
    const N = Math.max(4, Math.round(L / s));
    for (let i = 0; i < N; i++) {
      const t = i * L / N, m = at(t), A = at(t - s * .35), C = at(t + s * .35);
      let tx = C[0] - A[0], ty = C[1] - A[1]; const r = Math.hypot(tx, ty) || 1; tx /= r; ty /= r;
      const nx = -ty, ny = tx, room = sg => { let k = s * .08; while (k < d && inside(m[0] + sg * nx * k, m[1] + sg * ny * k) === (sg > 0)) k += s * .05; return Math.min(d / 2, k * .45); };
      const i1 = room(1), o1 = room(-1), rd = v => Math.round(v * q) / q;
      ch.push([rd(m[0] + nx * i1), rd(m[1] + ny * i1), 1], [rd(m[0] - nx * o1), rd(m[1] - ny * o1), -1]);
      outline.push(m);
      x0 = Math.min(x0, m[0]); x1 = Math.max(x1, m[0]); y0 = Math.min(y0, m[1]); y1 = Math.max(y1, m[1]);
    }
  }
  if (!ch.length) return null;
  const n = ch.length, X = Float64Array.from(ch, c => c[0]), Y = Float64Array.from(ch, c => c[1]), G = Float64Array.from(ch, c => c[2]);
  const S = { s, n, X, Y, G, C: Math.PI * d / s - .35, outline, trace, box: [x0, y0, x1, y1] };
  S.BX = ch.map(c => B(c[0] * q)); S.BY = ch.map(c => B(c[1] * q));
  S.grid = farField(S);
  return S;
}

// Split the plane into cells: distant charges become one short power series per cell, close ones stay exact.
function farField(S) {
  const { s, n, X, Y, G, box } = S, g = Math.max(s, .09), pad = Math.ceil(9 * s / g) * g, J = 10;
  const gx = box[0] - pad, gy = box[1] - pad, nx = Math.ceil((box[2] - box[0] + 2 * pad) / g), ny = Math.ceil((box[3] - box[1] + 2 * pad) / g);
  const TW = 2048, cells = new Float32Array(TW * Math.ceil(nx * ny * 6 / TW) * 4), near = [], lg = Math.log(g), R2 = (2.3 * g) ** 2;
  const cr = new Float64Array(J + 1), ci = new Float64Array(J + 1);
  for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
    const x = gx + (cx + .5) * g, y = gy + (cy + .5) * g, off = near.length / 4; let l = S.C, ph = 0, cnt = 0; cr.fill(0); ci.fill(0);
    for (let i = 0; i < n; i++) {
      const dx = X[i] - x, dy = Y[i] - y, r2 = dx * dx + dy * dy, sg = G[i];
      if (r2 < R2) { near.push(dx / g, dy / g, sg, 0); l += sg * lg; cnt++; continue; }
      l += sg * .5 * Math.log(r2); ph += sg * Math.atan2(-dy, -dx);
      const ir = dx / r2 * g, ii = -dy / r2 * g; let pr = ir, pi = ii;
      for (let j = 1; j <= J; j++) { cr[j] -= sg * pr / j; ci[j] -= sg * pi / j; const t = pr * ir - pi * ii; pi = pr * ii + pi * ir; pr = t; }
    }
    const b = (cy * nx + cx) * 24, tau = 2 * Math.PI;
    cells[b] = off; cells[b + 1] = cnt; cells[b + 2] = l; cells[b + 3] = ph - tau * Math.round(ph / tau);
    for (let j = 1; j <= J; j++) { cells[b + 2 + 2 * j] = cr[j]; cells[b + 3 + 2 * j] = ci[j]; }
  }
  const nt = new Float32Array(TW * Math.max(1, Math.ceil(near.length / 4 / TW)) * 4); nt.set(near);
  return { g, gx, gy, nx, ny, TW, cells, near: nt };
}

// f, f'/f and Taylor coefficients of f(c+δ)/f(c) in double precision
function fval(S, x, y, J = 1) {
  let l = S.C, ph = 0, md = 1e9; const pr = new Float64Array(J + 1), pi = new Float64Array(J + 1);
  for (let i = 0; i < S.n; i++) {
    const dx = x - S.X[i], dy = y - S.Y[i], r2 = dx * dx + dy * dy || 1e-300, sg = S.G[i];
    l += sg * .5 * Math.log(r2); ph += sg * Math.atan2(dy, dx); if (r2 < md) md = r2;
    const a = dx / r2, b = -dy / r2; let u = a, v = b;
    for (let j = 1; j <= J; j++) { pr[j] += sg * u; pi[j] += sg * v; const t = u * a - v * b; v = u * b + v * a; u = t; }
  }
  const m = Math.exp(Math.min(l, 300));
  return { re: m * Math.cos(ph), im: m * Math.sin(ph), l, ph, pr, pi, dist: Math.sqrt(md) };
}
function taylor(S, x, y, J) {
  const F = fval(S, x, y, J), hr = new Float64Array(J + 1), hi = new Float64Array(J + 1); hr[0] = 1;
  for (let j = 1; j <= J; j++) { for (let i = 1; i <= j; i++) { const sg = i & 1 ? 1 : -1; hr[j] += sg * (F.pr[i] * hr[j - i] - F.pi[i] * hi[j - i]); hi[j] += sg * (F.pr[i] * hi[j - i] + F.pi[i] * hr[j - i]); } hr[j] /= j; hi[j] /= j; }
  for (let j = 0; j <= J; j++) { const a = hr[j]; hr[j] = a * F.re - hi[j] * F.im; hi[j] = a * F.im + hi[j] * F.re; }
  F.hr = hr; F.hi = hi; return F;                   // f(c+δ) = Σ h_j δ^j
}
// f to P bits: every zero and pole multiplied out exactly
function fbig(S, CX, CY, P) {
  const cx = CX >> B(FP - P), cy = CY >> B(FP - P), x = toNum(cx, P), y = toNum(cy, P), bp = B(P), up = B(P - 40), one = 1n << bp;
  const A = [one, 0n, 0, 0], D = [one, 0n, 0, 0];   // re, im, exponent, running log2
  for (let i = 0; i < S.n; i++) {
    const Q = S.G[i] > 0 ? A : D, a = cx - (S.BX[i] << up), b = cy - (S.BY[i] << up);
    const r = (Q[0] * a - Q[1] * b) >> bp; Q[1] = (Q[0] * b + Q[1] * a) >> bp; Q[0] = r;
    Q[3] += Math.log2(Math.hypot(x - S.X[i], y - S.Y[i]) || 1e-300);
    const k = Math.round(Q[3]);
    if (k <= -8) { Q[0] <<= B(-k); Q[1] <<= B(-k); } else if (k >= 8) { Q[0] >>= B(k); Q[1] >>= B(k); } else continue;
    Q[2] += k; Q[3] -= k;
  }
  const m = (D[0] * D[0] + D[1] * D[1]) >> bp, E = toFix(Math.exp(S.C), P), e = A[2] - D[2];
  let re = (A[0] * D[0] + A[1] * D[1]) / m, im = (A[1] * D[0] - A[0] * D[1]) / m;
  re = re * E >> bp; im = im * E >> bp;
  return e >= 0 ? [re << B(e), im << B(e)] : [re >> B(-e), im >> B(-e)];
}

// ---------- reference orbit of z^2+K, extended on demand ----------
class Orbit {
  constructor(K, P) { this.K = K; this.P = P; this.z = [0n, 0n]; this.re = [0]; this.im = [0]; this.done = false; }
  extend(n) {
    const p = B(this.P), [kr, ki] = this.K; let [a, b] = this.z;
    while (this.re.length < n && !this.done) {
      const t = ((a * a - b * b) >> p) + kr; b = ((a * b) >> (p - 1n)) + ki; a = t;
      const x = fastNum(a, this.P), y = fastNum(b, this.P); this.re.push(x); this.im.push(y);
      if (x * x + y * y > 1e10) this.done = true;
    }
    this.z = [a, b]; return this;
  }
}
// iterations until escape for K+dk, following a reference orbit
function follow(O, dr, di, max) {
  let x = 0, y = 0, m = 0; const R = O.re, I = O.im, L = R.length;
  for (let n = 1; n <= max; n++) {
    const a = 2 * R[m] + x, b = 2 * I[m] + y, t = a * x - b * y + dr; y = a * y + b * x + di; x = t; m++;
    const zx = R[m] + x, zy = I[m] + y, r = zx * zx + zy * zy;
    if (r > 1e8) return n;
    if (m >= L - 1 || r < x * x + y * y) { x = zx; y = zy; m = 0; }
  }
  return max;
}

// ---------- the little Mandelbrot set in Seahorse Valley that the story's flights end at ----------
const SPOTS = [[0, 29, -.745098759, .118252516]];
const spotCache = {};
function spot(i, conj) {                           // solve z_{m+p}(k) = z_m(k) to full precision
  if (!spotCache[i]) {
    const [m, p, x, y] = SPOTS[i], P = FP + 64, bp = B(P); let kr = toFix(x, P), ki = toFix(y, P);
    for (let it = 0; it < 40; it++) {
      let a = 0n, b = 0n, u = 0, v = 0, S0;
      for (let n = 0; n <= m + p; n++) {
        if (n === m) S0 = [a, b, u, v];
        if (n === m + p) break;
        const x = fastNum(a, P), y = fastNum(b, P), t = 2 * (x * u - y * v) + 1; v = 2 * (x * v + y * u); u = t;
        const s = ((a * a - b * b) >> bp) + kr; b = ((a * b) >> (bp - 1n)) + ki; a = s;
      }
      const gr = toNum(a - S0[0], P), gi = toNum(b - S0[1], P), dr = u - S0[2], di = v - S0[3], q = dr * dr + di * di;
      const ex = (gr * dr + gi * di) / q, ey = (gi * dr - gr * di) / q; kr -= toFix(ex, P); ki -= toFix(ey, P);
      if (Math.hypot(ex, ey) < 1e-306) break;
    }
    spotCache[i] = [kr, ki];
  }
  const [a, b] = spotCache[i]; return [a, conj ? -b : b];
}
// the point c nearest (x,y) with f(c) = kx + i ky
function solve(S, x, y, kx, ky) {
  const lk = Math.log(Math.hypot(kx, ky)), ak = Math.atan2(ky, kx);
  for (let it = 0; it < 60; it++) {
    const F = fval(S, x, y), a = lk - F.l; let b = ak - F.ph; b -= 2 * Math.PI * Math.round(b / 2 / Math.PI);
    const g = F.pr[1], h = F.pi[1], q = g * g + h * h || 1e-9; let dx = (a * g + b * h) / q, dy = (b * g - a * h) / q;
    const r = Math.hypot(dx, dy), lim = S.s * .2; if (r > lim) { dx *= lim / r; dy *= lim / r; }
    x += dx; y += dy;
    if (r < 1e-13) { const D = fval(S, x, y); return { x, y, dist: D.dist, gr: D.re * D.pr[1] - D.im * D.pi[1], gi: D.re * D.pi[1] + D.im * D.pr[1] }; }   // with f'(c)
  }
  return null;
}
function findTarget(S, x0, y0, i, conj) {
  const [, , kx, ky] = SPOTS[i], c = solve(S, x0, y0, kx, conj ? -ky : ky); if (!c) return null;
  const { x, y, gr, gi } = c, K = spot(i, conj), qq = gr * gr + gi * gi;
  return { x, y, K, i, conj, bits: 40, cx: toFix(x), cy: toFix(y), S,
    refine(want) {                                  // each Newton step adds ~36+ bits
      while (this.bits < Math.min(want, FP - 44)) {
        const P = Math.min(FP, Math.ceil((this.bits + 160) / 64) * 64), F = fbig(S, this.cx, this.cy, P), sh = B(FP + 64 - P);
        const er = toNum((K[0] >> sh) - F[0], P), ei = toNum((K[1] >> sh) - F[1], P);
        const dx = (er * gr + ei * gi) / qq, dy = (ei * gr - er * gi) / qq;
        this.cx += toFix(dx); this.cy += toFix(dy);
        this.bits = Math.max(this.bits + 8, Math.min(P - 40, 36 - Math.log2(Math.hypot(dx, dy) || 2 ** -FP)));
      }
      return this;
    } };
}

// ---------- endless targets: points on the rim of the big black body ----------
// The rim of the main cardioid is k(t) = u/2 - u²/4 with u = exp(2πit). Round a point whose t has the continued fraction
// 1/(a+1/(b+1/(c+...))) with small a, b, c..., there are bulbs of every size at every depth, so black and colour always share the view.
// Dropping the first number, t -> a - 1/t, stretches the rim by 1/t² and lands on another such point with the same bulbs round it: the rim
// repeats itself at ever smaller sizes. A view too deep to iterate directly is drawn from that larger copy ("level" = numbers dropped).
const RIM_TOP = .04, frac = D => D.reduceRight((v, a) => 1 / (a + v), 0);
const rim = t => { const a = 2 * Math.PI * t, u = [Math.cos(a), Math.sin(a)], v = [1 - u[0], -u[1]], p = u[0] * v[0] - u[1] * v[1], q = u[0] * v[1] + u[1] * v[0]; return { u, k: [u[0] / 2 - (u[0] * u[0] - u[1] * u[1]) / 4, u[1] / 2 - u[0] * u[1] / 2], d: [-Math.PI * q, Math.PI * p] }; };   // u, k and dk/dt
const digit = () => [1, 1, 1, 2, 2, 2, 3, 3, 4][Math.floor(Math.random() * 9)];
function rimPoint(S, x, y, t, tol) {               // near (x,y); t: where along the rim, to within tol (or anywhere)
  const D = []; if (t !== undefined) { t -= Math.floor(t); let r = t, q = 1, q0 = 0; while (D.length < 30 && q * q * tol < 1 && r > 1e-6) { const a = Math.min(8, Math.floor(1 / r)); D.push(a); r = 1 / r - Math.floor(1 / r); [q, q0] = [a * q + q0, q]; } }
  const grow = n => { while (D.length < n) D.push(digit()); return D; };
  const R = rim(frac(grow(40))), c = solve(S, x, y, ...R.k); if (!c) return null;
  const { gr, gi } = c, g = Math.hypot(gr, gi), d = Math.hypot(...R.d), ox = R.d[1] / d, oy = -R.d[0] / d;                     // outward, in k
  const L = [{ ...R, t: frac(D.slice(0, 40)), ln: 0, h: [gr, gi] }]; let j = 0;
  const level = n => {                              // h: how a step in c becomes a step in the copy's k
    while (L.length <= n) {
      const i = L.length, p = L[i - 1], t = frac(grow(i + 40).slice(i, i + 40)), r = rim(i & 1 ? -t : t), ln = p.ln - 2 * Math.log(p.t), m = Math.exp(ln) / d / d;
      const a = (r.d[0] * R.d[0] + r.d[1] * R.d[1]) * m, b = (r.d[1] * R.d[0] - r.d[0] * R.d[1]) * m; L.push({ ...r, t, ln, h: [a * gr - b * gi, a * gi + b * gr] });
    }
    return L[n];
  };
  const size = (n, s) => Math.hypot(...level(n).h) * s;
  return { S, x: c.x, y: c.y, dist: c.dist, cx: toFix(c.x), cy: toFix(c.y), out: [(ox * gr + oy * gi) / g, (oy * gr - ox * gi) / g], size: s => g * s, level,
    pick(s) { while (j && size(j, s) > RIM_TOP) j--; while (size(j + 1, s) <= RIM_TOP) j++; return j; } };
}
// the rim point closest to (x,y), for a view of half-height s
function rimNear(S, x, y, s) {
  let best = null; const tries = [[x, y]], o = S.outline.reduce((a, c) => Math.hypot(c[0] - x, c[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? c : a); tries.push(o);
  for (let n = 0; n < tries.length; n++) {
    const F = fval(S, ...tries[n]), a = 1 - 4 * F.re, b = -4 * F.im, m = Math.hypot(a, b), r = Math.sqrt((m + a) / 2), i = Math.sign(b || 1) * Math.sqrt((m - a) / 2), t = Math.atan2(-i, 1 - r) / 2 / Math.PI;
    const g = Math.exp(Math.min(F.l, 50)) * Math.hypot(F.pr[1], F.pi[1]), T = rimPoint(S, ...tries[n], t, Math.max(1e-13, .03 * g * s)); if (!T) continue;
    T.d = Math.hypot(T.x - x, T.y - y); if (!best || T.d < best.d) best = T; if (n < 3 && T.d > s) tries.push([T.x, T.y]);
  }
  return best;
}

// The zero to look at up close (its pole is the next one): on a flat, open stretch of edge near the top middle of the word
function nearZero(S) {
  if (S.near !== undefined) return S.near; const [x0, , x1, y1] = S.box, m = (x0 + x1) / 2, up = i => (S.Y[i + 1] - S.Y[i]) / Math.hypot(S.X[i + 1] - S.X[i], S.Y[i + 1] - S.Y[i]); let b = 1e9;
  for (let i = 0; i < S.n; i += 2) { let c = Math.abs(S.X[i] - m) + 2 * (y1 - S.Y[i]) + 2 * (1 - up(i)), k = 0; for (let j = 0; j < S.n; j += 2) if (j !== i && Math.hypot(S.X[i] - S.X[j], S.Y[i] - S.Y[j]) < 2.4 * S.s) { k++; c += .5 * (1 - up(j)); } c += Math.max(0, 4 - k) * .3; if (c < b) { b = c; S.near = i; } }
  return S.near;
}
