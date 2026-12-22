// GIF-нагадування «Обери свої ролі» для Discord: курсор проходить питання з «Канали і ролі» й натискає відповіді.
// Кадри рендерить Playwright: сторінка сама малює стан для моменту t (window.draw), GIF збирає ffmpeg.
// Запуск: node tools/brand-kit/render-roles-gif.js            → brand/kit/discord/roles-reminder.gif
//         node tools/brand-kit/render-roles-gif.js --still 1.2 6.4 …  → окремі кадри в .cache/roles (для перевірки)
// Питання й варіанти — у QUESTIONS (тексти такі самі, як на сервері), таймінги натискань — поле at.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', '..');
const cache = path.join(__dirname, '.cache', 'roles');
const out = path.join(root, 'brand', 'kit', 'discord', 'roles-reminder.gif');
const W = 800, H = 500, FPS = 25, SECONDS = 11;
const file = (...p) => 'file://' + path.join(root, ...p);
const rank = (n) => `<img src="${file('tools', 'brand-kit', 'roles', n + '.png')}">`;
const ticket = 'Потрібно створити тікет до адміністрації з підтвердженням рангу';

const QUESTIONS = [
  { title: 'Чи плануєте порушувати правила? <i>*</i>', options: [['💀', 'Так!'], ['❤️', 'Ні', { at: 3.2 }]] },
  { title: 'Чим ви плануєте зайнятися у цій спільноті?', hint: true, options: [['👥', 'Шукати тімейтів', { at: 4.35 }], ['🏆', 'Брати участь в змаганнях спільноти', { at: 4.8 }], ['👽', 'Бути частиною спільноти', { at: 5.25 }]] },
  { title: 'Який у вас ранг?', options: [[rank('ssl'), 'SSL', { note: ticket }], [rank('gc'), 'Grand Champion', { note: ticket }], [rank('champion'), 'Champion', { at: 6.75 }], [rank('diamond'), 'Diamond'], [rank('platinum'), 'Platinum'], [rank('gold'), 'Gold'], [rank('silver'), 'Silver'], [rank('bronze'), 'Bronze']] },
  { title: 'Чи бажаєте отримати роль, щоб не пропустити новий контент?', hint: true, options: [['📺', 'Хочу слідкувати за новинами спільноти!', { at: 7.95 }], ['👾', 'Хочу слідкувати за прямими трансляціями!', { at: 8.4 }]] },
];

const listIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 5h18M3 10h18M3 15h7M3 20h6"/><circle cx="16" cy="16.5" r="3.6"/><path d="m18.8 19.3 2.7 2.7"/></svg>';
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Unbounded;src:url(${file('motion/public/fonts/unbounded-cyr.woff2')});font-weight:200 900;unicode-range:U+0301,U+0400-045F,U+0490-0491}
@font-face{font-family:Unbounded;src:url(${file('motion/public/fonts/unbounded-lat.woff2')});font-weight:200 900}
@font-face{font-family:Onest;src:url(${file('motion/public/fonts/onest-cyr.woff2')});font-weight:100 900;unicode-range:U+0301,U+0400-045F,U+0490-0491}
@font-face{font-family:Onest;src:url(${file('motion/public/fonts/onest-lat.woff2')});font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;background:#000;font-family:Onest,'Noto Color Emoji',sans-serif;color:#F5F5F0}
.layer{position:absolute;inset:0;overflow:hidden}
#intro{background:#000}
h1{position:absolute;left:48px;top:36px;font:900 82px/1.14 Unbounded;letter-spacing:-.03em}
h1 b{color:#FFD23F;font-weight:900}
.side{position:absolute;left:48px;top:376px;width:330px;height:70px;border-radius:14px;background:#17171a;color:#b5b5bb;display:flex;align-items:center;gap:16px;padding:0 22px;font-weight:600;font-size:27px}
.side svg{width:34px;height:34px;flex:none}
#rings{position:absolute;inset:0}
#emblem{position:absolute;left:470px;top:105px;width:290px;height:290px}
#page{position:absolute;left:0;top:0;width:${W}px}
.tabs{height:64px;display:flex;gap:40px;padding:0 24px;align-items:center;font-weight:600;font-size:21px;color:#8e8e96;border-bottom:2px solid #1c1c1f}
.tabs span:first-child{color:#6b77ff;height:64px;line-height:62px;border-bottom:4px solid #6b77ff}
.head{padding:26px 24px 0;font-weight:700;font-size:24px}
section{margin:20px;padding:22px;background:#0a0a0c;border:1.5px solid #222226;border-radius:14px}
h2{font-weight:700;font-size:24px;line-height:1.25;margin-bottom:18px}
h2 i{color:#f23f43;font-style:normal}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.opt{position:relative;min-height:74px;border-radius:14px;background:#151517;border:2px solid #28282c;display:flex;align-items:center;gap:16px;padding:10px 18px;font-weight:600;font-size:20px;line-height:1.22}
.opt .ic{width:42px;height:42px;flex:none;display:grid;place-items:center;font-size:33px;line-height:1}
.opt img{width:48px;height:48px;margin:-3px}
.opt small{display:block;font-weight:500;font-size:13px;line-height:1.25;color:#b9b9bf;margin-top:3px}
.ck{position:absolute;right:-9px;top:-11px;width:30px;height:30px;border-radius:50%;background:#5865f2;display:grid;place-items:center}
.ck svg{width:16px;height:16px}
.hint{color:#77777f;font-size:16px;font-weight:500;margin-top:14px}
#end{background:#FFD23F;color:#000}
#end h3{position:absolute;left:0;right:0;top:150px;text-align:center;font:900 104px/1 Unbounded;letter-spacing:-.04em}
#end p{position:absolute;left:0;right:0;top:285px;text-align:center;font-weight:700;font-size:31px}
#cur{position:absolute;left:0;top:0;width:40px;height:46px;transform-origin:4px 3px}
#rip{position:absolute;left:0;top:0;width:90px;height:90px;margin:-45px;border-radius:50%;border:5px solid #FFD23F}
</style>
<div class="layer" id="intro">
  <svg id="rings" viewBox="0 0 ${W} ${H}" fill="none" stroke="#F5F5F0"><path d="M400 250H800" stroke-opacity=".14" stroke-width="2"/><circle cx="615" cy="250" r="185" stroke-opacity=".2" stroke-width="2.5"/><circle cx="615" cy="250" r="238" stroke-opacity=".11" stroke-width="2"/></svg>
  <h1>Обери<br>свої<br><b>ролі</b></h1>
  <img id="emblem" src="${file('brand/kit/logo/emblem/ucrl-emblem.svg')}">
  <div class="side">${listIcon}Канали і ролі</div>
</div>
<div class="layer" id="w1"></div><div class="layer" id="w2"></div>
<div class="layer" id="ui" style="background:#000"><div id="page">
  <div class="tabs"><span>Налаштувати</span><span>Перегляд каналів</span></div>
  <div class="head">Питання для персоналізації</div>
  ${QUESTIONS.map((q) => `<section><h2>${q.title}</h2><div class="grid">${q.options.map(([ic, label, o = {}]) => `<div class="opt" ${o.at ? `data-at="${o.at}"` : ''}><span class="ic">${ic}</span><span>${label}${o.note ? `<small>${o.note}</small>` : ''}</span><span class="ck"><svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8.5 3.4 3.4L13 5"/></svg></span></div>`).join('')}</div>${q.hint ? '<div class="hint">Оберіть усі варіанти, що підходять.</div>' : ''}</section>`).join('')}
  <div style="height:60px"></div>
</div></div>
<div class="layer" id="end"><h3>Готово!</h3><p>Ролі твої, канали відкриті</p></div>
<div class="layer" id="over" style="pointer-events:none"><div id="rip"></div>
<svg id="cur" viewBox="0 0 40 46"><path d="M4 3v34l8.6-8 5.6 13 6.6-2.8-5.6-12.8H31z" fill="#fff" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/></svg></div>
<script>
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const io = (p) => (p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const back = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
const seg = (t, a, b, e = io) => e(cl((t - a) / (b - a)));
const W = ${W}, H = ${H}, END = ${SECONDS};
let K; // розкладка: рахуємо один раз після завантаження
function setup() {
  const page = $('#page'), secs = $$('section'), opts = $$('.opt');
  page.style.transform = 'none';
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width * .62, y: r.top + r.height * .6 }; };
  const mid = secs.map((s) => { const r = s.getBoundingClientRect(); return Math.max(0, r.top + r.height / 2 - H / 2); });
  mid[0] = 0;
  const scroll = [[3.45, 3.95, 0], [5.5, 6.0, 1], [7.0, 7.5, 2]]; // між питаннями
  const sy = (t) => scroll.reduce((y, [a, b, i]) => y + (mid[i + 1] - mid[i]) * seg(t, a, b), mid[0]);
  const at = (el) => box(el);
  const side = box($('.side'));
  // шлях курсора: [час прибуття, ціль у координатах екрана (на той момент), скільки стояти]
  const scr = (el, t) => { const b = at(el); return { x: b.x, y: b.y - sy(t) }; };
  const stops = [
    { t: .35, x: 640, y: 470 }, { t: 1.1, ...side, x: side.x + 20 }, { t: 1.45, ...side, x: side.x + 20 },
    { t: 2.35, ...scr(opts[0], 2.35) }, { t: 2.75, ...scr(opts[0], 2.75) }, // вагається над «Так!»
    ...opts.filter((o) => o.dataset.at).flatMap((o) => { const c = +o.dataset.at; return [{ t: c - .08, ...scr(o, c) }, { t: c + .1, ...scr(o, c) }]; }),
    { t: 9.2, x: 860, y: 540 },
  ];
  K = { sy, stops, opts, clicks: [1.25, ...opts.filter((o) => o.dataset.at).map((o) => +o.dataset.at)] };
}
function cursor(t) {
  const s = K.stops;
  if (t <= s[0].t) return { x: s[0].x + (1 - seg(t, 0, .35)) * 0, y: s[0].y + 80 * (1 - seg(t, .1, .35)) };
  for (let i = 1; i < s.length; i++) if (t <= s[i].t) {
    const a = s[i - 1], b = s[i], p = seg(t, a.t, b.t), arc = Math.sin(Math.PI * p) * Math.min(26, Math.hypot(b.x - a.x, b.y - a.y) * .1);
    return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - arc };
  }
  return s[s.length - 1];
}
// Діагональна шторка −55°: попереду жовта й біла смуги, за ними нова сцена
const D = H / Math.tan(55 * Math.PI / 180) / 2;
const edge = (x) => 'polygon(0 0,' + (x + D) + 'px 0,' + (x - D) + 'px 100%,0 100%)';
function wipe(el, p, c1, c2) {
  const x = -D - 260 + p * (W + 2 * D + 260);
  $('#w1').style.cssText = 'background:' + c1 + ';clip-path:' + edge(x + 240 * Math.sin(Math.PI * cl(p)) + 1) ;
  $('#w2').style.cssText = 'background:' + c2 + ';clip-path:' + edge(x + 110 * Math.sin(Math.PI * cl(p)) + 1);
  el.style.clipPath = edge(x);
}
window.draw = (t) => {
  const { sy, opts, clicks } = K, order = [$('#intro'), $('#ui'), $('#end')];
  const cuts = [[1.4, 1.95, 1, '#FFD23F', '#F5F5F0'], [8.7, 9.2, 2, '#F5F5F0', '#000'], [END - .5, END, 0, '#000', '#F5F5F0']];
  let base = 0, active = null;
  for (const c of cuts) { if (t >= c[1]) base = c[2]; else if (t > c[0]) active = c; }
  order.forEach((el, i) => { el.style.display = i === base || (active && i === active[2]) ? '' : 'none'; el.style.clipPath = ''; el.style.zIndex = i === base ? 1 : 3; });
  for (const id of ['#w1', '#w2']) $(id).style.cssText = 'display:none';
  if (active) { wipe(order[active[2]], io(cl((t - active[0]) / (active[1] - active[0]))), active[3], active[4]); $('#w1').style.zIndex = 2; $('#w2').style.zIndex = 2; }
  $('#over').style.zIndex = 5;
  $('#page').style.transform = 'translateY(' + -sy(t) + 'px)';

  const c = cursor(t);
  const last = clicks.filter((k) => t >= k - .08).pop();
  const press = last === undefined ? 0 : Math.max(0, 1 - Math.abs(t - last) / .1);
  $('#cur').style.transform = 'translate(' + (c.x - 4) + 'px,' + (c.y - 3) + 'px) scale(' + (1 - .16 * press) + ')';
  $('#cur').style.display = t < .1 || t > 9.15 ? 'none' : '';
  const rp = last === undefined ? 1 : cl((t - last) / .36);
  $('#rip').style.cssText = rp > 0 && rp < 1 ? 'transform:translate(' + c.x + 'px,' + c.y + 'px) scale(' + (.25 + .85 * (1 - (1 - rp) ** 3)) + ');border-width:' + 7 * (1 - rp) + 'px' : 'display:none';

  const s = $('.side'), hot = t > .95 && t < 2;
  s.style.background = hot ? '#34343a' : '#17171a'; s.style.color = hot ? '#fff' : '#b5b5bb';
  s.style.transform = 'scale(' + (1 - .05 * (last === 1.25 ? press : 0)) + ')';
  for (const o of opts) {
    const k = +o.dataset.at || Infinity, r = o.getBoundingClientRect(), on = t >= k;
    const over = t > 2 && t < 8.7 && c.x > r.left && c.x < r.right && c.y > r.top && c.y < r.bottom;
    o.style.borderColor = on ? '#5865f2' : over ? '#4a4a52' : '#28282c';
    o.style.background = on ? '#11111f' : over ? '#1e1e22' : '#151517';
    let x = 0;
    if (o === opts[0] && t > 2.4 && t < 2.8) x = 5 * Math.sin((t - 2.4) * 48) * (1 - (t - 2.4) / .4); // «Так!» нервово здригається
    o.style.transform = 'translateX(' + x + 'px) scale(' + (Math.abs(t - k) < .1 ? 1 - .035 * press : 1) + ')';
    o.querySelector('.ck').style.transform = 'scale(' + (on ? Math.max(0, back(cl((t - k) / .24))) : 0) + ')';
  }
  const e = seg(t, 8.95, 9.35, (p) => 1 - (1 - p) ** 4);
  $('#end h3').style.transform = 'translateY(' + 60 * (1 - e) + 'px)';
  $('#end p').style.transform = 'translateY(' + 90 * (1 - seg(t, 9.02, 9.45, (p) => 1 - (1 - p) ** 4)) + 'px)';
};
</script>`;

(async () => {
  fs.rmSync(cache, { recursive: true, force: true });
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(path.join(cache, 'stage.html'), html);
  const still = process.argv.indexOf('--still');
  const times = still > 0 ? process.argv.slice(still + 1).map(Number) : Array.from({ length: FPS * SECONDS }, (_, i) => i / FPS);
  const browser = await chromium.launch();
  const queue = times.map((t, i) => [t, i]);
  await Promise.all([0, 1, 2].map(async () => {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    page.on('pageerror', (e) => { console.error(e); process.exit(1); });
    await page.goto('file://' + path.join(cache, 'stage.html'));
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all(['900 40px Unbounded', '600 20px Onest'].map((f) => document.fonts.load(f, 'Аa'))); await Promise.all([...document.images].map((i) => i.decode())); setup(); });
    while (queue.length) {
      const [t, i] = queue.shift();
      await page.evaluate((t) => window.draw(t), t);
      await page.screenshot({ path: path.join(cache, still > 0 ? `t${t.toFixed(2)}.png` : `f${String(i).padStart(3, '0')}.png`) });
    }
  }));
  await browser.close();
  if (still > 0) return;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(cache, 'f%03d.png'), '-filter_complex', '[0]split[a][b];[a]palettegen=max_colors=255:stats_mode=full:reserve_transparent=1[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', out], { stdio: 'inherit' });
  console.log(`${path.relative(root, out)}  ${W}×${H}, ${times.length} кадрів, ${FPS} к/с, ${(fs.statSync(out).size / 1048576).toFixed(2)} МБ`);
})();
