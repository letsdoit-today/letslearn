import { formatPower } from './power';

export type HouseholdScenario =
  | 'normal'
  | 'overload'
  | 'short'
  | 'leak'
  | 'touchSingle'
  | 'touchDouble';

export type WiringMode = 'correct' | 'switchOnNeutral' | 'reversedSocket';

export type ProtectionStatus =
  | 'normal'
  | 'overload'
  | 'short'
  | 'leak'
  | 'leakDanger'
  | 'touch';

export interface HouseholdAppliance {
  id: string;
  label: string;
  power: number;
}

export interface HouseholdInput {
  scenario: HouseholdScenario;
  appliances: Record<string, boolean>;
  grounded: boolean;
  wiring: WiringMode;
}

export interface HouseholdSolution {
  totalPower: number;
  totalCurrent: number;
  breakerClosed: boolean;
  leakProtectorClosed: boolean;
  powered: boolean;
  liveShell: boolean;
  bodyCurrent: number;
  status: ProtectionStatus;
  statusLabel: string;
  warnings: string[];
}

export const MAINS_VOLTAGE = 220;
export const BREAKER_RATED_CURRENT = 10;
export const BREAKER_RATED_POWER = MAINS_VOLTAGE * BREAKER_RATED_CURRENT;
export const SHORT_CIRCUIT_CURRENT = 440;
export const BODY_RESISTANCE_SINGLE = 2000;
export const BODY_RESISTANCE_DOUBLE = 1000;

export const HOUSEHOLD_APPLIANCES: HouseholdAppliance[] = [
  { id: 'light', label: '照明灯', power: 60 },
  { id: 'tv', label: '电视', power: 100 },
  { id: 'kettle', label: '电热水壶', power: 1000 },
  { id: 'ac', label: '空调', power: 1200 },
];

export const SCENARIO_LABELS: Record<HouseholdScenario, string> = {
  normal: '正常',
  overload: '过载',
  short: '短路',
  leak: '漏电',
  touchSingle: '单线触电',
  touchDouble: '双线触电',
};

export const WIRING_LABELS: Record<WiringMode, string> = {
  correct: '规范接线',
  switchOnNeutral: '开关接零线',
  reversedSocket: '插座火零反接',
};

export const DEFAULT_HOUSEHOLD_INPUT: HouseholdInput = {
  scenario: 'normal',
  appliances: { light: true, tv: false, kettle: false, ac: false },
  grounded: true,
  wiring: 'correct',
};

export const ALL_ON_APPLIANCES: Record<string, boolean> = {
  light: true,
  tv: true,
  kettle: true,
  ac: true,
};

export function totalAppliancePower(appliances: Record<string, boolean>): number {
  return HOUSEHOLD_APPLIANCES.reduce(
    (sum, item) => (appliances[item.id] ? sum + item.power : sum),
    0,
  );
}

export function solveHousehold(input: HouseholdInput): HouseholdSolution {
  const loadPower = totalAppliancePower(input.appliances);
  const shorted = input.scenario === 'short';
  const leak = input.scenario === 'leak';
  const touching = input.scenario === 'touchSingle' || input.scenario === 'touchDouble';

  const totalCurrent = shorted ? SHORT_CIRCUIT_CURRENT : loadPower / MAINS_VOLTAGE;
  const totalPower = loadPower;

  const overloaded = loadPower > BREAKER_RATED_POWER;
  const breakerClosed = !shorted && !overloaded;
  const leakProtectorClosed = !(leak && input.grounded);
  const powered = breakerClosed && leakProtectorClosed;

  const bodyCurrent = !powered
    ? 0
    : input.scenario === 'touchSingle'
      ? MAINS_VOLTAGE / BODY_RESISTANCE_SINGLE
      : input.scenario === 'touchDouble'
        ? MAINS_VOLTAGE / BODY_RESISTANCE_DOUBLE
        : 0;

  const liveShell = (leak && !input.grounded) || (input.wiring === 'reversedSocket' && powered);

  let status: ProtectionStatus = 'normal';
  if (shorted) status = 'short';
  else if (overloaded) status = 'overload';
  else if (leak && input.grounded) status = 'leak';
  else if (leak && !input.grounded) status = 'leakDanger';
  else if (touching) status = 'touch';

  const statusLabel = {
    normal: '正常供电',
    overload: '过载跳闸',
    short: '短路跳闸',
    leak: '漏电保护动作',
    leakDanger: '漏电未保护',
    touch: '触电危险',
  }[status];

  const warnings: string[] = [];
  if (shorted) warnings.push('火线与零线直接相连，短路电流远大于额定值，空气开关立即断开。');
  if (overloaded) {
    warnings.push(
      `总功率 ${formatPower(loadPower)} 超过空气开关额定功率 ${formatPower(BREAKER_RATED_POWER)}，已跳闸，需减少用电器后合闸。`,
    );
  }
  if (leak && input.grounded) warnings.push('火线与外壳漏电并经接地线形成回路，漏电保护器动作切断电路。');
  if (leak && !input.grounded) warnings.push('接地线缺失，漏电保护器不动作，用电器外壳带电，接触即有触电危险。');
  if (input.wiring === 'switchOnNeutral') {
    warnings.push('开关接在零线上，断开后灯座仍与火线相连，检修时可能触电。');
  }
  if (input.wiring === 'reversedSocket') warnings.push('插座火线与零线反接，用电器外壳可能带电。');
  if (input.scenario === 'touchSingle') warnings.push('人体同时接触火线与大地，电流经人体流入大地。');
  if (input.scenario === 'touchDouble') warnings.push('人体同时接触火线与零线，电流经人体形成回路。');

  return {
    totalPower,
    totalCurrent,
    breakerClosed,
    leakProtectorClosed,
    powered,
    liveShell,
    bodyCurrent,
    status,
    statusLabel,
    warnings,
  };
}

export function formatHouseholdCurrent(ampere: number): string {
  if (ampere >= 1) return `${ampere.toFixed(2)} A`;
  return `${(ampere * 1000).toFixed(0)} mA`;
}

export function formatHouseholdPower(watt: number): string {
  if (watt >= 1000) return `${(watt / 1000).toFixed(2)} kW`;
  return `${watt.toFixed(0)} W`;
}