// ===== Scene gallery: a picture of every scene and layout, to pick from =====
// The pictures are maps made by this page's own generator, in background workers: they always show what the code makes now, no
// images are embedded and the open map is never touched. A worker runs the page's script without its last two files (this one
// and 26: tabs and saves), with stand-ins for the page's controls, all at their defaults. Pictures are kept in this browser
// (IDB 'pics') until the script changes. Where workers can't run, the gallery shows names alone.
const GPIC = {sd: 3, w: 56, h: 42, z: 4},
  GSRC = document.currentScript; // a picture: seed, squares across and down, pixels a square

// In the worker, before the map's script: what it expects of a page. ctl lists the controls (galCtl); any other element is one
// object that takes every call and gives nothing back.
function galPage(ctl) {
  const any = new Proxy(function () {}, {
      get: (t, k) =>
        k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : any,
      set: () => true,
      apply: () => any,
      construct: () => any,
      has: () => true
    }),
    EL = {},
    no = () => {};
  for (const c of ctl) {
    const o = {
      value: c.value,
      checked: c.checked,
      type: c.type,
      options: c.opts && c.opts.map(([value, textContent]) => ({value, textContent})),
      get selectedIndex() {
        return this.options ? this.options.findIndex(q => q.value === this.value) : -1;
      },
      set selectedIndex(i) {
        if (this.options && this.options[i]) this.value = this.options[i].value;
      }
    };
    EL[c.id] = new Proxy(o, {
      get: (t, k) => (k in t ? t[k] : any),
      set: (t, k, v) => {
        t[k] = v;
        return true;
      }
    });
  }
  Object.assign(self, {
    window: self,
    GALC: {ctl, EL},
    innerWidth: 1200,
    innerHeight: 800,
    requestAnimationFrame: () => 1,
    ResizeObserver: class {
      observe() {}
    },
    matchMedia: () => ({matches: false}),
    document: {
      querySelector: s => (/^#[\w-]+$/.test(s) && EL[s.slice(1)]) || any,
      querySelectorAll: () => [],
      createElement: t => (t === 'canvas' ? new OffscreenCanvas(1, 1) : any),
      addEventListener: no,
      documentElement: any,
      body: any
    },
    autosave: no,
    flash: no,
    tabsUI: no,
    pvEnd: no,
    pvRun: f => f(),
    uiGet: () => ({}),
    uiSet: no
  });
}
// In the worker, after it: makes one picture for every message {k, l, sd, w, h, z}. Everything starts afresh each time, so a
// picture doesn't depend on the ones before it.
function galWork({ctl, EL}) {
  onmessage = async e => {
    const {k, l, sd, w, h, z} = e.data;
    try {
      W = w;
      H = h;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = rmask = ONMAP = null;
      und = [];
      red = [];
      lookSsn = lookWx = lookChs = false;
      chsPrev = '0';
      for (const c of ctl) {
        EL[c.id].value = c.value;
        EL[c.id].checked = c.checked;
      }
      EL.gsd.value = String(sd);
      EL.gpu.checked = false;
      setTheme();
      runScene(k, {lay: {[k]: l}});
      const c = new OffscreenCanvas(W * z, H * z);
      inval = 2;
      draw(c.getContext('2d'), z, 0, 0, 0, 0, W, H, {on: false, op: 0, col: '#000', w: 1, gm: 'off', gp: z + 1});
      postMessage({k, l, b: await c.convertToBlob({type: 'image/webp', quality: 0.8})});
    } catch (err) {
      postMessage({k, l, err: String((err && err.stack) || err)});
    }
  };
}

const galCtl = () =>
  [...document.querySelectorAll('input[id],select[id]')].map(e => ({
    id: e.id,
    type: e.type,
    checked: !!e.defaultChecked,
    value:
      e.type === 'checkbox'
        ? 'on'
        : e.options
          ? ([...e.options].find(o => o.defaultSelected) || e.options[0] || {value: ''}).value
          : e.defaultValue,
    opts: e.options ? [...e.options].map(o => [o.value, o.textContent]) : null
  }));
// PIC: v names the script the pictures come from, u is an address for each one ('scene:layout'), b the images to keep; q what is
// still wanted, W the workers {w, busy}. ok false: no pictures here.
const PIC = {
  v: 0,
  u: {},
  b: {},
  q: [],
  W: [],
  ok: typeof Worker === 'function' && typeof OffscreenCanvas === 'function',
  got: null,
  dirty: false
};
function picLoad() {
  return (
    PIC.got ||
    (PIC.got = (async () => {
      const t = GSRC ? GSRC.textContent : '';
      let v = 0;
      for (let i = 0; i < t.length; i++) v = (v * 31 + t.charCodeAt(i)) | 0;
      PIC.v = v;
      try {
        const o = await IDB.get('pics');
        if (o && o.v === v) for (const n in o.p) picAdd(n, o.p[n]);
      } catch (_) {}
    })())
  );
}
function picAdd(n, b) {
  PIC.b[n] = b;
  PIC.u[n] = URL.createObjectURL(b);
  for (const i of document.querySelectorAll('#galg img')) if (i.dataset.n === n) i.src = PIC.u[n];
}
function picSave() {
  if (!PIC.dirty) return;
  PIC.dirty = false;
  try {
    IDB.set('pics', {v: PIC.v, p: {...PIC.b}}).catch(() => {});
  } catch (_) {}
}
function picStop() {
  for (const o of PIC.W) o.w.terminate();
  PIC.W = [];
  PIC.q = [];
  picSave();
}
function picNone() {
  PIC.ok = false;
  picStop();
  $('#gal').classList.add('nopic');
}
function picStart() {
  const P = GSRC ? GSRC.textContent.split(/^\/\/ @file js\/(.+)$/m) : [],
    F = [];
  for (let i = 1; i < P.length; i += 2) if (!/^2(5d|6)-/.test(P[i])) F.push(P[i + 1]);
  if (!F.length) {
    picNone();
    return;
  }
  const u = URL.createObjectURL(
    new Blob(
      [
        '(',
        galPage.toString(),
        ')(',
        JSON.stringify(galCtl()),
        ');\n',
        F.join('\n'),
        '\n(',
        galWork.toString(),
        ')(self.GALC);'
      ],
      {type: 'text/javascript'}
    )
  );
  try {
    for (let n = (navigator.hardwareConcurrency || 2) > 3 ? 2 : 1; n > 0; n--) {
      const o = {w: new Worker(u), busy: false};
      o.w.onerror = picNone;
      o.w.onmessage = ({data: d}) => {
        o.busy = false;
        if (d.b) {
          picAdd(d.k + ':' + d.l, d.b);
          PIC.dirty = true;
        } else console.warn('No picture of ' + d.k + ':' + d.l, d.err);
        picNext();
        if (!PIC.q.length) picSave();
      };
      PIC.W.push(o);
    }
  } catch (_) {
    picNone();
  }
}
function picNext() {
  if (PIC.q.length && !PIC.W.length && PIC.ok) picStart();
  for (const o of PIC.W)
    if (!o.busy && PIC.q.length) {
      const n = PIC.q.shift(),
        [k, l] = n.split(':');
      o.busy = true;
      o.w.postMessage({k, l, ...GPIC});
    }
}
// Pictures are made as their cards come into view, and no longer wanted when they leave it
const picSeen =
  typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(
        L => {
          for (const e of L) {
            const n = e.target.dataset.n,
              i = PIC.q.indexOf(n);
            if (e.isIntersecting && i < 0 && !PIC.u[n]) PIC.q.push(n);
            else if (!e.isIntersecting && i >= 0) PIC.q.splice(i, 1);
          }
          picNext();
        },
        {root: $('#galg'), rootMargin: '120px'}
      )
    : null;

// A card: its picture, its name and a line about it. The picture of a scene is its first layout.
function galCard(n, name, text, cur, f) {
  const b = document.createElement('button'),
    i = document.createElement('img'),
    t = document.createElement('b');
  b.className = 'gcard';
  i.alt = '';
  i.dataset.n = n;
  i.width = GPIC.w * GPIC.z;
  i.height = GPIC.h * GPIC.z;
  if (PIC.u[n]) i.src = PIC.u[n];
  else if (picSeen) picSeen.observe(i);
  t.textContent = name;
  b.append(i, t);
  if (text) {
    const s = document.createElement('span');
    s.textContent = text;
    b.append(s);
  }
  if (cur) {
    b.classList.add('cur');
    b.setAttribute('aria-current', 'true');
  }
  b.onclick = f;
  return b;
}
const galLine = (k, l) =>
  noteOf({s: [k], l: [l]}, 0)
    .t.replace(C_FOOT, '')
    .trim()
    .split(/(?<=[.!?]) /)[0];
// Every scene in its group (k null), or the layouts of scene k
function galShow(k, from) {
  const G = $('#galg'),
    now = $('#gsn').value,
    grid = () => {
      const d = document.createElement('div');
      d.className = 'ggrid';
      G.append(d);
      return d;
    };
  if (picSeen) picSeen.disconnect();
  PIC.q = [];
  G.textContent = '';
  G.scrollTop = 0;
  $('#galb').hidden = !k;
  $('#galh').textContent = k ? sname(k) : 'Scenes';
  const more = gRows ? ' It becomes the first of the scenes you are combining.' : '';
  $('#galn').textContent = k
    ? 'Pick a layout to make a map with it. The seed decides everything else.' + more
    : 'Pick a scene to make a map of it. The pictures are examples: every seed gives a different map.' + more;
  if (k) {
    const any = document.createElement('button');
    any.className = 'gany';
    any.textContent = 'Any layout (the seed picks)';
    any.onclick = () => galPick(k, '');
    G.append(any);
    const D = grid();
    for (const l of LAYOUTS[k])
      D.append(
        galCard(k + ':' + l, layName(k, l), galLine(k, l), k === now && l === $('#glo').value, () => galPick(k, l))
      );
    $('#galb').focus();
    $('#galb').onclick = () => galShow(null, k);
    return;
  }
  let f = null;
  for (const g of $('#gsn').querySelectorAll('optgroup')) {
    const h = document.createElement('h3');
    h.textContent = g.label;
    G.append(h);
    const D = grid();
    for (const o of g.children) {
      const c = document.createElement('div'),
        L = LAYOUTS[o.value],
        m = document.createElement('button');
      c.className = 'gcell';
      m.className = 'glay';
      m.textContent = L.length + ' layouts';
      m.setAttribute('aria-label', o.textContent + ': ' + L.length + ' layouts');
      m.onclick = () => galShow(o.value);
      c.append(
        galCard(o.value + ':' + L[0], o.textContent, '', o.value === now, () => galPick(o.value, '')),
        m
      );
      D.append(c);
      if (o.value === from) f = m;
    }
  }
  if (f) f.focus();
}
function galPick(k, l) {
  const s = $('#gsn');
  s.value = k;
  s.dispatchEvent(new Event('change', {bubbles: true}));
  $('#glo').value = l;
  dlgClose();
  $('#gs').click();
}
$('#gbr').onclick = async () => {
  $('#gal').classList.toggle('nopic', !PIC.ok);
  if (PIC.ok) await Promise.race([picLoad(), new Promise(r => setTimeout(r, 500))]);
  dlgOpen('gal', '#galx', picStop);
  galShow(null);
  const c = $('#galg .cur');
  if (c) {
    c.scrollIntoView({block: 'center'});
    c.focus({preventScroll: true});
  }
};
$('#galx').onclick = dlgClose;
