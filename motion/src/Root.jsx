import { Composition } from 'remotion';
import { Intro, DURATION } from './Intro';
import { Stinger, STINGER_DURATION } from './Stinger';
import { Preview, PREVIEW_DURATION } from './Preview';
import { STINGERS } from './stingers';
import { Reel, REEL_DURATION } from './stingers/Reel';

const common = { component: Intro, durationInFrames: DURATION, fps: 60, width: 1920, height: 1080 };
const stinger = { component: Stinger, durationInFrames: STINGER_DURATION, fps: 60, width: 1920, height: 1080 };

export const Root = () => (
  <>
    <Composition id="UCRLIntro" {...common} defaultProps={{ bg: '#000', glow: true }} />
    {/* Хромакей для DaVinci: чистий зелений, без сяйва на тлі */}
    <Composition id="UCRLIntroGreen" {...common} defaultProps={{ bg: '#00FF00', glow: false }} />
    {/* Стінгер-перехід: прозорий фон (WebM/ProRes з альфа-каналом) */}
    <Composition id="UCRLStinger" {...stinger} defaultProps={{ bg: 'transparent', sound: true }} />
    <Composition id="UCRLStingerGreen" {...stinger} defaultProps={{ bg: '#00FF00', sound: true }} />
    {/* Демонстрація: сцена A → стінгер → сцена B */}
    <Composition id="UCRLStingerPreview" component={Preview} durationInFrames={PREVIEW_DURATION} fps={60} width={1920} height={1080} />
    {/* Нові стінгери: UCRLStingerHex, …Kickoff, …Stripes, …Replay, …Slpk (+ Green для хромакею) */}
    {STINGERS.flatMap((s) =>
      [['', 'transparent'], ['Green', '#00FF00']].map(([suffix, bg]) => (
        <Composition key={s.id + suffix} id={`UCRLStinger${s.id}${suffix}`} component={s.component} durationInFrames={s.duration} fps={60} width={1920} height={1080} defaultProps={{ bg, sound: true }} />
      )),
    )}
    {/* Демонстрація всіх нових стінгерів підряд */}
    <Composition id="UCRLStingersReel" component={Reel} durationInFrames={REEL_DURATION} fps={60} width={1920} height={1080} />
  </>
);
