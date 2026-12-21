import { AbsoluteFill, Audio, Easing, staticFile } from 'remotion';
import { Blur, useF } from './blur';
import { loadBrandFonts } from '../fonts';
import { Ball, CY, display, HF, K, lerp, Solid, WF, Y } from './kit';

loadBrandFonts();

/*
 * «Повтор»: велетенський м'яч прокочується кадром і лишає за собою жовте табло з рухомим написом.
 * Далі час розвертається — напис летить назад, м'яч котиться у зворотний бік і змітає табло.
 * Напис міняється властивістю text.
 */

const T = { in0: 0, in1: 26, cover: 27, rew: 44, out0: 54, out1: 81 };
const D = 1330; // м'яч більший за кадр, тому край табло завжди схований під ним
const X0 = -D / 2 - 60;
const X1 = WF + D / 2 + 60;
const EIN = Easing.bezier(0.45, 0.1, 0.5, 0.95);
const EOUT = Easing.bezier(0.5, 0.05, 0.6, 0.85);
const ballX = (f) => (f < 40 ? lerp(f, [T.in0, T.in1], [X0, X1], EIN) : lerp(f, [T.out0, T.out1], [X1, X0], EOUT));
const rotOf = (x) => ((x - X0) / (D / 2)) * (180 / Math.PI); // котиться без проковзування

// Пробіг рядків: уперед, гальмо, перемотка назад
const travel = (f) => {
  const fwd = lerp(f, [0, T.rew], [-900, 0], Easing.out(Easing.cubic));
  const wind = lerp(f, [T.rew - 5, T.rew, T.rew + 4], [0, 46, 0], Easing.inOut(Easing.quad)); // замах перед перемоткою
  const rew = lerp(f, [T.rew, T.out1], [0, -3600], Easing.in(Easing.quad));
  return fwd + wind + rew;
};

const ROW = HF / 3;
const FS = 250;

// Подвійна стрілка перемотки між словами
const Arrows = ({ solid }) => (
  <svg width={224} height={186} viewBox="0 0 232 200" style={{ flex: 'none', margin: '0 46px', overflow: 'visible' }}>
    {[0, 1].map((k) => (
      <path key={k} d="M100 8 L8 100 L100 192 Z" transform={`translate(${k * 116} 0)`} fill={solid ? K : 'none'} stroke={K} strokeWidth={solid ? 12 : 5} strokeLinejoin="round" />
    ))}
  </svg>
);

const COPIES = [-3, -2, -1, 0, 1, 2, 3];
const Row = ({ i, text, x, solid }) => (
  <div style={{ position: 'absolute', top: i * ROW, left: WF / 2, height: ROW, width: 0, opacity: solid ? 1 : 0.42 }}>
    <div style={{ position: 'absolute', left: 0, top: '50%', display: 'flex', alignItems: 'center', transform: `translate(calc(-50% + ${x}px), -50%)` }}>
      <Arrows solid={solid} />
      {COPIES.map((k) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center' }}>
          <div
            style={{
              ...display,
              whiteSpace: 'nowrap',
              fontSize: FS,
              color: solid ? K : Y,
              // контур: обводка під жовтою заливкою ховає накладання контурів шрифту
              WebkitTextStroke: solid ? undefined : `10px ${K}`,
              paintOrder: 'stroke fill',
            }}
          >
            {text}
          </div>
          <Arrows solid={solid} />
        </div>
      ))}
    </div>
  </div>
);

const Board = ({ text }) => {
  const f = useF();
  const x = ballX(f);
  if (x <= X0 || (f >= T.out1)) return null;
  const v = travel(f);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, top: 0, height: HF, width: Math.min(WF, Math.max(0, x)), overflow: 'hidden', background: Y }}>
        <Row i={0} text={text} x={-v * 0.55} />
        <Row i={1} text={text} x={v} solid />
        <Row i={2} text={text} x={-v * 0.8} />
      </div>
    </AbsoluteFill>
  );
};

const BigBall = () => {
  const f = useF();
  const x = ballX(f);
  if (x <= X0 || x >= X1) return null;
  return (
    <AbsoluteFill>
      <Ball x={x} y={CY} size={D} rot={rotOf(x)} />
    </AbsoluteFill>
  );
};

export const ReplayStinger = ({ bg = 'transparent', sound = true, text = 'ПОВТОР' }) => {
  const f = useF();
  return (
    <AbsoluteFill style={{ background: bg }}>
      {sound && <Audio src={staticFile('stinger-replay.wav')} />}
      <Solid on={f >= T.cover && f < T.out0} c={Y} />
      <Blur samples={20} shutter={150}>
        <Board text={text} />
        <BigBall />
      </Blur>
    </AbsoluteFill>
  );
};
