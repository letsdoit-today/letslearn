export interface LinearInput {
  k: number;
  b: number;
}

export interface LinearSolution {
  input: LinearInput;
  slopeUp: boolean;
  yIntercept: number;
  xIntercept: number;
  passesOrigin: boolean;
  steepness: '较陡' | '45°' | '较缓';
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface Preset {
  id: string;
  label: string;
  input: LinearInput;
}

export const X_MIN = -4;
export const X_MAX = 4;
export const Y_MIN = -4;
export const Y_MAX = 4;

export const K_MIN = -2;
export const K_MAX = 2;
export const K_STEP = 0.5;
export const B_MIN = -4;
export const B_MAX = 4;
export const B_STEP = 1;

export const X_TICKS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
export const Y_TICKS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

// 正方形绘图区：横纵同比例，1 单位 = 55 px，保证 k = 1 时直线呈 45°
export const PLOT = { left: 180, right: 620, top: 24, bottom: 464 };

export const DEFAULT_INPUT: LinearInput = { k: 1, b: 0 };

export const PRESETS: Preset[] = [
  { id: 'proportional', label: '正比例 y = 2x', input: { k: 2, b: 0 } },
  { id: 'downward', label: '下降 y = -x + 3', input: { k: -1, b: 3 } },
  { id: 'gentle', label: '缓坡 y = 0.5x - 2', input: { k: 0.5, b: -2 } },
  { id: 'steep', label: '陡坡 y = 2x - 1', input: { k: 2, b: -1 } },
  { id: 'origin-neg', label: '过原点 y = -1.5x', input: { k: -1.5, b: 0 } },
];

export function evaluate(input: LinearInput, x: number): number {
  return input.k * x + input.b;
}

export function solveLinear(input: LinearInput): LinearSolution {
  const { k, b } = input;
  const absK = Math.abs(k);
  return {
    input,
    slopeUp: k > 0,
    yIntercept: b,
    xIntercept: -b / k,
    passesOrigin: b === 0,
    steepness: absK > 1 ? '较陡' : absK === 1 ? '45°' : '较缓',
  };
}

export function snapK(raw: number, prev: number): number {
  if (raw !== 0) return raw;
  return raw < prev ? -K_STEP : K_STEP;
}

export function toScreen(x: number, y: number): ScreenPoint {
  return {
    x: PLOT.left + ((x - X_MIN) / (X_MAX - X_MIN)) * (PLOT.right - PLOT.left),
    y: PLOT.bottom - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (PLOT.bottom - PLOT.top),
  };
}

export function fromScreenX(px: number): number {
  return X_MIN + ((px - PLOT.left) / (PLOT.right - PLOT.left)) * (X_MAX - X_MIN);
}

export function linePath(input: LinearInput): string {
  const start = toScreen(X_MIN, evaluate(input, X_MIN));
  const end = toScreen(X_MAX, evaluate(input, X_MAX));
  return `M ${start.x.toFixed(2)},${start.y.toFixed(2)} L ${end.x.toFixed(2)},${end.y.toFixed(2)}`;
}

export function probeRange(k: number, b: number): { lo: number; hi: number } {
  const boundA = (Y_MIN - b) / k;
  const boundB = (Y_MAX - b) / k;
  const xs = boundA <= boundB ? [boundA, boundB] : [boundB, boundA];
  const lo = Math.max(X_MIN, xs[0]);
  const hi = Math.min(X_MAX, xs[1]);
  return hi < lo ? { lo, hi: lo } : { lo, hi };
}

export function formatNum(value: number, digits = 2): string {
  const rounded = Number(value.toFixed(digits));
  return String(rounded);
}

export function formatCoordinate(point: { x: number; y: number }, digits = 2): string {
  return `(${formatNum(point.x, digits)}, ${formatNum(point.y, digits)})`;
}