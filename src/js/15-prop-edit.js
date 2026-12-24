// ===== Prop editing (Props > Edit) =====
// SEL holds the selected props themselves. EDR is the drag in progress: 'move', 'rot' (round handle), 'scl' (square handle) or 'box'
// (selection box). A drag works from copies of the props taken when it starts, so each step is applied fresh, and it adds one undo step.
var SEL = [],
  EDR = null,
  EDS = null;
const lEnd = p => [p.x1 === undefined ? p.x + 1.5 : p.x1, p.y1 === undefined ? p.y : p.y1];
const pCen = p => {
  if (p.t !== 'l') return [p.x, p.y];
  const [x1, y1] = lEnd(p);
  return [(p.x + x1) / 2, (p.y + y1) / 2];
};
const pHitR = p => {
  if (p.t === 'l') {
    const [x1, y1] = lEnd(p);
    return Math.hypot(x1 - p.x, y1 - p.y) / 2 + 0.2 * p.s;
  }
  return Math.max(0.28, isCamp(p) ? campR(p) * 0.8 : propR(p));
};
function propAt(q) {
  let best = null,
    bv = 1e9;
  for (const p of PR) {
    let d, R;
    if (p.t === 'l') {
      const [x1, y1] = lEnd(p),
        dx = x1 - p.x,
        dy = y1 - p.y,
        t = cl(((q.x - p.x) * dx + (q.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      d = Math.hypot(q.x - p.x - dx * t, q.y - p.y - dy * t);
      R = 0.2 * p.s + 0.12;
    } else {
      d = Math.hypot(q.x - p.x, q.y - p.y);
      R = pHitR(p);
    }
    if (d <= R && R < bv) {
      bv = R;
      best = p;
    }
  }
  return best;
} // the smallest prop under the point wins, so a crate under a tree can still be picked
function fixSel() {
  if (!SEL.length) return;
  const s = new Set(PR),
    n = SEL.length;
  SEL = SEL.filter(p => s.has(p));
  if (SEL.length !== n) selUI();
}
function selGeo() {
  if (!SEL.length) return null;
  let cx = 0,
    cy = 0;
  for (const p of SEL) {
    const [x, y] = pCen(p);
    cx += x;
    cy += y;
  }
  cx /= SEL.length;
  cy /= SEL.length;
  let R = 0;
  for (const p of SEL) {
    const [x, y] = pCen(p);
    R = Math.max(R, Math.hypot(x - cx, y - cy) + pHitR(p));
  }
  return {cx, cy, R};
}
// the turn handle sits above the selection, or below it when the top is off screen; the size handle sits on the circle, toward a visible corner
const selHandles = g => {
  const z = view.z,
    X = view.x + g.cx * z,
    Y = view.y + g.cy * z,
    R = Math.max(16, g.R * z),
    up = Y - R - 24 > 12 || Y + R + 24 > ch - 12,
    dx = X + R * 0.7071 > cw - 12 ? -1 : 1,
    dy = Y + R * 0.7071 > ch - 12 ? -1 : 1;
  return {
    X,
    Y,
    R,
    up,
    rot: [X, up ? Y - R - 24 : Y + R + 24],
    scl: [cl(X + dx * R * 0.7071, 12, cw - 12), cl(Y + dy * R * 0.7071, 12, ch - 12)]
  };
};
const pAng = p => {
  if (p.t === 'l') {
    const [x1, y1] = lEnd(p);
    return Math.atan2(y1 - p.y, x1 - p.x);
  }
  const a = p.a || 0;
  return Math.atan2(Math.sin(a), Math.cos(a));
};
// Applies a move (dx,dy), turn (a) and resize (f) about (cx,cy) to the selection, starting from the copies o. Logs turn and stretch by their ends.
function xformSel(o, {dx = 0, dy = 0, a = 0, f = 1}, cx, cy) {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    T = (x, y) => {
      const u = (x - cx) * f,
        v = (y - cy) * f;
      return [cx + u * ca - v * sa + dx, cy + u * sa + v * ca + dy];
    };
  SEL.forEach((p, i) => {
    const q = o[i];
    if (!q) return;
    if (q.t === 'l') {
      const [x1, y1] = lEnd(q),
        A = T(q.x, q.y),
        B = T(x1, y1);
      p.x = A[0];
      p.y = A[1];
      p.x1 = B[0];
      p.y1 = B[1];
    } else {
      const [x, y] = T(q.x, q.y);
      p.x = x;
      p.y = y;
      if (a || q.a !== undefined) {
        const b = (q.a || 0) + a;
        p.a = Math.atan2(Math.sin(b), Math.cos(b));
      }
    }
    p.s = cl(q.s * f, 0.3, 5);
  });
  // keep the whole selection on the map, shifted as one so its arrangement holds
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const p of SEL) {
    const [x, y] = pCen(p);
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const sx = x0 < 0.02 ? 0.02 - x0 : x1 > W - 0.02 ? W - 0.02 - x1 : 0,
    sy = y0 < 0.02 ? 0.02 - y0 : y1 > H - 0.02 ? H - 0.02 - y1 : 0;
  if (sx || sy)
    for (const p of SEL) {
      p.x += sx;
      p.y += sy;
      if (p.t === 'l' && p.x1 !== undefined) {
        p.x1 += sx;
        p.y1 += sy;
      }
    }
}
// limit a resize so no selected prop goes below 0.3 or above 5 times its size
const fLim = (o, f) => {
  let lo = 0,
    hi = 1e9;
  for (const q of o) {
    lo = Math.max(lo, 0.3 / q.s);
    hi = Math.min(hi, 5 / q.s);
  }
  return cl(f, lo, hi);
};
function peDown(e, q) {
  const r = cv.getBoundingClientRect(),
    sx = e.clientX - r.left,
    sy = e.clientY - r.top,
    g = selGeo();
  EDR = null;
  if (g) {
    const H_ = selHandles(g);
    if (Math.hypot(sx - H_.rot[0], sy - H_.rot[1]) < 12) EDR = {m: 'rot'};
    else if (Math.hypot(sx - H_.scl[0], sy - H_.scl[1]) < 12) EDR = {m: 'scl'};
  }
  if (!EDR) {
    const h = propAt(q);
    if (h) {
      if (e.shiftKey && SEL.includes(h)) {
        SEL = SEL.filter(p => p !== h);
        selUI();
        renderOv();
        return;
      }
      if (e.shiftKey) SEL = SEL.concat([h]);
      else if (!SEL.includes(h)) SEL = [h];
      EDR = {m: 'move'};
    } else {
      if (!e.shiftKey) SEL = [];
      EDR = {m: 'box', add: e.shiftKey, base: SEL.slice()};
    }
  }
  if (EDR.m !== 'box') {
    const g2 = selGeo();
    EDR.o = SEL.map(p => ({...p}));
    EDR.cx = g2.cx;
    EDR.cy = g2.cy;
  }
  EDR.q0 = q;
  EDR.q = q;
  EDR.pushed = false;
  selUI();
  renderOv();
}
function peMove(e, q) {
  if (!EDR) {
    // cursor hints: handles, then props
    const g = selGeo();
    let cu = '';
    if (g) {
      const H_ = selHandles(g),
        r = cv.getBoundingClientRect(),
        sx = e.clientX - r.left,
        sy = e.clientY - r.top;
      if (Math.hypot(sx - H_.rot[0], sy - H_.rot[1]) < 12) cu = 'grab';
      else if (Math.hypot(sx - H_.scl[0], sy - H_.scl[1]) < 12) cu = 'nwse-resize';
    }
    if (!cu && propAt(q)) cu = 'move';
    cv.style.cursor = cu;
    renderOv();
    return;
  }
  EDR.q = q;
  if (EDR.m === 'box') {
    renderOv();
    return;
  }
  if (!EDR.pushed) {
    if (Math.hypot(q.x - EDR.q0.x, q.y - EDR.q0.y) * view.z < 3) return;
    push();
    EDR.pushed = true;
    PAINT = true;
  }
  const {o, cx, cy, q0} = EDR,
    one = SEL.length === 1 && o[0];
  if (EDR.m === 'move') {
    let dx = q.x - q0.x,
      dy = q.y - q0.y;
    if ($('#psnap').checked) {
      const [x, y] = pCen(o[0]);
      dx = Math.round((x + dx) * 2) / 2 - x;
      dy = Math.round((y + dy) * 2) / 2 - y;
    }
    xformSel(o, {dx, dy}, cx, cy);
  } else if (EDR.m === 'rot') {
    let a = Math.atan2(q.y - cy, q.x - cx) - Math.atan2(q0.y - cy, q0.x - cx);
    if (e.shiftKey) {
      if (one) {
        const b = pAng(one);
        a = Math.round((b + a) / AQ) * AQ - b;
      } else a = Math.round(a / AQ) * AQ;
    }
    EDR.a = a;
    xformSel(o, {a}, cx, cy);
  } else {
    let f = Math.hypot(q.x - cx, q.y - cy) / Math.max(0.05, Math.hypot(q0.x - cx, q0.y - cy));
    if (e.shiftKey) f = one ? Math.round(one.s * f * 10) / 10 / one.s : Math.max(0.25, Math.round(f * 4) / 4);
    f = fLim(o, f);
    EDR.f = f;
    xformSel(o, {f}, cx, cy);
  }
  render();
  selUI();
}
function peUp(e) {
  const D = EDR;
  EDR = null;
  if (D.m === 'box') {
    const a = D.q0,
      b = D.q,
      x0 = Math.min(a.x, b.x),
      x1 = Math.max(a.x, b.x),
      y0 = Math.min(a.y, b.y),
      y1 = Math.max(a.y, b.y);
    if ((x1 - x0) * view.z > 3 || (y1 - y0) * view.z > 3) {
      const inb = PR.filter(p => {
        const [x, y] = pCen(p);
        return x >= x0 && x <= x1 && y >= y0 && y <= y1;
      });
      SEL = D.add ? [...new Set(D.base.concat(inb))] : inb;
    }
  }
  if (D.pushed) {
    PAINT = false;
    render();
    autosave();
  }
  selUI();
  renderOv();
}
function peCancel() {
  if (EDR && EDR.pushed) {
    PAINT = false;
    render();
  }
  EDR = null;
}
// one-step edits from keys and buttons, about the selection's centre
function peStep(t) {
  if (!SEL.length) return;
  push();
  const g = selGeo(),
    o = SEL.map(p => ({...p}));
  if (t.f) t.f = fLim(o, t.f);
  xformSel(o, t, g.cx, g.cy);
  render();
  autosave();
  selUI();
}
function peDel() {
  if (!SEL.length) return;
  push();
  const s = new Set(SEL);
  PR = PR.filter(p => !s.has(p));
  SEL = [];
  render();
  autosave();
  selUI();
}
function peDup() {
  if (!SEL.length) return;
  push();
  const cp = SEL.map(p => {
    const q = {...p, x: p.x + 0.5, y: p.y + 0.5};
    if (q.t === 'l') {
      const [x1, y1] = lEnd(p);
      q.x1 = x1 + 0.5;
      q.y1 = y1 + 0.5;
    }
    return q;
  });
  PR.push(...cp);
  SEL = cp;
  render();
  autosave();
  selUI();
}
function selUI() {
  if (tool !== 'pedit') return;
  const n = SEL.length,
    one = n === 1 ? SEL[0] : null,
    nm = p => {
      const o = $('#pty').querySelector('option[value="' + p.t + '"]');
      return o ? o.textContent.replace(/ \(drag\)$/, '') : 'Prop';
    };
  $('#pesel').textContent = !n ? 'Nothing selected.' : one ? nm(one) + ' selected.' : n + ' props selected.';
  for (const id of ['prot', 'pscl', 'prl', 'prr', 'pdup', 'pdel']) $('#' + id).disabled = !n;
  // dataset.b keeps the value each slider showed before a drag began (by the first input event the value has already moved)
  if (!EDS) {
    $('#prot').value = $('#prot').dataset.b = one ? Math.round((pAng(one) * 180) / Math.PI) : 0;
    $('#pscl').value = $('#pscl').dataset.b = one ? one.s : 1;
  }
  $('#proto').textContent = (one ? Math.round((pAng(one) * 180) / Math.PI) : $('#prot').value) + '°';
  $('#psclo').textContent = (one ? one.s : +$('#pscl').value).toFixed(2).replace(/0$/, '') + '×';
}
// the Turn and Size sliders: one undo step per drag of a slider, applied about the selection's centre
const sldStart = () => {
  if (EDS || !SEL.length) return;
  push();
  const g = selGeo();
  EDS = {o: SEL.map(p => ({...p})), cx: g.cx, cy: g.cy, a0: +$('#prot').dataset.b || 0, s0: +$('#pscl').dataset.b || 1};
  PAINT = true;
};
const sldEnd = () => {
  if (!EDS) return;
  EDS = null;
  PAINT = false;
  render();
  autosave();
  selUI();
};
$('#prot').oninput = () => {
  sldStart();
  if (!EDS) return;
  xformSel(EDS.o, {a: ((+$('#prot').value - EDS.a0) * Math.PI) / 180}, EDS.cx, EDS.cy);
  render();
  selUI();
};
$('#pscl').oninput = () => {
  sldStart();
  if (!EDS) return;
  xformSel(EDS.o, {f: fLim(EDS.o, +$('#pscl').value / EDS.s0)}, EDS.cx, EDS.cy);
  render();
  selUI();
};
$('#prot').onchange = $('#pscl').onchange = sldEnd;
$('#prl').onclick = () => peStep({a: -Math.PI / 2});
$('#prr').onclick = () => peStep({a: Math.PI / 2});
$('#pdup').onclick = peDup;
$('#pdel').onclick = peDel;
function peditPrev(c) {
  fixSel();
  const z = view.z;
  c.save();
  c.lineJoin = 'round';
  const ring = (p, col, w) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    if (p.t === 'l') {
      const [x1, y1] = lEnd(p),
        a = Math.atan2(y1 - p.y, x1 - p.x),
        R = (0.2 * p.s + 0.1) * z,
        X0 = view.x + p.x * z,
        Y0 = view.y + p.y * z,
        X1 = view.x + x1 * z,
        Y1 = view.y + y1 * z;
      c.arc(X0, Y0, R, a + Math.PI / 2, a - Math.PI / 2);
      c.arc(X1, Y1, R, a - Math.PI / 2, a + Math.PI / 2);
      c.closePath();
    } else c.arc(view.x + p.x * z, view.y + p.y * z, pHitR(p) * z, 0, 7);
    c.stroke();
  };
  if (hv && !EDR) {
    const h = propAt(hv);
    if (h && !SEL.includes(h)) {
      c.setLineDash([4, 3]);
      ring(h, 'rgba(0,0,0,.6)', 3);
      ring(h, 'rgba(255,255,255,.9)', 1.5);
      c.setLineDash([]);
    }
  }
  for (const p of SEL) {
    ring(p, 'rgba(0,0,0,.55)', 3.5);
    ring(p, '#ffd24a', 2);
  }
  const g = selGeo();
  if (g && !(EDR && EDR.m === 'box')) {
    const H_ = selHandles(g);
    c.setLineDash([6, 4]);
    c.strokeStyle = 'rgba(255,255,255,.8)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(H_.X, H_.Y, H_.R, 0, 7);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(H_.X, H_.Y + (H_.up ? -H_.R : H_.R));
    c.lineTo(H_.rot[0], H_.rot[1] + (H_.up ? 7 : -7));
    c.stroke();
    c.fillStyle = '#fff';
    c.strokeStyle = '#1b1b1b';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(H_.rot[0], H_.rot[1], 7, 0, 7);
    c.fill();
    c.stroke();
    c.beginPath();
    c.rect(H_.scl[0] - 6, H_.scl[1] - 6, 12, 12);
    c.fill();
    c.stroke();
    // live readout while turning or resizing
    if (EDR && (EDR.m === 'rot' || EDR.m === 'scl')) {
      const one = SEL.length === 1 ? SEL[0] : null,
        tx =
          EDR.m === 'rot'
            ? (one ? Math.round((pAng(one) * 180) / Math.PI) : Math.round(((EDR.a || 0) * 180) / Math.PI)) + '°'
            : one
              ? one.s.toFixed(2)
              : '×' + (EDR.f || 1).toFixed(2);
      c.font = 'bold 13px system-ui,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(0,0,0,.75)';
      const P = EDR.m === 'rot' ? [H_.rot[0], H_.rot[1] - 16] : [H_.scl[0] + 22, H_.scl[1] + 14];
      c.strokeText(tx, P[0], P[1]);
      c.fillStyle = '#fff';
      c.fillText(tx, P[0], P[1]);
    }
  }
  if (EDR && EDR.m === 'box') {
    const a = EDR.q0,
      b = EDR.q,
      X = view.x + Math.min(a.x, b.x) * z,
      Y = view.y + Math.min(a.y, b.y) * z,
      w = Math.abs(b.x - a.x) * z,
      h = Math.abs(b.y - a.y) * z;
    c.fillStyle = 'rgba(255,210,74,.12)';
    c.fillRect(X, Y, w, h);
    c.setLineDash([5, 3]);
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 1.5;
    c.strokeRect(X, Y, w, h);
  }
  c.restore();
}
