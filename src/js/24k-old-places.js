// ===== Old places: hilltop ruin, graveyard, stone circle, quarry, boneyard =====
// Hilltop ruin
//   round  a hill in uneven steps, a cart track winding up it, a worn stair up the other side, a tower on top
//   ridge  a long ridge that climbs to a ruin at its high end; the easy way is along the crest
//   crag   a long gentle slope on one side, a sheer face on the other, the ruin at the very edge
//   twin   two hills with a road through the gap between them; the ruin on one, an old ring bank on the lower one
LAYOUTS.hill = ['round', 'ridge', 'crag', 'twin'];
SCF.hill = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'hill'),
    kind = layOf('hill'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.55, 1.15),
    fs = hgt(4),
    b = Z.R_('stones'),
    w_ = Z.R_('green'),
    N = W * H,
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.2,
    g = r() < 0.5 ? -1 : 1,
    s1 = r() < 0.5 ? -1 : 1,
    // the tower: broken walls on a paved floor, a door toward (du,dv), a stretch of curtain wall round what it guarded
    tower = (u, v, w, h, du, dv, H_) => {
      const a = Math.round(u - w / 2),
        c = Math.round(v - h / 2);
      return Z.ruin(b, a, c, w, h, {
        h: H_,
        brk: 0.34,
        fell: b() < 0.5 ? [-du, -dv] : null,
        doors: [
          [du, dv, (du ? h : w) >> 1],
          [-du, -dv, 1, 1]
        ]
      });
    },
    curtain = (m, brk, gaps) => {
      const dn = Z.ring(m, 3, {
        skip: (u, v) =>
          gaps.some(([a, c, z]) => Math.hypot(u - a, v - c) < z) || vn(u * 0.24, v * 0.24, sd + 661) > 1 - brk,
        low: (u, v) => vn(u * 0.24, v * 0.24, sd + 661) > 0.9 - brk
      });
      for (const [x, y, dx, dy] of dn)
        for (const p of [0, 1]) {
          const j = (y + dy * p) * W + x + dx * p;
          if (j >= 0 && j < N && t[j] < 3 && !S.f[j] && !(S.c[j] & 48) && b() < 0.4) S.r[j] = 8;
        }
    },
    rough = (u, v, x, y, h, at) => {
      e[at] = cl(h + Math.round(fbm(x / 15, y / 15, sd + 3) * 2), -8, 24);
      t[at] = 0;
      S.r[at] = 0;
    },
    scrub = (u, v, R, n) => {
      for (let j = 0; j < n; j++) {
        const a = w_() * 6.283,
          d = R * (0.55 + 0.6 * w_()),
          x = u + Math.cos(a) * d,
          y = v + Math.sin(a) * d;
        if (Z.free(x, y, 0.7)) Z.put(w_, x, y, {t: w_() < 0.35 ? 't' : w_() < 0.75 ? 'b' : 'r', s: 0.75 + 0.5 * w_()});
      }
    };
  if (kind === 'round') {
    const n = cl(Math.floor(19 / fs), 1, 3),
      R = n > 2 ? [16.5, 11.4, 6.9] : n > 1 ? [15.5, 8] : [11],
      T = R.map((o, j) => ({
        r: o * q * (0.94 + 0.14 * r()),
        u: u0 + (r() - 0.5) * 2.6 * q,
        v: v0 + (r() - 0.5) * 2 * q,
        sq: 0.78 + 0.14 * r()
      })),
      an = r() * 3.1,
      ca = Math.cos(an),
      sa = Math.sin(an),
      dd = (o, u, v) => {
        const x = u - o.u,
          y = v - o.v;
        return Math.hypot(x * ca + y * sa, (-x * sa + y * ca) / o.sq) / o.r;
      },
      lv = (u, v, x, y) => {
        let L = 0;
        T.forEach((o, j) => {
          if (dd(o, u, v) * (1 + 0.24 * (vn(x * 0.13, y * 0.13, sd + 662 + j) - 0.5)) < 1) L = j + 1;
        });
        return L;
      };
    Z.each((i, u, v, x, y) => {
      const L = lv(u, v, x, y);
      rough(u, v, x, y, L * fs, i);
      if (L === n) e[i] = n * fs + 1;
    });
    // the track goes once round as it climbs; the stair goes straight up, worn and broken; a sheep path up a third side
    const a0 = Math.atan2(g * 0.4, s1),
      P = (a, f) => {
        const o = T[0],
          c = Math.cos(a),
          s = Math.sin(a);
        return [o.u + c * o.r * f, o.v + s * o.r * f * o.sq];
      },
      w = g * s1,
      pts = [];
    const turn = n > 2 ? 3.6 : n > 1 ? 2.6 : 1.2,
      m = 16;
    for (let j = 0; j <= m; j++) {
      const f = j / m;
      pts.push(P(a0 + w * turn * f, 1.16 - (1.16 - 0.2) * Math.pow(f, 1.15)));
    }
    const rim = [Math.cos(a0) * (U + 5) * 1.05, Math.sin(a0) * (V + 5) * 1.1];
    Z.road(
      [rim, [(rim[0] + pts[0][0]) / 2 + (r() - 0.5) * 6, (rim[1] + pts[0][1]) / 2 + (r() - 0.5) * 4], ...pts],
      2,
      't',
      {g: 1.1, cut: 1}
    );
    const a1 = a0 + w * (turn + (6.283 - turn) * 0.45),
      ax = Math.abs(Math.cos(a1)) > Math.abs(Math.sin(a1)),
      sd_ = ax ? Math.sign(Math.cos(a1)) : Math.sign(Math.sin(a1)),
      st = ax
        ? [T[0].u + sd_ * (T[0].r * 1.25), v0 + Math.sin(a1) * 3]
        : [u0 + Math.cos(a1) * 3, T[0].v + sd_ * (T[0].r * 1.15)];
    Z.steps(st[0], st[1], ax ? -sd_ : 0, ax ? 0 : -sd_, 2, n);
    Z.road(
      [
        Z.foot,
        [st[0] + (ax ? sd_ * 5 : (r() - 0.5) * 6), st[1] + (ax ? (r() - 0.5) * 6 : sd_ * 5)],
        ax ? [sd_ * (U + 4), st[1] + (r() - 0.5) * 12] : [st[0] + (r() - 0.5) * 16, sd_ * (V + 4)]
      ],
      1,
      't',
      {bank: 0}
    );
    {
      const a2 = a1 + (r() < 0.5 ? 1 : -1) * 1.15;
      Z.cut([P(a2, 1.22), P(a2 + 0.1, 0.9), P(a2 - 0.12, 0.62), P(a2, 0.32)], 2, {rough: 0.55, g: 2});
    }
    const tw = tower(
      T[n - 1].u,
      T[n - 1].v,
      5 + (q > 0.9 ? 1 : 0),
      5,
      Math.cos(a0 + w * turn) > 0 ? 1 : -1,
      0,
      n * fs + 1
    );
    if (q > 0.75) {
      const m2 = Z.mask(
        (u, v, x, y, i) => Math.hypot(u - T[n - 1].u, (v - T[n - 1].v) * 1.1) < 5.4 * q && e[i] === n * fs + 1
      );
      curtain(m2, 0.5, [[...pts[m], 3]]);
    }
    Z.smooth();
    scrub(u0, v0, T[0].r, 16 + am * 2);
    for (const a of [a1 + 0.8, a0 - 0.9 * w, a0 + w * turn * 0.5]) Z.rocks(b, ...P(a, 0.98), 4, 2.2, 1.2);
    Z.wood(w_, (u, v) => {
      const d = dd(T[0], u, v);
      return d > 1.02 && d < 1.7 ? 0.6 * sm(0.45, 0.62, vn(u * 0.1, v * 0.1, sd + 665)) : 0;
    });
    Z.done('round', [T[n - 1].u, T[n - 1].v, 4.6 * q], {}, (u, v) => dd(T[0], u, v) < 1);
  } else if (kind === 'ridge') {
    const n = cl(Math.floor(18 / fs), 1, 3),
      hu = u0 + g * U * (0.16 + 0.12 * r()),
      l = Z.line(
        [
          [u0 - g * U * (0.62 + 0.14 * r()), v0 + s1 * (3 + 8 * r()) * q],
          [u0 - g * U * 0.22, v0 - s1 * (3 * r()) * q],
          [u0 + g * U * 0.06, v0 - s1 * (4 * r()) * q],
          [hu, v0],
          [hu + g * 11 * q, v0 + s1 * (1 + 3 * r()) * q]
        ],
        7
      ),
      F = l.field(),
      L = l.len,
      sr = l.q(hu, v0)[0],
      top = [0, 0.34, 0.66].slice(0, n),
      wd = [9.4, 7.2, 5.2].map(o => o * q),
      lv = (s, d, x, y) => {
        let o = 0,
          pw = 99;
        for (let j = 0; j < n; j++) {
          const a = top[j] * L * 0.95 + (j ? 3 * Z.n(x, y, 0.12, 666 + j) : 0),
            ed = j ? sm(a - 2, a + 5, s) : sm(-9, 4, s),
            w = Math.min(
              pw - 2.3,
              wd[j] * (0.72 + 0.5 * vn(s * 0.08, j + 2, sd + 667)) +
                (j === n - 1 && s > sr - 6 ? 1.8 * q : j === 0 && s > sr - 9 ? 2.4 * q : 0)
            );
          pw = w;
          if (s >= a - 2 && d < w * (0.35 + 0.65 * ed) && (j === 0 || s < L - 1.9 * j + 0.01)) o = j + 1;
        }
        return o;
      };
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = Math.abs(F.d[i]) + 0.8 * Z.n(x, y, 0.22, 668);
      rough(u, v, x, y, lv(s, d, x, y) * fs, i);
    });
    // along the crest from the low end; a stair cut in the rock at the high end; a gully in the flank halfway; a slant path on the other flank
    const P = (s, d) => l.pt(s, d),
      z0 = l.tan(0),
      rim = [-g * (U + 5), z0[1] + (r() - 0.5) * V * 0.8];
    Z.road(
      [
        rim,
        [z0[0] - g * 8, z0[1] + (rim[1] - z0[1]) * 0.35],
        P(2, 0),
        P(L * 0.25, 0.8),
        P(L * 0.5, -0.8),
        P(L * 0.72, 0.5),
        P(sr - 3.6 * q, 0)
      ],
      2,
      't',
      {g: 1, cut: 1}
    );
    {
      const p = P(sr + 1, s1 * 0),
        y = p[1] + s1 * (wd[0] + 4);
      Z.steps(p[0] + g * 1, y, 0, -s1, 1, n);
      Z.road([Z.foot, [p[0] + g * 3, y + s1 * 4], [p[0] + g * (4 + 10 * r()), s1 * (V + 4)]], 1, 't', {bank: 0});
    }
    Z.cut(
      [P(L * 0.46 - 3, -s1 * g * (wd[0] + 5)), P(L * 0.46, -s1 * g * (wd[0] - 1)), P(L * 0.46 + 2.5, -s1 * g * 1.2)],
      2,
      {rough: 0.5, g: 1.9}
    );
    Z.cut(
      [
        P(L * 0.8 - 9 * q, s1 * g * (wd[0] + 4)),
        P(L * 0.8 - 3 * q, s1 * g * (wd[0] - 1.5)),
        P(L * 0.8 + 3 * q, s1 * g * 1.5)
      ],
      2,
      {rough: 0.4, g: 1.7}
    );
    const c = P(sr, 0),
      hh = e[Z.iu(...c)] || n * fs;
    tower(c[0] + g * 1, c[1], R_(7, q), R_(6, q), -g, 0, hh);
    {
      const m2 = Z.mask((u, v, x, y, i) => Math.abs(e[i] - hh) < 2 && Math.hypot(u - c[0], v - c[1]) < 9 * q);
      if (q > 0.75)
        curtain(m2, 0.5, [
          [...P(sr - 8 * q, 0), 2.6],
          [c[0] + g * 2, c[1] + s1 * 5, 2.2]
        ]);
    }
    Z.smooth();
    for (const f of [0.15, 0.38, 0.6]) Z.rocks(b, ...P(L * f, (b() - 0.5) * 4), 4, 2.4, 1.25);
    for (let j = 0; j < 4; j++) {
      const s = L * (0.1 + 0.6 * b()),
        p = P(s, (b() - 0.5) * wd[0]),
        a = b() * 3;
      if (Z.free(...p, 1.2))
        Z.put(b, p[0] - Math.cos(a), p[1] - Math.sin(a), {t: 'l', du: 2 * Math.cos(a), dv: 2 * Math.sin(a), s: 0.85});
    }
    Z.wood(w_, (u, v) => {
      const p = l.q(u, v),
        d = Math.abs(p[1]);
      return d > wd[0] + 1 && d < wd[0] + 11 && p[1] * s1 * g < 0
        ? 0.75 * sm(0.35, 0.55, vn(u * 0.1, v * 0.1, sd + 669))
        : 0;
    });
    scrub(u0, v0, 14 * q, 8 + am);
    Z.done('ridge', [c[0], c[1], 4.6 * q], {}, (u, v) => Math.abs(l.q(u, v)[1]) < wd[0]);
  } else if (kind === 'crag') {
    const Hh = cl(Math.round(fs * 2.4), 6, 15),
      l = Z.across(r, u0, v0 - 3 * q, V * 0.18, {form: r() < 0.5 ? 'bow' : 'ess'}),
      F = l.field(),
      s0 = l.q(u0, v0 - 3 * q)[0],
      hw = (17 + 4 * r()) * q,
      dep = (18 + 3 * r()) * q,
      sl = (d, s) => {
        const x = 1 - sm(hw * 0.55, hw * 1.25, Math.abs(s)),
          y = cl(1 - d / dep, 0, 1);
        return Hh * x * Math.pow(y, 1.1);
      };
    // the slope climbs from the fields to the lip in a long grade, with bands of rock across it; beyond the lip there is nothing
    Z.each((i, u, v, x, y) => {
      const d = F.d[i] + 0.9 * Z.n(x, y, 0.2, 671),
        s = F.s[i] - s0;
      let h = 0;
      if (d > 0) {
        h = sl(d, s);
        const bd = vn(s * 0.07, 3, sd + 672);
        if (d < dep * 0.62 && d > dep * 0.3 && bd > 0.56) h = Math.max(h, Math.min(Hh - 1, sl(dep * 0.3, s)));
      }
      rough(u, v, x, y, Math.round(h), i);
      if (d > 0 && d < 2 && h > 5 && hash(x, y, sd + 673) < 0.3) t[i] = 2;
    });
    const P = (s, d) => l.pt(s0 + s, d),
      c = P(0, 3.4 * q + 1),
      hh = Hh + 1;
    // up the slope by the old road; a goat's ledge that climbs across the face; a chimney in the rock right under the walls
    Z.road(
      [
        [u0 + g * U * (0.3 + 0.5 * r()), V + 4],
        P(g * 9 * q, dep + 4),
        P(g * (10 + 4 * r()) * q, dep * 0.62),
        P(g * 2 * q, dep * 0.42),
        P(g * 0.5, 7 * q)
      ],
      2,
      't',
      {g: 0.9}
    );
    Z.road(
      [P(-g * (hw + 3), -6 * q), P(-g * (hw * 0.9), -3.2), P(-g * hw * 0.55, -1.1), P(-g * hw * 0.3, 1.4)],
      1,
      't',
      {g: 1.7}
    );
    Z.cut([P(g * hw * 0.42 + 2, -Math.max(3.5, Hh * 0.32) - 1), P(g * hw * 0.42, -0.6), P(g * hw * 0.42 - 1, 2)], 2, {
      g: 2.6,
      rough: 0.6
    });
    Z.level(c[0], c[1], 4 * q + 1, hh, 2);
    tower(c[0], c[1], R_(7, q), R_(6, q), g, 0, hh);
    const m2 = Z.mask((u, v, x, y, i) => {
      const p = l.q(u, v);
      return p[1] > 0.8 && Math.hypot((p[0] - s0) / 11, (p[1] - 3) / 9) < q;
    });
    if (q > 0.7)
      curtain(m2, 0.4, [
        [...P(g * 2, 11 * q), 2.4],
        [...P(-g * 10.5 * q, 3), 2],
        [...P(g * 10 * q, 3), 2]
      ]);
    Z.smooth();
    for (let j = 0; j < 7; j++) {
      const s = (b() * 2 - 1) * hw * 0.8,
        p = P(s, -1.6 - 3 * b());
      Z.rocks(b, ...p, 3, 1.8, 1.3);
    }
    for (let j = 0; j < 5; j++) Z.rocks(b, ...P((b() * 2 - 1) * hw * 0.7, dep * (0.35 + 0.5 * b())), 3, 2, 1.2);
    // a tumbled field wall across the slope, thorn on the banks
    for (const [d, a0, a1] of [
      [dep * 0.68, -hw * 0.8, hw * 0.1],
      [dep * 0.86, hw * 0.1, hw * 0.95]
    ])
      for (let s = a0; s < a1; s += 0.9) {
        const p = P(s, d + 1.6 * Math.sin(s * 0.2)),
          i = Z.iu(...p);
        if (i < 0 || S.c[i] & 48 || b() < 0.24) continue;
        b() < 0.45
          ? (S.r[i] = 8)
          : Z.free(...p, 0.35) && Z.put(b, ...p, {t: b() < 0.7 ? 'r' : 'b', s: 0.75 + 0.3 * b()});
      }
    Z.wood(w_, (u, v) => {
      const p = l.q(u, v),
        d = p[1];
      return d < -5 ? 0.8 * sm(0.36, 0.54, vn(u * 0.09, v * 0.09, sd + 674)) : 0;
    });
    scrub(...P(0, dep * 0.6), hw * 0.7, 9 + am);
    Z.done('crag', [c[0], c[1], 4.6 * q], {}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[0] - s0) < hw && p[1] > -3 && p[1] < dep * 0.8;
    });
  } else {
    const n = cl(Math.floor(17 / fs), 1, 2),
      A = [u0 - g * (10.5 + 2 * r()) * q, v0 + (r() - 0.5) * 7 * q],
      B = [u0 + g * (11 + 2.5 * r()) * q, v0 + (r() - 0.5) * 9 * q],
      hl = (c, rs, sq, an, qz) => {
        const ca = Math.cos(an),
          sa = Math.sin(an);
        return (u, v, x, y) => {
          const p = u - c[0],
            o = v - c[1],
            d =
              (Math.hypot(p * ca + o * sa, (-p * sa + o * ca) / sq) *
                (1 + 0.26 * (vn(x * 0.14, y * 0.14, sd + qz) - 0.5))) /
              q;
          let L = 0;
          rs.forEach((z, j) => {
            if (d < z) L = j + 1;
          });
          return L;
        };
      },
      la = hl(A, n > 1 ? [10.6 + r(), 6.6] : [8], 0.86, r() * 3, 681),
      lb = hl(B, [8.8 + 1.5 * r()], 0.8, r() * 3, 682),
      hB = n > 1 ? Math.round(fs * 1.25) : fs - 1 < 3 ? 3 : Math.round(fs * 0.75);
    Z.each((i, u, v, x, y) => {
      const a = la(u, v, x, y),
        c = lb(u, v, x, y);
      rough(u, v, x, y, a ? a * fs : c ? hB : 0, i);
    });
    // the road goes through the gap; a path from it up each hill, and a back way up each
    const x0 = (A[0] + B[0]) / 2 + g * 0.5,
      j = () => (r() - 0.5) * 8,
      rd = [
        [x0 + j() * 2.4, -V - 5],
        [x0 + j(), -V * 0.5],
        [x0, (A[1] + B[1]) / 2],
        [x0 - j(), V * 0.5],
        [x0 + j() * 2.4, V + 5]
      ];
    Z.road(rd, 2, 'd', {g: 0.8});
    Z.road(
      [
        [x0, A[1] + s1 * 6 * q],
        [A[0] + g * 6.4 * q, A[1] + s1 * 9.4 * q],
        [A[0] + g * 1 * q, A[1] + s1 * 8 * q],
        [A[0] - g * 3 * q, A[1] + s1 * 5 * q],
        [A[0] - g * 1 * q, A[1] + s1 * 1.4 * q]
      ],
      1,
      't',
      {g: 1.5, cut: 1}
    );
    Z.cut(
      [
        [A[0] - g * 13 * q, A[1] - s1 * 5 * q],
        [A[0] - g * 8.5 * q, A[1] - s1 * 3.6 * q],
        [A[0] - g * 4.6 * q, A[1] - s1 * 2 * q],
        [A[0] - g * 2 * q, A[1] - s1 * 1]
      ],
      2,
      {rough: 0.45, g: 1.8}
    );
    Z.steps(A[0] + g * (12 * q), A[1] - s1 * 1.5, -g, 0, 2, n);
    Z.road(
      [
        [x0, B[1] - s1 * 5 * q],
        [B[0] - g * 5 * q, B[1] - s1 * 9 * q],
        [B[0] + g * 1 * q, B[1] - s1 * 6.6 * q],
        [B[0] + g * 0.5, B[1] - s1 * 1.6]
      ],
      1,
      't',
      {g: 1.4, cut: 1}
    );
    Z.cut(
      [
        [B[0] + g * 12 * q, B[1] + s1 * 4 * q],
        [B[0] + g * 7.6 * q, B[1] + s1 * 2.6 * q],
        [B[0] + g * 3 * q, B[1] + s1]
      ],
      2,
      {rough: 0.45, g: 1.7}
    );
    const hh = e[Z.iu(...A)] || n * fs;
    tower(A[0], A[1], R_(6, q), R_(6, q), g, 0, hh);
    if (q > 0.75)
      curtain(
        Z.mask((u, v, x, y, i) => Math.abs(e[i] - hh) < 2 && Math.hypot(u - A[0], v - A[1]) < 6 * q),
        0.52,
        [
          [A[0] - g, A[1] + s1 * 5 * q, 2.4],
          [A[0] + g * 5.6 * q, A[1] - s1 * 1, 2.2]
        ]
      );
    // the ring bank on the lower hill: a breastwork of turf with a gap each side, a cold beacon in the middle
    Z.each((i, u, v, x, y) => {
      const d = Math.hypot(u - B[0], (v - B[1]) * 1.12) / q,
        a = Math.atan2(v - B[1], u - B[0]);
      if (
        d > 4.1 &&
        d < 5.5 &&
        !(S.c[i] & 48) &&
        lb(u, v, x, y) &&
        Math.abs(Math.sin(a * 1 + 0.6)) > 0.3 &&
        vn(x * 0.3, y * 0.3, sd + 684) < 0.72
      )
        e[i] += 2;
    });
    Z.put(b, B[0], B[1], {t: 'F', s: 1});
    Z.gear(
      b,
      ...B,
      [['X', 1.6, 0.6], ['l', 0, 0].slice(0, 0)].filter(o => o.length)
    );
    Z.put(b, B[0] - 1.4, B[1] + 1.4, {t: 'l', du: 2, dv: 0.4, s: 0.8});
    Z.smooth();
    Z.rocks(b, ...[A[0] + g * 8 * q, A[1] + 2], 5, 2.6, 1.3);
    Z.rocks(b, ...[B[0] - g * 8 * q, B[1] - 2], 4, 2.4, 1.2);
    for (const s of [-1, 1]) Z.gear(b, x0 + s * 2.6, rd[2][1] + s * 3, [[s > 0 ? 'C' : 'r', 0, 0, s > 0 ? 0.9 : 1.2]]);
    Z.wood(w_, (u, v) => {
      const d = Math.min(Math.hypot(u - A[0], v - A[1]), Math.hypot(u - B[0], v - B[1])) / q;
      return d > 11.5 && d < 19 ? 0.7 * sm(0.42, 0.6, vn(u * 0.1, v * 0.1, sd + 685)) : 0;
    });
    scrub(...B, 7 * q, 7 + am);
    scrub(...A, 9 * q, 6 + am);
    Z.done(
      'twin',
      [A[0], A[1], 4.4 * q],
      {},
      (u, v) => Math.min(Math.hypot(u - A[0], v - A[1]), Math.hypot(u - B[0], v - B[1])) < 10 * q
    );
  }
};
function R_(n, q) {
  return Math.max(4, Math.round(n * q));
}
// Graveyard
//   yard      an old round yard, raised by centuries of burials, and the newer square one added below it, inside one wall
//   terraces  three walled terraces up a hillside, a stair in each, the crypt at the head
//   chapel    rows curving round a roofless chapel; the stump of its tower can still be climbed
//   avenue    a sunk lane between mausoleums built into its banks, so their roofs can be reached from behind
LAYOUTS.grave = ['yard', 'terraces', 'chapel', 'avenue'];
SCF.grave = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'grave'),
    kind = layOf('grave'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.6, 1.1),
    N = W * H,
    u0 = Math.round((r() - 0.5) * U * 0.3),
    v0 = Math.round((r() - 0.5) * V * 0.18),
    g = r() < 0.5 ? -1 : 1,
    s1 = r() < 0.5 ? -1 : 1,
    b = Z.R_('stones'),
    w_ = Z.R_('green'),
    R = n => Math.round(n * q),
    b1 = 1,
    ground = (m, h) => {
      for (let i = 0; i < N; i++)
        if (m[i] && t[i] < 3) {
          e[i] = typeof h === 'function' ? h(i) : h;
          S.r[i] = 0;
          K.push(i);
        }
    },
    ease = (m, h, w) => {
      const d = distTo(m, w + 3);
      Z.each(i => {
        if (!m[i] && d[i] < w && t[i] < 3) e[i] = Math.round(h + (e[i] - h) * sm(0.6, w, d[i]));
      });
    },
    // a wall of dressed stone holds up every step within patch m
    hold = m => {
      for (let i = 0; i < N; i++) {
        if (!m[i] || S.f[i]) continue;
        const x = i % W,
          y = (i / W) | 0;
        for (const [dx, dy] of D) {
          const X = x + dx,
            Y = y + dy,
            j = Y * W + X;
          if (X >= 0 && Y >= 0 && X < W && Y < H && m[j] && e[i] - e[j] >= CLF) S.c[i] |= 64;
        }
      }
    },
    // graves in rows across (du,dv), heads that way; old ones lean, sink and go missing
    row = (m, du, dv, o) => {
      const gx = o.gx || 1.5,
        gy = o.gy || 2.5,
        f = o.f,
        old = o.old || 0;
      for (let a = -U; a < U; a += gy)
        for (let c = -V - U; c < V + U; c += gx) {
          let u = du ? a * Math.sign(du) : c,
            v = du ? c : a * Math.sign(dv);
          u += u0 + (b() - 0.5) * (0.2 + old * 0.5);
          v += v0 + (b() - 0.5) * (0.2 + old * 0.4);
          const i = Z.iu(u, v),
            j = Z.iu(u - du * 1.1, v - dv * 1.1);
          if (i < 0 || j < 0 || !m[i] || !m[j]) continue;
          one(u, v, du, dv, old, f);
        }
    },
    steep = i => {
      const x = i % W,
        y = (i / W) | 0;
      return D.some(([dx, dy]) => {
        const X = x + dx,
          Y = y + dy;
        return X >= 0 && Y >= 0 && X < W && Y < H && Math.abs(e[Y * W + X] - e[i]) >= CLF;
      });
    },
    one = (u, v, du, dv, old, f) => {
      const i = Z.iu(u, v),
        j = Z.iu(u - du * 1.1, v - dv * 1.1);
      if (
        i < 0 ||
        j < 0 ||
        S.c[i] & 48 ||
        S.c[j] & 48 ||
        S.f[i] ||
        S.f[j] ||
        t[i] >= 3 ||
        Math.abs(e[i] - e[j]) > 1 ||
        b() < (f ?? 0.2) ||
        !sFree(...Z.P(u - du * 0.5, v - dv * 0.5), 0.62) ||
        ST.some(s => s.y * W + s.x === i || s.y * W + s.x === j) ||
        steep(i) ||
        steep(j)
      )
        return 0;
      const z = b(),
        fr = !old && z < 0.16 ? 1 : 0;
      if (fr) t[j] = 1;
      Z.put(b, u, v, {
        t: 'G',
        s: 0.95 + 0.15 * b(),
        v: z > 0.8 ? 1 : z > 0.45 ? 2 : 0,
        a: Z.ang(-du, -dv) - Math.PI / 2 + (b() - 0.5) * (0.08 + old * 0.4),
        fr,
        nm: old && b() < 0.45 ? 1 : 0
      });
      return 1;
    },
    // an open grave: a pit one square by two, the spoil beside it, a spade's work not finished
    pit = (m, n) => {
      for (let j = 0, c = 0; j < 80 && c < n; j++) {
        const u = u0 + (b() * 2 - 1) * U * 0.6,
          v = v0 + (b() * 2 - 1) * V * 0.7,
          i = Z.iu(u, v),
          o = Z.iu(u, v + 1);
        if (
          i < 0 ||
          o < 0 ||
          !m[i] ||
          !m[o] ||
          S.c[i] & 48 ||
          S.c[o] & 48 ||
          S.f[i] ||
          S.f[o] ||
          e[i] !== e[o] ||
          t[i] > 1 ||
          t[o] > 1 ||
          !sFree(...Z.P(u, v + 0.5), 1.3)
        )
          continue;
        c++;
        for (const p of [i, o]) {
          e[p] -= 3;
          t[p] = 1;
          S.r[p] = 0;
          K.push(p);
        }
        Z.blob(u + 1.3, v + 0.5, 0.8, 1.2, 0, 701, p => {
          if (p !== i && p !== o && !S.f[p]) t[p] = 1;
        });
      }
    },
    crypt = (uc, vc, w, h, du, dv, o) => {
      const a = Math.round(uc - w / 2),
        c = Math.round(vc - h / 2),
        B = Z.house(a, c, a + w - 1, c + h - 1, du, dv, {k: 'chapel', mat: 3, fl: 2, rooms: 0, cut: 0, ...o});
      return B;
    },
    lane = (pts, w, m) => Z.road(pts, w, m || 't', {g: 0.9}),
    yew = (u, v, s) => {
      if (Z.free(u, v, 1)) Z.put(w_, u, v, {t: w_() < 0.6 ? 't' : 'k', s: (s || 1.25) + 0.3 * w_()});
    };
  if (kind === 'yard') {
    Z.ground(2.2);
    const Ro = (8.6 + 1.4 * r()) * q,
      hn = (7.6 + 1.2 * r()) * q,
      ln = R(15 + 4 * r()),
      hO = b1 + cl(hgt(2) > 4 ? 5 : 4, 3, 5),
      old = Z.mask(
        (u, v, x, y) => Math.hypot((u - u0) * 0.95, v - v0) * (1 + 0.16 * (vn(x * 0.12, y * 0.12, sd + 702) - 0.5)) < Ro
      ),
      nw = Z.mask(
        (u, v) => (u - u0) * g > Ro * 0.55 && (u - u0) * g < Ro * 0.55 + ln && Math.abs(v - v0 - s1 * 1.5) < hn
      ),
      all = old.map((o, i) => o || nw[i]);
    ease(all, b1, 6);
    ground(nw, b1);
    ease(old, hO, 7);
    for (let i = 0; i < N; i++) if (nw[i] && !old[i]) e[i] = b1;
    ground(old, hO);
    const e1 = u0 + g * (Ro * 0.55 + ln),
      side = r() < 0.5 ? 1 : -1,
      gm =
        side > 0
          ? Z.gate(all, g, 0, Math.round(v0 + s1 * 1.5), 2)
          : Z.gate(all, 0, s1, Math.round(u0 + g * (Ro * 0.6 + ln * 0.55)), 2),
      gb = Z.gate(all, -g, 0, Math.round(v0 - s1 * (2 + 3 * r())), 1);
    const xe = u0 + g * (Ro + 0.0),
      far = gm.far(1);
    Z.steps(xe + g * 2, v0 + s1 * 2.5, -g, 0, 2, 1);
    {
      const v = v0 - s1 * (hn - 1.9) * 0.86;
      Z.cut(
        [
          [xe + g * 5.5, v],
          [xe - g * 1.5, v + s1 * 0.6]
        ],
        2,
        {rough: 0.4, g: 1.1}
      );
    }
    hold(all);
    const st = [xe + g * 2.4, v0 + s1 * 2.5],
      mid = side > 0 ? [gm.o[0] - g * 5, gm.o[1]] : [u0 + g * (Ro * 0.6 + ln * 0.55), v0 + s1 * 2.5];
    lane([gm.o, mid, st], 2, 'd');
    lane(
      [[xe - g * 2, v0 + s1 * 2.5], [u0 + g * 2, v0 + s1 * 0.2], [u0 - g * Ro * 0.5, gb.o[1] * 0.6 + v0 * 0.4], gb.o],
      1
    );
    const cr = crypt(u0 - g * Ro * 0.32, v0 + s1 * Ro * 0.5, 5, 4, 0, -s1);
    if (cr)
      lane(
        [
          [u0 - g * Ro * 0.32, v0 + s1 * (Ro * 0.5 - 3)],
          [u0 - g * Ro * 0.25, v0 + s1 * 0.3]
        ],
        1
      );
    Z.put(b, u0 + g * Ro * 0.42, v0 - s1 * Ro * 0.42, {t: 'G', s: 1.35, v: 3, a: 0});
    row(
      Z.mask((u, v, x, y, i) => nw[i] && !old[i]),
      0,
      -1,
      {f: 0.14}
    );
    row(old, -g * 0, -1, {gx: 1.8, gy: 2.9, old: 1, f: 0.34});
    pit(nw, 2 + (am > 3 ? 1 : 0));
    const bs = u0 - g * Ro * 0.2,
      dn = Z.ring(all, 3, {
        gates: [gm, gb],
        skip: (u, v) => vn(u * 0.17, v * 0.17, sd + 703) > 0.71,
        low: (u, v) => vn(u * 0.17, v * 0.17, sd + 703) > 0.64
      });
    for (const [x, y, dx, dy] of dn) {
      const j = (y + dy) * W + x + dx;
      if (j >= 0 && j < N && b() < 0.5 && t[j] < 3) S.r[j] = 8;
    }
    for (const a of [0.6, 2.3, 4.1, 5.3]) yew(u0 + Math.cos(a) * Ro * 0.78, v0 + Math.sin(a) * Ro * 0.78);
    const fr = [far[0] * 0.4 + g * U * 0.6, far[1] * 0.4 + (r() - 0.5) * V];
    lane(
      [
        gm.o,
        gm.far(5),
        side > 0 ? [g * (U + 4), far[1] + (r() - 0.5) * V * 0.7] : [far[0] + (r() - 0.5) * 24, s1 * (V + 4)]
      ],
      2,
      'd'
    );
    lane([gb.o, gb.far(5), [-g * (U + 4), gb.far(5)[1] + (r() - 0.5) * V * 0.6]], 1);
    Z.gear(b, ...gm.far(5), [['C', 2.4, 2]]);
    Z.done('yard', [u0 + g * 1, v0, Ro * 0.72], {}, (u, v, i) => all[i]);
  } else if (kind === 'terraces') {
    const fs = cl(hgt(3), 4, 6),
      n = fs > 5 ? 2 : 3,
      dep = R(7),
      hw = (15 + 2.5 * r()) * q,
      vb = v0 + s1 * Math.round(dep * n * 0.5 + 1),
      D_ = v => (vb - v) * s1,
      lv = v => {
        const d = D_(v);
        return d < 0 ? 0 : Math.min(n, 1 + Math.floor(d / dep));
      },
      wv = (u, j) => Math.round(0.9 * Math.sin((u - u0) * 0.09 + j * 1.7 + (sd % 7)));
    // d: how far up the hill; below it the ground runs level, above the last terrace the hill goes on as it was
    Z.each((i, u, v, x, y) => {
      const o = fbm(x / 15, y / 15, sd + 3) * 2,
        a = Math.abs(u - u0) / hw,
        d = D_(v),
        top = n * fs;
      let h;
      let T = 0;
      for (let j = 0; j < n; j++) if (d >= dep * j + wv(u, j)) T = j + 1;
      const nat = cl((d + 2) / (dep * n), 0, 1) * top + sm(dep * n - 2, dep * n + 9, d) * 3;
      h = a < 1 ? (d < dep * n ? T * fs : top + sm(dep * n, dep * n + 8, d) * 3) : nat;
      if (a >= 1 && a < 1.5) h = nat;
      e[i] = cl(
        Math.round(h * (1 - sm(1.35, 2.3, a) * 0.75) + o * (a < 1 && d > -3 && d < dep * n ? 0 : 1)) + 1,
        -8,
        24
      );
      t[i] = 0;
      S.r[i] = 0;
    });
    const yard = Z.mask((u, v) => Math.abs(u - u0) < hw && D_(v) > -R(5) && D_(v) < dep * n);
    for (let i = 0; i < N; i++)
      if (yard[i] && D_(Z.loc((i % W) + 0.5, ((i / W) | 0) + 0.5)[1]) < 0 && e[i] < CLF) e[i] = 1;
    for (let i = 0; i < N; i++) if (yard[i]) K.push(i);
    // a stair in each wall, never one above another; at each end the bank has been trodden down into a path
    const xs = [];
    for (let j = 0; j < n; j++) {
      const o = (j % 2 ? -1 : 1) * g * (2 + hw * (0.2 + 0.25 * r())),
        x = Math.round(u0 + o) + 0.5;
      xs.push(x);
      Z.steps(x, vb - s1 * (dep * j) + s1 * 3, 0, -s1, 2, 1);
      if (j) {
        const z = u0 - Math.sign(o) * (hw - 2.5);
        Z.cut(
          [
            [z, vb - s1 * (dep * j - Math.min(4.6, dep - 1.6))],
            [z, vb - s1 * (dep * j + 1.8)]
          ],
          2,
          {g: fs / 4, rough: 0.35}
        );
      }
    }
    {
      const z = u0 - g * (hw - 3);
      Z.cut(
        [
          [z, vb + s1 * 4.5],
          [z, vb - s1 * 2]
        ],
        2,
        {g: fs / 4.5, rough: 0.35}
      );
    }
    hold(yard);
    const gm = Z.gate(yard, 0, s1, Math.round(u0 + g * hw * (r() * 0.5 - 0.25)), 2),
      gb = Z.gate(yard, 0, -s1, Math.round(u0 - g * hw * 0.55), 1),
      vm = j => vb - s1 * (dep * (j + 0.5));
    lane([gm.o, [xs[0], vb + s1 * 2.6]], 2, 'd');
    for (let j = 0; j < n - 1; j++)
      lane(
        [
          [xs[j], vb - s1 * (dep * j + 2.4)],
          [xs[j], vm(j) + s1 * 0.4],
          [xs[j + 1], vm(j) - s1 * 0.4],
          [xs[j + 1], vb - s1 * (dep * (j + 1) - 2.6)]
        ],
        1
      );
    const cu = Math.round(u0 + g * hw * (0.1 + 0.2 * r())),
      cb = crypt(cu, vb - s1 * (dep * n - 2.6), 7, 4, 0, s1);
    lane(
      [
        [xs[n - 1], vb - s1 * (dep * (n - 1) + 2)],
        [cu, vb - s1 * (dep * (n - 1) + 2.2)]
      ],
      1
    );
    lane([[cu, vb - s1 * (dep * (n - 1) + 2.2)], [gb.o[0], vb - s1 * (dep * (n - 1) + 3)], gb.o], 1);
    for (const s of [-1, 1]) Z.put(b, cu + s * 4.6, vb - s1 * (dep * n - 3.4), {t: 'G', s: 1.2, v: 3, a: 0});
    row(
      Z.mask((u, v, x, y, i) => yard[i] && D_(v) < dep * n - 0.5 && D_(v) > -R(4)),
      0,
      -s1,
      {f: 0.2, gy: 2.5}
    );
    pit(yard, 1 + (am > 3 ? 1 : 0));
    const dn = Z.ring(yard, 3, {
      gates: [gm, gb],
      skip: (u, v) => vn(u * 0.15, v * 0.15, sd + 704) > 0.7,
      low: (u, v) => vn(u * 0.15, v * 0.15, sd + 704) > 0.63
    });
    for (const [x, y, dx, dy] of dn) {
      const j = (y + dy) * W + x + dx;
      if (j >= 0 && j < N && b() < 0.5 && t[j] < 3) S.r[j] = 8;
    }
    for (const a of [-0.82, 0.3, 0.86])
      for (let j = 0; j < n; j += 1) if (w_() < 0.6) yew(u0 + hw * a + (w_() - 0.5) * 3, vm(j), 1);
    Z.smooth();
    lane([gm.o, gm.far(4), [gm.far(4)[0] + (r() - 0.5) * 24, s1 * (V + 4)]], 2, 'd');
    lane([gb.o, gb.far(4), [-g * U * 0.7, gb.far(4)[1] - s1 * 2], [-g * (U + 4), gb.far(4)[1] + s1 * V * 0.3]], 1);
    Z.gear(b, ...gm.far(4), [['C', 2.6, 0]]);
    Z.wood(w_, (u, v) => (D_(v) > dep * n + 4 ? 0.7 * sm(0.38, 0.56, vn(u * 0.1, v * 0.1, sd + 705)) : 0));
    Z.done(
      'terraces',
      [cu, vb - s1 * (dep * (n - 1) + dep * 0.38), Math.min(4.2, dep * 0.62)],
      {},
      (u, v, i) => yard[i]
    );
  } else if (kind === 'chapel') {
    Z.ground(2.2);
    const rx = (16.5 + 2 * r()) * q,
      ry = (12.5 + 1.4 * r()) * q,
      yard = Z.mask(
        (u, v, x, y) =>
          Math.hypot((u - u0) / rx, (v - v0) / ry) * (1 + 0.14 * (vn(x * 0.1, y * 0.1, sd + 706) - 0.5)) < 1
      ),
      L1 = R(11 + 2 * r()),
      wd = R(3.4) * 2,
      tw = R(5),
      a = g > 0 ? u0 - (L1 >> 1) : u0 - L1 + (L1 >> 1),
      hC = b1 + 1;
    ease(yard, b1, 7);
    ground(yard, i => {
      const x = i % W,
        y = (i / W) | 0,
        [u, v] = Z.loc(x + 0.5, y + 0.5),
        d = Math.hypot((u - u0) / rx, (v - v0) / ry);
      return d < 0.62 ? hC : b1;
    });
    // nave, a small chancel at the far end, a side door; the tower at the near end has lost its top but not its floor
    Z.ruin(b, a, v0 - wd / 2, L1, wd, {
      h: hC,
      brk: 0.36,
      fell: [0, s1],
      doors: [
        [0, -s1, g > 0 ? 2 : L1 - 3, 1],
        [0, s1, g > 0 ? L1 - 4 : 3, 1],
        [g, 0, (wd >> 1) - 1, 1],
        [g, 0, wd >> 1, 1]
      ]
    });
    const ch = R(4);
    Z.ruin(b, g > 0 ? a + L1 : a - ch, v0 - (wd >> 1) + 1, ch, wd - 2, {
      h: hC,
      brk: 0.3,
      doors: [
        [-g, 0, (wd >> 1) - 2, 1],
        [-g, 0, (wd >> 1) - 1, 1],
        [0, -s1, 1, 1]
      ]
    });
    Z.put(b, g > 0 ? a + L1 + ch - 1.4 : a - ch + 1.4, v0, {t: 'Q', v: 2, s: 1.2, a: Z.ang(0, 1)});
    const H_ = hC + cl(hgt(4), 4, 9),
      ta = g > 0 ? a - tw : a + L1,
      tc = Z.box(ta, v0 - (tw >> 1), tw, tw);
    Z.raise(tc, H_, 2);
    for (const i of tc)
      for (const [dx, dy] of D) {
        const x = i % W,
          y = (i / W) | 0,
          j = (y + dy) * W + x + dx;
        if (!tc.includes(j) && b() < 0.8) sEdge(x, y, dx, dy, b() < 0.35 ? 67 : 131);
      }
    const clr = (u, v, du, dv) => {
        const i = Z.iu(u, v);
        if (i < 0) return;
        const [dx, dy] = Z.dir(du, dv),
          x = i % W,
          y = (i / W) | 0;
        if (dy < 0) S.hw[i] = 0;
        else if (dy > 0) S.hw[i + W] = 0;
        else if (dx < 0) S.vw[y * (W + 1) + x] = 0;
        else S.vw[y * (W + 1) + x + 1] = 0;
      },
      vt = v0 - (tw >> 1);
    {
      const u = g > 0 ? a - 0.5 : a + L1 + 0.5,
        v = vt + (tw >> 1) + 0.5,
        o = u + g;
      clr(o, v, -g, 0);
      if (Z.stair(o, v, -g, 0)) clr(u, v, g, 0);
    }
    {
      const rl = Math.max(4, (H_ - hC) * 0.75 + 1),
        y = s1 > 0 ? vt + tw : vt,
        x = ta + (tw >> 1) + 0.5;
      Z.slump(x - 0.5, y, 0, s1, 2, H_);
      for (const o of [-1, 0]) clr(x + o, y - s1 * 0.5, 0, s1);
      for (const i of tc) {
        e[i] = H_;
        S.f[i] = 2;
        t[i] = 2;
        S.r[i] = 0;
      }
      Z.rocks(b, x - g * 2, y + s1 * 2, 5, 2.4, 1.1);
    }
    for (let j = 0; j < 4; j++)
      Z.col(b, a + L1 * (0.2 + 0.2 * j), v0 + (j % 2 ? 1 : -1) * (wd / 2 - 1.6), 0, j % 2 ? -1 : 1, 0.35);
    const gm = Z.gate(yard, -g, 0, Math.round(v0 + s1 * (5 + 2 * r()) * q), 2),
      gs = Z.gate(yard, 0, -s1, Math.round(u0 + g * (4 + 3 * r()) * q), 1),
      gn = Z.gate(yard, g, 0, Math.round(v0 + s1 * 4 * q), 1),
      rl = Math.max(4, (H_ - hC) * 0.75 + 1),
      y1 = v0 + s1 * (wd / 2 + Math.max(R(4), rl + 1.6)),
      y2 = v0 - s1 * (wd / 2 + 1.6);
    lane(
      [
        gm.o,
        [ta - g * 1 + (g > 0 ? -1 : tw + 1), gm.o[1] * 0.5 + v0 * 0.5 - s1 * 2],
        [ta + (g > 0 ? -1.6 : tw + 1.6), v0 - s1 * (tw / 2 + 0.6)],
        [a + (g > 0 ? 2.5 : L1 - 2.5), y2]
      ],
      1
    );
    lane([[a + (g > 0 ? 2.5 : L1 - 2.5), y2], [gs.o[0], y2 - s1 * 1.4], gs.o], 1);
    lane(
      [gm.o, [ta + tw / 2 - g * 3, y1], [u0 + g * L1 * 0.3, y1], [u0 + g * rx * 0.7, y1 * 0.6 + gn.o[1] * 0.4], gn.o],
      1
    );
    // the rows bend with the wall, every head to the east; the poor and the plague dead lie on the cold side under fresh earth
    for (let d = 0.93; d > 0.3; d -= 2.5 / ry) {
      const n = Math.floor((6.283 * Math.sqrt((rx * rx + ry * ry) / 2) * d) / 1.55);
      for (let j = 0; j < n; j++) {
        const z = (j * 6.283) / n,
          u = u0 + Math.cos(z) * rx * d,
          v = v0 + Math.sin(z) * ry * d,
          i = Z.iu(u, v);
        if (i < 0 || !yard[i] || S.f[i]) continue;
        if ((v - v0) * s1 > ry * 0.3 && (u - u0) * g > rx * 0.1) continue;
        const h = Math.abs(Math.cos(z)) > 0.7 ? 1 : 0;
        one(u, v, g, 0, d < 0.75 ? 1 : 0.5, 0.24);
      }
    }
    row(
      Z.mask((u, v, x, y, i) => yard[i] && (v - v0) * s1 > ry * 0.32 && (u - u0) * g > rx * 0.12),
      g,
      0,
      {f: 0.08, gx: 1.4, gy: 2.4}
    );
    pit(
      Z.mask((u, v, x, y, i) => yard[i] && (v - v0) * s1 > ry * 0.2),
      2
    );
    const dn = Z.ring(yard, 131, {gates: [gm, gs, gn], skip: (u, v) => vn(u * 0.17, v * 0.17, sd + 707) > 0.73});
    for (const [x, y, dx, dy] of dn) {
      const j = (y + dy) * W + x + dx;
      if (j >= 0 && j < N && b() < 0.4 && t[j] < 3) S.r[j] = 1;
    }
    for (const z of [0.5, 1.5, 2.6, 3.9, 5.4]) yew(u0 + Math.cos(z) * rx * 0.84, v0 + Math.sin(z) * ry * 0.8);
    {
      const x = u0 - g * rx * 0.15,
        B = Z.house(
          Math.round(x) - 1,
          Math.round(v0 - s1 * (ry + 3)) - 1,
          Math.round(x) + 2,
          Math.round(v0 - s1 * (ry + 3)) + 1,
          g,
          0,
          {k: 'store', rooms: 0}
        );
    }
    lane([gm.o, gm.far(5), [-g * (U + 4), gm.far(5)[1] + (r() - 0.5) * V * 0.8]], 2, 'd');
    lane([gs.o, gs.far(5), [gs.far(5)[0] + (r() - 0.5) * 20, -s1 * (V + 4)]], 1);
    lane([gn.o, gn.far(4), [g * (U + 4), gn.far(4)[1] + (r() - 0.5) * V * 0.6]], 1);
    Z.gear(b, ...gm.far(4), [['C', 0, 2.6]]);
    Z.done('chapel', [u0, v0, Math.min(L1 * 0.5, 6 * q)], {}, (u, v, i) => yard[i]);
  } else {
    Z.ground(2.2);
    const top = 2,
      dp = cl(hgt(3), 4, 7),
      lw = 2,
      fl = top - dp,
      n = k > 0.75 ? 3 : 2,
      Rc = (5.6 + 0.8 * r()) * q,
      hw = Math.min(U - 6, (20 + 3 * r()) * q),
      yv = v0,
      yard = Z.mask(
        (u, v, x, y) => Math.abs(u - u0) < hw + 1 && Math.abs(v - yv) < (12.5 + 1 * Math.sin(u * 0.12 + (sd % 5))) * q
      );
    ease(yard, top, 7);
    ground(yard, top);
    // the lane runs down from one end, level through the middle, and up the other; it opens round a cedar in a ring of tombs
    const rl = dp * 1.15,
      cut = Z.mask((u, v) => (Math.abs(v - yv) < lw && Math.abs(u - u0) < hw - 1) || Math.hypot(u - u0, v - yv) < Rc);
    Z.each((i, u, v) => {
      if (!cut[i]) return;
      const d = hw - 1 - Math.abs(u - u0);
      e[i] = Math.max(fl, Math.round(top - (d * dp) / rl));
      S.c[i] |= 32;
      t[i] = 2;
      S.r[i] = 0;
      K.push(i);
    });
    const mid = Z.mask((u, v) => Math.hypot(u - u0, v - yv) < 1.9);
    for (let i = 0; i < N; i++)
      if (mid[i]) {
        S.c[i] &= ~48;
        t[i] = 0;
        e[i] = fl + 1;
      }
    Z.put(b, u0, yv, {t: 't', s: 1.6});
    const tomb = (uc, s, open) => {
      const w = R(4 + 1.6 * b()),
        h = R(4 + b()),
        a = Math.round(uc - w / 2),
        inn =
          Math.hypot(uc - u0, 0) < Rc + w * 0.3
            ? Math.sqrt(Math.max(0, Rc * Rc - Math.pow(Math.max(0, Math.abs(uc - u0) - w / 2), 2)))
            : lw,
        c = s > 0 ? Math.ceil(yv + Math.max(lw, inn) - 0.01) : Math.floor(yv - Math.max(lw, inn) + 0.01) - h;
      const bx = Z.box(a, c, w, h);
      if (bx.some(i => S.f[i] || cut[i])) return 0;
      if (open) {
        Z.raise(bx, fl, 2);
        const own = new Set(bx);
        for (const i of bx)
          for (const [dx, dy] of D) {
            const x = i % W,
              y = (i / W) | 0;
            if (own.has((y + dy) * W + x + dx)) continue;
            const [u, v] = Z.loc(x + 0.5 + dx, y + 0.5 + dy);
            const at = Math.abs(u - (a + (w >> 1) + 0.5)) < 0.6 && (v - yv) * s < Math.abs(c + (s > 0 ? 0 : h) - yv);
            sEdge(x, y, dx, dy, at ? 7 : 3);
          }
        Z.put(b, a + w / 2, c + h / 2 + s * 0.6, {t: 'G', s: 1.2, v: 0, nm: 1, a: Z.ang(0, 1)});
      } else {
        Z.raise(bx, top + 1, 2);
        const f = s > 0 ? c - 0.7 : c + h + 0.7;
        for (const o of [-1.1, 1.1])
          if (w > 3 && Z.free(a + w / 2 + o, f, 0.2) && b() < 0.5) Z.put(b, a + w / 2 + o, f, {t: 'r', s: 0.6});
        Z.put(b, a + w / 2, c + h / 2, {t: 'G', s: 1.25, v: 3, a: 0});
      }
      return [a, c, w, h];
    };
    const op = Math.floor(r() * 4);
    let z = 0;
    for (const s of [-1, 1]) {
      tomb(u0 + (r() - 0.5) * 2, s, s === s1);
      for (const f of [-1, 1])
        for (let j = 0; j < n - 1 + (k > 0.9 ? 1 : 0); j++) {
          const x = u0 + f * (Rc + R(3.4) + j * R(6.6) + b() * 1.2);
          if (Math.abs(x - u0) > hw - rl * 0.55) continue;
          tomb(x, s, z++ === op);
        }
    }
    // ways between lane and bank: a stair in the ring, a fallen tomb front, and a slip where the bank came down
    const x1 = u0 + g * (Rc * 0.86),
      y1 = yv - s1 * (Rc * 0.62);
    Z.steps(u0 + g * (Rc + R(3.4) + R(3.3)), yv + s1 * 0.5, 0, s1, 1, 1, 1);
    Z.steps(u0 - g * (Rc + 0.9), yv - s1 * 0.5, 0, -s1, 1, 1, 1);
    {
      const x = u0 - g * (Rc + R(3.4) + R(3.3) + 0.2);
      Z.cut(
        [
          [x + g * 1, yv + s1 * 0.6],
          [x, yv + s1 * (lw + dp * 0.8 + 1)]
        ],
        2,
        {rough: 0.8, g: 1.3}
      );
      Z.rocks(b, x, yv + s1 * 1, 4, 2, 1.2);
    }
    hold(Z.mask((u, v, x, y, i) => yard[i] && !S.f[i]));
    row(
      Z.mask((u, v, x, y, i) => yard[i] && !cut[i] && Math.abs(v - yv) > lw + 1),
      0,
      -1,
      {f: 0.26, old: 0.5, gy: 2.7}
    );
    pit(
      Z.mask((u, v, x, y, i) => yard[i] && Math.abs(v - yv) > 8 * q),
      1
    );
    const ga = Z.gate(yard, g, 0, Math.round(yv) - 1, 2),
      gb = Z.gate(yard, -g, 0, Math.round(yv) - 1, 2),
      gs = Z.gate(yard, 0, s1, Math.round(u0 - g * hw * 0.4), 1),
      gt = Z.gate(yard, 0, -s1, Math.round(u0 + g * hw * 0.5), 1);
    for (const G of [ga, gb])
      lane(
        [
          [u0 + (G === ga ? g : -g) * (hw - 2), yv],
          G.o,
          G.far(6),
          [(G === ga ? g : -g) * (U + 4), yv + (r() - 0.5) * V * 0.7]
        ],
        3,
        's'
      );
    for (const G of [gs, gt])
      if (G) lane([G.o, G.far(4), [G.far(4)[0] + (r() - 0.5) * 24, Math.sign(G.o[1] - yv) * (V + 4)]], 1);
    Z.ring(yard, 3, {
      gates: [ga, gb, gs, gt],
      skip: (u, v) => vn(u * 0.16, v * 0.16, sd + 708) > 0.71,
      low: (u, v) => vn(u * 0.16, v * 0.16, sd + 708) > 0.64
    });
    for (let j = 0; j < 7; j++) yew(u0 + (w_() * 2 - 1) * hw * 0.9, yv + (w_() < 0.5 ? -1 : 1) * (6 + 5 * w_()) * q, 1);
    Z.over(w_, (u, v) => (Math.abs(u - u0) < hw && Math.abs(v - yv) > 3 ? 0.4 : 0), 8);
    Z.done('avenue', [u0, yv, Rc * 0.9], {}, (u, v, i) => yard[i]);
  }
};
// Stone circle
//   ring    an open ring on a low rise, a stone or two down, long barrows round about
//   henge   the ring inside a ditch and bank, two causeways through; the bank looks down on everything inside it
//   knoll   the ring on a steep knoll, an avenue of paired stones climbing the one gentle side
//   stream  a stream has eaten into the ring: the bank has slipped and part of the circle lies in the water
LAYOUTS.circle = ['ring', 'henge', 'knoll', 'stream'];
SCF.circle = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'circle'),
    kind = layOf('circle'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.6, 1.15),
    N = W * H,
    u0 = (r() - 0.5) * U * 0.3,
    v0 = (r() - 0.5) * V * 0.2,
    b = Z.R_('stones'),
    w_ = Z.R_('green'),
    a0 = r() * 6.283,
    b1 = 1,
    g = r() < 0.5 ? -1 : 1,
    s1 = r() < 0.5 ? -1 : 1,
    at = (a, d, c) => [(c ? c[0] : u0) + Math.cos(a) * d, (c ? c[1] : v0) + Math.sin(a) * d],
    adiff = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))),
    // the ring: n stones, o.gone(a) where none is left, o.down(a) how likely one is to have fallen (outward), o.big: size
    stones = (R, n, o) => {
      o = o || {};
      const z = o.a ?? a0;
      for (let j = 0; j < n; j++) {
        const a = z + ((j + 0.5) * 6.283) / n + (b() - 0.5) * 0.1,
          [u, v] = at(a, R);
        if ((o.gone && o.gone(a)) || Z.iu(u, v) < 0) continue;
        const dn = b() < (o.down ? o.down(a) : 0.14),
          an = Z.ang(Math.cos(a), Math.sin(a)),
          [x, y] = at(a, R + (dn ? 1 : 0));
        Z.put(b, x, y, {
          t: 'Q',
          s: (o.big || 1.4) + 0.3 * b(),
          v: dn ? 1 : 0,
          a: dn ? an - Math.PI / 2 + (b() - 0.5) * 0.6 : an + Math.PI / 2 + (b() - 0.5) * 0.14
        });
      }
    },
    // a long barrow: steep sides, a slope to walk up at each end, a stone front with a dark door at its broad end
    barrow = (u, v, an, L, w, h) => {
      const ca = Math.cos(an),
        sa = Math.sin(an),
        H0 = e[Z.iu(u, v)] || b1;
      let any = 0;
      Z.each((i, a, c, x, y) => {
        const p = (a - u) * ca + (c - v) * sa,
          s = -(a - u) * sa + (c - v) * ca,
          W_ = w * (1 + (0.12 * p) / L) + 0.3 * Z.n(x, y, 0.4, 721);
        if (Math.abs(p) > L + 1 || Math.abs(s) > W_ || t[i] >= 3 || S.c[i] & 48) return;
        const z = Math.min(h, 2 * Math.round((L + 0.6 - Math.abs(p)) * 0.9));
        if (z <= 0) return;
        e[i] = H0 + z;
        S.r[i] = 0;
        t[i] = 0;
        K.push(i);
        any = 1;
      });
      if (!any) return;
      for (let j = -1; j <= 1; j++) {
        const p = L + 1,
          s = j * w * 0.8;
        const [x, y] = [u + ca * p - sa * s * 1, v + sa * p + ca * s];
        if (Z.free(x, y, 0.5) && j) Z.put(b, x, y, {t: 'Q', s: 1.05, v: 0, a: Z.ang(ca, sa) + Math.PI / 2});
      }
      Z.each((i, a, c, x, y) => {
        const d = Math.hypot(a - u, c - v);
        if (
          d < L + 3.5 &&
          !S.r[i] &&
          t[i] < 2 &&
          !(S.c[i] & 48) &&
          e[i] <= H0 + 1 &&
          vn(x * 0.3, y * 0.3, sd + 722) > 0.52
        )
          S.r[i] = 2;
      });
    },
    altar = (u, v) => {
      Z.put(b, u, v, {t: 'Q', v: 2, s: 1.35, a: Z.ang(Math.cos(a0), Math.sin(a0))});
      Z.each((i, a, c) => {
        if (Math.hypot(a - u, c - v) < 1.5 && t[i] < 3) t[i] = 1;
      });
    },
    way = (a, to, w) => {
      const p = at(a, 1.6),
        far = at(a, to);
      const rim = [Math.cos(a) * (U + 6), Math.sin(a) * (V + 6) * 1.1],
        m = Math.abs(rim[0]) < U + 4 && Math.abs(rim[1]) < V + 4 ? 1.5 : 1;
      return Z.road(
        [
          p,
          far,
          [(far[0] + rim[0]) / 2 + (r() - 0.5) * 8, (far[1] + rim[1]) / 2 + (r() - 0.5) * 6],
          [rim[0] * m, rim[1] * m]
        ],
        w || 1,
        't',
        {bank: 0}
      );
    },
    long = (c, R1, R2) =>
      Z.each((i, u, v, x, y) => {
        const d = Math.hypot(u - c[0], v - c[1]);
        if (d > R1 && d < R2 && !S.r[i] && t[i] < 2 && !(S.c[i] & 48) && vn(x * 0.2, y * 0.2, sd + 723) > 0.56)
          S.r[i] = 2;
      }),
    hB = cl(hgt(3), 4, 7);
  if (kind === 'ring') {
    Z.ground(2.2);
    const R = (5.8 + 1.2 * r()) * q,
      rs = cl(hgt(2), 2, 4);
    Z.level(u0, v0, R + 3, b1 + rs, 5);
    const n = 10 + Math.floor(r() * 4),
      gp = a0 + (6.283 * Math.floor(r() * n)) / n,
      g2 = gp + 2.2 + r() * 1.6;
    way(gp, R + 4);
    way(g2, R + 4);
    stones(R, n, {gone: a => adiff(a, gp) < 0.3 || adiff(a, g2) < 0.26, down: a => 0.2});
    altar(u0, v0);
    // barrows on the skyline, set each to its own quarter; the nearest is close enough to matter
    const nb = 2 + (k > 0.8 ? 1 : 0),
      z0 = gp + 0.9;
    for (let j = 0; j < nb; j++) {
      const a = z0 + j * (6.283 / nb) + (r() - 0.5) * 0.35,
        L = (5 + 1.6 * r()) * q,
        d = R + 7.5 + 4 * r() + j * 1.5,
        [x, y] = at(a, d);
      if (Math.abs(x) < U - 6 && Math.abs(y) < V - 5)
        barrow(x, y, a + Math.PI / 2 + (r() - 0.5) * 0.5, L, 2.3 + 0.4 * r(), hB);
    }
    for (let j = 0; j < 4; j++) {
      const [x, y] = at(gp + (j % 2 ? 0.16 : -0.16) * (9 / (R + 4 + j * 2)), R + 4 + (j >> 1) * 4.6);
      if (Z.free(x, y, 0.7))
        Z.put(b, x, y, {t: 'Q', s: 1.15, v: b() < 0.3 ? 1 : 0, a: Z.ang(Math.cos(gp), Math.sin(gp)) + Math.PI / 2});
    }
    long([u0, v0], R + 4, R + 15);
    Z.over(
      w_,
      (u, v) => {
        const d = Math.hypot(u - u0, v - v0) - R;
        return d > 4 && d < 15 ? 0.7 : 0;
      },
      9 + am
    );
    Z.done('ring', [u0, v0, R * 0.9], {}, (u, v) => Math.hypot(u - u0, v - v0) < R + 4);
  } else if (kind === 'henge') {
    Z.ground(2);
    const R = (5.4 + 0.8 * r()) * q,
      Ri = R + 3 * q,
      Rd = Ri + 2.6,
      Rb = Rd + 3.4 * Math.max(0.8, q),
      dp = cl(hgt(2), 3, 5),
      h = cl(hgt(4), 4, 6),
      c1 = a0,
      c2 = a0 + Math.PI + (r() - 0.5) * 0.7,
      sl = a0 + (r() < 0.5 ? 1 : -1) * (1.4 + 0.4 * r()),
      sl2 = sl + Math.PI * (0.9 + 0.2 * r()),
      rag = (x, y) => 0.5 * Z.n(x, y, 0.25, 731);
    Z.level(u0, v0, Rb + 2, b1, 5);
    Z.each((i, u, v, x, y) => {
      const d = Math.hypot(u - u0, v - v0) + rag(x, y),
        a = Math.atan2(v - v0, u - u0),
        cw = Math.min(adiff(a, c1), adiff(a, c2)) * Math.hypot(u - u0, v - v0),
        f = Math.min(adiff(a, sl), adiff(a, sl2)) * Math.hypot(u - u0, v - v0);
      if (cw < 2 || d < Ri || d > Rb + 2.4) return;
      // chalk or clay out of the ditch, thrown up outside it; in two places it has slid back and the ditch is half full
      if (d < Rd) {
        e[i] = f < 2.4 ? b1 - 1 - (f > 1.4 ? 1 : 0) : b1 - dp;
        t[i] = hash(x, y, sd + 732) < 0.5 ? 1 : 0;
        if (f < 2.4) {
          S.r[i] = 1;
          t[i] = 1;
        } else if (vn(x * 0.25, y * 0.25, sd + 733) > 0.6) S.r[i] = vn(x * 0.5, y * 0.5, sd + 734) > 0.5 ? 5 : 3;
      } else if (d < Rb) {
        const lo = f < 1.6 ? 1 : f < 2.8 ? 2 : h,
          z = Math.min(cl(2 * Math.floor(cw - 1), 1, h), lo);
        e[i] = b1 + Math.round(z);
        S.r[i] = 0;
      } else {
        const z = Math.min(h, 2 * Math.floor(cw - 1)) - (d - Rb < 1.15 ? 2 : 4);
        if (z > 0) e[i] = b1 + z;
        S.r[i] = 0;
      }
      K.push(i);
    });
    way(c1, Rb + 3, 2);
    way(c2, Rb + 3, 1);
    {
      const p = at(sl, Rb + 2.5);
      Z.road([at(sl, R + 1), p, [p[0] + Math.cos(sl) * 8, p[1] + Math.sin(sl) * 7]], 1, '', {g: 1.6, rough: 0.6});
    }
    stones(R, 12 + Math.floor(r() * 4), {
      big: 1.5,
      gone: a => adiff(a, c1) < 0.24,
      down: a => (adiff(a, sl) < 0.9 ? 0.45 : 0.08)
    });
    for (let j = 0; j < 3; j++)
      Z.put(b, ...at(c1 + Math.PI - 0.6 + j * 0.6, R * 0.42), {
        t: 'Q',
        s: 1.55,
        v: j === 2 && b() < 0.5 ? 1 : 0,
        a: Z.ang(Math.cos(c1 + Math.PI - 0.6 + j * 0.6), Math.sin(c1 + Math.PI - 0.6 + j * 0.6)) + Math.PI / 2
      });
    altar(...at(c1, 1.2));
    for (const s of [-1, 1])
      Z.put(b, ...at(c1 + (s * 2.1) / (Rb + 1), Rb + 1.4), {
        t: 'Q',
        s: 1.45,
        v: 0,
        a: Z.ang(Math.cos(c1), Math.sin(c1)) + Math.PI / 2
      });
    for (const a of [sl, sl2]) Z.rocks(b, ...at(a + 0.1, Rd - 1), 4, 1.8, 1);
    long([u0, v0], Rb + 1, Rb + 9);
    for (let j = 0; j < 5; j++) {
      const p = at(b() * 6.283, Rb - 0.6);
      if (Z.free(...p, 0.8) && !(S.c[Z.iu(...p)] & 48))
        Z.put(w_, ...p, {t: w_() < 0.6 ? 'b' : 't', s: 0.9 + 0.3 * w_()});
    }
    Z.over(
      w_,
      (u, v) => {
        const d = Math.hypot(u - u0, v - v0) - Rb;
        return d > 2 && d < 11 ? 0.7 : 0;
      },
      8 + am
    );
    Z.done('henge', [u0, v0, R * 0.9], {}, (u, v) => Math.hypot(u - u0, v - v0) < Rb + 1);
  } else if (kind === 'knoll') {
    const fs = hgt(4),
      n = cl(Math.floor(15 / fs), 1, 2),
      top = n * fs + 1,
      Rt = (8 + 1.2 * r()) * q,
      Rm = Rt + 4.6 * q,
      Ro = n > 1 ? Rm : Rt,
      c0 = Math.abs(Math.cos(a0)) < 0.35 ? a0 + 0.7 : a0,
      sl = c0 + (r() < 0.5 ? 1 : -1) * (1.7 + 0.4 * r()),
      bk = c0 + Math.PI + (r() - 0.5) * 0.5 * (sl > c0 ? -1 : 1),
      run = Math.max(7, top * 1.35);
    Z.each((i, u, v, x, y) => {
      const D = Math.hypot(u - u0, (v - v0) * 1.12) * (1 + 0.2 * (vn(x * 0.14, y * 0.14, sd + 741) - 0.5)),
        a = Math.atan2(v - v0, u - u0),
        w = adiff(a, c0) * Math.hypot(u - u0, v - v0),
        d0 = Math.hypot(u - u0, v - v0);
      let h = D < Rt ? top : n > 1 && D < Rm ? fs : 0;
      // the gentle side: one long grade from the ring down to the fields
      const f = cl(top * (1 - (d0 - Rt + 1.5) / run), 0, top);
      if (adiff(a, c0) < 1.2) {
        const m = sm(8.2 * q, 4 * q, w);
        h = m >= 0.99 ? f : Math.max(h * (m < 0.02 ? 1 : 0), Math.round(h * (1 - m) + f * m));
      }
      e[i] = cl(Math.round(h) + (h < 1 ? Math.max(0, Math.round(fbm(x / 15, y / 15, sd + 3) * 2.2)) : 0), -8, 24);
      t[i] = 0;
      S.r[i] = 0;
    });
    {
      const m = at(c0, Rt + run * 0.5),
        o = at(c0, Rt + run + 3),
        rim = [Math.cos(c0) * (U + 7) * 1.3, Math.sin(c0) * (V + 7) * 1.3];
      Z.road([at(c0, 2), m, o, [(o[0] + rim[0]) / 2, (o[1] + rim[1]) / 2 + (r() - 0.5) * 8], rim], 1, 't', {bank: 0});
    }
    for (let j = 0; j < Math.floor((run + 5) / 3.4); j++)
      for (const s of [-1, 1]) {
        const d = Rt + 0.6 + j * 3.4,
          z = c0 + (s * (2.5 + 0.12 * j)) / d,
          p = at(z, d);
        if (b() < 0.86 && Z.iu(...p) >= 0)
          Z.put(b, ...p, {
            t: 'Q',
            s: 1.15 + 0.2 * b(),
            v: b() < 0.2 ? 1 : 0,
            a: Z.ang(Math.cos(c0), Math.sin(c0)) + (b() - 0.5) * 0.3
          });
      }
    Z.cut([at(sl, Ro + 4), at(sl + 0.08, Ro - 1), at(sl - 0.1, Rt + 1), at(sl, Rt - 2.4)], 2, {rough: 0.55, g: 1.9});
    {
      const p = at(bk, Ro + 3.5);
      Z.road(
        [
          at(bk, Rt - 2),
          at(bk + 0.12, Rt + 1),
          at(bk - 0.2, (Rt + Ro) / 2 + 1),
          p,
          [p[0] + Math.cos(bk) * 9, p[1] + Math.sin(bk) * 8]
        ],
        1,
        't',
        {g: 2.1, cut: 1}
      );
    }
    Z.smooth();
    stones(Rt * 0.68, 10 + Math.floor(r() * 3), {big: 1.5, gone: a => adiff(a, c0) < 0.3, down: a => 0.12});
    altar(u0, v0);
    for (let j = 0; j < 5; j++) Z.rocks(b, ...at(b() * 6.283, Ro + 1.2), 3, 1.6, 1.2);
    {
      const a = c0 + (sl > c0 ? -1 : 1) * (1.15 + 0.3 * r()),
        p = at(a, Ro + 9 * q);
      if (Math.abs(p[0]) < U - 6 && Math.abs(p[1]) < V - 5) barrow(p[0], p[1], a + 1.571, 5.4 * q, 2.4, hB);
    }
    long([u0, v0], Ro, Ro + 11);
    Z.wood(w_, (u, v) => {
      const a = Math.atan2(v - v0, u - u0),
        d = Math.hypot(u - u0, v - v0) - Ro;
      return adiff(a, c0) > 1.3 && d > 3 && d < 13 ? 0.6 * sm(0.42, 0.6, vn(u * 0.1, v * 0.1, sd + 745)) : 0;
    });
    Z.done('knoll', [u0, v0, Rt * 0.62], {}, (u, v) => Math.hypot(u - u0, v - v0) < Ro + 1);
  } else {
    Z.ground(1.8);
    const R = (6.2 + r()) * q,
      ht = cl(hgt(4), 4, 7),
      bs = v0 + s1 * (R * 0.62 + 1.6),
      l = Z.across(r, u0, bs, V * (0.24 + 0.12 * r()), {form: r() < 0.5 ? 'bow' : 'ess'}),
      F = l.field(),
      s0 = l.q(u0, bs)[0],
      ww = 2.1 + 0.7 * r(),
      side = s1,
      near = i => F.d[i] * l.sgn_ < 0;
    // which side of the stream the ring is on
    const sg = l.q(u0, v0)[1] < 0 ? -1 : 1,
      wf = s => ww * (0.85 + 0.5 * vn(s * 0.09, 3, sd + 751)),
      hi = s => b1 + ht * sm(26 * q, 13 * q, Math.abs(s - s0));
    Z.each((i, u, v, x, y) => {
      const d = F.d[i] * sg,
        s = F.s[i],
        a = wf(s) + 0.3 * Z.n(x, y, 0.4, 752);
      if (Math.abs(d) < a) {
        t[i] = 3;
        e[i] = -1;
        S.r[i] = 0;
        return;
      }
      if (d > 0) {
        const up = Math.round(hi(s) * sm(20 * q, 12 * q, d) + 0 * d);
        if (up > e[i]) e[i] = up;
        if (d < a + 1.3) {
          const f = vn(s * 0.16, 5, sd + 753);
          if (f > 0.64) {
            e[i] = Math.min(e[i], 1);
          }
        }
      } else {
        e[i] = Math.min(e[i], Math.max(0, Math.round((-d - a) * 0.5)));
        if (-d < a + 3 && vn(x * 0.2, y * 0.2, sd + 754) > 0.52) S.r[i] = vn(x * 0.4, y * 0.4, sd + 755) > 0.6 ? 7 : 3;
      }
    });
    const top = Math.round(hi(s0));
    Z.blob(
      u0,
      v0,
      R + 2.4,
      R + 2.4,
      0,
      756,
      (i, d) => {
        if (t[i] < 3 && F.d[i] * sg > wf(F.s[i]) + 1.2) e[i] = Math.max(e[i], top);
      },
      0.2
    );
    // the slip: the bank below the ring has gone down in a tongue of earth, and stones with it
    const ps = (s, d) => l.pt(s, d * sg);
    Z.cut([ps(s0 + g * 1.5, ww + 0.2), ps(s0 + g * 1, ww + 3), ps(s0 - g * 0.5, ww + 6.4)], 4, {rough: 0.5, g: 1.5});
    Z.blob(
      ...ps(s0 + g * 2, ww * 0.6),
      2.6,
      1.8,
      0,
      757,
      i => {
        if (t[i] === 3) {
          t[i] = 1;
          e[i] = 0;
          S.r[i] = 1;
        }
      },
      0.6
    );
    Z.cut([ps(s0 - g * 13 * q, ww - 0.2), ps(s0 - g * 12.4 * q, ww + 2), ps(s0 - g * 11 * q, ww + 5.5)], 2, {
      rough: 0.4,
      g: 1.5
    });
    // the path fords the stream lower down and comes round by the easy ground; stepping stones upstream
    const f0 = s0 + g * (17 + 4 * r()) * q,
      rim = [l.pt(f0, 0)[0] + (r() - 0.5) * 20, -(V + 5) * -s1];
    Z.road(
      [
        [rim[0], s1 * (V + 5)],
        ps(f0, -ww - 6),
        ps(f0, -ww),
        ps(f0, ww + 1),
        ps(f0 - g * 2, ww + 6),
        [u0 + g * R * 1.6, v0 - s1 * R * 0.3],
        [u0 + g * R * 0.5, v0 - s1 * R * 0.2]
      ],
      2,
      't',
      {ford: 1, g: 0.8}
    );
    {
      const p = [u0 - g * R * 0.6, v0 - s1 * R * 0.7];
      Z.road([p, [p[0] - g * 4, p[1] - s1 * 6], [p[0] - g * (8 + 12 * r()), -s1 * (V + 5)]], 1, 't', {bank: 0});
    }
    for (let d = -ww - 0.6; d <= ww + 0.6; d += 1.05)
      Z.put(b, ...ps(s0 - g * 13 * q + (b() - 0.5) * 0.4, d), {t: 'r', s: 1 + 0.3 * b()});
    stones(R, 12 + Math.floor(r() * 3), {
      gone: a => {
        const p = at(a, R),
          i = Z.iu(...p);
        return i < 0 || F.d[i] * sg < ww + 2.6;
      },
      down: a => {
        const p = l.q(...at(a, R));
        return p[1] * sg < ww + 5 ? 0.6 : 0.1;
      }
    });
    for (const [s, d, v] of [
      [2.2, 0.2, 1],
      [-1.6, -0.9, 1],
      [4.6, -1.6, 1],
      [0.4, ww + 1.6, 1],
      [-3.4, ww - 0.4, 0]
    ])
      Z.put(b, ...ps(s0 + g * s, d), {t: 'Q', v, s: 1.4 + 0.2 * b(), a: b() * 6.283});
    altar(u0, v0 - s1 * 0.6);
    {
      const p = ps(s0 - g * 2 * q, -(ww + 9.5 * q));
      if (Math.abs(p[1]) < V - 4) barrow(p[0], p[1], (r() - 0.5) * 0.5, 5.6 * q, 2.4, hB);
    }
    for (let s = 4; s < l.len - 4; s += 2.4) {
      const side = b() < 0.5 ? -1 : 1,
        p = ps(s, side * (ww + 1.2 + 1.4 * b()));
      if (Math.abs(s - s0) > 8 * q && b() < 0.5 && Z.free(...p, 0.7) && !(S.c[Z.iu(...p)] & 48))
        Z.put(w_, ...p, {t: w_() < 0.5 ? 't' : 'b', s: 0.8 + 0.3 * w_()});
    }
    Z.smooth();
    long([u0, v0], R + 3, R + 13);
    Z.over(w_, (u, v) => (l.q(u, v)[1] * sg > 16 ? 0.7 : 0), 8 + am);
    Z.done('stream', [u0, v0, R * 0.85], {}, (u, v) => Math.hypot(u - u0, v - v0) < R + 3);
  }
};
// Quarry
//   pit      an open pit cut square by square: a cart ramp down one side, ladders of steps on another, a rockfall on a third
//   hillside a bite out of a hillside in benches, fans of waste tipped down the slope in front
//   flooded  worked down to water and left; a rib of rock was never cut and makes a causeway, a ledge runs round the side
//   twin     two pits, one deeper, and the ridge left between them that carries the cart road
LAYOUTS.quarry = ['pit', 'hillside', 'flooded', 'twin'];
SCF.quarry = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'quarry'),
    kind = layOf('quarry'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.55, 1.15),
    N = W * H,
    u0 = (r() - 0.5) * U * 0.24,
    v0 = (r() - 0.5) * V * 0.16,
    b = Z.R_('stones'),
    w_ = Z.R_('green'),
    g = r() < 0.5 ? -1 : 1,
    s1 = r() < 0.5 ? -1 : 1,
    und = (x, y) => Math.round(fbm(x / 15, y / 15, sd + 3) * 2),
    // cut to depth: faces follow the grain of the rock, so the edge of every bench runs in straight lengths with square corners
    jag = (u, v, c, am) =>
      Math.round(
        (vn(Math.floor((u + v * 0.18) / 3.6) * 3.1, Math.floor((v - u * 0.12) / 3.4) * 2.7, sd + c) - 0.5) *
          2 *
          (am || 1.4)
      ),
    // how far outside a pit's rim: the ground falls away from it in one uneven swell, not in the pit's own shape
    away = (a, c, u, v) =>
      Math.hypot(Math.max(0, a), Math.max(0, c)) * (1 + 0.9 * (vn(u * 0.055, v * 0.055, sd + 761) - 0.5)),
    cutIn = (i, h) => {
      if (t[i] >= 3 && t[i] !== 4) return;
      e[i] = h;
      t[i] = 2;
      S.r[i] = 0;
      S.f[i] = 0;
      K.push(i);
    },
    // squared blocks waiting for the cart, a row of them; broken stone under a face; a crane at the lip; the masons' shed
    blocks = (u, v, du, dv, n) => {
      for (let j = 0; j < n; j++) {
        const a = u + du * j * 1.25,
          c = v + dv * j * 1.25;
        if (Z.free(a, c, 0.5))
          Z.put(b, a, c, {t: 'Q', v: 5, s: 1.05 + 0.25 * b(), a: Z.ang(du, dv) + (b() - 0.5) * 0.25});
      }
    },
    scree = () =>
      Z.each((i, u, v, x, y) => {
        if (t[i] !== 2 || S.r[i] || S.c[i] & 48 || S.f[i]) return;
        let up = 0;
        for (const [dx, dy] of D) {
          const j = i + dx + dy * W;
          if (x + dx >= 0 && x + dx < W && j >= 0 && j < N && e[j] - e[i] >= CLF) up = 1;
        }
        if (up && vn(x * 0.3, y * 0.3, sd + 763) > 0.6) S.r[i] = 1;
        else if (!up && vn(x * 0.23, y * 0.23, sd + 764) > 0.74) S.r[i] = 1;
      }),
    crane = (u, v, du, dv) => {
      const i = Z.iu(u, v);
      if (i >= 0 && t[i] < 3 && Z.free(u, v, 0.7)) Z.put(b, u, v, {t: 'Fj', s: 1, a: Z.ang(du, dv)});
    },
    shed = (u, v, du, dv) => {
      const a = Math.round(u),
        c = Math.round(v);
      return Z.house(a - 2, c - 1, a + 1, c + 1, du, dv, {k: 'store', rooms: 0});
    },
    // a tip of waste: a long tongue of broken stone, flat on top where the carts ran, steep at the nose
    tip = (u, v, an, L, w, h) => {
      const ca = Math.cos(an),
        sa = Math.sin(an),
        H0 = e[Z.iu(u, v)] ?? 1;
      Z.each((i, a, c, x, y) => {
        const p = (a - u) * ca + (c - v) * sa,
          s = Math.abs(-(a - u) * sa + (c - v) * ca) + 0.7 * Z.n(x, y, 0.3, 765);
        const W_ = w * (0.75 + 0.5 * cl(p / L, 0, 1));
        if (p < -1 || p > L + 1.5 || s > W_ + 1.4 || t[i] >= 3 || S.f[i] || S.c[i] & 48) return;
        const m = Math.min(
          p > L ? h - 2.4 * (p - L + 0.5) : h * cl((p + 1) / 3.4, 0, 1),
          s > W_ ? h - 2.6 * (s - W_ + 0.4) : h
        );
        const z = H0 + Math.round(m);
        if (z > e[i]) {
          e[i] = z;
          t[i] = 2;
          S.r[i] = hash(x, y, sd + 766) < (s > W_ || p > L ? 0.6 : 0.22) ? 1 : 0;
          K.push(i);
        }
      });
    };
  if (kind === 'pit') {
    const DP = cl(hgt(8), 8, 13),
      n = k > 0.6 ? (DP >= 12 && k > 0.85 ? 3 : 2) : 2,
      fs = Math.floor(DP / n),
      top = cl(n * fs - 6, 1, 8),
      hu = (16.5 + 2.5 * r()) * q,
      hv = (12 + 1.6 * r()) * q,
      bw = n > 2 ? 3.3 * q : 4.2 * q,
      fl = top - n * fs,
      lv = (u, v) => {
        const d = Math.min(hu - Math.abs(u - u0 + jag(0, v, 771)), hv - Math.abs(v - v0 + jag(u, 0, 772)));
        return d < 0 ? 0 : Math.min(n, 1 + Math.floor(d / bw));
      };
    Z.each((i, u, v, x, y) => {
      const L = lv(u, v);
      if (L) cutIn(i, top - L * fs);
      else {
        const d = away(Math.abs(u - u0) - hu, Math.abs(v - v0) - hv, u, v);
        e[i] = cl(top + Math.round(und(x, y) * sm(1, 6, d) - Math.max(0, top - 2) * sm(8, 24, d)), -8, 24);
        t[i] = 0;
        S.r[i] = 0;
      }
    });
    // the ramp: in at one corner, along the long side, down to the floor at the far end
    const c1 = [u0 - g * (hu + 4), v0 + s1 * (hv - bw * 0.45)],
      c2 = [u0 - g * (hu - 2), v0 + s1 * (hv - bw * 0.5)],
      c3 = [u0 + g * (hu - bw * n - 1), v0 + s1 * (hv - bw * (n > 2 ? 1.4 : 0.95))],
      c4 = [u0 + g * (hu - bw * n - 4 * q), v0 + s1 * Math.max(1, hv - bw * n - 2)];
    Z.road(
      [
        [-g * (U + 5), v0 + s1 * V * (r() - 0.3)],
        [c1[0] - g * 6, c1[1] + s1 * 3],
        c1,
        c2,
        [(c2[0] + c3[0]) / 2, (c2[1] + c3[1]) / 2],
        c3,
        c4,
        [u0, v0]
      ],
      3,
      'd',
      {g: Math.max(0.55, (n * fs) / (hu * 2)), cut: 1}
    );
    Z.steps(u0 + g * 2 * q, v0 - s1 * (hv - bw * n - 2.5), 0, -s1, 1, n);
    {
      const x = u0 + g * (hu - 1),
        y = v0 - s1 * hv * 0.35;
      Z.cut(
        [
          [x + g * 4.5, y],
          [x - g * 1, y + s1 * 0.6],
          [x - g * bw * 0.9, y - s1 * 0.6],
          [x - g * bw * n - g * 2, y + s1 * 0.4]
        ],
        3,
        {rough: 0.85, g: 1.7, cut: 0}
      );
      Z.rocks(b, x - g * bw, y, 7, 3, 1.3);
    }
    // a pillar of bad stone they worked round
    {
      const x = Math.round(u0 - g * (3 + 3 * r()) * q),
        y = Math.round(v0 - s1 * (1 + 2 * r()) * q),
        c = Z.box(x, y, k > 0.75 ? 3 : 2, 2);
      for (const i of c)
        if (!(S.c[i] & 48)) {
          e[i] = Math.min(top, fl + fs);
          t[i] = 2;
          S.r[i] = 0;
          K.push(i);
        }
    }
    Z.smooth();
    scree();
    blocks(u0 + g * 3 * q, v0 + s1 * 1.5, g, 0, 3);
    blocks(u0 - g * 6 * q, v0 - s1 * 3.2 * q, 0, -s1, 2);
    blocks(u0 + g * (hu - bw * 0.5), v0 + s1 * 2, 0, 1, 2);
    crane(u0 - g * hu * 0.35, v0 - s1 * (hv + 1.2), 0, s1);
    Z.gear(b, u0 - g * hu * 0.35 + 3, v0 - s1 * (hv + 2), [
      ['X', 0, 0, 0.9],
      ['X', 1, 0.3, 0.8],
      ['B', 0.3, -1, 0.8]
    ]);
    Z.gear(b, ...c2, [['C', -g * 8, s1 * 2.6]]);
    const sh = shed(u0 - g * (hu - 2), v0 - s1 * (hv + 5), 0, s1);
    {
      const a = [u0 - g * (hu - 2) + 0.5, v0 - s1 * (hv + 2.6)];
      Z.road([a, [u0 - g * (hu + 3), v0 - s1 * hv * 0.6], [c1[0] - g * 1, c1[1]]], 1, 't');
    }
    tip(u0 + g * (hu + 4), v0 + s1 * (hv * 0.2), Math.atan2(s1 * 0.5, g), 9 * q, 2.6, cl(hgt(3), 4, 6));
    Z.wood(w_, (u, v) => {
      const d = Math.max(Math.abs(u - u0) - hu, Math.abs(v - v0) - hv);
      return d > 5 ? 0.6 * sm(0.5, 0.66, vn(u * 0.09, v * 0.09, sd + 773)) : 0;
    });
    Z.done(
      'pit',
      [u0, v0, Math.min(hu - bw * n, hv - bw * n) + 1.4],
      {},
      (u, v) => Math.max(Math.abs(u - u0) - hu, Math.abs(v - v0) - hv) < 0
    );
  } else if (kind === 'hillside') {
    const n = 2,
      fs = cl(hgt(4), 4, 8),
      top = n * fs + 1,
      l = Z.across(r, u0, v0 - s1 * 2, V * 0.18),
      F = l.field(),
      s0 = l.q(u0, v0 - s1 * 2)[0],
      sg = l.q(u0, v0 - s1 * 30)[1] < 0 ? -1 : 1,
      hw = (17 + 3 * r()) * q,
      dp = (8.5 + 1.2 * r()) * q,
      ps = (s, d) => l.pt(s0 + s, d * sg);
    // d counts into the hill. Away from the workings the hill rises by itself; in them it has been cut back in benches
    Z.each((i, u, v, x, y) => {
      const s = F.s[i] - s0,
        d = F.d[i] * sg,
        o = und(x, y),
        nat = top * sm(-13 * q, 7 * q, d + 3 * Z.n(x, y, 0.07, 775)) + o * sm(0.2, 1, Math.abs(d) / 10);
      let h = Math.round(nat);
      const j = jag(s, 0, 776, 1.2),
        w = hw + jag(0, d, 777, 1.6) - (d > dp * 0.45 ? 3 * q : 0);
      if (Math.abs(s) < w && d > -13 * q && d < dp * 1.5 + j) {
        const h2 = d < dp * 0.45 + j ? 1 : 1 + fs;
        if (h > h2 || d > -2) h = d > -3 ? h2 : Math.min(h, Math.max(1, h2));
        if (d > -6 * q && d < dp * 1.5 + j) {
          e[i] = Math.min(24, h);
          t[i] = 2;
          S.r[i] = 0;
          K.push(i);
          return;
        }
      }
      e[i] = cl(h, -8, 24);
      t[i] = 0;
      S.r[i] = 0;
    });
    const fl = ps(0, -2.5 * q);
    // the cart road along the foot; a ramp up one end of the bench; steps by the other; a sheep path down from the top at the back
    Z.road(
      [
        [-(U + 5), ps(-hw * 1.7, -10 * q)[1]],
        ps(-hw * 1.15, -8 * q),
        ps(-hw * 0.6, -5 * q),
        fl,
        ps(hw * 0.6, -5 * q),
        ps(hw * 1.15, -9 * q),
        [U + 5, ps(hw * 1.7, -13 * q)[1]]
      ],
      2,
      'd',
      {g: 0.8}
    );
    Z.road(
      [
        ps(g * (hw * 0.35), -3 * q),
        ps(g * (hw * 0.8), dp * 0.05),
        ps(g * (hw * 0.74), dp * 0.62),
        ps(g * hw * 0.4, dp * 0.85)
      ],
      2,
      'd',
      {g: 1, cut: 1}
    );
    Z.steps(
      ...ps(-g * hw * 0.42, -1),
      ...(() => {
        const a = ps(-g * hw * 0.42, -1),
          c = ps(-g * hw * 0.42, 3),
          dx = c[0] - a[0],
          dy = c[1] - a[1];
        return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      })(),
      1,
      2
    );
    Z.cut([ps(-g * hw * 0.72, dp * 2.6), ps(-g * hw * 0.62, dp * 1.5), ps(-g * hw * 0.5, dp * 0.9)], 2, {
      rough: 0.7,
      g: 1.7
    });
    Z.road(
      [ps(-g * hw * 0.72, dp * 2.6), ps(-g * hw * 1.1, dp * 2.8), [-g * (U + 5), ps(-g * hw * 1.6, dp * 2)[1]]],
      1,
      't',
      {g: 1.2}
    );
    // waste tipped down in front, each from the end of its own barrow run
    for (const [s, L] of [
      [-hw * 0.34, 10 * q],
      [hw * 0.38, 8.5 * q]
    ]) {
      const p = ps(s, -7 * q),
        p2 = ps(s * 1.2, -17 * q);
      tip(p[0], p[1], Math.atan2(p2[1] - p[1], p2[0] - p[0]), L, 2.6 * q + 0.4, cl(hgt(3), 4, 6));
    }
    Z.smooth();
    scree();
    const f = l.tan(s0);
    blocks(...ps(-3 * q, dp * 0.1), f[2], f[3], 4);
    blocks(...ps(4 * q, -4.2 * q), f[2], f[3], 3);
    blocks(...ps(1 * q, dp * 0.95), f[2], f[3], 2);
    {
      const c = ps(g * hw * 0.12, dp * 0.45 + 1.4),
        d = ps(g * hw * 0.12, 0);
      crane(...c, d[0] - c[0], d[1] - c[1]);
    }
    for (const s of [-0.6, 0.1, 0.6]) Z.rocks(b, ...ps(hw * s, dp * 0.3), 4, 2, 1.2);
    const sp = ps(-g * hw * 0.95, -13 * q),
      dv = Math.sign(fl[1] - sp[1]) || 1;
    shed(sp[0], sp[1], 0, dv);
    Z.gear(b, ...ps(-g * hw * 0.7, -7.6 * q), [
      ['C', 0, 0],
      ['X', 2, 0.6, 0.9],
      ['B', 2.6, -0.5, 0.8]
    ]);
    Z.wood(w_, (u, v) => {
      const p = l.q(u, v),
        d = p[1] * sg;
      return d > dp * 1.5 + 3
        ? 0.75 * sm(0.42, 0.58, vn(u * 0.09, v * 0.09, sd + 778))
        : d < -24 * q
          ? 0.5 * sm(0.5, 0.62, vn(u * 0.09, v * 0.09, sd + 779))
          : 0;
    });
    Z.done('hillside', [...ps(0, dp * 0.12), 5 * q], {}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[0] - s0) < hw && p[1] * sg > -12 * q && p[1] * sg < dp * 1.6;
    });
  } else if (kind === 'flooded') {
    const fs = cl(hgt(4), 4, 7),
      top = cl(fs * 2, 8, 13),
      hu = (18 + 2.5 * r()) * q,
      hv = (12.5 + 1.5 * r()) * q,
      wl = -1,
      an = 0,
      dd = (u, v) => Math.min(hu - Math.abs(u - u0 + jag(0, v, 781, 1.8)), hv - Math.abs(v - v0 + jag(u, 0, 782, 1.8))),
      bw = 3.4 * q;
    Z.each((i, u, v, x, y) => {
      const d = dd(u, v);
      if (d >= bw + (vn(u * 0.14, v * 0.14, sd + 783) > 0.55 ? 2 : 0)) {
        e[i] = wl;
        t[i] = 3;
        S.r[i] = 0;
        S.f[i] = 0;
        K.push(i);
      } else if (d >= 0) cutIn(i, Math.max(1, top - fs));
      else {
        const o = away(Math.abs(u - u0) - hu, Math.abs(v - v0) - hv, u, v);
        e[i] = cl(top + Math.round(und(x, y) * sm(1, 6, o) - (top - 2) * sm(4, 26, o)), -8, 24);
        t[i] = 0;
        S.r[i] = 0;
      }
    });
    // (no slots one square wide in the water's edge)
    for (let q = 0; q < 3; q++) {
      const w0 = t.slice();
      for (let i = W + 1; i < N - W - 1; i++) {
        if (w0[i] !== 3 && !(w0[i] === 2 && e[i] === Math.max(1, top - fs))) continue;
        let c = 0;
        for (let b2 = -1; b2 <= 1; b2++)
          for (let a2 = -1; a2 <= 1; a2++) if ((a2 || b2) && w0[i + a2 + b2 * W] === 3) c++;
        if (w0[i] === 3 && c < 4) {
          t[i] = 2;
          e[i] = Math.max(1, top - fs);
        } else if (w0[i] === 2 && c > 4) {
          t[i] = 3;
          e[i] = wl;
        }
      }
    }
    // the rib: from the ledge on one side to the ledge on the other, bent, notched once where it has crumbled away to stones
    const lh = Math.max(1, top - fs),
      ru = u0 + g * 2 * q,
      rb = [
        [ru - g * 1, v0 - hv + bw * 0.6],
        [ru + g * 2.5 * q, v0 - hv * 0.3],
        [ru - g * 1.5 * q, v0 + hv * 0.25],
        [ru + g * 1, v0 + hv - bw * 0.6]
      ],
      rl = Z.line(rb, 6),
      rF = rl.field(),
      mid = Z.iu(u0 - g * 1 * q, v0),
      nt = rl.len * (0.68 + 0.1 * r());
    Z.each((i, u, v, x, y) => {
      if (t[i] !== 3) return;
      const d = Math.abs(rF.d[i]) + 0.5 * Z.n(x, y, 0.4, 784),
        s = rF.s[i],
        c = Math.hypot((u - ru) / 1.25, v - v0);
      if (c < 4.3 * q || d < 1.5) {
        const nk = Math.abs(s - nt) < 1.6 && c > 4.3 * q;
        e[i] = nk
          ? 0
          : c < 4.3 * q
            ? 1
            : Math.max(1, Math.round(1 + (lh - 1) * sm(rl.len * 0.36, rl.len * 0.5 - 1.5, Math.abs(s - rl.len * 0.5))));
        t[i] = 2;
        S.r[i] = nk ? 1 : 0;
        if (nk && hash(x, y, sd + 785) < 0.4) {
          t[i] = 3;
          e[i] = wl;
        }
        K.push(i);
      }
    });
    // a cart ramp down to the ledge at one end, steps on the far side, and a slope of fallen rock into the shallows
    Z.road(
      [
        [-g * (U + 5), v0 + s1 * V * (0.2 + 0.4 * r())],
        [u0 - g * (hu + 9), v0 + s1 * hv * 0.7],
        [u0 - g * (hu + 1), v0 + s1 * (hv - bw * 0.6)],
        [u0 - g * (hu - 9 * q), v0 + s1 * (hv - bw * 0.55)]
      ],
      2,
      'd',
      {g: 0.75, cut: 1}
    );
    Z.steps(u0 + g * (hu * 0.72), v0 - s1 * (hv - bw - 0.2), 0, -s1, 2, 1);
    {
      const x = u0 + g * (hu + 3.4),
        y = v0 + s1 * hv * 0.3;
      Z.cut(
        [
          [x, y],
          [x - g * 4, y],
          [x - g * (bw + 4.6), y - s1 * 0.5]
        ],
        3,
        {rough: 0.8, g: 1.5}
      );
      Z.blob(
        x - g * (bw + 5.5),
        y,
        2.8,
        2.3,
        0,
        786,
        i => {
          if (t[i] === 3) {
            t[i] = 1;
            e[i] = 0;
            S.r[i] = 1;
          }
        },
        0.6
      );
      Z.rocks(b, x - g * (bw + 3), y, 6, 3, 1.3);
    }
    // from the ledge down to the island in the middle there is a sunk raft and stepping blocks on the third side
    for (let j = 0; j < Math.ceil(hu - bw - 5 * q); j++) {
      const x = ru - g * (4.6 * q + 1.1 * j),
        i = Z.iu(x, v0 + s1 * 1);
      if (i >= 0 && t[i] === 3)
        Z.put(b, x + (b() - 0.5) * 0.3, v0 + s1 * 1 + (b() - 0.5) * 0.5, {t: 'r', s: 1.05 + 0.35 * b()});
    }
    {
      const x = u0 - g * (hu - bw * 0.55),
        y = v0 + s1 * 1;
      if (lh >= CLF) Z.steps(x - g * 0 + g * 3, y, -g, 0, 1, 1);
    }
    Z.smooth();
    scree();
    blocks(ru - g * 1, v0 - 1, g, 0.2, 3);
    crane(u0 - g * hu * 0.2, v0 - s1 * (hv + 1.3), 0, s1);
    Z.gear(b, u0 - g * hu * 0.2 + 3, v0 - s1 * (hv + 2.2), [
      ['X', 0, 0, 0.9],
      ['B', 1, 0.4, 0.8],
      ['C', -6, -0.6]
    ]);
    blocks(u0 + g * hu * 0.3, v0 + s1 * (hv - 1.2), g, 0, 3);
    shed(u0 - g * hu * 0.6, v0 - s1 * (hv + 4.4), 0, s1);
    Z.each((i, u, v, x, y) => {
      if (
        t[i] === 3 &&
        !S.r[i] &&
        vn(x * 0.2, y * 0.2, sd + 787) > 0.66 &&
        D.some(([dx, dy]) => {
          const j = i + dx + dy * W;
          return j >= 0 && j < N && t[j] === 2 && e[j] < 2;
        })
      )
        S.r[i] = 7;
    });
    tip(u0 + g * hu * 0.2, v0 - s1 * (hv + 5), Math.atan2(-s1, g * 0.7), 8 * q, 2.5, cl(hgt(3), 4, 6));
    Z.wood(w_, (u, v) => {
      const o = Math.max(Math.abs(u - u0) - hu, Math.abs(v - v0) - hv);
      return o > 3 ? 0.75 * sm(0.42, 0.6, vn(u * 0.1, v * 0.1, sd + 788)) : 0;
    });
    Z.done('flooded', [ru, v0, 3.9 * q], {}, (u, v) => dd(u, v) >= 0);
  } else {
    const fs = cl(hgt(4), 4, 7),
      top = cl(fs * 2 - 5, 2, 8),
      wu = (11.5 + 1.5 * r()) * q,
      hv = (12 + 1.8 * r()) * q,
      rw = 2.6,
      A = u0 - g * (wu + rw + 0.5),
      B = u0 + g * (wu * 0.92 + rw + 0.5),
      bw = 3.6 * q,
      dA = (u, v) =>
        Math.min(
          wu - Math.abs(u - A + jag(0, v, 791, (u - A) * g > wu * 0.4 ? 0 : 1.6)),
          hv - Math.abs(v - v0 + jag(u, 0, 792))
        ),
      dB = (u, v) =>
        Math.min(
          wu * 0.92 - Math.abs(u - B + jag(0, v, 793, (u - B) * g < -wu * 0.4 ? 0 : 1.6)),
          hv * 0.84 - Math.abs(v - v0 - s1 * 2 + jag(u, 0, 794))
        );
    // the first pit goes down in two benches; the second was only begun
    Z.each((i, u, v, x, y) => {
      const a = dA(u, v),
        c = dB(u, v);
      if (a >= 0) cutIn(i, a < bw ? top - fs : top - fs * 2);
      else if (c >= 0) cutIn(i, top - fs);
      else {
        const o = Math.min(
          away(Math.abs(u - A) - wu, Math.abs(v - v0) - hv, u, v),
          away(Math.abs(u - B) - wu, Math.abs(v - v0) - hv, u, v)
        );
        e[i] = cl(
          top + Math.round((Math.abs(u - u0) < rw + 3 ? 0 : und(x, y) * sm(1, 6, o)) - (top - 2) * sm(7, 22, o)),
          -8,
          24
        );
        t[i] = 0;
        S.r[i] = 0;
      }
    });
    // the road along the ridge, a slip in its flank where the ridge is going; ramps into each pit; a cut through the ridge at floor level
    const y0 = v0 - s1 * (hv + 4),
      rx = u0;
    Z.road(
      [
        [rx + (r() - 0.5) * 24, -s1 * (V + 5)],
        [rx, y0],
        [rx, v0],
        [rx, v0 + s1 * (hv + 4)],
        [rx - g * (4 + 14 * r()), s1 * (V + 5)]
      ],
      2,
      'd',
      {g: 0.7}
    );
    Z.road(
      [
        [rx, v0 + s1 * (hv + 3.4)],
        [A + g * wu * 0.4, v0 + s1 * (hv + 2)],
        [A - g * (wu - 2), v0 + s1 * (hv - 1)],
        [A - g * (wu - bw * 0.6), v0 + s1 * hv * 0.2],
        [A - g * (wu - bw * 0.8), v0 - s1 * hv * 0.45],
        [A - g * wu * 0.2, v0 - s1 * (hv - bw - 2.6)]
      ],
      2,
      'd',
      {g: Math.max(0.6, (fs * 2) / (hv * 2.2)), cut: 1}
    );
    Z.road(
      [
        [rx, y0 + s1 * 1],
        [B - g * wu * 0.2, v0 - s1 * (hv + 0.5)],
        [B + g * wu * 0.45, v0 - s1 * (hv * 0.5)],
        [B + g * 1, v0 + s1 * 1]
      ],
      2,
      'd',
      {g: 0.8, cut: 1}
    );
    Z.steps(A + g * 2 * q, v0 + s1 * (hv - bw - 2.6), 0, s1, 1, 2);
    {
      const y = v0 + s1 * (2 + 2 * r()) * q;
      Z.cut(
        [
          [rx - g * (rw + bw + 2.6), y + s1 * 1],
          [rx - g * (rw + 1), y],
          [rx - g * 0.6, y]
        ],
        3,
        {rough: 0.85, g: 1.8}
      );
      Z.rocks(b, rx - g * (rw + bw * 0.6), y, 6, 2.6, 1.3);
      Z.steps(rx + g * (rw + 3.4), v0 - s1 * 2.5 * q, -g, 0, 1, 1);
    }
    Z.smooth();
    scree();
    blocks(A, v0 - s1 * 1, g, 0, 4);
    blocks(B + g * 2, v0 + s1 * 4 * q, 0, s1, 3);
    blocks(rx + 1.7, v0 - 4 * q, 0, 1, 2);
    crane(rx - g * 1.9, v0 - s1 * 3.4 * q, -g, 0);
    Z.gear(b, A - g * 3 * q, v0 + s1 * 2 * q, [
      ['X', 0, 0, 0.9],
      ['B', 1, 0.5, 0.8]
    ]);
    Z.gear(b, rx + g * 2.4, y0 - s1 * 3, [
      ['C', 0, 0],
      ['X', 2.4, 0.4, 0.9]
    ]);
    shed(rx + g * 6, y0 - s1 * 5, 0, s1);
    tip(A - g * (wu + 3), v0 - s1 * hv * 0.4, Math.atan2(-s1 * 0.4, -g), 8 * q, 2.5, cl(hgt(3), 4, 6));
    tip(B + g * (wu + 3), v0 + s1 * hv * 0.2, Math.atan2(s1 * 0.5, g), 8 * q, 2.5, cl(hgt(3), 4, 6));
    {
      const c = Z.box(Math.round(B - g * 3 * q), Math.round(v0 + s1 * 2), 2, 2);
      for (const i of c)
        if (!(S.c[i] & 48)) {
          e[i] = top;
          t[i] = 2;
          S.r[i] = 0;
          K.push(i);
        }
    }
    Z.wood(w_, (u, v) => {
      const o = Math.min(
        Math.max(Math.abs(u - A) - wu, Math.abs(v - v0) - hv),
        Math.max(Math.abs(u - B) - wu, Math.abs(v - v0) - hv)
      );
      return o > 5 ? 0.6 * sm(0.48, 0.64, vn(u * 0.09, v * 0.09, sd + 795)) : 0;
    });
    Z.done(
      'twin',
      [A + g * 1, v0, Math.min(wu, hv) - bw - 1],
      {},
      (u, v) => dA(u, v) >= 0 || dB(u, v) >= 0 || (Math.abs(u - u0) < rw + 1 && Math.abs(v - v0) < hv)
    );
  }
};
// Boneyard: one enormous beast, or many large ones, dead a long time in dry country
//   basin     it fell from the sky or off the rim: a hollow with a raised rim, broken where the body came through
//   wash      it lies across a dry gully, and its spine, packed with blown earth, is a bridge
//   cliff     a bluff has worn back from round it: the skull juts from the face, the ribs arch over a way in underneath
//   waterhole a muddy pool where smaller beasts died in dry years, and the den of what still hunts there
LAYOUTS.bones = ['basin', 'wash', 'cliff', 'waterhole'];
SCF.bones = (RG, sd, am) => {
  LAY.open = 1;
  const Z = bKit(RG, sd, 'bones'),
    kind = layOf('bones'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.6, 1.15),
    N = W * H,
    u0 = (r() - 0.5) * U * 0.3,
    v0 = (r() - 0.5) * V * 0.2,
    b = Z.R_('bones'),
    w_ = Z.R_('green'),
    g = r() < 0.5 ? -1 : 1,
    s1 = r() < 0.5 ? -1 : 1,
    und = (x, y) => Math.round(fbm(x / 15, y / 15, sd + 3) * 2.2),
    adiff = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))),
    ang2 = (du, dv) => Z.ang(du, dv) + Math.PI / 2, // a thing drawn head up (-y) turned to face (du,dv)
    dust = () =>
      Z.each((i, u, v, x, y) => {
        if (t[i] === 0 && vn(x * 0.13, y * 0.13, sd + 801) > 0.6) t[i] = 1;
      }),
    spine = (pts, s, o) => {
      const l = Z.line(pts, 6),
        n = Math.floor(l.len / (0.92 * s));
      for (let j = 0; j <= n; j++) {
        const d = j * 0.92 * s,
          [u, v, tu, tv] = l.tan(Math.min(l.len, d)),
          z = s * (o && o.taper ? 1 - (0.62 * j) / n : 1);
        if (o && o.skip && o.skip(d)) continue;
        if (Z.iu(u, v) >= 0)
          Z.put(b, u, v, {t: 'O', v: 1, s: z * 1.02, a: Z.ang(tu, tv) - Math.PI / 2 + (b() - 0.5) * 0.12});
      }
      return l;
    },
    leg = (u, v, a, s) => {
      if (Z.iu(u, v) >= 0) Z.put(b, u, v, {t: 'O', v: 2, s, a: Z.ang(Math.cos(a), Math.sin(a)) + Math.PI / 2});
    },
    small = (u, v, n, R) => {
      for (let j = 0; j < n; j++) {
        const a = b() * 6.283,
          d = R * Math.sqrt(b()),
          x = u + Math.cos(a) * d,
          y = v + Math.sin(a) * d;
        if (Z.free(x, y, 0.4)) Z.put(b, x, y, {t: 'O', s: 0.8 + 0.45 * b(), a: b() * 6});
      }
    },
    // a whole beast lying along (du,dv): skull, neck, ribcage, tail, and what is left of its legs
    beast = (u, v, a, s, o) => {
      o = o || {};
      const c = Math.cos(a),
        d = Math.sin(a),
        P = (p, w) => [u + c * p - d * w, v + d * p + c * w];
      Z.put(b, u, v, {t: 'R', s, a: ang2(c, d), br: o.br ? 1 : 0});
      const nk = o.neck || 1.6;
      spine(
        [P(2.1 * s, 0), P((2.1 + nk * 0.5) * s, 0.35 * s * (o.bend || 1)), P((2.1 + nk) * s, 0.3 * s * (o.bend || 1))],
        s * 0.55
      );
      if (o.skull !== 0)
        Z.put(b, ...P((3.05 + nk) * s, 0.25 * s * (o.bend || 1)), {
          t: 'K',
          s: s * 0.95,
          a: ang2(c, d) + (b() - 0.5) * 0.5
        });
      const tl = o.tail || 3.4;
      spine(
        [
          P(-2.2 * s, 0),
          P(-(2.2 + tl * 0.4) * s, -0.5 * s * (o.bend || 1)),
          P(-(2.2 + tl) * s, 0.9 * s * (o.bend || 1))
        ],
        s * 0.6,
        {taper: 1}
      );
      for (const [p, w, z] of [
        [1.7, 2.5, 0.5],
        [1.3, -2.7, -0.6],
        [-1.9, 2.3, 2.4],
        [-2.2, -2.2, -2.6]
      ])
        if (b() < 0.85) leg(...P(p * s, w * s), a + z + (b() - 0.5) * 0.6, s * 0.95);
    },
    // a thornbrake or a field of broken stone on one side: the way nobody takes
    brake = (cu, cv, a, d0, d1, w) => {
      Z.each((i, u, v, x, y) => {
        const d = Math.hypot(u - cu, v - cv);
        if (
          d < d0 ||
          d > d1 ||
          adiff(Math.atan2(v - cv, u - cu), a) > w * (0.8 + 0.4 * vn(x * 0.1, y * 0.1, sd + 838)) ||
          t[i] >= 3 ||
          S.c[i] & 48 ||
          S.f[i]
        )
          return;
        const n = vn(x * 0.24, y * 0.24, sd + 839);
        if (n > 0.4) S.r[i] = n > 0.62 ? 1 : 5;
      });
      for (let j = 0; j < 16; j++) {
        const z = a + (w_() * 2 - 1) * w * 0.9,
          d = d0 + (d1 - d0) * w_(),
          p = [cu + Math.cos(z) * d, cv + Math.sin(z) * d];
        if (Z.free(...p, 0.8) && !(S.c[Z.iu(...p)] & 48))
          w_() < 0.55
            ? Z.put(w_, ...p, {t: w_() < 0.5 ? 'b' : 'k', s: 0.8 + 0.4 * w_()})
            : Z.rocks(w_, ...p, 3, 1.8, 1.3);
      }
    },
    ribs = (u, v, n) => {
      for (let j = 0; j < n; j++) {
        for (let q2 = 0; q2 < 30; q2++) {
          const a = b() * 6.283,
            d = (13 + 9 * b()) * q,
            x = u + Math.cos(a) * d,
            y = v + Math.sin(a) * d * 0.8;
          if (!Z.free(x, y, 2.2) || t[Z.iu(x, y)] >= 3 || S.c[Z.iu(x, y)] & 48) continue;
          b() < 0.7
            ? Z.put(b, x, y, {t: 'R', s: 0.75 + 0.25 * b(), a: b() * 6.283, br: 1})
            : Z.put(b, x, y, {t: 'K', s: 0.75 + 0.25 * b(), a: b() * 6.283});
          small(x, y, 2, 3.4);
          break;
        }
      }
    };
  if (kind === 'basin') {
    const R = (12.5 + 1.8 * r()) * q,
      a0 = r() * 6.283,
      a1 = a0 + Math.PI * (0.62 + 0.2 * r()),
      a2 = a0 - Math.PI * (0.55 + 0.2 * r()),
      h = cl(hgt(3), 3, 6),
      dp = cl(hgt(2), 2, 4),
      sq = 0.82;
    Z.each((i, u, v, x, y) => {
      const p = u - u0,
        o = (v - v0) / sq,
        D = Math.hypot(p, o) * (1 + 0.2 * (vn(x * 0.13, y * 0.13, sd + 802) - 0.5)),
        a = Math.atan2(o, p),
        d = D - R,
        w = Math.min((adiff(a, a0) * D) / 3.4);
      let z = und(x, y) * sm(2, 9, d);
      // inside, a long slope to a hollow floor; the rim thrown up round it, sheer within, sloping away outside; gone where the beast came in
      const rim =
        w < 1
          ? 0
          : h * Math.min(1, (w - 1) * 1.5) * (0.8 + 0.4 * vn(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, sd + 803));
      if (d < 0) {
        z = -dp * sm(0, -R * 0.5, d) + (d > -1.4 && rim > 0 ? 0 : 0);
        t[i] = vn(x * 0.24, y * 0.24, sd + 804) > 0.68 ? 2 : 1;
        if (hash(x, y, sd + 805) < 0.05) S.r[i] = 1;
        K.push(i);
      } else if (d < 9) {
        z = Math.max(z * 0.4, rim * (d < 2.8 ? 1 : 1 - (d - 2.8) / 6));
        if (d < 4) K.push(i);
        t[i] = vn(x * 0.2, y * 0.2, sd + 806) > 0.62 ? 1 : 0;
      } else t[i] = 0;
      e[i] = cl(Math.round(z), -8, 24);
      if (d >= 0) S.r[i] = 0;
    });
    const at = (a, d) => [u0 + Math.cos(a) * d, v0 + Math.sin(a) * d * sq];
    Z.road(
      [at(a0, 2), at(a0, R), at(a0, R + 6), [Math.cos(a0) * (U + 8) * 1.25, Math.sin(a0) * (V + 8) * 1.25]],
      2,
      't',
      {bank: 0}
    );
    // a gully worn by rain through one side, and the slope where the rim has crumbled on another
    Z.cut([at(a1, R + 8), at(a1 + 0.1, R + 3), at(a1 - 0.08, R - 0.5), at(a1, R - 4.5)], 2, {rough: 0.4, g: 1.5});
    Z.cut([at(a2, R + 7), at(a2 - 0.1, R + 2.4), at(a2, R - 3.6)], 3, {rough: 0.8, g: 1.6});
    Z.rocks(b, ...at(a2, R - 2.5), 6, 3, 1.3);
    // the furrow it made: earth pushed up on both sides of the body
    const ba = a0 + Math.PI + (r() - 0.5) * 0.7,
      s = (1.75 + 0.3 * r()) * cl(q, 0.7, 1);
    beast(u0 - Math.cos(ba) * 1.2 * s, v0 - Math.sin(ba) * 1.2 * s * sq, ba, s, {bend: r() < 0.5 ? 1 : -1, tail: 3.2});
    for (const w of [-1, 1]) {
      const c = [u0 + Math.cos(ba + w * 1.571) * (3.9 * s), v0 + Math.sin(ba + w * 1.571) * (3.7 * s)];
      Z.each((i, u, v, x, y) => {
        const p = (u - c[0]) * Math.cos(ba) + (v - c[1]) * Math.sin(ba),
          o = -(u - c[0]) * Math.sin(ba) + (v - c[1]) * Math.cos(ba);
        if (Math.abs(p) < 3.6 * s && Math.abs(o) < 1.3 + 0.6 * Z.n(x, y, 0.4, 807) && !(S.c[i] & 48))
          e[i] += Math.abs(p) < 2.2 * s ? 2 : 1;
      });
    }
    Z.smooth();
    small(u0, v0, 7 + am, R * 0.8);
    ribs(u0, v0, 2 + (am > 3 ? 1 : 0));
    for (const a of [0.5, 1.2, 1.9, 2.6, 3.3, 4, 4.6, 5.5])
      Z.rocks(b, ...at(a + a0, R + (b() < 0.5 ? 2 : -2.5) + 1.5 * b()), 3, 1.8, 1.35);
    for (const w of [-1, 1]) for (const f of [3, 9]) Z.rocks(b, ...at(a0 + (w * 4) / (R + f), R + f), 3, 1.5, 1.35);
    brake(u0, v0, (a1 + a2) / 2 + (Math.cos((a1 + a2) / 2 - a0) > 0 ? Math.PI : 0), R + 3, R + 13 * q, 0.62);
    dust();
    Z.done('basin', [u0, v0, R * 0.5], {}, (u, v) => Math.hypot(u - u0, (v - v0) / sq) < R + 4);
  } else if (kind === 'wash') {
    const dp = cl(hgt(4), 4, 7),
      l = Z.across(r, u0, v0, V * 0.26, {form: r() < 0.5 ? 'ess' : 'bow'}),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      top = 2,
      fl = top - dp,
      wd = (3.2 + 0.8 * r()) * cl(q, 0.8, 1),
      wf = s => wd * (0.72 + 0.62 * vn(s * 0.075, 4, sd + 811)),
      s = (1.7 + 0.3 * r()) * cl(q, 0.7, 1);
    Z.each((i, u, v, x, y) => {
      const d = Math.abs(F.d[i]) + 0.5 * Z.n(x, y, 0.4, 812),
        w = wf(F.s[i]);
      if (d < w) {
        e[i] = fl;
        t[i] = vn(x * 0.2, y * 0.2, sd + 813) > 0.64 ? 0 : 1;
        S.r[i] = hash(x, y, sd + 814) < 0.06 ? 1 : 0;
        K.push(i);
      } else {
        const lg = d < w + 2.4 && vn(F.s[i] * 0.09, F.d[i] > 0 ? 2 : 9, sd + 815) > 0.64;
        e[i] = lg ? fl + Math.ceil(dp / 2) : cl(top + Math.round(und(x, y) * sm(2, 8, d - w)), -8, 24);
        t[i] = 0;
        S.r[i] = 0;
        if (lg) K.push(i);
      }
    });
    const [cu, cv, tu, tv] = l.tan(s0),
      nu = -tv,
      nv = tu,
      bk = s => wf(s),
      P = (p, o) => [cu + nu * p + tu * (o || 0), cv + nv * p + tv * (o || 0)],
      w0 = wf(s0);
    // the spine and the earth packed into it: two squares wide, a gap where it has parted
    const L = w0 + 1.8,
      ms = b() < 0.6;
    Z.each((i, u, v, x, y) => {
      const p = (u - cu) * nu + (v - cv) * nv,
        o = (u - cu) * tu + (v - cv) * tv;
      if (Math.abs(p) < L && Math.abs(o) < 1.25) {
        const m = ms && Math.abs(p - 1.2) < 0.75 && p * g < 99;
        e[i] = m ? top - 2 : top;
        t[i] = 1;
        S.r[i] = m ? 1 : 0;
        K.push(i);
      }
    });
    for (const f of [-1, 1])
      Z.road(
        [
          P(f * (L - 0.5), 0),
          P(f * (L + 2), f * 2.4 * s),
          P(f * (L + 4.6 * s), f * 3.2 * s),
          P(f * (L + 9 * s), f * 1.4 * s)
        ],
        1,
        't',
        {bank: 0}
      );
    spine([P(-L - 1, 0), P(0, 0.2), P(L + 1, -0.1)], s * 0.9);
    // ribcage on one bank, skull on the other bank or lying down in the bed
    const rc = P(-g * (L + 1 + 2.2 * s), 0);
    Z.put(b, ...rc, {t: 'R', s, a: ang2(nu * g, nv * g)});
    spine(
      [P(-g * (L + 1 + 4.5 * s), 0), P(-g * (L + 1 + 6.6 * s), s * 1), P(-g * (L + 1 + 8 * s), s * 2.6)],
      s * 0.62,
      {taper: 1}
    );
    const sk = P(g * (L + 1 + 1.6 * s), 0.5);
    Z.put(b, ...sk, {t: 'K', s: s * 1.05, a: ang2(nu * g, nv * g) + (b() - 0.5) * 0.4});
    for (const [p, o, z] of [
      [-g * (L + 1), 3 * s, 0.4],
      [-g * (L + 4 * s), -2.9 * s, 1.9],
      [-g * (L + 1 + 4.4 * s), 2.6 * s, 2.6],
      [g * (L - 3), -3.4, 1.2]
    ])
      leg(...P(p, o), Math.atan2(nv, nu) + z, s);
    // down into the bed: a cart track that dips through it, a side gully on each bank, never opposite each other
    const f0 = s0 + g * (16 + 4 * r()) * q,
      fp = o => l.pt(f0, o),
      fw = wf(f0);
    Z.road(
      [
        [l.pt(f0, 0)[0] + (r() - 0.5) * 16, -(V + 5)],
        fp(-(fw + 7)),
        fp(-fw + 0.6),
        fp(fw - 0.6),
        fp(fw + 7),
        [l.pt(f0, 0)[0] + (r() - 0.5) * 16, V + 5]
      ].map((p, j, A) => p),
      2,
      't',
      {g: 0.95, cut: 1}
    );
    for (const [ds, sd2] of [
      [-g * 9 * q, 1],
      [g * 7.4 * q, -1],
      [-g * 22 * q, -1]
    ]) {
      const S0 = s0 + ds,
        w = wf(S0);
      Z.cut(
        [l.pt(S0 - 2, sd2 * (w + dp * 0.9 + 3)), l.pt(S0 - 0.6, sd2 * (w + 1.8)), l.pt(S0 + 1, sd2 * (w - 1.4))],
        2,
        {rough: 0.4, g: 1.5}
      );
    }
    for (let s2 = 5; s2 < l.len - 5; s2 += 7 + 3 * b())
      for (const o of [-1, 1]) {
        const p = l.pt(s2 + (b() - 0.5) * 4, o * (wf(s2) + 2 + 4 * b())),
          i = Z.iu(...p);
        if (i < 0 || !Z.free(...p, 0.9) || S.c[i] & 48) continue;
        b() < 0.5 ? Z.rocks(b, ...p, 3, 1.5, 1.35) : Z.put(w_, ...p, {t: w_() < 0.5 ? 'k' : 'b', s: 0.95 + 0.3 * w_()});
      }
    for (let j = 0; j < 13; j++) {
      const p = l.pt(6 + b() * (l.len - 12), (b() - 0.5) * wd * 1.2),
        i = Z.iu(...p);
      if (i >= 0 && Z.free(...p, 0.8)) b() < 0.6 ? Z.rocks(b, ...p, 3, 1.4, 1.3) : Z.put(b, ...p, {t: 'k', s: 0.8});
    }
    for (let j = 0; j < 10; j++) {
      const p = P((j % 2 ? 1 : -1) * (L + 1.5 + 8 * b()), (j < 5 ? -1 : 1) * (3.6 + 7 * b()));
      if (Z.iu(...p) >= 0 && Z.free(...p, 1.1) && !(S.c[Z.iu(...p)] & 48))
        b() < 0.6 ? Z.rocks(b, ...p, 3, 1.6, 1.4) : Z.put(w_, ...p, {t: w_() < 0.5 ? 'k' : 'b', s: 1 + 0.3 * w_()});
    }
    Z.smooth();
    small(...rc, 5 + am, 6);
    small(...P(0, 5), 4, 4);
    ribs(cu, cv, 1 + (am > 3 ? 1 : 0));
    brake(cu, cv, Math.atan2(nv * g, nu * g) - g * 0.75, 9 * q, 24 * q, 0.5);
    dust();
    Z.done('wash', [cu, cv, Math.min(5.5 * q, L + 1)], {}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[1]) < wd * 1.4 || Math.hypot(u - cu, v - cv) < 9;
    });
  } else if (kind === 'cliff') {
    const h = cl(hgt(5), 5, 10),
      l = Z.across(r, u0, v0 - s1 * 2, V * 0.2),
      F = l.field(),
      s0 = l.q(u0, v0 - s1 * 2)[0],
      sg = l.q(u0, v0 - s1 * 30)[1] < 0 ? -1 : 1,
      ps = (s, d) => l.pt(s0 + s, d * sg),
      s = (1.8 + 0.25 * r()) * cl(q, 0.7, 1),
      hd = (9.5 + 1.5 * r()) * q,
      led = Math.ceil(h / 2);
    // d counts into the bluff. A ledge runs along part of the face, a slot under the ribs leads to a hollow the wind has scooped out
    Z.each((i, u, v, x, y) => {
      const d = F.d[i] * sg + 1 * Z.n(x, y, 0.22, 821),
        S0 = F.s[i] - s0;
      let z = und(x, y) * sm(1, 8, Math.abs(d));
      t[i] = 0;
      S.r[i] = 0;
      if (d > 0) {
        z = h + z;
        const lg = S0 * g > 5 * q && S0 * g < 21 * q && d < 2.6 + 1.2 * vn(S0 * 0.1, 3, sd + 822);
        if (lg) {
          z = led;
          K.push(i);
        }
        if (d < 2) t[i] = 2;
      } else if (d > -3) t[i] = 1;
      e[i] = cl(Math.round(z), -8, 24);
    });
    const den = ps(0, hd),
      dv = p => l.pt(s0, p * sg);
    Z.blob(
      ...den,
      5.6 * q,
      4.4 * q,
      0,
      823,
      i => {
        e[i] = 0;
        t[i] = 1;
        S.r[i] = 0;
        K.push(i);
      },
      0.35
    );
    Z.cut([dv(-2), dv(2), dv(hd)], 3, {rough: 0.12, g: 0.6, h0: 0, h1: 0});
    Z.each((i, u, v) => {
      const p = l.q(u, v),
        d = p[1] * sg;
      if (Math.abs(p[0] - s0) < 1.6 && d > -2 && d < hd) {
        e[i] = 0;
        t[i] = 1;
        K.push(i);
      }
    });
    // ribs over the slot, the skull thrust out of the face beside the way in, the tail lost in the rock
    const [cu, cv, tu, tv] = l.tan(s0),
      nu = -tv * sg,
      nv = tu * sg;
    Z.put(b, ...ps(0, hd * 0.36), {t: 'R', s: s * 0.86, a: ang2(-nu, -nv), hi: 1});
    Z.put(b, ...ps(-g * 0.4, -3.4 * s * 0.8), {t: 'K', s: s * 1.15, a: ang2(-nu, -nv) + (b() - 0.5) * 0.35});
    spine([ps(0, hd * 0.36 + 1.8 * s), ps(g * 1, hd + 1), ps(g * 3 * q, hd + 3.4 * q)], s * 0.55, {taper: 1});
    for (const [S1, d, z] of [
      [-5, -2.6, 0.3],
      [4.4, -4.2, 2],
      [6.5, -1.8, 1.1]
    ])
      leg(...ps(S1 * s * 0.8, d), Math.atan2(tv, tu) + z, s * 0.95);
    // up: a chimney at the back of the hollow, a long gully at one end, the ledge from the other end up to the top
    Z.cut([ps(-g * 3 * q, hd + 1), ps(-g * 5 * q, hd + 4.4 * q), ps(-g * 7 * q, hd + 7.6 * q + h * 0.3)], 2, {
      rough: 0.6,
      g: 1.8
    });
    Z.cut([ps(-g * 17 * q, -3.5), ps(-g * 16 * q, 1.5), ps(-g * 13 * q, 6 * q), ps(-g * 11 * q, 8.5 * q)], 2, {
      rough: 0.4,
      g: 1.3
    });
    Z.cut([ps(g * 22 * q, -3), ps(g * 20.4 * q, 0.6), ps(g * 17 * q, 1.4)], 2, {rough: 0.4, g: 1.4});
    Z.cut([ps(g * 9 * q, 1.4), ps(g * 7 * q, 2.6), ps(g * 6.4 * q, 6 * q)], 2, {rough: 0.5, g: 1.7});
    Z.road(
      [
        [-g * (U + 5), ps(-g * 28 * q, -14 * q)[1]],
        ps(-g * 13 * q, -9 * q),
        ps(0, -7 * q - 2),
        ps(g * 13 * q, -10 * q),
        [g * (U + 5), ps(g * 28 * q, -8 * q)[1]]
      ],
      1,
      't',
      {bank: 0}
    );
    Z.road([ps(-g * 11 * q, 9 * q), ps(-g * 12 * q, 14 * q), [-g * U * 0.5, -s1 * (V + 5)]], 1, 't', {bank: 0});
    Z.smooth();
    for (let j = 0; j < 14; j++) {
      const S1 = (b() * 2 - 1) * 20 * q,
        p = ps(S1, j % 2 ? -1.8 - 2.4 * b() : -6 - 7 * b());
      if (Math.abs(S1) > 3.4 && Z.iu(...p) >= 0 && !(S.c[Z.iu(...p)] & 48)) Z.rocks(b, ...p, 4, 2, 1.35);
    }
    small(...den, 5 + am, 4 * q);
    small(...ps(0, -6 * q), 6, 6 * q);
    ribs(...ps(0, -10 * q), 2);
    brake(...ps(0, -2), Math.atan2(-nv * 0 + tv * g - nv * 0.7, tu * g - nu * 0.7), 8 * q, 25 * q, 0.42);
    dust();
    Z.done('cliff', [...ps(0, -1.5), 4.6 * q], {}, (u, v) => {
      const p = l.q(u, v),
        d = p[1] * sg;
      return Math.abs(p[0] - s0) < 22 * q && d > -7 && d < hd + 6 * q;
    });
  } else {
    const h = cl(hgt(4), 4, 7),
      da = -s1 * (1.1 + 0.9 * r()),
      dc = [u0 + g * (13.5 + 2 * r()) * q, v0 + da * 4.5 * q],
      ra = (6 + 1.2 * r()) * q,
      rb_ = (4.2 + 0.8 * r()) * q,
      an = r() * 3.1;
    Z.each((i, u, v, x, y) => {
      const D = Math.hypot(u - u0, (v - v0) * 1.15);
      e[i] = Math.max(
        0,
        Math.round(
          und(x, y) * sm(9 * q, 17 * q, D) + 2.4 * sm(8.5 * q, 15 * q, D) * vn(x * 0.06, y * 0.06, sd + 831) * 1.6
        )
      );
      t[i] = 0;
      S.r[i] = 0;
    });
    // the pool has shrunk: water, a wide collar of mud, cracked earth beyond
    Z.blob(
      u0,
      v0,
      ra * 1.75,
      rb_ * 1.75,
      an,
      832,
      (i, d, x, y) => {
        e[i] = 0;
        if (d < 0.52) {
          t[i] = 3;
          e[i] = -1;
          S.r[i] = 0;
        } else {
          t[i] = 1;
          S.r[i] = d < 0.8 ? 3 : 0;
          if (d < 0.6) S.r[i] = 7 * (vn(x * 0.3, y * 0.3, sd + 833) > 0.55) || 3;
        }
        K.push(i);
      },
      0.5
    );
    // the den: a hump of rock with a burrow under it, dark at the back, its spoil and its leavings in front
    const mx = (u, v, x, y) =>
        (Math.hypot((u - dc[0]) / 7.4, (v - dc[1]) / 6) / q) * (1 + 0.3 * (vn(x * 0.17, y * 0.17, sd + 834) - 0.5)),
      toA = Math.atan2(v0 - dc[1], u0 - dc[0]);
    Z.each((i, u, v, x, y) => {
      const d = mx(u, v, x, y);
      if (d < 1) {
        e[i] = h + (d < 0.45 ? 1 : 0);
        t[i] = vn(x * 0.3, y * 0.3, sd + 835) > 0.5 ? 2 : 0;
        S.r[i] = 0;
        K.push(i);
      }
    });
    const D_ = (p, w) => [dc[0] + Math.cos(toA) * p - Math.sin(toA) * w, dc[1] + Math.sin(toA) * p + Math.cos(toA) * w];
    Z.each((i, u, v) => {
      const p = (u - dc[0]) * Math.cos(toA) + (v - dc[1]) * Math.sin(toA),
        w = -(u - dc[0]) * Math.sin(toA) + (v - dc[1]) * Math.cos(toA);
      if ((p > -1 && p < 9 * q && Math.abs(w) < 1.6) || Math.hypot(p - 0.4, w) < 2.6 * q) {
        if (e[i] > 1 || mx(u, v, i % W, (i / W) | 0) < 1) {
          e[i] = 0;
          t[i] = 1;
          S.r[i] = 0;
          K.push(i);
        }
      }
    });
    Z.cut([D_(-10.5 * q, -3 * q), D_(-6 * q, -2 * q), D_(-3.6 * q, -1.6 * q)], 2, {rough: 0.5, g: 1.6});
    Z.cut([D_(3 * q, 9.5 * q), D_(1.4 * q, 6 * q), D_(-0.6 * q, 4 * q)], 2, {rough: 0.5, g: 1.6});
    small(...D_(6.6 * q, 0), 7, 2.6);
    small(...D_(0.5, 0), 4, 1.8);
    Z.put(b, ...D_(5.4 * q, 3), {t: 'K', s: 0.8, a: b() * 6});
    // game trails come in from all sides; every beast lies where it fell, heads toward the water
    const n = 4 + (am > 2 ? 1 : 0),
      z0 = b() * 6.283,
      used = [];
    for (let j = 0; j < n; j++) {
      const a = z0 + (j * 6.283) / n + (b() - 0.5) * 0.5,
        d = (8.4 + 2.6 * b()) * q,
        x = u0 + Math.cos(a) * d * 1.15,
        y = v0 + Math.sin(a) * d * 0.95;
      if (Math.hypot(x - dc[0], y - dc[1]) < 9.5 * q || !Z.free(x, y, 2)) continue;
      used.push(a);
      const s = 0.72 + 0.34 * b();
      beast(x, y, a + Math.PI + (b() - 0.5) * 0.9, s, {bend: b() < 0.5 ? 1 : -1, br: b() < 0.45, tail: 2.6, neck: 1.1});
    }
    for (const a of [z0 + 0.6, z0 + 2.8, z0 + 4.7]) {
      const x = Math.cos(a),
        y = Math.sin(a),
        p = [u0 + x * 8.6 * q, v0 + y * 6.8 * q];
      if (Math.hypot(p[0] - dc[0], p[1] - dc[1]) < 8 * q) continue;
      Z.road([p, [p[0] + x * 7, p[1] + y * 7], [x * (U + 7) * 1.3, y * (V + 7) * 1.3]], 1, 't', {bank: 0});
    }
    // a second shelf of rock across the water from the den, low, with thorn along it
    {
      const c = [u0 - g * (14 + 2 * r()) * q, v0 - da * 5 * q],
        w = 6.4 * q;
      Z.each((i, u, v, x, y) => {
        const d =
          Math.hypot((u - c[0]) / w, (v - c[1]) / (2.9 * q)) * (1 + 0.4 * (vn(x * 0.2, y * 0.2, sd + 836) - 0.5));
        if (d < 1 && t[i] < 3 && !(S.c[i] & 48)) {
          e[i] = Math.max(e[i], h - (h > 4 ? 1 : 0));
          t[i] = vn(x * 0.3, y * 0.3, sd + 835) > 0.55 ? 2 : 0;
          S.r[i] = 0;
          K.push(i);
        }
      });
      Z.cut(
        [
          [c[0] - w - 3, c[1]],
          [c[0] - w + 1.8, c[1] + 0.4]
        ],
        2,
        {rough: 0.4, g: 1.5}
      );
      Z.cut(
        [
          [c[0] + w + 3, c[1] - 1],
          [c[0] + w - 1.8, c[1]]
        ],
        2,
        {rough: 0.4, g: 1.5}
      );
    }
    for (let j = 0; j < 9; j++) {
      const a = toA + Math.PI * 0.5 + b() * 3.6,
        f = (4.6 + 5.5 * b()) * q,
        p = [dc[0] + Math.cos(a) * f, dc[1] + Math.sin(a) * f];
      if (Z.iu(...p) >= 0 && Z.free(...p, 1) && !(S.c[Z.iu(...p)] & 48))
        b() < 0.5 ? Z.rocks(b, ...p, 3, 1.5, 1.35) : Z.put(w_, ...p, {t: w_() < 0.5 ? 'k' : 'b', s: 1 + 0.3 * w_()});
    }
    Z.smooth();
    small(u0, v0, 8 + am, 12 * q);
    for (let j = 0; j < 13; j++) {
      const a = (j + b() * 0.8) * 0.483,
        f = (j % 2 ? 9.5 : 13.5) + 3 * b(),
        p = [u0 + Math.cos(a) * f * 1.1 * q, v0 + Math.sin(a) * f * 0.85 * q];
      if (Z.free(...p, 1.1) && !(S.c[Z.iu(...p)] & 48))
        b() < 0.6 ? Z.rocks(b, ...p, 3, 1.8, 1.35) : Z.put(w_, ...p, {t: w_() < 0.5 ? 'k' : 'b', s: 1 + 0.3 * w_()});
    }
    for (let j = 0; j < 4; j++) {
      const a = b() * 6.283,
        p = [u0 + Math.cos(a) * 7.4 * q, v0 + Math.sin(a) * 6 * q];
      if (Z.free(...p, 0.8)) Z.put(w_, ...p, {t: 'k', s: 1});
    }
    {
      const z = z0 + 1.7 + (adiff(z0 + 1.7, Math.atan2(dc[1] - v0, dc[0] - u0)) < 0.8 ? 2.1 : 0);
      brake(u0, v0, z, 9 * q, 23 * q, 0.5);
    }
    dust();
    Z.done(
      'waterhole',
      [u0, v0, Math.min(ra, rb_) * 1.3],
      {},
      (u, v) => Math.hypot(u - u0, v - v0) < 11 * q || Math.hypot(u - dc[0], v - dc[1]) < 8 * q
    );
  }
};
