import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronRight, Loader2, Search, X } from 'lucide-react';
import { useData } from '../../store/DataContext';
import { ACCIONES, getIncidents, type IncidentRow, type TipoIncidencia } from '../../db/queries';
import { cx, demora, PRIORIDAD_META, TIPO_META } from '../../lib/ui';
import { EASE_OUT, T } from '../../lib/motion';

export type TraceFilter = 'todas' | TipoIncidencia;

const TABS: { id: TraceFilter; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'informe_pendiente', label: 'Informes pendientes' },
  { id: 'historia_perdida', label: 'Historias perdidas' },
  { id: 'ubicacion_erronea', label: 'Ubicación errónea' },
  { id: 'falta_firma', label: 'Falta de firmas' },
];

const rowExit = { opacity: 0, x: 24, transition: { duration: 0.22, ease: EASE_OUT } };

function DelayBadge({ h }: { h: number }) {
  return (
    <span className={cx('inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium', h > 72 ? 'bg-rose-50 text-rose-700' : h > 48 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600')}>
      {demora(h)}
    </span>
  );
}

function TypeChip({ i, short }: { i: IncidentRow; short?: boolean }) {
  const M = TIPO_META[i.tipo];
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1', M.chip)}>
      <M.icon className={cx('h-3.5 w-3.5', M.text)} />{short ? M.short : M.label}
    </span>
  );
}

function ResolveButton({ i, busy, onClick, block }: { i: IncidentRow; busy: boolean; onClick: () => void; block?: boolean }) {
  return (
    <button
      disabled={busy}
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-navy-900 font-medium text-white hover:bg-navy-700 disabled:opacity-60',
        block ? 'w-full py-2.5 text-[13px]' : 'px-3 py-1.5 text-xs',
      )}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
      {ACCIONES[i.tipo].label}
    </button>
  );
}

export function TraceCenter({ filter, onFilterChange }: { filter: TraceFilter; onFilterChange: (f: TraceFilter) => void }) {
  const { version, openRecord, resolve, stats } = useData();
  const [term, setTerm] = useState('');
  const [dept, setDept] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const all = useMemo(() => getIncidents({ estado: showResolved ? 'todas' : 'abierta' }), [version, showResolved]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { todas: 0 };
    all.filter((i) => i.estado === 'abierta').forEach((i) => { c.todas++; c[i.tipo] = (c[i.tipo] ?? 0) + 1; });
    return c;
  }, [all]);

  const rows = all.filter((i) => {
    if (filter !== 'todas' && i.tipo !== filter) return false;
    if (dept && i.departamento_id !== dept) return false;
    if (term) {
      const t = term.toLowerCase();
      return i.numero_historia.toLowerCase().includes(t) || i.paciente.toLowerCase().includes(t) || i.codigo.toLowerCase().includes(t);
    }
    return true;
  });

  const doResolve = async (i: IncidentRow) => {
    setBusy(i.id);
    await resolve(i.id);
    setBusy(null);
  };

  const isTrace = (i: IncidentRow) => i.tipo === 'historia_perdida' || i.tipo === 'ubicacion_erronea';

  return (
    <section className="card overflow-hidden" aria-labelledby="trace-title">
      <div className="space-y-4 border-b border-slate-100 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="trace-title" className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">Centro de trazabilidad</h2>
          <label className="flex cursor-pointer select-none items-center gap-2 text-[13px] text-slate-600">
            <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="h-4 w-4 rounded accent-emerald-600" />
            Mostrar resueltas
          </label>
        </div>
        <div role="tablist" aria-label="Tipo de incidencia" className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-0.5 scroll-thin">
          {TABS.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => onFilterChange(t.id)}
                className={cx('relative flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium', active ? 'text-white' : 'text-slate-600 ring-1 ring-inset ring-line hover:bg-slate-50 hover:text-slate-900')}
              >
                {active && <motion.span layoutId="trace-tab" className="absolute inset-0 rounded-full bg-navy-900" transition={T.move} />}
                <span className="relative">{t.label}</span>
                <span className={cx('relative min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold', active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500')}>{counts[t.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Nº de historia (HC-2026-0842), paciente o código"
              aria-label="Buscar incidencia"
              className="w-full rounded-[10px] border border-line bg-white py-2.5 pl-9 pr-9 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-line-strong focus:border-emerald-500 focus:shadow-[0_0_0_3px_rgb(16_185_129/0.15)]"
            />
            {term && (
              <button onClick={() => setTerm('')} aria-label="Limpiar búsqueda" className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <select
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            aria-label="Filtrar por servicio"
            className="rounded-[10px] border border-line bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition-[border-color,box-shadow] hover:border-line-strong focus:border-emerald-500 focus:shadow-[0_0_0_3px_rgb(16_185_129/0.15)]"
          >
            <option value="">Todos los servicios</option>
            {stats.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </div>
      </div>

      {/* Tabla escritorio */}
      <div className="hidden max-h-[620px] overflow-y-auto scroll-thin lg:block">
        <table className="w-full text-[13px]">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="text-left text-xs text-slate-500 shadow-[inset_0_-1px_0_#f1f5f9]">
              <th className="px-5 py-3 font-medium">Historia</th>
              <th className="px-3 py-3 font-medium">Tipo</th>
              <th className="px-3 py-3 font-medium">Servicio</th>
              <th className="px-3 py-3 font-medium">Ubicación actual → correcta</th>
              <th className="px-3 py-3 font-medium">Demora</th>
              <th className="px-5 py-3 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {rows.map((i) => {
                const done = i.estado === 'resuelta';
                return (
                  <motion.tr
                    key={i.id}
                    layout="position"
                    transition={T.move}
                    exit={rowExit}
                    onClick={() => openRecord(i.expediente_id)}
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter') openRecord(i.expediente_id); }}
                    aria-label={`Abrir ficha de ${i.numero_historia}`}
                    className={cx('group cursor-pointer border-b border-slate-100/80 transition-colors hover:bg-slate-50/80 focus-visible:bg-slate-50', done && 'opacity-55')}
                  >
                    <td className="px-5 py-3">
                      <p className="font-mono text-[13px] font-medium text-slate-900">{i.numero_historia}</p>
                      <p className="text-xs text-slate-500">{i.paciente}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <TypeChip i={i} />
                        <span className={cx('rounded px-1.5 text-[11px] font-medium', PRIORIDAD_META[i.prioridad].chip)}>{PRIORIDAD_META[i.prioridad].label}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{i.servicio}</td>
                    <td className="max-w-[300px] px-3 py-3 text-xs">
                      <p className={cx('truncate font-medium', done ? 'text-emerald-700' : isTrace(i) ? 'text-rose-700' : 'text-slate-700')}>{done ? i.ubicacion_correcta : i.ubicacion_detectada}</p>
                      {!done && <p className="flex items-center gap-1 truncate text-slate-500"><ArrowRight className="h-3 w-3 shrink-0" />{i.ubicacion_correcta}</p>}
                    </td>
                    <td className="px-3 py-3"><DelayBadge h={i.horas_demora} /></td>
                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {done ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4" />{i.accion_resolucion}</span>
                      ) : (
                        <ResolveButton i={i} busy={busy === i.id} onClick={() => doResolve(i)} />
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* Tarjetas móvil/tablet */}
      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:hidden">
        <AnimatePresence initial={false}>
          {rows.map((i) => {
            const done = i.estado === 'resuelta';
            return (
              <motion.div
                key={i.id}
                layout="position"
                transition={T.move}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2, ease: EASE_OUT } }}
                className={cx('rounded-xl border border-line bg-white p-4', done && 'opacity-55')}
              >
                <button onClick={() => openRecord(i.expediente_id)} className="flex w-full items-start justify-between gap-2 rounded-md text-left">
                  <span className="min-w-0">
                    <span className="block font-mono text-[15px] font-medium text-slate-900">{i.numero_historia}</span>
                    <span className="block truncate text-xs text-slate-500">{i.servicio} · {i.paciente}</span>
                  </span>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-300" />
                </button>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <TypeChip i={i} short />
                  <span className={cx('rounded px-1.5 py-0.5 text-[11px] font-medium', PRIORIDAD_META[i.prioridad].chip)}>{PRIORIDAD_META[i.prioridad].label}</span>
                  <span className="ml-auto"><DelayBadge h={i.horas_demora} /></span>
                </div>
                <dl className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
                  <div><dt className="text-slate-500">Actual</dt><dd className={cx('font-medium', done ? 'text-emerald-700' : isTrace(i) ? 'text-rose-700' : 'text-slate-800')}>{done ? i.ubicacion_correcta : i.ubicacion_detectada}</dd></div>
                  {!done && <div><dt className="text-slate-500">Correcta</dt><dd className="font-medium text-slate-800">{i.ubicacion_correcta}</dd></div>}
                </dl>
                <div className="mt-3">
                  {done ? (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4" />{i.accion_resolucion}</p>
                  ) : (
                    <ResolveButton i={i} busy={busy === i.id} onClick={() => doResolve(i)} block />
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {rows.length === 0 && (
        <div className="flex flex-col items-center gap-1.5 px-6 py-14 text-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          <p className="mt-1 text-sm font-semibold text-slate-900">Nada pendiente con este filtro</p>
          <p className="max-w-sm text-[13px] text-slate-500">Cambia el tipo o el servicio, o activa «Mostrar resueltas» para ver el histórico de acciones.</p>
        </div>
      )}
      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">{rows.length} registros · pulsa una fila para abrir su ficha de trazabilidad</div>
    </section>
  );
}
