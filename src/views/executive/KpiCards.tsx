import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { Activity, ArrowRight, FolderOpen, History, SearchX, type LucideIcon } from 'lucide-react';
import { useData } from '../../store/DataContext';
import { getActivity } from '../../db/queries';
import { cx, fmt } from '../../lib/ui';
import type { TraceFilter } from './TraceCenter';
import { AnimatedNumber } from '../../components/AnimatedNumber';

interface CardDef {
  key: string;
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  icon: LucideIcon;
  /** color del trazo: navy neutro salvo que la cifra sea una alerta real */
  stroke: string;
  iconTone: string;
  foot: React.ReactNode;
  series: number[];
  filter: TraceFilter;
  action: string;
}

export function KpiCards({ onFilter }: { onFilter: (f: TraceFilter) => void }) {
  const { kpis, version } = useData();
  const act = useMemo(() => getActivity(14), [version]);
  if (!kpis) return null;

  const cards: CardDef[] = [
    {
      key: 'total', label: 'Expedientes totales', value: kpis.totalExp, icon: FolderOpen, stroke: '#334155', iconTone: 'bg-slate-100 text-slate-600',
      foot: <span className="text-slate-500"><b className="font-semibold text-slate-700">{kpis.abiertas}</b> con trámite abierto</span>,
      series: act.map((a) => a.ingresos), filter: 'todas', action: 'Ver todas las incidencias',
    },
    {
      key: 'pend', label: 'Informes pendientes', value: kpis.pendientes, icon: History, stroke: '#D97706', iconTone: 'bg-amber-50 text-amber-600',
      foot: <span className="text-slate-500">+ <b className="font-semibold text-slate-700">{kpis.sinFirma}</b> devueltos por falta de firma</span>,
      series: act.map((a) => Math.max(0, a.ingresos - a.procesos + 40)), filter: 'informe_pendiente', action: 'Ver informes pendientes',
    },
    {
      key: 'lost', label: 'Historias perdidas / mal ubicadas', value: kpis.perdidasMal, icon: SearchX, stroke: '#E11D48', iconTone: 'bg-rose-50 text-rose-600',
      foot: <span className="text-rose-700"><b className="font-semibold">{kpis.perdidas}</b> perdidas · <b className="font-semibold">{kpis.malArchivadas}</b> mal archivadas</span>,
      series: act.map((a) => a.incidencias), filter: 'historia_perdida', action: 'Ver historias perdidas',
    },
    {
      key: 'eff', label: 'Eficiencia global', value: kpis.eficienciaGlobal, suffix: '%', decimals: 1, icon: Activity, stroke: '#059669', iconTone: 'bg-emerald-50 text-emerald-600',
      foot: <span className="text-slate-500">Tramitación media <b className="font-semibold text-slate-700">{fmt(kpis.tiempoMedio)} h</b> · {kpis.resueltasHoy} resueltas hoy</span>,
      series: act.map((a) => Math.round((a.procesos / Math.max(1, a.procesos + a.incidencias)) * 100)), filter: 'todas', action: 'Ver ranking y trazabilidad',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <button
          key={c.key}
          onClick={() => onFilter(c.filter)}
          aria-label={`${c.label}: ${c.value}${c.suffix ?? ''}. ${c.action}`}
          className="card card-link group relative overflow-hidden p-5 text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-medium text-slate-500">{c.label}</p>
            <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-[10px]', c.iconTone)}>
              <c.icon className="h-[18px] w-[18px]" />
            </span>
          </div>
          <p className="mt-1 text-[32px] font-bold leading-none tracking-[-0.03em] text-slate-900">
            <AnimatedNumber value={c.value} decimals={c.decimals ?? 0} />
            {c.suffix && <span className="ml-0.5 text-[22px] font-semibold tracking-normal text-slate-400">{c.suffix}</span>}
          </p>
          <div className="-mx-1 mt-4 h-9" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={c.series.map((v, i) => ({ i, v }))} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`sp-${c.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c.stroke} stopOpacity={0.16} />
                    <stop offset="100%" stopColor={c.stroke} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke={c.stroke} strokeWidth={1.75} fill={`url(#sp-${c.key})`} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
            {c.foot}
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-slate-500" />
          </div>
        </button>
      ))}
    </div>
  );
}
