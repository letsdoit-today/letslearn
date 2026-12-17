import { useCallback, useEffect, useRef, useState } from 'react';
import type { Line, Path, Polygon, Polyline, Rect, Text } from '@svgdotjs/svg.js';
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

const SLUG = 'pythagorean-converse';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const SIDE_MIN = 1;
const SIDE_MAX = 12;
const SIDE_STEP = 0.5;

const DEFAULT_SIDES = { a: 3, b: 4, c: 5 };

const BOX = { left: 64, right: 468, top: 96, bottom: 432 };

const PANEL_LEFT = 496;
const BAR_LEFT = 496;
const BAR_MAX_WIDTH = 252;
const BAR_HEIGHT = 24;
const BAR_ROWS = [152, 198, 244];

const PRESET_VALUES = [2, 3, 4, 5, 6, 8, 10, 12];

type SideKey = 'a' | 'b' | 'c';

interface Point {
  x: number;
  y: number;
}

interface SideInfo {
  key: SideKey;
  len: number;
}

interface TriangleAnalysis {
  valid: boolean;
  degenerate: boolean;
  longest: SideInfo;
  p: SideInfo;
  q: SideInfo;
  delta: number;
  angles: Record<SideKey, number>;
  points: { L: Point; R: Point; V: Point } | null;
  centroid: Point | null;
}

const num = (value: number): string => String(Math.round(value * 100) / 100);

const sq = (value: number): string => String(Math.round(value * 10000) / 10000);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const sideColor = (key: SideKey): string => {
  if (key === 'a') return palette.geoSquareA;
  if (key === 'b') return palette.geoSquareB;
  return palette.geoSquareC;
};

const analyze = (a: number, b: number, c: number): TriangleAnalysis => {
  const list: SideInfo[] = [
    { key: 'a', len: a },
    { key: 'b', len: b },
    { key: 'c', len: c },
  ];
  const sorted = [...list].sort((x, y) => y.len - x.len);
  const longest = sorted[0];
  const rest = list.filter((item) => item.key !== longest.key);
  const p = rest[0];
  const q = rest[1];

  const delta = p.len * p.len + q.len * q.len - longest.len * longest.len;
  const degenerate = Math.abs(longest.len - (p.len + q.len)) < 1e-6;
  const valid = longest.len < p.len + q.len - 1e-6;

  const angles: Record<SideKey, number> = { a: 0, b: 0, c: 0 };
  if (valid) {
    for (const side of list) {
      const others = list.filter((item) => item.key !== side.key);
      const cos = clamp(
        (others[0].len ** 2 + others[1].len ** 2 - side.len ** 2) /
          (2 * others[0].len * others[1].len),
        -1,
        1,
      );
      angles[side.key] = (Math.acos(cos) * 180) / Math.PI;
    }
  }

  let points: TriangleAnalysis['points'] = null;
  let centroid: Point | null = null;

  if (valid) {
    const m = longest.len;
    const cosL = clamp((m * m + p.len * p.len - q.len * q.len) / (2 * m * p.len), -1, 1);
    const sinL = Math.sqrt(Math.max(0, 1 - cosL * cosL));

    const rawL = { x: 0, y: 0 };
    const rawR = { x: m, y: 0 };
    const rawV = { x: p.len * cosL, y: -p.len * sinL };

    const width = m;
    const height = Math.max(1e-6, -rawV.y);
    const boxWidth = BOX.right - BOX.left;
    const boxHeight = BOX.bottom - BOX.top;
    const scale = Math.min(boxWidth / width, boxHeight / height);
    const offsetX = BOX.left + (boxWidth - width * scale) / 2;
    const offsetY = BOX.top + (boxHeight - height * scale) / 2;

    const map = (point: Point): Point => ({
      x: offsetX + point.x * scale,
      y: offsetY + (point.y + height) * scale,
    });

    const L = map(rawL);
    const R = map(rawR);
    const V = map(rawV);
    points = { L, R, V };
    centroid = { x: (L.x + R.x + V.x) / 3, y: (L.y + R.y + V.y) / 3 };
  }

  return { valid, degenerate, longest, p, q, delta, angles, points, centroid };
};

const unit = (from: Point, to: Point): Point => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
};

const midPoint = (p1: Point, p2: Point): Point => ({
  x: (p1.x + p2.x) / 2,
  y: (p1.y + p2.y) / 2,
});

const rightAnglePoints = (vertex: Point, p1: Point, p2: Point, size = 14): string => {
  const u1 = unit(vertex, p1);
  const u2 = unit(vertex, p2);
  const a1 = { x: vertex.x + u1.x * size, y: vertex.y + u1.y * size };
  const a2 = { x: vertex.x + u2.x * size, y: vertex.y + u2.y * size };
  const corner = { x: a1.x + u2.x * size, y: a1.y + u2.y * size };
  return `${a1.x},${a1.y} ${corner.x},${corner.y} ${a2.x},${a2.y}`;
};

const arcPath = (vertex: Point, p1: Point, p2: Point, radius: number): string => {
  const u1 = unit(vertex, p1);
  const u2 = unit(vertex, p2);
  const start = { x: vertex.x + u1.x * radius, y: vertex.y + u1.y * radius };
  const end = { x: vertex.x + u2.x * radius, y: vertex.y + u2.y * radius };
  let diff = Math.atan2(u2.y, u2.x) - Math.atan2(u1.y, u1.x);
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const sweep = diff > 0 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 ${sweep} ${end.x} ${end.y}`;
};

const polyPoints = (points: Point[]): string =>
  points.map((point) => `${point.x},${point.y}`).join(' ');

interface SceneEls {
  tri: Polygon;
  sides: Line[];
  sideLabels: Text[];
  arcs: Path[];
  angleLabels: Text[];
  rightMark: Polyline;
  verdict: Text;
  sub: Text;
  invalid: Text;
  bars: Rect[];
  barLabels: Text[];
}

const PythagoreanConverse: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);

  const [sides, setSides] = useState(DEFAULT_SIDES);

  const analysis = analyze(sides.a, sides.b, sides.c);

  const verdictColor = !analysis.valid
    ? palette.canvasText
    : analysis.delta === 0
      ? palette.geoRightAngle
      : analysis.delta > 0
        ? palette.geoSquareB
        : palette.geoHypotenuse;

  const upper = (key: SideKey): string => key.toUpperCase();

  const verdictText = !analysis.valid
    ? '这三条边无法构成三角形'
    : analysis.delta === 0
      ? `直角三角形：∠${upper(analysis.longest.key)} = 90°`
      : analysis.delta > 0
        ? `锐角三角形：∠${upper(analysis.longest.key)} = ${num(
            analysis.angles[analysis.longest.key],
          )}°`
        : `钝角三角形：∠${upper(analysis.longest.key)} = ${num(
            analysis.angles[analysis.longest.key],
          )}°`;

  const deltaText = `Δ = ${analysis.p.key}² + ${analysis.q.key}² − ${analysis.longest.key}² = ${sq(
    analysis.p.len * analysis.p.len,
  )} + ${sq(analysis.q.len * analysis.q.len)} − ${sq(
    analysis.longest.len * analysis.longest.len,
  )} = ${sq(analysis.delta)}`;

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const info = analysis;
    const color = verdictColor;

    ctx.verdict.text(verdictText).attr({ fill: color });
    ctx.sub
      .text(
        info.valid
          ? `最长边 ${info.longest.key} = ${num(info.longest.len)}，另两边 ${info.p.key} = ${num(
              info.p.len,
            )}、${info.q.key} = ${num(info.q.len)}；${deltaText}`
          : `最长边 ${info.longest.key} = ${num(info.longest.len)} ≥ ${num(
              info.p.len,
            )} + ${num(info.q.len)} = ${num(info.p.len + info.q.len)}，两条短边接不成一条边`,
      )
      .attr({ fill: palette.canvasText });

    if (!info.points) {
      ctx.tri.hide();
      ctx.sides.forEach((line) => line.hide());
      ctx.sideLabels.forEach((text) => text.hide());
      ctx.arcs.forEach((arc) => arc.hide());
      ctx.angleLabels.forEach((text) => text.hide());
      ctx.rightMark.hide();
      ctx.invalid
        .text(info.degenerate ? '最长边恰好等于另两边之和：三点共线，无法构成三角形' : '三条边不满足三角形不等式')
        .show();
    } else {
      const { L, R, V } = info.points;
      const centroid = info.centroid as Point;
      ctx.tri.attr({ points: polyPoints([L, R, V]) }).show();
      ctx.tri.attr({
        fill: rgba(palette.geoTriangle, 0.12),
        stroke: 'none',
      });
      ctx.invalid.hide();

      const edges: { key: SideKey; from: Point; to: Point }[] = [
        { key: info.longest.key, from: L, to: R },
        { key: info.p.key, from: L, to: V },
        { key: info.q.key, from: R, to: V },
      ];

      edges.forEach((edge, i) => {
        const isLongest = edge.key === info.longest.key;
        ctx.sides[i]
          .plot(edge.from.x, edge.from.y, edge.to.x, edge.to.y)
          .attr({
            stroke: sideColor(edge.key),
            'stroke-width': isLongest ? 4 : 2,
            opacity: 1,
          })
          .show();

        const mid = midPoint(edge.from, edge.to);
        const away = unit(mid, centroid);
        const len =
          edge.key === info.longest.key
            ? info.longest.len
            : edge.key === info.p.key
              ? info.p.len
              : info.q.len;
        ctx.sideLabels[i]
          .text(`${edge.key} = ${num(len)}`)
          .attr({
            x: mid.x + away.x * 26,
            y: mid.y + away.y * 26,
            fill: sideColor(edge.key),
            opacity: 1,
          })
          .show();
      });

      const vertices: { key: SideKey; point: Point; opposite: Point; other: Point }[] = [
        { key: info.q.key, point: L, opposite: R, other: V },
        { key: info.p.key, point: R, opposite: L, other: V },
        { key: info.longest.key, point: V, opposite: L, other: R },
      ];

      vertices.forEach((vertex, i) => {
        const isLargest = vertex.key === info.longest.key;
        ctx.arcs[i]
          .attr({ d: arcPath(vertex.point, vertex.opposite, vertex.other, 34) })
          .attr({
            stroke: isLargest ? color : rgba(palette.reference, 0.9),
            'stroke-width': isLargest ? 2.6 : 1.4,
            fill: 'none',
          })
          .show();

        const inward = unit(vertex.point, centroid);
        ctx.angleLabels[i]
          .text(`${num(info.angles[vertex.key])}°`)
          .attr({
            x: vertex.point.x + inward.x * 58,
            y: vertex.point.y + inward.y * 58,
            fill: isLargest ? color : palette.canvasText,
            opacity: isLargest ? 1 : 0.7,
          })
          .show();
      });

      if (info.delta === 0) {
        ctx.rightMark
          .attr({ points: rightAnglePoints(V, L, R, 18), stroke: color })
          .show();
      } else {
        ctx.rightMark.hide();
      }
    }

    const maxArea = Math.max(
      sides.a * sides.a,
      sides.b * sides.b,
      sides.c * sides.c,
      1e-6,
    );

    (['a', 'b', 'c'] as SideKey[]).forEach((key, i) => {
      const len = sides[key];
      const width = Math.max((len * len * BAR_MAX_WIDTH) / maxArea, 1);
      const isLongest = key === info.longest.key;
      ctx.bars[i]
        .attr({
          width,
          height: BAR_HEIGHT,
          fill: sideColor(key),
          opacity: isLongest ? 1 : 0.72,
        })
        .show();
      ctx.barLabels[i]
        .text(`${key}² = ${sq(len * len)}${isLongest ? '（最长边）' : ''}`)
        .attr({ fill: isLongest ? sideColor(key) : palette.canvasText })
        .show();
    });
  }, [analysis, verdictColor, verdictText, deltaText, sides]);

  useSVGScene(svgRef, (s) => {
    const labelAttr = {
      'font-size': '12px',
      'font-weight': 'bold',
      'dominant-baseline': 'middle',
      'paint-order': 'stroke',
      stroke: palette.canvasBg,
      'stroke-width': '3px',
    };

    const tri = s.polygon('0,0 1,1 2,2').attr({ 'stroke-linejoin': 'round' });

    const sides = [0, 1, 2].map(() =>
      s.line(0, 0, 0, 0).attr({ 'stroke-linecap': 'round' }),
    );

    const sideLabels = [0, 1, 2].map(() =>
      s.text('').attr({ ...labelAttr, 'text-anchor': 'middle' }),
    );

    const arcs = [0, 1, 2].map(() => s.path('M0,0').attr({ fill: 'none' }));

    const angleLabels = [0, 1, 2].map(() =>
      s.text('').attr({ ...labelAttr, 'text-anchor': 'middle', 'font-size': '11px' }),
    );

    const rightMark = s.polyline('0,0 1,1 2,2').attr({
      fill: 'none',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    const verdict = s.text('').attr({
      'font-size': '15px',
      'font-weight': 'bold',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: BOX.left,
      y: 44,
    });

    const sub = s.text('').attr({
      'font-size': '11px',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: BOX.left,
      y: 68,
    });

    const invalid = s
      .text('')
      .attr({
        ...labelAttr,
        'text-anchor': 'middle',
        fill: palette.geoHypotenuse,
        'font-size': '13px',
        x: (BOX.left + BOX.right) / 2,
        y: (BOX.top + BOX.bottom) / 2,
      })
      .hide();

    s.text('三边平方对照')
      .attr({
        fill: palette.objectStroke,
        'font-size': '13px',
        'font-weight': 'bold',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: PANEL_LEFT,
        y: 114,
      });

    const bars = BAR_ROWS.map((row) =>
      s.rect(1, BAR_HEIGHT).move(BAR_LEFT, row).attr({ rx: 3 }),
    );

    const barLabels = BAR_ROWS.map((row) =>
      s.text('').attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'font-weight': 'bold',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: BAR_LEFT,
        y: row - 10,
      }),
    );

    [
      '最长边平方与另外两边平方之和比大小：',
      'Δ 大于 0 ⇒ 最大角是锐角，三角形为锐角三角形；',
      'Δ 等于 0 ⇒ 最大角是直角，三角形为直角三角形；',
      'Δ 小于 0 ⇒ 最大角是钝角，三角形为钝角三角形。',
    ].forEach((line, i) => {
      s.text(line).attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: PANEL_LEFT,
        y: 300 + i * 19,
      });
    });

    s.text('逆定理必须先确认最长边：c 不一定是最大边，谁最大谁当被减项')
      .attr({
        fill: palette.canvasText,
        'font-size': '11px',
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        x: BOX.left,
        y: HEIGHT - 24,
      });

    snapRef.current = {
      tri,
      sides,
      sideLabels,
      arcs,
      angleLabels,
      rightMark,
      verdict,
      sub,
      invalid,
      bars,
      barLabels,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const update = (key: SideKey, value: number) => {
    setSides((prev) => ({ ...prev, [key]: roundTo(value, 2) }));
  };

  const kpiItems: KpiItem[] = [
    { label: '边 a', value: num(sides.a), color: palette.geoSquareA },
    { label: '边 b', value: num(sides.b), color: palette.geoSquareB },
    { label: '边 c', value: num(sides.c), color: palette.geoSquareC },
    {
      label: '最长边',
      value: `${analysis.longest.key} = ${num(analysis.longest.len)}`,
      color: palette.geoHypotenuse,
    },
    {
      label: `Δ = ${analysis.p.key}² + ${analysis.q.key}² − ${analysis.longest.key}²`,
      value: sq(analysis.delta),
      color: verdictColor,
    },
    {
      label: `最大角 ∠${upper(analysis.longest.key)}`,
      value: analysis.valid ? `${num(analysis.angles[analysis.longest.key])}°` : '—',
      color: verdictColor,
    },
    {
      label: '三角形形状',
      value: !analysis.valid
        ? '不构成三角形'
        : analysis.delta === 0
          ? '直角'
          : analysis.delta > 0
            ? '锐角'
            : '钝角',
      color: verdictColor,
    },
  ];

  const legendItems = [
    { label: '边 a', color: palette.geoSquareA },
    { label: '边 b', color: palette.geoSquareB },
    { label: '边 c', color: palette.geoSquareC },
    { label: '最大角（最长边所对的角）', color: verdictColor },
    { label: '直角标记（Δ = 0 时出现）', color: palette.geoRightAngle },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="逆定理把等式变成了条件">
            勾股定理是「已知直角，得到 a² + b² = c²」；逆定理把它反过来用：已知三边满足
            a² + b² = c²，就能断定这个三角形是直角三角形。条件与结论互换，所以判定题里
            <strong>必须先确认哪条边最长</strong>，再用另外两条边的平方和与它的平方比较。
          </PrincipleCard>
          <PrincipleCard title="Δ 的符号就是形状">
            记 Δ 为「两条较短边的平方和减去最长边的平方」。Δ = 0 时最大角是 90°，三角形是
            直角三角形；Δ &gt; 0 时最大角小于 90°，三条边对应三个锐角，是锐角三角形；
            Δ &lt; 0 时最大角大于 90°，是钝角三角形。符号直接对应形状，不需要画图。
          </PrincipleCard>
          <PrincipleCard title="为什么只需检查最大角">
            三角形内角和是 180°，最大角如果不超过 90°，其余两个角一定更小，整个三角形就都是
            锐角；最大角一旦超过 90°，整体立刻变成钝角三角形。所以判断形状只要盯住最长边所对的
            那个角，另外两个角不必单独检验。
          </PrincipleCard>
          <PrincipleCard title="先过三角形不等式这一关">
            三条边要先能拼成三角形：最长边必须小于另外两边之和。若最长边等于两边之和，三个顶点
            共线，三角形退化；若大于两边之和，无论平方和怎么算都拼不起来。演示里 Δ 的数值仍然会
            显示，但形状判定会直接给出「不构成三角形」。
          </PrincipleCard>
          <PrincipleCard title="勾股数与常见组合">
            3、4、5 与 5、12、13 是两组最常见的勾股数，它们满足平方和关系，画出来一定是直角。
            把边长放大或缩小同样的倍数，关系不变，仍是直角三角形；这类组合在填空题里出现频率很高，
            记住几组能省下大量计算时间。
          </PrincipleCard>
        </>
      }
      reference="逆定理的用法是「比较平方」：先找最长边，再算另外两条边的平方和与它的平方之差 Δ；Δ 等于 0 为直角三角形，大于 0 为锐角三角形，小于 0 为钝角三角形；三条边还必须先满足最长边小于另外两边之和。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend items={legendItems} note="弧线标出三个内角，颜色最重的是最大角" />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动三边滑块</span>，或点预设三边，观察 Δ 的符号与形状判定如何随之切换。
          </OperationHint>
          <h3 className="font-semibold text-lg">预设三边</h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '3 / 4 / 5', a: 3, b: 4, c: 5 },
              { label: '2 / 3 / 4', a: 2, b: 3, c: 4 },
              { label: '4 / 5 / 6', a: 4, b: 5, c: 6 },
            ].map((preset) => (
              <Button
                key={preset.label}
                variant={
                  sides.a === preset.a && sides.b === preset.b && sides.c === preset.c
                    ? 'default'
                    : 'outline'
                }
                size="sm"
                onClick={() => setSides({ a: preset.a, b: preset.b, c: preset.c })}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg">参数调节</h3>
          <div className="space-y-3">
            {(['a', 'b', 'c'] as SideKey[]).map((key) => (
              <ParamSlider
                key={key}
                label={`边 ${key}`}
                value={sides[key]}
                min={SIDE_MIN}
                max={SIDE_MAX}
                step={SIDE_STEP}
                snap={(v) => magnetize(roundTo(v, 2), PRESET_VALUES)}
                onValueChange={(v) => update(key, v)}
                formatValue={(v) => num(v)}
              />
            ))}
          </div>
          <div className="text-sm text-muted-foreground">
            当前最长边是 {analysis.longest.key} = {num(analysis.longest.len)}，所以被减项是
            {analysis.longest.key}²；另外两边 {analysis.p.key} 与 {analysis.q.key} 的平方和是{' '}
            {sq(analysis.p.len ** 2 + analysis.q.len ** 2)}。把任意一条边拖到比 c 更长，
            判定的对象会立刻切换，读数与画布同步更新。
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-lg">形状判定</h3>
          <div className="rounded-lg border bg-card px-3 py-2">
            <div className="text-sm font-semibold" style={{ color: verdictColor }}>
              {verdictText}
            </div>
            <div className="mt-1 font-mono text-xs text-muted-foreground break-all">{deltaText}</div>
          </div>
          <div className="text-sm text-muted-foreground">
            Δ 只是一个数：等于 0 说明最大角正好 90°，大于 0 说明最大角还没到 90°，小于 0 说明
            已经超过 90°。判定题里先写「最长边是……」，再写平方比较，最后写结论，三步齐全才不丢分。
          </div>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default PythagoreanConverse;