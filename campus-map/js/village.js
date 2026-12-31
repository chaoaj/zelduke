// The main walk through the Village, following Google Street View and an aerial photo: kerbs along the twin concrete lanes and round the grass islands,
// and shrubs in the mulched beds. The paving is painted in ground.js. The lamps, benches, call box and bins are in props.js.
import * as THREE from 'three';
import { toon } from './materials.js';
import { W, heightAt } from './world.js';
import { mergeGeometries } from './merge.js';
import { plantShrubs } from './shrubs.js';
import { strip } from './shapes.js';

export function makeVillage() {
  const group = new THREE.Group(), kerbs = new THREE.Mesh(mergeGeometries(W.kerbs.map(line => strip(line, 0.2, -0.3, 0.13, '#c2bbac'))), toon({ vertexColors: true }, { fColor: 'diffuseColor.rgb*=.90+.16*vnoise(vW.xz*2.3);' })); kerbs.castShadow = kerbs.receiveShadow = true;
  group.add(kerbs, plantShrubs(W.shrubs.map(([k, x, z, s]) => [k, x, heightAt(x, z), z, s]))); return group;
}
