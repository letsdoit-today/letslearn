import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { G, Path, Text } from '@svgdotjs/svg.js';
import { Matrix } from '@svgdotjs/svg.js';
import { ArrowUp } from 'lucide-react';
import { useSEO } from '@/hooks/useSEO';
import { useSVGScene } from '@/hooks/useSVGScene';
import { calculateInclinedPlaneForces, type InclinedPlaneForces } from '@/lib/physics/inclinedPlane';
import { DemoPage, SimulationCanvas, DemoSidebar } from '@/components/demo/DemoPage';
import { OperationHint } from '@/components/demo/OperationHint';
import { DemoMain } from '@/components/demo/DemoMain';
import { KpiBar, type KpiItem } from '@/components/demo/KpiBar';
import { DemoControls } from '@/components/demo/DemoControls';
import { ParamSlider } from '@/components/demo/ParamSlider';
import { PrincipleCard } from '@/components/demo/PrincipleCard';
import { buildDemoSEO, getDemoBySlug } from '@/lib/Meta';
import { palette } from '@/lib/palette';

const SLUG = 'friction-inclined-plane';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const CONFIG = {
  pivotX: 600,
  pivotY: 350,
  plankLength: 350,
  blockSize: 42,
  maxAngle: 80,
  angleRate: 12,
  pixelsPerMeter: 40,
  vectorScale: 1.4,
  topPos: -245,
  bottomPos: -21,
  risingSpeed: 6,
  g: 9.8,
  massDefault: 10,
  massMin: 1,
  massMax: 20,
  thetaDefault: 24,
  roughness: 0.5,
};

type Phase = 'static' | 'sliding' | 'rising';

interface SimState {
  theta: number;
  thetaRad: number;
  mass: number;
  phase: Phase;
  blockPos: number;
  velocity: number;
  playing: boolean;
  paused: boolean;
  reachedBottom: boolean;
  lastTs: number | null;
}

const PHASE_TEXT: Record<Phase, string> = {
  static: '静止',
  sliding: '下滑',
  rising: '上滑',
};

const EXAM_TIPS = [
  {
    title: '摩擦力方向与相对运动相反',
    body: '物体沿斜面下滑时，摩擦力沿斜面向上；用「初速度上滑」让它冲上斜面，摩擦力立刻反向、沿斜面向下。判断方向只看物体相对斜面往哪边动，与物体本身是上升还是下降无关。',
  },
  {
    title: '静止的物体也可能受摩擦力',
    body: '物体停在斜面上不动，并不代表没有摩擦力。此时摩擦力恰好与「让它想往下滑的那部分重力」等大反向，把物体按住；把倾角慢慢调小，会看到这个摩擦力读数一起变小。',
  },
  {
    title: '压力越大，摩擦力越大',
    body: '接触面越粗糙、物体对斜面的压力越大，摩擦力就越大。把质量滑块往上拖，物体对斜面的压力随之变大，摩擦力读数也跟着变大，这就是「搬重物更难按住」的道理。',
  },
  {
    title: '斜面越陡越容易下滑',
    body: '倾角增大时，物体压在斜面上的力变小，而沿斜面向下拽它的力变大，两头同时朝「容易下滑」的方向变化。所以陡坡比缓坡更难站稳。',
  },
  {
    title: '上滑比下滑更难',
    body: '物体上滑时，摩擦力和重力沿斜面的分力都朝下、方向一致，减速很快；下滑时两者方向相反，加速度小得多。同一条斜面，上去和下来的感受完全不同。',
  },
];

const FrictionInclinedPlane: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);
  const requestRef = useRef<number | null>(null);

  const [theta, setTheta] = useState(CONFIG.thetaDefault);
  const [mass, setMass] = useState(CONFIG.massDefault);
  const [phase, setPhase] = useState<Phase>('static');
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reachedBottom, setReachedBottom] = useState(false);
  const [forces, setForces] = useState<InclinedPlaneForces>(() =>
    calculateInclinedPlaneForces({
      mass: CONFIG.massDefault,
      g: CONFIG.g,
      mu: CONFIG.roughness,
      angleRad: (CONFIG.thetaDefault * Math.PI) / 180,
      isSliding: false,
    }),
  );

  const stateRef = useRef<SimState>({
    theta: CONFIG.thetaDefault,
    thetaRad: (CONFIG.thetaDefault * Math.PI) / 180,
    mass: CONFIG.massDefault,
    phase: 'static',
    blockPos: CONFIG.topPos,
    velocity: 0,
    playing: false,
    paused: false,
    reachedBottom: false,
    lastTs: null,
  });

  const snapRef = useRef<{
    plank: G;
    block: G;
    vecG: Path;
    vecN: Path;
    vecF: Path;
    labelG: Text;
    labelN: Text;
    labelF: Text;
  } | null>(null);

  const computeForces = useCallback((state: SimState, kinetic: boolean): InclinedPlaneForces => {
    const rising = state.phase === 'rising';
    return calculateInclinedPlaneForces({
      mass: state.mass,
      g: CONFIG.g,
      mu: CONFIG.roughness,
      angleRad: state.thetaRad,
      isSliding: kinetic && !rising,
      isRising: rising,
    });
  }, []);

  const draw = useCallback(() => {
    if (!snapRef.current) return;
    const { plank, block, vecG, vecN, vecF, labelG, labelN, labelF } = snapRef.current;
    const state = stateRef.current;
    const physics = computeForces(state, state.phase === 'sliding' || state.phase === 'rising');

    plank.transform(new Matrix().translate(CONFIG.pivotX, CONFIG.pivotY).rotate(state.theta, CONFIG.pivotX, CONFIG.pivotY));
    block.transform({ translateX: state.blockPos, translateY: 0 });

    const scale = CONFIG.vectorScale;
    const cx = 0;
    const cy = -7 - CONFIG.blockSize / 2;

    const gx = physics.Gx * scale;
    const gy = physics.Gy * scale;
    const nLen = physics.N * scale;
    const fLen = physics.f * scale;
    const frictionSign = state.phase === 'rising' ? 1 : -1;

    vecG.plot(`M${cx},${cy} l${gx},${gy}`);
    vecN.plot(`M${cx},${cy} l0,${-nLen}`);
    vecF.plot(`M${cx},${cy + CONFIG.blockSize / 2} l${frictionSign * fLen},0`);

    const offset = 14;
    const place = (label: Text, x: number, y: number) => {
      label.attr({ x, y });
      label.transform({ rotate: -state.theta, origin: [x, y] });
    };

    place(labelG, cx + gx, cy + gy + offset);
    place(labelN, cx, cy - nLen - offset);
    place(labelF, cx + frictionSign * (fLen + offset), cy + CONFIG.blockSize / 2);
  }, [computeForces]);

  const sync = useCallback(() => {
    const state = stateRef.current;
    const kinetic = state.phase === 'sliding' || state.phase === 'rising';
    setForces(computeForces(state, kinetic));
    setTheta(state.theta);
    setMass(state.mass);
    setPhase(state.phase);
    setPlaying(state.playing && !state.paused);
    setPaused(state.paused);
    setReachedBottom(state.reachedBottom);
  }, [computeForces]);

  const tick = useCallback(
    (ts: number) => {
      const state = stateRef.current;
      if (state.lastTs === null) state.lastTs = ts;
      const dt = Math.min((ts - state.lastTs) / 1000, 0.05);
      state.lastTs = ts;

      if (!state.paused) {
        if (state.phase === 'static') {
          if (state.playing) {
            state.theta = Math.min(CONFIG.maxAngle, state.theta + CONFIG.angleRate * dt);
            state.thetaRad = (state.theta * Math.PI) / 180;
            if (state.theta >= CONFIG.maxAngle) state.playing = false;
          }

          const check = computeForces(state, false);
          if (check.Gx > check.fMax) {
            state.phase = 'sliding';
            state.velocity = 0;
          }
        } else {
          const physics = computeForces(state, true);
          state.velocity += physics.accel * dt;
          state.blockPos += state.velocity * dt * CONFIG.pixelsPerMeter;

          if (state.phase === 'rising') {
            if (state.blockPos <= CONFIG.topPos) {
              state.blockPos = CONFIG.topPos;
              state.velocity = 0;
              const rest = computeForces(state, false);
              state.phase = rest.Gx > rest.fMax ? 'sliding' : 'static';
              if (state.phase === 'static') state.playing = false;
            } else if (state.velocity >= 0) {
              state.velocity = 0;
              const rest = computeForces(state, false);
              state.phase = rest.Gx > rest.fMax ? 'sliding' : 'static';
              if (state.phase === 'static') state.playing = false;
            }
          } else if (state.blockPos >= CONFIG.bottomPos) {
            state.blockPos = CONFIG.bottomPos;
            state.velocity = 0;
            state.playing = false;
            state.reachedBottom = true;
          }
        }
      }

      sync();
      draw();

      if (state.playing) {
        requestRef.current = requestAnimationFrame(tick);
      } else {
        requestRef.current = null;
      }
    },
    [computeForces, draw, sync],
  );

  const startLoop = useCallback(() => {
    if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
    stateRef.current.lastTs = null;
    requestRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const refresh = useCallback(() => {
    const state = stateRef.current;
    const check = computeForces(state, false);
    if (state.phase !== 'sliding' && state.phase !== 'rising') {
      state.phase = check.Gx > check.fMax ? 'sliding' : 'static';
    }
    state.lastTs = null;
    sync();
    draw();
  }, [computeForces, draw, sync]);

  useSVGScene(svgRef, (s) => {
    const staticLayer = s.group();
    const plankLayer = s.group();
    const blockLayer = s.group();

    staticLayer.add(
      s.line(50, CONFIG.pivotY, 650, CONFIG.pivotY).stroke({
        color: palette.objectStroke,
        width: 4,
        linecap: 'round',
      }),
    );
    staticLayer.add(s.circle(12).center(CONFIG.pivotX, CONFIG.pivotY).fill(palette.objectStroke));

    const plank = s.rect(CONFIG.plankLength, 14).move(-CONFIG.plankLength, -7).radius(3.5).attr({
      fill: palette.plank,
      stroke: palette.plankStroke,
      'stroke-width': 1.4,
    });
    plankLayer.add(plank);
    plankLayer.transform({ translate: [CONFIG.pivotX, CONFIG.pivotY] });

    const block = s
      .rect(CONFIG.blockSize, CONFIG.blockSize)
      .move(-CONFIG.blockSize / 2, -CONFIG.blockSize - 7)
      .attr({ fill: palette.object, stroke: palette.objectStroke, 'stroke-width': 1.4 });
    blockLayer.add(block);
    plankLayer.add(blockLayer);

    const createArrow = (color: string, opacity = 1) => {
      const marker = s
        .marker(9, 6, function (add) {
          add.path('M0,0 L0,6 L9,3 z').fill(color);
        })
        .ref(9, 3);

      return s
        .path('M0,0 L0,0')
        .stroke({ color, width: 2.8 })
        .marker('end', marker)
        .opacity(opacity);
    };

    const vecG = createArrow(palette.forceGravity);
    const vecN = createArrow(palette.forceNormal);
    const vecF = createArrow(palette.forceFriction);

    blockLayer.add(vecG).add(vecN).add(vecF);

    const createLabel = (text: string, color: string, opacity = 1) =>
      s
        .text(text)
        .move(0, 0)
        .attr({
          fill: color,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          'font-size': '16px',
          'font-weight': 'bold',
        })
        .opacity(opacity);

    const labelG = createLabel('G', palette.forceGravity);
    const labelN = createLabel('N', palette.forceNormal);
    const labelF = createLabel('f', palette.forceFriction);

    blockLayer.add(labelG).add(labelN).add(labelF);

    snapRef.current = { plank: plankLayer, block: blockLayer, vecG, vecN, vecF, labelG, labelN, labelF };

    draw();
  });

  useEffect(() => {
    return () => {
      if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const handleToggle = () => {
    const state = stateRef.current;
    if (state.playing && !state.paused) {
      state.paused = true;
      if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
      requestRef.current = null;
      sync();
      return;
    }

    if (state.playing && state.paused) {
      state.paused = false;
      sync();
      startLoop();
      return;
    }

    if (state.reachedBottom) {
      state.blockPos = CONFIG.topPos;
      state.velocity = 0;
      state.reachedBottom = false;
      state.phase = 'static';
    }
    if (state.phase === 'rising' && state.blockPos >= CONFIG.topPos) {
      state.phase = 'static';
    }

    state.playing = true;
    state.paused = false;
    sync();
    startLoop();
  };

  const handleReset = () => {
    if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
    requestRef.current = null;

    stateRef.current = {
      theta: CONFIG.thetaDefault,
      thetaRad: (CONFIG.thetaDefault * Math.PI) / 180,
      mass: CONFIG.massDefault,
      phase: 'static',
      blockPos: CONFIG.topPos,
      velocity: 0,
      playing: false,
      paused: false,
      reachedBottom: false,
      lastTs: null,
    };
    setMass(CONFIG.massDefault);
    refresh();
  };

  const handleThetaChange = (value: number) => {
    const state = stateRef.current;
    state.playing = false;
    state.paused = false;
    state.theta = value;
    state.thetaRad = (value * Math.PI) / 180;
    if (state.phase === 'sliding' || state.phase === 'rising') {
      state.phase = 'static';
      state.velocity = 0;
      state.blockPos = CONFIG.topPos;
      state.reachedBottom = false;
    }
    refresh();
  };

  const handleMassChange = (value: number) => {
    const state = stateRef.current;
    state.mass = value;
    refresh();
  };

  const handleRising = () => {
    const state = stateRef.current;
    state.playing = false;
    state.paused = false;
    state.blockPos = CONFIG.bottomPos;
    state.velocity = -CONFIG.risingSpeed;
    state.phase = 'rising';
    state.reachedBottom = false;
    state.playing = true;
    sync();
    startLoop();
  };

  const isKinetic = phase === 'sliding' || phase === 'rising';
  const phaseText = phase === 'sliding' && reachedBottom ? '到达底端' : PHASE_TEXT[phase];

  const kpiItems: KpiItem[] = [
    { label: '倾角 θ', value: `${theta.toFixed(1)}°` },
    { label: '支持力 N', value: `${forces.N.toFixed(1)} N`, color: palette.forceNormal, hint: '斜面受到的压力与它等大' },
    { label: '重力 G', value: `${forces.G.toFixed(1)} N`, color: palette.forceGravity, hint: `G = mg，m = ${mass.toFixed(0)} kg` },
    { label: '摩擦力 f', value: `${forces.f.toFixed(1)} N`, color: palette.forceFriction },
    {
      label: '运动状态',
      value: phaseText,
      hint: isKinetic ? '摩擦力与相对运动方向相反' : '摩擦力与下滑趋势相反',
    },
  ];

  const chipTone =
    phase === 'sliding'
      ? 'bg-red-100 text-red-700'
      : phase === 'rising'
        ? 'bg-sky-100 text-sky-700'
        : 'bg-white/90 text-slate-700';

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="斜面上的三个力" variant="slate">
            物体在斜面上受三个力：竖直向下的重力 G、垂直斜面向上的支持力 N、沿斜面的摩擦力 f。画布上把这三个力都画了出来，拖动倾角可以看到它们的长短变化。
          </PrincipleCard>
          <PrincipleCard title="摩擦力方向" variant="slate">
            摩擦力的方向总与物体相对斜面的运动方向相反。物体下滑时摩擦力沿斜面向上；点「初速度上滑」，摩擦力立刻反向、沿斜面向下。
          </PrincipleCard>
          <PrincipleCard title="影响摩擦力大小的因素" variant="slate">
            摩擦力的大小与物体对斜面的压力、接触面的粗糙程度有关。压力越大、接触面越粗糙，摩擦力越大。把质量滑块往上拖，支持力读数变大，摩擦力读数也随之变大。
          </PrincipleCard>
          <PrincipleCard title="静止时也有摩擦力" variant="slate">
            物体停在斜面上不动时，摩擦力并不为零，它恰好与让物体下滑的力等大反向。倾角越小，这个摩擦力越小；倾角大到一定程度，物体就滑下去了。
          </PrincipleCard>
        </>
      }
      reference={
        <>
          参考常量：重力 G = {forces.G.toFixed(1)} N ｜ 支持力 N = {forces.N.toFixed(1)} N（G 由质量与 g 决定，N 随倾角变化，此处不再重复进入 KPI）
        </>
      }
      extra={
        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-3 text-sm flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-muted-foreground">延伸阅读：</span>
            <Link className="text-primary underline-offset-4 hover:underline" to="/lever-balance/">
              杠杆平衡条件
            </Link>
            <Link className="text-primary underline-offset-4 hover:underline" to="/falling-ball/">
              球体落液受力分析
            </Link>
          </div>

          <div className="rounded-lg border p-4 space-y-3">
            <h2 className="text-lg font-semibold">实验考点速查</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {EXAM_TIPS.map((tip) => (
                <article key={tip.title} className="rounded-md border bg-card p-3">
                  <h3 className="font-medium">{tip.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{tip.body}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox="0 0 700 500">
          <div className={`absolute left-4 top-4 rounded px-2 py-1 text-sm font-bold ${chipTone}`}>
            {phaseText}
            {phase === 'rising' ? '：摩擦力已反向' : ''}
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">拖动倾角滑块</span>接管运动，或点自动演示与「初速度上滑」，观察摩擦力方向的反转。
          </OperationHint>
          <h3 className="font-semibold text-lg">实验控制</h3>
          <DemoControls
            isPlaying={playing}
            onToggle={handleToggle}
            onReset={handleReset}
            playLabel={paused ? '继续' : '自动演示'}
            hoverTip="点击自动演示，倾角会从 0° 匀速抬升。"
          />

          <div className="space-y-3">
            <ParamSlider
              label="倾角 θ"
              value={theta}
              min={0}
              max={CONFIG.maxAngle}
              step={1}
              onValueChange={handleThetaChange}
              formatValue={(v) => `${v.toFixed(0)}°`}
            />
            <ParamSlider
              label="物体质量 m"
              value={mass}
              min={CONFIG.massMin}
              max={CONFIG.massMax}
              step={1}
              onValueChange={handleMassChange}
              formatValue={(v) => `${v.toFixed(0)} kg`}
            />
          </div>

          <button
            type="button"
            onClick={handleRising}
            className="flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            <ArrowUp className="h-4 w-4" /> 初速度上滑
          </button>
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default FrictionInclinedPlane;