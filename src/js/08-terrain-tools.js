function caveMap2(RG, sd, am, sc) {
  const w = RG[2] - RG[0] + 1,
    h = RG[3] - RG[1] + 1,
    a = new Uint8Array(w * h).fill(1);
  let q = 0;
  const r = () => hash(sd, q++, 7),
    dig = (x, y) => {
      if (x >= 1 && y >= 1 && x < w - 1 && y < h - 1) a[y * w + x] = 0;
    };
  const nR = Math.max(3, Math.round((w * h) / (260 - 16 * am))),
    rs = [];
  for (let k = 0; k < nR; k++) {
    const rr = Math.max(1.5, Math.min((2 + r() * 3.5) * (sc / 12) + 1, (Math.min(w, h) - 6) / 2)),
      cx = Math.round(rr + 2 + r() * Math.max(0, w - 2 * rr - 5)),
      cy = Math.round(rr + 2 + r() * Math.max(0, h - 2 * rr - 5)),
      ph = r() * 50;
    for (let y = Math.floor(cy - rr * 1.4); y <= cy + rr * 1.4; y++)
      for (let x = Math.floor(cx - rr * 1.4); x <= cx + rr * 1.4; x++)
        if (Math.hypot(x - cx, y - cy) < rr * (0.75 + 0.5 * vn((x + RG[0]) * 0.35 + ph, (y + RG[1]) * 0.35, sd + 9)))
          dig(x, y);
    rs.push([cx, cy, rr]);
  }
  const tun = (x0, y0, x1, y1, tw) => {
    let x = x0,
      y = y0,
      n = 0;
    while ((x !== x1 || y !== y1) && n++ < 4 * (w + h)) {
      const dx = x1 - x,
        dy = y1 - y;
      let mx = 0,
        my = 0;
      if (r() < 0.22) {
        if (r() < 0.5) mx = r() < 0.5 ? 1 : -1;
        else my = r() < 0.5 ? 1 : -1;
      } else if (Math.abs(dx) * r() > Math.abs(dy) * r()) mx = Math.sign(dx);
      else my = Math.sign(dy);
      x = cl(x + mx, 1, w - 2);
      y = cl(y + my, 1, h - 2);
      dig(x, y);
      if (tw > 1) {
        dig(x + 1, y);
        dig(x, y + 1);
        dig(x + 1, y + 1);
      }
    }
  };
  rs.sort((p, s) => p[0] - s[0]);
  for (let k = 1; k < rs.length; k++) {
    let b = 0,
      bd = 1e9;
    for (let j = 0; j < k; j++) {
      const d = Math.hypot(rs[j][0] - rs[k][0], rs[j][1] - rs[k][1]);
      if (d < bd) {
        bd = d;
        b = j;
      }
    }
    tun(rs[k][0], rs[k][1], rs[b][0], rs[b][1], r() < 0.3 ? 2 : 1);
  }
  for (let k = 0, m = Math.round(rs.length * 0.3); k < m; k++) {
    const i = Math.floor(r() * rs.length),
      j = Math.floor(r() * rs.length);
    if (i !== j) tun(rs[i][0], rs[i][1], rs[j][0], rs[j][1], 1);
  }
  for (const [cx, cy, rr] of rs)
    if (rr > 3)
      for (let k = 0; k < 2; k++) {
        const ang = r() * 6.283,
          px = Math.round(cx + Math.cos(ang) * rr * 0.5),
          py = Math.round(cy + Math.sin(ang) * rr * 0.5);
        let ok = px > 1 && py > 1 && px < w - 2 && py < h - 2;
        for (let dy = -1; dy <= 1 && ok; dy++)
          for (let dx = -1; dx <= 1; dx++) if (a[(py + dy) * w + px + dx]) ok = false;
        if (ok) a[py * w + px] = 1;
      }
  return a;
}
function mountRamps(sd) {
  const e = S.e,
    n = e.slice();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (S.l[i] || !inReg(x, y)) continue;
      let s = 0,
        c = 0;
      const v = e[i];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const u = e[ny * W + nx];
          if (Math.abs(u - v) <= 3) {
            const w = dx || dy ? 1 : 2;
            s += u * w;
            c += w;
          }
        }
      n[i] = Math.round(s / c);
    }
  e.set(n);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (S.l[i] || !inReg(x, y)) continue;
      for (const [dx, dy] of D) {
        const j = (y + dy) * W + x + dx,
          drop = e[i] - e[j];
        if (drop < 3 || S.l[j] || !inReg(x + dx, y + dy) || hash(x * 3 + dx, y * 5 + dy, sd + 501) > 0.05) continue;
        const L = Math.max(3, drop),
          top = e[i];
        for (let k = 1; k <= L; k++)
          for (let o = 0; o < 2; o++) {
            const px = x + dx * k + (dy ? o : 0),
              py = y + dy * k + (dx ? o : 0);
            if (px < 0 || py < 0 || px >= W || py >= H || !inReg(px, py)) continue;
            const p = py * W + px;
            if (S.l[p]) continue;
            const v = Math.round(top - (drop * k) / L);
            if (e[p] < v) e[p] = v;
          }
      }
    }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!S.l[y * W + x] && inReg(x, y)) S.k[y * W + x] = 1;
}
function blurE(N) {
  let f = Float32Array.from(S.e);
  for (let it = 0; it < N; it++) {
    const a = new Float32Array(W * H),
      b = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        a[y * W + x] = (f[y * W + Math.max(0, x - 1)] + 2 * f[y * W + x] + f[y * W + Math.min(W - 1, x + 1)]) / 4;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        b[y * W + x] = (a[Math.max(0, y - 1) * W + x] + 2 * a[y * W + x] + a[Math.min(H - 1, y + 1) * W + x]) / 4;
    f = b;
  }
  return f;
}
function contourData() {
  const IV = +$('#cti').value || 2,
    N = 2 + Math.round(+$('#sty').value * 4),
    key = ehash() + ':' + W + 'x' + H + ':' + IV + ':' + N,
    F = contourData;
  if (F.k === key || (PAINT && F.v && F.w === W && F.h === H)) return F.v;
  const f = blurE(N),
    SB = Math.max(2, Math.min(4, Math.floor(500 / Math.max(W, H)))),
    GW = W * SB + 1,
    GH = H * SB + 1,
    g = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) {
    const gy = Math.min(H - 1, Math.max(0, j / SB - 0.5)),
      y0 = Math.min(H - 2, gy | 0),
      fy = gy - y0;
    for (let i = 0; i < GW; i++) {
      const gx = Math.min(W - 1, Math.max(0, i / SB - 0.5)),
        x0 = Math.min(W - 2, gx | 0),
        fx = gx - x0,
        q = y0 * W + x0;
      g[j * GW + i] = (f[q] * (1 - fx) + f[q + 1] * fx) * (1 - fy) + (f[q + W] * (1 - fx) + f[q + W + 1] * fx) * fy;
    }
  }
  let mn = 1e9,
    mx = -1e9;
  for (let i = 0; i < f.length; i++) {
    if (f[i] < mn) mn = f[i];
    if (f[i] > mx) mx = f[i];
  }
  const out = [],
    placed = [];
  for (let lv = Math.ceil((mn + 0.5) / IV) * IV; lv - 0.5 < mx; lv += IV) {
    const s = lv - 0.5,
      segs = [],
      nb = new Map(),
      add = (id, si) => {
        const a = nb.get(id);
        if (a) a.push(si);
        else nb.set(id, [si]);
      };
    for (let j = 0; j < GH - 1; j++)
      for (let i = 0; i < GW - 1; i++) {
        const a = g[j * GW + i],
          b = g[j * GW + i + 1],
          c = g[(j + 1) * GW + i + 1],
          d = g[(j + 1) * GW + i],
          k = (a > s ? 1 : 0) | (b > s ? 2 : 0) | (c > s ? 4 : 0) | (d > s ? 8 : 0);
        if (k === 0 || k === 15) continue;
        const ip = (p, q) => (s - p) / (q - p),
          T = [(i + ip(a, b)) / SB, j / SB, (j * GW + i) * 2],
          R = [(i + 1) / SB, (j + ip(b, c)) / SB, (j * GW + i + 1) * 2 + 1],
          B = [(i + ip(d, c)) / SB, (j + 1) / SB, ((j + 1) * GW + i) * 2],
          L = [i / SB, (j + ip(a, d)) / SB, (j * GW + i) * 2 + 1],
          tb = {
            1: [[L, T]],
            2: [[T, R]],
            3: [[L, R]],
            4: [[R, B]],
            5: [
              [L, T],
              [R, B]
            ],
            6: [[T, B]],
            7: [[L, B]],
            8: [[L, B]],
            9: [[T, B]],
            10: [
              [T, R],
              [L, B]
            ],
            11: [[R, B]],
            12: [[L, R]],
            13: [[T, R]],
            14: [[L, T]]
          }[k];
        for (const [p, q] of tb) {
          const si = segs.length;
          segs.push({a: p[2], b: q[2], pa: [p[0], p[1]], pb: [q[0], q[1]]});
          add(p[2], si);
          add(q[2], si);
        }
      }
    const used = new Uint8Array(segs.length);
    for (let si = 0; si < segs.length; si++) {
      if (used[si]) continue;
      used[si] = 1;
      const sg0 = segs[si],
        pts = [sg0.pa, sg0.pb],
        ea = sg0.a;
      let cur = sg0.b,
        closed = false;
      for (;;) {
        const cand = (nb.get(cur) || []).find(k => !used[k]);
        if (cand === undefined) break;
        used[cand] = 1;
        const sg = segs[cand];
        if (sg.a === cur) {
          pts.push(sg.pb);
          cur = sg.b;
        } else {
          pts.push(sg.pa);
          cur = sg.a;
        }
      }
      if (cur === ea) closed = true;
      else {
        cur = ea;
        for (;;) {
          const cand = (nb.get(cur) || []).find(k => !used[k]);
          if (cand === undefined) break;
          used[cand] = 1;
          const sg = segs[cand];
          if (sg.a === cur) {
            pts.unshift(sg.pb);
            cur = sg.b;
          } else {
            pts.unshift(sg.pa);
            cur = sg.a;
          }
        }
      }
      let bx0 = 1e9,
        by0 = 1e9,
        bx1 = -1e9,
        by1 = -1e9;
      const cum = [0];
      for (let q = 0; q < pts.length; q++) {
        const [x, y] = pts[q];
        if (x < bx0) bx0 = x;
        if (x > bx1) bx1 = x;
        if (y < by0) by0 = y;
        if (y > by1) by1 = y;
        if (q) cum.push(cum[q - 1] + Math.hypot(x - pts[q - 1][0], y - pts[q - 1][1]));
      }
      const Ln = cum[cum.length - 1],
        at = d => {
          d = Math.max(0, Math.min(Ln, d));
          let q = 1;
          while (q < cum.length - 1 && cum[q] < d) q++;
          const t = (d - cum[q - 1]) / (cum[q] - cum[q - 1] || 1);
          return [pts[q - 1][0] + (pts[q][0] - pts[q - 1][0]) * t, pts[q - 1][1] + (pts[q][1] - pts[q - 1][1]) * t];
        },
        labels = [];
      if (Ln >= 4) {
        const nl = Math.max(1, Math.floor(Ln / 11));
        for (let m = 0; m < nl; m++) {
          const d = ((m + 0.5) * Ln) / nl,
            [x, y] = at(d),
            p1 = at(d - 0.7),
            p2 = at(d + 0.7);
          let an = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
          if (an > Math.PI / 2) an -= Math.PI;
          if (an < -Math.PI / 2) an += Math.PI;
          if (x < 0.6 || y < 0.6 || x > W - 0.6 || y > H - 0.6) continue;
          if (placed.some(q => Math.hypot(q[0] - x, q[1] - y) < 1.7)) continue;
          placed.push([x, y]);
          labels.push([x, y, an]);
        }
      }
      out.push({lv, txt: lv * 2.5 + ' ft', major: lv % (IV * 4) === 0, pts, closed, bb: [bx0, by0, bx1, by1], labels});
    }
  }
  F.k = key;
  F.v = out;
  F.w = W;
  F.h = H;
  return out;
}
function drawContours(c, z, ox, oy, x0, y0, x1, y1) {
  const D = contourData(),
    pn = new Path2D(),
    pi = new Path2D(),
    vis = p => !(p.bb[2] < x0 - 1 || p.bb[3] < y0 - 1 || p.bb[0] > x1 + 1 || p.bb[1] > y1 + 1);
  for (const p of D) {
    if (!vis(p)) continue;
    const Pa = p.major ? pi : pn;
    p.pts.forEach(([x, y], i) => (i ? Pa.lineTo(ox + x * z, oy + y * z) : Pa.moveTo(ox + x * z, oy + y * z)));
    if (p.closed) Pa.closePath();
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = Math.max(1, z * 0.03);
  c.strokeStyle = th.cl2;
  c.globalAlpha = 0.6;
  c.stroke(pn);
  c.lineWidth = Math.max(1.5, z * 0.06);
  c.strokeStyle = th.cl;
  c.globalAlpha = 0.7;
  c.stroke(pi);
  if (z >= 14) {
    c.font = `600 ${Math.max(8, Math.min(13, z * 0.24))}px system-ui,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 3;
    for (const p of D) {
      if (!vis(p)) continue;
      for (const [x, y, an] of p.labels) {
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        c.save();
        c.translate(ox + x * z, oy + y * z);
        c.rotate(an);
        c.globalAlpha = 0.55;
        c.strokeStyle = '#fff';
        c.strokeText(p.txt, 0, 0);
        c.globalAlpha = 0.85;
        c.fillStyle = th.cl;
        c.fillText(p.txt, 0, 0);
        c.restore();
      }
    }
  }
  c.restore();
}
function riverMap(RG, sd, am) {
  const m = new Uint8Array(W * H),
    e = S.e;
  let q = 0;
  const r = () => hash(sd, q++, 17),
    cells = [];
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) if (!S.l[y * W + x] && inReg(x, y)) cells.push([x, y]);
  if (!cells.length) return m;
  let sx = cells[0][0],
    sy = cells[0][1],
    bv = -99;
  for (let k = 0; k < 60; k++) {
    const [x, y] = cells[Math.floor(r() * cells.length)],
      v = e[y * W + x] + r() * 0.9;
    if (v > bv) {
      bv = v;
      sx = x;
      sy = y;
    }
  }
  const mx = RG[0] + RG[2] - sx,
    my = RG[1] + RG[3] - sy,
    tgt = [cl(sx + (mx - sx) * 1.6, RG[0], RG[2]), cl(sy + (my - sy) * 1.6, RG[1], RG[3])],
    path = [],
    seen = new Set(),
    lim = 3 * (RG[2] - RG[0] + RG[3] - RG[1] + 10);
  let x = sx,
    y = sy;
  for (let n = 0; n < lim; n++) {
    path.push([x, y]);
    seen.add(y * W + x);
    if (n > 3 && (x <= RG[0] || x >= RG[2] || y <= RG[1] || y >= RG[3])) break;
    if (n > 3 && S.t[y * W + x] === 3) break;
    let best = null,
      bs = 1e9;
    for (const [dx, dy] of D) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(ny * W + nx)) continue;
      const sc2 = e[ny * W + nx] + Math.hypot(nx - tgt[0], ny - tgt[1]) * 0.12 + r() * 0.45;
      if (sc2 < bs) {
        bs = sc2;
        best = [nx, ny];
      }
    }
    if (!best) break;
    x = best[0];
    y = best[1];
  }
  path.forEach(([px, py], k) => {
    const wr = (0.5 + am * 0.12) * (0.7 + (0.6 * k) / path.length);
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        if (Math.hypot(dx, dy) > wr) continue;
        const nx = px + dx,
          ny = py + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && inReg(nx, ny) && !S.l[ny * W + nx]) m[ny * W + nx] = 1;
      }
  });
  return m;
}
function paintMask(p) {
  const n = +$('#bsz').value,
    o = (n - 1) >> 1,
    cx = Math.floor(p.x),
    cy = Math.floor(p.y),
    v = rmv() ? 0 : 1;
  if (!rmask) {
    rmask = new Uint8Array(W * H);
    if (reg) for (let y = reg[1]; y <= reg[3]; y++) for (let x = reg[0]; x <= reg[2]; x++) rmask[y * W + x] = 1;
    reg = [0, 0, W - 1, H - 1];
  }
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      const x = cx + a - o,
        y = cy + b - o;
      if (x >= 0 && y >= 0 && x < W && y < H) rmask[y * W + x] = v;
    }
}
function fixReg() {
  let x0 = W,
    y0 = H,
    x1 = -1,
    y1 = -1;
  for (let i = 0; i < W * H; i++)
    if (rmask[i]) {
      const x = i % W,
        y = (i / W) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  if (x1 < 0) {
    reg = null;
    rmask = null;
  } else reg = [x0, y0, x1, y1];
}
function clearAdd(ty) {
  const bit = {rav: 4, scat: 8, rivr: 16, lake: 32, cave: 128, chasm: 256}[ty];
  if (ty === 'prp') PR = PR.filter(p => !(p.g && !p.o && !p.w && inReg(p.x | 0, p.y | 0)));
  else
    for (let i = 0; i < W * H; i++) {
      if (S.l[i] || !(S.g[i] & bit) || !inReg(i % W, (i / W) | 0)) continue;
      if (bit === 4) {
        S.e[i] = 0;
        if (S.t[i] === 2) S.t[i] = 0;
      } else if (bit === 128 || bit === 256) {
        S.e[i] = 0;
        S.t[i] = 0;
      } else if (bit === 8) S.r[i] = 0;
      else if (S.t[i] === 3) S.t[i] = 0;
      S.g[i] &= ~bit;
    }
}
function texture(c, z, ox, oy, x0, y0, x1, y1) {
  if (z < 8) return;
  const {t, b} = S,
    n = Math.max(1, Math.round((z < 14 ? 2 : z < 26 ? 4 : 6) * (0.4 + 1.5 * +$('#ptx').value))),
    NAT = true;
  const pass = (light, bk, T) => {
    const snow = T.snow,
      sand = T.kind === 'd';
    c.strokeStyle = light ? 'rgba(255,255,255,.22)' : `rgba(${T.sh},.24)`;
    const w1 = Math.max(1.2, z * 0.035),
      w2 = Math.max(0.8, z * 0.0175);
    // in blocks of 8 by 8 squares: one path over the whole map takes several times as long to stroke
    for (let Y0 = y0; Y0 < y1; Y0 += 8)
      for (let X0 = x0; X0 < x1; X0 += 8) {
        const gp = new Path2D();
        let any = 0;
        c.beginPath();
        for (let y = Y0; y < Math.min(y1, Y0 + 8); y++)
          for (let x = X0; x < Math.min(x1, X0 + 8); x++) {
            const tt = t[y * W + x];
            if (tt > 2 || b[y * W + x] !== bk) continue;
            any = 1;
            const px = ox + x * z,
              py = oy + y * z,
              o = light ? 20 : 0,
              nn = NAT ? Math.round(n * tdens(x, y, tt)) : n,
              nearW = NAT && wwAt(y * W + x);
            for (let k = 0; k < nn; k++) {
              const a = hash(x, y, 50 + k + o),
                b = hash(x, y, 80 + k + o),
                X = px + a * z,
                Y = py + b * z;
              if (nearW && waterF(x + a, y + b) > 0.45) continue;
              if (tt === 0 && !snow && !sand) {
                const L = z * (0.07 + hash(x, y, 120 + k) * 0.08),
                  dx = (hash(x, y, 140 + k) - 0.5) * z * 0.08;
                c.moveTo(X, Y);
                c.lineTo(X + dx * 0.55, Y - L * 0.55);
                gp.moveTo(X + dx * 0.55, Y - L * 0.55);
                gp.lineTo(X + dx, Y - L);
              } else if (tt === 0 && sand) {
                const L = z * 0.14;
                c.moveTo(X, Y);
                c.quadraticCurveTo(X + L * 0.5, Y - z * 0.04, X + L, Y);
              } else if (tt === 2) {
                if (k < 2) {
                  c.moveTo(X, Y);
                  c.lineTo(X + z * 0.1, Y + z * 0.16 * (a - 0.5));
                  if (!light) c.lineTo(X + z * 0.16, Y - z * 0.03);
                }
              } else {
                c.moveTo(X, Y);
                c.lineTo(X + 0.01, Y + 0.01);
              }
            }
          }
        if (any) {
          c.lineWidth = w1;
          c.stroke();
          c.lineWidth = w2;
          c.stroke(gp);
        }
      }
  };
  c.lineCap = 'round';
  for (const bk of new Set(b)) {
    const T = TB(bk);
    pass(false, bk, T);
    pass(true, bk, T);
  }
}
