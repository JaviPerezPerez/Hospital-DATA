import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion, useAnimationControls, useDragControls } from 'framer-motion';
import { BarChart3, Eye, Hand, RotateCcw, Siren } from 'lucide-react';
import { useData } from '../../store/DataContext';
import { HospitalScene, type SceneApi } from './HospitalScene';
import { DeptPanelContent } from './DeptPanel';
import { cx, effColor, ESTADO_META } from '../../lib/ui';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import { T } from '../../lib/motion';
import { useIsMobile } from '../../lib/useIsMobile';

type CamMode = 'overview' | 'critical' | 'ranking';

const floatIn = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0, transition: T.panel },
  exit: { opacity: 0, y: -4, transition: T.panelExit },
};

export default function TwinView() {
  const { stats, kpis, pulseDept } = useData();
  const isMobile = useIsMobile();
  const api = useRef<SceneApi>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [mode, setMode] = useState<CamMode>('overview');
  const [hint, setHint] = useState(true);

  const select = useCallback((id: string | null) => {
    setSelected(id);
    setHint(false);
    if (id) {
      setMode((m) => (m === 'ranking' ? 'overview' : m));
      api.current?.focus(id);
    }
  }, []);

  const closePanel = () => {
    setSelected(null);
    api.current?.overview();
  };

  const goOverview = () => { setMode('overview'); setSelected(null); api.current?.overview(); };
  const goCritical = () => {
    const worst = [...stats].sort((a, b) => b.criticas - a.criticas || a.eficiencia - b.eficiencia)[0];
    setMode('critical');
    if (worst) select(worst.id);
  };
  const goRanking = () => { setSelected(null); setMode('ranking'); api.current?.ranking(); };
  const goReset = () => { setMode('overview'); setSelected(null); api.current?.reset(); };

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 6000);
    return () => clearTimeout(t);
  }, []);

  const stat = stats.find((s) => s.id === selected) ?? null;
  const ranked = [...stats].sort((a, b) => a.rank - b.rank);
  const counts = { optimo: 0, advertencia: 0, critico: 0 };
  stats.forEach((s) => counts[s.estado]++);
  const eff = kpis?.eficienciaGlobal ?? 0;

  const camButtons = [
    { id: 'overview', label: 'Vista general', short: 'General', icon: Eye, onClick: goOverview },
    { id: 'critical', label: 'Foco en incidencias críticas', short: 'Críticas', icon: Siren, onClick: goCritical },
    { id: 'ranking', label: 'Ranking de servicios', short: 'Ranking', icon: BarChart3, onClick: goRanking },
    { id: 'reset', label: 'Resetear cámara', short: 'Reset', icon: RotateCcw, onClick: goReset },
  ] as const;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#eef2f6]">
      <Canvas
        shadows
        dpr={[1, isMobile ? 1.6 : 2]}
        camera={{ position: [40, 34, 44], fov: isMobile ? 50 : 38, near: 0.5, far: 400 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => { if (selected) closePanel(); }}
        onCreated={(s) => { if (import.meta.env.DEV) (window as unknown as { __r3f: unknown }).__r3f = s; }}
        className="touch-none"
      >
        <HospitalScene
          ref={api}
          stats={stats}
          selected={selected}
          hovered={isMobile ? null : hovered}
          ranking={mode === 'ranking'}
          pulseDept={pulseDept}
          isMobile={isMobile}
          onSelect={select}
          onHover={setHovered}
        />
      </Canvas>

      {/* HUD superior izquierdo */}
      <div
        className={cx(
          'pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-col gap-2.5 transition-[opacity,translate] duration-200 md:left-5 md:right-auto md:top-5 md:w-[292px]',
          isMobile && stat && '-translate-y-2 opacity-0 [&_*]:!pointer-events-none',
        )}
      >
        <motion.section {...floatIn} aria-label="Estado global" className="glass pointer-events-auto rounded-2xl p-3.5 md:p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-[-0.01em] text-slate-900">Gemelo digital</h2>
              <p className="mt-0.5 hidden text-xs text-slate-500 md:block">Estado administrativo por servicio</p>
            </div>
            <div className="text-right md:hidden">
              <p className="text-[11px] text-slate-500">Eficiencia</p>
              <p className="text-lg font-bold leading-none tracking-[-0.02em]" style={{ color: effColor(eff) }}><AnimatedNumber value={eff} decimals={1} />%</p>
            </div>
          </div>
          <dl className="mt-3 hidden grid-cols-3 divide-x divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white/70 md:grid">
            <div className="px-3 py-2">
              <dt className="text-[11px] text-slate-500">Eficiencia</dt>
              <dd className="text-lg font-bold tracking-[-0.02em]" style={{ color: effColor(eff) }}><AnimatedNumber value={eff} decimals={1} />%</dd>
            </div>
            <div className="px-3 py-2">
              <dt className="text-[11px] text-slate-500">Críticas</dt>
              <dd className="text-lg font-bold tracking-[-0.02em] text-rose-600"><AnimatedNumber value={kpis?.criticas ?? 0} /></dd>
            </div>
            <div className="px-3 py-2">
              <dt className="text-[11px] text-slate-500">Abiertas</dt>
              <dd className="text-lg font-bold tracking-[-0.02em] text-slate-900"><AnimatedNumber value={kpis?.abiertas ?? 0} /></dd>
            </div>
          </dl>
          <ul className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 md:mt-3" aria-label="Leyenda de estados">
            {(['optimo', 'advertencia', 'critico'] as const).map((k) => (
              <li key={k} className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="h-2 w-2 rounded-full" style={{ background: ESTADO_META[k].hex }} />
                {ESTADO_META[k].label} <span className="font-medium text-slate-400">{counts[k]}</span>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* Ranking flotante */}
        <AnimatePresence>
          {mode === 'ranking' && (
            <motion.section {...floatIn} aria-label="Ranking de servicios" className="glass pointer-events-auto rounded-2xl p-3 md:p-4">
              <h3 className="text-[13px] font-semibold text-slate-900">Ranking de servicios</h3>
              <ol className="mt-2 flex gap-1.5 overflow-x-auto scroll-thin md:block md:space-y-0.5 md:overflow-visible">
                {ranked.map((s) => (
                  <li key={s.id} className="shrink-0">
                    <button onClick={() => select(s.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left ring-1 ring-slate-200/70 hover:bg-white md:ring-0">
                      <span className="w-3.5 text-right text-xs text-slate-400">{s.rank}</span>
                      <span className="flex-1 whitespace-nowrap text-[13px] font-medium text-slate-700">{s.nombre_corto}</span>
                      <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-slate-200 md:block">
                        <span className="block h-full w-full origin-left rounded-full" style={{ transform: `scaleX(${s.eficiencia / 100})`, background: effColor(s.eficiencia) }} />
                      </span>
                      <span className="w-9 text-right text-xs font-semibold" style={{ color: effColor(s.eficiencia) }}>{s.eficiencia}%</span>
                    </button>
                  </li>
                ))}
              </ol>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Controles de cámara */}
      <AnimatePresence>
        {!(isMobile && stat) && (
          <motion.nav
            aria-label="Controles de cámara"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: T.panel }}
            exit={{ opacity: 0, y: 12, transition: T.panelExit }}
            className={cx(
              'absolute z-10',
              isMobile ? 'bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3' : 'bottom-6 left-0 right-0 flex justify-center',
              !isMobile && stat && 'pr-[420px]',
            )}
          >
            <div className={cx('glass-dark flex gap-0.5 rounded-2xl p-1', isMobile && 'justify-between')}>
              {camButtons.map((b) => {
                const active = mode === b.id && !(b.id === 'overview' && selected);
                return (
                  <button
                    key={b.id}
                    onClick={b.onClick}
                    aria-pressed={active}
                    aria-label={b.label}
                    className={cx(
                      'flex items-center gap-2 rounded-xl font-medium',
                      isMobile ? 'flex-1 flex-col gap-1 px-1 py-2 text-[11px]' : 'px-3.5 py-2.5 text-[13px]',
                      active ? 'bg-white text-navy-900' : 'text-slate-300 hover:bg-white/[0.08] hover:text-white',
                    )}
                  >
                    <b.icon className={cx('h-4 w-4', active && (b.id === 'critical' ? 'text-rose-600' : 'text-emerald-600'))} />
                    <span className="whitespace-nowrap">{isMobile ? b.short : b.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Pista de interacción (solo la primera vez, se retira sola) */}
      <AnimatePresence>
        {hint && !stat && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0, transition: T.panel }}
            exit={{ opacity: 0, transition: T.panelExit }}
            className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-navy-900/85 px-3.5 py-2 text-xs text-white"
          >
            <span className="flex items-center gap-2"><Hand className="h-3.5 w-3.5 text-emerald-400" />{isMobile ? '1 dedo rota · 2 dedos zoom · toca un edificio' : 'Arrastra para orbitar · rueda para zoom · clic en un servicio'}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel lateral (escritorio / tablet) */}
      <AnimatePresence>
        {stat && !isMobile && (
          <motion.aside
            key="side"
            aria-label={`Desglose de ${stat.nombre}`}
            initial={{ opacity: 0, x: 48 }}
            animate={{ opacity: 1, x: 0, transition: T.panel }}
            exit={{ opacity: 0, x: 32, transition: T.panelExit }}
            className="glass absolute bottom-5 right-5 top-5 z-20 w-[min(392px,calc(100%-40px))] overflow-hidden rounded-[20px] will-change-transform"
          >
            <DeptPanelContent stat={stat} onClose={closePanel} />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Bottom sheet (móvil) */}
      <AnimatePresence>
        {stat && isMobile && <BottomSheet key="sheet" onClose={closePanel}><DeptPanelContent stat={stat} onClose={closePanel} /></BottomSheet>}
      </AnimatePresence>
    </div>
  );
}

/**
 * Bottom sheet de dos alturas (58 % / 88 %). La altura es fija: los estados se
 * consiguen solo con translateY, así toda la física corre en GPU.
 */
const SHEET_H = 0.88;
const HALF_OFFSET = (SHEET_H - 0.58) / SHEET_H; // fracción de su propia altura que queda oculta en modo medio

function BottomSheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const drag = useDragControls();
  const controls = useAnimationControls();
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [contentFull, setContentFull] = useState(false);

  const snap = useCallback(
    (toFull: boolean) => {
      const h = ref.current?.offsetHeight ?? window.innerHeight * SHEET_H;
      setFull(toFull);
      if (toFull) setContentFull(true); // al crecer, el contenido se amplía antes de mostrarse
      void controls.start({ y: toFull ? 0 : h * HALF_OFFSET, transition: T.sheet }).then(() => setContentFull(toFull));
    },
    [controls],
  );

  useEffect(() => {
    snap(false);
  }, [snap]);

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label="Desglose del servicio"
      initial={{ y: window.innerHeight }}
      animate={controls}
      exit={{ y: window.innerHeight, transition: T.sheetExit }}
      drag="y"
      dragListener={false}
      dragControls={drag}
      dragConstraints={{ top: 0 }}
      dragElastic={{ top: 0.08, bottom: 1 }}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        const flickDown = info.velocity.y > 500 || info.offset.y > 90;
        const flickUp = info.velocity.y < -400 || info.offset.y < -50;
        if (flickDown) {
          if (full) snap(false);
          else onClose();
        } else if (flickUp) snap(true);
        else snap(full);
      }}
      style={{ height: `${SHEET_H * 100}%` }}
      className="glass absolute inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden rounded-t-[24px] will-change-transform"
    >
      <button
        type="button"
        aria-label={full ? 'Contraer panel' : 'Expandir panel'}
        className="flex h-7 shrink-0 touch-none items-center justify-center active:scale-100"
        onPointerDown={(e) => drag.start(e)}
        onClick={(e) => { if (e.detail === 0) snap(!full); /* solo teclado: el gesto ya lo gestiona el arrastre */ }}
      >
        <span className="h-1 w-10 rounded-full bg-slate-400/70" />
      </button>
      <div className={cx('min-h-0', contentFull && 'flex-1')} style={contentFull ? undefined : { height: `calc(${(1 - HALF_OFFSET) * 100}% - 28px)` }}>
        {children}
      </div>
    </motion.div>
  );
}
