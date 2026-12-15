export type PulleyDevice = 'fixed' | 'movable' | 'group2' | 'group3' | 'group4';

export interface PulleyParams {
  device: PulleyDevice;
  load: number;
  pulleyWeight: number;
  height: number;
}

export interface PulleyResult {
  segments: number;
  force: number;
  ropeDistance: number;
  usefulWork: number;
  totalWork: number;
  efficiency: number;
}

export interface PulleyDeviceInfo {
  label: string;
  segments: number;
  hint: string;
}

export interface PulleyPreset {
  id: string;
  label: string;
  params: PulleyParams;
}

/** 重力加速度，初中物理统一取 10 N/kg */
export const G = 10;

export const LOAD_MIN = 10;
export const LOAD_MAX = 200;
export const LOAD_STEP = 10;

export const PULLEY_WEIGHT_MIN = 5;
export const PULLEY_WEIGHT_MAX = 50;
export const PULLEY_WEIGHT_STEP = 5;

export const HEIGHT_MIN = 0.5;
export const HEIGHT_MAX = 3;
export const HEIGHT_STEP = 0.5;

export const DEVICE_INFO: Record<PulleyDevice, PulleyDeviceInfo> = {
  fixed: { label: '定滑轮', segments: 1, hint: '定滑轮 n = 1：不省力也不省距离，只改变施力方向' },
  movable: { label: '动滑轮', segments: 2, hint: '动滑轮 n = 2：省一半力，但绳端要多移动一倍距离' },
  group2: { label: '两段滑轮组', segments: 2, hint: '两段滑轮组 n = 2：由 2 段绳承担物重' },
  group3: { label: '三段滑轮组', segments: 3, hint: '三段滑轮组 n = 3：自由端由站在动滑轮上的人向下拉，3 段绳承担物重' },
  group4: { label: '四段滑轮组', segments: 4, hint: '四段滑轮组 n = 4：由 4 段绳承担物重，最省力' },
};

/**
 * 固定量程：定滑轮最大拉力 200 N、动滑轮最大拉力 (200 + 50)/2 = 125 N，
 * 统一取 250 N 作为拉力满刻度；有用功最大 200 N × 3 m = 600 J；总功最大 125 N × 6 m = 750 J。
 */
export const FORCE_MAX = (LOAD_MAX + PULLEY_WEIGHT_MAX) / DEVICE_INFO.fixed.segments;
export const USEFUL_WORK_MAX = LOAD_MAX * HEIGHT_MAX;
export const TOTAL_WORK_MAX = 750;

/**
 * 滑轮力学关系：
 * - 定滑轮：轴心固定，不承担动滑轮自重，F = G、s = h，理想机械效率 η = 100%。
 * - 动滑轮 / 滑轮组：F = (G + G动)/n、s = n h、W有 = G h、W总 = F s，η = G/(G + G动)。
 * G动 下限取 5 N，保证含动滑轮的装置 η 恒小于 100%。
 */
export function computePulley(params: PulleyParams): PulleyResult {
  const segments = DEVICE_INFO[params.device].segments;
  const isFixed = params.device === 'fixed';
  const force = isFixed ? params.load : (params.load + params.pulleyWeight) / segments;
  const ropeDistance = segments * params.height;
  const usefulWork = params.load * params.height;
  const totalWork = force * ropeDistance;
  return {
    segments,
    force,
    ropeDistance,
    usefulWork,
    totalWork,
    efficiency: totalWork > 0 ? usefulWork / totalWork : 0,
  };
}

export const PULLEY_DEFAULT_PARAMS: PulleyParams = {
  device: 'group2',
  load: 100,
  pulleyWeight: 10,
  height: 2,
};

/** 滑轮组可选的绳段数：与装置 id 一一对应，n = 1 对应定滑轮、n = 2 也可由动滑轮实现 */
export const GROUP_SEGMENT_OPTIONS: { segments: 2 | 3 | 4; device: PulleyDevice; label: string }[] = [
  { segments: 2, device: 'group2', label: 'n = 2' },
  { segments: 3, device: 'group3', label: 'n = 3' },
  { segments: 4, device: 'group4', label: 'n = 4' },
];

export const PULLEY_PRESETS: PulleyPreset[] = [
  { id: 'fixed', label: '定滑轮', params: { device: 'fixed', load: 100, pulleyWeight: 10, height: 2 } },
  { id: 'movable', label: '动滑轮', params: { device: 'movable', load: 100, pulleyWeight: 10, height: 2 } },
  { id: 'group2', label: '两段滑轮组', params: { device: 'group2', load: 100, pulleyWeight: 10, height: 2 } },
  { id: 'group4', label: '四段滑轮组', params: { device: 'group4', load: 100, pulleyWeight: 10, height: 2 } },
];