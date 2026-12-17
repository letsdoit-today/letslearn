import { useCallback, useEffect, useRef, useState } from 'react';
import type { G, Line, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  AP_LIQUIDS,
  AP_PRESETS,
  FLOW_SPEED_MAX,
  FLOW_SPEED_MIN,
  TILT_MAX,
  TILT_MIN,
  WIDTH_RATIO_MAX,
  WIDTH_RATIO_MIN,
  computeConnected,
  computeFlow,
  computeTorricelli,
  type ApLiquid,
  type ApParams,
  type ApScene,
  type ApShape,
} from '@/lib/physics/atmosphericPressure';

const SLUG = 'atmospheric-pressure';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const DEFAULT_PARAMS: ApParams = {
  scene: 'torricelli',
  liquid: 'mercury',
  tiltDeg: 0,
  shape: 'even',
  widthRatio: 0.7,
  flowSpeed: 0.8,
};

const SCENE_LABELS: Record<ApScene, string> = {
  torricelli: '托里拆利实验',
  connected: '连通器',
  flow: '流速与压强',
};

const SHAPE_LABELS: Record<ApShape, string> = {
  even: '三臂等宽',
  wideLeft: '左臂加宽',
  narrowLeft: '左臂变细',
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const fmtMm = (value: number) => `${Math.round(value)} mm`;

function headPoints(tip: [number, number], from: [number, number], size = 8, half = 4): string {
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

const liquidColor = (liquid: ApLiquid) =>
  liquid === 'mercury' ? palette.circuitGround : palette.water;

// 托里拆利：液柱竖直高度按幂函数压缩到画布，保证水银与水两种液体都能看见
const DISH = { x: 168, y: 392, w: 264, h: 46 };
const TUBE_X = 300;
const TUBE_BOTTOM_Y = 402;
const TUBE_W = 28;
const COLUMN_BASE_MM = 760;

const columnPx = (mm: number) => 100 * Math.pow(Math.max(mm, 1) / COLUMN_BASE_MM, 0.4);

// 连通器
const ARM_TOP = 296;
const CONN_SURFACE_Y = 318;
const CONN_BOTTOM_Y = 412;
const CONN_CHANNEL_BOTTOM = 438;
const CONN_ARMS: Record<ApShape, [number, number][]> = {
  even: [
    [250, 310],
    [360, 420],
    [470, 530],
  ],
  wideLeft: [
    [190, 330],
    [360, 420],
    [470, 530],
  ],
  narrowLeft: [
    [270, 306],
    [360, 420],
    [470, 530],
  ],
};

// 流速与压强
const PIPE_LEFT = 140;
const PIPE_RIGHT = 660;
const PIPE_TOP = 300;
const PIPE_BOTTOM = 340;
const NARROW_LEFT = 400;
const NARROW_RIGHT = 500;
const NARROW_TOP = 312;
const NARROW_BOTTOM = 328;
const WIDE_TUBE_X = 240;
const NARROW_TUBE_X = 450;
const HEAD_PX_PER_MM = 0.05;

interface SnapContext {
  torr: G;
  torrDishLiquid: Rect;
  torrTube: Polygon;
  torrLiquid: Polygon;
  torrTopLine: Line;
  torrHeight: Text;
  torrNote: Text;

  conn: G;
  connArms: [Polygon, Polygon, Polygon];
  connLiquids: [Rect, Rect, Rect];
  connChannel: Rect;
  connChannelLine: Line;
  connLevelLine: Line;
  connLevelLabel: Text;
  connArmLabels: [Text, Text, Text];

  flow: G;
  flowPipe: Polygon;
  flowStandOutlines: [Rect, Rect];
  flowStandLiquids: [Rect, Rect];
  flowHeadLines: [Line, Line];
  flowHeadLabels: [Text, Text];
  flowSpeedLabels: [Text, Text];
  flowArrows: [Line[], Line[]];
  flowArrowHeads: [Polygon[], Polygon[]];
}

const AtmosphericPressure: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<ApParams>(DEFAULT_PARAMS);

  const [params, setParams] = useState<ApParams>(DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;
    const color = liquidColor(p.liquid);

    ctx.torr.hide();
    ctx.conn.hide();
    ctx.flow.hide();

    if (p.scene === 'torricelli') {
      ctx.torr.show();
      const state = computeTorricelli(p.liquid, p.tiltDeg);
      const rad = (p.tiltDeg * Math.PI) / 180;
      const dirX = Math.sin(rad);
      const dirY = -Math.cos(rad);
      const perpX = -dirY;
      const perpY = dirX;
      const half = TUBE_W / 2;

      const height = columnPx(state.columnMm);
      const liquidLen = height / Math.max(Math.cos(rad), 0.2);
      const tubeLen = liquidLen + 48;

      const bx = TUBE_X;
      const by = TUBE_BOTTOM_Y;
      const topX = bx + dirX * tubeLen;
      const topY = by + dirY * tubeLen;
      const liqTopX = bx + dirX * liquidLen;
      const liqTopY = by + dirY * liquidLen;

      ctx.torrDishLiquid.attr({
        x: DISH.x + 3,
        y: DISH.y + 2,
        width: DISH.w - 6,
        height: DISH.h - 5,
        fill: rgba(color, 0.55),
      });

      ctx.torrTube.attr({
        points: `${(bx + perpX * half).toFixed(2)},${(by + perpY * half).toFixed(2)} ${(
          topX + perpX * half
        ).toFixed(2)},${(topY + perpY * half).toFixed(2)} ${(topX - perpX * half).toFixed(
          2,
        )},${(topY - perpY * half).toFixed(2)} ${(bx - perpX * half).toFixed(2)},${(
          by - perpY * half
        ).toFixed(2)}`,
      });

      ctx.torrLiquid.attr({
        points: `${(bx + perpX * half).toFixed(2)},${(by + perpY * half).toFixed(2)} ${(
          liqTopX + perpX * half
        ).toFixed(2)},${(liqTopY + perpY * half).toFixed(2)} ${(liqTopX - perpX * half).toFixed(
          2,
        )},${(liqTopY - perpY * half).toFixed(2)} ${(bx - perpX * half).toFixed(2)},${(
          by - perpY * half
        ).toFixed(2)}`,
      });

      ctx.torrTopLine.plot(liqTopX + 20, liqTopY, 452, liqTopY);
      ctx.torrHeight
        .text(`液柱竖直高度 ${fmtMm(state.columnMm)}`)
        .attr({ x: 458, y: liqTopY, 'text-anchor': 'start' });
      ctx.torrNote
        .text(
          p.liquid === 'mercury'
            ? `倾角 ${p.tiltDeg}°：管内液柱长 ${fmtMm(state.tubeLengthMm)}，竖直高度不变`
            : `换成水需要约 ${(state.columnMm / 1000).toFixed(1)} m 高的水柱，画布已压缩比例`,
        )
        .attr({ x: 458, y: liqTopY + 24, 'text-anchor': 'start' });
      return;
    }

    if (p.scene === 'connected') {
      ctx.conn.show();
      const state = computeConnected(p.liquid);
      const arms = CONN_ARMS[p.shape];
      arms.forEach(([x0, x1], index) => {
        const arm = ctx.connArms[index];
        arm.attr({
          points: `${x0},${ARM_TOP} ${x0},${CONN_BOTTOM_Y} ${x1},${CONN_BOTTOM_Y} ${x1},${ARM_TOP}`,
        });
        ctx.connLiquids[index].attr({
          x: x0 + 2,
          y: CONN_SURFACE_Y,
          width: x1 - x0 - 4,
          height: CONN_BOTTOM_Y - CONN_SURFACE_Y,
          fill: rgba(color, 0.55),
        });
        ctx.connArmLabels[index].attr({ x: (x0 + x1) / 2, y: ARM_TOP - 12 });
      });

      ctx.connChannel.attr({
        x: arms[0][0] + 2,
        y: CONN_BOTTOM_Y,
        width: arms[2][1] - arms[0][0] - 4,
        height: CONN_CHANNEL_BOTTOM - CONN_BOTTOM_Y - 2,
        fill: rgba(color, 0.55),
      });
      ctx.connChannelLine.plot(
        arms[0][0],
        CONN_CHANNEL_BOTTOM,
        arms[2][1],
        CONN_CHANNEL_BOTTOM,
      );
      ctx.connLevelLine.plot(arms[0][0] - 8, CONN_SURFACE_Y, arms[2][1] + 8, CONN_SURFACE_Y);
      ctx.connLevelLabel
        .text(`液面等高 · ${fmtMm(state.levelMm)}`)
        .attr({ x: (arms[0][0] + arms[2][1]) / 2, y: CONN_SURFACE_Y - 12 });
      return;
    }

    ctx.flow.show();
    const state = computeFlow(p.flowSpeed, p.widthRatio);
    const wideTop = PIPE_TOP - state.wideHeadMm * HEAD_PX_PER_MM;
    const narrowTop = NARROW_TOP - state.narrowHeadMm * HEAD_PX_PER_MM;

    ctx.flowStandOutlines[0].attr({
      x: WIDE_TUBE_X - 8,
      y: wideTop - 16,
      width: 16,
      height: PIPE_TOP - (wideTop - 16),
    });
    ctx.flowStandOutlines[1].attr({
      x: NARROW_TUBE_X - 8,
      y: narrowTop - 16,
      width: 16,
      height: NARROW_TOP - (narrowTop - 16),
    });
    ctx.flowStandLiquids[0].attr({
      x: WIDE_TUBE_X - 6,
      y: wideTop,
      width: 12,
      height: PIPE_TOP - wideTop,
      fill: rgba(color, 0.6),
    });
    ctx.flowStandLiquids[1].attr({
      x: NARROW_TUBE_X - 6,
      y: narrowTop,
      width: 12,
      height: NARROW_TOP - narrowTop,
      fill: rgba(color, 0.6),
    });

    ctx.flowHeadLines[0].plot(WIDE_TUBE_X - 46, wideTop, WIDE_TUBE_X + 46, wideTop);
    ctx.flowHeadLines[1].plot(NARROW_TUBE_X - 46, narrowTop, NARROW_TUBE_X + 46, narrowTop);
    ctx.flowHeadLabels[0]
      .text(fmtMm(state.wideHeadMm))
      .attr({ x: WIDE_TUBE_X - 54, y: wideTop, 'text-anchor': 'end' });
    ctx.flowHeadLabels[1]
      .text(fmtMm(state.narrowHeadMm))
      .attr({ x: NARROW_TUBE_X + 54, y: narrowTop, 'text-anchor': 'start' });

    ctx.flowSpeedLabels[0]
      .text(`粗管 v = ${state.wideSpeed.toFixed(2)} m/s`)
      .attr({ x: PIPE_LEFT + 12, y: PIPE_BOTTOM + 24, 'text-anchor': 'start' });
    ctx.flowSpeedLabels[1]
      .text(`细管 v = ${state.narrowSpeed.toFixed(2)} m/s`)
      .attr({ x: NARROW_LEFT + 4, y: PIPE_BOTTOM + 24, 'text-anchor': 'start' });

    const wideArrowLen = clamp(12 + state.wideSpeed * 16, 12, 34);
    const narrowArrowLen = clamp(12 + state.narrowSpeed * 12, 12, 42);
    const wideYs = [PIPE_TOP + 14, PIPE_TOP + 24];
    const narrowYs = [NARROW_TOP + 6, NARROW_TOP + 11];
    ctx.flowArrows[0].forEach((line, index) => {
      const x = PIPE_LEFT + 20 + index * 44;
      line.plot(x, wideYs[index % wideYs.length], x + wideArrowLen, wideYs[index % wideYs.length]);
      ctx.flowArrowHeads[0][index].plot(
        headPoints(
          [x + wideArrowLen, wideYs[index % wideYs.length]],
          [x, wideYs[index % wideYs.length]],
        ),
      );
    });
    ctx.flowArrows[1].forEach((line, index) => {
      const x = index === 0 ? NARROW_LEFT + 4 : NARROW_RIGHT - 6 - narrowArrowLen;
      line.plot(
        x,
        narrowYs[index % narrowYs.length],
        x + narrowArrowLen,
        narrowYs[index % narrowYs.length],
      );
      ctx.flowArrowHeads[1][index].plot(
        headPoints(
          [x + narrowArrowLen, narrowYs[index % narrowYs.length]],
          [x, narrowYs[index % narrowYs.length]],
        ),
      );
    });
  }, []);

  useSVGScene(svgRef, (s) => {
    s.rect(WIDTH, HEIGHT).attr({ fill: rgba(palette.canvasBg, 0.6) });

    const torr = s.group();
    const conn = s.group();
    const flow = s.group();

    // —— 托里拆利 ——
    torr
      .rect(DISH.w, DISH.h)
      .attr({ x: DISH.x, y: DISH.y, rx: 4 })
      .fill(rgba(palette.canvasBg, 0.9))
      .stroke({ color: palette.objectStroke, width: 2 });
    const torrDishLiquid = torr.rect(0, 0).attr({ x: DISH.x + 3, y: DISH.y + 2 });
    const torrTube = torr
      .polygon('0,0 0,0 0,0 0,0')
      .fill(rgba(palette.canvasBg, 0.85))
      .stroke({ color: palette.objectStroke, width: 2 });
    const torrLiquid = torr.polygon('0,0 0,0 0,0 0,0').fill(rgba(palette.water, 0.6));
    const torrTopLine = torr
      .line(0, 0, 0, 0)
      .stroke({ color: palette.reference, width: 1.5, dasharray: '5,4' });
    const torrHeight = torr
      .text('')
      .attr({
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);
    const torrNote = torr
      .text('')
      .attr({ 'dominant-baseline': 'middle', 'font-size': '11px' })
      .fill(palette.canvasText);
    torr
      .text('水银槽')
      .attr({
        x: DISH.x + DISH.w / 2,
        y: DISH.y + DISH.h + 18,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);
    torr
      .text('倒立的玻璃管，上端封闭')
      .attr({
        x: 458,
        y: 152,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    // —— 连通器 ——
    const connArms = [0, 1, 2].map(() =>
      conn.polygon('0,0 0,0 0,0 0,0').fill('none').stroke({ color: palette.objectStroke, width: 2 }),
    ) as [Polygon, Polygon, Polygon];
    const connLiquids = [0, 1, 2].map(() => conn.rect(0, 0)) as [Rect, Rect, Rect];
    const connChannel = conn.rect(0, 0).attr({ rx: 2 });
    const connChannelLine = conn
      .line(0, 0, 0, 0)
      .stroke({ color: palette.objectStroke, width: 2 });
    const connLevelLine = conn
      .line(0, 0, 0, 0)
      .stroke({ color: palette.reference, width: 1.5, dasharray: '5,4' });
    const connLevelLabel = conn
      .text('')
      .attr({
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);
    const connArmLabels = [0, 1, 2].map(() =>
      conn
        .text('')
        .attr({
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText),
    ) as [Text, Text, Text];
    connArmLabels[0].text('左臂');
    connArmLabels[1].text('中臂');
    connArmLabels[2].text('右臂');

    // —— 流速与压强 ——
    const flowPipe = flow
      .polygon(
        `${PIPE_LEFT},${PIPE_TOP} ${NARROW_LEFT},${PIPE_TOP} ${NARROW_LEFT},${NARROW_TOP} ${NARROW_RIGHT},${NARROW_TOP} ${NARROW_RIGHT},${PIPE_TOP} ${PIPE_RIGHT},${PIPE_TOP} ${PIPE_RIGHT},${PIPE_BOTTOM} ${NARROW_RIGHT},${PIPE_BOTTOM} ${NARROW_RIGHT},${NARROW_BOTTOM} ${NARROW_LEFT},${NARROW_BOTTOM} ${NARROW_LEFT},${PIPE_BOTTOM} ${PIPE_LEFT},${PIPE_BOTTOM}`,
      )
      .fill(rgba(palette.water, 0.28))
      .stroke({ color: palette.objectStroke, width: 2 });
    const flowStandOutlines = [0, 1].map(() =>
      flow
        .rect(0, 0)
        .fill(rgba(palette.canvasBg, 0.9))
        .stroke({ color: palette.objectStroke, width: 2 }),
    ) as [Rect, Rect];
    const flowStandLiquids = [0, 1].map(() => flow.rect(0, 0)) as [Rect, Rect];
    const flowHeadLines = [0, 1].map(() =>
      flow.line(0, 0, 0, 0).stroke({ color: palette.reference, width: 1.5, dasharray: '5,4' }),
    ) as [Line, Line];
    const flowHeadLabels = [0, 1].map(() =>
      flow
        .text('')
        .attr({
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText),
    ) as [Text, Text];
    const flowSpeedLabels = [0, 1].map(() =>
      flow
        .text('')
        .attr({ 'dominant-baseline': 'middle', 'font-size': '12px', 'font-weight': 'bold' })
        .fill(palette.forceApplied),
    ) as [Text, Text];
    const flowArrows = [0, 1].map(() =>
      [0, 1].map(() =>
        flow.line(0, 0, 0, 0).stroke({ color: palette.forceApplied, width: 2, linecap: 'round' }),
      ),
    ) as [Line[], Line[]];
    const flowArrowHeads = [0, 1].map(() =>
      [0, 1].map(() => flow.polygon('0,0 0,0 0,0').fill(palette.forceApplied)),
    ) as [Polygon[], Polygon[]];
    flow
      .text('侧壁开孔接细管，液柱高度反映该处压强')
      .attr({
        x: PIPE_LEFT,
        y: 396,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    snapRef.current = {
      torr,
      torrDishLiquid,
      torrTube,
      torrLiquid,
      torrTopLine,
      torrHeight,
      torrNote,
      conn,
      connArms,
      connLiquids,
      connChannel,
      connChannelLine,
      connLevelLine,
      connLevelLabel,
      connArmLabels,
      flow,
      flowPipe,
      flowStandOutlines,
      flowStandLiquids,
      flowHeadLines,
      flowHeadLabels,
      flowSpeedLabels,
      flowArrows,
      flowArrowHeads,
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<ApParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const torricelli = computeTorricelli(params.liquid, params.tiltDeg);
  const connected = computeConnected(params.liquid);
  const flowState = computeFlow(params.flowSpeed, params.widthRatio);

  let kpiItems: KpiItem[];
  if (params.scene === 'torricelli') {
    kpiItems = [
      {
        label: '液柱竖直高度',
        value: fmtMm(torricelli.columnMm),
        color: palette.water,
        hint: '大气压托住的高度',
      },
      { label: '管内液柱长度', value: fmtMm(torricelli.tubeLengthMm), color: palette.reference },
      { label: '大气压', value: `${torricelli.pressureKPa.toFixed(1)} kPa`, color: palette.forceApplied },
      { label: '液体密度', value: `${AP_LIQUIDS[params.liquid].density} kg/m³` },
    ];
  } else if (params.scene === 'connected') {
    kpiItems = [
      { label: '液面高度', value: fmtMm(connected.levelMm), color: palette.water },
      { label: '底部压强', value: `${connected.bottomKPa.toFixed(2)} kPa`, color: palette.forceApplied },
      { label: '液体密度', value: `${connected.density} kg/m³` },
      { label: '各臂液面', value: '等高', color: palette.statusActive },
    ];
  } else {
    kpiItems = [
      { label: '粗管流速', value: `${flowState.wideSpeed.toFixed(2)} m/s`, color: palette.reference },
      { label: '细管流速', value: `${flowState.narrowSpeed.toFixed(2)} m/s`, color: palette.statusActive },
      { label: '粗管压强', value: `${flowState.wideKPa.toFixed(2)} kPa`, color: palette.water },
      { label: '细管压强', value: `${flowState.narrowKPa.toFixed(2)} kPa`, color: palette.forceApplied },
      { label: '压强差', value: `${flowState.deltaKPa.toFixed(2)} kPa` },
    ];
  }

  const caption =
    params.scene === 'torricelli'
      ? '液柱竖直高度由大气压决定，倾斜只改变管内长度'
      : params.scene === 'connected'
        ? '同种液体静止时，各臂液面总在同一高度'
        : '管子越细流速越大，侧壁压强越小';

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="大气压托住液柱" variant="slate">
            玻璃管内液体上方是真空，管外液面受大气压作用。液柱不下落，说明大气压恰好托住了这段液柱，
            所以量出液柱高度就能换算出大气压的大小。
          </PrincipleCard>
          <PrincipleCard title="为什么用水银而不是水" variant="slate">
            水银密度约为水的 13.6 倍，托住同样大气压只需要约 0.76 m 的液柱；换成水就要 10 m 以上，
            一根玻璃管根本装不下。密度越大，所需液柱越短。
          </PrincipleCard>
          <PrincipleCard title="倾斜玻璃管高度不变" variant="slate">
            倾斜后管内液柱变长，但它的竖直高度始终不变。决定压强大小的正是竖直高度，
            所以倾斜不会改变大气压的测量结果。
          </PrincipleCard>
          <PrincipleCard title="连通器液面等高" variant="slate">
            几个底部相通的容器装同种液体，静止时各容器液面必在同一水平面上，与容器形状、粗细无关。
            船闸、水壶、水位计都利用了这一规律。
          </PrincipleCard>
          <PrincipleCard title="流速越大压强越小" variant="slate">
            管子变细处流速变大，侧壁压强随之变小。演示中细管上的液柱明显低于粗管，
            这就是飞机机翼、喷雾器等装置的基本原理。
          </PrincipleCard>
        </>
      }
      reference={
        <>760 mm 水银柱 ｜ 连通器液面等高 ｜ 细管流速大压强小（可切换三种场景、倾斜玻璃管与管径比）</>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {caption}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={
            params.scene === 'torricelli'
              ? [
                  { label: AP_LIQUIDS[params.liquid].label, color: liquidColor(params.liquid) },
                  { label: '液柱顶端基准', color: palette.reference },
                ]
              : params.scene === 'connected'
                ? [
                    { label: '液体', color: liquidColor(params.liquid) },
                    { label: '等高参考线', color: palette.reference },
                  ]
                : [
                    { label: '粗管（流速小、压强大）', color: palette.water },
                    { label: '细管（流速大、压强小）', color: palette.forceApplied },
                  ]
          }
          note={
            params.scene === 'torricelli'
              ? '画布对液柱高度做了压缩，读数以毫米标注为准'
              : params.scene === 'connected'
                ? '改变容器形状与粗细，液面高度不变'
                : '细管液柱低于粗管液柱'
          }
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动倾角与管径比滑块</span>，观察水银柱高度、流速对压强读数的影响。
          </OperationHint>
          <h3 className="text-lg font-semibold">场景</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['torricelli', 'connected', 'flow'] as ApScene[]).map((scene) => (
              <Button
                key={scene}
                variant={params.scene === scene ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ scene })}
              >
                {SCENE_LABELS[scene]}
              </Button>
            ))}
          </div>

          {params.scene === 'torricelli' && (
            <>
              <div className="space-y-1">
                <span className="text-sm font-medium">管内液体</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['mercury', 'water'] as ApLiquid[]).map((liquid) => (
                    <Button
                      key={liquid}
                      variant={params.liquid === liquid ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ liquid })}
                    >
                      {AP_LIQUIDS[liquid].label}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{AP_LIQUIDS[params.liquid].note}</p>
              </div>
              <ParamSlider
                label="玻璃管倾角"
                value={params.tiltDeg}
                min={TILT_MIN}
                max={TILT_MAX}
                step={5}
                onValueChange={(v) => update({ tiltDeg: v })}
                formatValue={(v) => `${v}°`}
                helper={
                  <p className="text-xs text-muted-foreground">
                    管内长度 {fmtMm(torricelli.tubeLengthMm)}，竖直高度仍是 {fmtMm(torricelli.columnMm)}
                  </p>
                }
              />
            </>
          )}

          {params.scene === 'connected' && (
            <>
              <div className="space-y-1">
                <span className="text-sm font-medium">左臂形状</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['even', 'wideLeft', 'narrowLeft'] as ApShape[]).map((shape) => (
                    <Button
                      key={shape}
                      variant={params.shape === shape ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ shape })}
                    >
                      {SHAPE_LABELS[shape]}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  改变粗细与形状后，三臂液面仍停在同一水平高度
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-sm font-medium">液体</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['water', 'mercury'] as ApLiquid[]).map((liquid) => (
                    <Button
                      key={liquid}
                      variant={params.liquid === liquid ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ liquid })}
                    >
                      {AP_LIQUIDS[liquid].label}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}

          {params.scene === 'flow' && (
            <>
              <ParamSlider
                label="细管与粗管管径比"
                value={params.widthRatio}
                min={WIDTH_RATIO_MIN}
                max={WIDTH_RATIO_MAX}
                step={0.05}
                onValueChange={(v) => update({ widthRatio: v })}
                formatValue={(v) => v.toFixed(2)}
                helper={
                  <p className="text-xs text-muted-foreground">
                    管径比越小，细管流速越大，液柱越低
                  </p>
                }
              />
              <ParamSlider
                label="粗管流速"
                value={params.flowSpeed}
                min={FLOW_SPEED_MIN}
                max={FLOW_SPEED_MAX}
                step={0.05}
                onValueChange={(v) => update({ flowSpeed: v })}
                formatValue={(v) => `${v.toFixed(2)} m/s`}
              />
            </>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {AP_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => setParams(preset.params)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setParams(AP_PRESETS[0].params)}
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

export default AtmosphericPressure;