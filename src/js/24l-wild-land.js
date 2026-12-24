// ===== Wild land, part 1: ford, forest, swamp, oasis, frozen lake =====
// Each has four layouts (LAYOUTS), built with bKit (24i) and the few things wKit adds for open country: a rise with its own
// ways up, ways out to the edge of the map, gravel bars in a river, stepping stones, ice.
function wKit(RG, sd, sc) {
  const Z = bKit(RG, sd, sc),
    {e, t, K, U, V} = Z,
    b = (Z.b = Z.R_('gear'));
  // a point just outside the map from (u,v) toward angle a, and a road or path that wanders out to it
  Z.rim = (u, v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      q = Math.min(c ? ((c > 0 ? U : -U) - u) / c : 1e9, s ? ((s > 0 ? V : -V) - v) / s : 1e9) + 4;
    return [u + c * q, v + s * q];
  };
  Z.way = (r, p, a, w, m, o) => {
    const e1 = Z.rim(p[0], p[1], a),
      dx = e1[0] - p[0],
      dy = e1[1] - p[1],
      L = Math.hypot(dx, dy) || 1,
      nx = -dy / L,
      ny = dx / L,
      am = ((o && o.wig) ?? 0.16) * L,
      pts = [p];
    if (o && o.by) pts.push(...o.by);
    const n = Math.max(2, Math.round(L / 11)),
      z = pts.length - 1,
      p0 = pts[z],
      j0 = r() < 0.5 ? -1 : 1;
    for (let j = 1; j < n; j++) {
      const f = j / n,
        g = j0 * (j & 1 ? 1 : -1) * am * (0.35 + 0.65 * r()) * Math.sin(f * Math.PI);
      pts.push([p0[0] + (e1[0] - p0[0]) * f + nx * g, p0[1] + (e1[1] - p0[1]) * f + ny * g]);
    }
    pts.push(e1);
    return Z.road(pts, w, m, o);
  };
  // a rise h high with steep sides and a way up at each angle in ways
  Z.rise = (u, v, ru, rv, an, h, ways, o) => {
    o = o || {};
    const c = [],
      i0 = Z.iu(u, v),
      z = i0 < 0 ? 0 : Math.max(0, e[i0]);
    Z.blob(
      u,
      v,
      ru,
      rv,
      an,
      603,
      (i, d) => {
        if (t[i] < WATER && !S.f[i]) {
          e[i] = cl(z + h + (d < 0.42 && h > 4 ? 1 : 0), -8, 24);
          c.push(i);
          if (o.rock && vn((i % W) * 0.3, ((i / W) | 0) * 0.3, sd + 641) > 0.5) t[i] = STONE;
        }
      },
      o.amp ?? 0.4
    );
    const l = Math.max(3.5, h * 0.62);
    for (const a of ways) {
      const x = Math.cos(a),
        y = Math.sin(a),
        ca = Math.cos(an),
        sa = Math.sin(an),
        p = x * ca + y * sa,
        s = -x * sa + y * ca,
        R = 1 / Math.hypot(p / ru, s / rv);
      Z.cut(
        [
          [u + x * (R + l), v + y * (R + l)],
          [u + x * R * 0.92 - y, v + y * R * 0.92 + x],
          [u + x * R * 0.3, v + y * R * 0.3]
        ],
        2,
        {rough: o.rough ?? 0.2}
      );
    }
    if (o.n !== 0) Z.rocks(b, u, v, o.n || 4, Math.min(ru, rv) * 0.45, 1.25);
    return c;
  };
  // a river's course across the map through (u0,v0): one of four ways of bending
  Z.course = (r, u0, v0, amp, form) => {
    const f = form || ['bow', 'ess', 'slant', 'kink'][Math.floor(r() * 4)],
      s = r() < 0.5 ? -1 : 1,
      a = amp * (0.6 + 0.4 * r()),
      c = amp * (0.6 + 0.4 * r()),
      x = U + 7,
      j = () => (r() - 0.5) * amp * 0.3,
      q =
        f === 'bow'
          ? [s * a, s * a * 0.35, s * c * 0.35, s * c]
          : f === 'ess'
            ? [s * a, s * a * 0.75, -s * c * 0.75, -s * c]
            : f === 'slant'
              ? [s * a, s * a * 0.5, -s * c * 0.5, -s * c]
              : [s * a * 0.2, s * a * 0.15, s * c * 0.7, s * c];
    return [
      [-x, v0 + q[0]],
      [(u0 - x) * 0.52, v0 + q[1] + j()],
      [u0, v0],
      [(u0 + x) * 0.52, v0 + q[2] + j()],
      [x, v0 + q[3]]
    ];
  };
  // gravel bars that the river l runs between, from s-a to s+a along it; a line across them (at an angle) can always be walked
  Z.bars = (l, s, a, p) => {
    const F = l.F,
      sk = (b() - 0.5) * 1.2;
    Z.each((i, u, v, x, y) => {
      if (t[i] !== WATER || S.f[i]) return;
      const o = F.s[i] - s,
        d = F.d[i];
      if (Math.abs(o) > a) return;
      const n = vn(F.s[i] * 0.28, d * 0.95, sd + 643),
        z = Math.abs(o - d * sk) < 1.15;
      if (z || n > 1 - (p || 0.5) - 0.12 * (1 - Math.abs(o) / a)) {
        t[i] = DIRT;
        S.r[i] = R_ROCKS;
        e[i] = Math.min(0, e[i] + 1);
        K.push(i);
      }
    });
  };
  // a bridge over the river l near s, where and whichever way it is shortest. f: the way it runs, from a (before) to b
  Z.span = (l, s, w, fl, o) => {
    const wet = (u, v) => {
        const i = Z.iu(u, v);
        return i >= 0 && t[i] >= WATER && !S.f[i];
      },
      run = (u, v, du, dv) => {
        if (!wet(u, v)) return 99;
        let n = 1;
        for (const g of [-1, 1]) for (let k = 1; k < 30 && wet(u + du * k * g, v + dv * k * g); k++) n++;
        return n;
      };
    let m = null;
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
      const p = l.pt(s + d, 0);
      for (const [ax, du, dv] of [
        ['u', 1, 0],
        ['v', 0, 1]
      ]) {
        const c = run(p[0], p[1], du, dv) + run(p[0] + dv, p[1] + du, du, dv) + Math.abs(d) * 0.7;
        if (!m || c < m[0]) m = [c, p, ax, du, dv];
      }
    }
    const B = m && m[0] < 60 ? Z.bridge(...m[1], m[2], w, fl, o) : null;
    if (B) B.f = [m[3], m[4]];
    return B;
  };
  // flat stones across the river, each a step from the next, the river running between them
  Z.stones = (l, s) => {
    const w = l.w(s) + 1.2,
      f = l.tan(s),
      v = Math.abs(f[2]) >= Math.abs(f[3]);
    let on = 1;
    const [cu, cv] = [f[0], f[1]];
    for (let d = -Math.ceil(w) - 3; d <= w + 3; d++) {
      const p = v
          ? [cu + (vn(d * 0.7, s, sd + 644) > 0.62 ? 1 : 0), cv + d]
          : [cu + d, cv + (vn(d * 0.7, s, sd + 644) > 0.62 ? 1 : 0)],
        i = Z.iu(...p);
      if (i < 0 || t[i] !== WATER || S.f[i]) continue;
      if (on) {
        t[i] = STONE;
        S.r[i] = 0;
        e[i] = 0;
        K.push(i);
      }
      on = !on;
    }
  };
  // where a river has undercut the ground: a strip along side g of it from s0 to s1 stands h high, straight up from the water
  Z.bluff = (l, g, s0, s1, dp, h) => {
    const F = l.F;
    Z.each((i, u, v, x, y) => {
      if (t[i] >= WATER || S.f[i] || (F.d[i] < 0 ? -1 : 1) !== g) return;
      const d = Math.abs(F.d[i]),
        s = F.s[i];
      if (s < s0 || s > s1) return;
      const m = (s - s0) / (s1 - s0),
        w = dp * Math.pow(Math.sin(Math.PI * m), 0.55) * (1 + 0.3 * (vn(x * 0.16, y * 0.16, sd + 645) - 0.5));
      if (d < w) {
        e[i] = cl(h + Math.round(fbm(x / 14, y / 14, sd + 6) * 1.4), -8, 24);
        S.r[i] = 0;
      }
    });
  };
  // a camp round a fire at (u,v): n tents in a half circle open toward angle a, a cart and goods
  Z.camp = (b, u, v, a, n, o) => {
    o = o || {};
    Z.hearth(b, u, v, 0.95);
    for (let j = 0; j < n; j++) {
      const z = a + Math.PI + (j - (n - 1) / 2) * (n > 3 ? 0.8 : 0.95),
        R = 4.1 + (j & 1) * 0.5;
      Z.tent(b, u + Math.cos(z) * R, v + Math.sin(z) * R, -Math.cos(z), -Math.sin(z), 0.92);
    }
    Z.gear(b, u, v, [
      ...(o.cart === 0 ? [] : [['C', Math.cos(a + 1.1) * 4.6, Math.sin(a + 1.1) * 4.6, 0.9]]),
      ['X', Math.cos(a - 1) * 2.6, Math.sin(a - 1) * 2.6, 0.8],
      ['B', Math.cos(a - 1.3) * 3.2, Math.sin(a - 1.3) * 3.2, 0.75],
      ['X', Math.cos(a + 0.5) * 3, Math.sin(a + 0.5) * 3, 0.75]
    ]);
  };
  // n things set down one after another where the ground is barest: each goes to the best of a few places picked at random, the
  // one furthest from anything to hide behind. ok(u,v,i): where they may stand, f(u,v): sets one down
  Z.fill = (n, ok, f, lo) => {
    const c = distTo(covMask(), 14),
      C = [],
      was = [];
    lo = lo || 2.5;
    Z.each((i, u, v) => {
      if (c[i] >= lo && t[i] < WATER && !S.f[i] && !(S.c[i] & C_PATH) && ok(u, v, i)) C.push([u, v, c[i]]);
    });
    for (let j = 0; j < n && C.length; j++) {
      let h = null;
      for (let z = 0; z < 9; z++) {
        const [u, v, g] = C[(b() * C.length) | 0];
        let d = g;
        for (const w of was) d = Math.min(d, Math.hypot(w[0] - u, w[1] - v) - 1);
        if (!h || d > h[0]) h = [d, u, v];
      }
      if (h[0] < lo) continue;
      was.push([h[1], h[2]]);
      if (Z.free(h[1], h[2], 0.8)) f(h[1], h[2]);
    }
  };
  Z.icy = (i, h) => {
    e[i] = h;
    t[i] = GRASS;
    S.r[i] = R_ICE;
    S.b[i] = 0;
    S.g[i] &= ~G_BIOME;
    K.push(i);
  };
  // a stack of felled trunks along angle a
  Z.stack = (u, v, a, n, s) => {
    const c = Math.cos(a),
      q = Math.sin(a),
      h = 1.5 * (s || 1);
    if (!Z.free(u, v, 1.2)) return;
    for (let j = 0; j < n; j++) {
      const o = (j - (n - 1) / 2) * 0.52,
        f = (b() - 0.5) * 0.5;
      Z.put(b, u - q * o - c * (h + f), v + c * o - q * (h + f), {t: 'l', du: c * h * 2, dv: q * h * 2, s: 0.85});
    }
  };
  Z.stones2 = (u, v, n, R, s) => Z.rocks(b, u, v, n, R, s);
  return Z;
}
const HP = Math.PI / 2;
// River ford
//   bridge  a road over a timber bridge, a gravel ford on one side of it, stepping stones on the other, a bluff above the far end
//   braid   a wide stony bed with the river split into threads, an island standing in the middle
//   bend    the river turns hard against a high bank; a low beach lies inside the turn, the ford between them
//   meet    two streams run together; the point between them can be reached over either, or from below where they meet
LAYOUTS.ford = ['bridge', 'braid', 'bend', 'meet'];
SCF.ford = (RG, sd, am) => {
  const Z = wKit(RG, sd, 'ford'),
    kind = layOf('ford'),
    r = Z.R_('plan'),
    {U, V, k, e, t, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 10),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.22,
    g = r() < 0.5 ? -1 : 1,
    o = r() < 0.5 ? -1 : 1;
  // willows and alders along the banks in stretches, woods further off
  const green = (l, far) => {
    const F = l.F;
    Z.wood(
      wd,
      (u, v, i) => {
        const p = l.q(u, v),
          d = Math.abs(p[1]) - l.w(p[0]);
        return d < 1
          ? 0
          : d < 4
            ? vn(p[0] * 0.1, p[1] > 0 ? 3 : 8, sd + 646) > 0.56
              ? 0.55
              : 0
            : d > (far || 9)
              ? 0.8 * sm(0.44, 0.6, vn(u * 0.075, v * 0.075, sd + 647))
              : 0;
      },
      {st: 1.5}
    );
    Z.each((i, u, v, x, y) => {
      if (t[i] > DIRT || S.f[i] || S.r[i] || S.c[i] & C_PATH) return;
      const d = Math.abs(F.d[i]) - l.w(F.s[i]);
      if (d < 2.2 && e[i] < 3 && vn(F.s[i] * 0.13, F.d[i] > 0 ? 5 : 11, sd + 648) > 0.58) S.r[i] = R_REEDS;
    });
  };
  // a cart, a barrier and goods where the crossing is held
  const post = (p, du, dv) => {
    const at = (a, c) => [p[0] + du * a - dv * c, p[1] + dv * a + du * c];
    let z = at(2.4, -1.9);
    if (Z.free(...z, 0.8)) Z.put(b, ...z, {t: 'V', s: 0.95, a: Z.ang(-dv, du)});
    z = at(3, 2.1);
    if (Z.free(...z, 0.8)) Z.put(b, ...z, {t: 'V', s: 0.9, a: Z.ang(-dv, du) + 0.3});
    Z.gear(b, ...at(5, 3.6), [
      ['C', 0, 0, 0.95],
      ['X', 2.2, 0.6, 0.8],
      ['B', 1.8, -1, 0.75]
    ]);
  };
  Z.ground(2.4);
  if (kind === 'bridge') {
    const l = Z.stream(Z.course(r, u0, v0, V * 0.5), 2 * q + 0.5),
      s0 = l.q(u0, v0)[0],
      B = Z.bridge(u0, v0, 'v', 2, 1),
      A = B
        ? g * (B.b[1] - B.a[1]) > 0
          ? [B.a, B.b]
          : [B.b, B.a]
        : [
            [u0, v0 - g * 4],
            [u0, v0 + g * 4]
          ],
      h = B ? B.h : 1,
      sf = s0 + o * (13 + 3 * r()) * q,
      ss = s0 - o * (12 + 3 * r()) * q,
      side = l.q(...A[1])[1] > 0 ? 1 : -1,
      at = (s, d) => l.pt(s, d * side);
    Z.way(r, A[1], g * (HP + (r() - 0.5) * 0.9), 2, 'd', {h0: h, by: [[A[1][0], A[1][1] + g * 3]]});
    Z.way(r, A[0], -g * (HP + (r() - 0.5) * 0.9), 2, 'd', {h0: h, by: [[A[0][0], A[0][1] - g * 3]]});
    // the bluff stands over the far bank between the bridge and the ford; the way up from the road is the short one
    const kn = at(s0 + o * 7.2 * q, l.w(s0) + 5.6 * q),
      ax = Math.atan2(...(z => [z[3], z[2]])(l.tan(s0 + o * 7 * q)));
    Z.rise(
      ...kn,
      (4.8 + r()) * q,
      (3.8 + 0.7 * r()) * q,
      ax,
      fs,
      [Math.atan2(A[1][1] + g * 4 - kn[1], A[1][0] - kn[0]), ax + (o * Math.cos(ax) > 0 ? 0.35 : Math.PI - 0.35)],
      {rock: 1}
    );
    Z.bars(l, sf, 3.1 * q, 0.36);
    Z.road(
      [
        [A[0][0] + (r() - 0.5) * 2, A[0][1] - g * 9 * q],
        at(sf - o * 2, -(l.w(sf) + 5)),
        at(sf, -(l.w(sf) + 1)),
        at(sf, 0),
        at(sf, l.w(sf) + 1),
        at(sf + o * 2, l.w(sf) + 7 * q),
        [A[1][0], A[1][1] + g * 13 * q]
      ],
      2,
      't',
      {ford: 1, cut: 1}
    );
    Z.stones(l, ss);
    Z.road([[A[0][0], A[0][1] - g * 6 * q], at(ss + o * 2, -(l.w(ss) + 4)), at(ss, -(l.w(ss) + 1.6))], 1, 't', {
      cut: 1
    });
    Z.road([at(ss, l.w(ss) + 1.6), at(ss, l.w(ss) + 6 * q), [A[1][0] - 0, A[1][1] + g * 10 * q]], 1, 't', {cut: 1});
    const hp = at(s0 - o * 6 * q, l.w(s0) + 6.5 * q),
      z = Z.spot(...hp, 3, 3, 4),
      hs =
        T > 1 || r() < 0.5
          ? Z.house(Math.round(z[0]) - 2, Math.round(z[1]) - 1.5, Math.round(z[0]) + 2, Math.round(z[1]) + 1.5, 0, -g, {
              k: 'cottage',
              mat: 2,
              rooms: 1
            })
          : null;
    if (hs) Z.stack(z[0] + o * -4.6, z[1] + g * 0.5, 0, 4, 0.8);
    post(A[1], 0, g);
    Z.rocks(b, ...at(ss - o * 3, -(l.w(ss) + 2.6)), 4, 2, 1.2);
    green(l, 11);
    Z.smooth();
    Z.done('bridge', [A[1][0], A[1][1] + g * 3, 3.6 * q + 1.4], {hut: hs}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[0] - s0) < 9 * q && p[1] * side > -4 && p[1] * side < 12 * q;
    });
  } else if (kind === 'braid') {
    const l = Z.line(Z.course(r, u0, v0, V * 0.34), 7),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      Wb = (8.6 + 1.8 * r()) * q,
      bw = s => Wb * (0.82 + 0.36 * vn(s * 0.06, 3, sd + 650)),
      ph = r() * 6.28,
      f = (0.105 + 0.03 * r()) / q,
      th = [0, 1, 2].map(
        j => s => bw(s) * (0.72 * Math.sin(s * f + ph + j * 2.09) + 0.16 * (vn(s * 0.13, j, sd + 651) - 0.5))
      ),
      wt = [1.35, 1.05, 0.95].map(v => v * q + 0.25);
    l.F = F;
    l.w = bw;
    // the bed: stones, sand and willow scrub, a cut bank on one side and an easy slope on the other
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.5 * Z.n(x, y, 0.3, 652),
        w = bw(s),
        a = Math.abs(d) - w;
      if (a > 0) {
        const hi = d * o > 0;
        e[i] = hi
          ? Math.max(e[i], 0) + (vn(s * 0.05, 2, sd + 653) > 0.36 ? 3 : 2)
          : Math.min(e[i], Math.round(a * 0.6) + 1);
        return;
      }
      let wet = 0;
      for (let j = 0; j < 3; j++)
        if (Math.abs(d - th[j](s)) < wt[j] * (0.75 + 0.5 * vn(s * 0.16, j + 5, sd + 654))) wet = 1;
      if (wet) {
        t[i] = WATER;
        e[i] = -1;
        return;
      }
      e[i] = 0;
      t[i] = DIRT;
      const n = vn(x * 0.22, y * 0.22, sd + 655);
      S.r[i] = n > 0.56 ? R_ROCKS : 0;
      if (n < 0.3) {
        t[i] = GRASS;
        S.r[i] = n < 0.2 ? R_BUSH : 0;
      }
    });
    // the island: what the river has not carried off yet
    const kn = l.pt(s0, (r() - 0.5) * 2),
      ax = Math.atan2(...(z => [z[3], z[2]])(l.tan(s0)));
    Z.blob(
      ...kn,
      (9 + r()) * q,
      (6.6 + r()) * q,
      ax,
      656,
      i => {
        if (t[i] === WATER || t[i] < STONE) {
          t[i] = GRASS;
          S.r[i] = 0;
          e[i] = 1;
        }
      },
      0.3
    );
    Z.rise(
      ...kn,
      (6.4 + r()) * q,
      (4 + 0.7 * r()) * q,
      ax,
      fs,
      [ax + 0.25, ax + Math.PI + 0.4, ax + HP * (r() < 0.5 ? 1 : -1)],
      {n: 3}
    );
    // two ways over: the cart track across the shallowest place, a path by the drift logs jammed on the island's upstream end
    const cr = (s, w, m) => {
      const a = l.pt(s, -Wb - 6 * q),
        c = l.pt(s, Wb + 6 * q);
      Z.road(
        [
          Z.rim(...a, Math.atan2(a[1] - c[1], a[0] - c[0]) + (r() - 0.5) * 0.7),
          a,
          l.pt(s, -Wb * 0.5),
          l.pt(s + g * 1.5, 0),
          l.pt(s, Wb * 0.5),
          c,
          Z.rim(...c, Math.atan2(c[1] - a[1], c[0] - a[0]) + (r() - 0.5) * 0.7)
        ],
        w,
        m,
        {ford: 1, cut: 1}
      );
    };
    cr(s0 + g * (12 + 2 * r()) * q, 2, 'd');
    cr(s0 - g * (14 + 3 * r()) * q, 1, 't');
    for (let j = 0; j < 9; j++) {
      const p = l.pt(s0 - g * (8.5 + 2.5 * b()) * q, (b() - 0.5) * 8 * q),
        a = ax + HP + (b() - 0.5) * 1.2,
        h = 1.1 + 0.9 * b();
      if (Z.iu(...p) >= 0)
        Z.put(b, p[0] - Math.cos(a) * h, p[1] - Math.sin(a) * h, {
          t: 'l',
          du: Math.cos(a) * h * 2,
          dv: Math.sin(a) * h * 2,
          s: 0.8
        });
    }
    for (let j = 0; j < 8; j++) {
      const p = l.pt(s0 + (b() * 2 - 1) * U * 0.8, (b() * 2 - 1) * Wb * 0.8),
        i = Z.iu(...p);
      if (i < 0 || t[i] >= WATER || S.c[i] & C_PATH) continue;
      b() < 0.5
        ? Z.rocks(b, ...p, 3, 1.7, 1.3)
        : Z.wood(wd, (u, v) => (Math.hypot(u - p[0], v - p[1]) < 2 ? 0.7 : 0), {t: 'b', st: 1});
    }
    // breaks in the cut bank
    for (const z of [-1, 1]) {
      const s = s0 + z * (16 + 6 * r()) * q;
      Z.cut([l.pt(s, o * (bw(s) - 2)), l.pt(s + z * 2, o * (bw(s) + 5))], 2);
    }
    Z.wood(
      wd,
      (u, v) => {
        const p = l.q(u, v),
          d = Math.abs(p[1]) - bw(p[0]);
        return d < 2.5 ? 0 : 0.8 * sm(0.42, 0.58, vn(u * 0.075, v * 0.075, sd + 647));
      },
      {st: 1.5}
    );
    Z.put(b, ...kn, {t: 'F', s: 0.8});
    Z.gear(b, ...kn, [
      ['T', 2.6 * q, -0.5, 0.9],
      ['X', -2, 1, 0.8],
      ['B', -2.4, -0.2, 0.75]
    ]);
    Z.smooth();
    Z.done('braid', [...kn, 4 * q + 1], {}, (u, v) => Math.hypot(u - kn[0], v - kn[1]) < 9 * q);
  } else if (kind === 'bend') {
    const m = [u0, v0 + 7 * q],
      w1 = (9 + 2 * r()) * q,
      tp = -V * (0.35 + 0.3 * r()),
      l = Z.stream(
        [
          [-U - 7, tp],
          [-U * 0.55 + u0 * 0.4, tp * 0.8 + m[1] * 0.12],
          [m[0] - w1 * 1.35, m[1] - 9 * q],
          [m[0] - w1 * 0.75, m[1] - 1.5 * q],
          [m[0], m[1]],
          [m[0] + w1 * 0.75, m[1] - 1.5 * q],
          [m[0] + w1 * 1.35, m[1] - 9 * q],
          [U * 0.55 + u0 * 0.4, tp * 0.5 + m[1] * 0.12],
          [U + 7, tp * (0.6 + 0.7 * r())]
        ],
        s => (2.1 + 0.5 * vn(s * 0.08, 3, sd + 657)) * q + 0.4
      ),
      s0 = l.q(...m)[0],
      side = l.q(m[0], m[1] + 4)[1] > 0 ? 1 : -1,
      at = (s, d) => l.pt(s, d * side),
      L = (20 + 3 * r()) * q,
      sf = s0 - o * (5 + 2 * r()) * q;
    Z.bluff(l, side, s0 - L, s0 + L, (12 + 2 * r()) * q, fs);
    // the beach inside the turn: gravel by the water, then flood grass; drift logs along the last high-water line
    Z.each((i, u, v, x, y) => {
      const d = -l.F.d[i] * side - l.w(l.F.s[i]),
        s = l.F.s[i];
      if (d <= 0 || d > 6.5 * q || Math.abs(s - s0) > L * 0.8 || t[i] >= WATER) return;
      e[i] = d < 3 ? 0 : 1;
      const n = vn(x * 0.25, y * 0.25, sd + 658);
      if (d < 4.2 * q) {
        t[i] = DIRT;
        S.r[i] = n > 0.6 ? R_ROCKS : 0;
      } else if (n > 0.62) S.r[i] = R_GRASS;
    });
    for (let j = 0; j < 5; j++) {
      const s = s0 + (b() * 2 - 1) * 12 * q,
        p = at(s, -(l.w(s) + 4.2 * q + b())),
        z = l.tan(s),
        a = Math.atan2(z[3], z[2]) + (b() - 0.5) * 0.5,
        h = 1 + 0.8 * b();
      if (Z.free(...p, 0.8))
        Z.put(b, p[0] - Math.cos(a) * h, p[1] - Math.sin(a) * h, {
          t: 'l',
          du: Math.cos(a) * h * 2,
          dv: Math.sin(a) * h * 2,
          s: 0.8
        });
    }
    // the road comes down through the bank in a cutting, over the ford, and away across the flat; two gullies up the back of the
    // bank and a fisherman's path down its face to a wading place
    Z.bars(l, sf, 2.9 * q, 0.34);
    const top = at(sf - o * 3, 13 * q),
      dn = at(sf, -(l.w(sf) + 2));
    Z.road(
      [
        Z.rim(...top, HP + (r() - 0.5) * 0.8),
        [top[0] - o * 2, top[1] + 5],
        top,
        at(sf - o * 1.5, 7 * q),
        at(sf, l.w(sf) + 0.8),
        at(sf, 0),
        dn,
        at(sf + o * 2, -9 * q),
        [u0 + (r() - 0.5) * 8, v0 - 9 * q],
        Z.rim(u0, v0 - 9 * q, -HP + (r() - 0.5) * 0.9)
      ],
      2,
      'd',
      {ford: 1, cut: 1, g: 1.2}
    );
    const s2 = s0 + o * (9 + 2 * r()) * q;
    Z.bars(l, s2, 1.4, 0.2);
    Z.cut([at(s2 + o * 4, 11 * q), at(s2 + o * 2, 6.5 * q), at(s2, l.w(s2) + 0.6)], 1, {rough: 0.15});
    for (const z of [-1, 1]) {
      const s = s0 + z * L * 0.62;
      Z.cut([at(s + z * 3, (13 + fs * 0.5) * q + 2), at(s, 8 * q)], 2);
    }
    const mp = at(sf + o * 4.5 * q, l.w(s0) + 4.4 * q);
    Z.gear(b, ...mp, [
      ['V', -o * 1.2, -2, 0.9, 0],
      ['X', 1.4, 0.8, 0.85],
      ['X', 2.2, 0.2, 0.75],
      ['B', -1.2, 1.4, 0.8],
      ['F', 0.4, 2.8, 0.8]
    ]);
    Z.rocks(b, ...at(s0, l.w(s0) + 2), 4, 1.8, 1.25);
    for (let j = 0; j < 4; j++) Z.rocks(b, ...at(s0 + (b() * 2 - 1) * 13 * q, -(l.w(s0) + 2 + 4 * b())), 3, 1.4, 1.2);
    Z.wood(
      wd,
      (u, v) => {
        const p = l.q(u, v),
          d = p[1] * side,
          a = Math.abs(p[0] - s0);
        return d > 0
          ? d > 5 * q &&
            (d < 13 * q && a < L ? vn(u * 0.12, v * 0.12, sd + 659) > 0.6 : vn(u * 0.075, v * 0.075, sd + 647) > 0.5)
            ? 0.7
            : 0
          : d < -10 * q
            ? 0.75 * sm(0.46, 0.6, vn(u * 0.075, v * 0.075, sd + 647))
            : 0;
      },
      {st: 1.5}
    );
    Z.smooth();
    Z.done('bend', [...mp, 4 * q + 1], {}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[0] - s0) < 15 * q && Math.abs(p[1]) < 13 * q;
    });
  } else {
    const c = [u0, v0 + 4 * q],
      a1 = -HP - (0.44 + 0.22 * r()),
      a2 = -HP + (0.44 + 0.22 * r()),
      arm = (a, z) => {
        const y = (r() - 0.5) * 0.5,
          h = (m, f) => [c[0] + Math.cos(a + m) * f * q, c[1] + Math.sin(a + m) * f * q * 0.95];
        return [Z.rim(...c, a + z * 0.22 - y * 0.5), h(z * 0.16 + y, 27), h(z * 0.1 - y * 0.7, 19), h(0, 10)];
      },
      w = s => 1.45 * q + 0.3 + 0.4 * vn(s * 0.1, 3, sd + 660),
      j = (r() - 0.5) * 10,
      l = Z.stream(
        [...arm(a1, -1), c, [c[0] + j * 0.5, c[1] + 9 * q], [c[0] + j, V * 0.75], [c[0] + j * 1.5, V + 7]],
        w
      ),
      l2 = Z.stream([...arm(a2, 1), c], w),
      sc = l.q(...c)[0];
    // below the point the river is the two together
    Z.each((i, u, v) => {
      if (l.F.s[i] > sc - 1 && Math.abs(l.F.d[i]) < w(l.F.s[i]) * 1.55 + 0.4 && !S.f[i]) {
        t[i] = WATER;
        e[i] = -1;
        S.r[i] = 0;
      }
    });
    const kn = [c[0] + (r() - 0.5) * 2, c[1] - 9.4 * q];
    const f1 = l.q(c[0] + Math.cos(a1) * 20 * q, c[1] + Math.sin(a1) * 19 * q)[0],
      f2 = l2.q(c[0] + Math.cos(a2) * 20 * q, c[1] + Math.sin(a2) * 19 * q)[0],
      p1 = l.pt(f1, 0),
      p2 = l2.pt(f2, 0),
      in1 = [p1[0] + 4.5 * q, p1[1] - 1],
      in2 = [p2[0] - 4.5 * q, p2[1] - 1],
      bk = [kn[0] + (r() - 0.5) * 3, Math.min(p1[1], p2[1], kn[1] - 11 * q) - 1];
    // the point between them, undercut on both sides; the road passes behind it on the level
    const sd1 = Math.sign(l.q(...kn)[1]),
      sd2 = Math.sign(l2.q(...kn)[1]),
      rl = [p1, in1, bk, in2, p2],
      off = (u, v) => {
        let m = 99;
        for (let j = 0; j < 4; j++) {
          const [x0, y0] = rl[j],
            dx = rl[j + 1][0] - x0,
            dy = rl[j + 1][1] - y0,
            z = cl(((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          m = Math.min(m, Math.hypot(u - x0 - dx * z, v - y0 - dy * z));
        }
        return m;
      };
    Z.blob(
      ...kn,
      6.6 * q,
      5.6 * q,
      0,
      661,
      (i, d, u, v) => {
        if (t[i] < WATER && Math.sign(l.q(u, v)[1]) === sd1 && Math.sign(l2.q(u, v)[1]) === sd2 && off(u, v) > 3)
          e[i] = 1 + fs;
      },
      0.3
    );
    const climb = (P, o) => {
      for (const i of Z.cut(P, 2, o)) {
        const d = 1 + fs - e[i];
        if (d > 0 && d < fs) e[i] = 1 + fs - 2 * Math.round(d / 2);
      }
    }; // in steps of 5 ft: a scramble, not a slope
    Z.bars(l, f1, 2.8 * q, 0.34);
    const B = Z.span(l2, f2, 2, 1),
      bo = B ? B.f : [1, 0];
    Z.road(
      [
        Z.rim(...p1, Math.PI - 0.4 + 0.6 * (r() - 0.5)),
        [p1[0] - 6 * q, p1[1] + 2],
        p1,
        in1,
        bk,
        B ? [B.a[0] - bo[0] * 2.5, B.a[1] - bo[1] * 2.5] : in2,
        B ? B.a : p2
      ],
      2,
      'd',
      {ford: 1, cut: 1, h1: B ? B.h : null}
    );
    if (B) Z.way(r, B.b, 0.4 + (r() - 0.5) * 0.6, 2, 'd', {h0: B.h, by: [[B.b[0] + bo[0] * 3, B.b[1] + bo[1] * 3]]});
    // from the back up onto the point, and the way up from below where the streams have piled their stones
    const sg = r() < 0.5 ? -1 : 1;
    climb([
      [kn[0] - sg * 3.4 * q, kn[1] - 5.6 * q - fs * 0.6 - 1],
      [kn[0] - sg * 2.4 * q, kn[1] - 4 * q],
      [kn[0] - sg, kn[1] - 1]
    ]);
    Z.bars(l, sc + 3.5 * q, 3 * q, 0.36);
    climb(
      [
        [c[0] + 0.5, c[1] + 1],
        [c[0], c[1] - 3.4 * q],
        [kn[0], kn[1] + 1.4 * q]
      ],
      {no: 0}
    );
    if (fs > 5)
      climb([
        [kn[0] + sg * (5.6 * q + 1), kn[1] - 6.4 * q],
        [kn[0] + sg * 4 * q, kn[1] - 2.6 * q],
        [kn[0] + sg * 1.5, kn[1]]
      ]);
    for (const z of [-1, 1])
      Z.way(r, [c[0] + z * (w(sc) * 1.5 + 3) + j * 0.2, c[1] + 4 * q], z > 0 ? 0.45 : Math.PI - 0.45, 1, 't', {cut: 1});
    // the tent, where the top is level
    const flat = (u, v) => {
        let n = 0;
        for (let y = -1.5; y <= 1.5; y += 0.75)
          for (let x = -1.5; x <= 1.5; x += 0.75) {
            const i = Z.iu(u + x, v + y);
            if (i < 0 || e[i] !== 1 + fs) n++;
          }
        return n;
      },
      tn = [
        [1.9, -1.7],
        [-1.9, -1.7],
        [2.6, 0.4],
        [-2.6, 0.4],
        [0, -2.6]
      ]
        .map(([x, y]) => [sg * x * q, y * q])
        .sort((a, c) => flat(kn[0] + a[0], kn[1] + a[1]) - flat(kn[0] + c[0], kn[1] + c[1]))[0];
    Z.put(b, kn[0], kn[1] - 0.5, {t: 'F', s: 0.85});
    Z.gear(b, ...kn, [
      ...(flat(kn[0] + tn[0], kn[1] + tn[1]) < 6 ? [['T', ...tn, 0.9]] : []),
      ['X', 2.3, -1, 0.85],
      ['B', 2.6, 0.4, 0.75],
      ['V', 0.2, 2.8 * q, 0.95, 0]
    ]);
    if (B) Z.gear(b, B.a[0] - 3.6, B.a[1] - 2.4, [['C', 0, 0, 0.95]]);
    for (let i = 0; i < 5; i++) Z.rocks(b, c[0] + (b() - 0.5) * 6 * q, c[1] + (2 + 4 * b()) * q, 3, 1.3, 1.2);
    Z.wood(
      wd,
      (u, v) => {
        const d = Math.min(Math.abs(l.q(u, v)[1]), Math.abs(l2.q(u, v)[1])),
          n = vn(u * 0.075, v * 0.075, sd + 647);
        return d < 2.6 || Math.hypot(u - kn[0], v - kn[1]) < 6 * q
          ? 0
          : d < 5
            ? n > 0.55
              ? 0.5
              : 0
            : 0.8 * sm(0.44, 0.6, n);
      },
      {st: 1.5}
    );
    Z.each(i => {
      if (t[i] < STONE && !S.f[i] && !S.r[i] && !(S.c[i] & C_PATH) && e[i] < 3) {
        const d = Math.min(Math.abs(l.F.d[i]), Math.abs(l2.F.d[i]));
        if (d < w(0) * 1.3 + 2 && vn((i % W) * 0.16, ((i / W) | 0) * 0.16, sd + 648) > 0.6) S.r[i] = R_REEDS;
      }
    });
    Z.smooth();
    Z.done('meet', [...kn, 3.8 * q + 1], {bridge: B}, (u, v) => Math.hypot(u - kn[0], v - kn[1]) < 10 * q);
  }
};
// Forest
//   glade   a clearing with a reason: a giant tree has come down, charcoal burners work there, or something dens under a rock
//   hollow  a stream in a deep hollow, crossed on trunks, with the forest floor a step above it on both sides
//   rise    a long outcrop of rock among the trees, a gully up each side
//   rides   woodcutters' rides, straight cuts through the trees that meet at their camp; stacks of logs, a field of stumps
LAYOUTS.forest = ['glade', 'hollow', 'rise', 'rides'];
SCF.forest = (RG, sd, am) => {
  const Z = wKit(RG, sd, 'forest'),
    kind = layOf('forest'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 10),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.36,
    v0 = (r() - 0.5) * V * 0.3,
    a0 = r() * 6.283,
    // how thick the trees stand: a close forest with thin places in it, and here and there a gap where one has fallen
    thick = (u, v) =>
      0.46 +
      0.42 * sm(0.32, 0.56, vn(u * 0.085, v * 0.085, sd + 671)) -
      0.6 * sm(0.72, 0.8, vn(u * 0.16 + 9, v * 0.16, sd + 672)),
    grow = f => Z.wood(wd, f, {st: 1.62, br: 0.74}),
    fern = f =>
      Z.each((i, u, v, x, y) => {
        if (
          t[i] < STONE &&
          !S.f[i] &&
          !S.r[i] &&
          !(S.c[i] & C_PATH) &&
          f(u, v) > 0.2 &&
          vn(x * 0.13, y * 0.13, sd + 673) * dK() > 0.66
        )
          S.r[i] = R_BUSH;
      }),
    fallen = (u, v, a, h, s) => {
      const c = Math.cos(a),
        z = Math.sin(a);
      if (Z.iu(u, v) < 0 || !Z.free(u, v, 1.4)) return;
      Z.put(b, u - c * h, v - z * h, {t: 'l', du: c * h * 2, dv: z * h * 2, s: s || 1});
      const p = [u - c * (h + 1), v - z * (h + 1)],
        i = Z.iu(...p);
      if (i >= 0 && t[i] < STONE && !(S.c[i] & C_PATH)) {
        t[i] = DIRT;
        Z.put(b, ...p, {t: 'b', s: 0.8});
      }
    };
  Z.ground(3);
  if (kind === 'glade') {
    const why = ['tree', 'coal', 'den'][Math.floor(r() * 3)],
      R = (9 + 2 * r()) * q,
      Rv = R * (0.78 + 0.15 * r()),
      gl = (u, v) => Math.hypot((u - u0) / R, (v - v0) / Rv) * (1 + 0.45 * (vn(u * 0.13, v * 0.13, sd + 674) - 0.5));
    Z.level(u0, v0, R * 0.7, 1, {valueOf: () => 5});
    const kn = [u0 + Math.cos(a0) * (R + 2.5 * q), v0 + Math.sin(a0) * (Rv + 2.5 * q)];
    Z.rise(...kn, (5 + r()) * q, (3.8 + r()) * q, a0 + HP, fs, [a0 + Math.PI - 0.4, a0 + 0.5], {rock: 1});
    const dirs = [a0 + 1.5 + 0.4 * r(), a0 + 3.1 + 0.5 * r(), a0 - 1.5 - 0.5 * r()];
    dirs.forEach((a, j) =>
      Z.way(
        r,
        [u0 + Math.cos(a) * R * 0.55, v0 + Math.sin(a) * Rv * 0.55],
        a,
        j === 1 ? 2 : 1,
        j === 1 && why === 'coal' ? 'd' : 't',
        {wig: 0.2, cut: 1}
      )
    );
    if (why === 'tree') {
      // it came down across the clearing and tore its roots out of the ground
      const a = a0 + HP + (r() - 0.5) * 0.7,
        c = Math.cos(a),
        z = Math.sin(a),
        h = R * 0.72,
        ro = [u0 - c * (h + 1.6), v0 - z * (h + 1.6)];
      Z.put(b, u0 - c * h, v0 - z * h, {t: 'l', du: c * h * 2, dv: z * h * 2, s: 2.7});
      for (let j = 0; j < 7; j++) {
        const f = 0.25 + 0.75 * b(),
          g = (b() < 0.5 ? -1 : 1) * (1.1 + 1.7 * b()),
          p = [u0 + c * h * f * 1.15 - z * g, v0 + z * h * f * 1.15 + c * g];
        Z.put(b, p[0], p[1], {t: 'l', du: (c * 0.7 - z * g * 0.5) * 1.7, dv: (z * 0.7 + c * g * 0.5) * 1.7, s: 0.7});
      }
      for (let j = 0; j < 9; j++) {
        const f = 0.45 + 0.7 * b(),
          g = (b() * 2 - 1) * 3.2,
          p = [u0 + c * h * f * 1.15 - z * g, v0 + z * h * f * 1.15 + c * g];
        if (Z.free(...p, 0.5)) Z.put(b, ...p, {t: 'b', s: 0.8 + 0.4 * b()});
      }
      Z.blob(
        ro[0] - c * 1.4,
        ro[1] - z * 1.4,
        2.4,
        1.7,
        a + HP,
        675,
        (i, d) => {
          if (t[i] < WATER) {
            e[i] = d < 0.6 ? 0 : 1;
            t[i] = DIRT;
            S.r[i] = 0;
          }
        },
        0.3
      );
      Z.rocks(b, ...ro, 6, 1.6, 1.15);
    } else if (why === 'coal') {
      for (const [f, g] of [
        [-0.42, 0.2],
        [0.1, -0.5]
      ].slice(0, 1 + (T > 1 || r() < 0.5 ? 1 : 0))) {
        const p = [u0 + f * R, v0 + g * Rv];
        Z.blob(
          ...p,
          2.5,
          2.4,
          0,
          676,
          (i, d) => {
            if (t[i] < WATER) {
              t[i] = DIRT;
              S.r[i] = 0;
              S.c[i] &= ~C_PATH;
              e[i] = d < 0.45 ? 4 : d < 0.8 ? 2 : 1;
              K.push(i);
            }
          },
          0.12
        );
        Z.blob(
          ...p,
          4,
          3.8,
          0,
          676,
          i => {
            if (t[i] === GRASS) t[i] = DIRT;
          },
          0.3
        );
      }
      Z.stack(u0 + R * 0.45, v0 + Rv * 0.3, a0, 5, 0.9);
      Z.stack(u0 + R * 0.5, v0 + Rv * 0.62, a0 + 0.1, 4, 0.9);
      Z.stack(u0 - R * 0.1, v0 + Rv * 0.62, a0 + 1.5, 4, 0.8);
      Z.house(
        Math.round(u0 + R * 0.38) - 1,
        Math.round(v0 - Rv * 0.55) - 1,
        Math.round(u0 + R * 0.38) + 2,
        Math.round(v0 - Rv * 0.55) + 1,
        -1,
        0,
        {k: 'cottage', mat: 2, rooms: 1}
      );
      Z.gear(b, u0 + 1.5, v0 + 1.5, [
        ['C', 0.5, 1.2, 0.95],
        ['F', -1.8, -0.6, 0.8],
        ['X', 1.8, -1.4, 0.75]
      ]);
    } else {
      const p = [u0 + Math.cos(a0 + 2.4) * R * 0.45, v0 + Math.sin(a0 + 2.4) * Rv * 0.45];
      Z.rise(...p, 3.4 * q, 2.7 * q, a0, Math.max(3, Math.round(fs * 0.8)), [a0 + 0.3, a0 + Math.PI], {rock: 1, n: 2});
      const m = [p[0] + Math.cos(a0 - HP) * 2.4 * q, p[1] + Math.sin(a0 - HP) * 2.4 * q];
      for (let j = 0; j < 8; j++) {
        const z = [m[0] + (b() - 0.5) * 7, m[1] + (b() - 0.5) * 6];
        if (Z.free(...z, 0.4)) Z.put(b, ...z, b() < 0.75 ? {t: 'O', s: 0.7 + 0.4 * b(), a: b() * 6} : {t: 'K', s: 0.8});
      }
      Z.put(b, m[0] + 2.6, m[1] + 1.4, {t: 'R', s: 1.1, a: b() * 6});
    }
    for (let j = 0; j < 4; j++) {
      const a = b() * 6.283,
        d = 1.15 + 0.5 * b();
      fallen(u0 + Math.cos(a) * R * d, v0 + Math.sin(a) * Rv * d, b() * 3.14, 1.4 + b(), 1.1);
    }
    Z.stumps(b, u0, v0, R * 0.75, R * 1.15, why === 'coal' ? 16 : 5);
    const f = (u, v) => {
      const d = gl(u, v);
      return d < 0.98 ? 0 : d < 1.5 ? 0.75 : thick(u, v);
    };
    grow(f);
    fern(f);
    Z.each((i, u, v, x, y) => {
      if (gl(u, v) < 1.1 && t[i] === GRASS && !S.r[i] && !(S.c[i] & C_PATH) && vn(x * 0.2, y * 0.2, sd + 677) > 0.64)
        S.r[i] = R_GRASS;
    });
    Z.smooth();
    Z.done(
      'glade',
      [u0, v0, Math.min(R, Rv) * 0.42],
      {tree: why === 'tree', coal: why === 'coal', den: why === 'den'},
      (u, v) => gl(u, v) < 0.8
    );
  } else if (kind === 'hollow') {
    const P = Z.course(r, u0, v0, V * 0.52),
      l0 = Z.line(P, 7),
      s0 = l0.q(u0, v0)[0],
      F0 = l0.field(),
      bot = (s, g) => (4.6 + 4.4 * vn(s * 0.07, g + 3, sd + 678) + (Math.abs(s - s0) < 9 ? 1.6 : 0)) * q,
      st = [];
    Z.each((i, u, v, x, y) => {
      const s = F0.s[i],
        d = F0.d[i] + 0.6 * Z.n(x, y, 0.28, 679),
        g = d < 0 ? -1 : 1,
        w = bot(s, g);
      e[i] = Math.abs(d) < w ? Math.min(e[i], 1) : cl(fs + Math.max(0, Math.min(2, e[i])), -8, 24);
    });
    for (let s = 0; s <= l0.len; s += 5) st.push(l0.pt(s, (vn(s * 0.09, 4, sd + 680) - 0.5) * 5 * q));
    const l = Z.stream(st, s => (1 + 0.5 * vn(s * 0.12, 3, sd + 681)) * q + 0.25, {sl: 1.2}),
      g = r() < 0.5 ? -1 : 1,
      o = r() < 0.5 ? -1 : 1,
      sm_ = l.q(...l0.pt(s0, 0))[0],
      at = (s, d) => l0.pt(s, d * g);
    // the trail comes down one side in a cutting, over the trunks, and up the other side further along
    const B = Z.span(l, sm_, 1, 1, {bare: 1}),
      A = B
        ? (B.a[0] - at(s0, 9)[0]) ** 2 + (B.a[1] - at(s0, 9)[1]) ** 2 <
          (B.b[0] - at(s0, 9)[0]) ** 2 + (B.b[1] - at(s0, 9)[1]) ** 2
          ? [B.a, B.b]
          : [B.b, B.a]
        : [at(s0, 2), at(s0, -2)],
      up = (p, s1, gg, dd) => {
        const w = bot(s1, g * gg > 0 ? 1 : -1),
          z = l0.pt(s1, gg * g * (w + fs * 0.9 + 2));
        Z.road(
          [
            p,
            l0.pt((s0 + s1) / 2, gg * g * w * 0.55),
            l0.pt(s1, gg * g * (w - 1)),
            z,
            ...(() => {
              const a = Math.atan2(z[1] - l0.pt(s1, 0)[1], z[0] - l0.pt(s1, 0)[0]) + dd,
                m = Z.rim(...z, a);
              return [[(z[0] * 2 + m[0]) / 3 + (r() - 0.5) * 6, (z[1] * 2 + m[1]) / 3 + (r() - 0.5) * 5], m];
            })()
          ],
          1,
          't',
          {cut: 1, g: 1.5, no: 1}
        );
      };
    up(A[0], s0 + o * (7 + 2 * r()) * q, 1, (r() - 0.5) * 0.6);
    up(A[1], s0 - o * (8 + 3 * r()) * q, -1, (r() - 0.5) * 0.6);
    if (B) {
      const d = B.f;
      Z.put(b, B.a[0] + d[1] * 0.9, B.a[1] + d[0] * 0.9, {t: 'l', du: B.b[0] - B.a[0], dv: B.b[1] - B.a[1], s: 1});
    }
    // a second trunk further down, a place to wade, and gullies in the sides away from the trail
    const s2 = s0 - o * (17 + 4 * r()) * q;
    Z.span(l, l.q(...l0.pt(s2, 0))[0], 1, 1, {bare: 1});
    Z.bars(l, l.q(...l0.pt(s0 + o * (15 + 3 * r()) * q, 0))[0], 2 * q, 0.4);
    for (const [s, gg] of [
      [s2 - 2, 1],
      [s2 + 3, -1],
      [s0 + o * 17 * q, -1],
      [s0 + o * 20 * q, 1]
    ]) {
      const w = bot(s, g * gg > 0 ? 1 : -1),
        c = (r() - 0.5) * 4;
      Z.cut(
        [l0.pt(s, gg * g * (w - 2)), l0.pt(s + c * 0.5, gg * g * (w + 1)), l0.pt(s + c, gg * g * (w + fs * 0.6 + 2))],
        2,
        {no: 0}
      );
    }
    // what the slope has let go: boulders and trees in the bottom
    for (let j = 0; j < 8; j++) {
      const s = s0 + (b() * 2 - 1) * 26 * q,
        gg = b() < 0.5 ? -1 : 1,
        w = bot(s, gg),
        p = l0.pt(s, gg * (w - 1.2 - 1.4 * b()));
      b() < 0.6 ? Z.rocks(b, ...p, 4, 1.8, 1.3) : fallen(...p, b() * 3.14, 1.3 + b(), 1.05);
    }
    Z.gear(b, A[1][0], A[1][1], []);
    {
      const p = at(s0 + o * 2, -(bot(s0, -g) - 2.4));
      Z.put(b, ...p, {t: 'F', s: 0.8});
      Z.gear(b, ...p, [
        ['X', 1.6, 0.4, 0.8],
        ['B', -1.4, 0.8, 0.75]
      ]);
      const p2 = at(s0 - o * 3.4 * q, -(bot(s0, -g) - 2));
      const z = at(s0, 0);
      Z.tent(b, ...p2, z[0] - p2[0], z[1] - p2[1], 0.9);
    }
    const f = (u, v) => {
      const z = l0.q(u, v),
        w = bot(z[0], z[1] < 0 ? -1 : 1),
        d = Math.abs(z[1]) - w;
      return d < -1 ? (Math.abs(z[0] - s0) < 9 * q ? 0 : 0.18) : d < 0.8 ? 0 : d < 4 ? 0.6 : thick(u, v);
    };
    grow(f);
    fern(f);
    Z.each((i, u, v, x, y) => {
      if (e[i] < fs && t[i] < STONE && !S.r[i] && !(S.c[i] & C_PATH) && vn(x * 0.2, y * 0.2, sd + 682) > 0.66)
        S.r[i] = R_REEDS;
    });
    Z.smooth();
    Z.done('hollow', [...at(s0, -(2.4 * q)), 3.6 * q + 1.2], {log: B}, (u, v) => {
      const z = l0.q(u, v);
      return Math.abs(z[0] - s0) < 12 * q && Math.abs(z[1]) < bot(z[0], 1) + 1;
    });
  } else if (kind === 'rise') {
    const an = (r() - 0.5) * 1.1,
      ca = Math.cos(an),
      sa = Math.sin(an),
      L = (17 + 4 * r()) * q,
      bw = (r() - 0.5) * 0.018,
      l = Z.line(
        [-1.6, -0.8, 0, 0.8, 1.6].map(f => {
          const s = f * L,
            c = bw * s * s;
          return [u0 + ca * s - sa * c, v0 + sa * s + ca * c];
        }),
        7
      ),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      wd_ = s => {
        const f = Math.abs(s - s0) / L;
        return f > 1 ? 0 : (3.6 + 1.8 * vn(s * 0.11, 3, sd + 683)) * q * Math.sqrt(1 - f * f) + 1;
      },
      two = fs * 2 + 2 <= 22 && T > 1,
      h2 = (s, d) => two && Math.abs(s - s0 - ox * 4 * q) < 6.4 * q && Math.abs(d) < wd_(s) - 1.7 * q - 0.6,
      ox = r() < 0.5 ? -1 : 1;
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.5 * Z.n(x, y, 0.35, 684);
      if (Math.abs(s - s0) >= L) return;
      const w = wd_(s);
      if (Math.abs(d) < w) {
        e[i] = 1 + (h2(s, d) ? fs * 2 : fs);
        t[i] = vn(x * 0.24, y * 0.24, sd + 685) > 0.48 ? STONE : GRASS;
        S.r[i] = 0;
      } else if (Math.abs(d) < w + 3) e[i] = Math.min(e[i], 2);
    });
    // a gully up each side, one of them wide; the low end can be walked up; a path runs along the foot and one over the top
    const up = (s, g, w, x) =>
      Z.cut([l.pt(s - x * 2, g * (wd_(s) + fs * 0.7 + 3)), l.pt(s, g * (wd_(s) - 0.4)), l.pt(s + x * 2, 0)], w, {
        rough: 0.45
      });
    up(s0 - ox * (3 + 2 * r()) * q, 1, 2, ox);
    up(s0 - ox * (6 + 3 * r()) * q, -1, 2, ox);
    Z.cut([l.pt(s0 + ox * (L + fs + 2), 0), l.pt(s0 + ox * (L - 1), 0), l.pt(s0 + ox * (L - 5 * q - 2), 0)], 2, {
      rough: 0.2
    });
    if (two) {
      Z.cut([l.pt(s0 - ox * 5.6 * q - ox * fs * 0.5, 0), l.pt(s0 - ox * 1.8 * q, 0.5), l.pt(s0 + ox * 1.5 * q, 0)], 2, {
        rough: 0.2
      });
      Z.cut([l.pt(s0 + ox * (11.5 * q + fs * 0.5), 0), l.pt(s0 + ox * 9.6 * q, 0), l.pt(s0 + ox * 7 * q, 0)], 2, {
        rough: 0.2
      });
    }
    const g = r() < 0.5 ? -1 : 1,
      m = l.pt(s0 + ox * 3.5 * q, 0);
    Z.road(
      [
        Z.rim(...l.pt(s0 - L, g * 9), an + Math.PI + (r() - 0.5) * 0.6),
        l.pt(s0 - L * 0.8, g * (8 + 3 * r()) * q),
        l.pt(s0, g * (wd_(s0) + 4.5 * q)),
        l.pt(s0 + L * 0.8, g * (8 + 4 * r()) * q),
        Z.rim(...l.pt(s0 + L, g * 9), an + (r() - 0.5) * 0.6)
      ],
      2,
      't',
      {cut: 1}
    );
    Z.way(r, l.pt(s0 - ox * 4 * q, -g * (wd_(s0) + fs * 0.7 + 3)), an - g * HP + (r() - 0.5) * 0.8, 1, 't', {
      cut: 1,
      wig: 0.2
    });
    Z.way(
      r,
      l.pt(s0 + ox * (L + fs + 2), 0),
      ox > 0 ? an + (r() - 0.5) * 1.4 : an + Math.PI + (r() - 0.5) * 1.4,
      1,
      't',
      {cut: 1, wig: 0.2}
    );
    Z.gear(b, ...m, [
      ['F', 0, 0.4, 0.85],
      ['X', 1.9, -0.6, 0.8],
      ['B', -1.7, -0.7, 0.75]
    ]);
    for (let j = 0; j < 4; j++) Z.rocks(b, ...l.pt(s0 + (b() * 2 - 1) * L * 0.8, (b() - 0.5) * 2), 3, 1.6, 1.25);
    for (let j = 0; j < 11; j++) {
      const s = s0 + (b() * 2 - 1) * L * 0.95,
        gg = b() < 0.5 ? -1 : 1,
        p = l.pt(s, gg * (wd_(s) + 1.3 + 2 * b() * b() * 2));
      Z.rocks(b, ...p, 3 + ((b() * 3) | 0), 1.9, 1.35);
      const i = Z.iu(...p);
      if (i >= 0 && !S.r[i] && !(S.c[i] & C_PATH)) S.r[i] = R_ROCKS;
    }
    for (let j = 0; j < 5; j++) {
      const a = b() * 6.283;
      fallen(u0 + Math.cos(a) * (14 + 8 * b()) * q, v0 + Math.sin(a) * (11 + 6 * b()) * q, b() * 3.14, 1.4 + b(), 1.1);
    }
    const f = (u, v) => {
      const z = l.q(u, v),
        s = Math.abs(z[0] - s0),
        d = Math.abs(z[1]) - wd_(z[0]);
      return s < L && d < 0
        ? vn(u * 0.2, v * 0.2, sd + 686) > 0.62 && Math.hypot(u - m[0], v - m[1]) > 4 * q
          ? 0.4
          : 0
        : s < L && d < 2.6
          ? 0.12
          : thick(u, v);
    };
    grow(f);
    fern(f);
    Z.smooth();
    Z.done('rise', [...m, 3.6 * q + 1], {two}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < L && Math.abs(z[1]) < wd_(z[0]);
    });
  } else {
    const n = 3 + (r() < 0.4 ? 1 : 0),
      rd = [],
      a1 = r() * 3.14;
    for (let j = 0; j < n; j++) {
      const a = a1 + (j * Math.PI) / n + (r() - 0.5) * 0.35,
        h = (j ? (r() - 0.5) * 7 : 0) * q,
        c = [u0 - Math.sin(a) * h, v0 + Math.cos(a) * h];
      rd.push({a, c, w: (1.9 + 0.7 * r() - j * 0.15) * Math.max(0.8, q)});
    }
    const off = (R, u, v) =>
        Math.abs(-(u - R.c[0]) * Math.sin(R.a) + (v - R.c[1]) * Math.cos(R.a)) + 0.5 * Z.n(u, v, 0.3, 687),
      dr = (u, v) => Math.min(...rd.map(R => off(R, u, v) - R.w)),
      hub = (u, v) => Math.hypot(u - u0, v - v0) - 6.6 * q,
      fa = a1 + (Math.PI / n) * 0.5 + (r() < 0.5 ? Math.PI : 0),
      fc = [u0 + Math.cos(fa) * 15 * q, v0 + Math.sin(fa) * 13 * q],
      fell = (u, v) =>
        Math.hypot((u - fc[0]) / (10 * q), (v - fc[1]) / (8.4 * q)) *
        (1 + 0.5 * (vn(u * 0.14, v * 0.14, sd + 688) - 0.5));
    // a cart way along the first ride, a path along the others
    rd.forEach((R, j) => {
      const A = Z.rim(...R.c, R.a),
        B = Z.rim(...R.c, R.a + Math.PI);
      Z.road([B, [R.c[0] + (r() - 0.5) * 2, R.c[1] + (r() - 0.5) * 2], A], j ? 1 : 2, j ? 't' : 'd', {cut: 1});
    });
    const ka = fa + Math.PI + (r() - 0.5) * 0.5,
      kn = [u0 + Math.cos(ka) * 11.5 * q, v0 + Math.sin(ka) * 10.5 * q];
    Z.rise(...kn, (5 + r()) * q, (4 + r()) * q, ka, fs, [ka + Math.PI + 0.5, ka + 0.4], {n: 3});
    // the camp where they meet: hut, saw pit, stacks waiting for the cart
    const ha = fa + 1.25 * (r() < 0.5 ? 1 : -1),
      hp = Z.spot(u0 + Math.cos(ha) * 7.6 * q, v0 + Math.sin(ha) * 7 * q, 3, 3, 4),
      hs = Z.house(
        Math.round(hp[0]) - 2,
        Math.round(hp[1]) - 1.5,
        Math.round(hp[0]) + 2,
        Math.round(hp[1]) + 1.5,
        Math.abs(hp[0] - u0) > Math.abs(hp[1] - v0) ? Math.sign(u0 - hp[0]) : 0,
        Math.abs(hp[0] - u0) > Math.abs(hp[1] - v0) ? 0 : Math.sign(v0 - hp[1]),
        {k: 'cottage', mat: 2, rooms: 1}
      );
    Z.hearth(b, u0 + 1.4, v0 - 2.6, 0.9);
    Z.gear(b, u0, v0, [
      ['C', -2.6, 2.8, 0.95],
      ['X', 3.2, 2, 0.8],
      ['B', 3.9, 1.2, 0.75]
    ]);
    for (const R of rd)
      for (const g of [-1, 1])
        for (let s = 8 * q + 3 * b(); s < Math.max(U, V) * 0.95; s += (8.5 + 4 * b()) * q) {
          const z = b() < 0.5 ? -1 : 1,
            p = [
              R.c[0] + Math.cos(R.a) * s * g - Math.sin(R.a) * z * (R.w + 0.4),
              R.c[1] + Math.sin(R.a) * s * g + Math.cos(R.a) * z * (R.w + 0.4)
            ];
          if (Z.iu(...p) < 0) continue;
          b() < 0.62
            ? Z.stack(...p, R.a + (b() - 0.5) * 0.2, 3 + ((b() * 3) | 0), 0.85)
            : Z.put(b, ...p, {t: 's', s: 0.8});
        }
    for (let j = 0; j < 34; j++) {
      const a = b() * 6.283,
        d = Math.sqrt(b()),
        p = [fc[0] + Math.cos(a) * d * 9.4 * q, fc[1] + Math.sin(a) * d * 7.8 * q];
      if (Z.free(...p, 0.6)) Z.put(b, ...p, {t: 's', s: 0.65 + 0.35 * b()});
    }
    for (let j = 0; j < 4; j++)
      Z.stack(fc[0] + (b() * 2 - 1) * 6 * q, fc[1] + (b() * 2 - 1) * 5 * q, b() * 3.14, 3, 0.8);
    const f = (u, v) => {
      const d = Math.min(dr(u, v), hub(u, v));
      return d < 0.3 || fell(u, v) < 1 ? 0 : d < 2.5 ? 0.8 : thick(u, v) + 0.1;
    };
    grow(f);
    fern(f);
    Z.each((i, u, v, x, y) => {
      if (
        t[i] === GRASS &&
        !S.r[i] &&
        !(S.c[i] & C_PATH) &&
        ((fell(u, v) < 1 && vn(x * 0.2, y * 0.2, sd + 689) > 0.7) ||
          (dr(u, v) < 0.3 && vn(x * 0.22, y * 0.22, sd + 690) > 0.72))
      )
        S.r[i] = fell(u, v) < 1 ? R_BUSH : R_GRASS;
    });
    Z.smooth();
    Z.done('rides', [u0, v0, 4 * q + 1], {hut: hs}, (u, v) => hub(u, v) < 0 || dr(u, v) < 0.5 || fell(u, v) < 0.9);
  }
};
// Swamp
//   causeway  an old stone road raised over the bog, sunk in one stretch, with a ruined toll house where it goes under
//   isles     open water with islands in it, joined by boardwalks; stilt huts on the middle one
//   mound     a drowned wood, dead trees standing in the wet, and a burial mound among them
//   levee     a river winding through, its raised banks the only dry way, broken through in places
LAYOUTS.swamp = ['causeway', 'isles', 'mound', 'levee'];
SCF.swamp = (RG, sd, am) => {
  const Z = wKit(RG, sd, 'swamp'),
    kind = layOf('swamp'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 8),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.36,
    v0 = (r() - 0.5) * V * 0.3,
    // water, mud and dry ground from one field: how high the land stands (0 to 1), pushed up or down where the scene wants it
    soak = (f, lo, hi) =>
      Z.each((i, u, v, x, y) => {
        const h = Z.pn(x, y, 0.075, 701) * 0.62 + vn(x * 0.19, y * 0.19, sd + 702) * 0.38 + f(u, v, x, y);
        S.r[i] = 0;
        if (h < lo) {
          t[i] = WATER;
          e[i] = -1;
          S.g[i] |= G_LAKE;
        } else if (h < hi) {
          t[i] = DIRT;
          S.r[i] = R_MUD;
          e[i] = 0;
        } else {
          t[i] = h < hi + 0.03 ? DIRT : GRASS;
          e[i] = 1 + (h > hi + 0.2 ? 1 : 0);
        }
      }),
    wet = i => t[i] === WATER || S.r[i] === R_MUD,
    // what grows: alders and willows on dry ground, dead trunks in the mud, reeds along the water in beds
    grow = o => {
      o = o || {};
      Z.wood(
        wd,
        (u, v, i) => {
          const j = Z.iu(u, v);
          if (j < 0 || t[j] >= WATER) return 0;
          const c = o.off ? o.off(u, v) : 1;
          if (c <= 0) return 0;
          return S.r[j] === R_MUD ? 0 : (o.d || 0.62) * sm(0.36, 0.58, vn(u * 0.09, v * 0.09, sd + 703)) * c;
        },
        {st: 1.6, br: 0.72}
      );
      for (let j = 0, n = (o.dead || 26) * Math.max(0.4, k * k); j < n; j++) {
        const u = (b() * 2 - 1) * U,
          v = (b() * 2 - 1) * V,
          i = Z.iu(u, v);
        if (
          i < 0 ||
          !wet(i) ||
          (t[i] === WATER && b() < 0.6) ||
          (o.off && o.off(u, v) <= 0) ||
          vn(u * 0.08, v * 0.08, sd + 704) < 0.42 ||
          !sFree(...Z.P(u, v), 0.7) ||
          S.f[i] ||
          S.c[i] & C_PATH
        )
          continue;
        Z.put(b, u, v, {t: 'k', s: 0.75 + 0.5 * b()});
      }
      Z.each((i, u, v, x, y) => {
        if (S.f[i] || S.c[i] & C_PATH || (S.r[i] === R_MUD && hash(i, 3, sd + 705) < 0.35) || t[i] === WATER) return;
        let n = 0;
        for (const [dx, dy] of D) {
          const j = Z.at(x + dx, y + dy);
          if (j >= 0 && t[j] === WATER) n = 1;
        }
        if (n && vn(x * 0.15, y * 0.15, sd + 706) > 0.46 && (!o.off || o.off(u, v) > 0)) S.r[i] = R_REEDS;
      });
    },
    raft = (u, v, a) => {
      const i = Z.iu(u, v);
      if (i >= 0 && t[i] === WATER && sFree(...Z.P(u, v), 0.8)) Z.put(b, u, v, {t: 'A', s: 0.9, a});
    },
    // a ridge of dry ground along points, w squares wide, that keeps its feet out of the water
    dyke = (P, w, h) => {
      const l = Z.line(P, 6),
        F = l.field();
      Z.each((i, u, v, x, y) => {
        if (S.f[i] || S.c[i] & C_PATH) return;
        const d = Math.abs(F.d[i]) + 0.8 * Z.n(x, y, 0.3, 707),
          a = w * (0.75 + 0.5 * vn(F.s[i] * 0.14, 5, sd + 708));
        if (d < a) {
          t[i] = GRASS;
          S.r[i] = 0;
          e[i] = Math.max(e[i], h || 1);
        } else if (d < a + 1.2 && t[i] === WATER) {
          t[i] = DIRT;
          S.r[i] = R_MUD;
          e[i] = 0;
        }
      });
      return l;
    };
  if (kind === 'causeway') {
    const l = Z.across(r, u0, v0, V * 0.3, {form: ['slant', 'bow', 'kink'][Math.floor(r() * 3)]}),
      s0 = l.q(u0, v0)[0],
      g = r() < 0.5 ? -1 : 1,
      o = r() < 0.5 ? -1 : 1,
      sk = (8 + 2 * r()) * q;
    soak(
      (u, v) => {
        const z = l.q(u, v),
          d = Math.abs(z[1]);
        return (
          -0.12 * Math.exp(-(((d - 8 * q) / (7 * q)) ** 2)) -
          (Math.abs(z[0] - s0) < sk * 0.7 ? 0.16 : 0) * sm(16 * q, 5 * q, d)
        );
      },
      0.36,
      0.5
    );
    // the road: a bank of stone, gone under for a stretch where the bog has pulled it down
    const c = Z.road(
        Array.from({length: Math.floor(l.len / 4) + 1}, (_, j) => l.pt(j * 4, 0)),
        2,
        's',
        {h0: 2, h1: 2, bank: 1}
      ),
      F = l.field();
    for (const i of c) {
      const s = F.s[i] - s0;
      S.f[i] = 0;
      S.hw[i] = 0;
      e[i] = 2;
      t[i] = STONE;
      S.r[i] = 0;
      S.c[i] |= C_ROAD;
      if (Math.abs(s) < sk * 0.5 + 1.2 * Z.n(i % W, (i / W) | 0, 0.6, 709)) {
        S.c[i] &= ~C_PATH;
        const n = vn(s * 0.5, F.d[i], sd + 710);
        if (n > 0.57) {
          e[i] = 0;
          t[i] = STONE;
          S.r[i] = R_ROCKS;
        } else {
          e[i] = 0;
          t[i] = DIRT;
          S.r[i] = R_MUD;
        }
      }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        for (const [j, a] of [
          [i, S.hw],
          [i + W, S.hw]
        ])
          if (S.c[i] & C_ROAD && a[j] === (W_FENCE | M_WOOD)) a[j] = 0;
        for (const j of [y * (W + 1) + x, y * (W + 1) + x + 1])
          if (S.c[i] & C_ROAD && S.vw[j] === (W_FENCE | M_WOOD)) S.vw[j] = 0;
      }
    // the toll house on its own hard ground at one end of the gap; at the other what is left of a marker
    const hp = l.pt(s0 - o * (sk * 0.5 + 3.4), g * 4.9),
      z = [Math.round(hp[0]), Math.round(hp[1])];
    Z.blob(
      ...hp,
      5.8,
      4.8,
      0,
      711,
      (i, d) => {
        if (S.c[i] & C_PATH) return;
        t[i] = GRASS;
        S.r[i] = 0;
        e[i] = d > 0.74 ? 1 : 2;
      },
      0.25
    );
    const du = l.pt(s0 - o * (sk * 0.5 + 3.4), 0),
      dv = Math.abs(du[1] - hp[1]) >= Math.abs(du[0] - hp[0]);
    Z.ruin(Z.R_('toll'), z[0] - 2, z[1] - 2, 5, 4, {
      h: 2,
      brk: 0.45,
      doors: [
        dv ? [0, Math.sign(du[1] - hp[1]), 2, 1] : [Math.sign(du[0] - hp[0]), 0, 1, 1],
        dv ? [-o, 0, 1, 1] : [0, 1, 2, 1]
      ]
    });
    {
      const m = l.pt(s0 + o * (sk * 0.5 + 2.2), -g * 2);
      Z.put(b, ...m, {t: 'Q', v: 0, s: 1.1});
      Z.put(b, ...l.pt(s0 + o * (sk * 0.5 + 1.5), g * 2.2), {t: 'Q', v: 1, s: 1.1, a: b() * 6});
    }
    {
      const m = l.pt(s0 - o * (sk * 0.5 + 1.6), 0);
      Z.put(b, ...m, {t: 'V', s: 0.95, a: Z.ang(...l.tan(s0).slice(2))});
      Z.gear(b, ...l.pt(s0 - o * (sk * 0.5 + 4), -1.9), [
        ['X', 0, 0, 0.8],
        ['B', 1, 0.2, 0.75]
      ]);
    }
    // the ways round: a string of hummocks on one side, a drier spit on the other
    const w1 = [];
    for (let j = -3; j <= 3; j++)
      w1.push(l.pt(s0 + j * 7.5 * q, -g * ((Math.abs(j) > 2 ? 3 : 9.5) + (j & 1 ? 2.2 : -1)) * q));
    const F1 = Z.line(w1, 6);
    for (let s = 2; s < F1.len; s += 4.6 * q) {
      const p = F1.pt(s, (b() - 0.5) * 1.6);
      Z.blob(
        ...p,
        (1.7 + 0.9 * b()) * q,
        (1.5 + 0.7 * b()) * q,
        b() * 3,
        712,
        i => {
          if (S.c[i] & C_PATH || S.f[i]) return;
          t[i] = GRASS;
          S.r[i] = 0;
          e[i] = 1;
        },
        0.4
      );
    }
    Z.each((i, u, v) => {
      const z = F1.q(u, v);
      if (Math.abs(z[1]) < 1.2 && t[i] === WATER) {
        t[i] = DIRT;
        S.r[i] = R_MUD;
        e[i] = 0;
      }
    });
    dyke(
      [
        l.pt(s0 - o * 22 * q, g * 3),
        l.pt(s0 - o * 12 * q, g * 11 * q),
        l.pt(s0 + o * 2 * q, g * (14 + 2 * r()) * q),
        l.pt(s0 + o * 14 * q, g * 9 * q),
        l.pt(s0 + o * 22 * q, g * 2.4)
      ],
      1.5 * q
    );
    grow({
      off: (u, v) => {
        const z = l.q(u, v);
        return Math.abs(z[1]) < 2.6 ? 0 : Math.abs(z[0] - s0) < 8 * q && Math.abs(z[1]) < 5 * q ? 0.3 : 1;
      }
    });
    raft(...l.pt(s0, -g * 5 * q), b() * 6);
    Z.smooth();
    Z.done('causeway', [...l.pt(s0 - o * (sk * 0.5 + 1), 0), 3.6 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[1]) < 2.4 || Math.hypot(u - hp[0], v - hp[1]) < 6;
    });
  } else if (kind === 'isles') {
    const n = 5 + Math.floor(r() * 2),
      a0 = r() * 6.283,
      I = [{p: [u0, v0], R: (7 + r()) * q, rv: (5.4 + r()) * q, a: r() * 3}];
    for (let j = 0; j < n; j++) {
      const a = a0 + ((j + (r() - 0.5) * 0.4) / n) * 6.283,
        d = 1 + 0.18 * r();
      I.push({
        p: [u0 + Math.cos(a) * 18 * q * d, v0 + Math.sin(a) * 14.5 * q * d],
        R: (3.8 + 1.8 * r()) * q,
        rv: (3 + 1.2 * r()) * q,
        a: r() * 3,
        an: a
      });
    }
    const Lx = 26 * q,
      Lv = 21 * q,
      lake = (u, v) => Math.hypot((u - u0) / Lx, (v - v0) / Lv) * (1 + 0.4 * (vn(u * 0.09, v * 0.09, sd + 713) - 0.5));
    soak((u, v) => -0.6 * sm(1.12, 0.9, lake(u, v)), 0.33, 0.45);
    for (const o of I)
      Z.blob(
        ...o.p,
        o.R + 1,
        o.rv + 1,
        o.a,
        714,
        (i, d) => {
          const f = (d * (o.R + 1)) / o.R;
          if (f < 0.94) {
            t[i] = GRASS;
            S.r[i] = 0;
            e[i] = 1 + (f < 0.5 && o === I[0] ? 1 : 0);
            K.push(i);
          } else if (t[i] === WATER) {
            t[i] = DIRT;
            S.r[i] = R_MUD;
            e[i] = 0;
          }
        },
        0.45
      );
    // boardwalks: from the shore to an outer island, on to the middle; one of them has lost its planks half way
    const walk = (a, c, w) => {
        const dx = c[0] - a[0],
          dy = c[1] - a[1],
          L = Math.hypot(dx, dy) || 1,
          j = (b() - 0.5) * 4;
        return Z.road([a, [a[0] + dx * 0.5 - (dy / L) * j, a[1] + dy * 0.5 + (dx / L) * j], c], w, '', {
          h0: 1,
          h1: 1,
          bank: 1,
          free: 1
        });
      },
      out = [];
    for (let j = 1; j <= n; j++) out.push(j);
    const st = Math.floor(r() * n);
    [0, Math.floor(n / 2), n - 1].slice(0, 2 + (T > 1 ? 1 : 0)).forEach((q0, j) => {
      const o = I[1 + ((st + q0) % n)];
      walk(o.p, I[0].p, j === 0 ? 2 : 1);
      if (j < 2 || T > 1) {
        const e1 = [u0 + Math.cos(o.an) * Lx * 1.12, v0 + Math.sin(o.an) * Lv * 1.12];
        walk(e1, o.p, j === 0 ? 2 : 1);
        Z.way(r, e1, o.an, 1, 't', {wig: 0.18});
      }
    });
    // ways without boards: mud bars from island to island
    for (let j = 1; j <= n; j++) {
      const o = I[j],
        p = I[1 + (j % n)];
      if (r() < 0.45)
        Z.each((i, u, v, x, y) => {
          if (t[i] !== WATER || S.f[i]) return;
          const dx = p.p[0] - o.p[0],
            dy = p.p[1] - o.p[1],
            l2 = dx * dx + dy * dy,
            f = cl(((u - o.p[0]) * dx + (v - o.p[1]) * dy) / l2, 0, 1),
            d = Math.hypot(u - o.p[0] - dx * f, v - o.p[1] - dy * f) + 1.2 * Z.n(x, y, 0.25, 715);
          if (d < 1.7) {
            t[i] = DIRT;
            S.r[i] = R_MUD;
            e[i] = 0;
          }
        });
    }
    {
      const j = 1 + ((st + 1) % n),
        o = I[j];
      Z.each((i, u, v, x, y) => {
        if (t[i] !== WATER || S.f[i]) return;
        const dx = u0 - o.p[0],
          dy = v0 - o.p[1],
          f = cl(((u - o.p[0]) * dx + (v - o.p[1]) * dy) / (dx * dx + dy * dy), 0, 1),
          d = Math.hypot(u - o.p[0] - dx * f, v - o.p[1] - dy * f) + 1.2 * Z.n(x, y, 0.25, 716);
        if (d < 1.9) {
          t[i] = DIRT;
          S.r[i] = R_MUD;
          e[i] = 0;
        }
      });
    }
    const M = I[0].p,
      h1 = Z.house(
        Math.round(M[0] - 3.4 * q) - 1,
        Math.round(M[1] - 1.6) - 1,
        Math.round(M[0] - 3.4 * q) + 2,
        Math.round(M[1] - 1.6) + 1,
        1,
        0,
        {k: 'cottage', mat: 2, rooms: 1, h: 2}
      ),
      h2 =
        T > 1
          ? Z.house(
              Math.round(M[0] + 3 * q) - 1,
              Math.round(M[1] + 1) - 1,
              Math.round(M[0] + 3 * q) + 1,
              Math.round(M[1] + 1) + 1,
              -1,
              0,
              {k: 'cottage', mat: 2, rooms: 1, h: 2}
            )
          : 0;
    Z.put(b, M[0], M[1] + 0.6, {t: 'F', s: 0.85});
    Z.gear(b, ...M, [
      ['X', 0.6, -2.4, 0.8],
      ['B', 1.5, -2, 0.75],
      ['B', -0.6, 2.6, 0.75]
    ]);
    for (let j = 0; j < 3; j++) {
      const a = b() * 6.283;
      raft(u0 + Math.cos(a) * 8.6 * q, v0 + Math.sin(a) * 7 * q, b() * 6);
    }
    for (let j = 1; j <= n; j++) if (b() < 0.5) Z.gear(b, ...I[j].p, [[b() < 0.5 ? 'X' : 'B', 0.8, 0.6, 0.8]]);
    grow({off: (u, v) => (Math.hypot((u - u0) / I[0].R, (v - v0) / I[0].rv) < 1 ? 0.12 : 1), d: 0.75, dead: 30});
    Z.smooth();
    Z.done(
      'isles',
      [...M, 3.8 * q + 1],
      {two: h2, hut: h1},
      (u, v) => Math.hypot((u - u0) / (I[0].R + 2), (v - v0) / (I[0].rv + 2)) < 1
    );
  } else if (kind === 'mound') {
    const Ru = (7.4 + 1.2 * r()) * q,
      Rv = (6 + r()) * q,
      an = r() * 3,
      Dw = (u, v) =>
        Math.hypot((u - u0) / (24 * q), (v - v0) / (19 * q)) * (1 + 0.45 * (vn(u * 0.1, v * 0.1, sd + 717) - 0.5));
    soak((u, v) => -0.27 * sm(1.1, 0.6, Dw(u, v)), 0.3, 0.62);
    const a1 = r() * 6.283,
      spit = a =>
        dyke(
          [
            [u0 + Math.cos(a) * Ru, v0 + Math.sin(a) * Rv],
            [u0 + Math.cos(a + 0.18) * 15 * q, v0 + Math.sin(a + 0.18) * 12 * q],
            [u0 + Math.cos(a - 0.1) * 25 * q, v0 + Math.sin(a - 0.1) * 20 * q],
            Z.rim(u0, v0, a)
          ],
          1.4 * q
        );
    spit(a1);
    if (r() < 0.6 || T > 1) spit(a1 + 2.2 + r());
    Z.blob(
      u0,
      v0,
      Ru + 2,
      Rv + 2,
      an,
      718,
      (i, d) => {
        t[i] = GRASS;
        S.r[i] = 0;
        e[i] = 1;
      },
      0.3
    );
    Z.rise(u0, v0, Ru, Rv, an, fs, [a1, a1 + 2.1, a1 - 1.9], {n: 0, amp: 0.28});
    for (const a of [a1, a1 + 2.1, a1 - 1.9])
      Z.way(r, [u0 + Math.cos(a) * (Ru + fs * 0.6 + 2.5), v0 + Math.sin(a) * (Rv + fs * 0.6 + 2.5)], a, 1, 't', {
        wig: 0.14,
        no: 1,
        free: 1
      });
    // the grave: kerb stones round the top, the passage and its capstone, some of it robbed
    for (let j = 0; j < 9; j++) {
      const a = j * 0.698 + 0.2,
        p = [u0 + Math.cos(a) * Ru * 0.74, v0 + Math.sin(a) * Rv * 0.74];
      if (b() < 0.8 && Z.free(...p, 0.5))
        Z.put(b, ...p, {t: 'Q', v: b() < 0.72 ? 0 : 1, s: 0.85 + 0.3 * b(), a: b() * 6});
    }
    Z.put(b, u0, v0, {t: 'Q', v: 2, s: 1.3, a: Z.ang(Math.cos(a1), Math.sin(a1))});
    for (let j = 0; j < 6; j++) {
      const p = [u0 + (b() * 2 - 1) * (Ru + 5), v0 + (b() * 2 - 1) * (Rv + 5)];
      if (Z.free(...p, 0.4) && Math.hypot(p[0] - u0, p[1] - v0) > 3)
        Z.put(b, ...p, {t: b() < 0.7 ? 'O' : 'K', s: 0.7 + 0.3 * b(), a: b() * 6});
    }
    // dead trees standing in the wet all round, trunks down between them
    for (let j = 0; j < 150 * k * k; j++) {
      const a = b() * 6.283,
        d = 0.36 + 0.8 * Math.sqrt(b()),
        u = u0 + Math.cos(a) * d * 24 * q,
        v = v0 + Math.sin(a) * d * 19 * q,
        i = Z.iu(u, v);
      if (i < 0 || !wet(i) || S.f[i] || S.c[i] & C_PATH || !sFree(...Z.P(u, v), 0.75)) continue;
      Z.put(b, u, v, {t: 'k', s: 0.8 + 0.55 * b()});
    }
    for (let j = 0; j < 9; j++) {
      const a = b() * 6.283,
        d = 0.5 + 0.5 * b(),
        u = u0 + Math.cos(a) * d * 22 * q,
        v = v0 + Math.sin(a) * d * 17 * q,
        z = b() * 3.14,
        h = 1.2 + b();
      if (Z.iu(u, v) >= 0 && Z.iu(u + Math.cos(z) * h, v + Math.sin(z) * h) >= 0)
        Z.put(b, u - Math.cos(z) * h, v - Math.sin(z) * h, {
          t: 'l',
          du: Math.cos(z) * h * 2,
          dv: Math.sin(z) * h * 2,
          s: 0.95
        });
    }
    grow({off: (u, v) => (Math.hypot((u - u0) / Ru, (v - v0) / Rv) < 1.05 ? 0 : 1), dead: 14});
    Z.smooth();
    Z.done('mound', [u0, v0, 3.8 * q + 1], {}, (u, v) => Math.hypot((u - u0) / Ru, (v - v0) / Rv) < 1.05);
  } else {
    const P = Z.course(r, u0, v0, V * 0.42, 'ess').map((p, j) =>
        j === 1 || j === 3 ? [p[0], p[1] + (r() - 0.5) * 8] : p
      ),
      wig = [];
    P.forEach((p, j) => {
      wig.push(p);
      if (j < 4) {
        const n = P[j + 1];
        wig.push([(p[0] + n[0]) / 2, (p[1] + n[1]) / 2 + (j & 1 ? 1 : -1) * (6 + 3 * r()) * q]);
      }
    });
    const l0 = Z.line(wig, 7),
      lw = (s, g) => (3.4 + 2.4 * vn(s * 0.08, g + 3, sd + 719)) * q;
    soak(
      (u, v) => {
        const z = l0.q(u, v),
          d = Math.abs(z[1]);
        return -0.17 * Math.exp(-(((d - 13 * q) / (6 * q)) ** 2));
      },
      0.35,
      0.53
    );
    const l = Z.stream(wig, s => (2 + 0.6 * vn(s * 0.09, 3, sd + 720)) * q + 0.3, {sl: 9}),
      F = l.F,
      s0 = l.q(u0, v0)[0],
      gap = [
        [s0 + (13 + 4 * r()) * q, 1],
        [s0 - (12 + 4 * r()) * q, -1],
        [s0 + (28 + 5 * r()) * q, -1],
        [s0 - (27 + 5 * r()) * q, 1]
      ];
    Z.each((i, u, v, x, y) => {
      if (t[i] === WATER && Math.abs(F.d[i]) < l.w(F.s[i]) + 0.4) return;
      const s = F.s[i],
        g = F.d[i] < 0 ? -1 : 1,
        d = Math.abs(F.d[i]) - l.w(s) + 0.5 * Z.n(x, y, 0.3, 721),
        w = lw(s, g),
        br = gap.some(([a, h]) => h === g && Math.abs(s - a) < 2.6 * q);
      if (d < w) {
        if (br) {
          t[i] = DIRT;
          S.r[i] = R_MUD;
          e[i] = 0;
        } else {
          t[i] = GRASS;
          S.r[i] = 0;
          e[i] = d < 1.3 || d > w - 1.3 ? 1 : 2;
        }
      }
    });
    // the crossing: a plank bridge on piles beside the fishers' weir; a raft on a rope further along
    const B = Z.span(l, s0, 2, 1),
      g = r() < 0.5 ? 1 : -1,
      side = (s, h, d) => l.pt(s, h * (l.w(s) + d));
    for (const h of [-1, 1]) {
      const pt = [];
      for (let s = Math.max(2, s0 - U * 1.4); s < Math.min(l.len - 2, s0 + U * 1.4); s += 6)
        pt.push(side(s, h, lw(s, h) * 0.5));
      if (pt.length > 2) Z.road(pt, 1, 't', {no: 1, ford: 0, cut: 1, free: 1});
    }
    if (B)
      for (const [p, d] of [
        [B.a, -1],
        [B.b, 1]
      ])
        Z.road([p, [p[0] + B.f[0] * d * 1.6, p[1] + B.f[1] * d * 1.6]], 2, 'd', {h0: B.h, no: 1});
    for (let j = 0; j < 11; j++) {
      const p = l.pt(s0 + 4.5 * q, -l.w(s0) + j * l.w(s0) * 0.2),
        i = Z.iu(...p);
      if (i >= 0 && t[i] === WATER) Z.put(b, ...p, {t: 's', s: 0.5});
    }
    {
      const p = side(s0 + 15 * q, 1, -1.2);
      raft(...p, b() * 6);
      raft(...side(s0 - 3.6 * q, g, -1), Z.ang(...l.tan(s0).slice(2)));
    }
    const hp = side(s0 - 6 * q, g, lw(s0, g) * 0.5 + 3.3),
      z = [Math.round(hp[0]), Math.round(hp[1])];
    Z.blob(
      ...hp,
      4.8,
      4.4,
      0,
      722,
      i => {
        if (Math.abs(F.d[i]) < l.w(F.s[i]) + 0.7 || S.f[i]) return;
        t[i] = GRASS;
        S.r[i] = 0;
        e[i] = 2;
      },
      0.2
    );
    const hs = Z.house(z[0] - 1, z[1] - 1, z[0] + 2, z[1] + 1, 0, 0 * g || 1, {k: 'cottage', mat: 2, rooms: 1, h: 2});
    const m = B ? (g * l.q(...B.b)[1] > 0 ? B.b : B.a) : side(s0, g, 2);
    Z.gear(b, ...m, [
      ['X', B ? B.f[1] * 2.2 : 2.2, B ? B.f[0] * 2.2 : 0, 0.8],
      ['B', B ? -B.f[1] * 2 : -2, B ? -B.f[0] * 2 : 0, 0.75]
    ]);
    // an old loop the river has left behind
    {
      const s = s0 - g * 18 * q,
        c = side(s, -g, 13 * q);
      for (let j = 0; j <= 14; j++) {
        const a = (j / 14) * 3.6 + 0.4,
          p = [c[0] + Math.cos(a) * 7 * q, c[1] + Math.sin(a) * 4.6 * q];
        Z.blob(
          ...p,
          1.7,
          1.5,
          0,
          723,
          i => {
            if (S.f[i] || S.c[i] & C_PATH || e[i] > 1) return;
            t[i] = WATER;
            S.r[i] = 0;
            e[i] = -1;
          },
          0.3
        );
      }
    }
    grow({
      off: (u, v) => {
        const z = l.q(u, v);
        return Math.abs(z[0] - s0) < 9 * q && Math.abs(z[1]) < 8 * q ? 0.12 : 1;
      },
      d: 0.7
    });
    Z.smooth();
    Z.done('levee', [...m, 3.7 * q + 1], {bridge: B, hut: hs}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 9 * q && Math.abs(z[1]) < 9 * q;
    });
  }
};
// Oasis
//   pool    a pool among palms, dunes on one side, the caravan on the other and a ruined shrine on a knoll of rock
//   wash    a dry river with cut banks; what water there is lies in pools under the outer bends
//   spring  a spring under a rock, its stream running out to die in the sand, gardens along it
//   halt    a walled halt for caravans, a dune half over one side of it
LAYOUTS.oasis = ['pool', 'wash', 'spring', 'halt'];
SCF.oasis = (RG, sd, am) => {
  const Z = wKit(RG, sd, 'oasis'),
    kind = layOf('oasis'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 9),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.36,
    v0 = (r() - 0.5) * V * 0.3,
    wa = r() * 6.283,
    wc = Math.cos(wa),
    ws = Math.sin(wa),
    // dunes: long ridges across the wind, a gentle back and a short slip face of loose sand. off(u,v) 0 to 1: how much of them there is
    dunes = off => {
      const sp = 15 + 3 * r(),
        A = hK() * (3.4 + 0.8 * T),
        p0 = r();
      Z.each((i, u, v, x, y) => {
        if (S.f[i]) return;
        const c = off ? off(u, v) : 1,
          a = u * wc + v * ws + 7 * (vn(x * 0.045, y * 0.045, sd + 741) - 0.5) * 2 + 2.4 * Z.n(x, y, 0.12, 742),
          l = vn(x * 0.05 + 4, y * 0.05, sd + 743),
          f = (((a / sp + p0) % 1) + 1) % 1,
          h = f < 0.76 ? f / 0.76 : (1 - f) / 0.24,
          m = sm(0.3, 0.62, l) * c;
        e[i] = 1 + Math.round(h * A * m);
        t[i] = GRASS;
        S.r[i] = f >= 0.76 && m > 0.4 && h > 0.12 ? R_SAND : 0;
      });
    },
    // green ground where the water reaches, reeds at its edge and palms over it. d(u,v): squares from the water
    green = (d, R) =>
      Z.each((i, u, v, x, y) => {
        if (t[i] >= WATER || S.f[i] || S.c[i] & C_PATH) return;
        const q = d(u, v) + 1.8 * Z.n(x, y, 0.22, 744);
        if (q < R) {
          S.b[i] = B_MEADOW4;
          S.g[i] |= G_BIOME;
          t[i] = GRASS;
          S.r[i] =
            q < 1.5 && vn(x * 0.2, y * 0.2, sd + 745) > 0.42
              ? R_REEDS
              : q < R - 1 && vn(x * 0.24, y * 0.24, sd + 746) > 0.68
                ? R_GRASS
                : 0;
        }
      }),
    palms = (d, R, off) =>
      Z.wood(
        wd,
        (u, v) => {
          const q = d(u, v);
          return q < 0.6 || q > R || (off && off(u, v) <= 0)
            ? 0
            : 0.5 * sm(0.36, 0.6, vn(u * 0.14, v * 0.14, sd + 747)) * (q < R * 0.6 ? 1 : 0.6);
        },
        {st: 1.9, sp: 'p', br: 0.9}
      ),
    // thorn scrub and boulders in the hollows between the dunes
    scrub = off => {
      const was = PR.filter(p => p.g).map(p => Z.loc(p.x, p.y));
      for (let j = 0, n = 36 * Math.max(0.4, k * k); j < n; j++) {
        let h = null;
        for (let z = 0; z < 7; z++) {
          const u = (b() * 2 - 1) * U * 0.98,
            v = (b() * 2 - 1) * V * 0.98,
            i = Z.iu(u, v);
          if (i < 0 || (off && off(u, v) <= 0) || !Z.free(u, v, 1)) continue;
          let d = 12;
          for (const w of was) d = Math.min(d, Math.hypot(w[0] - u, w[1] - v));
          d -= Math.max(0, e[i] - 1) * 0.6;
          if (!h || d > h[0]) h = [d, u, v];
        }
        if (!h) continue;
        const [, u, v] = h;
        was.push([u, v]);
        const z = b();
        if (z < 0.4) Z.rocks(b, u, v, 3 + ((b() * 3) | 0), 1.7, 1.3);
        else if (z < 0.62) Z.put(b, u, v, {t: 'k', s: 0.8 + 0.4 * b()});
        else {
          Z.put(b, u, v, {t: 'b', s: 0.85 + 0.35 * b()});
          if (b() < 0.5 && Z.free(u + 1.1, v + 0.6, 0.3)) Z.put(b, u + 1.1, v + 0.6, {t: 'b', s: 0.6 + 0.3 * b()});
          Z.blob(
            u,
            v,
            1.5 + 0.8 * b(),
            1.2 + 0.8 * b(),
            b() * 3,
            748,
            m => {
              if (t[m] < STONE && !S.f[m] && !(S.c[m] & C_PATH)) S.r[m] = R_THORN;
            },
            0.5
          );
        }
      }
    },
    pool = (u, v, ru, rv, an, s) =>
      Z.blob(
        u,
        v,
        ru,
        rv,
        an,
        s || 749,
        (i, d) => {
          if (S.f[i]) return;
          t[i] = WATER;
          e[i] = d < 0.55 ? -2 : -1;
          S.r[i] = 0;
          K.push(i);
        },
        0.5
      ),
    dw = () => {
      const m = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) if (t[i] === WATER) m[i] = 1;
      const f = distTo(m, 14);
      return (u, v) => {
        const i = Z.iu(u, v);
        return i < 0 ? 99 : f[i];
      };
    };
  if (kind === 'pool') {
    const Ru = (6.6 + 2 * r()) * q,
      Rv = Ru * (0.62 + 0.2 * r()),
      an = r() * 3,
      bean = r() < 0.5,
      flat = (u, v) => sm(1.5, 2.7, Math.hypot((u - u0) / (Ru + 2), (v - v0) / (Rv + 2)));
    dunes((u, v) => flat(u, v));
    pool(u0, v0, Ru, Rv, an);
    if (bean)
      pool(u0 + Math.cos(an + 0.7) * Ru * 0.9, v0 + Math.sin(an + 0.7) * Ru * 0.9, Ru * 0.55, Rv * 0.7, an + 1, 753);
    const ac = r() * 6.283,
      far = (a, d) => [u0 + Math.cos(a) * (Ru + d), v0 + Math.sin(a) * (Math.max(Rv, Ru * 0.8) + d)],
      D0 = dw(),
      as = ac + 2 + 1.4 * r() * 1,
      kn = far(as, 8.5 * q + 1),
      cp = far(ac, 7 * q + 1);
    // the shrine on its rock: a floor, what is left of its walls, columns toward the water
    const f = Math.max(3, fs);
    Z.rise(...kn, (6.2 + r()) * q + 0.6, (5 + 0.8 * r()) * q + 0.6, as + HP, f, [as + Math.PI, as + 0.7], {
      rock: 1,
      n: 2
    });
    const kx = Math.round(kn[0]),
      ky = Math.round(kn[1]),
      i0 = Z.iu(...kn);
    if (i0 >= 0)
      Z.ruin(Z.R_('shrine'), kx - 2, ky - 2, 5, 4, {
        h: e[i0],
        brk: 0.5,
        doors: [
          Math.abs(Math.cos(as)) > 0.7 ? [-Math.sign(Math.cos(as)), 0, 1, 1] : [0, -Math.sign(Math.sin(as)), 2, 1]
        ]
      });
    for (let j = -1; j < 2; j++) {
      const p = far(as + j * 0.2, 2.6);
      if (Z.free(...p, 0.6)) Z.col(b, ...p, -Math.cos(as), -Math.sin(as), 0.55);
    }
    green((u, v) => D0(u, v), 4.6 * q + 0.6);
    Z.way(r, [cp[0] + Math.cos(ac) * 4, cp[1] + Math.sin(ac) * 4], ac + (r() - 0.5) * 0.6, 2, 't', {wig: 0.2, free: 1});
    Z.way(r, far(as + 1.6, 3.5), as + 1.5 + (r() - 0.5) * 0.6, 1, 't', {wig: 0.2, free: 1, no: 1});
    Z.way(r, far(ac + 2.6 + (as > ac ? 1.9 : 0), 3.5), ac + 2.6 + (as > ac ? 1.9 : 0), 1, 't', {
      wig: 0.2,
      free: 1,
      no: 1
    });
    Z.camp(b, ...cp, ac + Math.PI, 3 + (T > 1 ? 1 : 0));
    Z.put(b, ...far(ac + 0.75, 3.4), {t: 'E', s: 1});
    const cl_ = (u, v) => (Math.hypot(u - cp[0], v - cp[1]) < 5.5 || Math.hypot(u - kn[0], v - kn[1]) < 6 * q ? 0 : 1);
    palms(D0, 5.6 * q + 1, cl_);
    scrub((u, v) => (cl_(u, v) && Math.hypot(u - u0, v - v0) > Ru + 7 ? 1 : 0));
    Z.smooth();
    Z.done('pool', [...far(ac, 2.6 * q + 1), 3.6 * q + 1], {}, (u, v) => Math.hypot(u - u0, v - v0) < Ru + 12 * q);
  } else if (kind === 'wash') {
    const P = Z.course(r, u0, v0, V * 0.46),
      l = Z.line(P, 7),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      wf = (s, g) => (4.6 + 3 * vn(s * 0.075, g + 3, sd + 750) + (Math.abs(s - s0) < 8 * q ? 1.6 : 0)) * q,
      o = r() < 0.5 ? -1 : 1,
      g = r() < 0.5 ? -1 : 1;
    dunes((u, v) => sm(9 * q, 15 * q, Math.abs(l.q(u, v)[1])));
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.6 * Z.n(x, y, 0.3, 751),
        h = d < 0 ? -1 : 1,
        w = wf(s, h);
      if (Math.abs(d) < w) {
        e[i] = Math.abs(d) > w - 1.2 && hash(i, 3, sd + 752) < 0.5 ? 1 : 0;
        t[i] = vn(s * 0.12, d * 0.4, sd + 754) > 0.4 ? DIRT : GRASS;
        S.r[i] = vn(s * 0.16, d * 0.45, sd + 755) > 0.64 ? R_ROCKS : 0;
      } else e[i] = Math.max(fs, fs + e[i] - 1);
    });
    // water is left where the floods scour deepest, under the outer side of each bend
    const turn = s => {
        const a = l.tan(cl(s - 7, 0, l.len)),
          c = l.tan(cl(s + 7, 0, l.len));
        return a[2] * c[3] - a[3] * c[2];
      },
      pl = [s0 + o * 12.5 * q, s0 - o * 18 * q];
    pl.forEach((s, j) => {
      const h = turn(s) > 0 ? -1 : 1,
        w = wf(s, h),
        p = l.pt(s, h * (w - 2.6 * q - 0.3)),
        z = l.tan(s);
      pool(...p, (j ? 5 : 6.4) * q, (j ? 2.1 : 2.7) * q, Math.atan2(z[3], z[2]), 756 + j);
    });
    const D0 = dw();
    green((u, v) => (Math.abs(l.q(u, v)[1]) < wf(l.q(u, v)[0], 1) + 1 ? D0(u, v) : 99), 3.8);
    // the caravan road goes down one side and up the other, washed-out gullies further along on both
    const pa = l.pt(s0 - o * 3 * q, 0),
      up = (s, h, dd, w, m) => {
        const z = wf(s, h),
          p1 = l.pt(s, h * (z - 1)),
          p2 = l.pt(s + dd, h * (z + fs * 0.9 + 2.5)),
          a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
        if (m)
          Z.road(
            [
              pa,
              p1,
              p2,
              [(p2[0] * 2 + Z.rim(...p2, a)[0]) / 3, (p2[1] * 2 + Z.rim(...p2, a)[1]) / 3 + (r() - 0.5) * 5],
              Z.rim(...p2, a + (r() - 0.5) * 0.5)
            ],
            w,
            m,
            {cut: 1, g: 1.4, no: 1}
          );
        else Z.cut([l.pt(s - dd * 0.5, h * (z - 2)), p1, p2], w);
      };
    up(s0 - o * (7 + 2 * r()) * q, g, -o * 3, 2, 't');
    up(s0 + o * (2 + 3 * r()) * q, -g, o * 3, 2, 't');
    up(s0 + o * (16 + 3 * r()) * q, g, o * 2, 2);
    up(s0 - o * (15 + 3 * r()) * q, -g, -o * 2, 2);
    up(s0 + o * (25 + 4 * r()) * q, -g, o * 2, 1);
    for (const h of [-1, 1])
      Z.way(
        r,
        l.pt(s0 + h * 12 * q, (r() - 0.5) * 3),
        h > 0
          ? Math.atan2(l.pt(l.len, 0)[1] - l.pt(s0, 0)[1], l.pt(l.len, 0)[0] - l.pt(s0, 0)[0])
          : Math.atan2(l.pt(0, 0)[1] - l.pt(s0, 0)[1], l.pt(0, 0)[0] - l.pt(s0, 0)[0]),
        1,
        '',
        {wig: 0, by: [], free: 1, no: 1}
      );
    // camp in the bottom, out of the wind; a watcher's hut in ruins on the bank above it
    const m = l.pt(s0 - o * 1.5 * q, g * wf(s0, g) * 0.25),
      am_ = Math.atan2(l.tan(s0)[3], l.tan(s0)[2]) + (o > 0 ? 0 : Math.PI);
    Z.camp(b, ...m, am_, 2 + (T > 1 ? 1 : 0));
    {
      const p = l.pt(s0 + o * 5 * q, g * (wf(s0 + o * 5 * q, g) + 5.4)),
        i = Z.iu(...p);
      if (i >= 0) {
        Z.level(...p, 3.4, Math.max(fs, Math.min(e[i], fs + 1)));
        Z.ruin(Z.R_('hut'), Math.round(p[0]) - 2, Math.round(p[1]) - 1, 4, 4, {
          h: Math.max(fs, Math.min(e[i], fs + 1)),
          brk: 0.42,
          mat: 3,
          doors: [
            [0, -g || 1, 1, 1],
            [o, 0, 1, 1]
          ]
        });
      }
    }
    for (let j = 0; j < 12; j++) {
      const s = s0 + (b() * 2 - 1) * 30 * q,
        h = b() < 0.5 ? -1 : 1;
      Z.rocks(b, ...l.pt(s, h * (wf(s, h) - 1.1)), 4, 1.7, 1.35);
    }
    for (let j = 0; j < 4; j++) {
      const p = l.pt(s0 + (b() * 2 - 1) * 22 * q, (b() - 0.5) * 5);
      if (Z.free(...p, 1.2) && Math.hypot(p[0] - m[0], p[1] - m[1]) > 5) {
        const a = l.tan(s0);
        Z.put(b, ...p, {t: 'l', du: a[2] * 2.6, dv: a[3] * 2.6, s: 1});
      }
    }
    palms(
      (u, v) => (Math.abs(l.q(u, v)[1]) < wf(l.q(u, v)[0], 1) ? D0(u, v) : 99),
      5.5,
      (u, v) => (Math.hypot(u - m[0], v - m[1]) < 5 ? 0 : 1)
    );
    Z.wood(
      wd,
      (u, v) => {
        const z = l.q(u, v),
          d = wf(z[0], z[1] < 0 ? -1 : 1) - Math.abs(z[1]);
        return d > 0.8 && d < 3.4 && Math.hypot(u - m[0], v - m[1]) > 5 ? 0.26 : 0;
      },
      {st: 2, sp: 'p'}
    );
    scrub((u, v) => (Math.abs(l.q(u, v)[1]) > 10 * q ? 1 : 0));
    Z.smooth();
    Z.done('wash', [...m, 3.6 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 10 * q && Math.abs(z[1]) < wf(z[0], 1) + 1;
    });
  } else if (kind === 'spring') {
    const a0 = r() * 6.283,
      c = Math.cos(a0),
      z = Math.sin(a0),
      Ru = (9.4 + 1.6 * r()) * q,
      Rv = (6.8 + 1.2 * r()) * q,
      rk = [u0 - c * 6.5 * q, v0 - z * 6.5 * q],
      an = a0 + HP;
    dunes(
      (u, v) =>
        sm(12 * q, 20 * q, Math.hypot(u - u0, v - v0)) *
        sm(3 * q, 9 * q, Math.abs(-(u - u0) * z + (v - v0) * c) + ((u - u0) * c + (v - v0) * z < 0 ? 9 * q : 0))
    );
    const two = T > 1 && fs * 2 <= 20;
    Z.rise(...rk, Ru, Rv, an, fs, [a0 + HP * 1.1, a0 + Math.PI + 0.35, a0 - HP * 0.95], {rock: 1, n: 5, amp: 0.5});
    const top = [rk[0] - c * 1.5, rk[1] - z * 1.5];
    if (two) {
      Z.blob(
        ...top,
        Ru * 0.52,
        Rv * 0.5,
        an,
        757,
        i => {
          if (t[i] < WATER) {
            e[i] = e[Z.iu(...rk)] >= 0 ? Math.max(e[i], 1 + fs * 2) : e[i];
          }
        },
        0.4
      );
      Z.cut(
        [
          [top[0] - z * (Ru * 0.52 + fs * 0.5), top[1] + c * (Ru * 0.52 + fs * 0.5)],
          [top[0] - z * Ru * 0.44, top[1] + c * Ru * 0.44],
          top
        ],
        2,
        {rough: 0.2}
      );
    }
    // the spring comes out at the foot of the rock, fills a basin and runs away along the gardens until the sand takes it
    const sp = [rk[0] + c * (Rv + 2.6 * q), rk[1] + z * (Rv + 2.6 * q)],
      bend = (r() - 0.5) * 14 * q,
      st = [
        [sp[0] - c * 2.4 * q, sp[1] - z * 2.4 * q],
        sp,
        [sp[0] + c * 9 * q - z * bend * 0.4, sp[1] + z * 9 * q + c * bend * 0.4],
        [sp[0] + c * 19 * q - z * bend, sp[1] + z * 19 * q + c * bend],
        [sp[0] + c * 27 * q - z * bend * 0.7, sp[1] + z * 27 * q + c * bend * 0.7]
      ],
      l = Z.line(st, 7);
    pool(...sp, 4.4 * q, 3.1 * q, an, 758);
    {
      const F = l.field();
      Z.each((i, u, v, x, y) => {
        const s = F.s[i],
          d = Math.abs(F.d[i]) + 0.3 * Z.n(x, y, 0.4, 759),
          w = 1.25 - 1.1 * sm(l.len * 0.45, l.len * 0.96, s);
        if (s > 2 * q && s < l.len - 1 && d < w && t[i] < WATER) {
          t[i] = WATER;
          e[i] = -1;
          S.r[i] = 0;
          K.push(i);
        } else if (d < w + 3 && s < l.len * 0.95 && t[i] < WATER && s > 5 * q) e[i] = Math.min(e[i], 1);
        if (s > l.len * 0.8 && d < 2.2 && t[i] < WATER) {
          t[i] = DIRT;
          S.r[i] = R_MUD;
          e[i] = Math.min(e[i], 1);
        }
      });
    }
    const D0 = dw(),
      h = r() < 0.5 ? -1 : 1;
    green(D0, 3.8 * q + 0.6);
    // gardens under the palms, a house or two, the path that joins them
    const side = (s, d) => l.pt(s, d);
    const h1 = side(11 * q, h * (7.6 * q)),
      hs = Z.house(
        Math.round(h1[0]) - 2,
        Math.round(h1[1]) - 1.5,
        Math.round(h1[0]) + 2,
        Math.round(h1[1]) + 1.5,
        ...(d => (Math.abs(d[0]) > Math.abs(d[1]) ? [Math.sign(d[0]), 0] : [0, Math.sign(d[1]) || 1]))([
          side(11 * q, 0)[0] - h1[0],
          side(11 * q, 0)[1] - h1[1]
        ]),
        {k: 'cottage', mat: 3, rooms: 1}
      );
    if (T > 1 || r() < 0.4) {
      const p = side(17 * q, -h * 7 * q);
      Z.house(
        Math.round(p[0]) - 1,
        Math.round(p[1]) - 1,
        Math.round(p[0]) + 2,
        Math.round(p[1]) + 1,
        ...(d => (Math.abs(d[0]) > Math.abs(d[1]) ? [Math.sign(d[0]), 0] : [0, Math.sign(d[1]) || 1]))([
          side(17 * q, 0)[0] - p[0],
          side(17 * q, 0)[1] - p[1]
        ]),
        {k: 'cottage', mat: 3, rooms: 1}
      );
    }
    for (const [s, g, ty] of [
      [17 * q, h, 'garden'],
      [9 * q, -h, 'crop']
    ]) {
      const p = side(s + 2, g * 5.2 * q),
        m = Z.mask((u, v) => Math.abs(u - p[0]) < 3.6 && Math.abs(v - p[1]) < 2.8);
      Z.field(Z.R_('field' + s), m, ty, 'stone', [[...side(s + 2, g * 3), 1.6]]);
    }
    Z.way(r, [h1[0] - h * z * 4, h1[1] + h * c * 4], Math.atan2(h * c, -h * z) + (r() - 0.5) * 0.6, 2, 't', {
      wig: 0.2,
      free: 1
    });
    Z.way(r, side(15 * q, -h * 3.6), Math.atan2(-h * c, h * z) + (r() - 0.5) * 0.6, 1, 't', {wig: 0.2, free: 1});
    Z.way(
      r,
      [rk[0] - c * (Rv + fs * 0.7 + 3), rk[1] - z * (Rv + fs * 0.7 + 3)],
      a0 + Math.PI + (r() - 0.5) * 0.6,
      1,
      't',
      {wig: 0.2, free: 1}
    );
    const m = [sp[0] - h * z * -4 * q + c * 2, sp[1] + h * c * -4 * q + z * 2];
    Z.camp(
      b,
      sp[0] + h * z * 6.4 * q + c * 1.5 * q,
      sp[1] - h * c * 6.4 * q + z * 1.5 * q,
      Math.atan2(h * c, -h * z),
      2
    );
    Z.col(b, sp[0] - z * 3.8 * q, sp[1] + c * 3.8 * q, c, z, 0.8);
    Z.col(b, sp[0] + z * 3.8 * q, sp[1] - c * 3.8 * q, c, z, 0.8);
    for (let j = 0; j < 8; j++) {
      const a = a0 + (b() - 0.5) * 2.6;
      Z.rocks(b, rk[0] + Math.cos(a) * (Ru * 0.8 + 1.6), rk[1] + Math.sin(a) * (Ru * 0.8 + 1.6), 4, 1.6, 1.3);
    }
    palms(D0, 5 * q + 1, (u, v) => (Math.hypot(u - m[0], v - m[1]) < 2 ? 0 : 1));
    scrub((u, v) => (Math.hypot(u - u0, v - v0) > 13 * q ? 1 : 0));
    Z.smooth();
    Z.done(
      'spring',
      [...sp, 3.8 * q + 1.4],
      {two, house: hs},
      (u, v) => D0(u, v) < 4 || Math.hypot(u - rk[0], v - rk[1]) < Ru
    );
  } else {
    const hw = Math.round((8.4 + 1.4 * r()) * q),
      hh = Math.round((6.6 + 1.2 * r()) * q),
      gs = r() < 0.5 ? -1 : 1,
      ds = r() < 0.5 ? -1 : 1,
      X0 = Math.round(u0) - hw,
      Y0 = Math.round(v0) - hh,
      wW = hw * 2,
      hH = hh * 2,
      out = (u, v) => Math.max(Math.abs(u - u0) - hw, Math.abs(v - v0) - hh);
    dunes((u, v) => sm(1, 11, out(u, v)));
    Z.each((i, u, v) => {
      if (out(u, v) < 1.5) {
        e[i] = 1;
        S.r[i] = 0;
        if (out(u, v) < 0) t[i] = DIRT;
      }
    });
    // a corner tower one can stand on; the dune has come up against it and over the wall beside it
    const cx = ds > 0 ? X0 + wW - 4 : X0,
      cy = gs > 0 ? Y0 : Y0 + hH - 4,
      m = Z.rect(X0, Y0, wW, hH),
      H = cl(fs + 1, 5, 9),
      dc = [ds > 0 ? X0 + wW + 1.2 : X0 - 1.2, cy + 2 + gs * 3.6],
      dn = (u, v) => {
        const p = (u - dc[0]) * ds,
          s = v - dc[1];
        const d = Math.hypot(p / (p > 0 ? 10.5 * q + 2 : 4.6), s / (7.4 * q + 1));
        return Math.round((H - 1.7) * (1 - d * d * 0.92) + 0.8 * (vn(u * 0.2, v * 0.2, sd + 760) - 0.5));
      },
      G = [Z.gate(m, 0, gs, Math.round(u0 - ds * 2) - 1, 2), Z.gate(m, -ds, 0, Math.round(v0 - gs * 2), 1)];
    const w1 = Math.min(6, wW - 7),
      bx = ds > 0 ? X0 + 2 : X0 + wW - 2 - w1,
      h1 = Z.house(bx, gs > 0 ? Y0 + 2 : Y0 + hH - 5, bx + w1 - 1, gs > 0 ? Y0 + 4 : Y0 + hH - 3, 0, gs, {
        k: 'cottage',
        mat: 3,
        rooms: 2
      });
    Z.pave(m, 0.42);
    Z.ring(m, 3, {gates: G, skip: (u, v) => dn(u, v) >= 2, low: (u, v) => vn(u * 0.35, v * 0.35, sd + 761) > 0.8});
    Z.each((i, u, v, x, y) => {
      const h = dn(u, v);
      if (h > 1 && t[i] < WATER) {
        e[i] = Math.max(e[i], h);
        S.f[i] = 0;
        t[i] = GRASS;
        S.r[i] = vn(x * 0.15, y * 0.15, sd + 763) > 0.36 ? R_SAND : 0;
        K.push(i);
      }
    });
    const c = Z.box(cx, cy, 4, 4);
    Z.raise(c, H, 2);
    {
      const own = new Set(c),
        st = [Z.stair(cx + (ds > 0 ? -0.5 : 4.5), cy + (gs > 0 ? 1.5 : 2.5), ds, 0)];
      for (const i of c)
        for (const [dx, dy] of D) {
          const j = Z.at((i % W) + dx, ((i / W) | 0) + dy);
          if (j < 0 || own.has(j) || (st[0] && st[0].y * W + st[0].x === j)) continue;
          if (H - e[j] >= CLF) sEdge(i % W, (i / W) | 0, dx, dy, W_FENCE | M_STONE);
        }
    }
    // rooms along the back and the far side, the well, stalls for the beasts, the caravan in the court
    Z.put(b, u0 - ds * 0.5, v0, {t: 'E', s: 1.1});
    Z.gear(b, u0 - ds * (hw * 0.45), v0 + gs * hh * 0.45, [
      ['C', 0, 0, 0.95],
      ['X', 2.4, 1, 0.8],
      ['B', -2, 0.9, 0.75],
      ['X', 1.4, -1.8, 0.75]
    ]);
    Z.tent(b, u0 + ds * hw * 0.3, v0 + gs * hh * 0.55, -ds, 0, 0.92);
    Z.put(b, u0 + ds * 1.5, v0 - gs * hh * 0.3, {t: 'F', s: 0.9});
    for (let j = 0; j < 4; j++)
      Z.put(b, u0 - ds * (hw - 1.2), v0 - gs * (-1.2 - j * 1.3) + gs * 0.6, {t: b() < 0.6 ? 'Y' : 'B', s: 0.75});
    // the pool that brings them here, outside the gate
    const pa = (r() - 0.5) * 0.7,
      pp = [u0 - ds * (4 + 3 * r()) * q + Math.sin(pa) * 4, v0 + gs * (hh + 9.5 * q)];
    pool(...pp, (5.6 + r()) * q, (3.4 + 0.7 * r()) * q, pa, 762);
    const D0 = dw(),
      cl_ = (u, v) => (out(u, v) < 1 ? 99 : D0(u, v));
    green(cl_, 4 * q + 0.6);
    if (G[0]) {
      const o = G[0].far(4),
        e1 = Z.rim(...o, Math.atan2(gs, ds * 0.9) + (r() - 0.5) * 0.5);
      Z.road([G[0].i, G[0].o, o, [(o[0] + e1[0]) / 2 + (r() - 0.5) * 5, (o[1] + e1[1]) / 2], e1], 2, 't', {free: 1});
    }
    if (G[1]) {
      const o = G[1].far(4);
      Z.way(r, o, ds > 0 ? Math.PI + (r() - 0.5) * 0.8 : (r() - 0.5) * 0.8, 1, 't', {wig: 0.2, free: 1});
    }
    Z.way(
      r,
      [dc[0] + ds * 11 * q, dc[1]],
      ds > 0 ? (r() - 0.5) * 0.7 - gs * 0.3 : Math.PI + (r() - 0.5) * 0.7 + gs * 0.3,
      1,
      't',
      {wig: 0.2, free: 1}
    );
    palms(cl_, 5.6 * q + 1, (u, v) => (out(u, v) < 1.4 ? 0 : 1));
    scrub((u, v) => (out(u, v) > 3 && D0(u, v) > 4 ? 1 : 0));
    for (let j = 0; j < 5; j++) {
      const a = b() * 6.283,
        p = [u0 + Math.cos(a) * (hw + 3 + 4 * b()), v0 + Math.sin(a) * (hh + 3 + 3 * b())];
      if (out(...p) > 1 && dn(...p) < 2) Z.rocks(b, ...p, 4, 1.6, 1.3);
    }
    Z.done('halt', [u0 - ds * 0.5, v0, 4 * q + 1], {house: h1}, (u, v) => out(u, v) < 1);
  }
};
// Frozen lake
//   lake     a wide lake frozen over, ridges where the ice has buckled, boats caught in it, a fishing camp far out
//   narrows  two basins and a neck between two rocky heads, where the current keeps the ice thin
//   river    a frozen river between high banks, the drift ice piled across it in a dam
//   glacier  the front of a glacier over its frozen lake, blocks fallen from it, one place where it has come down in a slope
LAYOUTS.frozen = ['lake', 'narrows', 'river', 'glacier'];
SCF.frozen = (RG, sd, am) => {
  const Z = wKit(RG, sd, 'frozen'),
    kind = layOf('frozen'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 9),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.28,
    ice = new Uint8Array(W * H),
    ic = (i, h) => {
      if (S.f[i] || t[i] === WATER) return;
      Z.icy(i, h);
      ice[i] = 1;
    },
    hole = (u, v, R, s) =>
      Z.blob(
        u,
        v,
        R,
        R * 0.8,
        b() * 3,
        s || 781,
        i => {
          if (!ice[i] || S.f[i]) return;
          t[i] = WATER;
          e[i] = -2;
          S.r[i] = 0;
          S.g[i] |= G_LAKE;
          ice[i] = 0;
        },
        0.7
      ),
    onIce = (u, v) => {
      const i = Z.iu(u, v);
      return i >= 0 && ice[i];
    },
    // where the ice has pushed up against itself: slabs on end along points, with gaps one can slip through
    ridge = (P, o) => {
      o = o || {};
      const l = Z.line(P, 6),
        F = l.field();
      Z.each((i, u, v, x, y) => {
        if (!ice[i]) return;
        const s = F.s[i],
          d = Math.abs(F.d[i]) + 0.5 * Z.n(x, y, 0.5, 782);
        if (s < 0.5 || s > l.len - 0.5 || vn(s * 0.28, 3, sd + 783) < (o.gap || 0.32)) return;
        const w = o.w || 1.1;
        if (d < w) {
          e[i] = (o.h || 2) - (d > w - 0.8 ? 1 : 0);
          S.r[i] = hash(i, 5, sd + 784) < 0.75 ? R_RUBBLE : R_SNOW;
        } else if (d < w + 1 && vn(x * 0.4, y * 0.4, sd + 785) > 0.55) S.r[i] = R_SNOW;
      });
      return l;
    },
    drift = off =>
      Z.each((i, u, v, x, y) => {
        if (ice[i] || t[i] >= STONE || S.f[i] || S.r[i] || S.c[i] & C_PATH || (off && off(u, v) <= 0)) return;
        if (vn(x * 0.13 + 0.5 * vn(y * 0.1, x * 0.05, sd + 786), y * 0.26, sd + 787) * dK() > 0.69) S.r[i] = R_SNOW;
      }),
    pines = (off, d) =>
      Z.wood(
        wd,
        (u, v) => {
          const i = Z.iu(u, v);
          if (i < 0 || ice[i]) return 0;
          const c = off ? off(u, v) : 1;
          return c <= 0 ? 0 : (d || 0.66) * sm(0.42, 0.62, vn(u * 0.085, v * 0.085, sd + 788)) * c;
        },
        {st: 1.75, sp: 'c', br: 0.95}
      ),
    reeds = () =>
      Z.each((i, u, v, x, y) => {
        if (ice[i] || t[i] >= STONE || S.f[i] || S.c[i] & C_PATH) return;
        let n = 0;
        for (const [dx, dy] of D) {
          const j = Z.at(x + dx, y + dy);
          if (j >= 0 && ice[j]) n = 1;
        }
        if (n && vn(x * 0.13, y * 0.13, sd + 789) > 0.56) S.r[i] = R_REEDS;
      }),
    // a hut on the ice, dragged out on runners; its floor keeps the feet dry
    hut = (u, v, w, h, du, dv) =>
      Z.house(
        Math.round(u) - (w >> 1),
        Math.round(v) - (h >> 1),
        Math.round(u) - (w >> 1) + w - 1,
        Math.round(v) - (h >> 1) + h - 1,
        du,
        dv,
        {k: 'cottage', mat: 2, rooms: 1}
      ),
    // fishing holes, each with what the fisher left beside it
    holes = (u, v, R, n) => {
      for (let j = 0; j < n; j++) {
        const a = b() * 6.283,
          p = [u + Math.cos(a) * R * (0.7 + 0.5 * b()), v + Math.sin(a) * R * (0.7 + 0.5 * b())];
        if (!onIce(...p) || !Z.free(...p, 1)) continue;
        const i = Z.iu(...p);
        t[i] = WATER;
        e[i] = -2;
        S.r[i] = 0;
        S.g[i] |= G_LAKE;
        ice[i] = 0;
        if (Z.free(p[0] + 1.2, p[1] + 0.3, 0.4)) Z.put(b, p[0] + 1.2, p[1] + 0.3, {t: b() < 0.6 ? 'B' : 'X', s: 0.6});
      }
    },
    boat = (u, v, z) => {
      if (onIce(u, v) && sFree(...Z.P(u, v), z ? 2 : 1)) {
        Z.put(b, u, v, {t: z ? 'W' : 'A', s: z || 0.95, a: b() * 6});
        Z.blob(
          u,
          v,
          2.2,
          1.7,
          b() * 3,
          790,
          i => {
            if (ice[i] && hash(i, 7, sd + 791) < 0.6) S.r[i] = R_SNOW;
          },
          0.6
        );
      }
    },
    // a beaten track over the ice: the feet have worn it rough, so it holds
    track = (P, w) => {
      const c = Z.road(P, w || 1, 't', {free: 1, no: 1, cut: 1, g: 1.5});
      for (const i of c) ice[i] = 0;
      return c;
    };
  Z.ground(3);
  Z.each(i => {
    e[i] = Math.max(1, e[i]);
  });
  if (kind === 'lake') {
    const an = (r() - 0.5) * 0.8,
      Ru = (24 + 3 * r()) * q,
      Rv = (16.5 + 2.5 * r()) * q,
      sh = (u, v) => {
        const c = Math.cos(an),
          s = Math.sin(an),
          p = (u - u0) * c + (v - v0) * s,
          w = -(u - u0) * s + (v - v0) * c;
        return (
          Math.hypot(p / Ru, w / Rv) *
          (1 + 0.5 * (vn(u * 0.075, v * 0.075, sd + 792) - 0.5) + 0.12 * (vn(u * 0.3, v * 0.3, sd + 793) - 0.5))
        );
      };
    Z.each((i, u, v) => {
      const d = sh(u, v);
      if (d < 1) ic(i, 0);
      else if (d < 1.2) e[i] = Math.min(e[i], 1 + (d > 1.1 ? 1 : 0));
    });
    // an island of rock with a few pines on it, near enough to the camp to shoot from
    const ai = r() * 6.283,
      is = [u0 + Math.cos(ai) * 10.5 * q, v0 + Math.sin(ai) * 8 * q];
    Z.blob(
      ...is,
      5.6 * q + 1,
      4.2 * q + 1,
      ai,
      794,
      (i, d) => {
        t[i] = GRASS;
        S.r[i] = 0;
        S.b[i] = 0;
        ice[i] = 0;
        e[i] = 1;
      },
      0.4
    );
    Z.rise(...is, 4.2 * q + 0.6, 3 * q + 0.6, ai, fs, [ai + Math.PI + 0.3, ai + 0.4], {rock: 1, n: 2, amp: 0.4});
    const m = [u0 - Math.cos(ai) * 3.4 * q, v0 - Math.sin(ai) * 3 * q],
      aw = ai + HP + (r() - 0.5) * 0.5;
    for (const z of [aw, aw + Math.PI + (r() - 0.5) * 0.6]) {
      const p = [m[0] + Math.cos(z) * 3, m[1] + Math.sin(z) * 3],
        x = Z.rim(...p, z);
      track([m, p, [p[0] * 0.5 + x[0] * 0.5 + (r() - 0.5) * 6, p[1] * 0.5 + x[1] * 0.5 + (r() - 0.5) * 5], x], 1);
    }
    const hs = hut(
      m[0] - Math.cos(ai) * 3.6,
      m[1] - Math.sin(ai) * 3.4,
      4,
      4,
      Math.abs(Math.cos(ai)) > 0.7 ? Math.sign(Math.cos(ai)) : 0,
      Math.abs(Math.cos(ai)) > 0.7 ? 0 : Math.sign(Math.sin(ai))
    );
    Z.put(b, ...m, {t: 'F', s: 0.9});
    Z.tent(b, m[0] + Math.cos(aw) * 4, m[1] + Math.sin(aw) * 4, -Math.cos(aw), -Math.sin(aw), 0.85);
    if (T > 1) Z.tent(b, m[0] - Math.cos(aw) * 4.2, m[1] - Math.sin(aw) * 4.2, Math.cos(aw), Math.sin(aw), 0.85);
    Z.gear(b, ...m, [
      ['C', Math.cos(ai + 0.7) * 3.8, Math.sin(ai + 0.7) * 3.8, 0.85],
      ['B', 1.6, -1.4, 0.7],
      ['B', -1.7, 1.2, 0.7],
      ['X', 1.3, 1.7, 0.75]
    ]);
    const rl = (a, d, L, c) => {
      const p = [u0 + Math.cos(a) * Ru * d, v0 + Math.sin(a) * Rv * d],
        z = a + HP + c;
      return [-1, -0.3, 0.4, 1].map((f, j) => [
        p[0] + Math.cos(z) * L * f * q + (j & 1 ? 2 : -1),
        p[1] + Math.sin(z) * L * f * q + (j & 1 ? -1 : 1.4)
      ]);
    };
    ridge(rl(ai + Math.PI + 0.5, 0.56, 13, 0.2), {h: 2});
    ridge(rl(ai + 1.35, 0.62, 11, -0.3), {h: 2});
    ridge(rl(ai - 1.3, 0.68, 10, 0.35), {h: 2, w: 1.5});
    hole(u0 + Math.cos(ai + 2.2) * Ru * 0.45, v0 + Math.sin(ai + 2.2) * Rv * 0.5, 2.1 * q + 0.4, 795);
    hole(u0 + Math.cos(ai - 2) * Ru * 0.62, v0 + Math.sin(ai - 2) * Rv * 0.62, 2.7 * q + 0.4, 797);
    if (T > 1) hole(u0 + Math.cos(ai + 0.9) * Ru * 0.72, v0 + Math.sin(ai + 0.9) * Rv * 0.72, 1.8 * q + 0.4, 799);
    holes(...m, 7 * q, 5);
    boat(u0 + Math.cos(ai + 1.8) * Ru * 0.8, v0 + Math.sin(ai + 1.8) * Rv * 0.8);
    boat(u0 + Math.cos(ai - 1.1) * Ru * 0.82, v0 + Math.sin(ai - 1.1) * Rv * 0.82);
    boat(u0 + Math.cos(ai + 2.9) * Ru * 0.72, v0 + Math.sin(ai + 2.9) * Rv * 0.7, 1.1);
    reeds();
    pines((u, v) => (sh(u, v) < 1.06 ? 0 : sh(u, v) < 1.7 ? 1.1 : 0.85));
    drift();
    Z.smooth();
    Z.done('lake', [...m, 3.6 * q + 1], {hut: hs}, (u, v) => sh(u, v) < 1);
  } else if (kind === 'narrows') {
    const an = (r() - 0.5) * 0.7,
      ca = Math.cos(an),
      sa = Math.sin(an),
      to = (p, s) => [u0 + ca * p - sa * s, v0 + sa * p + ca * s],
      lo = (u, v) => [(u - u0) * ca + (v - v0) * sa, -(u - u0) * sa + (v - v0) * ca],
      n0 = (3.6 + 0.8 * r()) * q + 0.5,
      A = [(12 + 3 * r()) * q, (14 + 3 * r()) * q],
      off = [(r() - 0.5) * 8 * q, (r() - 0.5) * 8 * q],
      hd = (p, g) => n0 + Math.max(0, Math.abs(p) - 3.4 * q) * (g > 0 ? 0.95 : 1.05),
      wf = (p, g) => {
        const o = p < 0 ? 0 : 1,
          c = p - (o ? 1 : -1) * (A[o] + 6 * q),
          R = A[o] + 7 * q,
          z = 1 - (c / R) ** 2,
          m = z > 0 ? Math.sqrt(z) * A[o] * 1.12 + g * off[o] : -9;
        return Math.min(Math.abs(p) < 3.4 * q ? n0 : hd(p, g), Math.abs(p) < A[o] ? 99 : Math.max(m, -9));
      },
      inn = (u, v) => {
        const [p, s] = lo(u, v),
          g = s < 0 ? -1 : 1;
        return wf(p, g) + 1.8 * Z.n(u, v, 0.13, 801) + 0.5 * Z.n(u, v, 0.4, 802) - Math.abs(s);
      };
    Z.each((i, u, v) => {
      const d = inn(u, v);
      if (d > 0) ic(i, 0);
      else if (d > -2.5) e[i] = Math.min(e[i], d > -1.2 ? 1 : 2);
    });
    // the two heads: bare rock over the neck, each with a way up from behind and one along the shore
    const g = r() < 0.5 ? -1 : 1,
      hp = [to((r() - 0.5) * 2, g * (n0 + 5.6 * q)), to((r() - 0.5) * 2, -g * (n0 + 5.2 * q))];
    Z.rise(
      ...hp[0],
      (6.4 + r()) * q,
      (4.6 + 0.4 * r()) * q,
      an,
      fs,
      [an + g * HP, an + (r() < 0.5 ? 0.25 : Math.PI - 0.25)],
      {rock: 1, n: 3, amp: 0.4}
    );
    Z.rise(
      ...hp[1],
      (5.4 + r()) * q,
      (4 + 0.4 * r()) * q,
      an,
      Math.max(3, fs - 1),
      [an - g * HP, an + (r() < 0.5 ? 0.25 : Math.PI - 0.25)],
      {rock: 1, n: 3, amp: 0.4}
    );
    // thin ice in the neck: open leads with a crossing between them, planks laid over the worst of it
    Z.each((i, u, v, x, y) => {
      if (!ice[i]) return;
      const [p, s] = lo(u, v),
        d = Math.abs(p) + 1.3 * Z.n(x, y, 0.3, 803);
      if (d < 3.4 * q + 1 && vn(p * 0.5 + 7, s * 0.42, sd + 804) > 0.5) {
        t[i] = WATER;
        e[i] = -2;
        S.r[i] = 0;
        S.g[i] |= G_LAKE;
        ice[i] = 0;
      }
    });
    const o = r() < 0.5 ? -1 : 1,
      pk = [to(o * 1.5, -g * (n0 + 1.5)), to(o * 1.5 + (r() - 0.5) * 2, 0), to(o * 1.5, g * (n0 + 1.5))];
    Z.road(pk, 1, '', {h0: 1, h1: 1, bank: 1, free: 1});
    const wy = (h, z) => {
      const p = to(z * (8.5 + r()) * q, h * (n0 + 3.5 * q)),
        a = an + h * HP - h * z * (0.5 + 0.4 * r());
      track(
        [
          to(o * 1.5, h * (n0 + 1.5)),
          p,
          ...(() => {
            const x = Z.rim(...p, a);
            return [[(p[0] + x[0]) / 2 + (r() - 0.5) * 5, (p[1] + x[1]) / 2 + (r() - 0.5) * 5], x];
          })()
        ],
        1
      );
    };
    wy(g, r() < 0.5 ? 1 : -1);
    wy(-g, r() < 0.5 ? 1 : -1);
    for (const z of [-1, 1]) {
      const h = b() < 0.5 ? -1 : 1;
      ridge(
        [
          to(z * 7 * q, -h * 9 * q),
          to(z * 9.5 * q, -h * 3 * q),
          to(z * 8.6 * q, h * 3 * q),
          to(z * 11.5 * q, h * 9 * q)
        ],
        {h: 2}
      );
      boat(...to(z * 15 * q, h * 5 * q), z > 0 && T > 1 ? 1.05 : 0);
      hole(...to(z * (18 + 2 * b()) * q, -h * 4 * q), 2.2 * q + 0.3, 805 + z);
    }
    // whoever holds the crossing has a hut in the lee of one head
    const hq = to(-o * 9.5 * q, -g * (n0 + 8.4 * q)),
      hs = hut(...hq, 4, 3, Math.abs(sa) > 0.7 ? Math.sign(sa * g) || 1 : 0, Math.abs(sa) > 0.7 ? 0 : g);
    Z.camp(b, ...to(o * 1.5 + (o > 0 ? 3.4 : -3.4), -g * (n0 + 2.6)), an + g * HP, 1, {cart: 0});
    holes(...to(-o * 11 * q, 0), 4 * q, 3);
    reeds();
    pines((u, v) => {
      const [p, s] = lo(u, v);
      return Math.abs(p) < 8 * q && Math.abs(s) < n0 + 9 * q ? 0.2 : 1.1;
    });
    drift();
    Z.smooth();
    Z.done('narrows', [...to(o * 1.5, 0), 3.6 * q + 1.2], {hut: hs}, (u, v) => {
      const [p] = lo(u, v);
      return Math.abs(p) < 8 * q;
    });
  } else if (kind === 'river') {
    const l = Z.line(Z.course(r, u0, v0, V * 0.44), 7),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      g = r() < 0.5 ? -1 : 1,
      wf = (s, h) => (5 + 2.2 * vn(s * 0.06, h + 3, sd + 806)) * q + 0.5,
      bk = (s, h) => (h === g ? fs : Math.max(3, fs - 1)),
      low = (s, h) =>
        [
          [s0 + o * 21 * q, g],
          [s0 - o * 23 * q, -g]
        ].some(([a, c]) => c === h && Math.abs(s - a) < 6 * q);
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.5 * Z.n(x, y, 0.32, 807),
        h = d < 0 ? -1 : 1,
        w = wf(s, h),
        a = Math.abs(d) - w;
      if (a < 0) ic(i, 0);
      else if (low(s, h)) e[i] = Math.min(bk(s, h) + Math.max(0, e[i] - 1), 1 + Math.floor(a * 0.5));
      else e[i] = a < 1.2 && vn(s * 0.2, h, sd + 808) > 0.6 ? 1 : bk(s, h) + Math.max(0, Math.min(3, e[i] - 1));
    });
    // the dam: floes stacked across the river where it narrows, black water held open below it
    const w1 = wf(s0, 1),
      w2 = wf(s0, -1);
    ridge(
      [
        l.pt(s0 - 2, -(w2 + 0.5)),
        l.pt(s0 + o * 1.6, -w2 * 0.4),
        l.pt(s0 - o * 1.2, w1 * 0.4),
        l.pt(s0 + 1.5, w1 + 0.5)
      ],
      {h: Math.min(4, Math.max(3, fs - 1)), w: 2.2, gap: 0.1}
    );
    Z.each((i, u, v, x, y) => {
      if (!ice[i]) return;
      const s = (F.s[i] - s0) * o,
        d = F.d[i];
      if (
        s > 3.4 &&
        s < (11 + 3 * vn(d * 0.3, 3, sd + 809)) * q &&
        e[i] === 0 &&
        vn(x * 0.22, y * 0.22, sd + 810) > 0.42
      ) {
        t[i] = WATER;
        e[i] = -2;
        S.r[i] = 0;
        S.g[i] |= G_LAKE;
        ice[i] = 0;
      }
    });
    // the road comes down to the ice above the dam and goes over it, with gullies in the banks further off
    const sx = s0 - o * (7.5 + 1.5 * r()) * q,
      up = (s, h, dd, m) => {
        const w = wf(s, h),
          p1 = l.pt(s, h * (w - 1.2)),
          p2 = l.pt(s + dd, h * (w + fs * 0.8 + 2.5)),
          a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
        if (m) {
          const x = Z.rim(...p2, a + (r() - 0.5) * 0.6);
          track(
            [l.pt(sx, 0), p1, p2, [(p2[0] + x[0]) / 2 + (r() - 0.5) * 6, (p2[1] + x[1]) / 2 + (r() - 0.5) * 5], x],
            2
          );
        } else Z.cut([l.pt(s - dd * 0.4, h * (w - 1.5)), p1, p2], 2);
      };
    up(sx - o * 2, g, -o * 2.5, 1);
    up(sx - o * 1, -g, -o * 3, 1);
    up(s0 + o * (13 + 3 * r()) * q, -g, o * 2, 0);
    up(s0 + o * (5 + 2 * r()) * q, g, o * 3, 0);
    up(s0 - o * (19 + 3 * r()) * q, g, -o * 2, 0);
    const m = l.pt(s0, 0),
      B0 = l.pt(s0 - o * 1.5 * q, g * (wf(s0, g) + 4.6 * q)),
      z = Math.atan2(m[1] - B0[1], m[0] - B0[0]);
    Z.camp(b, ...B0, z, 2 + (T > 1 ? 1 : 0));
    {
      const p = l.pt(s0 + o * 8 * q, -g * (wf(s0, -g) + 5));
      hut(...p, 4, 4, 0, g);
    }
    boat(...l.pt(s0 - o * 16 * q, -g * 1.5), 1.15);
    boat(...l.pt(s0 - o * 24 * q, g * 3));
    holes(...l.pt(s0 - o * 14 * q, 0), 4 * q, 3);
    for (let j = 0; j < 9; j++) {
      const s = s0 + (b() * 2 - 1) * 28 * q,
        h = b() < 0.5 ? -1 : 1;
      Z.rocks(b, ...l.pt(s, h * (wf(s, h) - 0.8)), 3, 1.5, 1.25);
    }
    for (let j = 0; j < 4; j++) {
      const p = l.pt(s0 - o * (3.5 + 3 * b()), (b() * 2 - 1) * w1 * 0.8);
      Z.put(b, ...p, {t: 'l', du: (b() - 0.5) * 4, dv: (b() - 0.5) * 4, s: 1});
    }
    pines((u, v) => {
      const z = l.q(u, v),
        d = Math.abs(z[1]) - wf(z[0], z[1] < 0 ? -1 : 1);
      return d < 0.8 || Math.hypot(u - B0[0], v - B0[1]) < 6 ? 0 : d < 4 ? 0.7 : 1.1;
    });
    drift();
    Z.smooth();
    Z.done('river', [...m, 3.6 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 9 * q && Math.abs(z[1]) < 9 * q;
    });
  } else {
    const l = Z.across(r, u0, v0 - V * 0.2, V * 0.2),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      h1 = Math.min(9, fs + 2),
      two = T > 1 && h1 + fs <= 18,
      sl = s0 + o * (5 + 3 * r()) * q,
      bay = s => 4.6 * q * Math.exp(-(((s - s0 + o * 4 * q) / (8 * q)) ** 2)) + 2.4 * Z.n(s, 1, 0.12, 811),
      // d: squares out from the ice front; the glacier lies where it is below 0
      fr = (i, u, v, x, y) => F.d[i] - bay(F.s[i]) + 0.7 * Z.n(x, y, 0.3, 812),
      lk = (s, d) =>
        Math.hypot((s - s0) / (23 * q), (d - 7.5 * q) / (10.5 * q)) *
        (1 + 0.4 * (vn(s * 0.08, d * 0.08, sd + 813) - 0.5));
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = fr(i, u, v, x, y);
      if (d < 0) {
        const up = two && d < -(8.5 + 2 * vn(s * 0.1, 3, sd + 814)) * q;
        Z.icy(i, (up ? h1 + fs : h1) + (vn(x * 0.09, y * 0.09, sd + 815) > 0.62 ? 1 : 0));
        if (vn(x * 0.1, y * 0.17, sd + 816) > 0.56) S.r[i] = R_SNOW;
        else if (vn(x * 0.16, y * 0.12, sd + 817) > 0.68) S.r[i] = 0;
      } else if (lk(s, d) < 1) {
        ic(i, 0);
      } else {
        const c = lk(s, d);
        e[i] = c < 1.16 ? 1 : e[i];
        // the moraine: what the ice pushed ahead of it and left
        if (c > 1.18 && c < 1.55 && d > 5 * q) {
          e[i] = Math.max(e[i], c > 1.27 && c < 1.45 ? (vn(s * 0.15, 3, sd + 818) > 0.34 ? 4 : 2) : 2);
          t[i] = DIRT;
          if (vn(x * 0.3, y * 0.3, sd + 819) > 0.55) S.r[i] = R_ROCKS;
        }
      }
    });
    // crevasses along the front, bridged by snow in places
    for (let j = 0; j < 4; j++) {
      const s = s0 + (j - 1.5) * 13 * q + (r() - 0.5) * 5,
        a = [
          l.pt(s - 4.6 * q, -(3.6 + 3 * r()) * q),
          l.pt(s, -(4.4 + 3 * r()) * q),
          l.pt(s + 4.6 * q, -(3.8 + 3 * r()) * q)
        ],
        c = Z.line(a, 6),
        G = c.field();
      if (Math.abs(s - sl) < 4) continue;
      Z.each((i, u, v, x, y) => {
        if (e[i] < h1 || S.f[i]) return;
        const w = 1.05 * Math.sin(cl(G.s[i] / c.len, 0, 1) * Math.PI);
        if (Math.abs(G.d[i]) + 0.3 * Z.n(x, y, 0.5, 820) < w && vn(G.s[i] * 0.35, j, sd + 821) > 0.3) {
          t[i] = CHASM;
          S.r[i] = 0;
          K.push(i);
        }
      });
    }
    // ways up: where the front has come down in a slope of blocks, a gully at the far end, a stair cut by those who use it
    const top = (s, d) => l.pt(s, bay(s) - d),
      dn = (s, d) => l.pt(s, bay(s) + d);
    {
      const C = [],
        cut = (P, w) => {
          for (const i of Z.cut(P, w, {rough: 0.1})) {
            if (t[i] < WATER) t[i] = GRASS;
            C.push(i);
          }
        };
      cut([dn(sl, h1 * 0.7 + 3.5), dn(sl - o, 0.5), top(sl - o * 2, 4.5 * q)], 3);
      for (const i of C) if (hash(i, 3, sd + 822) < 0.45) S.r[i] = R_RUBBLE;
      cut([dn(s0 - o * (17 + 2 * r()) * q, h1 * 0.7 + 3), dn(s0 - o * 17 * q, 0), top(s0 - o * 19 * q, 4.5 * q)], 2);
      cut([dn(s0 + o * (21 + 2 * r()) * q, h1 * 0.7 + 3), dn(s0 + o * 21 * q, 0), top(s0 + o * 22 * q, 4 * q)], 1);
      if (two) {
        cut([top(s0 - o * 6 * q, 7 * q - 1), top(s0 - o * 7 * q, 11 * q), top(s0 - o * 7 * q, 15 * q)], 2);
        cut([top(s0 + o * 13 * q, 6.5 * q - 1), top(s0 + o * 14 * q, 11 * q), top(s0 + o * 14 * q, 15 * q)], 2);
      }
    }
    // fallen blocks on the lake, the holes they made, a camp behind the biggest
    const m = dn(s0 - o * 2 * q, 8.5 * q),
      bl = [
        [s0 - o * 5.5 * q, 6 * q, 3.2, 1],
        [s0 + o * 4 * q, 9.5 * q, 2.6, 1],
        [s0 + o * 10 * q, 7 * q, 2.8, 1],
        [s0 - o * 13 * q, 8 * q, 2.3, 0],
        [s0 + o * 0.5 * q, 14 * q, 2.2, 0]
      ];
    for (const [s, d, R, big] of bl) {
      const p = dn(s, d);
      Z.blob(
        ...p,
        R * q + 0.5,
        R * 0.72 * q + 0.5,
        b() * 3,
        823,
        (i, z, u, v) => {
          if (S.f[i] || t[i] === WATER || Math.hypot(u - m[0], v - m[1]) < 5.4) return;
          Z.icy(i, big ? (z < 0.72 ? 4 : 2) : 2);
          S.r[i] = z < 0.72 ? 0 : R_RUBBLE;
          ice[i] = 0;
        },
        0.4
      );
      if (big && b() < 0.8)
        for (const i of Z.cut(
          [
            [p[0] + (R + 2.6) * q * (b() < 0.5 ? 1 : -1), p[1] + 1],
            [p[0], p[1]]
          ],
          1,
          {rough: 0.1}
        ))
          if (t[i] < WATER) t[i] = GRASS;
    }
    hole(...dn(s0 + o * 14 * q, 4 * q), 2.3 * q + 0.3, 825);
    hole(...dn(s0 - o * 10 * q, 3.4 * q), 2 * q + 0.3, 827);
    Z.camp(
      b,
      ...m,
      Math.atan2(l.pt(s0, 20)[1] - l.pt(s0, 0)[1], l.pt(s0, 20)[0] - l.pt(s0, 0)[0]),
      2 + (T > 1 ? 1 : 0)
    );
    const wy = (s, a) => {
        const p = dn(s, 15 * q),
          x = Z.rim(...p, a);
        track(
          [
            [m[0] * 0.6 + p[0] * 0.4, m[1] * 0.6 + p[1] * 0.4],
            p,
            [(p[0] + x[0]) / 2 + (r() - 0.5) * 5, (p[1] + x[1]) / 2],
            x
          ],
          1
        );
      },
      ad = Math.atan2(l.pt(s0, 20)[1] - l.pt(s0, 0)[1], l.pt(s0, 20)[0] - l.pt(s0, 0)[0]);
    wy(s0 - o * 5 * q, ad + 0.7 + 0.3 * r());
    wy(s0 + o * 7 * q, ad - 0.6 - 0.4 * r());
    pines((u, v) => {
      const z = l.q(u, v),
        d = z[1] - bay(z[0]),
        c = lk(z[0], d);
      return d < 4 * q || c < 1.5 ? 0 : c < 1.8 ? 0.6 : 1.1;
    });
    drift((u, v) => 1);
    Z.smooth();
    Z.done('glacier', [...m, 3.6 * q + 1], {two}, (u, v) => {
      const z = l.q(u, v),
        d = z[1] - bay(z[0]);
      return d < 0 || lk(z[0], d) < 1.1;
    });
  }
};
