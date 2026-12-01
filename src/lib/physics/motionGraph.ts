export type MotionState = 'uniform' | 'accelerate' | 'decelerate';

export type MotionPhase = '匀速' | '加速' | '减速' | '静止' | '反向';

export interface MotionParams {
  state: MotionState;
  v0: number;
  a: number;
  t: number;
  brake: boolean;
}

export interface MotionResult {
  v: number;
  s: number;
  phase: MotionPhase;
}

export interface MotionSample {
  t: number;
  s: number;
  v: number;
}

export interface MotionPreset {
  id: string;
  label: string;
  params: MotionParams;
}

export const V0_MIN = 0;
export const V0_MAX = 10;
export const V0_STEP = 1;

export const A_MIN = -2;
export const A_MAX = 2;
export const A_STEP = 0.5;

export const T_MIN = 0;
export const T_MAX = 10;
export const T_STEP = 0.5;

/** 固定量程：v0 最大 10 m/s、a 最大 2 m/s²、t 最大 10 s 时 s = 200 m、v = 30 m/s */
export const S_MAX = 200;
export const V_MIN = -20;
export const V_MAX = 30;

export const SAMPLE_COUNT = 24;

export const STATE_LABELS: Record<MotionState, string> = {
  uniform: '匀速',
  accelerate: '加速',
  decelerate: '减速',
};

export const STATE_ACCEL: Record<MotionState, number> = {
  uniform: 0,
  accelerate: 2,
  decelerate: -2,
};

/**
 * 匀变速直线运动：v = v0 + a t、s = v0 t + ½ a t²。
 * brake 为真时，减速运动在 t_stop = -v0/a 处停车（v = 0、s 不再变化）；
 * brake 为假时允许越过停车时刻继续反向运动（v < 0、s 回落）。
 */
export function computeMotion(v0: number, a: number, t: number, brake = true): MotionResult {
  const stopTime = a < 0 ? Math.max(0, -v0 / a) : 0;
  const tEff = brake && a < 0 ? Math.min(t, stopTime) : t;
  const v = v0 + a * tEff;
  const s = v0 * tEff + 0.5 * a * tEff * tEff;

  let phase: MotionPhase;
  if (a === 0) {
    phase = v > 0 ? '匀速' : '静止';
  } else if (Math.abs(v) < 1e-9) {
    phase = '静止';
  } else if (v > 0) {
    phase = a > 0 ? '加速' : '减速';
  } else {
    phase = '反向';
  }

  return { v, s, phase };
}

export function sampleMotion(
  v0: number,
  a: number,
  t: number,
  brake = true,
  count = SAMPLE_COUNT,
): MotionSample[] {
  const n = Math.max(2, count);
  const samples: MotionSample[] = [];
  for (let i = 0; i < n; i += 1) {
    const ti = t === 0 ? 0 : (t * i) / (n - 1);
    const state = computeMotion(v0, a, ti, brake);
    samples.push({ t: ti, s: state.s, v: state.v });
  }
  return samples;
}

export const MOTION_DEFAULT_PARAMS: MotionParams = {
  state: 'uniform',
  v0: 5,
  a: 0,
  t: 4,
  brake: true,
};

export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: 'uniform',
    label: '匀速前进',
    params: { state: 'uniform', v0: 5, a: 0, t: 4, brake: true },
  },
  {
    id: 'accelerate',
    label: '由静止加速',
    params: { state: 'accelerate', v0: 0, a: 2, t: 5, brake: true },
  },
  {
    id: 'brake',
    label: '减速停车',
    params: { state: 'decelerate', v0: 10, a: -2, t: 6, brake: true },
  },
  {
    id: 'reverse',
    label: '反向运动',
    params: { state: 'decelerate', v0: 10, a: -2, t: 9, brake: false },
  },
];