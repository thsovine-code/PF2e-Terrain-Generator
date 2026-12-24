// ===== Roofs: ridges, hips and valleys, tiles, dormers, tower cones, chimney smoke, striped awnings =====
// A building's footprint is cut into rectangles (bRects). The biggest carries the main roof; each other one is a wing whose
// ridge runs into the roof it stands against, so the two meet in valleys, or a lean-to where it is too shallow for a ridge
// of its own (roofPlan). Every slope is painted by roofPlane: lit by the one sun, laid in courses, a few tiles off colour.
// A finished roof is kept as a picture per building until the zoom or the look changes (drawRoofs), like the props.
const RFP = {
    t: ['#c4a25e', '#b7995c', '#ad966a', '#cbb070'],
    s: ['#8a6a50', '#7d6b5a', '#957456', '#716152'],
    l: ['#66758c', '#5a6d88', '#6b7480', '#66776f'],
    c: ['#b3613f', '#a65440', '#8c4d58', '#bd7449']
  },
  CLOTH = ['#b4483a', '#3f6a96', '#5b7f4a', '#c08a34', '#7a4a78'],
  ROV = 0.18;
// what a building's roof is made of: the owner's choice, or the usual for its kind, with some clay tile about town
function roofLook(b) {
  const D_ = BKD[b.k] || BKD.house,
    win = seasonOf(th) === 'w';
  let rt = b.rt || D_.rf;
  if (
    !b.rt &&
    !b.ruin &&
    (rt === 'l' || rt === 's') &&
    /^(town|manor|tavern|shop)$/.test(b.k) &&
    hash(b.sd, 2, 4801) < 0.36
  )
    rt = 'c';
  const P = RFP[rt] || RFP.s;
  let col = mixX(P[Math.floor(hash(b.sd, 1, 4801) * P.length)], '#000000', (hash(b.sd, 4, 4801) - 0.35) * 0.16);
  if (b.ruin) col = mixX(col, '#5d5a52', 0.3);
  const bare = col;
  if (win) col = mixX(col, '#eef2f5', 0.72);
  return {
    rt,
    base: col,
    win,
    moss: !win && rt !== 'c' && hash(b.sd, 5, 4801) < (b.ruin ? 1 : 0.4),
    cap: win
      ? mixX(bare, '#f4f7fa', 0.8)
      : rt === 't'
        ? mixX(bare, '#6d552c', 0.35)
        : rt === 's'
          ? mixX(bare, '#d9c19a', 0.4)
          : mixX(bare, '#f1e8d6', 0.72)
  };
}
// The pieces of a roof in the order to paint them. Each has pl (slopes: pts, f the way it faces, o e d its corner, the line
// of the eave and the way up, dp the length of the slope), cap (ridges and hips), val (valleys), and dm (dormers).
function roofPlan(b) {
  const R = bRects(b),
    D_ = BKD[b.k] || BKD.house,
    hip = !!D_.hip || ((b.k === 'house' || b.k === 'tavern' || b.k === 'farm') && hash(b.sd, 3, 4801) < 0.35),
    K = (hip ? 1 : 0) + '|' + b.k + '|' + (b.dr ?? '') + '|' + (b.ch || '') + '|' + b.sd;
  if (R.plan && R.pk === K) return R.plan;
  const w = b.x1 - b.x0 + 1,
    m = b.mk,
    M = (x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && (!m || m[(y - b.y0) * w + x - b.x0] === '1'),
    out = [],
    free = ([a0, b0, a1, b1], s) => {
      let n = 0,
        t = 0;
      if (s % 2 === 0)
        for (let x = a0; x <= a1; x++) {
          t++;
          if (M(x, s ? b1 + 1 : b0 - 1)) n++;
        }
      else
        for (let y = b0; y <= b1; y++) {
          t++;
          if (M(s === 3 ? a0 - 1 : a1 + 1, y)) n++;
        }
      return n * 2 < t;
    };
  R.forEach((r, n) => {
    const B = [r[0], r[1], r[2] + 1, r[3] + 1],
      fr = [0, 1, 2, 3].map(s => free(r, s));
    let par = null,
      cs = -1,
      bl = 0; // the roof it leans on, and by which side
    for (const q of out)
      for (let s = 0; s < 4; s++) {
        const Q = q.B,
          l =
            s % 2
              ? B[s === 3 ? 0 : 2] === Q[s === 3 ? 2 : 0]
                ? Math.min(B[3], Q[3]) - Math.max(B[1], Q[1])
                : 0
              : B[s ? 3 : 1] === Q[s ? 1 : 3]
                ? Math.min(B[2], Q[2]) - Math.max(B[0], Q[0])
                : 0;
        if (l > bl) {
          bl = l;
          par = q;
          cs = s;
        }
      }
    const wd = cs % 2 ? B[3] - B[1] : B[2] - B[0],
      dep = cs % 2 ? B[2] - B[0] : B[3] - B[1],
      lean = par && (dep <= 2 || dep < wd * 0.42),
      hz = par ? cs % 2 === 1 : B[2] - B[0] >= B[3] - B[1],
      v_ = s => (!par || (fr[s] && s !== cs) ? ROV : 0),
      X = [B[0] - v_(3), B[1] - v_(0), B[2] + v_(1), B[3] + v_(2)],
      it = {B, X, hz, lean: !!lean, n, cs, par, pl: [], cap: [], val: [], dm: [], half: 0, end: ['g', 'g']},
      A0 = hz ? X[0] : X[1],
      A1 = hz ? X[2] : X[3],
      C0 = hz ? X[1] : X[0],
      C1 = hz ? X[3] : X[2],
      T = (a, c) => (hz ? [a, c] : [c, a]),
      ad = (pts, f, o, e, d, dp) =>
        it.pl.push({pts: pts.map(p => T(...p)), f: T(...f), o: T(...o), e: T(...e), d: T(...d), dp});
    if (lean) {
      const near = cs === 0 || cs === 3 ? A0 : A1,
        far = cs === 0 || cs === 3 ? A1 : A0,
        g = Math.sign(far - near);
      ad(
        [
          [far, C0],
          [far, C1],
          [near, C1],
          [near, C0]
        ],
        [g, 0],
        [far, C0],
        [0, 1],
        [-g, 0],
        Math.abs(far - near)
      );
      it.but = [T(near, C0), T(near, C1), T(g, 0)];
      out.splice(out.indexOf(par), 0, it);
      return;
    }
    const mid = (C0 + C1) / 2,
      half = (it.half = (C1 - C0) / 2);
    let after = true;
    const E = it.end;
    for (const k of [0, 1]) {
      const s = hz ? (k ? 1 : 3) : k ? 2 : 0;
      if (par && s === cs) {
        // an end that stands against its parent: into a slope it makes valleys, against a gable it stops
        const onEave = par.hz !== hz,
          ph = par.lean
            ? 0
            : onEave
              ? par.half
              : par.end[par.hz ? (cs === 3 ? 1 : 0) : cs === 0 ? 1 : 0] === 'h'
                ? par.half
                : 0;
        if (ph) {
          E[k] = 'v';
          it.vh = Math.min(half, ph * 0.92);
        } else {
          E[k] = 'b';
          after = false;
        }
      } else E[k] = hip && fr[s] ? 'h' : 'g';
    }
    const hd = Math.min(half, (A1 - A0) / (E[0] === 'h' && E[1] === 'h' ? 2 : 1.15)),
      in_ = k => (E[k] === 'h' ? hd : E[k] === 'v' ? -it.vh : 0),
      ra = A0 + in_(0),
      rb = A1 - in_(1);
    it.ra = ra;
    it.rb = rb;
    it.mid = mid;
    ad(
      [
        [A0, C0],
        [A1, C0],
        [rb, mid],
        [ra, mid]
      ],
      [0, -1],
      [A0, C0],
      [1, 0],
      [0, 1],
      half
    );
    ad(
      [
        [A0, C1],
        [A1, C1],
        [rb, mid],
        [ra, mid]
      ],
      [0, 1],
      [A0, C1],
      [1, 0],
      [0, -1],
      half
    );
    if (rb - ra > 0.05) it.cap.push([T(ra, mid), T(rb, mid)]);
    if (E[0] === 'h') {
      ad(
        [
          [A0, C0],
          [ra, mid],
          [A0, C1]
        ],
        [-1, 0],
        [A0, C0],
        [0, 1],
        [1, 0],
        hd
      );
      it.cap.push([T(A0, C0), T(ra, mid)], [T(A0, C1), T(ra, mid)]);
    }
    if (E[1] === 'h') {
      ad(
        [
          [A1, C0],
          [rb, mid],
          [A1, C1]
        ],
        [1, 0],
        [A1, C0],
        [0, 1],
        [-1, 0],
        hd
      );
      it.cap.push([T(A1, C0), T(rb, mid)], [T(A1, C1), T(rb, mid)]);
    }
    for (const k of [0, 1])
      if (E[k] === 'v')
        it.val.push([T(k ? A1 : A0, C0), T(k ? rb : ra, mid)], [T(k ? A1 : A0, C1), T(k ? rb : ra, mid)]);
      else if (E[k] === 'b') it.but = [T(k ? A1 : A0, C0), T(k ? A1 : A0, C1), T(k ? -1 : 1, 0)];
    if (!par) out.push(it);
    else out.splice(out.indexOf(par) + (after ? 1 : 0), 0, it);
  });
  // dormers along the slope toward the street, clear of wings and the chimney; a chapel has a bell turret on its ridge instead
  if (!b.ruin && /^(town|manor|tavern|house|guard)$/.test(b.k))
    for (const it of out) {
      if (it.lean || it.half < 2.3 || it.rb - it.ra < 1.6) continue;
      const want = b.dr == null ? -1 : b.dr,
        side = it.hz
          ? want === 0
            ? 0
            : want === 2
              ? 1
              : hash(b.sd, it.n, 4803) < 0.5
                ? 0
                : 1
          : want === 3
            ? 0
            : want === 1
              ? 1
              : hash(b.sd, it.n, 4803) < 0.5
                ? 0
                : 1;
      if (hash(b.sd, it.n, 4804) < 0.25) continue;
      const L = it.rb - it.ra,
        n = cl(Math.floor((L + 1.4) / 3.1), 1, 4),
        c0 = it.hz ? it.X[side ? 3 : 1] : it.X[side ? 2 : 0],
        g = side ? -1 : 1;
      for (let k = 0; k < n; k++) {
        const a = it.ra + (L * (k + 0.5)) / n,
          c = c0 + g * it.half * 0.36,
          p = it.hz ? [a, c] : [c, a];
        if (b.ch && Math.hypot(b.ch[0] - p[0], b.ch[1] - p[1]) < 1.6) continue;
        if (
          out.some(
            o =>
              o !== it &&
              (o.par === it || (o.n < it.n && !o.lean)) &&
              p[0] > o.X[0] - 1.2 &&
              p[0] < o.X[2] + 1.2 &&
              p[1] > o.X[1] - 1.6 - (o.vh || 0) &&
              p[1] < o.X[3] + 1.6 + (o.vh || 0)
          )
        )
          continue;
        it.dm.push({x: p[0], y: p[1], dx: it.hz ? 0 : -g, dy: it.hz ? -g : 0});
      }
    }
  if (b.k === 'chapel' && !b.ruin) {
    const it = out.find(o => !o.par);
    if (it && it.half > 1.4) {
      const near = b.dr === 0 || b.dr === 3 ? 0 : b.dr == null ? (hash(b.sd, 6, 4803) < 0.5 ? 0 : 1) : 1,
        a = near ? it.rb - 0.9 : it.ra + 0.9;
      it.tur = it.hz ? [a, it.mid] : [it.mid, a];
    }
  }
  R.plan = out;
  R.pk = K;
  return out;
}
// One slope of roof.
function roofPlane(c, pl, Lk, z, sd) {
  const {pts, f, o, e, d, dp} = pl,
    {rt, base, win} = Lk,
    iz = 1 / z,
    path = new Path2D(),
    q = pts.map(([x, y]) => [(x - o[0]) * e[0] + (y - o[1]) * e[1], (x - o[0]) * d[0] + (y - o[1]) * d[1]]),
    at = (u, v) => [o[0] + e[0] * u + d[0] * v, o[1] + e[1] * u + d[1] * v],
    span = v => {
      let a = 1e9,
        b = -1e9;
      for (let i = 0; i < q.length; i++) {
        const s = q[i],
          t = q[(i + 1) % q.length];
        if (s[1] <= v === t[1] <= v) continue;
        const u = s[0] + ((t[0] - s[0]) * (v - s[1])) / (t[1] - s[1]);
        if (u < a) a = u;
        if (u > b) b = u;
      }
      return [a, b];
    };
  pts.forEach((p, k) => (k ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
  path.closePath();
  // pitched about 40 degrees the way it faces, lit like any other surface
  const col = sunTone(base, sunShade(f[0] * 0.64, f[1] * 0.64, 0.77), 1.3, 3),
    sp = {t: 0.2, s: 0.21, l: 0.17, c: 0.24}[rt] || 0.2,
    tw = {s: 0.24, l: 0.22, c: 0.17}[rt] || 0.28,
    rows = Math.ceil(dp / sp),
    lc = mixX(col, '#000000', win ? 0.14 : 0.42),
    hc = mixX(col, '#ffffff', win ? 0.3 : 0.2),
    line = (P, a, b) => {
      P.moveTo(a[0], a[1]);
      P.lineTo(b[0], b[1]);
    };
  c.fillStyle = col;
  c.fill(path);
  c.save();
  c.clip(path);
  c.lineCap = 'butt';
  if (rt === 't') {
    const D_ = [new Path2D(), new Path2D(), new Path2D()],
      n = Math.round(Math.max(...q.map(p => p[0])) * dp * (z < 14 ? 12 : 26));
    for (let k = 0; k < n; k++) {
      const v = hash(sd, k, 4812) * dp,
        [a, b] = span(v);
      if (b < a) continue;
      const u = a + hash(sd, k, 4811) * (b - a),
        j = (hash(sd, k, 4813) - 0.5) * 0.06;
      line(D_[k % 3], at(u, v), at(u + j, v + 0.17));
    }
    c.lineWidth = 0.028;
    c.globalAlpha = win ? 0.22 : 0.5;
    c.strokeStyle = lc;
    c.stroke(D_[0]);
    c.strokeStyle = hc;
    c.stroke(D_[1]);
    c.strokeStyle = mixX(col, '#7a5a26', 0.45);
    c.stroke(D_[2]);
    // the thatch lies in thick layers, each with a ragged lower edge
    const B = new Path2D();
    for (let k = 3; k < rows; k += 4) {
      const [a, b] = span(k * sp);
      let on = 0;
      for (let u = a; u <= b; u += 0.16) {
        const p = at(u, k * sp + (hash(sd + k, Math.round(u * 9), 4817) - 0.5) * 0.09);
        on++ ? B.lineTo(p[0], p[1]) : B.moveTo(p[0], p[1]);
      }
    }
    c.strokeStyle = lc;
    c.lineWidth = 0.05;
    c.globalAlpha = win ? 0.25 : 0.5;
    c.stroke(B);
  } else {
    const T = [0, 1, 2, 3].map(() => new Path2D()),
      C = new Path2D(),
      J = new Path2D(),
      Hi = new Path2D(),
      fine = tw * z >= 3.2,
      quad = (P, u0, u1, v0, v1) => {
        const a = at(u0, v0),
          b = at(u1, v0),
          g = at(u1, v1),
          h = at(u0, v1);
        P.moveTo(a[0], a[1]);
        P.lineTo(b[0], b[1]);
        P.lineTo(g[0], g[1]);
        P.lineTo(h[0], h[1]);
        P.closePath();
      };
    for (let k = 0; k < rows; k++) {
      const v0 = k * sp,
        v1 = Math.min(dp, v0 + sp),
        A = span(v0 + 1e-4),
        B = span(v1 - 1e-4),
        a = Math.min(A[0], B[0]),
        b = Math.max(A[1], B[1]);
      if (b <= a) continue;
      if (k) line(C, at(a, v0), at(b, v0));
      if (!fine && k % 2) continue;
      const of = rt === 'c' ? 0 : ((k % 2) * tw) / 2;
      for (let j = Math.floor((a - of) / tw); j * tw + of < b; j++) {
        const jj = rt === 'c' ? 0 : (hash(sd + k, j, 4815) - 0.5) * tw * (rt === 's' ? 0.5 : 0.25),
          u = j * tw + of + jj,
          h = hash(sd + k * 131, j, 4816);
        if (fine) line(J, at(u, v0), at(u, v1));
        if (h < 0.3) quad(T[h < 0.11 ? 0 : h < 0.16 ? 1 : h < 0.26 ? 2 : 3], u, u + tw, v0, v1);
        if (rt === 'c' && fine) line(Hi, at(u + tw * 0.42, v0 + 0.03), at(u + tw * 0.42, v1 - 0.02));
      }
    }
    c.globalAlpha = win ? 0.35 : 0.8;
    [
      mixX(col, '#000000', 0.17),
      mixX(col, rt === 'c' ? '#d9a05a' : '#7f8a5c', 0.22),
      mixX(col, '#ffffff', 0.13),
      mixX(col, rt === 'l' ? '#7d6c8c' : '#3d2a20', 0.24)
    ].forEach((k, j) => {
      c.fillStyle = k;
      c.fill(T[j]);
    });
    c.strokeStyle = lc;
    c.lineWidth = rt === 'c' ? 0.03 : 0.024;
    c.globalAlpha = win ? 0.25 : rt === 'c' ? 0.45 : 0.6;
    c.stroke(C);
    c.lineWidth = rt === 'c' ? 0.03 : 0.018;
    c.globalAlpha = win ? 0.2 : rt === 'c' ? 0.55 : 0.5;
    c.stroke(J);
    if (rt === 'c') {
      c.strokeStyle = hc;
      c.globalAlpha = 0.55;
      c.lineWidth = 0.045;
      c.stroke(Hi);
    }
  }
  // darker toward the eave, paler toward the ridge
  const p0 = at(0, 0),
    p1 = at(0, dp),
    g = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
  g.addColorStop(0, 'rgba(24,16,8,.3)');
  g.addColorStop(0.35, 'rgba(24,16,8,.03)');
  g.addColorStop(0.8, 'rgba(255,250,235,0)');
  g.addColorStop(1, 'rgba(255,250,235,.16)');
  c.globalAlpha = 1;
  c.fillStyle = g;
  c.fill(path);
  if (Lk.moss) {
    const G = new Path2D(),
      L = Math.max(...q.map(p => p[0]));
    for (let k = 0; k < Math.round(L * 1.1); k++) {
      const v = hash(sd, k, 4821) ** 2 * dp * 0.9 + 0.05,
        [a, b] = span(v);
      if (b <= a || hash(sd, k, 4823) < 0.35) continue;
      const u = a + (b - a) * hash(sd, k, 4822);
      for (let j = 0; j < 5; j++) {
        const p = at(u + (hash(sd + k, j, 4824) - 0.5) * 0.6, v + (hash(sd + k, j, 4825) - 0.5) * 0.3),
          r = 0.05 + 0.09 * hash(sd + k, j, 4826);
        G.moveTo(p[0] + r, p[1]);
        G.arc(p[0], p[1], r, 0, 7);
      }
    }
    c.fillStyle = 'rgba(98,118,58,.42)';
    c.fill(G);
  }
  c.restore();
  c.strokeStyle = th.ink;
  c.lineWidth = LWm(z) * 0.5 * iz;
  c.globalAlpha = 0.6;
  c.stroke(path);
  c.globalAlpha = 1;
}
// capstones along ridges and hips: pale stone on slate and tile, a board on shingles, a cut and pegged roll of straw on thatch
function roofCaps(c, segs, Lk, z, lx, ly, k_) {
  if (!segs.length) return;
  const iz = 1 / z,
    O = LWm(z) * 0.42 * iz,
    w = (Lk.rt === 't' ? 0.34 : Lk.rt === 's' ? 0.13 : 0.17) * (k_ || 1),
    P = new Path2D();
  for (const [a, b] of segs) {
    P.moveTo(a[0], a[1]);
    P.lineTo(b[0], b[1]);
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.translate(-lx * 0.06, -ly * 0.06);
  c.strokeStyle = `rgba(${th.sh},.35)`;
  c.lineWidth = w + 2 * O;
  c.stroke(P);
  c.restore();
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = th.ink;
  c.lineWidth = w + 2 * O;
  c.stroke(P);
  c.strokeStyle = Lk.cap;
  c.lineWidth = w;
  c.stroke(P);
  c.lineCap = 'butt';
  if (Lk.rt !== 's') {
    c.setLineDash(Lk.rt === 't' ? [0.035, 0.13] : [0.026, 0.24]);
    c.strokeStyle = th.ink;
    c.globalAlpha = Lk.rt === 't' ? 0.35 : 0.5;
    c.lineWidth = w;
    c.stroke(P);
    c.setLineDash([]);
  }
  c.translate(lx * w * 0.22, ly * w * 0.22);
  c.globalAlpha = 0.4;
  c.strokeStyle = '#fffaf0';
  c.lineWidth = w * 0.24;
  c.stroke(P);
  c.restore();
}
// a pointed roof over any convex outline: a cone when it has many sides, a pyramid when it has few
function roofCone(c, P, Lk, z, lx, ly, sd) {
  const n = P.length;
  let A = 0,
    cx = 0,
    cy = 0;
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n],
      k = a[0] * b[1] - b[0] * a[1];
    A += k;
    cx += (a[0] + b[0]) * k;
    cy += (a[1] + b[1]) * k;
  }
  cx /= 3 * A;
  cy /= 3 * A;
  const S_ = new Path2D(),
    hips = [],
    few = n <= 8;
  P.forEach((p, k) => (k ? S_.lineTo(p[0], p[1]) : S_.moveTo(p[0], p[1])));
  S_.closePath();
  c.save();
  c.translate(-lx * 0.22, -ly * 0.22);
  c.fillStyle = `rgba(${th.sh},.4)`;
  c.fill(S_);
  c.restore();
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.02) continue;
    const e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      g = A > 0 ? 1 : -1,
      d = [-e[1] * g, e[0] * g];
    roofPlane(
      c,
      {pts: [a, b, [cx, cy]], f: [-d[0], -d[1]], o: a, e, d, dp: (cx - a[0]) * d[0] + (cy - a[1]) * d[1]},
      few ? Lk : {...Lk, moss: false},
      z,
      sd + (few ? i * 17 : 0)
    );
    if (few) hips.push([a, [cx, cy]]);
  }
  {
    const R = Math.sqrt(Math.abs(A) / 6.28),
      g = c.createLinearGradient(cx + lx * R, cy + ly * R, cx - lx * R, cy - ly * R);
    g.addColorStop(0, 'rgba(255,248,226,.2)');
    g.addColorStop(0.45, 'rgba(255,248,226,0)');
    g.addColorStop(0.55, 'rgba(16,12,20,0)');
    g.addColorStop(1, 'rgba(16,12,20,.3)');
    c.fillStyle = g;
    c.fill(S_);
  }
  c.strokeStyle = th.ink;
  c.lineWidth = LWm(z) / z;
  c.stroke(S_);
  if (few) roofCaps(c, hips, Lk, z, lx, ly, 0.8);
  c.fillStyle = Lk.cap;
  c.beginPath();
  c.arc(cx, cy, few ? 0.11 : 0.16, 0, 7);
  c.fill();
  c.lineWidth = (LWm(z) * 0.7) / z;
  c.stroke();
}
// Striped cloth in its own frame: along x from -w/2 to w/2, falling away from y0 to y1, a scalloped hem at y1.
function awning(c, w, y0, y1, col, ow, win) {
  const n = Math.max(3, Math.round(w / 0.2) | 1),
    s = w / n,
    g = Math.sign(y1 - y0),
    P = new Path2D();
  P.moveTo(-w / 2, y0);
  P.lineTo(w / 2, y0);
  for (let k = n; k > 0; k--) {
    const x = -w / 2 + k * s;
    P.lineTo(x, y1);
    P.arc(x - s / 2, y1, s / 2, g > 0 ? 0 : 0, Math.PI, g < 0);
  }
  P.closePath();
  c.save();
  c.clip(P);
  const cr = win ? '#f3f3ee' : '#efe4cb',
    cc = win ? mixX(col, '#f3f3ee', 0.35) : col,
    h = y1 - y0 + g * s;
  for (let k = 0; k < n; k++) {
    c.fillStyle = k % 2 ? cr : cc;
    c.fillRect(-w / 2 + k * s, y0, s + 0.004, h);
  }
  const G = c.createLinearGradient(0, y0, 0, y1);
  G.addColorStop(0, 'rgba(255,250,235,.16)');
  G.addColorStop(0.7, 'rgba(40,28,16,.06)');
  G.addColorStop(1, 'rgba(40,28,16,.3)');
  c.fillStyle = G;
  c.fillRect(-w / 2, y0, w, h);
  c.restore();
  c.strokeStyle = th.ink;
  c.lineWidth = ow;
  c.stroke(P);
}
// Everything of one building's roof, in squares.
function roofArt(c, b, z, lx, ly, lk) {
  const iz = 1 / z,
    ink = th.ink,
    Lk = roofLook(b),
    Pl = roofPlan(b),
    w = b.x1 - b.x0 + 1,
    m = b.mk,
    M = (x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && (!m || m[(y - b.y0) * w + x - b.x0] === '1'),
    night = $('#tod').value !== 'd' && bLit(b);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // wooden steps outside the outer doors, so the ways in still read with the roof on, and awnings over a shop's windows
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) {
      if (!M(x, y)) continue;
      for (let s = 0; s < 4; s++) {
        if (M(x + BDX[s], y + BDY[s])) continue;
        const v = eGet(eRef(x, y, s));
        if (v & W_DOOR) {
          const cx = x + 0.5 + BDX[s] * 0.78,
            cy = y + 0.5 + BDY[s] * 0.78,
            hw_ = s % 2 ? 0.13 : 0.36,
            hh_ = s % 2 ? 0.36 : 0.13;
          c.lineWidth = LWm(z) * 0.6 * iz;
          c.fillStyle = mixX('#8a6748', th.t[1], 0.12);
          c.fillRect(cx - hw_, cy - hh_, hw_ * 2, hh_ * 2);
          c.strokeStyle = ink;
          c.strokeRect(cx - hw_, cy - hh_, hw_ * 2, hh_ * 2);
        } else if (
          v & W_WINDOW &&
          !b.ruin &&
          (b.k === 'shop' || (b.k === 'tavern' && hash(b.sd, 7, 4801) < 0.4)) &&
          (b.dr == null || b.dr === s)
        ) {
          c.save();
          c.translate(x + 0.5 + BDX[s] * 0.5, y + 0.5 + BDY[s] * 0.5);
          c.rotate(Math.atan2(BDY[s], BDX[s]) - Math.PI / 2);
          c.fillStyle = `rgba(${th.sh},.35)`;
          c.fillRect(-0.55, 0.2, 1.2, 0.72);
          awning(c, 1.16, 0.1, 0.68, CLOTH[Math.floor(hash(b.sd, 8, 4801) * CLOTH.length)], LWm(z) * 0.6 * iz, Lk.win);
          c.restore();
        }
      }
    }
  // where an old roof has fallen in, the rafters show
  const hole = [];
  if (b.ruin)
    for (const it of Pl) {
      const n = it.lean ? 1 : 1 + Math.floor(((it.X[2] - it.X[0]) * (it.X[3] - it.X[1])) / 22);
      for (let k = 0; k < n; k++) {
        const h = j => hash(b.sd + k * 31 + it.n * 7, j, 4830),
          x = it.X[0] + 0.8 + (it.X[2] - it.X[0] - 1.6) * h(1),
          y = it.X[1] + 0.8 + (it.X[3] - it.X[1] - 1.6) * h(2),
          R = 0.6 + 0.9 * h(3),
          p = [];
        for (let j = 0; j < 13; j++) {
          const a = (j / 13) * 6.283,
            r = R * (0.65 + 0.5 * h(5 + j));
          p.push([
            cl(x + Math.cos(a) * r * 1.2, it.X[0] + 0.14, it.X[2] - 0.14),
            cl(y + Math.sin(a) * r, it.X[1] + 0.14, it.X[3] - 0.14)
          ]);
        }
        hole.push(p);
      }
    }
  c.save();
  for (const p of hole) {
    const Q = new Path2D();
    Q.rect(b.x0 - 2, b.y0 - 2, w + 4, b.y1 - b.y0 + 5);
    p.forEach((q, k) => (k ? Q.lineTo(q[0], q[1]) : Q.moveTo(q[0], q[1])));
    Q.closePath();
    c.clip(Q, 'evenodd');
  }
  for (const it of Pl) {
    it.pl.forEach((pl, k) => roofPlane(c, pl, Lk, z, b.sd + it.n * 101 + k * 37));
    if (it.but) {
      const [p, q, g] = it.but;
      c.save();
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(q[0] + g[0] * 0.3, q[1] + g[1] * 0.3);
      c.lineTo(p[0] + g[0] * 0.3, p[1] + g[1] * 0.3);
      c.closePath();
      c.fillStyle = 'rgba(20,14,8,.28)';
      c.fill();
      c.restore();
    }
    if (it.val.length) {
      c.strokeStyle = 'rgba(20,14,8,.3)';
      c.lineWidth = 0.26;
      c.beginPath();
      for (const [p, q] of it.val) {
        c.moveTo(p[0], p[1]);
        c.lineTo(q[0], q[1]);
      }
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = LWm(z) * 0.8 * iz;
      c.stroke();
    }
    // the edge of the roof, all but where it runs into another
    c.strokeStyle = ink;
    c.lineWidth = LWm(z) * 1.1 * iz;
    c.beginPath();
    const [X0, Y0, X1, Y1] = it.X,
      E = [
        [X0, Y0, X1, Y0],
        [X1, Y0, X1, Y1],
        [X0, Y1, X1, Y1],
        [X0, Y0, X0, Y1]
      ];
    E.forEach((q, s) => {
      if (it.par && s === it.cs && !it.but) return;
      c.moveTo(q[0], q[1]);
      c.lineTo(q[2], q[3]);
    });
    c.stroke();
    roofCaps(c, it.cap, Lk, z, lx, ly);
    for (const q of it.dm) {
      c.save();
      c.translate(q.x, q.y);
      c.rotate(Math.atan2(q.dy, q.dx) - Math.PI / 2); // +y now points down the slope
      const a = Math.atan2(q.dy, q.dx) - Math.PI / 2,
        ca = Math.cos(a),
        sa = Math.sin(a),
        Lx = lx * ca + ly * sa,
        Ly = -lx * sa + ly * ca,
        W2 = 0.52,
        poly = (...p) => {
          c.beginPath();
          p.forEach((v, k) => (k ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])));
          c.closePath();
        };
      poly([-W2, 0.3], [W2, 0.3], [W2, -0.55], [0, -1.1], [-W2, -0.55]);
      c.save();
      c.translate(-Lx * 0.2, -Ly * 0.2);
      c.fillStyle = `rgba(${th.sh},.4)`;
      c.fill();
      c.restore();
      c.fillStyle = mixX('#8d7a62', th.t[2], 0.3);
      c.fillRect(-W2 + 0.08, 0.1, 2 * W2 - 0.16, 0.26);
      c.fillStyle = night ? '#ffdf94' : Lk.win ? '#93a9ba' : '#43525f';
      c.fillRect(-0.26, 0.2, 0.52, 0.13);
      c.strokeStyle = ink;
      c.lineWidth = LWm(z) * 0.6 * iz;
      c.strokeRect(-W2 + 0.08, 0.1, 2 * W2 - 0.16, 0.26);
      for (const g of [-1, 1])
        roofPlane(
          c,
          {
            pts: [
              [g * W2, 0.22],
              [g * W2, -0.55],
              [0, -1.1],
              [0, 0.22]
            ],
            f: [g * ca, g * sa],
            o: [g * W2, 0.22],
            e: [0, -1],
            d: [-g, 0],
            dp: W2
          },
          {...Lk, moss: false},
          z,
          b.sd + Math.round(q.x * 7 + g)
        );
      c.restore();
      c.save();
      c.translate(q.x, q.y);
      c.rotate(a);
      roofCaps(
        c,
        [
          [
            [0, 0.2],
            [0, -1.05]
          ]
        ],
        Lk,
        z,
        Lx,
        Ly,
        0.7
      );
      c.restore();
    }
  }
  c.restore();
  if (hole.length) {
    for (const p of hole) {
      c.save();
      c.beginPath();
      p.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
      c.strokeStyle = ink;
      c.lineWidth = LWm(z) * 1.3 * iz;
      c.stroke();
      c.clip();
      const hz = Pl[0].hz,
        x0 = Math.min(...p.map(q => q[0])),
        x1 = Math.max(...p.map(q => q[0])),
        y0 = Math.min(...p.map(q => q[1])),
        y1 = Math.max(...p.map(q => q[1]));
      for (const [st, lw] of [
        [ink, 0.13],
        ['#7a5c41', 0.13 - LWm(z) * 0.7 * iz]
      ]) {
        c.strokeStyle = st;
        c.lineWidth = Math.max(0.04, lw);
        c.beginPath();
        for (let u = Math.ceil((hz ? x0 : y0) / 0.55) * 0.55; u < (hz ? x1 : y1); u += 0.55) {
          if (hz) {
            c.moveTo(u, y0);
            c.lineTo(u, y1);
          } else {
            c.moveTo(x0, u);
            c.lineTo(x1, u);
          }
        }
        c.stroke();
      }
      c.restore();
    }
  }
  for (const it of Pl)
    if (it.tur) {
      const [x, y] = it.tur,
        r = 0.72;
      c.save();
      c.translate(-lx * 0.5, -ly * 0.5);
      c.fillStyle = `rgba(${th.sh},.38)`;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
      c.restore();
      roofCone(
        c,
        [
          [x - r, y - r],
          [x + r, y - r],
          [x + r, y + r],
          [x - r, y + r]
        ],
        Lk,
        z,
        lx,
        ly,
        b.sd + 9
      );
    }
  if (b.ch) {
    const [hx, hy, s] = b.ch,
      cx = hx - BDX[s] * 0.3,
      cy = hy - BDY[s] * 0.3,
      R = 0.24;
    c.save();
    c.translate(-lx * 0.38, -ly * 0.38);
    c.fillStyle = `rgba(${th.sh},.4)`;
    c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.restore();
    const sc = mixX('#978f84', th.t[2], 0.3);
    c.strokeStyle = ink;
    c.lineWidth = LWm(z) * 0.7 * iz;
    c.fillStyle = litC(sc, -0.2, lk);
    c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.strokeRect(cx - R, cy - R, 2 * R, 2 * R);
    c.fillStyle = litC(sc, 0.5, lk);
    c.fillRect(cx - R * 0.8, cy - R * 0.8, R * 1.6, R * 1.6);
    c.fillStyle = '#231d1a';
    c.fillRect(cx - R * 0.45, cy - R * 0.45, R * 0.9, R * 0.9);
    c.lineWidth = LWn(z) * iz;
    c.strokeRect(cx - R * 0.45, cy - R * 0.45, R * 0.9, R * 0.9);
  }
}
// the towers of a castle that get a pointed roof when roofs are all on: [outline, piece]. Behind battlements it stands back
// from the parapet; over a round room it covers the walls.
function towerRoofs() {
  if ($('#rfm').value !== 'a') return [];
  const G = WOG || woLive();
  if (!G) return [];
  if (G.rf) return G.rf;
  return (G.rf = G.Q.filter(q => q.p.k === 't' || q.p.k === 'r')
    .map(q => {
      const P = q.p.P,
        x = P.reduce((a, p) => a + p[0], 0) / P.length,
        y = P.reduce((a, p) => a + p[1], 0) / P.length,
        R = Math.min(...P.map(p => Math.hypot(p[0] - x, p[1] - y)));
      const k = q.p.k === 'r' ? 1 + 0.16 / R : 1 - 0.36 / R;
      return R > 1.2 ? {q, P: P.map(p => [x + (p[0] - x) * k, y + (p[1] - y) * k]), x, y, R: R * k} : null;
    })
    .filter(Boolean));
}
// a wisp of smoke, drawn once for all chimneys: base at the left, drifting right
function smokeImg() {
  const F = smokeImg;
  if (F.c) return F.c;
  const c = (F.c = document.createElement('canvas'));
  c.width = 192;
  c.height = 112;
  const x = c.getContext('2d');
  for (let k = 0; k < 26; k++) {
    const t = k / 25,
      X = 12 + t * 146,
      Y = 56 + Math.sin(t * 5.4) * 15 * t + (hash(k, 1, 4840) - 0.5) * 26 * t,
      r = 7 + t * 24,
      a = 0.3 * Math.pow(1 - t, 0.9) * (0.35 + 0.65 * hash(k, 2, 4840)) * Math.min(1, 0.5 + t * 4),
      g = x.createRadialGradient(X, Y, 0, X, Y, r);
    g.addColorStop(0, `rgba(240,240,238,${a})`);
    g.addColorStop(1, 'rgba(240,240,238,0)');
    x.fillStyle = g;
    x.fillRect(X - r, Y - r, 2 * r, 2 * r);
  }
  return c;
}
const RSP = {m: new Map(), n: 0};
function drawRoofs(c, z, ox, oy, x0, y0, x1, y1, G) {
  const list = BL.filter(b => roofOn(b) && b.x1 >= x0 - 2 && b.x0 <= x1 + 1 && b.y1 >= y0 - 2 && b.y0 <= y1 + 1),
    tw = towerRoofs();
  if (!list.length && !tw.length) return;
  const LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    lk = +$('#lk').value,
    clip = new Path2D(),
    tf = c.getTransform ? c.getTransform() : null,
    sc = tf ? Math.hypot(tf.a, tf.b) || 1 : 1,
    q = z * sc;
  // a crisp drop shadow under every roof, laid before any roof so none falls across a neighbour; the soft cast shadow carries it further
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  {
    const sp = new Path2D(),
      o = 0.5;
    for (const b of list)
      for (const [a0, b0, a1, b1] of bRects(b))
        sp.rect(a0 - 0.14 - lx * o, b0 - 0.14 - ly * o, a1 - a0 + 1.28, b1 - b0 + 1.28);
    if (z >= 8) c.filter = `blur(${Math.max(1, z * 0.07)}px)`;
    c.fillStyle = `rgba(${th.sh},.45)`;
    c.fill(sp);
    c.filter = 'none';
  }
  c.restore();
  // each roof is drawn once per zoom and look and kept; very large ones (close up, or in an export) are drawn straight on
  const look = [
    th.k,
    q.toFixed(3),
    z.toFixed(3),
    LA,
    lk,
    sun().key,
    $('#ssn').value,
    $('#tod').value === 'd' ? 0 : 1
  ].join();
  if (RSP.k !== look || RSP.n > 2.4e7) {
    RSP.k = look;
    RSP.m.clear();
    RSP.n = 0;
  }
  for (const b of list) {
    const bx = b.x0 - 1.2,
      by = b.y0 - 1.2,
      bw = b.x1 - b.x0 + 3.4,
      bh = b.y1 - b.y0 + 3.4,
      w = Math.ceil(bw * q),
      h = Math.ceil(bh * q);
    for (const it of roofPlan(b))
      clip.rect(ox + it.X[0] * z, oy + it.X[1] * z, (it.X[2] - it.X[0]) * z, (it.X[3] - it.X[1]) * z);
    if (w > 1500 || h > 1500 || (tf && (tf.b || tf.c))) {
      c.save();
      c.translate(ox, oy);
      c.scale(z, z);
      roofArt(c, b, z, lx, ly, lk);
      c.restore();
      continue;
    }
    let dk = 0;
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++)
        for (let s = 0; s < 4; s++) {
          const v = eGet(eRef(x, y, s)) & 36;
          if (v) dk = (dk * 31 + (y * W + x) * 4 + s + v) | 0;
        }
    const key = [
      b.k,
      b.sd,
      b.x0,
      b.y0,
      b.x1,
      b.y1,
      b.mk || '',
      b.rt || '',
      b.ruin ? 1 : 0,
      b.dr ?? '',
      b.ch || '',
      dk
    ].join();
    let o = RSP.m.get(key);
    if (!o) {
      o = document.createElement('canvas');
      o.width = w;
      o.height = h;
      RSP.n += w * h;
      const g = o.getContext('2d');
      g.scale(q, q);
      g.translate(-bx, -by);
      roofArt(g, b, z, lx, ly, lk);
      RSP.m.set(key, o);
    }
    let X = ox + bx * z,
      Y = oy + by * z;
    if (tf) {
      X = (Math.round(X * tf.a + tf.e) - tf.e) / tf.a;
      Y = (Math.round(Y * tf.d + tf.f) - tf.f) / tf.d;
    }
    c.drawImage(o, X, Y, w / sc, h / sc);
  }
  // pointed roofs on a castle's towers
  if (tw.length) {
    const Lt = roofLook({k: 'guard', sd: (GEN.wo[0].c[0] || 0) + 7, rt: 'l'});
    c.save();
    c.translate(ox, oy);
    c.scale(z, z);
    c.lineJoin = 'round';
    for (const t of tw) {
      if (t.x + t.R < x0 - 1 || t.x - t.R > x1 + 1 || t.y + t.R < y0 - 1 || t.y - t.R > y1 + 1) continue;
      roofCone(c, t.P, Lt, z, lx, ly, t.q.p.c[0]);
      t.P.forEach((p, k) =>
        k ? clip.lineTo(ox + p[0] * z, oy + p[1] * z) : clip.moveTo(ox + p[0] * z, oy + p[1] * z)
      );
      clip.closePath();
    }
    c.restore();
  }
  // the grid stays readable across roofs
  if (G && G.on && G.ly !== 't') {
    c.save();
    c.clip(clip);
    drawGrid(c, z, ox, oy, x0, y0, x1, y1, G);
    c.restore();
  }
  // smoke from the houses with a fire lit, all drifting the same way
  const sm_ = smokeImg();
  for (const b of list) {
    if (!b.ch || b.ruin || hash(b.sd, 9, 4801) > 0.6) continue;
    const [hx, hy, s] = b.ch,
      l = 3.4 + 2 * hash(b.sd, 10, 4801);
    c.save();
    c.translate(ox + (hx - BDX[s] * 0.3) * z, oy + (hy - BDY[s] * 0.3) * z);
    c.rotate(-0.7 + 0.25 * (hash(b.sd, 11, 4801) - 0.5));
    c.globalAlpha = 0.85;
    c.drawImage(sm_, -l * 0.06 * z, -l * 0.29 * z, l * z, l * 0.583 * z);
    c.restore();
  }
}
// roofs cast shadow: the footprint raised to the eaves, rising to the ridge; a tower's roof to its point
function roofOcc(G, GW, GH, hs, e) {
  for (const b of BL) {
    if (!roofOn(b)) continue;
    for (const it of roofPlan(b)) {
      const [a0, b0, a1, b1] = it.B,
        hf = Math.max(1, it.hz ? (b1 - b0) / 2 : (a1 - a0) / 2),
        mid = it.hz ? (b0 + b1) / 2 : (a0 + a1) / 2;
      for (let gy = Math.max(0, b0 * G); gy < Math.min(GH, b1 * G); gy++)
        for (let gx = Math.max(0, a0 * G); gx < Math.min(GW, a1 * G); gx++) {
          const u = (gx + 0.5) / G,
            v = (gy + 0.5) / G,
            dd = Math.abs((it.hz ? v : u) - mid),
            k = gy * GW + gx,
            i = ((gy / G) | 0) * W + ((gx / G) | 0);
          hs[k] = Math.max(hs[k], e[i] + 5 + (it.lean ? 0 : 4 * Math.max(0, 1 - dd / hf)));
        }
    }
  }
  for (const t of towerRoofs())
    for (let gy = Math.max(0, Math.floor((t.y - t.R) * G)); gy < Math.min(GH, (t.y + t.R) * G); gy++)
      for (let gx = Math.max(0, Math.floor((t.x - t.R) * G)); gx < Math.min(GW, (t.x + t.R) * G); gx++) {
        const d = Math.hypot((gx + 0.5) / G - t.x, (gy + 0.5) / G - t.y);
        if (d < t.R) {
          const k = gy * GW + gx;
          hs[k] = Math.max(hs[k], t.q.h + 3 + 5 * (1 - d / t.R));
        }
      }
}
