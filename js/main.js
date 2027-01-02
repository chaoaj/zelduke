// Zelduke. This file starts everything and runs the frame loop.
import * as THREE from 'three';
import { lightCubes } from './cubes.js';
import { G } from './materials.js';
import { VERSION } from './version.js';
import { W, here, loadWorld, heightAt, floorAt, kindAt, KIND, sectionAt, streetAt, gap, compass, feet } from './world.js';
import { Ground, makeMaps, makeBeyond, makeWater, makeSpans } from './land.js';
import { makeBuildings } from './buildings.js';
import { makeTrees, makeGrass } from './plants.js';
import { makeShrubs } from './shrubs.js';
import { hideFar, sortNear } from './far.js';
import { regions } from './regions.js';
import { makeMarks } from './marks.js';
import { makeProps, makeGlow } from './props.js';
import { makeSky } from './sky.js';
import { makePost } from './post.js';
import { makeTextures } from '../ranger/textures.js';
import { Ranger } from '../ranger/ranger.js';
import { Input } from './input.js';
import { Player, widen } from './player.js';
import { Touch, PHONE } from './touch.js';
import { Pad } from './pad.js';
import { Atlas } from './map.js';
import { Sound } from './audio.js';
import { Fight } from './fight.js';
import { loadTitan } from './titan.js';
import { Story } from './story.js';
import { savesWindow } from './saves.js';
import { clamp, lerp } from './util.js';

const $ = id => document.getElementById(id), canvas = $('view');
$('version').textContent = `Version ${VERSION}`;

// ---------- OPTIONS ----------
const SAVE = 'zelduke', options = { quality: 'auto', fps: 60, sens: 1, vol: 0.7, music: true, invert: false, gentle: false, slow: false, line: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, clock: true, hour: 16.6 };
try { Object.assign(options, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch { /* private browsing */ }
const TIERS = {
  low: { dots: 1.2, grass: 0.2, msaa: 0, ratio: 0.7, shadow: 1024, contact: false }, medium: { dots: 2.1, grass: 0.45, msaa: 2, ratio: 1, shadow: 2048, every: 2 },
  phone: { dots: 1.6, grass: 0.3, msaa: 2, ratio: 1.4, shadow: 1024, contact: false, every: 2 }, high: { dots: 3.2, grass: 0.8, msaa: 4, ratio: 1.25, shadow: 2048, every: 2 },
};
const tier = () => TIERS[options.quality] || (PHONE ? TIERS.phone : TIERS.high);

// ---------- SET THE STAGE ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); }
catch (e) { $('loading').textContent = 'This browser could not start WebGL 2. Try updating it, or turn on hardware acceleration.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.2, 7500), breathe = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); }, 0)); });
const input = new Input(canvas), player = new Player(camera), sound = new Sound(), touch = new Touch(input), pad = new Pad(input, touch, { lost: () => { if (state === 'play') { openDialog('pause'); $('live').textContent = 'The controller was unplugged. The game is paused.'; } } });
let ground, grass, sky, post, hero, atlas, fight, story, saves, golf = null, state = 'title', hour = +options.hour, hourTo = null, section = null, prompt = null, sayT = 0, bumpT = 0, titleT = 0, paused = false, frameNo = 0;
W.time = G.uTime;

async function build() {
  let at = performance.now(); const step = async (t, f) => { $('loading').textContent = t; await breathe(); at = performance.now(); await f(); performance.measure(t, { start: at, end: performance.now() }); $('progress').value = Math.floor($('progress').value) + 1; };
  await step('Unrolling the map…', loadWorld);
  W.halls = W.buildings.filter(b => b.s); W.named = W.roads.filter(r => r.n && ['street', 'freeway'].includes(r.k));
  for (const m of W.marks) m.s = sectionAt(m.x, m.z) || 'The Quad';
  for (const s of W.sections) { const h = W.halls.filter(b => b.s === s.n), q = h.length ? h.map(b => [b.x, b.z]) : s.g.map(g => [g[0], g[1]]); if (q.length) s.mid = [q.reduce((a, b) => a + b[0], 0) / q.length, q.reduce((a, b) => a + b[1], 0) / q.length]; }
  try { await document.fonts.load('700 40px "Atkinson Hyperlegible"'); await document.fonts.load('40px "Marcellus"'); } catch { /* fall back to system fonts */ }
  await step('Weathering the stone…', () => makeTextures(renderer, PHONE || options.quality === 'low' ? 512 : 1024));
  await step('Raising the hills…', () => { makeMaps(); makeGlow(); ground = new Ground(scene, PHONE ? { sharp: 512, keep: 8, detail: 0.6, aniso: 4 } : {}); scene.add(makeBeyond(), makeWater(), makeSpans()); });
  await step('Laying the bluestone…', () => { const all = { makeBuildings, makeMarks, makeProps }; for (const k in all) { const g = all[k](); g.name = k; scene.add(g); if (k !== 'makeBuildings') hideFar(g, PHONE ? 650 : 1100); } });
  await step('Planting the trees…', () => { scene.add(makeTrees(PHONE), makeShrubs(PHONE)); grass = makeGrass(); scene.add(grass); });
  await step('Building the Quad…', async () => { regions.set({ phone: PHONE }); scene.add(regions.root); await regions.fill(-470, -470, PHONE ? 90 : 190, breathe); });
  await step('Waking Bowers…', async () => {
    await loadTitan();
    sky = makeSky(scene); post = makePost(renderer); hero = new Ranger(scene, { ground: (x, z) => floorAt(x, player.pos.y + 0.3, z) }); hero.group.updateMatrixWorld(true); hero.group.traverse(m => { if (!m.isMesh || !m.castShadow) return; const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); if (g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() < 0.09) m.castShadow = false; });      // buckles and buttons are too small to throw a shadow of their own
    atlas = new Atlas(ground.sheet, player, { pick: () => openDialog('place') });
    hero.stepSound = run => sound.step(run, player.below || story?.room?.plan.id === 'tunnels' ? 'tunnel' : story?.room ? 'stone' : player.wet > 0.05 ? 'water' : [KIND.rough, KIND.lawn, KIND.wood, KIND.turf].includes(kindAt(player.pos.x, player.pos.z)) && player.pos.y - heightAt(player.pos.x, player.pos.z) < 0.2 ? 'grass' : 'stone');
    player.onJump = () => sound.jump(); player.onGlide = on => sound.sail(on); player.onLand = v => { sound.land(v); if (v > 12) player.shake = clamp(v / 40); };
    fight = new Fight(scene, player, camera, hero, sound, pad, say); player.onSwim = on => { sound.splash(on ? 1 : 0.5); if (on) { fight.rest(); say('You start to swim. Head for the bank to climb out.', 3.5); } };
    story = new Story({ scene, player, camera, fight, sound, pad, sky, hero, options, phone: PHONE, say, card, fade, put, curtain, golf: startGolf, fading: () => !!fading, open: openDialog, where: () => section, keep: new Set([hero.group, hero.cloak]) }); $('start').textContent = story.saved ? 'Carry on' : 'Start walking'; $('again').hidden = !story.saved; home(); applyOptions();
    saves = savesWindow({ story, playing: () => state !== 'title', use: loadGame });
  });
}
// Disc golf has its own rules, camera and controls. Its code is only fetched when you first play.
async function startGolf() {
  if (golf?.coming) return; if (!golf) { golf = { coming: true }; curtain('University Park Disc Golf', 'Nine holes through the woods', 'Hanging the baskets…'); try { const { DiscGolf } = await import('./discgolf.js'); golf = new DiscGolf({ scene, player, camera, hero, sound, pad, options, story, say, card, fade, put, open: openDialog, fading: () => !!fading }); } catch (e) { console.error(e); golf = null; say(`Disc golf could not load. ${e.message}`, 6); } curtain(null); if (!golf) return; }
  fight.rest(); golf.ask();
}
// Stand on the Quad, looking at Wilson Hall.
function home() { const w = W.halls.find(b => b.n === 'Wilson Hall'), x = -500, z = -505; put(x, z, Math.atan2(w.x - x, w.z - z)); }
function put(x, z, yaw) { if (golf?.on && !golf.busy) golf.stop(); if (story?.room) { story.leave(true); if (here.room) return; } fight.rest(); player.reset(x, z, yaw, floorAt(x, heightAt(x, z) + 2.2, z)); hero.fresh = true; section = null; for (let i = 0; i < 5; i++) ground.update(x, z, true); player.follow(1); sortNear(camera, true); }

// ---------- GRAPHICS ----------
let scaleNow = 1, grassNow = 1, frameMs = 16, tuned = 0;
let dpr = 0;
function applyQuality() {
  // Measure the canvas itself, not the window: on phones the two differ while the address bar slides or the phone turns.
  dpr = devicePixelRatio || 1; const t = tier(), W1 = canvas.clientWidth || innerWidth, H1 = canvas.clientHeight || innerHeight, ratio = Math.min(dpr, t.ratio, Math.sqrt(t.dots * 1e6 / (W1 * H1))) * scaleNow,      // a very big window is drawn a little softer, not at full size
     w = Math.max(2, Math.round(W1 * ratio)), h = Math.max(2, Math.round(H1 * ratio));
  renderer.setSize(w, h, false); post.setSize(w, h, t.msaa, t.contact !== false && scaleNow > 0.7); camera.aspect = W1 / H1; camera.fov = widen(player.fov, camera.aspect); camera.updateProjectionMatrix(); grass.userData.set(t.grass * grassNow);
  if (sky.sun.shadow.mapSize.x !== t.shadow) { sky.sun.shadow.mapSize.set(t.shadow, t.shadow); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; }
}
// Automatic graphics: if frames are slow, draw fewer pixels, then less grass. Climb back when there is room.
function tune(ms, dt) {
  if (restT > 5) { frameMs = 16; return; }
  frameMs = lerp(frameMs, Math.min(ms, 100), 0.05); tuned += dt; if (options.quality !== 'auto' || tuned < 1.6 || document.hidden || !document.hasFocus()) { if (!document.hasFocus()) frameMs = 16; return; }
  const goal = 1000 / (+options.fps || 60); if (frameMs > goal + 4.4 && (scaleNow > 0.5 || grassNow > 0.3)) { if (scaleNow > 0.72) scaleNow -= 0.1; else if (grassNow > 0.3) grassNow -= 0.3; else scaleNow -= 0.08; } else if (frameMs < goal + 0.6 && scaleNow < 1 && tuned > 12) scaleNow = Math.min(1, scaleNow + 0.06); else return; tuned = 0; applyQuality();
}
function applyOptions() { player.sensitivity = +options.sens; player.invert = options.invert; player.calm = pad.quiet = options.calm; sound.music = options.music; sound.setVolume(+options.vol); G.uWind.value = options.calm ? 0.3 : 1; try { localStorage.setItem(SAVE, JSON.stringify(options)); } catch { /* private browsing */ } if (post) { scaleNow = grassNow = 1; applyQuality(); } }

// ---------- WORDS ----------
function say(text, seconds = 5) { $('say').textContent = text; $('say').classList.add('on'); sayT = seconds; $('live').textContent = ''; setTimeout(() => { $('live').textContent = text; }, 40); }
function card(t) { const c = $('card'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
const hallNear = far => { let best = null, bd = far; for (const b of W.halls) { const d = gap(b, player.pos.x, player.pos.z); if (d < bd) { bd = d; best = b; } } return best; };
function whereAmI() {
  if (golf?.on) return golf.where();
  if (story.room) return `${story.tell()} You are facing ${compass(Math.sin(player.yaw), Math.cos(player.yaw))}.`;
  const p = player.pos, b = hallNear(150), s = streetAt(p.x, p.z), out = [`You are ${player.below ? `in the ${player.below.n} tunnel, under ${player.below.k === 'main' ? 'the street, between the Quad and the Forbes Center' : player.below.k === 'road' ? 'the East Campus Land Bridge' : 'Interstate 81'}` : section ? (section === 'The Quad' ? 'on the Quad' : `in ${section.replace(/^The /, 'the ')}`) : 'in Harrisonburg, off campus'}${s && !player.below ? `, near ${s}` : ''}.`];
  if (b) out.push(`${b.n} is ${feet(gap(b, p.x, p.z))} ${compass(clamp(p.x, b.box.x0, b.box.x1) - p.x || b.x - p.x, clamp(p.z, b.box.z0, b.box.z1) - p.z || b.z - p.z)}.`); if (atlas.goal) out.push(`${atlas.goal.n} is ${feet(Math.hypot(atlas.goal.x - p.x, atlas.goal.z - p.z))} ${compass(atlas.goal.x - p.x, atlas.goal.z - p.z)}.`);
  out.push(`You are facing ${compass(Math.sin(player.yaw), Math.cos(player.yaw))}.`, story.tell()); return out.join(' ');
}
let hudT = 0, toldAct = null;
function hud(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); if (!golf?.on) atlas.drawMini(dt); if ((hudT -= dt) > 0) return; hudT = 0.2; if (golf?.on) return golf.hud(); const p = player.pos, room = story.room, s = room ? section : sectionAt(p.x, p.z);
  document.body.classList.toggle('inside', !!room);
  if (s !== section || hudT === undefined) { const first = section === null; section = s; $('section').textContent = s || 'Harrisonburg'; if (s) { card(s); if (!first) $('live').textContent = `You have entered ${s.replace(/^The /, 'the ')}.`; } }
  const b = hallNear(45), st = streetAt(p.x, p.z); $('near').textContent = room ? room.hall || room.plan.name : player.below ? player.below.n : b && b.n !== s ? b.n : st || '';
  // Is there a sign to read?
  prompt = null; let bd = 4.5; if (!room && !story.now) for (const h of W.halls) if (h.sign) { const d = Math.min(Math.hypot(h.sign[0] - p.x, h.sign[1] - p.z), h.d ? Math.hypot(h.d[0] - p.x, h.d[1] - p.z) : 99); if (d < bd) { bd = d; prompt = { n: h.n, t: `${W.sections.find(q => q.n === h.s).t} ${h.w === 'stand' ? 'The gates are open. Climb the stairs to the concourse and find a seat.' : story.things.some(q => q.door === h.n) ? `You can go into ${h.n}. Walk up to its front door.` : `The doors of ${h.n} are locked. Only the big buildings have an inside.`}` }; } }
  if (!room && !story.now) for (const m of W.marks) { const d = Math.hypot(m.x - p.x, m.z - p.z) - (m.k === 'fountain' ? 4 : m.k === 'bigjimmy' ? 3 : 1); if (d < bd) { bd = d; prompt = m; } }
  const act = story.now, text = player.aiming ? fight.hint(input) : act ? `${input.pad ? 'X' : 'E'}: ${act.verb} ${act.n}` : prompt ? `${input.pad ? 'X' : 'E'}: read about ${prompt.n}` : !input.locked && !input.noLock && !input.touch && !input.pad ? 'Click to look around with the mouse' : ''; if ($('hint').textContent !== text) $('hint').textContent = text; $('readbtn').hidden = !(prompt || act) || player.aiming; const word = act ? act.short : 'Read'; if ($('readword').textContent !== word) $('readword').textContent = word; if (act && act !== toldAct && act.n !== toldAct?.n && !act.quiet) { $('live').textContent = `${act.verb[0].toUpperCase()}${act.verb.slice(1)} ${act.n}: ${input.pad ? 'press X' : 'press E'}.`; } toldAct = act; $('jumpword').textContent = player.grounded ? 'Jump' : 'Glide';
  const quest = story.s.track && !story.done(story.s.track) ? story.text(story.s.track) : ''; if ($('quest').textContent !== quest) $('quest').textContent = quest; const g = atlas.goal && !room ? atlas.goal : story.pin(), mine = g && g === atlas.goal; $('goal').hidden = !g || !$('boss').hidden; if (g) { const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); $('goaltext').textContent = `${g.n}, ${feet(d)}`; $('goaldir').setAttribute('transform', `rotate(${((player.camYaw - Math.atan2(dx, dz)) * 180 / Math.PI).toFixed(0)} 12 12)`); if (mine && d < 14) { say(`You have reached ${g.n}.`); sound.arrive(); atlas.goal = null; } }
}

// ---------- MENUS ----------
const dialogs = [...document.querySelectorAll('dialog')];
function openDialog(id) { if (golf?.on && (id === 'map' || id === 'journal')) return golf.map(); if (id === 'map' && story?.room?.plan.site) id = 'floor'; if (id === 'pause') { const R = story?.room; $('getout').hidden = !R && !golf?.on; $('getout').textContent = golf?.on ? 'Leave the course' : R?.plan.id === 'tunnels' ? 'Climb out of the tunnels' : R ? `Leave ${R.hall || R.plan.hall || 'the building'}` : ''; $('home').hidden = !!R || !!golf?.on; } const d = $(id); if (d.open) return; if (state === 'play') { state = 'paused'; input.active = false; input.clear(); input.release(); touch.reset(); } sound.open(); d.showModal(); d.scrollTop = 0; if (id === 'map') atlas.open(); if (id === 'options') fillOptions(); if (id === 'journal') story.journal(); if (id === 'saves') saves.open(); if (id === 'floor') { const k = story.dungeon, g = story.pin(), L = k.list(); $('floorh').textContent = L.name; $('floorpic').innerHTML = k.map(g && { x: g.x - story.room.ox, z: g.z - story.room.oz }); $('floorgo').textContent = g ? `Next: ${g.n}, ${feet(Math.hypot(g.x - player.pos.x, g.z - player.pos.z))} ${compass(g.x - player.pos.x, g.z - player.pos.z)}.` : ''; requestAnimationFrame(() => { const b = $('floorpic'), m = b.querySelector('svg > path:last-child')?.getBoundingClientRect(), r = b.getBoundingClientRect(); if (m) b.scrollLeft += m.left - r.left - r.width / 2; }); $('floorshut').textContent = L.shut.length ? `Shut: ${[...new Set(L.shut)].join(', ')}.` : ''; for (const [i, l] of [['floorups', L.ups], ['floorrooms', L.rooms]]) $(i).replaceChildren(...l.map(t => Object.assign(document.createElement('li'), { textContent: t }))); } if (id === 'talk') $('talkgo').querySelector('button:not(:disabled)')?.focus(); }
function closed() { if (dialogs.some(d => d.open)) return; if (state === 'paused') { state = 'play'; input.active = true; canvas.focus({ preventScroll: true }); input.grab(); last = performance.now(); } }
for (const d of dialogs) {
  d.addEventListener('close', closed);
  // Click or tap outside a window to close it. Both the press and the release must be outside, so a drag never closes it by accident.
  let out = false; const outside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }; d.addEventListener('pointerdown', e => { out = outside(e); }); d.addEventListener('click', e => { if (out && outside(e)) d.close(); out = false; });
}
document.addEventListener('click', e => { const o = e.target.closest('[data-open]'), c = e.target.closest('[data-close]'); if (o) openDialog(o.dataset.open); if (c) c.closest('dialog').close(); if (e.target.closest('[data-full]')) document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); });
if (document.fullscreenEnabled) document.querySelectorAll('[data-full]').forEach(b => { b.hidden = false; });
const shut = () => dialogs.forEach(d => d.open && d.close());
$('travel').onclick = () => { const p = atlas.picked; shut(); go(p); }; $('guide').onclick = () => { const p = atlas.picked, on = atlas.goal !== p; atlas.goal = on ? p : null; shut(); if (state === 'title') begin(); say(on ? `Follow the gold arrow to ${p.n}.` : 'Stopped pointing the way.'); };
$('playkal').onclick = () => { $('pause').close(); story.kalimba.free(); };
$('home').onclick = () => { shut(); fade(home); };
$('getout').onclick = $('getout2').onclick = () => { shut(); golf?.on ? golf.leave() : story.leave(); };
$('mainmenu').onclick = () => { shut(); fade(title); };
// Back to the title screen. The game is saved, so Start walking carries on from here.
function title() { if (story.room) story.leave(true); golf?.on && golf.stop(); story.save(); fight.rest(); atlas.goal = null; state = 'title'; input.active = false; input.clear(); input.release(); touch.reset(); $('hud').hidden = true; $('title').hidden = false; $('loading').textContent = 'Your game is saved.'; $('start').textContent = 'Carry on'; $('again').hidden = false; titleT = 0; section = null; $('start').focus(); }
// The loading screen for a building, or for a part of campus that is not built yet. curtain(null) lifts it.
function curtain(name, line = '', now = '') { $('dungeon').hidden = !name; if (!name) return; for (const [k, t] of [['dungeonname', name], ['dungeonline', line], ['dungeonsay', now]]) if ($(k).textContent !== t) $(k).textContent = t; }
function go(p) { if (state === 'title') begin(); fade(() => { put(...atlas.arrive(p)); if (atlas.goal === p) atlas.goal = null; sound.arrive(); say(`You arrive at ${p.n}.`); }); }
let fading = null; function fade(then, t = 0) { fading = { t, then }; }
// Where the camera is, and how near things must be built before you may look.
const eye = () => state === 'title' ? [-470, -470] : [player.pos.x, player.pos.z], NEAR = PHONE ? 70 : 120;
// While the screen is dark: build what is near, a little in every frame. Returns true when it is done.
function settle() { if (story.room) return true; const [x, z] = eye(), left = regions.work(x, z, NEAR, 30); fading.of ??= left + 1; if (left && performance.now() - (fading.from ??= performance.now()) > 160) curtain(section || sectionAt(x, z) || 'Harrisonburg', 'Stepping outside', `Building what is near, ${Math.round((1 - left / fading.of) * 100)} percent`); if (left) return false; if (fading.from) curtain(null); sortNear(camera, true); return true; }
function fillOptions() { for (const [k, v] of Object.entries({ quality: options.quality, fps: options.fps, sens: options.sens, vol: options.vol })) $(`o-${k}`).value = v; for (const k of ['invert', 'calm', 'clock', 'music', 'gentle', 'slow', 'line']) $(`o-${k}`).checked = options[k]; const h = $('o-hour'); h.value = [...h.options].map(o => +o.value).reduce((a, b) => Math.abs(b - hour) < Math.abs(a - hour) ? b : a); }
for (const k of ['quality', 'fps', 'sens', 'vol', 'invert', 'calm', 'clock', 'music', 'gentle', 'slow', 'line']) $(`o-${k}`).addEventListener('input', e => { options[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; applyOptions(); });
$('o-hour').addEventListener('input', e => { hourTo = null; hour = options.hour = +e.target.value; applyOptions(); });
input.onUnlock = () => { if (state === 'play') openDialog('pause'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state !== 'title') story?.save(); if (state === 'play') openDialog('pause'); } }); addEventListener('pagehide', () => { if (state !== 'title') story?.save(); });
// The live view takes over from the picture once it has been drawn a few times, so there is never a blank or half-built frame.
let revealed = false; function reveal(now) { if (revealed && !now) return; revealed = true; const p = $('poster'); if (!p) return; if (now) return p.remove(); p.classList.add('gone'); setTimeout(() => p.remove(), 1900); }
function begin() { reveal(true); state = 'play'; canvas.tabIndex = 0; $('title').hidden = true; $('hud').hidden = false; input.active = true; sound.start(); canvas.focus({ preventScroll: true }); input.grab(); const at = story.s.pos; fade(() => { at ? put(...at) : home(); player.follow(1); }, 1); if (!shown) { shown = true; say(story.saved ? 'Welcome back.' : input.touch ? 'Drag on the left to walk. Follow the gold arrow to Warden Opal.' : 'Follow the gold arrow to Warden Opal. Press J for your journal.', 9); } }
function loadGame(s, words) { shut(); story.load(s); $('again').hidden = false; $('start').textContent = 'Carry on'; const at = story.s.pos, there = () => { at ? put(...at) : home(); say(words, 7); }; if (state === 'title') { shown = true; begin(); there(); } else fade(there); }
let shown = false; $('start').onclick = begin; $('again').onclick = () => openDialog('restart'); $('reallyagain').onclick = () => { shut(); story.restart(); $('again').hidden = true; if (state === 'title') begin(); else fade(home); };

// ---------- EVERY FRAME ----------
let last = performance.now(), restT = 0, seenYaw = 0, seenPitch = 0;
function frame(now) {
  // No more than 60 pictures a second, even on a 120 Hz screen, or 30 if that is what you chose. The title, a window you are not using, and standing still for a while get 30.
  requestAnimationFrame(frame); const ms = now - last, rate = state === 'title' || !document.hasFocus() || restT > 6 ? 30 : +options.fps || 60; if (ms < 1000 / rate - 5) return; last = now; const dt = Math.min(ms / 1000, 0.05); pad.poll(dt, !!fight?.bow.lock); tick(dt, ms); if (!revealed && frameNo > 5) reveal();
}
export function tick(dt, ms = 16) {
  const playing = state === 'play', still = state === 'paused'; if (still && frameNo % 6) { frameNo++; return; }      // rest while a menu is open
  G.uTime.value += still ? 0 : dt; if (options.clock && !still) hour += dt / 75; if (hourTo !== null) { hour = lerp(hour, hourTo, 1 - Math.exp(-3 * dt)); if (Math.abs(hour - hourTo) < 0.03) { hour = hourTo; hourTo = null; } } if (hour >= 24 && hourTo === null) hour -= 24;
  if (playing) {
    if (input.hit('pause')) openDialog('pause'); else if (input.hit('map') || (golf?.on && input.hit('journal'))) openDialog('map'); else if (input.hit('help')) openDialog('help'); if (state === 'play' && !golf?.on) story.update(dt, input, G.uNight.value, hour); if (state === 'play' && !golf?.on && input.hit('read') && prompt && !story.now && !player.aiming) { $('signh').textContent = prompt.n; $('signtext').textContent = prompt.t; openDialog('sign'); }
    if (state === 'play') { touch.update(dt, player.aiming, !!fight.bow.lock, fight.bow.draw); golf?.on ? golf.update(dt, input) : fight.update(dt, input); }
    if (input.hit('where')) say(whereAmI(), 9); if (input.hit('mute')) { options.vol = options.vol > 0 ? 0 : 0.7; applyOptions(); say(options.vol ? 'Sound on.' : 'Sound off.', 2); } if (input.hit('cancel') && atlas.goal) { atlas.goal = null; say('Stopped pointing the way.', 2); }
    if (input.hit('time') && !golf?.on) { const s = [[8, 'Morning'], [13, 'Midday'], [16.6, 'Afternoon'], [18.7, 'Sunset'], [22, 'Night']], n = s.find(q => q[0] > hour + 0.4) || s[0]; hourTo = n[0] < hour ? n[0] + 24 : n[0]; say(`${n[1]}.`, 2); }
    if (state === 'play' && !golf?.on) { if (!fight.bow.lock) player.look(dt, input); const slow = player.aiming && !player.grounded && player.pos.y - floorAt(player.pos.x, player.pos.y, player.pos.z) > 1.5 ? 0.3 : 1; player.move(dt * slow, input); fight.bow.fly(dt * slow, fight.arrows >= fight.cap);      // time runs slowly while you aim in mid-air
      if ((bumpT -= dt) < 0 && player.bump === 'edge') { bumpT = 7; say('The map ends here for now.'); } }
    input.endFrame();
  }
  if (state === 'title' && atlas) { titleT += options.calm ? 0 : dt; const d = 112 + Math.cos(titleT * 0.04) * 12, e = Math.sin(titleT * 0.05) * 8 - 3, x = -423.6 - 0.756 * d - 0.654 * e, z = -434.25 - 0.654 * d + 0.756 * e; camera.position.set(x, heightAt(x, z) + 5.5, z); camera.lookAt(-423.6, heightAt(x, z) + 9, -434.25);      // over the open lawn, between the trees
    camera.updateMatrixWorld(); player.dist = 5.4; } else if (golf?.on) golf.view(dt); else player.follow(dt);
  G.uPlayer.value.copy(player.pos); if (!still) hero.update(dt, { pos: player.pos, yaw: player.yaw, speed: player.speed, grounded: player.grounded, vy: player.vel.y, gliding: player.gliding, bank: player.bank, ...(golf?.on ? golf.pose() : fight.pose(player)) }); if (golf?.on) golf.hold(); if (playing) fight.sword.follow();
  hero.show(player.dist > 1.0 || state === 'title' || !!golf?.on); sky.setTime(hour); lightCubes(hour, G.uTime.value, G.uNight.value, options.calm); sky.follow(state === 'title' ? camera.position : player.pos);
  if (!story?.room) { if (!still && !fading?.hold) regions.update(...eye(), camera); ground.update(camera.position.x, camera.position.z); sortNear(camera); grass.userData.cull(camera); } if (playing) { hud(dt); if (!golf?.on) fight.marks(input); } post.u.focus.value = player.aim * 0.8; if (story) post.u.hurt.value = options.calm ? 0 : Math.max(story.hitT * 1.1, playing && story.s.hp <= 2 ? 0.28 : 0);
  if (fading) { fading.t += dt * 3.2; if (fading.then && fading.t >= 1) { fading.then(); fading.then = null; fading.hold = true; } if (fading.hold) { fading.t = 1; if (settle()) fading.hold = false; } post.u.fade.value = fading.t < 1 ? fading.t : Math.max(0, 2.4 - fading.t) / 1.4; if (fading.t > 2.4) { fading = null; post.u.fade.value = 0; } }
  sound.update(dt, playing ? player.speed : 0, player.gliding, G.uNight.value, !!player.below || !!story?.room);
  const busy = !playing || !!golf?.on || player.speed > 0.05 || !player.grounded || player.aiming || !!story?.boss?.awake || story?.foes.some(f => !f.gone); if (busy && playing || player.camYaw !== seenYaw || player.camPitch !== seenPitch) restT = 0; else restT += dt; seenYaw = player.camYaw; seenPitch = player.camPitch;
  if (frameNo++ % (busy ? tier().every || 1 : 6) === 0 || frameNo < 4)      // shadows change slowly while you stand still
    renderer.shadowMap.needsUpdate = true;
  renderer.info.reset(); post.render(scene, camera); if (playing) tune(ms, dt);
}
// Refit whenever the picture or a map changes size, or the window moves to a sharper screen.
const fit = new ResizeObserver(() => { if (!post) return; applyQuality(); if (!atlas) return; atlas.size(); if (state !== 'title') atlas.drawMini(0); if ($('map').open) atlas.draw(); });
for (const c of [canvas, $('mini'), $('bigmap')]) fit.observe(c);
new ResizeObserver(() => document.body.style.setProperty('--under', `${Math.ceil($('section').parentElement.getBoundingClientRect().bottom) + 8}px`)).observe($('section').parentElement);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('live').textContent = 'The graphics stopped. Reload the page to carry on.'; });

build().then(() => { $('loading').textContent = 'Campus is ready.'; $('progress').hidden = true; $('start').disabled = false; if (!location.hash.includes('hold')) requestAnimationFrame(frame); })
  .catch(e => { console.error(e); $('progress').hidden = true; if (location.protocol === 'file:') $('loading').textContent = 'Open this page through a local web server. The README shows how.'; else window.loadFailed(e.message); });
// For testing from the browser's console: zelduke.go('Rose Library')
window.zelduke = { player, input, W, tick, options, renderer, scene, camera, put, get ready() { return !$('start').disabled; }, get atlas() { return atlas; }, get fight() { return fight; }, get golf() { return golf; }, regions, get story() { return story; }, get hero() { return hero; }, get state() { return state; }, begin, hour: h => { hour = h; hourTo = null; }, go: n => go(atlas.places.find(p => p.n === n)) };
