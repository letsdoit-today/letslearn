import { useCallback, useEffect, useRef, useState } from 'react';
import type { Circle, G, Line, Rect, Svg, Text } from '@svgdotjs/svg.js';
import { RotateCcw } from 'lucide-react';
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
  ATOM_RADII,
  CHANGE_TYPE_LABELS,
  DEFAULT_PARTICLE_ID,
  GAP_LABELS,
  PARTICLES,
  PARTICLE_PRESETS,
  computeParticleStats,
  getMolecule,
  getParticle,
  layoutMolecules,
  moleculeFootprint,
  type ChangeType,
  type ElementId,
  type ParticleSide,
} from '@/lib/chem/particle';

const SLUG = 'particle-model';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const WIDTH = 800;
const HEIGHT = 500;

const LEFT_BOX = { x: 40, y: 96, w: 330, h: 300 };
const RIGHT_BOX = { x: 430, y: 96, w: 330, h: 300 };
const PADDING = 14;
const MAX_SLOTS = 6;

const ARROW_Y = 246;
const ARROW_X1 = 378;
const ARROW_X2 = 422;

const ELEMENT_FILLS: Record<ElementId, string> = {
  H: palette.chemAtom,
  O: palette.chemAtomAlt,
  C: palette.chemCarbon,
};

const TYPE_COLORS: Record<ChangeType, string> = {
  physical: palette.chemAtom,
  chemical: palette.chemProduct,
};

const wrap = (text: string, max: number): string[] => {
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += max) lines.push(text.slice(i, i + max));
  return lines;
};

interface MoleculeSlot {
  group: G;
  bonds: Line[];
  atoms: Circle[];
}

interface SpacingMark {
  group: G;
  line: Line;
  ticks: Line[];
  text: Text;
}

interface SceneEls {
  leftSlots: MoleculeSlot[];
  rightSlots: MoleculeSlot[];
  leftGap: SpacingMark;
  rightGap: SpacingMark;
  typeRect: Rect;
  typeText: Text;
  arrowLabel: Text;
  beforeName: Text;
  afterName: Text;
  beforeNote: Text;
  afterNote: Text;
  summaryLines: Text[];
}

const createSlot = (s: Svg): MoleculeSlot => {
  const group = s.group();
  const bonds = [group.line(0, 0, 0, 0), group.line(0, 0, 0, 0)];
  bonds.forEach((bond) =>
    bond.stroke({ color: palette.chemMolecule, width: 2, linecap: 'round' }).attr({ opacity: 0 }),
  );
  const atoms = [0, 1, 2].map((index) =>
    group
      .circle(16)
      .center(0, 0)
      .fill(palette.chemAtom)
      .stroke({ color: palette.chemMolecule, width: 1.5 })
      .attr({ opacity: 0, 'data-atom': index }),
  );
  return { group, bonds, atoms };
};

const createSpacingMark = (s: Svg): SpacingMark => {
  const group = s.group().attr({ opacity: 0 });
  const line = group.line(0, 0, 0, 0).stroke({
    color: palette.reference,
    width: 1.2,
    dasharray: '4 3',
  });
  const ticks = [group.line(0, 0, 0, 0), group.line(0, 0, 0, 0)];
  ticks.forEach((tick) => tick.stroke({ color: palette.reference, width: 1.2 }));
  const text = s
    .text('')
    .attr({
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      'font-size': '11px',
    })
    .fill(palette.reference);
  group.add(text);
  return { group, line, ticks, text };
};

const ParticleModel: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const snapRef = useRef<SceneEls | null>(null);
  const [instanceId, setInstanceId] = useState(DEFAULT_PARTICLE_ID);

  const draw = useCallback(() => {
    const ctx = snapRef.current;
    if (!ctx) return;

    const instance = getParticle(instanceId);
    const typeColor = TYPE_COLORS[instance.type];
    const typeLabel = CHANGE_TYPE_LABELS[instance.type];
    const typeWidth = typeLabel.length * 14 + 34;
    ctx.typeRect.attr({
      width: typeWidth,
      x: 400 - typeWidth / 2,
      fill: rgba(typeColor, 0.12),
      stroke: typeColor,
    });
    ctx.typeText.text(typeLabel).attr({ x: 400, fill: typeColor });

    ctx.arrowLabel.text(instance.type === 'chemical' ? '分子破裂 → 原子重新组合' : '分子间隔与排列改变');

    ctx.beforeName.text(instance.before.label);
    ctx.afterName.text(instance.after.label);
    ctx.beforeNote.text(instance.before.note);
    ctx.afterNote.text(instance.after.note);

    const summary = wrap(instance.summary, 44);
    ctx.summaryLines.forEach((line, index) => {
      if (summary[index]) line.text(summary[index]).attr({ opacity: 1 });
      else line.text('').attr({ opacity: 0 });
    });

    const placeSide = (
      slots: MoleculeSlot[],
      mark: SpacingMark,
      side: ParticleSide,
      box: typeof LEFT_BOX,
    ) => {
      const inner = {
        x: box.x + PADDING,
        y: box.y + PADDING,
        w: box.w - PADDING * 2,
        h: box.h - PADDING * 2,
      };
      const layout = layoutMolecules(side.molecules, side.layout, inner.w, inner.h);
      const placed = layout.placed;
      slots.forEach((slot, index) => {
        const item = placed[index];
        if (!item) {
          slot.group.attr({ opacity: 0 });
          return;
        }
        slot.group.attr({ opacity: 1 });
        const spec = getMolecule(item.molecule);
        const cx = inner.x + item.x;
        const cy = inner.y + item.y;

        slot.atoms.forEach((circle, atomIndex) => {
          const atom = spec.atoms[atomIndex];
          if (!atom) {
            circle.attr({ opacity: 0 });
            return;
          }
          circle
            .center(cx + atom.dx, cy + atom.dy)
            .attr({ r: ATOM_RADII[atom.element], opacity: 1 })
            .fill(ELEMENT_FILLS[atom.element]);
        });

        slot.bonds.forEach((bond, bondIndex) => {
          const from = spec.atoms[0];
          const to = spec.atoms[bondIndex + 1];
          if (!from || !to) {
            bond.attr({ opacity: 0 });
            return;
          }
          bond
            .plot(
              cx + from.dx,
              cy + from.dy,
              cx + to.dx,
              cy + to.dy,
            )
            .attr({ opacity: 1 });
        });
      });

      const first = placed[0];
      const second = placed[1];
      if (instance.type !== 'physical' || !first || !second || first.y !== second.y) {
        mark.text.text('');
        mark.group.attr({ opacity: 0 });
        return;
      }
      const x1 = inner.x + first.x + moleculeFootprint(first.molecule).width / 2 + 1;
      const x2 = inner.x + second.x - moleculeFootprint(second.molecule).width / 2 - 1;
      const y = inner.y + first.y - layout.cellHeight / 2 - 12;
      mark.line.plot(x1, y, x2, y);
      mark.ticks[0].plot(x1, y - 5, x1, y + 5);
      mark.ticks[1].plot(x2, y - 5, x2, y + 5);
      mark.text.text(GAP_LABELS[side.layout]).attr({ x: (x1 + x2) / 2, y: y - 12 });
      mark.group.attr({ opacity: 1 });
    };

    placeSide(ctx.leftSlots, ctx.leftGap, instance.before, LEFT_BOX);
    placeSide(ctx.rightSlots, ctx.rightGap, instance.after, RIGHT_BOX);
  }, [instanceId]);

  useSVGScene(svgRef, (s) => {
    const box = (target: typeof LEFT_BOX, title: string, accent: string) => {
      s.rect(target.w, target.h)
        .attr({ x: target.x, y: target.y, rx: 10 })
        .fill(rgba(palette.chemAtom, 0.04))
        .stroke({ color: palette.objectStroke, width: 1.8 });
      s.text(title)
        .attr({
          x: target.x + target.w / 2,
          y: 76,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '13px',
          'font-weight': 'bold',
        })
        .fill(accent);
    };

    box(LEFT_BOX, '变化前', palette.chemReactant);
    box(RIGHT_BOX, '变化后', palette.chemProduct);

    const typeRect = s
      .rect(150, 30)
      .radius(15)
      .attr({ x: 325, y: 28, 'stroke-width': 1.2 });

    const typeText = s.text('').attr({
      x: 400,
      y: 43,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      'font-size': '14px',
      'font-weight': 'bold',
    });

    s.line(ARROW_X1, ARROW_Y, ARROW_X2 - 12, ARROW_Y).stroke({
      color: palette.objectStroke,
      width: 2.5,
      linecap: 'round',
    });

    s.polygon(
      `${ARROW_X2},${ARROW_Y} ${ARROW_X2 - 13},${ARROW_Y - 7} ${ARROW_X2 - 13},${ARROW_Y + 7}`,
    ).fill(palette.objectStroke);

    const arrowLabel = s
      .text('')
      .attr({
        x: 400,
        y: ARROW_Y - 20,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    const beforeName = s
      .text('')
      .attr({
        x: LEFT_BOX.x + LEFT_BOX.w / 2,
        y: 414,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.chemReactant);

    const afterName = s
      .text('')
      .attr({
        x: RIGHT_BOX.x + RIGHT_BOX.w / 2,
        y: 414,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '13px',
        'font-weight': 'bold',
      })
      .fill(palette.chemProduct);

    const beforeNote = s
      .text('')
      .attr({
        x: LEFT_BOX.x + LEFT_BOX.w / 2,
        y: 434,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    const afterNote = s
      .text('')
      .attr({
        x: RIGHT_BOX.x + RIGHT_BOX.w / 2,
        y: 434,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '11px',
      })
      .fill(palette.reference);

    const summaryLines = [0, 1].map((index) =>
      s
        .text('')
        .attr({
          x: 400,
          y: 464 + index * 20,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '12px',
        })
        .fill(palette.canvasText),
    );

    const leftSlots = Array.from({ length: MAX_SLOTS }, () => createSlot(s));
    const rightSlots = Array.from({ length: MAX_SLOTS }, () => createSlot(s));
    const leftGap = createSpacingMark(s);
    const rightGap = createSpacingMark(s);

    snapRef.current = {
      leftSlots,
      rightSlots,
      leftGap,
      rightGap,
      typeRect,
      typeText,
      arrowLabel,
      beforeName,
      afterName,
      beforeNote,
      afterNote,
      summaryLines,
    };
  });

  useEffect(() => {
    draw();
  }, [draw]);

  const instance = getParticle(instanceId);
  const stats = computeParticleStats(instance);

  const selectType = (type: ChangeType) => {
    const target = PARTICLES.find((item) => item.type === type);
    if (target) setInstanceId(target.id);
  };

  const kpiItems: KpiItem[] = [
    { label: '实例', value: instance.label },
    { label: '变化类型', value: CHANGE_TYPE_LABELS[instance.type], color: TYPE_COLORS[instance.type] },
    { label: '变化前分子数', value: `${stats.beforeMolecules}` },
    { label: '变化后分子数', value: `${stats.afterMolecules}` },
    {
      label: '原子总数（前 / 后）',
      value: `${stats.beforeTotalAtoms} / ${stats.afterTotalAtoms}`,
      color: stats.atomConserved ? palette.chemProduct : palette.phAcid,
    },
    {
      label: '原子守恒',
      value: stats.atomConserved ? '守恒' : '不守恒',
      color: stats.atomConserved ? palette.chemProduct : palette.phAcid,
    },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="分子与原子">
            分子是保持物质化学性质的最小粒子，原子是化学变化中的最小粒子。
            分子由原子构成，例如 1 个水分子由 2 个氢原子和 1 个氧原子构成，
            1 个二氧化碳分子由 1 个碳原子和 2 个氧原子构成，1 个氢分子由 2 个氢原子构成，1 个氧分子由 2 个氧原子构成。
          </PrincipleCard>
          <PrincipleCard title="物理变化的微观本质">
            物理变化中分子本身没有改变，改变的只是分子之间的间隔和排列方式。
            水的蒸发是分子间隔变大、排列变松散；二氧化碳的凝华是分子间隔变小、排列变紧密，气态二氧化碳变成固态干冰。
            前后分子种类和数目完全相同，没有产生新分子。
          </PrincipleCard>
          <PrincipleCard title="化学变化的微观本质">
            化学变化中分子会破裂成原子，原子再重新组合成新的分子，所以分子种类一定改变。
            氢气燃烧时氢分子和氧分子破裂，氢原子与氧原子重新组合成水分子；
            水的电解则反过来，水分子破裂后重新组合成氢分子和氧分子。
          </PrincipleCard>
          <PrincipleCard title="原子守恒">
            化学变化前后，原子的种类、数目和质量都不改变，只是重新组合。
            所以氢气燃烧前后氢原子都是 8 个、氧原子都是 4 个，水的电解也是同样的情况。
            这正是质量守恒定律的微观原因。
          </PrincipleCard>
        </>
      }
      reference="化学变化中原子种类与数目不变、分子种类改变；物理变化不产生新分子，只改变分子间隔与排列。"
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} />
        <CanvasLegend
          items={[
            { label: '氢原子', color: palette.chemAtom },
            { label: '氧原子', color: palette.chemAtomAlt },
            { label: '碳原子', color: palette.chemCarbon },
            { label: '分子键', color: palette.chemMolecule },
            { label: '分子间隔', color: palette.reference },
            { label: '反应物', color: palette.chemReactant },
            { label: '生成物', color: palette.chemProduct },
          ]}
          note="同一分子内的原子由分子键相连，不同分子之间彼此独立；虚线标出相邻分子的间隔"
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="tap">
            <span className="font-semibold">点选变化类型与预设实例</span>，观察分子排列、间距和运动状态的差异。
          </OperationHint>
          <h3 className="text-lg font-semibold">变化类型</h3>
          <div className="grid grid-cols-2 gap-2">
            {(['physical', 'chemical'] as ChangeType[]).map((type) => (
              <Button
                key={type}
                variant={instance.type === type ? 'default' : 'outline'}
                size="sm"
                onClick={() => selectType(type)}
              >
                {CHANGE_TYPE_LABELS[type]}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">预设实例</h3>
          <div className="grid grid-cols-2 gap-2">
            {PARTICLE_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant={instanceId === preset.instanceId ? 'default' : 'outline'}
                size="sm"
                onClick={() => setInstanceId(preset.instanceId)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="col-span-2"
              onClick={() => setInstanceId(DEFAULT_PARTICLE_ID)}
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

export default ParticleModel;