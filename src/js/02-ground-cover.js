// ===== Ground cover =====
// Every cover patch gets an organic outline that still follows the squares (so difficult terrain reads as a region), a tinted base,
// and detail in the house style: inked stones like the cliff rocks, tufts of tall grass, glossy mud with puddles, tangled thorny
// brambles, cracked ice. All geometry is built once per change in map units and cached; drawing only scales it.
const COVC = {
  // per biome kind: base tint, outline, grass [dark, mid, light], bramble stem, leaf, mud [body, rim], ice [body, rim]
  m: {
    g: ['#46662a', '#6a8c3a', '#9fb455'],
    st: '#4a3324',
    lf: '#3f6a33',
    mud: ['#6b5038', '#3f2d1f'],
    ice: ['#d8ecf6', '#7fa6bd']
  },
  b: {
    g: ['#7d6a2a', '#a8963f', '#d6c370'],
    st: '#4b2d1e',
    lf: '#6a7a35',
    mud: ['#7a5236', '#462c1c'],
    ice: ['#d8ecf6', '#86a8ba']
  },
  o: {
    g: ['#4c5e42', '#657a5a', '#93a787'],
    st: '#3e3328',
    lf: '#3a5a46',
    mud: ['#5e5348', '#352d26'],
    ice: ['#d6eaf6', '#7a9cb4']
  },
  d: {
    g: ['#8a7a3a', '#b3a255', '#dccb80'],
    st: '#5a3a22',
    lf: '#7a8a3e',
    mud: ['#8a6440', '#4e3420'],
    ice: ['#d8ecf6', '#86a8ba']
  },
  w: {
    g: ['#3f5a26', '#58733a', '#8a9a4a'],
    st: '#3a2c1e',
    lf: '#2f5a33',
    mud: ['#4c4128', '#2a2416'],
    ice: ['#d4e8f2', '#7a9cae']
  },
  s: {
    g: ['#8f8a6a', '#b9ad84', '#e2d8b0'],
    st: '#4a3a30',
    lf: '#5f7f7a',
    mud: ['#6a5a4e', '#3c322a'],
    ice: ['#e2f2fa', '#88aac0']
  }
};
const covC = T => {
  const q = COVC[T.kind] || COVC.m;
  if (!T.snow) return q;
  return {...q, g: ['#8a7a52', '#b8a678', '#ddd0a4'], lf: '#6a6a50'};
};
// Cover outlines bend through a slow two-scale warp (up to 0.3 of a square), enough to curve long straight runs while each
// square's centre still keeps its own cover.
const cwX = (u, v, s) => vs(u * 0.45, v * 0.45, 710 + s) * 0.42 + (vn(u * 1.2, v * 1.2, 740 + s) - 0.5) * 0.24,
  cwY = (u, v, s) => vs(u * 0.45, v * 0.45, 720 + s) * 0.42 + (vn(u * 1.2, v * 1.2, 750 + s) - 0.5) * 0.24;
// Mud puddles as one water field over a whole mud patch: each square may hold a soft puddle (likelier the more mud around it), and
// the interior of a big patch adds a general wetness, so puddles in neighbouring squares run together into larger pools with mud
// islands. The field is kept inside the mud and contoured twice: the water's edge and a deeper middle. Also builds sky reflections,
// ripples on the larger pools, and floating scum near the shallow edges. None of it depends on the sun, so a patch that is the
// same squares as last time keeps its pools (kept per ground type).
function mudPools(g, m, mk, bx0, by0, bx1, by1) {
  const M = mudPools.m || (mudPools.m = new Map());
  let h = g.cells.length;
  for (const i of g.cells) h = (h * 31 + i) | 0;
  const k = [h, g.cells.length, W, H].join(),
    o = M.get(g.T.k);
  if (o && o.k === k) return Object.assign(g, o.v);
  const v = {};
  mudBuild(Object.assign(v, {cells: g.cells, T: g.T}), m, mk, bx0, by0, bx1, by1);
  delete v.cells;
  delete v.T;
  M.set(g.T.k, {k, v});
  Object.assign(g, v);
}
function mudBuild(g, m, mk, bx0, by0, bx1, by1) {
  const S2 = 6,
    GW2 = W * S2 + 1,
    GH2 = H * S2 + 1,
    pf = new Float32Array(GW2 * GH2),
    fm = new Uint8Array(W * H),
    dn = new Float32Array(W * H),
    seeds = new Map(),
    splat = (X, Y, R, wt) => {
      const Rr = R * 2.6;
      for (let j = Math.max(0, Math.floor((Y - Rr) * S2)); j <= Math.min(GH2 - 1, Math.ceil((Y + Rr) * S2)); j++)
        for (let ii = Math.max(0, Math.floor((X - Rr) * S2)); ii <= Math.min(GW2 - 1, Math.ceil((X + Rr) * S2)); ii++) {
          const d2 = ((ii / S2 - X) ** 2 + (j / S2 - Y) ** 2) / (R * R);
          if (d2 < 6.8) pf[j * GW2 + ii] += wt * Math.exp(-d2);
        }
    };
  for (const i of g.cells) {
    const x = i % W,
      y = (i / W) | 0;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && mk(x + dx, y + dy)) n++;
        const X = x + dx,
          Y = y + dy;
        if (X >= 0 && Y >= 0 && X < W && Y < H) fm[Y * W + X] = 1;
      }
    dn[i] = (n + 1) / 9;
    const hs = k => hash(x, y, k);
    if (hs(1700) >= 0.32 + 0.022 * n) continue;
    const sd = {
      X: x + 0.25 + 0.5 * hs(1710),
      Y: y + 0.25 + 0.5 * hs(1720),
      R: 0.3 + 0.16 * hs(1730),
      wt: 0.7 + 0.45 * hs(1740)
    };
    seeds.set(i, sd);
    splat(sd.X, sd.Y, sd.R, sd.wt);
  }
  // puddles in touching squares run together: a bridge of water along the line between them, so they read as one bigger pool
  for (const [i, a] of seeds) {
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1]
    ]) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || X >= W || Y >= H) continue;
      const b = seeds.get(Y * W + X);
      if (!b || hash(x * 3 + dx, y * 3 + dy, 1745) < (dx && dy ? 0.35 : 0.3)) continue;
      const R = Math.min(a.R, b.R) * 0.85,
        w = Math.min(a.wt, b.wt) * 0.62;
      for (const t of [0.25, 0.5, 0.75]) splat(a.X + (b.X - a.X) * t, a.Y + (b.Y - a.Y) * t, R, w);
    }
  }
  const dA = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? dn[y * W + x] : 0),
    bil = (F, u, v) => {
      const gx = u - 0.5,
        gy = v - 0.5,
        x0 = Math.floor(gx),
        y0 = Math.floor(gy);
      let a = gx - x0,
        b = gy - y0;
      a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b);
      return (
        (F(x0, y0) * (1 - a) + F(x0 + 1, y0) * a) * (1 - b) + (F(x0, y0 + 1) * (1 - a) + F(x0 + 1, y0 + 1) * a) * b
      );
    };
  for (let j = Math.max(0, (by0 - 1) * S2); j <= Math.min(GH2 - 1, (by1 + 1) * S2); j++)
    for (let ii = Math.max(0, (bx0 - 1) * S2); ii <= Math.min(GW2 - 1, (bx1 + 1) * S2); ii++) {
      const u = ii / S2,
        v = j / S2,
        k = j * GW2 + ii;
      pf[k] =
        (pf[k] + 0.1 * sm(0.6, 1, bil(dA, u, v))) * sm(0.58, 0.95, bil(mk, u + cwX(u, v, 3), v + cwY(u, v, 3))) +
        (vn(u * 2.6, v * 2.6, 733) - 0.5) * 0.26;
    }
  const path = lv => {
    const P = new Path2D();
    let any = false;
    for (const l of msLines(pf, GW2, S2, fm, lv)) {
      any = true;
      l.pts.forEach(([x, y], q) => (q ? P.lineTo(x, y) : P.moveTo(x, y)));
      P.closePath();
    }
    return any ? P : null;
  };
  g.pw = path(0.55);
  if (!g.pw) return;
  g.pdp = path(0.9);
  const fA = (u, v) => pf[cl(Math.round(v * S2), 0, GH2 - 1) * GW2 + cl(Math.round(u * S2), 0, GW2 - 1)],
    rf = new Path2D(),
    rp = new Path2D(),
    sc = new Path2D(),
    al = new Path2D(),
    sl = new Path2D();
  for (let y = Math.max(0, by0 - 1); y < Math.min(H, by1 + 1); y++)
    for (let x = Math.max(0, bx0 - 1); x < Math.min(W, bx1 + 1); x++) {
      if (!fm[y * W + x]) continue;
      const hs = k => hash(x, y, k);
      // pale sky reflections where the water is deep enough, like the patches on open water
      for (let k = 0; k < 2; k++) {
        const X = x + hs(2000 + k),
          Y = y + hs(2010 + k);
        if (fA(X, Y) < 0.85 || hs(2020 + k) < 0.45) continue;
        const R = 0.025 + 0.04 * hs(2030 + k),
          el = 2.2 + 1.2 * hs(2040 + k),
          ro = -0.25 + 0.2 * hs(2045 + k),
          cr = Math.cos(ro),
          sr = Math.sin(ro);
        for (let q = 0; q < 10; q++) {
          const a = (q / 10) * 6.283,
            rr = R * (0.55 + 0.7 * hash(x * 9 + k, y * 7 + q, 2050)),
            u = Math.cos(a) * rr * el,
            v = Math.sin(a) * rr,
            px = X + u * cr - v * sr,
            py = Y + u * sr + v * cr;
          q ? rf.lineTo(px, py) : rf.moveTo(px, py);
        }
        rf.closePath();
      }
      // silt clouds stirred up in the water
      for (let k = 0; k < 2; k++) {
        const X = x + hs(2200 + k),
          Y = y + hs(2210 + k);
        if (fA(X, Y) < 0.62 || hs(2220 + k) < 0.4) continue;
        const R = 0.1 + 0.12 * hs(2230 + k);
        sl.moveTo(X + R * 1.6, Y);
        sl.ellipse(X, Y, R * 1.6, R, hs(2240 + k) * 3.14, 0, 7);
      }
      {
        const X = x + 0.2 + 0.6 * hs(2060),
          Y = y + 0.2 + 0.6 * hs(2070);
        if (fA(X, Y) > 1.15 && hs(2080) < 0.35) {
          const R = 0.1 + 0.06 * hs(2090),
            a = hs(2095) * 6.283;
          rp.moveTo(X + Math.cos(a) * R, Y + Math.sin(a) * R);
          rp.arc(X, Y, R, a, a + 1.1);
        }
      }
      // scum, bits of leaf and froth drifting in the shallows
      for (let k = 0; k < 9; k++) {
        const X = x + hs(2100 + k),
          Y = y + hs(2110 + k),
          f = fA(X, Y);
        if (f < 0.58 || f > 1.1) continue;
        const R = 0.012 + 0.02 * hs(2120 + k);
        sc.moveTo(X + R * 1.5, Y);
        sc.ellipse(X, Y, R * 1.5, R, hs(2130 + k) * 3, 0, 7);
      }
      if (g.T.kind === 'w' || g.T.kind === 'o')
        for (let k = 0; k < 2; k++) {
          const X = x + hs(2140 + k),
            Y = y + hs(2150 + k),
            f = fA(X, Y);
          if (f < 0.6 || f > 1 || hs(2160 + k) < 0.4) continue;
          const R = 0.05 + 0.06 * hs(2170 + k);
          for (let q = 0; q < 7; q++) {
            const a = (q / 7) * 6.283,
              rr = R * (0.6 + 0.6 * hash(x * 5 + k, y * 3 + q, 2180));
            q
              ? al.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.7)
              : al.moveTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.7);
          }
          al.closePath();
        }
    }
  g.prf = rf;
  g.prp = rp;
  g.psc = sc;
  g.pal = al;
  g.psl = sl;
}
function coverGeo(LX, LY) {
  const F = coverGeo,
    {r, b} = S;
  let h = 0;
  for (let i = 0; i < r.length; i++) if (r[i]) h = (h * 31 + i * 7 + r[i] * 3 + b[i]) | 0;
  const key = [h, th.k, W, H, LX.toFixed(2), LY.toFixed(2), $('#ssn').value].join();
  if (F.k === key) return F.v;
  if (paced(F, 200)) return F.v;
  const groups = new Map(),
    SB = 4,
    GW = W * SB + 1,
    GH = H * SB + 1,
    TS = 16,
    TW = Math.ceil(W / TS),
    TH_ = Math.ceil(H / TS);
  for (let i = 0; i < W * H; i++) {
    const v = r[i];
    if (v < R_ROCKS || v > R_CROP || v === R_BUSH) continue;
    const T = TB(b[i]),
      k = v + '|' + T.k;
    let g = groups.get(k);
    if (!g) {
      g = {v, T, cells: []};
      groups.set(k, g);
    }
    g.cells.push(i);
  }
  const tileOf = (g, x, y) => {
      const k = cl(Math.floor(y / TS), 0, TH_ - 1) * TW + cl(Math.floor(x / TS), 0, TW - 1);
      let o = g.tiles.get(k);
      if (!o) {
        o = {};
        g.tiles.set(k, o);
      }
      return o;
    },
    P_ = (o, n) => o[n] || (o[n] = new Path2D()),
    fl = new Uint8Array(W * H).fill(1);
  for (const g of groups.values()) {
    const m = new Uint8Array(W * H);
    for (const i of g.cells) m[i] = 1;
    g.tiles = new Map();
    // outline: contour of a smoothed, slightly noisy mask, so patches follow the squares but have natural edges
    // planted fields (crops) keep nearly straight edges along their plots
    const wf = g.v === R_CROP ? 0.12 : 1,
      f = new Float32Array(GW * GH),
      mk = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? m[y * W + x] : 0);
    let bx0 = 1e9,
      by0 = 1e9,
      bx1 = -1e9,
      by1 = -1e9;
    for (const i of g.cells) {
      const cx = i % W,
        cy = (i / W) | 0;
      bx0 = Math.min(bx0, cx);
      by0 = Math.min(by0, cy);
      bx1 = Math.max(bx1, cx + 1);
      by1 = Math.max(by1, cy + 1);
      for (let j = Math.max(1, (cy - 1) * SB); j <= Math.min(GH - 2, (cy + 2) * SB); j++)
        for (let ii = Math.max(1, (cx - 1) * SB); ii <= Math.min(GW - 2, (cx + 2) * SB); ii++) {
          const k = j * GW + ii;
          if (f[k]) continue;
          const u = ii / SB,
            v = j / SB,
            gx = u + cwX(u, v, g.v) * wf - 0.5,
            gy = v + cwY(u, v, g.v) * wf - 0.5,
            x0 = Math.floor(gx),
            y0 = Math.floor(gy),
            ra = gx - x0,
            rc = gy - y0,
            a = ra * ra * (3 - 2 * ra),
            c2 = rc * rc * (3 - 2 * rc),
            A = mk(x0, y0),
            B = mk(x0 + 1, y0),
            C = mk(x0, y0 + 1),
            D_ = mk(x0 + 1, y0 + 1);
          let val = (A * (1 - a) + B * a) * (1 - c2) + (C * (1 - a) + D_ * a) * c2;
          // patches that touch only at a corner run together
          if (A === D_ && B === C && A !== B) {
            const q = (ra - 0.5) * (ra - 0.5) + (rc - 0.5) * (rc - 0.5);
            if (q < 0.2) val += 0.45 * (1 - q / 0.2);
          }
          f[k] =
            val +
            ((vn(u * 1.9, v * 1.9, 700 + g.v) - 0.5) * 0.3 + (vn(u * 0.7, v * 0.7, 730 + g.v) - 0.5) * 0.16) * wf +
            1e-4;
        }
    }
    const out = new Path2D();
    for (const l of msLines(f, GW, SB, fl, 0.5)) {
      l.pts.forEach(([x, y], q) => (q ? out.lineTo(x, y) : out.moveTo(x, y)));
      out.closePath();
    }
    g.out = out;
    g.bb = [bx0 - 1, by0 - 1, bx1 + 1, by1 + 1];
    if (g.v === R_MUD) mudPools(g, m, mk, bx0, by0, bx1, by1);
    // detail per square; tufts, stones and stems may spill past their square but only inside the curved outline, thinning
    // toward it, so a patch's detail follows its organic edge rather than the grid
    const fAt = (X, Y) => f[cl(Math.round(Y * SB), 0, GH - 1) * GW + cl(Math.round(X * SB), 0, GW - 1)],
      inO = (X, Y, s) => fAt(X, Y) > 0.52 + 0.22 * s;
    for (const i of g.cells) {
      const x = i % W,
        y = (i / W) | 0,
        o = tileOf(g, x, y),
        hs = k => hash(x, y, k);
      if (g.v === R_ROCKS) {
        // loose rocks, drawn like the cliff rocks: contact shadow, stone, ink outline, light-side highlight
        const n = 4 + Math.floor(hs(1500) * 3);
        for (let k = 0; k < n; k++) {
          const big = k < 2 && hs(1510 + k) < 0.55,
            R = big ? 0.13 + 0.08 * hs(1520 + k) : 0.06 + 0.05 * hs(1530 + k),
            X = x + 0.02 + 0.96 * hs(1540 + k),
            Y = y + 0.02 + 0.96 * hs(1550 + k),
            sd2 = x * 131 + y * 17 + k;
          if (!inO(X, Y, 0.4 * hs(1555 + k))) continue;
          P_(o, 'sh').moveTo(X - LX * R * 0.6 + R, Y - LY * R * 0.6);
          P_(o, 'sh').ellipse(X - LX * R * 0.6, Y - LY * R * 0.6, R, R * 0.8, 0, 0, 7);
          const pp = P_(o, 'rp');
          for (let j = 0; j < 6; j++) {
            const an = ((j + hash(sd2, j, 1) * 0.6) / 6) * 6.283,
              rj = R * (0.6 + hash(sd2, j, 2) * 0.8),
              qx = X + Math.cos(an) * rj,
              qy = Y + Math.sin(an) * rj;
            j ? pp.lineTo(qx, qy) : pp.moveTo(qx, qy);
          }
          pp.closePath();
          P_(o, 'rh').moveTo(X + LX * R * 0.25 + R * 0.4, Y + LY * R * 0.25);
          P_(o, 'rh').arc(X + LX * R * 0.25, Y + LY * R * 0.25, R * 0.4, 0, 7);
        }
        for (let k = 0; k < 5; k++) {
          const X = x + 0.1 + 0.8 * hs(1560 + k),
            Y = y + 0.1 + 0.8 * hs(1570 + k),
            R = 0.018 + 0.014 * hs(1580 + k);
          P_(o, 'gv').moveTo(X + R, Y);
          P_(o, 'gv').arc(X, Y, R, 0, 7);
        }
      } else if (g.v === R_GRASS) {
        // tall grass: tufts whose blades fan out from a dark heart, a little bent the same way like wind
        const n = 5 + Math.floor(hs(1600) * 3),
          wa = -0.6;
        for (let k = 0; k < n; k++) {
          const X = x - 0.08 + 1.16 * hs(1610 + k),
            Y = y - 0.08 + 1.16 * hs(1620 + k);
          if (!inO(X, Y, hs(1625 + k))) continue;
          const nb = 11 + Math.floor(hs(1630 + k) * 6),
            Lb = 0.26 + 0.16 * hs(1640 + k);
          P_(o, 'hc').moveTo(X + 0.1, Y);
          P_(o, 'hc').ellipse(X, Y, 0.1, 0.075, wa, 0, 7);
          for (let j = 0; j < nb; j++) {
            const hj = hash(x * 7 + k, y * 5 + j, 1650),
              an = j % 4 === 3 ? hj * 6.283 : wa + (hj - 0.5) * 3.4,
              L = Lb * (0.55 + 0.6 * hash(x * 7 + k, y * 5 + j, 1660)),
              cu = 0.5 * Math.sin(an - wa) + (hash(x * 7 + k, y * 5 + j, 1665) - 0.5) * 0.3,
              ex = X + Math.cos(an) * L,
              ey = Y + Math.sin(an) * L,
              mx = X + Math.cos(an + cu) * L * 0.55,
              my = Y + Math.sin(an + cu) * L * 0.55,
              pth = P_(o, j % 3 === 0 ? 'gl' : j % 3 === 1 ? 'gm' : 'gd');
            pth.moveTo(X, Y);
            pth.quadraticCurveTo(mx, my, ex, ey);
          }
        }
      } else if (g.v === R_MUD) {
        // mud: a few dimples (the puddles are built for the whole patch by mudPools)
        for (let k = 0; k < 3; k++) {
          const X = x + 0.1 + 0.8 * hs(1760 + k),
            Y = y + 0.1 + 0.8 * hs(1770 + k),
            R = 0.06 + 0.06 * hs(1780 + k);
          P_(o, 'dm').moveTo(X + R, Y);
          P_(o, 'dm').ellipse(X, Y, R, R * 0.6, hs(1790 + k) * 3, 0, 7);
        }
      } else if (g.v === R_THORN) {
        // brambles: looping thorny stems, a few leaves and berries
        for (let k = 0; k < 3; k++) {
          let X = x + hs(1800 + k),
            Y = y + hs(1810 + k),
            an = hs(1830 + k) * 6.283,
            turn = (hs(1840 + k) < 0.5 ? 1 : -1) * (0.5 + 0.5 * hs(1845 + k));
          if (!inO(X, Y, 0.3 * hs(1848 + k))) continue;
          const pts = [[X, Y]];
          for (let j = 1; j <= 16; j++) {
            an += turn * 0.45 + (hash(x * 5 + k, y * 5 + j, 1846) - 0.5) * 0.9;
            if (j % 6 === 0) turn = -turn;
            X += Math.cos(an) * 0.075;
            Y += Math.sin(an) * 0.075;
            pts.push([X, Y]);
          }
          const st = P_(o, 'bs');
          st.moveTo(pts[0][0], pts[0][1]);
          for (let j = 1; j < pts.length - 1; j++) {
            const mx = (pts[j][0] + pts[j + 1][0]) / 2,
              my = (pts[j][1] + pts[j + 1][1]) / 2;
            st.quadraticCurveTo(pts[j][0], pts[j][1], mx, my);
          }
          for (let j = 1; j < 16; j += 2) {
            const a = pts[j - 1],
              c3 = pts[j + 1],
              q = pts[j],
              dx = c3[0] - a[0],
              dy = c3[1] - a[1],
              L = Math.hypot(dx, dy) || 1,
              s = j % 4 === 1 ? 1 : -1;
            P_(o, 'bt').moveTo(q[0], q[1]);
            P_(o, 'bt').lineTo(
              q[0] - (dy / L) * 0.05 * s + (dx / L) * 0.02,
              q[1] + (dx / L) * 0.05 * s + (dy / L) * 0.02
            );
          }
          for (let j = 3; j < 16; j += 4) {
            const q = pts[j];
            P_(o, 'bl').moveTo(q[0] + 0.045, q[1]);
            P_(o, 'bl').ellipse(q[0], q[1], 0.045, 0.024, hs(1850 + j) * 3, 0, 7);
          }
        }
        for (let k = 0; k < 3; k++)
          if (hs(1860 + k) < 0.7) {
            const X = x + 0.2 + 0.6 * hs(1870 + k),
              Y = y + 0.2 + 0.6 * hs(1880 + k);
            for (let j = 0; j < 3; j++) {
              const bx = X + (hash(x + j, y + k, 1890) - 0.5) * 0.08,
                by = Y + (hash(x + k, y + j, 1891) - 0.5) * 0.08;
              P_(o, 'bb').moveTo(bx + 0.022, by);
              P_(o, 'bb').arc(bx, by, 0.022, 0, 7);
            }
          }
      } else if (g.v === R_ICE) {
        // ice: forking cracks and glints
        for (let k = 0; k < 2; k++) {
          let X = x + hs(1900 + k),
            Y = y + hs(1910 + k),
            an = hs(1920 + k) * 6.283;
          const cr = P_(o, 'ic');
          cr.moveTo(X, Y);
          for (let j = 0; j < 4; j++) {
            an += (hash(x * 3 + k, y * 3 + j, 1930) - 0.5) * 1.4;
            const L = 0.12 + 0.12 * hash(x * 3 + k, y * 3 + j, 1940);
            X += Math.cos(an) * L;
            Y += Math.sin(an) * L;
            cr.lineTo(X, Y);
            if (j === 1) {
              cr.moveTo(X, Y);
              cr.lineTo(X + Math.cos(an + 1.2) * 0.12, Y + Math.sin(an + 1.2) * 0.12);
              cr.moveTo(X, Y);
            }
          }
        }
        for (let k = 0; k < 2; k++)
          if (hs(1950 + k) < 0.6) {
            const X = x + 0.15 + 0.7 * hs(1960 + k),
              Y = y + 0.15 + 0.7 * hs(1970 + k),
              L = 0.05 + 0.06 * hs(1980 + k);
            P_(o, 'ig').moveTo(X - L, Y + L * 0.35);
            P_(o, 'ig').lineTo(X + L, Y - L * 0.35);
          }
      } else if (g.v === R_REEDS) {
        // reeds: clumps of straight blades fanning from a dark heart, some tipped with brown cattail heads
        const n = 4 + Math.floor(hs(2500) * 3);
        for (let k = 0; k < n; k++) {
          const X = x - 0.05 + 1.1 * hs(2510 + k),
            Y = y - 0.05 + 1.1 * hs(2520 + k);
          if (!inO(X, Y, hs(2525 + k))) continue;
          const nb = 10 + Math.floor(hs(2530 + k) * 6),
            Lb = 0.4 + 0.18 * hs(2540 + k);
          P_(o, 'rc').moveTo(X + 0.07, Y);
          P_(o, 'rc').ellipse(X, Y, 0.07, 0.055, 0, 0, 7);
          for (let j = 0; j < nb; j++) {
            const hj = hash(x * 7 + k, y * 5 + j, 2550),
              an = -1.571 + (hj - 0.5) * 1.9 + (j % 5 === 4 ? (hash(x * 3 + k, y + j, 2555) - 0.5) * 2.6 : 0),
              L = Lb * (0.6 + 0.5 * hash(x * 7 + k, y * 5 + j, 2560)),
              ex = X + Math.cos(an) * L,
              ey = Y + Math.sin(an) * L * 0.85;
            const pth = P_(o, j % 2 ? 'rl' : 'rd');
            pth.moveTo(X, Y);
            pth.lineTo(ex, ey);
            if (j % 3 === 0 && hash(x * 7 + k, y * 5 + j, 2570) < 0.6) {
              const hx = X + Math.cos(an) * L * 0.8,
                hy = Y + Math.sin(an) * L * 0.8 * 0.85;
              P_(o, 'rh').moveTo(hx + Math.cos(an) * 0.065, hy + Math.sin(an) * 0.065);
              P_(o, 'rh').ellipse(hx, hy, 0.065, 0.03, an, 0, 7);
            }
          }
        }
      } else if (g.v === R_RUBBLE) {
        // rubble: broken masonry blocks (some chipped, the big ones with a mortar joint) and stone chips, lit like the loose rocks
        const n = 3 + Math.floor(hs(2600) * 3);
        for (let k = 0; k < n; k++) {
          const big = k < 2 && hs(2610 + k) < 0.65,
            w = big ? 0.15 + 0.08 * hs(2620 + k) : 0.06 + 0.05 * hs(2630 + k),
            h = w * (0.55 + 0.35 * hs(2640 + k)),
            X = x + 0.02 + 0.96 * hs(2650 + k),
            Y = y + 0.02 + 0.96 * hs(2660 + k),
            a = hs(2670 + k) * 3.14,
            ca = Math.cos(a),
            sa = Math.sin(a),
            B4 = [
              [-w, -h],
              [w, -h],
              [w, h],
              [-w, h]
            ],
            c = hs(2680 + k) < 0.6 ? Math.floor(hs(2690 + k) * 4) : -1,
            poly = [];
          if (!inO(X, Y, 0.4 * hs(2697 + k))) continue;
          for (let m = 0; m < 4; m++) {
            const p0 = B4[m];
            if (m !== c) {
              poly.push(p0);
              continue;
            }
            const pn = B4[(m + 1) % 4],
              pp = B4[(m + 3) % 4];
            poly.push(
              [p0[0] + (pp[0] - p0[0]) * 0.35, p0[1] + (pp[1] - p0[1]) * 0.35],
              [p0[0] + (pn[0] - p0[0]) * 0.35, p0[1] + (pn[1] - p0[1]) * 0.35]
            );
          }
          const Tp = (u, v) => [X + u * ca - v * sa, Y + u * sa + v * ca],
            sh = P_(o, 'ush'),
            bp = P_(o, 'ub');
          poly.forEach(([u, v], m) => {
            const [px, py] = Tp(u, v);
            m ? sh.lineTo(px - LX * w * 0.5, py - LY * w * 0.5) : sh.moveTo(px - LX * w * 0.5, py - LY * w * 0.5);
          });
          sh.closePath();
          poly.forEach(([u, v], m) => {
            const [px, py] = Tp(u, v);
            m ? bp.lineTo(px, py) : bp.moveTo(px, py);
          });
          bp.closePath();
          // the edge facing the sun catches the light
          let be = 0,
            bd = -9;
          for (let m = 0; m < 4; m++) {
            const nx = [0, 1, 0, -1][m],
              ny = [-1, 0, 1, 0][m],
              d = (nx * ca - ny * sa) * LX + (nx * sa + ny * ca) * LY;
            if (d > bd) {
              bd = d;
              be = m;
            }
          }
          const e0 = B4[be],
            e1 = B4[(be + 1) % 4],
            ins = 0.75;
          {
            const [p1x, p1y] = Tp(e0[0] * ins, e0[1] * ins),
              [p2x, p2y] = Tp(e1[0] * ins, e1[1] * ins);
            P_(o, 'uh').moveTo(p1x, p1y);
            P_(o, 'uh').lineTo(p2x, p2y);
          }
          if (big) {
            const [j1x, j1y] = Tp(w * (hs(2695 + k) - 0.5) * 0.6, -h),
              [j2x, j2y] = Tp(w * (hs(2696 + k) - 0.5) * 0.6, h);
            P_(o, 'uj').moveTo(j1x, j1y);
            P_(o, 'uj').lineTo(j2x, j2y);
          }
        }
        for (let k = 0; k < 6; k++) {
          const X = x + 0.08 + 0.84 * hs(2700 + k),
            Y = y + 0.08 + 0.84 * hs(2706 + k),
            R = 0.015 + 0.015 * hs(2712 + k);
          P_(o, 'uc').moveTo(X + R, Y);
          P_(o, 'uc').arc(X, Y, R, 0, 7);
        }
      } else if (g.v === R_SNOW) {
        // snowdrifts: soft mounds lying across the wind, a bright crest toward the sun and blue shade behind
        // each mound is a long crescent, high in the middle and thin at the tips, lying the way the wind bends there; about one square
        // in two starts one, in sizes from half a square to three, so they overlap and no square looks like the next
        const n = (hs(2750) < 0.52 ? 1 : 0) + (hs(2751) < 0.3 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          const X = x + hs(2760 + k),
            Y = y + hs(2770 + k),
            big = hs(2780 + k),
            L = 0.5 + 1.5 * big * big + 0.3 * hs(2783 + k),
            R = L * (0.2 + 0.1 * hs(2785 + k)),
            a = 0.55 + vs(X * 0.11, Y * 0.11, 2791) * 1.7 + (hs(2790 + k) - 0.5) * 0.35,
            bw = (hs(2787 + k) - 0.3) * L * 0.5,
            ca = Math.cos(a),
            sa = Math.sin(a);
          if (!inO(X, Y, 0.35)) continue;
          const Q = (u, v, d) => [X + u * ca - v * sa + LX * d, Y + u * sa + v * ca + LY * d],
            cr = (P, d, q) => {
              const p0 = Q(-L * q, bw, d),
                p1 = Q(L * q, bw, d),
                c1 = Q(-L * 0.35 * q, -R * 1.5 * q - bw * 0.3, d),
                c2 = Q(L * 0.45 * q, -R * 1.2 * q - bw * 0.3, d),
                c3 = Q(L * 0.4 * q, R * 1.1 * q + bw * 0.2, d),
                c4 = Q(-L * 0.3 * q, R * 1.3 * q + bw * 0.2, d);
              P.moveTo(p0[0], p0[1]);
              P.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);
              P.bezierCurveTo(c3[0], c3[1], c4[0], c4[1], p0[0], p0[1]);
              P.closePath();
            };
          cr(P_(o, 'ds'), -0.05 - 0.1 * L * 0.5, 1);
          cr(P_(o, 'dw'), 0.03, 0.93);
        }
        for (let k = 0; k < 3; k++)
          if (hs(2795 + k) < 0.6) {
            const X = x + 0.1 + 0.8 * hs(2800 + k),
              Y = y + 0.1 + 0.8 * hs(2803 + k),
              R = 0.012 + 0.01 * hs(2806 + k);
            P_(o, 'dg').moveTo(X + R, Y);
            P_(o, 'dg').arc(X, Y, R, 0, 7);
          }
      } else if (g.v === R_CROP) {
        // crops: four rows of grain per square along the field's longer side, a furrow between rows, heads along each row
        const run = (dx, dy) => {
            let n = 0,
              X = x + dx,
              Y = y + dy;
            while (n < 40 && X >= 0 && Y >= 0 && X < W && Y < H && m[Y * W + X]) {
              n++;
              X += dx;
              Y += dy;
            }
            return n;
          },
          hz = run(1, 0) + run(-1, 0) >= run(0, 1) + run(0, -1);
        for (let k = 0; k < 4; k++) {
          const fv = k / 4,
            v0 = (k + 0.5) / 4;
          if (hz) {
            P_(o, 'cf').moveTo(x, y + fv);
            P_(o, 'cf').lineTo(x + 1, y + fv);
          } else {
            P_(o, 'cf').moveTo(x + fv, y);
            P_(o, 'cf').lineTo(x + fv, y + 1);
          }
          for (let j = 0; j < 7; j++) {
            const hj = hash(x * 4 + k, y * 8 + j, 2900),
              u = (j + 0.5 + (hj - 0.5) * 0.7) / 7,
              w2 = (hash(x * 4 + k, y * 8 + j, 2901) - 0.5) * 0.07,
              X = hz ? x + u : x + v0 + w2,
              Y = hz ? y + v0 + w2 : y + u;
            if (!inO(X, Y, 0.1)) continue;
            const a = -0.6 + (hash(x * 4 + k, y * 8 + j, 2902) - 0.5) * 0.7,
              L = 0.05 + 0.02 * hash(x * 4 + k, y * 8 + j, 2903),
              ca = Math.cos(a),
              sa = Math.sin(a);
            // a head is a short round-capped stroke; drawn again offset for its shadow
            const hp = P_(o, hj < 0.5 ? 'ch' : 'cg');
            hp.moveTo(X - ca * L * 0.6, Y - sa * L * 0.6);
            hp.lineTo(X + ca * L * 0.6, Y + sa * L * 0.6);
          }
        }
      } else if (g.v === R_SAND) {
        // loose sand: soft wind ripples at one angle, lit on the sunward side, and a few pebbles
        const wa = 0.5,
          ca = Math.cos(wa),
          sa = Math.sin(wa);
        for (let k = 0; k < 4; k++) {
          const X = x + 0.05 + 0.9 * hs(2820 + k),
            Y = y + 0.05 + 0.9 * hs(2825 + k),
            L = 0.16 + 0.14 * hs(2830 + k),
            bow = 0.04 + 0.05 * hs(2835 + k);
          if (!inO(X, Y, 0.4)) continue;
          const q = (dx, dy, P) => {
            P.moveTo(X - ca * L + dx, Y - sa * L + dy);
            P.quadraticCurveTo(X - sa * bow + dx, Y + ca * bow + dy, X + ca * L + dx, Y + sa * L + dy);
          };
          q(0, 0, P_(o, 'sr'));
          q(LX * 0.03, LY * 0.03, P_(o, 'sl'));
        }
        for (let k = 0; k < 3; k++)
          if (hs(2840 + k) < 0.55) {
            const X = x + 0.1 + 0.8 * hs(2845 + k),
              Y = y + 0.1 + 0.8 * hs(2850 + k),
              R = 0.02 + 0.02 * hs(2855 + k);
            P_(o, 'sp').moveTo(X + R, Y);
            P_(o, 'sp').ellipse(X, Y, R, R * 0.75, 0, 0, 7);
          }
      }
    }
  }
  F.k = key;
  F.v = {groups: [...groups.values()], TW, TS};
  built(F);
  return F.v;
}
let cxErr = '';
window.addEventListener('error', e => {
  if (e.message !== cxErr) {
    cxErr = e.message;
    try {
      say('Page error: ' + e.message);
    } catch (_) {}
  }
});
function cxSafe(f, ...a) {
  const c = a[0];
  c.save();
  try {
    f(...a);
  } catch (err) {
    if (err.message !== cxErr) {
      cxErr = err.message;
      say('Cliff overlay error: ' + err.message);
    }
  } finally {
    c.restore();
  }
}
function drawCover(c, z, ox, oy, x0, y0, x1, y1) {
  const LA = (+$('#la').value * Math.PI) / 180,
    {groups, TW, TS} = coverGeo(Math.cos(LA), Math.sin(LA));
  if (!groups.length) return;
  const iz = 1 / z,
    ink = +$('#ink').value,
    vis = g => !(g.bb[2] < x0 || g.bb[3] < y0 || g.bb[0] > x1 || g.bb[1] > y1),
    tl = g => tilesIn({tiles: g.tiles, TW, TS}, x0, y0, x1, y1),
    each = (A, n, f) => {
      for (const o of A) if (o[n]) f(o[n]);
    };
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const order = [10, 11, 9, 3, 6, 1, 8, 2, 7, 5];
  for (const v of order)
    for (const g of groups) {
      if (g.v !== v || !vis(g)) continue;
      const T = g.T,
        K = covC(T),
        A = tl(g),
        rim = w => {
          c.strokeStyle = th.ink;
          c.lineWidth = LWn(z) * w * iz;
          c.stroke(g.out);
        };
      if (v === R_MUD) {
        c.fillStyle = K.mud[1];
        c.globalAlpha = 0.85;
        c.lineWidth = 0.12;
        c.strokeStyle = K.mud[1];
        c.stroke(g.out);
        c.globalAlpha = 0.9;
        c.fillStyle = K.mud[0];
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.55 + 0.35 * ink;
        rim(1.1);
        c.globalAlpha = 0.3;
        c.fillStyle = K.mud[1];
        each(A, 'dm', P => c.fill(P));
        // puddles in the house water style, muddied: soaked dark mud round them, silty water deepening to the biome's water colour,
        // pale sky reflections and a pale inner shoreline, ripples, drifting scum, an inked edge. Frozen over in winter.
        if (g.pw) {
          const fr = seasonOf(T) === 'w',
            wc = T.t[3] || th.t[3],
            dirty = fr ? mixX('#cfe0e8', K.mud[0], 0.3) : mixX(mixX(wc, '#ffffff', 0.3), K.mud[0], 0.6),
            deep = fr ? mixX('#bcd6e4', wc, 0.25) : mixX(mixX(wc, '#000000', 0.1), K.mud[1], 0.4),
            pale = fr ? '#f2f8fb' : mixX(dirty, '#f4ecd8', 0.45);
          c.globalAlpha = 0.35;
          c.strokeStyle = mixX(K.mud[1], '#000000', 0.15);
          c.lineWidth = 0.16;
          c.stroke(g.pw);
          c.globalAlpha = 0.95;
          c.fillStyle = dirty;
          c.fill(g.pw, 'evenodd');
          c.save();
          c.clip(g.pw, 'evenodd');
          if (z >= 8) c.filter = `blur(${Math.max(0.6, z * 0.05)}px)`;
          if (g.pdp) {
            c.globalAlpha = 0.8;
            c.fillStyle = deep;
            c.fill(g.pdp, 'evenodd');
          }
          if (!fr) {
            c.globalAlpha = 0.22;
            c.fillStyle = K.mud[0];
            c.fill(g.psl);
          }
          c.filter = 'none';
          c.globalAlpha = fr ? 0.5 : 0.28;
          c.fillStyle = fr ? pale : mixX(wc, '#ffffff', 0.45);
          c.fill(g.prf);
          if (!fr) {
            c.globalAlpha = 0.5;
            c.fillStyle = mixX(K.mud[1], '#c8b890', 0.25);
            c.fill(g.psc);
            c.globalAlpha = 0.4;
            c.fillStyle = T.kind === 'w' ? '#7e8f3c' : '#7c8a5a';
            c.fill(g.pal);
          }
          c.globalAlpha = 0.5;
          c.strokeStyle = pale;
          c.lineWidth = LWn(z) * 3 * iz;
          c.stroke(g.pw);
          c.restore();
          if (!fr) {
            c.globalAlpha = 0.45;
            c.strokeStyle = '#ffffff';
            c.lineWidth = LWn(z) * 0.9 * iz;
            c.stroke(g.prp);
          }
          c.globalAlpha = 0.45 + 0.3 * ink;
          c.strokeStyle = th.ink;
          c.lineWidth = LWn(z) * 1.2 * iz;
          c.stroke(g.pw);
        }
      } else if (v === R_CROP) {
        // crops: green and growing in summer, ripe gold in autumn, pale stubble in winter
        const sn = seasonOf(T),
          fld = sn === 'w' ? '#bcae86' : sn === 'f' ? '#c9a046' : '#9ea544',
          hd = sn === 'w' ? '#ddd2b0' : sn === 'f' ? '#efcc68' : '#cfd068',
          dk = mixH(fld, '#3a2a10', 0.5);
        c.globalAlpha = 0.88;
        c.fillStyle = fld;
        c.fill(g.out, 'evenodd');
        c.save();
        c.clip(g.out, 'evenodd');
        c.globalAlpha = 0.55;
        c.strokeStyle = dk;
        c.lineWidth = Math.max(1, z * 0.04) * iz;
        each(A, 'cf', P => c.stroke(P));
        const hw_ = Math.max(1.2 / z, 0.045);
        c.lineCap = 'round';
        c.save();
        c.translate(-Math.cos(LA) * 0.03, -Math.sin(LA) * 0.03);
        c.globalAlpha = 0.3;
        c.strokeStyle = `rgb(${th.sh})`;
        c.lineWidth = hw_;
        each(A, 'ch', P => c.stroke(P));
        each(A, 'cg', P => c.stroke(P));
        c.restore();
        c.globalAlpha = 1;
        c.strokeStyle = hd;
        c.lineWidth = hw_;
        each(A, 'ch', P => c.stroke(P));
        c.strokeStyle = mixX(hd, '#fff8d8', 0.4);
        each(A, 'cg', P => c.stroke(P));
        c.restore();
        c.globalAlpha = 0.35 + 0.3 * ink;
        rim(1);
      } else if (v === R_ICE) {
        c.globalAlpha = 0.75;
        c.fillStyle = K.ice[0];
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.9;
        c.strokeStyle = K.ice[1];
        c.lineWidth = LWm(z) * 0.8 * iz;
        c.stroke(g.out);
        c.globalAlpha = 0.55;
        c.strokeStyle = K.ice[1];
        c.lineWidth = LWn(z) * iz;
        each(A, 'ic', P => c.stroke(P));
        c.globalAlpha = 0.9;
        c.strokeStyle = '#ffffff';
        c.lineWidth = LWn(z) * 1.6 * iz;
        each(A, 'ig', P => c.stroke(P));
      } else if (v === R_ROCKS) {
        c.globalAlpha = 0.16;
        c.fillStyle = mixH((PC[T.kind] || PC.m).rk[0], '#000000', 0.1);
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.3 + 0.25 * ink;
        c.setLineDash([0.14, 0.09]);
        rim(0.9);
        c.setLineDash([]);
        const rk = (PC[T.kind] || PC.m).rk;
        c.globalAlpha = 0.55;
        c.fillStyle = rk[0];
        each(A, 'gv', P => c.fill(P));
        c.globalAlpha = 1;
        c.fillStyle = `rgba(${th.sh},.3)`;
        each(A, 'sh', P => c.fill(P));
        c.fillStyle = rk[0];
        each(A, 'rp', P => c.fill(P));
        c.strokeStyle = th.ink;
        c.lineWidth = LWn(z) * 1.1 * iz;
        each(A, 'rp', P => c.stroke(P));
        c.fillStyle = rk[1];
        each(A, 'rh', P => c.fill(P));
        if (T.snow) {
          c.globalAlpha = 0.8;
          c.fillStyle = '#f4f8fb';
          each(A, 'rh', P => c.fill(P));
        }
      } else if (v === R_GRASS) {
        c.globalAlpha = T.snow ? 0.22 : 0.38;
        c.fillStyle = T.snow ? K.g[1] : K.g[0];
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.22 + 0.2 * ink;
        c.setLineDash([0.12, 0.1]);
        rim(0.9);
        c.setLineDash([]);
        c.globalAlpha = 0.5;
        c.fillStyle = mixH(K.g[0], th.ink, 0.4);
        each(A, 'hc', P => c.fill(P));
        c.globalAlpha = 1;
        c.strokeStyle = mixH(K.g[0], th.ink, 0.35);
        c.lineWidth = Math.max(1.3, z * 0.045) * iz;
        each(A, 'gd', P => c.stroke(P));
        c.strokeStyle = K.g[1];
        c.lineWidth = Math.max(1.1, z * 0.038) * iz;
        each(A, 'gm', P => c.stroke(P));
        c.strokeStyle = K.g[2];
        c.lineWidth = Math.max(1, z * 0.03) * iz;
        each(A, 'gl', P => c.stroke(P));
      } else if (v === R_THORN) {
        c.globalAlpha = T.snow ? 0.1 : 0.3;
        c.fillStyle = mixH(K.lf, '#2a2010', 0.4);
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.35 + 0.3 * ink;
        rim(1);
        c.globalAlpha = 1;
        c.strokeStyle = th.ink;
        c.lineWidth = Math.max(1.4, z * 0.04) * iz;
        each(A, 'bs', P => c.stroke(P));
        c.strokeStyle = K.st;
        c.lineWidth = Math.max(0.8, z * 0.02) * iz;
        each(A, 'bs', P => c.stroke(P));
        c.strokeStyle = th.ink;
        c.lineWidth = LWn(z) * 0.9 * iz;
        each(A, 'bt', P => c.stroke(P));
        if (!T.snow) {
          c.fillStyle = K.lf;
          each(A, 'bl', P => c.fill(P));
          c.fillStyle = '#b8323a';
          each(A, 'bb', P => c.fill(P));
          c.strokeStyle = th.ink;
          c.lineWidth = LWn(z) * 0.6 * iz;
          each(A, 'bb', P => c.stroke(P));
        } else {
          c.fillStyle = 'rgba(255,255,255,.9)';
          each(A, 'bl', P => c.fill(P));
        }
      } else if (v === R_REEDS) {
        // reeds: olive blades, darker toward the heart, brown cattail heads; frosted straw in winter
        const rd = T.snow ? '#9c8f6a' : mixX(K.g[0], '#2c4a1e', 0.35),
          rl = T.snow ? '#d8ceb0' : mixX(K.g[1], '#86a64a', 0.45);
        c.globalAlpha = T.snow ? 0.2 : 0.42;
        c.fillStyle = mixX(rd, T.t[3] || th.t[3], 0.25);
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.25 + 0.2 * ink;
        c.setLineDash([0.12, 0.1]);
        rim(0.9);
        c.setLineDash([]);
        c.globalAlpha = 0.55;
        c.fillStyle = mixH(rd, th.ink, 0.45);
        each(A, 'rc', P => c.fill(P));
        c.globalAlpha = 1;
        c.strokeStyle = mixH(rd, th.ink, 0.25);
        c.lineWidth = Math.max(1.4, z * 0.05) * iz;
        each(A, 'rd', P => c.stroke(P));
        c.strokeStyle = rl;
        c.lineWidth = Math.max(1.1, z * 0.038) * iz;
        each(A, 'rl', P => c.stroke(P));
        c.fillStyle = T.snow ? '#7a6a50' : '#5a3620';
        each(A, 'rh', P => c.fill(P));
        c.strokeStyle = th.ink;
        c.lineWidth = LWn(z) * 0.6 * iz;
        each(A, 'rh', P => c.stroke(P));
      } else if (v === R_RUBBLE) {
        // rubble: squared stone blocks with contact shadows, inked, a lit edge, mortar joints and chips
        const st = mixX(T.t[2], '#b8b2a4', 0.25),
          dk = mixX(st, '#000000', 0.22);
        c.globalAlpha = 0.18;
        c.fillStyle = dk;
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.3 + 0.25 * ink;
        c.setLineDash([0.14, 0.09]);
        rim(0.9);
        c.setLineDash([]);
        c.globalAlpha = 0.6;
        c.fillStyle = dk;
        each(A, 'uc', P => c.fill(P));
        c.globalAlpha = 1;
        c.fillStyle = `rgba(${th.sh},.32)`;
        each(A, 'ush', P => c.fill(P));
        c.fillStyle = st;
        each(A, 'ub', P => c.fill(P));
        c.strokeStyle = th.ink;
        c.lineWidth = LWn(z) * 1.1 * iz;
        each(A, 'ub', P => c.stroke(P));
        c.strokeStyle = dk;
        c.lineWidth = LWn(z) * 0.8 * iz;
        each(A, 'uj', P => c.stroke(P));
        c.strokeStyle = mixX(st, '#fff8e6', 0.55);
        c.lineWidth = LWn(z) * 1.3 * iz;
        each(A, 'uh', P => c.stroke(P));
        if (T.snow) {
          c.globalAlpha = 0.75;
          c.fillStyle = '#f4f8fb';
          each(A, 'uh', P => {
            c.lineWidth = LWn(z) * 2.2 * iz;
            c.strokeStyle = '#f4f8fb';
            c.stroke(P);
          });
        }
      } else if (v === R_SNOW) {
        // snowdrifts: white ground, blue shade behind each mound, a bright crest, glints
        c.globalAlpha = 0.82;
        c.fillStyle = '#eef4f9';
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.35 + 0.2 * ink;
        c.strokeStyle = mixX('#8aa4c0', th.ink, 0.25);
        c.lineWidth = LWn(z) * 1 * iz;
        c.stroke(g.out);
        c.save();
        c.clip(g.out, 'evenodd');
        if (z >= 8) c.filter = `blur(${Math.max(0.6, z * 0.04)}px)`;
        c.globalAlpha = 0.3;
        c.fillStyle = th.shd || '#4a6496';
        {
          const all = new Path2D();
          each(A, 'ds', P => all.addPath(P));
          c.fill(all);
        }
        c.filter = 'none'; // (one blurred fill: a blur for each tile is slow)
        c.globalAlpha = 0.95;
        c.fillStyle = '#ffffff';
        each(A, 'dw', P => c.fill(P));
        c.globalAlpha = 0.25;
        c.strokeStyle = mixX('#8aa4c0', th.ink, 0.2);
        c.lineWidth = LWn(z) * 0.7 * iz;
        each(A, 'ds', P => c.stroke(P));
        c.globalAlpha = 0.9;
        c.fillStyle = '#ffffff';
        each(A, 'dg', P => c.fill(P));
        c.restore();
      } else if (v === R_SAND) {
        // loose sand: pale sand, ripples shaded on the lee and lit on the sunward side, pebbles
        const sd0 = T.kind === 'd' ? T.t[0] : mixX('#dcc392', T.t[1], 0.25),
          sdk = mixX(sd0, '#5a4028', 0.35);
        c.globalAlpha = T.snow ? 0.4 : 0.7;
        c.fillStyle = T.snow ? mixX(sd0, '#eef3f8', 0.5) : sd0;
        c.fill(g.out, 'evenodd');
        c.globalAlpha = 0.25 + 0.2 * ink;
        c.setLineDash([0.1, 0.12]);
        rim(0.8);
        c.setLineDash([]);
        c.globalAlpha = 0.5;
        c.strokeStyle = sdk;
        c.lineWidth = Math.max(1, z * 0.03) * iz;
        each(A, 'sr', P => c.stroke(P));
        c.globalAlpha = 0.6;
        c.strokeStyle = mixX(sd0, '#fffbe8', 0.6);
        c.lineWidth = Math.max(0.8, z * 0.022) * iz;
        each(A, 'sl', P => c.stroke(P));
        c.globalAlpha = 0.9;
        c.fillStyle = mixX((PC[T.kind] || PC.m).rk[0], sd0, 0.3);
        each(A, 'sp', P => c.fill(P));
        c.strokeStyle = th.ink;
        c.lineWidth = LWn(z) * 0.6 * iz;
        each(A, 'sp', P => c.stroke(P));
      }
      c.globalAlpha = 1;
    }
  c.restore();
}
