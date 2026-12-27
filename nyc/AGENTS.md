# Working on Rainy New York

A 3D map of New York City in WebGL 2 (three.js r170, no build step). `web/` is the site. Read this page first; it is all you need for most tasks.

## House rules

- You own only the files your task names. Do not edit, format or delete anything else: other people are working in this folder at the same time.
- Do not run git commands that change anything (`add`, `commit`, `checkout`, `stash`, `reset`, `push`).
- Do not start servers. The tools start what they need and queue for the few browser slots, so a picture can take a while. Never run more than one picture command at a time.
- Put pictures and scratch files in `/tmp/claude-0/s/992273135674/scratchpad/shots/<your id>/`, nowhere else.
- Work from facts: real dimensions, dates, materials, layout. Use what you know and the footprints in the map data. If you are unsure of a number, use a sensible one and do not claim it is exact.
- No real brand logos or artwork. Plain lettering of a building's own name is fine.
- Clear a map building only when your model replaces that same real thing (small map blocks for a statue or fountain you build count too).
- Do not spawn other agents. Aim to finish in 25 tool calls or so. Look at your own pictures and fix what looks wrong before you finish.
- Finish with a short report: what you made, triangle counts or timings, what you checked, anything that is not right.

## Coordinates

Metres. On the map, `x` is east and `n` is north of 40.71 N, 74.00 W. In the 3D world `x` is east, `y` is up and `z = -n`. A heading (yaw) is in radians, 0 = east, counter-clockwise, so pi/2 = north. Manhattan's avenues run at about 1.06 and its streets at about -0.51.

The ground has real heights. `Terrain.at(x, n)` in workers, `api.ground(x, z)` on the page.

## Tools (run from `nyc/`)

```
node tools/where.js 40.7484,-73.9857 60 [--footprints]     what is really there: footprints, heights, streets, ground
node tools/where.js "Chrysler Building" 60                 the same, by name
node tools/look.js OUT.jpg --solo --only ID @ID @ID,60,3,200    pictures of a landmark on bare ground (about 5 s)
node tools/look.js OUT.jpg --only ID @ID,120,40,225,14 x,n,h,yaw,pitch,hour    the same in the real city (about 15 s)
node tools/wtest.js                                        checks every map file and landmark builds
node tools/perf.js [--phone] [--base OTHER/web] [VIEW]     speed, memory and download size, against another copy if given
```

`@ID,distance,height,bearing,hour`: bearing is where the camera stands, in degrees (0 east of it, 90 north). `--rain 0..1 --fog 0..1` (use `--rain 0.2 --fog 0.2` for a clear look), `--size 640x360`, `--tier low|medium|high`. Hour 14 is day, 20.4 is dusk, 23 is night. Several views make one sheet. Read the JPEG to see it.

## Landmarks: `web/js/landmarks/ID.js`

One classic script per landmark (no import or export). It calls `landmark({...})` once. Helper functions are fine; the file has its own scope.

```js
landmark({
  name: 'Washington Square Arch',
  at: [x, n],            // the origin of your local coordinates
  yaw: 1.06,             // heading of your local u axis. v points 90 degrees to its left. y is up from the ground floor
  clear: [[[x,n],...]],  // map outlines: every map building or building part centred inside one is removed. Omit to keep them all
  open: true,            // optional: people can walk through where the cleared buildings stood (arches, plazas).
                         // For one outline only, write it as { poly: [[x,n],...], open: true } in `clear`
  ground: 'min',         // optional: 'min', 'max' or a number. Default is a level near the higher part of the site
  top: 23.5,             // height in metres
  range: 1200,           // optional: how far away the full model is shown, in metres (default 7 x top, 900 to 2600)
  q: 50,                 // optional: position steps per metre. 50 = 2 cm steps and a reach of 650 m from `at`. Use 20 for sites up to 1600 m
  build(L) {...},        // the full model
  far(L) {...},          // optional cheap model for the skyline: give one if it is over 60 m tall or famous from afar
});
```

Budget: at most 60,000 triangles in `build` (most need 5,000 to 30,000) and 1,500 in `far`. Curves: 8 to 24 segments. Building must take under 300 ms.

`L` has the tools. Points are `[u, v]` on plan and `[u, v, y]` in space. Everything returns `L`.

| Call | Makes |
| --- | --- |
| `L.mat(name, [r,g,b], {flood, tint})` | sets the material: stone, brick, concrete, metal, copper, steel, wood, roof, slate, trim, glow, bars, cable. `flood` 0..1 floodlights it at night, `tint` is warm, cool, gold, red, green, blue or purple. Colours are 0..255 |
| `L.facade(style, [r,g,b], {shop, flood})` | a wall with windows drawn and lit by the shader. Styles: glass, deco (stone piers), brick, brownstone, house, industrial, modern, blank, metal, civic (tall windows). `shop: true` puts shopfronts at street level |
| `L.prism(poly, y0, y1, {roof, bottom, base, top})` | walls round a polygon, plus a roof. `roof: false` for none, `'same'` for the wall material, `[r,g,b]` for a colour. For stacked setbacks pass the same `base: 0` so floors line up |
| `L.loft(polyA, y0, polyB, y1, {roof})` | tapering walls between two polygons with equal corners |
| `L.box(u, v, lenU, lenV, y0, y1, rot, bottom)` | a box centred on (u, v) |
| `L.flat(poly, y, 'same')`, `L.foot(poly)` | a level surface; a foundation down to sloping ground |
| `L.rect(u, v, lu, lv, rot)`, `L.ring(u, v, r, n)` | polygons to pass to the others |
| `L.cyl(u, v, r, y0, y1, n, rTop)`, `L.dome(u, v, r, y, h, n)`, `L.ball(u, v, y, r)` | round things |
| `L.lathe(u, v, [[y, r], ...], n, {arc:[a,b], smooth:false})` | any turned shape |
| `L.beam(p, q, r)`, `L.rod(p, q, r, n, r1)` | square and round bars between two points |
| `L.column(u, v, r, y0, y1)`, `L.colonnade(a, b, count, r, y0, y1)` | classical columns |
| `L.wall(a, b, y0, y1, depth, [{c, w, y0, y1, kind, glass:[r,g,b]}])` | a wall with real openings: round, pointed, segment or flat. `glass` fills one with a lit pane |
| `L.slab(a, b, depth, outline, holes)`, `L.opening(c, w, y0, y1, kind)` | any flat shape stood on edge: gables, tracery, clock faces. Outline is `[[along, y], ...]` |
| `L.stairs(foot, head, width, y0, y1)`, `L.gable(u, v, lu, lv, y0, y1, rot, hip)` | steps; pitched roofs |
| `L.text('RADIO', [u,v,y], dir, height, r, {vertical:true})`, `L.textWidth(s, h)` | sign letters made of bars; use the glow material for neon |
| `L.quad(a,b,c,d)`, `L.tri(a,b,c)` | single faces, corners counter-clockwise seen from outside |
| `L.light(u, v, radius, [r,g,b])`, `L.bead(u, v, y)` | light on the street (values 0..1); a lamp seen from afar |
| `L.ground(u, v)`, `L.local([x, n])` | ground height relative to your floor; map position to local |

A wall seen from outside runs left to right from `a` to `b` in `L.wall` and `L.slab`: the front faces the side you look from, and depth goes away from you. Going counter-clockwise round a building (seen from above) with a to b gives outward fronts.

`glow` is very bright (it feeds the bloom). For lit windows use dim colours such as `[90, 66, 36]`; for lamps `[255, 200, 120]`. Overlapping faces in the same plane flicker: keep 3 cm apart. Do not use `L.facade('glass')` on tiny pieces.

Make it recognisable first: massing, silhouette, proportions, colour. Then the details people know it for. Then night lighting. Check from the street at 2 m, from 200 m, and in the city, both day and dusk.

## Ground: `web/js/ground/ID.js`

One classic script per kind of thing that belongs on many map tiles: rocks, retaining walls, steps, shores. The city is streamed in tiles of 500 m; your `tile(T)` runs in a worker once for each tile as it loads.

```js
groundAddon({
  tile(T) {
    const K = T.near.mat('stone', [120, 112, 104]);   // the landmark toolkit; u, v are metres east and north of the tile's corner
    for (const e of T.streets) { ... K.box(u, v, 1, 1, T.h(u, v) - 0.3, T.h(u, v) + 1); }
  },
});
```

| `T` has | |
| --- | --- |
| `T.near`, `T.far` | two toolkits. `near` is drawn within about 300 m (2 cm steps). `far` is drawn for the whole view, 3 km (5 cm steps): big things only. Here `y` is the real height above the sea, so start from `T.h(u, v)` |
| `T.x0`, `T.n0`, `T.size` | map position of the tile's corner; 500 |
| `T.h(u, v)`, `T.slope(u, v, r)` | ground height; steepness as `[per metre east, per metre north]` measured over r metres |
| `T.at(u, v)` | 0 open, 1 building, 2 water (1 outside the tile). `T.deck(u, v)`: height of a bridge deck above the ground there, or 0. `T.onRoad(u, v)`: on or beside any street or path |
| `T.streets` | each has `p` `[[u, v, height above ground], ...]`, `k` (0 motorway, 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 residential, 6 minor, 7 service, 8 pedestrian, 9 path, 10 cycleway, 12 rail, 13 runway, 14 taxiway), `hw` (middle to kerb), `sw` (middle to building line, 0 if no pavement), `ta`, `tb` (size of the junction at each end), `up` (raised), `nm` (name) |
| `T.areas`, `T.in(area, u, v)` | areas `{kd, rs}`: kd 1 park, grass or cemetery, 2 wood, 3 sand, 4 sports pitch, 5 track or playground, 6 plaza, 7 car park or airport apron, 8 water, 9 pier or boardwalk; `rs` is the outline and its holes |
| `T.buildings` | `{rings, h, mh, st, gone}`; `gone` where a landmark stands |
| `T.block(poly)` | stop people walking through it |
| `T.tree(u, v, size, seed)`, `T.clearTrees(u, v, r)`, `T.lamp(u, v, yaw)`, `T.car(u, v, yaw, seed)` | add or remove small things |
| `T.rand()` | random numbers that are the same every time the tile loads. Use only these |

- Budget for one tile: 6,000 triangles in `near`, 600 in `far`, and 10 ms. Most tiles should get nothing.
- Streets and areas are cut at tile edges and each neighbour sees its own half, so nothing may depend on a whole street. Skip points outside 0..500.
- `node tools/wtest.js` prints how long whole tiles take. Test hilly places: Washington Heights `4900,14700`, Inwood `6670,17430`, Fordham in the Bronx `8690,16880`, Riverside Park `2530,10100`, Central Park `2300,7000`, St. George `-6500,-7440` (steep), the Palisades `3200,15880`, Bay Ridge `-2360,-8330`.

## Street life: `web/js/life/ID.js`

An ES module. No imports: everything comes through `api` (every call is described at its definition in `web/js/life.js`; read that file).

```js
export function init(api) {
  const P = new api.Parts();                       // box, tube, quad, sweep in metres, facing +x, standing on y = 0. Colours 0..1
  P.box(-0.3, 0, -0.2, 0.3, 1.7, 0.2, [0.5, 0.5, 0.5], 20);
  const b = api.batch({ geo: P.geo(), max: 200 }); // many copies, lit by the shared shader
  return {
    step(dt) {                                     // once a frame
      b.begin();
      // b.put(x, y, z, yaw, [r, g, b, anything]);
      b.end();
    },
  };
}
```

- Your step must average under 0.4 ms (`look.js --only ID` prints it). Plan work a few items a frame, not all at once. No allocation in hot loops if you can help it.
- Keep each model under 1,500 triangles, and scale counts by `api.scale`.
- Everything must stand on `api.ground` or `api.floor`, stay out of buildings (`api.kind(x, z)` is 1) and water (2), and be spread around the camera wherever it goes, in every borough where it belongs.
- Use world time or `dt`, and `api.rand(seed)` with a seed from the place, so things do not jump about when the camera turns.
- Nothing may pop in close by: appear beyond about 150 m, or out of sight.
- Vehicles in traffic: `api.vehicle({ id, geo, length, share, city, parked, speed, paint, variant, maxRoad })`. See the calls to `vehicle(` in `web/js/main.js` and the part numbers in the CAR section of `propFrag` in `web/js/shaders.js`.

Useful street-level test views (x,n,h,yaw,pitch,hour): Times Square `1186,5262,1.8,1.22,0.05,20`; Dumbo `884,-800,1.8,1.55,0.08,14`; Flushing `14329,5522,1.8,1.9,0.05,14`; Harlem `4400,10975,1.8,-0.51,0.05,14`.

## Core code

`web/js/main.js` (page, streaming, traffic, movement, render passes), `worker.js` (map files to geometry), `geom.js` (geometry builders), `terrain.js` (ground), `shaders.js` (GLSL), `props.js` (small models), `ui.js` (map, panels). `tools/*.py` rebuild the map data from `raw/` through `out/`. Change these only if your task says so, in your own worktree.
