# Campus Map

James Madison University's campus and the streets round it in Harrisonburg, Virginia, as a map you can put in your own projects. It comes from the game Zelduke, without the game: no hero, quests, people or menus.

It covers about 2.6 by 3.4 kilometres at true scale, with real ground heights, 2,400 building parts, streets, paths, trees, lakes, bridges and parking decks.

| You use | Take | What you get |
| --- | --- | --- |
| **Three.js** | `campus.js` and the folders `js`, `data`, `lib`, `fonts` | Everything: windows, porches, grass, trees, sky, time of day, and walls you can bump into |
| **Godot, Blender, Unity** | `campus.glb` | Ground, streets, water, and every building as a plain colored shape. Named halls are separate things you can click |
| **p5.js, Pygame, Python, map programs** | `campus.geojson` | Flat outlines with names, heights, materials and road widths |

## Try it

Browsers won't load the map from a file you double-click. In this folder, run:

```sh
python3 -m http.server 8000
```

- <http://localhost:8000/> walks round campus in 3D (`index.html`).
- <http://localhost:8000/map-2d.html> draws it from above in p5.js.

## Three.js

```html
<script type="importmap">{ "imports": { "three": "./campus-map/lib/three.module.js" } }</script>
<script type="module">
  import * as THREE from 'three';
  import { createCampus } from './campus-map/campus.js';

  const renderer = new THREE.WebGLRenderer(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.2, 7500);
  renderer.setSize(innerWidth, innerHeight); document.body.append(renderer.domElement);
  const campus = await createCampus(renderer), clock = new THREE.Clock();

  const ball = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshLambertMaterial({ color: 'gold' }));
  ball.position.set(-500, campus.heightAt(-500, -520) + 1, -520); campus.scene.add(ball);

  camera.position.set(-500, campus.heightAt(-500, -505) + 2, -505); camera.lookAt(ball.position);
  renderer.setAnimationLoop(() => { campus.update(camera, clock.getDelta()); campus.render(camera); });
</script>
```

One unit is one metre. x runs east, z runs south, and y is up. (0, 0) is beside Interstate 81 at 38.43425 N, 78.8685 W, and y = 0 is 380 metres above sea level. The Quad is near (-500, -500).

`createCampus(renderer, options)` takes `phone`, `grass`, `hour`, `wind`, `shadows`, `scene` and `onStep`. The top of `campus.js` says what each one does. It gives you:

| Name | What it does |
| --- | --- |
| `scene` | The Three.js scene. Add your own things to it |
| `update(camera, seconds, focus)` | Call every frame, after moving the camera |
| `render(camera)` | Draws the picture, with color and glow |
| `hour` | The time of day, 0 to 24. Set it whenever you like |
| `heightAt(x, z)` | How high the ground is |
| `floorAt(x, y, z)` | The highest thing to stand on at or below y: ground, porch, stairs, bridge or roof |
| `slide(x, y, z, radius)` | Moves a circle out of walls, trees and railings. Returns `x`, `z` and what it hit. It reuses one object, so copy the numbers |
| `kindAt(x, z)`, `KIND` | What covers the ground: lawn, path, street, water and so on |
| `sectionAt(x, z)`, `streetAt(x, z)` | The part of campus, and the nearest street |
| `places` | Every named hall and landmark, with a spot to stand |
| `fromLatLon`, `toLatLon` | Between GPS numbers and metres |
| `W` | All the raw data |

Lights and materials: the map's own materials work out their light from its sun and sky. Things you add with ordinary Three.js materials are lit by the same sun.

## Speed

Small things are drawn only when they are near and in view, and shrubs and trees get simpler with distance (`js/far.js`). For slower computers, use `phone: true`, `grass: 0`, `shadows: 0`, and a pixel ratio of 1.

## Changing it

Don't edit the files here: they are copied from Zelduke. Change the map there, then run `python3 tools/pack_map.py` to make this folder again.

## Accessibility

The two example pages work with a keyboard, mouse and touch, name each place in a list, and say where you are in text. If you make your own page, keep a text way to get round: a 3D picture alone shuts people out. `places` has the names and descriptions you need.

## Credits and licenses

- **Streets, paths, outlines and water:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](https://opendatacommons.org/licenses/odbl/). **Show that credit** wherever you use the map. If you share a changed copy of the data, it has to stay under the same license.
- **Ground heights:** USGS 3DEP, through Terrain Tiles. Public domain.
- **Building shapes and details:** drawn for Zelduke by eye from photos, aerial views and JMU's map. Many are guesses. Don't use them for building work or finding your way in an emergency.
- **Trees on campus:** places, types and heights from JMU's public Tree Inventory, read on January 1, 2027. Its page states no license, so ask JMU before you use the map's trees in another project.
- **Three.js:** MIT license, in `lib/`. **Fonts:** Atkinson Hyperlegible and Marcellus, SIL Open Font License, in `fonts/`.
- **The code** is Zelduke's, under the GNU General Public License, version 3 (see `LICENSE`). If you share a program that uses this code, that program has to be under the same license. This doesn't cover the two plain files, `campus.glb` and `campus.geojson`: only the map data's license above applies to those.

This is not an official JMU map. It has the names of buildings on it, but none of the university's logos, seals or mascot art. JMU's names and marks belong to the university.
