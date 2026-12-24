// ===== Obstacles and opportunities =====
// Complexity (Low / Standard / Set piece) scales how many features a scene gets. Party level scales cliffs and terraces
// (10 ft steps at levels 1-4, 20 ft at 5-10, 40 ft at 11-20) so climbing, jumping and flying keep mattering.
const tierN = () => +$('#gtier').value || 2,
  tierK = () => [0, 0.45, 1, 1.6][tierN()],
  vsK = () => [0, 1, 2, 4][+$('#glvl').value || 1],
  hgt = u => Math.max(1, Math.round(u * vsK() * Math.max(0.25, hK()))),
  keepMask = () => {
    const m = new Uint8Array(W * H);
    if (GEN.keep) for (const i of GEN.keep) m[i] = 1;
    return m;
  };
// How readily water gathers on each square, 0 to about 1: near water (and not far above it), in hollows lower than the ground
// round them, on the lowest ground of the map, and more in open country than among cliffs, rock and trees.
function wetMap(RG) {
  const {e, t} = S,
    N = W * H,
    dW = new Float32Array(N).fill(99),
    wl = new Float32Array(N),
    q = [];
  RG = RG || [0, 0, W - 1, H - 1];
  for (let i = 0; i < N; i++)
    if (t[i] === 3) {
      dW[i] = 0;
      wl[i] = e[i];
      q.push(i);
    }
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    if (dW[i] >= 10) continue;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (t[j] >= 4 || Math.abs(e[j] - e[i]) >= CLF) continue;
      if (dW[j] > dW[i] + 1) {
        dW[j] = dW[i] + 1;
        wl[j] = wl[i];
        q.push(j);
      }
    }
  }
  const bl = blurE(5),
    occ = new Float32Array(N);
  let emin = 99,
    emax = -99;
  const clf = i => {
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X >= 0 && Y >= 0 && X < W && Y < H && t[Y * W + X] !== 3 && Math.abs(e[Y * W + X] - e[i]) >= CLF) return 1;
    }
    return 0;
  };
  for (let i = 0; i < N; i++) {
    if (t[i] < 3) {
      if (e[i] < emin) emin = e[i];
      if (e[i] > emax) emax = e[i];
    }
    occ[i] = t[i] === 2 || t[i] >= 4 || S.f[i] || (t[i] < 3 && clf(i)) ? 1 : 0;
  }
  for (const p of PR)
    if (p.t === 't' || p.t === 'b' || p.t === 'k' || isCamp(p)) {
      const x = p.x | 0,
        y = p.y | 0;
      if (x >= 0 && y >= 0 && x < W && y < H) occ[y * W + x] = 1;
    }
  // openness: share of free squares within 3
  const sat = new Float32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      row += occ[y * W + x];
      sat[(y + 1) * (W + 1) + x + 1] = sat[y * (W + 1) + x + 1] + row;
    }
  }
  const box = (x0, y0, x1, y1) => {
    x0 = cl(x0, 0, W);
    x1 = cl(x1, 0, W);
    y0 = cl(y0, 0, H);
    y1 = cl(y1, 0, H);
    return [
      sat[y1 * (W + 1) + x1] - sat[y0 * (W + 1) + x1] - sat[y1 * (W + 1) + x0] + sat[y0 * (W + 1) + x0],
      (x1 - x0) * (y1 - y0)
    ];
  };
  const out = new Float32Array(N),
    span = Math.max(4, emax - emin);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (t[i] >= 3) continue;
      const [o, n] = box(x - 3, y - 3, x + 4, y + 4),
        open = 1 - cl((o / Math.max(1, n)) * 2.2, 0, 1),
        near = dW[i] < 99 ? Math.exp(-(dW[i] - 1) / 3.4) * (e[i] - wl[i] <= 3 ? 1 : 0.25) : 0,
        low = cl((bl[i] - e[i]) / 2.5, 0, 1),
        glow = 1 - cl((e[i] - emin) / span, 0, 1);
      out[i] = cl((0.7 * near + 0.55 * low + 0.25 * glow) * (0.45 + 0.55 * open) * 1.3, 0, 1.2);
    }
  return out;
}
// Cause and effect: water gathers into mud by banks, in hollows and across open flats (and reeds grow at shallow edges in
// wet country); loose scree gathers at the foot of cliffs.
function ecology(RG, sd) {
  const {e, t} = S,
    cand = [],
    km = keepMask(),
    WM = wetMap(RG),
    DK = dK(),
    wetSet = LAY && LAY.nm === 'swamp';
  if (LAY) LAY.wm = WM;
  // climate: dry country gathers drifted sand in its hollows instead of mud, winter gathers snowdrifts
  const L0 = SLOOK[LAY && LAY.nm] || [],
    look = $('#scl').checked && L0[0],
    thm = look ? L0[0] : $('#thm').value,
    win = look ? L0[3] === 'w' : $('#ssn').value === 'w',
    dryC = thm === 'badlands' || thm === 'desert',
    hol = win ? 9 : dryC ? 10 : 3;
  for (let y = RG[1]; y <= RG[3]; y++)
    for (let x = RG[0]; x <= RG[2]; x++) {
      const i = y * W + x;
      if (S.l[i] || S.r[i] || S.f[i] || km[i] || t[i] >= 3 || S.c[i] & 32 || !inReg(x, y)) continue;
      let bank = 0,
        foot = 0;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X;
        if (t[j] === 3 && e[i] - e[j] <= 2) bank = 1;
        if (e[j] - e[i] >= CLF && t[j] < 5) foot = 1;
      }
      // wetness times a slow patch noise: some shores stay firm, others spread into broad bog (pools, not rings)
      const w = WM[i] * (1.7 * vn(x * 0.15, y * 0.15, sd + 551) - 0.15) + (vn(x * 0.7, y * 0.7, sd + 554) - 0.5) * 0.16;
      if (bank && !win && (wetSet || WM[i] > 0.45) && vn(x * 0.5, y * 0.5, sd + 555) > 0.66 - 0.08 * (DK - 1))
        cand.push([i, 7]);
      else if (w > (bank ? 0.62 : 0.72 + (dryC ? 0.12 : 0)) - 0.09 * (DK - 1)) cand.push([i, bank && !win ? 3 : hol]);
      else if (foot && vn(x * 0.4, y * 0.4, sd + 552) > 0.5 && hash(x, y, sd + 553) < 0.7 * DK) cand.push([i, 1]);
    }
  if (DK < 0.13) return;
  for (const [i, v] of cand) {
    if (v === 3) setRough(i, 3);
    else S.r[i] = v;
  }
}
// Cheapest walk (4 directions, Dijkstra) from s0 to the first square isGoal accepts. Difficult ground costs 2, brambles 3,
// swimming 3; cliffs, rock and walls block (doors and stairs don't). onRoad: a road square counts this much instead. dead: squares to keep off. Returns {path (goal first), cost}.
const RCOST = [1, 2, 1, 2, 2, 3, 2, 2, 2, 2, 2, 1];
function wallBetween(i, j) {
  const x = i % W,
    y = (i / W) | 0,
    X = j % W,
    Y = (j / W) | 0,
    v = Y === y ? S.vw[y * (W + 1) + Math.max(x, X)] : S.hw[Math.max(y, Y) * W + x];
  return v & 3 && !(v & 4) && !(v & 64);
}
function walkRoute(s0, isGoal, onRoad, dead) {
  const N = W * H,
    Dd = new Float64Array(N).fill(1e9),
    from = new Int32Array(N).fill(-1),
    hp = [],
    stm = new Uint8Array(N),
    hpush = (i, d) => {
      hp.push([d, i]);
      let k = hp.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hp[p][0] <= hp[k][0]) break;
        [hp[p], hp[k]] = [hp[k], hp[p]];
        k = p;
      }
    },
    hpop = () => {
      const top = hp[0],
        last = hp.pop();
      if (hp.length) {
        hp[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1,
            r = l + 1;
          let m = k;
          if (l < hp.length && hp[l][0] < hp[m][0]) m = l;
          if (r < hp.length && hp[r][0] < hp[m][0]) m = r;
          if (m === k) break;
          [hp[m], hp[k]] = [hp[k], hp[m]];
          k = m;
        }
      }
      return top;
    };
  if (s0 < 0 || s0 >= N || S.t[s0] >= 4) return null;
  for (const s of ST) if (s.x >= 0 && s.y >= 0 && s.x < W && s.y < H) stm[s.y * W + s.x] = 1;
  Dd[s0] = 0;
  hpush(s0, 0);
  let goal = -1;
  while (hp.length) {
    const [d, i] = hpop();
    if (d > Dd[i]) continue;
    if (isGoal(i)) {
      goal = i;
      break;
    }
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H || !inReg(X, Y)) continue;
      const j = Y * W + X;
      if ((S.t[j] >= 4 && !S.f[j]) || (dead && dead[j])) continue;
      if (Math.abs(S.e[j] - S.e[i]) >= CLF && !stm[i] && !stm[j]) continue;
      if (wallBetween(i, j)) continue;
      const nd = d + (onRoad && S.c[j] & 48 ? onRoad : S.t[j] === 3 && !S.f[j] ? 3 : RCOST[S.r[j]] || 1);
      if (nd < Dd[j]) {
        Dd[j] = nd;
        from[j] = i;
        hpush(j, nd);
      }
    }
  }
  if (goal < 0) return null;
  const path = [];
  for (let i = goal; i >= 0; i = from[i]) path.push(i);
  return {path, cost: Dd[goal]};
}
SCF.ecology = (RG, sd) => ecology(RG, sd);
SCF.connect = (RG, sd) => connect(RG, sd);
