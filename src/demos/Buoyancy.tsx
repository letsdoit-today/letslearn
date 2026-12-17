import { useCallback, useEffect, useRef, useState } from 'react';
import type { G, Line, Path, Rect, Text } from '@svgdotjs/svg.js';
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
  BASE_DEPTH_CM,
  BUOYANCY_DEFAULT_PARAMS,
  BUOYANCY_MAX_FORCE,
  BUOYANCY_PRESETS,
  CONTAINER_HEIGHT_CM,
  DENSITY_MAX,
  DENSITY_MIN,
  DENSITY_STEP,
  IMMERSION_MAX,
  IMMERSION_MIN,
  IMMERSION_STEP,
  LIQUID_DENSITIES,
  LIQUID_LABELS,
  SCENARIO_LABELS,
  VOLUME_MAX,
  VOLUME_MIN,
  VOLUME_STEP,
  computeBuoyancy,
  type BuoyancyLiquidId,
  type BuoyancyParams,
  type BuoyancyScenario,
} from '@/lib/physics/buoyancy';

const SLUG = 'buoyancy';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const INNER_LEFT = 100;
const INNER_RIGHT = 400;
const INNER_TOP = 130;
const INNER_BOTTOM = 420;
const INNER_PAD = 4;
const PX_PER_CM = (INNER_BOTTOM - INNER_TOP) / CONTAINER_HEIGHT_CM;
const BASE_LEVEL_Y = INNER_BOTTOM - BASE_DEPTH_CM * PX_PER_CM;
const OBJ_CX = 250;

const SCALE_BODY = { x: 218, y: 46, w: 64, h: 58 };
const SCALE_HOOK_Y = SCALE_BODY.y + SCALE_BODY.h;
const ROPE_TOP_Y = SCALE_HOOK_Y + 10;

const BAR_LABEL_X = 548;
const BAR_LEFT = 560;
const BAR_MAX_WIDTH = 140;
const BAR_VALUE_X = BAR_LEFT + BAR_MAX_WIDTH + 8;
const BAR_ROWS = [100, 145, 190];
const BAR_HEIGHT = 22;

const CARD = { x: 470, y: 226, w: 290, h: 198 };

const fmtN = (value: number) => `${value.toFixed(1)} N`;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface BarRefs {
  rect: Rect;
  label: Text;
  value: Text;
}

interface SnapContext {
  group: G;
  fill: Rect;
  surface: Line;
  object: Rect;
  rope: Path;
  scaleGroup: G;
  reading: Text;
  riseLabel: Text;
  volumeLabel: Text;
  liquidLabel: Text;
  bars: BarRefs[];
  cardState: Text;
  cardDisplaced: Text;
  cardBuoyancy: Text;
  cardGravity: Text;
  cardExtra: Text;
}

const Buoyancy: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<BuoyancyParams>(BUOYANCY_DEFAULT_PARAMS);

  const [params, setParams] = useState<BuoyancyParams>(BUOYANCY_DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const res = computeBuoyancy(p);
    const isWeighing = p.scenario === 'weighing';

    const sidePx = Math.cbrt(p.volume) * PX_PER_CM;
    const surfaceY = INNER_BOTTOM - (BASE_DEPTH_CM + res.levelRiseCm) * PX_PER_CM;

    ctx.fill.attr({
      x: INNER_LEFT + INNER_PAD,
      y: surfaceY,
      width: INNER_RIGHT - INNER_LEFT - INNER_PAD * 2,
      height: Math.max(0, INNER_BOTTOM - surfaceY),
    });
    ctx.surface.plot(INNER_LEFT + INNER_PAD, surfaceY, INNER_RIGHT - INNER_PAD, surfaceY);

    let objectBottom: number;
    if (isWeighing) {
      objectBottom = surfaceY + res.immersionRatio * sidePx;
    } else if (res.state === 'floating') {
      objectBottom = surfaceY + res.immersionRatio * sidePx;
    } else if (res.state === 'suspended') {
      objectBottom = (surfaceY + INNER_BOTTOM) / 2 + sidePx / 2;
    } else {
      objectBottom = INNER_BOTTOM;
    }
    const objectTop = objectBottom - sidePx;

    ctx.object.attr({
      x: OBJ_CX - sidePx / 2,
      y: objectTop,
      width: sidePx,
      height: sidePx,
    });

    if (isWeighing) {
      ctx.scaleGroup.show();
      const slack = res.apparentWeight <= 0;
      const midY = (ROPE_TOP_Y + objectTop) / 2;
      ctx.rope
        .plot(
          slack
            ? `M${OBJ_CX},${ROPE_TOP_Y} Q${OBJ_CX - 16},${midY} ${OBJ_CX},${objectTop}`
            : `M${OBJ_CX},${ROPE_TOP_Y} L${OBJ_CX},${objectTop}`,
        )
        .show();
      ctx.reading.text(`F示 = ${fmtN(res.apparentWeight)}`);
    } else {
      ctx.scaleGroup.hide();
      ctx.rope.hide();
    }

    ctx.riseLabel
      .text(`液面上升 ${res.levelRiseCm.toFixed(1)} cm`)
      .attr({ x: INNER_RIGHT - 6, y: surfaceY - 8, 'text-anchor': 'end' });
    ctx.volumeLabel.text(`V = ${p.volume} cm³`);
    ctx.liquidLabel.text(
      `${LIQUID_LABELS[p.liquid]} · ρ液 = ${LIQUID_DENSITIES[p.liquid].toFixed(1)} g/cm³`,
    );

    const third = isWeighing
      ? { label: '绳张力 T', value: res.tension, color: palette.forceTension }
      : { label: '支持力 N', value: res.supportForce, color: palette.forceNormal };
    const barSpecs = [
      { label: '重力 G', value: res.gravity, color: palette.forceGravity },
      { label: '浮力 F浮', value: res.buoyancy, color: palette.forceBuoyancy },
      third,
    ];
    barSpecs.forEach((spec, index) => {
      const width = clamp((spec.value / BUOYANCY_MAX_FORCE) * BAR_MAX_WIDTH, spec.value > 0 ? 2 : 0, BAR_MAX_WIDTH);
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

    ctx.cardState.text(`状态：${res.stateLabel}`);
    ctx.cardDisplaced.text(`排开体积 V排 = ${Math.round(res.displacedVolume)} cm³`);
    ctx.cardBuoyancy.text(`浮力 F浮 = ${fmtN(res.buoyancy)}`);
    ctx.cardGravity.text(`重力 G = ${fmtN(res.gravity)}`);
    if (isWeighing) {
      ctx.cardExtra.text(`测力计 F示 = ${fmtN(res.apparentWeight)}`);
    } else if (res.state === 'sinking') {
      ctx.cardExtra.text(`支持力 N = ${fmtN(res.supportForce)}`);
    } else {
      ctx.cardExtra.text('浮力与重力二力平衡');
    }
  }, []);

  useSVGScene(svgRef, (s) => {
    const group = s.group();

    const wall = (x1: number, y1: number, x2: number, y2: number) =>
      group
        .line(x1, y1, x2, y2)
        .stroke({ color: palette.objectStroke, width: 2.5, linecap: 'round' });
    wall(INNER_LEFT, INNER_TOP, INNER_LEFT, INNER_BOTTOM);
    wall(INNER_RIGHT, INNER_TOP, INNER_RIGHT, INNER_BOTTOM);
    wall(INNER_LEFT, INNER_BOTTOM, INNER_RIGHT, INNER_BOTTOM);
    wall(INNER_LEFT, INNER_TOP, INNER_LEFT - 8, INNER_TOP - 4);
    wall(INNER_RIGHT, INNER_TOP, INNER_RIGHT + 8, INNER_TOP - 4);

    const fill = group.rect(0, 0).attr({ fill: palette.water, opacity: 0.55 });
    const surface = group
      .line(0, 0, 0, 0)
      .stroke({ color: palette.water, width: 2.5, linecap: 'round' });

    group
      .line(INNER_LEFT + INNER_PAD, BASE_LEVEL_Y, INNER_RIGHT - INNER_PAD, BASE_LEVEL_Y)
      .stroke({ color: palette.reference, width: 1, dasharray: '5,4' });
    group
      .text('初始液面')
      .attr({
        x: INNER_LEFT + 6,
        y: BASE_LEVEL_Y - 7,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.canvasText);

    const scaleGroup = group.group();
    scaleGroup
      .rect(SCALE_BODY.w, SCALE_BODY.h)
      .attr({
        x: SCALE_BODY.x,
        y: SCALE_BODY.y,
        fill: palette.canvasBg,
        stroke: palette.objectStroke,
        'stroke-width': 2,
        rx: 4,
      });
    scaleGroup
      .line(SCALE_BODY.x + 10, SCALE_BODY.y + SCALE_BODY.h - 14, SCALE_BODY.x + SCALE_BODY.w - 10, SCALE_BODY.y + SCALE_BODY.h - 14)
      .stroke({ color: palette.reference, width: 1 });
    scaleGroup
      .text('弹簧测力计')
      .attr({
        x: SCALE_BODY.x + SCALE_BODY.w + 10,
        y: SCALE_BODY.y + 4,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);
    scaleGroup
      .line(OBJ_CX, SCALE_HOOK_Y, OBJ_CX, ROPE_TOP_Y)
      .stroke({ color: palette.objectStroke, width: 2 });
    const reading = scaleGroup
      .text('')
      .attr({
        x: SCALE_BODY.x + SCALE_BODY.w + 10,
        y: SCALE_BODY.y + 30,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.forceTension);

    const rope = group
      .path('M0,0')
      .attr({ fill: 'none' })
      .stroke({ color: palette.pulleyRope, width: 2 });

    const object = group
      .rect(0, 0)
      .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2, rx: 3 });

    const riseLabel = group
      .text('')
      .attr({
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.canvasText);

    const volumeLabel = group
      .text('')
      .attr({
        x: OBJ_CX,
        y: 452,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const liquidLabel = group
      .text('')
      .attr({
        x: OBJ_CX,
        y: 472,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.canvasText);

    group
      .text('受力与状态')
      .attr({
        x: CARD.x,
        y: 62,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const bars: BarRefs[] = BAR_ROWS.map((row) => {
      const rect = group
        .rect(0, BAR_HEIGHT)
        .attr({ x: BAR_LEFT, y: row - BAR_HEIGHT / 2, rx: 3 });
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
      .rect(CARD.w, CARD.h)
      .attr({
        x: CARD.x,
        y: CARD.y,
        rx: 6,
        fill: rgba('#ffffff', 0.85),
        stroke: palette.reference,
        'stroke-width': 1,
      });

    group
      .text('状态判定')
      .attr({
        x: CARD.x + 16,
        y: CARD.y + 24,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const cardLines = [0, 1, 2, 3, 4].map((index) =>
      group
        .text('')
        .attr({
          x: CARD.x + 16,
          y: CARD.y + 56 + index * 28,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '12px',
        })
        .fill(palette.canvasText),
    );

    snapRef.current = {
      group,
      fill,
      surface,
      object,
      rope,
      scaleGroup,
      reading,
      riseLabel,
      volumeLabel,
      liquidLabel,
      bars,
      cardState: cardLines[0],
      cardDisplaced: cardLines[1],
      cardBuoyancy: cardLines[2],
      cardGravity: cardLines[3],
      cardExtra: cardLines[4],
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<BuoyancyParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const res = computeBuoyancy(params);
  const isWeighing = params.scenario === 'weighing';

  const kpiItems: KpiItem[] = [
    { label: '重力 G', value: fmtN(res.gravity), color: palette.forceGravity },
    { label: '浮力 F浮', value: fmtN(res.buoyancy), color: palette.forceBuoyancy, hint: 'F浮 = ρ液 g V排' },
    { label: '排开液体重', value: fmtN(res.displacedWeight) },
    { label: '排开体积 V排', value: `${Math.round(res.displacedVolume)} cm³` },
    { label: '状态', value: res.stateLabel, color: palette.statusActive },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="阿基米德原理" variant="slate">
            浸在液体中的物体受到向上的浮力，浮力大小等于它排开液体所受的重力：F浮 = ρ液 g V排。
          </PrincipleCard>
          <PrincipleCard title="称重法测浮力" variant="slate">
            用弹簧测力计吊住物体，读出空气中的示数 G 与浸入后的示数 F示，则 F浮 = G − F示。
          </PrincipleCard>
          <PrincipleCard title="浮沉条件" variant="slate">
            ρ物 &lt; ρ液 时漂浮，F浮 = G；ρ物 = ρ液 时悬浮，F浮 = G；ρ物 &gt; ρ液 时下沉，F浮 &lt; G，底部还要提供支持力。
          </PrincipleCard>
          <PrincipleCard title="浮力与液体密度" variant="slate">
            排开体积相同时，液体密度越大浮力越大；完全浸没后继续下沉，浮力不再变化。
          </PrincipleCard>
        </>
      }
      reference={
        <>浮力等于排开液体的重力 ｜ 漂浮时浮力等于重力（拖动滑块并切换液体与浸入比例，观察测力计示数与液面变化）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {isWeighing ? '称重法 F示 = G − F浮' : '浮沉状态由密度关系判定'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: '重力 G', color: palette.forceGravity },
            { label: '浮力 F浮', color: palette.forceBuoyancy },
            isWeighing
              ? { label: '绳张力 T', color: palette.forceTension }
              : { label: '支持力 N', color: palette.forceNormal },
          ]}
          note={isWeighing ? '测力计示数随浸入比例减小' : '浸入体积由密度比决定'}
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动密度与浸入比例滑块</span>，切换液体，观察测力计示数与浮沉状态的变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">浮力场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {(['weighing', 'state'] as BuoyancyScenario[]).map((scenario) => (
              <Button
                key={scenario}
                variant={params.scenario === scenario ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ scenario })}
              >
                {SCENARIO_LABELS[scenario]}
              </Button>
            ))}
          </div>

          <ParamSlider
            label="物体密度 ρ物"
            value={params.density}
            min={DENSITY_MIN}
            max={DENSITY_MAX}
            step={DENSITY_STEP}
            onValueChange={(v) => update({ density: Number(v.toFixed(1)) })}
            formatValue={(v) => `${v.toFixed(1)} g/cm³`}
          />
          <ParamSlider
            label="物体体积 V"
            value={params.volume}
            min={VOLUME_MIN}
            max={VOLUME_MAX}
            step={VOLUME_STEP}
            onValueChange={(v) => update({ volume: v })}
            formatValue={(v) => `${v} cm³`}
          />

          <div className="space-y-1">
            <span className="text-sm font-medium">液体种类</span>
            <div className="grid grid-cols-3 gap-2">
              {(['alcohol', 'water', 'saltwater'] as BuoyancyLiquidId[]).map((liquid) => (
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
              ρ液 = {LIQUID_DENSITIES[params.liquid].toFixed(1)} g/cm³
            </p>
          </div>

          <ParamSlider
            label="浸入比例"
            value={params.immersion}
            min={IMMERSION_MIN}
            max={IMMERSION_MAX}
            step={IMMERSION_STEP}
            disabled={!isWeighing}
            onValueChange={(v) => update({ immersion: v })}
            formatValue={(v) => `${v}%`}
            helper={
              !isWeighing ? (
                <p className="text-xs text-muted-foreground">
                  释放后浸入体积由密度比决定，此滑块仅在称重法中可用
                </p>
              ) : params.density < LIQUID_DENSITIES[params.liquid] ? (
                <p className="text-xs text-muted-foreground">
                  ρ物 &lt; ρ液：物体最多浸入 {Math.round((params.density / LIQUID_DENSITIES[params.liquid]) * 100)}
                  %，再多浸入会浮起，测力计示数为 0
                </p>
              ) : undefined
            }
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {BUOYANCY_PRESETS.map((preset) => (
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
              onClick={() => setParams(BUOYANCY_DEFAULT_PARAMS)}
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

export default Buoyancy;