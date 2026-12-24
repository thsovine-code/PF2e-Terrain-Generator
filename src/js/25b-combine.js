// ===== Combined scenes =====
// Generate ▸ + Add scene: two scenes on one map (or three: see comboSplit3 and runCombo).
//  Side by side: the map is cut across its long side along a winding line; each scene is built in its own part (the first
//   takes the side the seed picks) and kept to it, then the seam is blended: the sides are levelled to meet, heights are
//   eased across the line, paths near it are joined across, and every patch of ground is made reachable.
//  Blended: one recipe. The first scene gives the land (hills, water, ledges, mesas, peaks, and a landform it is built
//   round: a cove's sea, a pass's valley, a ford's river), its vegetation and look; the second gives the
//   centrepiece (a town, a castle, ruins, a camp).
const STEP_LAND = new Set(['hills']),
  STEP_TAIL = new Set(['land', 'ecology', 'connect']),
  // centrepieces that are themselves the lie of the land, kept from the first scene in a blend
  STEP_FORM = new Set([
    'cove',
    'pass',
    'ambush',
    'ford',
    'cliff',
    'seafort',
    'harbour',
    'chasm',
    'frozen',
    'forest',
    'gorge',
    'swamp',
    'mountain',
    'canyon',
    'oasis'
  ]);
// centrepieces that lay their own ground (24j, 24k) and need more room round their middle than a castle
const STEP_SITE = new Set(['fort', 'camp', 'farm', 'ruins', 'hill', 'grave', 'circle', 'quarry', 'bones', 'oasis']);
function blendRecipe(a, b) {
  const A = SC2[a],
    B = SC2[b],
    pick = (L, f) => L.filter(s => f(s[0])),
    core = n => !STEP_LAND.has(n) && !STEP_TAIL.has(n),
    place = L => L.some(s => core(s[0]) && !STEP_FORM.has(s[0]));
  // a place on land, whichever of the two was named first: a fort and a ford make a fort by a ford, not a ford alone
  if (place(A) && !place(B) && !B.some(s => STEP_FORM.has(s[0]) && ['seafort', 'harbour'].includes(s[0])))
    return blendRecipe(b, a);
  const ld = A.find(s => s[0] === 'land'),
    // the second scene's own landform is dropped when the first brings one (two rivers or two seas would fight over the middle)
    isLand = n => STEP_FORM.has(n);
  let formA = pick(A, n => STEP_FORM.has(n)),
    landA = formA.some(f => isLand(f[0]));
  // ...unless the second scene is nothing but its landform (a frozen lake, a chasm): then its land wins and the first's goes.
  // An oasis is both: land for a camp to stand on, and a place that can lie in somebody else's canyon.
  if (landA && B.some(s => isLand(s[0])) && !B.some(s => s[0] === 'oasis' || (core(s[0]) && !STEP_FORM.has(s[0])))) {
    formA = formA.filter(f => !isLand(f[0]));
    landA = false;
  }
  const coreB = pick(B, n => core(n) && !(landA && isLand(n) && n !== 'oasis'));
  return [
    ...pick(A, n => STEP_LAND.has(n)),
    ...formA,
    ...(landA ? [['recentre', 0, coreB.some(q => STEP_SITE.has(q[0])) ? 18 : 0]] : []),
    ...coreB.filter(s => !formA.some(f => f[0] === s[0])),
    ...(landA ? [['reland', 0, 0]] : []),
    ...LTAIL(ld ? ld[3] : 'open')
  ];
}
// Blend step after a landform (a ford's river, a cove's sea, a pass's lake): the centrepiece moves to the nearest place where a
// square about the size of a castle with its moat is driest, clearest of roads and inside the outline (water near the middle counts double), so a castle or a town is not built across the river or its bridge.
// Its centre stays far enough in from the edges for a castle and its moat to fit (13 squares: a blend in one part of three
// has little room), unless the region is too small for that, when the old margin of 8 applies.
SCF.recentre = (RG, sd, am) => {
  const L = LAY;
  if (!L) return;
  const R = L.rc * 1.05 + 5,
    R2 = L.rc * 0.886,
    {t} = S,
    fits = E => RG[2] + 1 - RG[0] >= 2 * E && RG[3] + 1 - RG[1] >= 2 * E,
    E =
      [am || 13, 15, 13]
        .filter(q => q <= (am || 13))
        .map(q => Math.max(L.rc, q))
        .find(fits) || Math.max(L.rc, 8),
    x0 = Math.ceil(RG[0] + E),
    x1 = Math.floor(RG[2] + 1 - E),
    y0 = Math.ceil(RG[1] + E),
    y1 = Math.floor(RG[3] + 1 - E);
  // a summed-area table of how bad each square is (water, rock and squares outside the outline 10, roads 3), so each candidate's
  // square costs four lookups: the castle-sized square, plus a square the size of the castle itself counted again
  const A = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      row +=
        t[i] === WATER || t[i] >= ROCK || S.r[i] === R_ICE || !inReg(x, y) ? 10 : S.f[i] ? 30 : S.c[i] & C_PATH ? 3 : 0;
      A[(y + 1) * (W + 1) + x + 1] = A[y * (W + 1) + x + 1] + row;
    }
  }
  const box = (cx, cy, r) => {
    const a = cl(Math.floor(cx - r), 0, W),
      b = cl(Math.floor(cx + r) + 1, 0, W),
      c = cl(Math.floor(cy - r), 0, H),
      d = cl(Math.floor(cy + r) + 1, 0, H);
    return A[d * (W + 1) + b] - A[c * (W + 1) + b] - A[d * (W + 1) + a] + A[c * (W + 1) + a];
  };
  let best = null;
  for (let cy = y0; cy <= y1; cy += 2)
    for (let cx = x0; cx <= x1; cx += 2) {
      if (!inReg(cx, cy)) continue;
      const sc = (box(cx, cy, R) + box(cx, cy, R2)) * 4 + Math.hypot(cx - L.cx, cy - L.cy);
      if (!best || sc < best[0]) best = [sc, cx, cy];
    }
  if (best) {
    L.cx = best[1];
    L.cy = best[2];
  }
  // the place the first scene was about is no longer what the map is about
  delete L.core;
  delete L.main;
  L.wet = {e: S.e.slice(), t: S.t.slice(), r: S.r.slice(), f: S.f.slice(), pr: new Set(PR), n: (GEN.keep || []).length};
};
// After the centrepiece: water it took away outside its own grounds (and the square round them) comes back, so a river runs
// on up to a castle or into its moat instead of stopping short of it.
SCF.reland = () => {
  const L = LAY;
  if (!L || !L.wet) return;
  if (L.flat && L.core) {
    relandAll();
    return;
  }
  const {e, t, r} = L.wet,
    K = new Uint8Array(W * H);
  for (const i of (GEN.keep || []).slice(L.wet.n)) K[i] = 1;
  for (const q of ST) K[q.y * W + q.x] = 2;
  const near = i => {
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx,
            Y = y + dy;
          if (X >= 0 && Y >= 0 && X < W && Y < H && K[Y * W + X] === 1) return true;
        }
      return false;
    },
    walled = i => {
      const x = i % W,
        y = (i / W) | 0;
      return S.hw[y * W + x] || S.hw[(y + 1) * W + x] || S.vw[y * (W + 1) + x] || S.vw[y * (W + 1) + x + 1];
    },
    back = new Set();
  // not under floors, locks, stairs, roads, paths, retaining walls or wall edges the centrepiece put there
  for (let i = 0; i < W * H; i++)
    if (
      t[i] === 3 &&
      S.t[i] !== WATER &&
      !S.f[i] &&
      !S.l[i] &&
      K[i] !== 2 &&
      !(S.c[i] & (C_TRAIL | C_ROAD | C_REVET)) &&
      !walled(i) &&
      inReg(i % W, (i / W) | 0) &&
      !near(i)
    ) {
      S.e[i] = e[i];
      S.t[i] = WATER;
      S.r[i] = r[i];
      back.add(i);
    }
  if (back.size)
    PR = PR.filter(p => p.bid || p.o || p.t === 'l' || !back.has(cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1)));
  // a settlement levels the ground it stands on: what lies by the water slopes down to it again, so the banks aren't walls
  if (back.size && L.no) {
    const Q = [...back].map(i => [i, 0, S.e[i]]),
      seen = new Set(back);
    for (let k = 0; k < Q.length; k++) {
      const [i, d, w] = Q[k],
        x = i % W,
        y = (i / W) | 0;
      if (d > 4) continue;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy,
          j = Y * W + X;
        if (
          X < 0 ||
          Y < 0 ||
          X >= W ||
          Y >= H ||
          seen.has(j) ||
          S.t[j] > STONE ||
          S.f[j] ||
          L.no[j] ||
          K[j] ||
          S.l[j] ||
          !inReg(X, Y)
        )
          continue;
        seen.add(j);
        S.e[j] = Math.min(S.e[j], w + 2 + d);
        Q.push([j, d + 1, w]);
      }
    }
  }
  delete L.wet;
};
// A centrepiece that lays its own ground first (24i's ground: a fort, a farm, a graveyard) keeps it only where it stands: round
// that, over eight squares or so, the first scene's hills, water and cliffs come back. The whole centrepiece is lifted or
// sunk to the height of the land it was put on. Its roads run on over the first scene's ground: through water as a ford,
// over a chasm on planks.
function relandAll() {
  const L = LAY,
    {e: E, t: T, r: R, f: F, pr, n: n0} = L.wet,
    N = W * H,
    C = L.core.slice(),
    K = new Uint8Array(N),
    sq = p => cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1);
  delete L.wet;
  delete L.flat;
  for (const i of (GEN.keep || []).slice(n0)) K[i] = 1;
  for (let i = 0; i < N; i++) if (S.f[i] && S.f[i] !== F[i]) C[i] = 1;
  for (const q of ST) C[q.y * W + q.x] = 1;
  // A stream the centrepiece brought along would run over the first scene's cliffs, or across its river: where the land has
  // either, only the water of the place itself (a moat, a pond) stays, and the footbridges over the rest become path again.
  {
    let lo = 99,
      hi = -99,
      nw = 0;
    for (let i = 0; i < N; i++)
      if (inReg(i % W, (i / W) | 0)) {
        if (T[i] === WATER) nw++;
        else if (T[i] < WATER) {
          lo = Math.min(lo, E[i]);
          hi = Math.max(hi, E[i]);
        }
      }
    if (nw > 60 || hi - lo > 7) {
      const G = distTo(L.core, 9),
        Q = [],
        gone = new Uint8Array(N),
        was = new Uint8Array(N);
      // (a stream that only brushes past goes altogether; one that fills a moat stops at it)
      for (let i = 0; i < N; i++) {
        if (was[i] || S.t[i] !== WATER || S.f[i]) continue;
        const q = [i];
        let far = 0;
        was[i] = 1;
        for (let k = 0; k < q.length; k++) {
          const j = q[k],
            x = j % W,
            y = (j / W) | 0;
          if (G[j] > 2) far++;
          for (const [dx, dy] of D) {
            const X = x + dx,
              Y = y + dy,
              m = Y * W + X;
            if (X >= 0 && Y >= 0 && X < W && Y < H && !was[m] && S.t[m] === WATER && !S.f[m]) {
              was[m] = 1;
              q.push(m);
            }
          }
        }
        for (const j of q) if (G[j] > 2 || far > q.length * 0.45) gone[j] = 1;
      }
      for (let i = 0; i < N; i++)
        if (gone[i]) {
          S.t[i] = GRASS;
          S.r[i] = 0;
          C[i] = 0;
          Q.push([i, 0]);
        }
      const seen = new Set(Q.map(q => q[0]));
      for (let k = 0; k < Q.length; k++) {
        const [i, d] = Q[k],
          x = i % W,
          y = (i / W) | 0;
        let h = -99;
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy,
            j = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          if (S.t[j] !== WATER) h = Math.max(h, S.e[j]);
          if (
            d < 6 &&
            !seen.has(j) &&
            S.f[j] === F_WOOD &&
            !F[j] &&
            !(dx ? S.vw[y * (W + 1) + Math.max(x, X)] : S.hw[Math.max(y, Y) * W + x])
          ) {
            seen.add(j);
            S.f[j] = 0;
            S.t[j] = DIRT;
            S.c[j] |= C_TRAIL;
            C[j] = 0;
            Q.push([j, d + 1]);
          }
        }
        if (h > S.e[i]) S.e[i] = h;
      }
      if (Q.length) PR = PR.filter(p => pr.has(p) || p.bid || p.t !== 'A' || S.t[sq(p)] === WATER);
    }
  }
  const D0 = distTo(C, 30),
    df = [];
  let top = -8;
  for (let i = 0; i < N; i++) {
    if (C[i]) top = Math.max(top, S.e[i]);
    if (D0[i] >= 3 && D0[i] <= 9 && T[i] < WATER && S.t[i] < WATER && !F[i]) df.push(E[i] - S.e[i]);
  }
  df.sort((a, b) => a - b);
  const up = Math.min(24 - top, Math.max(-2, df.length ? df[df.length >> 1] : 0)),
    road = new Set();
  let sn = 0,
    nn = 0;
  for (let i = 0; i < N; i++)
    if (inReg(i % W, (i / W) | 0)) {
      nn++;
      if (S.b[i] === B_DESERT) sn++;
    }
  const sand = sn < nn * 0.6; // (a beach does not climb the hill; a desert does)
  for (let i = 0; i < N; i++) {
    if (S.l[i] || !inReg(i % W, (i / W) | 0)) continue;
    const w = sm(1.5, 8, D0[i]),
      b = cl(S.e[i] + up, -8, 24),
      rd = S.c[i] & C_PATH && K[i],
      wa = T[i] === WATER || T[i] === CHASM;
    if (w < 0.5 && sand && S.b[i] === B_DESERT) {
      S.b[i] = 0;
      S.g[i] &= ~G_BIOME;
    }
    if (w < 0.5) {
      S.e[i] = Math.round(b + (wa ? 0 : (E[i] - b) * w));
    } else if (F[i]) {
      S.e[i] = E[i];
      S.t[i] = T[i];
      S.f[i] = F[i];
      S.r[i] = R[i];
    } else if (wa && rd) {
      if (T[i] === WATER) {
        S.e[i] = E[i] + 1;
        S.t[i] = DIRT;
        S.r[i] = R_ROCKS;
      } else {
        S.e[i] = b;
        S.t[i] = DIRT;
        S.f[i] = F_WOOD;
        S.r[i] = 0;
      }
      S.c[i] &= ~C_PATH;
    } else if (wa) {
      S.e[i] = E[i];
      S.t[i] = T[i];
      S.r[i] = R[i];
      S.c[i] &= ~C_PATH;
    } else if (S.t[i] === WATER) S.e[i] = Math.min(b, E[i] - 1);
    else {
      S.e[i] = Math.round(b + (E[i] - b) * w);
      if (rd) road.add(i);
      else {
        S.t[i] = T[i];
        if (!K[i]) S.r[i] = R[i];
      }
    }
  }
  PR = PR.filter(p => {
    if (!p.g || p.bid) return true;
    const i = sq(p);
    if (pr.has(p)) return D0[i] > 3 || (p.t === 'A' && S.t[i] === WATER);
    return sm(1.5, 8, D0[i]) < 0.5 || (S.t[i] < WATER && !F[i]);
  });
  // the roads find an even grade again, and the banks of whatever water the centrepiece brought slope down to it
  for (let k = 0; k < 6; k++)
    for (const i of road) {
      let a = 0,
        n = 0;
      for (const [dx, dy] of D) {
        const j = i + dx + dy * W;
        if (road.has(j)) {
          a += S.e[j];
          n++;
        }
      }
      if (n > 1 && Math.abs(a / n - S.e[i]) >= 1) S.e[i] = Math.round((a / n + S.e[i]) / 2);
    }
  longSteps();
  tidySteps();
  // no field is ploughed down a cliff, no fence runs over one, and none of it lies at the bottom of a gorge
  const lv = [];
  for (let i = 0; i < N; i++) if (L.core[i]) lv.push(S.e[i]);
  lv.sort((p, q) => p - q);
  const low = lv.length ? lv[lv.length >> 1] : 0,
    steep = i => {
      const x = i % W,
        y = (i / W) | 0;
      return D.some(([dx, dy]) => {
        const X = x + dx,
          Y = y + dy;
        return X >= 0 && Y >= 0 && X < W && Y < H && Math.abs(S.e[Y * W + X] - S.e[i]) >= CLF;
      });
    };
  for (let i = 0; i < N; i++) {
    if (D0[i] < 2.5 || S.f[i]) continue;
    const x = i % W,
      y = (i / W) | 0,
      dn = S.e[i] < low - 5;
    if (S.r[i] === R_CROP && (dn || steep(i))) S.r[i] = 0;
    if (y && S.hw[i] && (dn || Math.abs(S.e[i] - S.e[i - W]) >= CLF)) S.hw[i] = 0;
    const v = y * (W + 1) + x;
    if (x && S.vw[v] && (dn || Math.abs(S.e[i] - S.e[i - 1]) >= CLF)) S.vw[v] = 0;
  }
}
// The map (or the outlined region) cut in two along a winding line, across its long side unless op.cut is 's' (then
// across its short side). s(u) is where the line crosses row (or column) u: it swings about a fifth of the width either
// way in long bends, with smaller meanders and a ragged edge. op.f is the first scene's share (.5 even, up to .7 either
// way; the swing narrows as a part gets smaller, and the line stays at least about a fifth of the width from either side), op.side 'a' puts
// the first scene left or on top, 'b' right or below, otherwise the seed decides. side[i]: 0 for the first scene's
// ground, 1 for the second's, -1 outside. Each scene's centre is put deep in its own ground, away from the bends.
function comboSplit(RG, sd, base, op) {
  op = op || {};
  const lg = RG[2] - RG[0] >= RG[3] - RG[1],
    hz = op.cut === 's' ? !lg : lg,
    lo = hz ? RG[0] : RG[1],
    hi = hz ? RG[2] : RG[3],
    span = hi - lo + 1,
    flip = op.side === 'a' ? false : op.side === 'b' ? true : hash(sd, 5, 2207) < 0.5,
    f = cl(+op.f || 0.5, 0.3, 0.7),
    f0 = flip ? 1 - f : f,
    mid = lo + span * f0,
    sw = cl((Math.min(f0, 1 - f0) - 0.17) / 0.33, 0.35, 1),
    U0 = hz ? RG[1] : RG[0],
    U1 = hz ? RG[3] : RG[2],
    L = U1 - U0 + 1,
    n = (u, f, k) => cl((vn(u * f, sd * 0.001, k) - 0.5) * 2.6, -1, 1),
    sv = new Float32Array(L);
  for (let u = U0; u <= U1; u++)
    sv[u - U0] = cl(
      mid + span * sw * (0.2 * n(u, 2.4 / L, 2211) + 0.07 * n(u, 7.5 / L, 2212)) + 0.7 * n(u, 0.5, 2213),
      lo + span * Math.min(0.25, f0 - 0.08),
      hi + 1 - span * Math.min(0.25, 1 - f0 - 0.08)
    );
  const s = u => sv[cl(u, U0, U1) - U0],
    side = new Int8Array(W * H).fill(-1),
    M = [new Uint8Array(W * H), new Uint8Array(W * H)],
    box = [
      [W, H, -1, -1],
      [W, H, -1, -1]
    ],
    cs = [
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0]
    ];
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) {
      const i = y * W + x;
      if (base && !base[i]) continue;
      const u = hz ? y : x,
        v = hz ? x : y,
        d = v + 0.5 - s(u);
      let k = d < 0 ? 0 : 1;
      if (flip) k = 1 - k;
      side[i] = k;
      M[k][i] = 1;
      const B = box[k];
      if (x < B[0]) B[0] = x;
      if (y < B[1]) B[1] = y;
      if (x > B[2]) B[2] = x;
      if (y > B[3]) B[3] = y;
      const c = cs[k];
      c[0] += x + 0.5;
      c[1] += y + 0.5;
      c[2]++;
      if (Math.abs(d) > span * 0.2) {
        c[3] += x + 0.5;
        c[4] += y + 0.5;
        c[5]++;
      }
    }
  const cen = cs.map(c =>
    c[5] > 20 ? [c[3] / c[5], c[4] / c[5]] : [c[0] / Math.max(1, c[2]), c[1] / Math.max(1, c[2])]
  );
  return {hz, RG, s, side, M, box, cen, U0, U1, mid, span};
}
// A scene built in one part keeps to it: whatever it changed outside its mask M is put back afterwards (ground, walls,
// props, stairs), and a building it put up that reaches outside comes down again with its furniture.
function comboGuard(M, fn) {
  const K = ['e', 't', 'r', 'l', 'g', 'k', 'b', 'f', 'c'],
    s0 = {};
  for (const k of K) s0[k] = S[k].slice();
  const hw0 = S.hw.slice(),
    vw0 = S.vw.slice(),
    P0 = new Set(PR),
    ST0 = new Set(ST),
    BL0 = new Set(BL),
    OB0 = new Set(OB),
    out = i => !M[i],
    cellOf = p => cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1);
  fn();
  const gone = new Set();
  for (const b of BL) {
    if (BL0.has(b)) continue;
    let o = false;
    for (let y = b.y0; y <= b.y1 && !o; y++)
      for (let x = b.x0; x <= b.x1; x++)
        if (x < 0 || y < 0 || x >= W || y >= H || out(y * W + x)) {
          o = true;
          break;
        }
    if (o) {
      bRestore(b);
      gone.add(b);
    }
  }
  if (gone.size) {
    const ids = new Set([...gone].map(b => b.id));
    BL = BL.filter(b => !gone.has(b));
    PR = PR.filter(p => !(p.bid && ids.has(p.bid)));
  }
  for (const k of K) {
    const a = S[k],
      o = s0[k];
    for (let i = 0; i < W * H; i++) if (out(i)) a[i] = o[i];
  }
  for (let y = 0; y <= H; y++)
    for (let x = 0; x < W; x++) {
      const A = y > 0 ? (y - 1) * W + x : -1,
        B = y < H ? y * W + x : -1;
      if ((A < 0 || out(A)) && (B < 0 || out(B))) S.hw[y * W + x] = hw0[y * W + x];
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x <= W; x++) {
      const A = x > 0 ? y * W + x - 1 : -1,
        B = x < W ? y * W + x : -1;
      if ((A < 0 || out(A)) && (B < 0 || out(B))) S.vw[y * (W + 1) + x] = vw0[y * (W + 1) + x];
    }
  const PN = new Set(PR);
  PR = PR.filter(p => P0.has(p) || !out(cellOf(p)));
  for (const p of P0) if (out(cellOf(p)) && !PN.has(p)) PR.push(p);
  const SN = new Set(ST);
  ST = ST.filter(q => ST0.has(q) || !out(q.y * W + q.x));
  for (const q of ST0) if (out(q.y * W + q.x) && !SN.has(q)) ST.push(q);
  // a shape the scene laid keeps only its squares inside the part (the rest were put back above), so lifting or dragging
  // it later never lays its old ground over the other scene; one left with no squares goes
  const trim = A => {
    if (!A) return;
    const keep = A.c.map(i => !out(i));
    for (const k of ['c', 'e', 't', 'cc', 'l', 'r', 'f', 'b']) if (A[k]) A[k] = A[k].filter((_, j) => keep[j]);
    if (A.pr) A.pr = A.pr.filter(p => !out(cellOf(p)));
    if (A.st) A.st = A.st.filter(q => !out(q.y * W + q.x));
  };
  OB = OB.filter(o => {
    if (OB0.has(o)) return true;
    trim(o.u);
    trim(o.fz);
    if (o.cells) o.cells = o.cells.filter(i => !out(i));
    return !o.u || o.u.c.length > 0;
  });
}
// Level the two sides before blending: the difference between their ground along the line (medians of the dry squares
// within 4 of it) is taken out by raising the low side when it has no water, else by lowering the high side (lowering
// never leaves water above the water level). Buildings come down and go up again on the moved ground; stairs keep
// meeting it; shapes remember it moved, as with Invert heights.
function comboLevel(sp) {
  const {hz, s, side} = sp,
    {e, t} = S,
    box = [[], []],
    near = [[], []];
  for (let i = 0; i < W * H; i++) {
    const k = side[i];
    if (k < 0) continue;
    box[k].push(i);
    const x = i % W,
      y = (i / W) | 0;
    if (t[i] < WATER && Math.abs((hz ? x : y) + 0.5 - s(hz ? y : x)) < 4) near[k].push(e[i]);
  }
  if (!near[0].length || !near[1].length) return 0;
  const med = a => {
      a.sort((p, q) => p - q);
      return a[a.length >> 1];
    },
    m = [med(near[0]), med(near[1])],
    hiK = m[0] > m[1] ? 0 : 1,
    d = Math.abs(m[0] - m[1]);
  if (d < CLF) return 0;
  const wet = k => box[k].some(i => t[i] === WATER),
    k = wet(1 - hiK) ? hiK : 1 - hiK,
    dd = k === hiK ? -d : d,
    K = new Set(box[k].filter(i => !S.l[i]));
  const BB = BL.filter(b => K.has(b.y0 * W + b.x0));
  BB.forEach(bRestore);
  for (const i of K) e[i] = cl(e[i] + dd, -8, 24);
  for (const o of OB) {
    for (const A of [o.u, o.fz])
      if (A)
        A.c.forEach((i, j) => {
          if (K.has(i)) A.e[j] = cl(A.e[j] + dd, -8, 24);
        });
    if ((o.cells || []).some(i => K.has(i))) {
      if (o.k === 'terrace' && o.h != null) o.h = cl(o.h + dd, -8, 24);
      if (o.k === 'flight' && o.e1 != null) o.e1 = cl(o.e1 + dd, -8, 24);
    }
  }
  BB.forEach(b => bBuild(b));
  const wm = wmax();
  for (const i of K) if (t[i] === WATER && e[i] > wm) t[i] = GRASS;
  return dd;
}
// A river cut off at the line runs on into the other part: to the water there if some is near, else over open ground to the edge
// of the map, round whatever was built and well clear of the middle. It never runs uphill; a road or path it meets fords it.
// Returns the squares the seam must leave alone.
function comboRivers(sp, sd) {
  const {hz, s, side, RG} = sp,
    {e, t} = S,
    N = W * H,
    out = new Uint8Array(N),
    bl = new Uint8Array(N),
    id = new Int32Array(N).fill(-1),
    Q = [],
    st = new Set(ST.map(q => q.y * W + q.x)),
    dl = i => Math.abs((hz ? i % W : (i / W) | 0) + 0.5 - s(hz ? (i / W) | 0 : i % W)),
    un = i => (hz ? (i / W) | 0 : i % W),
    rim = i => {
      const x = i % W,
        y = (i / W) | 0;
      return x === RG[0] || y === RG[1] || x === RG[2] || y === RG[3];
    };
  for (let i = 0; i < N; i++) {
    const v = i + ((i / W) | 0);
    if (
      side[i] < 0 ||
      S.f[i] ||
      S.l[i] ||
      st.has(i) ||
      t[i] >= ROCK ||
      S.hw[i] ||
      S.hw[i + W] ||
      S.vw[v] ||
      S.vw[v + 1]
    )
      bl[i] = 1;
  }
  const far = distTo(bl, 9),
    flood = () => {
      id.fill(-1);
      Q.length = 0;
      for (let i = 0; i < N; i++) {
        if (t[i] !== WATER || id[i] >= 0 || side[i] < 0) continue;
        const q = [i],
          n = Q.length;
        id[i] = n;
        for (let k = 0; k < q.length; k++) {
          const x = q[k] % W,
            y = (q[k] / W) | 0;
          for (const [dx, dy] of D) {
            const j = (y + dy) * W + x + dx;
            if (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H || t[j] !== WATER || id[j] >= 0 || side[j] < 0)
              continue;
            id[j] = n;
            q.push(j);
          }
        }
        Q.push(q);
      }
    };
  flood();
  // the mouths: where a river's squares meet the line, no wider than a river is, with water leading away on one side only
  const mouths = [];
  for (const q of Q) {
    if (q.length < 25) continue;
    for (const a of [0, 1]) {
      const own = q.filter(i => side[i] === a);
      if (q.length - own.length > 4 || Math.max(...own.map(dl)) < 9) continue;
      const at = own.filter(i => dl(i) < 1.3).sort((i, j) => un(i) - un(j));
      for (let k = 0; k < at.length;) {
        let m = k + 1;
        while (m < at.length && un(at[m]) - un(at[m - 1]) < 3) m++;
        const g = at.slice(k, m);
        k = m;
        if (un(g[g.length - 1]) - un(g[0]) > 8) continue;
        const cx = g.reduce((z, i) => z + (i % W), 0) / g.length,
          cy = g.reduce((z, i) => z + ((i / W) | 0), 0) / g.length,
          R = i => Math.hypot((i % W) - cx, ((i / W) | 0) - cy);
        const ring = new Set(own.filter(i => R(i) >= 6 && R(i) < 8));
        let arms = 0;
        while (ring.size) {
          arms++;
          const f = [ring.values().next().value];
          ring.delete(f[0]);
          for (const i of f)
            for (let dy = -1; dy < 2; dy++)
              for (let dx = -1; dx < 2; dx++) {
                const j = i + dy * W + dx;
                if (ring.delete(j)) f.push(j);
              }
        }
        if (arms !== 1) continue;
        const nr = own.filter(i => R(i) < 9);
        mouths.push({
          g,
          a,
          R,
          up: own.filter(i => R(i) < 15),
          n: id[g[0]],
          hw: cl(nr.length / 19, 0.95, 2.3),
          wl: Math.min(...nr.map(i => e[i])),
          nr
        });
      }
    }
  }
  for (const m of mouths) {
    const b = 1 - m.a,
      c = sp.cen[b],
      Dd = new Float64Array(N).fill(1e9),
      from = new Int32Array(N).fill(-1),
      B = [],
      push = (d, i) => {
        const k = (d * 2) | 0;
        (B[k] || (B[k] = [])).push(i);
      };
    for (const i of m.up) {
      Dd[i] = m.R(i) * 1.6;
      push(Dd[i], i);
    }
    let goal = -1,
      best = 1e9;
    for (let k = 0; k < B.length && k <= best * 2; k++)
      for (const i of B[k] || []) {
        if (((Dd[i] * 2) | 0) !== k) continue;
        const wet = t[i] === WATER && id[i] !== m.n && side[i] === b;
        if (side[i] === b && (wet || rim(i))) {
          const d = Dd[i] + (wet ? 0 : 8);
          if (d < best) {
            best = d;
            goal = i;
          }
          continue;
        }
        const x = i % W,
          y = (i / W) | 0;
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy,
            j = Y * W + X;
          if (
            X < 0 ||
            Y < 0 ||
            X >= W ||
            Y >= H ||
            bl[j] ||
            (side[j] === m.a && (dl(j) > 9 || id[j] === m.n)) ||
            far[j] < m.hw + 0.4
          )
            continue;
          const r = Math.hypot(X - c[0], Y - c[1]),
            d =
              Dd[i] +
              1 +
              Math.max(0, m.hw + 3 - far[j]) * 1.5 +
              (S.c[j] & C_PATH ? 2.5 : 0) +
              Math.max(0, e[j] - m.wl - 1) * 0.7 +
              (S.r[j] === R_CROP ? 2 : 0) +
              Math.max(0, 13 - r) * 0.7 +
              4 * vn(X * 0.1, Y * 0.1, sd + 2251);
          if (d < Dd[j]) {
            Dd[j] = d;
            from[j] = i;
            push(d, j);
          }
        }
      }
    if (goal < 0) continue;
    const P = [];
    for (let i = goal; i >= 0; i = from[i]) P.push(i);
    P.reverse();
    // it leaves its bed where the way is open: what lies beyond silts up
    const cut = m.R(P[0]) - m.hw * 1.6;
    if (cut > 1)
      for (const i of m.up)
        if (m.R(i) < cut) {
          t[i] = DIRT;
          e[i] = m.wl + 1;
          S.r[i] = vn((i % W) * 0.3, ((i / W) | 0) * 0.3, sd + 2254) > 0.5 ? R_MUD : R_REEDS;
        }
    const wt = t[goal] === WATER ? e[goal] : -8,
      L = [];
    let w = m.wl;
    P.forEach((i, j) => {
      let x = 0,
        y = 0,
        n = 0;
      for (let k = Math.max(0, j - 3); k <= Math.min(P.length - 1, j + 3); k++) {
        x += (P[k] % W) + 0.5;
        y += ((P[k] / W) | 0) + 0.5;
        n++;
      }
      w = Math.min(w, Math.max(e[i] - 1, wt, w - 1));
      L.push([x / n, y / n, w]);
    });
    // and it winds where it has room
    const L0 = L.map(l => l.slice()),
      M = L.length;
    for (let j = 1; j < M - 1; j++) {
      const a = L0[Math.max(0, j - 3)],
        c2 = L0[Math.min(M - 1, j + 3)],
        dx = c2[0] - a[0],
        dy = c2[1] - a[1],
        l = Math.hypot(dx, dy) || 1,
        f = far[P[j]] - m.hw - 1.2,
        o = (vn(j * 0.13, sd % 97, sd + 2255) - 0.5) * 9 * Math.min(1, j / 6, (M - 1 - j) / 5);
      if (f <= 0) continue;
      L[j][0] -= (dy / l) * cl(o, -f, f);
      L[j][1] += (dx / l) * cl(o, -f, f);
    }
    {
      const l = L[L.length - 1],
        i = goal;
      L.push([(i % W) + 0.5, ((i / W) | 0) + 0.5, l[2]]);
    }
    const own = new Set(),
      bm = S.b[m.g[0]];
    for (let i = 0; i < N; i++) {
      if (side[i] < 0 || bl[i] || t[i] === WATER) continue;
      const x = (i % W) + 0.5,
        y = ((i / W) | 0) + 0.5;
      let d = 99,
        lv = 0;
      for (const l of L) {
        const q = Math.hypot(l[0] - x, l[1] - y);
        if (q < d) {
          d = q;
          lv = l[2];
        }
      }
      const hw = m.hw + (vn(x * 0.3, y * 0.3, sd + 2252) - 0.5) * 0.9,
        rd = S.c[i] & C_PATH;
      if (d > hw + 5) continue;
      if (d <= hw) {
        own.add(i);
        out[i] = 1;
        if (rd) {
          t[i] = DIRT;
          S.r[i] = R_ROCKS;
          e[i] = lv + 1;
        } else {
          t[i] = WATER;
          e[i] = lv;
          S.r[i] = 0;
          S.c[i] &= ~C_LITTER;
          S.b[i] = bm;
        }
        continue;
      }
      e[i] = Math.min(e[i], lv + 1 + Math.ceil((d - hw) * 1.2));
      if (d < hw + 3) out[i] = 1;
      if (!rd && d < hw + 1.5 && t[i] < WATER) {
        const v = vn(x * 0.25, y * 0.25, sd + 2253);
        if (v > 0.6) S.r[i] = R_REEDS;
        else if (v < 0.36) {
          S.r[i] = R_MUD;
          t[i] = DIRT;
        }
      }
    }
    PR = PR.filter(p => !p.g || p.bid || !own.has((p.y | 0) * W + (p.x | 0)));
    for (const i of m.nr) out[i] = 1;
    flood();
  }
  return out;
}
// Blend the seam: level the sides, ease heights across the line, join paths across it, make every patch reachable.
function comboSeam(sp, sd) {
  const {hz, s, side, RG} = sp,
    {e, t} = S,
    B = 5,
    stm = new Set(ST.map(q => q.y * W + q.x)),
    fixed = i => S.f[i] || S.l[i] || stm.has(i) || t[i] >= ROCK || S.c[i] & (C_ROAD | C_REVET) || riv[i],
    dist = i => {
      const x = i % W,
        y = (i / W) | 0;
      return Math.abs((hz ? x : y) + 0.5 - s(hz ? y : x));
    };
  comboLevel(sp);
  const riv = comboRivers(sp, sd);
  // feather the seam (never onto a path, which keeps its ground clear): a square near the line may take the cover, biome, litter, plants and rocks of its mirror image across it,
  // more often the closer it is, and trees and bushes thin out along the line
  {
    const FB = 3.5,
      r0 = S.r.slice(),
      b0 = S.b.slice(),
      g0 = S.g.slice(),
      c0 = S.c.slice(),
      tk = new Map();
    for (let i = 0; i < W * H; i++) {
      if (side[i] < 0 || fixed(i)) continue;
      const d = dist(i);
      if (d >= FB) continue;
      const x = i % W,
        y = (i / W) | 0,
        u = hz ? y : x,
        v = hz ? x : y,
        m = Math.floor(2 * s(u) - (v + 0.5));
      const j = hz ? u * W + m : m * W + u;
      if (
        m < 0 ||
        m >= (hz ? W : H) ||
        side[j] < 0 ||
        side[j] === side[i] ||
        fixed(j) ||
        S.t[j] >= WATER ||
        S.t[i] >= WATER ||
        c0[i] & C_TRAIL
      )
        continue;
      if (hash(x, y, sd + 2240) > 0.6 * (1 - d / FB)) continue;
      setRough(i, r0[j]);
      S.b[i] = b0[j];
      S.g[i] = (g0[i] & ~G_BIOME) | (g0[j] & G_BIOME);
      S.c[i] = (c0[i] & ~C_LITTER) | (c0[j] & C_LITTER);
      tk.set(i, j);
    }
    const nat = p => p.g && !p.bid && !p.o && !isCamp(p) && !isFurn(p) && p.t !== 'l',
      cellOf = p => cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1),
      add = [];
    for (const p of PR) {
      if (!nat(p)) continue;
      const j = cellOf(p),
        x = j % W,
        y = (j / W) | 0,
        u = hz ? y : x,
        su = s(u),
        q = Object.assign({}, p);
      if (hz) q.x = 2 * su - p.x;
      else q.y = 2 * su - p.y;
      if (q.x < 0 || q.y < 0 || q.x >= W || q.y >= H) continue;
      const i = cellOf(q);
      if (tk.get(i) === j) add.push(q);
    }
    PR = PR.filter(p => {
      if (!nat(p)) return true;
      const i = cellOf(p);
      if (tk.has(i)) return false;
      return !(
        (p.t === 't' || p.t === 'b') &&
        dist(i) < 2 &&
        hash(Math.round(p.x * 7), Math.round(p.y * 7), sd + 2241) < 0.3 * (1 - dist(i) / 2)
      );
    }).concat(add);
  }
  // ease heights across the line (big drops stay as cliffs, which connect then ramps or the climbers use)
  const f = Float32Array.from(e),
    band = [];
  for (let i = 0; i < W * H; i++) if (side[i] >= 0 && !fixed(i) && dist(i) < B) band.push(i);
  for (let it = 0; it < 6; it++) {
    const n = f.slice();
    for (const i of band) {
      const w = 1 - dist(i) / B,
        x = i % W,
        y = (i / W) | 0;
      let sm = 0,
        c = 0;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X;
        if (side[j] < 0 || Math.abs(f[j] - f[i]) >= 2 * CLF) continue;
        sm += f[j];
        c++;
      }
      if (c) n[i] = f[i] + (sm / c - f[i]) * 0.7 * w;
    }
    f.set(n);
  }
  const wm = wmax();
  for (const i of band) {
    const v = Math.round(f[i]);
    if (v !== e[i]) {
      e[i] = cl(v, -8, 24);
      if (t[i] === WATER && e[i] > wm) t[i] = GRASS;
    }
  }
  // join paths across: from up to two path or road squares near the line on one side to the nearest path on the other
  const near = [[], []];
  for (let i = 0; i < W * H; i++) {
    if (side[i] < 0 || !(S.c[i] & C_PATH)) continue;
    const d = dist(i);
    if (d < 7) near[side[i]].push([hz ? (i / W) | 0 : i % W, d, i]);
  }
  const from = near[0].length >= near[1].length ? 0 : 1,
    to = 1 - from,
    seeds = [];
  for (const q of near[from].sort((a, b) => a[1] - b[1])) {
    if (seeds.every(p => Math.abs(p[0] - q[0]) >= 10)) seeds.push(q);
    if (seeds.length >= 2) break;
  }
  // recorded as generated trails (shapes), so they can be picked up and reshaped like a scene's own paths
  let joined = 0;
  const sc0 = SCN;
  SCN = true;
  try {
    for (const q of seeds) {
      const p = route(q[2], i => side[i] === to && (S.c[i] & C_PATH) > 0, sd + 2220 + q[0]);
      if (p && p.length < 4 * B + sp.span) {
        markRoute(p, 16);
        joined++;
      }
    }
  } finally {
    SCN = sc0;
  }
  connect(RG, sd + 2230);
  return joined;
}
// Side by side, each part keeps its own look: when the second scene's theme differs from the first's (which becomes the map
// theme), its part is painted with the matching biome (snow for a winter scene), so its ground, plants and rocks take its colours.
function comboLook(M, a, b) {
  const L = k => SLOOK[k] || ['meadow'],
    bix = k => BK.indexOf(k === 'verdant' ? 'meadow' : k) + 1,
    ia = bix(L(a)[0]),
    bi = bix(L(b)[3] === 'w' ? 'snow' : L(b)[0]);
  if (bi <= 0 || bi === ia) return;
  // only ground still bare or in the first scene's land: the second scene's own patches (a beach, snow on peaks) and locked squares stay
  for (let i = 0; i < W * H; i++)
    if (M[i] && !S.l[i] && (!S.b[i] || S.b[i] === ia)) {
      S.b[i] = bi;
      S.g[i] |= G_BIOME;
    }
}
// Three scenes side by side: the first cut is made as for two (the first scene's share and side as chosen), then the rest
// is cut in two the other way, so the first scene keeps a whole side and the other two share the opposite one. M, box and
// cen hold the three parts in order; seams the two cuts, the inner one first (the outer seam then levels against both).
// Each part's centre is its deepest square (farthest from the part's edges and the map's), so a castle in a quarter of
// the map gets all the room there is.
function comboSplit3(RG, sd, base, op) {
  const sp = comboSplit(RG, sd, base, op),
    B = sp.box[1],
    lg2 = B[2] - B[0] >= B[3] - B[1],
    sq = comboSplit(B, seedOf(sd, 'combo3'), sp.M[1], {cut: lg2 === !sp.hz ? 'l' : 's', f: 0.5}),
    M = [sp.M[0], sq.M[0], sq.M[1]];
  return {
    M,
    box: [sp.box[0], sq.box[0], sq.box[1]],
    cen: M.map((m, k) => comboDeep(m, [sp.cen[0], sq.cen[0], sq.cen[1]][k])),
    seams: [sq, sp]
  };
}
// The deepest square of mask M (a two-pass chamfer distance to the nearest square outside it), ties going to the one
// nearest c; c itself when M is empty.
function comboDeep(M, c) {
  const d = new Float32Array(W * H),
    R2 = 1.414;
  for (let i = 0; i < W * H; i++) d[i] = M[i] ? 1e9 : 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!d[i]) continue;
      let v = Math.min(d[i], x + 1, y + 1);
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, d[i - W] + 1);
        if (x > 0) v = Math.min(v, d[i - W - 1] + R2);
        if (x < W - 1) v = Math.min(v, d[i - W + 1] + R2);
      }
      d[i] = v;
    }
  let best = null;
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (!d[i]) continue;
      let v = Math.min(d[i], W - x, H - y);
      if (x < W - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < H - 1) {
        v = Math.min(v, d[i + W] + 1);
        if (x < W - 1) v = Math.min(v, d[i + W + 1] + R2);
        if (x > 0) v = Math.min(v, d[i + W - 1] + R2);
      }
      d[i] = v;
      const sc = v - 0.01 * Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1]);
      if (!best || sc > best[0]) best = [sc, x + 0.5, y + 0.5];
    }
  return best ? [best[1], best[2]] : c;
}
// c: a third scene. Side by side, the three each get a part (comboSplit3); blended, the first two blend in the first
// part and the third has the other part to itself.
// pk: layouts picked by hand for a, b and c ('' lets the seed pick)
function runCombo(a, b, mode, op, c, pk) {
  pk = pk || [];
  const sd = +$('#gsd').value | 0,
    reg0 = reg,
    rm0 = rmask,
    RG = reg || [0, 0, W - 1, H - 1];
  if (mode === 'b' && !c) {
    runScene(a, {list: blendRecipe(a, b), scn: {s: [a, b], m: 'b'}, lay: {[b]: pk[1], [a]: pk[0]}});
    return;
  }
  const parts = !c ? [[a], [b]] : mode === 'b' ? [[a, blendRecipe(a, b)], [c]] : [[a], [b], [c]],
    lay = k => (mode === 'b' ? (k ? {[c]: pk[2]} : {[b]: pk[1], [a]: pk[0]}) : {[parts[k][0]]: pk[k]});
  // the old map's generated walls and stairs go first, so the guards cannot put them back outside a scene's part
  push();
  clearStruct();
  const sp = parts.length === 3 ? comboSplit3(RG, sd, rm0, op) : comboSplit(RG, sd, rm0, op),
    OB0 = new Set(OB),
    l = [];
  try {
    parts.forEach(([nm, list], k) => {
      reg = sp.box[k];
      rmask = sp.M[k];
      comboGuard(sp.M[k], () =>
        runScene(nm, {
          noPush: 1,
          noLook: 1,
          keepStruct: k > 0,
          list,
          sd: k ? seedOf(sd, 'combo:' + (k > 1 ? '3:' : '') + nm) : sd,
          cen: sp.cen[k],
          lay: lay(k)
        })
      );
      l.push(GOT[nm] || '');
      if (list) l.push(GOT[b] || '');
    });
    reg = RG;
    rmask = rm0;
    parts.forEach(([nm], k) => {
      if (k) comboLook(sp.M[k], a, nm);
    });
    (sp.seams || [sp]).forEach((q, k) => comboSeam(q, sd + k * 977));
    // the seam moved some ground under the scenes' paths (levelling, easing): each shape this run made takes the squares as they are now
    for (const q of OB) if (q.g && q.u && !OB0.has(q)) obFreeze(q);
  } finally {
    reg = reg0;
    rmask = rm0;
  }
  applyLook(a);
  {
    const cs = parts.map(p => (SLOOK[p[0]] || [])[5]).find(Boolean);
    if (cs && !(SLOOK[a] || [])[5]) lookChasm(cs);
  }
  ONMAP = {s: c ? [a, b, c] : [a, b], m: mode, l};
  notesUI();
  render();
  autosave();
}
// The added scene lists repeat the scenes, less the cave (it has no outdoor seam to share). A list counts only while its row is showing.
{
  const s2 = $('#gsn2');
  s2.innerHTML = $('#gsn').innerHTML;
  const cv = s2.querySelector('option[value="cave"]');
  if (cv) {
    const g = cv.parentNode;
    cv.remove();
    if (g.tagName === 'OPTGROUP' && !g.children.length) g.remove();
  }
  $('#gsn3').innerHTML = s2.innerHTML;
}
let gRows = 0;
const comboOn = () => (gRows > 0 && $('#gsn').value !== 'cave' ? $('#gsn2').value : ''),
  comboThird = () => (comboOn() && gRows > 1 ? $('#gsn3').value : '');
const comboOp = () => ({f: +$('#gsp').value || 0.5, side: $('#gsi').value, cut: $('#gct').value || 'l'});
const comboUI = () => {
  const cave = $('#gsn').value === 'cave',
    b = comboOn(),
    c = comboThird(),
    bl = $('#gcm').value === 'b';
  $('#gsn2R').hidden = cave || gRows < 1;
  $('#gsn3L').hidden = cave || gRows < 2;
  $('#gaddb').hidden = cave || gRows > 1;
  $('#gaddb').textContent = gRows ? '+ Add a third scene' : '+ Add scene';
  $('#gcmL').hidden = !b;
  $('#gsoL').hidden = !(b && (!bl || c));
  layUI();
};
// The layout list beside each scene list. A layout that brings its own river isn't offered for a scene blended into another's land.
const layName = (k, l) => ((LNOTE[k] || {})[l] || [l])[0],
  GLO = ['#glo', '#glo2', '#glo3'];
function layUI() {
  ['#gsn', '#gsn2', '#gsn3'].forEach((s, n) => {
    const G = $(GLO[n]),
      k = $(s).value,
      A = (LAYOUTS[k] || []).filter(l => !(n === 1 && $('#gcm').value === 'b' && l === LAYRIV[k])),
      key = k + ':' + A.length,
      v = G.dataset.k && G.dataset.k.split(':')[0] === k ? G.value : '';
    if (G.dataset.k === key) return;
    G.dataset.k = key;
    G.textContent = '';
    [['', n ? 'Any layout' : 'Any (the seed picks)'], ...A.map(l => [l, layName(k, l)])].forEach(([q, t]) => {
      const o = document.createElement('option');
      o.value = q;
      o.textContent = t;
      G.append(o);
    });
    G.value = A.includes(v) ? v : '';
  });
}
const sname = v => {
  const o = $('#gsn').querySelector('option[value="' + v + '"]');
  return o ? o.textContent : v;
};
// a new row starts on a scene that is not already chosen, with the settlements and sites first
const gPick = (...not) => ['village', 'castle', 'camp', 'town', 'ruins', 'forest', 'ford'].find(v => !not.includes(v));
$('#gaddb').onclick = () => {
  if (gRows > 1) return;
  gRows++;
  if (gRows === 1) $('#gsn2').value = gPick($('#gsn').value);
  else $('#gsn3').value = gPick($('#gsn').value, $('#gsn2').value);
  comboUI();
};
$('#gx2').onclick = () => {
  if (gRows > 1) $('#gsn2').value = $('#gsn3').value;
  gRows--;
  comboUI();
};
$('#gx3').onclick = () => {
  gRows = 1;
  comboUI();
};
$('#gsn').onchange = $('#gsn2').onchange = $('#gcm').onchange = $('#gsn3').onchange = comboUI;
// what is on the map goes back into the lists (switching tabs, loading a file)
// Scenes generated into Regions (m 'r') were not combined, so only the first goes back into the list. A name this
// build does not know drops its row.
function scnToSel() {
  const q = ONMAP;
  gRows = 0;
  if (q && q.s && q.s.length) {
    const set = (id, v) => {
      const el = $('#' + id);
      el.value = v;
      return el.selectedIndex >= 0;
    };
    if (!set('gsn', q.s[0])) $('#gsn').selectedIndex = 0;
    if (q.m !== 'r') {
      if (q.s[1] && set('gsn2', q.s[1])) {
        gRows = 1;
        if (q.s[2] && set('gsn3', q.s[2])) gRows = 2;
      }
      if (q.m === 's' || q.m === 'b') $('#gcm').value = q.m;
    }
  }
  comboUI();
  GLO.forEach((g, n) => {
    const G = $(g);
    G.value = (q && q.pk && q.pk[n]) || '';
    if (G.selectedIndex < 0) G.value = '';
  });
}
$('#gs').onclick = () => {
  comboUI();
  const a = $('#gsn').value,
    b = comboOn(),
    c = comboThird(),
    m = $('#gcm').value,
    pk = GLO.map(g => $(g).value);
  // the picked layouts (pk) are kept with the scenes on the map, so the lists can show them again
  lastGen = () => {
    if (b) runCombo(a, b, m, comboOp(), c, pk);
    else runScene(a, {lay: {[a]: pk[0]}});
    if (!ONMAP || ONMAP.m === 'r' || !pk.some(Boolean)) return;
    ONMAP.pk = pk.slice(0, ONMAP.s.length);
    // some layouts need more room than they got, and the scene makes another one instead
    const no = ONMAP.s
      .map((k, n) => {
        const g = (ONMAP.l[n] || '').split('.')[0];
        return pk[n] && g && g !== pk[n]
          ? '“' + layName(k, pk[n]) + '” doesn’t fit here, so this is “' + layName(k, g) + '”.'
          : '';
      })
      .filter(Boolean);
    if (no.length) flash(no.join(' '), 7000);
  };
  pvRun(lastGen);
};
comboUI();
