import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronRight, Loader2, MapPin, UserRound, X } from 'lucide-react';
import { useData } from '../../store/DataContext';
import { ACCIONES, getIncidents, type DeptStats } from '../../db/queries';
import { cx, demora, effColor, ESTADO_META, TIPO_META } from '../../lib/ui';
import { EASE_OUT, T } from '../../lib/motion';

function Gauge({ value }: { value: number }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const color = effColor(value);
  return (
    <div className="relative h-[68px] w-[68px] shrink-0" role="img" aria-label={`Eficiencia ${value} %`}>
      <svg viewBox="0 0 68 68" className="h-full w-full -rotate-90">
        <circle cx="34" cy="34" r={r} fill="none" stroke="#e2e8f0" strokeWidth="5" />
        <motion.circle
          cx="34" cy="34" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={T.move}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-base font-bold tracking-[-0.02em]" style={{ color }}>{value}<span className="text-[11px] font-semibold">%</span></span>
      </div>
    </div>
  );
}

export function DeptPanelContent({ stat, onClose }: { stat: DeptStats; onClose: () => void }) {
  const { version, resolve, openRecord } = useData();
  const [busy, setBusy] = useState<number | null>(null);
  const incidents = useMemo(() => getIncidents({ deptId: stat.id }), [stat.id, version]);
  const meta = ESTADO_META[stat.estado];

  const metrics = [
    { k: 'informe_pendiente', v: stat.pendientes },
    { k: 'historia_perdida', v: stat.perdidas },
    { k: 'ubicacion_erronea', v: stat.mal_archivadas },
    { k: 'falta_firma', v: stat.sin_firma },
  ] as const;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-start gap-4 px-5 pb-4 pt-5">
        <Gauge value={stat.eficiencia} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-semibold leading-tight tracking-[-0.015em] text-slate-900">{stat.nombre}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className={cx('inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium ring-1', meta.ring, meta.text)}>
              <span className={cx('h-1.5 w-1.5 rounded-full', meta.bg)} />{meta.label}
            </span>
            <span className="text-xs text-slate-500">Puesto {stat.rank} de 8</span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-slate-500"><UserRound className="h-3 w-3 shrink-0" />{stat.responsable}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-slate-500"><MapPin className="h-3 w-3 shrink-0" />{stat.ubicacion}</p>
        </div>
        <button onClick={onClose} className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-900/[0.05] hover:text-slate-700" aria-label="Cerrar panel">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Desglose: neutro; el color solo aparece si hay incidencias de ese tipo */}
      <dl className="mx-5 grid grid-cols-4 divide-x divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white/70">
        {metrics.map((m) => {
          const M = TIPO_META[m.k];
          return (
            <div key={m.k} className="px-1 py-2.5 text-center">
              <dd className={cx('text-lg font-bold leading-none tracking-[-0.02em]', m.v > 0 ? M.text : 'text-slate-300')}>{m.v}</dd>
              <dt className="mt-1.5 text-[11px] leading-tight text-slate-500">{M.short}</dt>
            </div>
          );
        })}
      </dl>

      <dl className="mx-5 mt-2 grid grid-cols-3 text-center text-xs">
        <div className="py-1.5"><dt className="text-slate-500">T. medio</dt><dd className="font-semibold text-slate-800">{stat.tiempo_medio} h</dd></div>
        <div className="py-1.5"><dt className="text-slate-500">Cierre</dt><dd className="font-semibold text-slate-800">{stat.tasa_cierre}%</dd></div>
        <div className="py-1.5"><dt className="text-slate-500">Expedientes</dt><dd className="font-semibold text-slate-800">{stat.total_exp}</dd></div>
      </dl>

      <div className="mx-5 mt-3 flex items-center justify-between border-t border-slate-200/80 pt-3">
        <h4 className="text-[13px] font-semibold text-slate-900">Incidencias abiertas</h4>
        <span className="text-xs text-slate-500">{incidents.length}</span>
      </div>
      <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-5 pb-5 scroll-thin">
        <AnimatePresence initial={false} mode="popLayout">
          {incidents.map((i) => {
            const M = TIPO_META[i.tipo];
            return (
              <motion.div
                key={i.id}
                layout
                transition={T.move}
                exit={{ opacity: 0, x: 32, transition: { duration: 0.22, ease: EASE_OUT } }}
                className="rounded-xl border border-slate-200/80 bg-white p-3"
              >
                <button onClick={() => openRecord(i.expediente_id)} className="flex w-full items-center gap-2.5 rounded-md text-left active:scale-100" aria-label={`Abrir ficha de ${i.numero_historia}`}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 ring-1 ring-slate-200"><M.icon className={cx('h-4 w-4', M.text)} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[13px] font-medium text-slate-900">{i.numero_historia}</span>
                    <span className="block truncate text-[11px] text-slate-500">{M.label} · {i.ubicacion_detectada}</span>
                  </span>
                  <span className={cx('shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium', i.horas_demora > 72 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600')}>{demora(i.horas_demora)}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                </button>
                <button
                  disabled={busy === i.id}
                  onClick={async () => { setBusy(i.id); await resolve(i.id); setBusy(null); }}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-900 py-2 text-xs font-medium text-white hover:bg-navy-700 disabled:opacity-60"
                >
                  {busy === i.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                  {ACCIONES[i.tipo].label}
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {incidents.length === 0 && (
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1, transition: T.panel }} className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-[13px] font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0" /> Servicio sin incidencias abiertas
          </motion.div>
        )}
      </div>
    </div>
  );
}
