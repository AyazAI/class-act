const $ = id => document.getElementById(id);
const scene = new Scene($('photo'));
const state = { set: 'daydream', n: 26, truth: null, turn: 0, picked: null, playing: 0 };

const hash = new URLSearchParams(location.hash.slice(1));
if (SETS[hash.get('set')]) state.set = hash.get('set');
if (SETS.daydream.nets[hash.get('people')]) state.n = +hash.get('people');

const set = () => SETS[state.set];
const net = () => set().nets[state.n];
const narrow = matchMedia('(max-width: 760px)');

function build() {
  scene.build(set(), state.n, narrow.matches);
  if (!state.picked || !scene.svg.querySelector(`[data-name="${state.picked}"]`)) state.picked = 'M2';
  scene.asleep.clear();
  words();
  peek();
  history.replaceState(null, '', `#set=${state.set}&people=${state.n}`);
}

function words() {
  const st = net().stats, n = state.n;
  $('sets').innerHTML = Object.entries(SETS).map(([key, s]) => `<label><input type="radio" name="set" value="${key}" ${key === state.set ? 'checked' : ''}><span><b>${s.title}</b>${s.kinds.map(icon).join('')}</span></label>`).join('');
  $('sizes').innerHTML = Object.keys(set().nets).map(k => `<label><input type="radio" name="size" value="${k}" ${+k === n ? 'checked' : ''}><span>${k}</span></label>`).join('');
  $('sizenote').textContent = `One card each for ${n} people. Pick the size just below your class size: anyone spare draws.` + (n === 16 ? ' With fewer than 16, some people take two cards.' : '');
  $('pages').textContent = `${pack(set(), n).length} pages, single-sided, A4 or US Letter. Black and white is fine.`;
  $('works').innerHTML = `With ${n} people and no mistakes, this set got <b>${pct(st.right)}</b> of 14,000 doodles right. All were drawn by real people and none were used in training. If one count in twenty goes wrong, it's ${pct(st.slip5)}.`;
  $('learned').innerHTML = `In a computer test with this set, a typical class went from knowing nothing to <b>${pct(st.learn[16])}</b> right after 16 doodles. Guessing gets 25%.`;
}

// The card of whoever is picked, with their sum for the drawing on the easel.
function peek() {
  const name = state.picked, N = net(), r = scene.r, k = set().kinds.indexOf(name);
  scene.picked = name;
  let body, sum, isUp;
  if (k >= 0) { body = outCard(N, k, name); sum = `For this drawing: ${r.outs[k]}.`; }
  else if (name[0] === 'M') {
    const j = +name.slice(1) - 1;
    body = midCard(N, j); isUp = r.mids[j]; sum = `For this drawing: ${r.midTotals[j]}, so ${isUp ? 'hand up' : 'hand stays down'}.`;
  } else {
    const i = LETTERS.indexOf(name[0]) * N.k + +name.slice(1) - 1;
    body = eyeCard(N, i); isUp = r.eyes[i]; sum = `For this drawing: ${r.eyeTotals[i]}, so ${isUp ? 'hand up' : 'hand stays down'}.`;
  }
  const nap = scene.asleep.has(name);
  $('peekname').textContent = k >= 0 ? `The ${name} card` : `${name}'s card`;
  $('peek').innerHTML = `<div class="inside">${body}</div>`;
  $('tally').textContent = !scene.strokes.length ? 'Tap anyone in the photo to see their card.' : nap ? `${name} is asleep, so that hand never goes up.` : sum;
  $('sleep').hidden = k >= 0;
  $('sleep').textContent = nap ? `Wake ${name} up` : `Let ${name} fall asleep`;
  scene.draw(scene.t);
}

function result() {
  const r = scene.r, kinds = set().kinds, said = r.winners.map(w => kinds[w]);
  let s = '';
  if (said.length > 1) s = `A tie, so the class can't decide.` + (state.truth ? ` It was ${a(state.truth)}.` : '');
  else if (state.truth) s = said[0] === state.truth ? 'Right.' : `Wrong. It was ${a(state.truth)}.`;
  else s = `If that's wrong, try drawing it bigger, so it touches the edges.`;
  $('result').textContent = s;
}

function play() {
  if (!scene.sheet.some(Boolean)) { $('result').textContent = 'Draw something first.'; return; }
  const id = ++state.playing;
  $('result').textContent = '';
  $('hint').hidden = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { scene.draw(scene.end); result(); return; }
  const t0 = performance.now();
  requestAnimationFrame(function f(now) {
    if (id !== state.playing) return;
    const t = Math.max(.001, (now - t0) / 1000);
    scene.draw(Math.min(t, scene.end));
    if (t < scene.end) requestAnimationFrame(f); else result();
  });
}

function load(strokes, truth) {
  state.playing++;
  state.truth = truth;
  scene.t = 0;
  scene.show(strokes);
  $('hint').hidden = strokes.length > 0;
  $('result').textContent = '';
  peek();
}

function another() {
  const kinds = set().kinds, i = state.turn++;
  const kind = kinds[[3, 1, 0, 2, 2, 0, 3, 1][i % 8]];
  load(DOODLES[kind][(i * 3 + 1) % DOODLES[kind].length], kind);
}

$('go').onclick = play;
$('next').onclick = () => { another(); play(); };
$('clear').onclick = () => { load([], null); if ($('photo').getBoundingClientRect().top < 0) $('photo').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
$('sleep').onclick = () => {
  const n = state.picked;
  scene.asleep.has(n) ? scene.asleep.delete(n) : scene.asleep.add(n);
  scene.plan(); peek();
  if (scene.t >= scene.end) result();
};
$('sets').onchange = e => { state.set = e.target.value; scene.strokes = []; build(); state.turn = 0; another(); play(); document.querySelector(`#sets [value="${state.set}"]`).focus(); };
$('sizes').onchange = e => { state.n = +e.target.value; build(); if (scene.strokes.length) play(); document.querySelector(`#sizes [value="${state.n}"]`).focus(); };
narrow.onchange = () => { build(); };

const pickKid = e => { const g = e.target.closest?.('.kid'); if (g) { state.picked = g.dataset.name; peek(); } return g; };
$('photo').addEventListener('click', pickKid);
$('photo').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && pickKid(e)) e.preventDefault(); });

// Drawing straight onto the sheet at the top of the photo.
let line = null;
const spot = e => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('photo').getScreenCTM().inverse()), { x, y, s } = scene.pic;
  return [Math.round((p.x - x) / s * 600), Math.round((p.y - y) / s * 600)];
};
const inside = ([x, y]) => x >= 0 && y >= 0 && x <= 600 && y <= 600;
$('photo').addEventListener('pointerdown', e => {
  const p = spot(e);
  if (!inside(p)) return;
  e.preventDefault();
  if (scene.t > 0 || state.truth) load([], null);
  $('photo').setPointerCapture(e.pointerId);
  line = [...p];
  scene.strokes.push(line);
  $('hint').hidden = true;
});
$('photo').addEventListener('pointermove', e => {
  if (!line) return;
  const p = spot(e).map(v => Math.max(0, Math.min(599, v)));
  if (Math.hypot(p[0] - line.at(-2), p[1] - line.at(-1)) < 5) return;
  line.push(...p);
  scene.show(scene.strokes);
});
for (const ev of ['pointerup', 'pointercancel']) $('photo').addEventListener(ev, () => { if (line) { line = null; peek(); } });
$('photo').addEventListener('touchstart', e => { if (inside(spot(e.touches[0]))) e.preventDefault(); }, { passive: false });

const fillPack = () => { $('pack').innerHTML = pack(set(), state.n).join(''); };
addEventListener('beforeprint', fillPack);
$('print').onclick = () => { fillPack(); document.fonts.ready.then(() => print()); };

build();
another();
document.fonts.ready.then(() => { if (!hash.has('still')) play(); });
