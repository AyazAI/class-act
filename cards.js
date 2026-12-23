// The card texts, used both on screen and in the printed pack.

const PER_SHEET = 2;
const a = kind => ({ apple: 'an apple', 'ice cream': 'an ice cream', envelope: 'an envelope', hourglass: 'an hourglass', umbrella: 'an umbrella', pants: 'pants' }[kind] || 'a ' + kind);

function strokePaths(strokes) {
  return strokes.map(s => 'M' + s.slice(0, 2).join(' ') + 'L' + s.slice(2).join(' ')).join('');
}

const ICONS = { apple: 0, 'ice cream': 0, hourglass: 0, rainbow: 0, candle: 0, envelope: 0, umbrella: 0, pants: 0, sailboat: 0, 't-shirt': 0, lollipop: 0 };
const iconStrokes = kind => DOODLES[kind][ICONS[kind]];
const icon = kind => `<svg class="icon" viewBox="-20 -20 640 640" aria-hidden="true"><path d="${strokePaths(iconStrokes(kind))}"/></svg>`;

const chip = (name, w) => `<span class="chip ${w > 0 ? 'plus' : 'minus'}"><i>${w > 0 ? '+' : '−'}</i>${name}</span>`;

function chips(card, name) {
  const all = card.slice(0, -1).map((w, i) => [w, name(i)]).filter(x => x[0]);
  const plus = all.filter(x => x[0] > 0), minus = all.filter(x => x[0] < 0);
  return { plus: plus.map(x => chip(x[1], 1)).join(''), minus: minus.map(x => chip(x[1], -1)).join('') };
}

function handLines(c) {
  return `<ul class="rules">` +
    (c.plus ? `<li><b>Add 1</b> for each of these with a hand up: ${c.plus}</li>` : '') +
    (c.minus ? `<li><b>Take away 1</b> for each of these: ${c.minus}</li>` : '') + `</ul>`;
}

function eyeCard(net, i) {
  const card = net.eyes[i], letter = eyeName(net, i)[0];
  const cells = card.slice(0, 9).map(w => `<span class="${w > 0 ? 'plus' : w < 0 ? 'minus' : ''}">${w > 0 ? '+' : w < 0 ? '−' : ''}</span>`).join('');
  return `<div class="look">${cells}</div><div class="say"><p>Look at piece ${letter}. Which of your marked squares have a line in them? Start at 0.</p>
    <ul class="rules"><li><b>Add 1</b> for a line in a <span class="key plus">+</span> square.</li>${card.slice(0, 9).some(w => w < 0) ? '<li><b>Take away 1</b> for a line in a <span class="key minus">−</span> square.</li>' : ''}</ul>
    <p class="goal">Hand up if you have <b>${card[9]}</b> or more.</p></div>`;
}

function midCard(net, j) {
  const card = net.mids[j];
  return `<div class="say"><p>Watch the picture tables. Start at 0.</p>${handLines(chips(card, i => eyeName(net, i)))}
    <p class="goal">Hand up if you have <b>${card.at(-1)}</b> or more.</p></div>`;
}

function outCard(net, k, kind) {
  const card = net.outs[k];
  return `${icon(kind)}<div class="say"><p>Watch the M row. Start at <b>${card.at(-1)}</b>.</p>${handLines(chips(card, midName))}
    <p class="goal">Hold up that many fingers. Most fingers wins.</p></div>`;
}

const tent = (badge, body, cls = '') => `<section class="tent ${cls}"><div class="badge"><div>${badge}</div></div><div class="inside">${body}</div></section>`;

const grid = (strokes, number) => `<section class="grid"><svg viewBox="-14 -14 628 628">
  ${Array.from({ length: 36 }, (_, i) => `<rect x="${(i % 6) * 100}" y="${Math.floor(i / 6) * 100}" width="100" height="100"/>`).join('')}
  ${strokes ? `<path class="ink" d="${strokePaths(strokes)}"/>` : ''}
  <path class="cut" d="M300 -14V614M-14 300H614"/>
  ${LETTERS.map((l, q) => `<text x="${(q % 2) * 300 + 8}" y="${(q >> 1) * 300 + 25}">${l}${number ? ' · ' + number : ''}</text>`).join('')}
  </svg></section>`;

function learnSheet(net, kind) {
  const m = net.mids.length + 1;
  return `<section class="learn"><h3>${icon(kind)} ${kind}: learning sheet</h3>
    <p>Add up the newest number in every column whose hand is up, plus the "always" column. That is your total. If you should have won and didn't, <b>add 1</b> in each of the columns you used. If you tied with or beat the right answer, <b>take away 1</b> in each of the columns you used. Everyone else changes nothing.</p>
    <table><tr>${net.mids.map((_, j) => `<th>${midName(j)}</th>`).join('')}<th>always</th></tr><tr>${'<td>0</td>'.repeat(m)}</tr>${('<tr>' + '<td></td>'.repeat(m) + '</tr>').repeat(8)}</table></section>`;
}

// Ready-made doodles for a first go: two of each, all ones this very set of cards gets right.
function readyMade(set, net) {
  const all = set.kinds.map(kind => DOODLES[kind].filter((d, i) => {
    const r = think(net, squares(d));
    return i !== ICONS[kind] && r.winners.length === 1 && set.kinds[r.winners[0]] === kind;
  }).slice(0, 2));
  return [[2, 0], [0, 0], [3, 0], [1, 0], [0, 1], [3, 1], [1, 1], [2, 1]].map(([k, n]) => ({ kind: set.kinds[k], strokes: all[k][n] }));
}

function roomPlan(net) {
  const dot = (x, y, t, c) => `<g><circle cx="${x}" cy="${y}" r="12" class="${c}"/><text x="${x}" y="${y + 4}">${t}</text></g>`;
  let s = '<text class="lab" x="300" y="14">front of the room</text>';
  net.mids.forEach((_, j) => { s += dot(300 + (j - (net.mids.length - 1) / 2) * 44, 40, midName(j), 'm'); });
  LETTERS.forEach((l, q) => {
    const x = 84 + q * 144;
    s += `<rect x="${x - 60}" y="80" width="120" height="50" rx="4"/><text class="tab" x="${x}" y="111">table ${l}</text>`;
    for (let i = 0; i < net.k; i++) s += dot(x + (i - (net.k - 1) / 2) * 25, 146, l + (i + 1), 'e');
  });
  for (let k = 0; k < 4; k++) s += dot(230 + k * 46, 196, '', 'o');
  return `<svg class="plan" viewBox="0 0 600 236">${s}<text class="lab" x="300" y="228">the four answers, at the back, facing the M row</text></svg>`;
}

function pack(set, n) {
  const net = set.nets[n], ready = readyMade(set, net), st = net.stats;
  const jobs = [
    ...net.eyes.map((_, i) => tent(eyeName(net, i), eyeCard(net, i), 'eye')),
    ...net.mids.map((_, j) => tent(midName(j), midCard(net, j), 'mid')),
    ...set.kinds.map((kind, k) => tent(icon(kind) + `<span>${kind}</span>`, outCard(net, k, kind), 'out')),
  ];
  const pairs = list => Array.from({ length: Math.ceil(list.length / PER_SHEET) }, (_, i) => list.slice(i * 2, i * 2 + 2).join(''));
  const pages = [
    `<div class="teach"><h1>Class Act</h1><h2>${set.title}: a network of ${n} people</h2>
      <p>Your class is going to recognise a drawing that none of them has seen whole. The picture is cut in four, each table sees one piece, and hands going up carry the answer to the back of the room.</p>
      <h3>Get ready</h3>
      <ol><li>Cut the card sheets in half. Fold each one so it stands up, with the big name facing the others.</li>
      <li>Hand out all ${n} cards. Too few people? Some can take two cards. Extra people draw.</li>
      <li>Sit like this. The M row faces the tables, and everyone must be able to see the row they watch.</li></ol>${roomPlan(net)}
      <h3>Play</h3>
      <ol><li>Cut doodle 1 along the dashed lines, without saying what it is. Table A gets piece A, and so on.</li>
      <li>Say <b>"Tables!"</b> They count, and hands go up. A line counts if it really crosses the square, so ignore tiny nicks at the edge. Hands stay up until the end.</li>
      <li>Say <b>"Middles!"</b> The M row counts hands, then puts up their own.</li>
      <li>Say <b>"Answers!"</b> Fingers go up. The most fingers wins. A tie means the class can't decide.</li>
      <li>Hold the four pieces together and see.</li></ol>
      <p class="answers"><b>Ready-made doodles:</b> ${ready.map((r, i) => `${i + 1} ${r.kind}`).join(', ')}. These are ones the cards get right if nobody slips.</p>
      <p>Then use the blank sheets. The artist draws ${set.kinds.map(a).join(', ').replace(/, ([^,]*)$/, ' or $1')}, big enough to touch the edges of the grid. Lines only, no colouring in.</p></div>`,
    `<div class="teach"><h3>Things to ask</h3>
      <ul><li>Did anyone know the answer before the end? Where in the room was the answer?</li>
      <li>What does your card look for? Could you tell from the card alone?</li>
      <li>What happens if the artist draws something that isn't one of the four? (The class still picks one. Real networks do that too.)</li></ul>
      <h3>Try breaking it</h3>
      <ul><li>One person keeps their hand down all game. In a computer test the class dropped from ${pct(st.right)} right to ${pct(st.asleep)} on average, or ${pct(st.worst)} if it was the most important person.</li>
      <li>Swap two people's cards but not their seats. Turn a piece upside down.</li></ul>
      <h3>Second lesson: let the class learn</h3>
      <p>The cards were worked out by a computer, from thousands of real doodles. This time the four answers start knowing nothing.</p>
      <ol><li>The tables and the M row keep their cards. The answers get a learning sheet instead, with a 0 in every column.</li>
      <li>Play a doodle. Each answer adds up its columns and says the total out loud.</li>
      <li>Tell the class what the doodle was. If that answer had the highest total on its own, nobody changes anything. If not, follow the rule on the sheet.</li>
      <li>Do all four kinds before you repeat one, and keep going.</li></ol>
      <p>In a computer test, a typical class went from knowing nothing to ${pct(st.learn[16])} right after 16 doodles. Guessing gets 25%. Real networks change every card this way, not only the last row.</p>
      <h3>Good to know</h3>
      <p>With no slips, these cards got ${pct(st.right)} of ${Number(TESTED).toLocaleString('en')} unseen doodles right. If one count in twenty goes wrong, that falls to ${pct(st.slip5)}, so go slowly the first time. This has been tested on a computer and not yet with a real class.</p>
      <p class="small">Doodles from the Quick, Draw! dataset by Google, CC BY 4.0.</p></div>`,
    ...pairs(ready.map((r, i) => grid(r.strokes, i + 1))),
    grid() + grid(),
    ...pairs(jobs),
    ...pairs(set.kinds.map(k => learnSheet(net, k))),
  ];
  return pages.map(p => `<div class="sheet">${p}</div>`);
}

const pct = v => Math.round(v * 100) + '%';
const TESTED = 14000;
