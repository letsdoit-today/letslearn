import { useCallback, useEffect, useRef, useState } from 'react';
import type { Line, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  FRICTION_PRESETS,
  LOAD_MAX,
  LOAD_UNIT,
  PULL_MAX,
  PULL_MIN,
  PULL_STEP,
  SURFACES,
  WEIGHT_MAX,
  WEIGHT_MIN,
  WEIGHT_STEP,
  computeFriction,
  type FrictionParams,
  type SurfaceId,
} from '@/lib/physics/frictionFactors';

const SLUG = 'friction-factors';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const GROUND_Y = 372;
const GROUND_LEFT = 56;
const GROUND_RIGHT = 444;
const BLOCK_W = 96;
const BLOCK_H = 64;
const BLOCK_CX = 236;

const WEIGHT_W = 30;
const WEIGHT_H = 20;

const SCALE_W = 58;
const SCALE_H = 28;
const SCALE_FORWARD_X = GROUND_RIGHT - SCALE_W - 8;
const SCALE_REVERSE_X = GROUND_LEFT + 8;

const BAR_LABEL_X = 548;
const BAR_LEFT = 560;
const BAR_MAX_WIDTH = 150;
const BAR_VALUE_X = 718;
const BAR_ROWS = [148, 206, 264];
const BAR_HEIGHT = 22;
const BAR_SCALE_MAX = 55;

const GAUGE_ROW = 332;
const GAUGE_LEFT = 560;
const GAUGE_MAX_WIDTH = 200;
const GAUGE_SCALE_MAX = PULL_MAX;

const fmtN = (value: number) => `${value.toFixed(1)} N`;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function headPoints(tip: [number, number], from: [number, number], size = 10, half = 5): string {
  const dx = tip[0] - from[0];
  const dy = tip[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = tip[0] - ux * size;
  const by = tip[1] - uy * size;
  const a = `${(bx - uy * half).toFixed(2)},${(by + ux * half).toFixed(2)}`;
  const b = `${(bx + uy * half).toFixed(2)},${(by - ux * half).toFixed(2)}`;
  return `${tip[0].toFixed(2)},${tip[1].toFixed(2)} ${a} ${b}`;
}

interface BarRefs {
  rect: Rect;
  label: Text;
  value: Text;
}

interface SnapContext {
  weights: Rect[];
  block: Rect;
  blockLabel: Text;
  scaleRect: Rect;
  scaleLabel: Text;
  reading: Text;
  rope: Line;
  pullLine: Line;
  pullHead: Polygon;
  pullLabel: Text;
  frictionLine: Line;
  frictionHead: Polygon;
  frictionLabel: Text;
  streaks: Line[];
  speedLabel: Text;
  pressureLabel: Text;
  bars: BarRefs[];
  gaugeBar: Rect;
  gaugeThreshold: Line;
  gaugeLabel: Text;
  gaugeValue: Text;
  surfaceNote: Text;
}

const FrictionFactors: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<FrictionParams>({
    weight: 20,
    load: 0,
    surface: 'wood',
    pull: 4,
    reverse: false,
  });
  const streakRef = useRef(0);

  const [params, setParams] = useState<FrictionParams>(paramsRef.current);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const res = computeFriction(p);
    const blockTop = GROUND_Y - BLOCK_H;
    const blockLeft = BLOCK_CX - BLOCK_W / 2;
    const blockRight = BLOCK_CX + BLOCK_W / 2;
    const midY = GROUND_Y - BLOCK_H / 2;
    const reverse = p.reverse;

    ctx.block.attr({ x: blockLeft, y: blockTop, width: BLOCK_W, height: BLOCK_H });
    ctx.blockLabel.attr({ x: BLOCK_CX, y: blockTop + BLOCK_H - 14 });
    ctx.blockLabel.text(`木块 ${p.weight} N`);

    const weightCount = Math.round(p.load / LOAD_UNIT);
    ctx.weights.forEach((rect, index) => {
      if (index < weightCount) {
        rect
          .attr({
            x: BLOCK_CX - WEIGHT_W / 2,
            y: blockTop - (index + 1) * WEIGHT_H - 2,
            width: WEIGHT_W,
            height: WEIGHT_H,
          })
          .show();
      } else {
        rect.hide();
      }
    });

    const scaleX = reverse ? SCALE_REVERSE_X : SCALE_FORWARD_X;
    ctx.scaleRect.attr({ x: scaleX, y: midY - SCALE_H / 2, width: SCALE_W, height: SCALE_H });
    ctx.scaleLabel
      .text('弹簧测力计')
      .attr({ x: scaleX + SCALE_W / 2, y: midY - SCALE_H / 2 - 10, 'text-anchor': 'middle' });
    ctx.reading
      .text(`F示 = ${fmtN(p.pull)}`)
      .attr({ x: scaleX + SCALE_W / 2, y: midY + 2, 'text-anchor': 'middle' });

    const ropeStart = reverse ? blockLeft : blockRight;
    const ropeEnd = reverse ? scaleX + SCALE_W : scaleX;
    ctx.rope.plot(ropeStart, midY, ropeEnd, midY);

    const pullSign = res.pullSign;
    const pullLen = 16 + clamp((p.pull / PULL_MAX) * 36, 0, 36);
    const pullTailX = reverse ? blockLeft - 6 : blockRight + 6;
    const pullTipX = pullTailX + pullSign * pullLen;
    ctx.pullLine.plot(pullTailX, midY - 22, pullTipX, midY - 22);
    ctx.pullHead.plot(headPoints([pullTipX, midY - 22], [pullTailX, midY - 22]));
    ctx.pullLabel
      .text(`F = ${fmtN(p.pull)}`)
      .attr({
        x: (pullTailX + pullTipX) / 2,
        y: midY - 34,
        'text-anchor': 'middle',
      });

    const frictionSign = res.frictionSign;
    const frictionLen = 16 + clamp((res.friction / BAR_SCALE_MAX) * 64, 0, 64);
    const frictionY = GROUND_Y - 10;
    const frictionTail = BLOCK_CX - frictionSign * 10;
    const frictionTip = frictionTail + frictionSign * frictionLen;
    ctx.frictionLine.plot(frictionTail, frictionY, frictionTip, frictionY);
    ctx.frictionHead.plot(headPoints([frictionTip, frictionY], [frictionTail, frictionY]));
    ctx.frictionLabel
      .text(`f = ${fmtN(res.friction)}`)
      .attr({
        x: (frictionTail + frictionTip) / 2,
        y: GROUND_Y + 26,
        'text-anchor': 'middle',
      });

    const offset = streakRef.current;
    ctx.streaks.forEach((line, index) => {
      const x = blockLeft + 6 + index * 22 + offset;
      line.plot(x, GROUND_Y + 12, x + 12, GROUND_Y + 12);
    });

    ctx.speedLabel
      .text(res.moving ? `滑动 · a = ${res.accel.toFixed(1)} m/s²` : '静止')
      .attr({ x: BLOCK_CX, y: 206, 'text-anchor': 'middle' });
    ctx.speedLabel.fill(res.moving ? palette.statusActive : palette.canvasText);

    ctx.pressureLabel
      .text(`压力 N = ${fmtN(res.normalForce)}（水平面上等于总重）`)
      .attr({ x: BLOCK_CX, y: GROUND_Y + 48, 'text-anchor': 'middle' });

    const barSpecs = [
      { label: '压力 N', value: res.normalForce, color: palette.forceNormal },
      { label: '最大静摩擦', value: res.maxStatic, color: palette.statusActive },
      { label: '滑动摩擦力', value: res.sliding, color: palette.forceFriction },
    ];
    barSpecs.forEach((spec, index) => {
      const width = clamp(
        (spec.value / BAR_SCALE_MAX) * BAR_MAX_WIDTH,
        spec.value > 0 ? 2 : 0,
        BAR_MAX_WIDTH,
      );
      const row = BAR_ROWS[index];
      const bar = ctx.bars[index];
      bar.rect.attr({
        x: BAR_LEFT,
        y: row - BAR_HEIGHT / 2,
        width,
        height: BAR_HEIGHT,
        fill: spec.color,
      });
      bar.label.text(spec.label);
      bar.value.text(fmtN(spec.value));
    });

    const gaugeWidth = clamp((p.pull / GAUGE_SCALE_MAX) * GAUGE_MAX_WIDTH, 0, GAUGE_MAX_WIDTH);
    ctx.gaugeBar.attr({
      x: GAUGE_LEFT,
      y: GAUGE_ROW - BAR_HEIGHT / 2,
      width: gaugeWidth,
      height: BAR_HEIGHT,
      fill: palette.forceApplied,
    });
    const thresholdX =
      GAUGE_LEFT + clamp((res.maxStatic / GAUGE_SCALE_MAX) * GAUGE_MAX_WIDTH, 0, GAUGE_MAX_WIDTH);
    ctx.gaugeThreshold.plot(thresholdX, GAUGE_ROW - 18, thresholdX, GAUGE_ROW + 18);
    ctx.gaugeLabel
      .text('当前拉力 F')
      .attr({ x: BAR_LABEL_X, y: GAUGE_ROW, 'text-anchor': 'end' });
    ctx.gaugeValue
      .text(`${fmtN(p.pull)} / 临界 ${fmtN(res.maxStatic)}`)
      .attr({ x: GAUGE_LEFT, y: GAUGE_ROW + 32, 'text-anchor': 'start' });

    ctx.surfaceNote
      .text(`${SURFACES[p.surface].label} · μ = ${res.mu.toFixed(2)} · μ静 = ${res.muStatic.toFixed(2)}`)
      .attr({ x: BAR_LEFT, y: 408, 'text-anchor': 'start' });
  }, []);

  useSVGScene(svgRef, (s) => {
    const group = s.group();

    group
      .rect(WIDTH, HEIGHT)
      .attr({ fill: rgba(palette.canvasBg, 0.6) });

    group
      .line(GROUND_LEFT, GROUND_Y, GROUND_RIGHT, GROUND_Y)
      .stroke({ color: palette.objectStroke, width: 3, linecap: 'round' });

    const streaks = [0, 1, 2, 3].map(() =>
      group.line(0, 0, 0, 0).stroke({ color: palette.reference, width: 2, linecap: 'round' }),
    );

    const weights = [0, 1, 2].map(() =>
      group
        .rect(0, 0)
        .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 1.5, rx: 2 })
        .hide(),
    );

    const block = group
      .rect(0, 0)
      .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2, rx: 4 });

    const blockLabel = group
      .text('')
      .attr({
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill('#ffffff');

    const scaleRect = group
      .rect(0, 0)
      .attr({ fill: palette.canvasBg, stroke: palette.objectStroke, 'stroke-width': 2, rx: 4 });
    const scaleLabel = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '10px' })
      .fill(palette.canvasText);
    const reading = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px', 'font-weight': 'bold' })
      .fill(palette.forceApplied);

    const rope = group.line(0, 0, 0, 0).stroke({ color: palette.pulleyRope, width: 2 });

    const pullLine = group.line(0, 0, 0, 0).stroke({ color: palette.forceApplied, width: 3 });
    const pullHead = group.polygon('0,0 0,0 0,0').fill(palette.forceApplied);
    const pullLabel = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
      .fill(palette.forceApplied);

    const frictionLine = group.line(0, 0, 0, 0).stroke({ color: palette.forceFriction, width: 3 });
    const frictionHead = group.polygon('0,0 0,0 0,0').fill(palette.forceFriction);
    const frictionLabel = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
      .fill(palette.forceFriction);

    const speedLabel = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
      .fill(palette.canvasText);

    const pressureLabel = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);

    group
      .text('摩擦力读数')
      .attr({
        x: 470,
        y: 96,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const bars: BarRefs[] = BAR_ROWS.map((row) => {
      const rect = group.rect(0, BAR_HEIGHT).attr({ x: BAR_LEFT, y: row - BAR_HEIGHT / 2, rx: 3 });
      const label = group
        .text('')
        .attr({
          x: BAR_LABEL_X,
          y: row,
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      const value = group
        .text('')
        .attr({
          x: BAR_VALUE_X,
          y: row,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      return { rect, label, value };
    });

    group
      .line(BAR_LEFT, GAUGE_ROW + 52, BAR_LEFT + GAUGE_MAX_WIDTH, GAUGE_ROW + 52)
      .stroke({ color: palette.reference, width: 1 });

    const gaugeBar = group
      .rect(0, BAR_HEIGHT)
      .attr({ x: GAUGE_LEFT, y: GAUGE_ROW - BAR_HEIGHT / 2, rx: 3 });
    const gaugeThreshold = group
      .line(0, 0, 0, 0)
      .stroke({ color: palette.statusActive, width: 2, dasharray: '4,3' });
    const gaugeLabel = group
      .text('')
      .attr({
        x: BAR_LABEL_X,
        y: GAUGE_ROW,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);
    const gaugeValue = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px', 'font-weight': 'bold' })
      .fill(palette.forceApplied);

    const surfaceNote = group
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);

    snapRef.current = {
      weights,
      block,
      blockLabel,
      scaleRect,
      scaleLabel,
      reading,
      rope,
      pullLine,
      pullHead,
      pullLabel,
      frictionLine,
      frictionHead,
      frictionLabel,
      streaks,
      speedLabel,
      pressureLabel,
      bars,
      gaugeBar,
      gaugeThreshold,
      gaugeLabel,
      gaugeValue,
      surfaceNote,
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      const res = computeFriction(paramsRef.current);
      if (res.moving) {
        const speed = 0.4 + Math.min(res.accel * 0.35, 2.2);
        streakRef.current -= res.pullSign * speed * (dt / 16);
        if (streakRef.current <= -22) streakRef.current += 22;
        if (streakRef.current >= 22) streakRef.current -= 22;
        draw();
      } else if (streakRef.current !== 0) {
        streakRef.current = 0;
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  const update = (patch: Partial<FrictionParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const res = computeFriction(params);

  const kpiItems: KpiItem[] = [
    { label: '压力 N', value: fmtN(res.normalForce), color: palette.forceNormal },
    { label: '当前拉力 F', value: fmtN(params.pull), color: palette.forceApplied },
    { label: '摩擦力 f', value: fmtN(res.friction), color: palette.forceFriction, hint: 'f = μN' },
    { label: '最大静摩擦', value: fmtN(res.maxStatic), color: palette.statusActive },
    {
      label: '状态',
      value: res.moving ? '滑动' : '静止',
      color: res.moving ? palette.statusActive : palette.forceNormal,
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="滑动摩擦力公式" variant="slate">
            滑动摩擦力 f = μN，其中 N 是物体对接触面的压力。水平面上拉动物体时，压力等于物体总重，
            所以叠上砝码就等于把摩擦力按同一比例放大。
          </PrincipleCard>
          <PrincipleCard title="静摩擦到滑动的临界" variant="slate">
            拉力从零开始增大时，物体先被静摩擦力拉住不动，静摩擦力的大小等于拉力。拉力超过最大静摩擦，
            物体才开始滑动，摩擦力随即降到滑动摩擦力并保持这个值。
          </PrincipleCard>
          <PrincipleCard title="摩擦力方向" variant="slate">
            摩擦力的方向总与相对运动（或相对运动趋势）方向相反。向右拉物体，摩擦力就向左；
            把拉力方向反过来，摩擦力立刻反向。
          </PrincipleCard>
          <PrincipleCard title="两个影响因素" variant="slate">
            滑动摩擦力只由压力 N 与接触面的粗糙程度（μ）决定，与接触面积、拉动的快慢无关。
            同一物体在砂纸上的摩擦力明显大于在木板上。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          滑动摩擦力 f = μN ｜ 静摩擦随拉力增大直到临界 ｜ 换接触面或叠砝码看摩擦力怎么变（向右为默认拉动方向）
        </>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {res.moving ? '拉力超过最大静摩擦 → 物体滑动' : '拉力还没超过最大静摩擦 → 物体静止'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: '拉力 F', color: palette.forceApplied },
            { label: '摩擦力 f', color: palette.forceFriction },
            { label: '压力 N', color: palette.forceNormal },
            { label: '最大静摩擦', color: palette.statusActive },
          ]}
          note="虚线为临界拉力，拉过虚线物体才开始滑动"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动自重与拉力滑块</span>，切换接触面，观察滑动摩擦力如何随正压力变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">接触面</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['wood', 'cloth', 'sandpaper'] as SurfaceId[]).map((surface) => (
              <Button
                key={surface}
                variant={params.surface === surface ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ surface })}
              >
                {SURFACES[surface].label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {SURFACES[params.surface].note}，μ = {SURFACES[params.surface].mu}
          </p>

          <ParamSlider
            label="物体自重 G"
            value={params.weight}
            min={WEIGHT_MIN}
            max={WEIGHT_MAX}
            step={WEIGHT_STEP}
            onValueChange={(v) => update({ weight: v })}
            formatValue={(v) => `${v} N`}
          />
          <ParamSlider
            label="叠加砝码"
            value={params.load}
            min={0}
            max={LOAD_MAX}
            step={LOAD_UNIT}
            onValueChange={(v) => update({ load: v })}
            formatValue={(v) => `${v} N（${Math.round(v / LOAD_UNIT)} 个）`}
          />
          <ParamSlider
            label="弹簧测力计拉力 F"
            value={params.pull}
            min={PULL_MIN}
            max={PULL_MAX}
            step={PULL_STEP}
            onValueChange={(v) => update({ pull: v })}
            formatValue={(v) => `${v} N`}
            helper={
              <p className="text-xs text-muted-foreground">
                最大静摩擦 {fmtN(res.maxStatic)}，{res.moving ? '已超过临界' : '未超过临界'}
              </p>
            }
          />

          <div className="space-y-1">
            <span className="text-sm font-medium">拉动方向</span>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={params.reverse ? 'outline' : 'default'}
                size="sm"
                onClick={() => update({ reverse: false })}
              >
                向右拉
              </Button>
              <Button
                variant={params.reverse ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ reverse: true })}
              >
                向左拉
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              摩擦力方向与拉力相反：当前摩擦力向{params.reverse ? '右' : '左'}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {FRICTION_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => setParams(preset.params)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setParams(FRICTION_PRESETS[0].params)}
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

export default FrictionFactors;