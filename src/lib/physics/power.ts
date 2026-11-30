export interface Appliance {
  id: string;
  label: string;
  ratedVoltage: number;
  ratedPower: number;
}

export interface PowerInput {
  applianceId: string;
  voltage: number;
  hours: number;
}

export interface PowerSolution {
  appliance: Appliance;
  voltage: number;
  resistance: number;
  current: number;
  actualPower: number;
  ratedPower: number;
  ratedVoltage: number;
  powerByUI: number;
  powerByI2R: number;
  powerByU2R: number;
  ratio: number;
  heatJ: number;
  heatKwh: number;
  overVoltage: boolean;
}

export interface PowerPreset {
  id: string;
  label: string;
  input: PowerInput;
}

export const APPLIANCES: Appliance[] = [
  { id: 'incandescent', label: '白炽灯', ratedVoltage: 220, ratedPower: 100 },
  { id: 'rice-cooker', label: '电饭锅', ratedVoltage: 220, ratedPower: 1000 },
  { id: 'fan', label: '电风扇', ratedVoltage: 220, ratedPower: 60 },
];

export const POWER_VOLTAGE_MIN = 110;
export const POWER_VOLTAGE_MAX = 250;
export const POWER_VOLTAGE_STEP = 1;

export const POWER_HOURS_MIN = 0;
export const POWER_HOURS_MAX = 10;
export const POWER_HOURS_STEP = 0.5;

export const DEFAULT_POWER_INPUT: PowerInput = {
  applianceId: 'incandescent',
  voltage: 220,
  hours: 1,
};

export const POWER_PRESETS: PowerPreset[] = [
  { id: 'rated', label: '额定工作', input: { applianceId: 'incandescent', voltage: 220, hours: 1 } },
  { id: 'under', label: '欠压工作', input: { applianceId: 'incandescent', voltage: 176, hours: 1 } },
  { id: 'over', label: '过压工作', input: { applianceId: 'incandescent', voltage: 242, hours: 1 } },
  { id: 'long', label: '长时间工作', input: { applianceId: 'rice-cooker', voltage: 220, hours: 5 } },
];

export const OVERVOLTAGE_RATIO = 1.1;

export function getAppliance(id: string): Appliance {
  return APPLIANCES.find((item) => item.id === id) ?? APPLIANCES[0];
}

export function applianceResistance(appliance: Appliance): number {
  return (appliance.ratedVoltage * appliance.ratedVoltage) / appliance.ratedPower;
}

export function solvePower(input: PowerInput): PowerSolution {
  const appliance = getAppliance(input.applianceId);
  const resistance = applianceResistance(appliance);
  const current = input.voltage / resistance;
  const powerByUI = input.voltage * current;
  const powerByI2R = current * current * resistance;
  const powerByU2R = (input.voltage * input.voltage) / resistance;
  const actualPower = powerByU2R;
  const ratio = actualPower / appliance.ratedPower;
  const seconds = input.hours * 3600;
  const heatJ = actualPower * seconds;
  const heatKwh = heatJ / 3.6e6;

  return {
    appliance,
    voltage: input.voltage,
    resistance,
    current,
    actualPower,
    ratedPower: appliance.ratedPower,
    ratedVoltage: appliance.ratedVoltage,
    powerByUI,
    powerByI2R,
    powerByU2R,
    ratio,
    heatJ,
    heatKwh,
    overVoltage: ratio > OVERVOLTAGE_RATIO,
  };
}

export function formatPower(watt: number): string {
  if (watt >= 1000) return `${(watt / 1000).toFixed(2)} kW`;
  return `${watt.toFixed(1)} W`;
}

export function formatEnergyJoule(joule: number): string {
  if (joule >= 1e6) return `${(joule / 1e6).toFixed(2)} × 10⁶ J`;
  if (joule >= 1e4) return `${(joule / 1e3).toFixed(1)} kJ`;
  return `${joule.toFixed(0)} J`;
}

export function formatEnergyKwh(kwh: number): string {
  return `${kwh.toFixed(2)} kW·h`;
}