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
  A_MAX,
  A_MIN,
  A_STEP,
  B_MAX,
  B_MIN,
  B_STEP,
  C_MAX,
  C_MIN,
  C_STEP,
  DEFAULT_INPUT,
  DEFAULT_M,
  DEFAULT_PROBE_X,
  M_MAX,
  M_MIN,
  M_STEP,
  PLOT,
  PRESETS,
  PRESET_A_VALUES,
  PRESET_B_VALUES,
  PRESET_C_VALUES,
  X_MAX,
  X_MIN,
  X_TICKS,
  Y_MAX,
  Y_MIN,
  Y_TICKS,
  curvePath,
  evaluate,
  formatCoordinate,
  formatGeneralForm,
  formatNum,
  formatVertexForm,
  fromScreenX,
  horizontalLineIntersections,
  magnetize,
  nearestVisibleX,
  rootHint,
  roundTo,
  snapA,
  solveQuadratic,
  toScreen,
  type QuadraticInput,
} from '@/lib/math/quadratic';

const SLUG = 'quadratic-function-graph';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const ORIGIN_X = toScreen(0, 0).x;
const ORIGIN_Y = toScreen(0, 0).y;

const AXIS_BAND_TOP = ORIGIN_Y + 2;
const AXIS_BAND_BOTTOM = ORIGIN_Y + 34;

const CLIP_ID = 'quadratic-plot-clip';
const CLIP_URL = `url(#${CLIP_ID})`;

const HANDLE_RADIUS = 16;

const textWidth = (text: string, size = 11) => text.length * size * 0.6 + 4;

interface SceneEls {
  refCurve: Path;
  curve: Path;
  axisLine: Line;
  vertexDot: Circle;
  vertexLabel: Text;
  rootDots: Circle[];
  rootRing: Circle;
  yDot: Circle;
  yLabel: Text;
  formulaGeneral: Text;
  formulaVertex: Text;
  testLine: Line;
  testDots: Circle[];
  testLabel: Text;
  probeDot: Circle;
  probeLabel: Text;
  symDot: Circle;
  symLabel: Text;
  symLine: Line;
  hypLine: Line;
  guideLabel: Text;
  vGuide: Line;
  vGuideLabel: Text;
}

const QuadraticFunctionGraph: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);
  const probePosRef = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<QuadraticInput>(DEFAULT_INPUT);

  const [input, setInput] = useState<QuadraticInput>(DEFAULT_INPUT);
  const [probeX, setProbeX] = useState(DEFAULT_PROBE_X);
  const [showVertexForm, setShowVertexForm] = useState(true);
  const [showLineTest, setShowLineTest] = useState(false);
  const [lineM, setLineM] = useState(DEFAULT_M);

  inputRef.current = input;

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const sol = solveQuadratic(input);
    const probeAtX = nearestVisibleX(input, probeX);
    const probeY = evaluate(input, probeAtX);

    ctx.curve.plot(curvePath(input));
    ctx.refCurve.plot(curvePath({ a: input.a, b: 0, c: 0 }));

    ctx.formulaGeneral.text(formatGeneralForm(input));
    ctx.formulaVertex.text(formatVertexForm(input));
    if (showVertexForm) {
      ctx.formulaVertex.show();
    } else {
      ctx.formulaVertex.hide();
    }

    const axisPx = toScreen(sol.axisX, 0).x;
    ctx.axisLine.plot(axisPx, PLOT.top, axisPx, PLOT.bottom);

    const vertex = toScreen(sol.vertex.h, sol.vertex.k);
    ctx.vertexDot.center(vertex.x, vertex.y);

    const vertexText = formatCoordinate({ x: sol.vertex.h, y: sol.vertex.k });
    const vertexWidth = textWidth(vertexText, 12);
    let anchor: 'start' | 'end' = vertex.x < ORIGIN_X ? 'end' : 'start';
    let labelX = anchor === 'end' ? vertex.x - 12 : vertex.x + 12;
    let labelY = vertex.y - 16;
    if (labelY < PLOT.top + 46) {
      labelY = vertex.y + 34;
    } else if (labelY > AXIS_BAND_TOP && labelY < AXIS_BAND_BOTTOM) {
      labelY = vertex.y + 34;
    }
    if (anchor === 'start' && labelX + vertexWidth > PLOT.right - 4) {
      anchor = 'end';
      labelX = vertex.x - 12;
    } else if (anchor === 'end' && labelX - vertexWidth < PLOT.left + 4) {
      anchor = 'start';
      labelX = vertex.x + 12;
    }
    ctx.vertexLabel.text(vertexText).attr({ x: labelX, y: labelY, 'text-anchor': anchor });

    if (sol.discriminant > 0) {
      ctx.rootRing.hide();
      sol.roots.slice(0, 2).forEach((root, i) => {
        const point = toScreen(root, 0);
        ctx.rootDots[i].center(point.x, point.y).show();
      });
    } else if (sol.discriminant === 0) {
      ctx.rootDots.forEach((dot) => dot.hide());
      const point = toScreen(sol.roots[0], 0);
      ctx.rootRing.center(point.x, point.y).show();
    } else {
      ctx.rootDots.forEach((dot) => dot.hide());
      ctx.rootRing.hide();
    }

    const intercept = toScreen(0, sol.yIntercept);
    ctx.yDot.center(intercept.x, intercept.y);
    ctx.yLabel
      .text(`(0, ${formatNum(sol.yIntercept)})`)
      .attr({ x: intercept.x + 14, y: intercept.y + 18 });

    const line = horizontalLineIntersections(input, lineM);
    if (showLineTest) {
      const lineY = toScreen(0, lineM).y;
      ctx.testLine.plot(PLOT.left, lineY, PLOT.right, lineY).show();
      ctx.testDots.forEach((dot, i) => {
        const root = line.roots[i];
        if (root === undefined || root < X_MIN || root > X_MAX) {
          dot.hide();
          return;
        }
        const point = toScreen(root, lineM);
        dot.center(point.x, point.y).show();
      });
      ctx.testLabel
        .text(`y = ${formatNum(lineM, 2)}：${line.count} 个交点`)
        .attr({
          x: PLOT.left + 8,
          y: lineY < PLOT.top + 22 ? lineY + 18 : lineY - 10,
        })
        .show();
    } else {
      ctx.testLine.hide();
      ctx.testDots.forEach((dot) => dot.hide());
      ctx.testLabel.hide();
    }

    const probePoint = toScreen(probeAtX, probeY);
    probePosRef.current = probePoint;
    ctx.probeDot.center(probePoint.x, probePoint.y);

    const probeText = `P(${formatNum(probeAtX)}, ${formatNum(probeY)})`;
    const probeW = textWidth(probeText, 11);
    let probeAnchor: 'start' | 'end' = probePoint.x < ORIGIN_X ? 'start' : 'end';
    let probeLabelX = probeAnchor === 'start' ? probePoint.x + 10 : probePoint.x - 10;
    if (probeAnchor === 'start' && probeLabelX + probeW > PLOT.right - 4) {
      probeAnchor = 'end';
      probeLabelX = probePoint.x - 10;
    } else if (probeAnchor === 'end' && probeLabelX - probeW < PLOT.left + 4) {
      probeAnchor = 'start';
      probeLabelX = probePoint.x + 10;
    }
    ctx.probeLabel
      .text(probeText)
      .attr({ x: probeLabelX, y: probePoint.y - 14, 'text-anchor': probeAnchor });

    const mirrorX = 2 * sol.vertex.h - probeAtX;
    const mirrorVisible =
      mirrorX >= X_MIN && mirrorX <= X_MAX && probeY >= Y_MIN && probeY <= Y_MAX;
    const axisPoint = toScreen(sol.vertex.h, probeY);
    const dist = Math.abs(probeAtX - sol.vertex.h);

    if (mirrorVisible) {
      const mirror = toScreen(mirrorX, probeY);
      ctx.symDot.center(mirror.x, mirror.y).show();
      ctx.symLabel.text('P′').attr({ x: mirror.x + 9, y: mirror.y + 16 }).show();
      ctx.symLine.plot(mirror.x, mirror.y, probePoint.x, probePoint.y).show();
    } else {
      ctx.symDot.hide();
      ctx.symLabel.hide();
      if (dist > 0.01) {
        ctx.symLine.plot(axisPoint.x, axisPoint.y, probePoint.x, probePoint.y).show();
      } else {
        ctx.symLine.hide();
      }
    }

    if (dist > 0.01) {
      const midX = (axisPoint.x + probePoint.x) / 2;
      const midY = probePoint.y < PLOT.top + 44 ? probePoint.y + 18 : probePoint.y - 26;
      let distAnchor: 'start' | 'middle' | 'end' = 'middle';
      if (midX < PLOT.left + 46) {
        distAnchor = 'start';
      } else if (midX > PLOT.right - 46) {
        distAnchor = 'end';
      }
      ctx.guideLabel
        .text(`d = ${formatNum(dist)}`)
        .attr({ x: midX, y: midY, 'text-anchor': distAnchor })
        .show();
    } else {
      ctx.guideLabel.hide();
    }

    const kInRange = sol.vertex.k >= Y_MIN && sol.vertex.k <= Y_MAX;
    const dy = probeY - sol.vertex.k;
    if (kInRange && Math.abs(dy) > 0.01) {
      const vertexLevel = toScreen(probeAtX, sol.vertex.k);
      ctx.vGuide.plot(vertexLevel.x, vertexLevel.y, probePoint.x, probePoint.y).show();
      const vAnchor: 'start' | 'end' = probePoint.x > PLOT.right - 60 ? 'end' : 'start';
      ctx.vGuideLabel
        .text(`Δy = ${formatNum(dy)}`)
        .attr({
          x: probePoint.x + (vAnchor === 'start' ? 9 : -9),
          y: (vertexLevel.y + probePoint.y) / 2,
          'text-anchor': vAnchor,
        })
        .show();
    } else {
      ctx.vGuide.hide();
      ctx.vGuideLabel.hide();
    }

    if (kInRange && dist > 0.01 && Math.abs(dy) > 0.01) {
      ctx.hypLine.plot(vertex.x, vertex.y, probePoint.x, probePoint.y).show();
    } else {
      ctx.hypLine.hide();
    }
  }, [input, probeX, showVertexForm, showLineTest, lineM]);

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

    s.text('横轴 64 px / 单位，纵轴 20 px / 单位：两轴比例不同，曲线只用于同框形状比对')
      .attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: PLOT.left,
        y: HEIGHT - 22,
      });

    const refCurve = s.path('M0,0').attr({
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

    const axisLine = s.line(0, 0, 0, 0).stroke({
      color: palette.mathAxis,
      width: 1.6,
      dasharray: '6 6',
    });

    const formulaGeneral = s.text('').attr({
      fill: palette.mathCurve,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
      x: PLOT.left + 8,
      y: PLOT.top + 18,
    });

    const formulaVertex = s.text('').attr({
      fill: palette.mathVertex,
      'font-size': '12px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
      x: PLOT.left + 8,
      y: PLOT.top + 36,
    });

    const testLine = s.line(0, 0, 0, 0).stroke({
      color: palette.mathLine,
      width: 1.8,
      linecap: 'round',
      dasharray: '5 4',
    });

    const testDots = [0, 1].map(() =>
      s.circle(9).attr({ fill: palette.mathLine, stroke: '#ffffff', 'stroke-width': 1.5 }),
    );

    const testLabel = s.text('').attr({
      fill: palette.mathLine,
      'font-size': '11px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const vertexDot = s
      .circle(10)
      .attr({ fill: palette.mathVertex, stroke: '#ffffff', 'stroke-width': 1.5 });

    const vertexLabel = s.text('').attr({
      fill: palette.mathVertex,
      'font-size': '12px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const rootDots = [0, 1].map(() =>
      s.circle(8).attr({ fill: palette.mathRoot, stroke: '#ffffff', 'stroke-width': 1.5 }),
    );

    const rootRing = s
      .circle(18)
      .attr({ fill: 'none', stroke: palette.mathRoot, 'stroke-width': 2 });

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

    const symLine = s.line(0, 0, 0, 0).stroke({
      color: palette.mathProbe,
      width: 1.4,
      dasharray: '6 4',
      linecap: 'round',
    });

    const hypLine = s.line(0, 0, 0, 0).stroke({
      color: palette.mathProbe,
      width: 1.2,
      dasharray: '2 5',
      linecap: 'round',
    }).attr({ 'clip-path': CLIP_URL }).opacity(0.6);

    const symDot = s
      .circle(7)
      .attr({ fill: palette.mathProbe, stroke: '#ffffff', 'stroke-width': 1.2 })
      .opacity(0.55);

    const symLabel = s.text('').attr({
      fill: palette.mathProbe,
      'font-size': '11px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const guideLabel = s.text('').attr({
      fill: palette.mathProbe,
      'font-size': '11px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    });

    const vGuide = s.line(0, 0, 0, 0).stroke({
      color: palette.mathProbe,
      width: 1.2,
      dasharray: '3 4',
      linecap: 'round',
    });

    const vGuideLabel = s.text('').attr({
      fill: palette.mathProbe,
      'font-size': '11px',
      'font-weight': 'bold',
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

    snapRef.current = {
      refCurve,
      curve,
      axisLine,
      vertexDot,
      vertexLabel,
      rootDots,
      rootRing,
      yDot,
      yLabel,
      formulaGeneral,
      formulaVertex,
      testLine,
      testDots,
      testLabel,
      probeDot,
      probeLabel,
      symDot,
      symLabel,
      symLine,
      hypLine,
      guideLabel,
      vGuide,
      vGuideLabel,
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
      setProbeX(nearestVisibleX(inputRef.current, fromScreenX(pt.x)));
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

  const sol = solveQuadratic(input);
  const probeAtX = nearestVisibleX(input, probeX);
  const probeY = evaluate(input, probeAtX);
  const probeDist = Math.abs(probeAtX - sol.vertex.h);
  const line = horizontalLineIntersections(input, lineM);

  const update = (patch: Partial<QuadraticInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const kpiItems: KpiItem[] = [
    {
      label: '二次项系数 a',
      value: `${formatNum(input.a, 1)} ${sol.opensUp ? '向上' : '向下'}`,
      color: palette.mathCurve,
    },
    { label: '一次项系数 b', value: formatNum(input.b, 1) },
    { label: '常数项 c', value: formatNum(input.c, 1) },
    {
      label: '对称轴 x',
      value: formatNum(sol.axisX),
      color: palette.mathAxis,
    },
    {
      label: '顶点 (h, k)',
      value: `${formatNum(sol.vertex.h)}, ${formatNum(sol.vertex.k)}`,
      color: palette.mathVertex,
    },
    {
      label: '判别式 Δ',
      value: `${formatNum(sol.discriminant, 0)} ${rootHint(sol.discriminant)}`,
      color: palette.mathRoot,
    },
    {
      label: '动点 P (x, y)',
      value: `${formatNum(probeAtX)}, ${formatNum(probeY)}`,
      color: palette.mathProbe,
    },
    {
      label: 'P 到对称轴 d',
      value: formatNum(probeDist),
      color: palette.mathProbe,
    },
    ...(showLineTest
      ? [
          {
            label: `直线 y = ${formatNum(lineM, 2)} 交点`,
            value: `${line.count} 个`,
            hint: `临界 m = k = ${formatNum(sol.vertex.k, 2)}`,
            color: palette.mathLine,
          },
        ]
      : []),
  ];

  const legendItems = [
    { label: '当前曲线 y = ax² + bx + c', color: palette.mathCurve },
    { label: '参考曲线 y = ax²', color: palette.mathReference },
    { label: '对称轴', color: palette.mathAxis },
    { label: '顶点', color: palette.mathVertex },
    { label: '与 x 轴交点（有实根时）', color: palette.mathRoot },
    { label: '动点 P 与对称点 P′', color: palette.mathProbe },
    ...(showLineTest
      ? [{ label: `直线 y = m 与交点`, color: palette.mathLine }]
      : []),
  ];

  const setTangentLine = () => {
    setLineM(Math.max(M_MIN, Math.min(M_MAX, sol.vertex.k)));
  };

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="a 决定开口方向与形状">
            <strong>a</strong> 的符号决定开口方向：<em>a &gt; 0</em> 开口向上，<em>a &lt; 0</em> 开口向下；
            |a| 越大开口越窄。图中浅色虚线是同一 a 下的参考曲线 y = a x²，它与当前曲线
            <strong>形状完全相同</strong>，只被 b、c 整体挪了位置。
          </PrincipleCard>
          <PrincipleCard title="b 只改变对称轴的位置">
            对称轴是 x = -b / (2a)。b 变化时对称轴左右平移，但抛物线的开口大小与方向不变——
            这也是参考曲线与当前曲线始终全等的原因。b = 0 时对称轴就是 y 轴，顶点落在 y 轴上。
          </PrincipleCard>
          <PrincipleCard title="c 是与 y 轴的交点">
            令 x = 0，得 y = c，所以抛物线一定经过 (0, c)。c 变化时曲线上下平移，
            形状与开口方向仍然不变。注意 (0, c) 只是与 y 轴的交点，不一定是最低点或最高点。
          </PrincipleCard>
          <PrincipleCard title="顶点式与一般式的互相转化">
            配方后 y = a x² + b x + c = a(x - h)² + k，其中 h = -b / (2a)，
            k = (4ac - b²) / (4a)。画布左上角同时写出两种形式，开关切换即可对照：
            一般式看 a、b、c，顶点式直接读出顶点 (h, k)，开口向上时 k 是最小值，向下时 k 是最大值。
          </PrincipleCard>
          <PrincipleCard title="动点 P 与对称性">
            拖动抛物线上的动点 P，虚线连到它的对称点 P′，两者关于对称轴 x = h 对称。
            P 到对称轴的距离 d = |x - h|，与顶点的纵坐标差 Δy = y - k = a d²：
            这说明 Δy 与 d 的<strong>平方</strong>成正比，越靠近顶点 Δy 越小，顶点正是最值点。
          </PrincipleCard>
          <PrincipleCard title="与水平直线 y = m 的交点">
            把 y = m 代入得 a x² + b x + c - m = 0，判别式 Δ = 4a(m - k)。
            所以交点个数只看 m 与顶点纵坐标 k 的关系：m 在 k 的「外侧」有 2 个交点，
            m = k 时直线与抛物线相切、只有 1 个交点（就是顶点），m 在 k 的「内侧」则 0 个交点。
          </PrincipleCard>
        </>
      }
      reference="a 决定开口方向与宽窄，b 与 c 只改变位置、不改变形状；对称轴 x = -b/(2a)，与 y 轴交点 (0, c)，与 x 轴交点个数由 Δ = b² - 4ac 的符号决定；顶点式 y = a(x-h)²+k 直接给出顶点与最值，动点 P 到对称轴的距离 d 满足 Δy = a d²，与水平直线 y = m 的交点个数由 m 与 k 的关系决定。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend items={legendItems} />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="hand">
            <span className="font-semibold">拖动画面上的动点 P</span>，或滑动 a、b、c 滑块，观察抛物线的开口、对称轴与交点变化。
          </OperationHint>
          <h3 className="font-semibold text-lg">预设图像</h3>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant={
                  input.a === preset.input.a &&
                  input.b === preset.input.b &&
                  input.c === preset.input.c
                    ? 'default'
                    : 'outline'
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
              label="二次项系数 a"
              value={input.a}
              min={A_MIN}
              max={A_MAX}
              step={A_STEP}
              snap={(v) => magnetize(roundTo(v), PRESET_A_VALUES)}
              onValueChange={(v) => update({ a: snapA(roundTo(v), input.a) })}
              formatValue={(v) => formatNum(v, 1)}
            />
            <ParamSlider
              label="一次项系数 b"
              value={input.b}
              min={B_MIN}
              max={B_MAX}
              step={B_STEP}
              snap={(v) => magnetize(roundTo(v), PRESET_B_VALUES)}
              onValueChange={(v) => update({ b: roundTo(v) })}
              formatValue={(v) => formatNum(v, 1)}
            />
            <ParamSlider
              label="常数项 c"
              value={input.c}
              min={C_MIN}
              max={C_MAX}
              step={C_STEP}
              snap={(v) => magnetize(roundTo(v), PRESET_C_VALUES)}
              onValueChange={(v) => update({ c: roundTo(v) })}
              formatValue={(v) => formatNum(v, 1)}
            />
          </div>
          <div className="text-sm text-muted-foreground">
            二次函数要求 a ≠ 0：a = 0 时图像退化为一次函数的直线，顶点与对称轴都不存在，
            因此滑块经过 0 时会自动吸附到 ±0.1。拖动 a、b、c 靠近预设图像所用的数值时会被磁吸住，
            松手就停在预设值上，预设按钮也会同步高亮。
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-lg">顶点式对照</h3>
          <Button
            variant={showVertexForm ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowVertexForm((prev) => !prev)}
          >
            顶点式 y = a(x - h)² + k：{showVertexForm ? '开' : '关'}
          </Button>
          <div className="text-sm text-muted-foreground">
            h = -b / (2a) = {formatNum(sol.vertex.h)}，k = (4ac - b²) / (4a) ={' '}
            {formatNum(sol.vertex.k)}。打开后画布左上角同时显示两种形式，方便把一般式与顶点式逐项对照。
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-lg">交点实验</h3>
          <Button
            variant={showLineTest ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowLineTest((prev) => !prev)}
          >
            水平直线 y = m 交点：{showLineTest ? '开' : '关'}
          </Button>
          {showLineTest ? (
            <div className="space-y-3">
              <ParamSlider
                label="直线高度 m"
                value={lineM}
                min={M_MIN}
                max={M_MAX}
                step={M_STEP}
                onValueChange={(v) => setLineM(roundTo(v))}
                formatValue={(v) => formatNum(v, 2)}
              />
              <Button variant="outline" size="sm" onClick={setTangentLine}>
                令 m = k（相切，1 个交点）
              </Button>
              <div className="text-sm text-muted-foreground">
                把 y = m 代入得 a x² + b x + c - m = 0，Δ = 4a(m - k)。
                拖动 m 经过顶点纵坐标 k 时，交点个数会在 0、1、2 之间切换。
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              打开后拖动直线上下平移，观察抛物线与它的交点从 0 个、1 个到 2 个的临界变化，
              顺带体会「顶点就是最值点」。
            </div>
          )}
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default QuadraticFunctionGraph;