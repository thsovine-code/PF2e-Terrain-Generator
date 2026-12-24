// ===== Places people built, part 1: what they are made of =====
// bKit is gKit (24g) with the things people put up: a palisade or wall round any patch of squares, gates and back doors in
// it, a bank to stand on behind it, a ditch in front, timber towers, streams dug or run past, ruined rooms and columns.
// Everything stands on whole squares and is given in the scene's own frame (u along, v across), so a fort can face any way.
function bKit(RG, sd, sc) {
  const Z = gKit(RG, sd, sc),
    {e, t, K} = Z,
    N = W * H,
    c4 = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  if (Z.L.wet) Z.L.flat = 1; // (in a blend: this scene lays its own ground, see relandAll)
  // rolling ground under everything, amp steps high
  Z.ground = (amp, s) =>
    Z.each((i, u, v, x, y) => {
      e[i] = Math.round(fbm(x / (s || 16), y / (s || 16), sd + 3) * amp * Math.min(1.5, hK()));
      t[i] = GRASS;
      S.r[i] = 0;
    });
  Z.mask = f => {
    const m = new Uint8Array(N);
    Z.each((i, u, v, x, y) => {
      if (f(u, v, x, y, i)) m[i] = 1;
    });
    return m;
  };
  Z.inv = m => m.map(v => (v ? 0 : 1));
  // the squares of a box w by h from (a,b)
  Z.box = (a, b, w, h) => {
    const c = [];
    for (let q = 0; q < h; q++)
      for (let p = 0; p < w; p++) {
        const i = Z.iu(a + p + 0.5, b + q + 0.5);
        if (i >= 0 && !S.l[i]) c.push(i);
      }
    return c;
  };
  Z.raise = (c, h, f, g) => {
    for (const i of c) {
      e[i] = cl(Math.round(h), -8, 24);
      S.f[i] = f || 0;
      t[i] = g != null ? g : f === 1 ? DIRT : f ? STONE : t[i] < WATER ? t[i] : GRASS;
      S.r[i] = 0;
      S.c[i] &= ~(C_PATH | C_LITTER);
      K.push(i);
    }
    PR = PR.filter(p => !p.g || p.bid || !c.includes((p.y | 0) * W + (p.x | 0)));
  };
  // level ground within R of (u,v), let out into what lies round it
  Z.level = (u, v, R, h, o) => {
    Z.blob(
      u,
      v,
      R + (o || 3),
      R + (o || 3),
      0,
      61,
      (i, d) => {
        if (t[i] >= WATER || S.f[i]) return;
        const q = d * (R + (o || 3));
        e[i] = Math.round(h + (e[i] - h) * sm(R, R + (o || 3), q));
      },
      0.25
    );
  };
  // a straight piece in the edge of patch m for a gate w squares wide, on the side toward (du,dv), from square c along it.
  // o: a point just outside, i: just inside, s: how far out the edge is, k: the edges it takes up
  Z.gate = (m, du, dv, c, w) => {
    const sg = du || dv,
      pt = (q, s) => (dv ? [c + q + 0.5, s * sg] : [s * sg, c + q + 0.5]);
    let s0 = null;
    for (let g = 0; g < 30 && s0 === null; g++) {
      if (g) c -= Math.sign(c + 0.5);
      for (let s = 60.5; s > -60 && s0 === null; s--) {
        const i = Z.iu(...pt(0, s));
        if (i >= 0 && m[i]) s0 = s;
      }
    }
    if (s0 === null) return null;
    for (let q = -1; q <= w; q++) {
      for (let s = s0 - 3; s <= s0 + 5; s++) {
        const i = Z.iu(...pt(q, s));
        if (i >= 0) m[i] = s <= s0 ? 1 : 0;
      }
    }
    const [dx, dy] = Z.dir(du, dv),
      k = [];
    for (let q = 0; q < w; q++) {
      const i = Z.iu(...pt(q, s0));
      if (i >= 0) k.push([i % W, (i / W) | 0, dx, dy]);
    }
    k.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    return {
      o: pt((w - 1) / 2, s0 + 1),
      i: pt((w - 1) / 2, s0),
      far: n => pt((w - 1) / 2, s0 + n),
      s: s0 * sg,
      k,
      du,
      dv,
      c,
      w
    };
  };
  // a wall (value v) round patch m. o.gates: [gate,...], hung with doors unless gate.open; o.skip(u,v): none there (it has come down, or
  // never stood); o.low(u,v): only a stump of it left
  Z.ring = (m, v, o) => {
    o = o || {};
    const G = new Map();
    for (const g of o.gates || [])
      if (g)
        g.k.forEach(([x, y, dx, dy], q) =>
          G.set([x, y, dx, dy].join(), g.open ? 0 : 4 | (v & 3) | (g.w > 1 && q ? 8 : 0))
        );
    const gone = [];
    for (let i = 0; i < N; i++) {
      if (!m[i]) continue;
      const x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy;
        if (!c4(X, Y) || m[Y * W + X]) continue;
        const k = [x, y, dx, dy].join(),
          [u, w] = Z.loc(x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5);
        if (G.has(k)) {
          if (G.get(k)) sEdge(x, y, dx, dy, G.get(k));
          continue;
        }
        if (o.skip && o.skip(u, w)) {
          gone.push([x, y, dx, dy, u, w]);
          continue;
        }
        sEdge(x, y, dx, dy, o.low && o.low(u, w) ? (v & W_MAT) | W_BROKEN : v);
      }
    }
    return gone;
  };
  // a stair on the square (u,v) climbing toward (du,dv)
  Z.stair = (u, v, du, dv) => {
    const i = Z.iu(u, v);
    if (i < 0 || t[i] > STONE || S.f[i] === F_WOOD) return null;
    const [dx, dy] = Z.dir(du, dv),
      st = {x: i % W, y: (i / W) | 0, d: sdir(dx, dy)};
    if (ST.some(q => q.x === st.x && q.y === st.y)) return null;
    ST.push(st);
    GEN.st.push(st);
    S.r[i] = 0;
    S.c[i] &= ~C_PATH;
    K.push(i);
    return st;
  };
  // a timber platform w by h from (a,b), its deck at height H, with a rail round it and steps up from the side (su,sv)
  Z.tower = (a, b, w, h, H, su, sv, o) => {
    o = o || {};
    const c = Z.box(a, b, w, h);
    if (c.length < w * h) return null;
    Z.raise(c, H, o.f || 1);
    const own = new Set(c),
      mu = su ? (su > 0 ? a + w + 0.5 : a - 0.5) : a + (o.at || 0) + 0.5,
      mv = sv ? (sv > 0 ? b + h + 0.5 : b - 0.5) : b + (o.at || 0) + 0.5,
      st = Z.stair(mu, mv, -su, -sv),
      sk = st ? st.y * W + st.x : -1;
    for (const i of c)
      for (const [dx, dy] of D) {
        const x = i % W,
          y = (i / W) | 0,
          X = x + dx,
          Y = y + dy,
          j = Y * W + X;
        if (!c4(X, Y) || own.has(j) || j === sk) continue;
        const old =
          dy < 0 ? S.hw[i] : dy > 0 ? S.hw[i + W] : dx < 0 ? S.vw[y * (W + 1) + x] : S.vw[y * (W + 1) + x + 1];
        if (!old) sEdge(x, y, dx, dy, o.rail || W_FENCE | M_WOOD);
      }
    return {c, st};
  };
  // running water along points: w(s) half as wide, its bed h. o.bank(s,side): 1 where the ground above it keeps its height as a steep
  // bank, else it slopes down to the water. Returns the line
  Z.stream = (pts, w, o) => {
    o = o || {};
    const l = Z.line(pts, 7),
      F = l.field(),
      wf = typeof w === 'function' ? w : s => w * (0.8 + 0.45 * vn(s * 0.09, 3, sd + 63)),
      h = o.h != null ? o.h : -1,
      sl = o.sl || 0.8;
    Z.each((i, u, v, x, y) => {
      if (S.f[i]) return;
      const s = F.s[i],
        d = Math.abs(F.d[i]) + 0.35 * Z.n(x, y, 0.45, 64),
        a = wf(s);
      if (d < a) {
        t[i] = WATER;
        e[i] = h;
        S.r[i] = 0;
      } else if (!(o.bank && o.bank(s, F.d[i] < 0 ? -1 : 1)))
        e[i] = Math.min(e[i], Math.max(0, Math.round((d - a) * sl)));
    });
    l.w = wf;
    l.F = F;
    return l;
  };
  // planks from h0 to h1: a road banked up on posts, with a rail wherever it stands high
  Z.gangway = (pts, w, h0, h1, g) => {
    const was = e.slice(),
      c = Z.road(pts, w, '', {bank: 1, h0, h1, g: g || 1, over: 1});
    for (const i of c)
      if (e[i] - was[i] >= 2) {
        S.f[i] = F_WOOD;
        t[i] = DIRT;
        S.r[i] = 0;
      }
    for (const i of c)
      if (S.f[i] === F_WOOD)
        for (const [dx, dy] of D) {
          const X = (i % W) + dx,
            Y = ((i / W) | 0) + dy;
          if (c4(X, Y) && e[i] - e[Y * W + X] >= CLF) sEdge(i % W, (i / W) | 0, dx, dy, W_FENCE | M_WOOD);
        }
    return c;
  };
  // ---- a ruined room w by h from (a,b): paved floor, walls that stand, are broken down or have gone in whole stretches
  // (o.brk: how much, 0 to 1; o.fell: [du,dv] the side that has come down), doors: [[du,dv,offset,open],...], o.h: height
  Z.ruin = (r, a, b, w, h, o) => {
    o = o || {};
    const c = Z.box(a, b, w, h);
    if (c.length < w * h * 0.8) return null;
    let H = 0;
    for (const i of c) H += e[i];
    H = o.h != null ? o.h : Math.round(H / c.length);
    const own = new Set(c),
      q = (r() * 999) | 0,
      brk = o.brk != null ? o.brk : 0.4,
      mat = o.mat || 3,
      dr = new Map();
    Z.raise(c, H, 2);
    for (const i of c)
      if (o.worn !== 0 && vn((i % W) * 0.4, ((i / W) | 0) * 0.4, sd + q) > 0.72) {
        S.f[i] = vn((i % W) * 0.8, ((i / W) | 0) * 0.8, sd + q) > 0.5 ? F_FLAGS : 0;
        t[i] = S.f[i] ? STONE : GRASS;
      }
    for (const [du, dv, at, op] of o.doors || []) {
      const uu = du ? (du > 0 ? a + w - 0.5 : a + 0.5) : a + at + 0.5,
        vv = dv ? (dv > 0 ? b + h - 0.5 : b + 0.5) : b + at + 0.5,
        i = Z.iu(uu, vv);
      if (i < 0) continue;
      const [dx, dy] = Z.dir(du, dv);
      dr.set([i % W, (i / W) | 0, dx, dy].join(), op ? 0 : 4 | mat);
    }
    const down = [];
    for (const i of c)
      for (const [dx, dy] of D) {
        const x = i % W,
          y = (i / W) | 0,
          X = x + dx,
          Y = y + dy,
          j = Y * W + X;
        if (!c4(X, Y) || own.has(j)) continue;
        const k = [x, y, dx, dy].join();
        if (dr.has(k)) {
          if (dr.get(k)) sEdge(x, y, dx, dy, dr.get(k));
          continue;
        }
        const old =
          dy < 0 ? S.hw[i] : dy > 0 ? S.hw[i + W] : dx < 0 ? S.vw[y * (W + 1) + x] : S.vw[y * (W + 1) + x + 1];
        if (old) continue;
        let n = vn((x + dx * 0.5) * 0.33, (y + dy * 0.5) * 0.33, sd + q + 7);
        if (o.fell) {
          const [fx, fy] = Z.dir(...o.fell);
          n += dx === fx && dy === fy ? 0.28 : dx === -fx && dy === -fy ? -0.2 : 0;
        }
        const z = 1 - brk;
        if (n > z + 0.12) {
          down.push([x, y, dx, dy]);
          continue;
        }
        sEdge(
          x,
          y,
          dx,
          dy,
          n > z ? mat | W_BROKEN : hash(x + dx * 7, y + dy * 7, sd + q) < 0.09 ? mat | W_WINDOW : mat
        );
      }
    for (const [x, y, dx, dy] of down) {
      for (const [p, s] of [
        [0, 0.45],
        [1, 0.6],
        [2, 0.25]
      ]) {
        const X = x + dx * p,
          Y = y + dy * p;
        if (!c4(X, Y)) continue;
        const j = Y * W + X;
        if (hash(X, Y, sd + q + 3) < s && t[j] < WATER && !(S.c[j] & C_PATH) && Math.abs(e[j] - H) < CLF)
          S.r[j] = R_RUBBLE;
      }
      if (r() < 0.3 && sFree(x + 0.5 + dx * 1.2, y + 0.5 + dy * 1.2, 0.4)) {
        const i = (y + dy) * W + x + dx;
        if (c4(x + dx, y + dy) && t[i] < WATER && !(S.c[i] & C_PATH))
          sPut(r, {x: x + 0.5 + dx * 1.2, y: y + 0.5 + dy * 1.2, t: 'r', s: 0.55 + 0.5 * r()});
      }
    }
    return {c, h: H, down};
  };
  // a column of a colonnade: it stands, has come down along (du,dv), or only its foot is left
  Z.col = (r, u, v, du, dv, p) => {
    const q = r();
    if (q < (p ?? 0.5)) Z.put(r, u, v, {t: 'Q', v: 3, s: 1.15, a: r() * 6});
    else if (q < (p ?? 0.5) + 0.3) {
      Z.put(r, u, v, {t: 'Q', v: 3, s: 0.95, a: r() * 6});
      const n = 1.6;
      if (Z.free(u + du * n, v + dv * n, 0.4))
        Z.put(r, u + du * n, v + dv * n, {t: 'Q', v: 4, s: 1.25, a: Z.ang(du, dv) - Math.PI / 2 + (r() - 0.5) * 0.5});
    }
  };
  const taken = (Z.taken = new Uint8Array(N));
  // a hedge, fence (130) or dry-stone wall (131) round patch m; gaps: [[u,v,R],...] where one can go through
  Z.edge = (r, m, ty, gaps) => {
    const gp = (u, v) => (gaps || []).some(([a, b, R]) => Math.hypot(u - a, v - b) < (R || 1.3)),
      seen = new Set();
    for (let i = 0; i < N; i++) {
      if (!m[i]) continue;
      const x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy;
        if (!c4(X, Y)) continue;
        const j = Y * W + X;
        if (m[j] || S.f[j] || t[j] >= WATER || S.c[i] & C_PATH || S.c[j] & C_PATH || taken[j]) continue;
        const px = x + 0.5 + dx * 0.5,
          py = y + 0.5 + dy * 0.5,
          [u, v] = Z.loc(px, py);
        if (gp(u, v) || hash(x + dx * 5, y + dy * 5, sd + 621) < 0.05) continue;
        if (ty === 'hedge') {
          if (!seen.has(px + ',' + py) && sFree(px, py, 0.2)) {
            seen.add(px + ',' + py);
            sPut(r, {
              x: px + (r() - 0.5) * 0.2,
              y: py + (r() - 0.5) * 0.2,
              t: r() < 0.05 ? 't' : 'b',
              s: 1.1 + 0.35 * r()
            });
          }
        } else {
          const o =
            dy < 0 ? S.hw[i] : dy > 0 ? S.hw[i + W] : dx < 0 ? S.vw[y * (W + 1) + x] : S.vw[y * (W + 1) + x + 1];
          if (!o && (ty !== 'stone' || r() > 0.07))
            sEdge(
              x,
              y,
              dx,
              dy,
              ty === 'stone' ? (r() < 0.12 ? W_BROKEN | M_STONE : W_FENCE | M_STONE) : W_FENCE | M_WOOD
            );
        }
      }
    }
  };
  // a field over patch m (leaving out roads, water and buildings): crop, plough, grass, pasture, orchard or garden
  Z.field = (r, m, ty, edge, gaps) => {
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (!m[i]) continue;
      if (
        S.f[i] ||
        S.l[i] ||
        t[i] >= WATER ||
        S.c[i] & C_PATH ||
        taken[i] ||
        BL.some(b => i % W >= b.x0 - 1 && i % W <= b.x1 + 1 && ((i / W) | 0) >= b.y0 - 1 && ((i / W) | 0) <= b.y1 + 1)
      ) {
        m[i] = 0;
        continue;
      }
      n++;
    }
    if (n < 14) return 0;
    for (let i = 0; i < N; i++) if (m[i]) taken[i] = 1;
    PR = PR.filter(p => !p.g || p.bid || !m[(p.y | 0) * W + (p.x | 0)] || (p.t === 'b' && p.s > 1.05));
    for (let i = 0; i < N; i++) {
      if (!m[i]) continue;
      const x = i % W,
        y = (i / W) | 0,
        [u, v] = Z.loc(x + 0.5, y + 0.5),
        a = Math.floor(u),
        b = Math.floor(v);
      K.push(i);
      S.r[i] = 0;
      if (ty === 'crop') {
        t[i] = GRASS;
        S.r[i] = R_CROP;
      } else if (ty === 'plough') t[i] = DIRT;
      else if (ty === 'grass') {
        t[i] = GRASS;
        if (vn(x * 0.3, y * 0.3, sd + 622) > 0.3) S.r[i] = R_GRASS;
      } else if (ty === 'orchard') {
        t[i] = GRASS;
        if (
          ((a % 3) + 3) % 3 === 1 &&
          ((b % 3) + 3) % 3 === 1 &&
          r() < 0.92 &&
          m[i - 1] &&
          m[i + 1] &&
          m[i - W] &&
          m[i + W]
        )
          sPut(r, {x: x + 0.5 + (r() - 0.5) * 0.3, y: y + 0.5 + (r() - 0.5) * 0.3, t: 't', s: 0.66 + 0.14 * r()});
      } else if (ty === 'garden') {
        t[i] = DIRT;
        if (b & 1 && r() < 0.75) sPut(r, {x: x + 0.5, y: y + 0.5, t: 'h', s: 0.7 + 0.25 * r()});
      } else if (ty === 'pasture' && r() < 0.012) sPut(r, {x: x + 0.5, y: y + 0.5, t: 'Y', s: 0.75 + 0.2 * r()});
    }
    if (edge) Z.edge(r, m, edge, gaps);
    return n;
  };
  // old paving: flagstones where they lie still, thinner toward the edge of patch m (p: how much is left)
  Z.pave = (m, p) => {
    const d = distTo(Z.inv(m), 6);
    for (let i = 0; i < N; i++) {
      if (!m[i] || S.f[i] || t[i] >= WATER || S.l[i]) continue;
      const x = i % W,
        y = (i / W) | 0,
        n = vn(x * 0.32, y * 0.32, sd + 631) * 0.75 + hash(x, y, sd + 632) * 0.25;
      if (n < p * Math.min(1, 0.55 + d[i] * 0.2)) {
        S.f[i] = F_FLAGS;
        t[i] = STONE;
        S.r[i] = 0;
        K.push(i);
      } else if (n < p + 0.15) t[i] = DIRT;
    }
  };
  // what has grown over a ruin since: brambles, saplings and a tree or two where m(u,v) is above 0 and nothing stands
  Z.over = (r, fn, n) => {
    Z.each((i, u, v, x, y) => {
      if (
        t[i] < STONE &&
        !S.f[i] &&
        !S.r[i] &&
        !(S.c[i] & C_PATH) &&
        fn(u, v) > 0 &&
        vn(x * 0.35, y * 0.35, sd + 633) * dK() > 0.68
      )
        S.r[i] = R_THORN;
    });
    for (let j = 0, k = 0; j < n * 12 && k < n; j++) {
      const u = (r() * 2 - 1) * Z.U,
        v = (r() * 2 - 1) * Z.V;
      const i = Z.iu(u, v);
      if (
        i < 0 ||
        fn(u, v) <= r() * 0.8 ||
        t[i] > STONE ||
        (S.f[i] && S.f[i] !== F_FLAGS) ||
        S.c[i] & C_PATH ||
        !sFree(...Z.P(u, v), 0.7)
      )
        continue;
      const x = i % W,
        y = (i / W) | 0;
      if (S.hw[i] || S.hw[i + W] || S.vw[y * (W + 1) + x] || S.vw[y * (W + 1) + x + 1]) continue;
      k++;
      const z = r();
      Z.put(r, u, v, {t: z < 0.45 ? 't' : z < 0.9 ? 'b' : 'k', s: 0.75 + 0.45 * r()});
    }
  };
  Z.rect = (a, b, w, h) => Z.mask((u, v) => u > a && u < a + w && v > b && v < b + h);
  // a tent near (u,v), its door toward (du,dv), where there is level room for it clear of walls, roads and other things
  const room = (a, b, z, R) => {
    const i0 = Z.iu(a, b);
    if (i0 < 0) return false;
    for (let p = -1.5; p <= 1.5; p += 0.75)
      for (let q = -1.5; q <= 1.5; q += 0.75) {
        if (p * p + q * q > 2.9) continue;
        const i = Z.iu(a + p * z, b + q * z);
        if (
          i < 0 ||
          t[i] >= WATER ||
          S.f[i] ||
          S.c[i] & C_PATH ||
          Math.abs(e[i] - e[i0]) > 1 ||
          BL.some(q => i % W >= q.x0 && i % W <= q.x1 && ((i / W) | 0) >= q.y0 && ((i / W) | 0) <= q.y1)
        )
          return false;
        const x = i % W,
          y = (i / W) | 0;
        if (
          (S.hw[i] && Math.abs(q) < 1 && Math.abs(p) < 1) ||
          (S.vw[y * (W + 1) + x] && Math.abs(q) < 1 && Math.abs(p) < 1)
        )
          return false;
      }
    const [x, y] = Z.P(a, b);
    return sFree(x, y, R * 0.86);
  };
  Z.tent = (r, u, v, du, dv, z) => {
    z = z || 0.95;
    const ok = (a, b) => room(a, b, z, 1.5 * z);
    for (const d of [0, 0.8, 1.6, 2.4, 3.2])
      for (let k = 0; k < (d ? 8 : 1); k++) {
        const a = u + Math.cos(k * 0.785) * d,
          b = v + Math.sin(k * 0.785) * d;
        if (!ok(a, b)) continue;
        Z.put(r, a, b, {t: 'T', s: z, a: Z.ang(du, dv) - Math.PI / 2 + (r() - 0.5) * 0.3});
        const i = Z.iu(a, b);
        for (let y = -1; y < 2; y++)
          for (let x = -1; x < 2; x++) {
            const j = i + x + y * W;
            if (j >= 0 && j < N) {
              S.r[j] = 0;
              K.push(j);
            }
          }
        return [a, b];
      }
    return null;
  };
  // a cart needs as much room as a tent: it goes to the nearest place that has it, or not at all
  const gear = Z.gear;
  Z.gear = (r, u, v, l) => {
    const rest = [];
    for (const o of l) {
      if (o[0] !== 'C') {
        rest.push(o);
        continue;
      }
      const z = o[3] || 0.9;
      let hit = 0;
      for (const d of [0, 1, 2, 3, 4]) {
        for (let k = 0; k < (d ? 8 : 1) && !hit; k++) {
          const a = u + o[1] + Math.cos(k * 0.785 + d) * d,
            b = v + o[2] + Math.sin(k * 0.785 + d) * d;
          if (room(a, b, z, 1.35 * z) && Math.abs(e[Z.iu(a, b)] - (e[Z.iu(u, v)] || 0)) < 3) {
            Z.put(r, a, b, {t: 'C', s: z, a: o[4] != null ? o[4] + (r() - 0.5) * 0.3 : r() * 6.283});
            hit = 1;
          }
        }
        if (hit) break;
      }
    }
    gear(r, u, v, rest);
  };
  // a wall or a building's side that has come down: a bank of rubble w squares wide from (u,v), at height h, down to the
  // ground along (du,dv). It is hard going, but it is a way up
  Z.slump = (u, v, du, dv, w, h, g) => {
    g = g || 1.6;
    const c = [];
    Z.each((i, a, b, x, y) => {
      const p = (a - u) * du + (b - v) * dv,
        s = Math.abs((a - u) * dv + (b - v) * du) - w / 2;
      if (p < 0 || p > 12 || s > 1 || S.f[i] === F_WOOD || t[i] >= WATER || S.l[i]) return;
      const z = Math.round(h - 1 - g * (p - 0.3) - (s > 0 ? 2.2 + vn(x * 0.6, y * 0.6, sd + 634) : 0));
      if (z <= e[i]) return;
      e[i] = z;
      S.f[i] = 0;
      t[i] = DIRT;
      S.r[i] = hash(x, y, sd + 635) < 0.8 ? R_RUBBLE : R_ROCKS;
      K.push(i);
      c.push(i);
    });
    return c;
  };
  // stumps where trees were felled, within R0..R1 of (u,v)
  Z.stumps = (r, u, v, R0, R1, n) => {
    for (let q = 0; q < n; q++) {
      const a = r() * 6.283,
        d = R0 + (R1 - R0) * r(),
        x = u + Math.cos(a) * d * 1.15,
        y = v + Math.sin(a) * d;
      if (Z.free(x, y, 0.4)) Z.put(r, x, y, {t: 's', s: 0.65 + 0.35 * r()});
    }
  };
  // a fire with logs to sit on
  Z.hearth = (r, u, v, s) => {
    Z.put(r, u, v, {t: 'F', s: s || 0.95});
    const a0 = r() * 6;
    for (let q = 0; q < 3; q++) {
      const a = a0 + q * 2.1 + r() * 0.5,
        x = u + Math.cos(a) * 1.9,
        y = v + Math.sin(a) * 1.9,
        b = a + Math.PI / 2;
      if (r() < 0.85 && Z.iu(x, y) >= 0)
        Z.put(r, x - Math.cos(b) * 0.7, y - Math.sin(b) * 0.7, {
          t: 'l',
          du: Math.cos(b) * 1.4,
          dv: Math.sin(b) * 1.4,
          s: 0.8
        });
    }
  };
  return Z;
}
