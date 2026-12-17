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
import { palette } from '@/lib/palette';
import {
  MOTION_DEFAULT_PARAMS,
  MOTION_PRESETS,
  S_MAX,
  STATE_ACCEL,
  STATE_LABELS,
  T_MAX,
  T_MIN,
  T_STEP,
  V0_MAX,
  V0_MIN,
  V0_STEP,
  computeMotion,
  sampleMotion,
  type MotionParams,
  type MotionState,
} from '@/lib/physics/motionGraph';

const SLUG = 'motion-graph';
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

const PLOT_S = { left: 90, right: 740, top: 260, bottom: 450 };

const T_TICKS = [0, 2, 4, 6, 8, 10];
const S_TICKS = [0, 50, 100, 150, 200];

const JUNIOR_PRESETS = MOTION_PRESETS.filter((preset) => preset.params.brake);

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? `${Math.round(v)}` : v.toFixed(1));

const tX = (t: number) => PLOT_S.left + (clamp(t, 0, T_MAX) / T_MAX) * (PLOT_S.right - PLOT_S.left);

const sY = (s: number) =>
  PLOT_S.bottom - (clamp(s, 0, S_MAX) / S_MAX) * (PLOT_S.bottom - PLOT_S.top);

const objX = (s: number) => OBJ_X0 + (clamp(s, 0, S_MAX) / S_MAX) * (OBJ_X1 - OBJ_X0);

interface MotionSnap {
  object: Rect;
  objectLabel: Text;
  stCurve: Path;
  stPoint: Circle;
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
      .map((sample, index) => `${index === 0 ? 'M' : 'L'}${tX(sample.t).toFixed(2)},${sY(sample.s).toFixed(2)}`)
      .join(' ');
    ctx.stCurve.plot(stPath === '' ? 'M0,0' : stPath);
    ctx.stPoint.center(tX(p.t), sY(m.s));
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

    s.text('s-t 图像（斜率 = 速度）')
      .attr({ x: PLOT_S.left, y: 220, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
      .fill(palette.canvasText);
    s.text('s/m')
      .attr({ x: PLOT_S.left - 8, y: PLOT_S.top - 12, 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '10px' })
      .fill(palette.canvasText);
    s.line(PLOT_S.left, PLOT_S.top, PLOT_S.left, PLOT_S.bottom).stroke({ color: palette.reference, width: 1.5 });
    s.line(PLOT_S.left, PLOT_S.bottom, PLOT_S.right, PLOT_S.bottom).stroke({ color: palette.reference, width: 1.5 });

    const yTickPath = S_TICKS.map((value) => `M${PLOT_S.left - 4},${sY(value)} L${PLOT_S.left + 4},${sY(value)}`).join(' ');
    s.path(yTickPath).attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1 });

    const tTickPath = T_TICKS.map((value) => `M${tX(value)},${PLOT_S.bottom} L${tX(value)},${PLOT_S.bottom + 4}`).join(' ');
    s.path(tTickPath).attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1 });

    S_TICKS.forEach((value) => {
      s.text(`${value}`)
        .attr({ x: PLOT_S.left - 8, y: sY(value), 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '9px' })
        .fill(palette.canvasText);
    });
    T_TICKS.forEach((value) => {
      s.text(`${value}`)
        .attr({ x: tX(value), y: PLOT_S.bottom + 16, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': '9px' })
        .fill(palette.canvasText);
    });
    s.text('t/s')
      .attr({ x: PLOT_S.right, y: PLOT_S.bottom + 34, 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '10px' })
      .fill(palette.canvasText);

    const stCurve = s
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.motionCurve, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
    const stPoint = s
      .circle(10)
      .attr({ fill: palette.statusActive, stroke: '#ffffff', 'stroke-width': 2 });

    snapRef.current = { object, objectLabel, stCurve, stPoint };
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

  const motion = computeMotion(params.v0, params.a, params.t, params.brake);

  const kpiItems: KpiItem[] = [
    { label: '速度 v', value: `${fmt(motion.v)} m/s`, color: palette.motionCurve, hint: 'v = s/t（匀速时）' },
    { label: '位移 s', value: `${fmt(motion.s)} m` },
    { label: '时间 t', value: `${fmt(params.t)} s` },
    { label: '运动状态', value: motion.phase, color: palette.statusActive },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="速度" variant="slate">
            速度表示物体运动的快慢，等于路程与时间之比 v = s/t。匀速直线运动中速度的大小和方向都不改变，路程随时间均匀增加。
          </PrincipleCard>
          <PrincipleCard title="s-t 图像" variant="slate">
            位移—时间图像的斜率表示速度。匀速运动是过原点的倾斜直线，直线越陡速度越大；变速运动的图像是一条弯曲的线。
          </PrincipleCard>
          <PrincipleCard title="变速运动" variant="slate">
            速度逐渐变大的过程叫加速，速度逐渐变小的过程叫减速。减速到零后物体停下来，位移不再变化，图像变成一条水平线。
          </PrincipleCard>
          <PrincipleCard title="图像与实验对照" variant="slate">
            每拖动一次滑块，都先看小车停在轨道上的位置，再到图像上找对应的点，两者的读数应当一致。读数与图像对不上，说明把时间或位移看错了刻度。
          </PrincipleCard>
        </>
      }
      reference={
        <>s-t 图像斜率表示速度 ｜ 拖动时间滑块，观察小车位置与图像上的工作点同步变化</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            拖动滑块，观察小车位置与 s-t 图像
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: 's-t 曲线', color: palette.motionCurve },
            { label: '工作点', color: palette.statusActive },
          ]}
          note="量程固定：0–10 s、0–200 m"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动初速度与时间滑块</span>，对照小车在轨道上的位置与 s-t 图上的工作点。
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
            匀速时图像是直线；加速与减速时图像弯曲，减速到零后变为水平线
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
            {JUNIOR_PRESETS.map((preset) => (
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