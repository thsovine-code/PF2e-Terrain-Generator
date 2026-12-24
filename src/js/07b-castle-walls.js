// ===== Castle walls at any angle: a smooth face, parapet and battlements over stepped squares =====
// The rules live on the grid as ever: every square of a castle is wall-walk, tower, ground or passage, and walls lie on
// grid lines (S.hw / S.vw). A slanted or round wall is a staircase of such squares. Drawn as squares it looks like a
// staircase too, so the castle generator also saves the outline each stretch was cut from, and this file draws that:
//   GEN.wo: [{k, P, F, c, ed, o}, ...], one piece per stretch of curtain, tower or round room.
//     k   'w' a stretch of wall-walk, 't' a tower top, 'r' a round room (walls round a floor), 'p' a postern passage
//     P   its outline, points in squares, clockwise on screen
//     F   what each side of the outline is (P[i] to P[i+1]): 0 joined to the next piece, 1 parapet with battlements,
//         2 the plain inner edge of a walk, 3 broken off (a breach), 4 the wall of a room
//     c   the squares it stands for; ed the wall edges round them, as [0 hw | 1 vw, index, value, ...]
//     o   a square of the ground below it
// Rules for outlines (so the art never lies about a square; tests/tactics.mjs measures it): a square is wall when its
// centre is inside; straight walls lie on grid lines or at 45 degrees half a square off the grid's corners; a wall is
// |cos|+|sin| squares thick (1 straight, 1.41 slanted), which keeps the walk joined side to side; round towers use the
// radii in TWR. Then no square is drawn more than a quarter wrong.
// A piece is only drawn smooth while the map still agrees with it: change the height, floor or walls of any of its
// squares by hand and that piece goes back to being drawn as squares.
// While the map is drawn, S is swapped for a copy in which the squares of the smooth pieces are plain ground (woSwap),
// so ground, cliffs, floors, shadows and walls need not know about them; the pieces are painted on top.
const TWR = {9: [0.5, 1.7], 12: [0, 1.9], 21: [0.5, 2.55], 32: [0, 3.2], 37: [0.5, 3.42], 52: [0, 4.12]}; // round tower, squares inside: [where its centre lies on the grid, radius]
const inPg = (P, x, y) => {
  let r = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      b = P[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
};
function woAdd(k, P, F, c, o) {
  if (!c.length) return null;
  let A = 0;
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n];
    A += a[0] * b[1] - b[0] * a[1];
  }
  if (A < 0) {
    P = P.slice().reverse();
    F = P.map((_, i) => F[(2 * n - 2 - i) % n]);
  }
  const p = {k, P: P.map(q => [+q[0].toFixed(3), +q[1].toFixed(3)]), F, c, ed: [], o};
  GEN.wo = (GEN.wo || []).concat([p]);
  return p;
}
// the walls round each new piece, as they stand now. set: the edges the castle laid ('h'+index, 'v'+index -> value); an
// edge since taken over by something else (a hall built against the wall) stays out, and is drawn as usual
function woSeal(set) {
  for (const p of GEN.wo || []) {
    if (p.ed.length) continue;
    const C = new Set(p.c);
    for (const i of p.c) {
      const x = i % W,
        y = (i / W) | 0;
      for (const [v, q, X, Y] of [
        [0, y * W + x, x, y - 1],
        [0, (y + 1) * W + x, x, y + 1],
        [1, y * (W + 1) + x, x - 1, y],
        [1, y * (W + 1) + x + 1, x + 1, y]
      ]) {
        if (X >= 0 && Y >= 0 && X < W && Y < H && C.has(Y * W + X)) continue;
        const w = set.get((v ? 'v' : 'h') + q);
        if (w && (v ? S.vw : S.hw)[q] === w) p.ed.push(v, q, w);
      }
    }
  }
}
// The pieces that still agree with the map, with everything needed to draw them; null when there are none. z: drawing
// order, the lowest first, but a round room (its floor low, its walls standing higher than any walk) after everything.
function woLive() {
  const L = GEN.wo,
    F = woLive;
  if (!L || !L.length) return null;
  const hs = L.map(p => {
      const h = S.e[p.c[0]];
      if (p.c[p.c.length - 1] >= W * H || (p.k !== 'r' && p.k !== 'p' && h - S.e[p.o] < CLF)) return null;
      for (const i of p.c) if (S.f[i] !== F_STONE || S.e[i] !== h) return null;
      for (let k = 0; k < p.ed.length; k += 3) if ((p.ed[k] ? S.vw : S.hw)[p.ed[k + 1]] !== p.ed[k + 2]) return null;
      return h;
    }),
    key = W + 'x' + H + ':' + hs.map((h, k) => (h === null ? '-' : h + '/' + S.e[L[k].o])).join();
  if (F.L === L && F.key === key) return F.G;
  F.L = L;
  F.key = key;
  const Q = L.map((p, k) => ({p, h: hs[k], n: k, z: hs[k] + (p.k === 'r' ? 9 : 0)}))
    .filter(q => q.h !== null)
    .sort((a, b) => a.z - b.z || a.n - b.n);
  return (F.G = Q.length ? woGeo(Q, key) : null);
}
function woGeo(Q, key) {
  const own = new Int16Array(W * H).fill(-1);
  Q.forEach((q, k) => {
    q.bb = q.p.P.reduce(
      (b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)],
      [1e9, 1e9, -1e9, -1e9]
    );
    for (const i of q.p.c) own[i] = k;
  });
  const hid = (q, x, y) => {
      for (const o of Q)
        if (
          o !== q &&
          o.z >= q.z &&
          o.p.k !== 'p' &&
          x > o.bb[0] &&
          x < o.bb[2] &&
          y > o.bb[1] &&
          y < o.bb[3] &&
          inPg(o.p.P, x, y)
        )
          return true;
      return false;
    },
    low = (q, x, y) => {
      let b = null;
      for (const o of Q)
        if (
          o !== q &&
          o.z < q.z &&
          o.h < q.h &&
          x > o.bb[0] &&
          x < o.bb[2] &&
          y > o.bb[1] &&
          y < o.bb[3] &&
          inPg(o.p.P, x, y)
        )
          b = o;
      return b;
    };
  const G = {
    Q,
    own,
    key,
    hs: [...new Set(Q.map(q => q.z))],
    top: new Map(),
    face: new Map(),
    seam: new Path2D(),
    ao: new Path2D(),
    half: new Path2D(),
    foot: new Path2D(),
    lip: new Path2D(),
    par: new Path2D(),
    room: new Path2D(),
    mer: new Path2D(),
    mhi: new Path2D(),
    slit: new Path2D(),
    rub: new Path2D(),
    rubH: new Path2D(),
    doors: [],
    occ: []
  };
  for (const h of G.hs) {
    G.top.set(h, new Path2D());
    G.face.set(h, []);
  }
  const poly = (T, ...A) => {
    A.forEach((a, k) => (k ? T.lineTo(a[0], a[1]) : T.moveTo(a[0], a[1])));
    T.closePath();
  };
  for (const q of Q) {
    const {P, F} = q.p,
      n = P.length,
      T = G.top.get(q.z),
      drop = q.h - S.e[q.p.o];
    poly(T, ...P);
    if (q.p.k === 'p') {
      const a = P[F.indexOf(1)],
        b = P[(F.indexOf(1) + 1) % n];
      for (let k = 0; k < q.p.ed.length; k += 3)
        if (q.p.ed[k + 2] & 4) {
          G.doors.push({
            x: (a[0] + b[0]) / 2,
            y: (a[1] + b[1]) / 2,
            a: Math.atan2(b[1] - a[1], b[0] - a[0]),
            w: Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.9,
            v: q.p.ed[k + 2]
          });
          break;
        }
      continue;
    }
    // sides of the outline as unit steps; the outward side is (uy,-ux)
    const E = P.map((a, i) => {
      const b = P[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
      return {a, b, l, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l};
    });
    // the face spilling into the ground below, cut where a piece as high or higher stands in front of it; over a lower
    // walk (a tower's foot on the wall-walk) it is only a narrow step
    const fwOf = (x, y, ux, uy) => {
      const b = low(q, x + uy * 0.2, y - ux * 0.2);
      return b ? 0.03 + 0.03 * (q.h - b.h) : Math.min(0.34, 0.1 + 0.03 * drop);
    };
    for (let i = 0; i < n; i++) {
      if (!F[i]) continue;
      const g = E[i],
        nx = g.uy,
        ny = -g.ux,
        m = Math.max(1, Math.round(g.l / 0.25)),
        runs = [];
      for (let k = 0; k < m; k++) {
        const u = ((k + 0.5) / m) * g.l,
          x = g.a[0] + g.ux * u,
          y = g.a[1] + g.uy * u;
        if (hid(q, x + nx * 0.06, y + ny * 0.06)) continue;
        const fw = fwOf(x, y, g.ux, g.uy),
          R = runs[runs.length - 1];
        if (R && R[1] === k && R[2] === fw) R[1] = k + 1;
        else runs.push([k, k + 1, fw]);
      }
      const bin = Math.round((Math.atan2(ny, nx) / Math.PI) * 16),
        FL = G.face.get(q.z);
      for (const [k0, k1, fw] of runs) {
        const u0 = (k0 / m) * g.l,
          u1 = (k1 / m) * g.l,
          a = [g.a[0] + g.ux * u0, g.a[1] + g.uy * u0],
          b = [g.a[0] + g.ux * u1, g.a[1] + g.uy * u1],
          O = (p, d) => [p[0] + nx * d, p[1] + ny * d];
        let B = FL.find(f => f.bin === bin);
        if (!B) FL.push((B = {bin, nx, ny, P: new Path2D()}));
        poly(B.P, a, b, O(b, fw), O(a, fw));
        poly(G.half, O(a, fw * 0.45), O(b, fw * 0.45), O(b, fw), O(a, fw));
        poly(G.foot, O(a, fw * 0.78), O(b, fw * 0.78), O(b, fw), O(a, fw));
        poly(G.ao, O(a, fw), O(b, fw), O(b, fw + 0.13), O(a, fw + 0.13));
        if (fw > 0.2)
          for (let r = 1; r < 3; r++) {
            const p = O(a, (fw * r) / 3),
              s = O(b, (fw * r) / 3);
            G.seam.moveTo(p[0], p[1]);
            G.seam.lineTo(s[0], s[1]);
          }
        if (fw > 0.2)
          for (let r = 0; r < 3; r++)
            for (let u = (r % 2 ? 0.17 : 0.02) + Math.ceil(u0 * 3) / 3; u < u1; u += 1 / 3) {
              const p = [g.a[0] + g.ux * u, g.a[1] + g.uy * u],
                s = O(p, (fw * r) / 3),
                w = O(p, (fw * (r + 1)) / 3);
              G.seam.moveTo(s[0], s[1]);
              G.seam.lineTo(w[0], w[1]);
            }
        // the outside corner to the next side of the outline
        const nxt = E[(i + 1) % n];
        if (k1 === m && F[(i + 1) % n] && fw > 0) {
          const n2x = nxt.uy,
            n2y = -nxt.ux,
            cr = g.ux * nxt.uy - g.uy * nxt.ux,
            dt = 1 + nx * n2x + ny * n2y;
          if (cr > 0.01 && dt > 0.2) {
            const mx = ((nx + n2x) / dt) * fw,
              my = ((ny + n2y) / dt) * fw;
            poly(B.P, b, O(b, fw), [b[0] + mx, b[1] + my], [b[0] + n2x * fw, b[1] + n2y * fw]);
            poly(
              G.half,
              O(b, fw * 0.45),
              O(b, fw),
              [b[0] + mx, b[1] + my],
              [b[0] + n2x * fw, b[1] + n2y * fw],
              [b[0] + n2x * fw * 0.45, b[1] + n2y * fw * 0.45]
            );
          }
        }
      }
    }
    // chains of sides of one kind, walked at a fine step: where they show, where a door or an arrow slit breaks them
    const vis = F.map(f => f),
      ch = [];
    {
      let s0 = 0;
      while (s0 < n && vis[(s0 + n - 1) % n] === vis[s0]) s0++;
      if (s0 >= n) ch.push({f: vis[0], E, loop: 1});
      else
        for (let i = 0; i < n;) {
          const k = (s0 + i) % n;
          let j = 1;
          while (j < n - i && vis[(k + j) % n] === vis[k]) j++;
          ch.push({f: vis[k], E: Array.from({length: j}, (_, a) => E[(k + a) % n])});
          i += j;
        }
    }
    const holes = [];
    for (let k = 0; k < q.p.ed.length; k += 3) {
      const v = q.p.ed[k + 2],
        w = q.p.ed[k] ? W + 1 : W,
        x = q.p.ed[k + 1] % w,
        y = (q.p.ed[k + 1] / w) | 0;
      if (!(v & 36)) continue;
      const X = q.p.ed[k] ? x : x + 0.5,
        Y = q.p.ed[k] ? y + 0.5 : y;
      // a door between two pieces is drawn on the higher one
      if (v & 4) {
        const A = q.p.ed[k] ? y * W + x - 1 : (y - 1) * W + x,
          B = y * W + x,
          o = own[A] === Q.indexOf(q) ? own[B] : own[A];
        if (o >= 0 && Q[o] && Q[o].z > q.z) continue;
      }
      holes.push([X, Y, v]);
    }
    for (const C of ch) {
      if (!C.f) continue;
      let L = 0;
      for (const g of C.E) {
        g.s = L;
        L += g.l;
      }
      const at = s => {
          let g = C.E[0];
          for (const h of C.E) if (h.s <= s + 1e-9) g = h;
          const u = s - g.s;
          return [g.a[0] + g.ux * u, g.a[1] + g.uy * u, g.ux, g.uy];
        },
        cut = [];
      if (C.f === 1 || C.f === 4)
        for (const h of holes) {
          let b = null;
          for (const g of C.E) {
            const u = cl((h[0] - g.a[0]) * g.ux + (h[1] - g.a[1]) * g.uy, 0, g.l),
              d = Math.hypot(g.a[0] + g.ux * u - h[0], g.a[1] + g.uy * u - h[1]);
            if (!b || d < b[0]) b = [d, g.s + u];
          }
          if (!b || b[0] > 0.6 || h[3]) continue;
          h[3] = 1;
          const [x, y, ux, uy] = at(b[1]);
          if (h[2] & 4) {
            cut.push([b[1] - 0.43, b[1] + 0.43]);
            G.doors.push({x, y, a: Math.atan2(uy, ux), w: 0.86, v: h[2]});
          } else {
            const W2 = 0.17,
              nx = uy,
              ny = -ux;
            poly(
              G.slit,
              [x - ux * W2 + nx * 0.13, y - uy * W2 + ny * 0.13],
              [x + ux * W2 + nx * 0.13, y + uy * W2 + ny * 0.13],
              [x + ux * 0.05 - nx * 0.13, y + uy * 0.05 - ny * 0.13],
              [x - ux * 0.05 - nx * 0.13, y - uy * 0.05 - ny * 0.13]
            );
            cut.push([b[1] - 0.2, b[1] + 0.2, 1]);
          }
        }
      const open_ = (s, slit) =>
          cut.some(
            c => (slit || !c[2]) && [0, L, -L].some(o => s + (C.loop ? o : 0) > c[0] && s + (C.loop ? o : 0) < c[1])
          ),
        T = C.f === 2 || C.f === 3 ? G.lip : C.f === 4 ? G.room : G.par,
        N = Math.max(2, Math.ceil(L / 0.06));
      let on = false;
      for (let k = 0; k <= N; k++) {
        const s = (k / N) * L,
          [x, y, ux, uy] = at(Math.min(s, L - 1e-6)),
          ok = !open_(s) && !hid(q, x + uy * 0.05, y - ux * 0.05);
        if (ok) {
          if (on) T.lineTo(x, y);
          else T.moveTo(x, y);
          if (C.f === 1 || C.f === 4) G.occ.push([x, y, q.h + (C.f === 4 ? 4 : 2.5)]);
        }
        on = ok;
      }
      if (C.f === 1) {
        const m = Math.max(1, Math.round(L * 2.9)),
          st = L / m;
        for (let k = 0; k < m; k++) {
          const s = (k + 0.5) * st,
            [x, y, ux, uy] = at(s),
            nx = uy,
            ny = -ux;
          if (
            open_(s - 0.1, 1) ||
            open_(s + 0.1, 1) ||
            hid(q, x + nx * 0.1, y + ny * 0.1) ||
            hid(q, x + ux * 0.1, y + uy * 0.1) ||
            hid(q, x - ux * 0.1, y - uy * 0.1)
          )
            continue;
          const R = (T2, a, b, o) =>
            poly(
              T2,
              [x - ux * a + nx * (o - b), y - uy * a + ny * (o - b)],
              [x + ux * a + nx * (o - b), y + uy * a + ny * (o - b)],
              [x + ux * a + nx * (o + b), y + uy * a + ny * (o + b)],
              [x - ux * a + nx * (o + b), y - uy * a + ny * (o + b)]
            );
          R(G.mer, 0.1, 0.13, 0.028);
          R(G.mhi, 0.07, 0.09, 0.028);
        }
      }
      // where a wall has fallen: blocks lying about the broken end, thickest at the break
      if (C.f === 3)
        for (let k = 0; k < Math.round(L * 11); k++) {
          const h = j => hash(Math.round(C.E[0].a[0] * 8) + k, Math.round(C.E[0].a[1] * 8), 2460 + j),
            s = h(0) * L,
            [x, y, ux, uy] = at(Math.min(s, L - 1e-6)),
            d = 0.75 * h(1) * h(1) * 1.4 - 0.18,
            X = x + uy * d,
            Y = y - ux * d,
            R = 0.07 + 0.1 * h(2),
            pt = [];
          for (let j = 0; j < 5; j++) {
            const a = ((j + h(3 + j) * 0.5) / 5) * 6.283,
              r = R * (0.7 + 0.5 * h(9 + j));
            pt.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]);
          }
          poly(G.rub, ...pt);
          G.rubH.moveTo(X + R * 0.3, Y);
          G.rubH.arc(X, Y, R * 0.3, 0, 7);
        }
    }
  }
  return G;
}
// S with the smooth pieces' squares turned to the ground they stand on: each takes the height and ground of the nearest
// square that is not wall. Returns what to put back, or null when nothing is smooth.
let WOG = null;
function woSwap() {
  const G = woLive();
  if (!G) return null;
  const {own} = G,
    old = {},
    keys = ['e', 't', 'r', 'b', 'f', 'c', 'hw', 'vw'],
    N = W * H,
    near = new Int32Array(N).fill(-1),
    q = [];
  for (const k of keys) {
    old[k] = S[k];
    S[k] = S[k].slice();
  }
  for (let i = 0; i < N; i++) {
    if (own[i] >= 0) continue;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X >= 0 && Y >= 0 && X < W && Y < H && own[Y * W + X] >= 0) {
        near[i] = i;
        q.push(i);
        break;
      }
    }
  }
  for (let k = 0; k < q.length; k++) {
    const i = q[k],
      x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (own[j] < 0 || near[j] >= 0) continue;
      near[j] = near[i];
      q.push(j);
    }
  }
  for (let i = 0; i < N; i++) {
    if (own[i] < 0 || near[i] < 0) continue;
    const j = near[i];
    S.e[i] = old.e[j];
    S.t[i] = old.t[j];
    S.b[i] = old.b[j];
    S.f[i] = old.f[j] === 2 ? F_STONE : 0;
    S.r[i] = old.r[j] === 8 ? R_RUBBLE : 0;
    S.c[i] = 0;
  }
  for (const {p} of G.Q) for (let k = 0; k < p.ed.length; k += 3) (p.ed[k] ? S.vw : S.hw)[p.ed[k + 1]] = 0;
  WOG = G;
  return old;
}
const woBack = old => {
  for (const k in old) S[k] = old[k];
  WOG = null;
};
// raise the pieces on the shadow grid (G samples a square)
function woOcc(G, GW, GH, hs, hsT) {
  if (!WOG) return;
  for (const q of WOG.Q) {
    if (q.p.k === 'p') continue;
    const {P} = q.p,
      [x0, y0, x1, y1] = q.bb;
    for (let gy = Math.max(0, Math.floor(y0 * G)); gy <= Math.min(GH - 1, Math.ceil(y1 * G)); gy++)
      for (let gx = Math.max(0, Math.floor(x0 * G)); gx <= Math.min(GW - 1, Math.ceil(x1 * G)); gx++)
        if (inPg(P, (gx + 0.5) / G, (gy + 0.5) / G)) {
          const k = gy * GW + gx;
          hs[k] = hsT[k] = q.h;
        }
  }
  for (const [x, y, h] of WOG.occ) {
    const gx = (x * G) | 0,
      gy = (y * G) | 0;
    if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) hs[gy * GW + gx] = Math.max(hs[gy * GW + gx], h);
  }
}
const WOST = () => mixX(th.t[2], '#77736c', 0.45);
// the standing faces and the floors on top, lowest pieces first (before the shadows)
function woBase(c, z, ox, oy, x0, y0, x1, y1) {
  const G = WOG;
  if (!G) return;
  const iz = 1 / z,
    ink = th.ink,
    st = mixX(WOST(), '#000000', 0.16),
    inn = f => {
      c.save();
      c.translate(ox, oy);
      c.scale(z, z);
      f();
      c.restore();
    };
  inn(() => {
    if (z >= 8) c.filter = `blur(${Math.max(0.8, z * 0.06)}px)`;
    c.fillStyle = `rgba(${th.sh},.42)`;
    c.fill(G.ao);
    c.filter = 'none';
  });
  for (const h of G.hs) {
    inn(() => {
      for (const f of G.face.get(h)) {
        c.fillStyle = mixH(st, '#000000', cl(-faceLight(f.nx, f.ny), 0.04, 0.6));
        c.fill(f.P);
        c.strokeStyle = c.fillStyle;
        c.lineWidth = 0.02;
        c.stroke(f.P);
      }
    });
    // the floor on top is the ordinary flagstone floor, cut to the outline
    const mask = new Uint8Array(W * H),
      f0 = S.f;
    for (const q of G.Q)
      if (q.z === h)
        for (const i of q.p.c) {
          const x = i % W,
            y = (i / W) | 0;
          for (let dy = -2; dy <= 2; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const X = x + dx,
                Y = y + dy;
              if (X >= 0 && Y >= 0 && X < W && Y < H) mask[Y * W + X] = 2;
            }
        }
    c.save();
    c.translate(ox, oy);
    c.scale(z, z);
    c.clip(G.top.get(h));
    c.scale(iz, iz);
    c.translate(-ox, -oy);
    S.f = mask;
    try {
      drawFloors(c, z, ox, oy, x0, y0, x1, y1);
    } finally {
      S.f = f0;
    }
    c.restore();
    inn(() => {
      c.fillStyle = 'rgba(255,250,235,.09)';
      c.fill(G.top.get(h));
    });
  }
  inn(() => {
    c.fillStyle = 'rgba(28,20,14,.16)';
    c.fill(G.half);
    c.fill(G.foot);
    c.strokeStyle = ink;
    c.globalAlpha = 0.4;
    c.lineWidth = LWn(z) * 0.7 * iz;
    c.stroke(G.seam);
    c.globalAlpha = 1;
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = LWm(z) * iz;
    c.stroke(G.lip);
  });
}
// parapets, battlements, arrow slits, room walls, doors and fallen blocks (with the other walls, after the props)
function woTop(c, z, ox, oy) {
  const G = WOG;
  if (!G) return;
  const iz = 1 / z,
    ink = th.ink,
    O = LWm(z) * 0.85 * iz,
    LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    st = WOST();
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = ink;
  c.lineWidth = 0.2 + 2 * O;
  c.stroke(G.par);
  c.lineWidth = 0.3 + 2 * O;
  c.stroke(G.room);
  c.strokeStyle = st;
  c.lineWidth = 0.2;
  c.stroke(G.par);
  c.lineWidth = 0.3;
  c.stroke(G.room);
  c.lineCap = 'butt';
  // joints between the blocks, and a light edge toward the sun
  c.save();
  c.setLineDash([0.03, 0.27]);
  c.strokeStyle = ink;
  c.globalAlpha = 0.4;
  c.lineWidth = 0.17;
  c.stroke(G.par);
  c.lineWidth = 0.28;
  c.stroke(G.room);
  c.restore();
  c.save();
  c.translate(lx * 0.05, ly * 0.05);
  c.strokeStyle = 'rgba(255,252,240,.3)';
  c.lineWidth = 0.045;
  c.stroke(G.par);
  c.translate(lx * 0.03, ly * 0.03);
  c.stroke(G.room);
  c.restore();
  if ($('#cwl').value !== '0') {
    c.save();
    c.translate(-lx * 0.07, -ly * 0.07);
    c.fillStyle = `rgba(${th.sh},.4)`;
    c.fill(G.mer);
    c.restore();
    c.fillStyle = mixH(st, '#000000', 0.08);
    c.fill(G.mer);
    c.save();
    c.translate(lx * 0.012, ly * 0.012);
    c.fillStyle = 'rgba(255,250,235,.22)';
    c.fill(G.mhi);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 1.1 * iz;
    c.stroke(G.mer);
  }
  c.fillStyle = 'rgba(24,24,28,.8)';
  c.fill(G.slit);
  c.strokeStyle = ink;
  c.lineWidth = LWn(z) * 0.7 * iz;
  c.stroke(G.slit);
  c.save();
  c.translate(-lx * 0.05, -ly * 0.05);
  c.fillStyle = `rgba(${th.sh},.4)`;
  c.fill(G.rub);
  c.restore();
  c.fillStyle = st;
  c.fill(G.rub);
  c.strokeStyle = ink;
  c.lineWidth = LWn(z) * 1.2 * iz;
  c.stroke(G.rub);
  c.save();
  c.translate(lx * 0.03, ly * 0.03);
  c.fillStyle = 'rgba(255,250,235,.35)';
  c.fill(G.rubH);
  c.restore();
  for (const d of G.doors) {
    c.save();
    c.translate(d.x, d.y);
    c.rotate(d.a);
    const w = d.w / 2,
      hs = d.v & 8 ? 1 : -1,
      Lf = Math.min(0.86, d.w);
    // the leaf stands open into the tower or the passage (toward +y, the inside of the outline)
    c.globalAlpha = 0.35;
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 0.8 * iz;
    c.setLineDash([0.07, 0.06]);
    c.beginPath();
    if (hs > 0) c.arc(w, 0, Lf, Math.PI / 2, Math.PI);
    else c.arc(-w, 0, Lf, 0, Math.PI / 2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
    c.fillStyle = '#8a6a48';
    c.strokeStyle = ink;
    c.lineWidth = LWm(z) * 0.7 * iz;
    c.beginPath();
    c.rect(hs * w - 0.043, 0, 0.086, Lf);
    c.fill();
    c.stroke();
    for (const s of [-1, 1]) {
      c.fillStyle = ink;
      c.fillRect(s * w - 0.115 - O, -0.115 - O, 0.23 + 2 * O, 0.23 + 2 * O);
      c.fillStyle = st;
      c.fillRect(s * w - 0.115, -0.115, 0.23, 0.23);
    }
    c.restore();
  }
  c.restore();
}
