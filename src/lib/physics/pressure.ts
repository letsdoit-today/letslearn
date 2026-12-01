export type PressureMode = 'solid' | 'liquid';

export type Placement = 'flat' | 'side' | 'upright';

export type LiquidId = 'alcohol' | 'water' | 'saltwater';

export interface PressureParams {
  mode: PressureMode;
  force: number;
  placement: Placement;
  liquid: LiquidId;
  depth: number;
}

export interface SolidState {
  areaCm2: number;
  areaM2: number;
  pressure: number;
}

export interface LiquidState {
  densityGcm3: number;
  depthM: number;
  pressure: number;
}

export interface PressurePreset {
  id: string;
  label: string;
  params: PressureParams;
}

/** 重力加速度，初中物理统一取 10 N/kg */
export const G = 10;

/** 三种放置方式的受力面积（cm²） */
export const SOLID_AREAS: Record<Placement, number> = {
  flat: 200,
  side: 100,
  upright: 50,
};

export const PLACEMENT_LABELS: Record<Placement, string> = {
  flat: '平放',
  side: '侧放',
  upright: '竖放',
};

/** 三种液体的密度（g/cm³） */
export const LIQUID_DENSITIES: Record<LiquidId, number> = {
  alcohol: 0.8,
  water: 1.0,
  saltwater: 1.2,
};

export const LIQUID_LABELS: Record<LiquidId, string> = {
  alcohol: '酒精',
  water: '水',
  saltwater: '盐水',
};

export const FORCE_MIN = 5;
export const FORCE_MAX = 50;
export const FORCE_STEP = 5;

export const DEPTH_MIN = 0;
export const DEPTH_MAX = 40;
export const DEPTH_STEP = 1;

/** 液体压强固定量程上限：ρ = 1.2 g/cm³、h = 40 cm 时的 4800 Pa */
export const PRESSURE_MAX = 4800;

/** 每升高 10 cm 的压强增量（Pa），对应 800 / 1000 / 1200 */
export const LIQUID_SLOPE_PA_PER_10CM: Record<LiquidId, number> = {
  alcohol: 800,
  water: 1000,
  saltwater: 1200,
};

/** 固体压强 p = F / S，S 由放置方式决定 */
export function computeSolid(force: number, placement: Placement): SolidState {
  const areaCm2 = SOLID_AREAS[placement];
  const areaM2 = areaCm2 * 1e-4;
  return {
    areaCm2,
    areaM2,
    pressure: force / areaM2,
  };
}

/** 液体压强 p = ρgh */
export function computeLiquid(liquid: LiquidId, depthCm: number): LiquidState {
  const densityGcm3 = LIQUID_DENSITIES[liquid];
  const depthM = depthCm / 100;
  const pressure = densityGcm3 * 1000 * G * depthM;
  return { densityGcm3, depthM, pressure };
}

export const PRESSURE_PRESETS: PressurePreset[] = [
  {
    id: 'flat-light',
    label: '平放轻压',
    params: { mode: 'solid', force: 10, placement: 'flat', liquid: 'water', depth: 10 },
  },
  {
    id: 'upright-heavy',
    label: '竖放重压',
    params: { mode: 'solid', force: 40, placement: 'upright', liquid: 'water', depth: 10 },
  },
  {
    id: 'water-shallow',
    label: '水 10 cm',
    params: { mode: 'liquid', force: 10, placement: 'flat', liquid: 'water', depth: 10 },
  },
  {
    id: 'saltwater-deep',
    label: '盐水 30 cm',
    params: { mode: 'liquid', force: 10, placement: 'flat', liquid: 'saltwater', depth: 30 },
  },
];

export const PRESSURE_DEFAULT_PARAMS: PressureParams = PRESSURE_PRESETS[0].params;