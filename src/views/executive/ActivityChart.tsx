import { useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../../store/DataContext';
import { getActivity } from '../../db/queries';
import { cx, dayLabel, shortDate } from '../../lib/ui';

const SERIES = [
  { key: 'procesos', label: 'Procesos completados', color: '#10B981' },
  { key: 'ingresos', label: 'Nuevos ingresos / altas', color: '#0B132B' },
  { key: 'incidencias', label: 'Incidencias detectadas', color: '#F43F5E' },
] as const;

interface TipProps { active?: boolean; payload?: { dataKey: string; value: number }[]; label?: string }

function ChartTooltip({ active, payload, label }: TipProps) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="min-w-[220px] rounded-xl bg-navy-900 px-3.5 py-3 text-xs text-white shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_14px_32px_-12px_rgb(2_6_23/0.5)]">
      <p className="mb-2 font-medium text-slate-400 first-letter:uppercase">{new Date(label + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
      {SERIES.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key);
        return p ? (
          <p key={s.key} className="flex items-center justify-between gap-6 py-0.5">
            <span className="flex items-center gap-2 text-slate-300"><span className="h-2 w-2 rounded-full" style={{ background: s.key === 'ingresos' ? '#94A3B8' : s.color }} />{s.label}</span>
            <span className="font-semibold">{p.value}</span>
          </p>
        ) : null;
      })}
    </div>
  );
}

export function ActivityChart() {
  const { version } = useData();
  const [range, setRange] = useState<7 | 30>(7);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const data = useMemo(() => getActivity(range), [range, version]);
  const anim = { animationDuration: 500, animationEasing: 'ease-out' as const };

  return (
    <section className="card flex h-full flex-col" aria-labelledby="act-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <h2 id="act-title" className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">
          Actividad administrativa <span className="font-normal text-slate-400">· últimos {range} días</span>
        </h2>
        <div role="tablist" aria-label="Rango" className="flex rounded-[9px] bg-slate-100 p-[3px] text-[13px]">
          {([7, 30] as const).map((r) => (
            <button
              key={r}
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={cx('rounded-[7px] px-3 py-1 font-medium', range === r ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgb(15_23_42/0.08)]' : 'text-slate-500 hover:text-slate-800')}
            >
              {r === 7 ? 'Semana' : 'Mes'}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-[280px] flex-1 px-2 pt-4 sm:min-h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="g-proc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#F1F5F9" vertical={false} />
            <XAxis dataKey="fecha" tickFormatter={(v: string) => (range === 7 ? dayLabel(v) : shortDate(v))} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} interval={range === 7 ? 0 : 'preserveStartEnd'} minTickGap={16} dy={6} />
            <YAxis tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }} />
            {!hidden.procesos && <Area type="monotone" dataKey="procesos" stroke="#10B981" strokeWidth={2.25} fill="url(#g-proc)" dot={range === 7 ? { r: 3.5, fill: '#10B981', strokeWidth: 0 } : false} activeDot={{ r: 5, strokeWidth: 2.5, stroke: '#fff' }} {...anim} />}
            {!hidden.ingresos && <Line type="monotone" dataKey="ingresos" stroke="#0B132B" strokeWidth={1.75} strokeDasharray="4 4" dot={range === 7 ? { r: 3, fill: '#0B132B', strokeWidth: 0 } : false} activeDot={{ r: 4.5, strokeWidth: 2.5, stroke: '#fff' }} {...anim} />}
            {!hidden.incidencias && <Line type="monotone" dataKey="incidencias" stroke="#F43F5E" strokeWidth={2} dot={range === 7 ? { r: 3, fill: '#F43F5E', strokeWidth: 0 } : false} activeDot={{ r: 4.5, strokeWidth: 2.5, stroke: '#fff' }} {...anim} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap justify-center gap-x-1 gap-y-1 px-4 pb-4 pt-2">
        {SERIES.map((s) => (
          <button
            key={s.key}
            aria-pressed={!hidden[s.key]}
            onClick={() => setHidden((h) => ({ ...h, [s.key]: !h[s.key] }))}
            className={cx('flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-slate-50', hidden[s.key] ? 'text-slate-400' : 'text-slate-600')}
          >
            <span className="h-2.5 w-2.5 rounded-full transition-opacity" style={{ background: s.color, opacity: hidden[s.key] ? 0.25 : 1 }} /> {s.label}
          </button>
        ))}
      </div>
    </section>
  );
}
