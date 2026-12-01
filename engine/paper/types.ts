/**
 * PAPER BILLIONS structured scene data. Every visual is driven by this data
 * (authored in paper_billions/EPISODES/<ep>/storyboard/episode.json, resolved by scripts/paper.ts).
 */
export type Ease = string; // any GSAP ease, e.g. "power2.inOut", "sine.inOut", "none"
export type CamKey = {t: number; x: number; y: number; zoom: number; ease?: Ease};
export type Action =
  | 'idle' | 'walk' | 'run' | 'talk' | 'explain' | 'point' | 'argue' | 'negotiate' | 'handshake'
  | 'shock' | 'anger' | 'fear' | 'celebrate' | 'defeat' | 'hold-doc' | 'think';
export type Expression = 'neutral' | 'smile' | 'happy' | 'shock' | 'angry' | 'worried' | 'sad' | 'smug' | 'focused';
export type CharTrack = {
  id: string;                     // instance id in the scene
  design: string;                 // key in paper_billions/ASSETS/CHARACTERS/characters.json
  layer?: 'mid' | 'main' | 'fg';
  scale?: number;
  path: {t: number; x: number; ease?: Ease}[]; // ground x over time (y = layer ground line); walking is automatic between keys
  y?: number;
  facing?: 1 | -1;                // default: direction of travel, else 1
  faceAt?: {t: number; facing: 1 | -1}[];
  actions?: {t: number; do: Action}[];
  expressions?: {t: number; is: Expression}[];
  talking?: [number, number][];   // intervals with mouth animation (dialogue only)
  lookAt?: {t: number; x: number}[];
  label?: {text: string; t: number; until: number};
};
export type Graphic =
  | {type: 'chart'; layer: 'mid' | 'main' | 'fg' | 'screen'; x: number; y: number; w: number; h: number; data: number[]; color?: string;
     draw: [number, number]; label?: string; note?: string; points?: {i: number; text: string}[]; count?: {from: number; to: number; prefix?: string; suffix?: string; decimals?: number}}
  | {type: 'map'; focus?: [number, number]; highlight: {id: string; color: string; label: string; at: number}[];
     routes?: {from: [number, number]; to: [number, number]; color: string; dashed?: boolean; draw: [number, number]; label?: string; ship?: boolean}[];
     barrier?: {a: [number, number]; b: [number, number]; draw: [number, number]; label: string}}
  | {type: 'headline'; text: string; kicker?: string; t: number; until: number}
  | {type: 'figure'; text: string; sub?: string; x: number; y: number; t: number; until: number; color?: string; size?: number;
     count?: {from: number; to: number; prefix?: string; suffix?: string; decimals?: number; dur?: number}};
export type Scene = {
  id: string; start: number; duration: number;
  environment: 'boardroom' | 'trading-floor' | 'world-map' | 'paper-studio' | 'gold-vault';
  mood?: 'warm' | 'neutral' | 'crisis';
  camera: CamKey[];
  characters: CharTrack[];
  graphics: Graphic[];
  transitionIn?: {type: 'cut' | 'paper-slide' | 'paper-tear' | 'fold'; duration: number};
};
export type Word = {w: string; s: number; e: number};
export type Caption = {start: number; end: number; words: Word[]};
export type AudioCue = {src: string; start: number; volume: number; duration?: number};
export type PaperSpec = {
  id: string; title: string; fps: number; width: number; height: number; duration: number;
  scenes: Scene[]; captions: Caption[];
  audio: {vo: AudioCue[]; sfx: AudioCue[]; music?: AudioCue & {duckTo: number}};
};
