import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Circle, G, Path, Text } from '@svgdotjs/svg.js';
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
import { formatCurrent, formatResistance, formatVoltage } from '@/lib/physics/circuits';
import {
  DEFAULT_OHM_INPUT,
  OHM_MEASURE_VOLTAGES,
  OHM_MODE_LABELS,
  OHM_PRESETS,
  OHM_RESISTANCE_MAX,
  OHM_RESISTANCE_MIN,
  OHM_RESISTANCE_STEP,
  OHM_VOLTAGE_MAX,
  OHM_VOLTAGE_MIN,
  OHM_VOLTAGE_STEP,
  averageMeasuredResistance,
  currentAtVoltage,
  ohmMeasurements,
  solveOhm,
  type ConductorMode,
  type OhmInput,
} from '@/lib/physics/ohm';

const SLUG = 'ohm-law';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const WIRE_LEFT = 90;
const WIRE_RIGHT = 340;
const WIRE_TOP = 140;
const WIRE_BOTTOM = 340;

const CONDUCTOR_X = 215;
const CONDUCTOR_W = 90;
const CONDUCTOR_H = 26;
const VOLT_TAP_LEFT = CONDUCTOR_X - CONDUCTOR_W / 2;
const VOLT_TAP_RIGHT = CONDUCTOR_X + CONDUCTOR_W / 2;
const VOLT_BRANCH_Y = 86;
const METER_R = 20;
const AMMETER_Y = WIRE_BOTTOM;

const GRAPH_ORIGIN_X = 470;
const GRAPH_ORIGIN_Y = 360;
const GRAPH_RIGHT_X = 760;
const GRAPH_TOP_Y = 100;
const PX_PER_VOLT = (GRAPH_RIGHT_X - GRAPH_ORIGIN_X) / OHM_VOLTAGE_MAX;
const PX_PER_AMP = (GRAPH_ORIGIN_Y - GRAPH_TOP_Y) / 2.5;

const gx = (voltage: number) => GRAPH_ORIGIN_X + voltage * PX_PER_VOLT;
const gy = (current: number) => GRAPH_ORIGIN_Y - current * PX_PER_AMP;

interface SceneRefs {
  fixedGroup: G;
  bulbGroup: G;
  voltReading: Text;
  ampReading: Text;
  curve: Path;
  point: Circle;
  guideV: Path;
  guideH: Path;
  pointLabel: Text;
}

const OhmLaw: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneRefs | null>(null);

  const [input, setInput] = useState<OhmInput>(DEFAULT_OHM_INPUT);
  const inputRef = useRef<OhmInput>(DEFAULT_OHM_INPUT);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const current = inputRef.current;
    const solution = solveOhm(current);
    const isBulb = current.mode === 'bulb';

    if (isBulb) {
      ctx.bulbGroup.show();
      ctx.fixedGroup.hide();
    } else {
      ctx.fixedGroup.show();
      ctx.bulbGroup.hide();
    }

    ctx.voltReading.text(formatVoltage(solution.voltage));
    ctx.ampReading.text(formatCurrent(solution.current));

    const points: string[] = [];
    if (current.mode === 'fixed') {
      points.push(`${gx(0)},${gy(0)}`);
      points.push(`${gx(OHM_VOLTAGE_MAX)},${gy(currentAtVoltage('fixed', OHM_VOLTAGE_MAX, current.resistance))}`);
    } else {
      for (let u = 0; u <= OHM_VOLTAGE_MAX; u += 0.25) {
        points.push(`${gx(u)},${gy(currentAtVoltage('bulb', u, current.resistance))}`);
      }
    }
    ctx.curve.plot(`M${points.join(' L')}`);

    const px = gx(solution.voltage);
    const py = gy(solution.current);
    ctx.point.center(px, py);
    ctx.guideV.plot(`M${px},${GRAPH_ORIGIN_Y} L${px},${py}`);
    ctx.guideH.plot(`M${GRAPH_ORIGIN_X},${py} L${px},${py}`);
    ctx.pointLabel
      .attr({ x: px + 8, y: py - 10 })
      .text(`${formatVoltage(solution.voltage)} / ${formatCurrent(solution.current)}`);
  }, []);

  useSVGScene(svgRef, (s) => {
    const circuit = s.group();

    const wire = (x1: number, y1: number, x2: number, y2: number) =>
      circuit
        .line(x1, y1, x2, y2)
        .stroke({ color: palette.circuitWire, width: 3, linecap: 'round' });

    wire(WIRE_LEFT, WIRE_BOTTOM, WIRE_LEFT, WIRE_TOP);
    wire(WIRE_LEFT, WIRE_TOP, WIRE_RIGHT, WIRE_TOP);
    wire(WIRE_RIGHT, WIRE_TOP, WIRE_RIGHT, WIRE_BOTTOM);
    wire(WIRE_RIGHT, WIRE_BOTTOM, WIRE_LEFT, WIRE_BOTTOM);

    const batteryY = (WIRE_TOP + WIRE_BOTTOM) / 2;
    circuit
      .line(WIRE_LEFT - 20, batteryY - 9, WIRE_LEFT + 20, batteryY - 9)
      .stroke({ color: palette.circuitSource, width: 3, linecap: 'round' });
    circuit
      .line(WIRE_LEFT - 10, batteryY + 9, WIRE_LEFT + 10, batteryY + 9)
      .stroke({ color: palette.circuitSource, width: 3, linecap: 'round' });
    circuit
      .text('U')
      .attr({
        x: WIRE_LEFT - 34,
        y: batteryY,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '14px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitSource);

    const fixedGroup = s.group();
    fixedGroup
      .rect(CONDUCTOR_W, CONDUCTOR_H)
      .center(CONDUCTOR_X, WIRE_TOP)
      .radius(4)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitResistor, 'stroke-width': 2.5 });
    fixedGroup
      .text('R')
      .attr({
        x: CONDUCTOR_X,
        y: WIRE_TOP,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitResistor);

    const bulbGroup = s.group();
    bulbGroup
      .circle(38)
      .center(CONDUCTOR_X, WIRE_TOP)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitResistor, 'stroke-width': 2.5 });
    bulbGroup
      .path(
        `M${CONDUCTOR_X - 11},${WIRE_TOP - 11} L${CONDUCTOR_X + 11},${WIRE_TOP + 11} M${CONDUCTOR_X + 11},${WIRE_TOP - 11} L${CONDUCTOR_X - 11},${WIRE_TOP + 11}`,
      )
      .stroke({ color: palette.circuitPower, width: 2, linecap: 'round' });
    bulbGroup
      .text('L')
      .attr({
        x: CONDUCTOR_X,
        y: WIRE_TOP + 34,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitResistor);

    const voltGroup = s.group();
    wire(VOLT_TAP_LEFT, WIRE_TOP, VOLT_TAP_LEFT, VOLT_BRANCH_Y);
    wire(VOLT_TAP_LEFT, VOLT_BRANCH_Y, VOLT_TAP_RIGHT, VOLT_BRANCH_Y);
    wire(VOLT_TAP_RIGHT, VOLT_BRANCH_Y, VOLT_TAP_RIGHT, WIRE_TOP);
    voltGroup
      .circle(METER_R * 2)
      .center(CONDUCTOR_X, VOLT_BRANCH_Y)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitVoltage, 'stroke-width': 2.5 });
    voltGroup
      .text('V')
      .attr({
        x: CONDUCTOR_X,
        y: VOLT_BRANCH_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '15px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitVoltage);
    const voltReading = s
      .text('')
      .attr({
        x: CONDUCTOR_X + METER_R + 12,
        y: VOLT_BRANCH_Y,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitVoltage);

    const ampGroup = s.group();
    ampGroup
      .circle(METER_R * 2)
      .center(CONDUCTOR_X, AMMETER_Y)
      .attr({ fill: palette.canvasBg, stroke: palette.current, 'stroke-width': 2.5 });
    ampGroup
      .text('A')
      .attr({
        x: CONDUCTOR_X,
        y: AMMETER_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '15px',
        'font-weight': 'bold',
      })
      .fill(palette.current);
    const ampReading = s
      .text('')
      .attr({
        x: CONDUCTOR_X + METER_R + 12,
        y: AMMETER_Y,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.current);

    const graph = s.group();
    graph
      .line(GRAPH_ORIGIN_X, GRAPH_ORIGIN_Y, GRAPH_RIGHT_X, GRAPH_ORIGIN_Y)
      .stroke({ color: palette.reference, width: 1.5 });
    graph
      .line(GRAPH_ORIGIN_X, GRAPH_ORIGIN_Y, GRAPH_ORIGIN_X, GRAPH_TOP_Y)
      .stroke({ color: palette.reference, width: 1.5 });

    const tickText = (x: number, y: number, text: string, anchor: string) =>
      graph
        .text(text)
        .attr({
          x,
          y,
          'text-anchor': anchor,
          'dominant-baseline': 'middle',
          'font-size': '10px',
        })
        .fill(palette.canvasText);

    for (let u = 0; u <= OHM_VOLTAGE_MAX; u += 2) {
      const x = gx(u);
      graph
        .line(x, GRAPH_ORIGIN_Y, x, GRAPH_ORIGIN_Y + 5)
        .stroke({ color: palette.reference, width: 1 });
      tickText(x, GRAPH_ORIGIN_Y + 16, String(u), 'middle');
    }
    for (let i = 0; i <= 2.5; i += 0.5) {
      const y = gy(i);
      graph
        .line(GRAPH_ORIGIN_X - 5, y, GRAPH_ORIGIN_X, y)
        .stroke({ color: palette.reference, width: 1 });
      tickText(GRAPH_ORIGIN_X - 10, y, i.toFixed(1), 'end');
    }

    graph
      .text('U / V')
      .attr({
        x: GRAPH_RIGHT_X,
        y: GRAPH_ORIGIN_Y + 32,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);
    graph
      .text('I / A')
      .attr({
        x: GRAPH_ORIGIN_X + 6,
        y: GRAPH_TOP_Y - 14,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    const curve = graph.path('M0,0').stroke({ color: palette.current, width: 2.5, linecap: 'round' });
    const guideV = graph
      .path('M0,0')
      .stroke({ color: palette.reference, width: 1, dasharray: '4,4' });
    const guideH = graph
      .path('M0,0')
      .stroke({ color: palette.reference, width: 1, dasharray: '4,4' });
    const point = graph
      .circle(14)
      .center(GRAPH_ORIGIN_X, GRAPH_ORIGIN_Y)
      .attr({ fill: palette.statusActive, stroke: '#ffffff', 'stroke-width': 2 });
    const pointLabel = graph
      .text('')
      .attr({
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    snapRef.current = {
      fixedGroup,
      bulbGroup,
      voltReading,
      ampReading,
      curve,
      point,
      guideV,
      guideH,
      pointLabel,
    };

    draw();
  });

  useEffect(() => {
    draw();
  }, [input, draw]);

  const apply = useCallback((next: OhmInput) => {
    inputRef.current = next;
    setInput(next);
  }, []);

  const handleMode = (mode: ConductorMode) => {
    apply({ ...input, mode });
  };

  const solution = solveOhm(input);
  const measurements = ohmMeasurements(input);
  const average = averageMeasuredResistance(input);

  const kpiItems: KpiItem[] = [
    { label: '电压 U', value: formatVoltage(solution.voltage), color: palette.circuitVoltage },
    {
      label: '电阻 R',
      value: formatResistance(solution.resistance),
      color: palette.circuitResistor,
      hint: input.mode === 'bulb' ? '随电压升高而增大' : '定值，不随电压变化',
    },
    { label: '电流 I', value: formatCurrent(solution.current), color: palette.current, hint: 'I = U / R' },
    {
      label: '测得电阻 R',
      value: formatResistance(solution.measuredResistance),
      hint: 'R = U / I',
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="欧姆定律" variant="slate">
            同一导体中，电流与导体两端电压成正比、与导体电阻成反比，即 I = U / R。电压加倍则电流加倍，电阻加倍则电流减半。
          </PrincipleCard>
          <PrincipleCard title="U-I 图像" variant="slate">
            以电压为横轴、电流为纵轴，定值电阻的图像是一条过原点的直线，斜率等于 1/R；电阻越大，直线越平缓。
          </PrincipleCard>
          <PrincipleCard title="伏安法接线" variant="slate">
            电压表并联在待测导体两端测电压，电流表串联在主干电路测电流，再由 R = U / I 算出电阻。多测几组取平均值可减小误差。
          </PrincipleCard>
          <PrincipleCard title="小灯泡非线性" variant="slate">
            灯丝电阻随温度（随电压）升高而增大，所以小灯泡的 U-I 图像向电压轴弯曲，不同电压下测得的电阻不同，不能直接取平均值。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          同一导体中电流与电压成正比、与电阻成反比 ｜ 伏安法用 R = U/I 测电阻（切换导体模式并拖动滑块，观察图像形状变化）
        </>
      }
      extra={
        <div className="rounded-lg border p-4 space-y-3">
          <h2 className="text-lg font-semibold">伏安法多点测量（点击表头电压切换测量点）</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">测量点</th>
                  {measurements.map((row) => (
                    <th key={row.voltage} className="py-2 pr-4 font-medium">
                      <button
                        type="button"
                        className="rounded px-2 py-0.5 text-primary hover:bg-muted"
                        onClick={() => apply({ ...input, voltage: row.voltage })}
                      >
                        U = {row.voltage} V
                      </button>
                    </th>
                  ))}
                  <th className="py-2 pr-4 font-medium">平均值</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 pr-4 text-muted-foreground">电流 I / A</td>
                  {measurements.map((row) => (
                    <td key={row.voltage} className="py-2 pr-4 font-mono">
                      {row.current.toFixed(2)}
                    </td>
                  ))}
                  <td className="py-2 pr-4 text-muted-foreground">—</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-muted-foreground">测得 R = U/I / Ω</td>
                  {measurements.map((row) => (
                    <td key={row.voltage} className="py-2 pr-4 font-mono">
                      {row.resistance.toFixed(1)}
                    </td>
                  ))}
                  <td className="py-2 pr-4 font-mono">{average.toFixed(1)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {input.mode === 'bulb' ? (
            <p className="text-sm text-amber-700">
              小灯泡：灯丝电阻随温度升高而增大，不同电压下测得的结果并不相同，多次测量结果不能直接取平均，平均电阻只作参考。
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              定值电阻：各电压下测得电阻基本一致，取算术平均值可减小读数误差。测量电压点固定为{' '}
              {OHM_MEASURE_VOLTAGES.join(' / ')} V。
            </p>
          )}
        </div>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {OHM_MODE_LABELS[input.mode]}
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
        <CanvasLegend
          items={[
            { label: '导线', color: palette.circuitWire },
            { label: '电压表', color: palette.circuitVoltage },
            { label: '电流表', color: palette.current },
            { label: '待测导体', color: palette.circuitResistor },
            { label: '工作点', color: palette.statusActive },
          ]}
          note="电压表并联在导体两端，电流表串联在主干电路"
        />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动电压与电阻滑块</span>，切换导体模式，观察电流读数与 U-I 图像的形状变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">导体模式</h3>
          <div className="grid grid-cols-2 gap-2">
            {(['fixed', 'bulb'] as ConductorMode[]).map((mode) => (
              <Button
                key={mode}
                variant={input.mode === mode ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMode(mode)}
              >
                {OHM_MODE_LABELS[mode]}
              </Button>
            ))}
          </div>

          <div className="space-y-3">
            <ParamSlider
              label="电压 U"
              value={input.voltage}
              min={OHM_VOLTAGE_MIN}
              max={OHM_VOLTAGE_MAX}
              step={OHM_VOLTAGE_STEP}
              onValueChange={(value) => apply({ ...input, voltage: value })}
              formatValue={(value) => formatVoltage(value)}
            />
            <ParamSlider
              label="电阻 R"
              value={input.resistance}
              min={OHM_RESISTANCE_MIN}
              max={OHM_RESISTANCE_MAX}
              step={OHM_RESISTANCE_STEP}
              onValueChange={(value) => apply({ ...input, resistance: value })}
              disabled={input.mode === 'bulb'}
              formatValue={(value) => formatResistance(value)}
              helper={
                input.mode === 'bulb' ? (
                  <p className="text-xs text-muted-foreground">小灯泡电阻随电压变化，不能直接调节</p>
                ) : null
              }
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设测量点</h3>
          <div className="grid grid-cols-2 gap-2">
            {OHM_PRESETS.map((preset) => (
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
              onClick={() => apply(DEFAULT_OHM_INPUT)}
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

export default OhmLaw;