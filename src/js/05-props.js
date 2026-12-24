// ===== Season, new props and clutter =====
// Prop outline weight (Look > Prop outlines): 1 at the default, thinner to the left, heavier to the right.
const POW = () => 0.25 + 1.5 * +$('#pol').value;
// Wood takes on the local ground: a little of the soil colour, bleached in dry lands, darker and olive in swamps, cool grey in snow.
const woodCol = (T, winter) => {
  let b = mixX('#806b55', T.t[1], 0.3);
  if (T.kind === 'd' || T.kind === 'b') b = mixX(b, '#b09c80', 0.35);
  else if (T.kind === 'w') b = mixX(b, '#5f5c46', 0.3);
  if (winter || T.snow) b = mixX(b, '#7f838a', 0.45);
  return b;
};
// A tapering, gently bent limb or root as a closed path (for branch stubs and stump roots).
function limbPath(P_, x, y, dx, dy, l, w0, w1, bend, ex_) {
  ex_ = ex_ || 1.2;
  const px = -dy,
    py = dx,
    cx = x + dx * l * 0.5 + px * bend,
    cy = y + dy * l * 0.5 + py * bend,
    ex = x + dx * l,
    ey = y + dy * l,
    L = [],
    R = [],
    m = 7;
  for (let j = 0; j <= m; j++) {
    const t = j / m,
      a = (1 - t) * (1 - t),
      b = 2 * (1 - t) * t,
      c2 = t * t,
      X = a * x + b * cx + c2 * ex,
      Y = a * y + b * cy + c2 * ey,
      tx = 2 * (1 - t) * (cx - x) + 2 * t * (ex - cx),
      ty = 2 * (1 - t) * (cy - y) + 2 * t * (ey - cy),
      tl = Math.hypot(tx, ty) || 1,
      w = w1 + (w0 - w1) * Math.pow(1 - t, ex_);
    L.push([X - (ty / tl) * w, Y + (tx / tl) * w]);
    R.push([X + (ty / tl) * w, Y - (tx / tl) * w]);
  }
  P_.moveTo(L[0][0], L[0][1]);
  for (let j = 1; j <= m; j++) P_.lineTo(L[j][0], L[j][1]);
  const ta = Math.atan2(ey - cy, ex - cx);
  P_.arc(ex, ey, w1, ta + Math.PI / 2, ta - Math.PI / 2, true);
  for (let j = m; j >= 0; j--) P_.lineTo(R[j][0], R[j][1]);
  P_.closePath();
}
const seasonOf = T => (T.snow ? 'w' : $('#ssn').value);
const AUT = [
  ['#9c4a24', '#d9803c'],
  ['#b5832a', '#e6b84c'],
  ['#8a3426', '#c65a38'],
  ['#6e7a35', '#a8a34a'],
  ['#a8612a', '#dd9a46']
];
// Fallen log seen from above: a tapering, slightly uneven trunk with a rounded root end and a splintered tip (no end grain),
// shaded on the side away from the sun, bark grain along its length, a few knots, branch stubs and, in winter, an uneven snow cap.
function drawLog(c, z, ox, oy, p, lx, ly, lk) {
  const x1 = p.x1 === undefined ? p.x + 1.5 : p.x1,
    y1 = p.y1 === undefined ? p.y : p.y1,
    Ax = ox + p.x * z,
    Ay = oy + p.y * z,
    Bx = ox + x1 * z,
    By = oy + y1 * z,
    L = Math.hypot(Bx - Ax, By - Ay);
  if (L < 1) return;
  const ux = (Bx - Ax) / L,
    uy = (By - Ay) / L,
    nx = -uy,
    ny = ux,
    R = z * 0.19 * p.s,
    rg = k => hash(p.sd, k, 8),
    sd = Math.sign(nx * lx + ny * ly) || 1,
    bi = S.b[cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1)],
    winter = seasonOf(TB(bi)) === 'w',
    ink = th.ink,
    bark = woodCol(TB(bi), winter),
    dark = mixX(bark, '#000000', 0.38),
    soft = mixH(bark, '#ffffff', 0.12),
    seed = (p.sd & 1023) + 1,
    olw = LWm(z) * 0.42 * POW(),
    inkS = mixH(th.ink, dark, 0.3),
    N = Math.max(10, Math.round(L / Math.max(2, z * 0.18))),
    rad = (t, side) => R * (1 - 0.1 * t) * (1 + 0.14 * (vn(t * 5 + side * 9, seed * 0.37, 73) - 0.5)),
    P = (t, o) => [Ax + ux * L * t + nx * o, Ay + uy * L * t + ny * o],
    ln = (a, b) => {
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
    };
  // outline of the trunk
  const left = [],
    right = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    left.push(P(t, rad(t, 0)));
    right.push(P(t, -rad(t, 1)));
  }
  const body = new Path2D();
  body.moveTo(...left[0]);
  for (let i = 1; i <= N; i++) body.lineTo(...left[i]);
  {
    const rt = rad(1, 0) * 0.9,
      k = 3 + Math.floor(rg(3) * 2);
    for (let j = 1; j < k; j++) {
      const f = 1 - (2 * j) / k,
        out = (j % 2 ? 0.18 + 0.22 * rg(10 + j) : 0.02 + 0.08 * rg(10 + j)) * R;
      body.lineTo(...P(1, 0).map((v, q) => v + (q ? uy : ux) * out + (q ? ny : nx) * f * rt));
    }
  }
  for (let i = N; i >= 0; i--) body.lineTo(...right[i]);
  {
    const r0 = rad(0, 1),
      b0 = P(0, 0),
      bx = b0[0] - ux * r0 * 0.55,
      by = b0[1] - uy * r0 * 0.55;
    body.quadraticCurveTo(
      bx - nx * r0 * 0.9,
      by - ny * r0 * 0.9,
      bx + (rg(20) - 0.5) * ux * r0 * 0.3,
      by + (rg(20) - 0.5) * uy * r0 * 0.3
    );
    body.quadraticCurveTo(bx + nx * r0 * 0.9, by + ny * r0 * 0.9, left[0][0], left[0][1]);
  }
  body.closePath();
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // a broken-off branch or two, angled toward the crown end, tapering and slightly bent; outlined together with the trunk as one shape
  const stubs = new Path2D(),
    nS = rg(0) < 0.3 ? 0 : rg(0) < 0.78 ? 1 : 2;
  for (let k = 0; k < nS; k++) {
    const t = 0.22 + 0.55 * rg(k + 1),
      side = rg(k + 5) < 0.5 ? 1 : -1,
      b = P(t, side * rad(t, side < 0 ? 1 : 0) * 0.35);
    let dx = nx * side * 0.8 + ux * (0.45 + 0.45 * rg(k + 9)),
      dy = ny * side * 0.8 + uy * (0.45 + 0.45 * rg(k + 9));
    const dl = Math.hypot(dx, dy);
    dx /= dl;
    dy /= dl;
    const w0 = R * (0.3 + 0.12 * rg(k + 15));
    limbPath(stubs, b[0], b[1], dx, dy, R * (1.15 + 0.9 * rg(k + 12)), w0, w0 * 0.42, (rg(k + 20) - 0.5) * R * 0.5);
  }
  c.strokeStyle = inkS;
  c.lineWidth = olw * 2;
  c.stroke(stubs);
  c.stroke(body);
  c.fillStyle = bark;
  c.fill(stubs);
  c.fillStyle = dark;
  c.globalAlpha = 0.22;
  c.fill(stubs);
  c.globalAlpha = 1;
  c.fillStyle = bark;
  c.fill(body);
  c.save();
  c.clip(body);
  c.globalAlpha = 0.5;
  c.strokeStyle = dark;
  c.lineWidth = R * 1.0;
  ln(P(-0.05, -sd * R * 0.75), P(1.05, -sd * R * 0.6));
  c.globalAlpha = 0.3;
  c.strokeStyle = soft;
  c.lineWidth = R * 0.45;
  ln(P(0.04, sd * R * 0.42), P(0.92, sd * R * 0.32));
  c.globalAlpha = 1;
  // bark grain: long wavering strokes along the trunk, and two or three knots
  c.strokeStyle = mixH(dark, '#000000', 0.25);
  c.lineWidth = LWn(z);
  c.globalAlpha = 0.45;
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const o = (rg(30 + k) - 0.5) * 1.5,
      t0 = rg(40 + k) * 0.3,
      t1 = 0.65 + rg(50 + k) * 0.35,
      m = 8;
    for (let j = 0; j <= m; j++) {
      const t = t0 + ((t1 - t0) * j) / m,
        q = P(t, (o + (vn(t * 6, k * 3.1, seed + 90) - 0.5) * 0.35) * rad(t, 0));
      j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
    }
  }
  c.stroke();
  c.globalAlpha = 0.5;
  c.fillStyle = dark;
  for (let k = 0; k < 2 + Math.floor(rg(60) * 2); k++) {
    const t = 0.15 + 0.7 * rg(61 + k),
      q = P(t, (rg(70 + k) - 0.5) * rad(t, 0)),
      a = Math.atan2(uy, ux);
    c.beginPath();
    c.ellipse(q[0], q[1], R * (0.16 + 0.08 * rg(80 + k)), R * (0.08 + 0.04 * rg(90 + k)), a, 0, 7);
    c.fill();
  }
  // moss and lichen in damp lands: soft green patches along the shaded flank, a few pale lichen spots on top
  {
    const T = TB(bi);
    if (!winter && 'mosw'.indexOf(T.kind) >= 0) {
      c.fillStyle = mixX(T.kind === 'w' ? '#66733a' : '#5f8a3c', bark, 0.25);
      for (let k = 0; k < 3; k++) {
        const t0 = 0.08 + 0.7 * rg(100 + k),
          tl = 0.12 + 0.2 * rg(120 + k);
        c.globalAlpha = 0.32;
        for (let j = 0; j < 7; j++) {
          const t = t0 + (tl * j) / 6,
            q = P(t, -sd * rad(t, 0) * (0.55 + 0.3 * vn(t * 9, k, seed + 60))),
            rr = R * (0.16 + 0.18 * vn(t * 7, k + 3, seed + 70));
          c.beginPath();
          c.arc(q[0], q[1], rr, 0, 7);
          c.fill();
        }
      }
      c.globalAlpha = 0.55;
      c.fillStyle = '#c8c49a';
      for (let k = 0; k < 5; k++) {
        const t = 0.1 + 0.8 * rg(140 + k),
          q = P(t, sd * rad(t, 0) * (rg(150 + k) - 0.3) * 0.8);
        c.beginPath();
        c.arc(q[0], q[1], R * (0.06 + 0.07 * rg(160 + k)), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  if (winter) {
    c.globalAlpha = 0.92;
    c.fillStyle = '#f6f9fc';
    c.beginPath();
    for (let j = 0; j <= N; j++) {
      const t = j / N,
        q = P(t, sd * rad(t, 0) * (0.75 + 0.2 * vn(t * 7, 5, seed + 40)));
      j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
    }
    for (let j = N; j >= 0; j--) {
      const t = j / N,
        q = P(t, sd * rad(t, 0) * (0.1 + 0.35 * vn(t * 5, 8, seed + 50)));
      c.lineTo(q[0], q[1]);
    }
    c.closePath();
    c.fill();
  }
  c.restore();
  c.restore();
}
function propArt(g, p, cx, cy, r, lx, ly, lk, winter, T) {
  const rg = k => hash(p.sd, k, 7),
    ink = th.ink,
    sh = `rgba(${th.sh},${0.28 + 0.14 * lk})`,
    so = r * 0.18;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const ln = (a, b, c2, d) => {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c2, d);
    g.stroke();
  };
  if (p.t === 's') {
    const wd = woodCol(T, winter),
      side = mixX(wd, '#000000', 0.3),
      cut = mixX(wd, '#d8c09a', 0.45),
      pw = POW(),
      roots = new Path2D(),
      nr = 3 + Math.floor(rg(0) * 3);
    for (let k = 0; k < nr; k++) {
      const a = ((k + rg(k) * 0.7) / nr) * 6.283,
        dx = Math.cos(a),
        dy = Math.sin(a);
      limbPath(
        roots,
        cx + dx * r * 0.7,
        cy + dy * r * 0.7,
        dx,
        dy,
        r * (0.5 + 0.35 * rg(k + 30)),
        r * (0.6 + 0.12 * rg(k + 35)),
        r * 0.1,
        (rg(k + 40) - 0.5) * r * 0.3,
        2.4
      );
    }
    const disc = new Path2D();
    disc.arc(cx, cy, r, 0, 7);
    g.strokeStyle = mixH(ink, side, 0.3);
    g.lineWidth = Math.max(0.7, r * 0.05) * pw * 2;
    g.stroke(roots);
    g.stroke(disc);
    g.fillStyle = mixH(wd, '#000000', 0.12);
    g.fill(roots);
    g.fillStyle = side;
    g.fill(disc);
    g.beginPath();
    g.arc(cx, cy, r * 0.8, 0, 7);
    g.fillStyle = cut;
    g.fill();
    g.strokeStyle = mixH(cut, '#000000', 0.4);
    g.globalAlpha = 0.55;
    g.lineWidth = Math.max(0.6, r * 0.035);
    for (const f of [0.6, 0.4, 0.2]) {
      g.beginPath();
      g.arc(cx + (rg(50) - 0.5) * r * 0.1, cy, r * f, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.lineWidth = Math.max(0.8, r * 0.05);
    g.strokeStyle = mixH(cut, '#000000', 0.55);
    const ca = rg(60) * 6.283;
    ln(cx, cy, cx + Math.cos(ca) * r * 0.75, cy + Math.sin(ca) * r * 0.75);
    // bark texture round the side, and moss creeping up from the roots in damp lands
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.arc(cx, cy, r * 0.8, 0, 7, true);
    g.clip('evenodd');
    g.strokeStyle = mixH(side, '#000000', 0.35);
    g.globalAlpha = 0.5;
    g.lineWidth = Math.max(0.5, r * 0.03);
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * 6.283 + rg(70 + k) * 0.2;
      ln(
        cx + Math.cos(a) * r * 0.8,
        cy + Math.sin(a) * r * 0.8,
        cx + Math.cos(a + 0.05) * r,
        cy + Math.sin(a + 0.05) * r
      );
    }
    g.restore();
    if (!winter && 'mosw'.indexOf(T.kind) >= 0) {
      g.fillStyle = T.kind === 'w' ? '#6f7a3a' : '#6f8f3e';
      g.globalAlpha = 0.55;
      for (let k = 0; k < 5; k++) {
        const a = Math.atan2(ly, lx) + Math.PI + (rg(80 + k) - 0.5) * 2.4,
          d = r * (0.75 + 0.35 * rg(90 + k)),
          rr = r * (0.12 + 0.12 * rg(100 + k));
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr * 1.4, rr, a, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (winter) {
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath();
      g.ellipse(cx + lx * r * 0.18, cy + ly * r * 0.18, r * 0.62, r * 0.5, 0, 0, 7);
      g.fill();
    }
    return;
  }
  if (p.t === 'k') {
    // dead tree from above: a snapped trunk and a crown of bare, tapering, forking limbs, lit on the sun side
    const wd = woodCol(T, winter),
      bk = mixX(wd, '#2e261e', 0.4),
      lt = mixX(wd, '#efe2c6', 0.28),
      body = new Path2D(),
      pw = POW();
    let q = 100;
    const R_ = () => rg(q++);
    const limb = (x, y, a, L, w0, d) => {
      const dx = Math.cos(a),
        dy = Math.sin(a),
        w1 = w0 * (d > 0 ? 0.62 : 0.16);
      limbPath(body, x, y, dx, dy, L, w0, w1, (R_() - 0.5) * L * 0.3, 1.1);
      if (d <= 0) return;
      const ex = x + dx * L,
        ey = y + dy * L;
      limb(ex, ey, a - (0.25 + 0.4 * R_()), L * (0.55 + 0.2 * R_()), w1, d - 1);
      if (R_() < 0.65) limb(ex, ey, a + (0.25 + 0.4 * R_()), L * (0.5 + 0.2 * R_()), w1 * 0.85, d - 1);
      if (R_() < 0.5) {
        const t = 0.4 + 0.25 * R_();
        limb(x + dx * L * t, y + dy * L * t, a + (R_() < 0.5 ? -1 : 1) * (0.7 + 0.4 * R_()), L * 0.42, w0 * 0.4, 0);
      }
    };
    const n = 5 + Math.floor(rg(1) * 3);
    for (let k = 0; k < n; k++) {
      const a = ((k + rg(10 + k) * 0.6) / n) * 6.283;
      limb(cx, cy, a, r * (0.42 + 0.2 * rg(20 + k)), r * (0.11 + 0.03 * rg(30 + k)), 2);
    }
    body.moveTo(cx + r * 0.19, cy);
    body.arc(cx, cy, r * 0.19, 0, 7);
    g.strokeStyle = mixH(ink, bk, 0.25);
    g.lineWidth = Math.max(0.7, r * 0.03) * pw * 2;
    g.stroke(body);
    g.fillStyle = bk;
    g.fill(body);
    g.save();
    g.clip(body);
    g.translate(lx * r * 0.04, ly * r * 0.04);
    g.fillStyle = lt;
    g.fill(body);
    if (winter) {
      g.translate(lx * r * 0.02, ly * r * 0.02);
      g.globalAlpha = 0.85;
      g.fillStyle = '#f4f8fb';
      g.fill(body);
    }
    g.restore();
    g.beginPath();
    g.arc(cx, cy, r * 0.13, 0, 7);
    g.fillStyle = mixX(wd, '#d9c39c', 0.4);
    g.fill();
    g.strokeStyle = mixH(bk, '#000000', 0.3);
    g.lineWidth = Math.max(0.5, r * 0.02);
    g.globalAlpha = 0.6;
    g.beginPath();
    g.arc(cx, cy, r * 0.07, 0, 7);
    g.stroke();
    const sa = rg(60) * 6.283;
    ln(cx, cy, cx + Math.cos(sa) * r * 0.13, cy + Math.sin(sa) * r * 0.13);
    g.globalAlpha = 1;
    return;
  }
  // dry shrub: a thin wash of dry foliage under a tangle of twigs, with a few dead leaves caught in it
  const P = PC[T.kind] || PC.m,
    straw = winter ? '#c9c7bd' : mixX(P.bu[0], '#b39a5e', 0.6),
    twig = mixX(woodCol(T, winter), '#000000', 0.25),
    blob = (sc, ox, oy, s) => {
      g.beginPath();
      for (let k = 0; k <= 14; k++) {
        const a = (k / 14) * 6.283,
          rr = r * sc * (0.72 + 0.3 * vn(Math.cos(a) * 1.3 + s, Math.sin(a) * 1.3, p.sd & 255));
        const X = cx + ox + Math.cos(a) * rr,
          Y = cy + oy + Math.sin(a) * rr;
        k ? g.lineTo(X, Y) : g.moveTo(X, Y);
      }
      g.closePath();
    };
  g.globalAlpha = 0.42;
  blob(1, 0, 0, 0);
  g.fillStyle = straw;
  g.fill();
  g.globalAlpha = 0.32;
  blob(0.62, lx * r * 0.18, ly * r * 0.18, 3);
  g.fillStyle = mixX(straw, '#f3e2b0', 0.35);
  g.fill();
  g.globalAlpha = 1;
  const br = [],
    n = 11 + Math.floor(rg(1) * 5),
    grow = (x, y, a, L, w, d) => {
      const ex = x + Math.cos(a) * L,
        ey = y + Math.sin(a) * L;
      br.push([x, y, ex, ey, w]);
      if (d > 0) grow(ex, ey, a + (rg(br.length * 3) - 0.5) * 1.2, L * 0.6, w * 0.6, d - 1);
    };
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283 + (rg(10 + k) - 0.5) * 0.5;
    grow(
      cx + (rg(30 + k) - 0.5) * r * 0.2,
      cy + (rg(40 + k) - 0.5) * r * 0.2,
      a,
      r * 0.55 * (0.6 + 0.5 * rg(20 + k)),
      r * 0.05,
      1
    );
  }
  g.strokeStyle = ink;
  g.globalAlpha = 0.55;
  for (const b of br) {
    g.lineWidth = b[4] + Math.max(0.6, r * 0.03) * POW();
    ln(b[0], b[1], b[2], b[3]);
  }
  g.globalAlpha = 1;
  g.strokeStyle = twig;
  for (const b of br) {
    g.lineWidth = b[4];
    ln(b[0], b[1], b[2], b[3]);
  }
  g.strokeStyle = mixX(twig, '#e8d8b8', 0.45);
  for (const b of br) {
    if (b[4] < r * 0.035) continue;
    g.lineWidth = b[4] * 0.4;
    ln(b[0] + lx * b[4] * 0.25, b[1] + ly * b[4] * 0.25, b[2] + lx * b[4] * 0.25, b[3] + ly * b[4] * 0.25);
  }
  for (let k = 0; k < 14; k++) {
    const b = br[Math.floor(rg(70 + k) * br.length)];
    g.fillStyle = winter ? '#ffffff' : k % 3 ? '#b08a3e' : '#8e7a3c';
    g.beginPath();
    g.ellipse(b[2], b[3], r * 0.055, r * 0.03, rg(80 + k) * 3, 0, 7);
    g.fill();
  }
  if (winter) {
    g.strokeStyle = 'rgba(255,255,255,.85)';
    for (const b of br) {
      if (b[4] < r * 0.035) continue;
      g.lineWidth = b[4] * 0.35;
      ln(b[0] + lx * b[4] * 0.35, b[1] + ly * b[4] * 0.35, b[2] + lx * b[4] * 0.35, b[3] + ly * b[4] * 0.35);
    }
  }
}
// Fallen logs are cached one sprite each (square, centred on the log), so the watercolour finish can run on them too.
function logProp(c, z, ox, oy, p, zq, lx, ly, lk) {
  const x1 = p.x1 === undefined ? p.x + 1.5 : p.x1,
    y1 = p.y1 === undefined ? p.y : p.y1,
    mx = (p.x + x1) / 2,
    my = (p.y + y1) / 2,
    Em = Math.max(Math.abs(x1 - p.x), Math.abs(y1 - p.y)) / 2 + 0.75 * p.s + 0.15,
    E = Em * z,
    n = Math.ceil((2 * E * zq) / z);
  if (n > 1024) return drawLog(c, z, ox, oy, p, lx, ly, lk);
  const bi = bAt(p.x, p.y) || 0,
    T = TB(bi);
  const o = propSprite(
    p,
    [
      'L',
      p.sd,
      Math.round(p.s * 100),
      (x1 - p.x).toFixed(2),
      (y1 - p.y).toFixed(2),
      bi,
      seasonOf(T),
      $('#pol').value
    ].join('|'),
    () => {
      const cv2 = document.createElement('canvas');
      cv2.width = cv2.height = Math.max(1, n);
      const g = SCTX(cv2);
      g.scale(n / (2 * E), n / (2 * E));
      drawLog(g, z, E - mx * z, E - my * z, p, lx, ly, lk);
      wcSprite(g, n, lx, ly, T, 'ink');
      return {cs: cv2, Em};
    }
  );
  drawSpr(c, o.cs, ox + mx * z, oy + my * z, o.Em * z, 0);
}
function natProps(c, z, ox, oy, list, zq, lx, ly, lk) {
  if (!list.length) return;
  for (const p of list) if (p.t === 'l') logProp(c, z, ox, oy, p, zq, lx, ly, lk);
  for (const p of list) {
    if (p.t === 'l') continue;
    const bi = S.b[cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1)] || 0,
      T = TB(bi),
      winter = seasonOf(T) === 'w',
      {vi, sq, q} = pvar(p),
      aq = aqOf(p),
      key = 'N' + p.t + '|' + sq + '|' + vi + '|' + (winter ? 1 : 0) + '|' + T.k + '|' + $('#pol').value + '|' + aq,
      px = ox + p.x * z,
      py = oy + p.y * z;
    let o = SPC.m.get(key);
    if (!o) {
      const r = sq * z * (p.t === 'k' ? 0.55 : p.t === 'h' ? 0.4 : 0.26),
        E = r * 1.7 + 3,
        n = Math.ceil((2 * E * zq) / z);
      if (n > 1024) {
        drawRot(c, p, px, py, lx, ly, (g, X, Y, Lx, Ly) => propArt(g, q, X, Y, (r * p.s) / sq, Lx, Ly, lk, winter, T));
        continue;
      }
      const [Lx, Ly] = rotL(lx, ly, aq * AQ),
        cv2 = document.createElement('canvas');
      cv2.width = cv2.height = Math.max(1, n);
      const g = SCTX(cv2);
      g.scale(n / (2 * E), n / (2 * E));
      propArt(g, q, E, E, r, Lx, Ly, lk, winter, T);
      wcSprite(g, n, Lx, Ly, T, p.t === 'h' ? 'body' : 'ink');
      o = {cs: cv2, Em: E / z};
      SPC.m.set(key, o);
    }
    drawSpr(c, o.cs, px, py, (o.Em * z * p.s) / sq, p.a || 0);
  }
}
// Clutter: painted density per square becomes pebbles, twigs and tufts (mix depends on biome). Built once per change, in map units and 16x16 tiles.
function clutterGeo(LX, LY) {
  const F = clutterGeo,
    {c: C, b, t} = S;
  let h = 0;
  for (let i = 0; i < C.length; i++) if (C[i] & 3) h = (h * 31 + i * 5 + (C[i] & 3) + b[i] * 3 + t[i]) | 0;
  const key = [h, th.k, W, H, LX.toFixed(3), LY.toFixed(3)].join();
  if (F.k === key) return F.v;
  if (paced(F, 200)) return F.v;
  const TS = 16,
    TW = Math.ceil(W / TS),
    tiles = new Map(),
    grp = (x, y, T) => {
      const tk = T.k,
        k = Math.floor(y / TS) * TW + Math.floor(x / TS);
      let o = tiles.get(k);
      if (!o) {
        o = new Map();
        tiles.set(k, o);
      }
      let g = o.get(tk);
      if (!g) {
        g = {T, sh: new Path2D(), pb: new Path2D(), tw: new Path2D(), tf: new Path2D(), lf: new Path2D()};
        o.set(tk, g);
      }
      return g;
    };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        d = C[i] & 3;
      if (!d || t[i] === 3 || t[i] === 4) continue;
      const T = TB(b[i]),
        g = grp(x, y, T),
        n = d * 3 + Math.floor(hash(x, y, 940) * 3),
        k_ = T.kind;
      for (let j = 0; j < n; j++) {
        const px = x + 0.08 + 0.84 * hash(x, y, 950 + j),
          py = y + 0.08 + 0.84 * hash(x, y, 960 + j),
          q = hash(x, y, 970 + j);
        let ty = q < 0.45 ? 'p' : q < 0.75 ? 'w' : 'f';
        if (T.snow && ty === 'f') ty = 'p';
        if (k_ === 'd' && ty === 'w') ty = 'p';
        if (k_ === 'w' && ty === 'p' && hash(x, y, 980 + j) < 0.5) ty = 'l';
        if (ty === 'p') {
          const r = 0.03 + 0.04 * hash(x, y, 990 + j);
          g.sh.moveTo(px - LX * r * 0.7 + r, py - LY * r * 0.7);
          g.sh.ellipse(px - LX * r * 0.7, py - LY * r * 0.7, r, r * 0.8, 0, 0, 7);
          for (let v = 0; v < 5; v++) {
            const a = ((v + hash(x * 7 + j, y, 1000 + v) * 0.6) / 5) * 6.283,
              rr = r * (0.65 + 0.6 * hash(x * 7 + j, y, 1010 + v)),
              X = px + Math.cos(a) * rr,
              Y = py + Math.sin(a) * rr;
            v ? g.pb.lineTo(X, Y) : g.pb.moveTo(X, Y);
          }
          g.pb.closePath();
        } else if (ty === 'w') {
          const a = hash(x, y, 1020 + j) * 6.283,
            L = 0.12 + 0.16 * hash(x, y, 1030 + j),
            ex = px + Math.cos(a) * L,
            ey = py + Math.sin(a) * L;
          g.tw.moveTo(px, py);
          g.tw.lineTo(ex, ey);
          const t2 = 0.5 + 0.3 * hash(x, y, 1040 + j),
            bx = px + (ex - px) * t2,
            by = py + (ey - py) * t2,
            a2 = a + (hash(x, y, 1050 + j) < 0.5 ? 0.6 : -0.6);
          g.tw.moveTo(bx, by);
          g.tw.lineTo(bx + Math.cos(a2) * L * 0.35, by + Math.sin(a2) * L * 0.35);
        } else if (ty === 'f') {
          for (let v = 0; v < 3; v++) {
            const a = -Math.PI / 2 + (v - 1) * 0.45 + (hash(x, y, 1060 + j * 3 + v) - 0.5) * 0.3,
              L = 0.07 + 0.05 * hash(x, y, 1070 + j * 3 + v);
            g.tf.moveTo(px, py);
            g.tf.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L);
          }
        } else {
          const a = hash(x, y, 1080 + j) * 3.14;
          g.lf.moveTo(px + 0.035, py);
          g.lf.ellipse(px, py, 0.035, 0.018, a, 0, 7);
        }
      }
    }
  F.k = key;
  F.v = {tiles, TW, TS};
  built(F);
  return F.v;
}
function drawClutter(c, z, ox, oy, x0, y0, x1, y1) {
  if (z < 6) return;
  const LA = (+$('#la').value * Math.PI) / 180,
    {tiles, TW, TS} = clutterGeo(Math.cos(LA), Math.sin(LA)),
    tl = [];
  for (let ty = Math.max(0, Math.floor((y0 - 1) / TS)); ty <= Math.floor(y1 / TS); ty++)
    for (let tx = Math.max(0, Math.floor((x0 - 1) / TS)); tx <= Math.min(TW - 1, Math.floor(x1 / TS)); tx++) {
      const o = tiles.get(ty * TW + tx);
      if (o) tl.push(o);
    }
  if (!tl.length) return;
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const iz = 1 / z,
    each = f => {
      for (const o of tl) for (const g of o.values()) f(g, g.T);
    };
  c.fillStyle = `rgba(${th.sh},.3)`;
  each(g => c.fill(g.sh));
  each((g, T) => {
    const P = PC[T.kind] || PC.m;
    c.fillStyle = P.rk[1];
    c.fill(g.pb);
    c.strokeStyle = th.ink;
    c.lineWidth = Math.max(0.7, z * 0.012) * iz;
    c.stroke(g.pb);
  });
  c.strokeStyle = th.ink;
  c.lineWidth = Math.max(1.4, z * 0.03) * iz;
  each(g => c.stroke(g.tw));
  c.strokeStyle = '#6b5038';
  c.lineWidth = Math.max(0.8, z * 0.016) * iz;
  each(g => c.stroke(g.tw));
  each((g, T) => {
    c.strokeStyle = mixH(T.t[0], '#000000', 0.4);
    c.lineWidth = Math.max(0.8, z * 0.014) * iz;
    c.stroke(g.tf);
  });
  c.fillStyle = '#a87a34';
  each(g => c.fill(g.lf));
  c.restore();
}
// Boulder from above: a chunky, often oblong stone with rounded corners. Its shaded flank is cooled toward the theme's shade paint;
// a broad face and a smaller top facet step up toward the sun. It has a crack or two, mottled pigment, lichen in damp lands,
// a snow cap in winter, and sometimes a pebble or two at its foot.
function rockArt(g, p, cx, cy, r, z, lx, ly, lk, T, winter) {
  const rg = k => hash(p.sd, k, 5),
    cs = (PC[T.kind] || PC.m).rk,
    ink = th.ink,
    ow = LWm(z) * 0.8 * POW(),
    el = 1 + 0.45 * rg(1),
    ra = rg(2) * 3.1416,
    ca = Math.cos(ra),
    sa = Math.sin(ra),
    shd = mixX(mixX(cs[0], T.shd || th.shd, 0.28), '#000000', 0.24),
    mid = mixX(cs[0], cs[1], 0.25),
    top = cs[1],
    hi = mixX(cs[1], '#ffffff', 0.22),
    lt = 0.6 + 0.4 * lk;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const mk = (n, R, el, ra, sd) => {
      const P = [],
        c_ = Math.cos(ra),
        s_ = Math.sin(ra);
      for (let k = 0; k < n; k++) {
        const a = ((k + (hash(sd, k, 41) - 0.5) * 0.6) / n) * 6.283,
          d = (R * (0.8 + 0.3 * hash(sd, k, 42))) / Math.sqrt(el),
          x = Math.cos(a) * d * el,
          y = Math.sin(a) * d;
        P.push([x * c_ - y * s_, x * s_ + y * c_]);
      }
      return P;
    },
    shape = (pts, X, Y, sc, ox, oy, f) => {
      const P = new Path2D(),
        m = pts.length,
        V = k => {
          const q = pts[(k + m) % m];
          return [X + ox + q[0] * sc, Y + oy + q[1] * sc];
        };
      for (let k = 0; k < m; k++) {
        const v = V(k),
          a = V(k - 1),
          b = V(k + 1),
          A = [v[0] + (a[0] - v[0]) * f, v[1] + (a[1] - v[1]) * f],
          B = [v[0] + (b[0] - v[0]) * f, v[1] + (b[1] - v[1]) * f];
        k ? P.lineTo(A[0], A[1]) : P.moveTo(A[0], A[1]);
        P.quadraticCurveTo(v[0], v[1], B[0], B[1]);
      }
      P.closePath();
      return P;
    },
    stone = (pts, X, Y, R, full) => {
      const body = shape(pts, X, Y, 1, 0, 0, 0.38);
      g.fillStyle = shd;
      g.fill(body);
      g.save();
      g.clip(body);
      g.fillStyle = mid;
      g.fill(shape(pts, X, Y, 0.82, lx * R * 0.15, ly * R * 0.15, 0.45));
      g.fillStyle = top;
      g.fill(shape(pts, X, Y, 0.55, lx * R * 0.26, ly * R * 0.26, 0.3));
      g.globalAlpha = 0.7 * lt;
      g.fillStyle = hi;
      g.fill(shape(pts, X, Y, 0.3, lx * R * 0.36, ly * R * 0.36, 0.5));
      g.globalAlpha = 1;
      if (full) {
        // facet edges running from the top face down the shaded flank, cracks, mottling and lichen
        const m = pts.length;
        g.strokeStyle = mixH(shd, '#000000', 0.35);
        g.lineWidth = Math.max(0.6, ow * 0.45);
        g.globalAlpha = 0.45;
        g.beginPath();
        for (let k = 0; k < m; k++) {
          const q = pts[k],
            d = Math.hypot(q[0], q[1]) || 1;
          if ((q[0] * lx + q[1] * ly) / d > -0.2 || rg(60 + k) < 0.4) continue;
          g.moveTo(X + lx * R * 0.24 + q[0] * 0.58, Y + ly * R * 0.24 + q[1] * 0.58);
          g.lineTo(X + q[0] * 0.94, Y + q[1] * 0.94);
        }
        g.stroke();
        g.globalAlpha = 0.5;
        g.lineWidth = Math.max(0.5, ow * 0.35);
        for (let j = 0; j < 1 + (rg(3) < 0.5 ? 1 : 0); j++) {
          const a = rg(70 + j) * 6.283,
            L = R * (0.5 + 0.4 * rg(75 + j));
          g.beginPath();
          let x = X + Math.cos(a) * R * 0.15,
            y = Y + Math.sin(a) * R * 0.15;
          g.moveTo(x, y);
          for (let s = 1; s <= 4; s++) {
            const b = a + (rg(80 + j * 5 + s) - 0.5) * 0.9;
            x += (Math.cos(b) * L) / 4;
            y += (Math.sin(b) * L) / 4;
            g.lineTo(x, y);
          }
          g.stroke();
        }
        for (let k = 0; k < 7; k++) {
          const a = rg(90 + k) * 6.283,
            d = R * 0.8 * Math.sqrt(rg(100 + k)),
            rr = R * (0.1 + 0.14 * rg(110 + k));
          g.globalAlpha = 0.12;
          g.fillStyle = k % 2 ? '#000000' : '#ffffff';
          g.beginPath();
          g.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d, rr * 1.4, rr, a, 0, 7);
          g.fill();
        }
        if (!winter && 'mosw'.indexOf(T.kind) >= 0) {
          for (let k = 0; k < 5; k++) {
            const a = Math.atan2(ly, lx) + (rg(120 + k) - 0.5) * 2.6,
              d = R * (0.2 + 0.5 * rg(130 + k)),
              rr = R * (0.05 + 0.08 * rg(140 + k));
            g.globalAlpha = 0.55;
            g.fillStyle = k % 2 ? '#a3a65a' : '#c9b766';
            g.beginPath();
            g.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, rr, 0, 7);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      }
      if (winter) {
        g.globalAlpha = 0.93;
        g.fillStyle = '#f4f8fb';
        g.fill(shape(pts, X, Y, 0.66, lx * R * 0.2, ly * R * 0.2, 0.5));
        g.globalAlpha = 1;
      }
      g.restore();
      g.strokeStyle = ink;
      g.lineWidth = full ? ow : ow * 0.75;
      g.stroke(body);
    };
  if (rg(3) < 0.45) {
    const k = 1 + (rg(4) < 0.5 ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const a = rg(5 + j) * 6.283,
        R = r * (0.18 + 0.1 * rg(7 + j)),
        X = cx + Math.cos(a) * r * 1.18,
        Y = cy + Math.sin(a) * r * 1.18;
      stone(mk(7, R, 1.2, rg(9 + j) * 3, p.sd + j * 31), X, Y, R, false);
    }
  }
  stone(mk(9, r, el, ra, p.sd), cx, cy, r, true);
}
const SPC = {k: '', m: new Map()};
const bAt = (x, y) => S.b[cl(y | 0, 0, H - 1) * W + cl(x | 0, 0, W - 1)];
// mode: 'all' | 'notrees' (everything except canopies) | 'trees' (canopies only, for the VTT canopy layer)
// mode: 'all'; 'trees' (canopies only); 'notrees' (everything else); 'urocks' (only the rocks that sit in undergrowth, drawn under the bushes,
// which 'notrees' then leaves out)
function drawProps(c, z, ox, oy, x0, y0, x1, y1, mode) {
  mode = mode || 'all';
  wcFlush();
  const TX = +$('#ptx').value,
    LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    lk = +$('#lk').value;
  if (mode === 'all' || mode === 'notrees') drawStairs(c, z, ox, oy, x0, y0, x1, y1);
  const list = PR.filter(p => {
    const m = p.t === 'l' ? 6 : p.t === 't' ? 3 : isCamp(p) ? (p.t === 'W' ? 8 : 5) : isFurn(p) ? 3 : 1;
    return p.x >= x0 - m && p.x < x1 + m && p.y >= y0 - m && p.y < y1 + m;
  }).sort((a, b) => a.y - b.y);
  // Each prop is drawn once per zoom/look into a small sprite and reused.
  const tf = c.getTransform ? c.getTransform() : null,
    sc = tf ? Math.hypot(tf.a, tf.b) || 1 : 1,
    zq = Math.pow(2, Math.ceil(Math.log2(z * sc) - 1e-6)),
    SPK = [th.k, zq, TX, LA, lk, $('#pnt').value].join();
  if (SPC.k !== SPK || SPC.m.size > 5000) {
    SPC.k = SPK;
    SPC.m = new Map();
  }
  const bsh = PR.filter(q => q.t === 'b'),
    inU = p =>
      S.r[cl(p.y | 0, 0, H - 1) * W + cl(p.x | 0, 0, W - 1)] === 4 ||
      bsh.some(q => Math.hypot(q.x - p.x, q.y - p.y) < q.s * 0.36 + 0.15);
  if (mode !== 'trees') {
    for (const p of list) {
      if (p.t !== 'r' || (mode === 'urocks') !== (mode !== 'all' && inU(p))) continue;
      const px = ox + p.x * z,
        py = oy + p.y * z,
        {vi, sq, q} = pvar(p),
        bi = bAt(p.x, p.y) || 0,
        T = TB(bi),
        winter = seasonOf(T) === 'w',
        aq = aqOf(p),
        key = 'r|' + sq + '|' + vi + '|' + bi + (winter ? 'w' : '') + '|' + $('#pol').value + '|' + aq;
      let sp = SPC.m.get(key);
      if (!sp) {
        const r = sq * z * 0.24,
          E = r * 1.9 + 2,
          n = Math.ceil((2 * E * zq) / z);
        if (n > 1024) {
          drawRot(c, p, px, py, lx, ly, (g, X, Y, Lx, Ly) =>
            rockArt(g, q, X, Y, p.s * z * 0.24, z, Lx, Ly, lk, T, winter)
          );
          continue;
        }
        const [Lx, Ly] = rotL(lx, ly, aq * AQ),
          cs = document.createElement('canvas');
        cs.width = cs.height = Math.max(1, n);
        const g = SCTX(cs);
        g.scale(n / (2 * E), n / (2 * E));
        rockArt(g, q, E, E, r, z, Lx, Ly, lk, T, winter);
        wcSprite(g, n, Lx, Ly, T, 'ink');
        sp = {cs, Em: E / z};
        SPC.m.set(key, sp);
      }
      drawSpr(c, sp.cs, px, py, (sp.Em * z * p.s) / sq, p.a || 0);
    }
    if (mode === 'urocks') return;
    furnProps(c, z, ox, oy, list.filter(isFurn), lx, ly, lk, zq);
    campProps(c, z, ox, oy, list.filter(isCamp), lx, ly, lk, zq);
    natProps(
      c,
      z,
      ox,
      oy,
      list.filter(q => 'lkhs'.indexOf(q.t) >= 0),
      zq,
      lx,
      ly,
      lk
    );
  }
  if (mode !== 'notrees')
    natTrees(
      c,
      z,
      ox,
      oy,
      list.filter(q => q.t === 't'),
      zq,
      TX,
      lx,
      ly,
      lk
    );
}
function ghost(c) {
  if (rmv() || !hv || hv.x < 0 || hv.y < 0 || hv.x >= W || hv.y >= H) return;
  const x = Math.floor(hv.x),
    y = Math.floor(hv.y),
    sp = PR,
    ss = ST,
    z = view.z,
    pt = $('#pty').value;
  c.save();
  c.globalAlpha = 0.55;
  if (tool === 'prop' && pt === 'b') {
    c.fillStyle = '#4a7a3c';
    c.strokeStyle = '#1d2b14';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(view.x + (x + 0.5) * z, view.y + (y + 0.5) * z, +$('#psz').value * 0.36 * z, 0, 7);
    c.fill();
    c.stroke();
    c.restore();
    return;
  }
  // one reused ghost prop, so its cached sprite survives from one mouse move to the next
  if (tool === 'prop') {
    const gp = ghost.p || (ghost.p = {sd: 4242});
    gp.x = x + 0.5;
    gp.y = y + 0.5;
    gp.t = pt;
    gp.s = +$('#psz').value;
    PR = [gp];
    ST = [];
  } else {
    const dv = $('#sdr').value;
    PR = [];
    ST = [dv === 'l' ? {x, y, d: 0, k: 'l'} : {x, y, d: dv === 'a' ? 0 : +dv}];
  }
  try {
    drawProps(c, z, view.x, view.y, x, y, x + 1, y + 1, 'all');
  } finally {
    PR = sp;
    ST = ss;
    c.restore();
  }
}
let LOGD = null;
function addProp(p) {
  const x = Math.floor(p.x),
    y = Math.floor(p.y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const hs = q => Math.round(q * 2) / 2;
  if ($('#pty').value === 'l' && !rmv()) {
    if (p === start) {
      const ax = hs(p.x),
        ay = hs(p.y);
      LOGD = {x: ax, y: ay, x1: ax + 1.5, y1: ay, t: 'l', s: +$('#psz').value, sd: (Math.random() * 1e6) | 0};
      PR.push(LOGD);
    } else if (LOGD) {
      const ex = hs(p.x),
        ey = hs(p.y);
      if (Math.hypot(ex - LOGD.x, ey - LOGD.y) >= 1) {
        LOGD.x1 = ex;
        LOGD.y1 = ey;
      }
    }
    return;
  }
  const has = PR.some(q => Math.floor(q.x) === x && Math.floor(q.y) === y);
  if (rmv()) {
    PR = PR.filter(q => Math.floor(q.x) !== x || Math.floor(q.y) !== y);
    return;
  }
  if (!has) {
    const np = {x: x + 0.5, y: y + 0.5, t: $('#pty').value, s: +$('#psz').value, sd: (Math.random() * 1e6) | 0};
    if (isCamp(np)) np.a = campAngle(np.t);
    if (isFurn(np)) {
      np.a = 0;
      np.L = {Ft: 2, Fk: 3, Fn: 2, Fs: 2, Fr: 3, Fg: 2}[np.t] || 1;
      if (np.t === 'Fr') np.D = 2;
      if (np.t === 'Fs') np.v = Math.floor(Math.random() * 3);
      if (np.t === 'Fn') np.v = 1;
    }
    PR.push(np);
  }
}
function addStairs(p) {
  const cx = Math.floor(p.x),
    cy = Math.floor(p.y);
  if (cx < 0 || cy < 0 || cx >= W || cy >= H) return;
  const n = +$('#bsz').value,
    o = (n - 1) >> 1;
  let d = $('#sdr').value;
  const lk = d === 'l';
  if (lk) d = '0';
  if (d === 'a') {
    const ev = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -99 : S.e[y * W + x]),
      e0 = ev(cx, cy);
    let best = -1,
      bv = e0;
    [
      [0, -1, 0],
      [1, 0, 1],
      [0, 1, 2],
      [-1, 0, 3]
    ].forEach(([dx, dy, k]) => {
      const v = ev(cx + dx, cy + dy);
      if (v > bv) {
        bv = v;
        best = k;
      }
    });
    if (best < 0) {
      let lo = e0,
        lk = -1;
      [
        [0, -1, 2],
        [1, 0, 3],
        [0, 1, 0],
        [-1, 0, 1]
      ].forEach(([dx, dy, k]) => {
        const v = ev(cx + dx, cy + dy);
        if (v > -99 && v < lo) {
          lo = v;
          lk = k;
        }
      });
      best = lk < 0 ? 0 : lk;
    }
    d = best;
  } else d = +d;
  for (let a = 0; a < n; a++) {
    const x = d % 2 ? cx : cx + a - o,
      y = d % 2 ? cy + a - o : cy;
    ST = ST.filter(s => s.x !== x || s.y !== y);
    if (!rmv() && x >= 0 && y >= 0 && x < W && y < H) ST.push(lk ? {x, y, d, k: 'l'} : {x, y, d});
  }
}
