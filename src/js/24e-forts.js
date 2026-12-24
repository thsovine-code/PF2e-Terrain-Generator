// ===== Sea fort and Plateau fortress =====
// Both are castles (24d) on ground of their own. Each has four layouts (LAYOUTS), and in each the ground says how it is
// attacked.
// Sea fort
//   islet     a rock off the shore, a long timber bridge to the gate, a jetty under the postern, a beach on one flank
//   headland  the end of a point of land: a ditch cuts the neck, and a beach runs along below the wall
//   causeway  a raised road out to the gate, a bank of wet sand beside it that can be waded, a walled basin for boats
//   rocks     two rocks: a gun tower on the near one, the castle on the far one, a bridge to each and skerries between
// f(i,x,y,d) for every square of the region within R of (cx,cy)
const sDisk = (cx, cy, R, f) => {
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H || !inReg(x, y)) continue;
      const i = y * W + x;
      if (S.l[i]) continue;
      f(i, x, y, Math.hypot(x + 0.5 - cx, y + 0.5 - cy));
    }
};
LAYOUTS.seafort = ['islet', 'headland', 'causeway', 'rocks'];
LAYOUTS.pfort = ['switchback', 'spur', 'split', 'edge'];
SCF.seafort = (RG, sd, am) => {
  const L = LAY,
    {e, t} = S,
    r = rngOf(sd, 'sea'),
    F = sFrame(RG, rngOf(sd, 'side')() < 0.5 ? 1 : -1),
    {U0, U1, V0, V1, Vn, ix, inR, wOf, vOf, P} = F,
    K = (GEN.keep = GEN.keep || []),
    put = o => sPut(r, o);
  let kind = layOf('seafort');
  const deep = kind === 'headland' ? 9 + 4 * r() : 5 + 2.5 * r(),
    ml = u => Vn - (deep + 2.5 * vn(u * 0.07, 2, sd + 712)) + (vn(u * 0.3, 3, sd + 713) - 0.5) * 1.2,
    bw = u => 2 + 1.5 * vn(u * 0.1, 4, sd + 714),
    len = U1 - U0 + 1,
    mid = F.hz ? L.cx : L.cy;
  let cu = mid + (r() - 0.5) * Math.max(0, len - 46) * 0.5,
    wc = 0;
  // sea (shallow along the shore), the beach, the land behind it
  for (let u = U0; u <= U1; u++)
    for (let v = V0; v <= V1; v++) {
      const i = ix(u, v);
      if (S.l[i] || !inR(u, v)) continue;
      const w = wOf(v) + 0.5,
        m = ml(u + 0.5);
      S.r[i] = 0;
      if (w < m) {
        t[i] = WATER;
        e[i] = w > m - 3 ? -1 : w < m - 12 ? -3 : -2;
      } else if (w < m + bw(u + 0.5)) {
        t[i] = GRASS;
        e[i] = 1;
        S.b[i] = B_DESERT;
        S.g[i] |= G_BIOME;
        K.push(i);
      } else {
        t[i] = GRASS;
        e[i] = cl(2 + Math.round(fbm(u / 14, v / 14, sd + 715) * 2 * sm(0, 6, w - m)), -8, 24);
      }
    }
  // The castle at (u,w), a smaller one when it does not fit. its: options for castle().
  const sea0 = (u, w, its) => {
      const rc0 = L.rc;
      L.a0 = F.ang;
      let C = null;
      for (const f of [1, 0.85, 0.7, 0.6]) {
        L.rc = rc0 * f;
        const o = {sea: true, gs: F.dw, noBarb: true, ...its, A: its.A * f, B: its.B * f};
        o.first = o.test = true;
        wc = w(f, o.B);
        if (wc + o.B + 4 > ml(cu) && f > 0.6) continue;
        const p = P(u, wc);
        L.cx = p.x;
        L.cy = p.y;
        C = castle(RG, sd, am, o);
        if (C) {
          last = o;
          break;
        }
      }
      if (!C) L.rc = rc0;
      return C;
    },
    U = (x, y) => (F.hz ? x : y),
    WW = (x, y) => (F.hz ? (F.sg > 0 ? y - V0 : V1 + 1 - y) : F.sg > 0 ? x - V0 : V1 + 1 - x),
    size = {islet: [13, 10], headland: [14, 10], causeway: [12, 10], rocks: [11, 8]}[kind],
    tk = [0, 0.86, 1, 1.12][tierN()],
    hA = size[0] * tk,
    hB = size[1] * tk,
    flank = r() < 0.5 ? -1 : 1,
    gaps = {islet: 7 + 3 * r(), headland: 8 + 2 * r(), causeway: 11 + 3 * r(), rocks: 17 + 2 * r()},
    wcOf = (f, B) => Math.max(B + 4.6 + 1.4 * Math.min(1, Math.max(0, (Vn - 34) / 8)), ml(cu) - gaps[kind] * f - B - 3),
    plans = {
      islet: ['cut', 'poly', 'wallkeep', 'wards'],
      headland: ['wallkeep', 'wards', 'cut', 'ridge'],
      causeway: ['poly', 'cut', 'mound'],
      rocks: ['cut', 'poly', 'wallkeep']
    }[kind],
    plan = plans[Math.floor(r() * plans.length)];
  // on the point of land the ground stands well above the sea
  let last = null,
    hb = kind === 'headland' ? cl(hgt(4), 4, 8) : 2,
    nk = w => 5.5 + 2 * vn(w * 0.2, 8, sd + 717);
  const its = () => ({
    plan,
    A: hA,
    B: hB,
    base: hb,
    neck: kind === 'headland',
    gx: kind === 'headland' ? -1 : null,
    gs: kind === 'causeway' && r() < 0.5 ? (F.hz ? (flank > 0 ? 1 : 3) : flank > 0 ? 2 : 0) : F.dw,
    postW: (x, y) =>
      kind === 'headland'
        ? (6 * flank * (U(x, y) - cu)) / hA
        : kind === 'causeway'
          ? (-6 * flank * (U(x, y) - cu)) / hA
          : (-3 * (WW(x, y) - wc)) / hB,
    brW: (x, y) => (kind === 'causeway' || kind === 'islet' ? (5 * flank * (U(x, y) - cu)) / hA : 0)
  });
  let room = sea0(cu, wcOf, its());
  // no room for that (a small part of a combined map): the plain islet, close in, wherever along the shore it goes
  if (!room) {
    const c0 = cu;
    kind = 'islet';
    hb = 2;
    gaps.islet = 5.5;
    for (const o of [0, 5, -5, 10, -10, 16, -16, 22, -22]) {
      cu = c0 + o;
      room = sea0(cu, wcOf, its());
      if (room) break;
    }
    if (!room) {
      const p = P((cu = c0), (wc = wcOf(0.6, 6)));
      L.cx = p.x;
      L.cy = p.y;
      L.a0 = F.ang;
      room = castle(RG, sd, am, (last = {...its(), A: 7, B: 6, sea: true, keepGate: true, first: false, test: true}));
      if (room) {
        cu = U(L.cx, L.cy);
        wc = WW(L.cx, L.cy);
      }
    }
  }
  if (!room) return layNote('seafort', '');
  if (kind === 'headland')
    for (let u = U0; u <= U1; u++)
      for (let v = V0; v <= V1; v++) {
        const i = ix(u, v),
          w = wOf(v) + 0.5,
          m = ml(u + 0.5);
        if (S.l[i] || !inR(u, v) || w < wc) continue;
        const du = u + 0.5 - cu,
          n = nk(w) + Math.max(0, w - m + 3) * 0.9,
          s = du * flank;
        if (Math.abs(du) < n) {
          const k = sm(m + 7, m - 1, w);
          if (w < m + 7) {
            t[i] = GRASS;
            S.b[i] = 0;
            S.g[i] &= ~G_BIOME;
            e[i] = Math.max(e[i] > 0 ? e[i] : 1, Math.round(2 + (hb - 2) * k));
          }
        }
        // the beach below, on one side of the neck and on past the castle's flank
        else if (w < m + 1 && s > 0 && s < n + 4.5 + 2 * vn(w * 0.17, 6, sd + 718)) {
          t[i] = GRASS;
          e[i] = 1;
          S.b[i] = B_DESERT;
          S.g[i] |= G_BIOME;
          K.push(i);
        }
      }
  const C = castle(RG, sd, am, {...last, test: false, first: true});
  if (!C) return layNote('seafort', '');
  layNote('seafort', kind, cHas(C));
  castleFacts(C);
  L.cgate = C.gate;
  const G = C.gate,
    isle = new Uint8Array(W * H);
  // the rock it stands on: bare ledges close under the walls, wider in lobes; a sandy beach on one flank
  const bx = C.breach ? C.at(...eAt(C.breach.g, C.breach.s)) : null,
    bA = bx ? Math.atan2(bx[1] - L.cy, bx[0] - L.cx) : Math.atan2(F.hz ? 0 : flank, F.hz ? flank : 0);
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) {
      const i = y * W + x;
      if (t[i] !== WATER || S.f[i] || S.l[i] || C.role[i] || !inReg(x, y)) continue;
      const d = C.dist(...C.loc(x + 0.5, y + 0.5));
      if (d > 12) continue;
      const a = Math.atan2(y + 0.5 - L.cy, x + 0.5 - L.cx),
        da = Math.abs(Math.atan2(Math.sin(a - bA), Math.cos(a - bA))),
        n = vn(x * 0.16, y * 0.16, sd + 719),
        lob = 2.5 + Math.max(0, n - 0.42) * 9 + (vn(x * 0.6, y * 0.6, sd + 720) - 0.5) * 1.1,
        hl = kind === 'headland',
        fs = (U(x, y) + 0.5 - cu) * flank,
        bch = hl
          ? fs > 0 && WW(x, y) > wc - 3 - 3 * n
            ? lob + 1.4 + 3.4 * vn(x * 0.2, y * 0.2, sd + 723)
            : 0
          : 3.2 + 4.5 * sm(0.62, 0.2, da);
      if (d < lob) {
        t[i] = n > 0.55 ? STONE : GRASS;
        if (hl) t[i] = n > 0.62 ? STONE : GRASS;
        e[i] = d < 2.9 || hl ? hb : Math.max(1, hb - Math.round((d - 2.4) * 0.6));
        if (hb <= 3 && d > lob - 1 && n > 0.5) S.r[i] = R_ROCKS;
        isle[i] = 1;
        K.push(i);
      } else if (d < bch && (hl || da < 0.6)) {
        t[i] = GRASS;
        e[i] = 1;
        S.b[i] = B_DESERT;
        S.g[i] |= G_BIOME;
        isle[i] = 2;
        K.push(i);
      }
    }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H || !inReg(x, y) ? -1 : y * W + x),
    plank = (i, h) => {
      e[i] = h;
      t[i] = DIRT;
      S.f[i] = F_WOOD;
      S.r[i] = 0;
      K.push(i);
    },
    rail = (L2, dx, dy) => {
      for (const [x, y] of L2)
        for (const [a, b] of [
          [dy, dx],
          [-dy, -dx]
        ]) {
          const j = at(x + a, y + b);
          if (j >= 0 && t[j] === WATER && !S.f[j]) sEdge(x, y, a, b, M_WOOD);
        }
    },
    // a bridge straight on from two squares until it reaches ground; returns where it lands
    span = (p, dx, dy, h) => {
      const on = [];
      for (let k = 1; k < 46; k++) {
        let wet = 0;
        for (const [px, py] of p) {
          const i = at(px + dx * k, py + dy * k);
          if (i < 0) continue;
          sEdge(px + dx * k, py + dy * k, -dx, -dy, 0);
          if (t[i] !== WATER || S.l[i]) continue;
          wet++;
          plank(i, h);
          on.push([px + dx * k, py + dy * k]);
        }
        if (!wet) {
          rail(on, dx, dy);
          const x = p[0][0] + dx * k,
            y = p[0][1] + dy * k;
          return at(x, y) >= 0 ? [x, y, p.map(([a, b]) => [a + dx * k, b + dy * k])] : null;
        }
      }
      return null;
    };
  let land = null;
  // ---- the near rock with its gun tower, in line with the gate
  if (kind === 'rocks' && G) {
    const gu = U(G.p[0][0] + 0.5, G.p[0][1] + 0.5),
      gw = WW(G.p[0][0] + 0.5, G.p[0][1] + 0.5),
      nw = (gw + ml(gu)) / 2 + 0.5,
      nu = gu + flank * 2.6,
      Rx = 6.2 + 1.2 * r(),
      Rw = Math.max(3.4, Math.min(4.6, (ml(gu) - gw) / 2 - 2.2));
    for (let u = Math.floor(nu - Rx - 2); u <= nu + Rx + 2; u++)
      for (let w = Math.floor(nw - Rw - 2); w <= nw + Rw + 2; w++) {
        if (u < U0 || u > U1 || w < 0 || w >= Vn) continue;
        const i = ix(u, vOf(w));
        if (!inR(u, vOf(w)) || S.l[i] || t[i] !== WATER || S.f[i]) continue;
        const n = vn(u * 0.4, w * 0.4, sd + 721),
          d = Math.hypot((u + 0.5 - nu) / Rx, (w + 0.5 - nw) / Rw) + (n - 0.5) * 0.5;
        if (d < 1) {
          t[i] = n > 0.5 ? STONE : GRASS;
          e[i] = 2;
          if (d > 0.8 && n > 0.6) S.r[i] = R_ROCKS;
          K.push(i);
          isle[i] = 1;
        }
      }
    const a = span(G.p, G.dx, G.dy, G.base);
    if (a) {
      let q = a[2];
      for (let k = 0; k < 14; k++) {
        const c = q.map(([x, y]) => at(x + G.dx * k, y + G.dy * k));
        if (c.some(i => i < 0) || c.every(i => t[i] === WATER)) {
          q = q.map(([x, y]) => [x + G.dx * (k - 1), y + G.dy * (k - 1)]);
          break;
        }
        for (const i of c)
          if (t[i] !== WATER) {
            S.c[i] |= C_ROAD;
            t[i] = DIRT;
            S.r[i] = 0;
            e[i] = 2;
          }
      }
      land = span(q, G.dx, G.dy, 2);
    }
    const tp = P(nu + flank * 1.9, nw),
      tw = loneTower(tp.x, tp.y, Rw > 4 ? 21 : 12, 6, ...(F.hz ? [-flank, 0] : [0, -flank]));
    if (tw) {
      const [x, y] = [tw.x, tw.y];
      put({x: x + 0.3, y: y - 0.6, t: 'X', s: 0.7, a: r() * 6});
      put({x: x - 0.5, y: y + 0.5, t: 'B', s: 0.7});
    }
    // skerries on the open side, a jump apart, from the shore to the foot of the castle's rock
    let su = gu - flank * (5 + 2 * r()),
      n = 0;
    for (let w = ml(su) - 1.6; w > WW(L.cx, L.cy) && n < 16; w -= 2.1 + 0.8 * r()) {
      su += (r() - 0.5) * 1.7;
      const p = P(su, w),
        i = at(p.x | 0, p.y | 0);
      if (i < 0 || t[i] !== WATER) break;
      for (const j of [i, i + 1, i + W].slice(0, 1 + Math.floor(r() * 3)))
        if (t[j] === WATER && !S.f[j] && !S.l[j]) {
          t[j] = STONE;
          e[j] = 0;
          K.push(j);
        }
      n++;
    }
  }
  // ---- a causeway: stone-edged, curving in from the shore; wet sand on one side of it, a basin for boats on the other
  else if (kind === 'causeway' && G) {
    const [gx, gy] = G.p[0],
      p0 = [U(gx + 0.5, gy + 0.5) + U(G.dx, G.dy) * 0.5, WW(gx + 0.5, gy + 0.5)],
      out = G.dx || G.dy ? [U(G.dx, G.dy), WW(G.dx + L.cx, G.dy + L.cy) - WW(L.cx, L.cy)] : [0, 1],
      eu = cl(p0[0] + out[0] * 9 + flank * (4 + 5 * r()), U0 + 4, U1 - 4),
      ew = ml(eu) + 1.5,
      c1 = [p0[0] + out[0] * 8, p0[1] + out[1] * 8],
      pts = [];
    for (let k = 0; k <= 90; k++) {
      const q = k / 90,
        a = (1 - q) * (1 - q),
        b = 2 * q * (1 - q),
        c = q * q;
      pts.push([a * p0[0] + b * c1[0] + c * eu, a * p0[1] + b * c1[1] + c * ew]);
    }
    for (const [u, w] of pts)
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++) {
          const p = P(u, w),
            x = Math.floor(p.x) + a,
            y = Math.floor(p.y) + b,
            i = at(x, y),
            d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
          if (i < 0 || S.f[i] || C.role[i] || S.l[i]) continue;
          if (d < 1.15) {
            if (t[i] === WATER || e[i] < 2) e[i] = 2;
            t[i] = DIRT;
            S.c[i] |= C_ROAD;
            S.r[i] = 0;
            S.b[i] = 0;
            K.push(i);
          } else if (d < 2 && t[i] === WATER) {
            t[i] = STONE;
            e[i] = 1;
            S.r[i] = hash(i, 5, sd) < 0.35 ? R_RUBBLE : 0;
            K.push(i);
          }
        }
    land = (p => [p.x | 0, p.y | 0])(P(eu, ew + 0.6));
    // the sand: from the beach by the breach across to the shore
    const s0 = [cu + flank * (hA + 4), wc + 2],
      s1 = [cl(cu + flank * (hA + 7 + 3 * r()), U0 + 3, U1 - 3), 0];
    s1[1] = ml(s1[0]) + 0.5;
    for (let k = 0; k <= 60; k++) {
      const q = k / 60,
        u = s0[0] + (s1[0] - s0[0]) * q + Math.sin(q * 3.1) * flank * 2,
        w = s0[1] + (s1[1] - s0[1]) * q,
        R = 1.7 + 1.5 * vn(k * 0.12, 5, sd + 722);
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const p = P(u, w),
            x = Math.floor(p.x) + a,
            y = Math.floor(p.y) + b,
            i = at(x, y);
          if (i < 0 || t[i] !== WATER || S.f[i] || S.l[i] || Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) > R) continue;
          t[i] = GRASS;
          e[i] = 0;
          S.b[i] = B_DESERT;
          S.g[i] |= G_BIOME;
          S.r[i] = R_SAND;
          K.push(i);
        }
    }
    // the basin: a mole of dressed stone round a pool under the postern
    if (C.post) {
      const [px, py] = [C.post.x + 0.5, C.post.y + 0.5],
        nx = Math.round(C.post.nx),
        ny = Math.round(C.post.ny);
      if (!nx !== !ny) {
        const c = [px + nx * 6.2, py + ny * 6.2],
          R = 5.2,
          gapA = Math.atan2(ny, nx) + (r() < 0.5 ? 0.95 : -0.95);
        for (let y = Math.floor(c[1] - 7); y <= c[1] + 7; y++)
          for (let x = Math.floor(c[0] - 7); x <= c[0] + 7; x++) {
            const i = at(x, y),
              d = Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1]),
              a = Math.atan2(y + 0.5 - c[1], x + 0.5 - c[0]);
            if (i < 0 || S.f[i] || C.role[i] || S.l[i]) continue;
            if (d < R - 0.7) {
              if (C.dist(...C.loc(x + 0.5, y + 0.5)) > 3.2 && t[i] !== WATER && !(S.c[i] & C_ROAD)) {
                t[i] = WATER;
                e[i] = -1;
                S.r[i] = 0;
                isle[i] = 0;
              }
            } else if (
              d < R + 0.75 &&
              t[i] === WATER &&
              Math.abs(Math.atan2(Math.sin(a - gapA), Math.cos(a - gapA))) > 0.32
            ) {
              t[i] = STONE;
              e[i] = 2;
              S.r[i] = 0;
              K.push(i);
            }
          }
        for (const [a, b] of [
          [-1.6, 2.4],
          [1.7, 3.2]
        ]) {
          const x = c[0] + ny * a * 1.2 - nx * (b - 3),
            y = c[1] + nx * a * 1.2 - ny * (b - 3),
            i = at(x | 0, y | 0);
          if (i >= 0 && t[i] === WATER && !S.f[i] && sFree(x, y, 0.9))
            put({x, y, t: 'A', s: 0.9, a: Math.atan2(ny, nx) + (r() - 0.5) * 0.4});
        }
      }
    }
  }
  // ---- the point of land: the road runs out along it and over the ditch; a path drops to the beach
  else if (kind === 'headland' && G) {
    land = G.p[0].slice();
    const e0 = C.post;
    if (e0) {
      const l = ledgeDown(e0.x, e0.y, e0.nx, e0.ny, hb, i => C.role[i]);
      if (l < 0) rampAt(e0.x, e0.y, Math.round(e0.nx) || 0, Math.round(e0.nx) ? 0 : Math.round(e0.ny), 1);
    }
    for (let w = Math.round(ml(cu) - 5); w < ml(cu) + 3; w++) {
      const uu = Math.floor(cu + flank * (nk(w + 0.5) - 1)),
        i = ix(cl(uu, U0, U1), vOf(cl(w, 0, Vn - 1)));
      if (t[i] === WATER || C.role[i]) continue;
      const [dx, dy] = F.hz ? [flank, 0] : [0, flank];
      let x = i % W,
        y = (i / W) | 0,
        n = 0;
      while (n++ < 5 && e[(y + dy) * W + x + dx] >= e[y * W + x] - 1) {
        x += dx;
        y += dy;
      }
      if (rampAt(x, y, dx, dy, 2)) break;
    }
  } else if (G) land = span(G.p, G.dx, G.dy, G.base);
  if (G) for (const [x, y] of G.p) if (at(x + G.dx, y + G.dy) >= 0) sEdge(x + G.dx, y + G.dy, -G.dx, -G.dy, 0);
  // ---- the road on from there, goods waiting beside it
  if (land) {
    markRoute(route(land[1] * W + land[0], rimGoal(RG), sd + 716), 32);
    const n = P(U(land[0] + 0.5, land[1] + 0.5) + flank * 2.2, WW(land[0] + 0.5, land[1] + 0.5) + 1.6);
    for (let k = 0; k < 4; k++) {
      const o = {x: n.x + (r() - 0.5) * 2, y: n.y + (r() - 0.5) * 2, t: r() < 0.5 ? 'X' : 'B', s: 0.85, a: r() * 6.283},
        i = at(o.x | 0, o.y | 0);
      if (i >= 0 && t[i] < WATER && !(S.c[i] & C_ROAD) && sFree(o.x, o.y, 0.4)) put(o);
    }
  }
  // ---- a jetty under the postern (or off the back of the rock when the postern stands slantwise), boats alongside
  if (kind === 'islet' || kind === 'rocks') {
    let q = C.post,
      nx = q ? Math.round(q.nx) : 1,
      ny = q ? Math.round(q.ny) : 1;
    if (!q || (nx && ny)) {
      [nx, ny] = F.hz ? [0, -F.sg] : [-F.sg, 0];
      q = {x: Math.round(L.cx), y: Math.round(L.cy)};
      while (at(q.x, q.y) >= 0 && (C.role[at(q.x, q.y)] || C.dist(...C.loc(q.x + 0.5, q.y + 0.5)) < 1.5)) {
        q.x += nx;
        q.y += ny;
      }
    }
    {
      const on = [];
      for (let k = 1; k < 13 && on.length < 14; k++)
        for (const s of [0, 1]) {
          const x = q.x + nx * k + (ny ? s : 0),
            y = q.y + ny * k + (nx ? s : 0),
            i = at(x, y);
          if (i >= 0 && t[i] === WATER && !S.l[i]) {
            plank(i, hb);
            on.push([x, y]);
          }
        }
      for (let k = 0; k < 2 + (am > 3 ? 1 : 0) && on.length > 5; k++) {
        const [x, y] = on[Math.min(on.length - 1, 3 + k * 4)],
          s = k % 2 ? 2.7 : -0.9,
          o = {
            x: x + 0.5 + (ny ? s : 0) + (nx ? 0 : 0),
            y: y + 0.5 + (nx ? s : 0),
            t: 'A',
            s: 0.9,
            a: Math.atan2(ny, nx) + (r() - 0.5) * 0.25
          },
          i = at(o.x | 0, o.y | 0);
        if (i >= 0 && t[i] === WATER && !S.f[i] && sFree(o.x, o.y, 0.9)) put(o);
      }
    }
  }
  // where rock meets the sea there is a wave-cut step at its foot: a square or two of low, bare stone
  {
    const lo = [];
    for (let i = 0; i < W * H; i++) {
      if (t[i] >= WATER || S.f[i] || S.l[i] || C.role[i] || S.c[i] & C_PATH || e[i] < 2 || S.b[i] === B_DESERT)
        continue;
      const x = i % W,
        y = (i / W) | 0,
        R = e[i] > 3 && vn(x * 0.23, y * 0.23, sd + 724) > 0.55 ? 2 : 1;
      let w = 0;
      for (let dy = -R; dy <= R && !w; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const j = at(x + dx, y + dy);
          if (j >= 0 && t[j] === WATER && !S.f[j]) {
            w = 1;
            break;
          }
        }
      if (w) lo.push(i);
    }
    for (const i of lo) {
      const hi = e[i] > 3;
      e[i] = 1;
      t[i] = STONE;
      S.r[i] = hash(i, 3, sd + 725) < (hi ? 0.45 : 0.2) ? R_ROCKS : 0;
      K.push(i);
    }
  }
  // the sea shelves up to every shore, so it never meets low ground at a drop
  {
    const M = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (t[i] !== WATER || S.f[i]) M[i] = 1;
    const d = distTo(M, 9);
    for (let i = 0; i < W * H; i++)
      if (t[i] === WATER && !S.f[i] && !S.l[i] && inReg(i % W, (i / W) | 0))
        e[i] = Math.max(e[i], d[i] < 2.1 ? -1 : d[i] < 4.5 ? -2 : -3);
  }
  // ---- rocks breaking the water: off the points of the isle, and a reef or two on the way in from the shore
  {
    const reef = [];
    for (let k = 0; k < 2; k++)
      reef.push([cu + (k ? 1 : -1) * (hA * 0.6 + 5 * r()), (wc + hB + ml(cu)) / 2 + (r() - 0.5) * 2]);
    for (let k = 0; k < 16 + am * 2; k++) {
      let p;
      if (k < 9) {
        const q = reef[k % 2];
        p = P(q[0] + (r() + r() - 1) * 4.5, q[1] + (r() + r() - 1) * 3.4);
      } else {
        const a = r() * 6.283,
          d = 1 + r() * 3,
          X = Math.cos(a),
          Y = Math.sin(a);
        let x = L.cx,
          y = L.cy;
        for (let j = 0; j < 70 && at(x | 0, y | 0) >= 0 && t[at(x | 0, y | 0)] !== WATER; j++) {
          x += X * 0.5;
          y += Y * 0.5;
        }
        p = {x: x + X * d, y: y + Y * d};
      }
      const i = at(p.x | 0, p.y | 0);
      if (i < 0 || t[i] !== WATER || S.f[i] || !sFree(p.x, p.y, 0.6)) continue;
      put({...p, t: 'r', s: 0.6 + 0.75 * r()});
    }
  }
  // boats drawn up on the sand by the breach and along the shore, and palms
  {
    const n = [];
    for (let i = 0; i < W * H; i++) if (isle[i] === 2) n.push(i);
    for (let k = 0; k < 2 && n.length > 12; k++) {
      const i = n[Math.floor(r() * n.length)],
        x = (i % W) + 0.5,
        y = ((i / W) | 0) + 0.5;
      if (sFree(x, y, 1.1)) put({x, y, t: 'A', s: 0.9, a: bA + (r() - 0.5) * 0.8});
    }
  }
  for (let k = 0; k < 2 + Math.floor(r() * 2); k++) {
    const u = U0 + 3 + r() * (U1 - U0 - 6),
      p = P(u, ml(u) + 0.4 + r() * 0.8),
      i = at(p.x | 0, p.y | 0);
    if (i >= 0 && !(S.c[i] & C_PATH) && e[i] <= 2 && sFree(p.x, p.y, 1))
      put({...p, t: 'A', s: 0.9, a: F.ang + Math.PI + (r() - 0.5) * 0.8});
  }
  for (let k = 0; k < 14 + am * 2; k++) {
    const u = U0 + r() * (U1 - U0),
      w = ml(u) + 0.5 + (bw(u) - 0.6) * r(),
      p = P(u, w),
      i = at(p.x | 0, p.y | 0);
    if (i < 0 || t[i] >= WATER || S.c[i] & C_PATH || S.f[i] || e[i] > 2 || !sFree(p.x, p.y, 1.1)) continue;
    put({...p, t: 't', s: 0.8 + 0.35 * r()});
  }
};

// Plateau fortress
//   switchback  a mesa ringed by cliffs with a terrace part way down; the road climbs to a gate on the terrace, turns and
//               climbs again
//   spur        the end of a high ridge: cliffs on three sides, a ditch and an outer gate across the neck
//   split       a rift cuts the mesa in two: an outer ward on the near half, two bridges, a way through the bottom
//   edge        a high plain that breaks off in a cliff right across the map, the fort on its rim, a road cut up the cliff
SCF.pfort = (RG, sd, am) => {
  const L = LAY,
    {e, t} = S,
    r = rngOf(sd, 'mesa'),
    kind = layOf('pfort'),
    K = (GEN.keep = GEN.keep || []),
    tk = [0, 0.86, 1, 1.15][tierN()],
    rc0 = L.rc,
    st = cl(hgt(6), 4, 6),
    A = cl(rc0 * 0.93, 7, 12.5) * tk,
    B = cl(rc0 * 0.75, 6, 9.5) * tk,
    put = o => sPut(r, o),
    at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H || !inReg(x, y) ? -1 : y * W + x),
    n2 = (x, y, k, s) => (vn(x * s, y * s, sd + k) - 0.5) * 2,
    gs = gateSide(B + 13),
    plans = {
      switchback: ['cut', 'wallkeep', 'poly'],
      spur: ['cut', 'wards', 'wallkeep'],
      split: ['cut', 'wallkeep', 'mound'],
      edge: ['wallkeep', 'cut', 'poly', 'wards']
    }[kind],
    plan = plans[Math.floor(r() * plans.length)],
    // move the castle away from the side its gate is on, to leave room for what lies before it
    back = q => {
      const [dx, dy] = [
          [0, 1],
          [-1, 0],
          [0, -1],
          [1, 0]
        ][gs],
        m = (gs % 2 ? L.rx : L.ry) - B - 9;
      q = Math.max(0, Math.min(q, m));
      L.cx += dx * q;
      L.cy += dy * q;
    },
    build = o => {
      let C = null;
      for (const f of [1, 0.84, 0.68, 0]) {
        if (!f) {
          L.cx = c0[0];
          L.cy = c0[1];
        }
        C = castle(RG, sd, am, {
          plan,
          gs,
          dry: true,
          noBarb: true,
          A: A * (f || 0.6),
          B: B * (f || 0.6),
          first: !!f,
          keepGate: true,
          ...o
        });
        if (C) break;
      }
      return C;
    },
    c0 = [L.cx, L.cy],
    done = C => {
      layNote('pfort', kind, cHas(C));
      castleFacts(C);
      L.cgate = C.gate;
    },
    lo0 = cl(e[cl(L.cy | 0, 0, H - 1) * W + cl(L.cx | 0, 0, W - 1)], -2, 2);
  // ---- the castle on ground that falls away: along a ridge, or on the rim of a high plain
  if (kind === 'spur' || kind === 'edge') {
    const D_ = 2 * st,
      sw = r() * 9,
      nk = 6.5 + 2 * r();
    back(kind === 'spur' ? 5 : 1);
    const C = build({
      drop: D_,
      barb: kind === 'spur',
      noBarb: kind !== 'spur',
      postW: kind === 'edge' ? null : undefined,
      dropS: (X, Y, pl) => {
        if (kind === 'edge') return Y > pl.B + 3.6 + n2(X + sw * 9, 3, 731, 0.07) * 5 * sm(pl.A, pl.A + 9, Math.abs(X));
        const u = -pl.B - 3 - Y,
          w = u < 0 ? pl.A + 3.4 : pl.A + 3.4 + (nk + Math.max(0, u - 13) * 0.45 - pl.A - 3.4) * sm(1, 9, u);
        return Y > pl.B + 3.6 || Math.abs(X - (u > 0 ? (pl.gx + 1) * sm(0, 8, u) : 0)) > w;
      }
    });
    if (!C) return layNote('pfort', '');
    done(C);
    // ledges part way down the cliff, broken by sheer stretches
    {
      const hi = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) if (e[i] >= C.base - 3) hi[i] = 1;
      const d = distTo(hi, 12);
      for (let i = 0; i < W * H; i++) {
        const x = i % W,
          y = (i / W) | 0;
        if (hi[i] || S.l[i] || S.f[i] || C.role[i] || t[i] >= WATER || !inReg(x, y)) continue;
        const n = n2(x, y, 734, 0.09),
          w = n > 0.05 ? 2.2 + 3 * n : 0;
        if (d[i] <= w) {
          e[i] = C.base - st;
          t[i] = n2(x, y, 735, 0.35) > 0.1 ? STONE : GRASS;
          S.r[i] = n2(x, y, 736, 0.3) > 0.45 ? R_RUBBLE : 0;
          S.b[i] = B_MOUNTAIN;
          S.g[i] |= G_BIOME;
        } else if (d[i] < w + 2.3 && hash(x, y, sd + 737) < 0.45) S.r[i] = R_ROCKS;
      }
    }
    if (C.gate) {
      const {p, dx, dy} = C.gate,
        i = at(p[0][0] + dx, p[0][1] + dy);
      if (i >= 0) markRoute(route(i, rimGoal(RG), sd + 636), 32);
    }
    // on the ridge: a wall from the outer gate to the drop on either hand, come down in one place
    if (kind === 'spur' && C.gate) {
      const {p, dx, dy} = C.gate,
        rw = rngOf(sd, 'neck wall'),
        gs2 = rw() < 0.5 ? 1 : -1;
      for (const s of [1, -1]) {
        const ux = dy ? s : 0,
          uy = dx ? s : 0,
          l = [];
        let [x, y] = p[0];
        for (let k = 0; k < 12 && !C.role[at(x, y)]; k++) {
          x -= dx;
          y -= dy;
        }
        while (at(x, y) >= 0 && C.role[at(x, y)]) {
          x += ux;
          y += uy;
        }
        for (let k = 0; k < 40; k++, x += ux, y += uy) {
          const i = at(x, y),
            j = at(x - dx, y - dy);
          if (
            i < 0 ||
            j < 0 ||
            C.role[i] ||
            C.role[j] ||
            S.f[i] ||
            S.c[i] & C_PATH ||
            Math.min(e[i], e[j]) < C.base - 2 ||
            Math.abs(e[i] - e[j]) >= CLF ||
            t[i] >= WATER
          )
            break;
          l.push([i, j]);
        }
        const n = l.length,
          g = s === gs2 && n > 4 ? 1 + Math.floor(rw() * (n - 4)) : -9;
        l.forEach(([i, j], k) => {
          const X = Math.max(i % W, j % W),
            Y = Math.max((i / W) | 0, (j / W) | 0);
          if (k >= g && k < g + 2) {
            for (const q of [i, j])
              if (rw() < 0.85) {
                S.r[q] = R_RUBBLE;
                K.push(q);
              }
            return;
          }
          (dy ? genHW : genVW)(X, Y, k === g - 1 || k === g + 2 || rw() < 0.18 ? 67 : 3);
        });
      }
    }
    // what the watch at the outer gate keeps behind it
    if (kind === 'spur' && C.gate) {
      const {p, dx, dy} = C.gate,
        rw = rngOf(sd, 'gate stores');
      for (const s of [0, 1])
        for (const [d, ty] of [
          [8.4, 'X'],
          [9, 'B'],
          [8.2 + rw(), 'B']
        ]) {
          const x = p[s][0] + 0.5 - dx * d,
            y = p[s][1] + 0.5 - dy * d,
            o = 1.5 + rw() * 0.9,
            q = p[1 - s],
            X = x + Math.sign(p[s][0] - q[0]) * o,
            Y = y + Math.sign(p[s][1] - q[1]) * o,
            i = at(X | 0, Y | 0);
          if (
            i < 0 ||
            C.role[i] ||
            S.f[i] ||
            t[i] >= WATER ||
            Math.abs(e[i] - C.base) > 1 ||
            ST.some(a => a.x === (X | 0) && a.y === (Y | 0)) ||
            !sFree(X, Y, 0.45)
          )
            continue;
          rw();
          sPut(rw, {x: X, y: Y, t: ty, s: 0.8, a: rw() * 6.283});
        }
    }
    goatPath(RG, sd, C);
    // on the rim: a road cut down the cliff to one side, well away from the walls
    if (kind === 'edge') {
      for (const s of r() < 0.5 ? [1, -1] : [-1, 1]) {
        let ok = 0;
        for (const f of [8, 11, 6, 14]) {
          const X = s * (C.A + f + 2 * r()),
            q = C.at(X, 0);
          let [x, y] = q.map(Math.floor);
          const [ox, oy] = C.at(0, 0),
            [qx, qy] = C.at(0, 1),
            dx = Math.round(qx - ox),
            dy = Math.round(qy - oy);
          let k = 0;
          while (k++ < 30 && at(x + dx, y + dy) >= 0 && e[at(x + dx, y + dy)] >= C.base - 3) {
            x += dx;
            y += dy;
          }
          if (at(x + dx * 8, y + dy * 8) < 0 || e[y * W + x] < C.base - 3) continue;
          const L_ = D_ + 2;
          for (let j = -2; j <= L_; j++)
            for (let o = -1; o <= 2; o++) {
              const X2 = x + dx * (j - 3) + (dy ? o : 0),
                Y2 = y + dy * (j - 3) + (dx ? o : 0),
                i = at(X2, Y2);
              if (i < 0 || S.l[i] || S.f[i] || C.role[i]) continue;
              const h = Math.round(C.base - D_ * cl(j / L_, 0, 1));
              if (o < 0 || o > 1) {
                if (e[i] < h - 2 && j > 2) e[i] = Math.max(e[i], h - 2);
                continue;
              }
              e[i] = h;
              t[i] = DIRT;
              S.r[i] = 0;
              S.c[i] |= C_ROAD;
              K.push(i);
            }
          const a = at(x - dx * 6, y - dy * 6),
            b = at(x + dx * (L_ - 2), y + dy * (L_ - 2));
          if (a >= 0)
            markRoute(
              route(
                a,
                i =>
                  (S.c[i] & C_ROAD && Math.hypot((i % W) - x, ((i / W) | 0) - y) > 9 && e[i] > C.base - 3) ||
                  rimGoal(RG)(i),
                sd + 738
              ),
              32
            );
          if (b >= 0) markRoute(route(b, rimGoal(RG), sd + 739), 32);
          ok = 1;
          break;
        }
        if (ok) break;
      }
    }
    return;
  }
  // ---- the castle on a mesa of its own: it is built first, then the rock under it
  back(kind === 'split' ? 6 : 2);
  const b0 = lo0,
    PT = b0 + 2 * st,
    TT = b0 + st,
    C = build({
      pf: () => true,
      base: PT,
      postW: (x, y) => {
        const [dx, dy] = [
          [0, 1],
          [-1, 0],
          [0, -1],
          [1, 0]
        ][gs];
        return (9 * ((x - L.cx) * dx + (y - L.cy) * dy)) / (gs % 2 ? A : B);
      }
    });
  if (!C) return layNote('pfort', '');
  done(C);
  const {gx} = C,
    B1 = C.B,
    ts = gx < 0 ? 1 : -1,
    front = kind === 'split' ? 4.4 : 5,
    sq = (lx, ly) => {
      const i = C.sq(lx, ly);
      return i < 0 || S.l[i] || !inReg(i % W, (i / W) | 0) ? -1 : i;
    },
    lay = (lx, ly, h, ty) => {
      const i = sq(lx, ly);
      if (i < 0 || C.role[i]) return -1;
      e[i] = h;
      t[i] = ty ?? DIRT;
      S.r[i] = 0;
      S.f[i] = 0;
      S.b[i] = 0;
      S.g[i] &= ~G_BIOME;
      K.push(i);
      return i;
    },
    turn = gx + (ts > 0 ? 1 : 0) + ts * (st + 4),
    wardY = -B1 - 10,
    wardL = 9 + Math.round(2 * r()),
    wardW = 8.5 + 2.5 * r(),
    wx = gx + 1 + (r() - 0.5) * 4,
    rift = X => -B1 - 7.2 + n2(X, 9, 740, 0.13) * 1.3;
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) {
      const i = y * W + x;
      if (S.l[i] || C.role[i] || !inReg(x, y) || S.f[i]) continue;
      const [X, Y] = C.loc(x + 0.5, y + 0.5),
        d = C.dist(X, Y),
        n = n2(x, y, 732, 0.2),
        rub = S.r[i] === R_RUBBLE;
      let Tw = 4,
        de;
      if (kind === 'switchback') {
        const fr = Y < -B1 + 1 && Math.abs(X - gx - 1) < st + 9;
        de = fr
          ? Math.max(
              -B1 - Y - front - (n2(X, 5, 746, 0.16) * 2.6 - 0.4) * sm(1, 5, -ts * (X - gx - (ts > 0 ? 0 : 1))),
              d - front - 9
            )
          : d - 3.6 - n * 1.4;
        // the terrace is broad where the road turns, and gives out here and there round the back
        Tw = fr ? 4 + 4.6 * sm(5.5, 3, Math.abs(X - turn - ts * 1.5)) : n2(x, y, 741, 0.08) > -0.25 ? 4 + n : 0;
      } else {
        const c = rift(X),
          w = 2.3 + n * 0.5,
          wd = Math.max(Math.abs(X - wx) - wardW, Math.max(wardY - wardL - Y, Y - c + w)) + n * 0.9;
        de = Math.min(Math.max(d - 3.5 - n * 1.3, Y < c ? c + w - Y : -9), wd < 0 ? wd : wd > 0 && Y < c - w ? wd : 9);
        Tw = n2(x, y, 741, 0.08) > 0.1 && Y > -B1 ? 3.5 : 0;
      }
      if (de < 0) {
        e[i] = PT;
        t[i] = rub ? DIRT : de > -1.1 ? STONE : n2(x, y, 733, 0.3) > 0.45 ? DIRT : GRASS;
        if (!rub) S.r[i] = 0;
        S.c[i] &= ~C_PATH;
        K.push(i);
      } else if (de < Tw) {
        e[i] = TT;
        t[i] = n > -0.1 ? STONE : GRASS;
        S.r[i] = n < -0.5 ? R_RUBBLE : 0;
        S.b[i] = B_MOUNTAIN;
        S.g[i] |= G_BIOME;
        K.push(i);
      } else {
        e[i] = Math.round(b0 + (e[i] - b0) * sm(Tw, Tw + 7, de));
        if (t[i] === WATER && de < Tw + 4) t[i] = GRASS;
        if (de < Tw + 2.3 && n2(x, y, 742, 0.35) > 0.05) S.r[i] = de < Tw + 1.2 ? R_RUBBLE : R_ROCKS;
        if (kind === 'split' && Math.abs(Y - rift(X)) < 2.4 && Math.abs(X) < A + 6) {
          t[i] = DIRT;
          K.push(i);
        }
      }
    }
  PR = PR.filter(p => !(p.g && !p.o && K.includes((p.y | 0) * W + (p.x | 0))));
  if (kind === 'switchback') {
    // gate to the lip, down along the face to the terrace, through a gate there, round, and down again
    for (let ly = -B1 - 3; ly >= -B1 - front - 2; ly--)
      for (const lx of [gx, gx + 1]) {
        const i = lay(lx, ly, PT);
        if (i >= 0) S.c[i] |= C_ROAD;
      }
    const x0 = ts > 0 ? gx + 1 : gx,
      yr = -B1 - front;
    for (let k = 1; k <= st; k++)
      for (const ly of [yr - 1, yr - 2]) {
        const i = lay(x0 + ts * k, ly, PT - k);
        if (i >= 0) S.c[i] |= C_ROAD;
      }
    for (let k = st + 1; k <= st + 7; k++)
      for (let ly = yr - 1; ly >= yr - 7; ly--) {
        const lx = x0 + ts * k;
        if (k > st + 5 && ly < yr - 5) continue;
        const i = lay(lx, ly, TT, 2);
        if (i >= 0) {
          t[i] = (ly >= yr - 2 && k < st + 6) || (k > st + 3 && k < st + 6) ? DIRT : GRASS;
          if (t[i] === DIRT) S.c[i] |= C_ROAD;
        }
      }
    for (let k = 0; k <= st + 1; k++)
      for (const ly of [yr - 6, yr - 7]) {
        const i = lay(x0 + ts * (st + 4 - k), ly, TT - Math.round(st * Math.min(1, k / st)));
        if (i >= 0) S.c[i] |= C_ROAD;
      }
    // the terrace gate: a wall from the rock out to the edge, doors where the road goes through, a tower beside it
    {
      const gxW = x0 + ts * (st + 2) + (ts > 0 ? 0 : 1);
      for (const ly of [yr - 1, yr - 2, yr - 3, yr - 4]) {
        const a = sq(gxW - 1, ly),
          b = sq(gxW, ly);
        if (a < 0 || b < 0) continue;
        const v = ly === yr - 1 ? 6 : ly === yr - 2 ? 14 : 3,
          X = Math.max(a % W, b % W),
          Y = Math.max((a / W) | 0, (b / W) | 0);
        (Math.abs(a - b) === 1 ? genVW : genHW)(X, Y, v);
      }
      const [tx, ty] = C.at(x0 + ts * (st + 8.4), yr - 2.2),
        [ox, oy] = C.at(0, 0),
        [qx, qy] = C.at(0, -1),
        i = at(tx | 0, ty | 0);
      if (i >= 0) {
        sDisk(tx, ty, 3.6, (j, x, y, d) => {
          if (C.role[j] || S.c[j] & C_ROAD || e[j] >= PT - 1) return;
          e[j] = TT;
          t[j] = d < 2.6 ? STONE : GRASS;
          S.r[j] = 0;
          K.push(j);
        });
        loneTower(tx, ty, 9, CW_, Math.round(qx - ox), Math.round(qy - oy));
      }
    }
    const f = sq(x0 + ts * 2, yr - 7);
    if (f >= 0) markRoute(route(f, rimGoal(RG), sd + 636), 32);
  } else {
    // two bridges over the rift: a broad one to the gate, a narrow one to the ledge under the wall
    const deck = (xs, v) => {
      const on = [];
      for (let ly = -B1 - 3; ly > wardY - 3; ly--)
        for (const lx of xs) {
          const i = sq(lx, ly);
          if (i < 0 || C.role[i]) continue;
          if (e[i] < PT - 1) {
            e[i] = PT;
            t[i] = DIRT;
            S.f[i] = F_WOOD;
            S.r[i] = 0;
            S.b[i] = 0;
            K.push(i);
            on.push([lx, ly]);
          } else if (v) {
            S.c[i] |= C_ROAD;
            t[i] = DIRT;
            S.r[i] = 0;
          }
        }
      for (const [lx, ly] of on)
        for (const s of [-1, 1]) {
          const i = sq(lx, ly),
            j = sq(lx + s, ly);
          if (i < 0 || j < 0 || S.f[j] === F_WOOD || (!v && hash(lx * s, ly, sd + 743) < 0.3)) continue;
          (Math.abs(i - j) === 1 ? genVW : genHW)(Math.max(i % W, j % W), Math.max((i / W) | 0, (j / W) | 0), 2);
        }
    };
    deck([gx, gx + 1], 1);
    const o = gx + 1 > 0 ? -1 : 1;
    deck([Math.round(cl(gx + o * (7 + 2 * r()), wx - wardW + 2, wx + wardW - 2))], 0);
    // the outer ward: its wall has seen better days; a tower, a shed, a cart in the lee of it; a ramp down to the road
    const rx0 = Math.round(wx),
      yf = Math.round(wardY - wardL);
    let ly = yf - 2;
    while (ly < wardY) {
      const i = sq(rx0, ly);
      if (i >= 0 && e[i] === PT) break;
      ly++;
    }
    const inW = (X, Y) => {
      const i = sq(X, Y);
      return i >= 0 && e[i] === PT && !S.f[i] && Y < rift(X) - 2;
    };
    for (let Y = yf - 3; Y <= wardY + 4; Y++)
      for (let X = Math.floor(wx - wardW - 3); X <= wx + wardW + 3; X++) {
        const inn = (a, b) => {
          for (const [p, q] of D) if (!inW(a + p, b + q)) return false;
          return inW(a, b);
        };
        if (!inn(X, Y)) continue;
        for (const [a, b] of D) {
          if (inn(X + a, Y + b) || (b > 0 && Y > wardY - 1)) continue;
          if (Math.abs(X + 0.5 - rx0 - 1) < 1.2 && b < 0) continue;
          const h = hash(X * 3 + a, Y * 3 + b, sd + 744);
          if (h < 0.14) continue;
          const i = sq(X, Y),
            j = sq(X + a, Y + b);
          if (j < 0) continue;
          (Math.abs(i - j) === 1 ? genVW : genHW)(
            Math.max(i % W, j % W),
            Math.max((i / W) | 0, (j / W) | 0),
            h < 0.28 ? 67 : 3
          );
        }
      }
    {
      const i = sq(rx0, ly),
        j = sq(rx0, ly - 1),
        k = sq(rx0 + 1, ly);
      if (i >= 0 && j >= 0 && k >= 0) {
        const dx = (j % W) - (i % W),
          dy = ((j / W) | 0) - ((i / W) | 0),
          x = Math.min(i % W, k % W),
          y = Math.min((i / W) | 0, (k / W) | 0),
          n = 2 * st;
        let foot = -1;
        for (let q = 1; q <= n; q++)
          for (const c of [0, 1]) {
            const p = at(x + dx * q + (dy ? c : 0), y + dy * q + (dx ? c : 0));
            if (p < 0 || S.l[p]) continue;
            const h = Math.round(PT - (2 * st * q) / n);
            if (e[p] > h && q < 3 && e[p] === PT) {
              S.c[p] |= C_ROAD;
              continue;
            }
            e[p] = h;
            t[p] = DIRT;
            S.r[p] = 0;
            S.f[p] = 0;
            S.c[p] |= C_ROAD;
            K.push(p);
            foot = p;
          }
        if (foot >= 0) markRoute(route(foot, rimGoal(RG), sd + 636), 32);
        const g0 = sq(gx, Math.round(rift(gx)) - 4);
        if (g0 >= 0)
          markRoute(
            route(i, q => q === g0 || (S.c[q] & C_ROAD && S.f[q] === F_WOOD), sd + 745),
            32
          );
      }
    }
    const sd2 = o;
    const [tx, ty] = C.at(wx + sd2 * (wardW - 3.2), yf + 3.4),
      [ox, oy] = C.at(0, 0),
      [qx, qy] = C.at(0, 1);
    loneTower(tx, ty, 12, CW_, Math.round(qx - ox), Math.round(qy - oy));
    for (let q = 0; q < 30; q++) {
      const X = Math.round(wx - sd2 * (wardW - 5) + (r() - 0.5) * 3) - 2,
        Y = yf + 3 + Math.floor(r() * 3);
      let ok = 1;
      const cs = [];
      for (let b = -1; b < 4 && ok; b++)
        for (let a = -1; a < 5; a++) {
          const i = sq(X + a, Y + b);
          if (i < 0 || e[i] !== PT || S.f[i] || S.c[i] & C_PATH || S.hw[i] || S.vw[((i / W) | 0) * (W + 1) + (i % W)]) {
            ok = 0;
            break;
          }
          if (a >= 0 && b >= 0 && a < 4 && b < 3) cs.push(i);
        }
      if (!ok) continue;
      const xs = cs.map(i => i % W),
        ys = cs.map(i => (i / W) | 0);
      bAddG({
        k: 'cottage',
        x0: Math.min(...xs),
        y0: Math.min(...ys),
        x1: Math.max(...xs),
        y1: Math.max(...ys),
        door: (gs + 2) % 4,
        sd: (r() * 1e6) | 0
      });
      break;
    }
    for (const ty of ['C', 'Y', 'X', 'B', 'X'])
      for (let q = 0; q < 14; q++) {
        const [x, y] = C.at(wx + (r() - 0.5) * wardW * 1.5, wardY - 1 - r() * (wardL - 3)),
          i = at(x | 0, y | 0);
        if (i < 0 || e[i] !== PT || S.f[i] || S.c[i] & C_PATH || !sFree(x, y, ty === 'C' ? 1 : 0.6)) continue;
        put({x, y, t: ty, s: 0.85, a: r() * 6.283});
        break;
      }
  }
  goatPath(RG, sd, C);
};
