// ===== Natural placement =====
// Sprite pool: props share pre-drawn images by species, size (to 0.1) and one of 16 variants, so a forest needs a few hundred images, not thousands.
const pvar = p => {
  const vi = (p.sd >>> 0) % 16,
    sq = Math.max(0.1, Math.round(p.s * 10) / 10);
  return {vi, sq, q: {...p, s: sq, sd: 1 + vi * 7919}};
};
const propR = p =>
  isCamp(p)
    ? campR(p)
    : isFurn(p)
      ? furnR(p)
      : p.t === 't'
        ? p.s * TRF
        : p.t === 'b'
          ? p.s * 0.36
          : p.t === 'r'
            ? p.s * 0.24
            : p.t === 'k'
              ? p.s * 0.5
              : p.t === 'h'
                ? p.s * 0.36
                : p.t === 's'
                  ? p.s * 0.26
                  : 0.3;
// Squares next to a drop of 7.5 ft or more or next to water (trees keep back from cliff lips, faces and banks).
function cliffNear() {
  const {e, t} = S,
    m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (Math.abs(e[j] - e[i]) >= CLF || t[j] === WATER) {
            m[i] = 1;
            dy = 2;
            break;
          }
        }
    }
  return m;
}
// Trees (living or dead) within R squares of a point
const treesNear = (x, y, R) => {
  let n = 0;
  for (const p of PR)
    if (
      (p.t === 't' || p.t === 'k') &&
      Math.abs(p.x - x) < R &&
      Math.abs(p.y - y) < R &&
      Math.hypot(p.x - x, p.y - y) < R
    )
      n++;
  return n;
};
// Trees in groves with soft edges of bushes and young trees, Poisson-disc spacing so canopies overlap a little but never stack,
// boulders on stone and rough ground, a few dead trees, stumps and fallen logs, and logs bridging narrow water.
function groves(RG, sd, am, sc) {
  let q = 0;
  const r = () => hash(sd, q++, 23),
    {e, t} = S,
    rw = RG[2] - RG[0] + 1,
    rh = RG[3] - RG[1] + 1,
    cn = cliffNear(),
    B = new Map(),
    bk = (x, y) => ((y / 2) | 0) * 4096 + ((x / 2) | 0),
    add = p => {
      const k = bk(p.x, p.y);
      let l = B.get(k);
      if (!l) {
        l = [];
        B.set(k, l);
      }
      l.push(p);
    },
    clear = (x, y, R, ty) => {
      for (let by = (((y - R - 3) / 2) | 0) - 1; by <= (((y + R + 3) / 2) | 0); by++)
        for (let bx = (((x - R - 3) / 2) | 0) - 1; bx <= (((x + R + 3) / 2) | 0); bx++) {
          const l = B.get(by * 4096 + bx);
          if (l)
            for (const o of l) {
              const f = ty === 't' && o.t === 't' ? 0.7 : 0.95;
              if (Math.hypot(o.x - x, o.y - y) < (R + o.R) * f) return false;
            }
        }
      return true;
    },
    V = (x, y) =>
      vn(x / (sc * 1.3), y / (sc * 1.3), sd + 11) * 0.7 + vn(x / (sc * 0.45), y / (sc * 0.45), sd + 12) * 0.3,
    thr = 0.69 - 0.032 * am,
    land = (x, y) => {
      const i = (y | 0) * W + (x | 0);
      return x >= 0 && y >= 0 && x < W && y < H && t[i] < WATER && !S.f[i];
    };
  for (const p of PR) add({x: p.x, y: p.y, R: propR(p), t: p.t});
  // generated homes stay clear of canopies and props; footpaths stay clear of trunks
  const KM = new Uint8Array(W * H);
  for (const i of GEN.keep || []) KM[i] = 1;
  for (let i = 0; i < W * H; i++) if (S.c[i] & C_PATH) KM[i] |= 2;
  const gap = (x, y, m) => {
      let d = 9;
      const X0 = Math.floor(x - 3),
        X1 = Math.floor(x + 3),
        Y0 = Math.floor(y - 3),
        Y1 = Math.floor(y + 3);
      for (let Y = Math.max(0, Y0); Y <= Math.min(H - 1, Y1); Y++)
        for (let X = Math.max(0, X0); X <= Math.min(W - 1, X1); X++) {
          if (!(KM[Y * W + X] & m)) continue;
          const dx = Math.max(X - x, 0, x - X - 1),
            dy = Math.max(Y - y, 0, y - Y - 1),
            q = Math.hypot(dx, dy);
          if (q < d) d = q;
        }
      return d;
    },
    roomFor = (x, y, R, ty) =>
      gap(x, y, 1) >= (ty === 't' || ty === 'k' ? R * 0.95 + 0.15 : R + 0.1) &&
      gap(x, y, 2) >= (ty === 't' ? R * 0.45 : R * 0.8);
  const put = p => {
    p.R = propR(p);
    add(p);
    const o = {...p};
    delete o.R;
    PR.push(o);
  };
  for (let k = 0, N = Math.round(rw * rh * (0.6 + am * 0.22)); k < N; k++) {
    const x = RG[0] + r() * rw,
      y = RG[1] + r() * rh,
      i = (y | 0) * W + (x | 0);
    if (S.l[i] || !inReg(x | 0, y | 0) || t[i] >= WATER || S.f[i]) continue;
    const v = V(x, y),
      u = r();
    let ty = null,
      s = 1;
    if (v > thr && t[i] === GRASS && !cn[i]) {
      ty = u < 0.07 ? 'b' : 't';
      s = ty === 't' ? 0.8 + 0.7 * r() : 0.8 + 0.5 * r();
    } else if (v > thr - 0.07 && t[i] <= DIRT && !cn[i]) {
      ty = u < 0.32 ? 'b' : u < 0.6 && t[i] === GRASS ? 't' : null;
      s = ty === 't' ? 0.55 + 0.35 * r() : 0.6 + 0.5 * r();
    } else {
      if ((t[i] === STONE || S.r[i] === R_ROCKS) && u < 0.16) {
        ty = 'r';
        s = 0.55 + 0.8 * r();
      } else if (t[i] <= DIRT && u < 0.0005 * am) {
        ty = 'k';
        s = 0.8 + 0.5 * r();
      } else if (t[i] <= DIRT && u < 0.0009 * am) {
        ty = 's';
        s = 0.8 + 0.4 * r();
      } else if (t[i] <= DIRT && u < 0.0013 * am) {
        ty = 'h';
        s = 0.7 + 0.5 * r();
      } else if (u < 0.0018 * am) {
        ty = 'r';
        s = 0.5 + 0.6 * r();
      }
    }
    if (!ty) continue;
    const R = propR({t: ty, s});
    if (!roomFor(x, y, R, ty) || !clear(x, y, R, ty)) continue;
    put({x, y, t: ty, s, sd: (r() * 1e6) | 0, g: 1});
  }
  // fallen logs: fewer than before, and only in or right beside a stand of trees (at least four trunks within 4 squares)
  for (let k = 0, n = Math.round(((rw * rh) / 2800) * am); k < n * 8 && n > 0; k++) {
    const x = RG[0] + r() * rw,
      y = RG[1] + r() * rh,
      a = r() * 6.283,
      L = 1.6 + 1.6 * r(),
      x1 = x + Math.cos(a) * L,
      y1 = y + Math.sin(a) * L;
    if (
      V(x, y) < thr - 0.06 ||
      !land(x, y) ||
      !land(x1, y1) ||
      treesNear((x + x1) / 2, (y + y1) / 2, 4) < 4 ||
      cn[(y | 0) * W + (x | 0)] ||
      !inReg(x | 0, y | 0) ||
      !inReg(x1 | 0, y1 | 0)
    )
      continue;
    const mx = (x + x1) / 2,
      my = (y + y1) / 2;
    if (
      !clear(mx, my, L * 0.35, 'l') ||
      !roomFor(x, y, 0.75, 'l') ||
      !roomFor(mx, my, 0.75, 'l') ||
      !roomFor(x1, y1, 0.75, 'l')
    )
      continue;
    put({x, y, x1, y1, t: 'l', s: 0.85 + 0.4 * r(), sd: (r() * 1e6) | 0, g: 1});
    if (--n <= 0) break;
  }
  // logs bridging water 1 to 3 squares wide, between banks of similar height
  const cand = [],
    wt = (x, y) => x >= 0 && y >= 0 && x < W && y < H && t[y * W + x] === WATER;
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) {
      if (!wt(x, y)) continue;
      if (land(x - 1, y) && !wt(x - 1, y)) {
        let L = 0;
        while (wt(x + L, y) && L < 4) L++;
        if (L <= 3 && land(x + L, y) && Math.abs(e[y * W + x - 1] - e[y * W + x + L]) <= 2)
          cand.push([x - 0.35, y + 0.5, x + L + 0.35, y + 0.5]);
      }
      if (land(x, y - 1) && !wt(x, y - 1)) {
        let L = 0;
        while (wt(x, y + L) && L < 4) L++;
        if (L <= 3 && land(x, y + L) && Math.abs(e[(y - 1) * W + x] - e[(y + L) * W + x]) <= 2)
          cand.push([x + 0.5, y - 0.35, x + 0.5, y + L + 0.35]);
      }
    }
  const br = [];
  for (
    let k = 0, m = r() < 0.6 ? Math.max(1, Math.round(am / 4)) : 0;
    k < cand.length * 2 && br.length < m && cand.length;
    k++
  ) {
    const c = cand[Math.floor(r() * cand.length)];
    if (
      br.some(b => Math.hypot(b[0] - c[0], b[1] - c[1]) < 8) ||
      treesNear(c[0], c[1], 4) + treesNear(c[2], c[3], 4) < 3
    )
      continue;
    const sk = (r() - 0.5) * 0.6,
      hz = c[1] === c[3],
      q2 = hz ? [c[0], c[1] - sk, c[2], c[3] + sk] : [c[0] - sk, c[1], c[2] + sk, c[3]];
    br.push(q2);
    put({x: q2[0], y: q2[1], x1: q2[2], y1: q2[3], t: 'l', s: 1.15 + 0.25 * r(), sd: (r() * 1e6) | 0, g: 1});
  }
}
