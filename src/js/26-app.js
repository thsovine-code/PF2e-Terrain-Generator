let TABS = [{name: 'Map 1'}],
  ct = 0;
// a message that goes away by itself (say, in 25-scene-runner, shows one until the next)
const flash = (t, ms, act) => {
  say(t, act);
  sayT = setTimeout(() => say(''), ms || 2500);
};
// A tab is {name, snap, und, red, ui, th, wm, view}: its map as a snap() (01-core), its undo lists, its settings, and where the
// view was. ser is the form autosave keeps, until the tab changes. tabSave fills it in from the page; tabPut puts its map and settings on the
// page (what it lacks stays as it is: a new tab has no settings, a loaded one no view).
function tabSave(t) {
  t.snap = snap();
  t.und = und;
  t.red = red;
  t.ui = uiGet();
  t.th = $('#thm').value;
  t.wm = wmax();
  t.view = {...view};
  t.ser = null;
}
function tabPut(t) {
  BSEL = null;
  loadSnap(t.snap || blank(80, 60));
  uiSet(t.ui);
  if (t.th) applyThemeName(t.th);
  if (t.wm !== undefined) {
    $('#wmx').value = t.wm;
    wmu();
  }
  if (t.snap) scnToSel(); // a new tab keeps the scenes picked
  if (t.view) view = {...t.view};
  else fit();
}
function tabLoad(t) {
  pvEnd(true);
  tabPut(t);
  und = t.und || [];
  red = t.red || [];
  render();
}
function newTab(name, copy) {
  tabSave(TABS[ct]);
  const t = {name: name || 'Map ' + (TABS.length + 1)};
  if (copy) {
    const o = TABS[ct];
    Object.assign(t, {ui: o.ui, th: o.th, wm: o.wm, view: o.view, snap: {...o.snap, rg: null, rm: null}});
  }
  TABS.push(t);
  ct = TABS.length - 1;
  tabLoad(t);
  tabsUI();
  autosave();
}
function switchTab(i) {
  if (i === ct) return;
  tabSave(TABS[ct]);
  ct = i;
  tabLoad(TABS[i]);
  tabsUI();
  autosave();
}

// Closed maps can be brought back, with their undo steps, until the page is reloaded (the last five of them).
const CLOSED = [];
function closeTab() {
  if (TABS.length < 2) {
    flash('This is your only map. Add another one before you close it.');
    return;
  }
  pvEnd(true);
  const t = TABS[ct],
    at = ct;
  tabSave(t);
  TABS.splice(at, 1);
  CLOSED.push({t, at});
  if (CLOSED.length > 5) CLOSED.shift();
  ct = Math.min(ct, TABS.length - 1);
  tabLoad(TABS[ct]);
  tabsUI();
  autosave();
  flash('Closed ' + t.name + '.', 10000, ['Undo', reopenTab]);
}
function reopenTab() {
  const c = CLOSED.pop();
  if (!c) return;
  tabSave(TABS[ct]);
  ct = Math.min(c.at, TABS.length);
  TABS.splice(ct, 0, c.t);
  tabLoad(c.t);
  tabsUI();
  autosave();
  flash(c.t.name + ' is open again.');
}
$('#rtb').onclick = () => {
  fmOpen(false);
  reopenTab();
};
// The maps: a row of tabs, or on a phone, where a row has no room, one button with a menu (styles.css shows one or the other).
const newBtn = (t, f, title) => {
  const b = document.createElement('button');
  b.textContent = t;
  if (title) {
    b.title = title;
    b.setAttribute('aria-label', title);
  }
  b.onclick = f;
  return b;
};
function tabName(t, at, done) {
  const q = document.createElement('input');
  q.value = t.name;
  q.className = 'tabin';
  q.setAttribute('aria-label', 'Name of the map');
  at.replaceWith(q);
  q.focus();
  q.select();
  q.onblur = () => {
    t.name = q.value.trim() || t.name;
    tabsUI();
    autosave();
    if (done) done();
  };
  q.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') q.blur();
    if (e.key === 'Escape') {
      q.value = t.name;
      q.blur();
    }
  };
}
function tabsUI() {
  const bar = $('#tabs'),
    list = document.createElement('div');
  list.id = 'tabl';
  bar.textContent = '';
  TABS.forEach((t, i) => {
    const b = newBtn(t.name, () => switchTab(i));
    b.className = 'tab' + (i === ct ? ' on' : '');
    b.title = 'Click to switch, double-click to rename';
    b.setAttribute('aria-current', i === ct);
    b.ondblclick = () => tabName(t, b);
    list.append(b);
  });
  bar.append(
    list,
    newBtn('+', () => newTab(), 'New map'),
    newBtn('⧉', () => newTab(TABS[ct].name + ' copy', true), 'Duplicate this map'),
    newBtn('×', closeTab, 'Close this map')
  );
  const a = list.children[ct];
  if (a) list.scrollLeft = a.offsetLeft - list.offsetLeft - (list.clientWidth - a.offsetWidth) / 2;
  $('#tmn').textContent = TABS[ct].name;
  $('#rtR').hidden = !CLOSED.length;
}
const tmOpen = menuUI('tmb', 'tmenu', 'tmw', () => {
  const M = $('#tmenu'),
    go = f => () => {
      tmOpen(false);
      f();
    },
    h = document.createElement('hr');
  M.textContent = '';
  TABS.forEach((t, i) => {
    const b = newBtn(
      t.name,
      go(() => switchTab(i))
    );
    b.className = 'tmi' + (i === ct ? ' cur' : '');
    b.setAttribute('aria-current', i === ct);
    M.append(b);
  });
  M.append(h);
  const rn = newBtn('Rename…', () => tabName(TABS[ct], rn, () => tmOpen(false)));
  for (const b of [
    newBtn(
      'New map',
      go(() => newTab())
    ),
    newBtn(
      'Duplicate this map',
      go(() => newTab(TABS[ct].name + ' copy', true))
    ),
    rn,
    newBtn('Close this map', go(closeTab)),
    ...(CLOSED.length ? [newBtn('Reopen closed map', go(reopenTab))] : [])
  ]) {
    b.classList.add('tmi');
    M.append(b);
  }
});
const UIK = [
  'strn',
  'slnd',
  'stop',
  'gpu',
  'vig',
  'wx',
  'wxa',
  'ssn',
  'tod',
  'csh',
  'csl',
  'aos',
  'ink',
  'pol',
  'pnt',
  'ptx',
  'gry',
  'xnt',
  'la',
  'lk',
  'gon',
  'gop',
  'gcol',
  'gth',
  'gst',
  'gly',
  'gmo',
  'cti',
  'dif',
  'sty',
  'ssk',
  'ncn',
  'chs',
  'cwl',
  'pal',
  'scl',
  'xg',
  'xo',
  'prs',
  'ppg',
  'rty',
  'wmt',
  'wkd',
  'hst',
  'glay',
  'gtier',
  'glvl',
  'gsh',
  'gsw',
  'gsf',
  'rfm',
  'bkind',
  'bfur',
  'swd',
  'srd',
  'slot'
];
const uiGet = () => ({
  ...Object.fromEntries(
    UIK.map(k => {
      const el = $('#' + k);
      return [k, el.type === 'checkbox' ? el.checked : el.value];
    })
  ),
  lookChs,
  chsPrev
});
// Older saves: Auto season, slope-mark styles and separate contour/number toggles map onto the new controls.
const uiSet = o => {
  if (!o) return;
  o = {...o};
  if (o.ssn === 'a') o.ssn = 's';
  if (typeof o.ssk === 'string') o.ssk = o.ssk !== 'none';
  if (o.gmo === undefined && (o.ctr !== undefined || o.enm !== undefined)) o.gmo = o.ctr ? 'c' : o.enm ? 'h' : 'off';
  if (o.xo === undefined && (o.xc || o.xn)) o.xo = true;
  UIK.forEach(k => {
    if (o[k] === undefined) return;
    const el = $('#' + k);
    if (el.type === 'checkbox') el.checked = !!o[k];
    else {
      el.value = o[k];
      if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.selectedIndex = 0;
    }
  });
  if (o.lookChs !== undefined) {
    lookChs = !!o.lookChs;
    chsPrev = o.chsPrev || '0';
  }
  hstApply();
  gmUI();
  wxUI();
  sliUI();
  lookUI();
  lookSync();
};
function showPane(p) {
  if (p === 'map') {
    setTimeout(gpuNote, 0);
    rzUI();
  }
  document.querySelectorAll('.ptab').forEach(b => {
    b.classList.toggle('on', b.dataset.p === p);
    b.setAttribute('aria-pressed', b.dataset.p === p);
  });
  document.querySelectorAll('.pane').forEach(x => (x.hidden = x.id !== 'p-' + p));
  if (sheetMode() === 'min') sheetSet('half');
}
document.querySelectorAll('.ptab').forEach(b => (b.onclick = () => showPane(b.dataset.p)));
$('#pcol').onclick = () => sheetSet(sheetMode() === 'min' ? 'half' : 'min');
$('#panb').onclick = () => setTool(tool === 'pan' ? prevTool : 'pan');
function nudge(d) {
  const id =
      {
        elev: 'elv',
        ramp: 'elv',
        raise: 'est',
        lower: 'est',
        terr: 'trr',
        biome: 'bsel',
        prop: 'pty',
        scatter: 'sct',
        path: 'pth',
        rough: 'rty'
      }[tool] || 'elv',
    el = $('#' + id);
  if (el.tagName === 'SELECT') el.selectedIndex = cl(el.selectedIndex + d, 0, el.options.length - 1);
  else {
    el.value = cl(+el.value + d * (id === 'elv' ? eStep() : 1), +el.min, +el.max);
    el.oninput && el.oninput();
  }
  render();
}
// Generators always preview: Keep, Re-roll or Cancel. Re-rolling or generating again replaces the preview; Keep leaves one undo step.
// Keeping one adds the look it changed to that step, so undoing it later brings the old look back as well.
// Undoing a preview puts the map's look back, but not the generator settings (Layout, Complexity, Party level and the
// height, water and difficult-terrain sliders): those are what the person just chose for the next roll.
const GSET = ['glay', 'gtier', 'glvl', 'gsh', 'gsw', 'gsf'],
  pvUI = o => {
    const k = GSET.map(n => $('#' + n).value);
    uiSet(o);
    GSET.forEach((n, j) => ($('#' + n).value = k[j]));
    sliUI();
    lookUI();
  };
function pvEnd(keep) {
  if (!pv) return;
  if (!keep) {
    loadSnap(pv.s);
    pvUI(pv.l.ui);
    applyThemeName(pv.l.th);
    und.length = pv.u;
    red = [];
    render();
    autosave();
  } else {
    const d = lookDiff(pv.l.lk),
      s = und[pv.u];
    if (d) {
      if (s) s.look = d;
      else und.push({look: d});
    }
  }
  pv = null;
  $('#pvb').hidden = true;
}
function pvRun(fn) {
  if (phone() && sheetMode() !== 'min') sheetSet('min');
  if (pv) {
    loadSnap(pv.s);
    und.length = pv.u;
    red = [];
    pvUI(pv.l.ui);
    applyThemeName(pv.l.th);
  } else {
    undRoom(39);
    pv = {s: snap(), u: und.length, l: {ui: uiGet(), th: $('#thm').value, lk: lookGet()}};
  }
  gnOn = true;
  try {
    fn();
  } finally {
    gnOn = false;
  }
  und.length = Math.min(und.length, pv.u + 1);
  $('#pvb').hidden = false;
  render();
}
$('#sty').oninput = render;
$('#sty').onchange = () => autosave();
function doPick(p) {
  const x = Math.floor(p.x),
    y = Math.floor(p.y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x,
    tr = $('#trr');
  $('#elv').value = S.e[i];
  $('#elv').oninput();
  tr.selectedIndex = S.f[i] ? 5 + S.f[i] : Math.min(S.t[i], tr.options.length - 1);
  if (S.b[i]) $('#bsel').value = S.b[i] === B_MEADOW4 ? 0 : S.b[i] - 1;
  hstApply();
  flash('Picked ' + S.e[i] * 2.5 + ' ft, ' + tr.options[tr.selectedIndex].textContent);
  setTool(prevTool === 'pick' ? 'elev' : prevTool);
}
$('#pkb').onclick = () => setTool(tool === 'pick' ? prevTool : 'pick');
function buildKb() {
  const t = TG.map(([, n, h]) => '<dt>' + h + '</dt><dd>' + n + '</dd>').join(''),
    m = [
      ['R / L / M / J', 'Height: raise, lower, smooth, ramp'],
      ['N', 'Paint: biome'],
      ['F', 'Fill (Height or Paint)'],
      ['Y', 'Props: scatter'],
      ['K', 'Props: edit (select, move, turn, resize)'],
      ['Del / Ctrl+D', 'Props: edit — delete / duplicate the selection'],
      ['[ ] in Props: edit', 'Resize the selection (Shift turns it)'],
      ['O', 'Walls: door'],
      ['I', 'Pick from the map'],
      ['U', 'Paste'],
      ['V', 'Pan (toggle)'],
      ['W A S D / arrows', 'Pan the map (Shift = faster)'],
      ['[ ]', 'Elevation, or brush size with Shift'],
      ['+ / −  or Ctrl+wheel', 'Change the tool’s main value'],
      ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo, for the map and its look'],
      ['Ctrl+C / X / V', 'Copy / cut region, paste'],
      ['Esc', 'Leave paste or pick'],
      ['Alt + paint', 'Remove instead of add (flips the Remove setting)'],
      ['?', 'Show or hide this list']
    ]
      .map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>')
      .join('');
  $('#kbl').innerHTML = t + m;
}
// the preview's Re-roll redoes what is being previewed with a new seed (the dice beside Generate always uses the scene lists)
$('#pvk').onclick = () => pvEnd(true);
$('#pvc').onclick = () => pvEnd(false);
$('#pvr').onclick = () => {
  rollSeed();
  if (lastGen) pvRun(lastGen);
};
function regUI() {
  const c = $('#regc');
  c.hidden = !reg;
  if (reg)
    c.firstElementChild.textContent = rmask
      ? 'Painted region limits generators'
      : 'Region ' + (reg[2] - reg[0] + 1) + '×' + (reg[3] - reg[1] + 1) + ' limits generators';
}
async function give(name, data) {
  let d = null;
  try {
    d = window.claude && (await window.claude.use('downloads'));
  } catch (_) {}
  if (d) {
    try {
      await d.save({filename: name, data});
      flash('Saved ' + name);
    } catch (err) {
      flash(
        err && err.code === 'declined' ? 'Save cancelled.' : 'Could not save: ' + ((err && err.code) || 'error'),
        6000
      );
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  a.download = name;
  a.click();
  flash('Downloaded ' + name);
}
const fnameD = (x, ex) =>
  (TABS[ct].name.replace(/[^a-zA-Z0-9 _-]+/g, '').trim() || 'map').replace(/ +/g, '_') +
  '_' +
  W +
  'x' +
  H +
  (ex || '') +
  '.' +
  x;
const exOpts = px => ({
  ...gridOpts(),
  gp: px ? gpFor(px) : 0,
  on: $('#xg').checked,
  ...($('#xo').checked ? {} : {gm: 'off', dif: false})
});
// VTT layers: cast shadows on their own (the ground layer is built without them) and the tree canopy tinted for time of day.
function shadowLayer(c, px) {
  const csh = +$('#csh').value * sun().cf,
    aos = +$('#aos').value;
  if (csh <= 0 && aos <= 0) return;
  const LA = (+$('#la').value * Math.PI) / 180,
    CS = castShadow(Math.cos(LA), Math.sin(LA), csh, +$('#csl').value),
    GW = W * SG,
    GH = H * SG,
    cv2 = document.createElement('canvas');
  cv2.width = GW;
  cv2.height = GH;
  const x = cv2.getContext('2d'),
    im = x.createImageData(GW, GH),
    d = im.data;
  for (let k = 0; k < GW * GH; k++) {
    const AO = castShadow.ao,
      a = Math.min(1, Math.min(1, CS[k] * csh * 1.25) * 0.5 + (AO ? AO[k] * aos * 0.45 : 0)),
      o = k * 4;
    d[o] = 0;
    d[o + 1] = 25;
    d[o + 2] = 70;
    d[o + 3] = Math.round(a * 255);
  }
  x.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(cv2, 0, 0, W * px, H * px);
}
function layerGrade(c) {
  const t = $('#tod').value;
  if (t === 'd') return;
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = t === 'n' ? 'rgba(20,32,80,.55)' : 'rgba(255,140,80,.22)';
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}
const encImg = async c => {
  let b = await toBlob(c, 'image/webp', 0.92);
  if (b && b.type === 'image/webp') return [b, 'webp'];
  b = await toBlob(c, 'image/png');
  return [b, 'png'];
};
const tooBig = px => W * px > 16000 || H * px > 16000 || W * H * px * px > 2.5e8,
  toBlob = (c, t, q) => new Promise(r => c.toBlob(r, t, q));
$('#xp').onclick = async () => {
  const px = +$('#xpx').value;
  if (tooBig(px)) {
    flash('That size is too large for the browser. Lower the pixels per square or the map size.');
    return;
  }
  const c = document.createElement('canvas');
  c.width = W * px;
  c.height = H * px;
  draw(c.getContext('2d'), px, 0, 0, 0, 0, W, H, exOpts(px));
  const [b, ext] = await encImg(c);
  if (!b) {
    flash('This browser couldn’t create the image.', 6000);
    return;
  }
  give(fnameD(ext, '_' + px + 'px'), b);
};
$('#xl').onclick = async () => {
  const px = +$('#xpx').value;
  if (tooBig(px)) {
    flash('That size is too large for the browser. Lower the pixels per square or the map size.');
    return;
  }
  const G = exOpts(px),
    jobs = [
      [
        'ground',
        c =>
          draw(c, px, 0, 0, 0, 0, W, H, {
            ...G,
            on: false,
            gm: 'off',
            dif: false,
            nocs: true,
            notrees: true,
            nowx: true,
            noshadow: true
          })
      ],
      ['shadows', c => shadowLayer(c, px)],
      [
        'canopy',
        c => {
          drawProps(c, px, 0, 0, 0, 0, W, H, 'trees');
          layerGrade(c);
        }
      ],
      ['grid', c => drawGrid(c, px, 0, 0, 0, 0, W, H, G)]
    ];
  if ($('#wx').value !== 'none') jobs.push(['weather', c => drawWeather(c, px, 0, 0, 0, 0, W, H)]);
  if (G.gm !== 'off' || G.dif) jobs.push(['overlay', c => gmOverlay(c, px, 0, 0, 0, 0, W, H, G)]);
  for (const [nm, f] of jobs) {
    const c = document.createElement('canvas');
    c.width = W * px;
    c.height = H * px;
    f(c.getContext('2d'));
    if (G.gray && nm !== 'ground' && nm !== 'overlay') grayLayer(c);
    const [b, ext] = await encImg(c);
    if (!b) {
      flash('This browser couldn’t create the image.', 6000);
      return;
    }
    await give(fnameD(ext, '_' + nm), b);
  }
};
$('#xpr').onclick = async () => {
  const inch = +$('#prs').value,
    [pw, ph] = $('#ppg').value === 'a' ? [595.28, 841.89] : [612, 792],
    mar = 24,
    sq = 72 * inch,
    cols = Math.max(1, Math.floor((pw - 2 * mar) / sq)),
    rows = Math.max(1, Math.floor((ph - 2 * mar - 12) / sq)),
    pxs = Math.max(30, Math.round(110 * inch)),
    RG = reg || [0, 0, W - 1, H - 1],
    nx = Math.ceil((RG[2] - RG[0] + 1) / cols),
    ny = Math.ceil((RG[3] - RG[1] + 1) / rows),
    N = nx * ny,
    G = exOpts(pxs),
    NT = $('#xnt').checked ? notesLines(Math.floor((pw - 2 * mar) / 5.6)) : [],
    NL = Math.floor((ph - 2 * mar) / 13),
    NP = Math.ceil(NT.length / NL);
  if (N > 150) {
    flash('That would be ' + N + ' pages. Pick a larger square size or set a Region first.');
    return;
  }
  const enc = new TextEncoder(),
    parts = [],
    xr = [];
  let off = 0;
  const wr = b => {
      const u = typeof b === 'string' ? enc.encode(b) : b;
      parts.push(u);
      off += u.length;
    },
    ob = (n, t) => {
      xr[n] = off;
      wr(n + ' 0 obj\n' + t + '\nendobj\n');
    };
  wr('%PDF-1.4\n');
  ob(1, '<< /Type /Catalog /Pages 2 0 R >>');
  ob(
    2,
    '<< /Type /Pages /Count ' +
      (N + NP) +
      ' /Kids [' +
      [...Array(N)]
        .map((_, i) => 4 + 3 * i + ' 0 R')
        .concat([...Array(NP)].map((_, j) => 4 + 3 * N + 2 * j + ' 0 R'))
        .join(' ') +
      '] >>'
  );
  ob(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  for (let i = 0; i < N; i++) {
    const cx = i % nx,
      cy = (i / nx) | 0,
      a = RG[0] + cx * cols,
      b = RG[1] + cy * rows,
      x1 = Math.min(RG[2] + 1, a + cols),
      y1 = Math.min(RG[3] + 1, b + rows),
      c = document.createElement('canvas');
    c.width = (x1 - a) * pxs;
    c.height = (y1 - b) * pxs;
    draw(c.getContext('2d'), pxs, -a * pxs, -b * pxs, a, b, x1, y1, G);
    const blob = await toBlob(c, 'image/jpeg', 0.88);
    if (!blob) {
      flash('This browser can’t encode JPEG.', 6000);
      return;
    }
    const by = new Uint8Array(await blob.arrayBuffer()),
      w = (x1 - a) * sq,
      h = (y1 - b) * sq,
      txt =
        'Page ' +
        (i + 1) +
        ' of ' +
        N +
        ' - column ' +
        (cx + 1) +
        ', row ' +
        (cy + 1) +
        ' - squares ' +
        (a + 1) +
        '-' +
        x1 +
        ' x ' +
        (b + 1) +
        '-' +
        y1,
      cs =
        'q ' +
        w +
        ' 0 0 ' +
        h +
        ' ' +
        mar +
        ' ' +
        (ph - mar - h) +
        ' cm /Im Do Q BT /F1 8 Tf ' +
        mar +
        ' ' +
        (mar - 12) +
        ' Td (' +
        txt +
        ') Tj ET';
    ob(
      4 + 3 * i,
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        pw +
        ' ' +
        ph +
        '] /Resources << /XObject << /Im ' +
        (6 + 3 * i) +
        ' 0 R >> /Font << /F1 3 0 R >> >> /Contents ' +
        (5 + 3 * i) +
        ' 0 R >>'
    );
    ob(5 + 3 * i, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
    xr[6 + 3 * i] = off;
    wr(
      6 +
        3 * i +
        ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' +
        c.width +
        ' /Height ' +
        c.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
        by.length +
        ' >>\nstream\n'
    );
    wr(by);
    wr('\nendstream\nendobj\n');
    say('Rendering print page ' + (i + 1) + ' of ' + N + '…');
    await new Promise(r => setTimeout(r));
  }
  // the encounter notes follow the map pages in plain text, Helvetica 10 pt, as many pages as they need
  for (let j = 0; j < NP; j++) {
    const P = 4 + 3 * N + 2 * j,
      lh = 13,
      cs =
        'BT /F1 10 Tf ' +
        lh +
        ' TL ' +
        mar +
        ' ' +
        (ph - mar - 10) +
        ' Td ' +
        NT.slice(j * NL, (j + 1) * NL)
          .map(l => '(' + pdfTxt(l) + ') Tj T*')
          .join(' ') +
        ' ET';
    ob(
      P,
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        pw +
        ' ' +
        ph +
        '] /Resources << /Font << /F1 3 0 R >> >> /Contents ' +
        (P + 1) +
        ' 0 R >>'
    );
    ob(P + 1, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
  }
  const xo = off,
    M = 3 * N + 4 + 2 * NP;
  wr('xref\n0 ' + M + '\n0000000000 65535 f \n');
  for (let n = 1; n < M; n++) wr(String(xr[n]).padStart(10, '0') + ' 00000 n \n');
  wr('trailer\n<< /Size ' + M + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF');
  say('');
  await give(fnameD('pdf', '_print_' + inch + 'in'), new Blob(parts, {type: 'application/pdf'}));
};
const b64 = u => {
    let t = '';
    for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(t);
  },
  unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function zip(u) {
  if (!window.CompressionStream) return 'b:' + b64(u);
  try {
    return (
      'z:' +
      b64(
        new Uint8Array(
          await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
        )
      )
    );
  } catch (_) {
    return 'b:' + b64(u);
  }
}
async function unzip(t) {
  const r = unb64(t.slice(2));
  if (t[0] === 'b') return r;
  return new Uint8Array(
    await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  );
}
function thumb() {
  try {
    const w = 200,
      z = w / W,
      c = document.createElement('canvas');
    c.width = w;
    c.height = Math.max(1, Math.round(H * z));
    draw(c.getContext('2d'), z, 0, 0, 0, 0, W, H, {on: false, op: 0, col: '#000', w: 1, gm: 'off'});
    return c.toDataURL('image/webp', 0.6);
  } catch (_) {
    return '';
  }
}
// ---- Saves ----
// A saved map is a tab's map, less what is only for undo, with its name and settings: serTab makes one and tabIn reads one, for
// autosave and for files alike, so whatever undo keeps, saves keep too. The browser's database takes the grids as they are;
// where a save has to be text (a file, or autosave's fallback) packed turns each into a gzip-base64 string.
const serTab = t => {
  const o = {...t.snap, name: t.name, ui: t.ui, th: t.th, wm: t.wm};
  for (const k in HOLDS) if (HOLDS[k].undo) delete o[k];
  return o;
};
const packed = async o => {
  const n = {...o};
  for (const k of [...K, 'gm'])
    if (o[k]) n[k] = await zip(new Uint8Array(o[k].buffer, o[k].byteOffset, o[k].byteLength));
  return n;
};
// Reads a map saved by any version, back to v38, as a tab. A grid may be a string (see packed), an array, or a plain list of
// numbers, which for ground painted by hand was [value, run length, ...]. Fields and grids an old save lacks are left empty.
// Throws 'bad' if it is not a map.
async function tabIn(o) {
  if (!(o.W > 0 && o.H > 0 && o.e && o.hw && o.vw)) throw 'bad';
  const grid = async (v, like) => {
    if (typeof v !== 'string') return v;
    const u = await unzip(v);
    return new like.constructor(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength));
  };
  const m = {W: o.W, H: o.H};
  for (const k in HOLDS) if (!HOLDS[k].undo) m[k] = o[k];
  if ((await grid(o.e, S.e)).length !== o.W * o.H) throw 'bad';
  Object.assign(m, mk(o.W, o.H));
  for (const k of K) {
    if (!o[k]) continue;
    const v = await grid(o[k], m[k]);
    if (v.length !== m[k].length) throw 'bad';
    m[k].set(v);
  }
  if (o.gm) {
    const n = o.W * GMR * o.H * GMR,
      v = Array.isArray(o.gm) ? unrle(o.gm, n) : await grid(o.gm, new Uint8Array(0));
    m.gm = v.length === n ? v : null;
  }
  return {name: o.name, snap: m, ui: o.ui, th: o.th || 'meadow', wm: o.wm === undefined ? 4 : o.wm};
}
const unrle = (a, n) => {
  const u = new Uint8Array(n);
  let i = 0;
  for (let k = 0; k < a.length; k += 2) {
    u.fill(a[k], i, i + a[k + 1]);
    i += a[k + 1];
  }
  return u;
};
// The open map as the text of a file, and a file's map onto the open tab
async function dump() {
  const t = TABS[ct];
  tabSave(t);
  const head = {app: 'tactical-map-painter', v: 5, saved: new Date().toISOString(), enc: 'gzip-base64', thumb: thumb()};
  return JSON.stringify({...head, ...(await packed(serTab(t)))});
}
async function undump(t) {
  const o = JSON.parse(t);
  if (o.v > 5) throw 'newer';
  const n = await tabIn(o);
  OSEL = null;
  tabPut(n);
}
$('#sv').onclick = async () => {
  try {
    say('Preparing file…');
    await give(fnameD('json'), new Blob([await dump()], {type: 'application/json'}));
  } catch (_) {
    flash('Could not prepare the file.');
  }
};
$('#ld').onclick = () => $('#lf').click();
$('#lf').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  const txt = await f.text(),
    from = ct;
  newTab(f.name.replace(/[.]json$/i, '').replace(/_\d+x\d+$/, '') || undefined);
  try {
    await undump(txt);
    flash('Map loaded in a new tab.');
    autosave();
  } catch (err) {
    TABS.splice(ct, 1);
    ct = from;
    tabLoad(TABS[ct]);
    tabsUI();
    flash(err === 'newer' ? 'That file was made by a newer version of the painter.' : 'That file isn’t a valid map.');
  }
  e.target.value = '';
};
const IDB = {
  db: null,
  open() {
    return (
      this.db ||
      (this.db = new Promise((res, rej) => {
        const q = indexedDB.open('tmp-maps', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('kv');
        q.onsuccess = () => res(q.result);
        q.onerror = () => rej(q.error);
      }))
    );
  },
  async set(k, v) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction('kv', 'readwrite');
      t.objectStore('kv').put(v, k);
      t.oncomplete = res;
      t.onerror = t.onabort = () => rej(t.error);
    });
  },
  async get(k) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const r = d.transaction('kv').objectStore('kv').get(k);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
};
const svi = m => {
  const el = $('#svi');
  el.textContent = m === 'saving' ? 'Saving…' : m === 'err' ? 'Not saved' : 'Saved';
  el.className = 'svi ' + m;
};
let saveT = 0,
  pend = null;
// Autosave: {v, at: when, cur: the open tab, tabs}, kept in the browser's database under 'maps', or if that fails in localStorage under
// 'tmp2', a much smaller place.
let loading = true, // still bringing back the saved maps: saving now would write over them, so it waits
  late = false,
  saves = Promise.resolve(), // the saves so far, one after another
  saveN = 0;
function autosave() {
  if (loading) {
    late = true;
    return;
  }
  try {
    tabSave(TABS[ct]);
    const all = {v: 2, at: Date.now(), cur: ct, tabs: TABS.map(t => t.ser || (t.ser = serTab(t)))};
    const n = ++saveN;
    svi('saving');
    const write = async () => {
      let how = 'ok';
      try {
        await IDB.set('maps', all);
      } catch (_) {
        try {
          localStorage.setItem('tmp2', JSON.stringify({...all, tabs: await Promise.all(all.tabs.map(packed))}));
        } catch (__) {
          how = 'err';
          flash('Autosave failed. Use Save map to keep your work.');
        }
      }
      if (n === saveN) svi(how); // unless a newer one is waiting
    };
    // one at a time, in order, so that an older save never ends up over a newer one
    pend = () => {
      pend = null;
      saves = saves.then(write);
    };
    clearTimeout(saveT);
    saveT = setTimeout(() => pend && pend(), 350);
  } catch (_) {
    svi('err');
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && pend) {
    clearTimeout(saveT);
    pend();
  }
});
// On opening, bring back what autosave kept. The fallback comes first, as it is there at once; the database's follows unless it is the
// older of the two. 'tmp1' is one map in the form of a file, from versions that had no tabs.
async function autoload() {
  const get = async f => {
    try {
      const o = await f();
      return o && o.tabs && o.tabs.length ? o : null;
    } catch (_) {
      return null;
    }
  };
  const put = async o => {
    const t = (await Promise.allSettled(o.tabs.map(tabIn))).map(r => r.value); // undefined: could not be read
    if (!t.some(Boolean)) return;
    ct = t.slice(0, o.cur || 0).filter(Boolean).length;
    TABS = t.filter(Boolean);
    ct = Math.min(ct, TABS.length - 1);
    tabLoad(TABS[ct]);
    tabsUI();
    svi('ok');
  };
  const b = await get(() => JSON.parse(localStorage.getItem('tmp2')));
  try {
    if (b) await put(b);
    else if (localStorage.getItem('tmp1')) await undump(localStorage.getItem('tmp1'));
  } catch (_) {}
  const a = await get(() => IDB.get('maps'));
  if (a && !(b && b.at > (a.at || 0))) await put(a);
}
autoload()
  .catch(() => {})
  .then(() => {
    loading = false;
    if (late) autosave();
  });
// Start on Generate with Pan picked, so a first click or drag on the map changes nothing
setTheme();
setTool('pan');
say('');
tabsUI();
rzUI();
lookSync();
size();
fit();
