import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, ArrowLeftRight } from 'lucide-react';
import type { Ellipse, Polygon, Rect, Text } from '@svgdotjs/svg.js';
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
import { palette } from '@/lib/palette';
import {
  DEFAULT_ELECTROMAGNET_INPUT,
  EM_CURRENT_MAX,
  EM_CURRENT_MIN,
  EM_CURRENT_STEP,
  EM_PRESETS,
  EM_TURNS_MAX,
  EM_TURNS_MIN,
  EM_TURNS_STEP,
  formatPole,
  formatRelativeStrength,
  solveElectromagnet,
  type ElectromagnetInput,
} from '@/lib/physics/electromagnet';

const SLUG = 'electromagnet';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const COIL_CX = 380;
const COIL_CY = 210;
const COIL_LEFT = 260;
const COIL_RIGHT = 500;
const COIL_R = 40;
const VISUAL_TURNS = 16;
const TURN_SPACING = (COIL_RIGHT - COIL_LEFT) / VISUAL_TURNS;

const FIELD_COUNT = 6;

const CORE_W = 250;
const CORE_H = 22;

const SOURCE_CY = 424;
const SOURCE_W = 76;
const SOURCE_H = 30;
const WIRE_BOTTOM = SOURCE_CY - SOURCE_H / 2;

const CLIP_COLS = [572, 592];
const CLIP_ROWS = [180, 208, 236];
const CLIP_W = 11;
const CLIP_H = 18;

interface SceneRefs {
  turns: Ellipse[];
  fields: Ellipse[];
  fieldArrows: Polygon[];
  core: Rect;
  coreLabel: Text;
  clips: Rect[];
  poleLeft: Text;
  poleRight: Text;
  currentUp: Polygon;
  currentDown: Polygon;
  glow: Ellipse;
}

const Electromagnet: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneRefs | null>(null);

  const [input, setInput] = useState<ElectromagnetInput>({ ...DEFAULT_ELECTROMAGNET_INPUT });
  const inputRef = useRef<ElectromagnetInput>(input);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;
    const current = inputRef.current;
    const solution = solveElectromagnet(current);

    const visualTurns = Math.max(6, Math.min(VISUAL_TURNS, Math.round(current.turns / 50)));
    ctx.turns.forEach((turn, index) => {
      if (index < visualTurns) turn.show();
      else turn.hide();
    });

    ctx.core.attr({ opacity: current.hasCore ? 1 : 0 });
    ctx.coreLabel.attr({ opacity: current.hasCore ? 1 : 0 });

    const level = solution.fieldLevel;
    const strokeWidth = solution.powered ? 1.4 + level * 2.2 : 1.4;
    const opacity = solution.powered ? 0.3 + level * 0.55 : 0;

    ctx.fields.forEach((field, index) => {
      if (index < solution.fieldLines) {
        field.show();
        field.stroke({ color: palette.field, width: strokeWidth, opacity });
      } else {
        field.hide();
      }
    });

    const arrowDirection = solution.poleRight === 'N' ? -1 : 1;
    ctx.fieldArrows.forEach((arrow, index) => {
      if (index >= solution.fieldLines) {
        arrow.hide();
        return;
      }
      const field = ctx.fields[index];
      const ry = Number(field.attr('ry'));
      const y = COIL_CY - ry + 4;
      const w = 6 + level * 3;
      const tipX = COIL_CX + arrowDirection * w * 1.5;
      const baseX = COIL_CX + arrowDirection * w * 0.3;
      arrow
        .plot([
          [tipX, y],
          [baseX, y - w * 0.7],
          [baseX, y + w * 0.7],
        ])
        .attr({ opacity: 0.35 + level * 0.55 })
        .show();
    });

    ctx.clips.forEach((clip, index) => {
      if (index < solution.clips) clip.attr({ opacity: 1 });
      else clip.attr({ opacity: 0 });
    });

    ctx.poleLeft.text(solution.poleLeft).fill(solution.poleLeft === 'N' ? palette.magnetN : palette.magnetS);
    ctx.poleRight
      .text(solution.poleRight)
      .fill(solution.poleRight === 'N' ? palette.magnetN : palette.magnetS);

    const flow = current.direction > 0 ? 1 : -1;
    const upDir = flow > 0 ? -1 : 1;
    const downDir = flow > 0 ? 1 : -1;
    const marker = solution.powered ? 11 : 7;
    ctx.currentUp
      .plot([
        [COIL_LEFT, 320 + upDir * marker],
        [COIL_LEFT - 6, 320 - upDir * marker * 0.4],
        [COIL_LEFT + 6, 320 - upDir * marker * 0.4],
      ])
      .attr({ opacity: solution.powered ? 1 : 0 });
    ctx.currentDown
      .plot([
        [COIL_RIGHT, 320 + downDir * marker],
        [COIL_RIGHT - 6, 320 - downDir * marker * 0.4],
        [COIL_RIGHT + 6, 320 - downDir * marker * 0.4],
      ])
      .attr({ opacity: solution.powered ? 1 : 0 });

    const glowOpacity = solution.powered ? 0.06 + level * 0.2 : 0;
    ctx.glow.attr({ opacity: glowOpacity });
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

    const glow = s
      .ellipse(0, 0)
      .center(COIL_CX, COIL_CY)
      .attr({
        rx: 300,
        ry: 160,
        fill: palette.field,
        opacity: 0,
      });

    const fields: Ellipse[] = [];
    const fieldArrows: Polygon[] = [];
    for (let i = 0; i < FIELD_COUNT; i += 1) {
      const rx = 150 + i * 24;
      const ry = 70 + i * 12;
      fields.push(
        s
          .ellipse(0, 0)
          .center(COIL_CX, COIL_CY)
          .attr({ rx, ry, fill: 'none' })
          .stroke({ color: palette.field, width: 1.4, opacity: 0 }),
      );
      fieldArrows.push(
        s
          .polygon([
            [COIL_CX - 7, COIL_CY - ry + 4],
            [COIL_CX + 7, COIL_CY - ry + 4],
            [COIL_CX, COIL_CY - ry + 4 - 6],
          ])
          .attr({ fill: palette.field, opacity: 0 }),
      );
    }

    const core = s
      .rect(CORE_W, CORE_H)
      .center(COIL_CX, COIL_CY)
      .radius(4)
      .attr({ fill: palette.ironCore, stroke: palette.objectStroke, 'stroke-width': 1.5, opacity: 0 });
    const coreLabel = s
      .text('铁芯')
      .attr({
        x: COIL_CX,
        y: COIL_CY,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
        'font-weight': 'bold',
      })
      .fill(palette.objectStroke)
      .attr({ opacity: 0 });

    const turns: Ellipse[] = [];
    for (let i = 0; i < VISUAL_TURNS; i += 1) {
      const x = COIL_LEFT + (i + 0.5) * TURN_SPACING;
      turns.push(
        s
          .ellipse(0, 0)
          .center(x, COIL_CY)
          .attr({ rx: 6, ry: COIL_R, fill: 'none' })
          .stroke({ color: palette.circuitSource, width: 2.2 }),
      );
    }

    s.line(COIL_LEFT - 26, COIL_CY, COIL_LEFT, COIL_CY).stroke({
      color: palette.circuitWire,
      width: 2.5,
      linecap: 'round',
    });
    s.line(COIL_RIGHT, COIL_CY, COIL_RIGHT + 26, COIL_CY).stroke({
      color: palette.circuitWire,
      width: 2.5,
      linecap: 'round',
    });

    const poleLeft = s
      .text('S')
      .attr({
        x: COIL_LEFT - 40,
        y: COIL_CY,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '20px',
        'font-weight': 'bold',
      })
      .fill(palette.magnetS);
    const poleRight = s
      .text('N')
      .attr({
        x: COIL_RIGHT + 40,
        y: COIL_CY,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '20px',
        'font-weight': 'bold',
      })
      .fill(palette.magnetN);

    const clips: Rect[] = [];
    CLIP_COLS.forEach((cx) => {
      CLIP_ROWS.forEach((cy) => {
        clips.push(
          s
            .rect(CLIP_W, CLIP_H)
            .center(cx, cy)
            .radius(5)
            .attr({ fill: palette.canvasBg, stroke: palette.object, 'stroke-width': 1.6, opacity: 0 }),
        );
      });
    });
    text('回形针', 582, 268, 10);

    s.line(COIL_LEFT, COIL_CY, COIL_LEFT, WIRE_BOTTOM).stroke({
      color: palette.circuitWire,
      width: 2.5,
      linecap: 'round',
    });
    s.line(COIL_RIGHT, COIL_CY, COIL_RIGHT, WIRE_BOTTOM).stroke({
      color: palette.circuitWire,
      width: 2.5,
      linecap: 'round',
    });
    s.line(COIL_LEFT, WIRE_BOTTOM, COIL_CX - SOURCE_W / 2, WIRE_BOTTOM).stroke({
      color: palette.circuitWire,
      width: 2.5,
      linecap: 'round',
    });
    s.line(COIL_CX + SOURCE_W / 2, WIRE_BOTTOM, COIL_RIGHT, WIRE_BOTTOM).stroke({
      color: palette.circuitWire,
      width: 2.5,
      linecap: 'round',
    });

    const source = s.group();
    source
      .rect(SOURCE_W, SOURCE_H)
      .center(COIL_CX, SOURCE_CY)
      .radius(6)
      .attr({ fill: palette.canvasBg, stroke: palette.circuitSource, 'stroke-width': 2 });
    text('电源', COIL_CX, SOURCE_CY, 11, 'bold').fill(palette.circuitSource);

    const currentUp = s
      .polygon([
        [COIL_LEFT - 7, 320],
        [COIL_LEFT + 7, 320],
        [COIL_LEFT, 320 + 9],
      ])
      .attr({ fill: palette.current, opacity: 1 });
    const currentDown = s
      .polygon([
        [COIL_RIGHT - 7, 320],
        [COIL_RIGHT + 7, 320],
        [COIL_RIGHT, 320 + 9],
      ])
      .attr({ fill: palette.current, opacity: 1 });

    text('电流方向', COIL_CX, 352, 10).fill(palette.current);
    text('磁感线', 150, 92, 10).fill(palette.field);

    snapRef.current = {
      turns,
      fields,
      fieldArrows,
      core,
      coreLabel,
      clips,
      poleLeft,
      poleRight,
      currentUp,
      currentDown,
      glow,
    };

    draw();
  });

  useEffect(() => {
    draw();
  }, [input, draw]);

  const apply = useCallback((next: ElectromagnetInput) => {
    inputRef.current = next;
    setInput(next);
  }, []);

  const solution = solveElectromagnet(input);

  const kpiItems: KpiItem[] = [
    {
      label: '电流 I',
      value: `${solution.current.toFixed(1)} A`,
      color: palette.current,
      hint: solution.powered ? '电流越大磁性越强' : '断电无磁性',
    },
    {
      label: '匝数 N',
      value: `${solution.turns} 匝`,
      color: palette.circuitSource,
      hint: '匝数越多磁性越强',
    },
    {
      label: '铁芯',
      value: solution.hasCore ? '已插入' : '未插入',
      color: solution.hasCore ? palette.ironCore : palette.reference,
      hint: solution.hasCore ? '磁性增强 6 倍' : '插入铁芯显著增强',
    },
    {
      label: '相对磁性',
      value: formatRelativeStrength(solution.relative),
      color: palette.field,
      hint: `S = I·N·${solution.hasCore ? 6 : 1}`,
    },
    {
      label: '极性',
      value: formatPole(solution.direction),
      color: solution.poleRight === 'N' ? palette.magnetN : palette.magnetS,
      hint: '右手螺旋定则判定',
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="电流的磁效应" variant="slate">
            奥斯特实验表明通电导线周围存在磁场，电流的磁场方向与电流方向有关。把导线绕成螺线管并通电，管内与管外都会出现磁场，断电后磁场随之消失。
          </PrincipleCard>
          <PrincipleCard title="右手螺旋定则" variant="slate">
            用右手握住螺线管，让四指指向电流环绕的方向，大拇指所指的那一端就是 N 极。电流方向改变时，N 极与 S 极随之互换。
          </PrincipleCard>
          <PrincipleCard title="磁性强弱的影响因素" variant="slate">
            电磁铁的磁性强弱与电流大小、线圈匝数和是否插入铁芯有关：电流越大、匝数越多磁性越强，插入铁芯后磁性显著增强，本演示按 S = I·N·k（k 取 1 或 6）做相对比较。
          </PrincipleCard>
          <PrincipleCard title="电磁铁的应用" variant="slate">
            电磁起重机用电磁铁吸放钢铁；电铃利用电磁铁吸动小锤敲击铃碗；电磁继电器用低电压、弱电流控制高电压、强电流的电路，实现远距离与自动控制。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          电流的磁场方向由右手螺旋定则判定 ｜ 电磁铁磁性强弱与电流、匝数、铁芯有关
        </>
      }
      extra={
        <div className="rounded-lg border p-4 space-y-3">
          <h2 className="text-lg font-semibold">电磁铁的三个优点</h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li>· 磁性有无可控：断开电源磁性立即消失，对应「电流 I 调到 0 A」。</li>
            <li>· 磁性强弱可调：改变电流大小或匝数即可调节，对应两个滑块。</li>
            <li>· 极性可换：改变电流方向，N 极与 S 极互换，对应「反向电流」按钮。</li>
          </ul>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">应用</th>
                  <th className="py-2 pr-4 font-medium">利用的电磁铁特性</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 pr-4">电磁起重机</td>
                  <td className="py-2 pr-4">通电吸起钢铁、断电放下，磁性有无可控</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">电铃</td>
                  <td className="py-2 pr-4">电磁铁反复吸放小锤，敲击铃碗发声</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">电磁继电器</td>
                  <td className="py-2 pr-4">用弱电流控制强电流电路，实现自动控制</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground">
            当前参数：I = {solution.current.toFixed(1)} A，N = {solution.turns} 匝，铁芯
            {solution.hasCore ? '已插入' : '未插入'}，相对磁性 {formatRelativeStrength(solution.relative)}，
            {solution.powered ? '磁感线由 N 极出发回到 S 极' : '线圈断电，周围没有磁场'}。
          </p>
        </div>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <div className="absolute left-4 top-4 rounded bg-white/90 px-2 py-1 text-sm font-bold text-slate-700">
            通电螺线管
          </div>
          <div
            className={`absolute right-4 top-4 rounded px-2 py-1 text-sm font-bold ${
              solution.powered ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {solution.powered ? '通电' : '断电'}
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
        <CanvasLegend
          items={[
            { label: '磁感线', color: palette.field },
            { label: '电流', color: palette.current },
            { label: '线圈', color: palette.circuitSource },
            { label: '铁芯', color: palette.ironCore },
            { label: 'N 极', color: palette.magnetN },
            { label: 'S 极', color: palette.magnetS },
          ]}
          note="磁感线条数、线宽与透明度随磁性增强而增大；反向电流后磁场方向与两极互换"
        />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-3">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动电流与匝数滑块</span>，观察磁感线的疏密与磁性强弱如何变化。
          </OperationHint>
          <h3 className="text-lg font-semibold">线圈参数</h3>
          <ParamSlider
            label="电流 I"
            value={input.current}
            min={EM_CURRENT_MIN}
            max={EM_CURRENT_MAX}
            step={EM_CURRENT_STEP}
            onValueChange={(value) => apply({ ...input, current: value })}
            formatValue={(value) => (value === 0 ? '0 A（断电）' : `${value.toFixed(1)} A`)}
          />
          <ParamSlider
            label="匝数 N"
            value={input.turns}
            min={EM_TURNS_MIN}
            max={EM_TURNS_MAX}
            step={EM_TURNS_STEP}
            onValueChange={(value) => apply({ ...input, turns: value })}
            formatValue={(value) => `${value} 匝`}
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={input.hasCore ? 'default' : 'outline'}
              size="sm"
              onClick={() => apply({ ...input, hasCore: !input.hasCore })}
            >
              {input.hasCore ? '拔出铁芯' : '插入铁芯'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => apply({ ...input, direction: input.direction > 0 ? -1 : 1 })}
            >
              <ArrowLeftRight className="mr-1 h-4 w-4" />
              反向电流
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            把电流调到 0 A 相当于断开电源，磁场立即消失；插入铁芯后磁性显著增强；点击「反向电流」可看到两极互换。
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-semibold">预设场景</h3>
          <div className="grid grid-cols-2 gap-2">
            {EM_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => apply({ ...preset.input })}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => apply({ ...DEFAULT_ELECTROMAGNET_INPUT })}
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

export default Electromagnet;