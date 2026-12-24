#!/usr/bin/env node
// Tactical checks: does each scene give a fight real choices, and do its layouts really differ? These measure the maps
// for the tests only; nothing here is part of the app.
//
// For every scene it generates several seeds and measures each map (probe, below): separate ways in from the map's edge
// to the main feature and what each costs, how narrow they get, high ground and the ways onto it, open stretches on the
// way, long sightlines, and places to fall back to. CHECKS turns the measurements into passes. A scene on the REWORKED
// list must pass every check it is not exempt from on at least five seeds in six, and its maps must not repeat
// each other (sameness below its limit). Any other scene must do no worse than it did when tests/tactics-base.json was
// written (v51, before the layouts).
// Usage: node tests/tactics.mjs [--only name,name] [--seeds 1,2,3] [--json out.json] [--write-base] [--quiet]
import {chromium} from 'playwright';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)),
  BASE = join(here, 'tactics-base.json');
const args = process.argv.slice(2),
  opt = k => {
    const i = args.indexOf(k);
    return i >= 0 ? args[i + 1] : null;
  };
const SEEDS = (opt('--seeds') || '1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number),
  ONLY = opt('--only') ? new Set(opt('--only').split(',')) : null;

// Scenes given their layouts so far (v52 on).
const REWORKED = [
  'castle',
  'seafort',
  'pfort',
  'village',
  'town',
  'hvillage',
  'htown',
  'harbour',
  'cross',
  'pass',
  'ambush',
  'cliff',
  'chasm',
  'cove',
  'fort',
  'camp',
  'farm',
  'ruins',
  'hill',
  'grave',
  'circle',
  'quarry',
  'bones',
  'ford',
  'forest',
  'swamp',
  'oasis',
  'frozen',
  'gorge',
  'mount',
  'canyon',
  'cave'
];
// The most alike two maps of a scene may be on average, 0 to 1 (see sameness). Scenes that are one strip of land by
// nature have fewer shapes to choose from.
const SAME = {
  default: 0.5,
  seafort: 0.7,
  pfort: 0.6,
  harbour: 0.6,
  pass: 0.6,
  cliff: 0.7,
  cove: 0.7,
  gorge: 0.6,
  cave: 0.6,
  hill: 0.6,
  htown: 0.55,
  quarry: 0.55
}; // a quarry is a hole in the middle of open ground, one hill stands in the middle of open grass, a hill town has three shapes, the sea takes three quarters of every sea fort and the same third of every harbour and cove, a great rock the middle of every plateau, the sky a third of every cliff road

// Runs in the page after a scene is generated. LAY (centre, radius, and L.main when the scene names its main feature) is
// caught by the wrapper round SCF.connect set up in open(), since the generator forgets it when it is done.
export const probe = () => {
  const N = W * H,
    {e, t, r, f} = S,
    L0 = window.LAYS || {cx: W / 2, cy: H / 2, rc: 12},
    M = L0.main || {x: L0.cx, y: L0.cy, r: L0.rc * 0.4},
    cx = M.x,
    cy = M.y;
  const stm = new Uint8Array(N);
  for (const s of ST) stm[s.y * W + s.x] = 1;
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H,
    pass = i => t[i] < 3 || f[i];
  // cover: something to stand behind on (src) or next to (cov) a square; blk: tall enough to stop a line of sight
  const cov = new Uint8Array(N),
    src = new Uint8Array(N),
    blk = new Uint8Array(N);
  for (const p of PR) {
    if (p.t[0] === 'F' && p.t.length === 2) continue; // furniture
    if (p.t === 'l') {
      for (let k = 0; k <= 6; k++) {
        const x = Math.floor(p.x + (((p.x1 ?? p.x) - p.x) * k) / 6),
          y = Math.floor(p.y + (((p.y1 ?? p.y) - p.y) * k) / 6);
        if (at(x, y)) src[y * W + x] = 1;
      }
      continue;
    }
    const x = p.x | 0,
      y = p.y | 0;
    if (!at(x, y) || p.t === 'O' || p.t === 'h' || ((p.s || 1) < 0.5 && p.t === 'r')) continue;
    src[y * W + x] = 1;
    if (p.t === 't' || (p.t === 'r' && p.s > 1.1)) blk[y * W + x] = 1;
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (r[i] === 2 || r[i] === 4 || r[i] === 7 || r[i] === 11 || t[i] === 4) src[i] = 1;
      if (S.hw[i]) {
        src[i] = 1;
        if (y) src[i - W] = 1;
      }
      if (S.vw[y * (W + 1) + x]) {
        src[i] = 1;
        if (x) src[i - 1] = 1;
      }
      for (const [dx, dy] of D)
        if (at(x + dx, y + dy) && e[(y + dy) * W + x + dx] - e[i] >= CLF && t[i] < 5) src[i] = 1;
    }
  for (let i = 0; i < N; i++)
    if (src[i]) {
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) cov[(y + dy) * W + x + dx] = 1;
    }
  // What a step costs, in squares of movement. m 0: walking only; 1: also climbing (a 10 ft face costs 6), swimming (3) and
  // going over walls (10; a fence 2).
  const wallAt = (i, j) => {
    const x = i % W,
      y = (i / W) | 0,
      X = j % W,
      Y = (j / W) | 0;
    return Y === y ? S.vw[y * (W + 1) + Math.max(x, X)] : S.hw[Math.max(y, Y) * W + x];
  };
  const COST = [1, 2, 1, 2, 2, 3, 2, 2, 2, 2, 2, 1];
  const step = (i, j, m) => {
    if ((t[j] === 5 && !f[j]) || t[j] === 4) return 1e9;
    let c = t[j] === 3 && !f[j] ? (m ? 3 : 1e9) : COST[r[j]] || 1;
    const w = wallAt(i, j),
      dh = e[j] - e[i];
    if (w & 3 && !(w & 4) && !(w & 64)) {
      if (!m) return 1e9;
      c += w & 128 ? 2 : 10;
    } else if (w & 64) c += 2;
    if (Math.abs(dh) >= CLF && !stm[i] && !stm[j]) {
      if (!m) return 1e9;
      c += dh > 0 ? 1.5 * dh : 0.7 * -dh;
    }
    return c;
  };
  const dij = (srcs, goal, m, dead) => {
    const Dd = new Float64Array(N).fill(1e9),
      from = new Int32Array(N).fill(-1),
      B = [],
      push = (d, i) => {
        const k = (d * 2) | 0;
        (B[k] || (B[k] = [])).push(i);
      };
    for (const s of srcs) {
      Dd[s] = 0;
      push(0, s);
    }
    for (let k = 0; k < B.length; k++) {
      const q = B[k];
      if (!q) continue;
      for (let a = 0; a < q.length; a++) {
        const i = q[a];
        if (((Dd[i] * 2) | 0) !== k) continue;
        if (goal[i]) {
          const p = [];
          for (let j = i; j >= 0; j = from[j]) p.push(j);
          return {cost: Dd[i], path: p.reverse()};
        }
        const x = i % W,
          y = (i / W) | 0;
        for (const [dx, dy] of D) {
          if (!at(x + dx, y + dy)) continue;
          const j = i + dx + dy * W;
          if (dead[j]) continue;
          const c = step(i, j, m);
          if (c > 1e8) continue;
          const nd = Dd[i] + c;
          if (nd < Dd[j]) {
            Dd[j] = nd;
            from[j] = i;
            push(nd, j);
          }
        }
      }
    }
    return null;
  };
  // the goal: ground you can stand on at the main feature
  const goal = new Uint8Array(N);
  {
    let R = M.r,
      any = 0;
    while (!any && R < 40) {
      for (let i = 0; i < N; i++)
        if (Math.hypot((i % W) + 0.5 - cx, ((i / W) | 0) + 0.5 - cy) < R && pass(i)) {
          goal[i] = 1;
          any++;
        }
      R += 2;
    }
  }
  const rim = [];
  for (let i = 0; i < N; i++) {
    const x = i % W,
      y = (i / W) | 0;
    if ((x === 0 || y === 0 || x === W - 1 || y === H - 1) && pass(i)) rim.push(i);
  }
  // separate ways in: the cheapest from the edge, then again with a corridor 4 squares either side of the last one closed
  // (between 3 and 18 squares out from the goal), up to six
  const ways = m => {
    const dead = new Uint8Array(N),
      o = [];
    for (let k = 0; k < 6; k++) {
      const q = dij(rim, goal, m, dead);
      if (!q) break;
      const p = q.path;
      let run = 0,
        mx = 0,
        mi = 0;
      for (const i of p) {
        run = cov[i] ? 0 : run + 1;
        if (run > mx) {
          mx = run;
          mi = i;
        }
      }
      o.push({
        cost: +q.cost.toFixed(1),
        len: p.length,
        bare: mx,
        bx: mi % W,
        by: (mi / W) | 0,
        sx: p[0] % W,
        sy: (p[0] / W) | 0
      });
      let hit = 0;
      for (const i of p) {
        const d = Math.hypot((i % W) + 0.5 - cx, ((i / W) | 0) + 0.5 - cy) - M.r;
        if (d < 3 || d > 18) continue;
        const x = i % W,
          y = (i / W) | 0;
        for (let dy = -4; dy <= 4; dy++)
          for (let dx = -4; dx <= 4; dx++)
            if (at(x + dx, y + dy) && dx * dx + dy * dy <= 16 && !goal[i + dx + dy * W]) {
              dead[i + dx + dy * W] = 1;
              hit = 1;
            }
      }
      if (!hit) break;
    }
    return o;
  };
  const walk = ways(0),
    all = ways(1);
  // how many squares wide the walking ways are at their narrowest, all together (one-square-at-a-time max flow, up to 12)
  const flow = (() => {
    const inF = new Int32Array(N).fill(-1),
      outF = new Int32Array(N).fill(-1);
    let fl = 0;
    for (; fl < 12; fl++) {
      const pr = new Int32Array(2 * N).fill(-2),
        q = [];
      for (const s of rim)
        if (inF[s] === -1 && outF[s] === -1) {
          pr[2 * s] = -1;
          q.push(2 * s);
        }
      let end = -1;
      for (let a = 0; a < q.length && end < 0; a++) {
        const u = q[a],
          i = u >> 1,
          x = i % W,
          y = (i / W) | 0,
          used = inF[i] !== -1 || outF[i] !== -1;
        if (!(u & 1)) {
          if (!used) {
            if (pr[2 * i + 1] === -2) {
              pr[2 * i + 1] = u;
              q.push(2 * i + 1);
            }
          } else if (inF[i] >= 0) {
            const j = inF[i];
            if (pr[2 * j + 1] === -2) {
              pr[2 * j + 1] = u;
              q.push(2 * j + 1);
            }
          }
        } else {
          if (goal[i]) {
            end = u;
            break;
          }
          if (used && pr[2 * i] === -2) {
            pr[2 * i] = u;
            q.push(2 * i);
          }
          for (const [dx, dy] of D) {
            if (!at(x + dx, y + dy)) continue;
            const j = i + dx + dy * W;
            if (outF[i] === j || step(i, j, 0) > 1e8) continue;
            if (pr[2 * j] === -2) {
              pr[2 * j] = u;
              q.push(2 * j);
            }
          }
        }
      }
      if (end < 0) break;
      const seq = [];
      for (let u = end; u >= 0; u = pr[u]) seq.push(u);
      seq.reverse();
      for (let a = 0; a + 1 < seq.length; a++) {
        const u = seq[a],
          v = seq[a + 1];
        if (u >> 1 !== v >> 1 && u & 1 && !(v & 1)) {
          outF[u >> 1] = v >> 1;
          inF[v >> 1] = u >> 1;
        }
      }
      outF[end >> 1] = -3;
      if (inF[seq[0] >> 1] === -1) inF[seq[0] >> 1] = -3;
    }
    return fl;
  })();
  // high ground: level patches of 6 or more squares with a drop of 7.5 ft or more along 6 of their edges; up counts the
  // ways onto each on foot, their feet 5 or more squares apart
  const seen = new Uint8Array(N),
    high = [];
  for (let i = 0; i < N; i++) {
    if (seen[i] || !pass(i)) continue;
    const q = [i],
      up = [];
    seen[i] = 1;
    let drop = 0;
    for (let k = 0; k < q.length; k++) {
      const a = q[k],
        x = a % W,
        y = (a / W) | 0;
      for (const [dx, dy] of D) {
        if (!at(x + dx, y + dy)) continue;
        const b = a + dx + dy * W;
        if (!pass(b)) continue;
        if (Math.abs(e[b] - e[a]) <= 1) {
          if (!seen[b]) {
            seen[b] = 1;
            q.push(b);
          }
        } else {
          if (e[a] - e[b] >= CLF) drop++;
          if (step(b, a, 0) < 1e8) up.push(b);
        }
      }
    }
    if (q.length < 6 || q.length > N * 0.3 || drop < 6) continue;
    const g = [];
    for (const a of up) if (!g.some(b => Math.hypot((a % W) - (b % W), ((a / W) | 0) - ((b / W) | 0)) < 5)) g.push(a);
    high.push({
      n: q.length,
      up: g.length,
      d: Math.round(Math.min(...q.map(a => Math.hypot((a % W) - cx, ((a / W) | 0) - cy))))
    });
  }
  // and terraces: a drop of 7.5 ft or more running for 12 squares or more. Up it lead its stairs, and its ends where the drop
  // dies away and one can walk round within 16 squares of movement
  {
    const lo = i => {
        const x = i % W,
          y = (i / W) | 0;
        for (const [dx, dy] of D)
          if (at(x + dx, y + dy)) {
            const b = i + dx + dy * W;
            if (pass(b) && e[i] - e[b] >= CLF) return b;
          }
        return -1;
      },
      sl = new Uint8Array(N),
      none = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (sl[i] || !pass(i) || lo(i) < 0) continue;
      const q = [i];
      sl[i] = 1;
      for (let k = 0; k < q.length; k++) {
        const x = q[k] % W,
          y = (q[k] / W) | 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if (at(x + dx, y + dy)) {
              const j = q[k] + dx + dy * W;
              if (!sl[j] && pass(j) && Math.abs(e[j] - e[q[k]]) <= 2 && (lo(j) >= 0 || stm[j])) {
                sl[j] = 1;
                q.push(j);
              }
            }
      }
      if (q.length < 12) continue;
      const far = a =>
          q.reduce(
            (b, j) => {
              const d = Math.hypot((j % W) - (a % W), ((j / W) | 0) - ((a / W) | 0));
              return d > b[0] ? [d, j] : b;
            },
            [-1, a]
          )[1],
        A = far(q[0]),
        B2 = far(A),
        g = [],
        add = j => {
          if (!g.some(b => Math.hypot((j % W) - (b % W), ((j / W) | 0) - ((b / W) | 0)) < 5)) g.push(j);
        };
      for (const j of q) {
        const x = j % W,
          y = (j / W) | 0;
        for (const [dx, dy] of D) if (at(x + dx, y + dy) && (stm[j] || stm[j + dx + dy * W])) add(j);
      }
      for (const a of [A, B2]) {
        const b = lo(a);
        if (b < 0) continue;
        const gl = new Uint8Array(N);
        gl[a] = 1;
        const r = dij([b], gl, 0, none);
        if (r && r.cost <= 16) add(a);
      }
      high.push({
        n: q.length,
        up: g.length,
        d: Math.round(Math.min(...q.map(a => Math.hypot((a % W) - cx, ((a / W) | 0) - cy)))),
        lip: 1
      });
    }
  }
  // the longest clear line from the main feature: standing height, stopped by trees, big rocks, walls and rising ground
  const see = (x0, y0, x1, y1) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)),
      z0 = e[cl(y0 | 0, 0, H - 1) * W + cl(x0 | 0, 0, W - 1)] + 2;
    let pi = -1;
    for (let k = 0; k <= n; k++) {
      const x = Math.floor(x0 + ((x1 - x0) * k) / n),
        y = Math.floor(y0 + ((y1 - y0) * k) / n);
      if (!at(x, y)) return k;
      const i = y * W + x;
      if (i === pi) continue;
      if (k > 1 && (t[i] === 4 || blk[i] || e[i] > z0 + 1)) return k;
      if (pi >= 0) {
        const a = pi % W,
          b = (pi / W) | 0,
          w = a !== x && b !== y ? wallAt(pi, b * W + x) : wallAt(pi, i);
        if (w && !(w & 224)) return k;
      }
      pi = i;
    }
    return n;
  };
  let sight = 0;
  for (let a = 0; a < 48; a++)
    sight = Math.max(sight, see(cx, cy, cx + Math.cos((a / 48) * 6.283) * 70, cy + Math.sin((a / 48) * 6.283) * 70));
  // fallback: in how many of eight directions, 12 to 30 squares out, is there a patch of cover to stand in
  const sec = new Set();
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < 12 || d > 30 || !pass(y * W + x)) continue;
      let n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) n += src[(y + dy) * W + x + dx];
      if (n >= 5) sec.add(Math.floor((Math.atan2(y - cy, x - cx) + 3.1416) / 0.7854) % 8);
    }
  // what stands where, on 4-square cells: height, water, rock, buildings, roads (for sameness)
  const inB = new Uint8Array(N);
  for (const b of BL)
    for (let y = Math.max(0, b.y0); y <= Math.min(H - 1, b.y1); y++)
      for (let x = Math.max(0, b.x0); x <= Math.min(W - 1, b.x1); x++) inB[y * W + x] = 1;
  const G = [];
  for (let y = 0; y + 4 <= H; y += 4)
    for (let x = 0; x + 4 <= W; x += 4) {
      let a = 0,
        b = 0,
        c = 0,
        d = 0,
        k = 0;
      for (let dy = 0; dy < 4; dy++)
        for (let dx = 0; dx < 4; dx++) {
          const i = (y + dy) * W + x + dx;
          a += e[i];
          b += t[i] === 3;
          k += t[i] >= 4;
          c += f[i] || inB[i] ? 1 : 0;
          d += S.c[i] & 48 ? 1 : 0;
        }
      G.push([a / 16, b / 16, k / 16, c / 16, d / 16].map(v => +v.toFixed(2)));
    }
  // believable: roads meet water only at a bridge or a ford, and no tree stands on a road
  const odd = [];
  for (let i = 0; i < N; i++)
    if (S.c[i] & 32 && t[i] === 3 && !f[i]) odd.push(`road in water at ${i % W},${(i / W) | 0}`);
  for (const p of PR)
    if (p.t === 't' && at(p.x | 0, p.y | 0) && S.c[(p.y | 0) * W + (p.x | 0)] & 32)
      odd.push(`tree on the road at ${p.x | 0},${p.y | 0}`);
  // castle walls drawn from an outline (07b): how much of each wall square is really drawn as wall, and how the walks join
  // worst: the largest share of a square drawn as the other thing (8x8 points a square); half: squares near half and half;
  // cut: squares of wall-walk and tower that cannot be walked to from the yard; lost: pieces drawn as squares after all
  let walls = null;
  if (GEN.wo && GEN.wo.length) {
    const P = GEN.wo.filter(q => q.k !== 'p'),
      G = woLive(),
      live = new Set(G ? G.Q.map(q => q.p).filter(q => q.k !== 'p') : []),
      solid = new Uint8Array(N);
    let worst = 0,
      atW = '',
      half = 0;
    for (const q of P) for (const i of q.c) solid[i] = live.has(q) ? 1 : 2;
    const near = new Set();
    for (const q of P)
      for (const i of q.c) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(i + dx + dy * W);
    for (const i of near) {
      if (solid[i] === 2) continue;
      let n = 0;
      for (let k = 0; k < 64; k++) {
        const x = (i % W) + ((k % 8) + 0.5) / 8,
          y = ((i / W) | 0) + (((k / 8) | 0) + 0.5) / 8;
        if (P.some(q => live.has(q) && inPg(q.P, x, y))) n++;
      }
      const wrong = solid[i] ? 1 - n / 64 : n / 64;
      if (wrong > worst) {
        worst = wrong;
        atW = `${i % W},${(i / W) | 0}`;
      }
      if (wrong > 0.4) half++;
    }
    const all1 = new Uint8Array(N);
    let open_ = 0;
    {
      const q = rim.slice();
      for (const i of q) all1[i] = 1;
      const go = () => {
        for (let k = 0; k < q.length; k++) {
          const i = q[k],
            x = i % W,
            y = (i / W) | 0;
          for (const [dx, dy] of D)
            if (at(x + dx, y + dy)) {
              const j = i + dx + dy * W;
              if (!all1[j] && step(i, j, 0) < 1e8) {
                all1[j] = 1;
                q.push(j);
              }
            }
        }
      };
      go();
    }
    const cut = P.flatMap(q => q.c).filter(i => !all1[i]);
    walls = {
      worst: +worst.toFixed(3),
      at: atW,
      half,
      cut: cut.length,
      cutAt: cut
        .slice(0, 1)
        .map(i => `${i % W},${(i / W) | 0}`)
        .join(),
      lost: P.length - live.size
    };
  }
  return {
    walk,
    all,
    flow,
    high: high.sort((a, b) => a.d - b.d).slice(0, 12),
    sight,
    sectors: sec.size,
    G,
    odd: odd.slice(0, 5),
    walls,
    lay: L0.lay || ''
  };
};

// Each check: what it asks, the test on one map, and the scenes it does not fit (with why).
export const CHECKS = {
  ways: {
    ask: 'three separate ways in (climbing and swimming count), the dearest at least a quarter dearer than the cheapest',
    ok: m => {
      const c = m.all.map(w => w.cost).sort((a, b) => a - b);
      return c.length >= 3 && c[c.length - 1] >= 1.25 * c[0];
    }
  },
  walk: {
    ask: 'two of them on foot',
    ok: m => m.walk.length >= 2,
    skip: {seafort: 'a rock in the sea: the other ways are by water'}
  },
  choke: {
    ask: 'when the ways on foot are under 4 squares wide in all, a slower or riskier way round',
    ok: m => m.flow >= 4 || (m.all.length >= 3 && m.all.length > m.walk.length)
  },
  high: {
    ask: 'high ground within 26 squares with two ways up',
    ok: m => m.high.some(h => h.d <= 26 && h.up >= 2),
    skip: {swamp: 'flat by nature', frozen: 'flat by nature', farm: 'a hayloft or a wagon does the job'}
  },
  cover: {
    ask: 'two ways with at most 12 squares in the open at a stretch',
    ok: m => m.all.filter(w => w.bare <= 12).length >= 2
  },
  bare: {
    ask: 'no way with more than 20 squares in the open at a stretch',
    ok: m => m.all.length > 0 && m.all.every(w => w.bare <= 20),
    skip: {frozen: 'straight across the ice is meant to be bare', seafort: 'the open sea is bare'}
  },
  sight: {
    ask: 'a clear line of 20 squares or more from the main feature',
    ok: m => m.sight >= 20,
    skip: {cave: 'underground', quarry: 'a pit', castle: 'inside walls', seafort: 'inside walls', pfort: 'inside walls'}
  },
  fall: {
    ask: 'places to fall back to in five of eight directions',
    ok: m => m.sectors >= 5,
    skip: {
      cove: 'the sea takes half the map',
      seafort: 'the sea takes half the map',
      harbour: 'the sea takes half the map',
      cliff: 'the drop takes a third of the map'
    }
  },
  odd: {ask: 'roads cross water only at bridges and fords, and no tree stands on a road', ok: m => !m.odd.length}
};

// How alike the middle of two maps is, 0 to 1: the share of the land, water, rock, buildings and roads that lies in the
// same place, best of the eight ways of turning and flipping one onto the other.
const CW = 20,
  CH = 15,
  X0 = 5,
  X1 = 15,
  Y0 = 3,
  Y1 = 12;
const TURN = [
  (x, y) => [x, y],
  (x, y) => [19 - x, y],
  (x, y) => [x, 14 - y],
  (x, y) => [19 - x, 14 - y],
  (x, y) => [Math.round(2.5 + y), Math.round(x - 2.5)],
  (x, y) => [Math.round(2.5 + y), Math.round(16.5 - x)],
  (x, y) => [Math.round(16.5 - y), Math.round(x - 2.5)],
  (x, y) => [Math.round(16.5 - y), Math.round(16.5 - x)]
];
const norm = G => {
  const h = G.map(c => c[0]).sort((a, b) => a - b)[G.length >> 1];
  return G.map(c => [Math.max(-1, Math.min(1, (c[0] - h) / 6)), c[1], c[2], c[3], Math.min(1, c[4] * 2)]);
};
export const same = (A, B) => {
  let best = 0;
  for (const f of TURN) {
    let n = 0,
      d = 0;
    for (let y = Y0; y < Y1; y++)
      for (let x = X0; x < X1; x++) {
        const [u, v] = f(x, y);
        if (u < 0 || v < 0 || u >= CW || v >= CH) continue;
        const a = A[y * CW + x],
          b = B[v * CW + u];
        for (let k = 0; k < 5; k++) {
          n += Math.abs(a[k] - b[k]);
          d += Math.abs(a[k]) + Math.abs(b[k]);
        }
      }
    if (d) best = Math.max(best, 1 - n / d);
  }
  return best;
};
export const sameness = maps => {
  const g = maps.map(m => norm(m.G)),
    s = [];
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) s.push(same(g[i], g[j]));
  return s.length ? s.reduce((a, b) => a + b) / s.length : 0;
};

export async function open(html) {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined}),
    page = await (await browser.newContext({viewport: {width: 900, height: 600}, deviceScaleFactor: 1})).newPage(),
    errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(pathToFileURL(html).href);
  await page.waitForFunction(() => typeof runScene === 'function' && typeof SC2 === 'object');
  await page.waitForTimeout(400);
  // keep the layout a scene used, and never paint (raf: a frame is always "already asked for")
  await page.evaluate(() => {
    window.LAYS = null;
    const keep = () => {
      if (LAY) window.LAYS = {...LAY, lm: 0, wm: 0, wet: 0};
    };
    const f = runScene,
      w = SCF.connect;
    SCF.connect = (...a) => {
      keep();
      return w(...a);
    };
    const cv_ = SCF.cave;
    if (cv_)
      SCF.cave = (...a) => {
        const q = cv_(...a);
        keep();
        return q;
      };
    raf = 1;
  });
  return {browser, page, errs};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const {browser, page, errs} = await open(join(here, '../dist/index.html')),
    base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : {};
  const names = (await page.evaluate(() => Object.keys(SC2))).filter(n => !ONLY || ONLY.has(n)),
    R = {},
    out = {};
  let bad = 0;
  const t0 = Date.now(),
    say = args.includes('--quiet') ? () => {} : console.log;
  for (const nm of names) {
    errs.length = 0;
    const maps = [];
    for (const sd of SEEDS)
      maps.push({
        sd,
        ...(await page.evaluate(
          ([nm, sd, src]) => {
            $('#gsd').value = sd;
            const t = performance.now();
            runScene(nm);
            const ms = performance.now() - t;
            return {ms: Math.round(ms), ...(0, eval)('(' + src + ')')()};
          },
          [nm, sd, probe.toString()]
        ))
      });
    R[nm] = maps;
    const n = maps.length,
      full = SEEDS.length > 5,
      done = REWORKED.includes(nm),
      o = (out[nm] = {
        pass: {},
        same: +sameness(maps).toFixed(2),
        ms: Math.round(maps.reduce((s, m) => s + m.ms, 0) / n)
      }),
      bn = base[nm],
      fails = [];
    for (const [k, c] of Object.entries(CHECKS)) {
      if (c.skip && c.skip[nm]) continue;
      const p = maps.filter(c.ok).length,
        miss = maps.filter(m => !c.ok(m)).map(m => '#' + m.sd);
      o.pass[k] = p;
      if (done ? p < Math.floor((n * 5) / 6) : full && bn && p < (bn.pass[k] ?? 0))
        fails.push(`${k} ${p}/${n} (${miss.join(' ')})`);
    }
    const lim = SAME[nm] ?? SAME.default;
    if (done && full && o.same > lim) fails.push(`maps too alike: ${(o.same * 100).toFixed(0)}% (limit ${lim * 100}%)`);
    for (const m of maps)
      if (m.walls) {
        if (m.walls.worst > 0.29)
          fails.push(`#${m.sd}: a wall square drawn ${(m.walls.worst * 100).toFixed(0)}% wrong at ${m.walls.at}`);
        if (m.walls.cut) fails.push(`#${m.sd}: ${m.walls.cut} wall-walk squares cut off, at ${m.walls.cutAt}`);
        if (m.walls.lost) fails.push(`#${m.sd}: ${m.walls.lost} wall pieces no longer match their outline`);
        if (m.walls.half) fails.push(`#${m.sd}: ${m.walls.half} squares neither wall nor ground`);
      }
    if (errs.length) fails.push('page errors: ' + [...new Set(errs)].join(' | '));
    bad += fails.length;
    say(
      `${fails.length ? 'FAIL' : 'ok  '} ${nm.padEnd(9)} ${Object.entries(o.pass)
        .map(([k, p]) => `${k} ${p}`)
        .join(
          '  '
        )}  | same ${(o.same * 100).toFixed(0)}%  ${o.ms} ms${done ? '  ' + maps.map(m => m.lay || '-').join(' ') : ''}${fails.length ? '\n     ' + fails.join('\n     ') : ''}`
    );
  }
  if (opt('--json')) writeFileSync(opt('--json'), JSON.stringify(R));
  if (args.includes('--write-base'))
    writeFileSync(
      BASE,
      '{\n' +
        Object.entries(out)
          .map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
          .join(',\n') +
        '\n}\n'
    );
  console.log(
    `${names.length} scenes, ${bad} problem${bad === 1 ? '' : 's'}, ${Math.round((Date.now() - t0) / 1000)} s`
  );
  await browser.close();
  process.exit(bad ? 1 : 0);
}
