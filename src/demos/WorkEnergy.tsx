import { useCallback, useEffect, useRef, useState } from 'react';
import type { G as SVGGroup, Line, Path, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  DIRECTION_LABELS,
  DISTANCE_MAX,
  DISTANCE_MIN,
  DISTANCE_STEP,
  EFFICIENCY_TOTAL_WORK_MAX,
  FORCE_MAX,
  FORCE_MIN,
  FORCE_STEP,
  FRICTION_MAX,
  FRICTION_MIN,
  FRICTION_STEP,
  G,
  HEIGHT_MAX,
  HEIGHT_MIN,
  HEIGHT_STEP,
  INCLINE_DEG,
  INCLINE_MAX,
  INCLINE_MIN,
  INCLINE_STEP,
  MASS_MAX,
  MASS_MIN,
  MASS_STEP,
  MODE_LABELS,
  POWER_MAX,
  TIME_MAX,
  TIME_MIN,
  TIME_STEP,
  WORK_ENERGY_DEFAULT_PARAMS,
  WORK_ENERGY_PRESETS,
  WORK_MAX,
  computeEfficiency,
  computeEnergy,
  computeWork,
  type ForceDirection,
  type WorkEnergyMode,
  type WorkEnergyParams,
} from '@/lib/physics/workEnergy';

const SLUG = 'work-energy';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const GROUND_Y = 420;
const GROUND_LEFT = 70;
const GROUND_RIGHT = 430;

const BOX_W = 70;
const BOX_H = 52;
const BOX_START_CX = 150;
const TRAVEL_MAX = 230;

const BASE_X = 90;
const RUN_MAX = 300;
const RISE_MAX = RUN_MAX * Math.tan((INCLINE_DEG * Math.PI) / 180);
const OBJ_W = 56;
const OBJ_H = 38;

const PANEL_LEFT = 500;
const BAR_MAX_WIDTH = 220;
const BAR_HEIGHT = 26;

const WORK_BAR_ROWS = [136, 206];
const ENERGY_BAR_ROWS = [140, 190];
const EFF_BAR_ROWS = [126, 172, 218, 264];
const VALUE_X = PANEL_LEFT + BAR_MAX_WIDTH + 8;

const EFF_BASE_X = 90;
const EFF_LEN_PX = 320;
const EFF_OBJ_T = 0.35;

const RAD = (INCLINE_DEG * Math.PI) / 180;
const COS = Math.cos(RAD);
const SIN = Math.sin(RAD);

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

function rotatedRect(cx: number, cy: number, w: number, h: number, angleRad: number): string {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const corners: [number, number][] = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ];
  return corners
    .map(([lx, ly]) => `${(cx + lx * c - ly * s).toFixed(2)},${(cy + lx * s + ly * c).toFixed(2)}`)
    .join(' ');
}

const fmtJ = (v: number) => `${Math.round(v)} J`;
const fmtW = (v: number) => `${Math.round(v)} W`;
const fmtPct = (v: number) => `${(v * 100).toFixed(1)}%`;

interface BarRefs {
  rect: Rect;
  value: Text;
}

interface WorkRefs {
  group: SVGGroup;
  box: Rect;
  boxLabel: Text;
  forceLine: Line;
  forceHead: Polygon;
  forceLabel: Text;
  measure: Path;
  measureLabel: Text;
  bars: BarRefs[];
  callout: Text;
}

interface EnergyRefs {
  group: SVGGroup;
  object: Polygon;
  gravityLine: Line;
  gravityHead: Polygon;
  gravityLabel: Text;
  frictionLine: Line;
  frictionHead: Polygon;
  frictionLabel: Text;
  heightLine: Line;
  heightTicks: Path;
  heightLabel: Text;
  guide: Path;
  kineticBar: Rect;
  internalBar: Rect;
  frame: Line;
  frameLabel: Text;
  note: Text;
}

interface EffRefs {
  group: SVGGroup;
  incline: Line;
  inclineStroke: Line;
  angleLabel: Text;
  object: Polygon;
  pullLine: Line;
  pullHead: Polygon;
  pullLabel: Text;
  gravityLine: Line;
  gravityHead: Polygon;
  gravityLabel: Text;
  frictionLine: Line;
  frictionHead: Polygon;
  frictionLabel: Text;
  heightLine: Path;
  heightLabel: Text;
  bars: BarRefs[];
  note: Text;
}

interface SnapContext {
  work: WorkRefs;
  energy: EnergyRefs;
  eff: EffRefs;
}

const WorkEnergy: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SnapContext | null>(null);
  const paramsRef = useRef<WorkEnergyParams>(WORK_ENERGY_DEFAULT_PARAMS);

  const [params, setParams] = useState<WorkEnergyParams>(WORK_ENERGY_DEFAULT_PARAMS);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const p = paramsRef.current;

    if (p.mode === 'work') {
      ctx.work.group.show();
      ctx.energy.group.hide();
      ctx.eff.group.hide();

      const st = computeWork(p);
      const boxCx = BOX_START_CX + (p.distance / DISTANCE_MAX) * TRAVEL_MAX;
      const boxTop = GROUND_Y - BOX_H;
      const midY = GROUND_Y - BOX_H / 2;

      ctx.work.box.attr({ x: boxCx - BOX_W / 2, y: boxTop, width: BOX_W, height: BOX_H });
      ctx.work.boxLabel.attr({ x: boxCx, y: midY });

      if (p.direction === 'same') {
        const startX = boxCx - BOX_W / 2 - 74;
        const tipX = boxCx - BOX_W / 2 - 4;
        ctx.work.forceLine.plot(startX, midY, tipX, midY);
        ctx.work.forceHead.plot(headPoints([tipX, midY], [startX, midY]));
        ctx.work.forceLabel
          .text(`F = ${p.force} N`)
          .attr({ x: startX, y: midY - 14, 'text-anchor': 'start' });
      } else {
        const startY = boxTop - 74;
        const tipY = boxTop - 4;
        ctx.work.forceLine.plot(boxCx, startY, boxCx, tipY);
        ctx.work.forceHead.plot(headPoints([boxCx, tipY], [boxCx, startY]));
        ctx.work.forceLabel
          .text(`F = ${p.force} N`)
          .attr({ x: boxCx + 12, y: startY + 6, 'text-anchor': 'start' });
      }

      const measureY = GROUND_Y + 26;
      ctx.work.measure.plot(
        `M${BOX_START_CX},${GROUND_Y + 16} L${BOX_START_CX},${measureY} M${BOX_START_CX},${measureY} L${boxCx},${measureY} M${boxCx},${measureY} L${boxCx},${GROUND_Y + 16}`,
      );
      ctx.work.measureLabel
        .text(`s = ${p.distance} m`)
        .attr({ x: clamp(boxCx + 8, BOX_START_CX + 8, 380), y: measureY + 14, 'text-anchor': 'start' });

      const workWidth = clamp((st.work / WORK_MAX) * BAR_MAX_WIDTH, st.work > 0 ? 2 : 0, BAR_MAX_WIDTH);
      const powerWidth = clamp((st.power / POWER_MAX) * BAR_MAX_WIDTH, st.power > 0 ? 2 : 0, BAR_MAX_WIDTH);
      ctx.work.bars[0].rect.attr({ width: workWidth });
      ctx.work.bars[0].value.text(fmtJ(st.work));
      ctx.work.bars[1].rect.attr({ width: powerWidth });
      ctx.work.bars[1].value.text(fmtW(st.power));

      if (st.doesWork) {
        ctx.work.callout.hide();
      } else {
        ctx.work.callout.show();
      }
      return;
    }

    ctx.work.group.hide();

    if (p.mode === 'efficiency') {
      ctx.energy.group.hide();
      ctx.eff.group.show();

      const eff = computeEfficiency(p);
      const rad = (eff.inclineDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const topX = EFF_BASE_X + EFF_LEN_PX * cos;
      const topY = GROUND_Y - EFF_LEN_PX * sin;

      ctx.eff.incline.plot(EFF_BASE_X, GROUND_Y, topX, topY);
      ctx.eff.inclineStroke.plot(EFF_BASE_X, GROUND_Y, topX, topY);
      ctx.eff.angleLabel.text(`${eff.inclineDeg}°`).attr({ x: EFF_BASE_X + 46, y: GROUND_Y - 14 });

      const px = EFF_BASE_X + EFF_LEN_PX * EFF_OBJ_T * cos;
      const py = GROUND_Y - EFF_LEN_PX * EFF_OBJ_T * sin;
      const objCx = px - sin * (OBJ_H / 2);
      const objCy = py - cos * (OBJ_H / 2);
      ctx.eff.object.plot(rotatedRect(objCx, objCy, OBJ_W, OBJ_H, -rad));

      const pullStart = 26;
      const pullLength = 46;
      const pullFromX = objCx + cos * pullStart;
      const pullFromY = objCy - sin * pullStart;
      const pullTipX = objCx + cos * (pullStart + pullLength);
      const pullTipY = objCy - sin * (pullStart + pullLength);
      ctx.eff.pullLine.plot(pullFromX, pullFromY, pullTipX, pullTipY);
      ctx.eff.pullHead.plot(headPoints([pullTipX, pullTipY], [pullFromX, pullFromY]));
      ctx.eff.pullLabel
        .text(`F = ${eff.appliedForce.toFixed(0)} N`)
        .attr({ x: pullTipX + 6, y: pullTipY - 12, 'text-anchor': 'start' });

      const gravityLength = clamp(eff.gravity * 1.1, 18, 58);
      ctx.eff.gravityLine.plot(objCx, objCy, objCx, objCy + gravityLength);
      ctx.eff.gravityHead.plot(headPoints([objCx, objCy + gravityLength], [objCx, objCy]));
      ctx.eff.gravityLabel
        .text(`G = ${eff.gravity.toFixed(0)} N`)
        .attr({ x: objCx + 8, y: objCy + gravityLength - 8, 'text-anchor': 'start' });

      if (eff.frictionForce > 0) {
        const fStart = 24;
        const fLength = clamp(eff.frictionForce * 1.1, 12, 40);
        const fFromX = objCx - cos * fStart;
        const fFromY = objCy + sin * fStart;
        const fTipX = objCx - cos * (fStart + fLength);
        const fTipY = objCy + sin * (fStart + fLength);
        ctx.eff.frictionLine.plot(fFromX, fFromY, fTipX, fTipY);
        ctx.eff.frictionHead.plot(headPoints([fTipX, fTipY], [fFromX, fFromY]));
        ctx.eff.frictionLabel
          .text(`f = ${eff.frictionForce.toFixed(0)} N`)
          .attr({ x: fTipX - 6, y: fTipY + 12, 'text-anchor': 'end' });
        ctx.eff.frictionLine.show();
        ctx.eff.frictionHead.show();
        ctx.eff.frictionLabel.show();
      } else {
        ctx.eff.frictionLine.hide();
        ctx.eff.frictionHead.hide();
        ctx.eff.frictionLabel.hide();
      }

      ctx.eff.heightLine.plot(
        `M${topX},${topY} L${topX},${GROUND_Y} ` +
          `M${topX - 5},${topY} L${topX + 5},${topY} M${topX - 5},${GROUND_Y} L${topX + 5},${GROUND_Y}`,
      );
      ctx.eff.heightLabel
        .text(`h = ${p.height} m`)
        .attr({ x: topX + 8, y: (topY + GROUND_Y) / 2, 'text-anchor': 'start' });

      const values = [
        { ratio: eff.usefulWork / EFFICIENCY_TOTAL_WORK_MAX, text: fmtJ(eff.usefulWork) },
        { ratio: eff.totalWork / EFFICIENCY_TOTAL_WORK_MAX, text: fmtJ(eff.totalWork) },
        { ratio: eff.extraWork / EFFICIENCY_TOTAL_WORK_MAX, text: fmtJ(eff.extraWork) },
        { ratio: eff.efficiency, text: fmtPct(eff.efficiency) },
      ];
      ctx.eff.bars.forEach((bar, index) => {
        bar.rect.attr({ width: clamp(values[index].ratio, 0, 1) * BAR_MAX_WIDTH });
        bar.value.text(values[index].text);
      });

      ctx.eff.note
        .text(
          p.friction === 0
            ? '理想斜面：额外功为零，机械效率 100%'
            : `额外功为克服摩擦做的功：s = ${eff.inclineLength.toFixed(2)} m，η 与物重无关`,
        )
        .attr({ fill: p.friction === 0 ? palette.statusActive : palette.energyInternal });
      return;
    }

    ctx.eff.group.hide();
    ctx.energy.group.show();

    const en = computeEnergy(p);
    const t = p.height / HEIGHT_MAX;
    const anchorX = BASE_X + t * RUN_MAX;
    const anchorY = GROUND_Y - t * RISE_MAX;
    const objCx = anchorX - (OBJ_H / 2) * SIN;
    const objCy = anchorY - (OBJ_H / 2) * COS;

    ctx.energy.object.plot(rotatedRect(objCx, objCy, OBJ_W, OBJ_H, -RAD));

    const gravityLength = clamp(en.gravity * 1.2, 0, 62);
    ctx.energy.gravityLine.plot(objCx, objCy, objCx, objCy + gravityLength);
    ctx.energy.gravityHead.plot(headPoints([objCx, objCy + gravityLength], [objCx, objCy]));
    ctx.energy.gravityLabel
      .text(`G = ${en.gravity} N`)
      .attr({ x: objCx + 8, y: objCy + gravityLength - 8, 'text-anchor': 'start' });

    const friction = p.friction * p.mass * G * COS;
    const frictionLength = clamp(friction * 1.2, 0, 42);
    const frictionEndX = objCx + COS * frictionLength;
    const frictionEndY = objCy - SIN * frictionLength;
    if (p.friction > 0) {
      ctx.energy.frictionLine.plot(objCx, objCy, frictionEndX, frictionEndY);
      ctx.energy.frictionHead.plot(headPoints([frictionEndX, frictionEndY], [objCx, objCy]));
      ctx.energy.frictionLabel
        .text(`f = ${friction.toFixed(0)} N`)
        .attr({ x: frictionEndX + 4, y: frictionEndY - 8, 'text-anchor': 'start' });
      ctx.energy.frictionLine.show();
      ctx.energy.frictionHead.show();
      ctx.energy.frictionLabel.show();
    } else {
      ctx.energy.frictionLine.hide();
      ctx.energy.frictionHead.hide();
      ctx.energy.frictionLabel.hide();
    }

    const markerX = BASE_X - 34;
    ctx.energy.heightLine.plot(markerX, anchorY, markerX, GROUND_Y);
    ctx.energy.heightTicks.plot(
      `M${markerX - 5},${anchorY} L${markerX + 5},${anchorY} M${markerX - 5},${GROUND_Y} L${markerX + 5},${GROUND_Y}`,
    );
    ctx.energy.heightLabel
      .text(`h = ${p.height} m`)
      .attr({ x: markerX - 8, y: (anchorY + GROUND_Y) / 2, 'text-anchor': 'end' });
    ctx.energy.guide.plot(`M${markerX},${anchorY} L${anchorX},${anchorY}`);

    const kineticWidth = en.potential > 0 ? (en.kinetic / en.potential) * BAR_MAX_WIDTH : 0;
    const internalWidth = en.potential > 0 ? (en.internal / en.potential) * BAR_MAX_WIDTH : 0;
    ctx.energy.kineticBar.attr({ width: clamp(kineticWidth, 0, BAR_MAX_WIDTH) });
    ctx.energy.internalBar.attr({ width: clamp(internalWidth, 0, BAR_MAX_WIDTH) });

    ctx.energy.note
      .text(
        en.conserved
          ? `不计摩擦：机械能守恒，底端速度 v = ${en.speed.toFixed(1)} m/s`
          : `摩擦生热：内能增加 ${fmtJ(en.internal)}，底端速度 v = ${en.speed.toFixed(1)} m/s`,
      )
      .attr({ fill: en.conserved ? palette.canvasText : palette.energyInternal });
  }, []);

  useSVGScene(svgRef, (s) => {
    const workGroup = s.group();

    workGroup
      .line(GROUND_LEFT, GROUND_Y, GROUND_RIGHT, GROUND_Y)
      .stroke({ color: palette.objectStroke, width: 4, linecap: 'round' });
    workGroup
      .text('水平地面')
      .attr({
        x: GROUND_RIGHT,
        y: GROUND_Y + 16,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.reference);

    const box = workGroup
      .rect(BOX_W, BOX_H)
      .attr({ x: 0, y: 0, fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2, rx: 3 });
    const boxLabel = workGroup
      .text('箱子')
      .attr({
        x: BOX_START_CX,
        y: GROUND_Y - BOX_H / 2,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill('#ffffff');

    const forceLine = workGroup.line(0, 0, 0, 0).stroke({ color: palette.forceApplied, width: 3 });
    const forceHead = workGroup.polygon('0,0 0,0 0,0').fill(palette.forceApplied);
    const forceLabel = workGroup
      .text('')
      .attr({ 'font-size': '12px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceApplied);

    const measure = workGroup
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
    const measureLabel = workGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.canvasText);

    workGroup
      .text('功与功率')
      .attr({
        x: PANEL_LEFT,
        y: 78,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const workBarSpecs = [
      { label: '功 W', color: palette.energyPotential },
      { label: '功率 P', color: palette.circuitPower },
    ];
    const workBars: BarRefs[] = workBarSpecs.map((spec, index) => {
      const row = WORK_BAR_ROWS[index];
      workGroup
        .text(spec.label)
        .attr({
          x: PANEL_LEFT,
          y: row - 12,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      workGroup
        .line(PANEL_LEFT, row + BAR_HEIGHT, PANEL_LEFT + BAR_MAX_WIDTH, row + BAR_HEIGHT)
        .stroke({ color: palette.reference, width: 1 });
      const rect = workGroup
        .rect(0, BAR_HEIGHT)
        .attr({ x: PANEL_LEFT, y: row, fill: spec.color, rx: 3 });
      const value = workGroup
        .text('')
        .attr({
          x: VALUE_X,
          y: row + BAR_HEIGHT / 2,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      return { rect, value };
    });

    workGroup
      .text('W = F s cosθ')
      .attr({
        x: PANEL_LEFT,
        y: 292,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);
    workGroup
      .text('P = W / t')
      .attr({
        x: PANEL_LEFT,
        y: 314,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    const callout = workGroup
      .text('力与位移垂直，该力不做功')
      .attr({
        x: PANEL_LEFT,
        y: 356,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.statusActive);

    const energyGroup = s.group();

    energyGroup
      .line(GROUND_LEFT, GROUND_Y, GROUND_RIGHT, GROUND_Y)
      .stroke({ color: palette.objectStroke, width: 4, linecap: 'round' });
    energyGroup
      .text('参考面 h = 0')
      .attr({
        x: GROUND_RIGHT,
        y: GROUND_Y + 16,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.reference);

    const inclineTopX = BASE_X + RUN_MAX;
    const inclineTopY = GROUND_Y - RISE_MAX;
    energyGroup
      .line(BASE_X, GROUND_Y, inclineTopX, inclineTopY)
      .stroke({ color: palette.plank, width: 6, linecap: 'round' });
    energyGroup
      .line(BASE_X, GROUND_Y, inclineTopX, inclineTopY)
      .stroke({ color: palette.plankStroke, width: 2, linecap: 'round' });
    energyGroup
      .text(`${INCLINE_DEG}°`)
      .attr({
        x: BASE_X + 54,
        y: GROUND_Y - 14,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const object = energyGroup
      .polygon('0,0 0,0 0,0 0,0')
      .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2 });

    const gravityLine = energyGroup.line(0, 0, 0, 0).stroke({ color: palette.forceGravity, width: 3 });
    const gravityHead = energyGroup.polygon('0,0 0,0 0,0').fill(palette.forceGravity);
    const gravityLabel = energyGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceGravity);

    const frictionLine = energyGroup.line(0, 0, 0, 0).stroke({ color: palette.forceFriction, width: 3 });
    const frictionHead = energyGroup.polygon('0,0 0,0 0,0').fill(palette.forceFriction);
    const frictionLabel = energyGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceFriction);

    const heightLine = energyGroup
      .line(0, 0, 0, 0)
      .stroke({ color: palette.reference, width: 1.5 });
    const heightTicks = energyGroup
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1.5 });
    const heightLabel = energyGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.canvasText);
    const guide = energyGroup
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1, 'stroke-dasharray': '4 3' });

    energyGroup
      .text('能量转化')
      .attr({
        x: PANEL_LEFT,
        y: 78,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const energyBarSpecs = [
      { label: '动能 Ek', color: palette.energyKinetic },
      { label: '内能', color: palette.energyInternal },
    ];
    energyBarSpecs.forEach((spec, index) => {
      const row = ENERGY_BAR_ROWS[index];
      energyGroup
        .text(spec.label)
        .attr({
          x: PANEL_LEFT,
          y: row - 12,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      energyGroup
        .rect(BAR_MAX_WIDTH, BAR_HEIGHT)
        .attr({
          x: PANEL_LEFT,
          y: row,
          fill: rgba(spec.color, 0.12),
          stroke: rgba(spec.color, 0.3),
          'stroke-width': 1,
          rx: 3,
        });
    });

    const kineticBar = energyGroup
      .rect(0, BAR_HEIGHT)
      .attr({ x: PANEL_LEFT, y: ENERGY_BAR_ROWS[0], fill: palette.energyKinetic, rx: 3 });
    const internalBar = energyGroup
      .rect(0, BAR_HEIGHT)
      .attr({ x: PANEL_LEFT, y: ENERGY_BAR_ROWS[1], fill: palette.energyInternal, rx: 3 });

    const frame = energyGroup
      .line(PANEL_LEFT + BAR_MAX_WIDTH, ENERGY_BAR_ROWS[0] - 6, PANEL_LEFT + BAR_MAX_WIDTH, ENERGY_BAR_ROWS[1] + BAR_HEIGHT + 6)
      .stroke({ color: palette.energyPotential, width: 1.5, dasharray: '5,4' });
    const frameLabel = energyGroup
      .text('Ep 满刻度')
      .attr({
        x: PANEL_LEFT + BAR_MAX_WIDTH,
        y: ENERGY_BAR_ROWS[0] - 16,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.energyPotential);

    const note = energyGroup
      .text('')
      .attr({
        x: PANEL_LEFT,
        y: 262,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    energyGroup
      .text('Ek + 内能 = Ep')
      .attr({
        x: PANEL_LEFT,
        y: 296,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    const effGroup = s.group();

    effGroup
      .line(GROUND_LEFT, GROUND_Y, GROUND_RIGHT, GROUND_Y)
      .stroke({ color: palette.objectStroke, width: 4, linecap: 'round' });
    effGroup
      .text('水平地面')
      .attr({
        x: GROUND_RIGHT,
        y: GROUND_Y + 16,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.reference);

    const incline = effGroup.line(0, 0, 0, 0).stroke({ color: palette.plank, width: 7, linecap: 'round' });
    const inclineStroke = effGroup.line(0, 0, 0, 0).stroke({ color: palette.plankStroke, width: 2, linecap: 'round' });
    const angleLabel = effGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.canvasText);

    const effObject = effGroup
      .polygon('0,0 0,0 0,0 0,0')
      .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 2 });

    const pullLine = effGroup.line(0, 0, 0, 0).stroke({ color: palette.forceApplied, width: 3 });
    const pullHead = effGroup.polygon('0,0 0,0 0,0').fill(palette.forceApplied);
    const pullLabel = effGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceApplied);

    const effGravityLine = effGroup.line(0, 0, 0, 0).stroke({ color: palette.forceGravity, width: 3 });
    const effGravityHead = effGroup.polygon('0,0 0,0 0,0').fill(palette.forceGravity);
    const effGravityLabel = effGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceGravity);

    const effFrictionLine = effGroup.line(0, 0, 0, 0).stroke({ color: palette.forceFriction, width: 3 });
    const effFrictionHead = effGroup.polygon('0,0 0,0 0,0').fill(palette.forceFriction);
    const effFrictionLabel = effGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.forceFriction);

    const effHeightLine = effGroup
      .path('M0,0')
      .attr({ fill: 'none', stroke: palette.reference, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
    const effHeightLabel = effGroup
      .text('')
      .attr({ 'font-size': '11px', 'font-weight': 'bold', 'dominant-baseline': 'middle' })
      .fill(palette.canvasText);

    effGroup
      .text('机械效率')
      .attr({
        x: PANEL_LEFT,
        y: 82,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    const effBarSpecs = [
      { label: '有用功 W有', color: palette.energyPotential },
      { label: '总功 W总', color: palette.energyKinetic },
      { label: '额外功 W额', color: palette.energyInternal },
      { label: '机械效率 η', color: palette.statusActive },
    ];
    const effBars: BarRefs[] = effBarSpecs.map((spec, index) => {
      const row = EFF_BAR_ROWS[index];
      effGroup
        .text(spec.label)
        .attr({
          x: PANEL_LEFT,
          y: row - 12,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
        })
        .fill(palette.canvasText);
      effGroup
        .rect(BAR_MAX_WIDTH, BAR_HEIGHT)
        .attr({
          x: PANEL_LEFT,
          y: row,
          fill: rgba(spec.color, 0.12),
          stroke: rgba(spec.color, 0.3),
          'stroke-width': 1,
          rx: 3,
        });
      const rect = effGroup
        .rect(0, BAR_HEIGHT)
        .attr({ x: PANEL_LEFT, y: row, fill: spec.color, rx: 3 });
      const value = effGroup
        .text('')
        .attr({
          x: VALUE_X,
          y: row + BAR_HEIGHT / 2,
          'text-anchor': 'start',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      return { rect, value };
    });

    effGroup
      .text('η = W有 / W总 = G h / (F s)')
      .attr({
        x: PANEL_LEFT,
        y: 322,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);
    effGroup
      .text('W额 = f s（克服摩擦做的功）')
      .attr({
        x: PANEL_LEFT,
        y: 346,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
      })
      .fill(palette.canvasText);

    const effNote = effGroup
      .text('')
      .attr({
        x: PANEL_LEFT,
        y: 386,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.canvasText);

    snapRef.current = {
      work: { group: workGroup, box, boxLabel, forceLine, forceHead, forceLabel, measure, measureLabel, bars: workBars, callout },
      energy: {
        group: energyGroup,
        object,
        gravityLine,
        gravityHead,
        gravityLabel,
        frictionLine,
        frictionHead,
        frictionLabel,
        heightLine,
        heightTicks,
        heightLabel,
        guide,
        kineticBar,
        internalBar,
        frame,
        frameLabel,
        note,
      },
      eff: {
        group: effGroup,
        incline,
        inclineStroke,
        angleLabel,
        object: effObject,
        pullLine,
        pullHead,
        pullLabel,
        gravityLine: effGravityLine,
        gravityHead: effGravityHead,
        gravityLabel: effGravityLabel,
        frictionLine: effFrictionLine,
        frictionHead: effFrictionHead,
        frictionLabel: effFrictionLabel,
        heightLine: effHeightLine,
        heightLabel: effHeightLabel,
        bars: effBars,
        note: effNote,
      },
    };

    draw();
  });

  useEffect(() => {
    paramsRef.current = params;
    draw();
  }, [params, draw]);

  const update = (patch: Partial<WorkEnergyParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const workState = computeWork(params);
  const energyState = computeEnergy(params);
  const effState = computeEfficiency(params);

  const kpiItems: KpiItem[] =
    params.mode === 'work'
      ? [
          { label: '推力 F', value: `${params.force} N`, color: palette.forceApplied },
          { label: '位移 s', value: `${params.distance} m` },
          { label: '时间 t', value: `${params.time} s` },
          { label: '功 W', value: fmtJ(workState.work), color: palette.energyPotential, hint: 'W = F s cosθ' },
          { label: '功率 P', value: fmtW(workState.power), color: palette.circuitPower, hint: 'P = W / t' },
        ]
      : params.mode === 'energy'
        ? [
            { label: '质量 m', value: `${params.mass} kg` },
            { label: '高度 h', value: `${params.height} m` },
            { label: '重力势能 Ep', value: fmtJ(energyState.potential), color: palette.energyPotential, hint: 'Ep = mgh' },
            { label: '动能 Ek', value: fmtJ(energyState.kinetic), color: palette.energyKinetic },
            { label: '内能', value: fmtJ(energyState.internal), color: palette.energyInternal },
          ]
        : [
            { label: '斜面长 s', value: `${effState.inclineLength.toFixed(2)} m`, hint: 's = h / sinθ' },
            { label: '有用功 W有', value: fmtJ(effState.usefulWork), color: palette.energyPotential, hint: 'W有 = G h' },
            { label: '总功 W总', value: fmtJ(effState.totalWork), color: palette.energyKinetic, hint: 'W总 = F s' },
            { label: '额外功 W额', value: fmtJ(effState.extraWork), color: palette.energyInternal, hint: 'W额 = f s' },
            {
              label: '机械效率 η',
              value: fmtPct(effState.efficiency),
              color: palette.statusActive,
              hint: 'η = W有 / W总',
            },
          ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="做功两要素" variant="slate">
            功等于力与物体在力的方向上移动距离的乘积 W = Fs。有力无位移、有位移无力、力与位移垂直，三种情况都不做功。
          </PrincipleCard>
          <PrincipleCard title="功率" variant="slate">
            功率表示做功快慢，P = W/t。做同样的功，用时越短功率越大；功率单位是瓦特（W）。
          </PrincipleCard>
          <PrincipleCard title="动能与重力势能" variant="slate">
            动能 Ek = ½mv²，质量越大、速度越大动能越大；重力势能 Ep = mgh，与质量和高度成正比，大小取决于所选参考面。
          </PrincipleCard>
          <PrincipleCard title="机械能守恒与摩擦损失" variant="slate">
            不计摩擦时，下滑过程中重力势能全部转化为动能，机械能总量不变；有摩擦时，减少的机械能等于克服摩擦做的功，转化为内能。
          </PrincipleCard>
          {params.mode === 'efficiency' && (
            <PrincipleCard title="斜面机械效率" variant="slate">
              有用功是把物体提升高度 h 做的功 W有 = Gh，总功是沿斜面拉力做的功 W总 = Fs，
              两者之差就是克服摩擦做的额外功 W额 = fs，机械效率 η = W有/W总。倾角越大、接触面越光滑，额外功越少、效率越高；
              效率只由倾角与摩擦因数决定，与物重无关。
            </PrincipleCard>
          )}
        </>
      }
      reference={
        <>
          力与位移同向才做功 ｜ 不计摩擦时机械能守恒 ｜ 斜面越陡越光滑机械效率越高（切换场景或调节摩擦因数，观察功与效率变化）
        </>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            {params.mode === 'work'
              ? '做功 W = F s cosθ'
              : params.mode === 'energy'
                ? '机械能 Ep = mgh → Ek + 内能'
                : '斜面效率 η = W有 / W总 = Gh / (Fs)'}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={
            params.mode === 'work'
              ? [
                  { label: '推力 F', color: palette.forceApplied },
                  { label: '功 W', color: palette.energyPotential },
                  { label: '功率 P', color: palette.circuitPower },
                ]
              : params.mode === 'energy'
                ? [
                    { label: '重力 G', color: palette.forceGravity },
                    { label: '摩擦力 f', color: palette.forceFriction },
                    { label: '动能 Ek', color: palette.energyKinetic },
                    { label: '内能', color: palette.energyInternal },
                    { label: '重力势能 Ep', color: palette.energyPotential },
                  ]
                : [
                    { label: '拉力 F', color: palette.forceApplied },
                    { label: '重力 G', color: palette.forceGravity },
                    { label: '摩擦力 f', color: palette.forceFriction },
                    { label: '有用功 W有', color: palette.energyPotential },
                    { label: '额外功 W额', color: palette.energyInternal },
                  ]
          }
          note={
            params.mode === 'work'
              ? '力与位移垂直时不做功'
              : params.mode === 'energy'
                ? '能量条以 Ep 为满刻度'
                : 'μ = 0 时额外功为零，效率 100%'
          }
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动推力、位移与时间滑块</span>，切换场景，观察做功大小与能量转化。
          </OperationHint>
          <h3 className="text-lg font-semibold">场景</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['work', 'energy', 'efficiency'] as WorkEnergyMode[]).map((mode) => (
              <Button
                key={mode}
                variant={params.mode === mode ? 'default' : 'outline'}
                size="sm"
                onClick={() => update({ mode })}
              >
                {MODE_LABELS[mode]}
              </Button>
            ))}
          </div>

          {params.mode === 'work' ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-sm font-medium">施力方向</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['same', 'perpendicular'] as ForceDirection[]).map((direction) => (
                    <Button
                      key={direction}
                      variant={params.direction === direction ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ direction })}
                    >
                      {DIRECTION_LABELS[direction]}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {params.direction === 'same' ? 'W = F s，力全部用于做功' : 'W = 0，该力不做功'}
                </p>
              </div>
              <ParamSlider
                label="推力 F"
                value={params.force}
                min={FORCE_MIN}
                max={FORCE_MAX}
                step={FORCE_STEP}
                onValueChange={(v) => update({ force: v })}
                formatValue={(v) => `${v} N`}
              />
              <ParamSlider
                label="位移 s"
                value={params.distance}
                min={DISTANCE_MIN}
                max={DISTANCE_MAX}
                step={DISTANCE_STEP}
                onValueChange={(v) => update({ distance: v })}
                formatValue={(v) => `${v} m`}
              />
              <ParamSlider
                label="时间 t"
                value={params.time}
                min={TIME_MIN}
                max={TIME_MAX}
                step={TIME_STEP}
                onValueChange={(v) => update({ time: v })}
                formatValue={(v) => `${v} s`}
              />
            </div>
          ) : params.mode === 'energy' ? (
            <div className="space-y-3">
              <ParamSlider
                label="质量 m"
                value={params.mass}
                min={MASS_MIN}
                max={MASS_MAX}
                step={MASS_STEP}
                onValueChange={(v) => update({ mass: v })}
                formatValue={(v) => `${v.toFixed(1)} kg`}
              />
              <ParamSlider
                label="高度 h"
                value={params.height}
                min={HEIGHT_MIN}
                max={HEIGHT_MAX}
                step={HEIGHT_STEP}
                onValueChange={(v) => update({ height: v })}
                formatValue={(v) => `${v.toFixed(1)} m`}
              />
              <ParamSlider
                label="摩擦因数 μ"
                value={params.friction}
                min={FRICTION_MIN}
                max={FRICTION_MAX}
                step={FRICTION_STEP}
                onValueChange={(v) => update({ friction: Number(v.toFixed(1)) })}
                formatValue={(v) => v.toFixed(1)}
                helper={
                  <p className="text-xs text-muted-foreground">
                    {params.friction === 0 ? 'μ = 0 时机械能守恒' : 'μ > 0 时机械能减少量等于克服摩擦做的功'}
                  </p>
                }
              />
            </div>
          ) : (
            <div className="space-y-3">
              <ParamSlider
                label="质量 m"
                value={params.mass}
                min={MASS_MIN}
                max={MASS_MAX}
                step={MASS_STEP}
                onValueChange={(v) => update({ mass: v })}
                formatValue={(v) => `${v.toFixed(1)} kg`}
                helper={
                  <p className="text-xs text-muted-foreground">
                    η = 1/(1 + μcotθ)，改变物重时效率不变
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
              <ParamSlider
                label="斜面倾角 θ"
                value={params.incline}
                min={INCLINE_MIN}
                max={INCLINE_MAX}
                step={INCLINE_STEP}
                onValueChange={(v) => update({ incline: v })}
                formatValue={(v) => `${v}°`}
                helper={
                  <p className="text-xs text-muted-foreground">倾角越大，斜面越短、摩擦力越小，效率越高</p>
                }
              />
              <ParamSlider
                label="摩擦因数 μ"
                value={params.friction}
                min={FRICTION_MIN}
                max={FRICTION_MAX}
                step={FRICTION_STEP}
                onValueChange={(v) => update({ friction: Number(v.toFixed(1)) })}
                formatValue={(v) => v.toFixed(1)}
                helper={
                  <p className="text-xs text-muted-foreground">
                    {params.friction === 0 ? '理想斜面：额外功为零，机械效率 100%' : 'μ > 0 时额外功等于克服摩擦做的功'}
                  </p>
                }
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {WORK_ENERGY_PRESETS.map((preset) => (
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
              onClick={() => setParams(WORK_ENERGY_DEFAULT_PARAMS)}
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

export default WorkEnergy;