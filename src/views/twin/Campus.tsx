import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances, Line, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { DeptStats } from '../../db/queries';
import { ESTADO_META } from '../../lib/ui';
import { HUB_ADM, HUB_ARC, LAYOUT } from './layout';

/** Terreno, viales, zonas verdes y arbolado del recinto. */
export const Ground = memo(function Ground() {
  const trees = useMemo(() => {
    const pts: [number, number, number][] = [];
    // perímetro arbolado
    for (let x = -17; x <= 17; x += 2.4) {
      pts.push([x, 0, 12.2]);
      pts.push([x, 0, -16]);
    }
    for (let z = -13.6; z <= 10; z += 2.4) {
      pts.push([-17.4, 0, z]);
      pts.push([17.4, 0, z]);
    }
    // jardín central
    [[-4.6, 1.2], [4.6, 1.2], [-4.6, -6.2], [4.6, -6.2], [0, -6.6], [-14, 1.6], [14, 1.6]].forEach(([x, z]) => pts.push([x, 0, z]));
    return pts.map((p, i) => ({ p, s: 0.75 + ((i * 37) % 10) / 22 }));
  }, []);

  return (
    <group>
      {/* Base */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <circleGeometry args={[60, 96]} />
        <meshStandardMaterial color="#e6ebf1" roughness={1} />
      </mesh>
      {/* Parcela del hospital */}
      <RoundedBox args={[38, 0.2, 31.5]} radius={0.6} smoothness={4} position={[0, -0.08, -2]} receiveShadow>
        <meshStandardMaterial color="#f4f7fa" roughness={0.95} />
      </RoundedBox>
      {/* Zonas verdes */}
      {[
        [0, 1.6, 7, 3.2],
        [-14, 1.6, 4.5, 3],
        [14, 1.6, 4.5, 3],
        [0, -6.4, 12, 3],
        [-14.5, -10.8, 5, 6],
        [14.5, -10.8, 5, 6],
      ].map(([x, z, w, d], i) => (
        <RoundedBox key={i} args={[w, 0.06, d]} radius={0.03} position={[x, 0.04, z]} receiveShadow>
          <meshStandardMaterial color="#cfe7d6" roughness={1} />
        </RoundedBox>
      ))}
      {/* Viales */}
      {[
        [0, 10.6, 36, 1.6],
        [-5.2, -2, 1.1, 22],
        [5.2, -2, 1.1, 22],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.03, z]} receiveShadow>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color="#dbe2ea" roughness={1} />
        </mesh>
      ))}
      {/* Marcas viales */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-16.5 + i * 2.55, 0.035, 10.6]}>
          <planeGeometry args={[1, 0.08]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      {/* Aparcamiento de ambulancias */}
      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[13.8 + i * 0.75 - 1.5, 0.035, 8.6]}>
          <planeGeometry args={[0.05, 1.1]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <Ambulance position={[11.6, 0, 8.6]} />
      <Ambulance position={[13.1, 0, 8.6]} />
      {/* Árboles */}
      <Instances limit={trees.length} castShadow>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#86c59c" roughness={0.9} flatShading />
        {trees.map((t, i) => (
          <Instance key={i} position={[t.p[0], 0.75 * t.s + 0.35, t.p[2]]} scale={t.s} />
        ))}
      </Instances>
      <Instances limit={trees.length}>
        <cylinderGeometry args={[0.06, 0.08, 0.5, 6]} />
        <meshStandardMaterial color="#a8a29e" />
        {trees.map((t, i) => (
          <Instance key={i} position={[t.p[0], 0.25, t.p[2]]} />
        ))}
      </Instances>
    </group>
  );
});

function Ambulance({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={[0.55, 0.42, 1]} radius={0.06} position-y={0.3} castShadow>
        <meshStandardMaterial color="#ffffff" />
      </RoundedBox>
      <mesh position={[0, 0.3, 0.12]}>
        <boxGeometry args={[0.57, 0.07, 0.4]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0, 0.53, -0.25]}>
        <boxGeometry args={[0.2, 0.04, 0.08]} />
        <meshBasicMaterial color="#3b82f6" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Líneas de flujo luminosas: cada servicio envía expedientes hacia Admisión y Archivo Central. */
export function FlowLines({ stats, selected }: { stats: DeptStats[]; selected: string | null }) {
  const flows = useMemo(() => {
    const out: { id: string; key: string; curve: THREE.QuadraticBezierCurve3; points: THREE.Vector3[] }[] = [];
    LAYOUT.forEach((l) => {
      if (l.id === 'ADM' || l.id === 'ARC') return;
      [HUB_ADM, HUB_ARC].forEach((hub, k) => {
        const start = new THREE.Vector3(l.pos[0], 0.9, l.pos[1]);
        const end = new THREE.Vector3(...hub);
        const mid = start.clone().lerp(end, 0.5);
        mid.y = 2.6 + start.distanceTo(end) * 0.16;
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        out.push({ id: l.id, key: `${l.id}-${k}`, curve, points: curve.getPoints(40) });
      });
    });
    // Admisión ↔ Archivo
    const s = new THREE.Vector3(...HUB_ADM), e = new THREE.Vector3(...HUB_ARC);
    const m = s.clone().lerp(e, 0.5); m.y = 3;
    const c = new THREE.QuadraticBezierCurve3(s, m, e);
    out.push({ id: 'ADM', key: 'ADM-ARC', curve: c, points: c.getPoints(30) });
    return out;
  }, []);

  return (
    <group>
      {flows.map((f) => {
        const st = stats.find((s) => s.id === f.id);
        const color = st ? ESTADO_META[st.estado].hex : '#14B8A6';
        const active = !selected || selected === f.id;
        return <Flow key={f.key} curve={f.curve} points={f.points} color={color} active={active} speed={st?.estado === 'critico' ? 0.18 : 0.28} />;
      })}
    </group>
  );
}

function Flow({ curve, points, color, active, speed }: { curve: THREE.QuadraticBezierCurve3; points: THREE.Vector3[]; color: string; active: boolean; speed: number }) {
  const dots = useRef<(THREE.Mesh | null)[]>([]);
  const offset = useMemo(() => Math.random(), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    dots.current.forEach((m, i) => {
      if (!m) return;
      const p = (t * speed + offset + i / 3) % 1;
      curve.getPointAt(p, m.position);
      const s = Math.sin(p * Math.PI);
      m.scale.setScalar(0.6 + s * 0.6);
    });
  });
  return (
    <group>
      <Line points={points} color={color} lineWidth={active ? 2 : 1} transparent opacity={active ? 0.55 : 0.12} toneMapped={false} />
      {active &&
        [0, 1, 2].map((i) => (
          <mesh key={i} ref={(el) => { dots.current[i] = el; }}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
    </group>
  );
}
