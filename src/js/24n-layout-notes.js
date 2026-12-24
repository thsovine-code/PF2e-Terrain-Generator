// ===== Notes for the layout a scene got =====
// LNOTE[scene][layout] = [name, text]. The text reads like SNOTE's (what it is and who holds it, then "Ways in:" and "Rule
// idea:"). A part in braces is kept only when the map has the thing named before the bar: {breach|text}, or with a
// second part for when it does not: {wet|text|other text}. The layout and what the map has come from layNote (22), and
// are kept in ONMAP.l beside the scene names. Scenes with no entry here, and maps saved before layouts, use SNOTE.
const LNOTE = {};
const C_FOOT =
  'A curtain wall with a walk 15 ft up, towers 5 ft higher with arrow slits, stairs to the walk from the yard.';
LNOTE.castle = {
  cut: [
    'Cut corners',
    C_FOOT +
      " The corners are cut away, so no stretch of wall is out of sight of a tower. The gate is off to one side and the keep stands in the far corner of the yard. Defenders hold the gate towers and the walk between them. Ways in: over the bridge and through the gate (short, between two towers){breach|, over the spill of rubble where the wall has come down (open and slow, then a fight in the gap)}{post|, or by the small back door (quiet, one at a time{wet|, planks over the moat|, across the dry ditch})}. Rule idea: the gate can be barred with two actions; a horn from the gate brings the keep's guard down to the yard on the next round."
  ],
  ridge: [
    'On a ridge',
    C_FOOT +
      ' The wall follows a spur of high ground: cliffs guard two sides, a ditch and the gatehouse the others. Defenders watch the ditch side and leave the cliff side thin. Ways in: the bridge and the gate (short, watched from both towers){breach|, the rubble slope where the wall has fallen (open, rough ground)}{post|, or the goat path cut slantwise up the cliff to the back door (long, one abreast, out of sight of the gate)}. Rule idea: a creature shoved off the cliff path falls 20 ft; a rope let down from the back door saves the climb.'
  ],
  wards: [
    'Two wards',
    C_FOOT +
      ' An outer yard lies behind the gate; a cross wall with a gate of its own shuts off the inner ward and the keep. When the outer yard is lost the defenders fall back to the cross wall and shoot down into it. Ways in: both gates in turn (two short chokepoints){breach|, the fallen stretch of wall (rubble, then the yard under fire)}{post|, or the back door, which opens behind the fight}. The walk runs unbroken from the outer wall to the inner, so whoever takes a tower can go round above both gates. Rule idea: the inner gate drops on round 3 unless someone holds the winch.'
  ],
  wallkeep: [
    'Keep in the wall',
    C_FOOT +
      ' The keep is a great round tower built into the curtain itself, with halls along the walls and an open yard. From the keep the defenders see the whole yard and the ground outside. Ways in: the gate (then an open yard){breach|, the rubble where the wall is down (slow, but far from the gate)}{post|, or the back door beside the halls (quiet, cover close by)}. The keep has two doors, so it can be entered from the yard and left from the other side. Rule idea: a fire basket on the keep lights a signal; help comes along the road in 5 rounds.'
  ],
  mound: [
    'Keep on a mound',
    C_FOOT +
      ' A round keep stands on a steep mound at the back, a walled yard in front of it. The keep looks over every wall. Defenders give up the yard and hold the stair up the mound. Ways in: the gate and the yard{breach|, the rubble where the wall is down}{post|, or the back door}. The mound is climbed by its stair (fast, watched) or by the bank round the side (steep, out of sight of the keep door). Rule idea: the bank is slick grass; a creature that fails to climb it slides to the bottom prone.'
  ],
  poly: [
    'Eight-sided',
    C_FOOT +
      ' Eight sides with a round tower at each corner, and a separate gate tower on the far side of the {wet|moat|ditch}. Whoever holds the outer gate can be shot at from the walls and cut off by the bridge. Ways in: the gate tower, the bridge and the inner gate (three short fights in a line){breach|, the rubble where the wall is down (open, slow)}{post|, or the small door well round from the gate}. Rule idea: the bridge planks can be pulled up in one round by someone at the inner gate.'
  ]
};
LNOTE.seafort = {
  islet: [
    'Islet and bridge',
    C_FOOT +
      ' It stands on a bare rock off the shore, joined to it by a long timber bridge, with a jetty and boats at the back and a beach on one flank. Archers in the gate towers cover the bridge. Ways in: the bridge (fast, no cover, two abreast), by boat or swimming to the beach{breach| under the broken wall (rubble all the way up)| (then the wall itself)}, or round to the jetty{post| and the water gate} (longest, least watched). Rule idea: the tide rises on round 4 and the beach goes under; anyone still on it is in shallow water.'
  ],
  headland: [
    'Headland',
    C_FOOT +
      ' It fills the end of a point of land. A ditch cuts the neck in front of the gate, and a beach runs along below the wall on one side. Defenders hold the gate towers and shoot down the length of the neck. Ways in: along the neck and over the ditch bridge (fast, narrow, watched), down to the beach and along under the wall (cover under the cliff, soft sand){post|, up the ledge to the back door}{breach|, or over the rubble where the wall has slipped toward the sea}. Rule idea: the bridge is held by two ropes; cutting both drops it into the ditch.'
  ],
  causeway: [
    'Tidal causeway',
    C_FOOT +
      ' A stone-edged road curves out to the gate; a bank of wet sand beside it can be waded, and a stone mole shelters boats on the other side. Defenders watch the road and the last stretch of sand. Ways in: the causeway (dry, fast, in view the whole way), the sand bank (difficult ground, a few stones for cover, comes in on the flank){breach| to the broken wall}, or by boat into the basin{post| and through the water gate}. Rule idea: the tide turns on round 3 and covers the sand a strip at a time, from the middle outward.'
  ],
  rocks: [
    'Two rocks',
    C_FOOT +
      " The road crosses a near rock with a gun tower on it, then a second bridge to the castle. A line of skerries runs beside the bridges. A few archers in the gun tower can hold the first bridge; when it falls they pull back over the second. Ways in: both bridges (fast, past the tower), leaping from skerry to skerry (Athletics, spray and slick rock, behind the tower's back), or by boat to the beach{breach| and the broken wall} or the jetty. Rule idea: whoever takes the gun tower commands both bridges and the gate."
  ]
};
LNOTE.pfort = {
  switchback: [
    'Mesa and switchback',
    C_FOOT +
      ' It sits on a mesa ringed by cliffs. The road climbs to a gate on a terrace half way up, turns under a watchtower and climbs again to the main gate. Sentries hold the terrace; the walls above shoot down on both ramps. Ways in: the road (long, two gates, under fire at each turn), the ledges round the side (Athletics from ledge to ledge){post|, or the goat path at the back, one abreast, up to the small door}{breach|, with the broken wall as a last scramble}. Rule idea: defenders roll rocks down the ramps; anyone on a ramp makes a Reflex save or is knocked prone and slides back.'
  ],
  spur: [
    'Spur',
    C_FOOT +
      ' It holds the end of a high ridge with cliffs on three sides. An outer gate and a tumbledown wall cross the neck, then a ditch, then the main gate. Defenders fall back from the outer gate over the bridge. Ways in: the road (two gates and a bridge), the gap where the neck wall has come down (flanks the outer gate, still on the wrong side of the ditch), the ditch itself, which runs out to the cliff on both sides{post|, or the path up the cliff at the back (long, unwatched)}. Rule idea: the ground between the outer gate and the ditch is marked for the archers on the wall; they do not take range penalties there.'
  ],
  split: [
    'Split rock',
    C_FOOT +
      " A rift cuts the mesa in two. A half-ruined outer ward with a watchtower stands on the near rock; two bridges cross to the castle, a broad one to the gate and a narrow one to the ledge under the wall. Defenders in the ward buy time and pull back over the bridges. Ways in: up the ramp, through the ward and over the broad bridge (straight at the gate), over the narrow bridge (one abreast, partly without rails, out of the gate's line){post|, or round the bottom and up the goat path to the back door}. The floor of the rift is a way through under both bridges, out of sight from above. Rule idea: the bridge ropes can be cut; the narrow one takes a single action, the broad one three."
  ],
  edge: [
    'Cliff edge',
    C_FOOT +
      ' A high plain breaks off in a cliff right across the map and the fort stands on its rim. The walls see for miles over the low ground and very little of the plain behind. Ways in: across the plain to the gate and over the ditch (level, some cover), up the road cut through the cliff (a trench, narrow, watched from the nearest tower){post|, or the path up the cliff to the small door|, or up the broken ledges in the cliff (Athletics)}{breach|. The fallen stretch of wall is a third way into the yard}. Rule idea: from the low ground the wall-walk has cover against every shot; from the plain it has none on the inside.'
  ]
};
// Settlements. S_HIGH: the high spot every one has, whichever it got.
const S_HIGH =
    '{church| The chapel stands in a raised yard with steps on two sides; archers behind its wall see most of the streets.}{moot| The old moot hill, a steep grass mound with a way up at each end, looks over the roofs.}',
  S_WALL =
    '{wall| A wall with towers rings the town; its gates are shut at dusk{fell|, but one stretch has fallen and never been mended}.}',
  S_EDIT = ' Any house can be re-rolled, unroofed or moved with Buildings ▸ Edit.';
LNOTE.village = {
  crossing: [
    'River crossing',
    'A village that lives off its bridge.{tower| A toll tower stands at one end.} {inn|The inn with its yard stands close by, houses|Houses} line the road and the old ford lies downstream.' +
      S_HIGH +
      " Enemies hold the {tower|tower|nearest houses} and block the bridge with a cart. Ways in: over the bridge (fast, one narrow front{tower|, under the tower}), by the ford (slow, wet gravel, no cover, comes in behind the houses) or over the plank footbridge upstream (one at a time, out of sight). Rule idea: the toll keeper's bell rings on round 1; anyone still on the bridge on round 3 is caught between two sides."
  ],
  crossroads: [
    'Crossroads',
    'Two roads meet at a green with a well and a great tree, but not quite head on, so no one can see straight through. Smithy and shop by the roads, back lanes behind the gardens.' +
      S_HIGH +
      ' Enemies hold the {inn|inn, whose yard can be left by the gate or the back|houses round the green}. Ways in: along either road (fast, open, seen from the green), by a back lane (long, garden fences and sheds for cover) or house to house through doors and windows. Rule idea: villagers run for the {church|chapel|green} and block lines of fire for two rounds.'
  ],
  mill: [
    'Mill',
    'A stream is dammed above the village; the pond feeds a race that turns the mill wheel and cuts the place in three. Planks and small bridges join the parts.' +
      S_HIGH +
      ' Enemies hold the mill, with water on both sides of it. Ways in: down the street and over a bridge (fast, two abreast), along the top of the dam (high, narrow, no cover), or by the ford below the race and up between the houses (slow, hidden by the banks). Rule idea: opening the sluice (Athletics or Crafting, two actions) empties the pond: the stream and race are deep, fast water for two rounds, then shallow.'
  ],
  mine: [
    'Mine',
    'Company houses in a row under a hillside. A tramway runs from the tunnel over the yard to the spoil heap; a crane, timber and carts stand about. The old workings come out again further along the hill, behind everyone.' +
      S_HIGH +
      ' Enemies hold the yard from behind the carts and the {inn|inn across the street|office}. Ways in: up from the street (short, between buildings), over the spoil heap (loose stone, higher than the yard) or by the footpath under the hillside, then through the old tunnel (dark, half fallen in, comes out at the mine mouth). Rule idea: a loaded tram car stands at the top; a shove sends it down the track into anyone on the rails.'
  ]
};
LNOTE.town = {
  market: [
    'Market town',
    'The main street widens into a long market place with an open hall at one end and stalls round it. Alleys run out of its back corners to lanes behind the houses.' +
      S_HIGH +
      S_WALL +
      ' Enemies hold the raised floor of the hall. Ways in: along the main street (fast, open, stalls for cover), by the side streets at either end (short, one from each side) or through the back lanes and alleys (longest, hidden until the last few steps). Rule idea: the market is full; the crowd is difficult ground until it has cleared on round 3.'
  ],
  crossing: [
    'Bridge town',
    'A stone bridge leads straight into the market square{tower|, a toll tower at the far end}{two|, with a second quarter on that bank}. A riverside street with steps down to the water, and lanes behind.' +
      S_HIGH +
      S_WALL +
      ' Enemies hold the {tower|tower and the |}bridge head. Ways in: over the bridge (fast, a narrow front), by the old ford (slow, open to bows from the riverside street) or over the small footbridge and through the lanes (one at a time, out of sight). Rule idea: a barge under the bridge can be boarded from the parapet, or set alight.'
  ],
  crossroads: [
    'Crossroads town',
    'Four paved streets meet at a square, the north and south ones out of line with each other. Rows of houses stand close along them, with yards and lanes behind{inn|, and a coaching inn has a court with two ways out}.' +
      S_HIGH +
      S_WALL +
      ' Enemies hold the square from the houses round it. Ways in: any of the four streets (fast, each seen from the square), the lanes that run behind all four quarters (cover, corners) or through the houses, front door to back. Rule idea: a carter has left a wagon across one street; it takes two actions to move and gives cover to both sides.'
  ],
  gate: [
    'Castle town',
    'The main street climbs from the town gate through the market to a castle. The town wall runs from the castle right round the houses.' +
      S_HIGH +
      ' Enemies hold the castle gate and look down on the market. Ways in: the town gate and the main street (fast, straight at the castle), the side gate and the lanes (longer, houses for cover){fell|, over the stretch of wall that has come down (rubble, unwatched)} or by the small door in the wall on the other flank (one at a time). The walls can be walked from tower to tower. Rule idea: the castle shuts its gate on round 3; until then the bridge over the ditch is the prize.'
  ],
  harbour: [
    'Harbour town',
    'Streets run down from the houses to a paved quay with warehouses, piers and a fish market.{beach| Past the end of the quay is a beach with boats drawn up.}' +
      S_HIGH +
      S_WALL +
      ' Enemies hold the square between the warehouses. Ways in: down the main street (fast, open), through the alleys between the warehouses (narrow, dark, many) or along the quay behind the stacked cargo{beach|, from the beach|, or by boat}. Rule idea: a stack of crates can be pushed over (Athletics) onto the next square, which becomes difficult ground.'
  ]
};
LNOTE.hvillage = {
  crossroads: [
    'Crossroads on a slope',
    'Lanes meet at a green cut into the hillside. Banks part the terraces; steps climb them where the lanes do, and at the ends they fade into slopes a cart can take.' +
      S_HIGH +
      ' Enemies hold the top of the steps and shoot down. Ways in: up the steps (short, exposed), round by the slope at either end (long, gardens for cover) or straight up the bank (Athletics). Rule idea: a cart breaks loose at the top and rolls down the lane, one move a round.'
  ],
  mill: [
    'Hillside mill',
    'A dam holds a pond on the terrace above; the race drops past the mill wheel and back to the stream at the bottom of the village.' +
      S_HIGH +
      ' Enemies hold the dam, one level above the mill. Ways in: the street and its bridges (fast, seen from the dam), the steps beside the dam (short, one narrow front) or round by the slope above the pond (long, behind them). Rule idea: opening the sluice (Athletics or Crafting, two actions) sends deep, fast water down the race for two rounds.'
  ],
  mine: [
    'Mine on the hill',
    'A mine yard on the top terrace with its tunnel, tramway and spoil heap; the street and the company houses on the levels below.' +
      S_HIGH +
      ' Enemies hold the yard and its edge, a level above the street. Ways in: up the steps from the street (short, exposed), up the loose stone of the spoil heap (slow, from the side) or by the footpath under the hillside and through the old workings (dark, half fallen in, comes out behind them). Rule idea: rock tipped over the edge of the heap knocks prone anyone below who fails a Reflex save.'
  ]
};
LNOTE.htown = {
  market: [
    'Market on the hill',
    'A long market place on a level half way up, houses and lanes on the terraces above and below, steps between them and a cart road round the ends.' +
      S_HIGH +
      S_WALL +
      ' Enemies hold the terrace above the market. Ways in: along the main street (level, then up the steps under fire), by the lanes on the upper terrace (long, comes in beside them) or up through the yards from below. Rule idea: washing lines and awnings hang over the steps; cutting one down blinds and slows whoever is under it for a round.'
  ],
  crossing: [
    'Bridge under the hill',
    'The bridge and the market lie at the bottom, and the town climbs away from the river in terraces.' +
      S_HIGH +
      S_WALL +
      ' Enemies hold the {tower|tower at the |}bridge and archers stand on the first terrace. Ways in: over the bridge (fast, seen from above), by the ford (slow, then up through the lanes) or over the footbridge to the foot of the steps (one at a time). Whoever takes the first terrace looks down on the square. Rule idea: barrels rolled down the steps knock over anyone in the way.'
  ],
  gate: [
    'Castle on the height',
    'The main street climbs in steps, first to the market, then to the houses under a castle on the brow; the town wall runs from it round them all.' +
      S_HIGH +
      ' Enemies hold the brow in front of the castle gate. Ways in: up the main street and its two flights of steps (short, in full view), by the side gate and the lanes under the wall (longer, houses for cover){fell|, over the fallen stretch of wall (rubble, unwatched)} or by the small door on the other flank. Rule idea: the castle shuts its gate on round 3; until then the bridge over the ditch is the prize.'
  ]
};
LNOTE.harbour = {
  quay: [
    'Straight quay',
    'A paved quay with piers, cranes and stacked cargo, warehouses behind it and the town behind them.{beach| At one end the quay gives way to a beach with boats drawn up.}' +
      S_HIGH +
      ' Enemies stand among the cargo, with a lookout on a pier. Ways in: along the quay (open, crates for cover), through the alleys between the warehouses (narrow, hidden) or by boat to a pier{beach| or the beach}. Rule idea: a stack of crates can be pushed over (Athletics) onto the next square, which becomes difficult ground and knocks prone anyone in it.'
  ],
  river: [
    'River mouth',
    'A river runs into the sea between two quays, and one stone bridge joins them. Boats lie moored along both sides; a customs tower stands by the bridge.' +
      S_HIGH +
      ' Enemies hold one bank and the tower. Ways in: over the bridge (fast, narrow, under the tower), over the planks upstream (one at a time, out of sight) or from boat to boat across the stream (Acrobatics, wet, right behind the warehouses). Rule idea: cutting a mooring rope sets a boat, and anyone in it, drifting out to sea 10 ft a round.'
  ],
  basin: [
    'Basin',
    'A stone breakwater curls round the moorings, with a watch-house at its tip and a gap for ships.' +
      S_HIGH +
      ' Enemies hold the watch-house and the quay; they see each other but are far apart. Ways in: down through the town to the quay (alleys, cover), out along the breakwater (long, narrow, no cover but the boulders) or by boat through the gap, under the watch-house. Rule idea: a chain can be winched up across the gap in two rounds; no boat passes while it is up.'
  ],
  cliff: [
    'Under the cliff',
    'A narrow quay with warehouses lies at the foot of a cliff, the town and its market on top. Broad steps and a narrow flight join the two, and a cart ramp climbs one end.{beach| Beyond the quay is a beach under the rock.}' +
      S_HIGH +
      ' Enemies hold the edge above and shoot down at the quay. Ways in: up the broad steps (short, exposed), up the narrow flight further along (one or two abreast, less watched), or round by the ramp (long, sheltered by the wall of rock). Rule idea: the crane on the edge can lower or lift two people and their gear in one round.'
  ]
};
LNOTE.cross = {
  four: [
    'Four ways',
    'Four roads meet in open country, with a well and an old stone post, a few houses and {inn|an inn|a smithy} on the corners.' +
      S_HIGH +
      ' Enemies wait behind the hedges and in the houses. Ways in: any road (fast, open), along the hedges and garden walls (cover most of the way) or by the paths that cut two of the corners (longer, behind the houses). Rule idea: travellers come down one of the roads each second round, and each side has to decide what to do with them.'
  ],
  stagger: [
    'Staggered',
    'Two side roads join the main road at different places, so no one can see straight through. The fight is for the stretch between them.' +
      S_HIGH +
      ' Enemies hold {inn|the inn|the houses} beside that stretch. Ways in: along the main road from either end (fast, open), down a side road (hidden until the corner) or by the path that joins road to road behind the houses. Rule idea: a messenger will ride through on round 4 and must not be stopped, or must.'
  ],
  fork: [
    'Fork and toll house',
    'The main road splits in two. Just before the fork a toll house and a small tower bar the way, with a gate between them.' +
      S_HIGH +
      " Enemies hold the gate and the tower. Ways in: straight at the gate (fast, narrow, the tower beside it), by the smugglers' path through the wood (long, good cover, comes out past the fork) or by the drovers' track on the open side (wide, seen from the tower). Rule idea: the gate drops with one action and takes two to raise."
  ],
  sunken: [
    'Sunken lane',
    'One road runs in a deep cutting worn by years of carts; the other goes over it on a bridge.' +
      S_HIGH +
      ' Enemies wait on the banks and on the bridge, above the lane. Ways in: along the lane (hidden from the fields, a trap under the bridge), over the top road (fast, open, level with them) or up the short tracks from the lane to the fields on either side. Rule idea: from the bank, creatures in the lane have no cover; from the lane, those on the bank do.'
  ]
};
LNOTE.pass = {
  lake: [
    'Lake valley',
    'A valley between snowy flanks that do not match: steep steps on one side, a wide shelf on the other. The road skirts a frozen lake{hut|, and a stone hut stands beside it at the narrowest place}. Enemies hold the shore road and keep a lookout on the shelf above. Ways in: along the road (fast, between the lake and the rock), straight over the ice (short, slippery, no cover but the pressure ridges and trapped boats), up a gully and along the shelf (a climb, then height over the road), or over the steep side (slowest, unwatched). Rule idea: the ice cracks under anything Large, and a creature that falls there slides 10 ft on.'
  ],
  saddle: [
    'High saddle',
    'The road climbs from both sides to a crest between rock walls{hut|, where a roofless shelter still gives a corner out of the wind}. Whoever holds the crest sees both roads, and neither side sees the other until they are on it. Ways in: up the road (steady, seen all the way), up a gully on either side of it (steep, comes out at the edge of the crest), or along the rock wall and down (longest, from above). A side that is thrown back has the slope and the drifts to regroup behind. Rule idea: the wind on the crest gives ranged attacks from below a -1 penalty until round 4, when it drops.'
  ],
  switch: [
    'Switchback',
    'The road zigzags up one flank, turning back above itself, with a stream in a ravine at the bottom. Raiders have dragged a cart across the middle leg and wait on the leg above it. Ways in: up the road, leg by leg (easy going, under fire from the next leg each time), straight up a gully between two legs (steep, loose stone, skips the block), or round by the top and down (long, takes the raiders from behind). Whoever is higher has the edge everywhere, and there is always a leg higher. Rule idea: a boulder pushed off a leg rolls down over the road below it: everyone in its line makes a Reflex save.'
  ],
  gate: [
    'Ruined gate',
    'An old wall closes the narrows{tower|, with a tower standing beside the gate|, its gate towers fallen}. On the other side of the gate the wall has come down in a heap of stone{hut|, and the watch keep a hut just behind it}. Enemies hold the gate and the walk on the wall. Ways in: through the gate (short, two abreast, from above on both sides), over the fallen stretch (slow, stones for cover), up the goat track over the shoulder and down behind (long, one abreast, a view onto the wall), or up the scree on the far shoulder. The walk is reached by stairs from behind. Rule idea: more stone comes down on round 3 and closes the breach or opens it wider, whichever helps the side that is losing.'
  ]
};
LNOTE.ambush = {
  cut: [
    'Cutting',
    'A road worn down between two banks that do not match: one high and wooded{two| in two steps}, one low with open fields behind it. A cart and felled logs block it. Ambushers wait on the high bank and a few lie on the low one to close the trap. Ways out: up a gully onto the high bank (into the wood, among them), over the low bank (easy, then open fields with little cover), over the block (short, they expect it), or back the way you came. Rule idea: the ones on the low bank run if the high bank is lost.'
  ],
  bend: [
    'Blind bend',
    'The road turns sharply round a wooded bluff, and the block is just past the corner, seen only when it is too late to turn a cart. Ambushers hide on the bluff over the road{two| and higher up in the trees}, with one or two on the rise across from it to shut the road behind. Ways out: up the path that cuts across the bluff (steep, through them), round the back of the bluff (long, the trees hide you), over the stream and into the wood beyond (open for a few squares, then safe), or through the block. Rule idea: a scout who leaves the road before the bend sees the block from the top of the bluff.'
  ],
  broken: [
    'Broken bridge',
    'The middle of the bridge has gone into the stream and a cart stands stuck in front of it. The ambushers lie on a wooded knoll on the far bank. Ways over: the old ford, a little way along, with a track that loops round to it (slow water, no cover in the middle), the trunk that has fallen across the stream (one at a time, balance), a leap from the broken end of the bridge (short, right under the knoll), or down the bank and through the water. The knoll can be climbed from behind. Rule idea: the ambushers have loose planks ready and can cross to finish the job if the fight goes their way.'
  ],
  hill: [
    'Hillside road',
    'A road along a hillside: a cliff above it, a drop below, a cart and logs across the middle. Ambushers shoot from the top of the cliff and roll stones down. Ways out: down one of the paths into the wood below (close cover, out of their sight, but going away from the road), up a gully behind the cliff (steep, comes out beside them), along the foot of the cliff where they cannot see you, or over the block. Rule idea: a creature shoved off the road goes down to the lower slope; those above have to come down to follow.'
  ]
};
LNOTE.cliff = {
  ledge: [
    'Ledge road',
    'A road along a ledge, a sheer drop on one side and cliffs on the other, a railing on the edge with gaps in it.{shrine| A shrine is cut back into the rock.} Enemies hold the ledge in front of {shrine|the shrine|the narrowest place} and the shelf above it. Ways in: along the road from either end (fast, no way to step aside), up the gullies at the ends and along the path on the shelf (longer, comes out over their heads), or up the short stair {shrine|beside the shrine |}(quick, one pair at a time). Rule idea: a creature shoved through a gap in the railing goes over the edge unless it succeeds at a Reflex save to grab the lip.'
  ],
  levels: [
    'Two levels',
    'The road runs along the drop, turns back on itself and climbs to a second ledge above the first.{shrine| A shrine is cut into the rock at the upper level.} Enemies hold the upper road and shoot down on the lower one. Ways in: round the turn (easy grade, long, in view from above), up the stair between the ledges (short, a chokepoint), up the break in the rock further on (a scramble, no one watches it), or from the high ground down onto them. Under the lip of the upper road the lower one is out of their sight. Rule idea: something heavy pushed off the upper road lands on the lower.'
  ],
  washed: [
    'Washed out',
    'A stream has cut the road away and falls over the edge through the notch it has made; a few planks still reach out into the gap. Enemies hold the road on the far side and the log bridge above. Ways over: the path round above and over the stream on planks (long, uphill, a narrow bridge), down through the broken rock in the notch and up the other side (short, wet, loose stone, no shelter from above), or a leap from the end of the road. Rule idea: the notch is slick; a creature that falls there slides toward the edge a square each round until it stands up or grabs hold.'
  ],
  head: [
    'Headland',
    'The road turns round a headland above the drop, so each end is blind to the other. A barricade stands at the point{shrine|, with a shrine cut into the rock near it}. Enemies hold the turn and have someone on top of the bluff who can see both ways. Ways in: along the road from either side (fast, blind until the last few squares), over the top by the path (a climb, then height over the turn), or up the easy slope behind the bluff (long, through the trees). Rule idea: two groups that come round from both ends at once meet the barricade from its open side.'
  ]
};
LNOTE.chasm = {
  bridge: [
    'One bridge',
    'A chasm of lava splits the map. A timber bridge crosses it, held at one end by a barricade, crates and a tent.{stub| Along the rim a stone bridge has fallen, its stubs reaching out over the drop.} Further on the sides come close enough to jump. Ways over: the bridge (short, under fire the whole way), the jump at the narrows (Athletics, far from the fight, then a walk back along the rim) or from stub to stub (a long leap, but it lands on their flank). There is a rise to shoot from on either bank. Rule idea: the bridge burns: fire spreads one square a round once it is lit, and burning squares give way.'
  ],
  dogleg: [
    'Dog-leg',
    'A chasm of lava bends sharply, and the point of land inside the bend stands high over two bridges, one timber and one of broken stone. From the point an archer covers both. Ways over: the timber bridge (whole, held by a barricade), the stone one (a square is missing: jump it, or lay a plank), or a dead trunk across a narrow place out on one arm (Acrobatics, out of the way, unwatched). From one bridge you can shoot along the chasm at people on the other. Rule idea: enemies hold only one bridge at a time and shift across the point as the party does.'
  ],
  fork: [
    'The fork',
    'A chasm of lava splits in two and leaves three pieces of land, with a bridge between each pair: timber, stone and a narrow one without a rail. Enemies camp at the end of one bridge under a rock with a view of all three. Ways in: straight over their bridge (short, held), or over the two others and in from the side (twice the distance, no barricade, a narrow crossing at the end). Whoever is driven off one piece of land has two bridges to leave by. Rule idea: each round roll for one of the bridges; it shakes, and anyone on it is off balance until their next turn.'
  ],
  pillars: [
    'Rock pillars',
    'A wide chasm of lava with two flat-topped stacks of rock standing in it. One is reached by a footbridge one square wide on each side, the other by a broad bridge of planks with one missing. Enemies hold the far end of the broad bridge. Ways over: by the broad bridge (two abreast, a gap to jump), by the footbridges (single file, no one watches it well), from rock to rock between the stacks (leaps, over the lava), or the narrow place far along the rim (long way round). The stacks make good shooting platforms with poor ways off. Rule idea: a footbridge can be cut in two actions by someone at either end.'
  ]
};
LNOTE.cove = {
  bay: [
    'Deep bay',
    'A beach under sea cliffs{two| that rise in two steps}, a wreck in the shallows, cargo stashed in a sea cave. Smugglers hold the beach and keep a lookout on the clifftop. Ways in: down the path at one end of the bay (easy, one abreast, watched), down the broken gully at the other end (steep, loose, out of sight of the camp), by the beach round the point (long, soft sand), or by boat to the wreck and wading in. They have the cave to fall back to and the boat to leave by. Rule idea: the tide comes in every few rounds and takes a square of beach each time.'
  ],
  twin: [
    'Twin coves',
    "Two small coves with a headland between them; a camp and a sea cave in one, a wreck in the other.{arch| The sea has cut right through the headland, and the rock still joins over it in an arch.} Smugglers in the camp cannot see what happens by the wreck. Ways in: down the path into the camp's cove (short, watched), down into the other cove and over the neck of the headland (longer, comes in above the tents){arch|, through the arch by swimming or wading (hidden, cold, one at a time)}, or down the cliff on ropes. Rule idea: a lamp on the headland is seen from both coves and from the sea; whoever holds it can call a boat."
  ],
  bar: [
    'Wreck on the bar',
    'A stream comes down a small valley to the sea, and a ship lies broken on the sandbar off its mouth. The smugglers camp on the beach and work the wreck. Ways in: down the valley track (easy, fast, high ground on both sides of it), down the paths on the cliffs to either side, or along the beach. Ways out to the wreck: over the drowned spit (wading, wide), over the weedy stones (quick, slippery, balance), or by boat. Rule idea: on round 4 the tide covers the spit; anyone on the bar has the stones, the boat or a swim.'
  ],
  stair: [
    "Smugglers' stair",
    "High sea cliffs with one pocket of sand in them: a jetty, a deep cave full of cargo, a path cut slantwise up the rock and a crane at the top to lift the goods. Smugglers hold the beach, and two work the crane. Ways in: down the cut path (one abreast, a long time in view), down the crane's rope (fast, alone, lands beside the cave), along the foot of the cliff over the rocks (slow, wet, unseen), or by boat to the jetty (open water, then planks). Rule idea: the crane lifts or lowers one creature or crate 20 ft for one action, for whoever holds the handle."
  ]
};
for (const k of ['village', 'town', 'hvillage', 'htown'])
  for (const l in LNOTE[k]) LNOTE[k][l][1] = LNOTE[k][l][1].replace(' Ways in:', S_EDIT + ' Ways in:');
// The note for the scene at place k of what is on the map: {n: layout name or '', t: text}
function noteOf(q, k) {
  const nm = q.s[k],
    v = ((q.l || [])[k] || '').split('.'),
    N = (LNOTE[nm] || {})[v[0]];
  if (!N) return {n: '', t: SNOTE[nm] || ''};
  // innermost braces first, so one may stand inside another
  let t = N[1];
  for (let i = 0; i < 4 && t.includes('{'); i++)
    t = t.replace(/\{(\w+)\|([^{}|]*)(?:\|([^{}|]*))?\}/g, (m, f, a, b) => (v.includes(f, 1) ? a : b || ''));
  return {n: N[0], t};
}
// Places people built
LNOTE.fort = {
  square: [
    'Square fort',
    'A square fort laid out by the book: a bank and palisade behind a muddy ditch, watchtowers over the gate and at the back corners, barracks behind. The trees have been cut back on every side. The garrison stands on the bank behind the stakes and keeps its reserve by the fire. Ways in: the road and the gate (short, off centre, under both towers), the back door (quiet, one at a time, watched from a corner tower){breach|, or the stretch where the palisade has come down (the bank has slumped into the ditch: slow going, then a wide gap)|, or over the stakes with ropes (slow, away from the towers)}. Stumps and folds in the ground are the only cover on the way. Rule idea: the gate can be barred with two actions; a fire arrow sets a length of palisade alight, and it falls in 3 rounds.'
  ],
  ring: [
    'Ring on a knoll',
    'An oval palisade round the top of a low knoll, a long hall and huts inside. The road winds round the foot of the knoll before it turns up to the gate, and a stream has cut into the slope behind. Defenders follow attackers round from above. Ways in: the road (easy, but it passes under the wall all the way), straight up the slope to the stakes (short, steep, in the open), or up from the stream to the back door (hidden by the bank until the last few squares){breach|. Part of the palisade is down; the gap opens beside the hall}. Rule idea: a cart loaded with stones stands inside the gate; two people can let it go down the road.'
  ],
  bend: [
    'River bend',
    'A tongue of land in a bend of the river, walled only across its neck. The river does the rest of the work. Defenders put nearly everyone on the neck and one pair of eyes on the water. Ways in: the gate in the neck (short, everyone is there){breach|, the gap in the palisade beside it (rubble and mud, still in front of the line)}, the wading place round the side of the tongue (slow, waist deep, out of sight), or by boat to the landing at the tip. The bluff across the river looks down into the yard and is a fine place for bows on either side. Rule idea: the river pulls a swimmer 10 ft downstream at the end of each turn.'
  ],
  mound: [
    'Mound and yard',
    "A timber tower on a steep mound, a walled yard at its foot, one ditch round both and a gangway between them. When the yard is lost the defenders pull back up the gangway. Ways in: the yard gate, then the gangway (two chokepoints one after the other){breach|, the broken stretch of the yard's palisade (rubble, skips the gate)}, or the goat's way up the back of the mound (a scramble, comes out behind the tower where the stakes have rotted). Rule idea: the first planks of the gangway can be pulled up with three actions, which leaves a 10 ft gap."
  ]
};
LNOTE.camp = {
  ring: [
    'Ring of tents',
    "A clearing in the forest: tents in a loose ring, the cook's fire to one side, stores by the biggest tent and a rocky knoll where a lookout sits. Bandits sleep in the tents; two are always awake. Ways in: the trail (fast, but it is crooked and trunks have been felled across it), through the trees (slow and quiet, right up to the tent backs), or over the knoll (take the lookout first and the whole camp is below you). The way out only they know leaves on the far side. Rule idea: each round of noise wakes one more tent until someone silences the horn."
  ],
  rows: [
    'Halted train',
    'A baggage train stopped beside the road: wagons drawn up in a line, two rows of tents behind them, fires at the ends and horses tethered at the back. The guards treat the wagons as their wall. Ways in: through the gap between the wagons (short, everyone looks there), round the end of the line (a longer run, past a fire), or from the woods behind through the horse lines (cover all the way, but the horses give you away). The bank across the road has a sentry and looks over the wagons. Rule idea: cut the rail and the horses bolt through the tents: everyone in the lane makes a Reflex save.'
  ],
  bluff: [
    'Under the bluff',
    'Tents pitched close under a bluff, out of the wind, with a spring at its foot. The lookout has a fire and a windbreak on top. Below, the fighters keep their backs to the rock. Ways in: across the open front (quick, seen from above), along the foot of the bluff from the side (cover from the lookout, narrow), or up the path round the end or the gully behind the tents to take the top first (long, one abreast in the gully). Whoever holds the top rules the camp, and there are three ways up to it. Rule idea: loose stone along the edge: two actions send a slide onto the tents below.'
  ],
  stream: [
    'Both banks',
    "A camp on both banks of a stream: most tents on the near side, the chief's on a knoll across the water, a bridge of two trunks between. If the near side falls, the rest cross and hold the bank. Ways in: down the trail into the lower camp and over the trunks (direct, then a one-lane bridge), the ford a little way along (wider, slow, in sight of the knoll), or through the forest to the far bank without touching the lower camp (longest, comes out behind the chief). Rule idea: the trunks can be levered into the stream with three actions by two people."
  ]
};
LNOTE.farm = {
  yard: [
    'Walled yard',
    'House, barn and byre round a walled yard, the road at its gate, a garden, an orchard and hedged fields against the back. Raiders hold the yard and have a bow in the barn door. Ways in: the gate (fast, straight into the yard), through the orchard and over the low wall (trunks for cover, slower), along the hedges between the fields (hidden most of the way, long), or through the byre, which has a door on both sides. Defenders who lose the yard have the house. Rule idea: the barn catches fire and burns more each round; the animals inside have to go somewhere.'
  ],
  lane: [
    'Along the lane',
    'A long farm strung out beside a lane, buildings on alternate sides, narrow hedged fields running back from each. The fight goes from yard to yard. Ways in: up the lane (fast, a new corner every few squares), behind the buildings through the crops (hidden until you stand up), or by the green way round the back between the fields (longest, comes in at the far end). Every building covers the next, so there is always somewhere to fall back to. Rule idea: standing crops hide anyone who goes prone, and burn in two rounds once lit.'
  ],
  moat: [
    'Moated house',
    'An old house on a square island with its barn and orchard; a stream fills the moat. One bridge leads over in front and a plank behind. Raiders watch the bridge from the upper windows and have forgotten the plank. Ways in: the bridge (short, one lane, in front of the house), the plank behind the orchard (one at a time, trees on the far side), or through the corner where the moat has silted up (slow, muddy, no one looks there). Rule idea: the plank can be pulled in with one action by anyone on the island.'
  ],
  hill: [
    'Hill farm',
    'A farm on terraces: house and yard in the middle, the barn below with its back dug into the slope, stone walls along every step. The lane climbs across the fields to both. Whoever stands a terrace higher has the edge. Ways in: up the lane (easy, crosses in front of every wall), up the stone steps beside the barn (short, one at a time), or by the broken flight in the far corner and down on the yard from above (long, unwatched). The terrace walls are cover for both sides. Rule idea: from the upper bank it is one step onto the barn roof; the thatch holds two people, not three.'
  ]
};
LNOTE.ruins = {
  temple: [
    'Temple court',
    'A temple open to the sky: a walled forecourt, a hall of columns, and a shrine on a high podium at the end. Something still keeps the shrine; its servants wait among the columns. Ways in: through the forecourt and up the front steps (wide, straight, columns to hide behind), the narrow stair at the back of the podium (one at a time, close to the altar), or the side where the podium has slumped into a slope of stone (hard going, no one expects it). The fallen stretches of the court wall let you leave the axis early. Rule idea: a cracked column can be brought down across the hall with an Athletics check: 15 ft of rubble and a Reflex save.'
  ],
  street: [
    'Lost street',
    'A paved lane between the shells of houses, a small square with a dry fountain in the middle. {tall|One house still has its upper floor: a stair inside leads to it, and the rubble of the house next door makes a second way up. |}Scavengers, or what they woke, hold the square. Ways in: down the lane (fast, doorways on both sides), from house to house through the broken walls (cover all the way, slow), or by the alleys that come in behind the square. Every shell has at least two ways out. Rule idea: old floors: a Large creature, or two in one square, breaks through into the cellar.'
  ],
  villa: [
    'Villa',
    'Rooms round a garden court gone wild, with a columned walk and a green pool. One wing has fallen flat; the corner tower beside it still has its upper floor. The new tenants live in the good wing and shoot from the tower. Ways in: the avenue and the front door (straight through to the court), over the fallen wing (a bank of rubble, open to the tower), or room by room round the court (doors and corners, slow and safe). The tower has its old stair inside and the rubble outside. Rule idea: brambles in the garden catch: a failed Reflex save when shoved into them means immobilized until an Escape.'
  ],
  baths: [
    'Sunken baths',
    'A great pool sunk below the ground, a broad walk with columns round its rim, halls on both sides and the old cistern standing above everything. Whatever lives here lies in the green water; its followers keep to the rim. Ways in: from the road onto the walk (short, then you look down on the pool, and so do they), through the side halls (cover, two doors), or along the drain, which comes out at the bottom of the pool under the walk (narrow, muddy, unseen). Three ways lead down into the pool, two of them stairs. The cistern is the best place for bows and can be climbed from two sides. Rule idea: the mud round the water is difficult terrain and holds what stands still: Athletics to pull free.'
  ]
};
LNOTE.hill = {
  round: [
    'Round hill',
    "A hill that rises in uneven steps to a broken tower. The cart track winds once round it as it climbs; the old stair goes straight up another side and a sheep path up a third. The defenders walk the top and look down on the track all the way. Ways in: the track (easy, long, seen from above), the stair (short, worn, one flight at a time), or the gully (rough, some cover). Each step of the hill is a line to fall back to. Rule idea: stones are piled at the edge of the tower's wall; an Interact action rolls one down the slope below."
  ],
  ridge: [
    'Long ridge',
    'A long ridge that climbs to a ruin at its high end. The easy way is along the crest, step by step, with the ruin in sight the whole time. Ways in: along the crest (gentle, open, three steps to fight for), up the gully halfway along the flank (steep, joins the crest behind the first step), by the slanting path on the other flank, or up the stair cut in the rock at the high end (hardest, right under the walls). Rule idea: wind across the crest: a creature that ends a jump or is shoved there moves 5 ft further toward the lee side.'
  ],
  crag: [
    'Crag',
    'A long gentle slope on one side, a sheer drop on the other, and the ruin at the very edge. A tumbled field wall and bands of rock cross the slope. The defenders watch the slope and trust the drop. Ways in: up the old road (easy, open near the top), from wall to rock band to wall (slower, always something to crouch behind), along the ledge that climbs across the face (one abreast, a fall on one side), or up the chimney right under the walls (a scramble, comes out beside the tower). Rule idea: near the edge a shove is worth more than a blow: a creature pushed off takes the fall, but can Grab an Edge.'
  ],
  twin: [
    'Twin hills',
    'Two hills with a road through the gap between them: a ruined tower on the higher, an old ring bank with a cold beacon on the lower. The two tops look straight at each other. The enemy has the tower and a few bows behind the ring bank. Ways in: from the road up the path to the tower (short, seen from both hills), up the gully at the back (long, out of sight of the lower hill), by the steps on the inner side (steep), or take the lower hill first and shoot across. Rule idea: the beacon can be lit with a torch and two rounds of work; whoever it was meant for comes.'
  ]
};
LNOTE.grave = {
  yard: [
    'Old yard and new',
    'An old round graveyard, raised high by centuries of burials, and the square new one added below it, inside one wall. The crypt stands on the old ground, among leaning stones and yews. The dead come up in the new yard; what calls them stands at the crypt. Ways in: the main gate, then the steps up the retaining wall (direct, two narrow places), the small gate at the back of the old yard (quiet, close to the crypt), or where the wall has fallen and up the slumped bank (rubble, some cover). Open graves are a trap for the hurried and a trench for the clever. Rule idea: consecrated ground: undead in the old yard cannot be made off-guard until the crypt door is shut and blessed.'
  ],
  terraces: [
    'Terraces',
    'A burial ground in terraces up a hillside, a stone wall under each and the crypt at the head. The stairs are never one above another, so every terrace has to be crossed from end to end. Ways in: up through the gate, stair by stair (steady, seen from above the whole way), up the trodden banks at the ends of the walls (steep, out of the way), or down from the small gate at the top (a long way round, right beside the crypt). Rule idea: a terrace wall is weak where it bulges: Athletics or a heavy blow brings down 10 ft of it, graves and all, on whoever stands below.'
  ],
  chapel: [
    'Roofless chapel',
    'Rows of graves curve round a chapel without a roof. The tower has lost its top but not its floor: a stair inside the nave and the rubble outside both lead up to it. Cultists use the altar; one keeps watch on the tower. Ways in: any of the three gates (each path bends round the graves before it reaches a door), over the low wall anywhere (slow, headstones for cover), or into the nave where its side has fallen. Fresh graves lie in rows on the cold side. Rule idea: the bell still hangs by one strap. Struck, it deafens everyone within 30 ft for a round and wakes the fresh graves.'
  ],
  avenue: [
    'Avenue of tombs',
    'A sunken lane between mausoleums built into its banks, opening round an old tree in the middle. From the lane they are walls; from the bank behind you can step straight onto their roofs. The guardians stand in the lane, the archers on the roofs. Ways in: down the lane from either end (fast, overlooked), along the banks among the graves (slower, level with the roofs), or by the narrow stairs and the slip where the bank came down, to change from one to the other. Two of the tombs stand open. Rule idea: a mausoleum door slams when something living steps inside: Thievery or Athletics to open, and it is not empty.'
  ]
};
LNOTE.circle = {
  ring: [
    'Open ring',
    'A ring of standing stones on a low rise, one or two fallen, a flat altar in the middle and long barrows round about in tall grass. Cultists, or the dead from the barrows, hold the circle. Ways in: up the path through the gap (open, fast), through the long grass (hidden, slow), or over a barrow (climb its end and you look down on the ring, but what sleeps there may wake). Rule idea: at the height of the rite the altar pulses each round: creatures in the ring take a little void damage, or gain temporary Hit Points if they serve it.'
  ],
  henge: [
    'Henge',
    'A ring of stones inside a deep ditch, with the earth from it thrown up in a bank outside. Two causeways lead through. The bank looks down on everything inside, and anyone can walk up it from the fields. Ways in: over a causeway (level, narrow, tall stones on both sides), over the bank and through the ditch where it has silted up (rough, two places), or hold the bank and shoot (safe until they come out to you). The ditch is a bad place to be. Rule idea: while the rite goes on nothing dead can cross the ditch, in either direction, except by a causeway.'
  ],
  knoll: [
    'On the knoll',
    'The ring stands on a steep knoll. An avenue of paired stones climbs the one gentle side; the others are steps of turf and rock. The celebrants face the avenue. Ways in: up the avenue (easy, stone to stone, in full view), up the slip on one side (steep, loose), or by the path at the back (one abreast, comes out behind the ring). A barrow beside the avenue gives bows a place level with the slope. Rule idea: each pair of stones the party passes hums louder. At the last pair everyone inside knows how many are coming.'
  ],
  stream: [
    'Broken by the stream',
    'A stream has eaten into the hill below an old ring: the bank has slipped, and part of the circle lies in the water. What it was keeping shut is not quite shut any more. Ways in: over the ford and round by the easy ground (long, dry, a path all the way), straight up the slip from the stream (short, loose earth, fallen stones to hide behind), over the stepping stones and up the far gully (one at a time), or along the high ground from behind. The barrow across the water looks into the gap. Rule idea: fast water: difficult terrain, and a creature knocked prone in it is carried 10 ft downstream.'
  ]
};
LNOTE.quarry = {
  pit: [
    'Open pit',
    'A pit cut square by square into the rock, in benches. A cart ramp runs down one long side, steps are cut in another, and a third has come down in a rockfall. A pillar of bad stone was left standing on the floor. The gang works below; its bows are on the benches. Ways in: the ramp (wide, long, seen from everywhere), the steps (short, one at a time), or the rockfall (hard going, boulders for cover). Whoever has the rim has the best of it, and it is a long way round. Rule idea: the crane at the edge holds a block. Cut the rope and it falls on the square below; ride it and you are down in one action.'
  ],
  hillside: [
    'Hillside cut',
    'A bite taken out of a hillside in two benches, with tips of waste stone run out down the slope in front. The cart road passes along the foot. The foreman and the crane are on the upper bench. Ways in: along the cart road (fast, open, under the bench), over a waste tip (loose stone, level with the bench at its end), up the ramp or the steps to the upper bench, or down from the hill behind (a long way round, above everyone). Rule idea: the face above the bench is undercut: a loud blast or a critical hit against it brings down a 10 ft fall of rock.'
  ],
  flooded: [
    'Flooded pit',
    'The workings went down to water and were given up. A ledge runs round the pit above it, and a rib of rock nobody cut makes a causeway to a platform in the middle. Something has moved in on the platform. Ways in: along the causeway from either side (narrow, one end has crumbled), over the stepping blocks (one jump at a time, water on both sides), down the fall of rock on one side and through the shallows (slow, from low down). From the ledge you can shoot at everything and hide behind nothing. Rule idea: the water is deep and cold; there are only three places to climb out.'
  ],
  twin: [
    'Twin pits',
    "Two pits side by side with a ridge left between them, and the cart road runs along the ridge. One pit is deep and in benches, the other was only begun. The enemy works the deep one and posts a guard on the ridge. Ways in: down the ramp of the deep pit (long, round two sides), down the slip in the ridge's flank (short, loose stone, straight to the floor), or through the shallow pit and over the ridge (out of sight until the top). Hold the ridge and you hold both. Rule idea: the ridge is going: when two Large creatures or a cart stand on the slipped part, it drops another 10 ft."
  ]
};
LNOTE.bones = {
  basin: [
    'Where it fell',
    'Something enormous came down here long ago. It lies in the hollow it made, with the rim thrown up round it and broken where the body came through. Scavengers shelter between the ribs; something nests in the skull. Ways in: through the break in the rim (level, open), down the gully the rain has worn (narrow, some cover), or over the crumbled side (rough, boulders). Bows on the rim see the whole hollow, and the rim can be climbed from anywhere outside. Rule idea: the skeleton stirs on round 3: a rib sweeps a 15 ft line, then it is still again for 1d4 rounds.'
  ],
  wash: [
    'Bridge of bones',
    'A beast lies across a dry gully. Blown earth has packed its spine into a bridge, the ribs stand on one bank and the skull on the other. A gang takes toll here. Ways in: over the spine (short, two squares wide, no cover), down one of the side gullies, across the bed and up the other side (longer, under the bridge and out of sight), or by the trail that dips through the gully further along (easy, a long way round). Rule idea: it has rained in the hills. On round 5 the gully fills: a wall of water, then swift water waist deep.'
  ],
  cliff: [
    'In the cliff',
    'A bluff has worn back from round a buried giant. The skull has come out of the face, and the ribs arch over a passage that leads in to a hollow behind. Whatever lives in the hollow uses the ribs as its door. Ways in: past the skull and under the ribs (short, three squares wide, bones to hide behind), up the ledge or the gully to the top and down the chimney at the back (long, comes in behind), or hold the top and shoot down through the ribs. Rule idea: the ribs carry the roof. Break three of them (hardness 7, 30 Hit Points each) and the passage is blocked.'
  ],
  waterhole: [
    'Waterhole',
    'A muddy pool where the herds came in dry years and died with their heads toward the water. Across from it, under a hump of rock, is the den of what still hunts here. Ways in: along any of the game trails (fast, open near the water), from carcass to carcass (cover, slower), or over the rock and down on the den from above (two ways up, best place on the map). The thornbrake on one side is slow but nobody watches it. Rule idea: the mud holds: a creature that ends its turn in it is immobilized until it Escapes, unless it is Tiny or was born here.'
  ]
};
LNOTE.ford = {
  bridge: [
    'Bridge and ford',
    'A timber bridge carries the road over a river, with a gravel ford on one side of it and stepping stones on the other. A bluff stands over the far bank and looks down on both. Whoever takes toll here blocks the bridge and keeps bows on the bluff. Ways in: over the bridge (fast, two abreast, barred), through the ford (slow, open water, comes out under the bluff), or across the stones (Acrobatics, one at a time, furthest from the bows). The bluff has a short way up from the road and a longer one from behind. Rule idea: the river rises on round 4 and the ford is swimming water after that.'
  ],
  braid: [
    'Braided river',
    'A wide stony bed with the river split into threads, and an island in the middle that it has not carried off yet. Willow scrub and drift logs lie about the bars. The enemy camps on the island and sees across the whole bed. Ways in: along the cart track over the shallowest place (short, bare gravel), by the logs jammed against the upstream end of the island (unsteady, good cover), or down a break in the cut bank and through the willows (long, wading twice). No thread is deep; every one of them slows you. Rule idea: a jam of logs breaks loose on a critical hit against it and sweeps a 10 ft line downstream.'
  ],
  bend: [
    'River bend',
    "The river turns hard against a high bank and leaves a low beach on the inside of the turn, with the ford between them. The holders of the bank look straight down on anyone in the water. Ways in: over the ford and up the cutting the road takes through the bank (fast, overlooked all the way), along the fisherman's path up the face from a wading place further along (one abreast, half hidden), or right round and up a gully at the back of the bank (long, out of sight). Drift logs on the beach are the only cover on the near side. Rule idea: the bank is undercut: heavy blows near the edge, or a Large creature on it, drop a 10 ft stretch into the river."
  ],
  meet: [
    'Where two rivers meet',
    'Two streams run together under a wedge of high ground, undercut on both sides. The point commands both crossings. {bridge|A bridge carries the road over one of them. |}Ways in: over one stream {bridge|by the bridge |}and up the back of the point (firm ground, expected), over the other by the shallows (slow, comes in on the flank), or up from below where the streams have piled their stones (steep, boulders to hide behind). An enemy on the point can be cut off from behind, and knows it. Rule idea: below the meeting place the current is swift: a creature that goes down there is carried 10 ft each round.'
  ]
};
LNOTE.forest = {
  glade: [
    'Glade',
    'Close forest, and one clearing in it. {tree|A giant of a tree has come down there and torn the light in; its trunk lies across the glade like a wall and its roots stand up behind a hollow. |}{coal|Charcoal burners work there, among smoking mounds and stacks of cordwood. |}{den|A slab of rock stands at one side with a den under it, and bones in front. |}Ways in: along the forest path (quick, seen from the clearing), through the thin places in the wood (cover from tree to tree, some undergrowth), or round by the knoll and down from above. Beyond twenty paces nobody sees anybody. Rule idea: birds go up when anyone moves faster than half Speed through the undergrowth; the clearing knows which side to watch.'
  ],
  hollow: [
    'Stream hollow',
    'A stream runs in a deep hollow, with the forest floor a step above it on both sides. {log|A felled trunk crosses where the trail comes down, and another further along. |}Whoever waits here waits on the rim, with the crossing below. Ways in: down the trail and over the trunk (short, one abreast, overlooked), down a gully and through the bottom (boulders and fallen trees, wet feet), or over the second crossing further on and back along the rim among the trees (long, level with the enemy). The bottom hides you from one rim, never from both. Rule idea: the trunks are slick with moss: Balance to cross faster than half Speed, 10 ft down.'
  ],
  rise: [
    'Rocky rise',
    'A long back of rock stands out of the forest, high enough to look into the crowns. A path runs along its foot and another over the top. The enemy keeps to the top and shoots down through the gaps. Ways in: up the low end, where the rise can simply be walked (long, along the crest under fire), up the wide gully on one side (rough, short), or up the narrow gully on the other (one abreast, hard to watch). {two|There are two steps to it: the lower one is a place to gather, and to fall back to. |}Trees grow close enough to hide you up to the foot of the rock. Rule idea: a creature on the top can swing across to a tree within 15 ft and climb down behind whoever is climbing up.'
  ],
  rides: [
    "Woodcutters' rides",
    "Straight rides cut through the forest meet at a woodcutters' camp, with {hut|a hut, |}a saw pit and stacks of logs. Between the rides lie a field of stumps and wood too thick to see through. Down a ride a bow carries as far as it can shoot. Ways in: down any of the rides (fast, straight, in plain view), from stack to stack (cover, some gaps to run), or through the trees between them (slow, unseen until the last step). Hold the middle and you see every ride, and stand in all of them. Rule idea: a stack of logs is held by two stakes. Knock them out and it rolls in a 20 ft line."
  ]
};
LNOTE.swamp = {
  causeway: [
    'Sunken causeway',
    'An old stone road raised over the bog, gone under for one stretch where the ground has pulled it down. A ruined toll house stands where it goes under. The enemy holds the toll house and waits for people to step into the water. Ways in: along the causeway and through the sunk stretch (fast, then slow, no cover), from hummock to hummock on one side (jumps, reeds to hide in), or along the drier spit on the other side (long, muddy, comes in behind the toll house). Rule idea: the sunk stones are loose: a creature that ends its turn there sinks to the knee and is immobilized until it Escapes.'
  ],
  isles: [
    'Islands and boardwalks',
    'Open water with low islands in it, joined by boardwalks, {hut|and huts on the middle one|and a camp on the middle one}. One of the boardwalks has lost its planks half way. The people here want to be left alone, or something here wants the people. Ways in: over the whole boardwalk (fast, single file, creaking), over the broken one (a jump or a short wade), or along the mud bars from island to island (slow, reeds all the way). Every outer island is a place to shoot from and to rest on. Rule idea: a boardwalk section is lifted out with two actions, or burned with one.'
  ],
  mound: [
    'Drowned wood',
    "Dead trees stand in the wet for as far as the mist lets you see. In the middle of them lies a burial mound, dry, ringed with kerb stones and partly robbed. What was buried there has company again. Ways in: along the trail (firm ground, straight to the passage), from trunk to fallen trunk (good cover, Balance or wade), or through the open mud on the far side (slow, nobody watches it). The top of the mound sees over everything except the trees. Rule idea: will-o'-wisps lead: a creature that fails a Will save on seeing one must use its first action to move toward it."
  ],
  levee: [
    'Levee',
    'A slow river winds through the marsh. The banks it has built are the only dry way, and they are broken through in places. {bridge|A plank bridge on piles crosses beside a fish weir, and a raft on a rope further along. |}{hut|Fishers live in a hut by the crossing, or did. |}Ways in: along the levee (dry, fast, one line, seen from the other bank), over the river {bridge|by the bridge or the raft|by the bars} and up on the flank, or across the marsh behind the levee (mud and reeds, slow, hidden by the bank itself). The levee is a wall for whoever lies behind it. Rule idea: dig or blast a gap in the levee and the low ground behind it is under water two rounds later.'
  ]
};
LNOTE.oasis = {
  pool: [
    'Pool under the palms',
    'A pool with reeds and palms round it in open dunes, a caravan camped on one side and a ruined shrine on a knoll of rock across the water. The caravan, or the raiders who took it, hold the camp; archers use the shrine. Ways in: along the trail (fast, watched), round the water through the palms and reeds (cover, slow), or over the dunes (steep slip faces, loose sand, comes out above the camp). The shrine sees the camp and the camp sees the shrine; take one and you threaten the other. Rule idea: the noon heat: anyone in heavy armour in the sun is fatigued after 5 rounds unless they reach shade or water.'
  ],
  wash: [
    'Dry river',
    'A river that runs one week in the year, with cut banks and pools under the outer bends. A camp lies in the bottom out of the wind, and a watcher sits in a ruined hut on the bank above it. Ways in: down the caravan road (easy, in sight of the hut), along the bed from upstream or down (boulders, no way to be missed), or down one of the washed-out gullies (narrow, steep, close to the camp). Anyone on the bank has the best of anyone below. Rule idea: thunder in the hills on round 2; on round 5 the river comes down it all at once.'
  ],
  spring: [
    'Spring and gardens',
    'A spring comes out under a rock, fills a basin and runs through gardens until the sand takes it. {house|People live here, in a mud-brick house between the plots. |}The rock above the spring looks over all of it. Ways in: by the path through the gardens (level, low walls and palms), along the stream from below (reeds and mud, out of sight), or over the dunes to the back of the rock and up (long, slow, then you have the high ground). {two|A second house gives another door to hide behind. |}Rule idea: whoever holds the basin holds the water. A flask of poison or a cut dam ends the fight a different way.'
  ],
  halt: [
    'Caravan halt',
    'A walled court for caravans with rooms along two sides, a well, and a dune that has buried half of one wall. The pool that brings people here lies outside the gate. Guards watch the gate; a lookout sits on the corner tower. Ways in: through the gate (wide, closed at night), over the wall where the dune has reached the top of it (loose sand, an easy step down inside), or through the gap at the back by the stalls (beasts that will not keep quiet). From the dune one can step to the tower. Rule idea: a sandstorm crosses on round 3: for two rounds everything beyond 30 ft is concealed.'
  ]
};
LNOTE.frozen = {
  lake: [
    'Frozen lake',
    'A wide lake frozen over, ridges where the ice has buckled, boats caught fast in it. {hut|A fishing camp with a hut on runners stands far out.|A fishing camp stands far out.} The fishers, or what drove them off, hold the camp; more come from the pines on the shore. Ways in: along the beaten track (easy going, in the open), straight over the ice from ridge to ridge (slippery, some cover), or by way of the rocky island (long, high ground within bowshot of the camp). Rule idea: heavy blows and fire crack the ice: a square next to a hole gives way under a Large creature.'
  ],
  narrows: [
    'The narrows',
    'Two basins of ice and a neck between two rocky heads, where the current keeps the ice thin. Planks are laid over the worst of it. {hut|A hut stands in the lee of one head. |}Whoever holds the heads decides who crosses. Ways in: over the planks (fast, one at a time, black water on both sides), along the shore under a head (rough, cover, close to the enemy), or round behind and up on to a head (long, snow, then you look down on everyone). The two heads can shoot at each other. Rule idea: a plank takes one creature; a second one on the same plank, and it tips.'
  ],
  river: [
    'Ice dam',
    'A frozen river between high banks, with drift ice piled across it in a dam and black water held open below. The road comes down on to the ice above the dam and goes over it. The enemy waits behind the ice blocks and on one bank. Ways in: down the road and through the gap in the dam (short, between the blocks), along the ice from either side (slippery, nothing to hide behind), or down a gully further off and up under the bank (long, snowdrifts, out of sight). Rule idea: the dam groans. After three heavy hits, or on round 6, it goes, and everything on the river ice below goes with it.'
  ],
  glacier: [
    'Glacier front',
    'A wall of ice stands over its frozen lake. Blocks have fallen from it and broken the lake where they hit, and in one place the front has come down in a slope. A camp shelters behind the biggest block{two|, and the ice above goes up in two steps|}. Ways in: over the lake from block to block (cover, slippery, holes), up the fallen slope and along the top (long, crevasses under the snow), or down from the ice by the stair cut in it (narrow, straight into the camp). Rule idea: noise brings ice down. Each sonic effect or critical hit near the front: Reflex or take a falling block.'
  ]
};
LNOTE.gorge = {
  deep: [
    'Deep gorge',
    'A river has cut a gorge right across the land. {bridge|A timber bridge crosses where the walls come closest, and further along an arch of natural rock. |}The enemy camps at one end of the crossing and shoots along it. Ways in: over the {bridge|bridge|narrow place} (short, no cover, barred), over the arch (bare rock, a long way round and then in on the flank), or down one of the wall paths, over the gravel and up the other side (slow, hidden from the rim until you are close). A ledge half way up the wall is a place to shoot from below. Rule idea: a creature that falls in lands in water if it is lucky: half damage, and it is carried 20 ft a round.'
  ],
  meet: [
    'Meeting of the gorges',
    'Two gorges run together, and three rims look at one another across them. A camp lies on the gravel at the bottom by the pool. A bridge joins two of the rims; {two|logs|an arch of rock} the other two. Ways in: down the path on the nearest side (the enemy watches it), over the bridge and down the far side (longer, comes in from behind), or along the river bed from upstream (wading, boulders). Each rim is a good place for bows, and none of them sees the ground right under it. Rule idea: every shout echoes: Perception checks to locate something by sound in the gorge fail as if one step worse.'
  ],
  falls: [
    'Waterfall',
    'The river goes over a step and falls into a deep pool. Upstream the gorge is shallow; downstream its walls are high. A camp, or a shrine, stands by the pool. Ways in: up along the river from below (level, gravel, seen from the pool), over the stepping stones along the lip and down the wet stair beside the water (short, slippery, one abreast), or down a path from the rim (steep, the noise covers you). The lip looks straight down on the camp. Rule idea: within 20 ft of the fall nobody hears anything, and the spray conceals everything in it.'
  ],
  island: [
    'Rock in the river',
    'The gorge opens round a tower of rock as high as its rims, with a ruin on top. {tree|A bridge joins it to one rim and a felled tree to the other.|A bridge joins it to one rim.} The holders of the ruin look down on the river on both sides. Ways in: over the bridge (fast, two abreast, no cover), {tree|over the tree trunk (one at a time, unwatched), |}or down to the gravel the river has dropped in the slack water and up the gully in the rock (long, out of sight until the end). There is only so much room on top, and three ways off it. Rule idea: the bridge ropes are old: two hits with an axe, and whoever is on it hangs from what is left.'
  ]
};
LNOTE.mount = {
  summit: [
    'Summit',
    'A peak that goes up in {three|three |}ledges, with a path winding round it and gullies up its other sides. A watch post or a shrine stands on top. Its defenders fall back ledge by ledge. Ways in: along the path (long, easy, passes under every ledge above), up a gully (steep, boulders, gains a ledge at once), or up the other gully on the far side (the same, and they cannot watch both). Each ledge runs far enough round to get behind whoever holds it. Rule idea: gusts. Each round roll 1d4 for a direction; ranged attacks into the wind take a -2 circumstance penalty.'
  ],
  saddle: [
    'Saddle',
    'A ridge crosses the map with one low place in it, where the road goes over. {hut|A stone hut stands there for people caught by the weather. |}High ground rises on both sides of the saddle. Ways in: up the road (not steep, bends in it, watched from both shoulders), up a gully in the flank further along and then down the crest from above (hard work, the best position), or by the goat path along the crest from the far side. Whoever holds one shoulder can be shot at from the other. Rule idea: cloud comes over the saddle every other round: everything in it is concealed beyond 15 ft.'
  ],
  bowl: [
    'Mountain bowl',
    'A hollow under the peaks with a small lake at the back, walls going up in steps on three sides and one side open. A camp lies by the water and a ruined sheepfold across from it. Ways in: by the open side along the stream (level, bare, seen from the whole bowl), down the path let into the wall (one abreast, from step to step), or down a gully at the back (steep, rocks, comes out behind the lake). Every step of the wall is a gallery for bows, for both sides. Rule idea: snow hangs over the back wall. A loud noise starts it: a 20 ft wide slide down one gully.'
  ],
  scree: [
    'Cave on the ledge',
    'A band of cliff crosses the slope, with a ledge half way up and a cave opening on it. Something lives in the cave and the ledge is its doorstep. In one place the band has broken and lies as a fan of scree from top to bottom. Ways in: up the zigzag path to one end of the ledge (steady, seen from the cave), up the scree (loose, straight, two steps forward and one back), or over the top and down the chimney at the far end (long, comes in from above). The top of the cliff looks down on the ledge but not into the cave. Rule idea: anything that runs or falls on the scree starts it moving: everyone below on it makes a Reflex save or slides to the foot.'
  ]
};
LNOTE.canyon = {
  mesas: [
    'Mesas and arch',
    'Tables of rock stand in a dry plain. On the largest are the rooms of an old settlement, and from it an arch of rock runs over a cleft to the next mesa. The holders of the settlement see everything that moves on the plain. Ways in: up the ramp of broken rock (wide, rough, expected), up the gully round the other side (narrow, half hidden), or up the neighbouring mesa and over the arch (long, high ground, then three abreast over nothing). A lower mesa or two is within bowshot. Rule idea: the plain shimmers. Beyond 60 ft, creatures on the ground are concealed to those above until the sun is lower.'
  ],
  slots: [
    'Slot canyons',
    '{four|Four|Three} narrow canyons meet in an open floor. A camp stands there, with a pillar of rock beside it and a shelf half way up one wall. The gang has bows on the shelf and trusts the narrow ways. Ways in: along a slot (two or three abreast, bends to hide behind, a trap if it is watched), down the path in the wall from the plateau (open, short), or down a gully into a slot and in from the side. The shelf can be climbed from the floor and from above. Rule idea: rocks are piled on the rim over one slot: an Interact action drops them on a 10 ft square and leaves rubble.'
  ],
  box: [
    'Box canyon',
    'A canyon with one wide mouth and no other way out that anyone can see. Rustlers or outlaws have a camp at the closed end, a pen for stolen beasts, and a barrier at the narrow place in front of it. Ways in: up the canyon and past the barrier (fast, expected), down from the plateau to the shelf and along it over their heads (exposed on the way, then the best place on the map), or through the crack at the back, behind a fallen slab (one at a time, straight into the camp). They know about the crack too: it is how they mean to leave. Rule idea: open the pen and the herd goes down the canyon, over whatever is in it.'
  ],
  neck: [
    'Gooseneck',
    'A {wet|river|dry river} bends right round a tongue of rock and leaves it joined to the plateau by a narrow neck. A camp on the tongue has cliffs on three sides and a broken wall across the fourth. Ways in: over the neck, past the wall (level, narrow, watched), down into the bed and up the gully on one side of the tongue (long, hidden, two climbs), or up the steep scramble on the other side (shorter, loose). From across the bend bows can reach the camp, and be reached. Rule idea: the neck is thin. An earthquake, a big enough charge or a very angry giant could make the tongue an island.'
  ]
};
LNOTE.cave = {
  rooms: [
    'Linked chambers',
    'Chambers of all sizes joined by passages, with more than one way between any two of them. A fire burns in the largest, under a ledge; another holds a pool, another a nest full of bones. Ways in: the widest passage (straight to the fire), round through the side chambers (longer, darker, comes in from any side you like), or along to the ledge and down (you see them before they see you). Nobody here can be cornered, on either side. Rule idea: the light of the fire reaches 20 ft. Put it out and the ones who live here have the advantage.'
  ],
  hall: [
    'Great hall',
    'One great cave held up by pillars of stone, with a gallery along its wall and pools on the floor. A camp stands in the middle and a lookout sits on the gallery. Ways in: the great mouth at one end (wide, a barrier across it), the passage at the other end, a crawl in the side wall (one at a time, near the pools), or the tunnel that comes out on the gallery itself (the long way round, above everyone). The gallery has a slope at both ends, so it can be stormed from two sides. Rule idea: loud noises bring teeth down from the roof: a random square within 20 ft each time, Reflex save.'
  ],
  river: [
    'Underground river',
    'A river comes in on one side of the cave and goes out on the other. There are banks to walk along, chambers off them, and a shelf above the water. Smugglers use it: a boat is tied up by their fire. Ways in: along the bank from up or down the river (narrow in places, the water covers your noise), through the side chambers (dry, two of them join behind the camp), or over the river by the gravel bar, the stepping stones or the bridge of rock. The shelf sees both banks. Rule idea: the water is fast and very cold: a creature in it is carried 15 ft a round, and past the last stones it is gone into the dark.'
  ],
  rift: [
    'The rift',
    'A crack in the floor runs right through the cave, and nobody has heard a stone hit the bottom. One side is a wide floor with a shelf above it, the other a lower ledge with a den behind it. Two bridges of rock cross, and some planks. Ways in: along the wide floor (fast, seen from the shelf), over the planks or the far rock bridge from the low side (narrow, not watched), or in by the back chamber and up on to the shelf. Whoever holds the middle bridge can go to help on either side. Rule idea: something climbs in the rift. A light dropped in brings it up in 1d4 rounds.'
  ]
};
