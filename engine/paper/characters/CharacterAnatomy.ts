/**
 * PAPER BILLIONS v2 anatomy: detailed human cartoon head on a classic articulated
 * stickman body. All lengths in HEAD UNITS (crown→chin = 1). Figure ≈ 6 heads tall
 * (the head reads clearly at documentary framing without looking childish).
 * DRAFT — not locked. v1 designs in ASSETS/CHARACTERS/characters.json are untouched.
 */
export type Anatomy = {
  heads: number;            // total height in heads
  neck: number; torso: number; shoulderHalf: number; hipHalf: number;
  upperArm: number; foreArm: number; hand: number;
  thigh: number; shin: number; ankleH: number; heel: number; footLen: number;
  chest: {w: number; d: number}; waist: {w: number; d: number}; hip: {w: number; d: number};
  limbW: number; jointR: number; // stick thickness / joint marker radius
};
export const ANATOMY_ADULT: Anatomy = {
  heads: 5.8, neck: 0.12, torso: 1.62, shoulderHalf: 0.62, hipHalf: 0.24,
  upperArm: 0.95, foreArm: 0.86, hand: 0.34,
  thigh: 1.14, shin: 1.1, ankleH: 0.13, heel: 0.1, footLen: 0.44,
  chest: {w: 0.56, d: 0.3}, waist: {w: 0.44, d: 0.27}, hip: {w: 0.46, d: 0.28},
  limbW: 0.075, jointR: 0.058,
};

export type Palette = {
  ink: string; skin: string; skinShade: string; skinLight: string; lip: string;
  hair: string; hairMid: string; hairSilver: string; brow: string; iris: string;
  suit: string; suitShade: string; suitLight: string; shirt: string; tie: string; tieShade: string;
  shoe: string; shoeShine: string; watch: string; limb: string;
};
export type DesignV2 = {
  key: string; name: string; version: string; status: 'draft' | 'approved';
  anatomy: Anatomy; palette: Palette;
  head: {jaw: 'square' | 'oval' | 'soft'; width: number; chinCleft: boolean; age: 'young' | 'mature' | 'senior'; hair: 'swept-silver' | 'bob' | 'crop' | 'tousled'};
  outfit: {jacket: 'suit-2btn'; tie: boolean; pocketSquare: boolean; watch: 'left' | 'right' | null; belt: boolean};
  personality: string;
};

export const VICTOR_HALE_V2: DesignV2 = {
  key: 'victor_hale_v2', name: 'Victor Hale (fictional CEO)', version: '2.0-draft', status: 'draft',
  anatomy: ANATOMY_ADULT,
  palette: {
    ink: '#1D1B19', skin: '#EBC6A0', skinShade: '#D2A07A', skinLight: '#F6DCC0', lip: '#B9755E',
    hair: '#3A3532', hairMid: '#5E5751', hairSilver: '#B4AEA5', brow: '#2E2A27', iris: '#4B5B6B',
    suit: '#1E2A40', suitShade: '#141C2C', suitLight: '#2C3B57', shirt: '#F7F4EC', tie: '#6E1C2B', tieShade: '#4E1220',
    shoe: '#1A1310', shoeShine: '#5A4A40', watch: '#C9CCD0', limb: '#1D1B19',
  },
  head: {jaw: 'square', width: 0.78, chinCleft: true, age: 'mature', hair: 'swept-silver'},
  outfit: {jacket: 'suit-2btn', tie: true, pocketSquare: true, watch: 'left', belt: true},
  personality: 'Ambitious, strategic, confident, occasionally confrontational.',
};
