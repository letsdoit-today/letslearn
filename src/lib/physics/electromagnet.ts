export interface ElectromagnetInput {
  current: number;
  turns: number;
  hasCore: boolean;
  direction: 1 | -1;
}

export interface ElectromagnetSolution {
  current: number;
  turns: number;
  hasCore: boolean;
  direction: 1 | -1;
  rawStrength: number;
  relative: number;
  fieldLevel: number;
  fieldLines: number;
  clips: number;
  poleLeft: 'N' | 'S';
  poleRight: 'N' | 'S';
  powered: boolean;
}

export const EM_CURRENT_MIN = 0;
export const EM_CURRENT_MAX = 2;
export const EM_CURRENT_STEP = 0.1;
export const EM_TURNS_MIN = 100;
export const EM_TURNS_MAX = 800;
export const EM_TURNS_STEP = 50;
export const CORE_FACTOR = 6;

export const EM_MAX_RAW_STRENGTH = EM_CURRENT_MAX * EM_TURNS_MAX * CORE_FACTOR;

export const DEFAULT_ELECTROMAGNET_INPUT: ElectromagnetInput = {
  current: 0.6,
  turns: 300,
  hasCore: false,
  direction: 1,
};

export const EM_PRESETS: { id: string; label: string; input: ElectromagnetInput }[] = [
  { id: 'weak', label: '弱磁性', input: { current: 0.2, turns: 150, hasCore: false, direction: 1 } },
  { id: 'medium', label: '中磁性', input: { current: 1.0, turns: 400, hasCore: false, direction: 1 } },
  {
    id: 'strong',
    label: '强磁性（含铁芯）',
    input: { current: 1.8, turns: 700, hasCore: true, direction: 1 },
  },
  { id: 'reverse', label: '反向电流', input: { current: 1.2, turns: 600, hasCore: true, direction: -1 } },
];

export function solveElectromagnet(input: ElectromagnetInput): ElectromagnetSolution {
  const rawStrength = input.current * input.turns * (input.hasCore ? CORE_FACTOR : 1);
  const relative = rawStrength / EM_MAX_RAW_STRENGTH;
  const fieldLevel = Math.log10(1 + rawStrength) / Math.log10(1 + EM_MAX_RAW_STRENGTH);
  const powered = rawStrength > 0;
  const fieldLines = powered ? Math.min(6, Math.max(1, Math.round(fieldLevel * 6))) : 0;
  const clips = fieldLines;

  const poleRight: 'N' | 'S' = input.direction > 0 ? 'N' : 'S';
  const poleLeft: 'N' | 'S' = poleRight === 'N' ? 'S' : 'N';

  return {
    current: input.current,
    turns: input.turns,
    hasCore: input.hasCore,
    direction: input.direction,
    rawStrength,
    relative,
    fieldLevel,
    fieldLines,
    clips,
    poleLeft,
    poleRight,
    powered,
  };
}

export function formatRelativeStrength(relative: number): string {
  return `${(relative * 100).toFixed(1)}%`;
}

export function formatPole(direction: 1 | -1): string {
  return direction > 0 ? 'N 极在右端' : 'N 极在左端';
}