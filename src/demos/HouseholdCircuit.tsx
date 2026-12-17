import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { G, Line, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
  ALL_ON_APPLIANCES,
  BREAKER_RATED_CURRENT,
  BREAKER_RATED_POWER,
  DEFAULT_HOUSEHOLD_INPUT,
  HOUSEHOLD_APPLIANCES,
  MAINS_VOLTAGE,
  SCENARIO_LABELS,
  WIRING_LABELS,
  formatHouseholdCurrent,
  formatHouseholdPower,
  solveHousehold,
  type HouseholdInput,
  type HouseholdScenario,
  type WiringMode,
} from '@/lib/physics/household';

const SLUG = 'household-circuit';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const RAIL_X0 = 50;
const RAIL_X1 = 748;
const LIVE_Y = 96;
const NEUTRAL_Y = 444;

const DEVICE_Y = LIVE_Y;
const METER_X = 150;
const MAIN_SWITCH_X = 232;
const BREAKER_X = 312;
const RCD_X = 380;

const BRANCH_X = [500, 568, 636, 704];
const SWITCH_TOP_Y = 166;
const SWITCH_BOTTOM_Y = 194;
const APPLIANCE_Y = 262;
const APPLIANCE_W = 60;
const APPLIANCE_H = 46;
const ARROW_Y = 360;

const SHORT_X = 442;

const PERSON_X = 445;
const PERSON_TOP_Y = 300;
const PERSON_FOOT_Y = 390;
const HAND_LEFT_X = 425;
const HAND_RIGHT_X = 465;
const HAND_Y = 340;

const SCENARIOS: HouseholdScenario[] = [
  'normal',
  'overload',
  'short',
  'leak',
  'touchSingle',
  'touchDouble',
];

const WIRINGS: WiringMode[] = ['correct', 'switchOnNeutral', 'reversedSocket'];

interface SceneRefs {
  breakerBox: Rect;
  breakerText: Text;
  rcdBox: Rect;
  rcdText: Text;
  branchUp: Line[];
  branchDown: Line[];
  branchBottom: Line[];
  levers: Line[];
  arrows: Polygon[];
  applianceBoxes: Rect[];
  applianceLabels: Text[];
  socketLeft: Text;
  socketRight: Text;
  person: G;
  touchLive: Line;
  touchNeutral: Line;
  bodyGround: Line;
  bodyGroundGlyph: G;
  shortGroup: G;
  leakGroup: G;
}

const HouseholdCircuit: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneRefs | null>(null);

  const [input, setInput] = useState<HouseholdInput>({
    ...DEFAULT_HOUSEHOLD_INPUT,
    appliances: { ...DEFAULT_HOUSEHOLD_INPUT.appliances },
  });
  const inputRef = useRef<HouseholdInput>(input);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;
    const current = inputRef.current;
    const solution = solveHousehold(current);

    ctx.breakerBox.attr({
      stroke: solution.breakerClosed ? palette.circuitGround : palette.circuitHeat,
      fill: solution.breakerClosed ? palette.canvasBg : rgba(palette.circuitHeat, 0.12),
    });
    ctx.breakerText
      .text(solution.breakerClosed ? '闭合' : '断开')
      .fill(solution.breakerClosed ? palette.circuitGround : palette.circuitHeat);

    ctx.rcdBox.attr({
      stroke: solution.leakProtectorClosed ? palette.circuitGround : palette.circuitHeat,
      fill: solution.leakProtectorClosed ? palette.canvasBg : rgba(palette.circuitHeat, 0.12),
    });
    ctx.rcdText
      .text(solution.leakProtectorClosed ? '待命' : '动作')
      .fill(solution.leakProtectorClosed ? palette.circuitGround : palette.circuitHeat);

    HOUSEHOLD_APPLIANCES.forEach((item, index) => {
      const x = BRANCH_X[index];
      const on = Boolean(current.appliances[item.id]);
      const powered = solution.powered && on;
      const branchCurrent = on && current.scenario !== 'short' ? item.power / MAINS_VOLTAGE : 0;

      const liveColor = solution.powered ? palette.lineLive : palette.reference;
      const neutralColor = solution.powered ? palette.lineNeutral : palette.reference;
      ctx.branchUp[index].stroke({ color: liveColor, width: 3 });
      ctx.branchDown[index].stroke({ color: solution.powered ? palette.circuitWire : palette.reference, width: 3 });
      ctx.branchBottom[index].stroke({ color: neutralColor, width: 3 });

      if (on) {
        ctx.levers[index].attr({ x2: x, y2: SWITCH_BOTTOM_Y });
      } else {
        ctx.levers[index].attr({ x2: x + 14, y2: SWITCH_BOTTOM_Y - 10 });
      }

      const width = powered ? Math.min(24, 10 + branchCurrent * 2.2) : 0;
      if (width > 0) {
        const h = width * 0.75;
        ctx.arrows[index]
          .plot([
            [x - width / 2, ARROW_Y],
            [x + width / 2, ARROW_Y],
            [x, ARROW_Y + h],
          ])
          .show();
      } else {
        ctx.arrows[index].hide();
      }

      ctx.applianceBoxes[index].attr({
        stroke: solution.liveShell ? palette.circuitHeat : palette.circuitResistor,
      });
      ctx.applianceLabels[index].attr({ opacity: on ? 1 : 0.45 });
    });

    if (current.wiring === 'reversedSocket') {
      ctx.socketLeft.text('火').fill(palette.lineLive);
      ctx.socketRight.text('零').fill(palette.lineNeutral);
    } else {
      ctx.socketLeft.text('零').fill(palette.lineNeutral);
      ctx.socketRight.text('火').fill(palette.lineLive);
    }

    const touch = current.scenario === 'touchSingle' || current.scenario === 'touchDouble';
    if (touch && solution.powered) {
      ctx.person.show();
      ctx.touchLive.show();
      if (current.scenario === 'touchDouble') {
        ctx.touchNeutral.show();
        ctx.bodyGround.hide();
        ctx.bodyGroundGlyph.hide();
      } else {
        ctx.touchNeutral.hide();
        ctx.bodyGround.show();
        ctx.bodyGroundGlyph.show();
      }
    } else {
      ctx.person.hide();
      ctx.touchLive.hide();
      ctx.touchNeutral.hide();
      ctx.bodyGround.hide();
      ctx.bodyGroundGlyph.hide();
    }

    if (current.scenario === 'short') ctx.shortGroup.show();
    else ctx.shortGroup.hide();

    if (current.scenario === 'leak') ctx.leakGroup.show();
    else ctx.leakGroup.hide();
  }, []);

  useSVGScene(svgRef, (s) => {
    const text = (content: string, x: number, y: number, size: number, weight = 'normal') =>
      s
        .text(content)
        .attr({
          x,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': `${size}px`,
          'font-weight': weight,
        })
        .fill(palette.canvasText);

    s.line(RAIL_X0, LIVE_Y, RAIL_X1, LIVE_Y).stroke({
      color: palette.lineLive,
      width: 3.5,
      linecap: 'round',
    });
    s.line(RAIL_X0, NEUTRAL_Y, RAIL_X1, NEUTRAL_Y).stroke({
      color: palette.lineNeutral,
      width: 3.5,
      linecap: 'round',
    });

    s.text('L 火线')
      .attr({
        x: RAIL_X0 + 4,
        y: LIVE_Y - 16,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.lineLive);
    s.text('N 零线')
      .attr({
        x: RAIL_X0 + 4,
        y: NEUTRAL_Y + 18,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '12px',
        'font-weight': 'bold',
      })
      .fill(palette.lineNeutral);

    const deviceGroup = (centerX: number, width: number, label: string) => {
      const group = s.group();
      const box = group
        .rect(width, 34)
        .center(centerX, DEVICE_Y)
        .radius(6)
        .attr({ fill: palette.canvasBg, stroke: palette.circuitGround, 'stroke-width': 2 });
      group
        .text(label)
        .attr({
          x: centerX,
          y: DEVICE_Y - 28,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.canvasText);
      return { group, box };
    };

    deviceGroup(METER_X, 64, '电能表');
    text('kW·h', METER_X, DEVICE_Y, 11, 'bold').fill(palette.circuitGround);

    deviceGroup(MAIN_SWITCH_X, 54, '总开关');
    text('闭合', MAIN_SWITCH_X, DEVICE_Y, 11, 'bold').fill(palette.circuitGround);

    const breaker = deviceGroup(BREAKER_X, 64, '空气开关');
    const breakerText = s
      .text('闭合')
      .attr({
        x: BREAKER_X,
        y: DEVICE_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitGround);

    const rcd = deviceGroup(RCD_X, 70, '漏电保护器');
    const rcdText = s
      .text('待命')
      .attr({
        x: RCD_X,
        y: DEVICE_Y,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitGround);

    s.text('220 V')
      .attr({
        x: RAIL_X0 + 6,
        y: 150,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '15px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitSource);
    s.text('进户电压')
      .attr({
        x: RAIL_X0 + 6,
        y: 168,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.canvasText);
    s.text('电路示意')
      .attr({
        x: RAIL_X1,
        y: NEUTRAL_Y + 18,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '10px',
      })
      .fill(palette.reference);

    const socketX = 120;
    const socketY = 250;
    const socketGroup = s.group();
    socketGroup
      .rect(64, 64)
      .center(socketX, socketY)
      .radius(10)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitGround, 'stroke-width': 2 });
    socketGroup
      .circle(9)
      .center(socketX, socketY - 16)
      .attr({ fill: palette.canvasBg, stroke: palette.lineEarth, 'stroke-width': 2 });
    socketGroup
      .circle(9)
      .center(socketX - 15, socketY + 14)
      .attr({ fill: palette.canvasBg, stroke: palette.lineNeutral, 'stroke-width': 2 });
    socketGroup
      .circle(9)
      .center(socketX + 15, socketY + 14)
      .attr({ fill: palette.canvasBg, stroke: palette.lineLive, 'stroke-width': 2 });
    const socketLeft = s
      .text('零')
      .attr({
        x: socketX - 34,
        y: socketY + 14,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.lineNeutral);
    const socketRight = s
      .text('火')
      .attr({
        x: socketX + 34,
        y: socketY + 14,
        'text-anchor': 'start',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.lineLive);
    s.text('地')
      .attr({
        x: socketX,
        y: socketY - 34,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.lineEarth);
    text('三孔插座', socketX, socketY + 46, 10, 'bold');
    text('左零右火上接地', socketX, socketY + 62, 10);

    const branchUp: Line[] = [];
    const branchDown: Line[] = [];
    const branchBottom: Line[] = [];
    const levers: Line[] = [];
    const arrows: Polygon[] = [];
    const applianceBoxes: Rect[] = [];
    const applianceLabels: Text[] = [];

    HOUSEHOLD_APPLIANCES.forEach((item, index) => {
      const x = BRANCH_X[index];
      branchUp.push(
        s.line(x, LIVE_Y, x, SWITCH_TOP_Y).stroke({ color: palette.lineLive, width: 3, linecap: 'round' }),
      );
      s.circle(5)
        .center(x, SWITCH_TOP_Y)
        .attr({ fill: palette.circuitNode });
      const lever = s
        .line(x, SWITCH_TOP_Y, x, SWITCH_BOTTOM_Y)
        .stroke({ color: palette.circuitNode, width: 3, linecap: 'round' });
      levers.push(lever);
      s.circle(5)
        .center(x, SWITCH_BOTTOM_Y)
        .attr({ fill: palette.circuitNode });
      branchDown.push(
        s
          .line(x, SWITCH_BOTTOM_Y, x, APPLIANCE_Y - APPLIANCE_H / 2)
          .stroke({ color: palette.circuitWire, width: 3, linecap: 'round' }),
      );
      const box = s
        .rect(APPLIANCE_W, APPLIANCE_H)
        .center(x, APPLIANCE_Y)
        .radius(8)
        .attr({ fill: palette.canvasBg, stroke: palette.circuitResistor, 'stroke-width': 2 });
      applianceBoxes.push(box);
      const label = s
        .text(item.label)
        .attr({
          x,
          y: APPLIANCE_Y - 6,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '11px',
          'font-weight': 'bold',
        })
        .fill(palette.circuitResistor);
      applianceLabels.push(label);
      s.text(`${item.power} W`)
        .attr({
          x,
          y: APPLIANCE_Y + 10,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '9px',
        })
        .fill(palette.canvasText);
      branchBottom.push(
        s
          .line(x, APPLIANCE_Y + APPLIANCE_H / 2, x, NEUTRAL_Y)
          .stroke({ color: palette.lineNeutral, width: 3, linecap: 'round' }),
      );
      arrows.push(
        s
          .polygon([
            [x - 5, ARROW_Y],
            [x + 5, ARROW_Y],
            [x, ARROW_Y + 8],
          ])
          .attr({ fill: palette.current }),
      );
    });

    const shortGroup = s.group();
    shortGroup
      .line(SHORT_X, LIVE_Y, SHORT_X, NEUTRAL_Y)
      .stroke({ color: palette.circuitHeat, width: 3.5, dasharray: '7,5', linecap: 'round' });
    shortGroup
      .text('L—N 直接相连')
      .attr({
        x: SHORT_X - 8,
        y: 300,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitHeat);

    const leakGroup = s.group();
    leakGroup
      .path(`M ${BRANCH_X[3]} ${APPLIANCE_Y + APPLIANCE_H / 2} L ${BRANCH_X[3] + 12} 430 L ${BRANCH_X[3] + 12} 456`)
      .stroke({ color: palette.circuitHeat, width: 2.5, dasharray: '6,4', linecap: 'round' })
      .fill('none');
    leakGroup
      .line(BRANCH_X[3] + 4, 460, BRANCH_X[3] + 20, 460)
      .stroke({ color: palette.lineEarth, width: 2.5, linecap: 'round' });
    leakGroup
      .line(BRANCH_X[3] + 8, 468, BRANCH_X[3] + 16, 468)
      .stroke({ color: palette.lineEarth, width: 2.5, linecap: 'round' });
    leakGroup
      .line(BRANCH_X[3] + 10, 476, BRANCH_X[3] + 14, 476)
      .stroke({ color: palette.lineEarth, width: 2.5, linecap: 'round' });
    leakGroup
      .text('外壳漏电')
      .attr({
        x: BRANCH_X[3] - 6,
        y: 420,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.circuitHeat);

    const person = s.group();
    person
      .circle(20)
      .center(PERSON_X, PERSON_TOP_Y)
      .attr({ fill: palette.canvasBg, stroke: palette.object, 'stroke-width': 2.5 });
    person
      .line(PERSON_X, PERSON_TOP_Y + 10, PERSON_X, PERSON_FOOT_Y - 30)
      .stroke({ color: palette.object, width: 3, linecap: 'round' });
    person
      .line(HAND_LEFT_X, HAND_Y, HAND_RIGHT_X, HAND_Y)
      .stroke({ color: palette.object, width: 3, linecap: 'round' });
    person
      .line(PERSON_X, PERSON_FOOT_Y - 30, PERSON_X - 12, PERSON_FOOT_Y)
      .stroke({ color: palette.object, width: 3, linecap: 'round' });
    person
      .line(PERSON_X, PERSON_FOOT_Y - 30, PERSON_X + 12, PERSON_FOOT_Y)
      .stroke({ color: palette.object, width: 3, linecap: 'round' });

    const touchLive = s
      .line(HAND_LEFT_X, HAND_Y, HAND_LEFT_X, LIVE_Y)
      .stroke({ color: palette.current, width: 3, dasharray: '5,4', linecap: 'round' });
    const touchNeutral = s
      .line(HAND_RIGHT_X, HAND_Y, HAND_RIGHT_X, NEUTRAL_Y)
      .stroke({ color: palette.current, width: 3, dasharray: '5,4', linecap: 'round' });

    const bodyGroundGlyph = s.group();
    bodyGroundGlyph
      .line(PERSON_X - 12, 424, PERSON_X + 12, 424)
      .stroke({ color: palette.lineEarth, width: 2.5, linecap: 'round' });
    bodyGroundGlyph
      .line(PERSON_X - 7, 432, PERSON_X + 7, 432)
      .stroke({ color: palette.lineEarth, width: 2.5, linecap: 'round' });
    bodyGroundGlyph
      .line(PERSON_X - 3, 440, PERSON_X + 3, 440)
      .stroke({ color: palette.lineEarth, width: 2.5, linecap: 'round' });
    const bodyGround = s
      .line(PERSON_X, PERSON_FOOT_Y, PERSON_X, 422)
      .stroke({ color: palette.current, width: 2.5, dasharray: '5,4', linecap: 'round' });

    person.hide();
    touchLive.hide();
    touchNeutral.hide();
    bodyGround.hide();
    bodyGroundGlyph.hide();
    shortGroup.hide();
    leakGroup.hide();

    snapRef.current = {
      breakerBox: breaker.box,
      breakerText,
      rcdBox: rcd.box,
      rcdText,
      branchUp,
      branchDown,
      branchBottom,
      levers,
      arrows,
      applianceBoxes,
      applianceLabels,
      socketLeft,
      socketRight,
      person,
      touchLive,
      touchNeutral,
      bodyGround,
      bodyGroundGlyph,
      shortGroup,
      leakGroup,
    };

    draw();
  });

  useEffect(() => {
    draw();
  }, [input, draw]);

  const apply = useCallback((next: HouseholdInput) => {
    inputRef.current = next;
    setInput(next);
  }, []);

  const handleScenario = (scenario: HouseholdScenario) => {
    if (scenario === 'overload') {
      apply({
        ...input,
        scenario,
        appliances: { ...ALL_ON_APPLIANCES },
      });
      return;
    }
    apply({ ...input, scenario });
  };

  const handleAppliance = (id: string) => {
    const appliances = { ...input.appliances, [id]: !input.appliances[id] };
    const scenario = input.scenario === 'overload' ? 'normal' : input.scenario;
    apply({ ...input, appliances, scenario });
  };

  const solution = solveHousehold(input);

  const statusTone = {
    normal: 'bg-emerald-50 text-emerald-700',
    overload: 'bg-red-50 text-red-700',
    short: 'bg-red-50 text-red-700',
    leak: 'bg-red-50 text-red-700',
    leakDanger: 'bg-amber-50 text-amber-700',
    touch: 'bg-red-50 text-red-700',
  }[solution.status];

  const kpiItems: KpiItem[] = [
    {
      label: '总功率 P总',
      value: formatHouseholdPower(solution.totalPower),
      color: palette.circuitPower,
      hint: `ΣP = ${formatHouseholdPower(solution.totalPower)}`,
    },
    {
      label: '总电流 I总',
      value: formatHouseholdCurrent(solution.totalCurrent),
      color: palette.current,
      hint: solution.status === 'short' ? '短路电流远大于额定' : 'I总 = P总 / 220 V',
    },
    {
      label: '空气开关',
      value: solution.breakerClosed ? '闭合' : '断开',
      color: solution.breakerClosed ? palette.circuitGround : palette.circuitHeat,
      hint: `额定 ${BREAKER_RATED_CURRENT} A（${formatHouseholdPower(BREAKER_RATED_POWER)}）`,
    },
    {
      label: '漏电保护器',
      value: solution.leakProtectorClosed ? '待命' : '动作',
      color: solution.leakProtectorClosed ? palette.circuitGround : palette.circuitHeat,
      hint: solution.leakProtectorClosed ? '无漏电时保持闭合' : '检测到漏电已切断',
    },
    {
      label: '保护状态',
      value: solution.statusLabel,
      color: solution.status === 'normal' ? palette.lineEarth : palette.circuitHeat,
      hint: solution.powered ? '支路带电' : '支路失电',
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="家庭电路的组成" variant="slate">
            家庭电路由进户线（火线 L、零线 N）、电能表、总开关、保险装置、插座、电灯与开关组成。进户线先经过电能表计量，再经总开关分配到各支路，家庭电路电压为 220 V。
          </PrincipleCard>
          <PrincipleCard title="接线规范" variant="slate">
            控制电灯的开关必须接在火线与灯之间，断开开关后灯与火线断开；三孔插座按「左零右火上接地」接线；螺口灯座的中心金属体接火线、螺旋套接零线，避免更换灯泡时触电。
          </PrincipleCard>
          <PrincipleCard title="两类保护装置" variant="slate">
            空气开关在总电流超过额定值时跳闸，防止过载与短路；漏电保护器检测到火线与零线电流不相等（漏电）时迅速切断电路。二者分工不同，通常配合使用。
          </PrincipleCard>
          <PrincipleCard title="触电原因与安全用电" variant="slate">
            单线触电是人体同时接触火线与大地，双线触电是人体同时接触火线与零线，两种情况都会有电流经过人体。安全用电原则：不接触低压带电体，不靠近高压带电体。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          开关必须接火线，三孔插座左零右火上接地 ｜ 空气开关防过载与短路，漏电保护器防漏电
        </>
      }
      extra={
        <div className="rounded-lg border p-4 space-y-3">
          <h2 className="text-lg font-semibold">当前接线与保护状态</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">项目</th>
                  <th className="py-2 pr-4 font-medium">数值</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 pr-4">接线方式</td>
                  <td className="py-2 pr-4 font-mono">{WIRING_LABELS[input.wiring]}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">接地线</td>
                  <td className="py-2 pr-4 font-mono">{input.grounded ? '已接地' : '未接地'}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">总功率 / 总电流</td>
                  <td className="py-2 pr-4 font-mono">
                    {formatHouseholdPower(solution.totalPower)} / {formatHouseholdCurrent(solution.totalCurrent)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">人体电流</td>
                  <td className="py-2 pr-4 font-mono">
                    {solution.bodyCurrent > 0 ? formatHouseholdCurrent(solution.bodyCurrent) : '无'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {solution.warnings.length > 0 ? (
            <ul className="space-y-2">
              {solution.warnings.map((warning) => (
                <li key={warning} className="text-sm text-red-600">
                  · {warning}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-700">
              当前电路工作在额定范围内，空气开关与漏电保护器均保持闭合。
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            保护动作顺序为短路 &gt; 过载 &gt; 漏电：短路与过载由空气开关切断，漏电由漏电保护器切断；接地线是漏电保护器动作的必要条件。
          </p>
        </div>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            220 V 家庭电路
          </div>
          <div className={`absolute right-4 top-4 rounded px-2 py-1 text-sm font-bold ${statusTone}`}>
            {solution.statusLabel}
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
        <CanvasLegend
          items={[
            { label: '火线 L', color: palette.lineLive },
            { label: '零线 N', color: palette.lineNeutral },
            { label: '地线', color: palette.lineEarth },
            { label: '用电器', color: palette.circuitResistor },
            { label: '电流', color: palette.current },
          ]}
          note="箭头表示支路电流，失电时箭头消失；保护装置动作后支路不再带电"
        />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-3">
          <OperationHint kind="tap">
            <span className="font-semibold">切换场景、用电器开关与接线方式</span>，对照漏电时接地与不接地，观察保护装置是否动作。
          </OperationHint>
          <h3 className="text-lg font-semibold">场景</h3>
          <div className="grid grid-cols-3 gap-2">
            {SCENARIOS.map((scenario) => (
              <Button
                key={scenario}
                variant={input.scenario === scenario ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleScenario(scenario)}
              >
                {SCENARIO_LABELS[scenario]}
              </Button>
            ))}
          </div>
          <Button
            variant={input.grounded ? 'default' : 'outline'}
            size="sm"
            className="w-full justify-between"
            onClick={() => apply({ ...input, grounded: !input.grounded })}
          >
            <span>接地线</span>
            <span className="text-xs opacity-80">{input.grounded ? '已接地' : '未接地'}</span>
          </Button>
          <p className="text-xs text-muted-foreground">
            「过载」会打开全部用电器，关闭部分用电器即可合闸恢复；漏电场景切换「接地线」可对比漏电保护器动作与外壳带电。
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-semibold">用电器开关</h3>
          <div className="grid grid-cols-2 gap-2">
            {HOUSEHOLD_APPLIANCES.map((item) => (
              <Button
                key={item.id}
                variant={input.appliances[item.id] ? 'default' : 'outline'}
                size="sm"
                className="w-full justify-between"
                onClick={() => handleAppliance(item.id)}
              >
                <span>{item.label}</span>
                <span className="text-xs opacity-80">{item.power} W</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-semibold">接线方式</h3>
          <div className="grid grid-cols-3 gap-2">
            {WIRINGS.map((wiring) => (
              <Button
                key={wiring}
                variant={input.wiring === wiring ? 'default' : 'outline'}
                size="sm"
                className="w-full"
                onClick={() => apply({ ...input, wiring })}
              >
                {WIRING_LABELS[wiring]}
              </Button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() =>
              apply({
                ...DEFAULT_HOUSEHOLD_INPUT,
                appliances: { ...DEFAULT_HOUSEHOLD_INPUT.appliances },
              })
            }
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            重置
          </Button>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default HouseholdCircuit;