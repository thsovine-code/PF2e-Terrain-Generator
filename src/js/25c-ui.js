// ---- Panel helpers: encounter notes for what is on the map, Look presets and section summaries, slider readouts,
// the File menu and the grid button. Functions here are declarations so loadSnap (01-core) can call notesUI early.

// The scenes on the map (ONMAP), as names and as an arrangement sentence.
function scnNames(q) {
  return q && q.s ? q.s.map(sname) : [];
}
function scnHow(q) {
  const n = scnNames(q);
  if (n.length < 2) return '';
  if (q.m === 'r') return 'Generated into parts of the map with the Region tool: ' + n.join(', ') + '.';
  if (q.m === 'b')
    return (
      'Blended: the land, water and look of ' +
      n[0] +
      ' round the centrepiece of ' +
      n[1] +
      (n[2] ? ', with ' + n[2] + ' in its own part beside them.' : '.')
    );
  return n[2]
    ? 'Side by side: ' +
        n[0] +
        ' takes one side of the map; ' +
        n[1] +
        ' and ' +
        n[2] +
        ' share the other, meeting along winding, blended seams.'
    : 'Side by side: ' +
        n[0] +
        ' and ' +
        n[1] +
        ' share the map, each in its own part, meeting along a winding, blended seam.';
}
// A scene generated into a Region joins what is on the map (at most four names, latest last); otherwise it replaces it.
// l holds the layout each one got (24n).
function scnAdd(nm, inRegion, lay) {
  const q = ONMAP,
    o = [nm, lay || ''];
  if (!inRegion || !q || !q.s || !q.s.length) return {s: [nm], l: [o[1]]};
  const a = q.s
      .map((x, i) => [x, (q.l || [])[i] || ''])
      .filter(x => x[0] !== nm)
      .concat([o])
      .slice(-4),
    r = {s: a.map(x => x[0]), l: a.map(x => x[1])};
  if (a.length > 1) r.m = 'r';
  return r;
}
// Greys a layer canvas pixel by pixel, keeping its transparency (Export layers with Grayscale on).
function grayLayer(c) {
  const g = c.getContext('2d'),
    im = g.getImageData(0, 0, c.width, c.height),
    d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const v = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  g.putImageData(im, 0, 0);
}
// Each note reads: what the place is, who holds it, then "Ways in:" and "Rule idea:", which get their own lines.
const noteParts = t => (t || '').split(/ (?=Ways in:|Rule idea:)/);
function notesUI() {
  const q = ONMAP,
    n = scnNames(q),
    om = $('#onmap'),
    box = $('#snote'),
    sum = $('#encS');
  if (!box) return;
  const lbl =
    n.join(' + ') +
    (n.length > 1 ? (q.m === 'b' ? ' (blended)' : q.m === 'r' ? ' (in regions)' : ' (side by side)') : '');
  if (om)
    om.textContent = n.length
      ? 'On the map: ' +
        n
          .map((t, i) => {
            const l = noteOf(q, i).n;
            return l ? t + ' – ' + l : t;
          })
          .join(' + ') +
        lbl.slice(n.join(' + ').length)
      : 'Nothing generated on this map yet.';
  if (sum) sum.textContent = n.length ? n.join(' + ') : 'none yet';
  box.textContent = '';
  if (!n.length) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = 'Generate a scene and its notes appear here: who holds the ground, the ways in, and a rule idea.';
    box.append(p);
    return;
  }
  const how = scnHow(q);
  if (how) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = how;
    box.append(p);
  }
  q.s.forEach((k, i) => {
    const h = document.createElement('h3'),
      N = noteOf(q, i);
    h.textContent = n[i] + (N.n ? ': ' + N.n : '');
    box.append(h);
    noteParts(N.t).forEach(t => {
      const p = document.createElement('p'),
        m = /^(Ways in:|Rule idea:)\s*/.exec(t);
      if (m) {
        const b = document.createElement('b');
        b.textContent = m[1] + ' ';
        p.append(b, t.slice(m[0].length));
      } else p.textContent = t;
      box.append(p);
    });
  });
}
// The notes as plain lines of at most w characters, for the print PDF.
function notesLines(w) {
  const q = ONMAP,
    n = scnNames(q);
  if (!n.length) return [];
  const out = ['Encounter notes - ' + n.join(' + '), ''],
    wrap = t => {
      let l = '';
      for (const word of t.split(/\s+/)) {
        if (l && (l + ' ' + word).length > w) {
          out.push(l);
          l = word;
        } else l = l ? l + ' ' + word : word;
      }
      if (l) out.push(l);
    };
  const how = scnHow(q);
  if (how) {
    wrap(how);
    out.push('');
  }
  q.s.forEach((k, i) => {
    const N = noteOf(q, i);
    out.push((n[i] + (N.n ? ': ' + N.n : '')).toUpperCase());
    noteParts(N.t).forEach(wrap);
    out.push('');
  });
  return out;
}
// PDF string text: plain ASCII, with the characters PDF strings treat specially escaped.
const pdfTxt = t =>
  t
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .normalize('NFD')
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/[\\()]/g, '\\$&');

// ---- Look: readouts on every slider, one-line summaries on each closed section, and presets.
const pct = v => Math.round(+v * 100) + '%',
  OUTF = {la: v => v + '°', gth: v => v + ' px'};
const optT = id => {
  const s = $('#' + id);
  return s.options[s.selectedIndex] ? s.options[s.selectedIndex].textContent : '';
};
const LSUM = {
  lkT: () =>
    (+$('#sty').value < 0.35 ? 'terraced' : +$('#sty').value > 0.65 ? 'smooth slopes' : 'between') +
    ', ' +
    optT('chs').toLowerCase() +
    ' chasms' +
    ($('#ncn').checked ? ', no canopies' : ''),
  lkL: () =>
    'sun ' +
    $('#la').value +
    '°, ' +
    (+$('#lk').value < 0.05
      ? 'overcast'
      : +$('#lk').value < 0.4
        ? 'soft'
        : +$('#lk').value < 0.75
          ? 'medium'
          : 'strong'),
  lkP: () => 'ink ' + pct($('#ink').value) + ', watercolour ' + pct($('#pnt').value),
  lkA: () =>
    ($('#wx').value === 'none' ? 'clear' : optT('wx').toLowerCase()) +
    ', vignette ' +
    pct($('#vig').value) +
    ($('#gry').checked ? ', grayscale' : ''),
  lkG: () => ($('#gon').checked ? optT('gst').toLowerCase() + ', ' + pct($('#gop').value) : 'off'),
  lkM: () =>
    $('#gmo').value === 'off'
      ? $('#dif').checked
        ? 'difficult terrain'
        : 'off'
      : optT('gmo').toLowerCase() + ($('#dif').checked ? ', difficult terrain' : '')
};
// Presets set only the controls they list. Painterly, Clean print and Grayscale also bring a night map back to day.
const LPRE = {
  paint: {
    ink: 0.7,
    pol: 0.5,
    pnt: 0.6,
    ptx: 0.4,
    vig: 0.35,
    csh: 0.7,
    aos: 0.6,
    gry: false,
    gon: true,
    gop: 0.35,
    gcol: '#000000'
  },
  print: {
    ink: 0.35,
    pol: 0.35,
    pnt: 0,
    ptx: 0.15,
    vig: 0,
    csh: 0.45,
    aos: 0.35,
    gry: false,
    gon: true,
    gop: 0.5,
    gcol: '#000000',
    wx: 'none'
  },
  night: {tod: 'n', ink: 0.6, pol: 0.5, pnt: 0.5, ptx: 0.3, vig: 0.6, csh: 0.6, aos: 0.6, gry: false},
  gray: {gry: true, gon: false, vig: 0, ink: 0.7, pnt: 0.3, ptx: 0.3, wx: 'none'}
};
const lpSame = (k, v) => {
  const el = $('#' + k);
  return el.type === 'checkbox'
    ? el.checked === v
    : typeof v === 'number'
      ? Math.abs(+el.value - v) < 1e-6
      : el.value === v;
};
const lpOn = p => Object.entries(LPRE[p]).every(([k, v]) => lpSame(k, v)) && (p === 'night' || $('#tod').value !== 'n');
function lookUI() {
  document.querySelectorAll('#p-look input[type=range]').forEach(r => {
    const o = $('#' + r.id + 'o');
    if (o) o.textContent = (OUTF[r.id] || pct)(r.value);
  });
  for (const id in LSUM) {
    const s = document.querySelector('#' + id + '>summary>.sum');
    if (s) s.textContent = LSUM[id]();
  }
  const g = $('#gon').checked,
    b = $('#grdb');
  b.classList.toggle('on', g);
  b.setAttribute('aria-pressed', g);
  document.querySelectorAll('#lpre button').forEach(x => x.classList.toggle('on', lpOn(x.dataset.l)));
  const os = $('#goptS');
  if (os)
    os.textContent = [
      optT('glay').replace(/ \(.*/, ''),
      optT('gtier').replace(/ \(.*/, ''),
      'level ' + $('#glvl').value.replace(/^1$/, '1–4').replace(/^2$/, '5–10').replace(/^3$/, '11–20')
    ]
      .join(', ')
      .toLowerCase();
}
document.querySelectorAll('#lpre button').forEach(
  x =>
    (x.onclick = () => {
      const P = LPRE[x.dataset.l],
        l = lookGet();
      if (x.dataset.l !== 'night' && $('#tod').value === 'n') $('#tod').value = 'd';
      for (const [k, v] of Object.entries(P)) {
        const el = $('#' + k);
        if (el.type === 'checkbox') el.checked = v;
        else el.value = v;
      }
      wxUI();
      lookUI();
      lookStep(lookDiff(l));
      lookSync();
      inval = 2;
      render();
      autosave();
    })
);
document.querySelectorAll('#p-look input,#p-look select,#goptD select').forEach(el => {
  el.addEventListener('input', lookUI);
  el.addEventListener('change', lookUI);
});

// ---- Grid button on the map: the same switch as Look ▸ Grid ▸ Show grid.
$('#grdb').onclick = () => {
  $('#gon').checked = !$('#gon').checked;
  lookUI();
  render();
  autosave();
};

// ---- Undo for the look. Every control in the Look tab, and what a scene remembers about the look it replaced (25), as one object;
// lookDiff(l) is what l had that has changed since, or null. Changing a control by hand, a preset and All roofs each make a step
// (repeated nudges of one control within a second make one). Changes made while a scene is being previewed belong to the preview
// (pvEnd). Grid and GM overlay are for viewing, so switching them is not a step, though a preset puts them back with the rest.
const LKK = [...document.querySelectorAll('#p-look input,#p-look select')].map(e => e.id),
  LKF = {
    lookSsn: [() => lookSsn, v => (lookSsn = v)],
    lookWx: [() => lookWx, v => (lookWx = v)],
    lookChs: [() => lookChs, v => (lookChs = v)],
    chsPrev: [() => chsPrev, v => (chsPrev = v)]
  };
let LK0 = null,
  LKS = null,
  LKT = 0;
function lookGet() {
  const o = {};
  for (const k of LKK) {
    const el = $('#' + k);
    o[k] = el.type === 'checkbox' ? el.checked : el.value;
  }
  for (const k in LKF) o[k] = LKF[k][0]();
  return o;
}
function lookSync() {
  LK0 = lookGet();
}
function lookDiff(l) {
  const n = lookGet(),
    o = {};
  let any = false;
  for (const k in l)
    if (l[k] !== n[k]) {
      o[k] = l[k];
      if (!LKF[k]) any = true;
    }
  return any ? o : null;
}
function lookSet(o) {
  for (const k in o) {
    if (LKF[k]) {
      LKF[k][1](o[k]);
      continue;
    }
    const el = $('#' + k);
    if (el.type === 'checkbox') el.checked = o[k];
    else el.value = o[k];
  }
  wxUI();
  gmUI();
  setTheme();
  lookUI();
  lookSync();
  inval = 2;
}
function lookStep(d) {
  if (!d || pv) return;
  const t = und[und.length - 1],
    k = Object.keys(d).join(),
    now = performance.now();
  red = [];
  if (t && t === LKS && now - LKT < 1000 && Object.keys(t.look).join() === k) {
    LKT = now;
    return;
  }
  LKS = {look: d};
  LKT = now;
  und.push(LKS);
  undRoom(40);
}
// the step just pushed also changed the look from l
function lookOn(l) {
  const d = lookDiff(l);
  if (d) und[und.length - 1].look = d;
  lookSync();
  lookUI();
}
{
  const P = $('#p-look');
  for (const ev of ['pointerdown', 'focusin', 'keydown']) P.addEventListener(ev, lookSync, true);
  P.addEventListener('change', e => {
    const k = e.target.id;
    if (LK0 && LKK.includes(k) && !e.target.closest('#lkG,#lkM')) {
      const el = e.target,
        v = el.type === 'checkbox' ? el.checked : el.value;
      if (v !== LK0[k]) lookStep({[k]: LK0[k]});
    }
    lookSync();
  });
}

// ---- Menus under a button (File, and the maps on a phone): open(true or false); Esc or a press elsewhere closes one.
function menuUI(btn, menu, wrap, before) {
  const B = $('#' + btn),
    M = $('#' + menu),
    open = o => {
      if (o && before) before();
      M.hidden = !o;
      B.setAttribute('aria-expanded', o);
      B.classList.toggle('on', o);
    };
  B.onclick = e => {
    e.stopPropagation();
    open(M.hidden);
  };
  addEventListener('pointerdown', e => {
    if (!M.hidden && !$('#' + wrap).contains(e.target)) open(false);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !M.hidden) {
      open(false);
      B.focus();
    }
  });
  return open;
}
const fmOpen = menuUI('fmb', 'fmenu', 'fmw');
['sv', 'ld', 'xp', 'xl', 'xpr'].forEach(i => $('#' + i).addEventListener('click', () => fmOpen(false)));
document
  .querySelectorAll('#fmenu select,#fmenu input[type=checkbox]')
  .forEach(el => el.addEventListener('change', () => autosave()));
notesUI();
lookUI();

// ---- Dialogs (help, scenes). One is open at a time: the keyboard stays inside it, the map's shortcuts rest, Esc or a press
// outside closes it, and the focus goes back to where it was.
let DLG = null;
function dlgClose() {
  if (!DLG) return;
  const {d, back, end} = DLG;
  DLG = null;
  d.hidden = true;
  if (end) end();
  if (back && back.isConnected) back.focus();
}
function dlgOpen(id, first, end) {
  dlgClose();
  const d = $('#' + id);
  DLG = {d, back: document.activeElement, end};
  d.hidden = false;
  $(first).focus();
}
addEventListener(
  'keydown',
  e => {
    if (!DLG) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape' || (e.key === '?' && DLG.d.id === 'kbo')) {
      e.preventDefault();
      dlgClose();
      return;
    }
    if (e.key === 'Tab') {
      const L = [...DLG.d.querySelectorAll('button,a[href],input,select,[tabindex="0"]')].filter(x => x.offsetParent),
        a = document.activeElement,
        i = L.indexOf(a);
      if (i < 0 || (e.shiftKey ? i === 0 : i === L.length - 1)) {
        e.preventDefault();
        L[e.shiftKey ? L.length - 1 : 0].focus();
      }
    }
  },
  true
);
for (const d of document.querySelectorAll('.dlg'))
  d.addEventListener('pointerdown', e => {
    if (e.target === d) dlgClose();
  });
// Help: what touch does, then the keys (on a touch screen that comes first; with a mouse only the keys matter)
function helpOpen() {
  if (DLG) {
    dlgClose();
    return;
  }
  const touch = matchMedia('(any-pointer:coarse)').matches,
    T = [
      ['One finger', 'uses the tool you have picked; with Pan it moves the map'],
      ['Two fingers', 'move and zoom the map with any tool'],
      ['⌫ Remove', 'makes the tool take away instead of add'],
      ['Generate', 'picks a scene and makes a map; Keep or Cancel it before going on'],
      ['Explain', 'writes out what every setting in the panel does'],
      ['The bar above the panel', 'drag it to resize the panel, tap it to open or close it']
    ];
  $('#kbt').innerHTML = touch
    ? '<h3>On a touch screen</h3><dl>' + T.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl>'
    : '';
  buildKb();
  dlgOpen('kbo', '#kbx');
}
$('#kbb').onclick = helpOpen;
$('#kbx').onclick = dlgClose;

// ---- Explain: the hints that show when a mouse rests on a setting, written out under it, for touch screens and anyone who wants
// them. They are always in the page, so screen readers find them (aria-describedby); the button shows them all.
{
  const tip = (L, after) => {
    const p = document.createElement('p');
    p.className = 'tip';
    for (const [n, t] of L) {
      const s = document.createElement('span');
      if (n) {
        const b = document.createElement('b');
        b.textContent = n + ': ';
        s.append(b);
      }
      s.append(t);
      p.append(s);
    }
    after.after(p);
    return p;
  };
  for (const l of [...document.querySelectorAll('#pbody label[title]')].reverse()) {
    const p = tip([[l.closest('.row') ? l.textContent.trim() : '', l.title]], l.closest('.row') || l),
      c = l.querySelector('input,select');
    if (c) {
      p.id = 'tip-' + c.id;
      c.setAttribute('aria-describedby', p.id);
    }
  }
  {
    const R = new Map();
    for (const b of document.querySelectorAll('#pbody button[title]')) {
      if (b.title === b.getAttribute('aria-label')) continue;
      const r = b.closest('.row,.act,.seg') || b;
      R.set(r, (R.get(r) || []).concat(b));
    }
    for (const [r, B] of R)
      tip(
        B.map(b => [b.textContent.replace('…', '').trim(), b.title]),
        r
      );
  }
  let on = false;
  try {
    on = localStorage.getItem('tmp-tips') === '1';
  } catch (_) {}
  const set = () => {
    $('#pbody').classList.toggle('tips', on);
    $('#tipb').classList.toggle('on', on);
    $('#tipb').setAttribute('aria-pressed', on);
  };
  set();
  $('#tipb').onclick = () => {
    on = !on;
    set();
    if (on && sheetMode() === 'min') sheetSet('half');
    try {
      localStorage.setItem('tmp-tips', on ? '1' : '0');
    } catch (_) {}
  };
}

// ---- Phone: the panel is a bottom sheet over the map (styles.css, max-width 820px). Three heights: tabs only (min),
// half the screen and nearly all of it. Drag the grip (or the tab row) to resize; it settles on the nearest height.
// Tapping the grip opens a closed sheet to half and closes an open one. Generating closes it so the preview shows.
let fitV = null;
const phone = () => matchMedia('(max-width:820px)').matches;
function sheetMode() {
  const a = $('#insp');
  return a.classList.contains('min') ? 'min' : a.classList.contains('full') ? 'full' : 'half';
}
function sheetOcc() {
  return phone() ? $('#insp').getBoundingClientRect().height : 0;
}
function sheetSet(m) {
  const a = $('#insp'),
    fitted = fitV && view.z === fitV.z && view.x === fitV.x && view.y === fitV.y;
  a.style.height = '';
  a.classList.toggle('min', m === 'min');
  a.classList.toggle('full', m === 'full');
  $('#pcol').textContent = m === 'min' ? '▴' : '▾';
  {
    const t = m === 'min' ? 'Show panel' : 'Hide panel';
    $('#pcol').title = t;
    $('#pcol').setAttribute('aria-label', t);
  }
  sheetVar();
  // half and full animate their height: re-fit once it has settled (closed is height:auto, which does not animate)
  if (fitted) {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      a.removeEventListener('transitionend', go);
      fit();
    };
    a.addEventListener('transitionend', go);
    setTimeout(go, 260);
  }
}
// --shv: how much of the map the sheet covers, so the preview bar and messages sit above it; --tb: the tools strip
function sheetVar() {
  const r = document.documentElement.style;
  r.setProperty('--shv', sheetOcc() + 'px');
  r.setProperty('--tb', (phone() ? $('#tools').getBoundingClientRect().height : 0) + 'px');
}
new ResizeObserver(sheetVar).observe($('#insp'));
new ResizeObserver(sheetVar).observe($('#tools'));
{
  const g = $('#grab');
  let d = null;
  const vh = () => innerHeight,
    hs = () => ({min: $('#ptabs').getBoundingClientRect().height + 14, half: vh() * 0.45, full: vh() * 0.86});
  const down = e => {
    if (!phone() || e.button > 0) return;
    if (e.currentTarget !== g && e.target.closest('button')) return;
    d = {
      y: e.clientY,
      h: $('#insp').getBoundingClientRect().height,
      moved: false,
      id: e.pointerId,
      el: e.currentTarget
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };
  const move = e => {
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 6) d.moved = true;
    if (!d.moved) return;
    const a = $('#insp');
    a.classList.add('drag');
    a.classList.remove('min');
    a.style.height = cl(d.h - dy, hs().min, vh() * 0.9) + 'px';
    $('#pcol').textContent = '▾';
  };
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const a = $('#insp');
    a.classList.remove('drag');
    if (d.moved) {
      dragT = performance.now();
      const h = a.getBoundingClientRect().height,
        H = hs();
      sheetSet(Object.keys(H).reduce((b, k) => (Math.abs(H[k] - h) < Math.abs(H[b] - h) ? k : b), 'half'));
    }
    d = null;
  };
  // a tap is a click (the one that ends a drag is ignored)
  let dragT = 0;
  g.addEventListener('click', () => {
    if (phone() && performance.now() - dragT > 300) sheetSet(sheetMode() === 'min' ? 'half' : 'min');
  });
  for (const el of [g, $('#ptabs')]) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
}
if (phone()) sheetSet('min');
sheetVar();
addEventListener('resize', sheetVar);
