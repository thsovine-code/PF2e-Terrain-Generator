const $ = s => document.querySelector(s),
  cv = $('#cv');
let W = 80,
  H = 60,
  S,
  view = {x: 0, y: 0, z: 14},
  tool = 'elev',
  und = [],
  red = [],
  cw = 1,
  ch = 1,
  dpr = 1,
  drag = false,
  pan = null,
  pinch = null,
  ptrs = new Map(),
  reg = null,
  rmask = null,
  PR = [],
  ST = [],
  touched = new Set(),
  hv = null,
  start,
  cur,
  last;
const CLF = 3,
  K = ['e', 't', 'r', 'l', 'hw', 'vw', 'g', 'k', 'b', 'f', 'c'];

// ---- What the numbers in the grids mean ----
// Saved maps hold these numbers, so a code can be added but never changed. The drawing code for the graphics card (12) has its own
// copies of the terrain ones.
// S.t, terrain. Below WATER is ground to stand on; ROCK and CHASM can't be walked at all.
const GRASS = 0,
  DIRT = 1,
  STONE = 2,
  WATER = 3,
  ROCK = 4,
  CHASM = 5;
// S.f, floors (0: none)
const F_WOOD = 1,
  F_STONE = 2,
  F_FLAGS = 3;
// S.r, ground cover (0: none): BUSH is undergrowth, THORN brambles, SNOW a drift, SAND loose sand. See setRough (03) for mud.
const R_ROCKS = 1,
  R_GRASS = 2,
  R_MUD = 3,
  R_BUSH = 4,
  R_THORN = 5,
  R_ICE = 6,
  R_REEDS = 7,
  R_RUBBLE = 8,
  R_SNOW = 9,
  R_SAND = 10,
  R_CROP = 11;
// S.b, biomes painted over the map's own (0): one more than their place in BK. 4 was once Night and is a second meadow.
const B_MEADOW4 = 4,
  B_MOUNTAIN = 3,
  B_SNOW = 5,
  B_DESERT = 6,
  B_SWAMP = 7;
// S.c, bits: how thick litter lies (0 to 3), footpaths and trails, roads, both of those, and a stone retaining wall along the square's cliff
const C_LITTER = 3,
  C_TRAIL = 16,
  C_ROAD = 32,
  C_PATH = C_TRAIL | C_ROAD,
  C_REVET = 64;
// S.g, bits: what the terrain generators made here, so that it can be cleared again (G_LAND: any shape of the land), and G_BIOME, a
// biome painted by a scene
const G_HILLS = 1,
  G_LEDGES = 2,
  G_RAVINE = 4,
  G_SCAT = 8,
  G_RIVER = 16,
  G_LAKE = 32,
  G_MOUNT = 64,
  G_LAND = G_HILLS | G_LEDGES | G_MOUNT,
  G_CAVE = 128,
  G_CHASM = 256,
  G_BIOME = 1024;
// S.hw and S.vw, walls along squares' top and left edges (0: none): a material (M_, under the mask W_MAT) and bits. A door has which end
// its hinge is at and which way it swings; BROKEN is a crumbled stub, FENCE low: rails, pickets or a dry-stone wall by material.
const M_PLAIN = 1,
  M_WOOD = 2,
  M_STONE = 3,
  W_MAT = 3,
  W_DOOR = 4,
  W_HINGE = 8,
  W_SWING = 16,
  W_WINDOW = 32,
  W_BROKEN = 64,
  W_FENCE = 128;
let BL = [],
  BSEL = null,
  BDR = null;
const bCopy = b => JSON.parse(JSON.stringify(b)); // buildings (see Buildings below)
const mk = (w, h) => ({
  e: new Int8Array(w * h),
  t: new Uint8Array(w * h),
  r: new Uint8Array(w * h),
  l: new Uint8Array(w * h),
  g: new Uint16Array(w * h),
  k: new Uint8Array(w * h),
  b: new Uint8Array(w * h),
  f: new Uint8Array(w * h),
  c: new Uint8Array(w * h),
  hw: new Uint8Array(w * (h + 1)),
  vw: new Uint8Array((w + 1) * h)
});
S = mk(W, H);
// What the generators made (GEN): hw and vw, wall edges; st, stairs; and where there are any, wo, the outlines of smooth castle
// walls (07b); keep, the squares later props and add-ons stay clear of (streets, yards, doorways); sw, set if ramps may not run
// into the water (22). wo's pieces are shared, not copied: they are never changed once made.
const genCopy = g => {
  const o = {hw: [], vw: [], st: [], ...g};
  for (const k of ['hw', 'vw', 'keep']) if (o[k]) o[k] = o[k].slice();
  o.st = o.st.map(q => ({...q}));
  return o;
};
let ONMAP = null; // the scenes on the map: {s:[names], m:'s' side by side or 'b' blended}

// ---- What a map holds ----
// Its size, its grids (K, in S) and the fields listed here. Undo steps, tabs, autosave and saved files all go through this one
// list, so something new that a map learns to hold needs its line here and nowhere else to be kept by all of them. (Moving and
// copying pieces of a map is 20b-move's.) get takes a copy off the map; set puts one on, and is given undefined by a save from
// before there was such a field; undo: kept in undo steps and tabs, left out of saves.
const HOLDS = {
  // ground painted by hand (09b), GMR points a side in every square, or null
  gm: {
    get: () => (S.gm ? S.gm.slice() : null),
    set: v => {
      S.gm = v ? v.slice() : null;
      GMV++;
    }
  },
  pr: {get: () => PR.map(p => ({...p})), set: v => (PR = (v || []).map(p => ({...p})))}, // props
  st: {get: () => ST.map(s => ({...s})), set: v => (ST = (v || []).map(s => ({...s})))}, // stairs
  bl: {get: () => BL.map(bCopy), set: v => (BL = (v || []).map(bCopy))}, // buildings
  // editable shapes (06b)
  ob: {
    get: () => OB.map(obCopy),
    set: v => {
      OB = (v || []).map(obCopy);
      if (!obById(OSEL)) OSEL = null;
    }
  },
  gen: {get: () => genCopy(GEN), set: v => (GEN = genCopy(v && v.hw ? v : null))}, // what the generators made
  sc: {get: () => ONMAP, set: v => (ONMAP = v || null)}, // the scenes on it
  rg: {undo: true, get: () => (reg ? [...reg] : null), set: v => (reg = v || null)}, // the selected area
  rm: {undo: true, get: () => (rmask ? rmask.slice() : null), set: v => (rmask = v || null)}
};
const snap = () => {
  const o = {W, H};
  for (const k of K) o[k] = S[k].slice();
  for (const k in HOLDS) o[k] = HOLDS[k].get();
  return o;
};
const loadSnap = o => {
  W = o.W;
  H = o.H;
  S = {};
  for (const k of K) S[k] = o[k].slice();
  for (const k in HOLDS) HOLDS[k].set(o[k]);
  notesUI();
  $('#gw').value = W;
  $('#gh').value = H;
  rzUI();
};
const blank = (w, h) => ({W: w, H: h, ...mk(w, h)}); // an empty map, for loadSnap
// While a stroke or a drag is under way (PAINT), line work that is built for the whole map may lag behind it. paced(F,ms): may
// function F's cached result (F.v) be shown again instead of building it afresh? It is rebuilt at most every ms milliseconds,
// never so often that it takes more than about a seventh of the time, and no more than one costly kind a frame, so strokes stay
// smooth on big maps. built(F) notes the size, the time and what it cost. The first frame after the stroke brings all up to date.
const PACE = {fr: 0, at: -1, ms: 0};
const paced = (F, ms) => {
  const now = performance.now();
  if (
    PAINT &&
    F.v !== undefined &&
    F.w === W &&
    F.h === H &&
    (now - F.t < Math.max(ms, 6 * (F.ms || 0)) || (PACE.at === PACE.fr && PACE.ms > 8))
  )
    return true;
  F.t0 = now;
  return false;
};
const built = F => {
  const now = performance.now();
  F.w = W;
  F.h = H;
  F.t = now;
  F.ms = now - F.t0;
  if (PACE.at !== PACE.fr) {
    PACE.at = PACE.fr;
    PACE.ms = 0;
  }
  PACE.ms += F.ms;
};
let pv = null,
  gnOn = false,
  PAINT = false,
  CLIP = null;
// The undo list (und, and red for redo) holds whole maps, at most 40, and between them small steps {look} with only the look
// settings that changed (25c). A map step has look too when it changed both, as a scene does. undRoom(n) drops the oldest.
const undRoom = n => {
  let k = 0;
  for (let i = und.length - 1; i >= 0; i--)
    if (und[i].W && ++k > n) {
      und.splice(0, i + 1);
      break;
    }
  while (und.length > 360 + n) und.shift();
};
const push = () => {
  if (pv && !gnOn) pvEnd(true);
  und.push(snap());
  undRoom(40);
  red = [];
};
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const inReg = (x, y) =>
  !reg || (x >= reg[0] && x <= reg[2] && y >= reg[1] && y <= reg[3] && (!rmask || rmask[y * W + x] === 1));
const SHP = () => (CT[tool] && CT[tool].includes('shp') ? $('#shp').value : 'b'),
  isFill = () => SHP() === 'f';
const isR = () =>
  ![
    'prop',
    'scatter',
    'path',
    'stairs',
    'flight',
    'tshape',
    'road',
    'terrace',
    'oedit',
    'pick',
    'paste',
    'door'
  ].includes(tool) &&
  (tool === 'ramp' || (SHP() !== 'b' && SHP() !== 'f'));
const wmax = () => +$('#wmx').value;
let altK = false;
const rmv = () => $('#rem').checked !== altK;
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Random streams for generators. Every independent part of a generator draws from its own stream, named by what it is
// for (seedOf / rngOf), so changing or adding one part never reshuffles the others. A scene step's seed comes from the
// map seed and the step's name (see runScene), not from its place in the list.
const strH = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h | 0;
};
const seedOf = (sd, label) => (hash(sd | 0, strH(label), 9001) * 2147483647) | 0;
const rngOf = (sd, label) => {
  let q = 0;
  const s = strH(label);
  return () => hash(sd | 0, q++, s);
};
function vn(x, y, s) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    fx = x - xi,
    fy = y - yi,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy),
    a = hash(xi, yi, s),
    b = hash(xi + 1, yi, s),
    c = hash(xi, yi + 1, s),
    d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => vn(x, y, s) * 0.6 + vn(x * 2, y * 2, s + 7) * 0.3 + vn(x * 4, y * 4, s + 13) * 0.1;
// value noise rarely strays far from .5; this stretches it to use its whole range (-.5 to .5), for warps that really bend
const vs = (x, y, s) => Math.max(-0.5, Math.min(0.5, (vn(x, y, s) - 0.5) * 1.7));

const TH = {
  meadow: {
    k: 'm',
    n: ['Grass', 'Dirt', 'Stone', 'Water'],
    t: ['#86ad5f', '#a9906a', '#a2a29b', '#5b94b3'],
    cl: '#2c3320',
    cl2: '#76865c',
    wl: '#3a2f28',
    rg: '#587a3a',
    sh: '20,14,6',
    sw: '#d9eef5'
  },
  badlands: {
    k: 'b',
    n: ['Scrub', 'Red clay', 'Rock', 'Water'],
    t: ['#c4ad66', '#c98558', '#9b8a80', '#5c8f95'],
    cl: '#3a1d12',
    cl2: '#a2694a',
    wl: '#3a2a22',
    rg: '#8c5a3a',
    sh: '40,14,0',
    sw: '#e8e0cc'
  },
  mountain: {
    k: 'o',
    n: ['Alpine grass', 'Scree', 'Granite', 'Meltwater'],
    t: ['#7d9068', '#8f8a82', '#6f7378', '#6aa0b8'],
    cl: '#23262b',
    cl2: '#6a6f77',
    wl: '#2d2a28',
    rg: '#5a5d62',
    sh: '14,16,24',
    sw: '#e4f1f6',
    hi: [238, 240, 244],
    tk: 0.07
  },
  night: {
    k: 'n',
    n: ['Grass', 'Dirt', 'Stone', 'Water'],
    t: ['#2f4a3f', '#4a3f4f', '#4b5160', '#26456b'],
    cl: '#0b0f1a',
    cl2: '#3b4663',
    wl: '#10121c',
    rg: '#1f3329',
    sh: '4,6,20',
    sw: '#6f8fc4',
    hi: [140, 170, 230],
    tk: 0.06
  },
  snow: {
    k: 's',
    n: ['Snow', 'Packed dirt', 'Frozen rock', 'Ice'],
    t: ['#eef3f8', '#c9b9a6', '#8d9cae', '#a9d3e8'],
    cl: '#2d3a4d',
    cl2: '#7a8ca3',
    wl: '#35404f',
    rg: '#b7c6d6',
    sh: '30,50,90',
    sw: '#ffffff',
    hi: [255, 255, 255],
    tk: 0.03
  }
};
TH.swamp = {
  k: 'w',
  n: ['Mossy ground', 'Mud', 'Stone', 'Murky water'],
  t: ['#6f8a4a', '#6b5a3e', '#7d8070', '#4d6b4a'],
  cl: '#23301f',
  cl2: '#6a7a50',
  wl: '#2e2a22',
  rg: '#4a6034',
  sh: '20,34,16',
  sw: '#b9d39a',
  hi: [210, 225, 170],
  tk: 0.04
};
// Verdant: deep, saturated greens and warm dark earth, for a richer, darker painted look
TH.verdant = {
  k: 'v',
  n: ['Grass', 'Dirt', 'Stone', 'Water'],
  t: ['#4f7d35', '#7b5b3a', '#858680', '#2f7290'],
  cl: '#182014',
  cl2: '#4f6b3a',
  wl: '#2a2018',
  rg: '#3c5c29',
  sh: '12,16,6',
  sw: '#a6d6dc',
  hi: [205, 232, 170],
  tk: 0.06
};
delete TH.night;
TH.desert = {
  k: 'd',
  n: ['Sand', 'Packed earth', 'Sandstone', 'Oasis water'],
  t: ['#e0c88f', '#c49a6c', '#b08d6a', '#5fa6b0'],
  cl: '#4a3220',
  cl2: '#b98a5e',
  wl: '#4a3a2c',
  rg: '#9a7b52',
  sh: '70,40,10',
  sw: '#f4ecd2',
  hi: [255, 244, 214],
  tk: 0.05
};
{
  const EX = {
    v: ['#3c3c35', '#080a07'],
    m: ['#4a4743', '#0b0d12'],
    b: ['#4a3a32', '#120a08'],
    o: ['#34383d', '#0a0c10'],
    n: ['#1c1f2b', '#05060a'],
    s: ['#566073', '#0b1018'],
    d: ['#5a4636', '#120a06'],
    w: ['#3b3a30', '#0a0f0a']
  };
  for (const k in TH) {
    const q = TH[k];
    q.t.push(...EX[q.k]);
    q.t.push(
      q.k === 'n' ? '#5b4630' : '#a67c4e',
      q.k === 'n' ? '#4b4e58' : '#a19f98',
      q.k === 'n' ? '#474950' : '#9b968b'
    );
    q.n.push('Rock wall (solid)', 'Chasm (fall)', 'Wood floor', 'Stone floor', 'Loose flagstones');
  }
}
for (const k in TH) {
  TH[k].kind = TH[k].k;
  TH[k].snow = TH[k].k === 's';
}
// One ink per theme for every outline; a bank colour for the pale band along water; a light colour grade.
{
  const X = {
    verdant: ['#15190e', '#8a744c', '#a9cf7c'],
    meadow: ['#2a2418', '#cfc29c', '#ffe2a8'],
    badlands: ['#34211a', '#dcc297', '#ffc890'],
    mountain: ['#22262b', '#bdb8aa', '#cfe0ff'],
    snow: ['#26303d', '#e8eef3', '#d6e6ff'],
    desert: ['#3a2a1c', '#ecdcb0', '#ffd79a'],
    swamp: ['#1f2618', '#7f6e4e', '#d4e6a8']
  };
  for (const k in TH) {
    const q = X[k] || X.meadow;
    TH[k].ink = q[0];
    TH[k].bank = q[1];
    TH[k].gr = q[2];
  }
}
// Shared shade and light paints: cast shadows, prop shading and pooled edges lean toward one cool shade colour per theme; lit sides lean toward one warm light colour.
{
  const X = {
    verdant: ['#28465f', '#f0dd8a'],
    meadow: ['#425f94', '#f4dc8c'],
    badlands: ['#5e4f86', '#f8c47c'],
    mountain: ['#3e5a8e', '#f0e4bc'],
    snow: ['#4a6496', '#fff2d8'],
    desert: ['#6e5a8c', '#ffe2a2'],
    swamp: ['#3a5e72', '#e8e294']
  };
  for (const k in TH) {
    const q = X[k] || X.meadow;
    TH[k].shd = q[0];
    TH[k].lit = q[1];
  }
}
let th = TH.meadow;
// Biome indices are stored in maps; index 3 was the old Night biome and now reads as Meadow.
const BK = ['meadow', 'badlands', 'mountain', 'meadow', 'snow', 'desert', 'swamp'];
const mixX = (a, b, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
    x = p(a),
    y = p(b);
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * k)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};
// Winter is a season applied to any theme: snow on open ground, frozen earth, colder stone and water, blue shadows.
const EFF = {};
function eff(T) {
  if (!T) T = TH.meadow;
  if (T.snow || $('#ssn').value !== 'w') return T;
  const key = T.k + 'W';
  if (EFF[key]) return EFF[key];
  const q = {...T, k: key, snow: true, t: [...T.t], n: [...T.n]};
  q.t[0] = '#eef3f8';
  q.t[1] = mixX(T.t[1], '#e2e8ee', 0.4);
  q.t[2] = mixX(T.t[2], '#9aa8ba', 0.35);
  q.t[3] = mixX(T.t[3], '#6fb0c6', 0.35);
  q.hi = [255, 255, 255];
  q.tk = 0.03;
  q.sh = '30,50,90';
  q.sw = '#ffffff';
  q.rg = mixX(T.rg, '#c8d4e0', 0.5);
  q.cl2 = mixX(T.cl2, '#8a9ab0', 0.4);
  q.n[0] = 'Snow';
  q.n[1] = 'Frozen earth';
  q.ink = mixX(T.ink, '#1e2a3a', 0.45);
  q.bank = '#e9eff4';
  q.gr = '#d6e6ff';
  q.shd = '#4a6496';
  q.lit = '#fff2d8';
  return (EFF[key] = q);
}
// With Verdant chosen, ground painted as Meadow (most generated scenes) takes Verdant's deeper paints too.
let VSUB = false;
const TB = bi => (bi ? eff(TH[VSUB && BK[bi - 1] === 'meadow' ? 'verdant' : BK[bi - 1]]) : th);
function setTheme() {
  VSUB = $('#thm').value === 'verdant';
  th = eff(TH[$('#thm').value]);
  names();
}
// Old saves used Snow and Night as themes; they become Winter season and Night time of day.
function applyThemeName(nm) {
  if (nm === 'snow') {
    $('#thm').value = 'meadow';
    $('#ssn').value = 'w';
  } else if (nm === 'night') {
    $('#thm').value = 'meadow';
    $('#tod').value = 'n';
  } else $('#thm').value = TH[nm] ? nm : 'meadow';
  setTheme();
}
const names = () => [...$('#trr').options].forEach((o, i) => (o.textContent = th.n[i]));
const mixH = (a, b, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
    x = p(a),
    y = p(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
};
// ===== One sun =====
// Every surface takes its light from the same sun: its direction (Sun direction), its height above the horizon (set by
// Shadow length, which also sets how far cast shadows reach) and its strength (Sun strength; at 0 the day is overcast).
// sunShade gives a surface's brightness relative to flat open ground (0 = as bright as the ground, below 0 darker) for a
// unit normal (x, y on the map, z up): soft Lambert light from the sun (wrapped, so faces turned away still get a little)
// plus sky light that falls off on standing faces. Cliffs, retaining walls, raised floors, ledges, stair risers, roofs and
// the ground's slopes all use it, so the same facing reads the same everywhere.
// (paint() reads the sliders once and sets SUNH, so the many thousand calls of one frame don't each look them up again)
const SUNW = 0.8;
let SUNK = '',
  SUNV = null,
  SUNH = false;
function sun() {
  if (SUNH) return SUNV;
  const la = +$('#la').value,
    csl = +$('#csl').value,
    lk = +$('#lk').value,
    k = la + '|' + csl + '|' + lk;
  if (k === SUNK) return SUNV;
  const LA = (la * Math.PI) / 180,
    lx = Math.cos(LA),
    ly = Math.sin(LA),
    rise = (1 - csl) * 2.6 + 0.6,
    el = Math.atan(rise / 2),
    ce = Math.cos(el),
    se = Math.sin(el),
    amb = 1 - 0.6 * lk,
    dir = lk;
  SUNK = k;
  SUNV = {lx, ly, LA, lk, csl, rise, el, sx: lx * ce, sy: ly * ce, sz: se, amb, dir, key: k};
  SUNV.I0 = 1;
  SUNV.I0 = sunI(0, 0, 1);
  // how strongly a gentle slope reads (1 at the default settings): scales the ground's slope and terrace shading
  SUNV.sc = (slopeLight(-lx, -ly) - slopeLight(lx, ly)) / 0.19;
  // how much of open ground's light is sunlight (1 at the default settings): a cast shadow takes that away, so it is as deep
  SUNV.cf = (SUNV.dir * Math.max(0, (se + SUNW) / (1 + SUNW))) / SUNV.I0 / 0.437;
  return SUNV;
}
function sunI(nx, ny, nz) {
  const s = SUNV,
    d = nx * s.sx + ny * s.sy + nz * s.sz;
  return s.amb * (0.85 + 0.15 * nz) + s.dir * Math.max(0, (d + SUNW) / (1 + SUNW));
}
function sunShade(nx, ny, nz) {
  sun();
  return sunI(nx, ny, nz) / SUNV.I0 - 1;
}
// a standing face whose outward side points along (nx, ny)
const faceLight = (nx, ny) => {
  const l = Math.hypot(nx, ny) || 1;
  return sunShade(nx / l, ny / l, 0);
};
// ground (or a roof) rising along (gx, gy): 2.5 ft steps per 5 ft square
const slopeLight = (gx, gy) => {
  const a = -0.5 * gx,
    b = -0.5 * gy,
    l = Math.hypot(a, b, 1);
  return sunShade(a / l, b / l, 1 / l);
};
// a colour as lit: toward black in shade, toward warm white in sun (kd, kl scale the two)
const sunTone = (col, s, kd, kl) =>
  s < 0 ? mixH(col, '#000000', cl(-s * (kd ?? 1), 0, 0.7)) : mixH(col, '#fff8e6', cl(s * (kl ?? 1), 0, 0.5));
const PC = {
  m: {tr: ['#2f5f31', '#58934d'], bu: ['#4a7a3c', '#72a35a'], rk: ['#77777a', '#a9a9a6']},
  b: {tr: ['#6d7a3a', '#9aa355'], bu: ['#8a8a45', '#b3a35e'], rk: ['#7a5e50', '#a98a75']},
  o: {tr: ['#2a4d38', '#4a7a5c'], bu: ['#5a7050', '#7e9a6c'], rk: ['#5c6066', '#9298a0']},
  n: {tr: ['#14281f', '#27493a'], bu: ['#1d3a2c', '#315a47'], rk: ['#2f3547', '#566080']},
  s: {tr: ['#274c3a', '#3f7058'], bu: ['#4f7f66', '#7aa890'], rk: ['#7d8aa0', '#bcc8d8']}
};
PC.d = {tr: ['#6b7a3a', '#8fa04f'], bu: ['#7c8a42', '#a3b25c'], rk: ['#9a7b5a', '#c4a47c']};
PC.v = {tr: ['#1d4a22', '#3f7c36'], bu: ['#2c5a26', '#58893f'], rk: ['#62665f', '#a0a39a']};
PC.w = {tr: ['#2c4a2a', '#4d7a45'], bu: ['#4a6a33', '#7a9a52'], rk: ['#6a6d60', '#9a9d8a']};
// Props share the ground's paints: foliage leans toward each theme's own grass and rocks toward its stone, so trees and ground read as one palette.
for (const k in TH) {
  const T = TH[k],
    P = PC[T.k];
  if (!P || T.snow) continue;
  P.tr = P.tr.map(c => mixX(c, T.t[0], 0.16));
  P.bu = P.bu.map(c => mixX(c, T.t[0], 0.2));
  P.rk = P.rk.map(c => mixX(c, T.t[2], 0.3));
}
const D = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0]
];

function elevLabels() {
  const key = ehash() + ':' + W + 'x' + H,
    f = elevLabels;
  if (f.k === key || (PAINT && f.v && f.w === W && f.h === H)) return f.v;
  const {e} = S,
    seen = new Uint8Array(W * H),
    dist = new Uint16Array(W * H),
    out = [];
  for (let s = 0; s < W * H; s++) {
    if (seen[s]) continue;
    const v = e[s],
      cells = [],
      st = [s];
    seen[s] = 1;
    while (st.length) {
      const i = st.pop();
      cells.push(i);
      const x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!seen[j] && e[j] === v) {
          seen[j] = 1;
          st.push(j);
        }
      }
    }
    if (cells.length < 3) continue;
    let mx = 0,
      my = 0;
    for (const i of cells) {
      mx += i % W;
      my += (i / W) | 0;
    }
    mx /= cells.length;
    my /= cells.length;
    const qq = [];
    for (const i of cells) {
      const x = i % W,
        y = (i / W) | 0;
      if (
        x === 0 ||
        y === 0 ||
        x === W - 1 ||
        y === H - 1 ||
        e[i - 1] !== v ||
        e[i + 1] !== v ||
        e[i - W] !== v ||
        e[i + W] !== v
      ) {
        dist[i] = 1;
        qq.push(i);
      }
    }
    for (let hh = 0; hh < qq.length; hh++) {
      const i = qq[hh],
        x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (e[j] === v && !dist[j]) {
          dist[j] = dist[i] + 1;
          qq.push(j);
        }
      }
    }
    let b = cells[0],
      bd = -1,
      bc = 1e9;
    for (const i of cells) {
      const dd = dist[i],
        d = ((i % W) - mx) ** 2 + (((i / W) | 0) - my) ** 2;
      if (dd > bd || (dd === bd && d < bc)) {
        bd = dd;
        b = i;
        bc = d;
      }
    }
    out.push({x: b % W, y: (b / W) | 0, v});
  }
  f.k = key;
  f.v = out;
  f.w = W;
  f.h = H;
  return out;
}
function ehash() {
  let h = 0;
  const e = S.e;
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] + 9) | 0;
  return h;
}
function drawNums(c, z, ox, oy, x0, y0, x1, y1) {
  c.font = `bold ${Math.max(9, z * 0.34)}px system-ui,sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = Math.max(2, z * 0.1);
  for (const l of elevLabels()) {
    if (l.x < x0 || l.x >= x1 || l.y < y0 || l.y >= y1) continue;
    const n = l.v * 2.5,
      tx = (n > 0 ? '+' : '') + n + ' ft',
      px = ox + (l.x + 0.5) * z,
      py = oy + (l.y + 0.5) * z;
    c.strokeStyle = 'rgba(0,0,0,.65)';
    c.strokeText(tx, px, py);
    c.fillStyle = '#fff';
    c.fillText(tx, px, py);
  }
}
// GM overlay ▸ Every square: each square's height in feet, small, in its top-left corner (hidden when zoomed too far out)
function drawSqNums(c, z, ox, oy, x0, y0, x1, y1) {
  if (z < 12) return;
  const fs = Math.max(8, Math.min(13, z * 0.24)),
    pd = Math.max(1.5, z * 0.05);
  c.save();
  c.font = `600 ${fs}px system-ui,sans-serif`;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.lineJoin = 'round';
  c.lineWidth = Math.max(2, fs * 0.28);
  c.strokeStyle = 'rgba(0,0,0,.7)';
  c.fillStyle = '#fff';
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
      const v = S.e[y * W + x] * 2.5,
        tx = v < 0 ? '−' + -v : '' + v,
        px = ox + x * z + pd,
        py = oy + y * z + pd * 0.6;
      c.strokeText(tx, px, py);
      c.fillText(tx, px, py);
    }
  c.restore();
}
function leafTex(c, cx, cy, rr, sd, z, cs, amt, lx, ly) {
  if (z < 8 || amt < 0.05) return;
  const l = Math.max(1.1, z * 0.055),
    n = Math.min(26, Math.max(4, Math.round(((rr * rr) / (l * l)) * 1.1 * amt))),
    dk = mixH(cs[0], '#000000', 0.25),
    lt = mixH(cs[1], '#ffffff', 0.18),
    ga = c.globalAlpha;
  for (let k = 0; k < n; k++) {
    const dm = k % 2,
      a = hash(sd, k, 61) * 6.283,
      d = Math.sqrt(hash(sd, k, 62)) * rr * 0.72,
      s = dm ? -1 : 1;
    c.globalAlpha = ga * (0.03 + 0.1 * amt);
    c.fillStyle = dm ? dk : lt;
    c.beginPath();
    c.ellipse(
      cx + Math.cos(a) * d + lx * rr * 0.22 * s,
      cy + Math.sin(a) * d + ly * rr * 0.22 * s,
      dm ? l * 0.7 : l,
      dm ? l * 0.3 : l * 0.45,
      hash(sd, k, 63) * 3.14,
      0,
      7
    );
    c.fill();
  }
  c.globalAlpha = ga;
}

// ---- Shared by several files ----
// The height of square x,y evened out with the squares round it, itself counting double. Only those at most `most` steps higher
// or lower count, so cliffs stay sharp. e: the heights.
const evenE = (e, x, y, most = CLF) => {
  const v = e[y * W + x];
  let s = 0,
    n = 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const u = e[Y * W + X];
      if (Math.abs(u - v) > most) continue;
      const w = dx || dy ? 1 : 2;
      s += u * w;
      n += w;
    }
  return Math.round(s / n);
};
// A queue that gives back what costs least first, for finding routes: push(i, cost), pop() gives [cost, i], size()
const minHeap = () => {
  const q = [],
    swap = (a, b) => ([q[a], q[b]] = [q[b], q[a]]);
  return {
    size: () => q.length,
    push: (i, d) => {
      q.push([d, i]);
      let k = q.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (q[p][0] <= q[k][0]) break;
        swap(p, k);
        k = p;
      }
    },
    pop: () => {
      const top = q[0],
        last = q.pop();
      if (q.length) {
        q[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1,
            r = l + 1;
          let m = k;
          if (l < q.length && q[l][0] < q[m][0]) m = l;
          if (r < q.length && q[r][0] < q[m][0]) m = r;
          if (m === k) break;
          swap(m, k);
          k = m;
        }
      }
      return top;
    }
  };
};
// A line of points [x, y] made smooth by cutting its corners, `times` times over; closed: the last point joins the first
const cutCorners = (P, times, closed) => {
  for (let it = 0; it < times; it++) {
    const n = P.length,
      o = closed ? [] : [P[0]];
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const a = P[k],
        b = P[(k + 1) % n];
      o.push(
        [0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]],
        [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]
      );
    }
    if (!closed) o.push(P[n - 1]);
    P = o;
  }
  return P;
};
// Line work is kept in tiles TS squares a side, TW to a row. The ones that show in x0,y0 to x1,y1, whose drawing may reach up to
// `before` squares left of or above its tile, or `after` right of or below it
const tilesIn = ({tiles, TW, TS}, x0, y0, x1, y1, before = 1, after = 0) => {
  const out = [];
  for (let ty = Math.max(0, Math.floor((y0 - before) / TS)); ty <= Math.floor((y1 + after) / TS); ty++)
    for (
      let tx = Math.max(0, Math.floor((x0 - before) / TS));
      tx <= Math.min(TW - 1, Math.floor((x1 + after) / TS));
      tx++
    ) {
      const o = tiles.get(ty * TW + tx);
      if (o) out.push(o);
    }
  return out;
};
