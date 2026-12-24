// ===== Natural vegetation =====
// Trees: species by biome; drawn in layers (all shadows, then all outlines, then all canopies) so touching trees merge into one canopy.
// p.sp fixes the species (an oasis's palms stand on green ground)
function treeSpecies(p) {
  if (p.sp) return p.sp;
  const bi = S.b[(p.y | 0) * W + (p.x | 0)],
    k = TB(bi).kind,
    h = hash(p.sd, 1, 77);
  return k === 's'
    ? 'c'
    : k === 'o'
      ? h < 0.8
        ? 'c'
        : 'd'
      : k === 'w'
        ? 'w'
        : k === 'd'
          ? 'p'
          : k === 'b'
            ? 'x'
            : k === 'm' && h < 0.15
              ? 'c'
              : 'd';
}
function treeArt(g, p, cx, cy, r, layer, sp, cs, lx, ly, TX, z, snow) {
  const rg = k => hash(p.sd, k, 5),
    dark = mixH(cs[0], th.ink, 0.78);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (sp === 'p') {
    const n = 7 + Math.floor(rg(1) * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + rg(2) * 6.283 + (rg(10 + k) - 0.5) * 0.4,
        L = r * (0.85 + 0.25 * rg(20 + k)),
        wd = r * 0.2,
        ca = Math.cos(a),
        sa = Math.sin(a),
        nx = -sa,
        ny = ca,
        ex = cx + ca * L,
        ey = cy + sa * L,
        mx = cx + ca * L * 0.5,
        my = cy + sa * L * 0.5;
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(mx + nx * wd, my + ny * wd, ex, ey);
      g.quadraticCurveTo(mx - nx * wd, my - ny * wd, cx, cy);
      g.closePath();
      if (layer === 1) {
        g.strokeStyle = dark;
        g.lineWidth = Math.max(1.5, r * 0.1);
        g.stroke();
      } else {
        g.fillStyle = mixH(cs[0], cs[1], cl(0.5 + 0.5 * (ca * lx + sa * ly), 0, 1));
        g.fill();
        g.strokeStyle = mixH(cs[0], '#000000', 0.3);
        g.lineWidth = Math.max(0.8, r * 0.03);
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(ex, ey);
        g.stroke();
        g.beginPath();
        for (let j = 1; j < 6; j++) {
          const t = j / 6,
            bx = cx + ca * L * t,
            by = cy + sa * L * t,
            w2 = wd * Math.sin(Math.PI * t) * 0.9;
          g.moveTo(bx, by);
          g.lineTo(bx + nx * w2 + ca * w2 * 0.4, by + ny * w2 + sa * w2 * 0.4);
          g.moveTo(bx, by);
          g.lineTo(bx - nx * w2 + ca * w2 * 0.4, by - ny * w2 + sa * w2 * 0.4);
        }
        g.lineWidth = Math.max(0.6, r * 0.015);
        g.stroke();
      }
    }
    if (layer === 2) {
      g.fillStyle = '#6b4a2a';
      g.beginPath();
      g.arc(cx, cy, r * 0.11, 0, 7);
      g.fill();
    }
    return;
  }
  if (sp === 'c') {
    const n = 15 + Math.floor(rg(1) * 5),
      rot = rg(2) * 6.283,
      star = (R, ri, ox, oy, ph) => {
        g.beginPath();
        for (let k = 0; k < n * 2; k++) {
          const a = rot + ph + (k / (n * 2)) * 6.283,
            rr = k % 2 ? ri : R * (0.94 + 0.1 * rg(30 + (k % 24)));
          const X = cx + ox + Math.cos(a) * rr,
            Y = cy + oy + Math.sin(a) * rr;
          k ? g.lineTo(X, Y) : g.moveTo(X, Y);
        }
        g.closePath();
      };
    if (layer === 1) {
      star(r * 1.06, r * 0.9, 0, 0, 0);
      g.fillStyle = dark;
      g.fill();
      return;
    }
    [
      [1, 0.84, 0, mixH(cs[0], '#000000', 0.12)],
      [0.76, 0.64, 0.07, cs[0]],
      [0.52, 0.44, 0.13, mixH(cs[0], cs[1], 0.55)],
      [0.28, 0.23, 0.18, cs[1]]
    ].forEach(([R, ri, of, col], k) => {
      star(r * R, r * ri, lx * r * of, ly * r * of, k * 0.33);
      g.fillStyle = col;
      g.fill();
    });
    if (snow) {
      g.fillStyle = 'rgba(255,255,255,.88)';
      for (let k = 0; k < 7; k++) {
        const a = rg(200 + k) * 6.283,
          d = r * (0.15 + 0.6 * rg(210 + k)),
          X = cx + Math.cos(a) * d + lx * r * 0.12,
          Y = cy + Math.sin(a) * d + ly * r * 0.12,
          rr = r * (0.06 + 0.08 * rg(220 + k));
        g.beginPath();
        g.ellipse(X, Y, rr * 1.4, rr, a, 0, 7);
        g.fill();
      }
    }
    return;
  }
  const n = sp === 'x' ? 5 : 7 + Math.floor(rg(4) * 3),
    lb = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283 + rg(3) * 6.283 + (rg(40 + k) - 0.5) * 0.6,
      d = r * (sp === 'x' ? 0.42 : 0.5) * (0.8 + 0.3 * rg(50 + k)),
      rl = r * (sp === 'x' ? 0.34 : 0.45) * (0.8 + 0.35 * rg(60 + k));
    lb.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, rl]);
  }
  lb.push([cx, cy, r * (sp === 'x' ? 0.42 : 0.55)]);
  const path = (grow, ox, oy, sc) => {
    const P = new Path2D();
    for (const [X, Y, R] of lb) {
      const rr = R * sc + grow;
      P.moveTo(X + ox + rr, Y + oy);
      P.arc(X + ox, Y + oy, rr, 0, 7);
    }
    return P;
  };
  if (layer === 1) {
    g.fillStyle = dark;
    g.fill(path(Math.max(1.2, r * 0.07), 0, 0, 1));
    g.strokeStyle = dark;
    g.lineWidth = Math.max(0.9, r * 0.045);
    g.beginPath();
    for (const [X, Y, R] of lb) {
      const m = Math.max(8, Math.round((R / r) * 26));
      for (let j = 0; j < m; j++) {
        const a = ((j + hash(p.sd, j + Math.round(X * 7), 31) * 0.6) / m) * 6.283,
          l = R * (1.04 + 0.12 * hash(p.sd, j, 32));
        g.moveTo(X + Math.cos(a) * R * 0.92, Y + Math.sin(a) * R * 0.92);
        g.lineTo(X + Math.cos(a + 0.06) * l, Y + Math.sin(a + 0.06) * l);
      }
    }
    g.stroke();
    return;
  }
  const body = path(0, 0, 0, 1);
  g.save();
  g.clip(body);
  g.fillStyle = cs[0];
  g.fillRect(cx - r * 1.4, cy - r * 1.4, r * 2.8, r * 2.8);
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fill(path(0, -lx * r * 0.22, -ly * r * 0.22, 0.75));
  g.strokeStyle = mixH(cs[0], cs[1], 0.35);
  g.lineWidth = Math.max(0.8, r * 0.04);
  g.beginPath();
  for (const [X, Y, R] of lb) {
    const m = Math.max(8, Math.round((R / r) * 24));
    for (let j = 0; j < m; j++) {
      const a = ((j + hash(p.sd, j, 33) * 0.7) / m) * 6.283;
      g.moveTo(X + Math.cos(a) * R * 0.78, Y + Math.sin(a) * R * 0.78);
      g.lineTo(X + Math.cos(a + 0.05) * R * 0.98, Y + Math.sin(a + 0.05) * R * 0.98);
    }
  }
  g.stroke();
  g.fillStyle = mixH(cs[0], cs[1], 0.55);
  g.fill(path(0, lx * r * 0.14, ly * r * 0.14, 0.72));
  g.fillStyle = cs[1];
  g.fill(path(0, lx * r * 0.25, ly * r * 0.25, 0.42));
  leafTex(g, cx, cy, r * 0.95, p.sd, z, cs, sp === 'x' ? TX * 0.6 : TX, lx, ly);
  if (snow) {
    g.fillStyle = 'rgba(246,250,253,.86)';
    g.fill(path(0, lx * r * 0.12, ly * r * 0.12, 0.8));
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.fill(path(0, lx * r * 0.3, ly * r * 0.3, 0.5));
    g.fillStyle = 'rgba(235,242,250,.75)';
    for (let k = 0; k < 9; k++) {
      const a = rg(300 + k) * 6.283,
        d = r * 0.75 * Math.sqrt(rg(310 + k)),
        rr = r * (0.05 + 0.07 * rg(320 + k));
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * d + lx * r * 0.1, cy + Math.sin(a) * d + ly * r * 0.1, rr * 1.3, rr, a, 0, 7);
      g.fill();
    }
  }
  if (sp === 'w') {
    g.strokeStyle = mixH(cs[1], '#ffffff', 0.15);
    g.globalAlpha = 0.55;
    g.lineWidth = Math.max(0.7, r * 0.025);
    g.beginPath();
    for (let k = 0; k < 28; k++) {
      const a = rg(100 + k) * 6.283,
        r0 = r * (0.3 + 0.3 * rg(130 + k)),
        r1 = r * (0.95 + 0.2 * rg(160 + k)),
        cu = (rg(190 + k) - 0.5) * 0.5;
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.quadraticCurveTo(
        cx + (Math.cos(a + cu) * (r0 + r1)) / 2,
        cy + (Math.sin(a + cu) * (r0 + r1)) / 2,
        cx + Math.cos(a) * r1,
        cy + Math.sin(a) * r1
      );
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  if (sp === 'x') {
    g.fillStyle = 'rgba(40,28,14,.4)';
    for (let k = 0; k < 4; k++) {
      const a = rg(240 + k) * 6.283,
        d = r * 0.45 * rg(250 + k);
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.13, r * 0.07, a, 0, 7);
      g.fill();
    }
  }
  g.restore();
}
// Watercolour finish for a cached prop sprite (Look > Watercolour), run once when the sprite is made. Modes:
// 'body' softens hard colour layers, pools pigment in a darker, cooler rim just inside the shape and shifts shading cool / highlights warm;
// 'ink' does the same but keeps the drawn outline crisp, and lets it fade out on the sunlit side; 'tone' only shifts shading and highlights;
// 'ol' (a tree's dark under-silhouette) breaks up and fades on the sunlit side, so canopies have lost edges where the light hits.
function wcBox(a, w, h, r) {
  const t = new Float32Array(a.length),
    q = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let s = 0;
    for (let x = -r; x <= r; x++) s += a[o + cl(x, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      t[o + x] = s / q;
      s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[cl(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      a[y * w + x] = s / q;
      s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x];
    }
  }
}
// While the on-screen view paints (WCD set by paint) sprites are queued and finished in idle time, then the view redraws once;
// exports and other off-screen draws finish any queued sprites first, so they never get unfinished ones.
let WCD = false;
const WCQ = [];
const SCTX = cv => cv.getContext('2d', {willReadFrequently: true});
function wcSprite(g, n, lx, ly, T, mode) {
  if (+$('#pnt').value <= 0 || n < 12) return;
  if (WCD) {
    WCQ.push([SPC.k, g, n, lx, ly, T, mode]);
    if (!wcSprite.t) wcSprite.t = setTimeout(wcRun, 0);
    return;
  }
  wcApply(g, n, lx, ly, T, mode);
}
function wcRun() {
  const t0 = performance.now();
  while (WCQ.length && performance.now() - t0 < 14) {
    const j = WCQ.shift();
    if (j[0] === SPC.k) wcApply(...j.slice(1));
  }
  if (WCQ.length) {
    wcSprite.t = setTimeout(wcRun, 0);
    return;
  }
  wcSprite.t = 0;
  render();
}
function wcFlush() {
  if (WCD || !WCQ.length) return;
  while (WCQ.length) {
    const j = WCQ.shift();
    if (j[0] === SPC.k) wcApply(...j.slice(1));
  }
}
function wcApply(g, n, lx, ly, T, mode) {
  const st = +$('#pnt').value;
  if (st <= 0 || n < 12) return;
  T = T || th;
  const im = g.getImageData(0, 0, n, n),
    d = im.data,
    N = n * n,
    c0 = n / 2,
    hx = h => [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)),
    SH = hx(T.shd || '#425f94'),
    LT = hx(T.lit || '#f4dc8c'),
    lum = (r, g2, b) => 0.3 * r + 0.59 * g2 + 0.11 * b,
    LS = lum(...SH),
    LL = lum(...LT),
    lit = (x, y) => {
      const dx = x - c0,
        dy = y - c0,
        m = Math.hypot(dx, dy) || 1;
      return (dx * lx + dy * ly) / m;
    };
  // noise from a small precomputed tile (7 noise cells across the sprite), much cheaper than value noise per pixel
  if (!wcSprite.nt) {
    const t = new Float32Array(4096);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) t[j * 64 + i] = vn((i * 7) / 64, (j * 7) / 64, 437);
    wcSprite.nt = t;
  }
  const NT = wcSprite.nt,
    ns = 64 / n,
    nz = (x, y) => NT[((y * ns) | 0) * 64 + ((x * ns) | 0)];
  if (mode === 'ol') {
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const o = (y * n + x) * 4;
        if (!d[o + 3]) continue;
        const f = sm(-0.1, 0.75, lit(x, y)) * (0.55 + 0.45 * nz(x, y));
        d[o + 3] *= 1 - 0.8 * st * f;
      }
    g.putImageData(im, 0, 0);
    return;
  }
  const A = new Float32Array(N),
    D = new Float32Array(N);
  let Lm = 0,
    Lc = 0;
  for (let i = 0; i < N; i++) {
    const a = d[i * 4 + 3] / 255;
    A[i] = a;
    D[i] = a > 0.5 ? 1e9 : 0;
    if (a > 0.5) {
      Lm += lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
      Lc++;
    }
  }
  if (!Lc) return;
  Lm /= Lc;
  const lw = Math.max(1, n * 0.02),
    wP = Math.max(1.5, n * 0.045),
    soft = mode !== 'tone';
  let R, G, B, AB;
  if (soft) {
    chamfer(D, n, n);
    R = new Float32Array(N);
    G = new Float32Array(N);
    B = new Float32Array(N);
    AB = A.slice();
    for (let i = 0; i < N; i++) {
      R[i] = d[i * 4] * A[i];
      G[i] = d[i * 4 + 1] * A[i];
      B[i] = d[i * 4 + 2] * A[i];
    }
    const rb = Math.max(1, Math.round(n * 0.03));
    for (const a of [R, G, B, AB]) wcBox(a, n, n, rb);
  }
  const src = mode === 'ink' ? d.slice() : null;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        o = i * 4;
      if (A[i] <= 0) continue;
      let r = d[o],
        gg = d[o + 1],
        b = d[o + 2];
      if (soft) {
        const di = D[i],
          ab = Math.max(AB[i], 1e-3),
          k = st * 0.6 * sm(lw, lw * 2.5, di);
        r += (R[i] / ab - r) * k;
        gg += (G[i] / ab - gg) * k;
        b += (B[i] / ab - b) * k;
        // the outline thins out on the sunlit side: edge pixels take the colour from just inside the shape
        if (mode === 'ink' && di < lw * 1.8) {
          const f = st * 0.75 * sm(0.05, 0.7, lit(x, y));
          if (f > 0) {
            const dx = x - c0,
              dy = y - c0,
              m = Math.hypot(dx, dy) || 1,
              sx = cl(Math.round(x - (dx / m) * lw * 2.6), 0, n - 1),
              sy = cl(Math.round(y - (dy / m) * lw * 2.6), 0, n - 1),
              q = (sy * n + sx) * 4;
            if (src[q + 3] > 128) {
              r += (src[q] - r) * f;
              gg += (src[q + 1] - gg) * f;
              b += (src[q + 2] - b) * f;
            }
          }
        }
      }
      const L = lum(r, gg, b),
        t = cl((L - Lm) / 55, -1, 1);
      if (t < 0) {
        const k = st * 0.38 * -t,
          s = L / LS;
        r += (Math.min(255, SH[0] * s) - r) * k;
        gg += (Math.min(255, SH[1] * s) - gg) * k;
        b += (Math.min(255, SH[2] * s) - b) * k;
      } else {
        const k = st * 0.3 * t,
          s = L / LL;
        r += (Math.min(255, LT[0] * s) - r) * k;
        gg += (Math.min(255, LT[1] * s) - gg) * k;
        b += (Math.min(255, LT[2] * s) - b) * k;
      }
      if (soft) {
        const di = D[i];
        if (di > 0) {
          const pk = st * 0.42 * (1 - sm(lw * 0.5, lw * 0.5 + wP, di)) * (0.6 + 0.8 * nz(x, y));
          if (pk > 0) {
            r *= 1 - pk * (1 - SH[0] / 255);
            gg *= 1 - pk * (1 - SH[1] / 255);
            b *= 1 - pk * (1 - SH[2] / 255);
          }
        }
      }
      d[o] = r;
      d[o + 1] = gg;
      d[o + 2] = b;
    }
  g.putImageData(im, 0, 0);
}
// Prop rotation (p.a, radians). Pooled sprites are drawn in the prop's own frame with the light turned to match, at one of 24 angle steps,
// then drawn rotated by the exact angle, so a turned rock or tree still has its lit side toward the sun.
const AQ = Math.PI / 12,
  aqOf = p => {
    const a = p.a || 0;
    return ((Math.round(a / AQ) % 24) + 24) % 24;
  },
  rotL = (lx, ly, a) => [lx * Math.cos(a) + ly * Math.sin(a), -lx * Math.sin(a) + ly * Math.cos(a)];
function drawSpr(c, cs, px, py, E2, a) {
  if (!a) {
    c.drawImage(cs, px - E2, py - E2, 2 * E2, 2 * E2);
    return;
  }
  c.save();
  c.translate(px, py);
  c.rotate(a);
  c.drawImage(cs, -E2, -E2, 2 * E2, 2 * E2);
  c.restore();
}
// Draws art(g,cx,cy,lx,ly) straight onto c, turned by the prop's angle (for sprites too big to cache).
function drawRot(c, p, px, py, lx, ly, art) {
  const a = p.a || 0;
  if (!a) return art(c, px, py, lx, ly);
  const [Lx, Ly] = rotL(lx, ly, a);
  c.save();
  c.translate(px, py);
  c.rotate(a);
  art(c, 0, 0, Lx, Ly);
  c.restore();
}
// One sprite per prop (camp props and logs, whose art is unique to each): replaced when the prop's art key or the look changes.
const PSP = new WeakMap();
function propSprite(p, key, make) {
  const e = PSP.get(p);
  if (e && e.k === key && e.s === SPC.k) return e.o;
  const o = make();
  if (o) PSP.set(p, {k: key, s: SPC.k, o});
  return o;
}
// Draws prop p from its sprite, n pixels for E pixels either side of it; art(g, x, y) draws it with its middle at x,y; T: its biome's look
function propPic(c, p, z, ox, oy, key, E, n, T, lx, ly, art) {
  const o = propSprite(p, key, () => {
    const s = document.createElement('canvas');
    s.width = s.height = Math.max(1, n);
    const g = SCTX(s);
    g.scale(n / (2 * E), n / (2 * E));
    art(g, E - p.x * z, E - p.y * z);
    wcSprite(g, n, lx, ly, T, 'ink');
    return {cs: s, Em: E / z};
  });
  drawSpr(c, o.cs, ox + p.x * z, oy + p.y * z, o.Em * z, 0);
}
function natTrees(c, z, ox, oy, trees, zq, TX, lx, ly, lk) {
  if (!trees.length) return;
  for (const layer of [1, 2])
    for (const p of trees) {
      const px = ox + p.x * z,
        py = oy + p.y * z,
        sp = treeSpecies(p),
        bi = S.b[(p.y | 0) * W + (p.x | 0)] || 0,
        T = TB(bi),
        cs =
          seasonOf(T) === 'f' && sp !== 'c' && sp !== 'p'
            ? AUT[Math.floor(hash(p.sd, 9, 3) * AUT.length)]
            : (PC[T.kind] || PC.m).tr,
        sea = seasonOf(T),
        snow = sea === 'w',
        {vi, sq, q} = pvar(p),
        aq = aqOf(p),
        key = 'T' + layer + sp + '|' + sq + '|' + vi + '|' + bi + sea + (sea === 'f' ? cs[0] : '') + '|' + aq;
      let o = SPC.m.get(key);
      if (!o) {
        const r = sq * z * TRF,
          E = r * 1.3 + 3,
          n = Math.ceil((2 * E * zq) / z);
        if (n > 1024) {
          drawRot(c, p, px, py, lx, ly, (g, X, Y, Lx, Ly) =>
            treeArt(g, q, X, Y, p.s * z * TRF, layer, sp, cs, Lx, Ly, TX, z, snow)
          );
          continue;
        }
        const [Lx, Ly] = rotL(lx, ly, aq * AQ),
          cv2 = document.createElement('canvas');
        cv2.width = cv2.height = Math.max(1, n);
        const g = SCTX(cv2);
        g.scale(n / (2 * E), n / (2 * E));
        treeArt(g, q, E, E, r, layer, sp, cs, Lx, Ly, TX, z, snow);
        wcSprite(g, n, Lx, Ly, T, layer === 1 ? 'ol' : 'body');
        o = {cs: cv2, Em: E / z};
        SPC.m.set(key, o);
      }
      drawSpr(c, o.cs, px, py, (o.Em * z * p.s) / sq, p.a || 0);
    }
}
// Look > Hide tree canopies: each tree is drawn as its trunk seen from above, with roots spreading over the ground (no roots
// for palms, broad buttress roots for swamp trees). Shadows from the canopy are kept, since they come from the shadow pass.
function trunkArt(g, p, cx, cy, r, lx, ly, T, winter, sp, pt) {
  // pt: 'r' roots only, 'd' the trunk disc only, else both
  const rg = k => hash(p.sd, k, 11),
    ink = th.ink,
    pw = POW(),
    wd = mixX(woodCol(T, winter), '#3e3024', 0.3),
    side = mixX(wd, '#000000', 0.35),
    lit = mixH(wd, '#ffffff', 0.16);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const roots = new Path2D(),
    nr = sp === 'p' ? 0 : (sp === 'w' ? 7 : 5) + Math.floor(rg(0) * 3),
    rl = sp === 'w' ? 1.9 : 1.25;
  for (let k = 0; k < nr; k++) {
    const a = ((k + rg(k + 1) * 0.7) / nr) * 6.283,
      dx = Math.cos(a),
      dy = Math.sin(a);
    limbPath(
      roots,
      cx + dx * r * 0.5,
      cy + dy * r * 0.5,
      dx,
      dy,
      r * rl * (0.55 + 0.5 * rg(k + 20)),
      r * (0.6 + 0.2 * rg(k + 30)),
      r * 0.12,
      (rg(k + 40) - 0.5) * r * 0.5,
      1.6
    );
  }
  const disc = new Path2D();
  disc.arc(cx, cy, r, 0, 7);
  g.strokeStyle = mixH(ink, side, 0.3);
  g.lineWidth = Math.max(0.7, r * 0.08) * pw * 2;
  if (pt !== 'd') g.stroke(roots);
  if (pt !== 'r') g.stroke(disc);
  if (pt !== 'd') {
    g.fillStyle = mixH(wd, '#000000', 0.1);
    g.fill(roots);
    g.save();
    g.clip(roots);
    g.translate(lx * r * 0.12, ly * r * 0.12);
    g.globalAlpha = 0.5;
    g.fillStyle = lit;
    g.fill(roots);
    g.restore();
  }
  if (pt === 'r') return;
  if (!winter && 'mosw'.indexOf(T.kind) >= 0 && nr) {
    g.fillStyle = T.kind === 'w' ? '#6f7a3a' : '#6f8f3e';
    g.globalAlpha = 0.5;
    for (let k = 0; k < 5; k++) {
      const a = Math.atan2(ly, lx) + Math.PI + (rg(80 + k) - 0.5) * 2.4,
        d = r * (0.9 + 0.5 * rg(90 + k)),
        rr = r * (0.14 + 0.12 * rg(100 + k));
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr * 1.4, rr, a, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // the trunk: shaded on the side away from the sun, bark fissures round it, or a palm's ringed trunk
  g.fillStyle = side;
  g.fill(disc);
  g.save();
  g.clip(disc);
  g.fillStyle = wd;
  g.beginPath();
  g.arc(cx + lx * r * 0.18, cy + ly * r * 0.18, r * 0.85, 0, 7);
  g.fill();
  g.fillStyle = lit;
  g.beginPath();
  g.arc(cx + lx * r * 0.4, cy + ly * r * 0.4, r * 0.45, 0, 7);
  g.fill();
  g.strokeStyle = mixH(side, '#000000', 0.35);
  g.globalAlpha = 0.55;
  g.lineWidth = Math.max(0.5, r * 0.05);
  g.beginPath();
  if (sp === 'p') {
    for (const f of [0.75, 0.5, 0.25]) {
      g.moveTo(cx + r * f, cy);
      g.arc(cx, cy, r * f, 0, 7);
    }
  } else
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 6.283 + rg(50 + k) * 0.3,
        r0 = r * (0.25 + 0.35 * rg(60 + k));
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a + 0.08) * r, cy + Math.sin(a + 0.08) * r);
    }
  g.stroke();
  g.restore();
  if (winter) {
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath();
    g.ellipse(cx + lx * r * 0.25, cy + ly * r * 0.25, r * 0.45, r * 0.35, 0, 0, 7);
    g.fill();
  }
}
function natTrunks(c, z, ox, oy, x0, y0, x1, y1, pt) {
  // pt as in trunkArt: roots go under the undergrowth, the trunk discs over the shadows
  const LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    tf = c.getTransform ? c.getTransform() : null,
    sc = tf ? Math.hypot(tf.a, tf.b) || 1 : 1,
    zq = Math.pow(2, Math.ceil(Math.log2(z * sc) - 1e-6));
  for (const p of PR) {
    if (p.t !== 't' || p.x < x0 - 2 || p.x >= x1 + 2 || p.y < y0 - 2 || p.y >= y1 + 2) continue;
    const px = ox + p.x * z,
      py = oy + p.y * z,
      sp = treeSpecies(p),
      bi = bAt(p.x, p.y) || 0,
      T = TB(bi),
      winter = seasonOf(T) === 'w',
      {vi, sq, q} = pvar(p),
      aq = aqOf(p),
      f = sp === 'p' ? 0.12 : sp === 'x' ? 0.11 : 0.17,
      key =
        'K' + sp + '|' + sq + '|' + vi + '|' + bi + (winter ? 'w' : '') + '|' + $('#pol').value + '|' + aq + (pt || '');
    let o = SPC.m.get(key);
    if (!o) {
      const r = sq * z * TRF * f,
        E = r * 3.4 + 3,
        n = Math.ceil((2 * E * zq) / z);
      if (n > 1024) {
        drawRot(c, p, px, py, lx, ly, (g, X, Y, Lx, Ly) =>
          trunkArt(g, q, X, Y, p.s * z * TRF * f, Lx, Ly, T, winter, sp, pt)
        );
        continue;
      }
      const [Lx, Ly] = rotL(lx, ly, aq * AQ),
        cv2 = document.createElement('canvas');
      cv2.width = cv2.height = Math.max(1, n);
      const g = SCTX(cv2);
      g.scale(n / (2 * E), n / (2 * E));
      trunkArt(g, q, E, E, r, Lx, Ly, T, winter, sp, pt);
      wcSprite(g, n, Lx, Ly, T, 'ink');
      o = {cs: cv2, Em: E / z};
      SPC.m.set(key, o);
    }
    drawSpr(c, o.cs, px, py, (o.Em * z * p.s) / sq, p.a || 0);
  }
}
// Underbrush: undergrowth squares and bush props merge into leafy masses. Built once per change in map units, in 16x16 tiles.
function brushGeo(LX, LY) {
  const F = brushGeo,
    {r, b, e} = S;
  let h = 0;
  for (let i = 0; i < r.length; i++) {
    if (r[i] === R_BUSH) h = (h * 31 + i * 7 + b[i] + 1) | 0;
    h = (h * 7 + e[i]) | 0;
  }
  const TG = trailGeo(),
    TP = TG ? TG.pts : [];
  for (const q of TP) h = (h * 13 + Math.round(q[0] * 50) + Math.round(q[1] * 70)) | 0;
  for (const p of PR)
    if (p.t === 'r' && p.s >= 0.6)
      h = (h * 37 + Math.round(p.x * 97) + Math.round(p.y * 89) * 3 + Math.round(p.s * 50)) | 0;
  for (const p of PR)
    if (p.t === 't') h = (h * 29 + Math.round(p.x * 97) + Math.round(p.y * 89) * 5 + Math.round(p.s * 50)) | 0;
  for (const p of PR)
    if (p.t === 'b')
      h =
        (h * 31 +
          Math.round(p.x * 97) +
          Math.round(p.y * 89) * 7 +
          Math.round(p.s * 50) +
          (p.sd & 1023) +
          Math.round((p.a || 0) * 40) * 11) |
        0;
  const key = [h, th.k, W, H, LX.toFixed(3), LY.toFixed(3)].join();
  if (F.k === key) return F.v;
  if (paced(F, 300)) return F.v;
  const TS = 16,
    TW = Math.ceil(W / TS),
    TH_ = Math.ceil(H / TS),
    tiles = new Map(),
    grp = (x, y, T) => {
      const tk = T.k,
        k = cl(Math.floor(y / TS), 0, TH_ - 1) * TW + cl(Math.floor(x / TS), 0, TW - 1);
      let o = tiles.get(k);
      if (!o) {
        o = new Map();
        tiles.set(k, o);
      }
      let g = o.get(tk);
      if (!g) {
        g = {
          T,
          sh: new Path2D(),
          ol: new Path2D(),
          bd: new Path2D(),
          md: new Path2D(),
          hi: new Path2D(),
          lk: new Path2D(),
          ll: new Path2D()
        };
        o.set(tk, g);
      }
      return g;
    },
    blob = (g, X, Y, R, sd) => {
      const so = 0.13;
      g.sh.moveTo(X - LX * so + R, Y - LY * so);
      g.sh.arc(X - LX * so, Y - LY * so, R, 0, 7);
      g.ol.moveTo(X + R + 0.045, Y);
      g.ol.arc(X, Y, R + 0.045, 0, 7);
      g.bd.moveTo(X + R, Y);
      g.bd.arc(X, Y, R, 0, 7);
      const mx = X + LX * R * 0.18,
        my = Y + LY * R * 0.18,
        mr = R * 0.7;
      g.md.moveTo(mx + mr, my);
      g.md.arc(mx, my, mr, 0, 7);
      const hx = X + LX * R * 0.34,
        hy = Y + LY * R * 0.34,
        hr = R * 0.38;
      g.hi.moveTo(hx + hr, hy);
      g.hi.arc(hx, hy, hr, 0, 7);
      for (let k = 0; k < 5; k++) {
        const a = hash(sd, k, 71) * 6.283,
          d = Math.sqrt(hash(sd, k, 72)) * R * 0.8,
          ex = X + Math.cos(a) * d,
          ey = Y + Math.sin(a) * d,
          l = R * 0.16,
          P_ = k % 2 ? g.lk : g.ll;
        P_.moveTo(ex + l, ey);
        P_.ellipse(ex, ey, l, l * 0.45, hash(sd, k, 73) * 3.14, 0, 7);
      }
    };
  // Bushes keep clear of tree trunks (the canopy still covers them), of the middle of footpaths (they may overhang the edges) and of
  // height steps of 5 ft or more, so none sit across a ledge or cliff; nor do they hide a boulder (a rock of size .6 or more): they
  // may lap over its edge, but its middle stays clear (measured along its long side, as rockArt stretches it):
  // a blob that would reach a trunk or a step shrinks, and one left too small is dropped.
  const TK = new Map(),
    RK = new Map();
  for (const p of PR) {
    const M = p.t === 't' ? TK : p.t === 'r' && p.s >= 0.6 ? RK : null;
    if (!M) continue;
    const k = (p.y | 0) * W + (p.x | 0);
    let l = M.get(k);
    if (!l) M.set(k, (l = []));
    l.push(p);
  }
  // footpath samples, listed under every square within reach of them
  const PK = new Map();
  for (const q of TP) {
    for (let yy = Math.floor(q[1] - 1); yy <= Math.floor(q[1] + 1); yy++)
      for (let xx = Math.floor(q[0] - 1); xx <= Math.floor(q[0] + 1); xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const k = yy * W + xx;
        let l = PK.get(k);
        if (!l) PK.set(k, (l = []));
        l.push(q);
      }
  }
  const fit = (X, Y, R) => {
      const cx = Math.floor(X),
        cy = Math.floor(Y);
      if (cx < 0 || cy < 0 || cx >= W || cy >= H) return 0;
      const e0 = e[cy * W + cx];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx,
            ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if ((dx || dy) && Math.abs(e[ny * W + nx] - e0) >= 2) {
            const qx = dx < 0 ? X - cx : dx > 0 ? cx + 1 - X : 0,
              qy = dy < 0 ? Y - cy : dy > 0 ? cy + 1 - Y : 0;
            R = Math.min(R, (dx && dy ? Math.hypot(qx, qy) : dx ? qx : qy) - 0.18);
          }
          const l = TK.get(ny * W + nx);
          if (l) for (const p of l) R = Math.min(R, Math.hypot(X - p.x, Y - p.y) - p.s * TRF * 0.17 * 1.35 - 0.05);
          const rl = RK.get(ny * W + nx);
          if (rl)
            for (const p of rl)
              R = Math.min(
                R,
                Math.hypot(X - p.x, Y - p.y) -
                  p.s * 0.24 * (1 + 0.45 * hash(1 + ((p.sd >>> 0) % 16) * 7919, 1, 5)) * 0.75
              );
        }
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;
          const l = TK.get((cy + dy) * W + cx + dx);
          if (l && cx + dx >= 0 && cx + dx < W)
            for (const p of l) R = Math.min(R, Math.hypot(X - p.x, Y - p.y) - p.s * TRF * 0.17 * 1.35 - 0.05);
        }
      const pl = PK.get(cy * W + cx);
      if (pl) for (const q of pl) R = Math.min(R, Math.hypot(X - q[0], Y - q[1]) - q[2] * 0.55);
      return R < 0.1 ? 0 : R;
    },
    blobF = (g, X, Y, R, sd) => {
      R = fit(X, Y, R);
      if (R) blob(g, X, Y, R, sd);
    };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (r[i] !== R_BUSH) continue;
      const g = grp(x, y, TB(b[i]));
      blobF(
        g,
        x + 0.5 + (hash(x, y, 701) - 0.5) * 0.2,
        y + 0.5 + (hash(x, y, 702) - 0.5) * 0.2,
        0.36 + 0.1 * hash(x, y, 703),
        x * 31 + y * 7
      );
      for (let k = 0; k < 3; k++)
        blobF(
          g,
          x + 0.12 + 0.76 * hash(x, y, 710 + k),
          y + 0.12 + 0.76 * hash(x, y, 720 + k),
          0.26 + 0.16 * hash(x, y, 730 + k),
          x * 131 + y * 17 + k
        );
    }
  for (const p of PR) {
    if (p.t !== 'b') continue;
    const bi = b[cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1)],
      g = grp(p.x, p.y, TB(bi)),
      R = p.s * 0.36;
    blobF(g, p.x, p.y, R * 0.75, p.sd);
    for (let k = 0; k < 3; k++) {
      const a = hash(p.sd, k, 740) * 6.283 + (p.a || 0),
        d = R * 0.4;
      blobF(g, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, R * (0.5 + 0.15 * hash(p.sd, k, 741)), p.sd + k * 7);
    }
  }
  F.k = key;
  F.v = {tiles, TW, TS};
  built(F);
  return F.v;
}
function drawBrush(c, z, ox, oy, x0, y0, x1, y1) {
  const LA = (+$('#la').value * Math.PI) / 180,
    tl = tilesIn(brushGeo(Math.cos(LA), Math.sin(LA)), x0, y0, x1, y1, 2, 1);
  if (!tl.length) return;
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  const each = f => {
    for (const o of tl) for (const g of o.values()) f(g, PC[g.T.kind] || PC.m);
  };
  // Watercolour (Look > Watercolour): the outline slides away from the sun so it thins out on the lit side; the dark body colour, cooled toward the
  // shade paint, is left as a pooled rim; the mid and highlight washes are blurred inside the leaf mass and the highlight warms toward the light paint.
  const wk = +$('#pnt').value,
    shd = g => g.T.shd || th.shd,
    lit = g => g.T.lit || th.lit,
    LX = Math.cos(LA),
    LY = Math.sin(LA),
    bl = wk > 0 && z >= 8 ? Math.max(0.6, z * 0.045 * wk) : 0;
  c.save();
  c.translate(-LX * 0.06 * wk, -LY * 0.06 * wk);
  each((g, P) => {
    c.fillStyle = mixH(P.bu[0], th.ink, 0.75 - 0.15 * wk);
    c.fill(g.ol);
  });
  c.restore();
  each((g, P) => {
    c.fillStyle = mixH(mixX(P.bu[0], shd(g), 0.25 * wk), '#000000', 0.12 + 0.08 * wk);
    c.fill(g.bd);
  });
  each((g, P) => {
    if (bl) {
      c.save();
      c.clip(g.bd);
      c.filter = `blur(${bl}px)`;
    }
    c.globalAlpha = 1;
    c.fillStyle = P.bu[0];
    c.fill(g.md);
    c.globalAlpha = 0.85;
    c.fillStyle = mixX(P.bu[1], lit(g), 0.22 * wk);
    c.fill(g.hi);
    if (g.T.snow) {
      c.fillStyle = '#eef3f8';
      c.globalAlpha = 0.8;
      c.fill(g.md);
      c.globalAlpha = 0.95;
      c.fillStyle = '#fbfdff';
      c.fill(g.hi);
    }
    if (bl) c.restore();
  });
  c.globalAlpha = 0.85;
  if (z >= 10) {
    c.globalAlpha = 0.35;
    each((g, P) => {
      c.fillStyle = mixH(P.bu[0], '#000000', 0.3);
      c.fill(g.lk);
      c.fillStyle = mixH(P.bu[1], '#ffffff', 0.2);
      c.fill(g.ll);
    });
  }
  c.restore();
}
