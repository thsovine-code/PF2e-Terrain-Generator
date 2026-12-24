// ===== Open country: the kit the landscape scenes are built with =====
// gKit gives a scene its own frame: u along the long side of its part of the map, v across it, both in squares from the
// middle, turned over either way by the seed. Lines (a valley, a shore, a rift, a cliff edge) bend as they like; line()
// says for any square how far along such a line it lies and how far to which side. Roads and trails find their own grade:
// where one meets a step in the ground it is cut into it as a ramp a cart (or a goat) could take, so the ways up are where
// the paths are. Every part draws from its own stream, R_(name).
function gKit(RG, sd, sc) {
  const L = LAY,
    {e, t} = S,
    N = W * H,
    K = (GEN.keep = GEN.keep || []),
    rw = RG[2] - RG[0] + 1,
    rh = RG[3] - RG[1] + 1,
    hz = rw >= rh,
    r0 = rngOf(sd, sc + ':frame'),
    fu = r0() < 0.5 ? -1 : 1,
    fv = r0() < 0.5 ? -1 : 1,
    cx = L.cx,
    cy = L.cy,
    far = (c, a, b) => Math.max(c - a, b + 1 - c),
    U = hz ? far(cx, RG[0], RG[2]) : far(cy, RG[1], RG[3]),
    V = hz ? far(cy, RG[1], RG[3]) : far(cx, RG[0], RG[2]),
    k = cl(V / 30, 0.42, 1.4),
    Z = {RG, sd, L, U, V, k, hz, e, t, K, R_: l => rngOf(sd, sc + ':' + l)};
  const P = (Z.P = (u, v) => (hz ? [cx + u * fu, cy + v * fv] : [cx + v * fv, cy + u * fu])),
    loc = (Z.loc = (x, y) => (hz ? [(x - cx) * fu, (y - cy) * fv] : [(y - cy) * fu, (x - cx) * fv])),
    at = (Z.at = (x, y) => {
      x = Math.floor(x);
      y = Math.floor(y);
      return x < RG[0] || y < RG[1] || x > RG[2] || y > RG[3] || !inReg(x, y) ? -1 : y * W + x;
    }),
    iu = (Z.iu = (u, v) => at(...P(u, v)));
  // the direction (du,dv) on the map
  Z.dir = (du, dv) => (hz ? [du * fu, dv * fv] : [dv * fv, du * fu]);
  Z.ang = (du, dv) => {
    const [x, y] = Z.dir(du, dv);
    return Math.atan2(y, x);
  };
  // takes away the wall on the side of the square at u,v that faces (du,dv)
  Z.noWall = (u, v, du, dv) => {
    const i = iu(u, v);
    if (i < 0) return;
    const [dx, dy] = Z.dir(du, dv),
      j = ((i / W) | 0) * (W + 1) + (i % W);
    if (dy) S.hw[dy < 0 ? i : i + W] = 0;
    else S.vw[dx < 0 ? j : j + 1] = 0;
  };
  Z.each = f => {
    for (let y = RG[1]; y <= RG[3]; y++)
      for (let x = RG[0]; x <= RG[2]; x++) {
        const i = y * W + x;
        if (S.l[i] || !inReg(x, y)) continue;
        const [u, v] = loc(x + 0.5, y + 0.5);
        f(i, u, v, x, y);
      }
  };
  Z.n = (x, y, s, q) => (vn(x * s, y * s, sd + q) - 0.5) * 2;
  // where one kind of ground gives way to another: patches (0 to 1) that lie at a slant and bend, not along the squares
  Z.pn = (x, y, f, q) => {
    const a = (x * 0.8 + y * 0.6) * f,
      b = (y * 0.8 - x * 0.6) * f;
    return vn(
      a + 1.5 * (vn(b * 1.4, a * 1.4, sd + q + 40) - 0.5),
      b + 1.5 * (vn(a * 1.4 + 9, b * 1.4, sd + q + 41) - 0.5),
      sd + q
    );
  };
  Z.keep = i => {
    K.push(i);
  };
  Z.put = (r, u, v, o) => {
    const [x, y] = P(u, v);
    if (at(x, y) < 0) return null;
    if (o.du != null) {
      const [a, b] = P(u + o.du, v + o.dv);
      o = {...o, x1: a, y1: b};
      delete o.du;
      delete o.dv;
    }
    return sPut(r, {x, y, ...o});
  };
  Z.free = (u, v, R) => {
    const [x, y] = P(u, v),
      i = at(x, y);
    return i >= 0 && t[i] < WATER && !S.f[i] && !(S.c[i] & C_PATH) && sFree(x, y, R);
  };
  // ---- a line through points (u,v), bent smoothly. q(u,v): [how far along, how far to its left], pt(s,d): the point there
  Z.line = (pts, n) => {
    const C = obCurve(pts, false, n || 6),
      A = [0];
    for (let i = 1; i < C.length; i++) A.push(A[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
    const len = A[A.length - 1],
      q = (u, v) => {
        let b = 1e18,
          s = 0,
          d = 0;
        for (let i = 0; i + 1 < C.length; i++) {
          const a = C[i],
            c = C[i + 1],
            dx = c[0] - a[0],
            dy = c[1] - a[1],
            l2 = dx * dx + dy * dy || 1e-9,
            p = cl(((u - a[0]) * dx + (v - a[1]) * dy) / l2, 0, 1),
            ex = u - a[0] - dx * p,
            ey = v - a[1] - dy * p,
            m = ex * ex + ey * ey;
          if (m < b) {
            b = m;
            s = A[i] + (A[i + 1] - A[i]) * p;
            d = dx * ey - dy * ex < 0 ? -1 : 1;
          }
        }
        return [s, d * Math.sqrt(b)];
      },
      tan = s => {
        let i = 0;
        while (i < A.length - 2 && A[i + 1] < s) i++;
        const a = C[i],
          c = C[i + 1],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
          p = (s - A[i]) / (A[i + 1] - A[i] || 1);
        return [a[0] + (c[0] - a[0]) * p, a[1] + (c[1] - a[1]) * p, (c[0] - a[0]) / l, (c[1] - a[1]) / l];
      };
    return {
      C,
      len,
      q,
      pt: (s, d) => {
        const [a, b, x, y] = tan(cl(s, 0, len));
        return [a - y * d, b + x * d];
      },
      tan,
      // both for every square of the scene at once
      field: () => {
        const s = new Float32Array(N),
          d = new Float32Array(N);
        Z.each((i, u, v) => {
          const a = q(u, v);
          s[i] = a[0];
          d[i] = a[1];
        });
        return {s, d};
      }
    };
  };
  // a line across the map from one short side to the other through (u0,v0), in one of several shapes: how it bends is most of
  // what makes one valley or shore look unlike the next. amp: how far it may swing across the map
  Z.across = (r, u0, v0, amp, o) => {
    o = o || {};
    const f = o.form || ['bow', 'ess', 'slant', 'kink'][Math.floor(r() * 4)],
      s = r() < 0.5 ? -1 : 1,
      a = amp * (0.65 + 0.35 * r()),
      b = amp * (0.65 + 0.35 * r()),
      x = U + 7,
      j = () => (r() - 0.5) * amp * 0.3;
    const q =
      f === 'bow'
        ? [v0 + s * a, v0 + s * a * 0.35, v0 + s * b * 0.35, v0 + s * b]
        : f === 'ess'
          ? [v0 + s * a, v0 + s * a * 0.75, v0 - s * b * 0.75, v0 - s * b]
          : f === 'slant'
            ? [v0 + s * a, v0 + s * a * 0.5, v0 - s * b * 0.5, v0 - s * b]
            : [v0 + s * a * 0.2, v0 + s * a * 0.15, v0 + s * b * 0.7, v0 + s * b];
    return Z.line(
      [
        [-x, q[0]],
        [(u0 - x) * 0.52, q[1] + j()],
        [u0, v0],
        [(u0 + x) * 0.52, q[2] + j()],
        [x, q[3]]
      ],
      7
    );
  };
  // ---- a patch with a wavy edge round (u,v): f gets the square and how far out it is, 0 in the middle to 1 at the edge
  Z.blob = (u, v, ru, rv, an, q, f, amp) => {
    const ca = Math.cos(an),
      sa = Math.sin(an),
      R = Math.max(ru, rv) * 1.5 + 1,
      [X, Y] = P(u, v);
    amp = amp ?? 0.5;
    for (let y = Math.floor(Y - R); y <= Y + R; y++)
      for (let x = Math.floor(X - R); x <= X + R; x++) {
        const i = at(x, y);
        if (i < 0 || S.l[i]) continue;
        const [a, b] = loc(x + 0.5, y + 0.5),
          p = a - u,
          s = b - v,
          d =
            Math.hypot((p * ca + s * sa) / ru, (-p * sa + s * ca) / rv) *
            (1 + amp * (vn(x * 0.28, y * 0.28, sd + q) - 0.5) + amp * 0.4 * (vn(x * 0.8, y * 0.8, sd + q + 1) - 0.5));
        if (d < 1) f(i, d, a, b);
      }
  };
  // ---- rough ends of steps: a square that stands or lies alone among its neighbours joins them
  Z.smooth = n => {
    for (let k = 0; k < (n || 2); k++) {
      const ch = [];
      Z.each((i, u, v, x, y) => {
        if (t[i] >= WATER || S.f[i]) return;
        let up = 0,
          dn = 0,
          a = [];
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const j = Y * W + X;
          if (t[j] >= WATER) {
            a.push(null);
            continue;
          }
          const d = e[j] - e[i];
          if (d >= CLF) up++;
          else if (d <= -CLF) dn++;
          a.push(j);
        }
        const m = a.filter(j => j !== null && Math.abs(e[j] - e[i]) >= CLF);
        if (up >= 3 || dn >= 3 || (m.length >= 3 && up && dn)) ch.push([i, m[0]]);
      });
      for (const [i, j] of ch) {
        e[i] = e[j];
        t[i] = t[j];
        S.b[i] = S.b[j];
        S.g[i] = (S.g[i] & ~G_BIOME) | (S.g[j] & G_BIOME);
      }
      if (!ch.length) break;
    }
  };
  // ---- a road or a path along points (u,v), w squares wide. m: 'd' dirt, 's' paved, 't' a footpath, or '' nothing but a
  // way worn or washed into the ground. o.g: the most it climbs in a square (2.5 ft steps); o.cut: it is only ever cut into
  // the ground, never banked up; o.ford: through water on gravel, else on a deck of planks; o.h0, o.h1: height at its ends;
  // o.rough: how much of it is loose stone. Returns its squares.
  Z.road = (pts, w, m, o) => {
    o = o || {};
    const C0 = pts.length > 2 ? obCurve(pts, false, 8) : pts,
      g = o.g || 1,
      Q = [];
    for (let i = 0; i + 1 < C0.length; i++) {
      const a = C0[i],
        b = C0[i + 1],
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
      for (let j = 0; j < n; j++) Q.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
    }
    Q.push(C0[C0.length - 1]);
    const n = Q.length,
      h = new Float32Array(n),
      gap = new Uint8Array(n),
      cell = Q.map(p => iu(...p));
    let any = 0;
    for (let j = 0; j < n; j++) {
      const i = cell[j];
      if (i < 0) {
        gap[j] = 2;
        continue;
      }
      if (t[i] >= WATER && !S.f[i]) gap[j] = 1;
      else {
        h[j] = e[i];
        any = 1;
      }
    }
    if (!any) return [];
    // over a gap: from bank to bank
    for (let j = 0; j < n; j++)
      if (gap[j]) {
        let a = j - 1,
          b = j;
        while (b < n && gap[b]) b++;
        const ha = a >= 0 ? h[a] : h[Math.min(b, n - 1)],
          hb = b < n ? h[b] : ha;
        let lo = -99;
        for (let q = j; q < b; q++) if (gap[q] === 1) lo = Math.max(lo, e[cell[q]] + (o.ford ? 1 : 2));
        for (let q = j; q < b; q++)
          h[q] = o.ford ? (lo > -99 ? lo : ha) : Math.max(lo, ha + ((hb - ha) * (q - a)) / (b - a || 1));
        j = b - 1;
      }
    const pin = [];
    if (o.h0 != null) {
      h[0] = o.h0;
      pin.push(0);
    }
    if (o.h1 != null) {
      h[n - 1] = o.h1;
      pin.push(n - 1);
    }
    const lo = h.slice(),
      hi = h.slice(),
      sl = j => g * Math.hypot(Q[j][0] - Q[j - 1][0], Q[j][1] - Q[j - 1][1]);
    for (let j = 1; j < n; j++) {
      lo[j] = Math.min(lo[j], lo[j - 1] + sl(j));
      hi[j] = Math.max(hi[j], hi[j - 1] - sl(j));
    }
    for (let j = n - 2; j >= 0; j--) {
      lo[j] = Math.min(lo[j], lo[j + 1] + sl(j + 1));
      hi[j] = Math.max(hi[j], hi[j + 1] - sl(j + 1));
    }
    const f = o.cut ? 1 : o.bank ? 0 : 0.62,
      z = lo.map((a, j) => a * f + hi[j] * (1 - f)); // (a pinned end keeps its height: slide the rest to meet it)
    for (const p of pin) {
      const d = h[p] - z[p];
      if (Math.abs(d) > 0.4)
        for (let j = 0; j < n; j++) z[j] += d * Math.max(0, 1 - Math.abs(j - p) / ((Math.abs(d) / g) * 2 + 2));
    }
    const R = w / 2 + 0.06,
      best = new Map(),
      off = w < 1.5 ? 0 : 0;
    for (let j = 0; j < n; j++) {
      const [X, Y] = P(Q[j][0] + off, Q[j][1] + off);
      for (let y = Math.floor(Y - R - 1); y <= Y + R + 1; y++)
        for (let x = Math.floor(X - R - 1); x <= X + R + 1; x++) {
          const i = at(x, y);
          if (i < 0 || S.l[i]) continue;
          const d = Math.hypot(x + 0.5 - X, y + 0.5 - Y);
          if (d > R && !(w < 1.5 && i === cell[j])) continue;
          const b = best.get(i);
          if (!b || d < b[0]) best.set(i, [d, j]);
        }
    }
    // a path one square wide must join side to side
    if (w < 1.5)
      for (let j = 1; j < n; j++) {
        const a = cell[j - 1],
          b = cell[j];
        if (a < 0 || b < 0 || a === b || a % W === b % W || ((a / W) | 0) === ((b / W) | 0)) continue;
        const c = ((a / W) | 0) * W + (b % W),
          d = ((b / W) | 0) * W + (a % W);
        if (!best.has(c) && !best.has(d)) best.set(e[c] < e[d] && t[c] < WATER ? c : d, [0, j]);
      }
    const out = [],
      bit = m === 't' ? 16 : m ? 32 : 0,
      lay = () => {
        for (const [i, [, j]] of best) {
          if (S.f[i] || (t[i] === ROCK && !o.over)) continue;
          const v = Math.round(cl(z[j], -8, 24)),
            wet = t[i] === WATER,
            void_ = t[i] === CHASM;
          // a ford is a bar of gravel the stream runs over and round, ragged at its edges
          if (wet && o.ford) {
            if (best.get(i)[0] > 0.62 && hash(i, 6, sd + 97) < 0.55) continue;
            e[i] = v;
            t[i] = DIRT;
            S.r[i] = R_ROCKS;
            out.push(i);
            K.push(i);
            continue;
          }
          if ((wet && !o.ford) || void_) {
            if (o.no) continue;
            e[i] = v;
            t[i] = DIRT;
            S.f[i] = F_WOOD;
            S.r[i] = 0;
            out.push(i);
            K.push(i);
            continue;
          }
          e[i] = v;
          S.r[i] = 0;
          if (bit) {
            S.c[i] = (S.c[i] | bit) & ~(bit === 32 ? C_TRAIL : 0);
            t[i] = m === 's' ? STONE : DIRT;
          } else if (wet || hash(i, 3, sd + 97) < 0.6) t[i] = DIRT;
          if (wet || (o.rough && hash(i, 4, sd + 98) < o.rough)) S.r[i] = R_ROCKS;
          out.push(i);
          if (!o.free) K.push(i);
        }
      };
    if (bit)
      obTrack(
        {
          k: 'road',
          pts: obSimplify(
            Q.filter((q, j) => cell[j] >= 0).map(q => P(...q)),
            0.35
          ),
          w,
          m,
          g: 1
        },
        lay
      );
    else lay();
    // planks over water or a drop get a rail on each side
    for (const i of out)
      if (S.f[i] === F_WOOD && !o.bare)
        for (const [dx, dy] of D) {
          const j = at((i % W) + dx, ((i / W) | 0) + dy);
          if (j >= 0 && t[j] >= WATER && !S.f[j]) sEdge(i % W, (i / W) | 0, dx, dy, W_FENCE | M_WOOD);
        }
    PR = PR.filter(p => !p.g || p.bid || p.x1 != null || !best.has(Math.floor(p.y) * W + Math.floor(p.x)));
    return out;
  };
  // the way a natural gully or a goat's path goes up: cut in, stony, steeper than a road
  Z.cut = (pts, w, o) => Z.road(pts, w, '', {g: 2, cut: 1, rough: 0.35, ford: 1, no: 1, ...o});
  // ---- a straight bridge over the gap at (u,v), along u (du) or v, w squares wide. fl 1 planks, 2 stone. o.miss(k,n): which
  // squares from the near end are gone. Returns the points where it lands, [near, far], and its height; null with no room
  Z.bridge = (u, v, ax, w, fl, o) => {
    o = o || {};
    const du = ax === 'u' ? 1 : 0,
      dv = 1 - du,
      row = q => {
        const c = [];
        for (let a = 0; a < w; a++) {
          const s = a - (w - 1) / 2;
          c.push(iu(u + du * q + dv * s, v + dv * q + du * s));
        }
        return c;
      },
      gone = c => c.some(i => i < 0),
      dry = c => c.every(i => i >= 0 && (t[i] < WATER || S.f[i]));
    let a = 0,
      b = 0;
    while (a > -40 && !dry(row(a))) {
      if (gone(row(a))) return null;
      a--;
    }
    while (b < 40 && !dry(row(b))) {
      if (gone(row(b))) return null;
      b++;
    }
    if (b - a < 2) return null;
    const ha = Math.max(...row(a).map(i => e[i])),
      hb = Math.max(...row(b).map(i => e[i])),
      h = o.h != null ? o.h : Math.max(ha, hb),
      cs = [],
      m = b - a - 1;
    for (let q = a + 1; q < b; q++) {
      if (o.miss && o.miss(q - a - 1, m)) continue;
      for (const i of row(q)) {
        if (S.f[i] || S.l[i]) continue;
        e[i] = h;
        t[i] = fl === 1 ? DIRT : STONE;
        S.f[i] = fl;
        S.r[i] = 0;
        K.push(i);
        cs.push(i);
      }
    }
    const D4 = ax === 'u' ? [Z.dir(0, 1), Z.dir(0, -1)] : [Z.dir(1, 0), Z.dir(-1, 0)];
    if (!o.bare)
      for (const i of cs)
        for (const [dx, dy] of D4) {
          const x = i % W,
            y = (i / W) | 0,
            j = at(x + dx, y + dy);
          if (j >= 0 && t[j] >= WATER && !S.f[j] && !(o.gap && hash(i, 5, sd + 96) < o.gap))
            sEdge(x, y, dx, dy, (fl === 1 ? M_WOOD : M_STONE) | W_FENCE);
        }
    const E = q => [u + du * q, v + dv * q];
    for (const q of [a, b])
      for (const i of row(q)) {
        e[i] = h;
        K.push(i);
      }
    return {a: E(a), b: E(b), h, n: m, cs};
  };
  // ---- built steps up the next rise from (u,v) going (du,dv), w squares wide; n: how many rises in a row, fl: from a paved floor too
  Z.steps = (u, v, du, dv, w, n, fl) => {
    const [dx, dy] = Z.dir(du, dv),
      d = sdir(dx, dy),
      [X, Y] = P(u, v);
    Z.foot = [u, v];
    let done = 0,
      x = Math.floor(X),
      y = Math.floor(Y);
    for (let k = 0; k < 22 && done < (n || 1); k++, x += dx, y += dy) {
      const a = at(x, y),
        b = at(x + dx, y + dy);
      if (a < 0 || b < 0) break;
      if (e[b] - e[a] < CLF || t[a] > STONE || t[b] > STONE) continue;
      let got = 0;
      for (let q = 0; q < w; q++) {
        const s = q - (w >> 1),
          x1 = x - dy * s,
          y1 = y + dx * s,
          p = at(x1, y1),
          o = at(x1 + dx, y1 + dy);
        if (
          p < 0 ||
          o < 0 ||
          e[o] - e[p] < CLF ||
          t[p] > STONE ||
          (S.f[p] && !(fl && S.f[p] > F_WOOD)) ||
          ST.some(z => z.x === x1 && z.y === y1)
        )
          continue;
        const st = {x: x1, y: y1, d};
        ST.push(st);
        GEN.st.push(st);
        S.r[p] = 0;
        K.push(p, o);
        if (!done && !got) Z.foot = loc(x1 + 0.5, y1 + 0.5);
        got = 1;
      }
      if (got) done++;
    }
    return done;
  };
  // ---- a wood where fn says (0 to 1: how thick), with brush under it; o.t: what grows
  Z.wood = (r, fn, o) => {
    o = o || {};
    const st = o.st || 1.35;
    for (let v = -V; v < V; v += st)
      for (let u = -U; u < U; u += st) {
        const a = u + (r() - 0.5) * st * 1.3,
          b = v + (r() - 0.5) * st * 1.3,
          f = fn(a, b),
          q = r(),
          z = r(),
          y = r();
        if (f <= 0 || q > f * 0.8) continue;
        const i = iu(a, b);
        if (i < 0 || t[i] >= WATER || S.f[i] || S.l[i] || S.c[i] & C_PATH || !Z.free(a, b, 0.55)) continue;
        let road = 0;
        for (const [dx, dy] of D) {
          const j = i + dx + dy * W;
          if (j >= 0 && j < N && S.c[j] & C_PATH) road = 1;
        }
        if (road) continue;
        Z.put(r, a, b, {t: y < 0.12 ? 'b' : o.t || 't', s: 0.75 + 0.55 * z, ...(o.sp && y >= 0.12 ? {sp: o.sp} : {})});
      }
    Z.each((i, u, v) => {
      if (
        t[i] < STONE &&
        !S.f[i] &&
        !S.r[i] &&
        !(S.c[i] & C_PATH) &&
        fn(u, v) > 0.35 &&
        vn(u * 0.33, v * 0.33, sd + 95) * dK() > (o.br || 0.52)
      )
        S.r[i] = R_BUSH;
    });
  };
  // stones scattered round (u,v), biggest in the middle
  Z.rocks = (r, u, v, n, R, s) => {
    for (let k = 0; k < n; k++) {
      const a = r() * 6.283,
        d = R * r() * r() * 1.1,
        x = u + Math.cos(a) * d * (k ? 1 : 0),
        y = v + Math.sin(a) * d * (k ? 1 : 0),
        z = (s || 1) * (1.15 - (0.6 * d) / R) * (0.75 + 0.45 * r());
      if (Z.free(x, y, z * 0.24)) Z.put(r, x, y, {t: 'r', s: z});
    }
  };
  // goods and gear lying about: [[type, du, dv, size, angle], ...] round (u,v)
  Z.gear = (r, u, v, l) => {
    for (const [ty, a, b, s, an] of l) {
      const x = u + a + (r() - 0.5) * 0.3,
        y = v + b + (r() - 0.5) * 0.3;
      if (Z.free(x, y, 0.35)) Z.put(r, x, y, {t: ty, s: s || 0.85, a: an != null ? an : r() * 6.283});
    }
  };
  // the best place near (u,v) for something hu by hv squares to each side of its middle: level, dry, off the roads, and
  // at height h if that is given
  Z.spot = (u, v, hu, hv, R, h) => {
    let b = null;
    R = R || 6;
    for (let a = -R; a <= R; a++)
      for (let c = -R; c <= R; c++) {
        let s = Math.hypot(a, c) * 0.5,
          lo = 99,
          hi = -99;
        for (let p = -hu; p <= hu; p++)
          for (let q = -hv; q <= hv; q++) {
            const i = iu(u + a + p, v + c + q);
            if (i < 0 || t[i] >= WATER || S.f[i]) {
              s += 9;
              continue;
            }
            if (S.c[i] & C_PATH) s += 6;
            lo = Math.min(lo, e[i]);
            hi = Math.max(hi, e[i]);
          }
        s += (hi - lo) * 1.5;
        if (h != null) s += Math.max(0, Math.abs(lo - h) - 2) * 4;
        if (!b || s < b[0]) b = [s, u + a, v + c];
      }
    return [b[1], b[2]];
  };
  // a building over a box of squares (corner squares in u,v); door toward (du,dv). null when it does not fit
  Z.house = (ua, va, ub, vb, du, dv, o) => {
    const a = P(ua + 0.5, va + 0.5).map(Math.floor),
      b = P(ub + 0.5, vb + 0.5).map(Math.floor),
      x0 = Math.min(a[0], b[0]),
      x1 = Math.max(a[0], b[0]),
      y0 = Math.min(a[1], b[1]),
      y1 = Math.max(a[1], b[1]);
    for (let y = y0 - 1; y <= y1 + 1; y++)
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        const i = at(x, y);
        if (i < 0 || S.f[i] || S.l[i] || t[i] >= WATER) return null;
      }
    let h = 0,
      n = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        h += e[y * W + x];
        n++;
      }
    h = o.h != null ? o.h : Math.round(h / n);
    for (let y = y0 - 1; y <= y1 + 1; y++)
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        const i = y * W + x,
          ins = x >= x0 && x <= x1 && y >= y0 && y <= y1;
        if (ins || Math.abs(e[i] - h) < CLF + 1) e[i] = h;
        S.r[i] = 0;
        K.push(i);
      }
    PR = PR.filter(p => !p.g || p.bid || p.x < x0 - 0.5 || p.x > x1 + 1.5 || p.y < y0 - 0.5 || p.y > y1 + 1.5);
    const [dx, dy] = Z.dir(du, dv),
      door = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
    const q = {...o};
    delete q.h;
    return {
      hs: bAddG({x0, y0, x1, y1, door, sd: (Z.R_('house ' + ua + ',' + va)() * 1e6) | 0, ...q}),
      x0,
      y0,
      x1,
      y1,
      h
    };
  };
  // ---- an old wall straight across the ground from v squares va to vb, two squares thick from u, where the ground is level. A gate two
  // squares wide at v = o.gate between square towers; the tower on side o.fell (1 or -1) has come down and taken a stretch
  // of the wall with it. o.back: the side (along u) the stairs are on. Drawn smooth like a castle's (07b)
  Z.wall = (u, va, vb, o) => {
    const r = o.r,
      g = o.gate,
      back = o.back || 1,
      own = new Map(),
      pcs = [],
      i0 = iu(u + 0.5, g + 0.5),
      base = i0 < 0 ? 0 : e[i0],
      lvl = (a, b) => {
        const i = iu(a + 0.5, b + 0.5);
        return i >= 0 && t[i] < WATER && !S.f[i] && !S.l[i] && Math.abs(e[i] - base) < CLF ? i : -1;
      },
      set = new Map(),
      pu = (i, j, v) => {
        const x = i % W,
          y = (i / W) | 0,
          X = j % W,
          Y = (j / W) | 0;
        if (Y === y) {
          genVW(Math.max(x, X), y, v);
          set.set('v' + (y * (W + 1) + Math.max(x, X)), v);
        } else {
          genHW(x, Math.max(y, Y), v);
          set.set('h' + (Math.max(y, Y) * W + x), v);
        }
      },
      box = (a0, a1, b0, b1, kind, f) => {
        const c = [];
        for (let b = b0; b <= b1; b++)
          for (let a = a0; a <= a1; a++) {
            const i = lvl(a, b);
            if (i >= 0 && !own.has(i)) c.push([i, b]);
          }
        if (!c.length || (kind === 'w' && c.length < 5)) return null;
        const vs = c.map(q => q[1]),
          q = {
            kind,
            f,
            c: c.map(q => q[0]),
            a0,
            a1: a1 + 1,
            b0: Math.min(...vs),
            b1: Math.max(...vs) + 1,
            h: base + CW_ + (kind === 't' ? CT_ : 0)
          };
        for (const i of q.c) own.set(i, q);
        pcs.push(q);
        return q;
      },
      fell = o.fell || 0,
      down = fell && r() < 0.35;
    box(u - 1, u + 2, g - 3, g - 1, down && fell < 0 ? 'x' : 't');
    box(u - 1, u + 2, g + 2, g + 4, down && fell > 0 ? 'x' : 't');
    const gapW = fell ? (down ? 2 : 3 + Math.floor(r() * 2)) : 0;
    box(u, u + 1, va, g - 4 - (fell < 0 ? gapW : 0), 'w', [0, fell < 0 ? 3 : 0]);
    box(u, u + 1, g + 5 + (fell > 0 ? gapW : 0), vb, 'w', [fell > 0 ? 3 : 0, 0]);
    const K2 = pcs.filter(q => q.kind !== 'x');
    for (const q of K2)
      for (const i of q.c) {
        e[i] = q.h;
        t[i] = STONE;
        S.f[i] = F_STONE;
        S.r[i] = 0;
        S.c[i] = 0;
        S.b[i] = 0;
        K.push(i);
      }
    for (const q of K2)
      for (const i of q.c)
        for (const [dx, dy] of D) {
          const X = (i % W) + dx,
            Y = ((i / W) | 0) + dy,
            j = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const p = own.get(j),
            up = p && p.kind !== 'x';
          if (p === q) continue;
          if (up) {
            if (q.kind === 't') pu(i, j, 3);
          } else if (e[j] < q.h - 1) pu(i, j, r() < 0.12 && q.kind === 't' ? 35 : 3);
        }
    // a door from each tower onto the walk beside it
    for (const T of K2)
      if (T.kind === 't') {
        const l = T.c.flatMap(i =>
          D.map(([dx, dy]) => [i, i + dx + dy * W]).filter(([, j]) => own.get(j) && own.get(j).kind === 'w')
        );
        if (l.length) pu(...l[l.length >> 1], 7);
        // and one at its foot, up a stair on the inner side
        else {
          const m = T.c
            .map(i => [i, at((i % W) + Z.dir(back, 0)[0], ((i / W) | 0) + Z.dir(back, 0)[1])])
            .filter(([, j]) => j >= 0 && !own.has(j) && t[j] < WATER);
          if (m.length) {
            const [i, j] = m[m.length >> 1],
              [dx, dy] = Z.dir(-back, 0),
              st = {x: j % W, y: (j / W) | 0, d: sdir(dx, dy)};
            pu(i, j, 7);
            ST.push(st);
            GEN.st.push(st);
            K.push(j);
          }
        }
      }
    // stairs up to each stretch of the walk
    for (const q of K2)
      if (q.kind === 'w' && q.b1 - q.b0 > 1) {
        const b = (q.b0 + q.b1) / 2 + (r() - 0.5) * (q.b1 - q.b0) * 0.3,
          a = back > 0 ? u + 2 : u - 1,
          j = lvl(a, Math.floor(b));
        if (j < 0 || own.has(j)) continue;
        const [dx, dy] = Z.dir(-back, 0),
          st = {x: j % W, y: (j / W) | 0, d: sdir(dx, dy)};
        pu(j, j + dx + dy * W, 0);
        set.delete(
          (dx ? 'v' : 'h') +
            (dx
              ? ((j / W) | 0) * (W + 1) + Math.max(j % W, (j % W) + dx)
              : Math.max((j / W) | 0, ((j / W) | 0) + dy) * W + (j % W))
        );
        ST.push(st);
        GEN.st.push(st);
        S.r[j] = 0;
        K.push(j);
      }
    // what came down: a heap where the tower stood, loose stone out from the broken stretch
    const [f0, f1] = fell < 0 ? [g - 3 - gapW, down ? g - 1 : g - 4] : [down ? g + 2 : g + 5, g + 4 + gapW];
    if (fell) {
      for (let b = f0; b <= f1; b++)
        for (let a = u - 4; a <= u + 5; a++) {
          const i = lvl(a, b),
            m = Math.hypot((a + 0.5 - u - 1) / 3.6, (b + 0.5 - (f0 + f1 + 1) / 2) / ((f1 - f0) / 2 + 1.4));
          if (i < 0 || (own.get(i) && own.get(i).kind !== 'x') || S.c[i] & C_PATH || m > 0.75 + 0.5 * r()) continue;
          S.r[i] = R_RUBBLE;
          t[i] = t[i] === GRASS ? DIRT : t[i];
          if (m < 0.55 && Math.abs(a - u - 0.5) < 1.6) e[i] = base + 2;
          K.push(i);
        }
      Z.rocks(r, u + 1, (f0 + f1 + 1) / 2, 5, 3, 1.3);
    }
    const low = q => {
      for (const i of q.c)
        for (const [dx, dy] of D) {
          const j = i + dx + dy * W;
          if (j >= 0 && j < N && !own.has(j) && Math.abs(e[j] - base) < 2) return j;
        }
      return -1;
    };
    for (const q of K2) {
      const j = low(q);
      if (j < 0) continue;
      const R = [
        [q.a0, q.b0],
        [q.a0, q.b1],
        [q.a1, q.b1],
        [q.a1, q.b0]
      ].map(p => P(...p));
      if (q.kind === 't') woAdd('t', R, [1, 1, 1, 1], q.c, j);
      else woAdd('w', R, [1, q.f[1], 2, q.f[0]], q.c, j);
    }
    woSeal(set);
    return {tower: K2.some(q => q.kind === 't'), base};
  };
  // ---- what the scene made, for the steps after it: the squares it is about (land grows nothing tall near them), the
  // place fought over, and the notes' layout and facts
  Z.done = (lay, m, facts, core) => {
    const [x, y] = P(m[0], m[1]);
    L.main = {x, y, r: m[2]};
    L.cx = x;
    L.cy = y;
    L.steep = GEN.sw = 1;
    L.a0 = Z.ang(0, 1);
    const C = (L.core = new Uint8Array(N));
    if (core)
      Z.each((i, u, v) => {
        if (core(u, v, i)) C[i] = 1;
      });
    // water right under a cliff lies level with the ground, or the rock above it would not be drawn
    for (let i = 0; i < N; i++)
      if (t[i] === WATER && e[i] < 0 && e[i] > -3) {
        const x = i % W,
          y = (i / W) | 0;
        for (let q = 0; q < 9; q++) {
          const X = x + (q % 3) - 1,
            Y = y + ((q / 3) | 0) - 1;
          if (X >= 0 && Y >= 0 && X < W && Y < H && t[Y * W + X] < WATER && !S.f[Y * W + X] && e[Y * W + X] >= CLF) {
            e[i] = 0;
            break;
          }
        }
      }
    {
      const i = at(x, y);
      if (i >= 0) C[i] = 1;
    }
    longSteps();
    tidySteps();
    layNote(sc, lay, facts);
  };
  return Z;
}
