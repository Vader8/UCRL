import META from './meta.json';
import { HexStinger } from './Hex';
import { KickoffStinger } from './Kickoff';
import { ReplayStinger } from './Replay';
import { SlpkStinger } from './Slpk';
import { StripesStinger } from './Stripes';

const COMPONENTS = { hex: HexStinger, kickoff: KickoffStinger, stripes: StripesStinger, replay: ReplayStinger, slpk: SlpkStinger };

// Усі нові стінгери. Тривалість і точка переходу (кадри, 60 fps) — у meta.json,
// звідти ж їх бере scripts/render-stingers.js.
export const STINGERS = META.map((m) => ({ ...m, component: COMPONENTS[m.name] }));
