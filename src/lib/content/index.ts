import fallingBall from './falling-ball';
import frictionInclinedPlane from './friction-inclined-plane';
import inclinedPlaneForceAnalysis from './inclined-plane-force-analysis';
import airWaterRefraction from './air-water-refraction';
import convexLens from './convex-lens';
import concaveLens from './concave-lens';
import lensImagingRules from './lens-imaging-rules';
import eyeSimulation from './eye-simulation';
import leverBalance from './lever-balance';
import pendulumOscillation from './pendulum-oscillation';
import electromagneticInduction from './electromagnetic-induction';
import magnetCoilInduction from './magnet-coil-induction';
import solubilityCurve from './solubility-curve';
import planeMirrorImaging from './plane-mirror-imaging';
import mendelInheritance from './mendel-inheritance';
import photosynthesisRespiration from './photosynthesis-respiration';
import quadraticFunctionGraph from './quadratic-function-graph';
import linearFunctionGraph from './linear-function-graph';
import seriesParallelCircuits from './series-parallel-circuits';
import ohmLaw from './ohm-law';
import electricPower from './electric-power';
import householdCircuit from './household-circuit';
import electromagnet from './electromagnet';
import pressure from './pressure';
import buoyancy from './buoyancy';
import workEnergy from './work-energy';
import pulley from './pulley';
import motionGraph from './motion-graph';
import vtGraph from './vt-graph';
import balancingEquations from './balancing-equations';
import acidBasePh from './acid-base-ph';
import metalActivity from './metal-activity';
import particleModel from './particle-model';
import frictionFactors from './friction-factors';
import atmosphericPressure from './atmospheric-pressure';
import iceMeltingLevel from './ice-melting-level';
import pressureCutting from './pressure-cutting';
import forceDiagram from './force-diagram';
import pythagoreanChord from './pythagorean-chord';
import pythagoreanConverse from './pythagorean-converse';
import pythagoreanShortestPath from './pythagorean-shortest-path';
import pythagoreanFigure from './pythagorean-figure';
import keplerTelescope from './kepler-telescope';

export type DemoSection = {
  heading: string;
  body: string;
};

export type DemoFaq = {
  question: string;
  answer: string;
};

export type DemoExample = {
  stem: string;
  analysis: string;
};

export type DemoContent = {
  intro: string;
  sections: DemoSection[];
  example?: DemoExample;
  misconceptions: string[];
  faq: DemoFaq[];
};

const registry: Record<string, DemoContent> = {
  'falling-ball': fallingBall,
  'friction-inclined-plane': frictionInclinedPlane,
  'inclined-plane-force-analysis': inclinedPlaneForceAnalysis,
  'air-water-refraction': airWaterRefraction,
  'convex-lens': convexLens,
  'concave-lens': concaveLens,
  'lens-imaging-rules': lensImagingRules,
  'eye-simulation': eyeSimulation,
  'lever-balance': leverBalance,
  'pendulum-oscillation': pendulumOscillation,
  'electromagnetic-induction': electromagneticInduction,
  'magnet-coil-induction': magnetCoilInduction,
  'solubility-curve': solubilityCurve,
  'plane-mirror-imaging': planeMirrorImaging,
  'mendel-inheritance': mendelInheritance,
  'photosynthesis-respiration': photosynthesisRespiration,
  'quadratic-function-graph': quadraticFunctionGraph,
  'linear-function-graph': linearFunctionGraph,
  'series-parallel-circuits': seriesParallelCircuits,
  'ohm-law': ohmLaw,
  'electric-power': electricPower,
  'household-circuit': householdCircuit,
  electromagnet: electromagnet,
  pressure: pressure,
  buoyancy: buoyancy,
  'work-energy': workEnergy,
  pulley: pulley,
  'motion-graph': motionGraph,
  'vt-graph': vtGraph,
  'balancing-equations': balancingEquations,
  'acid-base-ph': acidBasePh,
  'metal-activity': metalActivity,
  'particle-model': particleModel,
  'friction-factors': frictionFactors,
  'atmospheric-pressure': atmosphericPressure,
  'ice-melting-level': iceMeltingLevel,
  'pressure-cutting': pressureCutting,
  'force-diagram': forceDiagram,
  'pythagorean-chord': pythagoreanChord,
  'pythagorean-converse': pythagoreanConverse,
  'pythagorean-shortest-path': pythagoreanShortestPath,
  'pythagorean-figure': pythagoreanFigure,
  'kepler-telescope': keplerTelescope,
};

export const getDemoContent = (slug: string): DemoContent => {
  const content = registry[slug];
  if (!content) throw new Error(`src/lib/content 中缺少 slug 为 "${slug}" 的正文模块`);
  return content;
};

export const contentSlugs = (): string[] => Object.keys(registry);