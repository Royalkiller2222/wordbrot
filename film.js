// The moving pictures of the story: a clear canvas over the fractal, drawn again for every frame.
// Each scene is a function of the chapter's clock alone, so pausing, going back and joining late all just work.
// app.js hands over e: { id, t, C (caption times), W, H, box, room, pic, P (flat place on screen), L (place on the landscape), near, S, V, home, scale, ... }.
const Film = (() => {
  const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const jump = k => { k = clamp(k); return k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };       // lands with a small overshoot
  let g, e, t, C; const HEAD = "'Titan One',Rubik,sans-serif", BODY = 'Rubik,system-ui,sans-serif';
  const on = (i, wait = 0, len = .7) => ease((t - C[i] - wait) / len), pop = (i, wait = 0, len = .6) => jump((t - C[i] - wait) / len), off = (i, len = .5) => 1 - ease((t - C[i] + len) / len), part = (i, wait, len) => clamp((t - C[i] - wait) / len);
  const during = (i, j = i + 1, wait = 0) => Math.min(on(i, wait, .5), j < C.length ? off(j, .4) : 1);

  // ---------- pens ----------
  const A = (a, f) => { if (a <= .003) return; g.save(); g.globalAlpha *= clamp(a); f(); g.restore(); };
  const at = (x, y, s, f, turn = 0) => { if (s <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); if (turn) g.rotate(turn); f(); g.restore(); };
  function text(s, x, y, size, o = {}) {
    g.font = `${o.w || (o.head ? 400 : 500)} ${size}px ${o.head ? HEAD : o.mono ? 'ui-monospace,Menlo,Consolas,monospace' : BODY}`; let w = g.measureText(s).width; if (o.max && w > o.max) { size *= o.max / w; g.font = g.font.replace(/[\d.]+px/, size + 'px'); w = o.max; }
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (!o.flat) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * .2); g.strokeStyle = e.col.back; g.strokeText(s, x, y); } g.fillStyle = o.col || e.col.ink; g.fillText(s, x, y); return w;
  }
  function round(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function chip(s, x, y, size = 17, o = {}) {        // words on a small dark plate
    g.font = `${o.head ? 400 : 500} ${size}px ${o.head ? HEAD : BODY}`; const w = Math.min(o.max || 1e9, g.measureText(s).width) + size * 1.3, h = size * 1.95, X = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    round(X, y - h / 2, w, h, h * .32); g.fillStyle = o.bg || e.col.paper; g.fill(); if (o.line) { g.lineWidth = 2; g.strokeStyle = o.line; g.stroke(); } text(s, X + w / 2, y + size * .06, size, { ...o, align: 'center', flat: 1, max: w - size * 1.2 }); return w;
  }
  function path(pts, k = 1, close) { const n = (pts.length - 1) * clamp(k), m = Math.floor(n); g.beginPath(); pts.forEach((p, i) => { if (i <= m) i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); if (m < pts.length - 1) { const a = pts[m], b = pts[m + 1], f = n - m; g.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); } if (close) g.closePath(); }
  const ink = (w, col, glow) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; if (glow) { g.shadowColor = col; g.shadowBlur = glow; } g.stroke(); g.shadowBlur = 0; };
  const dot = (x, y, r, col, rim) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = col; g.fill(); if (rim) { g.lineWidth = Math.max(1.5, r * .28); g.strokeStyle = rim; g.stroke(); } };
  function arrow(x0, y0, x1, y1, k = 1, w = 3.5, col = e.col.pop, bend = 0) {
    if (k <= 0) return; const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, B = u => [(1 - u) ** 2 * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * my + u * u * y1];
    const P = []; for (let i = 0; i <= 24; i++) P.push(B(i / 24 * k)); path(P); ink(w, col); const [ax, ay] = P[24], [bx, by] = P[21], d = Math.atan2(ay - by, ax - bx), r = w * 3.2;
    g.beginPath(); g.moveTo(ax + Math.cos(d) * r * .5, ay + Math.sin(d) * r * .5); g.lineTo(ax - Math.cos(d - .5) * r, ay - Math.sin(d - .5) * r); g.lineTo(ax - Math.cos(d + .5) * r, ay - Math.sin(d + .5) * r); g.closePath(); g.fillStyle = col; g.fill();
  }
  const ring = (x, y, r, k, w = 4, col = e.col.pop) => { if (k > 0) { g.beginPath(); g.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * clamp(k)); ink(w, col, 12); } };
  // a note with a line to the thing it talks about
  function note(s, x, y, tx, ty, k, size = 17) { if (k <= 0) return; const f = ease(k * 1.6), d = Math.hypot(x - tx, y - ty) || 1; path([[tx, ty], [lerp(tx, x, f), lerp(ty, y, f)]]); ink(2.5, e.col.pop); dot(tx, ty, 4.5 * clamp(k * 3), e.col.pop); A(k * 2 - 1, () => chip(s, x, y, size, { line: e.col.pop })); }
  const tidy = v => (Math.round(v * 100) / 100).toString().replace('-', '−');
  const times = z => (z < 10 ? z.toFixed(1).replace('.0', '') : z < 1000 ? Math.round(z) : (+z.toPrecision(2)).toLocaleString('en')) + '×';

  // ---------- pictures ----------
  const PHOTO = {}; for (const [k, f] of Object.entries(window.PHOTOS || {})) { const i = new Image(); i.src = f.src; PHOTO[k] = Object.assign(i, { credit: f.credit }); }
  const has = k => PHOTO[k]?.complete && PHOTO[k].naturalWidth > 0;
  function print(img, iw, ih, x, y, w, name, k, turn, credit) {     // a paper print that drops onto the screen
    if (k <= 0) return; const h = w * ih / iw, m = w * .05, foot = w * .17;
    at(x, y + (1 - k) * -30, .9 + .1 * k, () => { g.globalAlpha *= clamp(k * 1.5); g.shadowColor = '#000a'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = '#f4f1ea'; g.fillRect(-w / 2 - m, -(h + foot) / 2 - m, w + 2 * m, h + foot + 2 * m); g.shadowColor = 'transparent';
      g.drawImage(img, -w / 2, -(h + foot) / 2 - 0, w, h); const c = { col: '#1c1c22', flat: 1, max: w }; text(name, 0, (h + foot) / 2 - foot * (credit ? .62 : .42), Math.max(12, w * .085), { ...c, head: 1 }); if (credit) text(credit, 0, (h + foot) / 2 - foot * .12, Math.max(9, w * .05), { ...c, col: '#55555f' }); }, turn);
  }
  const photo = (k, x, y, w, h, name, a, turn) => { if (!has(k)) return false; const i = PHOTO[k], W = Math.min(w, h / (i.naturalHeight / i.naturalWidth + .27)); print(i, i.naturalWidth, i.naturalHeight, x, y, W, name, a, turn, i.credit); return true; };
  // moments of the flight into the word, kept to compare with the original set later
  const kept = {}; function keep(name) { if (kept[name]?.of === e.S.id && kept[name].t >= t - .5) return; const n = 300, c = document.createElement('canvas'); c.width = c.height = n; const [x0, y0, x1, y1] = e.box, r = Math.min(x1 - x0, y1 - y0) * .5, q = e.view.width / e.W; c.getContext('2d').drawImage(e.view, ((x0 + x1) / 2 - r) * q, ((y0 + y1) / 2 - r) * q, 2 * r * q, 2 * r * q, 0, 0, n, n); kept[name] = { c, of: e.S.id, t, z: e.home.s / e.scale }; }
  const kept2 = n => kept[n]?.of === e.S.id && kept[n];

  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); let small = {};
  function dots(key, N, fn) { let c = small[key]; if (!c || c.c.width !== N) { const v = document.createElement('canvas'); v.width = v.height = N; c = small[key] = { c: v, x: v.getContext('2d') }; c.d = c.x.createImageData(N, N); } fn(c.d.data, N); c.x.putImageData(c.d, 0, 0); return c.c; }
  // a Julia set (or, with set, the Mandelbrot set) as a soft disc
  function disc(key, N, a, b, most, set) {
    const R = e.col.ramp, I = e.col.in; return dots(key, N, d => { const s = (set ? 1.45 : 1.62) * 2 / N, m = N / 2;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const o = 4 * (j * N + i), u = (i + .5 - m) * s, v = (m - j - .5) * s, r2 = ((i + .5 - m) ** 2 + (j + .5 - m) ** 2) / m / m; if (r2 > 1) { d[o + 3] = 0; continue; }
        let x = set ? 0 : u, y = set ? 0 : v, p = set ? u - .55 : a, q = set ? v : b, n = 0, r = 0; for (; n < most; n++) { const w = x * x - y * y + p; y = 2 * x * y + q; x = w; r = x * x + y * y; if (r > 300) break; }
        let c = I; if (n < most) { const w = clamp(Math.log(1 + Math.max(0, n + 1.6 - Math.log2(Math.log(r)))) / 3.4) * (R.length - 1), z = Math.min(R.length - 2, Math.floor(w)); c = mix(R[z], R[z + 1], w - z); }
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255 * clamp((1 - r2) * 5);
      } });
  }
  let theSet = null, setKey = ''; const setPic = () => { if (setKey !== e.col.key) { setKey = e.col.key; theSet = disc('set', 300, 0, 0, 160, true); } return theSet; };
  const pic = (img, x, y, r) => g.drawImage(img, x - r, y - r, 2 * r, 2 * r);

  // ---------- layout ----------
  const mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], wide = b => (b[2] - b[0]) > 1.25 * (b[3] - b[1]);
  function two(b, f = .5) { return wide(b) ? [[b[0], b[1], lerp(b[0], b[2], f), b[3]], [lerp(b[0], b[2], f), b[1], b[2], b[3]]] : [[b[0], b[1], b[2], lerp(b[1], b[3], f)], [b[0], lerp(b[1], b[3], f), b[2], b[3]]]; }
  const inset = (b, m) => [b[0] + m, b[1] + m, b[2] - m, b[3] - m];
  const span = b => Math.min(b[2] - b[0], b[3] - b[1]);

  // ---------- pieces used by several scenes ----------
  function year(from, to, k, x, y, size) { const v = Math.round(lerp(from, to, ease(k))); text(String(v), x, y, size, { head: 1, col: e.col.pop }); }
  function counter(k = 1) {                          // how far in we are
    const [x0, , x1, y1] = e.box, z = e.home.s / e.scale, y = y1 - 30, w = Math.min(300, (x1 - x0) * .7), x = (x0 + x1) / 2, f = clamp(Math.log(z) / Math.log(e.deep || 1e5));
    A(k, () => { text(times(z), x, y - 22, 34, { head: 1, col: e.col.pop }); path([[x - w / 2, y + 8], [x + w / 2, y + 8]]); ink(6, e.col.track); if (f > 0) { path([[x - w / 2, y + 8], [x - w / 2 + w * f, y + 8]]); ink(6, e.col.pop); } });
  }
  function finder(x, y, w, h, k) { const l = Math.min(w, h) * .2; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { path([[x + a * w / 2, y + b * h / 2 - b * l], [x + a * w / 2, y + b * h / 2], [x + a * w / 2 - a * l, y + b * h / 2]]); ink(4, e.col.pop, 10 * k); } }
  // the little set at the end of the flight: [x, y] on screen of a point of it, in its own coordinates
  const mini = (u, v = 0) => { const s = e.spot, x = s.o[0] * u - s.o[1] * v, y = s.o[0] * v + s.o[1] * u, q = s.d[0] ** 2 + s.d[1] ** 2, p = e.P(s.x, s.y, s.cx, s.cy), z = e.H / 2 / e.scale; return [p[0] + (x * s.d[0] + y * s.d[1]) / q * z, p[1] - (y * s.d[0] - x * s.d[1]) / q * z]; };
  function parts(i, wait) {
    const [bx, by] = mini(-.35), [hx, hy] = mini(-1), [fx, fy] = mini(-2), r = Math.hypot(fx - bx, fy - by) * 1.12; ring(bx, by, r, part(i, wait, 1.2));
    const [x0, y0, x1, y1] = e.box, away = (x, y, a, b) => { const d = Math.hypot(x - a, y - b) || 1; return [clamp(x + (x - a) / d * r * 1.1, x0 + 85, x1 - 85), clamp(y + (y - b) / d * r * 1.1, y0 + 20, y1 - 95)]; }, [ex, ey] = mini(.1), H = away(hx, hy, ex, ey), B = away(ex, ey, hx, hy);
    note('heart-shaped body', B[0], B[1], ex, ey, part(i, wait + 1.4, 1)); note('round head', H[0], H[1], hx, hy, part(i, wait + 2.6, 1));
  }
  const kx = (a, b) => e.P(e.home.mx + (a + .55) / e.home.k, e.home.my + b / e.home.k);            // a point of the original set, on screen
  const seq = (a, b, n) => { const L = [[0, 0]]; let x = 0, y = 0; for (let i = 0; i < n && x * x + y * y < 60; i++) { const u = x * x - y * y + a; y = 2 * x * y + b; x = u; L.push([x, y]); } return L; };
  function card(lines, x, y, w, k, col) { if (k <= 0) return; const s = Math.min(22, w / 11), h = s * (1.1 + lines.length * 1.45); at(x, y + (1 - k) * 20, 1, () => { g.globalAlpha *= clamp(k); round(-w / 2, -h / 2, w, h, 16); g.fillStyle = e.col.paper; g.fill(); if (col) ink(2, col); lines.forEach((l, i) => text(l, 0, -h / 2 + s * (1.3 + i * 1.45), i ? s * .82 : s, { head: !i, flat: 1, max: w - 24, col: i ? e.col.ink : e.col.pop })); }); }

  // ---------- the scenes ----------
  const SHOW = {
    hello() {
      const [x0, y0, x1, y1] = e.box, [mx, my] = mid(e.box), p = e.P(e.spot.x, e.spot.y, e.spot.cx, e.spot.cy), k = on(1, .3, 1.6), w = lerp(x1 - x0 - 10, Math.min(120, (x1 - x0) * .3), k), h = lerp(y1 - y0 - 20, Math.min(90, (x1 - x0) * .23), k);
      A(Math.min(on(1, 0, .4), 1 - on(2, -1.5, 1)), () => finder(lerp(mx, p[0], k), lerp(my, p[1], k), w, h, k));
      counter(Math.min(on(1, .6), off(4, .3)));
      const tag = (a, b, s) => A(Math.min(on(2, a, .5), 1 - on(2, b, .5)), () => chip(s, mx, y0 + 22, 19)); tag(.3, 3.7, 'bumps on bumps'); tag(8.2, 11.7, 'spirals');
      if (t > C[2] + 8.9 && t < C[2] + 9.5) keep('curl'); if (t > C[3] + .3 && t < C[3] + .7) keep('mini');
      A(during(3, 4, .9), () => { const [bx, by] = mini(-.35), [fx, fy] = mini(-2); ring(bx, by, Math.hypot(fx - bx, fy - by) * 1.12, 1); chip('a Mandelbrot set', mx, y0 + 26, 24, { head: 1, col: e.col.pop }); });
      const Y = new Date().getFullYear(); A(on(4, .4), () => year(Y, 1918, part(4, 1.3, 2.6), mx, my, Math.min(130, (x1 - x0) * .3)));
    },
    julia() {
      const [x0, y0, x1, y1] = e.box, w = x1 - x0, h = y1 - y0, [mx, my] = mid(e.box), W = wide(e.box);
      // who he was
      A(off(2), () => { const [l, r] = two(e.box, W ? .5 : .66), [lx, ly] = mid(l), [rx, ry] = mid(r), side = part(1, 0, .8);
        const px = W ? lerp(mx, lx, ease(side)) : mx, py = W ? my : lerp(my, ly, ease(side)), ok = photo('julia', px, py, W ? w * .4 : w * .62, W ? h * .94 : h * .62, 'Gaston Julia', pop(0, .5, .9), -.03);
        if (!ok) { A(on(0, .3), () => text('1918', px, py - span(e.box) * .1, span(e.box) * .3, { head: 1, col: e.col.pop })); A(on(0, 1.6), () => text('Gaston Julia', px, py + span(e.box) * .12, Math.min(34, w * .08), { head: 1 })); }
        const L = ['z', 'rule(z)', 'rule(rule(z))', 'rule(rule(rule(z)))']; const s = Math.min(W ? 26 : 21, w / 15), gap = s * 1.6; L.forEach((v, i) => A(on(1, 1 + i * 1, .8), () => text(v, rx, ry + (i - 1.5) * gap, s, { mono: 1, col: i === 3 ? e.col.pop : e.col.ink })));
      });
      // a number going round and round
      A(during(2, 3, .1), () => {
        const R = Math.min(w * .36, h * .36), cx = mx, cy = my + 6; g.beginPath(); g.arc(cx, cy, R, 0, TAU); ink(5, e.col.track); let v = .5; const T = Math.max(0, t - C[2] - 1.2) * .52 * Math.min(1, .5 + (t - C[2]) * .1), n = Math.floor(T); for (let i = 0; i < n; i++) v = v * v - 1;
        const f = T % 1, next = v * v - 1, a = -TAU / 4 + TAU * (f + .5), shown = f < .5 ? v : next; text(n ? `round ${n + 1}` : 'any number', cx, cy, Math.min(26, R * .24), { head: 1 });
        const bw = Math.min(170, R * 1.5), k = 1 + .08 * Math.max(0, 1 - Math.abs(f - .5) * 9); at(cx, cy - R, k, () => { round(-bw / 2, -27, bw, 54, 16); g.fillStyle = e.col.pop; g.fill(); text('the rule', 0, 2, 24, { head: 1, flat: 1, col: e.col.on }); });
        const X = cx + Math.cos(a) * R, Y = cy + Math.sin(a) * R; if (Math.abs(f - .5) > .09) chip(tidy(shown), X, Y, 21, { head: 1, line: e.col.pop });
      });
      // the shapes he found
      const grow = part(3, .2, 5), a = 1.1 + Math.max(0, t - C[3]) * .2, K = [1.03 * (Math.cos(a) / 2 - Math.cos(2 * a) / 4), 1.03 * (Math.sin(a) / 2 - Math.sin(2 * a) / 4)];
      if (t > C[3] - .4) { const back = on(5, .4, 1.5), R = Math.min(w, h) * .49, up = W ? 0 : on(4, 0, .8), side = W ? on(4, 0, .8) - on(5, 0, .8) : 0, r = R * (W ? 1 : 1 - .22 * up); A(on(3, -.2, .8) * (1 - .9 * back), () => pic(disc('julia', 210, ...K, Math.round(2 + 88 * grow ** 2.2)), mx - side * w * .2, my - (W ? 0 : (h * .5 - r) * up * (1 - on(5))), r)); }
      A(during(4, 5), () => { const cw = Math.min(290, w * (W ? .38 : .47)), X = W ? [mx + w * .24, mx + w * .24] : [mx - w * .245, mx + w * .245], Y = W ? [my - h * .18, my + h * .18] : [y1 - 44, y1 - 44]; card(['Gaston Julia', 'Grand Prize, 1918'], X[0], Y[0], cw, on(4, .4), e.col.pop); card(['Pierre Fatou', 'found much of it too'], X[1], Y[1], cw, on(4, 3.4)); });
      A(Math.min(on(5, .8), off(6)), () => { const s = Math.min(w * .3, h * .34); at(mx, my - s * .15, 1, () => { round(-s * .75, -s * .55, s * 1.5, s, s * .1); g.fillStyle = e.col.paper; g.fill(); ink(4, e.col.ink); path([[0, s * .45], [0, s * .66]]); ink(5, e.col.ink); path([[-s * .35, s * .68], [s * .35, s * .68]]); ink(5, e.col.ink); text('?', 0, 0, s * .6, { head: 1, flat: 1, col: e.col.pop }); path([[-s * .95, s * .75], [s * .95, -s * .7]], part(5, 2.3, .7)); if (part(5, 2.3, .7) > 0) ink(8, e.col.hot); }); A(on(5, 2.6), () => text('no computers yet', mx, my + s * .85, Math.min(28, w * .07), { head: 1 })); });
    },
    mandel() {
      const [x0, y0, x1, y1] = e.box, w = x1 - x0, h = y1 - y0, [mx, my] = mid(e.box), W = wide(e.box), rb = e.room, [rx, ry] = mid(rb), rs = span(rb);
      A(during(0, 1, .1), () => { year(1918, 1978, part(0, .8, 4), mx, my - 6, Math.min(150, w * .32)); path([[mx - w * .32, my + 70], [mx + w * .32, my + 70]]); ink(6, e.col.track); const f = ease(part(0, .8, 4)); if (f > 0) { path([[mx - w * .32, my + 70], [mx - w * .32 + w * .64 * f, my + 70]]); ink(6, e.col.pop); } });
      // the printer
      A(Math.min(on(1, 0, .4), off(2)), () => { const cw = Math.min(w * .92 / 62, h * .9 / 27 / 1.25), lh = cw * 1.72, L = printed(), n = part(1, .6, 5.5) * L.length, pw = cw * 64, ph = lh * (Math.min(n, L.length) + 2.5), top = my + lh * (L.length + 2.5) / 2 - ph; g.shadowColor = '#000a'; g.shadowBlur = 20; g.fillStyle = '#f3f0e6'; g.fillRect(mx - pw / 2, top, pw, ph); g.shadowBlur = 0; g.shadowColor = 'transparent'; g.fillStyle = '#dfe9df'; for (let i = 0; i < n + 1; i += 2) g.fillRect(mx - pw / 2, top + ph - (i + 1.6) * lh, pw, Math.min(lh, (i + 1.6) * lh));
        g.font = `700 ${cw / .6}px ui-monospace,Menlo,Consolas,monospace`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#23232b'; L.forEach((l, i) => { if (i < n) { const m = i + 1 > n ? Math.ceil(l.length * (n - i)) : l.length; const y = top + lh * (i + 1.5); for (let j = 0; j < m; j++) if (l[j] !== ' ') g.fillText(l[j], mx - pw / 2 + cw * (2 + j), y); } });
        A(on(1, 1), () => chip('1978', mx - pw / 2 + 40, my - lh * (L.length + 2.5) / 2 + 4, 20, { head: 1, col: e.col.pop })); });
      // Mandelbrot, and the picture in full
      A(during(2, 3, .2), () => { if (!photo('mandelbrot', rx, ry, (rb[2] - rb[0]) * .9, (rb[3] - rb[1]) * .97, 'Benoit Mandelbrot', pop(2, .4, .9), .03)) card(['Benoit Mandelbrot', 'IBM, 1980'], rx, ry, Math.min(300, (rb[2] - rb[0]) * .9), on(2, .4), e.col.pop); });
      // each point is another Julia set
      A(during(3, 4, .1), () => { const a = 2.4 + (t - C[3]) * .5, q = .9 + .1 * Math.sin(a * 1.7), K = [q * (Math.cos(a) / 2 - Math.cos(2 * a) / 4), q * (Math.sin(a) / 2 - Math.sin(2 * a) / 4)], [px, py] = kx(...K), r = rs * .46; path([[px, py], [rx, ry]]); ink(2.5, e.col.pop); pic(disc('julia', 170, ...K, 80), rx, ry, r); g.beginPath(); g.arc(rx, ry, r, 0, TAU); ink(3, e.col.pop); dot(px, py, 9, e.col.pop, e.col.back); });
      A(during(4, 5, .1), () => { const s = Math.min(34, (rb[2] - rb[0]) * .1); card(['Adrien Douady', 'and John Hubbard'], rx, ry - (rb[3] - rb[1]) * .2, Math.min(290, (rb[2] - rb[0]) * .88), on(4, .3)); A(on(4, 4.6), () => { text('the', rx, ry + s * 1.1, s * .8, { head: 1 }); text('Mandelbrot set', rx, ry + s * 2.3, s * 1.25, { head: 1, col: e.col.pop, max: rb[2] - rb[0] - 8 }); }); });
    },
    rule() {
      const [x0, y0, x1, y1] = e.box, w = x1 - x0, h = y1 - y0, [mx, my] = mid(e.box), big = Math.min(86, w * .15), up = on(1, 0, .8), fy = lerp(my, y0 + 34, up), fs = lerp(big, Math.min(40, w * .1), up);
      // the machine
      A(during(1, 2, .2), () => { const T = Math.max(0, t - C[1] - .3), W = wide(e.box), bw = Math.min(150, w * .3), Y = my + 22, X = [mx - w * .33, mx, mx + w * .33], step = T < 1.2 ? 0 : T < 2.6 ? 1 : T < 4.4 ? 2 : 3, S = ['start at 0', 'square it', 'add k']; S.forEach((v, i) => A(on(1, .3 + i * 1.3), () => { const now = step === i || (step === 3 && Math.floor((T - 4.4) / .8) % 2 + 1 === i); at(X[i], Y, now ? 1.06 : 1, () => { round(-bw / 2, -32, bw, 64, 18); g.fillStyle = now ? e.col.pop : e.col.paper; g.fill(); ink(2, e.col.pop); text(v, 0, 2, Math.min(22, bw * .17), { head: 1, flat: 1, col: now ? e.col.on : e.col.ink }); }); if (i) arrow(X[i - 1] + bw / 2 + 4, Y, X[i] - bw / 2 - 8, Y, on(1, .1 + i * 1.3, .4), 3); }));
        const a = part(1, 4.4, 1); if (a > 0) { arrow(X[2], Y + 40, X[1], Y + 42, ease(a), 3.5, e.col.hot, -.35 * -1); A(a, () => text('again, and again', (X[1] + X[2]) / 2, Y + 40 + w * .33 * .36 + 16, Math.min(20, w * .05), { col: e.col.ink })); } });
      // it explodes: bars drawn to scale
      A(during(2, 3, .1), () => { const L = [0, 1, 2, 5, 26, 677], b = y1 - 34, top = y0 + 66, unit = (b - top) / 7.5, cw = Math.min(84, w / 6.4); chip('k = 1', mx, y0 + 84, 19, { head: 1, col: e.col.hot }); path([[mx - cw * 3.1, b], [mx + cw * 3.1, b]]); ink(3, e.col.ink); L.forEach((v, i) => { const k = ease(part(2, .9 + i * .85, .5)), x = mx + (i - 2.5) * cw, H = Math.min(v * unit, b - y0 + 200) * k; if (k <= 0) return; if (v) { g.fillStyle = i > 3 ? e.col.hot : e.col.pop; round(x - cw * .32, b - H, cw * .64, H, [8, 8, 0, 0]); g.fill(); } text(String(v), x, b + 18, Math.min(20, cw * .34), { head: 1 }); }); });
      // it stays: hopping on the number line
      A(during(3, 4, .1), () => { const u = Math.min(150, w * .3), Y = my + 40, X = v => mx + (v + .5) * u; chip('k = −1', mx, y0 + 84, 19, { head: 1, col: e.col.hot }); path([[X(-1.9), Y], [X(.9), Y]]); ink(3, e.col.ink); [-1, 0].forEach(v => { path([[X(v), Y - 8], [X(v), Y + 8]]); ink(3, e.col.ink); text(tidy(v), X(v), Y + 30, 24, { head: 1 }); }); const T = Math.max(0, t - C[3] - .9) * 1.05, n = Math.floor(T), f = ease((T % 1) * 1.25), a = n % 2 ? -1 : 0, c = n % 2 ? 0 : -1, H = u * .55; g.beginPath(); g.ellipse(X(-.5), Y, u / 2, H, 0, Math.PI, TAU); ink(2, e.col.track); dot(X(lerp(a, c, f)), Y - Math.sin(f * Math.PI) * H - 4, 13, e.col.pop, e.col.back); });
      // both kinds on the map
      A(Math.min(on(4, .6), off(5)), () => { const go = (a, b, i, wait, col, name) => { const L = seq(a, b, 40).map(p => kx(...p)), p = kx(a, b), k = part(4, wait, 3); path(L, k); ink(2.5, col, 8); L.forEach((q, j) => { if (j <= k * (L.length - 1) && j) dot(...q, 4, col); }); dot(...p, 8, col, e.col.back); chip(name, clamp(p[0], x0 + 60, x1 - 60), p[1] + (b > 0 ? -28 : 28), 17, { line: col }); }; go(-.35, .55, 0, .6, e.col.pop, 'trapped'); A(on(4, 1.9), () => go(.42, -.42, 1, 2, e.col.hot, 'escapes')); });
      A(Math.min(on(0, 2.2), off(4)), () => { const s = ['z', ' → ', 'z²', ' + ', 'k'], c = [e.col.pop, e.col.ink, e.col.pop, e.col.ink, e.col.hot]; g.font = `400 ${fs}px ${HEAD}`; const L = s.map(v => g.measureText(v).width); let x = mx - L.reduce((a, b) => a + b) / 2; s.forEach((v, i) => { A(part(0, 2.2 + i * .25, .4), () => text(v, x + L[i] / 2, fy, fs, { head: 1, col: c[i] })); x += L[i]; }); });
    },
    plane() {
      const [x0, y0, x1, y1] = e.box, w = x1 - x0, h = y1 - y0, [mx, my] = mid(e.box), hide = on(4, 0, 1), U = Math.min(w / 5.6, h / 5.2), X = (a, b = 0) => [mx + a * U, my - b * U], all = off(5);
      A(all, () => {
        const v = ease(part(1, .4, 1.4)); if (v > 0) A(v * .5, () => { for (let i = -2; i <= 2; i++) for (const L of [[X(i, -2.4 * v), X(i, 2.4 * v)], [X(-2.4, i * v), X(2.4, i * v)]]) { path(L); ink(1.5, e.col.track); } });
        path([X(-2.6), X(2.6)], ease(part(0, .2, 1.4))); ink(3.5, e.col.ink); if (v > 0) { path([X(0, -2.5 * v), X(0, 2.5 * v)]); ink(3.5, e.col.ink); }
        for (let i = -2; i <= 2; i++) A(part(0, 1 + (i + 2) * .15, .3), () => { path([X(i, -.09), X(i, .09)]); ink(3, e.col.ink); if (i || v < .5) A(Math.abs(i) > 1 ? 1 - during(2, 3, .1) : 1, () => text(tidy(i), X(i)[0], my + 24, Math.min(19, U * .34), { head: 1 })); });
        A(during(0, 1, 1.6), () => dot(...X(1.6 * Math.sin((t - C[0] - 1.6) * .9), 0), 11, e.col.pop, e.col.back));
        A(during(1, 2, 1.8), () => { const a = 1.5 * on(1, 1.9, 1.3), b = 1.1 * on(1, 3.5, 1.1), s = Math.min(18, U * .32); path([X(0, 0), X(a, 0)]); ink(6, e.col.pop); if (b > 0) { path([X(a, 0), X(a, b)]); ink(6, e.col.hot); } dot(...X(a, b), 10, e.col.ink, e.col.back); A(on(1, 2.6), () => chip('across', X(.75, 0)[0], my + 52, s)); A(on(1, 4.4), () => chip('up', X(1.5, .55)[0] + 34, X(0, .55)[1], s)); });
        // multiplying by i turns
        A(during(2, 3, .1), () => { let n = 0; for (let i = 0; i < 4; i++) n += ease(part(2, 2.4 + i * 1.1, .8)); const a = n * TAU / 4, r = 1.6, L = ['1', 'i', '−1', '−i']; g.beginPath(); g.arc(mx, my, r * U, 0, -a, true); ink(3, e.col.hot); arrow(mx, my, ...X(r * Math.cos(a), r * Math.sin(a)), 1, 6); L.forEach((s, i) => A(clamp(i ? n - i + .7 : 1), () => chip(s, ...X(2.12 * Math.cos(i * TAU / 4), 2.12 * Math.sin(i * TAU / 4)), Math.min(22, U * .4), { head: 1, col: e.col.pop }))); A(on(2, 2.6), () => chip('× i', X(1.45, 1.45)[0], X(0, 1.45)[1], Math.min(22, U * .4), { head: 1, col: e.col.hot })); });
        // squaring turns and stretches
        A(during(3, 4, .1), () => { const r0 = 1.1, a0 = 25 * Math.PI / 180; let n = 0; for (let i = 0; i < 3; i++) n += ease(part(3, 1.2 + i * 1.4, 1)); const Q = m => { const p = 2 ** m; return X(r0 ** p * Math.cos(a0 * p), r0 ** p * Math.sin(a0 * p)); }, L = []; for (let i = 0; i <= 60; i++) L.push(Q(n * i / 60)); path(L); ink(3, e.col.hot); for (let i = 0; i < Math.floor(n + .001); i++) A(.35, () => arrow(mx, my, ...Q(i), 1, 4)); arrow(mx, my, ...Q(n), 1, 6); A(on(3, .8), () => chip(n < .5 ? 'z' : n < 1.5 ? 'z²' : n < 2.5 ? '(z²)²' : '((z²)²)²', mx, y0 + 26, 24, { head: 1, col: e.col.pop })); });
        A(on(4, .2), () => { const m = .986, a = TAU * .3855, u = m * Math.cos(a), q = m * Math.sin(a), L = seq(u / 2 - (u * u - q * q) / 4, q / 2 - u * q / 2, 170), Z = U * 2.1 / Math.max(...L.map(p => Math.hypot(p[0] + .25, p[1] - .25))), P = L.map(p => [mx + (p[0] + .3) * Z, my - (p[1] - .28) * Z]), k = part(4, .3, 5.5); A(.55, () => { path(P, k); ink(1.6, e.col.pop, 8); }); P.forEach((p, i) => { if (i <= k * 170) dot(...p, 3.6, i % 5 < 2 ? e.col.hot : e.col.pop); }); });
      });
    },
    sea() {
      const [x0, y0, x1, y1] = e.box, w = x1 - x0, h = y1 - y0, [mx, my] = mid(e.box), s = Math.min(150, w * .34, h * .4);
      A(1 - on(0, 5, 1), () => { const [px, py] = kx(-.748, .1), r = Math.min(w, h) * .09; ring(px, py, Math.max(r, .09 / e.home.k / e.scale * e.H / 2), part(0, 1.2, 1.1)); A(on(0, 2.3), () => note('Seahorse Valley', clamp(px - r, x0 + 90, x1 - 90), Math.max(y0 + 24, py - Math.min(150, h * .3)), px, py - r, 1)); });
      counter(Math.min(on(0, 3.6), off(3, .4)));
      const P = (n, a) => { const c = kept2(n); if (c) print(c.c, 1, 1, x0 + s / 2 + 14, y0 + s * .66 + 6, s, 'your word', a, -.04, times(c.z)); }; P('curl', Math.min(pop(0, 7.6, .8), 1 - on(1, 3, .4))); P('mini', pop(2, 2.6, .8));
      // one dot at a time
      A(during(1, 2, 3.4), () => { const T = t - C[1], px = mx + w * .3 * Math.sin(T * .55 + .4), py = my - 12 + h * .24 * Math.sin(T * .83), r = Math.min(62, h * .17), q = e.view.width / e.W, n = 9; g.save(); g.beginPath(); g.arc(px, py, r, 0, TAU); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(e.view, Math.round(px * q) - 4, Math.round(py * q) - 4, n, n, px - r, py - r, 2 * r, 2 * r); g.restore(); g.beginPath(); g.arc(px, py, r, 0, TAU); ink(4, e.col.pop, 10); g.strokeStyle = e.col.back; g.lineWidth = 2; g.strokeRect(px - r / n, py - r / n, 2 * r / n, 2 * r / n);
        const a = (e.cx + (2 * px - e.W) / e.H * e.scale - e.home.mx) * e.home.k - .55, b = (e.cy + (e.H - 2 * py) / e.H * e.scale - e.home.my) * e.home.k; let x = 0, y = 0, i = 0; for (; i < 3000 && x * x + y * y < 1e4; i++) { const u = x * x - y * y + a; y = 2 * x * y + b; x = u; } const l = clamp(px, x0 + 130, x1 - 130); chip(`k = ${a.toFixed(5).replace('-', '−')} + ${b.toFixed(5)}i`, l, py + r + 24, 15); chip(i < 3000 ? `escapes after ${i} rounds` : 'never escapes', l, py + r + 56, 15, { col: e.col.pop }); });
      A(off(3, .4), () => parts(2, 2.4));
    },
    trace() {
      const [x0, y0, x1, y1] = e.box, w = x1 - x0, h = y1 - y0, W = wide(e.box), r = Math.min(W ? w * .15 : w * .3, h * (W ? .36 : .19)), [mx, my] = mid(e.box), A1 = W ? [mx - w * .33, my] : [mx, y0 + r + 8], B1 = W ? [mx + w * .33, my] : [mx, y1 - r - 14], word = e.label || 'your shape';
      const wordAt = (p, a) => A(a, () => { e.label ? text(word, ...p, Math.min(r * 1.1, 64), { head: 1, col: e.col.pop, max: r * 2.1 }) : shape(p[0] - r, p[1] - r, 2 * r, 2 * r, e.col.pop); });
      A(during(0, 1, .2), () => { pic(setPic(), ...A1, r); A(on(0, 1.4), () => text('?', mx, my, r, { head: 1, col: e.col.hot })); wordAt(B1, on(0, 2)); });
      A(Math.min(on(1, .1), off(3)), () => { const bend = on(2, 3, 1.6), n = 9, G = (i, j) => { let a = (i / (n - 1) * 2 - 1), b = (j / (n - 1) * 2 - 1); const q = Math.hypot(a, b), tw = bend * (1.25 - q) * 1.5, s = 1 + bend * .28 * Math.sin(3 * Math.atan2(b, a)); return [A1[0] + (a * Math.cos(tw) - b * Math.sin(tw)) * s * r * .86, A1[1] + (a * Math.sin(tw) + b * Math.cos(tw)) * s * r * .86]; };
        const fine = (f) => { const L = []; for (let q = 0; q <= 40; q++) L.push(f(q / 40 * (n - 1))); return L; }; for (let i = 0; i < n; i++) { path(fine(q => G(i, q)), on(1, .1 + i * .05, .8)); ink(2, e.col.ink); path(fine(q => G(q, i)), on(1, .1 + i * .05, .8)); ink(2, e.col.ink); }
        const T = Math.max(0, t - C[1] - 1.6), f = (T * .45) % 1, D = W ? [A1[0] + r + 14, my, B1[0] - r - 18, my] : [mx, A1[1] + r + 6, mx, B1[1] - r - 12], split = on(2, 1.4, .8); arrow(...D, on(1, 1.2, .8), 4);
        A(1 - split, () => A(on(1, 1.8), () => chip('k', (D[0] + D[2]) / 2, (D[1] + D[3]) / 2, 24, { head: 1, col: e.col.hot }))); A(split, () => at((D[0] + D[2]) / 2, (D[1] + D[3]) / 2, jump(split), () => { dot(0, 0, Math.min(38, r * .42), e.col.pop, e.col.back); text('f', 0, 1, Math.min(44, r * .5), { head: 1, flat: 1, col: e.col.on }); }));
        if (T > 0 && Math.abs(f - .5) > .17 * split + .08) dot(lerp(D[0], D[2], f), lerp(D[1], D[3], f), 7, e.col.hot, e.col.back); A(on(1, 1.6) * (1 - bend), () => pic(setPic(), ...B1, r)); wordAt(B1, on(2, 4, 1.2)); });
    },
    zeros() {
      const { S } = e, i = nearZero(S), z = [S.X[i], S.Y[i]], p = e.P(...z), r = dotR(), n = facing(), [x, y] = mid(e.room), all = off(C.length - 1), w = e.room[2] - e.room[0], big = Math.min(38, w / 9, (e.room[3] - e.room[1]) / 3.5);
      edge(.13); const names = Math.min(on(0, 2.7), off(2));
      A(clamp(e.near * 3 - .5), () => around().forEach((c, j) => { const f = part(0, 2.2 + Math.min(j, 14) * .16, .7), q = e.P(S.X[c.i], S.Y[c.i]); dot(...q, r, e.col.zero, e.col.back); if (f > 0 && f < 1) A(1 - f, () => { g.beginPath(); g.arc(...q, r * (1 + 1.6 * f), 0, TAU); ink(3, e.col.zero); }); }));
      A(during(0, 1, 3), () => { ring(...p, r + 7, part(0, 3, .6), 3.5); const q = place(p, -n[0], n[1], 78, 60); note('a zero', ...q, p[0] - n[0] * (r + 7), p[1] + n[1] * (r + 7), part(0, 3.3, .9), 19); });
      sides(names); plate(Math.min(on(1, 0, .4), off(2)), Math.min(w, big * 8.4), big * 3.5, 2);
      // walk up to the dot and read f on the way
      const k = part(1, .5, 2.3), T = t - C[1], from = [z[0] - n[0] * 1.7 * S.s + n[1] * 1.1 * S.s, z[1] - n[1] * 1.7 * S.s - n[0] * 1.1 * S.s], f = 1 - (1 - k) ** 3, c = [lerp(from[0], z[0], f), lerp(from[1], z[1], f)];
      A(Math.min(on(1, .1, .4), off(2)), () => { const q = e.P(...c), done = k >= 1; path([e.P(...from), q]); g.setLineDash([5, 6]); ink(2.5, e.col.hot); g.setLineDash([]);
        if (!done) dot(...q, 9, e.col.hot, e.col.back); else { const a = T * 4; at(...p, jump((T - 2.8) / .4) * .35 + 1, () => { dot(0, 0, r, e.col.zero, e.col.back); text('0', 0, r * .08, r * 1.4, { head: 1, flat: 1, col: '#0a0f1e' }); }); g.beginPath(); g.arc(...p, r * 1.35 + 9, a, a + TAU * .8); ink(4, e.col.pop, 10); const b = a + TAU * .8, R = r * 1.35 + 9; at(p[0] + Math.cos(b) * R, p[1] + Math.sin(b) * R, 1, () => { g.beginPath(); g.moveTo(-7, -2); g.lineTo(7, -2); g.lineTo(0, 9); g.closePath(); g.fillStyle = e.col.pop; g.fill(); }, b); }
        const sum = on(1, 3.5, .5); text(done ? 'f = 0' : `f = ${size(e.fval(S, ...c).l)}`, x, y - 24 * sum, big * (done ? 1 + .15 * jump((T - 2.8) / .4) : 1), { head: 1, col: done ? e.col.pop : e.col.ink });
        A(sum, () => { text('0² + 0 = 0', x, y + 12, big * .66, { head: 1 }); const N = Math.floor(10 ** clamp((T - 3.8) * 1.6, 0, 6)); text(`round ${N.toLocaleString('en')}: still 0`, x, y + 12 + big * .85, 16, {}); }); });
      A(on(2, .5) * all * .85, () => { outline(q => e.P(q[0], q[1])); g.fillStyle = e.col.deep; g.fill('evenodd'); if (spacing() < 16) for (let j = 0; j < S.n; j += 2) dot(...e.P(S.X[j], S.Y[j]), 2.6, e.col.zero); });
      A(Math.min(on(2, .8), all), () => chip('inside: trapped', x, y, Math.min(24, w / 13), { head: 1, col: e.col.pop }));
    },
    poles() {
      const { S } = e, i = nearZero(S), z = [S.X[i + 1], S.Y[i + 1]], p = e.P(...z), r = dotR(), n = facing(), [x, y] = mid(e.room), all = off(C.length - 1), w = e.room[2] - e.room[0], big = Math.min(38, w / 9, (e.room[3] - e.room[1]) / 3.5);
      edge(.5); const names = Math.min(on(0, 2.2), off(2));
      // every zero sends its partner across the edge
      A(clamp(e.near * 3 - .5), () => around().forEach((c, j) => { const f = part(0, 1.9 + Math.min(j, 14) * .17, .7), a = e.P(S.X[c.i], S.Y[c.i]), b = e.P(S.X[c.i + 1], S.Y[c.i + 1]), h = ease(f); if (f > 0) { path([a, b], h); g.setLineDash([4, 5]); ink(2.5, e.col.pole); g.setLineDash([]); dot(lerp(a[0], b[0], h), lerp(a[1], b[1], h), r * (.6 + .4 * jump(f)), e.col.pole, e.col.back); } dot(...a, r, e.col.zero, e.col.back); }));
      A(during(0, 1, 4), () => { const o = e.P(S.X[i], S.Y[i]); ring(...p, r + 7, part(0, 4, .6), 3.5); note('a pole', ...place(p, n[0], -n[1], 78, 52), p[0] + n[0] * (r + 7), p[1] - n[1] * (r + 7), part(0, 4.2, .8), 19); note('its zero', ...place(o, -n[0], n[1], 78, 52), o[0] - n[0] * r, o[1] + n[1] * r, part(0, 4.6, .8), 15); });
      sides(names); plate(Math.min(on(1, 0, .3), off(2)), Math.min(w, big * 8.4), big * 2);
      const T = t - C[1], k = part(1, .2, 1.7), from = [z[0] + n[0] * 1.3 * S.s + n[1] * 1.2 * S.s, z[1] + n[1] * 1.3 * S.s - n[0] * 1.2 * S.s], f = 1 - (1 - k) ** 4, c = [lerp(from[0], z[0], f), lerp(from[1], z[1], f)];
      A(Math.min(on(1, 0, .3), off(2)), () => { const q = e.P(...c), done = k >= 1, u = T - 1.9; path([e.P(...from), q]); g.setLineDash([5, 6]); ink(2.5, e.col.hot); g.setLineDash([]);
        if (!done) dot(...q, 9, e.col.hot, e.col.back); else { const R = Math.hypot(e.W, e.H) * .5; for (let j = 0; j < 16; j++) { const a = j / 16 * TAU + .2, v = (u * .7 + (j * 7 % 16) / 16) % 1, l = r * 1.5 + R * v * v; if (u * .7 > (j * 7 % 16) / 16 * .5) A((1 - v) * .9, () => { path([[p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], [p[0] + Math.cos(a) * l * 1.25, p[1] + Math.sin(a) * l * 1.25]]); ink(3.5, e.col.hot, 8); }); } at(...p, 1 + .35 * jump(u / .4), () => { dot(0, 0, r, e.col.pole, e.col.back); text('∞', 0, r * .06, r * 1.5, { head: 1, flat: 1, col: e.col.on }); }); }
        if (!done) text(`f = ${size(e.fval(S, ...c).l)}`, x, y, big, { head: 1 }); else { text('1 ÷ 0', x - big * 1.4, y, big, { head: 1 }); at(x + big * 1.1, y, .6 + .5 * jump(u / .5), () => text('= ∞', 0, 0, big, { head: 1, col: e.col.hot })); } });
      A(on(2, .8) * all * .9, () => { const N = S.n / 2, k = (t - C[2]) * .7; for (let j = 0; j < N; j++) { const a = e.P(S.X[2 * j], S.Y[2 * j]), b = e.P(S.X[2 * j + 1], S.Y[2 * j + 1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = (k + j * .37) % 1, u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, l = spacing() * 1.8; A(1 - f, () => { path([[b[0] + u * l * f, b[1] + v * l * f], [b[0] + u * l * (f + .3), b[1] + v * l * (f + .3)]]); ink(2, e.col.pop); }); } });
      A(Math.min(on(2, .8), all), () => chip('outside: escapes', x, y, Math.min(24, w / 13), { head: 1, col: e.col.pop }));
    },
    field() {
      const { S } = e, i = nearZero(S), r = dotR(), n = facing(), all = off(C.length - 1), [x0, y0, x1, y1] = e.pic, { low, far } = ground(), m = [(S.X[i] + S.X[i + 1]) / 2, (S.Y[i] + S.Y[i + 1]) / 2], sm = x1 - x0 < 500 ? 17 : 21;
      // the dots sink in and rise up, and come back as charges
      A(1 - on(1, .1, .8), () => around(1).forEach(c => [1, 0].forEach(o => dot(...e.L(S.X[c.i + o], S.Y[c.i + o]), Math.max(2.2, r), o ? e.col.pole : e.col.zero, r > 5 && e.col.back))));
      const tag = (s, q, up, k) => A(k, () => { const p = e.L(...q); note(s, clamp(p[0], x0 + 70, x1 - 70), clamp(p[1] + up, y0 + 22, y1 - 22), ...p, 1, sm); }), say = (a, b) => Math.min(on(1, a, .5), 1 - on(1, b, .5));
      tag('valley', low, 92, say(.4, 2.5)); tag('high plain', far, -70, say(2.3, 4.5)); tag('cliff', m, -110, Math.min(on(1, 4.5, .5), off(2)));
      A(Math.min(on(2, .1), all), () => {
        const R = Math.max(r, 11) * 1.15, L = around(); [1, 0].forEach(o => [...L].sort((a, b) => S.Y[b.i + o] - S.Y[a.i + o]).forEach(c => { const j = L.indexOf(c), k = part(2, (o ? 1.6 : 2.9) + Math.min(j, 12) * .07, .5), q = e.L(S.X[c.i + o], S.Y[c.i + o]); if (k > 0) at(...q, jump(k), () => { dot(0, 0, R, o ? e.col.pop : '#ffffff', e.col.back); path([[-R * .45, 0], [R * .45, 0]]); ink(R * .24, o ? e.col.on : '#0a0f1e'); if (o) { path([[0, -R * .45], [0, R * .45]]); ink(R * .24, e.col.on); } }); }));
        const tell = (s, o, k, a, b, dy) => { const p = e.L(S.X[i + o], S.Y[i + o]), q = place(p, a, b, 92, dy); if (k > 0) { ring(...p, R + 6, k, 3.5); note(s, q[0], q[1], p[0] + a * (R + 6) * .7, p[1] - b * (R + 6) * .7, k, sm); } }; tell('plus outside', 1, part(2, 2.2, .8), -.75, .7, -62); tell('minus inside', 0, part(2, 3.4, .8), -.75, -.7, -62);
        // over the edge between two pairs
        const b = around(1).slice(1, 9).find(c => n[1] * (S.X[c.i] - S.X[i]) - n[0] * (S.Y[c.i] - S.Y[i]) > .3 * S.s)?.i ?? i, M = [(m[0] + (S.X[b] + S.X[b + 1]) / 2) / 2, (m[1] + (S.Y[b] + S.Y[b + 1]) / 2) / 2], go = u => [M[0] + n[0] * u * S.s, M[1] + n[1] * u * S.s], u = lerp(-1.1, 1.5, ease(part(2, 4, 1.2))), q = go(u), p = e.L(...q); A(on(2, 3.6, .4), () => { const P = []; for (let v = -1.1; v <= u + .01; v += .05) P.push(e.L(...go(v))); if (P.length > 1) { path(P); ink(5, e.col.hot, 12); } dot(...p, 11, e.col.hot, e.col.back); chip(`f = ${size(e.fval(S, ...q).l)}`, clamp(p[0] + 74, x0 + 60, x1 - 60), p[1], 17, { head: 1, line: e.col.hot }); });
      });
    },
    formula() {
      const r = e.room, w = r[2] - r[0], [x, y] = mid(r), { S } = e, n = w > 520 ? 3 : 2, s = Math.min(34, w / (n * 5.2 + 4), (r[3] - r[1]) / 4.6), lead = `${Math.exp(S.C).toFixed(1)} ·`, all = off(C.length - 1), pick = around().slice(0, n).map(c => c.i).sort((a, b) => S.X[a] - S.X[b]), rad = dotR();
      A(all * clamp((spacing() - 14) / 8), () => { [...around()].reverse().forEach(c => [0, 1].forEach(o => A(pick.includes(c.i) ? 1 : lerp(1, .35, on(1, .3)), () => dot(...e.L(S.X[c.i + o], S.Y[c.i + o]), rad, o ? e.col.pole : e.col.zero, e.col.back)))); });
      plate(Math.min(on(0, .2), all) * clamp((spacing() - 10) / 8), Math.min(w, s * (8 + n * 4.1)), s * 6.6, s * .55);
      A(Math.min(on(0, .3), all), () => {
        g.font = `400 ${s}px ${HEAD}`; const fw = s * 4.1, head = s * 5.4, total = head + n * fw + s * 1.3, X = x - total / 2; text('f(c) =', X + s * 1.5, y, s, { head: 1 }); text(lead, X + s * 4.2, y, s, { head: 1 });
        for (let j = 0; j < n; j++) { const k = on(1, .6 + j * .5, .9), z = pick[j] ?? 0, cx = X + head + fw * (j + .5); A(on(0, 1 + j * .4), () => { path([[cx - fw * .4, y], [cx + fw * .4, y]]); ink(3, e.col.ink); if (j < n) text('·', cx + fw * .5, y, s, { head: 1 }); text('c −', cx - s * .5, y - s * .85, s * .95, { head: 1 }); text('c −', cx - s * .5, y + s * .95, s * .95, { head: 1 }); [0, 1].forEach(o => { const p = e.L(S.X[z + o], S.Y[z + o]), q = [cx + s * 1.05, y + (o ? s * .95 : -s * .85)], c = o ? e.col.pole : e.col.zero; g.beginPath(); g.arc(...q, s * .3, 0, TAU); ink(2, e.col.track); if (k > 0) { const f = ease(k); A((.6 * (1 - f) + .4) * off(2), () => { path([p, q], f); ink(2.5, c); }); dot(lerp(p[0], q[0], f), lerp(p[1], q[1], f), lerp(rad, s * .3, f), c, e.col.back); } }); }); }
        A(on(0, 2.4), () => text('…', X + head + n * fw + s * .6, y, s, { head: 1 })); A(on(1, 3), () => text(`${S.n / 2} fractions in all`, x, y + s * 2.35, Math.min(18, s * .7), {}));
      });
      A(Math.min(on(2, .3), all), () => { const L = ['CAT', '🐙', 'PIZZA', '∞', e.label || '✎'], i = Math.min(4, Math.floor(Math.max(0, t - C[2] - .3) / .75)), f = clamp(((t - C[2] - .3) / .75 - i) * 4); at(x, y - s * 2.75, .7 + .3 * jump(f), () => chip(L[i], 0, 0, Math.min(26, s), { head: 1, line: e.col.pop, col: e.col.pop })); });
    },
    ask() {
      const r = e.room, [x, y] = mid(r), n = e.rounds, R = Math.min(58, span(r) * .42), show = Math.min(on(0, .6), off(C.length - 1)); A(show, () => { dot(x, y, R, e.col.paper); g.beginPath(); g.arc(x, y, R, 0, TAU); ink(6, e.col.track); ring(x, y, R, clamp(Math.log(Math.max(1, n)) / Math.log(60)), 6); text(String(n), x, y - R * .1, R * .85, { head: 1, flat: 1, col: e.col.pop }); text(n === 1 ? 'round' : 'rounds', x, y + R * .5, R * .28, { flat: 1 }); });
      const D = Math.max(R * 2.2, R + 62); if (r[2] - r[0] > D * 2 + 100) A(show, () => { text('square', x - D, y - 14, 20, { head: 1 }); text('then add', x - D, y + 14, 20, { head: 1 }); text('did it', x + D, y - 14, 20, { head: 1 }); text('escape?', x + D, y + 14, 20, { head: 1, col: e.col.hot }); });
    },
    bump() {
      const r = e.room, [x, y] = mid(r), R = span(r) * .46, L = laps(), Q = L.map(p => e.P(p[0], p[1])), one = L.one, all = off(C.length - 1), full = 2.05;
      A(during(0, 1, 1.4), () => { const B = Q.slice(0, one + 1); path(B, part(0, 1.4, 1.6), 1); ink(4, e.col.pop, 12); });
      A(during(1, 2, .2), () => { const n = Math.ceil(L.length / one) - 1; for (let j = 0; j < n; j++) A(on(1, .5 + j * .7, .4), () => { const B = Q.slice(j * one, (j + 1) * one + 1), c = B.reduce((a, p) => [a[0] + p[0] / B.length, a[1] + p[1] / B.length], [0, 0]); path(B, part(1, .5 + j * .7, .8)); ink(3.5, j % 2 ? e.col.hot : e.col.pop, 8); at(c[0], c[1], jump(part(1, .7 + j * .7, .5)), () => { dot(0, 0, 17, e.col.pop); text(String(j + 1), 0, 1, 19, { head: 1, flat: 1, col: e.col.on }); }); }); });
      A(Math.min(on(1, 0, .6), 1 - on(2, 8.3, .5)), () => { pic(setPic(), x, y, R); g.beginPath(); g.arc(x, y, R, 0, TAU); ink(3, e.col.track); });
      A(Math.min(on(2, .2, .5), 1 - on(2, 8.3, .5)), () => { const n = Math.ceil(L.length / one) - 1, k = part(2, .6, 7.2), i = Math.min(L.length - 1, Math.floor(k * n * one)); path(Q.slice(0, i + 1)); ink(4, e.col.pop, 10); dot(...Q[i], 10, e.col.hot, e.col.back); const f = j => { const F = L[j]; return [x + (F[2] + .55) / 1.45 * R, y - F[3] / 1.45 * R]; }, m = i % one, T = []; for (let j = i - m; j <= i; j++) T.push(f(j)); g.save(); g.beginPath(); g.arc(x, y, R * 1.6, 0, TAU); g.clip(); if (T.length > 1) { path(T); ink(4, e.col.hot, 10); } dot(...f(i), 9, e.col.hot, e.col.back); g.restore(); chip(`lap ${Math.min(n, Math.floor(i / one) + 1)}`, x, y + R * 1.02, 17, { head: 1, col: e.col.hot }); });
      A(Math.min(on(2, 8.6), all), () => { const c = kept2('mini'); if (c) print(c.c, 1, 1, x, y, R * 1.5, 'your word', pop(2, 8.6, .8), .03, times(c.z)); else pic(setPic(), x, y, R); });
    },
    move() {
      const [mx, my] = mid(e.box), T = Math.max(0, t - C[1] - .3), touch = matchMedia('(pointer:coarse)').matches; A(during(1, 2, .2), () => { const k = T % 6, f = .5 - .5 * Math.cos(Math.min(1, k / 3) * TAU), d = 26 + 60 * f; if (k < 3) { if (touch) { for (const s of [-1, 1]) { dot(mx + s * d * .8, my - s * d * .6, 22, '#fff8', '#fff'); } } else { round(mx - 24, my - 38, 48, 76, 24); g.fillStyle = e.col.paper; g.fill(); ink(3, '#fff'); path([[mx, my - 24 + f * 14], [mx, my - 12 + f * 14]]); ink(6, e.col.pop); } chip(touch ? 'pinch to zoom' : 'scroll to zoom', mx, my + 92, 17); } else { const x = mx + 70 * Math.sin((k - 3) / 3 * TAU); touch ? dot(x, my, 22, '#fff8', '#fff') : at(x, my, 1.5, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 20); g.lineTo(5, 15); g.lineTo(9, 23); g.lineTo(12, 21); g.lineTo(9, 14); g.lineTo(15, 14); g.closePath(); g.fillStyle = '#fff'; g.fill(); ink(1, '#000'); }); chip('drag to move', mx, my + 92, 17); } });
    },
    morph() { const [x0, y0, x1] = e.box, x = (x0 + x1) / 2, k = e.morph; A(off(C.length - 1), () => { const y = e.box[3] - 34, w = Math.min(240, (x1 - x0) * .5); A(1 - ease(k * 3), () => chip('k = c', x, y, 22, { head: 1, col: e.col.hot })); A(ease(k * 3 - 1), () => chip('k = f(c)', x, y, 22, { head: 1, col: e.col.pop })); }); },
    bye() {
      const [x0, , x1, y1] = e.box, L = [[1918, 'imagined'], [1978, 'printed'], [1980, 'explored'], [new Date().getFullYear(), 'yours']], w = Math.min(560, (x1 - x0) * .84), x = (x0 + x1) / 2 - w / 2, y = y1 - 46, a = L[0][0], s = Math.min(18, w / 19), X = [0, .4, .66, 1];
      A(Math.min(on(1, .1), off(C.length - 1)), () => { path([[x, y], [x + w, y]], ease(part(1, .2, 3.6))); ink(5, e.col.pop); L.forEach((l, i) => A(on(1, .2 + X[i] * 2.6, .5), () => { dot(x + w * X[i], y, 8, i === 3 ? e.col.hot : e.col.pop, e.col.back); text(String(l[0]), x + w * X[i], y - 22, s, { head: 1 }); text(l[1], x + w * X[i], y + 24, s * .86, {}); })); });
    },
  };

  // ---------- helpers for the word's own scenes ----------
  let paper = null; function printed() {              // the set as a line printer of 1978 would have shown it
    if (paper) return paper; paper = []; for (let j = 0; j < 25; j++) { let l = ''; for (let i = 0; i < 60; i++) { const a = -2.1 + i * 2.75 / 59, b = (12 - j) * .1; let x = 0, y = 0, n = 0; for (; n < 60 && x * x + y * y < 4; n++) { const u = x * x - y * y + a; y = 2 * x * y + b; x = u; } l += n === 60 ? '*' : ' '; } if (l.trim()) paper.push(l); } return paper;
  }
  // the dots up close: how far apart they are on screen, how big to draw them, which way is out, and the pairs in view, nearest first
  const spacing = () => e.S.s / e.scale * e.H / 2, dotR = () => Math.min(22, spacing() * .22);
  const facing = () => { const { S } = e, i = nearZero(S), a = S.X[i + 1] - S.X[i], b = S.Y[i + 1] - S.Y[i], d = Math.hypot(a, b); return [a / d, b / d]; };
  let pairsOf = null, pairs; function around(every) {
    const { S } = e; if (pairsOf !== S) { pairsOf = S; const i = nearZero(S); pairs = []; for (let j = 0; j < S.n; j += 2) pairs.push({ i: j, d: Math.hypot(S.X[j] - S.X[i], S.Y[j] - S.Y[i]) }); pairs.sort((a, b) => a.d - b.d); }
    return every ? pairs : pairs.filter(c => { const p = e.P(S.X[c.i], S.Y[c.i]); return p[0] > -40 && p[0] < e.W + 40 && p[1] > -40 && p[1] < e.H + 40; });
  }
  const place = (p, a, b, dx, dy) => [clamp(p[0] + (Math.abs(a) > .5 ? Math.sign(a) * dx : dx), e.pic[0] + 48, e.pic[2] - 48), clamp(p[1] + (b < -.3 ? -dy : b > .3 ? dy : 0), e.pic[1] + 20, e.H)];
  const size = l => { const v = Math.exp(l), k = Math.floor(Math.log10(v)); return v < 1e-6 ? '0.000001' : v < .1 ? v.toFixed(Math.min(6, 1 - k)) : v < 10 ? v.toFixed(2) : v < 1e9 ? Math.round(+v.toPrecision(3)).toLocaleString('en') : '1,000,000,000'; };
  // a dark plate in the free area, so words and numbers stay readable over the dots
  function plate(k, w, h, dy = 0) { A(k * .86, () => { const [x, y] = mid(e.room); round(x - w / 2, y - h / 2 + dy, w, h, 18); g.fillStyle = e.col.paper; g.fill(); }); }
  // the edge as one smooth line, with the inside of the letter shaded
  function edge(shade) {
    A(clamp(e.near * 2.5 - .5), () => { const { S } = e, L = S.trace; g.beginPath(); for (let i = 0, was = 2, far = null; i < L.length; i += 3) { const q = e.P(L[i], L[i + 1]); if (L[i + 2] < was) { if (far) g.closePath(); g.moveTo(...q); far = 1; } else g.lineTo(...q); was = L[i + 2]; } g.closePath(); A(shade, () => { g.fillStyle = shade > .3 ? e.col.deep : e.col.pop; g.fill('evenodd'); }); ink(5, e.col.pop, 14); });
  }
  function sides(k) { A(k * clamp(e.near * 4 - 3), () => { const [x0, y0, , y1] = e.pic, n = facing(), what = /[\p{L}\p{N}]/u.test(e.label || '') ? 'letter' : 'shape', up = n[1] >= 0, b = Math.min(y1, e.room[1]) - 20; chip(`outside the ${what}`, x0, up ? y0 + 18 : b, 14, { align: 'left' }); chip(`inside the ${what}`, x0, up ? b : y0 + 18, 14, { align: 'left' }); }); }
  // a spot in the middle of the stroke, and one out in the open
  let groundOf = null, groundL; function ground() {
    if (groundOf === e.S) return groundL; groundOf = e.S; const { S } = e, i = nearZero(S), [a, b] = facing(), m = [(e.S.box[0] + e.S.box[2]) / 2, S.Y[i]]; let low = [S.X[i], S.Y[i]], best = -1e9;
    for (const { i: j, d } of around(1)) { if (d > 14 * S.s) break; const u = S.X[j] - S.X[j + 1], v = S.Y[j] - S.Y[j + 1], l = Math.hypot(u, v); for (let k = .5; k < 5; k += .5) { const x = S.X[j] + u / l * k * S.s, y = S.Y[j] + v / l * k * S.s; if (e.fval(S, x, y).l > -1.4) break;
      let c = 1e9; for (const p of S.outline) c = Math.min(c, Math.hypot(p[0] - x, p[1] - y)); for (let q = 1; q < 9; q++) if (e.fval(S, x, y - q * .5 * S.s).l > 0) { c -= (9 - q) * .1 * S.s; break; } c -= Math.abs(x - m[0]) * .08 + Math.abs(y - m[1]) * .12; if (c > best) { best = c; low = [x, y]; } } }
    return groundL = { low, far: [S.X[i + 1] + a * 1.9 * S.s, S.Y[i + 1] + b * 1.9 * S.s] };
  }
  function outline(f) { const { S } = e; let l = null; g.beginPath(); for (const p of S.outline) { const q = f(p); if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > S.s * 3) g.moveTo(...q); else g.lineTo(...q); l = p; } }
  function shape(x, y, w, h, col) { const [a, b, c, d] = e.S.box, s = Math.min(w / (c - a), h / (d - b)); outline(p => [x + w / 2 + (p[0] - (a + c) / 2) * s, y + h / 2 - (p[1] - (b + d) / 2) * s]); g.fillStyle = col; g.fill('evenodd'); }
  // walk round the bumps: the points where f(c) runs in a circle just outside the set, a few laps, one for each zero
  let lapOf = null, lapL; function laps() {
    if (lapOf === e.S) return lapL; lapOf = e.S; const { S } = e, i = nearZero(S), T = [0, 0], F0 = (x, y) => e.fval(S, x, y), step = (x, y, a, b) => { for (let n = 0; n < 12; n++) { const F = F0(x, y), er = a - F.re, ei = b - F.im, gr = F.re * F.pr[1] - F.im * F.pi[1], gi = F.re * F.pi[1] + F.im * F.pr[1], q = gr * gr + gi * gi || 1e-12; let dx = (er * gr + ei * gi) / q, dy = (ei * gr - er * gi) / q; const m = Math.hypot(dx, dy), k = m > S.s * .1 ? S.s * .1 / m : 1; x += dx * k; y += dy * k; if (m < 1e-9) break; } return [x, y]; };
    // start on the cusp side, which faces the open air, and go round in both directions
    const one = 90, ring2 = u => [-.55 + 1.62 * Math.cos(u), 1.35 * Math.sin(u)]; let p = [S.X[i], S.Y[i]]; const [a0, b0] = ring2(0); for (let n = 1; n <= 40; n++) p = step(...p, a0 * n / 40, b0 * n / 40); const walk = d => { const L = []; let q = p; for (let n = 0; n <= 2.5 * one; n++) { const [a, b] = ring2(d * TAU * n / one); q = step(...q, a, b); L.push([...q, a, b]); } return L; };
    const f = walk(1), b = walk(-1), x = L => L[one][0]; const L = [...b.slice(1, 2 * one + 1).reverse(), ...f.slice(0, one + 1)]; if (L[0][0] > L.at(-1)[0]) L.reverse(); L.one = one; return lapL = L;
  }

  let cv = null;
  return {
    clear() { if (g && cv.width) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); } small = {}; },
    draw(env, still) {
      e = env; C = e.C; t = e.t; cv ??= document.getElementById('film'); g ??= cv.getContext('2d'); const d = Math.min(2, devicePixelRatio || 1), w = Math.round(e.W * d), h = Math.round(e.H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, e.W, e.H); g.globalAlpha = 1;
      if (still) { let i = 0; while (i + 1 < C.length && t >= C[i + 1]) i++; t = i + 1 < C.length ? C[i + 1] - .55 : t; }        // reduced motion: one finished picture for each caption
      SHOW[e.id]?.();
    },
  };
})();
