// On a phone the panel is a sheet over the bottom of the map: fit into the part above it.
function fit() {
  const h = Math.max(80, ch - sheetOcc());
  view.z = Math.max(4, Math.min(cw / W, h / H));
  view.x = (cw - W * view.z) / 2;
  view.y = (h - H * view.z) / 2;
  fitV = {...view};
  render();
}
function size() {
  const r = $('#wrap').getBoundingClientRect();
  dpr = window.devicePixelRatio || 1;
  cw = r.width;
  ch = r.height;
  cv.width = cw * dpr;
  cv.height = ch * dpr;
  render();
}
new ResizeObserver(size).observe($('#wrap'));
function zoom(f, cx = cw / 2, cy = ch / 2) {
  const z = cl(view.z * f, 3, 120);
  view.x = cx - ((cx - view.x) * z) / view.z;
  view.y = cy - ((cy - view.y) * z) / view.z;
  view.z = z;
  renderView();
}

const elv = () => +$('#elv').value;
function cell(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x,
    rm = rmv();
  if (tool === 'elev') {
    S.e[i] = elv();
    if (S.t[i] === 3 && S.e[i] > wmax()) S.t[i] = 0;
    S.l[i] = 1;
  } else if (tool === 'raise' || tool === 'lower') {
    if (touched.has(i)) return;
    touched.add(i);
    S.e[i] = cl(S.e[i] + (tool === 'raise' ? 1 : -1) * +$('#est').value, -8, 24);
    if (S.t[i] === 3 && S.e[i] > wmax()) S.t[i] = 0;
    S.l[i] = 1;
  } else if (tool === 'smooth') {
    let s = 0,
      c = 0;
    const v = S.e[i];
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
    S.e[i] = Math.round(s / c);
    if (S.t[i] === 3 && S.e[i] > wmax()) S.t[i] = 0;
    S.l[i] = 1;
  } else if (tool === 'scatter') {
    if (touched.has(i)) return;
    touched.add(i);
    const k = $('#sct').value,
      dn = +$('#sdn').value,
      hit = q => Math.floor(q.x) === x && Math.floor(q.y) === y;
    if (rm) {
      PR = PR.filter(q => !hit(q));
      setRough(i, 0);
      return;
    }
    if (S.t[i] >= 3) return;
    const r = Math.random();
    {
      const ty = k === 'm' ? (Math.random() < 0.6 ? 't' : Math.random() < 0.6 ? 'b' : 'r') : k;
      const np = {
          x: x + 0.3 + Math.random() * 0.4,
          y: y + 0.3 + Math.random() * 0.4,
          t: ty,
          s: (ty === 't' ? 0.75 : ty === 'b' ? 0.8 : 0.7) + Math.random() * 0.6,
          sd: (Math.random() * 1e6) | 0
        },
        R = propR(np);
      if (
        r < dn * (ty === 't' ? 0.7 : ty === 'b' ? 0.6 : 0.35) &&
        !PR.some(q => Math.hypot(q.x - np.x, q.y - np.y) < (R + propR(q)) * (ty === 't' && q.t === 't' ? 0.7 : 0.95))
      )
        PR.push(np);
    }
  } else if (tool === 'biome') {
    S.b[i] = rm ? 0 : +$('#bsel').value + 1;
  } else if (tool === 'retain') {
    // the wall belongs to the top of the drop, so a square at the foot marks the one above it
    const tops = [i];
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (S.e[j] - S.e[i] >= CLF) tops.push(j);
    }
    for (const j of tops) S.c[j] = rm ? S.c[j] & ~64 : S.c[j] | 64;
  } else if (tool === 'terr') {
    const v = +$('#trr').value;
    if (v >= 6) {
      if (S.t[i] > 2) S.t[i] = 1;
      S.f[i] = v - 5;
      S.l[i] = 1;
    } else {
      if (v === 3 && S.e[i] > wmax()) return;
      S.t[i] = v;
      S.f[i] = 0;
      S.l[i] = 1;
      S.c[i] &= ~32;
    }
  } else if (tool === 'rough') {
    const v = $('#rty').value;
    if (rm) {
      setRough(i, 0);
      S.c[i] &= 16;
      return;
    }
    if (v[0] === 'c') {
      if (S.t[i] === 3 || S.t[i] === 4) return;
      S.c[i] = (S.c[i] & 48) | +v[1];
    } else {
      setRough(i, +v);
      S.l[i] = 1;
    }
  } else if (tool === 'erase') {
    PR = PR.filter(p => Math.floor(p.x) !== x || Math.floor(p.y) !== y);
    ST = ST.filter(s => s.x !== x || s.y !== y);
    S.e[i] = S.t[i] = S.r[i] = S.l[i] = S.g[i] = S.k[i] = S.b[i] = S.f[i] = S.c[i] = 0;
    S.hw[i] = S.hw[i + W] = 0;
    S.vw[y * (W + 1) + x] = S.vw[y * (W + 1) + x + 1] = 0;
  }
}
function pathAt(p) {
  const n = +$('#bsz').value,
    r = Math.max(0.7, n / 2),
    k = $('#pth').value,
    rm = rmv(),
    ev = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : S.e[y * W + x]);
  let tcl = 0;
  for (let y = Math.floor(p.y - r - 1); y <= p.y + r + 1; y++)
    for (let x = Math.floor(p.x - r - 1); x <= p.x + r + 1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x;
      if (touched.has(i) || Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) > r * (0.8 + 0.4 * vn(x * 0.7, y * 0.7, 41)))
        continue;
      touched.add(i);
      if (k === 'r') {
        if (rm) S.c[i] &= ~16;
        else {
          S.c[i] |= 16;
          setRough(i, 0);
          tcl = 1;
        }
        continue;
      }
      if (rm) {
        if (S.t[i] < 4) {
          S.t[i] = 0;
          S.f[i] = 0;
        }
        S.c[i] &= ~32;
        continue;
      }
      if (k === 'd' || k === 's') S.c[i] |= 32;
      else S.c[i] &= ~32;
      if (k === 'w') {
        if (S.e[i] > wmax()) continue;
        S.t[i] = 3;
      } else if (k === 't') {
        S.e[i] = cl(S.e[i] - 2, -8, 24);
        S.t[i] = 1;
      } else {
        S.t[i] = k === 's' ? 2 : 1;
        let s = 0,
          c = 0;
        const v = S.e[i];
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const u = ev(x + dx, y + dy);
            if (u !== null && Math.abs(u - v) <= 3) {
              const w = dx || dy ? 1 : 2;
              s += u * w;
              c += w;
            }
          }
        S.e[i] = Math.round(s / c);
      }
      S.f[i] = 0;
      setRough(i, 0);
      S.l[i] = 1;
      PR = PR.filter(q => Math.floor(q.x) !== x || Math.floor(q.y) !== y);
    }
  // a footpath clears the ground it crosses: cover (above) and loose rocks and bushes
  if (tcl) PR = PR.filter(q => q.o || q.bid || (q.t !== 'r' && q.t !== 'b') || !(S.c[(q.y | 0) * W + (q.x | 0)] & 16));
}
function edgePick(p) {
  const cx = Math.floor(p.x),
    cy = Math.floor(p.y);
  if (cx < 0 || cy < 0 || cx >= W || cy >= H) return;
  const fx = p.x - cx,
    fy = p.y - cy,
    m = Math.min(fy, 1 - fy, fx, 1 - fx);
  if (m === fy) return [S.hw, cy * W + cx];
  if (m === 1 - fy) return [S.hw, (cy + 1) * W + cx];
  if (m === fx) return [S.vw, cy * (W + 1) + cx];
  return [S.vw, cy * (W + 1) + cx + 1];
}
function doorAt(p) {
  const r = edgePick(p);
  if (!r) return;
  const [A, i] = r,
    v = A[i];
  if (rmv()) {
    A[i] = v & 4 ? 0 : v;
    return;
  }
  if (v & 4) {
    const st = [0, 8, 24, 16],
      k = st.indexOf(v & 24);
    A[i] = (v & ~24) | st[(k + 1) % 4];
  } else A[i] = 4 | (v & 3 || +$('#wmt').value);
}
function xdoor(v, m, isH) {
  if (!(v & 4)) return v;
  if (m === 'r') return isH ? v ^ 16 : v ^ 8;
  if (m === 'h') return isH ? v ^ 8 : v ^ 16;
  return isH ? v ^ 16 : v ^ 8;
}
function edgeAt(p) {
  const cx = Math.floor(p.x),
    cy = Math.floor(p.y);
  if (cx < 0 || cy < 0 || cx >= W || cy >= H) return;
  const fx = p.x - cx,
    fy = p.y - cy,
    m = Math.min(fy, 1 - fy, fx, 1 - fx),
    v = rmv() ? 0 : +$('#wmt').value | +$('#wkd').value;
  if (m === fy) S.hw[cy * W + cx] = v;
  else if (m === 1 - fy) S.hw[(cy + 1) * W + cx] = v;
  else if (m === fx) S.vw[cy * (W + 1) + cx] = v;
  else S.vw[cy * (W + 1) + cx + 1] = v;
}
function flood(sx, sy, m) {
  if (sx < 0 || sy < 0 || sx >= W || sy >= H) return;
  const ev = elv(),
    tv = +$('#trr').value,
    i0 = sy * W + sx,
    e0 = S.e[i0],
    t0 = S.t[i0],
    f0 = S.f[i0],
    ok = i => (m === 't' || S.e[i] === e0) && (m === 'e' || (S.t[i] === t0 && S.f[i] === f0)),
    seen = new Uint8Array(W * H),
    st = [i0];
  seen[i0] = 1;
  while (st.length) {
    const i = st.pop(),
      x = i % W,
      y = (i / W) | 0;
    if (m !== 't') S.e[i] = ev;
    if (m !== 'e') {
      if (tv >= 6) {
        if (S.t[i] > 2) S.t[i] = 1;
        S.f[i] = tv - 5;
      } else if (!(tv === 3 && S.e[i] > wmax())) {
        S.t[i] = tv;
        S.f[i] = 0;
      }
    }
    if (S.t[i] === 3 && S.e[i] > wmax()) S.t[i] = 0;
    S.l[i] = 1;
    for (const [dx, dy] of D) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (!seen[j] && ok(j)) {
        seen[j] = 1;
        st.push(j);
      }
    }
  }
}
// Fill for retaining walls: every square of the clicked terrace (same height, joined edge to edge) is marked or cleared.
function retainFill(sx, sy) {
  if (sx < 0 || sy < 0 || sx >= W || sy >= H) return;
  const e0 = S.e[sy * W + sx],
    rm = rmv(),
    seen = new Uint8Array(W * H),
    st = [sy * W + sx];
  seen[st[0]] = 1;
  while (st.length) {
    const i = st.pop(),
      x = i % W,
      y = (i / W) | 0;
    S.c[i] = rm ? S.c[i] & ~64 : S.c[i] | 64;
    for (const [dx, dy] of D) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (!seen[j] && S.e[j] === e0 && S.t[j] < 4) {
        seen[j] = 1;
        st.push(j);
      }
    }
  }
}
function applyPt(p) {
  if (tool === 'pick') {
    if (p === start) doPick(p);
    return;
  }
  if (tool === 'paste') {
    if (p === start) doPaste(p);
    return;
  }
  if (isFill()) {
    if (p === start) {
      if (tool === 'retain') retainFill(Math.floor(p.x), Math.floor(p.y));
      else flood(Math.floor(p.x), Math.floor(p.y), tool === 'elev' ? 'e' : 't');
    }
    return;
  }
  if (tool === 'prop') return addProp(p);
  if (tool === 'stairs') return addStairs(p);
  if (tool === 'tshape') return shapeStamp(p);
  if (tool === 'road' || tool === 'terrace') return obPt(p);
  if (tool === 'flight') return flightPt(p);
  if (tool === 'sel') return paintMask(p);
  if (tool === 'path') return pathAt(p);
  if (tool === 'door') {
    if (p === start) doorAt(p);
    return;
  }
  if (tool === 'wall') return edgeAt(p);
  const n = +$('#bsz').value,
    o = (n - 1) >> 1,
    cx = Math.floor(p.x),
    cy = Math.floor(p.y);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) cell(cx + a - o, cy + b - o);
}
function applyRect() {
  if (tool === 'sel') {
    const q = rectOf();
    rmask = null;
    reg = [cl(q[0], 0, W - 1), cl(q[1], 0, H - 1), cl(q[2], 0, W - 1), cl(q[3], 0, H - 1)];
    return;
  }
  const [a, b, c, d] = rectOf();
  if (tool === 'wall') {
    const v = rmv() ? 0 : +$('#wmt').value | +$('#wkd').value;
    for (let x = Math.max(0, a); x <= Math.min(W - 1, c); x++) {
      if (b >= 0) S.hw[b * W + x] = v;
      if (d + 1 <= H) S.hw[(d + 1) * W + x] = v;
    }
    for (let y = Math.max(0, b); y <= Math.min(H - 1, d); y++) {
      if (a >= 0) S.vw[y * (W + 1) + a] = v;
      if (c + 1 <= W) S.vw[y * (W + 1) + c + 1] = v;
    }
  } else {
    const sh = tool === 'ramp' ? 'ramp' : SHP();
    if (sh === 'o') {
      const mx = (a + c + 1) / 2,
        my = (b + d + 1) / 2,
        rx = (c - a + 1) / 2,
        ry = (d - b + 1) / 2;
      for (let y = b; y <= d; y++)
        for (let x = a; x <= c; x++) if (((x + 0.5 - mx) / rx) ** 2 + ((y + 0.5 - my) / ry) ** 2 <= 1) cell(x, y);
    } else if (sh === 'l' || sh === 'ramp') lineCells(sh === 'ramp');
    else for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) cell(x, y);
  }
}
function lineCells(ramp) {
  const f = Math.floor,
    x0 = f(start.x),
    y0 = f(start.y),
    x1 = f(cur.x),
    y1 = f(cur.y),
    L = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)),
    n = +$('#bsz').value,
    o = (n - 1) >> 1,
    e0 = S.e[cl(y0, 0, H - 1) * W + cl(x0, 0, W - 1)],
    e1 = elv();
  for (let k = 0; k <= L; k++) {
    const t = L ? k / L : 1,
      cx = Math.round(x0 + (x1 - x0) * t),
      cy = Math.round(y0 + (y1 - y0) * t),
      v = Math.round(e0 + (e1 - e0) * t);
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        const x = cx + a - o,
          y = cy + b - o;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if (ramp) {
          const i = y * W + x;
          S.e[i] = v;
          if (S.t[i] === 3 && v > wmax()) S.t[i] = 0;
          S.l[i] = 1;
        } else cell(x, y);
      }
  }
}
const pt = e => {
  const r = cv.getBoundingClientRect();
  return {x: (e.clientX - r.left - view.x) / view.z, y: (e.clientY - r.top - view.y) / view.z};
};
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerleave', () => {
  hv = null;
  renderOv();
});
let strokePushed = false;
function cancelStroke() {
  FLP = null;
  if (!drag) return;
  drag = false;
  PAINT = false;
  cur = null;
  touched.clear();
  if (strokePushed && und.length) loadSnap(und.pop());
  strokePushed = false;
}
function startPinch() {
  const [a, b] = [...ptrs.values()],
    r = cv.getBoundingClientRect();
  pan = null;
  pinch = {
    d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    z: view.z,
    mx: (a.x + b.x) / 2 - r.left,
    my: (a.y + b.y) / 2 - r.top,
    vx: view.x,
    vy: view.y
  };
}
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  altK = e.altKey;
  if (ptrs.size >= 2) {
    cancelStroke();
    peCancel();
    BDR = null;
    hv = null;
    if (ptrs.size === 2) startPinch();
    render();
    return;
  }
  if (tool === 'pan' || e.button > 0) {
    pan = {x: e.clientX, y: e.clientY, vx: view.x, vy: view.y};
    cv.style.cursor = 'grabbing';
    return;
  }
  if (tool === 'pedit') {
    peDown(e, pt(e));
    return;
  }
  if (tool === 'oedit') {
    oeDown(e, pt(e));
    return;
  }
  if (BT.has(tool)) {
    bDown(e, pt(e));
    return;
  }
  const p = pt(e);
  strokePushed = tool !== 'pick';
  if (strokePushed) push();
  touched.clear();
  drag = true;
  PAINT = true;
  last = start = cur = p;
  if (!isR()) applyPt(p);
  if (['paste', 'pick'].includes(tool) || isFill()) render();
  else {
    const r = +$('#bsz').value + 2,
      f = Math.floor;
    renderRect(f(p.x) - r, f(p.y) - r, f(p.x) + r, f(p.y) + r);
  }
});
cv.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pinch) {
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y) || 1,
        r = cv.getBoundingClientRect(),
        mx = (a.x + b.x) / 2 - r.left,
        my = (a.y + b.y) / 2 - r.top,
        z = cl((pinch.z * d) / pinch.d, 3, 120);
      view.z = z;
      view.x = mx - ((pinch.mx - pinch.vx) * z) / pinch.z;
      view.y = my - ((pinch.my - pinch.vy) * z) / pinch.z;
    }
    return renderView();
  }
  if (pan) {
    view.x = pan.vx + e.clientX - pan.x;
    view.y = pan.vy + e.clientY - pan.y;
    return renderView();
  }
  if (altK !== e.altKey) {
    altK = e.altKey;
    renderOv();
  }
  hv = pt(e);
  if (tool === 'pedit') return peMove(e, hv);
  if (tool === 'oedit') return oeMove(e, hv);
  if (BT.has(tool)) return bMove(e, hv);
  if (!drag) {
    if (tool !== 'pan' && !(tool === 'sel' && $('#shp').value === 'r')) renderOv();
    return;
  }
  const p = pt(e);
  cur = p;
  if (!isR()) {
    const n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 0.3) || 1,
      r = +$('#bsz').value + 2,
      f = Math.floor,
      bx = [
        f(Math.min(last.x, p.x)) - r,
        f(Math.min(last.y, p.y)) - r,
        f(Math.max(last.x, p.x)) + r,
        f(Math.max(last.y, p.y)) + r
      ];
    for (let k = 1; k <= n; k++) applyPt({x: last.x + ((p.x - last.x) * k) / n, y: last.y + ((p.y - last.y) * k) / n});
    last = p;
    if (['paste', 'pick', 'door', 'sel', 'flight', 'road', 'terrace'].includes(tool) || isFill()) renderOv();
    else if (tool === 'prop' && $('#pty').value === 'l') render();
    else renderRect(...bx);
  } else renderOv();
});
const up = e => {
  ptrs.delete(e.pointerId);
  const wasPinch = !!pinch;
  if (pinch && ptrs.size < 2) pinch = null;
  if (ptrs.size === 0) {
    if (pan) cv.style.cursor = tool === 'pan' ? 'grab' : '';
    pan = null;
  } else if (wasPinch && ptrs.size === 1) {
    const [p] = [...ptrs.values()];
    pan = {x: p.x, y: p.y, vx: view.x, vy: view.y};
  }
  if (e.pointerType !== 'mouse') hv = null;
  if (EDR) {
    peUp(e);
    return;
  }
  if (ODR) {
    oeUp(e);
    return;
  }
  if (BDR) {
    bUp(e);
    return;
  }
  if (drag && isR() && cur) applyRect();
  if (drag && tool === 'sel' && rmask) fixReg();
  if (drag && tool === 'flight') flightEnd();
  if (drag && (tool === 'road' || tool === 'terrace')) obEnd();
  const was = drag;
  drag = false;
  PAINT = false;
  strokePushed = false;
  if (was) {
    render();
    autosave();
  } else renderOv();
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
let ctl = false,
  wa = 0;
addEventListener('keydown', e => {
  if (e.key === 'Control' || e.key === 'Meta') ctl = true;
});
addEventListener('keyup', e => {
  if (e.key === 'Control' || e.key === 'Meta') ctl = false;
});
addEventListener('blur', () => {
  ctl = false;
  if (altK) {
    altK = false;
    renderOv();
  }
});
addEventListener('keydown', e => {
  if (e.key === 'Alt' && !altK) {
    altK = true;
    renderOv();
  }
});
addEventListener('keyup', e => {
  if (e.key === 'Alt') {
    altK = false;
    renderOv();
  }
});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    if (ctl && (e.ctrlKey || e.metaKey)) {
      wa += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      while (Math.abs(wa) >= 90) {
        nudge(wa < 0 ? 1 : -1);
        wa -= Math.sign(wa) * 90;
      }
      return;
    }
    const r = cv.getBoundingClientRect(),
      dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoom(Math.exp(-cl(dy, -300, 300) * (e.ctrlKey ? 0.01 : 0.0014)), e.clientX - r.left, e.clientY - r.top);
  },
  {passive: false}
);
