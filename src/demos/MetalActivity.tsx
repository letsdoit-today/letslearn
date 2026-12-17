import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, G, Line, Rect, Text } from '@svgdotjs/svg.js';
import { RotateCcw } from 'lucide-react';
import { useSEO } from '@/hooks/useSEO';
import { useSVGScene } from '@/hooks/useSVGScene';
import { Button } from '@/components/ui/button';
import { DemoPage, SimulationCanvas, DemoSidebar } from '@/components/demo/DemoPage';
import { OperationHint } from '@/components/demo/OperationHint';
import { CanvasLegend } from '@/components/demo/CanvasLegend';
import { DemoMain } from '@/components/demo/DemoMain';
import { KpiBar, type KpiItem } from '@/components/demo/KpiBar';
import { PrincipleCard } from '@/components/demo/PrincipleCard';
import { buildDemoSEO, getDemoBySlug } from '@/lib/Meta';
import { palette, rgba } from '@/lib/palette';
import {
  ACTIVITY_ORDER,
  CONTAINERS,
  HYDROGEN_INDEX,
  METALS,
  METAL_PRESETS,
  SELECTABLE_METALS,
  evaluateReaction,
  getContainer,
  getMetal,
  type MetalTier,
  type SolutionTone,
} from '@/lib/chem/metalActivity';

const SLUG = 'metal-activity';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const ORDER_X = 100;
const ORDER_Y0 = 96;
const ORDER_STEP = 22;
const ORDER_R = 11;

const BEAKER = { left: 510, right: 690, top: 150, bottom: 340 };
const LIQUID_TOP = 218;
const BLOCK = { x: 550, y: 246, w: 76, h: 62 };

const TIER_COLORS: Record<MetalTier, string> = {
  high: palette.metalActive,
  medium: palette.chemAtomAlt,
  low: palette.metalInactive,
};

const SOLUTION_FILLS: Record<SolutionTone, string> = {
  blue: rgba(palette.phAlkali, 0.3),
  green: rgba(palette.metalActive, 0.26),
  colorless: rgba(palette.lensGlass, 0.9),
};

const DEPOSIT_COLORS = {
  red: palette.phAcid,
  silver: palette.metalInactive,
  dark: palette.object,
} as const;

const DEPOSIT_POINTS: Array<[number, number]> = [
  [556, 242],
  [572, 236],
  [588, 234],
  [606, 236],
  [622, 242],
  [558, 300],
  [575, 308],
  [593, 312],
  [611, 308],
  [625, 300],
  [566, 324],
  [606, 326],
];

const BUBBLE_POINTS: Array<[number, number]> = [
  [556, 238],
  [570, 226],
  [584, 216],
  [598, 228],
  [612, 240],
  [578, 206],
  [604, 212],
  [562, 220],
];

const DEFAULT_SALT = 'CuSO4';

interface UiInput {
  metal: string;
  saltId: string;
  acidId: string | null;
}

const DEFAULT_INPUT: UiInput = { metal: 'Fe', saltId: DEFAULT_SALT, acidId: null };

const wrap = (text: string, max: number): string[] => {
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += max) lines.push(text.slice(i, i + max));
  return lines;
};

interface OrderItemEls {
  ring: Circle;
  circle: Circle;
  label: Text;
}

interface SceneEls {
  orderItems: OrderItemEls[];
  liquid: Rect;
  surface: Line;
  block: Rect;
  blockLabel: Text;
  deposit: G;
  depositDots: Circle[];
  bubbles: G;
  solutionLabel: Text;
  formulaLabel: Text;
  badgeRect: Rect;
  badgeText: Text;
  reasonLines: Text[];
  hint: Text;
  equation: Text;
  captionLines: Text[];
}

const MetalActivity: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);
  const [input, setInput] = useState<UiInput>(DEFAULT_INPUT);

  const containerId = input.acidId ?? input.saltId;

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const metal = getMetal(input.metal);
    const container = getContainer(containerId);
    const result = evaluateReaction({ metal: input.metal, container: containerId });

    ctx.orderItems.forEach((item, index) => {
      const selected = index === result.metalIndex;
      const target = index === result.targetIndex;
      item.ring.attr({ opacity: selected || target ? 1 : 0 });
      item.ring.stroke({ color: selected ? palette.statusActive : palette.reference, width: 2 });
      item.ring.attr({ 'stroke-dasharray': selected ? 'none' : '4 3' });
    });

    ctx.solutionLabel.text(container.label);
    ctx.formulaLabel.text(container.formula);

    const baseFill = SOLUTION_FILLS[container.solutionTone];
    const reacting = result.canReact;
    ctx.liquid.attr({
      fill: reacting ? SOLUTION_FILLS[result.solutionToneAfter] : baseFill,
      opacity: reacting ? 0.8 : 1,
    });
    ctx.surface.attr({ opacity: reacting ? 0.5 : 0.8 });

    ctx.block.attr({ fill: TIER_COLORS[metal.tier] });
    ctx.blockLabel.text(metal.symbol);

    ctx.deposit.attr({ opacity: result.phenomenon === 'deposit' ? 1 : 0 });
    if (result.depositTone) {
      const color = DEPOSIT_COLORS[result.depositTone];
      ctx.depositDots.forEach((dot) => dot.fill(color));
    }

    ctx.bubbles.attr({ opacity: result.phenomenon === 'bubble' ? 1 : 0 });

    const badgeColor = result.canReact ? palette.chemProduct : palette.reference;
    const badgeLabel = result.canReact ? '能发生置换反应' : '不能发生置换反应';
    const badgeWidth = badgeLabel.length * 14 + 30;
    ctx.badgeRect.attr({ width: badgeWidth, fill: rgba(badgeColor, 0.12), stroke: badgeColor });
    ctx.badgeText.text(badgeLabel).attr({ x: 200 + badgeWidth / 2, fill: badgeColor });

    const lines = wrap(result.reason, 18);
    ctx.reasonLines.forEach((line, index) => {
      if (lines[index]) line.text(lines[index]).attr({ opacity: 1 });
      else line.text('').attr({ opacity: 0 });
    });

    const targetLabel = result.targetIndex === HYDROGEN_INDEX ? '氢' : getMetal(result.targetSymbol).name;
    const hintText =
      result.metalIndex === result.targetIndex
        ? `顺序表中：${metal.symbol} 与 ${result.targetSymbol}（${targetLabel}）为同种金属`
        : `顺序表中：${metal.symbol} 在 ${result.targetSymbol}（${targetLabel}）${
            result.metalIndex < result.targetIndex ? '之前' : '之后'
          }`;
    ctx.hint.text(hintText);

    ctx.equation.text(result.equation ?? '不发生置换反应');

    const caption =
      result.phenomenon === 'deposit'
        ? `${metal.name}表面析出${getMetal(result.targetSymbol).name}，${container.label}颜色变浅`
        : result.phenomenon === 'bubble'
          ? `${metal.name}表面产生气泡（放出氢气）`
          : `${metal.name}与${container.label}无明显现象`;
    const captionLines = wrap(caption, 16);
    ctx.captionLines.forEach((line, index) => {
      if (captionLines[index]) line.text(captionLines[index]).attr({ opacity: 1 });
      else line.text('').attr({ opacity: 0 });
    });
  }, [input, containerId]);

  useSVGScene(svgRef, (s) => {
    s.text('金属活动性顺序（由强到弱）')
      .attr({
        x: 40,
        y: 56,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const gradient = s
      .gradient('linear', (add) => {
        add.stop(0, palette.metalActive);
        add.stop(1, palette.metalInactive);
      })
      .from(0, 0)
      .to(0, 1);

    s.rect(10, ORDER_STEP * ACTIVITY_ORDER.length - 10)
      .attr({ x: 54, y: ORDER_Y0 - 16, rx: 5 })
      .fill(gradient);

    s.text('强')
      .attr({
        x: 59,
        y: ORDER_Y0 - 28,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.metalActive);

    s.text('弱')
      .attr({
        x: 59,
        y: ORDER_Y0 + ORDER_STEP * (ACTIVITY_ORDER.length - 1) + 24,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.metalInactive);

    const orderItems: OrderItemEls[] = ACTIVITY_ORDER.map((symbol, index) => {
      const y = ORDER_Y0 + index * ORDER_STEP;
      const group = s.group();
      const ring = group
        .circle(ORDER_R * 2 + 8)
        .center(ORDER_X, y)
        .fill('none')
        .attr({ opacity: 0, 'stroke-width': 2 });
      const circle = group
        .circle(ORDER_R * 2)
        .center(ORDER_X, y)
        .fill(TIER_COLORS[METALS[symbol].tier])
        .stroke({ color: palette.canvasBg, width: 1.5 });
      const label = group
        .text(symbol)
        .attr({
          x: ORDER_X,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasBg);
      return { ring, circle, label };
    });

    const dividerY = ORDER_Y0 + (HYDROGEN_INDEX - 0.5) * ORDER_STEP;
    s.line(54, dividerY, 150, dividerY).stroke({
      color: palette.phNeutral,
      width: 1.2,
      dasharray: '4 3',
      opacity: 0.9,
    });
    s.text('氢')
      .attr({
        x: 158,
        y: dividerY,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.phNeutral);

    s.text('判定结果')
      .attr({
        x: 200,
        y: 118,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const badgeRect = s
      .rect(200, 30)
      .radius(6)
      .attr({ x: 200, y: 132, 'stroke-width': 1.2 });

    const badgeText = s.text('').attr({
      y: 147,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      'font-size': '14px',
      'font-weight': 'bold',
    });

    const reasonLines = [0, 1, 2].map((index) =>
      s
        .text('')
        .attr({
          x: 200,
          y: 192 + index * 24,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '12.5px',
        })
        .fill(palette.canvasText),
    );

    const hint = s
      .text('')
      .attr({
        x: 200,
        y: 278,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    s.text('化学方程式')
      .attr({
        x: 200,
        y: 408,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    const equation = s
      .text('')
      .attr({
        x: 200,
        y: 434,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '16px',
        'font-weight': 'bold',
      })
      .fill(palette.chemMolecule);

    const solutionLabel = s
      .text('')
      .attr({
        x: (BEAKER.left + BEAKER.right) / 2,
        y: 122,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const formulaLabel = s
      .text('')
      .attr({
        x: (BEAKER.left + BEAKER.right) / 2,
        y: 140,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.reference);

    const beakerPath = s.path(
      `M${BEAKER.left},${BEAKER.top} L${BEAKER.left},${BEAKER.bottom} ` +
        `L${BEAKER.right},${BEAKER.bottom} L${BEAKER.right},${BEAKER.top}`,
    );
    beakerPath.attr({ fill: 'none', stroke: palette.objectStroke, 'stroke-width': 2.5, 'stroke-linecap': 'round' });

    const liquid = s
      .rect(BEAKER.right - BEAKER.left - 8, BEAKER.bottom - LIQUID_TOP - 4)
      .attr({ x: BEAKER.left + 4, y: LIQUID_TOP });

    const surface = s.line(BEAKER.left + 4, LIQUID_TOP, BEAKER.right - 4, LIQUID_TOP).stroke({
      color: palette.objectStroke,
      width: 1.5,
      opacity: 0.7,
    });

    const block = s
      .rect(BLOCK.w, BLOCK.h)
      .attr({ x: BLOCK.x, y: BLOCK.y, rx: 5 })
      .stroke({ color: palette.objectStroke, width: 2 });

    const blockLabel = s.text('').attr({
      x: BLOCK.x + BLOCK.w / 2,
      y: BLOCK.y + BLOCK.h / 2,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      'font-size': '18px',
      'font-weight': 'bold',
    });
    blockLabel.fill(palette.canvasBg);

    const deposit = s.group();
    const depositDots: Circle[] = DEPOSIT_POINTS.map(([x, y]) =>
      deposit.circle(7).center(x, y).fill(palette.phAcid).attr({ opacity: 0.95 }),
    );
    deposit.attr({ opacity: 0 });

    const bubbles = s.group();
    BUBBLE_POINTS.forEach(([x, y]) => {
      bubbles
        .circle(6)
        .center(x, y)
        .fill(palette.lensGlass)
        .stroke({ color: palette.reference, width: 1, opacity: 0.9 });
    });
    bubbles.attr({ opacity: 0 });

    const captionLines = [0, 1].map((index) =>
      s
        .text('')
        .attr({
          x: (BEAKER.left + BEAKER.right) / 2,
          y: 362 + index * 20,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '12px',
        })
        .fill(palette.canvasText),
    );

    snapRef.current = {
      orderItems,
      liquid,
      surface,
      block,
      blockLabel,
      deposit,
      depositDots,
      bubbles,
      solutionLabel,
      formulaLabel,
      badgeRect,
      badgeText,
      reasonLines,
      hint,
      equation,
      captionLines,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const metal = getMetal(input.metal);
  const container = getContainer(containerId);
  const result = evaluateReaction({ metal: input.metal, container: containerId });

  const update = (patch: Partial<UiInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const applyPreset = (metalSymbol: string, containerKey: string) => {
    const target = getContainer(containerKey);
    if (target.kind === 'acid') update({ metal: metalSymbol, acidId: containerKey });
    else update({ metal: metalSymbol, saltId: containerKey, acidId: null });
  };

  const targetName =
    result.targetIndex === HYDROGEN_INDEX ? '氢' : getMetal(result.targetSymbol).name;
  const compare = result.metalIndex < result.targetIndex ? '强于' : '弱于';

  const kpiItems: KpiItem[] = [
    { label: '所选金属', value: `${metal.symbol}（${metal.name}）`, color: TIER_COLORS[metal.tier] },
    {
      label: '溶液中的金属',
      value: container.kind === 'acid' ? 'H（氢）' : `${result.targetSymbol}（${targetName}）`,
      color: palette.chemAtom,
    },
    { label: '活动性对比', value: `${metal.symbol} ${compare} ${result.targetSymbol}` },
    {
      label: '能否反应',
      value: result.canReact ? '能反应' : '不能反应',
      color: result.canReact ? palette.chemProduct : palette.reference,
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="金属活动性顺序">
            常见金属的活动性由强到弱依次为：钾 钙 钠 镁 铝 锌 铁 锡 铅（氢）铜 汞 银 铂 金。
            排在越前面的金属越活泼，越容易失去电子变成离子；氢不是金属，但它的位置是判断金属能否置换出酸中氢的分界线。
          </PrincipleCard>
          <PrincipleCard title="置换反应">
            一种单质与一种化合物反应，生成另一种单质和另一种化合物的反应叫置换反应，
            形式为 A + BC → AC + B。金属与盐溶液、金属与稀酸的反应都属于置换反应。
          </PrincipleCard>
          <PrincipleCard title="与盐溶液反应的条件">
            只有活动性较强的金属才能把活动性较弱的金属从其盐溶液中置换出来，
            即顺序表中前面的金属置换后面的金属。反过来的方向不能发生，
            同种金属与其自身的盐溶液也不反应。钾、钙、钠过于活泼，会先与水剧烈反应，通常不用于这类置换。
          </PrincipleCard>
          <PrincipleCard title="与稀酸反应的条件">
            排在氢前面的金属才能置换出稀盐酸、稀硫酸中的氢，生成氢气并冒出气泡；
            排在氢后面的铜、银、金等金属与稀酸不反应。所以「是否在氢之前」就是金属能否与稀酸反应的分界线。
          </PrincipleCard>
        </>
      }
      reference="活动性强的金属能把活动性弱的金属从其盐溶液中置换出来；排在氢前的金属能置换出酸中的氢。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend
          items={[
            { label: '活动性强', color: palette.metalActive },
            { label: '活动性弱', color: palette.metalInactive },
            { label: '氢', color: palette.phNeutral },
            { label: '反应现象', color: palette.statusActive },
          ]}
          note="顺序表中越靠上的金属活动性越强，氢是能否与稀酸反应的分界"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="tap">
            <span className="font-semibold">点选金属与盐溶液（或稀酸）</span>，观察能否反应，以及气泡、颜色与沉淀的变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">选择金属</h3>
          <div className="grid grid-cols-3 gap-2">
            {SELECTABLE_METALS.map((symbol) => (
              <Button
                key={symbol}
                variant={input.metal === symbol ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ metal: symbol })}
              >
                {symbol} {getMetal(symbol).name}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">盐溶液</h3>
          <div className="grid grid-cols-2 gap-2">
            {CONTAINERS.filter((item) => item.kind === 'salt').map((item) => (
              <Button
                key={item.id}
                variant={input.acidId === null && input.saltId === item.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ saltId: item.id, acidId: null })}
              >
                {item.formula}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">稀酸</h3>
          <div className="grid grid-cols-3 gap-2">
            {CONTAINERS.filter((item) => item.kind === 'acid').map((item) => (
              <Button
                key={item.id}
                variant={input.acidId === item.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ acidId: item.id })}
              >
                {item.formula}
              </Button>
            ))}
            <Button
              variant={input.acidId === null ? 'default' : 'outline'}
              size="sm"
              onClick={() => update({ acidId: null })}
            >
              不选
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            选择稀酸后优先与酸反应，取消选择则回到盐溶液。
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设</h3>
          <div className="grid grid-cols-2 gap-2">
            {METAL_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset.input.metal, preset.input.container)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setInput(DEFAULT_INPUT)}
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

export default MetalActivity;