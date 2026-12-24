# Changelog

Versions match the numbered copies on the PC (`PF2e_-_Tactical_Map_Painter_vNN.html`).

## v58 — the same map, tidier inside
A clean-up of the code. Maps, drawings and tools come out exactly as in v57 for the same seeds and settings, apart from the bugs
listed here, and saved maps from v38 on still load.
- Fixed: **Trees & boulders kept clear only the first time.** After a re-roll, an undo, a tab switch, a reload or a resize, the
  add-on had lost the list of squares to stay out of, and planted in streets, yards and doorways.
- Fixed: a change made in the moment before the saved maps had loaded could **save an empty map over them**.
- Fixed: on a slow computer an older autosave could finish after a newer one and **replace it**. They are now written in order, and
  "Saved" shows only once the latest is in.
- Fixed: when both of the browser's stores held maps, the older ones could be opened. If one saved map can't be read, the
  others now still open.
- **One save format.** What a map holds is one list (`HOLDS` in 01-core), used by undo, tabs, autosave and saved files.
- **Names instead of numbers.** Water, floors, ground cover, wall edges and the rest have names, set out together in 01-core.
- **Shared code.** Height smoothing (it was copied in six places), corner cutting, contour tracing, the route finders' queue
  and a few more are now one function each. About 130 names nothing used are gone.
- **Formatted throughout** with Prettier, so the page is larger (1.9 MB, was 1.3) but opens and runs at the same speed.
- **Checks on every push.** `npm run lint` finds names that don't exist or aren't used; GitHub runs it with every test.
  `tests/saves.mjs` is new: it takes everything a map holds through every way of keeping it, and opens real files and autosaves
  made by v38, v54 and v56.

## v57 — light, roofs and water
How maps look. Layouts come out exactly as in v56 for the same seeds and settings, and saved maps load as before.
- **Light at dusk and night.** Fires, forges, stone lanterns and candles light the ground around them, windows throw light onto
  the street, inns, shops and guardhouses have a lantern by the door, and torches burn at gates and along bridges and piers.
  Walls, cliffs and rock stop the light; doors and windows let it through. Streets are darker, so lit places stand out. Some
  houses stay dark. The lights follow the map: move a house and its light moves too. By day nothing changes and nothing is worked out.
- **Roofs.** Pale capstones along ridges and hips, wings that join the main roof in valleys, lean-tos, dormers on larger houses
  (lit at night), a bell turret on chapels, chimney smoke, moss, and slate, plum and clay tiles about town. Old roofs on ruined
  houses have holes with the rafters showing. With Look ▸ Buildings ▸ Roofs on All on, a castle's towers get pointed roofs.
- **Market stalls** have striped awnings and goods laid out; shops with their roof on have awnings over the windows.
- **Water with depth.** Turquoise shallows run out to deep blue with long swells on open water; rivers and ponds darken toward the
  middle; moats and swamps are murky green. Shores bend more smoothly past the squares.
- **Lava** is a dark crust broken into plates, with molten pools, and lights the canyon walls above it.
- **Snowdrifts** no longer repeat from square to square.
- Drawing takes about as long as before: a finished roof is kept as a picture, and so is the light, until something changes.

## v56 — easier to find, harder to lose
The buttons and panels. Maps come out exactly as in v55 for the same seeds and settings, and saved maps load as before.
- **Browse scenes.** A button at the top of Generate shows a picture of every scene; "N layouts" under one shows a picture and
  a line for each of its layouts. Click a picture to make that map. The generator draws the pictures itself in the background
  the first time you look at them and keeps them in your browser, so nothing is built into the page.
- **Pick a layout.** A Layout list beside each scene chooses one of its layouts; "Any" leaves it to the seed, as before. The
  dice then changes everything but the layout. If a layout doesn't fit on the map, a message says which one you got. (The old
  Layout option, Centre focus or Even, is now called Spread.)
- **A safe start.** The page opens on Generate with Pan picked, so a first click or drag can't change the map.
- **Copy and paste carry everything**: buildings with their roofs, furniture and Edit panel, editable shapes, smooth castle
  walls, and ground painted by hand; also when turned or flipped. Pasted pieces count as made by hand, so generating a scene
  leaves them alone. A building or shape only partly inside the region is copied as it looks.
- **Undo covers the look.** Theme, season, time of day, sliders and presets can be undone, and undoing a scene you kept brings the
  old look back with it. These steps don't use up the 40 map steps.
- **Closing a map can be undone** from the message that follows, or with File ▸ Reopen closed map until the page is reloaded.
- **Resize keeps the map where you want it**: pick one of nine places, and a line says how many squares go on or come off each
  side. Shapes, castle walls and painted ground come through a resize and can still be edited.
- **On a phone** the maps are in one menu at the top, where the close button used to be cut off.
- **Explain**, at the top of the panel, writes out what each setting does, for touch screens and anyone who wants it. Help (?)
  starts with the touch gestures on a touch screen.
- **Screen readers and keyboard.** Every control has a name, buttons say when they are pressed, and dialogs keep the focus
  inside and give it back when they close.
- Fixed: **drawing, moving and resizing a building with the mouse** did nothing (at least since v38). **Clear all generated**
  took the floor out of buildings drawn by hand.
- New tests: `tests/ui.mjs` works the page with the mouse, the keyboard and taps.

## v55 — nothing lost, less waiting
Bugs fixed and slow spots sped up. Maps come out exactly as in v54, for the same seeds and settings.
- **Reloading keeps the whole map.** Editable shapes (roads, terraces, flights of stairs) and ground painted with the
  Shape brush were left out of the autosave, so they were gone after the page was reloaded. They are saved now, in every
  tab. Maps autosaved by v54 load as before, but shapes it had already dropped can't be brought back; files made with
  Save map were always complete. Undo and redo are autosaved too: before, reloading right after an undo brought the undone
  change back.
- **The Shapes tool can be opened.** It has a button in the toolbar (Edit) and the key **2**. It had no button, and its
  old key, W, pans the map.
- **Trees & boulders works.** The add-on stopped with a page error after planting, without its Keep / Cancel bar.
- **New scenes and sliders no longer freeze the page** on computers that draw the ground without a graphics card. A
  slightly softer draft of the ground shows first, and the sharp one replaces it a few seconds later, while you carry on.
- **Brush strokes on big maps** run about five times as fast (200×150 squares), with or without a graphics card. Shadows
  are only worked out again round the brush; ledges, cliffs and undergrowth may trail a fast stroke and catch up when you
  let go. Turning the sun is quicker as well.
- **Messages** stay up for their full time, and "Downloaded …" goes away by itself. A file that can't be loaded leaves you
  on the tab you were on.
- New tests: reloading, every tool's button and key, every base terrain and add-on, and the quick drawing against the slow.

## v54 — the open country
Every scene that was left now has four layouts, picked by the seed. **The same seed number gives a different map than in
v53** for the scenes below; saved maps load as they were.
- **Roads, cliffs and shores.** **Mountain pass**: lake valley, high saddle, switchback, ruined gate. **Ambush road**:
  cutting, blind bend, broken bridge, hillside road. **Cliff road**: ledge, two levels, washed out, headland. **Chasm**:
  one bridge, dog-leg, fork, rock pillars. **Cove**: deep bay, twin coves with a sea arch, wreck on the bar, smugglers'
  stair.
- **Places people built.** **Fort**: square, ring on a knoll, river bend, mound and yard. **Bandit camp**: ring of tents,
  halted train, under the bluff, both banks. **Farm**: walled yard, along the lane, moated house, hill farm. **Ruins**:
  temple court, lost street, villa, sunken baths. **Hilltop ruin**: round hill, long ridge, crag, twin hills.
  **Graveyard**: old yard and new, terraces, roofless chapel, avenue of tombs. **Stone circle**: open ring, henge, on the
  knoll, broken by the stream. **Quarry**: open pit, hillside cut, flooded pit, twin pits. **Boneyard**: where it fell,
  bridge of bones, in the cliff, waterhole.
- **Wild land.** **River ford**: bridge and ford, braided river, river bend, where two rivers meet. **Forest**: glade,
  stream hollow, rocky rise, woodcutters' rides. **Swamp**: sunken causeway, islands and boardwalks, drowned wood, levee.
  **Desert oasis**: pool under the palms, dry river, spring and gardens, caravan halt. **Frozen lake**: open lake,
  narrows, ice dam, glacier front. **Gorge**: deep gorge, meeting of the gorges, waterfall, rock in the river.
  **Mountain**: summit, saddle, bowl, cave on the ledge. **Canyon**: mesas and arch, slot canyons, box canyon, gooseneck.
  **Cavern**: linked chambers, great hall, underground river, the rift.
- Valleys, rifts and shores bend, and lie differently on the map each time.
- Roads find their own grade: they are cut into a rise as a ramp a cart could take. Gullies and goat paths are steeper
  and stonier, and cross a stream on gravel instead of on planks.
- Scenery stands where something put it there: boulders under a cliff, driftwood on a beach, snow blown up against a
  wall, one cart on the road instead of five.
- A sheer cliff over the sea or a stream is now drawn as a cliff.
- A strip of shore under a cliff no longer gets a ramp cut down to it; it is reached by wading or by boat.
- **Blended maps** keep the first scene's land. A fort, farm, graveyard or ruin set on a cove, a chasm or a pass used to
  flatten it; now the cliffs, water and slopes come back round it and its roads cross them. Naming the built place first
  gives the same kind of map.
- The same now goes for a forest, gorge, swamp, mountain, canyon or oasis: a town blended with a gorge stands beside the
  gorge instead of filling it in. A fort does not bring a second river with it, and fields stop at a cliff.
- **Side by side**, a river that used to stop dead at the line now runs on through the other scene: into its stream or moat
  if one is near, else round the buildings to the edge of the map. Roads it meets ford it.
- A mine's tunnels stay underground, and a footpath under the hillside leads to the old mouth, so the tunnel is a way in
  of its own (villages and hillside villages).
- Snowdrifts draw about twice as fast.
- **Layout: Even**, the **Water** slider and **Low / Set piece** work in every scene. In the scenes rewritten since v52
  some of them had stopped doing anything. Even fills bare stretches all over the map; Water at 0% drains loose pools and
  above 100% adds ponds, or bogs on high ground; a Set piece in the wild gets pickets to fall back to.
- New drawn things: squared quarry blocks, great leg bones and vertebrae.
- Ground texture is drawn in blocks, which takes up to 60 ms off a full redraw.

## v53 — villages and towns that grew somewhere
Every settlement now has a reason to be there, picked by the seed, and that reason lays the roads and picks the
buildings. **The same seed number gives a different map than in v52** for the six scenes below; saved maps load as they
were.
- **Village**: river crossing, crossroads, mill, mine. **Town quarter**: market, bridge, crossroads, castle gate,
  harbour. **Hillside village**: crossroads, mill, mine. **Hill town**: market, bridge, castle gate. **Harbour**:
  straight quay, river mouth, basin with a breakwater, quay under a cliff. **Crossroads**: four ways, staggered, fork
  with a toll house, sunken lane. Each also varies inside: which way it faces, where its middle lies, what stands there.
- **Streets first.** Main streets, side streets and alleys are laid, then houses fill the fronts: close together on one
  line round the square, thinner outward, with yards and courts behind, then gardens, then fields.
- **Buildings stand where they make sense.** Smithy on the road, mill on its race with a wheel, inn with a stable yard
  that has two ways out, warehouses on the quay, chapel in a raised yard or an old moot hill, toll tower at the bridge.
- **At Set piece** larger towns get a wall with towers and gates and a wall-walk you can reach, and quarters of
  different kinds: rich, craft and poor.
- **Fighting in them.** Every place has one high spot with two ways up, streets with back ways round them, and carts,
  crates and hedges where people would leave them along the long bare stretches.
- New drawn things: water wheel, tram track, treadwheel crane.
- Steps that climb more than 22 ft are now a longer flight, not one square.
- A street laid or dragged by hand stops at a castle or town wall instead of paving over it.
- Generated streets have fewer handles, so dragging one in the Shapes tool moves a useful length.
- Combined maps and outlined regions: a settlement centres itself in the room it really has, uses a plan that fits,
  and slopes its banks down to the other scene's river.
- Encounter notes for all of these describe the layout you got.
- Tests: the tactics checks now hold these six scenes to the stricter limits. `--only tools` runs just the checks of the
  editing tools.

## v52 — different places from different seeds
The same scene now has several layouts, picked by the seed, and consecutive seeds are dealt like cards so each layout
comes up before one repeats. **The same seed number gives a different map than in v51**; saved maps load as they were.
Scenes with layouts so far: Castle, Sea fort, Plateau fortress.
- **Castles.**
  - Six layouts: cut corners, on a ridge, two wards, keep in the wall, keep on a mound, eight-sided.
  - Walls run at 45° as well as straight, with round, D-shaped, pointed and square towers. Gates are off-centre and
    gatehouses project from the wall.
  - Every castle has a small back door with its own way across the moat or down the cliff. At Standard and up a stretch
    of wall has come down.
  - Angled walls keep their squares: each square is wall-walk, ground or blocked, and the smooth face, parapet and
    battlements are drawn over them from an outline the map keeps. Edit a wall square by hand and that stretch goes
    back to plain squares; the rest stays smooth.
  - The wall-walk runs unbroken through every tower, with stairs up from the yard to each stretch of it.
  - A Set piece castle grows to about 40 by 32 squares.
- **Sea fort.** Four layouts: islet and bridge, headland, tidal causeway, two rocks.
- **Plateau fortress.** Four layouts: mesa and switchback, spur, split rock, cliff edge.
- **The land round a castle has causes.** A stream feeds the moat and is forded on gravel, reeds grow on the far bank,
  fields and a croft lie by the road, siege works face the broken wall, stumps lie at the edge of the woods. Cover is
  no longer scattered at even spacing.
- **Encounter notes describe the layout you got** (and only mention the back door or the broken wall when they are
  there), on the Map tab and on the PDF page.
- In combined maps a castle's gate faces open ground, not the edge of the map, and a fort looks for room instead of
  being left out when its part is small.
- Tests: `tests/tactics.mjs` measures how a map plays (ways in, chokepoints, high ground, cover, fallback positions,
  how alike two seeds are, whether walls are drawn where they stand). `tests/run.mjs` has a new check for castle walls
  (save, undo, resize, hand edits, every wall-walk reachable, notes).

## v51 — phone bottom sheet, four new scenes
- **Phone layout:** the panel is now a bottom sheet over the map. It has three heights: closed (just the tabs), half
  the screen, and nearly all of it.
  - Drag the grip (or the tab row) to resize it; it settles on the nearest height. Tap the grip to open or close it.
  - The map fits into the space above the sheet. The preview bar and messages sit above it too.
  - Generating closes the sheet so you can see the preview.
- New scenes:
  - **Desert oasis.** A spring-fed pool ringed with reeds, green ground and palms in open dunes, with drifts of loose
    sand. A caravan is camped on one side (tents round a fire, carts, cargo), with a well nearby and a ruined shrine
    across the water. A trail leads in to the camp.
  - **Frozen lake.** A lake frozen over (ice: difficult terrain) a step below a snowy shore, with holes broken through
    to black water. A fishing camp sits out on the ice (a hut, tents, a fire, a sled, barrels), with pines and drifts
    along the shore. A beaten track crosses the ice. Winter, with snow falling.
  - **Chasm bridge.** A lava chasm splits the map. A railed timber bridge crosses it in the middle, held at one end by
    a barricade, cargo and a tent. Further along, a stone bridge has fallen, its two stubs reaching over the drop. At
    a narrow point a tree trunk lies across. Roads lead to the bridge from both sides.
  - **Stone circle.** A ring of standing stones on a low rise, some fallen and one gone, with an altar stone in the
    middle. Barrows with head stones lie round about, in long grass with dead trees. Dusk, with fog.
- New prop (Props ▸ Sites): **standing stone**. It is a tall slab that casts a long shadow; the scenes also use fallen
  and altar versions.
- Trees can now be set to a fixed kind, which is how the oasis gets palms on green ground.
- In blended combinations, the centrepiece keeps off ice as well as water and rock. The frozen lake and the chasm count
  as landforms, so a blend that starts with them keeps them.
- Tests:
  - New check for the phone sheet.
  - Four new combinations: chasm + castle, frozen lake + village, oasis + camp (side by side), and a stone circle
    blended into a river ford.
- Review fixes:
  - Moving the phone sheet between half and full height re-fits the map once the sheet stops moving, not part-way
    through.
  - Blending a frozen lake or a chasm in second after a scene with its own landform (a ford, a cove...) keeps the lake
    or chasm instead of dropping it.
  - The fallen stone bridge's broken ends are left open for the leap.
  - The frozen lake always lies in a hollow; its shore trees are conifers.
  - The stone circle's trail comes in through the gap, round the stones.
  - Fallen and altar standing stones reserve room for their full length.

## v50 — panels reworked
- **Encounter notes move to Map ▸ Encounter notes**, closed by default. They describe the scenes actually on the map
  (all two or three of a combined map, with how they are arranged) rather than whatever is picked in the list. They
  are kept with undo, tabs and saved files, and File ▸ Print PDF can add them as a last page.
- **Generate:**
  - One row holds the scene list, a dice button (new seed, generate again) and Generate.
  - Combining is now **+ Add scene**: up to two extra rows, each with a × to remove it.
  - The way they are put together (As, Split, First, Cut) sits in one Arrange box that only shows when it applies.
  - A line under it says what is on the map now. Switching tabs or loading a file sets the lists back to the map's
    scenes.
  - Layout, Complexity, Party level and the three sliders are in a collapsible Options section.
  - Clean up's big changes (Clear all generated, Invert heights) are marked in red.
- **Look:**
  - Presets: Painterly (the default look), Clean print (light ink, no watercolour or vignette), Night (fires and
    lanterns glowing) and Grayscale VTT (grey tones, no grid or vignette). The active preset is highlighted.
  - Theme, Season and Time of day are at the top.
  - The other controls are in collapsible sections, each showing a one-line summary while closed (e.g. "sun 225°,
    medium").
  - Every slider shows its value.
  - New: Atmosphere ▸ Grayscale. It applies to exports and prints too.
- **File menu** in the top bar: Save, Load, Export image, Export layers and Print PDF, with their options. The Map
  panel keeps size, notes and performance.
- **Grid button (#)** on the map, next to Fit, shows or hides the grid.
- Fix: a new empty tab no longer shows the previous tab's notes.
- Review fixes:
  - Export layers with Grayscale on now greys the shadow, canopy, grid and weather layers too, not just the ground.
  - The dice always generates the scenes in the lists. The preview bar's Re-roll re-rolls what is being previewed.
  - A scene generated into a Region joins the notes ("in regions") instead of replacing them.
  - The closed Options summary stays right after a preview re-roll.
  - The notes in the print PDF wrap narrower, so lines stay inside the margin, and run onto more pages if needed.
  - Opening a map whose second or third scene this version doesn't know drops that row. A new tab starts with no
    extra scene rows.

## v49 — new scenes, three-way combinations, battlements and chasm styles
- New scenes:
  - **Cliff road & shrine.** A road along a ledge between a sheer drop and cliffs stepping up the other way. A
    rope-and-post railing runs along the drop, with gaps from Standard up. A wooden shrine is cut back into the cliff,
    with stone lanterns at its door and stairs up beside it. Boulders have fallen onto the road.
  - **Sea fort.** A castle on a rocky islet, its walls rising from a narrow shore with the sea all round. A long timber
    bridge runs from the gatehouse to a palm-fringed beach, and a jetty off the back has boats tied up. More boats are
    drawn up on the sand.
  - **Plateau fortress.** A castle on a mesa ringed by cliffs, with a terrace part way down. A switchback road climbs
    it: one ramp along the terrace, then another back the other way down to the plain. The mesa shrinks to fit a
    smaller part of a combined map.
  - **Harbour.** A stone quay along the sea, with timber piers running out and boats moored alongside. Cargo is piled
    on the quay, with a road behind it. A row of warehouses (sometimes with a tavern or a shop) faces the water, with
    alleys between them and a road inland.
- New props (Props ▸ Sites): rowboat, and stone lantern (it glows at dusk and night).
- Three-way combinations: Generate ▸ Combine with now has a third list ("and").
  - Side by side, the first scene keeps one side of the map, and the second and third share the other side, cut the
    other way. Every seam winds and is blended.
  - Blended, the first two scenes blend in one part and the third has its own part beside them.
  - Split, First and Cut place the first cut. Each part's scene is centred on its deepest square, so a castle in a
    quarter of the map gets all the room there is.
  - A blend keeps its centrepiece far enough from the edges for a castle and its moat (13 squares).
  - Put the biggest scene first: it gets half the map.
- Look ▸ Terrain has three new options:
  - **Castle walls:** crenellated (default) puts battlements along tall stone walls: three merlons a square, offset
    toward the drop, lit and shaded. Plain parapet goes back to the old look.
  - **Timber walls in the open:** palisade logs (default) draws a wooden wall with no floor on either side as a row of
    sharpened logs. Planks keeps the old look. Walls of buildings, towers and bridges stay planks.
  - **Chasms:** dark drop (default), sea of cloud (soft billows with cool hollows), or lava (dark crust plates with
    glowing cracks and pools). The Cliff road look picks the sea of cloud, and the next scene puts it back.
- Railings along a chasm edge are no longer removed by the clean-up that drops walls along cliffs.
- Review fixes:
  - Barns (no floor inside) and other buildings keep plank walls; only free-standing timber walls become palisades.
  - Battlements go only on tall stone walls that are not part of a building, so a town house on a terrace edge has none.
  - A blend in a region too small for the 13-square margin falls back to the old margin and still moves off the river.
  - The plateau fortress's castle never digs its moat through the switchback on a cramped mesa, and later steps get the
    scene's full layout radius back.
  - A sea fort in a small part tries a smaller castle at the part's deepest point when the first does not fit; the jetty
    and rocks follow the castle that was built.
  - In an outlined or combined region a castle shrinks until its walls and the ground round them lie inside the outline.
  - The chasm look a scene set is saved with the UI state, and the next scene puts back the style it replaced (not
    always the dark drop). A Cliff road in a later part of a combination sets the sea of cloud too.
- Tests: the four scenes on both seeds; three-way combinations (a castle in a quarter of the map, a blend with a
  third part, a plateau fortress beside a harbour and a camp, a sea fort in a quarter), each part's built scene must build; the cliff road's
  railing and its chasm look.

## v48 — combine controls, straighter walls, wider stairways
- Generate ▸ Combine with, side by side: new Split (even, or 60/40 or 70/30 either way), First (left or top, right or
  bottom, or the seed decides) and Cut (across the long side, or across the short side to stack the parts). The winding
  line swings less when one part is small. Re-roll keeps the choices.
- The paths joined across the seam are now shapes, like a scene's own paths: pick one up with the Shapes tool and drag
  it. Each scene's paths are recorded as the map is left after the seam is blended.
- Bushes no longer hide a boulder (a rock of size .6 or more): they may lap over its edge, but its middle stays clear.
- Retaining walls on a slant are straight instead of stepped: small notches and uneven steps of the square edges are
  straightened before the corners are rounded; real corners stay.
- Stairways through retaining walls are three squares wide wherever the ground beside them allows. A column beside a
  stairway that is road on both levels was taken for a stair already and skipped; it is now widened onto. A stairway
  no longer grows past three wide. Where a road meets a terrace edge at a corner or on a slant, the squares beside the
  stair are on the other level, so it can stay narrower.
- Hill towns and villages are less washed out: ground above the map's usual level lightens with a curve that eases off
  at 18% (it rose straight to 32%), so high terraces keep their colour while each step still reads.
- Review fixes: Re-roll uses the split options as they are now; a scene's paths keep only their squares in its own
  part, so dragging one later never lays its old ground over the other scene; only the shapes a combine made are
  recorded again after the seam; the stairway width counts only columns onto the same terrace; a stretched boulder
  is kept clear along its long side; a straightened retaining wall keeps its line next to stairways.
- Tests: combine options (split share, cut direction, seam paths as shapes), a winter forest with undergrowth, and the
  building Edit panel driven by mouse and dropdowns.

## v47 — combined scenes, polished
- Side by side: each part keeps its own look. When the second scene belongs to another land (a swamp beside a forest,
  a canyon beside woods) its part is painted with its own ground; a winter scene's part gets snow.
- The seam is feathered: ground cover, undergrowth, litter, ground type and small props trade places across the line in
  a band about three and a half squares wide, and trees thin out near it, so the two lands mix instead of meeting at an
  edge.
- Blended: the centrepiece now goes where the first scene leaves the most room. It looks for the spot whose castle-sized
  square (moat included) has the least water and road on it, with water near the middle counting double, so a ford's
  river and bridge, or a cove's shore, are no longer built over. Water the centrepiece clears outside its own ground is
  put back.
- Review fixes: the feathered seam never puts cover, bushes or rocks back on a footpath, and mud traded across it
  keeps its dip (or loses it) as when painted. A part's own look only repaints ground still bare or in the first
  scene's land, so the second scene's own patches and locked squares stay; a verdant scene gets its look too. The
  centrepiece of a blend stays inside an outlined region, and placing it is quick on big maps. Water put back after
  the centrepiece stays off its stairs, paths and walls, and only props on the squares put back are removed.
- The panel note for side by side reads "each in its own part, meeting along a winding, blended seam".
- Tests: six combined pairings on both seeds, checking the map rules, one undo step, that no building straddles the
  winding line, and that a blend keeps its water and builds its centrepiece; each has a reference screenshot.

## v46 — combined scenes, finer ink
- Generate ▸ Scenes ▸ Combine with: a second scene on the same map, side by side or blended.
- Side by side: the map (or the outlined region) is cut in two across its long side along a winding line, which swings
  about a fifth of the width either way in long bends, with smaller meanders and a ragged edge. Each scene is built in
  its own part (the seed picks which side the first one takes), centred deep in it, and kept to it: anything it changes
  past the line is put back, and a building that would cross it is not built. The seam is then blended: the two sides
  are levelled to meet (the low side is raised, or the high side lowered when the low side has water; buildings, stairs
  and shapes move with the ground), heights are eased across the line, paths near it are joined across, and every patch
  of ground is made reachable. The look is the first scene's.
- Blended: one recipe from the first scene's land (hills, water, ledges, mesas, peaks, and a landform such as a cove's
  sea, a pass's valley or a ford's river), vegetation, features and look, round the second scene's centrepiece (a town,
  a castle, ruins, a camp). The second scene's own landform is left out when the first brings one.
- One undo step, and Keep, Re-roll and Cancel work as for a single scene. The cave can't be combined.
- Ink lines on terrain borders are finer and softer: the ground is drawn at about 35 pixels a square on an 80 × 60 map
  (was 25; up to 36 on small maps), and the ink is a little lighter and takes a fifth of the colour it lies on.

## v45 — undergrowth around trunks, ledges and footpaths
- Undergrowth (ground cover and bush props) now leaves a clear ring around each tree trunk, so with canopies hidden the
  trunks stand in small clearings instead of under the bushes; with canopies shown the bushes still fill in beneath them.
- Undergrowth is drawn over litter, footpaths and tree roots (with canopies hidden, the roots go under it and the trunk
  on top). It keeps clear of the middle of a footpath and may overhang its edges.
- Rocks that sit in undergrowth are drawn under the bushes; rocks in the open are drawn as before.
- Footpaths clear the ground they cross. Their squares lose their ground cover (no longer rough terrain), and loose rocks
  and bushes on them are removed: when a scene lays a trail (and again at the end of the scene, over anything later
  steps scattered), when you paint one with Water & paths, and when a path shape is laid (moving it puts the cover back).
  What is drawn of cover beside a path also stops at the path's edge instead of the path lying flat on top of it.
- Undergrowth no longer spreads across a height step of 5 ft or more: bushes near a ledge or cliff shrink to stay on
  their own level, and ones left too small are dropped.

## v44 — height numbers, invert heights
- GM overlay ▸ Show ▸ Every square: each square's height in feet, small, in its top-left corner (shown from a
  moderate zoom in; left out of exports like the rest of the overlay when you choose so).
- Generate ▸ Clean up ▸ Invert heights: high ground becomes low and low becomes high, mirrored between the lowest and
  highest square (in the region, if one is outlined). Stairs turn round and keep meeting the ground, retaining walls
  move to the new high side, buildings are taken down and put up again on the new ground, water left above the water
  level dries out, and shapes remember the inverted ground. Inverting twice gives the map back; Undo works as usual.

## v43 — editable generated paths, one sun
- Roads and trails a scene lays (town and village streets and side lanes, tracks, trails), and streets from the Street
  tool, are now shapes: pick one with the Shapes tool and drag, add or remove handles, or change its width and surface.
  Until you touch one it puts back exactly what was generated (its squares are frozen when the scene ends); once
  edited it is laid from its points, and the old line goes back to the ground that was under it. A new scene drops the
  generated ones it replaces and keeps edited and hand-drawn ones, which take the new ground as what lies under them.
- A road (drawn or edited) that crosses a terrace edge now gets stairs there, with stone cheeks, as town streets do;
  smoothing under a road no longer softens terrace edges. Roads can also be trails (Surface ▸ Trail).
- One sun lights everything: direction (Sun direction), height (Shadow length) and strength (Sun strength). A single
  shading rule (01-core: sunShade, faceLight, slopeLight) now lights cliff faces, retaining walls, raised floors,
  5 ft ledges, stair risers and nosings, roof slopes and the ground's slopes and terrace steps, on the CPU and GPU
  passes alike. At the default settings maps look as before; a lower sun now also brightens faces turned to it and
  deepens the rest, and Sun strength 0 is an overcast day (no sunny sides, no cast shadows, sky light only). Cast
  shadows are as deep as the sunlight they take away.
- Known edge case: a street edited, kept through a new scene and then edited again can leave a stair from a
  neighbouring generated street landing on a step; Undo, or reshaping either street, clears it.

## v42 — steadier seeds
- **Old seed numbers give different maps.** Each scene step now takes its seed from the map seed and the step's name
  (seedOf, in 01-core), not from its place in the list. Inside generators, separate parts draw from their own named
  streams (rngOf), starting with towns and villages: roads, market stalls, square props, terraces, lots and trees.
  Changing or adding one part of a generator no longer reshuffles everything after it.
- Market stalls skipped for a stair no longer use up random numbers to keep the others in place.
- Fixes found by the new seeds: props scattered after stairs were placed could stand on them (they're now cleared
  at the end of every scene); a door below a terrace edge got steps on top of the terrace, behind a 10 ft wall
  (the steps are now cut into the terrace at door level, with retaining walls beside them).

## v41 — shapes you can edit
- Flights of stairs, roads and terraces are kept as objects (06b-objects): the few points they were drawn from, with
  the squares worked out from them. The new Shapes tool (W) picks one and shows its handles: drag a handle to
  reshape it, double-click a handle to remove it or the line to add one, change its settings in the panel, Del to
  delete it (what was under it comes back).
- Stairs ▸ Flight now lays an editable flight (handles at its ends and corners; width, turns, landings, climb-to).
- Water & paths ▸ Road: drag a smooth dirt or stone road (width = brush size) that evens out the ground under it.
- Height ▸ Terrace: drag round an area to set it to the Elevation setting, optionally with a stone retaining wall.
- Objects are kept in undo, tabs and map files. Resizing the map keeps their squares but drops their handles.

## v40 — ground art layer
- Paint > Shape: a round freehand brush for grass, dirt and stone that ignores the squares. Each square takes the
  ground covering most of it, so the grid follows the painting; the rest of a square that changes keeps its old
  ground, so only the brushed part moves. Remove hands squares back to the automatic borders, as does repainting
  them with the Terrain brush or generating a scene over them. Painting is saved in map files and undo.
- Terrain borders are baked once per change into a class map (8 points a square) that the CPU and GPU ground passes
  both read with the same B-spline vote; the GPU's own copy of the border logic is gone. Borders look as before.
  The CPU ground pass is about 45% faster (a hill town: 1.47 s → 0.79 s).

## v39 — split into source files
- No change to how the app works or looks. The page is now built from `src/` (page, styles, 26 script files) by
  `tools/build.mjs`; `tools/unbuild.mjs` splits a hand-edited copy back. The only differences from v38 are the
  `// @file` lines between script files and the updated project notes.
- Scene tests (`npm test`): every scene on several seeds, page errors, rule checks and reference screenshots.

## v38
- Turn squares (winders and curves) in stone blocks to match straight stairs; landings fade only along the way the
  flight travels.
- Organic ground borders: terrPick (CPU and GPU, kept in step) votes over the 3x3 squares with a round falloff; the
  border band is three squares wide (nwAt) and the warp has a slow ~0.8-square meander.
- Retaining walls are chained and smoothed with the natural cliffs (cliffGeo, flag MW) and faced in stone courses with
  a coping; they stop at stairs. drawBuilt now draws raised floors only.

## v37
- Layered cliffs: wider natural cliff faces built of stacked strata (inked layer edge, pale ledge above, dark
  overhang below; one more layer per ~5 ft of drop). Retaining walls in separate stones; coping cut into blocks.
- Stone stairs: four rough steps per square, each a row of blocks in running bond keyed to map position, strong
  inked step edges, lit nosings, dark creases; boulders along hard sides and the outside of turns.
- Verdant theme (deep greens); with it, ground painted as Meadow uses Verdant's paints. The elevation tint works
  from the map's median height (lighter above, darker below, both capped).

## v36
- Style pass: stair ends you walk on or off fade into the ground; retaining walls and raised-floor faces shaded by
  which way they face the sun, darkening lip to foot, shadow band only on the side away from the sun, outside
  corners filled; cast shadows shorter and fading with distance; crisp drop shadow under roofs and eave-to-ridge
  shading on roof planes.

## v35
- Stairs: flights that join up (shared tread lines, stone cheeks, one arrow per run), landings, turns (landing,
  winders or curved); Stairs > Flight tool (drag a path; heights blend to the ground past the end or to the
  Elevation slider, which adds a landing platform); Steps tool Landing option. Town stairways climb at most 7.5 ft a
  square with a landing halfway where there is room, or run along the terrace foot and turn up onto it. Market
  stalls keep clear of stairs.
