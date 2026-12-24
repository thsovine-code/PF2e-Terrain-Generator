#!/usr/bin/env node
// Saves: whatever a map holds must come through every way it is kept, and maps saved by old versions must still open.
//  every field   a map with something in every field of HOLDS (01-core) goes through undo and redo, another tab and back, a file,
//                and a reload with autosave in the browser's database and in its fallback. A field added to HOLDS that this map
//                leaves empty fails the test, so give it something in FILL below.
//  old saves     tests/saves holds files and autosaves made by the versions they are named after (v38, the first in this repo;
//                v54; v56). Each is opened and compared with what is in it, as read here. v54's autosave had no shapes and no
//                painted ground, a bug since fixed.
//  add-ons       squares a scene wants kept clear stay clear of Trees & boulders afterwards too
//  order         a slow save never ends up over a newer one, and nothing is saved before the saved maps are loaded
//  which one     when both the database and the fallback hold maps, the newer is opened; one that can't be read is left out.
// Usage: node tests/saves.mjs (build first). Chromium: Playwright's own, or CHROME_PATH.
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  url = pathToFileURL(join(root, 'dist/index.html')).href;
const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {});
const old = f => readFileSync(join(root, 'tests/saves', f), 'utf8');

// ---- comparing maps ----
const KS = ['e', 't', 'r', 'l', 'hw', 'vw', 'g', 'k', 'b', 'f', 'c'];
// The open map, or every tab's, as plain data
const now = p =>
  p.evaluate(() => {
    tabSave(TABS[ct]);
    return TABS.map(t => {
      const o = {name: t.name, th: t.th, wm: t.wm, ...t.snap};
      for (const k in o) if (ArrayBuffer.isView(o[k])) o[k] = [...o[k]];
      return JSON.parse(JSON.stringify(o));
    });
  });
const same = (a, b, but = []) => {
  const bad = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const [x, y] = [a, b].map(o => JSON.stringify(o[k] ?? null).replace(/^\[\]$/, 'null')); // an empty list is as good as none
    if (x !== y && !but.includes(k)) bad.push(`${k} was ${x.slice(0, 60)}, is ${y.slice(0, 60)}`);
  }
  if (bad.length) throw new Error(bad.join('\n       '));
};
// A map out of an old save, read here without the page's help
const read = o => {
  const list = (v, two) => {
    if (typeof v !== 'string' && !v.$) return v;
    let u = v.$ ? Buffer.from(v.d, 'base64') : Buffer.from(v.slice(2), 'base64');
    if (!v.$ && v[0] === 'z') u = gunzipSync(u);
    if (!two) return [...(v.$ === 'Int8Array' || two === null ? new Int8Array(u) : u)];
    return Array.from({length: u.length / 2}, (_, i) => u.readUInt16LE(i * 2));
  };
  const m = {name: o.name, th: o.th, wm: +o.wm, W: o.W, H: o.H};
  for (const k of KS) m[k] = list(o[k], k === 'g' ? true : k === 'e' ? null : false);
  if (o.gm && Array.isArray(o.gm)) {
    m.gm = [];
    for (let i = 0; i < o.gm.length; i += 2) for (let n = o.gm[i + 1]; n > 0; n--) m.gm.push(o.gm[i]);
  } else m.gm = o.gm ? list(o.gm) : null;
  for (const k of ['pr', 'st', 'bl', 'ob']) m[k] = o[k] || [];
  return {...m, gen: o.gen, sc: o.sc || null, rg: null, rm: null};
};

// ---- a page with something already saved in it ----
const context = async noDb => {
  const c = await browser.newContext({viewport: {width: 1200, height: 800}});
  if (noDb)
    await c.addInitScript(() =>
      Object.defineProperty(window, 'indexedDB', {
        value: {
          open() {
            throw new Error('blocked');
          }
        }
      })
    );
  const p = await c.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await ready(p);
  return {c, p, errs};
};
const ready = async p => {
  await p.waitForFunction(() => !loading);
};
const saved = async p => {
  await p.waitForTimeout(450);
  await p.waitForFunction(() => $('#svi').className === 'svi ok', null, {timeout: 5000});
};
const reload = async p => {
  await p.reload();
  await ready(p);
};
// puts what autosave would have left there, then opens the page afresh
const withStore = async (p, {db, fallback, one}) => {
  await p.evaluate(
    async ({db, fallback, one}) => {
      const types = {Int8Array, Uint8Array, Uint16Array};
      const back = (k, v) => (v && v.$ ? new types[v.$](unb64(v.d).buffer) : v);
      pend = null;
      clearTimeout(saveT);
      localStorage.clear();
      if (fallback) localStorage.setItem('tmp2', fallback);
      if (one) localStorage.setItem('tmp1', one);
      await IDB.set('maps', db ? JSON.parse(db, back) : null);
    },
    {db, fallback, one}
  );
  await reload(p);
};

// Something in every field: a castle town's shapes, walls, stairs, buildings and props, and by hand what no scene makes
const FILL = () => {
  $('#gsd').value = 3;
  runScene('castle');
  pvEnd(true);
  S.gm = new Uint8Array(W * GMR * H * GMR);
  for (let i = 5000; i < 9000; i++) S.gm[i] = 1 + (i % 3);
  GMV++;
  for (let i = 40; i < 60; i++) {
    S.l[i] = S.k[i] = S.b[i] = 1;
    S.hw[i] = 1;
    S.vw[i] = 2;
  }
  reg = [2, 3, 20, 18];
  rmask = new Uint8Array(W * H).fill(1);
  TABS[ct].name = 'Every field';
  applyThemeName('desert');
  $('#wmx').value = 7;
  wmu();
};
const UNDO = ['rg', 'rm'];

const tests = {
  'every field': async () => {
    const {c, p, errs} = await context();
    await p.evaluate(FILL);
    const [a] = await now(p),
      empty = await p.evaluate(
        a => [...K, ...Object.keys(HOLDS)].filter(k => !a[k] || !(Array.isArray(a[k]) ? a[k].some(Boolean) : true)),
        a
      );
    if (empty.length) throw new Error(`nothing in ${empty} to check; add something to FILL`);
    if (!a.gen.wo || !a.gen.st.length || !a.gen.keep)
      throw new Error('no castle walls, stairs or keep-clear squares to check');
    // undo and redo
    await p.evaluate(() => {
      push();
      loadSnap(blank(30, 20));
      $('#un').click();
    });
    same(a, (await now(p))[0]);
    await p.evaluate(() => $('#re').click());
    if ((await now(p))[0].W !== 30) throw new Error('redo did not bring the empty map back');
    await p.evaluate(() => $('#un').click());
    // another tab and back
    await p.evaluate(() => {
      newTab('Other');
      switchTab(0);
    });
    same(a, (await now(p))[0]);
    // a copy in a new tab has all but the selected area
    await p.evaluate(() => newTab('Copy', true));
    same(a, (await now(p))[2], ['name', ...UNDO]);
    // a file, opened on an empty tab
    await p.evaluate(async () => {
      switchTab(0);
      const txt = await dump();
      newTab('Every field');
      await undump(txt);
      render();
    });
    same(a, (await now(p))[3], UNDO);
    // autosave
    await p.evaluate(() => autosave());
    await saved(p);
    await reload(p);
    const t = await now(p);
    if (t.length !== 4) throw new Error(`${t.length} tabs after a reload, not 4`);
    same(a, t[0], UNDO);
    same(a, t[3], UNDO);
    if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
    await c.close();
  },
  'every field, fallback': async () => {
    const {c, p, errs} = await context(true);
    await p.evaluate(FILL);
    const [a] = await now(p);
    await p.evaluate(() => autosave());
    await saved(p);
    if (!(await p.evaluate(() => localStorage.getItem('tmp2')))) throw new Error('nothing in the fallback');
    await reload(p);
    same(a, (await now(p))[0], UNDO);
    if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
    await c.close();
  },
  ...Object.fromEntries(
    ['v38', 'v54', 'v56'].map(v => [
      `old saves, ${v}`,
      async () => {
        const {c, p, errs} = await context(),
          check = async (what, tabs) => {
            const t = await now(p);
            if (t.length !== tabs.length) throw new Error(`${what}: ${t.length} maps opened, not ${tabs.length}`);
            for (let i = 0; i < t.length; i++)
              try {
                same(read(tabs[i]), t[i]);
              } catch (e) {
                throw new Error(`${what}, map ${i + 1}: ${e.message}`);
              }
          };
        const file = old(`${v}-file.json`),
          f = JSON.parse(file);
        await p.evaluate(t => undump(t), file);
        await check('file', [{...f, name: 'Map 1'}]);
        const auto = old(`${v}-autosave.json`),
          fall = old(`${v}-fallback.json`);
        await withStore(p, {db: auto});
        await check('autosave', JSON.parse(auto).tabs);
        await withStore(p, {fallback: fall});
        await check('fallback', JSON.parse(fall).tabs);
        // the single map kept before there were tabs: a file whose grids were plain lists
        const list = {...f};
        for (const k of [...KS, 'gm']) if (f[k]) list[k] = read(f)[k];
        delete list.gm;
        await withStore(p, {one: JSON.stringify(list)});
        await check('single map', [{...list, name: 'Map 1'}]);
        if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
        await c.close();
      }
    ])
  ),
  // Generators list the squares that later props must stay clear of (GEN.keep: streets, yards, doorways). Trees & boulders has to
  // find that list whether it comes straight after the scene or after an undo, another tab, a reload or a resize.
  'add-ons keep clear': async () => {
    const {c, p, errs} = await context();
    const bad = await p.evaluate(() => {
      const out = [];
      raf = 1;
      for (const [n, sd] of [
        ['htown', 3],
        ['village', 5]
      ])
        for (const how of ['straight away', 'after an undo', 'after a resize']) {
          loadSnap(blank(80, 60));
          $('#gsd').value = sd;
          runScene(n);
          pvEnd(true);
          if (how === 'after an undo') loadSnap(snap());
          if (how === 'after a resize') resizeMap(90, 70, 1, 1);
          const keep = new Set(GEN.keep),
            n0 = PR.length;
          $('#gadd').value = 'prp';
          $('#ga').click();
          const on = PR.slice(n0).filter(q => keep.has((q.y | 0) * W + (q.x | 0))).length;
          if (!keep.size || PR.length < n0 + 20)
            out.push(`${n} ${how}: ${keep.size} squares to keep clear, ${PR.length - n0} props`);
          if (on) out.push(`${n} ${how}: ${on} of ${PR.length - n0} props on squares to keep clear`);
          pvEnd(true);
        }
      return out;
    });
    if (bad.length) throw new Error(bad.join('\n       '));
    if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
    await c.close();
  },
  // A save that takes long must not finish over a newer one, nor say Saved while a newer one waits
  'saves in order': async () => {
    const {c, p} = await context(true);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(q => setTimeout(q, ms)),
        z = zip;
      let n = 0;
      zip = async u => {
        const slow = !n++;
        if (slow) await wait(900);
        return z(u);
      };
      const kept = () => JSON.parse(localStorage.getItem('tmp2')).tabs[0].name;
      TABS[0].name = 'First';
      autosave();
      while (!n) await wait(20);
      TABS[0].name = 'Second';
      autosave();
      for (let k = 0; k < 1000 && $('#svi').className !== 'svi ok'; k++) await wait(20);
      const said = kept();
      await wait(1200);
      return {said, kept: kept()};
    });
    if (r.said !== 'Second' || r.kept !== 'Second')
      throw new Error(`it said Saved with ${r.said} in the store, and ended with ${r.kept}`);
    await c.close();
  },
  // Loading takes a moment. A change made meanwhile must not save an empty map over the saved ones.
  'no save while loading': async () => {
    const {c, p} = await context();
    await withStore(p, {db: old('v56-autosave.json')});
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => autosave()));
    await reload(p);
    await saved(p);
    const kept = await p.evaluate(async () => (await IDB.get('maps')).tabs.map(t => t.name).join());
    if (kept !== 'Old map v56,Second') throw new Error('the saved maps are now: ' + kept);
    await c.close();
  },
  'which one': async () => {
    const {c, p} = await context();
    const auto = JSON.parse(old('v56-autosave.json')),
      fall = JSON.parse(old('v38-fallback.json'));
    const names = async (a, b, want, what) => {
      await withStore(p, {db: JSON.stringify({...auto, ...a}), fallback: JSON.stringify({...fall, ...b})});
      const n = await p.evaluate(() => TABS.map(t => t.name).join() + ' at ' + ct);
      if (n !== want) throw new Error(`${what}: opened ${n}, not ${want}`);
    };
    await names({}, {}, 'Old map v56,Second at 1', 'neither has a time');
    await names({at: 5}, {at: 4}, 'Old map v56,Second at 1', 'the database is newer');
    await names({at: 4}, {at: 5}, 'Old map v38,Second at 1', 'the fallback is newer');
    await names({tabs: [{...auto.tabs[0], W: 7}, auto.tabs[1]]}, {}, 'Second at 0', 'one map cannot be read');
    // files that are not maps, or from a later version
    for (const [t, want] of [
      ['{"v":5}', 'bad'],
      ['{"v":6}', 'newer']
    ]) {
      const got = await p.evaluate(
        t =>
          undump(t).then(
            () => 'opened',
            e => String(e)
          ),
        t
      );
      if (got !== want) throw new Error(`${t}: ${got}, not ${want}`);
    }
    await c.close();
  }
};

const res = await Promise.all(
  Object.entries(tests).map(async ([n, f]) => {
    const t = Date.now();
    try {
      await f();
      console.log(`ok   ${n} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
      return true;
    } catch (e) {
      console.log(`FAIL ${n}\n     ${e.message}`);
      return false;
    }
  })
);
await browser.close();
const bad = res.filter(x => !x).length;
console.log(bad ? `${bad} of ${res.length} failing` : `all ${res.length} passing`);
process.exit(bad ? 1 : 0);
