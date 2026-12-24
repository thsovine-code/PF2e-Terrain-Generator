# Tactical Map Painter

A PF2e tactical battle-map painter and generator that ships as **one HTML file** (`dist/index.html`). This repository
holds its source, split into files you can read and change, plus a build that joins them and tests that guard every
scene.

## Layout

```
src/page.html        project notes, markup and controls; @@STYLES@@ and @@SCRIPTS@@ mark where CSS and JS go
src/styles.css       all styles
src/js/ORDER         the order the script files are joined in
src/js/NN-name.js    the script, in 47 files that share one global scope (see below)
tools/build.mjs      src/ → dist/index.html
tools/unbuild.mjs    a built (or hand-edited) page → src/
tools/lint.mjs       checks the script files, joined as the page runs them, with ESLint
tools/test.mjs       every check, one after another: what npm test runs
tests/run.mjs        scene tests; tests/ref holds the reference screenshots
tests/saves.mjs      undo, tabs, autosave and files; tests/saves holds real saves made by old versions
tests/ui.mjs         interface tests: works the page with mouse, keyboard and taps
tests/tactics.mjs    measures how each scene plays over several seeds; tests/tactics-base.json holds v51's scores
CHANGELOG.md         what changed in each numbered version
.github/workflows    runs every check on GitHub at each push
```

| File | What's in it |
|---|---|
| 01-core | state (`S`, `PR`, `ST`, `BL`), the names of the codes in the grids, what a map holds (`HOLDS`) and undo snapshots, noise, themes and palettes, small functions many files share |
| 02-ground-cover | cover patches: rocks, tall grass, mud, brambles, ice |
| 03-terrain-lines | cliff tags and joints, trails, roads, 5 ft ledge lines |
| 04-vegetation | trees, trunks, underbrush, watercolour sprite finish |
| 05-props | logs, prop art, clutter, boulders, `drawProps`, placing props and steps |
| 06-stairs | stair flights: drawing, planning (`stPlan`), laying (`stApply`), the Flight tool |
| 06b-objects | editable shapes (flights, roads, terraces): laying them from their points, the Shapes tool and panel |
| 07-structures | floors, raised-floor faces, walls, doors, windows, fences |
| 07b-castle-walls | smooth art for walls at any angle: `GEN.wo` keeps their outlines, the squares stay the rules |
| 08-terrain-tools | caves, ramps, contours, rivers, region masks |
| 09-ground-cpu | the ground pass on the processor: shorelines, organic terrain borders (`terrPick`) |
| 09b-ground-art | the class map (8 points a square) that both ground passes read for borders, and ground painted by hand (Paint > Shape) |
| 10-cliffs | cliff and retaining-wall geometry and drawing |
| 11-shadows-ink | cast shadows, ambient occlusion, ground ink, slope strokes |
| 11b-light | light at dusk and night from fires, windows, lanterns and torches, stopped by walls; the glow of lava |
| 12-ground-gpu | the same ground pass as WebGL2 shaders; ground fields and caching |
| 13-render | the draw order, grid, weather, GM overlay, painting the view |
| 14-input | pointer and keyboard input, painting squares, fills |
| 15-prop-edit | Props > Edit |
| 16-tools-ui | tool groups, the context panel, shortcuts |
| 17-placement … 19-camp-bones | natural placement, woods, camp and bone props |
| 20-buildings, 21-furniture-roofs | buildings, settlements, furniture, roofs, the building tools |
| 21b-roof-art | drawing roofs: ridges, hips, valleys, tiles, dormers, tower roofs, chimney smoke, awnings |
| 20b-move | moving a piece of map with all it holds (squares, walls, props, stairs, buildings, shapes, castle walls, painted ground): copy, cut, turn, flip, paste, resize |
| 22-scene-toolkit … 25-scene-runner | scene steps, water and mud, 23b the land round a scene (`land`), the scenes (24: walls, props and frames they share; 24d: castles; 24e: sea fort, plateau fortress; 24f: villages, towns, harbours, crossroads; 24g, 24h: the landscape kit, and the pass, ambush, cliff, chasm and cove built with it; 24i, 24j, 24k: the building kit, and the fort, camp, farm, ruins, hill, graveyard, stone circle, quarry and boneyard built with it; 24l: ford, forest, swamp, oasis, frozen lake; 24m: gorge, mountain, canyon, cave), 24n the notes for each layout, running a scene |
| 25b-combine | combined scenes: two or three scenes side by side with blended seams, or one scene's land round another's centrepiece (with an optional third part); Generate, the scene lists and the layout lists |
| 25c-ui | panel helpers: encounter notes for the scenes on the map (`ONMAP`), Look presets and section summaries, slider readouts, undo steps for the look, the File menu, dialogs and help, Explain, the grid button |
| 25d-gallery | Browse scenes: pictures of every scene and layout, drawn by this same script in background workers |
| 26-app | tabs (and the phone's map menu, reopening), saved UI state, generator preview, exports, saves (`serTab`, `tabIn`), start-up |

The script files are **not** ES modules: they're joined into one `<script>` and share its global scope, just as the
single file always has. A file may only use something at load time if an earlier file declared it. Calls made later,
from inside functions, can reach anything.

**Codes.** Each grid of `S` holds a number a square. Use their names (`WATER`, `F_WOOD`, `R_MUD`, `C_ROAD`, `W_DOOR`...), which
01-core lists with what they mean. Saved maps hold the numbers, so a code can be added but never changed.

**Anything new a map holds** needs one line in `HOLDS` (01-core) for undo, tabs, autosave and files, and an `mv` function (20b-move)
for copying, turning and resizing. `tests/saves.mjs` fails until its test map has some of it.

## Everyday use

Requires Node 20 or later.

```
npm install                      # once: what the tests, the linter and the formatter need
npx playwright install chromium  # once, unless you point CHROME_PATH at an installed Chrome
npm run build                    # src/ → dist/index.html
npm test                         # every check: format, lint, build, all the tests (several minutes)
npm run test:fast                # the same without the scene tests (about a minute)
npm run format                   # lay the code out; npm test fails if you forget
```

To change the app, edit `src/`, then run `npm test`. Open `tests/out/report.html` for the results. If a screenshot
changed because you meant it to (a style change, say), look at the before / after / difference images in the report,
then accept them with `npm run test:update`. Commit the change and the new references together.

**Editing the built file directly:** a copy edited on the PC, or in the artifact, can come back into the repo with:

```
node tools/unbuild.mjs path/to/edited.html --check   # list what would change
node tools/unbuild.mjs path/to/edited.html           # write it into src/
```

Keep the `// @file js/NN-name.js` lines when you edit a built page; they're how unbuild knows where each file starts.

**Numbered copies:** to keep the `PF2e_-_Tactical_Map_Painter_vNN.html` habit, copy `dist/index.html` to the next
number. Then add a heading for it in `CHANGELOG.md` and bump `version` in `package.json`.

**Random numbers in generators:** take a seed for each independent part with `seedOf(sd, 'label')`, or a stream with
`rngOf(sd, 'label')`, instead of drawing everything from one stream. Then a change to one part doesn't reshuffle
the rest, and the screenshot tests only fail for the scenes you meant to change.

**On GitHub:** each push runs every check (the Actions tab shows them). A failing job keeps its report and pictures for a week.

**Blame:** one commit only changed the layout of the code. To have `git blame` look past it, run once:
`git config blame.ignoreRevsFile .git-blame-ignore-revs`.

## What the tests check

`npm run lint` reports names that no file declares, names nothing uses, and mistakes such as a repeated key or code that can't be
reached. The script files are checked joined together, as the page runs them.

`tests/saves.mjs` takes a map with something in every field through undo and redo, another tab and back, a copy, a file, and a
reload with each of the browser's stores, and expects all of it back. It opens files and autosaves made by v38, v54 and v56 and
compares them with what is in them. It also checks which of two stores is opened, that nothing is saved before loading is done, that a
slow save never ends up over a newer one, and that Trees & boulders keeps clear of the squares a scene wants clear, straight away and later.

`tests/run.mjs` checks every scene on seeds 3 and 11, then drives the tools:

- **Errors.** The scene generates and paints without page errors. It also records how long each scene takes.
- **Map rules.** Heights stay in range, no props stand on stairs, buildings don't overlap, and each stair square
  leads from ground about level with its foot onto higher ground.
- **Screenshots.** On the first seed, a screenshot of the map (without the buttons over it) is compared with `tests/ref/<scene>.png`. The test fails if more
  than 0.5% of pixels change noticeably, or if the whole picture shifts in colour or tone.
- **Combined scenes.** Ten pairings and four three-way combinations (side by side and blended) keep the map rules
  and add one undo step. Side by side, no building straddles a winding line; blended, the first scene's water survives
  and the centrepiece is built (a stone circle's standing stones count); with three, every part holding a built scene (castle, town...) has built in it.
  Each has a reference screenshot, `tests/ref/combo-<a>-<b>[-<c>]-<s|b>.png`.
- **Cliff road.** Its look fills the chasm with cloud and the next scene puts the dark drop back; the railing along
  the drop survives the wall clean-up; the shrine is built.
- **Combine options.** A 70/30 split across the short side gives the first scene about 70% of the map on top, and the
  paths joined across the seam are recorded shapes that run from one part into the other.
- **Combined rivers.** Side by side, a river the line cuts off runs on through the other part to the edge of the map or to
  the water there.
- **Panels.** The encounter notes follow what is on the map through undo, a new tab, a tab switch and a save, and the
  scene lists follow the map back. Scene rows add and remove (the third moves up when the second goes). The Look
  presets set their controls and show which is active, Grayscale leaves no colour, the grid button flips Show grid,
  the File menu opens and Esc closes it, and the notes page text for the print PDF is wrapped plain ASCII. A scene generated
  into a Region joins the notes, an unknown scene name drops its row, a preview re-roll keeps the Options summary
  right, and a layer greyed for export keeps its transparency.
- **Phone bottom sheet.** On a phone-sized screen the panel starts closed with the map fitted above it; a tab opens it
  to half, dragging the grip settles it on the nearest height, a tap closes it, and generating closes it so the
  preview bar shows above it.
- **Castle walls.** For every layout of the castle, sea fort and plateau fortress: all walls draw from their outlines,
  every wall-walk and tower can be reached on foot, and the notes name the layout. Saving, undo and resizing keep the
  walls, a hand edit drops only the piece it touched, and a fort is built in small parts of combined maps.
- **Winter undergrowth.** A forest in winter paints without errors and matches `tests/ref/winter-forest.png`.
- **The building Edit panel.** A click selects a village house; each dropdown changes it as one undo step, and undo
  brings it back exactly.
- **The Flight tool.** A drag with the mouse lays a turning flight, and undo and redo work.
- **The Shape brush.** Painted strokes change the squares they mostly cover, survive a save and load, and undo.
- **Shapes.** A road, a terrace and a flight are drawn, picked, reshaped by their handles, changed in the panel,
  deleted, undone, saved and loaded.
- **Generated roads.** A hill town's roads are shapes, laying them again changes nothing, dragging a street's handle
  re-lays it (with stairs that meet the ground) and undo brings the generated street back exactly.
- **Invert heights.** After inverting a hill town every stair still meets the ground, walls stand on the high side,
  and inverting twice gives the same heights back.
- **Reloading.** After a real page reload, every tab still has its shapes, hand-painted ground, props, stairs, buildings and
  walls, with the browser's database and with the fallback store; shapes can still be edited, and an undo is kept.
- **Buttons and keys.** Every tool in the list has a button on the toolbar and a key, and both bring it up.
- **Base terrain and add-ons.** Each one changes the map and can be kept, without errors.
- **Quick drawing.** Ground painted in the background (new scene, sliders, strokes and an undo that interrupt it) is the
  same, pixel for pixel, as ground painted in one go, allowing a faint difference in shading after an edit. Shadows
  updated round an edit are the same as shadows cast afresh.
- **One sun.** Flat ground is the reference, sunny faces are lighter than shaded ones, a lower sun widens the gap, and
  an overcast day has no sunny sides and no cast shadows.

`tests/ui.mjs` works the page as a person does, each group on a page of its own, all at once (`--only gallery,paste` runs some):

- **start.** The page opens on Generate with Pan; a click and a drag leave the map as it was.
- **gallery, layouts.** Every scene has a card with a picture, the same as the page itself would draw and whatever was drawn before
  it; each layout has a picture, a name and a line. A picked layout is used whatever the seed, alone and in combinations.
- **paste.** Whole scenes copied, turned four times or flipped twice and pasted are the same map; a pasted house can be picked,
  edited, deleted and undone; cutting through buildings and roads leaves the rest in order.
- **buildings.** Drawn, moved and resized with the mouse, one undo step each; kept whole by Clear all generated.
- **resize.** All nine places, the line that says what will happen, growing and going back, cropping, undo.
- **history.** Undo and redo for the look, for presets, and for the look of a kept or cancelled scene; closed maps come back.
- **phone.** Nothing in the top bar is cut off, the map menu works, and Explain covers every hint in every tool.
- **names.** Every control has a name for screen readers; dialogs and menus open, close and hold the focus as they should.

## How the maps play

`npm run test:tactics` (`tests/tactics.mjs`) walks each scene on twelve seeds and scores it: separate ways to the main feature and
what each costs, a way round every chokepoint, high ground that can be reached more than one way, cover along the
approaches, long sightlines, places to fall back to, walls drawn where they stand, and how alike the seeds are. Scenes
reworked with layouts must pass the limits at the top of the file; the others must do no worse than they did in v51
(`tests/tactics-base.json`). Scenes a rule doesn't suit are exempt, with the reason beside it. It takes `--only` and
`--seeds` too. These are checks on the generator; the app has no cover or movement calculator.

Options: `--only castle,htown` runs just those scenes (`--only tools` the editing tools, `--only saves` reloading, `--only ground` the quick drawing), `--seeds 3,7,11` changes the seeds, and `--part 2/4` runs the second of four equal shares.

The screenshots come from the processor ground pass in headless Chromium, so they're stable from run to run on one
machine. Different machines or Chrome versions may draw a few pixels differently. The references were last remade for v58 with
Playwright 1.63's Chromium, and are exactly what v57 draws with it; GitHub's machines pass against them. If the first run on a new machine
fails everywhere by a small amount, regenerate the references there with `npm run test:update` before relying on
them.

On screen, a ground that takes long to paint on the processor is shown as a draft first and finished in the background
(`groundImg` in `src/js/12-ground-gpu.js`). A direct call to `paint()` or `draw()`, as in the tests and exports, always
gives the finished picture at once.

The WebGL ground pass refuses software renderers. To test it headless, set `localStorage['tmp-gl-force']='1'` before
the page loads. The ground should look the same as the processor pass.
