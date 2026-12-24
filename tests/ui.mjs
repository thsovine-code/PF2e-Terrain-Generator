// Interface tests: opens dist/index.html in headless Chromium and works it the way a person does, with the mouse, the keyboard
// and (on a phone-sized page) taps. Each group has a page of its own and they run at the same time, so this takes well under a
// minute. Maps themselves are checked by tests/run.mjs. Usage: node tests/ui.mjs [--only group,group]
import {chromium, devices} from 'playwright';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  URL_ = pathToFileURL(join(root, 'dist/index.html')).href;
const oi = process.argv.indexOf('--only'),
  ONLY = oi >= 0 ? new Set(process.argv[oi + 1].split(',')) : null;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined});
const wait = ms => new Promise(r => setTimeout(r, ms));

const GROUPS = {
  // The page opens on Generate with Pan picked, and a click or a drag on the map changes nothing but the view.
  async start({page, is}) {
    is(
      'tool and panel',
      await page.evaluate(
        () =>
          tool +
          ',' +
          document.querySelector('.ptab.on').dataset.p +
          ',' +
          $('#p-gen').hidden +
          ',' +
          $('#p-tool').hidden
      ),
      'pan,gen,false,true'
    );
    const b = await page.locator('#cv').boundingBox(),
      f = () =>
        page.evaluate(() =>
          JSON.stringify([und.length, S.e.reduce((a, v) => a + v, 0), S.l.reduce((a, v) => a + v, 0)])
        ),
      v = () => page.evaluate(() => view.x + ',' + view.y);
    const f0 = await f(),
      v0 = await v(),
      x = b.x + 300,
      y = b.y + 300;
    await page.mouse.click(x, y);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 40, {steps: 5});
    is('cursor while dragging', await page.evaluate(() => cv.style.cursor), 'grabbing');
    await page.mouse.up();
    is('map after a click and a drag', await f(), f0);
    is('the view moved', v0 !== (await v()), true);
    is('cursor after', await page.evaluate(() => cv.style.cursor), 'grab');
    await page.keyboard.press('h');
    is('a tool key still opens the tool', await page.evaluate(() => tool + ',' + $('#p-tool').hidden), 'elev,false');
  },

  // Scenes: the gallery shows every scene in its group with a picture; layouts have a picture, a name and a line each; picking
  // one makes that map. The picture doesn't depend on what was drawn before it, and is what the page itself would draw (on the
  // same kind of canvas: init has the page use off-screen ones, as a worker must).
  gallery: {
    init: () => {
      const o = document.createElement.bind(document);
      document.createElement = (t, ...a) => (t === 'canvas' ? new OffscreenCanvas(1, 1) : o(t, ...a));
    },
    async run({page, is, ok}) {
      await page.evaluate(() => {
        GPIC.w = 40;
        GPIC.h = 30;
      }); // smaller pictures, for speed
      await page.focus('#gbr');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.gcard');
      is(
        'cards and scenes',
        await page.evaluate(
          () => document.querySelectorAll('.gcard').length + ',' + document.querySelectorAll('#galg h3').length
        ),
        await page.evaluate(() => $('#gsn').options.length + ',' + $('#gsn').querySelectorAll('optgroup').length)
      );
      await page.waitForFunction(
        () => {
          const v = [...document.querySelectorAll('#galg img')].filter(i => {
            const r = i.getBoundingClientRect();
            return r.bottom < innerHeight * 0.8;
          });
          return v.length > 5 && v.every(i => i.complete && i.naturalWidth === GPIC.w * GPIC.z);
        },
        null,
        {timeout: 40000}
      );
      ok('the open map is untouched', await page.evaluate(() => !und.length && ONMAP === null && !PR.length));
      // focus stays inside, Escape closes and gives it back
      for (let k = 0; k < 3; k++) await page.keyboard.press('Shift+Tab');
      ok('focus stays in the dialog', await page.evaluate(() => $('#gal').contains(document.activeElement)));
      await page.keyboard.press('h');
      is('shortcuts rest while it is open', await page.evaluate(() => tool), 'pan');
      await page.keyboard.press('Escape');
      is(
        'Escape',
        await page.evaluate(() => $('#gal').hidden + ',' + document.activeElement.id + ',' + PIC.W.length),
        'true,gbr,0'
      );
      // same picture whatever came before; same as drawing it here
      const r = await page.evaluate(async () => {
        const one = async list => {
          PIC.u = {};
          PIC.b = {};
          PIC.q = [...list];
          picNext();
          while (list.some(n => !PIC.b[n])) await new Promise(r => setTimeout(r, 50));
          picStop();
          return Promise.all(list.map(async n => [...new Uint8Array(await PIC.b[n].arrayBuffer())].join()));
        };
        Object.defineProperty(navigator, 'hardwareConcurrency', {value: 1, configurable: true});
        const A = ['frozen:lake', 'chasm:one', 'camp:ring'].map(
            (n, i) => n.split(':')[0] + ':' + LAYOUTS[n.split(':')[0]][0]
          ),
          a = await one(A),
          b = await one(A.slice().reverse());
        b.reverse();
        const [k, l] = A[2].split(':'),
          s = snap(),
          sd = $('#gsd').value;
        W = GPIC.w;
        H = GPIC.h;
        S = mk(W, H);
        $('#gsd').value = GPIC.sd;
        const g = $('#gpu').checked;
        $('#gpu').checked = false;
        runScene(k, {lay: {[k]: l}});
        const c = new OffscreenCanvas(W * GPIC.z, H * GPIC.z);
        inval = 2;
        draw(c.getContext('2d'), GPIC.z, 0, 0, 0, 0, W, H, {
          on: false,
          op: 0,
          col: '#000',
          w: 1,
          gm: 'off',
          gp: GPIC.z + 1
        });
        const here = [
          ...new Uint8Array(await (await c.convertToBlob({type: 'image/webp', quality: 0.8})).arrayBuffer())
        ].join();
        $('#gpu').checked = g;
        $('#gsd').value = sd;
        loadSnap(s);
        und.length = 0;
        return {order: a.map((v, i) => v === b[i]).join(), here: here === a[2]};
      });
      is('pictures in another order', r.order, 'true,true,true');
      is('picture drawn by the page itself', r.here, true);
      // layouts of the castle, picked with the mouse; Keep; the lists show it, and an undo and redo keep it
      await page.click('#gbr');
      await page.locator('.glay[aria-label^="Castle"]').click();
      is('title', await page.textContent('#galh'), 'Castle');
      is(
        'layout cards',
        await page.evaluate(() =>
          [...document.querySelectorAll('.gcard')]
            .map(c => c.querySelector('b').textContent + (c.querySelector('span').textContent.length > 20 ? '' : '!'))
            .join()
        ),
        await page.evaluate(() => LAYOUTS.castle.map(l => LNOTE.castle[l][0]).join())
      );
      await page.click('#galb');
      is(
        'back',
        await page.evaluate(() => $('#galh').textContent + ',' + document.activeElement.getAttribute('aria-label')),
        'Scenes,Castle: 6 layouts'
      );
      await page.keyboard.press('Enter');
      await page.locator('.gcard', {hasText: 'Two wards'}).click();
      is(
        'picked',
        await page.evaluate(() =>
          [$('#gsn').value, $('#glo').value, ONMAP.l[0].split('.')[0], $('#pvb').hidden, $('#gal').hidden].join()
        ),
        'castle,wards,wards,false,true'
      );
      await page.click('#pvk');
      ok('on the map', (await page.textContent('#onmap')).includes('Castle – Two wards'));
      // the picture list survives a reload
      await wait(600);
      await page.reload();
      await page.waitForFunction(() => typeof PIC === 'object' && typeof TABS === 'object');
      await wait(600);
      is('lists after a reload', await page.evaluate(() => $('#gsn').value + ',' + $('#glo').value), 'castle,wards');
      is(
        'kept pictures',
        await page.evaluate(async () => {
          await picLoad();
          return Object.keys(PIC.u).length > 0;
        }),
        true
      );
    }
  },

  // Layout lists: a picked layout is used whatever the seed, also for each part of a combination; "Any" lets the seed pick.
  async layouts({page, is}) {
    const bad = await page.evaluate(() => {
      const B = [];
      W = 60;
      H = 45;
      autosave = () => {};
      for (const [k, sd] of [
        ['htown', 1],
        ['ford', 2],
        ['fort', 3],
        ['cave', 4]
      ])
        for (const l of LAYOUTS[k].slice(0, 3)) {
          S = mk(W, H);
          PR = [];
          ST = [];
          BL = [];
          OB = [];
          GEN = genCopy(null);
          $('#gsd').value = sd;
          runScene(k, {lay: {[k]: l}});
          if (ONMAP.l[0].split('.')[0] !== l) B.push(`${k} ${l}: got ${ONMAP.l[0]}`);
        }
      for (const m of ['s', 'b']) {
        const a = 'forest',
          b = 'grave',
          pk = [LAYOUTS[a][1], LAYOUTS[b][2]];
        W = 80;
        H = 60;
        S = mk(W, H);
        GEN = genCopy(null);
        $('#gsd').value = 3;
        runCombo(a, b, m, comboOp(), '', pk);
        const g = ONMAP.l.map(x => x.split('.')[0]).join();
        if (g !== pk.join()) B.push(`combined ${m}: got ${g}, picked ${pk}`);
      }
      return B;
    });
    is('picked layouts', bad.join('; '), '');
    await page.selectOption('#gsn', 'town');
    await page.selectOption('#glo', {index: 2});
    await page.click('#gaddb');
    is(
      'second list',
      await page.evaluate(() => !$('#glo2').closest('[hidden]') && $('#glo2').options.length > 3),
      true
    );
    await page.click('#gx2');
    const want = await page.evaluate(() => $('#glo').value);
    await page.click('#rnd');
    is(
      'the dice keeps the picked layout',
      await page.evaluate(() => ONMAP.l[0].split('.')[0] + ',' + $('#glo').value),
      want + ',' + want
    );
    await page.click('#pvc');
    await page.selectOption('#gsn', 'swamp');
    is(
      'another scene starts at Any',
      await page.evaluate(() => $('#glo').value + '|' + $('#glo').options[0].textContent),
      '|Any (the seed picks)'
    );
    // a layout that has no room says so
    await page.evaluate(() => resizeMap(40, 30, 0, 0));
    await page.selectOption('#gsn', 'town');
    await page.selectOption('#glo', 'gate');
    await page.click('#gs');
    is('no room', await page.textContent('#msg'), '“Castle town” doesn’t fit here, so this is “Market town”.');
  },

  // Copy, cut, turn and paste carry whole buildings (editable), shapes, castle walls and hand-painted ground; paste is one undo step.
  async paste({page, is, ok}) {
    const r = await page.evaluate(() => {
      autosave = () => {};
      const o = {},
        J = v => JSON.stringify(v, (k, x) => (x && x.buffer ? [...x] : typeof x === 'number' ? +x.toFixed(6) + 0 : x)),
        state = () => {
          const s = snap();
          delete s.rg;
          return J(s);
        };
      const blank = (w, h) => {
        W = w;
        H = h;
        S = mk(w, h);
        PR = [];
        ST = [];
        BL = [];
        OB = [];
        GEN = genCopy(null);
        reg = null;
        rmask = null;
        und = [];
        red = [];
      };
      // a scene copied whole, pasted on an empty map, is the same map; four quarter turns or two flips change nothing
      const all = () => {
          reg = [0, 0, W - 1, H - 1];
          rmask = null;
          copyReg(false);
        },
        tidy = C => {
          const c = JSON.parse(J(C)),
            by = (a, b) => a[1] - b[1] || a[0] - b[0],
            T = Math.PI * 2,
            st = q => {
              for (const k of ['a', 'a0', 'a1'])
                if (q[k] !== undefined) q[k] = Math.round((((q[k] % T) + T) % T) * 100) % 628;
              for (const k of ['x', 'y', 'x1', 'y1', 'px', 'py']) if (q[k] !== undefined) q[k] = +q[k].toFixed(3);
            };
          for (const u of [c, ...c.bl.map(b => b.u)]) {
            u.hw.sort(by);
            u.vw.sort(by);
          }
          for (const u of [c, ...c.bl.map(b => b.u), ...c.ob.flatMap(q => [q.u, q.fz])])
            if (u) {
              (u.pr || []).forEach(st);
              (u.st || []).forEach(st);
            }
          c.bl.forEach(b => delete b.door);
          return JSON.stringify(c, (k, v) =>
            v && typeof v === 'object' && !Array.isArray(v)
              ? Object.fromEntries(Object.entries(v).sort((p, q) => (p[0] < q[0] ? -1 : 1)))
              : v
          );
        };
      o.trips = [];
      for (const [nm, sd] of [
        ['htown', 5],
        ['seafort', 2]
      ]) {
        blank(70, 52);
        $('#gsd').value = sd;
        runScene(nm);
        PR = PR.filter(q => q.x >= 0 && q.y >= 0 && q.x < W && q.y < H);
        S.gm = new Uint8Array(W * GMR * H * GMR).map((_, i) => (i % 11 ? 0 : i % 7));
        all();
        const c0 = tidy(CLIP),
          live = () => (woLive() || {Q: []}).Q.length,
          l0 = live(),
          n0 = [BL.length, OB.length, (GEN.wo || []).length].join();
        for (const [m, n] of [
          ['r', 4],
          ['h', 2],
          ['v', 2]
        ]) {
          for (let k = 0; k < n; k++) clipXf(m);
          if (tidy(CLIP) !== c0) o.trips.push(`${nm}: ${n} × ${m} changes the copy`);
        }
        const g0 = K.map(k => (k === 'l' ? '' : J(S[k]))).join(),
          p0 = J(S.gm);
        blank(70, 52);
        doPaste({x: 35.5, y: 26.5});
        if (K.map(k => (k === 'l' ? '' : J(S[k]))).join() !== g0) o.trips.push(nm + ': pasted squares differ');
        if (J(S.gm) !== p0) o.trips.push(nm + ': pasted paint differs');
        if (n0 !== [BL.length, OB.length, (GEN.wo || []).length].join())
          o.trips.push(
            `${nm}: ${n0} buildings, shapes and castle walls copied, ${[BL.length, OB.length, (GEN.wo || []).length]} pasted`
          );
        if (live() !== l0) o.trips.push(`${nm}: ${l0} smooth castle walls, ${live()} after pasting`);
        if (PR.some(q => q.bid && !BL.some(b => b.id === q.bid))) o.trips.push(nm + ': furniture without its building');
        clipXf('r');
        blank(52, 70);
        doPaste({x: 26.5, y: 35.5});
        if (live() !== l0) o.trips.push(`${nm}: ${l0} smooth castle walls, ${live()} after a turn`);
        if (l0) {
          const w = GEN.wo.length;
          clearStruct();
          if (!GEN.wo || GEN.wo.length !== w) o.trips.push('a new scene would drop pasted castle walls');
        }
      }
      // one house: copied with its roof, turned, pasted, changed in the Edit panel, deleted; then all undone
      blank(80, 60);
      $('#gsd').value = 3;
      runScene('village');
      und = [];
      const b = BL.filter(
          b =>
            b.k !== 'ruin' &&
            b.u &&
            !BL.some(q => q !== b && q.x0 <= b.x1 + 1 && q.x1 >= b.x0 - 1 && q.y0 <= b.y1 + 1 && q.y1 >= b.y0 - 1)
        ).sort((a, c) => (c.x1 - c.x0) * (c.y1 - c.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0],
        bw = b.x1 - b.x0 + 1,
        bh = b.y1 - b.y0 + 1;
      const free = (w, h) => {
        for (let y = 1; y < H - h - 1; y++)
          for (let x = 1; x < W - w - 1; x++)
            if (
              !BL.some(q => q.x0 <= x + w && q.x1 >= x - 1 && q.y0 <= y + h && q.y1 >= y - 1) &&
              !OB.some(q =>
                (q.cells || []).some(
                  i => i % W >= x - 1 && i % W <= x + w && ((i / W) | 0) >= y - 1 && ((i / W) | 0) <= y + h
                )
              )
            )
              return [x, y];
      };
      reg = [b.x0, b.y0, b.x1, b.y1];
      rmask = null;
      copyReg(false);
      clipXf('r');
      reg = null;
      const [fx, fy] = free(bh, bw),
        s0 = state(),
        n = BL.length;
      push();
      doPaste({x: fx + (CLIP.w >> 1) + 0.5, y: fy + (CLIP.h >> 1) + 0.5});
      const c = BL[BL.length - 1];
      o.house = [
        BL.length - n,
        c.id !== b.id,
        c.x0 === fx && c.y0 === fy,
        c.x1 - c.x0 + 1 === bh,
        !c.g,
        c.rt === b.rt && c.roof === b.roof,
        PR.filter(q => q.bid === c.id).length === PR.filter(q => q.bid === b.id).length
      ].join();
      o.spot = [c.x0, c.y0, c.x1, c.y1, c.id];
      o.s0 = s0;
      return o;
    });
    is('whole scenes', r.trips.join('; '), '');
    is('a turned house', r.house, '1,true,true,true,true,true,true');
    // edit it with the mouse and delete it: the ground it was pasted on comes back
    await page.evaluate(([x0, y0, x1, y1]) => {
      setTool('bedit');
      view.z = 14;
      view.x = cw / 2 - ((x0 + x1 + 1) / 2) * 14;
      view.y = ch / 2 - ((y0 + y1 + 1) / 2) * 14;
      render();
    }, r.spot);
    const b = await page.locator('#cv').boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    is('a click picks the pasted house', await page.evaluate(() => BSEL), r.spot[4]);
    // every dropdown of its Edit panel changes it, as one undo step each
    const e = await page.evaluate(() => {
      const B = [];
      let n = 0;
      for (const [q, f] of [
        ['bdk', 'k'],
        ['bdr', 'rooms'],
        ['bdd', 'door'],
        ['bdm', 'mat'],
        ['bdfl', 'fl'],
        ['bdfu', 'fu'],
        ['bdrt', 'rt']
      ]) {
        const s = $('#' + q),
          u = und.length,
          id = BSEL,
          v = [...s.options].map(o => o.value).find(v => v && v !== s.value);
        if (v === undefined) continue;
        s.value = v;
        s.dispatchEvent(new Event('change', {bubbles: true}));
        n++;
        const b = BL.find(b => b.id === id);
        if (und.length !== u + 1 || !b || String(b[f]) !== v) B.push(q);
      }
      return (n > 4) + ',' + B;
    });
    const after = await page.evaluate(() => {
      const n = BL.length;
      bDel();
      const o = BL.length - n;
      while (und.length) $('#un').click();
      const s = snap();
      delete s.rg;
      return {
        del: o,
        s: JSON.stringify(s, (k, x) => (x && x.buffer ? [...x] : typeof x === 'number' ? +x.toFixed(6) + 0 : x))
      };
    });
    is('edit', e, 'true,');
    is('delete', after.del, -1);
    ok('undo brings everything back', after.s === r.s0);
    // cutting through a building and a road leaves plain walls and a shorter road; a flight cut in two is no longer a flight
    const c = await page.evaluate(() => {
      const o = [];
      $('#gsd').value = 3;
      W = 80;
      H = 60;
      S = mk(80, 60);
      PR = [];
      ST = [];
      BL = [];
      OB = [];
      GEN = genCopy(null);
      runScene('htown');
      und = [];
      const b = BL.find(b => b.x1 - b.x0 > 3),
        rd = OB.filter(q => q.k === 'road').sort((a, c) => c.cells.length - a.cells.length)[0],
        n = rd.cells.length,
        id = rd.id,
        bn = BL.length;
      reg = [b.x0, b.y0, b.x0 + 1, b.y1];
      rmask = null;
      copyReg(true);
      if (BL.includes(b) || BL.length !== bn - 1) o.push('half a building is still a building');
      if (PR.some(q => q.bid === b.id)) o.push('its furniture still belongs to it');
      if (CLIP.bl.length) o.push('half a building was copied as one');
      const i = rd.cells[n >> 1],
        x = i % W,
        y = (i / W) | 0;
      reg = [x - 2, y - 2, x + 2, y + 2];
      const other = BL.length;
      copyReg(true);
      const q = OB.find(q => q.id === id);
      if (!q) o.push('the road is gone');
      else {
        if (q.cells.length >= n) o.push('the road kept its cut squares');
        if (q.cells.includes(i)) o.push('cut square still in the road');
        setTool('oedit');
        OSEL = id;
        oeDelSel();
        if (OB.some(q => q.id === id)) o.push('the shortened road can’t be deleted');
      }
      while (und.length) $('#un').click();
      if (!BL.some(q => q.id === b.id)) o.push('undo did not bring the building back');
      setTool('pan');
      return o;
    });
    is('cutting through things', c.join('; '), '');
  },

  // Buildings by hand: drag one out, move it, drag a corner, set its roof; each is one undo step. Clearing what was generated
  // leaves it whole.
  async buildings({page, is, ok}) {
    const facts = () =>
      page.evaluate(() => {
        const b = BL[0];
        if (!b) return 'none';
        let f = 0;
        for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) f += S.f[y * W + x] ? 1 : 0;
        return [b.x0, b.y0, b.x1, b.y1].join() + ' floor ' + f + ' walls ' + (S.hw.some(v => v) && S.vw.some(v => v));
      });
    // a new building's shape is random: always the same one here, a plain rectangle
    await page.evaluate(() => {
      let n = 0;
      Math.random = () => (n = (n * 9301 + 49297) % 233280) / 233280;
      setTool('bdraw');
      $('#bkind').value = 'house';
      view.z = 14;
      view.x = 20;
      view.y = 20;
      render();
    });
    const c = await page.locator('#cv').boundingBox(),
      C = (x, y) => [c.x + 20 + x * 14, c.y + 20 + y * 14];
    const drag = async (a, b) => {
      await page.mouse.move(...C(...a));
      await page.mouse.down();
      await page.mouse.move(...C(...b), {steps: 5});
      await page.mouse.up();
    };
    await drag([5.5, 5.5], [14.5, 12.5]);
    const f0 = await facts();
    is('drawn', f0, '5,5,14,12 floor 80 walls true');
    is(
      'picked, one step',
      await page.evaluate(() => (BSEL === BL[0].id) + ',' + und.length + ',' + tool),
      'true,1,bedit'
    );
    await drag([9.5, 9.5], [15.5, 10.5]);
    is('moved', await facts(), '11,6,20,13 floor 80 walls true');
    await drag([21, 14], [23, 15]);
    is('made bigger', await facts(), '11,6,22,14 floor 108 walls true');
    is(
      'its roof',
      await page.evaluate(() => {
        $('#rfm').value = 'n';
        const u = und.length;
        $('#bdro').checked = true;
        $('#bdro').dispatchEvent(new Event('change'));
        const v = $('#rfm').value + BL[0].roof + (und.length - u);
        $('#un').click();
        return v + ' ' + $('#rfm').value + (BL[0].roof || 0);
      }),
      'p11 n0'
    );
    await page.click('#un');
    await page.click('#un');
    is('undone', await facts(), f0);
    await page.evaluate(() => {
      $('#gsd').value = 3;
      runScene('forest');
    });
    is('with a forest round it', await facts(), f0);
    await page.click('.ptab[data-p=gen]');
    await page.click('#clr');
    is('after clearing what was generated', await facts(), f0);
    is('the forest is gone', await page.evaluate(() => PR.some(p => p.g)), false);
  },

  // Resize: nine places to keep the map at, a line that says what will happen, and nothing lost: growing and going back gives the
  // same map; cropping keeps what fits.
  async resize({page, is, ok}) {
    await page.click('.ptab[data-p=map]');
    is('line at first', await page.textContent('#rzn'), 'The map is 80 × 60 squares.');
    await page.evaluate(() => {
      $('#gsd').value = 5;
      runScene('castle');
      PR = PR.filter(q => q.x >= 0 && q.y >= 0 && q.x < W && q.y < H);
      S.gm = new Uint8Array(W * GMR * H * GMR).map((_, i) => (i % 9 ? 0 : i % 7));
      und = [];
      GMV++;
    });
    const st = () =>
        page.evaluate(() => {
          const s = snap();
          delete s.rg;
          return JSON.stringify(s, (k, x) => (x && x.buffer ? [...x] : typeof x === 'number' ? +x.toFixed(6) + 0 : x));
        }),
      s0 = await st();
    await page.fill('#gw', '95');
    await page.fill('#gh', '71');
    is(
      'middle',
      await page.textContent('#rzn'),
      'Adds squares: 7 at the left, 8 at the right, 5 at the top and 6 at the bottom. You can undo it.'
    );
    await page.click('#rza input[aria-label="Bottom right"]');
    is(
      'bottom right',
      await page.textContent('#rzn'),
      'Adds squares: 15 at the left and 11 at the top. You can undo it.'
    );
    const n = () => page.evaluate(() => [W, H, BL.length, OB.length, GEN.wo.length, woLive().Q.length].join()),
      n0 = await n();
    await page.click('#rsz');
    is('grown', await n(), n0.replace('80,60', '95,71'));
    is(
      'fields and line',
      await page.evaluate(() => $('#gw').value + ',' + $('#gh').value + ',' + $('#rzn').textContent),
      '95,71,The map is 95 × 71 squares.'
    );
    is(
      'squares moved',
      await page.evaluate(() => [...S.t.slice(0, 95 * 11)].every(v => v === 0) && S.t.some(v => v)),
      true
    );
    await page.fill('#gw', '80');
    await page.fill('#gh', '60');
    is(
      'line for cutting',
      await page.textContent('#rzn'),
      'Cuts off squares: 15 at the left and 11 at the top. You can undo it.'
    );
    await page.click('#rsz');
    ok('back to the same map', (await st()) === s0);
    await page.fill('#gw', '50');
    await page.click('#rza input[aria-label="Left"]');
    await page.click('#rsz');
    const cr = await page.evaluate(() => {
      const B = [];
      if (W !== 50 || H !== 60) B.push('size ' + W + 'x' + H);
      if (BL.some(b => b.x1 >= W || b.x0 < 0)) B.push('a building off the map');
      if (OB.some(o => o.cells.some(i => i < 0 || i >= W * H))) B.push('a shape off the map');
      if (GEN.wo && GEN.wo.some(p => p.c.some(i => i >= W * H))) B.push('a castle wall off the map');
      if (GEN.wo && GEN.wo.length && (woLive() || {Q: []}).Q.length !== GEN.wo.length)
        B.push('castle walls out of place');
      return B;
    });
    is('cropped', cr.join('; '), '');
    await page.evaluate(() => {
      while (und.length) $('#un').click();
    });
    ok('undo', (await st()) === s0);
    // a road dragged out by hand can still be deleted after a resize, and the ground under it comes back
    is(
      'shapes stay editable',
      await page.evaluate(() => {
        W = 40;
        H = 30;
        S = mk(40, 30);
        PR = [];
        ST = [];
        BL = [];
        OB = [];
        GEN = genCopy(null);
        $('#gsd').value = 3;
        runScene('hvillage');
        const k = OB.findIndex(o => o.k === 'road'),
          n = OB.length;
        resizeMap(60, 50, 0.5, 0.5);
        if (OB.length !== n) return 'shapes lost';
        const o = OB[k],
          i = o.cells[0],
          j = o.u.c.indexOf(i),
          t = o.u.c.length ? o.u.t[j] : null;
        setTool('oedit');
        OSEL = o.id;
        oeDelSel();
        return OB.length === n - 1 && (j < 0 || S.t[i] === t) ? 'yes' : 'no';
      }),
      'yes'
    );
  },

  // Undo also covers the look: a control, a slider, a preset, and the look a kept scene brought; closed maps can be reopened.
  async history({page, is, ok}) {
    const L = () => page.evaluate(() => [$('#thm').value, $('#tod').value, $('#sty').value, $('#ssn').value].join()),
      l0 = await L();
    await page.click('.ptab[data-p=look]');
    await page.selectOption('#thm', 'desert');
    await page.selectOption('#tod', 'n');
    is('steps', await page.evaluate(() => und.length), 2);
    await page.click('#un');
    is(
      'undo time of day',
      await page.evaluate(() => $('#tod').value + ',' + $('#thm').value),
      l0.split(',')[1] + ',desert'
    );
    await page.click('#un');
    is('undo theme', await L(), l0);
    is('theme in use', await page.evaluate(() => th.k), await page.evaluate(() => eff(TH[$('#thm').value]).k));
    await page.click('#re');
    await page.click('#re');
    is('redo', await page.evaluate(() => $('#thm').value + ',' + $('#tod').value), 'desert,n');
    await page.click('#un');
    await page.click('#un');
    await page.click('#lkT summary');
    await page.focus('#sty');
    await page.keyboard.press('ArrowRight');
    is('a key on a slider is a step', await page.evaluate(() => und.length + ',' + $('#sty').value), '1,0.05');
    await page.click('#un');
    is(
      'quick nudges of one slider are one step',
      await page.evaluate(() => {
        for (let k = 0; k < 4; k++) {
          const s = $('#sty');
          s.dispatchEvent(new Event('focusin', {bubbles: true}));
          s.stepUp();
          s.dispatchEvent(new Event('change', {bubbles: true}));
        }
        return und.length + ',' + $('#sty').value;
      }),
      '1,0.2'
    );
    await page.click('#un');
    is('undo the slider', await L(), l0);
    await page.locator('#lpre button').nth(2).click();
    ok('a preset is a step', await page.evaluate(() => und.length === 1));
    await page.click('#un');
    is('undo the preset', await L(), l0);
    await page
      .evaluate(() => {
        $('#lkG').open = true;
      })
      .catch(() => {});
    const g = await page.evaluate(() => {
      const u = und.length;
      $('#grdb').click();
      const r = und.length - u;
      $('#grdb').click();
      return r;
    });
    is('the grid button is not a step', g, 0);
    // a scene that sets the look: kept and undone; cancelled
    await page.click('.ptab[data-p=gen]');
    await page.selectOption('#gsn', 'chasm');
    await page.click('#gs');
    const l1 = await L();
    ok('the scene changed the look', l1 !== l0);
    await page.click('#pvc');
    is('cancel', await L(), l0);
    is('cancel leaves no steps', await page.evaluate(() => und.length), 0);
    await page.click('#gs');
    await page.click('#pvk');
    is('keep is one step', await page.evaluate(() => und.length), 1);
    await page.click('#un');
    is('undo a kept scene', (await L()) + (await page.evaluate(() => ',' + PR.length)), l0 + ',0');
    await page.click('#re');
    ok('redo it', (await L()) === l1 && (await page.evaluate(() => PR.length > 0)));
    // look steps don't push map steps off the list
    is(
      'forty map steps are kept',
      await page.evaluate(() => {
        und = [];
        for (let i = 0; i < 45; i++) {
          push();
          lookStep({thm: i % 2 ? 'desert' : 'meadow'});
          LKT = -1e9;
        }
        return und.filter(s => s.W).length;
      }),
      40
    );
    // closing a map: undone from the message, and from the File menu
    await page.evaluate(() => {
      und = [];
      red = [];
      push();
      S.e[5] = 7;
    });
    await page.click('#tabs button[aria-label="New map"]');
    await page.evaluate(() => switchTab(0));
    is('two maps', await page.evaluate(() => TABS.length), 2);
    await page.click('#tabs button[aria-label="Close this map"]');
    is('closed', await page.evaluate(() => TABS.length + ',' + S.e[5]), '1,0');
    await page.click('#msg button');
    is('undone', await page.evaluate(() => TABS.length + ',' + ct + ',' + S.e[5] + ',' + und.length), '2,0,7,1');
    await page.click('#tabs button[aria-label="Close this map"]');
    await page.click('#fmb');
    await page.click('#rtb');
    is(
      'reopened from File',
      await page.evaluate(() => TABS.length + ',' + S.e[5] + ',' + $('#rtR').hidden + ',' + $('#fmenu').hidden),
      '2,7,true,true'
    );
  },

  // A phone: the maps are in one menu that fits, every top-bar button is on the screen, and Explain writes the hints out.
  phone: {
    device: 'iPhone 13',
    async run({page, is, ok}) {
      const seen = await page.evaluate(() =>
        [...document.querySelectorAll('#topbar button')]
          .filter(b => b.offsetParent)
          .map(b => {
            const r = b.getBoundingClientRect();
            return r.left >= 0 && r.right <= innerWidth && r.width >= 24 ? '' : b.id;
          })
          .join('')
      );
      is('top bar buttons off the screen', seen, '');
      await page.tap('#tmb');
      await page.tap('#tmenu >> text=New map');
      is(
        'new map',
        await page.evaluate(() => TABS.length + ',' + ct + ',' + $('#tmenu').hidden + ',' + $('#tmn').textContent),
        '2,1,true,Map 2'
      );
      await page.tap('#tmb');
      await page.tap('#tmenu >> text=Rename…');
      await page.fill('#tmenu input', 'A very long name for a map of the old harbour');
      await page.keyboard.press('Enter');
      is(
        'renamed',
        await page.evaluate(() => TABS[1].name + ',' + $('#tmenu').hidden),
        'A very long name for a map of the old harbour,true'
      );
      is(
        'a long name still fits',
        await page.evaluate(
          () =>
            $('#kbb').getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth
        ),
        true
      );
      await page.tap('#tmb');
      await page.tap('#tmenu >> text=Close this map');
      is('closed', await page.evaluate(() => TABS.length), 1);
      await page.tap('#msg button');
      is('undone', await page.evaluate(() => TABS.length + ',' + ct), '2,1');
      await page.tap('#tipb');
      await wait(350);
      is(
        'Explain opens the panel',
        await page.evaluate(() => sheetMode() + ',' + $('#tipb').getAttribute('aria-pressed')),
        'half,true'
      );
      is(
        'every hint is written out',
        await page.evaluate(() => {
          const miss = [];
          for (const el of document.querySelectorAll('#pbody [title]')) {
            if (el.tagName === 'INPUT' || el.title === el.getAttribute('aria-label')) continue;
            const T = [...document.querySelectorAll('.tip')].some(t => t.textContent.includes(el.title));
            if (!T) miss.push(el.id || el.textContent.slice(0, 20));
          }
          return miss.join();
        }),
        ''
      );
      is(
        'only for settings that show',
        await page.evaluate(() => {
          const B = [];
          for (const g of TG)
            for (const [m] of g[3]) {
              setTool(m);
              for (const t of document.querySelectorAll('#p-tool .tip')) {
                let e = t.previousElementSibling;
                while (e && e.className === 'tip') e = e.previousElementSibling;
                if (t.offsetHeight > 0 !== (!!e && e.offsetHeight > 0)) B.push(m + ': ' + t.textContent.slice(0, 30));
              }
            }
          showPane('gen');
          return B.join('; ');
        }),
        ''
      );
      is(
        'hints show',
        await page.evaluate(() => {
          const t = $('#tip-glo');
          return !!t && t.offsetHeight > 0;
        }),
        true
      );
      await page.reload();
      await page.waitForFunction(() => typeof TABS === 'object');
      is('remembered', await page.evaluate(() => $('#tipb').getAttribute('aria-pressed')), 'true');
      await page.tap('#tipb');
      is('off again', await page.evaluate(() => $('#tip-glo').offsetHeight), 0);
      await page.tap('#kbb');
      is('help starts with touch', await page.evaluate(() => $('#kbo h3').textContent), 'On a touch screen');
      await page.tap('#kbx');
      is('closed help', await page.evaluate(() => $('#kbo').hidden), true);
    }
  },

  // Names for screen readers: every control has one, and dialogs, menus and pressed buttons say so.
  async names({page, is}) {
    await page.click('#gbr');
    await page.waitForSelector('.gcard');
    await page.keyboard.press('Escape');
    const miss = await page.evaluate(() => {
      const B = [],
        nm = e =>
          (
            e.getAttribute('aria-label') ||
            (e.getAttribute('aria-labelledby') || '')
              .split(' ')
              .map(i => (document.getElementById(i) || {}).textContent || '')
              .join('') ||
            [...(e.labels || [])].map(l => l.textContent).join('') ||
            (e.tagName === 'BUTTON' || e.tagName === 'A' ? e.textContent : '')
          ).trim();
      for (const e of document.querySelectorAll(
        'button,select,input:not([type=hidden]),[role=dialog],[role=img],[role=radiogroup]'
      )) {
        const n = nm(e);
        if (e.type === 'file') continue;
        if (!n || !/[a-z0-9]/i.test(n)) B.push((e.id || e.outerHTML.slice(0, 60)) + ' "' + n + '"');
      }
      for (const e of document.querySelectorAll('[aria-describedby]'))
        if (!document.getElementById(e.getAttribute('aria-describedby'))) B.push(e.id + ' describedby');
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id),
        dup = ids.filter((d, i) => ids.indexOf(d) !== i);
      if (dup.length) B.push('ids used twice: ' + dup);
      return B;
    });
    is('controls without a name', miss.join('; '), '');
    await page.keyboard.press('?');
    is('help', await page.evaluate(() => $('#kbo').hidden + ',' + document.activeElement.id), 'false,kbx');
    await page.keyboard.press('?');
    is('? again', await page.evaluate(() => $('#kbo').hidden), true);
    await page.click('#fmb');
    is('menu', await page.getAttribute('#fmb', 'aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    is(
      'menu shut',
      await page.evaluate(() => $('#fmb').getAttribute('aria-expanded') + ',' + document.activeElement.id),
      'false,fmb'
    );
    await page.click('#tools [data-g] >> nth=1');
    is(
      'pressed tool',
      await page.evaluate(() =>
        [...document.querySelectorAll('#tools [data-g]')].map(b => b.getAttribute('aria-pressed')).join()
      ),
      await page.evaluate(() => [...document.querySelectorAll('#tools [data-g]')].map((b, i) => String(i === 1)).join())
    );
  }
};

const out = await Promise.all(
  Object.entries(GROUPS)
    .filter(([n]) => !ONLY || ONLY.has(n))
    .map(async ([name, g]) => {
      const t = Date.now(),
        bad = [],
        run = g.run || g;
      const c = await browser.newContext(
          g.device ? {...devices[g.device]} : {viewport: {width: 1280, height: 860}, deviceScaleFactor: 1}
        ),
        page = await c.newPage();
      if (g.init) await page.addInitScript(g.init);
      page.setDefaultTimeout(15000);
      page.on('pageerror', e => bad.push('page error: ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
      page.on('dialog', d => {
        bad.push('browser dialog: ' + d.message());
        d.dismiss();
      });
      const is = (what, got, want) => {
          if (got !== want) bad.push(`${what}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
        },
        ok = (what, v) => {
          if (!v) bad.push(what + ': no');
        };
      try {
        await page.goto(URL_);
        await page.waitForFunction(() => typeof runScene === 'function' && typeof TABS === 'object');
        await wait(500);
        await run({page, is, ok});
      } catch (e) {
        bad.push('threw: ' + (e.message || e).split('\n').slice(0, 4).join(' '));
      }
      await c.close();
      console.log(
        `${bad.length ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${bad.length ? '\n     ' + bad.join('\n     ') : ''}`
      );
      return bad.length;
    })
);
await browser.close();
const f = out.filter(Boolean).length;
console.log(f ? `${f} of ${out.length} groups failing` : `all ${out.length} groups passing`);
process.exit(f ? 1 : 0);
