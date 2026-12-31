// Saving a game to a JSON file, and loading one on another computer. The game also saves by itself in the browser: see save() in js/story.js.
import { VERSION } from './version.js';
import { QUESTS, FINDS, FISH, FOOD } from './tales.js';
import { PARTS } from './regalia.js';

const FORMAT = 1, $ = id => document.getElementById(id), whole = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or, own = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list = v => Array.isArray(v) ? v : [];
const finished = s => Object.keys(QUESTS).filter(k => (s.q[k] || 0) >= QUESTS[k].steps.length).length, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** The text of a save file. */
export const write = s => JSON.stringify({ game: 'zelduke', format: FORMAT, version: VERSION, saved: new Date().toISOString(), story: s }, null, 2) + '\n';

/** Reads a save file. Returns { s, saved }, or throws an Error whose message is fit to show. Only values the game knows are kept, so a damaged or edited file can't break it. */
export function read(text) {
  let d; try { d = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('That file isn’t a Zelduke save, or it is damaged. Nothing was changed.'); }
  if (d?.game !== 'zelduke' || !d.story?.q) throw new Error('That file isn’t a Zelduke save. Nothing was changed.');
  if (!(d.format <= FORMAT)) throw new Error('That save comes from a newer version of Zelduke. Update the game here first. Nothing was changed.');
  const t = d.story, s = { q: {}, f: {}, bag: {} }, q = own(t.q), f = own(t.f), bag = own(t.bag);
  for (const k of Object.keys(QUESTS)) if (Object.hasOwn(q, k)) s.q[k] = whole(q[k], 0, QUESTS[k].steps.length, 0);
  if (PARTS.some(p => (s.q[p.q] || 0) < QUESTS[p.q].steps.length)) delete s.q.mace; // it needs all the parts
  for (const [k, v] of Object.entries(f).slice(0, 200)) if (/^[a-z][a-z0-9]{0,19}$/i.test(k) && k !== 'constructor' && (Number.isFinite(v) || typeof v === 'boolean' || ['have', 'look', 'done'].includes(v))) s.f[k] = v;
  if ('placed' in s.f) s.f.placed = whole(s.f.placed, 0, 5, 0);
  for (const k of [...Object.keys(FOOD), 'fish']) if (Object.hasOwn(bag, k)) s.bag[k] = whole(bag[k], 0, 999, 0);
  s.finds = FINDS.map(x => x.id).filter(id => list(t.finds).includes(id)); s.fish = FISH.filter(x => list(t.fish).includes(x));
  s.max = whole(t.max / 2, 5, 20, 5) * 2; s.hp = whole(t.hp, 1, s.max, s.max); s.coins = whole(t.coins, 0, 999999, 0);
  s.pos = Array.isArray(t.pos) && t.pos.length === 3 && t.pos.every(v => Number.isFinite(v) && Math.abs(v) < 6000) ? t.pos : null; s.track = Object.hasOwn(QUESTS, t.track) ? t.track : null;
  const when = new Date(d.saved); return { s, saved: isNaN(when) ? null : when };
}

/** A save in one line, for people. */
export const sum = s => `${finished(s)} of ${Object.keys(QUESTS).length} quests finished, ${s.finds.length} of ${FINDS.length} small finds, ${many(s.coins, 'coin')} and ${many(s.max / 2, 'heart')}`;

/** The "Save and load" window. o: story, playing(), use(s) */
export function savesWindow(o) {
  const { story } = o, pick = $('savefile'); let got = null; const tell = (t, bad) => { $('savesay').textContent = ''; $('savesay').classList.toggle('bad', !!bad); setTimeout(() => { $('savesay').textContent = t; }, 30); }, ask = on => { $('loadask').hidden = !on; $('savemain').hidden = on; if (!on) got = null; };
  $('savenow').onclick = () => {
    if (o.playing()) story.save(); const d = new Date(), two = n => String(n).padStart(2, '0'), name = `zelduke-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`, a = document.createElement('a'), url = URL.createObjectURL(new Blob([write(story.s)], { type: 'application/json' }));
    a.href = url; a.download = name; a.hidden = true; $('saves').append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); tell(`Your game is in ${name}. Look for it in your downloads.`);
  };
  $('loadnow').onclick = () => { pick.value = ''; pick.click(); };
  pick.onchange = async () => {
    const file = pick.files[0]; if (!file) return;
    if (file.size > 1e6) return tell('That file is too big to be a Zelduke save. Nothing was changed.', true); let text; try { text = await file.text(); } catch { return tell('That file could not be opened. Nothing was changed.', true); }
    try { got = read(text); } catch (e) { return tell(e.message, true); }
    tell(''); const { s, saved } = got; ask(true); $('loadwhat').textContent = `${file.name}${saved ? `, saved ${saved.toLocaleString([], { dateStyle: 'long', timeStyle: 'short' })}` : ''}: ${sum(s)}.`; $('loadover').textContent = story.saved ? `It takes the place of the game in this browser, which has ${sum(story.s)}. That can’t be undone.` : 'There is no other game in this browser, so nothing is lost.'; $('loadaskh').focus();
  };
  $('loadyes').onclick = () => { const g = got; ask(false); if (g) o.use(g.s, `Game loaded: ${sum(g.s)}.`); }; $('loadno').onclick = () => { ask(false); tell('Nothing was changed.'); $('loadnow').focus(); };
  return { open() { ask(false); $('savesay').textContent = ''; const none = !story.saved && !o.playing(); $('savenow').disabled = none; $('savenone').hidden = !none; } };
}
