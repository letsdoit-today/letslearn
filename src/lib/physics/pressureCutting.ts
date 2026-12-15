export type PcOperation = 'horizontal' | 'vertical' | 'stack';

export type PcStackMaterial = 'same' | 'dense';

export interface PcParams {
  operation: PcOperation;
  /** 柱体高度（cm） */
  height: number;
  /** 底面积（cm²） */
  baseArea: number;
  /** 柱体密度（g/cm³） */
  density: number;
  /** 切去部分的比例（0 ~ 90） */
  ratio: number;
  /** 叠加块材料：同种材料 / 密度更大的材料 */
  stackMaterial: PcStackMaterial;
}

export interface PcBlock {
  heightCm: number;
  areaCm2: number;
  volumeCm3: number;
  massG: number;
  /** 对支持面的压力（N） */
  forceN: number;
  /** 对支持面的压强（Pa） */
  pressurePa: number;
  densityGcm3: number;
}

/** 重力加速度，初中物理统一取 10 N/kg */
export const G = 10;

/** 叠加块底面积为原柱体的 4 倍，高度为原柱体的一半 */
export const STACK_AREA_FACTOR = 4;
export const STACK_HEIGHT_FACTOR = 0.5;

/** 叠加块的「更密材料」密度倍数 */
export const DENSE_FACTOR = 2;

export const HEIGHT_MIN = 10;
export const HEIGHT_MAX = 30;
export const AREA_MIN = 20;
export const AREA_MAX = 100;
export const DENSITY_MIN = 1;
export const DENSITY_MAX = 3;
export const RATIO_MIN = 0;
export const RATIO_MAX = 90;
export const RATIO_STEP = 5;

/** 由体积、底面积与密度组装出一个柱体的压力与压强读数 */
function buildBlock(heightCm: number, areaCm2: number, densityGcm3: number): PcBlock {
  const volumeCm3 = heightCm * areaCm2;
  const massG = densityGcm3 * volumeCm3;
  const forceN = (massG * G) / 1000;
  const areaM2 = areaCm2 * 1e-4;
  return {
    heightCm,
    areaCm2,
    volumeCm3,
    massG,
    forceN,
    pressurePa: areaM2 > 0 ? forceN / areaM2 : 0,
    densityGcm3,
  };
}

export interface PcResult {
  before: PcBlock;
  after: PcBlock;
  /** 叠加操作里被叠上去的那一块，其他操作为 null */
  stacked: PcBlock | null;
  forceTrend: 'up' | 'down' | 'same';
  pressureTrend: 'up' | 'down' | 'same';
  densityTrend: 'up' | 'down' | 'same';
}

const trendOf = (before: number, after: number): 'up' | 'down' | 'same' => {
  const eps = 1e-6;
  if (Math.abs(after - before) < eps) return 'same';
  return after > before ? 'up' : 'down';
};

export function computePressureCutting(params: PcParams): PcResult {
  const ratio = Math.min(Math.max(params.ratio, RATIO_MIN), RATIO_MAX) / 100;
  const before = buildBlock(params.height, params.baseArea, params.density);
  let after: PcBlock;
  let stacked: PcBlock | null = null;

  if (params.operation === 'horizontal') {
    // 水平切割：底面积不变，高度与质量按同一比例减小
    after = buildBlock(params.height * (1 - ratio), params.baseArea, params.density);
  } else if (params.operation === 'vertical') {
    // 竖直切割：底面积与质量按同一比例减小，高度不变
    after = buildBlock(params.height, params.baseArea * (1 - ratio), params.density);
  } else {
    // 叠加：宽底座垫在下面，整叠以大面积着地，故接触面积取叠加后的底面积
    const stackDensity = params.stackMaterial === 'dense' ? params.density * DENSE_FACTOR : params.density;
    stacked = buildBlock(
      params.height * STACK_HEIGHT_FACTOR,
      params.baseArea * STACK_AREA_FACTOR,
      stackDensity,
    );
    const areaCm2 = stacked.areaCm2;
    const heightCm = params.height + stacked.heightCm;
    const volumeCm3 = before.volumeCm3 + stacked.volumeCm3;
    const massG = before.massG + stacked.massG;
    const forceN = (massG * G) / 1000;
    after = {
      heightCm,
      areaCm2,
      volumeCm3,
      massG,
      forceN,
      pressurePa: forceN / (areaCm2 * 1e-4),
      densityGcm3: massG / volumeCm3,
    };
  }

  return {
    before,
    after,
    stacked,
    forceTrend: trendOf(before.forceN, after.forceN),
    pressureTrend: trendOf(before.pressurePa, after.pressurePa),
    densityTrend: trendOf(before.densityGcm3, after.densityGcm3),
  };
}

export const PRESSURE_CUTTING_PRESETS: { id: string; label: string; params: PcParams }[] = [
  {
    id: 'horizontal',
    label: '水平切去一半',
    params: { operation: 'horizontal', height: 20, baseArea: 50, density: 2, ratio: 50, stackMaterial: 'same' },
  },
  {
    id: 'vertical',
    label: '竖直切去一半',
    params: { operation: 'vertical', height: 20, baseArea: 50, density: 2, ratio: 50, stackMaterial: 'same' },
  },
  {
    id: 'stack-same',
    label: '叠同种材料',
    params: { operation: 'stack', height: 20, baseArea: 50, density: 2, ratio: 50, stackMaterial: 'same' },
  },
  {
    id: 'stack-dense',
    label: '叠更密材料',
    params: { operation: 'stack', height: 20, baseArea: 50, density: 2, ratio: 50, stackMaterial: 'dense' },
  },
];