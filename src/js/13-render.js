function specks(c, z, ox, oy, x0, y0, x1, y1) {
  if (z < 10) return;
  const DTL = +$('#ptx').value;
  const {t, b} = S,
    FC = ['#f4f1e0', '#f2d65c', '#c9a0dc', '#ef9f9f'],
    fp = FC.map(() => new Path2D()),
    pb = new Map();
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = y * W + x,
        tt = t[i];
      if (tt > DIRT || S.f[i]) continue;
      const T = TB(b[i]),
        X = ox + x * z,
        Y = oy + y * z;
      if (tt === GRASS && 'mowv'.includes(T.kind) && !T.snow) {
        const fv = vn(x * 0.5, y * 0.5, 555),
          ft = 0.8 - 0.3 * DTL;
        if (fv > ft) {
          const ci = Math.floor(hash(x >> 2, y >> 2, 9) * FC.length),
            n = 1 + Math.floor((hash(x, y, 556) * 4.5 * (fv - ft)) / (1 - ft));
          for (let k = 0; k < n; k++) {
            const px = X + (0.1 + 0.8 * hash(x, y, 560 + k)) * z,
              py = Y + (0.1 + 0.8 * hash(x, y, 570 + k)) * z,
              r = z * (0.028 + 0.02 * hash(x, y, 580 + k)),
              P_ = fp[(ci + (k % 3 === 2 ? 1 : 0)) % FC.length];
            P_.moveTo(px + r, py);
            P_.arc(px, py, r, 0, 7);
          }
        }
      }
      let st = false;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && t[ny * W + nx] === STONE) {
          st = true;
          break;
        }
      }
      if (st) {
        let P_ = pb.get(T.k);
        if (!P_) {
          P_ = {T, p: new Path2D()};
          pb.set(T.k, P_);
        }
        for (let k = 0; k < 3; k++) {
          const px = X + (0.1 + 0.8 * hash(x, y, 590 + k)) * z,
            py = Y + (0.1 + 0.8 * hash(x, y, 595 + k)) * z,
            r = z * (0.025 + 0.035 * hash(x, y, 600 + k)),
            ro = hash(x, y, 610 + k) * 3;
          P_.p.moveTo(px + Math.cos(ro) * r, py + Math.sin(ro) * r);
          P_.p.ellipse(px, py, r, r * 0.72, ro, 0, 7);
        }
      }
    }
  c.save();
  c.globalAlpha = 0.85;
  FC.forEach((col_, k) => {
    c.fillStyle = col_;
    c.fill(fp[k]);
  });
  c.globalAlpha = 1;
  for (const {T, p} of pb.values()) {
    c.fillStyle = mixH(T.t[2], '#000000', 0.15);
    c.fill(p);
    c.strokeStyle = 'rgba(0,0,0,.28)';
    c.lineWidth = Math.max(0.6, z * 0.012);
    c.stroke(p);
  }
  c.restore();
}
// Cliff segments: one entry per square edge where the ground drops 7.5 ft or more. [x0,y0,x1,y1,dx,dy,tall,waterFlag,0,band,drop]
function cliffSegs(x0, y0, x1, y1) {
  const {e, t} = S;
  let mxE = 6;
  for (let i = 0; i < e.length; i++) if (e[i] > mxE) mxE = e[i];
  const sg = [];
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const i = y * W + x,
          j = ny * W + nx,
          d = e[j] - e[i];
        if (d > -CLF) continue;
        const BN = cl(Math.floor((e[i] / mxE) * 4), 0, 3),
          T = d <= -6 ? 2 : d <= -4 ? 1 : 0,
          F = t[i] === WATER && e[i] > 0 ? 1 : t[j] === WATER && e[j] < 0 ? 2 : 0;
        sg.push(
          dx
            ? [x + (dx > 0), y, x + (dx > 0), y + 1, dx, 0, T, F, 0, BN, -d]
            : [x, y + (dy > 0), x + 1, y + (dy > 0), 0, dy, T, F, 0, BN, -d]
        );
      }
  return sg;
}
// Cliffs that meet raised or sunken water (falls and pools) keep a simple edge treatment.
function waterCliffs(c, z, ox, oy, sg) {
  if (!sg.some(s => s[7])) return;
  const J = 0.5,
    P = (vx, vy, tx, ty) => [ox + (vx + tx) * z, oy + (vy + ty) * z],
    wfc = mixH(th.t[3], th.cl, 0.4),
    ucl = mixH(th.t[3], th.cl, 0.55),
    ucl2 = mixH(th.t[3], '#ffffff', 0.3);
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const s of sg) {
    if (s[7] !== 2) continue;
    const w = 0.3 * z,
      vt = s[4] !== 0,
      bx = ox + s[0] * z,
      by = oy + s[1] * z,
      g = vt ? c.createLinearGradient(bx, 0, bx + s[4] * w, 0) : c.createLinearGradient(0, by, 0, by + s[5] * w);
    g.addColorStop(0, 'rgba(10,30,50,.16)');
    g.addColorStop(1, 'rgba(10,30,50,0)');
    c.fillStyle = g;
    c.fillRect(vt ? Math.min(bx, bx + s[4] * w) : bx, vt ? by : Math.min(by, by + s[5] * w), vt ? w : z, vt ? z : w);
  }
  c.globalAlpha = 0.5;
  c.fillStyle = th.t[3];
  for (const s of sg) {
    if (s[7] !== 1) continue;
    const q = (0.3 + 0.1 * s[6]) * z,
      v = s[4] !== 0;
    c.fillRect(ox + s[0] * z - (v && s[4] < 0 ? q : 0), oy + s[1] * z - (!v && s[5] < 0 ? q : 0), v ? q : z, v ? z : q);
  }
  c.globalAlpha = 1;
  const tp = (T, off, jm, sd, wf) => {
    for (const s of sg) {
      if (s[6] !== T || s[7] !== wf) continue;
      const ux = s[2] - s[0],
        uy = s[3] - s[1],
        m = 5;
      c.moveTo(...P(s[0], s[1], s[4] * off, s[5] * off));
      for (let k = 1; k < m; k++) {
        const t = k / m,
          h = hash(s[0] * 31 + s[2], s[1] * 17 + s[3], sd + k),
          g = hash(s[0] * 31 + s[2], s[1] * 17 + s[3], sd + 100 + k),
          a = (h - 0.5) * 2 * J * jm * z * 0.07,
          b = (g - 0.5) * J * jm * z * 0.06,
          [x, y] = P(s[0], s[1], ux * t + s[4] * off, uy * t + s[5] * off);
        c.lineTo(x + s[4] * a + ux * b, y + s[5] * a + uy * b);
      }
      c.lineTo(...P(s[0], s[1], ux + s[4] * off, uy + s[5] * off));
    }
  };
  for (const wf of [1, 2])
    for (let T = 0; T < 3; T++) {
      c.globalAlpha = wf === 2 ? 0.2 : 1;
      c.strokeStyle = wf === 2 ? ucl2 : th.sw;
      c.lineWidth = Math.max(1, z * 0.05) * (wf === 2 ? 0.6 : 1) * (1 + T * 0.3);
      c.beginPath();
      tp(T, 0.1 + 0.03 * T, 0.8, 500, wf);
      c.stroke();
      c.globalAlpha = wf === 2 ? 0.4 : 1;
      c.strokeStyle = wf === 1 ? wfc : ucl;
      c.lineWidth = Math.max(2, z * 0.09) * (wf === 2 ? 0.55 : 1) * (1 + T * 0.35);
      c.beginPath();
      tp(T, 0, 1, 100, wf);
      c.stroke();
    }
  c.strokeStyle = th.sw;
  c.globalAlpha = 0.7;
  c.lineWidth = Math.max(1, z * 0.05);
  c.beginPath();
  for (const s of sg) {
    if (s[7] !== 1) continue;
    const ux = s[2] - s[0],
      uy = s[3] - s[1],
      n = Math.max(3, Math.round(8 * (1 + s[6] * 0.5)));
    for (let k = 0; k < n; k++) {
      const h1 = hash(s[0] * 13 + s[2], s[1] * 7 + s[3], 400 + k),
        h2 = hash(s[0] * 13 + s[2], s[1] * 7 + s[3], 450 + k),
        t = (k + 0.3 + h1 * 0.4) / n,
        L = z * (0.15 + h2 * 0.35) * (1 + s[6] * 0.5),
        [x, y] = P(s[0], s[1], ux * t, uy * t);
      c.moveTo(x, y);
      c.lineTo(x + s[4] * L, y + s[5] * L);
    }
  }
  c.stroke();
  c.strokeStyle = ucl;
  c.globalAlpha = 0.28;
  c.lineWidth = Math.max(1, z * 0.03);
  c.beginPath();
  for (const s of sg) {
    if (s[7] !== 2) continue;
    const ux = s[2] - s[0],
      uy = s[3] - s[1],
      n = Math.max(2, Math.round(5 * (1 + s[6] * 0.4)));
    for (let k = 0; k < n; k++) {
      const h1 = hash(s[0] * 19 + s[2], s[1] * 11 + s[3], 800 + k),
        h2 = hash(s[0] * 19 + s[2], s[1] * 11 + s[3], 850 + k),
        t = (k + 0.2 + h1 * 0.6) / n,
        L = z * (0.07 + h2 * 0.1) * (1 + s[6] * 0.4),
        sh = (0.3 + h1 * 0.5) * L,
        [x, y] = P(s[0], s[1], ux * t, uy * t);
      c.moveTo(x, y);
      c.lineTo(x + s[4] * L + ux * sh, y + s[5] * L + uy * sh);
    }
  }
  c.stroke();
  c.restore();
}
// 5 ft steps drawn as low ledges: an ink lip along the smooth step contour, a short shaded face on the downhill side and fine hatching.
// Near cliffs the ledge takes on cliff styling that fades with distance: a rocky face in the cliff colours, denser hatching,
// rocks at its foot and grass (or snow) hanging over its lip. Each point carries that "cliffness" (pts[k][5]).
// Geometry is built once per terrain or light change in map units, as long strips in 16x16 tiles; drawing only scales it.
const LWm = z => Math.max(1.2, z * 0.055),
  LWn = z => Math.max(0.7, z * 0.02);
function ledgeGeo(LX, LY) {
  const F = ledgeGeo,
    PL = natSlopeLines(),
    key = sun().key + '|' + W + 'x' + H;
  if (F.src === PL && F.key === key) return F.v;
  const FW = 0.17,
    TS = 16,
    TW = Math.ceil(W / TS),
    TH_ = Math.ceil(H / TS),
    tiles = new Map(),
    mkT = () => ({
      f: [0, 1, 2, 3, 4, 5].map(() => new Path2D()),
      rf: new Map(),
      hat: new Path2D(),
      hc: new Path2D(),
      lip: new Path2D(),
      lipL: [0, 1, 2, 3].map(() => new Path2D()),
      lipC: new Path2D(),
      rs: new Path2D(),
      rp: new Path2D(),
      rh: new Path2D(),
      tf: new Path2D()
    });
  // each line keeps its own per-tile geometry (lines that survive an edit are reused as they are); tiles are then merged for drawing
  let LT = null;
  const tile = (x, y) => {
      const k = cl(Math.floor(y / TS), 0, TH_ - 1) * TW + cl(Math.floor(x / TS), 0, TW - 1);
      let o = LT.get(k);
      if (!o) {
        o = mkT();
        LT.set(k, o);
      }
      return o;
    },
    merge = M => {
      for (const [k, o] of M) {
        let d = tiles.get(k);
        if (!d) {
          d = mkT();
          tiles.set(k, d);
        }
        for (const q in o) {
          const v = o[q];
          if (v instanceof Path2D) d[q].addPath(v);
          else if (Array.isArray(v)) v.forEach((P, j) => d[q][j].addPath(P));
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
    };
  for (const l of PL) {
    if (l.geo && l.gk === key) {
      merge(l.geo);
      continue;
    }
    LT = new Map();
    const pts = l.pts;
    let cur = -1,
      curT = null,
      top = [],
      bot = [],
      acc = 0,
      accC = 0,
      accR = 0,
      accT = 0,
      lipT = null,
      lipB = -1,
      ri = 0;
    const flush = () => {
      if (top.length > 1 && curT) {
        const P = curT.f[cur];
        P.moveTo(top[0][0], top[0][1]);
        for (let i = 1; i < top.length; i++) P.lineTo(top[i][0], top[i][1]);
        for (let i = bot.length - 1; i >= 0; i--) P.lineTo(bot[i][0], bot[i][1]);
        P.closePath();
      }
      top = [];
      bot = [];
    };
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        ta = a[4],
        ck = a[5] || 0;
      if (ta < 0.05) {
        flush();
        cur = -1;
        curT = null;
        lipT = null;
        continue;
      }
      // the face drops away along (a[2], a[3]): its shade from the sun picks one of six fills
      const fs = faceLight(a[2], a[3]),
        bk = cl(Math.round(-fs * 10), 0, 5),
        T = tile(a[0], a[1]),
        w = FW * ta * (1 + 1.1 * ck),
        tp = [a[0], a[1]],
        bp = [a[0] + a[2] * w, a[1] + a[3] * w];
      if (bk !== cur || T !== curT) {
        const lt = top[top.length - 1],
          lb = bot[bot.length - 1];
        flush();
        cur = bk;
        curT = T;
        if (lt) {
          top.push(lt);
          bot.push(lb);
        }
      }
      top.push(tp);
      bot.push(bp);
      {
        const lb = Math.min(3, Math.floor(ta * 4)),
          pv = pts[i - 1];
        if (lipT !== T || lipB !== lb) {
          const LP = T.lipL[lb];
          if (lipT && pv) {
            LP.moveTo(pv[0], pv[1]);
            LP.lineTo(a[0], a[1]);
          } else LP.moveTo(a[0], a[1]);
          lipT = T;
          lipB = lb;
        } else T.lipL[lb].lineTo(a[0], a[1]);
      }
      if (i > 0) {
        const b = pts[i - 1],
          sl = Math.hypot(a[0] - b[0], a[1] - b[1]),
          hk = k => hash(Math.round(a[0] * 40), Math.round(a[1] * 40), k);
        acc += sl;
        accC += sl;
        accR += sl;
        accT += sl;
        if (acc >= 0.09) {
          acc = 0;
          const L = w * (0.55 + 0.45 * hk(951));
          T.hat.moveTo(a[0], a[1]);
          T.hat.lineTo(a[0] + a[2] * L, a[1] + a[3] * L);
        }
        if (ck > 0.04) {
          const wb = FW * (b[4] || 0) * (1 + 1.1 * (b[5] || 0)),
            lv = Math.min(7, Math.floor(((b[5] || 0) + ck) * 4)),
            bq = cl(Math.round(-fs * 8), 0, 4),
            rq = bq * 8 + lv;
          let R = T.rf.get(rq);
          if (!R) {
            R = new Path2D();
            T.rf.set(rq, R);
          } // rocky face quad
          R.moveTo(b[0], b[1]);
          R.lineTo(a[0], a[1]);
          R.lineTo(bp[0], bp[1]);
          R.lineTo(b[0] + b[2] * wb, b[1] + b[3] * wb);
          R.closePath();
          if (accC >= 0.045) {
            accC = 0;
            if (hk(952) < ck) {
              const L = w * (0.75 + 0.3 * hk(953)),
                cu = (hk(954) - 0.5) * 0.03,
                mx = a[0] + a[2] * L * 0.5 - a[3] * cu,
                my = a[1] + a[3] * L * 0.5 + a[2] * cu;
              T.hc.moveTo(a[0], a[1]);
              T.hc.quadraticCurveTo(mx, my, a[0] + a[2] * L, a[1] + a[3] * L);
            }
          }
          if (accR >= 0.13) {
            accR = 0;
            if (hk(955) < ck * 0.65) {
              const R2 = (0.03 + 0.05 * hk(956)) * (0.6 + 0.6 * ck),
                of = w * (1 + 0.25 * hk(957)) + R2 * 0.6,
                X = a[0] + a[2] * of,
                Y = a[1] + a[3] * of,
                sd2 = Math.round(X * 97) * 31 + Math.round(Y * 89) + ri++;
              T.rs.moveTo(X - LX * R2 * 0.6 + R2, Y - LY * R2 * 0.6);
              T.rs.ellipse(X - LX * R2 * 0.6, Y - LY * R2 * 0.6, R2, R2 * 0.8, 0, 0, 7);
              for (let j = 0; j < 6; j++) {
                const an = ((j + hash(sd2, j, 1) * 0.6) / 6) * 6.283,
                  rj = R2 * (0.6 + hash(sd2, j, 2) * 0.8),
                  qx = X + Math.cos(an) * rj,
                  qy = Y + Math.sin(an) * rj;
                j ? T.rp.lineTo(qx, qy) : T.rp.moveTo(qx, qy);
              }
              T.rp.closePath();
              T.rh.moveTo(X + LX * R2 * 0.25 + R2 * 0.4, Y + LY * R2 * 0.25);
              T.rh.arc(X + LX * R2 * 0.25, Y + LY * R2 * 0.25, R2 * 0.4, 0, 7);
            }
          }
          if (accT >= 0.07) {
            accT = 0;
            if (hk(958) < ck * 0.85) {
              const ln = (0.04 + 0.08 * hk(959)) * (0.5 + 0.6 * ck),
                jt = (hk(960) - 0.5) * 0.04;
              T.tf.moveTo(a[0] - a[2] * 0.035, a[1] - a[3] * 0.035);
              T.tf.lineTo(a[0] + a[2] * ln - a[3] * jt, a[1] + a[3] * ln + a[2] * jt);
            }
          }
        }
      }
    }
    flush();
    l.geo = LT;
    l.gk = key;
    merge(LT);
  }
  F.src = PL;
  F.key = key;
  F.v = {tiles, TW, TS};
  return F.v;
}
function slopeMarks(c, z, ox, oy, x0, y0, x1, y1) {
  const LA = (+$('#la').value * Math.PI) / 180,
    tl = tilesIn(ledgeGeo(Math.cos(LA), Math.sin(LA)), x0, y0, x1, y1);
  if (!tl.length) return;
  const ink = +$('#ink').value,
    iz = 1 / z,
    rock = mixX(mixX(th.t[2], th.t[1], 0.4), th.cl, 0.25),
    rk = (PC[th.kind] || PC.m).rk,
    faceC = [0, 0.11, 0.22, 0.33, 0.44].map(q => mixH(rock, '#000000', q));
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let k = 0; k < 6; k++) {
    c.fillStyle = `rgba(${th.sh},${cl((k / 10) * 0.75 + 0.02, 0, 0.45)})`;
    for (const o of tl) c.fill(o.f[k]);
  }
  for (const o of tl)
    for (const [k, P] of o.rf) {
      c.globalAlpha = 0.06 + 0.82 * Math.pow(((k & 7) + 0.5) / 8, 1.3);
      c.fillStyle = faceC[k >> 3];
      c.fill(P);
    }
  c.strokeStyle = th.ink;
  c.globalAlpha = 0.25 + 0.3 * ink;
  c.lineWidth = LWn(z) * iz;
  for (const o of tl) c.stroke(o.hat);
  c.globalAlpha = 0.3 + 0.35 * ink;
  c.lineWidth = Math.max(0.6, z * 0.012) * iz;
  for (const o of tl) c.stroke(o.hc);
  c.globalAlpha = 1;
  c.strokeStyle = th.snow ? '#f4f8fb' : mixH(th.t[0], '#000000', 0.22);
  c.lineWidth = Math.max(0.9, z * 0.024) * iz;
  for (const o of tl) c.stroke(o.tf);
  c.strokeStyle = th.ink;
  [0.35, 0.55, 0.78, 1].forEach((f, k) => {
    c.globalAlpha = (0.55 + 0.4 * ink) * (0.45 + 0.55 * f);
    c.lineWidth = LWm(z) * 0.8 * f * iz;
    for (const o of tl) c.stroke(o.lipL[k]);
  });
  c.globalAlpha = 1;
  if (z >= 8) {
    c.fillStyle = `rgba(${th.sh},.3)`;
    for (const o of tl) c.fill(o.rs);
    c.fillStyle = rk[0];
    for (const o of tl) c.fill(o.rp);
    c.strokeStyle = th.ink;
    c.lineWidth = LWn(z) * iz;
    for (const o of tl) c.stroke(o.rp);
    c.fillStyle = rk[1];
    for (const o of tl) c.fill(o.rh);
  }
  c.restore();
}
// Atmosphere, drawn over the finished art in map units so exports and partial redraws match:
// a light per-theme colour grade, then time of day, then a vignette at the map edges.
function grade(c, z, ox, oy, x0, y0, x1, y1) {
  const t = $('#tod').value,
    X = ox + x0 * z,
    Y = oy + y0 * z,
    Wd = (x1 - x0) * z,
    Hd = (y1 - y0) * z;
  c.save();
  c.globalCompositeOperation = 'soft-light';
  c.fillStyle = th.gr;
  c.globalAlpha = 0.32;
  c.fillRect(X, Y, Wd, Hd);
  c.globalAlpha = 1;
  // dusk and night: the light map (11b-light) over a slight tint; by day only lava lights its surroundings
  if (t !== 'd') {
    c.fillStyle = t === 'n' ? 'rgba(10,20,60,.14)' : 'rgba(255,150,90,.3)';
    c.fillRect(X, Y, Wd, Hd);
    lightLay(c, z, ox, oy, x0, y0, x1, y1, lightImg(t), 'multiply');
  } else if (lightLava()) {
    const im = lavaImg();
    if (im) lightLay(c, z, ox, oy, x0, y0, x1, y1, im, 'screen');
  }
  const vg = +$('#vig').value;
  if (vg > 0) {
    c.globalCompositeOperation = 'source-over';
    const cx = ox + (W * z) / 2,
      cy = oy + (H * z) / 2,
      R = (Math.hypot(W, H) * z) / 2,
      g = c.createRadialGradient(cx, cy, R * 0.45, cx, cy, R),
      ik = th.ink
        .slice(1)
        .match(/../g)
        .map(h => parseInt(h, 16))
        .join(',');
    g.addColorStop(0, `rgba(${ik},0)`);
    g.addColorStop(0.7, `rgba(${ik},${0.18 * vg})`);
    g.addColorStop(1, `rgba(${ik},${0.6 * vg})`);
    c.fillStyle = g;
    c.fillRect(X, Y, Wd, Hd);
  }
  c.restore();
}
// Weather: falling snow, rain streaks or drifting fog, placed per square from a hash so it never flickers.
function fogImg() {
  const F = fogImg,
    key = W + 'x' + H;
  if (F.k === key) return F.c;
  const S2 = 4,
    w = W * S2,
    h = H * S2;
  F.c = F.c || document.createElement('canvas');
  F.c.width = w;
  F.c.height = h;
  const x = F.c.getContext('2d'),
    im = x.createImageData(w, h),
    d = im.data;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / S2,
        v = j / S2,
        n = vn(u * 0.12, v * 0.12, 611) * 0.65 + vn(u * 0.3, v * 0.3, 612) * 0.35,
        a = sm(0.42, 0.78, n),
        o = (j * w + i) * 4;
      d[o] = d[o + 1] = d[o + 2] = 248;
      d[o + 3] = Math.round(a * 255);
    }
  x.putImageData(im, 0, 0);
  F.k = key;
  return F.c;
}
function drawWeather(c, z, ox, oy, x0, y0, x1, y1) {
  const wx = $('#wx').value,
    am = +$('#wxa').value;
  if (wx === 'none' || am <= 0) return;
  c.save();
  if (wx === 'fog') {
    c.globalAlpha = 0.75 * am;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    const im = fogImg();
    c.drawImage(
      im,
      x0 * 4,
      y0 * 4,
      (x1 - x0) * 4,
      (y1 - y0) * 4,
      ox + x0 * z,
      oy + y0 * z,
      (x1 - x0) * z,
      (y1 - y0) * z
    );
  } else if (wx === 'snow') {
    const small = new Path2D(),
      big = new Path2D(),
      n = Math.round(1 + am * 5);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++)
        for (let k = 0; k < n; k++) {
          const px = ox + (x + hash(x, y, 1200 + k)) * z,
            py = oy + (y + hash(x, y, 1220 + k)) * z,
            s = hash(x, y, 1240 + k);
          if (s > 0.9) {
            const r = z * (0.05 + 0.04 * hash(x, y, 1260 + k));
            big.moveTo(px + r, py);
            big.arc(px, py, r, 0, 7);
          } else {
            const r = Math.max(0.6, z * (0.012 + 0.022 * s));
            small.moveTo(px + r, py);
            small.arc(px, py, r, 0, 7);
          }
        }
    c.fillStyle = '#ffffff';
    c.globalAlpha = 0.9;
    c.fill(small);
    c.globalAlpha = 0.35;
    c.fill(big);
  } else if (wx === 'rain') {
    const P = new Path2D(),
      n = Math.round(1 + am * 4),
      dx = -0.1,
      dy = 0.42;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++)
        for (let k = 0; k < n; k++) {
          const px = ox + (x + hash(x, y, 1300 + k)) * z,
            py = oy + (y + hash(x, y, 1320 + k)) * z,
            l = 0.5 + 0.7 * hash(x, y, 1340 + k);
          P.moveTo(px, py);
          P.lineTo(px + dx * z * l, py + dy * z * l);
        }
    c.strokeStyle = '#dce8f2';
    c.globalAlpha = 0.32;
    c.lineWidth = Math.max(0.7, z * 0.014);
    c.lineCap = 'round';
    c.stroke(P);
  }
  c.restore();
}
// GM overlay: difficult terrain hatching, heights or contours, and cliff height tags.
function drawDifficult(c, z, ox, oy, x0, y0, x1, y1) {
  const r = S.r,
    df = (x, y) => x >= 0 && y >= 0 && x < W && y < H && r[y * W + x] >= R_ROCKS && r[y * W + x] <= R_CROP,
    hp = new Path2D(),
    bp = new Path2D();
  let any = false;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      if (!df(x, y)) continue;
      any = true;
      const X = ox + x * z,
        Y = oy + y * z;
      hp.moveTo(X + z * 0.2, Y + z * 0.8);
      hp.lineTo(X + z * 0.8, Y + z * 0.2);
      hp.moveTo(X + z * 0.55, Y + z * 0.95);
      hp.lineTo(X + z * 0.95, Y + z * 0.55);
      hp.moveTo(X + z * 0.05, Y + z * 0.45);
      hp.lineTo(X + z * 0.45, Y + z * 0.05);
      if (!df(x, y - 1)) {
        bp.moveTo(X, Y);
        bp.lineTo(X + z, Y);
      }
      if (!df(x, y + 1)) {
        bp.moveTo(X, Y + z);
        bp.lineTo(X + z, Y + z);
      }
      if (!df(x - 1, y)) {
        bp.moveTo(X, Y);
        bp.lineTo(X, Y + z);
      }
      if (!df(x + 1, y)) {
        bp.moveTo(X + z, Y);
        bp.lineTo(X + z, Y + z);
      }
    }
  if (!any) return;
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,176,40,.75)';
  c.lineWidth = Math.max(1, z * 0.035);
  c.stroke(hp);
  c.strokeStyle = 'rgba(255,176,40,.95)';
  c.lineWidth = Math.max(1.5, z * 0.06);
  c.setLineDash([z * 0.18, z * 0.1]);
  c.stroke(bp);
  c.restore();
}
function gmOverlay(c, z, ox, oy, x0, y0, x1, y1, G, sg) {
  if (G.dif) drawDifficult(c, z, ox, oy, x0, y0, x1, y1);
  if (G.gm === 'c') drawContours(c, z, ox, oy, x0, y0, x1, y1);
  if (G.gm === 'h') drawNums(c, z, ox, oy, x0, y0, x1, y1);
  if (G.gm === 's') drawSqNums(c, z, ox, oy, x0, y0, x1, y1);
  if (G.gm && G.gm !== 'off' && G.gm !== 's' && !G.notags)
    cxSafe(cliffTags, c, z, ox, oy, sg || cliffSegs(x0, y0, x1, y1));
}
// Smooth castle walls (07b): the map is drawn as if their squares were plain ground, with the walls painted on top; the
// GM overlay then reads the real squares again.
function draw(c, z, ox, oy, x0, y0, x1, y1, G) {
  lightPrep();
  const old = woSwap();
  let sg;
  try {
    sg = drawMap(c, z, ox, oy, x0, y0, x1, y1, G);
  } finally {
    if (old) woBack(old);
  }
  gmOverlay(c, z, ox, oy, x0, y0, x1, y1, G, old ? null : sg);
}
function drawMap(c, z, ox, oy, x0, y0, x1, y1, G) {
  const {t} = S;
  c.lineCap = 'round';
  {
    const gi = groundImg(G.gp || gpMain(), !!G.nocs),
      gp = gi.P;
    CGND = gi;
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(
      gi.c,
      x0 * gp,
      y0 * gp,
      (x1 - x0) * gp,
      (y1 - y0) * gp,
      ox + x0 * z,
      oy + y0 * z,
      (x1 - x0) * z,
      (y1 - y0) * z
    );
    c.restore();
  }
  texture(c, z, ox, oy, x0, y0, x1, y1);
  specks(c, z, ox, oy, x0, y0, x1, y1);
  drawForm(c, z, ox, oy, x0, y0, x1, y1);
  const LA = (+$('#la').value * Math.PI) / 180,
    LX = Math.cos(LA),
    LY = Math.sin(LA);
  drawFloors(c, z, ox, oy, x0, y0, x1, y1);
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const tt = t[y * W + x];
      if (tt < ROCK) continue;
      const px = ox + x * z,
        py = oy + y * z;
      // rock wall hatching, kept inside the wall's curved outline; the outline itself and the darkening at its foot are painted in the ground pass (wallF)
      if (tt === ROCK) {
        const In = (a, b) => wallPx(x + a, y + b);
        c.strokeStyle = 'rgba(255,255,255,.1)';
        c.lineWidth = Math.max(1, z * 0.035);
        c.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = hash(x, y, 600 + k),
            b = hash(x, y, 610 + k),
            a2 = a + 0.18,
            b2 = b + 0.1 * (a - 0.5);
          if (In(a, b) && In(a2, b2)) {
            c.moveTo(px + a * z, py + b * z);
            c.lineTo(px + a2 * z, py + b2 * z);
          }
        }
        c.stroke();
        c.strokeStyle = 'rgba(0,0,0,.28)';
        c.beginPath();
        for (let k = 0; k < 2; k++) {
          const a = hash(x, y, 620 + k),
            b = hash(x, y, 630 + k);
          if (In(a, b) && In(a - 0.2, b + 0.15) && In(a - 0.1, b + 0.3)) {
            c.moveTo(px + a * z, py + b * z);
            c.lineTo(px + (a - 0.2) * z, py + (b + 0.15) * z);
            c.lineTo(px + (a - 0.1) * z, py + (b + 0.3) * z);
          }
        }
        c.stroke();
        continue;
      }
      if (tt === CHASM) continue; // chasm edges (lit rim and ink) follow their curved outline in the ground pass
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nt = t[ny * W + nx];
        if (nt === tt) continue;
        const ex = px + (dx > 0 ? z : 0),
          ey = py + (dy > 0 ? z : 0);
        {
          const w = z * 0.45,
            g = c.createLinearGradient(ex, ey, ex - dx * w, ey - dy * w);
          g.addColorStop(0, 'rgba(120,105,95,.55)');
          g.addColorStop(1, 'rgba(120,105,95,0)');
          c.fillStyle = g;
          c.fillRect(dx ? Math.min(ex, ex - dx * w) : px, dy ? Math.min(ey, ey - dy * w) : py, dx ? w : z, dy ? w : z);
          c.strokeStyle = th.ink;
          c.lineWidth = LWm(z) * 1.2;
          c.beginPath();
          if (dx) {
            c.moveTo(ex, py);
            c.lineTo(ex, py + z);
          } else {
            c.moveTo(px, ey);
            c.lineTo(px + z, ey);
          }
          c.stroke();
        }
      }
    }
  // water ripples and swamp lily pads
  const WK = CGND.WK;
  c.save();
  c.strokeStyle = th.sw;
  c.lineCap = 'round';
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      if (t[y * W + x] !== WATER) continue;
      const px = ox + x * z,
        py = oy + y * z,
        T = TB(S.b[y * W + x]);
      // short ripples in streams and ponds, few on murky water; open water has its swell from the ground pass and only a wavelet here and there
      const kd = WK ? WK[y * W + x] : 0,
        hr = hash(x, y, 77);
      if (
        hr > (kd === 2 ? 0.9 : kd ? 0.8 : 0.55) &&
        waterF(x + 0.45 + hash(x, y, 78) * 0.3, y + 0.25 + hash(x, y, 79) * 0.5) > 0.64
      ) {
        c.globalAlpha = kd === 1 ? 0.22 : 0.35;
        c.lineWidth = Math.max(1, z * 0.032);
        const a = hash(x, y, 78),
          b = hash(x, y, 79),
          l = 0.55 + 0.65 * hash(x, y, 80);
        c.beginPath();
        for (let k = 0; k < (hr > 0.93 ? 2 : 1); k++) {
          const X = px + (0.12 + a * 0.3 + k * 0.16) * z,
            Y = py + (0.25 + b * 0.5 + k * 0.13) * z,
            L = l * (1 - 0.35 * k) * 0.5 * z;
          c.moveTo(X, Y);
          c.quadraticCurveTo(X + L * 0.45, Y - 0.1 * z, X + L, Y);
        }
        c.stroke();
      }
      if (T.kind === 'w' && !T.snow) {
        c.globalAlpha = 0.55;
        c.fillStyle = mixX(PC.w.bu[1], T.lit || th.lit, 0.2);
        for (let k = 0; k < 3; k++) {
          const a = hash(x, y, 300 + k),
            b = hash(x, y, 310 + k);
          c.beginPath();
          c.arc(px + a * z, py + b * z, z * 0.025, 0, 7);
          c.fill();
        }
        if (
          hash(x, y, 320) > 0.72 &&
          waterF(x + 0.25 + hash(x, y, 321) * 0.5, y + 0.25 + hash(x, y, 322) * 0.5) > 0.66
        ) {
          const lx = px + (0.25 + hash(x, y, 321) * 0.5) * z,
            ly = py + (0.25 + hash(x, y, 322) * 0.5) * z,
            lr = z * 0.13;
          c.globalAlpha = 0.9;
          c.fillStyle = mixX(PC.w.bu[0], PC.w.bu[1], 0.4);
          c.beginPath();
          c.arc(lx, ly, lr, 0.35, 6.0);
          c.lineTo(lx, ly);
          c.closePath();
          c.fill();
          c.strokeStyle = mixH(PC.w.tr[0], th.ink, 0.4);
          c.lineWidth = Math.max(1, z * 0.02);
          c.stroke();
          c.strokeStyle = th.sw;
        }
      }
    }
  c.restore();
  drawShore(c, z, ox, oy, x0, y0, x1, y1);
  // footpaths, then the ground cover they cleared, litter, rocks in undergrowth, tree roots (with canopies hidden), and undergrowth over them all
  const noCan = G.notrees || $('#ncn').checked;
  drawRoads(c, z, ox, oy, x0, y0, x1, y1);
  drawTrails(c, z, ox, oy);
  coverCut(c, z, ox, oy, L => drawCover(L, z, ox, oy, x0, y0, x1, y1));
  drawClutter(c, z, ox, oy, x0, y0, x1, y1);
  drawProps(c, z, ox, oy, x0, y0, x1, y1, 'urocks');
  if (noCan) natTrunks(c, z, ox, oy, x0, y0, x1, y1, 'r');
  drawBrush(c, z, ox, oy, x0, y0, x1, y1);
  // cliffs (fixed jaggedness 0.5, smoothing 3, light top rocks, height tint 0.6)
  const sg = cliffSegs(x0, y0, x1, y1),
    cbc = bd => mixH(th.cl, th.cl2, (0.36 * (3 - bd)) / 3);
  if ($('#ssk').checked) slopeMarks(c, z, ox, oy, x0, y0, x1, y1); // ledges first: cliffs drawn over them win wherever they meet
  drawCliffGeo(c, z, ox, oy, x0, y0, x1, y1, cliffGeo(0.5, 3, LX, LY, sun().key, 0.15), cbc);
  drawBuilt(c, z, ox, oy, x0, y0, x1, y1);
  woBase(c, z, ox, oy, x0, y0, x1, y1);
  waterCliffs(c, z, ox, oy, sg);
  if (G.on && G.ly === 'u') drawGrid(c, z, ox, oy, x0, y0, x1, y1, G);
  if (!G.noshadow) drawShadows(c, z, ox, oy, x0, y0, x1, y1);
  if (G.on && (G.ly || 'a') === 'a') drawGrid(c, z, ox, oy, x0, y0, x1, y1, G);
  // with canopies hidden (Look option, or the VTT ground layer) trees show as trunks and roots: the roots under the undergrowth above, the trunks here; their shadows stay
  drawProps(c, z, ox, oy, x0, y0, x1, y1, 'notrees');
  if (noCan) natTrunks(c, z, ox, oy, x0, y0, x1, y1, 'd');
  drawWalls(c, z, ox, oy, x0, y0, x1, y1);
  woTop(c, z, ox, oy);
  drawRoofs(c, z, ox, oy, x0, y0, x1, y1, G);
  if (!noCan) drawProps(c, z, ox, oy, x0, y0, x1, y1, 'trees'); // tree canopies overhang walls
  if (G.on && G.ly === 't') drawGrid(c, z, ox, oy, x0, y0, x1, y1, G);
  drawTorches(c, z, ox, oy, x0, y0, x1, y1);
  drawPaper(c, z, ox, oy, x0, y0, x1, y1);
  grade(c, z, ox, oy, x0, y0, x1, y1);
  drawGlow(c, z, ox, oy, x0, y0, x1, y1);
  if (!G.nowx) drawWeather(c, z, ox, oy, x0, y0, x1, y1);
  // Grayscale (Look ▸ Atmosphere): a grey fill in saturation mode keeps each pixel's lightness and drops its colour
  if (G.gray) {
    c.save();
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = '#808080';
    c.fillRect(ox + x0 * z, oy + y0 * z, (x1 - x0) * z, (y1 - y0) * z);
    c.restore();
  }
  return sg;
}
// Grid lines in one of five styles. Dashes are centred on each square's edge so corners stay open; hand-drawn lines waver slightly.
function drawGrid(c, z, ox, oy, x0, y0, x1, y1, G) {
  const st = G.st || 's',
    lw = G.w * Math.max(1, z / 35);
  c.save();
  c.globalAlpha = G.op;
  c.strokeStyle = G.col;
  c.fillStyle = G.col;
  c.lineWidth = lw;
  c.beginPath();
  const V = x => {
      c.moveTo(ox + x * z, oy + y0 * z);
      c.lineTo(ox + x * z, oy + y1 * z);
    },
    Hh = y => {
      c.moveTo(ox + x0 * z, oy + y * z);
      c.lineTo(ox + x1 * z, oy + y * z);
    };
  if (st === 'c') {
    const a = Math.max(2, z * 0.13);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const X = ox + x * z,
          Y = oy + y * z;
        c.moveTo(X - a, Y);
        c.lineTo(X + a, Y);
        c.moveTo(X, Y - a);
        c.lineTo(X, Y + a);
      }
    c.lineWidth = lw * 1.2;
    c.stroke();
  } else if (st === 'h') {
    const wob = (a, b, s) => (vn(a * 1.3, b * 1.3, s) - 0.5) * z * 0.05;
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const X = ox + x * z + wob(x, y, 2401),
          Y = oy + y * z;
        y === y0 ? c.moveTo(X, Y) : c.lineTo(X, Y);
      }
    }
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const X = ox + x * z,
          Y = oy + y * z + wob(x + 0.5, y, 2402);
        x === x0 ? c.moveTo(X, Y) : c.lineTo(X, Y);
      }
    }
    c.lineJoin = 'round';
    c.lineWidth = lw * 1.1;
    c.stroke();
  } else {
    if (st === 'd') {
      c.setLineDash([z * 0.55, z * 0.45]);
      c.lineDashOffset = -z * 0.225;
    } else if (st === 'o') {
      c.setLineDash([0.01, z / 4]);
      c.lineDashOffset = -z / 8;
      c.lineCap = 'round';
      c.lineWidth = lw * 1.8;
    }
    for (let x = x0; x <= x1; x++) V(x);
    for (let y = y0; y <= y1; y++) Hh(y);
    c.stroke();
  }
  c.restore();
}
const gridOpts = () => ({
  on: $('#gon').checked,
  op: +$('#gop').value,
  col: $('#gcol').value,
  w: +$('#gth').value,
  st: $('#gst').value,
  ly: $('#gly').value,
  gm: $('#gmo').value,
  dif: $('#dif').checked,
  gray: $('#gry').checked
});
let raf = 0,
  inval = 2,
  drect = null,
  mv = null,
  approx = false,
  settleT = 0;
const mc = [document.createElement('canvas'), document.createElement('canvas')];
const sched = () => {
  if (!raf)
    raf = requestAnimationFrame(() => {
      raf = 0;
      LIVE = true;
      try {
        paint();
      } finally {
        LIVE = false;
      }
    });
}; // (LIVE: see groundImg)
// render(): map data or look changed, redraw everything. renderView(): only pan/zoom changed. renderRect(): cells x0..x1,y0..y1 changed. renderOv(): only hover/selection overlays changed.
const render = () => {
    inval = 2;
    sched();
  },
  renderView = () => {
    if (inval < 1) inval = 1;
    sched();
  },
  renderOv = () => sched(),
  renderRect = (x0, y0, x1, y1) => {
    if (inval < 2)
      drect = drect
        ? [Math.min(drect[0], x0), Math.min(drect[1], y0), Math.max(drect[2], x1), Math.max(drect[3], y1)]
        : [x0, y0, x1, y1];
    sched();
  };
function drawPart(m, px0, py0, px1, py1, G) {
  px0 = Math.max(0, px0);
  py0 = Math.max(0, py0);
  px1 = Math.min(cw, px1);
  py1 = Math.min(ch, py1);
  if (px1 <= px0 || py1 <= py0) return;
  const z = view.z;
  m.save();
  m.setTransform(dpr, 0, 0, dpr, 0, 0);
  m.beginPath();
  m.rect(px0, py0, px1 - px0, py1 - py0);
  m.clip();
  m.fillStyle = '#1b1b1b';
  m.fillRect(px0, py0, px1 - px0, py1 - py0);
  const x0 = Math.max(0, Math.floor((px0 - view.x) / z) - 2),
    y0 = Math.max(0, Math.floor((py0 - view.y) / z) - 2),
    x1 = Math.min(W, Math.ceil((px1 - view.x) / z) + 2),
    y1 = Math.min(H, Math.ceil((py1 - view.y) / z) + 2);
  if (x1 > x0 && y1 > y0) draw(m, z, view.x, view.y, x0, y0, x1, y1, G);
  m.restore();
}
function paintMap() {
  for (const b of mc)
    if (b.width !== cv.width || b.height !== cv.height) {
      b.width = cv.width;
      b.height = cv.height;
      inval = 2;
    }
  const G = gridOpts(),
    Gq = {...G, notags: true};
  if (inval === 2 || !mv) {
    drawPart(mc[0].getContext('2d'), 0, 0, cw, ch, G);
    mv = {...view};
    approx = false;
    clearTimeout(settleT);
  } else {
    if (inval === 1 && (view.x !== mv.x || view.y !== mv.y || view.z !== mv.z)) {
      // Reuse the last frame: move/scale it into place, then draw only the newly exposed edges. A full sharp redraw follows once the view settles.
      const s = view.z / mv.z,
        dx = view.x - mv.x * s,
        dy = view.y - mv.y * s,
        m2 = mc[1].getContext('2d');
      m2.setTransform(1, 0, 0, 1, 0, 0);
      m2.fillStyle = '#1b1b1b';
      m2.fillRect(0, 0, cv.width, cv.height);
      m2.drawImage(mc[0], dx * dpr, dy * dpr, cv.width * s, cv.height * s);
      mc.reverse();
      const m = mc[0].getContext('2d'),
        gx0 = dx,
        gy0 = dy,
        gx1 = dx + cw * s,
        gy1 = dy + ch * s;
      drawPart(m, 0, 0, cw, gy0 + 1, Gq);
      drawPart(m, 0, gy1 - 1, cw, ch, Gq);
      drawPart(m, 0, gy0, gx0 + 1, gy1, Gq);
      drawPart(m, gx1 - 1, gy0, cw, gy1, Gq);
      mv = {...view};
      approx = true;
      clearTimeout(settleT);
      settleT = setTimeout(() => {
        if (approx) render();
      }, 160);
    }
    if (drect) {
      const z = view.z,
        M = 3,
        [a, b, c2, d] = drect;
      drawPart(
        mc[0].getContext('2d'),
        view.x + (a - M) * z,
        view.y + (b - M) * z,
        view.x + (c2 + 1 + M) * z,
        view.y + (d + 1 + M) * z,
        Gq
      );
    }
  }
  inval = 0;
  drect = null;
}
function preview(c) {
  const T = tool;
  if (T === 'prop' || T === 'stairs') return ghost(c);
  if (T === 'oedit' || ((T === 'road' || T === 'terrace') && OBP)) return obPrev(c);
  if (T === 'tshape') {
    if (hv.x < 0 || hv.y < 0 || hv.x >= W || hv.y >= H) return;
    const z = view.z,
      r = Math.max(0.35, +$('#bsz').value / 2) * z,
      X = view.x + hv.x * z,
      Y = view.y + hv.y * z;
    c.save();
    c.lineWidth = 2;
    c.setLineDash([5, 3]);
    c.strokeStyle = '#fff';
    c.beginPath();
    c.arc(X, Y, r, 0, 7);
    c.stroke();
    c.strokeStyle = '#000';
    c.lineDashOffset = 4;
    c.stroke();
    c.restore();
    return;
  }
  if (T === 'flight') {
    if (drag && FLP) return flightGhost(c);
    if (hv.x < 0 || hv.y < 0 || hv.x >= W || hv.y >= H) return;
    const z = view.z,
      n = +$('#bsz').value,
      o = (n - 1) >> 1,
      X = view.x + (Math.floor(hv.x) - o) * z,
      Y = view.y + (Math.floor(hv.y) - o) * z;
    c.save();
    c.setLineDash([5, 3]);
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.strokeRect(X, Y, n * z, n * z);
    c.strokeStyle = '#000';
    c.lineDashOffset = 4;
    c.strokeRect(X, Y, n * z, n * z);
    c.restore();
    return;
  }
  if (
    !['elev', 'raise', 'lower', 'smooth', 'terr', 'rough', 'erase', 'sel', 'biome'].includes(T) ||
    (T === 'sel' && $('#shp').value === 'r') ||
    hv.x < 0 ||
    hv.y < 0 ||
    hv.x >= W ||
    hv.y >= H
  )
    return;
  const z = view.z,
    F = isFill(),
    n = F ? 1 : +$('#bsz').value,
    o = (n - 1) >> 1,
    cx = Math.floor(hv.x) - o,
    cy = Math.floor(hv.y) - o,
    px = view.x + cx * z,
    py = view.y + cy * z,
    s = n * z;
  let tx = '';
  c.save();
  if (T === 'elev') {
    const f = elv() * 2.5;
    tx = (F ? 'Fill ' : '') + (f > 0 ? '+' : '') + f + ' ft';
  } else if (T === 'raise' || T === 'lower') tx = (T === 'raise' ? '+' : '−') + +$('#est').value * 2.5 + ' ft';
  else if (T === 'terr') tx = (F ? 'Fill ' : '') + $('#trr').selectedOptions[0].textContent;
  else if (T === 'rough') tx = rmv() ? '' : $('#rty').selectedOptions[0].textContent;
  else if (T === 'biome') tx = rmv() ? '' : $('#bsel').selectedOptions[0].textContent;
  if (tx && z < 22 && T !== 'elev' && T !== 'raise' && T !== 'lower') tx = '';
  c.setLineDash([5, 3]);
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.strokeRect(px, py, s, s);
  c.strokeStyle = '#000';
  c.lineDashOffset = 4;
  c.strokeRect(px, py, s, s);
  if (tx) {
    c.setLineDash([]);
    c.font = `bold ${Math.max(11, Math.min(16, z * 0.45))}px system-ui,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(0,0,0,.7)';
    c.strokeText(tx, px + s / 2, py + s / 2);
    c.fillStyle = '#fff';
    c.fillText(tx, px + s / 2, py + s / 2);
  }
  c.restore();
}
function paint() {
  WCD = true;
  PACE.fr++;
  sun();
  SUNH = true;
  try {
    paint0();
  } finally {
    WCD = SUNH = false;
  }
}
function paint0() {
  regUI();
  const c = cv.getContext('2d'),
    z = view.z;
  paintMap();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(mc[0], 0, 0);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (drag && isR() && cur) {
    const sh = tool === 'ramp' ? 'ramp' : SHP(),
      f = Math.floor;
    c.save();
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 2;
    if (sh === 'l' || sh === 'ramp') {
      c.beginPath();
      c.moveTo(view.x + (f(start.x) + 0.5) * z, view.y + (f(start.y) + 0.5) * z);
      c.lineTo(view.x + (f(cur.x) + 0.5) * z, view.y + (f(cur.y) + 0.5) * z);
      c.lineCap = 'butt';
      c.lineWidth = Math.max(2, z * +$('#bsz').value);
      c.globalAlpha = 0.35;
      c.stroke();
    } else {
      const a = rectOf(),
        X = view.x + a[0] * z,
        Y = view.y + a[1] * z,
        w = (a[2] - a[0] + 1) * z,
        h = (a[3] - a[1] + 1) * z;
      if (sh === 'o') {
        c.beginPath();
        c.ellipse(X + w / 2, Y + h / 2, w / 2, h / 2, 0, 0, 7);
        c.stroke();
      } else c.strokeRect(X, Y, w, h);
    }
    c.restore();
  }
  if (rmask) {
    c.save();
    c.fillStyle = 'rgba(255,210,74,.28)';
    const z2 = view.z;
    for (let y = Math.max(0, Math.floor(-view.y / z2)); y < Math.min(H, Math.ceil((ch - view.y) / z2)); y++)
      for (let x = Math.max(0, Math.floor(-view.x / z2)); x < Math.min(W, Math.ceil((cw - view.x) / z2)); x++)
        if (rmask[y * W + x]) c.fillRect(view.x + x * z2, view.y + y * z2, z2 + 0.5, z2 + 0.5);
    c.restore();
  } else if (reg) {
    c.save();
    c.setLineDash([6, 4]);
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 2;
    c.strokeRect(view.x + reg[0] * z, view.y + reg[1] * z, (reg[2] - reg[0] + 1) * z, (reg[3] - reg[1] + 1) * z);
    c.restore();
  }
  if (tool === 'pedit') {
    if (!pinch) peditPrev(c);
  } else if (BT.has(tool)) {
    if (!pinch) bPrev(c);
  } else if (hv && !pan && !pinch) {
    preview(c);
    if (tool === 'paste' && CLIP) pastePrev(c);
  }
}
const rectOf = () => {
  const f = Math.floor;
  return [
    Math.min(f(start.x), f(cur.x)),
    Math.min(f(start.y), f(cur.y)),
    Math.max(f(start.x), f(cur.x)),
    Math.max(f(start.y), f(cur.y))
  ];
};
