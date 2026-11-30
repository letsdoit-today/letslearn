export type ConductorMode = 'fixed' | 'bulb';

export interface OhmInput {
  mode: ConductorMode;
  voltage: number;
  resistance: number;
}

export interface OhmSolution {
  mode: ConductorMode;
  voltage: number;
  resistance: number;
  current: number;
  measuredResistance: number;
}

export interface OhmPreset {
  id: string;
  label: string;
  input: OhmInput;
}

export interface OhmMeasurement {
  voltage: number;
  current: number;
  resistance: number;
}

export const OHM_VOLTAGE_MIN = 0;
export const OHM_VOLTAGE_MAX = 12;
export const OHM_VOLTAGE_STEP = 0.5;

export const OHM_RESISTANCE_MIN = 5;
export const OHM_RESISTANCE_MAX = 30;
export const OHM_RESISTANCE_STEP = 1;

export const BULB_R0 = 10;
export const BULB_K = 0.6;
export const BULB_U0 = 6;

export const OHM_MEASURE_VOLTAGES = [2, 4, 6];

export const OHM_MODE_LABELS: Record<ConductorMode, string> = {
  fixed: '定值电阻',
  bulb: '小灯泡',
};

export const DEFAULT_OHM_INPUT: OhmInput = {
  mode: 'fixed',
  voltage: 6,
  resistance: 10,
};

export const OHM_PRESETS: OhmPreset[] = [
  { id: 'low', label: '低电压点', input: { mode: 'fixed', voltage: 2, resistance: 10 } },
  { id: 'rated', label: '额定附近', input: { mode: 'fixed', voltage: 6, resistance: 10 } },
  { id: 'high', label: '较高电压', input: { mode: 'fixed', voltage: 10, resistance: 10 } },
  { id: 'bulb', label: '小灯泡工作点', input: { mode: 'bulb', voltage: 6, resistance: 10 } },
];

export function bulbResistance(voltage: number): number {
  const ratio = voltage / BULB_U0;
  return BULB_R0 * (1 + BULB_K * ratio * ratio);
}

export function effectiveResistance(input: OhmInput): number {
  return input.mode === 'fixed' ? input.resistance : bulbResistance(input.voltage);
}

export function currentAtVoltage(
  mode: ConductorMode,
  voltage: number,
  resistance: number,
): number {
  if (mode === 'fixed') {
    return voltage / resistance;
  }
  return voltage / bulbResistance(voltage);
}

export function solveOhm(input: OhmInput): OhmSolution {
  const resistance = effectiveResistance(input);
  const current = input.voltage / resistance;
  return {
    mode: input.mode,
    voltage: input.voltage,
    resistance,
    current,
    measuredResistance: current > 0 ? input.voltage / current : resistance,
  };
}

export function ohmMeasurements(input: OhmInput): OhmMeasurement[] {
  return OHM_MEASURE_VOLTAGES.map((voltage) => {
    const resistance = effectiveResistance({ ...input, voltage });
    const current = voltage / resistance;
    return { voltage, current, resistance };
  });
}

export function averageMeasuredResistance(input: OhmInput): number {
  const rows = ohmMeasurements(input);
  return rows.reduce((sum, row) => sum + row.resistance, 0) / rows.length;
}