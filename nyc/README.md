# Rainy New York

A walkable, flyable 3D map of New York City in the rain: all five boroughs, LaGuardia, JFK and Newark airports, and the New Jersey and Long Island land around them. It runs in a browser with WebGL 2.

## Run it

```
cd nyc
python3 tools/serve.py        # then open http://127.0.0.1:8099
```

`web/` is a plain static site with no build step, so any static host works.

## What is real and what is generated

| From map data | Generated |
| --- | --- |
| 1.78 million building footprints, heights and roof shapes | Window layouts, interiors, cornices, fire escapes, water towers |
| Roads, bridges, elevated rail, runways, street names | Moving and parked cars, lane markings |
| Shop names on signs | What the shop windows and Times Square screens show |
| Street lamps, signals, hydrants and trees, where mapped | Extra street trees and lamps where none are mapped |
| Parks, water and shoreline | |

Fourteen major bridges and the Statue of Liberty are modelled by hand. The ground is flat: hills are not modelled yet.

## Rendering

- **PBR materials:** brick, stone, concrete, asphalt, steel and more, with normal maps (`js/shaders.js`)
- **Planar reflections:** the city is drawn a second time from below the ground, then blurred by wetness and distance
- **Bloom:** six levels, fed by windows, lamps, screens and headlights
- **Volumetric fog:** ray-marched and lit by the street lights
- **Colour grading:** five presets, in the Look panel
- **Rain:** streaks, puddles, ripples, wet surfaces and drops on the lens

## Rebuild the map data

`web/data` and `web/tex` are already built. To rebuild them, run these from `nyc/` with Python 3, `numpy`, `pyarrow`, `shapely`, `pyproj`, `pillow` and `requests`:

```
mkdir -p raw out web/data web/tex
for s in fetch bld poly roads props tex pack; do python3 tools/$s.py; done
```

`fetch.py` downloads about 480 MB from Overture Maps. `bld.py` takes about two minutes.

## Checks

With the server running: `node tools/wtest.js` (map packs and tile builder), `node tools/ui.js desk`, `node tools/ui.js phone`, `node tools/walk.js` (collision) and `node tools/boot.js` (loading time). All but the first need Playwright.

## Credits

Map data: Overture Maps Foundation and OpenStreetMap contributors, release 2026-12-16. OpenStreetMap data is under the ODbL. Uses three.js (MIT) and earcut (ISC).
