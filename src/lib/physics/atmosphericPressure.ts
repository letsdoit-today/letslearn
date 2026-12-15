export type ApScene = 'torricelli' | 'connected' | 'flow';

export type ApLiquid = 'mercury' | 'water';

export type ApShape = 'even' | 'wideLeft' | 'narrowLeft';

export interface ApParams {
  scene: ApScene;
  liquid: ApLiquid;
  /** 玻璃管 / 整套装置的倾角（°） */
  tiltDeg: number;
  shape: ApShape;
  /** 流速场景中细管与粗管的直径比（0.5 ~ 1） */
  widthRatio: number;
  /** 流速场景中粗管处的流速（m/s） */
  flowSpeed: number;
}

/** 取 9.8 而非 10：托里拆利实验的标准读数 760 mm 只在 g = 9.8 时成立 */
export const G = 9.8;

/** 标准大气压（Pa），与 760 mm 水银柱互为对应 */
export const ATM_PRESSURE = 101300;

export const AP_LIQUIDS: Record<ApLiquid, { label: string; density: number; note: string }> = {
  mercury: { label: '水银', density: 13600, note: '密度大，液柱只需约 0.76 m' },
  water: { label: '水', density: 1000, note: '密度小，液柱需要约 10.3 m' },
};

export const TILT_MIN = 0;
export const TILT_MAX = 40;

/** 连通器各臂注入后的液面高度（mm） */
export const CONNECTED_LEVEL_MM = 300;

/** 流速场景中粗管处的液柱高度（m），用于换算侧壁压强 */
export const FLOW_HEAD_M = 2;

export const WIDTH_RATIO_MIN = 0.5;
export const WIDTH_RATIO_MAX = 1;
export const FLOW_SPEED_MIN = 0.4;
export const FLOW_SPEED_MAX = 1.2;

export interface TorricelliState {
  /** 液柱竖直高度（mm），与倾角无关 */
  columnMm: number;
  /** 倾斜后管内液柱长度（mm） */
  tubeLengthMm: number;
  /** 大气压读数（kPa） */
  pressureKPa: number;
  density: number;
}

/** 托里拆利实验：p = ρgh 反解出液柱竖直高度，倾斜只改变管内长度 */
export function computeTorricelli(liquid: ApLiquid, tiltDeg: number): TorricelliState {
  const density = AP_LIQUIDS[liquid].density;
  const columnMm = (ATM_PRESSURE / (density * G)) * 1000;
  const cos = Math.cos((Math.min(Math.max(tiltDeg, TILT_MIN), 80) * Math.PI) / 180);
  return {
    columnMm,
    tubeLengthMm: columnMm / Math.max(cos, 0.2),
    pressureKPa: ATM_PRESSURE / 1000,
    density,
  };
}

export interface ConnectedState {
  /** 各容器液面高度（mm），连通后处处等高 */
  levelMm: number;
  /** 底部同一深度的压强（kPa） */
  bottomKPa: number;
  density: number;
}

/** 连通器：同种液体、静止、连通，液面必在同一水平高度，与形状粗细无关 */
export function computeConnected(liquid: ApLiquid): ConnectedState {
  const density = AP_LIQUIDS[liquid].density;
  const depthM = CONNECTED_LEVEL_MM / 1000;
  return {
    levelMm: CONNECTED_LEVEL_MM,
    bottomKPa: (density * G * depthM) / 1000,
    density,
  };
}

export interface FlowState {
  wideSpeed: number;
  narrowSpeed: number;
  /** 粗管侧壁压强（kPa） */
  wideKPa: number;
  /** 细管侧壁压强（kPa） */
  narrowKPa: number;
  /** 粗管压强对应的液柱高度（mm） */
  wideHeadMm: number;
  /** 细管压强对应的液柱高度（mm） */
  narrowHeadMm: number;
  deltaKPa: number;
  density: number;
}

/**
 * 流体压强与流速：粗管处压强由液柱高度 p = ρgh 给出，
 * 细管处按连续性（A₁v₁ = A₂v₂）与伯努利方程算出压强下降量。
 */
export function computeFlow(flowSpeed: number, widthRatio: number): FlowState {
  const density = 1000;
  const ratio = Math.min(Math.max(widthRatio, WIDTH_RATIO_MIN), WIDTH_RATIO_MAX);
  const wideSpeed = flowSpeed;
  const narrowSpeed = wideSpeed / (ratio * ratio);
  const widePressure = density * G * FLOW_HEAD_M;
  const delta = 0.5 * density * (narrowSpeed * narrowSpeed - wideSpeed * wideSpeed);
  const narrowPressure = Math.max(widePressure - delta, 0);

  return {
    wideSpeed,
    narrowSpeed,
    wideKPa: widePressure / 1000,
    narrowKPa: narrowPressure / 1000,
    wideHeadMm: (widePressure / (density * G)) * 1000,
    narrowHeadMm: (narrowPressure / (density * G)) * 1000,
    deltaKPa: (widePressure - narrowPressure) / 1000,
    density,
  };
}

export interface ApPreset {
  id: string;
  label: string;
  params: ApParams;
}

export const AP_PRESETS: ApPreset[] = [
  {
    id: 'mercury',
    label: '水银柱 760 mm',
    params: { scene: 'torricelli', liquid: 'mercury', tiltDeg: 0, shape: 'even', widthRatio: 0.7, flowSpeed: 0.8 },
  },
  {
    id: 'water-tube',
    label: '换成水',
    params: { scene: 'torricelli', liquid: 'water', tiltDeg: 0, shape: 'even', widthRatio: 0.7, flowSpeed: 0.8 },
  },
  {
    id: 'tilt',
    label: '倾斜玻璃管',
    params: { scene: 'torricelli', liquid: 'mercury', tiltDeg: 30, shape: 'even', widthRatio: 0.7, flowSpeed: 0.8 },
  },
  {
    id: 'connected',
    label: '连通器',
    params: { scene: 'connected', liquid: 'water', tiltDeg: 0, shape: 'narrowLeft', widthRatio: 0.7, flowSpeed: 0.8 },
  },
  {
    id: 'flow',
    label: '细管流速大',
    params: { scene: 'flow', liquid: 'water', tiltDeg: 0, shape: 'even', widthRatio: 0.6, flowSpeed: 1 },
  },
];