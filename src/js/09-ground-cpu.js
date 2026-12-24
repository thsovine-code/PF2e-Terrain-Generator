// ===== Natural ground: a cached image built from smoothed height, blended terrain borders and noise =====
const sm = (a, b, x) => {
  const q = cl((x - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
};
const gL = (x, y) => vn(x * 0.2, y * 0.2, 991),
  gL2 = (x, y) => vn(x * 0.45, y * 0.45, 992);
// ground image pixels per square on screen: about 6 million pixels in all (ink lines stay crisp when zoomed in), at most 36
const gpMain = () => cl(Math.floor(Math.sqrt(6e6 / (W * H))), 4, 36),
  gpFor = px => cl(Math.min(Math.round(px), Math.floor(Math.sqrt(1.2e7 / (W * H)))), 4, 64);
const RGBC = {},
  WHT = [255, 255, 255],
  BLK = [0, 0, 0];
const rgbT = (T, a) => {
  const k = T.k + a;
  return RGBC[k] || (RGBC[k] = [1, 3, 5].map(j => parseInt(T.t[a].slice(j, j + 2), 16)));
};
function epBlur(N) {
  const e = S.e;
  let f = Float32Array.from(e);
  for (let it = 0; it < N; it++) {
    const g = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x,
          ev = e[i],
          fc = f[i];
        let sm_ = fc * 4,
          w = 4;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx,
              ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const j = ny * W + nx,
              q = dx && dy ? 1 : 2;
            sm_ += (Math.abs(e[j] - ev) < CLF ? f[j] : fc) * q;
            w += q;
          }
        g[i] = sm_ / w;
      }
    f = g;
  }
  return f;
}
// Squares within three of a different ground on the same level: their pixels may pick another square's ground (the border meanders up to ~0.8 of a square each way)
function nwAt(i) {
  const {e, t, b} = S;
  if (t[i] > 2) return 0;
  const x = i % W,
    y = (i / W) | 0;
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (t[j] <= 2 && (t[j] !== t[i] || b[j] !== b[i]) && Math.abs(e[j] - e[i]) < CLF) return 1;
    }
  return 0;
}

// ===== Natural shorelines: one smooth noisy water field shared by ground colours, foam lines and ripples =====
function cfAt(i) {
  const {t, e} = S;
  if (t[i] > 2) return 0;
  const x = i % W,
    y = (i / W) | 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (t[j] <= 2 && Math.abs(e[j] - e[i]) >= CLF) return 1;
    }
  return 0;
}
function wwAt(i) {
  const t = S.t;
  if (t[i] > 3) return 0;
  const w0 = t[i] === 3,
    x = i % W,
    y = (i / W) | 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const tj = t[Y * W + X];
      if (tj <= 3 && (tj === 3) !== w0) return 1;
    }
  return 0;
}
function waterF(u, v) {
  // above .5 = water. A square's centre keeps its own type except, rarely, where the slow bend and the noise both peak.
  const x = cl(Math.floor(u), 0, W - 1),
    y = cl(Math.floor(v), 0, H - 1),
    i = y * W + x,
    to = S.t[i],
    own = to === 3 ? 1 : 0,
    ei = S.e[i],
    I = (X, Y) => {
      X = cl(X, 0, W - 1);
      Y = cl(Y, 0, H - 1);
      const j = Y * W + X,
        tj = S.t[j];
      if (to > 3 || tj > 3 || Math.abs(S.e[j] - ei) >= CLF) return own;
      return tj === 3 ? 1 : 0;
    };
  // a slow warp bends the shore away from the squares; squares that touch only at a corner join through a neck of water
  const gx = u + (vn(u * 0.55, v * 0.55, 425) - 0.5) * 0.3 + vs(u * 0.22, v * 0.22, 427) * 0.42 - 0.5,
    gy = v + (vn(u * 0.55, v * 0.55, 426) - 0.5) * 0.3 + vs(u * 0.22, v * 0.22, 428) * 0.42 - 0.5,
    cx = Math.floor(gx),
    cy = Math.floor(gy),
    rx = gx - cx,
    ry = gy - cy,
    tx = rx * rx * (3 - 2 * rx),
    ty = ry * ry * (3 - 2 * ry),
    A = I(cx, cy),
    B = I(cx + 1, cy),
    C = I(cx, cy + 1),
    D_ = I(cx + 1, cy + 1);
  let f = (A * (1 - tx) + B * tx) * (1 - ty) + (C * (1 - tx) + D_ * tx) * ty;
  if (A === D_ && B === C && A !== B) {
    const q = (rx - 0.5) * (rx - 0.5) + (ry - 0.5) * (ry - 0.5);
    if (q < 0.2) f += 0.45 * (1 - q / 0.2);
  }
  return f + (vn(u * 1.2, v * 1.2, 421) - 0.5) * 0.3 + (vn(u * 3.1, v * 3.1, 422) - 0.5) * 0.14;
}
// Where two ground types meet: a smooth, warped field over the four nearest squares picks the type (rounded, curving edges
// instead of a warped grid). In a checkerboard the rougher type (dirt over grass, stone over dirt) joins across the corner.
// Which square's ground shows at a (warped) point: every square of the 3x3 around it votes with a round falloff from its centre,
// so a lone square of dirt paints as a blob and borders run in curves rather than rounded steps. Squares across a cliff vote
// as the home square. Keep in step with the GPU terrPick.
const TPJ9 = new Int32Array(9),
  TPK9 = new Int32Array(9),
  TPW9 = new Float32Array(9);
function terrPick(U, V, i, ei) {
  const {t, b, e} = S,
    cx = Math.floor(U),
    cy = Math.floor(V);
  let tw = 0,
    same = true;
  for (let k = 0; k < 9; k++) {
    const X = cl(cx + (k % 3) - 1, 0, W - 1),
      Y = cl(cy + ((k / 3) | 0) - 1, 0, H - 1),
      j = Y * W + X,
      ok = t[j] <= 2 && Math.abs(e[j] - ei) < CLF;
    TPJ9[k] = ok ? j : i;
    TPK9[k] = ok ? t[j] * 16 + b[j] : t[i] * 16 + b[i];
    if (TPK9[k] !== TPK9[0]) same = false;
  }
  if (same) return TPJ9[4]; // one ground all round: nothing to decide
  for (let k = 0; k < 9; k++) {
    const dx = U - (cx + (k % 3) - 0.5),
      dy = V - (cy + ((k / 3) | 0) - 0.5),
      w = Math.exp(-(dx * dx + dy * dy) * 2.2);
    TPW9[k] = w;
    tw += w;
  }
  let best = i,
    bs = -9,
    bw = -1;
  for (let k = 0; k < 9; k++) {
    let s = 0;
    for (let m = 0; m < 9; m++) if (TPK9[m] === TPK9[k]) s += TPW9[m];
    s = s / tw + (vn(U * 1.5 + TPK9[k] * 0.37, V * 1.5, 405) - 0.5) * 0.26;
    if (s > bs + 1e-6 || (Math.abs(s - bs) <= 1e-6 && TPW9[k] > bw)) {
      bs = s;
      bw = TPW9[k];
      best = TPJ9[k];
    }
  }
  return best;
}
function msLines(g, GW, GH, SB, fl, s) {
  const segs = [],
    nb = new Map(),
    add = (id, si) => {
      const a = nb.get(id);
      if (a) a.push(si);
      else nb.set(id, [si]);
    };
  // only the flagged squares hold lines; they are visited in the order a scan of the whole grid would
  for (let sy = 0; sy < H; sy++) {
    const xs = [];
    for (let sx = 0; sx < W; sx++) if (fl[sy * W + sx]) xs.push(sx);
    if (xs.length)
      for (let j = sy * SB; j < (sy + 1) * SB; j++)
        for (const sx of xs)
          for (let i = sx * SB; i < (sx + 1) * SB; i++) {
            const a = g[j * GW + i],
              b = g[j * GW + i + 1],
              c = g[(j + 1) * GW + i + 1],
              d = g[(j + 1) * GW + i],
              k = (a > s ? 1 : 0) | (b > s ? 2 : 0) | (c > s ? 4 : 0) | (d > s ? 8 : 0);
            if (k === 0 || k === 15) continue;
            const ip = (p, q) => (s - p) / (q - p),
              T = [(i + ip(a, b)) / SB, j / SB, (j * GW + i) * 2],
              R = [(i + 1) / SB, (j + ip(b, c)) / SB, (j * GW + i + 1) * 2 + 1],
              B = [(i + ip(d, c)) / SB, (j + 1) / SB, ((j + 1) * GW + i) * 2],
              L = [i / SB, (j + ip(a, d)) / SB, (j * GW + i) * 2 + 1],
              tb = {
                1: [[L, T]],
                2: [[T, R]],
                3: [[L, R]],
                4: [[R, B]],
                5: [
                  [L, T],
                  [R, B]
                ],
                6: [[T, B]],
                7: [[L, B]],
                8: [[L, B]],
                9: [[T, B]],
                10: [
                  [T, R],
                  [L, B]
                ],
                11: [[R, B]],
                12: [[L, R]],
                13: [[T, R]],
                14: [[L, T]]
              }[k];
            for (const [p, q] of tb) {
              const si = segs.length;
              segs.push({a: p[2], b: q[2], pa: [p[0], p[1]], pb: [q[0], q[1]]});
              add(p[2], si);
              add(q[2], si);
            }
          }
  }
  const used = new Uint8Array(segs.length),
    out = [];
  for (let si = 0; si < segs.length; si++) {
    if (used[si]) continue;
    used[si] = 1;
    const s0 = segs[si],
      pts = [s0.pa, s0.pb],
      ea = s0.a;
    let cur = s0.b,
      closed = false;
    for (;;) {
      const cand = (nb.get(cur) || []).find(k => !used[k]);
      if (cand === undefined) break;
      used[cand] = 1;
      const sg = segs[cand];
      if (sg.a === cur) {
        pts.push(sg.pb);
        cur = sg.b;
      } else {
        pts.push(sg.pa);
        cur = sg.a;
      }
    }
    if (cur === ea) closed = true;
    else {
      cur = ea;
      for (;;) {
        const cand = (nb.get(cur) || []).find(k => !used[k]);
        if (cand === undefined) break;
        used[cand] = 1;
        const sg = segs[cand];
        if (sg.a === cur) {
          pts.unshift(sg.pb);
          cur = sg.b;
        } else {
          pts.unshift(sg.pa);
          cur = sg.a;
        }
      }
    }
    let bx0 = 1e9,
      by0 = 1e9,
      bx1 = -1e9,
      by1 = -1e9;
    for (const [x, y] of pts) {
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
    out.push({lv: s, pts, closed, bb: [bx0, by0, bx1, by1]});
  }
  return out;
}
function shoreData() {
  const F = shoreData,
    {t, e} = S;
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + (t[i] === 3 ? 1 : t[i] > 3 ? 2 : 0) * 5 + e[i] + 9) | 0;
  const key = h + ':' + W + 'x' + H;
  if (F.k === key || (PAINT && F.v && F.w === W && F.h === H)) return F.v;
  const SB = 5,
    GW = W * SB + 1,
    GH = H * SB + 1,
    g = new Float32Array(GW * GH),
    fl = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) fl[i] = wwAt(i);
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      const x = Math.min(W - 1, (i / SB) | 0),
        y = Math.min(H - 1, (j / SB) | 0);
      g[j * GW + i] = t[y * W + x] === 3 ? 1 : 0;
    }
  for (let c = 0; c < W * H; c++)
    if (fl[c]) {
      const x = c % W,
        y = (c / W) | 0;
      for (let j = y * SB; j <= (y + 1) * SB; j++)
        for (let i = x * SB; i <= (x + 1) * SB; i++) g[j * GW + i] = waterF(i / SB, j / SB);
    }
  const out = [0.5, 0.58, 0.68, 0.8].flatMap(lv => msLines(g, GW, GH, SB, fl, lv));
  F.k = key;
  F.v = out;
  F.w = W;
  F.h = H;
  return out;
}
function drawShore(c, z, ox, oy, x0, y0, x1, y1) {
  const SD = shoreData();
  if (!SD.length) return;
  const LV = [0.5, 0.58, 0.68, 0.8],
    PS = LV.map(() => new Path2D());
  for (const l of SD) {
    if (l.bb[2] < x0 - 1 || l.bb[3] < y0 - 1 || l.bb[0] > x1 + 1 || l.bb[1] > y1 + 1) continue;
    const P_ = PS[LV.indexOf(l.lv)];
    if (!P_) continue;
    l.pts.forEach(([X, Y], i) => (i ? P_.lineTo(ox + X * z, oy + Y * z) : P_.moveTo(ox + X * z, oy + Y * z)));
    if (l.closed) P_.closePath();
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = th.sw;
  c.globalAlpha = 0.22;
  c.lineWidth = Math.max(3, z * 0.2);
  c.stroke(PS[1]);
  c.globalAlpha = 0.85;
  c.lineWidth = Math.max(1.3, z * 0.05);
  c.stroke(PS[1]);
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.4 + 0.45 * +$('#ink').value;
  c.lineWidth = LWm(z) * 0.85;
  c.stroke(PS[0]);
  c.strokeStyle = th.sw;
  [
    [2, 0.5, 0.032, [0.32, 0.2]],
    [3, 0.32, 0.026, [0.16, 0.28]]
  ].forEach(([i, al, w, ds]) => {
    c.globalAlpha = al;
    c.lineWidth = Math.max(1, z * w);
    c.setLineDash(ds.map(q => q * z));
    c.stroke(PS[i]);
  });
  c.restore();
}
const chN = (ch, q, sd) =>
  (vn(q[0] * 3, q[1] * 3, ch.k0 + sd) - 0.5) * 0.22 + (vn(q[0] * 9, q[1] * 9, ch.k0 + sd + 7) - 0.5) * 0.09;

// ===== Ground detail: one tileable 512x512 texture (16 squares wide), built once; the ground pass only does lookups =====
// a: mottling (fbm, features ~4 to 0.5 squares)  b: fine grain (~0.25 to 0.12 squares)  e: Worley cell-edge distance  i: Worley cell tone  f: Worley distance to cell centre
function detailTile() {
  if (detailTile.v) return detailTile.v;
  const N = 512,
    a = new Float32Array(N * N),
    b = new Float32Array(N * N),
    E = new Float32Array(N * N),
    I = new Float32Array(N * N),
    F = new Float32Array(N * N);
  const tv = (x, y, p, sd) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy),
      w = q => ((q % p) + p) % p,
      h = (i, j) => hash(w(i), w(j), sd),
      A = h(xi, yi),
      B = h(xi + 1, yi),
      C = h(xi, yi + 1),
      D = h(xi + 1, yi + 1);
    return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v;
  };
  const OA = [
      [4, 0.45],
      [8, 0.27],
      [16, 0.17],
      [32, 0.11]
    ],
    OB = [
      [64, 0.6],
      [128, 0.4]
    ];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const X = x / N,
        Y = y / N;
      let sa = 0,
        sb = 0;
      for (let k = 0; k < 4; k++) sa += tv(X * OA[k][0], Y * OA[k][0], OA[k][0], 810 + k) * OA[k][1];
      for (let k = 0; k < 2; k++) sb += tv(X * OB[k][0], Y * OB[k][0], OB[k][0], 830 + k) * OB[k][1];
      a[y * N + x] = cl((sa - 0.5) * 2.3 + 0.5, 0, 1);
      b[y * N + x] = cl((sb - 0.5) * 2 + 0.5, 0, 1);
    }
  const G = 32,
    sp = N / G,
    px = new Float32Array(G * G),
    py = new Float32Array(G * G),
    pv = new Float32Array(G * G);
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      const k = j * G + i;
      px[k] = (i + 0.1 + 0.8 * hash(i, j, 850)) * sp;
      py[k] = (j + 0.1 + 0.8 * hash(i, j, 851)) * sp;
      pv[k] = hash(i, j, 852);
    }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const ci = Math.floor(x / sp),
        cj = Math.floor(y / sp);
      let f1 = 1e9,
        f2 = 1e9,
        id = 0;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const ii = ci + di,
            jj = cj + dj,
            wi = ((ii % G) + G) % G,
            wj = ((jj % G) + G) % G,
            k = wj * G + wi,
            dx = px[k] + (ii - wi) * sp - x,
            dy = py[k] + (jj - wj) * sp - y,
            d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) {
            f2 = f1;
            f1 = d;
            id = pv[k];
          } else if (d < f2) f2 = d;
        }
      E[y * N + x] = (f2 - f1) / sp;
      I[y * N + x] = id;
      F[y * N + x] = Math.min(1, f1 / sp / 0.75);
    }
  return (detailTile.v = {a, b, e: E, i: I, f: F});
}
const bil4 = (A, i00, i10, i01, i11, ax, ay) =>
  (A[i00] * (1 - ax) + A[i10] * ax) * (1 - ay) + (A[i01] * (1 - ax) + A[i11] * ax) * ay;
// Terraced height: flat levels joined by a narrow smooth riser (half-width wd, in level units).
const terr = (h, wd) => {
  const fl = Math.floor(h),
    fr = h - fl,
    q = cl((fr - 0.5 + wd) / (2 * wd), 0, 1);
  return fl + q * q * (3 - 2 * q);
};
const terrD = (h, wd) => {
  const fr = h - Math.floor(h),
    q = (fr - 0.5 + wd) / (2 * wd);
  return q <= 0 || q >= 1 ? 0 : (6 * q * (1 - q)) / (2 * wd);
};
const hAt = (n9, rx, ry) => {
  rx = cl(rx, -0.999, 0.999);
  ry = cl(ry, -0.999, 0.999);
  const cx = Math.floor(rx),
    cy = Math.floor(ry);
  let tx = rx - cx,
    ty = ry - cy;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const q0 = (cy + 1) * 3 + cx + 1,
    q1 = q0 + 3;
  return (n9[q0] * (1 - tx) + n9[q0 + 1] * tx) * (1 - ty) + (n9[q1] * (1 - tx) + n9[q1 + 1] * tx) * ty;
};
