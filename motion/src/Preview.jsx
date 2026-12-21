import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { Stinger, STINGER_CUT, STINGER_DURATION } from './Stinger';
import { loadBrandFonts } from './fonts';

loadBrandFonts();

// Демонстрація: сцена A → стінгер → сцена B (так перехід виглядатиме в OBS).
const A_HOLD = 60; // скільки сцена A на екрані до старту стінгера
const CUT = A_HOLD + STINGER_CUT;
export const PREVIEW_DURATION = A_HOLD + STINGER_DURATION + 70;

const Y = '#FFD23F';
const W = '#F5F5F0';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const display = { fontFamily: 'Unbounded', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 0.95 };
const body = { fontFamily: 'Onest', fontWeight: 500 };

const Kicker = ({ children, color, bg }) => (
  <div style={{ ...body, fontWeight: 700, fontSize: 30, letterSpacing: '0.14em', textTransform: 'uppercase', color, background: bg, padding: '14px 28px', borderRadius: 999, display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 16 }}>
    {children}
  </div>
);

export const SceneA = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, CUT], [1, 1.05], clamp);
  return (
    <AbsoluteFill style={{ background: '#050505', overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(60% 70% at 70% 40%, rgba(255,210,63,.14), rgba(255,210,63,0) 70%)' }} />
      <AbsoluteFill style={{ justifyContent: 'center', padding: '0 150px', transform: `scale(${s})`, transformOrigin: '30% 50%' }}>
        <Kicker color={Y} bg="rgba(255,210,63,.1)">UC RL · Трансляція</Kicker>
        <div style={{ ...display, color: W, fontSize: 168, marginTop: 40 }}>
          Скоро
          <br />
          <span style={{ color: Y }}>почнемо</span>
        </div>
        <div style={{ ...body, color: 'rgba(245,245,240,.6)', fontSize: 40, marginTop: 44 }}>Українська спільнота Rocket League</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const SceneB = ({ bg = Y }) => {
  const f = useCurrentFrame(); // від моменту зміни сцени
  const rise = (d) => interpolate(f, [20 + d, 56 + d], [70, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const s = interpolate(f, [0, 130], [1.06, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ justifyContent: 'center', padding: '0 150px', transform: `scale(${s})`, transformOrigin: '30% 50%' }}>
        <div style={{ transform: `translateY(${rise(0)}px)` }}>
          <Kicker color={Y} bg="#000">
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: Y }} />
            Наживо
          </Kicker>
        </div>
        <div style={{ ...display, color: '#000', fontSize: 300, marginTop: 30, transform: `translateY(${rise(3)}px)` }}>SLPK</div>
        <div style={{ ...body, fontWeight: 700, color: 'rgba(0,0,0,.72)', fontSize: 46, marginTop: 26, transform: `translateY(${rise(6)}px)` }}>Slow League Pana Karmana</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Preview = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence durationInFrames={CUT}>
      <SceneA />
    </Sequence>
    <Sequence from={CUT}>
      <SceneB />
    </Sequence>
    <Sequence from={A_HOLD} durationInFrames={STINGER_DURATION}>
      <Stinger />
    </Sequence>
  </AbsoluteFill>
);
