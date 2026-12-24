#!/usr/bin/env node
// Scene tests: builds nothing itself (npm test builds first), then opens dist/index.html in headless Chromium and
//  1. generates every scene on each seed in SEEDS, paints it, and records page errors and timings;
//  2. checks rules every generated map must keep (RULES below);
//  3. screenshots each scene on the first seed and compares it with tests/ref/<scene>.png;
//  4. drives the Flight tool, the Shape brush and the Shapes tool with the mouse (undo/redo, save and load), edits a
//     generated street, and checks the sun's shading rules.
// Results: tests/out/report.html (failures first, with reference / new / difference images) and the exit code.
// Usage: node tests/run.mjs [--update] [--only name,name] [--seeds 3,11] [--part 2/4]
//   --part    the second of four about equal shares of it all (its report is report-2.html), so several can run at once
//   --update  write new reference images (after a change you meant to make; look at the report first)
// Chromium: Playwright's own (npx playwright install chromium), or set CHROME_PATH to an installed Chrome.
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2),
  opt = k => {
    const i = args.indexOf(k);
    return i >= 0 ? args[i + 1] : null;
  };
const UPDATE = args.includes('--update');
const SEEDS = (opt('--seeds') || '3,11').split(',').map(Number);
let ONLY = opt('--only') ? new Set(opt('--only').split(',')) : null;
const PART = opt('--part');
// What there is to run besides the scenes themselves and the combined ones, and about how many seconds each takes (a scene
// takes about 5, a combined one 9), so that --part can share the work out evenly
const SECTIONS = {
  'combo-options': 1,
  'combo-rivers': 2,
  'cliff-look': 1,
  ui: 6,
  phone: 9,
  'winter-forest': 5,
  'castle-walls': 12,
  'scene-options': 17,
  'building-edit': 10,
  tools: 43,
  saves: 49,
  ground: 23
};
const on = name => {
  if (!(name in SECTIONS)) throw new Error(`${name} is not in SECTIONS`);
  return !ONLY || ONLY.has(name);
};
// A pixel counts as changed when any channel moves by more than PX; a scene fails when more than FRAC of its pixels change
// (something drawn differently), or when the average channel moves by more than MEAN (an overall shift in colour or tone).
const PX = 24,
  FRAC = 0.005,
  MEAN = 0.5;
const REF = join(root, 'tests/ref'),
  OUT = join(root, 'tests/out');
const REPORT = PART ? `report-${PART.split('/')[0]}.html` : 'report.html';
mkdirSync(REF, {recursive: true});
mkdirSync(OUT, {recursive: true});

// Rules every generated map must keep. Each runs in the page and returns a list of problems (empty = pass).
const RULES = {
  'heights in range': () => {
    const bad = [];
    for (let i = 0; i < S.e.length; i++) if (S.e[i] < -8 || S.e[i] > 24) bad.push(`${i % W},${(i / W) | 0}: ${S.e[i]}`);
    return bad;
  },
  'no props on stairs': () => {
    const K = new Set(ST.map(s => s.y * W + s.x));
    return PR.filter(p => !p.bid && K.has((p.y | 0) * W + (p.x | 0))).map(
      p => `${p.t} at ${p.x.toFixed(1)},${p.y.toFixed(1)}`
    );
  },
  'buildings do not overlap': () => {
    const bad = [];
    for (let a = 0; a < BL.length; a++)
      for (let b = a + 1; b < BL.length; b++) {
        const A = BL[a],
          B = BL[b];
        if (A.x0 <= B.x1 && B.x0 <= A.x1 && A.y0 <= B.y1 && B.y0 <= A.y1)
          bad.push(`${A.k} ${A.x0},${A.y0} and ${B.k} ${B.x0},${B.y0}`);
      }
    return bad;
  },
  // a straight stair square climbs toward side d: the ground it leads onto is not below it and at most 22.5 ft above
  // (a steep one-square fallback), and the ground at its foot is about level with it
  'stairs connect two heights': () => {
    const bad = [],
      M = new Map(ST.map(s => [s.y * W + s.x, s]));
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H || M.has(y * W + x) ? null : S.e[y * W + x]);
    for (const s of ST) {
      if (s.k) continue;
      const e0 = S.e[s.y * W + s.x],
        top = at(s.x + SDX[s.d], s.y + SDY[s.d]),
        bot = at(s.x - SDX[s.d], s.y - SDY[s.d]);
      if (top !== null && (top - e0 < -1 || top - e0 > 9))
        bad.push(`${s.x},${s.y}: leads onto ground ${(top - e0) * 2.5} ft from it`);
      if (bot !== null && (e0 - bot < -1 || e0 - bot > 2))
        bad.push(`${s.x},${s.y}: foot is ${(e0 - bot) * 2.5} ft from the ground`);
    }
    return bad;
  }
};

// The map without the buttons that lie over it: they look different from one computer's fonts to the next
const mapShot = async () =>
  half(PNG.sync.read(await page.locator('#cv').screenshot({style: '#nav { visibility: hidden !important; }'})));
// Screenshots are kept at half size (2x2 averaged) so the references stay small.
const half = p => {
  const w = p.width >> 1,
    h = p.height >> 1,
    o = new PNG({width: w, height: h});
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 4; c++) {
        const i = (2 * y * p.width + 2 * x) * 4 + c,
          j = i + p.width * 4;
        o.data[(y * w + x) * 4 + c] = (p.data[i] + p.data[i + 4] + p.data[j] + p.data[j + 4] + 2) >> 2;
      }
  return o;
};
const diffPng = (a, b) => {
  if (a.width !== b.width || a.height !== b.height) return {frac: 1, mean: 255, img: null};
  const d = new PNG({width: a.width, height: a.height});
  let n = 0,
    sum = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const m = Math.max(
      Math.abs(a.data[i] - b.data[i]),
      Math.abs(a.data[i + 1] - b.data[i + 1]),
      Math.abs(a.data[i + 2] - b.data[i + 2])
    );
    sum +=
      Math.abs(a.data[i] - b.data[i]) +
      Math.abs(a.data[i + 1] - b.data[i + 1]) +
      Math.abs(a.data[i + 2] - b.data[i + 2]);
    const hit = m > PX;
    if (hit) n++;
    const g = (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 9;
    d.data[i] = hit ? 255 : g;
    d.data[i + 1] = hit ? 40 : g;
    d.data[i + 2] = hit ? 40 : g;
    d.data[i + 3] = 255;
  }
  return {frac: n / (a.width * a.height), mean: sum / (a.width * a.height * 3), img: d};
};

const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined});
const ctx = await browser.newContext({viewport: {width: 1400, height: 900}, deviceScaleFactor: 1});
const page = await ctx.newPage(),
  errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => {
  if (m.type() === 'error') errs.push(m.text());
});
await page.goto(pathToFileURL(join(root, 'dist/index.html')).href);
await page.waitForFunction(() => typeof runScene === 'function' && typeof SC2 === 'object');
await page.waitForTimeout(500);
// With a third scene (the fourth entry), every part that holds a built scene (castle, town...) must have built in it.
const allCombos = [
  ['swamp', 'cross', 's'],
  ['ford', 'castle', 's'],
  ['ford', 'castle', 'b'],
  ['cove', 'hill', 's'],
  ['cove', 'hill', 'b'],
  ['forest', 'htown', 's'],
  ['cove', 'town', 's', 'castle'],
  ['ford', 'castle', 'b', 'village'],
  ['pfort', 'harbour', 's', 'camp'],
  ['cove', 'town', 's', 'seafort'],
  ['chasm', 'castle', 's'],
  ['frozen', 'village', 's'],
  ['oasis', 'camp', 's'],
  ['ford', 'circle', 'b']
];
const comboName = ([a, b, m, c]) => `combo-${a}-${b}${c ? '-' + c : ''}-${m}`;
const allScenes = await page.evaluate(() => Object.keys(SC2));
if (PART) {
  const [k, n] = PART.split('/').map(Number),
    parts = Array.from({length: n}, () => ({s: 0, names: []}));
  const jobs = [...allScenes.map(x => [x, 5]), ...allCombos.map(x => [comboName(x), 9]), ...Object.entries(SECTIONS)];
  // the longest first, each to the part with the least to do
  for (const [x, t] of jobs.sort((a, b) => b[1] - a[1])) {
    const p = parts.reduce((a, b) => (b.s < a.s ? b : a));
    p.s += t;
    p.names.push(x);
  }
  ONLY = new Set(parts[k - 1].names);
}
const scenes = allScenes.filter(n => !ONLY || ONLY.has(n)),
  COMBOS = allCombos.filter(c => !ONLY || ONLY.has(comboName(c)) || ONLY.has('combo'));

const results = [];
const t0 = Date.now();
for (const nm of scenes)
  for (const [si, sd] of SEEDS.entries()) {
    errs.length = 0;
    const r = {scene: nm, seed: sd, problems: [], ms: 0};
    try {
      r.ms = await page.evaluate(
        ([nm, sd]) => {
          $('#gsd').value = sd;
          $('#tod').value = 'd';
          const t = performance.now();
          runScene(nm);
          inval = 2;
          paint();
          return Math.round(performance.now() - t);
        },
        [nm, sd]
      );
      for (const [rule, fn] of Object.entries(RULES)) {
        const bad = await page.evaluate(`(${fn})()`);
        if (bad.length)
          r.problems.push(`${rule}: ${bad.length} (${bad.slice(0, 3).join('; ')}${bad.length > 3 ? '; …' : ''})`);
      }
      if (si === 0) {
        await page.evaluate(() => {
          fit();
          inval = 2;
          paint();
        });
        await page.waitForTimeout(150);
        const shot = await mapShot();
        const refP = join(REF, `${nm}.png`),
          newP = join(OUT, `${nm}.png`);
        writeFileSync(newP, PNG.sync.write(shot));
        if (UPDATE || !existsSync(refP)) {
          writeFileSync(refP, PNG.sync.write(shot));
          r.ref = UPDATE ? 'updated' : 'new';
        } else {
          const {frac, mean, img} = diffPng(PNG.sync.read(readFileSync(refP)), shot);
          r.diff = frac;
          r.mean = mean;
          if (img) writeFileSync(join(OUT, `${nm}-diff.png`), PNG.sync.write(img));
          if (frac > FRAC || mean > MEAN)
            r.problems.push(
              `screenshot: ${(frac * 100).toFixed(2)}% of pixels changed, average shift ${mean.toFixed(2)}`
            );
        }
      }
    } catch (e) {
      r.problems.push('threw: ' + (e.message || e));
    }
    if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
    results.push(r);
    console.log(
      `${r.problems.length ? 'FAIL' : 'ok  '} ${nm} #${sd} ${r.ms} ms${r.diff !== undefined ? ` (${(r.diff * 100).toFixed(2)}% px, avg ${r.mean.toFixed(2)})` : r.ref ? ` (ref ${r.ref})` : ''}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
    );
  }

// Combined scenes (Generate > Combine with): each runs on the seeds and keeps the rules. Side by side, no building
// may straddle the winding line between the two parts; blended, the first scene's water must survive the centrepiece.
for (const [a, b, m, c] of COMBOS)
  for (const [si, sd] of SEEDS.entries()) {
    errs.length = 0;
    const nm = `combo-${a}-${b}${c ? '-' + c : ''}-${m}`;
    const r = {scene: nm, seed: sd, problems: [], ms: 0};
    try {
      const o = await page.evaluate(
        ([a, b, m, sd, c]) => {
          W = 80;
          H = 60;
          S = mk(W, H);
          PR = [];
          ST = [];
          BL = [];
          OB = [];
          GEN = genCopy(null);
          reg = null;
          rmask = null;
          $('#gsd').value = sd;
          $('#tod').value = 'd';
          und = [];
          red = [];
          const rc0 = SCF.recentre;
          let cen = null;
          SCF.recentre = (...a) => {
            rc0(...a);
            cen = [LAY.cx, LAY.cy, LAY.rc];
          };
          const t = performance.now();
          try {
            runCombo(a, b, m, undefined, c);
          } finally {
            SCF.recentre = rc0;
          }
          inval = 2;
          paint();
          const ms = Math.round(performance.now() - t);
          const cross = [],
            bare = [];
          // which part each square is in: two parts side by side, three with a third scene (blended + third: the blend and the third)
          const part = new Int8Array(W * H).fill(-1);
          if (c && m === 's') {
            const sp = comboSplit3([0, 0, W - 1, H - 1], sd, null, {});
            sp.M.forEach((M, k) => {
              for (let i = 0; i < W * H; i++) if (M[i]) part[i] = k;
            });
          } else if (m === 's' || c) {
            const sp = comboSplit([0, 0, W - 1, H - 1], sd, null);
            part.set(sp.side);
          }
          if (m === 's' || c)
            for (const B of BL) {
              const k = new Set();
              for (let y = B.y0; y <= B.y1; y++)
                for (let x = B.x0; x <= B.x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) k.add(part[y * W + x]);
              if (k.size > 1) cross.push(`${B.k} ${B.x0},${B.y0}-${B.x1},${B.y1}`);
            }
          if (c) {
            const names = m === 's' ? [a, b, c] : [b, c],
              BUILT = new Set([
                'castle',
                'town',
                'village',
                'cross',
                'fort',
                'seafort',
                'pfort',
                'harbour',
                'htown',
                'hvillage'
              ]);
            names.forEach((n, k) => {
              if (!BUILT.has(n)) return;
              let f = 0;
              for (let i = 0; i < W * H; i++) if (part[i] === k && S.f[i]) f++;
              if (f < 20) bare.push(`${n} (part ${k + 1}): ${f} floor squares`);
            });
          }
          let water = 0;
          for (let i = 0; i < W * H; i++) if (S.t[i] === 3) water++;
          // the centrepiece: floors, buildings or wall edges within its radius of where the blend put it
          if (cen && LAY && LAY.main) cen = [LAY.main.x, LAY.main.y, LAY.rc]; // a hilltop ruin stands where its hill put it
          let built = 0;
          if (m === 'b' && cen)
            for (let y = 0; y < H; y++)
              for (let x = 0; x < W; x++)
                if (
                  Math.hypot(x + 0.5 - cen[0], y + 0.5 - cen[1]) < cen[2] + 4 &&
                  (S.f[y * W + x] || S.hw[y * W + x] || S.vw[y * (W + 1) + x])
                )
                  built++;
          // a stone circle builds no walls: its standing stones count instead
          if (m === 'b' && cen)
            built += 4 * PR.filter(p => p.t === 'Q' && Math.hypot(p.x - cen[0], p.y - cen[1]) < cen[2] + 4).length;
          return {ms, cross, water, undo: und.length, built, bare};
        },
        [a, b, m, sd, c]
      );
      r.ms = o.ms;
      for (const [rule, fn] of Object.entries(RULES)) {
        const bad = await page.evaluate(`(${fn})()`);
        if (bad.length)
          r.problems.push(`${rule}: ${bad.length} (${bad.slice(0, 3).join('; ')}${bad.length > 3 ? '; …' : ''})`);
      }
      if (o.cross.length)
        r.problems.push(`buildings across the winding line: ${o.cross.length} (${o.cross.slice(0, 3).join('; ')})`);
      if (o.bare.length) r.problems.push(`a part's scene built little or nothing: ${o.bare.join('; ')}`);
      if (o.undo !== 1) r.problems.push(`added ${o.undo} undo steps, expected 1`);
      if (m === 'b' && o.water < 60) r.problems.push(`only ${o.water} water squares left after the centrepiece`);
      if (m === 'b' && o.built < 10) r.problems.push(`the centrepiece built only ${o.built} squares near its centre`);
      if (si === 0) {
        await page.evaluate(() => {
          fit();
          inval = 2;
          paint();
        });
        await page.waitForTimeout(150);
        const shot = await mapShot();
        const refP = join(REF, `${nm}.png`),
          newP = join(OUT, `${nm}.png`);
        writeFileSync(newP, PNG.sync.write(shot));
        if (UPDATE || !existsSync(refP)) {
          writeFileSync(refP, PNG.sync.write(shot));
          r.ref = UPDATE ? 'updated' : 'new';
        } else {
          const {frac, mean, img} = diffPng(PNG.sync.read(readFileSync(refP)), shot);
          r.diff = frac;
          r.mean = mean;
          if (img) writeFileSync(join(OUT, `${nm}-diff.png`), PNG.sync.write(img));
          if (frac > FRAC || mean > MEAN)
            r.problems.push(
              `screenshot: ${(frac * 100).toFixed(2)}% of pixels changed, average shift ${mean.toFixed(2)}`
            );
        }
      }
    } catch (e) {
      r.problems.push('threw: ' + (e.message || e));
    }
    if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
    results.push(r);
    console.log(
      `${r.problems.length ? 'FAIL' : 'ok  '} ${nm} #${sd} ${r.ms} ms${r.diff !== undefined ? ` (${(r.diff * 100).toFixed(2)}% px, avg ${r.mean.toFixed(2)})` : r.ref ? ` (ref ${r.ref})` : ''}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
    );
  }

// Side by side with the panel's options: the first scene takes about 70% of the map on top when the cut runs across the
// short side; the paths joined across the seam are generated shapes that can be picked up (every one is recorded as
// the scene left it), and at least one of them runs from one part into the other.
if (on('combo-options') || ONLY.has('combo')) {
  errs.length = 0;
  const r = {scene: 'Combine options', seed: 3, problems: [], ms: 0};
  try {
    const o = await page.evaluate(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 3;
      und = [];
      red = [];
      const op = {f: 0.7, side: 'a', cut: 's'};
      runCombo('forest', 'swamp', 's', op);
      const sp = comboSplit([0, 0, W - 1, H - 1], 3, null, op);
      let n0 = 0,
        n = 0,
        top = 0;
      for (let i = 0; i < W * H; i++)
        if (sp.side[i] >= 0) {
          n++;
          if (sp.side[i] === 0) {
            n0++;
            top += (i / W) | 0;
          }
        }
      const sh = OB.filter(q => q.g && q.k === 'road'),
        both = sh.filter(q => new Set(q.cells.map(i => sp.side[i]).filter(k => k >= 0)).size > 1);
      return {
        share: n0 / n,
        top: top / n0,
        hz: sp.hz,
        shapes: sh.length,
        unfrozen: sh.filter(q => !q.fz).length,
        both: both.length
      };
    });
    if (Math.abs(o.share - 0.7) > 0.08)
      r.problems.push(`first scene has ${(o.share * 100).toFixed(0)}% of the map, expected about 70%`);
    if (o.top > 30)
      r.problems.push(`first scene's part is centred on row ${o.top.toFixed(0)}, expected the top of the map`);
    if (o.hz) r.problems.push('the cut runs across the long side');
    if (o.unfrozen) r.problems.push(`${o.unfrozen} generated paths were not recorded as the scene left them`);
    if (!o.both) r.problems.push(`no generated path runs across the seam (${o.shapes} paths)`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Side by side, a river the line cuts off runs on through the other part: with the step switched off it stops there, with it
// on the same river also reaches the edge of the map (or the other part's water) on the far side of the line.
if (on('combo-rivers') || ONLY.has('combo')) {
  errs.length = 0;
  const r = {scene: 'Combined rivers', seed: 0, problems: [], ms: 0};
  try {
    const o = await page.evaluate(() => {
      const real = comboRivers,
        out = [],
        seam = comboSeam;
      let sp = null;
      comboSeam = (a, b) => {
        sp = a;
        return seam(a, b);
      };
      // the squares of the other part in the biggest body of water, and how much of the map's edge that body touches
      const go = (a, b, sd) => {
        W = 80;
        H = 60;
        S = mk(W, H);
        PR = [];
        ST = [];
        BL = [];
        OB = [];
        GEN = genCopy(null);
        reg = null;
        rmask = null;
        $('#gsd').value = sd;
        runCombo(a, b, 's', {f: 0.5});
        const seen = new Uint8Array(W * H);
        let best = [];
        for (let i = 0; i < W * H; i++) {
          if (seen[i] || S.t[i] !== 3) continue;
          const q = [i];
          seen[i] = 1;
          for (const k of q) {
            const x = k % W,
              y = (k / W) | 0;
            for (const [dx, dy] of D) {
              const X = x + dx,
                Y = y + dy,
                j = Y * W + X;
              if (X >= 0 && Y >= 0 && X < W && Y < H && !seen[j] && S.t[j] === 3) {
                seen[j] = 1;
                q.push(j);
              }
            }
          }
          if (q.length > best.length) best = q;
        }
        return {
          over: best.filter(i => sp.side[i] === 1).length,
          rim: best.filter(i => i % W === 0 || i % W === W - 1 || i < W || i >= W * (H - 1)).length
        };
      };
      try {
        for (const [a, b, sd] of [
          ['ford', 'ruins', 2],
          ['ford', 'village', 4],
          ['camp', 'village', 2]
        ]) {
          comboRivers = () => new Uint8Array(W * H);
          const off = go(a, b, sd);
          comboRivers = real;
          const on = go(a, b, sd);
          out.push({nm: `${a}+${b} #${sd}`, off, on});
        }
      } finally {
        comboRivers = real;
        comboSeam = seam;
      }
      return out;
    });
    for (const q of o)
      if (q.on.over < q.off.over + 20 || q.on.rim < q.off.rim + 2)
        r.problems.push(
          `${q.nm}: ${q.on.over} river squares past the line (${q.off.over} without the step), ${q.on.rim} on the map's edge (${q.off.rim})`
        );
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Winter undergrowth: a forest in winter paints without errors, its bushes keep off trunks and boulders, and it is
// compared with tests/ref/winter-forest.png.
// Cliff road: its look fills the chasm with cloud (and a scene without one puts the dark drop back), the railing along the
// drop survives the wall clean-up, and the shrine is built.
if (on('cliff-look')) {
  errs.length = 0;
  const r = {scene: 'Cliff road look and railing', seed: 3, problems: [], ms: 0};
  try {
    const o = await page.evaluate(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 3;
      $('#scl').checked = true;
      runScene('cliff');
      const chs = $('#chs').value,
        saved = uiGet().lookChs;
      let rail = 0;
      for (let y = 1; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = S.hw[y * W + x];
          if (v & 128 && (S.t[(y - 1) * W + x] === 5) !== (S.t[y * W + x] === 5)) rail++;
        }
      for (let y = 0; y < H; y++)
        for (let x = 1; x < W; x++) {
          const v = S.vw[y * (W + 1) + x];
          if (v & 128 && (S.t[y * W + x - 1] === 5) !== (S.t[y * W + x] === 5)) rail++;
        }
      const shrine = BL.length;
      runScene('forest');
      return {chs, rail, shrine, saved, after: $('#chs').value};
    });
    if (o.chs !== '1') r.problems.push(`chasm style after the cliff road is ${o.chs}, expected 1 (sea of cloud)`);
    if (o.after !== '0') r.problems.push(`chasm style after the next scene is ${o.after}, expected 0`);
    if (o.saved !== true) r.problems.push("the cliff road's chasm look is not saved with the UI state");
    if (o.rail < 30) r.problems.push(`only ${o.rail} railing edges along the drop`);
    if (o.shrine < 1) r.problems.push('no shrine');
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Panels (v50): the notes follow what is on the map (through undo, tabs and saves), the scene rows add and remove,
// Look presets and grayscale, the grid button and the File menu.
if (on('ui')) {
  errs.length = 0;
  const r = {scene: 'Panels: notes, scene rows, presets, File menu', seed: 3, problems: [], ms: 0};
  try {
    const o = await page.evaluate(async () => {
      const P = {};
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      ONMAP = null;
      notesUI();
      $('#gsd').value = 3;
      P.empty = $('#onmap').textContent;
      runScene('castle');
      P.one = ONMAP && ONMAP.s.join();
      P.onmap = $('#onmap').textContent;
      P.ways = $('#snote').textContent.includes('Ways in:');
      P.sum = $('#encS').textContent;
      runScene('forest');
      $('#un').click();
      P.undo = ONMAP && ONMAP.s.join();
      showPane('gen');
      $('#gsn').value = 'castle';
      gRows = 0;
      comboUI();
      $('#gaddb').click();
      P.row2 = !$('#gsn2R').hidden;
      $('#gsn2').value = 'village';
      $('#gaddb').click();
      P.row3 = !$('#gsn3L').hidden;
      P.addHidden = $('#gaddb').hidden;
      $('#gsn3').value = 'camp';
      $('#gx2').click();
      P.shift = $('#gsn2').value + ',' + $('#gsn3L').hidden;
      $('#gx2').click();
      P.none = $('#gsn2R').hidden && !$('#gcmL').hidden === false;
      $('#gaddb').click();
      $('#gsn2').value = 'village';
      comboUI();
      $('#gs').click();
      $('#pvk').click();
      P.combo = ONMAP && ONMAP.s.join() + ':' + ONMAP.m;
      P.how = $('#snote').textContent.includes('Side by side');
      const saved = JSON.parse(await dump());
      P.saved = saved.sc && saved.sc.s.join();
      newTab();
      P.newTab = ONMAP === null && $('#onmap').textContent.includes('Nothing');
      $('#gsn').value = 'forest';
      gRows = 0;
      comboUI();
      switchTab(0);
      P.back = $('#gsn').value + ',' + $('#gsn2').value + ',' + !$('#gsn2R').hidden;
      TABS.splice(1);
      ct = 0;
      tabsUI();
      const pre = k => document.querySelector('#lpre [data-l="' + k + '"]');
      pre('print').click();
      P.print =
        +$('#pnt').value === 0 && pre('print').classList.contains('on') && !pre('paint').classList.contains('on');
      pre('night').click();
      P.night = $('#tod').value === 'n' && pre('night').classList.contains('on');
      pre('paint').click();
      P.paint = $('#tod').value === 'd' && pre('paint').classList.contains('on') && +$('#pnt').value === 0.6;
      P.out = $('#lao').textContent + '|' + $('#inko').textContent;
      P.lsum = document.querySelector('#lkL .sum').textContent;
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 120;
      const g = c.getContext('2d');
      draw(g, 2, 0, 0, 0, 0, W, H, {...gridOpts(), gray: true});
      const d = g.getImageData(0, 0, 160, 120).data;
      let col = 0;
      for (let i = 0; i < d.length; i += 4)
        if (Math.abs(d[i] - d[i + 1]) > 2 || Math.abs(d[i + 1] - d[i + 2]) > 2) col++;
      P.grayCol = col;
      const g0 = $('#gon').checked;
      $('#grdb').click();
      P.grid = $('#gon').checked !== g0 && $('#grdb').classList.contains('on') === $('#gon').checked;
      $('#grdb').click();
      $('#fmb').click();
      P.menuOpen = !$('#fmenu').hidden;
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
      P.menuShut = $('#fmenu').hidden;
      const L = notesLines(60);
      P.lines = L.length > 5 && L.every(l => l.length <= 60);
      P.ascii = L.map(pdfTxt).every(l => /^[\x20-\x7e]*$/.test(l));
      runScene('castle');
      reg = [0, 0, 20, 15];
      runScene('camp');
      reg = null;
      P.region = ONMAP.s.join() + ':' + ONMAP.m;
      P.regionNote = $('#onmap').textContent.includes('in regions');
      ONMAP = {s: ['castle', 'nosuchscene'], m: 's'};
      gRows = 2;
      scnToSel();
      P.unknown = gRows + ',' + $('#gsn2R').hidden;
      newTab();
      P.tabRows = gRows;
      TABS.splice(1);
      ct = 0;
      tabLoad(TABS[0]);
      tabsUI();
      $('#gtier').value = '3';
      $('#gs').click();
      $('#gtier').value = '1';
      $('#pvr').click();
      P.pvSum = $('#goptS').textContent.includes('low');
      $('#pvc').click();
      $('#gtier').value = '2';
      lookUI();
      const lc = document.createElement('canvas');
      lc.width = 4;
      lc.height = 1;
      const lg = lc.getContext('2d');
      lg.fillStyle = '#20c040';
      lg.fillRect(0, 0, 2, 1);
      grayLayer(lc);
      const ld = lg.getImageData(0, 0, 4, 1).data;
      P.grayLayer = ld[0] === ld[1] && ld[1] === ld[2] && ld[3] === 255 && ld[11] === 0;
      const br = blendRecipe('ford', 'frozen').map(q => q[0]);
      P.blendForm = br.includes('frozen') && !br.includes('ford');
      const bc = blendRecipe('ford', 'castle').map(q => q[0]);
      P.blendKeep = bc.includes('ford') && bc.includes('castle');
      return P;
    });
    const want = {
      blendForm: true,
      blendKeep: true,
      region: 'castle,camp:r',
      regionNote: true,
      unknown: '0,true',
      tabRows: 0,
      pvSum: true,
      grayLayer: true,
      one: 'castle',
      ways: true,
      undo: 'castle',
      row2: true,
      row3: true,
      addHidden: true,
      shift: 'camp,true',
      combo: 'castle,village:s',
      how: true,
      saved: 'castle,village',
      newTab: true,
      back: 'castle,village,true',
      print: true,
      night: true,
      paint: true,
      out: '225°|70%',
      grid: true,
      menuOpen: true,
      menuShut: true,
      lines: true,
      ascii: true,
      grayCol: 0
    };
    for (const k in want)
      if (o[k] !== want[k]) r.problems.push(`${k}: got ${JSON.stringify(o[k])}, expected ${JSON.stringify(want[k])}`);
    if (!/Nothing generated/.test(o.empty)) r.problems.push('empty map note: ' + o.empty);
    if (!/On the map: Castle/.test(o.onmap)) r.problems.push('on-map line: ' + o.onmap);
    if (!/^sun 225°/.test(o.lsum)) r.problems.push('light summary: ' + o.lsum);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Phone: the panel is a bottom sheet. It starts closed with the map fitted above it, a tab opens it to half, a drag on
// the grip settles on the nearest height, a tap closes it, and generating closes it so the preview shows.
if (on('phone')) {
  const r = {scene: 'Phone bottom sheet', seed: 3, problems: [], ms: 0};
  const pc = await browser.newContext({
      viewport: {width: 390, height: 844},
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true
    }),
    pp = await pc.newPage(),
    pe = [];
  pp.on('pageerror', e => pe.push(e.message));
  try {
    await pp.goto(pathToFileURL(join(root, 'dist/index.html')).href);
    await pp.waitForFunction(() => typeof runScene === 'function');
    const o = {};
    o.start = await pp.evaluate(() => sheetMode());
    await pp.evaluate(() => {
      $('#gsd').value = 3;
      runScene('forest');
      fit();
    });
    o.fitBelow = await pp.evaluate(() => view.y + H * view.z <= ch - sheetOcc() + 1);
    await pp.locator('.ptab[data-p="gen"]').tap();
    await pp.waitForTimeout(300);
    o.tab = await pp.evaluate(() => sheetMode());
    o.refit = await pp.evaluate(() => view.y + H * view.z <= ch - sheetOcc() + 1);
    const g = await pp.locator('#grab').boundingBox(),
      x = g.x + g.width / 2,
      y = g.y + 8;
    await pp.mouse.move(x, y);
    await pp.mouse.down();
    for (let k = 1; k <= 12; k++) await pp.mouse.move(x, y - k * 30);
    await pp.mouse.up();
    await pp.waitForTimeout(300);
    o.drag = await pp.evaluate(() => sheetMode());
    await pp.locator('#grab').tap();
    await pp.waitForTimeout(300);
    o.tap = await pp.evaluate(() => sheetMode());
    await pp.evaluate(() => {
      sheetSet('half');
    });
    await pp.waitForTimeout(400);
    await pp.evaluate(() => fit());
    await pp.evaluate(() => sheetSet('full'));
    await pp.waitForTimeout(400);
    await pp.evaluate(() => sheetSet('half'));
    await pp.waitForTimeout(400);
    o.animFit = await pp.evaluate(
      () =>
        Math.abs(view.y + H * view.z - (ch - sheetOcc())) < 2 ||
        (Math.abs(view.x * 2 + W * view.z - cw) < 2 && view.y + H * view.z <= ch - sheetOcc() + 1)
    );
    await pp.evaluate(() => sheetSet('min'));
    await pp.waitForTimeout(100);
    await pp.locator('.ptab[data-p="gen"]').tap();
    await pp.locator('#gs').tap();
    await pp.waitForTimeout(500);
    o.gen = await pp.evaluate(
      () =>
        sheetMode() +
        ',' +
        !$('#pvb').hidden +
        ',' +
        ($('#pvb').getBoundingClientRect().bottom <= $('#insp').getBoundingClientRect().top)
    );
    const want = {
      start: 'min',
      fitBelow: true,
      tab: 'half',
      refit: true,
      drag: 'full',
      tap: 'min',
      animFit: true,
      gen: 'min,true,true'
    };
    for (const k in want)
      if (o[k] !== want[k]) r.problems.push(`${k}: got ${JSON.stringify(o[k])}, expected ${JSON.stringify(want[k])}`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (pe.length) r.problems.push('page errors: ' + [...new Set(pe)].join(' | '));
  await pc.close();
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

if (on('winter-forest')) {
  errs.length = 0;
  const r = {scene: 'winter-forest', seed: 3, problems: [], ms: 0};
  try {
    await page.evaluate(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 3;
      $('#tod').value = 'd';
      runScene('forest');
      $('#ssn').value = 'w';
      $('#ssn').dispatchEvent(new Event('change'));
      fit();
      inval = 2;
      paint();
    });
    await page.waitForTimeout(150);
    const shot = await mapShot(),
      nm = 'winter-forest';
    const refP = join(REF, `${nm}.png`);
    writeFileSync(join(OUT, `${nm}.png`), PNG.sync.write(shot));
    if (UPDATE || !existsSync(refP)) {
      writeFileSync(refP, PNG.sync.write(shot));
      r.ref = UPDATE ? 'updated' : 'new';
    } else {
      const {frac, mean, img} = diffPng(PNG.sync.read(readFileSync(refP)), shot);
      r.diff = frac;
      r.mean = mean;
      if (img) writeFileSync(join(OUT, `${nm}-diff.png`), PNG.sync.write(img));
      if (frac > FRAC || mean > MEAN)
        r.problems.push(`screenshot: ${(frac * 100).toFixed(2)}% of pixels changed, average shift ${mean.toFixed(2)}`);
    }
    const u = await page.evaluate(() => {
      let n = 0;
      for (let i = 0; i < W * H; i++) if (S.r[i] === 4) n++;
      $('#ssn').value = 's';
      $('#ssn').dispatchEvent(new Event('change'));
      return n;
    });
    if (u < 20) r.problems.push(`only ${u} undergrowth squares in the forest`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.diff !== undefined ? ` (${(r.diff * 100).toFixed(2)}% px, avg ${r.mean.toFixed(2)})` : r.ref ? ` (ref ${r.ref})` : ''}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Castle walls (v52): the outline kept for angled and round walls survives saving, undo and resizing; a hand edit drops just
// the piece it touched back to plain squares; every wall-walk and tower can be reached on foot; the notes name the layout.
if (on('castle-walls')) {
  errs.length = 0;
  const r = {scene: 'Castle walls: save, undo, resize, edits, reach, notes', seed: 1, problems: [], ms: 0};
  try {
    r.problems.push(
      ...(await page.evaluate(async () => {
        const P = [],
          shot = () => {
            const c = document.createElement('canvas');
            c.width = W * 8;
            c.height = H * 8;
            const x = c.getContext('2d', {willReadFrequently: true});
            draw(x, 8, 0, 0, 0, 0, W, H, {...gridOpts(), gp: 8});
            return x.getImageData(0, 0, c.width, c.height).data;
          },
          far = (a, b) => {
            let n = 0;
            for (let i = 0; i < a.length; i += 4)
              if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) n++;
            return a.length !== b.length || n > a.length / 4e4;
          },
          live = () => (woLive() || {Q: []}).Q.length,
          all = () => (GEN.wo || []).length,
          cut = () => {
            const N = W * H,
              see = new Uint8Array(N),
              stm = new Uint8Array(N),
              q = [],
              ok = i => S.t[i] < 3 || S.f[i];
            for (const s of ST) stm[s.y * W + s.x] = 1;
            for (let i = 0; i < N; i++) {
              const x = i % W,
                y = (i / W) | 0;
              if ((!x || !y || x === W - 1 || y === H - 1) && ok(i)) {
                see[i] = 1;
                q.push(i);
              }
            }
            for (let k = 0; k < q.length; k++) {
              const i = q[k],
                x = i % W,
                y = (i / W) | 0;
              for (const [dx, dy] of D) {
                const X = x + dx,
                  Y = y + dy,
                  j = Y * W + X;
                if (
                  X < 0 ||
                  Y < 0 ||
                  X >= W ||
                  Y >= H ||
                  see[j] ||
                  !ok(j) ||
                  wallBetween(i, j) ||
                  (Math.abs(S.e[i] - S.e[j]) >= CLF && !stm[i] && !stm[j])
                )
                  continue;
                see[j] = 1;
                q.push(j);
              }
            }
            let n = 0;
            for (const p of GEN.wo || []) if (p.k !== 'p') for (const i of p.c) if (!see[i]) n++;
            return n;
          };
        W = 80;
        H = 60;
        S = mk(W, H);
        PR = [];
        ST = [];
        BL = [];
        OB = [];
        GEN = genCopy(null);
        reg = null;
        rmask = null;
        for (const nm of ['castle', 'seafort', 'pfort'])
          for (const lay of LAYOUTS[nm]) {
            LAYF = lay;
            $('#gsd').value = 1;
            runScene(nm);
            const id = nm + '/' + lay;
            if (!all() || live() !== all()) P.push(`${id}: ${live()} of ${all()} wall pieces drawn from the outline`);
            if (cut()) P.push(`${id}: ${cut()} wall-walk squares cannot be reached`);
            const want = LNOTE[nm][lay][0];
            if (ONMAP.l[0].split('.')[0] !== lay || !$('#snote').textContent.includes(want))
              P.push(`${id}: the notes do not name the layout`);
            if (/[{}|]/.test($('#snote').textContent)) P.push(`${id}: marks left in the notes`);
          }
        LAYF = 'cut';
        runScene('castle');
        const a = shot(),
          n = all(),
          note = $('#snote').textContent,
          j = await dump();
        runScene('forest');
        await undump(j);
        render();
        if (far(a, shot()) || live() !== n) P.push('a saved castle does not load as it was');
        if ($('#snote').textContent !== note) P.push('the notes change after loading');
        $('#gw').value = 100;
        $('#gh').value = 70;
        $('#rsz').click();
        if (W !== 100 || live() !== n) P.push('the walls do not survive resizing the map');
        $('#un').click();
        if (W !== 80 || far(a, shot())) P.push('undoing the resize does not bring the castle back');
        const w = GEN.wo.find(q => q.k === 'w'),
          i = w.c[w.c.length >> 1];
        push();
        S.e[i] -= 2;
        if (live() !== n - 1) P.push(`after a hand edit ${n - live()} pieces are dropped, want 1`);
        $('#un').click();
        if (far(a, shot()) || live() !== n) P.push('undoing a wall edit does not bring the wall back');
        LAYF = null;
        for (const c of [
          ['ford', 'castle', 's'],
          ['cove', 'town', 's', 'seafort'],
          ['village', 'ford', 's', 'pfort']
        ])
          for (const sd of [2, 5, 11]) {
            $('#gsd').value = sd;
            runCombo(c[0], c[1], c[2], {}, c[3]);
            if (!all() || live() !== all())
              P.push(`combined ${c.join('+')} seed ${sd}: ${all() ? 'walls drawn as squares' : 'no castle'}`);
          }
        return P;
      }))
    );
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// The Options of Generate reach every scene: Even spreads features over bare ground, the Water slider drains pools or adds
// ponds and bogs, Difficult terrain and Height variation scale what is there, Low and Set piece differ. (A cave has no
// land round it to spread things over; an open sea or a cliff road's mist leaves no room for ponds, and a sea fort hardly any for rough ground.)
if (on('scene-options')) {
  errs.length = 0;
  const r = {scene: 'Generate options in every scene', seed: 2, problems: [], ms: 0};
  const o = await page.evaluate(() => {
    W = 80;
    H = 60;
    const def = {glay: 'c', gsw: '1', gsf: '1', gsh: '1', gtier: '2'},
      out = [];
    const run = (nm, o) => {
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      for (const k in def) $('#' + k).value = o[k] ?? def[k];
      $('#gsd').value = 2;
      runScene(nm);
      let w = 0,
        f = 0,
        lo = 99,
        hi = -99;
      for (let i = 0; i < W * H; i++) {
        if (S.t[i] === 3) w++;
        if (S.r[i]) f++;
        lo = Math.min(lo, S.e[i]);
        hi = Math.max(hi, S.e[i]);
      }
      return {w, f, h: hi - lo, p: PR.length, k: S.t.map((t, i) => t * 4000 + S.r[i] * 100 + S.e[i] + 20)};
    };
    const dif = (a, b) => {
      let n = Math.abs(a.p - b.p);
      for (let i = 0; i < W * H; i++) if (a.k[i] !== b.k[i]) n++;
      return n;
    };
    for (const nm of Object.keys(SC2)) {
      const b = run(nm, {}),
        ev = run(nm, {glay: 'e'}),
        w0 = run(nm, {gsw: '0'}),
        w2 = run(nm, {gsw: '2'}),
        f0 = run(nm, {gsf: '0'}),
        f2 = run(nm, {gsf: '2'}),
        h0 = run(nm, {gsh: '0'}),
        h2 = run(nm, {gsh: '2'}),
        t1 = run(nm, {gtier: '1'}),
        t3 = run(nm, {gtier: '3'});
      out.push({
        nm,
        even: dif(b, ev),
        less: b.w - w0.w,
        more: w2.w - b.w,
        wet: dif(b, w2),
        f: [f0.f, b.f, f2.f],
        h: [h0.h, b.h, h2.h],
        tier: dif(t1, t3)
      });
    }
    for (const k in def) $('#' + k).value = def[k];
    return out;
  });
  const dry = new Set(['cove', 'seafort', 'harbour', 'cliff', 'pass', 'htown']);
  for (const s of o) {
    const bad = [];
    if (s.even < 20 && s.nm !== 'cave') bad.push(`Even changes only ${s.even} squares`);
    if (s.less < 0 || s.more < 0) bad.push(`Water runs the wrong way (${-s.less} at 0%, ${s.more} at 200%)`);
    if (s.wet < 20 && !dry.has(s.nm)) bad.push(`Water at 200% changes only ${s.wet} squares`);
    if (!(s.f[0] * (s.nm === 'seafort' ? 1 : 1.1) < s.f[2])) bad.push('Difficult terrain ' + s.f.join('/'));
    if (!(s.h[2] > s.h[0] || (s.h[2] === s.h[0] && (s.nm === 'swamp' || s.nm === 'seafort'))))
      bad.push('Height variation ' + s.h.join('/'));
    if (s.tier < 40) bad.push(`Low and Set piece differ by only ${s.tier}`);
    if (bad.length) r.problems.push(s.nm + ': ' + bad.join('; '));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// The building Edit panel, driven by the mouse and its dropdowns: clicking a village house selects it, each dropdown
// changes the house (and rebuilds it where that shows on the map) as one undo step, and undo takes every change back.
if (on('building-edit')) {
  errs.length = 0;
  const r = {scene: 'Building Edit panel (mouse)', seed: 3, problems: [], ms: 0};
  try {
    const q = (f, a) => page.evaluate(f, a);
    const info = await q(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 3;
      runScene('village');
      fit();
      inval = 2;
      paint();
      und = [];
      red = [];
      const b = BL.filter(b => b.k !== 'ruin').sort(
        (a, c) => (c.x1 - c.x0) * (c.y1 - c.y0) - (a.x1 - a.x0) * (a.y1 - a.y0)
      )[0];
      setTool('bedit');
      return {id: b.id, cx: (b.x0 + b.x1 + 1) / 2, cy: (b.y0 + b.y1 + 1) / 2, z: view.z, vx: view.x, vy: view.y};
    });
    const sig = () =>
      q(() => {
        let h = 0;
        for (const k of ['e', 't', 'c', 'f']) for (let i = 0; i < W * H; i++) h = (h * 31 + S[k][i]) | 0;
        for (const k of ['hw', 'vw']) for (let i = 0; i < S[k].length; i++) h = (h * 31 + S[k][i]) | 0;
        return (
          h +
          '/' +
          PR.filter(p => p.bid)
            .map(p => p.t + p.x.toFixed(2) + p.y.toFixed(2))
            .join()
        );
      });
    const box = await page.locator('#cv').boundingBox();
    await page.mouse.click(box.x + info.vx + info.cx * info.z, box.y + info.vy + info.cy * info.z);
    if ((await q(() => BSEL)) !== info.id) r.problems.push('clicking the house did not select it');
    const s0 = await sig(),
      b0 = await q(id => JSON.stringify(bById(id)), info.id),
      rfm0 = await page.locator('#rfm').inputValue();
    const steps = [
      ['bdk', 'f', 'k'],
      ['bdr', 'v', 'rooms'],
      ['bdd', 'v', 'door'],
      ['bdm', 'v', 'mat'],
      ['bdfl', 'v', 'fl'],
      ['bdfu', 'v', 'fu'],
      ['bdrt', 'v', 'rt']
    ];
    let n = 0;
    for (const [id, , field] of steps) {
      const opts = await page.locator('#' + id + ' option').evaluateAll(os => os.map(o => o.value)),
        cur = await page.locator('#' + id).inputValue();
      const pick = opts.find(v => v !== cur && v !== '');
      if (pick === undefined) {
        r.problems.push(`#${id} has no other choice`);
        continue;
      }
      const u0 = await q(() => und.length);
      await page.locator('#' + id).selectOption(pick);
      await page.waitForTimeout(30);
      const o = await q(
        ([bid, field]) => {
          const b = bById(bid);
          return {v: b && b[field], u: und.length, ui: $('#bdsel').textContent};
        },
        [info.id, field]
      );
      if (String(o.v) !== String(pick)) r.problems.push(`#${id} set to ${pick}, house has ${field} = ${o.v}`);
      if (o.u !== u0 + 1) r.problems.push(`#${id} added ${o.u - u0} undo steps`);
      else n++;
    }
    if ((await sig()) === s0) r.problems.push('the dropdowns did not change the house on the map');
    for (let k = 0; k < n; k++) await q(() => $('#un').click());
    if ((await sig()) !== s0 || (await q(id => JSON.stringify(bById(id)), info.id)) !== b0)
      r.problems.push('undo did not bring the house back exactly');
    await q(v => {
      $('#rfm').value = v;
    }, rfm0); // choosing a roof switched Look > Roofs to per building; later tests expect it as it was
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// The Flight tool, driven by the mouse: a turn, a flight laid on release, undo and redo.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Flight tool (mouse)', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => {
      W = 40;
      H = 30;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= 24) S.e[y * W + x] = 6;
      view.z = 20;
      view.x = 10;
      view.y = 10;
      setTool('flight');
      $('#bsz').value = '3';
      $('#strn').value = 'c';
      ctx();
      render();
    });
    const b = await page.locator('#cv').boundingBox(),
      C = (x, y) => [b.x + 10 + (x + 0.5) * 20, b.y + 10 + (y + 0.5) * 20];
    const pts = [
      [8, 20],
      [16, 20],
      [16, 12],
      [23, 12]
    ];
    await page.mouse.move(...C(8, 20));
    await page.mouse.down();
    for (let k = 1; k < pts.length; k++) {
      const [a, c] = pts[k - 1],
        [d, e] = pts[k];
      for (let t = 1; t <= 12; t++) await page.mouse.move(...C(a + ((d - a) * t) / 12, c + ((e - c) * t) / 12));
    }
    await page.mouse.up();
    await page.waitForTimeout(200);
    const o = await page.evaluate(() => {
      const n = ST.length,
        turns = ST.filter(s => s.k === 'c').length,
        top = S.e[12 * W + 23];
      $('#un').click();
      const u = ST.length;
      $('#re').click();
      return {n, turns, top, u, r: ST.length};
    });
    if (o.n < 40) r.problems.push(`flight laid ${o.n} squares, expected about 70`);
    if (!o.turns) r.problems.push('flight has no turn squares');
    if (o.top < 5) r.problems.push(`top of flight at ${o.top * 2.5} ft, expected about 15 ft`);
    if (o.u !== 0 || o.r !== o.n) r.problems.push(`undo/redo: ${o.u} after undo, ${o.r} after redo`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Paint > Shape, driven by the mouse: a wavy dirt stroke and a stone blob change the squares they mostly cover, the
// painting survives a save and load, undo takes the last stroke away, and nothing errors.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Shape brush (mouse)', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => {
      W = 40;
      H = 30;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      und = [];
      red = [];
      view.z = 20;
      view.x = 10;
      view.y = 10;
      setTool('tshape');
      $('#trr').value = '1';
      $('#bsz').value = '3';
      ctx();
      render();
    });
    const b = await page.locator('#cv').boundingBox(),
      C = (x, y) => [b.x + 10 + x * 20, b.y + 10 + y * 20];
    await page.mouse.move(...C(5, 10));
    await page.mouse.down();
    for (let t = 0; t <= 60; t++) await page.mouse.move(...C(5 + t * 0.35, 10 + Math.sin(t / 8) * 3));
    await page.mouse.up();
    await page.evaluate(() => {
      $('#trr').value = '2';
      $('#bsz').value = '5';
    });
    await page.mouse.move(...C(10, 20));
    await page.mouse.down();
    await page.mouse.move(...C(11, 20.5));
    await page.mouse.move(...C(12, 21));
    await page.mouse.up();
    await page.waitForTimeout(200);
    const o = await page.evaluate(async () => {
      const cnt = v => S.t.reduce((a, x) => a + (x === v), 0),
        pc = () => (S.gm ? S.gm.reduce((a, x) => a + (x ? 1 : 0), 0) : 0);
      const d = cnt(1),
        s = cnt(2),
        n = pc(),
        txt = await dump();
      S.gm = null;
      await undump(txt);
      const back = pc();
      $('#un').click();
      return {d, s, n, back, undo: pc()};
    });
    if (o.d < 40) r.problems.push(`dirt stroke changed ${o.d} squares, expected about 80`);
    if (o.s < 12) r.problems.push(`stone blob changed ${o.s} squares, expected about 28`);
    if (o.back !== o.n) r.problems.push(`save and load kept ${o.back} of ${o.n} painted points`);
    if (!(o.undo > 0 && o.undo < o.n)) r.problems.push(`undo left ${o.undo} painted points (from ${o.n})`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Shapes, driven by the mouse: draw a road, a terrace and a flight; pick the terrace and drag a handle; change its height in
// the panel; move a flight's end; delete the road with Del; undo; save and load.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Shapes: road, terrace, flight (mouse)', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => {
      W = 40;
      H = 30;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      und = [];
      red = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= 28) S.e[y * W + x] = 6;
      view.z = 20;
      view.x = 10;
      view.y = 10;
      render();
    });
    const b = await page.locator('#cv').boundingBox(),
      C = (x, y) => [b.x + 10 + x * 20, b.y + 10 + y * 20];
    const drag = async pts => {
      await page.mouse.move(...C(...pts[0]));
      await page.mouse.down();
      for (let k = 1; k < pts.length; k++) {
        const [a, c] = pts[k - 1],
          [d, e] = pts[k];
        for (let t = 1; t <= 10; t++) await page.mouse.move(...C(a + ((d - a) * t) / 10, c + ((e - c) * t) / 10));
      }
      await page.mouse.up();
      await page.waitForTimeout(80);
    };
    const q = (f, a) => page.evaluate(f, a),
      roads = () => q(() => S.c.reduce((a, v) => a + (v & 32 ? 1 : 0), 0)),
      at = v => q(v2 => S.e.reduce((a, v) => a + (v === v2 ? 1 : 0), 0), v);
    await q(() => {
      setTool('road');
      $('#bsz').value = '3';
      $('#rds').value = 's';
    });
    await drag([
      [2, 25],
      [10, 22],
      [18, 26],
      [26, 23]
    ]);
    const rd = await roads();
    if (rd < 50) r.problems.push(`road covered ${rd} squares, expected about 85`);
    await q(() => {
      setTool('terrace');
      $('#elv').value = '4';
      $('#twl').checked = true;
    });
    await drag([
      [6, 4],
      [14, 3],
      [17, 8],
      [13, 13],
      [6, 12],
      [5.5, 5]
    ]);
    const t0 = await at(4);
    if (t0 < 70) r.problems.push(`terrace raised ${t0} squares, expected about 100`);
    await q(() => {
      setTool('flight');
      $('#bsz').value = '2';
      $('#strn').value = 'c';
      $('#stop').value = 'g';
    });
    await drag([
      [20, 16],
      [24, 16],
      [24, 12],
      [27, 12]
    ]);
    const k = await q(() => OB.map(o => o.k).join());
    if (k !== 'road,terrace,flight') r.problems.push(`shapes made: ${k}`);
    await q(() => setTool('oedit'));
    await page.mouse.click(...C(11, 8));
    if ((await q(() => OSEL && obById(OSEL).k)) !== 'terrace')
      r.problems.push('clicking inside the terrace did not select it');
    const h = await q(() => OB.find(o => o.k === 'terrace').pts[1]);
    await page.mouse.move(...C(...h));
    await page.mouse.down();
    await page.mouse.move(...C(h[0] + 3, h[1] - 1));
    await page.mouse.move(...C(h[0] + 5, h[1] - 2));
    await page.mouse.up();
    const t1 = await at(4);
    if (t1 <= t0) r.problems.push(`dragging a terrace handle outward did not grow it (${t0} → ${t1} squares)`);
    await q(() => {
      $('#obe').value = '15';
      $('#obe').dispatchEvent(new Event('change'));
    });
    if (
      !(await q(() => {
        const o = OB.find(o => o.k === 'terrace');
        return o.cells.length > 0 && o.cells.every(i => S.e[i] === 6);
      }))
    )
      r.problems.push('changing the terrace height to 15 ft in the panel did not set every terrace square to it');
    await page.mouse.click(...C(24.5, 14.5));
    const n0 = await q(() => (OSEL && obById(OSEL).k === 'flight' ? obById(OSEL).nodes[0] : null));
    if (!n0) r.problems.push('clicking the flight did not select it');
    else {
      const s0 = await q(() => ST.length);
      await page.mouse.move(...C(n0[0] + 0.5, n0[1] + 0.5));
      await page.mouse.down();
      await page.mouse.move(...C(n0[0] - 2.5, n0[1] + 0.5));
      await page.mouse.move(...C(n0[0] - 3.5, n0[1] + 0.5));
      await page.mouse.up();
      const s1 = await q(() => ST.length);
      if (s1 <= s0) r.problems.push(`dragging the flight's end did not lengthen it (${s0} → ${s1} squares)`);
    }
    await page.mouse.click(...C(10, 22));
    await page.keyboard.press('Delete');
    if ((await roads()) !== 0) r.problems.push('deleting the road left road squares');
    const o = await q(async () => {
      $('#un').click();
      const a = OB.map(o => o.k).join();
      const txt = await dump();
      OB = [];
      await undump(txt);
      return {a, b: OB.map(o => o.k).join()};
    });
    if (o.a !== 'road,terrace,flight') r.problems.push(`undo left: ${o.a}`);
    if (o.b !== o.a) r.problems.push(`save and load kept: ${o.b}`);
    if ((await roads()) < 50) r.problems.push('road squares missing after undo and load');
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Generated roads (a hill town): each road the scene laid is a shape; laying them again changes nothing; dragging a handle
// of a street with the mouse re-lays it from its points (stairs where it crosses a terrace edge) and puts back the ground
// it left; undo brings the generated street back exactly.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Generated roads (mouse)', seed: 3, problems: [], ms: 0};
  try {
    const q = (f, a) => page.evaluate(f, a);
    const sig = () =>
      q(() => {
        let h = 0;
        for (const k of ['e', 't', 'c', 'l', 'r', 'f', 'b']) for (let i = 0; i < W * H; i++) h = (h * 31 + S[k][i]) | 0;
        return h + '/' + PR.length + '/' + JSON.stringify(ST.map(s => [s.x, s.y, s.d, s.k || '']).sort());
      });
    const info = await q(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 3;
      runScene('htown');
      fit();
      inval = 2;
      paint();
      und = [];
      red = [];
      const roads = OB.filter(o => o.k === 'road' && o.g && o.fz),
        o = roads.filter(o => o.w === 3).sort((a, b) => b.cells.length - a.cells.length)[0];
      return {
        n: roads.length,
        all: OB.length,
        id: o && o.id,
        pt: o && o.pts[o.pts.length >> 1],
        z: view.z,
        vx: view.x,
        vy: view.y
      };
    });
    if (info.n < 6 || info.n !== info.all)
      r.problems.push(`hill town recorded ${info.n} generated roads of ${info.all} shapes`);
    const s0 = await sig();
    await q(() => {
      obRebuild(OB[0]);
    });
    if ((await sig()) !== s0) r.problems.push('laying the generated roads again changed the map');
    const b = await page.locator('#cv').boundingBox(),
      C = (x, y) => [b.x + info.vx + x * info.z, b.y + info.vy + y * info.z];
    await q(() => setTool('oedit'));
    await page.mouse.click(...C(...info.pt));
    if ((await q(() => OSEL)) !== info.id) r.problems.push('clicking the street did not select it');
    const old = await q(id => obById(id).cells.filter(i => S.c[i] & 32), info.id);
    await page.mouse.move(...C(...info.pt));
    await page.mouse.down();
    for (let t = 1; t <= 8; t++) await page.mouse.move(...C(info.pt[0] + t * 0.6, info.pt[1] + t * 0.5));
    await page.mouse.up();
    await page.waitForTimeout(80);
    const e = await q(
      ([id, old]) => {
        const o = obById(id),
          K = new Set(o.cells),
          M = new Map(ST.map(s => [s.y * W + s.x, s]));
        let bad = 0;
        for (const s of ST) {
          if (s.k) continue;
          const X = s.x - SDX[s.d],
            Y = s.y - SDY[s.d];
          if (X < 0 || Y < 0 || X >= W || Y >= H || M.has(Y * W + X)) continue;
          const d = S.e[s.y * W + s.x] - S.e[Y * W + X];
          if (d < -1 || d > 2) bad++;
        }
        return {
          fz: !!o.fz,
          g: o.g,
          road: o.cells.filter(i => S.c[i] & 32).length,
          left: old.filter(i => !K.has(i) && !(S.c[i] & 32)).length,
          bad
        };
      },
      [info.id, old]
    );
    if (e.fz || e.g) r.problems.push('the edited street is still a generated one');
    if (e.road < 40) r.problems.push(`the edited street covers ${e.road} road squares`);
    if (e.left < 5) r.problems.push(`only ${e.left} squares of the street's old line went back to ground`);
    if (e.bad) r.problems.push(`${e.bad} stair squares with a foot off the ground after the edit`);
    await q(() => $('#un').click());
    if ((await sig()) !== s0) r.problems.push('undo did not bring back the generated street exactly');
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Invert heights (a hill town): every stair still leads from ground level with its foot onto higher ground, retaining
// walls stand on the high side, and inverting twice gives the same heights back. Also draws the Every square overlay.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Invert heights', seed: 3, problems: [], ms: 0};
  try {
    const o = await page.evaluate(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 3;
      runScene('htown');
      const bad = () => {
        const M = new Map(ST.map(s => [s.y * W + s.x, s]));
        let n = 0;
        for (const s of ST) {
          if (s.k) continue;
          const e0 = S.e[s.y * W + s.x];
          for (const [sg, lo, hi] of [
            [-1, -1, 2],
            [1, -1, 9]
          ]) {
            const X = s.x + sg * SDX[s.d],
              Y = s.y + sg * SDY[s.d];
            if (X < 0 || Y < 0 || X >= W || Y >= H || M.has(Y * W + X)) continue;
            const d = sg < 0 ? e0 - S.e[Y * W + X] : S.e[Y * W + X] - e0;
            if (d < lo || d > hi) n++;
          }
        }
        return n;
      };
      const walls = () => {
        let n = 0;
        for (let i = 0; i < W * H; i++) {
          if (!(S.c[i] & 64)) continue;
          const x = i % W,
            y = (i / W) | 0;
          if (
            !D.some(([dx, dy]) => {
              const X = x + dx,
                Y = y + dy;
              return X >= 0 && Y >= 0 && X < W && Y < H && S.e[i] - S.e[Y * W + X] >= CLF;
            })
          )
            n++;
        }
        return n;
      };
      const e0 = S.e.slice(),
        w0 = walls();
      $('#inv').click();
      const b1 = bad(),
        w1 = walls();
      $('#gmo').value = 's';
      inval = 2;
      render();
      paint();
      $('#gmo').value = 'off';
      $('#inv').click();
      let diff = 0;
      for (let i = 0; i < W * H; i++) if (S.e[i] !== e0[i]) diff++;
      return {b1, w0, w1, diff};
    });
    if (o.b1) r.problems.push(`${o.b1} stair squares don't meet the ground after inverting`);
    if (o.w1 > o.w0 + 3)
      r.problems.push(`${o.w1} retaining wall squares with no drop beside them after inverting (${o.w0} before)`);
    if (o.diff) r.problems.push(`inverting twice changed ${o.diff} squares`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// One sun: flat ground is the reference, a face turned to the sun is lighter than one turned away, a lower sun widens
// that gap, and an overcast day (Sun strength 0) has no sunny sides and no cast shadows.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'One sun', seed: '', problems: [], ms: 0};
  try {
    const o = await page.evaluate(() => {
      const set = (lk, csl) => {
          $('#lk').value = lk;
          $('#csl').value = csl;
        },
        gap = () => {
          const s = sun();
          return faceLight(s.lx, s.ly) - faceLight(-s.lx, -s.ly);
        };
      set(0.6, 0.5);
      const s = sun(),
        flat = sunShade(0, 0, 1),
        g1 = gap(),
        up = slopeLight(-s.lx, -s.ly),
        dn = slopeLight(s.lx, s.ly);
      set(0.6, 1);
      const g2 = gap();
      set(0, 0.5);
      const g0 = gap(),
        cf0 = sun().cf;
      set(0.6, 0.5);
      return {flat, g1, g2, g0, cf0, up, dn};
    });
    if (Math.abs(o.flat) > 1e-9) r.problems.push(`flat ground shade ${o.flat}, expected 0`);
    if (!(o.g1 > 0.3)) r.problems.push(`sunny and shaded faces differ by ${o.g1.toFixed(3)}`);
    if (!(o.g2 > o.g1)) r.problems.push(`a lower sun did not widen the gap (${o.g1.toFixed(3)} → ${o.g2.toFixed(3)})`);
    if (Math.abs(o.g0) > 1e-9 || o.cf0 !== 0)
      r.problems.push(`overcast: faces differ by ${o.g0}, shadow factor ${o.cf0}`);
    if (!(o.up > 0 && o.dn < 0))
      r.problems.push(`slopes toward / away from the sun: ${o.up.toFixed(3)} / ${o.dn.toFixed(3)}`);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Autosave: what was on the map before the page is reloaded is there after it — editable shapes, hand-painted ground, props,
// buildings and walls — in the open tab and in the other one, with the browser's database and with the plain fallback store.
// The shapes still work afterwards (deleting a road puts the ground back), and an undo is saved too.
if (on('saves'))
  for (const store of ['database', 'fallback']) {
    const r = {scene: `Reload keeps the map (${store})`, seed: 3, problems: [], ms: 0};
    const c2 = await browser.newContext({viewport: {width: 1400, height: 900}, deviceScaleFactor: 1}),
      p2 = await c2.newPage(),
      pe = [];
    p2.on('pageerror', e => pe.push(e.message));
    if (store === 'fallback')
      await c2.addInitScript(() => {
        Object.defineProperty(window, 'indexedDB', {
          value: {
            open() {
              throw new Error('blocked');
            }
          }
        });
      });
    try {
      const url = pathToFileURL(join(root, 'dist/index.html')).href,
        open = async () => {
          await p2.waitForFunction(() => !loading);
          await p2.waitForTimeout(200);
        };
      const saved = async () => {
        await p2.waitForTimeout(500);
        await p2.waitForFunction(() => $('#svi').className === 'svi ok', null, {timeout: 5000});
      };
      // everything a map holds, in a form that can be compared
      const facts = () =>
        p2.evaluate(() => {
          const sum = a => {
            let h = 7;
            for (const v of a || []) h = (h * 31 + v + 1) | 0;
            return h;
          };
          return {
            tab: ct + ' of ' + TABS.length,
            size: W + 'x' + H,
            shapes: OB.map(
              o => o.k + (o.pts || o.nodes).length + ':' + (o.cells || []).length + ':' + (o.u ? o.u.c.length : 0)
            ).join(),
            painted: S.gm ? S.gm.reduce((a, v) => a + (v ? 1 : 0), 0) + '/' + sum(S.gm) : 'none',
            props: PR.length,
            stairs: ST.length,
            buildings: BL.length,
            ...Object.fromEntries(K.map(k => ['grid ' + k, sum(S[k])]))
          };
        });
      const same = (a, b, when) => {
        for (const k in a)
          if (a[k] !== b[k])
            r.problems.push(`${when}: ${k} was ${String(a[k]).slice(0, 80)}, is ${String(b[k]).slice(0, 80)}`);
      };
      await p2.goto(url);
      await open();
      await p2.evaluate(() => {
        $('#gsd').value = 3;
        runScene('htown');
        view.z = 20;
        view.x = -600;
        view.y = -400;
        setTool('tshape');
        $('#trr').value = '1';
        $('#bsz').value = '3';
        ctx();
        render();
      });
      const b = await p2.locator('#cv').boundingBox();
      await p2.mouse.move(b.x + 200, b.y + 200);
      await p2.mouse.down();
      for (let k = 1; k <= 30; k++) await p2.mouse.move(b.x + 200 + k * 14, b.y + 200 + k * 9);
      await p2.mouse.up();
      await saved();
      const f1 = await facts();
      if (!f1.shapes || f1.painted === 'none')
        r.problems.push(`nothing to check: shapes "${f1.shapes}", painted ${f1.painted}`);
      await p2.reload();
      await open();
      const f2 = await facts();
      same(f1, f2, 'after a reload');
      const cut = await p2.evaluate(() => {
        const o = OB.find(o => o.k === 'road');
        if (!o || !o.u) return 'no road left to edit';
        const n = OB.length,
          c0 = S.c.reduce((a, v) => a + (v & 32 ? 1 : 0), 0);
        setTool('oedit');
        OSEL = o.id;
        oeDelSel();
        const c1 = S.c.reduce((a, v) => a + (v & 32 ? 1 : 0), 0);
        return OB.length === n - 1 && c1 < c0
          ? ''
          : `deleting a road: ${n} → ${OB.length} shapes, ${c0} → ${c1} road squares`;
      });
      if (cut) r.problems.push(cut);
      await saved();
      await p2.locator('#un').click();
      await saved();
      await p2.reload();
      await open();
      same(f1, await facts(), 'after an undo and a reload');
      // a second tab in front; the first is saved from behind it
      await p2.evaluate(() => {
        newTab('second');
        $('#gsd').value = 5;
        runScene('village');
        autosave();
      });
      await saved();
      const g1 = await facts();
      await p2.reload();
      await open();
      same(g1, await facts(), 'second tab after a reload');
      await p2.evaluate(() => {
        tabSave(TABS[ct]);
        ct = 0;
        tabLoad(TABS[0]);
        tabsUI();
      });
      const f3 = await facts();
      f3.tab = f1.tab;
      same(f1, f3, 'first tab after a reload with the second in front');
    } catch (e) {
      r.problems.push('threw: ' + (e.message || e));
    }
    if (pe.length) r.problems.push('page errors: ' + [...new Set(pe)].join(' | '));
    await c2.close();
    results.push(r);
    console.log(
      `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
    );
  }

// Every tool can be reached: each group in the tool list has a button on the toolbar and a key, and both bring up that group.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Every tool has a button and a key', seed: '', problems: [], ms: 0};
  try {
    const groups = await page.evaluate(() =>
      TG.map(([id, nm, key, modes]) => ({id, nm, key, modes: modes.map(m => m[0])}))
    );
    for (const g of groups) {
      const other = g.id === 'erase' ? 'height' : 'erase',
        now = () => page.evaluate(() => [grpOf(tool), $('#tname').textContent].join());
      await page.evaluate(k => {
        document.activeElement.blur();
        setTool(TG.find(t => t[0] === k)[3][0][0]);
      }, other);
      const btn = page.locator(`#tools [data-g="${g.id}"]`);
      if ((await btn.count()) !== 1 || !(await btn.isVisible())) r.problems.push(`${g.nm}: no button on the toolbar`);
      else {
        await btn.click();
        if ((await now()) !== `${g.id},${g.nm}`) r.problems.push(`${g.nm}: its button brought up ${await now()}`);
      }
      await page.evaluate(k => {
        document.activeElement.blur();
        setTool(TG.find(t => t[0] === k)[3][0][0]);
      }, other);
      await page.keyboard.press(g.key.toLowerCase());
      if ((await now()) !== `${g.id},${g.nm}`) r.problems.push(`${g.nm}: the ${g.key} key brought up ${await now()}`);
    }
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// Every base terrain, and every add-on on fresh rolling hills, picked and added with the buttons: something changes, it can be
// kept, and nothing throws.
if (on('tools')) {
  errs.length = 0;
  const r = {scene: 'Base terrain and add-ons (mouse)', seed: 1, problems: [], ms: 0};
  try {
    await page.evaluate(() => {
      W = 60;
      H = 45;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      $('#gsd').value = 1;
      showPane('gen');
      document.querySelectorAll('#p-gen details').forEach(d => (d.open = true));
      fit();
      render();
    });
    for (const [list, btn] of [
      ['#gbase', '#gb'],
      ['#gadd', '#ga']
    ])
      for (const v of await page.evaluate(s => [...$(s).options].map(o => o.value), list)) {
        if (list === '#gadd') {
          await page.evaluate(() => {
            S = mk(W, H);
            PR = [];
            GEN = genCopy(null);
            $('#gbase').value = 'hills';
            $('#gb').click();
            pvEnd(true);
          });
          await page.waitForTimeout(30);
        }
        const mark = () =>
            page.evaluate(() => {
              let h = PR.length;
              for (const k of K) for (const v of S[k]) h = (h * 31 + v) | 0;
              return h;
            }),
          n0 = errs.length,
          m0 = await mark();
        await page.locator(list).evaluate((el, v) => {
          el.value = v;
          el.dispatchEvent(new Event('change', {bubbles: true}));
        }, v);
        await page.locator(btn).evaluate(el => el.click());
        await page.waitForTimeout(60);
        const bar = await page.evaluate(() => !$('#pvb').hidden);
        if (errs.length > n0) r.problems.push(`${v}: ${errs[errs.length - 1]}`);
        if (!bar) r.problems.push(`${v}: no Keep / Cancel bar`);
        if (v !== 'flat' && (await mark()) === m0) r.problems.push(`${v}: nothing changed`);
        await page.evaluate(() => pvEnd(true));
        if (v === 'prp') {
          const n = await page.evaluate(() => PR.filter(p => p.t === 't').length);
          if (n < 20) r.problems.push(`Trees & boulders planted ${n} trees`);
        }
      }
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

// The quick ways of drawing give the same picture as the slow one. Ground painted bit by bit behind a draft (what a scene, a
// slider or an edit on screen does), also when edits and an undo interrupt it, against the same ground painted in one go;
// and shadows brought up to date only round an edit against shadows cast afresh.
if (on('ground')) {
  errs.length = 0;
  const r = {scene: 'Background ground and partial shadows', seed: '', problems: [], ms: 0};
  try {
    await page.evaluate(() => {
      W = 48;
      H = 36;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      reg = null;
      rmask = null;
      und = [];
      red = [];
      window.tIdle = async () => {
        for (let k = 0; k < 900 && (raf || groundBusy()); k++) await new Promise(q => setTimeout(q, 20));
        if (raf || groundBusy()) throw new Error('the ground was never finished');
      };
      window.tGround = () => {
        const c = groundImg.m.get(String(gpMain())).c;
        return c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      };
      window.tSame = () => {
        const a = tGround();
        groundImg.m.clear();
        inval = 2;
        paint();
        const b = tGround();
        let n = 0,
          m = 0;
        for (let i = 0; i < a.length; i++) {
          const d = Math.abs(a[i] - b[i]);
          if (d) {
            n++;
            m = Math.max(m, d);
          }
        }
        return {n, m};
      };
    });
    const check = async (what, setup, lim = 0) => {
      const o = await page.evaluate(async f => {
        await tIdle();
        await (0, eval)(`(${f})`)();
        await new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q)));
        const busy = groundBusy();
        await tIdle();
        return {busy, ...tSame()};
      }, String(setup));
      if (!o.busy) r.problems.push(`${what}: was not painted in the background, so nothing was tested`);
      if (o.m > lim) r.problems.push(`${what}: ${o.n} values differ, by up to ${o.m}`);
    };
    await check('a new scene', () => {
      $('#gsd').value = 3;
      runScene('htown');
    });
    await check('a castle with smooth walls', () => {
      $('#gsd').value = 2;
      runScene('castle');
    });
    await check('the sun turned', () => {
      $('#la').value = 130;
      render();
    });
    await check('ink turned down', () => {
      $('#ink').value = 0.3;
      render();
    });
    // (edits: a ground field that moves by less than a set limit isn't repainted, so a faint difference in shading is allowed)
    await check(
      'a stroke, then an undo and another stroke while it is painted',
      async () => {
        const wait = t => new Promise(q => setTimeout(q, t)),
          go = async (x, y, v) => {
            push();
            PAINT = true;
            for (let k = 0; k < 5; k++) {
              for (let j = 0; j < 3; j++) S.e[(y + j) * W + x + k] += v;
              renderRect(x, y, x + k, y + 2);
              await new Promise(q => requestAnimationFrame(() => setTimeout(q, 0)));
            }
            PAINT = false;
            render();
          };
        $('#gsd').value = 4;
        runScene('canyon');
        await wait(300);
        await go(10, 12, 2);
        await wait(250);
        await go(30, 24, 1);
        await wait(250);
        $('#un').click();
        await wait(200);
        await go(38, 6, -2);
      },
      14
    );
    await page.evaluate(() => {
      $('#la').value = $('#la').defaultValue;
      $('#ink').value = $('#ink').defaultValue;
    });
    const at = await page.evaluate(() => {
      $('#gsd').value = 6;
      runScene('ford');
      raf = 1;
      try {
        LIVE = true;
        paint();
        LIVE = false;
        const mid = groundBusy();
        inval = 2;
        paint();
        return {mid, end: groundBusy(), ...tSame()};
      } finally {
        LIVE = false;
        raf = 0;
      }
    });
    if (!at.mid || at.end || at.n)
      r.problems.push(
        `drawing for an export while the ground is unfinished: busy ${at.mid} → ${at.end}, ${at.n} values differ`
      );
    const sh = await page.evaluate(() => {
      W = 80;
      H = 60;
      S = mk(W, H);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      const out = [];
      let q = 7;
      const R = () => (q = (q * 16807) % 2147483647) / 2147483647,
        cast = () => {
          const w = woSwap(),
            LA = (+$('#la').value * Math.PI) / 180;
          try {
            const v = castShadow(Math.cos(LA), Math.sin(LA), 0.5, +$('#csl').value).slice(),
              c = shadowImg();
            return [v, castShadow.ao.slice(), c.getContext('2d').getImageData(0, 0, c.width, c.height).data];
          } finally {
            if (w) woBack(w);
          }
        };
      raf = 1;
      try {
        for (const [sc, sd, la, len] of [
          ['htown', 3, 215, 0.45],
          ['cave', 2, 40, 0.9],
          ['castle', 5, 300, 0.2]
        ]) {
          $('#gsd').value = sd;
          $('#la').value = la;
          $('#csl').value = len;
          runScene(sc);
          cast();
          let part = 0;
          for (let k = 0; k < 6; k++) {
            const x = 2 + ((R() * (W - 6)) | 0),
              y = 2 + ((R() * (H - 6)) | 0);
            for (let j = 0; j < 3; j++)
              for (let i = 0; i < 3; i++) {
                const c = (y + j) * W + x + i;
                if (k === 5) S.t[c] = 4;
                else S.e[c] += k % 2 ? -2 : 3;
              }
            if (k === 4) PR.push({x, y, t: 't', s: 1.5, sd: 5});
            const a = cast(),
              bx = castShadow.box;
            if ((bx[2] - bx[0]) * (bx[3] - bx[1]) < W * H * SG * SG) part++;
            delete castShadow.k;
            delete castShadow.O;
            delete occGround.v;
            delete shadowImg.cs;
            const b = cast();
            a.forEach((A, n) => {
              let m = 0;
              for (let i = 0; i < A.length; i++) m = Math.max(m, Math.abs(A[i] - b[n][i]));
              if (m > (n === 2 ? 1 : 1e-5))
                out.push(`${sc}, edit ${k}: ${['shadows', 'occlusion', 'shadow image'][n]} off by ${m}`);
            });
          }
          if (part < 5) out.push(`${sc}: only ${part} of 6 edits were updated in part, so little was tested`);
        }
      } finally {
        raf = 0;
        for (const id of ['#la', '#csl']) $(id).value = $(id).defaultValue;
      }
      return out;
    });
    r.problems.push(...sh);
  } catch (e) {
    r.problems.push('threw: ' + (e.message || e));
  }
  if (errs.length) r.problems.push('page errors: ' + [...new Set(errs)].join(' | '));
  results.push(r);
  console.log(
    `${r.problems.length ? 'FAIL' : 'ok  '} ${r.scene}${r.problems.length ? '\n     ' + r.problems.join('\n     ') : ''}`
  );
}

await browser.close();
const failed = results.filter(r => r.problems.length),
  esc = s => String(s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[c]);
const row = r =>
  `<tr class="${r.problems.length ? 'f' : ''}"><td>${esc(r.scene)}</td><td>${r.seed}</td><td>${r.ms}</td><td>${r.problems.length ? esc(r.problems.join('\n')) : 'ok'}${r.diff !== undefined ? ` <small>${(r.diff * 100).toFixed(2)}% px</small>` : ''}</td></tr>`;
const pics = results
  .filter(r => r.mean > 0 || r.ref)
  .map(
    r =>
      `<h3>${esc(r.scene)} (${r.diff !== undefined ? (r.diff * 100).toFixed(2) + '% changed' : 'reference ' + r.ref})</h3><div class="i"><figure><img src="../ref/${r.scene}.png"><figcaption>reference</figcaption></figure><figure><img src="${r.scene}.png"><figcaption>new</figcaption></figure>${r.diff ? `<figure><img src="${r.scene}-diff.png"><figcaption>changed pixels</figcaption></figure>` : ''}</div>`
  )
  .join('');
writeFileSync(
  join(OUT, REPORT),
  `<!DOCTYPE html><meta charset="utf-8"><title>Scene tests</title><style>body{font:14px system-ui;margin:20px}table{border-collapse:collapse}td{border:1px solid #ccc;padding:3px 8px;white-space:pre-wrap;vertical-align:top}tr.f td{background:#fde8e8}.i{display:flex;gap:8px}figure{margin:0}img{width:420px}</style>
<h1>Scene tests: ${failed.length ? failed.length + ' failing' : 'all passing'}</h1><p>${results.length} checks, seeds ${SEEDS.join(', ')}, ${((Date.now() - t0) / 1000).toFixed(0)} s. Screenshot fails at ${FRAC * 100}% of pixels changing by more than ${PX}, or an average shift over ${MEAN}.</p>
<table><tr><th>Scene</th><th>Seed</th><th>ms</th><th>Result</th></tr>${[...failed, ...results.filter(r => !r.problems.length)].map(row).join('')}</table>${pics}`
);
console.log(
  `\n${failed.length ? failed.length + ' failing' : 'all passing'} — ${results.length} checks in ${((Date.now() - t0) / 1000).toFixed(0)} s. Report: tests/out/${REPORT}`
);
process.exit(failed.length ? 1 : 0);
