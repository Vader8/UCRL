import { AbsoluteFill, Audio, Easing, staticFile } from 'remotion';
import { Blur, useF } from './blur';
import { BACK, Ball, CX, CY, decay, Emblem, EMBLEM, Flare, Flash, HF, INOUT, K, lerp, OUT, shake, SNAP, Solid, uid, W, WF, Y } from './kit';

/*
 * «Кікофф»: кадр стискається в центральне коло (жовте, біле, чорне), м'яч стає на точку,
 * від нього розбігається розмітка поля. Удар — з м'яча збирається емблема.
 * Потім поле розкривається по центральній лінії: UC їде вгору, RL — вниз.
 */

// Удари стоять на пів кадру: стрибок потрапляє між затворами, а не всередину розмиття (інакше один кадр двоїться)
const T = { iris0: 0, iris1: 25, cover: 25, drop: 20, land: 26.5, line: 29, hit: 38.5, open: 61 };
const RMAX = 1130;
const BALL = 314 * EMBLEM; // діаметр м'яча всередині емблеми
const BALL0 = 210; // м'яч на точці розіграшу

const irisR = (f, d) => lerp(f, [T.iris0 + d, T.iris1 - 7 + d], [RMAX, 0], Easing.bezier(0.6, 0, 0.3, 1));
const Hole = ({ r, fill, id }) => (
  <>
    <defs>
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={WF} height={HF}>
        <rect width={WF} height={HF} fill="#fff" />
        <circle cx={CX} cy={CY} r={Math.max(0, r)} fill="#000" />
      </mask>
    </defs>
    <rect width={WF} height={HF} fill={fill} mask={`url(#${id})`} />
  </>
);

const Iris = () => {
  const f = useF();
  if (f > T.cover + 1) return null;
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        {[[Y, 0], [W, 2.4], [K, 4.2]].map(([c, d], i) => {
          const r = irisR(f, d);
          return r >= RMAX ? null : <Hole key={i} r={r} fill={c} id={uid(`iris${i}`, f)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// Половина сцени: усе поле з емблемою, обрізане по центральній лінії
const half = (top) => ({ position: 'absolute', left: 0, right: 0, top: top ? 0 : CY, height: CY, overflow: 'hidden' });
const Half = ({ top, dy, children, bg }) => (
  <div style={{ ...half(top), transform: `translateY(${top ? -dy : dy}px)`, background: bg }}>
    <div style={{ position: 'absolute', left: 0, top: top ? 0 : -CY, width: WF, height: HF }}>{children}</div>
  </div>
);

// Розмітка поля: центральна лінія, коло, зовнішні тонкі кола
const Pitch = ({ f }) => {
  const line = lerp(f, [T.line - 3, T.line + 8], [0, CX + 20], OUT);
  const kick = decay(f, T.hit, 9);
  const circ = (r, d, w, c, op) => {
    const p = lerp(f, [T.line + d, T.line + d + 11], [0, 1.01], OUT);
    const rr = r * (1 + 0.05 * kick);
    if (p <= 0) return null;
    return [0, 180].map((a) => (
      <circle key={`${r}-${a}`} cx={CX} cy={CY} r={rr} fill="none" stroke={c} strokeWidth={w} opacity={op} pathLength={2} strokeDasharray={`${p} 2`} transform={`rotate(${a} ${CX} ${CY})`} />
    ));
  };
  return (
    <svg width={WF} height={HF} style={{ position: 'absolute', inset: 0 }}>
      <rect x={CX - line} y={CY - 2} width={2 * line} height={4} fill={W} opacity={0.5} />
      {circ(400, 0, 5, W, 0.55)}
      {circ(560, 2, 2.5, Y, 0.35 + 0.5 * kick)}
      {circ(740, 4, 2, W, 0.16 + 0.4 * kick)}
      {circ(940, 6, 2, W, 0.1 + 0.3 * kick)}
    </svg>
  );
};

const Core = ({ f }) => {
  const [x, y] = shake(f, T.hit, 13);
  const assembled = f >= T.hit;
  // м'яч падає на точку, приплющується, стискається перед ударом
  const drop = lerp(f, [T.drop, T.land], [0, 1], Easing.in(Easing.quad));
  const a = f - T.land;
  const squash = a >= 0 ? 0.16 * Math.exp(-a / 2.6) * Math.cos(a * 1.1) : 0;
  const wind = lerp(f, [T.hit - 7, T.hit - 1], [0, 0.2], Easing.inOut(Easing.quad));
  const size = BALL0 * (1 - wind);
  const g = lerp(f, [T.hit, T.hit + 9], [0, 1], SNAP);
  const pop = (d, e = BACK) => lerp(f, [T.hit + d, T.hit + d + 10], [0, 1], e);
  const s = 1 + lerp(f, [T.hit + 8, T.open], [0, 0.035]);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {assembled && (
        <Emblem
          s={s}
          x={x}
          y={y}
          spin={f * 1.5 + 500 * (1 - g)}
          ballOp={0}
          disc={g}
          inner={0.55 + 0.45 * pop(0)}
          ring={pop(1) * 1}
          ringW={10 + 16 * decay(f, T.hit, 4)}
          textRot={-150 * (1 - lerp(f, [T.hit + 1, T.hit + 15], [0, 1], SNAP))}
          textOp={lerp(f, [T.hit + 2, T.hit + 7], [0, 1])}
          letters={0}
          lettersOp={0}
        />
      )}
      {f >= T.drop && !assembled && (
        <Ball x={CX} y={CY} size={size * (1 + 5.5 * (1 - drop))} rot={(f - T.hit) * 11} opacity={lerp(f, [T.drop, T.drop + 1.5], [0, 1])} sx={1 + squash} sy={1 - squash} blur={(1 - drop) * 9} />
      )}
      {assembled && (
        <>
          <Ball x={CX + x} y={CY + y} size={(BALL0 * 0.8 + (BALL - BALL0 * 0.8) * g) * s} rot={f * 1.5 + 420 * (g - 1)} opacity={lerp(f, [T.hit + 3, T.hit + 12], [1, 0.35])} />
          <Emblem s={s} x={x} y={y} disc={0} inner={0} ring={0} ballOp={0} textOp={0} letters={lerp(f, [T.hit + 2, T.hit + 13], [0.2, 1], BACK)} lettersOp={lerp(f, [T.hit + 2, T.hit + 5], [0, 1])} />
        </>
      )}
    </div>
  );
};

const Shock = () => {
  const f = useF();
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        {[[T.land, 105, 420, 8, W, 14], [T.hit, 200, 1200, 26, Y, 20], [T.hit + 3, 200, 1050, 8, W, 20]].map(([t, r0, r1, w, c, d], i) => {
          const p = lerp(f, [t, t + d], [0, 1], Easing.out(Easing.cubic));
          if (p <= 0 || p >= 1) return null;
          return <circle key={i} cx={CX} cy={CY} r={r0 + (r1 - r0) * p} fill="none" stroke={c} strokeWidth={w * (1 - p)} opacity={1 - p * p} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const DIST = CY + 60;
const slide = (f, d) => lerp(f, [T.open + d, T.open + d + 21], [0, DIST], INOUT);

const Field = () => {
  const f = useF();
  if (f < T.drop) return null;
  if (f < T.cover) return <AbsoluteFill><Core f={f} /></AbsoluteFill>;
  const layers = f >= T.open - 0.5;
  return (
    <AbsoluteFill>
      {layers && [[Y, 6.5], [W, 1.6]].map(([c, d]) => [true, false].map((top) => <Half key={`${c}${top}`} top={top} dy={slide(f, d)} bg={c} />))}
      {[true, false].map((top) => (
        <Half key={String(top)} top={top} dy={slide(f, 0)} bg={K}>
          <Pitch f={f} />
          <Core f={f} />
        </Half>
      ))}
    </AbsoluteFill>
  );
};

// Лінія, що спалахує перед розкриттям
const Seam = () => {
  const f = useF();
  const w = lerp(f, [T.open - 7, T.open + 1], [0, CX + 40], Easing.in(Easing.quad));
  const o = lerp(f, [T.open + 3, T.open + 9], [1, 0]);
  if (w <= 0 || o <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: 'absolute', left: CX - w, width: 2 * w, top: CY - 3, height: 6, background: '#fff' }} />
    </AbsoluteFill>
  );
};

export const KickoffStinger = ({ bg = 'transparent', sound = true }) => {
  const f = useF();
  return (
    <AbsoluteFill style={{ background: bg }}>
      {sound && <Audio src={staticFile('stinger-kickoff.wav')} />}
      <Solid on={f >= T.cover && f < T.open} />
      <Blur samples={16} shutter={190} still={[[T.hit + 24, T.open - 8]]}>
        <Iris />
        <Field />
        <Shock />
        <Seam />
      </Blur>
      <Flare I={lerp(f, [T.hit - 2, T.hit], [0, 0.9]) * (f < T.hit ? 1 : decay(f, T.hit, 6))} />
      <Flash o={lerp(f, [T.hit - 1, T.hit, T.hit + 5], [0, 0.9, 0])} />
    </AbsoluteFill>
  );
};
