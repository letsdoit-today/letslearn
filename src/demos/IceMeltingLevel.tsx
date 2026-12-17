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
  ICE_MELTING_PRESETS,
  ICE_VOLUME_MAX,
  ICE_VOLUME_MIN,
  ICE_VOLUME_STEP,
  IM_LIQUIDS,
  PROGRESS_MAX,
  PROGRESS_MIN,
  PROGRESS_STEP,
  computeIceMelting,
  type ImLiquid,
  type ImParams,
} from '@/lib/physics/iceMeltingLevel';

const SLUG = 'ice-melting-level';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const DEFAULT_PARAMS: ImParams = {
  liquid: 'water',
  iceVolume: 100,
  progress: 0,
  sunk: false,
};

const CONTAINER = { x: 190, y: 130, w: 230, h: 310 };
const CONTAINER_BOTTOM = CONTAINER.y + CONTAINER.h;
const PX_PER_CM = CONTAINER.w / 10;
const BASE_SURFACE_Y = 300;

const BAR_LABEL_X = 458;
const BAR_LEFT = 470;
const BAR_MAX_WIDTH = 150;
const BAR_VALUE_X = BAR_LEFT + BAR_MAX_WIDTH + 10;
const BAR_ROWS = [152, 206, 260];
const BAR_HEIGHT = 22;
const VOLUME_SCALE_MAX = ICE_VOLUME_MAX;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const fmtCm3 = (value: number) => `${Math.round(value)} cm³`;

const TREND_LABELS: Record<'up' | 'down' | 'same', string> = {
  up: '液面升高',
  down: '液面降低',
  same: '液面不变',
};

function headPoints(tip: [number, number], from: [number, number], size = 8, half = 4): string {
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
  liquid: Rect;
  surface: Line;
  baseLine: Line;
  ice: Rect;
  iceLabel: Text;
  deltaLine: Line;
  deltaHead: Polygon;
  deltaLabel: Text;
  bars: BarRefs[];
  conclusion: Text;
  conclusionSub: Text;
}

const IceMeltingLevel: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<ImParams>(DEFAULT_PARAMS);

  const [params, setParams] = useState<ImParams>(DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const res = computeIceMelting(p);

    const surfaceY = BASE_SURFACE_Y - res.levelDeltaCm * PX_PER_CM;
    ctx.liquid.attr({
      x: CONTAINER.x + 3,
      y: surfaceY,
      width: CONTAINER.w - 6,
      height: Math.max(0, CONTAINER_BOTTOM - 3 - surfaceY),
    });
    ctx.surface.plot(CONTAINER.x + 3, surfaceY, CONTAINER.x + CONTAINER.w - 3, surfaceY);

    const sidePx = Math.cbrt(Math.max(res.iceRemainingVolume, 0.001)) * PX_PER_CM;
    const submerged = res.floating ? (res.liquidDensity > 0 ? (0.9 / res.liquidDensity) * sidePx : sidePx) : sidePx;
    const iceBottom = res.floating ? surfaceY + submerged : CONTAINER_BOTTOM - 6;
    const iceTop = iceBottom - sidePx;
    const iceLeft = CONTAINER.x + CONTAINER.w / 2 - sidePx / 2;

    if (res.iceRemainingVolume > 0.5) {
      ctx.ice.show().attr({ x: iceLeft, y: iceTop, width: sidePx, height: sidePx });
      ctx.iceLabel
        .show()
        .text(`冰块 ${fmtCm3(res.iceRemainingVolume)}`)
        .attr({ x: iceLeft + sidePx / 2, y: iceTop - 12, 'text-anchor': 'middle' });
    } else {
      ctx.ice.hide();
      ctx.iceLabel.hide();
    }

    const deltaPx = res.levelDeltaCm * PX_PER_CM;
    const visualPx = deltaPx === 0 ? 0 : Math.sign(deltaPx) * Math.max(Math.abs(deltaPx), 8);
    const arrowX = CONTAINER.x + CONTAINER.w + 16;
    if (visualPx === 0) {
      ctx.deltaLine.plot(arrowX - 10, BASE_SURFACE_Y, arrowX + 10, BASE_SURFACE_Y);
      ctx.deltaHead.plot('0,0 0,0 0,0');
      ctx.deltaLabel
        .text('Δh = 0.00 cm')
        .attr({ x: arrowX + 16, y: BASE_SURFACE_Y, 'text-anchor': 'start' });
    } else {
      const tipY = BASE_SURFACE_Y - visualPx;
      ctx.deltaLine.plot(arrowX, BASE_SURFACE_Y, arrowX, tipY);
      ctx.deltaHead.plot(headPoints([arrowX, tipY], [arrowX, BASE_SURFACE_Y]));
      ctx.deltaLabel
        .text(`Δh = ${res.levelDeltaCm > 0 ? '+' : ''}${res.levelDeltaCm.toFixed(2)} cm`)
        .attr({ x: arrowX + 14, y: tipY, 'text-anchor': 'start' });
    }

    const barSpecs = [
      { label: '初始排开体积', value: res.initialDisplacedVolume, color: palette.forceBuoyancy },
      { label: '当前排开体积', value: res.displacedVolume, color: palette.water },
      { label: '全部融化后水量', value: res.finalMeltWaterVolume, color: palette.forceApplied },
    ];
    barSpecs.forEach((spec, index) => {
      const width = clamp((spec.value / VOLUME_SCALE_MAX) * BAR_MAX_WIDTH, 2, BAR_MAX_WIDTH);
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
      bar.value.text(fmtCm3(spec.value));
    });

    ctx.conclusion
      .text(`${TREND_LABELS[res.trend]}：融化所得水体积 ${fmtCm3(res.finalMeltWaterVolume)}`)
      .attr({ x: BAR_LEFT, y: 318, 'text-anchor': 'start' });
    ctx.conclusionSub
      .text(`对比冰块原本排开的 ${fmtCm3(res.initialDisplacedVolume)}`)
      .attr({ x: BAR_LEFT, y: 342, 'text-anchor': 'start' });
  }, []);

  useSVGScene(svgRef, (s) => {
    s.rect(WIDTH, HEIGHT).attr({ fill: rgba(palette.canvasBg, 0.6) });

    s.rect(CONTAINER.w, CONTAINER.h)
      .attr({ x: CONTAINER.x, y: CONTAINER.y, rx: 4 })
      .fill(rgba(palette.canvasBg, 0.9))
      .stroke({ color: palette.objectStroke, width: 2 });

    const liquid = s
      .rect(0, 0)
      .attr({ x: CONTAINER.x + 3, y: BASE_SURFACE_Y })
      .fill(rgba(palette.water, 0.5));
    const surface = s
      .line(0, 0, 0, 0)
      .stroke({ color: palette.forceBuoyancy, width: 2 });
    const baseLine = s
      .line(CONTAINER.x + 3, BASE_SURFACE_Y, CONTAINER.x + CONTAINER.w - 3, BASE_SURFACE_Y)
      .stroke({ color: palette.reference, width: 1.5, dasharray: '5,4' });

    const ice = s
      .rect(0, 0)
      .attr({ rx: 3 })
      .fill(rgba(palette.lensGlass, 0.95))
      .stroke({ color: palette.lensBody, width: 2 });
    const iceLabel = s
      .text('')
      .attr({
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const deltaLine = s
      .line(0, 0, 0, 0)
      .stroke({ color: palette.statusActive, width: 2, linecap: 'round' });
    const deltaHead = s.polygon('0,0 0,0 0,0').fill(palette.statusActive);
    const deltaLabel = s
      .text('')
      .attr({
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.statusActive);

    s.text('初始液面')
      .attr({
        x: CONTAINER.x + 6,
        y: BASE_SURFACE_Y - 10,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    s.text('体积对比（cm³）')
      .attr({
        x: BAR_LEFT,
        y: 106,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const bars: BarRefs[] = BAR_ROWS.map((row) => {
      const rect = s.rect(0, BAR_HEIGHT).attr({ x: BAR_LEFT, y: row - BAR_HEIGHT / 2, rx: 3 });
      const label = s
        .text('')
        .attr({
          x: BAR_LABEL_X,
          y: row,
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      const value = s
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

    const conclusion = s
      .text('')
      .attr({
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.statusActive);
    const conclusionSub = s
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);

    snapRef.current = {
      liquid,
      surface,
      baseLine,
      ice,
      iceLabel,
      deltaLine,
      deltaHead,
      deltaLabel,
      bars,
      conclusion,
      conclusionSub,
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<ImParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const res = computeIceMelting(params);

  const kpiItems: KpiItem[] = [
    { label: '液体密度', value: `${res.liquidDensity} g/cm³`, color: palette.water },
    { label: '初始排开体积', value: fmtCm3(res.initialDisplacedVolume), color: palette.forceBuoyancy },
    { label: '融化后水体积', value: fmtCm3(res.finalMeltWaterVolume), color: palette.forceApplied },
    {
      label: '液面变化 Δh',
      value: `${res.levelDeltaCm > 0 ? '+' : ''}${res.levelDeltaCm.toFixed(2)} cm`,
      color: palette.statusActive,
    },
    { label: '结论', value: TREND_LABELS[res.trend], color: palette.statusActive },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="漂浮时浮力等于重力" variant="slate">
            冰块漂浮在液面上，浮力与重力平衡，于是排开液体的质量等于冰块的质量。
            把这条关系和体积公式连起来，就能算出冰块排开了多少体积的液体。
          </PrincipleCard>
          <PrincipleCard title="融化不改变化学组成" variant="slate">
            冰块融化成水，质量不变、密度从 0.9 g/cm³ 变成 1 g/cm³，所以融化所得水的体积
            等于冰质量的 1/ρ水，比冰块自身体积小一些。
          </PrincipleCard>
          <PrincipleCard title="比较两个体积就能判断液面" variant="slate">
            液面升降只看两个体积谁大：融化所得水的体积与冰块原本排开的液体体积。
            前者大则液面升高，相等则不变，小则降低。这条推理不需要记住结论。
          </PrincipleCard>
          <PrincipleCard title="三种液体给出三种结果" variant="slate">
            浮在水面上时两个体积恰好相等，液面不变；浮在盐水上时排开体积更小，融化后水量更多，
            液面升高；放到酒精里冰块沉底，排开自身体积，融化后水量更少，液面降低。
          </PrincipleCard>
        </>
      }
      reference={
        <>液面升降由体积比较决定 ｜ 水不变、盐水升高、酒精降低（拖动融化进度并切换液体）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {res.floating ? '冰块漂浮：浮力等于重力' : '冰块沉底：排开自身体积'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: '液体', color: palette.water },
            { label: '冰块', color: palette.lensBody },
            { label: '液面变化', color: palette.statusActive },
          ]}
          note="虚线为冰块未融化时的初始液面"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动融化进度滑块</span>，切换液体，观察液面是上升、不变还是下降。
          </OperationHint>
          <h3 className="text-lg font-semibold">液体</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['water', 'saltwater', 'alcohol'] as ImLiquid[]).map((liquid) => (
              <Button
                key={liquid}
                variant={params.liquid === liquid ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ liquid })}
              >
                {IM_LIQUIDS[liquid].label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{IM_LIQUIDS[params.liquid].note}</p>

          <ParamSlider
            label="融化进度"
            value={params.progress}
            min={PROGRESS_MIN}
            max={PROGRESS_MAX}
            step={PROGRESS_STEP}
            onValueChange={(v) => update({ progress: v })}
            formatValue={(v) => `${v}%`}
          />
          <ParamSlider
            label="冰块体积"
            value={params.iceVolume}
            min={ICE_VOLUME_MIN}
            max={ICE_VOLUME_MAX}
            step={ICE_VOLUME_STEP}
            onValueChange={(v) => update({ iceVolume: v })}
            formatValue={(v) => `${v} cm³`}
          />

          <div className="space-y-1">
            <span className="text-sm font-medium">沉底变体</span>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={params.sunk ? 'outline' : 'default'}
                size="sm"
                onClick={() => update({ sunk: false })}
              >
                漂浮
              </Button>
              <Button
                variant={params.sunk ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ sunk: true })}
              >
                沉底
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              沉底时冰块排开自身体积，融化后水量更少，液面下降
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {ICE_MELTING_PRESETS.map((preset) => (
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
              onClick={() => setParams(ICE_MELTING_PRESETS[0].params)}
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

export default IceMeltingLevel;