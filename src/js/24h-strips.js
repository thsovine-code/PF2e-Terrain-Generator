// ===== Scenes laid along a strip: mountain pass, ambush road, cliff road, chasm, cove =====
// Each has four layouts (LAYOUTS), built with the kit in 24g round a line that bends differently from seed to seed.
// Mountain pass (winter)
//   lake    a frozen lake in a valley, fed by a frozen stream; the road skirts it past a stone hut; one flank has a broad shelf
//   saddle  both sides climb in steps to a crest between rock walls; whoever holds it sees both roads
//   switch  a road that zigzags up a mountainside above a stream ravine
//   gate    an old wall across the narrows, one tower fallen, with a goat track over the shoulder
LAYOUTS.pass = ['lake', 'saddle', 'switch', 'gate'];
SCF.pass = (RG, sd, am) => {
  const Z = gKit(RG, sd, 'pass'),
    kind = layOf('pass'),
    r = Z.R_('plan'),
    {U, V, k, e, t} = Z,
    fs = hgt(4),
    nt = cl(Math.floor(18 / fs), 1, 3),
    n2 = Z.n,
    K = Z.K,
    snow = (i, lv) => {
      if (lv >= 2) {
        S.b[i] = B_SNOW;
        S.g[i] |= G_BIOME;
      }
    },
    ice = (i, h) => {
      e[i] = h;
      t[i] = GRASS;
      S.r[i] = R_ICE;
      K.push(i);
    };
  const u0 = (r() - 0.5) * U * 0.36,
    v0 = (r() - 0.5) * V * 0.22,
    shelf = r() < 0.5 ? 1 : -1;
  // how the flanks rise: one has a broad shelf half way up, the other goes up in close, steep steps
  const tw = {
      [shelf]: [(6.5 + 3 * r()) * k, (4 + 2 * r()) * k, (5 + 2 * r()) * k],
      [-shelf]: [(2.6 + 1.6 * r()) * k, (3.4 + 1.6 * r()) * k, (3 + 2 * r()) * k]
    },
    tier = (dv, sg, x, y) => {
      if (dv <= 0) return 0;
      let q = 1,
        a = 0;
      for (const w of tw[sg]) {
        a += Math.max(2.4, w * (1 + 0.35 * n2(x, y, 0.09, q)));
        if (dv < a) break;
        q++;
      }
      return Math.min(q, nt + (kind === 'saddle' ? 1 : 0));
    };
  // ---- the valley: a line, how wide the floor is along it, and the flanks
  const valley = (line, hw, base, crest) => {
    const top = Math.min(nt + 1, Math.floor(22 / fs));
    const F = line.field();
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i],
        sg = d < 0 ? -1 : 1,
        w = hw(s, sg) * (1 + 0.2 * n2(x, y, 0.11, 5)),
        lv = crest
          ? Math.max(Math.min(top, tier(Math.abs(d) - w, sg, x, y)), crest(s, d, x, y))
          : tier(Math.abs(d) - w, sg, x, y),
        b = Math.round(fbm(x / 14, y / 14, sd + 6) * 2) + (base || 0);
      e[i] = cl(b + lv * fs, -8, 24);
      S.r[i] = 0;
      const p = Z.pn(x, y, 0.13, 7);
      t[i] = lv >= 3 ? (p > 0.42 ? STONE : p < 0.14 ? DIRT : GRASS) : p > 0.84 ? DIRT : p < 0.16 && lv ? STONE : GRASS;
      snow(i, lv);
    });
    return F;
  };
  const hut = (u, v, du, dv, brk, lv) => {
    [u, v] = Z.spot(u, v, 3, 3, lv != null ? 9 : 6, lv);
    const h = Z.house(
      ...(Math.abs(du) > 0.5
        ? [Math.round(u) - 1.5, Math.round(v) - 2, Math.round(u) + 1.5, Math.round(v) + 2]
        : [Math.round(u) - 2, Math.round(v) - 1.5, Math.round(u) + 2, Math.round(v) + 1.5]),
      du,
      dv,
      {k: brk ? 'ruin' : 'cottage', mat: 3, fl: brk ? 3 : 2, rooms: 1}
    );
    return h;
  };
  // a way up flank sg at s along the line: a gully from the floor to the top of the q-th step, slanting along the slope
  const gully = (l, hw, s, sg, q, sl) => {
    const w = hw(s, sg),
      a = l.pt(s, sg * (w * 0.72)),
      p = [a];
    let d = w;
    for (let j = 0; j < q; j++) {
      d += tw[sg][j];
      p.push(l.pt(s + sl * (j + 1) * 3.2, sg * (d - tw[sg][j] * 0.2)));
    }
    Z.cut(p, 2);
  };
  if (kind === 'lake') {
    const l = Z.across(r, u0, v0, V * 0.3),
      lk = Z.R_('lake'),
      ra = (9.5 + 4 * lk()) * k,
      rb = (5 + 2.2 * lk()) * k,
      s0 = l.q(u0, v0)[0],
      an = Math.atan2(...(q => [q[3], q[2]])(l.tan(s0))),
      side = -shelf * (r() < 0.65 ? 1 : -1),
      hw = (s, sg) => {
        const a = (s - s0) / (ra * 1.25);
        return (
          (V * 0.27 + 2) * (0.82 + 0.25 * vn(s * 0.045, sg + 3, sd + 8)) +
          0 +
          Math.max(0, rb + (sg === side ? 13.5 : 3) - (V * 0.27 + 2)) * Math.exp(-a * a) * 1.1
        );
      };
    valley(l, hw);
    // the frozen stream in and out of it
    {
      const pts = [];
      for (let s = 0; s <= l.len; s += 5)
        pts.push(l.pt(s, -side * (1.5 + 3.5 * vn(s * 0.09, 4, sd + 9)) * (Math.abs(s - s0) < ra ? 0 : 1)));
      const st = Z.line(pts, 4).field();
      Z.each((i, u, v, x, y) => {
        if (Math.abs(st.d[i]) < 0.75 + 0.7 * vn(st.s[i] * 0.12, 2, sd + 10) && e[i] < fs) ice(i, -1);
        else if (Math.abs(st.d[i]) < 2.2 && e[i] < CLF && e[i] > 1) e[i] = 1;
      });
    }
    const lake = new Uint8Array(W * H);
    Z.blob(
      u0,
      v0,
      ra * 1.32,
      rb * 1.4,
      an,
      11,
      i => {
        if (e[i] <= 2) {
          e[i] = 0;
        }
      },
      0.5
    );
    Z.blob(
      u0,
      v0,
      ra,
      rb,
      an,
      11,
      (i, d) => {
        ice(i, -1);
        lake[i] = 1;
      },
      0.6
    );
    // holes: one where the stream comes in, one or two sawn by whoever lives here
    const hole = (u, v, R) =>
      Z.blob(
        u,
        v,
        R,
        R,
        0,
        14,
        i => {
          if (lake[i]) {
            t[i] = WATER;
            S.r[i] = 0;
            S.g[i] |= G_LAKE;
          }
        },
        0.4
      );
    {
      const p = l.pt(s0 + (lk() < 0.5 ? -1 : 1) * ra * 0.55, -side * rb * 0.3);
      hole(p[0], p[1], 1.6 + lk());
    }
    {
      const p = l.pt(s0 + (lk() - 0.5) * ra * 0.5, side * rb * 0.45);
      hole(p[0], p[1], 0.9);
      Z.put(lk, p[0] + 1.1, p[1] + 0.5, {t: 'X', s: 0.7});
      Z.put(lk, p[0] - 0.9, p[1] + 0.8, {t: 'B', s: 0.7});
    }
    // ridges where the ice has been pushed up, with stones and drifts caught in them; a boat nobody pulled out in time
    for (let j = 0; j < 2 + (ra > 11 ? 1 : 0); j++) {
      const p = l.pt(s0 + ((j + 0.5) / 3 - 0.5) * ra * 1.7 + (lk() - 0.5) * 2, 0),
        a = an + 1.2 + (lk() - 0.5) * 0.9,
        m = 3 + Math.round(lk() * 2);
      for (let q = 0; q < m; q++) {
        const o = (q - (m - 1) / 2) * 1.5,
          u = p[0] + Math.cos(a) * o + (lk() - 0.5) * 0.8,
          v = p[1] + Math.sin(a) * o + (lk() - 0.5) * 0.8,
          i = Z.iu(u, v);
        if (i < 0 || !lake[i] || t[i] === WATER) continue;
        S.r[i] = R_SNOW;
        if (q % 2 === 0) Z.put(lk, u, v, {t: 'r', s: 1.05 + 0.5 * lk()});
      }
    }
    {
      const p = l.pt(s0 + (lk() < 0.5 ? -1 : 1) * ra * 0.62, side * (rb * 0.72));
      Z.put(lk, p[0], p[1], {t: 'A', s: 1, a: lk() * 6.283});
    }
    // the road, round the lake on the hut's side
    const off = s => side * (3 + (rb + 1.8) * Math.exp(-(((s - s0) / (ra * 1.15)) ** 2))),
      pts = [];
    for (let s = 0; s <= l.len; s += 4) pts.push(l.pt(s, off(s)));
    Z.road(pts, 2, 'd');
    const hs = s0 + (r() - 0.5) * ra * 0.7,
      hp = l.pt(hs, off(hs) + side * 3.9),
      nm = l.pt(hs, off(hs)),
      du = nm[0] - hp[0],
      dv = nm[1] - hp[1],
      h = hut(
        hp[0],
        hp[1],
        Math.abs(du) > Math.abs(dv) ? Math.sign(du) : 0,
        Math.abs(du) > Math.abs(dv) ? 0 : Math.sign(dv),
        0,
        0
      );
    if (h)
      Z.gear(
        lk,
        hp[0],
        hp[1],
        [
          ['l', 3.4, -0.6, 0.7],
          ['X', -3.3, 0.8],
          ['B', -3.2, -0.4],
          ['Y', 3.3, 1.2, 0.7]
        ].map(q => (q[0] === 'l' ? ['B', ...q.slice(1)] : q))
      );
    // up the shelf at both ends of the lake, and one hard way up the steep side
    gully(l, hw, s0 - ra * 1.25 - 3 * r(), shelf, Math.min(2, nt), -1);
    gully(l, hw, s0 + ra * 1.2 + 4 * r(), shelf, Math.min(2, nt), 1);
    gully(l, hw, s0 + (r() < 0.5 ? -1 : 1) * (ra * 0.9 + 7 * r()), -shelf, Math.min(2, nt), r() < 0.5 ? 1 : -1);
    Z.smooth();
    const m = l.pt(hs, off(hs) - side * 1.5);
    Z.done(
      'lake',
      [m[0], m[1], 4.5 * k + 1],
      {hut: h, shelf: 1},
      (u, v, i) => lake[i] || Math.hypot(u - hp[0], v - hp[1]) < 5
    );
  } else if (kind === 'saddle') {
    const l = Z.across(r, u0, v0, V * 0.26),
      s0 = l.q(u0, v0)[0],
      c = 2,
      R1 = (6 + 2.5 * r()) * k,
      R2 = [R1 + (6.5 + 3 * r()) * k, R1 + (6.5 + 3 * r()) * k],
      hw = (s, sg) =>
        V * 0.17 +
        1.5 +
        Math.min(1, Math.abs(s - s0) / (U * 0.8)) * V * 0.24 +
        2.4 * (vn(s * 0.07, sg + 3, sd + 8) - 0.5),
      sk = (r() - 0.5) * 0.5;
    for (const g of [1, -1]) tw[g] = [2.4, 2.4 + 1.5 * r(), (4 + 3 * r()) * k, (4 + 2 * r()) * k];
    valley(l, hw, 0, (s, d, x, y) => {
      const a = s - s0 + sk * d + 2.4 * n2(x, y, 0.13, 9),
        b = Math.abs(a);
      return (c - (b > R1 ? 1 : 0) - (b > R2[a < 0 ? 0 : 1] && c > 1 ? 1 : 0)) * Math.min(1, 5 / fs);
    });
    const pts = [];
    for (let s = 0; s <= l.len; s += 5) pts.push(l.pt(s, (vn(s * 0.07, 5, sd + 12) - 0.5) * 7));
    Z.road(pts, 2, 'd');
    // two more ways up to the crest, one on each side of it and on opposite sides of the road, and one from each onto the rock
    const sg = r() < 0.5 ? 1 : -1,
      up = (a, g) => {
        const s = s0 + a * (R2[a < 0 ? 0 : 1] + 4),
          w = hw(s0 + a * R1, g) - 1.6;
        Z.cut(
          [
            l.pt(s, g * (w - 1)),
            l.pt(s0 + a * (R2[a < 0 ? 0 : 1] - 1), g * (w - 0.5)),
            l.pt(s0 + a * (R1 - 1.5), g * w)
          ],
          2
        );
      };
    up(1, sg);
    up(-1, -sg);
    gully(l, hw, s0 + R1 * 0.3, sg, 3, -1);
    gully(l, hw, s0 - R1 * 0.2, -sg, 3, 1);
    // on the crest: a ruined shelter, a cairn, drifts in the lee of both
    const cr = Z.R_('crest'),
      hd = sg * Math.max(5.2, hw(s0, sg) - 0.6),
      hp = l.pt(s0 + (cr() - 0.5) * 4, hd),
      h = hut(hp[0], hp[1], 0, -Math.sign(hd), 1),
      q = l.pt(s0 + (cr() - 0.5) * 3, -sg * 3.4);
    Z.rocks(cr, q[0], q[1], 6, 1.6, 1.25);
    for (const a of [-1, 1]) {
      const p = l.pt(s0 + a * (R1 - 2.2), a * sg * 2.6);
      Z.rocks(cr, p[0], p[1], 3 + ((cr() * 2) | 0), 2.4, 1.25);
      Z.blob(p[0] + a * 1.6, p[1], 3.4 * k + 0.6, 1.5, cr() * 3, 15, i => {
        if (t[i] < WATER && !(S.c[i] & C_PATH) && !S.f[i]) S.r[i] = R_SNOW;
      });
    }
    {
      const p = l.pt(s0 + (cr() < 0.5 ? -1 : 1) * (R1 + 3.4 * k), sg * 3.6);
      Z.blob(p[0], p[1], 3.2 * k + 0.8, 2.1 * k + 0.6, cr() * 3, 16, (i, d) => {
        if (!(S.c[i] & C_PATH) && !S.f[i]) ice(i, e[i]);
      });
    }
    // the lee side: one shoulder of the slope lies under deep snow, off the road
    {
      const a = cr() < 0.5 ? 1 : -1,
        p = l.pt(s0 + a * (R1 + 3 * k + 1), -sg * hw(s0, -sg) * 0.58);
      Z.blob(
        p[0],
        p[1],
        (6 + 2 * cr()) * k,
        hw(s0, -sg) * 0.42 + 0.6,
        cr() * 0.8 - 0.4,
        17,
        i => {
          if (t[i] < WATER && !(S.c[i] & C_PATH) && !S.f[i] && S.r[i] !== R_ICE) S.r[i] = R_SNOW;
        },
        0.4
      );
    }
    Z.smooth();
    Z.done('saddle', [u0, v0, 4 * k + 1.4], {hut: h}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < R1 && Math.abs(q[1]) < hw(s0, 1);
    });
  } else if (kind === 'switch') {
    const n = Math.max(2, Math.min(3, nt)),
      lw = (5.6 + 1.2 * r()) * k + 0.6,
      a0 = -V * 0.2 - lw * (n - 1) * 0.62,
      wob = (u, q) => 3.2 * k * (vn(u * 0.05, q, sd + 20) - 0.5) + (vn(u * 0.2, q + 4, sd + 20) - 0.5) * 1.4,
      tilt = (r() - 0.5) * 0.16,
      lip = (j, u) => a0 + (j - 1) * lw + wob(u, j) * (j === 1 ? 1 : 0.8) + tilt * u,
      r1 = r(),
      strm = u => -V + (V + a0) * 0.4 + tilt * u * 0.6 + (vn(u * 0.06, 9, sd + 21) - 0.5) * V * 0.22,
      H_ = j => Math.min(j, Math.floor(22 / fs)) * fs,
      wall = u => lip(n, u) + (9 + 4 * r1) * k + 4 * (vn(u * 0.045, 17, sd + 20) - 0.5) * 2;
    const d0_ = r() < 0.5 ? 1 : -1;
    // from the stream up: the ravine, the lower road's ground, a ledge for every leg of the road, the high ground
    Z.each((i, u, v, x, y) => {
      const ds = v - strm(u),
        w = 1.2 + 0.8 * vn(u * 0.12, 3, sd + 22);
      let lv = 0;
      for (let j = 1; j <= n; j++) if (v > lip(j, u) + (j > 1 ? 0.7 * n2(x, y, 0.3, 23) : 0)) lv = j;
      if (v > wall(u) + 0.8 * n2(x, y, 0.3, 26)) lv = n + 1;
      const b = Math.round(fbm(x / 14, y / 14, sd + 6) * 1.6),
        p = Z.pn(x, y, 0.18, 7);
      S.r[i] = 0;
      if (Math.abs(ds) < w) {
        if (vn(u * 0.16, 5, sd + 24) > 0.42) ice(i, -4);
        else {
          t[i] = WATER;
          e[i] = -4;
          S.g[i] |= G_LAKE;
        }
      } else if (Math.abs(ds) < w + 1.5 + 1.4 * vn(x * 0.2, y * 0.2, sd + 25)) {
        e[i] = -3;
        t[i] = p > 0.5 ? DIRT : STONE;
        S.r[i] = p > 0.62 ? R_ROCKS : 0;
      } else {
        e[i] = cl(b + H_(lv), -8, 24);
        t[i] = lv > n ? (p > 0.45 ? STONE : GRASS) : lv >= 2 ? (p > 0.6 ? STONE : GRASS) : p > 0.84 ? DIRT : GRASS;
        snow(i, lv);
      }
    });
    {
      const q = d0_ * U * (0.1 + 0.35 * r());
      Z.cut(
        [
          [q, wall(q) - 3],
          [q + 3, wall(q + 3) + 3.5]
        ],
        2
      );
    }
    // the road: along the bottom, up and back on each ledge, away over the top
    const d0 = d0_,
      mid = (j, u) =>
        j === 0
          ? a0 + tilt * u - (a0 - strm(0)) * 0.42
          : j >= n
            ? lip(n, u) + 3.4 * k + 1
            : (lip(j, u) + lip(j + 1, u)) / 2,
      ends = [],
      pts = [[-d0 * (U + 5), mid(0, -d0 * U)]];
    let d = d0,
      uh = 0;
    for (let j = 0; j < n; j++) {
      uh = d * (U * (0.3 + 0.2 * r()));
      const back = d * 3.4 * k;
      pts.push(
        [uh * 0.2 - d * 2, mid(j, uh * 0.2)],
        [uh - back, mid(j, uh)],
        [uh + back * 0.55, (mid(j, uh) + mid(j + 1, uh)) / 2],
        [uh - back, mid(j + 1, uh)]
      );
      ends.push([uh, (mid(j, uh) + mid(j + 1, uh)) / 2]);
      d = -d;
    }
    pts.push([d * U * 0.55, mid(n, d * U * 0.55) + 1.5], [d * (U + 5), mid(n, d * U) + 2]);
    Z.road(pts, 2, 'd');
    // a stone chute straight up between the legs, a goat's way at the far end, and two breaks in the ravine's side
    const uc = -ends[0][0] * 0.15 + (r() - 0.5) * 6;
    Z.cut(
      [
        [uc + 1, mid(0, uc) + 1.2],
        [uc, lip(1, uc) + 1],
        [uc - 1.5, lip(2, uc) - 1],
        [uc - 1, lip(n, uc) + 2.5]
      ],
      2,
      {rough: 0.75}
    );
    {
      const ug = -ends[n - 1][0] * 1.45,
        q = cl(ug, -U + 4, U - 4);
      Z.cut(
        [
          [q, mid(0, q)],
          [q + 2, (lip(1, q) + lip(2, q)) / 2],
          [q - 1, lip(n, q) + 2.5]
        ],
        1
      );
    }
    for (const a of [-1, 1]) {
      const u = a * U * (0.35 + 0.3 * r());
      for (const s of [-1, 1])
        if (s > 0 || r() < 0.8)
          Z.cut(
            [
              [u, strm(u) + s * 1.6],
              [u + a * 2, strm(u) + s * (5 + k)]
            ],
            2
          );
    }
    // where it is held: a cart across the middle leg, stores behind; a shrine of stacked stones at the turn above
    const b = Z.R_('block'),
      um = (ends[0][0] + ends[1][0]) / 2,
      vm = mid(1, um);
    {
      const [x, y] = Z.P(um, vm),
        i = Z.at(x, y);
      if (i >= 0) {
        Z.put(b, um, vm + 0.2, {t: 'C', s: 1, a: Z.ang(0.4, 1)});
        const g = ends[1][0] > um ? 1 : -1;
        Z.gear(b, um + g * 2.6, vm, [
          ['X', 0, -1.7],
          ['B', 0.8, -1.8],
          ['X', 1.4, 1.7],
          ['B', 0.5, 1.9, 0.75]
        ]);
        Z.put(b, um - g * 2.2, vm - 1.6, {t: 'l', du: 0.4, dv: 3.2, s: 0.85});
      }
    }
    {
      const [u, v] = ends[1];
      Z.rocks(b, u + (u > 0 ? 3.2 : -3.2) * k, v, 6, 1.8, 1.2);
      const [u2, v2] = ends[0];
      Z.rocks(b, u2 + (u2 > 0 ? 3 : -3) * k, v2, 4, 1.8, 1.1);
    }
    Z.smooth();
    Z.done(
      'switch',
      [um, vm, 3.6 * k + 1.4],
      {},
      (u, v) => v > lip(1, u) - 2 && v < lip(n, u) + 2 && Math.abs(u) < Math.max(...ends.map(q => Math.abs(q[0]))) + 4
    );
  } else {
    const l = Z.across(r, u0, v0, V * 0.26, {form: r() < 0.5 ? 'ess' : 'bow'}),
      s0 = l.q(u0, v0)[0],
      nar = Math.max(5.5, 6.4 * k + 1.2),
      hw = (s, sg) => {
        const a = Math.max(0, Math.abs(s - s0) - 4) / (U * 0.42);
        return (
          nar +
          (V * 0.36 - nar * 0.4) * (1 - Math.exp(-a * a)) +
          1.4 * (vn(s * 0.08, sg + 3, sd + 8) - 0.5) * Math.min(1, a * 2)
        );
      };
    // straight and level where the wall stands
    const C = l.pt(s0, 0),
      uw = Math.round(C[0]),
      vw = Math.round(C[1]);
    valley(l, hw);
    Z.each((i, u, v) => {
      if (Math.abs(u - uw) < 5.5 && Math.abs(v - vw) < nar + 2.4) {
        const h = Math.abs(v - vw) > nar ? null : 1;
        if (h === 1) {
          e[i] = 1;
          S.b[i] = 0;
          S.g[i] &= ~G_BIOME;
          if (t[i] === STONE) t[i] = GRASS;
        } else if (e[i] < fs) e[i] = cl(1 + fs, -8, 24);
      }
    });
    const vg = vw + Math.round((r() - 0.5) * nar * 0.7),
      fell = r() < 0.5 ? -1 : 1,
      o = Z.wall(uw, vw - Math.ceil(nar) - 1, vw + Math.ceil(nar) + 1, {gate: vg, fell, r: Z.R_('wall')});
    const pts = [];
    for (let s = 0; s <= l.len; s += 4) {
      const p = l.pt(s, (vn(s * 0.07, 5, sd + 12) - 0.5) * 6 * cl((Math.abs(s - s0) - 6) / 10, 0, 1)),
        q = sm(12, 4, Math.abs(p[0] - uw));
      p[1] += (vg + 1 - p[1]) * q;
      pts.push(p);
    }
    Z.road(pts, 2, 'd');
    // the goat track over the shoulder on the side that stands, and the scree that lets one climb the other shoulder
    const sg = -fell,
      w1 = nar + tw[sg][0] * 0.45,
      tr = [
        l.pt(s0 - 13 * k - 3, sg * (hw(s0 - 13 * k - 3, sg) - 2)),
        l.pt(s0 - 7 * k - 1, sg * (w1 + 0.5)),
        [uw, vw + sg * (w1 + 1.2)],
        l.pt(s0 + 7 * k + 1, sg * (w1 + 0.5)),
        l.pt(s0 + 13 * k + 3, sg * (hw(s0 + 13 * k + 3, sg) - 2))
      ];
    Z.road(tr, 1, 't', {g: 1.6, cut: 1});
    gully(l, hw, s0 + (r() < 0.5 ? -1 : 1) * (9 * k + 4), fell, Math.min(2, nt), r() < 0.5 ? 1 : -1);
    // snow has blown up deep against the broken side of the wall, over the stones on the way through the gap
    for (const o of [-1, 1])
      Z.blob(
        uw + 1 + o * (5.5 + r()) * k + o * 2,
        vw + fell * nar * 0.55,
        (4 + 1.5 * r()) * k + 0.6,
        nar * 0.5 + 0.6,
        r() * 0.6 - 0.3,
        18,
        i => {
          if (t[i] < WATER && !(S.c[i] & C_PATH) && !S.f[i] && Math.abs(e[i] - 1) < 3) S.r[i] = R_SNOW;
        },
        0.4
      );
    // the watch's hut behind the wall, stores by the gate, stones from the fallen tower
    const b = Z.R_('watch'),
      back = r() < 0.5 ? 1 : -1,
      hp = [uw + back * (8 * k + 3), vw - Math.sign(vg - vw || 1) * (nar * 0.45)],
      h = hut(hp[0], hp[1], -back, 0, 0, 1);
    Z.gear(b, uw + back * 3.4, vg + 1, [
      ['X', 0, -2.6],
      ['B', 0.9, -2.4],
      ['X', 0.2, 2.8],
      ['V', 4.6, -0.8, 0.95, Z.ang(0, 1)],
      ['F', 2.6, 3.4, 0.8]
    ]);
    Z.smooth();
    Z.done(
      'gate',
      [uw, vg + 1, 3.4 * k + 1.5],
      {hut: h, tower: o.tower},
      (u, v) => Math.abs(u - uw) < 9 * k + 4 && Math.abs(v - vw) < nar
    );
  }
};
// Ambush road
//   cut     a road worn down between two banks that do not match: one high and wooded, one low with fields behind it
//   bend    the road turns sharply round a wooded bluff, and the block is just past the corner
//   broken  a stream has taken the middle out of the bridge; the block is there, with the old ford upstream
//   hill    a road along a hillside: a cliff above it, a drop below, and a wood on the lower slope to escape into
LAYOUTS.ambush = ['cut', 'bend', 'broken', 'hill'];
SCF.ambush = (RG, sd, am) => {
  const Z = gKit(RG, sd, 'ambush'),
    kind = layOf('ambush'),
    r = Z.R_('plan'),
    {U, V, k, e, t} = Z,
    fs = hgt(4),
    nt = cl(Math.floor(18 / fs), 1, 2),
    n2 = Z.n,
    b = Z.R_('block'),
    base = (x, y, m) => Math.round(fbm(x / 16, y / 16, sd + 3) * (m || 2)),
    u0 = (r() - 0.5) * U * 0.36,
    v0 = (r() - 0.5) * V * 0.2;
  // the block: a cart slewed across the road, felled trunks, what fell off it. (u,v) on the road, (du,dv) the way it runs
  const block = (u, v, du, dv, logs) => {
    Z.L.cart = 1;
    const at = (a, c) => [u + du * a - dv * c, v + dv * a + du * c],
      p = at(0, 0.2);
    Z.put(b, p[0], p[1], {t: 'C', s: 1.05, a: Z.ang(du, dv) + (b() < 0.5 ? 1 : -1) * (0.7 + 0.6 * b())});
    if (logs !== 0)
      for (const o of [0, 1.1]) {
        const g = b() < 0.5 ? -1 : 1,
          q = at((logs || 1) * (3.6 + o), -1.9),
          w = at((logs || 1) * (3.6 + o + 0.7 * g * b()), 2.1);
        Z.put(b, q[0], q[1], {t: 'l', du: w[0] - q[0], dv: w[1] - q[1], s: 0.95});
      }
    for (let j = 0; j < 3 + am; j++) {
      const q = at((b() - 0.5) * 6, (b() < 0.5 ? -1 : 1) * (1.6 + b() * 1.2)),
        i = Z.iu(...q);
      if (i < 0 || t[i] >= WATER || S.f[i] || !sFree(...Z.P(...q), 0.45)) continue;
      Z.put(b, q[0], q[1], {t: b() < 0.55 ? 'X' : 'B', s: 0.8 + 0.2 * b(), a: b() * 6.283});
    }
  };
  // somewhere to shoot from: a few stones or a felled trunk with brush, at the lip
  const hide = (u, v) => {
    const c = b();
    if (c < 0.45) Z.rocks(b, u, v, 3, 1.7, 1.25);
    else if (c < 0.75) {
      const a = b() * 3.14;
      Z.put(b, u - Math.cos(a) * 1.3, v - Math.sin(a) * 1.3, {
        t: 'l',
        du: Math.cos(a) * 2.6,
        dv: Math.sin(a) * 2.6,
        s: 1
      });
      Z.put(b, u + 0.8, v + 0.9, {t: 'b', s: 1});
    } else
      for (let j = 0; j < 4; j++) {
        const x = u + (b() - 0.5) * 3,
          y = v + (b() - 0.5) * 2;
        if (Z.free(x, y, 0.4)) Z.put(b, x, y, {t: 'b', s: 0.95 + 0.35 * b()});
      }
  };
  const wd = Z.R_('wood');
  if (kind === 'cut') {
    const l = Z.across(r, u0, v0, V * 0.42),
      s0 = l.q(u0, v0)[0],
      hi = r() < 0.5 ? 1 : -1,
      F = l.field(),
      w1 = (4.5 + 3 * r()) * k,
      hw = (s, g) =>
        2.5 +
        (g === hi ? 0.6 : 2.2) * sm(6, U * 0.5, Math.abs(s - s0)) +
        1.3 * vn(s * 0.09, g + 5, sd + 4) +
        (g !== hi ? 1.2 : 0);
    // the high bank goes up in two steps; the low one is a single lip that sinks into the fields at its ends
    const lip2 = s => w1 + 2.2 * n2(s, 3, 0.07, 5) + (nt < 2 ? 99 : 0),
      off = s0 + (r() < 0.5 ? -1 : 1) * U * (0.45 + 0.2 * r()),
      lw = s => 1 - 0.98 * sm(5, 0, Math.abs(s - off) - 4) * 1;
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i],
        g = d < 0 ? -1 : 1,
        dv = Math.abs(d) - hw(s, g) - 0.5 * n2(x, y, 0.3, 6);
      let h = base(x, y);
      if (dv > 0) h += g === hi ? (dv > lip2(s) ? 2 : 1) * fs : Math.round(Math.max(3, Math.min(fs, 8)) * lw(s));
      e[i] = cl(h, -8, 24);
      t[i] = GRASS;
      S.r[i] = 0;
    });
    const pts = [];
    for (let s = 0; s <= l.len; s += 5) pts.push(l.pt(s, (vn(s * 0.1, 4, sd + 7) - 0.5) * 1.6));
    Z.road(pts, 2, 'd');
    const up = (s, g, q) => {
      const w = hw(s, g),
        p = [l.pt(s - 2, g * (w - 1.4)), l.pt(s, g * (w + 1.8))];
      if (q > 1) p.push(l.pt(s + 2.5, g * (w + w1 + 1)));
      Z.cut(p, 2);
    };
    up(s0 - (9 + 6 * r()), hi, 2);
    up(s0 + (12 + 7 * r()), hi, 2);
    up(s0 + (r() < 0.5 ? -1 : 1) * (7 + 5 * r()), -hi, 1);
    if (r() < 0.7) up(s0 - (16 + 6 * r()), -hi, 1);
    Z.smooth();
    block(...l.tan(s0).slice(0, 2), ...l.tan(s0).slice(2), r() < 0.5 ? 1 : -1);
    for (const [a, g, o] of [
      [-4.5, hi, 1.6],
      [0.5, hi, 1.8],
      [5, hi, 1.5],
      [-1.5, -hi, 1.6],
      [6.5, -hi, 1.7]
    ])
      hide(...l.pt(s0 + a + (b() - 0.5) * 2, g * (hw(s0 + a, g) + o)));
    Z.wood(wd, (u, v) => {
      const q = l.q(u, v),
        dd = q[1] * hi - hw(q[0], hi) - w1 * 0.55,
        m = vn(u * 0.08, v * 0.08, sd + 8);
      return dd < 0 ? 0 : sm(0, 5, dd) * sm(0.36, 0.5, m);
    });
    Z.done('cut', [u0, v0, 3.2 * k + 1.2], {two: nt > 1}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < 9 && Math.abs(q[1]) < hw(q[0], 1) + 3;
    });
  } else if (kind === 'bend') {
    const cr = [u0 * 0.6 + 2, v0 - 1],
      a = 3 + 4 * r(),
      x = r() < 0.5 ? 1 : -1,
      l = Z.line(
        [
          [-U - 7, cr[1] - V * (0.1 + 0.25 * r())],
          [cr[0] - a - 9 * k, cr[1] - V * 0.06],
          [cr[0] - 1, cr[1] + 0.5],
          [cr[0] + 2.5 * k, cr[1] + 8 * k + a],
          [cr[0] + (2 + x * 6) * k, V * 0.72],
          [cr[0] + x * U * 0.3, V + 7]
        ],
        7
      ),
      s0 = l.q(cr[0], cr[1])[0],
      F = l.field();
    // the bluff fills the inside of the turn, steep toward the road; outside it the ground falls away to a stream
    const Rb = [12 + 3 * r(), 10 + 2.5 * r()],
      bc = [cr[0] - (Rb[0] * 0.72 + 2.8) * k - 1.2, cr[1] + (Rb[1] * 0.72 + 2.6) * k + 1.2];
    r(); // not used, but it keeps the random numbers after it as they were
    const bluff = (u, v, x, y, f) =>
        Math.hypot((u - bc[0]) / (Rb[0] * k * f), (v - bc[1]) / (Rb[1] * k * f)) + 0.22 * n2(x, y, 0.12, 9),
      st = Z.line(
        [
          [U * 0.1 + cr[0], -V - 6],
          [cr[0] + U * 0.16, -V * 0.55],
          [cr[0] + (13 + 3 * r()) * k, cr[1] - 2],
          [cr[0] + (15 + 4 * r()) * k, cr[1] + V * 0.5],
          [cr[0] + U * 0.42, V + 6]
        ],
        6
      ),
      G = st.field();
    Z.each((i, u, v, x, y) => {
      const d = Math.abs(F.d[i]),
        ds = Math.abs(G.d[i]),
        q = bluff(u, v, x, y, 1),
        q2 = bluff(u, v, x, y, 0.6);
      let h = base(x, y);
      if (d > 1.7) {
        if (q2 < 1 && nt > 1) h += 2 * fs;
        else if (q < 1) h += fs;
      }
      t[i] = GRASS;
      S.r[i] = 0;
      // a second rise on the far side of the road before the turn: the other jaw of the trap
      const o = -F.d[i],
        as = F.s[i] - s0 + 9 * k;
      if (
        o > 4 + 1.2 * n2(x, y, 0.15, 10) &&
        o < 4 + 8 * k &&
        Math.abs(as) < 9 * k * (1 + 0.2 * n2(x, y, 0.1, 11)) &&
        ds > 4
      )
        h += Math.min(fs, 8);
      const wd_ = 0.8 + 0.7 * vn(G.s[i] * 0.1, 2, sd + 12);
      if (ds < wd_) {
        t[i] = WATER;
        h = -1;
      } else if (ds < wd_ + 3) h = Math.min(h, Math.round(ds - wd_));
      e[i] = cl(h, -8, 24);
    });
    Z.road(
      l.C.filter((_, j) => j % 5 === 0 || j === l.C.length - 1),
      2,
      'd'
    );
    // over the bluff: a short path across the corner, and a gully up its back
    const q1 = l.pt(s0 - 17 * k, 1),
      q2 = l.pt(s0 + 15 * k, 1);
    Z.road(
      [
        q1,
        [q1[0] * 0.55 + bc[0] * 0.45, q1[1] * 0.55 + bc[1] * 0.45 + 1],
        [bc[0] + 1, bc[1] - 1],
        [q2[0] * 0.5 + bc[0] * 0.5, q2[1] * 0.5 + bc[1] * 0.5],
        q2
      ],
      1,
      't',
      {g: 1.7, cut: 1}
    );
    Z.cut(
      [
        [bc[0] - Rb[0] * k * 0.75, bc[1] + Rb[1] * k * 1.05],
        [bc[0] - 1, bc[1] + 1.5]
      ],
      2
    );
    {
      const p = l.pt(s0 - 9 * k, -3),
        p2 = l.pt(s0 - 11 * k, -9 * k);
      Z.cut([p2, l.pt(s0 - 10 * k, -6 * k - 2)], 2);
      Z.cut([[p[0] - 7 * k, p[1] - 1], l.pt(s0 - 13 * k, -7)], 2);
    }
    Z.smooth();
    const m = l.tan(s0 + 6.5 * k);
    block(...m, 1);
    for (const o of [-5, -1.5, 2.5, 6]) {
      const p = l.pt(s0 + o * k + 1, 2.9 + b());
      hide(p[0] - 0.4, p[1] + 0.4);
    }
    {
      const p = l.pt(s0 - 9 * k, -6.2);
      hide(...p);
    }
    Z.wood(wd, (u, v, i) => {
      const [x, y] = Z.P(u, v),
        q = bluff(u, v, x, y, 1),
        ds = Math.abs(st.q(u, v)[1]);
      return q < 0.95 ? 0.8 : ds < 2.4 ? 0.5 * (vn(u * 0.12, v * 0.12, sd + 13) > 0.5) : 0;
    });
    Z.done(
      'bend',
      [m[0], m[1], 3.2 * k + 1.2],
      {},
      (u, v) => Math.abs(l.q(u, v)[0] - s0 - 3) < 11 * k && Math.abs(l.q(u, v)[1]) < 4
    );
  } else if (kind === 'broken') {
    const l = Z.across(r, u0, v0, V * 0.3, {form: r() < 0.5 ? 'ess' : 'bow'}),
      lean = (r() - 0.5) * U * 0.5,
      j = () => (r() - 0.5) * 13,
      st = Z.line(
        [
          [u0 + lean, -V - 7],
          [u0 + lean * 0.55 + j(), -V * 0.55],
          [u0 - 1.5, v0 - 5],
          [u0 - 0.5, v0 + 5],
          [u0 - lean * 0.5 + j(), V * 0.5],
          [u0 - lean + j(), V + 7]
        ],
        7
      ),
      s0 = l.q(u0, v0)[0],
      F = st.field(),
      fv = v0 + (r() < 0.5 ? -1 : 1) * (10 + 3 * r()) * k,
      fp = st.pt(st.q(u0, fv)[0], 0),
      fs1 = st.q(...fp)[0],
      dp = Math.max(3, Math.min(4, fs)),
      nx = r() < 0.5 ? 1 : -1,
      wf = s => 1.7 + 0.8 * vn(s * 0.08, 3, sd + 14) - 0.7 * sm(4, 1.5, Math.abs(s - fs1));
    // the stream runs in a bed of its own, a step below the fields; the banks come down to it at the ford and here and there
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = Math.abs(F.d[i]),
        w = wf(s),
        lo = Math.max(sm(6, 3, Math.abs(s - fs1)), sm(0.56, 0.7, vn(s * 0.055, 8, sd + 15)));
      t[i] = GRASS;
      S.r[i] = 0;
      let h = base(x, y, 1.4) + 2;
      if (d < w) {
        t[i] = WATER;
        h = 2 - dp - (d < w - 1 ? 1 : 0);
        S.g[i] |= G_RAVINE;
      } else {
        const bk = w + 0.9 + 1.3 * vn(s * 0.15, F.d[i] < 0 ? 1 : 2, sd + 16);
        h =
          d < bk
            ? 2 - dp + 1
            : Math.min(h, Math.round(2 - dp + 1 + (1 - lo) * 20 + (d - bk) * (0.45 + 0.4 * (1 - lo))));
      }
      e[i] = cl(h, -8, 24);
    });
    // where they lie in wait: a wooded rise over the far bank, with two ways up
    const kn = [u0 + nx * (8.5 + 2 * r()) * k + nx * 1.5, v0 - Math.sign(fv - v0) * (5.5 + 2 * r()) * k];
    Z.blob(
      kn[0],
      kn[1],
      (7 + 2 * r()) * k,
      (4.8 + 1.4 * r()) * k,
      r() * 1.2 - 0.6,
      17,
      (i, d) => {
        if (t[i] < WATER && Math.abs(l.q(...Z.loc((i % W) + 0.5, ((i / W) | 0) + 0.5))[1]) > 2.6)
          e[i] = cl(2 + fs + (d < 0.5 && nt > 1 ? Math.min(fs, 4) : 0), -8, 24);
      },
      0.45
    );
    const B = Z.bridge(u0, v0, 'u', 2, 1, {
      h: 2,
      miss: (q, n) => (n < 4 ? q === n >> 1 : Math.abs(q - (n - 1) / 2) < 1.1)
    });
    const a = B ? B.a : [u0 - 3, v0],
      c = B ? B.b : [u0 + 3, v0];
    const pa = [],
      pb = [];
    for (let s = 0; s < l.len; s += 5) {
      const p = l.pt(s, 0);
      (p[0] < a[0] - 5 ? pa : p[0] > c[0] + 5 ? pb : []).push(p);
    }
    Z.road([...pa, [a[0] - 3, a[1]], a], 2, 'd', {h1: 2});
    Z.road([c, [c[0] + 3, c[1]], ...pb], 2, 'd', {h0: 2});
    // the old ford and the track that still goes round by it
    const t1 = l.pt(s0 - 15 * k - 3, 0),
      t2 = l.pt(s0 + 15 * k + 3, 0);
    Z.road(
      [
        t1,
        [fp[0] - 6 * k - 1, fp[1] * 0.75 + t1[1] * 0.25],
        [fp[0] - 2, fp[1]],
        [fp[0] + 2, fp[1]],
        [fp[0] + 6 * k + 1, fp[1] * 0.75 + t2[1] * 0.25],
        t2
      ],
      2,
      't',
      {ford: 1, g: 1, cut: 1}
    );
    // a trunk that has come down across the stream below the bridge
    {
      const s = st.q(u0, v0)[0] + (fv > v0 ? -1 : 1) * (7 + 3 * r()) * k,
        q = st.tan(s),
        w = wf(s) + 1.6;
      Z.put(b, q[0] + q[3] * w, q[1] - q[2] * w, {t: 'l', du: -q[3] * w * 2, dv: q[2] * w * 2, s: 1.05});
      for (const g of [-1, 1]) Z.cut([st.pt(s - 1.5, g * (w - 0.6)), st.pt(s - 2.5, g * (w + 4))], 2, {rough: 0.15});
    }
    {
      const w = Math.sign(kn[1] - v0) || 1;
      Z.cut(
        [
          [kn[0] + nx * 3 * k, kn[1] + w * 9 * k],
          [kn[0] + nx * 2 * k, kn[1] + w * 5 * k],
          [kn[0], kn[1] + w]
        ],
        2
      );
      Z.cut(
        [
          [kn[0] + nx * 10 * k, kn[1] - w * 3 * k],
          [kn[0] + nx * 6 * k, kn[1] - w * 2 * k],
          [kn[0] + nx * 1.5, kn[1]]
        ],
        2
      );
    }
    Z.smooth();
    const g = -nx,
      e0 = g > 0 ? c : a;
    block(e0[0] + g * 3.4, e0[1] + 0.2, g, 0, 1);
    for (const [x, y] of [
      [-3, -1.6],
      [0.5, -2.6],
      [3.5, -1]
    ])
      hide(kn[0] + nx * x * k, kn[1] - Math.sign(kn[1] - v0) * Math.abs(y) * k);
    Z.wood(wd, (u, v) => {
      const q = Math.hypot((u - kn[0]) / 9, (v - kn[1]) / 6.5) / k,
        d = Math.abs(st.q(u, v)[1]);
      return q < 1 && q > 0.35
        ? 0.6
        : d > 2.5 && d < 8 * k && (u - u0) * g > 0 && vn(u * 0.09, v * 0.09, sd + 18) > 0.5 && Math.abs(v - v0) > 3.5
          ? 0.6
          : 0;
    });
    Z.done(
      'broken',
      [u0, v0, 3.6 * k + 1.4],
      {},
      (u, v) => (Math.abs(u - u0) < 8 && Math.abs(v - v0) < 5) || Math.hypot(u - fp[0], v - fp[1]) < 4
    );
  } else {
    const l = Z.across(r, u0, v0, V * 0.3),
      s0 = l.q(u0, v0)[0],
      F = l.field(),
      H0 = Math.max(3, Math.min(fs, 8)),
      rl = H0,
      w = s => 3 + 1.3 * vn(s * 0.08, 3, sd + 19),
      up = s => w(s) + 0.8 + 1.6 * vn(s * 0.09, 4, sd + 19),
      w2 = (4 + 2.5 * r()) * k,
      dn = s => w(s) + 0.3 + 1.2 * vn(s * 0.11, 6, sd + 19),
      dw = (5 + 2 * r()) * k,
      stp = Z.line(
        [
          [-U - 6, -V * 0.62],
          [-U * 0.4, -V * 0.78 + r() * 4],
          [u0, -V * 0.66 + r() * 3],
          [U * 0.45, -V * 0.8 + r() * 4],
          [U + 6, -V * 0.6]
        ],
        6
      ),
      G = stp.field();
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.5 * n2(x, y, 0.3, 20);
      let h = base(x, y, 1.6);
      t[i] = GRASS;
      S.r[i] = 0;
      if (d > up(s)) h += rl + fs * (nt > 1 && d > up(s) + w2 + 1.6 * n2(x, y, 0.1, 21) ? 2 : 1);
      else if (d > -dn(s)) h = rl + Math.round(0.6 * n2(x, y, 0.1, 22) * 0);
      else h = Math.max(h, Math.round(rl - 3 - (((-d - dn(s)) * (rl - 1)) / dw) * 0.6));
      const ds = Math.abs(G.d[i]),
        ww = 1 + 0.6 * vn(G.s[i] * 0.1, 1, sd + 23);
      if (ds < ww) {
        t[i] = WATER;
        h = -1;
      } else if (ds < ww + 2.6) h = Math.min(h, Math.round(ds - ww));
      e[i] = cl(h, -8, 24);
    });
    Z.road(
      l.C.filter((_, j) => j % 5 === 0 || j === l.C.length - 1),
      2,
      'd',
      {g: 0.7}
    );
    // down through the wood and up behind the cliff, twice each, never opposite one another
    const g = r() < 0.5 ? 1 : -1;
    for (const [a, q] of [
      [11 + 4 * r(), -1],
      [-13 - 5 * r(), -1],
      [8 + 4 * r(), 1],
      [-9 - 6 * r(), 1]
    ]) {
      const s = s0 + g * a * k,
        o = r() < 0.5 ? -1 : 1;
      if (q < 0) Z.cut([l.pt(s, -w(s) + 1.6), l.pt(s + o * 3, -dn(s) - 2.4), l.pt(s + o * 5.5, -dn(s) - 6 * k)], 2);
      else
        Z.cut(
          [l.pt(s, w(s) - 1), l.pt(s + o * 2.5, up(s) + 2), ...(nt > 1 ? [l.pt(s + o * 5.5, up(s) + w2 + 2.5)] : [])],
          2
        );
    }
    {
      const p = stp.pt(stp.q(u0 + 8, -V * 0.7)[0], 0);
      Z.road([l.pt(s0 + g * 24 * k, -dn(s0) - 3 * k), [p[0] + 2, p[1] + 4], [p[0], p[1]], [p[0] - 2, -V - 3]], 1, 't', {
        ford: 1,
        cut: 1
      });
    }
    Z.smooth();
    const m = l.tan(s0);
    block(...m, r() < 0.5 ? 1 : -1);
    for (const a of [-6, -2, 2.5, 6.5]) hide(...l.pt(s0 + a * k, up(s0 + a * k) + 1.6 + b()));
    // boulders off the cliff at the road's edge; the wood below
    for (const a of [-9, 9.5, -15]) Z.rocks(b, ...l.pt(s0 + a * k + b() * 2, w(s0) - 0.4), 3, 1.5, 1.2);
    Z.wood(wd, (u, v) => {
      const q = l.q(u, v),
        d = -q[1] - dn(q[0]) - 1.5;
      return d < 0 ? 0 : sm(0, 2.5, d) * (d < 16 * k ? 0.85 : 0.3) * sm(0.3, 0.45, vn(u * 0.07, v * 0.07, sd + 24));
    });
    Z.done('hill', [m[0], m[1], 3.2 * k + 1.2], {two: nt > 1}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < 10 && Math.abs(q[1]) < up(s0) + 3;
    });
  }
};
// Cliff road: a road between a sheer drop (a chasm: Look ▸ Chasms fills it, a sea of cloud here) and cliffs above
//   ledge   one ledge right across the map, a shrine cut into the rock behind it
//   levels  the road doubles back above itself: two ledges, joined at the turn, by a stair and by a climb
//   washed  a stream has cut the road and falls into the drop; the way round goes above, a scramble goes below
//   head    the road turns round a headland, so each end is blind to the other; a path goes over the top
LAYOUTS.cliff = ['ledge', 'levels', 'washed', 'head'];
SCF.cliff = (RG, sd, am) => {
  const Z = gKit(RG, sd, 'cliff'),
    kind = layOf('cliff'),
    r = Z.R_('plan'),
    {U, V, k, e, t} = Z,
    fs = cl(hgt(4), 3, 8),
    n2 = Z.n,
    b = Z.R_('road'),
    B0 = kind === 'washed' ? Math.min(4, fs) : 2,
    rock = i => {
      S.b[i] = B_MOUNTAIN;
      S.g[i] |= G_BIOME;
    },
    u0 = (r() - 0.5) * U * 0.34,
    v0 = -V * (0.24 + 0.2 * r());
  // the edge of the drop: a line, the road's ledge beside it (lw wide), cliffs behind in steps. up(s,d) the step a square is on
  const lay = (F, lw, up, floor) =>
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.55 * n2(x, y, 0.28, 5);
      S.r[i] = 0;
      if (d < 0) {
        t[i] = CHASM;
        e[i] = -6;
        return;
      }
      const q = d < lw(s) ? 0 : up(s, d, x, y);
      const h = floor ? floor(s) : B0;
      e[i] = cl(h + q * fs + (q ? Math.round(fbm(x / 12, y / 12, sd + 7) * 1.4 - 0.3) : 0), -8, 24);
      t[i] = q && Z.pn(x, y, 0.16, 8) > 0.56 ? STONE : GRASS;
      rock(i);
    });
  // a rail of posts along the drop, gone in places; a broken post at the first gap
  const rail = (ok, gaps) => {
      Z.each((i, u, v, x, y) => {
        if (t[i] === CHASM || S.f[i] || (Math.abs(e[i] - ok.h) > 1 && !(ok.f && ok.f(u, v)))) return;
        if (ok.f && !ok.f(u, v)) return;
        for (const [dx, dy] of D) {
          const j = Z.at(x + dx, y + dy);
          if (j < 0 || t[j] !== CHASM || S.f[j]) continue;
          if (gaps.some(g => Math.hypot(g[0] - u, g[1] - v) < g[2]) || hash(x * 3 + dx, y * 3 + dy, sd + 9) < 0.05)
            continue;
          sEdge(x, y, dx, dy, M_WOOD | W_FENCE);
        }
      });
      for (const g of gaps) {
        const p = Z.iu(g[0], g[1]);
        if (p >= 0 && t[p] < WATER) Z.put(b, g[0], g[1], {t: 'l', du: (b() - 0.5) * 1.2, dv: -0.8, s: 0.4});
      }
    },
    gapsOf = (l, n, at, s1) =>
      Array.from({length: n}, () => {
        const s = l.len * 0.16 + b() * l.len * 0.68;
        return Math.abs(s - (s1 ?? -99)) < 5 ? null : [...l.pt(s, 0.5), 1.1 + 0.9 * b()];
      }).filter(Boolean);
  // the shrine, cut back into the cliff: its front stands on the ledge, lanterns at the door
  const shrine = (l, s, d, h) => {
    const q = l.tan(s),
      ax = Math.abs(q[2]) >= Math.abs(q[3]),
      p = l.pt(s, d),
      sg = ax ? Math.sign(q[2]) || 1 : -(Math.sign(q[3]) || 1),
      [a, c] = [Math.round(p[0]), Math.round(p[1])],
      bx = ax
        ? [a - 2.5, sg > 0 ? c - 0.5 : c - 3.5, a + 1.5, sg > 0 ? c + 2.5 : c - 0.5]
        : [sg > 0 ? a - 0.5 : a - 3.5, c - 2.5, sg > 0 ? a + 2.5 : a - 0.5, c + 1.5];
    for (let u = bx[0] - 1; u <= bx[2] + 1; u++)
      for (let v = bx[1] - 1; v <= bx[3] + 1; v++) {
        const i = Z.iu(u + 0.5, v + 0.5);
        const fr = ax ? (sg > 0 ? v < bx[1] : v > bx[3]) : sg > 0 ? u < bx[0] : u > bx[2],
          ins = u >= bx[0] && u <= bx[2] && v >= bx[1] && v <= bx[3];
        if (i >= 0 && t[i] < WATER && (ins || fr)) {
          e[i] = h;
          t[i] = DIRT;
          S.b[i] = B_MOUNTAIN;
          S.g[i] |= G_BIOME;
        }
      }
    const g = ax ? [0, -sg] : [-sg, 0],
      H1 = Z.house(...bx, g[0], g[1], {k: 'chapel', h});
    if (H1)
      for (const o of [-2.1, 2.1]) {
        const m = [(bx[0] + bx[2] + 1) / 2, (bx[1] + bx[3] + 1) / 2],
          f = 2.6;
        Z.put(b, m[0] + g[0] * f + (ax ? o : 0), m[1] + g[1] * f + (ax ? 0 : o), {t: 'N', s: 0.9, a: 0});
      }
    return H1;
  };
  const fall = (l, s, d, n) => {
      for (let j = 0; j < n; j++) Z.rocks(b, ...l.pt(s + (b() - 0.5) * 3, d), 2 + ((b() * 2) | 0), 1.5, 1.25);
    },
    wd = Z.R_('wood');
  if (kind === 'ledge') {
    const l = Z.across(r, u0, v0, V * 0.34),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      lw = s => 5.6 * k + 1.6 + 2.6 * (vn(s * 0.08, 5, sd + 10) - 0.2),
      w2 = (5 + 2.5 * r()) * k,
      w3 = (9 + 4 * r()) * k,
      top = Math.floor(20 / fs);
    lay(F, lw, (s, d, x, y) => {
      const m = d - lw(s) - w2 - 3 * n2(s, 2, 0.06, 11);
      return Math.min(top, m < 0 ? 1 : m < w3 + 3 * n2(s, 4, 0.05, 12) ? 2 : 3);
    });
    Z.road(
      Array.from({length: Math.ceil(l.len / 5) + 1}, (_, j) => l.pt(j * 5, 2.6 + 1.3 * vn(j * 0.6, 8, sd + 13))),
      2,
      'd',
      {g: 0.6}
    );
    const ss = s0 + (r() < 0.5 ? -1 : 1) * (2 + 3 * r()),
      H1 = shrine(l, ss, lw(ss) - 0.6, B0),
      g = r() < 0.5 ? 1 : -1,
      at = (s, d) => l.pt(s, d),
      up = (s, q, o) =>
        Z.cut([at(s, lw(s) - 1.2), at(s + o * 2, lw(s) + 1.5), ...(q > 1 ? [at(s + o * 5, lw(s) + w2 + 2.5)] : [])], 2);
    // up behind it: a stair beside the shrine, a gully at each end; a path along the shelf above
    {
      const q = l.tan(ss + g * 6.5),
        p = at(ss + g * 6.5, lw(ss + g * 6.5) - 2.5),
        ax = Math.abs(q[2]) >= Math.abs(q[3]);
      Z.steps(p[0], p[1], ax ? 0 : -Math.sign(q[3]), ax ? Math.sign(q[2]) : 0, 2, 1);
    }
    up(ss + 15 * k + 5 * r() + 2, 2, 1);
    up(ss - 14 * k - 6 * r() - 2, 2, -1);
    Z.road(
      Array.from({length: 7}, (_, j) => {
        const s = ss + (j - 3) * 6 * k;
        return at(s, lw(s) + w2 * 0.5 + 0.4);
      }),
      1,
      't',
      {g: 1.5, cut: 1}
    );
    {
      const s = ss - g * (4 + 6 * r());
      Z.cut([at(s, lw(s) + w2 * 0.5), at(s - g * 3, lw(s) + w2 + 2.5)], 2);
    }
    Z.smooth();
    fall(l, s0 - g * (7 + 5 * r()), 2.4, 1);
    for (let s = 4; s < l.len; s += 5 + 6 * b()) fall(l, s, lw(s) - 0.6, 1);
    rail({h: B0}, gapsOf(l, tierN(), 0, ss));
    Z.wood(wd, (u, v) => {
      const q = l.q(u, v);
      return q[1] < lw(q[0]) + 1 ? 0 : sm(0.45, 0.62, vn(u * 0.09, v * 0.09, sd + 14));
    });
    const m = at(ss, 3);
    Z.done('ledge', [m[0], m[1], 3.4 * k + 1.4], {shrine: H1}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - ss) < 9 && q[1] < lw(q[0]) + 2;
    });
  } else if (kind === 'levels') {
    const l = Z.across(r, 0, -V * (0.42 + 0.12 * r()), V * 0.2, {form: r() < 0.5 ? 'bow' : 'ess'}),
      F = l.field(),
      d0 = r() < 0.5 ? 1 : -1,
      lw = s => 5.4 * k + 1.4 + 1.8 * (vn(s * 0.08, 5, sd + 10) - 0.3),
      lw2 = s => 7.2 * k + 1.6 + 2.2 * (vn(s * 0.07, 6, sd + 10) - 0.4),
      w3 = (8 + 4 * r()) * k,
      top = Math.floor(20 / fs),
      sm_ = l.len / 2 + u0 * 0.6,
      sh = sm_ + d0 * U * (0.42 + 0.1 * r());
    lay(F, lw, (s, d, x, y) => {
      const m = d - lw(s) - lw2(s) - 0.6 * n2(x, y, 0.2, 11);
      return Math.min(top, m < 0 ? 1 : m < w3 + 4 * n2(s, 4, 0.05, 12) ? 2 : 3);
    });
    // in along the bottom, round the turn, back along the top; past the turn the low ledge narrows to a goat path
    const lo = s => 2.5 + 0.9 * vn(s * 0.12, 8, sd + 13),
      hi = s => lw(s) + lw2(s) * 0.46,
      pts = [];
    for (let s = d0 > 0 ? 0 : l.len; d0 > 0 ? s < sh - 7 : s > sh + 7; s += d0 * 5) pts.push(l.pt(s, lo(s)));
    pts.push(l.pt(sh - d0 * 3.6 * k, lo(sh)), l.pt(sh, (lo(sh) + hi(sh)) * 0.5), l.pt(sh - d0 * 4 * k, hi(sh)));
    for (let s = sh - d0 * 10; d0 > 0 ? s > 0 : s < l.len; s -= d0 * 5) pts.push(l.pt(s, hi(s)));
    pts.push(l.pt(d0 > 0 ? 0 : l.len, hi(0)));
    Z.road(pts, 2, 'd');
    Z.each((i, u, v, x, y) => {
      const s = (F.s[i] - sh) * d0,
        d = F.d[i];
      if (
        s > 6 * k &&
        d >= 0 &&
        d < lw(F.s[i]) - 1 &&
        t[i] < WATER &&
        !(S.c[i] & C_ROAD) &&
        d > 2.1 + 1.6 * vn(x * 0.2, y * 0.2, sd + 15)
      ) {
        e[i] = B0 + fs;
        rock(i);
      }
    });
    Z.road(
      [l.pt(sh + d0 * 2, 1.4), l.pt(sh + d0 * 12 * k, 1.3), l.pt(sh + d0 * 24 * k, 1.4), l.pt(sh + d0 * 60, 1.5)],
      1,
      't',
      {g: 1.5, cut: 1}
    );
    const ss = sm_ - d0 * (3 + 5 * r()) * k,
      H1 = shrine(l, ss, lw(ss) + lw2(ss) - 1.2, B0 + fs);
    // short ways between the ledges: a built stair, and a break in the rock further along
    {
      const s = ss + d0 * (5 + 2 * r()),
        q = l.tan(s),
        p = l.pt(s, lw(s) - 2.5),
        ax = Math.abs(q[2]) >= Math.abs(q[3]);
      Z.steps(p[0], p[1], ax ? 0 : -Math.sign(q[3]), ax ? Math.sign(q[2]) : 0, 2, 1);
    }
    {
      const s = ss - d0 * (12 + 5 * r()) * k;
      Z.cut([l.pt(s, lw(s) - 1.4), l.pt(s - d0 * 2.5, lw(s) + 1.6)], 2);
    }
    {
      const s = ss - d0 * (4 + 4 * r()),
        w = q => lw(q) + lw2(q);
      Z.cut([l.pt(s, w(s) - 1.2), l.pt(s - d0 * 3, w(s) + 2)], 2);
      const s2 = sh + d0 * (3 + 4 * r()) * k;
      Z.cut([l.pt(s2, w(s2) - 1.5), l.pt(s2 + d0 * 3, w(s2) + 2.2)], 2);
    }
    Z.smooth();
    for (let s = 5; s < l.len; s += 6 + 7 * b()) {
      fall(l, s, lw(s) - 0.6, 1);
      if (b() < 0.6) fall(l, s + 3, lw(s) + lw2(s) - 0.6, 1);
    }
    fall(l, ss + d0 * 10 * k, 2.6, 1);
    rail({h: B0}, gapsOf(l, tierN()));
    Z.wood(wd, (u, v) => {
      const q = l.q(u, v);
      return q[1] < lw(q[0]) + lw2(q[0]) + 1 ? 0 : sm(0.45, 0.6, vn(u * 0.09, v * 0.09, sd + 14));
    });
    const m = l.pt(ss, hi(ss));
    Z.done('levels', [m[0], m[1], 3.2 * k + 1.4], {shrine: H1}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - ss) < 9 && q[1] < lw(q[0]) + lw2(q[0]) + 1;
    });
  } else if (kind === 'washed') {
    const l = Z.across(r, u0, v0, V * 0.3),
      F = l.field(),
      s0 = l.q(u0, v0)[0],
      lw = s => 6 * k + 1.6 + 2 * (vn(s * 0.08, 5, sd + 10) - 0.3),
      w2 = (8 + 3 * r()) * k,
      top = Math.floor(19 / fs),
      st = Z.line(
        [
          l.pt(s0, -6),
          l.pt(s0, 2),
          l.pt(s0 + (r() - 0.5) * 4, lw(s0) + 2),
          l.pt(s0 + (r() - 0.5) * 12, lw(s0) + w2 + 1),
          l.pt(s0 + (r() - 0.5) * 22, V * 0.75 - v0 * 0.5),
          l.pt(s0 + (r() - 0.5) * 30, V * 2)
        ],
        6
      ),
      G = st.field(),
      gw = s => 2.1 + 0.6 * vn(s * 0.3, 3, sd + 16),
      sl = st.q(...l.pt(s0, lw(s0)))[0],
      s2 = st.q(...l.pt(s0, lw(s0) + w2))[0];
    lay(F, lw, (s, d, x, y) => Math.min(top, d - lw(s) - w2 - 2.4 * n2(s, 2, 0.06, 11) < 0 ? 1 : 2));
    // the stream comes down off the high ground in two falls and drops over the edge through the notch it has cut
    const hOf = s => (s < sl + 0.5 ? B0 - fs + 1 : s < s2 ? B0 + fs - 2 : B0 + Math.min(2, top) * fs - 2);
    Z.each((i, u, v, x, y) => {
      if (t[i] === CHASM && F.d[i] < -1) return;
      const d = Math.abs(G.d[i]),
        s = G.s[i];
      if (s < 5.2 && F.d[i] < 0) return;
      const w = s < sl ? gw(s) : 1 + 0.7 * vn(s * 0.14, 3, sd + 17),
        wl = Math.min(hOf(s), wmax());
      if (s < sl) {
        if (d < w) {
          if (F.d[i] < 1.4) {
            t[i] = CHASM;
            e[i] = -6;
            return;
          }
          e[i] = Math.max(-5, B0 - fs);
          if (d < 0.8) {
            t[i] = WATER;
            S.r[i] = 0;
          } else {
            t[i] = STONE;
            S.r[i] = R_ROCKS;
          }
          rock(i);
        }
      } else if (d < w) {
        t[i] = WATER;
        e[i] = wl;
        S.r[i] = 0;
        S.g[i] |= G_RAVINE;
      } else if (d < w + 1.4) {
        e[i] = Math.min(e[i], wl + 1);
        t[i] = vn(x * 0.4, y * 0.4, sd + 18) > 0.5 ? STONE : GRASS;
        S.r[i] = hash(i, 3, sd + 19) < 0.3 ? R_ROCKS : 0;
      } else if (d < w + 4) e[i] = Math.min(e[i], wl + 1 + Math.round((d - w - 1.4) * 2));
    });
    // the road stops at the break on either hand: a few planks still reach out over it
    const rd = s => 2.8 + 1.1 * vn(s * 0.12, 8, sd + 13),
      a = [],
      c = [];
    for (let s = 0; s < s0 - gw(3) - 0.6; s += 4) a.push(l.pt(s, rd(s)));
    a.push(l.pt(s0 - gw(3) - 0.8, rd(s0)));
    for (let s = l.len; s > s0 + gw(3) + 0.6; s -= 4) c.push(l.pt(s, rd(s)));
    c.push(l.pt(s0 + gw(3) + 0.8, rd(s0)));
    Z.road(a, 2, 'd', {g: 0.6, no: 1});
    Z.road(c, 2, 'd', {g: 0.6, no: 1});
    {
      const p = l.pt(s0, rd(s0)),
        q = l.tan(s0),
        ax = Math.abs(q[2]) >= Math.abs(q[3]) ? 'u' : 'v';
      Z.bridge(p[0], p[1], ax, 2, 1, {h: B0, miss: (j, n) => (j > 0 && j < n - 1) || (n < 3 && j === 0)});
    }
    // round above: up on one side, over the stream on a trunk bridge, down on the other
    const g = r() < 0.5 ? 1 : -1,
      h1 = s => l.pt(s, lw(s) + w2 * 0.45),
      cr = st.pt((sl + s2) / 2, 0),
      sa = s0 - g * (15 + 4 * r()) * k,
      sb = s0 + g * (14 + 5 * r()) * k;
    Z.road(
      [
        l.pt(sa - g * 3, rd(sa) + 1.5),
        l.pt(sa, lw(sa) + 0.4),
        h1(sa + g * 5 * k),
        [(h1(s0 - g * 4)[0] + cr[0]) / 2, (h1(s0 - g * 4)[1] + cr[1]) / 2],
        cr,
        [(h1(s0 + g * 4)[0] + cr[0]) / 2, (h1(s0 + g * 4)[1] + cr[1]) / 2],
        h1(sb - g * 5 * k),
        l.pt(sb, lw(sb) + 0.4),
        l.pt(sb + g * 3, rd(sb) + 1.5)
      ],
      1,
      't',
      {g: 1.4, cut: 1}
    );
    // round below: broken rock in the bottom of the notch, down one side and up the other
    {
      const f = st.pt(sl - 1.8, 0),
        q = l.tan(s0);
      for (const o of [-1, 1])
        Z.cut(
          [
            [f[0] + q[2] * o * 0.8, f[1] + q[3] * o * 0.8],
            [f[0] + q[2] * o * (gw(3) + 3.5), f[1] + q[3] * o * (gw(3) + 3.5)]
          ],
          1,
          {rough: 0.8}
        );
    }
    for (const o of [-1, 1]) {
      const s = s0 + o * (22 + 6 * r()) * k,
        w = lw(s) + w2;
      Z.cut([l.pt(s, w - 1.5), l.pt(s + o * 2, w + 2.5)], 2);
    }
    Z.smooth();
    const ss = s0 - g * (8 + 2 * r()) * k - g * 2,
      H1 = shrine(l, ss, lw(ss) - 0.6, B0);
    fall(l, s0 + g * (gw(3) + 2.6), 2.5, 1);
    for (let s = 5; s < l.len; s += 6 + 7 * b()) fall(l, s, lw(s) - 0.6, 1);
    rail({h: B0}, gapsOf(l, tierN(), 0, s0));
    Z.gear(b, ...l.pt(s0 - g * (gw(3) + 4.5), rd(s0) - 0.2), [
      ['C', 0, 0, 1],
      ['X', 1.6, 1.1],
      ['B', -1.2, 1.3]
    ]);
    Z.L.cart = 1;
    Z.wood(wd, (u, v) => {
      const q = l.q(u, v),
        d = Math.abs(st.q(u, v)[1]);
      return q[1] < lw(q[0]) + 1
        ? 0
        : Math.max(d < 5 && d > 1.8 ? 0.5 : 0, sm(0.45, 0.6, vn(u * 0.09, v * 0.09, sd + 14)));
    });
    const m = l.pt(s0 - g * (gw(3) + 3), rd(s0));
    Z.done('washed', [m[0], m[1], 3.2 * k + 1.4], {shrine: H1}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < 11 && q[1] < lw(q[0]) + 2;
    });
  } else {
    // the drop lies along one side and round the end of a bluff
    const cr = [u0 + U * 0.18, -V * (0.3 + 0.14 * r())],
      R0 = (7 + 3 * r()) * k,
      l = Z.line(
        [
          [-U - 7, cr[1] + (r() - 0.6) * V * 0.3],
          [cr[0] - 20 * k, cr[1] - 2 * k + (r() - 0.5) * 5],
          [cr[0] - R0 * 0.3, cr[1] - 1.5 * k],
          [cr[0] + R0 * 0.8, cr[1] + R0 * 0.65],
          [cr[0] + R0 * 1.05 + (r() - 0.5) * 4, cr[1] + R0 + 12 * k],
          [cr[0] + R0 + (r() - 0.3) * 12 * k, V + 8]
        ],
        7
      ),
      F = l.field(),
      s0 = l.q(cr[0] + R0 * 0.55, cr[1] + R0 * 0.4)[0],
      lw = s => 5.4 * k + 1.5 + 1.6 * (vn(s * 0.1, 5, sd + 10) - 0.3) + 2.4 * Math.exp(-(((s - s0) / 7) ** 2)),
      w2 = (4.5 + 2 * r()) * k,
      top = Math.floor(20 / fs);
    lay(F, lw, (s, d, x, y) => {
      const m = d - lw(s) - w2 - 2 * n2(s, 2, 0.07, 11);
      return Math.min(top, m < 0 ? 1 : 2);
    });
    // inland the high ground slopes away behind the bluff, so it can be walked up from there

    Z.each((i, u, v) => {
      if (e[i] <= B0 + 1 || t[i] === CHASM) return;
      const d = F.d[i] - lw(F.s[i]) - w2 - 13 * k;
      if (d > 0) e[i] = Math.max(B0, Math.round(e[i] - Math.min(d * 0.7, e[i] - B0)));
    });
    Z.road(
      Array.from({length: Math.ceil(l.len / 4) + 1}, (_, j) => l.pt(j * 4, 2.6 + 1.1 * vn(j * 0.5, 8, sd + 13))),
      2,
      'd',
      {g: 0.6}
    );
    // over the top: up from the road on one side of the headland, down on the other
    const a = s0 - (15 + 3 * r()) * k,
      c = s0 + (15 + 3 * r()) * k;
    Z.road(
      [
        l.pt(a - 3, 3.5),
        l.pt(a, lw(a) + 1),
        l.pt(a + 4, lw(a) + w2 + 2.5),
        l.pt(s0 - 2, lw(s0) + w2 + 5 * k),
        l.pt(s0 + 3, lw(s0) + w2 + 5 * k),
        l.pt(c - 4, lw(c) + w2 + 2.5),
        l.pt(c, lw(c) + 1),
        l.pt(c + 3, 3.5)
      ],
      1,
      't',
      {g: 1.5, cut: 1}
    );
    const ss = s0 + (r() < 0.5 ? -1 : 1) * (5.5 + 1.5 * r()),
      H1 = shrine(l, ss, lw(ss) - 0.6, B0);
    {
      const s = s0 - (ss - s0) * 0.9,
        q = l.tan(s),
        p = l.pt(s, lw(s) - 2.5),
        ax = Math.abs(q[2]) >= Math.abs(q[3]);
      Z.steps(p[0], p[1], ax ? 0 : -Math.sign(q[3]), ax ? Math.sign(q[2]) : 0, 2, 2);
    }
    Z.smooth();
    fall(l, s0 + (s0 > ss ? 4 : -4), 2.4, 1);
    for (let s = 5; s < l.len; s += 6 + 7 * b()) fall(l, s, lw(s) - 0.6, 1);
    rail({h: B0}, gapsOf(l, tierN(), 0, ss));
    {
      const p = l.pt(s0, 1.6);
      Z.gear(b, p[0], p[1], [
        [
          'V',
          0,
          0,
          0.9,
          Math.atan2(
            ...(q => {
              const [x, y] = Z.dir(q[2], q[3]);
              return [y, x];
            })(l.tan(s0))
          ) + 1.57
        ]
      ]);
    }
    Z.wood(wd, (u, v) => {
      const q = l.q(u, v),
        d = q[1] - lw(q[0]) - w2;
      return d < 2
        ? 0
        : Math.max(
            sm(10 * k, 16 * k, d) * 0.8 * sm(0.35, 0.5, vn(u * 0.08, v * 0.08, sd + 15)),
            sm(0.5, 0.62, vn(u * 0.1, v * 0.1, sd + 14))
          );
    });
    const m = l.pt(s0, 3.2);
    Z.done('head', [m[0], m[1], 3.4 * k + 1.4], {shrine: H1}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < 11 && q[1] < lw(q[0]) + w2 + 7;
    });
  }
};
// Chasm
//   bridge   one timber bridge, held at one end; a fallen stone bridge further along, and a place narrow enough to jump
//   dogleg   the rift bends, so the crossing on one arm is covered from the other
//   fork     the rift splits: three pieces of land and a crossing between each two
//   pillars  a wide rift with two stacks of rock standing in it, one reached by a rope bridge and one by planks
LAYOUTS.chasm = ['bridge', 'dogleg', 'fork', 'pillars'];
SCF.chasm = (RG, sd, am) => {
  const Z = gKit(RG, sd, 'chasm'),
    kind = layOf('chasm'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    fs = cl(hgt(4), 3, 8),
    n2 = Z.n,
    b = Z.R_('gear'),
    u0 = (r() - 0.5) * U * 0.36,
    v0 = (r() - 0.5) * V * 0.26,
    rims = [];
  // a rift along a line, hw(s) to each side of it; its lips cracked and stony; and, where high(s,side) says so, one lip a step up
  const rift = (l, hw, high) => {
    const F = l.field();
    rims.push([l, hw]);
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.8 * n2(x, y, 0.22, 3),
        q = Math.abs(d) - hw(s);
      if (q < 0) {
        t[i] = CHASM;
        e[i] = -6;
        S.r[i] = 0;
        return;
      }
      if (t[i] === CHASM) return;
      e[i] = Math.round(1 + (e[i] - 1) * sm(1, 7, q));
      if (t[i] >= WATER) t[i] = GRASS;
      if (high) {
        const h = high(s, d < 0 ? -1 : 1, q, x, y);
        if (h > 0) e[i] = cl(e[i] + Math.round(h * fs), -8, 24);
      }
      if (q < 1.7 + n2(x, y, 0.3, 4)) {
        if (hash(i, 3, sd + 5) < 0.6) t[i] = STONE;
        if (hash(i, 4, sd + 5) < 0.22) S.r[i] = R_RUBBLE;
      }
    });
    return F;
  };
  // the squares each crossing starts from, for its road out
  const road = (p, q, h) => {
    const g = [p];
    for (const w of q[2] || []) g.push(w);
    g.push([q[0], q[1]]);
    Z.road(g, 2, 'd', {h0: h});
  };
  const camp = (p, du, dv) => {
    const at = (a, c) => [p[0] + du * a - dv * c, p[1] + dv * a + du * c];
    let q = at(2.2, (b() < 0.5 ? -1 : 1) * 1.9);
    Z.put(b, ...q, {t: 'V', s: 0.95, a: Z.ang(-dv, du)});
    q = at(4, (b() < 0.5 ? -1 : 1) * 2.6);
    Z.gear(b, q[0], q[1], [
      ['X', 0, 0],
      ['B', 0.9, 0.3],
      ['X', 0.4, 1.1, 0.7]
    ]);
    for (let j = 0; j < 6; j++) {
      q = at(6.5 + 2 * b(), (b() < 0.5 ? -1 : 1) * (3 + 2 * b()));
      if (Z.free(q[0], q[1], 1.5)) {
        Z.put(b, ...q, {t: 'T', s: 0.95, a: Z.ang(du, dv)});
        Z.gear(b, ...at(6.2, 0), [['F', 0, (q[1] > 0 ? -1 : 1) * 2.6, 0.8]]);
        break;
      }
    }
  };
  // stubs of a fallen bridge: built out from both banks, with the middle gone
  const stub = (l, s, cut) => {
    const q = l.tan(s),
      ax = Math.abs(q[2]) >= Math.abs(q[3]) ? 'v' : 'u';
    return Z.bridge(q[0], q[1], ax, 2, 2, {
      gap: 0.35,
      miss: (j, n) =>
        (j >= Math.max(1, Math.round(n * cut)) && j < Math.min(n - 1, n - Math.round(n * cut * 0.6))) ||
        (n < 3 && j > 0)
    });
  };
  // a rise beside the rift to shoot from, with two ways up
  const open_ = (u, v, R) => {
      let n = 0;
      for (let a = -R; a <= R; a++)
        for (let b = -R; b <= R; b++) {
          if (a * a + b * b > R * R) continue;
          const i = Z.iu(u + a, v + b);
          if (i < 0 || S.c[i] & C_PATH || S.f[i] || t[i] >= WATER) n++;
        }
      return n;
    },
    knoll = (l, s0, sg, hw) => {
      let s = null;
      for (const o of [0, 3, -3, 6, -6, 9, -9, 12, -12, 16, -16]) {
        const z = s0 + o * k;
        if (z < 3 || z > l.len - 3) continue;
        if (open_(...l.pt(z, sg * (hw(z) + 6.5 * k + 1.5)), Math.round(5.4 * k)) < 4) {
          s = z;
          break;
        }
      }
      if (s === null) return;
      const p = l.pt(s, sg * (hw(s) + 6.5 * k + 1.5)),
        q = l.tan(s),
        a = Math.atan2(q[3], q[2]);
      Z.blob(
        p[0],
        p[1],
        (5 + 2.2 * r()) * k + 0.6,
        (3 + 1.2 * r()) * k + 0.6,
        a + (r() - 0.5) * 0.6,
        20,
        i => {
          if (t[i] < WATER && !(S.c[i] & C_PATH) && !S.f[i]) e[i] = cl(e[i] + fs, -8, 24);
        },
        0.4
      );
      Z.cut([l.pt(s - 8 * k - 2, sg * (hw(s) + 7 * k + 2)), l.pt(s - 1, sg * (hw(s) + 6.5 * k + 1.5))], 2);
      Z.cut([l.pt(s + 3, sg * (hw(s) + 13 * k + 3)), l.pt(s + 1, sg * (hw(s) + 7 * k + 1))], 2);
      Z.rocks(b, ...l.pt(s + 1.5, sg * (hw(s) + 5 * k + 1)), 4, 2, 1.25);
    };
  if (kind === 'bridge') {
    const l = Z.across(r, u0, v0, V * 0.44),
      s0 = l.q(u0, v0)[0],
      g = r() < 0.5 ? 1 : -1,
      sn = s0 + g * (15 + 5 * r()) * k,
      sf = s0 - g * (14 + 5 * r()) * k,
      hw = s => 2.6 + 1.5 * vn(s * 0.09, 3, sd + 6) - 1.9 * Math.exp(-(((s - sn) / 3) ** 2)),
      sg = r() < 0.5 ? 1 : -1;
    rift(l, hw, (s, d, q) => (d === sg ? Math.min(1, Math.max(0, q - 3) / 6) * 0.0 : 0));
    const q = l.tan(s0),
      ax = Math.abs(q[2]) >= Math.abs(q[3]) ? 'v' : 'u',
      B = Z.bridge(u0, v0, ax, 2, 1);
    if (B) {
      const f = ax === 'v' ? [0, 1] : [1, 0],
        e1 = (p, s) => [
          p[0] + f[0] * s * V * 2.2 + (r() - 0.5) * U * 0.4 * f[1],
          p[1] + f[1] * s * V * 1.5 + (r() - 0.5) * V * 0.5 * f[0],
          [
            [p[0] + f[0] * s * 5, p[1] + f[1] * s * 5],
            [p[0] + f[0] * s * 12 + (r() - 0.5) * 8 * f[1], p[1] + f[1] * s * 12 + (r() - 0.5) * 8 * f[0]]
          ]
        ];
      road(B.a, e1(B.a, -1), B.h);
      road(B.b, e1(B.b, 1), B.h);
      const o = sg > 0 === l.q(...B.b)[1] > 0 ? [B.b, 1] : [B.a, -1];
      camp(o[0], f[0] * o[1], f[1] * o[1]);
    }
    const st = stub(l, sf, 0.3);
    knoll(l, s0 + g * (7 + 2 * r()) * k, sg, hw);
    knoll(l, sf - g * 3, -sg, hw);
    Z.smooth();
    Z.done(
      'bridge',
      [u0, v0, 3.8 * k + 1.4],
      {stub: st},
      (u, v) => Math.abs(l.q(u, v)[0] - s0) < 7 && Math.abs(l.q(u, v)[1]) < 9
    );
  } else if (kind === 'dogleg') {
    const cr = [u0, v0 - 3 * k];
    r(); // not used, but it keeps the random numbers after it as they were
    const l = Z.line(
        [
          [-U - 7, cr[1] + V * (0.35 + 0.4 * r())],
          [cr[0] - 13 * k, cr[1] + V * 0.24],
          [cr[0] - 1.5, cr[1] - 0.5],
          [cr[0] + 3 * k, cr[1] + 1],
          [cr[0] + (9 + 4 * r()) * k, cr[1] + 13 * k],
          [cr[0] + (12 + 8 * r()) * k, V + 7]
        ],
        7
      ),
      s0 = l.q(cr[0], cr[1])[0],
      hw = s => 2.5 + 1.4 * vn(s * 0.09, 3, sd + 6) + 0.9 * Math.exp(-(((s - s0) / 5) ** 2));
    rift(l, hw, null);
    const s1 = s0 - (11 + 2.5 * r()) * k,
      s2 = s0 + (11 + 2.5 * r()) * k,
      q1 = l.tan(s1),
      q2 = l.tan(s2),
      B1 = Z.bridge(q1[0], q1[1], 'v', 2, 1),
      B2 = Z.bridge(q2[0], q2[1], Math.abs(q2[2]) >= Math.abs(q2[3]) ? 'v' : 'u', 2, 2, {
        gap: 0.3,
        miss: (j, n) => n > 4 && j === n >> 1
      }),
      // the land in the crook of the bend stands a step higher at its point
      p = l.pt(s0 + 0.5, hw(s0) + 7 * k + 1);
    Z.blob(
      p[0],
      p[1],
      (6.5 + 2 * r()) * k,
      (5 + 1.5 * r()) * k,
      0.7,
      21,
      i => {
        if (t[i] < WATER && !(S.c[i] & C_PATH) && !S.f[i]) e[i] = cl(e[i] + fs, -8, 24);
      },
      0.45
    );
    if (B1) {
      road(B1.a, [B1.a[0] - U * 0.2 + r() * 8, -V - 3, [[B1.a[0], B1.a[1] - 5]]], B1.h);
      road(B1.b, [B1.b[0] + (r() - 0.3) * 10, V + 3, [[B1.b[0], B1.b[1] + 5]]], B1.h);
      camp(B1.b, 0, 1);
    }
    if (B2) {
      const f = Math.abs(q2[2]) >= Math.abs(q2[3]) ? [0, 1] : [1, 0],
        t1 = B1 ? [B1.b[0] + 3, B1.b[1] + 9] : [0, V];
      Z.road(
        [B2.a, [B2.a[0] - f[0] * 4, B2.a[1] - f[1] * 4], [(B2.a[0] + t1[0]) / 2, (B2.a[1] + t1[1]) / 2 + 3], t1],
        2,
        'd',
        {h0: B2.h}
      );
      road(B2.b, [U + 3, B2.b[1] - V * 0.2 + (r() - 0.5) * 10, [[B2.b[0] + f[0] * 5, B2.b[1] + f[1] * 5]]], B2.h);
    }
    Z.cut(
      [
        [p[0] - 7.5 * k - 1, p[1] + 6 * k + 2],
        [p[0] - 1, p[1] + 1]
      ],
      2
    );
    Z.cut(
      [
        [p[0] + 2, p[1] + 9 * k + 2],
        [p[0] + 1, p[1] + 2]
      ],
      2
    );
    Z.rocks(b, p[0] + 1, p[1] - 2 * k, 5, 2.4, 1.3);
    // a trunk across the narrows out on one arm
    let nr = null;
    for (let s = l.len * 0.1; s < l.len * 0.9; s += 1)
      if (Math.min(Math.abs(s - s1), Math.abs(s - s2), Math.abs(s - s0)) > 7 * k && (!nr || hw(s) < nr[1]))
        nr = [s, hw(s)];
    if (nr) {
      const q = l.tan(nr[0]),
        w = nr[1] + 1.7;
      Z.put(b, q[0] + q[3] * w, q[1] - q[2] * w, {t: 'l', du: -q[3] * w * 2, dv: q[2] * w * 2, s: 0.8});
    }
    knoll(l, s1 - 7 * k, -1, hw);
    Z.smooth();
    Z.done('dogleg', [p[0] - 1, p[1] + 1, 4 * k + 1.6], {}, (u, v) => Math.hypot(u - p[0], v - p[1]) < 8);
  } else if (kind === 'fork') {
    const l = Z.across(r, u0, v0 - 2 * k, V * 0.3, {form: r() < 0.5 ? 'bow' : 'slant'}),
      s0 = l.q(u0, v0 - 2 * k)[0],
      m = l.pt(s0, 0),
      lean = (r() - 0.5) * 14 * k,
      l2 = Z.line([m, [m[0] + lean * 0.4, m[1] + 9 * k], [m[0] + lean, m[1] + 20 * k], [m[0] + lean * 1.6, V + 8]], 7),
      hw = s => 2.4 + 1.3 * vn(s * 0.09, 3, sd + 6) + 1.1 * Math.exp(-(((s - s0) / 4) ** 2)),
      hw2 = s => 2.2 + 1.2 * vn(s * 0.1, 4, sd + 6);
    rift(l, hw);
    rift(l2, hw2);
    const s1 = s0 - (10 + 3 * r()) * k,
      s2 = s0 + (10 + 3 * r()) * k,
      s3 = (12 + 3 * r()) * k,
      q1 = l.tan(s1),
      q2 = l.tan(s2),
      q3 = l2.tan(s3),
      B1 = Z.bridge(q1[0], q1[1], 'v', 2, 1),
      B2 = Z.bridge(q2[0], q2[1], 'v', 2, 2, {gap: 0.25}),
      B3 = Z.bridge(q3[0], q3[1], 'u', 2, 1, {bare: 1});
    // the wedge of land under the fork that commands the most is a step higher
    const hi = r() < 0.5 ? -1 : 1,
      B = hi < 0 ? B1 : B2,
      kn = [m[0] + hi * (8 * k + 2) + lean * 0.2, m[1] + (9.5 * k + 1)],
      kn0 = kn.slice();
    if (B1 && B2) {
      Z.road([[B1.a[0] - U * 0.6, -V - 3], [B1.a[0] - 3, B1.a[1] - 7 * k - 2], [B1.a[0], B1.a[1] - 3], B1.a], 2, 'd', {
        h1: B1.h
      });
      Z.road(
        [
          B2.a,
          [B2.a[0], B2.a[1] - 3],
          [(B1.a[0] + B2.a[0]) / 2, Math.min(B1.a[1], B2.a[1]) - 6 * k - 2],
          [B1.a[0] - 1, B1.a[1] - 6 * k - 2]
        ],
        2,
        'd',
        {h0: B2.h}
      );
      road(
        B1.b,
        [
          -U - 3,
          B1.b[1] + V * 0.45,
          [
            [B1.b[0], B1.b[1] + 4],
            [B1.b[0] - 7 * k, B1.b[1] + 9 * k]
          ]
        ],
        B1.h
      );
      road(
        B2.b,
        [
          U + 3,
          B2.b[1] + V * 0.45,
          [
            [B2.b[0], B2.b[1] + 4],
            [B2.b[0] + 7 * k, B2.b[1] + 9 * k]
          ]
        ],
        B2.h
      );
    }
    if (B3 && B1 && B2) {
      Z.road(
        [
          B3.a,
          [B3.a[0] - 4, B3.a[1]],
          [(B3.a[0] + B1.b[0]) / 2 - 2, (B3.a[1] + B1.b[1]) / 2 + 3],
          [B1.b[0] - 3, B1.b[1] + 6 * k + 1]
        ],
        2,
        't',
        {h0: B3.h}
      );
      Z.road(
        [
          B3.b,
          [B3.b[0] + 4, B3.b[1]],
          [(B3.b[0] + B2.b[0]) / 2 + 2, (B3.b[1] + B2.b[1]) / 2 + 3],
          [B2.b[0] + 3, B2.b[1] + 6 * k + 1]
        ],
        2,
        't',
        {h0: B3.h}
      );
    }
    {
      let b = 99;
      for (let a = -4; a <= 8; a += 2)
        for (let c = -4; c <= 10; c += 2) {
          const q =
            open_(kn0[0] + hi * a * k - hi, kn0[1] + c * k - 3 * k, Math.round(4.6 * k)) + Math.hypot(a, c) * 0.25;
          if (q < b) {
            b = q;
            kn[0] = kn0[0] + hi * a * k;
            kn[1] = kn0[1] + c * k;
          }
        }
    }
    Z.blob(
      kn[0] - hi * 1,
      kn[1] - 3 * k,
      (4.4 + 1.4 * r()) * k + 0.4,
      (3.4 + r()) * k + 0.4,
      0.3,
      21,
      i => {
        if (t[i] < WATER && !(S.c[i] & C_PATH) && !S.f[i]) e[i] = cl(e[i] + fs, -8, 24);
      },
      0.45
    );
    Z.cut(
      [
        [kn[0] + hi * 7 * k, kn[1] + 3 * k],
        [kn[0] - hi * 0.5, kn[1] - 2 * k]
      ],
      2
    );
    Z.cut(
      [
        [kn[0] - hi * 2, kn[1] + 5 * k + 1],
        [kn[0] - hi * 1.5, kn[1] - 2 * k]
      ],
      2
    );
    Z.rocks(b, kn[0] - hi * 2, kn[1] - 3.4 * k, 4, 1.8, 1.25);
    if (B) camp(B.b, 0, 1);
    knoll(l, s0, -1, hw);
    Z.smooth();
    Z.done(
      'fork',
      [B ? B.b[0] : u0, (B ? B.b[1] : v0) + 2.5, 3.8 * k + 1.6],
      {},
      (u, v) => Math.hypot(u - m[0], v - m[1]) < 13 * k
    );
  } else {
    const l = Z.across(r, u0, v0, V * 0.26, {form: ['ess', 'bow', 'slant'][Math.floor(r() * 3)]}),
      s0 = l.q(u0, v0)[0],
      g = r() < 0.5 ? 1 : -1,
      W_ = (5.6 + 1.4 * r()) * k + 1,
      sn = s0 + g * (21 + 4 * r()) * k,
      hw = s =>
        W_ * (1 - 0.62 * sm(12 * k, 24 * k, Math.abs(s - s0))) +
        1.3 * (vn(s * 0.1, 3, sd + 6) - 0.5) -
        1.6 * Math.exp(-(((s - sn) / 3) ** 2));
    rift(l, hw);
    // the stacks: flat tops level with the rims (one a step higher), broken rock about their feet
    const st = [
        [s0 - g * (6.5 + 1.5 * r()) * k, (r() - 0.5) * 1.6, 1, 0],
        [s0 + g * (6.5 + 1.5 * r()) * k, (r() - 0.5) * 2, 2, 1]
      ],
      Bs = [];
    for (const [s, d, w] of st) {
      const p = l.pt(s, d);
      Z.blob(
        p[0],
        p[1],
        (3.1 + r()) * Math.max(0.8, k),
        (2.5 + 0.6 * r()) * Math.max(0.8, k),
        r() * 3,
        22 + w,
        (i, q) => {
          if (t[i] !== CHASM) return;
          t[i] = q > 0.6 ? STONE : GRASS;
          e[i] = 1;
          S.r[i] = 0;
          K.push(i);
        },
        0.35
      );
      Z.rocks(b, p[0] + 1, p[1] + 0.8, 2, 1.3, 1.3);
      const q = l.tan(s),
        ax = Math.abs(q[2]) >= Math.abs(q[3]) ? 'v' : 'u',
        f = ax === 'v' ? [0, 1] : [1, 0],
        one = [];
      for (const o of [-1, 1]) {
        const m = (W_ + 1.6) * 0.5 + 0.8,
          c = [p[0] + f[0] * o * m, p[1] + f[1] * o * m];
        let bx = c;
        for (let j = 0; j < 9; j++) {
          const i = Z.iu(...bx);
          if (i >= 0 && t[i] === CHASM && !S.f[i]) break;
          bx = [p[0] + f[0] * o * (m - 2 + j * 0.7), p[1] + f[1] * o * (m - 2 + j * 0.7)];
        }
        const B = Z.bridge(
          bx[0],
          bx[1],
          ax,
          w,
          1,
          w === 2 ? {gap: 0.3, miss: (j, n) => o > 0 && n > 2 && j === n >> 1} : {}
        );
        if (B) one.push([o, B]);
      }
      Bs.push([f, one, w]);
    }
    // rocks standing out of the drop between them, a jump apart
    {
      const a = l.pt(s0, -W_ * 0.45),
        c = l.pt(s0, W_ * 0.4);
      for (const p of [a, l.pt(s0 + (r() - 0.5) * 2, 0), c])
        for (const [x, y] of [
          [0, 0],
          [1, 0]
        ].slice(0, 1 + (r() < 0.5 ? 1 : 0))) {
          const i = Z.iu(p[0] + x, p[1] + y);
          if (i >= 0 && t[i] === CHASM && !S.f[i]) {
            t[i] = STONE;
            e[i] = -1;
            K.push(i);
          }
        }
    }
    for (const [f, one, w] of Bs)
      for (const [o, B] of one) {
        const p = o < 0 ? B.a : B.b;
        if (w === 2)
          road(
            p,
            [
              p[0] + (r() - 0.5) * 24 * f[1] + f[0] * o * U * 2,
              p[1] + (r() - 0.5) * 16 * f[0] + f[1] * o * V * 1.6,
              [[p[0] + f[0] * o * 5, p[1] + f[1] * o * 5]]
            ],
            B.h
          );
        else {
          const T = (Bs[1][1].find(q => q[0] === o) || [0, B])[1],
            z = o < 0 ? T.a : T.b;
          Z.road(
            [
              p,
              [p[0] + f[0] * o * 4, p[1] + f[1] * o * 4],
              [(p[0] + z[0]) / 2, (p[1] + z[1]) / 2 + f[1] * o * 7 * k + 1],
              [z[0] + f[0] * o * 8 * k, z[1] + f[1] * o * 8 * k]
            ],
            1,
            't',
            {h0: B.h}
          );
        }
      }
    let hold = l.pt(st[1][0], st[1][1]);
    {
      const [f, one] = Bs[1],
        o = one[Math.floor(r() * one.length)];
      if (o) {
        const p = o[0] < 0 ? o[1].a : o[1].b;
        hold = [p[0] + f[0] * o[0] * 2.5, p[1] + f[1] * o[0] * 2.5];
      }
      if (o) camp(o[0] < 0 ? o[1].a : o[1].b, f[0] * o[0], f[1] * o[0]);
    }
    knoll(l, s0 - g * 2, g, hw);
    knoll(l, sn - g * 2, -g, hw);
    Z.smooth();
    Z.done('pillars', [...hold, 3.6 * k + 1.4], {}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < 12 * k && Math.abs(q[1]) < W_ + 6;
    });
  }
  for (const [l, hw] of rims)
    for (let j = 0; j < 7 + am * 2; j++) {
      const s = b() * l.len,
        sg = b() < 0.5 ? -1 : 1,
        p = l.pt(s, sg * (hw(s) + 1 + b() * 2.2));
      if (Z.free(p[0], p[1], 0.5)) Z.put(b, ...p, {t: 'r', s: 0.55 + 0.75 * b()});
    }
};
// Cove: the sea along one side, a beach under cliffs, smugglers' cargo in a sea cave
//   bay    one deep bay with a wreck in the shallows; a path up one end, a gully at the other
//   twin   two small coves with a headland between them; a path runs over it and the sea has cut an arch through it
//   bar    a stream comes down to the sea; the wreck lies out on a sandbar off its mouth, reached by wading
//   stair  a high cliff, a jetty, a cave, a stair cut up the rock and a crane at the top to lift the cargo
LAYOUTS.cove = ['bay', 'twin', 'bar', 'stair'];
SCF.cove = (RG, sd, am) => {
  const Z = gKit(RG, sd, 'cove'),
    kind = layOf('cove'),
    r = Z.R_('plan'),
    {U, V, k, e, t, K} = Z,
    fs = hgt(4),
    n2 = Z.n,
    b = Z.R_('gear'),
    cu = (r() - 0.5) * U * 0.5,
    two = fs * 2 + 2 <= 22,
    sand = i => {
      S.b[i] = B_DESERT;
      S.g[i] |= G_BIOME;
      K.push(i);
    };
  // the sea, the beach (bw(s) wide), the cliffs behind it (up(s,d), 0 for the low ground, in steps), all from the line of the shore
  const lay = (F, bw, up) =>
    Z.each((i, u, v, x, y) => {
      const s = F.s[i],
        d = F.d[i] + 0.5 * n2(x, y, 0.3, 3),
        w = bw(s);
      S.r[i] = 0;
      if (d < 0) {
        t[i] = WATER;
        e[i] = d > -2.5 ? -1 : d > -6 ? -2 : -3;
        return;
      }
      if (d < w) {
        t[i] = GRASS;
        e[i] = d < 1.4 ? 0 : 1;
        sand(i);
        return;
      }
      const q = up(s, d - w, x, y),
        n = Z.pn(x, y, 0.24, 4);
      e[i] = cl(Math.round(q * fs) + 1 + Math.round(fbm(x / 14, y / 14, sd + 5) * (q ? 1.6 : 1)), -8, 24);
      t[i] = q && (n > 0.9 || (d < w + 1.2 && n > 0.6)) ? STONE : GRASS;
    });
  // a cave in the foot of the cliff at s, w squares wide and n deep, with cargo in it. dv: which way it runs back
  const cave = (l, s, d, w, n, cargo) => {
      const q = l.tan(s),
        ax = Math.abs(q[2]) >= Math.abs(q[3]),
        f = ax ? [0, Math.sign(q[2]) || 1] : [-(Math.sign(q[3]) || 1), 0],
        p = l.pt(s, d),
        c = [];
      for (let j = -2; j < n; j++) {
        const wj = j < 1 ? w : w - (j > n - 2 ? 1 : 0) + (vn(j * 0.7, s, sd + 6) > 0.6 ? 1 : 0);
        for (let a = 0; a < wj; a++) {
          const o = a - (wj - 1) / 2,
            i = Z.iu(p[0] + f[0] * j + f[1] * o, p[1] + f[1] * j + f[0] * o);
          if (i < 0 || t[i] === WATER || S.f[i]) continue;
          e[i] = 1;
          t[i] = STONE;
          S.r[i] = 0;
          S.b[i] = 0;
          S.g[i] &= ~G_BIOME;
          K.push(i);
          if (j > 0) c.push([p[0] + f[0] * j + f[1] * o, p[1] + f[1] * j + f[0] * o]);
        }
      }
      for (let j = 0; j < cargo && c.length; j++) {
        const g = c[Math.floor(b() * c.length)],
          x = g[0] + (b() - 0.5) * 0.5,
          y = g[1] + (b() - 0.5) * 0.5;
        if (sFree(...Z.P(x, y), 0.4)) Z.put(b, x, y, {t: b() < 0.6 ? 'X' : 'B', s: 0.75 + 0.2 * b(), a: b() * 6.283});
      }
      return p;
    },
    wreck = (p, a) => {
      Z.put(b, p[0], p[1], {t: 'W', s: 0.95 + 0.15 * b(), a});
      for (let j = 0; j < 4; j++) {
        const x = p[0] + (b() - 0.5) * 7,
          y = p[1] + (b() - 0.5) * 6,
          i = Z.iu(x, y);
        if (i >= 0 && t[i] < WATER && !S.f[i] && sFree(...Z.P(x, y), 0.5)) {
          if (b() < 0.5) Z.put(b, x, y, {t: 'X', s: 0.75, a: b() * 6});
          else Z.put(b, x, y, {t: 'l', du: (b() - 0.5) * 3, dv: (b() - 0.5) * 3, s: 0.6});
        }
      }
    },
    camp = (l, s, d, bk) => {
      const f = l.pt(s, d);
      Z.put(b, ...f, {t: 'F', s: 0.9});
      for (const g of b() < 0.5 ? [-1, 1] : [1, -1]) {
        const p = l.pt(s + g * 3.4, bk);
        if (Z.free(p[0], p[1], 1.4)) {
          const a = Z.P(...p),
            c = Z.P(...f);
          Z.put(b, ...p, {t: 'T', s: 0.95, a: Math.atan2(-(c[0] - a[0]), c[1] - a[1])});
          if (b() < 0.5) break;
        }
      }
      Z.gear(b, ...f, [
        ['B', 1.9, 0.4],
        ['X', -1.6, -0.9, 0.75],
        ['B', -1.9, 0.6, 0.75]
      ]);
    },
    boat = (p, a) => {
      const i = Z.iu(...p);
      if (i >= 0 && sFree(...Z.P(...p), 0.9) && !S.f[i]) Z.put(b, ...p, {t: 'A', s: 0.95, a});
    },
    surf = (l, s, n, sp) => {
      for (let j = 0; j < n; j++) {
        const p = l.pt(s + (b() + b() - 1) * sp, -0.6 - 4.5 * b() * b()),
          i = Z.iu(...p);
        if (i >= 0 && t[i] === WATER && !S.f[i] && sFree(...Z.P(...p), 0.5))
          Z.put(b, ...p, {t: 'r', s: 0.7 + 0.75 * b()});
      }
    },
    pools = (l, s, n, sp) => {
      for (let j = 0; j < n; j++) {
        const p = l.pt(s + (b() - 0.5) * sp, 1.4 + 1.8 * b()),
          i = Z.iu(...p);
        if (i >= 0 && t[i] === GRASS && S.b[i] === B_DESERT) {
          t[i] = WATER;
          e[i] = -1;
          for (const g of [
            [1.1, 0.3],
            [-0.9, 0.5]
          ])
            if (b() < 0.8) Z.put(b, p[0] + g[0], p[1] + g[1], {t: 'r', s: 0.6 + 0.4 * b()});
        }
      }
    },
    // a path from the beach at s up to the top, slanting along the cliff on side o; then on inland
    path = (l, s, o, bw, w2, m, g) => {
      const p = [l.pt(s - o * 4, bw(s) * 0.55), l.pt(s, bw(s) - 0.6), l.pt(s + o * 3.5, bw(s) + 1.6)];
      if (two) p.push(l.pt(s + o * 7, bw(s) + w2 * 0.6), l.pt(s + o * 9.5, bw(s) + w2 + 2));
      Z.road(p, m ? 2 : 1, m || 't', {g: g || 1.4, cut: 1});
      return p[p.length - 1];
    },
    inland = (p, su) => {
      Z.road(
        [
          p,
          [p[0] + (su || 0) * 4, p[1] + 6 * k],
          [p[0] + (r() - 0.5) * U * 0.5, V * 0.72],
          [p[0] + (r() - 0.5) * U * 0.6, V + 3]
        ],
        2,
        't',
        {g: 1.2, cut: 1}
      );
    },
    seaA = l => s => {
      const q = l.tan(s);
      return Z.ang(-q[3], q[2]);
    };
  const sh = V * 0.15,
    mk = P0 =>
      Z.line(
        P0.map(([u, v]) => [u, v - sh]),
        7
      );
  if (kind === 'bay') {
    const cw = (12 + 5 * r()) * k,
      h1 = -V * (0.35 + 0.25 * r()),
      h2 = -V * (0.3 + 0.3 * r()),
      dp = 2 + 5 * r() * k,
      sk = (r() - 0.5) * cw * 0.7,
      l = mk([
        [-U - 7, h1 + 4 * r()],
        [cu - cw * 2.1, h1 + 2],
        [cu - cw * 1.35, h1 * 0.8],
        [cu - cw * 0.75 + sk * 0.4, dp * 0.2],
        [cu + sk * 0.6, dp],
        [cu + cw * 0.8, dp * 0.1 - 1],
        [cu + cw * 1.4, h2 * 0.85],
        [cu + cw * 2.3, h2 + 1],
        [U + 7, h2 + 4 * r() - 2]
      ]),
      F = l.field(),
      s0 = l.q(cu + sk * 0.6, dp - sh)[0],
      bw = s => 1.2 + 1.6 * vn(s * 0.13, 4, sd + 7) + (5.5 + 1.5 * r1) * k * Math.exp(-(((s - s0) / (cw * 1.25)) ** 2)),
      r1 = r(),
      w2 = (4.5 + 3 * r()) * k,
      g = r() < 0.5 ? 1 : -1;
    lay(F, bw, (s, d, x, y) => (two && d > w2 + 3 * n2(s, 2, 0.08, 8) ? 2 : 1));
    const sc = s0 + g * (3 + 2 * r()) * k;
    cave(l, sc, bw(sc), 3, 4 + Math.round(r()), 4 + am);
    wreck(l.pt(s0 - g * cw * (0.55 + 0.25 * r()), -0.2), seaA(l)(s0 - g * cw * 0.5) + Math.PI / 2 + (b() - 0.5) * 0.9);
    camp(l, s0 - g * 1.5, bw(s0) * 0.5, bw(s0) - 1.7);
    inland(path(l, s0 - g * (cw * 0.95 + 3), -g, bw, w2), -g);
    {
      const s = s0 + g * (cw * 1.15 + 2),
        w = bw(s);
      Z.cut([l.pt(s, w - 1.2), l.pt(s + g * 2, w + 1.8), ...(two ? [l.pt(s + g * 4.5, w + w2 + 2.2)] : [])], 2, {
        rough: 0.6
      });
    }
    surf(l, s0, 6 + am, cw);
    surf(l, s0 - g * cw * 1.6, 6, 5);
    surf(l, s0 + g * cw * 1.7, 6, 5);
    pools(l, s0, 3, cw * 1.3);
    boat(l.pt(s0 + g * cw * 0.45, 1.4), seaA(l)(s0 + g * cw * 0.45) + (b() - 0.5) * 0.7);
    Z.smooth();
    const m = l.pt(s0, bw(s0) * 0.5);
    Z.done('bay', [m[0], m[1], 3.8 * k + 1.5], {two}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < cw && q[1] < bw(q[0]) + 2;
    });
  } else if (kind === 'twin') {
    const w = (12.5 + 3 * r()) * k,
      hd = -V * (0.42 + 0.14 * r()),
      a = [cu - w, (1 + 3 * r()) * k],
      c = [cu + w, (-1 + 4 * r()) * k],
      l = mk([
        [-U - 7, -V * (0.3 + 0.3 * r())],
        [a[0] - w * 0.95, -V * (0.32 + 0.15 * r())],
        [a[0] - w * 0.45, a[1] - 3 * k],
        [a[0] + 1, a[1]],
        [a[0] + w * 0.55, a[1] - 4 * k],
        [cu - 2.8 * k - 1, hd * 0.8],
        [cu, hd],
        [cu + 2.8 * k + 1, hd * 0.8],
        [c[0] - w * 0.55, c[1] - 4 * k],
        [c[0] - 1, c[1]],
        [c[0] + w * 0.5, c[1] - 3 * k],
        [c[0] + w * 0.95, -V * (0.32 + 0.15 * r())],
        [U + 7, -V * (0.3 + 0.3 * r())]
      ]),
      F = l.field(),
      sa = l.q(a[0], a[1] - sh)[0],
      sc = l.q(c[0], c[1] - sh)[0],
      bw = s =>
        0.7 +
        1.1 * vn(s * 0.13, 4, sd + 7) +
        5 * k * (Math.exp(-(((s - sa) / (w * 0.62)) ** 2)) + Math.exp(-(((s - sc) / (w * 0.62)) ** 2))),
      w2 = (5 + 3 * r()) * k,
      g = r() < 0.5 ? 1 : -1;
    lay(F, bw, (s, d, x, y) => (two && v0_(x, y) > 7 * k - sh + 2 * n2(x, y, 0.1, 8) && d > w2 * 0.8 ? 2 : 1));
    function v0_(x, y) {
      return Z.loc(x + 0.5, y + 0.5)[1];
    }
    // the arch: the sea runs right through the headland; the rock still joins over it in the middle, three squares wide
    const va = hd * 0.42 - sh;
    let arch = 0;
    for (let o = -14; o <= 14; o++)
      for (const z of [0, 1]) {
        const i = Z.iu(cu + o + 0.5, va + z);
        if (i < 0 || t[i] === WATER || S.f[i] || F.d[i] > w * 0.95) continue;
        if (Math.abs(o) < 2) {
          t[i] = STONE;
          K.push(i);
          arch = 1;
          continue;
        }
        t[i] = WATER;
        e[i] = -1;
        S.r[i] = 0;
        S.b[i] = 0;
        S.g[i] &= ~G_BIOME;
      }
    // camp and cave in one cove, the wreck in the other; a path up from each and one over the headland between them
    const s1 = g > 0 ? sa : sc,
      s3 = g > 0 ? sc : sa,
      o = g;
    camp(l, s1, bw(s1) * 0.5, bw(s1) - 1.7);
    cave(l, s1 + (b() < 0.5 ? 2 : -2), bw(s1), 3, 4, 4 + am);
    wreck(l.pt(s3 + o * 1.5, -0.4), seaA(l)(s3) + Math.PI / 2 + (b() - 0.5) * 1.1);
    cave(l, s3 - o * 2, bw(s3), 2, 3, 2);
    {
      const x = [
        l.pt(s1 + o * w * 0.62, bw(s1 + o * w * 0.62) * 0.5),
        l.pt(s1 + o * w * 0.74, bw(s1 + o * w * 0.74) + 1.4),
        [cu - o * 2.5 * k, va + 8 * k * 0.6 + 2],
        [cu + o * 2.5 * k, va + 8 * k * 0.6 + 2],
        l.pt(s3 - o * w * 0.74, bw(s3 - o * w * 0.74) + 1.4),
        l.pt(s3 - o * w * 0.62, bw(s3 - o * w * 0.62) * 0.5)
      ];
      Z.road(x, 1, 't', {g: 1.6, cut: 1});
    }
    const e1 = path(l, s1 - o * w * 0.5, -o, bw, w2),
      e2 = path(l, s3 + o * w * 0.5, o, bw, w2);
    inland(e1, -o);
    Z.road([e2, [(e1[0] + e2[0]) / 2, Math.max(e1[1], e2[1]) + 7 * k], [e1[0] - o * 2, e1[1] + 8 * k]], 1, 't', {
      g: 1.4,
      cut: 1
    });
    {
      const p = [cu, va + 3];
      Z.rocks(b, p[0], p[1] - 1.5, 3, 1.6, 1.2);
      Z.put(b, cu + 1.4, va + 5, {t: 't', s: 0.9});
    }
    surf(l, (sa + sc) / 2, 14 + am * 2, 7);
    surf(l, sa - w, 5, 4);
    surf(l, sc + w, 5, 4);
    pools(l, sa, 2, w);
    pools(l, sc, 2, w);
    boat(l.pt(s1 - o * 3, 0.9), seaA(l)(s1) + (b() - 0.5) * 0.7);
    Z.smooth();
    const m = l.pt(s1, bw(s1) * 0.5);
    Z.done('twin', [m[0], m[1], 3.6 * k + 1.4], {arch}, (u, v) => {
      const q = l.q(u, v);
      return Math.min(Math.abs(q[0] - sa), Math.abs(q[0] - sc)) < w * 0.7 && q[1] < bw(q[0]) + 2;
    });
  } else if (kind === 'bar') {
    const d0 = -V * (0.12 + 0.14 * r()),
      l = mk([
        [-U - 7, d0 - V * (0.1 + 0.25 * r())],
        [cu - U * 0.55, d0 - 3 * r() - 1],
        [cu - 9 * k, d0 + 1],
        [cu, d0 + 2.5 * k],
        [cu + 9 * k, d0 + 1 - 2 * r()],
        [cu + U * 0.5, d0 - 4 * r()],
        [U + 7, d0 - V * (0.05 + 0.3 * r())]
      ]),
      F = l.field(),
      s0 = l.q(cu, d0 + 2.5 * k)[0],
      g = r() < 0.5 ? 1 : -1,
      w2 = (5 + 3 * r()) * k,
      bw = s => 2.2 + 1.8 * vn(s * 0.11, 4, sd + 7) + 4.5 * k * Math.exp(-(((s - s0) / (16 * k)) ** 2)),
      j = () => (r() - 0.5) * 9 * k,
      st = Z.line(
        [l.pt(s0, -3), l.pt(s0, 2), [cu + j() * 0.6, d0 + 13 * k], [cu + j(), d0 + 24 * k], [cu + j() * 1.8, V + 7]],
        7
      ),
      G = st.field(),
      vw = s =>
        4.2 + Math.max(0, s - 8) * 0.05 + 1.6 * vn(s * 0.12, 5, sd + 9) + 5 * k * Math.exp(-((s / (9 * k)) ** 2));
    // the cliffs open where the stream has cut its little valley down to the sea
    lay(F, bw, (s, d, x, y) => (two && d > w2 + 3 * n2(s, 2, 0.08, 8) ? 2 : 1));
    Z.each((i, u, v, x, y) => {
      if (t[i] === WATER) return;
      const s = G.s[i],
        q = Math.abs(G.d[i]),
        w = 0.9 + 0.5 * vn(s * 0.13, 2, sd + 10),
        lv = vw(s);
      if (q < w && s > 1) {
        t[i] = WATER;
        e[i] = -1;
        S.r[i] = 0;
        S.b[i] = 0;
        S.g[i] &= ~G_BIOME;
      } else if (q < lv + w) {
        const h = q < w + 1.6 ? 1 : 2;
        if (F.d[i] > bw(F.s[i])) {
          e[i] = Math.min(e[i], h);
          t[i] = GRASS;
        }
      } else if (two && q < lv + w + 3.4 + 2 * n2(x, y, 0.15, 11)) e[i] = Math.min(e[i], fs + 1);
    });
    // the bar: a long hump of sand off the mouth, joined to the beach by a drowned spit on one side
    const bc = l.pt(s0 + g * 2 * k, -(8.5 + 1.5 * r()) * k - 1.5),
      br = [(9.5 + 3 * r()) * k, (2.6 + 0.7 * r()) * k + 0.5],
      an = (r() - 0.5) * 0.35;
    Z.blob(bc[0], bc[1], br[0] * 1.35, br[1] * 1.9, an, 12, i => {
      if (t[i] === WATER) e[i] = -1;
    });
    Z.blob(
      bc[0],
      bc[1],
      br[0],
      br[1],
      an,
      12,
      (i, q) => {
        t[i] = GRASS;
        e[i] = q < 0.5 ? 1 : 0;
        S.r[i] = 0;
        sand(i);
      },
      0.4
    );
    {
      const a = [bc[0] + g * br[0] * 0.75, bc[1] + Math.sin(an) * g * br[0] * 0.75],
        s = l.q(a[0] + g * 5 * k, a[1])[0],
        c = l.pt(s, 1.5),
        q = Z.line([a, [(a[0] + c[0]) / 2 + g * 2, (a[1] + c[1]) / 2], c], 6);
      Z.each((i, u, v, x, y) => {
        if (t[i] !== WATER) return;
        const [z, d] = q.q(u, v);
        if (z > 0.2 && z < q.len - 0.2 && Math.abs(d) < 1.1 + 0.9 * vn(z * 0.3, 3, sd + 13)) {
          t[i] = GRASS;
          e[i] = -1;
          S.r[i] = R_SAND;
          sand(i);
        }
      });
    }
    // stones to cross by on the other side, slick with weed
    {
      const s = l.q(bc[0] - g * br[0] * 0.55, bc[1])[0];
      for (let d = -1.4; d > -(8 * k + 1); d -= 2) {
        const p = l.pt(s + (b() - 0.5) * 1.2, d),
          i = Z.iu(...p);
        if (i >= 0 && t[i] === WATER) {
          t[i] = STONE;
          e[i] = 0;
          K.push(i);
          if (b() < 0.5) {
            const h = Z.iu(p[0] + 1, p[1]);
            if (h >= 0 && t[h] === WATER) {
              t[h] = STONE;
              e[h] = 0;
              K.push(h);
            }
          }
        }
      }
    }
    wreck([bc[0] - g * 1.5, bc[1] + 0.2], Z.ang(1, Math.tan(an)) + (b() - 0.5) * 0.5 + Math.PI / 2);
    camp(l, s0 + g * (7 + 2 * b()) * k + g, bw(s0 + g * 8) * 0.5, bw(s0 + g * 8) - 1.6);
    const sc = s0 - g * (10 + 4 * r()) * k;
    cave(l, sc, bw(sc), 3, 4, 4 + am);
    // a track down the valley, over the stream on planks, and a path up the cliff on each side
    const q = n => st.pt(n, g * (3 + 0.6 * vn(n * 0.1, 3, sd + 14)));
    Z.road([l.pt(s0 + g * 6 * k, 2), q(7), q(14 * k), q(24 * k), [q(30 * k)[0] + g * 2, V + 3]], 2, 't', {
      g: 1.2,
      cut: 1
    });
    {
      const s = (11 + 3 * r()) * k,
        a = st.pt(s, -3.4),
        c = st.pt(s, 3.4);
      Z.road([st.pt(s + 3, -7 * k - 1), a, c], 1, 't', {g: 1.5, cut: 1});
    }
    path(l, s0 + g * (17 + 3 * r()) * k, g, bw, w2);
    {
      const s = s0 - g * (19 + 4 * r()) * k,
        w = bw(s);
      Z.cut([l.pt(s, w - 1.2), l.pt(s - g * 2, w + 1.8), ...(two ? [l.pt(s - g * 4.5, w + w2 + 2.2)] : [])], 2, {
        rough: 0.6
      });
    }
    surf(l, s0 - g * 18 * k, 8 + am, 9);
    surf(l, s0 + g * 24 * k, 6, 8);
    pools(l, s0, 2, 14 * k);
    boat(l.pt(s0 - g * 4 * k, 1.3), seaA(l)(s0) + (b() - 0.5) * 0.7);
    boat([bc[0] + g * 4 * k, bc[1] - br[1] * 0.8], b() * 6.283);
    Z.smooth();
    const m = [bc[0] * 0.35 + l.pt(s0 + g * 6, bw(s0) * 0.4)[0] * 0.65, l.pt(s0 + g * 6, bw(s0) * 0.4)[1]];
    Z.done('bar', [m[0], m[1], 3.8 * k + 1.5], {two}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < 14 * k && q[1] < bw(q[0]) + 2;
    });
  } else {
    const v1 = -V * (0.2 + 0.16 * r()),
      l = Z.across(r, cu, v1, V * 0.24, {form: ['ess', 'bow', 'slant'][Math.floor(r() * 3)]}),
      F = l.field(),
      s0 = l.q(cu, v1)[0],
      g = r() < 0.5 ? 1 : -1,
      pw = (9 + 2 * r()) * k,
      w2 = (3.4 + 1.6 * r()) * k,
      sj = s0 + g * (pw * 0.35),
      bw = s =>
        Math.max(0, (5.8 + r1) * k * (1 - ((s - s0) / pw) ** 2)) +
        (Math.abs(s - s0) > pw ? -0.4 + 1.5 * (vn(s * 0.16, 4, sd + 7) > 0.6) : 0.6),
      r1 = r(),
      H2 = two ? 2 : 1;
    // sheer rock nearly everywhere, a pocket of sand in the middle; a shelf half way up on one side of it
    const sh = s => sm(pw * 1.9, pw * 1.5, Math.abs((s - s0) * g - pw * 0.4));
    lay(F, bw, (s, d, x, y) => (H2 > 1 && d < w2 * sh(s) + 0.6 * n2(x, y, 0.3, 9) ? 1 : H2));
    cave(l, s0 - g * pw * 0.28, bw(s0 - g * pw * 0.28), 4, 6, 7 + am);
    camp(l, s0 + g * 1, bw(s0) * 0.45, bw(s0) - 1.6);
    // the stair: from the sand up along the face to the shelf, along it, and up again to the top
    {
      const a = s0 + g * pw * 0.62,
        p = [
          l.pt(a - g * 2.5, bw(a - g * 2.5) - 1.3),
          l.pt(a, bw(a) - 0.2),
          l.pt(a + g * 3.5 * k + g * 1.5, bw(a) + 1.1)
        ];
      if (H2 > 1)
        p.push(
          l.pt(a + g * 9 * k, 0.8 + w2 * 0.55),
          l.pt(a + g * 12 * k + g, bw(a + g * 12 * k) + w2 + 1),
          l.pt(a + g * 13 * k + g * 2, bw(a + g * 12 * k) + w2 + 3.5)
        );
      Z.road(p, 1, 't', {g: 1.8, cut: 1});
      const z = p[p.length - 1];
      inland(z, g);
    }
    // the jetty, boats beside it; a break in the rock at the far side that a climber or a goat would use
    {
      const q = l.tan(sj),
        ax = Math.abs(q[2]) >= Math.abs(q[3]),
        f = ax ? [0, -(Math.sign(q[2]) || 1)] : [Math.sign(q[3]) || 1, 0],
        p = l.pt(sj, 0.6),
        on = [];
      for (let j = -1; j < 11 * k + 2; j++)
        for (const o of [0, 1]) {
          const i = Z.iu(p[0] + f[0] * j + Math.abs(f[1]) * o, p[1] + f[1] * j + Math.abs(f[0]) * o);
          if (i >= 0 && (t[i] === WATER || j < 1) && !S.f[i] && e[i] < 2) {
            e[i] = 1;
            t[i] = DIRT;
            S.f[i] = F_WOOD;
            S.r[i] = 0;
            S.b[i] = 0;
            S.g[i] &= ~G_BIOME;
            K.push(i);
            on.push([p[0] + f[0] * j, p[1] + f[1] * j]);
          }
        }
      if (on.length > 8) {
        const m = on[on.length >> 1],
          z = on[on.length - 3],
          a = Z.ang(f[0], f[1]);
        boat(
          [m[0] + Math.abs(f[1]) * 2.4 + f[0] * 0.5, m[1] + Math.abs(f[0]) * 2.4 + f[1] * 0.5],
          a + (b() - 0.5) * 0.2
        );
        boat([z[0] - Math.abs(f[1]) * 1.5, z[1] - Math.abs(f[0]) * 1.5], a + Math.PI + (b() - 0.5) * 0.2);
        Z.put(b, z[0] + 0.4, z[1] + 0.4, {t: 'X', s: 0.7, a: b() * 6});
      }
    }
    {
      const s = s0 - g * (pw + 5 * k + 2),
        w = bw(s);
      Z.cut(
        [
          l.pt(s0 - g * (pw * 0.72), 1.2),
          l.pt(s0 - g * (pw * 1.05), 1.1),
          l.pt(s, 1.6),
          l.pt(s - g * 4, w + 2.5),
          l.pt(s - g * 8, w + 5)
        ],
        1,
        {g: 2, rough: 0.8}
      );
    }
    // the crane at the top over the sand, goods stacked beside it, a shed for the men who work it
    {
      const s = s0 - g * 1.5,
        d = bw(s) + (H2 > 1 ? w2 * sh(s) : 0) + 1.6,
        p = l.pt(s, d),
        q = l.tan(s);
      if (Z.free(p[0], p[1], 0.8)) Z.put(b, ...p, {t: 'Fj', s: 1, a: Z.ang(-q[3], q[2])});
      Z.gear(b, ...l.pt(s + 2.4, d + 1), [
        ['X', 0, 0],
        ['X', 0.9, 0.4],
        ['B', 0.2, 1.1],
        ['B', -3.8, 0.3]
      ]);
      const hc = l.pt(s0 - g * 7 * k, d + 4.5);
      Z.house(
        Math.round(hc[0]) - 2.5,
        Math.round(hc[1]) - 1.5,
        Math.round(hc[0]) + 2.5,
        Math.round(hc[1]) + 1.5,
        g,
        0,
        {k: 'cottage', rooms: 1}
      );
    }
    surf(l, s0 - g * pw * 1.3, 9 + am, 7);
    surf(l, s0 + g * pw * 1.8, 9 + am, 9);
    pools(l, s0, 2, pw);
    Z.smooth();
    const m = l.pt(s0, bw(s0) * 0.45);
    Z.done('stair', [m[0], m[1], 3.4 * k + 1.4], {two}, (u, v) => {
      const q = l.q(u, v);
      return Math.abs(q[0] - s0) < pw && q[1] < bw(q[0]) + w2 + 5;
    });
  }
};
