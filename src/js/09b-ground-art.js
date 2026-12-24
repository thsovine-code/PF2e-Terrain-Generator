// ===== Ground art layer: where each ground (grass, dirt, stone × biome) shows, at 8 points a square =====
// The ground pass no longer works out terrain borders pixel by pixel. Instead a class map (GCM, 8x8 points per square) is
// baked once per change and both ground passes (CPU groundFill and the GPU shader) read it with the same small vote, so
// the two can't drift apart and borders cost nothing to draw. Each point holds one byte:
//   0..48   the ground of a nearby square, as an offset from the point's own square: (dy+3)*7+(dx+3) (24 = its own)
//   64..127 ground painted by hand: 64 + terrain*8 + biome
// Baked points come from the organic border logic (warped terrPick, 09-ground-cpu). Hand-painted ground (the Paint >
// Shape brush) lives in S.gm, a map of the same size holding terrain*8+biome+1 where painted and 0 elsewhere. The grid is
// worked out from it: a square takes the ground that covers most of it (unpainted points count as the square's own).
// When painting changes a square's ground, its unpainted points are filled with the old ground, so nothing else moves.
// A square's painting only shows while the grid still agrees, so repainting a square with the ordinary brushes, or a
// generator, quietly hands it back to the baked borders.
const GMR = 8;
// S.gm, dropped if the map has been resized since it was painted
function gmArr() {
  if (S.gm && S.gm.length !== W * GMR * H * GMR) S.gm = null;
  return S.gm;
}
let GMV = 0; // bumped on every hand-painting change, so cached ground images know to update
// the ground covering most of square i (terrain*8+biome), counting unpainted points as the square's own
function gmMaj(i) {
  const gm = gmArr(),
    own = S.t[i] * 8 + S.b[i];
  if (!gm) return own;
  const R = GMR,
    GW = W * R,
    x = i % W,
    y = (i / W) | 0,
    n = new Map();
  let any = false;
  for (let sy = 0; sy < R; sy++)
    for (let sx = 0; sx < R; sx++) {
      const v = gm[(y * R + sy) * GW + x * R + sx],
        k = v ? v - 1 : own;
      if (v) any = true;
      n.set(k, (n.get(k) || 0) + 1);
    }
  if (!any) return own;
  let best = own,
    bn = n.get(own) || 0;
  for (const [k, c] of n)
    if (c > bn) {
      bn = c;
      best = k;
    }
  return best;
}
function gmPainted(i) {
  const gm = gmArr();
  if (!gm) return false;
  const R = GMR,
    GW = W * R,
    x = i % W,
    y = (i / W) | 0;
  for (let sy = 0; sy < R; sy++) {
    const r = (y * R + sy) * GW + x * R;
    for (let sx = 0; sx < R; sx++) if (gm[r + sx]) return true;
  }
  return false;
}
// painting in square i shows: it has some, the square is open ground, and the grid still matches what covers most of it
const gmValid = i => S.t[i] <= STONE && gmPainted(i) && gmMaj(i) === S.t[i] * 8 + S.b[i];
const gWarpU = (u, v) =>
    u +
    vs(u * 0.22, v * 0.22, 401) * 1.1 +
    (vn(u * 1.3, v * 1.3, 406) - 0.5) * 0.32 +
    (vn(u * 2.8, v * 2.8, 402) - 0.5) * 0.12,
  gWarpV = (u, v) =>
    v +
    vs(u * 0.22, v * 0.22, 403) * 1.1 +
    (vn(u * 1.3, v * 1.3, 407) - 0.5) * 0.32 +
    (vn(u * 2.8, v * 2.8, 404) - 0.5) * 0.12;
function gcmBakeCell(o, i) {
  const R = GMR,
    GW = W * R,
    x = i % W,
    y = (i / W) | 0,
    G = o.gcm,
    gm = S.gm,
    au = o.gav[i],
    bk = o.nb[i],
    ei = S.e[i];
  for (let sy = 0; sy < R; sy++)
    for (let sx = 0; sx < R; sx++) {
      const q = (y * R + sy) * GW + x * R + sx;
      if (au && gm[q]) {
        G[q] = 63 + gm[q];
        continue;
      }
      if (!bk) {
        G[q] = 24;
        continue;
      }
      // painted squares never bleed into their neighbours: their edge is the painted one
      const u = x + (sx + 0.5) / R,
        v = y + (sy + 0.5) / R;
      let s = terrPick(gWarpU(u, v), gWarpV(u, v), i, ei);
      if (s !== i && o.gav[s]) s = i;
      G[q] = s === i ? 24 : (((s / W) | 0) - y + 3) * 7 + ((s % W) - x + 3);
    }
}
// Bring o.gcm up to date. prev: the grid the map was last baked from ({e,t,b,rc}), or null to bake everything. Squares whose
// inputs changed, and everything within three of them (borders reach that far), are baked again. Sets o.nw, the squares
// whose pixels consult the class map, and returns the box of squares whose class map changed ([x0,y0,x1,y1] or null).
function gcmUpdate(o, prev) {
  const R = GMR,
    n = W * H,
    gm = gmArr();
  let full = !prev || !o.gcm || o.gcm.length !== W * R * H * R || o.gw !== W || o.gh !== H;
  if (full) {
    o.gcm = new Uint8Array(W * R * H * R);
    o.gw = W;
    o.gh = H;
    o.gm0 = null;
  }
  if (full) {
    o.nb = new Uint8Array(n);
    o.gav = new Uint8Array(n);
  }
  const {nb, gav} = o;
  const dirty = new Uint8Array(n);
  let any = false;
  if (full) {
    dirty.fill(1);
    any = true;
  } else {
    const GW = W * R,
      g0 = o.gm0;
    for (let i = 0; i < n; i++) {
      let ch = prev.e[i] !== S.e[i] || prev.t[i] !== S.t[i] || prev.b[i] !== S.b[i] || prev.rc[i] !== (S.c[i] & C_ROAD);
      if (!ch && (gm || g0)) {
        const x = i % W,
          y = (i / W) | 0;
        for (let sy = 0; sy < R && !ch; sy++) {
          const r = (y * R + sy) * GW + x * R;
          for (let sx = 0; sx < R; sx++)
            if ((gm ? gm[r + sx] : 0) !== (g0 ? g0[r + sx] : 0)) {
              ch = true;
              break;
            }
        }
      }
      if (ch) {
        dirty[i] = 1;
        any = true;
      }
    }
  }
  if (!any) return null;
  // spread the change three squares (a border can be decided that far away)
  const bake = new Uint8Array(n);
  let x0 = W,
    y0 = H,
    x1 = -1,
    y1 = -1;
  for (let i = 0; i < n; i++)
    if (dirty[i]) {
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const X = x + dx,
            Y = y + dy;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          bake[Y * W + X] = 1;
          if (X < x0) x0 = X;
          if (X > x1) x1 = X;
          if (Y < y0) y0 = Y;
          if (Y > y1) y1 = Y;
        }
    }
  // (whether a square's own painting shows depends on that square alone; whether it borders another ground, on those within three)
  for (let i = 0; i < n; i++) if (dirty[i]) gav[i] = gm && gmValid(i) ? 1 : 0;
  for (let i = 0; i < n; i++) if (bake[i]) nb[i] = nwAt(i);
  for (let i = 0; i < n; i++) if (bake[i]) gcmBakeCell(o, i);
  o.gm0 = gm ? gm.slice() : null;
  gcmFlags(o, x0, y0, x1, y1);
  return [x0, y0, x1, y1];
}
// o.gcc: the ground (terrain*8+biome) at every class-map point, decoded once. o.nw: the squares whose pixels have to
// consult the class map, because some point within reach of the vote (two points beyond the square) shows another
// ground; everywhere else a pixel simply shows its own square. Works on the squares x0..x1, y0..y1 whose class map was baked again.
function gcmFlags(o, x0, y0, x1, y1) {
  const R = GMR,
    GW = W * R,
    GH = H * R,
    n = W * H,
    G = o.gcm,
    {t, b} = S;
  if (!o.gcc || o.gcc.length !== GW * GH) o.gcc = new Uint8Array(GW * GH);
  const C = o.gcc;
  for (let Y = y0 * R; Y < (y1 + 1) * R; Y++) {
    const hy = (Y / R) | 0;
    for (let X = x0 * R; X < (x1 + 1) * R; X++) {
      const q = Y * GW + X,
        v = G[q],
        hx = (X / R) | 0;
      if (v >= 64) C[q] = v - 64;
      else {
        const s = cl(hy + ((v / 7) | 0) - 3, 0, H - 1) * W + cl(hx + (v % 7) - 3, 0, W - 1);
        C[q] = t[s] * 8 + b[s];
      }
    }
  }
  if (!o.nw || o.nw.length !== n) o.nw = new Uint8Array(n);
  for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 1); y++)
    for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
      const i = y * W + x,
        own = t[i] * 8 + b[i];
      let f = 0;
      for (let Y = Math.max(0, y * R - 2); Y < Math.min(GH, y * R + R + 2) && !f; Y++) {
        const r = Y * GW;
        for (let X = Math.max(0, x * R - 2); X < Math.min(GW, x * R + R + 2); X++)
          if (C[r + X] !== own) {
            f = 1;
            break;
          }
      }
      o.nw[i] = f;
    }
}
// The ground shown at map point (u,v): the 4x4 nearest class-map points vote with cubic B-spline weights, and the ground
// with the most weight wins (ties: the point with the most weight). The smooth weights turn the 8-a-square class map into
// round, even borders at any zoom (reads o.gcc, decoded by gcmFlags). Sets GPK_A (terrain), GPK_B (biome) and GPK_S (the square the ground comes from, for
// its road flag). Keep in step with the GPU gcmPick.
let GPK_A = 0,
  GPK_B = 0,
  GPK_S = 0;
const GPKc = new Int32Array(16),
  GPKs = new Int32Array(16),
  GPKw = new Float32Array(16),
  GBX = new Float32Array(4),
  GBY = new Float32Array(4);
const bsp = (t, o) => {
  const t2 = t * t,
    t3 = t2 * t,
    m = 1 - t;
  o[0] = (m * m * m) / 6;
  o[1] = (3 * t3 - 6 * t2 + 4) / 6;
  o[2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6;
  o[3] = t3 / 6;
};
function gcmPick(o, u, v) {
  const R = GMR,
    GW = W * R,
    GH = H * R,
    G = o.gcm,
    C = o.gcc,
    gx = u * R - 0.5,
    gy = v * R - 0.5,
    fx = Math.floor(gx),
    fy = Math.floor(gy);
  bsp(gx - fx, GBX);
  bsp(gy - fy, GBY);
  for (let k = 0; k < 16; k++) {
    const q = cl(fy + (k >> 2) - 1, 0, GH - 1) * GW + cl(fx + (k & 3) - 1, 0, GW - 1);
    GPKs[k] = q;
    GPKc[k] = C[q];
    GPKw[k] = GBX[k & 3] * GBY[k >> 2];
  }
  // one ground all round (most pixels): no vote needed; the square is taken from the nearest point
  let one = true;
  for (let k = 1; k < 16; k++)
    if (GPKc[k] !== GPKc[0]) {
      one = false;
      break;
    }
  let best;
  if (one) best = (GBX[1] >= GBX[2] ? 1 : 2) + (GBY[1] >= GBY[2] ? 4 : 8);
  else {
    best = 5;
    let bs = -1;
    for (let k = 0; k < 16; k++) {
      let sc = 0;
      for (let m = 0; m < 16; m++) if (GPKc[m] === GPKc[k]) sc += GPKw[m];
      if (sc > bs + 1e-6 || (Math.abs(sc - bs) <= 1e-6 && GPKw[k] > GPKw[best])) {
        bs = sc;
        best = k;
      }
    }
  }
  // the square the winning point's ground comes from (for its road flag)
  const q = GPKs[best],
    gv = G[q],
    hx = ((q % GW) / R) | 0,
    hy = (((q / GW) | 0) / R) | 0;
  GPK_S = gv >= 64 ? hy * W + hx : cl(hy + ((gv / 7) | 0) - 3, 0, H - 1) * W + cl(hx + (gv % 7) - 3, 0, W - 1);
  GPK_A = GPKc[best] >> 3;
  GPK_B = GPKc[best] & 7;
}
// Paint > Shape: a round brush (diameter = brush size, in squares, centred on the pointer, not on a square) paints the
// chosen ground into S.gm on open ground. A square it touches takes whichever ground now covers most of it; when that
// changes the square's ground, the rest of the square is filled with what it was, so only the brushed part changes look.
// Remove clears all painting from the squares the brush touches, handing them back to the automatic borders.
function shapeStamp(p) {
  const R = GMR,
    GW = W * R,
    r = Math.max(0.35, +$('#bsz').value / 2),
    rm = rmv(),
    ty = +$('#trr').value;
  if (!rm && ty > 2) {
    flash('Shape paints open ground: grass, dirt or stone.');
    return;
  }
  if (!gmArr()) {
    if (rm) return;
    S.gm = new Uint8Array(W * R * H * R);
  }
  const gm = S.gm,
    x0 = Math.max(0, Math.floor((p.x - r) * R)),
    x1 = Math.min(GW - 1, Math.ceil((p.x + r) * R)),
    y0 = Math.max(0, Math.floor((p.y - r) * R)),
    y1 = Math.min(H * R - 1, Math.ceil((p.y + r) * R)),
    cells = new Set();
  for (let Y = y0; Y <= y1; Y++)
    for (let X = x0; X <= x1; X++) {
      const u = (X + 0.5) / R - p.x,
        v = (Y + 0.5) / R - p.y;
      if (u * u + v * v > r * r) continue;
      const i = ((Y / R) | 0) * W + ((X / R) | 0);
      if (S.t[i] > STONE || !inReg(i % W, (i / W) | 0)) continue;
      if (rm) {
        cells.add(i);
        continue;
      }
      const val = ty * 8 + S.b[i] + 1;
      if (gm[Y * GW + X] !== val) {
        gm[Y * GW + X] = val;
        cells.add(i);
      }
    }
  if (!cells.size) return;
  GMV++;
  for (const i of cells) {
    const x = i % W,
      y = (i / W) | 0;
    if (rm) {
      for (let sy = 0; sy < R; sy++) gm.fill(0, (y * R + sy) * GW + x * R, (y * R + sy) * GW + x * R + R);
      continue;
    }
    const own = S.t[i] * 8 + S.b[i],
      k = gmMaj(i);
    if (k === own || k >> 3 > 2) continue;
    for (let sy = 0; sy < R; sy++)
      for (let sx = 0; sx < R; sx++) {
        const q = (y * R + sy) * GW + x * R + sx;
        if (!gm[q]) gm[q] = own + 1;
      }
    S.t[i] = k >> 3;
    S.b[i] = k & 7;
  }
}
// clear hand painting inside a region, except on locked squares (a generator is about to rebuild it)
function gmClear(RG) {
  const gm = gmArr();
  if (!gm) return;
  const R = GMR,
    GW = W * R;
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) {
      if (!inReg(x, y) || S.l[y * W + x]) continue;
      for (let sy = 0; sy < R; sy++) gm.fill(0, (y * R + sy) * GW + x * R, (y * R + sy) * GW + x * R + R);
    }
  GMV++;
}
