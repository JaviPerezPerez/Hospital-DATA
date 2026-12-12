import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { ArrowRight, CheckCircle2, CircleDot, FileText, Loader2, MapPin, Stethoscope, User, X } from 'lucide-react';
import { useData } from '../store/DataContext';
import { ACCIONES, getRecord } from '../db/queries';
import { cx, dateTime, demora, PRIORIDAD_META, TIPO_META } from '../lib/ui';
import { T } from '../lib/motion';
import { useIsMobile } from '../lib/useIsMobile';

export function RecordDrawer() {
  const { recordId, openRecord, version, resolve } = useData();
  const isMobile = useIsMobile();
  const [busy, setBusy] = useState<number | null>(null);
  const dragControls = useDragControls();
  const data = useMemo(() => (recordId ? getRecord(recordId) : null), [recordId, version]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && openRecord(null);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [openRecord]);

  const r = data?.record;
  const open = data?.incidents.filter((i) => i.estado === 'abierta') ?? [];
  const done = data?.incidents.filter((i) => i.estado === 'resuelta') ?? [];
  const misplaced = r && r.ubicacion_actual !== r.ubicacion_correcta;

  // Solo transform: desliza desde su borde (derecha en escritorio, abajo en móvil).
  // framer-motion ≥14.2 acelera x/y por GPU, y el arrastre del sheet comparte el mismo valor y.
  const hidden = isMobile ? { y: '100%' } : { x: 500 };
  const shown = isMobile ? { y: 0 } : { x: 0 };

  return (
    <AnimatePresence>
      {recordId && r && (
        <>
          <motion.div
            key="bd"
            className="fixed inset-0 z-[60] bg-navy-950/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: T.panel }}
            exit={{ opacity: 0, transition: T.panelExit }}
            onClick={() => openRecord(null)}
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={`Ficha de trazabilidad ${r.numero_historia}`}
            className={cx(
              'fixed z-[70] flex flex-col overflow-hidden bg-white shadow-[var(--shadow-float)] will-change-transform',
              isMobile ? 'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[22px]' : 'bottom-3 right-3 top-3 w-[460px] rounded-2xl',
            )}
            initial={hidden}
            animate={{ ...shown, transition: isMobile ? T.sheet : T.panel }}
            exit={{ ...hidden, transition: isMobile ? T.sheetExit : T.panelExit }}
            drag={isMobile ? 'y' : false}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.08, bottom: 0.65 }}
            onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 500) openRecord(null); }}
          >
            {/* Cabecera (asa de arrastre en móvil) */}
            <div
              className="relative touch-none bg-navy-900 px-5 pb-5 pt-6 text-white md:touch-auto md:pt-5"
              onPointerDown={(e) => { if (isMobile) dragControls.start(e); }}
            >
              {isMobile && <div className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30" />}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[22px] font-medium tracking-[-0.01em]">{r.numero_historia}</p>
                  <p className="mt-0.5 text-[13px] text-slate-400">{r.servicio} · ficha de trazabilidad</p>
                </div>
                <button onClick={() => openRecord(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-white/[0.08] text-slate-300 hover:bg-white/[0.14] hover:text-white" aria-label="Cerrar ficha"><X className="h-4 w-4" /></button>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
                <span className={cx('rounded-full px-2.5 py-1 font-medium', r.estado === 'cerrado' ? 'bg-emerald-400/15 text-emerald-300' : r.estado === 'pendiente' ? 'bg-amber-400/15 text-amber-300' : 'bg-rose-400/15 text-rose-300')}>
                  {r.estado === 'cerrado' ? 'Cerrado y validado' : r.estado === 'pendiente' ? 'Pendiente de cierre' : 'Con incidencia'}
                </span>
                <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-slate-300">Soporte {r.soporte.toLowerCase()}</span>
                <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-slate-300">{r.horas_tramitacion} h de tramitación</span>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 scroll-thin">
              {/* Datos */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm">
                <Info icon={User} label="Paciente" value={r.paciente} />
                <Info icon={Stethoscope} label="Facultativo" value={r.facultativo} />
                <Info icon={FileText} label="Diagnóstico" value={r.diagnostico} />
                <Info icon={CircleDot} label="Alta" value={dateTime(r.fecha_alta)} />
              </dl>

              {/* Ubicación */}
              <motion.div layout="position" className={cx('rounded-xl border p-4 transition-colors duration-300', misplaced ? 'border-rose-200 bg-rose-50/50' : 'border-emerald-200 bg-emerald-50/50')}>
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500"><MapPin className="h-3.5 w-3.5" /> Ubicación</p>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">Actual</p>
                    <p className={cx('text-[13px] font-semibold', misplaced ? 'text-rose-700' : 'text-emerald-700')}>{r.ubicacion_actual}</p>
                  </div>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 sm:block" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">Correcta</p>
                    <p className="text-[13px] font-semibold text-slate-800">{r.ubicacion_correcta}</p>
                  </div>
                </div>
              </motion.div>

              {/* Incidencias abiertas */}
              <AnimatePresence initial={false} mode="popLayout">
                {open.map((i) => {
                  const M = TIPO_META[i.tipo];
                  return (
                    <motion.div key={i.id} layout exit={{ opacity: 0, scale: 0.97, transition: T.panelExit }} className="rounded-xl border border-line p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cx('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1', M.chip)}><M.icon className={cx('h-3.5 w-3.5', M.text)} />{M.label}</span>
                        <span className={cx('rounded-md px-2 py-0.5 text-[11px] font-medium', PRIORIDAD_META[i.prioridad].chip)}>Prioridad {PRIORIDAD_META[i.prioridad].label.toLowerCase()}</span>
                      </div>
                      <p className="mt-3 text-[13px] leading-relaxed text-slate-700">{i.descripcion}</p>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-100 pt-3 text-xs">
                        <div><dt className="text-slate-500">Último punto de control</dt><dd className="mt-0.5 font-medium text-slate-800">{i.ultimo_punto_control}</dd></div>
                        <div><dt className="text-slate-500">Responsable · turno</dt><dd className="mt-0.5 font-medium text-slate-800">{i.responsable} · {i.turno}</dd></div>
                        <div><dt className="text-slate-500">Demora</dt><dd className={cx('mt-0.5 font-medium', i.horas_demora > 72 ? 'text-rose-700' : 'text-slate-800')}>{demora(i.horas_demora)}</dd></div>
                        <div><dt className="text-slate-500">Código</dt><dd className="mt-0.5 font-mono font-medium text-slate-800">{i.codigo}</dd></div>
                      </dl>
                      <button
                        disabled={busy === i.id}
                        onClick={async () => { setBusy(i.id); await resolve(i.id); setBusy(null); }}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-[10px] bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
                      >
                        {busy === i.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        {ACCIONES[i.tipo].label}
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {open.length === 0 && (
                <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1, transition: T.panel }} className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <p className="text-[13px] font-medium">Sin incidencias abiertas.{done.length > 0 && ` ${done.length} resuelta${done.length > 1 ? 's' : ''}.`}</p>
                </motion.div>
              )}

              {/* Timeline */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Historial de trazabilidad</h3>
                <ol className="relative mt-4 space-y-4 border-l border-slate-200 pl-5">
                  {data.trace.map((t, idx) => (
                    <motion.li key={t.id} initial={idx === 0 ? { opacity: 0, transform: 'translateY(-4px)' } : false} animate={{ opacity: 1, transform: 'translateY(0px)', transition: T.panel }} className="relative">
                      <span className={cx('absolute -left-[25px] top-1.5 h-2 w-2 rounded-full ring-4 ring-white', t.responsable === 'Admin. Principal' ? 'bg-emerald-500' : t.accion.startsWith('Alerta') || t.accion.includes('no conforme') ? 'bg-rose-500' : 'bg-slate-300')} />
                      <p className="text-[13px] font-medium text-slate-900">{t.accion}</p>
                      <p className="text-xs text-slate-500">{t.punto_control} · {t.responsable}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{dateTime(t.fecha)}</p>
                    </motion.li>
                  ))}
                </ol>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-xs text-slate-500"><Icon className="h-3.5 w-3.5" />{label}</dt>
      <dd className="mt-0.5 text-[13px] font-medium text-slate-900">{value}</dd>
    </div>
  );
}
