// node tools/film.js out-folder [one time in seconds]   (needs playwright, a server at the parent folder of the repo, and card pages in ../film)
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const [, , out, only] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log(e.message));
  await p.goto('http://localhost:8124/repo/tools/film.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const n = Math.round(await p.evaluate(() => LENGTH) * 30); console.log(n, 'frames');
  const [part, parts] = (process.env.PART || '0/1').split('/').map(Number);
  for (const i of only ? only.split(',').map(t => t * 30) : Array.from({ length: n }, (_, i) => i).filter(i => i % parts === part)) {
    await p.evaluate(t => frame(t), i / 30);
    await p.screenshot({ path: `${out}/${String(Math.round(i)).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
  }
  await b.close();
})();
