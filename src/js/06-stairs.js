// ===== Stair flights: straight runs, landings, turns (a landing, winders or a curved sweep) and the heights between =====
// An ST entry {x,y,d} is one square of stairs climbing toward side d (0 up, 1 right, 2 down, 3 left). Optional fields:
//  k 'l': a flat landing. k 'c': a turning square; its treads fan round a pivot at px,py (a grid point, relative to the
//  square's top-left corner) between radii r0..r1 (squares) and sweep a0→a1 (radians) as they climb; cv 1 gives the
//  flight a curved outer edge. ra: drawn turned by this much (radians), to face a slanted wall. f: flight id; squares of one flight join up, separate flights keep their own outline.
const SDX = [0, 1, 0, -1],
  SDY = [-1, 0, 1, 0],
  sdir = (dx, dy) => (dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3);
function stJoin(s, n) {
  if (!n) return false;
  if (s.f && n.f) return s.f === n.f;
  if (s.k || n.k) return true;
  return s.d === n.d;
}
// jitter shared by every square that touches the same grid point, so tread lines and joints run on across a flight
const stJ = (gx, gy, k) => hash(Math.round(gx * 24), Math.round(gy * 24), 300 + k) - 0.5;
function drawStairs(c, z, ox, oy, x0, y0, x1, y1) {
  if (!ST.length) return;
  const M = new Map();
  for (const s of ST) M.set(s.y * W + s.x, s);
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : M.get(y * W + x) || null),
    nb = (s, k) => at(s.x + SDX[k], s.y + SDY[k]);
  for (const s of ST) {
    if (s.x < x0 || s.x >= x1 || s.y < y0 || s.y >= y1) continue;
    const X = ox + s.x * z,
      Y = oy + s.y * z;
    const sf = stSoft(s, nb),
      one = (c, X, Y) => {
        c.save();
        c.beginPath();
        c.rect(X, Y, z, z);
        c.clip();
        c.fillStyle = mixH(th.t[2], '#000000', 0.25);
        c.fillRect(X, Y, z, z);
        if (s.k === 'l') stLand(c, z, s, X, Y);
        else if (s.k === 'c') stTurn(c, z, s, X, Y);
        else stRun(c, z, s, X, Y, at, nb);
        stWear(c, z, s, X, Y);
        stEdge(c, z, s, X, Y, nb, sf);
        c.restore();
      };
    // against a slanted castle wall a flight is drawn turned to face it (ra, 24d-castles)
    if (s.ra) {
      c.save();
      c.translate(X + z / 2, Y + z / 2);
      c.rotate(s.ra);
      c.translate(-X - z / 2, -Y - z / 2);
    }
    if (!sf) one(c, X, Y);
    else {
      // ends you walk on or off fade into the ground instead of stopping at an outline: drawn apart, then faded toward those edges
      const tr = c.getTransform(),
        sk = Math.hypot(tr.a, tr.b) || 1,
        m = 2,
        N = Math.ceil((z + 2 * m) * sk),
        sc = stScr(N),
        x = sc.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, N, N);
      x.setTransform(sk, 0, 0, sk, 0, 0);
      one(x, m, m);
      x.globalCompositeOperation = 'destination-in';
      const fd = z * 0.42;
      for (let k = 0; k < 4; k++) {
        if (!((sf >> k) & 1)) continue;
        const ax = m + (k === 1 ? z : 0),
          ay = m + (k === 2 ? z : 0),
          g = x.createLinearGradient(ax, ay, ax - SDX[k] * fd, ay - SDY[k] * fd);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.45, 'rgba(0,0,0,.6)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        x.fillStyle = g;
        x.fillRect(0, 0, z + 2 * m, z + 2 * m);
      }
      x.globalCompositeOperation = 'source-over';
      c.drawImage(sc, 0, 0, N, N, X - m, Y - m, z + 2 * m, z + 2 * m);
    }
    if (s.ra) c.restore();
  }
  // boulders along the hard sides of runs and the outside of turns, half on the stair cheek and half on the ground, drawn unclipped over both
  const LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    rk = (PC[th.kind] || PC.m).rk;
  for (const s of ST) {
    if (s.k === 'l' || s.ra || s.x < x0 - 1 || s.x > x1 || s.y < y0 - 1 || s.y > y1) continue;
    const sf = stSoft(s, nb);
    for (let k = 0; k < 4; k++) {
      if (!s.k && k !== (s.d + 1) % 4 && k !== (s.d + 3) % 4) continue;
      if (stJoin(s, nb(s, k)) || (sf >> k) & 1) continue;
      for (let m2 = 0; m2 < 2; m2++) {
        const H_ = j => hash(s.x * 31 + k * 7 + m2, s.y * 17 + m2, 1601 + j);
        if (H_(0) > 0.5) continue;
        const t = 0.2 + 0.6 * H_(1),
          r = (0.13 + 0.1 * H_(2)) * z,
          of = (0.02 + 0.08 * H_(3)) * z,
          ex = k === 1 ? 1 : k === 3 ? 0 : t,
          ey = k === 2 ? 1 : k === 0 ? 0 : t;
        stRock(
          c,
          ox + (s.x + ex) * z + SDX[k] * of,
          oy + (s.y + ey) * z + SDY[k] * of,
          r,
          s.x * 97 + s.y * 13 + k * 5 + m2,
          lx,
          ly,
          rk,
          z
        );
      }
    }
  }
}
// a boulder: shadow away from the sun, an irregular body, a lit cap toward the sun, inked
function stRock(c, X, Y, r, sd, lx, ly, rk, z) {
  const pts = [];
  for (let j = 0; j < 7; j++) {
    const an = ((j + hash(sd, j, 1611) * 0.6) / 7) * 6.283,
      rj = r * (0.72 + hash(sd, j, 1612) * 0.4);
    pts.push([Math.cos(an) * rj, Math.sin(an) * rj * 0.86]);
  }
  const poly = (ox, oy, k) => {
    c.beginPath();
    pts.forEach(([a, b], j) =>
      j ? c.lineTo(X + ox + a * k, Y + oy + b * k) : c.moveTo(X + ox + a * k, Y + oy + b * k)
    );
    c.closePath();
  };
  c.save();
  poly(-lx * r * 0.45, -ly * r * 0.45, 1.05);
  c.fillStyle = `rgba(${th.sh},.32)`;
  c.fill();
  poly(0, 0, 1);
  c.fillStyle = mixH(rk[0], rk[1], 0.35 + hash(sd, 9, 1613) * 0.3);
  c.fill();
  c.save();
  c.clip();
  poly(lx * r * 0.3, ly * r * 0.3, 0.72);
  c.fillStyle = mixH(rk[1], '#ffffff', 0.18);
  c.globalAlpha *= 0.7;
  c.fill();
  c.restore();
  poly(0, 0, 1);
  c.strokeStyle = th.ink;
  c.lineWidth = Math.max(1, z * 0.03);
  c.stroke();
  c.restore();
}
// Which edges of a square fade out (bit k for side k): the ends of a run or landing, in the way the flight travels, that open
// onto ground you can walk to from there; sides, turns, drops and other flights keep their hard edge.
function stSoft(s, nb) {
  if (s.k === 'c') return 0;
  let o = 0;
  const i = s.y * W + s.x;
  for (let k = 0; k < 4; k++) {
    if (k !== s.d && k !== (s.d + 2) % 4) continue;
    if (nb(s, k)) continue;
    const X = s.x + SDX[k],
      Y = s.y + SDY[k];
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const j = Y * W + X;
    if (S.t[j] >= ROCK) continue;
    const de = S.e[j] - S.e[i];
    if (s.k === 'l' ? Math.abs(de) <= 2 : k === s.d ? de >= -2 && de <= 6 : Math.abs(de) <= 2) o |= 1 << k;
  }
  return o;
}
function stScr(N) {
  const F = stScr;
  if (!F.c) F.c = document.createElement('canvas');
  if (F.c.width < N || F.c.height < N) {
    F.c.width = F.c.height = Math.max(N, F.c.width);
  }
  return F.c;
}
// a straight square: six treads across the climb, lighter as they rise
// a straight square: four rough stone steps across the climb, lighter as they rise. Each step is a row of separate blocks whose
// joints are placed by map position, so a wide flight is laid in one running bond; steps vary a little in depth from row to row.
function stRun(c, z, s, X, Y, at, nb) {
  const d = s.d,
    ca = [1, 0, -1, 0][d],
    sa = [0, 1, 0, -1][d],
    cx = X + 0.5 * z,
    cy = Y + 0.5 * z,
    gx = s.x + 0.5,
    gy = s.y + 0.5,
    NT = 4,
    ga = c.globalAlpha,
    P = (u, v) => [cx + (u * ca - v * sa) * z, cy + (u * sa + v * ca) * z],
    J = (u, v) => stJ(gx + u * ca - v * sa, gy + u * sa + v * ca, 0) * 0.03,
    al = d === 0 ? -s.y : d === 2 ? s.y : d === 1 ? s.x : -s.x,
    Lc = d % 2 ? s.y : s.x,
    sg = d < 2 ? 1 : -1,
    st = th.t[2],
    vb = k => (k <= 0 ? 0.5 : k >= NT ? -0.5 : 0.5 - k / NT + (hash(al * NT + k, 7, 1501) - 0.5) * 0.07),
    // each riser faces down the flight: the sun lights its nosing and darkens the crease at its foot by that facing
    rs = faceLight(-SDX[d], -SDY[d]),
    noseC = `rgba(255,252,240,${cl(0.38 + rs * 0.5, 0.08, 0.45).toFixed(3)})`,
    creaseC = `rgba(20,14,8,${cl(0.12 - rs * 0.6, 0.08, 0.5).toFixed(3)})`;
  for (let k = 0; k < NT; k++) {
    const R = al * NT + k,
      yb = vb(k),
      ya = vb(k + 1);
    // joints in map units across this square, always one at each square edge so blocks never straddle squares
    const G = [Lc];
    for (
      let g = Lc + 0.18 + hash(Lc, R, 1502) * 0.3;
      g < Lc + 0.86;
      g += 0.3 + hash(Math.round(g * 20), R, 1503) * 0.28
    )
      G.push(g);
    G.push(Lc + 1);
    for (let b = 0; b < G.length - 1; b++) {
      let u0 = sg * (G[b] - (Lc + 0.5)),
        u1 = sg * (G[b + 1] - (Lc + 0.5));
      if (u0 > u1) [u0, u1] = [u1, u0];
      const gp = 0.012,
        q = [
          P(u0 + gp, ya + J(u0, ya) + gp),
          P(u1 - gp, ya + J(u1, ya) + gp),
          P(u1 - gp, yb + J(u1, yb) - gp),
          P(u0 + gp, yb + J(u0, yb) - gp)
        ],
        h1 = hash(Math.round(G[b] * 40), R, 1504);
      c.beginPath();
      c.moveTo(...q[0]);
      c.lineTo(...q[1]);
      c.lineTo(...q[2]);
      c.lineTo(...q[3]);
      c.closePath();
      c.fillStyle = mixH(st, '#ffffff', cl(0.06 + k * 0.045 + (h1 - 0.5) * 0.09, 0, 0.5));
      c.fill();
      c.fillStyle = `rgba(40,32,24,${hash(Math.round(G[b] * 40), R, 1505) * 0.2})`;
      c.fill();
      c.strokeStyle = th.ink;
      c.globalAlpha = ga * 0.32;
      c.lineWidth = LWn(z) * 0.8;
      c.stroke();
      c.globalAlpha = ga;
      // the worn front edge of each block catches the light; the crease against the next step up stays dark
      const n0 = P(u0 + 0.03, yb + J(u0, yb) - 0.03),
        n1 = P(u1 - 0.03, yb + J(u1, yb) - 0.03);
      c.strokeStyle = noseC;
      c.lineWidth = Math.max(1, z * 0.022);
      c.beginPath();
      c.moveTo(...n0);
      c.lineTo(...n1);
      c.stroke();
      const r0 = P(u0 + 0.02, ya + J(u0, ya) + 0.04),
        r1 = P(u1 - 0.02, ya + J(u1, ya) + 0.04);
      c.strokeStyle = creaseC;
      c.lineWidth = Math.max(1.5, z * 0.055);
      c.beginPath();
      c.moveTo(...r0);
      c.lineTo(...r1);
      c.stroke();
    }
    // each step's front edge is one strong inked line across the whole square, so steps read before joints
    if (k < NT) {
      const a0 = P(-0.5, yb + J(-0.5, yb)),
        a1 = P(0.5, yb + J(0.5, yb));
      c.strokeStyle = th.ink;
      c.globalAlpha = ga * 0.75;
      c.lineWidth = LWn(z) * 1.3;
      c.beginPath();
      c.moveTo(...a0);
      c.lineTo(...a1);
      c.stroke();
      c.globalAlpha = ga;
    }
  }
  // one arrow per run, on the bottom row, in the middle of its width
  const run = n => n && !n.k && n.d === d && stJoin(s, n);
  if (run(nb(s, (d + 2) % 4))) return;
  let l = 0,
    r = 0;
  for (let x = s.x, y = s.y, k = 0; k < 9; k++) {
    x += SDX[(d + 3) % 4];
    y += SDY[(d + 3) % 4];
    if (!run(at(x, y))) break;
    l++;
  }
  for (let x = s.x, y = s.y, k = 0; k < 9; k++) {
    x += SDX[(d + 1) % 4];
    y += SDY[(d + 1) % 4];
    if (!run(at(x, y))) break;
    r++;
  }
  if (l !== r && l !== r - 1) return;
  const o = l === r ? 0 : 0.5,
    A = P(o, -0.2),
    B = P(o - 0.15, 0.05),
    C = P(o + 0.15, 0.05);
  c.fillStyle = 'rgba(0,0,0,.2)';
  c.beginPath();
  c.moveTo(...A);
  c.lineTo(...B);
  c.lineTo(...C);
  c.fill();
}
// a turning square: stone steps fanning round the pivot (four to a square at mid-radius), each split along its length into
// blocks, with a strong inked front edge, a lit nosing and a dark crease against the next step up; a curved flight fills
// outside its arc with the stone cheek
function stTurn(c, z, s, X, Y) {
  const px = X + s.px * z,
    py = Y + s.py * z,
    R0 = s.r0 || 0,
    R1 = s.r1 || 1,
    r0 = R0 * z,
    r1 = R1 * z,
    a0 = s.a0,
    a1 = s.a1,
    N = Math.max(3, Math.round((4 * Math.abs(a1 - a0) * (R0 + R1)) / 2)),
    R = s.cv ? r1 : r1 * 1.5 + z,
    ga = c.globalAlpha,
    st = th.t[2],
    gk = Math.round((s.x + s.px) * 7 + (s.y + s.py) * 131),
    A = (t, r) => [px + Math.cos(t) * r, py + Math.sin(t) * r],
    arcP = (ra, rb, t0, t1) => {
      c.beginPath();
      c.moveTo(...A(t0, ra));
      c.lineTo(...A(t0, rb));
      c.arc(px, py, rb, t0, t1, t1 < t0);
      c.lineTo(...A(t1, ra));
      if (ra > 0) c.arc(px, py, ra, t1, t0, t0 < t1);
      c.closePath();
    };
  for (let j = 0; j < N; j++) {
    const jt = k =>
        (stJ(s.x + s.px + Math.cos(k) * R1 * 0.7, s.y + s.py + Math.sin(k) * R1 * 0.7, 1) * 0.03) / Math.max(1, R1),
      t0 = a0 + ((a1 - a0) * j) / N,
      t1 = a0 + ((a1 - a0) * (j + 1)) / N,
      u0 = t0 + (j ? jt(t0) : 0),
      u1 = t1 + (j < N - 1 ? jt(t1) : 0),
      k = j % 4,
      dl = u1 > u0 ? 0.035 : -0.035;
    // blocks along the step: joints at radii placed from the step's own seed, staggered step to step
    const RJ = [r0];
    for (
      let r = r0 + z * (0.15 + hash(gk, j, 1701) * 0.3);
      r < R - z * 0.12;
      r += z * (0.3 + hash(gk, j * 9 + Math.round(r), 1702) * 0.25)
    )
      RJ.push(r);
    RJ.push(R);
    for (let b = 0; b < RJ.length - 1; b++) {
      arcP(RJ[b], RJ[b + 1], u0, u1);
      const h1 = hash(gk, j * 17 + b, 1703);
      c.fillStyle = mixH(st, '#ffffff', cl(0.06 + k * 0.045 + (h1 - 0.5) * 0.09, 0, 0.5));
      c.fill();
      c.fillStyle = `rgba(40,32,24,${hash(gk, j * 17 + b, 1704) * 0.2})`;
      c.fill();
      c.strokeStyle = th.ink;
      c.globalAlpha = ga * 0.32;
      c.lineWidth = LWn(z) * 0.8;
      c.stroke();
      c.globalAlpha = ga;
    }
    // the riser at the top of this step faces back down the turn
    const sg_ = Math.sign(dl),
      rsA = faceLight(sg_ * Math.sin(u1), -sg_ * Math.cos(u1)),
      rsB = faceLight(sg_ * Math.sin(u0), -sg_ * Math.cos(u0));
    c.strokeStyle = `rgba(255,252,240,${cl(0.38 + rsB * 0.5, 0.08, 0.45).toFixed(3)})`;
    c.lineWidth = Math.max(1, z * 0.022);
    c.beginPath();
    c.moveTo(...A(u0 + (dl * 0.6) / Math.max(0.5, R1), Math.max(r0, z * 0.08)));
    c.lineTo(...A(u0 + (dl * 0.6) / Math.max(0.5, R1), R));
    c.stroke();
    c.strokeStyle = `rgba(20,14,8,${cl(0.12 - rsA * 0.6, 0.08, 0.5).toFixed(3)})`;
    c.lineWidth = Math.max(1.5, z * 0.055);
    c.beginPath();
    c.moveTo(...A(u1 - dl / Math.max(0.5, R1), Math.max(r0, z * 0.08)));
    c.lineTo(...A(u1 - dl / Math.max(0.5, R1), R));
    c.stroke();
    if (j > 0) {
      c.strokeStyle = th.ink;
      c.globalAlpha = ga * 0.75;
      c.lineWidth = LWn(z) * 1.3;
      c.beginPath();
      c.moveTo(...A(u0, r0));
      c.lineTo(...A(u0, R));
      c.stroke();
      c.globalAlpha = ga;
    }
  }
  if (s.cv) {
    c.beginPath();
    c.rect(X, Y, z, z);
    c.moveTo(px + r1, py);
    c.arc(px, py, r1, 0, Math.PI * 2);
    c.fillStyle = mixH(th.t[2], '#000000', 0.38);
    c.fill('evenodd');
    c.strokeStyle = 'rgba(255,255,255,.18)';
    c.lineWidth = Math.max(1, z * 0.02);
    c.beginPath();
    c.arc(px, py, r1 + z * 0.05, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = th.ink;
    c.lineWidth = Math.max(1.5, z * 0.05);
    c.beginPath();
    c.arc(px, py, r1, 0, Math.PI * 2);
    c.stroke();
  }
  if (r0 > 0) {
    c.beginPath();
    c.arc(px, py, r0, 0, Math.PI * 2);
    c.fillStyle = mixH(th.t[2], '#000000', 0.3);
    c.fill();
    c.strokeStyle = th.ink;
    c.lineWidth = Math.max(1.5, z * 0.05);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.15)';
    c.beginPath();
    c.arc(px - r0 * 0.25, py - r0 * 0.25, r0 * 0.5, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillStyle = th.ink;
    c.beginPath();
    c.arc(px, py, Math.max(1.5, z * 0.07), 0, Math.PI * 2);
    c.fill();
  }
}
// a landing: one flat slab laid in staggered flagstones whose joints run on from square to square
function stLand(c, z, s, X, Y) {
  const ga = c.globalAlpha;
  c.fillStyle = mixH(th.t[2], '#ffffff', 0.16);
  c.fillRect(X, Y, z, z);
  for (let k = 0; k < 2; k++) {
    const r = s.y * 2 + k,
      sh = r % 2 ? 0.25 : 0,
      y0 = Y + (k * z) / 2;
    for (let m = -1; m < 2; m++) {
      const a = s.x + sh + m * 0.5;
      c.fillStyle = `rgba(40,32,24,${hash(Math.round(a * 2), r, 317) * 0.16})`;
      c.fillRect(X + (a - s.x) * z, y0, z / 2, z / 2);
    }
  }
  c.strokeStyle = th.ink;
  c.globalAlpha = ga * 0.4;
  c.lineWidth = Math.max(0.7, z * 0.016);
  c.beginPath();
  for (let k = 0; k < 2; k++) {
    const r = s.y * 2 + k,
      sh = r % 2 ? 0.25 : 0,
      yy = s.y + k * 0.5;
    c.moveTo(X, Y + (k * 0.5 + stJ(s.x, yy, 2) * 0.03) * z);
    c.lineTo(X + z, Y + (k * 0.5 + stJ(s.x + 1, yy, 2) * 0.03) * z);
    for (let m = 0; m < 2; m++) {
      const a = sh + m * 0.5,
        xa = X + (a + stJ(s.x + a, yy, 3) * 0.04) * z;
      c.moveTo(xa, Y + (k * z) / 2);
      c.lineTo(xa, Y + ((k + 1) * z) / 2);
    }
  }
  c.stroke();
  c.globalAlpha = ga;
  c.strokeStyle = 'rgba(255,255,255,.18)';
  c.lineWidth = Math.max(1, z * 0.02);
  c.beginPath();
  c.moveTo(X + z * 0.04, Y + z * 0.03);
  c.lineTo(X + z * 0.96, Y + z * 0.03);
  c.stroke();
}
// cracks and moss, as before
function stWear(c, z, s, X, Y) {
  const hs = (k, j) => hash(s.x * 7 + s.y * 13, k, 300 + j),
    cx = X + 0.5 * z,
    cy = Y + 0.5 * z;
  c.strokeStyle = 'rgba(0,0,0,.45)';
  c.lineWidth = Math.max(1, z * 0.025);
  c.beginPath();
  for (let j = 0; j < 2; j++) {
    const px = cx + (hs(9, j) - 0.5) * 0.8 * z,
      py = cy + (hs(10, j) - 0.5) * 0.8 * z;
    c.moveTo(px, py);
    c.lineTo(px + (hs(11, j) - 0.5) * 0.2 * z, py + 0.12 * z);
    c.lineTo(px + (hs(12, j) - 0.5) * 0.2 * z, py + 0.22 * z);
  }
  c.stroke();
  c.fillStyle = 'rgba(95,115,70,.4)';
  for (let j = 0; j < 5; j++) {
    c.beginPath();
    c.arc(cx + (hs(20, j) - 0.5) * 0.95 * z, cy + (hs(21, j) - 0.5) * 0.95 * z, z * (0.015 + hs(22, j) * 0.03), 0, 7);
    c.fill();
  }
}
// outline only where the flight ends; the sides of a run and the outside of a turn get a darker stone cheek
function stEdge(c, z, s, X, Y, nb, sf) {
  const cw = z * 0.09;
  for (let k = 0; k < 4; k++) {
    if (stJoin(s, nb(s, k)) || (sf >> k) & 1) continue;
    const side = s.k === 'c' || (!s.k && (k === (s.d + 1) % 4 || k === (s.d + 3) % 4)),
      ax = X + (k === 1 ? z : 0),
      ay = Y + (k === 2 ? z : 0),
      bx = X + (k === 0 || k === 2 ? z : 0) + (k === 1 ? z : 0),
      by = Y + (k === 1 || k === 3 ? z : 0) + (k === 2 ? z : 0),
      nx = -SDX[k],
      ny = -SDY[k],
      w = stJ(s.x + (ax + bx - 2 * X) / (2 * z), s.y + (ay + by - 2 * Y) / (2 * z), 4) * z * 0.05,
      mx = (ax + bx) / 2 - nx * w,
      my = (ay + by) / 2 - ny * w;
    if (side) {
      c.fillStyle = mixH(th.t[2], '#000000', 0.4);
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(mx, my);
      c.lineTo(bx, by);
      c.lineTo(bx + nx * cw, by + ny * cw);
      c.lineTo(ax + nx * cw, ay + ny * cw);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.2)';
      c.lineWidth = Math.max(1, z * 0.02);
      c.beginPath();
      c.moveTo(ax + nx * cw, ay + ny * cw);
      c.lineTo(bx + nx * cw, by + ny * cw);
      c.stroke();
    }
    c.strokeStyle = th.ink;
    c.lineWidth = Math.max(2.5, z * 0.09);
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(mx, my);
    c.lineTo(bx, by);
    c.stroke();
  }
}
// Plan a flight along P, a path of squares (each beside the last, starting at the bottom or the top). o: n width, turn
// 'l' (landing), 'w' (winders) or 'c' (curved), every (stair squares between landings, 0 for none), e0 the height at the
// first square, e1 the height just past the last, end (optional) the side the last square leads off by, land (depth of a landing past the end at e1, 0 for none), dir (the way
// a one-square flight climbs), f flight id. Returns [{x,y,e,s}]: the square, its new height and its ST entry.
function stPlan(P, o) {
  const L = P.length;
  if (!L) return [];
  const n = o.n || 1,
    A = [];
  for (let a = 0; a < n; a++) A.push(a - ((n - 1) >> 1));
  const din = [],
    dout = [];
  for (let i = 0; i < L; i++)
    din.push(
      L < 2
        ? o.dir
        : i
          ? sdir(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
          : sdir(P[1][0] - P[0][0], P[1][1] - P[0][1])
    );
  for (let i = 0; i < L; i++) dout.push(i < L - 1 ? din[i + 1] : o.end != null ? o.end : din[i]);
  const kind = din.map((m, i) => (m === dout[i] ? 'S' : o.turn === 'l' ? 'L' : 'T')),
    rise = k => k !== 'L',
    suf = new Array(L + 1).fill(0);
  for (let i = L - 1; i >= 0; i--) suf[i] = suf[i + 1] + (rise(kind[i]) ? 1 : 0);
  if (o.every > 0) {
    let cnt = 0;
    for (let i = 0; i < L; i++) {
      if (kind[i] === 'L') {
        cnt = 0;
        continue;
      }
      if (cnt >= o.every && kind[i] === 'S' && suf[i + 1] >= 1) {
        kind[i] = 'P';
        cnt = 0;
        continue;
      }
      cnt++;
    }
  }
  const Rr = o.e1 - o.e0,
    asc = Rr >= 0,
    Wt = kind.filter(rise).length - kind.filter(k => k === 'P').length,
    he = [];
  let cum = 0;
  for (let i = 0; i < L; i++) {
    const w = kind[i] === 'S' || kind[i] === 'T' ? 1 : 0,
      h0 = o.e0 + (Wt ? (Rr * cum) / Wt : 0),
      h1 = o.e0 + (Wt ? (Rr * (cum + w)) / Wt : 0);
    he.push(Math.round(w ? Math.min(h0, h1) : h0));
    cum += w;
  }
  const out = new Map(),
    put = (x, y, e, s) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const k = y * W + x;
      if (out.has(k) || bldAtXY(x, y)) return;
      s.x = x;
      s.y = y;
      if (o.f) s.f = o.f;
      out.set(k, {x, y, e, s});
    },
    pv = k => [SDX[(k + 1) % 4], SDY[(k + 1) % 4]],
    ang = k => Math.atan2(SDY[k], SDX[k]);
  // turns first, so their square block wins over the runs that meet it
  for (let i = 0; i < L; i++) {
    if (kind[i] !== 'T' && kind[i] !== 'L') continue;
    const [x, y] = P[i],
      m1 = din[i],
      m2 = dout[i],
      [ux, uy] = pv(m1),
      [vx, vy] = pv(m2),
      B = [];
    for (const a of A) for (const b of A) B.push([x + ux * a + vx * b, y + uy * a + vy * b]);
    if (kind[i] === 'L') {
      for (const [X, Y] of B) put(X, Y, he[i], {d: asc ? m2 : (m1 + 2) % 4, k: 'l'});
      continue;
    }
    const bx0 = Math.min(...B.map(q => q[0])),
      bx1 = Math.max(...B.map(q => q[0])),
      by0 = Math.min(...B.map(q => q[1])),
      by1 = Math.max(...B.map(q => q[1])),
      ix = SDX[m2] - SDX[m1],
      iy = SDY[m2] - SDY[m1],
      gx = ix < 0 ? bx0 : bx1 + 1,
      gy = iy < 0 ? by0 : by1 + 1;
    let s0 = ang((m2 + 2) % 4),
      dl = ang(m1) - s0;
    while (dl > Math.PI) dl -= 2 * Math.PI;
    while (dl <= -Math.PI) dl += 2 * Math.PI;
    let a0 = s0,
      a1 = s0 + dl;
    if (!asc) [a0, a1] = [a1, a0];
    for (const [X, Y] of B)
      put(X, Y, he[i], {
        d: asc ? m2 : (m1 + 2) % 4,
        k: 'c',
        px: gx - X,
        py: gy - Y,
        r0: o.turn === 'c' ? 0.3 : 0,
        r1: n,
        a0: +a0.toFixed(4),
        a1: +a1.toFixed(4),
        ...(o.turn === 'c' ? {cv: 1} : {})
      });
  }
  for (let i = 0; i < L; i++) {
    if (kind[i] !== 'S' && kind[i] !== 'P') continue;
    const [x, y] = P[i],
      m = din[i],
      [ux, uy] = pv(m);
    for (const a of A)
      put(
        x + ux * a,
        y + uy * a,
        he[i],
        kind[i] === 'P' ? {d: asc ? m : (m + 2) % 4, k: 'l'} : {d: asc ? m : (m + 2) % 4}
      );
  }
  if (o.land > 0) {
    const [x, y] = P[L - 1],
      m = dout[L - 1],
      [ux, uy] = pv(m);
    for (let t = 1; t <= o.land; t++)
      for (const a of A)
        put(x + SDX[m] * t + ux * a, y + SDY[m] * t + uy * a, Math.round(o.e1), {d: asc ? m : (m + 2) % 4, k: 'l'});
  }
  return [...out.values()];
}
// Lay a planned flight: set the heights, clear what stood there, and face with masonry any side where the flight stands
// 7.5 ft or more proud of the ground beside it, or is cut that deep into it. free: a generator's flight (left unlocked, so
// the scene can be rebuilt, and without the masonry, which the generator adds itself).
function stApply(plan, gen, free) {
  const K = new Set(plan.map(q => q.y * W + q.x));
  ST = ST.filter(s => !K.has(s.y * W + s.x));
  PR = PR.filter(p => p.bid || !K.has((p.y | 0) * W + (p.x | 0)));
  for (const q of plan) {
    const i = q.y * W + q.x;
    S.e[i] = cl(q.e, -8, 24);
    if (!free) S.l[i] = 1;
    S.r[i] = 0;
    if (S.t[i] >= ROCK) S.t[i] = STONE;
    if (S.t[i] === WATER && S.e[i] > wmax()) S.t[i] = GRASS;
    ST.push(q.s);
    if (gen && GEN.st) GEN.st.push(q.s);
  }
  if (!free)
    for (const q of plan)
      for (let k = 0; k < 4; k++) {
        const X = q.x + SDX[k],
          Y = q.y + SDY[k];
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const i = q.y * W + q.x,
          j = Y * W + X;
        if (K.has(j)) continue;
        const hi = S.e[i] >= S.e[j] ? i : j;
        if (Math.abs(S.e[i] - S.e[j]) >= CLF && S.t[hi] < WATER) S.c[hi] |= C_REVET;
      }
}
// The Flight tool: drag a path; on release it becomes a flight.
let FLP = null;
function flightPt(p) {
  const x = Math.floor(p.x),
    y = Math.floor(p.y);
  if (p === start) FLP = [];
  const P = FLP;
  if (!P || x < 0 || y < 0 || x >= W || y >= H) return;
  const add = (x, y) => {
      const k = P.findIndex(q => q[0] === x && q[1] === y);
      if (k >= 0) P.length = k + 1;
      else P.push([x, y]);
    },
    la = P[P.length - 1];
  if (!la) return add(x, y);
  if (la[0] === x && la[1] === y) return;
  // a diagonal step (or a jump) goes round through the square that keeps the current heading
  const pr = P[P.length - 2],
    hz = pr ? pr[1] === la[1] : Math.abs(x - la[0]) >= Math.abs(y - la[1]);
  let cx = la[0],
    cy = la[1];
  while (cx !== x || cy !== y) {
    if ((hz && cx !== x) || cy === y) cx += Math.sign(x - cx);
    else cy += Math.sign(y - cy);
    add(cx, cy);
  }
}
// Which way a flight along the squares P leaves its last one, and the heights where it starts and just past its end. A flight of one
// square goes toward its highest or lowest neighbour.
function flightEnds(P) {
  const L = P.length,
    ev = (x, y) => S.e[cl(y, 0, H - 1) * W + cl(x, 0, W - 1)],
    [fx, fy] = P[L - 1];
  let dir;
  if (L > 1) dir = sdir(fx - P[L - 2][0], fy - P[L - 2][1]);
  else {
    const e0 = ev(fx, fy);
    let bv = -99;
    dir = 0;
    for (let k = 0; k < 4; k++) {
      const X = fx + SDX[k],
        Y = fy + SDY[k];
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const v = Math.abs(ev(X, Y) - e0);
      if (v > bv) {
        bv = v;
        dir = k;
      }
    }
  }
  const bx = fx + SDX[dir],
    by = fy + SDY[dir],
    past = bx < 0 || by < 0 || bx >= W || by >= H ? ev(fx, fy) : ev(bx, by);
  return {dir, e0: ev(P[0][0], P[0][1]), past};
}
function flightOpts(P) {
  const {dir, e0, past} = flightEnds(P),
    n = +$('#bsz').value,
    set = $('#stop').value === 's',
    e1 = set ? elv() : past;
  return {
    n,
    turn: $('#strn').value,
    every: +$('#slnd').value,
    e0,
    e1,
    land: set && Math.abs(e1 - past) >= 1 ? Math.min(2, n) : 0,
    dir,
    f: 1 + ((Math.random() * 1e9) | 0)
  };
}
// On release the flight is laid as a Shapes object (06b-objects), so it can be reshaped later; its handles are the two ends
// and every corner. Remove takes away any flight the drag crosses (putting back what was under it) and loose stairs.
function flightEnd() {
  const P = FLP;
  FLP = null;
  if (!P || !P.length) return;
  if (rmv()) {
    const K = new Set(stPlan(P, flightOpts(P)).map(q => q.y * W + q.x));
    for (const ob of OB.filter(q => q.k === 'flight' && q.cells.some(i => K.has(i)))) obDel(ob);
    ST = ST.filter(s => !K.has(s.y * W + s.x));
    return;
  }
  const o = flightOpts(P),
    nodes = P.filter(
      (q, i) =>
        !i ||
        i === P.length - 1 ||
        q[0] - P[i - 1][0] !== P[i + 1][0] - q[0] ||
        q[1] - P[i - 1][1] !== P[i + 1][1] - q[1]
    ).map(q => [...q]);
  const set = $('#stop').value === 's';
  OSEL = obAdd({k: 'flight', nodes, n: o.n, turn: o.turn, every: o.every, set, e1: set ? o.e1 : null, f: o.f}).id;
  const R = o.e1 - o.e0,
    sq = P.length,
    st = Math.abs(R) / Math.max(1, sq);
  say(
    R
      ? `Flight ${R > 0 ? 'up' : 'down'} ${Math.abs(R) * 2.5} ft over ${sq} square${sq > 1 ? 's' : ''}${st > 4 ? ' — very steep; drag a longer path for gentler stairs' : ''}`
      : 'Flat flight: the ends are at the same height'
  );
  setTimeout(() => say(''), 3500);
}
function flightGhost(c) {
  const P = FLP,
    z = view.z;
  if (!P || !P.length) return;
  const o = flightOpts(P),
    plan = stPlan(P, o),
    sp = PR,
    ss = ST;
  c.save();
  c.globalAlpha = 0.72;
  PR = [];
  ST = plan.map(q => q.s);
  try {
    drawProps(c, z, view.x, view.y, 0, 0, W, H, 'notrees');
  } finally {
    PR = sp;
    ST = ss;
    c.restore();
  }
  const R = o.e1 - o.e0,
    [fx, fy] = P[P.length - 1],
    tx = (R ? (R > 0 ? '↑ ' : '↓ ') + Math.abs(R) * 2.5 + ' ft' : 'level') + ' · ' + P.length + ' sq',
    py = view.y + fy * z;
  c.save();
  c.font = 'bold 13px system-ui,sans-serif';
  const w = c.measureText(tx).width + 12,
    cw = cv.clientWidth;
  let px = view.x + (fx + 1) * z + 6;
  if (px + w > cw - 8) px = view.x + fx * z - 6 - w;
  c.fillStyle = 'rgba(0,0,0,.7)';
  c.fillRect(px, py, w, 22);
  c.fillStyle = Math.abs(R) / P.length > 4 ? '#ffb35a' : '#fff';
  c.fillText(tx, px + 6, py + 15);
  c.restore();
}
