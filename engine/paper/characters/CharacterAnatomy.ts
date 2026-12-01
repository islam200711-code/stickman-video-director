/**
 * PAPER BILLIONS v2 anatomy + core-cast designs: detailed editorial human head on a classic
 * articulated stickman body. All lengths in HEAD UNITS (crown→chin = 1). Adults ≈ 5.8 heads.
 * DRAFT — not locked. v1 designs in ASSETS/CHARACTERS/characters.json are untouched.
 */
export type Anatomy = {
  heads: number;
  neck: number; torso: number; shoulderHalf: number; hipHalf: number;
  upperArm: number; foreArm: number; hand: number;
  thigh: number; shin: number; ankleH: number; heel: number; footLen: number;
  chest: {w: number; d: number}; waist: {w: number; d: number}; hip: {w: number; d: number};
  limbW: number; jointR: number;
};
export const ANATOMY_ADULT: Anatomy = {
  heads: 5.8, neck: 0.12, torso: 1.62, shoulderHalf: 0.62, hipHalf: 0.24,
  upperArm: 0.95, foreArm: 0.86, hand: 0.34,
  thigh: 1.14, shin: 1.1, ankleH: 0.13, heel: 0.1, footLen: 0.44,
  chest: {w: 0.56, d: 0.3}, waist: {w: 0.44, d: 0.27}, hip: {w: 0.46, d: 0.28},
  limbW: 0.075, jointR: 0.058,
};
const ANATOMY_RUTH: Anatomy = {...ANATOMY_ADULT, shoulderHalf: 0.54, torso: 1.56, hipHalf: 0.25, upperArm: 0.9, foreArm: 0.82, thigh: 1.1, shin: 1.08, footLen: 0.4, limbW: 0.068, jointR: 0.052};
const ANATOMY_LI: Anatomy = {...ANATOMY_ADULT, shoulderHalf: 0.6};
const ANATOMY_ALEX: Anatomy = {...ANATOMY_ADULT, shoulderHalf: 0.6, limbW: 0.072};

export type Palette = {
  ink: string; skin: string; skinShade: string; skinLight: string; lip: string;
  hair: string; hairMid: string; hairSilver: string; brow: string; iris: string;
  suit: string; suitShade: string; suitLight: string; shirt: string; tie: string; tieShade: string;
  shoe: string; shoeShine: string; watch: string; limb: string; accent: string;
};
export type HairStyle = 'swept-silver' | 'bob-silver' | 'side-part-black' | 'tousled-brown';
export type DesignV2 = {
  key: string; name: string; role: string; version: string; status: 'draft' | 'approved';
  anatomy: Anatomy; scale: number; palette: Palette;
  head: {
    jaw: number;      // jaw width multiplier (1 = square/strong, 0.86 = soft)
    chin: number;     // chin half-width (flat chin) in head units
    nose: number;     // nose length multiplier
    cleft: boolean; age: 'young' | 'mid' | 'mature'; hair: HairStyle;
    glasses: null | 'thin-rect' | 'round';
    stubble: boolean; lashes: boolean; earrings: boolean; lips: boolean; browW: number;
  };
  outfit: {
    jacket: 'suit' | 'tailored-fem' | 'slim-1btn' | 'field';
    shirt: 'collar-tie' | 'blouse' | 'open-dark' | 'open-light';
    hemDrop: number;          // jacket hem below pelvis (head units)
    pocketSquare: boolean; watch: 'left' | 'right' | null;
    skirt: boolean; shoes: 'oxford' | 'pump' | 'loafer' | 'boot';
    necklace: boolean; pin: boolean; strap: boolean;
  };
  personality: string;
};

export const VICTOR_HALE_V2: DesignV2 = {
  key: 'victor_hale_v2', name: 'Victor Hale', role: 'Fictional CEO', version: '2.0-draft', status: 'draft',
  anatomy: ANATOMY_ADULT, scale: 1.03,
  palette: {
    ink: '#1D1B19', skin: '#EBC6A0', skinShade: '#D2A07A', skinLight: '#F6DCC0', lip: '#B9755E',
    hair: '#3A3532', hairMid: '#5E5751', hairSilver: '#B4AEA5', brow: '#2E2A27', iris: '#4B5B6B',
    suit: '#1E2A40', suitShade: '#141C2C', suitLight: '#2C3B57', shirt: '#F7F4EC', tie: '#6E1C2B', tieShade: '#4E1220',
    shoe: '#1A1310', shoeShine: '#5A4A40', watch: '#C9CCD0', limb: '#1D1B19', accent: '#F4F1EA',
  },
  head: {jaw: 1, chin: 0.075, nose: 1, cleft: true, age: 'mature', hair: 'swept-silver', glasses: null, stubble: false, lashes: false, earrings: false, lips: false, browW: 1},
  outfit: {jacket: 'suit', shirt: 'collar-tie', hemDrop: 0.26, pocketSquare: true, watch: 'left', skirt: false, shoes: 'oxford', necklace: false, pin: false, strap: false},
  personality: 'Ambitious, strategic, confident, occasionally confrontational.',
};

export const RUTH_CALDER_V2: DesignV2 = {
  key: 'ruth_calder_v2', name: 'Ruth Calder', role: 'Fictional senior senator', version: '2.0-draft', status: 'draft',
  anatomy: ANATOMY_RUTH, scale: 0.95,
  palette: {
    ink: '#1D1B19', skin: '#F0CDB0', skinShade: '#D8A88A', skinLight: '#F8E2CF', lip: '#A8474E',
    hair: '#DCD6CC', hairMid: '#C2BAAE', hairSilver: '#F2EEE6', brow: '#8C8278', iris: '#5A6B4E',
    suit: '#22355A', suitShade: '#172540', suitLight: '#2E4573', shirt: '#F5F1EA', tie: '#22355A', tieShade: '#172540',
    shoe: '#161B26', shoeShine: '#4A5266', watch: '#D9B56A', limb: '#1D1B19', accent: '#C8372D',
  },
  head: {jaw: 0.86, chin: 0.035, nose: 0.82, cleft: false, age: 'mature', hair: 'bob-silver', glasses: 'thin-rect', stubble: false, lashes: true, earrings: true, lips: true, browW: 0.75},
  outfit: {jacket: 'tailored-fem', shirt: 'blouse', hemDrop: 0.12, pocketSquare: false, watch: 'left', skirt: true, shoes: 'pump', necklace: true, pin: true, strap: false},
  personality: 'Intelligent, strategic, assertive, politically experienced.',
};

export const LI_WEI_V2: DesignV2 = {
  key: 'li_wei_v2', name: 'Li Wei', role: 'Fictional technology executive', version: '2.0-draft', status: 'draft',
  anatomy: ANATOMY_LI, scale: 1.0,
  palette: {
    ink: '#1D1B19', skin: '#EDC9A2', skinShade: '#D3A57D', skinLight: '#F7DEC4', lip: '#B27762',
    hair: '#17181B', hairMid: '#33363C', hairSilver: '#4A4E56', brow: '#17181B', iris: '#3B2A22',
    suit: '#2B2E35', suitShade: '#1D1F24', suitLight: '#383C45', shirt: '#1F2024', tie: '#1F2024', tieShade: '#1F2024',
    shoe: '#121214', shoeShine: '#4A4A50', watch: '#202226', limb: '#1D1B19', accent: '#4FA3D9',
  },
  head: {jaw: 0.94, chin: 0.06, nose: 0.9, cleft: false, age: 'mid', hair: 'side-part-black', glasses: 'thin-rect', stubble: false, lashes: false, earrings: false, lips: false, browW: 0.9},
  outfit: {jacket: 'slim-1btn', shirt: 'open-dark', hemDrop: 0.22, pocketSquare: false, watch: 'left', skirt: false, shoes: 'loafer', necklace: false, pin: false, strap: false},
  personality: 'Analytical, controlled, ambitious.',
};

export const ALEX_MORRIS_V2: DesignV2 = {
  key: 'alex_morris_v2', name: 'Alex Morris', role: 'Investigative journalist', version: '2.0-draft', status: 'draft',
  anatomy: ANATOMY_ALEX, scale: 0.99,
  palette: {
    ink: '#1D1B19', skin: '#C99472', skinShade: '#A87553', skinLight: '#DDAE8E', lip: '#9A5F4C',
    hair: '#4A3426', hairMid: '#6B4C38', hairSilver: '#8A6A52', brow: '#3A281C', iris: '#5A3E28',
    suit: '#5F6243', suitShade: '#474A31', suitLight: '#727654', shirt: '#BFD3E3', tie: '#BFD3E3', tieShade: '#9DB6CA',
    shoe: '#9A6A3E', shoeShine: '#C9955F', watch: '#3A3A3A', limb: '#1D1B19', accent: '#2B2B2B',
  },
  head: {jaw: 0.95, chin: 0.055, nose: 0.95, cleft: false, age: 'young', hair: 'tousled-brown', glasses: null, stubble: true, lashes: false, earrings: false, lips: false, browW: 1},
  outfit: {jacket: 'field', shirt: 'open-light', hemDrop: 0.14, pocketSquare: false, watch: 'right', skirt: false, shoes: 'boot', necklace: false, pin: false, strap: true},
  personality: 'Curious, persistent, observant.',
};

export const CAST_V2: Record<string, DesignV2> = {victor: VICTOR_HALE_V2, ruth: RUTH_CALDER_V2, li: LI_WEI_V2, alex: ALEX_MORRIS_V2};
