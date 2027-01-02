// Neighborhoods. Each one is a file of houses, data/hood-….json, which is only downloaded when someone comes near. Its houses then go to js/regions.js,
// which builds them one at a time, nearest first, and takes them down again when they are far behind.
import { W, dataFile } from './world.js';
import { soon } from './regions.js';

// Most houses are drawn from a short description. Two neighborhoods have drawings of their own.
const ART = { monument: () => import('./avenue.js').then(m => m.avenueHouses), woodcrest: () => import('./crest.js').then(m => m.crestHouses) }, LOOKS = () => import('./looks.js').then(m => m.looks);

export function makeHoods(tools) {
  for (const { k, x, z, r } of W.hoods) soon(k, x, z, r, async () => {
    const [data, { drawHouses }, make] = await Promise.all([fetch(dataFile(`hood-${k}.json`)).then(q => { if (!q.ok) throw new Error(`hood-${k}.json: ${q.status}`); return q.json(); }), import('./houses.js'), (ART[k] || LOOKS)()]);
    drawHouses(tools, data, make);
  });
}
