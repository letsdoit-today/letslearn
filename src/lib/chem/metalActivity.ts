/**
 * 金属活动性顺序内核
 *
 * 只做「能否发生置换反应」的布尔判定与内置方程式查表，
 * 不计算反应速率、不动态拼接方程式字符串。
 */

export type MetalTier = 'high' | 'medium' | 'low';

export type SolutionTone = 'blue' | 'green' | 'colorless';

export type DepositTone = 'red' | 'silver' | 'dark';

export type Phenomenon = 'deposit' | 'bubble' | 'none';

export interface MetalSpec {
  symbol: string;
  name: string;
  tier: MetalTier;
  /** 与水剧烈反应的活泼金属 */
  waterReactive: boolean;
}

export const ACTIVITY_ORDER = [
  'K',
  'Ca',
  'Na',
  'Mg',
  'Al',
  'Zn',
  'Fe',
  'Sn',
  'Pb',
  'H',
  'Cu',
  'Hg',
  'Ag',
  'Pt',
  'Au',
] as const;

export const HYDROGEN_INDEX = ACTIVITY_ORDER.indexOf('H');

export const METALS: Record<string, MetalSpec> = {
  K: { symbol: 'K', name: '钾', tier: 'high', waterReactive: true },
  Ca: { symbol: 'Ca', name: '钙', tier: 'high', waterReactive: true },
  Na: { symbol: 'Na', name: '钠', tier: 'high', waterReactive: true },
  Mg: { symbol: 'Mg', name: '镁', tier: 'high', waterReactive: false },
  Al: { symbol: 'Al', name: '铝', tier: 'high', waterReactive: false },
  Zn: { symbol: 'Zn', name: '锌', tier: 'high', waterReactive: false },
  Fe: { symbol: 'Fe', name: '铁', tier: 'medium', waterReactive: false },
  Sn: { symbol: 'Sn', name: '锡', tier: 'medium', waterReactive: false },
  Pb: { symbol: 'Pb', name: '铅', tier: 'medium', waterReactive: false },
  H: { symbol: 'H', name: '氢', tier: 'medium', waterReactive: false },
  Cu: { symbol: 'Cu', name: '铜', tier: 'low', waterReactive: false },
  Hg: { symbol: 'Hg', name: '汞', tier: 'low', waterReactive: false },
  Ag: { symbol: 'Ag', name: '银', tier: 'low', waterReactive: false },
  Pt: { symbol: 'Pt', name: '铂', tier: 'low', waterReactive: false },
  Au: { symbol: 'Au', name: '金', tier: 'low', waterReactive: false },
};

export type ContainerKind = 'salt' | 'acid';

export interface ContainerSpec {
  id: string;
  label: string;
  formula: string;
  kind: ContainerKind;
  /** 盐溶液中被置换的金属 */
  targetMetal?: string;
  solutionTone: SolutionTone;
  /** 溶液中的金属离子，用于说明文字 */
  ion?: string;
}

export const CONTAINERS: ContainerSpec[] = [
  {
    id: 'CuSO4',
    label: '硫酸铜溶液',
    formula: 'CuSO₄',
    kind: 'salt',
    targetMetal: 'Cu',
    solutionTone: 'blue',
    ion: 'Cu²⁺',
  },
  {
    id: 'FeSO4',
    label: '硫酸亚铁溶液',
    formula: 'FeSO₄',
    kind: 'salt',
    targetMetal: 'Fe',
    solutionTone: 'green',
    ion: 'Fe²⁺',
  },
  {
    id: 'AgNO3',
    label: '硝酸银溶液',
    formula: 'AgNO₃',
    kind: 'salt',
    targetMetal: 'Ag',
    solutionTone: 'colorless',
    ion: 'Ag⁺',
  },
  {
    id: 'MgSO4',
    label: '硫酸镁溶液',
    formula: 'MgSO₄',
    kind: 'salt',
    targetMetal: 'Mg',
    solutionTone: 'colorless',
    ion: 'Mg²⁺',
  },
  {
    id: 'HCl',
    label: '稀盐酸',
    formula: 'HCl',
    kind: 'acid',
    solutionTone: 'colorless',
  },
  {
    id: 'H2SO4',
    label: '稀硫酸',
    formula: 'H₂SO₄',
    kind: 'acid',
    solutionTone: 'colorless',
  },
];

export interface SaltReaction {
  equation: string;
  solutionToneAfter: SolutionTone;
  depositTone: DepositTone;
}

/** 键为 `金属|盐溶液 id` */
export const SALT_REACTIONS: Record<string, SaltReaction> = {
  'Mg|CuSO4': { equation: 'Mg + CuSO₄ → MgSO₄ + Cu', solutionToneAfter: 'colorless', depositTone: 'red' },
  'Mg|FeSO4': { equation: 'Mg + FeSO₄ → MgSO₄ + Fe', solutionToneAfter: 'colorless', depositTone: 'dark' },
  'Mg|AgNO3': { equation: 'Mg + 2AgNO₃ → Mg(NO₃)₂ + 2Ag', solutionToneAfter: 'colorless', depositTone: 'silver' },
  'Al|CuSO4': { equation: '2Al + 3CuSO₄ → Al₂(SO₄)₃ + 3Cu', solutionToneAfter: 'colorless', depositTone: 'red' },
  'Al|FeSO4': { equation: '2Al + 3FeSO₄ → Al₂(SO₄)₃ + 3Fe', solutionToneAfter: 'colorless', depositTone: 'dark' },
  'Al|AgNO3': { equation: 'Al + 3AgNO₃ → Al(NO₃)₃ + 3Ag', solutionToneAfter: 'colorless', depositTone: 'silver' },
  'Zn|CuSO4': { equation: 'Zn + CuSO₄ → ZnSO₄ + Cu', solutionToneAfter: 'colorless', depositTone: 'red' },
  'Zn|FeSO4': { equation: 'Zn + FeSO₄ → ZnSO₄ + Fe', solutionToneAfter: 'colorless', depositTone: 'dark' },
  'Zn|AgNO3': { equation: 'Zn + 2AgNO₃ → Zn(NO₃)₂ + 2Ag', solutionToneAfter: 'colorless', depositTone: 'silver' },
  'Fe|CuSO4': { equation: 'Fe + CuSO₄ → FeSO₄ + Cu', solutionToneAfter: 'green', depositTone: 'red' },
  'Fe|AgNO3': { equation: 'Fe + 2AgNO₃ → Fe(NO₃)₂ + 2Ag', solutionToneAfter: 'green', depositTone: 'silver' },
  'Cu|AgNO3': { equation: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag', solutionToneAfter: 'blue', depositTone: 'silver' },
};

/** 键为 `金属|酸 id` */
export const ACID_REACTIONS: Record<string, string> = {
  'Mg|HCl': 'Mg + 2HCl → MgCl₂ + H₂↑',
  'Mg|H2SO4': 'Mg + H₂SO₄ → MgSO₄ + H₂↑',
  'Al|HCl': '2Al + 6HCl → 2AlCl₃ + 3H₂↑',
  'Al|H2SO4': '2Al + 3H₂SO₄ → Al₂(SO₄)₃ + 3H₂↑',
  'Zn|HCl': 'Zn + 2HCl → ZnCl₂ + H₂↑',
  'Zn|H2SO4': 'Zn + H₂SO₄ → ZnSO₄ + H₂↑',
  'Fe|HCl': 'Fe + 2HCl → FeCl₂ + H₂↑',
  'Fe|H2SO4': 'Fe + H₂SO₄ → FeSO₄ + H₂↑',
  'Na|HCl': '2Na + 2HCl → 2NaCl + H₂↑',
  'Na|H2SO4': '2Na + H₂SO₄ → Na₂SO₄ + H₂↑',
};

export interface MetalInput {
  metal: string;
  container: string;
}

export interface MetalReaction {
  canReact: boolean;
  reason: string;
  equation: string | null;
  phenomenon: Phenomenon;
  waterWarning: boolean;
  metalIndex: number;
  targetIndex: number;
  /** 被置换（或作为参照）的金属符号，酸反应时为 H */
  targetSymbol: string;
  solutionToneAfter: SolutionTone;
  depositTone: DepositTone | null;
}

export const SELECTABLE_METALS = ['Na', 'Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag'];

export const DEFAULT_METAL_INPUT: MetalInput = { metal: 'Fe', container: 'CuSO4' };

export const PHENOMENON_LABELS: Record<Phenomenon, string> = {
  deposit: '金属表面析出固体，溶液颜色变浅',
  bubble: '金属表面产生气泡',
  none: '无明显现象',
};

export function getMetal(symbol: string): MetalSpec {
  return METALS[symbol] ?? METALS.Fe;
}

export function getContainer(id: string): ContainerSpec {
  return CONTAINERS.find((item) => item.id === id) ?? CONTAINERS[0];
}

export function metalIndex(symbol: string): number {
  return ACTIVITY_ORDER.indexOf(symbol as (typeof ACTIVITY_ORDER)[number]);
}

export function evaluateReaction(input: MetalInput): MetalReaction {
  const metal = getMetal(input.metal);
  const container = getContainer(input.container);
  const i = metalIndex(metal.symbol);
  const solutionToneAfter = container.solutionTone;

  if (container.kind === 'acid') {
    const targetSymbol = 'H';
    const canReact = i < HYDROGEN_INDEX;
    const waterWarning = metal.waterReactive;
    if (!canReact) {
      return {
        canReact: false,
        reason: `${metal.symbol}（${metal.name}）排在氢之后，不能置换出${container.label}中的氢`,
        equation: null,
        phenomenon: 'none',
        waterWarning: false,
        metalIndex: i,
        targetIndex: HYDROGEN_INDEX,
        targetSymbol,
        solutionToneAfter,
        depositTone: null,
      };
    }
    return {
      canReact: true,
      reason: waterWarning
        ? `${metal.symbol}（${metal.name}）会先与水剧烈反应，不宜直接按常规置换理解`
        : `${metal.symbol}（${metal.name}）排在氢之前，能置换出${container.label}中的氢`,
      equation: ACID_REACTIONS[`${metal.symbol}|${container.id}`] ?? null,
      phenomenon: 'bubble',
      waterWarning,
      metalIndex: i,
      targetIndex: HYDROGEN_INDEX,
      targetSymbol,
      solutionToneAfter,
      depositTone: null,
    };
  }

  const targetSymbol = container.targetMetal ?? '';
  const j = metalIndex(targetSymbol);
  const reaction = SALT_REACTIONS[`${metal.symbol}|${container.id}`];

  if (metal.waterReactive) {
    return {
      canReact: false,
      reason: `${metal.symbol}（${metal.name}）会先与水剧烈反应，不能把 ${targetSymbol} 从其盐溶液中置换出来`,
      equation: null,
      phenomenon: 'none',
      waterWarning: true,
      metalIndex: i,
      targetIndex: j,
      targetSymbol,
      solutionToneAfter,
      depositTone: null,
    };
  }

  if (metal.symbol === targetSymbol) {
    return {
      canReact: false,
      reason: `所选金属就是盐中的金属，同种金属之间不发生置换`,
      equation: null,
      phenomenon: 'none',
      waterWarning: false,
      metalIndex: i,
      targetIndex: j,
      targetSymbol,
      solutionToneAfter,
      depositTone: null,
    };
  }

  if (!reaction || i > j) {
    return {
      canReact: false,
      reason: `${metal.symbol}（${metal.name}）排在 ${targetSymbol} 之后，活动性更弱，无法把 ${targetSymbol} 从其盐溶液中置换出来`,
      equation: null,
      phenomenon: 'none',
      waterWarning: false,
      metalIndex: i,
      targetIndex: j,
      targetSymbol,
      solutionToneAfter,
      depositTone: null,
    };
  }

  return {
    canReact: true,
    reason: `${metal.symbol}（${metal.name}）排在 ${targetSymbol} 之前，活动性更强，能把 ${targetSymbol} 从其盐溶液中置换出来`,
    equation: reaction.equation,
    phenomenon: 'deposit',
    waterWarning: false,
    metalIndex: i,
    targetIndex: j,
    targetSymbol,
    solutionToneAfter: reaction.solutionToneAfter,
    depositTone: reaction.depositTone,
  };
}

export interface MetalPreset {
  id: string;
  label: string;
  input: MetalInput;
}

export const METAL_PRESETS: MetalPreset[] = [
  { id: 'iron-copper', label: '铁 + 硫酸铜', input: { metal: 'Fe', container: 'CuSO4' } },
  { id: 'zinc-acid', label: '锌 + 稀盐酸', input: { metal: 'Zn', container: 'HCl' } },
  { id: 'copper-acid', label: '铜 + 稀盐酸', input: { metal: 'Cu', container: 'HCl' } },
  { id: 'sodium-acid', label: '钠 + 稀盐酸', input: { metal: 'Na', container: 'HCl' } },
];