// ===== Structures: inked walls with thickness and texture, plank doors with jambs, plank and flagstone floors, rubble at broken wall ends =====
function drawFloors(c, z, ox, oy, x0, y0, x1, y1) {
  const {f} = S;
  let any = false;
  for (let y = y0; y < y1 && !any; y++)
    for (let x = x0; x < x1; x++)
      if (f[y * W + x]) {
        any = true;
        break;
      }
  if (!any) return;
  const iz = 1 / z,
    ink = th.ink,
    fl = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? f[y * W + x] : 0),
    base = [null, th.t[6], th.t[7], th.t[8]],
    tones = new Map(),
    tp = (col, k) => {
      const key = col + '|' + k;
      let P = tones.get(key);
      if (!P) {
        P = {col, k, P: new Path2D()};
        tones.set(key, P);
      }
      return P.P;
    },
    seams = new Path2D(),
    grain = new Path2D(),
    moss = new Path2D(),
    edge = new Path2D(),
    lsh = new Path2D(),
    lst = new Path2D(),
    dirt = new Path2D(),
    LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA);
  // loose flagstones: corners shared between neighbouring squares (so the paving still lines up), each stone shrunk away
  // from its neighbours so the ground shows between them, with stones missing more often toward the edge of the patch
  const jc = (gx, gy) => [gx / 2 + (hash(gx, gy, 2201) - 0.5) * 0.3, gy / 2 + (hash(gx, gy, 2202) - 0.5) * 0.3];
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const v = fl(x, y);
      if (!v) continue;
      if (v === 1) {
        for (let r = 0; r < 4; r++) {
          const Y = y + r / 4,
            cut = x + 0.15 + 0.7 * hash(x, y * 4 + r, 2210),
            hasCut = hash(x, y * 4 + r, 2211) < 0.6;
          const piece = (a, b, k) => {
            const tone = Math.floor(hash(x * 3 + k, y * 4 + r, 2212) * 5);
            tp(base[1], tone).rect(a, Y, b - a, 0.25);
          };
          if (hasCut) {
            piece(x, cut, 0);
            piece(cut, x + 1, 1);
            seams.moveTo(cut, Y);
            seams.lineTo(cut, Y + 0.25);
          } else piece(x, x + 1, 0);
          seams.moveTo(x, Y);
          seams.lineTo(x + 1, Y);
          for (let g = 0; g < 2; g++) {
            const gy = Y + 0.06 + 0.13 * hash(x, y * 4 + r, 2213 + g),
              gx = x + hash(x, y * 4 + r, 2215 + g) * 0.6;
            grain.moveTo(gx, gy);
            grain.quadraticCurveTo(
              gx + 0.15,
              gy + (hash(x, r, 2217 + g) - 0.5) * 0.03,
              gx + 0.3 + 0.2 * hash(x, r, 2219),
              gy
            );
          }
        }
      } else if (v === 2) {
        // tight floor: cut ashlar in running bond, three courses a square, joints offset course to course; joints
        // sit at fixed map positions so stones run on across square borders and only real joints are inked
        for (let r = 0; r < 3; r++) {
          const gy = y * 3 + r,
            Y = y + r / 3,
            o = (gy % 2) / 3,
            L = 2 / 3;
          seams.moveTo(x, Y);
          seams.lineTo(x + 1, Y);
          let k = Math.floor((x - o) / L);
          for (; ; k++) {
            const a = o + k * L,
              b = a + L,
              A = Math.max(a, x),
              B = Math.min(b, x + 1);
            if (A >= x + 1) break;
            if (B <= A) continue;
            const tone = Math.floor(hash(k, gy, 2230) * 5);
            tp(base[2], tone).rect(A, Y, B - A, 1 / 3);
            if (a > x && a < x + 1) {
              seams.moveTo(a, Y);
              seams.lineTo(a, Y + 1 / 3);
            }
          }
          if (hash(x, gy, 2231) < 0.12) {
            const mx = x + hash(x, gy, 2232),
              my = Y + 1 / 3;
            moss.moveTo(mx + 0.04, my);
            moss.ellipse(mx, my, 0.04, 0.012, 0, 0, 7);
          }
        }
      } else {
        const n4 = (fl(x, y - 1) === 3) + (fl(x, y + 1) === 3) + (fl(x - 1, y) === 3) + (fl(x + 1, y) === 3),
          miss = n4 === 4 ? 0.03 : 0.08 + 0.05 * (4 - n4),
          shr = n4 === 4 ? 0.9 : 0.84;
        dirt.rect(x, y, 1, 1);
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const gx = x * 2 + i,
              gy = y * 2 + j;
            if (hash(gx, gy, 2240) < miss) continue;
            const q = [jc(gx, gy), jc(gx + 1, gy), jc(gx + 1, gy + 1), jc(gx, gy + 1)],
              cx_ = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4,
              cy_ = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4,
              s2 = shr * (0.9 + 0.15 * hash(gx, gy, 2241)),
              pts = [];
            for (let e2 = 0; e2 < 4; e2++) {
              const A = q[e2],
                B = q[(e2 + 1) % 4],
                w2 = (hash(gx * 4 + e2, gy, 2242) - 0.5) * 0.08;
              pts.push(A, [(A[0] + B[0]) / 2 + (A[1] - B[1]) * w2, (A[1] + B[1]) / 2 + (B[0] - A[0]) * w2]);
            }
            const P = tp(base[3], Math.floor(hash(gx, gy, 2243) * 5));
            pts.forEach((p, k) => {
              const X = cx_ + (p[0] - cx_) * s2,
                Y = cy_ + (p[1] - cy_) * s2;
              k
                ? (P.lineTo(X, Y), lst.lineTo(X, Y), lsh.lineTo(X - lx * 0.035, Y - ly * 0.035))
                : (P.moveTo(X, Y), lst.moveTo(X, Y), lsh.moveTo(X - lx * 0.035, Y - ly * 0.035));
            });
            P.closePath();
            lst.closePath();
            lsh.closePath();
            if (hash(gx, gy, 2244) < 0.3) {
              const mx = cx_ + (q[0][0] - cx_) * s2 * 0.8,
                my = cy_ + (q[0][1] - cy_) * s2 * 0.8;
              moss.moveTo(mx + 0.04, my);
              moss.ellipse(mx, my, 0.04, 0.02, hash(gx, gy, 2245) * 3, 0, 7);
            }
          }
        continue;
      }
      if (fl(x, y - 1) !== v) {
        edge.moveTo(x, y);
        edge.lineTo(x + 1, y);
      }
      if (fl(x, y + 1) !== v) {
        edge.moveTo(x, y + 1);
        edge.lineTo(x + 1, y + 1);
      }
      if (fl(x - 1, y) !== v) {
        edge.moveTo(x, y);
        edge.lineTo(x, y + 1);
      }
      if (fl(x + 1, y) !== v) {
        edge.moveTo(x + 1, y);
        edge.lineTo(x + 1, y + 1);
      }
    }
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (z >= 8) c.filter = `blur(${Math.max(1, z * 0.12)}px)`;
  c.globalAlpha = 0.5;
  c.fillStyle = th.t[1];
  c.fill(dirt);
  c.filter = 'none';
  c.globalAlpha = 1;
  c.fillStyle = `rgba(${th.sh},.35)`;
  c.fill(lsh);
  for (const {col, k, P} of tones.values()) {
    c.fillStyle = k < 2 ? mixH(col, '#000000', 0.06 * (2 - k)) : mixH(col, '#ffffff', 0.05 * (k - 2));
    c.fill(P);
  }
  c.strokeStyle = ink;
  c.globalAlpha = 0.6;
  c.lineWidth = LWn(z) * iz;
  c.stroke(lst);
  c.globalAlpha = 1;
  c.strokeStyle = ink;
  c.globalAlpha = 0.18;
  c.lineWidth = LWn(z) * 0.8 * iz;
  c.stroke(grain);
  c.globalAlpha = 0.5;
  c.lineWidth = LWn(z) * iz;
  c.stroke(seams);
  c.globalAlpha = 0.55;
  c.fillStyle = '#5f7a3e';
  c.fill(moss);
  c.globalAlpha = 0.8;
  c.lineWidth = LWm(z) * 0.8 * iz;
  c.stroke(edge);
  c.restore();
}
// Drops of 7.5 ft or more from a built floor (a wall-walk, a tower, a raised deck) are drawn as a straight face, masonry
// under stone floors and planking under wood, with a shadow at its foot, instead of as a natural cliff. Ground marked as a
// retaining wall (clutter bit 64, laid along town terraces) always gets masonry, whatever stands on top.
// Raised floors and retaining walls: the drop is drawn as a face spilling into the lower square. Each face is lit by the
// sun according to the way it faces, so a wall turned to the light is pale and one turned away is dark; the shadow band at
// its foot lies only on the side away from the sun, widening with the drop. Outside corners are filled so stepped walls
// read as one built edge.
function drawBuilt(c, z, ox, oy, x0, y0, x1, y1) {
  const {e, f} = S,
    iz = 1 / z,
    ink = th.ink,
    mk = () => [0, 1, 2, 3].map(() => new Path2D()),
    stone = mk(),
    wood = mk(),
    ret = mk(),
    cop = new Path2D(),
    seam = new Path2D(),
    lip = new Path2D(),
    sh = new Path2D(),
    ao = new Path2D(),
    FC = [],
    sO = new Path2D(),
    sL = new Path2D(),
    sD = new Path2D(),
    cs = new Path2D();
  let any = 0;
  const STC = new Set(ST.map(q => q.y * W + q.x)),
    LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    dk = (dx, dy) => (dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3),
    lt = k => SDX[k] * lx + SDY[k] * ly;
  for (let y = Math.max(0, y0 - 1); y < Math.min(H, y1 + 1); y++)
    for (let x = Math.max(0, x0 - 1); x < Math.min(W, x1 + 1); x++) {
      const i = y * W + x,
        mw = 0;
      if (!f[i] || f[i] === F_FLAGS) continue;
      const FW = [0, 0, 0, 0]; // retaining walls are drawn with the cliffs now (cliffGeo); the masonry branches below stay for reference
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X,
          d = e[i] - e[j];
        if (d < CLF || STC.has(j)) continue;
        any = 1;
        const k = dk(dx, dy),
          L = lt(k); // stairs carry their own edge where they meet the lip
        const fw = mw ? Math.min(0.44, 0.22 + 0.04 * d) : Math.min(0.34, 0.1 + 0.03 * d),
          P = (mw ? ret : f[i] === F_WOOD ? wood : stone)[k],
          ax = dx > 0 ? x + 1 : x,
          ay = dy > 0 ? y + 1 : y,
          bx = dx ? ax : x + 1,
          by = dy ? ay : y + 1;
        FW[k] = fw;
        P.moveTo(ax, ay);
        P.lineTo(bx, by);
        P.lineTo(bx + dx * fw, by + dy * fw);
        P.lineTo(ax + dx * fw, ay + dy * fw);
        P.closePath();
        lip.moveTo(ax, ay);
        lip.lineTo(bx, by);
        FC.push([ax, ay, bx, by, dx, dy, fw]);
        if (mw && !f[i]) {
          const cw = 0.09;
          cop.moveTo(ax, ay);
          cop.lineTo(bx, by);
          cop.lineTo(bx - dx * cw, by - dy * cw);
          cop.lineTo(ax - dx * cw, ay - dy * cw);
          cop.closePath(); // coping stones along the top, cut into blocks
          for (
            let u = 0.18 + hash(x, y, 700 + k) * 0.2;
            u < 0.98;
            u += 0.28 + hash(x, y, 710 + Math.round(u * 10)) * 0.2
          ) {
            const px = ax + (bx - ax) * u,
              py = ay + (by - ay) * u;
            cs.moveTo(px, py);
            cs.lineTo(px - dx * cw, py - dy * cw);
          }
        }
        // contact darkening at every foot; the cast band only where the face is turned from the sun
        const ca = 0.1;
        ao.moveTo(ax + dx * fw, ay + dy * fw);
        ao.lineTo(bx + dx * fw, by + dy * fw);
        ao.lineTo(bx + dx * (fw + ca), by + dy * (fw + ca));
        ao.lineTo(ax + dx * (fw + ca), ay + dy * (fw + ca));
        ao.closePath();
        const sw = ((0.06 + 0.05 * d) * Math.max(0, -L - 0.15)) / 0.85;
        if (sw > 0.01) {
          sh.moveTo(ax + dx * fw, ay + dy * fw);
          sh.lineTo(bx + dx * fw, by + dy * fw);
          sh.lineTo(bx + dx * (fw + sw), by + dy * (fw + sw));
          sh.lineTo(ax + dx * (fw + sw), ay + dy * (fw + sw));
          sh.closePath();
        }
        if (f[i] === F_WOOD && !mw) {
          for (let k2 = 1; k2 < 5; k2++) {
            const px = ax + ((bx - ax) * k2) / 5,
              py = ay + ((by - ay) * k2) / 5;
            seam.moveTo(px, py);
            seam.lineTo(px + dx * fw, py + dy * fw);
          }
        } else if (mw) {
          // a retaining wall laid in rough courses of separate stones: lengths and tones vary, joints break course to course
          const NR = d >= 6 ? 4 : 3,
            Q = (u, v) => [ax + (bx - ax) * u + dx * v, ay + (by - ay) * u + dy * v],
            g = 0.014;
          for (let r2 = 0; r2 < NR; r2++) {
            const v0 = (fw * r2) / NR,
              v1 = (fw * (r2 + 1)) / NR;
            let u = -hash(x * 3 + r2, y, 720 + k) * 0.3,
              n = 0;
            while (u < 1 && n < 12) {
              const l = 0.2 + 0.24 * hash(x * 7 + n, y * 5 + r2, 730 + k),
                u0 = Math.max(0, u),
                u1 = Math.min(1, u + l);
              n++;
              if (u1 - u0 > 0.04) {
                const A = Q(u0 + g, v0 + g),
                  B = Q(u1 - g, v0 + g),
                  C = Q(u1 - g, v1 - g),
                  Dq = Q(u0 + g, v1 - g);
                sO.moveTo(...A);
                sO.lineTo(...B);
                sO.lineTo(...C);
                sO.lineTo(...Dq);
                sO.closePath();
                const tn = hash(x * 11 + n, y * 13 + r2, 740 + k),
                  T2 = tn < 0.3 ? sL : tn > 0.7 ? sD : null;
                if (T2) {
                  T2.moveTo(...A);
                  T2.lineTo(...B);
                  T2.lineTo(...C);
                  T2.lineTo(...Dq);
                  T2.closePath();
                }
              }
              u += l;
            }
          }
        } else {
          const NR = mw && d >= 6 ? 4 : 3;
          for (let r2 = 1; r2 < NR; r2++) {
            const v = (fw * r2) / NR;
            seam.moveTo(ax + dx * v, ay + dy * v);
            seam.lineTo(bx + dx * v, by + dy * v);
          }
          for (let r2 = 0; r2 < NR; r2++)
            for (let k2 = 0; k2 < 3; k2++) {
              const u = (k2 + (r2 % 2 ? 0.5 : 0) + 0.2 + (mw ? (hash(x, y, 640 + r2) - 0.5) * 0.2 : 0)) / 3;
              if (u >= 1) continue;
              const v0 = (fw * r2) / 3,
                v1 = (fw * (r2 + 1)) / 3,
                px = ax + (bx - ax) * u,
                py = ay + (by - ay) * u;
              seam.moveTo(px + dx * v0, py + dy * v0);
              seam.lineTo(px + dx * v1, py + dy * v1);
            }
        }
      }
      // outside corners: the square between two faces takes the darker face
      for (let a = 0; a < 4; a += 2)
        for (const b of [1, 3]) {
          if (!FW[a] || !FW[b]) continue;
          const cx = x + (b === 1 ? 1 : 0),
            cy = y + (a === 2 ? 1 : 0),
            P = (mw ? ret : f[i] === F_WOOD ? wood : stone)[lt(a) < lt(b) ? a : b],
            wx = SDX[b] * FW[b],
            wy = SDY[a] * FW[a];
          P.moveTo(cx, cy);
          P.lineTo(cx + wx, cy);
          P.lineTo(cx + wx, cy + wy);
          P.lineTo(cx, cy + wy);
          P.closePath();
        }
    }
  if (!any) return;
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineJoin = 'miter';
  if (z >= 8) c.filter = `blur(${Math.max(0.8, z * 0.05)}px)`;
  c.fillStyle = `rgba(${th.sh},.5)`;
  c.fill(sh);
  c.fillStyle = `rgba(${th.sh},.38)`;
  c.fill(ao);
  c.filter = 'none';
  const rs = mixX(th.t[2], '#9a948a', 0.55),
    M = [
      [stone, mixH(mixX(th.t[2], '#77736c', 0.45), '#000000', 0.16)],
      [wood, mixH('#8a6a48', '#000000', 0.16)],
      [ret, rs]
    ];
  for (const [A, col] of M)
    for (let k = 0; k < 4; k++) {
      c.fillStyle = mixH(col, '#000000', cl(-faceLight(SDX[k], SDY[k]), 0.04, 0.6));
      c.fill(A[k]);
    } // a standing face takes less light than open ground: even the sunlit side stays a shade darker
  // every face darkens from its lip to its foot, whichever way it faces, so it reads as standing up out of the lower ground
  for (const [ax, ay, bx, by, dx, dy, fw] of FC) {
    const g = c.createLinearGradient(ax, ay, ax + dx * fw, ay + dy * fw);
    g.addColorStop(0, 'rgba(255,250,235,.16)');
    g.addColorStop(0.45, 'rgba(255,250,235,0)');
    g.addColorStop(1, 'rgba(28,20,14,.36)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.lineTo(bx + dx * fw, by + dy * fw);
    c.lineTo(ax + dx * fw, ay + dy * fw);
    c.closePath();
    c.fill();
  }
  c.fillStyle = 'rgba(255,250,235,.14)';
  c.fill(sL);
  c.fillStyle = 'rgba(0,0,0,.13)';
  c.fill(sD);
  c.strokeStyle = ink;
  c.globalAlpha = 0.42;
  c.lineWidth = LWn(z) * 0.6 * iz;
  c.stroke(sO);
  c.globalAlpha = 1;
  c.fillStyle = mixH(rs, '#ffffff', 0.25);
  c.fill(cop);
  c.strokeStyle = ink;
  c.globalAlpha = 0.35;
  c.lineWidth = LWn(z) * 0.5 * iz;
  c.stroke(cs);
  c.globalAlpha = 1;
  c.strokeStyle = ink;
  c.globalAlpha = 0.4;
  c.lineWidth = LWn(z) * 0.7 * iz;
  c.stroke(seam);
  c.globalAlpha = 0.85;
  c.lineWidth = LWn(z) * 0.8 * iz;
  for (const [A] of M) for (const P of A) c.stroke(P);
  c.globalAlpha = 0.5;
  c.lineWidth = LWn(z) * 0.6 * iz;
  c.stroke(cop);
  c.globalAlpha = 1;
  c.lineWidth = LWm(z) * iz;
  c.stroke(lip);
  c.restore();
}
// Wall value bits: 1-2 material, 4 door, 32 window (an opening with a sill and a pane), 64 broken (a crumbled stub with rubble),
// 128 fence (low: post-and-rail, pickets or a dry-stone wall by material).
const WIN0 = 0.22,
  WIN1 = 0.78;
function drawWalls(c, z, ox, oy, x0, y0, x1, y1) {
  const {hw, vw} = S,
    segs = [[], [], [], []],
    doors = [],
    brk = [],
    fen = [];
  for (let y = Math.max(0, y0 - 1); y <= Math.min(H, y1 + 1); y++)
    for (let x = Math.max(0, x0 - 1); x < Math.min(W, x1 + 1); x++) {
      const v = hw[y * W + x];
      if (!v) continue;
      if (v & W_DOOR) doors.push([x, y, 1, v]);
      else if (v & W_BROKEN) brk.push([x, y, 1, v & W_MAT || 1]);
      else if (v & W_FENCE) fen.push([x, y, 1, v & W_MAT || 2]);
      else segs[v & W_MAT || 1].push([x, y, 1, v & W_WINDOW]);
    }
  for (let y = Math.max(0, y0 - 1); y < Math.min(H, y1 + 1); y++)
    for (let x = Math.max(0, x0 - 1); x <= Math.min(W, x1 + 1); x++) {
      const v = vw[y * (W + 1) + x];
      if (!v) continue;
      if (v & W_DOOR) doors.push([x, y, 0, v]);
      else if (v & W_BROKEN) brk.push([x, y, 0, v & W_MAT || 1]);
      else if (v & W_FENCE) fen.push([x, y, 0, v & W_MAT || 2]);
      else segs[v & W_MAT || 1].push([x, y, 0, v & W_WINDOW]);
    }
  if (!segs.some(l => l.length) && !doors.length && !brk.length && !fen.length) return;
  const iz = 1 / z,
    ink = th.ink,
    O = LWm(z) * 0.85 * iz,
    LA = (+$('#la').value * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    MAT = {
      1: {t: 0.17, col: mixX(th.t[2], '#ddd6c8', 0.45)},
      2: {t: 0.14, col: '#8a6a48'},
      3: {t: 0.2, col: mixX(th.t[2], '#77736c', 0.45)}
    },
    rect = (P, x, y, h, t, ex) => {
      if (h) P.rect(x - ex, y - t / 2, 1 + 2 * ex, t);
      else P.rect(x - t / 2, y - ex, t, 1 + 2 * ex);
    },
    // part of a wall along its length, from u0 to u1 (0 and 1 are its ends)
    rectU = (P, x, y, h, t, u0, u1) => {
      if (h) P.rect(x + u0, y - t / 2, u1 - u0, t);
      else P.rect(x - t / 2, y + u0, t, u1 - u0);
    };
  // cells either side of a wall edge; a drop of a cliff or more across it makes it a tall wall (castle curtain, tower)
  // inB_: squares inside a building's footprint (a barn has no floor, a town house may stand on a terrace edge): its walls
  // stay planks and never get battlements
  const sides = (x, y, h) =>
      h ? [y > 0 ? (y - 1) * W + x : -1, y < H ? y * W + x : -1] : [x > 0 ? y * W + x - 1 : -1, x < W ? y * W + x : -1],
    inB_ = new Uint8Array(W * H);
  for (const b of BL)
    for (let y = Math.max(0, b.y0); y <= Math.min(H - 1, b.y1); y++)
      for (let x = Math.max(0, b.x0); x <= Math.min(W - 1, b.x1); x++) inB_[y * W + x] = 1;
  const bldg = (x, y, h) => {
      const [A_, B_] = sides(x, y, h);
      return (A_ >= 0 && inB_[A_]) || (B_ >= 0 && inB_[B_]);
    },
    tallW = (x, y, h) => {
      const [A_, B_] = sides(x, y, h);
      return A_ >= 0 && B_ >= 0 && Math.abs(S.e[A_] - S.e[B_]) >= CLF && !bldg(x, y, h);
    };
  // Look ▸ Timber walls in the open: wooden walls with no floor on either side become a palisade of sharpened logs
  const pal = [];
  if ($('#pal').value !== '0') {
    segs[2] = segs[2].filter(q => {
      if (q[3]) return true;
      const [A_, B_] = sides(q[0], q[1], q[2]);
      if ((A_ >= 0 && S.f[A_]) || (B_ >= 0 && S.f[B_]) || bldg(q[0], q[1], q[2])) return true;
      pal.push(q);
      return false;
    });
  }
  c.save();
  c.translate(ox, oy);
  c.scale(z, z);
  c.lineCap = 'butt';
  c.lineJoin = 'miter';
  for (const m of [1, 2, 3]) {
    const L = segs[m];
    if (!L.length) continue;
    const M = MAT[m],
      T = M.t,
      body = new Path2D(),
      outer = new Path2D();
    for (const [x, y, h, wn] of L) {
      if (wn) {
        rectU(body, x, y, h, T, -T / 2, WIN0);
        rectU(body, x, y, h, T, WIN1, 1 + T / 2);
        rectU(outer, x, y, h, T + 2 * O, -T / 2 - O, WIN0 + O);
        rectU(outer, x, y, h, T + 2 * O, WIN1 - O, 1 + T / 2 + O);
      } else {
        rect(body, x, y, h, T, T / 2);
        rect(outer, x, y, h, T + 2 * O, T / 2 + O);
      }
    }
    c.fillStyle = ink;
    c.fill(outer);
    c.fillStyle = M.col;
    c.fill(body);
    c.save();
    c.clip(body);
    const sm_ = new Path2D(),
      lt = new Path2D(),
      dkp = new Path2D();
    for (const [x, y, h] of L) {
      const P = (u, v) => (h ? [x + u, y + v] : [x + v, y + u]),
        seed = x * 7 + y * 13 + (h ? 0 : 5);
      if (m === 3) {
        let u = -T / 2;
        for (let r = 0; r < 2; r++) {
          u = -T / 2 + (r ? 0.13 : 0);
          const v0 = -T / 2 + (r * T) / 2;
          let k = 0;
          while (u < 1 + T / 2) {
            const len = 0.22 + 0.14 * hash(seed, r * 20 + k, 2301),
              a = P(u, v0),
              b = P(u + len, v0 + T / 2);
            const tone = hash(seed, r * 20 + k, 2302),
              R = h
                ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]
                : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])];
            if (tone < 0.3) dkp.rect(...R);
            else if (tone > 0.75) lt.rect(...R);
            const s1 = P(u + len, v0),
              s2 = P(u + len, v0 + T / 2);
            sm_.moveTo(s1[0], s1[1]);
            sm_.lineTo(s2[0], s2[1]);
            u += len;
            k++;
          }
        }
        const c1 = P(-T / 2, 0),
          c2 = P(1 + T / 2, 0);
        sm_.moveTo(c1[0], c1[1]);
        sm_.lineTo(c2[0], c2[1]);
      } else if (m === 2) {
        for (const v of [-T / 6, T / 6]) {
          const a = P(-T / 2, v),
            b = P(1 + T / 2, v);
          sm_.moveTo(a[0], a[1]);
          sm_.lineTo(b[0], b[1]);
        }
        const cu = 0.3 + 0.4 * hash(seed, 1, 2310),
          a = P(cu, -T / 2),
          b = P(cu, T / 2);
        sm_.moveTo(a[0], a[1]);
        sm_.lineTo(b[0], b[1]);
        for (let g = 0; g < 3; g++) {
          const u = hash(seed, g, 2311),
            v = (hash(seed, g, 2312) - 0.5) * T * 0.8,
            a = P(u, v),
            b = P(Math.min(1, u + 0.25), v + (hash(seed, g, 2313) - 0.5) * 0.02);
          dkp.moveTo(a[0], a[1]);
          dkp.lineTo(b[0], b[1]);
        }
      } else {
        for (let g = 0; g < 4; g++) {
          const a = P(hash(seed, g, 2320), (hash(seed, g, 2321) - 0.5) * T * 0.7),
            r = 0.02 + 0.03 * hash(seed, g, 2322);
          dkp.moveTo(a[0] + r, a[1]);
          dkp.arc(a[0], a[1], r, 0, 7);
        }
      }
    }
    c.fillStyle = 'rgba(0,0,0,.2)';
    if (m !== 2) c.fill(dkp);
    c.fillStyle = 'rgba(255,250,235,.2)';
    c.fill(lt);
    c.strokeStyle = ink;
    c.globalAlpha = m === 1 ? 0.25 : 0.55;
    c.lineWidth = LWn(z) * 0.8 * iz;
    c.stroke(sm_);
    if (m === 2) {
      c.globalAlpha = 0.3;
      c.stroke(dkp);
    }
    c.globalAlpha = 1;
    // light edge on the sunny side of each wall
    c.strokeStyle = 'rgba(255,252,240,.35)';
    c.lineWidth = T * 0.18;
    c.beginPath();
    for (const [x, y, h] of L) {
      if (h) {
        const s = Math.sign(ly) || 1,
          yy = y + s * T * 0.32;
        c.moveTo(x - T / 2, yy);
        c.lineTo(x + 1 + T / 2, yy);
      } else {
        const s = Math.sign(lx) || 1,
          xx = x + s * T * 0.32;
        c.moveTo(xx, y - T / 2);
        c.lineTo(xx, y + 1 + T / 2);
      }
    }
    c.stroke();
    c.restore();
  }
  // battlements (Look ▸ Castle walls): along a tall stone wall, three merlons a square stand on the parapet, set toward the
  // drop, each with its shadow away from the sun; the gaps between them are the crenels
  if ($('#cwl').value !== '0' && segs[3].length) {
    const T = MAT[3].t,
      mer = new Path2D(),
      msh = new Path2D(),
      mhi = new Path2D(),
      tm = T * 1.3;
    for (const [x, y, h, wn] of segs[3]) {
      if (wn || !tallW(x, y, h)) continue;
      const [A_, B_] = sides(x, y, h),
        sg = S.e[A_] < S.e[B_] ? -1 : 1,
        off = sg * T * 0.14;
      for (let k = 0; k < 3; k++) {
        const u0 = k / 3 + 0.06,
          u1 = u0 + 0.2,
          R = h ? [x + u0, y + off - tm / 2, u1 - u0, tm] : [x + off - tm / 2, y + u0, tm, u1 - u0];
        mer.rect(...R);
        msh.rect(R[0] - lx * 0.07, R[1] - ly * 0.07, R[2], R[3]);
        mhi.rect(R[0] + R[2] * 0.15 + lx * 0.012, R[1] + R[3] * 0.15 + ly * 0.012, R[2] * 0.7, R[3] * 0.7);
      }
    }
    c.fillStyle = `rgba(${th.sh},.4)`;
    c.fill(msh);
    c.fillStyle = mixH(MAT[3].col, '#000000', 0.08);
    c.fill(mer);
    c.fillStyle = 'rgba(255,250,235,.22)';
    c.fill(mhi);
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 1.1 * iz;
    c.stroke(mer);
  }
  // palisade: a close row of sharpened logs, six to a square, each a cone seen from above (lit on the sun's side, a dark
  // point at its tip), with a shadow on the far side
  if (pal.length) {
    const lg = new Path2D(),
      ls = new Path2D(),
      lh = new Path2D(),
      tip = new Path2D();
    for (const [x, y, h] of pal) {
      const sd2 = x * 61 + y * 29 + (h ? 0 : 11);
      for (let k = 0; k < 6; k++) {
        const u = (k + 0.5) / 6 + (hash(sd2, k, 2451) - 0.5) * 0.03,
          v = (hash(sd2, k, 2452) - 0.5) * 0.03,
          R = 0.078 + 0.018 * hash(sd2, k, 2453),
          X = h ? x + u : x + v,
          Y = h ? y + v : y + u;
        ls.moveTo(X - lx * R * 1.1 + R, Y - ly * R * 1.1);
        ls.ellipse(X - lx * R * 1.1, Y - ly * R * 1.1, R, R * 0.85, 0, 0, 7);
        lg.moveTo(X + R, Y);
        lg.arc(X, Y, R, 0, 7);
        lh.moveTo(X + lx * R * 0.32 + R * 0.55, Y + ly * R * 0.32);
        lh.arc(X + lx * R * 0.32, Y + ly * R * 0.32, R * 0.55, 0, 7);
        tip.moveTo(X + R * 0.16, Y);
        tip.arc(X, Y, R * 0.16, 0, 7);
      }
    }
    c.fillStyle = `rgba(${th.sh},.45)`;
    c.fill(ls);
    c.fillStyle = '#6e4f33';
    c.fill(lg);
    c.fillStyle = 'rgba(214,180,130,.45)';
    c.fill(lh);
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * iz;
    c.stroke(lg);
    c.fillStyle = ink;
    c.globalAlpha = 0.7;
    c.fill(tip);
    c.globalAlpha = 1;
  }
  // windows: a thin sill across the opening, a pale pane along it and a jamb at each side
  for (const m of [1, 2, 3]) {
    const L = segs[m].filter(s => s[3]);
    if (!L.length) continue;
    const M = MAT[m],
      T = M.t,
      sill = new Path2D(),
      pane = new Path2D(),
      jamb = new Path2D(),
      mul = new Path2D();
    for (const [x, y, h] of L) {
      rectU(sill, x, y, h, T * 0.7, WIN0, WIN1);
      rectU(pane, x, y, h, T * 0.36, WIN0, WIN1);
      for (const u of [WIN0, WIN1]) {
        if (h) {
          jamb.moveTo(x + u, y - T / 2);
          jamb.lineTo(x + u, y + T / 2);
        } else {
          jamb.moveTo(x - T / 2, y + u);
          jamb.lineTo(x + T / 2, y + u);
        }
      }
      if (m !== 3) {
        if (h) {
          mul.moveTo(x + 0.5, y - T * 0.31);
          mul.lineTo(x + 0.5, y + T * 0.31);
        } else {
          mul.moveTo(x - T * 0.31, y + 0.5);
          mul.lineTo(x + T * 0.31, y + 0.5);
        }
      }
    }
    c.fillStyle = mixH(M.col, '#ffffff', 0.18);
    c.fill(sill);
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 0.9 * iz;
    c.stroke(sill);
    c.fillStyle = m === 3 ? 'rgba(30,32,38,.7)' : '#9fd0e6';
    c.fill(pane);
    c.globalAlpha = 0.6;
    c.lineWidth = LWn(z) * 0.6 * iz;
    c.stroke(pane);
    c.stroke(mul);
    c.globalAlpha = 1;
    c.lineWidth = LWm(z) * 0.8 * iz;
    c.stroke(jamb);
  }
  // fences: post-and-rail in wood (two rails, a post every half square), white pickets in plain, a low dry-stone wall in stone
  if (fen.length) {
    const post = [new Path2D(), new Path2D()],
      rail = [new Path2D(), new Path2D()],
      pick = new Path2D(),
      rsh = new Path2D(),
      dyke = new Path2D(),
      dh = new Path2D(),
      fs = new Path2D();
    for (const [x, y, h, m] of fen) {
      const P = (u, v) => (h ? [x + u, y + v] : [x + v, y + u]),
        sd2 = x * 97 + y * 53 + (h ? 0 : 3),
        wi = m === 1 ? 0 : 1;
      if (m === 3) {
        let u = -0.04,
          k = 0;
        while (u < 1 && k < 20) {
          const R = 0.055 + 0.03 * hash(sd2, k, 2421),
            [X, Y] = P(u + R, (hash(sd2, k, 2422) - 0.5) * 0.05),
            s3 = sd2 * 11 + k;
          for (let j = 0; j < 6; j++) {
            const a2 = ((j + hash(s3, j, 3) * 0.5) / 6) * 6.283,
              r2 = R * (0.75 + 0.4 * hash(s3, j, 4)),
              qx = X + Math.cos(a2) * r2,
              qy = Y + Math.sin(a2) * r2;
            j ? dyke.lineTo(qx, qy) : dyke.moveTo(qx, qy);
          }
          dyke.closePath();
          dh.moveTo(X + lx * R * 0.3 + R * 0.3, Y + ly * R * 0.3);
          dh.arc(X + lx * R * 0.3, Y + ly * R * 0.3, R * 0.3, 0, 7);
          fs.moveTo(X - lx * R * 0.7 + R, Y - ly * R * 0.7);
          fs.ellipse(X - lx * R * 0.7, Y - ly * R * 0.7, R, R * 0.8, 0, 0, 7);
          u += R * 1.75;
          k++;
        }
      } else {
        for (const v of m === 1 ? [0] : [-0.032, 0.032]) {
          const a = P(0, v),
            b = P(1, v);
          rail[wi].moveTo(a[0], a[1]);
          rail[wi].lineTo(b[0], b[1]);
          rsh.moveTo(a[0] - lx * 0.06, a[1] - ly * 0.06);
          rsh.lineTo(b[0] - lx * 0.06, b[1] - ly * 0.06);
        }
        for (const u of [0, 0.5, 1]) {
          const [X, Y] = P(u, 0),
            q = m === 1 ? 0.04 : 0.05;
          post[wi].rect(X - q, Y - q, 2 * q, 2 * q);
        }
        if (m === 1)
          for (let k = 1; k < 10; k++) {
            if (k === 5) continue;
            const [X, Y] = P(k / 10, 0),
              q = 0.02;
            pick.rect(X - q, Y - q, 2 * q, 2 * q);
          }
      }
    }
    const RC = ['#ece6d8', '#8a6a48'],
      PC_ = ['#f6f2e8', '#6e5236'];
    c.lineCap = 'round';
    c.strokeStyle = `rgba(${th.sh},.35)`;
    c.lineWidth = 0.05;
    c.stroke(rsh);
    c.fillStyle = `rgba(${th.sh},.35)`;
    c.fill(fs);
    for (const wi of [0, 1]) {
      c.strokeStyle = ink;
      c.lineWidth = 0.03 + 2 * O;
      c.stroke(rail[wi]);
      c.strokeStyle = RC[wi];
      c.lineWidth = 0.03;
      c.stroke(rail[wi]);
    }
    c.fillStyle = RC[0];
    c.fill(pick);
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 0.6 * iz;
    c.stroke(pick);
    for (const wi of [0, 1]) {
      c.fillStyle = PC_[wi];
      c.fill(post[wi]);
      c.lineWidth = LWn(z) * iz;
      c.stroke(post[wi]);
    }
    c.fillStyle = MAT[3].col;
    c.fill(dyke);
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 1.1 * iz;
    c.stroke(dyke);
    c.fillStyle = 'rgba(255,250,235,.4)';
    c.fill(dh);
    c.lineCap = 'butt';
  }
  // broken walls: a jagged stub at one or both ends, the footing still showing across the gap, a dusty spill and rubble
  // blocks fallen to either side, heaviest near the line of the wall
  if (brk.length) {
    const rp = [0, 1, 2, 3].map(() => new Path2D()),
      rs = new Path2D(),
      rh = new Path2D(),
      dust = new Path2D(),
      foot = [[], [], [], []],
      stubs = [[], [], [], []];
    for (const [x, y, h, m] of brk) {
      const T = MAT[m].t,
        sd2 = x * 131 + y * 71 + (h ? 0 : 7),
        P = (u, v) => (h ? [x + u, y + v] : [x + v, y + u]),
        sp = new Path2D(),
        a = hash(sd2, 1, 2401) < 0.15 ? -1 : 0.06 + 0.18 * hash(sd2, 2, 2401),
        b = hash(sd2, 3, 2401) < 0.15 && a > 0 ? -1 : 0.06 + 0.18 * hash(sd2, 4, 2401);
      const stub = (e0, len, dir) => {
        if (len < 0) return;
        const j = k => (hash(sd2, k + 10 * dir + 20, 2402) - 0.5) * 0.14,
          pts = [
            [e0 - (dir * T) / 2, -T / 2],
            [e0 + dir * (len + j(1)), -T / 2],
            [e0 + dir * (len - 0.06 + j(2)), -T * 0.15],
            [e0 + dir * (len + 0.04 + j(3)), T * 0.2],
            [e0 + dir * (len - 0.03 + j(4)), T / 2],
            [e0 - (dir * T) / 2, T / 2]
          ];
        pts.forEach((p, k) => {
          const q = P(p[0], p[1]);
          k ? sp.lineTo(q[0], q[1]) : sp.moveTo(q[0], q[1]);
        });
        sp.closePath();
      };
      stub(0, a, 1);
      stub(1, b, -1);
      stubs[m].push(sp);
      const u0 = Math.max(0, a),
        u1 = 1 - Math.max(0, b);
      {
        const fp = new Path2D(),
          A0 = P(u0, -T * 0.42),
          A1 = P(u1, -T * 0.42),
          B1 = P(u1, T * 0.42),
          B0 = P(u0, T * 0.42);
        fp.moveTo(A0[0], A0[1]);
        fp.lineTo(A1[0], A1[1]);
        fp.lineTo(B1[0], B1[1]);
        fp.lineTo(B0[0], B0[1]);
        fp.closePath();
        foot[m].push(fp);
      }
      {
        const [cx_, cy_] = P((u0 + u1) / 2, 0),
          rx = (u1 - u0) / 2 + 0.22,
          ry = T / 2 + 0.42;
        dust.moveTo(cx_ + (h ? rx : ry), cy_);
        dust.ellipse(cx_, cy_, h ? rx : ry, h ? ry : rx, 0, 0, 7);
      }
      const n = 9 + Math.floor(hash(sd2, 5, 2401) * 5);
      for (let k = 0; k < n; k++) {
        const u = u0 - 0.05 + (u1 - u0 + 0.1) * hash(sd2, k, 2403),
          sv = hash(sd2, k, 2406) < 0.5 ? -1 : 1,
          v = sv * (T * 0.25 + Math.pow(hash(sd2, k, 2404), 1.5) * 0.55),
          [X, Y] = P(u, v),
          R = 0.06 + 0.085 * hash(sd2, k, 2405),
          s3 = sd2 * 7 + k,
          pr = rp[m];
        rs.moveTo(X - lx * R * 0.6 + R, Y - ly * R * 0.6);
        rs.ellipse(X - lx * R * 0.6, Y - ly * R * 0.6, R, R * 0.8, 0, 0, 7);
        if (m === 2) {
          const an = hash(s3, 9, 1) * 3.14,
            L = R * 1.6,
            q = R * 0.45,
            ca = Math.cos(an),
            sa = Math.sin(an);
          pr.moveTo(X - ca * L - sa * q, Y - sa * L + ca * q);
          pr.lineTo(X + ca * L - sa * q, Y + sa * L + ca * q);
          pr.lineTo(X + ca * L * 1.1 + sa * q, Y + sa * L * 1.1 - ca * q);
          pr.lineTo(X - ca * L + sa * q, Y - sa * L - ca * q);
          pr.closePath();
        } else {
          for (let j = 0; j < 5; j++) {
            const a2 = ((j + hash(s3, j, 1) * 0.5) / 5) * 6.283,
              r2 = R * (0.65 + 0.6 * hash(s3, j, 2));
            j
              ? pr.lineTo(X + Math.cos(a2) * r2, Y + Math.sin(a2) * r2)
              : pr.moveTo(X + Math.cos(a2) * r2, Y + Math.sin(a2) * r2);
          }
          pr.closePath();
        }
        rh.moveTo(X + lx * R * 0.25 + R * 0.35, Y + ly * R * 0.25);
        rh.arc(X + lx * R * 0.25, Y + ly * R * 0.25, R * 0.35, 0, 7);
      }
    }
    if (z >= 8) c.filter = `blur(${Math.max(0.8, z * 0.05)}px)`;
    c.globalAlpha = 0.5;
    c.fillStyle = mixX(MAT[3].col, '#d8ccb0', 0.4);
    c.fill(dust);
    c.filter = 'none';
    c.globalAlpha = 1;
    for (const m of [1, 2, 3])
      for (const fp of foot[m]) {
        c.globalAlpha = 0.95;
        c.fillStyle = mixH(MAT[m].col, '#000000', 0.18);
        c.fill(fp);
        c.globalAlpha = 0.8;
        c.strokeStyle = ink;
        c.lineWidth = LWn(z) * iz;
        c.stroke(fp);
        c.globalAlpha = 1;
      }
    c.fillStyle = `rgba(${th.sh},.4)`;
    c.fill(rs);
    for (const m of [1, 2, 3]) {
      c.fillStyle = MAT[m].col;
      c.fill(rp[m]);
      c.strokeStyle = ink;
      c.lineWidth = LWn(z) * 1.2 * iz;
      c.stroke(rp[m]);
    }
    c.fillStyle = 'rgba(255,250,235,.4)';
    c.fill(rh);
    c.lineJoin = 'round';
    for (const m of [1, 2, 3])
      for (const sp of stubs[m]) {
        c.strokeStyle = ink;
        c.lineWidth = 2 * O;
        c.stroke(sp);
        c.fillStyle = MAT[m].col;
        c.fill(sp);
      }
    c.lineJoin = 'miter';
  }
  // rubble where generated stone walls break off
  {
    const gen = new Set([...GEN.hw.map(i => 'h' + i), ...GEN.vw.map(i => 'v' + i)]),
      deg = new Map(),
      K = (x, y) => x + ',' + y,
      inc = k => deg.set(k, (deg.get(k) || 0) + 1),
      gens = [];
    // intact walls along a big drop (castle walls, towers) never shed rubble
    const tall = (x, y, h) => {
      const A_ = h ? (y - 1) * W + x : y * W + x - 1,
        B_ = y * W + x;
      return (h ? y > 0 && y < H : x > 0 && x < W) && Math.abs(S.e[A_] - S.e[B_]) >= CLF;
    };
    for (const [x, y, h] of [...brk, ...fen]) {
      inc(K(x, y));
      inc(h ? K(x + 1, y) : K(x, y + 1));
    }
    for (const m of [1, 2, 3])
      for (const [x, y, h] of segs[m]) {
        const a = K(x, y),
          b = h ? K(x + 1, y) : K(x, y + 1);
        inc(a);
        inc(b);
        if (m === 3 && gen.has((h ? 'h' : 'v') + (h ? y * W + x : y * (W + 1) + x)) && !tall(x, y, h))
          gens.push([x, y, h, a, b]);
      }
    for (const [, , , a, b] of doors.map(d => [0, 0, 0, K(d[0], d[1]), d[2] ? K(d[0] + 1, d[1]) : K(d[0], d[1] + 1)])) {
      inc(a);
      inc(b);
    }
    const rp = new Path2D(),
      rh = new Path2D(),
      rs = new Path2D(),
      col = MAT[3].col;
    for (const [x, y, h, a, b] of gens)
      for (const [k, vx, vy] of [
        [a, x, y],
        [b, h ? x + 1 : x, h ? y : y + 1]
      ]) {
        if (deg.get(k) !== 1) continue;
        const n = 4 + Math.floor(hash(vx, vy, 2330) * 3);
        for (let q = 0; q < n; q++) {
          const an = hash(vx, vy, 2331 + q) * 6.283,
            d = 0.08 + 0.32 * hash(vx, vy, 2341 + q),
            X = vx + Math.cos(an) * d,
            Y = vy + Math.sin(an) * d,
            R = 0.035 + 0.05 * hash(vx, vy, 2351 + q),
            sd2 = vx * 97 + vy * 31 + q;
          rs.moveTo(X - lx * R * 0.6 + R, Y - ly * R * 0.6);
          rs.ellipse(X - lx * R * 0.6, Y - ly * R * 0.6, R, R * 0.8, 0, 0, 7);
          for (let j = 0; j < 5; j++) {
            const a2 = ((j + hash(sd2, j, 1) * 0.5) / 5) * 6.283,
              r2 = R * (0.65 + 0.6 * hash(sd2, j, 2));
            j
              ? rp.lineTo(X + Math.cos(a2) * r2, Y + Math.sin(a2) * r2)
              : rp.moveTo(X + Math.cos(a2) * r2, Y + Math.sin(a2) * r2);
          }
          rp.closePath();
          rh.moveTo(X + lx * R * 0.25 + R * 0.35, Y + ly * R * 0.25);
          rh.arc(X + lx * R * 0.25, Y + ly * R * 0.25, R * 0.35, 0, 7);
        }
      }
    c.fillStyle = `rgba(${th.sh},.3)`;
    c.fill(rs);
    c.fillStyle = col;
    c.fill(rp);
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * iz;
    c.stroke(rp);
    c.fillStyle = 'rgba(255,250,235,.35)';
    c.fill(rh);
  }
  // doors: jamb posts at both ends, a plank leaf swung open from the hinge, and a faint swing arc
  for (const [x, y, h, v] of doors) {
    const mat = v & 3 || 1,
      M = MAT[mat],
      A = [x, y],
      B = h ? [x + 1, y] : [x, y + 1],
      hf = v & 8 ? 1 : 0,
      sf = v & 16 ? 1 : 0,
      hin = hf ? B : A,
      oth = hf ? A : B,
      ux = Math.sign(oth[0] - hin[0]),
      uy = Math.sign(oth[1] - hin[1]),
      nx = h ? 0 : sf ? 1 : -1,
      ny = h ? (sf ? 1 : -1) : 0,
      Lf = 0.9,
      Td = 0.085;
    c.globalAlpha = 0.35;
    c.strokeStyle = ink;
    c.lineWidth = LWn(z) * 0.8 * iz;
    c.setLineDash([0.07, 0.06]);
    const a0 = Math.atan2(uy, ux),
      a1 = Math.atan2(ny, nx),
      df = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    c.beginPath();
    c.arc(hin[0], hin[1], Lf, a0, a1, df < 0);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
    const lf = new Path2D(),
      px = -ny,
      py = nx;
    lf.moveTo(hin[0] + (px * Td) / 2, hin[1] + (py * Td) / 2);
    lf.lineTo(hin[0] + nx * Lf + (px * Td) / 2, hin[1] + ny * Lf + (py * Td) / 2);
    lf.lineTo(hin[0] + nx * Lf - (px * Td) / 2, hin[1] + ny * Lf - (py * Td) / 2);
    lf.lineTo(hin[0] - (px * Td) / 2, hin[1] - (py * Td) / 2);
    lf.closePath();
    c.fillStyle = '#8a6a48';
    c.fill(lf);
    c.strokeStyle = ink;
    c.lineWidth = LWm(z) * 0.7 * iz;
    c.stroke(lf);
    c.globalAlpha = 0.4;
    c.lineWidth = LWn(z) * 0.6 * iz;
    c.beginPath();
    c.moveTo(hin[0] + nx * 0.1, hin[1] + ny * 0.1);
    c.lineTo(hin[0] + nx * (Lf - 0.08), hin[1] + ny * (Lf - 0.08));
    c.stroke();
    c.globalAlpha = 1;
    for (const p of [A, B]) {
      const s = M.t * 1.15;
      c.fillStyle = ink;
      c.fillRect(p[0] - s / 2 - O, p[1] - s / 2 - O, s + 2 * O, s + 2 * O);
      c.fillStyle = M.col;
      c.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
    }
  }
  c.restore();
}
