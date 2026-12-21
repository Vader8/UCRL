import { AbsoluteFill, Audio, Easing, staticFile } from 'remotion';
import { Blur, useF } from './blur';
import { loadBrandFonts } from '../fonts';
import { decay, display, HF, K, lerp, SNAP, Solid, WF, Y } from './kit';

loadBrandFonts();

/*
 * «SLPK»: чотири барабани, як у слот-машині, — S, L, P, K — стають на місце один за одним.
 * На четвертому кольори міняються місцями, і панелі складаються, відкриваючи нову сцену.
 */

// Удари стоять на пів кадру: стрибок потрапляє між затворами, а не всередину розмиття (інакше один кадр двоїться)
const T = { step: 5, reel: 23.5, cover: 30, flip: 42.5, out0: 60, outStep: 3, outDur: 18 };
const PW = WF / 4;
const CELL = 440; // крок літер у барабані
export const LAND = [0, 1, 2, 3].map((i) => i * T.step + T.reel);

const Panel = ({ i, ch }) => {
  const f = useF();
  const t0 = i * T.step;
  const up = i % 2 === 1;
  const enter = lerp(f, [t0, t0 + 13], [1, 0], SNAP);
  if (enter >= 1) return null;
  const q = lerp(f, [T.out0 + i * T.outStep, T.out0 + i * T.outStep + T.outDur], [0, 1], Easing.bezier(0.75, 0, 0.25, 1));
  if (q >= 1) return null;
  // барабан: довгий пробіг і м'яка посадка з відскоком
  const spin = lerp(f, [t0, LAND[i]], [5, 0], Easing.bezier(0.15, 0.55, 0.3, 1));
  const a = f - LAND[i];
  const bounce = a >= 0 ? -0.045 * Math.exp(-a / 3.2) * Math.sin(a * 0.95) : 0;
  const roll = (spin + bounce) * CELL * (up ? 1 : -1);
  const base = i % 2 === 0;
  const swap = f >= T.flip + i;
  const yellow = swap ? !base : base;
  const ink = yellow ? K : Y;
  const lit = f >= LAND[i] ? 1 : 0;
  const beat = 1 + 0.07 * decay(f, LAND[i], 4) + 0.09 * decay(f, T.flip + i, 4.5);
  return (
    <div
      style={{
        position: 'absolute',
        left: i * PW - 0.6,
        top: 0,
        width: PW + 1.2,
        height: HF,
        overflow: 'hidden',
        background: yellow ? Y : K,
        transform: `translateY(${enter * HF * (up ? 1 : -1)}px) scaleX(${1 - q})`,
        transformOrigin: 'left center',
      }}
    >
      {Array.from({ length: 13 }, (_, k) => k - 6).map((k) => {
        const y = HF / 2 + k * CELL + roll;
        if (y < -CELL || y > HF + CELL) return null;
        const main = k === 0;
        return (
          <div
            key={k}
            style={{
              ...display,
              letterSpacing: 0,
              position: 'absolute',
              left: 0,
              width: '100%',
              top: y - 260,
              height: 520,
              lineHeight: '520px',
              textAlign: 'center',
              fontSize: 450,
              // контур: обводка під заливкою кольору тла ховає накладання контурів шрифту
              color: main || !lit ? ink : yellow ? Y : K,
              WebkitTextStroke: main || !lit ? undefined : `9px ${ink}`,
              paintOrder: 'stroke fill',
              opacity: main || !lit ? 1 : 0.38,
              transform: main ? `scale(${beat})` : undefined,
            }}
          >
            {ch}
          </div>
        );
      })}
    </div>
  );
};

const Panels = () => (
  <AbsoluteFill>
    {[...'SLPK'].map((ch, i) => (
      <Panel key={ch} i={i} ch={ch} />
    ))}
  </AbsoluteFill>
);

export const SlpkStinger = ({ bg = 'transparent', sound = true }) => {
  const f = useF();
  return (
    <AbsoluteFill style={{ background: bg }}>
      {sound && <Audio src={staticFile('stinger-slpk.wav')} />}
      <Solid on={f >= T.cover && f < T.out0} />
      <Blur samples={20} shutter={160} still={[[T.flip + 16.5, T.out0 - 1]]}>
        <Panels />
      </Blur>
    </AbsoluteFill>
  );
};
