export const TIMING = {
  slide: 650,
  slideExtra: 160,
  revealAt: 0.12,
  reveal: 420,
  countOut: 220,
  countGap: 60,
  countIn: 380,
  titleOut: 300,
  titleIn: 620,
  letterStagger: 22,
  halfTurn: 720,
  textOutAt: 0.38,
  textOut: 240,
  textIn: 460,
  autoplay: 3200,
  introStart: 0.55,
  introEnd: 4.6,
  logoHold: 650,
  logoPop: 380,
  enterBars: 1700,
  enterNav: 900,
  enterRings: 1100,
} as const;

export const STEP_ANGLES = [0, 180, 360, 720] as const;
export const STEP_SPAN = 0.19;
export const STORM_AT = 0.76;

export interface HeroSlot {
  readonly dx: number;
  readonly dy: number;
  readonly h: number;
  readonly rz: number;
  readonly ry: number;
}

// Design units on the 1440×900 frame, offset from arc centre
export const HERO_SLOTS: readonly HeroSlot[] = [
  { dx: 0, dy: 0, h: 430, rz: 0, ry: 0 },
  { dx: 245, dy: 24, h: 330, rz: 4, ry: 16 },
  { dx: 452, dy: 44, h: 312, rz: 8, ry: 26 },
  { dx: 660, dy: 80, h: 296, rz: 12, ry: 34 },
  { dx: 860, dy: 118, h: 280, rz: 15, ry: 40 },
];

export interface HeroBitSpec {
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly r: number;
  readonly f: number;
}

export const HERO_BITS: readonly HeroBitSpec[] = [
  { x: 0.12, y: 0.2, s: 120, r: -18, f: 0 },
  { x: 0.86, y: 0.18, s: 96, r: 22, f: 2 },
  { x: 0.07, y: 0.74, s: 84, r: 12, f: 3 },
  { x: 0.655, y: 0.15, s: 78, r: -10, f: 4 },
  { x: 0.205, y: 0.885, s: 70, r: 30, f: 1 },
];

export const PACK_SLOT_POS: readonly (readonly [number, number])[] = [
  [0.502, 0.37],
  [0.348, 0.593],
  [0.648, 0.593],
];

export const MOBILE_MEDIA_QUERY = '(max-width: 819px)';
export const D2R = Math.PI / 180;

export type EasingFn = (t: number) => number;

export const easeInOut: EasingFn = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const easeSine: EasingFn = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

// CSS-style cubic-bezier solved with Newton iterations
export function bezier(x1: number, y1: number, x2: number, y2: number): EasingFn {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let i = 0; i < 8; i++) {
      const x = ((ax * s + bx) * s + cx) * s - t;
      const d = (3 * ax * s + 2 * bx) * s + cx;
      if (Math.abs(x) < 1e-5 || !d) break;
      s -= x / d;
    }
    return ((ay * s + by) * s + cy) * s;
  };
}

export const easeGlide = bezier(0.25, 0.75, 0.2, 1);
export const easeLand = bezier(0.16, 1, 0.3, 1);

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function hexToRgb(hexColor: string): [number, number, number] {
  return [
    parseInt(hexColor.slice(1, 3), 16),
    parseInt(hexColor.slice(3, 5), 16),
    parseInt(hexColor.slice(5, 7), 16),
  ];
}

export function mixHex(a: string, b: string, t: number): string {
  const rgbA = hexToRgb(a);
  const rgbB = hexToRgb(b);
  return `rgb(${rgbA.map((v, i) => Math.round(v + (rgbB[i] - v) * t)).join(',')})`;
}
