#!/usr/bin/env node
/*
 * Рендер нових стінгерів. Кожен рендериться один раз у PNG з альфа-каналом (out/frames/<назва>),
 * а вже з кадрів ffmpeg робить усі формати:
 *   ../brand/stingers/ucrl-stinger-<назва>.webm             — VP9 з альфою + Opus, для OBS
 *   ../brand/stingers/ucrl-stinger-<назва>-greenscreen.mp4  — на #00FF00, для монтажу
 *   ../brand/stingers/stingers-preview.mp4                  — усі підряд між сценами-прикладами
 *   out/ucrl-stinger-<назва>-alpha.mov                      — ProRes 4444, лише з --prores
 *
 *   node scripts/render-stingers.js [hex kickoff stripes replay slpk] [--encode] [--prores] [--no-reel]
 * --reel-only — лише демо-ролик із наявних кадрів стінгерів.
 * --encode — не рендерити кадри заново, лише перекодувати наявні.
 * Потрібен ffmpeg із libvpx-vp9 і libx264. CHROME=/шлях — свій chrome-headless-shell.
 */
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '..', 'brand', 'stingers');
const FRAMES = path.join(ROOT, 'out', 'frames');
const META = require('../src/stingers/meta.json');
const HOLD = 50; // як у src/stingers/Reel.jsx
const LOCAL = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browserExecutable = process.env.CHROME || (fs.existsSync(LOCAL) ? LOCAL : null);

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const list = META.filter((m) => !flag('--reel-only') && (!args.some((a) => META.some((x) => x.name === a)) || args.includes(m.name)));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a.flat()], { stdio: 'inherit' });
const wav = (m) => path.join(ROOT, 'public', m.sound);
const seq = (n) => ['-framerate', '60', '-i', path.join(FRAMES, n, '%03d.png')];

// Один процес — один браузер: композитинг у Chrome однопотоковий, тож паралелимо процесами
async function renderFrames(id, dir, from, to, serveUrl, inputProps) {
  const { selectComposition, renderStill, openBrowser } = require('@remotion/renderer');
  const browser = await openBrowser('chrome', { browserExecutable });
  const composition = await selectComposition({ serveUrl, id, inputProps, puppeteerInstance: browser, browserExecutable });
  for (let f = from; f < to; f++) {
    await renderStill({ composition, serveUrl, frame: f, imageFormat: 'png', inputProps, puppeteerInstance: browser, output: path.join(dir, `${String(f).padStart(3, '0')}.png`) });
  }
  await browser.close({ silent: true });
}

async function main() {
  if (args[0] === '--worker') {
    const [, id, dir, from, to, serveUrl, props] = args;
    await renderFrames(id, dir, +from, +to, serveUrl, JSON.parse(props));
    process.exit(0);
  }
  fs.mkdirSync(OUT, { recursive: true });
  if (!flag('--encode')) {
    const { bundle } = require('@remotion/bundler');
    const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.jsx'), publicDir: path.join(ROOT, 'public') });
    const jobs = [];
    const add = (id, name, total, props, size) => {
      const dir = path.join(FRAMES, name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      for (let a = 0; a < total; a += size) jobs.push([id, dir, a, Math.min(total, a + size), serveUrl, JSON.stringify(props)]);
    };
    for (const m of list) add(`UCRLStinger${m.id}`, m.name, m.duration, { sound: false }, 12);
    if (!flag('--no-reel')) add('UCRLStingersReel', 'reel', HOLD + 10 + META.reduce((s, m) => s + m.duration + HOLD, 0), { stingers: false }, 120);
    await Promise.all(
      [0, 1, 2, 3].map(async () => {
        while (jobs.length) {
          const job = jobs.shift();
          await new Promise((ok, bad) => {
            const p = spawn(process.execPath, [__filename, '--worker', ...job.map(String)], { stdio: ['ignore', 'ignore', 'inherit'] });
            p.on('exit', (c) => (c ? bad(new Error(`${job[0]} ${job[2]}: код ${c}`)) : ok()));
          });
          console.log('кадри', path.basename(job[1]), job[2], '–', job[3] - 1);
        }
      }),
    );
  }
  for (const m of list) {
    const file = path.join(OUT, `ucrl-stinger-${m.name}`);
    ff(seq(m.name), '-i', wav(m), '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '22', '-b:v', '0', '-row-mt', '1', '-auto-alt-ref', '0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:a', 'libopus', '-b:a', '192k', `${file}.webm`);
    ff('-f', 'lavfi', '-i', `color=0x00FF00:s=1920x1080:r=60:d=${m.duration / 60}`, seq(m.name), '-i', wav(m), '-filter_complex', '[0]format=gbrp[b];[b][1]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', `${file}-greenscreen.mp4`);
    if (flag('--prores')) ff(seq(m.name), '-i', wav(m), '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-c:a', 'pcm_s16le', path.join(ROOT, 'out', `ucrl-stinger-${m.name}-alpha.mov`));
  }
  const missing = META.filter((m) => !fs.existsSync(path.join(FRAMES, m.name, '000.png')));
  if (!flag('--no-reel') && missing.length) console.log('демо пропущено, немає кадрів:', missing.map((m) => m.name).join(', '));
  else if (!flag('--no-reel')) {
    let at = HOLD;
    const inputs = [];
    // звук демо збираємо окремо: стінгери по черзі, з паузами між ними
    const track = path.join(ROOT, 'out', 'reel.wav');
    const v = ['[0]format=gbrp[v0]'];
    const a = [];
    META.forEach((m, i) => {
      inputs.push('-itsoffset', String(at / 60), ...seq(m.name));
      v.push(`[v${i}][${1 + i}]overlay=format=gbrp:eof_action=pass[v${i + 1}]`);
      a.push(`[${i}]adelay=${Math.round((at / 60) * 1000)}:all=1[a${i}]`);
      at += m.duration + HOLD;
    });
    const n = META.length;
    ff(META.map((m) => ['-i', wav(m)]).flat(), '-filter_complex', [...a, `${META.map((_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0:duration=longest,apad=whole_dur=${(at + 10) / 60}[a]`].join(';'), '-map', '[a]', track);
    ff(seq('reel'), inputs, '-i', track, '-filter_complex', [...v, `[v${n}]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`].join(';'), '-map', '[v]', '-map', `${n + 1}:a`, '-c:v', 'libx264', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', path.join(OUT, 'stingers-preview.mp4'));
  }
  for (const f of fs.readdirSync(OUT)) console.log(f, `${(fs.statSync(path.join(OUT, f)).size / 1048576).toFixed(1)} МБ`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
