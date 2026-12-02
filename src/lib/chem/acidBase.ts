/**
 * 酸碱中和与 pH 内核
 *
 * 只按强酸强碱的物质的量计算 pH，不做弱酸弱碱的电离平衡。
 * 烧杯内固定 20 mL 的酸（或碱），逐滴加入同浓度的碱（或酸），
 * 因此恰好中和的加入体积恒为 20 mL。
 */

export type TitrationDirection = 'acid-to-base' | 'base-to-acid';

export type IndicatorId = 'phenolphthalein' | 'litmus';

export type Acidity = 'acidic' | 'neutral' | 'alkaline';

export interface TitrationInput {
  direction: TitrationDirection;
  /** 已加入体积（mL） */
  volume: number;
  /** 酸与碱的浓度（mol/L），两者相同 */
  concentration: number;
  indicator: IndicatorId;
}

export interface TitrationState {
  ph: number;
  acidity: Acidity;
  /** 已加入的物质的量（mmol） */
  addedAmount: number;
  /** 烧杯内液体总体积（mL） */
  totalVolume: number;
}

export type IndicatorTone = 'colorless' | 'red' | 'purple' | 'blue';

export interface IndicatorAppearance {
  tone: IndicatorTone;
  /** 指示剂当前颜色名称 */
  colorName: string;
  /** 变色说明 */
  note: string;
}

/** 烧杯内起始液体的体积（mL） */
export const TITRAND_VOLUME = 20;

/** 加入体积上限（mL） */
export const V_MAX = 40;

/** 恰好中和所需的加入体积（mL），因两侧浓度相同而恒定 */
export const EQUIV_VOLUME = 20;

export const PH_MIN = 0;
export const PH_MAX = 14;

export const VOLUME_STEP = 0.5;

/** 可选浓度（mol/L） */
export const CONCENTRATIONS = [0.05, 0.1, 0.2];

export const DIRECTION_LABELS: Record<TitrationDirection, string> = {
  'acid-to-base': '向酸中加碱',
  'base-to-acid': '向碱中加酸',
};

export const INDICATOR_LABELS: Record<IndicatorId, string> = {
  phenolphthalein: '酚酞',
  litmus: '石蕊',
};

export const ACIDITY_LABELS: Record<Acidity, string> = {
  acidic: '酸性',
  neutral: '中性',
  alkaline: '碱性',
};

export const DEFAULT_TITRATION_INPUT: TitrationInput = {
  direction: 'acid-to-base',
  volume: 0,
  concentration: 0.1,
  indicator: 'phenolphthalein',
};

const log10 = (value: number) => Math.log10(value);

export function acidityOf(ph: number): Acidity {
  if (Math.abs(ph - 7) < 0.05) return 'neutral';
  return ph < 7 ? 'acidic' : 'alkaline';
}

/**
 * 按加入体积求 pH。
 *
 * 以 mmol 计：n(酸) = c × 20，n(碱) = c × V，总体积 = 20 + V。
 * 加入量不足时由剩余的酸决定 pH，过量时由过量的碱决定 pH。
 */
export function computePh(volume: number, direction: TitrationDirection, concentration: number): number {
  const v = Math.max(0, Math.min(V_MAX, volume));
  const c = concentration;
  const totalVolume = TITRAND_VOLUME + v;
  const titrandAmount = c * TITRAND_VOLUME;
  const titrantAmount = c * v;

  const diff = titrantAmount - titrandAmount;
  const ph = (() => {
    if (Math.abs(diff) < 1e-9) return 7;
    if (diff < 0) {
      const h = Math.max(1e-12, -diff / totalVolume);
      return -log10(h);
    }
    const oh = Math.max(1e-12, diff / totalVolume);
    return 14 + log10(oh);
  })();

  const clamped = Math.max(PH_MIN, Math.min(PH_MAX, ph));
  return direction === 'acid-to-base' ? clamped : PH_MAX - clamped;
}

export function solveTitration(input: TitrationInput): TitrationState {
  const ph = computePh(input.volume, input.direction, input.concentration);
  return {
    ph,
    acidity: acidityOf(ph),
    addedAmount: input.concentration * input.volume,
    totalVolume: TITRAND_VOLUME + input.volume,
  };
}

/** 曲线采样：从 0 到当前体积取 count 个点 */
export function curvePoints(
  volume: number,
  direction: TitrationDirection,
  concentration: number,
  count = 48,
): { v: number; ph: number }[] {
  if (volume <= 0) return [{ v: 0, ph: computePh(0, direction, concentration) }];
  return Array.from({ length: count + 1 }, (_, index) => {
    const v = (volume * index) / count;
    return { v, ph: computePh(v, direction, concentration) };
  });
}

/** 指示剂在给定 pH 下的颜色与说明 */
export function indicatorAppearance(ph: number, indicator: IndicatorId): IndicatorAppearance {
  if (indicator === 'phenolphthalein') {
    if (ph < 8.2) {
      return { tone: 'colorless', colorName: '无色', note: '酚酞在 pH < 8.2 时无色' };
    }
    return { tone: 'red', colorName: '红色', note: '酚酞在 pH ≥ 8.2 时变红' };
  }
  if (ph < 6.5) return { tone: 'red', colorName: '红色', note: '石蕊在 pH < 6.5 时呈红色' };
  if (ph <= 7.5) return { tone: 'purple', colorName: '紫色', note: '石蕊在 pH 接近 7 时呈紫色' };
  return { tone: 'blue', colorName: '蓝色', note: '石蕊在 pH > 7.5 时呈蓝色' };
}

export function formatPh(ph: number): string {
  return ph.toFixed(1);
}

export interface TitrationPreset {
  id: string;
  label: string;
  input: TitrationInput;
}

export const TITRATION_PRESETS: TitrationPreset[] = [
  {
    id: 'acid-start',
    label: '强酸起点',
    input: { direction: 'acid-to-base', volume: 0, concentration: 0.1, indicator: 'phenolphthalein' },
  },
  {
    id: 'equivalence',
    label: '恰好中和',
    input: { direction: 'acid-to-base', volume: 20, concentration: 0.1, indicator: 'phenolphthalein' },
  },
  {
    id: 'excess-base',
    label: '过量碱',
    input: { direction: 'acid-to-base', volume: 36, concentration: 0.1, indicator: 'phenolphthalein' },
  },
  {
    id: 'base-to-acid',
    label: '碱中加酸',
    input: { direction: 'base-to-acid', volume: 24, concentration: 0.1, indicator: 'litmus' },
  },
];