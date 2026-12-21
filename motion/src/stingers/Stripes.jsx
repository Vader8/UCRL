import { AbsoluteFill, Audio, Easing, staticFile } from 'remotion';
import { Blur, useF } from './blur';
import { CX, CY, decay, Emblem, HF, K, lerp, SNAP, Solid, staggerFrom, uid, W, WF, Y } from './kit';

/*
 * «Смуги»: діагональні смуги бренду влітають назустріч одна одній, кожна несе свій шматок емблеми.
 * Клац — емблема склалась. Ще мить — і смуги розлітаються. Найкоротший, для частих перемикань.
 */

// Удари стоять на пів кадру: стрибок потрапляє між затворами, а не всередину розмиття (інакше один кадр двоїться)
const T = { in0: 0, inDur: 17, step: 1.3, cover: 24, lock: 20.5, out0: 36, outDur: 19 };
const ANG = 35; // нахил смуг від вертикалі — той самий −55° зі штриховки бренду
const N = 9;
const BW = 252; // ширина смуги
const LEN = 2700;
const BARS = Array.from({ length: N }, (_, i) => {
  const k = i - (N - 1) / 2;
  return { k, x: k * BW, dir: i % 2 ? 1 : -1, order: Math.abs(k) };
});

// Зсув смуги вздовж її осі (0 — на місці)
const slideIn = (f, b, d) => (1 - lerp(f, [T.in0 + staggerFrom(b, T.step) + d, T.in0 + staggerFrom(b, T.step) + d + T.inDur], [0, 1], SNAP)) * LEN;
const slideOut = (f, b, d) => lerp(f, [T.out0 + (4 - b.order) * 1.1 + d, T.out0 + (4 - b.order) * 1.1 + d + T.outDur], [0, LEN], Easing.bezier(0.7, 0, 0.6, 1));

const wrap = { position: 'absolute', left: CX, top: CY, width: 0, height: 0, transform: `rotate(${ANG}deg)` };
const bar = (b, off, extra = 0) => ({ position: 'absolute', left: b.x - BW / 2 - extra, top: -LEN / 2, width: BW + 2 * extra, height: LEN, transform: `translateY(${off * b.dir}px)` });

const Bars = () => {
  const f = useF();
  const punch = decay(f, T.lock, 4);
  const s = 1.05 + 0.05 * punch + lerp(f, [T.lock, T.out0], [0, 0.04]);
  return (
    <AbsoluteFill>
      <div style={wrap}>
        {/* кольорові шари: на вході летять попереду, на виході — наздоганяють */}
        {[[Y, 0, 6], [W, 1.6, 3.2]].map(([c, di, dout]) =>
          BARS.map((b) => {
            const off = f < T.out0 ? slideIn(f, b, di) : -slideOut(f, b, dout);
            if (Math.abs(off) >= LEN) return null;
            return <div key={c + b.k} style={{ ...bar(b, off, 0.7), background: c }} />;
          }),
        )}
        {BARS.map((b) => {
          const off = f < T.out0 ? slideIn(f, b, 3.4) : -slideOut(f, b, 0);
          if (Math.abs(off) >= LEN) return null;
          return (
            <div key={b.k} style={{ ...bar(b, off, 0.7), background: b.dir > 0 ? K : '#0D0D0D', overflow: 'hidden' }}>
              {b.order <= 2 && (
                <div style={{ position: 'absolute', left: BW / 2 - b.x + 0.7, top: LEN / 2, width: 0, height: 0, transform: `rotate(${-ANG}deg)` }}>
                  <div style={{ position: 'absolute', left: -CX, top: -CY, width: WF, height: HF }}>
                    <Emblem s={s} spin={f * 1.5} ringW={10 + 5 * punch} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// Шви між смугами спалахують у момент «клац» і гаснуть; перед виходом — ще раз
const Seams = () => {
  const f = useF();
  const I = lerp(f, [T.lock - 2, T.lock], [0, 1]) * decay(Math.max(f, T.lock), T.lock, 6) * 0.9 + lerp(f, [T.out0 - 6, T.out0], [0, 0.7], Easing.in(Easing.quad)) * lerp(f, [T.out0, T.out0 + 3], [1, 0]);
  if (I < 0.01) return null;
  const run = lerp(f, [T.lock - 2, T.lock + 9], [-LEN / 2, LEN / 2], Easing.out(Easing.quad));
  const id = uid('seam', f);
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1={-LEN / 2} y2={LEN / 2} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={Y} stopOpacity=".15" />
            <stop offset=".5" stopColor={Y} />
            <stop offset="1" stopColor={Y} stopOpacity=".15" />
          </linearGradient>
        </defs>
        <g transform={`translate(${CX} ${CY}) rotate(${ANG})`} opacity={I}>
          {BARS.slice(1).map((b) => (
            <rect key={b.k} x={b.x - BW / 2 - 1.5} y={-LEN / 2 + (b.dir * run) / 6} width={3} height={LEN} fill={`url(#${id})`} />
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const StripesStinger = ({ bg = 'transparent', sound = true }) => {
  const f = useF();
  return (
    <AbsoluteFill style={{ background: bg }}>
      {sound && <Audio src={staticFile('stinger-stripes.wav')} />}
      <Solid on={f >= T.cover && f < T.out0} />
      <Blur samples={20} shutter={150} still={[[T.cover + 1, T.out0 - 1]]}>
        <Bars />
      </Blur>
      <Seams />
    </AbsoluteFill>
  );
};
