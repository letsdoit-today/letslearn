import { lazy, Suspense, type ComponentType } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import { TopicHub } from './components/TopicHub';
import { hubs } from './lib/hubs';
import FallingBall from './demos/FallingBall';
import FrictionInclinedPlane from './demos/FrictionInclinedPlane';
import AirWaterRefraction from './demos/AirWaterRefraction';
import ConvexLensSim from './demos/ConvexLensSim';
import ConcaveLensSim from './demos/ConcaveLensSim';
import LensImagingRules from './demos/LensImagingRules';
import EyeSim from './demos/EyeSim';
import KeplerTelescope from './demos/KeplerTelescope';
import LeverBalance from './demos/LeverBalance';
import PendulumOscillation from './demos/PendulumOscillation';
import ElectromagneticInduction from './demos/ElectromagneticInduction';
import MagnetCoilInduction from './demos/MagnetCoilInduction';
import SolubilityCurve from './demos/SolubilityCurve';
import PlaneMirror from './demos/PlaneMirror';
import MendelInheritance from './demos/MendelInheritance';
import PhotosynthesisRespiration from './demos/PhotosynthesisRespiration';
import QuadraticFunctionGraph from './demos/QuadraticFunctionGraph';
import LinearFunctionGraph from './demos/LinearFunctionGraph';
import SeriesParallelCircuits from './demos/SeriesParallelCircuits';
import OhmLaw from './demos/OhmLaw';
import ElectricPower from './demos/ElectricPower';
import HouseholdCircuit from './demos/HouseholdCircuit';
import Electromagnet from './demos/Electromagnet';
import Pressure from './demos/Pressure';
import Buoyancy from './demos/Buoyancy';
import WorkEnergy from './demos/WorkEnergy';
import Pulley from './demos/Pulley';
import MotionGraph from './demos/MotionGraph';
import VtGraph from './demos/VtGraph';
import InclinedPlaneForceAnalysis from './demos/InclinedPlaneForceAnalysis';
import BalancingEquations from './demos/BalancingEquations';
import AcidBasePh from './demos/AcidBasePh';
import MetalActivity from './demos/MetalActivity';
import ParticleModel from './demos/ParticleModel';
import FrictionFactors from './demos/FrictionFactors';
import AtmosphericPressure from './demos/AtmosphericPressure';
import IceMeltingLevel from './demos/IceMeltingLevel';
import PressureCutting from './demos/PressureCutting';
import ForceDiagram from './demos/ForceDiagram';
import PythagoreanChord from './demos/PythagoreanChord';
import PythagoreanConverse from './demos/PythagoreanConverse';
import PythagoreanFigure from './demos/PythagoreanFigure';
import { PaperPage } from './components/paper/PaperPage';
import { PaperPrintPage } from './components/paper/PaperPrintPage';
import Demos from './lib/Meta';

const demoComponents: Record<string, ComponentType> = {
  'falling-ball': FallingBall,
  'friction-inclined-plane': FrictionInclinedPlane,
  'air-water-refraction': AirWaterRefraction,
  'convex-lens': ConvexLensSim,
  'concave-lens': ConcaveLensSim,
  'lens-imaging-rules': LensImagingRules,
  'eye-simulation': EyeSim,
  'kepler-telescope': KeplerTelescope,
  'lever-balance': LeverBalance,
  'pendulum-oscillation': PendulumOscillation,
  'electromagnetic-induction': ElectromagneticInduction,
  'magnet-coil-induction': MagnetCoilInduction,
  'solubility-curve': SolubilityCurve,
  'plane-mirror-imaging': PlaneMirror,
  'mendel-inheritance': MendelInheritance,
  'photosynthesis-respiration': PhotosynthesisRespiration,
  'quadratic-function-graph': QuadraticFunctionGraph,
  'linear-function-graph': LinearFunctionGraph,
  'series-parallel-circuits': SeriesParallelCircuits,
  'ohm-law': OhmLaw,
  'electric-power': ElectricPower,
  'household-circuit': HouseholdCircuit,
  electromagnet: Electromagnet,
  pressure: Pressure,
  buoyancy: Buoyancy,
  'work-energy': WorkEnergy,
  pulley: Pulley,
  'motion-graph': MotionGraph,
  'vt-graph': VtGraph,
  'inclined-plane-force-analysis': InclinedPlaneForceAnalysis,
  'balancing-equations': BalancingEquations,
  'acid-base-ph': AcidBasePh,
  'metal-activity': MetalActivity,
  'particle-model': ParticleModel,
  'friction-factors': FrictionFactors,
  'atmospheric-pressure': AtmosphericPressure,
  'ice-melting-level': IceMeltingLevel,
  'pressure-cutting': PressureCutting,
  'force-diagram': ForceDiagram,
  'pythagorean-chord': PythagoreanChord,
  'pythagorean-converse': PythagoreanConverse,
  'pythagorean-shortest-path': PythagoreanShortestPath,
  'pythagorean-figure': PythagoreanFigure,
};

const PythagoreanShortestPathLazy = lazy(() => import('./demos/PythagoreanShortestPath'));

function PythagoreanShortestPath() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">正在加载三维演示…</div>
      }
    >
      <PythagoreanShortestPathLazy />
    </Suspense>
  );
}

function App() {
  return (
    <Routes>
      {/* 打印视图不带站点外壳，直接渲染试卷本体 */}
      <Route path="/papers/:slug/print/" element={<PaperPrintPage />} />
      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/papers/:slug/" element={<PaperPage />} />
              {hubs.map((hub) => (
                <Route key={hub.slug} path={hub.path} element={<TopicHub hub={hub} />} />
              ))}
              {Demos.map((demo) => {
                const Component = demoComponents[demo.slug];
                return Component ? (
                  <Route key={demo.slug} path={demo.path} element={<Component />} />
                ) : null;
              })}
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}

export default App;