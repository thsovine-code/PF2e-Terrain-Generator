// ===== Wild land, part 2: gorge, mountain, canyon, cave =====
// Each has four layouts (LAYOUTS), built with wKit (24l) and what mKit adds for steep country: gorges with benches in their
// walls, paths that slant down a wall, rock arches, stepped mountainsides, chambers and tunnels dug out of solid rock.
// The steps are called mountain and cavern (gen, 18-woods, has shapes called mount and cave).
function mKit(RG, sd, sc) {
  const Z = wKit(RG, sd, sc),
    {e, t, K, V} = Z;
  // the high ground a gorge is cut into, top squares of height H, gently rolling
  // trails up here keep to the side they start on: of a few headings near the one asked for, the first that meets no water and no drop
  const way = Z.way;
  Z.way = (r, p, a, w, m, o) => {
    let h = null;
    for (const g of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1]) {
      const x = Z.rim(...p, a + g),
        L = Math.hypot(x[0] - p[0], x[1] - p[1]),
        n = Math.max(1, Math.round(L));
      let c = Math.abs(g) * 2,
        z = null;
      for (let j = 3; j <= n; j++) {
        const i = Z.iu(p[0] + ((x[0] - p[0]) * j) / n, p[1] + ((x[1] - p[1]) * j) / n);
        if (i < 0) break;
        if (t[i] >= WATER) c += 4;
        else if (z !== null && Math.abs(e[i] - z) >= CLF) c += 3;
        z = e[i];
      }
      if (!h || c < h[0]) h = [c, a + g];
      if (c <= Math.abs(g) * 2) break;
    }
    return way(r, p, h[1], w, m, o);
  };
  Z.high = (H, a) =>
    Z.each((i, u, v, x, y) => {
      e[i] = cl(H + Math.round(fbm(x / 15, y / 15, sd + 3) * (a ?? 2)), -8, 24);
      t[i] = GRASS;
      S.r[i] = 0;
    });
  // a gorge along line l. o.w(s): half the width of the water in it (0: dry); o.f(s,side): how far out its wall stands; o.b(s,side): width of
  // a bench part way up, at height o.hb; o.z(s): height of its floor; o.gr: how stony the floor is
  Z.gorge = (l, o) => {
    const F = l.field(),
      w = o.w || (() => 0),
      fn = (s, g) => Math.max(w(s), o.f(s, g)),
      bn = o.b || (() => 0),
      zn = o.z || (() => 0);
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.75 * Z.n(x, y, 0.26, 801),
        g = d < 0 ? -1 : 1,
        a = Math.abs(d),
        f = fn(s, g),
        z = zn(s);
      if (a < w(s)) {
        t[i] = WATER;
        e[i] = Math.min(t[i] === WATER ? e[i] : 99, z - 1);
        S.r[i] = 0;
        K.push(i);
      } else if (t[i] === WATER) return;
      else if (a < f) {
        const n = vn(s * 0.17, d * 0.4, sd + 802);
        e[i] = Math.min(e[i], z + (a > f - 1.1 && hash(i, 3, sd + 803) < 0.4 ? 1 : 0));
        t[i] = n > 0.5 - (o.gr || 0) ? DIRT : GRASS;
        S.r[i] = vn(s * 0.2 + 9, d * 0.45, sd + 804) > 0.68 - (o.gr || 0) * 0.4 ? R_ROCKS : 0;
      } else if (a < f + bn(s, g)) {
        e[i] = Math.min(e[i], o.hb);
        S.r[i] = 0;
        t[i] = vn(x * 0.24, y * 0.24, sd + 805) > 0.6 ? STONE : GRASS;
      } else if (a < f + bn(s, g) + 1.8 && vn(x * 0.22, y * 0.22, sd + 806) > 0.5 && t[i] < WATER) t[i] = STONE;
    });
    l.w = w;
    l.F = F;
    l.f = fn;
    l.b = bn;
    l.rim = (s, g) => fn(s, g) + bn(s, g);
    return l;
  };
  // a path from the top at s, side g, slanting down the wall toward dir and out onto the floor; its foot and head are returned
  Z.down = (l, s, g, dir, H, o) => {
    o = o || {};
    const L = Math.max(5, H / 1.3),
      s1 = s + dir * L,
      p = [
        l.pt(s - dir * 2, g * (l.rim(s, g) + 5)),
        l.pt(s, g * (l.rim(s, g) + 1.3)),
        l.pt(s + dir * L * 0.5, g * (l.rim(s + dir * L * 0.5, g) + 0.6)),
        l.pt(s1, g * (l.f(s1, g) + 0.9)),
        l.pt(s1 + dir * 3, g * (l.f(s1 + dir * 3, g) - 1.6))
      ];
    Z.road(p, o.w || 1, 't', {cut: 1, g: 1.4, no: 1, ford: 1});
    return {top: p[0], foot: p[4], s: s1 + dir * 3};
  };
  // a gully straight up the wall: quicker, and all loose stone
  Z.scramble = (l, s, g, H, w) => {
    const d = l.rim(s, g);
    Z.cut(
      [l.pt(s, g * (l.f(s, g) - 2)), l.pt(s + 1, g * (l.f(s, g) + 0.5)), l.pt(s - 0.5, g * (d + H * 0.42 + 1.5))],
      w || 2
    );
  };
  // an arch of rock left standing over the gorge near s, w squares wide, h high
  Z.arch = (l, s, w, h) => {
    const q = l.tan(s),
      c = [];
    Z.each((i, u, v, x, y) => {
      const a = (u - q[0]) * q[2] + (v - q[1]) * q[3],
        d = -(u - q[0]) * q[3] + (v - q[1]) * q[2];
      if (Math.abs(d) > l.rim(s, d < 0 ? -1 : 1) + 1.8) return;
      if (Math.abs(a + 0.5 * Z.n(x, y, 0.4, 807)) < w / 2 + (0.25 * Math.abs(d)) / 3) {
        e[i] = h;
        t[i] = STONE;
        S.r[i] = 0;
        S.f[i] = 0;
        K.push(i);
        c.push(i);
      }
    });
    return c;
  };
  // a course across the short side of the map
  Z.down_ = (r, u0, v0, amp) => {
    const x = V + 7,
      s = r() < 0.5 ? -1 : 1,
      a = amp * (0.45 + 0.55 * r()),
      c = amp * (0.45 + 0.55 * r()),
      f = r() < 0.5 ? -1 : 1,
      j = () => (r() - 0.5) * amp * 0.35;
    return [
      [u0 + s * a, -x],
      [u0 + s * a * 0.55 + j(), (v0 - x) * 0.5],
      [u0, v0],
      [u0 + f * s * c * 0.55 + j(), (v0 + x) * 0.5],
      [u0 + f * s * c, x]
    ];
  };
  // a wood on the ground that f says, thinner toward the drop
  Z.pines = (r, f, o) =>
    Z.wood(
      r,
      (u, v) => {
        const i = Z.iu(u, v);
        if (i < 0) return 0;
        const c = f(u, v, i);
        return c <= 0 ? 0 : ((o && o.d) || 0.72) * sm(0.38, 0.6, vn(u * 0.085, v * 0.085, sd + 808)) * c;
      },
      {st: (o && o.st) || 1.7, br: 0.78, ...(o && o.sp ? {sp: o.sp} : {})}
    );
  // ---- solid rock, and room made in it
  Z.solid = () =>
    Z.each(i => {
      t[i] = ROCK;
      e[i] = 0;
      S.r[i] = 0;
      S.f[i] = 0;
      S.g[i] = (S.g[i] & ~(G_LAND | G_RAVINE)) | G_CAVE;
    });
  const dig = (i, h) => {
    if (t[i] !== ROCK) return;
    t[i] = hash(i % W, (i / W) | 0, sd + 3) > 0.72 ? DIRT : STONE;
    e[i] = h;
    S.r[i] = 0;
  };
  Z.room = (u, v, ru, rv, an, h, q) => Z.blob(u, v, ru, rv, an, q || 809, i => dig(i, h || 0), 0.55);
  // a tunnel along points, w squares wide give or take, opening out here and there
  Z.tunnel = (P, w, h) => {
    const l = Z.line(P, 6),
      F = l.field();
    Z.each((i, u, v, x, y) => {
      const a = Math.abs(F.d[i]) + 0.55 * Z.n(x, y, 0.33, 810),
        s = F.s[i];
      if (a < w * (0.82 + 0.5 * vn(s * 0.16, w * 7, sd + 811))) dig(i, h || 0);
    });
    return l;
  };
  // a pool on the floor; pillars and teeth of stone
  Z.tarn = (u, v, ru, rv, an, q) => {
    Z.blob(
      u,
      v,
      ru + 2.4,
      rv + 2.4,
      an,
      q || 812,
      i => {
        if (t[i] < WATER && !S.f[i]) e[i] = Math.min(e[i], 1);
      },
      0.55
    );
    Z.blob(
      u,
      v,
      ru,
      rv,
      an,
      q || 812,
      (i, d) => {
        if (t[i] >= WATER || S.f[i] || e[i] > 1) return;
        t[i] = WATER;
        e[i] = d < 0.5 ? -2 : -1;
        S.r[i] = 0;
        K.push(i);
      },
      0.55
    );
  };
  Z.pillar = (u, v, R) =>
    Z.blob(
      u,
      v,
      R,
      R * 0.85,
      u,
      813,
      i => {
        if (t[i] < WATER && !S.f[i] && !(S.c[i] & C_PATH)) {
          t[i] = ROCK;
          e[i] = 0;
          S.r[i] = 0;
        }
      },
      0.4
    );
  // a shelf along the wall of a chamber, h high, where m(u,v) says
  Z.shelf = (m, h) =>
    Z.each((i, u, v) => {
      if (t[i] < WATER && !S.f[i] && m(u, v, i)) {
        e[i] = h;
        S.r[i] = 0;
      }
    });
  return Z;
}
// Gorge
//   deep    a river far down between its walls; a rope bridge at the narrows, an arch of rock, paths down to a ford
//   meet    two gorges run together; three rims look down on the gravel where the rivers join
//   falls   the river comes down over a step in its bed into a pool, walls on both sides
//   island  a tower of rock in the middle of the river, bridged from one rim, a fallen tree from the other
LAYOUTS.gorge = ['deep', 'meet', 'falls', 'island'];
SCF.gorge = (RG, sd, am) => {
  const Z = mKit(RG, sd, 'gorge'),
    kind = layOf('gorge'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 9),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.26,
    H = cl(fs * 2, 6, 17),
    bump = (s, c, w) => Math.exp(-(((s - c) / w) ** 2)),
    trees = (l, o) =>
      Z.pines(wd, (u, v, i) => {
        if (o.off && o.off(u, v)) return 0;
        if (e[i] < o.h - 1) {
          const z = vn(u * 0.2, v * 0.2, sd + 821);
          return z > 0.55 ? 0.45 : 0;
        }
        let d = 99;
        for (const m of l) {
          const z = m.q(u, v);
          d = Math.min(d, Math.abs(z[1]) - m.rim(z[0], z[1] < 0 ? -1 : 1));
        }
        return d < 1 ? 0 : d < 3 ? 0.4 : 1;
      }),
    fallen = (l, n) => {
      for (let j = 0; j < n; j++) {
        const s = l.len * (0.15 + 0.7 * b()),
          g = b() < 0.5 ? -1 : 1,
          p = l.pt(s, g * (l.f(s, g) - 1.2));
        Z.rocks(b, ...p, 4, 1.8, 1.35);
      }
    };
  if (kind === 'deep') {
    const l = Z.line(r() < 0.35 ? Z.down_(r, u0, v0, U * 0.4) : Z.course(r, u0, v0, V * 0.42), 7),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      g = r() < 0.5 ? -1 : 1,
      sa = s0 + o * (20 + 3 * r()) * q,
      sf = s0 - o * (17 + 2 * r()) * q,
      nar = s => Math.min(1, bump(s, s0, 5.5) + bump(s, sa, 4.5));
    Z.high(H, 2);
    Z.gorge(l, {
      w: s => (2 + 0.7 * vn(s * 0.08, 3, sd + 822) + 0.5 * bump(s, sf, 4)) * Math.max(0.85, q),
      f: (s, h) => 2.2 + (4.2 + 3.4 * vn(s * 0.075, h + 3, sd + 823)) * q * (1 - nar(s)),
      b: (s, h) =>
        (h === g
          ? 5 * bump(s, s0 - o * 8 * q, 5 * q) + 5 * bump(s, s0 + o * 11 * q, 4 * q)
          : 5.4 * bump(s, s0 + o * 9 * q, 5.5 * q) + 4.4 * bump(s, sf + o * 2, 4 * q)) *
        q *
        (1 - nar(s)),
      hb: Math.round(H * 0.5)
    });
    // level ground at both ends of the bridge
    for (const h of [-1, 1]) {
      const p = l.pt(s0, h * (l.rim(s0, h) + 3.6));
      Z.blob(
        ...p,
        5,
        4,
        0,
        824,
        i => {
          if (e[i] > H - 2) e[i] = H;
        },
        0.3
      );
      const p2 = l.pt(sa, h * (l.rim(sa, h) + 3));
      Z.blob(
        ...p2,
        3.4,
        3.4,
        0,
        824,
        i => {
          if (e[i] > H - 2) e[i] = H;
        },
        0.3
      );
    }
    Z.arch(l, sa, 2.6, H);
    const B = Z.span(l, s0, T > 1 ? 2 : 1, 1);
    Z.bars(l, sf, 2.8 * q, 0.36);
    const end = h => (B ? (l.q(...B.a)[1] * h > 0 ? B.a : B.b) : l.pt(s0, h * (l.rim(s0, h) + 1))),
      nrm = h => {
        const a = l.tan(s0);
        return Math.atan2(a[2] * h, -a[3] * h);
      },
      A = end(g),
      C = end(-g),
      f = B ? B.f : [0, 1],
      off = (p, h, d) => {
        const z = B
          ? (B.b[0] - B.a[0]) * (p === B.b ? 1 : -1) * Math.abs(f[0])
            ? [Math.sign(p[0] - l.pt(s0, 0)[0]), 0]
            : [0, Math.sign(p[1] - l.pt(s0, 0)[1]) || 1]
          : [0, h];
        return [p[0] + z[0] * d, p[1] + z[1] * d];
      };
    // roads from the bridge out to the edges, and paths down to the ford from both rims
    Z.way(r, off(A, g, 1), nrm(g) + (r() - 0.5) * 0.8, 2, 'd', {by: [off(A, g, 5)], wig: 0.18, g: 1});
    Z.way(r, off(C, -g, 1), nrm(-g) + (r() - 0.5) * 0.8, 2, 'd', {by: [off(C, -g, 5)], wig: 0.18, g: 1});
    const d1 = Z.down(l, s0 - o * 4 * q, g, -o, H),
      d2 = Z.down(l, s0 - o * 5 * q, -g, -o, H);
    Z.road([d1.foot, l.pt(sf, g * (l.w(sf) + 1)), l.pt(sf, 0), l.pt(sf, -g * (l.w(sf) + 1)), d2.foot], 1, 't', {
      cut: 1,
      ford: 1
    });
    for (const [p, h] of [
      [d1.top, g],
      [d2.top, -g]
    ]) {
      const c = off(h === g ? A : C, h, 6);
      Z.road([p, [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2], c], 1, 't', {cut: 1});
    }
    Z.scramble(l, s0 + o * 11 * q, g, H * 0.5, 2);
    Z.cut(
      [
        l.pt(s0 + o * 9 * q, g * (l.f(s0 + o * 9 * q, g) + 2)),
        l.pt(s0 + o * 12 * q, g * (l.rim(s0 + o * 12 * q, g) - 0.5)),
        l.pt(s0 + o * 14 * q, g * (l.rim(s0 + o * 14 * q, g) + H * 0.3 + 1.5))
      ],
      2
    );
    Z.scramble(l, s0 + o * 12 * q, -g, H, 2);
    const cp = off(A, g, 6.5),
      ta = nrm(g) + Math.PI;
    Z.camp(b, cp[0] + Math.cos(ta + HP) * 4.5, cp[1] + Math.sin(ta + HP) * 4.5, ta, 2 + (T > 1 ? 1 : 0));
    Z.put(b, ...off(A, g, 2), {t: 'V', s: 0.95, a: Z.ang(...l.tan(s0).slice(2))});
    fallen(l, 10);
    trees([l], {h: H, off: (u, v) => Math.hypot(u - A[0], v - A[1]) < 8 || Math.hypot(u - C[0], v - C[1]) < 4});
    Z.smooth();
    Z.done('deep', [...off(A, g, 1.5), 3.8 * q + 1], {bridge: B}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 9 * q && Math.abs(z[1]) < 9 * q;
    });
  } else if (kind === 'meet') {
    const l = Z.line(Z.course(r, u0, v0, V * 0.3, r() < 0.5 ? 'bow' : 'slant'), 7),
      s0 = l.q(u0, v0)[0],
      m = l.pt(s0, 0),
      g = r() < 0.5 ? -1 : 1,
      le = (r() - 0.5) * 20 * q,
      l2 = Z.line(
        [m, [m[0] + le * 0.35, m[1] + g * 9 * q], [m[0] + le, m[1] + g * 20 * q], [m[0] + le * 1.5, g * (V + 8)]],
        7
      ),
      o = r() < 0.5 ? -1 : 1,
      s1 = s0 + o * (15 + 2 * r()) * q,
      s2 = (15 + 2.5 * r()) * q;
    Z.high(H, 2);
    const wf = (c, x) => s => (1.7 + 0.6 * vn(s * 0.08, c, sd + 825) + 0.7 * bump(s, x, 6)) * Math.max(0.85, q);
    Z.gorge(l, {
      w: wf(3, s0),
      f: (s, h) =>
        2 + (3.6 + 2.6 * vn(s * 0.075, h + 3, sd + 826) + 5.2 * bump(s, s0, 8 * q)) * q * (1 - 0.96 * bump(s, s1, 4.5)),
      b: (s, h) => (h === -g ? 5.2 * q * bump(s, s0 - o * 2, 7 * q) : 4 * q * bump(s, s0 - o * 17 * q, 4 * q)),
      hb: Math.round(H * 0.5)
    });
    Z.gorge(l2, {
      w: wf(4, 0),
      f: (s, h) =>
        2 + (3 + 2.4 * vn(s * 0.08, h + 5, sd + 827) + 3 * bump(s, 0, 8 * q)) * q * (1 - 0.96 * bump(s, s2, 4.5)),
      b: (s, h) => (h * o > 0 ? 3.6 * q * bump(s, 9 * q, 3.6 * q) : 0),
      hb: Math.round(H * 0.5)
    });
    for (const [L_, s] of [
      [l, s1],
      [l2, s2]
    ])
      for (const h of [-1, 1])
        Z.blob(
          ...L_.pt(s, h * (L_.rim(s, h) + 3)),
          4.4,
          3.6,
          0,
          824,
          i => {
            if (e[i] > H - 2) e[i] = H;
          },
          0.3
        );
    const B1 = Z.span(l, s1, T > 1 ? 2 : 1, 1),
      two = r() < 0.6 || T > 1,
      B2 = two ? Z.span(l2, s2, 1, 1, {bare: 1}) : 0;
    if (B2) {
      Z.put(b, B2.a[0], B2.a[1], {t: 'l', du: B2.b[0] - B2.a[0], dv: B2.b[1] - B2.a[1], s: 1.3});
    } else Z.arch(l2, s2, 2.4, H);
    // the three rims, each with its way down to the gravel
    const c1 = Z.down(l, s0 - o * 3 * q, -g, -o, H),
      D2 = Z.down(l, s0 + (le > 0 ? -1 : 1) * (9 + H * 0.9) * q * 1, g, le > 0 ? 1 : -1, H, {w: 1});
    Z.scramble(l, s0 + o * 8 * q, -g, H * 0.5, 2);
    Z.scramble(l2, (8 + r()) * q, (le > 0 ? 1 : -1) * 0 || 1, H, 2);
    Z.scramble(l2, (9 + r()) * q, -1, H, 2);
    Z.cut(
      [
        l.pt(s0 - o * 3 * q, -g * (l.f(s0 - o * 3 * q, -g) + 2)),
        l.pt(s0 - o * 6 * q, -g * (l.rim(s0 - o * 6 * q, -g) - 0.4)),
        l.pt(s0 - o * 8 * q, -g * (l.rim(s0 - o * 8 * q, -g) + H * 0.3 + 1.5))
      ],
      2
    );
    Z.bars(l, s0 - o * 7 * q, 2.4 * q, 0.36);
    Z.bars(l, s0 + o * 7 * q, 2.2 * q, 0.36);
    Z.bars(l2, 7.5 * q, 2.2 * q, 0.36);
    const M = l.pt(s0 + (le > 0 ? -1 : 1) * 2.4 * q, g * (l.w(s0) + 3 * q));
    Z.road(
      [
        c1.foot,
        l.pt(s0 - o * 7 * q, -g * (l.w(s0 - o * 7 * q) + 0.6)),
        l.pt(s0 - o * 7 * q, g * (l.w(s0 - o * 7 * q) + 0.6)),
        M
      ],
      1,
      't',
      {cut: 1, ford: 1}
    );
    for (const [p, a] of [
      [c1.top, g > 0 ? -HP : HP],
      [D2.top, g > 0 ? HP : -HP]
    ])
      Z.way(r, p, a + (r() - 0.5) * 1.1, 2, 't', {wig: 0.2});
    if (B1) {
      const f = B1.f,
        c = l.pt(s1, 0);
      for (const p of [B1.a, B1.b]) {
        const z = [Math.sign(p[0] - c[0]) * f[0], Math.sign(p[1] - c[1]) * f[1]];
        Z.way(r, [p[0] + z[0], p[1] + z[1]], Math.atan2(z[1], z[0]) + (r() - 0.5) * 0.9, 1, 't', {
          wig: 0.2,
          by: [[p[0] + z[0] * 4, p[1] + z[1] * 4]]
        });
      }
    }
    Z.camp(b, ...M, g > 0 ? -HP : HP, 2 + (T > 1 ? 1 : 0), {cart: 0});
    for (let j = 0; j < 4; j++) {
      const p = l.pt(s0 + (b() * 2 - 1) * 7 * q, (b() * 2 - 1) * 6 * q);
      if (Z.free(...p, 1)) Z.put(b, ...p, {t: 'l', du: (b() - 0.5) * 4, dv: (b() - 0.5) * 3, s: 1});
    }
    fallen(l, 8);
    fallen(l2, 5);
    trees([l, l2], {h: H, off: (u, v) => Math.hypot(u - M[0], v - M[1]) < 5.5});
    Z.smooth();
    Z.done('meet', [...M, 3.8 * q + 1], {two: B2}, (u, v) => Math.hypot(u - m[0], v - m[1]) < 11 * q);
  } else if (kind === 'falls') {
    const l = Z.line(r() < 0.6 ? Z.down_(r, u0, v0, U * 0.36) : Z.course(r, u0, v0, V * 0.36), 7),
      s0 = l.q(u0, v0)[0],
      zl = Math.min(0, 4 - fs),
      zu = zl + fs,
      top = cl(zu + fs, 4, 20),
      g = r() < 0.5 ? -1 : 1,
      s2 = s0 + (17 + 2 * r()) * q,
      z = s => (s < s0 ? zu : zl);
    Z.high(top, 2);
    Z.gorge(l, {
      z,
      w: s => (1.9 + 0.6 * vn(s * 0.08, 3, sd + 829) + 3 * bump(s, s0 + 4.4 * q, 3.2 * q)) * Math.max(0.85, q),
      f: (s, h) => 2.4 + (4.4 + 3 * vn(s * 0.075, h + 3, sd + 830) + 3.4 * bump(s, s0 + 6 * q, 6 * q)) * q,
      b: (s, h) => (h === g ? 4.6 * q * bump(s, s0 + 11 * q, 5 * q) : 0),
      hb: Math.round((zl + top) / 2),
      gr: 0.06
    });
    // stepping stones along the lip, gravel to wade below the pool, a wet stair up beside the water
    {
      const p = l.tan(s0 - 2.6);
      Z.each((i, u, v) => {
        const a = (u - p[0]) * p[2] + (v - p[1]) * p[3],
          d = -(u - p[0]) * p[3] + (v - p[1]) * p[2];
        if (t[i] === WATER && Math.abs(a) < 0.8 && e[i] > zl - 1 && Math.floor(d + 40) & 1) {
          t[i] = STONE;
          e[i] = zu;
          S.r[i] = 0;
          K.push(i);
        }
      });
    }
    Z.bars(l, s2, 2.8 * q, 0.36);
    const st = (h, x) => {
      const w = l.w(s0 + 2) + (l.f(s0 + 2, h) - l.w(s0 + 2)) * x;
      Z.cut(
        [l.pt(s0 + fs * 0.5 + 3.2, h * (w + 1.4)), l.pt(s0 + 0.6, h * w), l.pt(s0 - fs * 0.35 - 2, h * w)],
        h === g ? 1 : 2,
        {rough: 0.6}
      );
    };
    st(g, 0.35);
    st(-g, 0.7);
    const a1 = Z.down(l, s0 - (4 + top - zu) * q - 2, g, -1, top - zu),
      a2 = Z.down(l, s2 - (top - zl) * 0.4, -g, 1, top - zl);
    Z.scramble(l, s0 + 11 * q, g, top - zl, 2);
    Z.scramble(l, s0 - 13 * q, -g, top - zu, 2);
    for (const [p, h] of [
      [a1.top, g],
      [a2.top, -g]
    ]) {
      const n = l.tan(s0);
      Z.way(r, p, Math.atan2(n[2] * h, -n[3] * h) + (r() - 0.5) * 0.8, 2, 't', {wig: 0.2});
    }
    Z.road([a1.foot, l.pt(s0 - 6 * q, g * (l.w(s0 - 6 * q) + 1.6)), l.pt(s0 - 2.6, g * (l.w(s0 - 2.6) + 1))], 1, 't', {
      cut: 1
    });
    const M = l.pt(s0 + 8 * q, -g * (l.w(s0 + 8 * q) + 2.6 * q));
    Z.road([a2.foot, l.pt(s2, -g * (l.w(s2) + 1.2)), M], 1, 't', {cut: 1});
    Z.road(
      [
        l.pt(s2, -g * (l.w(s2) + 0.6)),
        l.pt(s2, 0),
        l.pt(s2, g * (l.w(s2) + 1)),
        l.pt(s0 + 11 * q, g * (l.f(s0 + 11 * q, g) - 1.5))
      ],
      1,
      't',
      {cut: 1, ford: 1}
    );
    // what the pilgrims left by the pool
    Z.col(b, ...l.pt(s0 + 4 * q, -g * (l.w(s0 + 4 * q) + 1.6)), 0, 1, 0.7);
    Z.col(b, ...l.pt(s0 + 4 * q, g * (l.w(s0 + 4 * q) + 1.6)), 0, 1, 0.7);
    Z.camp(b, ...M, Math.atan2(l.pt(s0, 0)[1] - M[1], l.pt(s0, 0)[0] - M[0]), 2 + (T > 1 ? 1 : 0), {cart: 0});
    for (let j = 0; j < 5; j++) Z.rocks(b, ...l.pt(s0 + 1.5 + b() * 2, (b() * 2 - 1) * l.f(s0, 1) * 0.9), 4, 1.6, 1.3);
    fallen(l, 8);
    trees([l], {h: top, off: (u, v) => Math.hypot(u - M[0], v - M[1]) < 5.5});
    Z.smooth();
    Z.done('falls', [...M, 3.8 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return z[0] > s0 - 6 * q && z[0] < s0 + 14 * q && Math.abs(z[1]) < 10 * q;
    });
  } else {
    const l = Z.line(Z.course(r, u0, v0, V * 0.3), 7),
      s0 = l.q(u0, v0)[0],
      Ru = (8 + 1.6 * r()) * q,
      Rv = (5 + 0.9 * r()) * q,
      g = r() < 0.5 ? -1 : 1,
      o = r() < 0.5 ? -1 : 1,
      gap = 3.6 * q + 0.6,
      z = l.tan(s0),
      an = Math.atan2(z[3], z[2]),
      near = s => sm(Ru + 5 * q, Ru * 0.72, Math.abs(s - s0)),
      fl = (s, h) => 2.2 + (3.6 + 3 * vn(s * 0.075, h + 3, sd + 831)) * q * (1 - near(s)) + (Rv + gap - 2.2) * near(s);
    Z.high(H, 2);
    Z.gorge(l, {
      w: s => (2 + 0.5 * vn(s * 0.08, 3, sd + 832)) * Math.max(0.85, q) * (1 - near(s)) + (Rv + gap + 0.6) * near(s),
      f: fl,
      b: (s, h) => 4.4 * q * bump(s, s0 + (h === g ? 1 : -1) * o * 21 * q, 5 * q),
      hb: Math.round(H * 0.5)
    });
    // the island stands as high as the rims; the river has dropped its gravel in the slack water at both ends
    const hi = H - (H > 8 ? 1 : 0);
    for (const h of [-1, 1]) {
      const p = l.pt(s0 + h * (Ru + 3.2 * q), 0);
      Z.blob(
        ...p,
        5.6 * q,
        2.9 * q,
        an,
        833,
        i => {
          if (t[i] === WATER) {
            t[i] = DIRT;
            e[i] = 0;
            S.r[i] = hash(i, 3, sd + 834) < 0.45 ? R_ROCKS : 0;
            K.push(i);
          }
        },
        0.5
      );
    }
    Z.blob(
      ...l.pt(s0, 0),
      Ru,
      Rv,
      an,
      835,
      (i, d) => {
        t[i] = vn((i % W) * 0.26, ((i / W) | 0) * 0.26, sd + 836) > 0.5 ? STONE : GRASS;
        e[i] = hi + (d < 0.35 ? 1 : 0);
        S.r[i] = 0;
        K.push(i);
      },
      0.35
    );
    for (const h of [-1, 1])
      Z.blob(
        ...l.pt(s0, h * (l.rim(s0, h) + 3.4)),
        7 * q + 1,
        3.6,
        an,
        824,
        i => {
          if (e[i] > H - 2) e[i] = H;
        },
        0.3
      );
    Z.cut([l.pt(s0 + o * (Ru + hi * 0.62 + 2.6), 0), l.pt(s0 + o * (Ru + 0.2), 0.6), l.pt(s0 + o * Ru * 0.55, 0)], 2);
    if (T > 1)
      Z.cut([l.pt(s0 - o * (Ru + hi * 0.55 + 2), 0), l.pt(s0 - o * Ru * 0.95, -0.6), l.pt(s0 - o * Ru * 0.6, 0)], 1);
    const br = (s, h, w, x) => {
        const a = l.pt(s, h * Rv * 0.75),
          c = l.pt(s, h * (l.rim(s, h) + 1.6)),
          m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2],
          ax = Math.abs(c[0] - a[0]) > Math.abs(c[1] - a[1]) ? 'u' : 'v',
          B = Z.bridge(...m, ax, w, 1, x);
        if (!B) return null;
        B.f = ax === 'u' ? [1, 0] : [0, 1];
        const C0 = l.pt(s, 0);
        B.out = Math.hypot(B.a[0] - C0[0], B.a[1] - C0[1]) > Math.hypot(B.b[0] - C0[0], B.b[1] - C0[1]) ? B.a : B.b;
        B.inn = B.out === B.a ? B.b : B.a;
        return B;
      },
      B1 = br(s0 + o * 1.5 * q, g, T > 1 ? 2 : 1),
      B2 = br(s0 - o * 2.5 * q, -g, 1, {bare: 1});
    if (B2) Z.put(b, B2.out[0], B2.out[1], {t: 'l', du: B2.inn[0] - B2.out[0], dv: B2.inn[1] - B2.out[1], s: 1.35});
    for (const [B, , w] of [
      [B1, g, 2],
      [B2, -g, 1]
    ])
      if (B) {
        const d = [Math.sign(B.out[0] - B.inn[0]) * B.f[0], Math.sign(B.out[1] - B.inn[1]) * B.f[1]];
        Z.way(r, [B.out[0] + d[0], B.out[1] + d[1]], Math.atan2(d[1], d[0]) + (r() - 0.5) * 0.8, w, w > 1 ? 'd' : 't', {
          wig: 0.2,
          by: [[B.out[0] + d[0] * 5, B.out[1] + d[1] * 5]]
        });
      }
    // down to the river from both rims and over the gravel to the foot of the rock
    const s1 = s0 + o * (Ru + 9 * q),
      d1 = Z.down(l, s1 + o * (H * 0.75 + 4), -g, -o, H),
      d2 = Z.down(l, s0 - o * (Ru + 8 * q + H * 0.75), g, o, H);
    Z.bars(l, s1, 2.4 * q, 0.4);
    Z.bars(l, s0 - o * (Ru + 8 * q), 2.4 * q, 0.4);
    Z.road([d1.foot, l.pt(s1 - o * 2, -g * 1.6), l.pt(s0 + o * (Ru + hi * 0.62 + 2.6), 0)], 1, 't', {cut: 1, ford: 1});
    for (const [p, h] of [
      [d1.top, -g],
      [d2.top, g]
    ]) {
      const n = l.tan(s0);
      Z.way(r, p, Math.atan2(n[2] * h, -n[3] * h) + (r() - 0.5) * 0.7, 1, 't', {wig: 0.2});
    }
    Z.scramble(l, s0 + o * 19 * q, g, H * 0.5, 2);
    const M = l.pt(s0, 0),
      i0 = Z.iu(...M);
    if (i0 >= 0)
      Z.ruin(Z.R_('cell'), Math.round(M[0]) - 2, Math.round(M[1]) - 2, 4, 4, {
        h: e[i0],
        brk: 0.4,
        doors: [
          [0, g || 1, 1, 1],
          [o, 0, 1, 1]
        ]
      });
    Z.gear(b, ...l.pt(s0 + o * Ru * 0.45, -g * Rv * 0.35), [
      ['F', 0, 0, 0.85],
      ['X', 1.3, 0.5, 0.75],
      ['B', -1.1, 0.7, 0.7]
    ]);
    if (B1)
      Z.put(
        b,
        B1.inn[0] - Math.sign(B1.out[0] - B1.inn[0]) * B1.f[0] * 1.8,
        B1.inn[1] - Math.sign(B1.out[1] - B1.inn[1]) * B1.f[1] * 1.8,
        {t: 'V', s: 0.9, a: Z.ang(B1.f[1], B1.f[0])}
      );
    fallen(l, 9);
    trees([l], {
      h: H,
      off: (u, v) => {
        const y = l.q(u, v);
        return Math.abs(y[0] - s0) < Ru * 1.1 && Math.abs(y[1]) < Rv * 1.1 && vn(u * 0.3, v * 0.3, sd + 837) < 0.6;
      }
    });
    Z.smooth();
    Z.done('island', [...M, 3.8 * q + 1], {tree: B2}, (u, v) => {
      const y = l.q(u, v);
      return Math.abs(y[0] - s0) < Ru + 5 * q && Math.abs(y[1]) < Rv + gap + 2;
    });
  }
};
// Mountain
//   summit  a peak going up in steps, a path winding round it, gullies up its other sides
//   saddle  a ridge with one low place in it, where the path goes over
//   bowl    a hollow under the peaks with a small lake, open on one side
//   scree   a cliff band across the slope, a cave on the ledge half way up, scree where the band has broken
LAYOUTS.mount = ['summit', 'saddle', 'bowl', 'scree'];
SCF.mountain = (RG, sd, am) => {
  const Z = mKit(RG, sd, 'mount'),
    kind = layOf('mount'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 8),
    T = tierN(),
    nt = cl(Math.floor(21 / fs), 2, 3),
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.28,
    pol = (a, R, s) => [u0 + Math.cos(a) * R, v0 + Math.sin(a) * R * (s || 0.85)],
    roll = (x, y, a) => Math.round(fbm(x / 14, y / 14, sd + 3) * (a ?? 3)),
    // rock where it is steep and high, turf lower down, snow on the tops
    dress = lv => {
      const km = new Uint8Array(W * H);
      for (const i of K) km[i] = 1;
      Z.each((i, u, v, x, y) => {
        if (km[i] || t[i] >= WATER || S.f[i] || S.c[i] & C_PATH) return;
        const n = Z.pn(x, y, 0.12, 841),
          h = lv(i, u, v, x, y);
        if (h >= 2 && n > 0.56 - 0.1 * h) t[i] = STONE;
        else if (n < 0.16) t[i] = DIRT;
        else t[i] = GRASS;
        if (h >= nt && nt > 2 && Z.pn(x, y, 0.1, 842) > 0.5) {
          S.b[i] = B_SNOW;
          S.g[i] |= G_BIOME;
          t[i] = GRASS;
        }
        if (!S.r[i] && vn(x * 0.21, y * 0.21, sd + 843) * dK() > 0.74) S.r[i] = R_ROCKS;
      });
    },
    firs = (f, d) => Z.pines(wd, f, {sp: 'c', st: 1.8, d: d || 0.62}),
    foot = () => {
      // stone that has come off each face lies under it
      for (let j = 0, n = 0; j < 400 && n < 26 * Math.max(0.5, k * k); j++) {
        const u = (b() * 2 - 1) * U,
          v = (b() * 2 - 1) * V,
          i = Z.iu(u, v);
        if (i < 0 || t[i] >= WATER || S.f[i] || S.c[i] & C_PATH) continue;
        const x = i % W,
          y = (i / W) | 0;
        if (
          !D.some(([dx, dy]) => {
            const m = Z.at(x + dx * 2, y + dy * 2);
            return m >= 0 && e[m] - e[i] >= CLF;
          })
        )
          continue;
        n++;
        Z.rocks(b, u, v, 2 + ((b() * 3) | 0), 1.5, 1.2);
        if (b() < 0.4) S.r[i] = R_RUBBLE;
      }
    },
    cairn = (p, s) => {
      Z.put(b, ...p, {t: 'Q', v: 0, s: s || 1.1});
      Z.rocks(b, p[0] + 0.8, p[1] + 0.6, 3, 1, 0.7);
    };
  if (kind === 'summit') {
    const a0 = r() * 6.283,
      dr = r() < 0.5 ? -1 : 1,
      W_ = [0, 1, 2, 3].map(j => [r() * 6.283, 0.12 + 0.16 * r()]),
      rad = (j, a) =>
        ([5.6, 11.6, 18][j] + (nt < 3 ? 1.5 : 0)) * q * (1 + W_[j][1] * Math.cos(a - W_[j][0]) * (j + 1) * 0.8),
      la = a0 + dr * (2.2 + 1.2 * r()),
      lo = [0, 2.4 * q, 5.6 * q],
      el = 0.62 + 0.2 * r(),
      ea = r() * 3.14,
      ce = Math.cos(ea),
      se = Math.sin(ea),
      lv = (u, v, x, y) => {
        const m = 1 + 0.5 * (vn(x * 0.1, y * 0.1, sd + 844) - 0.5) + 0.1 * Z.n(x, y, 0.4, 845);
        for (let j = 0; j < nt; j++) {
          const p = u - u0 - Math.cos(la) * lo[j],
            s = v - v0 - Math.sin(la) * lo[j],
            w = j === nt - 1 ? el : 0.86;
          if (Math.hypot(p * ce + s * se, (-p * se + s * ce) / w) * m < rad(j, Math.atan2(s, p))) return nt - j;
        }
        return 0;
      },
      L = new Uint8Array(W * H);
    Z.each((i, u, v, x, y) => {
      const z = lv(u, v, x, y);
      L[i] = z;
      e[i] = cl(z ? 1 + z * fs + Math.min(1, roll(x, y, 2)) : Math.max(0, roll(x, y)), -8, 24);
      S.r[i] = 0;
    });
    // the path winds up from ledge to ledge; gullies go straight up on two other sides
    const P = [],
      top_ = (j, a) => {
        let d = 1;
        for (; d < 34 * q; d += 0.5) {
          const p = pol(a, d),
            i = Z.iu(...p);
          if (i < 0 || L[i] < nt - j) break;
        }
        return d;
      },
      mid = (j, a) => (top_(j, a) + (j ? top_(j - 1, a) : 0)) * 0.5,
      edge = (j, a, m) => pol(a, top_(j, a) + m);
    P.push(Z.rim(...edge(nt - 1, a0, 6), a0 + (r() - 0.5) * 0.5));
    let a = a0;
    for (let j = nt - 1; j >= 0; j--) {
      P.push(edge(j, a, fs * 0.6 + 1.5));
      P.push(edge(j, a + dr * 0.22, -0.8));
      if (j) {
        for (const f of [0.55, 0.95]) P.push(pol(a + dr * f, mid(j, a + dr * f)));
        a += dr * (1.35 + 0.3 * r());
      } else P.push(pol(a + dr * 0.3, 1.5));
    }
    Z.road(P, 1, 't', {cut: 1, g: 1.4});
    const gul = (ang, from, w) => {
      for (let j = from; j >= 0; j--)
        Z.cut(
          [
            edge(j, ang, fs * 0.6 + 1.6),
            edge(j, ang + 0.05, -0.2),
            edge(j, ang, -(top_(j, ang) - (j ? top_(j - 1, ang) : 0)) * 0.45 - 1)
          ],
          w
        );
    };
    const g1 = a0 + dr * (3.9 + 0.4 * r());
    gul(g1, nt - 1, 2);
    const g2 = a0 - dr * (0.9 + 0.3 * r());
    gul(g2, nt - 1, 1);
    if (nt > 2) gul(a0 + dr * 2.6, 1, 2);
    Z.way(r, edge(nt - 1, g1, fs * 0.6 + 3), g1 + (r() - 0.5) * 0.5, 1, 't', {cut: 1, wig: 0.2});
    const M = [u0, v0],
      i0 = Z.iu(...M);
    const sh = pol(a0 + 2.4, 2.6 * q);
    Z.ruin(Z.R_('hut'), Math.round(sh[0]) - 1, Math.round(sh[1]) - 1, 3, 3, {
      h: e[i0],
      brk: 0.35,
      doors: [[Math.sign(u0 - sh[0]) || 1, 0, 1, 1]]
    });
    Z.put(b, ...pol(a0 - 0.6, 2.4 * q), {t: 'F', s: 1});
    cairn(pol(a0 + 0.7, 2.8 * q), 1.2);
    Z.gear(b, ...pol(a0 - 1.4, 2.8 * q), [
      ['X', 0, 0, 0.75],
      ['B', 0.9, 0.6, 0.7]
    ]);
    foot();
    dress(i => L[i]);
    firs((u, v, i) => (L[i] >= nt ? 0 : L[i] ? 0.45 : 1.1));
    Z.smooth();
    Z.done('summit', [...M, 3.8 * q + 1], {three: nt > 2}, (u, v) => Math.hypot(u - u0, v - v0) < 13 * q);
  } else if (kind === 'saddle') {
    const l = Z.line(Z.course(r, u0, v0, V * 0.24, ['bow', 'slant', 'ess'][Math.floor(r() * 3)]), 7),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      hw = [13.5 * q, 8.6 * q, 4.4 * q].slice(0, nt),
      st = [-99, 5.4 * q, 12.5 * q],
      L = new Uint8Array(W * H),
      wd_ = (j, s, g) => {
        const z = Math.abs(s - s0);
        return (
          hw[j] *
          (0.82 + 0.5 * vn(s * 0.06, j * 3 + g, sd + 846)) *
          (j ? sm(st[j] - 1, st[j] + 4 * q, z) : 0.78 + 0.3 * sm(3 * q, 10 * q, z))
        );
      };
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] * (1 + 0.16 * Z.n(x, y, 0.16, 847)) + 0.5 * Z.n(x, y, 0.42, 848),
        g = d < 0 ? -1 : 1;
      let z = 0;
      for (let j = 0; j < nt; j++) if (Math.abs(d) < wd_(j, s, g)) z = j + 1;
      L[i] = z;
      e[i] = cl(z ? 1 + z * fs + Math.min(1, roll(x, y, 2)) : Math.max(0, roll(x, y)), -8, 24);
      S.r[i] = 0;
    });
    // the road over: up one side, through the saddle, down the other, never straight
    const n = l.tan(s0),
      na = Math.atan2(n[2], -n[3]),
      sw = (3 + 3 * r()) * q * o,
      pt = (s, d) => l.pt(s0 + s, d),
      w1 = h => wd_(0, s0, h),
      P1 = pt(sw * 1.3, w1(1) + fs * 0.8 + 2),
      P2 = pt(-sw * 1.3, -(w1(-1) + fs * 0.8 + 2)),
      r1 = Z.rim(...P1, na + (r() - 0.5) * 0.8),
      r2 = Z.rim(...P2, na + Math.PI + (r() - 0.5) * 0.8);
    Z.road(
      [
        r1,
        [(r1[0] + P1[0]) / 2 + (r() - 0.5) * 7, (r1[1] + P1[1]) / 2],
        P1,
        pt(sw * 0.6, w1(1) - 0.5),
        pt(0, w1(1) * 0.4),
        pt(0, -w1(-1) * 0.4),
        pt(-sw * 0.6, -(w1(-1) - 0.5)),
        P2,
        [(r2[0] + P2[0]) / 2 + (r() - 0.5) * 7, (r2[1] + P2[1]) / 2],
        r2
      ],
      2,
      't',
      {cut: 1, g: 1.2}
    );
    // along the crest on both sides goats come down to it; gullies up the flanks further off
    for (const h of [-1, 1]) {
      const pts = [];
      for (let j = nt - 1; j >= 1; j--) {
        const s = h * (st[j] + 4 * q);
        pts.push([
          pt(s - h * (fs * 0.62 + 2.5), (r() - 0.5) * 2),
          pt(s - h * 0.3, (r() - 0.5) * 2),
          pt(s + h * (3 * q), 0)
        ]);
      }
      pts.forEach(p => Z.cut(p, 2, {rough: 0.2}));
      const gs = h * (15 + 4 * r()) * q,
        sd_ = h * o > 0 ? 1 : -1;
      for (let j = 0; j < nt; j++) {
        const w = wd_(j, s0 + gs, sd_);
        Z.cut([pt(gs - 2, sd_ * (w + fs * 0.6 + 2)), pt(gs, sd_ * (w - 0.2)), pt(gs + 1, sd_ * (w - 2.6))], 2);
      }
      const g2 = h * (9 + 2 * r()) * q;
      Z.cut(
        [
          pt(g2, -sd_ * (wd_(0, s0 + g2, -sd_) + fs * 0.6 + 2)),
          pt(g2 + h, -sd_ * (wd_(0, s0 + g2, -sd_) - 0.2)),
          pt(g2 + h, -sd_ * (wd_(0, s0 + g2, -sd_) - 3))
        ],
        1
      );
    }
    const M = pt(0, 0),
      hp = pt(o * 3.7 * q, 1.9 * q * (r() < 0.5 ? -1 : 1)),
      hs = Z.house(
        Math.round(hp[0]) - 1,
        Math.round(hp[1]) - 1,
        Math.round(hp[0]) + 2,
        Math.round(hp[1]) + 1,
        Math.abs(n[2]) > 0.7 ? -o : 0,
        Math.abs(n[2]) > 0.7 ? 0 : Math.sign(M[1] - hp[1]) || 1,
        {k: 'cottage', mat: 3, rooms: 1}
      );
    cairn(pt(-o * 2.6, 2.2 * q), 1.2);
    cairn(pt(-o * 2.2, -2.4 * q), 1);
    Z.gear(b, ...pt(-o * 3 * q, -0.5), [
      ['F', 0, 0, 0.9],
      ['C', 1.4, 2.6, 0.85],
      ['X', -1.5, 0.8, 0.75]
    ]);
    Z.put(b, ...pt(o * 0.8, w1(1) * 0.55), {t: 'V', s: 0.95, a: Z.ang(n[2], n[3])});
    foot();
    dress(i => L[i]);
    firs((u, v, i) => (L[i] >= 2 ? 0.25 : L[i] ? 0.4 : 1.1));
    Z.smooth();
    Z.done('saddle', [...M, 3.8 * q + 1], {hut: hs}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 8 * q && Math.abs(z[1]) < 8 * q;
    });
  } else if (kind === 'bowl') {
    const a0 = [HP, -HP, 0, Math.PI][Math.floor(r() * 4)] + (r() - 0.5) * 0.8,
      ang = (u, v) => {
        let a = Math.atan2((v - v0) / 0.85, u - u0) - a0;
        while (a > Math.PI) a -= 6.2832;
        while (a < -Math.PI) a += 6.2832;
        return a;
      },
      R1 = (11.6 + 1.4 * r()) * q,
      Rs = [R1, R1 + 5.4 * q, R1 + 10.8 * q].slice(0, nt),
      op = j => 0.34 + 0.13 * j,
      L = new Uint8Array(W * H),
      dd = (u, v, x, y) =>
        Math.hypot(u - u0, (v - v0) / 0.85) *
        (1 + 0.36 * (vn(x * 0.11, y * 0.11, sd + 849) - 0.5) + 0.1 * Z.n(x, y, 0.38, 850));
    Z.each((i, u, v, x, y) => {
      const d = dd(u, v, x, y),
        a = Math.abs(ang(u, v));
      let z = 0;
      for (let j = 0; j < nt; j++)
        if (d > Rs[j] + Math.max(0, (op(j) + 0.55 - a) / 0.55) * 26 * q * (a < op(j) ? 3 : 1)) z = j + 1;
      L[i] = z;
      e[i] = cl(1 + z * fs + (z ? Math.min(2, roll(x, y, 2)) : Math.min(1, roll(x, y, 2))), -8, 24);
      S.r[i] = 0;
    });
    // the lake lies off the middle, against the back wall; its stream leaves by the open side
    const o = r() < 0.5 ? -1 : 1,
      lk = pol(a0 + Math.PI + o * (0.5 + 0.3 * r()), 4.4 * q),
      M = pol(a0 + o * (0.95 + 0.2 * r()), 3.9 * q),
      rl = (5.4 + 1.4 * r()) * q,
      ln = r() * 3;
    const out = [
        lk,
        pol(a0 - o * 0.5, 4.6 * q),
        pol(a0 - o * 0.12, 14 * q),
        Z.rim(...pol(a0, 20 * q), a0 + (r() - 0.5) * 0.3)
      ].map((p, j) => (j === 1 ? [p[0] + (r() - 0.5) * 3, p[1] + (r() - 0.5) * 3] : p)),
      so = Z.stream(out, s => 0.95 + 0.35 * vn(s * 0.1, 3, sd + 851), {sl: 1});
    Z.tarn(...lk, rl, rl * 0.68, ln, 852);
    const sx = so.q(...pol(a0, 9 * q))[0];
    Z.stones(so, sx);
    // in by the open side along the stream; a path let into the wall on one hand; gullies at the back and on the other
    Z.way(r, pol(a0 + o * 0.24, 9 * q), a0 + o * 0.2, 2, 't', {wig: 0.12, cut: 1, by: [pol(a0 + o * 0.17, 14 * q)]});
    Z.road([M, pol(a0 + o * 0.24, 9 * q)], 2, 't', {cut: 1, ford: 1});
    const ra = (a, j, m) => pol(a, Rs[j] + m),
      pa = a0 + o * 1.5,
      P = [];
    for (let j = 0; j < nt; j++) {
      const a = pa + o * j * 0.42;
      P.push(ra(a - o * 0.18, j, -fs * 0.62 - 1.6));
      P.push(ra(a, j, -0.2));
      P.push(ra(a + o * 0.14, j, 1.8));
    }
    P.push(Z.rim(...P[P.length - 1], pa + o * 0.5));
    Z.road([pol(pa, 4.4 * q), ...P], 1, 't', {cut: 1, g: 1.4, no: 1});
    const gl = (a, w, n) => {
      for (let j = 0; j < Math.min(nt, n || 9); j++)
        Z.cut([ra(a + j * 0.09, j, -fs * 0.6 - 1.8), ra(a + j * 0.09, j, 0.2), ra(a + j * 0.09 + 0.03, j, 2.8)], w);
    };
    gl(a0 + Math.PI + (r() - 0.5) * 0.5, 2);
    gl(a0 - o * (1.45 + 0.3 * r()), 2);
    if (T > 1) gl(a0 + o * 2.4, 1, 2);
    Z.way(r, ra(a0 + Math.PI, nt - 1, 4), a0 + Math.PI + (r() - 0.5) * 0.7, 1, 't', {wig: 0.2, cut: 1});
    Z.camp(b, ...M, a0, 2 + (T > 1 ? 1 : 0));
    {
      const p = [1.05, 1.3, 0.8, 1.55, 0.6]
        .map(g => pol(a0 - o * g, (8.6 + Math.abs(g - 1.05)) * q))
        .find(c => {
          for (let y = -3; y <= 3; y++)
            for (let x = -3; x <= 3; x++) {
              const i = Z.iu(c[0] + x, c[1] + y);
              if (i < 0 || t[i] === WATER || L[i]) return 0;
            }
          return 1;
        });
      if (p)
        Z.ruin(Z.R_('fold'), Math.round(p[0]) - 2, Math.round(p[1]) - 1, 4, 3, {
          brk: 0.4,
          worn: 0,
          doors: [[0, Math.sign(v0 - p[1]) || 1, 1, 1]]
        });
    }
    foot();
    dress(i => L[i]);
    firs((u, v, i) => (L[i] >= 2 ? 0.5 : L[i] ? 0.5 : Math.hypot(u - M[0], v - M[1]) < 6 ? 0 : 0.42));
    Z.each((i, u, v, x, y) => {
      if (L[i] || t[i] !== GRASS || S.r[i] || S.c[i] & C_PATH) return;
      if (
        D.some(([dx, dy]) => {
          const j = Z.at(x + dx, y + dy);
          return j >= 0 && t[j] === WATER;
        }) &&
        vn(x * 0.2, y * 0.2, sd + 854) > 0.52
      )
        S.r[i] = R_REEDS;
    });
    Z.smooth();
    Z.done('bowl', [...M, 3.8 * q + 1], {}, (u, v) => Math.hypot(u - u0, v - v0) < R1);
  } else {
    const l = Z.across(r, u0, v0 - 1.5 * q, V * 0.2),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      b0 = 5,
      h1 = b0 + fs,
      h2 = cl(h1 + fs + (T < 2 ? 1 : 0), 0, 22),
      lw = s =>
        (5 + 2.6 * vn(s * 0.07, 3, sd + 855) + 1.8 * Math.exp(-(((s - s0) / (6 * q)) ** 2))) *
        q *
        (0.35 + 0.65 * sm(24 * q, 17 * q, Math.abs(s - s0 - o * 2 * q))),
      L = new Uint8Array(W * H);
    // below the band the slope runs down; the ledge is its middle, narrowing to nothing at both ends
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.9 * Z.n(x, y, 0.14, 856) + 0.6 * Z.n(x, y, 0.4, 857);
      S.r[i] = 0;
      if (d > 0) {
        L[i] = 0;
        e[i] = Math.max(0, b0 - Math.floor(d * 0.42) + (vn(x * 0.12, y * 0.12, sd + 858) > 0.6 ? 1 : 0));
      } else if (d > -lw(s)) {
        L[i] = 1;
        e[i] = h1;
      } else {
        L[i] = 2;
        e[i] = cl(
          h2 +
            Math.min(2, roll(x, y, 3)) +
            (d < -lw(s) - 9 * q ? Math.min(2, Math.floor((-d - lw(s) - 9 * q) * 0.2)) : 0),
          -8,
          24
        );
      }
    });
    // the cave: a mouth in the upper cliff, a chamber behind it
    const cs = s0 + (r() - 0.5) * 4 * q,
      cw = lw(cs),
      Q = (s, d) => l.pt(cs + s, -(cw + d));
    Z.each((i, u, v, x, y) => {
      const z = l.q(u, v),
        a = (z[0] - cs) / (6.6 * q),
        c = (-z[1] - cw - 4.4 * q) / (5.4 * q);
      if (L[i] === 2 && Math.hypot(a, c) * (1 + 0.3 * (vn(x * 0.3, y * 0.3, sd + 859) - 0.5)) < 1 && -z[1] - cw > 0.2) {
        t[i] = ROCK;
        e[i] = h1;
        L[i] = 3;
      }
    });
    {
      const n = Q(0, 4.2 * q),
        z = l.tan(cs);
      Z.blob(
        ...n,
        4.2 * q + 0.4,
        2.7 * q + 0.4,
        Math.atan2(z[3], z[2]),
        860,
        i => {
          if (t[i] === ROCK) {
            t[i] = STONE;
            e[i] = h1;
          }
        },
        0.35
      );
      Z.each((i, u, v) => {
        const y = l.q(u, v);
        if (t[i] === ROCK && Math.abs(y[0] - cs) < 1.25 && -y[1] - cw < 3 * q) {
          t[i] = STONE;
          e[i] = h1;
        }
      });
      if (T > 1)
        Z.each((i, u, v) => {
          const y = l.q(u, v);
          if (t[i] === ROCK && Math.abs(y[0] - cs - o * 4.2 * q) < 0.75 && -y[1] - cw < 4 * q) {
            t[i] = STONE;
            e[i] = h1;
          }
        });
      for (let j = 0; j < 6; j++)
        Z.put(
          b,
          n[0] + (b() - 0.5) * 5,
          n[1] + (b() - 0.5) * 3,
          b() < 0.7 ? {t: 'O', s: 0.75, a: b() * 6} : {t: 'K', s: 0.8}
        );
      Z.put(b, ...n, {t: 'F', s: 0.8});
    }
    // where the band has broken: a fan of scree from the top of the cliff down over the ledge to the slope
    const sc = s0 + o * (13.5 + 2 * r()) * q,
      up = (s, w, P) =>
        Z.cut(
          P.map(([a, d]) => l.pt(s + a, d)),
          w
        );
    up(sc, 3, [
      [0, h1 * 0.8 + 1],
      [0, 0.2],
      [-o * 0.5, -lw(sc) * 0.5]
    ]);
    up(sc - o * 1.5, 2, [
      [0, -lw(sc) + fs * 0.5 + 0.5],
      [0, -lw(sc) - 0.4],
      [o, -lw(sc) - fs * 0.35 - 2]
    ]);
    Z.each((i, u, v, x, y) => {
      const z = l.q(u, v),
        a = Math.abs(z[0] - sc) - (1.6 + Math.max(0, z[1]) * 0.36);
      if (z[1] > -1.4 && z[1] < 13 * q && a + 1.2 * Z.n(x, y, 0.35, 861) < 0 && t[i] < WATER) {
        if (hash(i, 3, sd + 862) < 0.7) S.r[i] = z[1] < 5 * q ? R_RUBBLE : R_ROCKS;
        else S.r[i] = 0;
        t[i] = STONE;
        K.push(i);
      }
    });
    // a path zigzags up to the ledge on the other hand; a chimney at the far end of it goes on to the top
    const zg = s0 - o * (8 + 1.5 * r()) * q,
      zp = [
        Z.rim(...l.pt(zg - o * 8 * q, 14 * q), Math.atan2(l.tan(s0)[2], -l.tan(s0)[3]) + (r() - 0.5) * 0.7),
        l.pt(zg - o * 2 * q, 11 * q),
        l.pt(zg - o * 7 * q, 5.4 * q),
        l.pt(zg - o * 1 * q, 2.2),
        l.pt(zg + o * 2.5 * q, -1.2),
        l.pt(zg + o * 5 * q, -lw(zg + o * 5 * q) * 0.45)
      ];
    Z.road(zp, 2, 't', {cut: 1, g: 1.4});
    const ch = s0 - o * (14.5 + 2 * r()) * q;
    up(ch, 2, [
      [o * 2, -lw(ch) * 0.35],
      [0, -lw(ch) - 0.3],
      [-o, -lw(ch) - fs * 0.55 - 2]
    ]);
    Z.cut(
      [l.pt(ch - o * 5 * q, fs * 0.7 + 4), l.pt(ch - o * 4 * q, 0), l.pt(ch - o * 2 * q, -lw(ch - o * 2 * q) * 0.6)],
      1
    );
    {
      const p = l.pt(ch - o, -lw(ch) - fs * 0.55 - 2),
        n = l.tan(s0);
      Z.way(r, p, Math.atan2(-n[2], n[3]) + (r() - 0.5) * 0.8, 1, 't', {wig: 0.2, cut: 1});
    }
    const M = l.pt(cs, -cw * 0.5);
    Z.gear(b, ...l.pt(cs + o * 3.4 * q, -cw * 0.55), [
      ['X', 0, 0, 0.8],
      ['B', 1, 0.4, 0.75],
      ['X', 0.4, 1.2, 0.7]
    ]);
    Z.put(b, ...l.pt(cs - o * 3.6 * q, -cw * 0.3), {t: 'V', s: 0.95, a: Z.ang(...l.tan(cs).slice(2)) + HP});
    for (let j = 0; j < 5; j++) Z.rocks(b, ...l.pt(cs + (b() * 2 - 1) * 9 * q, -0.9 - b()), 3, 1.4, 1.25);
    foot();
    dress(i => (L[i] === 3 ? 0 : L[i]));
    Z.each(i => {
      if (L[i] === 3 && t[i] < WATER) {
        t[i] = STONE;
        S.r[i] = 0;
        S.b[i] = 0;
        S.g[i] &= ~G_BIOME;
      }
    });
    firs((u, v, i) => (L[i] === 3 ? 0 : L[i] === 1 ? 0.2 : L[i] === 2 ? 0.7 : F.d[i] < 5 * q ? 0.35 : 1.2));
    Z.smooth();
    Z.done('scree', [...M, 3.6 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - cs) < 9 * q && z[1] < 3 * q && z[1] > -cw - 9 * q;
    });
  }
};
// Canyon
//   mesas  tables of rock standing in a dry plain, an arch from one to the next over a cleft in the floor
//   slots  three narrow canyons meet in an open floor, high ground all round
//   box    a canyon with one wide mouth and no other way out that anyone can see
//   neck   a dry river bends right round a tongue of rock and leaves it joined to the plateau by a narrow neck
LAYOUTS.canyon = ['mesas', 'slots', 'box', 'neck'];
SCF.canyon = (RG, sd, am) => {
  const Z = mKit(RG, sd, 'canyon'),
    kind = layOf('canyon'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    wd = Z.R_('wood'),
    fs = cl(hgt(4), 3, 9),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.28,
    H = cl(fs * 2, 6, 17),
    bump = (s, c, w) => Math.exp(-(((s - c) / w) ** 2)),
    dress = () => {
      const km = new Uint8Array(W * H_());
      for (const i of K) km[i] = 1;
      Z.each((i, u, v, x, y) => {
        if (km[i] || t[i] >= WATER || S.f[i] || S.c[i] & C_PATH) return;
        const n = Z.pn(x, y, 0.11, 871);
        if (e[i] >= fs && n > 0.6) t[i] = STONE;
        else if (n < 0.2) t[i] = DIRT;
        if (!S.r[i] && e[i] < fs && vn(x * 0.2, y * 0.2, sd + 872) * dK() > 0.76) S.r[i] = R_ROCKS;
      });
    },
    H_ = () => S.e.length / W,
    foot = () => {
      for (let j = 0, n = 0; j < 500 && n < 34 * Math.max(0.5, k * k); j++) {
        const u = (b() * 2 - 1) * U,
          v = (b() * 2 - 1) * V,
          i = Z.iu(u, v);
        if (i < 0 || t[i] >= WATER || S.f[i] || S.c[i] & C_PATH) continue;
        const x = i % W,
          y = (i / W) | 0;
        if (
          !D.some(([dx, dy]) => {
            const m = Z.at(x + dx * 2, y + dy * 2);
            return m >= 0 && e[m] - e[i] >= CLF;
          })
        )
          continue;
        n++;
        Z.rocks(b, u, v, 3 + ((b() * 3) | 0), 1.7, 1.35);
        if (b() < 0.5) S.r[i] = R_RUBBLE;
      }
    },
    // thorn trees and cactus-like scrub, thickest where water stood last
    thorn = (f, d) => {
      Z.wood(
        wd,
        (u, v) => {
          const i = Z.iu(u, v);
          if (i < 0) return 0;
          const c = f(u, v, i);
          return c <= 0 ? 0 : (d || 0.5) * sm(0.5, 0.68, vn(u * 0.1, v * 0.1, sd + 873)) * c;
        },
        {st: 1.9, t: 'b', br: 0.8}
      );
      for (let j = 0; j < 16 * Math.max(0.4, k * k); j++) {
        const u = (b() * 2 - 1) * U,
          v = (b() * 2 - 1) * V,
          i = Z.iu(u, v);
        if (i < 0 || f(u, v, i) <= 0 || !Z.free(u, v, 0.9)) continue;
        Z.put(b, u, v, {t: 'k', s: 0.8 + 0.45 * b()});
      }
    },
    wash = l =>
      Z.each((i, u, v, x, y) => {
        const z = l.q(u, v),
          d = Math.abs(z[1]) + 0.6 * Z.n(x, y, 0.3, 874);
        if (d < 1.7 && t[i] < WATER && !S.f[i] && e[i] < 3) {
          t[i] = DIRT;
          S.r[i] = vn(z[0] * 0.2, z[1], sd + 875) > 0.6 ? R_ROCKS : 0;
        }
      });
  if (kind === 'mesas') {
    Z.ground(3);
    const a0 = r() * 6.283,
      n = 4 + (r() < 0.5 ? 1 : 0),
      C = [{p: [u0, v0], R: (8.4 + 1.4 * r()) * q, rv: (6 + r()) * q, a: r() * 3}];
    for (let j = 0; j < n; j++) {
      const a = a0 + ((j + (r() - 0.5) * 0.35) / n) * 6.283,
        d = 1 + 0.16 * r();
      C.push({
        p: [u0 + Math.cos(a) * 20.5 * q * d, v0 + Math.sin(a) * 17 * q * d],
        R: (5.6 + 3.2 * r()) * q,
        rv: (4.4 + 2 * r()) * q,
        a: r() * 3,
        an: a
      });
    }
    // each stands on a skirt of fallen stone; the big ones have a second step
    const hs = C.map((c, j) => (j === 0 ? H : r() < 0.3 ? fs : H)),
      M0 = C[0];
    C.forEach((c, j) =>
      Z.blob(
        ...c.p,
        c.R,
        c.rv,
        c.a,
        876 + j * 3,
        (i, d) => {
          e[i] = Math.max(
            e[i],
            1 +
              (hs[j] > fs && d > 0.8 && vn((i % W) * 0.12, ((i / W) | 0) * 0.12, sd + 877) > 0.52 ? fs : hs[j]) +
              (d < 0.4 ? 1 : 0)
          );
          S.r[i] = 0;
          t[i] = GRASS;
        },
        0.5
      )
    );
    // the arch: the nearest table of the same height, and the cleft under it
    let to = null;
    C.slice(1).forEach((c, j) => {
      if (hs[j + 1] !== H) return;
      const d = Math.hypot(c.p[0] - u0, c.p[1] - v0) - c.R;
      if (!to || d < to[0]) to = [d, c];
    });
    if (!to) {
      hs[1] = H;
      to = [0, C[1]];
      Z.blob(
        ...C[1].p,
        C[1].R,
        C[1].rv,
        C[1].a,
        879,
        i => {
          e[i] = 1 + H;
        },
        0.5
      );
    }
    const c1 = to[1],
      dx = c1.p[0] - u0,
      dy = c1.p[1] - v0,
      L = Math.hypot(dx, dy),
      nx = dx / L,
      ny = dy / L,
      hi = d => {
        const i = Z.iu(u0 + nx * d, v0 + ny * d);
        return i >= 0 && e[i] >= H;
      };
    let d0 = 1,
      d1 = L - 1;
    while (d0 < L && hi(d0)) d0 += 0.5;
    while (d1 > d0 && hi(d1)) d1 -= 0.5;
    const gm = (d0 + d1) / 2,
      gc = [u0 + nx * gm, v0 + ny * gm],
      gw = (d1 - d0) / 2,
      ga = Math.atan2(ny, nx);
    Z.blob(
      ...gc,
      gw + 0.8,
      5.4 * q + 1,
      ga,
      880,
      i => {
        if (e[i] < H - 1) {
          t[i] = CHASM;
          e[i] = -6;
          S.r[i] = 0;
          K.push(i);
        }
      },
      0.35
    );
    Z.each((i, u, v, x, y) => {
      const p = (u - u0) * nx + (v - v0) * ny,
        s = -(u - u0) * ny + (v - v0) * nx;
      if (
        p > d0 - 2.5 &&
        p < d1 + 2.5 &&
        Math.abs(s + 0.4 * Z.n(x, y, 0.4, 881)) < 1.25 + (Math.abs(p - gm) > gw - 0.5 ? 0.8 : 0)
      ) {
        t[i] = STONE;
        e[i] = 1 + H;
        S.r[i] = 0;
        S.f[i] = 0;
        K.push(i);
      }
    });
    // ways up: a ramp of broken rock and a gully on this one, a gully up its neighbour and others besides
    const up = (c, h, a, w) => {
      const ca = Math.cos(a),
        sa = Math.sin(a);
      let d = 1;
      for (; d < 16 * q; d += 0.5) {
        const i = Z.iu(c.p[0] + ca * d, c.p[1] + sa * d);
        if (i < 0 || e[i] < fs) break;
      }
      Z.cut(
        [
          [c.p[0] + ca * (d + h * 0.6 + 2) - sa * 1.5, c.p[1] + sa * (d + h * 0.6 + 2) + ca * 1.5],
          [c.p[0] + ca * (d + 0.2), c.p[1] + sa * (d + 0.2)],
          [c.p[0] + ca * Math.max(0.5, d - h * 0.42 - 2), c.p[1] + sa * Math.max(0.5, d - h * 0.42 - 2)]
        ],
        w
      );
    };
    up(M0, H, ga + 2 + 0.5 * r(), 2);
    up(M0, H, ga - 2.2 - 0.5 * r(), 2);
    up(c1, H, ga + (r() < 0.5 ? 0.7 : -0.7), 2);
    C.slice(1).forEach((c, j) => {
      if (c !== c1 && r() < 0.75) up(c, hs[j + 1], c.an + Math.PI + (r() - 0.5) * 1.6, 2);
    });
    const g = ga + 2.3;
    Z.way(r, [u0 + Math.cos(g) * 13 * q, v0 + Math.sin(g) * 11 * q], g + (r() - 0.5) * 0.5, 2, 't', {
      wig: 0.22,
      free: 1
    });
    Z.way(
      r,
      [u0 + Math.cos(ga - 2.4) * 13 * q, v0 + Math.sin(ga - 2.4) * 11 * q],
      ga - 2.4 + (r() - 0.5) * 0.5,
      1,
      't',
      {wig: 0.22, free: 1}
    );
    const rp = [u0 - nx * 3.4 * q, v0 - ny * 3 * q];
    Z.ruin(Z.R_('pueblo'), Math.round(rp[0]) - 2, Math.round(rp[1]) - 2, 5, 4, {
      h: 1 + H,
      brk: 0.42,
      mat: 3,
      doors: [[Math.abs(nx) > 0.7 ? Math.sign(nx) : 0, Math.abs(nx) > 0.7 ? 0 : Math.sign(ny) || 1, 1, 1]]
    });
    Z.gear(b, u0 + nx * 2.4, v0 + ny * 2.4, [
      ['F', 0, 0, 0.9],
      ['X', 1.5, 0.8, 0.75],
      ['B', -1.2, 1.1, 0.7]
    ]);
    foot();
    dress();
    thorn((u, v, i) => (e[i] > fs ? 0.25 : 1));
    Z.smooth();
    Z.done('mesas', [u0, v0, 3.8 * q + 1], {}, (u, v) => Math.hypot(u - u0, v - v0) < 11 * q);
  } else if (kind === 'slots') {
    Z.high(H, 2);
    const a0 = r() * 6.283,
      o = r() < 0.5 ? -1 : 1,
      n = 3 + (T > 1 && r() < 0.6 ? 1 : 0),
      A = [];
    for (let j = 0; j < n; j++) A.push(a0 + ((j + (r() - 0.5) * 0.4) / n) * 6.283);
    const Rf = (8.6 + 1.6 * r()) * q;
    const ls = A.map((a, j) => {
      const x = Z.rim(u0, v0, a),
        px = -Math.sin(a),
        py = Math.cos(a),
        w = () => (r() - 0.5) * 9 * q,
        pts = [[u0, v0]];
      const D_ = Math.hypot(x[0] - u0, x[1] - v0),
        m = Math.max(2, Math.round(D_ / 12));
      for (let z = 1; z < m; z++) {
        const y = w();
        pts.push([u0 + (Math.cos(a) * D_ * z) / m + px * y, v0 + (Math.sin(a) * D_ * z) / m + py * y]);
      }
      pts.push(x);
      return Z.line(pts, 7);
    });
    ls.forEach((l, j) =>
      Z.gorge(l, {
        f: (s, h) =>
          1.5 +
          (0.9 +
            1.5 * vn(s * 0.12, h + j * 4, sd + 882) +
            2.4 * Math.max(0, vn(s * 0.06, j + 7, sd + 883) - 0.58) * 3) *
            Math.max(0.8, q),
        b: (s, h) => (h === (j & 1 ? 1 : -1) * o ? 3.4 * q * bump(s, (14 + j * 2) * q, 3.6 * q) : 0),
        hb: Math.round(H * 0.5),
        gr: 0.05
      })
    );
    // the open floor where they meet, a shelf part way up one side of it, a pillar the floods have left
    const sa = A[0] + (A[1] - A[0]) * 0.5;
    Z.blob(
      u0,
      v0,
      Rf * 1.12,
      Rf,
      a0,
      884,
      (i, d) => {
        e[i] = Math.min(e[i], d > 0.86 && hash(i, 3, sd + 885) < 0.3 ? 1 : 0);
        t[i] = vn((i % W) * 0.16, ((i / W) | 0) * 0.16, sd + 886) > 0.45 ? DIRT : GRASS;
        S.r[i] = 0;
      },
      0.4
    );
    Z.blob(
      u0 + Math.cos(sa) * (Rf + 1.4 * q),
      v0 + Math.sin(sa) * (Rf * 0.9 + 1.2 * q),
      6 * q,
      4 * q,
      sa + HP,
      887,
      i => {
        if (e[i] >= H - 1) e[i] = Math.round(H * 0.5);
      },
      0.4
    );
    const pi = [u0 + Math.cos(sa + Math.PI) * Rf * 0.36, v0 + Math.sin(sa + Math.PI) * Rf * 0.36];
    Z.blob(
      ...pi,
      2.2 * q + 0.4,
      1.7 * q + 0.4,
      r() * 3,
      888,
      i => {
        e[i] = fs;
        t[i] = STONE;
        S.r[i] = 0;
      },
      0.4
    );
    const edge = (a, h) => {
        let d = 1;
        for (; d < 30 * q; d += 0.5) {
          const i = Z.iu(u0 + Math.cos(a) * d, v0 + Math.sin(a) * d);
          if (i < 0 || e[i] >= h) break;
        }
        return d;
      },
      at = (a, d) => [u0 + Math.cos(a) * d, v0 + Math.sin(a) * d];
    {
      const d = edge(sa - 0.35, 2);
      Z.cut([at(sa - 0.35, d - H * 0.3 - 2), at(sa - 0.35, d + 0.2), at(sa - 0.15, d + 2)], 2);
      const d2 = edge(sa + 0.2, H - 1);
      Z.cut([at(sa + 0.2, d2 - 1.5), at(sa + 0.2, d2 + 0.2), at(sa + 0.3, d2 + H * 0.3 + 2)], 2);
    }
    {
      const a = A[1] + (A[2] - A[1]) * 0.5,
        d = edge(a, 2),
        L = d + H * 0.8;
      Z.road(
        [
          at(a - 0.3, Rf * 0.4),
          at(a - 0.12, d - 0.3),
          at(a + 0.1, d + H * 0.45),
          at(a + 0.05, L + 2),
          Z.rim(...at(a, L + 2), a + (r() - 0.5) * 0.6)
        ],
        1,
        't',
        {cut: 1, g: 1.4}
      );
    }
    Z.way(r, at(sa + 0.3, edge(sa + 0.2, H - 1) + H * 0.3 + 3), sa + (r() - 0.5) * 0.6, 1, 't', {wig: 0.2, cut: 1});
    ls.forEach((l, j) => {
      if (j < 2 || T > 1) {
        const s = (17 + 3 * r()) * q + j * 3;
        Z.scramble(l, s, (j & 1 ? -1 : 1) * o, H, 1);
      }
    });
    const M = [u0 + Math.cos(sa) * 1.6 * q, v0 + Math.sin(sa) * 1.6 * q];
    Z.camp(b, ...M, sa + Math.PI, 2 + (T > 1 ? 1 : 0));
    for (let j = 0; j < 4; j++) {
      const l = ls[j % n],
        p = l.pt((10 + 8 * b()) * q, (b() - 0.5) * 2);
      Z.rocks(b, ...p, 3, 1.4, 1.3);
    }
    foot();
    dress();
    thorn((u, v, i) => (e[i] >= fs ? 0.8 : Math.hypot(u - M[0], v - M[1]) < 6 ? 0 : 0.6));
    Z.smooth();
    Z.done('slots', [...M, 3.8 * q + 1], {four: n > 3}, (u, v) => Math.hypot(u - u0, v - v0) < Rf + 2);
  } else if (kind === 'box') {
    Z.high(H, 2);
    const o = r() < 0.5 ? -1 : 1,
      l = Z.line(
        [
          [u0 - o * 13 * q, v0 + (r() - 0.5) * 6 * q],
          [u0 - o * 6 * q, v0 + (r() - 0.5) * 4 * q],
          [u0 + o * 4 * q, v0 + (r() - 0.5) * 3],
          [u0 + o * 15 * q, v0 + (r() - 0.5) * 12 * q],
          [o * (U * 0.62 + 3), v0 * 0.6 + (r() - 0.5) * V * 0.5],
          [o * (U + 8), (r() - 0.5) * V * 0.9]
        ],
        7
      ),
      nw = (17 + 3 * r()) * q,
      g = r() < 0.5 ? -1 : 1;
    Z.gorge(l, {
      f: (s, h) =>
        (2 +
          7.4 * Math.sqrt(sm(-3 * q, 7 * q, s)) +
          2.4 * (vn(s * 0.09, h + 3, sd + 889) - 0.4) -
          4.6 * bump(s, nw, 5 * q) +
          8 * sm(26 * q, 46 * q, s)) *
        q *
        (s < 0.6 ? 0 : 1),
      b: (s, h) => (h === g ? 4.6 * q * bump(s, 8 * q, 6 * q) : 4 * q * bump(s, 24 * q, 5 * q)),
      hb: Math.round(H * 0.5),
      gr: 0.03
    });
    Z.blob(
      ...l.pt(3 * q, 0),
      7.4 * q,
      6.6 * q,
      0,
      890,
      i => {
        e[i] = Math.min(e[i], 0);
        S.r[i] = 0;
      },
      0.4
    );
    wash(l);
    // in at the back: a crack behind a fallen slab that climbs to the rim; a path along the shelf; a gully by the narrow place
    const rim = (s, h) => l.pt(s, h * (l.rim(s, h) + 1)),
      bk = l.pt(0, 0),
      ba = Math.atan2(l.pt(0, 0)[1] - l.pt(8, 0)[1], l.pt(0, 0)[0] - l.pt(8, 0)[0]);
    let d = 1;
    for (; d < 16 * q; d += 0.5) {
      const i = Z.iu(bk[0] + Math.cos(ba) * d, bk[1] + Math.sin(ba) * d);
      if (i < 0 || e[i] >= H - 1) break;
    }
    const bq = (m, w) => [bk[0] + Math.cos(ba) * m - Math.sin(ba) * w, bk[1] + Math.sin(ba) * m + Math.cos(ba) * w];
    Z.cut([bq(d - 2.5, 1), bq(d + 0.3, 1), bq(d + H * 0.28, -1.5), bq(d + H * 0.6 + 1, 0)], 1);
    Z.rocks(b, ...bq(d - 2, -1), 4, 1.6, 1.7);
    Z.way(r, bq(d + H * 0.6 + 2, 0), ba + (r() - 0.5) * 0.9, 1, 't', {wig: 0.2, cut: 1});
    Z.cut(
      [
        l.pt(12 * q, g * (l.f(12 * q, g) - 2)),
        l.pt(13 * q, g * (l.f(13 * q, g) + 0.6)),
        l.pt(10 * q, g * (l.f(10 * q, g) + 2.4 * q))
      ],
      2
    );
    Z.cut(
      [
        l.pt(6 * q, g * (l.f(6 * q, g) + 2.4 * q)),
        l.pt(4.4 * q, g * (l.rim(4.4 * q, g) + 0.2)),
        l.pt(3 * q, g * (l.rim(3 * q, g) + H * 0.32 + 2))
      ],
      2
    );
    const d1 = Z.down(l, nw + (4 + H * 0.4) * q, -g, -1, H);
    Z.scramble(l, nw + 9 * q, g, H, 2);
    for (const [p, h] of [
      [d1.top, -g],
      [rim(nw + 9 * q, g), g]
    ]) {
      const n = l.tan(nw);
      Z.way(r, p, Math.atan2(n[2] * h, -n[3] * h) + (r() - 0.5) * 0.6, 1, 't', {wig: 0.2, cut: 1});
    }
    {
      const P = [];
      for (let s = 7 * q; s < l.len; s += 6) P.push(l.pt(s, (r() - 0.5) * 2));
      Z.road(P, 2, 't', {cut: 1, free: 1});
    }
    // whoever hides here has a corral and a fence across the narrow place
    const M = l.pt(5.4 * q, 0),
      ax = l.tan(nw);
    Z.camp(b, ...M, Math.atan2(l.tan(6 * q)[3], l.tan(6 * q)[2]), 2 + (T > 1 ? 2 : 0));
    {
      const w = l.f(nw, 1) + l.f(nw, -1);
      for (let j = 0; j < 3; j++) {
        const p = l.pt(nw, -l.f(nw, -1) + (w * (j + 0.5)) / 3);
        if (j !== 1 && Z.free(...p, 0.7)) Z.put(b, ...p, {t: 'V', s: 1, a: Z.ang(-ax[3], ax[2])});
      }
      const c = l.pt(9.5 * q, -g * 4.4 * q),
        m = Z.mask((u, v, x, y, i) => Math.abs(u - c[0]) < 3.2 && Math.abs(v - c[1]) < 2.4 && e[i] < 3);
      Z.field(Z.R_('pen'), m, 'pasture', 'fence', [[c[0], c[1] + g * 2.6, 1.6]]);
    }
    foot();
    dress();
    thorn((u, v, i) => (e[i] >= fs ? 0.9 : Math.hypot(u - M[0], v - M[1]) < 7 ? 0 : 0.55));
    Z.smooth();
    Z.done('box', [...M, 3.8 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return z[0] < nw && Math.abs(z[1]) < 11 * q;
    });
  } else {
    Z.high(H, 2);
    const o = r() < 0.5 ? -1 : 1,
      Lx = (15.5 + 2 * r()) * q,
      Ly = (11.5 + 1.5 * r()) * q,
      nk = (3 + 0.8 * r()) * q,
      c = [u0, v0 - 1.5 * q],
      // the river comes from one side, goes right round the tongue and leaves by the other; at the neck its two bends nearly touch
      P = [
        [-U - 8, c[1] - Ly * 0.75 + (r() - 0.5) * 8 * q],
        [c[0] - Lx * 1.55, c[1] - Ly * 0.95],
        [c[0] - nk - 3.4 * q, c[1] - Ly * 0.86],
        [c[0] - Lx * 0.86, c[1] - Ly * 0.1],
        [c[0] - Lx * 0.72, c[1] + Ly * 0.72],
        [c[0] + (r() - 0.5) * 3, c[1] + Ly * 1.12],
        [c[0] + Lx * 0.74, c[1] + Ly * 0.7],
        [c[0] + Lx * 0.84, c[1] - Ly * 0.12],
        [c[0] + nk + 3.4 * q, c[1] - Ly * 0.86],
        [c[0] + Lx * 1.5, c[1] - Ly * 1.0],
        [U + 8, c[1] - Ly * 0.7 + (r() - 0.5) * 8 * q]
      ],
      l = Z.line(P, 7),
      sm_ = l.q(c[0], c[1] + Ly * 1.12)[0],
      n1 = l.q(c[0] - nk - 3.4 * q, c[1] - Ly * 0.86)[0],
      n2 = l.q(c[0] + nk + 3.4 * q, c[1] - Ly * 0.86)[0],
      inn = l.q(...c)[1] < 0 ? -1 : 1,
      wet = r() < 0.45;
    Z.gorge(l, {
      w: wet ? s => 1 + 0.5 * vn(s * 0.09, 3, sd + 891) : 0,
      f: (s, h) =>
        (2.7 + 1.9 * vn(s * 0.08, h + 3, sd + 892)) *
        Math.max(0.85, q) *
        (1 - 0.3 * Math.max(bump(s, n1, 4), bump(s, n2, 4))),
      b: (s, h) =>
        h === inn
          ? 3.6 * q * bump(s, sm_ - 9 * q, 5 * q)
          : 4.6 * q * (bump(s, sm_ + 6 * q, 5 * q) + bump(s, n1 - 9 * q, 4 * q)),
      hb: Math.round(H * 0.5),
      gr: 0.04
    });
    if (!wet) wash(l);
    // the tongue: level at the point, a wall across the neck that somebody has built and time has broken
    Z.blob(
      c[0],
      c[1] + 1.5 * q,
      6 * q,
      5 * q,
      0,
      893,
      i => {
        if (e[i] > H - 1) e[i] = H;
      },
      0.3
    );
    const ny = c[1] - Ly * 0.86;
    for (let x = -nk - 2; x <= nk + 2; x++) {
      const i = Z.iu(c[0] + x, ny + 0.5);
      if (i < 0 || e[i] < H - 1 || Math.abs(x) < 1.3 || hash(x + 40, 3, sd + 894) < 0.3) continue;
      sEdge(i % W, (i / W) | 0, ...Z.dir(0, -1), hash(x + 40, 5, sd + 894) < 0.4 ? 67 : 131);
    }

    Z.way(r, [c[0], ny - 2], -HP + (r() - 0.5) * 0.9, 2, 't', {
      wig: 0.2,
      cut: 1,
      by: [[c[0] + (r() - 0.5) * 3, ny - 6 * q]]
    });
    Z.road(
      [
        [c[0], ny - 2],
        [c[0] + (r() - 0.5) * 2, ny + 3],
        [c[0], c[1]]
      ],
      2,
      't',
      {cut: 1}
    );
    // up out of the river bed on to the tongue, and down to it from the plateau on the far side
    const s1 = sm_ - (9 + 2 * r()) * q,
      s2 = sm_ + (11 + 3 * r()) * q;
    Z.cut(
      [
        l.pt(s1 - 3, inn * (l.f(s1, inn) - 1.6)),
        l.pt(s1, inn * (l.f(s1, inn) + 0.6)),
        l.pt(s1 + 2.5 * q, inn * (l.f(s1, inn) + 2 * q))
      ],
      2
    );
    Z.cut(
      [
        l.pt(s1 + 3 * q, inn * (l.f(s1, inn) + 2 * q)),
        l.pt(s1 + 4 * q, inn * (l.rim(s1 + 4 * q, inn) + 0.3)),
        l.pt(s1 + 5 * q, inn * (l.rim(s1 + 5 * q, inn) + H * 0.3 + 1.5))
      ],
      2
    );
    Z.scramble(l, s2, inn, H, 2);
    const d1 = Z.down(l, sm_ + o * 4 * q, -inn, -o, H),
      d2 = Z.down(l, n1 - (6 + r()) * q, -1 * inn, -1, H);
    Z.scramble(l, sm_ + o * 13 * q, -inn, H, 2);
    for (const p of [d1.top]) Z.way(r, p, HP + (r() - 0.5) * 0.9, 1, 't', {wig: 0.2, cut: 1});
    {
      const p = d2.top;
      Z.way(
        r,
        p,
        Math.atan2(p[1] - l.pt(n1 - 6 * q, 0)[1], p[0] - l.pt(n1 - 6 * q, 0)[0]) + (r() - 0.5) * 0.5,
        1,
        't',
        {wig: 0.2, cut: 1}
      );
    }
    if (wet) (Z.bars(l, s1 - 4, 2.2 * q, 0.4), Z.bars(l, s2, 2.2 * q, 0.4), Z.bars(l, sm_, 2 * q, 0.4));
    const M = [c[0], c[1] + 1.8 * q];
    Z.camp(b, ...M, -HP, 3 + (T > 1 ? 1 : 0));
    Z.put(b, c[0] + 0.2, ny + 2.6, {t: 'V', s: 0.95, a: Z.ang(1, 0)});
    for (let j = 0; j < 3; j++) Z.rocks(b, c[0] + (b() * 2 - 1) * 7 * q, c[1] + (b() * 2 - 1) * 5 * q, 4, 1.6, 1.3);
    foot();
    dress();
    thorn((u, v, i) => (Math.hypot(u - M[0], v - M[1]) < 6 ? 0 : e[i] >= H - 1 ? 0.9 : 0.4));
    Z.smooth();
    Z.done('neck', [...M, 3.8 * q + 1], {wet}, (u, v) => Math.hypot((u - c[0]) / Lx, (v - c[1]) / Ly) < 1);
  }
};
// Cave
//   rooms  chambers joined by passages, more than one way between any two of them
//   hall   one great hall held up by pillars, a gallery along its wall
//   river  a river runs through from one side to the other, banks and side chambers along it
//   rift   a crack in the floor of the world, ledges above and below, bridges of rock
LAYOUTS.cave = ['rooms', 'hall', 'river', 'rift'];
SCF.cavern = (RG, sd, am) => {
  const Z = mKit(RG, sd, 'cave'),
    kind = layOf('cave'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K, b} = Z,
    q = cl(k, 0.6, 1.15),
    fs = cl(hgt(4), 3, 7),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.3,
    v0 = (r() - 0.5) * V * 0.26,
    pol = (a, R, s) => [u0 + Math.cos(a) * R, v0 + Math.sin(a) * R * (s || 0.82)],
    // a passage from p out to the edge of the map, never straight
    out = (p, a, w) => {
      const x = Z.rim(...p, a),
        L = Math.hypot(x[0] - p[0], x[1] - p[1]),
        n = Math.max(2, Math.round(L / 9)),
        P = [p],
        nx = -(x[1] - p[1]) / L,
        ny = (x[0] - p[0]) / L;
      for (let j = 1; j < n; j++) {
        const y = (r() - 0.5) * 7 * q;
        P.push([p[0] + ((x[0] - p[0]) * j) / n + nx * y, p[1] + ((x[1] - p[1]) * j) / n + ny * y]);
      }
      P.push(x);
      return Z.tunnel(P, w);
    },
    link = (p, c, w) => {
      const L = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1,
        y = (r() - 0.5) * L * 0.42;
      return Z.tunnel(
        [p, [(p[0] + c[0]) / 2 - ((c[1] - p[1]) / L) * y, (p[1] + c[1]) / 2 + ((c[0] - p[0]) / L) * y], c],
        w
      );
    },
    // teeth of stone where water drips, thickest by the walls; rubble where the roof has come down; bones where something eats
    teeth = n => {
      for (let j = 0, m = 0; j < n * 20 && m < n; j++) {
        const u = (b() * 2 - 1) * U,
          v = (b() * 2 - 1) * V,
          i = Z.iu(u, v);
        if (i < 0 || t[i] >= WATER || S.f[i] || !Z.free(u, v, 0.5) || vn(u * 0.12, v * 0.12, sd + 901) < 0.42) continue;
        const x = i % W,
          y = (i / W) | 0;
        let w = 0;
        for (const [dx, dy] of D) {
          const g = Z.at(x + dx * 2, y + dy * 2);
          if (g >= 0 && t[g] === ROCK) w = 1;
        }
        if (!w && b() < 0.72) continue;
        m++;
        Z.rocks(b, u, v, 1 + ((b() * 3) | 0), 1.1, 0.9);
      }
    },
    fall_ = (u, v, R) =>
      Z.blob(
        u,
        v,
        R,
        R * 0.75,
        b() * 3,
        902,
        (i, d) => {
          if (t[i] < WATER && !S.f[i]) S.r[i] = hash(i, 3, sd + 903) < 0.75 ? R_RUBBLE : R_ROCKS;
        },
        0.6
      ),
    // where a passage would be bare: a stump of a pillar, a cluster of teeth, a piece of the roof
    litter = n =>
      Z.fill(
        n * Math.max(0.4, k * k),
        (u, v, i) => Math.hypot(u - M_[0], v - M_[1]) > 4.5,
        (u, v) => {
          const z = b();
          if (z < 0.22) Z.pillar(u, v, 1.25);
          else if (z < 0.72) Z.rocks(b, u, v, 3 + ((b() * 2) | 0), 1.3, 1.35);
          else {
            fall_(u, v, 1.7);
            Z.rocks(b, u, v, 2, 0.8, 1.3);
          }
        },
        1
      ),
    M_ = [0, 0],
    grit = () =>
      Z.each((i, u, v, x, y) => {
        if (t[i] < WATER && !S.r[i] && !S.f[i] && vn(x * 0.19, y * 0.19, sd + 904) * dK() > 0.73) S.r[i] = R_ROCKS;
      }),
    damp = () =>
      Z.each((i, u, v, x, y) => {
        if (t[i] >= WATER || S.r[i] || S.f[i] || e[i] > 1) return;
        if (
          D.some(([dx, dy]) => {
            const j = Z.at(x + dx, y + dy);
            return j >= 0 && t[j] === WATER;
          }) &&
          vn(x * 0.2, y * 0.2, sd + 905) > 0.55
        )
          S.r[i] = R_MUD;
      }),
    nest = (u, v, n) => {
      for (let j = 0; j < n; j++) {
        const p = [u + (b() - 0.5) * 6, v + (b() - 0.5) * 5];
        if (Z.free(...p, 0.35))
          Z.put(b, ...p, b() < 0.75 ? {t: 'O', s: 0.6 + 0.4 * b(), a: b() * 6} : {t: 'K', s: 0.75});
      }
    };
  Z.solid();
  // no speck of rock or crack of floor one square wide is left standing alone
  const tidy = () => {
    for (let n = 0; n < 2; n++) {
      const c = [];
      Z.each((i, u, v, x, y) => {
        let w = 0,
          o = 0,
          l = null;
        for (const [dx, dy] of D) {
          const j = Z.at(x + dx, y + dy);
          if (j < 0) continue;
          if (t[j] === ROCK) w++;
          else {
            o++;
            if (t[j] < WATER) l = j;
          }
        }
        if (t[i] === ROCK && o >= 3 && l !== null) c.push([i, 2, e[l]]);
        else if (t[i] < WATER && w >= 3 && !S.f[i] && !ST.some(q => q.x === x && q.y === y)) c.push([i, 4, 0]);
      });
      for (const [i, a, h] of c) {
        t[i] = a;
        e[i] = h;
        if (a === 4) S.r[i] = 0;
      }
    }
  };
  if (kind === 'rooms') {
    const a0 = r() * 6.283,
      n = 5 + (T > 1 ? 1 : 0) + (r() < 0.5 ? 1 : 0),
      R = [{p: [u0, v0], R: (8 + 1.4 * r()) * q}];
    for (let j = 0; j < n; j++) {
      const a = a0 + ((j + (r() - 0.5) * 0.45) / n) * 6.283,
        d = (17.5 + 3.5 * r()) * q;
      R.push({p: pol(a, d), R: (4.6 + 2.2 * r()) * q, a});
    }
    R.forEach((c, j) => Z.room(...c.p, c.R * 1.12, c.R * 0.82, r() * 3, 0, 909 + j * 2));
    // round from one to the next, with a gap or two, and in to the middle from every second one: loops, not dead ends
    const gap = Math.floor(r() * n),
      gap2 = n > 6 ? (gap + 3) % n : -1;
    for (let j = 0; j < n; j++) if (j !== gap && j !== gap2) link(R[1 + j].p, R[1 + ((j + 1) % n)].p, 1.3 + 0.5 * r());
    const st = Math.floor(r() * 2);
    for (let j = 0; j < n; j++) if ((j + st) % 2 === 0) link(R[1 + j].p, R[0].p, j % 4 < 2 ? 1.9 : 1.3);
    const ex = [0, Math.floor(n / 3), Math.floor((2 * n) / 3)].map(j => R[1 + ((j + gap) % n)]);
    ex.slice(0, T > 1 || r() < 0.6 ? 3 : 2).forEach((c, j) => out(c.p, c.a + (r() - 0.5) * 0.5, j ? 1.5 : 2.1));
    if (ex.length && r() < 0.5) out(R[1 + ((gap + 1) % n)].p, R[1 + ((gap + 1) % n)].a + (r() - 0.5) * 0.4, 1.2);
    // the middle one: a ledge along one wall, a pool under it, a pillar
    const la = a0 + Math.PI / n + (r() < 0.5 ? 0 : Math.PI),
      c = R[0],
      lp = pol(la, c.R * 0.86);
    Z.shelf(
      (u, v) =>
        Math.hypot((u - lp[0]) / (6.4 * q), (v - lp[1]) / (4.6 * q)) *
          (1 + 0.3 * (vn(u * 0.3, v * 0.3, sd + 906) - 0.5)) <
          1 && Math.hypot(u - u0, v - v0) > c.R * 0.3,
      fs
    );
    for (const g of [-1, 1]) {
      const p = pol(la + g * 1.02, c.R * 0.74),
        p2 = pol(la + g * 0.34, c.R * 0.86);
      Z.cut([pol(la + g * 1.5, c.R * 0.62), p, p2], 2, {rough: 0.2});
    }
    const pl = R[1 + ((gap + Math.floor(n / 2)) % n)];
    Z.tarn(...pl.p, pl.R * 0.62, pl.R * 0.42, r() * 3, 907);
    Z.pillar(...pol(la + Math.PI + 1.15, c.R * 0.62), 1.5 * q + 0.3);
    const hi = R[1 + ((gap + 2) % n)];
    if (hi !== pl) {
      Z.shelf(
        (u, v) => Math.hypot(u - hi.p[0] - Math.cos(hi.a) * 2.4 * q, v - hi.p[1] - Math.sin(hi.a) * 2 * q) < 3.6 * q,
        fs
      );
      Z.cut(
        [
          [hi.p[0] - Math.cos(hi.a) * 3.4 * q, hi.p[1] - Math.sin(hi.a) * 3 * q],
          [hi.p[0] - Math.cos(hi.a) * 0.6 * q, hi.p[1] - Math.sin(hi.a) * 0.5 * q],
          [hi.p[0] + Math.cos(hi.a) * 2.2 * q, hi.p[1] + Math.sin(hi.a) * 1.8 * q]
        ],
        2,
        {rough: 0.2}
      );
    }
    const M = pol(la + Math.PI, c.R * 0.2);
    Z.hearth(b, ...M, 0.9);
    Z.gear(b, ...M, [
      ['X', 2, 1, 0.8],
      ['B', 2.7, 0.2, 0.75],
      ['X', -2.1, -1.2, 0.75],
      ['N', -1, 2, 0.7]
    ]);
    nest(...R[1 + ((gap + 1) % n)].p, 8);
    fall_(...R[1 + ((gap + n - 1) % n)].p, 2.6 * q);
    M_[0] = M[0];
    M_[1] = M[1];
    tidy();
    teeth(26 * Math.max(0.5, k * k));
    litter(16);
    grit();
    moreWater(RG, sd, {}, {R: 1.3});
    damp();
    Z.smooth();
    Z.done('rooms', [...M, 3.4 * q + 1], {}, (u, v) => Math.hypot(u - u0, v - v0) < c.R);
  } else if (kind === 'hall') {
    const an = (r() - 0.5) * 0.6,
      ca = Math.cos(an),
      sa = Math.sin(an),
      Ru = (19 + 2.5 * r()) * q,
      Rv = (12.5 + 1.6 * r()) * q,
      g = r() < 0.5 ? -1 : 1,
      to = (p, s) => [u0 + ca * p - sa * s, v0 + sa * p + ca * s],
      lo = (u, v) => [(u - u0) * ca + (v - v0) * sa, -(u - u0) * sa + (v - v0) * ca];
    Z.room(u0, v0, Ru, Rv, an, 0, 910);
    Z.room(...to(Ru * 0.62 * (r() < 0.5 ? -1 : 1), g * -Rv * 0.5), 7 * q, 6 * q, r() * 3, 0, 912);
    // ways in: the great mouth at one end, a passage at the other, a crawl from the side, one that comes out up on the gallery
    const o = r() < 0.5 ? -1 : 1;
    out(to(o * Ru * 0.7, 0), an + (o > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.5, 2.9);
    out(to(-o * Ru * 0.7, -g * 2), an + (o > 0 ? Math.PI : 0) + (r() - 0.5) * 0.6, 1.7);
    out(to((r() - 0.5) * Ru * 0.8, -g * Rv * 0.7), an - g * HP + (r() - 0.5) * 0.8, 1.4);
    const gal = (u, v) => {
      const [p, s] = lo(u, v);
      return s * g > Rv * (0.46 + 0.14 * vn(p * 0.09, 3, sd + 911)) + Math.max(0, Math.abs(p) - Ru * 0.62) * 0.9;
    };
    Z.shelf(gal, fs);
    const gx = (r() - 0.5) * Ru * 0.5,
      G1 = to(gx, g * Rv * 0.86);
    {
      const x = Z.rim(...G1, an + g * HP + (r() - 0.5) * 0.6),
        m = [(G1[0] + x[0]) / 2 + (r() - 0.5) * 5, (G1[1] + x[1]) / 2],
        l = Z.line([G1, m, x], 6),
        F = l.field();
      Z.each((i, u, v, x_, y) => {
        if (t[i] !== ROCK) return;
        const d = Math.abs(F.d[i]) + 0.5 * Z.n(x_, y, 0.33, 913),
          s = F.s[i];
        if (d < 1.35) {
          t[i] = hash(x_, y, sd + 3) > 0.72 ? DIRT : STONE;
          e[i] = Math.max(0, fs - Math.max(0, Math.round((s - 3) * 0.5)));
        }
      });
    }
    const ys = p => g * Rv * (0.46 + 0.07);
    for (const p of [-1, 1])
      Z.cut(
        [
          to(p * Ru * (0.3 + 0.06 * r()), ys(0) - g * (fs * 0.62 + 3)),
          to(p * Ru * 0.3 + p * 1.5, ys(0) + g * 0.4),
          to(p * Ru * 0.36, ys(0) + g * 3.4)
        ],
        2,
        {rough: 0.15}
      );
    // pillars where roof and floor have grown together, in two crooked rows
    for (let j = 0; j < 7; j++) {
      const p = to((-0.72 + j * 0.24) * Ru + (r() - 0.5) * 3, (j & 1 ? -1 : 0.6) * g * Rv * (0.18 + 0.16 * r()));
      if (Math.hypot(p[0] - u0, p[1] - v0) > 3.6 * q) Z.pillar(...p, (1.2 + 0.7 * r()) * q + 0.2);
    }
    Z.tarn(...to(-o * Ru * 0.5, -g * Rv * 0.42), 5 * q, 2.7 * q, an + (r() - 0.5), 914);
    if (r() < 0.6) Z.tarn(...to(o * Ru * 0.36, -g * Rv * 0.5), 3 * q, 2 * q, an, 915);
    const M = [u0, v0];
    Z.camp(b, ...M, an + (o > 0 ? 0 : Math.PI), 2 + (T > 1 ? 1 : 0), {cart: 0});
    Z.put(b, ...to(o * Ru * 0.52, (r() - 0.5) * 4), {t: 'V', s: 1, a: Z.ang(-sa, ca)});
    Z.gear(b, ...G1, [
      ['X', -2, -0.5, 0.75],
      ['B', -2.8, 0.2, 0.7]
    ]);
    nest(...to(-o * Ru * 0.72, g * Rv * 0.2), 7);
    fall_(...to(o * Ru * 0.2, -g * Rv * 0.72), 3 * q);
    fall_(...to(-o * Ru * 0.22, g * Rv * 0.3), 2.2 * q);
    M_[0] = M[0];
    M_[1] = M[1];
    tidy();
    teeth(34 * Math.max(0.5, k * k));
    litter(16);
    grit();
    moreWater(RG, sd, {}, {R: 1.3});
    damp();
    Z.smooth();
    Z.done('hall', [...M, 3.8 * q + 1], {}, (u, v) => {
      const [p, s] = lo(u, v);
      return Math.hypot(p / Ru, s / Rv) < 0.9;
    });
  } else if (kind === 'river') {
    const l = Z.line(r() < 0.35 ? Z.down_(r, u0, v0, U * 0.4) : Z.course(r, u0, v0, V * 0.46), 7),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      g = r() < 0.5 ? -1 : 1,
      s1 = s0 - o * (15 + 3 * r()) * q,
      s2 = s0 + o * (16 + 3 * r()) * q,
      w = s => (1.8 + 0.8 * vn(s * 0.09, 3, sd + 920) + 1.6 * Math.exp(-(((s - s2) / 6) ** 2))) * Math.max(0.85, q),
      bk = (s, h) =>
        (1.6 +
          3.6 * Math.max(0, vn(s * 0.08, h * 3 + 6, sd + 921) - 0.3) * 1.5 +
          5.6 * Math.exp(-(((s - s0) / (9 * q)) ** 2)) * (h === g ? 1 : 0.65)) *
        q;
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.6 * Z.n(x, y, 0.3, 922),
        h = d < 0 ? -1 : 1,
        a = Math.abs(d);
      if (a < w(s)) {
        t[i] = WATER;
        e[i] = -1 - (a < w(s) * 0.45 ? 1 : 0);
        S.r[i] = 0;
        K.push(i);
      } else if (a < w(s) + bk(s, h)) {
        t[i] = hash(x, y, sd + 3) > 0.72 ? DIRT : STONE;
        e[i] = 0;
        S.r[i] = 0;
      }
    });
    l.w = w;
    l.F = F;
    // chambers off the banks, joined behind, with ways out of their own; a shelf above the water on one side
    const ch = [
      [s0 + o * 2 * q, g, 14, 6.4],
      [s1, -g, 11.5, 5.2],
      [s2, g, 13, 5.2],
      [s0 - o * 3 * q, -g, 13, 5.4]
    ].map(([s, h, d, R]) => ({p: l.pt(s, h * d * q), R: R * q, h, s}));
    ch.forEach((c, j) => {
      Z.room(...c.p, c.R * 1.1, c.R * 0.85, r() * 3, 0, 923 + j * 2);
      link(c.p, l.pt(c.s, c.h * (w(c.s) + 1)), 1.7);
    });
    link(ch[0].p, ch[2].p, 1.4);
    link(ch[1].p, ch[3].p, 1.4);
    const na = (s, h) => {
      const n = l.tan(s);
      return Math.atan2(n[2] * h, -n[3] * h);
    };
    out(ch[0].p, na(s0, g) + (r() - 0.5) * 0.7, 1.9);
    out(ch[3].p, na(s0, -g) + (r() - 0.5) * 0.8, 1.5);
    if (T > 1 || r() < 0.6) out(ch[2].p, na(s2, g) + (r() - 0.5) * 0.8, 1.3);
    const sh = (u, v) => {
      const z = l.q(u, v);
      return (
        z[1] * g > w(z[0]) + 2.6 * q &&
        z[1] * g < w(z[0]) + 7.4 * q &&
        Math.abs(z[0] - s0 + o * 5 * q) < 5 * q + Z.n(u, v, 0.3, 930)
      );
    };
    Z.shelf(sh, fs);
    for (const p of [-1, 1])
      Z.cut(
        [
          l.pt(s0 - o * 5 * q + p * (5 * q + fs * 0.62 + 2.4), g * (w(s0) + 4 * q)),
          l.pt(s0 - o * 5 * q + p * 4.8 * q, g * (w(s0) + 4.6 * q)),
          l.pt(s0 - o * 5 * q + p * 2 * q, g * (w(s0) + 5 * q))
        ],
        2,
        {rough: 0.2}
      );
    // across the water: a bridge of rock, a gravel bar, flat stones
    {
      const B = Z.span(l, s0 + o * 3 * q, 2, 2, {bare: 1});
      if (B)
        for (const i of B.cs) {
          S.f[i] = 0;
          t[i] = STONE;
        }
    }
    Z.bars(l, s1, 2.4 * q, 0.4);
    Z.stones(l, s2 - o * 4 * q);
    const M = l.pt(s0, g * (w(s0) + 1.9 * q));
    Z.hearth(b, ...M, 0.9);
    Z.put(b, ...l.pt(s0 + o * 6 * q, g * (w(s0) - 0.7)), {t: 'A', s: 0.95, a: Z.ang(...l.tan(s0).slice(2))});
    Z.gear(b, ...M, [
      ['X', 2.2, 0.6, 0.8],
      ['B', -2, 0.5, 0.75],
      ['X', 1.8, -1.4, 0.7],
      ['N', -1.6, -1.5, 0.7]
    ]);
    nest(...ch[1].p, 7);
    fall_(...ch[3].p, 2.4 * q);
    M_[0] = M[0];
    M_[1] = M[1];
    tidy();
    teeth(24 * Math.max(0.5, k * k));
    litter(24);
    grit();
    moreWater(RG, sd, {}, {R: 1.3});
    damp();
    Z.smooth();
    Z.done('river', [...M, 3.4 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 10 * q && Math.abs(z[1]) < 9 * q;
    });
  } else {
    const l = Z.line(r() < 0.35 ? Z.down_(r, u0, v0, U * 0.36) : Z.course(r, u0, v0, V * 0.4), 7),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      o = r() < 0.5 ? -1 : 1,
      g = r() < 0.5 ? -1 : 1,
      w = s => (1.7 + 1.1 * vn(s * 0.09, 3, sd + 940)) * Math.max(0.85, q) * sm(-2, 5, s + 2) * 1,
      sb = s0 + o * (14 + 3 * r()) * q,
      sc = s0 - o * (15 + 3 * r()) * q,
      // on one side a wide floor with a shelf above it, on the other a narrow ledge a step down
      up = s => (6.4 + 3 * vn(s * 0.07, 5, sd + 941) + 3.4 * Math.exp(-(((s - s0) / (10 * q)) ** 2))) * q,
      dn = s => (3.4 + 2.6 * vn(s * 0.08, 8, sd + 942) + 2.2 * Math.exp(-(((s - sb) / (6 * q)) ** 2))) * q,
      lo = -(fs > 4 ? 4 : 3);
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] * g + 0.7 * Z.n(x, y, 0.28, 943);
      if (Math.abs(d) < w(s)) {
        t[i] = CHASM;
        e[i] = -8;
        S.r[i] = 0;
        K.push(i);
      } else if (d > 0 && d < w(s) + up(s)) {
        t[i] = hash(x, y, sd + 3) > 0.72 ? DIRT : STONE;
        e[i] = 0;
      } else if (d < 0 && -d < w(s) + dn(s)) {
        t[i] = hash(x, y, sd + 3) > 0.72 ? DIRT : STONE;
        e[i] = lo;
      }
    });
    l.w = w;
    l.F = F;
    l.rim = (s, h) => w(s);
    const at = (s, d) => l.pt(s, d * g);
    Z.shelf((u, v) => {
      const z = l.q(u, v),
        d = z[1] * g;
      return d > w(z[0]) + up(z[0]) * 0.6 && Math.abs(z[0] - s0) < (11 + 2 * vn(u * 0.2, v * 0.2, sd + 944)) * q;
    }, fs);
    for (const p of [-1, 1])
      Z.cut(
        [
          at(s0 + p * (8 * q + fs * 0.7 + 3), w(s0) + up(s0 + p * 9 * q) * 0.42),
          at(s0 + p * 8 * q, w(s0) + up(s0 + p * 8 * q) * 0.58),
          at(s0 + p * 6 * q, w(s0) + up(s0 + p * 6 * q) * 0.74)
        ],
        2,
        {rough: 0.2}
      );
    // chambers behind, passages out of them; the low ledge has its own
    const c1 = at(s0 + o * 5 * q, w(s0) + up(s0) + 6 * q),
      c2 = at(sc, -(w(sc) + dn(sc) + 5.4 * q));
    Z.room(...c1, 6.2 * q, 4.8 * q, r() * 3, 0, 945);
    link(c1, at(s0 + o * 12 * q, w(s0) + 3 * q), 1.6);
    Z.room(...c2, 5.6 * q, 4.4 * q, r() * 3, lo, 947);
    link(c2, at(sc, -(w(sc) + 2)), 1.5);
    Z.each((i, u, v) => {});
    const na = h => {
      const n = l.tan(s0);
      return Math.atan2(n[2] * h * g, -n[3] * h * g);
    };
    out(c1, na(1) + (r() - 0.5) * 0.8, 2);
    out(c2, na(-1) + (r() - 0.5) * 0.7, 1.5);
    out(at(s0 - o * 13 * q, w(s0) + up(s0 - o * 13 * q) * 0.5), na(1) + (r() - 0.5) * 0.9, 1.5);
    // over the rift: a natural bridge in the middle, a second further on where it narrows, planks somebody laid
    const br = (s, wd) => {
      const n = l.tan(s);
      Z.each((i, u, v, x, y) => {
        const a = (u - n[0]) * n[2] + (v - n[1]) * n[3],
          d = (-(u - n[0]) * n[3] + (v - n[1]) * n[2]) * g;
        if (
          Math.abs(d) > w(s) + (d < 0 ? -lo * 0.9 + 1.6 : 1.2) ||
          Math.abs(a + 0.5 * Z.n(x, y, 0.4, 948)) > wd / 2 + 0.12 * Math.abs(d)
        )
          return;
        if (t[i] === ROCK) return;
        t[i] = STONE;
        S.r[i] = 0;
        e[i] = d > 0 ? 0 : Math.round(lo * cl((-d - w(s) * 0.3) / (w(s) * 0.7 - lo * 0.8), 0, 1));
        K.push(i);
      });
    };
    br(s0 - o * 1.5 * q, 2.6);
    br(sb, 1.8);
    const B = Z.span(l, sc, 1, 1, {bare: 1, h: 0});
    if (B)
      for (const p of [B.a, B.b]) {
        const i = Z.iu(...p);
        if (i >= 0 && e[i] >= 0 && l.q(...p)[1] * g < 0)
          Z.cut([p, [p[0] * 2 - l.pt(sc, 0)[0], p[1] * 2 - l.pt(sc, 0)[1]]], 1);
      }
    const M = at(s0 - o * 0.5, w(s0) + 3 * q);
    Z.camp(b, M[0], M[1], na(-1), 1 + (T > 1 ? 1 : 0), {cart: 0});
    Z.put(b, ...at(s0 - o * 1.5 * q, w(s0) + 1.8), {t: 'V', s: 0.95, a: Z.ang(...l.tan(s0).slice(2))});
    nest(...c2, 8);
    fall_(...at(s0 + o * 9 * q, -(w(s0) + dn(s0 + o * 9 * q) * 0.6)), 2.4 * q);
    fall_(...c1, 2 * q);
    M_[0] = M[0];
    M_[1] = M[1];
    tidy();
    teeth(24 * Math.max(0.5, k * k));
    litter(26);
    grit();
    moreWater(RG, sd, {}, {R: 1.3});
    Z.smooth();
    Z.done('rift', [...M, 3.6 * q + 1], {}, (u, v) => {
      const z = l.q(u, v);
      return Math.abs(z[0] - s0) < 9 * q && Math.abs(z[1]) < 10 * q;
    });
  }
};
