import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, Line, Path, Text } from '@svgdotjs/svg.js';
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
  B_MAX,
  B_MIN,
  B_STEP,
  DEFAULT_INPUT,
  K_MAX,
  K_MIN,
  K_STEP,
  PLOT,
  PRESETS,
  X_MAX,
  X_MIN,
  X_TICKS,
  Y_MAX,
  Y_MIN,
  Y_TICKS,
  evaluate,
  formatNum,
  fromScreenX,
  linePath,
  probeRange,
  snapK,
  solveLinear,
  toScreen,
  type LinearInput,
} from '@/lib/math/linear';

const SLUG = 'linear-function-graph';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const ORIGIN_X = toScreen(0, 0).x;
const ORIGIN_Y = toScreen(0, 0).y;

const CLIP_ID = 'linear-plot-clip';
const CLIP_URL = `url(#${CLIP_ID})`;

const HANDLE_RADIUS = 16;

const textWidth = (text: string, size = 11) => text.length * size * 0.6 + 4;

interface SceneEls {
  baseLine: Path;
  refLine: Path;
  curve: Path;
  gapArrow: Path;
  gapLabel: Text;
  fnLabel: Text;
  yDot: Circle;
  yLabel: Text;
  xDot: Circle;
  xLabel: Text;
  probeDot: Circle;
  probeLabel: Text;
  runEdge: Line;
  riseEdge: Line;
  runLabel: Text;
  riseLabel: Text;
}

const LinearFunctionGraph: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);
  const probePosRef = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<LinearInput>(DEFAULT_INPUT);

  const [input, setInput] = useState<LinearInput>(DEFAULT_INPUT);
  const [probeX, setProbeX] = useState(1);
  const [showBaseline, setShowBaseline] = useState(true);

  inputRef.current = input;

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const sol = solveLinear(input);
    const range = probeRange(input.k, input.b);
    const px = Math.max(range.lo, Math.min(range.hi, probeX));
    const py = evaluate(input, px);

    ctx.curve.plot(linePath(input));
    ctx.refLine.plot(linePath({ k: input.k, b: 0 }));
    ctx.baseLine.plot(linePath({ k: 1, b: 0 })).opacity(showBaseline ? 1 : 0);

    ctx.fnLabel.text(sol.passesOrigin ? '正比例函数 y = kx（过原点）' : '一次函数 y = kx + b');

    const point = toScreen(px, py);
    ctx.probeDot.center(point.x, point.y);
    probePosRef.current = point;

    const probeText = `(${formatNum(px)}, ${formatNum(py)})`;
    const probeW = textWidth(probeText, 11);
    let anchor: 'start' | 'end' = point.x < ORIGIN_X ? 'start' : 'end';
    let labelX = anchor === 'start' ? point.x + 10 : point.x - 10;
    if (anchor === 'start' && labelX + probeW > PLOT.right - 4) {
      anchor = 'end';
      labelX = point.x - 10;
    } else if (anchor === 'end' && labelX - probeW < PLOT.left + 4) {
      anchor = 'start';
      labelX = point.x + 10;
    }
    ctx.probeLabel.text(probeText).attr({ x: labelX, y: point.y - 12, 'text-anchor': anchor });

    const yAt = (x: number) => evaluate(input, x);
    const inRange = (x: number, y: number) =>
      x >= X_MIN && x <= X_MAX && y >= Y_MIN && y <= Y_MAX;
    const leftOK = inRange(px - 1, yAt(px - 1));

    let startX = px;
    let startY = py;
    let cornerX = px + 1;
    let cornerY = py;
    let endX = px + 1;
    let endY = yAt(px + 1);
    if (leftOK) {
      startX = px - 1;
      startY = yAt(px - 1);
      cornerX = px;
      cornerY = startY;
      endX = px;
      endY = py;
    }

    const runStart = toScreen(startX, startY);
    const corner = toScreen(cornerX, cornerY);
    const riseEnd = toScreen(endX, endY);
    ctx.runEdge.plot(runStart.x, runStart.y, corner.x, corner.y);
    ctx.riseEdge.plot(corner.x, corner.y, riseEnd.x, riseEnd.y);
    ctx.runLabel
      .text('1')
      .attr({
        x: (runStart.x + corner.x) / 2,
        y: runStart.y + 14,
        'text-anchor': 'middle',
      });
    const riseOnRight = corner.x < (PLOT.left + PLOT.right) / 2;
    ctx.riseLabel
      .text(`${input.k > 0 ? '↑' : '↓'}${formatNum(Math.abs(input.k), 1)}`)
      .attr({
        x: corner.x + (riseOnRight ? 8 : -8),
        y: (corner.y + riseEnd.y) / 2,
        'text-anchor': riseOnRight ? 'start' : 'end',
      });

    const yPoint = toScreen(0, sol.yIntercept);
    ctx.yDot.center(yPoint.x, yPoint.y);
    ctx.yLabel
      .text(`(0, ${formatNum(sol.yIntercept, 1)})`)
      .attr({ x: yPoint.x + 12, y: yPoint.y + 16 });

    const xIn = sol.xIntercept;
    if (!sol.passesOrigin && xIn >= X_MIN && xIn <= X_MAX) {
      const xPoint = toScreen(xIn, 0);
      ctx.xDot.center(xPoint.x, xPoint.y).show();
      ctx.xLabel
        .text(`(${formatNum(xIn)}, 0)`)
        .attr({ x: xPoint.x, y: xPoint.y + 18, 'text-anchor': 'middle' })
        .show();
    } else {
      ctx.xDot.hide();
      ctx.xLabel.hide();
    }

    if (sol.passesOrigin) {
      ctx.gapArrow.hide();
      ctx.gapLabel.hide();
    } else {
      const gx = ORIGIN_X + 16;
      const top = toScreen(0, Math.max(0, input.b)).y;
      const bottom = toScreen(0, Math.min(0, input.b)).y;
      ctx.gapArrow
        .plot(
          `M ${gx - 4},${top + 8} L ${gx},${top} L ${gx + 4},${top + 8} ` +
            `M ${gx},${top} L ${gx},${bottom} ` +
            `M ${gx - 4},${bottom - 8} L ${gx},${bottom} L ${gx + 4},${bottom - 8}`,
        )
        .show();
      ctx.gapLabel
        .text(`|b| = ${formatNum(Math.abs(input.b), 1)}`)
        .attr({ x: gx + 8, y: (top + bottom) / 2, 'text-anchor': 'start' })
        .show();
    }
  }, [input, probeX, showBaseline]);

  useSVGScene(svgRef, (s) => {
    const clip = s.clip().id(CLIP_ID);
    clip.rect(PLOT.right - PLOT.left, PLOT.bottom - PLOT.top).move(PLOT.left, PLOT.top);

    X_TICKS.filter((tick) => tick !== 0).forEach((tick) => {
      const x = toScreen(tick, 0).x;
      s.line(x, PLOT.top, x, PLOT.bottom).stroke({
        color: rgba(palette.objectStroke, 0.08),
        width: 1,
      });
    });
    Y_TICKS.filter((tick) => tick !== 0).forEach((tick) => {
      const y = toScreen(0, tick).y;
      s.line(PLOT.left, y, PLOT.right, y).stroke({
        color: rgba(palette.objectStroke, 0.08),
        width: 1,
      });
    });

    s.line(PLOT.left, ORIGIN_Y, PLOT.right, ORIGIN_Y).stroke({
      color: palette.objectStroke,
      width: 1.6,
      linecap: 'round',
    });
    s.line(ORIGIN_X, PLOT.top, ORIGIN_X, PLOT.bottom).stroke({
      color: palette.objectStroke,
      width: 1.6,
      linecap: 'round',
    });
    s.polygon(
      `${PLOT.right},${ORIGIN_Y} ${PLOT.right - 11},${ORIGIN_Y - 5} ${PLOT.right - 11},${ORIGIN_Y + 5}`,
    ).attr({ fill: palette.objectStroke });
    s.polygon(
      `${ORIGIN_X},${PLOT.top} ${ORIGIN_X - 5},${PLOT.top + 11} ${ORIGIN_X + 5},${PLOT.top + 11}`,
    ).attr({ fill: palette.objectStroke });

    s.text('x')
      .attr({
        fill: palette.canvasText,
        'font-size': '13px',
        'font-weight': 'bold',
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        x: PLOT.right - 4,
        y: ORIGIN_Y - 14,
      });
    s.text('y')
      .attr({
        fill: palette.canvasText,
        'font-size': '13px',
        'font-weight': 'bold',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: ORIGIN_X + 8,
        y: PLOT.top + 4,
      });

    X_TICKS.filter((tick) => tick !== 0).forEach((tick) => {
      const x = toScreen(tick, 0).x;
      s.line(x, ORIGIN_Y - 4, x, ORIGIN_Y + 4).stroke({
        color: palette.objectStroke,
        width: 1.4,
      });
      s.text(String(tick))
        .attr({
          fill: palette.canvasText,
          'font-size': '11px',
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'paint-order': 'stroke',
          stroke: palette.canvasBg,
          'stroke-width': '3px',
          x,
          y: ORIGIN_Y + 18,
        });
    });

    Y_TICKS.filter((tick) => tick !== 0).forEach((tick) => {
      const y = toScreen(0, tick).y;
      s.line(ORIGIN_X - 4, y, ORIGIN_X + 4, y).stroke({
        color: palette.objectStroke,
        width: 1.4,
      });
      s.text(String(tick))
        .attr({
          fill: palette.canvasText,
          'font-size': '11px',
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'paint-order': 'stroke',
          stroke: palette.canvasBg,
          'stroke-width': '3px',
          x: ORIGIN_X - 10,
          y,
        });
    });

    s.text('0')
      .attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'paint-order': 'stroke',
        stroke: palette.canvasBg,
        'stroke-width': '3px',
        x: ORIGIN_X - 10,
        y: ORIGIN_Y + 18,
      });

    s.text('横纵同比例：1 格 = 1 单位，k = 1 时直线为 45°')
      .attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: PLOT.left,
        y: HEIGHT - 20,
      });

    const baseLine = s.path('M0,0').attr({
      fill: 'none',
      stroke: palette.mathBaseline,
      'stroke-width': 1.5,
      'clip-path': CLIP_URL,
    });

    const refLine = s.path('M0,0').attr({
      fill: 'none',
      stroke: palette.mathReference,
      'stroke-width': 2,
      'stroke-dasharray': '7 5',
      'stroke-linecap': 'round',
      'clip-path': CLIP_URL,
    });

    const curve = s.path('M0,0').attr({
      fill: 'none',
      stroke: palette.mathCurve,
      'stroke-width': 2.5,
      'stroke-linecap': 'round',
      'clip-path': CLIP_URL,
    });

    const gapArrow = s.path('M0,0').attr({
      fill: 'none',
      stroke: palette.mathVertex,
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
    });

    const gapLabel = s.text('').attr({
      fill: palette.mathVertex,
      'font-size': '11px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const fnLabel = s.text('').attr({
      fill: palette.mathCurve,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
      x: PLOT.left + 10,
      y: PLOT.top + 16,
    });

    const yDot = s
      .circle(8)
      .attr({ fill: palette.mathRoot, stroke: '#ffffff', 'stroke-width': 1.5 });
    const yLabel = s.text('').attr({
      fill: palette.mathRoot,
      'font-size': '11px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const xDot = s
      .circle(8)
      .attr({ fill: palette.mathRoot, stroke: '#ffffff', 'stroke-width': 1.5 });
    const xLabel = s.text('').attr({
      fill: palette.mathRoot,
      'font-size': '11px',
      'font-weight': 'bold',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const probeDot = s
      .circle(10)
      .attr({ fill: palette.mathProbe, stroke: '#ffffff', 'stroke-width': 1.5 });

    const probeLabel = s.text('').attr({
      fill: palette.mathProbe,
      'font-size': '11px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const runEdge = s.line(0, 0, 0, 0).stroke({
      color: palette.mathProbe,
      width: 1.8,
      linecap: 'round',
    });
    const riseEdge = s.line(0, 0, 0, 0).stroke({
      color: palette.mathProbe,
      width: 1.8,
      linecap: 'round',
    });

    const runLabel = s.text('').attr({
      fill: palette.mathProbe,
      'font-size': '11px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });
    const riseLabel = s.text('').attr({
      fill: palette.mathProbe,
      'font-size': '11px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    snapRef.current = {
      baseLine,
      refLine,
      curve,
      gapArrow,
      gapLabel,
      fnLabel,
      yDot,
      yLabel,
      xDot,
      xLabel,
      probeDot,
      probeLabel,
      runEdge,
      riseEdge,
      runLabel,
      riseLabel,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    svg.style.touchAction = 'none';

    const toSvgPoint = (clientX: number, clientY: number) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return { x: clientX, y: clientY };
      const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return { x: pt.x, y: pt.y };
    };

    let dragging = false;

    const nearProbe = (x: number, y: number) => {
      const pos = probePosRef.current;
      return pos ? Math.hypot(x - pos.x, y - pos.y) <= HANDLE_RADIUS : false;
    };

    const onPointerDown = (e: PointerEvent) => {
      const pt = toSvgPoint(e.clientX, e.clientY);
      if (!nearProbe(pt.x, pt.y)) return;
      dragging = true;
      e.preventDefault();
      svg.style.cursor = 'grabbing';
      svg.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const pt = toSvgPoint(e.clientX, e.clientY);
      if (!dragging) {
        svg.style.cursor = nearProbe(pt.x, pt.y) ? 'grab' : 'default';
        return;
      }
      const raw = fromScreenX(pt.x);
      const r = probeRange(inputRef.current.k, inputRef.current.b);
      setProbeX(Math.max(r.lo, Math.min(r.hi, raw)));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (svg.hasPointerCapture(e.pointerId)) {
        svg.releasePointerCapture(e.pointerId);
      }
      svg.style.cursor = 'grab';
    };

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onPointerUp);
    svg.addEventListener('pointercancel', onPointerUp);

    return () => {
      svg.removeEventListener('pointerdown', onPointerDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onPointerUp);
      svg.removeEventListener('pointercancel', onPointerUp);
      svg.style.touchAction = '';
    };
  }, []);

  const sol = solveLinear(input);

  const update = (patch: Partial<LinearInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const kpiItems: KpiItem[] = [
    {
      label: '一次项系数 k',
      value: `${formatNum(input.k, 1)} ${sol.slopeUp ? '上升' : '下降'} · ${sol.steepness}`,
      color: palette.mathCurve,
    },
    { label: '常数项 b', value: formatNum(input.b, 1) },
    {
      label: '与 y 轴交点',
      value: `(0, ${formatNum(sol.yIntercept, 1)})`,
      color: palette.mathRoot,
    },
    {
      label: '与 x 轴交点',
      value: sol.passesOrigin ? '过原点' : `(${formatNum(sol.xIntercept)}, 0)`,
      color: palette.mathRoot,
    },
    {
      label: '增减性',
      value: sol.slopeUp ? 'y 随 x 增大而增大' : 'y 随 x 增大而减小',
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="k 决定倾斜方向与陡缓">
            <strong>k</strong> 的符号决定直线上升还是下降：<em>k &gt; 0</em> 上升，<em>k &lt; 0</em> 下降；
            |k| 越大直线越陡。因为画布横纵同比例，<em>k = 1</em> 时直线恰好与水平方向呈 45°，
            屏幕上看到的倾斜就是真实的斜率。
          </PrincipleCard>
          <PrincipleCard title="b 是与 y 轴的交点，也是平移量">
            令 x = 0，得 y = b，所以直线一定经过 (0, b)。图中虚线是同一 k 下的参考直线
            y = kx，它与当前直线<strong>严格平行</strong>，两者之间的竖直间距恒等于 |b|——
            这正是「b 只让直线上下平移、不改变倾斜」的证据。
          </PrincipleCard>
          <PrincipleCard title="b = 0 时是正比例函数">
            当 b = 0，直线变成 y = kx，一定过原点，这时它叫<strong>正比例函数</strong>。
            它是 b = 0 的特例，仍属于一次函数。拖动 b 滑块到 0，可以看到两条直线重合。
          </PrincipleCard>
          <PrincipleCard title="探针小三角读出 k 的数值">
            拖动直线上的探针点，它旁边的直角小三角表示：每<strong>向右 1 格</strong>，
            y 就<strong>变化 k</strong>。k 为正时向上、为负时向下。这就是「斜率 = 每走一格升多少」的含义。
          </PrincipleCard>
        </>
      }
      reference="k 决定倾斜方向与陡缓（k = 1 为 45°），b 是与 y 轴的交点并造成整体上下平移；b = 0 时为正比例函数、过原点；探针小三角表明每向右 1 格 y 变化 k。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend
          items={[
            { label: '当前直线 y = kx + b', color: palette.mathCurve },
            { label: '参考直线 y = kx', color: palette.mathReference },
            { label: '基准线 y = x', color: palette.mathBaseline },
            { label: '探针与升降小三角', color: palette.mathProbe },
            { label: '与坐标轴交点', color: palette.mathRoot },
          ]}
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="hand">
            <span className="font-semibold">拖动画面上的探针点</span>，或滑动 k、b 滑块，观察斜率与截距如何决定直线。
          </OperationHint>
          <h3 className="font-semibold text-lg">预设直线</h3>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant={
                  input.k === preset.input.k && input.b === preset.input.b ? 'default' : 'outline'
                }
                size="sm"
                onClick={() => setInput(preset.input)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg">参数调节</h3>
          <div className="space-y-3">
            <ParamSlider
              label="一次项系数 k"
              value={input.k}
              min={K_MIN}
              max={K_MAX}
              step={K_STEP}
              onValueChange={(v) => update({ k: snapK(v, input.k) })}
              formatValue={(v) => formatNum(v, 1)}
            />
            <ParamSlider
              label="常数项 b"
              value={input.b}
              min={B_MIN}
              max={B_MAX}
              step={B_STEP}
              onValueChange={(v) => update({ b: v })}
              formatValue={(v) => formatNum(v, 1)}
            />
          </div>
          <div className="text-sm text-muted-foreground">
            一次函数要求 k ≠ 0：k = 0 时图像退化为水平直线（常函数），不再是一次函数，
            因此滑块经过 0 时会自动吸附到 ±0.5。
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-lg">基准线</h3>
          <Button
            variant={showBaseline ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowBaseline((prev) => !prev)}
          >
            基准线 y = x：{showBaseline ? '开' : '关'}
          </Button>
          <div className="text-sm text-muted-foreground">
            基准线是 45° 参考线，用来对照 k 比 1 更陡还是更缓、正负斜率是否对称。
          </div>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default LinearFunctionGraph;