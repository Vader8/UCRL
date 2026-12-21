import { AbsoluteFill, Audio, Easing, random, staticFile } from 'remotion';
import { Blur, useF } from './blur';
import { CX, CY, decay, Emblem, EMBLEM, Flare, Flash, hexPath, HF, K, lerp, shake, Solid, W, WF, Y } from './kit';

/*
 * «Соти»: гекси арени хвилею сходяться від країв до центру — жовтий фронт, за ним чорна підлога.
 * Емблема падає в центр монетою, удар прокочується по сотах, і вони хвилею перевертаються назад.
 */

// Удари стоять на пів кадру: стрибок потрапляє між затворами, а не всередину розмиття (інакше один кадр двоїться)
const T = { in0: 0, inSpread: 20, inDur: 15, cover: 36, coin0: 24, hit: 40.5, out0: 60, outSpread: 22, outDur: 15 };

const R = 112;
const HW = Math.sqrt(3) * R;
const TILES = [];
for (let row = -5; row <= 5; row++) {
  for (let col = -7; col <= 7; col++) {
    const x = CX + col * HW + (row & 1 ? HW / 2 : 0);
    const y = CY + row * 1.5 * R;
    if (x < -HW || x > WF + HW || y < -1.5 * R || y > HF + 1.5 * R) continue;
    const dx = x - CX;
    const dy = y - CY;
    const d = Math.hypot(dx, dy);
    const r = random(`hex-${row}-${col}`);
    TILES.push({ x, y, d, dn: Math.min(1, d / 1090), ang: (Math.atan2(dy, dx) * 180) / Math.PI, r, chalk: random(`hexc-${row}-${col}`) < 0.13 });
  }
}
const BIG = hexPath(0, 0, R + 1.2); // трохи більший за комірку, щоб не було щілин
const EDGE = hexPath(0, 0, R - 3.5);
const CORE = hexPath(0, 0, R - 17);

const mix = (a, b, t) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [p, q] = [h(a), h(b)];
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * Math.min(1, Math.max(0, t)))).join(',')})`;
};

const waveAt = (f) => lerp(f, [T.hit, T.hit + 24], [120, 1500], Easing.out(Easing.quad));

const Tiles = () => {
  const f = useF();
  const wave = waveAt(f);
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        {TILES.map((t, i) => {
          const a = f - (T.in0 + (1 - t.dn) * T.inSpread + t.r * 2.5);
          const b = f - (T.out0 + t.dn * T.outSpread + t.r * 2.5);
          if (a <= 0 || b >= T.outDur) return null;
          // переворот навколо осі, перпендикулярної до напрямку на центр
          const p = lerp(a, [0, T.inDur], [0, 1], Easing.bezier(0.3, 0.9, 0.4, 1));
          const q = lerp(b, [0, T.outDur], [0, 1], Easing.bezier(0.6, 0, 0.75, 0.3));
          const flip = Math.sin((Math.PI / 2) * p) * Math.cos((Math.PI / 2) * q);
          const size = (0.55 + 0.45 * p) * (1 - 0.4 * q);
          const push = -(1 - p) * 90 + q * 130;
          // колір: жовтий фронт, що гасне до чорного; назад — знову жовтий
          const lit = Math.max(1 - lerp(a, [T.inDur * 0.45, T.inDur + 3], [0, 1]), lerp(b, [-5, 3], [0, 1]));
          const bump = Math.exp(-(((t.d - wave) / 95) ** 2)) * (f >= T.hit ? lerp(f, [T.hit, T.hit + 24], [1, 0.35]) : 0);
          const glow = Math.exp(-t.d / 520);
          const front = t.chalk ? W : Y;
          const face = mix('#0B0B0B', front, Math.max(lit, 0.62 * bump));
          const core = mix('#121212', front, Math.max(lit * 0.94, 0.4 * bump));
          const line = 0.1 + 0.4 * glow + 0.75 * bump;
          const inset = 1 - 0.07 * bump;
          return (
            <g key={i} transform={`translate(${t.x} ${t.y}) rotate(${t.ang}) translate(${push} 0) scale(${flip * size} ${size}) rotate(${-t.ang})`}>
              <path d={BIG} fill={lit > 0.02 ? front : K} />
              <g transform={`scale(${inset})`}>
                <path d={EDGE} fill={face} stroke={Y} strokeWidth={1.8} strokeOpacity={line * (1 - lit)} />
                <path d={CORE} fill={core} stroke={lit > 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.035)'} strokeWidth={2} />
              </g>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

// Емблема-монета: крутиться навколо вертикальної осі, падає з камери, на виході — перекид назад
const Coin = () => {
  const f = useF();
  if (f < T.coin0 || f > T.out0 + 13) return null;
  const inn = lerp(f, [T.coin0, T.hit], [0, 1], Easing.bezier(0.5, 0, 0.9, 0.7));
  let s = 3.1 + (1 - 3.1) * inn;
  let rot = -300 * (1 - lerp(f, [T.coin0, T.hit + 1], [0, 1], Easing.bezier(0.3, 0.3, 0.7, 1)));
  if (f >= T.hit) {
    const a = f - T.hit;
    s = 1 - 0.06 * Math.exp(-a / 3) * Math.cos(a * 0.9) + lerp(a, [0, 22], [0, 0.04]);
  }
  const q = lerp(f, [T.out0 - 4, T.out0 + 12], [0, 1], Easing.bezier(0.65, 0, 0.85, 0.5));
  rot += 270 * q;
  s *= 1 - 0.75 * q;
  const [x, y] = shake(f, T.hit);
  const back = Math.cos((rot * Math.PI) / 180) < 0;
  const op = lerp(f, [T.coin0, T.coin0 + 4], [0, 1]);
  return (
    <AbsoluteFill>
      <Emblem
        s={s}
        x={x}
        y={y}
        op={op}
        blur={lerp(f, [T.coin0, T.hit - 5], [14, 0])}
        transform={`perspective(1500px) rotateY(${back ? rot + 180 : rot}deg)`}
        // зворотний бік монети — м'яч без написів
        textOp={back ? 0 : 1}
        lettersOp={back ? 0 : 1}
        ballOp={back ? 0.9 : 0.35}
        ringW={10 + 6 * decay(f, T.hit, 5)}
        spin={f * 1.2}
      />
    </AbsoluteFill>
  );
};

const Ring = () => {
  const f = useF();
  const p = lerp(f, [T.hit, T.hit + 22], [0, 1], Easing.out(Easing.cubic));
  if (p <= 0 || p >= 1) return null;
  const r0 = 250 * EMBLEM;
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        <circle cx={CX} cy={CY} r={r0 + 780 * p} fill="none" stroke={Y} strokeWidth={14 * (1 - p)} opacity={1 - p} />
      </svg>
    </AbsoluteFill>
  );
};

// М'яке сяйво під емблемою — поза розмиттям, щоб не було кілець градієнта
const Glow = () => {
  const f = useF();
  const I = lerp(f, [T.coin0, T.hit], [0, 0.16]) * lerp(f, [T.out0 - 4, T.out0 + 4], [1, 0]) + 0.22 * decay(f, T.hit, 8) * (f < T.out0 ? 1 : 0);
  if (I < 0.005) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(760px 760px at 50% 50%, rgba(255,210,63,${I}), rgba(255,210,63,0))` }} />;
};

export const HexStinger = ({ bg = 'transparent', sound = true }) => {
  const f = useF();
  return (
    <AbsoluteFill style={{ background: bg }}>
      {sound && <Audio src={staticFile('stinger-hex.wav')} />}
      <Solid on={f >= T.cover + 2 && f < T.out0} />
      <Blur samples={16} shutter={200} still={[[T.cover + 2, T.out0 - 5]]}>
        <Tiles />
      </Blur>
      <Glow />
      <Blur samples={18} shutter={150} still={[[T.hit + 23, T.out0 - 5]]}>
        <Ring />
        <Coin />
      </Blur>
      <Flare I={lerp(f, [T.hit - 2, T.hit], [0, 1]) * (f < T.hit ? 1 : decay(f, T.hit, 7))} />
      <Flash o={lerp(f, [T.hit - 1, T.hit, T.hit + 5], [0, 0.8, 0])} />
    </AbsoluteFill>
  );
};
