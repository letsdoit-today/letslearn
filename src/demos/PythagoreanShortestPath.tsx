import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useSEO } from '@/hooks/useSEO';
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
import { roundTo } from '@/lib/math/quadratic';

const SLUG = 'pythagorean-shortest-path';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

type Mode = 'unfold' | 'fold';

const DIM_MIN = 1;
const DIM_MAX = 8;
const DIM_STEP = 1;

const DEFAULT_A = 3;
const DEFAULT_B = 4;
const DEFAULT_C = 5;

const fmt = (value: number): string => String(roundTo(value, 2));
const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);

interface SceneState {
  mode: Mode;
  a: number;
  b: number;
  c: number;
  optionIndex: number;
  progress: number;
  w: number;
  h: number;
  e: number;
  foldProgress: number;
}

const unfoldOptions = (a: number, b: number, c: number) => [
  { x: a, y: b, z: c, label: '长 + 宽，配高', expr: '(a+b)²+c²' },
  { x: a, y: c, z: b, label: '长 + 高，配宽', expr: '(a+c)²+b²' },
  { x: b, y: c, z: a, label: '宽 + 高，配长', expr: '(b+c)²+a²' },
];

const foldX = (w: number, e: number): number => (w * w + e * e) / (2 * w);

const tRange = (origin: number, dir: number, lo: number, hi: number): [number, number] => {
  if (Math.abs(dir) < 1e-9) return [-Infinity, Infinity];
  const a = (lo - origin) / dir;
  const b = (hi - origin) / dir;
  return a < b ? [a, b] : [b, a];
};

type Vec2 = [number, number];

const clipHalfPlane = (poly: Vec2[], mx: number, my: number, nx: number, ny: number): Vec2[] => {
  const f = (p: Vec2): number => (p[0] - mx) * nx + (p[1] - my) * ny;
  const out: Vec2[] = [];
  for (let i = 0; i < poly.length; i += 1) {
    const cur = poly[i];
    const next = poly[(i + 1) % poly.length];
    const fc = f(cur);
    const fn = f(next);
    if (fc <= 1e-9) out.push(cur);
    if ((fc < -1e-9 && fn > 1e-9) || (fc > 1e-9 && fn < -1e-9)) {
      const t = fc / (fc - fn);
      out.push([cur[0] + (next[0] - cur[0]) * t, cur[1] + (next[1] - cur[1]) * t]);
    }
  }
  return out;
};

const makeQuad = (color: string, opacity: number): THREE.Mesh => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const material = new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.05,
    flatShading: true,
  });
  return new THREE.Mesh(geometry, material);
};

const setQuad = (mesh: THREE.Mesh, points: [number, number, number][]): void => {
  const attr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  points.forEach((point, i) => attr.setXYZ(i, point[0], point[1], point[2]));
  attr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
};

const makeLine = (color: string, count = 2): THREE.Line => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color }));
};

const setLine = (line: THREE.Line, points: [number, number, number][]): void => {
  const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
  points.forEach((point, i) => attr.setXYZ(i, point[0], point[1], point[2]));
  attr.needsUpdate = true;
};
interface Handle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  content: THREE.Group;
  unfold: {
    group: THREE.Group;
    panelA: THREE.Mesh;
    panelB: THREE.Mesh;
    pathA: THREE.Line;
    pathB: THREE.Line;
    crease: THREE.Line;
    crossMark: THREE.Mesh;
  };
  fold: {
    group: THREE.Group;
    paper: THREE.Mesh;
    flapPivot: THREE.Group;
    flap: THREE.Mesh;
    outline: THREE.Line;
    crease: THREE.Line;
    mirror: THREE.Line;
    legs: THREE.Line[];
    mirrorEnd: THREE.Mesh;
  };
  foldSig: string;
}

const updateUnfold = (handle: Handle, state: SceneState): void => {
  const { x, y, z } = unfoldOptions(state.a, state.b, state.c)[state.optionIndex];
  const theta = (1 - state.progress) * (Math.PI / 2);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  setQuad(handle.unfold.panelA, [
    [0, 0, 0],
    [x, 0, 0],
    [x, z, 0],
    [0, z, 0],
  ]);
  setQuad(handle.unfold.panelB, [
    [x, 0, 0],
    [x + y * cos, 0, y * sin],
    [x + y * cos, z, y * sin],
    [x, z, 0],
  ]);

  const cross = (z * x) / (x + y);
  setLine(handle.unfold.pathA, [
    [0, 0, 0],
    [x, cross, 0],
    [x, cross, 0],
  ]);
  setLine(handle.unfold.pathB, [
    [x, cross, 0],
    [x + y * cos, z, y * sin],
    [x + y * cos, z, y * sin],
  ]);
  setLine(handle.unfold.crease, [
    [x, 0, 0],
    [x, z, 0],
    [x, z, 0],
  ]);
  handle.unfold.crossMark.position.set(x, cross, 0);
};

const updateFold = (handle: Handle, state: SceneState): void => {
  const w = state.w;
  const h = state.h;
  const e = Math.min(state.e, Math.min(w, h));
  const fx = foldX(w, e);

  setLine(handle.fold.outline, [
    [0, 0, 0],
    [w, 0, 0],
    [w, h, 0],
    [0, h, 0],
    [0, 0, 0],
  ]);
  setLine(handle.fold.mirror, [
    [0, 0, 0],
    [w, e, 0],
    [w, e, 0],
  ]);
  handle.fold.mirrorEnd.position.set(w, e, 0);

  const dirLen = hypot(e, w) || 1;
  const dx = -e / dirLen;
  const dy = w / dirLen;
  const tx = tRange(fx, dx, 0, w);
  const ty = tRange(0, dy, 0, h);
  const t0 = Math.max(tx[0], ty[0]);
  const t1 = Math.min(tx[1], ty[1]);
  setLine(handle.fold.crease, [
    [fx + dx * t0, dy * t0, 0],
    [fx + dx * t1, dy * t1, 0],
    [fx + dx * t1, dy * t1, 0],
  ]);

  setLine(handle.fold.legs[0], [
    [fx, 0, 0],
    [w, 0, 0],
    [w, 0, 0],
  ]);
  setLine(handle.fold.legs[1], [
    [w, 0, 0],
    [w, e, 0],
    [w, e, 0],
  ]);
  setLine(handle.fold.legs[2], [
    [w, e, 0],
    [fx, 0, 0],
    [fx, 0, 0],
  ]);

  const sig = `${w}|${h}|${e}`;
  if (handle.foldSig !== sig) {
    const rect: Vec2[] = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ];
    const swap = (mesh: THREE.Mesh, pts: Vec2[]) => {
      mesh.geometry.dispose();
      if (pts.length < 3) {
        mesh.geometry = new THREE.BufferGeometry();
        return;
      }
      const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])))
      mesh.geometry = new THREE.ShapeGeometry(shape);
    };
    swap(handle.fold.flap, clipHalfPlane(rect, w / 2, e / 2, -w, -e));
    swap(handle.fold.paper, clipHalfPlane(rect, w / 2, e / 2, w, e));
    handle.foldSig = sig;
  }

  handle.fold.flapPivot.position.set(fx, 0, 0);
  handle.fold.flap.position.set(-fx, 0, 0);
  const axis = new THREE.Vector3(-e, w, 0).normalize();
  handle.fold.flapPivot.setRotationFromAxisAngle(axis, state.foldProgress * Math.PI);
};

const layoutContent = (handle: Handle, state: SceneState): void => {
  let fullX: number;
  let fullY: number;
  let fullZ: number;
  let curX: number;
  let curY: number;
  let curZ: number;
  if (state.mode === 'unfold') {
    const { x, y, z } = unfoldOptions(state.a, state.b, state.c)[state.optionIndex];
    const theta = (1 - state.progress) * (Math.PI / 2);
    fullX = x + y;
    fullY = Math.max(z, y);
    fullZ = y;
    curX = x + y * Math.cos(theta);
    curY = Math.max(z, y * Math.sin(theta));
    curZ = y * Math.sin(theta);
  } else {
    fullX = state.w;
    fullY = state.h;
    fullZ = 0;
    curX = state.w;
    curY = state.h;
    curZ = 0;
  }
  const scale = 8 / Math.max(fullX, fullY, fullZ, 1);
  handle.content.scale.setScalar(scale);
  handle.content.position.set((-curX / 2) * scale, (-curY / 2) * scale, (-curZ / 2) * scale);
};

const updateScene = (handle: Handle, state: SceneState): void => {
  handle.unfold.group.visible = state.mode === 'unfold';
  handle.fold.group.visible = state.mode === 'fold';
  if (state.mode === 'unfold') updateUnfold(handle, state);
  else updateFold(handle, state);
  layoutContent(handle, state);
};
const PythagoreanShortestPath = () => {
  useSEO(buildDemoSEO(SLUG));

  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<Handle | null>(null);

  const [webglOk, setWebglOk] = useState(true);
  const [mode, setMode] = useState<Mode>('unfold');
  const [a, setA] = useState(DEFAULT_A);
  const [b, setB] = useState(DEFAULT_B);
  const [c, setC] = useState(DEFAULT_C);
  const [optionIndex, setOptionIndex] = useState(0);
  const [progress, setProgress] = useState(1);
  const [w, setW] = useState(8);
  const [h, setH] = useState(6);
  const [e, setE] = useState(4);
  const [foldProgress, setFoldProgress] = useState(0.4);

  const eMax = Math.min(h, w);

  const stateRef = useRef<SceneState>({
    mode,
    a,
    b,
    c,
    optionIndex,
    progress,
    w,
    h,
    e,
    foldProgress,
  });

  useEffect(() => {
    stateRef.current = { mode, a, b, c, optionIndex, progress, w, h, e, foldProgress };
  }, [mode, a, b, c, optionIndex, progress, w, h, e, foldProgress]);

  useEffect(() => {
    if (e > eMax) setE(eMax);
  }, [e, eMax]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setWebglOk(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.canvasBg);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

    const content = new THREE.Group();
    scene.add(content);

    scene.add(new THREE.AmbientLight(0xffffff, 0.82));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(6, 12, 10);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
    fillLight.position.set(-8, -6, 6);
    scene.add(fillLight);

    const unfoldGroup = new THREE.Group();
    const panelA = makeQuad(palette.geoSquareA, 0.86);
    const panelB = makeQuad(palette.geoSquareB, 0.86);
    const pathA = makeLine(palette.geoPathBest, 3);
    const pathB = makeLine(palette.geoPathBest, 3);
    const unfoldCrease = makeLine(palette.geoFold, 3);
    const crossMark = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshBasicMaterial({ color: palette.geoPathBest }),
    );
    unfoldGroup.add(panelA, panelB, pathA, pathB, unfoldCrease, crossMark);

    const foldGroup = new THREE.Group();
    const paper = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({
        color: palette.geoTriangle,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        roughness: 0.7,
        metalness: 0.05,
      }),
    );
    const flapPivot = new THREE.Group();
    const flap = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({
        color: palette.geoFold,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        roughness: 0.5,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    flapPivot.add(flap);
    const outline = makeLine(palette.objectStroke, 5);
    const foldCrease = makeLine(palette.geoRightAngle, 3);
    const mirror = makeLine(palette.geoPathAlt, 3);
    const legs = [
      makeLine(palette.geoSquareA, 3),
      makeLine(palette.geoSquareB, 3),
      makeLine(palette.geoHypotenuse, 3),
    ];
    const mirrorEnd = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshBasicMaterial({ color: palette.geoPathAlt }),
    );
    foldGroup.add(paper, flapPivot, outline, foldCrease, mirror, mirrorEnd, ...legs);

    content.add(unfoldGroup, foldGroup);

    const handle: Handle = {
      renderer,
      scene,
      camera,
      content,
      unfold: { group: unfoldGroup, panelA, panelB, pathA, pathB, crease: unfoldCrease, crossMark },
      fold: {
        group: foldGroup,
        paper,
        flapPivot,
        flap,
        outline,
        crease: foldCrease,
        mirror,
        legs,
        mirrorEnd,
      },
      foldSig: '',
    };
    handleRef.current = handle;
    const orbit = { azimuth: -1.2, polar: 0.95, radius: 17 };

    const applyCamera = () => {
      const sp = Math.sin(orbit.polar);
      camera.position.set(
        orbit.radius * sp * Math.cos(orbit.azimuth),
        orbit.radius * sp * Math.sin(orbit.azimuth),
        orbit.radius * Math.cos(orbit.polar),
      );
      camera.lookAt(0, 0, 0);
    };

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    applyCamera();

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      orbit.azimuth -= dx * 0.008;
      orbit.polar = Math.min(1.45, Math.max(0.25, orbit.polar - dy * 0.006));
      applyCamera();
    };
    const onPointerUp = () => {
      dragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      updateScene(handle, stateRef.current);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else if (material) material.dispose();
      });
      renderer.dispose();
      if (dom.parentElement === host) host.removeChild(dom);
      handleRef.current = null;
    };
  }, []);

  const options = useMemo(() => unfoldOptions(a, b, c), [a, b, c]);
  const current = options[optionIndex];
  const candidates = options.map((item) => hypot(item.x + item.y, item.z));
  const bestIndex = candidates.indexOf(Math.min(...candidates));

  const flatLength = hypot(current.x + current.y, current.z);
  const cross = (current.z * current.x) / (current.x + current.y);
  const segOne = hypot(current.x, cross);
  const segTwo = hypot(current.y, current.z - cross);

  const eEff = Math.min(e, eMax);
  const fx = foldX(w, eEff);
  const fb = w - fx;
  const foldedA = hypot(fb, eEff);
  const kpiItems: KpiItem[] =
    mode === 'unfold'
      ? [
          { label: '展开后的直线距离', value: fmt(flatLength), color: palette.geoPathBest },
          {
            label: '三种展开的最小值',
            value: fmt(Math.min(...candidates)),
            hint: `第 ${bestIndex + 1} 种展开最短`,
          },
          {
            label: '折点离底面的高度',
            value: fmt(cross),
            hint: `接触棱长 ${fmt(current.z)}`,
          },
          {
            label: '两段路径',
            value: `${fmt(segOne)} + ${fmt(segTwo)}`,
            color: palette.geoPathAlt,
          },
        ]
      : [
          { label: '折痕落点 P 的位置', value: fmt(fx), color: palette.geoFold },
          { label: '折叠后 PA = PB', value: fmt(foldedA), color: palette.geoPathBest },
          { label: '右下角剩余段', value: fmt(fb), color: palette.geoSquareA },
          {
            label: 'fx² 的勾股校验',
            value: fmt(fx * fx),
            hint: `fb² + e² = ${fmt(fb * fb + eEff * eEff)}`,
            color: palette.geoPathAlt,
          },
        ];

  const legendItems =
    mode === 'unfold'
      ? [
          { label: '底面', color: palette.geoSquareA },
          { label: '侧面', color: palette.geoSquareB },
          { label: '展开后的最短路径', color: palette.geoPathBest },
          { label: '展开折痕', color: palette.geoFold },
        ]
      : [
          { label: '纸片', color: palette.geoTriangle },
          { label: '被折叠的部分', color: palette.geoFold },
          { label: '折痕', color: palette.geoRightAngle },
          { label: '到 B 点的连线', color: palette.geoPathAlt },
        ];

  const presetUnfold = [
    { label: '3-4-5', a: 3, b: 4, c: 5 },
    { label: '2-3-6', a: 2, b: 3, c: 6 },
    { label: '4-4-7', a: 4, b: 4, c: 7 },
  ];

  const resetAll = () => {
    setA(DEFAULT_A);
    setB(DEFAULT_B);
    setC(DEFAULT_C);
    setOptionIndex(0);
    setProgress(1);
    setW(8);
    setH(6);
    setE(4);
    setFoldProgress(0.4);
  };

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="把表面展开成平面">
            长方体表面上爬行的最短路径，难点在于路径要贴着表面走。把需要经过的侧面绕棱展开到与底面
            同一个平面里，路径就变成平面上的线段；平面上两点之间线段最短，所以展开后的直线长度就是
            这条表面路径的最短值。
          </PrincipleCard>
          <PrincipleCard title="为什么只有三种展开方式">
            从起点所在的面出发，终点所在的面可以接在三条不同的棱上，接在不同棱上得到的展开图边长组合
            分别是 (a+b)²+c²、(a+c)²+b²、(b+c)²+a²。三种组合算出的距离不同，必须逐一比较，取最小的
            那个才是真正的最短路径。
          </PrincipleCard>
          <PrincipleCard title="折痕为什么是垂直平分线">
            折叠是一种轴对称变换，折痕上每个点到被折叠点的距离，和到折叠后落点的距离相等。当右下角
            的点 B 折到左下角 A 时，折痕就是线段 AB 的垂直平分线，所以折痕与底边的交点 P 满足
            PA = PB。
          </PrincipleCard>
          <PrincipleCard title="折叠题的勾股方程">
            设折痕落点 P 到底边右端距离为 fb，被折的竖直段长为 e，则 PB 由勾股定理是
            √(fb² + e²)。又 PA = PB 且 PA = w − fb，于是 w − fb = √(fb² + e²)，
            平方后解出 fb = (w² − e²) / (2w)，即落点位置 (w² + e²) / (2w)。
          </PrincipleCard>
          <PrincipleCard title="三维视角怎么调">
            画布可以按住拖动，左右转是绕竖直轴旋转，上下拖是抬高或压低视线。展开模式下把进度调到
            0 是折好的立体盒子，调到 1 是摊平的展开图；折叠模式下把折叠进度从 0 推到 1，
            就能看到右下角那片纸真正翻折过去压在 A 点上。
          </PrincipleCard>
        </>
      }
      reference="长方体表面最短路径的核心是「展开成平面，直线最短」，三种展开对应三条不同的棱；折叠题型则利用折痕是垂直平分线，得到 PA = PB，再用勾股定理列出一元二次方程求出折痕落点。"
    >
      <DemoMain>
        <SimulationCanvas>
          <div ref={hostRef} className="relative w-full h-[clamp(280px,50vh,520px)]">
            {webglOk ? null : (
              <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">
                当前环境未启用 WebGL，无法渲染三维演示
              </div>
            )}
          </div>
        </SimulationCanvas>
        <CanvasLegend
          items={legendItems}
          note={
            mode === 'unfold'
              ? '按住画布拖动可旋转视角；进度 0 是立体盒子，进度 1 是摊平的展开图'
              : '按住画布拖动可旋转视角；折叠进度推到 1 时 B 点正好落在 A 点'
          }
        />
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="hand">
            <span className="font-semibold">按住画布拖动可旋转视角</span>；拖动展开或折叠进度滑块，观察最短路径如何摊平到同一平面。
          </OperationHint>
          <h3 className="font-semibold text-lg">演示模式</h3>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={mode === 'unfold' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMode('unfold')}
            >
              表面展开
            </Button>
            <Button
              variant={mode === 'fold' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMode('fold')}
            >
              纸片折叠
            </Button>
          </div>
          <div className="text-sm text-muted-foreground">
            {mode === 'unfold'
              ? '先看立体盒子，再把侧面绕棱展开，路径变成一条直线。'
              : '先看平面纸片，再把右下角折到左下角，用折痕求位置。'}
          </div>
        </div>

        {mode === 'unfold' ? (
          <>
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">长方体三边</h3>
              <div className="grid grid-cols-3 gap-2">
                {presetUnfold.map((item) => (
                  <Button
                    key={item.label}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setA(item.a);
                      setB(item.b);
                      setC(item.c);
                    }}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
              <div className="space-y-3">
                <ParamSlider
                  label="长 a"
                  value={a}
                  min={DIM_MIN}
                  max={DIM_MAX}
                  step={DIM_STEP}
                  onValueChange={setA}
                  formatValue={(v) => fmt(v)}
                />
                <ParamSlider
                  label="宽 b"
                  value={b}
                  min={DIM_MIN}
                  max={DIM_MAX}
                  step={DIM_STEP}
                  onValueChange={setB}
                  formatValue={(v) => fmt(v)}
                />
                <ParamSlider
                  label="高 c"
                  value={c}
                  min={DIM_MIN}
                  max={DIM_MAX}
                  step={DIM_STEP}
                  onValueChange={setC}
                  formatValue={(v) => fmt(v)}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg">展开方式</h3>
              <div className="grid grid-cols-1 gap-2">
                {options.map((item, index) => (
                  <Button
                    key={item.expr}
                    variant={optionIndex === index ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setOptionIndex(index)}
                  >
                    {item.expr} · {item.label}
                  </Button>
                ))}
              </div>
              <ParamSlider
                label="展开进度"
                value={progress}
                min={0}
                max={1}
                step={0.01}
                onValueChange={setProgress}
                formatValue={(v) => `${Math.round(v * 100)}%`}
              />
            </div>
          </>
        ) : (
          <>
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">纸片与折叠点</h3>
              <div className="space-y-3">
                <ParamSlider
                  label="纸片宽 w"
                  value={w}
                  min={4}
                  max={12}
                  step={1}
                  onValueChange={setW}
                  formatValue={(v) => fmt(v)}
                />
                <ParamSlider
                  label="纸片高 h"
                  value={h}
                  min={3}
                  max={10}
                  step={1}
                  onValueChange={setH}
                  formatValue={(v) => fmt(v)}
                />
                <ParamSlider
                  label="折点高度 e"
                  value={eEff}
                  min={1}
                  max={eMax}
                  step={1}
                  onValueChange={setE}
                  formatValue={(v) => fmt(v)}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg">折叠进度</h3>
              <ParamSlider
                label="折叠进度"
                value={foldProgress}
                min={0}
                max={1}
                step={0.01}
                onValueChange={setFoldProgress}
                formatValue={(v) => `${Math.round(v * 100)}%`}
              />
              <div className="text-sm text-muted-foreground">
                折痕落在底边 x = {fmt(fx)} 处，此时 PA = PB = {fmt(foldedA)}，
                右下角剩下 {fmt(fb)}，三者满足 {fmt(fb)}² + {fmt(eEff)}² = {fmt(foldedA)}²。
              </div>
            </div>
          </>
        )}

        <Button variant="outline" onClick={resetAll}>
          恢复默认
        </Button>
      </DemoSidebar>
    </DemoPage>
  );
};

export default PythagoreanShortestPath;