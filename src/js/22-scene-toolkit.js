// ===== Scene toolkit =====
// Centre focus (Layout): the scene's main feature sits in a core about 10-13 squares across its radius. Beyond it the map
// opens up for ranged play, kiting and retreats: cover thins into separate islands, a few long open lanes run out to the
// edges, fallback positions (knolls, mesas, outcrops, broken walls) are spread round the outer band, and some features
// reward climbing, swimming or jumping. Every scene also makes sure raised ground can be walked onto.
let LAY = null;
// Layouts: a scene listed in LAYOUTS (name -> layout names) has several, picked by the map's seed. They are dealt like cards,
// so seeds in a row give each of them once before any comes up again; the dice (25-scene-runner) skips the ones it dealt
// last. A person can also pick one (LAYW: scene name -> layout, for the run under way). LAYF, used by the tests, forces one. A scene writes the layout it used to LAY.lay, for its notes.
const LAYOUTS = {};
let LAYF = null,
  LAYW = null;
function layDeal(k, s) {
  const A = LAYOUTS[k],
    n = A.length,
    b = Math.floor(s / n);
  return A.map((v, i) => [hash(b, i, 9101), v]).sort((p, q) => p[0] - q[0])[((s % n) + n) % n][1];
}
// what scene k made: its layout and which of the things its note may mention are there (see 24n)
function layNote(k, lay, o) {
  const L = LAY;
  L.lay = lay;
  (L.got = L.got || {})[k] = [lay, ...Object.keys(o || {}).filter(f => o[f])].join('.');
}
// On another scene's land (a blend) a layout that brings its own river is passed over for the next one dealt.
const LAYRIV = {fort: 'bend', camp: 'stream', circle: 'stream', oasis: 'wash', bones: 'wash'};
const layOf = k => {
  if (LAYF && LAYOUTS[k].includes(LAYF)) return LAYF;
  const w = LAYW && LAYW[k];
  if (w && LAYOUTS[k].includes(w) && !(LAY.wet && w === LAYRIV[k])) return w;
  const l = layDeal(k, LAY.sd);
  return LAY.wet && l === LAYRIV[k] ? layDeal(k, LAY.sd + (LAY.sd % LAYOUTS[k].length ? -1 : 1)) : l;
};
const layOn = () => $('#glay').value !== 'e';
function layInit(RG, sd) {
  const rx = (RG[2] - RG[0] + 1) / 2,
    ry = (RG[3] - RG[1] + 1) / 2;
  LAY = {
    sd,
    cx: RG[0] + rx,
    cy: RG[1] + ry,
    rx,
    ry,
    rc: Math.max(5, Math.min(13, Math.min(rx, ry) * 0.42)),
    a0: hash(sd, 1, 404) * 6.283,
    ev: !layOn()
  };
}
const zd = (x, y) => (LAY ? Math.hypot((x - LAY.cx) / LAY.rx, (y - LAY.cy) / LAY.ry) : 0.5),
  cdist = (x, y) => (LAY ? Math.hypot(x - LAY.cx, y - LAY.cy) / LAY.rc : 1),
  coreBox = (RG, f) =>
    LAY && !LAY.ev
      ? [
          Math.max(RG[0], Math.floor(LAY.cx - LAY.rc * f)),
          Math.max(RG[1], Math.floor(LAY.cy - LAY.rc * f)),
          Math.min(RG[2], Math.ceil(LAY.cx + LAY.rc * f)),
          Math.min(RG[3], Math.ceil(LAY.cy + LAY.rc * f))
        ]
      : RG;
// A ramp down from square (x,y) in direction (dx,dy), w squares wide, never steeper than 5 ft per square, so no cliff is left.
function rampAt(x, y, dx, dy, w) {
  const {e} = S,
    nx = x + dx,
    ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= W || ny >= H) return false;
  const top = e[y * W + x],
    drop = top - e[ny * W + nx];
  if (drop < CLF) return false;
  const L = Math.max(2, Math.ceil(drop / 2));
  let ok = false;
  for (let k = 1; k <= L; k++)
    for (let o = 0; o < w; o++) {
      const px = x + dx * k + (dy ? o : 0),
        py = y + dy * k + (dx ? o : 0);
      if (px < 0 || py < 0 || px >= W || py >= H || !inReg(px, py)) continue;
      const p = py * W + px;
      if (S.l[p] || S.t[p] >= 4 || S.f[p] || ((LAY ? LAY.steep : GEN.sw) && S.t[p] === 3)) continue;
      const v = Math.round(top - (drop * k) / L);
      if (e[p] < v) {
        e[p] = v;
        ok = true;
        if (S.t[p] === 3 && v > wmax()) S.t[p] = 0;
      }
    }
  return ok;
}
// Reachability: every patch of ground bigger than two squares can be walked onto. An isolated plateau or pit gets a ramp at
// its gentlest edge toward a bigger patch; one- and two-square pillars and pits are levelled. Water is left to swimmers.
// Castle walls (GEN.wo) are left out of it: they are climbed by their own stairs.
function connect(RG, sd) {
  const {e, t} = S,
    N = W * H,
    sw = LAY ? LAY.steep : GEN.sw,
    wl = new Uint8Array(N);
  for (const p of GEN.wo || []) for (const i of p.c) wl[i] = 1;
  const pass = i => (t[i] < 3 || S.f[i]) && !wl[i],
    stm = new Uint8Array(N);
  for (const s of ST) if (s.x >= 0 && s.y >= 0 && s.x < W && s.y < H) stm[s.y * W + s.x] = 1;
  for (let it = 0; it < 8; it++) {
    const comp = new Int32Array(N).fill(-1),
      cells = [];
    let nc = 0;
    for (let i = 0; i < N; i++) {
      if (comp[i] >= 0 || !pass(i) || !inReg(i % W, (i / W) | 0)) continue;
      const q = [i];
      comp[i] = nc;
      for (let k = 0; k < q.length; k++) {
        const j = q[k],
          x = j % W,
          y = (j / W) | 0;
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const m = Y * W + X;
          if (comp[m] >= 0 || !pass(m) || !inReg(X, Y) || (Math.abs(e[m] - e[j]) >= CLF && !stm[m] && !stm[j]))
            continue;
          comp[m] = nc;
          q.push(m);
        }
      }
      cells.push(q);
      nc++;
    }
    if (nc < 2) return;
    let big = 0;
    for (let k = 1; k < nc; k++) if (cells[k].length > cells[big].length) big = k;
    let changed = false;
    for (let c2 = 0; c2 < nc; c2++) {
      if (c2 === big) continue;
      const q = cells[c2];
      if (q.some(i => S.l[i])) continue;
      // (a strip of shore or a rock with water beside it is reached by swimming or wading: no ramp down the cliff to it)
      if (
        sw &&
        q.length < 80 &&
        q.some(i =>
          D.some(([dx, dy]) => {
            const x = (i % W) + dx,
              y = ((i / W) | 0) + dy;
            return x >= 0 && y >= 0 && x < W && y < H && t[y * W + x] === 3;
          })
        )
      )
        continue;
      if (q.length <= 2) {
        for (const i of q) {
          const x = i % W,
            y = (i / W) | 0,
            nb = [];
          for (const [dx, dy] of D) {
            const X = x + dx,
              Y = y + dy;
            if (X >= 0 && Y >= 0 && X < W && Y < H && comp[Y * W + X] !== c2 && pass(Y * W + X)) nb.push(e[Y * W + X]);
          }
          if (nb.length) {
            nb.sort((a, b) => a - b);
            e[i] = nb[nb.length >> 1];
            changed = true;
          }
        }
        continue;
      }
      let best = null,
        bd = 99;
      for (const i of q) {
        const x = i % W,
          y = (i / W) | 0;
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy;
          if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
          const m = Y * W + X,
            cm = comp[m];
          if (cm < 0 || cm === c2 || cells[cm].length < q.length) continue;
          let d = Math.abs(e[m] - e[i]) + hash(i, m, sd + 611) * 0.9;
          if (sw) {
            const s = e[i] > e[m] ? 1 : -1,
              h = s > 0 ? i : m,
              n = d / 2 + 1;
            for (let k = 1; k <= n; k++) {
              const x1 = (h % W) + dx * s * k,
                y1 = ((h / W) | 0) + dy * s * k;
              if (x1 < 0 || y1 < 0 || x1 >= W || y1 >= H || t[y1 * W + x1] >= 3) d += 4;
            }
          }
          if (d < bd) {
            bd = d;
            best = [i, m, dx, dy];
          }
        }
      }
      if (!best) continue;
      const [i, m, dx, dy] = best;
      if (e[i] > e[m]) {
        if (rampAt(i % W, (i / W) | 0, dx, dy, 2)) changed = true;
      } else if (rampAt(m % W, (m / W) | 0, -dx, -dy, 2)) changed = true;
    }
    if (!changed) return;
  }
}
// Cheapest walkable route (8 directions, no cliffs, water or rock) from square s0 to the first square isGoal accepts.
// cc: when set, a road may climb straight up a terrace edge (it gets stairs later) at that extra cost
function route(s0, isGoal, sd, avoid, cc) {
  const N = W * H,
    Dd = new Float64Array(N).fill(1e9),
    from = new Int32Array(N).fill(-1),
    hp = [],
    hpush = (i, d) => {
      hp.push([d, i]);
      let k = hp.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hp[p][0] <= hp[k][0]) break;
        [hp[p], hp[k]] = [hp[k], hp[p]];
        k = p;
      }
    },
    hpop = () => {
      const top = hp[0],
        last = hp.pop();
      if (hp.length) {
        hp[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1,
            r = l + 1;
          let m = k;
          if (l < hp.length && hp[l][0] < hp[m][0]) m = l;
          if (r < hp.length && hp[r][0] < hp[m][0]) m = r;
          if (m === k) break;
          [hp[m], hp[k]] = [hp[k], hp[m]];
          k = m;
        }
      }
      return top;
    },
    ok = j => (S.t[j] < 3 || S.f[j]) && !(avoid && avoid[j]);
  if (s0 < 0 || s0 >= N) return null;
  Dd[s0] = 0;
  hpush(s0, 0);
  let goal = -1;
  while (hp.length) {
    const [d, i] = hpop();
    if (d > Dd[i]) continue;
    if (isGoal(i)) {
      goal = i;
      break;
    }
    const x = i % W,
      y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H || !inReg(X, Y)) continue;
        const j = Y * W + X;
        if (!ok(j)) continue;
        const dh = Math.abs(S.e[j] - S.e[i]),
          up = dh >= CLF;
        if (up && (!cc || (dx && dy) || dh > 12)) continue;
        if (
          dx &&
          dy &&
          (!ok(y * W + X) ||
            !ok(Y * W + x) ||
            Math.abs(S.e[y * W + X] - S.e[i]) >= CLF ||
            Math.abs(S.e[Y * W + x] - S.e[i]) >= CLF)
        )
          continue;
        const nd =
          d + (dx && dy ? 1.41 : 1) * (1 + 0.9 * vn(X * 0.45, Y * 0.45, sd) + 0.5 * (up ? 0 : dh)) + (up ? cc : 0);
        if (nd < Dd[j]) {
          Dd[j] = nd;
          from[j] = i;
          hpush(j, nd);
        }
      }
  }
  if (goal < 0) return null;
  const out = [];
  for (let i = goal; i >= 0; i = from[i]) out.push(i);
  return out;
}
// Mark a route as trail (16) or 2-square dirt road (32).
// In a scene the route is recorded as a road or trail the Shapes tool can edit.
function markRoute(path, bit) {
  if (!path) return;
  if (SCN && !OBTR && path.length > 1) {
    obTrack(
      {k: 'road', pts: obPathPts(path, bit === 32 ? 1 : 0.5), w: bit === 32 ? 2 : 1, m: bit === 32 ? 'd' : 't', g: 1},
      () => markRoute(path, bit)
    );
    return;
  }
  for (const i of path) {
    const x = i % W,
      y = (i / W) | 0,
      cells =
        bit === 32
          ? [
              [0, 0],
              [1, 0],
              [0, 1]
            ]
          : [[0, 0]];
    for (const [dx, dy] of cells) {
      const X = x + dx,
        Y = y + dy;
      if (X >= W || Y >= H || !inReg(X, Y)) continue;
      const j = Y * W + X;
      if (S.l[j] || S.f[j] || S.t[j] >= 3) continue;
      S.c[j] |= bit;
      setRough(j, 0);
      if (bit === 32) S.t[j] = 1;
    }
  }
  PR = PR.filter(p => p.o || !(S.c[(p.y | 0) * W + (p.x | 0)] & bit));
}
// Square on the region's edge in direction ang from the centre.
function rimCell(RG, ang) {
  let x = LAY.cx,
    y = LAY.cy,
    bx = x | 0,
    by = y | 0;
  for (let k = 0; k < 800; k++) {
    x += Math.cos(ang) * 0.5;
    y += Math.sin(ang) * 0.5;
    if (x < RG[0] || y < RG[1] || x >= RG[2] + 1 || y >= RG[3] + 1) break;
    bx = x | 0;
    by = y | 0;
  }
  return by * W + bx;
}
