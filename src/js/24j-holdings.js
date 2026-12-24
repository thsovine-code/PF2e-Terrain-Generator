// ===== Places people hold: fort, camp, farm, ruins =====
// Palisade fort
//   square  a square fort of the Roman kind: a bank and palisade inside a ditch, the gate off centre, barracks at the back
//   ring    an oval palisade round the top of a low knoll, the road winding up to it, a stream under its back
//   bend    a tongue of land in a river bend, walled only across its neck; the river can be waded at one place
//   mound   a timber tower on a steep mound, a walled yard below it, a gangway between them
LAYOUTS.fort = ['square', 'ring', 'bend', 'mound'];
SCF.fort = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'fort'),
    kind = layOf('fort'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.55, 1.15),
    fs = cl(hgt(4), 3, 8),
    b = Z.R_('yard'),
    T = tierN(),
    u0 = Math.round((r() - 0.5) * U * 0.34),
    v0 = Math.round((r() - 0.5) * V * 0.22),
    n2 = Z.n,
    N = W * H;
  // the yard inside patch m, its ground at h: a bank all round behind the palisade to stand on; outside it (o.ditch) a berm and a muddy ditch
  const yard = (m, h, o) => {
      o = o || {};
      const dI = distTo(Z.inv(m), 9),
        dO = distTo(m, 14);
      Z.each((i, u, v, x, y) => {
        if (m[i]) {
          e[i] = h + (dI[i] < 1.9 && !(o.flat && o.flat(u, v)) ? 2 : 0);
          t[i] = vn(x * 0.3, y * 0.3, sd + 573) > 0.55 ? 1 : 0;
          S.r[i] = 0;
          K.push(i);
        } else if (o.ditch && dO[i] < 3.7) {
          if ((o.no && o.no(u, v)) || t[i] >= 3) return;
          e[i] = dO[i] < 1.6 ? h : dO[i] < 2.7 ? 0 : -1;
          t[i] = dO[i] < 1.6 ? 0 : 1;
          S.r[i] = dO[i] > 1.6 && vn(x * 0.5, y * 0.5, sd + 574) > 0.35 ? 3 : 0;
          K.push(i);
        } else if (dO[i] < 5 + 2.5 * vn(x * 0.2, y * 0.2, sd + 575) && t[i] < 3) {
          S.r[i] = 0;
          K.push(i);
        }
      });
      return dO;
    },
    // what came down with a stretch of the palisade: the bank slumped, stakes lying about
    fallen = (gone, h) => {
      const s = new Set();
      for (const [x, y, dx, dy, u, v] of gone) {
        for (const [p, z] of [
          [0, 1],
          [1, 0.8],
          [-1, 0.4],
          [2, 0.35]
        ]) {
          const X = x + dx * p,
            Y = y + dy * p,
            i = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= H || s.has(i) || t[i] > 2 || S.f[i]) continue;
          s.add(i);
          if (p === 0) e[i] = h + 1;
          else if (p === 1) e[i] = Math.max(e[i], h);
          if (hash(X, Y, sd + 577) < z * 0.7) S.r[i] = 8;
        }
        if (b() < 0.6) {
          const a = b() * 6.283;
          Z.put(b, u - Math.cos(a) * 0.75, v - Math.sin(a) * 0.75, {
            t: 'l',
            du: Math.cos(a) * 1.5,
            dv: Math.sin(a) * 1.5,
            s: 0.55
          });
        }
      }
    },
    goods = (u, v, l) => Z.gear(b, u, v, l),
    bars = (g, n) => {
      const [u, v] = g.far(n);
      for (const s of [-1, 1])
        Z.put(b, g.dv ? u + s * 2.1 : u + (s > 0 ? 0.9 : 0) * g.du, g.dv ? v + (s > 0 ? 0.9 : 0) * g.dv : v + s * 2.1, {
          t: 'V',
          s: 0.95,
          a: Z.ang(g.dv, g.du) + (b() - 0.5) * 0.3
        });
    };
  if (kind === 'square') {
    Z.ground(2.6);
    const hx = Math.round((8.6 + 3 * r()) * q),
      hy = Math.round((6.6 + 1.7 * r()) * q),
      g = r() < 0.5 ? -1 : 1,
      gc = u0 + Math.round(g * hx * (0.2 + 0.3 * r())) - 1,
      m = Z.mask((u, v) => {
        const a = hx - Math.abs(u - u0),
          c = hy - Math.abs(v - v0);
        return a > 0 && c > 0 && a + c > 1.6;
      }),
      G = Z.gate(m, 0, 1, gc, 2),
      P = Z.gate(m, -g, 0, v0 + Math.round((r() - 0.7) * hy * 0.8), 1);
    yard(m, 2, {
      ditch: 1,
      flat: (u, v) => (Math.abs(u - gc - 1) < 1.6 && v > v0) || (Math.abs(v - P.i[1]) < 1.1 && (u - u0) * -g > 0)
    });
    const bu = u0 - g * Math.round(hx * (0.1 + 0.4 * r())) + 0.5,
      bv = v0 - hy,
      gone = Z.ring(m, 2, {
        gates: [G, P],
        skip: T > 1 ? (u, v) => Math.abs(u - bu) < 1.4 && Math.abs(v - bv) < 2 : null,
        low: T > 1 ? (u, v) => Math.abs(u - bu) < 2.4 && Math.abs(v - bv) < 2 : null
      });
    fallen(gone, 2);
    // the road out of the gate, a trodden way from the back door down to a stream
    const s1 = r() < 0.5 ? -1 : 1,
      side = r() < 0.5;
    Z.road(
      [
        G.i,
        G.far(4.5),
        G.far(8),
        side ? [gc + s1 * U * 0.45, v0 + hy + (V - v0 - hy) * 0.55] : [gc + s1 * 5, V * 0.75 + v0 * 0.2],
        side ? [s1 * (U + 4), V * (0.3 + 0.4 * r())] : [gc + s1 * (4 + 9 * r()), V + 4]
      ],
      2,
      'd',
      {bank: 1, h0: 2}
    );
    const wv = v0 - hy - (7 + 4 * r()) * q,
      ws = Z.stream(
        [
          [-U - 7, wv - 9 * r()],
          [-U * 0.4, wv - 4 * r()],
          [u0, wv + 1.5 * r()],
          [U * 0.4, wv - 6 * r()],
          [U + 7, wv + 5 - 11 * r()]
        ],
        1.1
      );
    const pu = P.far(5)[0],
      px = cl(pu - g * 4, -U + 3, U - 3),
      pw = ws.pt(ws.q(px, wv)[0], 0);
    Z.road(
      [
        P.i,
        P.far(4.4),
        [px, (P.o[1] + pw[1]) / 2 + 1],
        [pw[0], pw[1] + 2],
        pw,
        [pw[0] - g * 2, pw[1] - 3],
        [pw[0] - g * 8, -V - 3]
      ],
      1,
      't',
      {ford: 1, bank: 0}
    );
    // two watchtowers over the gate, one at each back corner
    const tw = 2 + Math.min(hgt(4), 8),
      bt = Math.round(G.s - 0.5);
    Z.tower(gc - 2, bt - 1, 2, 2, tw, 0, -1);
    Z.tower(gc + 2, bt - 1, 2, 2, tw, 0, -1, {at: 1});
    for (const s of [-1, 1])
      if (T > 1 || s === g) Z.tower(s < 0 ? u0 - hx + 1 : u0 + hx - 3, v0 - hy + 1, 2, 2, tw, -s, 0, {at: 1});
    // barracks along the back with a passage between them, a store by the front bank, the fire in the lane
    const cut = u0 + Math.round((r() - 0.5) * 3),
      hv = v0 - hy + 3;
    Z.house(u0 - hx + 4, hv, cut - 2, hv + 3, 0, 1, {k: 'house', mat: 2, rooms: 1});
    Z.house(cut + 1, hv, u0 + hx - 5, hv + 3, 0, 1, {k: 'house', mat: 2, rooms: 1});
    const sx = u0 - g * Math.round(hx * 0.45) - 2;
    if (hy > 6) Z.house(sx, v0 + hy - 6, sx + 4, v0 + hy - 4, 0, -1, {k: 'store', rooms: 0});
    Z.put(b, gc + 1 - g * 1.5, v0 - hy + 9.2, {t: 'F', s: 0.9});
    goods(cl(gc + 1 + g * 4, u0 - hx + 4, u0 + hx - 4), v0 + hy - 4, [
      ['X', 0, 0],
      ['X', 0.9, 0.3],
      ['B', 0.2, 0.9]
    ]);
    goods(gc + 1 - g * 3.4, v0 + hy - 4.6, [['C', 0, 0, 0.85, Z.ang(1, 0)]]);
    goods(sx + (g > 0 ? 6.5 : -1.6), v0 + hy - 4.5, [
      ['B', 0, 0],
      ['B', 0, 0.8],
      ['X', 0.8, 0.3]
    ]);
    bars(G, 6.5);
    Z.stumps(b, u0, v0, hx + 4, hx + 9, 8 + am * 2);
    Z.wood(Z.R_('wood'), (u, v) => {
      const d = wv - v;
      return d > 2 ? 0.75 * (vn(u * 0.08, v * 0.08, sd + 578) > 0.42) : 0;
    });
    Z.done('square', [u0, v0, Math.min(hx, hy) * 0.62], {breach: gone.length}, (u, v, i) => m[i]);
  } else if (kind === 'ring') {
    Z.ground(2);
    const rx = (10 + 2.5 * r()) * q,
      ry = (7.6 + 1.6 * r()) * q,
      an = (r() - 0.5) * 0.5,
      ca = Math.cos(an),
      sa = Math.sin(an),
      el = (u, v, x, y) => {
        const a = u - u0,
          c = v - v0;
        return (
          Math.hypot((a * ca + c * sa) / rx, (-a * sa + c * ca) / ry) *
          (1 + 0.22 * (vn(x * 0.14, y * 0.14, sd + 580) - 0.5))
        );
      },
      H = fs,
      m = Z.mask((u, v, x, y) => el(u, v, x, y) < 1),
      g = r() < 0.5 ? -1 : 1,
      G = Z.gate(m, g, 0, v0 + Math.round((r() - 0.4) * 3), 2),
      P = Z.gate(m, -g, 0, v0 + Math.round((r() - 0.5) * 4), 1),
      dO0 = distTo(m, 14);
    // the knoll: a lip outside the palisade, the slope, and a stream that has cut into its back
    const wv = v0 - ry - (3.4 + 1.5 * r()),
      ws = Z.stream(
        [
          [-U - 7, wv - (4 + 9 * r())],
          [u0 - rx * 1.3, wv - 3 * r()],
          [u0 - rx * 0.2, wv],
          [u0 + rx, wv - 1 - 3 * r()],
          [U + 7, wv - (3 + 9 * r())]
        ],
        1.3,
        {sl: 0.6}
      );
    Z.each((i, u, v, x, y) => {
      if (m[i] || t[i] >= 3) return;
      const lip = 1.5 + 1.4 * vn(x * 0.2, y * 0.2, sd + 581);
      if (dO0[i] < lip) e[i] = H;
      else if (dO0[i] < lip + 3) e[i] = Math.max(e[i], Math.round(H - 3 - ((H - 3) * (dO0[i] - lip)) / 3.2));
    });
    yard(m, H, {flat: (u, v) => Math.hypot(u - G.i[0], v - G.i[1]) < 2.2 || Math.hypot(u - P.i[0], v - P.i[1]) < 1.6});
    const bu = u0 + (r() - 0.5) * rx * 0.8,
      gone = Z.ring(m, 2, {
        gates: [G, P],
        skip: T > 1 ? (u, v) => Math.abs(u - bu) < 1.6 && v < v0 : null,
        low: T > 1 ? (u, v) => Math.abs(u - bu) < 2.6 && v < v0 : null
      });
    fallen(gone, H);
    // the road comes round the foot of the knoll before it turns up to the gate; a track from the back door; the path up from the water
    const gp = G.far(1.5);
    Z.road(
      [
        G.i,
        G.o,
        G.far(3),
        [gp[0] + g * 6 * q, gp[1] + 4 * q],
        [gp[0] + g * 3 * q, v0 + ry + 5 * q],
        [u0 - g * 4, v0 + ry + (6 + 3 * r()) * q],
        [u0 - g * rx * (0.6 + 0.8 * r()), V + 4]
      ],
      2,
      'd',
      {h0: H, cut: 0}
    );
    Z.road(
      [P.i, P.o, P.far(4), [P.o[0] - g * 9 * q, P.o[1] + (3 + 4 * r())], [-g * (U + 3), v0 + (r() - 0.3) * V * 0.5]],
      1,
      't',
      {h0: H, g: 1.3}
    );
    {
      const p = ws.pt(ws.q(bu, wv)[0], 0);
      Z.cut(
        [
          [p[0] + 2, p[1] - 6],
          [p[0] + 0.5, p[1] - 1.5],
          [p[0], p[1] + 2],
          [bu, v0 - ry - 1],
          [bu, v0 - ry + 2]
        ],
        2,
        {rough: 0.25}
      );
    }
    const tw = H + Math.min(hgt(4), 8),
      tb = Math.round(G.i[1]);
    Z.tower(Math.round(G.s - (g > 0 ? 1.5 : 0.5)), tb + 1, 2, 2, tw, -g, 0);
    if (T > 1) Z.tower(Math.round(u0 - g * rx * 0.35), Math.round(v0 + ry - 3), 2, 2, tw, 0, -1);
    // a long hall, two or three round-cornered huts, the fire between them
    const hv = v0 - Math.round(1 + 2 * r());
    Z.house(u0 - 5, hv - 3, u0 + 3, hv, 0, 1, {k: 'farm', mat: 2, rooms: 1, cut: 0});
    for (const [a, c, s] of [
      [-g * rx * 0.58, 3, 1],
      [g * rx * 0.3, 4, 1],
      [g * rx * 0.62, -3.5, -1]
    ]) {
      const x = Math.round(u0 + a),
        y = Math.round(v0 + c * q);
      Z.house(x - 2, y - 1, x + 1, y + 1, s > 0 ? -Math.sign(a) * 1 : 0, s > 0 ? 0 : 1, {k: 'cottage'});
    }
    Z.hearth(b, u0 - 1, hv + 3.4, 0.95);
    goods(u0 + g * 3, hv + 3, [
      ['X', 0, 0],
      ['B', 0.8, 0.4],
      ['Y', 2, 1.4, 0.8]
    ]);
    Z.put(b, G.i[0] - g * 3.2, G.i[1] - 2.6, {t: 'C', s: 0.9, a: b() * 6});
    bars(G, 3.6);
    Z.stumps(b, u0, v0, rx + 4, rx + 10, 8 + am * 2);
    Z.wood(Z.R_('wood'), (u, v) => (v < wv - 4 ? 0.8 * sm(0.4, 0.55, vn(u * 0.08, v * 0.08, sd + 582)) : 0));
    Z.done('ring', [u0, v0, Math.min(rx, ry) * 0.6], {breach: gone.length}, (u, v, i) => dO0[i] < 3);
  } else if (kind === 'bend') {
    Z.ground(2);
    const wd = (9.5 + 2.5 * r()) * q,
      dp = (13 + 4 * r()) * q,
      nv = v0 + Math.round((3 + 2 * r()) * q),
      lean = (r() - 0.5) * 8,
      w = 2 + 0.5 * r(),
      tip = nv - dp,
      s1 = (r() - 0.5) * 14,
      s2 = (r() - 0.5) * 14;
    const pts = [
        [u0 - wd - 14 * q + s1, V + 7],
        [u0 - wd - 8 * q + s1 * 0.4, V * 0.62],
        [u0 - wd - 1.5, nv + 3],
        [u0 - wd * 1.02 + lean * 0.4, nv - dp * 0.5],
        [u0 - wd * 0.55 + lean, tip - 1],
        [u0 + wd * 0.5 + lean, tip - 1.5],
        [u0 + wd * 1.03 + lean * 0.4, nv - dp * 0.5],
        [u0 + wd + 1.5, nv + 3],
        [u0 + wd + 8 * q + s2 * 0.4, V * 0.6],
        [u0 + wd + 13 * q + s2, V + 7]
      ],
      out = r() < 0.5 ? -1 : 1,
      ws = Z.stream(pts, w, {bank: (s, g) => (g < 0 ? 0 : 0), sl: 0.7}),
      mid = ws.q(u0, nv)[0],
      inn = (u, v) => ws.q(u, v)[1] * (ws.q(u0, nv - 4)[1] > 0 ? 1 : -1);
    // the neck: bank, palisade and ditch from water to water; the tongue behind it stands a little higher than the fields
    const nl = u => nv + 0.9 * Math.sin(u * 0.25 + (sd % 7)),
      m = Z.mask((u, v, x, y, i) => t[i] < 3 && v < nl(u) && inn(u, v) > w * 0.7),
      gc = u0 + Math.round(out * wd * (0.15 + 0.35 * r())) - 1,
      G = Z.gate(m, 0, 1, gc, 2);
    const dI = distTo(Z.inv(m), 9);
    Z.each((i, u, v, x, y) => {
      if (m[i]) {
        const d = inn(u, v) - w;
        e[i] = Math.min(3, Math.max(0, Math.round(d * 0.8)));
        t[i] = vn(x * 0.3, y * 0.3, sd + 573) > 0.6 ? 1 : 0;
        S.r[i] = 0;
        if (v > nl(u) - 2.2 && Math.abs(u - gc - 1) > 1.6 && d > 0.5) e[i] = 5;
        if (v > nl(u) - 9) K.push(i);
      } else if (t[i] < 3 && v < nl(u) + 4.2 && v > nl(u) - 1 && Math.abs(u - u0) < wd + 4) {
        const d = v - nl(u);
        e[i] = d < 1.2 ? 3 : d < 2.2 ? 1 : 0;
        t[i] = d < 1.2 ? 0 : 1;
        S.r[i] = d > 1.2 && vn(x * 0.5, y * 0.5, sd + 574) > 0.3 ? 3 : 0;
        K.push(i);
      } else if (t[i] < 3 && v > nl(u) && v < nl(u) + 7) K.push(i);
    });
    const bu = u0 - out * wd * (0.55 + 0.15 * r()),
      gone = Z.ring(m, 2, {gates: [G], skip: (u, v) => v < nl(u) - 3 || (T > 1 && Math.abs(u - bu) < 1.4)});
    fallen(
      gone.filter(o => o[5] > nl(o[4]) - 3),
      3
    );
    const s_ = r() < 0.5 ? -1 : 1;
    Z.road([G.i, G.far(5), G.far(9), [gc + s_ * 4, nv + (V - nv) * 0.6], [gc + s_ * (3 + 8 * r()), V + 4]], 2, 'd', {
      bank: 1,
      h0: 3
    });
    // the wading place, out of sight round the side of the tongue, and the path that leads to it
    const fsq = mid + (ws.q(u0 + out * -wd, nv - dp * 0.55)[0] - mid),
      fl = ws.q(u0 - out * wd, nv - dp * (0.45 + 0.2 * r()))[0],
      fp = ws.pt(fl, 0),
      ft = ws.tan(fl),
      nx = ft[3],
      ny = -ft[2],
      sg = (u0 - fp[0]) * nx + (nv - dp * 0.5 - fp[1]) * ny > 0 ? 1 : -1,
      I = d => [fp[0] + nx * sg * d, fp[1] + ny * sg * d];
    Z.road([I(5.5), I(3), I(0), I(-3), I(-7), [-out * (U + 3), fp[1] - (4 + 8 * r())]], 2, 't', {ford: 1, cut: 1});
    // a landing with boats at the tip
    {
      const tp = ws.pt(ws.q(u0 + lean, tip - 1)[0], 0);
      Z.put(b, tp[0] + 2, tp[1] + 0.6, {t: 'A', s: 0.95, a: Z.ang(1, 0.2)});
      const c = Z.box(Math.round(tp[0]) - 1, Math.round(tp[1]), 2, 3).filter(i => t[i] === 3);
      for (const i of c) {
        e[i] = 0;
        t[i] = 1;
        S.f[i] = 1;
        K.push(i);
      }
    }
    // outside the turn the river has cut into higher ground: a bluff that looks down into the yard, with two easy ways up from behind
    {
      const a = (0.5 + 0.45 * r()) * out,
        c = ws.pt(ws.q(u0 + a * wd, tip)[0], 0),
        n = [Math.sin(a * 1.1), -Math.cos(a * 1.1)],
        P = d => [c[0] + n[0] * d, c[1] + n[1] * d],
        pc = P(w + 6.5 * q),
        A = Math.atan2(n[1], n[0]) + 1.57;
      Z.blob(
        pc[0],
        pc[1],
        (9 + 2 * r()) * q,
        (5 + 1.5 * r()) * q,
        A,
        588,
        (i, d) => {
          if (t[i] < 3) e[i] = Math.max(e[i], fs);
        },
        0.4
      );
      for (const s of [-1, 1]) {
        const f = [pc[0] - n[1] * s * 3.5 * q, pc[1] + n[0] * s * 3.5 * q];
        Z.cut(
          [
            f,
            [f[0] + n[0] * 4 * q - n[1] * s * 2, f[1] + n[1] * 4 * q + n[0] * s * 2],
            [f[0] + n[0] * 9 * q - n[1] * s * 5 * q, f[1] + n[1] * 9 * q + n[0] * s * 5 * q]
          ],
          2,
          {rough: 0.15}
        );
      }
      Z.rocks(b, ...P(w + 3), 3, 2, 1.1);
    }
    const tw = 3 + Math.min(hgt(4), 8),
      bt = Math.round(G.s - 0.5);
    Z.tower(out > 0 ? gc - 2 : gc + 2, bt - 1, 2, 2, tw, 0, -1);
    {
      const a = Math.round(u0 + out * wd * 0.72);
      Z.tower(a, bt - 2, 2, 2, tw, -out, 0);
    }
    const h0 = Math.round(nv - dp * 0.62);
    Z.house(u0 - 5, h0 - 2, u0 + 3, h0 + 1, 0, 1, {k: 'house', mat: 2, rooms: 1});
    {
      const x = u0 - out * Math.round(wd * 0.42);
      Z.house(x - 2, nv - 7, x + 1, nv - 5, out, 0, {k: 'store', rooms: 0});
    }
    Z.hearth(b, u0 + out * 2, h0 + 4.6, 0.95);
    for (const [a, c] of [
      [out * 5, -1],
      [out * 6, 2.6]
    ])
      Z.tent(b, u0 + a, h0 + 4 + c, -out, 0.3);
    goods(gc - out * 4, nv - 4.4, [
      ['X', 0, 0],
      ['B', 0.9, 0],
      ['X', 0.3, 0.9]
    ]);
    bars(G, 6.4);
    Z.stumps(b, u0, nv + 9, 3, 12, 8 + am * 2);
    Z.wood(Z.R_('wood'), (u, v, i) => {
      const d = -inn(u, v);
      return d > 5 && v < nv - 2 ? 0.75 * sm(0.4, 0.55, vn(u * 0.08, v * 0.08, sd + 583)) : 0;
    });
    Z.done('bend', [u0, Math.round(nv - dp * 0.42), Math.min(wd, dp) * 0.42], {breach: T > 1}, (u, v, i) => m[i]);
  } else {
    Z.ground(2.4);
    const g = r() < 0.5 ? -1 : 1,
      mu = u0 - g * Math.round((7.5 + 1.5 * r()) * q),
      mv = v0 - Math.round((1 + 2.5 * r()) * q),
      yu = u0 + g * (6.2 * q),
      yv = v0 + 1.5 * q,
      h1 = fs,
      H = 2 * fs > 14 ? 14 : 2 * fs,
      rx = (9 + 2 * r()) * q,
      ry = (7.4 + 1.4 * r()) * q,
      R1 = (6.8 + 0.8 * r()) * q,
      R2 = Math.max(3.9, 4.5 * q),
      W1 = (x, y, s) => 1 + 0.2 * (vn(x * 0.2, y * 0.2, sd + s) - 0.5);
    const mot = Z.mask((u, v, x, y) => Math.hypot(u - mu, v - mv) < R1 * W1(x, y, 585)),
      m = Z.mask(
        (u, v, x, y, i) =>
          !mot[i] &&
          Math.hypot((u - yu) / rx, (v - yv) / ry) * W1(x, y, 586) < 1 &&
          Math.hypot(u - mu, v - mv) > R1 + 2.5
      ),
      all = m.map((o, i) => o || mot[i]);
    const s_ = r() < 0.5 ? -1 : 1,
      G = Z.gate(m, 0, s_, Math.round(yu + g * (r() * 3)) - 1, 2),
      P = Z.gate(m, g, 0, Math.round(yv - s_ * (1 + 2 * r())), 1);
    // one ditch round mound and yard, and between them too
    const dO = distTo(all, 14),
      dm = distTo(mot, 9);
    yard(m, 2, {
      ditch: 1,
      flat: (u, v) =>
        Math.hypot(u - G.i[0], v - G.i[1]) < 2.2 ||
        Math.hypot(u - P.i[0], v - P.i[1]) < 1.6 ||
        Math.hypot(u - mu, v - mv) < R1 + 4.6
    });
    Z.each((i, u, v, x, y) => {
      const d = Math.hypot(u - mu, v - mv) * (2 - W1(x, y, 585));
      if (mot[i]) {
        e[i] = d < R2 ? H : Math.max(3, Math.round(H * 0.5));
        t[i] = 0;
        S.r[i] = 0;
        K.push(i);
      } else if (dm[i] < 3.4 && !m[i]) {
        e[i] = -1;
        t[i] = 1;
        S.r[i] = vn(x * 0.5, y * 0.5, sd + 574) > 0.35 ? 3 : 0;
        K.push(i);
      }
    });
    const gone = Z.ring(m, 2, {
      gates: [G, P],
      skip: (u, v) =>
        (Math.hypot(u - mu, v - mv) < R1 + 4 && Math.abs(v - mv) < 4) ||
        (T > 1 && Math.hypot(u - (yu - g * 1.5), v - (yv - s_ * ry)) < 1.7)
    });
    if (T > 1)
      fallen(
        gone.filter(o => Math.hypot(o[4] - mu, o[5] - mv) > R1 + 4),
        2
      );
    // the gangway from the yard to the mound's top, and the goat's way up its back
    const ed = [mu + g * (R2 - 0.6), mv + 0.5],
      ft = [mu + g * (R2 + Math.max(7, H * 0.9)), mv + 0.5];
    for (let a = 0; a < 3; a++)
      for (const c of [0, 1]) {
        const i = Z.iu(ft[0] + g * a, Math.floor(mv) + c + 0.5);
        if (i >= 0 && t[i] < 3) {
          e[i] = 2;
          S.r[i] = 0;
        }
      }
    Z.gangway([ft, ed], 2, 2, H, Math.max(1, (H - 2) / 6.5));
    {
      const a = Math.PI * (g > 0 ? 1 : 0) + (r() - 0.5) * 1.6,
        p = d => [mu + Math.cos(a) * d, mv + Math.sin(a) * d],
        c = d => [mu + Math.cos(a + 0.7) * d, mv + Math.sin(a + 0.7) * d];
      Z.cut([p(R1 + 4), p(R1), c((R1 + R2) / 2), c(R2 - 1)], 1, {g: 2.4, rough: 0.3});
      Z.road([p(R1 + 4), p(R1 + 8), [-g * (U + 3), mv + (r() - 0.5) * V * 0.8]], 1, 't', {bank: 0});
    }
    // the tower, with a palisade round the edge of the mound where it has not rotted away
    const top = Z.mask((u, v, x, y, i) => e[i] === H && mot[i] && D.every(([a, c]) => e[i + a + c * W] === H));
    Z.house(Math.round(mu) - 2, Math.round(mv) - 1, Math.round(mu) + 1, Math.round(mv) + 1, g, 0, {
      k: 'guard',
      mat: 2,
      fl: 1,
      rooms: 0,
      cut: 0,
      back: 0,
      h: H
    });
    Z.ring(top, 2, {
      skip: (u, v) =>
        (Math.abs(v - mv - 0.5) < 1.6 && (u - mu) * g > 0) ||
        vn(u * 0.4, v * 0.4, sd + 587) > 0.7 ||
        Math.hypot(u - mu, v - mv) < R2 - 1.6
    });
    const w1 = r() < 0.5 ? -1 : 1;
    Z.road(
      [G.i, G.far(4.5), G.far(8), [G.o[0] + w1 * 6, s_ * V * 0.7], [G.o[0] + w1 * (5 + 9 * r()), s_ * (V + 4)]],
      2,
      'd',
      {bank: 1, h0: 2}
    );
    Z.road([P.i, P.far(4.4), P.far(9), [g * (U + 3), yv - s_ * V * 0.4]], 1, 't', {bank: 0});
    const tw = 2 + Math.min(hgt(4), 8),
      tb = s_ > 0 ? Math.round(G.s - 0.5) - 1 : Math.round(G.s - 0.5) - 0;
    Z.tower(G.c - 2, s_ > 0 ? tb : tb, 2, 2, tw, 0, -s_);
    const hu = Math.round(yu),
      hv = Math.round(yv - s_ * 2);
    Z.house(hu - 1, hv - 2, hu + 6 * (g > 0 ? 1 : 0) + (g > 0 ? 0 : 5), hv + 1, 0, s_, {k: 'house', mat: 2, rooms: 1});
    {
      const x = Math.round(yu - g * rx * 0.42);
      Z.house(x - 2, Math.round(yv + s_ * 2) - 1, x + 1, Math.round(yv + s_ * 2) + 1, g, 0, {k: 'store', rooms: 0});
    }
    Z.put(b, yu + g * 0.5, yv + s_ * 3, {t: 'F', s: 0.9});
    goods(yu + g * 4.5, yv + s_ * 3, [
      ['X', 0, 0],
      ['B', 0.8, 0.3],
      ['C', g * 1.8, 0.4, 0.85]
    ]);
    bars(G, 6.4);
    Z.stumps(b, u0, v0, 16 * q, 22 * q, 8 + am * 2);
    Z.done(
      'mound',
      [mu * 0.55 + yu * 0.45, mv * 0.55 + yv * 0.45, 4.6 * q + 0.8],
      {breach: T > 1},
      (u, v, i) => all[i]
    );
  }
};
// Bandit camp
//   ring    tents in a loose ring in a forest clearing, the cook's fire to one side, a rocky knoll for the lookout
//   rows    a baggage train halted beside the road: rows of tents, the wagons drawn up in a line, horses tethered behind
//   bluff   tents under a bluff, out of the wind, a lookout on top of it with two ways up
//   stream  a camp on both banks of a stream, the chief on a knoll on the far side, a log bridge and a ford between
LAYOUTS.camp = ['ring', 'rows', 'bluff', 'stream'];
SCF.camp = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'camp'),
    kind = layOf('camp'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.6, 1.15),
    fs = cl(hgt(4), 3, 12),
    b = Z.R_('camp'),
    wd = Z.R_('wood'),
    T = tierN(),
    u0 = (r() - 0.5) * U * 0.34,
    v0 = (r() - 0.5) * V * 0.26,
    N = W * H;
  const trod = (u, v, ru, rv, an) =>
      Z.blob(
        u,
        v,
        ru,
        rv,
        an || 0,
        601,
        (i, d) => {
          if (t[i] >= 3 || S.f[i]) return;
          K.push(i);
          S.r[i] = 0;
          if (d < 0.45 + 0.35 * vn((i % W) * 0.35, ((i / W) | 0) * 0.35, sd + 602)) t[i] = 1;
        },
        0.45
      ),
    cook = (u, v) => {
      Z.put(b, u, v, {t: 'F', s: 0.8});
      Z.gear(b, u, v, [
        ['X', 1.7, -0.5],
        ['B', 1.6, 0.7],
        ['B', 2.3, 0.2],
        ['X', -1.6, 0.8, 0.75]
      ]);
    },
    // stores and loot by a tent's door
    kit = (p, du, dv) => {
      if (p && b() < 0.75)
        Z.gear(b, p[0] + du * 2 + dv * 1.1, p[1] + dv * 2 - du * 1.1, [
          [b() < 0.5 ? 'X' : 'B', 0, 0],
          ...(b() < 0.4 ? [['X', 0.8, 0.5, 0.75]] : [])
        ]);
    },
    // the trench dug downwind of everybody
    latrine = (u, v, a) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      for (let d = -1; d <= 1; d++) {
        const i = Z.iu(u + c * d, v + s * d);
        if (i >= 0 && t[i] < 3 && !S.f[i] && !(S.c[i] & 48)) {
          e[i] = Math.max(-8, e[i] - 1);
          t[i] = 1;
          S.r[i] = 0;
          K.push(i);
        }
      }
      if ([-1.6, 0, 1.6].every(d => Z.free(u - s * 1.1 + c * d, v + c * 1.1 + s * d, 0.3)))
        Z.put(b, u - c * 1.6 - s * 1.1, v - s * 1.6 + c * 1.1, {t: 'l', du: c * 3.2, dv: s * 3.2, s: 0.6});
      for (const d of [-1.6, 0, 1.7])
        if (Z.free(u + s * 1.5 + c * d, v - c * 1.5 + s * d, 0.4))
          Z.put(b, u + s * 1.5 + c * d, v - c * 1.5 + s * d, {t: 'b', s: 0.9});
    },
    // a knoll h high to keep watch from, with two easy ways up
    knoll = (u, v, ru, rv, an, h, ways) => {
      Z.blob(
        u,
        v,
        ru,
        rv,
        an,
        603,
        (i, d) => {
          if (t[i] < 3 && !S.f[i]) e[i] = cl(e[i] + (d < 0.42 && h > 6 ? h : d < 0.42 ? h + 1 : h), -8, 24);
        },
        0.4
      );
      for (const a of ways) {
        const c = Math.cos(a),
          s = Math.sin(a),
          R = Math.hypot(ru * c, rv * s);
        Z.cut(
          [
            [u + c * (R + 3.5), v + s * (R + 3.5)],
            [u + c * (R * 0.9) - s, v + s * (R * 0.9) + c],
            [u + c * R * 0.35, v + s * R * 0.35]
          ],
          2,
          {rough: 0.2}
        );
      }
      Z.rocks(b, u, v, 4, 2.2, 1.2);
    };
  if (kind === 'ring') {
    Z.ground(3);
    const rx = (10 + 2.5 * r()) * q,
      ry = (7.6 + 1.8 * r()) * q,
      an = (r() - 0.5) * 0.9,
      ca = Math.cos(an),
      sa = Math.sin(an),
      E = (a, f) => [
        u0 + Math.cos(a) * rx * f * ca - Math.sin(a) * ry * f * sa,
        v0 + Math.cos(a) * rx * f * sa + Math.sin(a) * ry * f * ca
      ],
      a0 = r() * 6.283,
      in_ = a0 + (Math.PI / 4) * (1 + 2 * r()),
      out = in_ + 2.2 + 1.6 * r(),
      kn = (out - in_ > Math.PI ? (in_ + out) / 2 : (in_ + out) / 2 + Math.PI) + (r() - 0.5) * 0.7;
    trod(u0, v0, rx, ry, an);
    {
      const p = E(kn, 1.42);
      knoll(p[0], p[1], (4.6 + 1.2 * r()) * q + 0.8, (3.6 + r()) * q + 0.8, r() * 3, fs, [kn + Math.PI + 0.4, kn + 1]);
    }
    // the trail in, crooked so the fire cannot be seen from outside; the way out only they know
    const p1 = E(in_, 1.25),
      p2 = E(in_ + 0.35, 1.95),
      x1 = [Math.cos(in_) * (U + 5), Math.sin(in_) * (V + 5)];
    Z.road([[u0, v0 + 1.4], E(in_, 0.8), p1, p2, [x1[0] * 0.7 + p2[0] * 0.1, x1[1] * 0.8], x1], 2, 't', {g: 1});
    const y1 = E(out, 1.2),
      y2 = [Math.cos(out) * (U + 5), Math.sin(out) * (V + 5)];
    Z.road([E(out, 0.7), y1, E(out - 0.4, 1.8), [y2[0] * 0.75, y2[1] * 0.75], y2], 1, 't', {g: 1});
    Z.hearth(b, u0, v0, 1);
    const n = 7 + Math.round(am / 2),
      wo = a => {
        const d = Math.abs(Math.atan2(Math.sin(a - in_), Math.cos(a - in_)));
        return d < 0.42 || Math.abs(Math.atan2(Math.sin(a - out), Math.cos(a - out))) < 0.3;
      },
      ck = kn + (r() < 0.5 ? -1 : 1) * 1.1;
    for (let j = 0; j < n; j++) {
      const a = a0 + (j * 6.283) / n + (b() - 0.5) * 0.35;
      if (wo(a) || Math.abs(Math.atan2(Math.sin(a - ck), Math.cos(a - ck))) < 0.4) continue;
      const p = E(a, (j % 2 ? 0.62 : 0.78) + 0.08 * b()),
        l = Math.hypot(u0 - p[0], v0 - p[1]) || 1;
      kit(
        Z.tent(b, p[0], p[1], (u0 - p[0]) / l, (v0 - p[1]) / l, j === 1 ? 1.25 : 0.88 + 0.14 * b()),
        (u0 - p[0]) / l,
        (v0 - p[1]) / l
      );
    }
    {
      const p = E(ck, 0.72);
      cook(...p);
    }
    {
      const p = E(in_ - 0.55, 0.7);
      if (Z.free(...p, 1.2)) Z.put(b, ...p, {t: 'C', s: 0.95, a: b() * 6});
      Z.gear(b, ...p, [
        ['X', 1.5, 0.8],
        ['B', 1.7, -0.2],
        ['X', 0.8, 1.5, 0.7]
      ]);
    }
    latrine(...E(ck + Math.PI * 0.6, 1.18), an + 1);
    // trunks felled across the trail, with a gap to squeeze through
    if (T > 1) {
      const p = E(in_, 1.3),
        d = [Math.cos(in_), Math.sin(in_)];
      for (const s of [-1, 1])
        Z.put(b, p[0] - d[1] * s * 2 + d[0] * s * 0.6, p[1] + d[0] * s * 2 + d[1] * s * 0.6, {
          t: 'V',
          s: 0.95,
          a: Z.ang(d[0], d[1]) + 1.57 + (b() - 0.5) * 0.4
        });
    }
    const oval = (u, v) => {
      const x = u - u0,
        y = v - v0;
      return Math.hypot((x * ca + y * sa) / rx, (-x * sa + y * ca) / ry);
    };
    Z.wood(wd, (u, v) => {
      const d = oval(u, v) + 0.3 * (vn(u * 0.13, v * 0.13, sd + 604) - 0.5);
      return d < 1.02 ? 0 : d < 1.9 ? 0.85 : 0.25 + 0.75 * sm(0.4, 0.62, vn(u * 0.07, v * 0.07, sd + 605));
    });
    Z.stumps(b, u0, v0, rx * 0.85, rx * 1.1, 6);
    Z.done('ring', [u0, v0, 3.4 * q + 1], {}, (u, v) => oval(u, v) < 1.05);
  } else if (kind === 'rows') {
    Z.ground(2.4);
    const l = Z.across(r, u0, v0 - 3 * q, V * 0.28),
      s0 = l.q(u0, v0 - 3 * q)[0],
      g = 1,
      P = (s, d) => l.pt(s0 + s, d * g),
      tn = l.tan(s0),
      dv = [-tn[3], tn[2]],
      nr = q < 0.8 ? 1 : 2,
      L = (11 + 3 * r()) * q,
      hs_ = r() < 0.5 ? -1 : 1;
    Z.road(
      l.C.filter((_, j) => j % 5 === 0 || j === l.C.length - 1),
      2,
      'd'
    );
    trod(...P(0, 8 * q), L + 3, 6.5 * q, Math.atan2(tn[3], tn[2]));
    // wagons drawn up along the road, pole to tail, with a gap to walk through; barrels and crates in their lee
    const gap = (r() - 0.5) * L * 0.8;
    for (let s = -L; s <= L; s += 3.1) {
      if (Math.abs(s - gap) < 2) continue;
      const p = P(s, 3.1 + 0.5 * (b() - 0.5)),
        tt = l.tan(s0 + s);
      if (b() < 0.86 && Z.free(...p, 1.1))
        Z.put(b, ...p, {t: 'C', s: 1, a: Z.ang(tt[2], tt[3]) + 1.57 + (b() - 0.5) * 0.25});
      if (b() < 0.5)
        Z.gear(b, ...P(s + 1.2, 4.7), [
          [b() < 0.5 ? 'X' : 'B', 0, 0],
          ['B', 0.8, 0.2]
        ]);
    }
    // rows of tents, their doors all to the road; the second row stands in the gaps of the first; a fire at each end
    Z.hearth(b, ...P(gap + (gap > 0 ? -3 : 3), 5.9), 0.9);
    for (let w = 0; w < nr; w++)
      for (let s = -L + 1 + w * 2; s <= L - 1; s += 4.2) {
        if (Math.abs(s - gap) < 1.8 || b() < 0.12) continue;
        const p = P(s, (8 + w * 4.8) * Math.max(0.85, q) + 0.3 * b());
        kit(Z.tent(b, ...p, -dv[0] * g, -dv[1] * g, 0.9 + 0.1 * b()), -dv[0], -dv[1]);
      }
    {
      const p = P(-hs_ * (L + 3.4), 8.5 * q);
      trod(...p, 3.4, 3);
      cook(...p);
    }
    // horses behind: a rail and rope pen, hay, mud
    {
      const p = P(hs_ * (L - 3), (nr > 1 ? 18 : 13) * q + 1),
        a = Math.round(p[0]) - 4,
        c = Math.round(p[1]) - 2,
        pen = Z.box(a, c, 8, 5);
      if (pen.length === 40 && pen.every(i => t[i] < 3 && !(S.c[i] & 48))) {
        const m = new Uint8Array(N);
        for (const i of pen) {
          m[i] = 1;
          S.r[i] = vn((i % W) * 0.5, ((i / W) | 0) * 0.5, sd + 606) > 0.55 ? 3 : 0;
          t[i] = 1;
          K.push(i);
        }
        PR = PR.filter(o => !m[(o.y | 0) * W + (o.x | 0)]);
        Z.ring(m, 130, {skip: (u, v) => Math.abs(u - a - 4) < 1.1 && v < c + 1});
        Z.gear(b, a + 4, c + 2.5, [
          ['Y', -2.6, 0.8],
          ['Y', -1.6, 1.3, 0.7],
          ['B', 2.8, -1.2]
        ]);
      }
    }
    latrine(...P(-hs_ * (L * 0.4), (nr > 1 ? 20 : 15) * q), Math.atan2(tn[3], tn[2]));
    // over the road a bank to post a watch on
    {
      const p = P(hs_ * (5 + 5 * r()), -(7.5 + 1.5 * r()) * q - 1);
      knoll(...p, (6.5 + 2 * r()) * q, (3.8 + r()) * q + 0.6, Math.atan2(tn[3], tn[2]) + (r() - 0.5) * 0.4, fs, [
        Math.atan2(-dv[1], -dv[0]) + 1.25,
        Math.atan2(-dv[1], -dv[0]) - 1.25
      ]);
    }
    Z.wood(wd, (u, v) => {
      const p = l.q(u, v),
        d = p[1] * g,
        s = p[0] - s0;
      return d > (nr > 1 ? 20 : 15) * q + 2
        ? 0.85 * sm(0.25, 0.45, vn(u * 0.08, v * 0.08, sd + 607))
        : Math.abs(s) > L + 7 && d > 4
          ? 0.7 * sm(0.42, 0.6, vn(u * 0.09, v * 0.09, sd + 607))
          : 0;
    });
    Z.done('rows', [...P(gap * 0.4, 7 * q), 3.4 * q + 1], {}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[0] - s0) < L + 3 && p[1] * g > 0 && p[1] * g < 16 * q;
    });
  } else if (kind === 'bluff') {
    Z.ground(2);
    const l = Z.across(r, u0, v0 - 4 * q, V * 0.24, {form: r() < 0.6 ? 'bow' : 'ess'}),
      F = l.field(),
      s0 = l.q(u0, v0 - 4 * q)[0],
      n2 = fs < 8 ? 2 : 1,
      w1 = (6.5 + 2.5 * r()) * q,
      P = (s, d) => l.pt(s0 + s, d),
      g = r() < 0.5 ? -1 : 1,
      sc_ = (r() - 0.5) * 10,
      sl_ = (19 + 6 * r()) * q;
    Z.each((i, u, v, x, y) => {
      const d = -F.d[i] + 1.1 * Z.n(x, y, 0.17, 608),
        s = F.s[i] - s0,
        w2 = w1 + 2.4 * Z.n(x, y, 0.1, 609) + Math.max(0, Math.abs(s - sc_) - sl_) ** 1.35 * 0.55;
      if (d > 0) e[i] = Math.round(e[i] + fs * (n2 > 1 && d > w2 ? 2 : 1));
      if (d > 0 && hash(x, y, sd + 610) < 0.18 && d < 2) t[i] = 2;
    });
    // up to it: a gully behind the tents, the beaten path round the end, and a way down the back
    const up1 = g * (8 + 3 * r()) * q,
      up2 = -g * (14 + 4 * r()) * q;
    Z.cut(
      [
        P(up1 + 3 * g, 3.5),
        P(up1 + 1.4 * g, 0.8),
        P(up1, -2),
        ...(n2 > 1 ? [P(up1 - 2.5 * g, -w1 - 0.5), P(up1 - 3 * g, -w1 - 4)] : [])
      ],
      2,
      {rough: 0.45}
    );
    Z.road(
      [
        P(up2 + 6 * g, 6 * q),
        P(up2, 2.5),
        P(up2 - 3 * g, -2.5),
        ...(n2 > 1 ? [P(up2 + 1 * g, -w1), P(up2 + 4 * g, -w1 - 4)] : []),
        [P(up2, 0)[0] * 1.1, -V - 4]
      ],
      1,
      't',
      {g: 1.4, cut: 1}
    );
    trod(...P(0, 7 * q), 11 * q + 2, 5.5 * q, Math.atan2(l.tan(s0)[3], l.tan(s0)[2]));
    {
      const a = P(-g * 4, 5 * q),
        c = P(-g * 9, 14 * q);
      Z.road([a, P(-g * 6, 10 * q), c, [c[0] + (r() - 0.5) * 14, V + 4]], 2, 't');
    }
    // a spring at the foot of the rock, running off to one side
    {
      const sp = P(g * (13 + 2 * r()) * q, 1.6),
        e1 = [sp[0] + g * 7 * q, sp[1] + 7 * q],
        e2 = [g * (U + 5), e1[1] + (4 + 8 * r())];
      Z.stream(
        [sp, [sp[0] + g * 2, sp[1] + 3], e1, [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2 + (r() - 0.5) * 5], e2],
        0.75,
        {bank: s => s < 3}
      );
      Z.blob(sp[0], sp[1] + 1, 2.1, 1.6, 0, 611, i => {
        if (!S.f[i] && e[i] < fs) {
          t[i] = 3;
          e[i] = -1;
          S.r[i] = 0;
        }
      });
    }
    Z.hearth(b, ...P(0, 9.6 * q), 1);
    const n = 4 + Math.round(am / 2);
    for (let j = 0; j < n; j++) {
      const s = (j - (n - 1) / 2) * 4.3 * Math.max(0.8, q) + (b() - 0.5) * 1.2,
        d = (3.2 + 2.4 * b() + (j % 2 ? 3.4 : 0)) * Math.max(0.9, q);
      if (Math.abs(s - up1) < 2.6) continue;
      kit(
        Z.tent(
          b,
          ...P(s, d),
          ...(([a, c], [x, y]) => {
            const h = Math.hypot(a - x, c - y) || 1;
            return [(a - x) / h, (c - y) / h];
          })(P(0, 9 * q), P(s, d)),
          j === n >> 1 ? 1.2 : 0.92
        ),
        0,
        1
      );
    }
    cook(...P(g * 8 * q, 10.5 * q));
    latrine(...P(-up2 * 0.95, 12 * q), 0.4);
    Z.gear(b, ...P(-g * 8 * q, 9 * q), [
      ['C', 0, 0, 0.95],
      ['X', 1.7, 0.5],
      ['B', 1.5, -0.6]
    ]);
    // the lookout's post: a windbreak of logs at the edge, a small fire behind it
    {
      const p = P(g * 1.5, -2),
        h = l.tan(s0 + g * 1.5);
      Z.put(b, p[0] - h[2] * 1.7, p[1] - h[3] * 1.7, {t: 'l', du: h[2] * 3.4, dv: h[3] * 3.4, s: 1});
      Z.gear(b, ...P(g * 1.5, -3.8), [
        ['F', 0, 0, 0.6],
        ['X', 1.3, 0.2, 0.75]
      ]);
      if (T > 1) Z.tent(b, ...P(-g * 3, -4.4), h[3], -h[2], 0.85);
    }
    Z.wood(wd, (u, v) => {
      const p = l.q(u, v),
        d = p[1],
        s = p[0] - s0;
      return d < -4
        ? 0.75 * sm(0.35, 0.55, vn(u * 0.08, v * 0.08, sd + 612))
        : d > 14 * q && Math.abs(s + g * 7) > 3
          ? 0.75 * sm(0.4, 0.58, vn(u * 0.08, v * 0.08, sd + 613))
          : Math.abs(s) > 17 * q
            ? 0.6 * sm(0.4, 0.55, vn(u * 0.1, v * 0.1, sd + 612))
            : 0;
    });
    Z.smooth();
    Z.done('bluff', [...P(0, 7.6 * q), 3.6 * q + 1], {}, (u, v) => {
      const p = l.q(u, v);
      return Math.abs(p[0] - s0) < 13 * q && p[1] > -4 && p[1] < 14 * q;
    });
  } else {
    Z.ground(2.4);
    const g = r() < 0.5 ? -1 : 1,
      lean = (r() - 0.5) * U * 0.55,
      j = () => (r() - 0.5) * 9,
      ws = Z.stream(
        [
          [u0 + lean, -V - 7],
          [u0 + lean * 0.6 + j(), -V * 0.55],
          [u0 - 0.5, v0 - 5 * q],
          [u0 + 0.5, v0 + 5 * q],
          [u0 - lean * 0.6 + j(), V * 0.55],
          [u0 - lean + j(), V + 7]
        ],
        1.5
      ),
      sm_ = ws.q(u0, v0)[0],
      P = (s, d) => ws.pt(sm_ + s, d * g),
      sg = ws.q(u0 + g * 5, v0)[1] * g > 0 ? 1 : -1,
      Q = (s, d) => P(s, d * sg),
      kn = Q((r() - 0.5) * 4, (10 + 2 * r()) * q);
    knoll(...kn, (6.4 + 1.3 * r()) * q, (5.2 + r()) * q, r() * 3, fs, [
      g > 0 ? Math.PI - 0.3 : 0.3,
      (g > 0 ? Math.PI : 0) + (r() < 0.5 ? 1 : -1) * 2.1
    ]);
    trod(...Q(0, -7.5 * q), 6.5 * q, 8 * q);
    trod(...Q(5 * q, 4 * q), 3.6, 3);
    // two trunks laid side by side for a bridge, adzed flat; the ford a little way along; the trail that comes down to them
    const br = (r() - 0.5) * 3,
      B = Z.bridge(...ws.pt(sm_ + br, 0), 'u', 1, 1, {bare: 1}),
      f0 = (r() < 0.5 ? -1 : 1) * (10 + 3 * r()) * q;
    Z.road([Q(f0 - 1, -9 * q), Q(f0, -3), Q(f0, 0), Q(f0, 3), Q(f0 + 1, 8 * q)], 2, 't', {ford: 1, cut: 1});
    const e0 = B ? (g * sg > 0 ? B.a : B.b) : Q(br, -3),
      e1 = B ? (g * sg > 0 ? B.b : B.a) : Q(br, 3),
      A0 =
        B && (B.a[0] - kn[0]) ** 2 + (B.a[1] - kn[1]) ** 2 < (B.b[0] - kn[0]) ** 2 + (B.b[1] - kn[1]) ** 2
          ? [B.b, B.a]
          : B
            ? [B.a, B.b]
            : [Q(br, -3), Q(br, 3)],
      rim = [-g * (U + 4), v0 + (r() - 0.5) * V * 1.2];
    Z.road([A0[0], [A0[0][0] - g * 3, A0[0][1]], Q(br, -9 * q), [rim[0] * 0.6, rim[1] * 0.7 + v0 * 0.3], rim], 1, 't');
    Z.road(
      [
        A0[1],
        [A0[1][0] + g * 2, A0[1][1] + (f0 > 0 ? 1.5 : -1.5)],
        Q(f0 * 0.5 + br * 0.5, 5.5 * q),
        Q(f0 + 1, 8 * q),
        [g * U * 0.6, v0 + f0 * 1.3],
        [g * (U + 4), v0 + f0 * (1 + r())]
      ],
      1,
      't',
      {cut: 1}
    );
    Z.tent(b, kn[0] + g * 0.5, kn[1], -g, 0.1, 1.3);
    Z.gear(b, ...kn, [
      ['F', -g * 2.8, 1.4, 0.7],
      ['X', g * 1.6, -2, 0.9],
      ['X', g * 2.3, -1.4, 0.8],
      ['B', g * 1.4, 2.2, 0.8]
    ]);
    Z.hearth(b, ...Q(0, -8 * q), 1);
    const n = 5 + Math.round(am / 2);
    for (let y = 0; y < n; y++) {
      const a = (y / n) * 6.283 + 0.4,
        c = Q(0, -8 * q),
        p = [c[0] + Math.cos(a) * 5.2 * Math.max(0.9, q), c[1] + Math.sin(a) * 6.6 * Math.max(0.9, q)],
        h = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
      if (b() < 0.1) continue;
      kit(
        Z.tent(b, ...p, (c[0] - p[0]) / h, (c[1] - p[1]) / h, 0.88 + 0.12 * b()),
        (c[0] - p[0]) / h,
        (c[1] - p[1]) / h
      );
    }
    cook(...Q(f0 > 0 ? -7 * q : 7 * q, -4.6));
    latrine(...Q(f0 > 0 ? 9 * q : -9 * q, -13 * q), 0.6);
    {
      const p = Q(f0 * 0.62, -5);
      if (Z.free(...p, 1.1)) Z.put(b, ...p, {t: 'C', s: 0.95, a: b() * 6});
    }
    if (T > 1) {
      const p = [A0[1][0] + g * 2.2, A0[1][1] - (f0 > 0 ? 1.8 : -1.8)];
      Z.put(b, ...p, {t: 'V', s: 0.95, a: Z.ang(1, 0)});
    }
    Z.wood(wd, (u, v) => {
      const p = ws.q(u, v),
        d = Math.abs(p[1]),
        c = Q(0, -8 * q),
        m = Math.min(Math.hypot((u - c[0]) / 8.5, (v - c[1]) / 10) / q, Math.hypot(u - kn[0], v - kn[1]) / (8 * q));
      return d < 2.6 || m < 1.05
        ? 0
        : m < 1.8
          ? 0.8 * sm(0.3, 0.4, vn(u * 0.1, v * 0.1, sd + 615))
          : 0.8 * sm(0.4, 0.56, vn(u * 0.08, v * 0.08, sd + 614));
    });
    Z.smooth();
    Z.done('stream', [...Q(0, -7 * q), 3.6 * q + 1], {}, (u, v) => {
      const c = Q(0, -8 * q);
      return Math.hypot((u - c[0]) / 8, (v - c[1]) / 9) < q || Math.hypot(u - kn[0], v - kn[1]) < 6 * q;
    });
  }
};
// Farm
//   yard  house, barn and byre round a walled yard, the road at its gate, fields and an orchard against its back
//   lane  a long farm strung out along a lane, its buildings on alternate sides, narrow fields running back from them
//   moat  an old house on a moated island with its barn and orchard, one bridge in front and a plank behind
//   hill  a hill farm on terraces: the barn dug into the slope, stone steps, a lane that climbs across the fields
LAYOUTS.farm = ['yard', 'lane', 'moat', 'hill'];
SCF.farm = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'farm'),
    kind = layOf('farm'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.65, 1.1),
    b = Z.R_('yard'),
    f = Z.R_('fields'),
    N = W * H,
    u0 = Math.round((r() - 0.5) * U * 0.4),
    v0 = Math.round((r() - 0.5) * V * 0.26),
    FT = ['crop', 'crop', 'plough', 'grass', 'pasture', 'crop'],
    ED = ['hedge', 'hedge', 'stone', 'fence'],
    pick = a => a[Math.floor(f() * a.length)];
  const earth = (m, p) => {
      for (let i = 0; i < N; i++)
        if (m[i] && t[i] < 3 && !S.f[i]) {
          S.r[i] = 0;
          K.push(i);
          if (vn((i % W) * 0.3, ((i / W) | 0) * 0.3, sd + 623) < (p || 0.6)) t[i] = 1;
        }
    },
    rail = (a, c, w, h, gap) => {
      const m = Z.rect(a, c, w, h);
      let n = 0;
      for (let i = 0; i < N; i++)
        if (m[i]) {
          if (S.f[i] || t[i] > 2 || S.c[i] & 48) return;
          n++;
        }
      if (n < w * h) return;
      for (let i = 0; i < N; i++)
        if (m[i]) {
          Z.taken[i] = 1;
          t[i] = 1;
          S.r[i] = vn((i % W) * 0.5, ((i / W) | 0) * 0.5, sd + 624) > 0.45 ? 3 : 0;
          K.push(i);
        }
      PR = PR.filter(p => !p.g || p.bid || !m[(p.y | 0) * W + (p.x | 0)]);
      Z.ring(m, 130, {skip: (u, v) => Math.hypot(u - gap[0], v - gap[1]) < 1});
      Z.gear(b, a + w / 2, c + h / 2, [
        ['Y', -w * 0.25, h * 0.2, 0.75],
        ['B', w * 0.3, -h * 0.25, 0.8]
      ]);
    },
    well = (u, v) => {
      if (Z.free(u, v, 0.9)) {
        Z.put(b, u, v, {t: 'E', s: 1, a: 0});
        return 1;
      }
    },
    stack = (u, v, n) => {
      for (let j = 0; j < n; j++) {
        const x = u + (j % 2) * 1.3 + (b() - 0.5) * 0.3,
          y = v + (j >> 1) * 1.2;
        if (Z.free(x, y, 0.6)) Z.put(b, x, y, {t: 'Y', s: 0.85 + 0.2 * b()});
      }
    },
    logs = (u, v) => {
      for (let j = 0; j < 3; j++)
        if (Z.free(u, v + j * 0.5, 0.2))
          Z.put(b, u - 0.9, v + j * 0.5, {t: 'l', du: 1.8, dv: (b() - 0.5) * 0.2, s: 0.75});
    };
  if (kind === 'yard') {
    Z.ground(1.8, 20);
    const g = r() < 0.5 ? -1 : 1,
      hx = Math.round((10 + 2 * r()) * q),
      hy = Math.round((8 + 1.5 * r()) * q),
      X0 = u0 - hx,
      X1 = u0 + hx,
      Y0 = v0 - hy,
      Y1 = v0 + hy,
      m = Z.rect(X0, Y0, 2 * hx, 2 * hy);
    {
      let h = 0,
        n = 0;
      for (let i = 0; i < N; i++)
        if (m[i]) {
          h += e[i];
          n++;
        }
      h = Math.round(h / (n || 1));
      for (let i = 0; i < N; i++) if (m[i]) e[i] = h;
    }
    earth(m, 0.62);
    const gc = u0 + Math.round((r() - 0.5) * hx * 0.7),
      far = [gc + (r() - 0.5) * U * 0.7, V + 4],
      bk = [u0 - g * Math.round(hx * 0.4), Y0];
    Z.road([[gc, v0 + 1], [gc, Y1 + 1], [gc + (far[0] - gc) * 0.25, Y1 + (V - Y1) * 0.5], far], 2, 'd');
    Z.road(
      [
        [u0 + (bk[0] - u0) * 0.5, v0 - 1.5],
        [bk[0], Y0 - 1],
        [bk[0] - g * 3, Y0 - (V + Y0) * 0.5],
        [bk[0] - g * (6 + 8 * r()), -V - 4]
      ],
      1,
      't'
    );
    // house to one side facing the yard, barn along the other, the byre at the back
    Z.house(g > 0 ? X0 + 1 : X1 - 7, v0 - 3, g > 0 ? X0 + 6 : X1 - 2, v0 + 4, g, 0, {k: 'farm'});
    Z.house(g > 0 ? X1 - 7 : X0 + 1, Y0 + 2, g > 0 ? X1 - 2 : X0 + 6, Y0 + 10, -g, 0, {k: 'barn'});
    {
      const a = Math.round(u0 - 3 + g * 0.5);
      if (Math.abs(a + 2 - bk[0]) > 3) Z.house(a, Y0 + 1, a + 4, Y0 + 4, 0, 1, {k: 'store', rooms: 0});
      else Z.house(a + g * 4, Y0 + 1, a + g * 4 + 4, Y0 + 4, 0, 1, {k: 'store', rooms: 0});
    }
    rail(g > 0 ? X1 - 7 : X0 + 1, Y1 - 6, 6, 5, [g > 0 ? X1 - 7 : X0 + 7, Y1 - 3.5]);
    well(gc - g * 3.2, v0 - 1.5);
    Z.gear(b, gc + g * 3.4, v0 - 2.5, [['C', 0, 0, 0.95]]);
    stack(g > 0 ? X1 - 9.2 : X0 + 8, Y0 + 4, 3);
    logs(g > 0 ? X0 + 3 : X1 - 3, Y1 - 2);
    Z.gear(b, g > 0 ? X0 + 7.6 : X1 - 7.6, v0 + 2, [
      ['B', 0, 0],
      ['X', 0.1, 0.9, 0.8]
    ]);
    Z.edge(b, m, r() < 0.6 ? 'stone' : 'hedge', [
      [gc, Y1, 1.8],
      [bk[0], Y0, 1.2],
      [g > 0 ? X1 : X0, v0 + 2, 1.4]
    ]);
    // the garden by the house, an orchard behind, fields round about sharing their hedges with the yard
    const s1 = g > 0 ? X0 : X1,
      W1 = Math.round((9 + 4 * r()) * q),
      H1 = Math.round((10 + 3 * r()) * q),
      A = (a, c, w, h, ty, ed, gp) => Z.field(f, Z.rect(a, c, w, h), ty, ed, gp);
    A(g > 0 ? s1 - 7 : s1, v0 - 4, 7, 8, 'garden', 'fence', [
      [s1, v0 + 1, 1.2],
      [s1 - g * 7, v0 - 1, 1.1]
    ]);
    A(g > 0 ? X1 - W1 - 1 : X0 + 1, Y0 - H1 - 1, W1, H1, 'orchard', 'hedge', [
      [u0 + g * 4, Y0 - 1, 1.4],
      [g > 0 ? X1 - 1 : X0 + 1, Y0 - H1 * 0.6, 1.3]
    ]);
    A(g > 0 ? X0 - 6 : X1 - W1 + 4, Y0 - H1 - 2, W1, H1 - 1, pick(FT), pick(ED), [[u0 - g * 8, Y0 - 3, 1.4]]);
    A(g > 0 ? X1 + 1 : X0 - W1 - 5, v0 - 3, W1 + 4, H1 + 1, pick(FT), pick(ED), [
      [g > 0 ? X1 + 1 : X0 - 1, v0 + 2, 1.5],
      [g > 0 ? X1 + W1 : X0 - W1, v0 + 4, 1.5]
    ]);
    A(g > 0 ? X1 + 2 : X0 - W1 - 3, Y0 - 6, W1 + 1, H1 - 2, pick(FT), pick(ED), [
      [g > 0 ? X1 + 6 : X0 - 6, v0 - 3, 1.5]
    ]);
    A(g > 0 ? X0 - W1 - 2 : X1 + 2, Y1 - 3, W1, H1, pick(FT), pick(ED), [
      [g > 0 ? X0 - 3 : X1 + 3, Y1 + 2, 1.5],
      [s1 - g * 6, Y1 - 3, 1.4]
    ]);
    A(gc + 3, Y1 + 3, W1 + 3, H1 - 1, 'crop', pick(ED), [[gc + 3, Y1 + 6, 1.5]]);
    Z.done(
      'yard',
      [u0 + (gc - u0) * 0.4, v0 + 1, 4.4 * q],
      {},
      (u, v) => u > X0 - 1 && u < X1 + 1 && v > Y0 - 1 && v < Y1 + 1
    );
  } else if (kind === 'lane') {
    Z.ground(2, 20);
    const l = Z.across(r, u0, v0, V * 0.34),
      s0 = l.q(u0, v0)[0],
      g = r() < 0.5 ? -1 : 1,
      Y = u => {
        let b_ = null;
        for (const [a, c] of l.C) if (b_ === null || Math.abs(a - u) < Math.abs(b_[0] - u)) b_ = [a, c];
        return b_[1];
      };
    Z.road(
      l.C.filter((_, j) => j % 5 === 0 || j === l.C.length - 1),
      2,
      'd',
      {g: 0.7}
    );
    // [along, side, long, deep, what]: each stands back from the lane on its own side
    const at = [],
      B = (du, s, w, h, o, gap) => {
        const a = Math.round(u0 + du * q),
          y = Y(a + w / 2),
          lo = s > 0 ? Math.max(Y(a), Y(a + w), y) : Math.min(Y(a), Y(a + w), y),
          c = s > 0 ? Math.ceil(lo + (gap || 2.2)) : Math.floor(lo - (gap || 2.2) - h),
          H_ = Z.house(a, c, a + w - 1, c + h - 1, 0, -s, o);
        if (H_) at.push([a, c, w, h, s]);
        return H_;
      };
    B(-3, -g, 9, 6, {k: 'farm'}, 2);
    B(-17, g, 10, 7, {k: 'barn'}, 2.4);
    B(9, g, 8, 5, {k: 'store', rooms: 0}, 1.8);
    if (k > 0.8 || r() < 0.5) B(-26, -g, 5, 4, {k: 'cottage'}, 2);
    B(19, -g, 6, 5, {k: 'cottage'}, 2.2);
    {
      const a = Math.round(u0 + 1 * q),
        y = Y(a + 3);
      rail(a - 2, g > 0 ? Math.ceil(y + 2) : Math.floor(y - 7), 7, 5, [
        a + 1.5,
        g > 0 ? Math.ceil(y + 2) : Math.floor(y - 2)
      ]);
    }
    {
      const m = Z.mask((u, v) => Math.abs(u - u0) < 12 * q && Math.abs(v - Y(u)) < 8);
      earth(m, 0.42);
    }
    well(u0 + 7 * q, Y(u0 + 7 * q) - g * 3.2);
    {
      const x = u0 - 7 * q;
      Z.gear(b, x, Y(x) + g * 2.6, [
        ['C', 0, 0, 0.95, Z.ang(1, 0.2)],
        ['X', 1.9, 0.3 * g]
      ]);
    }
    stack(u0 - 20 * q, Y(u0 - 20 * q) + g * 5, 4);
    logs(u0 + 8 * q, Y(u0 + 8 * q) - g * 5.2);
    // strips running back from the lane, each behind its house, hedged down their length
    for (const s of [-1, 1]) {
      let a = -U * 0.72;
      while (a < U * 0.7) {
        const w = Math.round(6 + 4 * f()),
          c = u0 * 0.4 + a,
          y = Y(c + w / 2),
          h = Math.round((11 + 7 * f()) * Math.max(0.7, q)),
          has = at.find(o => o[4] === s && o[0] < c + w + 1 && o[0] + o[2] > c - 1),
          y0 = has ? (s > 0 ? has[1] + has[3] + 1 : has[1] - 1) : y + s * 2.4,
          ty = has ? (f() < 0.6 ? 'garden' : 'orchard') : f() < 0.14 ? 'orchard' : pick(FT),
          hh = has && ty === 'garden' ? 6 : h;
        Z.field(
          f,
          Z.mask(
            (u, v) =>
              u > c &&
              u < c + w &&
              (s > 0 ? v > Math.max(y0, Y(u) + 2.4) && v < y0 + hh : v < Math.min(y0, Y(u) - 2.4) && v > y0 - hh)
          ),
          ty,
          ty === 'garden' ? 'fence' : pick(ED),
          [
            [c + w / 2, y0, 1.6],
            [c + w / 2 + 2, y0 + s * hh, 1.4],
            [c, y0 + s * hh * 0.6, 1.2]
          ]
        );
        a += w + (f() < 0.4 ? 2.5 : 0.4);
      }
    }
    // a green way between the fields, round the back of the farm
    Z.done(
      'lane',
      [u0 + 1, Y(u0 + 1) + 0.5, 4.6 * q],
      {},
      (u, v) => Math.abs(u - u0) < 14 * q && Math.abs(v - Y(u)) < 9
    );
  } else if (kind === 'moat') {
    Z.ground(1.6, 20);
    const g = r() < 0.5 ? -1 : 1,
      hx = Math.round((10.5 + 2 * r()) * q),
      hy = Math.round((8 + 1.6 * r()) * q),
      out = 1 + Math.round(r()),
      m = Z.mask((u, v, x, y) => {
        const a = hx - Math.abs(u - u0),
          c = hy - Math.abs(v - v0);
        return a > 0 && c > 0 && a + c > 2.4 + 1.4 * Z.n(x, y, 0.3, 625);
      }),
      dO = distTo(m, 12),
      mw = 2.6 + 0.5 * r();
    let h0 = 1;
    Z.each((i, u, v, x, y) => {
      const w = mw + 0.7 * Z.n(x, y, 0.25, 626);
      if (m[i]) {
        e[i] = h0;
        S.r[i] = 0;
      } else if (dO[i] < w) {
        t[i] = 3;
        e[i] = -1;
        S.r[i] = 0;
      } else if (dO[i] < w + 4) e[i] = Math.min(e[i], Math.max(0, Math.round((dO[i] - w) * 0.8)));
    });
    // a stream fills the moat at one corner and leaves it at another, where it has silted up enough to wade
    const s1 = r() < 0.5 ? -1 : 1,
      c1 = [u0 - g * (hx + 1.5), v0 - s1 * hy * 0.4],
      c2 = [u0 + g * (hx + 1.4), v0 + s1 * hy * 0.55];
    Z.stream(
      [
        [-g * (U + 7), v0 - s1 * V * (0.3 + 0.5 * r())],
        [(c1[0] - g * U) * 0.5, c1[1] - s1 * (3 + 5 * r())],
        [c1[0] - g * 2, c1[1]],
        c1
      ],
      1
    );
    Z.stream(
      [
        c2,
        [c2[0] + g * 2, c2[1] + 0.5],
        [(c2[0] + g * U) * 0.5, c2[1] + s1 * (2 + 6 * r())],
        [g * (U + 7), v0 + s1 * V * (0.3 + 0.5 * r())]
      ],
      1
    );
    Z.blob(
      c2[0] + g * 0.2,
      c2[1] - s1 * 3,
      2.4,
      2.1,
      0,
      627,
      i => {
        if (t[i] === 3) {
          t[i] = 1;
          e[i] = 0;
          S.r[i] = 3;
        }
      },
      0.4
    );
    const gc = u0 + Math.round((r() - 0.5) * hx * 0.9),
      B1 = Z.bridge(gc + 0.5, v0 + hy + 2, 'v', 2, 1),
      p1 = B1
        ? B1.a[1] > B1.b[1]
          ? [B1.a, B1.b]
          : [B1.b, B1.a]
        : [
            [gc, v0 + hy + 4],
            [gc, v0 + hy - 1]
          ],
      far = [gc + (r() - 0.5) * U * 0.9, V + 4];
    Z.road([p1[0], [p1[0][0], p1[0][1] + 3], [gc + (far[0] - gc) * 0.3, (p1[0][1] + V) * 0.5], far], 2, 'd');
    Z.road([[u0, v0 + 1], [gc, v0 + hy * 0.5], p1[1]], 2, 'd');
    const bc = u0 - g * Math.round(hx * (0.3 + 0.3 * r())),
      B2 = Z.bridge(bc + 0.5, v0 - hy - 2, 'v', 1, 1, {bare: 1}),
      p2 = B2 ? (B2.a[1] < B2.b[1] ? B2.a : B2.b) : [bc, v0 - hy - 4];
    Z.road(
      [p2, [p2[0], p2[1] - 3], [p2[0] - g * (4 + 6 * r()), -V * 0.72], [p2[0] - g * (6 + 10 * r()), -V - 4]],
      1,
      't'
    );
    // on the island: the house by the water, the barn across from it, the orchard in the quiet corner
    Z.house(g > 0 ? u0 - hx + 2 : u0 + hx - 9, v0 - 4, g > 0 ? u0 - hx + 8 : u0 + hx - 3, v0 + 2, g, 0, {
      k: r() < 0.5 ? 'farm' : 'house',
      mat: 3
    });
    Z.house(
      g > 0 ? u0 + hx - 9 : u0 + 2 - hx,
      v0 + hy - 8 < v0 - 1 ? v0 - 1 : v0 + hy - 8,
      g > 0 ? u0 + hx - 3 : u0 - hx + 8,
      v0 + hy - 3,
      -g,
      0,
      {k: 'barn'}
    );
    Z.field(
      f,
      Z.mask((u, v, x, y, i) => m[i] && (u - u0) * g > 1 && v < v0 - 1.4 && v > v0 - hy + 1 && (u - u0) * g < hx - 1),
      'orchard'
    );
    {
      const mm = Z.mask((u, v, x, y, i) => m[i] && !(v < v0 - 1 && (u - u0) * g > 0));
      earth(mm, 0.5);
    }
    well(u0 - g * 1.6, v0 - hy * 0.45);
    Z.gear(b, u0 + g * 0.5, v0 + 2.8, [
      ['C', 0, 0, 0.9],
      ['X', 1.9, 0.6]
    ]);
    stack(u0 - g * 2.5, v0 + hy - 3.4, 2);
    logs(u0 - g * (hx - 4), v0 + 4.4);
    {
      const a = Z.iu(u0, v0 + hy + 1),
        p = [u0 + g * hx * 0.5, v0 - hy - 1.6];
      if (Z.iu(...p) >= 0 && t[Z.iu(...p)] === 3) Z.put(b, ...p, {t: 'A', s: 0.7, a: Z.ang(1, 0.15)});
    }
    const w2 = Math.round((9 + 4 * f()) * q),
      o1 = hy + 7;
    for (const [a, c, w, h] of [
      [gc + 3, v0 + o1, w2 + 4, Math.round(8 * q)],
      [gc - w2 - 8, v0 + o1, w2 + 4, Math.round(9 * q)],
      [u0 - g * (hx + 8) - (g > 0 ? w2 : 0), v0 - 4, w2, Math.round(11 * q)],
      [u0 + g * (hx + 8) - (g > 0 ? 0 : w2), v0 - hy - 3, w2, Math.round(12 * q)],
      [u0 + g * 2 - (g > 0 ? 0 : w2), v0 - hy - 7 - Math.round(10 * q), w2, Math.round(10 * q)]
    ])
      Z.field(f, Z.rect(Math.round(a), c, w, h), pick(FT), pick(ED), [
        [a + w / 2, c, 1.5],
        [a + w / 2, c + h, 1.5],
        [a, c + h / 2, 1.4],
        [a + w, c + h * 0.4, 1.4]
      ]);
    Z.done('moat', [u0, v0 + 0.5, 4.6 * q], {}, (u, v, i) => m[i] || dO[i] < mw + 1);
  } else {
    const h = cl(hgt(2), 3, 7),
      wv = [0, 1, 2].map(j => [r() * 9, 0.6 + 0.5 * r()]),
      lip = (j, u) => v0 + [8.5, -1.5, -11.5][j] * q + wv[j][1] * 2.6 * Math.sin(u * 0.075 + wv[j][0]) + u * 0.05 * r_0,
      r_0 = (r() - 0.5) * 2.4,
      g = r() < 0.5 ? -1 : 1,
      lev = (u, v) => (v < lip(0, u) ? 1 : 0) + (v < lip(1, u) ? 1 : 0) + (v < lip(2, u) ? 1 : 0);
    Z.each((i, u, v, x, y) => {
      const L = lev(u, v);
      e[i] = L * h + Math.round(fbm(x / 18, y / 18, sd + 3) * 1.4);
      t[i] = 0;
      S.r[i] = 0;
      if (L && (lev(u, v + 1) < L || lev(u + 1, v) < L || lev(u - 1, v) < L)) S.c[i] |= 64;
    });
    // house and yard on the middle terrace; the barn below it with its back dug into the bank; the lane climbs across to both
    const Lv = j => j * h + 1,
      hv = Math.round(lip(1, u0 + g * 3)) + 2,
      bu = u0 - g * Math.round(9 * q),
      top = Math.round(Math.max(lip(0, bu - 4), lip(0, bu + 4)));
    {
      const c = [u0 - g * 3, Math.round((lip(1, u0) + lip(0, u0)) / 2)];
      Z.level(c[0], c[1], 5 * q, h + 1, 2);
    }
    const H1 = Z.house(g > 0 ? u0 + 2 : u0 - 9, hv, g > 0 ? u0 + 8 : u0 - 3, hv + 4, -g, 0, {k: 'farm', h: h + 1}),
      B = Z.house(bu - 4, top, bu + 4, top + 5, 0, 1, {k: 'barn', h: 1});
    const yv = u => (lip(1, u) + lip(0, u)) / 2 + 1.5,
      a1 = g * (U * 0.55),
      r1 = [
        [-g * (U * 0.2) + u0 * 0.5 + g * (4 + 8 * r()), V + 4],
        [u0 + g * 14 * q, lip(0, u0 + g * 14 * q) + 6 * q],
        [u0 + g * 18 * q, lip(0, u0 + g * 18 * q) - 1],
        [u0 + g * 12 * q, yv(u0 + g * 12 * q) + 0.5],
        [u0 - g * 2, yv(u0 - g * 2)]
      ],
      r2 = [
        [u0 - g * 2, yv(u0 - g * 2)],
        [u0 - g * 13 * q, yv(u0 - g * 13 * q) - 1],
        [u0 - g * 20 * q, lip(1, u0 - g * 20 * q)],
        [u0 - g * 15 * q, lip(1, u0 - g * 15 * q) - 5 * q],
        [u0 - g * 5 * q, (lip(1, u0) + lip(2, u0)) / 2 - 1],
        [u0 + g * 8 * q, lip(2, u0 + g * 8 * q) - 1],
        [u0 + g * (12 + 6 * r()) * q, -V - 4]
      ];
    Z.road(r1, 2, 'd', {g: 0.8});
    Z.road(r2, 1, 't', {g: 1.2});
    // stone steps: up past the house, down beside the barn, and one flight in a far corner that nobody mends
    for (const [a, j] of [
      [u0 - g * 3.5, 1],
      [bu + g * 8 * q, 0],
      [u0 + g * 20 * q, 1],
      [u0 - g * 22 * q, 0],
      [u0 - g * 6 * q, 2]
    ]) {
      Z.steps(a + 0.5, lip(j, a) + 3.5, 0, -1, 1);
    }
    {
      const mm = Z.mask((u, v) => {
        const y = yv(u);
        return Math.abs(u - u0 + g * 2) < 8 * q && Math.abs(v - y) < 4.6 * q;
      });
      earth(mm, 0.6);
    }
    well(u0 - g * 1.5, yv(u0) - 3);
    Z.gear(b, u0 - g * 7, yv(u0 - g * 7) + 2.4, [
      ['C', 0, 0, 0.9],
      ['X', 1.8, 0.4],
      ['B', 2, -0.6]
    ]);
    stack(bu - g * 6.4, top + 2.4, 3);
    logs(u0 + g * 5, hv + 6.2);
    {
      const a = Math.round(bu - 4),
        y = top + 8;
      rail(a, y, 8, 5, [a + 4, y]);
    }
    // fields along the terraces, long and narrow, walled with what was cleared from them
    for (let j = 0; j < 4; j++) {
      let a = -U * 0.86;
      while (a < U * 0.86) {
        const w = Math.round((8 + 7 * f()) * Math.max(0.8, q)),
          up = u => (j < 3 ? lip(j, u) + 0.8 + (j === 2 ? -0 : 0) : 0),
          lo = u => (j === 0 ? V * 0.9 : lip(j - 1, u) - 1.2),
          hi = u => (j === 3 ? -V * 0.9 : lip(j, u) + 1.4),
          dmax = j === 0 || j === 3 ? 10 * q : 99,
          near = j === 1 && a + w > u0 - 13 * q && a < u0 + 12 * q;
        if (!near && f() < 0.86) {
          const m = Z.mask(
            (u, v) =>
              u > a &&
              u < a + w &&
              (j === 0
                ? v > hi(u) && v < hi(u) + dmax
                : j === 3
                  ? v < lo(u) && v > lo(u) - dmax
                  : v > hi(u) && v < lo(u))
          );
          Z.field(f, m, f() < 0.16 ? 'orchard' : pick(FT), f() < 0.7 ? 'stone' : 'hedge', [
            [a + w / 2, j === 3 ? lo(a + w / 2) - dmax : hi(a + w / 2), 1.6],
            [a, (hi(a) + Math.min(lo(a), hi(a) + dmax)) / 2, 1.5],
            [a + w, (Math.max(hi(a + w), lo(a + w) - dmax) + lo(a + w)) / 2, 1.5]
          ]);
        }
        a += w + (f() < 0.35 ? 2.6 : 0.6);
      }
    }
    Z.done(
      'hill',
      [u0 - g * 2, yv(u0 - g * 2) - 0.5, 4.4 * q],
      {},
      (u, v) => (Math.abs(u - u0) < 13 * q && lev(u, v) === 1) || (Math.abs(u - bu) < 6 && Math.abs(v - top - 3) < 5)
    );
  }
};
// Ruins
//   temple  a walled forecourt, a pillared hall, and a shrine raised on a podium behind it
//   street  a paved lane between the shells of houses, a small square with a dry fountain, one upper floor still standing
//   villa   rooms round a garden court with a colonnade; one wing has come down
//   baths   a pool sunk below the ground with a walk round its rim, halls on both sides, the cistern raised at one end
LAYOUTS.ruins = ['temple', 'street', 'villa', 'baths'];
SCF.ruins = (RG, sd, am) => {
  const Z = bKit(RG, sd, 'ruins'),
    kind = layOf('ruins'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    q = cl(k, 0.6, 1.1),
    b = Z.R_('stones'),
    w_ = Z.R_('green'),
    N = W * H,
    T = tierN(),
    h1 = cl(hgt(2), 3, 8),
    u0 = Math.round((r() - 0.5) * U * 0.3),
    v0 = Math.round((r() - 0.5) * V * 0.2),
    // dressed stone carted off by somebody and left, or rolled from the walls: knots of blocks out in the grass round patch m
    strewn = (m, n) => {
      const d = distTo(m, 14);
      for (let j = 0, k = 0; j < 200 && k < n; j++) {
        const u = (b() * 2 - 1) * U,
          v = (b() * 2 - 1) * V,
          i = Z.iu(u, v);
        if (i < 0 || d[i] < 2 || d[i] > 10 || !Z.free(u, v, 1)) continue;
        k++;
        if (b() < 0.4) Z.put(b, u, v, {t: 'Q', v: 4, s: 1.15, a: b() * 6});
        else Z.rocks(b, u, v, 3, 1.5, 1.1);
      }
    },
    R = n => Math.round(n * q),
    ground = (m, h) => {
      for (let i = 0; i < N; i++)
        if (m[i] && t[i] < 3) {
          e[i] = h;
          S.r[i] = 0;
          K.push(i);
        }
    };
  if (kind === 'temple') {
    Z.ground(2.4);
    const g = r() < 0.5 ? -1 : 1,
      hw = R(7 + 1.6 * r()),
      cw = R(5.4 + r()),
      sw = R(4.4 + 0.8 * r()),
      L1 = R(12 + 3 * r()),
      L2 = R(11 + 3 * r()),
      L3 = R(8 + 1.5 * r()),
      a0 = u0 - g * Math.round((L1 + L2) * 0.62),
      A = (d, w) => (g > 0 ? a0 + d : a0 - d - w),
      b1 = 1;
    // forecourt (d 0..L1), hall (..L1+L2), podium (..+L3), along u from the way in to the shrine
    const fc = Z.rect(A(0, L1), v0 - hw, L1, 2 * hw),
      hall = Z.rect(A(L1, L2), v0 - cw, L2, 2 * cw),
      pod = Z.rect(A(L1 + L2, L3), v0 - sw, L3, 2 * sw),
      all = fc.map((o, i) => o || hall[i] || pod[i]);
    {
      const dO = distTo(all, 12);
      Z.each(i => {
        if (!all[i] && dO[i] < 6) e[i] = Math.round(b1 + (e[i] - b1) * sm(1, 6, dO[i]));
      });
    }
    ground(fc, b1);
    ground(hall, b1 + 1);
    ground(pod, b1 + 1 + h1);
    Z.pave(fc, 0.62);
    {
      const c = [];
      for (let i = 0; i < N; i++) if (hall[i]) c.push(i);
      for (let i = 0; i < N; i++) if (pod[i] && t[i] < 3) c.push(i);
      for (const i of c) {
        S.f[i] = vn((i % W) * 0.4, ((i / W) | 0) * 0.4, sd + 641) > 0.74 ? 3 : 2;
        t[i] = 2;
        S.r[i] = 0;
      }
    }
    const gu = A(0, 0),
      wall = (m, brk, gaps, q2) =>
        Z.ring(m, 3, {
          skip: (u, v) =>
            gaps.some(([a, c, z]) => Math.hypot(u - a, v - c) < z) || vn(u * 0.21, v * 0.21, sd + q2) > 1 - brk,
          low: (u, v) => vn(u * 0.21, v * 0.21, sd + q2) > 0.92 - brk
        });
    const s1 = r() < 0.5 ? -1 : 1,
      dn = wall(
        fc,
        0.42,
        [
          [gu, v0, 2.2],
          [a0 + g * L1, v0, cw + 0.5],
          [a0 + g * L1 * (0.3 + 0.4 * r()), v0 + s1 * hw, 1.4]
        ],
        642
      );
    for (const [x, y, dx, dy] of dn) {
      const j = (y + dy) * W + x + dx;
      if (j >= 0 && j < N && b() < 0.34 && t[j] < 3 && !S.f[j]) S.r[j] = 8;
    }
    // columns along both sides of the hall; most of the far row has fallen inward
    for (const s of [-1, 1])
      for (let d = 1; d < L2; d += 2.6) Z.col(b, a0 + g * (L1 + d), v0 + s * (cw - 1.2), 0, -s, s === s1 ? 0.72 : 0.38);
    if (cw > 4)
      for (const s of [-1, 1])
        for (let d = 2.2; d < L2 - 1; d += 3.4)
          if (b() < 0.75) Z.col(b, a0 + g * (L1 + d), v0 + s * 2.1, g * 0.3, -s, 0.6);
    // the roof lies where it fell
    for (let j = 0; j < 5; j++) {
      const u = a0 + g * (L1 + 1.5 + b() * (L2 - 4)),
        v = v0 + (b() * 2 - 1) * (cw - 2),
        i = Z.iu(u, v);
      if (i >= 0 && sFree(...Z.P(u, v), 0.8)) {
        Z.blob(
          u,
          v,
          1.7,
          1.2,
          b() * 3,
          643,
          c => {
            if (hall[c] && t[c] < 3) S.r[c] = 8;
          },
          0.5
        );
        Z.put(b, u, v, b() < 0.5 ? {t: 'Q', v: 4, s: 1.1, a: b() * 6} : {t: 'r', s: 1.3});
      }
    }
    // the shrine: broad steps in front, a narrow stair at the back, a side of the podium slumped into a slope of stone
    const pf = a0 + g * (L1 + L2),
      pb = pf + g * L3;
    for (const o of [-1, 0, 1]) Z.steps(pf - g * 2.5, v0 + o + 0.5, g, 0, 1, 1, 1);
    Z.steps(pb + g * 2.5, v0 - s1 * (sw - 1.5), -g, 0, 1);
    const sl = pf + g * L3 * (0.45 + 0.2 * r());
    Z.cut(
      [
        [sl, v0 + s1 * (sw + Math.max(4, h1 * 0.7 + 1))],
        [sl, v0 + s1 * (sw - 1.2)]
      ],
      3,
      {rough: 0.85, g: 1.4}
    );
    Z.rocks(b, sl, v0 + s1 * (sw + 2.2), 6, 3, 1.2);
    Z.ruin(b, Math.min(pf + g * 2, pb - g * 1) + (g > 0 ? 0 : -0), v0 - R(2.6), Math.abs(L3 - 3), 2 * R(2.6), {
      h: b1 + 1 + h1,
      brk: 0.34,
      fell: [0, s1],
      doors: [
        [-g, 0, R(2.6) - 1, 1],
        [-g, 0, R(2.6), 1],
        [g, 0, g > 0 ? 1 : 1]
      ]
    });
    Z.put(b, pf + g * (L3 - 2.6), v0 + 0.0, {t: 'Q', v: 2, s: 1.35, a: Z.ang(0, 1)});
    for (let j = 0; j < 6; j++) {
      const u = a0 + g * (2 + b() * (L1 - 3)),
        v = v0 + (b() < 0.5 ? -1 : 1) * (2.4 + b() * (hw - 3.4)),
        i = Z.iu(u, v);
      if (i >= 0 && sFree(...Z.P(u, v), 1.1))
        b() < 0.5 ? Z.put(b, u, v, {t: 'Q', v: 4, s: 1.2, a: b() * 6}) : Z.rocks(b, u, v, 1, 1, 1.3);
    }
    // priests' rooms against the forecourt, and the old procession way
    for (const s of [-1, 1]) {
      const w = R(6 + 2 * r()),
        h = R(5),
        d = R(1 + 3 * r());
      if (k > 0.6)
        Z.ruin(b, A(d, w), s > 0 ? v0 + hw + 1 : v0 - hw - h - 1, w, h, {
          brk: 0.46,
          doors: [
            [0, -s, w >> 1],
            [g * (r() < 0.5 ? -1 : 1), 0, 1, 1]
          ]
        });
    }
    const fr = [-g * (U + 4), v0 + (r() - 0.5) * V * 0.9];
    Z.road(
      [
        [gu + g * 2, v0],
        [gu - g * 3, v0],
        [(gu - g * 3) * 0.55 + fr[0] * 0.45, v0 * 0.8 + fr[1] * 0.2],
        [fr[0] * 0.8, fr[1]],
        fr
      ],
      2,
      's',
      {g: 0.8}
    );
    for (let d = 5; d < U * 0.6; d += 6.5)
      for (const s of [-1, 1]) if (b() < 0.55) Z.col(b, gu - g * d, v0 + s * 2.6, -g * 0.2, s, 0.55);
    {
      const p = [pb + g * 3, v0 - s1 * (sw - 1.6)];
      Z.road(
        [p, [p[0] + g * 4, p[1] - s1 * 3], [g * U * 0.75, p[1] - s1 * V * 0.35], [g * (U + 4), p[1] - s1 * V * 0.2]],
        1,
        't',
        {bank: 0}
      );
    }
    Z.over(
      w_,
      (u, v) => {
        const d = (u - a0) * g;
        return d > -4 && d < L1 + L2 + L3 + 5 && Math.abs(v - v0) < hw + 6 ? 1 : 0;
      },
      22 + am * 3
    );
    strewn(all, 9);
    Z.done('temple', [a0 + g * (L1 + L2 * 0.72), v0, 4.4 * q], {}, (u, v, i) => all[i]);
  } else if (kind === 'street') {
    Z.ground(2.2);
    const l = Z.across(r, u0, v0, V * 0.26),
      s0 = l.q(u0, v0)[0],
      Y = u => {
        let c = null;
        for (const p of l.C) if (!c || Math.abs(p[0] - u) < Math.abs(c[0] - u)) c = p;
        return c[1];
      },
      g = r() < 0.5 ? -1 : 1,
      f0 = u0 + Math.round((r() - 0.5) * 6);
    Z.road(
      l.C.filter((_, j) => j % 5 === 0 || j === l.C.length - 1),
      3,
      's',
      {g: 0.6}
    );
    // the square: the lane widens on one side round a fountain long dry
    const sq = Z.mask((u, v) => Math.abs(u - f0) < 6.2 * q && (v - Y(u)) * g > -1 && (v - Y(u)) * g < R(9));
    {
      const h = e[Z.iu(f0, Y(f0))] || 0;
      for (let i = 0; i < N; i++) if (sq[i] && t[i] < 3) e[i] = h;
    }
    Z.pave(sq, 0.75);
    const fy = Y(f0) + g * 5;
    {
      const c = [];
      Z.each((i, u, v) => {
        const d = Math.hypot(u - f0, v - fy);
        if (d < 1.7) c.push(i);
      });
      const m = new Uint8Array(N);
      for (const i of c) m[i] = 1;
      for (const i of c) {
        S.f[i] = 2;
        t[i] = 2;
        S.r[i] = 0;
        K.push(i);
      }
      Z.ring(m, 131, {skip: () => b() < 0.25});
      Z.put(b, f0, fy, {t: 'Q', v: 3, s: 1.3, a: 0});
    }
    // houses on both sides, of different sizes, an alley every so often; a stretch further out has gone to grass
    const at = [],
      tall = r() < 0.5 ? -1 : 1;
    let tw = null;
    for (const s of [-1, 1]) {
      let a = f0 - R(27 + 4 * r());
      while (a < f0 + R(27)) {
        const w = R(6 + 5 * r()),
          h = R(5 + 4 * r()),
          mid = a + w / 2,
          far = Math.abs(mid - f0) / (27 * q),
          onSq = s === g && Math.abs(mid - f0) < 6.2 * q + w / 2 - 1,
          yy = [a, mid, a + w].map(Y),
          y =
            s > 0
              ? Math.ceil(Math.max(...yy) + 2 + (onSq ? R(8) : 0))
              : Math.floor(Math.min(...yy) - 2 - (onSq ? R(8) : 0));
        if (r() > far * 0.45) {
          const c = s > 0 ? y : y - h,
            o = Z.ruin(b, a, c, w, h, {
              brk: 0.3 + 0.3 * far + 0.12 * r(),
              fell: r() < 0.5 ? [r() < 0.5 ? 1 : -1, 0] : [0, s],
              doors: [
                [0, -s, 1 + Math.floor(r() * (w - 2))],
                [r() < 0.5 ? [0, s] : [r() < 0.5 ? 1 : -1, 0]][0].concat([
                  1 + Math.floor(r() * (Math.min(w, h) - 2)),
                  r() < 0.5
                ])
              ]
            });
          if (o) {
            at.push([a, c, w, h, s, o]);
            // a wall across the bigger ones, with a gap where a door was
            if (w > 8) {
              const x = a + (w >> 1),
                gp = Math.floor(r() * (h - 1));
              for (let z = 0; z < h; z++)
                if (z !== gp && b() < 0.72) {
                  const i = Z.iu(x + 0.5, c + z + 0.5);
                  if (i >= 0) {
                    const [dx, dy] = Z.dir(-1, 0);
                    sEdge(i % W, (i / W) | 0, dx, dy, b() < 0.35 ? 67 : 3);
                  }
                }
            }
          }
        }
        a += w + (r() < 0.45 ? 2 : r() < 0.4 ? 3 : 0);
      }
    }
    // one house still has its upper floor: a deck of boards on stone, reached by its stair or up the rubble of the next house
    {
      const c = at
        .filter(o => o[4] === tall && o[2] >= 5 && o[3] >= 5)
        .sort((x, y) => Math.abs(x[0] + x[2] / 2 - f0 - 7) - Math.abs(y[0] + y[2] / 2 - f0 - 7))[0];
      if (c) {
        const [a, y, w, h, s, o] = c,
          H_ = o.h + cl(hgt(4), 3, 8),
          dw = Math.min(w - 2, 5),
          dh = Math.min(h - 2, 4),
          x = a + w - dw,
          z = s > 0 ? y + h - dh : y,
          cs = Z.box(x, z, dw, dh);
        Z.raise(cs, H_, 1);
        const m = new Uint8Array(N);
        for (const i of cs) m[i] = 1;
        Z.stair(x - 0.5, z + (s > 0 ? dh - 0.5 : 0.5), 1, 0);
        tw = 1;
        const sx = x + dw + Math.max(3, (H_ - o.h) * 0.8),
          sy = z + dh / 2;
        Z.slump(x + dw, sy, 1, 0, 2, H_);
        for (const i of cs) {
          S.f[i] = 1;
          e[i] = H_;
          t[i] = 1;
        }
        {
          const xs = Z.dir(1, 0);
          for (const i of Z.box(x + dw - 1, Math.floor(sy) - 1, 1, 2)) {
            const X = i % W,
              Y2 = (i / W) | 0;
            if (xs[0] > 0) S.vw[Y2 * (W + 1) + X + 1] = 0;
            else if (xs[0] < 0) S.vw[Y2 * (W + 1) + X] = 0;
            else if (xs[1] > 0) S.hw[(Y2 + 1) * W + X] = 0;
            else S.hw[Y2 * W + X] = 0;
          }
        }
        Z.rocks(b, sx - 1, sy + 1.4, 4, 2, 1);
      }
    }
    for (const s of [-1, 1]) {
      const a = f0 + s * R(10 + 4 * r()),
        y = Y(a);
      Z.road(
        [
          [a, y + s * g],
          [a + (r() - 0.5) * 4, y + s * g * (V * 0.4)],
          [a + (r() - 0.5) * 16, s * g * (V + 4)]
        ],
        1,
        't',
        {bank: 0}
      );
    }
    for (let j = 0; j < 4 + am; j++) {
      const u = f0 + (b() - 0.5) * 50 * q,
        y = Y(u) + (b() - 0.5) * 3.4,
        i = Z.iu(u, y);
      if (i >= 0 && !S.f[i] && sFree(...Z.P(u, y), 0.5)) {
        if (b() < 0.5) Z.rocks(b, u, y, 3, 1.3, 0.9);
        S.r[i] = 8;
      }
    }
    Z.gear(b, f0 - 7 * q, Y(f0 - 7 * q) + 1, [['C', 0, 0, 0.9]]);
    Z.over(w_, (u, v) => (Math.abs(v - Y(u)) < 15 ? (Math.abs(u - f0) > 18 * q ? 1 : 0.6) : 0), 18 + am * 3);
    Z.done(
      'street',
      [f0, Y(f0) + g * 2.4, 4.4 * q],
      {tall: tw},
      (u, v) => Math.abs(u - f0) < 20 * q && Math.abs(v - Y(u)) < 11
    );
  } else if (kind === 'villa') {
    Z.ground(2);
    const cw = R(7 + 1.5 * r()),
      ch = R(5.4 + 1.2 * r()),
      d = R(5),
      g = r() < 0.5 ? -1 : 1,
      f = r() < 0.5 ? -1 : 1,
      b1 = 1,
      m = Z.rect(u0 - cw - d - 1, v0 - ch - d - 1, 2 * (cw + d + 1), 2 * (ch + d + 1)),
      dO = distTo(m, 9);
    Z.each(i => {
      if (!m[i] && dO[i] < 6) e[i] = Math.round(b1 + (e[i] - b1) * sm(1, 6, dO[i]));
    });
    ground(m, b1);
    // the court: a walk with columns round it, a garden gone wild, a basin with a little green water in it
    const court = Z.rect(u0 - cw, v0 - ch, 2 * cw, 2 * ch),
      inn = Z.rect(u0 - cw + 2, v0 - ch + 2, 2 * cw - 4, 2 * ch - 4);
    for (let i = 0; i < N; i++)
      if (court[i] && !inn[i] && t[i] < 3) {
        S.f[i] = vn((i % W) * 0.4, ((i / W) | 0) * 0.4, sd + 645) > 0.68 ? 3 : 2;
        t[i] = 2;
        S.r[i] = 0;
      }
    for (let a = -cw + 2; a <= cw - 2; a += 2.6)
      for (const s of [-1, 1])
        if (Math.abs(a) > 1.1 || s !== g) Z.col(b, u0 + a, v0 + s * (ch - 2), 0, -s, s === g ? 0.7 : 0.4);
    for (let a = -ch + 4.4; a < ch - 3; a += 2.6)
      for (const s of [-1, 1]) Z.col(b, u0 + s * (cw - 2), v0 + a, -s, 0, s === f ? 0.3 : 0.7);
    {
      const c = [];
      Z.each((i, u, v) => {
        if (Math.abs(u - u0) < 2.6 && Math.abs(v - v0) < 1.6) c.push(i);
      });
      const mm = new Uint8Array(N);
      for (const i of c) mm[i] = 1;
      for (const i of c) {
        e[i] = b1 - 2 > wmax() ? 0 : Math.min(0, b1 - 1);
        t[i] = 3;
        S.r[i] = 0;
        K.push(i);
      }
    }
    Z.each((i, u, v, x, y) => {
      if (inn[i] && t[i] < 3 && !S.f[i] && vn(x * 0.4, y * 0.4, sd + 646) > 0.42)
        S.r[i] = vn(x * 0.5, y * 0.5, sd + 647) > 0.6 ? 5 : 2;
    });
    // wings: rooms of different widths side by side, a door from each to the walk; side f has come down
    const wing = (ax, s) => {
      const L = ax === 'u' ? 2 * (cw + d) : 2 * ch,
        fell = ax === 'v' && s === f;
      let p = 0;
      while (p < L - 3) {
        let w = Math.min(L - p, R(5 + 3 * r()));
        if (L - p - w < R(4)) w = L - p;
        const a = ax === 'u' ? u0 - cw - d + p : s > 0 ? u0 + cw : u0 - cw - d,
          c = ax === 'u' ? (s > 0 ? v0 + ch : v0 - ch - d) : v0 - ch + p,
          ww = ax === 'u' ? w : d,
          hh = ax === 'u' ? d : w,
          mid = p + w / 2 - (ax === 'u' ? cw + d : ch),
          faces = ax === 'u' ? Math.abs(mid) < cw - 0.5 : 1,
          entry = ax === 'u' && s === g && Math.abs(mid) < w / 2,
          dr = [];
        if (faces) dr.push(ax === 'u' ? [0, -s, Math.floor(w / 2)] : [-s, 0, Math.floor(w / 2)]);
        else dr.push(ax === 'u' ? [mid < 0 ? 1 : -1, 0, 1, 1] : [0, 1, 1]);
        if (entry) {
          dr.push([0, s, Math.floor(w / 2) - 1, 1], [0, s, Math.floor(w / 2), 1], [0, -s, Math.floor(w / 2) - 1, 1]);
        } else if (r() < 0.38) dr.push(ax === 'u' ? [0, s, 1, 1] : [s, 0, 1, 1]);
        const o = Z.ruin(b, a, c, ww, hh, {
          h: b1,
          brk: fell ? 0.8 : 0.24 + 0.16 * r(),
          fell: fell ? [s, 0] : null,
          doors: dr
        });
        // the fallen wing is a bank of rubble one can walk up
        if (fell && o)
          for (const i of o.c) {
            const [u, v] = Z.loc((i % W) + 0.5, ((i / W) | 0) + 0.5),
              z = Math.abs(u - u0) - cw;
            S.f[i] = 0;
            t[i] = 1;
            S.r[i] = 8;
            e[i] =
              b1 +
              Math.round(
                2.2 * Math.sin(Math.max(0, Math.min(1, z / d)) * 3.1) * (0.6 + 0.8 * vn(u * 0.3, v * 0.3, sd + 648))
              );
          }
        p += w;
      }
    };
    wing('u', -1);
    wing('u', 1);
    wing('v', -1);
    wing('v', 1);
    // the corner tower: its upper floor is whole, with the old stair inside and a way up over the fallen wing
    {
      const tx = f > 0 ? u0 + cw : u0 - cw - d,
        ty = -g > 0 ? v0 + ch : v0 - ch - d,
        H_ = b1 + cl(hgt(4), 3, 8),
        cs = Z.box(tx, ty, d, d);
      Z.raise(cs, H_, 2);
      for (const i of cs)
        for (const [dx, dy] of D) {
          const x = i % W,
            y = (i / W) | 0,
            j = (y + dy) * W + x + dx;
          if (!cs.includes(j)) {
            sEdge(x, y, dx, dy, b() < 0.3 ? 67 : 131);
          }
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
      };
      const su = f > 0 ? tx - 0.5 : tx + d + 0.5,
        sv = ty + (g > 0 ? 1.5 : d - 1.5);
      if (Z.stair(su, sv, f, 0)) clr(su + f, sv, -f, 0);
      const rv = g > 0 ? ty + d : ty,
        rl = Math.max(4, (H_ - b1) * 0.8 + 1),
        ru = tx + d / 2;
      Z.slump(ru, rv, 0, g, 2, H_);
      for (const o of [-0.5, 0.5]) clr(ru + o, rv - g * 0.5, 0, g);
      for (const i of cs) {
        e[i] = H_;
        S.f[i] = 2;
        t[i] = 2;
        S.r[i] = 0;
      }
    }
    const p = [u0, v0 + g * (ch + d + 1)],
      fr = [u0 + (r() - 0.5) * U * 0.8, g * (V + 4)];
    Z.road(
      [[u0, v0 + g * (ch + d - 0.5)], p, [u0, p[1] + g * 4], [u0 * 0.6 + fr[0] * 0.4, (p[1] + fr[1]) / 2 + g * 2], fr],
      2,
      's',
      {g: 0.8}
    );
    for (let j = 1; j < 4; j++)
      for (const s of [-1, 1])
        if (b() < 0.6 && Z.free(u0 + s * 2.5, p[1] + g * (1 + j * 2.6), 0.8))
          Z.put(b, u0 + s * 2.5, p[1] + g * (1 + j * 2.6), {t: 't', s: 1.05 + 0.2 * b()});
    // the old terrace wall below the garden, the kitchen plot gone to seed
    {
      const y = v0 - g * (ch + d + 5 + 3 * r()),
        m2 = Z.mask((u, v) => Math.abs(u - u0) < cw + d + 4 && Math.abs(v - y) < 2.6);
      Z.edge(b, m2, 'stone', [
        [u0 - f * 6, y, 2],
        [u0 + f * 7, y + g * 2.6, 1.6]
      ]);
      Z.each((i, u, v, x, y2) => {
        if (m2[i] && t[i] < 3) {
          K.push(i);
          if (vn(x * 0.3, y2 * 0.3, sd + 649) > 0.4) S.r[i] = 2;
        }
      });
    }
    Z.over(
      w_,
      (u, v) => {
        const x = Math.abs(u - u0) - cw - d,
          y = Math.abs(v - v0) - ch - d;
        return Math.max(x, y) < 8 ? 1 : 0;
      },
      13 + am * 2
    );
    Z.done('villa', [u0, v0, Math.min(cw, ch) * 0.75], {}, (u, v, i) => m[i]);
  } else {
    Z.ground(2);
    const pw = R(6.4 + 1.4 * r()),
      ph = R(4.4 + r()),
      g = r() < 0.5 ? -1 : 1,
      s1 = r() < 0.5 ? -1 : 1,
      b1 = 2,
      dp = cl(hgt(2), 3, 6),
      wk = R(3),
      hu = pw + wk,
      hv = ph + wk,
      m = Z.rect(u0 - hu, v0 - hv, 2 * hu, 2 * hv),
      side = R(7 + 1.5 * r()),
      A2 = Z.rect(u0 - hu - side, v0 - hv - 1, 2 * (hu + side), 2 * hv + 2),
      dO = distTo(A2, 9);
    Z.each(i => {
      if (!A2[i] && dO[i] < 6) e[i] = Math.round(b1 + (e[i] - b1) * sm(1, 6, dO[i]));
    });
    ground(A2, b1);
    // the walk round the pool, the pool below it, green water standing in its middle
    for (let i = 0; i < N; i++)
      if (m[i] && t[i] < 3) {
        S.f[i] = vn((i % W) * 0.4, ((i / W) | 0) * 0.4, sd + 651) > 0.76 ? 3 : 2;
        t[i] = 2;
        S.r[i] = 0;
      }
    const pool = Z.rect(u0 - pw, v0 - ph, 2 * pw, 2 * ph),
      fl = b1 - dp;
    Z.each((i, u, v, x, y) => {
      if (!pool[i]) return;
      const c = Math.hypot((u - u0 - g * 1.5) / (pw * 0.66), (v - v0) / (ph * 0.62)) + 0.3 * Z.n(x, y, 0.4, 652);
      S.f[i] = c < 1 ? 0 : 2;
      e[i] = c < 1 ? Math.min(fl - (fl > -1 ? 1 : 0), 0) : fl;
      t[i] = c < 1 && e[i] <= wmax() ? 3 : 2;
      S.r[i] = 0;
      if (c >= 1 && c < 1.25) {
        S.f[i] = 0;
        S.r[i] = 3;
        t[i] = 1;
      }
      K.push(i);
    });
    // steps down at both ends, not opposite each other; a corner of the rim has slid in; the drain lets one crawl in from outside
    for (const o of [0, 1]) {
      Z.steps(u0 - g * (pw - 2.5), v0 + s1 * (ph > 3 ? 1 : 0) + o + 0.5, -g, 0, 1, 1, 1);
    }
    Z.steps(u0 + g * (pw - 2.5), v0 - s1 * (Math.max(1, ph - 2) + 0.5), g, 0, 1, 1, 1);
    {
      const x = u0 + g * (pw * 0.45),
        y = v0 + s1 * ph;
      Z.cut(
        [
          [x - g * 0.5, y - s1 * Math.max(2.5, dp * 0.7)],
          [x, y + s1 * 1.2]
        ],
        3,
        {rough: 0.9, g: 1.6}
      );
      Z.rocks(b, x, y - s1 * 1, 5, 2, 1);
    }
    const dx0 = u0 - g * (pw * 0.3),
      oy = v0 - s1 * (hv + R(9)),
      cells = [];
    Z.each((i, u, v) => {
      const y = (v - v0) * -s1;
      if (Math.abs(u - dx0 - 0.0) < 1 && y > ph - 0.1 && y < hv + R(8)) {
        const z = y > hv + R(2) ? Math.round(fl + (y - hv - R(2)) * 0.8) : fl;
        if (z < e[i]) {
          e[i] = z;
          S.f[i] = 0;
          t[i] = 2;
          S.r[i] = y < hv + 2 ? 3 : 1;
          K.push(i);
          cells.push(i);
        }
      }
    });
    {
      const br = Z.box(Math.round(dx0) - 1, s1 > 0 ? v0 - hv + 1 : v0 + hv - 2, 2, 1);
      for (const i of br) {
        e[i] = b1;
        S.f[i] = 2;
        t[i] = 2;
        S.r[i] = 0;
      }
    }
    for (let a = -pw; a <= pw; a += 2.7)
      for (const s of [-1, 1]) if (Math.abs(u0 + a - dx0) > 1.6) Z.col(b, u0 + a, v0 + s * (ph + 1.1), 0, s, 0.5);
    for (let j = 0; j < 7; j++) {
      const s = b() < 0.5 ? -1 : 1,
        a =
          b() < 0.6
            ? [u0 + (b() * 2 - 1) * pw, v0 + s * (ph + wk * 0.5)]
            : [u0 + s * (pw + wk * 0.5), v0 + (b() * 2 - 1) * ph],
        i = Z.iu(...a);
      if (i >= 0 && e[i] === b1 && sFree(...Z.P(...a), 0.9)) {
        if (b() < 0.55) Z.put(b, ...a, {t: 'Q', v: 4, s: 1.15, a: b() * 6});
        else {
          Z.put(b, ...a, {t: 'r', s: 1.3});
          S.r[i] = 8;
        }
      }
    }
    // outer walls of the pool hall, broken; halls to both sides, one with a rounded end; the furnace yard
    Z.ring(m, 3, {
      skip: (u, v) =>
        vn(u * 0.19, v * 0.19, sd + 653) > 0.6 ||
        (Math.abs(u - dx0) < 1.2 && (v - v0) * -s1 > 0) ||
        Math.abs(v - v0) < 1.1 ||
        (Math.abs(u - u0 - g * 3) < 1.1 && (v - v0) * s1 > 0),
      low: (u, v) => vn(u * 0.19, v * 0.19, sd + 653) > 0.52
    });
    Z.ruin(b, g > 0 ? u0 - hu - side : u0 + hu, v0 - hv + 1, side, R(6.5), {
      h: b1,
      brk: 0.3,
      doors: [
        [g, 0, R(3)],
        [0, -1, 2, 1],
        [-g, 0, 1]
      ]
    });
    Z.ruin(b, g > 0 ? u0 - hu - side : u0 + hu, v0 - hv + 1 + R(6.5), side, 2 * hv - 2 - R(6.5), {
      h: b1,
      brk: 0.42,
      fell: [-g, 0],
      doors: [
        [g, 0, 1],
        [0, 1, Math.round(side / 2), 1]
      ]
    });
    // the cistern: a stone tank above everything, its stair on one side, the broken aqueduct leading off
    {
      const cw = R(6),
        c = g > 0 ? u0 + hu + 1 : u0 - hu - 1 - cw,
        ch = R(8),
        y0 = Math.round(v0 - ch / 2),
        H_ = b1 + cl(hgt(4), 3, 8),
        cs = Z.box(c, y0, cw, ch);
      Z.raise(cs, H_, 2);
      for (const i of Z.box(c + 1, y0 + 1, cw - 2, ch - 2)) {
        if (vn((i % W) * 0.5, ((i / W) | 0) * 0.5, sd + 654) > 0.55) {
          S.f[i] = 3;
          S.r[i] = 2;
        }
      }
      Z.stair(c + cw / 2 + 0.01, s1 > 0 ? y0 + ch + 0.5 : y0 - 0.5, 0, -s1);
      Z.stair(g > 0 ? c + cw + 0.5 : c - 0.5, s1 > 0 ? y0 + 1.5 : y0 + ch - 1.5, -g, 0);
      for (const i of cs)
        for (const [dx, dy] of D) {
          const x = i % W,
            y = (i / W) | 0,
            j = (y + dy) * W + x + dx;
          if (!cs.includes(j) && !ST.some(q => q.x === x + dx && q.y === y + dy) && b() < 0.7)
            sEdge(x, y, dx, dy, b() < 0.3 ? 67 : 131);
        }
      const ax = c + cw / 2 + (g > 0 ? cw / 2 : -cw / 2);
      for (let d = 2.5; d < U * 0.6; d += 4.4) {
        const u = ax + g * d,
          v = v0 + d * 0.12 * s1;
        if (b() < 0.7)
          Z.raise(
            Z.box(Math.round(u) - 1, Math.round(v) - 1, 2, 2).filter(i => t[i] < 3),
            b1 + (b() < 0.5 ? cl(hgt(4), 3, 8) : 3),
            2
          );
        else Z.rocks(b, u, v, 5, 1.8, 1.1);
      }
    }
    {
      const p = [u0 + g * 3, v0 + s1 * hv],
        fr = [u0 - g * (4 + 12 * r()), s1 * (V + 4)];
      Z.road(
        [[p[0], p[1] - s1 * 1], [p[0], p[1] + s1 * 3], [p[0] * 0.6 + fr[0] * 0.4, (p[1] + fr[1]) / 2], fr],
        2,
        's',
        {g: 0.8}
      );
    }
    {
      const p = [u0 - g * (hu + side + 1), v0 - hv + 2];
      Z.road(
        [p, [p[0] - g * 4, p[1]], [-g * U * 0.75, p[1] * 0.6 - s1 * V * 0.2], [-g * (U + 4), -s1 * V * 0.45]],
        1,
        't',
        {bank: 0}
      );
    }
    Z.over(
      w_,
      (u, v) => {
        const x = Math.abs(u - u0) - hu - side,
          y = Math.abs(v - v0) - hv;
        return Math.max(x, y) < 8 && !pool[Z.iu(u, v)] ? 1 : 0;
      },
      22 + am * 3
    );
    strewn(A2, 8);
    Z.done('baths', [u0, v0, Math.min(pw, ph) * 0.95], {}, (u, v, i) => A2[i]);
  }
};
