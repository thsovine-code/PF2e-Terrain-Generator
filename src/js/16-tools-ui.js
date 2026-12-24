// Tools: nine groups on the left. Groups with several modes show mode buttons at the top of the Tool panel.
const TG = [
  [
    'height',
    'Height',
    'H',
    [
      ['elev', 'Set'],
      ['raise', 'Raise'],
      ['lower', 'Lower'],
      ['smooth', 'Smooth'],
      ['ramp', 'Ramp'],
      ['retain', 'Walls'],
      ['terrace', 'Terrace']
    ]
  ],
  [
    'paint',
    'Paint',
    'T',
    [
      ['terr', 'Terrain'],
      ['biome', 'Biome'],
      ['tshape', 'Shape']
    ]
  ],
  [
    'path',
    'Water & paths',
    'X',
    [
      ['path', 'Paint'],
      ['road', 'Road']
    ]
  ],
  ['cover', 'Ground cover', 'G', [['rough', '']]],
  [
    'bldg',
    'Buildings',
    '1',
    [
      ['bdraw', 'Draw'],
      ['bedit', 'Edit'],
      ['bstreet', 'Street']
    ]
  ],
  [
    'props',
    'Props',
    'P',
    [
      ['prop', 'Place'],
      ['scatter', 'Scatter'],
      ['pedit', 'Edit']
    ]
  ],
  [
    'walls',
    'Walls & doors',
    'B',
    [
      ['wall', 'Wall'],
      ['door', 'Door']
    ]
  ],
  [
    'stairs',
    'Stairs',
    'C',
    [
      ['stairs', 'Steps'],
      ['flight', 'Flight']
    ]
  ],
  ['shapes', 'Shapes', '2', [['oedit', '']]],
  ['sel', 'Region', 'Q', [['sel', '']]],
  ['erase', 'Erase', 'E', [['erase', '']]]
];
const grpOf = k => {
    const g = TG.find(q => q[3].some(m => m[0] === k));
    return g ? g[0] : null;
  },
  lastMode = {};
const CT = {
  elev: ['elv', 'hst', 'bsz', 'shp'],
  raise: ['est', 'bsz', 'shp'],
  lower: ['est', 'bsz', 'shp'],
  smooth: ['bsz', 'shp'],
  retain: ['bsz', 'shp', 'rem'],
  ramp: ['elv', 'hst', 'bsz'],
  terr: ['trr', 'wmx', 'bsz', 'shp'],
  biome: ['bsel', 'bsz', 'shp', 'rem'],
  tshape: ['trr', 'bsz', 'rem'],
  road: ['rds', 'bsz'],
  terrace: ['elv', 'hst', 'twl'],
  oedit: [],
  path: ['pth', 'wmx', 'bsz', 'rem'],
  rough: ['rty', 'bsz', 'shp', 'rem'],
  prop: ['pty', 'psz', 'rem'],
  pedit: ['psnap'],
  scatter: ['sct', 'sdn', 'bsz', 'rem'],
  wall: ['wmt', 'wkd', 'shp', 'rem'],
  door: ['wmt', 'rem'],
  stairs: ['sdr', 'bsz', 'rem'],
  flight: ['bsz', 'strn', 'slnd', 'stop', 'elv', 'hst', 'rem'],
  erase: ['bsz', 'shp'],
  sel: ['bsz', 'shp', 'rem'],
  pan: [],
  pick: [],
  paste: [],
  bdraw: ['bkind', 'bfur'],
  bedit: [],
  bstreet: ['bkind', 'bfur', 'swd', 'srd', 'slot']
};
const ALLC = [
  'elv',
  'hst',
  'est',
  'trr',
  'bsz',
  'shp',
  'wmx',
  'pty',
  'psz',
  'sdr',
  'strn',
  'slnd',
  'stop',
  'rds',
  'twl',
  'rem',
  'bsel',
  'sct',
  'sdn',
  'pth',
  'rty',
  'wmt',
  'wkd',
  'psnap',
  'bkind',
  'bfur',
  'swd',
  'srd',
  'slot'
];
const FILLT = ['elev', 'terr', 'retain'];
function ctx() {
  const on = CT[tool] || [],
    g = TG.find(q => q[0] === grpOf(tool)),
    md = $('#modes');
  md.textContent = '';
  if (g && g[3].length > 1)
    g[3].forEach(([id, nm]) => {
      const b = document.createElement('button');
      b.textContent = nm;
      b.className = id === tool ? 'on' : '';
      b.setAttribute('aria-pressed', id === tool);
      b.onclick = () => setTool(id);
      md.append(b);
    });
  md.hidden = !(g && g[3].length > 1);
  const fo = $('#shp').querySelector('[value=f]'),
    af = FILLT.includes(tool);
  fo.hidden = fo.disabled = !af;
  if (!af && $('#shp').value === 'f') $('#shp').value = 'b';
  const nt =
    {
      pan: 'Drag to move the map. Scroll or pinch to zoom.',
      road: 'Drag along where the road should run. It follows a smooth line through your drag (brush size is its width), evens out the ground under it, and stays editable: pick it with the Shapes tool (2) to move its handles or change it.',
      terrace:
        'Drag round the area to raise or lower; release to close it. Everything inside is set to the Elevation setting, with a smooth edge you can reshape later with the Shapes tool (2). Tick Stone edge for a built retaining wall round it.',
      oedit: '',
      tshape:
        'Paint grass, dirt or stone freehand with a round brush that ignores the squares; brush size is its diameter. Each square takes the ground that covers most of it. Remove clears the painting from the squares the brush touches (they keep their ground, with automatic borders again). Painting a square with the Terrain brush, or generating a scene there, hands it back to the automatic borders.',
      ramp: 'Drag from the low end to the high end. Heights blend from the first square to the Elevation setting; brush size sets the width.',
      pick: 'Click a square to copy its height, terrain and biome into your brush settings.',
      paste: CLIP
        ? 'Click to paste at the cursor. Rotate or flip it first with the buttons. Esc or Done when finished.'
        : 'Nothing copied yet. Use the Region tool, then Copy region (Ctrl+C).',
      rough: 'Difficult-terrain cover is hatched in the GM overlay when "Mark difficult terrain" is on (Look tab).',
      scatter: 'Drag to scatter props at the chosen density.',
      door: 'Click a square edge to add a door; click it again to change which way it swings.',
      pedit:
        'Click a prop to select it; Shift+click adds or removes one, or drag a box round several. Drag to move. Drag the round handle to turn and the square one to resize (Shift snaps). Del deletes; [ ] resize, Shift+[ ] turn.',
      retain:
        'Brush along a cliff to face it with a built stone retaining wall; either side of the edge works. Tick Remove (or hold Alt) to turn it back into natural rock. Fill marks every edge of the terrace you click. Walls show only where the drop is 7.5 ft or more, so you can paint them first and shape the height after.',
      bdraw:
        'Drag a rectangle (at least 4×4) to raise a building. It gets rooms, doors, windows and furniture to suit its type, then opens in Edit so you can re-roll it.',
      bedit:
        'Click a building to select it. Drag it to move it, or drag a corner to resize it; it is rebuilt to fit. Del removes it and puts back what was there.',
      flight:
        'Drag from the foot of the stairs to the top (or the other way). Every square you cross becomes stairs, and the flight turns where you turn. Heights climb evenly from the first square to the ground just past the last, or to the Elevation setting, which adds a landing at that height. Width sets how wide it is; Remove clears stairs along the drag.',
      bstreet:
        'Drag along where the street should run. It is paved and, if ticked, lined with buildings facing it. Each building can then be edited on its own.'
    }[tool] || (SHP() === 'f' ? 'Click to fill the connected area that matches the square you click.' : '');
  $('#nopt').textContent = nt;
  $('#nopt').hidden = !nt;
  $('#rgb').hidden = tool !== 'sel';
  $('#psb').hidden = tool !== 'paste';
  $('#peb').hidden = tool !== 'pedit';
  if (tool === 'pedit') selUI();
  $('#beb').hidden = tool !== 'bedit';
  bUI();
  $('#obb').hidden = tool !== 'oedit';
  oeUI();
  $('#bszl').textContent = ['stairs', 'flight', 'road'].includes(tool) ? 'Width' : 'Brush size';
  remUI();
  ALLC.forEach(id => {
    $('#' + id).closest('label').style.display =
      on.includes(id) &&
      !(id === 'bsz' && SHP() === 'f') &&
      !(tool === 'flight' && (id === 'elv' || id === 'hst') && $('#stop').value !== 's')
        ? ''
        : 'none';
  });
}
$('#stop').addEventListener('change', () => {
  ctx();
  renderOv();
});
$('#shp').addEventListener('change', () => {
  ctx();
  renderOv();
});
const remUI = () => {
  const on = (CT[tool] || []).includes('rem');
  $('#remb').hidden = !on;
  $('#remb').classList.toggle('on', $('#rem').checked);
};
$('#remb').onclick = () => {
  $('#rem').checked = !$('#rem').checked;
  remUI();
  render();
};
$('#rem').addEventListener('change', () => {
  remUI();
  render();
});
let prevTool = 'elev';
function setTool(k) {
  if (['pan', 'pick', 'paste'].includes(k) && tool !== k && !['pan', 'pick', 'paste'].includes(tool)) prevTool = tool;
  if (k !== 'pedit') {
    SEL = [];
    EDR = null;
    cv.style.cursor = k === 'pan' ? 'grab' : '';
  }
  if (!BT.has(k)) BDR = null;
  tool = k;
  const g = grpOf(k);
  if (g) lastMode[g] = k;
  for (const [q, v] of [
    ['g', g],
    ['t', k]
  ])
    document.querySelectorAll('[data-' + q + ']').forEach(x => {
      x.classList.toggle('on', x.dataset[q] === v);
      x.setAttribute('aria-pressed', x.dataset[q] === v);
    });
  const G = TG.find(q => q[0] === g);
  $('#tname').textContent = G ? G[1] : {pan: 'Pan', pick: 'Pick', paste: 'Paste'}[k] || '';
  if ($('#p-tool').hidden && k !== 'pan') showPane('tool');
  ctx();
  render();
}
[
  ['Terrain', 'height paint path cover'],
  ['Build', 'bldg props walls stairs'],
  ['Edit', 'shapes sel erase']
].forEach(([gn, ks]) => {
  const d = document.createElement('div');
  d.className = 'grp';
  d.innerHTML = '<div class="gt">' + gn + '</div>';
  ks.split(' ').forEach(k => {
    const [id, nm, h, modes] = TG.find(t => t[0] === k),
      b = document.createElement('button');
    b.className = 'tl' + (k === grpOf(tool) ? ' on' : '');
    b.dataset.g = id;
    b.title = nm + ' (' + h + ')';
    b.innerHTML = '<span>' + nm + '</span><kbd>' + h + '</kbd>';
    b.onclick = () => setTool(lastMode[id] || modes[0][0]);
    d.append(b);
  });
  $('#tools').append(d);
});
// Heights are shown in feet. Without half steps the slider moves in 5 ft steps.
const eStep = () => ($('#hst').checked ? 1 : 2);
function hstApply() {
  const v = $('#elv'),
    s = eStep();
  v.step = s;
  if (s === 2) v.value = Math.round(+v.value / 2) * 2;
  v.oninput();
}
$('#elv').oninput = () => {
  const f = elv() * 2.5;
  $('#elo').textContent = (f > 0 ? '+' : '') + f + ' ft';
};
$('#elv').oninput();
$('#hst').addEventListener('change', () => {
  hstApply();
  autosave();
});
const wmu = () => ($('#wmo').textContent = $('#wmx').value * 2.5 + ' ft');
$('#wmx').oninput = wmu;
wmu();
// Undo and redo: take a step off one list, put what it changes as it is now on the other, and go back to it
function stepBack(from, to) {
  pvEnd(true);
  const s = from.pop();
  if (!s) return;
  const now = s.W ? snap() : {};
  if (s.look) {
    now.look = {};
    const l = lookGet();
    for (const k in s.look) now.look[k] = l[k];
  }
  to.push(now);
  if (s.W) loadSnap(s);
  if (s.look) lookSet(s.look);
  render();
  autosave();
}
$('#un').onclick = () => stepBack(und, red);
$('#re').onclick = () => stepBack(red, und);
const KT = {
    h: 'elev',
    r: 'raise',
    l: 'lower',
    m: 'smooth',
    t: 'terr',
    g: 'rough',
    b: 'wall',
    p: 'prop',
    c: 'stairs',
    e: 'erase',
    q: 'sel',
    v: 'pan',
    n: 'biome',
    i: 'pick',
    u: 'paste',
    o: 'door',
    j: 'ramp',
    y: 'scatter',
    x: 'path',
    z: 'rough',
    k: 'pedit',
    1: 'bdraw',
    2: 'oedit'
  },
  MV = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
let held = new Set(),
  kraf = 0,
  klast = 0,
  fast = false;
function kloop(t) {
  const dt = Math.min(0.05, (t - klast) / 1000);
  klast = t;
  let dx = 0,
    dy = 0;
  for (const k of held) {
    if (k === 'w' || k === 'arrowup') dy++;
    if (k === 's' || k === 'arrowdown') dy--;
    if (k === 'a' || k === 'arrowleft') dx++;
    if (k === 'd' || k === 'arrowright') dx--;
  }
  const sp = (fast ? 1200 : 600) * dt;
  view.x += dx * sp;
  view.y += dy * sp;
  renderView();
  kraf = held.size ? requestAnimationFrame(kloop) : 0;
}
const typing = e => {
  const g = e.target;
  return (
    g.tagName === 'TEXTAREA' || g.tagName === 'SELECT' || (g.tagName === 'INPUT' && ['text', 'number'].includes(g.type))
  );
};
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    (e.shiftKey ? $('#re') : $('#un')).click();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !typing(e)) {
    const kk = e.key.toLowerCase();
    if (kk === 'c' && reg) {
      e.preventDefault();
      copyReg(false);
      return;
    }
    if (kk === 'x' && reg) {
      e.preventDefault();
      copyReg(true);
      return;
    }
    if (kk === 'v' && CLIP) {
      e.preventDefault();
      setTool('paste');
      return;
    }
    if (kk === 'd' && tool === 'pedit') {
      e.preventDefault();
      if (SEL.length) peDup();
      return;
    }
  }
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
  const k = e.key.toLowerCase();
  fast = e.shiftKey;
  if (tool === 'oedit' && OSEL && (k === 'delete' || k === 'backspace')) {
    e.preventDefault();
    oeDelSel();
    return;
  }
  if (tool === 'bedit' && BSEL) {
    if (k === 'delete' || k === 'backspace') {
      e.preventDefault();
      bDel();
      return;
    }
    if (k === 'escape') {
      BSEL = null;
      bUI();
      renderOv();
      return;
    }
  }
  if (tool === 'pedit') {
    if ((k === 'delete' || k === 'backspace') && SEL.length) {
      e.preventDefault();
      peDel();
      return;
    }
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
      const up = e.code === 'BracketRight';
      if (SEL.length) peStep(e.shiftKey ? {a: (up ? 1 : -1) * AQ} : {f: up ? 1.1 : 1 / 1.1});
      return;
    }
    if (k === 'escape' && SEL.length) {
      SEL = [];
      selUI();
      renderOv();
      return;
    }
  }
  if (k === 'escape') {
    if (tool === 'paste' || tool === 'pick') setTool(tool === 'paste' ? 'sel' : prevTool);
    return;
  }
  if (e.key === '?') {
    helpOpen();
    return;
  }
  if (MV.includes(k)) {
    if (k.length > 1 && ['range', 'radio'].includes(e.target.type)) return;
    e.preventDefault();
    held.add(k);
    if (!kraf) {
      klast = performance.now();
      kraf = requestAnimationFrame(kloop);
    }
    return;
  }
  if (k === 'f') {
    if (!FILLT.includes(tool)) setTool(lastMode.height === 'elev' ? 'elev' : 'terr');
    $('#shp').value = 'f';
    ctx();
    renderOv();
    return;
  }
  if (KT[k]) {
    if (KT[k] === 'paste' && !CLIP) {
      flash('Copy a region first (Region tool, then Copy region).');
      return;
    }
    setTool(KT[k] === 'pan' && tool === 'pan' ? prevTool : KT[k]);
    return;
  }
  if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
    const up = e.code === 'BracketRight';
    if ((tool === 'elev' || tool === 'ramp') && !e.shiftKey) {
      const v = $('#elv');
      v.value = cl(+v.value + (up ? 1 : -1) * eStep(), +v.min, +v.max);
      v.oninput();
    } else {
      const s = $('#bsz');
      s.selectedIndex = cl(s.selectedIndex + (up ? 1 : -1), 0, s.options.length - 1);
    }
    render();
    return;
  }
  if (k === '=' || k === '+' || k === '-') nudge(k === '-' ? -1 : 1);
});
addEventListener('keyup', e => {
  held.delete(e.key.toLowerCase());
  fast = e.shiftKey;
});
addEventListener('blur', () => held.clear());
$('#zi').onclick = () => zoom(1.25);
$('#zo').onclick = () => zoom(0.8);
$('#fit').onclick = fit;
[
  'tod',
  'csh',
  'csl',
  'aos',
  'ink',
  'pol',
  'pnt',
  'ptx',
  'gry',
  'gon',
  'gop',
  'gcol',
  'gth',
  'gst',
  'gly',
  'la',
  'lk',
  'cti',
  'dif',
  'ssk',
  'ncn',
  'vig',
  'wxa'
].forEach(i => ($('#' + i).oninput = render));
['chs', 'cwl', 'pal'].forEach(
  i =>
    ($('#' + i).onchange = () => {
      inval = 2;
      render();
      autosave();
    })
);
const wxUI = () => {
  $('#wxaL').style.display = $('#wx').value === 'none' ? 'none' : '';
};
$('#wx').oninput = () => {
  wxUI();
  render();
};
wxUI();
const gmUI = () => {
  $('#ctiL').style.display = $('#gmo').value === 'c' ? '' : 'none';
};
$('#gmo').oninput = () => {
  gmUI();
  render();
};
gmUI();
document
  .querySelectorAll('#p-look input,#p-look select,#p-map select,#p-map input[type=checkbox],#scl')
  .forEach(el => el.addEventListener('change', () => autosave()));
$('#gpu').onchange = () => {
  if (groundImg.m) groundImg.m.clear();
  if ($('#gpu').checked && GLG.ok === false && GLG.err !== 'context lost') {
    GLG.ok = null;
  }
  render();
  setTimeout(gpuNote, 50);
};
const gpuNote = () => {
  $('#gpun').textContent = !$('#gpu').checked
    ? 'Using the CPU.'
    : GLG.ok
      ? 'Using the GPU.'
      : GLG.ok === false
        ? 'GPU not available here (' + GLG.err + '); using the CPU.'
        : '';
};
$('#thm').onchange = $('#ssn').onchange = () => {
  setTheme();
  render();
  autosave();
};
