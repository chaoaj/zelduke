// Campus Map: JMU's campus and the streets round it, as a 3D world for Three.js. See README.md.
//
//   import { createCampus } from './campus-map/campus.js';
//   const campus = await createCampus(renderer);            // a THREE.WebGLRenderer
//   campus.scene.add(myThing);  myThing.position.y = campus.heightAt(x, z);
//   every frame:  campus.update(camera, seconds);  campus.render(camera);
//
// Everything is in metres: x runs east, z runs south, y is up.
import * as THREE from 'three';
import { G } from './js/materials.js';
import { W, KIND, X0, X1, Z0, Z1, loadWorld, heightAt, floorAt, slide, kindAt, sectionAt, streetAt, hitAt } from './js/world.js';
import { Ground, makeMaps, makeBeyond, makeWater, makeSpans } from './js/land.js';
import { makeBuildings } from './js/buildings.js';
import { makeMarks } from './js/marks.js';
import { makeProps, makeGlow } from './js/props.js';
import { makeTrees, makeGrass } from './js/plants.js';
import { makeShrubs } from './js/shrubs.js';
import { makeSky } from './js/sky.js';
import { makePost } from './js/post.js';
import { makeTextures } from './js/shared/textures.js';
import { hideFar, sortNear } from './js/far.js';
import { lightCubes } from './js/cubes.js';
import { regions } from './js/regions.js';

/**
 * Build the map. Only one can exist at a time.
 * phone: simpler trees, smaller pictures and shorter views.   grass: 0 to 1, how thick the grass is. 0 leaves it out.
 * hour: 0 to 24.   wind: 0 to 1. Use a low number for people who asked for less motion.   shadows: pixels across the shadow picture, or 0 for none.
 * all: build every close-up at once and keep it, instead of building places as the camera comes near. It needs about twice the memory.
 * onStep: called with a few words before each step of the build, for a loading message.
 */
export async function createCampus(renderer, { scene = new THREE.Scene(), phone = false, grass = 0.6, hour = 16.6, wind = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1, shadows = phone ? 1024 : 2048, all = false, onStep = () => {} } = {}) {
  const step = async (words, f) => { onStep(words); await new Promise(r => setTimeout(r, 0)); return f(); }, state = { hour, ready: false }, still = !wind || wind < 0.5; let ground, blades, sky, post, n = 0;
  renderer.shadowMap.enabled = shadows > 0; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; G.uWind.value = wind;
  W.time = G.uTime; await step('Loading the map', loadWorld);
  W.halls = W.buildings.filter(b => b.s); W.named = W.roads.filter(r => r.n && ['street', 'freeway'].includes(r.k)); for (const m of W.marks) m.s = sectionAt(m.x, m.z) || '';
  await step('Making textures', () => makeTextures(renderer, phone ? 512 : 1024));
  await step('Raising the hills', () => { makeMaps(); makeGlow(); ground = new Ground(scene, phone ? { sharp: 512, keep: 8, detail: 0.6, aniso: 4 } : {}); scene.add(makeBeyond(), makeWater(), makeSpans()); });
  await step('Putting up buildings', () => { const far = phone ? 650 : 1100, marks = makeMarks(); scene.add(makeBuildings(), marks); const props = makeProps(); scene.add(props); hideFar(marks, far); hideFar(props, far); regions.set({ phone, all }); scene.add(regions.root); });
  await step('Planting trees', () => { scene.add(makeTrees(phone), makeShrubs(phone)); if (grass > 0) { blades = makeGrass(); scene.add(blades); blades.userData.set(grass); } });
  await step('Setting the sky', () => { sky = makeSky(scene); post = makePost(renderer); if (shadows) sky.sun.shadow.mapSize.set(shadows, shadows); sky.setTime(hour); });
  const size = new THREE.Vector2();
  return {
    scene, W, KIND, bounds: { x0: X0, x1: X1, z0: Z0, z1: Z1 }, sun: sky.sun, heightAt, floorAt, slide, kindAt, sectionAt, streetAt, hitAt,
    /** Every named building and landmark: { name, section, about, x, z, building }. */
    places: [...W.halls.map(b => ({ name: b.n, section: b.s, about: '', x: b.d ? b.d[0] + b.d[2] * 4 : b.x, z: b.d ? b.d[1] + b.d[3] * 4 : b.z, building: b })), ...W.marks.map(m => ({ name: m.n, section: m.s, about: m.t, x: m.x, z: m.z, building: null }))].sort((a, b) => a.name.localeCompare(b.name)),
    get hour() { return state.hour; }, set hour(h) { state.hour = (h % 24 + 24) % 24; },
    /** Latitude and longitude to metres on the map, and back. */
    fromLatLon: (lat, lon) => [(lon - W.origin.lon) * W.kx, (W.origin.lat - lat) * W.ky], toLatLon: (x, z) => [W.origin.lat - z / W.ky, W.origin.lon + x / W.kx],
    /** Call this every frame, after you have moved the camera. seconds: since the last frame. focus: what shadows and swaying grass gather round. */
    update(camera, seconds, focus = camera.position) {
      camera.updateMatrixWorld(); G.uTime.value += seconds; G.uPlayer.value.copy(focus); sky.setTime(state.hour); lightCubes(state.hour, G.uTime.value, G.uNight.value, still); sky.follow(focus);
      const first = !state.ready, { x, z } = camera.position; state.ready = true; if (first) regions.work(x, z, phone ? 90 : 160, 1e9); else regions.update(x, z, camera); for (let i = 0; i < (first ? 5 : 1); i++) ground.update(camera.position.x, camera.position.z, first); sortNear(camera, first); blades?.userData.cull(camera); if (shadows && n++ % 2 === 0) renderer.shadowMap.needsUpdate = true;
    },
    /** Draw it with glow, colour and soft contact shadows. You can use renderer.render(campus.scene, camera) instead, but it will look flat and too bright without a tone map. */
    render(camera, { msaa = phone ? 2 : 4 } = {}) { renderer.getDrawingBufferSize(size); if (size.x !== state.w || size.y !== state.h || msaa !== state.msaa) { Object.assign(state, { w: size.x, h: size.y, msaa }); post.setSize(size.x, size.y, msaa, !phone); } renderer.info.autoReset = false; renderer.info.reset(); post.render(scene, camera); },
  };
}
