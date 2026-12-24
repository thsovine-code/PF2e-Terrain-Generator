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
  if (t[i] > STONE) return 0;
  const x = i % W,
    y = (i / W) | 0;
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (t[j] <= STONE && (t[j] !== t[i] || b[j] !== b[i]) && Math.abs(e[j] - e[i]) < CLF) return 1;
    }
  return 0;
}

// ===== Natural shorelines: one smooth noisy water field shared by ground colours, foam lines and ripples =====
function cfAt(i) {
  const {t, e} = S;
  if (t[i] > STONE) return 0;
  const x = i % W,
    y = (i / W) | 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (t[j] <= STONE && Math.abs(e[j] - e[i]) >= CLF) return 1;
    }
  return 0;
}
function wwAt(i) {
  const t = S.t;
  if (t[i] > WATER) return 0;
  const w0 = t[i] === WATER,
    x = i % W,
    y = (i / W) | 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const tj = t[Y * W + X];
      if (tj <= WATER && (tj === WATER) !== w0) return 1;
    }
  return 0;
}
const WF9 = new Float64Array(9);
function waterF(u, v) {
  // above .5 = water. A square's centre keeps its own type except, rarely, where the slow bend and the noise both peak.
  const T = S.t,
    E = S.e,
    x = cl(Math.floor(u), 0, W - 1),
    y = cl(Math.floor(v), 0, H - 1),
    i = y * W + x,
    to = T[i],
    own = to === WATER ? 1 : 0,
    ei = E[i];
  let f = own;
  // a slow warp bends the shore away from the squares; squares that touch only at a corner join through a neck of water
  if (to <= WATER) {
    const gx = u + (vn(u * 0.55, v * 0.55, 425) - 0.5) * 0.3 + vs(u * 0.22, v * 0.22, 427) * 0.42 - 0.5,
      gy = v + (vn(u * 0.55, v * 0.55, 426) - 0.5) * 0.3 + vs(u * 0.22, v * 0.22, 428) * 0.42 - 0.5,
      cx = Math.floor(gx),
      cy = Math.floor(gy),
      rx = gx - cx,
      ry = gy - cy,
      nx = rx < 0.5 ? cx : cx + 1,
      ny = ry < 0.5 ? cy : cy + 1;
    let k = 0,
      n = 0;
    for (let Y = ny - 1; Y <= ny + 1; Y++) {
      const r = (Y < 0 ? 0 : Y >= H ? H - 1 : Y) * W;
      for (let X = nx - 1; X <= nx + 1; X++) {
        const j = r + (X < 0 ? 0 : X >= W ? W - 1 : X),
          tj = T[j],
          d = E[j] - ei;
        n += WF9[k++] = tj > WATER || d >= CLF || d <= -CLF ? own : tj === WATER ? 1 : 0;
      }
    }
    if (n === 0 || n === 9) f = n / 9;
    else {
      const o = (cy - ny + 1) * 3 + cx - nx + 1,
        A = WF9[o],
        B = WF9[o + 1],
        C = WF9[o + 3],
        D_ = WF9[o + 4],
        tx = rx * rx * (3 - 2 * rx),
        ty = ry * ry * (3 - 2 * ry),
        qx = gx - nx,
        qy = gy - ny,
        w0 = 0.5 * (0.5 - qx) * (0.5 - qx),
        w1 = 0.75 - qx * qx,
        w2 = 0.5 * (0.5 + qx) * (0.5 + qx);
      // a slanting shore is a staircase of squares: mostly a rounder vote of the 3x3 squares around the point, which runs straight
      // through the steps, and a third of a plain four-square blend, which keeps a lone square (a stepping stone) its own type
      f =
        ((A * (1 - tx) + B * tx) * (1 - ty) + (C * (1 - tx) + D_ * tx) * ty) * 0.35 +
        0.65 *
          ((WF9[0] * w0 + WF9[1] * w1 + WF9[2] * w2) * 0.5 * (0.5 - qy) * (0.5 - qy) +
            (WF9[3] * w0 + WF9[4] * w1 + WF9[5] * w2) * (0.75 - qy * qy) +
            (WF9[6] * w0 + WF9[7] * w1 + WF9[8] * w2) * 0.5 * (0.5 + qy) * (0.5 + qy));
      if (A === D_ && B === C && A !== B) {
        const q = (rx - 0.5) * (rx - 0.5) + (ry - 0.5) * (ry - 0.5);
        if (q < 0.2) f += 0.45 * (1 - q / 0.2);
      }
    }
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
      ok = t[j] <= STONE && Math.abs(e[j] - ei) < CLF;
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
// How deep the water is, for its colours. Each body of water is measured on its own: the distance to the shore from each of
// its squares, stretched in a small one so a river or a pond darkens toward its middle too. Fills WD (depth at the squares'
// corners, 0 to about 12) and o.WK (per square: 1 murky, a moat or a swamp; 2 open water), and returns SW, four numbers a
// corner: the phase of the swell along the shore, the phase of the swell out at sea, where it shows, 0.
function waterDepth(o, WD) {
  const {t, b} = S,
    N = W * H,
    CW = W + 1,
    wd = new Float32Array(N),
    WK = (o.WK = new Uint8Array(N)),
    SW = new Float32Array(CW * (H + 1) * 4);
  let any = false;
  // a deck over water (a bridge, a jetty) is not a shore
  for (let i = 0; i < N; i++) {
    if (t[i] === WATER) {
      wd[i] = 99;
      any = true;
    } else if (S.f[i] && t[i] < WATER) {
      const x = i % W;
      if (
        (x > 0 && t[i - 1] === WATER) ||
        (x < W - 1 && t[i + 1] === WATER) ||
        t[i - W] === WATER ||
        t[i + W] === WATER
      )
        wd[i] = 99;
    }
  }
  if (!any) return {SW};
  // (nor are the squares in the middle of a wide one, or where two meet)
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < N; i++)
      if (!wd[i] && S.f[i]) {
        const x = i % W,
          y = (i / W) | 0;
        let k = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx,
              Y = y + dy;
            if (X < 0 || Y < 0 || X >= W || Y >= H || wd[Y * W + X] === 99) k++;
          }
        if (k >= (q ? 6 : 7)) wd[i] = 99;
      }
  const lo = (i, j, c) => {
    if (wd[j] + c < wd[i]) wd[i] = wd[j] + c;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!wd[i]) continue;
      if (x) lo(i, i - 1, 1);
      if (y) {
        lo(i, i - W, 1);
        if (x) lo(i, i - W - 1, 1.4);
        if (x < W - 1) lo(i, i - W + 1, 1.4);
      }
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (!wd[i]) continue;
      if (x < W - 1) lo(i, i + 1, 1);
      if (y < H - 1) {
        lo(i, i + W, 1);
        if (x < W - 1) lo(i, i + W + 1, 1.4);
        if (x) lo(i, i + W - 1, 1.4);
      }
    }
  const near = new Uint8Array(N);
  for (const p of GEN.wo || [])
    for (const c of p.c) {
      const x = c % W,
        y = (c / W) | 0;
      for (let Y = Math.max(0, y - 4); Y <= Math.min(H - 1, y + 4); Y++)
        near.fill(1, Y * W + Math.max(0, x - 4), Y * W + Math.min(W - 1, x + 4) + 1);
    }
  const seen = new Uint8Array(N);
  for (let s = 0; s < N; s++) {
    if (t[s] !== WATER || seen[s]) continue;
    const q = [s];
    seen[s] = 1;
    let mx = 0,
      nc = 0,
      nw = 0,
      n = 0;
    for (let k = 0; k < q.length; k++) {
      const i = q[k],
        x = i % W,
        y = (i / W) | 0;
      if (t[i] === WATER) {
        n++;
        mx = Math.max(mx, wd[i]);
        if (near[i]) nc++;
        if (TB(b[i]).kind === 'w') nw++;
      }
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx,
            Y = y + dy,
            j = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= H || seen[j] || !wd[j]) continue;
          seen[j] = 1;
          q.push(j);
        }
    }
    mx = Math.min(mx, 12) - 0.5;
    const kind = nw * 2 > n || (nc > n * 0.4 && mx < 4.5) ? 1 : mx >= 5.5 ? 2 : 0,
      k = cl(6 / Math.max(0.5, mx), 1, 2.4);
    for (const i of q) {
      wd[i] = Math.min(12, (wd[i] - 0.5) * k);
      WK[i] = kind;
    }
  }
  // the first squares of land take the kind of the water beside them (the shoreline runs through them)
  for (let i = 0; i < N; i++) {
    if (t[i] === WATER || wd[i]) continue;
    const x = i % W,
      y = (i / W) | 0;
    for (let dy = -1; dy <= 1 && !WK[i]; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx,
          Y = y + dy;
        if (X >= 0 && Y >= 0 && X < W && Y < H && t[Y * W + X] === WATER) {
          WK[i] = WK[Y * W + X];
          break;
        }
      }
  }
  const at = (x, y) => wd[cl(y, 0, H - 1) * W + cl(x, 0, W - 1)],
    R = new Float32Array(CW * (H + 1));
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= W; i++) R[j * CW + i] = (at(i - 1, j - 1) + at(i, j - 1) + at(i - 1, j) + at(i, j)) / 4;
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= W; i++) {
      const k = j * CW + i,
        l = i ? k - 1 : k,
        r = i < W ? k + 1 : k,
        u = j ? -CW : 0,
        d = j < H ? CW : 0,
        s = (R[k] * 4 + (R[l] + R[r] + R[k + u] + R[k + d]) * 2 + R[l + u] + R[r + u] + R[l + d] + R[r + d]) / 16;
      if (s <= 0) continue;
      // sand banks and hollows: the bottom is uneven, more so away from the shore
      const v = (WD[k] = Math.max(0, s + (vn(i * 0.31, j * 0.31, 4420) - 0.5) * Math.min(3, s * 1.1))),
        n2 = vn(i * 0.17, j * 0.17, 4421) - 0.5;
      SW[k * 4] = v * 0.72 + n2 * 1.2;
      SW[k * 4 + 1] = (j * 0.94 + i * 0.26) * 0.46 + n2 * 1.1 + (vn(i * 0.06, j * 0.06, 4423) - 0.5) * 1.8;
      SW[k * 4 + 2] = sm(0.44, 0.66, vn(i * 0.2, j * 0.42, 4422));
    }
  return {SW};
}
// The lines along which a grid of values g, GW wide and SB to a map square, crosses the value s: [{lv: s, pts, closed, bb}].
// fl: which map squares to look in; null for all
function msLines(g, GW, SB, fl, s) {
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
    for (let sx = 0; sx < W; sx++) if (!fl || fl[sy * W + sx]) xs.push(sx);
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
  for (let i = 0; i < t.length; i++) h = (h * 31 + (t[i] === WATER ? 1 : t[i] > WATER ? 2 : 0) * 5 + e[i] + 9) | 0;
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
      g[j * GW + i] = t[y * W + x] === WATER ? 1 : 0;
    }
  for (let c = 0; c < W * H; c++)
    if (fl[c]) {
      const x = c % W,
        y = (c / W) | 0;
      for (let j = y * SB; j <= (y + 1) * SB; j++)
        for (let i = x * SB; i <= (x + 1) * SB; i++) g[j * GW + i] = waterF(i / SB, j / SB);
    }
  const out = [0.5, 0.58, 0.68, 0.8].flatMap(lv => msLines(g, GW, SB, fl, lv));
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
    PS = LV.concat(LV).map(() => new Path2D()),
    WK = CGND && CGND.WK; // the second four: murky water, which hardly foams
  for (const l of SD) {
    if (l.bb[2] < x0 - 1 || l.bb[3] < y0 - 1 || l.bb[0] > x1 + 1 || l.bb[1] > y1 + 1) continue;
    const q0 = l.pts[0],
      P_ = PS[LV.indexOf(l.lv) + (WK && WK[cl(q0[1] | 0, 0, H - 1) * W + cl(q0[0] | 0, 0, W - 1)] === 1 ? 4 : 0)];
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
  c.strokeStyle = '#c2cba6';
  c.globalAlpha = 0.6;
  c.lineWidth = Math.max(1, z * 0.045);
  c.stroke(PS[5]);
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.4 + 0.45 * +$('#ink').value;
  c.lineWidth = LWm(z) * 0.85;
  c.stroke(PS[0]);
  c.stroke(PS[4]);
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
