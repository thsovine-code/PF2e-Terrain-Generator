// ===== Light at dusk and night: fires, windows, lanterns and torches, stopped by walls =====
// One light map for the whole map (LSG samples a square), like the shadow map: worked out once, kept until something that
// shines or stands in the way changes, and laid over the finished picture as a single multiply. Where no light falls the
// picture is night-blue; in full light it keeps its day colours, a little warmer. By day only lava uses it.
// Nothing here is stored in the map. Fires, forges and stone lanterns are props; the rest follows from what is on the map
// (lightList), so moving a house or a bridge moves its lights: lamps on tables and behind the windows of houses that have
// someone at home, a lantern by the doors of an inn, a shop or a guardhouse, torches at gates and at the ends of bridges.
// Each light is {x, y in squares, r reach, k strength, c colour, h under a roof, w what is drawn: 'f' fire and 'c' candle
// (props), 't' torch, 'l' lantern, 'w' window, 'd' dormer}.
const LSG = 4,
  LCOL = {fire: [1, 0.6, 0.25], lamp: [1, 0.7, 0.34]},
  // how likely each kind of building is to have someone at home, and those with a lantern by the front door
  LHOME = {
    tavern: 1,
    guard: 0.95,
    manor: 0.9,
    town: 0.85,
    cottage: 0.8,
    house: 0.8,
    farm: 0.75,
    chapel: 0.7,
    smithy: 0.65,
    shop: 0.6,
    store: 0.12,
    barn: 0.08,
    ruin: 0
  },
  LDOOR = {tavern: 1, guard: 1, manor: 1, shop: 0.8, smithy: 0.7, chapel: 0.8, town: 0.4, house: 0.25, store: 0.3};
const bLit = b => !b.ruin && hash(b.sd, b.x0 * 3 + b.y0, 4951) < (LHOME[b.k] ?? 0.7);
function lightList() {
  const L = [],
    {e, t, f, hw, vw} = S,
    add = (x, y, r, k, c, w, o) => {
      if (w !== 't' || !L.some(l => l.w === 't' && Math.abs(l.x - x) + Math.abs(l.y - y) < 1.3))
        L.push({x, y, r, k, c, w, h: !!(o && o.b && bRoofed(o.b)) || TR.some(q => inPg(q.P, x, y)), ...o});
    },
    TR = towerRoofs(),
    inB = new Uint8Array(W * H),
    wo = new Uint8Array(W * H);
  for (const b of BL)
    for (let y = Math.max(0, b.y0); y <= Math.min(H - 1, b.y1); y++)
      inB.fill(1, y * W + Math.max(0, b.x0), y * W + Math.min(W - 1, b.x1) + 1);
  for (const p of GEN.wo || [])
    if (p.k === 'w' || p.k === 't') for (const i of p.c) if (i < W * H && f[i] === F_STONE) wo[i] = 1;
  for (const p of PR) {
    const s = p.s || 1,
      h = hash(p.sd | 0, 7, 4952);
    if (p.t === 'F') add(p.x, p.y, 4 + 3.6 * s, 1.15, LCOL.fire, 'f', {s});
    else if (p.t === 'N') add(p.x, p.y, 3.6, 0.8, LCOL.lamp, 'f', {s: s * 0.5});
    else if (p.t === 'Fh') add(p.x, p.y, 5.4, 1.05, LCOL.fire, 'f', {s: 0.7, b: p.bid});
    else if (p.t === 'Fg') add(p.x, p.y, 5.2, 1.05, LCOL.fire, 'f', {s: 0.8, b: p.bid});
    else if (p.t === 'Fa' || ((p.t === 'Ft' || p.t === 'Fd' || p.t === 'Fk') && h < 0.6)) {
      const b = p.bid && bById(p.bid);
      if (!b || bLit(b)) add(p.x, p.y, p.t === 'Fa' ? 3.8 : 3.2, 0.62, LCOL.lamp, 'c', {b: p.bid});
    }
  }
  // the windows (with the roof on, those of its dormers) and the front door of each house with someone at home
  for (const b of BL) {
    if (!bLit(b)) continue;
    if (roofOn(b))
      for (const it of roofPlan(b))
        for (const q of it.dm) add(q.x + q.dx * 0.3, q.y + q.dy * 0.3, 0.01, 0, LCOL.lamp, 'd', {dx: q.dx, dy: q.dy});
    const w = b.x1 - b.x0 + 1,
      M = (x, y) =>
        x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && (!b.mk || b.mk[(y - b.y0) * w + x - b.x0] === '1');
    let dn = 0;
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++)
        if (M(x, y))
          for (let s = 0; s < 4; s++) {
            const dx = BDX[s],
              dy = BDY[s];
            if (M(x + dx, y + dy)) continue;
            const v = eGet(eRef(x, y, s)),
              X = x + 0.5 + dx * 0.5,
              Y = y + 0.5 + dy * 0.5;
            if (v & W_WINDOW && hash(x * 4 + s, y, 4953) < 0.82)
              add(X - dx * 0.5, Y - dy * 0.5, 4, 0.85, LCOL.lamp, 'w', {b: b.id, gx: X, gy: Y, dx, dy});
            // a lantern on a bracket beside the door, on the side where there is wall
            if (v & W_DOOR && !dn && (b.dr == null || b.dr === s) && hash(b.sd, 5, 4954) < (LDOOR[b.k] || 0)) {
              dn = 1;
              const tx = Math.abs(dy),
                ty = Math.abs(dx),
                o = eGet(eRef(x + tx, y + ty, s)) & W_DOOR || !M(x + tx, y + ty) ? -1 : 1;
              add(X + dx * 0.3 + tx * o * 0.68, Y + dy * 0.3 + ty * o * 0.68, 4.2, 0.9, LCOL.lamp, 'l', {dx, dy});
            }
          }
  }
  // doors in walls that stand on their own (a castle's rooms, a stockade's gate): a torch at each outer jamb, on the side in the open
  const door = (h, x, y) =>
      x >= 0 &&
      y >= 0 &&
      (h ? x < W && y <= H && hw[y * W + x] & W_DOOR : x <= W && y < H && vw[y * (W + 1) + x] & W_DOOR),
    dr = (h, x, y) => {
      const A = h ? (y > 0 ? (y - 1) * W + x : -1) : x > 0 ? y * W + x - 1 : -1,
        B = h ? (y < H ? y * W + x : -1) : x < W ? y * W + x : -1;
      if ((A >= 0 && inB[A]) || (B >= 0 && inB[B]) || A < 0 || B < 0 || (wo[A] && wo[B])) return;
      const sd = f[A] && !f[B] ? 1 : f[B] && !f[A] ? -1 : hash(x, y, 4955) < 0.5 ? 1 : -1;
      for (const j of [-1, 1]) {
        if (h ? door(1, x + j, y) : door(0, x, y + j)) continue;
        const u = 0.5 + j * 0.66;
        h ? add(x + u, y + sd * 0.24, 4.4, 0.95, LCOL.fire, 't') : add(x + sd * 0.24, y + u, 4.4, 0.95, LCOL.fire, 't');
      }
    };
  for (let y = 0; y <= H; y++)
    for (let x = 0; x <= W; x++) {
      if (door(1, x, y)) dr(1, x, y);
      if (door(0, x, y)) dr(0, x, y);
    }
  // a way through a castle wall, open at both ends: torches on both sides of each mouth. A gap where the wall has fallen has none.
  const brk = [];
  for (const p of GEN.wo || [])
    p.F.forEach((q, k) => {
      if (q === 3) {
        const a = p.P[k],
          b = p.P[(k + 1) % p.P.length];
        brk.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
    });
  for (const ax of [0, 1]) {
    const at = (a, b) => (ax ? a * W + b : b * W + a),
      A = ax ? H : W,
      B = ax ? W : H,
      run = (a, b) => {
        // the passage squares along a from (a,b), 0 if that is not the first square of one
        if (a < 1 || a >= A || b < 0 || b >= B || !wo[at(a - 1, b)] || wo[at(a, b)]) return 0;
        let n = 0;
        while (n < 4 && a + n < A && !wo[at(a + n, b)] && e[at(a - 1, b)] - e[at(a + n, b)] >= CLF) n++;
        return n && n < 4 && a + n < A && wo[at(a + n, b)] ? n : 0;
      };
    for (let b = 0; b < B; b++)
      for (let a = 1; a < A - 1; a++) {
        const n = run(a, b);
        if (n < 2 || run(a, b - 1)) continue;
        let b1 = b;
        while (run(a, b1 + 1)) b1++;
        let ok = b > 0 && b1 < B - 1 && b1 - b < 7;
        for (let k = 0; k < n && ok; k++) if (wo[at(a + k, b - 1)] || wo[at(a + k, b1 + 1)]) ok = false;
        if (ok && brk.some(q => Math.hypot((ax ? q[1] : q[0]) - a - n / 2, (ax ? q[0] : q[1]) - (b + b1 + 1) / 2) < 3))
          ok = false;
        if (ok)
          for (const Y of [b + 0.08, b1 + 0.92])
            for (const X of [a + 0.1, a + n - 0.1])
              ax ? add(Y, X, 4.8, 1, LCOL.fire, 't') : add(X, Y, 4.8, 1, LCOL.fire, 't');
      }
  }
  // bridges and piers: along each open edge of a deck, a torch at both ends and every eight squares or so between
  for (const [ax, s] of [
    [0, -1],
    [0, 1],
    [1, -1],
    [1, 1]
  ]) {
    const A = ax ? H : W,
      B = ax ? W : H,
      at = (a, b) => (ax ? a * W + b : b * W + a),
      open = (a, b) => {
        if (a < 0 || a >= A || b < 0 || b >= B || b + s < 0 || b + s >= B) return false;
        const i = at(a, b),
          j = at(a, b + s);
        if (
          !f[i] ||
          t[i] >= WATER ||
          inB[i] ||
          wo[i] ||
          f[j] ||
          !(t[j] === WATER || t[j] === CHASM || e[i] - e[j] >= CLF)
        )
          return false;
        // a quay is ground with paving, not a bridge: a deck has water (or a drop) on its other side too, within four squares
        for (let k = 1; k <= 4; k++) {
          const c = b - s * k;
          if (c < 0 || c >= B) return false;
          const q = at(a, c);
          if (f[q] && t[q] < WATER) continue;
          return t[q] === WATER || t[q] === CHASM || e[i] - e[q] >= CLF;
        }
        return false;
      };
    for (let b = 0; b < B; b++)
      for (let a = 0; a < A; a++) {
        if (!open(a, b)) continue;
        let n = 1;
        while (open(a + n, b)) n++;
        if (n > 2) {
          const m = Math.max(1, Math.round(n / 9));
          for (let k = 0; k <= m; k++) {
            const X = a + (k === 0 ? 0.1 : k === m ? n - 0.1 : (n * k) / m),
              Y = b + 0.5 + s * 0.42;
            ax ? add(Y, X, 4.4, 0.9, LCOL.fire, 't') : add(X, Y, 4.4, 0.9, LCOL.fire, 't');
          }
        }
        a += n;
      }
  }
  return L;
}
// How far light from (x,y) gets in LNA directions before a wall, rising ground or rock stops it. Doors stand open, a window
// lets through what its opening lets through, fences and fallen walls stop next to nothing.
const LNA = 180,
  LCS = Array.from({length: LNA}, (_, k) => [
    Math.cos(((k + 0.5) / LNA) * 2 * Math.PI),
    Math.sin(((k + 0.5) / LNA) * 2 * Math.PI)
  ]);
function lightReach(l, D_) {
  const {e, t, hw, vw} = S,
    x0 = Math.floor(l.x),
    y0 = Math.floor(l.y);
  if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return D_.fill(0);
  const e0 = e[y0 * W + x0] + CLF,
    ok = (v, u) =>
      !v ||
      !!(v & W_FENCE) ||
      (v & W_DOOR
        ? u > 0.07 && u < 0.93
        : v & W_BROKEN
          ? u > 0.12 && u < 0.88
          : v & W_WINDOW
            ? u > WIN0 && u < WIN1
            : false);
  for (let k = 0; k < LNA; k++) {
    const [dx, dy] = LCS[k],
      sx = dx > 0 ? 1 : -1,
      sy = dy > 0 ? 1 : -1,
      ix = 1 / Math.abs(dx),
      iy = 1 / Math.abs(dy);
    let x = x0,
      y = y0,
      tx = (dx > 0 ? x + 1 - l.x : l.x - x) * ix,
      ty = (dy > 0 ? y + 1 - l.y : l.y - y) * iy,
      d = l.r;
    for (;;) {
      if (tx < ty) {
        if (tx >= l.r) break;
        const v = vw[y * (W + 1) + (sx > 0 ? x + 1 : x)],
          u = l.y + dy * tx - y;
        x += sx;
        if (x < 0 || x >= W || !ok(v, u) || t[y * W + x] === ROCK || e[y * W + x] >= e0) {
          d = tx;
          break;
        }
        tx += ix;
      } else {
        if (ty >= l.r) break;
        const v = hw[(sy > 0 ? y + 1 : y) * W + x],
          u = l.x + dx * ty - x;
        y += sy;
        if (y < 0 || y >= H || !ok(v, u) || t[y * W + x] === ROCK || e[y * W + x] >= e0) {
          d = ty;
          break;
        }
        ty += iy;
      }
    }
    D_[k] = d;
  }
}
function lightKey() {
  let h = roofHash();
  const m = v => {
    h = Math.imul(h ^ v, 16777619);
  };
  m(W);
  m(H);
  for (const p of PR)
    if (p.t[0] === 'F' || p.t === 'N') {
      m((p.x * 97) | 0);
      m((p.y * 89) | 0);
      m(p.t.charCodeAt(1) | 0);
      m((p.s * 50) | 0);
      m(p.sd | 0);
    }
  for (const b of BL) {
    m(b.x0);
    m(b.y0);
    m(b.x1);
    m(b.y1);
    m(b.sd);
    m(b.k.charCodeAt(0) * 7 + b.k.length + (b.ruin ? 99 : 0));
  }
  for (let i = 0; i < S.e.length; i++) h = (h * 31 + S.e[i] * 3 + S.t[i] * 7 + S.f[i] * 53 + 9) | 0;
  for (let i = 0; i < S.hw.length; i++) if (S.hw[i]) h = (h * 31 + i + S.hw[i]) | 0;
  for (let i = 0; i < S.vw.length; i++) if (S.vw[i]) h = (h * 37 + i + S.vw[i]) | 0;
  return h;
}
// The light falling on each sample (red, green, blue in one array), and the list of lights. Must see the real squares (not
// the plain ground woSwap puts under castle walls), so draw() calls it first.
function lightMap(lava) {
  const F = lightMap,
    key = lightKey() + '|' + W + 'x' + H + lava;
  if (F.k === key || paced(F, 120)) return F.v;
  const G = LSG,
    GW = W * G,
    GH = H * G,
    N = GW * GH,
    V = new Float32Array(N * 3),
    L = lava === 'd' ? [] : lightList(),
    D_ = new Float32Array(LNA + 1),
    A = LNA / (2 * Math.PI);
  for (const l of L) {
    lightReach(l, D_);
    D_[LNA] = D_[0];
    const R = l.r,
      x0 = Math.max(0, Math.floor((l.x - R) * G)),
      x1 = Math.min(GW - 1, Math.ceil((l.x + R) * G)),
      y0 = Math.max(0, Math.floor((l.y - R) * G)),
      y1 = Math.min(GH - 1, Math.ceil((l.y + R) * G)),
      [cr, cg, cb] = l.c;
    for (let gy = y0; gy <= y1; gy++)
      for (let gx = x0; gx <= x1; gx++) {
        const dx = (gx + 0.5) / G - l.x,
          dy = (gy + 0.5) / G - l.y,
          d2 = dx * dx + dy * dy;
        if (d2 >= R * R) continue;
        const d = Math.sqrt(d2);
        let a = Math.atan2(dy, dx) * A - 0.5;
        if (a < 0) a += LNA;
        const k = a | 0,
          w = a - k,
          q0 = cl((D_[k] + 0.16 - d) * 4 + 0.5, 0, 1),
          q1 = cl((D_[k + 1 > LNA - 1 ? 0 : k + 1] + 0.16 - d) * 4 + 0.5, 0, 1),
          vis = q0 + (q1 - q0) * w;
        if (vis <= 0) continue;
        const u = d / R,
          q = 1 - u * u,
          i = l.k * vis * q * q * (0.4 + 0.6 / (1 + 9 * u * u)),
          o = (gy * GW + gx) * 3;
        V[o] += i * cr;
        V[o + 1] += i * cg;
        V[o + 2] += i * cb;
      }
  }
  // lamplight fills the rooms of a house with someone at home; a roof keeps all of it in
  if (L.length || BL.length)
    for (const b of BL) {
      const rf = roofOn(b),
        lt = bLit(b) && lava !== 'd';
      if (!rf && !lt) continue;
      if (rf) {
        for (const [a0, b0, a1, b1] of bRects(b))
          for (let j = Math.max(0, b0 * G - 1); j < Math.min(GH, (b1 + 1) * G + 1); j++)
            V.fill(0, (j * GW + Math.max(0, a0 * G - 1)) * 3, (j * GW + Math.min(GW, (a1 + 1) * G + 1)) * 3);
        continue;
      }
      bEach(b, (x, y, i, k) => {
        if (x < 0 || y < 0 || x >= W || y >= H || (b.mk && b.mk[k] !== '1')) return;
        for (let j = y * G; j < (y + 1) * G; j++)
          for (let o = (j * GW + x * G) * 3, m = o + 3 * G; o < m; o += 3) {
            V[o] += 0.3;
            V[o + 1] += 0.2;
            V[o + 2] += 0.09;
          }
      });
    }
  for (const q of towerRoofs())
    for (let j = Math.max(0, Math.floor((q.y - q.R - 1) * G)); j < Math.min(GH, (q.y + q.R + 1) * G); j++)
      for (let i = Math.max(0, Math.floor((q.x - q.R - 1) * G)); i < Math.min(GW, (q.x + q.R + 1) * G); i++)
        if (inPg(q.P, (i + 0.5) / G, (j + 0.5) / G)) {
          const o = (j * GW + i) * 3;
          V[o] = V[o + 1] = V[o + 2] = 0;
        }
  // lava shines by itself and lights the walls above it
  if (lava) {
    const E = new Float32Array(N),
      r = G + 2;
    let any = false;
    for (let i = 0; i < W * H; i++)
      if (S.t[i] === CHASM && !S.f[i]) {
        any = true;
        const x = (i % W) * G,
          y = ((i / W) | 0) * G;
        for (let j = 0; j < G; j++) E.fill(1, (y + j) * GW + x, (y + j) * GW + x + G);
      }
    if (any) {
      const B = E.slice(),
        T = new Float32Array(N),
        q = 1 / (2 * r + 1);
      for (let it = 0; it < 2; it++) {
        for (let y = 0; y < GH; y++) {
          let a = 0;
          const o = y * GW;
          for (let x = -r; x <= r; x++) a += B[o + cl(x, 0, GW - 1)];
          for (let x = 0; x < GW; x++) {
            T[o + x] = a * q;
            a += B[o + Math.min(GW - 1, x + r + 1)] - B[o + Math.max(0, x - r)];
          }
        }
        for (let x = 0; x < GW; x++) {
          let a = 0;
          for (let y = -r; y <= r; y++) a += T[cl(y, 0, GH - 1) * GW + x];
          for (let y = 0; y < GH; y++) {
            B[y * GW + x] = a * q;
            a += T[Math.min(GH - 1, y + r + 1) * GW + x] - T[Math.max(0, y - r) * GW + x];
          }
        }
      }
      F.lava = B;
      F.pit = E;
      for (let k = 0; k < N; k++)
        if (B[k] > 0.003) {
          const v = Math.min(1, B[k] * 1.5);
          V[k * 3] += v;
          V[k * 3 + 1] += v * (E[k] ? 0.95 : 0.42);
          V[k * 3 + 2] += v * (E[k] ? 0.85 : 0.14);
        }
    } else F.lava = null;
  } else F.lava = null;
  F.L = L;
  F.v = V;
  F.k = key;
  F.ver = (F.ver || 0) + 1;
  built(F);
  return V;
}
// The multiply picture for the time of day: night-blue (or dusk's afterglow) plus the light, eased toward full day colour.
// Where a flame lights the ground it takes the place of the blue, so firelight stays amber;
// water by night is darker and greyer than its day blue would give.
const LAMB = {n: [0.43, 0.48, 0.6], k: [0.93, 0.755, 0.64]};
function lightImg(tod) {
  const F = lightImg,
    V = lightMap.v,
    key = lightMap.ver + tod;
  if (F.k === key && F.c) return F.c;
  const w = W * LSG,
    h = H * LSG,
    A = LAMB[tod],
    c = F.c || (F.c = document.createElement('canvas'));
  c.width = w;
  c.height = h;
  const x = c.getContext('2d'),
    im = x.createImageData(w, h),
    d = im.data,
    ez = v => (v < 0.6 ? v : 0.6 + 0.4 * (1 - Math.exp(-(v - 0.6) / 0.4))),
    g = tod === 'n' ? 1 : 0.55;
  for (let k = 0, o = 0, q = 0; k < w * h; k++, o += 4, q += 3) {
    const a = 1 - 0.62 * g * Math.min(1, V[q]),
      b = tod === 'n' && S.t[((k / w / LSG) | 0) * W + (((k % w) / LSG) | 0)] === WATER ? 0.78 : 1;
    d[o] = 255 * ez(A[0] * a + V[q] * g);
    d[o + 1] = 255 * ez(A[1] * a * (b * 0.5 + 0.5) + V[q + 1] * g);
    d[o + 2] = 255 * ez(A[2] * a * b + V[q + 2] * g);
    d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  F.k = key;
  return c;
}
// by day: the glow of lava on the rock and whatever stands near the edge
function lavaImg() {
  const F = lavaImg,
    B = lightMap.lava;
  if (!B) return null;
  if (F.k === lightMap.ver && F.c) return F.c;
  const w = W * LSG,
    h = H * LSG,
    E = lightMap.pit,
    c = F.c || (F.c = document.createElement('canvas'));
  c.width = w;
  c.height = h;
  const x = c.getContext('2d'),
    im = x.createImageData(w, h),
    d = im.data;
  for (let k = 0, o = 0; k < w * h; k++, o += 4) {
    d[o] = 255;
    d[o + 1] = 96;
    d[o + 2] = 24;
    d[o + 3] = E[k] ? 70 * (1 - B[k]) : 150 * Math.min(1, B[k] * 1.25);
  }
  x.putImageData(im, 0, 0);
  F.k = lightMap.ver;
  return c;
}
const lightLava = () => +$('#chs').value === 2,
  lightOn = () => $('#tod').value !== 'd' || lightLava();
const lightPrep = () => {
  if (lightOn()) lightMap($('#tod').value === 'd' ? 'd' : lightLava() ? 'l' : '');
};
function lightLay(c, z, ox, oy, x0, y0, x1, y1, im, op) {
  c.save();
  c.globalCompositeOperation = op;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(
    im,
    x0 * LSG,
    y0 * LSG,
    (x1 - x0) * LSG,
    (y1 - y0) * LSG,
    ox + x0 * z,
    oy + y0 * z,
    (x1 - x0) * z,
    (y1 - y0) * z
  );
  c.restore();
}
const lightSee = (x0, y0, x1, y1) =>
  (lightMap.L || []).filter(l => l.x > x0 - 6 && l.x < x1 + 6 && l.y > y0 - 6 && l.y < y1 + 6);
// torches and lanterns themselves, seen from above (before the light is laid over them)
function drawTorches(c, z, ox, oy, x0, y0, x1, y1) {
  if ($('#tod').value === 'd') return;
  const L = lightSee(x0, y0, x1, y1).filter(l => !l.h && (l.w === 't' || l.w === 'l'));
  if (!L.length) return;
  const ow = (LWn(z) * 1.2) / z;
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.strokeStyle = th.ink;
  c.lineWidth = ow;
  const cup = new Path2D(),
    lan = new Path2D(),
    arm = new Path2D();
  for (const l of L) {
    if (l.w === 't') {
      cup.moveTo(l.x + 0.09, l.y);
      cup.arc(l.x, l.y, 0.09, 0, 7);
    } else {
      lan.rect(l.x - 0.085, l.y - 0.085, 0.17, 0.17);
      arm.moveTo(l.x - l.dx * 0.3, l.y - l.dy * 0.3);
      arm.lineTo(l.x, l.y);
    }
  }
  c.lineWidth = 0.05;
  c.stroke(arm);
  c.lineWidth = ow;
  c.fillStyle = '#4b3a2c';
  c.fill(cup);
  c.stroke(cup);
  c.fillStyle = '#3a3430';
  c.fill(lan);
  c.stroke(lan);
  c.restore();
}
// Flames, lit panes and a soft halo round each light, drawn over the finished picture so they stay bright.
function drawGlow(c, z, ox, oy, x0, y0, x1, y1) {
  const t = $('#tod').value;
  if (t === 'd') return;
  const L = lightSee(x0, y0, x1, y1);
  if (!L.length) return;
  const k = t === 'n' ? 1 : 0.6;
  c.save();
  const orb = (X, Y, R, st) => {
    const g = c.createRadialGradient(X, Y, 0, X, Y, R);
    for (const [p, col] of st) g.addColorStop(p, col);
    c.fillStyle = g;
    c.fillRect(X - R, Y - R, 2 * R, 2 * R);
  };
  // windows: the pane itself, and with the roof on only a glow under the eaves
  {
    const pane = new Path2D();
    let any = false;
    for (const l of L) {
      if (l.w !== 'w' || l.h) continue;
      any = true;
      const h = l.dy !== 0,
        X = ox + l.gx * z,
        Y = oy + l.gy * z,
        a = ((WIN1 - WIN0) / 2) * z,
        b = 0.035 * z;
      pane.rect(X - (h ? a : b), Y - (h ? b : a), 2 * (h ? a : b), 2 * (h ? b : a));
    }
    if (any) {
      c.globalAlpha = 0.9 * k;
      c.fillStyle = '#ffdf94';
      c.fill(pane);
      c.globalAlpha = 1;
    }
  }
  c.globalCompositeOperation = 'screen';
  for (const l of L) {
    const X = ox + l.x * z,
      Y = oy + l.y * z;
    if (l.w === 'd') {
      orb(X, Y, z * 0.55, [
        [0, `rgba(255,205,120,${0.75 * k})`],
        [0.35, `rgba(255,170,80,${0.3 * k})`],
        [1, 'rgba(255,150,60,0)']
      ]);
      continue;
    }
    if (l.w === 'w') {
      const o = l.h ? 0.26 : 0.06;
      orb(ox + (l.gx + l.dx * o) * z, oy + (l.gy + l.dy * o) * z, z * 0.75, [
        [0, `rgba(255,196,104,${0.42 * k})`],
        [1, 'rgba(255,150,60,0)']
      ]);
      continue;
    }
    if (l.h) continue;
    const f = l.w === 'f' ? 0.6 + 0.9 * l.s : l.w === 'c' ? 0.45 : 0.95;
    orb(X, Y, z * 1.5 * f, [
      [0, `rgba(255,190,110,${0.42 * k})`],
      [0.3, `rgba(255,150,70,${0.17 * k})`],
      [1, 'rgba(255,120,40,0)']
    ]);
  }
  c.globalCompositeOperation = 'lighter';
  for (const l of L) {
    if (l.w === 'w' || l.w === 'd' || l.h) continue;
    const X = ox + l.x * z,
      Y = oy + l.y * z;
    if (l.w === 'f')
      orb(X, Y, z * 0.45 * l.s, [
        [0, `rgba(255,170,70,${0.7 * k})`],
        [1, 'rgba(255,90,20,0)']
      ]);
    else
      orb(X, Y, z * (l.w === 'c' ? 0.13 : 0.2), [
        [0, 'rgba(255,240,190,.95)'],
        [0.4, `rgba(255,180,80,${0.8 * k})`],
        [1, 'rgba(255,100,20,0)']
      ]);
  }
  c.restore();
}
// the tree canopy exported on its own layer takes the same light as the ground under it
function lightLayer(c, px) {
  const t = $('#tod').value;
  if (t === 'd') return;
  lightPrep();
  const k = document.createElement('canvas');
  k.width = c.canvas.width;
  k.height = c.canvas.height;
  k.getContext('2d').drawImage(c.canvas, 0, 0);
  lightLay(c, px, 0, 0, 0, 0, W, H, lightImg(t), 'multiply');
  c.save();
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(k, 0, 0);
  c.restore();
}
