import { useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { KpiCards } from './KpiCards';
import { ActivityChart } from './ActivityChart';
import { PriorityAlerts } from './PriorityAlerts';
import { Ranking } from './Ranking';
import { TraceCenter, type TraceFilter } from './TraceCenter';

export function ExecutiveView() {
  const [filter, setFilter] = useState<TraceFilter>('todas');
  const traceRef = useRef<HTMLDivElement>(null);

  const goToTrace = (f: TraceFilter) => {
    setFilter(f);
    traceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const today = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-[26px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900 sm:text-[28px]">Resumen del hospital</h1>
          <p className="mt-1.5 text-sm text-slate-500">Altas, trazabilidad documental y rendimiento por servicio.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-2 text-xs font-medium text-slate-600">
          <CalendarDays className="h-4 w-4 text-slate-400" /> <span className="inline-block first-letter:uppercase">{today}</span>
        </span>
      </div>

      <div className="mt-6"><KpiCards onFilter={goToTrace} /></div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-1"><PriorityAlerts onFilter={goToTrace} /></div>
        <div className="min-w-0 lg:col-span-2"><ActivityChart /></div>
      </div>

      <div className="mt-5"><Ranking /></div>

      <div ref={traceRef} className="mt-5 scroll-mt-4">
        <TraceCenter filter={filter} onFilterChange={setFilter} />
      </div>

      <footer className="pt-8 text-center text-xs text-slate-400">
        HOSPITALDATA · Datos ficticios con fines demostrativos · SQLite en WebAssembly guardado en este navegador
      </footer>
    </div>
  );
}
