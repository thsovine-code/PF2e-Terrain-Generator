// ===== Natural cliffs: geometry for the whole map, built once per change in map units and bucketed into 16x16 tiles.
// Drawing only scales the cached paths, so zooming and panning never recompute cliffs, and redrawn strips always match.
function cliffGeo(J, nit, LX, LY, LK, RDn) {
  const F = cliffGeo,
    {e, t} = S;
  let h = 0;
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] * 3 + (t[i] === 3 ? 1 : 0) + 9) | 0;
  let hb = 0;
  for (let i = 0; i < e.length; i++) hb = (hb * 31 + t[i] * 3 + S.b[i] + S.f[i] * 7 + (S.c[i] & 64) + 1) | 0;
  for (const q of ST) hb = (hb * 31 + q.y * W + q.x) | 0;
  const key = [h, hb, th.k, W, H, J, nit, LX.toFixed(3), LY.toFixed(3), LK, RDn].join();
  if (F.k === key) return F.v;
  if (paced(F, 300)) return F.v;
  let mxE = 6;
  for (let i = 0; i < e.length; i++) if (e[i] > mxE) mxE = e[i];
  const NB = 4,
    ns = [],
    STC = new Set(ST.map(q => q.y * W + q.x));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx,
          d = e[j] - e[i];
        if (d > -CLF || (S.f[i] && S.f[i] < 3)) continue;
        const MW = S.c[i] & 64 ? 1 : 0;
        if (MW && STC.has(j)) continue; // raised floors get a straight face (drawBuilt); retaining walls are chained and smoothed like cliffs but faced in stone; stairs carry their own edge
        if ((t[i] === 3 && e[i] > 0) || (t[j] === 3 && e[j] < 0)) continue;
        const T = d <= -6 ? 2 : d <= -4 ? 1 : 0,
          BN = cl(Math.floor((e[i] / mxE) * NB), 0, NB - 1);
        ns.push(
          dx
            ? [x + (dx > 0), y, x + (dx > 0), y + 1, dx, 0, T, 0, 1, BN, -d, MW]
            : [x, y + (dy > 0), x + 1, y + (dy > 0), 0, dy, T, 0, 1, BN, -d, MW]
        );
      }
    }
  const adj = {},
    used = new Uint8Array(ns.length),
    chains = [];
  ns.forEach((q, i) => {
    for (const k of [q[0] + ',' + q[1], q[2] + ',' + q[3]]) (adj[k] = adj[k] || []).push(i);
  });
  const cha = (p, closed) => {
    const o = [],
      n = p.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i],
        b = p[(i + 1) % n];
      if (!closed && i === 0) o.push(a);
      o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      o.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
      if (!closed && i === n - 2) o.push(b);
    }
    return o;
  };
  for (let i0 = 0; i0 < ns.length; i0++) {
    if (used[i0]) continue;
    const s0 = ns[i0];
    used[i0] = 1;
    let pts = [
        [s0[0], s0[1]],
        [s0[2], s0[3]]
      ],
      segF = i0,
      segB = i0;
    // At corners where three or four cliff edges meet, carry on along an edge with the high ground on the same side: straight on if possible,
    // otherwise turning around the high ground. Leftover edges become ordinary tapered ends instead of square overlaps.
    const ext = front => {
      for (;;) {
        const p = front ? pts[0] : pts[pts.length - 1],
          q0 = front ? pts[1] : pts[pts.length - 2],
          l = adj[p[0] + ',' + p[1]],
          cand = l.filter(q => !used[q] && ns[q][11] === s0[11]);
        if (!cand.length) return;
        let j;
        if (l.length === 2) j = cand[0];
        else {
          const cs = ns[front ? segF : segB],
            wx = p[0] - q0[0],
            wy = p[1] - q0[1],
            c0 = Math.sign(wx * cs[5] - wy * cs[4]);
          let best = -1e9;
          for (const q of cand) {
            const sq = ns[q],
              o2 = sq[0] === p[0] && sq[1] === p[1] ? [sq[2], sq[3]] : [sq[0], sq[1]],
              vx = o2[0] - p[0],
              vy = o2[1] - p[1];
            if (Math.sign(vx * sq[5] - vy * sq[4]) !== c0) continue;
            const sc = (vx * wx + vy * wy) * 2 - (vx * cs[4] + vy * cs[5]);
            if (sc > best) {
              best = sc;
              j = q;
            }
          }
          if (j === undefined) return;
        }
        const sj = ns[j];
        used[j] = 1;
        pts[front ? 'unshift' : 'push'](sj[0] === p[0] && sj[1] === p[1] ? [sj[2], sj[3]] : [sj[0], sj[1]]);
        if (front) segF = j;
        else segB = j;
      }
    };
    ext(false);
    ext(true);
    const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
    if (closed) pts.pop();
    const fe = q => !closed && q[0] > 0 && q[1] > 0 && q[0] < W && q[1] < H,
      t0 = fe(pts[0]),
      t1 = fe(pts[pts.length - 1]),
      JS = cliffJoints().set,
      j0 = t0 && JS.has(pts[0][0] + ',' + pts[0][1]),
      j1 = t1 && JS.has(pts[pts.length - 1][0] + ',' + pts[pts.length - 1][1]);
    if (pts.length > 2) {
      const n_ = pts.length,
        md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      pts = closed
        ? pts.map((a, i) => md(a, pts[(i + 1) % n_]))
        : [pts[0], ...pts.slice(0, -1).map((a, i) => md(a, pts[i + 1])), pts[n_ - 1]];
    }
    // a retaining wall is built, not worn: the stair-steps of the square edges are straightened (small notches and uneven
    // steps on a slant go, real corners stay) before the corners are rounded
    // points within a square of a stair stay where they are, so the face never swings across a stairway's cut
    if (s0[11] && pts.length > 3) {
      const tol = 0.62,
        nearSt = q => {
          const X = Math.round(q[0]),
            Y = Math.round(q[1]);
          for (let yy = Y - 2; yy <= Y + 1; yy++)
            for (let xx = X - 2; xx <= X + 1; xx++)
              if (xx >= 0 && yy >= 0 && xx < W && yy < H && STC.has(yy * W + xx)) return true;
          return false;
        },
        simpW = (P, tl) => {
          const o = [];
          let k0 = 0;
          for (let k = 1; k < P.length; k++)
            if (k === P.length - 1 || nearSt(P[k])) {
              const seg = obSimplify(P.slice(k0, k + 1), tl);
              o.push(...(o.length ? seg.slice(1) : seg));
              k0 = k;
            }
          return o;
        };
      if (!closed) pts = simpW(pts, tol);
      else {
        // split the loop at the two points farthest apart (corners of it, so no notch is kept just for being an end)
        const fx = o => {
            let f = o,
              fd = -1;
            for (let k = 0; k < pts.length; k++) {
              const d = Math.hypot(pts[k][0] - pts[o][0], pts[k][1] - pts[o][1]);
              if (d > fd) {
                fd = d;
                f = k;
              }
            }
            return f;
          },
          f1 = fx(fx(0)),
          f2 = fx(f1),
          a = Math.min(f1, f2),
          b = Math.max(f1, f2);
        const A = simpW(pts.slice(a, b + 1), tol),
          B = simpW([...pts.slice(b), ...pts.slice(0, a + 1)], tol);
        pts = [...A.slice(0, -1), ...B.slice(0, -1)];
      }
    }
    for (let it = 0; it < nit; it++) pts = cha(pts, closed);
    chains.push({
      MW: s0[11],
      T: s0[6],
      B: s0[9],
      D: s0[10],
      t0,
      t1,
      j0,
      j1,
      pts,
      closed,
      sgn: Math.sign((s0[2] - s0[0]) * s0[5] - (s0[3] - s0[1]) * s0[4]) || 1,
      k0: (s0[0] * 131 + s0[1] * 17) | 0
    });
  }
  const TS = 16,
    TW = Math.ceil(W / TS),
    TH_ = Math.ceil(H / TS),
    tiles = new Map(),
    tile = (x, y) => {
      const k = cl(Math.floor(y / TS), 0, TH_ - 1) * TW + cl(Math.floor(x / TS), 0, TW - 1);
      let o = CT.get(k);
      if (!o) {
        o = mkC();
        CT.set(k, o);
      }
      return o;
    },
    mkC = () => ({
      q: new Map(),
      fa: new Path2D(),
      hat: new Path2D(),
      bA: new Path2D(),
      bB: new Path2D(),
      lip: new Map(),
      tuft: new Map(),
      dk: new Path2D(),
      crk: new Path2D(),
      str: new Path2D(),
      rim: new Path2D(),
      bot: new Path2D(),
      out: new Map(),
      mco: new Path2D(),
      mjn: new Path2D(),
      mcp: new Path2D(),
      mcj: new Path2D(),
      rs: new Path2D(),
      rp: new Path2D(),
      rh: new Path2D(),
      ts: new Path2D(),
      tp: new Path2D(),
      th: new Path2D(),
      sl: new Path2D(),
      sd: new Path2D(),
      scr: new Path2D(),
      gv: new Path2D(),
      bw1: new Map(),
      bw2: new Map(),
      bt: new Map(),
      bd: new Map(),
      bsn: new Path2D(),
      sti: new Path2D(),
      stl: new Path2D(),
      std: new Path2D()
    }),
    merge = M => {
      for (const [k, o] of M) {
        let d = tiles.get(k);
        if (!d) {
          d = mkC();
          tiles.set(k, d);
        }
        for (const q in o) {
          const v = o[q];
          if (v instanceof Path2D) d[q].addPath(v);
          else
            for (const [kk, P] of v) {
              let D_ = d[q].get(kk);
              if (!D_) {
                D_ = new Path2D();
                d[q].set(kk, D_);
              }
              D_.addPath(P);
            }
        }
      }
    },
    rock = (X, Y, r, sd2, sh, pp, hi) => {
      const o = tile(X, Y);
      o[sh].moveTo(X - LX * r * 0.6 + r, Y - LY * r * 0.6);
      o[sh].ellipse(X - LX * r * 0.6, Y - LY * r * 0.6, r, r * 0.8, 0, 0, 7);
      for (let j = 0; j < 6; j++) {
        const an = ((j + hash(sd2, j, 1) * 0.6) / 6) * 6.283,
          rj = r * (0.6 + hash(sd2, j, 2) * 0.8),
          qx = X + Math.cos(an) * rj,
          qy = Y + Math.sin(an) * rj;
        j ? o[pp].lineTo(qx, qy) : o[pp].moveTo(qx, qy);
      }
      o[pp].closePath();
      o[hi].moveTo(X + LX * r * 0.25 + r * 0.4, Y + LY * r * 0.25);
      o[hi].arc(X + LX * r * 0.25, Y + LY * r * 0.25, r * 0.4, 0, 7);
    };
  const hx = hc => [1, 3, 5].map(i => parseInt(hc.slice(i, i + 2), 16)),
    mx3 = (A, B, k) => A.map((v, i) => v + (B[i] - v) * k),
    rgbS = A => 'rgb(' + A.map(v => Math.round(cl(v, 0, 255))).join(',') + ')',
    WH3 = [255, 255, 255],
    BK3 = [0, 0, 0],
    ecell = (X, Y) => cl(Math.floor(Y), 0, H - 1) * W + cl(Math.floor(X), 0, W - 1),
    BANDS = [
      [0.2, 0.31],
      [0.43, 0.53],
      [0.64, 0.73],
      [0.83, 0.9]
    ],
    mp = (M, key) => {
      let P = M.get(key);
      if (!P) {
        P = new Path2D();
        M.set(key, P);
      }
      return P;
    };
  // Each chain's geometry is cached against a signature of its points, end flags and the squares around it, so an edit rebuilds only nearby chains.
  const CC = new Map(),
    OC = F.cc && F.cb === [th.k, J, nit, LX.toFixed(3), LY.toFixed(3), LK, RDn, W, H].join() ? F.cc : new Map();
  let CT = null;
  for (const ch of chains) {
    const p = ch.pts,
      nn = p.length;
    if (nn < 2) continue;
    let sig = ch.closed ? 'c' : 'o';
    {
      let hh =
        (ch.MW * 997 +
          ch.T * 7 +
          ch.B * 3 +
          ch.D * 11 +
          (ch.t0 ? 1 : 0) +
          (ch.t1 ? 2 : 0) +
          (ch.j0 ? 4 : 0) +
          (ch.j1 ? 8 : 0) +
          ch.sgn * 16 +
          ch.k0 * 31) |
        0;
      for (const q of p) {
        hh = (Math.imul(hh, 31) + Math.round(q[0] * 64) * 7 + Math.round(q[1] * 64)) | 0;
        for (const [dx, dy] of [
          [-0.7, -0.7],
          [0.7, -0.7],
          [-0.7, 0.7],
          [0.7, 0.7]
        ]) {
          const j = ecell(q[0] + dx, q[1] + dy);
          hh = (Math.imul(hh, 31) + e[j] * 5 + t[j] + S.b[j] * 13) | 0;
        }
      }
      sig += hh + ':' + nn;
    }
    {
      const hit = OC.get(sig);
      if (hit) {
        CC.set(sig, hit);
        merge(hit);
        continue;
      }
    }
    CT = new Map();
    const top = [],
      btm = [],
      dkA = [],
      mt = [],
      mlo = [],
      cum = [0];
    for (let k = 1; k < nn; k++) cum.push(cum[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    const tot = cum[nn - 1],
      Lt = Math.min(0.8, tot * 0.45),
      wA = cum.map(sv =>
        ch.MW
          ? 1
          : (ch.t0 ? (ch.j0 ? 0.45 + 0.55 * sm(0, Lt * 1.6, sv) : sm(0, Lt, sv)) : 1) *
            (ch.t1 ? (ch.j1 ? 0.45 + 0.55 * sm(0, Lt * 1.6, tot - sv) : sm(0, Lt, tot - sv)) : 1)
      );
    for (let k = 0; k < nn; k++) {
      const a = p[ch.closed ? (k + nn - 1) % nn : Math.max(0, k - 1)],
        b = p[ch.closed ? (k + 1) % nn : Math.min(nn - 1, k + 1)];
      let tx = b[0] - a[0],
        ty = b[1] - a[1];
      const L = Math.hypot(tx, ty) || 1;
      tx /= L;
      ty /= L;
      const nx = -ty * ch.sgn,
        ny = tx * ch.sgn,
        hi = ecell(p[k][0] - nx * 0.35, p[k][1] - ny * 0.35),
        lo = ecell(p[k][0] + nx * 0.65, p[k][1] + ny * 0.65),
        dk = Math.max(3, e[hi] - e[lo]),
        edge = !ch.closed && (k === 0 || k === nn - 1),
        // slow meander so long runs along the grid don't read as ruler-straight: mostly pushed back into the high ground (never exposing the square edge), tapered to nothing at free ends and junctions
        mA =
          0.42 *
          (ch.closed ? Math.min(1, tot / 8) : 1) *
          (ch.t0 ? sm(0, 1.2, cum[k]) : 1) *
          (ch.t1 ? sm(0, 1.2, tot - cum[k]) : 1) *
          wA[k],
        mv = vn(p[k][0] * 0.42, p[k][1] * 0.42, 913) * 0.75 + vn(p[k][0] * 1.25, p[k][1] * 1.25, 917) * 0.25,
        o = ch.MW || edge ? 0 : (chN(ch, p[k], 100) + 0.16) * 0.8 * J - mA * (sm(0.32, 0.72, mv) - 0.12),
        wf = ch.MW
          ? Math.min(0.46, 0.22 + 0.04 * dk)
          : Math.max(cl(dk * 0.16, 0.4, 1.7) * (0.85 + 0.3 * vn(p[k][0] * 1.7, p[k][1] * 1.7, ch.k0 + 51)), 0.14 - o) *
            wA[k],
        X = p[k][0] + nx * o,
        Y = p[k][1] + ny * o,
        tb = S.b[hi];
      top.push([X, Y, nx, ny]);
      btm.push([X + nx * wf, Y + ny * wf]);
      dkA.push(dk);
      mt.push([TB(tb), t[hi]]);
      mlo.push([TB(S.b[lo]), t[lo]]);
    }
    const sgs = ch.closed ? nn : nn - 1,
      PF = (k, f) => [top[k][0] + (btm[k][0] - top[k][0]) * f, top[k][1] + (btm[k][1] - top[k][1]) * f],
      NRm = Math.max(...dkA) >= 6 ? 4 : 3,
      nj = [0, 1, 2, 3].map(r => 0.08 + hash(ch.k0, r, 1800) * 0.3);
    let mAcc = 0,
      ncj = 0.15;
    for (let k = 0; k < sgs; k++) {
      const k2 = (k + 1) % nn,
        A = top[k],
        B_ = top[k2],
        C = btm[k2],
        Dd = btm[k];
      let mx = A[2] + B_[2],
        my = A[3] + B_[3];
      const ml = Math.hypot(mx, my) || 1;
      mx /= ml;
      my /= ml;
      // a retaining wall: a stone face along the smoothed line, shaded by the way it faces, laid in courses with staggered joints, a coping on top
      if (ch.MW) {
        const o = tile(A[0], A[1]),
          rs = mixX(th.t[2], '#9a948a', 0.55),
          col = mixH(rs, '#000000', Math.round(cl(-faceLight(mx, my), 0.04, 0.6) * 12) / 12),
          P_ = mp(o.q, col),
          Q = (P, a, b, c2, d2) => {
            P.moveTo(a[0], a[1]);
            P.lineTo(b[0], b[1]);
            P.lineTo(c2[0], c2[1]);
            P.lineTo(d2[0], d2[1]);
            P.closePath();
          },
          cw = 0.09,
          sl = Math.hypot(B_[0] - A[0], B_[1] - A[1]);
        Q(P_, A, B_, C, Dd);
        Q(o.fa, A, B_, C, Dd);
        {
          const ko = (ch.T * 8 + ch.B) * 8 + 4;
          let Po = o.out.get(ko);
          if (!Po) {
            Po = new Path2D();
            o.out.set(ko, Po);
          }
          Po.moveTo(A[0], A[1]);
          Po.lineTo(B_[0], B_[1]);
        }
        o.bot.moveTo(Dd[0], Dd[1]);
        o.bot.lineTo(C[0], C[1]);
        Q(
          o.dk,
          [A[0] * 0.4 + Dd[0] * 0.6, A[1] * 0.4 + Dd[1] * 0.6],
          [B_[0] * 0.4 + C[0] * 0.6, B_[1] * 0.4 + C[1] * 0.6],
          C,
          Dd
        );
        for (let r = 1; r < NRm; r++) {
          const a = PF(k, r / NRm),
            b = PF(k2, r / NRm);
          o.mco.moveTo(a[0], a[1]);
          o.mco.lineTo(b[0], b[1]);
        }
        if (sl > 0) {
          for (let r = 0; r < NRm; r++) {
            while (nj[r] < mAcc + sl) {
              const u = (nj[r] - mAcc) / sl,
                a0 = PF(k, r / NRm),
                a1 = PF(k2, r / NRm),
                b0 = PF(k, (r + 1) / NRm),
                b1 = PF(k2, (r + 1) / NRm);
              o.mjn.moveTo(a0[0] + (a1[0] - a0[0]) * u, a0[1] + (a1[1] - a0[1]) * u);
              o.mjn.lineTo(b0[0] + (b1[0] - b0[0]) * u, b0[1] + (b1[1] - b0[1]) * u);
              nj[r] += 0.2 + 0.24 * hash(ch.k0, r * 997 + Math.round(nj[r] * 50), 1801);
            }
          }
          Q(o.mcp, A, B_, [B_[0] - B_[2] * cw, B_[1] - B_[3] * cw], [A[0] - A[2] * cw, A[1] - A[3] * cw]);
          while (ncj < mAcc + sl) {
            const u = (ncj - mAcc) / sl,
              x0_ = A[0] + (B_[0] - A[0]) * u,
              y0_ = A[1] + (B_[1] - A[1]) * u,
              nx_ = A[2] + (B_[2] - A[2]) * u,
              ny_ = A[3] + (B_[3] - A[3]) * u;
            o.mcj.moveTo(x0_, y0_);
            o.mcj.lineTo(x0_ - nx_ * cw, y0_ - ny_ * cw);
            ncj += 0.28 + 0.2 * hash(ch.k0, Math.round(ncj * 50), 1802);
          }
        }
        mAcc += sl;
        continue;
      }
      const o = tile(A[0], A[1]),
        [T, tt] = mt[k],
        dk = (dkA[k] + dkA[k2]) / 2,
        sandy = T.kind === 'd' || T.kind === 'b',
        soil = tt <= 1 && !sandy && !T.snow ? Math.round(cl(1 - (dk - 3) / 6, 0, 1) * 3) / 3 : 0,
        base0 = sandy ? mx3(hx(T.t[2]), hx(T.t[1]), 0.45) : mx3(mx3(hx(T.t[2]), hx(T.t[1]), 0.4), hx(T.cl), 0.25),
        base = soil ? mx3(base0, mx3(hx(T.t[1]), BK3, 0.3), soil * 0.75) : base0,
        // rock is paler than built stone, so its face starts lighter before the sun shades it
        sq = Math.round(faceLight(mx, my) * 12) / 12,
        b1 = mx3(base, WH3, 0.22),
        col = rgbS(sq < 0 ? mx3(b1, BK3, Math.min(0.7, -sq * 0.95)) : mx3(b1, WH3, Math.min(0.5, sq * 0.6))),
        P_ = mp(o.q, col);
      P_.moveTo(A[0], A[1]);
      P_.lineTo(B_[0], B_[1]);
      P_.lineTo(C[0], C[1]);
      P_.lineTo(Dd[0], Dd[1]);
      P_.closePath();
      o.fa.moveTo(A[0], A[1]);
      o.fa.lineTo(B_[0], B_[1]);
      o.fa.lineTo(C[0], C[1]);
      o.fa.lineTo(Dd[0], Dd[1]);
      o.fa.closePath();
      {
        const wm = (wA[k] + wA[k2]) / 2,
          lv = Math.min(4, Math.ceil(wm * 4 - 0.001));
        if (lv > 0) {
          const ko = (ch.T * 8 + ch.B) * 8 + lv;
          let Po = o.out.get(ko);
          if (!Po) {
            Po = new Path2D();
            o.out.set(ko, Po);
          }
          Po.moveTo(A[0], A[1]);
          Po.lineTo(B_[0], B_[1]);
        }
        if (wm > 0.35) {
          o.rim.moveTo(A[0] - A[2] * 0.03, A[1] - A[3] * 0.03);
          o.rim.lineTo(B_[0] - B_[2] * 0.03, B_[1] - B_[3] * 0.03);
        }
        if (wm > 0.2) {
          o.bot.moveTo(Dd[0], Dd[1]);
          o.bot.lineTo(C[0], C[1]);
        }
        // scree apron: a band of gravel below the face, wider under taller cliffs
        if (wm > 0.15) {
          const ap = k2 =>
              Math.min(0.55, 0.1 + 0.035 * dk) * wm * (0.6 + 0.8 * vn(btm[k2][0] * 2.1, btm[k2][1] * 2.1, ch.k0 + 77)),
            a1 = ap(k),
            a2 = ap(k2);
          o.scr.moveTo(Dd[0], Dd[1]);
          o.scr.lineTo(C[0], C[1]);
          o.scr.lineTo(C[0] + B_[2] * a2, C[1] + B_[3] * a2);
          o.scr.lineTo(Dd[0] + A[2] * a1, Dd[1] + A[3] * a1);
          o.scr.closePath();
          for (let q = 0; q < 3; q++) {
            const h1 = hash(ch.k0, k * 7 + q, 990),
              u = hash(ch.k0, k * 7 + q, 991),
              of = (a1 + (a2 - a1) * u) * h1 * 0.95,
              X = Dd[0] + (C[0] - Dd[0]) * u + A[2] * of,
              Y = Dd[1] + (C[1] - Dd[1]) * u + A[3] * of,
              R2 = 0.012 + 0.016 * hash(ch.k0, k * 7 + q, 992);
            o.gv.moveTo(X + R2, Y);
            o.gv.arc(X, Y, R2, 0, 7);
          }
        }
        // the ground below creeps onto the foot of the face: a wash of its colour, then grass tufts, soil specks or snow
        if (wm > 0.2) {
          const [TL, tl] = mlo[k];
          if (tl <= 2) {
            const gc = TL.snow && tl < 2 ? '#f2f6fa' : TL.t[tl],
              W1 = mp(o.bw1, gc),
              W2 = mp(o.bw2, gc),
              f1 = PF(k, 0.86),
              f2 = PF(k2, 0.86),
              g1 = PF(k, 0.7),
              g2 = PF(k2, 0.7);
            W1.moveTo(f1[0], f1[1]);
            W1.lineTo(f2[0], f2[1]);
            W1.lineTo(C[0], C[1]);
            W1.lineTo(Dd[0], Dd[1]);
            W1.closePath();
            W2.moveTo(g1[0], g1[1]);
            W2.lineTo(g2[0], g2[1]);
            W2.lineTo(f2[0], f2[1]);
            W2.lineTo(f1[0], f1[1]);
            W2.closePath();
            const sl2 = Math.hypot(C[0] - Dd[0], C[1] - Dd[1]),
              nq = Math.ceil(sl2 / 0.06);
            for (let q = 0; q < nq; q++) {
              const u = (q + hash(ch.k0, k * 13 + q, 993)) / nq,
                X = Dd[0] + (C[0] - Dd[0]) * u,
                Y = Dd[1] + (C[1] - Dd[1]) * u,
                h1 = hash(ch.k0, k * 13 + q, 994),
                h2 = hash(ch.k0, k * 13 + q, 995),
                fh = (btm[k][0] - top[k][0]) * (1 - u) + (btm[k2][0] - top[k2][0]) * u,
                fv = (btm[k][1] - top[k][1]) * (1 - u) + (btm[k2][1] - top[k2][1]) * u,
                fl = Math.hypot(fh, fv) || 1,
                ux = -fh / fl,
                uy = -fv / fl;
              if (TL.snow && tl < 2) {
                if (h1 < 0.3) {
                  const r = 0.025 + 0.04 * h2;
                  o.bsn.moveTo(X + ux * r * 0.1 + r * 1.4, Y + uy * r * 0.1);
                  o.bsn.ellipse(
                    X + ux * r * 0.1,
                    Y + uy * r * 0.1,
                    r * 1.4,
                    r * 0.8,
                    Math.atan2(C[1] - Dd[1], C[0] - Dd[0]),
                    0,
                    7
                  );
                }
              } else if (tl === 0 && !(TL.kind === 'd')) {
                if (h1 < 0.8) {
                  const ln = Math.min(fl * 0.35, 0.05 + 0.09 * h2),
                    jt = (hash(ch.k0, k * 13 + q, 996) - 0.5) * 0.05,
                    Tf = mp(o.bt, mixX(TL.t[0], '#000000', 0.18));
                  Tf.moveTo(X - ux * 0.02, Y - uy * 0.02);
                  Tf.lineTo(X + ux * ln - uy * jt, Y + uy * ln + ux * jt);
                }
              } else if (h1 < 0.5) {
                const r = 0.012 + 0.018 * h2,
                  P2 = mp(o.bd, mixX(TL.t[tl], '#000000', 0.25)),
                  of = h2 * Math.min(0.12, fl * 0.3);
                P2.moveTo(X + ux * of + r, Y + uy * of);
                P2.arc(X + ux * of, Y + uy * of, r, 0, 7);
              }
            }
          }
        }
      }
      o.dk.moveTo(A[0] * 0.4 + Dd[0] * 0.6, A[1] * 0.4 + Dd[1] * 0.6);
      o.dk.lineTo(B_[0] * 0.4 + C[0] * 0.6, B_[1] * 0.4 + C[1] * 0.6);
      o.dk.lineTo(C[0], C[1]);
      o.dk.lineTo(Dd[0], Dd[1]);
      o.dk.closePath();
      // rock bands: more on taller cliffs, extra on sandstone, fewer on earthy faces
      const nb = cl(Math.floor((dk - 3) / 2.5) + (sandy ? 2 : 0) - (soil > 0.5 ? 1 : 0), 0, 4);
      for (let j = 0; j < nb; j++) {
        const w1 = (vn(A[0] * 2.3, A[1] * 2.3, ch.k0 + j * 13) - 0.5) * 0.06,
          w2 = (vn(B_[0] * 2.3, B_[1] * 2.3, ch.k0 + j * 13) - 0.5) * 0.06,
          [f0, f1] = BANDS[j],
          Pb = j % 2 ? o.bB : o.bA,
          a0 = PF(k, f0 + w1),
          a1 = PF(k2, f0 + w2),
          a2 = PF(k2, f1 + w2),
          a3 = PF(k, f1 + w1);
        Pb.moveTo(a0[0], a0[1]);
        Pb.lineTo(a1[0], a1[1]);
        Pb.lineTo(a2[0], a2[1]);
        Pb.lineTo(a3[0], a3[1]);
        Pb.closePath();
      }
      // strata: the face is built of stacked layers, one more for every ~5 ft of drop. Each layer's edge is an inked line that wanders
      // along the face, with a pale ledge on top of it and a dark band in the overhang below; lines break now and then, and fade out at tapered ends
      {
        const wm = (wA[k] + wA[k2]) / 2,
          NL = cl(Math.round(dk / 2.2), 1, 4);
        if (wm > 0.3)
          for (let j = 1; j <= NL; j++) {
            if (hash(ch.k0, k * 5 + j, 1301) < 0.1) continue;
            const fq = q => j / (NL + 1) + ((vn(q[0] * 1.6, q[1] * 1.6, ch.k0 + j * 29) - 0.5) * 0.5) / (NL + 1),
              f1 = fq(p[k]),
              f2 = fq(p[k2]),
              a0 = PF(k, f1),
              a1 = PF(k2, f2),
              u0 = PF(k, f1 - 0.05),
              u1 = PF(k2, f2 - 0.05),
              d0 = PF(k, f1 + 0.09),
              d1 = PF(k2, f2 + 0.09);
            o.sti.moveTo(a0[0], a0[1]);
            o.sti.lineTo(a1[0], a1[1]);
            o.stl.moveTo(u0[0], u0[1]);
            o.stl.lineTo(u1[0], u1[1]);
            o.stl.lineTo(a1[0], a1[1]);
            o.stl.lineTo(a0[0], a0[1]);
            o.stl.closePath();
            o.std.moveTo(a0[0], a0[1]);
            o.std.lineTo(a1[0], a1[1]);
            o.std.lineTo(d1[0], d1[1]);
            o.std.lineTo(d0[0], d0[1]);
            o.std.closePath();
          }
      }
      // what sits on top: a grassy lip with hanging tufts, or a snow rim
      if (tt === 0 && !sandy) {
        const snow = T.snow,
          lc = rgbS(snow ? WH3 : mx3(hx(T.t[0]), BK3, 0.22)),
          Lp = mp(o.lip, lc),
          Tf = mp(o.tuft, lc),
          sl = Math.hypot(B_[0] - A[0], B_[1] - A[1]),
          ux = (B_[0] - A[0]) / (sl || 1),
          uy = (B_[1] - A[1]) / (sl || 1);
        Lp.moveTo(A[0] - A[2] * 0.05, A[1] - A[3] * 0.05);
        Lp.lineTo(B_[0] - B_[2] * 0.05, B_[1] - B_[3] * 0.05);
        for (let q = 0; q < Math.ceil(sl / 0.09); q++) {
          const u = (q + hash(ch.k0, k * 31 + q, 970)) / Math.ceil(sl / 0.09),
            X = A[0] + (B_[0] - A[0]) * u,
            Y = A[1] + (B_[1] - A[1]) * u,
            ln = (snow ? 0.04 : 0.05) + 0.09 * hash(ch.k0, k * 31 + q, 971),
            jt = (hash(ch.k0, k * 31 + q, 972) - 0.5) * 0.05;
          const wq = wA[k] + (wA[k2] - wA[k]) * u;
          if (wq > 0.15) {
            Tf.moveTo(X - mx * 0.05, Y - my * 0.05);
            Tf.lineTo(X + mx * ln * wq + ux * jt, Y + my * ln * wq + uy * jt);
          }
        }
      }
    }
    if (ch.MW) {
      CC.set(sig, CT);
      merge(CT);
      continue;
    }
    let acc = 0,
      nc = 0.08,
      nt = 0.05,
      nh = 0.03,
      pv = null;
    for (let k = 0; k < sgs; k++) {
      const k2 = (k + 1) % nn,
        A = top[k],
        B_ = top[k2],
        sl = Math.hypot(B_[0] - A[0], B_[1] - A[1]);
      if (!sl) continue;
      const ux = (B_[0] - A[0]) / sl,
        uy = (B_[1] - A[1]) / sl,
        dk = (dkA[k] + dkA[k2]) / 2,
        [T, tt] = mt[k],
        soil = tt <= 1 && T.kind !== 'd' && T.kind !== 'b' && !T.snow ? cl(1 - (dk - 3) / 6, 0, 1) : 0,
        pr = Math.min(0.85, 0.18 + dk * 0.055) * (1 - soil * 0.5),
        spread = 0.12 + 0.035 * Math.min(dk, 10);
      while (nc < acc + sl) {
        const u = (nc - acc) / sl,
          id = Math.round(nc * 40),
          h1 = hash(ch.k0, id, 940),
          h2 = hash(ch.k0, id, 941),
          Tx = A[0] + (B_[0] - A[0]) * u,
          Ty = A[1] + (B_[1] - A[1]) * u,
          bx = btm[k][0] + (btm[k2][0] - btm[k][0]) * u,
          by = btm[k][1] + (btm[k2][1] - btm[k][1]) * u,
          f = 0.3 + 0.7 * h1,
          j = (h2 - 0.5) * 0.12;
        {
          const tone = hash(ch.k0, id, 945);
          if (pv && soil < 0.6 && Math.hypot(pv[0] - Tx, pv[1] - Ty) < 0.6) {
            const o = tile(Tx, Ty),
              Pq = tone < 0.36 ? o.sd : tone > 0.68 ? o.sl : null;
            if (Pq) {
              Pq.moveTo(pv[0], pv[1]);
              Pq.lineTo(Tx, Ty);
              Pq.lineTo(bx, by);
              Pq.lineTo(pv[2], pv[3]);
              Pq.closePath();
            }
          }
          pv = [Tx, Ty, bx, by];
        }
        if (h1 > 0.25 + soil * 0.5) {
          const o = tile(Tx, Ty);
          o.crk.moveTo(Tx, Ty);
          o.crk.lineTo(Tx + (bx - Tx) * f * 0.5 + ux * j, Ty + (by - Ty) * f * 0.5 + uy * j);
          o.crk.lineTo(Tx + (bx - Tx) * f + ux * j * 0.4, Ty + (by - Ty) * f + uy * j * 0.4);
        }
        nc += 0.24 * (0.5 + h2);
      }
      while (nh < acc + sl) {
        const u = (nh - acc) / sl,
          id = Math.round(nh * 70),
          h1 = hash(ch.k0, id, 980),
          Tx = A[0] + (B_[0] - A[0]) * u,
          Ty = A[1] + (B_[1] - A[1]) * u,
          bx = btm[k][0] + (btm[k2][0] - btm[k][0]) * u,
          by = btm[k][1] + (btm[k2][1] - btm[k][1]) * u,
          f = 0.55 + 0.45 * h1,
          cu = (hash(ch.k0, id, 981) - 0.5) * 0.05;
        if (Math.hypot(bx - Tx, by - Ty) > 0.06) {
          const o = tile(Tx, Ty);
          o.hat.moveTo(Tx, Ty);
          o.hat.quadraticCurveTo(
            Tx + (bx - Tx) * f * 0.5 + ux * cu,
            Ty + (by - Ty) * f * 0.5 + uy * cu,
            Tx + (bx - Tx) * f,
            Ty + (by - Ty) * f
          );
        }
        nh += 0.06 + 0.04 * h1;
      }
      while (nt < acc + sl) {
        const u = (nt - acc) / sl,
          id = Math.round(nt * 50),
          h1 = hash(ch.k0, id, 950),
          h2 = hash(ch.k0, id, 951),
          h3 = hash(ch.k0, id, 952);
        if (h1 < pr * (wA[k] + (wA[k2] - wA[k]) * u)) {
          const bx = btm[k][0] + (btm[k2][0] - btm[k][0]) * u,
            by = btm[k][1] + (btm[k2][1] - btm[k][1]) * u,
            of = 0.03 + h2 * h2 * spread,
            big = dk >= 8 && h3 > 0.86;
          rock(
            bx + A[2] * (of + (big ? 0.08 : 0)),
            by + A[3] * (of + (big ? 0.08 : 0)),
            big ? 0.1 + 0.08 * h2 : (0.03 + h3 * 0.055) * (1 + Math.min(dk, 12) * 0.03),
            id * 7 + ch.k0,
            'rs',
            'rp',
            'rh'
          );
        }
        nt += 0.11 * (0.5 + h1);
      }
      acc += sl;
    }
    if (RDn > 0) {
      let ac = 0,
        nx_ = 0.06;
      for (let k = 0; k < nn - 1; k++) {
        const a = p[k],
          b = p[k + 1],
          sl = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (!sl) continue;
        const tx = (b[0] - a[0]) / sl,
          ty = (b[1] - a[1]) / sl,
          nx = -ty * ch.sgn,
          ny = tx * ch.sgn;
        while (nx_ < ac + sl) {
          const u = (nx_ - ac) / sl,
            id = Math.round(nx_ * 60) + k * 997,
            h1 = hash(ch.k0, id, 960),
            h2 = hash(ch.k0, id, 961),
            h3 = hash(ch.k0, id, 962);
          if (h1 < RDn * wA[k]) {
            const of = 0.03 + h2 * 0.13;
            rock(
              a[0] + (b[0] - a[0]) * u - nx * of,
              a[1] + (b[1] - a[1]) * u - ny * of,
              (0.05 + h3 * 0.06) * (1 + ch.T * 0.2),
              id * 7 + ch.k0,
              'ts',
              'tp',
              'th'
            );
          }
          nx_ += 0.2 * (0.5 + h1);
        }
        ac += sl;
      }
    }
    CC.set(sig, CT);
    merge(CT);
  }
  F.cc = CC;
  F.cb = [th.k, J, nit, LX.toFixed(3), LY.toFixed(3), LK, RDn, W, H].join();
  F.k = key;
  F.v = {tiles, TW, TS};
  built(F);
  return F.v;
}

// Rock texture for cliff faces, made once from the ground detail tile (mottling, grain, Worley seams) and laid over faces in overlay mode.
function rockPat(hi) {
  const F = rockPat,
    k = hi ? 'h' : 'l';
  if (F[k] !== undefined) return F[k];
  try {
    const DT = detailTile(),
      N = 512,
      c0 = document.createElement('canvas');
    c0.width = c0.height = N;
    const x = c0.getContext('2d'),
      im = x.createImageData(N, N),
      d = im.data;
    for (let i = 0; i < N * N; i++) {
      const v =
          128 +
          (DT.a[i] - 0.5) * 110 +
          (DT.b[i] - 0.5) * 70 -
          (1 - Math.min(1, DT.e[i] / 0.07)) * 75 +
          (DT.i[i] - 0.5) * 34,
        o = i * 4;
      d[o] = d[o + 1] = d[o + 2] = v;
      d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    let src = c0;
    if (!hi) {
      src = document.createElement('canvas');
      src.width = src.height = 256;
      src.getContext('2d').drawImage(c0, 0, 0, 256, 256);
    }
    const P = x.createPattern(src, 'repeat');
    P.setTransform(new DOMMatrix().rotate(23).scale(hi ? 1 / 32 : 1 / 16));
    return (F[k] = P);
  } catch (_) {
    return (F[k] = null);
  }
}
// Cliff details take their colour from the painted ground itself: 'lo' is the ground as drawn (the foot of a face sits over the low ground),
// 'hi' mirrors the high ground across each cliff edge so lips and hanging tufts pick up the colour of the ground above.
let CGND = null;
function cliffGroundPats(c) {
  const gi = CGND;
  if (!gi || !gi.c) return null;
  const F = gi.cgp;
  if (
    F &&
    F.key === gi.key &&
    F.c === gi.c &&
    F.w === W &&
    F.h === H &&
    (F.k2 === S.e || (PAINT && performance.now() - F.t < 400))
  )
    return F;
  const G = 6,
    w = W * G,
    h = H * G,
    lo = document.createElement('canvas');
  lo.width = w;
  lo.height = h;
  const x = lo.getContext('2d', {willReadFrequently: true});
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(gi.c, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h),
    d = id.data,
    hd = new Uint8ClampedArray(d),
    {e, t} = S,
    up = (i, j) => t[j] < 4 && e[j] - e[i] >= CLF;
  for (let cy = 0; cy < H; cy++)
    for (let cx = 0; cx < W; cx++) {
      const i = cy * W + cx,
        L = cx > 0 && up(i, i - 1),
        R = cx < W - 1 && up(i, i + 1),
        U = cy > 0 && up(i, i - W),
        D = cy < H - 1 && up(i, i + W);
      if (!(L || R || U || D)) continue;
      for (let py = cy * G; py < cy * G + G; py++)
        for (let px = cx * G; px < cx * G + G; px++) {
          const fu = (px - cx * G + 0.5) / G,
            fv = (py - cy * G + 0.5) / G;
          let bd = 0.75,
            sx = -1,
            sy = -1;
          if (L && fu < bd) {
            bd = fu;
            sx = 2 * cx * G - px - 1;
            sy = py;
          }
          if (R && 1 - fu < bd) {
            bd = 1 - fu;
            sx = 2 * (cx + 1) * G - px - 1;
            sy = py;
          }
          if (U && fv < bd) {
            bd = fv;
            sx = px;
            sy = 2 * cy * G - py - 1;
          }
          if (D && 1 - fv < bd) {
            bd = 1 - fv;
            sx = px;
            sy = 2 * (cy + 1) * G - py - 1;
          }
          if (sx < 0) continue;
          sx = cl(sx, 0, w - 1);
          sy = cl(sy, 0, h - 1);
          const o = (py * w + px) * 4,
            q = (sy * w + sx) * 4;
          hd[o] = d[q];
          hd[o + 1] = d[q + 1];
          hd[o + 2] = d[q + 2];
        }
    }
  const hi = document.createElement('canvas');
  hi.width = w;
  hi.height = h;
  hi.getContext('2d').putImageData(new ImageData(hd, w, h), 0, 0);
  const M = new DOMMatrix([1 / G, 0, 0, 1 / G, 0, 0]),
    pl = c.createPattern(lo, 'no-repeat'),
    ph = c.createPattern(hi, 'no-repeat');
  pl.setTransform(M);
  ph.setTransform(M);
  return (gi.cgp = {key: gi.key, c: gi.c, w: W, h: H, k2: S.e, t: performance.now(), lo: pl, hi: ph});
}
function drawCliffGeo(c, z, ox, oy, x0, y0, x1, y1, CG, cbc) {
  const {tiles, TW, TS} = CG,
    tl = [];
  for (let ty = Math.max(0, Math.floor((y0 - 2) / TS)); ty <= Math.floor((y1 + 1) / TS); ty++)
    for (let tx = Math.max(0, Math.floor((x0 - 2) / TS)); tx <= Math.min(TW - 1, Math.floor((x1 + 1) / TS)); tx++) {
      const o = tiles.get(ty * TW + tx);
      if (o) tl.push(o);
    }
  if (!tl.length) return;
  const base = mixH(th.t[2], th.cl, 0.5),
    iz = 1 / z,
    rk = (PC[th.kind] || PC.m).rk;
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  {
    const rk2 = (PC[th.kind] || PC.m).rk;
    c.fillStyle = mixH(rk2[0], th.t[1], 0.35);
    c.globalAlpha = 0.32;
    for (const o of tl) c.fill(o.scr);
    c.globalAlpha = 0.6;
    c.fillStyle = rk2[0];
    for (const o of tl) c.fill(o.gv);
    c.globalAlpha = 1;
  }
  for (const o of tl)
    for (const [col, P] of o.q) {
      c.fillStyle = col;
      c.fill(P);
    }
  {
    const tf = c.getTransform(),
      pat = rockPat(Math.hypot(tf.a, tf.b) >= 24);
    if (pat) {
      c.save();
      c.globalCompositeOperation = 'overlay';
      c.globalAlpha = 0.7;
      c.fillStyle = pat;
      for (const o of tl) c.fill(o.fa);
      c.restore();
    }
  }
  c.fillStyle = 'rgba(0,0,0,.15)';
  for (const o of tl) c.fill(o.bA);
  c.fillStyle = 'rgba(255,244,220,.11)';
  for (const o of tl) c.fill(o.bB);
  c.fillStyle = 'rgba(255,248,230,.12)';
  for (const o of tl) c.fill(o.sl);
  c.fillStyle = 'rgba(0,0,0,.13)';
  for (const o of tl) c.fill(o.sd);
  c.fillStyle = 'rgba(0,0,0,.16)';
  for (const o of tl) c.fill(o.dk);
  const ik = +$('#ink').value;
  c.fillStyle = 'rgba(0,0,0,.26)';
  for (const o of tl) c.fill(o.std);
  c.fillStyle = 'rgba(255,248,230,.22)';
  for (const o of tl) c.fill(o.stl);
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.25 + 0.45 * ik;
  c.lineWidth = LWn(z) * 0.85 * iz;
  for (const o of tl) c.stroke(o.sti);
  c.globalAlpha = 1;
  {
    const rs = mixX(th.t[2], '#9a948a', 0.55);
    c.strokeStyle = th.ink;
    c.globalAlpha = 0.42;
    c.lineWidth = LWn(z) * 0.6 * iz;
    for (const o of tl) {
      c.stroke(o.mco);
      c.stroke(o.mjn);
    }
    c.globalAlpha = 1;
    c.fillStyle = mixH(rs, '#ffffff', 0.25);
    for (const o of tl) c.fill(o.mcp);
    c.strokeStyle = th.ink;
    c.globalAlpha = 0.35;
    c.lineWidth = LWn(z) * 0.5 * iz;
    for (const o of tl) c.stroke(o.mcj);
    c.globalAlpha = 1;
  }
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.45;
  c.lineWidth = LWn(z) * iz;
  for (const o of tl) c.stroke(o.crk);
  if (ik > 0) {
    c.globalAlpha = 0.36 * ik;
    c.lineWidth = Math.max(0.6, z * 0.012) * iz;
    for (const o of tl) c.stroke(o.hat);
  }
  c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255,250,235,.35)';
  c.lineWidth = Math.max(1, z * 0.025) * iz;
  for (const o of tl) c.stroke(o.rim);
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.18;
  c.lineWidth = LWn(z) * iz;
  for (const o of tl) c.stroke(o.bot);
  const GP = cliffGroundPats(c),
    tw = Math.max(0.9, z * 0.024) * iz,
    // ground colour, then the same colour multiplied over itself: darker and richer, never greyed
    deep = (P, st, pat, a) => {
      if (st) {
        c.strokeStyle = pat;
        c.stroke(P);
      } else {
        c.fillStyle = pat;
        c.fill(P);
      }
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = a;
      if (st) c.stroke(P);
      else c.fill(P);
      c.restore();
    };
  if (GP) {
    const lo = GP.lo,
      hi = GP.hi,
      WHL = 'rgb(255,255,255)';
    for (const o of tl) {
      c.fillStyle = lo;
      c.globalAlpha = 0.16;
      for (const P of o.bw2.values()) c.fill(P);
      c.globalAlpha = 0.34;
      for (const P of o.bw1.values()) c.fill(P);
    }
    c.globalAlpha = 0.85;
    for (const o of tl) for (const P of o.bd.values()) deep(P, 0, lo, 0.45);
    c.globalAlpha = 1;
    c.lineWidth = tw;
    for (const o of tl) for (const P of o.bt.values()) deep(P, 1, lo, 0.85);
    for (const o of tl) {
      c.globalAlpha = 0.85;
      c.fillStyle = lo;
      c.fill(o.bsn);
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.32)';
      c.fill(o.bsn);
    }
    for (const o of tl)
      for (const [col, P] of o.tuft) {
        if (col === WHL) {
          c.strokeStyle = hi;
          c.stroke(P);
          c.strokeStyle = 'rgba(255,255,255,.4)';
          c.stroke(P);
        } else deep(P, 1, hi, 0.85);
      }
  } else {
    for (const o of tl) {
      for (const [col, P] of o.bw2) {
        c.globalAlpha = 0.14;
        c.fillStyle = col;
        c.fill(P);
      }
      for (const [col, P] of o.bw1) {
        c.globalAlpha = 0.3;
        c.fillStyle = col;
        c.fill(P);
      }
    }
    c.globalAlpha = 0.85;
    for (const o of tl)
      for (const [col, P] of o.bd) {
        c.fillStyle = col;
        c.fill(P);
      }
    c.globalAlpha = 1;
    for (const o of tl)
      for (const [col, P] of o.bt) {
        c.strokeStyle = col;
        c.lineWidth = tw;
        c.stroke(P);
      }
    c.fillStyle = '#f4f8fb';
    c.globalAlpha = 0.75;
    for (const o of tl) c.fill(o.bsn);
    c.globalAlpha = 1;
    for (const o of tl)
      for (const [col, P] of o.tuft) {
        c.strokeStyle = col;
        c.lineWidth = tw;
        c.stroke(P);
      }
  }
  c.lineCap = 'round';
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.6 + 0.4 * ik;
  for (const o of tl)
    for (const [k, P] of o.out) {
      const lv = k & 7,
        T = k >> 6;
      c.lineWidth = (LWm(z) * (1.1 + T * 0.25) * iz * lv) / 4;
      c.stroke(P);
    }
  c.globalAlpha = 1;
  for (const o of tl)
    for (const [col, P] of o.lip) {
      c.lineWidth = Math.max(1.5, z * 0.07) * iz;
      if (GP) {
        if (col === 'rgb(255,255,255)') {
          c.strokeStyle = GP.hi;
          c.stroke(P);
          c.strokeStyle = 'rgba(255,255,255,.4)';
          c.stroke(P);
        } else deep(P, 1, GP.hi, 0.8);
      } else {
        c.strokeStyle = col;
        c.stroke(P);
      }
    }
  const rocks = (sh, pp, hi) => {
    c.fillStyle = `rgba(${th.sh},.3)`;
    for (const o of tl) c.fill(o[sh]);
    c.fillStyle = rk[0];
    for (const o of tl) c.fill(o[pp]);
    c.strokeStyle = th.ink;
    c.lineWidth = LWn(z) * iz;
    for (const o of tl) c.stroke(o[pp]);
    c.fillStyle = rk[1];
    for (const o of tl) c.fill(o[hi]);
  };
  if (z >= 8) rocks('rs', 'rp', 'rh');
  if (z >= 10) rocks('ts', 'tp', 'th');
  c.restore();
}
