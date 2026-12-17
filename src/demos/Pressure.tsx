import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, G, Line, Path, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  DEPTH_MAX,
  DEPTH_MIN,
  DEPTH_STEP,
  FORCE_MAX,
  FORCE_MIN,
  FORCE_STEP,
  LIQUID_DENSITIES,
  LIQUID_LABELS,
  PLACEMENT_LABELS,
  PRESSURE_DEFAULT_PARAMS,
  PRESSURE_MAX,
  PRESSURE_PRESETS,
  SOLID_AREAS,
  computeLiquid,
  computeSolid,
  type LiquidId,
  type Placement,
  type PressureParams,
} from '@/lib/physics/pressure';

const SLUG = 'pressure';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const GROUND_Y = 400;
const BLOCK_CX = 250;
const GROUND_LEFT = 80;
const GROUND_RIGHT = 440;

const BLOCK_DIMS: Record<Placement, { w: number; h: number }> = {
  flat: { w: 160, h: 60 },
  side: { w: 80, h: 120 },
  upright: { w: 40, h: 240 },
};

const BAR_BASELINE = 390;
const BAR_WIDTH = 56;
const BAR_XS = [512, 612, 712];
const BAR_MAX_HEIGHT = 260;
const BAR_MAX_PRESSURE = 10000;

const LIQ_LEFT = 110;
const LIQ_RIGHT = 400;
const LIQ_TOP = 120;
const LIQ_BOTTOM = 420;
const LIQ_INNER_PAD = 6;
const PROBE_X = 250;

const GRAPH_LEFT = 460;
const GRAPH_RIGHT = 760;
const GRAPH_TOP = 90;
const GRAPH_BOTTOM = 420;

const gx = (depth: number) => GRAPH_LEFT + (depth / DEPTH_MAX) * (GRAPH_RIGHT - GRAPH_LEFT);
const gy = (pressure: number) => GRAPH_BOTTOM - (pressure / PRESSURE_MAX) * (GRAPH_BOTTOM - GRAPH_TOP);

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

const fmtPa = (value: number) => `${Math.round(value)} Pa`;

interface BarRefs {
  rect: Rect;
  value: Text;
}

interface SolidRefs {
  group: G;
  block: Rect;
  indent: Path;
  forceLine: Line;
  forceHead: Polygon;
  forceLabel: Text;
  areaLabel: Text;
  bars: BarRefs[];
}

interface LiquidRefs {
  group: G;
  fill: Rect;
  surface: Line;
  probe: G;
  depthLine: Path;
  depthLabel: Text;
  curve: Path;
  point: Circle;
  guideV: Path;
  guideH: Path;
  pointLabel: Text;
}

interface SnapContext {
  solid: SolidRefs;
  liquid: LiquidRefs;
}

const Pressure: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<PressureParams>(PRESSURE_DEFAULT_PARAMS);

  const [params, setParams] = useState<PressureParams>(PRESSURE_DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const isSolid = p.mode === 'solid';

    if (isSolid) {
      ctx.solid.group.show();
      ctx.liquid.group.hide();

      const st = computeSolid(p.force, p.placement);
      const dims = BLOCK_DIMS[p.placement];
      const indent = clamp(2 + (Math.sqrt(st.pressure) / Math.sqrt(BAR_MAX_PRESSURE)) * 14, 2, 16);
      const blockBottom = GROUND_Y + indent;
      const blockLeft = BLOCK_CX - dims.w / 2;
      const blockTop = blockBottom - dims.h;

      ctx.solid.block.attr({
        x: blockLeft,
        y: blockTop,
        width: dims.w,
        height: dims.h,
      });

      ctx.solid.indent.plot(
        `M${blockLeft.toFixed(2)},${GROUND_Y} L${(blockLeft + dims.w).toFixed(2)},${GROUND_Y}`,
      );

      const arrowTop = blockTop - 64;
      const arrowTip = blockTop - 2;
      ctx.solid.forceLine.plot(BLOCK_CX, arrowTop, BLOCK_CX, arrowTip);
      ctx.solid.forceHead.plot(headPoints([BLOCK_CX, arrowTip], [BLOCK_CX, arrowTop]));
      ctx.solid.forceLabel
        .text(`F = ${p.force} N`)
        .attr({ x: BLOCK_CX + 12, y: arrowTop - 2, 'text-anchor': 'start' });
      ctx.solid.areaLabel
        .text(`S = ${st.areaCm2} cm²`)
        .attr({ x: BLOCK_CX, y: GROUND_Y + 40, 'text-anchor': 'middle' });

      const placements: Placement[] = ['flat', 'side', 'upright'];
      placements.forEach((placement, index) => {
        const pressure = computeSolid(p.force, placement).pressure;
        const height = clamp((pressure / BAR_MAX_PRESSURE) * BAR_MAX_HEIGHT, 4, BAR_MAX_HEIGHT);
        const bar = ctx.solid.bars[index];
        const active = placement === p.placement;
        bar.rect.attr({
          x: BAR_XS[index],
          y: BAR_BASELINE - height,
          width: BAR_WIDTH,
          height,
          opacity: active ? 1 : 0.4,
        });
        bar.rect.stroke({
          color: active ? palette.statusActive : palette.motionCurve,
          width: active ? 2 : 1,
        });
        bar.value
          .text(fmtPa(pressure))
          .attr({ x: BAR_XS[index] + BAR_WIDTH / 2, y: BAR_BASELINE - height - 12, opacity: active ? 1 : 0.6 });
      });
      return;
    }

    ctx.solid.group.hide();
    ctx.liquid.group.show();

    const st = computeLiquid(p.liquid, p.depth);
    const liquidH = (p.depth / DEPTH_MAX) * (LIQ_BOTTOM - LIQ_TOP);
    const surfaceY = LIQ_BOTTOM - liquidH;

    ctx.liquid.fill.attr({
      x: LIQ_LEFT + LIQ_INNER_PAD,
      y: surfaceY,
      width: LIQ_RIGHT - LIQ_LEFT - LIQ_INNER_PAD * 2,
      height: Math.max(0, liquidH),
    });

    if (liquidH > 1) {
      ctx.liquid.surface
        .plot(
          LIQ_LEFT + LIQ_INNER_PAD,
          surfaceY,
          LIQ_RIGHT - LIQ_INNER_PAD,
          surfaceY,
        )
        .show();
    } else {
      ctx.liquid.surface.hide();
    }

    if (p.depth >= 12) {
      ctx.liquid.probe.center(PROBE_X, LIQ_BOTTOM - 46).show();
    } else {
      ctx.liquid.probe.hide();
    }

    ctx.liquid.depthLine
      .plot(
        `M${(LIQ_RIGHT - 24).toFixed(2)},${surfaceY.toFixed(2)} L${(LIQ_RIGHT - 24).toFixed(2)},${LIQ_BOTTOM}`,
      )
      .show();
    ctx.liquid.depthLabel
      .text(`h = ${p.depth} cm`)
      .attr({ x: LIQ_RIGHT - 32, y: (surfaceY + LIQ_BOTTOM) / 2, 'text-anchor': 'end' });

    const pMax = computeLiquid(p.liquid, DEPTH_MAX).pressure;
    ctx.liquid.curve.plot(`M${gx(0)},${gy(0)} L${gx(DEPTH_MAX)},${gy(pMax)}`);

    const px = gx(p.depth);
    const py = gy(st.pressure);
    ctx.liquid.point.center(px, py);
    ctx.liquid.guideV.plot(`M${px},${GRAPH_BOTTOM} L${px},${py}`);
    ctx.liquid.guideH.plot(`M${GRAPH_LEFT},${py} L${px},${py}`);
    ctx.liquid.pointLabel
      .text(`${p.depth} cm / ${fmtPa(st.pressure)}`)
      .attr({ x: clamp(px + 8, GRAPH_LEFT, GRAPH_RIGHT - 92), y: clamp(py - 10, GRAPH_TOP, GRAPH_BOTTOM - 10) });
  }, []);

  useSVGScene(svgRef, (s) => {
    const solidGroup = s.group();

    solidGroup
      .line(GROUND_LEFT, GROUND_Y, GROUND_RIGHT, GROUND_Y)
      .stroke({ color: palette.objectStroke, width: 4, linecap: 'round' });

    const block = solidGroup
      .rect(160, 60)
      .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2, rx: 3 });

    const indent = solidGroup
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.statusActive, 'stroke-width': 2, 'stroke-dasharray': '5 4' });

    const forceLine = solidGroup.line(BLOCK_CX, 0, BLOCK_CX, 0);
    forceLine.stroke({ color: palette.forceNormal, width: 3 });
    const forceHead = solidGroup.polygon('0,0 0,0 0,0').fill(palette.forceNormal);
    const forceLabel = solidGroup
      .text('')
      .attr({
        'font-size': '13px',
        'font-weight': 'bold',
        'dominant-baseline': 'middle',
      })
      .fill(palette.forceNormal);

    const areaLabel = solidGroup
      .text('')
      .attr({
        'font-size': '12px',
        'font-weight': 'bold',
        'dominant-baseline': 'middle',
      })
      .fill(palette.canvasText);

    solidGroup
      .text('同一压力下三种放置的压强对比')
      .attr({
        x: (BAR_XS[0] + BAR_XS[2] + BAR_WIDTH) / 2,
        y: 76,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    solidGroup
      .line(BAR_XS[0] - 8, BAR_BASELINE, BAR_XS[2] + BAR_WIDTH + 8, BAR_BASELINE)
      .stroke({ color: palette.reference, width: 1 });

    const placements: Placement[] = ['flat', 'side', 'upright'];
    const bars: BarRefs[] = placements.map((placement, index) => {
      const rect = solidGroup
        .rect(BAR_WIDTH, 0)
        .attr({ x: BAR_XS[index], y: BAR_BASELINE, fill: palette.motionCurve, rx: 3 });
      solidGroup
        .text(PLACEMENT_LABELS[placement])
        .attr({
          x: BAR_XS[index] + BAR_WIDTH / 2,
          y: BAR_BASELINE + 16,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      solidGroup
        .text(`${SOLID_AREAS[placement]} cm²`)
        .attr({
          x: BAR_XS[index] + BAR_WIDTH / 2,
          y: BAR_BASELINE + 32,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '10px',
        })
        .fill(palette.reference);
      const value = solidGroup
        .text('')
        .attr({
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      return { rect, value };
    });

    const liquidGroup = s.group();

    const wall = (x1: number, y1: number, x2: number, y2: number) =>
      liquidGroup
        .line(x1, y1, x2, y2)
        .stroke({ color: palette.objectStroke, width: 2.5, linecap: 'round' });
    wall(LIQ_LEFT, LIQ_TOP, LIQ_LEFT, LIQ_BOTTOM);
    wall(LIQ_RIGHT, LIQ_TOP, LIQ_RIGHT, LIQ_BOTTOM);
    wall(LIQ_LEFT, LIQ_BOTTOM, LIQ_RIGHT, LIQ_BOTTOM);

    const fill = liquidGroup.rect(0, 0).attr({ fill: palette.water, opacity: 0.55 });

    const surface = liquidGroup
      .line(0, 0, 0, 0)
      .stroke({ color: palette.water, width: 2.5, linecap: 'round' });

    for (let d = 0; d <= DEPTH_MAX; d += 10) {
      const y = LIQ_BOTTOM - (d / DEPTH_MAX) * (LIQ_BOTTOM - LIQ_TOP);
      liquidGroup
        .line(LIQ_LEFT - 12, y, LIQ_LEFT - 4, y)
        .stroke({ color: palette.reference, width: 1 });
      liquidGroup
        .text(`${d}`)
        .attr({
          x: LIQ_LEFT - 16,
          y,
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'font-size': '10px',
        })
        .fill(palette.reference);
    }

    const probe = liquidGroup.group();
    probe
      .circle(16)
      .center(0, 0)
      .attr({ fill: palette.canvasBg, stroke: palette.forceNormal, 'stroke-width': 2 });
    probe
      .text('P')
      .attr({
        x: 0,
        y: 0,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.forceNormal);
    const probeDirs: [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    probeDirs.forEach(([dx, dy]) => {
      const tip: [number, number] = [dx * 34, dy * 34];
      const from: [number, number] = [dx * 10, dy * 10];
      probe.line(from[0], from[1], tip[0], tip[1]).stroke({ color: palette.forceNormal, width: 2 });
      probe.polygon(headPoints(tip, from, 8, 4)).fill(palette.forceNormal);
    });

    const depthLine = liquidGroup
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
    const depthLabel = liquidGroup
      .text('')
      .attr({
        'font-size': '11px',
        'font-weight': 'bold',
        'dominant-baseline': 'middle',
      })
      .fill(palette.canvasText);

    liquidGroup
      .text('同一深度各方向压强相等 · 与容器形状无关')
      .attr({
        x: (LIQ_LEFT + LIQ_RIGHT) / 2,
        y: LIQ_BOTTOM + 30,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);

    liquidGroup
      .text('p-h 图像')
      .attr({
        x: (GRAPH_LEFT + GRAPH_RIGHT) / 2,
        y: 68,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    liquidGroup
      .line(GRAPH_LEFT, GRAPH_BOTTOM, GRAPH_RIGHT, GRAPH_BOTTOM)
      .stroke({ color: palette.reference, width: 1.5 });
    liquidGroup
      .line(GRAPH_LEFT, GRAPH_BOTTOM, GRAPH_LEFT, GRAPH_TOP)
      .stroke({ color: palette.reference, width: 1.5 });

    for (let d = 0; d <= DEPTH_MAX; d += 10) {
      const x = gx(d);
      liquidGroup
        .line(x, GRAPH_BOTTOM, x, GRAPH_BOTTOM + 5)
        .stroke({ color: palette.reference, width: 1 });
      liquidGroup
        .text(`${d}`)
        .attr({
          x,
          y: GRAPH_BOTTOM + 17,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '10px',
        })
        .fill(palette.reference);
    }
    for (let pVal = 0; pVal <= PRESSURE_MAX; pVal += 800) {
      const y = gy(pVal);
      liquidGroup
        .line(GRAPH_LEFT - 5, y, GRAPH_LEFT, y)
        .stroke({ color: palette.reference, width: 1 });
      liquidGroup
        .text(`${pVal}`)
        .attr({
          x: GRAPH_LEFT - 10,
          y,
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'font-size': '10px',
        })
        .fill(palette.reference);
    }
    liquidGroup
      .text('h / cm')
      .attr({
        x: GRAPH_RIGHT,
        y: GRAPH_BOTTOM + 32,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);
    liquidGroup
      .text('p / Pa')
      .attr({
        x: GRAPH_LEFT + 6,
        y: GRAPH_TOP - 14,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    const curve = liquidGroup
      .path('M0,0')
      .stroke({ color: palette.motionCurve, width: 2.5, linecap: 'round' });
    const guideV = liquidGroup
      .path('M0,0')
      .stroke({ color: palette.reference, width: 1, dasharray: '4,4' });
    const guideH = liquidGroup
      .path('M0,0')
      .stroke({ color: palette.reference, width: 1, dasharray: '4,4' });
    const point = liquidGroup
      .circle(12)
      .center(GRAPH_LEFT, GRAPH_BOTTOM)
      .attr({ fill: palette.statusActive, stroke: '#ffffff', 'stroke-width': 2 });
    const pointLabel = liquidGroup
      .text('')
      .attr({
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    snapRef.current = {
      solid: { group: solidGroup, block, indent, forceLine, forceHead, forceLabel, areaLabel, bars },
      liquid: {
        group: liquidGroup,
        fill,
        surface,
        probe,
        depthLine,
        depthLabel,
        curve,
        point,
        guideV,
        guideH,
        pointLabel,
      },
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<PressureParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const solidState = computeSolid(params.force, params.placement);
  const liquidState = computeLiquid(params.liquid, params.depth);

  const kpiItems: KpiItem[] =
    params.mode === 'solid'
      ? [
          { label: '压力 F', value: `${params.force} N`, color: palette.forceNormal },
          { label: '受力面积 S', value: `${solidState.areaCm2} cm²` },
          { label: '压强 p', value: fmtPa(solidState.pressure), color: palette.statusActive, hint: 'p = F / S' },
          { label: '放置方式', value: PLACEMENT_LABELS[params.placement] },
        ]
      : [
          { label: '液体', value: LIQUID_LABELS[params.liquid] },
          {
            label: '密度 ρ',
            value: `${LIQUID_DENSITIES[params.liquid]} g/cm³`,
            color: palette.water,
          },
          { label: '深度 h', value: `${params.depth} cm` },
          { label: '压强 p', value: fmtPa(liquidState.pressure), color: palette.statusActive, hint: 'p = ρgh' },
        ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="固体压强" variant="slate">
            压力一定时，受力面积越小压强越大，所以刀要磨薄、图钉要做得尖；受力面积一定时，压力越大压强越大，所以重物压得更实。
          </PrincipleCard>
          <PrincipleCard title="液体压强" variant="slate">
            液体压强只与液体密度和深度有关：p = ρgh。深度指从液面到该点的竖直距离，与容器粗细、形状无关。
          </PrincipleCard>
          <PrincipleCard title="同一深度各向相等" variant="slate">
            同一深度处，液体向各个方向的压强都相等，探头无论朝哪个方向放置，读数都相同。
          </PrincipleCard>
          <PrincipleCard title="与容器形状无关" variant="slate">
            同样深度、同样液体，无论容器是细管还是大桶，底部压强都一样；只有液体的密度和深度决定压强。
          </PrincipleCard>
        </>
      }
      reference={
        <>压力一定时受力面积越大压强越小 ｜ 同种液体深度越大压强越大（拖动滑块并切换放置方式，观察压痕与读数变化）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {params.mode === 'solid' ? '固体压强 p = F / S' : '液体压强 p = ρgh'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={
            params.mode === 'solid'
              ? [
                  { label: '压力 F', color: palette.forceNormal },
                  { label: '压痕', color: palette.statusActive },
                  { label: '压强对比', color: palette.motionCurve },
                ]
              : [
                  { label: '液体', color: palette.water },
                  { label: '压强方向', color: palette.forceNormal },
                  { label: '工作点', color: palette.statusActive },
                  { label: 'p-h 直线', color: palette.motionCurve },
                ]
          }
          note={params.mode === 'solid' ? '受力面积由放置方式决定' : '压强只由密度与深度决定'}
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动压力或深度滑块</span>，切换固体/液体模型与放置方式，观察压痕深度与压强读数。
          </OperationHint>
          <h3 className="text-lg font-semibold">压强模型</h3>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={params.mode === 'solid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => update({ mode: 'solid' })}
            >
              固体压强
            </Button>
            <Button
              variant={params.mode === 'liquid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => update({ mode: 'liquid' })}
            >
              液体压强
            </Button>
          </div>

          {params.mode === 'solid' ? (
            <div className="space-y-3">
              <ParamSlider
                label="压力 F"
                value={params.force}
                min={FORCE_MIN}
                max={FORCE_MAX}
                step={FORCE_STEP}
                onValueChange={(v) => update({ force: v })}
                formatValue={(v) => `${v} N`}
              />
              <div className="space-y-1">
                <span className="text-sm font-medium">放置方式</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['flat', 'side', 'upright'] as Placement[]).map((placement) => (
                    <Button
                      key={placement}
                      variant={params.placement === placement ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ placement })}
                    >
                      {PLACEMENT_LABELS[placement]}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  受力面积 {SOLID_AREAS[params.placement]} cm²，压力不变时面积越小压强越大
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-sm font-medium">液体种类</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['alcohol', 'water', 'saltwater'] as LiquidId[]).map((liquid) => (
                    <Button
                      key={liquid}
                      variant={params.liquid === liquid ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ liquid })}
                    >
                      {LIQUID_LABELS[liquid]}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  ρ = {LIQUID_DENSITIES[params.liquid]} g/cm³
                </p>
              </div>
              <ParamSlider
                label="深度 h"
                value={params.depth}
                min={DEPTH_MIN}
                max={DEPTH_MAX}
                step={DEPTH_STEP}
                onValueChange={(v) => update({ depth: v })}
                formatValue={(v) => `${v} cm`}
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {PRESSURE_PRESETS.map((preset) => (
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
              onClick={() => setParams(PRESSURE_DEFAULT_PARAMS)}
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

export default Pressure;