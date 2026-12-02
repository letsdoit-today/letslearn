/**
 * 化学方程式配平内核
 *
 * 方程式以内置结构化数据给出：每个化学式附带「元素 → 原子数」映射与相对分子质量，
 * 系数为 1–8 的整数。本模块只做计数与判定，不做化学式解析，也不做自动配平求解。
 */

export interface Species {
  /** 物种标识（同一条方程式内唯一） */
  id: string;
  /** 显示用化学式，含下标 */
  formula: string;
  /** 元素 → 原子个数 */
  atoms: Record<string, number>;
  /** 相对分子质量（相对原子质量按整数取值） */
  molarMass: number;
}

export interface Equation {
  id: string;
  label: string;
  /** 反应条件，如「点燃」「通电」 */
  condition: string;
  reactants: Species[];
  products: Species[];
}

export interface AtomCount {
  element: string;
  left: number;
  right: number;
  equal: boolean;
}

export type BalanceStatus = 'unbalanced' | 'balanced' | 'nonminimal';

export interface BalanceState {
  counts: AtomCount[];
  /** 反应物侧原子总数 */
  leftTotal: number;
  /** 生成物侧原子总数 */
  rightTotal: number;
  leftMass: number;
  rightMass: number;
  /** 指针偏转角（度），正值表示生成物侧下沉 */
  tilt: number;
  status: BalanceStatus;
  balanced: boolean;
  minimal: boolean;
}

export const COEFF_MIN = 1;
export const COEFF_MAX = 8;

/** 天平最大倾角（度），质量差超过映射范围时钳制 */
export const TILT_MAX = 8;

const species = (
  id: string,
  formula: string,
  atoms: Record<string, number>,
  molarMass: number,
): Species => ({ id, formula, atoms, molarMass });

export const EQUATIONS: Equation[] = [
  {
    id: 'hydrogen-combustion',
    label: '氢气在氧气中燃烧',
    condition: '点燃',
    reactants: [
      species('h2', 'H₂', { H: 2 }, 2),
      species('o2', 'O₂', { O: 2 }, 32),
    ],
    products: [species('h2o', 'H₂O', { H: 2, O: 1 }, 18)],
  },
  {
    id: 'methane-combustion',
    label: '甲烷在氧气中燃烧',
    condition: '点燃',
    reactants: [
      species('ch4', 'CH₄', { C: 1, H: 4 }, 16),
      species('o2', 'O₂', { O: 2 }, 32),
    ],
    products: [
      species('co2', 'CO₂', { C: 1, O: 2 }, 44),
      species('h2o', 'H₂O', { H: 2, O: 1 }, 18),
    ],
  },
  {
    id: 'aluminium-combustion',
    label: '铝在氧气中燃烧',
    condition: '点燃',
    reactants: [
      species('al', 'Al', { Al: 1 }, 27),
      species('o2', 'O₂', { O: 2 }, 32),
    ],
    products: [species('al2o3', 'Al₂O₃', { Al: 2, O: 3 }, 102)],
  },
  {
    id: 'water-electrolysis',
    label: '电解水',
    condition: '通电',
    reactants: [species('h2o', 'H₂O', { H: 2, O: 1 }, 18)],
    products: [
      species('h2', 'H₂', { H: 2 }, 2),
      species('o2', 'O₂', { O: 2 }, 32),
    ],
  },
];

export const DEFAULT_EQUATION_ID = EQUATIONS[0].id;

/** 全部系数取 1 的初始值 */
export const DEFAULT_COEFFS: number[] = EQUATIONS[0].reactants
  .concat(EQUATIONS[0].products)
  .map(() => COEFF_MIN);

export function getEquation(id: string): Equation {
  return EQUATIONS.find((equation) => equation.id === id) ?? EQUATIONS[0];
}

/** 一条方程式的物种总数（反应物在前、生成物在后） */
export function speciesCount(equation: Equation): number {
  return equation.reactants.length + equation.products.length;
}

/** 全部系数取 1 的系数数组，长度随方程式变化 */
export function initialCoeffs(equation: Equation): number[] {
  return Array.from({ length: speciesCount(equation) }, () => COEFF_MIN);
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** 系数的最大公约数，用于判定是否已约到最简整数比 */
export function coeffGcd(coeffs: number[]): number {
  return coeffs.reduce((acc, value) => gcd(acc, value), 0) || 1;
}

/** 系数是否互质（最简整数比） */
export function isMinimalRatio(coeffs: number[]): boolean {
  return coeffGcd(coeffs) === 1;
}

function sumAtoms(list: Species[], coeffs: number[], offset: number): Record<string, number> {
  const totals: Record<string, number> = {};
  list.forEach((item, index) => {
    const coeff = coeffs[offset + index] ?? COEFF_MIN;
    Object.entries(item.atoms).forEach(([element, count]) => {
      totals[element] = (totals[element] ?? 0) + count * coeff;
    });
  });
  return totals;
}

function sumMass(list: Species[], coeffs: number[], offset: number): number {
  return list.reduce(
    (acc, item, index) => acc + item.molarMass * (coeffs[offset + index] ?? COEFF_MIN),
    0,
  );
}

/** 元素出现顺序：反应物在前，生成物补充 */
export function elementsOf(equation: Equation): string[] {
  const order: string[] = [];
  equation.reactants.concat(equation.products).forEach((item) => {
    Object.keys(item.atoms).forEach((element) => {
      if (!order.includes(element)) order.push(element);
    });
  });
  return order;
}

/** 由两侧质量差映射指针倾角，正值表示生成物侧下沉 */
export function tiltAngle(leftMass: number, rightMass: number): number {
  const diff = rightMass - leftMass;
  const magnitude = (TILT_MAX * Math.abs(diff)) / (Math.abs(diff) + 50);
  return diff === 0 ? 0 : Math.sign(diff) * magnitude;
}

export function computeBalance(equation: Equation, coeffs: number[]): BalanceState {
  const leftAtoms = sumAtoms(equation.reactants, coeffs, 0);
  const rightAtoms = sumAtoms(equation.products, coeffs, equation.reactants.length);

  const counts: AtomCount[] = elementsOf(equation).map((element) => {
    const left = leftAtoms[element] ?? 0;
    const right = rightAtoms[element] ?? 0;
    return { element, left, right, equal: left === right };
  });

  const leftTotal = counts.reduce((acc, item) => acc + item.left, 0);
  const rightTotal = counts.reduce((acc, item) => acc + item.right, 0);

  const leftMass = sumMass(equation.reactants, coeffs, 0);
  const rightMass = sumMass(equation.products, coeffs, equation.reactants.length);

  const balanced = counts.every((item) => item.equal);
  const minimal = isMinimalRatio(coeffs);

  const status: BalanceStatus = !balanced ? 'unbalanced' : minimal ? 'balanced' : 'nonminimal';

  return {
    counts,
    leftTotal,
    rightTotal,
    leftMass,
    rightMass,
    tilt: tiltAngle(leftMass, rightMass),
    status,
    balanced,
    minimal,
  };
}

export const STATUS_LABELS: Record<BalanceStatus, string> = {
  unbalanced: '未配平',
  balanced: '已配平（最简整数比）',
  nonminimal: '已配平但非最简',
};

export interface BalancePreset {
  id: string;
  label: string;
  equationId: string;
  coeffs: number[];
}

export const BALANCE_PRESETS: BalancePreset[] = [
  { id: 'balanced', label: '已配平示例', equationId: 'hydrogen-combustion', coeffs: [2, 1, 2] },
  { id: 'multiple', label: '倍数解示例', equationId: 'hydrogen-combustion', coeffs: [4, 2, 4] },
  { id: 'unbalanced', label: '未配平示例', equationId: 'methane-combustion', coeffs: [1, 1, 1, 1] },
  { id: 'electrolysis', label: '电解水配平', equationId: 'water-electrolysis', coeffs: [2, 2, 1] },
];

export const DEFAULT_BALANCE_INPUT = {
  equationId: DEFAULT_EQUATION_ID,
  coeffs: initialCoeffs(getEquation(DEFAULT_EQUATION_ID)),
};