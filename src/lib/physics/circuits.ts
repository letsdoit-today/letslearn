export type CircuitMode = 'series' | 'parallel';

export interface CircuitInput {
  mode: CircuitMode;
  voltage: number;
  r1: number;
  r2: number;
}

export interface CircuitSolution {
  mode: CircuitMode;
  voltage: number;
  r1: number;
  r2: number;
  equivalentResistance: number;
  totalCurrent: number;
  branchCurrents: [number, number];
  branchVoltages: [number, number];
}

export interface CircuitPreset {
  id: string;
  label: string;
  input: CircuitInput;
}

export const VOLTAGE_MIN = 3;
export const VOLTAGE_MAX = 12;
export const VOLTAGE_STEP = 0.5;

export const RESISTANCE_MIN = 5;
export const RESISTANCE_MAX = 30;
export const RESISTANCE_STEP = 1;

export const DEFAULT_CIRCUIT_INPUT: CircuitInput = {
  mode: 'series',
  voltage: 6,
  r1: 10,
  r2: 10,
};

export const CIRCUIT_PRESETS: CircuitPreset[] = [
  { id: 'series-equal', label: '等阻串联', input: { mode: 'series', voltage: 6, r1: 10, r2: 10 } },
  { id: 'parallel-equal', label: '等阻并联', input: { mode: 'parallel', voltage: 6, r1: 10, r2: 10 } },
  { id: 'series-unequal', label: '悬殊串联', input: { mode: 'series', voltage: 12, r1: 5, r2: 25 } },
  {
    id: 'parallel-unequal',
    label: '悬殊并联',
    input: { mode: 'parallel', voltage: 12, r1: 5, r2: 25 },
  },
];

export const MODE_LABELS: Record<CircuitMode, string> = {
  series: '串联',
  parallel: '并联',
};

export function solveCircuit(input: CircuitInput): CircuitSolution {
  const { mode, voltage, r1, r2 } = input;

  if (mode === 'series') {
    const equivalentResistance = r1 + r2;
    const current = voltage / equivalentResistance;
    return {
      mode,
      voltage,
      r1,
      r2,
      equivalentResistance,
      totalCurrent: current,
      branchCurrents: [current, current],
      branchVoltages: [current * r1, current * r2],
    };
  }

  const equivalentResistance = (r1 * r2) / (r1 + r2);
  const i1 = voltage / r1;
  const i2 = voltage / r2;
  return {
    mode,
    voltage,
    r1,
    r2,
    equivalentResistance,
    totalCurrent: i1 + i2,
    branchCurrents: [i1, i2],
    branchVoltages: [voltage, voltage],
  };
}

export function formatResistance(value: number): string {
  return `${value.toFixed(1)} Ω`;
}

export function formatCurrent(value: number): string {
  return `${value.toFixed(2)} A`;
}

export function formatVoltage(value: number): string {
  return `${value.toFixed(1)} V`;
}