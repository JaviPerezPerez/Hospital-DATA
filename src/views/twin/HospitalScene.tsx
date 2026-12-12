import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { CameraControls, Environment, Lightformer } from '@react-three/drei';
import type { DeptStats } from '../../db/queries';
import { Building } from './Building';
import { FlowLines, Ground } from './Campus';
import { heightOf, layoutOf, LAYOUT } from './layout';

export interface SceneApi {
  overview: () => void;
  focus: (id: string) => void;
  ranking: () => void;
  reset: () => void;
}

interface Props {
  stats: DeptStats[];
  selected: string | null;
  hovered: string | null;
  ranking: boolean;
  pulseDept: string | null;
  isMobile: boolean;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

export const HospitalScene = forwardRef<SceneApi, Props>(function HospitalScene(
  { stats, selected, hovered, ranking, pulseDept, isMobile, onSelect, onHover },
  ref,
) {
  const controls = useRef<CameraControls>(null);
  const size = useThree((s) => s.size);
  const aspect = size.width / Math.max(1, size.height);
  // pantallas verticales necesitan alejar la cámara para encuadrar todo el recinto
  const far = Math.min(2, Math.max(1, (isMobile ? 0.78 : 1.45) / aspect));

  const overview = useCallback(() => {
    const c = controls.current;
    if (!c) return;
    c.setFocalOffset(0, 0, 0, true);
    void c.setLookAt(26 * far, 22 * far, 30 * far, 0, 0, -2.5, true);
  }, [far]);

  const focus = useCallback(
    (id: string) => {
      const c = controls.current;
      if (!c) return;
      const l = layoutOf(id);
      const h = heightOf(l);
      const [x, z] = l.pos;
      const dist = (Math.max(...l.size) + h) * (isMobile ? 1.9 : 2.2);
      void c.setLookAt(x + dist * 0.75, h + dist * 0.65, z + dist, x, h * 0.45, z, true);
      // desplaza el encuadre para no quedar oculto por el panel lateral / bottom sheet
      if (isMobile) c.setFocalOffset(0, h * 0.3 + dist * 0.22, 0, true);
      else c.setFocalOffset(Math.max(2.2, dist * 0.18), 0, 0, true);
    },
    [isMobile],
  );

  const rankingView = useCallback(() => {
    const c = controls.current;
    if (!c) return;
    c.setFocalOffset(0, 0, 0, true);
    void c.setLookAt(0, 34 * far, 26 * far, 0, 0, -2.5, true);
  }, [far]);

  useImperativeHandle(ref, () => ({ overview, focus, ranking: rankingView, reset: overview }), [overview, focus, rankingView]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    void c.setLookAt(42 * far, 36 * far, 46 * far, 0, 0, -2.5, false);
    const t = setTimeout(overview, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <CameraControls
        ref={controls}
        makeDefault
        minDistance={7}
        maxDistance={95}
        maxPolarAngle={Math.PI / 2.25}
        smoothTime={0.55}
        draggingSmoothTime={0.12}
      />
      <color attach="background" args={['#eef2f6']} />
      <fog attach="fog" args={['#eef2f6', 70, 150]} />

      <hemisphereLight args={['#ffffff', '#cbd5e1', 0.7]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[18, 30, 14]}
        intensity={2.1}
        castShadow
        shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-20, 12, -10]} intensity={0.35} color="#dbeafe" />

      {/* Entorno de iluminación local (sin descargas externas) */}
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
        <Lightformer intensity={1.2} position={[10, 3, 10]} scale={[10, 4, 1]} color="#e0f2fe" />
        <Lightformer intensity={0.8} position={[-10, 3, -6]} scale={[10, 4, 1]} color="#ccfbf1" />
      </Environment>

      <group>
        <Ground />
        <FlowLines stats={stats} selected={selected} />
        {LAYOUT.map((l) => {
          const s = stats.find((x) => x.id === l.id);
          if (!s) return null;
          return (
            <Building
              key={l.id}
              layout={l}
              stat={s}
              selected={selected === l.id}
              hovered={hovered === l.id}
              dimmed={!!selected && selected !== l.id}
              ranking={ranking}
              pulse={pulseDept === l.id}
              compact={isMobile}
              onSelect={onSelect}
              onHover={onHover}
            />
          );
        })}
      </group>
    </>
  );
});
