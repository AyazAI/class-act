// The class photo: draws everyone and shows what they do at time t (in seconds).

const SKIN = ['#8d5a3b', '#f0c8a0', '#c68642', '#5c3a26', '#e3ac7d', '#a86f45'];
const HAIR = ['#1d1a1a', '#3b2417', '#6b3e20', '#b5722a', '#23212b', '#d9a441'];
const SHIRT = ['#d9482b', '#f2b632', '#2d5f8a', '#4b8a4e', '#7a4b86', '#e88ba0', '#f4efe2', '#1f8a86'];
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2; };
const pop = v => { v = clamp(v); return v === 1 ? 1 : 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2; };

const HAIRS = [
  c => `<path d="M-16 1C-19-22 19-22 16 1C12-9 4-10-2-10C-8-10-13-7-16 1Z" fill="${c}"/>`,
  c => `<path d="M-17 22C-23-28 23-28 17 22L12 20C14 4 13-6 5-10C-4-4-13-5-13 4L-12 20Z" fill="${c}"/>`,
  c => `<g fill="${c}"><circle cx="-12" cy="-9" r="8"/><circle cx="-4" cy="-15" r="8"/><circle cx="6" cy="-15" r="8"/><circle cx="13" cy="-8" r="8"/></g>`,
  c => `<g fill="${c}"><circle cx="-18" cy="-10" r="8"/><circle cx="18" cy="-10" r="8"/><path d="M-16 1C-17-22 17-22 16 1C8-8-8-8-16 1Z"/></g>`,
  c => `<path d="M-17 2L-19-12L-10-13L-8-22L0-16L8-22L10-13L19-13L16 2C10-8-10-8-17 2Z" fill="${c}"/>`,
  (c, s) => `<path d="M-19 34C-25-27 25-27 19 34C12 38-12 38-19 34Z" fill="${s}"/>`,
];

function kid(i, name, tag) {
  const skin = SKIN[(i * 5 + (i >> 2)) % 6], hair = HAIR[(i * 7 + 1) % 6], shirt = SHIRT[(i * 3 + (i >> 3)) % 8], h = (i * 11 + (i >> 1)) % 6;
  const scarf = h === 5, top = scarf ? SHIRT[(i * 3 + 2) % 8] : hair;
  return `<g class="kid" data-name="${name}" tabindex="0" role="button" aria-label="${name}">
    <rect class="hit" x="-28" y="-48" width="56" height="112"/>
    <g class="arm"><path d="M0 0V-42" stroke="${shirt}" stroke-width="12"/><path d="M0-34V-52" stroke="${skin}" stroke-width="9"/><circle cy="-57" r="7" fill="${skin}"/></g>
    ${scarf ? HAIRS[5](0, top) : ''}
    <path d="M-27 90V46C-27 28-14 24 0 24C14 24 27 28 27 46V90Z" fill="${shirt}"/>
    ${scarf ? '' : `<rect x="-5" y="12" width="10" height="17" rx="5" fill="${skin}"/>`}
    <ellipse rx="14.500" ry="16.500" cy="1" fill="${skin}"/>
    ${scarf ? '<path d="M-16 4C-18-22 18-22 16 4C12-10-12-10-16 4Z" fill="' + top + '"/>' : HAIRS[h](top)}
    <g class="face"><circle cx="-5" cy="2" r="1.900"/><circle cx="5" cy="2" r="1.900"/><path class="mouth" d="M-4 9Q0 12 4 9"/></g>
    <path class="nap" d="M-8 3Q-5 5-2 3M2 3Q5 5 8 3M-2 10H2"/>
    ${tag}</g>`;
}

const badgeTag = n => `<rect class="tag" x="-16" y="38" width="32" height="20" rx="3"/><text class="tagt" y="53">${n}</text>`;

class Scene {
  constructor(svg) { this.svg = svg; this.asleep = new Set(); this.t = 0; }

  build(set, n, narrow) {
    Object.assign(this, { set, net: set.nets[n], narrow });
    const { k, mids } = this.net, E = 4 * k, M = mids.length;
    const W = this.W = narrow ? 600 : 1240, ep = narrow ? 53 : 55;
    const pic = this.pic = narrow ? { x: 185, y: 16, s: 230 } : { x: 530, y: 12, s: 180 };
    const q = this.q = narrow ? 96 : 88;
    this.groups = LETTERS.map((_, g) => narrow ? { x: 150 + (g % 2) * 300, y: 268 + (g >> 1) * 236 } : { x: 160 + g * 306.7, y: 204 });
    this.pos = {};
    this.net.eyes.forEach((_, i) => { const g = this.groups[Math.floor(i / k)]; this.pos[eyeName(this.net, i)] = { x: g.x + (i % k - (k - 1) / 2) * ep, y: g.y + q + 62 }; });
    const my = narrow ? 786 : 484, mp = Math.min(narrow ? 72 : 118, (W - 20) / M), oy = narrow ? 954 : 676, op = narrow ? 146 : 230;
    mids.forEach((_, j) => { this.pos[midName(j)] = { x: W / 2 + (j - (M - 1) / 2) * mp, y: my }; });
    this.outPos = [0, 1, 2, 3].map(o => ({ x: W / 2 + (o - 1.5) * op, y: oy }));
    this.H = oy + (narrow ? 90 : 112);
    const bench = (y, c) => `<rect class="bench" x="0" y="${y}" width="${W}" height="${this.H - y}" fill="${c}"/>`;
    const at = (p, inner, size = 1) => `<g transform="translate(${p.x} ${p.y}) scale(${size})">${inner}</g>`;
    const sm = narrow ? 1 : 1.15, so = narrow ? 1.05 : 1.3;
    const eyes = from => this.net.eyes.map((_, i) => i).filter(i => !narrow || (i < 2 * k) === (from === 0)).map(i => at(this.pos[eyeName(this.net, i)], kid(i, eyeName(this.net, i), badgeTag(eyeName(this.net, i))))).join('');
    const e0 = this.pos.A1.y + 66;
    this.svg.setAttribute('viewBox', `0 0 ${W} ${this.H}`);
    this.svg.innerHTML = `
      ${eyes(0)}${bench(e0, 'var(--b1)')}
      ${narrow ? eyes(1) + bench(this.pos.C1.y + 66, 'var(--b1)') : ''}
      ${mids.map((_, j) => at(this.pos[midName(j)], kid(E + j, midName(j), badgeTag(midName(j))), sm)).join('')}${bench(my + 66 * sm, 'var(--b2)')}
      ${this.outPos.map((p, o) => at(p, kid(E + M + o + 2, set.kinds[o], `<g class="board"><rect x="-37" y="34" width="74" height="64" rx="3"/><svg x="-25" y="36" width="50" height="50" viewBox="-40 -40 680 680"><path d="${strokePaths(iconStrokes(set.kinds[o]))}"/></svg></g>`), so)).join('')}
      <g class="wires"></g>
      ${this.outPos.map(p => at({ x: p.x + (narrow ? 40 : 58), y: p.y - 14 }, '<g class="count"><circle r="19"/><text y="8"></text></g>')).join('')}
      <g class="sheetpic"><rect class="paper" x="${pic.x}" y="${pic.y}" width="${pic.s}" height="${pic.s}"/>
        ${Array.from({ length: 36 }, (_, i) => `<rect class="sq" x="${pic.x + (i % 6) * pic.s / 6}" y="${pic.y + Math.floor(i / 6) * pic.s / 6}" width="${pic.s / 6}" height="${pic.s / 6}"/>`).join('')}
        <svg class="live" x="${pic.x}" y="${pic.y}" width="${pic.s}" height="${pic.s}" viewBox="0 0 600 600"><path/></svg></g>
      ${LETTERS.map((l, g) => `<g class="piece"><rect class="paper" width="${q}" height="${q}"/>
        ${Array.from({ length: 9 }, (_, c) => `<rect class="sq" x="${(c % 3) * q / 3}" y="${Math.floor(c / 3) * q / 3}" width="${q / 3}" height="${q / 3}"/>`).join('')}
        <svg width="${q}" height="${q}" viewBox="${(g % 2) * 300} ${(g >> 1) * 300} 300 300"><path/></svg></g>`).join('')}
      <g class="shout"><path/><text></text></g>`;
    const all = s => [...this.svg.querySelectorAll(s)];
    this.el = { pieces: all('.piece'), pic: all('.sheetpic')[0], sq: all('.sheetpic .sq'), wires: all('.wires')[0], counts: all('.count'), shout: all('.shout')[0], kids: all('.kid') };
    this.show(this.strokes || []);
  }

  show(strokes) {
    this.strokes = strokes;
    this.sheet = squares(strokes);
    const d = strokePaths(strokes.filter(s => s.length > 3));
    this.svg.querySelectorAll('.live path, .piece path').forEach(p => p.setAttribute('d', d));
    this.el.sq.forEach((r, i) => r.classList.toggle('on', !!this.sheet[i]));
    this.el.pieces.forEach((p, g) => p.querySelectorAll('.sq').forEach((r, c) => r.classList.toggle('on', !!this.sheet[place(g, c)])));
    this.plan();
  }

  plan() {
    this.r = think(this.net, this.sheet, this.asleep);
    const E = this.net.eyes.length, M = this.net.mids.length;
    this.tE = 1.1; this.tM = this.tE + E * .06 + .7; this.midStep = 2.9 / M; this.tO = this.tM + 2.9 + .5; this.tW = this.tO + 4 * .62 + .35; this.end = this.tW + .7;
    this.draw(this.t);
  }

  wire(from, to, w, on, o) {
    const y1 = from.y + (from.y === this.pos.M1.y && !this.narrow ? 78 : 66), y2 = to.y - 20, m = (y1 + y2) / 2;
    return `<path class="${w > 0 ? 'plus' : 'minus'}${on ? ' on' : ''}" style="opacity:${o}" d="M${from.x} ${y1}C${from.x} ${m} ${to.x} ${m} ${to.x} ${y2}"/>`;
  }

  draw(t) {
    this.t = t;
    const { net, r, pic, q, el } = this, k = net.k, E = net.eyes.length;
    const tear = ease(t / .9), half = pic.s / 2;
    el.pic.style.opacity = t > 0 ? .28 : 1;
    el.pic.classList.toggle('used', t > 0);
    el.pieces.forEach((p, g) => {
      const G = this.groups[g], x0 = pic.x + (g % 2) * half, y0 = pic.y + (g >> 1) * half, s = half / q + (1 - half / q) * tear;
      p.style.display = t > 0 ? '' : 'none';
      p.setAttribute('transform', `translate(${x0 + (G.x - q / 2 - x0) * tear} ${y0 + (G.y - y0) * tear}) scale(${s}) rotate(${Math.sin(tear * Math.PI) * (g % 2 ? 7 : -7)})`);
    });
    const lift = (n, on, start) => { this.lifts[n] = on ? pop((t - start) / .32) : 0; };
    this.lifts = {};
    net.eyes.forEach((_, i) => lift(eyeName(net, i), r.eyes[i], this.tE + i * .06));
    net.mids.forEach((_, j) => lift(midName(j), r.mids[j], this.tM + (j + .7) * this.midStep));
    let wires = '';
    net.mids.forEach((card, j) => {
      const u = (t - this.tM - j * this.midStep) / this.midStep, o = clamp(u * 4) * clamp((1.9 - u) * 2);
      if (o > 0) card.slice(0, -1).forEach((w, i) => { if (w) wires += this.wire(this.pos[eyeName(net, i)], this.pos[midName(j)], w, r.eyes[i], o); });
    });
    net.outs.forEach((card, n) => {
      const u = (t - this.tO - n * .62) / .62, o = clamp(u * 4) * clamp((1.7 - u) * 2);
      if (o > 0) card.slice(0, -1).forEach((w, j) => { if (w) wires += this.wire(this.pos[midName(j)], this.outPos[n], w, r.mids[j], o); });
      const s = pop((t - this.tO - (n + .55) * .62) / .3), c = el.counts[n];
      c.style.display = t > this.tO + (n + .55) * .62 ? '' : 'none';
      c.setAttribute('transform', `scale(${Math.max(0, s)})`);
      c.lastElementChild.textContent = r.outs[n];
      const won = t > this.tW && r.winners.includes(n);
      c.classList.toggle('won', won);
      this.lifts[this.set.kinds[n]] = won && r.winners.length === 1 ? pop((t - this.tW) / .3) : 0;
    });
    el.wires.innerHTML = wires;
    el.kids.forEach((g, i) => {
      const n = g.dataset.name, up = this.lifts[n] || 0, side = i % 2 ? 1 : -1;
      g.querySelector('.arm').setAttribute('transform', `translate(${19 * side} 40) rotate(${side * (170 - 163 * up)}) `);
      g.querySelector('.arm').style.visibility = up > 0 ? 'visible' : 'hidden';
      g.classList.toggle('up', up > .3);
      g.classList.toggle('asleep', this.asleep.has(n));
      g.classList.toggle('picked', this.picked === n);
    });
    this.shoutAt(t);
  }

  shoutAt(t) {
    const { r, el, W } = this, s = this.el.shout, on = t > this.tW;
    s.style.display = on ? '' : 'none';
    if (!on) return;
    const one = r.winners.length === 1, kinds = this.set.kinds;
    const words = one ? (kinds[r.winners[0]] === 'pants' ? "It's pants!" : `It's ${a(kinds[r.winners[0]])}!`) : `${r.winners.map(w => kinds[w]).join(' or ')}?`;
    const size = one ? (this.narrow ? 34 : 38) : 25, w = words.length * size * .56 + 40, p = this.outPos[r.winners[0]];
    const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, p.x)), y = p.y - (this.narrow ? 92 : 100), px = p.x - x;
    s.setAttribute('transform', `translate(${x} ${y}) scale(${Math.max(.01, pop((t - this.tW) / .35))})`);
    s.firstElementChild.setAttribute('d', `M${-w / 2} -32H${w / 2}V24H${px + 12}L${px} 44L${px - 12} 24H${-w / 2}Z`);
    const x2 = s.lastElementChild; x2.textContent = words; x2.setAttribute('font-size', size); x2.setAttribute('y', size * .22 - 1);
  }
}
