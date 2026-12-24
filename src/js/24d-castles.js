// ===== Castles =====
// Every castle is one of several layouts, picked by seed (LAYOUTS), all built by the same code from a plan: the outline of the
// curtain wall and where its gate, towers, keep and inner walls go. Plans are drawn in a local frame (X along the gate
// wall, Y from the gate toward the back, 0,0 in the middle), may be flipped left to right, and are turned so that the
// gate faces the way the scene is approached from. Walls run on grid lines or at 45 degrees; the squares are cut from the
// outline and the outline is kept so slanted and round walls draw smooth (07b-castle-walls).
//   cut       a rectangle with corners cut away, the gate off to one side, the keep in the far corner of the yard
//   ridge     the wall follows a spur of high ground: cliffs guard two sides, a ditch and the gatehouse the others
//   wards     an outer yard, then a cross wall with a second gate, then the inner ward with the keep
//   wallkeep  a great round tower built into the curtain, halls along the walls and an open yard
//   mound     a round keep on a steep mound at the back, a walled yard in front of it
//   poly      eight sides with a round tower at each corner, and a separate gate tower on the far side of the moat
LAYOUTS.castle = ['cut', 'ridge', 'wards', 'wallkeep', 'mound', 'poly'];
// castle walls stand this much above the yard, and towers above the walls (2.5 ft units)
const CW_ = 6,
  CT_ = 2;
// The outline as lattice points (whole squares) joined by straight or 45 degree sides, clockwise on screen. Slanted sides
// move half a square out so they pass between square centres; O is the outer line, I the inner line, one wall's
// thickness in, and ed the sides {a,b (outer ends), c,d (inner ends), u (direction), n (outward), w, l, diag}.
function cRing(V) {
  V = V.filter((p, i) => {
    const q = V[(i + 1) % V.length];
    return p[0] !== q[0] || p[1] !== q[1];
  });
  V = V.filter((p, i) => {
    const a = V[(i + V.length - 1) % V.length],
      b = V[(i + 1) % V.length];
    return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6;
  });
  const n = V.length,
    ln = V.map((p, i) => {
      const q = V[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        ux = (q[0] - p[0]) / l,
        uy = (q[1] - p[1]) / l,
        nx = uy,
        ny = -ux,
        diag = Math.abs(ux * uy) > 1e-6;
      return {ux, uy, nx, ny, diag, w: diag ? Math.SQRT2 : 1, k: p[0] * nx + p[1] * ny + (diag ? Math.SQRT1_2 / 2 : 0)};
    }),
    X = (p, q, a, b) => {
      const d = p.nx * q.ny - p.ny * q.nx;
      return [(a * q.ny - b * p.ny) / d, (p.nx * b - q.nx * a) / d];
    },
    O = ln.map((g, i) => {
      const p = ln[(i + n - 1) % n];
      return X(p, g, p.k, g.k);
    }),
    I = ln.map((g, i) => {
      const p = ln[(i + n - 1) % n];
      return X(p, g, p.k - p.w, g.k - g.w);
    });
  return {
    O,
    I,
    ed: ln.map((g, i) => ({
      ...g,
      a: O[i],
      b: O[(i + 1) % n],
      c: I[(i + 1) % n],
      d: I[i],
      l: Math.hypot(O[(i + 1) % n][0] - O[i][0], O[(i + 1) % n][1] - O[i][1])
    }))
  };
}
// distance from a point to an outline, negative inside
const pDist = (P, x, y) => {
  let d = 1e9;
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      u = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    d = Math.min(d, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u));
  }
  return inPg(P, x, y) ? -d : d;
};
const pRound = (x, y, R, n) =>
  Array.from({length: n || 40}, (_, k) => [
    x + Math.cos((k / (n || 40)) * 2 * Math.PI) * R,
    y + Math.sin((k / (n || 40)) * 2 * Math.PI) * R
  ]);
// a place along side g, on the outer line (in 0) or in squares further in
const eAt = (g, s, inn) => [g.a[0] + g.ux * s - g.nx * (inn || 0), g.a[1] + g.uy * s - g.ny * (inn || 0)];
// the nearest place along side g where it can be cut square across without passing through a square's centre
const eCut = (g, s) => {
  const q = g.a[0] * g.ux + g.a[1] * g.uy;
  return (g.diag ? (Math.round((q + s) * Math.SQRT2 - 0.5) + 0.5) * Math.SQRT1_2 : Math.round(q + s)) - q;
};

// The plans. A, B: half the width and depth; r: the layout's own random stream. V outline, gx the gate's left square,
// keep how the strongest building stands, and whatever is particular to the layout.
const CPLAN = {
  cut: (A, B, r) => {
    const m = Math.min(A, B),
      c = () => 3 + Math.floor(r() * (m - 5)),
      n = r(),
      K = [n < 0.75 ? c() : 0, n > 0.35 ? c() : 0, n < 0.6 ? c() : 0, r() < 0.6 ? c() : 0],
      [a, b, d, f] = K,
      lo = -A + a + 4,
      hi = A - b - 6,
      gx = r() < 0.5 ? lo : hi;
    return {
      V: [
        [-A + a, -B],
        [A - b, -B],
        [A, -B + b],
        [A, B - d],
        [A - d, B],
        [-A + f, B],
        [-A, B - f],
        [-A, -B + a]
      ],
      gx: cl(gx, -A + a + 2, Math.max(-A + a + 2, A - b - 4)),
      keep: 'house'
    };
  },
  poly: (A, B, r) => {
    const c = Math.max(3, Math.round(Math.min(A, B) * 0.6) - (r() < 0.3 ? 1 : 0));
    return {
      V: [
        [-A + c, -B],
        [A - c, -B],
        [A, -B + c],
        [A, B - c],
        [A - c, B],
        [-A + c, B],
        [-A, B - c],
        [-A, -B + c]
      ],
      gx: -1,
      keep: r() < 0.55 ? 'round' : 'house',
      towers: 'all',
      barb: 1,
      style: 'r'
    };
  },
  ridge: (A, B, r) => {
    const j = 2 + Math.floor(r() * 2),
      a = 2 + Math.floor(r() * 3),
      y1 = Math.round(-B * 0.1 + r() * 3),
      c = Math.max(3, Math.round(Math.min(A, B) * 0.55)),
      k = 2 + Math.floor(r() * 2),
      x2 = Math.round(A * (-0.05 + 0.2 * r())),
      f = 2 + Math.floor(r() * 3);
    return {
      V: [
        [-A + f, -B],
        [A - a, -B],
        [A, -B + a],
        [A, y1],
        [A - j, y1 + j],
        [A - j, B - c],
        [A - j - c, B],
        [x2, B],
        [x2 - k, B - k],
        [-A + 3, B - k],
        [-A, B - k - 3],
        [-A, -B + f]
      ],
      gx: cl(-A + f + 3 + Math.floor(r() * 3), -A + f + 2, A - a - 4),
      keep: 'house',
      drop: 1
    };
  },
  wards: (A, B, r) => {
    const a = r() < 0.5 ? 0 : 3,
      n = 2 + Math.floor(r() * 2),
      yc = Math.round(-B * 0.12) + Math.floor(r() * 2),
      c = 4 + Math.floor(r() * 2),
      s = r() < 0.5 ? 1 : -1;
    return {
      V: [
        [-A + a, -B],
        [A - a, -B],
        [A, -B + a],
        [A, yc - 1],
        [A - n, yc - 1 + n],
        [A - n, B - c],
        [A - n - c, B],
        [-A + c, B],
        [-A, B - c],
        [-A, -B + a]
      ],
      gx: s < 0 ? -A + a + 4 : A - a - 6,
      cross: {y: yc, gx: s < 0 ? cl(A - n - 7, -A + 4, A - n - 5) : -A + 5},
      keep: r() < 0.35 ? 'round' : 'house',
      main: [0, (yc + B) / 2]
    };
  },
  wallkeep: (A, B, r) => {
    const a = 3 + Math.floor(r() * 3),
      b = r() < 0.5 ? 0 : 3,
      c = 3 + Math.floor(r() * 2);
    return {
      V: [
        [-A + b, -B],
        [A - a, -B],
        [A, -B + a],
        [A, B - c],
        [A - c, B],
        [-A + c, B],
        [-A, B - c],
        [-A, -B + b]
      ],
      gx: cl(Math.round(-A * 0.55 + r() * A * 0.5), -A + b + 3, A - a - 5),
      keep: 'tower',
      kx: Math.round((r() - 0.2) * A * 0.5)
    };
  },
  mound: (A, B, r) => {
    const a = 4 + Math.floor(r() * 3),
      b = 4 + Math.floor(r() * 3),
      c = 3 + Math.floor(r() * 2);
    return {
      V: [
        [-A + a, -B],
        [A - b, -B],
        [A, -B + b],
        [A, B - c],
        [A - c, B],
        [-A + c, B],
        [-A, B - c],
        [-A, -B + a]
      ],
      gx: cl(-1 + Math.round((r() - 0.5) * A * 0.7), -A + a + 3, A - b - 5),
      keep: 'shell',
      kx: Math.round((r() - 0.5) * A * 0.45)
    };
  }
};
const CMIN = {cut: [7, 6], ridge: [10, 9], wards: [10, 11], wallkeep: [9, 8], mound: [11, 9], poly: [9, 9]};

// The side the gate is on (0 top, 1 right, 2 bottom, 3 left): the one the scene is approached from, unless there is no
// room on that side for a road up to the gate. need: squares from the middle to the far side of the moat.
function gateSide(need) {
  const L = LAY,
    a = L.a0,
    s0 = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 1 : 3) : Math.sin(a) > 0 ? 2 : 0,
    room = s => {
      const [dx, dy] = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0]
      ][s];
      let r = 0,
        m = 0,
        x = Math.round(L.cx),
        y = Math.round(L.cy);
      for (; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy, m++) if (r === m && inReg(x, y)) r++;
      return 2 * Math.min(r - need - 2, 0) + Math.min(m - need - 8, 0);
    };
  let b = s0,
    v = room(s0);
  for (let k = 1; k < 4; k++) {
    const s = (s0 + k) % 4,
      q = room(s);
    if (q > v + 0.5) {
      v = q;
      b = s;
    }
  }
  return b;
}
// Build a castle round LAY's centre. op: plan (a key of CPLAN, else by seed), gs (the side the gate is on, 0 top 1 right 2
// bottom 3 left), sea (it stands in water: the moat is the sea), pf(i) (ground to leave alone, for a castle on a mesa),
// A, B (half sizes to aim for), noBarb, dry. Returns null when it does not fit, else what the scenes round it need:
// gate {p: its two squares at the outer end of the bridge, dx, dy, base}, post (outside the postern), at(X,Y) (a local
// point on the map), sq(lx,ly) (a local square's index), dist (from the walls), plan, and facts for the notes.
// When there is no room for it where it was wanted (a small part of a combined map), the smallest plan is tried a few
// squares away to each side, then with its gate on the other sides; LAY's centre goes with it. With op.test nothing is
// built: it only says whether there is room, and moves LAY's centre there.
function castle(RG, sd, am, op) {
  op = op || {};
  let C = castleAt(RG, sd, am, op);
  if (C || op.first) return C;
  const L = LAY,
    x0 = L.cx,
    y0 = L.cy,
    g0 = op.gs ?? gateSide(L.rc * 0.88 + 7);
  for (const tight of [false, true])
    for (const gs of op.keepGate ? [g0] : [g0, (g0 + 1) % 4, (g0 + 3) % 4]) {
      for (let q = 0; q < 25 && !C; q++) {
        const R = q ? (q < 9 ? 3 : q < 17 ? 6 : 10) : 0,
          a = (q * Math.PI) / 4;
        L.cx = x0 + Math.round(Math.cos(a) * R);
        L.cy = y0 + Math.round(Math.sin(a) * R);
        C = castleAt(RG, sd, am, {...op, plan: 'cut', A: 7, B: 6, gs, tight});
      }
      if (C) return C;
    }
  L.cx = x0;
  L.cy = y0;
  return null;
}
function castleAt(RG, sd, am, op) {
  const L = LAY,
    {e, t} = S,
    tier = tierN(),
    rng = k => rngOf(sd, 'castle:' + k);
  GEN.keep = GEN.keep || [];
  const gs = op.gs ?? gateSide(L.rc * 0.88 + 7),
    mir = op.mir ?? rng('flip')() < 0.5,
    cx = Math.round(L.cx),
    cy = Math.round(L.cy),
    inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H,
    P2 = (X, Y) => {
      if (mir) X = -X;
      return gs === 0 ? [cx + X, cy + Y] : gs === 2 ? [cx - X, cy - Y] : gs === 1 ? [cx - Y, cy + X] : [cx + Y, cy - X];
    },
    C2 = (lx, ly) => {
      const [x, y] = P2(lx + 0.5, ly + 0.5),
        X = Math.floor(x),
        Y = Math.floor(y);
      return inB(X, Y) ? Y * W + X : -1;
    },
    WS = s => ((mir && s % 2 ? 4 - s : s) + gs) % 4,
    loc = (x, y) => {
      const X = x - cx,
        Y = y - cy,
        [a, b] = gs === 0 ? [X, Y] : gs === 2 ? [-X, -Y] : gs === 1 ? [Y, -X] : [-Y, X];
      return [mir ? -a : a, b];
    },
    WK = wK(),
    wet = op.sea || (!op.dry && !op.pf && WK >= 0.13),
    mw = op.sea ? 3 : wet ? cl(Math.round(2.4 * WK), 1, 4) : 2,
    m0 = 2.6,
    m1 = m0 + mw;
  // the size, then a plan that fits: the walls and three squares round them stay inside the region
  const rs = rng('size'),
    big = op.A === 7 && op.B === 6 ? 1 : [0, 0.88, 1, 1.3][tier] * (0.94 + 0.16 * rs());
  let kind = op.plan || layOf('castle'),
    pl = null,
    G = null;
  const sizeOf = k => {
    const A = op.A || cl(L.rc * 1.08, 8, 14.5) * big,
      B = op.B || cl(L.rc * 0.88, 7, 11.5) * big;
    return k === 'poly'
      ? [(A + B) / 2, (A + B) / 2]
      : k === 'wards'
        ? [A * 0.92, B * 1.22]
        : k === 'mound'
          ? [A, B * 0.95]
          : [A, B];
  };
  for (const k of [kind, 'cut']) {
    let [A, B] = sizeOf(k).map(Math.round);
    const [mA, mB] = CMIN[k];
    A = Math.max(A, mA);
    B = Math.max(B, mB);
    for (;;) {
      const p = CPLAN[k](A, B, rng('plan:' + k)),
        g = cRing(p.V),
        far = p.keep === 'tower' || p.keep === 'shell' ? 6 : 3;
      let ok = true;
      for (let ly = -B - 5; ly < B + far && ok; ly++)
        for (let lx = -A - 4; lx < A + 4; lx++) {
          const d = pDist(g.O, lx + 0.5, ly + 0.5);
          if (d < (op.tight ? 1.6 : 3.2) || (ly >= B && Math.abs(lx - (p.kx || 0)) < 7 && far > 3)) {
            const i = C2(lx, ly);
            if (i < 0 || !inReg(i % W, (i / W) | 0)) {
              ok = false;
              break;
            }
          }
        }
      if (ok) {
        pl = p;
        G = g;
        kind = k;
        pl.A = A;
        pl.B = B;
        break;
      }
      if (A <= mA && B <= mB) break;
      if (B <= mB || (A > mA && A - mA >= B - mB)) A--;
      else B--;
    }
    if (pl) break;
  }
  if (!pl || op.test) return pl;
  if (op.gx != null) {
    const g = G.ed.find(q => q.uy === 0 && q.ux > 0 && Math.abs(q.a[1] + pl.B) < 0.01);
    if (g) pl.gx = cl(op.gx, Math.ceil(g.a[0]) + 3, Math.floor(g.b[0]) - 5);
  }
  const {A, B} = pl,
    rl = rng('build'),
    ri = (a, b) => a + Math.floor(rl() * (b - a + 1)),
    O = G.O,
    drop = op.drop || (pl.drop && !op.sea && !op.pf ? cl(hgt(4), 4, 9) : 0);
  // squares by role: 1 yard, 2 wall-walk, 3 tower, 4 gate passage, 5 round room, 6 breach, 7 bridge, 8 postern, 9 mound
  const role = new Int8Array(W * H),
    tid = new Int16Array(W * H).fill(-1),
    busy = new Uint8Array(W * H),
    moat = new Uint8Array(W * H),
    X0 = -A - 9,
    X1 = A + 9,
    Y0 = -B - 16,
    Y1 = B + 10,
    each = f => {
      for (let ly = Y0; ly < Y1; ly++)
        for (let lx = X0; lx < X1; lx++) {
          const i = C2(lx, ly);
          if (i >= 0) f(i, lx, ly);
        }
    },
    ro = (lx, ly) => {
      const i = C2(lx, ly);
      return i < 0 ? 0 : role[i];
    };
  each((i, lx, ly) => {
    if (inPg(O, lx + 0.5, ly + 0.5)) role[i] = inPg(G.I, lx + 0.5, ly + 0.5) ? 1 : 2;
  });
  const TW = [],
    cuts = G.ed.map(() => []),
    rounds = [];
  // a tower (or a round room, role 5) over whatever is there: P its outline in the local frame
  const addT = (P, o) => {
      const b = P.reduce(
          (q, p) => [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])],
          [99, 99, -99, -99]
        ),
        T = {P, cells: [], role: 3, ...o},
        n = TW.length;
      for (let ly = Math.floor(b[1]); ly < b[3]; ly++)
        for (let lx = Math.floor(b[0]); lx < b[2]; lx++)
          if (inPg(P, lx + 0.5, ly + 0.5)) {
            const i = C2(lx, ly);
            if (i >= 0) {
              T.cells.push(i);
              role[i] = T.role;
              tid[i] = n;
            }
          }
      TW.push(T);
      return T;
    },
    addR = (n, x, y, o) => {
      const [f, R] = TWR[n],
        sx = Math.floor(x + 0.5 - f) + f,
        sy = Math.floor(y + 0.5 - f) + f;
      rounds.push([sx, sy, R]);
      return addT(pRound(sx, sy, R), {x: sx, y: sy, R, ...o});
    },
    addS = (x0, y0, x1, y1, o) =>
      addT(
        [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1]
        ],
        {x: (x0 + x1) / 2, y: (y0 + y1) / 2, R: (x1 - x0) * 0.6, ...o}
      );
  // the gatehouse: a passage two squares wide and three deep between two towers, square, pointed or D-shaped. y: the
  // outer line of the wall it stands in
  const gateAt = (gx, y, st) => {
    const w = st === 'D' ? 4 : st === 'b' ? 3 : 2;
    for (const s of [0, 1]) {
      const x0 = s ? gx + 2 : gx - w,
        x1 = x0 + w,
        m = (x0 + x1) / 2;
      if (st === 'D')
        addT(
          [
            [x0, y + 1],
            [x0, y - 1],
            ...Array.from({length: 13}, (_, k) => [
              m - Math.cos(((k + 1) / 14) * Math.PI) * 2,
              y - 1 - Math.sin(((k + 1) / 14) * Math.PI) * 1.9
            ]),
            [x1, y - 1],
            [x1, y + 1]
          ],
          {x: m, y: y - 0.8, R: 2, gate: 1}
        );
      else if (st === 'b')
        addT(
          [
            [x0, y + 1],
            [x0, y - 1.6],
            [m, y - 3.1],
            [x1, y - 1.6],
            [x1, y + 1]
          ],
          {x: m, y: y - 0.5, R: 1.7, gate: 1}
        );
      else addS(x0, y - 2, x1, y + 1, {gate: 1});
    }
    for (let ly = y - 2; ly <= y; ly++)
      for (let lx = gx; lx < gx + 2; lx++) {
        const i = C2(lx, ly);
        if (i >= 0) {
          role[i] = 4;
          tid[i] = -1;
        }
      }
    return {gx, y, w};
  };
  const wideK = Math.min(A, B) >= 10,
    gst = wideK ? ['D', 'b', 's', 'D'][ri(0, 3)] : ['s', 'b'][ri(0, 1)],
    gx = pl.gx,
    gates = [gateAt(gx, -B, gst)];
  {
    const k = G.ed.findIndex(
      g => g.uy === 0 && g.ux > 0 && Math.abs(g.a[1] + B) < 0.01 && g.a[0] <= gx && g.b[0] >= gx + 2
    );
    if (k >= 0) cuts[k].push([gx - G.ed[k].a[0], gx + 2 - G.ed[k].a[0], 0]);
  }
  // towers at the corners of the wall and along its longest sides, none too near another or the gate
  const free = (x, y, R) => TW.every(T => Math.hypot(T.x - x, T.y - y) >= T.R + R + (pl.towers === 'all' ? 1.2 : 2.2)),
    style = pl.style || ['r', 'm', 's', 'r'][ri(0, 3)],
    nb = wideK ? (tier === 3 ? 21 : 12) : 9,
    nn = G.ed.length;
  if (pl.keep === 'tower') {
    const big_ = A >= 10 && B >= 9;
    pl.kt = addR(big_ ? 52 : 32, pl.kx, B - 1, {role: 5, keep: 1});
  }
  let mound = null;
  if (pl.keep === 'shell') {
    const n = A >= 12 ? 52 : 32,
      R = TWR[n][1],
      rt = R + 1.7;
    mound = {x: pl.kx, y: B, R, rt, rb: rt + 1.4, h: 8, n};
  }
  const mnd = (x, y) => (mound ? Math.hypot(x - mound.x, y - mound.y) : 99);
  // a short slanted side gets one tower across the middle of it instead of one at its end
  if (pl.towers !== 'all')
    G.ed.forEach(g => {
      if (!g.diag || g.l > 5.8) return;
      const [x, y] = eAt(g, g.l / 2, 0.45);
      if (mnd(x, y) > (mound ? mound.rb + 3 : 0) && free(x, y, TWR[nb][1])) addR(nb, x, y, {});
    });
  G.ed.forEach((g, k) => {
    const p = G.ed[(k + nn - 1) % nn],
      v = g.a,
      iv = g.d,
      sq = !g.diag && !p.diag && Math.abs(p.ux * g.ux + p.uy * g.uy) < 0.1,
      cvx = p.ux * g.uy - p.uy * g.ux > 0,
      n = pl.towers === 'all' ? (wideK ? 21 : 12) : nb,
      m = [v[0] + (iv[0] - v[0]) * 0.35, v[1] + (iv[1] - v[1]) * 0.35],
      R = TWR[n][1];
    if (mnd(m[0], m[1]) < (mound ? mound.rb + 3 : 0)) return;
    if (!cvx || !free(m[0], m[1], R)) return;
    if (sq && (style === 's' || (style === 'm' && rl() < 0.5))) {
      const s = wideK ? 2 : 1.5,
        qx = wideK ? Math.round(m[0]) : Math.floor(m[0]) + 0.5,
        qy = wideK ? Math.round(m[1]) : Math.floor(m[1]) + 0.5;
      addS(qx - s, qy - s, qx + s, qy + s, {});
      return;
    }
    addR(n === 21 && !pl.towers && rl() < 0.4 ? 12 : n, m[0], m[1], {});
  });
  G.ed.forEach((g, k) => {
    if (g.l < 13) return;
    const [x, y] = eAt(g, g.l * (0.42 + 0.16 * rl()), 0.3);
    if (!free(x, y, 2) || mnd(x, y) < (mound ? mound.rb + 3 : 0)) return;
    addR(9, x, y, {});
  });
  // the inner wall between two wards, with its own gate
  const inner = [];
  if (pl.cross) {
    const {y, gx: g2} = pl.cross;
    let xa = 99,
      xb = -99;
    for (let lx = -A; lx < A; lx++)
      if (ro(lx, y) === 1) {
        xa = Math.min(xa, lx);
        xb = Math.max(xb, lx + 1);
      }
    if (xb - xa > 8) {
      for (let lx = xa; lx < xb; lx++) {
        const i = C2(lx, y);
        if (i >= 0 && role[i] === 1) role[i] = 2;
      }
      const gg = cl(g2, xa + 3, xb - 5);
      gates.push({...gateAt(gg, y, 's'), inn: 1});
      inner.push([xa, gg], [gg + 2, xb]);
      pl.cross.ok = 1;
      pl.cross.xa = xa;
      pl.cross.xb = xb;
    }
  }
  // the mound takes its squares from the yard and the wall
  if (mound)
    each((i, lx, ly) => {
      if (mnd(lx + 0.5, ly + 0.5) < mound.rt) {
        role[i] = 9;
        tid[i] = -1;
      } else if (mnd(lx + 0.5, ly + 0.5) < mound.rb && role[i] !== 2 && role[i] !== 3) {
        role[i] = 9;
        tid[i] = -1;
      }
    });
  if (mound)
    G.ed.forEach((g, k) => {
      let a = 99,
        b = -99;
      for (let ly = -B - 3; ly < B + 3; ly++)
        for (let lx = -A - 3; lx < A + 3; lx++) {
          if (ro(lx, ly) !== 9) continue;
          const X = lx + 0.5 - g.a[0],
            Y = ly + 0.5 - g.a[1],
            s = X * g.ux + Y * g.uy,
            d = -(X * g.nx + Y * g.ny);
          if (d > -0.01 && d < g.w && s > 0 && s < g.l) {
            a = Math.min(a, s);
            b = Math.max(b, s);
          }
        }
      if (b > a) {
        const q = g.diag ? 0.36 : 0.5;
        cuts[k].push([a - q, b + q, 9]);
      }
    });
  // a way through the wall: the squares of side g between s0 and s1
  const inCut = (g, s0, s1, rl_) => {
      const c = [];
      each((i, lx, ly) => {
        if (role[i] !== 2) return;
        const X = lx + 0.5 - g.a[0],
          Y = ly + 0.5 - g.a[1],
          s = X * g.ux + Y * g.uy,
          d = -(X * g.nx + Y * g.ny);
        if (d > -0.01 && d < g.w && s > s0 && s < s1) c.push(i);
      });
      if (rl_) for (const i of c) role[i] = rl_;
      return c;
    },
    // stretches of wall clear of towers, gates and each other: [side, from, to]
    runs = (min, gap = 1.2) => {
      const o = [];
      G.ed.forEach((g, k) => {
        let a = null;
        const N = Math.floor(g.l / 0.25);
        for (let j = 0; j <= N; j++) {
          const s = j * 0.25,
            [x, y] = eAt(g, s, g.w / 2),
            ok =
              j < N &&
              s > 0.6 &&
              s < g.l - 0.6 &&
              TW.every(T => Math.hypot(T.x - x, T.y - y) > T.R + gap) &&
              mnd(x, y) > (mound ? mound.rt + 1.6 : 0) &&
              cuts[k].every(c => s < c[0] - 1.2 || s > c[1] + 1.2);
          if (ok && a === null) a = s;
          if (!ok && a !== null) {
            if (s - a >= min) o.push([k, a, s]);
            a = null;
          }
        }
      });
      return o;
    },
    back = (k, s) => {
      const [x, y] = eAt(G.ed[k], s);
      return Math.hypot(x - gx - 1, y + B);
    };
  // the postern: a small door as far from the gate as the wall allows (on a ridge, over the cliff)
  let post = null;
  {
    const c = [...runs(3.2), ...(op.postW ? runs(1.3, 0.75) : [])]
      .map(([k, a, b]) => {
        const g = G.ed[k],
          s = (a + b) / 2 + (rl() - 0.5) * Math.max(0, b - a - 3.4);
        return [
          back(k, s) +
            4 * rl() +
            (drop && dropS(...eAt(g, s, -2.5)) ? 6 : 0) -
            (wet && g.diag ? 7 : 0) +
            (op.postW
              ? op.postW(...P2(...eAt(g, s))) -
                (pl.kt && Math.hypot(pl.kt.x - eAt(g, s)[0], pl.kt.y - eAt(g, s)[1]) < pl.kt.R + 5 ? 14 : 0)
              : 0),
          k,
          s
        ];
      })
      .sort((a, b) => b[0] - a[0])[0];
    if (c) {
      const g = G.ed[c[1]],
        w = g.diag ? Math.SQRT2 : 1,
        s0 = eCut(g, c[2] - w / 2),
        s1 = s0 + w,
        cs = inCut(g, s0, s1);
      if (cs.length === (g.diag ? 2 : 1)) {
        inCut(g, s0, s1, 8);
        cuts[c[1]].push([s0, s1, 8]);
        post = {k: c[1], g, s0, s1, s: (s0 + s1) / 2, c: cs};
      }
    }
  }
  function dropS(X, Y) {
    return (
      drop &&
      (op.dropS
        ? op.dropS(X, Y, pl)
        : X >= A - 3
          ? Y + B - 3 + 0.7 * (X - A) > 0
          : Y >= B - 4
            ? X + A - 4 + 0.7 * (Y - B) > 0
            : X + Y > 0)
    );
  }
  // the breach (Standard and up): a stretch come down in a spill of rubble, inside and out, two squares wide at Standard
  // and wider on a Set piece; never by the gate or the postern
  let breach = null;
  if (tier >= 2 && !op.noBreach) {
    const rb = rng('breach'),
      w = tier === 3 ? ri(4, 5) : ri(2, 3),
      c = runs(w + 2)
        .filter(([k, a, b]) => !pl.cross || eAt(G.ed[k], (a + b) / 2)[1] < pl.cross.y - 1 || rb() < 0.35)
        .map(([k, a, b]) => {
          const s = a + 1 + w / 2 + rb() * Math.max(0, b - a - 2 - w);
          return [
            Math.min(back(k, s), 16) +
              5 * rb() +
              (G.ed[k].diag ? 3 : 0) -
              (drop && dropS(...eAt(G.ed[k], s, -3)) ? 9 : 0) +
              (op.brW ? op.brW(...P2(...eAt(G.ed[k], s))) : 0),
            k,
            s
          ];
        })
        .sort((a, b) => b[0] - a[0])[0];
    if (c) {
      const g = G.ed[c[1]],
        s0 = eCut(g, c[2] - w / 2),
        s1 = eCut(g, s0 + w),
        cs = inCut(g, s0, s1, 6);
      if (cs.length) {
        cuts[c[1]].push([s0, s1, 6]);
        breach = {g, s0, s1, s: (s0 + s1) / 2, w: s1 - s0, c: cs};
      }
    }
  }
  // ===== the ground =====
  const dist = (X, Y) => {
    let d = pDist(O, X, Y);
    for (const [x, y, R] of rounds) if (R > 3) d = Math.min(d, Math.hypot(X - x, Y - y) - R);
    if (mound) d = Math.min(d, mnd(X, Y) - mound.rb);
    return d;
  };
  let base = cl(e[cy * W + cx], -2, op.pf ? 18 : wmax());
  if (op.base != null) base = op.base;
  // on a ridge the high ground runs on in front of the gate, and behind the walls the land falls away in a cliff
  if (drop) {
    base = cl(base + drop, 2, 14);
    const lift = new Uint8Array(W * H);
    for (let y = RG[1]; y <= RG[3]; y++)
      for (let x = RG[0]; x <= RG[2]; x++) {
        const i = y * W + x;
        if (S.l[i] || !inReg(x, y)) continue;
        const [X, Y] = loc(x + 0.5, y + 0.5),
          d = dist(X, Y),
          n = (vn(x * 0.16, y * 0.16, sd + 641) - 0.5) * 3 + (vn(x * 0.45, y * 0.45, sd + 642) - 0.5) * 1.2;
        if (d > 3.1 && dropS(X + n * (d > 5 ? 1 : 0.2), Y + n * (d > 5 ? 1 : 0.2))) continue;
        lift[i] = 1;
      }
    for (let i = 0; i < W * H; i++)
      if (lift[i]) {
        e[i] = cl(Math.min(e[i], wmax() + 3) + drop, -8, 24);
        if (t[i] === WATER) t[i] = GRASS;
      }
  }
  const yd = base,
    ww = yd + CW_,
    tt = ww + CT_,
    ext = Math.ceil(Math.max(A, B) * 1.2 + m1) + 12,
    keepS = new Set();
  for (let y = cy - ext; y <= cy + ext; y++)
    for (let x = cx - ext; x <= cx + ext; x++) {
      if (!inB(x, y) || !inReg(x, y)) continue;
      const i = y * W + x;
      if (S.l[i]) continue;
      const [X, Y] = loc(x + 0.5, y + 0.5),
        d0 = dist(X, Y),
        d = d0 + (d0 < 0 ? 0 : (vn(x * 0.25, y * 0.25, sd + 632) - 0.5) * (op.sea ? 2.2 : 0.35)),
        kz = m1 + 4 + 2.5 * vn(x * 0.15, y * 0.15, sd + 633);
      if (d > kz + 3 || (op.pf && d0 > 0 && op.pf(i))) continue;
      if (drop && d0 > 2.6 && e[i] < base - 2) continue;
      keepS.add(i);
      S.r[i] = 0;
      S.c[i] &= ~C_PATH;
      S.f[i] = 0;
      if (op.sea && d0 < m0) {
        S.b[i] = 0;
        S.g[i] &= ~G_BIOME;
      }
      if (d0 < 0) {
        e[i] = yd;
        t[i] = vn(x * 0.3, y * 0.3, sd + 635) > 0.62 ? GRASS : DIRT;
      } else if (d < m0) {
        e[i] = base;
        t[i] = op.sea && vn(x * 0.4, y * 0.4, sd + 636) > 0.5 ? STONE : GRASS;
      } else if (op.sea) {
        if (t[i] === WATER) moat[i] = 1;
        else if (op.neck && d < m1) {
          moat[i] = 1;
          e[i] = base - Math.min(4, base);
          t[i] = DIRT;
          S.r[i] = R_ROCKS;
        }
      } else if (d < m1 && !op.noMoat) {
        moat[i] = 1;
        if (wet && !drop) {
          e[i] = base - 1;
          t[i] = WATER;
        } else {
          e[i] = base - 2;
          t[i] = DIRT;
          if (vn(x * 0.5, y * 0.5, sd + 634) > 0.5) S.r[i] = R_ROCKS;
        }
      } else if (!op.pf) {
        e[i] = Math.round(base + (e[i] - base) * sm(kz, kz + 3, d));
        if (t[i] >= WATER) t[i] = GRASS;
      }
    }
  for (const i of keepS) GEN.keep.push(i);
  PR = PR.filter(p => !(p.g && keepS.has((p.y | 0) * W + (p.x | 0))));
  // heights and floors by role
  each((i, lx, ly) => {
    const q = role[i];
    if (!q || S.l[i]) return;
    if (!inReg(i % W, (i / W) | 0)) {
      role[i] = 0;
      return;
    }
    const fl = (h, f) => {
      e[i] = h;
      t[i] = STONE;
      S.f[i] = f;
      S.r[i] = 0;
      keepS.has(i) || GEN.keep.push(i);
    };
    if (q === 2) fl(ww, 2);
    else if (q === 3) fl(tt, 2);
    else if (q === 4 || q === 8) fl(yd, 2);
    else if (q === 5) fl(yd + 1, 2);
    else if (q === 6) {
      e[i] = yd + 2;
      t[i] = DIRT;
      S.r[i] = R_RUBBLE;
      S.f[i] = 0;
    } else if (q === 9) {
      const d = mnd(lx + 0.5, ly + 0.5);
      S.f[i] = 0;
      S.r[i] = 0;
      t[i] = d < mound.rt ? GRASS : vn(lx * 0.6, ly * 0.6, sd + 643) > 0.55 ? DIRT : GRASS;
      e[i] = d < mound.rt ? yd + mound.h : yd + mound.h / 2;
    }
  });
  // ===== the mound: the round keep on top, a stair up from the yard, and a worn gully down the back
  const map = (lx, ly, f) => {
      const i = C2(lx, ly);
      if (i >= 0 && !S.l[i] && inReg(i % W, (i / W) | 0)) f(i, i % W, (i / W) | 0);
    },
    stair = (lx, ly, d, o) =>
      map(lx, ly, (i, x, y) => {
        const q = {x, y, d, ...o};
        ST = ST.filter(s => s.x !== x || s.y !== y);
        ST.push(q);
        GEN.st.push(q);
        busy[i] = 1;
      });
  if (mound) {
    pl.kt = addR(mound.n, mound.x, mound.y, {role: 5, keep: 1, h: yd + mound.h});
    for (const i of pl.kt.cells) {
      e[i] = yd + mound.h;
      t[i] = STONE;
      S.f[i] = F_STONE;
    }
    const yt = Math.ceil(mound.y - mound.rt - 0.01);
    for (let k = 1; k < mound.h / 2; k++)
      for (const lx of [mound.x - 1, mound.x]) {
        let ly = yt - k;
        map(lx, ly, i => {
          role[i] = 9;
          tid[i] = -1;
          e[i] = yd + mound.h - 2 * k;
          t[i] = STONE;
          S.r[i] = 0;
        });
        stair(lx, ly, WS(2));
      }
    // where the top falls short of the stair, square it off
    for (const lx of [mound.x - 1, mound.x])
      for (let ly = yt; ly < yt + 2; ly++)
        map(lx, ly, i => {
          if (role[i] !== 5) {
            role[i] = 9;
            e[i] = yd + mound.h;
            t[i] = GRASS;
          }
        });
    pl.foot = [mound.x - 1, yt - mound.h / 2];
    const an = (rl() < 0.5 ? 0.25 : 0.75) * Math.PI + (rl() - 0.5) * 0.3;
    for (let k = 0; k < 5; k++)
      for (const o of [-0.5, 0.5]) {
        const d = mound.rt + 0.3 + k,
          lx = Math.floor(mound.x + Math.cos(an) * d - Math.sin(an) * o),
          ly = Math.floor(mound.y + Math.sin(an) * d + Math.cos(an) * o);
        map(lx, ly, i => {
          if (role[i] === 5 || role[i] === 2 || role[i] === 3) return;
          role[i] = 9;
          e[i] = Math.max(yd, yd + mound.h - 2 * (k + 1));
          t[i] = DIRT;
          S.r[i] = R_ROCKS;
          moat[i] = 0;
          S.f[i] = 0;
        });
      }
  }
  // the bridge over the moat and the road beyond
  let py = -B - 3;
  const pave = (lx, ly) => {
    const a = C2(gx, ly),
      b = C2(gx + 1, ly),
      w = (a >= 0 && (moat[a] || (op.sea && t[a] === WATER))) || (b >= 0 && (moat[b] || (op.sea && t[b] === WATER)));
    map(lx, ly, i => {
      if (op.pf && op.pf(i)) return;
      e[i] = base;
      t[i] = DIRT;
      S.r[i] = 0;
      if (w) {
        role[i] = 7;
        S.f[i] = F_WOOD;
      } else S.c[i] |= C_ROAD;
    });
  };
  if ((pl.barb || op.barb) && !op.noBarb && !op.pf) {
    const yb = -B - Math.ceil(m1) - 3;
    let ok = true;
    for (let ly = yb - 5; ly <= yb + 1; ly++)
      for (let lx = gx - 4; lx < gx + 6; lx++) {
        const i = C2(lx, ly);
        if (i < 0 || !inReg(i % W, (i / W) | 0) || S.l[i]) ok = false;
      }
    if (ok) {
      for (let ly = yb - 5; ly <= yb + 1; ly++)
        for (let lx = gx - 4; lx < gx + 6; lx++)
          map(lx, ly, i => {
            if (!role[i] && !moat[i]) {
              e[i] = base;
              if (t[i] >= WATER) t[i] = GRASS;
              S.r[i] = 0;
            }
          });
      for (let ly = -B - 3; ly > yb; ly--) for (const lx of [gx, gx + 1]) pave(lx, ly);
      const n0 = TW.length;
      gates.push({...gateAt(gx, yb, 's'), out: 1});
      for (let k = n0; k < TW.length; k++)
        for (const i of TW[k].cells) {
          e[i] = tt;
          t[i] = STONE;
          S.f[i] = F_STONE;
          S.r[i] = 0;
          S.c[i] = 0;
        }
      for (let ly = yb - 2; ly <= yb; ly++)
        for (const lx of [gx, gx + 1])
          map(lx, ly, i => {
            e[i] = base;
            t[i] = STONE;
            S.f[i] = F_STONE;
            S.r[i] = 0;
            S.c[i] = 0;
          });
      stair(gx - 1, yb + 1, WS(0));
      stair(gx + 2, yb + 1, WS(0));
      pl.sd = [
        [gx - 1, yb],
        [gx + 2, yb]
      ];
      py = yb - 3;
      pl.barbOk = 1;
    }
  }
  for (let k = 0; k < mw + 4; k++) {
    for (const lx of [gx, gx + 1]) pave(lx, py - k);
  }
  const end = py - mw - 3,
    gate = (() => {
      const a = C2(gx, end),
        b = C2(gx + 1, end),
        c = C2(gx, end - 1);
      if (a < 0 || b < 0 || c < 0) return null;
      return {
        p: [
          [a % W, (a / W) | 0],
          [b % W, (b / W) | 0]
        ],
        dx: (c % W) - (a % W),
        dy: ((c / W) | 0) - ((a / W) | 0),
        base
      };
    })();
  // over a wet moat the postern has a plank to the far bank, or stepping stones where the wall stands slantwise
  if (post && !op.sea) {
    const {g, s} = post,
      q = g.diag ? 0.72 : 0.5;
    each((i, lx, ly) => {
      const X = lx + 0.5 - g.a[0],
        Y = ly + 0.5 - g.a[1],
        a = Math.abs(X * g.ux + Y * g.uy - s),
        o = X * g.nx + Y * g.ny;
      if (o < 0 || o > m1 + 1 || a >= q || role[i] || S.l[i] || !moat[i] || t[i] !== WATER) return;
      moat[i] = 0;
      S.r[i] = 0;
      if (g.diag) {
        t[i] = DIRT;
        S.r[i] = R_ROCKS;
        e[i] = base - 1;
      } else {
        t[i] = DIRT;
        S.f[i] = F_WOOD;
        e[i] = base;
      }
    });
  }
  // the breach's rubble lies fanned out down both sides of the gap and fills the moat in front of it
  if (breach) {
    const {g, s} = breach,
      rb = rng('spill'),
      hw = breach.w / 2;
    each((i, lx, ly) => {
      const X = lx + 0.5 - g.a[0],
        Y = ly + 0.5 - g.a[1],
        a = Math.abs(X * g.ux + Y * g.uy - s),
        o = X * g.nx + Y * g.ny;
      if (role[i] > 1 || S.l[i]) return;
      const out_ = o > 0,
        d = out_ ? o : -o - g.w;
      if (
        d < 0 ||
        d > (out_ ? m1 + 1.5 : 2.6) ||
        a > hw + 0.2 + d * (out_ ? 0.35 : 0.3) + (hash(lx, ly, sd + 644) - 0.5) * 0.8
      )
        return;
      if (moat[i]) {
        t[i] = DIRT;
        e[i] = base - 1;
        S.r[i] = R_RUBBLE;
        moat[i] = 0;
      } else if (d < (out_ ? 3.4 : 2.4)) {
        S.r[i] = R_RUBBLE;
        if (d < 1) e[i] = Math.max(e[i], yd + 1);
      }
    });
    for (let k = 0; k < 4 + Math.round(hw * 2); k++) {
      const [x, y] = P2(...eAt(g, s + (rb() - 0.5) * (breach.w + 2), -0.6 - rb() * 3.4)),
        i = (y | 0) * W + (x | 0);
      if (inB(x | 0, y | 0) && !role[i] && t[i] < WATER)
        PR.push({x, y, t: 'r', s: 0.45 + 0.5 * rb(), sd: (rb() * 1e6) | 0, g: 1, o: 1});
    }
  }
  // ===== walls: wherever two parts meet
  const set = new Map(),
    put = (k, x, y, v) => {
      (k === 'h' ? genHW : genVW)(x, y, v);
      set.set(k + (k === 'h' ? y * W + x : y * (W + 1) + x), v);
    },
    doors = new Map(),
    gl = [],
    rw = rng('slits'),
    posts = [];
  const meet = (i, j, k, x, y) => {
    const a = role[i],
      b = role[j];
    if (a === b && (tid[i] === tid[j] || a !== 3)) return;
    const lo = Math.min(a, b),
      hi = Math.max(a, b),
      hiI = a === hi ? i : j,
      loI = a === hi ? j : i;
    if (a === 3 && b === 3) return put(k, x, y, 3);
    if (hi === 9) {
      if (lo === 5) return put(k, x, y, 3);
      if (lo === 2 || lo === 3) return lo === 3 ? put(k, x, y, 3) : 0;
      return;
    }
    if (hi === 8) return lo === 0 || lo === 7 ? posts.push([k, x, y]) : lo === 1 ? 0 : put(k, x, y, 3);
    if (hi === 7)
      return lo === 4 ? gl.push([k, x, y]) : lo === 0 && moat[loI] ? put(k, x, y, 2) : lo > 1 ? put(k, x, y, 3) : 0;
    if (hi === 6) return lo === 3 || lo === 5 ? put(k, x, y, 3) : 0;
    if (hi === 5) return put(k, x, y, lo < 2 && rw() < 0.24 ? 3 | 32 : 3);
    if (hi === 4) return lo < 2 ? gl.push([k, x, y]) : put(k, x, y, 3);
    if (hi === 3) {
      if (lo === 2) {
        const key = tid[hiI] + ':' + stOf(loI);
        (doors.get(key) || doors.set(key, []).get(key)).push([k, x, y]);
        return put(k, x, y, 3);
      }
      return put(k, x, y, lo === 0 && rw() < 0.4 ? 3 | 32 : 3);
    }
    if (hi === 2 && lo === 0) return put(k, x, y, 3);
  };
  // which stretch of wall a square of wall-walk belongs to: [side, piece along it], or the inner wall
  const pieces = [];
  G.ed.forEach((g, k) => {
    const c = cuts[k].slice().sort((a, b) => a[0] - b[0]);
    let a = 0,
      fa = 0;
    for (const [s0, s1, ty] of [...c, [g.l, g.l, 0]]) {
      if (s0 - a > 0.3)
        pieces.push({k, g, a, b: s0, fa, fb: s0 >= g.l ? 0 : ty === 6 ? 3 : ty === 8 ? 1 : 0, cells: []});
      a = s1;
      fa = ty === 6 ? 3 : ty === 8 ? 1 : 0;
    }
  });

  inner.forEach(([xa, xb]) => pieces.push({inn: 1, xa, xb, y: pl.cross.y, cells: []}));
  const st_ = new Int16Array(W * H).fill(-1),
    stOf = i => st_[i];
  each((i, lx, ly) => {
    if (role[i] !== 2) return;
    let bk = -1,
      bd = 9;
    pieces.forEach((p, n) => {
      let d;
      if (p.inn) d = ly === p.y && lx + 0.5 > p.xa && lx + 0.5 < p.xb ? 0 : 9;
      else {
        const X = lx + 0.5 - p.g.a[0],
          Y = ly + 0.5 - p.g.a[1],
          s = X * p.g.ux + Y * p.g.uy,
          o = -(X * p.g.nx + Y * p.g.ny) - p.g.w / 2;
        d = Math.abs(o) + Math.max(0, p.a - s, s - p.b) * 3;
        if (Math.abs(o) > p.g.w / 2 + 0.01 && !(s < p.a || s > p.b)) d += 2;
      }
      if (d < bd - 1e-6) {
        bd = d;
        bk = n;
      }
    });
    st_[i] = bk;
    pieces[bk].cells.push(i);
  });
  // a slanted corner wholly under its tower still has to be drawn between the walls that meet there: it borrows a square
  for (const p of pieces) {
    if (p.cells.length || p.inn) continue;
    const [mx, my] = eAt(p.g, (p.a + p.b) / 2, p.g.w / 2);
    let b = 4,
      j = -1;
    each((i, lx, ly) => {
      const d = Math.hypot(lx + 0.5 - mx, ly + 0.5 - my);
      if (role[i] === 2 && d < b) {
        b = d;
        j = i;
      }
    });
    if (j >= 0) p.cells.push(j);
  }
  for (let y = Math.max(0, cy - ext); y <= Math.min(H - 1, cy + ext); y++)
    for (let x = Math.max(0, cx - ext); x <= Math.min(W - 1, cx + ext); x++) {
      const i = y * W + x;
      if (y > 0) meet(i - W, i, 'h', x, y);
      if (x > 0) meet(i - 1, i, 'v', x, y);
    }
  // one door from each stretch of walk into each tower it meets, on each side of it: the one nearest the middle of the walk
  for (const [key, l] of doors) {
    const p = pieces[+key.split(':')[1]],
      mid = ([k, x, y]) => {
        const [X, Y] = loc(k === 'h' ? x + 0.5 : x, k === 'h' ? y : y + 0.5);
        if (p.inn) return Math.abs(Y - p.y - 0.5);
        return Math.abs(-((X - p.g.a[0]) * p.g.nx + (Y - p.g.a[1]) * p.g.ny) - p.g.w / 2);
      };
    l.sort((a, b) => mid(a) - mid(b));
    const got = [];
    for (const q of l)
      if (got.every(p => Math.hypot(p[1] - q[1], p[2] - q[2]) > 2.2)) {
        got.push(q);
        put(...q, 4 | 3 | (rw() < 0.5 ? 8 : 0));
      }
  }
  // the gate tower beyond the moat is climbed from behind, by a stair to a door in each side of it
  for (const [lx, ly] of pl.sd || []) {
    const i = C2(lx, ly),
      j = C2(lx, ly + 1);
    if (i < 0 || j < 0) continue;
    const x = Math.max(i % W, j % W),
      y = Math.max((i / W) | 0, (j / W) | 0);
    put(Math.abs(i - j) === 1 ? 'v' : 'h', x, y, 4 | 3);
  }
  posts.forEach(([k, x, y], n) => put(k, x, y, n ? 3 : 4 | 2));
  // gates: a pair of leaves at each end, hinged on the outer posts
  {
    const G2 = new Map();
    for (const q of gl) {
      const key = q[0] + (q[0] === 'h' ? q[2] : q[1]);
      (G2.get(key) || G2.set(key, []).get(key)).push(q);
    }
    for (const l of G2.values()) {
      l.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
      l.forEach((q, k) => put(...q, k % 2 ? 14 : 6));
    }
  }
  // ===== inside
  const rin = rng('yard'),
    yard = (lx, ly) => {
      const i = C2(lx, ly);
      return i >= 0 && role[i] === 1 && !busy[i];
    },
    rectOK = (x0, y0, w, h, m) => {
      for (let ly = y0 - m; ly < y0 + h + m; ly++)
        for (let lx = x0 - m; lx < x0 + w + m; lx++) if (!yard(lx, ly)) return false;
      return true;
    },
    take = (x0, y0, w, h) => {
      for (let ly = y0; ly < y0 + h; ly++)
        for (let lx = x0; lx < x0 + w; lx++) {
          const i = C2(lx, ly);
          if (i >= 0) busy[i] = 1;
        }
    },
    wrect = (x0, y0, w, h) => {
      const p = P2(x0 + 0.5, y0 + 0.5),
        q = P2(x0 + w - 0.5, y0 + h - 0.5);
      return [
        Math.floor(Math.min(p[0], q[0])),
        Math.floor(Math.min(p[1], q[1])),
        Math.floor(Math.max(p[0], q[0])),
        Math.floor(Math.max(p[1], q[1]))
      ];
    },
    prop = (r, o) => {
      o.sd = (r() * 1e6) | 0;
      o.g = 1;
      o.o = 1;
      PR.push(o);
      return o;
    },
    iy = pl.cross && pl.cross.ok ? pl.cross.y + 1 : -B + 1;
  // keep the ways in open: a square inside each gate, the postern and the breach
  for (const g of gates) if (!g.out) take(g.gx - 1, g.y + 1, 4, g.inn ? 2 : 3);
  if (pl.cross && pl.cross.ok) take(pl.cross.gx - 1, pl.cross.y - 4, 4, 2);
  for (const q of [post, breach])
    if (q)
      for (let k = 0; k < 2; k++) {
        const [x, y] = eAt(q.g, q.s, q.g.w + 0.5 + k);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const i = C2(Math.floor(x) + dx, Math.floor(y) + dy);
            if (i >= 0) busy[i] = 1;
          }
      }
  const firstG = gates.find(g => g.inn) || gates[0],
    gm = [firstG.gx + 1, firstG.y + 1];
  let kdoor = null;
  // the round room's door, opposite the side it is attacked from as often as not, with a step up to it from the yard
  const ringDoor = (T, want, n) => {
      const c = [];
      for (const i of T.cells) {
        const x = i % W,
          y = (i / W) | 0;
        D.forEach(([dx, dy]) => {
          const X = x + dx,
            Y = y + dy;
          if (!inB(X, Y)) return;
          const j = Y * W + X;
          if ((role[j] !== 1 && role[j] !== 9) || busy[j] || Math.abs(e[j] - e[i]) > 2) return;
          const [lx, ly] = loc(X + 0.5, Y + 0.5);
          c.push([
            Math.abs(
              Math.atan2(
                Math.sin(Math.atan2(ly - T.y, lx - T.x) - want),
                Math.cos(Math.atan2(ly - T.y, lx - T.x) - want)
              )
            ) + (Math.min(Math.abs(lx - T.x), Math.abs(ly - T.y)) > 1.6 ? 0.5 : 0),
            x,
            y,
            dx,
            dy,
            j
          ]);
        });
      }
      c.sort((a, b) => a[0] - b[0]);
      const q = c[0];
      if (!q || q[0] > 1.4) return null;
      const [, x, y, dx, dy, j] = q;
      put(dx ? 'v' : 'h', dx > 0 ? x + 1 : x, dy > 0 ? y + 1 : y, 4 | 3 | n);
      busy[j] = 1;
      if (e[y * W + x] - e[j] >= 1) {
        const s = {x: j % W, y: (j / W) | 0, d: sdir(-dx, -dy)};
        ST.push(s);
        GEN.st.push(s);
      }
      const l = loc((j % W) + 0.5, ((j / W) | 0) + 0.5);
      return [Math.floor(l[0]), Math.floor(l[1])];
    },
    // a cross wall inside a round room, with a door
    ringSplit = T => {
      const hz = rin() < 0.5,
        off = T.R > 4 ? (rin() < 0.5 ? -1 : 1) : 0,
        E = [];
      for (const i of T.cells) {
        const [X, Y] = loc((i % W) + 0.5, ((i / W) | 0) + 0.5);
        for (const [dx, dy] of [
          [1, 0],
          [0, 1]
        ]) {
          const j = i + (gs % 2 ? dy + dx * W : dx + dy * W);
          if (tid[j] !== tid[i] || role[j] !== 5) continue;
          const [X2, Y2] = loc((j % W) + 0.5, ((j / W) | 0) + 0.5),
            a = hz ? Y : X,
            b = hz ? Y2 : X2,
            c = (hz ? T.y : T.x) + off;
          if ((a - c) * (b - c) < 0) {
            const x = j % W,
              y = (j / W) | 0;
            E.push(j - i === 1 ? ['v', x, y] : ['h', x, y]);
          }
        }
      }
      if (E.length > 2) {
        const m = 1 + Math.floor(rin() * (E.length - 2));
        E.forEach((q, k) => (q[0] === 'h' ? genHW : genVW)(q[1], q[2], k === m ? 5 : 1));
      }
    };
  // rooms: a hearth in the largest, stores and furnishings in the others
  const fit_ = (cells, k, r) => {
    const mx = cells.reduce((s, c) => s + c[0], 0) / cells.length,
      my = cells.reduce((s, c) => s + c[1], 0) / cells.length,
      c0 = cells.reduce(
        (b, c) => (Math.hypot(c[0] - mx, c[1] - my) < Math.hypot(b[0] - mx, b[1] - my) ? c : b),
        cells[0]
      );
    if (k === 0 && cells.length >= 9) prop(r, {x: c0[0] + 0.5, y: c0[1] + 0.5, t: 'F', s: 0.8});
    else
      for (let n = 0; n < 1 + (cells.length > 9 ? 1 : 0); n++) {
        const c = cells[Math.floor(r() * cells.length)];
        prop(r, {
          x: c[0] + 0.5 + (r() - 0.5) * 0.3,
          y: c[1] + 0.5 + (r() - 0.5) * 0.3,
          t: r() < 0.5 ? 'X' : 'B',
          s: 0.8 + 0.15 * r(),
          a: r() * 6.283
        });
      }
  };
  if (pl.kt) {
    const T = pl.kt,
      want = mound ? -Math.PI / 2 : Math.atan2(gm[1] + 2 - T.y, gm[0] - T.x);
    kdoor = ringDoor(T, want, 8);
    if (T.cells.length >= 32) {
      if (!mound || rin() < 0.6) ringDoor(T, want + (rin() < 0.5 ? 1.5 : -1.5), 0);
      ringSplit(T);
    }
    const r = rng('keep');
    prop(r, (([x, y]) => ({x, y, t: 'F', s: 0.8}))(P2(T.x + (T.R > 4 ? -1.5 : 0.5), T.y - 1.5)));
    for (let n = 0; n < 3; n++) {
      const a = r() * 6.283,
        [x, y] = P2(T.x + Math.cos(a) * (T.R - 1), T.y + Math.sin(a) * (T.R - 1));
      prop(r, {x, y, t: r() < 0.5 ? 'X' : 'B', s: 0.8 + 0.15 * r(), a: r() * 6.283});
    }
  } else if (pl.keep === 'round') {
    let best = null;
    for (const n of [52, 37, 32, 21]) {
      const [f, R] = TWR[n];
      for (let y = iy + 4; y < B; y++)
        for (let x = -A; x < A; x++) {
          const X = x + f,
            Y = y + f;
          let ok = true;
          for (let ly = Math.floor(Y - R - 1.6); ly <= Y + R + 1.6 && ok; ly++)
            for (let lx = Math.floor(X - R - 1.6); lx <= X + R + 1.6; lx++)
              if (Math.hypot(lx + 0.5 - X, ly + 0.5 - Y) < R + 1.5 && !yard(lx, ly)) {
                ok = false;
                break;
              }
          if (!ok) continue;
          const sc = Math.hypot(X - gm[0], Y - gm[1]) + 2 * hash(x, y, sd + 645);
          if (!best || sc > best[0]) best = [sc, n, X, Y];
        }
      if (best) break;
    }
    if (best) {
      const T = (pl.kt = addR(best[1], best[2], best[3], {role: 5, keep: 1}));
      for (const i of T.cells) {
        e[i] = yd + 1;
        t[i] = STONE;
        S.f[i] = F_STONE;
        S.r[i] = 0;
      }
      for (const i of T.cells) {
        const x = i % W,
          y = (i / W) | 0;
        D.forEach(([dx, dy]) => {
          const j = (y + dy) * W + x + dx;
          if (role[j] !== 5) put(dx ? 'v' : 'h', dx > 0 ? x + 1 : x, dy > 0 ? y + 1 : y, rw() < 0.24 ? 35 : 3);
        });
      }
      const want = Math.atan2(gm[1] - T.y, gm[0] - T.x);
      kdoor = ringDoor(T, want, 8);
      if (T.cells.length >= 32) {
        ringDoor(T, want + Math.PI * (rin() < 0.5 ? 0.6 : -0.6), 0);
        ringSplit(T);
      }
      const r = rng('keep');
      prop(r, (([x, y]) => ({x, y, t: 'F', s: 0.8}))(P2(T.x - 1.5, T.y - 1.5)));
      const a = r() * 6.283,
        [x, y] = P2(T.x + Math.cos(a) * (T.R - 1), T.y + Math.sin(a) * (T.R - 1));
      prop(r, {x, y, t: 'X', s: 0.85, a: r() * 6.283});
    } else pl.keep = 'house';
  }
  if (!pl.kt) {
    let best = null;
    const w0 = cl(Math.round(A * 0.85), 5, 12),
      h0 = cl(Math.round(B * 0.8), 4, 9);
    for (let c = 0; c < 7 && !best; c++) {
      const w = Math.max(4, w0 - c),
        h = Math.max(4, h0 - c);
      for (let y = iy + 2; y < B; y++)
        for (let x = -A; x < A; x++) {
          if (!rectOK(x, y, w, h, 1)) continue;
          const mx = x + w / 2,
            my = y + h / 2,
            sc = Math.hypot(mx - gm[0], (my - gm[1]) * 1.2) + 3 * hash(x, y, sd + 646);
          if (!best || sc > best[0]) best = [sc, x, y, w, h];
        }
    }
    if (best) {
      const [, x, y, w, h] = best,
        [a, b, c, d] = wrect(x, y, w, h);
      for (let Y = b; Y <= d; Y++)
        for (let X = a; X <= c; X++) {
          const i = Y * W + X;
          if (S.l[i]) continue;
          e[i] = yd + 1;
          t[i] = STONE;
          S.f[i] = F_STONE;
          S.r[i] = 0;
        }
      take(x, y, w, h);
      // the door is on whichever side has the way from the gate
      const mx = x + w / 2 - gm[0],
        my = y + h / 2 - gm[1],
        side = Math.abs(mx) > Math.abs(my) * 1.2 ? (mx > 0 ? 3 : 1) : 0;
      const hs = house(a, b, c, d, {
        door: WS(side),
        mat: 3,
        imat: 1,
        rooms: tier >= 2 ? 3 : 2,
        cut: 0.7,
        win: 0.35,
        back: 0.75,
        sd: sd + 639,
        out: i => {
          e[i] = yd;
          t[i] = DIRT;
          S.f[i] = 0;
        }
      });
      if (hs.out && inB(hs.out[0], hs.out[1])) {
        const s = {x: hs.out[0], y: hs.out[1], d: [2, 3, 0, 1][hs.out[2]]};
        ST.push(s);
        GEN.st.push(s);
        busy[s.y * W + s.x] = 1;
        const l = loc(s.x + 0.5, s.y + 0.5);
        kdoor = [Math.floor(l[0]), Math.floor(l[1])];
      }
      const r = rng('keep');
      hs.rooms
        .slice()
        .sort((p, s) => s.length - p.length)
        .forEach((c_, k) => fit_(c_, k, r));
      pl.kh = [x, y, w, h];
    }
  }
  if (pl.foot) kdoor = pl.foot;
  // stairs up to every stretch of wall-walk that can be reached from the yard: near its ends, clear of the gate
  {
    const comp = new Int16Array(W * H).fill(-1),
      cs = [];
    each(i => {
      if ((role[i] !== 2 && role[i] !== 3) || comp[i] >= 0) return;
      const q = [i];
      comp[i] = cs.length;
      for (let k = 0; k < q.length; k++) {
        const x = q[k] % W,
          y = (q[k] / W) | 0;
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy;
          if (!inB(X, Y)) continue;
          const j = Y * W + X;
          if (comp[j] >= 0 || (role[j] !== 2 && role[j] !== 3)) continue;
          const w = dx ? S.vw[y * (W + 1) + Math.max(x, X)] : S.hw[Math.max(y, Y) * W + x];
          if (w && !(w & W_DOOR)) continue;
          comp[j] = cs.length;
          q.push(j);
        }
      }
      cs.push(q);
    });
    for (const q of cs) {
      const c = [];
      // where there is no clear place, one beside a way in will do, and failing that one straight up to a tower
      for (let ease = 0; ease < 3 && !c.length; ease++)
        for (const i of q) {
          if (role[i] !== (ease > 1 ? 3 : 2)) continue;
          const x = i % W,
            y = (i / W) | 0;
          D.forEach(([dx, dy]) => {
            const X = x + dx,
              Y = y + dy,
              X2 = X + dx,
              Y2 = Y + dy;
            if (!inB(X2, Y2)) return;
            const j = Y * W + X,
              j2 = Y2 * W + X2;
            if (
              role[j] !== 1 ||
              role[j2] !== 1 ||
              ((busy[j] || busy[j2]) &&
                (!ease ||
                  S.f[j] ||
                  S.f[j2] ||
                  ST.some(s => s.x === X && s.y === Y) ||
                  [post, breach].some(
                    p =>
                      p && (([a, b]) => Math.hypot(a - X - 0.5, b - Y - 0.5) < 1.1)(P2(...eAt(p.g, p.s, p.g.w + 0.5)))
                  )))
            )
              return;
            const d = sdir(-dx, -dy),
              n2 = D.filter(([a, b]) => role[(Y + b) * W + X + a] === role[i]),
              dg = n2.length > 1;
            c.push([x, y, X, Y, d, dg, n2]);
          });
        }
      if (!c.length) continue;
      const n = q.length > 16 ? 2 : 1,
        got = [];
      for (let k = 0; k < n; k++) {
        let b = null;
        for (const s of c) {
          const [lx, ly] = loc(s[2] + 0.5, s[3] + 0.5),
            g = Math.hypot(lx - gx - 1, ly + B),
            sp = got.length ? Math.min(...got.map(p => Math.hypot(p[2] - s[2], p[3] - s[3]))) : 0;
          if (got.length && sp < 8) continue;
          const sc = (got.length ? Math.min(sp, 16) : -Math.abs(g - 7)) + 2 * hash(s[2], s[3], sd + 647);
          if (!b || sc > b[0]) b = [sc, s];
        }
        if (!b) break;
        const s = b[1];
        got.push(s);
        const st = {x: s[2], y: s[3], d: s[4]};
        if (s[5]) {
          const a = s[6].reduce((v, p) => [v[0] + p[0], v[1] + p[1]], [0, 0]),
            w = Math.atan2(a[1], a[0]),
            h = Math.atan2(SDY[s[4]], SDX[s[4]]);
          st.ra = +Math.atan2(Math.sin(w - h), Math.cos(w - h)).toFixed(3);
        }
        ST.push(st);
        GEN.st.push(st);
        const dx = SDX[s[4]],
          dy = SDY[s[4]];
        for (let m = 0; m < 2; m++) {
          const j = (s[3] - dy * m) * W + s[2] - dx * m;
          if (j >= 0 && j < W * H) busy[j] = 1;
        }
      }
    }
  }
  // the way from the gate to the keep, paved and worn
  const lanes_ = [],
    lane = (to, from) => {
      const s = C2(from[0], from[1]),
        g = C2(to[0], to[1]);
      if (s < 0 || g < 0) return;
      const fr = new Map([[s, -1]]),
        q = [s];
      for (let k = 0; k < q.length && !fr.has(g); k++) {
        const i = q[k],
          x = i % W,
          y = (i / W) | 0;
        for (const [dx, dy] of D) {
          const j = (y + dy) * W + x + dx;
          if (
            !inB(x + dx, y + dy) ||
            fr.has(j) ||
            (role[j] !== 1 && role[j] !== 4) ||
            S.f[j] === F_WOOD ||
            (S.f[j] && role[j] === 1)
          )
            continue;
          if (j !== g && ST.some(a => a.y * W + a.x === j)) continue;
          fr.set(j, i);
          q.push(j);
        }
      }
      if (!fr.has(g)) return;
      for (let i = g; i >= 0; i = fr.get(i)) lanes_.push(i);
      for (let i = g; i >= 0; i = fr.get(i))
        for (const j of [i, i + 1])
          if (role[j] === 1 && !S.f[j] && !ST.some(a => a.y * W + a.x === j)) {
            t[j] = STONE;
            S.c[j] |= C_ROAD;
            busy[j] = Math.max(busy[j], 2);
            if (S.r[j] !== R_RUBBLE) S.r[j] = 0;
          }
    };
  if (kdoor) {
    if (firstG !== gates[0]) {
      lane([firstG.gx, firstG.y - 3], [gx, -B + 1]);
      lane(kdoor, [firstG.gx, firstG.y + 1]);
    } else lane(kdoor, [gx, -B + 1]);
  }
  // halls, barracks, stables and a smithy built against the inside of the wall where it runs straight
  {
    const r = rng('halls'),
      want = ['stable', 'barrack', 'hall', 'smithy', 'barrack'].slice(0, 1 + tier + (A * B > 140 ? 1 : 0)),
      used = [];
    for (const ty of want) {
      let best = null;
      const dp = ty === 'hall' ? 4 : 3;
      for (let ln = ty === 'hall' ? 9 : ty === 'smithy' ? 4 : 8; ln >= 4 && !best; ln--)
        for (const vt of [0, 1]) {
          const w = vt ? dp : ln,
            h = vt ? ln : dp;
          for (let y = -B; y < B; y++)
            for (let x = -A; x < A; x++) {
              let ok = true;
              for (let ly = y; ly < y + h && ok; ly++)
                for (let lx = x; lx < x + w; lx++)
                  if (!yard(lx, ly)) {
                    ok = false;
                    break;
                  }
              if (!ok) continue;
              // its back is against the wall (or the cross wall), its front and ends open onto the yard
              const line = s => {
                  const o = [];
                  if (s === 0 || s === 2) for (let k = 0; k < w; k++) o.push(ro(x + k, s ? y + h : y - 1));
                  else for (let k = 0; k < h; k++) o.push(ro(s === 1 ? x + w : x - 1, y + k));
                  return o;
                },
                bs = (vt ? [1, 3] : [0, 2]).filter(s => line(s).every(q => q === 2));
              if (!bs.length) continue;
              const b = bs[0],
                fr = (b + 2) % 4;
              if (!line(fr).every(q => q === 1)) continue;
              const sc =
                (ty === 'stable' || ty === 'smithy' ? -1 : 1) * Math.hypot(x + w / 2 - gx, y + h / 2 + B) * 0.4 +
                4 * hash(x * 3 + vt, y, sd + 648);
              if (!best || sc > best[0]) best = [sc, x, y, w, h, fr];
            }
        }
      if (!best) continue;
      const [, x, y, w, h, fr] = best,
        [a, b, c, d] = wrect(x, y, w, h);
      for (let Y = b; Y <= d; Y++)
        for (let X = a; X <= c; X++) {
          const i = Y * W + X;
          if (S.l[i]) continue;
          t[i] = DIRT;
          S.f[i] = F_WOOD;
          S.r[i] = 0;
          S.c[i] &= ~C_ROAD;
        }
      const hs = house(a, b, c, d, {
        door: WS(fr),
        mat: 2,
        rooms: ty === 'smithy' ? 0 : 1,
        win: 0.35,
        sd: sd + 640 + used.length
      });
      take(x, y, w, h);
      if (!hs.out) continue;
      used.push(ty);
      const [ox, oy] = hs.out;
      if (inB(ox, oy)) busy[oy * W + ox] = 1;
      const near = (t_, s, a_) => {
        for (let k = 0; k < 9; k++) {
          const ux = ox + 0.5 + (r() - 0.5) * 4.4,
            uy = oy + 0.5 + (r() - 0.5) * 4.4,
            i = (uy | 0) * W + (ux | 0);
          if (
            !inB(ux | 0, uy | 0) ||
            role[i] !== 1 ||
            busy[i] ||
            S.f[i] ||
            ST.some(q => q.x === (ux | 0) && q.y === (uy | 0)) ||
            PR.some(p => p.o && Math.hypot(p.x - ux, p.y - uy) < propR(p) + 0.55) ||
            (t_ === 'C' &&
              [-1, 0, 1].some(b =>
                [-1, 0, 1].some(a => {
                  const j = i + a + b * W;
                  return role[j] !== 1 || (S.f[j] && S.f[j] !== F_FLAGS) || ST.some(q => q.y * W + q.x === j);
                })
              ))
          )
            continue;
          prop(r, {x: ux, y: uy, t: t_, s, a: a_ ?? r() * 6.283});
          return;
        }
      };
      if (ty === 'stable') {
        near('Y', 0.85);
        near('Y', 0.7);
        near('C', 0.85, Math.floor(r() * 4) * 1.571);
      } else if (ty === 'smithy') {
        const q = hs.rooms[0];
        if (q) prop(r, {x: q[0][0] + 0.6, y: q[0][1] + 0.6, t: 'Fg', s: 1, a: 0});
        near('B', 0.85);
        near('Fo', 0.9);
      } else {
        near('B', 0.85);
        near('X', 0.9);
        const q = hs.rooms[0];
        if (q && q.length > 5)
          prop(r, {x: q[q.length >> 1][0] + 0.5, y: q[q.length >> 1][1] + 0.5, t: 'Ft', s: 0.9, a: vt_(fr)});
      }
    }
    pl.halls = used;
  }
  // a kitchen garden where there is room for one: beds inside a picket fence, with a gap to get in
  {
    const r = rng('garden');
    for (let n = 0; n < (tier > 1 && A * B > 150 ? 2 : 1); n++) {
      let best = null;
      for (let c = 0; c < 3 && !best; c++)
        for (const [w, h] of [
          [5 - c, 3],
          [3, 5 - c]
        ])
          for (let y = -B; y < B; y++)
            for (let x = -A; x < A; x++) {
              let ok = 1;
              for (let ly = y - 1; ly <= y + h && ok; ly++)
                for (let lx = x - 1; lx <= x + w; lx++) {
                  const i = C2(lx, ly);
                  if (
                    i < 0 ||
                    role[i] !== 1 ||
                    S.f[i] ||
                    (lx >= x && lx < x + w && ly >= y && ly < y + h && (busy[i] || S.c[i] & C_ROAD || S.r[i]))
                  ) {
                    ok = 0;
                    break;
                  }
                }
              if (!ok) continue;
              const sc = 4 * hash(x * 5 + w, y, sd + 653 + n) - 0.12 * Math.hypot(x, y);
              if (!best || sc > best[0]) best = [sc, x, y, w, h];
            }
      if (!best) break;
      const [, x, y, w, h] = best,
        crop = r() < 0.6,
        gp = Math.floor(r() * w);
      take(x, y, w, h);
      for (let ly = y; ly < y + h; ly++)
        for (let lx = x; lx < x + w; lx++)
          map(lx, ly, i => {
            t[i] = DIRT;
            S.r[i] = crop ? R_CROP : 0;
            if (!crop && hash(lx, ly, sd + 654) < 0.55)
              prop(r, {x: (i % W) + 0.3 + 0.4 * r(), y: ((i / W) | 0) + 0.3 + 0.4 * r(), t: 'b', s: 0.45 + 0.2 * r()});
          });
      const fe = (la, lb, k, x2, y2) => {
        const i = C2(...la),
          j = C2(...lb);
        if (i < 0 || j < 0) return;
        const X = Math.max(i % W, j % W),
          Y = Math.max((i / W) | 0, (j / W) | 0);
        put(Math.abs(i - j) === 1 ? 'v' : 'h', X, Y, 129);
      };
      for (let lx = x; lx < x + w; lx++) {
        fe([lx, y - 1], [lx, y]);
        if (lx - x !== gp) fe([lx, y + h - 1], [lx, y + h]);
      }
      for (let ly = y; ly < y + h; ly++) {
        fe([x - 1, ly], [x, ly]);
        fe([x + w - 1, ly], [x + w, ly]);
      }
    }
  }
  // the well stands where the yard is most open; what is piled about it goes along the walls, out of the way
  {
    const r = rng('stores');
    let best = null;
    each((i, lx, ly) => {
      if (role[i] !== 1 || busy[i] || (pl.cross && pl.cross.ok && ly < pl.cross.y && r() < 0.5)) return;
      let d = 0;
      while (
        d < 6 &&
        [
          [d + 1, 0],
          [-d - 1, 0],
          [0, d + 1],
          [0, -d - 1],
          [d, d],
          [-d, d],
          [d, -d],
          [-d, -d]
        ].every(([a, b]) => {
          const j = C2(lx + a, ly + b);
          return j >= 0 && role[j] === 1 && !S.f[j] && !(S.c[j] & C_ROAD);
        })
      )
        d++;
      const sc = d + hash(lx, ly, sd + 649);
      if (!best || sc > best[0]) best = [sc, i];
    });
    if (best && best[0] >= 1) {
      const i = best[1];
      prop(r, {x: (i % W) + 0.5, y: ((i / W) | 0) + 0.5, t: 'E', s: 1, a: 0});
      busy[i] = 1;
    }
    const c = [];
    each((i, lx, ly) => {
      if (role[i] !== 1 || busy[i]) return;
      let n = 0;
      for (let b = -1; b < 2; b++)
        for (let a = -1; a < 2; a++) {
          const j = C2(lx + a, ly + b);
          if (j < 0) continue;
          if (role[j] === 3 || role[j] === 5 || ST.some(q => q.y * W + q.x === j)) return;
          if ((!a || !b) && (role[j] === 2 || (S.f[j] === F_WOOD && role[j] === 1))) n = 1;
        }
      if (n) c.push(i);
    });
    for (let k = 0, n = 0; n < 2 + tier && k < 30 && c.length; k++) {
      const i = c[Math.floor(r() * c.length)],
        x = (i % W) + 0.5,
        y = ((i / W) | 0) + 0.5;
      if (busy[i] || PR.some(p => p.o && Math.hypot(p.x - x, p.y - y) < propR(p) + 0.5)) continue;
      n++;
      const ty = 'XBXBC'[Math.floor(r() * 5)];
      if (
        ty === 'C' &&
        D.some(([a, b]) => {
          const j = i + a + b * W;
          return role[j] !== 1 || busy[j];
        })
      )
        continue;
      const off = D.reduce(
        (v, [a, b]) => {
          const j = i + a + b * W;
          return role[j] === 2 || S.f[j] === F_WOOD ? [v[0] - a * 0.22, v[1] - b * 0.22] : v;
        },
        [0, 0]
      );
      prop(r, {
        x: x + off[0],
        y: y + off[1],
        t: ty,
        s: ty === 'C' ? 0.85 : 0.85 + 0.15 * r(),
        a: ty === 'C' ? Math.floor(r() * 4) * 1.571 : r() * 6.283
      });
      if (ty !== 'C' && r() < 0.6)
        prop(r, {
          x: x + off[0] * 2.6 + 0.3 * (r() - 0.5),
          y: y + off[1] * 2.6 + 0.3 * (r() - 0.5),
          t: r() < 0.5 ? 'X' : 'B',
          s: 0.75,
          a: r() * 6.283
        });
      busy[i] = 1;
    }
  }
  // loads set down beside the way from gate to keep, where it would otherwise run far across the open yard
  {
    const r = rng('loads');
    let run = 0;
    for (const i of lanes_) {
      const x = (i % W) + 0.5,
        y = ((i / W) | 0) + 0.5;
      let near = PR.some(p => p.o && p.t.length === 1 && Math.abs(p.x - x) < 1.6 && Math.abs(p.y - y) < 1.6);
      if (!near)
        for (const [a, b] of [[0, 0], ...D]) {
          const j = i + a + b * W,
            X = j % W,
            Y = (j / W) | 0;
          if (
            S.r[j] === R_CROP ||
            role[j] !== 1 ||
            S.hw[j] ||
            S.hw[j + W] ||
            S.vw[Y * (W + 1) + X] ||
            S.vw[Y * (W + 1) + X + 1]
          )
            near = true;
        }
      if (near) {
        run = 0;
        continue;
      }
      if (++run < 7) continue;
      for (let q = 0; q < 16; q++) {
        const a = r() * 6.283,
          d = 1.25 + r() * 0.8,
          X = x + Math.cos(a) * d,
          Y = y + Math.sin(a) * d,
          j = (Y | 0) * W + (X | 0);
        if (
          role[j] !== 1 ||
          S.f[j] ||
          S.c[j] & C_ROAD ||
          busy[j] === 1 ||
          S.r[j] ||
          ST.some(s => Math.abs(s.x + 0.5 - X) < 1.3 && Math.abs(s.y + 0.5 - Y) < 1.3) ||
          PR.some(p => p.o && Math.hypot(p.x - X, p.y - Y) < propR(p) + 0.75)
        )
          continue;
        const ty = 'CYXlX'[Math.floor(r() * 5)];
        if (ty === 'C' && [-1, 0, 1].some(v => [-1, 0, 1].some(u => role[j + u + v * W] !== 1 || S.f[j + u + v * W])))
          continue;
        if (ty === 'l') prop(r, {x: X - 0.8, y: Y, x1: X + 0.8, y1: Y, t: 'l', s: 0.75});
        else
          prop(r, {
            x: X,
            y: Y,
            t: ty,
            s: 0.85,
            a: ty === 'C' ? Math.floor(r() * 4) * 1.571 + 0.3 * (r() - 0.5) : r() * 6.283
          });
        if (ty === 'X')
          prop(r, {
            x: X + 0.65 * Math.cos(a + 1.6),
            y: Y + 0.65 * Math.sin(a + 1.6),
            t: r() < 0.5 ? 'B' : 'X',
            s: 0.75,
            a: r() * 6
          });
        run = 0;
        break;
      }
    }
  }
  // on the towers: stones to drop, arrows, a brazier
  {
    const r = rng('tower tops');
    for (const T of TW) {
      if (T.role !== 3 || r() < 0.35) continue;
      const a = r() * 6.283,
        d = Math.max(0.3, (T.R || 1.5) - 1.05);
      for (let k = 0; k < 1 + (r() < 0.45 && (T.R || 0) > 1.75 ? 1 : 0); k++) {
        const [x, y] = P2(T.x + Math.cos(a + k * 0.75) * d, T.y + Math.sin(a + k * 0.75) * d);
        if (!T.cells.includes((y | 0) * W + (x | 0))) continue;
        prop(r, {x, y, t: k ? 'B' : r() < 0.3 ? 'F' : r() < 0.5 ? 'X' : 'B', s: 0.68, a: r() * 6.283});
      }
    }
  }
  // ===== outlines, for drawing slanted and round walls smooth
  const out = i => {
      const x = i % W,
        y = (i / W) | 0;
      let b = -1;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx,
            Y = y + dy;
          if (!inB(X, Y)) continue;
          const j = Y * W + X;
          if ((role[j] === 0 || role[j] === 1 || role[j] === 9) && !S.f[j] && (b < 0 || e[j] < e[b])) b = j;
        }
      return b;
    },
    low = cs => {
      let b = -1;
      for (const i of cs) {
        const j = out(i);
        if (j >= 0 && (b < 0 || e[j] < e[b])) b = j;
      }
      return b;
    };
  for (const p of pieces) {
    if (!p.cells.length) continue;
    const o = low(p.cells);
    if (o < 0) continue;
    if (p.inn) {
      const x0 = p.xa === pl.cross.xa ? p.xa - 0.9 : p.xa,
        x1 = p.xb === pl.cross.xb ? p.xb + 0.9 : p.xb;
      woAdd(
        'w',
        [
          [x0, p.y],
          [x1, p.y],
          [x1, p.y + 1],
          [x0, p.y + 1]
        ].map(q => P2(...q)),
        [1, 0, 2, 0],
        p.cells,
        o
      );
      continue;
    }
    const {g} = p,
      q = g.diag ? 0.13 : 0,
      sa = p.a - (p.fa ? q : 0),
      sb = p.b + (p.fb ? q : 0),
      oA = p.a <= 0 ? g.a : eAt(g, sa),
      oB = p.b >= g.l ? g.b : eAt(g, sb),
      iB = p.b >= g.l ? g.c : eAt(g, sb, g.w),
      iA = p.a <= 0 ? g.d : eAt(g, sa, g.w);
    woAdd(
      'w',
      [oA, oB, iB, iA].map(q => P2(...q)),
      [1, p.fb, 2, p.fa],
      p.cells,
      o
    );
  }
  for (const T of TW) {
    const o = low(T.cells);
    if (o >= 0)
      woAdd(
        T.role === 5 ? 'r' : 't',
        T.P.map(q => P2(...q)),
        T.P.map(() => (T.role === 5 ? 4 : 1)),
        T.cells,
        o
      );
  }
  if (post) {
    const {g} = post,
      q = g.diag ? 0.13 : 0,
      s0 = post.s0 + q,
      s1 = post.s1 - q;
    woAdd(
      'p',
      [eAt(g, s0), eAt(g, s1), eAt(g, s1, g.w), eAt(g, s0, g.w)].map(q => P2(...q)),
      [1, 0, 0, 0],
      post.c,
      post.c[0]
    );
    const [x, y] = P2(...eAt(g, post.s, -1));
    post.x = x | 0;
    post.y = y | 0;
    const n = [P2(g.nx, g.ny)[0] - cx, P2(g.nx, g.ny)[1] - cy];
    post.nx = n[0];
    post.ny = n[1];
  }
  woSeal(set);
  const ctr = pl.main ? P2(...pl.main) : P2(0, mound ? -1 : 0);
  L.main = {x: ctr[0], y: ctr[1], r: L.rc * 0.4};
  const own = [],
    apron = [];
  for (const i of keepS) {
    const [X, Y] = loc((i % W) + 0.5, ((i / W) | 0) + 0.5);
    (role[i] || dist(X, Y) < m1 + 0.7 || moat[i] ? own : apron).push(i);
  }
  const dr = [C2(gx, -B - 3), C2(gx + 1, -B - 3), C2(gx, -B - 4)],
    door =
      dr[0] < 0 || dr[1] < 0 || dr[2] < 0
        ? null
        : {
            p: dr.slice(0, 2).map(i => [i % W, (i / W) | 0]),
            dx: (dr[2] % W) - (dr[0] % W),
            dy: ((dr[2] / W) | 0) - ((dr[0] / W) | 0)
          };
  return {
    gate,
    door,
    sea: !!op.sea,
    gx,
    post,
    breach,
    own,
    apron,
    plan: kind,
    pl,
    at: P2,
    sq: C2,
    loc,
    dist,
    base,
    drop,
    dropS,
    ledge: !!op.pf,
    wet,
    mw,
    m1,
    gs,
    mir,
    A,
    B,
    role,
    moat
  };
}
const vt_ = fr => (fr % 2 ? Math.PI / 2 : 0);
// a:the fields castle() is given: plan (a key of CPLAN, else by seed), gs (the side the gate is on), A, B (half sizes to aim
// for), base (the yard's height), sea (it stands in water), neck (a ditch where dry land reaches it), pf (nothing outside
// the walls is touched), dry (no water in the ditch), drop and dropS (the land falls away by drop where dropS(X,Y) says),
// gx (where along the wall the gate is), postW and brW (where the postern and the breach had better be: a score for a point on the map), noBarb, noBreach.
// what the country round it needs to know (23b-land): is the moat wet, where is the breach (outside, looking out), which
// squares are the castle's own
function castleFacts(C) {
  const L = LAY,
    b = C.breach;
  let br = null;
  if (b) {
    const [x, y] = C.at(...eAt(b.g, b.s)),
      [a, c] = C.at(b.g.nx, b.g.ny),
      [o, p] = C.at(0, 0);
    br = {x, y, nx: a - o, ny: c - p};
  }
  L.cs = {own: C.own, wet: C.wet && !C.drop && !C.sea, gate: C.gate, breach: br, solid: C.role, apron: C.apron};
}
// what its note may speak of
const cHas = C => ({wet: C.wet, breach: C.breach, post: C.post});
// the castle on open land: its road runs out to the edge of the map, and on a ridge a goat path climbs to the postern
SCF.castle = (RG, sd, am) => {
  const L = LAY;
  delete L.cgate;
  const C = castle(RG, sd, am);
  if (!C) return;
  layNote('castle', C.plan, cHas(C));
  L.cgate = C.gate;
  castleFacts(C);
  if (C.gate) {
    const {p, dx, dy} = C.gate,
      x = p[0][0] + dx,
      y = p[0][1] + dy;
    if (x >= 0 && y >= 0 && x < W && y < H) markRoute(route(y * W + x, rimGoal(RG), sd + 636), 32);
  }
  if (C.post) goatPath(RG, sd, C);
};
// From the postern to open ground: a worn trail; where the land drops away behind the wall, a ledge one square wide cut
// slantwise down the cliff first.
function goatPath(RG, sd, C) {
  const {post} = C;
  if (!post) return;
  const av = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (C.role[i] && C.role[i] !== 7) av[i] = 1;
  let from = post.y * W + post.x;
  if (C.drop || C.ledge) {
    // down each tier of the cliff in turn
    for (let k = 0, x = post.x, y = post.y, h = C.base; k < 3; k++) {
      const l = ledgeDown(x, y, post.nx, post.ny, h, i => C.role[i]);
      if (l < 0) {
        if (!k) return;
        break;
      }
      from = l;
      x = l % W;
      y = (l / W) | 0;
      h = S.e[l];
    }
  }
  markRoute(route(from, rimGoal(RG), sd + 652, av), 16);
}
// A way down a cliff from (px,py), which faces (nx,ny): along the lip and then slanting down the face, one square wide, 5 ft
// to a square, whichever way is shorter. Returns the square at its foot, or -1 when there is no room.
function ledgeDown(px, py, nx, ny, base, no) {
  const {e, t} = S;
  let best = null;
  for (const s of [-1, 1]) {
    const ux = -ny * s,
      uy = nx * s;
    let x = px + nx * 0.6,
      y = py + ny * 0.6,
      h = base;
    const cs = [];
    let done = 0,
      over = 0;
    for (let k = 0; k < 46; k++) {
      const X = Math.round(x),
        Y = Math.round(y);
      if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1 || !inReg(X, Y)) break;
      const i = Y * W + X;
      if (no(i) || S.l[i] || (t[i] >= WATER && !S.f[i])) break;
      if (cs[cs.length - 1] !== i) {
        const j = cs[cs.length - 1];
        if (j !== undefined && i % W !== j % W && ((i / W) | 0) !== ((j / W) | 0)) {
          const m = ((j / W) | 0) * W + (i % W);
          if (no(m) || S.l[m]) break;
          cs.push(m);
        }
        cs.push(i);
      }
      // out to the lip, then along it, sinking 5 ft a square once past it
      if (!over) {
        if (e[i] <= base - 2) over = cs.length;
        x += nx * 0.55 + ux * 0.2;
        y += ny * 0.55 + uy * 0.2;
      } else {
        h -= 2;
        x += ux + nx * 0.12;
        y += uy + ny * 0.12;
        if (e[i] >= h - 1 && e[i] <= h + 2 && cs.length > over + 1) {
          done = 1;
          break;
        }
      }
    }
    if (done && (!best || cs.length < best.cs.length)) best = {cs, over};
  }
  if (!best) return -1;
  let h = base;
  best.cs.forEach((i, k) => {
    if (k >= best.over - 1) h = Math.max(-8, Math.max(h - 2, k === best.cs.length - 1 ? e[i] : -8));
    if (S.f[i]) return;
    e[i] = h;
    t[i] = DIRT;
    S.r[i] = 0;
    S.c[i] |= C_TRAIL;
    (GEN.keep = GEN.keep || []).push(i);
  });
  return best.cs[best.cs.length - 1];
}
// A tower on its own, n squares in all (a size in TWR), its top h above the ground at its foot, with a stair and a door on
// the side facing (dx,dy).
function loneTower(cx, cy, n, h, dx, dy, two) {
  const {e, t} = S,
    [f, R] = TWR[n],
    sx = Math.floor(cx + 0.5 - f) + f,
    sy = Math.floor(cy + 0.5 - f) + f,
    c = [],
    set = new Map(),
    r = R + 1.2;
  let base = e[(cy | 0) * W + (cx | 0)];
  for (let y = Math.floor(sy - r); y < sy + r; y++)
    for (let x = Math.floor(sx - r); x < sx + r; x++) {
      if (Math.hypot(x + 0.5 - sx, y + 0.5 - sy) >= r) continue;
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || !inReg(x, y) || S.l[y * W + x] || S.f[y * W + x]) return null;
      if (Math.hypot(x + 0.5 - sx, y + 0.5 - sy) < R) c.push(y * W + x);
    }
  const C = new Set(c),
    K = (GEN.keep = GEN.keep || []);
  for (let y = Math.floor(sy - r); y < sy + r; y++)
    for (let x = Math.floor(sx - r); x < sx + r; x++) {
      const i = y * W + x;
      if (Math.hypot(x + 0.5 - sx, y + 0.5 - sy) >= r) continue;
      if (t[i] !== WATER || C.has(i)) {
        e[i] = base;
        if (t[i] >= WATER) t[i] = STONE;
        S.r[i] = 0;
      }
      K.push(i);
    }
  let b = null,
    b2 = null;
  for (const i of c) {
    e[i] = base + h;
    t[i] = STONE;
    S.f[i] = F_STONE;
    S.c[i] = 0;
    const x = i % W,
      y = (i / W) | 0;
    for (const [a, q] of D) {
      const j = i + a + q * W;
      if (C.has(j)) {
        (a ? genVW : genHW)(a > 0 ? x + 1 : x, q > 0 ? y + 1 : y, 0);
        continue;
      }
      const v = hash(i, j, 77) < 0.3 ? 35 : 3;
      (a ? genVW : genHW)(a > 0 ? x + 1 : x, q > 0 ? y + 1 : y, v);
      set.set((a ? 'v' : 'h') + (a ? y * (W + 1) + (a > 0 ? x + 1 : x) : (q > 0 ? y + 1 : y) * W + x), v);
      const s =
        a * dx +
        q * dy +
        0.3 * ((x + 0.5 - sx) * dx + (y + 0.5 - sy) * dy) -
        0.2 * Math.abs((x + 0.5 - sx) * dy - (y + 0.5 - sy) * dx);
      if (t[j] !== WATER && (!b || s > b[0])) b = [s, x, y, a, q, j];
      if (two && t[j] !== WATER && !S.f[j] && (!b2 || -s > b2[0])) b2 = [-s, x, y, a, q, j];
    }
  }
  if (b2 && b && Math.hypot(b2[1] - b[1], b2[2] - b[2]) < R) b2 = null;
  for (const d of [b, b2])
    if (d) {
      const [, x, y, a, q, j] = d,
        X = a > 0 ? x + 1 : x,
        Y = q > 0 ? y + 1 : y;
      (a ? genVW : genHW)(X, Y, 7);
      set.set((a ? 'v' : 'h') + (a ? Y * (W + 1) + X : Y * W + X), 7);
      const s = {x: j % W, y: (j / W) | 0, d: sdir(-a, -q)};
      ST.push(s);
      GEN.st.push(s);
      e[j] = base;
    }
  PR = PR.filter(p => !(p.g && Math.hypot(p.x - sx, p.y - sy) < r));
  woAdd(
    't',
    pRound(sx, sy, R),
    pRound(sx, sy, R).map(() => 1),
    c,
    b ? b[5] : c[0] - W
  );
  woSeal(set);
  return {x: sx, y: sy, R, c};
}
