// Generated walls never sit on or run across a cliff. A wall along a drop of 7.5 ft or more is removed (the cliff already
// does its job), and where a wall line meets a cliff it stops a square short on the high side rather than running down the
// face. Walls beside floors (watchtowers, buildings) or along a chasm (a railing at the edge) are left alone, and
// hand-painted walls are never touched. Nor are a castle's (GEN.wo): it stands on a cliff because it was built there.
function wallFix() {
  const kh = new Set(),
    kv = new Set();
  for (const p of GEN.wo || []) for (let k = 0; k < p.ed.length; k += 3) (p.ed[k] ? kv : kh).add(p.ed[k + 1]);
  const {e} = S,
    cliff = (a, b) => !S.f[a] && !S.f[b] && S.t[a] !== 5 && S.t[b] !== 5 && Math.abs(e[a] - e[b]) >= CLF,
    hi = (a, b) => cliff(a, b) && e[a] > e[b],
    kill = [];
  for (const k of new Set(GEN.hw)) {
    if (!S.hw[k] || kh.has(k)) continue;
    const x = k % W,
      y = (k / W) | 0;
    if (y < 1 || y >= H) continue;
    const A = (y - 1) * W + x,
      B = y * W + x;
    if (cliff(A, B)) {
      kill.push(['h', k]);
      continue;
    }
    for (const dx of [-1, 1]) {
      const X = x + dx;
      if (X < 0 || X >= W) continue;
      if (hi(A, (y - 1) * W + X) || hi(B, y * W + X)) {
        kill.push(['h', k]);
        break;
      }
    }
  }
  for (const k of new Set(GEN.vw)) {
    if (!S.vw[k] || kv.has(k)) continue;
    const x = k % (W + 1),
      y = (k / (W + 1)) | 0;
    if (x < 1 || x >= W) continue;
    const A = y * W + x - 1,
      B = y * W + x;
    if (cliff(A, B)) {
      kill.push(['v', k]);
      continue;
    }
    for (const dy of [-1, 1]) {
      const Y = y + dy;
      if (Y < 0 || Y >= H) continue;
      if (hi(A, Y * W + x - 1) || hi(B, Y * W + x)) {
        kill.push(['v', k]);
        break;
      }
    }
  }
  for (const [d, k] of kill) (d === 'h' ? S.hw : S.vw)[k] = 0;
  return kill.length;
}
// The walls and stairs the last scene made go. Castle walls pasted by hand (own, 20b) stay.
function clearStruct() {
  GEN.hw.forEach(i => {
    if (i < S.hw.length) S.hw[i] = 0;
  });
  GEN.vw.forEach(i => {
    if (i < S.vw.length) S.vw[i] = 0;
  });
  ST = ST.filter(q => !GEN.st.some(g => g.x === q.x && g.y === q.y));
  const wo = (GEN.wo || []).filter(p => p.own);
  GEN = {hw: [], vw: [], st: [], ...(wo.length ? {wo} : {})};
}
// A scene that brings its own season (Frozen pass: winter) hands it back to summer when the next scene has none.
// A scene's chasm style (the Cliff road's sea of cloud) remembers the one it replaced (chsPrev) and the next scene without
// one puts it back; both are saved with the UI state (26-app), so this survives a reload.
let lookSsn = false,
  lookWx = false,
  lookChs = false,
  chsPrev = '0';
function lookChasm(v) {
  if (!$('#scl').checked) return;
  if (v) {
    if (!lookChs) chsPrev = $('#chs').value;
    $('#chs').value = v;
    lookChs = true;
  } else if (lookChs) {
    $('#chs').value = chsPrev;
    lookChs = false;
  }
}
function applyLook(nm) {
  const L = SLOOK[nm];
  if (!L || !$('#scl').checked) return;
  $('#thm').value = L[0];
  $('#tod').value = L[2] || 'd';
  if (L[3]) {
    $('#ssn').value = L[3];
    lookSsn = true;
  } else if (lookSsn) {
    $('#ssn').value = 's';
    lookSsn = false;
  }
  if (L[4]) {
    $('#wx').value = L[4];
    lookWx = true;
  } else if (lookWx) {
    $('#wx').value = 'none';
    lookWx = false;
  }
  lookChasm(L[5]);
  wxUI();
  setTheme();
  $('#sty').value = L[1];
  lookUI();
  lookSync();
}
// Biomes a generator painted carry flag 1024 in S.g, so the next scene can take them away again.
// Buildings a scene made go with it; ones drawn by hand are taken down first and put up again on the new ground afterwards.
// o (for combined scenes, 25b-combine): list, a recipe in place of SC2[nm]; sd, the seed; noPush, part of a bigger undo step;
// keepStruct, keep the walls and stairs an earlier scene in the same run made; noLook, leave the look to the caller;
// cen, the scene's centre [x,y] in place of its region's middle; lay, layouts picked by hand {scene name: layout}.
let GOT = {}; // the layouts of the last scene run, by scene name (layNote)
function runScene(nm, o) {
  o = o || {};
  if (!o.noPush) push();
  const sd = o.sd != null ? o.sd | 0 : +$('#gsd').value | 0,
    RG = reg || [0, 0, W - 1, H - 1],
    list = (gmClear(RG), o.list || SC2[nm]),
    keepB = BL.filter(b => !b.g && inReg(b.x0, b.y0));
  keepB.forEach(bRestore);
  BL = BL.filter(b => !(b.g && inReg(b.x0, b.y0)));
  PR = PR.filter(p => !(p.g && inReg(p.x | 0, p.y | 0)));
  if (!o.keepStruct) clearStruct();
  obDropGen();
  for (let i = 0; i < W * H; i++)
    if (!S.l[i] && inReg(i % W, (i / W) | 0)) {
      if (S.g[i] & 1024) S.b[i] = 0;
      S.e[i] = S.t[i] = S.r[i] = S.g[i] = S.f[i] = S.c[i] = 0;
    }
  LAYW = o.lay || null;
  layInit(RG, sd);
  if (o.cen) {
    LAY.cx = o.cen[0];
    LAY.cy = o.cen[1];
  }
  LAY.nm = nm;
  LAY.part = !!(o.cen || o.scn || reg);
  SCN = true;
  // each step's seed comes from the map seed and the step's name (and which use of that name it is), so adding, removing
  // or skipping a step leaves the others as they were
  const used = {};
  try {
    list.forEach(([ty, sc, am, opt]) => {
      const n = (used[ty] = (used[ty] || 0) + 1),
        s = seedOf(sd, ty + '#' + n);
      if (SCF[ty]) SCF[ty](RG, s, am, opt);
      else gen(ty, sc || 12, am, s, true);
    });
    wallFix();
    // props scattered by a later step can land on stairs placed earlier
    {
      const K = new Set(ST.map(s => s.y * W + s.x));
      PR = PR.filter(p => p.bid || !K.has((p.y | 0) * W + (p.x | 0)));
    }
  } finally {
    GOT = LAY.got || {};
    LAY = null;
    LAYW = null;
    SCN = false;
  }
  if (nm === 'swamp')
    for (let i = 0; i < W * H; i++)
      if (!S.l[i] && inReg(i % W, (i / W) | 0)) {
        S.b[i] = 7;
        S.g[i] |= 1024;
      }
  keepB.forEach(b => bBuild(b));
  // footpaths clear the ground they cross, whatever later steps scattered over them: cover, loose rocks and bushes
  for (let i = 0; i < W * H; i++) if (S.c[i] & 16 && S.r[i] && !S.l[i] && inReg(i % W, (i / W) | 0)) setRough(i, 0);
  PR = PR.filter(p => p.o || p.bid || (p.t !== 'r' && p.t !== 'b') || !(S.c[(p.y | 0) * W + (p.x | 0)] & 16));
  // the roads and trails the scene laid can be edited from here on: each keeps its squares as the scene left them
  obRebase();
  for (const q of OB) if (q.g && !q.fz) obFreeze(q);
  if (!o.noLook) applyLook(nm);
  ONMAP = o.scn ? {...o.scn, l: o.scn.s.map(k => GOT[k] || '')} : scnAdd(nm, !o.noLook && reg, GOT[nm]);
  notesUI();
  render();
  autosave();
}
let lastGen = null;
const G1 = ty => {
  lastGen = () => gen(ty, +$('#gsc').value, +$('#gam').value, +$('#gsd').value | 0);
  pvRun(lastGen);
};
$('#gb').onclick = () => G1($('#gbase').value);
$('#ga').onclick = () => G1($('#gadd').value);
// Generate and the scene lists are wired in 25b-combine (a scene on its own, or combined with a second)
// the dice: a new seed, then the scenes chosen in the lists beside it
// (a scene with several layouts gets one it has not shown lately)
const DEALT = {};
function rollSeed() {
  const k = $('#gsn').value,
    A = LAYOUTS[k],
    D0 = (DEALT[k] = DEALT[k] || []);
  let s = 0;
  for (let n = 0; n < 40; n++) {
    s = (Math.random() * 9999) | 0;
    if (!A || !D0.includes(layDeal(k, s))) break;
  }
  if (A) {
    D0.push(layDeal(k, s));
    while (D0.length > A.length - 2) D0.shift();
  }
  $('#gsd').value = s;
}
$('#rnd').onclick = () => {
  rollSeed();
  $('#gs').onclick();
};
$('#clr').onclick = () => {
  push();
  if (!reg) {
    ONMAP = null;
    notesUI();
  }
  BL = BL.filter(b => !(b.g && inReg(b.x0, b.y0)));
  PR = PR.filter(p => !(p.g && inReg(p.x | 0, p.y | 0)));
  clearStruct();
  obDropGen();
  // buildings and shapes made by hand keep their floors and heights
  const own = new Set(OB.flatMap(o => o.cells || []));
  for (const b of BL) for (const [x, y] of bSqs(b)) own.add(y * W + x);
  for (let i = 0; i < W * H; i++)
    if (!S.l[i] && !own.has(i) && inReg(i % W, (i / W) | 0)) {
      if (S.g[i] & 1024) S.b[i] = 0;
      S.e[i] = S.t[i] = S.r[i] = S.g[i] = S.f[i] = 0;
    }
  render();
  autosave();
};
$('#rgx').onclick = () => {
  reg = null;
  rmask = null;
  render();
};
$('#cfb').onclick = () => {
  push();
  for (let i = 0; i < W * H; i++) {
    if (S.l[i] || !(S.g[i] & 67) || !inReg(i % W, (i / W) | 0)) continue;
    S.e[i] = 0;
    S.g[i] &= ~67;
  }
  render();
  autosave();
};
$('#cft').onclick = () => {
  push();
  clearAdd($('#gadd').value);
  render();
  autosave();
};
// Invert heights: high ground becomes low and low becomes high (mirrored between the lowest and highest square in the
// region). Buildings come down first and go up again on the new ground; stairs turn to climb the other way; shapes
// remember the inverted ground; water left above the water level dries out.
$('#inv').onclick = () => {
  const cells = [];
  for (let i = 0; i < W * H; i++) if (inReg(i % W, (i / W) | 0)) cells.push(i);
  if (!cells.length) return;
  push();
  const BB = BL.filter(b => inReg(b.x0, b.y0));
  BB.forEach(bRestore);
  let lo = 99,
    hi = -99;
  for (const i of cells) {
    lo = Math.min(lo, S.e[i]);
    hi = Math.max(hi, S.e[i]);
  }
  const inv = v => cl(lo + hi - v, -8, 24),
    K = new Set(cells),
    e0 = S.e.slice(),
    // a stair square sits at its foot: once the flight runs the other way its foot is where its top was, so it takes the
    // inverted height of the square it used to climb onto
    stE = s => {
      const X = s.x + SDX[s.d],
        Y = s.y + SDY[s.d];
      return inv(X < 0 || Y < 0 || X >= W || Y >= H ? e0[s.y * W + s.x] : e0[Y * W + X]);
    },
    SE = new Map();
  for (const s of ST) if (K.has(s.y * W + s.x) && s.k !== 'l') SE.set(s.y * W + s.x, stE(s));
  for (const i of cells) {
    S.e[i] = SE.has(i) ? SE.get(i) : inv(S.e[i]);
    if (S.t[i] === 3 && S.e[i] > wmax()) S.t[i] = 0;
  }
  // retaining walls face the drop from its high side, which is now the other side
  {
    const mw = cells.filter(i => S.c[i] & 64);
    for (const i of mw) S.c[i] &= ~64;
    for (const i of mw) {
      const x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X;
        if (S.e[j] - S.e[i] >= CLF && S.t[j] < 3) S.c[j] |= 64;
      }
    }
  }
  for (const s of ST)
    if (K.has(s.y * W + s.x) && s.k !== 'l') {
      s.d = (s.d + 2) % 4;
      if (s.k === 'c') [s.a0, s.a1] = [s.a1, s.a0];
    }
  for (const o of OB) {
    for (const A of [o.u, o.fz])
      if (A) {
        const SA = new Map();
        for (const s of A.st || []) if (s.k !== 'l') SA.set(s.y * W + s.x, stE(s));
        A.c.forEach((i, k) => {
          if (K.has(i)) A.e[k] = SA.has(i) ? SA.get(i) : inv(A.e[k]);
        });
      }
    for (const A of [o.u && o.u.st, o.fz && o.fz.st])
      if (A)
        for (const s of A)
          if (s.k !== 'l') {
            s.d = (s.d + 2) % 4;
            if (s.k === 'c') [s.a0, s.a1] = [s.a1, s.a0];
          }
    if (o.k === 'terrace') o.h = inv(o.h);
    if (o.k === 'flight' && o.set && o.e1 != null) o.e1 = inv(o.e1);
  }
  BB.forEach(b => bBuild(b));
  render();
  autosave();
  flash('Heights inverted' + (reg ? ' in the region.' : '.'));
};
$('#smb').onclick = () => {
  push();
  const n = S.e.slice();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!inReg(x, y)) continue;
      const i = y * W + x,
        v = S.e[i];
      let s = 0,
        c = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const u = S.e[ny * W + nx];
          if (Math.abs(u - v) <= 3) {
            const w = dx || dy ? 1 : 2;
            s += u * w;
            c += w;
          }
        }
      n[i] = Math.round(s / c);
    }
  S.e = n;
  for (let i = 0; i < W * H; i++) if (S.t[i] === 3 && S.e[i] > wmax()) S.t[i] = 0;
  render();
  autosave();
};
const gtc = () => {
  $('#rampL').style.display = $('#gbase').value === 'plat' ? '' : 'none';
};
$('#gbase').onchange = gtc;
gtc();
// A message over the map, until the next one; act [label, what it does] adds a button to it. flash (26) shows one for a while.
let sayT = 0;
const say = (t, act) => {
  clearTimeout(sayT);
  const m = $('#msg');
  m.textContent = t;
  if (act) {
    const b = document.createElement('button');
    b.textContent = act[0];
    b.onclick = () => {
      say('');
      act[1]();
    };
    m.append(b);
  }
  m.parentNode.style.display = t ? '' : 'none';
};
