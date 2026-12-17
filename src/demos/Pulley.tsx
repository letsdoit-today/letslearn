import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, G as SVGGroup, Line, Path, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  DEVICE_INFO,
  FORCE_MAX,
  GROUP_SEGMENT_OPTIONS,
  HEIGHT_MAX,
  HEIGHT_MIN,
  HEIGHT_STEP,
  LOAD_MAX,
  LOAD_MIN,
  LOAD_STEP,
  PULLEY_DEFAULT_PARAMS,
  PULLEY_PRESETS,
  PULLEY_WEIGHT_MAX,
  PULLEY_WEIGHT_MIN,
  PULLEY_WEIGHT_STEP,
  TOTAL_WORK_MAX,
  USEFUL_WORK_MAX,
  computePulley,
  type PulleyDevice,
  type PulleyParams,
} from '@/lib/physics/pulley';

const SLUG = 'pulley';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const CEIL_Y = 90;
const CEIL_LEFT = 210;
const CEIL_RIGHT = 490;

const PX_PER_M = 25;
const OBJ_W = 64;
const OBJ_H = 48;

const R_BIG = 36;
const R_MID = 26;
const R_SMALL = 20;

const PANEL_LEFT = 560;
const BAR_MAX_WIDTH = 170;
const BAR_HEIGHT = 24;
const VALUE_X = PANEL_LEFT + BAR_MAX_WIDTH + 8;
const BAR_ROWS = [150, 200, 250, 300];

const DEVICES: PulleyDevice[] = ['fixed', 'movable', 'group2', 'group3', 'group4'];
const GROUP_DEVICES: PulleyDevice[] = ['group2', 'group3', 'group4'];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function headPoints(tip: [number, number], from: [number, number], size = 10, half = 5): string {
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

const fmtNum = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? `${Math.round(v)}` : v.toFixed(1));
const fmtJ = (v: number) => `${fmtNum(v)} J`;
const fmtPct = (v: number) => `${(v * 100).toFixed(1)}%`;

interface Geometry {
  objCx: number;
  objTop: number;
  rope: string;
  endX: number;
  endY: number;
  endDir: 1 | -1;
  wheelYs: number[];
  segMarks: [number, number][];
}

function deviceGeometry(device: PulleyDevice, hPx: number, sPx: number): Geometry {
  if (device === 'fixed') {
    const objTop = 340 - hPx;
    const endY = 150 + sPx;
    return {
      objCx: 314,
      objTop,
      rope: `M314,${objTop} L314,150 A38,38 0 0 1 390,150 L390,${endY}`,
      endX: 390,
      endY,
      endDir: 1,
      wheelYs: [150],
      segMarks: [[314, (objTop + 150) / 2]],
    };
  }
  if (device === 'movable') {
    const pCY = 300 - hPx;
    const endY = 260 - sPx;
    return {
      objCx: 350,
      objTop: pCY + 44,
      rope: `M312,90 L312,${pCY} A38,38 0 0 0 388,${pCY} L388,${endY}`,
      endX: 388,
      endY,
      endDir: -1,
      wheelYs: [pCY],
      segMarks: [
        [312, (90 + pCY) / 2],
        [388, (pCY + endY) / 2],
      ],
    };
  }
  if (device === 'group2') {
    const mCY = 280 - hPx;
    const endY = 130 + sPx;
    return {
      objCx: 350,
      objTop: mCY + 34,
      rope: `M322,90 L322,${mCY} A28,28 0 0 0 378,${mCY} L378,120 A28,28 0 0 1 434,120 L434,${endY} M406,90 L406,96`,
      endX: 434,
      endY,
      endDir: 1,
      wheelYs: [120, mCY],
      segMarks: [
        [322, (90 + mCY) / 2],
        [378, (mCY + 120) / 2],
      ],
    };
  }
  if (device === 'group3') {
    const mCY = 280 - hPx;
    const endY = 190 + sPx;
    return {
      objCx: 334,
      objTop: mCY + 34,
      rope: `M306,90 L306,${mCY} A28,28 0 0 0 362,${mCY} L362,120 A28,28 0 0 1 418,120 L418,${endY} M390,90 L390,96`,
      endX: 418,
      endY,
      endDir: 1,
      wheelYs: [120, mCY],
      segMarks: [
        [306, (90 + mCY) / 2],
        [362, (mCY + 120) / 2],
        [418, (120 + endY) / 2],
      ],
    };
  }
  const mCY = 280 - hPx;
  const objTop = mCY + 28;
  const endY = 130 + sPx;
  return {
    objCx: 364,
    objTop,
    rope:
      `M298,90 L298,${mCY} A22,22 0 0 0 342,${mCY} L342,120 A22,22 0 0 1 386,120 ` +
      `L386,${mCY} A22,22 0 0 0 430,${mCY} L430,120 A22,22 0 0 1 474,120 L474,${endY} ` +
      `M364,90 L364,100 M452,90 L452,100 M320,${mCY} L408,${mCY} M364,${mCY} L364,${objTop}`,
    endX: 474,
    endY,
    endDir: 1,
    wheelYs: [120, 120, mCY, mCY],
    segMarks: [
      [298, (90 + mCY) / 2],
      [342, (mCY + 120) / 2],
      [386, (120 + mCY) / 2],
      [430, (mCY + 120) / 2],
    ],
  };
}

interface BarRefs {
  rect: Rect;
  value: Text;
}

interface DeviceRefs {
  group: SVGGroup;
  rope: Path;
  endLine: Line;
  endHead: Polygon;
  endLabel: Text;
  wheels: Circle[];
  segMarks: { tick: Line; label: Text }[];
}

interface PulleySnap {
  devices: Record<PulleyDevice, DeviceRefs>;
  object: Rect;
  objectLabel: Text;
  gravityLine: Line;
  gravityHead: Polygon;
  gravityLabel: Text;
  heightLine: Path;
  heightLabel: Text;
  segmentLabel: Text;
  bars: BarRefs[];
}

const Pulley = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<PulleySnap | null>(null);
  const paramsRef = useRef<PulleyParams>(PULLEY_DEFAULT_PARAMS);
  const [params, setParams] = useState<PulleyParams>(PULLEY_DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;
    const p = paramsRef.current;
    const r = computePulley(p);
    const hPx = p.height * PX_PER_M;
    const sPx = r.ropeDistance * PX_PER_M;
    const geom = deviceGeometry(p.device, hPx, sPx);

    DEVICES.forEach((device) => {
      if (device === p.device) ctx.devices[device].group.show();
      else ctx.devices[device].group.hide();
    });

    const active = ctx.devices[p.device];
    active.rope.plot(geom.rope);
    const pullLen = 34;
    const lineFrom = geom.endDir === 1 ? geom.endY - pullLen : geom.endY + pullLen;
    active.endLine.plot(geom.endX, lineFrom, geom.endX, geom.endY);
    active.endHead.plot(headPoints([geom.endX, geom.endY], [geom.endX, lineFrom]));
    active.endLabel
      .text(`F = ${fmtNum(r.force)} N`)
      .attr({ x: geom.endX + 8, y: geom.endDir === 1 ? geom.endY - 20 : geom.endY + 16, 'text-anchor': 'start' });
    active.wheels.forEach((wheel, index) => wheel.cy(geom.wheelYs[index]));
    active.segMarks.forEach((mark, index) => {
      const pos = geom.segMarks[index];
      if (!pos) {
        mark.tick.hide();
        mark.label.hide();
        return;
      }
      mark.tick.show().plot(pos[0] - 8, pos[1], pos[0] + 8, pos[1]);
      mark.label.show().text(`${index + 1}`).attr({ x: pos[0] + 11, y: pos[1] });
    });

    ctx.object
      .attr({ x: geom.objCx - OBJ_W / 2, y: geom.objTop, width: OBJ_W, height: OBJ_H });
    ctx.objectLabel.attr({ x: geom.objCx, y: geom.objTop + OBJ_H / 2 });

    const gravityLength = 38;
    const gravityBottom = geom.objTop + OBJ_H;
    ctx.gravityLine.plot(geom.objCx, gravityBottom, geom.objCx, gravityBottom + gravityLength);
    ctx.gravityHead.plot(
      headPoints([geom.objCx, gravityBottom + gravityLength], [geom.objCx, gravityBottom]),
    );
    ctx.gravityLabel
      .text(`G = ${fmtNum(p.load)} N`)
      .attr({ x: geom.objCx + 10, y: gravityBottom + gravityLength - 6, 'text-anchor': 'start' });

    const markerX = geom.objCx - OBJ_W / 2 - 22;
    ctx.heightLine.plot(
      `M${markerX},${geom.objTop} L${markerX},${geom.objTop + hPx} ` +
        `M${markerX - 5},${geom.objTop} L${markerX + 5},${geom.objTop} ` +
        `M${markerX - 5},${geom.objTop + hPx} L${markerX + 5},${geom.objTop + hPx}`,
    );
    ctx.heightLabel
      .text(`h = ${fmtNum(p.height)} m`)
      .attr({ x: markerX - 8, y: geom.objTop + hPx / 2, 'text-anchor': 'end' });

    ctx.segmentLabel.text(`承担物重的绳段：n = ${r.segments}`);

    const values = [
      { ratio: r.force / FORCE_MAX, text: `${fmtNum(r.force)} N` },
      { ratio: r.usefulWork / USEFUL_WORK_MAX, text: fmtJ(r.usefulWork) },
      { ratio: r.totalWork / TOTAL_WORK_MAX, text: fmtJ(r.totalWork) },
      { ratio: r.efficiency, text: fmtPct(r.efficiency) },
    ];
    ctx.bars.forEach((bar, index) => {
      bar.rect.attr({ width: clamp(values[index].ratio, 0, 1) * BAR_MAX_WIDTH });
      bar.value.text(values[index].text);
    });
  }, []);

  useSVGScene(svgRef, (s) => {
    s.rect(CEIL_RIGHT - CEIL_LEFT, 12)
      .attr({ x: CEIL_LEFT, y: CEIL_Y - 10, fill: rgba(palette.pulleyWheel, 0.22), stroke: palette.reference, 'stroke-width': 1 });
    s.line(CEIL_LEFT, CEIL_Y, CEIL_RIGHT, CEIL_Y).stroke({ color: palette.objectStroke, width: 3, linecap: 'round' });
    s.text('天花板')
      .attr({ x: CEIL_RIGHT - 4, y: CEIL_Y - 18, 'text-anchor': 'end', 'dominant-baseline': 'middle', 'font-size': '10px' })
      .fill(palette.reference);

    const segmentLabel = s
      .text('')
      .attr({ x: CEIL_LEFT, y: 62, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '13px', 'font-weight': 'bold' })
      .fill(palette.canvasText);

    const createDevice = (device: PulleyDevice): DeviceRefs => {
      const group = s.group();
      const rope = group
        .path('M0,0')
        .attr({ fill: 'none', stroke: palette.pulleyRope, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const wheelCount = device === 'group4' ? 4 : device === 'group2' || device === 'group3' ? 2 : 1;
      const radius = device === 'fixed' || device === 'movable' ? R_BIG : device === 'group2' || device === 'group3' ? R_MID : R_SMALL;
      const centers: [number, number][] =
        device === 'fixed'
          ? [[352, 150]]
          : device === 'movable'
            ? [[350, 0]]
            : device === 'group2'
              ? [
                  [406, 120],
                  [350, 0],
                ]
              : device === 'group3'
                ? [
                    [390, 120],
                    [334, 0],
                  ]
                : [
                    [364, 120],
                    [452, 120],
                    [320, 0],
                    [408, 0],
                  ];
      const wheels: Circle[] = [];
      for (let i = 0; i < wheelCount; i += 1) {
        const [cx, cy] = centers[i];
        wheels.push(
          group
            .circle(radius * 2)
            .center(cx, cy)
            .attr({ fill: palette.pulleyWheel, stroke: palette.objectStroke, 'stroke-width': 2 }),
        );
      }
      const endLine = group.line(0, 0, 0, 0).stroke({ color: palette.forceTension, width: 3, linecap: 'round' });
      const endHead = group.polygon('0,0 0,0 0,0').fill(palette.forceTension);
      const endLabel = group
        .text('')
        .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
        .fill(palette.forceTension);
      const segMarks = [0, 1, 2, 3].map(() => ({
        tick: group
          .line(0, 0, 0, 0)
          .stroke({ color: palette.statusActive, width: 2, linecap: 'round' })
          .hide(),
        label: group
          .text('')
          .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle', 'text-anchor': 'start' })
          .fill(palette.statusActive)
          .hide(),
      }));
      return { group, rope, endLine, endHead, endLabel, wheels, segMarks };
    };

    const devices = {
      fixed: createDevice('fixed'),
      movable: createDevice('movable'),
      group2: createDevice('group2'),
      group3: createDevice('group3'),
      group4: createDevice('group4'),
    };

    const object = s
      .rect(OBJ_W, OBJ_H)
      .attr({ x: 0, y: 0, fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2, rx: 3 });
    const objectLabel = s
      .text('重物')
      .attr({ 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
      .fill('#ffffff');

    const gravityLine = s.line(0, 0, 0, 0).stroke({ color: palette.forceGravity, width: 3, linecap: 'round' });
    const gravityHead = s.polygon('0,0 0,0 0,0').fill(palette.forceGravity);
    const gravityLabel = s
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceGravity);

    const heightLine = s
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
    const heightLabel = s
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.canvasText);

    s.text('拉力与效率')
      .attr({ x: PANEL_LEFT, y: 108, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '13px', 'font-weight': 'bold' })
      .fill(palette.canvasText);

    const barSpecs = [
      { label: '拉力 F', color: palette.forceTension },
      { label: '有用功 W有', color: palette.energyPotential },
      { label: '总功 W总', color: palette.energyKinetic },
      { label: '机械效率 η', color: palette.statusActive },
    ];
    const bars: BarRefs[] = [];
    barSpecs.forEach((spec, index) => {
      const row = BAR_ROWS[index];
      s.text(spec.label)
        .attr({ x: PANEL_LEFT, y: row - 12, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '11px' })
        .fill(palette.canvasText);
      s.rect(BAR_MAX_WIDTH, BAR_HEIGHT).attr({
        x: PANEL_LEFT,
        y: row,
        fill: rgba(spec.color, 0.12),
        stroke: rgba(spec.color, 0.3),
        'stroke-width': 1,
        rx: 3,
      });
      const rect = s.rect(0, BAR_HEIGHT).attr({ x: PANEL_LEFT, y: row, fill: spec.color, rx: 3 });
      const value = s
        .text('')
        .attr({ x: VALUE_X, y: row + BAR_HEIGHT / 2, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
        .fill(palette.canvasText);
      bars.push({ rect, value });
    });

    s.text('η = W有 / W总 = G h / (F s)')
      .attr({ x: PANEL_LEFT, y: 352, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '12px' })
      .fill(palette.canvasText);
    s.text('s = n h')
      .attr({ x: PANEL_LEFT, y: 376, 'text-anchor': 'start', 'dominant-baseline': 'middle', 'font-size': '12px' })
      .fill(palette.canvasText);

    snapRef.current = {
      devices,
      object,
      objectLabel,
      gravityLine,
      gravityHead,
      gravityLabel,
      heightLine,
      heightLabel,
      segmentLabel,
      bars,
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<PulleyParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const state = computePulley(params);
  const info = DEVICE_INFO[params.device];
  const isGroup = GROUP_DEVICES.includes(params.device);

  const kpiItems: KpiItem[] = [
    {
      label: '拉力 F',
      value: `${fmtNum(state.force)} N`,
      color: palette.forceTension,
      hint: params.device === 'fixed' ? 'F = G' : 'F = (G + G动)/n',
    },
    { label: '绳端距离 s', value: `${fmtNum(state.ropeDistance)} m`, hint: 's = n h' },
    { label: '有用功 W有', value: fmtJ(state.usefulWork), color: palette.energyPotential, hint: 'W有 = G h' },
    { label: '总功 W总', value: fmtJ(state.totalWork), color: palette.energyKinetic, hint: 'W总 = F s' },
    { label: '机械效率 η', value: fmtPct(state.efficiency), color: palette.statusActive, hint: 'η = W有/W总' },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="定滑轮" variant="slate">
            定滑轮轴心固定，两端绳的拉力相等，不省力也不省距离，只能改变施力方向；物体上升多高，绳端就拉下多长。
          </PrincipleCard>
          <PrincipleCard title="动滑轮" variant="slate">
            动滑轮轴心随重物一起移动，由两段绳承担物重，拉力约为物重的一半，但绳端移动距离是重物上升高度的 2 倍，省力却费距离。
          </PrincipleCard>
          <PrincipleCard title="滑轮组省力规律" variant="slate">
            有 n 段绳承担物重时，拉力 F = (G + G动)/n，绳端移动距离 s = n h。n 越大越省力，但绳端要拉得更长，省力不省功。
          </PrincipleCard>
          <PrincipleCard title="机械效率" variant="slate">
            有用功 W有 = G h，总功 W总 = F s，机械效率 η = W有/W总。含动滑轮的装置 η = G/(G + G动)，动滑轮自重越小、提升的物重越大效率越高，且始终小于 100%；定滑轮不计摩擦时 η = 100%。
          </PrincipleCard>
        </>
      }
      reference={
        <>定滑轮不省力只改方向 ｜ 滑轮组省力但费距离（切换装置并调节参数，观察拉力、绳端距离与效率变化）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {params.device === 'fixed' ? '定滑轮 F = G' : '滑轮组 F = (G + G动)/n'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={[
            { label: '绳', color: palette.pulleyRope },
            { label: '滑轮', color: palette.pulleyWheel },
            { label: '物重 G', color: palette.forceGravity },
            { label: '拉力 F', color: palette.forceTension },
            { label: '承担物重的绳段', color: palette.statusActive },
          ]}
          note="绳段上的数字即承担物重的第 1…n 段绳"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">切换装置并拖动物重、提升高度滑块</span>，观察绳端拉力与机械效率如何变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">装置</h3>
          <div className="grid grid-cols-2 gap-2">
            {(['fixed', 'movable'] as PulleyDevice[]).map((device) => (
              <Button
                key={device}
                variant={params.device === device ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ device })}
              >
                {DEVICE_INFO[device].label}
              </Button>
            ))}
          </div>
          <h3 className="text-lg font-semibold">承担物重的绳段数 n</h3>
          <div className="grid grid-cols-3 gap-2">
            {GROUP_SEGMENT_OPTIONS.map((option) => (
              <Button
                key={option.device}
                variant={params.device === option.device ? 'default' : 'outline'}
                size="sm"
                disabled={!isGroup}
                onClick={() => update({ device: option.device })}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{info.hint}</p>
          {!isGroup && (
            <p className="text-xs text-muted-foreground">
              定滑轮与动滑轮的绳段数是固定的（n = 1 或 n = 2），此时绳段数不可选；切换到滑轮组后可按 n = 2/3/4 重新绕绳。
            </p>
          )}
          {params.device === 'fixed' && (
            <p className="text-xs text-muted-foreground">
              定滑轮轴心固定，不承担动滑轮自重：F = G、s = h，理想机械效率为 100%，动滑轮自重不参与计算。
            </p>
          )}
        </div>

        <div className="space-y-3">
          <ParamSlider
            label="物重 G"
            value={params.load}
            min={LOAD_MIN}
            max={LOAD_MAX}
            step={LOAD_STEP}
            onValueChange={(v) => update({ load: v })}
            formatValue={(v) => `${v} N`}
          />
          <ParamSlider
            label="动滑轮自重 G动"
            value={params.pulleyWeight}
            min={PULLEY_WEIGHT_MIN}
            max={PULLEY_WEIGHT_MAX}
            step={PULLEY_WEIGHT_STEP}
            disabled={params.device === 'fixed'}
            onValueChange={(v) => update({ pulleyWeight: v })}
            formatValue={(v) => `${v} N`}
            helper={
              <p className="text-xs text-muted-foreground">
                {params.device === 'fixed'
                  ? '定滑轮不承担动滑轮自重，该参数不参与计算'
                  : '动滑轮自重越小，机械效率越高'}
              </p>
            }
          />
          <ParamSlider
            label="提升高度 h"
            value={params.height}
            min={HEIGHT_MIN}
            max={HEIGHT_MAX}
            step={HEIGHT_STEP}
            onValueChange={(v) => update({ height: v })}
            formatValue={(v) => `${v.toFixed(1)} m`}
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {PULLEY_PRESETS.map((preset) => (
              <Button key={preset.id} variant="outline" size="sm" onClick={() => setParams(preset.params)}>
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setParams(PULLEY_DEFAULT_PARAMS)}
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

export default Pulley;