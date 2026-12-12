import { AlertTriangle, ChevronRight, MapPinOff, Trophy, XCircle, type LucideIcon } from 'lucide-react';
import { useData } from '../../store/DataContext';
import type { TraceFilter } from './TraceCenter';
import { cx } from '../../lib/ui';

interface Alert {
  id: string;
  tone: 'danger' | 'warn' | 'ok';
  icon: LucideIcon;
  title: string;
  text: string;
  filter: TraceFilter;
}

/** Coral = trazabilidad rota, ámbar = flujo retrasado; el dato positivo queda neutro con icono esmeralda. */
const TONES = {
  danger: { box: 'bg-rose-50/70 border-rose-200/80 hover:border-rose-300', icon: 'text-rose-600' },
  warn: { box: 'bg-amber-50/60 border-amber-200/80 hover:border-amber-300', icon: 'text-amber-600' },
  ok: { box: 'bg-white border-line hover:border-line-strong', icon: 'text-emerald-600' },
};

export function PriorityAlerts({ onFilter }: { onFilter: (f: TraceFilter) => void }) {
  const { stats, openIncidents } = useData();
  if (!stats.length) return null;

  const over72 = openIncidents.filter((i) => i.horas_demora > 72);
  const byDept = (list: typeof openIncidents) => {
    const m = new Map<string, number>();
    list.forEach((i) => m.set(i.servicio, (m.get(i.servicio) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0];
  };
  const worst72 = byDept(over72);
  const lost = openIncidents.filter((i) => i.tipo === 'historia_perdida' || i.tipo === 'ubicacion_erronea');
  const worstLost = byDept(lost);
  const firma = [...stats].sort((a, b) => b.sin_firma / b.total_exp - a.sin_firma / a.total_exp)[0];
  const best = [...stats].sort((a, b) => b.eficiencia - a.eficiencia)[0];

  const alerts: Alert[] = [];
  if (over72.length)
    alerts.push({ id: '72', tone: 'danger', icon: XCircle, title: `${over72.length} expedientes > 72 h`, text: `Plazo de tramitación excedido. Mayor concentración en ${worst72?.[0]} (${worst72?.[1]}).`, filter: 'informe_pendiente' });
  if (lost.length)
    alerts.push({ id: 'lost', tone: 'danger', icon: MapPinOff, title: `${lost.length} historias sin trazabilidad correcta`, text: `Perdidas o mal archivadas. Servicio más afectado: ${worstLost?.[0]}.`, filter: 'historia_perdida' });
  if (firma && firma.sin_firma > 0)
    alerts.push({ id: 'firma', tone: 'warn', icon: AlertTriangle, title: `${firma.nombre_corto}: documentación incompleta`, text: `El ${Math.round((firma.sin_firma / firma.total_exp) * 100)} % de sus expedientes vuelve por falta de firmas.`, filter: 'falta_firma' });
  alerts.push({ id: 'best', tone: 'ok', icon: Trophy, title: `${best.nombre_corto} lidera la eficiencia`, text: `Índice ${best.eficiencia} % · tramitación media ${best.tiempo_medio} h.`, filter: 'todas' });

  return (
    <section className="card flex h-full flex-col" aria-labelledby="alerts-title">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <h2 id="alerts-title" className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">Alertas prioritarias</h2>
        <button onClick={() => onFilter('todas')} className="rounded-md px-1.5 py-0.5 text-[13px] font-medium text-emerald-700 hover:text-emerald-800">Ver todas</button>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {alerts.map((a) => (
          <button
            key={a.id}
            onClick={() => onFilter(a.filter)}
            className={cx('group flex items-start gap-3 rounded-xl border p-3.5 text-left', TONES[a.tone].box)}
          >
            <a.icon className={cx('mt-0.5 h-[18px] w-[18px] shrink-0', TONES[a.tone].icon)} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">{a.title}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-slate-600">{a.text}</span>
            </span>
            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-slate-500" />
          </button>
        ))}
      </div>
    </section>
  );
}
