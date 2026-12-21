import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Polygon, Polyline, Rect, Text } from '@svgdotjs/svg.js';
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
import { magnetize, roundTo } from '@/lib/math/quadratic';

const SLUG = 'pythagorean-chord';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const SIDE_MIN = 1;
const SIDE_MAX = 7;
const SIDE_STEP = 0.5;

const DEFAULT_A = 3;
const DEFAULT_B = 4;

const SQUARE_LEFT = 78;
const SQUARE_TOP = 96;
const SQUARE_SIDE = 300;

const PANEL_LEFT = 428;
const BAR_LEFT = 440;
const BAR_WIDTH = 300;
const BAR_ROW_ONE = 252;
const BAR_ROW_TWO = 322;
const BAR_HEIGHT = 26;

const PRESET_SIDES = [3, 4, 5, 1, 7, 2, 6];

const num = (value: number): string => String(Math.round(value * 100) / 100);

const fmtSq = (value: number): string => String(Math.round(value * 10000) / 10000);

type Step = 'outer' | 'triangles' | 'inner' | 'equation' | 'all';

const STEPS: { id: Step; label: string }[] = [
  { id: 'outer', label: '① 大正方形' },
  { id: 'triangles', label: '② 四个三角形' },
  { id: 'inner', label: '③ 内正方形' },
  { id: 'equation', label: '④ 面积等式' },
  { id: 'all', label: '全部显示' },
];

interface Point {
  x: number;
  y: number;
}

const unit = (from: Point, to: Point): Point => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
};

const rightAnglePoints = (vertex: Point, p1: Point, p2: Point, size = 12): string => {
  const u1 = unit(vertex, p1);
  const u2 = unit(vertex, p2);
  const a1 = { x: vertex.x + u1.x * size, y: vertex.y + u1.y * size };
  const a2 = { x: vertex.x + u2.x * size, y: vertex.y + u2.y * size };
  const corner = { x: a1.x + u2.x * size, y: a1.y + u2.y * size };
  return `${a1.x},${a1.y} ${corner.x},${corner.y} ${a2.x},${a2.y}`;
};

const polyPoints = (points: Point[]): string =>
  points.map((point) => `${point.x},${point.y}`).join(' ');

const midPoint = (p1: Point, p2: Point): Point => ({
  x: (p1.x + p2.x) / 2,
  y: (p1.y + p2.y) / 2,
});

interface SceneEls {
  outer: Polygon;
  triangles: Polygon[];
  inner: Polygon;
  marks: Polyline[];
  outerArea: Text;
  innerArea: Text;
  triArea: Text[];
  sideA: Text;
  sideB: Text;
  sideBTall: Text;
  sideATall: Text;
  cLabel: Text;
  formula1: Text;
  formula2: Text;
  formula3: Text;
  barA: Rect;
  barB: Rect;
  barC: Rect;
  barAValue: Text;
  barBValue: Text;
  barCValue: Text;
  barTitle1: Text;
  barTitle2: Text;
  verdict: Text;
}

const PythagoreanChord: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);

  const [a, setA] = useState(DEFAULT_A);
  const [b, setB] = useState(DEFAULT_B);
  const [step, setStep] = useState<Step>('all');

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const side = a + b;
    const scale = SQUARE_SIDE / side;
    const toPoint = (u: number, v: number): Point => ({
      x: SQUARE_LEFT + u * scale,
      y: SQUARE_TOP + v * scale,
    });

    const A = toPoint(0, 0);
    const B = toPoint(side, 0);
    const C = toPoint(side, side);
    const D = toPoint(0, side);
    const Q1 = toPoint(a, 0);
    const Q2 = toPoint(side, a);
    const Q3 = toPoint(side - a, side);
    const Q4 = toPoint(0, side - a);

    const c2 = a * a + b * b;
    const c = Math.sqrt(c2);
    const s2 = side * side;
    const triTotal = 2 * a * b;

    ctx.outer.plot(polyPoints([A, B, C, D]));

    const triPts = [
      [B, Q1, Q2],
      [C, Q2, Q3],
      [D, Q3, Q4],
      [A, Q4, Q1],
    ];
    triPts.forEach((points, i) => {
      ctx.triangles[i].plot(polyPoints(points));
    });
    ctx.inner.plot(polyPoints([Q1, Q2, Q3, Q4]));

    const marks = [
      rightAnglePoints(B, Q1, Q2),
      rightAnglePoints(C, Q2, Q3),
      rightAnglePoints(D, Q3, Q4),
      rightAnglePoints(A, Q4, Q1),
    ];
    marks.forEach((points, i) => {
      ctx.marks[i].plot(points);
    });

    ctx.sideA
      .text(`a = ${num(a)}`)
      .attr({ x: (A.x + Q1.x) / 2, y: SQUARE_TOP - 10 });
    ctx.sideB
      .text(`b = ${num(b)}`)
      .attr({ x: (Q1.x + B.x) / 2, y: SQUARE_TOP - 10 });
    ctx.sideBTall
      .text(`b = ${num(b)}`)
      .attr({ x: SQUARE_LEFT - 12, y: (A.y + Q4.y) / 2, 'text-anchor': 'end' });
    ctx.sideATall
      .text(`a = ${num(a)}`)
      .attr({ x: SQUARE_LEFT - 12, y: (Q4.y + D.y) / 2, 'text-anchor': 'end' });

    const cMid = midPoint(Q1, Q2);
    const towardB = unit(cMid, B);
    ctx.cLabel.text(`c = ${num(c)}`).attr({
      x: cMid.x + towardB.x * 20,
      y: cMid.y + towardB.y * 20 + 4,
    });

    const center = toPoint(side / 2, side / 2);
    ctx.outerArea
      .text(`大正方形 S = (a+b)² = ${fmtSq(s2)}`)
      .attr({ x: center.x, y: SQUARE_TOP - 36 });
    ctx.innerArea
      .text(`内正方形 c² = ${fmtSq(c2)}`)
      .attr({ x: center.x, y: center.y + 5 });

    const triCentroids = triPts.map((points) => ({
      x: (points[0].x + points[1].x + points[2].x) / 3,
      y: (points[0].y + points[1].y + points[2].y) / 3,
    }));
    triCentroids.forEach((point, i) => {
      ctx.triArea[i]
        .text('½ab')
        .attr({ x: point.x, y: point.y + 4 });
    });

    const dimAll = step === 'equation';
    const highlightOuter = step === 'outer' || step === 'all';
    const highlightTri = step === 'triangles' || step === 'all';
    const highlightInner = step === 'inner' || step === 'all';

    ctx.outer.attr({
      fill: highlightOuter ? rgba(palette.geoTriangle, 0.1) : rgba(palette.geoTriangle, 0.03),
      stroke: highlightOuter ? palette.objectStroke : rgba(palette.objectStroke, 0.5),
      'stroke-width': highlightOuter ? 2.4 : 1.4,
      opacity: dimAll ? 0.5 : 1,
    });
    ctx.triangles.forEach((triangle) => {
      triangle.attr({
        fill: highlightTri ? rgba(palette.geoRightAngle, 0.16) : rgba(palette.geoRightAngle, 0.05),
        stroke: highlightTri ? palette.geoRightAngle : rgba(palette.geoRightAngle, 0.4),
        'stroke-width': highlightTri ? 1.8 : 1,
        opacity: dimAll ? 0.45 : 1,
      });
    });
    ctx.inner.attr({
      fill: highlightInner ? rgba(palette.geoSquareC, 0.28) : rgba(palette.geoSquareC, 0.12),
      stroke: palette.geoHypotenuse,
      'stroke-width': highlightInner ? 2.6 : 2,
      opacity: dimAll ? 0.6 : 1,
    });
    ctx.marks.forEach((mark) => {
      mark.attr({
        stroke: palette.geoRightAngle,
        opacity: highlightTri ? 1 : 0.55,
      });
    });

    ctx.outerArea.attr({ opacity: highlightOuter ? 1 : 0.5 });
    ctx.innerArea.attr({ opacity: highlightInner ? 1 : 0.55 });
    ctx.triArea.forEach((text) => {
      if (highlightTri) {
        text.show();
      } else {
        text.hide();
      }
    });
    ctx.sideA.attr({ opacity: dimAll ? 0.5 : 1 });
    ctx.sideB.attr({ opacity: dimAll ? 0.5 : 1 });
    ctx.sideBTall.attr({ opacity: dimAll ? 0.5 : 1 });
    ctx.sideATall.attr({ opacity: dimAll ? 0.5 : 1 });
    ctx.cLabel.attr({ opacity: dimAll ? 0.5 : 1 });

    ctx.formula1
      .text(`① S = (a+b)² = ${num(side)}² = ${fmtSq(s2)}`)
      .attr({ opacity: step === 'outer' || step === 'all' ? 1 : 0.45 });
    ctx.formula2
      .text(`② S = 4 × ½ab + c² = ${fmtSq(triTotal)} + ${fmtSq(c2)} = ${fmtSq(s2)}`)
      .attr({ opacity: step === 'triangles' || step === 'inner' || step === 'all' ? 1 : 0.45 });
    ctx.formula3
      .text(`③ ①②相等 ⇒ a² + b² = ${fmtSq(c2)} = c²`)
      .attr({ opacity: step === 'inner' || step === 'equation' || step === 'all' ? 1 : 0.45 });

    const barScale = BAR_WIDTH / c2;
    const barAWidth = a * a * barScale;
    const barBWidth = b * b * barScale;

    ctx.barA.attr({ width: Math.max(barAWidth, 0.5), height: BAR_HEIGHT });
    ctx.barB
      .attr({ width: Math.max(barBWidth, 0.5), height: BAR_HEIGHT })
      .move(BAR_LEFT + barAWidth, BAR_ROW_ONE);
    ctx.barC.attr({ width: BAR_WIDTH, height: BAR_HEIGHT });

    ctx.barTitle1.text(`a² + b² = ${fmtSq(a * a)} + ${fmtSq(b * b)} = ${fmtSq(c2)}`);
    ctx.barTitle2.text(`c² = ${fmtSq(c2)}`);

    ctx.barAValue
      .text(`a² = ${fmtSq(a * a)}`)
      .attr({ x: BAR_LEFT + barAWidth / 2, y: BAR_ROW_ONE + BAR_HEIGHT / 2 + 4 });
    ctx.barBValue
      .text(`b² = ${fmtSq(b * b)}`)
      .attr({ x: BAR_LEFT + barAWidth + barBWidth / 2, y: BAR_ROW_ONE + BAR_HEIGHT / 2 + 4 });
    ctx.barCValue
      .text(`c² = ${fmtSq(c2)}`)
      .attr({ x: BAR_LEFT + BAR_WIDTH / 2, y: BAR_ROW_TWO + BAR_HEIGHT / 2 + 4 });

    ctx.barAValue.attr({ opacity: barAWidth > 46 ? 1 : 0 });
    ctx.barBValue.attr({ opacity: barBWidth > 46 ? 1 : 0 });
  }, [a, b, step]);

  useSVGScene(svgRef, (s) => {
    const outer = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });

    const triangles = [0, 1, 2, 3].map(() =>
      s.polygon('0,0 1,1 2,2').attr({ 'stroke-linejoin': 'round' }),
    );

    const inner = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });

    const marks = [0, 1, 2, 3].map(() =>
      s.polyline('0,0 1,1 2,2').attr({
        fill: 'none',
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );

    const labelAttr = {
      'font-size': '12px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    };

    const outerArea = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      fill: palette.objectStroke,
    });

    const innerArea = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      'font-size': '13px',
      fill: palette.geoHypotenuse,
    });

    const triArea = [0, 1, 2, 3].map(() =>
      s.text('').attr({
        ...labelAttr,
        'text-anchor': 'middle',
        'font-size': '11px',
        fill: palette.geoRightAngle,
      }),
    );

    const sideA = s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoSquareA });
    const sideB = s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoSquareB });
    const sideBTall = s
      .text('')
      .attr({ ...labelAttr, 'text-anchor': 'end', fill: palette.geoSquareB });
    const sideATall = s
      .text('')
      .attr({ ...labelAttr, 'text-anchor': 'end', fill: palette.geoSquareA });

    const cLabel = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      fill: palette.geoHypotenuse,
    });

    s.text('弦图（赵爽）：大正方形边长 a+b，四个全等直角三角形 + 一个边长 c 的内正方形')
      .attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: SQUARE_LEFT - 2,
        y: SQUARE_TOP + SQUARE_SIDE + 26,
      });

    const formula1 = s.text('').attr({
      fill: palette.objectStroke,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
      x: PANEL_LEFT,
      y: 118,
    });

    const formula2 = s.text('').attr({
      fill: palette.geoRightAngle,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
      x: PANEL_LEFT,
      y: 148,
    });

    const formula3 = s.text('').attr({
      fill: palette.geoHypotenuse,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
      x: PANEL_LEFT,
      y: 178,
    });

    const barTitle1 = s.text('').attr({
      fill: palette.canvasText,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: BAR_LEFT,
      y: BAR_ROW_ONE - 12,
    });

    const barTitle2 = s.text('').attr({
      fill: palette.canvasText,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: BAR_LEFT,
      y: BAR_ROW_TWO - 12,
    });

    const barA = s
      .rect(1, BAR_HEIGHT)
      .move(BAR_LEFT, BAR_ROW_ONE)
      .attr({ fill: palette.geoSquareA, rx: 3 });
    const barB = s
      .rect(1, BAR_HEIGHT)
      .move(BAR_LEFT, BAR_ROW_ONE)
      .attr({ fill: palette.geoSquareB, rx: 3 });
    const barC = s
      .rect(BAR_WIDTH, BAR_HEIGHT)
      .move(BAR_LEFT, BAR_ROW_TWO)
      .attr({ fill: palette.geoSquareC, rx: 3 });

    const barValueAttr = {
      'font-size': '11px',
      'font-weight': 'bold',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      fill: '#ffffff',
    };

    const barAValue = s.text('').attr(barValueAttr);
    const barBValue = s.text('').attr(barValueAttr);
    const barCValue = s.text('').attr(barValueAttr);

    const verdict = s
      .text('两条总长完全相等：a² + b² 与 c² 是同一条长度')
      .attr({
        fill: palette.geoHypotenuse,
        'font-size': '12px',
        'font-weight': 'bold',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: BAR_LEFT,
        y: BAR_ROW_TWO + BAR_HEIGHT + 34,
      });

    s.text('拖动 a、b 时大正方形大小不变，四个三角形与内正方形的形状随之改变')
      .attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: PANEL_LEFT,
        y: BAR_ROW_TWO + BAR_HEIGHT + 62,
      });

    snapRef.current = {
      outer,
      triangles,
      inner,
      marks,
      outerArea,
      innerArea,
      triArea,
      sideA,
      sideB,
      sideBTall,
      sideATall,
      cLabel,
      formula1,
      formula2,
      formula3,
      barA,
      barB,
      barC,
      barAValue,
      barBValue,
      barCValue,
      barTitle1,
      barTitle2,
      verdict,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const c = Math.sqrt(a * a + b * b);
  const side = a + b;
  const diff = a * a + b * b - c * c;

  const updateSide = (patch: { a?: number; b?: number }) => {
    if (patch.a !== undefined) setA(roundTo(patch.a, 2));
    if (patch.b !== undefined) setB(roundTo(patch.b, 2));
  };

  const kpiItems: KpiItem[] = [
    { label: '直角边 a', value: num(a), color: palette.geoSquareA },
    { label: '直角边 b', value: num(b), color: palette.geoSquareB },
    { label: '斜边 c', value: num(c), color: palette.geoHypotenuse, hint: '√(a² + b²)' },
    { label: 'a²', value: fmtSq(a * a), color: palette.geoSquareA },
    { label: 'b²', value: fmtSq(b * b), color: palette.geoSquareB },
    { label: 'a² + b²', value: fmtSq(a * a + b * b) },
    { label: 'c²', value: fmtSq(c * c), color: palette.geoSquareC },
    {
      label: 'a² + b² − c²',
      value: fmtSq(diff),
      color: palette.geoHypotenuse,
      hint: '恒为 0',
    },
  ];

  const legendItems = [
    { label: '大正方形（边长 a + b）', color: palette.geoTriangle },
    { label: '四个全等直角三角形（面积 ½ab）', color: palette.geoRightAngle },
    { label: '内正方形（边长 c）', color: palette.geoSquareC },
    { label: '斜边 c 与直角标记', color: palette.geoHypotenuse },
  ];

  const equalHint =
    Math.abs(a - b) < 0.26
      ? `此时 a = b，四个三角形都是等腰直角三角形；内正方形边长仍是斜边 c = ${num(
          c,
        )}，面积 ${fmtSq(a * a + b * b)}，只是相对外正方形旋转了 45°，依然是正方形，等式照样成立。`
      : `大正方形面积 ${fmtSq(side * side)} = 四个三角形 ${fmtSq(2 * a * b)} + 内正方形 ${fmtSq(
          a * a + b * b,
        )}，两边相减正是 a² + b² = c²。`;

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="弦图：一个大正方形拆成五块">
            外正方形边长是 a + b，面积为 (a + b)²。沿着四条边各取一点，把每条边分成 a 与 b
            两段，连接这四个点就得到四个全等的直角三角形，中间留下一个倾斜的正方形。
            它的每条边都是一个三角形的<strong>斜边</strong>，所以边长为 c、面积为 c²。
          </PrincipleCard>
          <PrincipleCard title="同一块面积，两种算法">
            外正方形可以看成「整体」：面积 (a + b)²；也可以看成「四个三角形加中间的正方形」：面积
            4 × ½ab + c²。两种算法算的是同一块面积，因此
            (a + b)² = 4 × ½ab + c²，展开左边得 a² + 2ab + b²，与右边的 2ab + c² 消去 2ab，
            就得到 a² + b² = c²。
          </PrincipleCard>
          <PrincipleCard title="为什么中间一定是正方形">
            四个三角形全等，它们的斜边长度都等于 c，四条边相等；相邻两个三角形的锐角加起来是
            90°，所以每个顶点处的角也是 90°。四条边相等且四个角都是直角，因此中间那块一定是
            正方形，面积就是 c²，而不是「看起来像正方形」。
          </PrincipleCard>
          <PrincipleCard title="和毕达哥拉斯图的关系">
            毕达哥拉斯图是把 a²、b²、c² 三个正方形分别挂在直角三角形的三条边上，再用等积变换把两块小正方形搬进斜边正方形；弦图则是把同一个等式压进一个大正方形里，用「整体 = 部分和」
            来证。两者是同一结论的两种摆放方式，那条路径已经单独做成
            <Link className="text-primary underline-offset-4 hover:underline" to="/pythagorean-figure/">
              毕达哥拉斯图证明
            </Link>
            演示；本页只用弦图，避免把两种图混成一张。
          </PrincipleCard>
          <PrincipleCard title="右栏堆叠条在读什么">
            右栏把 a² 与 b² 首尾相接排成一条，再单独画一条 c²。两条的长度都由同一比例尺绘制，
            所以总能看到它们<strong>完全一样长</strong>，读数也完全相等。这条「一样长」就是
            a² + b² = c² 的直观版本，也是把面积关系转成线段长度关系的桥梁。
          </PrincipleCard>
        </>
      }
      reference="弦图证明的关键是「同一块面积两种算法」：外正方形 (a+b)² 等于四个全等直角三角形 4×½ab 加内正方形 c²，消去 2ab 即得 a²+b²=c²；中间那块之所以是正方形，靠的是四条斜边等长且四个角都是直角。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend items={legendItems} note="右栏两条堆叠条使用同一比例尺，总长始终相等" />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动 a、b 滑块</span>，观察大正方形、四个直角三角形与内正方形的形状变化。
          </OperationHint>
          <h3 className="font-semibold text-lg">预设边长</h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '3 与 4', a: 3, b: 4 },
              { label: 'a = b = 3', a: 3, b: 3 },
              { label: '1 与 7', a: 1, b: 7 },
            ].map((preset) => (
              <Button
                key={preset.label}
                variant={a === preset.a && b === preset.b ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setA(preset.a);
                  setB(preset.b);
                }}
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
              label="直角边 a"
              value={a}
              min={SIDE_MIN}
              max={SIDE_MAX}
              step={SIDE_STEP}
              snap={(v) => magnetize(roundTo(v, 2), PRESET_SIDES)}
              onValueChange={(v) => updateSide({ a: v })}
              formatValue={(v) => num(v)}
            />
            <ParamSlider
              label="直角边 b"
              value={b}
              min={SIDE_MIN}
              max={SIDE_MAX}
              step={SIDE_STEP}
              snap={(v) => magnetize(roundTo(v, 2), PRESET_SIDES)}
              onValueChange={(v) => updateSide({ b: v })}
              formatValue={(v) => num(v)}
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {equalHint} 斜边 c = √(a² + b²) = {num(c)}，随两条直角边同时变化，不是一个独立的参数。
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-lg">拼合步骤</h3>
          <div className="grid grid-cols-2 gap-2">
            {STEPS.map((item) => (
              <Button
                key={item.id}
                variant={step === item.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStep(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="text-sm text-muted-foreground">
            先看大正方形的面积 (a + b)²，再看四个三角形合计 4 × ½ab，最后看内正方形的 c²；
            三步合起来就是右栏的等式 ③。切换步骤时画布上对应的图形与等式会同时高亮，
            方便把「哪一块在说话」与「哪一行公式在说话」对上。
          </div>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default PythagoreanChord;