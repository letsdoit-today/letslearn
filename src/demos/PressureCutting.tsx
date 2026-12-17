import { useCallback, useEffect, useRef, useState } from 'react';
import type { Rect, Text } from '@svgdotjs/svg.js';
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
  AREA_MAX,
  AREA_MIN,
  DENSITY_MAX,
  DENSITY_MIN,
  HEIGHT_MAX,
  HEIGHT_MIN,
  PRESSURE_CUTTING_PRESETS,
  RATIO_MAX,
  RATIO_MIN,
  RATIO_STEP,
  computePressureCutting,
  type PcOperation,
  type PcParams,
  type PcStackMaterial,
} from '@/lib/physics/pressureCutting';

const SLUG = 'pressure-cutting';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const DEFAULT_PARAMS: PcParams = {
  operation: 'horizontal',
  height: 20,
  baseArea: 50,
  density: 2,
  ratio: 50,
  stackMaterial: 'same',
};

const OPERATION_LABELS: Record<PcOperation, string> = {
  horizontal: '水平切割',
  vertical: '竖直切割',
  stack: '叠加',
};

const GROUND_Y = 402;
const GROUND_LEFT = 96;
const GROUND_RIGHT = 524;
const BEFORE_CX = 168;
const AFTER_CX = 344;
const PX_PER_CM_H = 6;
const PX_PER_CM_W = 12;

const LABEL_X = 616;
const BEFORE_VALUE_X = 628;
const ARROW_X = 704;
const AFTER_VALUE_X = 720;

const fmtN = (value: number) => `${value.toFixed(1)} N`;
const fmtKPa = (pa: number) => `${(pa / 1000).toFixed(2)} kPa`;
const fmtGcm3 = (value: number) => `${value.toFixed(2)} g/cm³`;

const TREND_SYMBOL: Record<'up' | 'down' | 'same', string> = {
  up: '↑',
  down: '↓',
  same: '＝',
};

const TREND_WORDS: Record<'up' | 'down' | 'same', string> = {
  up: '变大',
  down: '变小',
  same: '不变',
};

const widthPxOf = (areaCm2: number) => Math.sqrt(areaCm2) * PX_PER_CM_W;
const heightPxOf = (heightCm: number) => heightCm * PX_PER_CM_H;

interface MetricRow {
  label: Text;
  before: Text;
  arrow: Text;
  after: Text;
}

interface SnapContext {
  beforeRect: Rect;
  beforeOutline: Rect;
  afterSolid: Rect;
  afterBase: Rect;
  afterTop: Rect;
  afterOutline: Rect;
  beforeTitle: Text;
  afterTitle: Text;
  beforeNote: Text;
  afterNote: Text;
  stackNote: Text;
  rows: MetricRow[];
  verdict: Text;
}

const PressureCutting: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<PcParams>(DEFAULT_PARAMS);

  const [params, setParams] = useState<PcParams>(DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const res = computePressureCutting(p);

    const beforeW = widthPxOf(res.before.areaCm2);
    const beforeH = heightPxOf(res.before.heightCm);

    ctx.beforeRect.attr({
      x: BEFORE_CX - beforeW / 2,
      y: GROUND_Y - beforeH,
      width: beforeW,
      height: beforeH,
    });
    ctx.beforeOutline.attr({
      x: BEFORE_CX - beforeW / 2,
      y: GROUND_Y - beforeH,
      width: beforeW,
      height: beforeH,
    });

    ctx.afterOutline.attr({
      x: AFTER_CX - beforeW / 2,
      y: GROUND_Y - beforeH,
      width: beforeW,
      height: beforeH,
    });

    ctx.afterBase.hide();
    ctx.afterTop.hide();
    ctx.stackNote.hide();
    ctx.afterSolid.show();

    if (p.operation === 'stack' && res.stacked) {
      const baseW = widthPxOf(res.stacked.areaCm2);
      const baseH = heightPxOf(res.stacked.heightCm);
      ctx.afterSolid.hide();
      ctx.afterBase
        .show()
        .attr({
          x: AFTER_CX - baseW / 2,
          y: GROUND_Y - baseH,
          width: baseW,
          height: baseH,
          fill: p.stackMaterial === 'dense' ? rgba(palette.plank, 0.85) : rgba(palette.object, 0.85),
        });
      ctx.afterTop
        .show()
        .attr({
          x: AFTER_CX - beforeW / 2,
          y: GROUND_Y - baseH - beforeH,
          width: beforeW,
          height: beforeH,
        });
      ctx.stackNote
        .show()
        .text(
          p.stackMaterial === 'dense'
            ? `叠加块：底面积 ${res.stacked.areaCm2} cm²、密度 ${fmtGcm3(res.stacked.densityGcm3)}`
            : `叠加块：底面积 ${res.stacked.areaCm2} cm²、同种材料`,
        )
        .attr({ x: AFTER_CX, y: GROUND_Y + 68, 'text-anchor': 'middle' });
    } else {
      const afterW = widthPxOf(res.after.areaCm2);
      const afterH = heightPxOf(res.after.heightCm);
      ctx.afterSolid.attr({
        x: AFTER_CX - afterW / 2,
        y: GROUND_Y - afterH,
        width: afterW,
        height: afterH,
      });
    }

    ctx.beforeTitle.text('操作前');
    ctx.afterTitle.text(
      p.operation === 'stack'
        ? `叠加后（${p.stackMaterial === 'dense' ? '更密材料' : '同种材料'}）`
        : `${OPERATION_LABELS[p.operation]}后`,
    );

    ctx.beforeNote
      .text(`h ${res.before.heightCm} cm ｜ S ${res.before.areaCm2} cm²`)
      .attr({ x: BEFORE_CX, y: GROUND_Y + 26, 'text-anchor': 'middle' });
    ctx.afterNote
      .text(
        p.operation === 'stack'
          ? `h ${res.after.heightCm} cm ｜ S ${res.after.areaCm2} cm²（以大面积着地）`
          : `h ${res.after.heightCm.toFixed(1)} cm ｜ S ${res.after.areaCm2.toFixed(1)} cm²`,
      )
      .attr({ x: AFTER_CX, y: GROUND_Y + 26, 'text-anchor': 'middle' });

    const specs = [
      {
        label: '压力 F',
        before: fmtN(res.before.forceN),
        after: fmtN(res.after.forceN),
        trend: res.forceTrend,
      },
      {
        label: '压强 p',
        before: fmtKPa(res.before.pressurePa),
        after: fmtKPa(res.after.pressurePa),
        trend: res.pressureTrend,
      },
      {
        label: '密度 ρ',
        before: fmtGcm3(res.before.densityGcm3),
        after: fmtGcm3(res.after.densityGcm3),
        trend: res.densityTrend,
      },
      {
        label: '底面积 S',
        before: `${res.before.areaCm2} cm²`,
        after: `${res.after.areaCm2.toFixed(1)} cm²`,
        trend:
          res.after.areaCm2 === res.before.areaCm2
            ? ('same' as const)
            : res.after.areaCm2 > res.before.areaCm2
              ? ('up' as const)
              : ('down' as const),
      },
      {
        label: '高度 h',
        before: `${res.before.heightCm} cm`,
        after: `${res.after.heightCm.toFixed(1)} cm`,
        trend:
          res.after.heightCm === res.before.heightCm
            ? ('same' as const)
            : res.after.heightCm > res.before.heightCm
              ? ('up' as const)
              : ('down' as const),
      },
    ];

    specs.forEach((spec, index) => {
      const row = ctx.rows[index];
      row.label.text(spec.label);
      row.before.text(spec.before);
      row.after.text(spec.after);
      row.arrow.text(TREND_SYMBOL[spec.trend]);
      row.arrow.fill(spec.trend === 'same' ? palette.canvasText : palette.statusActive);
      row.after.fill(spec.trend === 'same' ? palette.canvasText : palette.statusActive);
    });

    let verdict: string;
    if (p.operation === 'vertical') {
      verdict = '竖直切割：压力变小，但压强不变';
    } else if (p.operation === 'horizontal') {
      verdict = '水平切割：压力与压强同比例变小';
    } else if (p.stackMaterial === 'dense') {
      verdict = '叠更密材料：压力变大，压强可能变大';
    } else {
      verdict = '叠同种材料：压力变大，压强反而变小';
    }
    ctx.verdict.text(verdict);
  }, []);

  useSVGScene(svgRef, (s) => {
    s.rect(WIDTH, HEIGHT).attr({ fill: rgba(palette.canvasBg, 0.6) });

    s.line(GROUND_LEFT, GROUND_Y, GROUND_RIGHT, GROUND_Y).stroke({
      color: palette.objectStroke,
      width: 3,
      linecap: 'round',
    });

    const beforeOutline = s
      .rect(0, 0)
      .attr({ rx: 2 })
      .fill('none')
      .stroke({ color: palette.reference, width: 1.5, dasharray: '5,4' });
    const beforeRect = s
      .rect(0, 0)
      .attr({ rx: 2 })
      .fill(rgba(palette.object, 0.85))
      .stroke({ color: palette.objectStroke, width: 2 });

    const afterOutline = s
      .rect(0, 0)
      .attr({ rx: 2 })
      .fill('none')
      .stroke({ color: palette.reference, width: 1.5, dasharray: '5,4' });
    const afterSolid = s
      .rect(0, 0)
      .attr({ rx: 2 })
      .fill(rgba(palette.object, 0.85))
      .stroke({ color: palette.objectStroke, width: 2 });
    const afterBase = s
      .rect(0, 0)
      .attr({ rx: 2 })
      .stroke({ color: palette.objectStroke, width: 2 });
    const afterTop = s
      .rect(0, 0)
      .attr({ rx: 2 })
      .fill(rgba(palette.object, 0.85))
      .stroke({ color: palette.objectStroke, width: 2 });

    const beforeTitle = s
      .text('')
      .attr({
        x: BEFORE_CX,
        y: 104,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);
    const afterTitle = s
      .text('')
      .attr({
        x: AFTER_CX,
        y: 104,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const beforeNote = s
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);
    const afterNote = s
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);
    const stackNote = s
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.plank);

    s.text('同一柱体的操作前后对比')
      .attr({
        x: 548,
        y: 106,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);
    s.line(548, 124, 782, 124).stroke({ color: palette.reference, width: 1 });
    s.text('操作前').attr({
      x: LABEL_X,
      y: 140,
      'text-anchor': 'end',
      'dominant-baseline': 'middle',
      'font-size': '10px',
    }).fill(palette.reference);
    s.text('操作后').attr({
      x: AFTER_VALUE_X,
      y: 140,
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'font-size': '10px',
    }).fill(palette.reference);

    const rows: MetricRow[] = [0, 1, 2, 3, 4].map((index) => {
      const y = 176 + index * 44;
      const label = s
        .text('')
        .attr({
          x: LABEL_X,
          y,
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      const before = s
        .text('')
        .attr({
          x: BEFORE_VALUE_X,
          y,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      const arrow = s
        .text('')
        .attr({
          x: ARROW_X,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '12px',
          'font-weight': 'bold',
        })
        .fill(palette.statusActive);
      const after = s
        .text('')
        .attr({
          x: AFTER_VALUE_X,
          y,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      return { label, before, arrow, after };
    });

    const verdict = s
      .text('')
      .attr({
        x: 548,
        y: 404,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.statusActive);

    snapRef.current = {
      beforeRect,
      beforeOutline,
      afterSolid,
      afterBase,
      afterTop,
      afterOutline,
      beforeTitle,
      afterTitle,
      beforeNote,
      afterNote,
      stackNote,
      rows,
      verdict,
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<PcParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const res = computePressureCutting(params);

  const kpiItems: KpiItem[] = [
    { label: '操作', value: OPERATION_LABELS[params.operation], color: palette.forceApplied },
    {
      label: '压力 F',
      value: `${fmtN(res.before.forceN)} → ${fmtN(res.after.forceN)}`,
      color: palette.forceNormal,
      hint: `压力${TREND_WORDS[res.forceTrend]}`,
    },
    {
      label: '压强 p',
      value: `${fmtKPa(res.before.pressurePa)} → ${fmtKPa(res.after.pressurePa)}`,
      color: palette.statusActive,
      hint: `压强${TREND_WORDS[res.pressureTrend]}`,
    },
    {
      label: '密度 ρ',
      value: `${fmtGcm3(res.before.densityGcm3)} → ${fmtGcm3(res.after.densityGcm3)}`,
      hint: `密度${TREND_WORDS[res.densityTrend]}`,
    },
    { label: '底面积 S', value: `${res.before.areaCm2} → ${res.after.areaCm2.toFixed(1)} cm²` },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="压强由压力与受力面积共同决定" variant="slate">
            固体压强 p = F / S。压力变大而受力面积不变，压强变大；压力变小而受力面积同比例变小，
            压强可以完全不变。只看压力判断压强，是最常见的错误。
          </PrincipleCard>
          <PrincipleCard title="水平切割：压力压强同比变小" variant="slate">
            沿水平方向切掉一截，底面积不变、高度变小，质量与压力按同一比例减小，
            所以压强也按同一比例减小。切割比例是多少，压强就减到原来的多少。
          </PrincipleCard>
          <PrincipleCard title="竖直切割：压强完全不变" variant="slate">
            沿竖直方向切去一部分，高度不变、底面积与质量同比减小，压力变小但受力面积同样变小，
            两者之比保持不变。这是「压力变小不等于压强变小」最典型的例子。
          </PrincipleCard>
          <PrincipleCard title="叠加：压强可能反而变小" variant="slate">
            把另一块叠上去，压力一定变大；如果垫在下面的块底面积更大、整叠以大面积着地，
            压强反而可能减小。密度的变化要分开看：同种材料平均密度不变，叠更密材料则平均密度变大。
          </PrincipleCard>
        </>
      }
      reference={
        <>p = F/S ｜ 竖直切割压强不变 ｜ 叠加后压强可能减小（切换三种操作与切割比例）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {OPERATION_LABELS[params.operation]}：压力{TREND_WORDS[res.forceTrend]}，压强
            {TREND_WORDS[res.pressureTrend]}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: '柱体', color: palette.object },
            { label: '原形状轮廓', color: palette.reference },
            { label: '叠加块', color: palette.plank },
            { label: '趋势变化', color: palette.statusActive },
          ]}
          note="虚线是操作前的原形状，便于对比高度与底面积"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">切换切法并拖动切去比例滑块</span>，观察剩余部分对地面的压强是变大、变小还是不变。
          </OperationHint>
          <h3 className="text-lg font-semibold">操作</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['horizontal', 'vertical', 'stack'] as PcOperation[]).map((operation) => (
              <Button
                key={operation}
                variant={params.operation === operation ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ operation })}
              >
                {OPERATION_LABELS[operation]}
              </Button>
            ))}
          </div>

          {params.operation === 'stack' ? (
            <div className="space-y-1">
              <span className="text-sm font-medium">叠加块材料</span>
              <div className="grid grid-cols-2 gap-2">
                {(['same', 'dense'] as PcStackMaterial[]).map((material) => (
                  <Button
                    key={material}
                    variant={params.stackMaterial === material ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => update({ stackMaterial: material })}
                  >
                    {material === 'same' ? '同种材料' : '更密材料'}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                叠加块底面积是原柱体的 4 倍、高度是一半，整叠以大面积着地
              </p>
            </div>
          ) : (
            <ParamSlider
              label="切去比例"
              value={params.ratio}
              min={RATIO_MIN}
              max={RATIO_MAX}
              step={RATIO_STEP}
              onValueChange={(v) => update({ ratio: v })}
              formatValue={(v) => `${v}%`}
            />
          )}

          <ParamSlider
            label="柱体高度 h"
            value={params.height}
            min={HEIGHT_MIN}
            max={HEIGHT_MAX}
            step={1}
            onValueChange={(v) => update({ height: v })}
            formatValue={(v) => `${v} cm`}
          />
          <ParamSlider
            label="底面积 S"
            value={params.baseArea}
            min={AREA_MIN}
            max={AREA_MAX}
            step={5}
            onValueChange={(v) => update({ baseArea: v })}
            formatValue={(v) => `${v} cm²`}
          />
          <ParamSlider
            label="柱体密度 ρ"
            value={params.density}
            min={DENSITY_MIN}
            max={DENSITY_MAX}
            step={0.5}
            onValueChange={(v) => update({ density: v })}
            formatValue={(v) => `${v} g/cm³`}
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {PRESSURE_CUTTING_PRESETS.map((preset) => (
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
              onClick={() => setParams(PRESSURE_CUTTING_PRESETS[0].params)}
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

export default PressureCutting;