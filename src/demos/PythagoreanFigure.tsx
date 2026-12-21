import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Circle, Line, Polygon, Polyline, Text } from '@svgdotjs/svg.js';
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

const SLUG = 'pythagorean-figure';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;
const PAD = 56;
const TOP = 96;
const BOTTOM = 54;

const LEG_MIN = 1;
const LEG_MAX = 7;
const LEG_STEP = 0.5;

const DEFAULT_A = 3;
const DEFAULT_B = 4;

const PRESET_LEGS = [3, 4, 5, 1, 7, 2, 6];

const ANIM_MS = 620;
const MIN_LABEL_SIDE = 44;

const num = (value: number): string => String(Math.round(value * 100) / 100);
const fmtArea = (value: number): string => String(Math.round(value * 100) / 100);
const fmtTiny = (value: number): string => String(Math.round(value * 10000) / 10000);

type Step = 'squares' | 'altitude' | 'transformA' | 'transformB' | 'fill';

const STEPS: { id: Step; label: string }[] = [
  { id: 'squares', label: '① 挂三正方形' },
  { id: 'altitude', label: '② 作斜边垂线' },
  { id: 'transformA', label: '③ 变换 a²' },
  { id: 'transformB', label: '④ 变换 b²' },
  { id: 'fill', label: '⑤ 拼满 c²' },
];

const STEP_NOTES: Record<Step, string> = {
  squares:
    '三个正方形分别挂在两条直角边和斜边上，面积就是 a²、b²、c²。这一步只是把问题画出来，还没有任何证明。',
  altitude:
    '从直角顶点向斜边作垂线，垂足把斜边分成 a²/c 与 b²/c 两段。于是 c² 被切成两块长方形，面积恰好是 a² 与 b²。',
  transformA:
    'a² 正方形横向缩到 a/c、纵向拉到 c/a，两个倍数之积为 1，面积保持不变，最后正好落进 c² 里 a 侧那块长方形。',
  transformB:
    'b² 正方形同理：横向 ×b/c、纵向 ×c/b，面积不变，落进 c² 里 b 侧那块长方形。',
  fill: '两块长方形合计 a² + b²，正好铺满整个 c²，没有空隙也没有重叠，所以 a² + b² = c²。',
};

const STEP_TITLES: Record<Step, string> = {
  squares: '① 三个正方形挂在三边上：面积就是 a²、b²、c²',
  altitude: '② 直角顶点向斜边作垂线：垂足把 c² 切成两块长方形',
  transformA: '③ 等积变换 a²：横向 ×a/c、纵向 ×c/a，面积不变',
  transformB: '④ 等积变换 b²：横向 ×b/c、纵向 ×c/b，面积不变',
  fill: '⑤ 两块长方形正好铺满 c² ⇒ a² + b² = c²',
};

interface Pt {
  x: number;
  y: number;
}

const addPt = (p: Pt, q: Pt): Pt => ({ x: p.x + q.x, y: p.y + q.y });
const mulPt = (p: Pt, k: number): Pt => ({ x: p.x * k, y: p.y * k });
const lerpPt = (p: Pt, q: Pt, t: number): Pt => ({
  x: p.x + (q.x - p.x) * t,
  y: p.y + (q.y - p.y) * t,
});

const quad = (origin: Pt, widthVec: Pt, heightVec: Pt): Pt[] => [
  origin,
  addPt(origin, widthVec),
  addPt(addPt(origin, widthVec), heightVec),
  addPt(origin, heightVec),
];

const centroid = (points: Pt[]): Pt => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

const areaOf = (widthVec: Pt, heightVec: Pt): number =>
  Math.abs(widthVec.x * heightVec.y - widthVec.y * heightVec.x);

const minEdge = (points: Pt[]): number => {
  let shortest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    shortest = Math.min(shortest, Math.hypot(q.x - p.x, q.y - p.y));
  }
  return shortest;
};

const polyPoints = (points: Pt[]): string =>
  points.map((point) => `${point.x},${point.y}`).join(' ');

const unitVec = (from: Pt, to: Pt): Pt => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
};

const rightAnglePoints = (vertex: Pt, p1: Pt, p2: Pt, size = 11): string => {
  const u1 = unitVec(vertex, p1);
  const u2 = unitVec(vertex, p2);
  const a1 = { x: vertex.x + u1.x * size, y: vertex.y + u1.y * size };
  const a2 = { x: vertex.x + u2.x * size, y: vertex.y + u2.y * size };
  const corner = { x: a1.x + u2.x * size, y: a1.y + u2.y * size };
  return `${a1.x},${a1.y} ${corner.x},${corner.y} ${a2.x},${a2.y}`;
};

const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface SceneEls {
  sqA: Polygon;
  sqB: Polygon;
  sqC: Polygon;
  tri: Polygon;
  rectA: Polygon;
  rectB: Polygon;
  morphA: Polygon;
  morphB: Polygon;
  altitude: Line;
  foot: Circle;
  rightMark: Polyline;
  sideA: Text;
  sideB: Text;
  sideC: Text;
  areaA: Text;
  areaB: Text;
  areaC: Text;
  slotA: Text;
  slotB: Text;
  morphAreaA: Text;
  morphAreaB: Text;
  footLabel: Text;
  stepTitle: Text;
  formulaLine: Text;
  footerLine: Text;
}

const PythagoreanFigure: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);

  const [a, setA] = useState(DEFAULT_A);
  const [b, setB] = useState(DEFAULT_B);
  const [step, setStep] = useState<Step>('fill');
  const [animT, setAnimT] = useState(1);
  const [replay, setReplay] = useState(0);

  useEffect(() => {
    if (step !== 'transformA' && step !== 'transformB') {
      setAnimT(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    setAnimT(0);
    const run = (now: number) => {
      const t = Math.min(1, (now - start) / ANIM_MS);
      setAnimT(easeInOut(t));
      if (t < 1) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [step, replay]);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const c = Math.hypot(a, b);
    const tauA = step === 'transformA' ? animT : step === 'transformB' || step === 'fill' ? 1 : 0;
    const tauB = step === 'transformB' ? animT : step === 'fill' ? 1 : 0;

    const C: Pt = { x: 0, y: 0 };
    const A: Pt = { x: a, y: 0 };
    const B: Pt = { x: 0, y: b };
    const d: Pt = { x: (B.x - A.x) / c, y: (B.y - A.y) / c };
    const n: Pt = { x: -b, y: -a };
    const F = addPt(A, mulPt(d, (a * a) / c));

    const sqA = quad(C, { x: a, y: 0 }, { x: 0, y: -a });
    const sqB = quad(C, { x: 0, y: b }, { x: -b, y: 0 });
    const sqC = quad(A, { x: B.x - A.x, y: B.y - A.y }, n);
    const rectA = quad(A, mulPt(d, (a * a) / c), n);
    const rectB = quad(F, mulPt(d, (b * b) / c), n);

    const morphW_A = lerpPt({ x: a, y: 0 }, mulPt(d, (a * a) / c), tauA);
    const morphH_A = lerpPt({ x: 0, y: -a }, n, tauA);
    const morphA = quad(lerpPt(C, A, tauA), morphW_A, morphH_A);

    const morphW_B = lerpPt({ x: 0, y: b }, mulPt(d, (b * b) / c), tauB);
    const morphH_B = lerpPt({ x: -b, y: 0 }, n, tauB);
    const morphB = quad(lerpPt(C, F, tauB), morphW_B, morphH_B);

    const liveA = areaOf(morphW_A, morphH_A);
    const liveB = areaOf(morphW_B, morphH_B);

    const bboxPoints = [...sqA, ...sqB, ...sqC, A, B, C, ...rectA, ...rectB];
    const minX = Math.min(...bboxPoints.map((p) => p.x));
    const maxX = Math.max(...bboxPoints.map((p) => p.x));
    const minY = Math.min(...bboxPoints.map((p) => p.y));
    const maxY = Math.max(...bboxPoints.map((p) => p.y));
    const spanX = Math.max(maxX - minX, 1e-6);
    const spanY = Math.max(maxY - minY, 1e-6);
    const availW = WIDTH - PAD * 2;
    const availH = HEIGHT - TOP - BOTTOM;
    const scale = Math.min(availW / spanX, availH / spanY);
    const originX = PAD + (availW - spanX * scale) / 2 - minX * scale;
    const originY = TOP + (availH - spanY * scale) / 2 + maxY * scale;

    const toScreen = (p: Pt): Pt => ({
      x: originX + p.x * scale,
      y: originY - p.y * scale,
    });

    const sSqA = sqA.map(toScreen);
    const sSqB = sqB.map(toScreen);
    const sSqC = sqC.map(toScreen);
    const sTri = [A, B, C].map(toScreen);
    const sRectA = rectA.map(toScreen);
    const sRectB = rectB.map(toScreen);
    const sMorphA = morphA.map(toScreen);
    const sMorphB = morphB.map(toScreen);
    const sF = toScreen(F);
    const sC = toScreen(C);

    ctx.sqA.plot(polyPoints(sSqA));
    ctx.sqB.plot(polyPoints(sSqB));
    ctx.sqC.plot(polyPoints(sSqC));
    ctx.tri.plot(polyPoints(sTri));
    ctx.rectA.plot(polyPoints(sRectA));
    ctx.rectB.plot(polyPoints(sRectB));
    ctx.morphA.plot(polyPoints(sMorphA));
    ctx.morphB.plot(polyPoints(sMorphB));

    ctx.altitude.plot(sC.x, sC.y, sF.x, sF.y);
    ctx.foot.center(sF.x, sF.y);
    ctx.rightMark.plot(rightAnglePoints(sC, toScreen(A), toScreen(B)));

    const showAlt = step !== 'squares';
    const showRects = step !== 'squares';
    const morphAHidden = tauA < 0.02;
    const morphBHidden = tauB < 0.02;
    const focusA = step === 'transformA';
    const focusB = step === 'transformB';
    const focusFill = step === 'fill';

    ctx.sqA.attr({
      fill: rgba(palette.geoSquareA, 0.16),
      stroke: palette.geoSquareA,
      'stroke-width': 2,
      opacity: morphAHidden ? 1 : 0,
    });
    ctx.sqB.attr({
      fill: rgba(palette.geoSquareB, 0.16),
      stroke: palette.geoSquareB,
      'stroke-width': 2,
      opacity: morphBHidden ? 1 : 0,
    });
    ctx.sqC.attr({
      fill: rgba(palette.geoSquareC, showRects ? 0.06 : 0.2),
      stroke: palette.geoSquareC,
      'stroke-width': focusFill ? 2.8 : 2,
    });
    ctx.tri.attr({
      fill: rgba(palette.geoTriangle, 0.12),
      stroke: palette.geoTriangle,
      'stroke-width': 1.8,
      opacity: showRects ? 0.8 : 1,
    });
    ctx.rectA.attr({
      fill: rgba(palette.geoSquareA, 0.1),
      stroke: rgba(palette.geoSquareA, 0.55),
      'stroke-width': 1.2,
      'stroke-dasharray': '6 5',
      opacity: showRects ? 1 : 0,
    });
    ctx.rectB.attr({
      fill: rgba(palette.geoSquareB, 0.1),
      stroke: rgba(palette.geoSquareB, 0.55),
      'stroke-width': 1.2,
      'stroke-dasharray': '6 5',
      opacity: showRects ? 1 : 0,
    });
    ctx.morphA.attr({
      fill: rgba(palette.geoSquareA, 0.3),
      stroke: palette.geoSquareA,
      'stroke-width': focusA ? 2.6 : 2,
      opacity: morphAHidden ? 0 : 1,
    });
    ctx.morphB.attr({
      fill: rgba(palette.geoSquareB, 0.3),
      stroke: palette.geoSquareB,
      'stroke-width': focusB ? 2.6 : 2,
      opacity: morphBHidden ? 0 : 1,
    });
    ctx.altitude.attr({
      stroke: palette.geoHypotenuse,
      'stroke-width': 1.8,
      opacity: showAlt ? 1 : 0,
    });
    ctx.foot.attr({ opacity: showAlt ? 1 : 0 });
    ctx.rightMark.attr({ opacity: 1 });

    const midAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    ctx.sideA.text(`a = ${num(a)}`).attr({
      x: (sC.x + toScreen(A).x) / 2,
      y: sC.y - 12,
    });
    ctx.sideB.text(`b = ${num(b)}`).attr({
      x: sC.x + 14,
      y: (sC.y + toScreen(B).y) / 2,
      'text-anchor': 'start',
    });
    const cLabelPos = toScreen(midAB);
    const towardC = unitVec(cLabelPos, sC);
    ctx.sideC.text(`c = ${num(c)}`).attr({
      x: cLabelPos.x + towardC.x * 18,
      y: cLabelPos.y + towardC.y * 18,
    });

    const cenA = toScreen(centroid(sqA));
    const cenB = toScreen(centroid(sqB));
    const cenC = toScreen(centroid(sqC));
    const cenRectA = toScreen(centroid(rectA));
    const cenRectB = toScreen(centroid(rectB));
    const cenMorphA = toScreen(centroid(morphA));
    const cenMorphB = toScreen(centroid(morphB));

    const bigEnough = (points: Pt[]): boolean => minEdge(points) >= MIN_LABEL_SIDE;

    ctx.areaA.text(`a² = ${fmtArea(a * a)}`).attr({ x: cenA.x, y: cenA.y });
    ctx.areaA.attr({ opacity: morphAHidden && bigEnough(sSqA) ? 1 : 0 });

    ctx.areaB.text(`b² = ${fmtArea(b * b)}`).attr({ x: cenB.x, y: cenB.y });
    ctx.areaB.attr({ opacity: morphBHidden && bigEnough(sSqB) ? 1 : 0 });

    ctx.areaC.text(`c² = ${fmtArea(c * c)}`).attr({ x: cenC.x, y: cenC.y });
    ctx.areaC.attr({ opacity: bigEnough(sSqC) ? 1 : 0 });

    ctx.slotA
      .text(`a²/c × c = ${fmtArea(a * a)}`)
      .attr({ x: cenRectA.x, y: cenRectA.y });
    ctx.slotA.attr({
      opacity: showRects && tauA < 0.99 && bigEnough(sRectA) ? 1 : 0,
    });

    ctx.slotB
      .text(`b²/c × c = ${fmtArea(b * b)}`)
      .attr({ x: cenRectB.x, y: cenRectB.y });
    ctx.slotB.attr({
      opacity: showRects && tauB < 0.99 && bigEnough(sRectB) ? 1 : 0,
    });

    ctx.morphAreaA.text(`面积 ${fmtArea(liveA)}`).attr({ x: cenMorphA.x, y: cenMorphA.y });
    ctx.morphAreaA.attr({
      opacity: !morphAHidden && tauA < 0.99 && bigEnough(sMorphA) ? 1 : 0,
    });

    ctx.morphAreaB.text(`面积 ${fmtArea(liveB)}`).attr({ x: cenMorphB.x, y: cenMorphB.y });
    ctx.morphAreaB.attr({
      opacity: !morphBHidden && tauB < 0.99 && bigEnough(sMorphB) ? 1 : 0,
    });

    ctx.footLabel.text('垂足 F').attr({ x: sF.x + 10, y: sF.y - 10, 'text-anchor': 'start' });
    ctx.footLabel.attr({ opacity: showAlt ? 1 : 0 });

    ctx.stepTitle.text(STEP_TITLES[step]).attr({ opacity: 1 });

    const formulaText: Record<Step, string> = {
      squares: `a² = ${fmtArea(a * a)}　b² = ${fmtArea(b * b)}　c² = ${fmtArea(c * c)}`,
      altitude: `斜边被垂足分成 a²/c = ${num((a * a) / c)} 与 b²/c = ${num(
        (b * b) / c,
      )}，两块长方形面积分别是 a²、b²`,
      transformA: `a² 横向 ×${num(a / c)}、纵向 ×${num(c / a)}，乘积为 1 ⇒ 当前面积 ${fmtArea(
        liveA,
      )}`,
      transformB: `b² 横向 ×${num(b / c)}、纵向 ×${num(c / b)}，乘积为 1 ⇒ 当前面积 ${fmtArea(
        liveB,
      )}`,
      fill: `a² + b² = ${fmtArea(a * a)} + ${fmtArea(b * b)} = ${fmtArea(
        a * a + b * b,
      )} = c²`,
    };
    ctx.formulaLine.text(formulaText[step]).attr({ opacity: 1 });

    const diff = a * a + b * b - c * c;
    ctx.footerLine
      .text(
        `R_a + R_b − c² = ${fmtTiny(diff)}　（恒为 0，即两块长方形刚好铺满 c²；画布比例尺随 a、b 自适应）`,
      )
      .attr({ opacity: 1 });
  }, [a, b, step, animT]);

  useSVGScene(svgRef, (s) => {
    const sqA = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });
    const sqB = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });
    const sqC = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });
    const tri = s.polygon('0,0 1,1 2,2').attr({ 'stroke-linejoin': 'round' });
    const rectA = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });
    const rectB = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });
    const morphA = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });
    const morphB = s.polygon('0,0 1,1 2,2 3,3').attr({ 'stroke-linejoin': 'round' });

    const altitude = s.line(0, 0, 1, 1).attr({
      stroke: palette.geoHypotenuse,
      'stroke-dasharray': '6 5',
      'stroke-linecap': 'round',
    });

    const foot = s.circle(7).center(0, 0).attr({ fill: palette.geoHypotenuse });

    const rightMark = s.polyline('0,0 1,1 2,2').attr({
      fill: 'none',
      stroke: palette.geoRightAngle,
      'stroke-width': 1.6,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    const labelAttr = {
      'font-size': '12px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    };

    const sideA = s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoSquareA });
    const sideB = s.text('').attr({ ...labelAttr, 'text-anchor': 'start', fill: palette.geoSquareB });
    const sideC = s
      .text('')
      .attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoHypotenuse });

    const areaA = s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoSquareA });
    const areaB = s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoSquareB });
    const areaC = s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', fill: palette.geoSquareC });

    const slotA = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      'font-size': '11px',
      fill: palette.geoSquareA,
    });
    const slotB = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      'font-size': '11px',
      fill: palette.geoSquareB,
    });

    const morphAreaA = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      'font-size': '11px',
      fill: palette.geoSquareA,
    });
    const morphAreaB = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'middle',
      'font-size': '11px',
      fill: palette.geoSquareB,
    });

    const footLabel = s.text('').attr({
      ...labelAttr,
      'text-anchor': 'start',
      'font-size': '11px',
      fill: palette.geoHypotenuse,
    });

    const stepTitle = s.text('').attr({
      fill: palette.objectStroke,
      'font-size': '13px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: PAD - 10,
      y: 26,
    });

    const formulaLine = s.text('').attr({
      fill: palette.canvasText,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: PAD - 10,
      y: 52,
    });

    const footerLine = s.text('').attr({
      fill: palette.geoHypotenuse,
      'font-size': '11px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: PAD - 10,
      y: HEIGHT - 22,
    });

    snapRef.current = {
      sqA,
      sqB,
      sqC,
      tri,
      rectA,
      rectB,
      morphA,
      morphB,
      altitude,
      foot,
      rightMark,
      sideA,
      sideB,
      sideC,
      areaA,
      areaB,
      areaC,
      slotA,
      slotB,
      morphAreaA,
      morphAreaB,
      footLabel,
      stepTitle,
      formulaLine,
      footerLine,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const c = Math.hypot(a, b);
  const diff = a * a + b * b - c * c;

  const updateLeg = (patch: { a?: number; b?: number }) => {
    if (patch.a !== undefined) setA(roundTo(patch.a, 2));
    if (patch.b !== undefined) setB(roundTo(patch.b, 2));
  };

  const kpiItems: KpiItem[] = [
    { label: '直角边 a', value: num(a), color: palette.geoSquareA },
    { label: '直角边 b', value: num(b), color: palette.geoSquareB },
    { label: '斜边 c', value: num(c), color: palette.geoHypotenuse, hint: '√(a² + b²)' },
    { label: 'a²', value: fmtArea(a * a), color: palette.geoSquareA },
    { label: 'b²', value: fmtArea(b * b), color: palette.geoSquareB },
    { label: 'a² + b²', value: fmtArea(a * a + b * b) },
    { label: 'c²', value: fmtArea(c * c), color: palette.geoSquareC },
    {
      label: 'R_a + R_b − c²',
      value: fmtTiny(diff),
      color: palette.geoHypotenuse,
      hint: '恒为 0，即铺满',
    },
  ];

  const legendItems = [
    { label: 'a² 正方形 / 变换块', color: palette.geoSquareA },
    { label: 'b² 正方形 / 变换块', color: palette.geoSquareB },
    { label: 'c² 正方形与两块长方形槽位', color: palette.geoSquareC },
    { label: '斜边 c 与垂线', color: palette.geoHypotenuse },
    { label: '直角三角形与直角标记', color: palette.geoTriangle },
  ];

  const equalHint =
    Math.abs(a - b) < 0.26
      ? `此时 a = b，a² 与 b² 两块正方形一样大，c² 被垂足分成两个全等的长方形，等积变换的两块依然严丝合缝地铺满 c²。`
      : `垂足把斜边分成 ${num((a * a) / c)} 与 ${num((b * b) / c)} 两段，两段与斜边 c 相乘分别得到 a² 与 b²，这就是「两块长方形面积等于两个正方形」的来源。`;

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="毕达哥拉斯图：把平方画成正方形">
            在直角三角形的三条边上各挂一个正方形，边长分别等于该边，面积自然就是 a²、b²、c²。要证明的
            a² + b² = c² 于是变成「两块小正方形的面积合起来等于斜边上那块」。
            本页不靠数字相等，而是靠图形的等积变换把两块小正方形搬进大正方形里。
          </PrincipleCard>
          <PrincipleCard title="垂足把斜边切成两段">
            从直角顶点向斜边作垂线，垂足 F 把斜边分成两段：靠近 A 的一段长 a²/c，靠近 B 的一段长
            b²/c。以这两段为宽、以整条斜边 c 为高，就把 c² 切成两块长方形，面积分别是 (a²/c)·c = a²
            与 (b²/c)·c = b²。这一步用到了直角三角形的射影关系，也是整个证明的支点。
          </PrincipleCard>
          <PrincipleCard title="等积变换：横向缩、纵向拉，乘积为 1">
            a² 正方形要变成 a²/c 宽、c 高的长方形，横向缩小 a/c 倍、纵向放大 c/a 倍。两个倍数相乘
            等于 1，所以面积不变，形状却正好吻合 c² 里的槽位。b² 同理，横向 b/c、纵向 c/b。
            演示中拖动滑块时这两个倍数随 a、b 实时变化，但乘积始终是 1，面积读数也就始终等于 a²、b²。
          </PrincipleCard>
          <PrincipleCard title="为什么这就完成了证明">
            两块长方形合起来恰好覆盖整个 c²，既没有重叠也没有空隙，所以它们的面积之和就是 c² 的面积：
            a² + b² = c²。这里每一步都是等量替换：先换算法（垂足把 c² 拆成两块），再换形状（等积变换
            让 a²、b² 变成那两块），最后才读出等式。
          </PrincipleCard>
          <PrincipleCard title="和赵爽弦图的分工">
            弦图把等式压进一个大正方形，用「整体 = 部分和」的拼图法，见
            <Link className="text-primary underline-offset-4 hover:underline" to="/pythagorean-chord/">
              勾股定理拼图证明
            </Link>
            ；毕达哥拉斯图则保留三个正方形挂在三边上的原始形态，用等积变换把两块小的搬进大的。
            想看拼图请去弦图页，想看等积变换就留在本页，两种证法不要混成一张图。
          </PrincipleCard>
        </>
      }
      reference="毕达哥拉斯图证明的关键是等积变换：垂足把 c² 切成面积 a² 与 b² 的两块长方形，再把 a²、b² 两个正方形用「横向 ×a/c、纵向 ×c/a」的面积不变变换搬进这两块槽位，两块合起来铺满 c²，于是 a² + b² = c²。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend items={legendItems} note="画布比例尺随 a、b 自适应，只比较同一帧内的面积" />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动 a、b 滑块</span>，再按步骤看 a²、b² 如何被搬进
            c²；任何一对直角边下变换都精确成立。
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
              min={LEG_MIN}
              max={LEG_MAX}
              step={LEG_STEP}
              snap={(v) => magnetize(roundTo(v, 2), PRESET_LEGS)}
              onValueChange={(v) => updateLeg({ a: v })}
              formatValue={(v) => num(v)}
            />
            <ParamSlider
              label="直角边 b"
              value={b}
              min={LEG_MIN}
              max={LEG_MAX}
              step={LEG_STEP}
              snap={(v) => magnetize(roundTo(v, 2), PRESET_LEGS)}
              onValueChange={(v) => updateLeg({ b: v })}
              formatValue={(v) => num(v)}
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {equalHint} 斜边 c = √(a² + b²) = {num(c)}，是派生量，不是独立参数。
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-lg">证明步骤</h3>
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
            <Button
              variant="secondary"
              size="sm"
              disabled={step !== 'transformA' && step !== 'transformB'}
              onClick={() => setReplay((value) => value + 1)}
            >
              重播变换
            </Button>
          </div>
          <div className="text-sm text-muted-foreground">{STEP_NOTES[step]}</div>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default PythagoreanFigure;