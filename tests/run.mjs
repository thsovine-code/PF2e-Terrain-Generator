#!/usr/bin/env node
// Scene tests: builds nothing itself (npm test builds first), then opens dist/index.html in headless Chromium and
//  1. generates every scene on each seed in SEEDS, paints it, and records page errors and timings;
//  2. checks rules every generated map must keep (RULES below);
//  3. screenshots each scene on the first seed and compares it with tests/ref/<scene>.png;
//  4. drives the Flight tool, the Shape brush and the Shapes tool with the mouse (undo/redo, save and load).
// Results: tests/out/report.html (failures first, with reference / new / difference images) and the exit code.
// Usage: node tests/run.mjs [--update] [--only name,name] [--seeds 3,11]
//   --update  write new reference images (after a change you meant to make; look at the report first)
// Chromium: Playwright's own (npx playwright install chromium), or set CHROME_PATH to an installed Chrome.
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const UPDATE = args.includes('--update');
const SEEDS = (opt('--seeds') || '3,11').split(',').map(Number);
const ONLY = opt('--only') ? new Set(opt('--only').split(',')) : null;
// A pixel counts as changed when any channel moves by more than PX; a scene fails when more than FRAC of its pixels change
// (something drawn differently), or when the average channel moves by more than MEAN (an overall shift in colour or tone).
const PX = 24, FRAC = 0.005, MEAN = 0.5;
const REF = join(root, 'tests/ref'), OUT = join(root, 'tests/out');
mkdirSync(REF, {recursive: true}); mkdirSync(OUT, {recursive: true});

// Rules every generated map must keep. Each runs in the page and returns a list of problems (empty = pass).
const RULES = {
  'heights in range': () => { const bad = []; for (let i = 0; i < S.e.length; i++) if (S.e[i] < -8 || S.e[i] > 24) bad.push(`${i % W},${i / W | 0}: ${S.e[i]}`); return bad; },
  'no props on stairs': () => { const K = new Set(ST.map(s => s.y * W + s.x));
    return PR.filter(p => !p.bid && K.has((p.y | 0) * W + (p.x | 0))).map(p => `${p.t} at ${p.x.toFixed(1)},${p.y.toFixed(1)}`); },
  'buildings do not overlap': () => { const bad = [];
    for (let a = 0; a < BL.length; a++) for (let b = a + 1; b < BL.length; b++) { const A = BL[a], B = BL[b];
      if (A.x0 <= B.x1 && B.x0 <= A.x1 && A.y0 <= B.y1 && B.y0 <= A.y1) bad.push(`${A.k} ${A.x0},${A.y0} and ${B.k} ${B.x0},${B.y0}`); } return bad; },
  // a straight stair square climbs toward side d: the ground it leads onto is not below it and at most 22.5 ft above
  // (a steep one-square fallback), and the ground at its foot is about level with it
  'stairs connect two heights': () => { const bad = [], M = new Map(ST.map(s => [s.y * W + s.x, s]));
    const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H || M.has(y * W + x) ? null : S.e[y * W + x];
    for (const s of ST) { if (s.k) continue; const e0 = S.e[s.y * W + s.x],
      top = at(s.x + SDX[s.d], s.y + SDY[s.d]), bot = at(s.x - SDX[s.d], s.y - SDY[s.d]);
      if (top !== null && (top - e0 < -1 || top - e0 > 9)) bad.push(`${s.x},${s.y}: leads onto ground ${(top - e0) * 2.5} ft from it`);
      if (bot !== null && (e0 - bot < -1 || e0 - bot > 2)) bad.push(`${s.x},${s.y}: foot is ${(e0 - bot) * 2.5} ft from the ground`); } return bad; },
};

// Screenshots are kept at half size (2x2 averaged) so the references stay small.
const half = p => { const w = p.width >> 1, h = p.height >> 1, o = new PNG({width: w, height: h});
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { const i = ((2 * y) * p.width + 2 * x) * 4 + c, j = i + p.width * 4;
    o.data[(y * w + x) * 4 + c] = (p.data[i] + p.data[i + 4] + p.data[j] + p.data[j + 4] + 2) >> 2; }
  return o; };
const diffPng = (a, b) => { if (a.width !== b.width || a.height !== b.height) return {frac: 1, mean: 255, img: null};
  const d = new PNG({width: a.width, height: a.height}); let n = 0, sum = 0;
  for (let i = 0; i < a.data.length; i += 4) { const m = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    sum += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
    const hit = m > PX; if (hit) n++; const g = (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 9;
    d.data[i] = hit ? 255 : g; d.data[i + 1] = hit ? 40 : g; d.data[i + 2] = hit ? 40 : g; d.data[i + 3] = 255; }
  return {frac: n / (a.width * a.height), mean: sum / (a.width * a.height * 3), img: d}; };

const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined});
const ctx = await browser.newContext({viewport: {width: 1400, height: 900}, deviceScaleFactor: 1});
const page = await ctx.newPage(), errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(pathToFileURL(join(root, 'dist/index.html')).href);
await page.waitForFunction(() => typeof runScene === 'function' && typeof SC2 === 'object');
await page.waitForTimeout(500);
const scenes = (await page.evaluate(() => Object.keys(SC2))).filter(n => !ONLY || ONLY.has(n));

const results = [];
const t0 = Date.now();
for (const nm of scenes) for (const [si, sd] of SEEDS.entries()) {
  errs.length = 0;
  const r = {scene: nm, seed: sd, problems: [], ms: 0};
  try {
    r.ms = await page.evaluate(([nm, sd]) => { $('#gsd').value = sd; $('#tod').value = 'd';
      const t = performance.now(); runScene(nm); inval = 2; paint(); return Math.round(performance.now() - t); }, [nm, sd]);
    for (const [rule, fn] of Object.entries(RULES)) { const bad = await page.evaluate(`(${fn})()`);
      if (bad.length) r.problems.push(`${rule}: ${bad.length} (${bad.slice(0, 3).join('; ')}${bad.length > 3 ? '; …' : ''})`); }
    if (si === 0) {
      await page.evaluate(() => { fit(); inval = 2; paint(); });
      await page.waitForTimeout(150);
      const shot = half(PNG.sync.read(await page.locator('#cv').screenshot()));
      const refP = join(REF, `${nm}.png`), newP = join(OUT, `${nm}.png`);
      writeFileSync(newP, PNG.sync.write(shot));
      if (UPDATE || !existsSync(refP)) { writeFileSync(refP, PNG.sync.write(shot)); r.ref = UPDATE ? 'updated' : 'new'; }
      else { const {frac, mean, img} = diffPng(PNG.sync.read(readFileSync(refP)), shot); r.diff = frac; r.mean = mean;
        if (img) writeFileSync(join(OUT, `${nm}-diff.png`), PNG.sync.write(img));
        if (frac > FRAC || mean > MEAN) r.problems.push(`screenshot: ${(frac * 100).toFixed(2)}% of pixels changed, average shift ${mean.toFixed(2)}`); }
    }
  } catch (e) { r.problems.push('threw: ' + (e.message || e)); }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${nm} #${sd} ${r.ms} ms${r.diff !== undefined ? ` (${(r.diff * 100).toFixed(2)}% px, avg ${r.mean.toFixed(2)})` : r.ref ? ` (ref ${r.ref})` : ''}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`);
}

// The Flight tool, driven by the mouse: a turn, a flight laid on release, undo and redo.
{ errs.length = 0; const r = {scene: 'Flight tool (mouse)', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => { W = 40; H = 30; S = mk(W, H); PR = []; ST = []; BL = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= 24) S.e[y * W + x] = 6;
      view.z = 20; view.x = 10; view.y = 10; setTool('flight'); $('#bsz').value = '3'; $('#strn').value = 'c'; ctx(); render(); });
    const b = await page.locator('#cv').boundingBox(), C = (x, y) => [b.x + 10 + (x + .5) * 20, b.y + 10 + (y + .5) * 20];
    const pts = [[8, 20], [16, 20], [16, 12], [23, 12]];
    await page.mouse.move(...C(8, 20)); await page.mouse.down();
    for (let k = 1; k < pts.length; k++) { const [a, c] = pts[k - 1], [d, e] = pts[k];
      for (let t = 1; t <= 12; t++) await page.mouse.move(...C(a + (d - a) * t / 12, c + (e - c) * t / 12)); }
    await page.mouse.up(); await page.waitForTimeout(200);
    const o = await page.evaluate(() => { const n = ST.length, turns = ST.filter(s => s.k === 'c').length, top = S.e[12 * W + 23];
      $('#un').click(); const u = ST.length; $('#re').click(); return {n, turns, top, u, r: ST.length}; });
    if (o.n < 40) r.problems.push(`flight laid ${o.n} squares, expected about 70`);
    if (!o.turns) r.problems.push('flight has no turn squares');
    if (o.top < 5) r.problems.push(`top of flight at ${o.top * 2.5} ft, expected about 15 ft`);
    if (o.u !== 0 || o.r !== o.n) r.problems.push(`undo/redo: ${o.u} after undo, ${o.r} after redo`);
  } catch (e) { r.problems.push('threw: ' + (e.message || e)); }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r); console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`); }

// Paint > Shape, driven by the mouse: a wavy dirt stroke and a stone blob change the squares they mostly cover, the
// painting survives a save and load, undo takes the last stroke away, and nothing errors.
{ errs.length = 0; const r = {scene: 'Shape brush (mouse)', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => { W = 40; H = 30; S = mk(W, H); PR = []; ST = []; BL = []; und = []; red = []; view.z = 20; view.x = 10; view.y = 10;
      setTool('tshape'); $('#trr').value = '1'; $('#bsz').value = '3'; ctx(); render(); });
    const b = await page.locator('#cv').boundingBox(), C = (x, y) => [b.x + 10 + x * 20, b.y + 10 + y * 20];
    await page.mouse.move(...C(5, 10)); await page.mouse.down();
    for (let t = 0; t <= 60; t++) await page.mouse.move(...C(5 + t * .35, 10 + Math.sin(t / 8) * 3));
    await page.mouse.up();
    await page.evaluate(() => { $('#trr').value = '2'; $('#bsz').value = '5'; });
    await page.mouse.move(...C(10, 20)); await page.mouse.down(); await page.mouse.move(...C(11, 20.5)); await page.mouse.move(...C(12, 21)); await page.mouse.up();
    await page.waitForTimeout(200);
    const o = await page.evaluate(async () => { const cnt = v => S.t.reduce((a, x) => a + (x === v), 0), pc = () => S.gm ? S.gm.reduce((a, x) => a + (x ? 1 : 0), 0) : 0;
      const d = cnt(1), s = cnt(2), n = pc(), txt = await dump(); S.gm = null; await undump(txt); const back = pc();
      $('#un').click(); return {d, s, n, back, undo: pc()}; });
    if (o.d < 40) r.problems.push(`dirt stroke changed ${o.d} squares, expected about 80`);
    if (o.s < 12) r.problems.push(`stone blob changed ${o.s} squares, expected about 28`);
    if (o.back !== o.n) r.problems.push(`save and load kept ${o.back} of ${o.n} painted points`);
    if (!(o.undo > 0 && o.undo < o.n)) r.problems.push(`undo left ${o.undo} painted points (from ${o.n})`);
  } catch (e) { r.problems.push('threw: ' + (e.message || e)); }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r); console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`); }

// Shapes, driven by the mouse: draw a road, a terrace and a flight; pick the terrace and drag a handle; change its height in
// the panel; move a flight's end; delete the road with Del; undo; save and load.
{ errs.length = 0; const r = {scene: 'Shapes: road, terrace, flight (mouse)', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => { W = 40; H = 30; S = mk(W, H); PR = []; ST = []; BL = []; OB = []; und = []; red = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= 28) S.e[y * W + x] = 6; view.z = 20; view.x = 10; view.y = 10; render(); });
    const b = await page.locator('#cv').boundingBox(), C = (x, y) => [b.x + 10 + x * 20, b.y + 10 + y * 20];
    const drag = async pts => { await page.mouse.move(...C(...pts[0])); await page.mouse.down();
      for (let k = 1; k < pts.length; k++) { const [a, c] = pts[k - 1], [d, e] = pts[k]; for (let t = 1; t <= 10; t++) await page.mouse.move(...C(a + (d - a) * t / 10, c + (e - c) * t / 10)); }
      await page.mouse.up(); await page.waitForTimeout(80); };
    const q = (f, a) => page.evaluate(f, a), roads = () => q(() => S.c.reduce((a, v) => a + (v & 32 ? 1 : 0), 0)), at = v => q(v2 => S.e.reduce((a, v) => a + (v === v2 ? 1 : 0), 0), v);
    await q(() => { setTool('road'); $('#bsz').value = '3'; $('#rds').value = 's'; }); await drag([[2, 25], [10, 22], [18, 26], [26, 23]]);
    const rd = await roads(); if (rd < 50) r.problems.push(`road covered ${rd} squares, expected about 85`);
    await q(() => { setTool('terrace'); $('#elv').value = '4'; $('#twl').checked = true; }); await drag([[6, 4], [14, 3], [17, 8], [13, 13], [6, 12], [5.5, 5]]);
    const t0 = await at(4); if (t0 < 70) r.problems.push(`terrace raised ${t0} squares, expected about 100`);
    await q(() => { setTool('flight'); $('#bsz').value = '2'; $('#strn').value = 'c'; $('#stop').value = 'g'; }); await drag([[20, 16], [24, 16], [24, 12], [27, 12]]);
    const k = await q(() => OB.map(o => o.k).join()); if (k !== 'road,terrace,flight') r.problems.push(`shapes made: ${k}`);
    await q(() => setTool('oedit')); await page.mouse.click(...C(11, 8));
    if (await q(() => OSEL && obById(OSEL).k) !== 'terrace') r.problems.push('clicking inside the terrace did not select it');
    const h = await q(() => OB.find(o => o.k === 'terrace').pts[1]);
    await page.mouse.move(...C(...h)); await page.mouse.down(); await page.mouse.move(...C(h[0] + 3, h[1] - 1)); await page.mouse.move(...C(h[0] + 5, h[1] - 2)); await page.mouse.up();
    const t1 = await at(4); if (t1 <= t0) r.problems.push(`dragging a terrace handle outward did not grow it (${t0} → ${t1} squares)`);
    await q(() => { $('#obe').value = '15'; $('#obe').dispatchEvent(new Event('change')); });
    if (!await q(() => { const o = OB.find(o => o.k === 'terrace'); return o.cells.length > 0 && o.cells.every(i => S.e[i] === 6); })) r.problems.push('changing the terrace height to 15 ft in the panel did not set every terrace square to it');
    await page.mouse.click(...C(24.5, 14.5)); const n0 = await q(() => OSEL && obById(OSEL).k === 'flight' ? obById(OSEL).nodes[0] : null);
    if (!n0) r.problems.push('clicking the flight did not select it');
    else { const s0 = await q(() => ST.length); await page.mouse.move(...C(n0[0] + .5, n0[1] + .5)); await page.mouse.down(); await page.mouse.move(...C(n0[0] - 2.5, n0[1] + .5)); await page.mouse.move(...C(n0[0] - 3.5, n0[1] + .5)); await page.mouse.up();
      const s1 = await q(() => ST.length); if (s1 <= s0) r.problems.push(`dragging the flight's end did not lengthen it (${s0} → ${s1} squares)`); }
    await page.mouse.click(...C(10, 22)); await page.keyboard.press('Delete');
    if (await roads() !== 0) r.problems.push('deleting the road left road squares');
    const o = await q(async () => { $('#un').click(); const a = OB.map(o => o.k).join(); const txt = await dump(); OB = []; await undump(txt); return {a, b: OB.map(o => o.k).join()}; });
    if (o.a !== 'road,terrace,flight') r.problems.push(`undo left: ${o.a}`); if (o.b !== o.a) r.problems.push(`save and load kept: ${o.b}`);
    if (await roads() < 50) r.problems.push('road squares missing after undo and load');
  } catch (e) { r.problems.push('threw: ' + (e.message || e)); }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r); console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`); }

await browser.close();
const failed = results.filter(r => r.problems.length), esc = s => String(s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const row = r => `<tr class="${r.problems.length ? 'f' : ''}"><td>${esc(r.scene)}</td><td>${r.seed}</td><td>${r.ms}</td><td>${r.problems.length ? esc(r.problems.join('\n')) : 'ok'}${r.diff !== undefined ? ` <small>${(r.diff * 100).toFixed(2)}% px</small>` : ''}</td></tr>`;
const pics = results.filter(r => r.mean > 0 || r.ref).map(r =>
  `<h3>${esc(r.scene)} (${r.diff !== undefined ? (r.diff * 100).toFixed(2) + '% changed' : 'reference ' + r.ref})</h3><div class="i"><figure><img src="../ref/${r.scene}.png"><figcaption>reference</figcaption></figure><figure><img src="${r.scene}.png"><figcaption>new</figcaption></figure>${r.diff ? `<figure><img src="${r.scene}-diff.png"><figcaption>changed pixels</figcaption></figure>` : ''}</div>`).join('');
writeFileSync(join(OUT, 'report.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Scene tests</title><style>body{font:14px system-ui;margin:20px}table{border-collapse:collapse}td{border:1px solid #ccc;padding:3px 8px;white-space:pre-wrap;vertical-align:top}tr.f td{background:#fde8e8}.i{display:flex;gap:8px}figure{margin:0}img{width:420px}</style>
<h1>Scene tests: ${failed.length ? failed.length + ' failing' : 'all passing'}</h1><p>${results.length} checks, seeds ${SEEDS.join(', ')}, ${((Date.now() - t0) / 1000).toFixed(0)} s. Screenshot fails at ${FRAC * 100}% of pixels changing by more than ${PX}, or an average shift over ${MEAN}.</p>
<table><tr><th>Scene</th><th>Seed</th><th>ms</th><th>Result</th></tr>${[...failed, ...results.filter(r => !r.problems.length)].map(row).join('')}</table>${pics}`);
console.log(`\n${failed.length ? failed.length + ' failing' : 'all passing'} — ${results.length} checks in ${((Date.now() - t0) / 1000).toFixed(0)} s. Report: tests/out/report.html`);
process.exit(failed.length ? 1 : 0);
