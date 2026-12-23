import { useRef, useState, useCallback, useEffect } from 'react';
import type { G, Path, Polygon, Text, Circle } from '@svgdotjs/svg.js';
import { Matrix } from '@svgdotjs/svg.js';
import { useSEO } from '@/hooks/useSEO';
import { useSVGScene } from '@/hooks/useSVGScene';
import { DemoPage, SimulationCanvas, DemoSidebar } from '@/components/demo/DemoPage';
import { OperationHint } from '@/components/demo/OperationHint';
import { DemoMain } from '@/components/demo/DemoMain';
import { KpiBar, type KpiItem } from '@/components/demo/KpiBar';
import { DemoControls } from '@/components/demo/DemoControls';
import { ParamSlider } from '@/components/demo/ParamSlider';
import { PrincipleCard } from '@/components/demo/PrincipleCard';
import { buildDemoSEO, getDemoBySlug } from '@/lib/Meta';
import { palette } from '@/lib/palette';

const SLUG = 'kepler-telescope';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const CONFIG = {
  width: 800,
  height: 500,
  centerY: 250,
  axisLeft: 8,
  objX: 200,
  objLensWidth: 26,
  objLensHeight: 200,
  eyeLensWidth: 18,
  eyeLensHeight: 120,
  tanTheta: 0.15,
  fObjDefault: 200,
  fObjMin: 120,
  fObjMax: 300,
  fObjStep: 10,
  fEyeDefault: 50,
  fEyeMin: 50,
  fEyeMax: 100,
  fEyeStep: 5,
  animStep: 2,
};

interface SceneRef {
  eyepiece: G;
  f1PrimeDot: Circle;
  f1PrimeLabel: Text;
  f2PrimeDot: Circle;
  f2PrimeLabel: Text;
  dimF1: Path;
  dimF1Label: Text;
  dimF2: Path;
  dimF2Label: Text;
  imgLine: Path;
  imgHead: Polygon;
  imgLabel: Text;
  emergentLabel: Text;
  rays: {
    objCenter: Path;
    objFocal: Path;
    eyeCenter: Path;
    eyeFocal: Path;
  };
}

const KeplerTelescope: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));

  const svgRef = useRef<SVGSVGElement>(null);

  const [fObj, setFObj] = useState(CONFIG.fObjDefault);
  const [fEye, setFEye] = useState(CONFIG.fEyeDefault);
  const [animating, setAnimating] = useState(false);

  const stateRef = useRef({
    fObj: CONFIG.fObjDefault,
    fEye: CONFIG.fEyeDefault,
    animating: false,
    dir: 1,
  });

  const requestRef = useRef<number>();
  const snapRef = useRef<SceneRef | null>(null);

  const updateScene = useCallback((nextFObj: number, nextFEye: number) => {
    const snap = snapRef.current;
    if (!snap) return;

    const cy = CONFIG.centerY;
    const xImg = CONFIG.objX + nextFObj;
    const xEye = xImg + nextFEye;
    const hImg = nextFObj * CONFIG.tanTheta;
    const M = nextFObj / nextFEye;
    const tanThetaPrime = M * CONFIG.tanTheta;
    const rightX = CONFIG.width - 8;
    const imgTopY = cy + hImg;

    snap.eyepiece.transform(new Matrix().translate(xEye, cy));

    snap.f1PrimeDot.center(xImg, cy);
    snap.f1PrimeLabel.attr({ x: xImg, y: cy - 10 });
    snap.f2PrimeDot.center(xEye + nextFEye, cy);
    snap.f2PrimeLabel.attr({ x: xEye + nextFEye, y: cy - 10 });

    const dimY = cy + 118;
    snap.dimF1.plot(`M${CONFIG.objX},${dimY} L${xImg},${dimY}`);
    snap.dimF1Label.attr({ x: (CONFIG.objX + xImg) / 2, y: dimY - 6 });
    snap.dimF2.plot(`M${xImg},${dimY} L${xEye},${dimY}`);
    snap.dimF2Label.attr({ x: (xImg + xEye) / 2, y: dimY - 6 });

    snap.imgLine.plot(`M${xImg},${cy} L${xImg},${imgTopY}`);
    snap.imgHead.plot([[xImg - 5, imgTopY], [xImg + 5, imgTopY], [xImg, imgTopY + 10]]);
    snap.imgLabel.attr({ x: xImg, y: imgTopY + 24 });
    snap.emergentLabel.text(`出射平行光，视角放大 ${M.toFixed(1)}×`);

    const leftY1 = cy + CONFIG.tanTheta * (CONFIG.axisLeft - CONFIG.objX);
    snap.rays.objCenter.plot(`M${CONFIG.axisLeft},${leftY1} L${xImg},${imgTopY}`);

    const leftY2 = cy + CONFIG.tanTheta * (CONFIG.axisLeft - (CONFIG.objX - nextFObj));
    snap.rays.objFocal.plot(`M${CONFIG.axisLeft},${leftY2} L${CONFIG.objX},${imgTopY} L${xImg},${imgTopY}`);

    const eyeFocalEndY = cy - tanThetaPrime * (rightX - xEye - nextFEye);
    snap.rays.eyeFocal.plot(`M${xImg},${imgTopY} L${xEye},${imgTopY} L${xEye + nextFEye},${cy} L${rightX},${eyeFocalEndY}`);

    const eyeCenterEndY = cy - tanThetaPrime * (rightX - xEye);
    snap.rays.eyeCenter.plot(`M${xImg},${imgTopY} L${rightX},${eyeCenterEndY}`);
  }, []);

  const animate = useCallback(() => {
    const st = stateRef.current;
    if (!st.animating) return;

    let nextF = st.fObj + st.dir * CONFIG.animStep;
    if (nextF >= CONFIG.fObjMax) {
      nextF = CONFIG.fObjMax;
      st.dir = -1;
    } else if (nextF <= CONFIG.fObjMin) {
      nextF = CONFIG.fObjMin;
      st.dir = 1;
    }

    st.fObj = nextF;
    setFObj(nextF);
    updateScene(nextF, st.fEye);

    requestRef.current = requestAnimationFrame(animate);
  }, [updateScene]);

  useEffect(() => {
    if (animating) {
      requestRef.current = requestAnimationFrame(animate);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animating, animate]);

  useSVGScene(svgRef, (s) => {
    const cy = CONFIG.centerY;
    const rightX = CONFIG.width - 8;

    s.line(CONFIG.axisLeft, cy, rightX, cy)
      .stroke({ color: palette.reference, width: 1.5, dasharray: '6,5' });

    const objX = CONFIG.objX;
    s.ellipse(CONFIG.objLensWidth, CONFIG.objLensHeight)
      .center(objX, cy)
      .fill({ color: palette.lensGlass, opacity: 0.5 })
      .stroke({ color: palette.reference, width: 2 });
    s.line(objX, cy - CONFIG.objLensHeight / 2, objX, cy + CONFIG.objLensHeight / 2)
      .stroke({ color: palette.reference, width: 1, dasharray: '2,2', opacity: 0.5 });
    s.text('物镜（长焦距 f₁）')
      .attr({ x: objX, y: cy - CONFIG.objLensHeight / 2 - 12, 'text-anchor': 'middle' })
      .fill(palette.canvasText)
      .font({ size: '12px', weight: 'bold' });

    const eyepiece = s.group();
    eyepiece.ellipse(CONFIG.eyeLensWidth, CONFIG.eyeLensHeight)
      .center(0, 0)
      .fill({ color: palette.lensGlass, opacity: 0.5 })
      .stroke({ color: palette.reference, width: 2 });
    eyepiece.line(0, -CONFIG.eyeLensHeight / 2, 0, CONFIG.eyeLensHeight / 2)
      .stroke({ color: palette.reference, width: 1, dasharray: '2,2', opacity: 0.5 });
    eyepiece.text('目镜（短焦距 f₂）')
      .attr({ x: 0, y: -CONFIG.eyeLensHeight / 2 - 12, 'text-anchor': 'middle' })
      .fill(palette.canvasText)
      .font({ size: '12px', weight: 'bold' });

    const objArrowX = 26;
    s.group()
      .move(objArrowX, cy)
      .add(s.line(0, 0, 0, -36).stroke({ color: palette.object, width: 4, linecap: 'round' }))
      .add(s.polygon('-6,-36 6,-36 0,-48').fill(palette.object));
    s.text('远处物体（正立）')
      .attr({ x: CONFIG.axisLeft, y: cy - 56, 'text-anchor': 'start' })
      .fill(palette.canvasText)
      .font({ size: '12px' });
    s.text('平行光入射')
      .attr({ x: 70, y: cy + 62, 'text-anchor': 'start' })
      .fill(palette.reference)
      .font({ size: '12px' });

    const f1PrimeDot = s.circle(7).center(CONFIG.objX + CONFIG.fObjDefault, cy).fill(palette.canvasText);
    const f1PrimeLabel = s
      .text('F₁′＝F₂')
      .attr({ x: CONFIG.objX + CONFIG.fObjDefault, y: cy - 10, 'text-anchor': 'middle' })
      .fill(palette.canvasText)
      .font({ size: '12px' });
    const f2PrimeDot = s.circle(7).center(CONFIG.objX + CONFIG.fObjDefault + CONFIG.fEyeDefault, cy).fill(palette.canvasText);
    const f2PrimeLabel = s
      .text('F₂′')
      .attr({ x: CONFIG.objX + CONFIG.fObjDefault + CONFIG.fEyeDefault, y: cy - 10, 'text-anchor': 'middle' })
      .fill(palette.canvasText)
      .font({ size: '12px' });

    const dimY = cy + 118;
    const dimF1 = s.path('').stroke({ color: palette.reference, width: 1.5 }).fill('none');
    const dimF1Label = s
      .text('f₁')
      .attr({ x: 0, y: dimY - 6, 'text-anchor': 'middle' })
      .fill(palette.reference)
      .font({ size: '12px' });
    const dimF2 = s.path('').stroke({ color: palette.reference, width: 1.5 }).fill('none');
    const dimF2Label = s
      .text('f₂')
      .attr({ x: 0, y: dimY - 6, 'text-anchor': 'middle' })
      .fill(palette.reference)
      .font({ size: '12px' });

    const imgLine = s.path('').stroke({ color: palette.object, width: 4, linecap: 'round' }).fill('none');
    const imgHead = s.polygon().fill(palette.object);
    const imgLabel = s
      .text('中间实像（倒立）')
      .attr({ x: 0, y: 0, 'text-anchor': 'middle' })
      .fill(palette.object)
      .font({ size: '12px', weight: 'bold' });

    const emergentLabel = s
      .text('')
      .attr({ x: 700, y: cy - 166, 'text-anchor': 'middle' })
      .fill(palette.canvasText)
      .font({ size: '12px' });

    const rayAttr = { color: palette.ray, width: 2 };
    const rays = {
      objCenter: s.path('').stroke(rayAttr).fill('none'),
      objFocal: s.path('').stroke(rayAttr).fill('none'),
      eyeCenter: s.path('').stroke(rayAttr).fill('none'),
      eyeFocal: s.path('').stroke(rayAttr).fill('none'),
    };

    snapRef.current = {
      eyepiece,
      f1PrimeDot,
      f1PrimeLabel,
      f2PrimeDot,
      f2PrimeLabel,
      dimF1,
      dimF1Label,
      dimF2,
      dimF2Label,
      imgLine,
      imgHead,
      imgLabel,
      emergentLabel,
      rays,
    };
    updateScene(stateRef.current.fObj, stateRef.current.fEye);
  });

  const handlePlay = () => {
    stateRef.current.animating = true;
    stateRef.current.dir = 1;
    setAnimating(true);
  };

  const handlePause = () => {
    stateRef.current.animating = false;
    setAnimating(false);
  };

  const handleReset = () => {
    stateRef.current.animating = false;
    stateRef.current.fObj = CONFIG.fObjDefault;
    stateRef.current.fEye = CONFIG.fEyeDefault;
    stateRef.current.dir = 1;
    setAnimating(false);
    setFObj(CONFIG.fObjDefault);
    setFEye(CONFIG.fEyeDefault);
    updateScene(CONFIG.fObjDefault, CONFIG.fEyeDefault);
  };

  const handleFObjChange = (nextFObj: number) => {
    stateRef.current.animating = false;
    stateRef.current.fObj = nextFObj;
    setAnimating(false);
    setFObj(nextFObj);
    updateScene(nextFObj, stateRef.current.fEye);
  };

  const handleFEyeChange = (nextFEye: number) => {
    stateRef.current.animating = false;
    stateRef.current.fEye = nextFEye;
    setAnimating(false);
    setFEye(nextFEye);
    updateScene(stateRef.current.fObj, nextFEye);
  };

  const M = fObj / fEye;
  const kpiItems: KpiItem[] = [
    { label: '物镜焦距 f₁', value: `${fObj} cm` },
    { label: '目镜焦距 f₂', value: `${fEye} cm` },
    { label: '镜筒长度 L', value: `${fObj + fEye} cm`, hint: 'L = f₁ + f₂' },
    {
      label: '角放大率 M',
      value: `${M.toFixed(1)}×`,
      hint: 'M = f₁ / f₂',
      color: palette.statusActive,
    },
    { label: '最终像', value: '倒立放大虚像', hint: '位于无穷远' },
  ];

  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={
        <>
          <PrincipleCard title="物镜成中间实像" variant="slate">
            远处物体发出的光近乎平行，经长焦距的物镜（凸透镜）会聚后，在物镜的焦平面 F₁′ 上成一个倒立、缩小的实像，中间像到物镜的距离约等于物镜焦距 f₁。
          </PrincipleCard>
          <PrincipleCard title="目镜当放大镜用" variant="slate">
            目镜的物方焦点 F₂ 与物镜的像方焦点 F₁′ 重合，因此中间实像正好落在目镜的焦点上；目镜（短焦距凸透镜）把它当作物体放大，出射光再次变成平行光，眼睛看到的是倒立、放大的虚像，位于无穷远。
          </PrincipleCard>
          <PrincipleCard title="镜筒长度与放大率" variant="slate">
            两透镜间距就是镜筒长度 L = f₁ + f₂，角放大率 M = f₁ / f₂。物镜焦距越长、目镜焦距越短，放大率越大，这也是天文望远镜物镜长、目镜短的原因。
          </PrincipleCard>
        </>
      }
    >
      <DemoMain>
        <SimulationCanvas svgRef={svgRef} viewBox="0 0 800 500">
          <div className="absolute left-2 top-2 rounded-md border bg-card/90 px-2 py-1 text-xs font-medium shadow-sm">
            最终像：倒立放大虚像（M = {M.toFixed(1)}×）
          </div>
        </SimulationCanvas>
        <KpiBar items={kpiItems} />
      </DemoMain>

      <DemoSidebar>
        <div className="space-y-4">
          <OperationHint kind="slider">
            <span className="font-semibold">调节物镜焦距 f₁ 与目镜焦距 f₂</span>
            ，观察中间实像的大小与出射光线张角如何变化：f₁ 越大、f₂ 越小，放大率越大，镜筒也越长。
          </OperationHint>
          <h3 className="font-semibold text-lg">实验控制</h3>
          <DemoControls
            isPlaying={animating}
            onToggle={() => (animating ? handlePause() : handlePlay())}
            onReset={handleReset}
            hoverTip="点击自动演示，物镜焦距在 120–300 cm 间来回变化，镜筒长度与放大率同步改变。"
          />

          <ParamSlider
            label="物镜焦距 f₁"
            value={fObj}
            min={CONFIG.fObjMin}
            max={CONFIG.fObjMax}
            step={CONFIG.fObjStep}
            onValueChange={handleFObjChange}
            formatValue={(v) => v.toFixed(0)}
          />

          <ParamSlider
            label="目镜焦距 f₂"
            value={fEye}
            min={CONFIG.fEyeMin}
            max={CONFIG.fEyeMax}
            step={CONFIG.fEyeStep}
            onValueChange={handleFEyeChange}
            formatValue={(v) => v.toFixed(0)}
          />
        </div>
      </DemoSidebar>
    </DemoPage>
  );
};

export default KeplerTelescope;