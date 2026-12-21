import { AbsoluteFill, Sequence } from 'remotion';
import { SceneA, SceneB } from '../Preview';
import { STINGERS } from './index';

// Демонстрація: усі стінгери підряд, сцени A і B чергуються. Назва наступного — у кутку.
export const HOLD = 50; // пауза між переходами (те саме число — у scripts/render-stingers.js)
const PLAN = [];
let at = HOLD;
for (const s of STINGERS) {
  PLAN.push({ ...s, from: at, cutAt: at + s.cut });
  at += s.duration + HOLD;
}
export const REEL_DURATION = at + 10;

const Tag = ({ i, title, dark }) => (
  <div style={{ position: 'absolute', right: 70, bottom: 60, display: 'flex', alignItems: 'center', gap: 22, fontFamily: 'Unbounded', fontWeight: 700, fontSize: 34, color: dark ? '#000' : '#F5F5F0' }}>
    <span style={{ color: dark ? '#FFD23F' : '#000', background: dark ? '#000' : '#FFD23F', borderRadius: 999, padding: '12px 24px' }}>{String(i + 1).padStart(2, '0')}</span>
    {title}
  </div>
);

// stingers=false — лише сцени: переходи поверх накладає scripts/render-stingers.js, щоб не рендерити їх двічі
export const Reel = ({ stingers = true }) => {
  const bounds = [0, ...PLAN.map((p) => p.cutAt), REEL_DURATION];
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {bounds.slice(0, -1).map((from, i) => {
        const Scene = i % 2 ? SceneB : SceneA;
        const next = PLAN[i];
        return (
          <Sequence key={from} from={from} durationInFrames={bounds[i + 1] - from}>
            {/* друга сцена світла, щоб жовті шари переходів було видно */}
            <Scene bg="#F5F5F0" />
            {next && <Tag i={i} title={next.title} dark={i % 2 === 1} />}
          </Sequence>
        );
      })}
      {stingers && PLAN.map((p) => (
        <Sequence key={p.id} from={p.from} durationInFrames={p.duration}>
          <p.component />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
