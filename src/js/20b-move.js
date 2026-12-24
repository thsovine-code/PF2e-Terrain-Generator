// ===== Moving a piece of map: copy, cut, turn, flip, paste and resize =====
// All of these carry the same things, because all of them use the functions below: squares, wall edges, ground painted by hand,
// props, stairs, buildings (20), editable shapes (06b) and smooth castle walls (07b). Anything new that a map learns to hold
// needs its own mv function here, and copying, pasting, turning and resizing all have it.
// A move T takes a grid w wide and h high onto one w2 by h2: m is 't' shifted, 'r' turned a quarter right, 'h' flipped left to
// right or 'v' flipped top to bottom; c(x,y) says where a square goes and p(x,y) where a point goes; ok(X,Y), if there is one,
// says which squares of the target take part.
const FLD = ['e', 't', 'r', 'l', 'g', 'k', 'b', 'f', 'c']; // the grids of S that hold one value a square
const mvBy = (dx, dy, w, h, w2, h2, ok) => ({
  m: 't',
  w,
  h,
  w2,
  h2,
  ok,
  c: (x, y) => [x + dx, y + dy],
  p: (x, y) => [x + dx, y + dy]
});
const mvTurn = (m, w, h) =>
  m === 'r'
    ? {m, w, h, w2: h, h2: w, c: (x, y) => [h - 1 - y, x], p: (x, y) => [h - y, x]}
    : m === 'h'
      ? {m, w, h, w2: w, h2: h, c: (x, y) => [w - 1 - x, y], p: (x, y) => [w - x, y]}
      : {m, w, h, w2: w, h2: h, c: (x, y) => [x, h - 1 - y], p: (x, y) => [x, h - y]};
// where the square at x,y goes, as an index (-1: it has no place there); the same for square i
const mvAt = (T, x, y) => {
  if (x < 0 || y < 0 || x >= T.w || y >= T.h) return -1;
  const [X, Y] = T.c(x, y);
  return X >= 0 && Y >= 0 && X < T.w2 && Y < T.h2 && (!T.ok || T.ok(X, Y)) ? Y * T.w2 + X : -1;
};
const mvI = (T, i) => mvAt(T, i % T.w, (i / T.w) | 0),
  mvIn = (T, q) => mvAt(T, Math.floor(q.x), Math.floor(q.y)) >= 0;
// a wall edge, k 0 along the top of square x,y and 1 down its left side: [k, x, y] afterwards; and what its door does (xdoor, 14)
const mvE = (T, k, x, y) => {
  const [ax, ay] = T.p(x, y),
    [bx, by] = k ? T.p(x, y + 1) : T.p(x + 1, y);
  return [ax === bx ? 1 : 0, Math.min(ax, bx), Math.min(ay, by)];
};
const mvDoor = (T, k, v) => (T.m === 't' ? v : xdoor(v, T.m, !k));
// a side (0 up, 1 right, 2 down, 3 left), a prop's turn (0: its back is up) and an angle on the page (0: to the right)
const mvS = (T, d) => (T.m === 'r' ? (d + 1) % 4 : T.m === 'h' ? (4 - d) % 4 : T.m === 'v' ? (6 - d) % 4 : d);
const mvA = (T, a) => (T.m === 'r' ? a + Math.PI / 2 : T.m === 'h' ? -a : T.m === 'v' ? Math.PI - a : a);
const mvP = (T, a) => (T.m === 'r' ? a + Math.PI / 2 : T.m === 'h' ? Math.PI - a : T.m === 'v' ? -a : a);
const mvProp = (q, T) => {
  const [x, y] = T.p(q.x, q.y),
    o = {...q, x, y};
  if (q.x1 !== undefined || (q.t === 'l' && T.m !== 't')) [o.x1, o.y1] = T.p(...lEnd(q));
  if (q.a !== undefined) o.a = mvA(T, q.a);
  return o;
};
const mvStair = (s, T) => {
  const [x, y] = T.c(s.x, s.y),
    o = {...s, x, y, d: mvS(T, s.d)};
  if (s.k === 'c') {
    const [gx, gy] = T.p(s.x + s.px, s.y + s.py);
    o.px = gx - x;
    o.py = gy - y;
    o.a0 = mvP(T, s.a0);
    o.a1 = mvP(T, s.a1);
  }
  if (s.ra && (T.m === 'h' || T.m === 'v')) o.ra = -s.ra;
  return o;
};
// a list of wall edges [[x,y,value]...], level ones in hw and upright ones in vw
const mvWalls = (hw, vw, T) => {
  const o = {hw: [], vw: []};
  [hw, vw].forEach((A, k) =>
    A.forEach(([x, y, v]) => {
      const [q, X, Y] = mvE(T, k, x, y);
      (q ? o.vw : o.hw).push([X, Y, mvDoor(T, k, v)]);
    })
  );
  return o;
};
// squares with what stood on them, as shapes keep them (u and fz, see obCapture): those without a place are left out
const MVU = ['e', 't', 'cc', 'l', 'r', 'f', 'b'];
const mvUnder = (u, T) => {
  if (!u) return u;
  const o = {c: []};
  for (const k of MVU) o[k] = [];
  u.c.forEach((i, n) => {
    const j = mvI(T, i);
    if (j < 0) return;
    o.c.push(j);
    for (const k of MVU) o[k].push(u[k][n]);
  });
  o.pr = (u.pr || []).filter(q => mvIn(T, q)).map(q => mvProp(q, T));
  o.st = (u.st || []).filter(q => mvIn(T, q)).map(q => mvStair(q, T));
  return o;
};
// A shape. A road or a terrace may lose squares (cropped or painted over) and still be edited; a flight must be whole. null: gone
const mvShape = (o, T) => {
  const cells = (o.cells || []).map(i => mvI(T, i)).filter(i => i >= 0);
  if (!cells.length || (o.k === 'flight' && cells.length < o.cells.length)) return null;
  const n = {...o, cells, u: mvUnder(o.u, T)};
  if (o.fz) n.fz = mvUnder(o.fz, T);
  if (o.pts) n.pts = o.pts.map(([x, y]) => T.p(x, y));
  if (o.nodes) n.nodes = o.nodes.map(([x, y]) => T.c(x, y));
  return n;
};
// A building with all its squares. Turned or flipped, it keeps its front door on the side where it now is.
const bSqs = b => {
  const o = [];
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) o.push([x, y]);
  return o;
};
const mvBld = (b, T) => {
  const [ax, ay] = T.c(b.x0, b.y0),
    [bx, by] = T.c(b.x1, b.y1),
    n = {...b, x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by)},
    Q = bSqs(b),
    w = n.x1 - n.x0 + 1,
    re = A => {
      const o = [];
      Q.forEach(([x, y], k) => {
        const [X, Y] = T.c(x, y);
        o[(Y - n.y0) * w + X - n.x0] = A[k];
      });
      return o;
    };
  if (b.mk) n.mk = re([...b.mk]).join('');
  if (b.dr != null) n.dr = mvS(T, b.dr);
  if (T.m !== 't' && b.dr != null) n.door = n.dr;
  if (b.cs != null) n.cs = mvS(T, b.cs);
  if (b.ch) n.ch = [...T.p(b.ch[0], b.ch[1]), mvS(T, b.ch[2])];
  if (b.out) n.out = [...T.c(b.out[0], b.out[1]), mvS(T, b.out[2])];
  if (b.u) {
    n.u = {};
    for (const k of ['e', 't', 'r', 'f', 'c']) n.u[k] = re(b.u[k]);
    Object.assign(n.u, mvWalls(b.u.hw, b.u.vw, T));
    n.u.pr = b.u.pr.map(q => mvProp(q, T));
    n.u.st = (b.u.st || []).map(q => mvStair(q, T));
  }
  return n;
};
// One smooth piece of castle wall, or null when some of it has no place. Its outline runs clockwise, so a flip turns it round (woAdd).
const mvCastle = (p, T) => {
  const c = p.c.map(i => mvI(T, i)),
    o = mvI(T, p.o);
  if (o < 0 || c.includes(-1)) return null;
  const ed = [];
  for (let k = 0; k < p.ed.length; k += 3) {
    const w = T.w + p.ed[k],
      [q, X, Y] = mvE(T, p.ed[k], p.ed[k + 1] % w, (p.ed[k + 1] / w) | 0);
    ed.push(q, Y * (T.w2 + q) + X, mvDoor(T, p.ed[k], p.ed[k + 2]));
  }
  let P = p.P.map(([x, y]) => T.p(x, y)),
    F = p.F;
  const n = P.length;
  if (T.m === 'h' || T.m === 'v') {
    P = P.reverse();
    F = P.map((_, i) => p.F[(2 * n - 2 - i) % n]);
  }
  return {...p, P, F, c, ed, o};
};
// the grids a (S or a copy), and ground painted by hand (GMR points a side in every square), onto b
const mvGrid = (a, b, T) => {
  for (let i = 0; i < T.w * T.h; i++) {
    const j = mvI(T, i);
    if (j >= 0) for (const k of FLD) b[k][j] = a[k][i];
  }
};
const mvPaint = (a, b, T) => {
  const R = GMR,
    s =
      T.m === 'r'
        ? (x, y) => [R - 1 - y, x]
        : T.m === 'h'
          ? (x, y) => [R - 1 - x, y]
          : T.m === 'v'
            ? (x, y) => [x, R - 1 - y]
            : (x, y) => [x, y];
  for (let i = 0; i < T.w * T.h; i++) {
    const j = mvI(T, i);
    if (j < 0) continue;
    const x = (i % T.w) * R,
      y = ((i / T.w) | 0) * R,
      X = (j % T.w2) * R,
      Y = ((j / T.w2) | 0) * R;
    for (let v = 0; v < R; v++)
      for (let u = 0; u < R; u++) {
        const [U, V] = s(u, v);
        b[(Y + V) * T.w2 * R + X + U] = a ? a[(y + v) * T.w * R + x + u] : 0;
      }
  }
};

// A building that has lost some of its squares is no longer one: what is left of it stays, as plain walls, floors and props.
function bForget(b) {
  BL = BL.filter(q => q !== b);
  if (BSEL === b.id) BSEL = null;
  for (const q of PR) if (q.bid === b.id) delete q.bid;
  for (const q of ST) if (q.bid === b.id) delete q.bid;
}
// Clear squares P (a set) for something else, or for good: their props and stairs go, and their walls, also from the list of
// generated ones; buildings and castle walls that stood on them are forgotten; shapes keep their other squares.
function mvClear(P) {
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && P.has(y * W + x),
    EH = new Set(),
    EV = new Set();
  for (const i of P) {
    const x = i % W,
      y = (i / W) | 0;
    EH.add(i).add(i + W);
    EV.add(y * (W + 1) + x).add(y * (W + 1) + x + 1);
  }
  for (const i of EH) S.hw[i] = 0;
  for (const i of EV) S.vw[i] = 0;
  for (const b of BL.filter(b => bSqs(b).some(([x, y]) => on(x, y)))) bForget(b);
  GEN = {
    ...GEN,
    hw: GEN.hw.filter(i => !EH.has(i)),
    vw: GEN.vw.filter(i => !EV.has(i)),
    st: GEN.st.filter(q => !on(q.x, q.y))
  };
  if (GEN.wo) GEN.wo = GEN.wo.filter(p => !p.c.some(i => P.has(i)));
  PR = PR.filter(q => !on(Math.floor(q.x), Math.floor(q.y)));
  ST = ST.filter(q => !on(q.x, q.y));
  const T = mvBy(0, 0, W, H, W, H, (X, Y) => !P.has(Y * W + X));
  OB = OB.map(o =>
    (o.cells || []).some(i => P.has(i)) || (o.u && o.u.c.some(i => P.has(i))) ? mvShape(o, T) : o
  ).filter(Boolean);
  if (!obById(OSEL)) OSEL = null;
}

// ---- The Region tool's copy: CLIP {w, h, m which squares it holds, the grids, hw/vw walls, pr, st, bl, ob, wo, gm}.
// Buildings and shapes go along when all of their squares are in the region; of the others it takes the squares as they look.
function copyReg(cut) {
  if (!reg) {
    flash('Draw a region with the Region tool first.');
    return;
  }
  const [x0, y0, x2, y2] = reg,
    w = x2 - x0 + 1,
    h = y2 - y0 + 1,
    m = new Uint8Array(w * h),
    T = mvBy(-x0, -y0, W, H, w, h, (X, Y) => m[Y * w + X] === 1),
    C = {w, h, m};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inReg(x0 + x, y0 + y)) m[y * w + x] = 1;
  FLD.forEach(k => (C[k] = new S[k].constructor(w * h)));
  mvGrid(S, C, T);
  const mm = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x],
    all = q => q.length > 0 && q.every(i => mvI(T, i) >= 0),
    hw = [],
    vw = [];
  for (let y = 0; y <= h; y++)
    for (let x = 0; x < w; x++) {
      const v = S.hw[(y0 + y) * W + x0 + x];
      if (v && (mm(x, y) || mm(x, y - 1))) hw.push([x0 + x, y0 + y, v]);
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x <= w; x++) {
      const v = S.vw[(y0 + y) * (W + 1) + x0 + x];
      if (v && (mm(x, y) || mm(x - 1, y))) vw.push([x0 + x, y0 + y, v]);
    }
  Object.assign(C, mvWalls(hw, vw, T));
  const B = BL.filter(b => bSqs(b).every(([x, y]) => mvAt(T, x, y) >= 0)),
    ids = new Set(B.map(b => b.id)),
    own = q => {
      if (!ids.has(q.bid)) delete q.bid;
      delete q.g;
      return q;
    };
  C.bl = B.map(b => ({...mvBld(b, T), g: 0}));
  C.pr = PR.filter(q => mvIn(T, q)).map(q => own(mvProp(q, T)));
  C.st = ST.filter(q => mvIn(T, q)).map(q => own(mvStair(q, T)));
  C.ob = OB.filter(o => all(o.cells || [])).map(o => ({...mvShape(o, T), g: 0}));
  // a castle wall also needs a square of the ground below it; when its own is outside the region, any lower one beside it does
  C.wo = (GEN.wo || [])
    .filter(p => all(p.c))
    .map(p => {
      let o = p.o;
      if (mvI(T, o) < 0) {
        const K2 = new Set(p.c);
        o = nbrs(p.c).find(i => !K2.has(i) && mvI(T, i) >= 0 && S.e[p.c[0]] - S.e[i] >= CLF);
      }
      return o === undefined ? null : mvCastle({...p, o}, T);
    })
    .filter(Boolean);
  if (gmArr()) {
    C.gm = new Uint8Array(w * GMR * h * GMR);
    mvPaint(S.gm, C.gm, T);
    if (!C.gm.some(Boolean)) C.gm = null;
  }
  CLIP = C;
  if (cut) {
    push();
    const P = new Set();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) P.add((y0 + y) * W + x0 + x);
    mvClear(P);
    for (const i of P) for (const k of FLD) S[k][i] = 0;
    if (gmArr()) {
      mvPaint(
        null,
        S.gm,
        mvBy(0, 0, W, H, W, H, (X, Y) => P.has(Y * W + X))
      );
      GMV++;
    }
    render();
    autosave();
  }
  const n = C.bl.length,
    s = C.ob.length,
    has = [n && n + ' building' + (n > 1 ? 's' : ''), s && s + ' shape' + (s > 1 ? 's' : '')]
      .filter(Boolean)
      .join(' and ');
  flash(
    (cut ? 'Cut ' : 'Copied ') +
      w +
      '×' +
      h +
      ' squares' +
      (has ? ' with ' + has : '') +
      '. Click to paste; Esc when done.',
    4000
  );
  setTool('paste');
}
// turn ('r') or flip ('h', 'v') what was copied
function clipXf(m) {
  const C = CLIP;
  if (!C) {
    flash('Nothing copied yet.');
    return;
  }
  const T = mvTurn(m, C.w, C.h),
    N = {w: T.w2, h: T.h2, m: new Uint8Array(C.w * C.h)};
  FLD.forEach(k => (N[k] = new C[k].constructor(C.w * C.h)));
  mvGrid(C, N, T);
  C.m.forEach((v, i) => (N.m[mvI(T, i)] = v));
  Object.assign(N, mvWalls(C.hw, C.vw, T));
  N.pr = C.pr.map(q => mvProp(q, T));
  N.st = C.st.map(q => mvStair(q, T));
  N.bl = C.bl.map(b => mvBld(b, T));
  N.ob = C.ob.map(o => mvShape(o, T)).filter(Boolean);
  N.wo = C.wo.map(p => mvCastle(p, T)).filter(Boolean);
  if (C.gm) {
    N.gm = new Uint8Array(C.gm.length);
    mvPaint(C.gm, N.gm, T);
  }
  CLIP = N;
  render();
}
// Paste it with its middle at p. What is pasted counts as placed by hand: its squares are locked, so generators leave it alone.
function doPaste(p) {
  const C = CLIP;
  if (!C) {
    flash('Copy a region first (Region tool, then Copy region).');
    return;
  }
  const x0 = Math.floor(p.x) - (C.w >> 1),
    y0 = Math.floor(p.y) - (C.h >> 1),
    P = new Set(),
    T = mvBy(x0, y0, C.w, C.h, W, H, (X, Y) => C.m[(Y - y0) * C.w + X - x0] === 1);
  for (let i = 0; i < C.m.length; i++) {
    const j = mvI(T, i);
    if (j >= 0) P.add(j);
  }
  if (!P.size) return;
  mvClear(P);
  mvGrid(C, S, T);
  for (const i of P) S.l[i] = 1;
  if (C.gm || gmArr()) {
    if (!gmArr()) S.gm = new Uint8Array(W * GMR * H * GMR);
    mvPaint(C.gm, S.gm, T);
    GMV++;
  }
  const O = mvWalls(C.hw, C.vw, T),
    on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && P.has(y * W + x);
  for (const [x, y, v] of O.hw) if (on(x, y) || on(x, y - 1)) S.hw[y * W + x] = v || M_PLAIN;
  for (const [x, y, v] of O.vw) if (on(x, y) || on(x - 1, y)) S.vw[y * (W + 1) + x] = v || M_PLAIN;
  // copies get names of their own: buildings (bid on their furniture and door steps) and flights (f)
  const ids = new Map(),
    fs = new Map(),
    nf = f => {
      if (!fs.has(f)) fs.set(f, 1 + ((Math.random() * 1e9) | 0));
      return fs.get(f);
    },
    own = q => {
      if (q.bid) {
        if (ids.has(q.bid)) q.bid = ids.get(q.bid);
        else delete q.bid;
      }
      if (q.f && q.d !== undefined) q.f = nf(q.f);
      return q;
    };
  for (const b of C.bl)
    if (bSqs(b).every(([x, y]) => mvAt(T, x, y) >= 0)) {
      const n = mvBld(b, T);
      n.id = bNew({}).id;
      ids.set(b.id, n.id);
      n.u.st.forEach(own);
      BL.push(n);
    }
  PR.push(...C.pr.filter(q => mvIn(T, q)).map(q => own(mvProp(q, T))));
  ST.push(...C.st.filter(q => mvIn(T, q)).map(q => own(mvStair(q, T))));
  for (const o of C.ob) {
    const n = mvShape(o, T);
    if (!n) continue;
    n.id = OB.reduce((m, q) => Math.max(m, q.id), 0) + 1;
    if (n.f) n.f = nf(n.f);
    for (const u of [n.u, n.fz]) if (u) u.st.forEach(own);
    OB.push(n);
  }
  const wo = C.wo
    .map(q => mvCastle(q, T))
    .filter(Boolean)
    .map(q => ({...q, own: 1}));
  if (wo.length) GEN.wo = (GEN.wo || []).concat(wo);
  render();
}
function pastePrev(c) {
  const C = CLIP,
    z = view.z,
    x0 = Math.floor(hv.x) - (C.w >> 1),
    y0 = Math.floor(hv.y) - (C.h >> 1);
  c.save();
  c.fillStyle = 'rgba(255,210,74,.22)';
  for (let y = 0; y < C.h; y++)
    for (let x = 0; x < C.w; x++)
      if (C.m[y * C.w + x]) {
        c.fillRect(view.x + (x0 + x) * z, view.y + (y0 + y) * z, z, z);
      }
  c.globalAlpha = 1;
  c.setLineDash([5, 3]);
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.strokeRect(view.x + x0 * z, view.y + y0 * z, C.w * z, C.h * z);
  c.restore();
}
$('#cpy').onclick = () => copyReg(false);
$('#cut').onclick = () => copyReg(true);
$('#prt').onclick = () => clipXf('r');
$('#pfh').onclick = () => clipXf('h');
$('#pfv').onclick = () => clipXf('v');
$('#pdn').onclick = () => setTool('sel');

// ---- Resize the map. ax and ay (0, .5 or 1) say which part of the new size the old map keeps: its left, middle or right, and its
// top, middle or bottom. New squares are bare ground; buildings and flights cut by the new edge stay as plain squares.
const rzOff = (nw, nh, ax, ay) => [Math.trunc((nw - W) * ax), Math.trunc((nh - H) * ay)];
function resizeMap(nw, nh, ax, ay) {
  if (nw === W && nh === H) return false;
  push();
  const [dx, dy] = rzOff(nw, nh, ax, ay),
    T = mvBy(dx, dy, W, H, nw, nh),
    n = mk(nw, nh);
  mvGrid(S, n, T);
  // scenes stand some trees just past the edge, with only the crown on the map: they stay if they are still near it
  const rim = q => {
    if (q.x >= 0 && q.y >= 0 && q.x < W && q.y < H) return false;
    const X = q.x + dx,
      Y = q.y + dy;
    return X > -2 && Y > -2 && X < nw + 2 && Y < nh + 2;
  };
  const edge = (k, i) => {
    const w = W + k,
      [, X, Y] = mvE(T, k, i % w, (i / w) | 0);
    return X >= 0 && Y >= 0 && X < nw + k && Y < nh + 1 - k ? Y * (nw + k) + X : -1;
  };
  ['hw', 'vw'].forEach((q, k) =>
    S[q].forEach((v, i) => {
      if (!v) return;
      const j = edge(k, i);
      if (j >= 0) n[q][j] = v;
    })
  );
  if (gmArr()) {
    n.gm = new Uint8Array(nw * GMR * nh * GMR);
    mvPaint(S.gm, n.gm, T);
  }
  const wo = (GEN.wo || []).map(p => mvCastle(p, T)).filter(Boolean);
  GEN = {
    hw: GEN.hw.map(i => edge(0, i)).filter(i => i >= 0),
    vw: GEN.vw.map(i => edge(1, i)).filter(i => i >= 0),
    st: GEN.st.filter(q => mvIn(T, q)).map(q => mvStair(q, T)),
    ...(wo.length ? {wo} : {}),
    ...(GEN.keep ? {keep: GEN.keep.map(i => mvI(T, i)).filter(i => i >= 0)} : {}),
    ...(GEN.sw ? {sw: 1} : {})
  };
  for (const b of BL.filter(b => !bSqs(b).every(([x, y]) => mvAt(T, x, y) >= 0))) bForget(b);
  BL = BL.map(b => mvBld(b, T));
  PR = PR.filter(q => mvIn(T, q) || rim(q)).map(q => mvProp(q, T));
  ST = ST.filter(q => mvIn(T, q)).map(q => mvStair(q, T));
  OB = OB.map(o => mvShape(o, T)).filter(Boolean);
  if (!obById(OSEL)) OSEL = null;
  SEL = [];
  W = nw;
  H = nh;
  S = n;
  GMV++;
  reg = null;
  rmask = null;
  fit();
  autosave();
  return true;
}
// The Resize controls (Map tab): a square of nine places to keep the map at, and a line saying what will happen
const rzWant = () => [
  cl(+$('#gw').value | 0, 5, 200),
  cl(+$('#gh').value | 0, 5, 200),
  ...($('#rza input:checked') || {value: '.5,.5'}).value.split(',').map(Number)
];
function rzUI() {
  const [nw, nh, ax, ay] = rzWant(),
    [dx, dy] = rzOff(nw, nh, ax, ay),
    Q = [
      [dx, 'left'],
      [nw - W - dx, 'right'],
      [dy, 'top'],
      [nh - H - dy, 'bottom']
    ],
    sq = (f, w) => {
      const L = Q.filter(q => f(q[0])).map(q => Math.abs(q[0]) + ' at the ' + q[1]);
      return L.length ? w + ' ' + L.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' : '';
    };
  $('#rzn').textContent =
    nw === W && nh === H
      ? 'The map is ' + W + ' × ' + H + ' squares.'
      : [sq(v => v > 0, 'Adds squares:'), sq(v => v < 0, 'Cuts off squares:')].filter(Boolean).join(' ') +
        ' You can undo it.';
}
$('#rsz').onclick = () => {
  const [nw, nh, ax, ay] = rzWant();
  if (resizeMap(nw, nh, ax, ay)) flash('The map is now ' + W + ' × ' + H + ' squares.');
  $('#gw').value = W;
  $('#gh').value = H;
  rzUI();
};
for (const el of document.querySelectorAll('#gw,#gh,#rza input')) el.addEventListener('input', rzUI);
