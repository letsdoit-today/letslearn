export type SurfaceId = 'wood' | 'cloth' | 'sandpaper';

export interface FrictionParams {
  /** 物体自重（N） */
  weight: number;
  /** 叠加砝码总重（N） */
  load: number;
  surface: SurfaceId;
  /** 弹簧测力计拉力（N） */
  pull: number;
  /** 拉力方向是否反向（向右为默认正方向） */
  reverse: boolean;
}

export interface FrictionState {
  /** 物体对接触面的压力（N），水平面上等于总重力 */
  normalForce: number;
  mu: number;
  muStatic: number;
  /** 最大静摩擦力（N） */
  maxStatic: number;
  /** 滑动摩擦力 f = μN（N） */
  sliding: number;
  /** 当前实际摩擦力（N） */
  friction: number;
  /** 是否已经开始滑动 */
  moving: boolean;
  /** 沿拉力方向的合力（N） */
  net: number;
  /** 加速度（m/s²） */
  accel: number;
  /** 摩擦力相对「拉力正方向」的符号：-1 与拉力反向，+1 与拉力同向 */
  frictionSign: 1 | -1;
  /** 拉力相对「向右」的符号 */
  pullSign: 1 | -1;
}

/** 重力加速度，初中物理统一取 10 N/kg */
export const G = 10;

/** 最大静摩擦力约为滑动摩擦力的 1.25 倍，用于让「临界拉力」出现在演示里 */
export const STATIC_RATIO = 1.25;

export const SURFACES: Record<SurfaceId, { label: string; mu: number; note: string }> = {
  wood: { label: '木板', mu: 0.3, note: '光滑木板，摩擦因数最小' },
  cloth: { label: '棉布', mu: 0.45, note: '棉布垫层，粗糙程度居中' },
  sandpaper: { label: '砂纸', mu: 0.6, note: '砂纸表面，摩擦因数最大' },
};

export const WEIGHT_MIN = 10;
export const WEIGHT_MAX = 40;
export const WEIGHT_STEP = 5;

/** 每个砝码重 5 N（相当于 0.5 kg） */
export const LOAD_UNIT = 5;
export const LOAD_MAX = 15;

export const PULL_MIN = 0;
export const PULL_MAX = 40;
export const PULL_STEP = 1;

/** 静摩擦 → 滑动摩擦的判定：拉力超过最大静摩擦后物体才开始运动 */
export function computeFriction(params: FrictionParams): FrictionState {
  const normalForce = params.weight + params.load;
  const mu = SURFACES[params.surface].mu;
  const muStatic = mu * STATIC_RATIO;
  const maxStatic = muStatic * normalForce;
  const sliding = mu * normalForce;
  const moving = params.pull > maxStatic;
  const friction = moving ? sliding : params.pull;
  const net = moving ? params.pull - sliding : 0;
  const massKg = normalForce / G;
  const pullSign: 1 | -1 = params.reverse ? -1 : 1;

  return {
    normalForce,
    mu,
    muStatic,
    maxStatic,
    sliding,
    friction,
    moving,
    net,
    accel: massKg > 0 ? net / massKg : 0,
    frictionSign: pullSign === 1 ? -1 : 1,
    pullSign,
  };
}

export interface FrictionPreset {
  id: string;
  label: string;
  params: FrictionParams;
}

export const FRICTION_PRESETS: FrictionPreset[] = [
  {
    id: 'wood-light',
    label: '木板轻拉',
    params: { weight: 20, load: 0, surface: 'wood', pull: 4, reverse: false },
  },
  {
    id: 'sandpaper-load',
    label: '砂纸叠砝码',
    params: { weight: 20, load: 15, surface: 'sandpaper', pull: 25, reverse: false },
  },
  {
    id: 'critical',
    label: '刚好拉动',
    params: { weight: 20, load: 5, surface: 'wood', pull: 10, reverse: false },
  },
  {
    id: 'reverse',
    label: '反向拉动',
    params: { weight: 20, load: 0, surface: 'cloth', pull: 8, reverse: true },
  },
];