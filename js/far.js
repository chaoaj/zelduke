// Only draw what can be seen. The map holds thousands of small things, so this file decides, each time the camera has moved a little:
//   keepNear(mesh, reach)   for a shape repeated many times: send only the copies that are in view and near enough
//   hideFar(root)           for everything else: hide a thing once it would cover less than a few dots on the screen
// js/plants.js adds its trees, and js/shrubs.js its shrubs, which also swap to simpler shapes as they get farther away.
import * as THREE from 'three';

const view = new THREE.Matrix4(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(), jobs = [], last = { x: 1e9, z: 0, a: 0, p: 0 };
/** Can the camera see a ball at this spot? */
export const sees = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; return frustum.intersectsSphere(ball); };
/** For js/regions.js: how many jobs there are, take the ones added since then, and drop them again. */
export const taken = () => jobs.length, takeJobs = n => jobs.slice(n), giveJobs = list => { const gone = new Set(list); for (let i = jobs.length - 1; i >= 0; i--) if (gone.has(jobs[i])) jobs.splice(i, 1); };
/** Call job(x, z) with the camera's place whenever it has moved. */
export const onMove = job => { jobs.push(job); };
// Everything is sorted again only after the camera has moved or turned a little. A slightly wider view hides the wait.
export function sortNear(camera, force) {
  const e = camera.matrixWorld.elements, yaw = Math.atan2(e[8], e[10]), pitch = e[9]; if (!force && Math.hypot(e[12] - last.x, e[14] - last.z) < 2.5 && Math.abs(Math.atan2(Math.sin(yaw - last.a), Math.cos(yaw - last.a))) < 0.07 && Math.abs(pitch - last.p) < 0.07) return;
  Object.assign(last, { x: e[12], z: e[14], a: yaw, p: pitch }); const f = camera.fov, asp = camera.aspect; camera.fov = Math.min(110, f * 1.16 + 5); camera.updateProjectionMatrix(); view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(view); camera.fov = f; camera.aspect = asp; camera.updateProjectionMatrix();
  for (const j of jobs) j(e[12], e[14]);
}

const SHADE = 74;                                             // copies closer than this stay, even behind you, because their shadows may show
/** Thin out an InstancedMesh whose copies are all in place. reach: how far away a copy is still drawn, in metres. */
export function keepNear(mesh, reach) {
  const n = mesh.count, all = mesh.instanceMatrix.array.slice(0, n * 16), col = mesh.instanceColor?.array.slice(0, n * 3), spot = new Float32Array(n * 4), g = mesh.geometry; g.boundingSphere || g.computeBoundingSphere(); const c = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m.fromArray(all, i * 16); c.copy(g.boundingSphere.center).applyMatrix4(m); spot.set([c.x, c.y, c.z, g.boundingSphere.radius * m.getMaxScaleOnAxis()], i * 4); }
  mesh.frustumCulled = false; const near = mesh.castShadow ? SHADE : 8;
  jobs.push((x, z) => {
    const M = mesh.instanceMatrix.array, C = mesh.instanceColor?.array; let k = 0;
    for (let i = 0; i < n; i++) { const a = spot[i * 4], b = spot[i * 4 + 2], r = spot[i * 4 + 3], d = Math.hypot(a - x, b - z) - r; if (d > reach || d > near && !sees(a, spot[i * 4 + 1], b, r)) continue; for (let q = 0; q < 16; q++) M[k * 16 + q] = all[i * 16 + q]; if (col) for (let q = 0; q < 3; q++) C[k * 3 + q] = col[i * 3 + q]; k++; }
    mesh.count = k; mesh.layers.mask = k ? 1 : 0; if (k) for (const a of [mesh.instanceMatrix, mesh.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; }
  });
  return mesh;
}

/** Hide each still thing under root while it is too far away to matter. most: nothing is drawn farther than this, in metres. userData.reach on a thing sets a nearer limit, and userData.moves leaves it alone. */
export function hideFar(root, most) {
  const list = []; root.updateMatrixWorld(true);
  root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || !m.frustumCulled || m.userData.moves) return; const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); const s = g.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (s.radius < 260) list.push([m, s.center.x, s.center.z, s.radius, Math.min(m.userData.reach || most, Math.max(60, s.radius * 210))]); });
  jobs.push((x, z) => { for (const [m, a, b, r, far] of list) m.layers.mask = Math.hypot(a - x, b - z) - r < far ? 1 : 0; });      // layers, not visible, because the story turns some things on and off itself
}
