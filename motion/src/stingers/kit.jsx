import { AbsoluteFill, Easing, Img, interpolate, staticFile } from 'remotion';
import E from '../emblem.json';

/* Спільне для нових стінгерів UC RL: палітра, хелпери, емблема, світло. */

export const Y = '#FFD23F';
export const W = '#F5F5F0';
export const K = '#000';
export const WF = 1920;
export const HF = 1080;
export const CX = WF / 2;
export const CY = HF / 2;
export const EMBLEM = 620 / 512; // емблема висотою 620 px

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const lerp = (f, i, o, e) => interpolate(f, i, o, { ...clamp, easing: e });
export const decay = (f, t0, tau) => (f < t0 ? 0 : Math.exp(-(f - t0) / tau));
// унікальні id для кожного підкадру розмиття в русі
export const uid = (name, f) => `${name}-${Math.round(f * 1000)}`;

export const OUT = Easing.out(Easing.exp);
export const IN = Easing.in(Easing.exp);
export const SNAP = Easing.bezier(0.22, 1, 0.36, 1); // --ease із сайту
export const INOUT = Easing.bezier(0.76, 0, 0.18, 1);
export const BACK = Easing.out(Easing.back(1.5));

export const display = { fontFamily: 'Unbounded', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 };

// Струшування камери
export const shake = (f, t0, amp = 14, tau = 4) => {
  const k = decay(f, t0, tau) * amp;
  return [k * Math.sin((f - t0) * 2.3), k * 0.8 * Math.cos((f - t0) * 2.9)];
};

// ---------- М'яч ----------
export const Ball = ({ x, y, size, rot = 0, opacity = 1, sx = 1, sy = 1, blur = 0 }) => {
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  return (
    <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, opacity, transform: `scale(${sx}, ${sy})`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined }}>
      <Img src={staticFile('ball.png')} style={{ ...fill, transform: `rotate(${rot}deg)` }} />
      <Img src={staticFile('ball-vignette.png')} style={fill} />
    </div>
  );
};

// ---------- Емблема ----------
// Повна емблема 512×512. ring/text/letters керують збиранням: 1 — усе на місці.
export const EmblemArt = ({ spin = 0, ringW = 10, ballOp = 0.35, disc = 1, inner = 1, ring = 1, textRot = 0, textOp = 1, letters = 1, lettersOp = 1 }) => {
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  const c = 'translate(256 256)';
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 512, height: 512 }}>
      <svg width={512} height={512} viewBox="0 0 512 512" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <circle cx={256} cy={256} r={250 * disc} fill="#000" />
        <circle cx={256} cy={256} r={160 * inner} fill="#1A1A1A" />
      </svg>
      <div style={{ position: 'absolute', left: 99, top: 99, width: 314, height: 314, opacity: ballOp, isolation: 'isolate' }}>
        <Img src={staticFile('ball.png')} style={{ ...fill, transform: `rotate(${spin}deg)` }} />
        <Img src={staticFile('ball-vignette.png')} style={fill} />
      </div>
      <svg width={512} height={512} viewBox="0 0 512 512" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <filter id="kit-ts" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#000" floodOpacity=".75" />
          </filter>
        </defs>
        {inner > 0 && (
          <>
            <circle cx={256} cy={256} r={154.6 * inner} fill="none" stroke="#000" strokeWidth={7.6} />
            <circle cx={256} cy={256} r={160 * inner} fill="none" stroke={W} strokeWidth={8} />
          </>
        )}
        {ring > 0 && <circle cx={256} cy={256} r={236 * ring} fill="none" stroke={Y} strokeWidth={ringW} />}
        {textOp > 0 && (
          <g transform={`rotate(${textRot} 256 256)`} opacity={textOp}>
            {[...E.top, ...E.bottom].map((g, i) => (
              <path key={i} d={g.d} fill={W} transform={`translate(${g.x} ${g.y}) rotate(${g.rot})`} />
            ))}
            {[-1, 1].map((s) => (
              <circle key={s} cx={256 + s * 200} cy={256} r={6} fill={Y} />
            ))}
          </g>
        )}
        {lettersOp > 0 && (
          <g filter="url(#kit-ts)" opacity={lettersOp} transform={`${c} scale(${letters}) translate(-256 -256)`}>
            {[...E.uc, ...E.rl].map((L, i) => (
              <path key={i} d={L.d} fill={L.fill} />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};

// Емблема по центру кадру з масштабом і зсувом
export const Emblem = ({ s = 1, x = 0, y = 0, op = 1, blur = 0, transform = '', ...art }) => (
  <div
    style={{
      position: 'absolute',
      left: CX - 256 + x,
      top: CY - 256 + y,
      width: 512,
      height: 512,
      opacity: op,
      transform: `${transform} scale(${s * EMBLEM})`,
      filter: blur > 0.2 ? `blur(${blur / (s * EMBLEM)}px)` : undefined,
    }}
  >
    <EmblemArt {...art} />
  </div>
);

// ---------- Гекси (вершиною вгору) ----------
export const hexPath = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = ((-90 + 60 * k) * Math.PI) / 180;
    return `${k ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ') + 'Z';

// Анаморфний блік: тонка смуга світла через увесь кадр
export const Flare = ({ I, y = CY }) =>
  I < 0.01 ? null : (
    <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 90, height: 180, opacity: 0.2 * I, background: 'radial-gradient(50% 50% at 50% 50%, rgba(255,210,63,.9), rgba(255,210,63,0))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 12, height: 24, opacity: 0.65 * I, filter: 'blur(8px)', background: 'linear-gradient(90deg, rgba(255,210,63,0), rgba(255,210,63,1) 30%, rgba(255,250,230,1) 50%, rgba(255,210,63,1) 70%, rgba(255,210,63,0))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 1.5, height: 3, opacity: I, background: 'linear-gradient(90deg, rgba(255,255,255,0), #fff 25%, #fff 75%, rgba(255,255,255,0))' }} />
    </AbsoluteFill>
  );

// Спалах удару: тепле світло з центру, а не сірий прямокутник на весь кадр
export const Flash = ({ o }) =>
  o < 0.01 ? null : (
    <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: o, background: 'radial-gradient(1150px 900px at 50% 50%, #FFF6D8 0%, rgba(255,210,63,.75) 32%, rgba(255,210,63,.22) 65%, rgba(255,210,63,0) 100%)' }} />
  );

// Суцільна підкладка під розмитими шарами: гарантує альфу 255, поки екран закритий
export const Solid = ({ on, c = K }) => (on ? <AbsoluteFill style={{ background: c }} /> : null);

// Затримка елемента від центру назовні
export const staggerFrom = (b, step) => b.order * step;
