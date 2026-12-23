// The network itself. Everything a student does on paper is a few lines here.

const LETTERS = ['A', 'B', 'C', 'D'];

// Strokes are flat [x, y, x, y, ...] lists on a 600 by 600 sheet. A square counts once
// a line has crossed about a third of it, so tiny nicks at the edge are ignored.
function squares(strokes) {
  const length = Array(36).fill(0);
  for (const s of strokes) {
    for (let i = 0; i + 3 < s.length; i += 2) {
      const dx = s[i + 2] - s[i], dy = s[i + 3] - s[i + 1], d = Math.hypot(dx, dy);
      const n = Math.max(1, Math.round(d / 4));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const c = Math.floor((s[i] + dx * t) / 100), r = Math.floor((s[i + 1] + dy * t) / 100);
        if (c >= 0 && c < 6 && r >= 0 && r < 6) length[r * 6 + c] += d / n;
      }
    }
  }
  return length.map(l => (l > 30 ? 1 : 0));
}

// Square c (0 to 8) of quarter q, as a position on the whole sheet.
const place = (q, c) => (Math.floor(c / 3) + (q >> 1) * 3) * 6 + (c % 3) + (q % 2) * 3;

const eyeName = (net, i) => LETTERS[Math.floor(i / net.k)] + ((i % net.k) + 1);
const midName = j => 'M' + (j + 1);

function add(card, inputs) {
  let total = 0;
  for (let i = 0; i < card.length - 1; i++) total += card[i] * inputs[i];
  return total;
}

// asleep: a Set of names whose hand never goes up.
function think(net, sheet, asleep = new Set()) {
  const eyeTotals = net.eyes.map((card, i) => add(card, card.slice(0, 9).map((_, c) => sheet[place(Math.floor(i / net.k), c)])));
  const eyes = eyeTotals.map((t, i) => (t >= net.eyes[i][9] && !asleep.has(eyeName(net, i)) ? 1 : 0));
  const midTotals = net.mids.map(card => add(card, eyes));
  const mids = midTotals.map((t, j) => (t >= net.mids[j].at(-1) && !asleep.has(midName(j)) ? 1 : 0));
  const outs = net.outs.map(card => add(card, mids) + card.at(-1));
  const top = Math.max(...outs);
  return { eyeTotals, eyes, midTotals, mids, outs, winners: [0, 1, 2, 3].filter(k => outs[k] === top) };
}

if (typeof module !== 'undefined') module.exports = { squares, think, place, eyeName, midName };
