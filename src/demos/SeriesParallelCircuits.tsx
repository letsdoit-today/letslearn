import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { G, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
import {
  CIRCUIT_PRESETS,
  DEFAULT_CIRCUIT_INPUT,
  MODE_LABELS,
  RESISTANCE_MAX,
  RESISTANCE_MIN,
  RESISTANCE_STEP,
  VOLTAGE_MAX,
  VOLTAGE_MIN,
  VOLTAGE_STEP,
  formatCurrent,
  formatResistance,
  formatVoltage,
  solveCircuit,
  type CircuitInput,
  type CircuitMode,
} from '@/lib/physics/circuits';

const SLUG = 'series-parallel-circuits';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const LEFT = 130;
const RIGHT = 600;
const TOP = 140;
const BOTTOM = 340;
const MID_Y = (TOP + BOTTOM) / 2;

const SERIES_R1_X = 300;
const SERIES_R2_X = 470;
const PARALLEL_R1_X = 340;
const PARALLEL_R2_X = RIGHT;

const MAX_MARKERS = 10;

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface MarkerSet {
  segment: Segment;
  polys: Polygon[];
}

const SERIES_SEGMENTS: Segment[] = [
  { x1: LEFT, y1: BOTTOM, x2: LEFT, y2: TOP },
  { x1: LEFT, y1: TOP, x2: RIGHT, y2: TOP },
  { x1: RIGHT, y1: TOP, x2: RIGHT, y2: BOTTOM },
  { x1: RIGHT, y1: BOTTOM, x2: LEFT, y2: BOTTOM },
];

const PARALLEL_SEGMENTS: Segment[] = [
  { x1: LEFT, y1: BOTTOM, x2: LEFT, y2: TOP },
  { x1: LEFT, y1: TOP, x2: PARALLEL_R1_X, y2: TOP },
  { x1: PARALLEL_R1_X, y1: TOP, x2: RIGHT, y2: TOP },
  { x1: PARALLEL_R1_X, y1: TOP, x2: PARALLEL_R1_X, y2: BOTTOM },
  { x1: RIGHT, y1: TOP, x2: RIGHT, y2: BOTTOM },
  { x1: RIGHT, y1: BOTTOM, x2: PARALLEL_R1_X, y2: BOTTOM },
  { x1: PARALLEL_R1_X, y1: BOTTOM, x2: LEFT, y2: BOTTOM },
];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function buildWires(group: G, segments: Segment[]): void {
  segments.forEach((segment) => {
    group
      .line(segment.x1, segment.y1, segment.x2, segment.y2)
      .stroke({ color: palette.circuitWire, width: 3, linecap: 'round' });
  });
}

function buildMarkers(group: G, segments: Segment[]): MarkerSet[] {
  return segments.map((segment) => {
    const polys: Polygon[] = [];
    for (let i = 0; i < MAX_MARKERS; i += 1) {
      polys.push(group.polygon('0,0 0,0 0,0').attr({ fill: palette.current }).hide());
    }
    return { segment, polys };
  });
}

function layoutMarkers(set: MarkerSet, current: number): void {
  const { x1, y1, x2, y2 } = set.segment;
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const nx = -uy;
  const ny = ux;

  const cap = Math.max(1, Math.floor(length / 34));
  const count = clamp(Math.round(current * 4), 1, Math.min(MAX_MARKERS, cap));
  const size = clamp(8 + current * 2.4, 8, 18);
  const half = size / 2;
  const wing = size * 0.34;

  set.polys.forEach((poly, index) => {
    if (index >= count) {
      poly.hide();
      return;
    }
    const t = (index + 0.5) / count;
    const cx = x1 + ux * length * t;
    const cy = y1 + uy * length * t;
    const tipX = cx + ux * half;
    const tipY = cy + uy * half;
    const baseX = cx - ux * half;
    const baseY = cy - uy * half;
    poly
      .plot(
        `${tipX},${tipY} ${baseX + nx * wing},${baseY + ny * wing} ${baseX - nx * wing},${baseY - ny * wing}`,
      )
      .show();
  });
}

function buildResistor(group: G, cx: number, cy: number, vertical: boolean): Rect {
  const width = vertical ? 26 : 64;
  const height = vertical ? 64 : 26;
  return group
    .rect(width, height)
    .center(cx, cy)
    .radius(4)
    .attr({ fill: palette.canvasBg, stroke: palette.circuitResistor, 'stroke-width': 2.5 });
}

function buildBattery(group: G, cx: number, cy: number): void {
  group.rect(58, 34).center(cx, cy).attr({ fill: palette.canvasBg, stroke: 'none' });
  group
    .line(cx - 22, cy - 9, cx + 22, cy - 9)
    .stroke({ color: palette.circuitSource, width: 3, linecap: 'round' });
  group
    .line(cx - 11, cy + 9, cx + 11, cy + 9)
    .stroke({ color: palette.circuitSource, width: 3, linecap: 'round' });

  const plate = (text: string, y: number) =>
    group
      .text(text)
      .attr({
        x: cx + 30,
        y,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitSource);

  plate('+', cy - 9);
  plate('−', cy + 9);
}

function buildLabel(group: G, text: string, x: number, y: number, anchor: string, color: string): Text {
  return group
    .text(text)
    .attr({
      x,
      y,
      'text-anchor': anchor,
      'dominant-baseline': 'middle',
      'font-size': '13px',
      'font-weight': 'bold',
    })
    .fill(color);
}

interface SceneRefs {
  seriesGroup: G;
  parallelGroup: G;
  seriesMarkers: MarkerSet[];
  parallelMarkers: MarkerSet[];
  seriesLabels: Text[];
  parallelLabels: Text[];
  uLabel: Text;
  formulaLabel: Text;
}

const SeriesParallelCircuits: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneRefs | null>(null);

  const [input, setInput] = useState<CircuitInput>(DEFAULT_CIRCUIT_INPUT);
  const inputRef = useRef<CircuitInput>(DEFAULT_CIRCUIT_INPUT);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const current = inputRef.current;
    const solution = solveCircuit(current);
    const isSeries = current.mode === 'series';

    if (isSeries) {
      ctx.seriesGroup.show();
      ctx.parallelGroup.hide();
    } else {
      ctx.seriesGroup.hide();
      ctx.parallelGroup.show();
    }

    ctx.seriesMarkers.forEach((set) => layoutMarkers(set, solution.totalCurrent));

    const parallelCurrents = [
      solution.totalCurrent,
      solution.totalCurrent,
      solution.branchCurrents[1],
      solution.branchCurrents[0],
      solution.branchCurrents[1],
      solution.branchCurrents[1],
      solution.totalCurrent,
    ];
    ctx.parallelMarkers.forEach((set, index) => layoutMarkers(set, parallelCurrents[index]));

    ctx.seriesLabels[0].text(`R₁ = ${formatResistance(current.r1)}`);
    ctx.seriesLabels[1].text(`R₂ = ${formatResistance(current.r2)}`);
    ctx.parallelLabels[0].text(`R₁ = ${formatResistance(current.r1)}`);
    ctx.parallelLabels[1].text(`I₁ = ${formatCurrent(solution.branchCurrents[0])}`);
    ctx.parallelLabels[2].text(`R₂ = ${formatResistance(current.r2)}`);
    ctx.parallelLabels[3].text(`I₂ = ${formatCurrent(solution.branchCurrents[1])}`);

    ctx.uLabel.text(`U = ${formatVoltage(current.voltage)}`);
    ctx.formulaLabel.text(isSeries ? 'R = R₁ + R₂' : '1/R = 1/R₁ + 1/R₂');
  }, []);

  useSVGScene(svgRef, (s) => {
    const seriesGroup = s.group();
    buildWires(seriesGroup, SERIES_SEGMENTS);
    const seriesMarkers = buildMarkers(seriesGroup, SERIES_SEGMENTS);
    buildResistor(seriesGroup, SERIES_R1_X, TOP, false);
    buildResistor(seriesGroup, SERIES_R2_X, TOP, false);
    const seriesLabels = [
      buildLabel(seriesGroup, 'R₁', SERIES_R1_X, TOP - 22, 'middle', palette.circuitResistor),
      buildLabel(seriesGroup, 'R₂', SERIES_R2_X, TOP - 22, 'middle', palette.circuitResistor),
    ];

    const parallelGroup = s.group();
    buildWires(parallelGroup, PARALLEL_SEGMENTS);
    const parallelMarkers = buildMarkers(parallelGroup, PARALLEL_SEGMENTS);
    buildResistor(parallelGroup, PARALLEL_R1_X, MID_Y, true);
    buildResistor(parallelGroup, PARALLEL_R2_X, MID_Y, true);

    const nodePositions = [
      { x: PARALLEL_R1_X, y: TOP },
      { x: PARALLEL_R1_X, y: BOTTOM },
      { x: PARALLEL_R2_X, y: TOP },
      { x: PARALLEL_R2_X, y: BOTTOM },
    ];
    nodePositions.forEach(({ x, y }) => {
      parallelGroup.circle(9).center(x, y).attr({ fill: palette.circuitNode });
    });

    const parallelLabels = [
      buildLabel(parallelGroup, 'R₁', PARALLEL_R1_X + 30, MID_Y - 14, 'start', palette.circuitResistor),
      buildLabel(parallelGroup, 'I₁', PARALLEL_R1_X + 30, MID_Y + 12, 'start', palette.current),
      buildLabel(parallelGroup, 'R₂', PARALLEL_R2_X + 30, MID_Y - 14, 'start', palette.circuitResistor),
      buildLabel(parallelGroup, 'I₂', PARALLEL_R2_X + 30, MID_Y + 12, 'start', palette.current),
    ];

    const batteryGroup = s.group();
    buildBattery(batteryGroup, LEFT, MID_Y);

    const uLabel = buildLabel(s.group(), 'U', LEFT, BOTTOM + 30, 'middle', palette.circuitSource);
    const formulaLabel = buildLabel(
      s.group(),
      'R = R₁ + R₂',
      (LEFT + RIGHT) / 2,
      BOTTOM + 78,
      'middle',
      palette.canvasText,
    );

    snapRef.current = {
      seriesGroup,
      parallelGroup,
      seriesMarkers,
      parallelMarkers,
      seriesLabels,
      parallelLabels,
      uLabel,
      formulaLabel,
    };

    draw();
  });

  useEffect(() => {
    draw();
  }, [input, draw]);

  const apply = useCallback((next: CircuitInput) => {
    inputRef.current = next;
    setInput(next);
  }, []);

  const handleMode = (mode: CircuitMode) => {
    apply({ ...input, mode });
  };

  const solution = solveCircuit(input);

  const kpiItems: KpiItem[] = [
    {
      label: '总电流 I',
      value: formatCurrent(solution.totalCurrent),
      color: palette.current,
      hint: input.mode === 'series' ? 'I = U / (R₁ + R₂)' : 'I = I₁ + I₂',
    },
    { label: 'I₁（R₁ 支路）', value: formatCurrent(solution.branchCurrents[0]) },
    { label: 'I₂（R₂ 支路）', value: formatCurrent(solution.branchCurrents[1]) },
    {
      label: 'U₁',
      value: formatVoltage(solution.branchVoltages[0]),
      color: palette.circuitVoltage,
    },
    {
      label: 'U₂',
      value: formatVoltage(solution.branchVoltages[1]),
      color: palette.circuitVoltage,
    },
    {
      label: '等效电阻 R',
      value: formatResistance(solution.equivalentResistance),
      color: palette.circuitResistor,
      hint: input.mode === 'series' ? 'R = R₁ + R₂' : '1/R = 1/R₁ + 1/R₂',
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="串联：一条路径" variant="slate">
            串联电路只有一条电流路径，电流处处相等 I = I₁ = I₂；总电压由各电阻分担 U = U₁ + U₂，且 U₁ : U₂ = R₁ : R₂，
            电阻大的分到的电压多。
          </PrincipleCard>
          <PrincipleCard title="并联：多条路径" variant="slate">
            并联电路中各支路两端电压相等，都等于电源电压 U = U₁ = U₂；总电流由各支路汇合 I = I₁ + I₂，且 I₁ : I₂ = R₂ : R₁，
            电阻小的分到的电流多。
          </PrincipleCard>
          <PrincipleCard title="等效电阻" variant="slate">
            串联总电阻 R = R₁ + R₂，比任何一个分电阻都大；并联总电阻 1/R = 1/R₁ + 1/R₂，比任何一个支路电阻都小，
            相当于导体变粗。
          </PrincipleCard>
          <PrincipleCard title="生活应用" variant="slate">
            节日小彩灯串联使用，一只坏了整串都不亮；家庭电器并联接入，各用电器互不影响，还能各自在额定电压下工作。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          串联电流相等、电压按阻值分配 ｜ 并联电压相等、电流按阻值反比分配（切换接法并拖动滑块，可对照两种分配方式）
        </>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {MODE_LABELS[input.mode]}电路
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
        <CanvasLegend
          items={[
            { label: '导线', color: palette.circuitWire },
            { label: '电流方向', color: palette.current },
            { label: '电阻 / 用电器', color: palette.circuitResistor },
            { label: '电源', color: palette.circuitSource },
          ]}
          note="箭头数量与长度随电流大小变化"
        />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">切换接法并拖动电阻滑块</span>，对比串联与并联时电压、电流的分配方式。
          </OperationHint>
          <h3 className="text-lg font-semibold">接法切换</h3>
          <div className="grid grid-cols-2 gap-2">
            {(['series', 'parallel'] as CircuitMode[]).map((mode) => (
              <Button
                key={mode}
                variant={input.mode === mode ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMode(mode)}
              >
                {MODE_LABELS[mode]}
              </Button>
            ))}
          </div>

          <div className="space-y-3">
            <ParamSlider
              label="电源电压 U"
              value={input.voltage}
              min={VOLTAGE_MIN}
              max={VOLTAGE_MAX}
              step={VOLTAGE_STEP}
              onValueChange={(value) => apply({ ...input, voltage: value })}
              formatValue={(value) => formatVoltage(value)}
            />
            <ParamSlider
              label="电阻 R₁"
              value={input.r1}
              min={RESISTANCE_MIN}
              max={RESISTANCE_MAX}
              step={RESISTANCE_STEP}
              onValueChange={(value) => apply({ ...input, r1: value })}
              formatValue={(value) => formatResistance(value)}
            />
            <ParamSlider
              label="电阻 R₂"
              value={input.r2}
              min={RESISTANCE_MIN}
              max={RESISTANCE_MAX}
              step={RESISTANCE_STEP}
              onValueChange={(value) => apply({ ...input, r2: value })}
              formatValue={(value) => formatResistance(value)}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设电路</h3>
          <div className="grid grid-cols-2 gap-2">
            {CIRCUIT_PRESETS.map((preset) => (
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
              onClick={() => apply(DEFAULT_CIRCUIT_INPUT)}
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

export default SeriesParallelCircuits;