/**
 * PAPER BILLIONS structured scene data. Every visual is driven by this data
 * (authored in paper_billions/EPISODES/<ep>/storyboard/episode.json, resolved by scripts/paper.ts).
 */
export type Ease = string; // any GSAP ease, e.g. "power2.inOut", "sine.inOut", "none"
export type CamKey = {t: number; x: number; y: number; zoom: number; ease?: Ease};
export type Action =
  | 'idle' | 'walk' | 'run' | 'talk' | 'explain' | 'point' | 'argue' | 'negotiate' | 'handshake'
  | 'shock' | 'anger' | 'fear' | 'celebrate' | 'defeat' | 'hold-doc' | 'think'
  | 'listen' | 'nod' | 'shake-head' | 'shrug' | 'investigate' | 'observe' | 'present' | 'decide' | 'concern'
  | 'type' | 'sit' | 'stand-up' | 'phone' | 'sign' | 'open-door' | 'pick-up' | 'place';
export type Item = 'doc' | 'folder' | 'briefcase' | 'phone';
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
  actions?: {t: number; do: Action; target?: {x: number; y: number}; item?: Item}[];
  enter?: number;                // not drawn (and silent) before this time, e.g. entering through a door
  carry?: {item: Item; from?: number; until?: number}; // item in the front hand (until it is placed)
  surface?: 'carpet' | 'concrete' | 'wood' | 'grass' | 'heel';    // footstep material override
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
export type SceneObject =
  | {type: 'door'; id: string; x: number; y: number; w?: number; h?: number; open?: [number, number]; close?: [number, number]; layer?: 'mid' | 'main'}
  | {type: Item; id: string; x: number; y: number; appear: number; until?: number; layer?: 'main' | 'fg'};
export type Accent = {t: number; kind: 'riser' | 'low-hit' | 'impact-loss' | 'tension-pulse' | 'positive-lift' | 'silence'; dur?: number};
export type Scene = {
  id: string; start: number; duration: number;
  environment: 'boardroom' | 'trading-floor' | 'world-map' | 'paper-studio' | 'gold-vault';
  mood?: 'warm' | 'neutral' | 'crisis';
  camera: CamKey[];
  characters: CharTrack[];
  graphics: Graphic[];
  transitionIn?: {type: 'cut' | 'paper-slide' | 'paper-tear' | 'fold'; duration: number};
  objects?: SceneObject[];
  accents?: Accent[];          // emotional sound design (layer 7); 'silence' = pre-reveal music dip
  soundProfile?: 'business' | 'finance' | 'politics' | 'war' | 'technology' | 'investigative' | 'success' | 'failure';
  ambience?: string | 'none';  // override the profile/environment ambience (library id)
};
export type Word = {w: string; s: number; e: number};
export type Caption = {start: number; end: number; words: Word[]};
export type AudioCue = {src: string; start: number; volume: number; duration?: number};
export type PaperSpec = {
  id: string; title: string; fps: number; width: number; height: number; duration: number;
  scenes: Scene[]; captions: Caption[];
  audio: {vo: AudioCue[]; sfx: AudioCue[]; music?: AudioCue & {duckTo: number};
    /** event-driven sound design (layers 3–7), pre-rendered with gain/pan/fades baked in */
    cues?: (AudioCue & {onset?: number; contact?: number; layer: 3 | 4 | 5 | 6 | 7; event: string; scene: string; group: string; pan: number; gainDb: number})[];
    layers?: Record<string, number>;   // independent layer controls (narration, music, character, ambience, action, transition, accent)
    silences?: [number, number][];     // intentional pre-reveal music dips
  };
};
