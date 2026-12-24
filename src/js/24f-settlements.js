// ===== Settlements =====
// Villages and towns grow round a reason to be there, picked by seed (LAYOUTS). The reason lays down the water and the high
// ground, then the streets and the square, then the buildings it needs (a toll house, a mill, a coaching inn...). What is
// left between the streets fills with rows of houses that share a street line, close together in the middle and thinner
// outward, with alleys through to courts and yards behind, then gardens, then fields (23b-land).
//   crossing    a bridge on the main road, a slow ford downstream, the square at the bridgehead
//   crossroads  two main roads meet at a well or a market cross, a coaching inn with a stable court on the corner
//   market      the main street swells into a long market place round a raised hall
//   mill        a dam and a pond above the houses, a race through the middle of them
//   gate        the main street climbs to a castle gate
//   harbour     streets run down to a quay
//   mine        company houses under a hillside, a tramway from the tunnel to the tip
// Plans are drawn in a local frame: u along the main street, v across it, 0,0 at the middle, in squares; the frame is
// turned and flipped by seed. Local sides: 0 toward -v, 1 toward +u, 2 toward +v, 3 toward -u.
LAYOUTS.village = ['crossing', 'crossroads', 'mill', 'mine'];
LAYOUTS.town = ['market', 'crossing', 'crossroads', 'gate', 'harbour'];
LAYOUTS.hvillage = ['crossroads', 'mill', 'mine'];
LAYOUTS.htown = ['market', 'crossing', 'gate'];
const PLANS = {};
// The kinds that line a street, by how far out: 0 round the square, 1 along the streets, 2 at the edge.
const RQ = {
  rich: ['town', 'manor', 'town', 'house'],
  craft: ['shop', 'store', 'house', 'barn'],
  poor: ['cottage', 'house', 'cottage', 'cottage']
};
const RKIND = {
  town: [
    ['town', 'town', 'shop', 'shop', 'town'],
    ['town', 'house', 'town', 'shop', 'house'],
    ['house', 'cottage', 'house', 'barn']
  ],
  village: [
    ['house', 'shop', 'cottage'],
    ['cottage', 'house', 'cottage'],
    ['cottage', 'farm', 'barn', 'cottage']
  ]
};
// Tools for a settlement plan, in its local frame.
// The room there really is round the middle of the place: a part of a combined map or an outlined region is often smaller than
// the box round it, and its middle is not the box's. Returns the middle and half the width and height.
function stRoom(RG, L) {
  const go = (dx, dy) => {
      const d = [];
      for (let o = -7; o <= 7; o++) {
        let x = Math.floor(L.cx) + (dx ? 0 : o),
          y = Math.floor(L.cy) + (dy ? 0 : o),
          n = 0;
        while (x >= RG[0] && y >= RG[1] && x <= RG[2] && y <= RG[3] && inReg(x, y)) {
          n++;
          x += dx;
          y += dy;
        }
        d.push(n);
      }
      return d.sort((a, b) => a - b)[4];
    },
    l = go(-1, 0),
    r = go(1, 0),
    t = go(0, -1),
    b = go(0, 1),
    rx = (l + r) / 2,
    ry = (t + b) / 2;
  if ((rx >= L.rx * 0.93 && ry >= L.ry * 0.93) || rx < 6 || ry < 6) return L;
  return {
    cx: L.cx + (rx < L.rx * 0.93 ? (r - l) / 2 : 0),
    cy: L.cy + (ry < L.ry * 0.93 ? (b - t) / 2 : 0),
    rx: Math.min(L.rx, rx),
    ry: Math.min(L.ry, ry)
  };
}
function stKit(RG, sd, o) {
  const L = LAY,
    room = stRoom(RG, L),
    {e, t} = S,
    N = W * H,
    K = (GEN.keep = GEN.keep || []),
    town = !!o.town,
    R_ = k => rngOf(sd, 'set:' + k),
    r0 = R_('frame'),
    long = L.rx >= L.ry,
    rot = ((long ? 0 : 1) + (o.turn ? 1 : 0) + (r0() < 0.5 ? 2 : 0)) % 4,
    mir = r0() < 0.5,
    ax = [1, 0, -1, 0][rot],
    ay = [0, 1, 0, -1][rot],
    bx = mir ? ay : -ay,
    by = mir ? -ax : ax,
    rs = R_('shift'),
    sx = Math.round(cl(L.rx - 32, 0, 9) * (rs() * 2 - 1)),
    sy = o.sea ? 0 : Math.round(cl(L.ry - 25, 0, 7) * (rs() * 2 - 1)),
    cx = Math.round(room.cx) + sx,
    cy = Math.round(room.cy) + sy,
    U0 = Math.floor(rot % 2 ? L.ry : L.rx),
    V0 = Math.floor(rot % 2 ? L.rx : L.ry),
    U = U0 - Math.abs(rot % 2 ? sy : sx),
    V = V0 - Math.abs(rot % 2 ? sx : sy),
    P = (u, v) => [cx + u * ax + v * bx, cy + u * ay + v * by],
    loc = (x, y) => [(x - cx) * ax + (y - cy) * ay, (x - cx) * bx + (y - cy) * by],
    at = (u, v) => {
      const x = Math.floor(cx + (u + 0.5) * ax + (v + 0.5) * bx),
        y = Math.floor(cy + (u + 0.5) * ay + (v + 0.5) * by);
      return x >= RG[0] && y >= RG[1] && x <= RG[2] && y <= RG[3] && inReg(x, y) && !S.l[y * W + x] ? y * W + x : -1;
    },
    LD = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ],
    dir = s => {
      const [a, b] = LD[s];
      return [a * ax + b * bx, a * ay + b * by];
    },
    side = s => {
      const [x, y] = dir(s);
      return y < 0 ? 0 : x > 0 ? 1 : y > 0 ? 2 : 3;
    },
    // built: the number (from 1) of the building on a square; res: 1 kept free (streets, courts), 2 a yard or a garden
    built = new Int16Array(N),
    res = new Uint8Array(N),
    keep = i => {
      if (i >= 0) K.push(i);
    },
    each = (u0, v0, u1, v1, f) => {
      for (let v = Math.floor(v0); v < v1; v++)
        for (let u = Math.floor(u0); u < u1; u++) {
          const i = at(u, v);
          if (i >= 0) f(i, u, v);
        }
    },
    put = (r, ty, u, v, q) => {
      const [x, y] = P(u, v),
        i = (y | 0) * W + (x | 0);
      if (
        x < 1 ||
        y < 1 ||
        x >= W - 1 ||
        y >= H - 1 ||
        !inReg(x | 0, y | 0) ||
        (S.f[i] && !(q && q.on)) ||
        (ty === 't' && S.c[i] & C_PATH)
      )
        return null;
      const p = {x, y, t: ty, s: 1, a: 0, ...q, sd: (r() * 1e6) | 0, g: 1, o: 1};
      delete p.on;
      const R = propR(p);
      if (
        !(q && q.lap) &&
        PR.some(
          k =>
            !k.bid &&
            Math.abs(k.x - x) < 4 &&
            Math.abs(k.y - y) < 4 &&
            Math.hypot(k.x - x, k.y - y) < (R + propR(k)) * 0.8
        )
      )
        return null;
      delete p.lap;
      PR.push(p);
      return p;
    },
    ang = s => [-Math.PI / 2, 0, Math.PI / 2, Math.PI][side(s)],
    edge = (u, v, s, val) => {
      const i = at(u, v);
      if (i < 0) return;
      const [dx, dy] = dir(s);
      sEdge(i % W, (i / W) | 0, dx, dy, val);
    },
    // a wall or fence along side s of the squares u0..u1 x v0..v1, with gaps where gap(n) says (n counts along it)
    fence = (u0, v0, u1, v1, s, val, gap) => {
      const n = s % 2 ? v1 - v0 : u1 - u0;
      for (let k = 0; k < n; k++) {
        if (gap && gap(k, n)) continue;
        edge(s === 1 ? u1 - 1 : s === 3 ? u0 : u0 + k, s === 2 ? v1 - 1 : s === 0 ? v0 : v0 + k, s, val);
      }
    },
    Z = {
      RG,
      sd,
      L,
      town,
      rot,
      mir,
      U,
      V,
      U0,
      V0,
      P,
      loc,
      at,
      dir,
      side,
      built,
      res,
      keep,
      each,
      put,
      ang,
      edge,
      fence,
      R_,
      streets: [],
      bridges: [],
      sqM: new Set(),
      o
    };
  // heights: f(u,v,h) gives a square's height from what it was
  Z.ground = f => {
    for (let y = RG[1]; y <= RG[3]; y++)
      for (let x = RG[0]; x <= RG[2]; x++) {
        const i = y * W + x;
        if (S.l[i] || !inReg(x, y)) continue;
        const [u, v] = loc(x + 0.5, y + 0.5);
        e[i] = cl(Math.round(f(u, v, e[i])), -8, 24);
        if (t[i] === WATER) t[i] = GRASS;
      }
  };
  // A street along pts (local points), w squares wide: m 's' cobbles, 'd' dirt, 't' a path. Over water it becomes a bridge
  // (o.br 2 stone, 1 timber), or with o.ford a bed of gravel.
  Z.street = (pts, w, m, q) => {
    q = q || {};
    const o1 = w < 1.5 ? 0.2 : 0,
      mp = pts.map(([u, v]) => P(u + o1, v + o1)),
      cells = [],
      S0 = {pts, w, m, cells, ...q},
      bit = m === 't' ? 16 : 32;
    obTrack({k: 'road', pts: mp.length > 3 ? obSimplify(mp, 0.35) : mp, w, m, g: 1}, () => {
      const see = new Set(),
        wetC = [];
      for (let k = 0; k + 1 < mp.length; k++) {
        const [x0, y0] = mp[k],
          [x1, y1] = mp[k + 1],
          n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3)),
          R = w / 2 + 0.06;
        for (let j = 0; j <= n; j++) {
          const px = x0 + ((x1 - x0) * j) / n,
            py = y0 + ((y1 - y0) * j) / n;
          for (let y = Math.floor(py - R - 1); y <= py + R + 1; y++)
            for (let x = Math.floor(px - R - 1); x <= px + R + 1; x++) {
              if (x < RG[0] || y < RG[1] || x > RG[2] || y > RG[3] || Math.hypot(x + 0.5 - px, y + 0.5 - py) > R)
                continue;
              const i = y * W + x;
              if (see.has(i) || !inReg(x, y) || S.l[i]) continue;
              see.add(i);
              if (S.f[i] || t[i] >= ROCK) continue;
              if (t[i] === WATER) {
                wetC.push(i);
                continue;
              }
              S.c[i] = (S.c[i] | bit) & ~(bit === 32 ? C_TRAIL : 0);
              if (!(S.c[i] & C_ROAD) || bit === 32) t[i] = m === 's' ? STONE : DIRT;
              S.r[i] = 0;
              res[i] = 1;
              cells.push(i);
            }
        }
      }
      // over water: gravel to wade, or a deck level with the higher bank
      if (wetC.length) {
        if (q.ford) {
          let lo = 99;
          for (const i of wetC)
            for (const [dx, dy] of D) {
              const j = i + dx + dy * W;
              if (t[j] < WATER) lo = Math.min(lo, e[j]);
            }
          for (const i of wetC) {
            t[i] = DIRT;
            S.r[i] = R_ROCKS;
            e[i] = lo < 99 ? Math.max(e[i], lo - 1) : e[i] + 1;
            S.c[i] |= bit;
            res[i] = 1;
            cells.push(i);
            for (const [dx, dy] of D) {
              const j = i + dx + dy * W;
              if (t[j] === WATER && hash(j, 7, sd) < 0.35) {
                t[j] = DIRT;
                S.r[j] = R_ROCKS;
                e[j] = e[i];
              }
            }
          }
        } else {
          const br = q.br || (m === 's' ? 2 : 1),
            W2 = new Set(wetC);
          let deck = -9;
          for (const i of wetC)
            for (const [dx, dy] of D) {
              const j = i + dx + dy * W;
              if (!W2.has(j) && t[j] < WATER && S.c[j] & bit) deck = Math.max(deck, e[j]);
            }
          if (deck < -8) deck = e[wetC[0]] + 2;
          for (const i of wetC) {
            S.f[i] = br;
            t[i] = br;
            e[i] = deck;
            S.r[i] = 0;
            res[i] = 1;
            keep(i);
          }
          Z.bridges.push({c: wetC, br});
        }
      }
    });
    PR = PR.filter(p => p.bid || !see_(p, cells));
    Z.streets.push(S0);
    return S0;
  };
  const see_ = (p, c) => {
    if (c.S === undefined) c.S = new Set(c);
    return c.S.has((p.y | 0) * W + (p.x | 0));
  };
  // a way out to the edge of the map from (u,v), heading du,dv and wandering a little
  Z.trek = (u, v, du, dv, lab, amp) => {
    const k = hash(sd, lab.length, lab.charCodeAt(0) + lab.charCodeAt(lab.length - 1) * 7),
      pts = [[u, v]];
    amp = amp == null ? 0.55 : amp;
    let a = Math.atan2(dv, du),
      x = u,
      y = v;
    for (let j = 1; j < 70; j++) {
      const b = a + (vn(j * 0.16, k * 91, sd + 801) - 0.5) * 2 * amp * Math.min(1, j / 5);
      x += Math.cos(b) * 1.6;
      y += Math.sin(b) * 1.6;
      pts.push([x, y]);
      {
        const [X, Y] = P(x, y);
        if (X < RG[0] - 2 || Y < RG[1] - 2 || X > RG[2] + 3 || Y > RG[3] + 3) break;
      }
    }
    return pts;
  };
  // The main street's middle, bending away from v by up to amp once it has left the square (Z.sq); Z.mv(u) from then on.
  Z.bend = (v, amp, sl) => {
    const r = R_('slant'),
      k = [(r() - 0.5) * 2 * (sl || 0), (r() - 0.5) * 2 * (sl || 0)];
    Z.mv = u => {
      const [a, , b] = Z.sq,
        d = Math.max(a - u, u - b, 0);
      return (
        v +
        (d > 0
          ? (vn(u * 0.055, 7, sd + 806) - 0.5) * 2 * amp * 1.6 * sm(1, 13, d) + k[u < a ? 0 : 1] * Math.max(0, d - 1)
          : 0)
      );
    };
    return Z.mv;
  };
  // points along a lane at v from u0 to u1, wavering by amp
  Z.lane = (v, u0, u1, amp) => {
    const n = Math.max(1, Math.round(Math.abs(u1 - u0) / 3)),
      o = [];
    for (let k = 0; k <= n; k++) {
      const u = u0 + ((u1 - u0) * k) / n;
      o.push([u, v + (k && k < n ? (vn(u * 0.07, v * 0.3, sd + 807) - 0.5) * 2 * (amp ?? 1.6) : 0)]);
    }
    return o;
  };
  Z.line = (u0, u1) => {
    const n = Math.max(1, Math.round(Math.abs(u1 - u0) / 2)),
      o = [];
    for (let k = 0; k <= n; k++) {
      const u = u0 + ((u1 - u0) * k) / n;
      o.push([u, Z.mv(u)]);
    }
    return o;
  };
  // rails and parapets beside every bridge deck
  Z.rails = () => {
    for (const b of Z.bridges)
      for (const i of b.c)
        for (const [dx, dy] of D) {
          const x = (i % W) + dx,
            y = ((i / W) | 0) + dy,
            j = y * W + x;
          if (
            x >= 0 &&
            y >= 0 &&
            x < W &&
            y < H &&
            !S.f[j] &&
            (t[j] === WATER || (b.dry && e[i] - e[j] >= CLF)) &&
            !ST.some(s => s.x === x && s.y === y)
          )
            sEdge(i % W, (i / W) | 0, dx, dy, b.br === 2 ? M_STONE : M_WOOD);
        }
  };
  // A river along v: c(v) its middle, hw(v) half its width; the banks slope to it. bed: how far below the ground it runs.
  Z.river = (c, hw, q) => {
    q = q || {};
    const wm = new Set();
    for (let y = RG[1]; y <= RG[3]; y++)
      for (let x = RG[0]; x <= RG[2]; x++) {
        const i = y * W + x;
        if (S.l[i] || !inReg(x, y)) continue;
        const [u, v] = loc(x + 0.5, y + 0.5);
        if (q.v0 != null && (v < q.v0 || v > q.v1)) continue;
        const d = Math.abs(u - c(v)),
          h = hw(v) * (0.9 + 0.25 * vn(x * 0.3, y * 0.3, sd + 802));
        if (d < h) {
          const g = q.lv ? q.lv(v) : e[i];
          e[i] = Math.min(g - 2 - (d < h - 1.6 ? 1 : 0), wmax());
          t[i] = WATER;
          S.r[i] = 0;
          wm.add(i);
        } else if (d < h + 1.1 && vn(x * 0.23, y * 0.23, sd + 803) > 0.52 && !q.edge) {
          e[i] -= 1;
          if (vn(x * 0.5, y * 0.5, sd + 804) > 0.4) t[i] = DIRT;
        }
      }
    Z.wet = Z.wet || new Set();
    for (const i of wm) Z.wet.add(i);
    return wm;
  };
  // ---- buildings
  Z.free = (i, ok2) =>
    i >= 0 && !(res[i] === 1 || (!ok2 && res[i])) && !built[i] && !(S.c[i] & C_ROAD) && t[i] < WATER && !S.f[i];
  // is there room for a w by h building at (u,v), with its front on side s? tight: it may stand wall to wall at its ends
  Z.room = (u, v, w, h, s, tight, h0) => {
    let lo = 99,
      hi = -99;
    for (let b = v; b < v + h; b++)
      for (let a = u; a < u + w; a++) {
        const i = at(a, b);
        if (!Z.free(i)) return false;
        const x = i % W,
          y = (i / W) | 0;
        if (x <= RG[0] || y <= RG[1] || x >= RG[2] || y >= RG[3]) return false;
        lo = Math.min(lo, e[i]);
        hi = Math.max(hi, e[i]);
      }
    if (hi - lo > 2 || (h0 != null && Math.abs(h0 - lo) > 2)) return false;
    const hz = s % 2 === 0;
    for (let a = u - 1; a <= u + w; a++)
      for (let b = v - 1; b <= v + h; b++) {
        if (a >= u && a < u + w && b >= v && b < v + h) continue;
        const i = at(a, b);
        if (i < 0 || !built[i]) continue;
        if (built[i] >= 90) return false;
        const end = hz ? b >= v && b < v + h : a >= u && a < u + w;
        if (!end || !tight) return false;
      }
    return true;
  };
  Z.bld = (k, u, v, w, h, s, q) => {
    const [xa, ya] = P(u + 0.5, v + 0.5),
      [xb, yb] = P(u + w - 0.5, v + h - 0.5),
      x0 = Math.floor(Math.min(xa, xb)),
      x1 = Math.floor(Math.max(xa, xb)),
      y0 = Math.floor(Math.min(ya, yb)),
      y1 = Math.floor(Math.max(ya, yb)),
      r = Z.rb || (Z.rb = R_('build'));
    bAddG({k, x0, y0, x1, y1, door: side(s), cs: (side(s) + 2) % 4, sd: (r() * 1e6) | 0, ...q});
    const b = BL[BL.length - 1];
    b.lr = [u, v, w, h, s];
    const n = BL.length;
    each(u, v, u + w, v + h, i => (built[i] = n));
    return b;
  };
  // Fill a stretch of street front with buildings side by side. ax the axis it runs along ('u','v'), from a toward b; f0 the
  // front row's nominal place on the other axis (or a function of the place along), n the way it goes back (+1, -1).
  // z(c): 0 at the heart, 2 at the edge. want: kinds that must stand here first. gap(z): squares left between houses.
  Z.row = q => {
    const {ax, a, b, n} = q,
      g = b >= a ? 1 : -1,
      r = q.r || R_('row:' + Z.nr++),
      f0 = typeof q.f0 === 'function' ? q.f0 : () => q.f0,
      hz = ax === 'u',
      cell = (c, k) => (hz ? at(c, k) : at(k, c)),
      s = hz ? (n > 0 ? 0 : 2) : n > 0 ? 3 : 1,
      str = i => i >= 0 && (S.c[i] & C_ROAD || (res[i] === 1 && !built[i])),
      z = q.z || (() => 1),
      made = [],
      kinds = town ? RKIND.town : RKIND.village,
      want = q.want || [];
    // the front square of column c: the first free one behind the street
    const front = c => {
      const k0 = Math.round(f0(c));
      for (let k = -3; k < 5; k++) {
        const i = cell(c, k0 + k * n);
        if (!str(cell(c, k0 + (k - 1) * n)) || !Z.free(i)) continue;
        return k0 + k * n;
      }
      return null;
    };
    let c = a,
      left = q.max || 99;
    while ((b - c) * g >= (q.min || 4) && left > 0) {
      let run = 0,
        F = null;
      const fs = [];
      while (run < 17 && (b - c) * g > run) {
        const f = front(c + g * run);
        if (f === null || (F !== null && Math.abs(f - F) > 2)) break;
        F = F === null ? f : n > 0 ? Math.max(F, f) : Math.min(F, f);
        fs.push(F);
        run++;
      }
      if (run < (q.min || 4)) {
        c += g * Math.max(1, run);
        continue;
      }
      const zz = z(c + g * 2);
      let done = null;
      for (let tr = 0; tr < 4 && !done; tr++) {
        let wi =
            tr < 2
              ? want.findIndex(
                  k =>
                    BKD[k].w[0] <= run || (BKD[k].long && BKD[k].h[0] > 0 && Math.min(BKD[k].w[0], BKD[k].h[0]) <= run)
                )
              : -1,
          k =
            wi >= 0
              ? want[wi]
              : q.kinds
                ? q.kinds[Math.floor(r() * q.kinds.length)]
                : (l => l[Math.floor(r() * l.length)])(
                    (town && zz > 0.7 && Z.quart && RQ[Z.quart(hz ? c : f0(c), hz ? f0(c) : c)]) ||
                      kinds[cl(Math.floor(zz + r() * 0.8 - 0.4), 0, 2)]
                  );
        const Dk = BKD[k];
        let w = Dk.w[0] + Math.floor(r() * (Dk.w[1] - Dk.w[0] + 1)),
          h = Dk.h[0] + Math.floor(r() * (Dk.h[1] - Dk.h[0] + 1));
        if (q.w) w = q.w;
        if (Dk.long && w > h) [w, h] = [h, w];
        w = Math.min(w, run);
        if (run - w > 0 && run - w < 4 && (b - c) * g <= run + 1) w = run <= w + 2 ? run : Math.max(4, run - 5);
        if (w < 4) continue;
        if (wi < 0 && w < 5 && k !== 'cottage') k = 'cottage';
        const Fr = fs[w - 1];
        h = Math.min(h, q.dmax || 12);
        for (; h >= (q.dmin || 4) && !done; h--) {
          const c0 = g > 0 ? c : c - w + 1,
            u = hz ? c0 : n > 0 ? Fr : Fr - h + 1,
            v = hz ? (n > 0 ? Fr : Fr - h + 1) : c0,
            wu = hz ? w : h,
            hv = hz ? h : w,
            sq = cell(c + g * (w >> 1), Fr - n),
            h0 = sq >= 0 ? e[sq] : null;
          if (Z.room(u, v, wu, hv, s, !q.loose, h0)) {
            done = Z.bld(k, u, v, wu, hv, s, q.bo ? q.bo(k) : null);
            done.z = zz;
            if (wi >= 0) want.splice(wi, 1);
            c += g * w;
            made.push(done);
            left--;
          }
        }
      }
      if (!done) {
        c += g;
        continue;
      }
      c +=
        g *
        Math.max(
          0,
          Math.round(
            q.gap
              ? q.gap(zz, r)
              : town
                ? r() < 0.12 + 0.22 * zz
                  ? 1 + Math.floor(r() * (1 + zz))
                  : 0
                : 1 + r() * (2 + 2 * zz)
          )
        );
    }
    return made;
  };
  Z.nr = 0;
  // The best free plot w wide and h deep with its front on a street: score(u0,v0,u1,v1,fs) says how good a place is (null
  // for no). Returns [u0,v0,u1,v1,fs] or null.
  Z.site = (w, h, score, bx) => {
    const [A, B, C, D_] = (bx || [-U, -V, U, V]).map(Math.round),
      nu = C - A,
      nv = D_ - B,
      I = new Int32Array((nu + 1) * (nv + 1)),
      J = new Uint8Array(nu * nv);
    for (let v = 0; v < nv; v++) {
      let q = 0;
      for (let u = 0; u < nu; u++) {
        const i = at(A + u, B + v);
        J[v * nu + u] = i >= 0 && res[i] === 1 && (S.c[i] & C_PATH || Z.sqM.has(i)) ? 1 : 0;
        q += Z.free(i) ? 0 : 1;
        I[(v + 1) * (nu + 1) + u + 1] = I[v * (nu + 1) + u + 1] + q;
      }
    }
    const cnt = (a, b, c, d) => I[d * (nu + 1) + c] - I[b * (nu + 1) + c] - I[d * (nu + 1) + a] + I[b * (nu + 1) + a];
    let best = null;
    for (let fs = 0; fs < 4; fs++) {
      const pw = fs % 2 ? h : w,
        ph = fs % 2 ? w : h;
      for (let v = 1; v + ph < nv; v++)
        for (let u = 1; u + pw < nu; u++) {
          if (cnt(u, v, u + pw, v + ph)) continue;
          let on = 0;
          for (let k = 0; k < w; k++) {
            const a = fs === 1 ? u + pw : fs === 3 ? u - 1 : u + k,
              b = fs === 0 ? v - 1 : fs === 2 ? v + ph : v + k;
            on += J[b * nu + a];
          }
          if (on < w * 0.7) continue;
          let lo = 99,
            hi = -99;
          for (const [a, b] of [
            [u, v],
            [u + pw - 1, v],
            [u, v + ph - 1],
            [u + pw - 1, v + ph - 1],
            [u + (pw >> 1), v + (ph >> 1)]
          ]) {
            const h_ = e[at(A + a, B + b)];
            lo = Math.min(lo, h_);
            hi = Math.max(hi, h_);
          }
          if (hi - lo > 2) continue;
          const sc = score(A + u, B + v, A + u + pw, B + v + ph, fs);
          if (sc != null && (!best || sc < best[0])) best = [sc, A + u, B + v, A + u + pw, B + v + ph, fs];
        }
    }
    return best && best.slice(1);
  };
  // An alley or a path w wide, straight along ax at c from a to b; it is kept clear of buildings.
  Z.alley = (ax, c, a, b, w, m) => {
    const d = w / 2;
    for (let k = Math.min(a, b); k < Math.max(a, b); k++)
      for (let j = 0; j < w; j++) {
        const i = ax === 'v' ? at(c + j, k) : at(k, c + j);
        if (i >= 0 && !Z.free(i) && !(res[i] === 1 && S.c[i] & C_PATH)) return null;
      }
    const o = w < 1.5 ? 0.2 : 0,
      st = Z.street(
        ax === 'v'
          ? [
              [c + d - o, a + 0.5],
              [c + d - o, b - 0.5]
            ]
          : [
              [a + 0.5, c + d - o],
              [b - 0.5, c + d - o]
            ],
        w,
        m || 't'
      );
    if (town || w > 1) for (const i of st.cells) S.c[i] &= ~C_TRAIL;
    return st;
  };
  // a paved or beaten court, kept clear
  Z.court = (u0, v0, u1, v1, m) =>
    each(u0, v0, u1, v1, i => {
      if (built[i] || t[i] >= WATER || S.f[i]) return;
      res[i] = 1;
      keep(i);
      S.r[i] = 0;
      t[i] = m === 's' ? STONE : DIRT;
    });
  // The square: open paved ground (m 's') or a green ('g'); shape(u,v) may trim it.
  Z.square = (u0, v0, u1, v1, m, shape) => {
    Z.sq = [u0, v0, u1, v1];
    each(u0, v0, u1, v1, (i, u, v) => {
      if (t[i] >= WATER || S.f[i] || (shape && !shape(u + 0.5, v + 0.5))) return;
      res[i] = 1;
      Z.sqM.add(i);
      keep(i);
      S.r[i] = 0;
      if (m === 'g') {
        if (!(S.c[i] & C_ROAD)) t[i] = GRASS;
      } else {
        t[i] = m === 's' ? STONE : DIRT;
        if (m === 's') S.c[i] |= C_ROAD;
      }
    });
    const [x, y] = P((u0 + u1) / 2, (v0 + v1) / 2);
    L.main = {x, y, r: Math.max(3, Math.min(u1 - u0, v1 - v0) / 2)};
  };
  // Ground raised rise above what is round it, faced with stone, with a flight of steps up at each of st: [side, place along
  // it, width].
  Z.raise = (u0, v0, u1, v1, rise, st, q) => {
    q = q || {};
    let h = -99;
    each(u0, v0, u1, v1, i => (h = Math.max(h, e[i])));
    h += rise;
    each(u0, v0, u1, v1, (i, u, v) => {
      e[i] = h;
      S.r[i] = 0;
      keep(i);
      if (q.t != null) t[i] = q.t;
      if (q.f) S.f[i] = q.f;
      if (u < u0 + 1 || v < v0 + 1 || u >= u1 - 1 || v >= v1 - 1) S.c[i] |= C_REVET;
    });
    for (const [s, c, w] of st) {
      const c_ = [];
      for (let k = -Math.ceil(rise / 3) - 1; k < 2; k++)
        for (let a = 0; a < w; a++) {
          const u = s === 1 ? u1 - 1 - k : s === 3 ? u0 + k : u0 + c + a,
            v = s === 2 ? v1 - 1 - k : s === 0 ? v0 + k : v0 + c + a,
            i = at(u, v);
          if (i >= 0) {
            c_.push(i);
            if (k < 0) {
              res[i] = 1;
              keep(i);
            }
          }
        }
      bStairs(c_, 1);
    }
    return h;
  };
  // A plot seen from its street: a runs along the front, b back from it. fs the side its front is on.
  Z.plot = (u0, v0, u1, v1, fs) => {
    const w = fs % 2 ? v1 - v0 : u1 - u0,
      h = fs % 2 ? u1 - u0 : v1 - v0,
      q = (a, b) =>
        fs === 0 ? [u0 + a, v0 + b] : fs === 2 ? [u1 - a, v1 - b] : fs === 3 ? [u0 + b, v1 - a] : [u1 - b, v0 + a],
      T = {
        w,
        h,
        q,
        sd: s => (s + fs) % 4,
        box: (a0, b0, a1, b1) => {
          const [p, m] = q(a0, b0),
            [p2, m2] = q(a1, b1);
          return [Math.min(p, p2), Math.min(m, m2), Math.max(p, p2), Math.max(m, m2)];
        },
        bld: (k, a, b, w, h, s, o) => {
          const [x0, y0, x1, y1] = T.box(a, b, a + w, b + h);
          return Z.room(x0, y0, x1 - x0, y1 - y0, T.sd(s), true)
            ? Z.bld(k, x0, y0, x1 - x0, y1 - y0, T.sd(s), o)
            : null;
        },
        court: (a0, b0, a1, b1, m) => Z.court(...T.box(a0, b0, a1, b1), m),
        put: (r, ty, a, b, o) => {
          const [u, v] = q(a, b);
          return put(r, ty, u, v, o);
        },
        fence: (a0, b0, a1, b1, s, val, gap) => {
          const B = T.box(a0, b0, a1, b1),
            s2 = T.sd(s),
            rev =
              (fs === 2 && s % 2 === 0) ||
              (fs === 2 && s % 2 === 1) ||
              (fs === 3 && s % 2 === 0) ||
              (fs === 1 && s % 2 === 1);
          fence(...B, s2, val, gap && ((k, n) => gap(rev ? n - 1 - k : k, n)));
        }
      };
    return T;
  };
  return Z;
}
// A house shares its end walls with its neighbours: any wall between two buildings is whole and has no window in it. The
// same is put right after one of them is rebuilt or pulled down.
function bParty(b) {
  const M = q => {
    const w = q.x1 - q.x0 + 1;
    return (x, y) =>
      x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && (!q.mk || q.mk[(y - q.y0) * w + x - q.x0] === '1');
  };
  const A = BL.filter(
    q => q !== b && q.u && q.x0 <= b.x1 + 1 && q.x1 >= b.x0 - 1 && q.y0 <= b.y1 + 1 && q.y1 >= b.y0 - 1
  );
  if (!A.length) return;
  const me = b.u ? M(b) : () => false;
  for (const q of A) {
    const m = M(q),
      mat = +q.mat || (BKD[q.k] || BKD.house).mat;
    for (let y = Math.max(q.y0, b.y0 - 1); y <= Math.min(q.y1, b.y1 + 1); y++)
      for (let x = Math.max(q.x0, b.x0 - 1); x <= Math.min(q.x1, b.x1 + 1); x++) {
        if (!m(x, y)) continue;
        for (let s = 0; s < 4; s++) {
          const X = x + BDX[s],
            Y = y + BDY[s];
          if (m(X, Y)) continue;
          if (X < b.x0 || X > b.x1 || Y < b.y0 || Y > b.y1) continue;
          const E = eRef(x, y, s),
            v = eGet(E),
            in2 = me(X, Y);
          if ((!v && !q.ruin && q.k !== 'ruin') || (in2 && v & 36)) eSet(E, in2 ? v & 3 || mat : mat);
          if (!v && q.g && b.g && LAY)
            (E[0] === 'h' ? GEN.hw : GEN.vw).push(E[0] === 'h' ? E[2] * W + E[1] : E[2] * (W + 1) + E[1]);
        }
      }
  }
}
// ---- parts the plans share
// Blocks, yards and landmarks, added to the kit. s: the class of street on each local side (1 main, 2 side, 3 lane, 0 none).
function stParts(Z) {
  const {RG, at, each, put, res, built, keep, R_, fence, town, sd} = Z,
    {e, t} = S;
  let nb = 0;
  const near = (a, b) => Math.abs(a) < Math.abs(b);
  // how far out a place is: 0 round the square, 2 at the edge of the built-up part
  Z.zo = (u, v) => {
    const [a, b, c, d] = Z.sq,
      du = Math.max(a - u, 0, u - c),
      dv = Math.max(b - v, 0, v - d);
    return cl(Math.hypot(du, dv) / (town ? 11 : 9) - 0.35, 0, 2);
  };
  // A block between streets: rows of houses along its sides, an alley through it, and a court in the middle that the alley
  // opens into (so a court always has two ways out).
  Z.block = (u0, v0, u1, v1, q) => {
    const r = R_('block ' + nb++),
      w = u1 - u0,
      h = v1 - v0,
      s = q.s;
    if (w < 4 || h < 4) return [];
    const thr = s[0] && s[2] && h >= 13,
      dF = Math.min(q.d || 9, s[2] ? Math.max(4, Math.floor((h - (thr ? 4 : 0)) * 0.55)) : h),
      fm = (p, k) => (q.s[k] === 1 && Z.mv && Math.abs(p) < 9 ? c => p + Z.mv(c) - Z.mv0 : p),
      dB = s[2] ? Math.min(8, h - dF - (thr ? 3 : 0)) : 0,
      made = [];
    if (q.alley !== 0 && w >= 14 && h >= 8) {
      const n = w >= 30 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const au = u0 + Math.round(w * (n > 1 ? (k ? 0.62 : 0.26) + 0.12 * r() : 0.36 + 0.28 * r())),
          aw = r() < 0.35 ? 2 : 1;
        if (thr) {
          const cw = Math.round(5 + 4 * r()),
            ca = cl(au - Math.round(cw * r()), u0 + 4, u1 - 4 - cw);
          if (s[0] && s[2]) Z.alley('v', au, v0, v0 + dF + 1, aw);
          const a2 = cl(au + (r() < 0.5 ? 0 : Math.round((r() - 0.5) * 2 * cw)), ca, ca + cw - aw);
          Z.alley('v', a2, v1 - dB - 1, v1, aw);
          Z.court(ca, v0 + dF, ca + cw, v1 - dB, r() < 0.5 ? 's' : 'd');
          (Z.courts = Z.courts || []).push([ca, v0 + dF, ca + cw, v1 - dB]);
        } else Z.alley('v', au, v0, v1, aw);
      }
    }
    const z = v => c => Z.zo(c, v),
      run = (ax, p, q0, o) => {
        const [a, b] = near(p, q0) ? [p, q0] : [q0 - 1, p - 1];
        return Z.row({ax, a, b, ...o, want: q.want});
      },
      cls = k =>
        s[k] === 3
          ? {
              gap: (zz, r) => (r() < 0.35 + 0.2 * zz ? 1 + Math.floor(r() * 3) : 0),
              kinds: q.lane || ['cottage', 'cottage', 'barn', 'house', 'store']
            }
          : {};
    const go = [
      [s[0], () => run('u', u0, u1, {f0: fm(v0, 0), n: 1, dmax: dF, z: z(v0), ...cls(0)})],
      [s[2], () => run('u', u0, u1, {f0: fm(v1 - 1, 2), n: -1, dmax: dB || h, z: z(v1), ...cls(2)})],
      [
        s[3],
        () =>
          run('v', v0 + (s[0] ? dF : 0), v1 - (s[2] ? dB : 0), {
            f0: u0,
            n: 1,
            dmax: Math.min(9, w - 4),
            z: c => Z.zo(u0, c),
            ...cls(3)
          })
      ],
      [
        s[1],
        () =>
          run('v', v0 + (s[0] ? dF : 0), v1 - (s[2] ? dB : 0), {
            f0: u1 - 1,
            n: -1,
            dmax: Math.min(9, w - 4),
            z: c => Z.zo(u1, c),
            ...cls(1)
          })
      ]
    ].filter(k => k[0]);
    go.sort((a, b) => a[0] - b[0]);
    for (const [, f] of go) made.push(...f());
    return made;
  };
  // A yard or a garden behind every house that has the room, as wide as the house: crops, dug beds, an orchard, grass with
  // a haycock, or a working yard with a woodpile, each fenced, with a gap to get in.
  Z.yards = (dmax, p) => {
    for (const b of BL) {
      if (!b.g || !b.lr || b.ny) continue;
      const r = R_('yard ' + b.lr.join()),
        [u, v, w, h, s] = b.lr,
        bk = (s + 2) % 4,
        hz = bk % 2 === 0,
        z = b.z || 0,
        lim = Math.round(town ? (z < 0.8 ? 2 + 2 * r() : 4 + 4 * r() * z) : dmax * (0.6 + 0.5 * r())),
        eb = e[at(u + (w >> 1), v + (h >> 1))],
        cells = k => {
          const o = [];
          for (let a = 0; a < (hz ? w : h); a++)
            o.push(
              bk === 0
                ? at(u + a, v - 1 - k)
                : bk === 2
                  ? at(u + a, v + h + k)
                  : bk === 3
                    ? at(u - 1 - k, v + a)
                    : at(u + w + k, v + a)
            );
          return o;
        };
      let d = 0;
      while (d < lim && cells(d).every(i => Z.free(i, 0) && Math.abs(e[i] - eb) < CLF)) d++;
      if (d < 2 || r() > (p ?? 0.85)) continue;
      const B =
        bk === 0
          ? [u, v - d, u + w, v]
          : bk === 2
            ? [u, v + h, u + w, v + h + d]
            : bk === 3
              ? [u - d, v, u, v + h]
              : [u + w, v, u + w + d, v + h];
      const big = d * (hz ? w : h),
        ty =
          b.k === 'smithy' || b.k === 'store' || b.k === 'tavern' || b.k === 'barn'
            ? z > 1.1 && r() < 0.6
              ? 'grass'
              : 'work'
            : town && z < 1
              ? r() < 0.6
                ? 'work'
                : 'beds'
              : big >= 30 && r() < 0.35
                ? 'trees'
                : ['crop', 'beds', 'grass', 'trees', 'work'][Math.floor(r() * (z > 1.1 ? 4 : 5))],
        fv = [129, 130, 131][town ? (r() < 0.4 ? 2 : 0) : Math.floor(r() * 2)];
      each(...B, i => {
        res[i] = 2;
        keep(i);
        S.r[i] = 0;
        if (ty === 'crop') S.r[i] = R_CROP;
        else if (ty === 'beds' || ty === 'work') t[i] = DIRT;
      });
      const [a0, b0, a1, b1] = B,
        W_ = a1 - a0,
        H_ = b1 - b0;
      if (ty === 'beds')
        for (let y = 0; y < H_; y++)
          for (let x = 0; x < W_; x++)
            if ((hz ? y : x) % 2 === 0 && r() < 0.6)
              put(r, 'b', a0 + x + 0.5, b0 + y + 0.5, {s: 0.42 + 0.2 * r(), lap: 1});
      if (ty === 'trees') {
        for (let y = 1.1; y < H_; y += 2.2)
          for (let x = 1.1; x < W_; x += 2.2)
            if (r() < 0.85) put(r, 't', a0 + x + (r() - 0.5) * 0.4, b0 + y + (r() - 0.5) * 0.4, {s: 0.62 + 0.14 * r()});
      }
      if (ty === 'grass') {
        put(r, 'Y', a0 + W_ * (0.3 + 0.4 * r()), b0 + H_ * (0.3 + 0.4 * r()), {s: 0.75 + 0.2 * r()});
        if (r() < 0.6) put(r, 't', a0 + W_ * (0.2 + 0.6 * r()), b0 + H_ * (0.2 + 0.6 * r()), {s: 0.9 + 0.3 * r()});
      }
      if (ty === 'work') {
        const c = [
          [0.15, 0.2],
          [0.8, 0.25],
          [0.5, 0.75],
          [0.2, 0.8]
        ];
        for (const [x, y] of c) {
          if (r() < 0.35) continue;
          const q = r(),
            X = a0 + 0.6 + (W_ - 1.2) * x,
            Y = b0 + 0.6 + (H_ - 1.2) * y;
          if (q < 0.3 && W_ > 3) put(r, 'l', X - 0.8, Y, {s: 0.8, ...(([x1, y1]) => ({x1, y1}))(Z.P(X + 0.8, Y))});
          else put(r, q < 0.6 ? 'B' : q < 0.85 ? 'X' : 'Y', X, Y, {s: 0.7 + 0.2 * r(), a: r() * 6.283});
        }
      }
      // the fence: along both sides and the end, with a gateway in the end or in one side
      const sides = [0, 1, 2, 3].filter(k => k !== s),
        gs = r() < 0.6 ? bk : sides[Math.floor(r() * 3)],
        gp = 0.25 + 0.5 * r();
      for (const k of sides) {
        fence(...B, k, fv, (n, N) => k === gs && Math.abs(n - Math.floor(N * gp)) < 1);
      }
      b.yd = ty;
    }
  };
  // The ground between: trodden bare where people are, thinning outward.
  Z.earth = (bx, p) => {
    const m = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++)
      if ((res[i] === 1 && (S.c[i] & C_PATH || Z.sqM.has(i))) || (built[i] && built[i] < 90)) m[i] = 1;
    const d = distTo(m, 20);
    each(...bx, (i, u, v) => {
      if (S.l[i] || t[i] >= WATER || S.f[i] || res[i] || S.r[i] === R_CROP) return;
      const z = Z.zo(u, v);
      if (z < 1.6 && d[i] < 4) S.r[i] = 0;
      if (z < 1.3 || town) keep(i);
      if (vn(u * 0.33, v * 0.33, sd + 805) < ((p || 0.75) - 0.32 * z) * sm(town ? 7 : 4.5, town ? 2 : 1, d[i]))
        t[i] = DIRT;
    });
  };
  // ---- landmarks
  // A church in its yard: the nave, a low wall round it with a gate toward the street, graves in rows, a yew. With up it
  // stands on a raised terrace with steps on two sides: the highest ground in the place.
  Z.church = (u0, v0, u1, v1, fs, up) => {
    const r = R_('church'),
      T = Z.plot(u0, v0, u1, v1, fs);
    let ok = 1;
    each(u0, v0, u1, v1, i => {
      if (!Z.free(i, 1)) ok = 0;
    });
    if (!ok || T.w < 9 || T.h < 9) return null;
    const wide = T.w >= T.h,
      left = r() < 0.5,
      rs = up ? cl(hgt(4), 3, 9) : 0,
      cw = wide ? Math.min(T.w - 3, 11) : 6,
      cl_ = wide ? 6 : Math.min(T.h - 3, 10),
      a0 = wide ? (left ? 1 : T.w - 1 - cw) : left ? 1 : T.w - 1 - cw,
      b0 = wide ? T.h - 1 - cl_ : 1,
      // gates: [local side, first square along it, how many]
      ga = wide ? (left ? T.w - 5 : 2) : left ? T.w - 4 : 1,
      s2 = wide ? (left ? 3 : 1) : left ? 1 : 3,
      gates = [
        [0, ga, 3],
        [s2, wide ? 1 : T.h - 3, 2]
      ];
    if (up)
      Z.raise(
        u0,
        v0,
        u1,
        v1,
        rs,
        gates.map(([g, c, w]) => {
          const B =
              g % 2
                ? T.box(g === 1 ? T.w - 1 : 0, c, g === 1 ? T.w : 1, c + w)
                : T.box(c, g === 2 ? T.h - 1 : 0, c + w, g === 2 ? T.h : 1),
            s = T.sd(g);
          return [s, s % 2 ? B[1] - v0 : B[0] - u0, w];
        }),
        {t: 0}
      );
    const b = T.bld('chapel', a0, b0, cw, cl_, 0, {ruin: 0});
    if (b) b.ny = 1;
    each(u0, v0, u1, v1, i => {
      if (!built[i]) {
        res[i] = 1;
        keep(i);
        if (t[i] < WATER && !S.f[i]) t[i] = GRASS;
        S.r[i] = 0;
      }
    });
    for (const s of [0, 1, 2, 3])
      T.fence(0, 0, T.w, T.h, s, 131, k => gates.some(([g, c, w]) => g === s && k >= c && k < c + w) || r() < 0.05);
    const [x0, y0, x1, y1] = wide
      ? [1, 1.1, T.w - 1, b0 - 0.6]
      : left
        ? [a0 + cw + 1.2, 2.6, T.w - 1, T.h - 1]
        : [1, 2.6, a0 - 1, T.h - 1];
    for (let y = y0; y < y1; y += 1.7)
      for (let x = x0 + 0.4; x < x1; x += 1.45) {
        const g = gates[0];
        if ((y < 3.4 && x > g[1] - 0.6 && x < g[1] + g[2] + 0.6) || r() < 0.22) continue;
        T.put(r, 'G', x + (r() - 0.5) * 0.25, y + (r() - 0.5) * 0.25, {
          s: 0.8 + 0.25 * r(),
          a: Z.ang(T.sd(0)) + Math.PI / 2 + (r() - 0.5) * 0.25
        });
      }
    T.put(r, 't', wide ? (left ? T.w - 1.7 : 1.7) : left ? T.w - 1.6 : 1.6, T.h - 1.8, {s: 1.2 + 0.3 * r()});
    return {b, T, up: rs, box: [u0, v0, u1, v1]};
  };
  // A coaching inn: the house along the street, a gateway beside it into the stable court, stables and a barn round it and
  // a back gate. fs: the side its front is on.
  Z.inn = (u0, v0, u1, v1, fs, q) => {
    const r = R_('inn'),
      T = Z.plot(u0, v0, u1, v1, fs);
    q = q || {};
    let ok = 1;
    each(u0, v0, u1, v1, i => {
      if (!Z.free(i)) ok = 0;
    });
    if (!ok || T.w < 11 || T.h < 11) return null;
    const fl = q.flip ?? r() < 0.5,
      gw = 2,
      M = (a, w) => (fl ? T.w - a - w : a),
      iw = Math.min(T.w - gw, 13),
      ih = Math.min(8, T.h - 6),
      b = T.bld('tavern', M(0, iw), 0, iw, ih, 0, {fu: 1});
    if (!b) return null;
    b.ny = 1;
    const sh = 5,
      sw = Math.min(9, T.w - 4),
      b2 = T.bld('barn', M(0, sw), T.h - sh, sw, sh, 0);
    if (b2) b2.ny = 1;
    const wing =
      T.h - ih - sh >= 5 && T.w >= 14 ? T.bld('store', M(T.w - 5, 5), ih + 1, 5, T.h - ih - 2, fl ? 1 : 3) : null;
    if (wing) wing.ny = 1;
    T.court(0, 0, T.w, T.h, r() < 0.6 ? 's' : 'd');
    const s1 = fl ? 3 : 1,
      s3 = fl ? 1 : 3,
      bg = M(T.w - 3, 2);
    // the court wall, with the arch on the street and a gate at the back
    T.fence(0, 0, T.w, T.h, s1, 3, k => (wing && k > ih && k < T.h - 1) || (q.open === s1 && k > ih + 1 && k < ih + 4));
    T.fence(0, ih, T.w, T.h, s3, 3);
    T.fence(M(sw, T.w - sw), 0, M(sw, T.w - sw) + T.w - sw, T.h, 2, 3, k => {
      const a = M(sw, T.w - sw) + k;
      return a >= bg && a < bg + 2;
    });
    const cx = T.w / 2,
      cy = ih + (T.h - ih - sh) / 2;
    T.put(r, 'C', M(T.w - 5, 0) + (fl ? 0.8 : -0.8), cy + 0.3, {s: 0.95, a: r() * 6.283});
    for (const [ty, a, b_] of [
      ['Y', 1.2, ih + 1.2],
      ['B', iw - 1, ih + 0.8],
      ['X', iw - 2.1, ih + 0.7],
      ['B', 2.6, ih + 1]
    ])
      if (r() < 0.8) T.put(r, ty, M(a, 0), b_, {s: 0.8 + 0.15 * r(), a: r() * 6.283});
    T.put(r, 'E', M(cx - 1.5, 0), cy, {s: 0.9});
    T.put(r, 'N', M(iw + 0.35, 0), 0.5, {s: 0.8, on: 1});
    return {b, T};
  };
  // the church finds itself a plot on a street within reach of the square but not on it; the inn one on the main road
  Z.churchAt = (dd, up, bx) => {
    if (R_('sacred')() < (town ? 0.28 : 0.4) && Z.moot(dd, bx)) return null;
    const m = [(Z.sq[0] + Z.sq[2]) / 2, (Z.sq[1] + Z.sq[3]) / 2],
      j = R_('church at')() * 100;
    for (const [w, h] of [
      [14, 12],
      [12, 12],
      [12, 10],
      [10, 11],
      [9, 10]
    ]) {
      const p = Z.site(
        w,
        h,
        (a, b, c, d, fs) =>
          Math.abs(Math.hypot((a + c) / 2 - m[0], (b + d) / 2 - m[1]) - dd) +
          9 * hash(Math.floor((a + j) / 6), Math.floor((b + j) / 6), fs),
        bx
      );
      if (p) return Z.church(...p, up !== false);
    }
    return null;
  };
  // A moot hill: a grassy mound with steep sides and a stone or an old tree on top, climbed by a path at each end.
  Z.moot = (dd, bx) => {
    const r = R_('moot'),
      m = [(Z.sq[0] + Z.sq[2]) / 2, (Z.sq[1] + Z.sq[3]) / 2],
      h = cl(hgt(4), 3, 10),
      n = Math.ceil(h / 2),
      A = 4,
      B = 3,
      [u0, v0, u1, v1] = (bx || [-Z.U, -Z.V, Z.U, Z.V]).map(Math.round);
    let best = null;
    for (const ax of [0, 1]) {
      const X = ax ? B + 1 : A + n + 1,
        Y = ax ? A + n + 1 : B + 1;
      for (let v = v0 + Y + 1; v < v1 - Y; v++)
        for (let u = u0 + X + 1; u < u1 - X; u++) {
          let ok = 1,
            lo = 99,
            hi = -99;
          for (let b = -Y; b <= Y && ok; b += 1)
            for (let a = -X; a <= X; a++) {
              const i = at(u + a, v + b);
              if (!Z.free(i)) {
                ok = 0;
                break;
              }
              lo = Math.min(lo, e[i]);
              hi = Math.max(hi, e[i]);
            }
          if (!ok || hi - lo > 2) continue;
          const sc = Math.abs(Math.hypot(u - m[0], v - m[1]) - dd) + 8 * hash(u >> 2, v >> 2, sd + 834);
          if (!best || sc < best[0]) best = [sc, u, v, ax, lo];
        }
    }
    if (!best || best[0] > 14) return null;
    const [, u, v, ax, lo] = best,
      X = ax ? B + 1 : A + n + 1,
      Y = ax ? A + n + 1 : B + 1;
    each(u - X, v - Y, u + X + 1, v + Y + 1, (i, a, b) => {
      const p = ax ? b - v : a - u,
        q = ax ? a - u : b - v,
        d = Math.hypot(p / (A + 0.4), q / (B + 0.35)),
        top = lo + h;
      keep(i);
      if (d <= 1) {
        e[i] = top;
        t[i] = GRASS;
        S.r[i] = 0;
        res[i] = 2;
      } else if (d < 1.3 && !(Math.abs(q) <= 1 && Math.abs(p) >= A)) {
        res[i] = 1;
      } else if (Math.abs(q) <= 1 && Math.abs(p) >= A) {
        e[i] = Math.max(lo, Math.round(top - (Math.abs(p) - A) * 2));
        res[i] = 1;
        S.r[i] = 0;
        if (!q) S.c[i] |= C_TRAIL;
      }
    });
    // from the foot of each path to whatever way is nearest
    for (const sg of [-1, 1]) {
      const f = [u + (ax ? 0 : sg * (A + n)), v + (ax ? sg * (A + n) : 0)];
      let b = null;
      each(f[0] - 13, f[1] - 13, f[0] + 14, f[1] + 14, (i, a, c) => {
        if (!(S.c[i] & C_ROAD) || t[i] >= WATER) return;
        const d = Math.hypot(a - f[0], c - f[1]) + ((ax ? c - f[1] : a - f[0]) * sg < -1 ? 6 : 0);
        if (!b || d < b[0]) b = [d, a, c];
      });
      if (b) {
        let clear = 1;
        const L_ = Math.ceil(b[0] * 2);
        for (let k = 1; k < L_; k++) {
          const i = at(
            Math.floor(f[0] + ((b[1] - f[0]) * k) / L_ + 0.5),
            Math.floor(f[1] + ((b[2] - f[1]) * k) / L_ + 0.5)
          );
          if (i < 0 || built[i] || t[i] >= WATER || S.f[i] || e[i] > lo + 2) clear = 0;
        }
        if (clear)
          Z.street(
            [
              [f[0] + 0.5, f[1] + 0.5],
              [b[1] + 0.5, b[2] + 0.5]
            ],
            1,
            't'
          );
      }
    }
    r() < 0.55 ? put(r, 'Q', u + 0.5, v + 0.5, {s: 1.3, v: 0}) : put(r, 't', u + 0.5, v + 0.5, {s: 1.5});
    for (let k = 0; k < 3; k++) {
      const a = r() * 6.283;
      put(
        r,
        k ? 'r' : 'l',
        u + 0.5 + Math.cos(a) * (ax ? 2 : 3),
        v + 0.5 + Math.sin(a) * (ax ? 3 : 2),
        k
          ? {s: 0.8 + 0.4 * r()}
          : {
              s: 0.8,
              ...(([x1, y1]) => ({x1, y1}))(
                Z.P(u + 1.8 + Math.cos(a) * (ax ? 2 : 3), v + 0.5 + Math.sin(a) * (ax ? 3 : 2))
              )
            }
      );
    }
    return (Z.mt = {u, v});
  };
  Z.innAt = (m, bx, q) => {
    for (const [w, h] of [
      [15, 14],
      [13, 13],
      [12, 12],
      [11, 11]
    ]) {
      const p = Z.site(
        w,
        h,
        (a, b, c, d, fs) => {
          const f =
            fs === 0 ? [(a + c) / 2, b] : fs === 2 ? [(a + c) / 2, d] : fs === 3 ? [a, (b + d) / 2] : [c, (b + d) / 2];
          return Math.hypot(f[0] - m[0], f[1] - m[1]) + (q && q.fs != null && fs !== q.fs ? 6 : 0);
        },
        bx
      );
      if (p) {
        const o = Z.inn(...p, q);
        if (o) return o;
      }
    }
    return null;
  };
  // Stalls down a market, tents and trestles in rows with goods between, clear of the way through
  Z.stalls = (u0, v0, u1, v1, n) => {
    const r = R_('stalls'),
      hz = u1 - u0 >= v1 - v0;
    for (let k = 0; k < n; k++) {
      const c = (k + 0.5) / n,
        row = k % 2 ? 0.18 : 0.82,
        u = u0 + (u1 - u0) * (hz ? c + (r() - 0.5) * 0.05 : row),
        v = v0 + (v1 - v0) * (hz ? row : c + (r() - 0.5) * 0.05);
      if (
        ST.some(s => {
          const [a, b] = Z.loc(s.x + 0.5, s.y + 0.5);
          return Math.hypot(a - u, b - v) < 2;
        })
      )
        continue;
      const p = put(r, 'T', u, v, {s: 0.55, a: (hz ? 0 : Math.PI / 2) + (Z.rot % 2 ? Math.PI / 2 : 0)});
      if (!p) continue;
      for (let j = 0; j < 2; j++)
        put(r, r() < 0.55 ? 'X' : 'B', u + (r() - 0.5) * 2, v + (r() - 0.5) * 2, {
          s: 0.65 + 0.15 * r(),
          a: r() * 6.283
        });
    }
  };
  // A raised market hall: a stone floor on arches, open to the square, steps at both ends. Whoever is on it sees every way in.
  Z.hall = (u0, v0, u1, v1) => {
    const r = R_('hall'),
      hz = u1 - u0 >= v1 - v0,
      w = 2,
      m = Math.floor(((hz ? v1 - v0 : u1 - u0) - w) / 2),
      rs = cl(hgt(4), 3, 8);
    Z.raise(
      u0,
      v0,
      u1,
      v1,
      rs,
      hz
        ? [
            [3, m, w],
            [1, m, w]
          ]
        : [
            [0, m, w],
            [2, m, w]
          ],
      {f: 2, t: 2}
    );
    each(u0, v0, u1, v1, i => (res[i] = 1));
    for (const s of [0, 1, 2, 3]) fence(u0, v0, u1, v1, s, 131, (k, n) => (s % 2 === 1) === hz && k >= m && k < m + w);
    put(r, 'X', u0 + 1, v0 + 0.9, {s: 0.8, a: r(), on: 1});
    put(r, 'B', u1 - 1.1, v0 + 0.9, {s: 0.8, on: 1});
    put(r, 'X', u1 - 1.9, v1 - 0.9, {s: 0.75, a: r(), on: 1});
  };
  // a well as near (u,v) as there is open ground for it, off the middle of the ways through
  Z.well = (u, v) => {
    const r = R_('well'),
      o = [];
    for (let j = 0; j < 60; j++)
      o.push([u + ((j % 8) - 3.5) * 0.9 * (j > 7 ? 1 : 0.3), v + (((j / 8) | 0) - 3.5) * 0.9 * (j > 7 ? 1 : 0.3)]);
    o.sort((a, b) => Math.hypot(a[0] - u, a[1] - v) - Math.hypot(b[0] - u, b[1] - v));
    const h = Z.sq ? e[at((Z.sq[0] + Z.sq[2]) >> 1, (Z.sq[1] + Z.sq[3]) >> 1)] : null;
    for (const [a, b] of o) {
      const i = at(Math.floor(a), Math.floor(b));
      if (
        i < 0 ||
        t[i] >= WATER ||
        S.f[i] ||
        built[i] ||
        (h != null && Math.abs(e[i] - h) > 2) ||
        !(Z.sqM.has(i) || Z.free(i, 1)) ||
        [-1, 0, 1].some(y => [-1, 0, 1].some(x => built[i + x + y * W]))
      )
        continue;
      const p = put(r, 'E', a, b, {s: 1.05});
      if (p) return p;
    }
    return null;
  };
  // Long bare stretches of road get something that would stand beside one: a cart, a woodpile, goods at a door, a trough, a
  // clump of hedge or a stone further out.
  Z.wayside = () => {
    const r = R_('wayside'),
      M = covMask();
    for (const st of Z.streets) {
      if (st.w < 2 && !st.far) continue;
      let run = 0;
      for (let k = 0; k + 1 < st.pts.length; k++) {
        const [a, b] = st.pts[k],
          [c, d] = st.pts[k + 1],
          l = Math.hypot(c - a, d - b),
          n = Math.max(1, Math.round(l)),
          nx = -(d - b) / (l || 1),
          ny = (c - a) / (l || 1);
        for (let j = 0; j < n; j++) {
          const u = a + ((c - a) * (j + 0.5)) / n,
            v = b + ((d - b) * (j + 0.5)) / n,
            i = at(Math.floor(u), Math.floor(v));
          if (i < 0) {
            run = 0;
            continue;
          }
          if (M[i]) {
            run = 0;
            continue;
          }
          if (++run < 7) continue;
          for (let z = 0; z < 10; z++) {
            const sg = z % 2 ? 1 : -1,
              q = st.w / 2 + 0.45 + 0.12 * z,
              X = u + nx * sg * q,
              Y = v + ny * sg * q,
              j2 = at(Math.floor(X), Math.floor(Y));
            if (
              j2 < 0 ||
              built[j2] ||
              S.f[j2] ||
              t[j2] >= WATER ||
              S.hw[j2] ||
              S.hw[j2 + W] ||
              Math.abs(e[j2] - e[i]) >= CLF ||
              ST.some(s => Math.hypot(s.x + 0.5 - Z.P(X, Y)[0], s.y + 0.5 - Z.P(X, Y)[1]) < 1.6)
            )
              continue;
            const w = Z.zo(u, v),
              y = r();
            let p = null;
            if ((town && w < 1.7) || w < 0.8) {
              p =
                y < 0.35
                  ? put(r, 'C', X, Y, {s: 0.85, a: r() * 6.283})
                  : y < 0.7
                    ? put(r, 'X', X, Y, {s: 0.9, a: r() * 6})
                    : put(r, 'B', X, Y, {s: 0.95});
              if (p && p.t !== 'C')
                put(r, r() < 0.5 ? 'B' : 'X', X + 0.7 * (d - b ? 0 : 1), Y + 0.7 * (d - b ? 1 : 0), {
                  s: 0.75,
                  a: r() * 6
                });
            } else if (y < 0.22) p = put(r, 'C', X, Y, {s: 0.95, a: r() * 6.283});
            else if (y < 0.42) {
              const [x1, y1] = Z.P(X + ((c - a) / l) * 1.7, Y + ((d - b) / l) * 1.7);
              p = put(r, 'l', X, Y, {s: 0.9, x1, y1});
            } else if (y < 0.6) p = put(r, 'r', X, Y, {s: 1 + 0.4 * r()});
            else
              for (let h = -1; h < 2; h++)
                p =
                  put(r, 'b', X + ((c - a) / l) * h * 0.75, Y + ((d - b) / l) * h * 0.75, {
                    s: 0.95 + 0.3 * r(),
                    lap: 1
                  }) || p;
            if (p) {
              run = 0;
              const [px, py] = [p.x | 0, p.y | 0];
              for (let yy = -1; yy < 2; yy++) for (let xx = -1; xx < 2; xx++) M[(py + yy) * W + px + xx] = 1;
              break;
            }
          }
        }
      }
    }
  };
  // ---- the water's edge
  // Sea from v = f(u) on; a stone quay qd squares deep in front of it at level lv.
  Z.sea = (f, qd, lv, from, to) => {
    for (let y = RG[1]; y <= RG[3]; y++)
      for (let x = RG[0]; x <= RG[2]; x++) {
        const i = y * W + x;
        if (S.l[i] || !inReg(x, y)) continue;
        const [u, v] = Z.loc(x + 0.5, y + 0.5),
          d = v - f(u);
        if (d >= 0) {
          t[i] = WATER;
          S.f[i] = 0;
          S.c[i] = 0;
          S.r[i] = 0;
          e[i] = lv - 3 - (d > 5 ? 1 : 0) - (d > 11 ? 1 : 0);
          continue;
        }
        const q = u >= (from ?? -99) && u < (to ?? 99);
        if (!q) {
          if (d > -5) {
            e[i] = Math.min(e[i], Math.round(lv - 2.4 + Math.max(0, -d) * 0.5));
            t[i] = DIRT;
            S.r[i] = -d < 3 ? R_SAND : 0;
          }
          continue;
        }
        if (d >= -qd) {
          e[i] = lv;
          t[i] = STONE;
          S.r[i] = 0;
          res[i] = 1;
          keep(i);
          if (d >= -1) S.c[i] |= C_REVET;
        }
      }
  };
  // a timber pier w wide from (u,v) out to len, with boats tied along it and goods at its end
  Z.pier = (u, v, len, w, lv, o) => {
    const r = R_('pier ' + u),
      c = [];
    o = o || {};
    for (let k = 0; k < len; k++)
      for (let a = 0; a < w; a++) {
        const i = at(u + a, v + k);
        if (i >= 0 && t[i] === WATER) c.push(i);
      }
    if (o.tee)
      for (let a = -3; a < w + 3; a++)
        for (let k = 0; k < 2; k++) {
          const i = at(u + a, v + len + k);
          if (i >= 0 && t[i] === WATER) c.push(i);
        }
    for (const i of c) {
      t[i] = DIRT;
      S.f[i] = F_WOOD;
      e[i] = lv;
      S.r[i] = 0;
      res[i] = 1;
      keep(i);
    }
    for (const sg of [-1, 1])
      for (let k = 2.2; k < len - 1.4; k += 3.1) {
        if (r() < 0.3) continue;
        Z.boat(r, u + (sg < 0 ? -0.85 : w + 0.85), v + k, 1, 0.95 + 0.3 * r());
      }
    if (!o.tee) put(r, 'X', u + 0.55, v + len - 0.6, {s: 0.8, a: r(), on: 1});
    put(r, 'B', u + w - 0.55, v + len - 0.7, {s: 0.8, on: 1});
    return c;
  };
  // a boat afloat, along v (ax 1) or u (0)
  Z.boat = (r, u, v, ax, s) => {
    const [x, y] = Z.P(u, v),
      R = 1.15 * s;
    for (const [a, b] of [
      [0, 0],
      [-0.55, -0.95],
      [0.55, -0.95],
      [-0.55, 0.95],
      [0.55, 0.95]
    ]) {
      const i = at(Math.floor(u + (ax ? a : b) * s), Math.floor(v + (ax ? b : a) * s));
      if (i < 0 || t[i] !== WATER || S.f[i]) return null;
    }
    if (PR.some(p => p.t === 'A' && Math.hypot(p.x - x, p.y - y) < R + 0.9)) return null;
    const p = {
      x,
      y,
      t: 'A',
      s,
      a: Z.ang(ax ? 1 : 0) + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.14,
      sd: (r() * 1e6) | 0,
      g: 1,
      o: 1
    };
    PR.push(p);
    return p;
  };
  // cargo in huddles along the quay, clear of the water steps and the ways through
  // a beach with boats hauled up on it, bows to the sea, and nets and barrels between them
  Z.beach = (u0, u1, f) => {
    const r = R_('beach');
    for (let u = Math.min(u0, u1) + 2; u < Math.max(u0, u1) - 1; u += 2.2 + 2.6 * r()) {
      const v = f(u) - 1.5 - 1.2 * r(),
        i = at(Math.floor(u), Math.floor(v));
      if (i < 0 || t[i] >= WATER || S.f[i] || built[i] || S.c[i] & C_PATH) continue;
      if (r() < 0.62) {
        const [x, y] = Z.P(u, v);
        if (!PR.some(p => Math.hypot(p.x - x, p.y - y) < 1.9))
          PR.push({x, y, t: 'A', s: 0.9 + 0.2 * r(), a: Z.ang(2) + (r() - 0.5) * 0.7, sd: (r() * 1e6) | 0, g: 1, o: 1});
      } else
        for (let j = 0; j < 3; j++)
          put(r, r() < 0.5 ? 'B' : 'X', u + (r() - 0.5) * 1.8, v + (r() - 0.5) * 1.4, {s: 0.8, a: r() * 6});
    }
  };
  Z.cargo = (u0, u1, v0, v1, n) => {
    const r = R_('cargo ' + Math.round(u0));
    for (let k = 0; k < n; k++) {
      const u = u0 + ((u1 - u0) * (k + 0.25 + 0.5 * r())) / n,
        v = v0 + 0.6 + r() * (v1 - v0 - 1.2);
      if (r() < 0.22) {
        put(r, 'C', u, v, {s: 0.88, a: r() * 6.283, on: 1});
        continue;
      }
      for (let j = 0; j < 3 + Math.floor(r() * 4); j++)
        put(r, r() < 0.6 ? 'X' : 'B', u + (r() - 0.5) * 2.6, v + (r() - 0.5) * 1.7, {
          s: 0.75 + 0.2 * r(),
          a: r() * 6.283,
          on: 1
        });
    }
  };
  // a crane on the edge of a quay or a ledge, its arm out on side s
  Z.crane = (u, v, s, L2) => {
    const r = R_('crane'),
      p = put(r, 'Fj', u, v, {s: 1, a: Z.ang(s), L: L2 || 3.4, on: 1, lap: 1});
    return p;
  };
  // rails along pts (whole or half squares)
  Z.track = pts => {
    const r = R_('track');
    for (let k = 0; k + 1 < pts.length; k++) {
      const [a, b] = pts[k],
        [c, d] = pts[k + 1],
        l = Math.hypot(c - a, d - b),
        n = Math.max(1, Math.round(l / 2)),
        [x0, y0] = Z.P(a, b),
        [x1, y1] = Z.P(c, d);
      for (let j = 0; j < n; j++) {
        const q = (j + 0.5) / n;
        {
          const i = ((y0 + (y1 - y0) * q) | 0) * W + ((x0 + (x1 - x0) * q) | 0);
          res[i] = 1;
          keep(i);
        }
        PR.push({
          x: x0 + (x1 - x0) * q,
          y: y0 + (y1 - y0) * q,
          t: 'Fl',
          s: 1,
          a: Math.atan2(y1 - y0, x1 - x0),
          L: l / n + 0.06,
          sd: (r() * 1e6) | 0,
          g: 1,
          o: 1
        });
      }
    }
  };
  // a hedge from one place to another, with gaps
  Z.hedge = (pts, gap) => {
    const r = R_('hedge ' + pts[0].map(Math.round));
    for (let k = 0; k + 1 < pts.length; k++) {
      const [a, b] = pts[k],
        [c, d] = pts[k + 1],
        l = Math.hypot(c - a, d - b),
        g = l > 9 ? 0.3 + 0.4 * r() : 9;
      for (let q = 0.4; q < l; q += 0.72) {
        if (Math.abs(q / l - g) < 1.4 / l || (gap && r() < gap)) continue;
        const u = a + ((c - a) * q) / l + (r() - 0.5) * 0.2,
          v = b + ((d - b) * q) / l + (r() - 0.5) * 0.2,
          i = at(Math.floor(u), Math.floor(v));
        if (i < 0 || !Z.free(i, 0) || t[i] >= WATER) continue;
        put(r, 'b', u, v, {s: 0.95 + 0.35 * r(), lap: 1});
      }
    }
  };
  // squares of a bridge deck at height h
  Z.deck = (c, br, h) => {
    for (const i of c) {
      S.f[i] = br;
      t[i] = br;
      e[i] = h;
      S.r[i] = 0;
      res[i] = 1;
      S.c[i] = 0;
      keep(i);
    }
    Z.bridges.push({c, br, dry: 1});
  };
  // a stone-edged channel along pts, w wide: a mill race. lv(k,n): the water's level at step k
  Z.channel = (pts, w, lv) => {
    const c = [];
    let all = 0;
    for (let k = 0; k + 1 < pts.length; k++) all += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
    let run = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [a, b] = pts[k],
        [c2, d] = pts[k + 1],
        l = Math.hypot(c2 - a, d - b);
      for (let q = 0; q <= l; q += 0.3)
        for (let j = 0; j < w; j++)
          for (const [ou, ov] of [
            [Math.abs(d - b) > Math.abs(c2 - a) ? j : 0, Math.abs(d - b) > Math.abs(c2 - a) ? 0 : j]
          ]) {
            const i = at(Math.floor(a + ((c2 - a) * q) / l + ou), Math.floor(b + ((d - b) * q) / l + ov));
            if (i < 0 || t[i] === WATER || S.f[i] || built[i]) continue;
            t[i] = WATER;
            S.r[i] = 0;
            S.c[i] = 0;
            e[i] = lv((run + q) / all);
            c.push(i);
            keep(i);
          }
      run += l;
    }
    const C = new Set(c);
    for (const i of c)
      for (const [dx, dy] of D) {
        const j = i + dx + dy * W;
        if (!C.has(j) && t[j] < WATER) S.c[j] |= C_REVET;
      }
    return C;
  };
  // trees in a square, on a green, or along a street: each only where there is room and off the ways through
  Z.tree = (r, u, v, s) => {
    const [x, y] = Z.P(u, v),
      R = propR({t: 't', s});
    for (const b of BL)
      if (Math.hypot(Math.max(b.x0 - x, 0, x - b.x1 - 1), Math.max(b.y0 - y, 0, y - b.y1 - 1)) < R * 0.6 + 0.3)
        return null;
    return put(r, 't', u, v, {s});
  };
  return Z;
}
// ===== the town wall =====
// A wall round a town along the outline V (local points, clockwise, sides straight or at 45 degrees): a walk one square
// wide behind a parapet, round towers at the corners and along the sides, a gate between two towers wherever a street
// goes through, a small door where a path does, and on a flank one stretch in ruin. It stops at water and at whatever
// was built before it. Everything inside is left as it was. The pieces are drawn from the outline like a castle's (07b).
// Steps that climb more than 22 ft in one square are made longer: more rows are built out in front of them, or cut back into
// the higher ground when there is no room in front, so that each row climbs its share.
function longSteps() {
  const {e, t} = S,
    key = (x, y) => y * W + x,
    M = new Map(ST.filter(s => !s.k && !s.bid).map(s => [key(s.x, s.y), s])),
    any = new Set(ST.map(s => key(s.x, s.y))),
    done = new Set();
  for (const s of [...M.values()]) {
    const i = key(s.x, s.y);
    if (done.has(i)) continue;
    const dx = SDX[s.d],
      dy = SDY[s.d],
      rise = q => {
        const X = q.x + dx,
          Y = q.y + dy;
        return X < 0 || Y < 0 || X >= W || Y >= H || any.has(key(X, Y)) ? 0 : e[key(X, Y)] - e[key(q.x, q.y)];
      },
      R = rise(s);
    if (R <= 9) continue;
    const band = [s];
    for (const g of [1, -1])
      for (let k = 1; ; k++) {
        const q = M.get(key(s.x - dy * g * k, s.y + dx * g * k));
        if (!q || q.d !== s.d || Math.abs(rise(q) - R) > 1 || e[key(q.x, q.y)] !== e[i]) break;
        band.push(q);
      }
    for (const q of band) done.add(key(q.x, q.y));
    const n = Math.ceil(R / 8),
      e0 = e[i],
      ok = (x, y, h) => {
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
        const j = key(x, y);
        return t[j] < WATER && !S.f[j] && !any.has(j) && !bldAtXY(x, y) && Math.abs(e[j] - h) <= 1;
      },
      rows = (g, h, a, b) =>
        band.every(q => {
          for (let k = a; k <= b; k++) if (!ok(q.x + dx * g * k, q.y + dy * g * k, h)) return false;
          return true;
        }),
      out = rows(-1, e0, 1, n),
      into = !out && rows(1, e0 + R, 1, n);
    if (!out && !into) continue;
    const lay = new Set();
    for (const q of band) {
      const bx = q.x - (out ? dx * (n - 1) : 0),
        by = q.y - (out ? dy * (n - 1) : 0);
      for (let k = 0; k < n; k++) {
        const x = bx + dx * k,
          y = by + dy * k,
          j = key(x, y);
        e[j] = e0 + Math.round((R * k) / n);
        if (!any.has(j)) {
          const c = {x, y, d: s.d};
          ST.push(c);
          GEN.st.push(c);
          any.add(j);
          done.add(j);
        }
        S.r[j] = 0;
        lay.add(j);
      }
    }
    PR = PR.filter(p => !p.g || p.bid || !lay.has((p.y | 0) * W + (p.x | 0)));
  }
}
// Tidy the steps: where two flights meet in an inner corner the corner square is not a step of either, and the foot of a
// flight is level with the ground in front of it.
function tidySteps() {
  const {e, t} = S,
    key = (x, y) => y * W + x,
    M = new Map(ST.map(s => [key(s.x, s.y), s])),
    gone = new Set(),
    at = (s, g) => at0(s.x + SDX[s.d] * g, s.y + SDY[s.d] * g);
  for (const s of ST) {
    if (s.k || s.bid) continue;
    const f = M.get(at(s, -1));
    if (!f || f.k || (f.d - s.d) % 2 === 0 || gone.has(f)) continue;
    const mates = [1, -1].filter(g => {
      const q = M.get(at0(s.x - SDY[s.d] * g, s.y + SDX[s.d] * g));
      return q && q.d === s.d && !q.k && !gone.has(q);
    });
    if (mates.length) gone.add(s);
  }
  if (gone.size) {
    ST = ST.filter(s => !gone.has(s));
    GEN.st = GEN.st.filter(s => ![...gone].some(g => g.x === s.x && g.y === s.y && g.d === s.d));
    for (const g of gone) M.delete(key(g.x, g.y));
  }
  for (const s of ST) {
    if (s.k || s.bid) continue;
    const i = key(s.x, s.y),
      f = at(s, -1),
      u = at(s, 1);
    if (f < 0 || u < 0 || M.has(f) || S.f[f] || t[f] > STONE || S.f[i] === F_WOOD) continue;
    const d = e[f] - e[i];
    if (d && Math.abs(d) <= 2 && (M.has(u) || (e[u] - e[f] <= 9 && e[u] - e[f] >= 2))) e[i] = e[f];
  }
}
function stWall(Z, V, o) {
  o = o || {};
  const {at, P, R_, res, built, keep, loc} = Z,
    {e, t} = S,
    G = cRing(V),
    r = R_('wall'),
    N = W * H,
    role = new Int8Array(N),
    tid = new Int16Array(N).fill(-1),
    st = new Int16Array(N).fill(-1),
    pcs = [],
    TW = [],
    own = o.own || (() => false),
    xs = V.map(p => p[0]),
    ys = V.map(p => p[1]),
    B = [Math.min(...xs) - 3, Math.min(...ys) - 3, Math.max(...xs) + 3, Math.max(...ys) + 3];
  const ok = i => i >= 0 && t[i] < WATER && !S.f[i] && !built[i] && !own(i),
    each = f => {
      for (let v = B[1]; v < B[3]; v++)
        for (let u = B[0]; u < B[2]; u++) {
          const i = at(u, v);
          if (i >= 0) f(i, u, v);
        }
    };
  each((i, u, v) => {
    if (inPg(G.O, u + 0.5, v + 0.5)) role[i] = inPg(G.I, u + 0.5, v + 0.5) ? 1 : 2;
  });
  each(i => {
    if (role[i] === 2 && !ok(i)) role[i] = 0;
  });
  const addT = (Pt, q) => {
      const c = [],
        b = Pt.reduce(
          (q, p) => [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])],
          [99, 99, -99, -99]
        );
      for (let v = Math.floor(b[1]); v < b[3]; v++)
        for (let u = Math.floor(b[0]); u < b[2]; u++)
          if (inPg(Pt, u + 0.5, v + 0.5)) {
            const i = at(u, v);
            if (!ok(i) || role[i] === 3 || role[i] === 4 || (res[i] === 1 && !q.gate)) return null;
            c.push(i);
          }
      for (const i of c) {
        role[i] = 3;
        tid[i] = TW.length;
      }
      const T = {P: Pt, c, ...q};
      TW.push(T);
      return T;
    },
    addR = (n, u, v) => {
      const [f, R] = TWR[n],
        a = Math.floor(u + 0.5 - f) + f,
        b = Math.floor(v + 0.5 - f) + f;
      return addT(pRound(a, b, R), {u: a, v: b, R});
    };
  // gates: each run of street squares across a straight side
  const cuts = G.ed.map(() => []),
    gates = [];
  G.ed.forEach((g, k) => {
    if (g.diag) return;
    let a = null;
    for (let s = eCut(g, 0.3) + 0.5; s <= g.l + 1; s++) {
      const [u, v] = eAt(g, s, 0.5),
        i = s < g.l ? at(Math.floor(u), Math.floor(v)) : -1,
        on = i >= 0 && role[i] === 2 && res[i] === 1 && S.c[i] & C_PATH;
      if (on && a === null) a = s;
      if (!on && a !== null) {
        gates.push({g, k, a: a - 0.5, b: s - 0.5, n: Math.round(s - a)});
        a = null;
      }
    }
  });
  for (const q of gates) {
    if (q.n > 5) {
      const m = Math.round((q.a + q.b) / 2 - 1.5);
      q.a = m;
      q.b = m + 3;
      q.n = 3;
    }
    const {g, a, b} = q,
      sq = (s, inn) => {
        const [u, v] = eAt(g, s, inn);
        return at(Math.floor(u), Math.floor(v));
      };
    if (q.n < 2) {
      q.door = 1;
      const i = sq(a + 0.5, 0.5);
      role[i] = 8;
      cuts[q.k].push([a, b, 8]);
      continue;
    }
    const box = (s0, s1) => {
      const p = eAt(g, s0, -2),
        m = eAt(g, s1, 1);
      const [x0, x1] = [Math.min(p[0], m[0]), Math.max(p[0], m[0])],
        [y0, y1] = [Math.min(p[1], m[1]), Math.max(p[1], m[1])];
      return [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
      ];
    };
    for (const [s0, s1] of [
      [a - 2, a],
      [b, b + 2]
    ]) {
      const p = eAt(g, (s0 + s1) / 2, -0.5);
      addT(box(s0, s1), {u: p[0], v: p[1], R: 1.6, gate: 1});
    }
    for (let s = a + 0.5; s < b; s++)
      for (const n of [0.5, -0.5, -1.5]) {
        const i = sq(s, n);
        if (i < 0 || t[i] >= WATER || S.f[i]) continue;
        role[i] = 4;
        (q.c = q.c || []).push(i);
      }
    cuts[q.k].push([a, b, 0]);
  }
  const clear = (u, v, m) => TW.every(T => Math.hypot(T.u - u, T.v - v) > T.R + m);
  G.ed.forEach((g, k) => {
    const m = [g.a[0] + (g.d[0] - g.a[0]) * 0.4, g.a[1] + (g.d[1] - g.a[1]) * 0.4];
    if (clear(m[0], m[1], 2.4)) addR(9, ...m);
  });
  G.ed.forEach(g => {
    const n = Math.floor(g.l / 13);
    for (let j = 1; j <= n; j++) {
      const p = eAt(g, (g.l * j) / (n + 1) + (r() - 0.5) * 3, 0.4);
      if (clear(p[0], p[1], 3.4)) addR(9, ...p);
    }
  });
  // where the wall stops short, at water or something built, the stretch is cut
  G.ed.forEach((g, k) => {
    let a = null;
    const m = Math.floor(g.l / 0.25);
    for (let j = 0; j <= m + 1; j++) {
      const s = j * 0.25,
        [u, v] = eAt(g, s, g.w / 2),
        i = j <= m ? at(Math.floor(u), Math.floor(v)) : -2,
        bad = j <= m && (i < 0 || role[i] === 0);
      if (bad && a === null) a = s;
      if (!bad && a !== null) {
        if (s - a > 0.4) cuts[k].push([Math.max(0, a - 0.1), Math.min(g.l, s), 8]);
        a = null;
      }
    }
  });
  // a stretch come down, on a side away from the gates
  if (o.breach !== 0) {
    let best = null;
    G.ed.forEach((g, k) => {
      for (let s = 3; s < g.l - 3; s++) {
        const [u, v] = eAt(g, s, 0.5),
          i = at(Math.floor(u), Math.floor(v));
        if (i < 0 || role[i] !== 2 || !clear(u, v, 2.2) || cuts[k].some(c => s > c[0] - 3 && s < c[1] + 3)) continue;
        const x = eAt(g, s, 2.5),
          j = at(Math.floor(x[0]), Math.floor(x[1])),
          x2 = eAt(g, s, -2.5),
          j2 = at(Math.floor(x2[0]), Math.floor(x2[1]));
        if (j < 0 || j2 < 0 || built[j] || built[j2] || t[j] >= WATER || t[j2] >= WATER) continue;
        const d =
          Math.min(
            30,
            ...gates.map(q => {
              const p = eAt(q.g, q.a);
              return Math.hypot(p[0] - u, p[1] - v);
            })
          ) +
          6 * r();
        if (!best || d > best[0]) best = [d, g, k, s];
      }
    });
    if (best) {
      const [, g, k, s] = best,
        s0 = eCut(g, s - 1.5),
        s1 = eCut(g, s + 1.5);
      cuts[k].push([s0, s1, 6]);
      each((i, u, v) => {
        const X = u + 0.5 - g.a[0],
          Y = v + 0.5 - g.a[1],
          a = X * g.ux + Y * g.uy,
          n = X * g.nx + Y * g.ny;
        if (role[i] === 2 && n < 0.01 && n > -g.w && a > s0 && a < s1) {
          role[i] = 6;
          return;
        }
        if (
          role[i] < 2 &&
          n < 2.6 &&
          n > -g.w - 1.8 &&
          a > s0 - 0.9 &&
          a < s1 + 0.9 &&
          hash(u, v, Z.sd + 818) < 0.8 &&
          t[i] < WATER &&
          !built[i] &&
          !S.f[i]
        ) {
          S.r[i] = R_RUBBLE;
          keep(i);
        }
      });
      o.fell = 1;
    }
  }
  // the stretches between
  G.ed.forEach((g, k) => {
    const c = cuts[k].slice().sort((a, b) => a[0] - b[0]);
    let a = 0,
      fa = 0;
    for (const [s0, s1, ty] of [...c, [g.l, g.l, 0]]) {
      if (s0 - a > 0.3) pcs.push({g, a, b: s0, fa, fb: s0 >= g.l ? 0 : ty === 6 ? 3 : ty === 8 ? 1 : 0, c: []});
      a = Math.max(a, s1);
      fa = ty === 6 ? 3 : ty === 8 ? 1 : 0;
    }
  });
  if (!pcs.length) return null;
  each((i, u, v) => {
    if (role[i] !== 2) return;
    let bk = -1,
      bd = 9;
    pcs.forEach((p, n) => {
      const X = u + 0.5 - p.g.a[0],
        Y = v + 0.5 - p.g.a[1],
        s = X * p.g.ux + Y * p.g.uy,
        q = -(X * p.g.nx + Y * p.g.ny) - p.g.w / 2;
      let d = Math.abs(q) + Math.max(0, p.a - s, s - p.b) * 3;
      if (Math.abs(q) > p.g.w / 2 + 0.01) d += 2;
      if (d < bd - 1e-6) {
        bd = d;
        bk = n;
      }
    });
    st[i] = bk;
    pcs[bk].c.push(i);
  });
  for (const p of pcs) {
    p.lo = 99;
    p.h = -99;
    for (const i of p.c) p.h = Math.max(p.h, e[i]);
    p.h += CW_;
  }
  const near = T => {
    let h = -99;
    for (const i of T.c)
      for (const [dx, dy] of D) {
        const j = i + dx + dy * W;
        if (role[j] === 2) h = Math.max(h, pcs[st[j]].h);
      }
    return h;
  };
  for (const T of TW) {
    const h = near(T);
    T.h = (h > -99 ? h : Math.max(...T.c.map(i => e[i])) + CW_) + CT_;
  }

  for (const T of TW)
    for (const i of T.c) {
      e[i] = T.h;
      t[i] = STONE;
      S.f[i] = F_STONE;
      S.r[i] = 0;
      S.c[i] = 0;
      built[i] = 99;
      keep(i);
    }
  for (const p of pcs)
    for (const i of p.c) {
      e[i] = p.h;
      t[i] = STONE;
      S.f[i] = F_STONE;
      S.r[i] = 0;
      S.c[i] = 0;
      built[i] = 99;
      keep(i);
    }
  each(i => {
    if (role[i] === 6) {
      t[i] = DIRT;
      S.r[i] = R_RUBBLE;
      e[i] += 2;
      res[i] = 1;
      keep(i);
    } else if (role[i] === 4 || role[i] === 8) {
      t[i] = STONE;
      S.f[i] = F_STONE;
      S.r[i] = 0;
      res[i] = 1;
      keep(i);
    }
  });
  // a clear strip outside, and room to walk inside
  each((i, u, v) => {
    if (role[i] > 1 || !Z.free(i, 1)) return;
    let n = 9;
    for (let b = -2; b < 3; b++)
      for (let a = -2; a < 3; a++) {
        const j = at(u + a, v + b);
        if (j >= 0 && role[j] > 1) n = Math.min(n, Math.max(Math.abs(a), Math.abs(b)));
      }
    if (n < 3) keep(i);
    if (n < 2) res[i] = 1;
  });
  PR = PR.filter(p => !(p.g && !p.bid && role[(p.y | 0) * W + (p.x | 0)] > 1));
  const set = new Map(),
    pu = (k, x, y, v) => {
      (k === 'h' ? genHW : genVW)(x, y, v);
      set.set(k + (k === 'h' ? y * W + x : y * (W + 1) + x), v);
    },
    doors = new Map(),
    gl = [],
    meet = (i, j, k, x, y) => {
      const a = role[i],
        b = role[j];
      if (a === b && (tid[i] === tid[j] || a !== 3)) return;
      const lo = Math.min(a, b),
        hi = Math.max(a, b),
        hI = a === hi ? i : j,
        lI = a === hi ? j : i;
      if (hi < 2) return;
      if (a === 3 && b === 3) return pu(k, x, y, 3);
      if (hi === 8) return lo < 2 ? pu(k, x, y, lo ? 3 | 4 : 3 | 4) : pu(k, x, y, 3);
      if (hi === 6) return lo === 3 ? pu(k, x, y, 3) : 0;
      if (hi === 4) return lo < 2 ? gl.push([k, x, y]) : pu(k, x, y, 3);
      if (hi === 3) {
        if (lo === 2) {
          const q = tid[hI] + ':' + st[lI];
          (doors.get(q) || doors.set(q, []).get(q)).push([k, x, y]);
          return pu(k, x, y, 3);
        }
        return pu(k, x, y, lo === 0 && r() < 0.35 ? 35 : 3);
      }
      if (lo === 0) return pu(k, x, y, 3);
    };
  {
    const seen = new Set();
    each(i => {
      if (role[i] < 2) return;
      const x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy,
          j = Y * W + X;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const q = dx ? 'v' + Math.max(x, X) + ',' + y : 'h' + x + ',' + Math.max(y, Y);
        if (seen.has(q)) continue;
        seen.add(q);
        dx
          ? meet(Math.min(i, j), Math.max(i, j), 'v', Math.max(x, X), y)
          : meet(Math.min(i, j), Math.max(i, j), 'h', x, Math.max(y, Y));
      }
    });
  }
  for (const [q, l] of doors) {
    const [a, b] = q.split(':').map(Number);
    if (TW[a].h - pcs[b].h >= CLF) continue;
    const p = pcs[b],
      mid = ([k, x, y]) => {
        const [u, v] = loc(k === 'h' ? x + 0.5 : x, k === 'h' ? y : y + 0.5);
        return Math.abs(-((u - p.g.a[0]) * p.g.nx + (v - p.g.a[1]) * p.g.ny) - p.g.w / 2);
      };
    l.sort((a, b) => mid(a) - mid(b));
    const got = [];
    for (const m of l)
      if (got.every(z => Math.hypot(z[1] - m[1], z[2] - m[2]) > 2.2)) {
        got.push(m);
        pu(...m, 7 | (r() < 0.5 ? 8 : 0));
      }
  }
  {
    const G2 = new Map();
    for (const q of gl) {
      const k = q[0] + (q[0] === 'h' ? q[2] : q[1]);
      (G2.get(k) || G2.set(k, []).get(k)).push(q);
    }
    for (const l of G2.values()) {
      l.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
      let k = 0;
      l.forEach((q, n) => {
        if (n && Math.abs(q[1] - l[n - 1][1]) + Math.abs(q[2] - l[n - 1][2]) > 1) k = 0;
        pu(...q, k++ % 2 ? 14 : 6);
      });
    }
  }
  // stairs up from inside: one or two to every stretch that can be walked
  {
    const comp = new Int16Array(N).fill(-1),
      cs = [];
    each(i => {
      if ((role[i] !== 2 && role[i] !== 3) || comp[i] >= 0) return;
      const q = [i];
      comp[i] = cs.length;
      for (let k = 0; k < q.length; k++) {
        const x = q[k] % W,
          y = (q[k] / W) | 0;
        for (const [dx, dy] of D) {
          const j = q[k] + dx + dy * W;
          if (comp[j] >= 0 || (role[j] !== 2 && role[j] !== 3) || Math.abs(e[j] - e[q[k]]) >= CLF) continue;
          const w = dx ? S.vw[y * (W + 1) + Math.max(x, x + dx)] : S.hw[Math.max(y, y + dy) * W + x];
          if (w && !(w & W_DOOR)) continue;
          comp[j] = cs.length;
          q.push(j);
        }
      }
      cs.push(q);
    });
    for (const q of cs) {
      const c = [],
        hi = [];
      for (const ty of [2, 3]) {
        if (c.length) break;
        for (const i of q) {
          if (role[i] !== ty) continue;
          for (const [dx, dy] of D) {
            const j = i + dx + dy * W,
              j2 = j + dx + dy * W;
            if (
              role[j] !== 1 ||
              role[j2] !== 1 ||
              built[j] ||
              built[j2] ||
              t[j] >= WATER ||
              t[j2] >= WATER ||
              S.f[j] ||
              S.f[j2] ||
              Math.abs(e[j] - e[j2]) >= CLF ||
              ST.some(s => s.x === j % W && s.y === ((j / W) | 0))
            )
              continue;
            (e[i] - e[j] > 9 ? hi : c).push([j, sdir(-dx, -dy), D.filter(([a, b]) => role[j + a + b * W] === ty)]);
          }
        }
      }
      const got = [];
      for (let k = 0; k < (q.length > 26 ? 2 : 1) && c.length; k++) {
        let b = null;
        for (const m of c) {
          const x = m[0] % W,
            y = (m[0] / W) | 0,
            d = got.length ? Math.min(...got.map(j => Math.hypot((j % W) - x, ((j / W) | 0) - y))) : 0;
          if (got.length && d < 9) continue;
          const gd = Math.min(
              20,
              ...gates.map(z => {
                const p = P(...eAt(z.g, z.a));
                return Math.abs(Math.hypot(p[0] - x, p[1] - y) - 6);
              })
            ),
            sc = -gd + Math.min(d, 16) + 2 * hash(x, y, Z.sd + 819);
          if (!b || sc > b[0]) b = [sc, m];
        }
        if (!b) break;
        const [j, d, n] = b[1],
          s = {x: j % W, y: (j / W) | 0, d};
        got.push(j);
        e[j] = e[j - SDX[d] - SDY[d] * W];
        if (n.length > 1) {
          const a = n.reduce((v, p) => [v[0] + p[0], v[1] + p[1]], [0, 0]),
            w = Math.atan2(a[1], a[0]),
            h = Math.atan2(SDY[d], SDX[d]);
          s.ra = +Math.atan2(Math.sin(w - h), Math.cos(w - h)).toFixed(3);
        }
        ST.push(s);
        GEN.st.push(s);
        PR = PR.filter(p => p.bid || (p.y | 0) * W + (p.x | 0) !== j);
        res[j] = 1;
        keep(j);
      }
      if (!got.length) Z.lost = (Z.lost || 0) + q.length;
    }
  }
  const out = c => {
    let b = -1;
    for (const i of c) {
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx,
            Y = y + dy;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const j = Y * W + X;
          if (role[j] < 2 && !S.f[j] && (b < 0 || e[j] < e[b])) b = j;
        }
    }
    return b;
  };
  for (const p of pcs) {
    if (!p.c.length) continue;
    const oI = out(p.c);
    if (oI < 0) continue;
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
      [oA, oB, iB, iA].map(q => P(...q)),
      [1, p.fb, 2, p.fa],
      p.c,
      oI
    );
  }
  for (const T of TW) {
    const oI = out(T.c);
    if (oI >= 0)
      woAdd(
        't',
        T.P.map(q => P(...q)),
        T.P.map(() => 1),
        T.c,
        oI
      );
  }
  woSeal(set);
  return {gates, TW, pcs, fell: o.fell};
}
// ===== the plans =====
// Where a settlement stands. Flat: levelled where the buildings are, the lie of the land kept outside. On a hill (Z.hill)
// it rises in terraces: lips are the places along axis ax where the ground steps up, dir the way it climbs. Toward the ends of
// the streets the steps die away into a slope that carts can use.
function stSite(Z, Cu, Cv, ax, dir, lips, fl) {
  const b = Z.base,
    far = (u, v) => Math.max(Math.abs(u) / (Cu + 3), Math.abs(v) / (Cv + 3));
  if (!lips.length) {
    Z.ground((u, v, h) => b + (h - b) * sm(0.95, 1.5, far(u, v)));
    return (Z.lev = () => b);
  }
  const T = Math.min(cl(hgt(4), 3, 8), Math.floor((Z.walled ? 12 : 16) / lips.length)),
    Lp = lips.map(p => (Array.isArray(p) ? [p[0] * dir, p[1]] : [p * dir, T])).sort((p, q) => p[0] - q[0]),
    L = Lp.map(p => p[0]),
    sum = Lp.reduce((s, p) => s + p[1], 0),
    a0 = L[0] - 7,
    a1 = L[L.length - 1] + 7,
    C = ax === 'u' ? Cv : Cu,
    lv = c => Lp.reduce((s, p) => s + (c >= p[0] ? p[1] : 0), 0);
  Z.T = T;
  Z.ground((u, v, h) => {
    const c = (ax === 'u' ? u : v) * dir,
      o = Math.abs(ax === 'u' ? v : u),
      w = (vn((ax === 'u' ? v : u) * 0.09, c * 0.02, Z.sd + 808) - 0.5) * 7 * sm(fl || C * 0.45, fl ? C + 3 : C, o),
      m = sm(C + 7, C - 3, o),
      st = lv(c + w),
      rp = sum * cl((c - a0) / (a1 - a0), 0, 1);
    return b + rp * (1 - m) + st * m + (h > 6 ? 1 : 0) * sm(1, 1.6, far(u, v)) * (1 - m);
  });
  return (Z.lev = (u, v) => b + lv((ax === 'u' ? u : v) * dir));
}
PLANS.market = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    Cu = Math.min(U - 3, q(30)),
    Cv = Math.min(V - 3, q(23)),
    mu = q(-3 + 6 * r()),
    a = mu - q(11 + 2 * r()),
    b = mu + q(11 + 2 * r()),
    vN = -3,
    vS = 5 + (r() < 0.5 ? 1 : 0),
    h = Z.hill,
    lN = -q((h ? 18 : 15) + 2 * r()),
    lS = vS + q((h ? 14 : 12) + 2 * r());
  stSite(
    Z,
    Cu,
    Cv,
    'v',
    -1,
    h
      ? [
          [lS - q(6), vN - 9, lN - 1.5],
          [vN - 9, lN - 1.5],
          [lS - q(6), vN - 9],
          [lS - q(6), lN - 1.5]
        ][Math.floor(r() * 4)]
      : []
  );
  const s1 = a - 1,
    s2 = b + 1,
    s3 = cl(b + q(8 + 6 * r()), b + 6, Cu - 4),
    s4 = cl(a - q(8 + 6 * r()), -Cu + 4, a - 6),
    tap = r() < 0.5 ? 1 : -1;
  Z.square(a, vN, b, vS, 's', (u, v) => {
    const w = tap > 0 ? (u - a) / (b - a) : (b - u) / (b - a);
    return v > vN + 2.2 * (1 - w) - 0.4 && v < vS - 1.8 * (1 - w) + 0.4;
  });
  const M = Z.bend(0.5, h ? 1 : 2, h ? 0 : 0.2);
  Z.mv0 = 0.5;
  Z.street(Z.line(-Cu, Cu), 3, 's');
  Z.street(
    [
      [s1, M(s1)],
      [s1, lN - 1]
    ],
    2,
    's'
  );
  Z.street(
    [
      [s2, M(s2)],
      [s2, lS + 1]
    ],
    2,
    's'
  );
  Z.street(
    [
      [s3, M(s3)],
      [s3 + (h ? 0 : q(2)), lN - 1]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [s4, M(s4)],
      [s4 - (h ? 0 : q(2)), lS + 1]
    ],
    2,
    'd'
  );
  const la = s4 - q(5),
    lb = s3 + q(4);
  Z.street(Z.lane(lN, la, lb, h ? 0.6 : 1.6), 2, 'd');
  Z.street(Z.lane(lS, la, lb, h ? 0.6 : 1.6), 2, 'd');
  // on a hill the lanes swing round to the main road at the ends, where the ground is a slope: the way for carts
  if (h && !Z.walled) {
    Z.street(
      [
        [lb, lN],
        [Cu + 3, lN * 0.75],
        [Cu + 7, M(Cu)]
      ],
      2,
      'd'
    );
    Z.street(
      [
        [la, lS],
        [-Cu - 3, lS * 0.75],
        [-Cu - 7, M(-Cu)]
      ],
      2,
      'd'
    );
  }
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), 3, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), 3, 'd');
  Z.street(Z.trek(s1, lN - 1, 0, -1, 'north'), 2, 'd');
  Z.street(Z.trek(s2, lS + 1, 0, 1, 'south'), 2, 'd');
  Z.ring(-Math.min(U - 5, Cu + 2), Math.max(-V + 4, lN - 10), Math.min(U - 5, Cu + 2), Math.min(V - 4, lS + 10));
  Z.quart = (u, v) =>
    v < vN && Math.abs(u - mu) < q(14) ? 'rich' : u * tap > q(12) ? 'craft' : v > lS ? 'poor' : null;
  Z.hall(mu + q(tap * 3) - 3, -1, mu + q(tap * 3) + 3, 3);
  Z.ch = Z.churchAt(q(17), true, [-Cu, lN - 14, Cu, lS + 14]);
  const w1 = ['tavern', 'shop', 'manor', 'shop'],
    w2 = ['guard', 'shop', 'shop'];
  Z.block(s1 + 1, lN + 1, s3 - 1, vN, {s: [3, 2, 1, 2], want: w1, d: 8});
  Z.block(s4 + 1, vS, s2 - 1, lS - 1, {s: [1, 2, 3, 2], want: w2, d: 8});
  Z.block(-Cu, lN + 1, s1 - 1, -1, {s: [3, 2, 1, 0], want: ['smithy']});
  Z.block(s2 + 1, 2, Cu, lS - 1, {s: [1, 0, 3, 2], want: ['store']});
  Z.block(s3 + 1, lN + 1, Cu, -1, {s: [3, 0, 1, 2]});
  Z.block(-Cu, 2, s4 - 1, lS - 1, {s: [1, 2, 3, 0]});
  Z.block(la, lN - 10, lb, lN - 1, {s: [0, 0, 3, 0], alley: 0});
  Z.block(la, lS + 1, lb, lS + 11, {s: [3, 0, 0, 0], alley: 0});
  Z.well(tap > 0 ? a + 3.5 : b - 3.5, 1);
  Z.stalls(tap > 0 ? mu + q(tap * 3) + 5 : a + 2, vN + 0.8, tap > 0 ? b - 1 : mu + q(tap * 3) - 5, vS - 0.8, q(6));
  Z.box = [-Cu, lN - 9, Cu, lS + 10];
  return {hall: 1, church: !!Z.ch, moot: !!Z.mt};
};
PLANS.crossing = Z => {
  const {U, V, k, r, town} = Z,
    q = n => Math.round(n * k),
    h = Z.hill,
    Cu = Math.min(U - 3, q(town ? 30 : 27)),
    Cv = Math.min(V - 3, q(town ? 22 : 17)),
    two = !h && r() < 0.45,
    ur = two ? q(town ? -4 + 4 * r() : 1 + 4 * r()) : -q((h ? 12 : 6) + 5 * r()),
    dn = town ? [-4, -1, 0, 1, 3][Math.floor(r() * 5)] : [-2, 0, 2][Math.floor(r() * 3)],
    hw = town ? 2.6 + 0.5 * r() : 2.1 + 0.5 * r(),
    a1 = (r() - 0.5) * 2,
    c = v =>
      ur +
      0.5 +
      (vn(v * 0.045, 3, Z.sd + 811) - 0.5) * q(13) * sm(2, 14, Math.abs(v - 0.5)) +
      a1 * Math.max(0, Math.abs(v) - 8) * 0.12,
    mw = town ? 3 : 2,
    m = town ? 's' : 'd',
    v0 = town ? 0.5 : 0,
    sw = q(town ? 9 + 4 * r() : 7 + 3 * r()),
    sq = town
      ? [Math.round(ur + hw + 3), -5 + dn, Math.round(ur + hw + 3) + sw, 7 + dn]
      : [Math.round(ur + hw + 3), -4 + dn, Math.round(ur + hw + 3) + sw, 6 + dn],
    x0 = sq[2],
    f = r() < 0.5 ? -1 : 1,
    E0 = {1: q(town ? 14 : 12) + Math.max(0, dn), '-1': -q(town ? 14 : 12) + Math.min(0, dn)},
    fv = E0[f],
    lv = E0[-f];
  stSite(
    Z,
    Cu,
    Cv,
    'u',
    1,
    h ? [[x0 + q(1), x0 + q(13)], [x0 + q(1)], [x0 + q(12)], [x0 + q(1), x0 + q(9)]][Math.floor(r() * 4)] : []
  );
  Z.river(c, () => hw);
  Z.square(
    ...sq,
    town ? 's' : 'g',
    town
      ? null
      : (u, v) =>
          Math.hypot((u - (sq[0] + sq[2]) / 2) / (sq[2] - sq[0]), (v - (sq[1] + sq[3]) / 2) / (sq[3] - sq[1])) < 0.53
  );
  // the bridge carries the main road straight over; downstream the old ford is still there
  const west = Math.round(ur - hw - 2);
  Z.bend(v0, town ? 1.8 : 3, h ? 0 : town ? 0.18 : 0.3);
  const mv1 = Z.mv;
  Z.mv = u => (u < sq[0] ? v0 + (mv1(u) - v0) * sm(west - 3, west - 14, u) : mv1(u));
  Z.mv0 = v0;
  const M = Z.mv;
  Z.street(Z.line(-Cu, Cu), mw, m);
  const bu = Math.round(c(fv)),
    s1 = x0 + (town ? q(8 + 3 * r()) : q(5 + 5 * r())),
    wx = west - q(town ? 10 : 8 + 3 * r()),
    rs = Math.round(ur + hw + 2),
    ce = Cu - q(6);
  if (town)
    Z.street(
      [
        [rs, fv],
        [rs, lv]
      ],
      2,
      's'
    );
  Z.street(Z.lane(fv, ce, bu + hw + 3, h ? 0 : 1.5), 2, 'd');
  Z.street(
    [
      [bu + hw + 3.5, fv],
      [bu - hw - 3, fv],
      ...(two
        ? [
            [wx, fv],
            [wx, M(wx)]
          ]
        : [
            [west - q(5), fv * 0.62],
            [west - q(12), M(west - q(12))]
          ])
    ],
    2,
    'd',
    {ford: 1}
  );
  if (two && town) {
    Z.street(
      [
        [wx, M(wx)],
        [wx, lv]
      ],
      2,
      's'
    );
    Z.street(Z.trek(wx, lv, -0.4, -f, 'mill'), 2, 'd');
  }
  // a footbridge upstream, behind the inn
  const fb = Math.round(lv * (town ? 1 : 1.25)),
    bc = Math.round(c(fb)),
    pw = two
      ? [[bc - hw - 3, fb], [wx + (town ? 1 : 0), fb], ...(town ? [] : [[wx - q(2), M(wx - q(2))]])]
      : [
          [bc - hw - 3, fb],
          [west - q(10), fb],
          [west - q(18), M(west - q(18))]
        ];
  if (town) {
    Z.street(Z.lane(lv, rs, Cu - q(5), h ? 0 : 1.5), 2, 'd');
    Z.street(
      [
        [s1, M(s1)],
        [s1, fv]
      ],
      2,
      's'
    );
    Z.street(
      [
        [s1 + q(3), M(s1 + q(3))],
        [s1 + q(3), lv]
      ],
      2,
      'd'
    );
    Z.street([[rs + 1, fb], ...pw], 1, 't', {br: 1});
  } else {
    Z.street(
      [
        [s1, M(s1)],
        [s1 + 1, lv]
      ],
      2,
      'd'
    );
    Z.street(Z.trek(s1 + 1, lv, 0.2, -f, 'lane'), 2, 'd');
    Z.street([[(sq[0] + sq[2]) / 2, sq[f > 0 ? 1 : 3]], [bc + hw + 3, fb], ...pw], 1, 't', {br: 1});
  }
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), mw, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), mw, 'd');
  Z.street(Z.trek(ce, fv, 0.6, f, 'ford'), 2, 'd');
  if (town) {
    Z.ring(
      two ? -Math.min(U - 5, Cu + 2) : Math.round(ur),
      Math.max(-V + 4, E0[-1] - 10),
      Math.min(U - 5, Cu + 2),
      Math.min(V - 4, E0[1] + 10),
      two ? null : (u, v) => u < c(v)
    );
    Z.quart = (u, v) => (v * f > q(9) ? 'craft' : u > s1 ? 'poor' : u < ur ? null : 'rich');
  }
  // at the far end of the bridge the toll tower faces the inn across the road
  const inn = Z.innAt([west - 8, f > 0 ? -1 : 2], [-Cu - 4, f > 0 ? fb + 1 : 1, west, f > 0 ? 0 : fb - 1], {
    fs: f > 0 ? 2 : 0
  });
  Z.tower(west - 1, f > 0 ? 4.5 : -3.5, town ? 21 : 12, f > 0 ? 0 : 2);
  Z.ch = Z.churchAt(q(town ? 16 : 15), true, [sq[0], -Cv - 8, Cu, Cv + 8]);
  if (town) {
    for (const sg of [-1, 1]) {
      const e0 = E0[sg],
        isF = f === sg,
        sx = isF ? s1 : s1 + q(3),
        a = sq[2];
      Z.block(rs + 1, sg < 0 ? e0 + 1 : sq[3], a, sg < 0 ? sq[1] : e0 - 1, {
        s: sg < 0 ? [3, 0, 1, 2] : [1, 0, 3, 2],
        want: sg < 0 ? ['shop', 'store'] : ['tavern', 'store'],
        alley: 0
      });
      Z.block(a, sg < 0 ? e0 + 1 : 2, sx - 1, sg < 0 ? -1 : e0 - 1, {
        s: sg < 0 ? [3, 2, 1, 0] : [1, 2, 3, 0],
        want: sg < 0 ? ['manor'] : ['shop'],
        d: 8
      });
      Z.block(sx + 1, sg < 0 ? e0 + 1 : 2, Cu, sg < 0 ? -1 : e0 - 1, {
        s: sg < 0 ? [3, 0, 1, 2] : [1, 0, 3, 2],
        want: sg < 0 ? ['smithy'] : ['guard']
      });
      Z.block(rs + 1, sg < 0 ? e0 - 10 : e0 + 1, Cu - q(8), sg < 0 ? e0 - 1 : e0 + 10, {
        s: sg < 0 ? [0, 0, 3, 0] : [3, 0, 0, 0],
        alley: 0
      });
    }
    if (two)
      for (const sg of [-1, 1]) {
        const e0 = E0[sg];
        Z.block(wx + 2, sg < 0 ? e0 + 1 : 2, west - 1, sg < 0 ? -1 : e0 - 1, {
          s: sg < 0 ? [0, 2, 2, 1] : [2, 2, 0, 1],
          want: sg < 0 ? ['store'] : ['shop']
        });
        Z.block(-Cu, sg < 0 ? e0 + 1 : 2, wx - 1, sg < 0 ? -1 : e0 - 1, {
          s: sg < 0 ? [0, 2, 1, 0] : [1, 2, 0, 0],
          want: sg < 0 ? ['smithy'] : ['guard']
        });
      }
    else {
      Z.block(-Cu, -10, west - 1, -1, {s: [0, 0, 1, 0], alley: 0, want: ['store']});
      Z.block(-Cu, 2, west - 1, 11, {s: [1, 0, 0, 0], alley: 0});
    }
  } else {
    const n = Z.nh;
    Z.rowsV(sq[2], Cu, two ? Math.ceil(n * 0.6) : n, ['smithy']);
    Z.rowsV(west - 1, -Cu, Math.ceil(n * (two ? 0.8 : 0.45)), []);
    Z.row({ax: 'v', a: Math.round(lv * 0.3), b: lv, f0: s1 + 2, n: 1, max: 2, z: () => 1.4});
    Z.row({
      ax: 'u',
      a: s1,
      b: Math.round(bu + hw + 5),
      f0: fv - f * 2,
      n: -f,
      max: 2,
      z: () => 1.4,
      kinds: ['cottage', 'store', 'cottage']
    });
  }
  Z.well((sq[0] + sq[2]) / 2 + 0.5, (sq[1] + sq[3]) / 2 + (town ? 1 : -0.5));
  if (town) Z.stalls(sq[0] + 3, sq[1] + 1, sq[2], sq[3] - 0.5, q(4));
  else Z.green();
  Z.banks(c, () => hw);
  Z.box = town ? [west - 16, -q(24), Cu, q(24)] : [west - 14, -q(14), Cu, q(14)];
  return {two, church: !!Z.ch, moot: !!Z.mt, inn: !!inn};
};
PLANS.crossroads = Z => {
  const {U, V, k, r, town} = Z,
    q = n => Math.round(n * k),
    h = Z.hill,
    Cu = Math.min(U - 3, q(town ? 29 : 26)),
    Cv = Math.min(V - 3, q(town ? 23 : 20)),
    mw = town ? 3 : 2,
    m = town ? 's' : 'd',
    v0 = town ? 0.5 : 0,
    o1 = 0.5 * (mw % 2),
    of = Math.round(q(town ? 1 + 6 * r() : 1 + 6 * r())) * (r() < 0.5 ? -1 : 1),
    dn = [-3, -1, 0, 1, 3][Math.floor(r() * 5)],
    nu = -of,
    su = of + 1,
    sqw = town ? q(6.5) + Math.abs(of) * 0.6 : 5 + Math.abs(of) * 0.4,
    sq = [Math.round(-sqw), (town ? -5 : -4) + dn, Math.round(sqw) + 1, (town ? 6 : 5) + dn],
    lN = -q(town ? 15 + 3 * r() : 12 + 4 * r()) + Math.min(0, dn),
    lS = q(town ? 15 + 3 * r() : 14 + 5 * r()) + Math.max(0, dn);
  stSite(
    Z,
    Cu,
    Cv,
    'v',
    -1,
    h
      ? [
          [sq[3] + q(town ? 10 : 9), sq[1] - (town ? 9 : 7)],
          [sq[1] - 7, lN - q(3)],
          [sq[3] + q(9), lS + q(3)],
          [sq[1] - (town ? 9 : 7)]
        ][Math.floor(r() * 4)]
      : []
  );
  Z.square(
    ...sq,
    town ? 's' : 'g',
    town ? null : (u, v) => Math.hypot((u - 0.5) / (sq[2] - sq[0]), (v - 0.5 - dn) / (sq[3] - sq[1])) < 0.54
  );
  const M = Z.bend(v0, town ? 1.8 : 3, h ? 0 : town ? 0.18 : 0.3);
  Z.mv0 = v0;
  Z.street(Z.line(-Cu, Cu), mw, m);
  const nx = nu + o1 + (town || h ? 0 : q(-3 + 6 * r())),
    sx = su + o1 + (town || h ? 0 : q(-3 + 6 * r()));
  Z.street(
    [
      [nu + o1, v0],
      [nu + o1, sq[1] - 2],
      [nx, lN - (town ? 6 : 2)]
    ],
    mw,
    m
  );
  Z.street(
    [
      [su + o1, v0],
      [su + o1, sq[3] + 2],
      [sx, lS + (town ? 6 : 2)]
    ],
    mw,
    m
  );
  const e1 = q(15 + 7 * r()),
    e2 = -q(15 + 7 * r());
  if (town) {
    Z.street(Z.lane(lN, e2 - q(4), e1), 2, 'd');
    Z.street(Z.lane(lS, e2, e1 + q(4)), 2, 'd');
    Z.street(
      [
        [e2, M(e2)],
        [e2, lS]
      ],
      2,
      'd'
    );
    Z.street(
      [
        [e1, M(e1)],
        [e1, lN]
      ],
      2,
      'd'
    );
  }
  // a village has one back lane each way, off opposite arms
  else {
    const g = r() < 0.5 ? -1 : 1;
    Z.street([...Z.lane(lN, nx, g * q(17), 2), [g * q(21), M(g * q(21))]], 2, 'd');
    Z.street([...Z.lane(lS, sx, -g * q(16), 2), [-g * q(21), M(-g * q(21))]], h ? 2 : 1, h ? 'd' : 't');
  }
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), mw, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), mw, 'd');
  Z.street(Z.trek(nx, lN - (town ? 6 : 2), 0, -1, 'north'), mw, 'd');
  Z.street(Z.trek(sx, lS + (town ? 6 : 2), 0, 1, 'south'), mw, 'd');
  if (town) {
    Z.ring(-Math.min(U - 5, Cu + 2), Math.max(-V + 4, lN - 10), Math.min(U - 5, Cu + 2), Math.min(V - 4, lS + 10));
    Z.quart = (u, v) => (u * of > q(4) && v < 0 ? 'rich' : u < e2 ? 'craft' : v > lS || u > e1 ? 'poor' : null);
  }
  const inn = Z.innAt([su + (r() < 0.5 ? 6 : -6), sq[3]], [-Cu, town ? sq[3] - 1 : 1, Cu, lS], {fs: 0});
  Z.ch = Z.churchAt(q(town ? 17 : 15), true, [-Cu, lN - 14, Cu, town ? lS + 12 : 0]);
  if (town) {
    Z.block(e2 + 1, lN + 1, nu - 1, sq[1], {s: [3, 1, 1, 0], want: ['shop', 'manor']});
    Z.block(nu + 2, lN + 1, e1 - 1, sq[1], {s: [3, 2, 1, 1], want: ['shop', 'guard', 'shop'], d: 8});
    Z.block(e2 + 1, sq[3], su - 1, lS - 1, {s: [1, 1, 3, 2], want: ['shop', 'shop'], d: 8});
    Z.block(su + 2, sq[3], e1 + q(4), lS - 1, {s: [1, 0, 3, 1], want: ['smithy']});
    Z.block(-Cu, lN + 2, e2 - 1, -1, {s: [0, 0, 1, 0], want: ['smithy']});
    Z.block(-Cu, 2, e2 - 1, lS - 1, {s: [1, 2, 0, 0]});
    Z.block(e1 + 1, lN + 1, Cu, -1, {s: [0, 0, 1, 2]});
    Z.block(e1 + q(4), 2, Cu, lS - 1, {s: [1, 0, 0, 0]});
    Z.block(e2 - q(4), lN - 10, nu - 1, lN - 1, {s: [0, 1, 3, 0], alley: 0});
    Z.block(nu + 2, lN - 10, e1, lN - 1, {s: [0, 0, 3, 1], alley: 0});
    Z.block(e2, lS + 1, su - 1, lS + 10, {s: [3, 1, 0, 0], alley: 0, want: ['store']});
    Z.block(su + 2, lS + 1, e1 + q(4), lS + 10, {s: [3, 0, 0, 1], alley: 0});
  } else {
    const n = Z.nh;
    Z.rowsV(sq[2] - 1, Cu, Math.ceil(n * 0.45), ['smithy']);
    Z.rowsV(sq[0], -Cu, Math.ceil(n * 0.45), ['shop']);
    Z.row({ax: 'v', a: sq[1] - 1, b: lN - 1, f0: nu + 1, n: 1, max: 1, z: () => 0.9});
    Z.row({ax: 'v', a: sq[1] - 1, b: lN - 1, f0: nu - 2, n: -1, max: 1, z: () => 0.9});
    Z.row({ax: 'v', a: sq[3], b: lS, f0: su - 2, n: -1, max: 2, z: () => 1.1});
    Z.row({ax: 'u', a: nu + 3, b: e1, f0: lN - 2, n: -1, max: 2, z: () => 1.6});
  }
  Z.well(0.5 + (town ? 0 : 1), (town ? 0.5 : -1.2) + dn);
  if (town) Z.stalls(sq[0] + 1, sq[1] + 1, sq[2] - 1, sq[3] - 1, q(4));
  else Z.green();
  Z.box = town ? [-Cu, lN - 9, Cu, lS + 9] : [-Cu, lN, Cu, lS];
  return {church: !!Z.ch, moot: !!Z.mt, inn: !!inn};
};
// A stream comes down past a dam; the pond behind it feeds a race that runs to the mill in the middle of the village and
// back into the stream below. Stream and race cut the place in three.
PLANS.mill = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    h = Z.hill,
    Cu = Math.min(U - 3, q(28)),
    Cv = Math.min(V - 3, q(20)),
    ur = -q(5 + 3 * r()),
    hw = 1.35 + 0.3 * r(),
    vd = -q(10 + 3 * r()),
    mv2 = Math.round(q(9) + (r() < 0.5 ? q(5) : 0)),
    low = mv2 >= 13 && r() < 0.6,
    gw = r() < 0.4,
    c = v => ur + 0.5 + (vn(v * 0.05, 3, Z.sd + 813) - 0.5) * q(9) * sm(3, 14, Math.abs(v)),
    T = h ? Math.min(5, cl(hgt(4), 3, 5)) : 3,
    v0 = 0;
  if (h) {
    Z.base = -1;
    stSite(Z, Cu, Cv, 'v', -1, [
      [mv2, 3],
      [vd + 2, 3]
    ]);
    Z.base = e_(ur + 8, 0);
  } else {
    Z.base = 2;
    Z.ground(
      (u, v, g) =>
        2 +
        (g - 2) * sm(0.95, 1.5, Math.max(Math.abs(u) / (Cu + 3), Math.abs(v) / (Cv + 3))) * (v > vd - 6 ? 1 : 0.4) +
        T * sm(vd + 10, vd, v)
    );
  }
  function e_(u, v) {
    const i = Z.at(u, v);
    return i < 0 ? 2 : S.e[i];
  }
  const up = e_(ur, vd - 1),
    wl = Math.min(up - 1, wmax()),
    pw = v => (v >= vd ? hw : hw + q(4.5) * sm(vd - q(15), vd - q(7), v) * (0.85 + 0.3 * vn(v * 0.2, 9, Z.sd + 814)));
  // the stream below the dam, the pond above it
  {
    const lv = {};
    let m = wl + 2;
    for (let v = vd + 2; v <= V + 12; v++) {
      const a = Z.at(Math.floor(c(v) + 4), v),
        b = Z.at(Math.floor(c(v) - 4), v),
        g = Math.min(a < 0 ? m : S.e[a], b < 0 ? m : S.e[b]);
      m = Math.max(-6, Math.min(m, g));
      lv[v] = m;
    }
    Z.river(c, v => (v < vd ? pw(v) : hw), {lv: v => (v < vd + 2 ? wl + 2 : (lv[Math.floor(v)] ?? m))});
  }
  // the dam: a stone bank level with the ground behind it, a path along the top, planks over the spillway
  const dl = Math.floor(c(vd) - q(6)),
    dr = Math.ceil(Math.max(c(vd) + q(7), c(0) + q(11) + 2));
  Z.each(dl, vd, dr, vd + 2, (i, u, v) => {
    if (S.t[i] === WATER) {
      S.e[i] = wl;
      return;
    }
    S.e[i] = up;
    S.t[i] = STONE;
    S.r[i] = 0;
    S.c[i] |= C_REVET;
    Z.keep(i);
  });
  const rc = Math.round(Math.max(c(0) + q(11 + 4 * r()), c(low ? 5 : -4) + hw + 10)),
    gl = q(7 + 4 * r()),
    wb = Math.floor(c(0) - hw - 3);
  Z.sq = gw ? [wb - gl, -4, wb, 5] : [rc + 2, -4, rc + 2 + gl, 5];
  const race = Z.channel(
    [
      [Math.floor(c(vd - 2) + pw(vd - 2) - 1), vd - 2],
      [rc, vd - 2],
      [rc, mv2 - 2],
      [Math.floor(c(mv2)), mv2 - 2]
    ],
    1,
    a => -77
  );
  // set the race's level: with the pond at its head, falling to the stream's at its foot, never above its banks
  for (let v = vd - 2; v < mv2; v++)
    Z.each(Math.floor(c(v)) - 1, v, rc + 1, v + 1, i => {
      if (S.t[i] === WATER && S.e[i] === -77) {
        let lo = 99;
        for (const [dx, dy] of D) {
          const j = i + dx + dy * W;
          if (S.t[j] < WATER) lo = Math.min(lo, S.e[j]);
        }
        S.e[i] = Math.min(wl, lo < 99 ? lo - 1 : wl, wmax());
      }
    });
  for (const i of race) if (S.e[i] === -77) S.e[i] = wl;
  Z.square(
    ...Z.sq,
    'g',
    (u, v) => Math.hypot((u - (Z.sq[0] + Z.sq[2]) / 2) / (Z.sq[2] - Z.sq[0]), (v - 0.5) / (Z.sq[3] - Z.sq[1])) < 0.54
  );
  const sq = Z.sq,
    M0 = Z.bend(v0, 2.6, h ? 0 : 0.25),
    m0 = Math.min(sq[0], wb),
    m1 = Math.max(sq[2], rc + 2),
    M = (Z.mv = u =>
      u < m0 ? v0 + (M0(u) - v0) * sm(m0, m0 - 10, u) : u > m1 ? v0 + (M0(u) - v0) * sm(m1, m1 + 10, u) : v0);
  Z.mv0 = v0;
  Z.street(Z.line(-Cu, Cu), 2, 'd');
  const s1 = m1 + q(4 + 3 * r()),
    lv = mv2 + q(2);
  // the dam path, joined to the street at both ends; the wash-place ford below the race's outfall
  Z.street(
    [
      [-Cu + q(6), M(-Cu + q(6))],
      [dl - 2, vd * 0.55],
      [dl - 1, vd + 1],
      [dr, vd + 1],
      [rc + q(4), vd + 2],
      [s1, vd * 0.6],
      [s1 + 1, M(s1 + 1)]
    ],
    1,
    't'
  );
  Z.street(
    [
      [s1, M(s1)],
      [s1 - 1, lv]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(s1 - 1, lv, 0.1, 1, 'south'), 2, 'd');
  Z.street(
    [
      [s1 - 1, lv],
      [Math.round(c(lv) + hw + 3), lv],
      [Math.round(c(lv) - hw - 3), lv],
      [ur - q(11), M(ur - q(11))]
    ],
    2,
    'd',
    {ford: 1}
  );
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), 2, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), 2, 'd');
  Z.street(Z.trek(dr, vd + 1, 0.4, -1, 'up'), 1, 't');
  // the mill on the island between stream and race, its wheel in the race
  const mw = Math.min(9, rc - Math.ceil(c(-3) + hw) - 2),
    mt = low ? 2 : -7,
    ms = low ? 0 : 2,
    mill =
      mw >= 6
        ? Z.room(rc - mw, mt, mw, 6, ms, 1)
          ? Z.bld('store', rc - mw, mt, mw, 6, ms, {rooms: 2, ruin: 0})
          : null
        : null;
  if (mill) {
    mill.ny = 1;
    const [x, y] = Z.P(rc + 0.5, mt + 3),
      r2 = Z.R_('wheel');
    PR.push({x, y, t: 'Fi', s: 1, a: Z.ang(1) + Math.PI / 2, L: 2.6, sd: (r2() * 1e6) | 0, g: 1, o: 1});
    for (const [ty, a, b] of low
      ? [
          ['X', rc - 1.2, -1.4],
          ['B', rc - 2.2, -1.5],
          ['Y', rc - mw - 0.9, 3.2]
        ]
      : [
          ['X', rc - 1.2, 1.9],
          ['B', rc - 2.2, 1.8],
          ['Y', rc - mw - 0.9, -2.2]
        ])
      Z.put(r2, ty, a, b, {s: 0.85, a: r2() * 6});
  }
  const inn =
    r() < 0.6 ? Z.innAt([sq[2], -1], gw ? [-Cu, vd, wb, lv] : [sq[0], vd, Cu, lv], {fs: r() < 0.5 ? 0 : 2}) : null;
  Z.ch = Z.churchAt(q(14), true, gw && r() < 0.6 ? [-Cu, -Cv - 6, wb - 2, Cv + 6] : [rc + 2, -Cv - 6, Cu, Cv + 6]);
  const n = Z.nh;
  Z.rowsV(m1 - 2, Cu, Math.ceil(n * (gw ? 0.5 : 0.75)), ['smithy']);
  Z.rowsV(gw ? sq[0] : Math.floor(c(0) - hw - 2), -Cu, Math.ceil(n * (gw ? 0.7 : 0.45)), []);
  Z.row({ax: 'v', a: 4, b: lv, f0: s1 - 3, n: -1, max: 1, z: () => 1.2});
  Z.row({ax: 'v', a: 3, b: lv + 4, f0: s1 + 1, n: 1, max: 2, z: () => 1.4});
  Z.row({ax: 'u', a: rc + 2, b: s1 - 3, f0: lv - 2, n: -1, max: 2, z: () => 1.3});
  Z.well((sq[0] + sq[2]) / 2 + 1, -1.6);
  Z.green();
  Z.banks(c, v => (v < vd ? pw(v) : hw));
  Z.box = [-Cu + 4, -q(12), Cu, q(13)];
  return {church: !!Z.ch, moot: !!Z.mt, inn: !!inn, mill: !!mill};
};
// A steep hillside with a tunnel in it: the mine yard at its mouth, a tramway out to the tip, a row of company houses.
// The old workings come out again further along the hill, behind the village.
PLANS.mine = Z => {
  const {U, V, k, r, L} = Z,
    q = n => Math.round(n * k),
    h = Z.hill,
    Cu = Math.min(U - 3, q(29)),
    Cv = Math.min(V - 3, q(20)),
    v0 = -q(1),
    ua = q(-11 + 20 * r()),
    dirT = r() < 0.5 ? -1 : 1,
    ue = ua + dirT * q(19 + 3 * r()),
    vb = -Math.min(q(16), V - 12),
    vr = u => {
      const y =
        vb -
        1 +
        (vn(u * 0.09, 3, Z.sd + 815) - 0.5) * 5 +
        (vn(u * 0.4, 5, Z.sd + 816) - 0.5) * 1.6 -
        3 * sm(Cu * 0.75, Cu + 8, Math.abs(u));
      return y + (Math.max(y, vb + 0.2) - y) * sm(10, 6, Math.abs(u - ua - dirT * q(9)));
    }; // (the rock in front of the workings stays thick)
  stSite(Z, Cu, Cv, 'v', -1, h ? [v0 + q(8), v0 - q(6)] : []);
  const {e, t} = S,
    ey = u => {
      let g = Z.at(Math.round(u), Math.round(vb + 2));
      return g < 0 ? Z.base : e[g];
    },
    e0 = ey(ua),
    e1 = ey(ue);
  // the hill itself: solid rock, too steep to climb
  for (let y = Z.RG[1]; y <= Z.RG[3]; y++)
    for (let x = Z.RG[0]; x <= Z.RG[2]; x++) {
      const i = y * W + x;
      if (S.l[i] || !inReg(x, y)) continue;
      const [u, v] = Z.loc(x + 0.5, y + 0.5),
        d = vr(u) - v;
      if (d > 0) {
        t[i] = ROCK;
        S.r[i] = 0;
        S.c[i] = 0;
        e[i] = Math.min(24, e0 + cl(hgt(5), 6, 14) + (d > 4 ? 2 : 0));
        Z.keep(i);
      } else if (d > -1.7 && vn(x * 0.4, y * 0.4, Z.sd + 817) > 0.45) S.r[i] = R_ROCKS;
    }
  // the tunnels: down from the yard, a worked-out chamber with pillars, a narrow way on to the old mouth
  const deep = Math.max(-V + 3, vb - q(9)),
    dig = (pts, w) => {
      for (let j = 0; j + 1 < pts.length; j++) {
        const [a, b] = pts[j],
          [c, d] = pts[j + 1],
          n = Math.ceil(Math.hypot(c - a, d - b) * 3);
        for (let m = 0; m <= n; m++) {
          const u = a + ((c - a) * m) / n,
            v = b + ((d - b) * m) / n;
          for (let y = -2; y <= 2; y++)
            for (let x = -2; x <= 2; x++) {
              const i = Z.at(Math.floor(u + x), Math.floor(v + y));
              if (
                i < 0 ||
                t[i] !== ROCK ||
                Math.hypot(Math.floor(u + x) + 0.5 - u, Math.floor(v + y) + 0.5 - v) > w / 2 + 0.06
              )
                continue;
              t[i] = STONE;
              e[i] = -99;
              S.r[i] = 0;
            }
        }
      }
    },
    uc = ua + dirT * q(9),
    mouth = [
      [ua + 1, vb + 3],
      [ua + 1, vb - 4],
      [uc - dirT * 3, deep + 3]
    ];
  dig(mouth, 2);
  dig(
    [
      [uc, deep + 3],
      [ue - dirT * 3, deep + 4],
      [ue + 0.5, vb - 4],
      [ue + 0.5, vb + 3]
    ],
    1.05
  );
  const ch = [];
  Z.each(uc - 6, deep - 1, uc + 7, deep + 7, (i, u, v) => {
    if (
      t[i] === ROCK &&
      Math.hypot((u + 0.5 - uc) / 5.2, (v + 0.5 - deep - 3) / 3.1) + (vn(u * 0.4, v * 0.4, Z.sd + 820) - 0.5) * 0.35 <
        1 &&
      !(Math.abs(u - uc + 2) < 1 && Math.abs(v - deep - 3) < 1) &&
      !(Math.abs(u - uc - 2) < 1 && Math.abs(v - deep - 2) < 1)
    ) {
      t[i] = STONE;
      e[i] = -99;
      ch.push(i);
    }
  });
  // its floor goes evenly from one mouth to the other
  {
    const cs = [];
    Z.each(-U, -V, U, V, (i, u) => {
      if (e[i] === -99) cs.push([i, u]);
    });
    for (const [i, u] of cs) {
      e[i] = Math.round(e0 + (e1 - e0) * sm(ua, ue, u + 0.5));
      Z.keep(i);
      Z.res[i] = 1;
      if (vn((i % W) * 0.5, ((i / W) | 0) * 0.5, Z.sd + 821) > 0.66) t[i] = DIRT;
    }
  }
  {
    const r2 = Z.R_('workings');
    for (const f of [0.35, 0.5, 0.65, 0.8]) {
      const u = uc + (ue - dirT * 3 - uc) * f,
        v = deep + 3 + f;
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++) {
          const i = Z.at(Math.floor(u + a), Math.floor(v + b));
          if (i >= 0 && Z.res[i] === 1 && t[i] < WATER && v + b < vb - 3 && r2() < 0.8) S.r[i] = R_RUBBLE;
        }
    }
    for (let j = 0; j < 7 && ch.length; j++) {
      const i = ch[Math.floor(r2() * ch.length)],
        [u, v] = Z.loc((i % W) + 0.5, ((i / W) | 0) + 0.5);
      if (j < 3) S.r[i] = R_RUBBLE;
      else Z.put(r2, j < 5 ? 'r' : 'X', u, v, {s: 0.7 + 0.4 * r2(), a: r2() * 6});
    }
  }
  // the yard, the street below it and the ways between them
  const yd = [ua - q(8), vb + 1, ua + q(8), vb + q(8)];
  Z.square(
    ...yd,
    'd',
    (u, v) =>
      v > vr(u) + 0.3 && Math.hypot((u - ua) / (yd[2] - yd[0]), (v - (yd[1] + yd[3]) / 2) / (yd[3] - yd[1])) < 0.58
  );
  Z.each(...yd, i => {
    if (Z.res[i] && t[i] < WATER) e[i] = e0;
  });
  const M = Z.bend(v0, 2.2, h ? 0 : 0.2);
  Z.mv0 = v0;
  Z.street(
    [
      [ua + 1, vb - 1],
      [ua + 1, vb + 3]
    ],
    2,
    'd'
  );
  Z.street(Z.line(-Cu, Cu), 2, 'd');
  Z.street(
    [
      [ua + 2, yd[3] - 2],
      [ua + q(3), M(ua + q(3))]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), 2, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), 2, 'd');
  Z.street(
    [
      [ue + 0.5, vb - 1],
      [ue + 0.5, vb + 2],
      [ue - dirT * 2, vb + q(8)],
      [ue - dirT * q(4), M(ue - dirT * q(4))]
    ],
    1,
    't'
  );
  // (the miners' path, along the foot of the hill to the old mouth: a way in that no one in the street can see)
  Z.street(Z.trek(ue + 0.5, vb + 3, dirT, 0.12, 'miners'), 1, 't');
  const lu = ua - dirT * q(9 + 6 * r()),
    lv = v0 + q(11 + 5 * r());
  Z.street(
    [
      [lu, M(lu)],
      [lu + 1, lv]
    ],
    2,
    'd'
  );
  Z.street(Z.lane(lv, lu + 1, lu + dirT * q(24), 1.5), 2, 'd');
  Z.street(
    [
      [lu + dirT * q(24), lv],
      [lu + dirT * q(26), M(lu + dirT * q(26))]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(lu + 1, lv, 0.1, 1, 'south'), 2, 'd');
  // the tip: waste run out along a ramp of its own, steep and loose at the sides
  const tu = ua - dirT * q(8),
    te = ua - dirT * q(18),
    tv = vb + q(6) + 0.5,
    hT = cl(hgt(3), 4, 7);
  Z.track([
    [ua + 1, vb - 3],
    [ua + 1, vb + 3.5],
    [tu + dirT * 2, tv],
    [te + dirT * 1.5, tv]
  ]);
  for (let y = Z.RG[1]; y <= Z.RG[3]; y++)
    for (let x = Z.RG[0]; x <= Z.RG[2]; x++) {
      const i = y * W + x;
      if (S.l[i] || t[i] >= WATER || S.f[i] || S.c[i] & C_ROAD) continue;
      const [u, v] = Z.loc(x + 0.5, y + 0.5),
        a = (tu - u) * dirT,
        al = (tu - te) * dirT,
        b = Math.abs(v - tv),
        w = 1.1 + 2.6 * sm(0, al, a) + 0.5 * vn(x * 0.3, y * 0.3, Z.sd + 822);
      if (a < 0 || a > al + 3) continue;
      const top = Math.min(hT, a * 0.62),
        d = Math.max(0, b - w, a - al);
      const g = Math.round(top - d * 1.7);
      if (g < 1) continue;
      e[i] = ey(tu) + g;
      Z.res[i] = 1;
      Z.keep(i);
      t[i] = DIRT;
      S.r[i] = d > 0 ? R_RUBBLE : b > 1.2 && hash(x, y, Z.sd + 823) < 0.3 ? R_ROCKS : 0;
    }
  {
    const r2 = Z.R_('yard'),
      cr = ua + q(5) * dirT;
    Z.crane(cr, vb + 4, dirT > 0 ? 1 : 3, 2.6);
    Z.put(r2, 'C', ua - dirT * 3.4, vb + 7.4, {s: 0.8, a: r2() * 6});
    for (let j = 0; j < 4; j++)
      Z.put(r2, 'l', ua + dirT * q(6) - 0.8 + j * 0.1, vb + 6.2 + j * 0.55, {
        s: 0.9,
        ...(([x1, y1]) => ({x1, y1}))(Z.P(ua + dirT * q(6) + 1.7, vb + 6.2 + j * 0.55)),
        lap: 1
      });
    for (const [ty, a, b] of [
      ['X', 3.4, 3.2],
      ['X', 4.2, 3.6],
      ['B', -3.4, 3.2],
      ['B', -4, 3.9],
      ['X', -4.4, 6],
      ['C', 5.5, 7.4],
      ['X', -1.7, 6.3],
      ['B', -1.1, 6.9]
    ])
      Z.put(r2, ty, ua + a, vb + b, {s: 0.85, a: r2() * 6});
    for (let u = -U + 2; u < U - 2; u += 1.6 + 2.4 * r2()) {
      if (Math.abs(u - ua - 1) < 4 || Math.abs(u - ue) < 2) continue;
      const v = vr(u) + 1.3 + r2() * r2() * 7,
        i = Z.at(Math.floor(u), Math.floor(v));
      if (i < 0 || Z.res[i] === 1 || S.c[i] & C_PATH || t[i] >= WATER || S.f[i]) continue;
      const y = r2();
      if (y < 0.55)
        for (let j = 0; j < 3; j++) Z.put(r2, 'r', u + (r2() - 0.5) * 2, v + (r2() - 0.5) * 1.2, {s: 0.8 + 0.8 * r2()});
      else if (y < 0.75) {
        for (let j = 0; j < 3; j++)
          Z.put(r2, 'l', u, v + j * 0.5, {s: 0.8, ...(([x1, y1]) => ({x1, y1}))(Z.P(u + 2.2, v + j * 0.5)), lap: 1});
        Z.each(u - 0.5, v - 0.5, u + 2.9, v + 1.7, i => {
          Z.res[i] = 1;
        });
      } else Z.put(r2, 'b', u, v, {s: 1.1});
    }
  }
  // the company's own buildings by the yard, then its row of houses, then everyone else
  const off = Z.room(ua + dirT * q(4) - (dirT > 0 ? 0 : 9), v0 - 9, 9, 6, 2, 1)
    ? Z.bld('guard', ua + dirT * q(4) - (dirT > 0 ? 0 : 9), v0 - 9, 9, 6, 2, {})
    : null;
  if (off) off.ny = 1;
  const inn = Z.innAt([ua - dirT * q(4), v0], [-Cu, v0 + 1, Cu, lv], {fs: 0});
  Z.row({
    ax: 'u',
    a: lu + dirT * 2,
    b: lu + dirT * q(22),
    f0: lv - 2,
    n: -1,
    max: Math.round(Z.nh * 0.55),
    w: 5,
    kinds: ['cottage'],
    gap: () => 0,
    dmax: 5,
    z: () => 1.3
  });
  Z.ch = Z.churchAt(q(17), true, [-Cu, v0 - 4, Cu, Cv + 4]);
  Z.rowsV(ua, Cu, Math.ceil(Z.nh * 0.45), ['smithy']);
  Z.rowsV(ua - 1, -Cu, Math.ceil(Z.nh * 0.45), ['shop']);
  Z.well(ua + dirT * q(9), v0 + 2.2);
  L.main = {...(([x, y]) => ({x, y}))(Z.P(ua + 1, (yd[1] + yd[3]) / 2)), r: 4};
  Z.box = [-Cu + 4, vb + 1, Cu - 4, lv + 3];
  return {church: !!Z.ch, moot: !!Z.mt, inn: !!inn};
};
// The main street climbs from the west gate through the market to a castle gate; the town wall runs from the castle's
// ditch right round the houses.
PLANS.gate = Z => {
  const {U, V, k, r, L} = Z,
    q = n => Math.round(n * k),
    h = Z.hill,
    uc = U - 11,
    Cu = Math.min(U - 4, q(33)),
    R = Math.min(V - 4, q(25)),
    b = Z.base,
    Th = cl(hgt(4), 3, 6),
    T = h ? Th * 2 : cl(hgt(3), 3, 8),
    v0 = 0,
    gu = uc - 11,
    m0 = -q(5),
    sq = [m0 - q(7), -5, m0 + q(7), 6],
    s1 = sq[0] - 2,
    s2 = sq[2] + 1;
  // on a hill: the market stands on a step of its own, the houses under the castle on the next
  if (h)
    stSite(
      Z,
      Cu,
      Math.max(R - 3, q(15) + 7),
      'u',
      1,
      [
        [s1 - 1, Th],
        [s2 + 1, Th]
      ],
      q(15) + 4
    );
  else
    Z.ground(
      (u, v, g) =>
        b +
        (g - b) * sm(1, 1.5, Math.max(-u / (Cu + 3), Math.abs(v) / (R + 3))) +
        Math.round(T * sm(gu - 10, gu - 1, u))
    );
  const cs = [L.cx, L.cy, L.main],
    [X, Y] = Z.P(uc, 0);
  L.cx = Math.round(X);
  L.cy = Math.round(Y);
  const C = castle(Z.RG, Z.sd, 3, {
    plan: 'cut',
    A: 7,
    B: 6,
    gs: Z.side(3),
    keepGate: 1,
    first: 1,
    base: b + T,
    dry: 1,
    noBreach: 1
  });
  L.cx = cs[0];
  L.cy = cs[1];
  const own = new Uint8Array(W * H);
  let gp = [uc - 12, 0];
  if (C) {
    castleFacts(C);
    L.cs = null;
    for (const i of C.own) {
      own[i] = C.role[i] ? 1 : 0;
      Z.res[i] = 1;
      Z.built[i] = C.role[i] ? 98 : 0;
    }
    if (C.gate) {
      const [x, y] = C.gate.p[0],
        [x2, y2] = C.gate.p[1];
      gp = Z.loc((x + x2) / 2 + 0.5, (y + y2) / 2 + 0.5);
      for (const [a, b2] of C.gate.p) Z.built[b2 * W + a] = 0;
    }
    for (const i of C.apron)
      if (!S.f[i] && S.t[i] < WATER) {
        Z.res[i] = 1;
      }
  }
  const lN = -q(14),
    lS = q(15),
    s3 = Math.min(gu - 3, s2 + q(9));
  Z.square(...sq, 's');
  const M0 = Z.bend(v0, 1.4, 0.12),
    M = (Z.mv = u => (u > sq[2] ? v0 + (gp[1] - v0) * sm(sq[2], gp[0] - 1, u) : M0(u)));
  Z.mv0 = v0;
  Z.street(Z.line(-Cu, Math.floor(gp[0])), 3, 's');
  Z.street(
    [
      [s1, M(s1)],
      [s1, lN]
    ],
    2,
    's'
  );
  Z.street(
    [
      [s2, M(s2)],
      [s2, lS]
    ],
    2,
    's'
  );
  Z.street(
    [
      [s1 + 1, lS],
      [s1 + 1, sq[3] - 1]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [s2 - 1, lN],
      [s2 - 1, sq[1] + 1]
    ],
    2,
    'd'
  );
  Z.street(Z.lane(lN, -Cu + q(5), s3, 1.2), 2, 'd');
  Z.street(Z.lane(lS, -Cu + q(5), s3, 1.2), 2, 'd');
  Z.street(
    [
      [s3, lN],
      [s3 + 1, M(s3 + 1)]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [s3, lS],
      [s3 + 1, M(s3 + 1)]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [-Cu + q(5), lN],
      [-Cu + q(4), M(-Cu + q(4))]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [-Cu + q(5), lS],
      [-Cu + q(4), M(-Cu + q(4))]
    ],
    2,
    'd'
  );
  const sg = r() < 0.5 ? -1 : 1,
    pu = sg < 0 ? s1 : s2;
  Z.street(
    [
      [pu, sg < 0 ? lN : lS],
      [pu, sg * (R + 3)]
    ],
    sg < 0 ? 2 : 2,
    'd'
  );
  Z.street(Z.trek(pu, sg * (R + 3), 0, sg, 'side'), 2, 'd');
  const pv = -sg,
    pp = s2 - (pv < 0 ? 1 : 0);
  Z.street(
    [
      [pp, pv < 0 ? lN : lS],
      [pp + 1, pv * (R + 3)]
    ],
    1,
    't'
  );
  Z.street(Z.trek(pp + 1, pv * (R + 3), 0.5, pv, 'back'), 1, 't');
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), 3, 'd');
  const c = Math.min(6, R - 10),
    A = Cu - 1,
    ub = Math.round(uc - Math.max(0, R - 14));
  let wall = null;
  if (R >= 17 && U >= 30)
    wall = stWall(
      Z,
      [
        [-A + c, -R],
        [ub, -R],
        [ub + R - 14, -14],
        [ub + R - 14, 14],
        [ub, R],
        [-A + c, R],
        [-A, R - c],
        [-A, -R + c]
      ],
      {own: i => own[i]}
    );
  Z.ch = Z.churchAt(q(15), true, [-Cu + 2, -R + 1, gu - 2, R - 1]);
  Z.quart = (u, v) => (u > s2 ? 'rich' : v * sg > 0 ? 'craft' : 'poor');
  Z.block(s1 + 2, lN + 1, s2 - 2, sq[1], {s: [3, 2, 1, 2], want: ['shop', 'tavern'], d: 8});
  Z.block(s1 + 2, sq[3], s2 - 1, lS - 1, {s: [1, 2, 3, 2], want: ['shop', 'shop'], d: 8});
  Z.block(s2 + 1, lN + 1, s3 - 1, -1, {s: [3, 2, 1, 2], want: ['manor']});
  Z.block(s2 + 1, 2, s3 - 1, lS - 1, {s: [1, 2, 3, 2], want: ['guard']});
  Z.block(-Cu + q(6), lN + 1, s1 - 1, -1, {s: [3, 2, 1, 2], want: ['smithy']});
  Z.block(-Cu + q(6), 2, s1, lS - 1, {s: [1, 2, 3, 2], want: ['store']});
  Z.block(-Cu + q(4), lN - 9, s3 + 2, lN - 1, {s: [0, 0, 3, 0], alley: 0});
  Z.block(-Cu + q(4), lS + 1, s3 + 2, lS + 10, {s: [3, 0, 0, 0], alley: 0});
  Z.well(m0 - 2, 0.5);
  Z.stalls(sq[0] + 2, sq[1] + 1, sq[2] - 1, sq[3] - 1, q(5));
  Z.box = [-Cu + 2, -R + 1, gu, R - 1];
  return {church: !!Z.ch, moot: !!Z.mt, wall: !!wall, castle: !!C, fell: !!(wall && wall.fell)};
};
// ----- by the sea -----
// what the harbours share: back from the quay, a row of warehouses with alleys between them, then a street and houses
PLANS.harbour = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    b = (Z.base = 2),
    scn = Z.sc === 'harbour',
    vs = Math.min(V - 7, scn ? q(4 + 3 * r()) : q(12 + 2 * r())),
    qd = 4,
    Cu = Math.min(U - 2, q(scn ? 35 : 31)),
    rise = cl(hgt(2), 2, 4),
    f = u => vs + (vn(u * 0.05, 3, Z.sd + 825) - 0.5) * 2 * sm(Cu - 6, Cu + 4, Math.abs(u)),
    wv = vs - qd,
    st = wv - 10,
    lN = st - q(13);
  const bs = r() < 0.6 ? (r() < 0.5 ? -1 : 1) : 0,
    mu = q(-5 + 10 * r()) - bs * q(6),
    qa = bs < 0 ? -q(9 + 7 * r()) : -Cu,
    qb = bs > 0 ? q(9 + 7 * r()) : Cu;
  Z.ground((u, v, g) =>
    Math.max(
      1,
      b +
        (g - b) * sm(1, 1.5, Math.max(Math.abs(u) / (Cu + 3), -v / (-lN + 12))) * (v < wv ? 1 : 0) +
        rise * sm(wv - 2, wv - 20, v)
    )
  );
  Z.sea(f, qd, b, qa - 1, qb + 1);
  const sq = [mu - q(5), st - 1, mu + q(6), wv];
  Z.square(...sq, 's');
  const M0 = Z.bend(st + 0.5, 1.4, 0.1),
    M = (Z.mv = M0);
  Z.mv0 = st + 0.5;
  const s1 = sq[0] - 1,
    s2 = sq[2] + 1,
    s3 = s1 - q(13),
    s4 = s2 + q(13);
  Z.street(Z.line(-Cu, Cu), 3, 's');
  for (const [u, w, m] of [
    [s1, 2, 's'],
    [s2, 2, 's'],
    [s3, 2, 'd'],
    [s4, 2, 'd']
  ])
    Z.street(
      [
        [u, M(u)],
        [u, wv + 1]
      ],
      w,
      m
    );
  Z.street(
    [
      [qa, vs - 1.5],
      [qb, vs - 1.5]
    ],
    2,
    's'
  );
  if (bs) Z.beach(bs < 0 ? -Cu - 3 : qb + 1, bs < 0 ? qa - 1 : Cu + 3, f);
  Z.street(Z.lane(lN, s3 - q(3), s4 + q(3), 1.6), 2, 'd');
  Z.street(
    [
      [mu + 1, st],
      [mu + 1, lN]
    ],
    2,
    's'
  );
  Z.street(
    [
      [s3, M(s3)],
      [s3 - 1, lN]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [s4, M(s4)],
      [s4 + 1, lN]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(-Cu, M(-Cu), -1, -0.1, 'west'), 3, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, -0.1, 'east'), 3, 'd');
  Z.street(Z.trek(mu + 1, lN, 0, -1, 'north'), 2, 'd');
  Z.ring(-Math.min(U - 5, Cu + 2), Math.max(-V + 4, lN - 10), Math.min(U - 5, Cu + 2), vs + 3);
  // piers and boats
  const np = scn ? 3 : 2,
    pr = Z.R_('piers');
  for (let j = 0; j < np; j++) {
    const u = Math.round(qa + ((qb - qa) * (j + 0.5)) / np + (pr() - 0.5) * 7),
      len = Math.min(V - vs - 2, Math.round(q(scn ? 11 : 7) * (0.75 + 0.5 * pr())));
    if (len > 3) Z.pier(u, vs - (f(u) < vs ? 1 : 0), len, 2, b, {tee: scn && pr() < 0.4 && len + vs + 3 < V});
  }
  for (let j = 0; j < 5; j++) Z.boat(pr, qa + (qb - qa) * pr(), vs + 1.1, 0, 0.9 + 0.3 * pr());
  // warehouses front the quay; every gap between them is an alley up to the street
  const wr = (a, b2) =>
    Z.row({
      ax: 'u',
      a,
      b: b2,
      f0: wv - 1,
      n: -1,
      dmax: 9,
      kinds:
        bs && ((a + b2) / 2) * bs > Math.abs(bs < 0 ? qa : qb) - 3
          ? ['cottage', 'cottage', 'barn']
          : ['store', 'store', 'store', 'barn'],
      want: Z.w0 || (Z.w0 = ['tavern']),
      gap: (z, R) => 1 + Math.floor(R() * 2),
      z: () => 1
    });
  const W1 = [...wr(sq[2] + 3, s4), ...wr(s4 + 2, Cu), ...wr(sq[0] - 3, s3 + 1), ...wr(s3 - 1, -Cu)];
  for (const w of W1) w.ny = 1;
  Z.ch = Z.churchAt(q(15), true, [s3 - 10, lN - 13, s4 + 10, st - 1]);
  Z.quart = (u, v) => (v < lN - 1 ? 'poor' : Math.abs(u - mu) < q(12) ? 'rich' : 'craft');
  Z.block(s3 + 1, lN + 1, mu, st - 1, {s: [3, 2, 1, 2], want: ['shop', 'manor'], d: 8});
  Z.block(mu + 2, lN + 1, s4 - 1, st - 1, {s: [3, 2, 1, 2], want: ['shop', 'guard'], d: 8});
  Z.block(-Cu, lN + 1, s3 - 2, st - 1, {s: [3, 2, 1, 0], want: ['smithy']});
  Z.block(s4 + 2, lN + 1, Cu, st - 1, {s: [3, 0, 1, 2]});
  Z.block(s3 - q(3), lN - 10, s4 + q(3), lN - 1, {s: [0, 0, 3, 0], alley: 0});
  Z.stalls(sq[0] + 1.5, sq[1] + 3.5, sq[2] - 1, sq[3] - 0.5, q(6));
  Z.well(mu - 2, st + 1.8);
  Z.cargo(qa + 3, qb - 3, wv + 0.2, vs - 1.6, bs ? 6 : scn ? 9 : 6);
  {
    const cr = Z.R_('cranes');
    for (let j = 0; j < (scn ? 2 : 1); j++) {
      const u = mu + (j ? -1 : 1) * q(8 + 5 * cr());
      if (u > qa + 2 && u < qb - 2) Z.crane(u, vs - 1.1, 2, 3.2);
    }
  }
  Z.box = [-Cu, lN - 9, Cu, wv];
  return {beach: !!bs, church: !!Z.ch, moot: !!Z.mt};
};
PLANS.quay = PLANS.harbour;
// Where a river meets the sea: a quay on each bank and one bridge between them, boats moored in the stream.
PLANS.river = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    b = (Z.base = 2),
    vs = Math.min(V - 8, q(7 + 4 * r())),
    Cu = Math.min(U - 2, q(34)),
    ur = q(-10 + 20 * r()),
    hw = 3.4 + 1.4 * r(),
    c = v => ur + 0.5 + (vn(v * 0.05, 4, Z.sd + 826) - 0.5) * q(12) * sm(0, 18, -v - 6),
    v0 = -q(7) + 0.5,
    bank = 3,
    f = u => vs + (vn(u * 0.07, 3, Z.sd + 825) - 0.5) * 3 * sm(q(18), q(26), Math.abs(u - ur)),
    lN = -q(21);
  Z.ground((u, v, g) =>
    Math.max(
      1,
      b +
        (g - b) * sm(1, 1.5, Math.max(Math.abs(u) / (Cu + 3), -v / q(28))) * (v < vs - 4 ? 1 : 0) +
        cl(hgt(2), 2, 4) * sm(q(15), q(30), Math.abs(u - ur)) * (v < vs - 8 ? 1 : 0)
    )
  );
  Z.sea(f, 4, b, ur - q(20), ur + q(20));
  Z.river(c, v => (v > -q(14) ? hw : hw * (1 - 0.35 * sm(-q(14), -q(24), v))), {
    lv: () => b - 1,
    edge: 1,
    v0: -V - 2,
    v1: vs
  });
  // stone banks as far up as the bridge and a little beyond
  for (let v = -q(13); v < vs; v++)
    for (const sg of [-1, 1]) {
      const u0 = c(v) + sg * hw;
      for (let j = 0; j < bank + 1; j++) {
        const i = Z.at(Math.floor(u0 + sg * (j + 0.1)), v);
        if (i < 0 || S.t[i] === WATER || Z.built[i]) continue;
        S.t[i] = STONE;
        S.e[i] = b;
        S.r[i] = 0;
        Z.res[i] = 1;
        Z.keep(i);
        if (!j || D.some(([a, d]) => S.t[i + a + d * W] === WATER)) S.c[i] |= C_REVET;
      }
    }
  // further up the banks are earth, and slope down to the water
  Z.each(-U, -V, U, -q(13), i => {
    if (S.t[i] === WATER) return;
    let w = 99;
    for (const [dx, dy] of D) {
      const j = i + dx + dy * W;
      if (S.t[j] === WATER) w = Math.min(w, S.e[j]);
    }
    if (w < 99) S.e[i] = Math.min(S.e[i], w + 2);
  });
  const w0 = Math.round(ur - hw - bank - 1),
    e0 = Math.round(ur + hw + bank + 1),
    sd2 = r() < 0.5 ? -1 : 1,
    sq = sd2 > 0 ? [e0, -q(12), e0 + q(11), -q(2)] : [w0 - q(11), -q(12), w0, -q(2)];
  Z.square(...sq, 's');
  const M0 = Z.bend(v0, 1.6, 0.15),
    M = (Z.mv = u => v0 + (M0(u) - v0) * sm(9, 16, Math.abs(u - ur)));
  Z.mv0 = v0;
  Z.street(Z.line(-Cu, Cu), 3, 's');
  const lw = w0 - q(13),
    le = e0 + q(13);
  for (const [x, o] of [
    [lw, -1],
    [le, 1]
  ]) {
    Z.street(
      [
        [x, vs - 4],
        [x, lN]
      ],
      2,
      'd'
    );
    Z.street(Z.trek(x, lN, o * 0.2, -1, o < 0 ? 'north' : 'upper'), 2, 'd');
  }
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), 3, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), 3, 'd');
  Z.street(
    [
      [ur - q(18), vs - 1.5],
      [Math.floor(c(vs - 1) - hw - 0.5), vs - 1.5]
    ],
    2,
    's'
  );
  Z.street(
    [
      [Math.ceil(c(vs - 1) + hw + 0.5), vs - 1.5],
      [ur + q(18), vs - 1.5]
    ],
    2,
    's'
  );
  // upstream, planks for those who would rather not be seen on the bridge
  {
    const fv = -q(18);
    Z.street(
      [
        [lw, fv],
        [c(fv) - hw - 2, fv],
        [c(fv) + hw + 2, fv],
        [le, fv]
      ],
      1,
      't',
      {br: 1}
    );
  }
  const br = Z.R_('boats');
  for (let j = 0; j < 9; j++) {
    const sg = j % 2 ? 1 : -1,
      v = vs - 2 - j * 2.4;
    if (Math.abs(v - v0) < 4) continue;
    Z.boat(br, c(v) + sg * (hw - 1.1 - (br() < 0.3 ? 1.2 : 0)), v, 1, 0.95 + 0.3 * br());
  }
  for (let j = 0; j < 6; j++) Z.boat(br, ur + (br() - 0.5) * q(34), vs + 1.2, 0, 1 + 0.3 * br());
  for (const sg of [-1, 1]) {
    const u = Math.round(ur + sg * q(11 + 3 * br())),
      len = Math.min(V - vs - 2, q(9));
    if (len > 3) Z.pier(u, vs - 1, len, 2, b, {tee: br() < 0.4 && vs + len + 3 < V});
  }
  // warehouses along both banks, backs to the lanes; the customs tower stands at the bridge end
  Z.tower(sd2 > 0 ? w0 - 1.5 : e0 + 1.5, v0 - 5.5, 12, 2);
  const wk = {kinds: ['store', 'store', 'barn'], gap: (z, R) => 1 + Math.floor(R() * 2), dmax: 9, z: () => 1};
  for (const [f0, n] of [
    [w0 - 1, -1],
    [e0, 1]
  ]) {
    for (const w of [
      ...Z.row({ax: 'v', a: Math.ceil(v0) + 2, b: vs - 4, f0, n, ...wk, want: n === sd2 ? [] : ['tavern']}),
      ...Z.row({ax: 'v', a: Math.floor(v0) - 3, b: -q(17), f0, n, ...wk})
    ])
      w.ny = 1;
  }
  for (const [a, b2] of [
    [lw + 2, w0],
    [lw - 1, -Cu],
    [e0, le - 1],
    [le + 2, Cu]
  ])
    for (const w of Z.row({ax: 'u', a, b: b2, f0: vs - 5, n: -1, ...wk, kinds: ['store', 'shop', 'tavern', 'house']}))
      w.ny = 1;
  Z.ch = Z.churchAt(q(16), true, [-Cu, lN - 6, Cu, vs - 6]);
  Z.quart = (u, v) => ((u - ur) * sd2 > 0 ? 'rich' : 'poor');
  const p0 = Math.round(v0);
  Z.row({ax: 'u', a: sq[0], b: sq[2], f0: sq[1] - 1, n: -1, dmax: 6, z: () => 0.4, want: ['shop']});
  Z.block(sd2 > 0 ? sq[2] : lw + 2, lN, sd2 > 0 ? le - 1 : sq[0], p0 - 2, {
    s: [0, sd2 > 0 ? 2 : 2, 1, 2],
    want: ['shop']
  });
  Z.block(sd2 > 0 ? lw + 2 : e0, p0 - 12, sd2 > 0 ? w0 : le - 1, p0 - 1, {s: [0, 2, 1, 2], want: ['shop', 'guard']});
  Z.block(lw + 2, p0 + 2, w0 - 7, vs - 13, {s: [1, 0, 0, 0], alley: 0});
  Z.block(e0 + 7, p0 + 2, le - 1, vs - 13, {s: [1, 0, 0, 0], alley: 0});
  Z.block(-Cu, p0 - 11, lw - 1, p0 - 1, {s: [0, 2, 1, 0], want: ['smithy']});
  Z.block(le + 2, p0 - 11, Cu, p0 - 1, {s: [0, 0, 1, 2], want: ['store']});
  Z.block(-Cu, p0 + 2, lw - 1, p0 + 12, {s: [1, 2, 0, 0]});
  Z.block(le + 2, p0 + 2, Cu, p0 + 12, {s: [1, 0, 0, 2]});
  Z.stalls(sq[0] + 1.5, sq[1] + 1, sq[2] - 1.5, v0 - 2, q(4));
  Z.well((sq[0] + sq[2]) / 2, v0 + 3.2);
  Z.cargo(ur - q(17), w0 - 2, vs - 4, vs - 2.4, 3);
  Z.cargo(e0 + 2, ur + q(17), vs - 4, vs - 2.4, 3);
  for (const sg of [-1, 1]) Z.crane(sg < 0 ? w0 + 1.6 : e0 - 1.6, vs - 7, sg < 0 ? 1 : 3, 3);
  Z.box = [-Cu, lN, Cu, vs - 4];
  return {church: !!Z.ch, moot: !!Z.mt};
};
// A stone breakwater curls round the moorings; whoever holds the watch-house at its tip holds the way in by water.
PLANS.basin = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    b = (Z.base = 2),
    vs = Math.max(-V + 22, -q(3 + 2 * r())),
    Cu = Math.min(U - 2, q(34)),
    mu = q(-9 + 18 * r()),
    sg = r() < 0.5 ? -1 : 1,
    f = u => vs + (vn(u * 0.06, 3, Z.sd + 825) - 0.5) * 5 * sm(q(20), q(27), Math.abs(u - mu)),
    x0 = mu - sg * q(20),
    dp = Math.min(V - vs - 4, q(21)),
    wv = vs - 4,
    st = wv - 9.5;
  Z.ground((u, v, g) =>
    Math.max(
      1,
      b +
        (g - b) * sm(1, 1.5, Math.max(Math.abs(u) / (Cu + 3), -v / V)) * (v < wv ? 1 : 0) +
        cl(hgt(2), 2, 4) * sm(wv - 2, wv - 18, v)
    )
  );
  Z.sea(f, 4, b, mu - q(21), mu + q(21));
  // the mole: out from one end of the quay, round the bend, and along the front to the harbour mouth
  const pts = [
    [x0, vs - 1],
    [x0, vs + dp * 0.45]
  ];
  for (let j = 1; j <= 6; j++) {
    const a = ((j / 6) * Math.PI) / 2;
    pts.push([x0 + sg * (1 - Math.cos(a)) * dp * 0.5, vs + dp * 0.45 + Math.sin(a) * dp * 0.5]);
  }
  const tip = [mu + sg * q(8), vs + dp * 0.95];
  pts.push(tip);
  const mole = new Set();
  for (let j = 0; j + 1 < pts.length; j++) {
    const [a, b2] = pts[j],
      [c, d] = pts[j + 1],
      n = Math.ceil(Math.hypot(c - a, d - b2) * 3);
    for (let m = 0; m <= n; m++) {
      const u = a + ((c - a) * m) / n,
        v = b2 + ((d - b2) * m) / n,
        R = 1.62;
      for (let y = -3; y <= 3; y++)
        for (let x = -3; x <= 3; x++) {
          const i = Z.at(Math.floor(u + x), Math.floor(v + y)),
            dd = Math.hypot(Math.floor(u + x) + 0.5 - u, Math.floor(v + y) + 0.5 - v);
          if (i < 0 || S.t[i] !== WATER) continue;
          if (dd <= R) mole.add(i);
        }
    }
  }
  for (const i of mole) {
    S.t[i] = STONE;
    S.e[i] = b + 1;
    S.r[i] = 0;
    S.c[i] |= C_REVET;
    Z.res[i] = 1;
    Z.keep(i);
  }
  // the sea side is heaped with boulders
  const mr = Z.R_('mole');
  for (const i of mole)
    for (const [dx, dy] of D) {
      const j = i + dx + dy * W;
      if (S.t[j] !== WATER) continue;
      const [u, v] = Z.loc((j % W) + 0.5, ((j / W) | 0) + 0.5),
        inn =
          (u - x0) * sg > 1 &&
          v <
            vs +
              dp * 0.45 +
              Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - ((u - x0) * sg) / (dp * 0.5)), 2))) * dp * 0.5;
      if (inn) continue;
      S.t[j] = STONE;
      S.e[j] = b - 1;
      S.r[j] = R_ROCKS;
      Z.res[j] = 1;
      Z.keep(j);
      if (mr() < 0.5) Z.put(mr, 'r', u, v, {s: 0.8 + 0.7 * mr(), lap: 1});
    }
  {
    const [x, y] = Z.P(...tip);
    for (let v = -3; v < 4; v++)
      for (let u = -3; u < 4; u++)
        if (Math.hypot(u + 0.5, v + 0.5) < 3.5) {
          const i = Z.at(Math.round(tip[0]) + u, Math.round(tip[1]) + v);
          if (i >= 0) {
            S.t[i] = STONE;
            S.e[i] = b + 1;
            S.r[i] = 0;
            S.c[i] |= C_REVET;
            S.f[i] = 0;
            Z.res[i] = 1;
            Z.keep(i);
          }
        }
    loneTower(x, y, 12, 6, ...Z.dir(sg > 0 ? 3 : 1));
  }
  // a short arm from the other end leaves a mouth between
  {
    const x1 = mu + sg * q(20),
      u1 = Math.round(x1 - 1),
      len = Math.round(dp * 0.62);
    for (let v = 0; v < len; v++)
      for (let a = 0; a < 3; a++) {
        const i = Z.at(u1 + a, vs - 1 + v);
        if (i >= 0 && S.t[i] === WATER) {
          S.t[i] = STONE;
          S.e[i] = b + 1;
          S.c[i] |= C_REVET;
          S.r[i] = 0;
          Z.res[i] = 1;
          Z.keep(i);
        }
      }
    Z.put(mr, 'N', u1 + 1.5, vs + len - 2.2, {s: 1.1});
    Z.put(mr, 'X', u1 + 0.8, vs + len * 0.5, {s: 0.85, a: 1});
    Z.put(mr, 'B', u1 + 1.7, vs + len * 0.52, {s: 0.85});
  }
  // moorings inside: two jetties, boats in rows
  for (const o of [-0.32, 0.3]) Z.pier(Math.round(mu + q(20) * o), vs - 1, Math.round(dp * 0.42), 2, b, {});
  for (let j = 0; j < 14; j++)
    Z.boat(mr, mu - q(16) + q(32) * mr(), vs + 2.5 + (dp * 0.72 - 3) * mr(), 1, 0.95 + 0.4 * mr());
  // the town front
  const sq = [mu - q(5), Math.floor(st) - 1, mu + q(6), wv];
  Z.square(...sq, 's');
  const M = Z.bend(st, 1.4, 0.08);
  Z.mv0 = st;
  const s1 = sq[0] - 1,
    s2 = sq[2] + 1,
    s3 = s1 - q(12),
    s4 = s2 + q(12),
    bk = Math.floor(st) - q(11);
  Z.street(Z.line(-Cu, Cu), 3, 's');
  for (const u of [s1, s2, s3, s4])
    Z.street(
      [
        [u, M(u)],
        [u, wv + 1]
      ],
      2,
      's'
    );
  Z.street(
    [
      [mu - q(19), vs - 1.5],
      [mu + q(19), vs - 1.5]
    ],
    2,
    's'
  );
  for (const u of [s3 - 1, s4 + 1])
    Z.street(
      [
        [u, M(u)],
        [u, bk]
      ],
      2,
      'd'
    );
  Z.street(Z.trek(s3 - 1, bk, -0.2, -1, 'north'), 2, 'd');
  Z.street(Z.trek(s4 + 1, bk, 0.2, -1, 'upper'), 2, 'd');
  Z.street(Z.trek(-Cu, M(-Cu), -1, 0, 'west'), 3, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, 0, 'east'), 3, 'd');
  const wk = {kinds: ['store', 'store', 'shop'], gap: (z, R) => 1 + Math.floor(R() * 2), dmax: 8, z: () => 1};
  for (const [a, b2, w] of [
    [sq[2] + 3, s4, ['tavern']],
    [s4 + 2, Cu, []],
    [sq[0] - 3, s3 + 1, []],
    [s3 - 1, -Cu, []]
  ])
    for (const x of Z.row({ax: 'u', a, b: b2, f0: wv - 1, n: -1, ...wk, want: w})) x.ny = 1;
  const s0 = Math.floor(st) - 1;
  Z.ch = Z.churchAt(q(14), true, [-Cu, bk - 6, Cu, s0]);
  Z.block(s3 + 1, bk, s4, s0, {s: [0, 2, 1, 2], want: ['shop', 'manor', 'shop', 'guard'], d: 9});
  Z.block(-Cu, bk, s3 - 2, s0, {s: [0, 2, 1, 0], want: ['smithy']});
  Z.block(s4 + 2, bk, Cu, s0, {s: [0, 0, 1, 2], want: ['store']});
  Z.stalls(sq[0] + 1.5, sq[1] + 3.5, sq[2] - 1, sq[3] - 0.5, q(5));
  Z.well(mu, st + 2);
  Z.cargo(mu - q(18), mu + q(18), wv + 0.2, vs - 1.6, 8);
  Z.crane(mu + q(11), vs - 1.1, 2, 3.2);
  Z.box = [-Cu, bk, Cu, wv];
  return {church: !!Z.ch, moot: !!Z.mt};
};
// A narrow quay under a cliff, warehouses at its foot, the rest of the town on the level above.
PLANS.cliff = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    b = (Z.base = 2),
    vs = Math.min(V - 8, q(5 + 3 * r())),
    Cu = Math.min(U - 2, q(34)),
    wv = vs - 4,
    lip = wv - 10,
    T = cl(hgt(5), 5, 10),
    f = u => vs + (vn(u * 0.05, 3, Z.sd + 825) - 0.5) * 2 * sm(Cu - 6, Cu + 4, Math.abs(u)),
    st = lip - 5,
    rp = r() < 0.5 ? -1 : 1,
    mu = q(-10 + 20 * r()),
    bch = r() < 0.65,
    qe = bch ? -rp * q(4 + 10 * r()) : -rp * Cu,
    qa = Math.min(qe, rp * Cu),
    qb = Math.max(qe, rp * Cu);
  Z.hill = 1;
  // the cliff runs right across but for one end, where a long ramp was cut for carts
  Z.ground((u, v, g) => {
    const n = (vn(u * 0.12, 4, Z.sd + 827) - 0.5) * 2.4,
      e = Math.abs(u) > Cu + 1 ? (vn(u * 0.2, 8, Z.sd + 828) - 0.5) * 5 : 0,
      up = v + n * sm(q(9), q(14), Math.abs(u - mu)) + e < lip,
      a = (u * rp - (Cu - q(17))) / q(14),
      ramp = v >= lip && v < lip + 4 && a > 0 && a <= 1.15 ? Math.min(T, Math.round(T * Math.min(1, a))) : 0;
    return up ? b + T + (g - b) * sm(1, 1.5, Math.max(Math.abs(u) / (Cu + 3), -v / (V + 4))) * 0.6 : b + ramp;
  });
  Z.sea(f, 4, b, qa - 1, qb + 1);
  const eU = b + T;
  if (bch) Z.beach(-rp * (Cu + 4), qe - rp, f);
  Z.each(-U, lip, U, lip + 4, (i, u) => {
    if (u * rp > Cu - q(3) - 0.1) {
      S.e[i] = eU;
    }
  });
  const sq = [mu - q(6), lip - 9, mu + q(7), lip - 1];
  Z.square(...sq, 's');
  const M = Z.bend(st, 1.2, 0.05);
  Z.mv0 = st;
  Z.street(Z.line(-Cu, Cu), 3, 's');
  Z.street(
    [
      [qa, vs - 1.5],
      [qb, vs - 1.5]
    ],
    2,
    's'
  );
  const ra = rp * (Cu - q(18));
  Z.street(
    [
      [ra, vs - 2],
      [ra, lip + 2],
      [rp * (Cu - q(3)), lip + 2],
      [rp * (Cu - 1), M(rp * (Cu - 1))]
    ],
    3,
    'd'
  );
  // stairs down from the square, and a narrower flight along the rock further off
  const a1 = mu + q(1),
    a2 = cl(mu - rp * q(13 + 8 * r()), -Cu + 3, Cu - 3);
  Z.street(
    [
      [a1, lip - 2],
      [a1, wv + 1]
    ],
    3,
    's'
  );
  Z.street(
    [
      [a2, M(a2)],
      [a2, wv + 1]
    ],
    2,
    's'
  );
  const bk = Math.floor(st) - q(13);
  Z.street(
    [
      [mu - q(8), M(mu - q(8))],
      [mu - q(9), bk]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [mu + q(9), M(mu + q(9))],
      [mu + q(10), bk]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(mu - q(9), bk, -0.2, -1, 'north'), 2, 'd');
  Z.street(Z.trek(mu + q(10), bk, 0.2, -1, 'upper'), 2, 'd');
  Z.street(Z.trek(-Cu, M(-Cu), -1, -0.1, 'west'), 3, 'd');
  Z.street(Z.trek(Cu, M(Cu), 1, -0.1, 'east'), 3, 'd');
  const pr = Z.R_('piers');
  for (const o of bch ? [0.25, 0.72] : [0.2, 0.52, 0.82]) {
    const u = Math.round(qa + (qb - qa) * o + (pr() - 0.5) * 6),
      len = Math.min(V - vs - 2, q(8 + 4 * pr()));
    if (len > 3) Z.pier(u, vs - 1, len, 2, b, {tee: pr() < 0.35 && vs + len + 3 < V});
  }
  for (let j = 0; j < 6; j++) Z.boat(pr, qa + (qb - qa) * pr(), vs + 1.2, 0, 0.95 + 0.3 * pr());
  const wk = {kinds: ['store', 'store', 'store', 'barn'], gap: (z, R) => 1 + Math.floor(R() * 2), dmax: 8, z: () => 1};
  let first = ['tavern'];
  for (const [a, b2] of [
    [a1 + 3, Math.min(Cu, qb + (rp < 0 ? q(7) : 0))],
    [a1 - 3, Math.max(-Cu, qa - (rp > 0 ? q(7) : 0))]
  ])
    if ((b2 - a) * (a > a1 ? 1 : -1) > 6)
      for (const x of Z.row({ax: 'u', a, b: b2, f0: wv - 1, n: -1, ...wk, want: first})) x.ny = 1;
  // a low wall along the edge above, and the crane that lifts cargo between the levels
  const cu = mu + rp * q(5);
  Z.each(-Cu, lip - 3, Cu, lip + 2, (i, u, v) => {
    const j = Z.at(u, v + 1);
    if (j >= 0 && S.e[i] - S.e[j] >= CLF && !(S.c[i] & C_PATH) && Math.abs(u - cu) > 1.5) Z.edge(u, v, 2, 3);
  });
  Z.crane(cu, lip - 1.2, 2, 3.4);
  Z.ch = Z.churchAt(q(15), true, [-Cu, bk - 8, Cu, Math.floor(st) - 1]);
  Z.quart = (u, v) => (v < st - 9 ? 'poor' : 'rich');
  const s0 = Math.floor(st) - 1;
  Z.block(mu - q(7), bk, mu + q(9), s0 - 3, {s: [0, 2, 1, 2], want: ['manor', 'shop', 'shop'], d: 9});
  Z.block(-Cu, bk, mu - q(9) - 1, s0, {s: [0, 2, 1, 0], want: ['smithy', 'shop']});
  Z.block(mu + q(10) + 1, bk, Cu, s0, {s: [0, 0, 1, 2], want: ['shop', 'guard']});
  for (const [a, b2] of [
    [sq[2], Cu],
    [sq[0], -Cu]
  ])
    Z.row({
      ax: 'u',
      a,
      b: b2,
      f0: Math.floor(st) + 2,
      n: 1,
      dmax: Math.max(4, lip - Math.floor(st) - 3),
      kinds: ['cottage', 'house'],
      z: () => 1.2
    });
  Z.stalls(sq[0] + 1, sq[1] + 1, sq[2] - 1, st - 1.5, q(4));
  Z.well(mu - 3, lip - 3);
  Z.cargo(qa + 3, qb - 3, wv + 0.2, vs - 1.6, bch ? 5 : 8);
  Z.box = [-Cu, bk, Cu, lip - 1];
  return {beach: bch, church: !!Z.ch, moot: !!Z.mt};
};
// ----- a crossroads in open country -----
// a few houses where roads meet: rows are short, gardens big, fields come close
const crossHouses = (Z, l) => {
  for (const [ax, a, b, f0, n, max, want] of l)
    Z.row({ax, a, b, f0, n, max, want: want || [], z: () => 1.4, gap: (z, r) => 2 + Math.floor(r() * 3)});
};
PLANS.four = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    Cu = Math.min(U - 3, q(24)),
    Cv = Math.min(V - 3, q(20)),
    sq = [-4, -4, 5, 5];
  stSite(Z, Cu, Cv, 'v', -1, []);
  Z.square(...sq, 'd', (u, v) => Math.hypot(u - 0.5, v - 0.5) < 4.6);
  Z.bend(0, 2.6, 0.28);
  Z.mv0 = 0;
  Z.street(Z.trek(-3, 0, -1, 0, 'west'), 2, 'd');
  Z.street(Z.trek(3, 0, 1, 0, 'east'), 2, 'd');
  const b1 = (r() - 0.5) * q(22),
    b2 = (r() - 0.5) * q(22);
  Z.street(
    [
      [-3, 0],
      [3, 0]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [0, 3],
      [0, -3],
      [b1 * 0.4, -9],
      [b1, -Cv + 4]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [0, 3],
      [b2 * 0.4, 9],
      [b2, Cv - 4]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(b1, -Cv + 4, 0, -1, 'north'), 2, 'd');
  Z.street(Z.trek(b2, Cv - 4, 0, 1, 'south'), 2, 'd');
  // a path cuts the corner behind the inn, and another behind the smithy
  const si = r() < 0.5 ? -1 : 1;
  Z.street(
    [
      [-q(15), 0],
      [-q(13), si * q(12)],
      [(si < 0 ? b1 : b2) * 0.8, si * q(15)]
    ],
    1,
    't'
  );
  Z.street(
    [
      [q(14), 0],
      [q(12), -si * q(11)],
      [(si < 0 ? b2 : b1) * 0.8, -si * q(14)]
    ],
    1,
    't'
  );
  const inn = Z.innAt([5, si * 2], [-q(3), si < 0 ? -Cv : 1, Cu, si < 0 ? 0 : Cv], {fs: si < 0 ? 2 : 0});
  crossHouses(Z, [
    ['u', -3, -Cu, si < 0 ? 1 : -2, si < 0 ? 1 : -1, 2, ['smithy']],
    ['u', 4, Cu, si < 0 ? 1 : -2, si < 0 ? 1 : -1, 2],
    ['u', -3, -Cu, si < 0 ? -2 : 1, si, 1, ['farm']],
    ['v', -4, -Cv, 1, 1, 1]
  ]);
  // the crossing itself: a stone cross or a gibbet's stump to stand by, a trough, a cart drawn up
  const p = Z.R_('cross');
  Z.put(p, 'Q', -3.1, si * -2.9, {s: 1.1, v: 0});
  Z.well(3.4, si * 3.2);
  Z.put(p, 'C', -2.9, si * 3.3, {s: 0.95, a: p() * 6});
  Z.put(p, 'l', 3.2, -si * 3.1, {s: 0.9, ...(([x1, y1]) => ({x1, y1}))(Z.P(5.4, -si * 3.6))});
  Z.hedge(
    [
      [-6, -si * 2],
      [-q(13), -si * 2.2]
    ],
    0.1
  );
  Z.hedge(
    [
      [6.5, -si * 1.9],
      [q(12), -si * 2.1]
    ],
    0.1
  );
  Z.hedge(
    [
      [-2.2, si * 6],
      [-2.4 + b2 * 0.2, si * q(12)]
    ],
    0.1
  );
  Z.ch = Z.churchAt(q(12), true, [-Cu, -Cv, Cu, Cv]);
  Z.box = [-q(15), -q(12), q(15), q(12)];
  return {inn: !!inn, church: !!Z.ch, moot: !!Z.mt};
};
// Two roads come in at different places: nobody can see straight through, and the stretch between them is where it happens.
PLANS.stagger = Z => {
  const {U, V, k, r} = Z,
    q = n => Math.round(n * k),
    Cu = Math.min(U - 3, q(27)),
    Cv = Math.min(V - 3, q(20)),
    g0 = q(4 + 7 * r()),
    nu = -Math.round(g0),
    su = Math.round(g0 + q(-1 + 3 * r())),
    sq = [nu - 2, -3, su + 3, 4];
  stSite(Z, Cu, Cv, 'v', -1, []);
  Z.square(...sq, 'd', (u, v) => v > -2.2 + Math.sin(u) * 0.3 && v < 2.4);
  Z.bend(0, 1, 0.1);
  Z.mv0 = 0;
  Z.street(
    [
      [nu - 1, 0],
      [su + 1, 0]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(nu - 1, 0, -1, -0.35, 'west', 0.4), 2, 'd');
  Z.street(Z.trek(su + 1, 0, 1, 0.35, 'east', 0.4), 2, 'd');
  const a1 = nu + (r() - 0.5) * q(22),
    a2 = su - (r() - 0.5) * q(22);
  Z.street(
    [
      [nu, 0],
      [nu, -6],
      [a1, -Cv + 4]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [su, 0],
      [su, 6],
      [a2, Cv - 4]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(a1, -Cv + 4, 0, -1, 'north'), 2, 'd');
  Z.street(Z.trek(a2, Cv - 4, 0, 1, 'south'), 2, 'd');
  // behind each side a path joins road to road
  Z.street(
    [
      [a1 + 1, -q(13)],
      [q(3), -q(14)],
      [su + q(5), -q(9)],
      [su + q(8), 1.5]
    ],
    1,
    't'
  );
  Z.street(
    [
      [a2 - 1, q(13)],
      [-q(3), q(14)],
      [nu - q(5), q(9)],
      [nu - q(8), -1.5]
    ],
    1,
    't'
  );
  const inn = Z.innAt([0, -2], [nu + 1, -q(13), su + q(6), -1], {fs: 2});
  Z.ch = Z.churchAt(
    q(11),
    true,
    [
      [nu - q(4), 1, su - 1, q(14)],
      [su + 2, -q(15), Cu, -1],
      [-Cu, 1, nu - 2, q(15)],
      [-Cu, -q(15), su + 3, q(15)]
    ][Math.floor(r() * 4)]
  );
  crossHouses(Z, [
    ['u', su + 2, Cu, -2, -1, 2, ['smithy']],
    ['u', nu - 3, -Cu, 1, 1, 2, ['farm']],
    ['u', nu - 3, -Cu, -2, -1, 1],
    ['u', su + 3, Cu, 2, 1, 2],
    ['v', -4, -Cv, nu + 1, 1, 1]
  ]);
  const p = Z.R_('cross');
  Z.put(p, 'Q', nu - 1.8, 2.6, {s: 0.95, v: 0});
  Z.well(1.5, 2.7);
  Z.put(p, 'C', su - 2.5, -1.6, {s: 0.95, a: p() * 6});
  Z.hedge(
    [
      [nu - 2, -3],
      [a1 - 2.4, -q(12)]
    ],
    0.08
  );
  Z.hedge(
    [
      [su + 2, 3],
      [a2 + 2.6, q(12)]
    ],
    0.08
  );
  Z.hedge(
    [
      [nu + 3, 2.8],
      [su - 3, 2.9]
    ],
    0.25
  );
  Z.box = [nu - q(8), -q(11), su + q(8), q(11)];
  return {inn: !!inn, church: !!Z.ch, moot: !!Z.mt};
};
// The main road forks. The toll house bars it just before; a path through the wood goes round.
PLANS.fork = Z => {
  const {U, V, k, r, L} = Z,
    q = n => Math.round(n * k),
    Cu = Math.min(U - 3, q(26)),
    Cv = Math.min(V - 3, q(20)),
    fu = q(8),
    tu = -q(6),
    sg = r() < 0.5 ? -1 : 1;
  stSite(Z, Cu, Cv, 'v', -1, []);
  Z.square(
    fu - 4,
    -4,
    fu + 6,
    5,
    'd',
    (u, v) => Math.abs(v - 0.5) < (u - fu + 5) * 0.55 && Math.hypot(u - fu - 0.5, v - 0.5) < 5.4
  );
  Z.bend(0, 1, 0);
  Z.mv0 = 0;
  Z.street(
    [
      [fu, 0],
      [tu - 6, 0]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(tu - 6, 0, -1, 0, 'west', 0.5), 2, 'd');
  const e1 = [
      [fu, 0],
      [fu + 6, -sg * 3],
      [fu + q(13), -sg * q(9)]
    ],
    e2 = [
      [fu, 0],
      [fu + 6, sg * 3],
      [fu + q(13), sg * q(8)]
    ];
  Z.street(e1, 2, 'd');
  Z.street(e2, 2, 'd');
  Z.street(Z.trek(...e1[2], 1, -sg * 0.55, 'upper', 0.4), 2, 'd');
  Z.street(Z.trek(...e2[2], 1, sg * 0.45, 'lower', 0.4), 2, 'd');
  // the way round: off the road well back, through the trees, out below the fork; and a drovers' track on the other side
  const w0 = -q(26),
    wy = sg * q(12);
  Z.street(
    [
      [w0, 1],
      [w0 + q(6), wy * 0.7],
      [tu, wy],
      [fu + q(4), wy * 1.05],
      [fu + q(13), sg * q(8)]
    ],
    1,
    't'
  );
  Z.street(
    [
      [w0 + q(5), -1],
      [w0 + q(9), -sg * q(8)],
      [tu + 2, -sg * q(12)],
      [fu + q(6), -sg * q(12)],
      [fu + q(13), -sg * q(9)]
    ],
    1,
    't'
  );
  // the toll house: a tower on one side of the road, the keeper's house on the other, a gate between
  const tw = Z.tower(tu, -sg * 3.4 + 0.5, 12, 1);
  const h0 = sg > 0 ? 1 : -7,
    hs = Z.room(tu - 4, h0, 8, 6, sg > 0 ? 0 : 2, 1)
      ? Z.bld('guard', tu - 4, h0, 8, 6, sg > 0 ? 0 : 2, {n: 'Toll house'})
      : null;
  if (hs) hs.ny = 1;
  for (const v of [-1, 0]) {
    Z.edge(tu, v, 1, v ? 6 : 14);
  }
  for (let j = 0; j < q(9); j++) if (j > 5) Z.edge(tu, -sg * (j + 1) - (sg > 0 ? 0 : 1) + (sg > 0 ? 0 : 1), 1, 131);
  for (let j = 7; j < 7 + q(3); j++) Z.edge(tu, sg * j - (sg > 0 ? 0 : 1), 1, 131);
  Z.moot(q(11), [tu - q(12), sg > 0 ? -Cv : 3, tu + q(8), sg > 0 ? -2 : Cv]);
  const inn = Z.innAt([tu + 9, -sg], [tu + 2, sg > 0 ? -Cv : 1, fu + 5, sg > 0 ? 0 : Cv], {fs: sg > 0 ? 2 : 0});
  crossHouses(Z, [
    ['u', tu - 7, -Cu, sg > 0 ? -2 : 1, -sg, 2, ['smithy']],
    ['u', tu - 7, -Cu, sg > 0 ? 1 : -2, sg, 1, ['farm']],
    ['v', sg * 5, sg * q(9), fu + q(15), 1, 1]
  ]);
  // the wood the path goes through
  const p = Z.R_('wood');
  for (let j = 0, n = 0; j < 400 && n < q(46); j++) {
    const u = w0 + 4 + p() * (fu + q(8) - w0),
      v = wy + sg * (p() * q(13) - q(4.5)),
      i = Z.at(Math.floor(u), Math.floor(v));
    if (i < 0 || Z.res[i] || Z.built[i] || S.c[i] & C_PATH || vn(u * 0.14, v * 0.14, Z.sd + 829) < 0.33) continue;
    let ok = 1;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const j2 = Z.at(Math.floor(u) + a, Math.floor(v) + b);
        if (j2 < 0 || Z.built[j2] || S.c[j2] & C_ROAD) ok = 0;
      }
    if (ok && Z.put(p, 't', u, v, {s: 1 + 0.7 * p()})) n++;
    else if (ok && p() < 0.3) S.r[i] = R_BUSH;
  }
  Z.put(p, 'Q', fu + 4.2, 0.6, {s: 1, v: 0});
  Z.well(fu - 2.5, -sg * 3.4);
  Z.put(p, 'C', tu - 4.6, -sg * 1.6, {s: 0.95, a: p() * 6});
  Z.put(p, 'C', tu - 8, sg * 1.8, {s: 0.95, a: p() * 6});
  Z.put(p, 'X', tu + 1.8, sg * -1.8, {s: 0.85, a: 1});
  L.main = {...(([x, y]) => ({x, y}))(Z.P(tu + 0.5, 0.5)), r: 3};
  Z.box = [-q(14), -q(9), fu + q(12), q(9)];
  return {inn: !!inn, tower: !!tw, moot: !!Z.mt};
};
// One road runs in a cutting worn deep over the years, and the other goes over it on a bridge: two levels to fight on.
PLANS.sunken = Z => {
  const {U, V, k, r, L} = Z,
    q = n => Math.round(n * k),
    Cu = Math.min(U - 3, q(26)),
    Cv = Math.min(V - 3, q(21)),
    D0 = cl(hgt(4), 4, 8),
    b = (Z.base = Math.max(Z.base, 3)),
    c = v => 0.5 + (vn(v * 0.05, 3, Z.sd + 830) - 0.5) * q(11) * sm(3, 16, Math.abs(v)),
    ln = q(19),
    dep = v => Math.round(D0 * sm(ln + 4, ln - 9, Math.abs(v)));
  stSite(Z, Cu, Cv, 'v', -1, []);
  const {e, t} = S;
  // the lane, its banks steep and bushy; by the bridge they are walled
  const low = [];
  for (let y = Z.RG[1]; y <= Z.RG[3]; y++)
    for (let x = Z.RG[0]; x <= Z.RG[2]; x++) {
      const i = y * W + x;
      if (S.l[i] || !inReg(x, y)) continue;
      const [u, v] = Z.loc(x + 0.5, y + 0.5),
        d = Math.abs(u - c(v)),
        z = dep(v),
        w = 2.1 + 0.8 * vn(x * 0.3, y * 0.3, Z.sd + 831) * sm(3, 6, Math.abs(v));
      if (d < w && z) {
        e[i] -= z;
        t[i] = DIRT;
        low.push(i);
        S.r[i] = 0;
        Z.keep(i);
        Z.res[i] = 2;
      } else if (d < w + 1.2 && z > 2 && Math.abs(v) > 3.5) {
        if (hash(x, y, Z.sd + 832) < 0.5) S.r[i] = hash(x, y, Z.sd + 833) < 0.6 ? R_BUSH : R_THORN;
        Z.res[i] = 2;
      } else if (d < w + 1 && Math.abs(v) <= 3.5) {
        S.c[i] |= C_REVET;
      }
    }
  const lo = new Set(low);
  Z.street(
    [
      [c(-ln), -ln],
      [c(-9), -9],
      [c(-2), -2]
    ],
    2,
    'd'
  );
  Z.street(
    [
      [c(2), 2],
      [c(9), 9],
      [c(ln), ln]
    ],
    2,
    'd'
  );
  Z.street(Z.trek(c(-ln), -ln, 0, -1, 'north'), 2, 'd');
  Z.street(Z.trek(c(ln), ln, 0, 1, 'south'), 2, 'd');
  const dk = [];
  Z.each(-6, -1, 7, 2, (i, u, v) => {
    if (lo.has(i)) dk.push(i);
  });
  Z.deck(dk, 2, b);
  Z.sq = [-4, -3, 5, 4];
  Z.bend(0.5, 1.2, 0.08);
  Z.mv0 = 0.5;
  Z.street(Z.line(-7, 7), 3, 'd');
  Z.street(Z.line(-19, -7), 2, 'd');
  Z.street(Z.line(7, 19), 2, 'd');
  for (const i of dk) {
    t[i] = STONE;
    S.f[i] = F_STONE;
  }
  Z.street(Z.trek(-19, Z.mv(-19), -1, 0, 'west'), 2, 'd');
  Z.street(Z.trek(19, Z.mv(19), 1, 0, 'east'), 2, 'd');
  // steps from road to lane on opposite corners, and further off a slip road each side for carts
  const st = (sg, sv) => {
      for (let a = 0; a < 14; a++) {
        const u = Math.floor(sg > 0 ? c(sv * 4) + a : c(sv * 4) - a),
          v = sv > 0 ? 4 : -5,
          i = Z.at(u, v),
          j = Z.at(u - sg, v);
        if (i >= 0 && j >= 0 && e[i] - e[j] >= CLF) {
          Z.street(
            [
              [u + 0.5 + sg * 3.5, v + 0.5],
              [u + 0.5 - sg * 0.6, v + 0.5]
            ],
            1,
            't'
          );
          const [dx, dy] = Z.dir(sg > 0 ? 1 : 3);
          for (const j2 of [j, Z.at(u - sg, v + (sv > 0 ? 1 : -1))]) {
            if (j2 < 0 || Math.abs(e[j2] - e[j]) > 1) continue;
            e[j2] = e[j];
            const s = {x: j2 % W, y: (j2 / W) | 0, d: sdir(dx, dy)};
            ST.push(s);
            GEN.st.push(s);
            S.r[j2] = 0;
            const i2 = j2 + dx + dy * W;
            e[i2] = e[i];
            S.r[i2] = 0;
            S.c[i2] |= C_TRAIL;
            Z.res[i2] = 1;
          }
          return;
        }
      }
    },
    o = r() < 0.5 ? -1 : 1;
  st(o, -1);
  st(-o, 1);
  {
    const sv = r() < 0.5 ? -1 : 1,
      v1 = sv * q(13),
      u1 = o * q(13);
    Z.street(
      [
        [u1, Z.mv(u1)],
        [u1 * 0.95, v1 * 0.6],
        [c(sv * (ln + 1)) + o * 3, sv * (ln - 1)],
        [c(sv * (ln + 3)), sv * (ln + 3)]
      ],
      2,
      'd'
    );
  }
  Z.street(
    [
      [-o * q(15), Z.mv(-o * q(15))],
      [-o * q(13), o * q(10)],
      [c(o * (ln + 2)) - o * 2.5, o * (ln + 1)]
    ],
    1,
    't'
  );
  L.main = {...(([x, y]) => ({x, y}))(Z.P(0.5, 0.5)), r: 2.6};
  Z.moot(q(10), o > 0 ? [-Cu, -Cv, -3, Cv] : [4, -Cv, Cu, Cv]);
  const inn = Z.innAt([o * 7, 0], [o > 0 ? 3 : -q(20), -q(16), o > 0 ? q(20) : -2, q(16)], {});
  crossHouses(Z, [
    ['u', -o * 5, -o * Cu, Math.floor(Z.mv(-o * 9)) - 2, -1, 2, ['smithy']],
    ['u', -o * 6, -o * Cu, Math.floor(Z.mv(-o * 9)) + 2, 1, 2, ['farm']],
    ['u', o * 8, o * Cu, Math.floor(Z.mv(o * 12)) - 2, -1, 1],
    ['u', o * 8, o * Cu, Math.floor(Z.mv(o * 12)) + 2, 1, 1]
  ]);
  const p = Z.R_('lane');
  for (let v = -ln + 3; v < ln - 2; v += 1.1)
    for (const sg of [-1, 1]) {
      if (Math.abs(v) < 5.5) continue;
      const u = c(v) + sg * (3.5 + p() * 0.8);
      if (p() < 0.2) Z.tree(p, u + sg, v, 1.1 + 0.5 * p());
      else if (p() < 0.45) Z.put(p, 'b', u, v, {s: 0.9 + 0.4 * p(), lap: 1});
    }
  for (const v of [-8.5, 7.5]) {
    Z.put(p, 'C', c(v) + (p() - 0.5), v, {s: 0.95, a: p() * 6, lap: 1});
  }
  Z.put(p, 'l', c(-13) - 1.5, -13, {s: 1, ...(([x1, y1]) => ({x1, y1}))(Z.P(c(-13) + 1.3, -12.2)), lap: 1});
  Z.put(p, 'r', c(12) + 1, 12, {s: 1.1, lap: 1});
  Z.well(o * 6.5, 2.8 * o);
  Z.box = [-q(12), -4, q(12), 5];
  return {inn: !!inn, moot: !!Z.mt};
};
// ===== build one =====
// plans that fit across the map as well as along it
const TURNS = {crossing: 1, crossroads: 1, mill: 1, four: 1, stagger: 1, fork: 1, sunken: 1};
// Plans that need more room than a part of a combined map or an outlined region may have give way to one that fits.
const ST_SMALL = {mill: 'crossroads', gate: 'market'};
// So do plans with a river, a sea or a hill of their own when the other scene of a blend has brought one (LAY.wet).
const ST_WET = (w, town) =>
  ['crossing', 'mill', 'mine', 'harbour'].includes(w) ? (town ? 'market' : 'crossroads') : w;
function settle(RG, sd, sc, o) {
  if (o.hill) sd = seedOf(sd, 'hill');
  const L = LAY,
    rm = stRoom(RG, L),
    w0 = layOf(sc),
    w1 = L.wet && !o.sea && !LAYF ? ST_WET(w0, o.town) : w0,
    why = Math.min(rm.rx, rm.ry) < 21 && !LAYF ? ST_SMALL[w1] || w1 : w1,
    {e} = S,
    Z = stParts(stKit(RG, sd, {...o, turn: TURNS[why] && rngOf(sd, 'set:turn')() < 0.5})),
    tier = tierN(),
    town = o.town;
  Z.why = why;
  Z.sc = sc;
  Z.hill = o.hill && hK() >= 0.13;
  Z.k = cl(Math.min(Math.max(Z.U0, Z.V0) / 39, Math.min(Z.U0, Z.V0) / 29), 0.5, 1.35) * [0, 0.86, 1, 1.1][tier];
  Z.r = Z.R_('plan');
  Z.walled =
    town &&
    tier === 3 &&
    Math.max(Z.U, Z.V) >= 30 &&
    Math.min(Z.U, Z.V) >= 22 &&
    ['market', 'crossing', 'crossroads', 'harbour'].includes(why);
  if (Z.walled) Z.k *= 0.88;
  Z.nh = Math.round([0, 6, 9, 12][tier] * cl(Z.k, 0.6, 1.3));
  Z.base = Math.max(2, e[cl(Math.round(L.cy), 0, H - 1) * W + cl(Math.round(L.cx), 0, W - 1)]);
  // rows on both sides of a village street that runs along u at v, from a to b
  Z.rowsV = (a, b, n, want) => {
    const h = town ? 2 : 1,
      z = c => cl(Math.abs(c - a) / 9 + 0.2, 0, 2),
      n1 = Math.ceil(n / 2);
    Z.row({ax: 'u', a, b, f0: c => Math.floor(Z.mv(c)) - h, n: -1, max: n1, want, z});
    Z.row({ax: 'u', a, b, f0: c => Math.floor(Z.mv(c)) + h, n: 1, max: n - n1, want, z});
  };
  // reeds and willows along the water, away from the middle
  Z.banks = (c, hw) => {
    const r = Z.R_('banks');
    for (let v = -Z.V; v < Z.V; v += 1) {
      if (Math.abs(v) < 7) continue;
      for (const sg of [-1, 1]) {
        const u = c(v) + sg * (hw(v) + 0.7 + r()),
          i = Z.at(Math.floor(u), v);
        if (i < 0 || !Z.free(i, 1) || vn(v * 0.12, sg * 5, sd + 812) < 0.45) continue;
        if (r() < 0.55) S.r[i] = R_REEDS;
        else if (r() < 0.22) Z.tree(r, u + sg * 0.8, v + 0.5, 1 + 0.4 * r());
      }
    }
  };
  // a log to sit on by the green
  Z.green = () => {
    const r = Z.R_('green'),
      [a, b, c, d] = Z.sq,
      mu = (a + c) / 2,
      mv = (b + d) / 2;
    const x = mu + (r() - 0.5) * (c - a) * 0.6,
      y = mv + (r() - 0.5) * (d - b) * 0.6;
    put_('l', x, y);
    function put_(ty, x, y) {
      const [x1, y1] = Z.P(x + 1.4, y);
      Z.put(r, ty, x, y, {s: 0.8, x1, y1});
    }
  };
  // a wall round the town at Set piece: corners cut by different amounts; a side laid along water is left to the water
  Z.ring = (u0, v0, u1, v1, own) => {
    if (!Z.walled) return;
    const r = Z.R_('ring'),
      c = () => 4 + Math.floor(r() * r() * 8),
      a = c(),
      b = c(),
      d = c(),
      g = c();
    Z.wl = stWall(
      Z,
      [
        [u0 + a, v0],
        [u1 - b, v0],
        [u1, v0 + b],
        [u1, v1 - d],
        [u1 - d, v1],
        [u0 + g, v1],
        [u0, v1 - g],
        [u0, v0 + a]
      ],
      {own: own && (i => own(...Z.loc((i % W) + 0.5, ((i / W) | 0) + 0.5)))}
    );
  };
  // a part of a combined map can cut a plan down to a few houses: put some more along whatever streets it has
  Z.infill = () => {
    if (!LAY.part) return;
    let n = 0,
      area = 0;
    for (let y = RG[1]; y <= RG[3]; y++) for (let x = RG[0]; x <= RG[2]; x++) if (inReg(x, y)) area++;
    for (const b of BL) if (b.lr) n++;
    const want = Math.round((sc === 'cross' ? 5 : Z.nh) * cl(area / 3600, 0.35, 0.75));
    if (n >= want) return;
    const r = Z.R_('infill'),
      C = [],
      [a, b, c, d] = Z.sq,
      mu = (a + c) / 2,
      mv = (b + d) / 2,
      str = i => i >= 0 && S.c[i] & C_PATH;
    Z.each(-Z.U0, -Z.V0, Z.U0, Z.V0, (i, u, v) => {
      if (!Z.free(i)) return;
      for (let s = 0; s < 4; s++) {
        const [du, dv] = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0]
        ][s];
        if (str(Z.at(u + du, v + dv))) C.push([Math.hypot(u - mu, v - mv) + r() * 7, u, v, s]);
      }
    });
    C.sort((a, b) => a[0] - b[0]);
    for (const [, u, v, s] of C) {
      if (n >= want) break;
      const w = 5 + Math.floor(r() * 3),
        h = 5 + Math.floor(r() * 2),
        al = s === 0 || s === 2,
        wu = al ? w : h,
        hv = al ? h : w,
        o = Math.floor(r() * w),
        u0 = al ? u - o : s === 3 ? u : u - h + 1,
        v0 = al ? (s === 0 ? v : v - h + 1) : v - o,
        q = Z.at(u + (s === 1 ? 1 : s === 3 ? -1 : 0), v + (s === 2 ? 1 : s === 0 ? -1 : 0));
      if (q < 0 || !Z.room(u0, v0, wu, hv, s, false, e[q])) continue;
      const ks = town ? ['town', 'shop', 'house'] : ['cottage', 'house', 'cottage', 'shop'];
      Z.bld(ks[Math.floor(r() * ks.length)], u0, v0, wu, hv, s).z = 1.4;
      n++;
    }
  };
  // a lone tower with two doors, and room to walk round it
  Z.tower = (u, v, n, s) => {
    const [x, y] = Z.P(u, v),
      tw = loneTower(x, y, n, 6, ...Z.dir(s), 1);
    if (tw) Z.tw = 1;
    if (tw)
      for (const i of tw.c) {
        Z.built[i] = 99;
        for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!Z.res[i + a + b * W]) Z.res[i + a + b * W] = 1;
      }
    return tw;
  };
  const f = PLANS[why](Z) || {};
  // every place has one high spot worth taking
  if (!Z.ch && !Z.mt && !Z.tw && !f.castle && Z.moot(13, [-Z.U + 5, -Z.V + 5, Z.U - 5, Z.V - 5])) f.moot = true;
  Z.infill();
  if (Z.tw) f.tower = 1;
  if (Z.wl) {
    f.wall = 1;
    f.fell = !!Z.wl.fell;
  }
  if (Z.hill) {
    const c = new Set();
    for (const q of Z.streets) for (const i of q.cells) c.add(i);
    obAttr(() => bStairs([...c], 1));
    if (town) bMasonry(RG, 1);
  }
  Z.rails();
  Z.yards(town ? 6 : 9);
  Z.earth(Z.box, town ? 0.86 : Z.sc === 'cross' ? 0.5 : 0.6);
  bTrees(
    RG,
    seedOf(sd, 'trees'),
    town,
    o.hill,
    (([x, y]) => ({cx: Math.floor(x), cy: Math.floor(y), gr: Math.min(Z.sq[2] - Z.sq[0], Z.sq[3] - Z.sq[1]) / 2}))(
      Z.P((Z.sq[0] + Z.sq[2]) / 2, (Z.sq[1] + Z.sq[3]) / 2)
    ),
    Z.streets
      .flatMap(s => (s.w > 1 ? s.cells : []))
      .filter(i => Z.zo(...Z.loc((i % W) + 0.5, ((i / W) | 0) + 0.5)) < (town ? 1.9 : 2)),
    Z.res
  );
  Z.wayside();
  // what the land step must leave alone when it puts something on a long bare walk: 2 buildings, 1 ways, works and steps
  {
    const no = (L.no = new Uint8Array(W * H));
    for (let i = 0; i < W * H; i++) no[i] = Z.built[i] ? 2 : Z.res[i] === 1 || S.c[i] & C_PATH ? 1 : 0;
    for (const s of ST)
      for (let y = -1; y < 2; y++)
        for (let x = -1; x < 2; x++) {
          const i = at0(s.x + x, s.y + y);
          if (i >= 0 && !no[i]) no[i] = 1;
        }
  }
  // nothing loose stands half in a house that was built after it was put down
  PR = PR.filter(p => {
    if (!p.g || p.bid || p.t[0] === 'F' || p.t === 't' || p.t === 'A') return true;
    const R = p.t === 'C' ? 1.05 : p.t === 'l' ? 0.2 : propR(p) * 0.6;
    for (const [x, y] of p.x1 != null
      ? [
          [p.x, p.y],
          [(p.x + p.x1) / 2, (p.y + p.y1) / 2],
          [p.x1, p.y1]
        ]
      : [[p.x, p.y]])
      for (let k = 0; k < 8; k++) {
        const i = at0(Math.floor(x + Math.cos(k * 0.785) * R), Math.floor(y + Math.sin(k * 0.785) * R));
        if (i >= 0 && S.f[i] && Z.built[i] > 0 && Z.built[i] < 98) return false;
      }
    return true;
  });
  longSteps();
  tidySteps();
  for (const s of ST) GEN.keep.push(s.y * W + s.x);
  woFoot();
  layNote(sc, why, f);
}
// A piece of wall counts as standing while it is well above the ground at its foot. Where something built later (a
// churchyard, a wall run up to it) has raised that square, take the lowest open one beside the piece.
function woFoot() {
  const L = GEN.wo || [],
    own = new Set(L.flatMap(p => p.c));
  for (const p of L) {
    if (p.k === 'r' || p.k === 'p' || S.e[p.c[0]] - S.e[p.o] >= CLF) continue;
    let b = -1;
    for (const i of p.c) {
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const j = at0(x + dx, y + dy);
          if (j >= 0 && !own.has(j) && !S.f[j] && (b < 0 || S.e[j] < S.e[b])) b = j;
        }
    }
    if (b >= 0) p.o = b;
  }
}
function at0(x, y) {
  return x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1;
}
SCF.village = (RG, sd, am, o) => settle(RG, sd, o === 'hill' ? 'hvillage' : 'village', {hill: o === 'hill'});
SCF.town = (RG, sd, am, o) => settle(RG, sd, o === 'hill' ? 'htown' : 'town', {town: 1, hill: o === 'hill'});
LAYOUTS.harbour = ['quay', 'river', 'basin', 'cliff'];
SCF.harbour = (RG, sd) => settle(RG, sd, 'harbour', {town: 1, sea: 1});
LAYOUTS.cross = ['four', 'stagger', 'fork', 'sunken'];
SCF.cross = (RG, sd) => settle(RG, sd, 'cross', {});
