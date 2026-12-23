import type { ComponentType } from 'react';
import { Beaker, Triangle, Waves, Glasses, EyeIcon, FlaskConical, Scale, Gauge, Magnet, Zap, TestTubes, FlipHorizontal, Dna, Leaf, FunctionSquare, BookOpen, CircuitBoard, Activity, Lightbulb, PlugZap, Weight, Droplets, TrendingUp, Cog, LineChart, Equal, Atom, ArrowLeftRight, Crosshair, Grip, Wind, Snowflake, Scissors, Puzzle, Ruler, Box, Shapes } from 'lucide-react';

const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  'falling-ball': Beaker,
  'friction-inclined-plane': Triangle,
  'air-water-refraction': Waves,
  'convex-lens': Glasses,
  'concave-lens': Glasses,
  'lens-imaging-rules': BookOpen,
  'eye-simulation': EyeIcon,
  'kepler-telescope': Crosshair,
  'lever-balance': Scale,
  'pendulum-oscillation': Gauge,
  'electromagnetic-induction': Magnet,
  'magnet-coil-induction': Zap,
  'solubility-curve': TestTubes,
  'plane-mirror-imaging': FlipHorizontal,
  'mendel-inheritance': Dna,
  'photosynthesis-respiration': Leaf,
  'quadratic-function-graph': FunctionSquare,
  'linear-function-graph': LineChart,
  'series-parallel-circuits': CircuitBoard,
  'ohm-law': Activity,
  'electric-power': Lightbulb,
  'household-circuit': PlugZap,
  electromagnet: Magnet,
  pressure: Weight,
  buoyancy: Droplets,
  'work-energy': TrendingUp,
  pulley: Cog,
  'motion-graph': LineChart,
  'vt-graph': TrendingUp,
  'inclined-plane-force-analysis': Triangle,
  'balancing-equations': Equal,
  'acid-base-ph': TestTubes,
  'particle-model': Atom,
  'metal-activity': ArrowLeftRight,
  'force-diagram': Crosshair,
  'friction-factors': Grip,
  'atmospheric-pressure': Wind,
  'ice-melting-level': Snowflake,
  'pressure-cutting': Scissors,
  'pythagorean-chord': Puzzle,
  'pythagorean-converse': Ruler,
  'pythagorean-shortest-path': Box,
  'pythagorean-figure': Shapes,
};

const fallbackIcon: ComponentType<{ className?: string }> = FlaskConical;

export function getDemoIcon(slug: string): ComponentType<{ className?: string }> {
  return iconMap[slug] ?? fallbackIcon;
}