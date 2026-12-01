export type BuoyancyScenario = 'weighing' | 'state';

export type BuoyancyLiquidId = 'alcohol' | 'water' | 'saltwater';

export type BuoyancyState = 'floating' | 'suspended' | 'sinking';

export interface BuoyancyParams {
  scenario: BuoyancyScenario;
  density: number;
  volume: number;
  liquid: BuoyancyLiquidId;
  immersion: number;
}

export interface BuoyancyResult {
  gravity: number;
  buoyancy: number;
  displacedVolume: number;
  displacedWeight: number;
  apparentWeight: number;
  supportForce: number;
  tension: number;
  immersionRatio: number;
  levelRiseCm: number;
  state: BuoyancyState;
  stateLabel: string;
}

/** 重力加速度，初中物理统一取 10 N/kg */
export const G = 10;

/** 容器横截面积（cm²），用于把排开体积换算成液面上升高度 */
export const CONTAINER_AREA_CM2 = 150;

/** 容器内初始液面高度与容器高度（cm） */
export const BASE_DEPTH_CM = 20;
export const CONTAINER_HEIGHT_CM = 34;

export const LIQUID_DENSITIES: Record<BuoyancyLiquidId, number> = {
  alcohol: 0.8,
  water: 1.0,
  saltwater: 1.2,
};

export const LIQUID_LABELS: Record<BuoyancyLiquidId, string> = {
  alcohol: '酒精',
  water: '水',
  saltwater: '盐水',
};

export const DENSITY_MIN = 0.5;
export const DENSITY_MAX = 2.0;
export const DENSITY_STEP = 0.1;

export const VOLUME_MIN = 100;
export const VOLUME_MAX = 1000;
export const VOLUME_STEP = 100;

export const IMMERSION_MIN = 0;
export const IMMERSION_MAX = 100;
export const IMMERSION_STEP = 5;

export const BUOYANCY_MAX_FORCE = 20;

export const STATE_LABELS: Record<BuoyancyState, string> = {
  floating: '漂浮',
  suspended: '悬浮',
  sinking: '下沉',
};

export const SCENARIO_LABELS: Record<BuoyancyScenario, string> = {
  weighing: '称重法',
  state: '浮沉状态',
};

export function resolveState(density: number, liquidDensity: number): BuoyancyState {
  if (density < liquidDensity) return 'floating';
  if (density > liquidDensity) return 'sinking';
  return 'suspended';
}

/**
 * 浮力模型：
 * 重力 G = ρ物 V g，浮力 F浮 = ρ液 g V排，称重法示数 F示 = G − F浮。
 * 浮沉状态下 V排 由密度比锁定：漂浮 V排 = V·ρ物/ρ液（且 F浮 = G），悬浮与下沉 V排 = V，
 * 下沉时另有底部支持力 N = G − F浮。
 * 称重法中若 ρ物 < ρ液，物体最多浸入 ρ物/ρ液 的比例，再多浸入会浮起（绳子松弛、示数为 0），
 * 因此有效浸入比例取滑块值与漂浮比例的较小者，保证 F示 = G − F浮 恒成立。
 */
export function computeBuoyancy(params: BuoyancyParams): BuoyancyResult {
  const liquidDensity = LIQUID_DENSITIES[params.liquid];
  const gravity = params.density * params.volume * 0.01;
  const state = resolveState(params.density, liquidDensity);

  let immersionRatio = params.immersion / 100;
  if (params.scenario === 'state') {
    immersionRatio = state === 'floating' ? params.density / liquidDensity : 1;
  } else if (state === 'floating') {
    immersionRatio = Math.min(immersionRatio, params.density / liquidDensity);
  }

  const displacedVolume = params.volume * immersionRatio;
  let buoyancy = liquidDensity * displacedVolume * 0.01;
  let apparentWeight = 0;
  let supportForce = 0;
  let tension = 0;

  if (params.scenario === 'weighing') {
    apparentWeight = Math.max(0, gravity - buoyancy);
    tension = apparentWeight;
  } else if (state === 'floating' || state === 'suspended') {
    buoyancy = gravity;
  } else {
    supportForce = Math.max(0, gravity - buoyancy);
  }

  const levelRiseCm = displacedVolume / CONTAINER_AREA_CM2;

  return {
    gravity,
    buoyancy,
    displacedVolume,
    displacedWeight: buoyancy,
    apparentWeight,
    supportForce,
    tension,
    immersionRatio,
    levelRiseCm,
    state,
    stateLabel: STATE_LABELS[state],
  };
}

export interface BuoyancyPreset {
  id: string;
  label: string;
  params: BuoyancyParams;
}

export const BUOYANCY_PRESETS: BuoyancyPreset[] = [
  {
    id: 'floating',
    label: '漂浮',
    params: { scenario: 'state', density: 0.6, volume: 500, liquid: 'water', immersion: 50 },
  },
  {
    id: 'suspended',
    label: '悬浮',
    params: { scenario: 'state', density: 1.0, volume: 500, liquid: 'water', immersion: 100 },
  },
  {
    id: 'sinking',
    label: '下沉',
    params: { scenario: 'state', density: 2.0, volume: 500, liquid: 'water', immersion: 100 },
  },
  {
    id: 'archimedes',
    label: '称重法验证',
    params: { scenario: 'weighing', density: 2.0, volume: 500, liquid: 'water', immersion: 100 },
  },
];

export const BUOYANCY_DEFAULT_PARAMS: BuoyancyParams = {
  scenario: 'weighing',
  density: 2.0,
  volume: 500,
  liquid: 'water',
  immersion: 60,
};