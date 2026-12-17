import { useCallback, useEffect, useRef, useState } from 'react';
import type { G, Line, Polygon, Rect, Text } from '@svgdotjs/svg.js';
import { Minus, Plus, RotateCcw } from 'lucide-react';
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
  BALANCE_PRESETS,
  COEFF_MAX,
  COEFF_MIN,
  DEFAULT_BALANCE_INPUT,
  EQUATIONS,
  STATUS_LABELS,
  computeBalance,
  getEquation,
  initialCoeffs,
  type BalanceStatus,
} from '@/lib/chem/balancing';

const SLUG = 'balancing-equations';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const REACTANT_X = [120, 290];
const PLUS_R_X = 205;
const ARROW_X1 = 336;
const ARROW_X2 = 424;
const ARROW_Y = 58;
const CONDITION_X = (ARROW_X1 + ARROW_X2) / 2;
const PRODUCT_X = [490, 660];
const PLUS_P_X = 575;
const EQUATION_Y = 58;

const TABLE = { left: 48, right: 432, headerY: 162, rowY0: 200, rowH: 36, rowGap: 8 };

const SCALE = { cx: 630, cy: 246, halfLen: 100, panDrop: 34, panW: 84 };

const STATUS_COLORS: Record<BalanceStatus, string> = {
  unbalanced: palette.phAcid,
  balanced: palette.chemProduct,
  nonminimal: palette.statusActive,
};

interface SlotEls {
  group: G;
  coeff: Text;
  formula: Text;
}

interface RowEls {
  group: G;
  rect: Rect;
  element: Text;
  left: Text;
  right: Text;
  mark: Text;
}

interface PanEls {
  group: G;
  hanger: Line;
  plate: Rect;
  label: Text;
}

interface SceneEls {
  reactants: SlotEls[];
  products: SlotEls[];
  plusR: Text;
  plusP: Text;
  arrow: Polygon;
  arrowLine: Line;
  condition: Text;
  rowTitle: Text;
  sideTitleL: Text;
  sideTitleR: Text;
  rows: RowEls[];
  caption: Text;
  beam: Line;
  needle: Line;
  post: Line;
  panL: PanEls;
  panR: PanEls;
  badgeRect: Rect;
  badgeText: Text;
}

const deg = (value: number) => (value * Math.PI) / 180;

const BalancingEquations: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);
  const [equationId, setEquationId] = useState(DEFAULT_BALANCE_INPUT.equationId);
  const [coeffs, setCoeffs] = useState<number[]>(DEFAULT_BALANCE_INPUT.coeffs);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const equation = getEquation(equationId);
    const state = computeBalance(equation, coeffs);

    const renderSlot = (slot: SlotEls, index: number, x: number, isReactant: boolean) => {
      const list = isReactant ? equation.reactants : equation.products;
      const item = list[index];
      if (!item) {
        slot.group.hide();
        return;
      }
      slot.group.show();
      slot.coeff
        .text(String(coeffs[(isReactant ? 0 : equation.reactants.length) + index] ?? COEFF_MIN))
        .attr({ x: x - 30, y: EQUATION_Y });
      slot.formula.text(item.formula).attr({ x, y: EQUATION_Y });
    };

    ctx.reactants.forEach((slot, index) => renderSlot(slot, index, REACTANT_X[index], true));
    ctx.products.forEach((slot, index) => renderSlot(slot, index, PRODUCT_X[index], false));

    if (equation.reactants.length > 1) ctx.plusR.show();
    else ctx.plusR.hide();
    if (equation.products.length > 1) ctx.plusP.show();
    else ctx.plusP.hide();

    ctx.condition.text(equation.condition);

    ctx.rows.forEach((row, index) => {
      const count = state.counts[index];
      if (!count) {
        row.group.hide();
        return;
      }
      row.group.show();
      row.rect.attr({
        fill: count.equal ? rgba(palette.chemProduct, 0.1) : rgba(palette.phAcid, 0.14),
      });
      row.element.text(count.element).attr({ fill: palette.canvasText });
      row.left
        .text(String(count.left))
        .attr({ fill: count.equal ? palette.canvasText : palette.phAcid });
      row.right
        .text(String(count.right))
        .attr({ fill: count.equal ? palette.canvasText : palette.phAcid });
      row.mark.text(count.equal ? '✓' : '≠').attr({ fill: count.equal ? palette.chemProduct : palette.phAcid });
    });

    const theta = deg(state.tilt);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const leftEnd: [number, number] = [
      SCALE.cx - SCALE.halfLen * cos,
      SCALE.cy - SCALE.halfLen * sin,
    ];
    const rightEnd: [number, number] = [
      SCALE.cx + SCALE.halfLen * cos,
      SCALE.cy + SCALE.halfLen * sin,
    ];

    ctx.beam.plot(leftEnd[0], leftEnd[1], rightEnd[0], rightEnd[1]);
    ctx.needle.plot(SCALE.cx, SCALE.cy, SCALE.cx - sin * 56, SCALE.cy + cos * 56);

    const placePan = (pan: PanEls, end: [number, number]) => {
      const plateY = end[1] + SCALE.panDrop;
      pan.hanger.plot(end[0], end[1], end[0], plateY);
      pan.plate.attr({
        x: end[0] - SCALE.panW / 2,
        y: plateY,
        width: SCALE.panW,
        height: 7,
      });
      pan.label.attr({ x: end[0], y: plateY + 26 });
    };
    placePan(ctx.panL, leftEnd);
    placePan(ctx.panR, rightEnd);

    const statusLabel = STATUS_LABELS[state.status];
    const statusColor = STATUS_COLORS[state.status];
    const badgeWidth = statusLabel.length * 13 + 28;
    ctx.badgeRect.attr({
      x: 400 - badgeWidth / 2,
      width: badgeWidth,
      fill: rgba(statusColor, 0.12),
      stroke: statusColor,
    });
    ctx.badgeText.text(statusLabel).attr({ x: 400, fill: statusColor });
  }, [equationId, coeffs]);

  useSVGScene(svgRef, (s) => {
    const reactantColor = palette.chemReactant;
    const productColor = palette.chemProduct;

    const slot = (x: number, color: string): SlotEls => {
      const group = s.group();
      const coeff = group
        .text('1')
        .attr({
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '16px',
          'font-weight': 'bold',
        })
        .fill(color);
      const formula = group
        .text('')
        .attr({
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '22px',
          'font-weight': 'bold',
        })
        .fill(color);
      coeff.attr({ y: EQUATION_Y });
      formula.attr({ x, y: EQUATION_Y });
      return { group, coeff, formula };
    };

    const reactants = REACTANT_X.map((x) => slot(x, reactantColor));
    const products = PRODUCT_X.map((x) => slot(x, productColor));

    const plusR = s
      .text('+')
      .attr({
        x: PLUS_R_X,
        y: EQUATION_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '20px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const plusP = s
      .text('+')
      .attr({
        x: PLUS_P_X,
        y: EQUATION_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '20px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const arrowLine = s
      .line(ARROW_X1, ARROW_Y, ARROW_X2 - 12, ARROW_Y)
      .stroke({ color: palette.objectStroke, width: 2.5 });

    const arrow = s
      .polygon(
        `${ARROW_X2},${ARROW_Y} ${ARROW_X2 - 14},${ARROW_Y - 6} ${ARROW_X2 - 14},${ARROW_Y + 6}`,
      )
      .fill(palette.objectStroke);

    const condition = s
      .text('')
      .attr({
        x: CONDITION_X,
        y: ARROW_Y - 16,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    const sideTitleL = s
      .text('反应物')
      .attr({
        x: (REACTANT_X[0] + REACTANT_X[1]) / 2,
        y: 100,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(reactantColor);

    const sideTitleR = s
      .text('生成物')
      .attr({
        x: (PRODUCT_X[0] + PRODUCT_X[1]) / 2,
        y: 100,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(productColor);

    const rowTitle = s
      .text('原子计数（反应物侧 / 生成物侧）')
      .attr({
        x: TABLE.left,
        y: TABLE.headerY,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const columnY = TABLE.headerY + 24;
    s
      .text('元素')
      .attr({
        x: 76,
        y: columnY,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);
    s
      .text('反应物侧')
      .attr({
        x: 250,
        y: columnY,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);
    s
      .text('生成物侧')
      .attr({
        x: 366,
        y: columnY,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);
    s
      .text('比较')
      .attr({
        x: 412,
        y: columnY,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    const rows: RowEls[] = [0, 1, 2].map((index) => {
      const group = s.group();
      const y = TABLE.rowY0 + index * (TABLE.rowH + TABLE.rowGap);
      const rect = group
        .rect(TABLE.right - TABLE.left, TABLE.rowH)
        .attr({ x: TABLE.left, y: y - TABLE.rowH / 2, rx: 6 });
      const element = group
        .text('')
        .attr({
          x: 76,
          y,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '14px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      const left = group
        .text('')
        .attr({
          x: 250,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '15px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      const right = group
        .text('')
        .attr({
          x: 366,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '15px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      const mark = group
        .text('')
        .attr({
          x: 412,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '15px',
          'font-weight': 'bold',
        })
        .fill(palette.chemProduct);
      return { group, rect, element, left, right, mark };
    });

    const caption = s
      .text('只能改系数、不能改下标')
      .attr({
        x: TABLE.left,
        y: TABLE.rowY0 + 3 * (TABLE.rowH + TABLE.rowGap) + 18,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    s
      .text('质量守恒天平')
      .attr({
        x: SCALE.cx,
        y: 190,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const post = s
      .line(SCALE.cx, SCALE.cy + 6, SCALE.cx, 368)
      .stroke({ color: palette.objectStroke, width: 3 });

    s
      .polygon(`${SCALE.cx},${SCALE.cy} ${SCALE.cx - 18},${SCALE.cy + 30} ${SCALE.cx + 18},${SCALE.cy + 30}`)
      .fill(palette.object);

    s
      .rect(120, 8)
      .attr({ x: SCALE.cx - 60, y: 368, rx: 3 })
      .fill(palette.object);

    const beam = s
      .line(SCALE.cx - SCALE.halfLen, SCALE.cy, SCALE.cx + SCALE.halfLen, SCALE.cy)
      .stroke({ color: palette.objectStroke, width: 3, linecap: 'round' });

    const needle = s
      .line(SCALE.cx, SCALE.cy, SCALE.cx, SCALE.cy - 56)
      .stroke({ color: palette.statusActive, width: 2.5, linecap: 'round' });

    const pan = (): PanEls => {
      const group = s.group();
      const hanger = group
        .line(0, 0, 0, 0)
        .stroke({ color: palette.reference, width: 1.5 });
      const plate = group.rect(SCALE.panW, 7).attr({ rx: 3 }).fill(palette.chemMolecule);
      const label = group
        .text('')
        .attr({
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      return { group, hanger, plate, label };
    };

    const panL = pan();
    const panR = pan();
    panL.label.text('反应物');
    panR.label.text('生成物');

    const badgeRect = s
      .rect(180, 28)
      .radius(6)
      .attr({ x: 310, y: 120, 'stroke-width': 1.2 });

    const badgeText = s
      .text('')
      .attr({
        x: 400,
        y: 134,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    snapRef.current = {
      reactants,
      products,
      plusR,
      plusP,
      arrow,
      arrowLine,
      condition,
      rowTitle,
      sideTitleL,
      sideTitleR,
      rows,
      caption,
      beam,
      needle,
      post,
      panL,
      panR,
      badgeRect,
      badgeText,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const equation = getEquation(equationId);
  const state = computeBalance(equation, coeffs);
  const allSpecies = equation.reactants.concat(equation.products);
  const balancedElements = state.counts.filter((item) => item.equal).length;

  const selectEquation = (id: string) => {
    setEquationId(id);
    setCoeffs(initialCoeffs(getEquation(id)));
  };

  const stepCoeff = (index: number, delta: number) => {
    setCoeffs((prev) =>
      prev.map((value, i) => (i === index ? Math.max(COEFF_MIN, Math.min(COEFF_MAX, value + delta)) : value)),
    );
  };

  const kpiItems: KpiItem[] = [
    { label: '反应物总质量', value: `${state.leftMass}`, color: palette.chemReactant },
    { label: '生成物总质量', value: `${state.rightMass}`, color: palette.chemProduct },
    { label: '已配平元素', value: `${balancedElements} / ${state.counts.length}` },
    { label: '反应物原子总数', value: `${state.leftTotal}` },
    {
      label: '配平状态',
      value: STATUS_LABELS[state.status],
      color: STATUS_COLORS[state.status],
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="质量守恒定律">
            参加化学反应的各物质的质量总和，等于反应后生成的各物质的质量总和。
            配平的本质就是让反应前后每种元素的原子个数保持不变，因为原子的种类和数目在化学变化中都不会改变。
          </PrincipleCard>
          <PrincipleCard title="配平的依据">
            化学方程式两边每种元素的原子个数必须相等。所以配平时要逐个元素核对两侧的原子总数，
            只有全部元素都相等，方程式才算配平，部分元素相等不能算配平。
          </PrincipleCard>
          <PrincipleCard title="只能改系数">
            配平只能调整化学式前面的系数，绝不能改动化学式右下角的下标。改下标等于换了一种物质，
            例如把 H₂O 改成 H₂O₂ 就变成了过氧化氢，反应已经变了，不再配平原来的反应。
          </PrincipleCard>
          <PrincipleCard title="最小整数系数">
            配平结果要化成最简整数比。如果所有系数还能同时除以同一个大于 1 的整数，说明还没约到最简，
            例如 4H₂ + 2O₂ → 4H₂O 应约成 2H₂ + O₂ → 2H₂O。
          </PrincipleCard>
        </>
      }
      reference="参加反应的各物质质量总和等于生成的各物质质量总和；配平只能改系数、不能改下标，且系数要化为最简整数比。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend
          items={[
            { label: '反应物', color: palette.chemReactant },
            { label: '生成物', color: palette.chemProduct },
            { label: '原子', color: palette.chemAtom },
            { label: '天平', color: palette.chemMolecule },
          ]}
          note="天平指针偏转方向指向质量较大的一侧"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="tap">
            <span className="font-semibold">用 ± 按钮增减系数</span>，切换方程式，观察配平检查如何逐项通过。
          </OperationHint>
          <h3 className="text-lg font-semibold">选择方程式</h3>
          <div className="grid grid-cols-2 gap-2">
            {EQUATIONS.map((item) => (
              <Button
                key={item.id}
                variant={equationId === item.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => selectEquation(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">调整系数</h3>
          <div className="space-y-3">
            {allSpecies.map((item, index) => (
              <div key={item.id} className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold">
                  {coeffs[index]} {item.formula}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => stepCoeff(index, -1)}
                    disabled={coeffs[index] <= COEFF_MIN}
                    aria-label={`减小 ${item.formula} 的系数`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => stepCoeff(index, 1)}
                    disabled={coeffs[index] >= COEFF_MAX}
                    aria-label={`增大 ${item.formula} 的系数`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">只能改系数、不能改下标</p>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设</h3>
          <div className="grid grid-cols-2 gap-2">
            {BALANCE_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => {
                  setEquationId(preset.equationId);
                  setCoeffs(preset.coeffs);
                }}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => {
                setEquationId(DEFAULT_BALANCE_INPUT.equationId);
                setCoeffs(DEFAULT_BALANCE_INPUT.coeffs);
              }}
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

export default BalancingEquations;