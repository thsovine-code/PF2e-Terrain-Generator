function cliffTags(c, z, ox, oy, sg) {
  if (z < 8) return;
  const mn = 4,
    runs = new Map();
  for (const s of sg) {
    if (s[7] !== 0 || !s[10] || s[10] < mn) continue;
    const hz = s[5] !== 0,
      k = (hz ? 'h' + s[1] + '|' + s[5] : 'v' + s[0] + '|' + s[4]) + '|' + s[10],
      o = runs.get(k) || runs.set(k, []).get(k);
    o.push([hz ? s[0] : s[1], s]);
  }
  const pick = [];
  for (const arr of runs.values()) {
    arr.sort((a, b) => a[0] - b[0]);
    let i = 0;
    while (i < arr.length) {
      let j = i;
      while (j + 1 < arr.length && arr[j + 1][0] === arr[j][0] + 1) j++;
      const mid = i + ((j - i) >> 1);
      for (let t = mid; t <= j; t += 6) pick.push(arr[t][1]);
      for (let t = mid - 6; t >= i; t -= 6) pick.push(arr[t][1]);
      i = j + 1;
    }
  }
  if (!pick.length) return;
  c.save();
  const fs = Math.max(11, z * 0.42);
  c.font = '700 ' + fs + 'px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  pick.sort((a, b) => b[10] - a[10]);
  const kept = [];
  for (const s of pick) {
    const mx = (s[0] + s[2]) / 2,
      my = (s[1] + s[3]) / 2;
    if (kept.every(q => Math.hypot(q[0] - mx, q[1] - my) >= 4.5)) kept.push([mx, my, s]);
  }
  for (const [, , s] of kept) {
    const tx = s[10] * 2.5 + ' ft',
      w = c.measureText(tx).width + fs * 0.8,
      h = fs * 1.4,
      mx = ox + ((s[0] + s[2]) / 2 + s[4] * 0.45) * z,
      my = oy + ((s[1] + s[3]) / 2 + s[5] * 0.45) * z;
    c.fillStyle = 'rgba(24,18,10,.88)';
    c.beginPath();
    if (c.roundRect) c.roundRect(mx - w / 2, my - h / 2, w, h, h / 2);
    else c.rect(mx - w / 2, my - h / 2, w, h);
    c.fill();
    c.strokeStyle = 'rgba(255,236,190,.7)';
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = '#fff6dc';
    c.fillText(tx, mx, my + fs * 0.04);
  }
  c.restore();
}

// Natural mode slope marks: for each 5 ft step (two height units between neighbouring squares) the mark follows the contour of the
// same smooth height field the ground shading uses, at the step's middle height. Contours never cross, so lines can't collide.
// Junctions where a cliff (7.5 ft or more) ends and the same edge carries straight on as a 5 ft step, with the high ground on the
// same side. There the cliff face narrows to ledge width and a ledge whose end is close by and heading the same way is continued
// into the cliff's end with a short smooth curve. Steps that meet a cliff at an angle are left alone.
function cliffJoints() {
  const F = cliffJoints,
    {e, t} = S;
  let h = 0;
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] * 3 + t[i] + 9) | 0;
  const key = h + ':' + W + 'x' + H;
  if (F.k === key) return F.v;
  const ends = new Map(),
    K = (x, y) => x + ',' + y,
    E = (x, y) => e[cl(y, 0, H - 1) * W + cl(x, 0, W - 1)],
    T = (x, y) => t[cl(y, 0, H - 1) * W + cl(x, 0, W - 1)];
  const add = (k, o, s) => {
    const l = ends.get(k);
    if (l) l.push([o, s]);
    else ends.set(k, [[o, s]]);
  };
  // edges on grid lines: s = height on the high side minus the other (signed by side)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x + 1 < W) {
        const j = i + 1,
          d = e[i] - e[j];
        if (Math.abs(d) >= CLF) {
          const hi = d > 0 ? i : j,
            lo = d > 0 ? j : i;
          if (!((t[hi] === 3 && e[hi] > 0) || (t[lo] === 3 && e[lo] < 0))) {
            add(K(x + 1, y), [x + 1, y + 1], Math.sign(d));
            add(K(x + 1, y + 1), [x + 1, y], Math.sign(d));
          }
        }
      }
      if (y + 1 < H) {
        const j = i + W,
          d = e[i] - e[j];
        if (Math.abs(d) >= CLF) {
          const hi = d > 0 ? i : j,
            lo = d > 0 ? j : i;
          if (!((t[hi] === 3 && e[hi] > 0) || (t[lo] === 3 && e[lo] < 0))) {
            add(K(x, y + 1), [x + 1, y + 1], Math.sign(d));
            add(K(x + 1, y + 1), [x, y + 1], Math.sign(d));
          }
        }
      }
    }
  const out = [],
    set = new Set();
  for (const [k, l] of ends) {
    if (l.length !== 1) continue;
    const [x, y] = k.split(',').map(Number);
    if (x <= 0 || y <= 0 || x >= W || y >= H) continue;
    const [[ox, oy], sg] = l[0],
      ux = x - ox,
      uy = y - oy;
    // the grid edge continuing straight on from this end
    let a, b;
    if (uy === 0) {
      const cx = Math.min(x, x + ux);
      a = [cx, y - 1];
      b = [cx, y];
    } else {
      const cy = Math.min(y, y + uy);
      a = [x - 1, cy];
      b = [x, cy];
    }
    if (a[0] < 0 || a[1] < 0 || b[0] >= W || b[1] >= H) continue;
    const d = E(a[0], a[1]) - E(b[0], b[1]);
    if (Math.abs(d) !== 2 || T(a[0], a[1]) >= 3 || T(b[0], b[1]) >= 3 || Math.sign(d) !== sg) continue;
    out.push({x, y, ux, uy});
    set.add(k);
  }
  F.k = key;
  F.v = {list: out, set};
  return F.v;
}
// Trails: footpaths worn through grass, undergrowth and open ground (stored as a flag on the square, drawn as a narrow trodden band).
function trailGeo() {
  const F = trailGeo,
    C = S.c;
  let h = 0;
  for (let i = 0; i < C.length; i++) if (C[i] & 16) h = (h * 31 + i + 7) | 0;
  const key = h + ':' + W + 'x' + H;
  if (F.k === key) return F.v;
  // Trail squares are linked into chains (diagonal steps only where no straight neighbour links them), smoothed into curves, and their
  // free ends reach into a neighbouring road or up to a door so footpaths join what they serve.
  const tr = (x, y) => x >= 0 && y >= 0 && x < W && y < H && C[y * W + x] & 16,
    pt = (x, y) => [x + 0.5 + (hash(x, y, 2100) - 0.5) * 0.3, y + 0.5 + (hash(x, y, 2101) - 0.5) * 0.3],
    P = new Path2D(),
    dots = new Path2D(),
    body = new Path2D(),
    bald = new Path2D(),
    scuff = new Path2D(),
    peb = new Path2D(),
    pebH = new Path2D(),
    isle = new Path2D(),
    tuft = new Path2D();
  let any = false;
  const pts = [];
  const nbs = (x, y) => {
      const o = [];
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1]
      ])
        if (tr(x + dx, y + dy)) o.push([x + dx, y + dy]);
      for (const [dx, dy] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1]
      ])
        if (tr(x + dx, y + dy) && !tr(x + dx, y) && !tr(x, y + dy)) o.push([x + dx, y + dy]);
      return o;
    },
    K = (x, y) => y * W + x,
    used = new Set(),
    ek = (a, b) => (a < b ? a + ',' + b : b + ',' + a),
    chains = [];
  const walk = (x, y, nx, ny) => {
    const P_ = [
      [x, y],
      [nx, ny]
    ];
    used.add(ek(K(x, y), K(nx, ny)));
    let px = x,
      py = y,
      cx = nx,
      cy = ny;
    for (;;) {
      const n = nbs(cx, cy);
      if (n.length !== 2) break;
      const q = n.find(([a, b]) => !(a === px && b === py) && !used.has(ek(K(cx, cy), K(a, b))));
      if (!q) break;
      used.add(ek(K(cx, cy), K(q[0], q[1])));
      P_.push(q);
      px = cx;
      py = cy;
      cx = q[0];
      cy = q[1];
    }
    return P_;
  };
  for (const pass of [0, 1])
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!tr(x, y)) continue;
        any = true;
        const n = nbs(x, y);
        if (!n.length) {
          if (pass === 0) {
            const a = pt(x, y);
            dots.moveTo(a[0] + 0.2, a[1]);
            dots.ellipse(a[0], a[1], 0.2, 0.14, hash(x, y, 2106) * 3, 0, 7);
            pts.push([a[0], a[1], 0.18]);
          }
          continue;
        }
        if (pass === 0 && n.length === 2) continue;
        for (const [a, b] of n) if (!used.has(ek(K(x, y), K(a, b)))) chains.push(walk(x, y, a, b));
      }
  const reach = (x, y, from) => {
    // where a free end should stretch to: a door in its square's edge, else into a road square next to it
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H || !S.f[Y * W + X]) continue;
      const v = dx ? S.vw[y * (W + 1) + (dx > 0 ? x + 1 : x)] : S.hw[(dy > 0 ? y + 1 : y) * W + x];
      if (v & 4) return [x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5];
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1]
    ]) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H || tr(X, Y) || !(C[Y * W + X] & 32)) continue;
      if (from && from[0] === X && from[1] === Y) continue;
      return [x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7];
    }
    return null;
  };
  for (const ch of chains) {
    let Q = ch.map(([x, y]) => pt(x, y));
    const a = ch[0],
      b = ch[ch.length - 1];
    if (nbs(a[0], a[1]).length === 1) {
      const r = reach(a[0], a[1]);
      if (r) Q.unshift(r);
    }
    if (nbs(b[0], b[1]).length === 1) {
      const r = reach(b[0], b[1]);
      if (r) Q.push(r);
    }
    for (let it = 0; it < 3; it++) {
      const o = [Q[0]];
      for (let k = 0; k < Q.length - 1; k++) {
        const p = Q[k],
          q = Q[k + 1];
        o.push(
          [0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]],
          [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]
        );
      }
      o.push(Q[Q.length - 1]);
      Q = o;
    }
    P.moveTo(Q[0][0], Q[0][1]);
    for (let k = 1; k < Q.length; k++) P.lineTo(Q[k][0], Q[k][1]);
    // resample evenly, then build a ragged band whose width wanders, with worn patches, scuffs, pebbles, grass breaking through and tufts at the edges
    const R_ = [Q[0]];
    let acc = 0;
    for (let k = 1; k < Q.length; k++) {
      const a = Q[k - 1],
        b = Q[k],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let u = 0.07 - acc;
      while (u <= d) {
        R_.push([a[0] + ((b[0] - a[0]) * u) / d, a[1] + ((b[1] - a[1]) * u) / d]);
        u += 0.07;
      }
      acc = d - (u - 0.07);
    }
    if (R_.length < 2) R_.push(Q[Q.length - 1]);
    const n = R_.length,
      Lf = [],
      Rt = [],
      sd = Math.round(R_[0][0] * 97 + R_[0][1] * 131);
    for (let k = 0; k < n; k++) {
      const a = R_[Math.max(0, k - 1)],
        b = R_[Math.min(n - 1, k + 1)];
      let tx = b[0] - a[0],
        ty = b[1] - a[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const nx = -ty,
        ny = tx,
        [X, Y] = R_[k],
        s_ = k * 0.07,
        w = 0.15 + 0.1 * vn(s_ * 0.8, sd * 0.01, 2120) + 0.05 * vn(s_ * 2.6, sd * 0.01, 2121),
        end = Math.min(1, 0.55 + k * 0.1, 0.55 + (n - 1 - k) * 0.1),
        wl = w * end * (0.8 + 0.4 * vn(s_ * 4.5, sd * 0.01, 2122) + 0.1 * hash(k, sd, 2125)),
        wr = w * end * (0.8 + 0.4 * vn(s_ * 4.5, sd * 0.01, 2123) + 0.1 * hash(k, sd, 2126)),
        wob = (vn(s_ * 1.4, sd * 0.01, 2124) - 0.5) * 0.08;
      Lf.push([X + nx * (wl + wob), Y + ny * (wl + wob)]);
      Rt.push([X - nx * (wr - wob), Y - ny * (wr - wob)]);
      if (k % 3 === 0) pts.push([X, Y, Math.max(wl, wr)]);
      const hk = j => hash(k, sd, 2130 + j);
      if (hk(0) < 0.09) {
        const r = 0.025 + 0.045 * hk(1),
          of = (hk(2) - 0.5) * w * 0.8;
        bald.moveTo(X + nx * of + r, Y + ny * of);
        bald.ellipse(X + nx * of, Y + ny * of, r * 1.6, r, Math.atan2(ty, tx), 0, 7);
      }
      if (hk(3) < 0.16) {
        const of = (hk(4) - 0.5) * w * 1.1,
          ln = 0.04 + 0.06 * hk(5),
          ax = X + nx * of,
          ay = Y + ny * of,
          ang = Math.atan2(ty, tx) + (hk(6) - 0.5) * 0.7;
        scuff.moveTo(ax, ay);
        scuff.lineTo(ax + Math.cos(ang) * ln, ay + Math.sin(ang) * ln);
      }
      if (hk(7) < 0.1) {
        const of = (hk(8) - 0.5) * w * 1.7,
          r = 0.014 + 0.022 * hk(9),
          ax = X + nx * of,
          ay = Y + ny * of;
        for (let j = 0; j < 5; j++) {
          const an = ((j + hk(10 + j) * 0.6) / 5) * 6.283,
            rj = r * (0.7 + 0.5 * hk(15 + j)),
            qx = ax + Math.cos(an) * rj,
            qy = ay + Math.sin(an) * rj;
          j ? peb.lineTo(qx, qy) : peb.moveTo(qx, qy);
        }
        peb.closePath();
        pebH.moveTo(ax + r * 0.6, ay - r * 0.3);
        pebH.arc(ax + r * 0.25, ay - r * 0.3, r * 0.35, 0, 7);
      }
      if (hk(20) < 0.035 && w > 0.19) {
        const of = (hk(21) - 0.5) * w * 0.5,
          r = 0.03 + 0.035 * hk(22),
          ax = X + nx * of,
          ay = Y + ny * of;
        isle.moveTo(ax + r, ay);
        isle.ellipse(ax, ay, r * 1.5, r, Math.atan2(ty, tx), 0, 7);
        for (let j = 0; j < 3; j++) {
          const bx = ax + (hk(23 + j) - 0.5) * r * 2;
          tuft.moveTo(bx, ay + r * 0.3);
          tuft.lineTo(bx + (hk(26 + j) - 0.5) * 0.03, ay - r * 0.3 - 0.04 * hk(29 + j));
        }
      }
      for (const sd2 of [1, -1])
        if (hk(31 + sd2) < 0.22) {
          const ew = sd2 > 0 ? wl + wob : wr - wob,
            ex = X + nx * ew * sd2,
            ey = Y + ny * ew * sd2,
            ln = 0.05 + 0.07 * hk(33 + sd2),
            an = (hk(35 + sd2) - 0.5) * 0.9,
            ix = -nx * sd2,
            iy = -ny * sd2,
            cs = Math.cos(an),
            sn = Math.sin(an);
          tuft.moveTo(ex - ix * 0.03, ey - iy * 0.03);
          tuft.lineTo(ex + (ix * cs - iy * sn) * ln, ey + (ix * sn + iy * cs) * ln);
        }
    }
    body.moveTo(Lf[0][0], Lf[0][1]);
    for (let k = 1; k < n; k++) body.lineTo(Lf[k][0], Lf[k][1]);
    for (let k = n - 1; k >= 0; k--) body.lineTo(Rt[k][0], Rt[k][1]);
    body.closePath();
  }
  F.k = key;
  F.v = any ? {P, dots, body, bald, scuff, peb, pebH, isle, tuft, pts} : null;
  return F.v;
}
// Roads: dirt and stone roads painted with the path tool carry a flag (bit 32 of S.c). Their centrelines are found by thinning the road
// squares, then dirt roads get two wheel ruts and a grassy crown, stone roads loose cobbles, and both get grass creeping over worn edges.
function roadGeo() {
  const F = roadGeo,
    C = S.c,
    {t, b} = S;
  let h = 0;
  for (let i = 0; i < C.length; i++) if (C[i] & 32) h = (h * 31 + i * 3 + t[i] + b[i] * 5 + 7) | 0;
  const key = h + ':' + W + 'x' + H + ':' + th.k;
  if (F.k === key) return F.v;
  if (paced(F, 300)) return F.v;
  const isR = i => C[i] & 32 && (t[i] === 1 || t[i] === 2),
    M = new Uint8Array(W * H);
  let any = false;
  for (let i = 0; i < W * H; i++)
    if (isR(i)) {
      M[i] = 1;
      any = true;
    }
  F.k = key;
  built(F);
  if (!any) return (F.v = null);
  const inR = (x, y) => {
    const X = Math.floor(x),
      Y = Math.floor(y);
    return X >= 0 && Y >= 0 && X < W && Y < H && M[Y * W + X] === 1;
  };
  // Zhang-Suen thinning to a one-square skeleton
  const K = M.slice(),
    at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? K[y * W + x] : 0);
  for (let pass = 0, ch = true; ch && pass < 60; pass++) {
    ch = false;
    for (const st of [0, 1]) {
      const del = [];
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (!K[y * W + x]) continue;
          const p = [
            at(x, y - 1),
            at(x + 1, y - 1),
            at(x + 1, y),
            at(x + 1, y + 1),
            at(x, y + 1),
            at(x - 1, y + 1),
            at(x - 1, y),
            at(x - 1, y - 1)
          ];
          const B = p.reduce((a, v) => a + v, 0);
          if (B < 2 || B > 6) continue;
          let A = 0;
          for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) A++;
          if (A !== 1) continue;
          if (
            st === 0
              ? p[0] * p[2] * p[4] === 0 && p[2] * p[4] * p[6] === 0
              : p[0] * p[2] * p[6] === 0 && p[0] * p[4] * p[6] === 0
          )
            del.push(y * W + x);
        }
      if (del.length) {
        ch = true;
        for (const i of del) K[i] = 0;
      }
    }
  }
  // trace skeleton into chains
  const nb = i => {
      const x = i % W,
        y = (i / W) | 0,
        o = [];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const X = x + dx,
            Y = y + dy;
          if (X >= 0 && Y >= 0 && X < W && Y < H && K[Y * W + X]) o.push(Y * W + X);
        }
      return o;
    },
    deg = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (K[i]) deg[i] = nb(i).length;
  const used = new Set(),
    ek = (a, c) => (a < c ? a + ',' + c : c + ',' + a),
    chains = [];
  const walk = (s, n1) => {
    const P = [s, n1];
    used.add(ek(s, n1));
    let pv = s,
      cu = n1;
    while (deg[cu] === 2) {
      const nx = nb(cu).find(q => q !== pv && !used.has(ek(cu, q)));
      if (nx === undefined) break;
      used.add(ek(cu, nx));
      P.push(nx);
      pv = cu;
      cu = nx;
    }
    return P;
  };
  for (let i = 0; i < W * H; i++)
    if (K[i] && deg[i] !== 2) for (const q of nb(i)) if (!used.has(ek(i, q))) chains.push(walk(i, q));
  for (let i = 0; i < W * H; i++)
    if (K[i] && deg[i] === 2) for (const q of nb(i)) if (!used.has(ek(i, q))) chains.push(walk(i, q));
  // centre each point on the road (average of road squares nearby), smooth, then measure the width to each side
  const TS = 16,
    TW = Math.ceil(W / TS),
    tiles = new Map(),
    tile = (x, y) => {
      const k = cl(Math.floor(y / TS), 0, Math.ceil(H / TS) - 1) * TW + cl(Math.floor(x / TS), 0, TW - 1);
      let o = tiles.get(k);
      if (!o) {
        o = {
          rut: new Path2D(),
          rutL: new Path2D(),
          crown: new Path2D(),
          cob: new Path2D(),
          cobH: new Path2D(),
          tuft: new Map(),
          spk: new Map()
        };
        tiles.set(k, o);
      }
      return o;
    },
    mp = (Mp, key) => {
      let P = Mp.get(key);
      if (!P) {
        P = new Path2D();
        Mp.set(key, P);
      }
      return P;
    };
  for (const ch of chains) {
    let P = ch.map(i => {
      const x = i % W,
        y = (i / W) | 0;
      let sx = 0,
        sy = 0,
        n = 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy > 5) continue;
          const X = x + dx,
            Y = y + dy;
          if (X >= 0 && Y >= 0 && X < W && Y < H && M[Y * W + X]) {
            sx += X + 0.5;
            sy += Y + 0.5;
            n++;
          }
        }
      return [sx / n, sy / n];
    });
    if (P.length < 2) continue;
    for (let it = 0; it < 3; it++)
      P = P.map((q, k) => {
        if (k === 0 || k === P.length - 1) return q;
        const a = P[k - 1],
          c = P[k + 1];
        return [(a[0] + 2 * q[0] + c[0]) / 4, (a[1] + 2 * q[1] + c[1]) / 4];
      });
    for (let it = 0; it < 3; it++) {
      const o = [P[0]];
      for (let k = 0; k < P.length - 1; k++) {
        const a = P[k],
          c = P[k + 1];
        o.push(
          [0.75 * a[0] + 0.25 * c[0], 0.75 * a[1] + 0.25 * c[1]],
          [0.25 * a[0] + 0.75 * c[0], 0.25 * a[1] + 0.75 * c[1]]
        );
      }
      o.push(P[P.length - 1]);
      P = o;
    }
    const n = P.length,
      L = [],
      R = [],
      N = [],
      mat = [],
      cum = [0];
    for (let k = 1; k < n; k++) cum.push(cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    for (let k = 0; k < n; k++) {
      const a = P[Math.max(0, k - 2)],
        c = P[Math.min(n - 1, k + 2)];
      let tx = c[0] - a[0],
        ty = c[1] - a[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const nx = -ty,
        ny = tx;
      let wl = 0,
        wr = 0;
      while (wl < 3 && inR(P[k][0] + nx * (wl + 0.1), P[k][1] + ny * (wl + 0.1))) wl += 0.1;
      while (wr < 3 && inR(P[k][0] - nx * (wr + 0.1), P[k][1] - ny * (wr + 0.1))) wr += 0.1;
      N.push([nx, ny]);
      L.push(wl);
      R.push(wr);
      const ci = cl(Math.floor(P[k][1]), 0, H - 1) * W + cl(Math.floor(P[k][0]), 0, W - 1);
      mat.push(t[ci]);
    }
    // the measured widths step with the squares: smooth them along the road
    for (let it = 0; it < 8; it++)
      for (const A of [L, R]) {
        const B = A.slice();
        for (let k = 1; k < n - 1; k++) A[k] = (B[k - 1] + 2 * B[k] + B[k + 1]) / 4;
      }
    // ends of a chain that stop inside a road (junctions, wide plazas) fade their ruts
    const fade = k => Math.min(sm(0, 1.2, cum[k]), sm(0, 1.2, cum[n - 1] - cum[k]));
    for (let k = 0; k < n; k++) {
      const q = P[k],
        [nx, ny] = N[k],
        o = tile(q[0], q[1]),
        wl = L[k],
        wr = R[k],
        hw = (wl + wr) / 2,
        mid = (wl - wr) / 2,
        cx = q[0] + nx * mid,
        cy = q[1] + ny * mid,
        T = TB(b[cl(Math.floor(q[1]), 0, H - 1) * W + cl(Math.floor(q[0]), 0, W - 1)]),
        snow = T.snow,
        hk = j => hash(Math.round(q[0] * 37), Math.round(q[1] * 41), j);
      if (k > 0) {
        const p = P[k - 1],
          [px, py] = N[k - 1],
          pm = (L[k - 1] - R[k - 1]) / 2,
          phw = (L[k - 1] + R[k - 1]) / 2,
          pcx = p[0] + px * pm,
          pcy = p[1] + py * pm,
          f = fade(k);
        // dirt: two wheel ruts and a grassy crown on wider tracks
        if (mat[k] === 1 && hw > 0.45 && hw < 2.6 && f > 0.3) {
          const g = Math.min(0.32, hw * 0.42),
            pg = Math.min(0.32, phw * 0.42),
            wob = (vn(q[0] * 1.7, q[1] * 1.7, 2201) - 0.5) * 0.06,
            pw = (vn(p[0] * 1.7, p[1] * 1.7, 2201) - 0.5) * 0.06;
          for (const sd of [1, -1]) {
            o.rut.moveTo(pcx + px * (pg * sd + pw), pcy + py * (pg * sd + pw));
            o.rut.lineTo(cx + nx * (g * sd + wob), cy + ny * (g * sd + wob));
            o.rutL.moveTo(pcx + px * (pg * sd + pw + 0.05 * sd), pcy + py * (pg * sd + pw + 0.05 * sd));
            o.rutL.lineTo(cx + nx * (g * sd + wob + 0.05 * sd), cy + ny * (g * sd + wob + 0.05 * sd));
          }
          if (!snow && T.kind !== 'd' && hk(1) < 0.55) {
            const jt = (hk(2) - 0.5) * 0.08,
              ln = 0.05 + 0.06 * hk(3),
              ang = (hk(4) - 0.5) * 1.6,
              ux = Math.cos(ang),
              uy = Math.sin(ang);
            o.crown.moveTo(cx + nx * jt, cy + ny * jt);
            o.crown.lineTo(cx + nx * jt + ux * ln * 0.4, cy + ny * jt - ln);
          }
        }
      }
      // stone: loose cobbles, mostly near the edges and spilling a little past them
      if (mat[k] === 2 && hk(5) < 0.32) {
        const sd = hk(6) < 0.5 ? 1 : -1,
          ww = sd > 0 ? wl : wr,
          of = sd * (ww * (0.75 + 0.4 * hk(7))),
          X = q[0] + nx * of + (hk(8) - 0.5) * 0.1,
          Y = q[1] + ny * of + (hk(9) - 0.5) * 0.1,
          r = 0.035 + 0.04 * hk(10);
        if (ww > 0.3) {
          const sd2 = Math.round(X * 91) * 17 + Math.round(Y * 73);
          for (let j = 0; j < 6; j++) {
            const an = ((j + hash(sd2, j, 1) * 0.6) / 6) * 6.283,
              rj = r * (0.65 + hash(sd2, j, 2) * 0.6),
              qx = X + Math.cos(an) * rj,
              qy = Y + Math.sin(an) * rj;
            j ? o.cob.lineTo(qx, qy) : o.cob.moveTo(qx, qy);
          }
          o.cob.closePath();
          o.cobH.moveTo(X + r * 0.25 + r * 0.35, Y - r * 0.2);
          o.cobH.arc(X + r * 0.25, Y - r * 0.2, r * 0.35, 0, 7);
        }
      }
      // worn edges: tufts of the neighbouring grass lean in over the road edge, and road specks scatter just outside it
      for (const sd of [1, -1]) {
        const ww = sd > 0 ? wl : wr;
        if (ww >= 2.9 || ww < 0.15) continue;
        const ex = q[0] + nx * ww * sd,
          ey = q[1] + ny * ww * sd,
          oc = cl(Math.floor(ey + ny * sd * 0.3), 0, H - 1) * W + cl(Math.floor(ex + nx * sd * 0.3), 0, W - 1);
        if (M[oc]) continue;
        const To = TB(b[oc]),
          outer = t[oc];
        if (outer === 0 && !To.snow && To.kind !== 'd' && hk(11 + sd) < 0.75) {
          const ln = 0.07 + 0.09 * hk(13 + sd),
            ang = (hk(15 + sd) - 0.5) * 0.9,
            cs = Math.cos(ang),
            sn = Math.sin(ang),
            ix = -nx * sd,
            iy = -ny * sd,
            dx = ix * cs - iy * sn,
            dy = ix * sn + iy * cs,
            X = ex + nx * sd * 0.04,
            Y = ey + ny * sd * 0.04;
          const P2 = mp(o.tuft, mixX(To.t[0], '#000000', 0.15));
          P2.moveTo(X, Y);
          P2.lineTo(X + dx * ln, Y + dy * ln);
        }
        if (hk(17 + sd) < 0.5) {
          const of = 0.04 + 0.18 * hk(19 + sd),
            X = ex + nx * sd * of + (hk(21) - 0.5) * 0.06,
            Y = ey + ny * sd * of,
            r = 0.012 + 0.018 * hk(22 + sd),
            P2 = mp(
              o.spk,
              mixX(TB(b[cl(Math.floor(q[1]), 0, H - 1) * W + cl(Math.floor(q[0]), 0, W - 1)]).t[mat[k]], '#000000', 0.2)
            );
          P2.moveTo(X + r, Y);
          P2.arc(X, Y, r, 0, 7);
        }
      }
    }
  }
  return (F.v = {tiles, TW, TS});
}
function drawRoads(c, z, ox, oy, x0, y0, x1, y1) {
  const G = roadGeo();
  if (!G || z < 6) return;
  const {tiles, TW, TS} = G,
    tl = [];
  for (let ty = Math.max(0, Math.floor((y0 - 1) / TS)); ty <= Math.floor((y1 + 1) / TS); ty++)
    for (let tx = Math.max(0, Math.floor((x0 - 1) / TS)); tx <= Math.min(TW - 1, Math.floor((x1 + 1) / TS)); tx++) {
      const o = tiles.get(ty * TW + tx);
      if (o) tl.push(o);
    }
  if (!tl.length) return;
  const iz = 1 / z,
    dirt = th.t[1];
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = mixH(dirt, '#000000', 0.35);
  c.globalAlpha = 0.3;
  c.lineWidth = 0.075;
  for (const o of tl) c.stroke(o.rut);
  c.strokeStyle = mixH(dirt, '#ffffff', 0.25);
  c.globalAlpha = 0.22;
  c.lineWidth = 0.035;
  for (const o of tl) c.stroke(o.rutL);
  c.globalAlpha = 0.7;
  c.strokeStyle = mixH(th.t[0], '#000000', 0.1);
  c.lineWidth = Math.max(0.8, z * 0.02) * iz;
  for (const o of tl) c.stroke(o.crown);
  c.globalAlpha = 1;
  c.fillStyle = mixH(th.t[2], '#000000', 0.08);
  for (const o of tl) c.fill(o.cob);
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.55;
  c.lineWidth = LWn(z) * iz;
  for (const o of tl) c.stroke(o.cob);
  c.globalAlpha = 0.5;
  c.fillStyle = '#ffffff';
  for (const o of tl) c.fill(o.cobH);
  c.globalAlpha = 0.75;
  for (const o of tl)
    for (const [col, P] of o.spk) {
      c.fillStyle = col;
      c.fill(P);
    }
  c.globalAlpha = 0.9;
  c.lineWidth = Math.max(0.8, z * 0.022) * iz;
  for (const o of tl)
    for (const [col, P] of o.tuft) {
      c.strokeStyle = col;
      c.stroke(P);
    }
  c.restore();
}
function drawTrails(c, z, ox, oy) {
  const G = trailGeo();
  if (!G) return;
  const iz = 1 / z,
    dirt = mixX(th.t[1], th.t[0], 0.12),
    ink = +$('#ink').value,
    dk = mixH(dirt, '#000000', 0.32),
    gr = th.snow ? '#e9eef2' : mixX(th.t[0], '#000000', 0.12);
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // ragged worn band: a soft dark rim, the trodden earth, then lighter bald patches and darker scuffs
  c.strokeStyle = dk;
  c.globalAlpha = 0.2 + 0.22 * ink;
  c.lineWidth = Math.max(1.4, z * 0.04) * iz;
  c.stroke(G.body);
  c.fillStyle = th.ink;
  c.globalAlpha = 0.1 + 0.15 * ink;
  c.fill(G.dots);
  c.globalAlpha = 0.97;
  c.fillStyle = mixH(dirt, '#000000', 0.16);
  c.fill(G.body);
  c.fill(G.dots);
  c.globalAlpha = 0.28;
  c.strokeStyle = mixH(dirt, '#000000', 0.22);
  c.lineWidth = 0.1;
  c.stroke(G.P);
  c.globalAlpha = 0.3;
  c.fillStyle = mixH(dirt, '#ffffff', 0.18);
  c.fill(G.bald);
  c.globalAlpha = 0.4;
  c.strokeStyle = dk;
  c.lineWidth = Math.max(0.8, z * 0.018) * iz;
  c.stroke(G.scuff);
  c.globalAlpha = 0.85;
  c.fillStyle = gr;
  c.fill(G.isle);
  c.globalAlpha = 1;
  c.fillStyle = mixH(th.t[2], '#000000', 0.1);
  c.fill(G.peb);
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.45;
  c.lineWidth = LWn(z) * iz * 0.8;
  c.stroke(G.peb);
  c.globalAlpha = 0.45;
  c.fillStyle = '#ffffff';
  c.fill(G.pebH);
  if (!th.snow) {
    c.globalAlpha = 0.85;
    c.strokeStyle = mixH(th.t[0], '#000000', 0.18);
    c.lineWidth = Math.max(0.8, z * 0.02) * iz;
    c.stroke(G.tuft);
  }
  c.restore();
}
// Ledge meander: a slow sideways shift of the terrain height lookup used for 5 ft ledge lines and for the terraced ground bands (CPU and GPU alike),
// so ledges along the grid stop reading as ruler lines. Per grid corner it fades to nothing within ~2 squares of a ledge-to-cliff joint.
function ledgeMZ() {
  const F = ledgeMZ,
    J = cliffJoints().list;
  if (F.j === J && F.w === W && F.h === H) return F.v;
  const CW = W + 1,
    T = new Float32Array(CW * (H + 1)).fill(1);
  for (const q of J) {
    const x0 = Math.max(0, Math.floor(q.x - 2)),
      x1 = Math.min(W, Math.ceil(q.x + 2)),
      y0 = Math.max(0, Math.floor(q.y - 2)),
      y1 = Math.min(H, Math.ceil(q.y + 2));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const k = y * CW + x,
          v = sm(0.5, 2, Math.hypot(x - q.x, y - q.y));
        if (v < T[k]) T[k] = v;
      }
  }
  F.j = J;
  F.w = W;
  F.h = H;
  F.v = T;
  return T;
}
function mzAt(u, v, T) {
  // sets MDX,MDY: how far to shift the height lookup (squares)
  const gu = cl(u, 0, W - 1e-3),
    gv = cl(v, 0, H - 1e-3),
    ci = Math.floor(gu),
    cj = Math.floor(gv),
    fu = gu - ci,
    fv = gv - cj,
    CW = W + 1,
    k = cj * CW + ci,
    t = (T[k] * (1 - fu) + T[k + 1] * fu) * (1 - fv) + (T[k + CW] * (1 - fu) + T[k + CW + 1] * fu) * fv;
  if (t > 0) {
    MDX = (vn(u * 0.42, v * 0.42, 931) * 0.75 + vn(u * 1.25, v * 1.25, 937) * 0.25 - 0.5) * 1.05 * t;
    MDY = (vn(u * 0.42, v * 0.42, 941) * 0.75 + vn(u * 1.25, v * 1.25, 947) * 0.25 - 0.5) * 1.05 * t;
  } else {
    MDX = 0;
    MDY = 0;
  }
}
let MDX = 0,
  MDY = 0;
function natSlopeLines() {
  const F = natSlopeLines,
    {e, t} = S;
  let h = 0;
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] * 3 + (t[i] < 3 ? 0 : 2) + 9) | 0;
  const key = h + ':' + W + 'x' + H;
  if (F.k === key) return F.v;
  if (paced(F, 300)) return F.v;
  const f = epBlur(3),
    CW = W + 1,
    FB = new Float32Array(CW * (H + 1)),
    cc = (x, y) => cl(y, 0, H - 1) * W + cl(x, 0, W - 1);
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= W; i++)
      FB[j * CW + i] = (f[cc(i - 1, j - 1)] + f[cc(i, j - 1)] + f[cc(i - 1, j)] + f[cc(i, j)]) / 4;
  const DT = detailTile(),
    dcs = Math.cos(0.41) * 32,
    dsn = Math.sin(0.41) * 32,
    MZT = ledgeMZ(),
    hOwn = (u0, v0, x, y) => {
      mzAt(u0, v0, MZT);
      const u = u0 + MDX,
        v = v0 + MDY,
        ei = e[y * W + x],
        E = (X, Y) => {
          const q = e[cc(X, Y)];
          return Math.abs(q - ei) < CLF ? q : ei;
        },
        rx = cl(u - x - 0.5, -0.999, 0.999),
        ry = cl(v - y - 0.5, -0.999, 0.999),
        cx = Math.floor(rx),
        cy = Math.floor(ry),
        tx = rx - cx,
        ty = ry - cy,
        hl =
          (E(x + cx, y + cy) * (1 - tx) + E(x + cx + 1, y + cy) * tx) * (1 - ty) +
          (E(x + cx, y + cy + 1) * (1 - tx) + E(x + cx + 1, y + cy + 1) * tx) * ty,
        gu = cl(u, 0, W - 1e-3),
        gv = cl(v, 0, H - 1e-3),
        ci = Math.floor(gu),
        cj = Math.floor(gv),
        fu = gu - ci,
        fv = gv - cj,
        k0 = cj * CW + ci,
        fs = (FB[k0] * (1 - fu) + FB[k0 + 1] * fu) * (1 - fv) + (FB[k0 + CW] * (1 - fu) + FB[k0 + CW + 1] * fu) * fv,
        tu = u * dcs - v * dsn + 137.5,
        tw = u * dsn + v * dcs + 291.3,
        X0 = Math.floor(tu),
        Y0 = Math.floor(tw),
        ax = tu - X0,
        ay = tw - Y0,
        i00 = (Y0 & 511) * 512 + (X0 & 511),
        i10 = (Y0 & 511) * 512 + ((X0 + 1) & 511),
        i01 = ((Y0 + 1) & 511) * 512 + (X0 & 511),
        i11 = ((Y0 + 1) & 511) * 512 + ((X0 + 1) & 511);
      return (
        hl +
        cl(fs - hl, -0.3, 0.3) +
        (bil4(DT.a, i00, i10, i01, i11, ax, ay) - 0.5) * 0.3 +
        (bil4(DT.b, i00, i10, i01, i11, ax, ay) - 0.5) * 0.05
      );
    },
    hAt = (u, v) => hOwn(u, v, cl(Math.floor(u), 0, W - 1), cl(Math.floor(v), 0, H - 1));
  const JN = cliffJoints().list;
  // distance (in squares) to the nearest square touching a cliff edge, for ledges that run close to cliffs
  const CD = new Float32Array(W * H).fill(9),
    cq = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (Math.abs(e[ny * W + nx] - e[i]) >= CLF && t[i] < 3 && t[ny * W + nx] < 3) {
          CD[i] = 0;
          cq.push(i);
          break;
        }
      }
    }
  for (let k = 0; k < cq.length; k++) {
    const i = cq[k],
      x = i % W,
      y = (i / W) | 0;
    if (CD[i] >= 3) continue;
    for (const [dx, dy] of D) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (CD[j] > CD[i] + 1) {
        CD[j] = CD[i] + 1;
        cq.push(j);
      }
    }
  }
  const cdAt = (u, v) => CD[cl(Math.floor(v), 0, H - 1) * W + cl(Math.floor(u), 0, W - 1)];
  const masks = new Map();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (t[i] >= 3) continue;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (t[j] >= 3 || e[j] - e[i] !== 1 - CLF) continue;
        const L = (e[i] + e[j]) / 2;
        let m = masks.get(L);
        if (!m) {
          m = new Uint8Array(W * H);
          masks.set(L, m);
        }
        m[i] = 1;
        m[j] = 1;
      }
    }
  const SB = 5,
    GW = W * SB + 1,
    GH = H * SB + 1,
    g = new Float32Array(GW * GH),
    out = [];
  // Each level's lines are cached against a signature of everything they read (heights and water within reach, meander taper, joints),
  // so an edit only re-traces the levels it touches.
  if (!F.lv || F.w !== W || F.h !== H) F.lv = new Map();
  const LVN = new Map(),
    CW_ = W + 1;
  for (const [L, m0] of masks) {
    let bx0 = W,
      by0 = H,
      bx1 = -1,
      by1 = -1;
    for (let c = 0; c < W * H; c++)
      if (m0[c]) {
        const x = c % W,
          y = (c / W) | 0;
        if (x < bx0) bx0 = x;
        if (x > bx1) bx1 = x;
        if (y < by0) by0 = y;
        if (y > by1) by1 = y;
      }
    const R = 6,
      ax = Math.max(0, bx0 - R),
      ay = Math.max(0, by0 - R),
      bx = Math.min(W - 1, bx1 + R),
      by = Math.min(H - 1, by1 + R);
    let sig = (ax * 7919 + ay * 104729 + bx * 31 + by) | 0;
    for (let y = ay; y <= by; y++)
      for (let x = ax; x <= bx; x++) {
        const i = y * W + x;
        sig = (Math.imul(sig, 31) + e[i] * 3 + (t[i] < 3 ? 0 : t[i] === 4 ? 1 : 2) + 9) | 0;
      }
    for (let y = ay; y <= by + 1; y++)
      for (let x = ax; x <= bx + 1; x++) sig = (Math.imul(sig, 31) + Math.round(MZT[y * CW_ + x] * 1000)) | 0;
    for (const J of JN)
      if (J.x >= ax - 1 && J.x <= bx + 2 && J.y >= ay - 1 && J.y <= by + 2)
        sig =
          (Math.imul(sig, 31) +
            Math.round(J.x * 16) * 7 +
            Math.round(J.y * 16) * 13 +
            Math.round(J.ux * 8) +
            Math.round(J.uy * 8) * 3) |
          0;
    const hit = F.lv.get(L);
    if (hit && hit.sig === sig) {
      LVN.set(L, hit);
      for (const l of hit.lines) out.push(l);
      continue;
    }
    const o0 = out.length;
    g.fill(L - 5);
    // Link fragments: the ledge may run one square past the 5 ft pairs (onto ground within 5 ft of this level), and its strength follows
    // how dense the 5 ft pairs are nearby. Gaps of one or two squares are bridged by a slightly thinner ledge; longer gaps and real ends fade out.
    const m = new Uint8Array(W * H);
    for (let c = 0; c < W * H; c++)
      if (m0[c]) {
        const x = c % W,
          y = (c / W) | 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx,
              ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const j = ny * W + nx;
            if (t[j] < 3 && Math.abs(e[j] - L) <= 2 && (m0[j] || CD[j] > 0)) m[j] = 1;
          }
      } // never past a square touching a cliff, so ledges still end at cliff junctions
    let sb = Float32Array.from(m0);
    for (let it = 0; it < 2; it++) {
      const a = new Float32Array(W * H),
        b2 = new Float32Array(W * H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          a[y * W + x] = (sb[y * W + Math.max(0, x - 1)] + sb[y * W + x] + sb[y * W + Math.min(W - 1, x + 1)]) / 3;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          b2[y * W + x] = (a[Math.max(0, y - 1) * W + x] + a[y * W + x] + a[Math.min(H - 1, y + 1) * W + x]) / 3;
      sb = b2;
    }
    const stAt = (u, v) => {
      const gx = cl(u - 0.5, 0, W - 1.001),
        gy = cl(v - 0.5, 0, H - 1.001),
        x0 = gx | 0,
        y0 = gy | 0,
        fx = gx - x0,
        fy = gy - y0,
        i0 = y0 * W + x0,
        x1 = Math.min(W - 1, x0 + 1) - x0,
        y1 = Math.min(H - 1, y0 + 1) - y0,
        val =
          (sb[i0] * (1 - fx) + sb[i0 + x1] * fx) * (1 - fy) +
          (sb[i0 + y1 * W] * (1 - fx) + sb[i0 + y1 * W + x1] * fx) * fy;
      return sm(0.06, 0.3, val);
    };
    for (let c = 0; c < W * H; c++)
      if (m[c]) {
        const x = c % W,
          y = (c / W) | 0;
        for (let j = y * SB; j <= (y + 1) * SB; j++)
          for (let i = x * SB; i <= (x + 1) * SB; i++) g[j * GW + i] = hOwn(i / SB, j / SB, x, y);
      }
    for (const ln of msLines(g, GW, GH, SB, m, L)) {
      let P = ln.pts;
      if (P.length < 3) continue;
      const closed = ln.closed;
      for (let it = 0; it < 2; it++) {
        const o = [],
          n = P.length;
        for (let k = 0; k < (closed ? n : n - 1); k++) {
          const a = P[k],
            b = P[(k + 1) % n];
          if (!closed && k === 0) o.push(a);
          o.push(
            [0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]],
            [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]
          );
          if (!closed && k === n - 2) o.push(b);
        }
        P = o;
      }
      let j0 = false,
        j1 = false;
      if (!closed && JN.length && P.length > 4) {
        // o: the ledge's outward direction at an end. A joint qualifies if it is close, ahead of the ledge, and the cliff runs the opposite way (head to head).
        const dir = (a, b) => {
            const dx = a[0] - b[0],
              dy = a[1] - b[1],
              l = Math.hypot(dx, dy) || 1;
            return [dx / l, dy / l];
          },
          m = Math.min(4, P.length - 1),
          find = (q, o) => {
            let best = null,
              bd = 0.6;
            for (const J of JN) {
              const dx = J.x - q[0],
                dy = J.y - q[1],
                d = Math.hypot(dx, dy);
              if (d >= bd) continue;
              if (-(o[0] * J.ux + o[1] * J.uy) < 0.75) continue;
              if (d > 0.12 && (dx * o[0] + dy * o[1]) / d < 0.35) continue;
              bd = d;
              best = J;
            }
            return best;
          },
          curve = (J, q, o, rev) => {
            const d = Math.hypot(J.x - q[0], J.y - q[1]),
              c1 = [J.x + J.ux * d * 0.45, J.y + J.uy * d * 0.45],
              c2 = [q[0] + o[0] * d * 0.45, q[1] + o[1] * d * 0.45],
              pts = [];
            for (let k = 0; k < 6; k++) {
              const t = k / 6,
                a = 1 - t;
              pts.push([
                a * a * a * J.x + 3 * a * a * t * c1[0] + 3 * a * t * t * c2[0] + t * t * t * q[0],
                a * a * a * J.y + 3 * a * a * t * c1[1] + 3 * a * t * t * c2[1] + t * t * t * q[1]
              ]);
            }
            return rev ? pts.reverse() : pts;
          },
          o0 = dir(P[0], P[m]),
          o1 = dir(P[P.length - 1], P[P.length - 1 - m]),
          a = find(P[0], o0),
          b = find(P[P.length - 1], o1);
        if (a) {
          P = curve(a, P[0], o0, false).concat(P);
          j0 = true;
        }
        if (b && b !== a) {
          P = P.concat(curve(b, P[P.length - 1], o1, true));
          j1 = true;
        }
      }
      const n = P.length,
        cum = [0];
      for (let k = 1; k < n; k++) cum.push(cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
      const tot = cum[n - 1],
        Lt = Math.min(0.5, tot * 0.35);
      if (tot < 0.3) continue;
      const pts = P.map((q, k) => {
        const d = 0.04,
          gx = hAt(q[0] + d, q[1]) - hAt(q[0] - d, q[1]),
          gy = hAt(q[0], q[1] + d) - hAt(q[0], q[1] - d),
          gl = Math.hypot(gx, gy) || 1;
        const ckj = Math.max(j0 ? 1 - sm(0, 2.4, cum[k]) : 0, j1 ? 1 - sm(0, 2.4, tot - cum[k]) : 0),
          ckn = (1 - sm(0.2, 1.6, cdAt(q[0], q[1]))) * 0.35;
        return [
          q[0],
          q[1],
          -gx / gl,
          -gy / gl,
          (closed ? 1 : (j0 ? 1 : sm(0, Lt, cum[k])) * (j1 ? 1 : sm(0, Lt, tot - cum[k]))) *
            Math.max(stAt(q[0], q[1]), ckj),
          Math.max(ckj, ckn)
        ];
      });
      let bx0 = 1e9,
        by0 = 1e9,
        bx1 = -1e9,
        by1 = -1e9;
      for (const q of pts) {
        if (q[0] < bx0) bx0 = q[0];
        if (q[0] > bx1) bx1 = q[0];
        if (q[1] < by0) by0 = q[1];
        if (q[1] > by1) by1 = q[1];
      }
      if (closed) pts.push(pts[0]);
      out.push({pts, bb: [bx0, by0, bx1, by1]});
    }
    LVN.set(L, {sig, lines: out.slice(o0)});
  }
  F.lv = LVN;
  F.k = key;
  F.v = out;
  built(F);
  return out;
}
function setRough(i, v) {
  const o = S.r[i];
  if (v === 3 && o !== 3 && S.t[i] < 3) S.e[i] = cl(S.e[i] - 1, -8, 24);
  else if (o === 3 && v !== 3) S.e[i] = cl(S.e[i] + 1, -8, 24);
  S.r[i] = v;
}

// Footpaths clear the ground cover they cross: cover is drawn into a layer, the trail band (and its rim) is erased from it, and the
// layer is laid over the trail, so tall grass, rocks or mud end at the path's edge instead of the path lying flat on top of them.
function coverCut(c, z, ox, oy, draw) {
  const G = trailGeo(),
    cv = c.canvas;
  if (!G || !cv || !cv.width) {
    draw(c);
    return;
  }
  const F = coverCut;
  if (!F.l || F.l.width !== cv.width || F.l.height !== cv.height) {
    F.l = document.createElement('canvas');
    F.l.width = cv.width;
    F.l.height = cv.height;
    F.g = F.l.getContext('2d');
  }
  const L = F.g,
    tf = c.getTransform();
  L.setTransform(1, 0, 0, 1, 0, 0);
  L.globalCompositeOperation = 'source-over';
  L.globalAlpha = 1;
  L.filter = 'none';
  L.clearRect(0, 0, cv.width, cv.height);
  L.setTransform(tf);
  draw(L);
  L.save();
  L.globalCompositeOperation = 'destination-out';
  L.translate(ox, oy);
  L.scale(z, z);
  L.lineJoin = 'round';
  L.lineCap = 'round';
  L.fillStyle = L.strokeStyle = '#000';
  L.fill(G.body);
  L.fill(G.dots);
  L.lineWidth = Math.max(2.5, z * 0.06) / z;
  L.stroke(G.body);
  L.stroke(G.dots);
  L.restore();
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.filter = 'none';
  c.drawImage(F.l, 0, 0);
  c.restore();
}
