// node test.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const box = {}; vm.createContext(box);
vm.runInContext(['nets.js', 'class.js', 'cards.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8').replace(/if \(typeof module.*\n/, '')).join('\n') +
  '\nObject.assign(this, { SETS, DOODLES, squares, think, pack, eyeName, midName, readyMade });', box);
const { SETS, DOODLES, squares, think, pack, eyeName, readyMade } = box;

let checked = 0;
for (const [key, set] of Object.entries(SETS)) {
  for (const [n, net] of Object.entries(set.nets)) {
    assert.equal(net.eyes.length + net.mids.length + net.outs.length, +n);
    // Every card is doable: few things to look at, and the hand can really go up and stay down.
    for (const c of [...net.eyes, ...net.mids]) {
      const w = c.slice(0, -1), plus = w.filter(x => x > 0).length, minus = w.filter(x => x < 0).length;
      assert(w.every(x => Math.abs(x) <= 1) && plus + minus <= 5 && plus >= c.at(-1) && c.at(-1) >= 1, `${key} ${n} has a card nobody can use: ${c}`);
    }
    for (const c of net.outs) {
      const w = c.slice(0, -1), low = c.at(-1) - w.filter(x => x < 0).length, high = c.at(-1) + w.filter(x => x > 0).length;
      assert(low >= 0 && high <= 10, 'fits on two hands');
    }
    // Play the printed cards by reading their text, as a class would.
    const pages = pack(set, +n).join(''), cards = pages.split('<section class="tent').slice(1);
    assert.equal(cards.length, +n);
    let right = 0, total = 0;
    set.kinds.forEach((kind, k) => DOODLES[kind].forEach(d => {
      const sheet = squares(d), up = {}, fingers = [];
      cards.forEach((html, i) => {
        const need = +html.match(/you have <b>(\d+)/)?.[1];
        if (i < net.eyes.length) {
          const letter = html.match(/piece (\w)/)[1], q = 'ABCD'.indexOf(letter);
          const marks = html.match(/class="look">(.*?)<\/div>/s)[1].split('</span>').slice(0, 9);
          let t = 0;
          marks.forEach((m, c) => { const row = Math.floor(c / 3) + (q > 1 ? 3 : 0), col = c % 3 + (q % 2 ? 3 : 0); if (sheet[row * 6 + col]) t += m.includes('minus') ? -1 : m.includes('plus') ? 1 : 0; });
          up[html.match(/<div>(\w\d)<\/div>/)[1]] = t >= need;
        } else {
          let t = +(html.match(/Start at <b>(\d+)/)?.[1] || 0);
          for (const [, sign, who] of html.matchAll(/chip (plus|minus)"><i>.<\/i>(\w\d)/g)) if (up[who]) t += sign === 'plus' ? 1 : -1;
          if (need) up[html.match(/<div>(M\d)<\/div>/)[1]] = t >= need; else fingers.push(t);
        }
      });
      const r = think(net, sheet);
      assert.equal(fingers.join(), r.outs.join());
      checked++; total++;
      right += r.winners.length === 1 && r.winners[0] === k;
    }));
    assert(readyMade(set, net).every(r => r.strokes), 'eight ready-made doodles');
    assert(Math.abs(right / total - net.stats.right) < 0.09, `${key} ${n}: ${right}/${total} on the shipped doodles, ${net.stats.right} in the full test`);
    console.log(`${set.title}, ${n} people: ${right} of ${total} shipped doodles right`);
  }
}
console.log(`Printed cards and page agree on all ${checked} games.`);
