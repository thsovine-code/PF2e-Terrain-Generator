// ===== Painterly pass =====
// Cast shadows: for points on a grid of SG a square, look toward the sun across the height map; ground that rises above the sun line casts shadow. Blurred for soft edges.
// ===== One shadow map for everything =====
// Occluders on a grid of SG points a square: solid ground (with rock walls, boulders, bushes, logs, stumps and walls raised) plus floating
// canopies (trees, dead trees, shrubs). Rays toward the sun give one soft, consistent shadow, drawn as a single multiply overlay.
const TRF = 0.8, // a tree canopy's radius in squares, for a tree of size 1
  SG = 4; // shadow samples along a square's side
// The bare ground on the shadow grid (F.v), kept between calls: only the squares within four of a change are worked out again
// (the light blur reaches two squares, the blend between squares one, a cave wall's outline one).
function occGround() {
  const F = occGround,
    G = SG,
    GW = W * G,
    GH = H * G,
    {e, t} = S;
  let x0 = 0,
    y0 = 0,
    x1 = W - 1,
    y1 = H - 1;
  if (F.v && F.w === W && F.h === H) {
    x0 = W;
    y0 = H;
    x1 = -1;
    y1 = -1;
    for (let i = 0; i < W * H; i++)
      if (e[i] !== F.e[i] || t[i] !== F.tr[i]) {
        const x = i % W,
          y = (i / W) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    if (x1 < 0) return F.v;
    x0 = Math.max(0, x0 - 4);
    y0 = Math.max(0, y0 - 4);
    x1 = Math.min(W - 1, x1 + 4);
    y1 = Math.min(H - 1, y1 + 4);
  } else F.v = new Float32Array(GW * GH);
  F.w = W;
  F.h = H;
  F.e = e.slice();
  F.tr = t.slice();
  const hs = F.v;
  // Terrain height follows gentle slopes smoothly (bilinear over a lightly blurred field) but stays sharp at cliffs and rock walls.
  const f = epBlur(2),
    fx = (x, y, i) => {
      const j = cl(y, 0, H - 1) * W + cl(x, 0, W - 1);
      return Math.abs(e[j] - e[i]) < CLF && t[j] !== ROCK ? f[j] : f[i];
    };
  // cave walls cast from their curved outline (wallPx), not from whole squares
  const wn = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (t[y * W + x] === ROCK)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx,
              Y = y + dy;
            if (X >= 0 && Y >= 0 && X < W && Y < H) wn[Y * W + X] = 1;
          }
  for (let gy = y0 * G; gy < (y1 + 1) * G; gy++)
    for (let gx = x0 * G; gx < (x1 + 1) * G; gx++) {
      const x = (gx / G) | 0,
        y = (gy / G) | 0,
        i = y * W + x;
      if (wn[i]) {
        const su = (gx + 0.5) / G,
          sv = (gy + 0.5) / G;
        if (wallPx(su, sv)) {
          const j = t[i] === ROCK ? i : wallPick(su, sv, true);
          hs[gy * GW + gx] = e[j >= 0 ? j : i] + 6;
          continue;
        }
        if (t[i] === ROCK) {
          const j = wallPick(su, sv, false);
          hs[gy * GW + gx] = e[j >= 0 ? j : i];
          continue;
        }
      } else if (t[i] === ROCK) {
        hs[gy * GW + gx] = e[i] + 6;
        continue;
      }
      const u = (gx + 0.5) / G - 0.5,
        v = (gy + 0.5) / G - 0.5,
        x0 = Math.floor(u),
        y0 = Math.floor(v),
        a = u - x0,
        b = v - y0;
      hs[gy * GW + gx] =
        (fx(x0, y0, i) * (1 - a) + fx(x0 + 1, y0, i) * a) * (1 - b) +
        (fx(x0, y0 + 1, i) * (1 - a) + fx(x0 + 1, y0 + 1, i) * a) * b;
    }
  return hs;
}
function occluders() {
  const G = SG,
    GW = W * G,
    GH = H * G,
    hs = occGround().slice(),
    cb = new Float32Array(GW * GH),
    ct = new Float32Array(GW * GH),
    cd = new Float32Array(GW * GH),
    {e, r} = S;
  const hsT = hs.slice();
  woOcc(G, GW, GH, hs, hsT);
  for (let gy = 0; gy < GH; gy++)
    for (let gx = 0; gx < GW; gx++) {
      const i = ((gy / G) | 0) * W + ((gx / G) | 0);
      if (r[i] === R_BUSH) hs[gy * GW + gx] += 0.6;
    }
  const disc = (x, y, R, f) => {
      for (let gy = Math.max(0, Math.floor((y - R) * G)); gy <= Math.min(GH - 1, Math.floor((y + R) * G)); gy++)
        for (let gx = Math.max(0, Math.floor((x - R) * G)); gx <= Math.min(GW - 1, Math.floor((x + R) * G)); gx++) {
          const dx = (gx + 0.5) / G - x,
            dy = (gy + 0.5) / G - y;
          if (dx * dx + dy * dy <= R * R) f(gy * GW + gx);
        }
    },
    ground = (x, y) => e[cl(y | 0, 0, H - 1) * W + cl(x | 0, 0, W - 1)],
    solid = (x, y, R, add) => {
      const g0 = ground(x, y);
      disc(x, y, R, k => {
        hs[k] = Math.max(hs[k], g0 + add);
      });
    },
    canopy = (x, y, R, lo, hi, dn) => {
      const g0 = ground(x, y);
      disc(x, y, R, k => {
        if (cd[k] === 0) {
          cb[k] = g0 + lo;
          ct[k] = g0 + hi;
        } else {
          cb[k] = Math.min(cb[k], g0 + lo);
          ct[k] = Math.max(ct[k], g0 + hi);
        }
        cd[k] = Math.max(cd[k], dn);
      });
    };
  for (const p of PR) {
    if (isCamp(p)) campOcc(p, solid);
    else if (p.t === 't') canopy(p.x, p.y, p.s * TRF * 0.95, 0.45, 1.35, 1);
    else if (p.t === 'k') canopy(p.x, p.y, p.s * 0.5, 0.6, 2.4, 0.45);
    else if (p.t === 'h') canopy(p.x, p.y, p.s * 0.36, 0, 0.7, 0.5);
    else if (p.t === 'r') solid(p.x, p.y, p.s * 0.22, 1.3);
    else if (p.t === 'b') solid(p.x, p.y, p.s * 0.33, 0.7);
    else if (p.t === 's') solid(p.x, p.y, p.s * 0.24, 0.4);
    else if (p.t === 'l') {
      const x1 = p.x1 === undefined ? p.x + 1.5 : p.x1,
        y1 = p.y1 === undefined ? p.y : p.y1,
        L = Math.hypot(x1 - p.x, y1 - p.y),
        n = Math.max(2, Math.ceil(L * 3));
      for (let k = 0; k <= n; k++) solid(p.x + ((x1 - p.x) * k) / n, p.y + ((y1 - p.y) * k) / n, 0.17 * p.s, 0.9);
    }
  }
  const wall = (gx0, gy0, gx1, gy1, add) => {
    for (let gy = Math.max(0, gy0); gy <= Math.min(GH - 1, gy1); gy++)
      for (let gx = Math.max(0, gx0); gx <= Math.min(GW - 1, gx1); gx++) {
        const k = gy * GW + gx,
          i = ((gy / G) | 0) * W + ((gx / G) | 0);
        hs[k] = Math.max(hs[k], e[i] + add);
      }
  };
  for (let y = 0; y <= H; y++)
    for (let x = 0; x < W; x++) {
      const v = S.hw[y * W + x];
      if (v && !(v & (W_DOOR | W_BROKEN | W_FENCE))) wall(x * G, y * G - 1, x * G + G - 1, y * G, 4);
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x <= W; x++) {
      const v = S.vw[y * (W + 1) + x];
      if (v && !(v & (W_DOOR | W_BROKEN | W_FENCE))) wall(x * G - 1, y * G, x * G, y * G + G - 1, 4);
    }
  roofOcc(G, GW, GH, hs, e);
  return {G, GW, GH, hs, hsT, cb, ct, cd};
}
function propHash() {
  let h = 0;
  for (const p of PR)
    h =
      (h * 31 +
        Math.round(p.x * 97) +
        Math.round(p.y * 89) * 7 +
        Math.round(p.s * 50) +
        p.t.charCodeAt(0) * 13 +
        (p.x1 !== undefined ? Math.round(p.x1 * 7 + p.y1 * 11) : 0) +
        (p.a ? Math.round(p.a * 100) * 3 : 0)) |
      0;
  return h;
}
function castShadow(lx, ly, csh, csl) {
  const F = castShadow,
    {e, t} = S;
  let h = propHash() ^ roofHash();
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] * 3 + t[i] + S.r[i] * 5 + 9) | 0;
  for (let i = 0; i < S.hw.length; i++) if (S.hw[i]) h = (h * 31 + i + S.hw[i]) | 0;
  for (let i = 0; i < S.vw.length; i++) if (S.vw[i]) h = (h * 37 + i + S.vw[i]) | 0;
  const sty = Math.round(+$('#sty').value * 4),
    light = [W, H, lx.toFixed(3), ly.toFixed(3), csl, csh > 0, sty].join(),
    key = [h, light, WOG ? WOG.key : ''].join('|');
  if (F.k === key || paced(F, 60)) return F.v;
  const O = occluders(),
    {G, GW, GH, hs, hsT, cb, ct, cd} = O,
    N = GW * GH,
    all = [0, 0, GW, GH],
    rise = sun().rise;
  let mx = -99,
    mn = 99;
  for (let k = 0; k < N; k++) {
    if (hs[k] > mx) mx = hs[k];
    if (hs[k] < mn) mn = hs[k];
    if (cd[k] > 0 && ct[k] > mx) mx = ct[k];
  }
  // Areas are boxes of shadow samples [x0,y0,x1,y1). After an edit under the same light, only what the change can reach is worked
  // out again: aw for the ambient occlusion, rw for the rays, pw for the finished shadows. Anything else starts from nothing.
  const grow = (b, m) => [Math.max(0, b[0] - m), Math.max(0, b[1] - m), Math.min(GW, b[2] + m), Math.min(GH, b[3] + m)],
    n1 = 6 + 2 * sty,
    pm = Math.max(6, n1);
  let aw = all,
    rw = all,
    pw = all;
  if (F.O && F.light === light) {
    const o = F.O;
    let x0 = GW,
      y0 = GH,
      x1 = -1,
      y1 = -1;
    for (let gy = 0; gy < GH; gy++)
      for (let gx = 0, k = gy * GW; gx < GW; gx++, k++)
        if (hs[k] !== o.hs[k] || hsT[k] !== o.hsT[k] || cd[k] !== o.cd[k] || cb[k] !== o.cb[k] || ct[k] !== o.ct[k]) {
          if (gx < x0) x0 = gx;
          if (gx > x1) x1 = gx;
          if (gy < y0) y0 = gy;
          y1 = gy;
        }
    if (x1 < 0) {
      F.k = key;
      F.O = O;
      built(F);
      return F.v;
    }
    const ch = [x0, y0, x1 + 1, y1 + 1];
    aw = grow(ch, 2 * G + 2);
    // a ray looks at most this far toward the sun, so a change shows that far on the side away from it
    const far = Math.min(14, (Math.max(mx, F.mx) - Math.min(mn, F.mn)) / rise + 0.5) * G + 1,
      dx = -lx * far,
      dy = -ly * far;
    rw = grow(
      [
        Math.floor(Math.min(ch[0], ch[0] + dx)),
        Math.floor(Math.min(ch[1], ch[1] + dy)),
        Math.ceil(Math.max(ch[2], ch[2] + dx)),
        Math.ceil(Math.max(ch[3], ch[3] + dy))
      ],
      1
    );
    pw = grow(rw, pm);
  } else {
    F.v = new Float32Array(N);
    F.ao = new Float32Array(N);
    F.raw = [0, 1, 2, 3].map(() => new Float32Array(N));
  }
  F.O = O;
  F.light = light;
  F.mx = mx;
  F.mn = mn;
  const cut = (A, b) => {
      const w = b[2] - b[0],
        o = new Float32Array(w * (b[3] - b[1]));
      for (let y = b[1]; y < b[3]; y++) o.set(A.subarray(y * GW + b[0], y * GW + b[2]), (y - b[1]) * w);
      return o;
    },
    // copy the part b of o, which covers the box c, into A
    put = (A, b, o, c) => {
      const w = c[2] - c[0];
      for (let y = b[1]; y < b[3]; y++) {
        const k = (y - c[1]) * w - c[0];
        A.set(o.subarray(k + b[0], k + b[2]), y * GW + b[0]);
      }
    };
  // (rows are walked in memory order, and the ends of a row apart from its middle, which is what makes these quick)
  const blur = (A, w, h, n) => {
      const T = new Float32Array(w * h),
        e = w - 1;
      for (let it = 0; it < n; it++) {
        for (let y = 0; y < h; y++) {
          const o = y * w;
          T[o] = (A[o] + 2 * A[o] + A[o + 1]) / 4;
          for (let k = o + 1; k < o + e; k++) T[k] = (A[k - 1] + 2 * A[k] + A[k + 1]) / 4;
          T[o + e] = (A[o + e - 1] + 2 * A[o + e] + A[o + e]) / 4;
        }
        for (let y = 0; y < h; y++) {
          const o = y * w,
            u = y > 0 ? -w : 0,
            d = y < h - 1 ? w : 0;
          for (let k = o; k < o + w; k++) A[k] = (T[k + u] + 2 * T[k] + T[k + d]) / 4;
        }
      }
    },
    box = (A, w, h, r, n) => {
      const T = new Float32Array(w * h),
        q = 1 / (2 * r + 1),
        c = new Float64Array(w);
      for (let it = 0; it < n; it++) {
        for (let y = 0; y < h; y++) {
          const o = y * w;
          let a = 0;
          for (let x = -r; x <= r; x++) a += A[o + cl(x, 0, w - 1)];
          for (let x = 0; x < w; x++) {
            T[o + x] = a * q;
            a += A[o + Math.min(w - 1, x + r + 1)] - A[o + Math.max(0, x - r)];
          }
        }
        c.fill(0);
        for (let y = -r; y <= r; y++) {
          const o = cl(y, 0, h - 1) * w;
          for (let x = 0; x < w; x++) c[x] += T[o + x];
        }
        for (let y = 0; y < h; y++) {
          const o = y * w,
            i = Math.min(h - 1, y + r + 1) * w,
            j = Math.max(0, y - r) * w;
          for (let x = 0; x < w; x++) {
            A[o + x] = c[x] * q;
            c[x] += T[i + x] - T[j + x];
          }
        }
      }
    },
    sm = (a, b, v) => {
      const u = cl((v - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    };
  // Ambient occlusion: how far each spot sits below the average height of its surroundings (hollows, cliff feet, around rocks, walls and tree crowns). Independent of the sun.
  {
    const b = grow(aw, 2 * G + 2),
      w = b[2] - b[0],
      h = b[3] - b[1],
      Ha = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = (y + b[1]) * GW + x + b[0];
        let v = hs[k];
        if (cd[k] > 0) {
          const m = hsT[k] + cd[k] * ((cb[k] + ct[k]) / 2 - hsT[k]);
          if (m > v) v = m;
        }
        Ha[y * w + x] = v;
      }
    const B = Ha.slice();
    box(B, w, h, G, 2);
    const AO = new Float32Array(w * h);
    for (let k = 0; k < w * h; k++) AO[k] = Math.min(0.55, Math.max(0, (B[k] - Ha[k]) * 0.24));
    blur(AO, w, h, 2);
    put(F.ao, aw, AO, b);
  }
  if (csh > 0) {
    const [CS, CO, DT, DO] = F.raw;
    for (let gy = rw[1]; gy < rw[3]; gy++)
      for (let gx = rw[0]; gx < rw[2]; gx++) {
        const k0 = gy * GW + gx,
          px = (gx + 0.5) / G,
          py = (gy + 0.5) / G,
          h0 = hs[k0];
        if (h0 >= mx) {
          CS[k0] = CO[k0] = DT[k0] = DO[k0] = 0;
          continue;
        }
        const maxD = Math.min(14, (mx - h0) / rise + 0.5);
        let ex = 0,
          eo = 0,
          dt = 0,
          dO = 0;
        // ex: shadow from the ground itself (softened below); eo: shadow from trees, rocks, logs and walls (kept crisp)
        for (let d = 0.15; d < maxD; d += 0.12 + d * 0.08) {
          const qx = px + lx * d,
            qy = py + ly * d;
          if (qx < 0 || qy < 0 || qx >= W || qy >= H) break;
          const k = ((qy * G) | 0) * GW + ((qx * G) | 0),
            hr = h0 + rise * d,
            v = hsT[k] - hr;
          if (v > ex) {
            ex = v;
            dt = d;
          }
          if (hs[k] > hsT[k]) {
            const vo = hs[k] - hr;
            if (vo > eo) {
              eo = vo;
              dO = d;
            }
          }
          if (cd[k] > 0 && hr >= cb[k] && hr <= ct[k]) {
            const q = 1.2 * cd[k];
            if (q > eo) {
              eo = q;
              dO = d;
            }
          }
          if (ex >= 1.2) break;
        }
        // skylight fills a shadow back in with distance from what casts it: darkest at the foot of a wall or cliff, fading out across the ground below
        CS[k0] = Math.min(1, ex / 1.2) * (1 - 0.62 * sm(0.4, 5, dt));
        CO[k0] = Math.min(1, eo / 1.2) * (1 - 0.4 * sm(0.3, 3.5, dO));
        DT[k0] = dt;
        DO[k0] = dO;
      }
    // Penumbra widens with distance from the caster: a crisp and a soft version are mixed by the (shadow-weighted) occluder distance.
    const b = grow(pw, pm),
      w = b[2] - b[0],
      h = b[3] - b[1],
      n = w * h,
      pen = (A, D, n0, n1, d0, d1) => {
        const sh = A.slice(),
          so = A.slice(),
          wd = new Float32Array(n),
          ww = A.slice();
        for (let k = 0; k < n; k++) wd[k] = A[k] * D[k];
        blur(sh, w, h, n0);
        blur(so, w, h, n1);
        box(wd, w, h, 3, 2);
        box(ww, w, h, 3, 2);
        for (let k = 0; k < n; k++) {
          const w = sm(d0, d1, wd[k] / Math.max(ww[k], 1e-3));
          A[k] = sh[k] + (so[k] - sh[k]) * w;
        }
        return A;
      };
    const cs = pen(cut(CS, b), cut(DT, b), 2 + sty, n1, 0.6, 4.5),
      co = pen(cut(CO, b), cut(DO, b), 1, 5, 0.3, 2.4);
    for (let k = 0; k < n; k++) if (co[k] > cs[k]) cs[k] = co[k];
    put(F.v, pw, cs, b);
  }
  // F.ver counts the updates and F.box is the area the last one touched, so the shadow image below can follow with just that part
  F.ver = (F.ver || 0) + 1;
  F.box = [Math.min(aw[0], pw[0]), Math.min(aw[1], pw[1]), Math.max(aw[2], pw[2]), Math.max(aw[3], pw[3])];
  F.k = key;
  built(F);
  return F.v;
}
// Multiply image (white = no shadow); the blue-grey tint matches the old baked ground shadows.
function shadowImg() {
  const F = shadowImg,
    csh = +$('#csh').value * sun().cf,
    LA = (+$('#la').value * Math.PI) / 180,
    CS = castShadow(Math.cos(LA), Math.sin(LA), csh, +$('#csl').value),
    AO = castShadow.ao,
    aos = +$('#aos').value,
    tod = $('#tod').value,
    ver = castShadow.ver,
    key = csh + '|' + th.k + '|' + aos + '|' + tod;
  if (F.cs === CS && F.ver === ver && F.key === key) return F.c;
  const GW = W * SG,
    GH = H * SG,
    part = F.cs === CS && F.key === key && F.ver === ver - 1,
    [bx, by, bx1, by1] = part ? castShadow.box : [0, 0, GW, GH],
    w = bx1 - bx,
    h = by1 - by;
  if (!F.c) F.c = document.createElement('canvas');
  if (!part) {
    F.c.width = GW;
    F.c.height = GH;
  }
  const x = F.c.getContext('2d'),
    im = x.createImageData(w, h),
    d = im.data,
    // Shadow tint: warm-neutral blue-grey by day, cooler and bluer at dusk and night.
    // By day the tint comes from the theme's shade paint (meadow keeps the original blue-grey), so shadows match the shading on props.
    tw = (th.snow
      ? {d: [0.27, 0.24, 0.16], k: [0.34, 0.27, 0.07], n: [0.29, 0.22, 0.04]}
      : {
          d: th.shd ? [1, 3, 5].map(j => 0.62 * (1 - parseInt(th.shd.slice(j, j + 2), 16) / 255)) : [0.46, 0.39, 0.26],
          k: [0.54, 0.43, 0.08],
          n: [0.46, 0.35, 0.04]
        })[tod] || [0.46, 0.39, 0.26],
    aw = [0.5, 0.46, 0.36];
  for (let y = 0; y < h; y++)
    for (let i = 0; i < w; i++) {
      const k = (y + by) * GW + bx + i,
        sv = Math.min(1, CS[k] * csh * 1.15),
        a = AO ? AO[k] * aos : 0,
        o = (y * w + i) * 4;
      d[o] = 255 * (1 - tw[0] * sv) * (1 - aw[0] * a);
      d[o + 1] = 255 * (1 - tw[1] * sv) * (1 - aw[1] * a);
      d[o + 2] = 255 * (1 - tw[2] * sv) * (1 - aw[2] * a);
      d[o + 3] = 255;
    }
  x.putImageData(im, bx, by);
  F.cs = CS;
  F.ver = ver;
  F.key = key;
  return F.c;
}
function drawShadows(c, z, ox, oy, x0, y0, x1, y1) {
  if (+$('#csh').value <= 0 && +$('#aos').value <= 0) return;
  const im = shadowImg();
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(
    im,
    x0 * SG,
    y0 * SG,
    (x1 - x0) * SG,
    (y1 - y0) * SG,
    ox + x0 * z,
    oy + y0 * z,
    (x1 - x0) * z,
    (y1 - y0) * z
  );
  c.restore();
}
function chamfer(D, w, h) {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      let v = D[k];
      if (x > 0) v = Math.min(v, D[k - 1] + 1);
      if (y > 0) {
        v = Math.min(v, D[k - w] + 1);
        if (x > 0) v = Math.min(v, D[k - w - 1] + 1.414);
        if (x < w - 1) v = Math.min(v, D[k - w + 1] + 1.414);
      }
      D[k] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const k = y * w + x;
      let v = D[k];
      if (x < w - 1) v = Math.min(v, D[k + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, D[k + w] + 1);
        if (x < w - 1) v = Math.min(v, D[k + w + 1] + 1.414);
        if (x > 0) v = Math.min(v, D[k + w - 1] + 1.414);
      }
      D[k] = v;
    }
}
// Ink and pooling: every ground pixel records its terrain/biome class and shown level; a distance transform from class borders gives ink lines (fixed width in map units) and watercolour pooling.
function groundInk(o, X0, Y0, X1, Y1) {
  const ink = o.ink,
    pn = o.pnt;
  if (ink <= 0 && pn <= 0) return;
  const P = o.P,
    w = W * P,
    h = H * P,
    wI = Math.max(0.8, P * 0.05),
    pd = P * 0.3,
    M = Math.ceil(Math.max(wI, pd)) + 2,
    ax = Math.max(0, X0 - M),
    ay = Math.max(0, Y0 - M),
    bx = Math.min(w, X1 + M),
    by = Math.min(h, Y1 + M),
    ww = bx - ax,
    hh = by - ay,
    D1 = new Float32Array(ww * hh),
    D2 = new Float32Array(ww * hh),
    cls = o.cls,
    lv = o.lv,
    BIG = 1e9;
  let D3 = null,
    D4 = null;
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < ww; x++) {
      const gi = (ay + y) * w + ax + x,
        c0 = cls[gi],
        l0 = lv[gi];
      let b1 = false,
        b2 = false;
      // b4: the edge of a cave wall (class 4x) or chasm (5x) gets a heavier ink line, following its curved outline
      let b3 = false,
        b4 = false;
      const KD = c => {
          const q = c & 56;
          return q === 32 ? 1 : q === 40 ? 2 : 0;
        },
        w0 = KD(c0),
        ck = g2 => {
          const c2 = cls[g2];
          if (c2 !== c0) {
            if (KD(c2) !== w0) b4 = true;
            if ((c2 & 63) === (c0 & 63)) return;
            if ((c2 | c0) & 64) b3 = true;
            else b1 = true;
          } else if (lv[g2] !== l0) b2 = true;
        };
      if (x + 1 < ww) ck(gi + 1);
      if (y + 1 < hh) ck(gi + w);
      if (x > 0) ck(gi - 1);
      if (y > 0) ck(gi - w);
      D1[y * ww + x] = b1 ? 0 : BIG;
      D2[y * ww + x] = b2 ? 0 : BIG;
      if (b3) {
        if (!D3) {
          D3 = new Float32Array(ww * hh).fill(BIG);
        }
        D3[y * ww + x] = 0;
      }
      if (b4) {
        if (!D4) {
          D4 = new Float32Array(ww * hh).fill(BIG);
        }
        D4[y * ww + x] = 0;
      }
    }
  chamfer(D1, ww, hh);
  chamfer(D2, ww, hh);
  if (D3) chamfer(D3, ww, hh);
  if (D4) chamfer(D4, ww, hh);
  const d = o.img.data,
    IC = o.inkC;
  for (let y = Y0; y < Y1; y++)
    for (let x = X0; x < X1; x++) {
      const k = (y - ay) * ww + (x - ax),
        d1 = D1[k],
        d2 = D2[k],
        d3 = D3 ? D3[k] : BIG,
        d4 = D4 ? D4[k] : BIG;
      if (d1 > pd && d2 > wI && d3 > pd && d4 > wI * 1.7) continue;
      const i1 = Math.max(
          ink * (1 - sm(wI * 0.5, wI, d1)),
          ink * 0.2 * (1 - sm(wI * 0.3, wI * 0.8, d3)),
          ink * (1 - sm(wI * 0.9, wI * 1.7, d4))
        ),
        i2 = ink * 0.32 * (1 - sm(wI * 0.4, wI * 0.8, d2)),
        po = pn * 0.14 * Math.max(Math.pow(Math.max(0, 1 - d1 / pd), 2), 0.5 * Math.pow(Math.max(0, 1 - d3 / pd), 2)),
        k2 = Math.max(i1, i2) * 0.68,
        o4 = (y * w + x) * 4,
        m = 1 - po;
      // ink a little softer than full strength, and tinted a fifth of the way toward the colour it lies on
      let r = d[o4] * m,
        g = d[o4 + 1] * m,
        b = d[o4 + 2] * m;
      r += (IC[0] + (r - IC[0]) * 0.2 - r) * k2;
      g += (IC[1] + (g - IC[1]) * 0.2 - g) * k2;
      b += (IC[2] + (b - IC[2]) * 0.2 - b) * k2;
      d[o4] = r;
      d[o4 + 1] = g;
      d[o4 + 2] = b;
    }
}
// Slope strokes: short downhill ink strokes on sloping ground (not next to cliffs), cached per tile in map units.
function formGeo() {
  const F = formGeo,
    {e, t} = S;
  let h = 0;
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] * 3 + t[i] + S.f[i] * 7 + 9) | 0;
  const key = h + ':' + W + 'x' + H;
  if (F.k === key) return F.v;
  if (paced(F, 300)) return F.v;
  const f = epBlur(4),
    TS = 16,
    TW = Math.ceil(W / TS),
    tiles = new Map(),
    fv = (x, y) => f[cl(y, 0, H - 1) * W + cl(x, 0, W - 1)];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (t[i] > STONE || S.f[i]) continue;
      const gx = (fv(x + 1, y) - fv(x - 1, y)) / 2,
        gy = (fv(x, y + 1) - fv(x, y - 1)) / 2,
        m = Math.hypot(gx, gy);
      if (m < 0.22) continue;
      let cf = false;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && Math.abs(e[ny * W + nx] - e[i]) >= CLF) {
          cf = true;
          break;
        }
      }
      if (cf) continue;
      const n = Math.min(4, Math.round(m * 3.2)),
        ux = -gx / m,
        uy = -gy / m,
        k = Math.floor(y / TS) * TW + Math.floor(x / TS);
      let P = tiles.get(k);
      if (!P) {
        P = new Path2D();
        tiles.set(k, P);
      }
      for (let j = 0; j < n; j++) {
        const px = x + 0.15 + 0.7 * hash(x, y, 880 + j),
          py = y + 0.15 + 0.7 * hash(x, y, 890 + j),
          L = 0.18 + 0.22 * hash(x, y, 900 + j),
          cu = (hash(x, y, 910 + j) - 0.5) * 0.12;
        P.moveTo(px, py);
        P.quadraticCurveTo(px + ux * L * 0.5 - uy * cu, py + uy * L * 0.5 + ux * cu, px + ux * L, py + uy * L);
      }
    }
  F.k = key;
  F.v = {tiles, TW, TS};
  built(F);
  return F.v;
}
function drawForm(c, z, ox, oy, x0, y0, x1, y1) {
  const ink = +$('#ink').value;
  if (ink <= 0 || z < 8) return;
  const {tiles, TW, TS} = formGeo();
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.3 * ink;
  c.lineWidth = Math.max(0.7, z * 0.014) / z;
  for (const P of tilesIn({tiles, TW, TS}, x0, y0, x1, y1)) c.stroke(P);
  c.restore();
}
// Paper grain over the finished map, anchored to the map, made once from the ground detail tile.
function paperPat() {
  const F = paperPat;
  if (F.v !== undefined) return F.v;
  try {
    const DT = detailTile(),
      N = 512,
      c0 = document.createElement('canvas');
    c0.width = c0.height = N;
    const x = c0.getContext('2d'),
      im = x.createImageData(N, N),
      d = im.data;
    for (let i = 0; i < N * N; i++) {
      const v = 128 + (DT.b[i] - 0.5) * 46 + (DT.a[i] - 0.5) * 24 + (hash(i % N, (i / N) | 0, 991) - 0.5) * 22,
        o = i * 4;
      d[o] = d[o + 1] = d[o + 2] = v;
      d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const P = x.createPattern(c0, 'repeat');
    P.setTransform(new DOMMatrix().rotate(-17).scale(1 / 32));
    return (F.v = P);
  } catch (_) {
    return (F.v = null);
  }
}
// Pigment granulation: fine dark grains that settle into the paper, clumped densely in some patches and sparse in others.
// Multiplied over ground and props alike, so both read as paint on the same sheet. Tiles seamlessly (noise lattice wraps at the tile edge).
function granPat() {
  const F = granPat;
  if (F.v !== undefined) return F.v;
  try {
    const N = 512,
      c0 = document.createElement('canvas');
    c0.width = c0.height = N;
    const x = c0.getContext('2d'),
      im = x.createImageData(N, N),
      d = im.data,
      vw = (u, v, s, P) => {
        const xi = Math.floor(u),
          yi = Math.floor(v),
          fx = u - xi,
          fy = v - yi,
          a_ = fx * fx * (3 - 2 * fx),
          b_ = fy * fy * (3 - 2 * fy),
          m = q => ((q % P) + P) % P,
          a = hash(m(xi), m(yi), s),
          b = hash(m(xi + 1), m(yi), s),
          c = hash(m(xi), m(yi + 1), s),
          e = hash(m(xi + 1), m(yi + 1), s);
        return a + (b - a) * a_ + (c - a) * b_ + (a - b - c + e) * a_ * b_;
      };
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const dn = sm(0.38, 0.82, vw(i / 64, j / 64, 1201, 8) * 0.6 + vw(i / 16, j / 16, 1203, 32) * 0.4),
          gr = Math.max(0, hash(i, j, 1207) - 0.5) / 0.5,
          v = 255 * (1 - dn * (0.6 * gr * gr + 0.1)),
          o = (j * N + i) * 4;
        d[o] = v;
        d[o + 1] = v * 0.99;
        d[o + 2] = v * 0.97;
        d[o + 3] = 255;
      }
    x.putImageData(im, 0, 0);
    const c1 = document.createElement('canvas');
    c1.width = c1.height = N;
    const x1 = c1.getContext('2d');
    x1.filter = 'blur(0.45px)';
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) x1.drawImage(c0, dx, dy);
    const P = x1.createPattern(c1, 'repeat');
    P.setTransform(new DOMMatrix().rotate(23).scale(1 / 32));
    return (F.v = P);
  } catch (_) {
    return (F.v = null);
  }
}
function drawPaper(c, z, ox, oy, x0, y0, x1, y1) {
  const pn = +$('#pnt').value;
  if (pn <= 0) return;
  const pat = paperPat(),
    gp = granPat();
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  if (pat) {
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = 0.45 * pn;
    c.fillStyle = pat;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  if (gp) {
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.6 * pn;
    c.fillStyle = gp;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  c.restore();
}
// Cave walls bend organically instead of following the squares: a smoothed wall mask (bilinear over square centres) plus slow noise decides wall or floor
// at any point. In a wall square the edge sits mostly inside the wall (floor squares stay clear) and wall corners round off; a floor square only takes
// wall in tight corners. The ground passes (CPU and GPU), ink, cast shadows and wall hatching all use this same test. Keep the GLSL wallF in step.
const WALL_IN = 0.63,
  WALL_OUT = 0.86; // noise spans ±.36, so a square with wall all round (mask 1) never opens a hole
// K is the terrain: 4 rock wall, 5 chasm (chasms use their own noise, so a wall beside a chasm doesn't wiggle in step with it).
function wallF(u, v, K) {
  K = K || 4;
  const gx = u - 0.5,
    gy = v - 0.5,
    cx = Math.floor(gx),
    cy = Math.floor(gy),
    tx = gx - cx,
    ty = gy - cy,
    t = S.t,
    s = K === 5 ? 2411 : 2401;
  let f = 0;
  for (let k = 0; k < 4; k++) {
    const X = cl(cx + (k & 1), 0, W - 1),
      Y = cl(cy + (k >> 1), 0, H - 1);
    if (t[Y * W + X] === K) f += (k & 1 ? tx : 1 - tx) * (k >> 1 ? ty : 1 - ty);
  }
  wallF.f0 = f; // the mask before noise: 1 means all four surrounding squares are K, so no edge is within half a square
  return f + (vn(u * 1.1, v * 1.1, s) - 0.5) * 0.5 + (vn(u * 2.9, v * 2.9, s + 1) - 0.5) * 0.22;
}
// the nearest (largest-weight) square of terrain K, or floor/water square, among the four whose centres surround the point
function wallPick(u, v, wall, K) {
  K = K || 4;
  const gx = u - 0.5,
    gy = v - 0.5,
    cx = Math.floor(gx),
    cy = Math.floor(gy),
    tx = gx - cx,
    ty = gy - cy,
    t = S.t;
  let bw = -1,
    bj = -1;
  for (let k = 0; k < 4; k++) {
    const X = cl(cx + (k & 1), 0, W - 1),
      Y = cl(cy + (k >> 1), 0, H - 1),
      j = Y * W + X,
      wk = (k & 1 ? tx : 1 - tx) * (k >> 1 ? ty : 1 - ty);
    if ((wall ? t[j] === K : t[j] <= WATER || (K === 5 && t[j] === ROCK)) && wk > bw) {
      bw = wk;
      bj = j;
    }
  }
  return bj;
} // a chasm may give its edge to a wall beside it
// the plain mask (no noise) blurred over about a third of a square: its contours are round, not square, so a fade measured with it shows no blocks
function wallB(u, v, K) {
  const t = S.t;
  let s = 0;
  for (const [ox, oy] of [
    [-0.35, -0.35],
    [0.35, -0.35],
    [-0.35, 0.35],
    [0.35, 0.35]
  ]) {
    const gx = u + ox - 0.5,
      gy = v + oy - 0.5,
      cx = Math.floor(gx),
      cy = Math.floor(gy),
      tx = gx - cx,
      ty = gy - cy;
    for (let k = 0; k < 4; k++) {
      const X = cl(cx + (k & 1), 0, W - 1),
        Y = cl(cy + (k >> 1), 0, H - 1);
      if (t[Y * W + X] === K) s += (k & 1 ? tx : 1 - tx) * (k >> 1 ? ty : 1 - ty);
    }
  }
  return s / 4;
}
function wallPx(u, v, K) {
  K = K || 4;
  const i = cl(Math.floor(v), 0, H - 1) * W + cl(Math.floor(u), 0, W - 1),
    f = wallF(u, v, K);
  return S.t[i] === K ? f > WALL_IN : f > WALL_OUT;
}
function groundFill(o, x0, y0, x1, y1) {
  const {P, SH, AO, L, L2, WD, FB, nw, ww, cf, WK, SW} = o,
    r9 = new Float32Array(9),
    j9 = new Int32Array(9),
    d = o.img.data,
    w = W * P,
    CW = W + 1,
    {e, t, b} = S,
    RT = new Float32Array(192),
    BKC = new Float32Array(24),
    TK = new Float32Array(8),
    HI = [],
    TKK = [],
    n9 = new Float32Array(9),
    inv = 1 / P,
    DT = detailTile(),
    DM = 511,
    STYv = o.sty,
    TR = STYv < 0.999,
    fineA = sm(9, 22, P),
    cw = Math.max(0.05, 2.4 / P),
    cwA = 0.05 / cw,
    dcs = Math.cos(0.41) * 32,
    dsn = Math.sin(0.41) * 32,
    LXg = o.lx,
    LYg = o.ly,
    LKg = o.SC,
    TW = Math.pow(1 - STYv, 0.6),
    wd = 0.05 + 0.25 * Math.pow(STYv, 1.5),
    PNg = o.pnt,
    cls = o.cls,
    lv = o.lv,
    WS = o.WS;
  for (let q = 0; q < 8; q++) {
    const T = TB(q);
    if (!T) continue;
    TK[q] = T.tk || 0.05;
    HI[q] = T.hi || WHT;
    TKK[q] = T.snow ? 's' : T.kind;
    BKC.set(
      [1, 3, 5].map(j => parseInt(T.bank.slice(j, j + 2), 16)),
      q * 3
    );
    for (let a = 0; a < 8; a++) RT.set(rgbT(T, a), (q * 8 + a) * 3);
  }
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = y * W + x,
        oa = t[i],
        ob = b[i],
        ei = e[i],
        k00 = y * CW + x,
        k10 = k00 + 1,
        k01 = k00 + CW,
        k11 = k01 + 1,
        NW = nw[i],
        WW = ww[i],
        CF = cf[i];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const jj = cl(y + dy, 0, H - 1) * W + cl(x + dx, 0, W - 1),
            v = e[jj],
            q = (dy + 1) * 3 + dx + 1;
          n9[q] = Math.abs(v - ei) < CLF ? v : ei;
          r9[q] = v;
          j9[q] = jj;
        }
      let FLAT = true,
        gFx = 0,
        gFy = 0;
      for (let q = 0; q < 9; q++)
        if (n9[q] !== ei) {
          FLAT = false;
          break;
        }
      const isRd = j => (S.c[j] & C_ROAD && (t[j] === DIRT || t[j] === STONE) ? 1 : 0),
        rdI = isRd(i);
      let RE = false;
      if (oa <= STONE)
        for (let q = 0; q < 9; q++) {
          const j = j9[q];
          if (t[j] <= STONE && Math.abs(e[j] - ei) < CLF && isRd(j) !== rdI) {
            RE = true;
            break;
          }
        }
      let WN = false,
        CN = false;
      for (let q = 0; q < 9; q++) {
        const tq = t[j9[q]];
        if (tq === ROCK) WN = true;
        else if (tq === CHASM) CN = true;
      }
      const fieldAt = (uu, vv) => {
        const rx = cl(uu - x - 0.5, -0.999, 0.999),
          ry_ = cl(vv - y - 0.5, -0.999, 0.999),
          cx_ = Math.floor(rx),
          cy_ = Math.floor(ry_),
          ttx = rx - cx_,
          tty = ry_ - cy_,
          p0 = (cy_ + 1) * 3 + cx_ + 1,
          p1 = p0 + 3,
          hl = (n9[p0] * (1 - ttx) + n9[p0 + 1] * ttx) * (1 - tty) + (n9[p1] * (1 - ttx) + n9[p1 + 1] * ttx) * tty,
          gu = cl(uu, 0, W - 1e-3),
          gv = cl(vv, 0, H - 1e-3),
          ci = Math.floor(gu),
          cj = Math.floor(gv),
          fu = gu - ci,
          fv = gv - cj,
          k0 = cj * CW + ci,
          fs = (FB[k0] * (1 - fu) + FB[k0 + 1] * fu) * (1 - fv) + (FB[k0 + CW] * (1 - fu) + FB[k0 + CW + 1] * fu) * fv;
        if (Math.abs(fs - hl) < 0.3) {
          gFx = (FB[k0 + 1] - FB[k0]) * (1 - fv) + (FB[k0 + CW + 1] - FB[k0 + CW]) * fv;
          gFy = (FB[k0 + CW] - FB[k0]) * (1 - fu) + (FB[k0 + CW + 1] - FB[k0 + 1]) * fu;
        } else {
          gFx = (n9[p0 + 1] - n9[p0]) * (1 - tty) + (n9[p1 + 1] - n9[p1]) * tty;
          gFy = (n9[p1] - n9[p0]) * (1 - ttx) + (n9[p1 + 1] - n9[p0 + 1]) * ttx;
        }
        return hl + cl(fs - hl, -0.3, 0.3);
      };
      for (let py = 0; py < P; py++) {
        const fy = (py + 0.5) * inv,
          v = y + fy,
          gyy = fy - 0.5,
          ry = gyy < 0 ? 0 : 1,
          ty = gyy < 0 ? gyy + 1 : gyy,
          sL = SH[k00] + (SH[k01] - SH[k00]) * fy,
          sR = SH[k10] + (SH[k11] - SH[k10]) * fy,
          aL = AO[k00] + (AO[k01] - AO[k00]) * fy,
          aR = AO[k10] + (AO[k11] - AO[k10]) * fy,
          lL = L[k00] + (L[k01] - L[k00]) * fy,
          lR = L[k10] + (L[k11] - L[k10]) * fy,
          mL = L2[k00] + (L2[k01] - L2[k00]) * fy,
          mR = L2[k10] + (L2[k11] - L2[k10]) * fy,
          dL = WD[k00] + (WD[k01] - WD[k00]) * fy,
          dR = WD[k10] + (WD[k11] - WD[k10]) * fy,
          wsL = WS[k00] + (WS[k01] - WS[k00]) * fy,
          wsR = WS[k10] + (WS[k11] - WS[k10]) * fy,
          Y = y * P + py,
          row = Y * w;
        for (let px = 0; px < P; px++) {
          const fx = (px + 0.5) * inv,
            u = x + fx;
          let a = oa,
            bb = ob,
            src = i;
          if (NW) {
            gcmPick(o, u, v);
            a = GPK_A;
            bb = GPK_B;
            src = GPK_S;
          } // ground borders and hand painting, from the class map (09b-ground-art)
          // road edges: a smoothed, noisy road mask (rounded like the water edge) decides road or verge, so roads don't follow the squares
          if (RE) {
            const gx = u - 0.5,
              gy = v - 0.5,
              cx = Math.floor(gx),
              cy = Math.floor(gy);
            let tx = gx - cx,
              ty = gy - cy;
            let rv = 0,
              bR = -1,
              bN = -1,
              wR = -1,
              wN = -1;
            for (let k = 0; k < 4; k++) {
              const X = cl(cx + (k & 1), 0, W - 1),
                Y = cl(cy + (k >> 1), 0, H - 1),
                j = Y * W + X,
                wk = (k & 1 ? tx : 1 - tx) * (k >> 1 ? ty : 1 - ty),
                ok = t[j] <= STONE && Math.abs(e[j] - ei) < CLF,
                r = ok ? isRd(j) : rdI;
              rv += r * wk;
              if (ok) {
                if (r) {
                  if (wk > wR) {
                    wR = wk;
                    bR = j;
                  }
                } else if (wk > wN) {
                  wN = wk;
                  bN = j;
                }
              }
            }
            rv += (vn(u * 0.9, v * 0.9, 2301) - 0.5) * 0.75 + (vn(u * 2.6, v * 2.6, 2302) - 0.5) * 0.3;
            const pick = rv > 0.5 ? bR : bN;
            if (pick >= 0) {
              a = t[pick];
              bb = b[pick];
              src = pick;
            }
          }
          let sw = -1,
            wvv = 0;
          if (CF && oa <= STONE) {
            const gx2 = fx - 0.5,
              gy2 = fy - 0.5,
              cx2 = gx2 < 0 ? 0 : 1,
              ry2 = gy2 < 0 ? 0 : 1;
            let tx2 = gx2 < 0 ? gx2 + 1 : gx2,
              ty2 = gy2 < 0 ? gy2 + 1 : gy2;
            tx2 = tx2 * tx2 * (3 - 2 * tx2);
            ty2 = ty2 * ty2 * (3 - 2 * ty2);
            const q0 = ry2 * 3 + cx2,
              q1 = q0 + 3,
              Hh = (r9[q0] * (1 - tx2) + r9[q0 + 1] * tx2) * (1 - ty2) + (r9[q1] * (1 - tx2) + r9[q1 + 1] * tx2) * ty2;
            let best = 4,
              bd = Math.abs(ei - Hh);
            for (const q of [q0, q0 + 1, q1, q1 + 1]) {
              const dd = Math.abs(r9[q] - Hh);
              if (dd < bd - 1e-6) {
                bd = dd;
                best = q;
              }
            }
            if (best !== 4) {
              const j = j9[best];
              if (t[j] <= STONE && Math.abs(e[j] - ei) >= CLF) {
                a = t[j];
                bb = b[j];
                sw = j;
                src = j;
              }
            }
          }
          if (WW) {
            wvv = waterF(u, v);
            if (wvv > 0.5) a = WATER;
            else if (oa === WATER) {
              let bd = 9;
              for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                  if (!dx && !dy) continue;
                  const X2 = x + dx,
                    Y2 = y + dy;
                  if (X2 < 0 || Y2 < 0 || X2 >= W || Y2 >= H) continue;
                  const j = Y2 * W + X2;
                  if (t[j] > STONE || Math.abs(e[j] - ei) >= CLF) continue;
                  const ddx = Math.max(X2 - u, 0, u - X2 - 1),
                    ddy = Math.max(Y2 - v, 0, v - Y2 - 1),
                    dd = ddx * ddx + ddy * ddy;
                  if (dd < bd) {
                    bd = dd;
                    sw = j;
                  }
                }
              if (sw >= 0) {
                a = t[sw];
                bb = b[sw];
                src = sw;
              }
            }
          }
          // cave walls bend organically (see wallF): wall squares give up their rim to the nearest floor square, tight floor corners take a little wall,
          // and the floor darkens toward the wall foot along the same curved edge
          let wsh = 0;
          if (WN) {
            const wf = wallF(u, v);
            if (oa === ROCK) {
              if (wf < WALL_IN) {
                const p = wallPick(u, v, false);
                if (p >= 0) {
                  a = t[p];
                  bb = b[p];
                  src = p;
                  sw = p;
                }
                wsh = sm(0.32, WALL_IN, wf);
              }
            } else if (wf > WALL_OUT) {
              const p = wallPick(u, v, true);
              if (p >= 0) {
                a = ROCK;
                bb = b[p];
                src = p;
              }
            } else wsh = sm(0.32, WALL_IN, wf);
          }
          // chasms bend the same way (their own noise); crf is how far inside the chasm edge this point is, for the lit rim
          let crf = 9;
          if (CN && a === oa) {
            const cf = wallF(u, v, 5);
            // rim depth: the noisy mask near the edge, easing to the plain mask deeper in (where noise alone would leave rim blotches)
            if (oa === CHASM) {
              if (cf < WALL_IN) {
                const p = wallPick(u, v, false, 5);
                if (p >= 0) {
                  a = t[p];
                  bb = b[p];
                  src = p;
                  sw = p;
                }
              } else {
                const n = cf - wallF.f0,
                  fs = wallB(u, v, 5);
                crf = fs - WALL_IN + n * (1 - sm(0.7, 1, fs));
              }
            } else if (oa !== ROCK && cf > WALL_OUT) {
              const p = wallPick(u, v, true, 5);
              if (p >= 0) {
                a = CHASM;
                bb = b[p];
                src = p;
                crf = cf - WALL_IN;
              }
            }
          }
          const ri = (bb * 8 + a) * 3;
          let r = RT[ri],
            g = RT[ri + 1],
            c = RT[ri + 2],
            ec = ei,
            tsh = 0;
          if (a <= STONE) {
            const Lv = lL + (lR - lL) * fx;
            if (a === GRASS) {
              const dry = sm(0.6, 0.85, Lv) * 0.38,
                di = (bb * 8 + 1) * 3,
                lu = 1 - 0.08 * sm(0.5, 0.15, Lv);
              r += (RT[di] - r) * dry;
              g += (RT[di + 1] - g) * dry;
              c += (RT[di + 2] - c) * dry;
              r *= lu;
              g *= lu;
              c *= lu;
            } else if (a === DIRT) {
              const sv = sm(0.62, 0.88, Lv) * 0.22,
                si = (bb * 8 + 2) * 3;
              r += (RT[si] - r) * sv;
              g += (RT[si + 1] - g) * sv;
              c += (RT[si + 2] - c) * sv;
            }
            const vv = 1 + (mL + (mR - mL) * fx - 0.5) * 0.18;
            r *= vv;
            g *= vv;
            c *= vv;
            const tu = u * dcs - v * dsn + 137.5,
              tw = u * dsn + v * dcs + 291.3,
              X0 = Math.floor(tu),
              Y0 = Math.floor(tw),
              ax = tu - X0,
              ay = tw - Y0,
              i00 = (Y0 & DM) * 512 + (X0 & DM),
              i10 = (Y0 & DM) * 512 + ((X0 + 1) & DM),
              i01 = ((Y0 + 1) & DM) * 512 + (X0 & DM),
              i11 = ((Y0 + 1) & DM) * 512 + ((X0 + 1) & DM);
            const nA = bil4(DT.a, i00, i10, i01, i11, ax, ay),
              nB = bil4(DT.b, i00, i10, i01, i11, ax, ay);
            {
              let dv = 1 + (nA - 0.5) * 0.12 + (nB - 0.5) * 0.1 * fineA;
              const tkk = TKK[bb];
              if (a === GRASS) {
                if (tkk === 'd') dv *= 1 + 0.06 * Math.sin((u * 0.6 - v * 0.8) * 7 + nA * 8);
                else if (tkk === 's') dv *= 1 + 0.04 * Math.sin((u * 0.8 + v * 0.3) * 9 + nA * 6);
                else dv *= 1 + 0.07 * (0.5 - bil4(DT.f, i00, i10, i01, i11, ax, ay));
              } else {
                const wE = bil4(DT.e, i00, i10, i01, i11, ax, ay),
                  seam = 1 - sm(0, cw, wE);
                if (a === DIRT) {
                  dv *= 1 - 0.22 * cwA * seam * sm(0.42, 0.55, nA);
                  if (nB > 0.8) dv *= 1 + 0.12 * fineA * sm(0.8, 0.9, nB);
                } else {
                  const ni = ay < 0.5 ? (ax < 0.5 ? i00 : i10) : ax < 0.5 ? i01 : i11;
                  dv *=
                    (1 + (DT.i[ni] - 0.5) * 0.18) *
                    (1 + (1 - bil4(DT.f, i00, i10, i01, i11, ax, ay)) * 0.05) *
                    (1 - 0.3 * cwA * seam);
                }
              }
              r *= dv;
              g *= dv;
              c *= dv;
            }
            if (sw >= 0) ec = e[sw];
            else {
              const gxx = fx - 0.5,
                cx = gxx < 0 ? 0 : 1,
                tx = gxx < 0 ? gxx + 1 : gxx,
                q0 = ry * 3 + cx,
                q1 = q0 + 3;
              ec = (n9[q0] * (1 - tx) + n9[q0 + 1] * tx) * (1 - ty) + (n9[q1] * (1 - tx) + n9[q1 + 1] * tx) * ty;
              if (ec > ei + 1) ec = ei + 1;
              else if (ec < ei - 1) ec = ei - 1;
              if (TR) {
                if (FLAT) ec = ec * (1 - TW) + ei * TW;
                else {
                  const nz = (nA - 0.5) * 0.3 + (nB - 0.5) * 0.05,
                    _m = mzAt(u, v, o.MZ),
                    mdx = MDX,
                    mdy = MDY,
                    h = fieldAt(u + mdx, v + mdy) + nz,
                    hq = terr(h, wd);
                  let liq = 0;
                  {
                    const dq = terrD(h, wd);
                    if (dq) liq = -dq * (gFx * LXg + gFy * LYg);
                  }
                  const hq2 = terr(fieldAt(u + mdx + LXg * 0.22, v + mdy + LYg * 0.22) + nz, wd);
                  tsh = (cl(liq * 0.035, -0.3, 0.22) - cl(hq2 - hq, 0, 1) * 0.24) * LKg * TW;
                  ec = ec * (1 - TW) + hq * TW;
                }
              }
            }
          }
          // walls: height tint blended across squares, so a curved wall on uneven ground doesn't show square blocks; chasms are holes and take no height tint
          if (a === CHASM) ec = 0;
          else if (a >= ROCK) {
            const gxx = fx - 0.5,
              cx = gxx < 0 ? 0 : 1,
              tx = gxx < 0 ? gxx + 1 : gxx,
              q0 = ry * 3 + cx,
              q1 = q0 + 3;
            ec = (n9[q0] * (1 - tx) + n9[q0 + 1] * tx) * (1 - ty) + (n9[q1] * (1 - tx) + n9[q1 + 1] * tx) * ty;
          }
          const ed = ec - (o.eMd || 0),
            tk = ed > 0 ? 0.18 * (1 - Math.exp((-ed * TK[bb] * 0.6) / 0.18)) : Math.min(0.3, -ed * 0.05),
            tg = ed > 0 ? HI[bb] : BLK;
          r += (tg[0] - r) * tk;
          g += (tg[1] - g) * tk;
          c += (tg[2] - c) * tk;
          const X = x * P + px;
          if (a <= STONE) {
            if (WW && wvv > 0.2) {
              const kb = sm(0.22, 0.44, wvv) * 0.62,
                q3 = bb * 3;
              r += (BKC[q3] - r) * kb;
              g += (BKC[q3 + 1] - g) * kb;
              c += (BKC[q3 + 2] - c) * kb;
            }
            const sh = cl((sL + (sR - sL) * fx) * (1 - 0.6 * TW) + tsh, -0.6, 0.45);
            if (sh > 0) {
              r += (255 - r) * sh;
              g += (255 - g) * sh;
              c += (255 - c) * sh;
            } else {
              r *= 1 + sh;
              g *= 1 + sh;
              c *= 1 + sh;
            }
            const gn =
              (1 - (aL + (aR - aL) * fx)) *
              (WW ? 1 - 0.1 * sm(0.42, 0.5, wvv) : 1) *
              (1 + ((((Math.imul(X, 73856093) ^ Math.imul(Y, 19349663)) >>> 0) % 997) / 997 - 0.5) * 0.06);
            r *= gn;
            g *= gn;
            c *= gn;
          } else if (a === WATER) {
            // water: from the shallows over the middle depths to the deep, mottled from the detail tile; keep the GPU pass in step
            const shv = WW ? sm(0.45, 0.75, wvv) : 1,
              dp = (dL + (dR - dL) * fx) * (0.3 + 0.7 * shv),
              murk = WK[i] === 1,
              big = WK[i] === 2,
              tu = u * dcs - v * dsn + 137.5,
              tw = u * dsn + v * dcs + 291.3,
              X0 = Math.floor(tu),
              Y0 = Math.floor(tw),
              ax = tu - X0,
              ay = tw - Y0,
              i00 = (Y0 & DM) * 512 + (X0 & DM),
              i10 = (Y0 & DM) * 512 + ((X0 + 1) & DM),
              i01 = ((Y0 + 1) & DM) * 512 + (X0 & DM),
              i11 = ((Y0 + 1) & DM) * 512 + ((X0 + 1) & DM),
              wA = bil4(DT.a, i00, i10, i01, i11, ax, ay),
              t1 = sm(0.3, big ? 4.2 : 2.8, dp),
              t2 = sm(big ? 3.6 : 2.2, big ? 10 : 7, dp),
              mv = 1 + (wA - 0.5) * (murk ? 0.2 : 0.14);
            let sr, sg, sb, mr, mg, mb, dr, dg, db;
            if (TKK[bb] === 's') {
              sr = r + (206 - r) * 0.5;
              sg = g + (232 - g) * 0.5;
              sb = c + (240 - c) * 0.5;
              mr = r;
              mg = g;
              mb = c;
              dr = r * 0.55;
              dg = g * 0.72;
              db = c * 0.86;
            } else if (murk) {
              sr = r + (78 - r) * 0.7;
              sg = g + (112 - g) * 0.7;
              sb = c + (92 - c) * 0.7;
              mr = r + (36 - r) * 0.8;
              mg = g + (80 - g) * 0.8;
              mb = c + (76 - c) * 0.8;
              dr = r + (14 - r) * 0.82;
              dg = g + (46 - g) * 0.82;
              db = c + (54 - c) * 0.82;
            } else if (big) {
              sr = r + (122 - r) * 0.68;
              sg = g + (214 - g) * 0.68;
              sb = c + (200 - c) * 0.68;
              mr = r * 0.86;
              mg = g * 0.98;
              mb = c * 1.02;
              dr = r * 0.34;
              dg = g * 0.54;
              db = c * 0.74;
            } else {
              sr = r + (150 - r) * 0.5;
              sg = g + (205 - g) * 0.5;
              sb = c + (190 - c) * 0.5;
              mr = r * 0.86;
              mg = g * 0.94;
              mb = c * 0.98;
              dr = r * 0.42;
              dg = g * 0.6;
              db = c * 0.78;
            }
            sr += (mr - sr) * t1;
            sg += (mg - sg) * t1;
            sb += (mb - sb) * t1;
            r = (sr + (dr - sr) * t2) * mv;
            g = (sg + (dg - sg) * t2) * mv;
            c = (sb + (db - sb) * t2) * mv;
            // light wavering on the bottom of the shallows
            if (!murk && t1 < 1) {
              const k =
                (1 - sm(0, 0.16, bil4(DT.e, i00, i10, i01, i11, ax, ay))) *
                (1 - t1) *
                sm(0.3, 1, dp) *
                (big ? 0.3 : 0.16) *
                fineA;
              r += (255 - r) * k;
              g += (255 - g) * k;
              c += (255 - c) * k;
            }
            // swell on open water: long broken lines, along the shore near land and across the wind further out, each with a shade behind it
            if (big && dp > 0.9) {
              const p0 = k00 * 4,
                p1 = k10 * 4,
                p2 = k01 * 4,
                p3 = k11 * 4,
                m0 = (1 - fx) * (1 - fy),
                m1 = fx * (1 - fy),
                m2 = (1 - fx) * fy,
                m3 = fx * fy,
                gt = SW[p0 + 2] * m0 + SW[p1 + 2] * m1 + SW[p2 + 2] * m2 + SW[p3 + 2] * m3;
              if (gt > 0.01) {
                let k = 0,
                  dk = 0;
                if (dp < 7) {
                  let q = SW[p0] * m0 + SW[p1] * m1 + SW[p2] * m2 + SW[p3] * m3;
                  q -= Math.floor(q);
                  if (q > 0.3 && q < 0.86) {
                    const A1 = (dp < 1.7 ? sm(0.9, 1.7, dp) : 1) * (1 - sm(4.5, 7, dp)),
                      m = sm(0.52, 0.6, q);
                    k = (sm(0.3, 0.52, q) - m) * A1;
                    dk = (m - sm(0.6, 0.86, q)) * A1;
                  }
                }
                if (dp > 4.5) {
                  let q = SW[p0 + 1] * m0 + SW[p1 + 1] * m1 + SW[p2 + 1] * m2 + SW[p3 + 1] * m3;
                  q -= Math.floor(q);
                  if (q > 0.36 && q < 0.76) {
                    const B1 = sm(4.5, 7.5, dp),
                      m = sm(0.5, 0.56, q);
                    k = Math.max(k, (sm(0.36, 0.5, q) - m) * B1);
                    dk = Math.max(dk, (m - sm(0.56, 0.76, q)) * B1);
                  }
                }
                k *= gt * 0.22;
                dk = 1 - 0.1 * gt * dk;
                r = (r + (232 - r) * k) * dk;
                g = (g + (246 - g) * k) * dk;
                c = (c + (248 - c) * k) * dk;
              }
            }
            if (WW) {
              const s2 = (1 - sm(0.5, 0.72, wvv)) * (murk ? 0.55 : 0.42),
                q3 = bb * 3,
                bk = murk ? 0.7 : 1;
              r += (BKC[q3] * bk - r) * s2;
              g += (BKC[q3 + 1] * bk - g) * s2;
              c += (BKC[q3 + 2] * bk - c) * s2;
            }
          }
          if (wsh > 0 && a <= WATER) {
            const k = 1 - 0.26 * wsh;
            r *= k;
            g *= k;
            c *= k;
          }
          // chasm rim: lit rock just inside the edge, fading into the dark over about half a square
          if (a === CHASM && crf < 0.45) {
            const k = 0.55 * (1 - sm(0, 0.45, crf)),
              lv = o.chs === 2;
            r += ((lv ? 150 : 120) - r) * k;
            g += ((lv ? 88 : 105) - g) * k;
            c += ((lv ? 62 : 95) - c) * k;
          }
          // chasm style (Look ▸ Chasms): a sea of cloud with soft billows, or lava (glowing pools between dark crust), filling in
          // from the lit rim; 0 leaves the dark drop
          if (a === CHASM && o.chs) {
            const n1 = vn(u * 0.45, v * 0.45, 4411),
              k = sm(0.04, 0.45, crf);
            let tr, tg2, tb;
            if (o.chs === 1) {
              // billows: big soft heaps lit on top, blue-grey in the hollows between them
              const n2 = vn(u * 1.3 + n1 * 1.5, v * 1.3, 4412),
                n3 = vn(u * 3.1, v * 3.1, 4413),
                bl = sm(0.25, 0.85, n1 * 0.65 + n2 * 0.35),
                f = 158 + 82 * bl + 12 * n3,
                cool = 1 - bl;
              tr = f + 8 - 14 * cool;
              tg2 = f + 4 - 6 * cool;
              tb = f - 2 + 8 * cool;
            } else {
              // a dark crust broken into plates (cells of the detail tile, about a square and a half wide, bent a little), the cracks
              // between them glowing wider where it is hot, finer ones across the plates, and molten pools where the crust has gone
              const n2 = vn(u * 1.1, v * 1.1, 4412),
                wu = u + (n2 - 0.5) * 0.7,
                wv = v + (vn(u * 1.1, v * 1.1, 4413) - 0.5) * 0.7,
                LS = (q, a) => {
                  const X = (wu * 0.8 - wv * 0.6) * q + 91.5,
                    Y = (wu * 0.6 + wv * 0.8) * q + 47.5,
                    X0 = Math.floor(X),
                    Y0 = Math.floor(Y);
                  return bil4(
                    a,
                    (Y0 & DM) * 512 + (X0 & DM),
                    (Y0 & DM) * 512 + ((X0 + 1) & DM),
                    ((Y0 + 1) & DM) * 512 + (X0 & DM),
                    ((Y0 + 1) & DM) * 512 + ((X0 + 1) & DM),
                    X - X0,
                    Y - Y0
                  );
                },
                e1 = LS(10.5, DT.e),
                e2 = LS(27, DT.e),
                nb = LS(32, DT.a),
                heat = sm(0.3, 0.72, n1),
                w1 = 0.035 + 0.1 * heat,
                ck = Math.max(1 - sm(w1 * 0.5, w1 * 1.5, e1), (1 - sm(0.03, 0.1, e2)) * 0.6 * heat * heat),
                pl = sm(0.66, 0.74, n1 + (nb - 0.5) * 0.1),
                g2 = Math.max(ck, pl),
                em = Math.exp(-e1 * (9 - 5 * heat)) * (0.35 + 0.5 * heat),
                hm =
                  pl > ck
                    ? 0.35 + 0.75 * (vn(u * 1.7 + n2 * 1.5, v * 1.7, 4414) - 0.5) + 0.35 * nb
                    : ck * (0.35 + 0.65 * heat),
                cs = (0.72 + 0.4 * nb) * (0.86 + 0.28 * Math.min(1, e1 * 2.2)),
                cr = 50 * cs + 130 * em,
                cg = 39 * cs + 26 * em,
                cb = 38 * cs + 4 * em,
                H1 = cl(hm * 1.6, 0, 1),
                H2 = cl(hm * 1.8 - 0.9, 0, 1);
              tr = cr + (206 + 44 * H1 + 5 * H2 - cr) * g2;
              tg2 = cg + (52 + 78 * H1 + 92 * H2 - cg) * g2;
              tb = cb + (16 + 18 * H1 + 86 * H2 - cb) * g2;
            }
            r += (tr - r) * k;
            g += (tg2 - g) * k;
            c += (tb - c) * k;
          }
          if (PNg > 0) {
            const wv = (wsL + (wsR - wsL) * fx - 0.5) * PNg;
            r *= 1 + wv * 0.14;
            g *= 1 + wv * 0.04;
            c *= 1 - wv * 0.14;
          }
          const pi = row + X,
            o4 = pi * 4;
          cls[pi] = a * 8 + bb + ((a === DIRT || a === STONE) && S.c[src] & C_ROAD ? 64 : 0);
          lv[pi] = TR && TW > 0.7 && a <= STONE ? Math.round(ec) : 0;
          d[o4] = r;
          d[o4 + 1] = g;
          d[o4 + 2] = c;
          d[o4 + 3] = 255;
        }
      }
    }
}
