import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useData } from '../../store/DataContext';
import type { DeptStats } from '../../db/queries';
import { cx, effColor, ESTADO_META } from '../../lib/ui';
import { T } from '../../lib/motion';

type SortKey = 'eficiencia' | 'tiempo_medio' | 'tasa_resolucion' | 'abiertas';

const COLS: { key: SortKey; label: string; asc: boolean }[] = [
  { key: 'eficiencia', label: 'Eficiencia', asc: false },
  { key: 'tiempo_medio', label: 'T. medio', asc: true },
  { key: 'tasa_resolucion', label: 'Resolución', asc: false },
  { key: 'abiertas', label: 'Abiertas', asc: true },
];

export function Ranking() {
  const { stats } = useData();
  const [sort, setSort] = useState<SortKey>('eficiencia');
  const asc = COLS.find((c) => c.key === sort)!.asc;
  const rows = [...stats].sort((a, b) => (asc ? a[sort] - b[sort] : b[sort] - a[sort]));
  const byEff = [...stats].sort((a, b) => b.eficiencia - a.eficiencia);
  const best = byEff[0];
  const worst = byEff[byEff.length - 1];

  return (
    <section className="card overflow-hidden" aria-labelledby="rank-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <h2 id="rank-title" className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">Rendimiento por servicio</h2>
        <div className="flex flex-wrap gap-2 text-xs">
          {best && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800 ring-1 ring-emerald-200"><ArrowUp className="h-3 w-3" />{best.nombre_corto} · {best.eficiencia}%</span>}
          {worst && <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 font-medium text-rose-800 ring-1 ring-rose-200"><ArrowDown className="h-3 w-3" />{worst.nombre_corto} · {worst.eficiencia}%</span>}
        </div>
      </div>

      <div className="grid lg:grid-cols-5">
        {/* Barras horizontales */}
        <div className="min-w-0 border-b border-slate-100 p-5 lg:col-span-2 lg:border-b-0 lg:border-r">
          <p className="text-xs font-medium text-slate-500">Índice de Eficiencia Administrativa</p>
          <ol className="mt-4 space-y-3.5">
            {byEff.map((s, i) => (
              <motion.li key={s.id} layout="position" transition={T.move}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2.5 font-medium text-slate-700">
                    <span className="w-4 text-right text-xs text-slate-400">{i + 1}</span>
                    {s.nombre_corto}
                  </span>
                  <span className="font-semibold" style={{ color: effColor(s.eficiencia) }}>{s.eficiencia}%</span>
                </div>
                <div className="ml-[26px] h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    className="h-full w-full origin-left rounded-full"
                    style={{ background: effColor(s.eficiencia) }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: s.eficiencia / 100 }}
                    transition={{ ...T.move, delay: i * 0.035 }}
                  />
                </div>
              </motion.li>
            ))}
          </ol>
          <p className="mt-5 text-xs leading-relaxed text-slate-500">
            45 % tasa de cierre + 20 % tasa de resolución + 35 % rapidez de tramitación, menos penalización por incidencias críticas. Calculado en SQLite.
          </p>
        </div>

        {/* Tabla ordenable / tarjetas en móvil */}
        <div className="min-w-0 lg:col-span-3">
          <div role="tablist" aria-label="Ordenar por" className="flex gap-1.5 overflow-x-auto px-4 pt-4 text-xs scroll-thin md:hidden">
            {COLS.map((c) => (
              <button key={c.key} role="tab" aria-selected={sort === c.key} onClick={() => setSort(c.key)} className={cx('shrink-0 rounded-full px-3 py-1.5 font-medium', sort === c.key ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-line')}>{c.label}</button>
            ))}
          </div>
          <table className="hidden w-full text-[13px] md:table">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                <th className="px-5 py-3 font-medium">Servicio</th>
                {COLS.map((c) => (
                  <th key={c.key} className="px-3 py-3 text-right font-medium" aria-sort={sort === c.key ? (c.asc ? 'ascending' : 'descending') : undefined}>
                    <button onClick={() => setSort(c.key)} className={cx('inline-flex items-center gap-1 rounded px-1 hover:text-slate-800', sort === c.key && 'text-slate-900')}>
                      {c.label}{sort === c.key && (c.asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  </th>
                ))}
                <th className="px-5 py-3 text-right font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => <Row key={s.id} s={s} />)}
            </tbody>
          </table>
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 md:hidden">
            {rows.map((s) => <MobileCard key={s.id} s={s} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ s }: { s: DeptStats }) {
  const m = ESTADO_META[s.estado];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-xs font-medium ring-1', m.ring, m.text)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', m.bg)} />{m.label}
    </span>
  );
}

function Row({ s }: { s: DeptStats }) {
  return (
    <motion.tr layout="position" transition={T.move} className="border-b border-slate-100/80 last:border-0 hover:bg-slate-50/70">
      <td className="px-5 py-3">
        <p className="font-medium text-slate-900">{s.nombre}</p>
        <p className="text-xs text-slate-500">{s.total_exp} expedientes · {s.responsable}</p>
      </td>
      <td className="px-3 py-3 text-right font-semibold" style={{ color: effColor(s.eficiencia) }}>{s.eficiencia}%</td>
      <td className="px-3 py-3 text-right text-slate-600">{s.tiempo_medio} h</td>
      <td className="px-3 py-3 text-right text-slate-600">{s.tasa_resolucion}%</td>
      <td className="px-3 py-3 text-right font-medium text-slate-800">{s.abiertas}</td>
      <td className="px-5 py-3 text-right"><StatusBadge s={s} /></td>
    </motion.tr>
  );
}

function MobileCard({ s }: { s: DeptStats }) {
  return (
    <motion.div layout="position" transition={T.move} className="rounded-xl border border-line p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{s.nombre}</p>
          <p className="text-xs text-slate-500">{s.total_exp} expedientes</p>
        </div>
        <span className="text-xl font-bold tracking-[-0.02em]" style={{ color: effColor(s.eficiencia) }}>{s.eficiencia}%</span>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-slate-50 py-2"><dt className="text-slate-500">T. medio</dt><dd className="font-semibold text-slate-800">{s.tiempo_medio} h</dd></div>
        <div className="rounded-lg bg-slate-50 py-2"><dt className="text-slate-500">Resolución</dt><dd className="font-semibold text-slate-800">{s.tasa_resolucion}%</dd></div>
        <div className="rounded-lg bg-slate-50 py-2"><dt className="text-slate-500">Abiertas</dt><dd className="font-semibold text-slate-800">{s.abiertas}</dd></div>
      </dl>
      <div className="mt-3"><StatusBadge s={s} /></div>
    </motion.div>
  );
}
