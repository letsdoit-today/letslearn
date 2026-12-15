export type FdScene = 'incline' | 'hanging' | 'sliding';

export type FdMode = 'correct' | 'missing' | 'extra' | 'reversed';

export type FdForceKind = 'gravity' | 'normal' | 'friction' | 'tension' | 'pull' | 'pseudo';

export interface FdParams {
  scene: FdScene;
  /** 物体质量（kg） */
  mass: number;
  /** 斜面倾角（°），仅斜面情形生效 */
  angle: number;
  /** 摩擦因数（斜面情形按最大静摩擦上限使用） */
  mu: number;
  /** 外力大小（N） */
  pull: number;
  /** 外力方向（°），0° 为水平向右，由画布拖动改变 */
  pullAngle: number;
  mode: FdMode;
  /** 用户逐个勾选的力清单；一旦给出则忽略 mode 的增删逻辑 */
  selected?: FdForceKind[];
}

export interface FdForce {
  kind: FdForceKind;
  label: string;
  magnitude: number;
  /** 数学角：0° 指向 +x（向右），逆时针为正 */
  angleDeg: number;
}

export interface FdDiagnosis {
  /** 该情形必须画的力 */
  expected: FdForceKind[];
  /** 应当画但没画 */
  missing: FdForceKind[];
  /** 画了但不该有 */
  extra: FdForceKind[];
  /** 是否把某个力的方向画反了 */
  reversed: boolean;
  note: string;
}

export interface FdResult extends FdDiagnosis {
  forces: FdForce[];
  resultant: { magnitude: number; angleDeg: number };
  weight: number;
  normalForce: number;
  friction: number;
  /** 物体是否处于滑动状态（滑动时合力不为零） */
  sliding: boolean;
  /** 外力把物体拉离接触面，支持力已降到 0 */
  liftedOff: boolean;
}

export const G = 10;

export const FD_LABELS: Record<FdForceKind, string> = {
  gravity: '重力 G',
  normal: '支持力 N',
  friction: '摩擦力 f',
  tension: '绳子拉力 T',
  pull: '外力 F',
  pseudo: '下滑力（虚构）',
};

export const MASS_MIN = 1;
export const MASS_MAX = 5;
export const ANGLE_MIN = 0;
export const ANGLE_MAX = 45;
export const MU_MIN = 0;
export const MU_MAX = 1;
export const PULL_MIN = 0;
export const PULL_MAX = 30;
export const PULL_ANGLE_MIN = -60;
export const PULL_ANGLE_MAX = 60;

const deg2rad = (deg: number) => (deg * Math.PI) / 180;

export interface FdVector {
  x: number;
  y: number;
}

export function forceVector(force: FdForce): FdVector {
  return {
    x: force.magnitude * Math.cos(deg2rad(force.angleDeg)),
    y: force.magnitude * Math.sin(deg2rad(force.angleDeg)),
  };
}

/** 多个力的合成：先正交分解再相加，返回合力大小与方向 */
export function composeForces(forces: FdForce[]): { magnitude: number; angleDeg: number } {
  const sum = forces.reduce<FdVector>(
    (acc, force) => {
      const v = forceVector(force);
      return { x: acc.x + v.x, y: acc.y + v.y };
    },
    { x: 0, y: 0 },
  );
  const magnitude = Math.sqrt(sum.x * sum.x + sum.y * sum.y);
  const angleDeg = magnitude < 1e-9 ? 0 : (Math.atan2(sum.y, sum.x) * 180) / Math.PI;
  return { magnitude, angleDeg };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

interface ForceSet {
  forces: FdForce[];
  normalForce: number;
  friction: number;
  sliding: boolean;
  /** 外力把物体拉离接触面，支持力降到 0 */
  liftedOff: boolean;
}

/** 按情形给出「正确画法」的受力清单与受力分析数据 */
function correctForces(params: FdParams): ForceSet {
  const weight = params.mass * G;

  if (params.scene === 'incline') {
    const rad = deg2rad(params.angle);
    const weightNormal = weight * Math.cos(rad);
    const weightAlong = weight * Math.sin(rad);
    // 把外力正交分解：沿外法线（拉离斜面为正）与沿斜面（向上为正）
    const pullNormal = params.pull * Math.cos(deg2rad(params.pullAngle - (90 + params.angle)));
    const pullAlong = params.pull * Math.cos(deg2rad(params.pullAngle - params.angle));
    // 外力压向斜面时支持力增大，拉离斜面时减小；最小为 0，即物体离开斜面
    const normalForce = Math.max(weightNormal - pullNormal, 0);
    const liftedOff = normalForce <= 1e-9;
    // 正数表示还需要沿斜面向上的摩擦力来平衡重力的下滑分量
    const demand = weightAlong - pullAlong;
    const limit = params.mu * normalForce;
    const sliding = liftedOff || Math.abs(demand) > limit + 1e-9;
    const friction = liftedOff ? 0 : Math.min(Math.abs(demand), limit);
    const forces: FdForce[] = [
      { kind: 'gravity', label: FD_LABELS.gravity, magnitude: round1(weight), angleDeg: 270 },
      { kind: 'normal', label: FD_LABELS.normal, magnitude: round1(normalForce), angleDeg: 90 + params.angle },
      {
        kind: 'friction',
        label: FD_LABELS.friction,
        magnitude: round1(friction),
        angleDeg: demand >= 0 ? params.angle : 180 + params.angle,
      },
    ];
    if (params.pull > 0) {
      forces.push({
        kind: 'pull',
        label: FD_LABELS.pull,
        magnitude: round1(params.pull),
        angleDeg: params.pullAngle,
      });
    }
    return {
      forces,
      normalForce: round1(normalForce),
      friction: round1(friction),
      sliding,
      liftedOff,
    };
  }

  if (params.scene === 'hanging') {
    const forces: FdForce[] = [
      { kind: 'gravity', label: FD_LABELS.gravity, magnitude: round1(weight), angleDeg: 270 },
      { kind: 'tension', label: FD_LABELS.tension, magnitude: round1(weight), angleDeg: 90 },
    ];
    return { forces, normalForce: 0, friction: 0, sliding: false, liftedOff: false };
  }

  // 水平面：支持力扣除外力的竖直分量，摩擦力由水平分量与 μN 比较决定
  const pullX = params.pull * Math.cos(deg2rad(params.pullAngle));
  const pullY = params.pull * Math.sin(deg2rad(params.pullAngle));
  const normalForce = Math.max(weight - pullY, 0);
  const horizontal = Math.abs(pullX);
  const limit = params.mu * normalForce;
  const sliding = horizontal > limit + 1e-9;
  const friction = Math.min(horizontal, limit);
  const forces: FdForce[] = [
    { kind: 'gravity', label: FD_LABELS.gravity, magnitude: round1(weight), angleDeg: 270 },
    { kind: 'normal', label: FD_LABELS.normal, magnitude: round1(normalForce), angleDeg: 90 },
    {
      kind: 'friction',
      label: FD_LABELS.friction,
      magnitude: round1(friction),
      angleDeg: pullX >= 0 ? 180 : 0,
    },
    {
      kind: 'pull',
      label: FD_LABELS.pull,
      magnitude: round1(params.pull),
      angleDeg: params.pullAngle,
    },
  ];
  return {
    forces,
    normalForce: round1(normalForce),
    friction: round1(friction),
    sliding,
    liftedOff: normalForce <= 1e-9,
  };
}

export function computeForces(params: FdParams): FdResult {
  const set = correctForces(params);
  const expected = set.forces.map((force) => force.kind);
  let forces = set.forces.map((force) => ({ ...force }));
  let reversed = false;

  if (params.selected) {
    // 用户逐个增删力：只保留勾选的力，外力为 0 时不出现
    const selected = params.selected;
    forces = forces.filter(
      (force) => selected.includes(force.kind) && !(force.kind === 'pull' && params.pull <= 0),
    );
  } else if (params.mode === 'missing') {
    // 漏画：优先漏掉摩擦力，没有摩擦力时漏掉支持力
    const target = expected.includes('friction') ? 'friction' : 'normal';
    forces = forces.filter((force) => force.kind !== target);
  } else if (params.mode === 'extra') {
    // 多画：凭空添一个不存在的「下滑力」
    const weight = params.mass * G;
    forces.push({
      kind: 'pseudo',
      label: FD_LABELS.pseudo,
      magnitude: round1(params.scene === 'incline' ? weight * Math.sin(deg2rad(params.angle)) : weight * 0.3),
      angleDeg: params.scene === 'incline' ? 180 + params.angle : 270,
    });
  } else if (params.mode === 'reversed') {
    // 反向：把摩擦力的方向画反
    forces = forces.map((force) =>
      force.kind === 'friction' ? { ...force, angleDeg: force.angleDeg + 180 } : force,
    );
    reversed = expected.includes('friction');
  }

  const present = forces.map((force) => force.kind);
  const missing = expected.filter((kind) => !present.includes(kind));
  const extra = present.filter((kind) => !expected.includes(kind));
  const resultant = composeForces(forces);

  let note: string;
  if (missing.length > 0) {
    if (missing.includes('friction')) {
      note = '漏画了摩擦力：接触面粗糙且有相对运动趋势时，必须画出阻碍相对运动的摩擦力。';
    } else if (missing.includes('normal')) {
      note = '漏画了支持力：物体压着接触面，接触面必然给它一个垂直于接触面的支持力。';
    } else {
      note = `漏画了${missing.map((kind) => FD_LABELS[kind]).join('、')}：每个力都要找到对应的施力物体。`;
    }
  } else if (extra.length > 0) {
    note = extra.includes('pseudo')
      ? '多画了「下滑力」：重力沿斜面的分量只是重力的一个分效果，不是独立的力，受力图上不应出现。'
      : `多画了${extra.map((kind) => FD_LABELS[kind]).join('、')}：受力图只画真实存在的力。`;
  } else if (reversed) {
    note = '摩擦力方向画反了：摩擦力总是阻碍相对运动（或趋势），方向与相对运动方向相反。';
  } else if (set.liftedOff) {
    note = '外力把物体拉离接触面：支持力已降到 0，接触面上不再有摩擦力，合力由重力与外力合成。';
  } else if (params.pull > 0 && params.scene !== 'hanging') {
    note = set.sliding
      ? '外力已计入：垂直接触面的分量改变支持力 N，沿接触面的分量改变所需摩擦力 f；当前摩擦力已到 μN 上限，合力不为零。'
      : '外力已计入：垂直接触面的分量改变支持力 N，沿接触面的分量改变所需摩擦力 f，各力仍能平衡。';
  } else if (set.sliding) {
    note = '受力图与情形一致：μ 偏小，摩擦力只到 μN 就封顶，合力不为零，物体正在滑动。';
  } else {
    note = '受力图与情形一致：每个力都能找到施力物体，合力为零。';
  }

  return {
    forces,
    resultant,
    weight: round1(params.mass * G),
    normalForce: set.normalForce,
    friction: set.friction,
    sliding: set.sliding,
    liftedOff: set.liftedOff,
    expected,
    missing,
    extra,
    reversed,
    note,
  };
}

export const FORCE_DIAGRAM_PRESETS: { id: string; label: string; params: FdParams }[] = [
  {
    id: 'incline',
    label: '斜面：三个力',
    params: { scene: 'incline', mass: 2, angle: 30, mu: 0.6, pull: 0, pullAngle: 0, mode: 'correct' },
  },
  {
    id: 'hanging',
    label: '悬挂：两个力',
    params: { scene: 'hanging', mass: 2, angle: 30, mu: 0.6, pull: 0, pullAngle: 0, mode: 'correct' },
  },
  {
    id: 'sliding',
    label: '水平面：四个力',
    params: { scene: 'sliding', mass: 2, angle: 30, mu: 0.3, pull: 6, pullAngle: 0, mode: 'correct' },
  },
  {
    id: 'missing',
    label: '漏画摩擦力',
    params: { scene: 'incline', mass: 2, angle: 30, mu: 0.6, pull: 0, pullAngle: 0, mode: 'missing' },
  },
  {
    id: 'extra',
    label: '多画下滑力',
    params: { scene: 'incline', mass: 2, angle: 30, mu: 0.6, pull: 0, pullAngle: 0, mode: 'extra' },
  },
  {
    id: 'reversed',
    label: '摩擦力画反',
    params: { scene: 'incline', mass: 2, angle: 30, mu: 0.6, pull: 0, pullAngle: 0, mode: 'reversed' },
  },
];