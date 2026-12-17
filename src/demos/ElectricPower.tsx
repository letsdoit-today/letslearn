import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Circle, Line, Rect, Text } from '@svgdotjs/svg.js';
import { useSEO } from '@/hooks/useSEO';
import { useSVGScene } from '@/hooks/useSVGScene';
import { Button } from '@/components/ui/button';
import { DemoPage, SimulationCanvas, DemoSidebar } from '@/components/demo/DemoPage';
import { OperationHint } from '@/components/demo/OperationHint';
import { CanvasLegend } from '@/components/demo/CanvasLegend';
import { DemoMain } from '@/components/demo/DemoMain';
import { KpiBar, type KpiItem } from '@/components/demo/KpiBar';
import { ParamSlider } from '@/components/demo/ParamSlider';
import { PrincipleCard } from '@/components/demo/PrincipleCard';
import { buildDemoSEO, getDemoBySlug } from '@/lib/Meta';
import { palette } from '@/lib/palette';
import { formatCurrent } from '@/lib/physics/circuits';
import {
  APPLIANCES,
  DEFAULT_POWER_INPUT,
  POWER_HOURS_MAX,
  POWER_HOURS_MIN,
  POWER_HOURS_STEP,
  POWER_PRESETS,
  POWER_VOLTAGE_MAX,
  POWER_VOLTAGE_MIN,
  POWER_VOLTAGE_STEP,
  formatEnergyJoule,
  formatEnergyKwh,
  formatPower,
  getAppliance,
  solvePower,
  type PowerInput,
} from '@/lib/physics/power';

const SLUG = 'electric-power';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const LOOP_LEFT = 100;
const LOOP_RIGHT = 340;
const LOOP_TOP = 110;
const LOOP_BOTTOM = 390;

const METER_CENTER_X = 220;
const METER_CENTER_Y = LOOP_TOP;
const METER_W = 150;
const METER_H = 90;
const DISK_X = METER_CENTER_X - 38;
const DISK_Y = METER_CENTER_Y + 6;

const APPLIANCE_CENTER_X = LOOP_RIGHT;
const APPLIANCE_CENTER_Y = 250;
const APPLIANCE_W = 110;
const APPLIANCE_H = 100;

const BAR_X = 470;
const BAR_MAX_W = 270;
const P_BAR_Y = 150;
const Q_BAR_Y = 240;
const BAR_H = 24;
const Q_MAX_KWH = 10;

interface SceneRefs {
  glow: Circle;
  needle: Line;
  meterReading: Text;
  applianceLabel: Text;
  pBar: Rect;
  pRatedMark: Line;
  pValue: Text;
  qBar: Rect;
  qValue: Text;
  qJoule: Text;
  wireCurrent: Text;
}

const ElectricPower: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneRefs | null>(null);

  const [input, setInput] = useState<PowerInput>(DEFAULT_POWER_INPUT);
  const inputRef = useRef<PowerInput>(DEFAULT_POWER_INPUT);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;
    const current = inputRef.current;
    const solution = solvePower(current);

    const brightness = Math.max(0, Math.min(1.6, solution.ratio));
    ctx.glow.radius(34 + brightness * 46).attr({ opacity: 0.12 + brightness * 0.3 });

    const angle = (-120 + Math.min(1.6, brightness) / 1.6 * 240) * (Math.PI / 180);
    ctx.needle.attr({
      x1: DISK_X,
      y1: DISK_Y,
      x2: DISK_X + Math.cos(angle) * 13,
      y2: DISK_Y + Math.sin(angle) * 13,
    });
    ctx.meterReading.text(formatEnergyKwh(solution.heatKwh));
    ctx.applianceLabel.text(solution.appliance.label);

    const maxPower = Math.max(solution.ratedPower, solution.actualPower, 1);
    const pWidth = (solution.actualPower / maxPower) * BAR_MAX_W;
    ctx.pBar.width(Math.max(2, pWidth));
    const ratedX = BAR_X + (solution.ratedPower / maxPower) * BAR_MAX_W;
    ctx.pRatedMark.attr({
      x1: ratedX,
      y1: P_BAR_Y - 6,
      x2: ratedX,
      y2: P_BAR_Y + BAR_H + 6,
    });
    ctx.pValue.text(`P实 = ${formatPower(solution.actualPower)}`);

    const qWidth = (Math.min(solution.heatKwh, Q_MAX_KWH) / Q_MAX_KWH) * BAR_MAX_W;
    ctx.qBar.width(Math.max(0.5, qWidth));
    ctx.qValue.text(`Q = ${formatEnergyKwh(solution.heatKwh)}`);
    ctx.qJoule.text(`= ${formatEnergyJoule(solution.heatJ)}`);

    ctx.wireCurrent.text(`I = ${formatCurrent(solution.current)}`);
  }, []);

  useSVGScene(svgRef, (s) => {
    const wire = (x1: number, y1: number, x2: number, y2: number) =>
      s.line(x1, y1, x2, y2).stroke({ color: palette.circuitWire, width: 3, linecap: 'round' });

    wire(LOOP_LEFT, LOOP_BOTTOM, LOOP_LEFT, LOOP_TOP);
    wire(LOOP_LEFT, LOOP_TOP, LOOP_RIGHT, LOOP_TOP);
    wire(LOOP_RIGHT, LOOP_TOP, LOOP_RIGHT, LOOP_BOTTOM);
    wire(LOOP_RIGHT, LOOP_BOTTOM, LOOP_LEFT, LOOP_BOTTOM);

    const batteryY = (LOOP_TOP + LOOP_BOTTOM) / 2;
    s.line(LOOP_LEFT - 20, batteryY - 9, LOOP_LEFT + 20, batteryY - 9).stroke({
      color: palette.circuitSource,
      width: 3,
      linecap: 'round',
    });
    s.line(LOOP_LEFT - 10, batteryY + 9, LOOP_LEFT + 10, batteryY + 9).stroke({
      color: palette.circuitSource,
      width: 3,
      linecap: 'round',
    });
    s.text('U')
      .attr({
        x: LOOP_LEFT - 34,
        y: batteryY,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '14px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitSource);

    const meterGroup = s.group();
    meterGroup
      .rect(METER_W, METER_H)
      .center(METER_CENTER_X, METER_CENTER_Y)
      .radius(8)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitGround, 'stroke-width': 2 });
    meterGroup
      .text('电能表')
      .attr({
        x: METER_CENTER_X,
        y: METER_CENTER_Y - 26,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);
    meterGroup
      .circle(30)
      .center(METER_CENTER_X - 38, METER_CENTER_Y + 6)
      .attr({ fill: '#ffffff', stroke: palette.circuitGround, 'stroke-width': 1.5 });
    const needle = meterGroup
      .line(METER_CENTER_X - 38, METER_CENTER_Y + 6, METER_CENTER_X - 38, METER_CENTER_Y + 6)
      .stroke({ color: palette.circuitPower, width: 2.5, linecap: 'round' });
    const meterReading = meterGroup
      .text('')
      .attr({
        x: METER_CENTER_X + 22,
        y: METER_CENTER_Y + 12,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '14px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);
    meterGroup
      .text('kW·h')
      .attr({
        x: METER_CENTER_X + 22,
        y: METER_CENTER_Y + 32,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.canvasText);

    const glow = s
      .circle(80)
      .center(APPLIANCE_CENTER_X, APPLIANCE_CENTER_Y)
      .attr({ fill: palette.circuitPower, opacity: 0.2 });
    const applianceGroup = s.group();
    applianceGroup
      .rect(APPLIANCE_W, APPLIANCE_H)
      .center(APPLIANCE_CENTER_X, APPLIANCE_CENTER_Y)
      .radius(10)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitResistor, 'stroke-width': 2.5 });

    const applianceLabel = s
      .text(getAppliance(inputRef.current.applianceId).label)
      .attr({
        x: APPLIANCE_CENTER_X,
        y: APPLIANCE_CENTER_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '15px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitResistor);
    const wireCurrent = s
      .text('')
      .attr({
        x: LOOP_LEFT + 16,
        y: batteryY + 34,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.current);

    const panel = s.group();
    panel
      .text('功率与热量')
      .attr({
        x: BAR_X,
        y: 74,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    panel
      .text('实际功率 P实')
      .attr({
        x: BAR_X,
        y: P_BAR_Y - 16,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);
    panel
      .rect(BAR_MAX_W, BAR_H)
      .attr({ x: BAR_X, y: P_BAR_Y, fill: palette.canvasBg, stroke: palette.reference, 'stroke-width': 1 });
    const pBar = panel
      .rect(2, BAR_H)
      .attr({ x: BAR_X, y: P_BAR_Y, fill: palette.circuitPower });
    const pRatedMark = panel
      .line(BAR_X, P_BAR_Y - 6, BAR_X, P_BAR_Y + BAR_H + 6)
      .stroke({ color: palette.statusActive, width: 2, dasharray: '4,3' });
    const pValue = panel
      .text('')
      .attr({
        x: BAR_X + BAR_MAX_W,
        y: P_BAR_Y - 16,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitPower);
    panel
      .text('虚线 = 额定功率 P额')
      .attr({
        x: BAR_X + BAR_MAX_W,
        y: P_BAR_Y + BAR_H + 20,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.statusActive);

    panel
      .text('累计热量 Q（上限 10 kW·h）')
      .attr({
        x: BAR_X,
        y: Q_BAR_Y - 16,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);
    panel
      .rect(BAR_MAX_W, BAR_H)
      .attr({ x: BAR_X, y: Q_BAR_Y, fill: palette.canvasBg, stroke: palette.reference, 'stroke-width': 1 });
    const qBar = panel
      .rect(0.5, BAR_H)
      .attr({ x: BAR_X, y: Q_BAR_Y, fill: palette.circuitHeat });
    const qValue = panel
      .text('')
      .attr({
        x: BAR_X + BAR_MAX_W,
        y: Q_BAR_Y - 16,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitHeat);
    const qJoule = panel
      .text('')
      .attr({
        x: BAR_X,
        y: Q_BAR_Y + BAR_H + 20,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);

    panel
      .text('1 kW·h = 1 度电 = 3.6×10⁶ J')
      .attr({
        x: BAR_X,
        y: Q_BAR_Y + BAR_H + 48,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitHeat);

    snapRef.current = {
      glow,
      needle,
      meterReading,
      applianceLabel,
      pBar,
      pRatedMark,
      pValue,
      qBar,
      qValue,
      qJoule,
      wireCurrent,
    };

    draw();
  });

  useEffect(() => {
    draw();
  }, [input, draw]);

  const apply = useCallback((next: PowerInput) => {
    inputRef.current = next;
    setInput(next);
  }, []);

  const handleAppliance = (applianceId: string) => {
    apply({ applianceId, voltage: input.voltage, hours: 0 });
  };

  const solution = solvePower(input);
  const appliance = getAppliance(input.applianceId);

  const stateLabel = solution.overVoltage ? '过压' : solution.ratio >= 0.95 ? '额定' : '欠压';
  const stateTone = solution.overVoltage
    ? 'bg-red-50 text-red-700'
    : solution.ratio >= 0.95
      ? 'bg-emerald-50 text-emerald-700'
      : 'bg-amber-50 text-amber-700';

  const kpiItems: KpiItem[] = [
    { label: '电流 I', value: formatCurrent(solution.current), color: palette.current, hint: 'I = U / R' },
    {
      label: '实际功率 P实',
      value: formatPower(solution.actualPower),
      color: palette.circuitPower,
      hint: `P实 / P额 = ${(solution.ratio * 100).toFixed(0)}%`,
    },
    {
      label: '额定功率 P额',
      value: formatPower(solution.ratedPower),
      color: palette.circuitResistor,
      hint: `${appliance.ratedVoltage} V 下的功率`,
    },
    {
      label: '累计热量 Q',
      value: formatEnergyKwh(solution.heatKwh),
      color: palette.circuitHeat,
      hint: formatEnergyJoule(solution.heatJ),
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="额定与实际功率" variant="slate">
            用电器铭牌上标注额定电压 U额 与额定功率 P额，电阻按 R = U额² / P额 近似为定值；实际功率 P实 = U实² / R，由实际电压决定，不等于额定电压时亮度随之变化。
          </PrincipleCard>
          <PrincipleCard title="电功率三式" variant="slate">
            同一用电器满足 P = UI = I²R = U²/R，三式结果一致；已知电压与电阻时用 U²/R，已知电流与电阻时用 I²R。
          </PrincipleCard>
          <PrincipleCard title="焦耳定律" variant="slate">
            电流通过导体产生的热量 Q = I²R t = P t，与电流的平方、电阻和通电时间成正比；时间加倍热量加倍，电流加倍热量变为四倍。
          </PrincipleCard>
          <PrincipleCard title="电能表与一度电" variant="slate">
            电能表累计记录消耗的电能，读数单位是 kW·h。1 kW·h 就是常说的「一度电」，等于 3.6×10⁶ J，功率越大、通电时间越长，读数增加越快。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          实际功率由实际电压决定，P实 = U实² / R ｜ 电流产生的热量与电流平方、电阻、时间成正比，Q = I²R t
        </>
      }
      extra={
        <div className="rounded-lg border p-4 space-y-3">
          <h2 className="text-lg font-semibold">用电器铭牌与三种算法</h2>
          <p className="text-sm text-muted-foreground">
            当前用电器：{appliance.label}，额定电压 {appliance.ratedVoltage} V，额定功率{' '}
            {formatPower(appliance.ratedPower)}，据此算得电阻 R = U额² / P额 =
            {' '}
            {solution.resistance.toFixed(1)} Ω（按恒定值近似，实际灯丝电阻会随温度变化）。
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">算法</th>
                  <th className="py-2 pr-4 font-medium">代入</th>
                  <th className="py-2 pr-4 font-medium">结果</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 pr-4">P = UI</td>
                  <td className="py-2 pr-4 font-mono">
                    {solution.voltage} V × {solution.current.toFixed(2)} A
                  </td>
                  <td className="py-2 pr-4 font-mono">{formatPower(solution.powerByUI)}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">P = I²R</td>
                  <td className="py-2 pr-4 font-mono">
                    ({solution.current.toFixed(2)} A)² × {solution.resistance.toFixed(1)} Ω
                  </td>
                  <td className="py-2 pr-4 font-mono">{formatPower(solution.powerByI2R)}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">P = U²/R</td>
                  <td className="py-2 pr-4 font-mono">
                    ({solution.voltage} V)² / {solution.resistance.toFixed(1)} Ω
                  </td>
                  <td className="py-2 pr-4 font-mono">{formatPower(solution.powerByU2R)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {solution.overVoltage ? (
            <p className="text-sm font-medium text-red-600">
              实际电压 {solution.voltage} V 高于额定电压 {appliance.ratedVoltage} V，实际功率达到额定功率的{' '}
              {(solution.ratio * 100).toFixed(0)}%，长期过压可能烧毁用电器。
            </p>
          ) : solution.ratio < 0.95 ? (
            <p className="text-sm text-amber-700">
              实际电压 {solution.voltage} V 低于额定电压 {appliance.ratedVoltage} V，实际功率只有额定功率的{' '}
              {(solution.ratio * 100).toFixed(0)}%，用电器变暗或功率不足。
            </p>
          ) : (
            <p className="text-sm text-emerald-700">
              实际电压接近额定电压，实际功率约为额定功率的 {(solution.ratio * 100).toFixed(0)}%，用电器正常工作。
            </p>
          )}
        </div>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {appliance.label}
          </div>
          <div className={`absolute right-4 top-4 rounded px-2 py-1 text-sm font-bold ${stateTone}`}>
            {stateLabel}
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
        <CanvasLegend
          items={[
            { label: '电源', color: palette.circuitSource },
            { label: '电能表', color: palette.circuitGround },
            { label: '用电器', color: palette.circuitResistor },
            { label: '实际功率', color: palette.circuitPower },
            { label: '累计热量', color: palette.circuitHeat },
          ]}
          note="光晕大小表示亮度，虚线为额定功率，转盘角度随实际功率变化"
        />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动电压与通电时间滑块</span>，切换用电器，观察实际功率与耗电量如何变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">选择用电器</h3>
          <div className="space-y-2">
            {APPLIANCES.map((item) => (
              <Button
                key={item.id}
                variant={input.applianceId === item.id ? 'default' : 'outline'}
                size="sm"
                className="w-full justify-between"
                onClick={() => handleAppliance(item.id)}
              >
                <span>{item.label}</span>
                <span className="text-xs opacity-80">
                  {item.ratedVoltage} V / {item.ratedPower} W
                </span>
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            电阻按 R = U额² / P额 恒定近似，实际灯丝电阻会随温度变化。切换用电器时通电时间归零。
          </p>

          <div className="space-y-3">
            <ParamSlider
              label="实际电压 U实"
              value={input.voltage}
              min={POWER_VOLTAGE_MIN}
              max={POWER_VOLTAGE_MAX}
              step={POWER_VOLTAGE_STEP}
              onValueChange={(value) => apply({ ...input, voltage: value })}
              formatValue={(value) => `${value.toFixed(0)} V`}
            />
            <ParamSlider
              label="通电时间 t"
              value={input.hours}
              min={POWER_HOURS_MIN}
              max={POWER_HOURS_MAX}
              step={POWER_HOURS_STEP}
              onValueChange={(value) => apply({ ...input, hours: value })}
              formatValue={(value) => `${value.toFixed(1)} h`}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {POWER_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => apply(preset.input)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => apply(DEFAULT_POWER_INPUT)}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              重置
            </Button>
          </div>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default ElectricPower;