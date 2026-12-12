import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Instance, Instances, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { DeptStats } from '../../db/queries';
import { ESTADO_META, effColor } from '../../lib/ui';
import { FLOOR_H, heightOf, type DeptLayout } from './layout';

// Materiales compartidos (se crean una sola vez)
const MAT = {
  slab: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.02 }),
  plinth: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.9 }),
  core: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.8 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#a5d8ec', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.38, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false }),
  roofGlass: new THREE.MeshPhysicalMaterial({ color: '#d7eef7', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false }),
  fin: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
  hvac: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6, metalness: 0.3 }),
  dark: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
};

interface Props {
  layout: DeptLayout;
  stat: DeptStats;
  selected: boolean;
  hovered: boolean;
  dimmed: boolean;
  ranking: boolean;
  pulse: boolean;
  compact: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

function BuildingImpl({ layout, stat, selected, hovered, dimmed, ranking, pulse, compact, onSelect, onHover }: Props) {
  const group = useRef<THREE.Group>(null);
  const strip = useRef<THREE.MeshStandardMaterial>(null);
  const halo = useRef<THREE.Mesh>(null);
  const ping = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const beacon = useRef<THREE.Mesh>(null);
  const bar = useRef<THREE.Group>(null);
  const burst = useRef<THREE.Mesh>(null);
  const burstT = useRef(0);

  const [w, d] = layout.size;
  const h = heightOf(layout);
  const color = ESTADO_META[stat.estado].hex;
  const statusColor = useMemo(() => new THREE.Color(color), [color]);

  const fins = useMemo(() => {
    const out: [number, number, number][] = [];
    const step = 0.55;
    for (let x = -w / 2 + 0.3; x <= w / 2 - 0.3; x += step) {
      out.push([x, 0, d / 2 + 0.02]);
      out.push([x, 0, -d / 2 - 0.02]);
    }
    return out;
  }, [w, d]);

  useEffect(() => {
    if (pulse) burstT.current = 1.6;
  }, [pulse]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      const targetY = hovered || selected ? 0.18 : 0;
      group.current.position.y = THREE.MathUtils.damp(group.current.position.y, targetY, 8, delta);
    }
    if (strip.current) {
      const base = stat.estado === 'critico' ? 1.2 + Math.sin(t * 4) * 0.9 : stat.estado === 'advertencia' ? 1.0 : 0.8;
      strip.current.emissiveIntensity = base + (hovered || selected ? 0.8 : 0);
    }
    if (halo.current) {
      const m = halo.current.material as THREE.MeshBasicMaterial;
      m.opacity = THREE.MathUtils.damp(m.opacity, dimmed ? 0.08 : selected ? 0.55 : hovered ? 0.45 : 0.28, 6, delta);
    }
    if (ping.current) {
      const period = stat.estado === 'critico' ? 1.6 : 3.2;
      const p = (t % period) / period;
      ping.current.scale.setScalar(1 + p * 0.55);
      (ping.current.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (stat.estado === 'critico' ? 0.55 : 0.22) * (dimmed ? 0.3 : 1);
    }
    if (beam.current) {
      (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.12 + Math.sin(t * 4) * 0.08;
    }
    if (beacon.current) {
      const s = stat.estado === 'critico' ? 1 + Math.sin(t * 5) * 0.25 : 1;
      beacon.current.scale.setScalar(s);
      beacon.current.position.y = h + 0.95 + Math.sin(t * 2) * 0.06;
    }
    if (bar.current) {
      const target = ranking ? Math.max(0.05, stat.eficiencia / 100) : 0.0001;
      bar.current.scale.y = THREE.MathUtils.damp(bar.current.scale.y, target, 5, delta);
      bar.current.visible = bar.current.scale.y > 0.01;
    }
    if (burst.current) {
      if (burstT.current > 0) {
        burstT.current -= delta;
        const p = 1 - burstT.current / 1.6;
        burst.current.visible = true;
        burst.current.scale.setScalar(1 + p * 1.8);
        (burst.current.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8;
      } else burst.current.visible = false;
    }
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(layout.id);
    document.body.style.cursor = 'pointer';
  };
  const out = () => {
    onHover(null);
    document.body.style.cursor = '';
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(layout.id);
  };

  const r = Math.max(w, d) * 0.72;

  return (
    <group position={[layout.pos[0], 0, layout.pos[1]]}>
      {/* Halo de estado en el suelo */}
      <mesh ref={halo} rotation-x={-Math.PI / 2} position-y={0.03}>
        <ringGeometry args={[r, r + 0.35, 72]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={ping} rotation-x={-Math.PI / 2} position-y={0.025}>
        <ringGeometry args={[r, r + 0.18, 72]} />
        <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={burst} rotation-x={-Math.PI / 2} position-y={0.04} visible={false}>
        <ringGeometry args={[r * 0.9, r * 0.9 + 0.5, 72]} />
        <meshBasicMaterial color="#10B981" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Edificio */}
      <group ref={group} onPointerOver={over} onPointerOut={out} onClick={click}>
        <RoundedBox args={[w + 0.5, 0.16, d + 0.5]} radius={0.06} position-y={0.08} material={MAT.plinth} receiveShadow />
        {Array.from({ length: layout.floors }).map((_, i) => {
          const y = 0.16 + i * FLOOR_H;
          return (
            <group key={i} position-y={y}>
              <mesh material={MAT.slab} position-y={0.05} castShadow receiveShadow>
                <boxGeometry args={[w, 0.1, d]} />
              </mesh>
              <mesh material={MAT.core} position-y={0.1 + (FLOOR_H - 0.1) / 2} castShadow>
                <boxGeometry args={[w * 0.62, FLOOR_H - 0.1, d * 0.5]} />
              </mesh>
              <mesh material={MAT.glass} position-y={0.1 + (FLOOR_H - 0.1) / 2}>
                <boxGeometry args={[w - 0.08, FLOOR_H - 0.1, d - 0.08]} />
              </mesh>
            </group>
          );
        })}
        {/* Lamas verticales */}
        <Instances limit={fins.length} material={MAT.fin} castShadow>
          <boxGeometry args={[0.05, layout.floors * FLOOR_H, 0.12]} />
          {fins.map((p, i) => (
            <Instance key={i} position={[p[0], 0.16 + (layout.floors * FLOOR_H) / 2, p[2]]} />
          ))}
        </Instances>
        {/* Cubierta */}
        <group position-y={0.16 + layout.floors * FLOOR_H}>
          <mesh material={MAT.slab} position-y={0.06} castShadow receiveShadow>
            <boxGeometry args={[w + 0.12, 0.12, d + 0.12]} />
          </mesh>
          {/* Banda de estado luminosa perimetral */}
          <mesh position-y={0.055}>
            <boxGeometry args={[w + 0.24, 0.07, d + 0.24]} />
            <meshStandardMaterial ref={strip} color={color} emissive={statusColor} emissiveIntensity={1} toneMapped={false} />
          </mesh>
          {layout.feature === 'helipad' ? (
            <group position={[w * 0.12, 0.13, 0]}>
              <mesh rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow>
                <circleGeometry args={[1.35, 48]} />
                <meshStandardMaterial color="#475569" roughness={0.8} />
              </mesh>
              <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
                <ringGeometry args={[1.12, 1.22, 48]} />
                <meshBasicMaterial color="#fbbf24" />
              </mesh>
              {/* H */}
              <mesh position={[-0.3, 0.035, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.14, 0.9]} /><meshBasicMaterial color="#fff" /></mesh>
              <mesh position={[0.3, 0.035, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.14, 0.9]} /><meshBasicMaterial color="#fff" /></mesh>
              <mesh position={[0, 0.035, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.6, 0.14]} /><meshBasicMaterial color="#fff" /></mesh>
            </group>
          ) : (
            <>
              {/* Lucernario de vidrio seccionado */}
              <mesh material={MAT.roofGlass} position-y={0.12 + 0.25}>
                <boxGeometry args={[w * 0.5, 0.5, d * 0.42]} />
              </mesh>
              <mesh material={MAT.hvac} position={[w * 0.33, 0.28, -d * 0.22]} castShadow>
                <boxGeometry args={[0.7, 0.35, 0.6]} />
              </mesh>
              <mesh material={MAT.hvac} position={[-w * 0.33, 0.24, d * 0.2]} castShadow>
                <boxGeometry args={[0.5, 0.28, 0.5]} />
              </mesh>
            </>
          )}
        </group>
        {layout.feature === 'canopy' && (
          <group position={[0, 0.16, d / 2 + 0.9]}>
            <mesh material={MAT.slab} position-y={FLOOR_H + 0.05} castShadow>
              <boxGeometry args={[3.2, 0.08, 1.8]} />
            </mesh>
            {[-1.4, 1.4].map((x) => (
              <mesh key={x} material={MAT.dark} position={[x, FLOOR_H / 2, 0.75]} castShadow>
                <cylinderGeometry args={[0.04, 0.04, FLOOR_H, 8]} />
              </mesh>
            ))}
          </group>
        )}
        {layout.feature === 'kids' && (
          <mesh position={[0, 0.16 + layout.floors * FLOOR_H * 0.5, d / 2 + 0.06]}>
            <boxGeometry args={[w * 0.9, 0.08, 0.04]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        )}
      </group>

      {/* Baliza */}
      <mesh position-y={h + 0.45}>
        <cylinderGeometry args={[0.025, 0.025, 0.7, 6]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      <mesh ref={beacon} position-y={h + 0.95}>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {stat.estado === 'critico' && (
        <mesh ref={beam} position-y={h + 4.5}>
          <cylinderGeometry args={[0.12, 0.5, 7, 24, 1, true]} />
          <meshBasicMaterial color={color} transparent opacity={0.15} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}

      {/* Barra de ranking */}
      <group ref={bar} position={[w / 2 + 0.75, 0, d / 2 + 0.2]} scale={[1, 0.0001, 1]}>
        <mesh position-y={3}>
          <cylinderGeometry args={[0.28, 0.28, 6, 24]} />
          <meshStandardMaterial color={effColor(stat.eficiencia)} emissive={effColor(stat.eficiencia)} emissiveIntensity={0.35} transparent opacity={0.92} />
        </mesh>
      </group>

      {/* Etiqueta flotante */}
      <Html position={[0, h + 1.45, 0]} center distanceFactor={compact ? 30 : 22} zIndexRange={hovered || selected ? [19, 10] : [9, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className="flex select-none flex-col items-center whitespace-nowrap transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ opacity: dimmed ? 0.4 : 1, transform: `scale(${hovered || selected ? 1.06 : 1})` }}
        >
          <div className="flex items-center gap-2 rounded-full bg-white/95 py-1.5 pl-2 pr-2.5 shadow-[0_0_0_1px_rgb(15_23_42/0.06),0_8px_20px_-8px_rgb(2_6_23/0.3)]">
            {ranking ? (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-navy-900 px-1 text-[11px] font-semibold text-white">{stat.rank}</span>
            ) : (
              <span className="relative flex h-2.5 w-2.5">
                {stat.estado === 'critico' && <span className="ping-soft absolute inline-flex h-full w-full rounded-full" style={{ background: color }} />}
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: color }} />
              </span>
            )}
            <span className="text-[13px] font-semibold tracking-[-0.01em] text-slate-900">{stat.nombre_corto}</span>
            <span className="text-[12px] font-semibold" style={{ color: effColor(stat.eficiencia) }}>{stat.eficiencia}%</span>
          </div>
          {/* Tooltip de hover: entra en 180 ms desde su ancla (arriba), nunca desde scale(0) */}
          <div
            aria-hidden={!(hovered && !selected)}
            className="mt-1.5 w-52 origin-top whitespace-normal rounded-xl bg-navy-900 p-3 text-white shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_14px_30px_-12px_rgb(2_6_23/0.5)] transition-[opacity,transform] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ opacity: hovered && !selected ? 1 : 0, transform: `translateY(${hovered && !selected ? 0 : -4}px) scale(${hovered && !selected ? 1 : 0.97})` }}
          >
            <p className="text-xs font-semibold text-white">{stat.nombre}</p>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <dt className="text-slate-400">Pendientes</dt><dd className={stat.pendientes ? 'text-right font-semibold text-amber-300' : 'text-right text-slate-500'}>{stat.pendientes}</dd>
              <dt className="text-slate-400">Perdidas</dt><dd className={stat.perdidas ? 'text-right font-semibold text-rose-300' : 'text-right text-slate-500'}>{stat.perdidas}</dd>
              <dt className="text-slate-400">Mal archivadas</dt><dd className={stat.mal_archivadas ? 'text-right font-semibold text-rose-300' : 'text-right text-slate-500'}>{stat.mal_archivadas}</dd>
              <dt className="text-slate-400">Sin firma</dt><dd className={stat.sin_firma ? 'text-right font-semibold text-amber-300' : 'text-right text-slate-500'}>{stat.sin_firma}</dd>
              <dt className="text-slate-400">T. medio</dt><dd className="text-right font-semibold">{stat.tiempo_medio} h</dd>
            </dl>
            <p className="mt-2 border-t border-white/10 pt-2 text-[11px] text-slate-400">Clic para ver el desglose</p>
          </div>
        </div>
      </Html>
    </group>
  );
}

export const Building = memo(BuildingImpl);
