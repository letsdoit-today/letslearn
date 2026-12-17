import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, Path, Rect, Text } from '@svgdotjs/svg.js';
import { RotateCcw } from 'lucide-react';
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
import { palette, rgba } from '@/lib/palette';
import {
  A_MAX,
  A_MIN,
  A_STEP,
  MOTION_DEFAULT_PARAMS,
  MOTION_PRESETS,
  S_MAX,
  STATE_ACCEL,
  STATE_LABELS,
  T_MAX,
  T_MIN,
  T_STEP,
  V_MAX,
  V_MIN,
  V0_MAX,
  V0_MIN,
  V0_STEP,
  computeMotion,
  sampleMotion,
  type MotionParams,
  type MotionState,
} from '@/lib/physics/motionGraph';

const SLUG = 'vt-graph';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const TRACK_Y = 110;
const TRACK_X0 = 70;
const TRACK_X1 = 430;
const OBJ_W = 48;
const OBJ_H = 26;
const OBJ_X0 = TRACK_X0 + OBJ_W / 2 + 4;
const OBJ_X1 = TRACK_X1 - OBJ_W / 2 - 10;

const PLOT_S = { left: 80, right: 380, top: 230, bottom: 450 };
const PLOT_V = { left: 480, right: 760, top: 230, bottom: 450 };

const T_TICKS = [0, 2, 4, 6, 8, 10];
const S_TICKS = [0, 50, 100, 150, 200];
const V_TICKS = [-20, -10, 0, 10, 20, 30];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? `${Math.round(v)}` : v.toFixed(1));

const tX = (t: number, plot: { left: number; right: number }) =>
  plot.left + (clamp(t, 0, T_MAX) / T_MAX) * (plot.right - plot.left);

const sY = (s: number) =>
  PLOT_S.bottom - (clamp(s, 0, S_MAX) / S_MAX) * (PLOT_S.bottom - PLOT_S.top);

const vY = (v: number) =>
  PLOT_V.top + ((V_MAX - clamp(v, V_MIN, V_MAX)) / (V_MAX - V_MIN)) * (PLOT_V.bottom - PLOT_V.top);

const objX = (s: number) => OBJ_X0 + (clamp(s, 0, S_MAX) / S_MAX) * (OBJ_X1 - OBJ_X0);

interface MotionSnap {
  object: Rect;
  objectLabel: Text;
  stCurve: Path;
  stPoint: Circle;
  vtCurve: Path;
  vtArea: Path;
  vtPoint: Circle;
}

const MotionGraph = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<MotionSnap | null>(null);
  const paramsRef = useRef<MotionParams>(MOTION_DEFAULT_PARAMS);
  const [params, setParams] = useState<MotionParams>(MOTION_DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;
    const p = paramsRef.current;
    const m = computeMotion(p.v0, p.a, p.t, p.brake);
    const samples = sampleMotion(p.v0, p.a, p.t, p.brake);

    const cx = objX(m.s);
    ctx.object.attr({ x: cx - OBJ_W / 2, y: TRACK_Y - OBJ_H / 2 });
    ctx.objectLabel.attr({ x: cx, y: TRACK_Y });

    const stPath = samples
      .map((sample, index) => `${index === 0 ? 'M' : 'L'}${tX(sample.t, PLOT_S).toFixed(2)},${sY(sample.s).toFixed(2)}`)
      .join(' ');
    ctx.stCurve.plot(stPath === '' ? 'M0,0' : stPath);
    ctx.stPoint.center(tX(p.t, PLOT_S), sY(m.s));

    const vtPath = samples
      .map((sample, index) => `${index === 0 ? 'M' : 'L'}${tX(sample.t, PLOT_V).toFixed(2)},${vY(sample.v).toFixed(2)}`)
      .join(' ');
    ctx.vtCurve.plot(vtPath === '' ? 'M0,0' : vtPath);

    const areaPoints = [
      `${tX(p.t, PLOT_V).toFixed(2)},${vY(0).toFixed(2)}`,
      ...samples
        .slice()
        .reverse()
        .map((sample) => `${tX(sample.t, PLOT_V).toFixed(2)},${vY(sample.v).toFixed(2)}`),
    ].join(' ');
    ctx.vtArea.plot(areaPoints === '' ? 'M0,0' : `M${areaPoints} Z`);
    ctx.vtPoint.center(tX(p.t, PLOT_V), vY(m.v));
  }, []);

  useSVGScene(svgRef, (s) => {
    s.line(TRACK_X0, TRACK_Y, TRACK_X1, TRACK_Y).stroke({
      color: palette.objectStroke,
      width: 3,
      linecap: 'round',
    });
    s.polygon(
      `${TRACK_X1 + 8},${TRACK_Y} ${TRACK_X1},${TRACK_Y - 6} ${TRACK_X1},${TRACK_Y + 6}`,
    ).fill(palette.objectStroke);
    s.text('运动轨道')
      .attr({ x: TRACK_X0, y: TRACK_Y - 36, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '11px', 'font-weight': 'bold' })
      .fill(palette.canvasText);
    s.text('起点')
      .attr({ x: TRACK_X0, y: TRACK_Y + 20, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '10px' })
      .fill(palette.reference);

    const object = s
      .rect(OBJ_W, OBJ_H)
      .attr({ x: OBJ_X0 - OBJ_W / 2, y: TRACK_Y - OBJ_H / 2, fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2, rx: 4 });
    const objectLabel = s
      .text('小车')
      .attr({ x: OBJ_X0, y: TRACK_Y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': '10px', 'font-weight': 'bold' })
      .fill('#ffffff');

    const drawAxes = (
      plot: { left: number; right: number; top: number; bottom: number },
      yTicks: number[],
      yToPx: (value: number) => number,
      yLabels: string[],
      title: string,
      quantity: string,
    ) => {
      s.text(title)
        .attr({ x: plot.left, y: 200, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
        .fill(palette.canvasText);
      s.text(quantity)
        .attr({ x: plot.left - 8, y: plot.top - 12, 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '10px' })
        .fill(palette.canvasText);
      s.line(plot.left, plot.top, plot.left, plot.bottom).stroke({ color: palette.reference, width: 1.5 });
      s.line(plot.left, plot.bottom, plot.right, plot.bottom).stroke({ color: palette.reference, width: 1.5 });

      const yTickPath = yTicks
        .map((value) => {
          const y = yToPx(value);
          return `M${plot.left - 4},${y} L${plot.left + 4},${y}`;
        })
        .join(' ');
      s.path(yTickPath).attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1 });

      const tTickPath = T_TICKS.map((value) => {
        const x = tX(value, plot);
        return `M${x},${plot.bottom} L${x},${plot.bottom + 4}`;
      }).join(' ');
      s.path(tTickPath).attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1 });

      yTicks.forEach((value, index) => {
        s.text(yLabels[index])
          .attr({ x: plot.left - 8, y: yToPx(value), 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '9px' })
          .fill(palette.canvasText);
      });
      T_TICKS.forEach((value) => {
        s.text(`${value}`)
          .attr({ x: tX(value, plot), y: plot.bottom + 16, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': '9px' })
          .fill(palette.canvasText);
      });
      s.text('t/s')
        .attr({ x: plot.right, y: plot.bottom + 34, 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '10px' })
        .fill(palette.canvasText);
    };

    drawAxes(PLOT_S, S_TICKS, sY, S_TICKS.map((value) => `${value}`), 's-t 图像（斜率 = 速度）', 's/m');
    drawAxes(PLOT_V, V_TICKS, vY, V_TICKS.map((value) => `${value}`), 'v-t 图像（面积 = 位移）', 'v/(m·s⁻¹)');

    s.line(PLOT_V.left, vY(0), PLOT_V.right, vY(0)).stroke({
      color: palette.reference,
      width: 1,
      dasharray: '5,4',
    });

    const vtArea = s
      .path('M0,0')
      .attr({ fill: rgba(palette.motionCurve, 0.16), stroke: 'none' });
    const vtCurve = s
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.motionCurve, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
    const stCurve = s
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.motionCurve, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
    const stPoint = s
      .circle(10)
      .attr({ fill: palette.statusActive, stroke: '#ffffff', 'stroke-width': 2 });
    const vtPoint = s
      .circle(10)
      .attr({ fill: palette.statusActive, stroke: '#ffffff', 'stroke-width': 2 });

    snapRef.current = { object, objectLabel, stCurve, stPoint, vtCurve, vtArea, vtPoint };
    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<MotionParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const changeState = (state: MotionState) => {
    update({ state, a: STATE_ACCEL[state], brake: true });
  };

  const changeAccel = (a: number) => {
    const state: MotionState = a > 0 ? 'accelerate' : a < 0 ? 'decelerate' : 'uniform';
    update({ a, state });
  };

  const motion = computeMotion(params.v0, params.a, params.t, params.brake);

  const kpiItems: KpiItem[] = [
    { label: '速度 v', value: `${fmt(motion.v)} m/s`, color: palette.motionCurve, hint: 'v = v0 + at' },
    { label: '位移 s', value: `${fmt(motion.s)} m`, hint: 's = v0t + ½at²' },
    { label: '时间 t', value: `${fmt(params.t)} s` },
    { label: '加速度 a', value: `${fmt(params.a)} m/s²` },
    { label: '运动状态', value: motion.phase, color: palette.statusActive },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="速度" variant="slate">
            速度是位移与时间之比 v = s/t，表示物体运动的快慢；匀速直线运动中速度大小和方向都不改变。
          </PrincipleCard>
          <PrincipleCard title="s-t 图像" variant="slate">
            位移—时间图像的斜率表示速度。匀速运动是过原点的倾斜直线，直线越陡速度越大；变速运动是曲线。
          </PrincipleCard>
          <PrincipleCard title="v-t 图像" variant="slate">
            速度—时间图像与时间轴围成的面积表示位移（单向运动时数值上等于路程），斜线的斜率表示加速度；图像在时间轴下方表示反向运动，此时面积取负、位移减小。
          </PrincipleCard>
          <PrincipleCard title="匀变速直线运动" variant="slate">
            加速度不变时 v = v0 + at、s = v0 t + ½at²。减速到零后若不再受力则保持静止；若继续反向加速，速度变为负值、位移开始回落。
          </PrincipleCard>
        </>
      }
      reference={
        <>s-t 图像斜率表示速度 ｜ v-t 图像面积表示位移（拖动时间滑块，观察两张图像与小车位置同步变化）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            v = v0 + at ｜ s = v0t + ½at²
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: 's-t 曲线', color: palette.motionCurve },
            { label: 'v-t 曲线', color: palette.motionCurve },
            { label: '工作点', color: palette.statusActive },
          ]}
          note="两张图像分区绘制，量程固定"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动初速度、加速度与时间滑块</span>，观察 v-t 图上的点与阴影面积如何随运动状态同步变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">运动状态</h3>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(STATE_LABELS) as MotionState[]).map((state) => (
              <Button
                key={state}
                variant={params.state === state ? 'default' : 'outline'}
                size="sm"
                onClick={() => changeState(state)}
              >
                {STATE_LABELS[state]}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {params.brake
              ? '减速到 0 后保持静止；预设「反向运动」可越过停止点继续后退'
              : '减速越过停止点后速度反向、位移回落'}
          </p>
        </div>

        <div className="space-y-3">
          <ParamSlider
            label="初速度 v0"
            value={params.v0}
            min={V0_MIN}
            max={V0_MAX}
            step={V0_STEP}
            onValueChange={(v) => update({ v0: v })}
            formatValue={(v) => `${v} m/s`}
          />
          <ParamSlider
            label="加速度 a"
            value={params.a}
            min={A_MIN}
            max={A_MAX}
            step={A_STEP}
            onValueChange={(v) => changeAccel(v)}
            formatValue={(v) => `${v.toFixed(1)} m/s²`}
            helper={<p className="text-xs text-muted-foreground">a &gt; 0 加速，a &lt; 0 减速，a = 0 匀速</p>}
          />
          <ParamSlider
            label="时间 t"
            value={params.t}
            min={T_MIN}
            max={T_MAX}
            step={T_STEP}
            onValueChange={(v) => update({ t: v })}
            formatValue={(v) => `${v.toFixed(1)} s`}
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {MOTION_PRESETS.map((preset) => (
              <Button key={preset.id} variant="outline" size="sm" onClick={() => setParams(preset.params)}>
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setParams(MOTION_DEFAULT_PARAMS)}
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

export default MotionGraph;