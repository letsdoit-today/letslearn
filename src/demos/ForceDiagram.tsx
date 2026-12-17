import { useCallback, useEffect, useRef, useState } from 'react';
import { Matrix } from '@svgdotjs/svg.js';
import type { Circle, Line, Path, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  ANGLE_MAX,
  ANGLE_MIN,
  FD_LABELS,
  MASS_MAX,
  MASS_MIN,
  MU_MAX,
  MU_MIN,
  PULL_ANGLE_MAX,
  PULL_ANGLE_MIN,
  PULL_MAX,
  PULL_MIN,
  computeForces,
  type FdForceKind,
  type FdMode,
  type FdParams,
  type FdScene,
} from '@/lib/physics/forceDiagram';

const SLUG = 'force-diagram';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const DEFAULT_PARAMS: FdParams = {
  scene: 'incline',
  mass: 2,
  angle: 30,
  mu: 0.6,
  pull: 0,
  pullAngle: 0,
  mode: 'correct',
};

const SCENE_LABELS: Record<FdScene, string> = {
  incline: '斜面上的物块',
  hanging: '悬挂静止的物块',
  sliding: '水平面上被拉的物块',
};

const MODE_LABELS: Record<FdMode, string> = {
  correct: '正确画法',
  missing: '漏画一个力',
  extra: '多画下滑力',
  reversed: '摩擦力画反',
};

const FORCE_COLORS: Record<FdForceKind, string> = {
  gravity: palette.forceGravity,
  normal: palette.forceNormal,
  friction: palette.forceFriction,
  tension: palette.forceTension,
  pull: palette.forceApplied,
  pseudo: palette.forceComponent,
};

const MAX_ARROWS = 6;
const PX_PER_N = 2.2;

const INCLINE_APEX = { x: 120, y: 424 };
const INCLINE_SPAN = 310;
const HANGING_CEILING_Y = 112;
const HANGING_BLOCK = { x: 300, y: 300 };
const SLIDING_GROUND_Y = 410;
const SLIDING_BLOCK = { x: 300, y: 384 };

const PANEL_LEFT = 566;
const PANEL_RIGHT = 786;
const ROW_TOP = 168;
const ROW_STEP = 40;

const deg2rad = (deg: number) => (deg * Math.PI) / 180;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const fmtN = (value: number) => `${value.toFixed(1)} N`;
const fmtDeg = (deg: number) => `${Math.round(deg)}°`;

function headPoints(tip: [number, number], from: [number, number], size = 9, half = 4.5): string {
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

function wrapText(text: string, perLine: number, maxLines: number): string[] {
  const lines: string[] = [];
  let rest = text;
  while (rest.length > 0 && lines.length < maxLines) {
    if (lines.length === maxLines - 1) {
      lines.push(rest.length > perLine ? `${rest.slice(0, perLine - 1)}…` : rest);
      break;
    }
    lines.push(rest.slice(0, perLine));
    rest = rest.slice(perLine);
  }
  return lines;
}

interface RowRefs {
  label: Text;
  detail: Text;
}

interface ArrowRefs {
  line: Line;
  head: Polygon;
  label: Text;
}

interface SnapContext {
  inclinePoly: Polygon;
  inclineArc: Path;
  inclineLabel: Text;
  ceiling: Line;
  rope: Line;
  ground: Line;
  block: Rect;
  origin: Circle;
  pullTip: Circle;
  arrows: ArrowRefs[];
  rows: RowRefs[];
  resultLabel: Text;
  resultValue: Text;
  verdict: Text;
  notes: Text[];
  sceneTitle: Text;
}

interface CenterPoint {
  x: number;
  y: number;
}

const ForceDiagram: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<FdParams>(DEFAULT_PARAMS);
  const centerRef = useRef<CenterPoint>({ x: 0, y: 0 });
  const tipRef = useRef<CenterPoint | null>(null);
  const draggingRef = useRef(false);

  const [params, setParams] = useState<FdParams>(DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const res = computeForces(p);

    const isIncline = p.scene === 'incline';
    const isHanging = p.scene === 'hanging';

    ctx.inclinePoly.hide();
    ctx.inclineArc.hide();
    ctx.inclineLabel.hide();
    ctx.ceiling.hide();
    ctx.rope.hide();
    ctx.ground.hide();

    if (isIncline) {
      const rise = INCLINE_SPAN * Math.tan(deg2rad(p.angle));
      const apex = INCLINE_APEX;
      const corner = { x: apex.x + INCLINE_SPAN, y: apex.y };
      const top = { x: apex.x + INCLINE_SPAN, y: apex.y - rise };
      ctx.inclinePoly
        .show()
        .plot(`${apex.x},${apex.y} ${corner.x},${corner.y} ${top.x},${top.y}`);
      const arcR = 52;
      if (p.angle > 3) {
        const end = {
          x: apex.x + arcR * Math.cos(deg2rad(p.angle)),
          y: apex.y - arcR * Math.sin(deg2rad(p.angle)),
        };
        ctx.inclineArc
          .show()
          .attr({
            d: `M ${apex.x + arcR} ${apex.y} A ${arcR} ${arcR} 0 0 0 ${end.x} ${end.y}`,
          });
        ctx.inclineLabel
          .show()
          .text(`θ = ${p.angle}°`)
          .attr({ x: apex.x + arcR + 12, y: apex.y - 14 });
      } else {
        ctx.inclineArc.hide();
        ctx.inclineLabel.hide();
      }

      const mid = { x: apex.x + INCLINE_SPAN / 2, y: apex.y - rise / 2 };
      const normal = { x: -Math.sin(deg2rad(p.angle)), y: -Math.cos(deg2rad(p.angle)) };
      const center = { x: mid.x + normal.x * 16, y: mid.y + normal.y * 16 };
      ctx.block
        .show()
        .attr({ x: center.x - 24, y: center.y - 16, width: 48, height: 32 })
        .transform(new Matrix().rotate(-p.angle, center.x, center.y));
      centerRef.current = center;
    } else if (isHanging) {
      ctx.block
        .show()
        .attr({ x: HANGING_BLOCK.x - 34, y: HANGING_BLOCK.y - 26, width: 68, height: 52 })
        .transform(new Matrix());
      ctx.ceiling
        .show()
        .plot(HANGING_BLOCK.x - 110, HANGING_CEILING_Y, HANGING_BLOCK.x + 110, HANGING_CEILING_Y);
      ctx.rope
        .show()
        .plot(HANGING_BLOCK.x, HANGING_CEILING_Y, HANGING_BLOCK.x, HANGING_BLOCK.y - 26);
      centerRef.current = { x: HANGING_BLOCK.x, y: HANGING_BLOCK.y };
    } else {
      ctx.block
        .show()
        .attr({ x: SLIDING_BLOCK.x - 38, y: SLIDING_BLOCK.y - 26, width: 76, height: 52 })
        .transform(new Matrix());
      ctx.ground
        .show()
        .plot(96, SLIDING_GROUND_Y, 532, SLIDING_GROUND_Y);
      centerRef.current = { x: SLIDING_BLOCK.x, y: SLIDING_BLOCK.y };
    }

    const center = centerRef.current;
    ctx.origin.attr({ cx: center.x, cy: center.y }).show();

    let pullTip: CenterPoint | null = null;
    for (let i = 0; i < MAX_ARROWS; i += 1) {
      const arrow = ctx.arrows[i];
      const force = res.forces[i];
      if (!force) {
        arrow.line.hide();
        arrow.head.hide();
        arrow.label.hide();
        continue;
      }
      const color = FORCE_COLORS[force.kind];
      const dir = { x: Math.cos(deg2rad(force.angleDeg)), y: -Math.sin(deg2rad(force.angleDeg)) };
      const len = Math.max(16, force.magnitude * PX_PER_N);
      const tip = { x: center.x + dir.x * len, y: center.y + dir.y * len };
      const dashed = force.kind === 'pseudo' ? '6,4' : 'none';

      arrow.line
        .show()
        .plot(center.x, center.y, tip.x, tip.y)
        .stroke({ color, width: 2.5, dasharray: dashed });
      arrow.head
        .show()
        .plot(headPoints([tip.x, tip.y], [center.x, center.y]))
        .fill(color);
      const labelX = tip.x + dir.x * 14;
      const labelY = tip.y + dir.y * 14;
      const anchor = Math.abs(dir.x) > 0.35 ? (dir.x > 0 ? 'start' : 'end') : 'middle';
      arrow.label
        .show()
        .text(force.label)
        .attr({ x: labelX, y: labelY, 'text-anchor': anchor });

      if (force.kind === 'pull') {
        pullTip = { x: tip.x, y: tip.y };
      }
    }
    tipRef.current = pullTip;

    if (pullTip) {
      ctx.pullTip.show().attr({ cx: pullTip.x, cy: pullTip.y });
    } else {
      ctx.pullTip.hide();
    }

    const rowItems: { label: string; detail: string; missing: boolean }[] = res.forces.map(
      (force) => ({
        label: force.label,
        detail: `${fmtN(force.magnitude)} ｜ ${fmtDeg(force.angleDeg)}`,
        missing: false,
      }),
    );
    res.missing.forEach((kind) => {
      rowItems.push({ label: FD_LABELS[kind], detail: '漏画', missing: true });
    });

    for (let i = 0; i < ctx.rows.length; i += 1) {
      const row = ctx.rows[i];
      const item = rowItems[i];
      if (!item) {
        row.label.hide();
        row.detail.hide();
        continue;
      }
      row.label
        .show()
        .text(item.label)
        .fill(item.missing ? palette.forceGravity : palette.canvasText);
      row.detail
        .show()
        .text(item.detail)
        .fill(item.missing ? palette.forceGravity : palette.canvasText);
    }

    ctx.resultLabel.text('合力 R');
    ctx.resultValue.text(
      res.resultant.magnitude < 0.1
        ? '0.0 N ｜ 平衡'
        : `${fmtN(res.resultant.magnitude)} ｜ ${fmtDeg(res.resultant.angleDeg)}`,
    );

    const wrong = res.missing.length > 0 || res.extra.length > 0 || res.reversed;
    ctx.verdict
      .text(wrong ? '判定：画法有问题' : '判定：画法正确')
      .fill(wrong ? palette.forceGravity : palette.forceNormal);

    const lines = wrapText(res.note, 18, 4);
    ctx.notes.forEach((noteText, index) => {
      const line = lines[index];
      if (line) {
        noteText.show().text(line);
      } else {
        noteText.hide();
      }
    });

    ctx.sceneTitle.text(
      `${SCENE_LABELS[p.scene]}｜${p.selected ? '自定义力清单' : MODE_LABELS[p.mode]}`,
    );
  }, []);

  useSVGScene(svgRef, (s) => {
    s.rect(WIDTH, HEIGHT).attr({ fill: rgba(palette.canvasBg, 0.6) });

    const inclinePoly = s
      .polygon('0,0 0,0 0,0')
      .fill(rgba(palette.plank, 0.3))
      .stroke({ color: palette.plankStroke, width: 2 });
    const inclineArc = s
      .path('M 0 0')
      .fill('none')
      .stroke({ color: palette.reference, width: 1.5 });
    const inclineLabel = s
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);

    const ceiling = s.line(0, 0, 0, 0).stroke({ color: palette.objectStroke, width: 3 });
    const rope = s.line(0, 0, 0, 0).stroke({ color: palette.pulleyRope, width: 2.5 });
    const ground = s.line(0, 0, 0, 0).stroke({ color: palette.objectStroke, width: 3 });

    const block = s
      .rect(0, 0)
      .attr({ rx: 3 })
      .fill(rgba(palette.object, 0.9))
      .stroke({ color: palette.objectStroke, width: 2 });

    const origin = s.circle(6).attr({ cx: 0, cy: 0 }).fill(palette.canvasText);

    const arrows: ArrowRefs[] = Array.from({ length: MAX_ARROWS }, () => {
      const line = s.line(0, 0, 0, 0);
      const head = s.polygon('0,0 0,0 0,0');
      const label = s
        .text('')
        .attr({ 'dominant-baseline': 'middle', 'font-size': '11px', 'font-weight': 'bold' });
      return { line, head, label };
    });

    const pullTip = s
      .circle(9)
      .attr({ cx: 0, cy: 0 })
      .fill(rgba(palette.forceApplied, 0.25))
      .stroke({ color: palette.forceApplied, width: 1.5, dasharray: '3,3' });

    const sceneTitle = s
      .text('')
      .attr({
        x: 68,
        y: 92,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    s.line(552, 128, 552, 486).stroke({ color: palette.reference, width: 1 });

    const rows: RowRefs[] = Array.from({ length: 5 }, (_, index) => {
      const y = ROW_TOP + index * ROW_STEP;
      const label = s
        .text('')
        .attr({
          x: PANEL_LEFT,
          y,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      const detail = s
        .text('')
        .attr({
          x: PANEL_RIGHT,
          y,
          'text-anchor': 'end',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      return { label, detail };
    });

    s.line(PANEL_LEFT, 352, PANEL_RIGHT, 352).stroke({ color: palette.reference, width: 1 });

    const resultLabel = s
      .text('')
      .attr({
        x: PANEL_LEFT,
        y: 376,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.motionCurve);
    const resultValue = s
      .text('')
      .attr({
        x: PANEL_RIGHT,
        y: 376,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.motionCurve);

    const verdict = s
      .text('')
      .attr({
        x: PANEL_LEFT,
        y: 406,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.forceNormal);

    const notes: Text[] = Array.from({ length: 4 }, (_, index) =>
      s
        .text('')
        .attr({
          x: PANEL_LEFT,
          y: 430 + index * 18,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '10.5px',
        })
        .fill(palette.canvasText),
    );

    snapRef.current = {
      inclinePoly,
      inclineArc,
      inclineLabel,
      ceiling,
      rope,
      ground,
      block,
      origin,
      pullTip,
      arrows,
      rows,
      resultLabel,
      resultValue,
      verdict,
      notes,
      sceneTitle,
    };

    const root = svgRef.current;
    if (root) {
      root.style.touchAction = 'none';
      const toCanvas = (clientX: number, clientY: number) => {
        const rect = root.getBoundingClientRect();
        return {
          x: ((clientX - rect.left) * WIDTH) / rect.width,
          y: ((clientY - rect.top) * HEIGHT) / rect.height,
        };
      };
      const nearTip = (pt: CenterPoint) => {
        const tip = tipRef.current;
        return tip !== null && Math.hypot(pt.x - tip.x, pt.y - tip.y) <= 26;
      };
      root.addEventListener('pointerdown', (event) => {
        const pt = toCanvas(event.clientX, event.clientY);
        if (nearTip(pt)) {
          draggingRef.current = true;
          root.setPointerCapture?.(event.pointerId);
          root.style.cursor = 'grabbing';
        }
      });
      root.addEventListener('pointermove', (event) => {
        const pt = toCanvas(event.clientX, event.clientY);
        if (!draggingRef.current) {
          root.style.cursor = nearTip(pt) ? 'grab' : 'default';
          return;
        }
        const center = centerRef.current;
        const deg = (Math.atan2(-(pt.y - center.y), pt.x - center.x) * 180) / Math.PI;
        setParams((prev) => ({
          ...prev,
          pullAngle: clamp(Math.round(deg), PULL_ANGLE_MIN, PULL_ANGLE_MAX),
        }));
      });
      const stopDrag = () => {
        draggingRef.current = false;
        root.style.cursor = 'default';
      };
      root.addEventListener('pointerup', stopDrag);
      root.addEventListener('pointercancel', stopDrag);
    }

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<FdParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const res = computeForces(params);

  const presentKinds = res.forces.map((force) => force.kind);

  const toggleForce = (kind: FdForceKind) => {
    const current: FdForceKind[] = presentKinds.filter((item) => item !== 'pseudo');
    const next = current.includes(kind)
      ? current.filter((item) => item !== kind)
      : [...current, kind];
    const patch: Partial<FdParams> = { selected: next, mode: 'correct' };
    if (kind === 'pull' && params.pull <= 0) {
      patch.pull = 10;
    }
    update(patch);
  };

  const toggleKinds: { kind: FdForceKind; label: string }[] = [
    { kind: 'gravity', label: '重力 G' },
    { kind: 'normal', label: '支持力 N' },
    { kind: 'friction', label: '摩擦力 f' },
    { kind: 'tension', label: '绳拉力 T' },
    { kind: 'pull', label: '外力 F' },
  ];

  const kpiItems: KpiItem[] = [
    { label: '研究对象', value: SCENE_LABELS[params.scene], color: palette.forceApplied },
    {
      label: '合力 R',
      value: fmtN(res.resultant.magnitude),
      color: palette.motionCurve,
      hint:
        res.resultant.magnitude < 0.1 ? '平衡' : `方向 ${fmtDeg(res.resultant.angleDeg)}`,
    },
    {
      label: '漏画',
      value: res.missing.length > 0 ? res.missing.map((kind) => FD_LABELS[kind]).join('、') : '无',
      color: palette.forceGravity,
    },
    {
      label: '多画',
      value: res.extra.length > 0 ? res.extra.map((kind) => FD_LABELS[kind]).join('、') : '无',
      color: palette.forceComponent,
    },
    {
      label: '判定',
      value:
        res.missing.length > 0 || res.extra.length > 0 || res.reversed ? '有问题' : '正确',
      color:
        res.missing.length > 0 || res.extra.length > 0 || res.reversed
          ? palette.forceGravity
          : palette.forceNormal,
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="先定研究对象，再找施力物体" variant="slate">
            画受力图的第一步是明确研究对象，把它隔离出来；第二步逐个检查周围有哪些物体与它接触，
            每个接触面最多给出支持力与摩擦力，再加上重力与外力。
          </PrincipleCard>
          <PrincipleCard title="每个力都要有施力物体" variant="slate">
            受力图上不允许出现找不到施力物体的力。重力沿斜面的分量只是重力的一个效果，
            「下滑力」不是独立的力，画上去就是多画。
          </PrincipleCard>
          <PrincipleCard title="方向由相对运动趋势决定" variant="slate">
            支持力垂直于接触面，摩擦力沿着接触面且与相对运动（或趋势）方向相反，
            绳子拉力沿绳指向绳的收缩方向。方向画反与漏画同样属于错误画法。
          </PrincipleCard>
          <PrincipleCard title="用合力检验画得对不对" variant="slate">
            静止或匀速时合力为零；合力不为零说明物体在加速。用合力反推受力图，
            能迅速发现漏画、多画或方向画反的问题。
          </PrincipleCard>
        </>
      }
      reference={
        <>先定对象再逐个找力 ｜ 拖动画布上的外力箭头改变方向 ｜ 一键对照漏画、多画与画反</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {params.selected ? '自定义力清单' : MODE_LABELS[params.mode]}：{' '}
            {res.missing.length > 0 || res.extra.length > 0 || res.reversed
              ? '画法有问题'
              : '画法正确'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: '重力', color: palette.forceGravity },
            { label: '支持力', color: palette.forceNormal },
            { label: '摩擦力', color: palette.forceFriction },
            { label: '外力 / 绳拉力', color: palette.forceApplied },
            { label: '虚构力', color: palette.forceComponent },
          ]}
          note="虚构的「下滑力」用虚线紫色箭头表示"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="hand">
            <span className="font-semibold">拖动画面中蓝色外力箭头的端点</span>改变方向，或滑动侧栏滑块，再用一键对照检查漏画、多画与画反。
          </OperationHint>
          <h3 className="text-lg font-semibold">研究对象</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['incline', 'hanging', 'sliding'] as FdScene[]).map((scene) => (
              <Button
                key={scene}
                variant={params.scene === scene ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ scene })}
              >
                {scene === 'incline' ? '斜面' : scene === 'hanging' ? '悬挂' : '水平面'}
              </Button>
            ))}
          </div>

          <div className="space-y-1">
            <span className="text-sm font-medium">一键对照</span>
            <div className="grid grid-cols-4 gap-2">
              {(['correct', 'missing', 'extra', 'reversed'] as FdMode[]).map((mode) => (
                <Button
                  key={mode}
                  variant={
                    params.selected === undefined && params.mode === mode ? 'default' : 'outline'
                  }
                  size="sm"
                  onClick={() => update({ mode, selected: undefined })}
                >
                  {mode === 'correct'
                    ? '正确'
                    : mode === 'missing'
                      ? '漏画'
                      : mode === 'extra'
                        ? '多画'
                        : '画反'}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              漏画、多画、画反三种错误画法与正确画法可一键切换对照
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-sm font-medium">逐个增删力</span>
            <div className="grid grid-cols-2 gap-2">
              {toggleKinds.map((item) => (
                <Button
                  key={item.kind}
                  variant={presentKinds.includes(item.kind) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleForce(item.kind)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              点亮即为画上该力，取消即从受力图中删掉；画上不该有的力会被判为多画
            </p>
          </div>

          <ParamSlider
            label="质量 m"
            value={params.mass}
            min={MASS_MIN}
            max={MASS_MAX}
            step={0.5}
            onValueChange={(v) => update({ mass: v })}
            formatValue={(v) => `${v} kg`}
          />
          {params.scene === 'incline' && (
            <ParamSlider
              label="倾角 θ"
              value={params.angle}
              min={ANGLE_MIN}
              max={ANGLE_MAX}
              step={1}
              onValueChange={(v) => update({ angle: v })}
              formatValue={(v) => `${v}°`}
            />
          )}
          {params.scene !== 'hanging' && (
            <ParamSlider
              label="摩擦因数 μ"
              value={params.mu}
              min={MU_MIN}
              max={MU_MAX}
              step={0.05}
              onValueChange={(v) => update({ mu: v })}
              formatValue={(v) => v.toFixed(2)}
            />
          )}
          {params.scene !== 'hanging' && (
            <ParamSlider
              label="外力 F"
              value={params.pull}
              min={PULL_MIN}
              max={PULL_MAX}
              step={1}
              onValueChange={(v) => update({ pull: v })}
              formatValue={(v) => `${v} N`}
            />
          )}
          {params.scene !== 'hanging' && params.pull > 0 && (
            <ParamSlider
              label="外力方向"
              value={params.pullAngle}
              min={PULL_ANGLE_MIN}
              max={PULL_ANGLE_MAX}
              step={1}
              onValueChange={(v) => update({ pullAngle: v })}
              formatValue={(v) => `${v}°`}
            />
          )}
          <p className="text-xs text-muted-foreground">
            也可以直接拖动蓝色外力箭头的端点改变方向
          </p>
        </div>

        <div className="space-y-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setParams(DEFAULT_PARAMS)}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            重置
          </Button>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default ForceDiagram;