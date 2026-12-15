export type ImLiquid = 'water' | 'saltwater' | 'alcohol';

export interface ImParams {
  liquid: ImLiquid;
  /** 冰块总体积（cm³） */
  iceVolume: number;
  /** 融化进度（0 ~ 100） */
  progress: number;
  /** 沉底变体：冰块被按在容器底部，不再漂浮 */
  sunk: boolean;
}

export interface ImState {
  liquidDensity: number;
  iceDensity: number;
  /** 冰块是否漂浮（漂浮时浮力等于重力） */
  floating: boolean;
  /** 容器底面积（cm²） */
  containerArea: number;
  /** 尚未融化的冰块体积（cm³） */
  iceRemainingVolume: number;
  /** 已融化掉的冰块体积（cm³） */
  meltedIceVolume: number;
  /** 已融化所得水的体积（cm³） */
  meltedWaterVolume: number;
  /** 当前排开液体的体积（cm³） */
  displacedVolume: number;
  /** 初始（未融化时）排开液体的体积（cm³） */
  initialDisplacedVolume: number;
  /** 全部融化后所得水的体积（cm³） */
  finalMeltWaterVolume: number;
  /** 相对初始液面的变化量（cm），正为升高 */
  levelDeltaCm: number;
  /** 全部融化后的液面变化量（cm） */
  finalLevelDeltaCm: number;
  /** 由密度关系推出的液面升降结论 */
  trend: 'up' | 'down' | 'same';
}

/** 冰的密度（g/cm³） */
export const ICE_DENSITY = 0.9;

export const IM_LIQUIDS: Record<ImLiquid, { label: string; density: number; note: string }> = {
  water: { label: '水', density: 1, note: '与融化所得的水密度相同' },
  saltwater: { label: '盐水', density: 1.2, note: '密度大于水，排开体积更小' },
  alcohol: { label: '酒精', density: 0.8, note: '密度小于冰，冰块会沉底' },
};

/** 容器底面积（cm²）：10 cm × 10 cm 的柱形容器 */
export const CONTAINER_AREA = 100;

export const ICE_VOLUME_MIN = 50;
export const ICE_VOLUME_MAX = 200;
export const ICE_VOLUME_STEP = 10;

export const PROGRESS_MIN = 0;
export const PROGRESS_MAX = 100;
export const PROGRESS_STEP = 5;

export const ICE_MELTING_PRESETS: { id: string; label: string; params: ImParams }[] = [
  { id: 'water', label: '水：液面不变', params: { liquid: 'water', iceVolume: 100, progress: 100, sunk: false } },
  { id: 'saltwater', label: '盐水：液面升高', params: { liquid: 'saltwater', iceVolume: 100, progress: 100, sunk: false } },
  { id: 'alcohol', label: '酒精：液面降低', params: { liquid: 'alcohol', iceVolume: 100, progress: 100, sunk: false } },
  { id: 'sunk', label: '沉底变体', params: { liquid: 'water', iceVolume: 100, progress: 100, sunk: true } },
];

/**
 * 融化前后液面变化：把「浮力 = 重力」与「质量守恒」翻译成体积比较。
 * 漂浮时 V排 = ρ冰 V冰 / ρ液；融化所得水 V水 = ρ冰 V冰 / ρ水。
 * 液面变化 = 融化所得水体积 − 该部分冰块原本排开的体积。
 */
export function computeIceMelting(params: ImParams): ImState {
  const liquidDensity = IM_LIQUIDS[params.liquid].density;
  const floating = !params.sunk && liquidDensity > ICE_DENSITY;
  const progress = Math.min(Math.max(params.progress, PROGRESS_MIN), PROGRESS_MAX) / 100;
  const iceVolume = params.iceVolume;
  const meltedIceVolume = iceVolume * progress;
  const iceRemainingVolume = iceVolume - meltedIceVolume;

  // 漂浮：浮力 = 重力 → ρ液 V排 = ρ冰 V冰；沉底：整块冰都没入液体
  const displaceFactor = floating ? ICE_DENSITY / liquidDensity : 1;
  const displacedVolume = displaceFactor * iceRemainingVolume;
  const initialDisplacedVolume = displaceFactor * iceVolume;
  const meltedWaterVolume = ICE_DENSITY * meltedIceVolume;
  const finalMeltWaterVolume = ICE_DENSITY * iceVolume;

  const levelDeltaCm = (displacedVolume + meltedWaterVolume - initialDisplacedVolume) / CONTAINER_AREA;
  const finalLevelDeltaCm = (finalMeltWaterVolume - initialDisplacedVolume) / CONTAINER_AREA;
  const trend = Math.abs(finalLevelDeltaCm) < 0.0001 ? 'same' : finalLevelDeltaCm > 0 ? 'up' : 'down';

  return {
    liquidDensity,
    iceDensity: ICE_DENSITY,
    floating,
    containerArea: CONTAINER_AREA,
    iceRemainingVolume,
    meltedIceVolume,
    meltedWaterVolume,
    displacedVolume,
    initialDisplacedVolume,
    finalMeltWaterVolume,
    levelDeltaCm,
    finalLevelDeltaCm,
    trend,
  };
}