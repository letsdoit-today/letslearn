import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, Line, Path, Rect, Text } from '@svgdotjs/svg.js';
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
  ACIDITY_LABELS,
  CONCENTRATIONS,
  DEFAULT_TITRATION_INPUT,
  DIRECTION_LABELS,
  EQUIV_VOLUME,
  INDICATOR_LABELS,
  PH_MAX,
  TITRATION_PRESETS,
  V_MAX,
  VOLUME_STEP,
  curvePoints,
  formatPh,
  indicatorAppearance,
  solveTitration,
  type Acidity,
  type IndicatorId,
  type IndicatorTone,
  type TitrationDirection,
  type TitrationInput,
} from '@/lib/chem/acidBase';

const SLUG = 'acid-base-ph';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const PLOT = { left: 84, right: 486, top: 56, bottom: 392 };
const BEAKER = { left: 566, right: 730, top: 150, bottom: 392 };
const INNER = { left: 572, right: 724, bottom: 386 };
const BEAKER_W = INNER.right - INNER.left;
const DROPPER_X = 648;

const X_TICKS = [0, 5, 10, 15, 20, 25, 30, 35, 40];
const Y_TICKS = [0, 2, 4, 6, 8, 10, 12, 14];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const ACIDITY_COLORS: Record<Acidity, string> = {
  acidic: palette.phAcid,
  neutral: palette.phNeutral,
  alkaline: palette.phAlkali,
};

const TONE_FILLS: Record<IndicatorTone, string> = {
  colorless: rgba(palette.lensGlass, 0.9),
  red: rgba(palette.phAcid, 0.4),
  purple: rgba(palette.phNeutral, 0.32),
  blue: rgba(palette.phAlkali, 0.32),
};

interface SceneEls {
  curve: Path;
  point: Circle;
  pointLabel: Text;
  liquid: Rect;
  surface: Line;
  drop: Circle;
  dropperLabel: Text;
  badgeRect: Rect;
  badgeText: Text;
}

const AcidBasePh: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);
  const [input, setInput] = useState<TitrationInput>(DEFAULT_TITRATION_INPUT);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const state = solveTitration(input);
    const xOf = (v: number) => PLOT.left + (v / V_MAX) * (PLOT.right - PLOT.left);
    const yOf = (ph: number) => PLOT.bottom - (ph / PH_MAX) * (PLOT.bottom - PLOT.top);

    const points = curvePoints(input.volume, input.direction, input.concentration);
    ctx.curve.plot(`M${points.map((p) => `${xOf(p.v).toFixed(2)},${yOf(p.ph).toFixed(2)}`).join(' L')}`);

    const px = xOf(input.volume);
    const py = yOf(state.ph);
    ctx.point.center(px, py);
    ctx.pointLabel
      .text(`pH ${formatPh(state.ph)}`)
      .attr({ x: clamp(px + 20, PLOT.left + 40, PLOT.right - 40), y: clamp(py - 16, PLOT.top + 14, PLOT.bottom - 14) });

    const liquidH = clamp(90 + (input.volume / V_MAX) * 110, 90, 200);
    const liquidTop = INNER.bottom - liquidH;
    ctx.liquid.attr({
      x: INNER.left,
      y: liquidTop,
      width: BEAKER_W,
      height: liquidH,
      fill: TONE_FILLS[indicatorAppearance(state.ph, input.indicator).tone],
    });
    ctx.surface.plot(INNER.left, liquidTop, INNER.right, liquidTop);

    if (input.volume >= V_MAX) ctx.drop.hide();
    else ctx.drop.show();

    ctx.dropperLabel.text(input.direction === 'acid-to-base' ? '滴加 NaOH' : '滴加 HCl');

    const appearance = indicatorAppearance(state.ph, input.indicator);
    const color = ACIDITY_COLORS[state.acidity];
    const label = `${ACIDITY_LABELS[state.acidity]} · ${appearance.colorName}`;
    const badgeWidth = label.length * 13 + 26;
    ctx.badgeRect.attr({
      x: (BEAKER.left + BEAKER.right) / 2 - badgeWidth / 2,
      width: badgeWidth,
      fill: rgba(color, 0.12),
      stroke: color,
    });
    ctx.badgeText.text(label).attr({ x: (BEAKER.left + BEAKER.right) / 2, fill: color });
  }, [input]);

  useSVGScene(svgRef, (s) => {
    const xOf = (v: number) => PLOT.left + (v / V_MAX) * (PLOT.right - PLOT.left);
    const yOf = (ph: number) => PLOT.bottom - (ph / PH_MAX) * (PLOT.bottom - PLOT.top);

    s.rect(PLOT.right - PLOT.left, yOf(7) - PLOT.top)
      .attr({ x: PLOT.left, y: PLOT.top })
      .fill(rgba(palette.phAlkali, 0.06));

    s.rect(PLOT.right - PLOT.left, PLOT.bottom - yOf(7))
      .attr({ x: PLOT.left, y: yOf(7) })
      .fill(rgba(palette.phAcid, 0.06));

    Y_TICKS.forEach((ph) => {
      const y = yOf(ph);
      s.line(PLOT.left, y, PLOT.right, y).stroke({
        color: palette.reference,
        width: 1,
        opacity: 0.35,
      });
      s.text(String(ph)).attr({
        fill: palette.canvasText,
        'font-size': '12px',
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        x: PLOT.left - 10,
        y,
      });
    });

    X_TICKS.forEach((v) => {
      const x = xOf(v);
      s.line(x, PLOT.top, x, PLOT.bottom).stroke({
        color: palette.reference,
        width: 1,
        opacity: 0.35,
      });
      s.text(String(v)).attr({
        fill: palette.canvasText,
        'font-size': '12px',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        x,
        y: PLOT.bottom + 18,
      });
    });

    s.line(PLOT.left, PLOT.bottom, PLOT.right, PLOT.bottom).stroke({
      color: palette.objectStroke,
      width: 2,
      linecap: 'round',
    });
    s.line(PLOT.left, PLOT.top, PLOT.left, PLOT.bottom).stroke({
      color: palette.objectStroke,
      width: 2,
      linecap: 'round',
    });

    s.line(PLOT.left, yOf(7), PLOT.right, yOf(7)).stroke({
      color: palette.phNeutral,
      width: 1.4,
      dasharray: '6 4',
      opacity: 0.8,
    });

    s.text('pH 7')
      .attr({
        fill: palette.phNeutral,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: PLOT.left + 8,
        y: yOf(7) - 9,
      });

    s.text('加入体积 V / mL')
      .attr({
        fill: palette.canvasText,
        'font-size': '12px',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        x: (PLOT.left + PLOT.right) / 2,
        y: PLOT.bottom + 42,
      });

    s.text('pH')
      .attr({
        fill: palette.canvasText,
        'font-size': '12px',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        x: 26,
        y: (PLOT.top + PLOT.bottom) / 2,
        transform: `rotate(-90 26 ${(PLOT.top + PLOT.bottom) / 2})`,
      });

    const nx = xOf(EQUIV_VOLUME);
    s.line(nx, PLOT.top, nx, PLOT.bottom).stroke({
      color: palette.reference,
      width: 1.2,
      dasharray: '5 5',
      opacity: 0.9,
    });
    s.text('恰好中和 V = 20 mL')
      .attr({
        fill: palette.reference,
        'font-size': '11px',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        x: nx,
        y: PLOT.top - 14,
      });

    s.rect(9, 9)
      .attr({ x: nx - 4.5, y: yOf(7) - 4.5, stroke: palette.phNeutral, 'stroke-width': 1.4 })
      .fill('#ffffff');

    const curve = s.path('M0,0').attr({
      fill: 'none',
      stroke: palette.curve,
      'stroke-width': 2.5,
      'stroke-linecap': 'round',
    });

    const point = s
      .circle(11)
      .attr({ fill: palette.statusActive, stroke: '#ffffff', 'stroke-width': 2 });

    const pointLabel = s.text('pH 1.0').attr({
      fill: palette.statusActive,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
    });

    s.path(
      `M${BEAKER.left},${BEAKER.top} L${BEAKER.left},${BEAKER.bottom} ` +
        `L${BEAKER.right},${BEAKER.bottom} L${BEAKER.right},${BEAKER.top}`,
    ).attr({ fill: 'none', stroke: palette.objectStroke, 'stroke-width': 2.5 });

    const liquid = s.rect(1, 1).attr({ fill: rgba(palette.solution, 0.55), stroke: 'none' });

    const surface = s.line(0, 0, 0, 0).stroke({
      color: palette.objectStroke,
      width: 1.6,
      opacity: 0.7,
    });

    s.text('烧杯内溶液')
      .attr({
        fill: palette.canvasText,
        'font-size': '12px',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        x: BEAKER.left + 46,
        y: BEAKER.top - 12,
      });

    s.rect(10, 40)
      .attr({ x: DROPPER_X - 5, y: 110, rx: 4 })
      .fill(palette.lensGlass)
      .stroke({ color: palette.objectStroke, width: 1.6 });

    s.polygon(
      `${DROPPER_X - 5},150 ${DROPPER_X + 5},150 ${DROPPER_X},158`,
    )
      .fill(palette.lensGlass)
      .stroke({ color: palette.objectStroke, width: 1.6 });

    const drop = s.circle(8).attr({ fill: palette.solution, stroke: 'none' }).center(DROPPER_X, 166);

    const dropperLabel = s.text('滴加 NaOH').attr({
      fill: palette.canvasText,
      'font-size': '11px',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      x: DROPPER_X,
      y: 100,
    });

    s.text('液面颜色随指示剂与 pH 变化')
      .attr({
        fill: palette.reference,
        'font-size': '11px',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        x: (BEAKER.left + BEAKER.right) / 2,
        y: BEAKER.bottom + 30,
      });

    const badgeRect = s
      .rect(160, 26)
      .radius(6)
      .attr({ x: BEAKER.left, y: 62, 'stroke-width': 1.2 });

    const badgeText = s.text('').attr({
      'font-size': '13px',
      'font-weight': 'bold',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      y: 75,
    });

    snapRef.current = {
      curve,
      point,
      pointLabel,
      liquid,
      surface,
      drop,
      dropperLabel,
      badgeRect,
      badgeText,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const state = solveTitration(input);
  const appearance = indicatorAppearance(state.ph, input.indicator);

  const update = (patch: Partial<TitrationInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const kpiItems: KpiItem[] = [
    { label: '加入体积 V', value: `${input.volume.toFixed(1)} mL` },
    { label: 'pH', value: formatPh(state.ph), color: ACIDITY_COLORS[state.acidity] },
    {
      label: '酸碱性',
      value: ACIDITY_LABELS[state.acidity],
      color: ACIDITY_COLORS[state.acidity],
    },
    { label: '已加入物质的量', value: `${state.addedAmount.toFixed(1)} mmol` },
    { label: '烧杯内总体积', value: `${state.totalVolume.toFixed(1)} mL` },
    { label: '指示剂颜色', value: `${INDICATOR_LABELS[input.indicator]} · ${appearance.colorName}` },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="中和反应的实质">
            酸溶液中的 H<sup>+</sup> 与碱溶液中的 OH<sup>-</sup> 结合生成水：
            H<sup>+</sup> + OH<sup>-</sup> → H<sub>2</sub>O。
            当加入的碱恰好把酸中的 H<sup>+</sup> 全部中和掉时，溶液既不再显酸性也不再显碱性，pH 等于 7。
          </PrincipleCard>
          <PrincipleCard title="pH 表示什么">
            pH 是 H<sup>+</sup> 浓度的负对数，pH = -lg c(H<sup>+</sup>)。pH 越小酸性越强，
            pH 每减小 1，H<sup>+</sup> 浓度就增大 10 倍。pH &lt; 7 为酸性，pH = 7 为中性，pH &gt; 7 为碱性。
          </PrincipleCard>
          <PrincipleCard title="中和点附近 pH 突变">
            加入量离中和点较远时，多一滴碱只是让剩余的酸略微减少，pH 变化很小；
            临近中和点时剩余的酸已经极少，再加入少量碱就会让 H<sup>+</sup> 浓度骤降，
            pH 在很小的体积区间内从酸性跃到碱性，曲线几乎竖直，这一段就是滴定曲线的突变范围。
          </PrincipleCard>
          <PrincipleCard title="为什么用指示剂判断终点">
            中和点本身没有明显外观变化，需要指示剂帮忙。酚酞在 pH 8.2 以下无色、以上变红，
            恰好落在突变范围内，所以「无色变浅红且半分钟不褪色」就表示酸已被中和；
            石蕊则从红色经紫色变为蓝色，颜色变化跨过 pH 7，适合粗略判断酸碱性。
          </PrincipleCard>
        </>
      }
      reference="pH < 7 为酸性、pH = 7 为中性、pH > 7 为碱性；强酸与强碱恰好完全中和时 pH = 7，中和点附近 pH 会出现突变。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend
          items={[
            { label: 'pH 曲线', color: palette.curve },
            { label: '中和点', color: palette.reference },
            { label: '酸性区', color: palette.phAcid },
            { label: '碱性区', color: palette.phAlkali },
          ]}
          note="曲线在中和点附近几乎竖直，说明 pH 在该处突变"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动「加入体积」滑块</span>，切换滴定方向，观察 pH 曲线上的点与指示剂颜色如何变化。
          </OperationHint>
          <h3 className="font-semibold text-lg">滴定方向</h3>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(DIRECTION_LABELS) as TitrationDirection[]).map((direction) => (
              <Button
                key={direction}
                variant={input.direction === direction ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ direction })}
              >
                {DIRECTION_LABELS[direction]}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg">参数调节</h3>
          <ParamSlider
            label="加入体积 V"
            value={input.volume}
            min={0}
            max={V_MAX}
            step={VOLUME_STEP}
            onValueChange={(v) => update({ volume: v })}
            formatValue={(v) => `${v.toFixed(1)} mL`}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium">酸与碱的浓度</p>
            <div className="grid grid-cols-3 gap-2">
              {CONCENTRATIONS.map((c) => (
                <Button
                  key={c}
                  variant={input.concentration === c ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => update({ concentration: c })}
                >
                  {c} mol/L
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">两侧浓度相同，恰好中和的体积恒为 20 mL</p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg">指示剂</h3>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(INDICATOR_LABELS) as IndicatorId[]).map((indicator) => (
              <Button
                key={indicator}
                variant={input.indicator === indicator ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ indicator })}
              >
                {INDICATOR_LABELS[indicator]}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            酚酞：pH &lt; 8.2 无色，pH ≥ 8.2 变红；石蕊：酸性红、中性紫、碱性蓝。
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg">预设</h3>
          <div className="grid grid-cols-2 gap-2">
            {TITRATION_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => setInput(preset.input)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setInput(DEFAULT_TITRATION_INPUT)}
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

export default AcidBasePh;