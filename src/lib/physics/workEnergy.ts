export type WorkEnergyMode = 'work' | 'energy' | 'efficiency';

export type ForceDirection = 'same' | 'perpendicular';

export interface WorkEnergyParams {
  mode: WorkEnergyMode;
  force: number;
  distance: number;
  time: number;
  direction: ForceDirection;
  mass: number;
  height: number;
  friction: number;
  incline: number;
}

export interface WorkState {
  work: number;
  power: number;
  angleDeg: number;
  doesWork: boolean;
}

export interface EnergyState {
  gravity: number;
  inclineLength: number;
  frictionWork: number;
  potential: number;
  kinetic: number;
  internal: number;
  speed: number;
  conserved: boolean;
}

export interface EfficiencyState {
  gravity: number;
  inclineDeg: number;
  inclineLength: number;
  appliedForce: number;
  frictionForce: number;
  usefulWork: number;
  extraWork: number;
  totalWork: number;
  efficiency: number;
}

export interface WorkEnergyPreset {
  id: string;
  label: string;
  params: WorkEnergyParams;
}

/** 重力加速度，初中物理统一取 10 N/kg */
export const G = 10;

/** 斜面倾角固定 30° */
export const INCLINE_DEG = 30;
export const SIN30 = 0.5;
export const COS30 = Math.sqrt(3) / 2;

export const FORCE_MIN = 10;
export const FORCE_MAX = 100;
export const FORCE_STEP = 10;

export const DISTANCE_MIN = 1;
export const DISTANCE_MAX = 10;
export const DISTANCE_STEP = 1;

export const TIME_MIN = 1;
export const TIME_MAX = 10;
export const TIME_STEP = 1;

export const MASS_MIN = 0.5;
export const MASS_MAX = 5;
export const MASS_STEP = 0.5;

export const HEIGHT_MIN = 1;
export const HEIGHT_MAX = 5;
export const HEIGHT_STEP = 0.5;

export const FRICTION_MIN = 0;
export const FRICTION_MAX = 0.5;
export const FRICTION_STEP = 0.1;

export const INCLINE_MIN = 15;
export const INCLINE_MAX = 60;
export const INCLINE_STEP = 5;

/** 固定量程：功最大 100 N × 10 m = 1000 J，功率最大 1000 W */
export const WORK_MAX = FORCE_MAX * DISTANCE_MAX;
export const POWER_MAX = WORK_MAX;

/** 斜面机械效率量程：G h 最大 50 N × 5 m = 250 J，θ = 15°、μ = 0.5 时 W总 约 717 J，统一取 750 J */
export const EFFICIENCY_TOTAL_WORK_MAX = 750;

export const MODE_LABELS: Record<WorkEnergyMode, string> = {
  work: '做功',
  energy: '机械能',
  efficiency: '斜面机械效率',
};

export const DIRECTION_LABELS: Record<ForceDirection, string> = {
  same: '与位移同向',
  perpendicular: '与位移垂直',
};

/** 做功模式：W = F s cosθ，P = W / t */
export function computeWork(params: WorkEnergyParams): WorkState {
  const angleDeg = params.direction === 'same' ? 0 : 90;
  const work = params.force * params.distance * Math.cos((angleDeg * Math.PI) / 180);
  return {
    work,
    power: work / params.time,
    angleDeg,
    doesWork: work > 1e-9,
  };
}

/**
 * 机械能模式：物体从高度 h 处沿 30° 斜面滑到底端。
 * Ep = mgh、s = h / sin30、Wf = μ m g cos30 s、Ek = Ep − Wf、内能 = Wf，
 * 底端速度由 Ek = ½mv² 反解，保证动能与速度平方的关系成立。
 */
export function computeEnergy(params: WorkEnergyParams): EnergyState {
  const gravity = params.mass * G;
  const potential = gravity * params.height;
  const inclineLength = params.height / SIN30;
  const frictionWork = params.friction * params.mass * G * COS30 * inclineLength;
  const kinetic = Math.max(0, potential - frictionWork);
  const speed = params.mass > 0 ? Math.sqrt((2 * kinetic) / params.mass) : 0;
  return {
    gravity,
    inclineLength,
    frictionWork,
    potential,
    kinetic,
    internal: frictionWork,
    speed,
    conserved: params.friction === 0,
  };
}

/**
 * 斜面机械效率：把物体沿倾角 θ 的斜面拉上高度 h。
 * 有用功 W有 = G h；斜面长 s = h / sinθ；额外功 W额 = f s = μ G cosθ · s；
 * 总功 W总 = F s = (G sinθ + μ G cosθ) s；η = W有 / W总 = 1 / (1 + μ cotθ)。
 * 效率只与倾角与摩擦因数有关，与物重无关；μ = 0 时 η = 100%。
 */
export function computeEfficiency(params: WorkEnergyParams): EfficiencyState {
  const rad = (params.incline * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const gravity = params.mass * G;
  const inclineLength = sin > 0 ? params.height / sin : 0;
  const frictionForce = params.friction * gravity * cos;
  const appliedForce = gravity * sin + frictionForce;
  const usefulWork = gravity * params.height;
  const totalWork = appliedForce * inclineLength;
  return {
    gravity,
    inclineDeg: params.incline,
    inclineLength,
    appliedForce,
    frictionForce,
    usefulWork,
    extraWork: frictionForce * inclineLength,
    totalWork,
    efficiency: totalWork > 0 ? usefulWork / totalWork : 0,
  };
}

export const WORK_ENERGY_DEFAULT_PARAMS: WorkEnergyParams = {
  mode: 'work',
  force: 40,
  distance: 5,
  time: 5,
  direction: 'same',
  mass: 2,
  height: 4,
  friction: 0.2,
  incline: 30,
};

export const WORK_ENERGY_PRESETS: WorkEnergyPreset[] = [
  {
    id: 'push-box',
    label: '省力推箱',
    params: { mode: 'work', force: 30, distance: 6, time: 6, direction: 'same', mass: 2, height: 4, friction: 0.2, incline: 30 },
  },
  {
    id: 'fast-work',
    label: '快速做功',
    params: { mode: 'work', force: 60, distance: 4, time: 2, direction: 'same', mass: 2, height: 4, friction: 0.2, incline: 30 },
  },
  {
    id: 'smooth-incline',
    label: '光滑斜面',
    params: { mode: 'energy', force: 40, distance: 5, time: 5, direction: 'same', mass: 2, height: 4, friction: 0, incline: 30 },
  },
  {
    id: 'rough-incline',
    label: '粗糙斜面',
    params: { mode: 'energy', force: 40, distance: 5, time: 5, direction: 'same', mass: 2, height: 4, friction: 0.4, incline: 30 },
  },
  {
    id: 'incline-efficiency',
    label: '斜面效率',
    params: { mode: 'efficiency', force: 40, distance: 5, time: 5, direction: 'same', mass: 2, height: 4, friction: 0.3, incline: 30 },
  },
];