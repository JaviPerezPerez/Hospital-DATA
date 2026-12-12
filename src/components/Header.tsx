import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Box, ChevronDown, LayoutDashboard, RotateCcw, Search, ShieldCheck, Database, X } from 'lucide-react';
import { useData } from '../store/DataContext';
import { searchRecords } from '../db/queries';
import { cx, TIPO_META, demora } from '../lib/ui';
import { T } from '../lib/motion';

export type ViewMode = 'twin' | 'exec';

const logo = `${import.meta.env.BASE_URL}favicon-192.png`;

/** Popovers: escalan desde su disparador (esquina superior derecha), nunca desde el centro. */
const popover = {
  initial: { opacity: 0, scale: 0.97, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0, transition: T.pop },
  exit: { opacity: 0, scale: 0.98, transition: T.popExit },
};

function useClickOutside(ref: React.RefObject<HTMLElement | null>, cb: () => void) {
  useEffect(() => {
    const h = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) cb();
    };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && cb();
    document.addEventListener('pointerdown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('pointerdown', h);
      document.removeEventListener('keydown', k);
    };
  }, [ref, cb]);
}

function ViewSwitch({ view, onChange, compact }: { view: ViewMode; onChange: (v: ViewMode) => void; compact?: boolean }) {
  const opts: { id: ViewMode; label: string; short: string; icon: typeof Box }[] = [
    { id: 'twin', label: 'Gemelo Digital 3D', short: '3D', icon: Box },
    { id: 'exec', label: 'Panel Ejecutivo', short: 'Ejecutivo', icon: LayoutDashboard },
  ];
  return (
    <div role="tablist" aria-label="Modo de vista" className={cx('relative flex rounded-[10px] bg-white/[0.05] p-[3px] ring-1 ring-inset ring-white/[0.08]', compact && 'w-full')}>
      {opts.map((o) => {
        const active = view === o.id;
        return (
          <button
            key={o.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.id)}
            className={cx(
              'relative z-10 flex flex-1 items-center justify-center gap-2 rounded-[7px] px-3.5 py-1.5 text-[13px] font-semibold',
              active ? 'text-navy-900' : 'text-slate-400 hover:text-white',
            )}
          >
            {active && (
              <motion.span
                layoutId={compact ? 'view-pill-m' : 'view-pill-d'}
                className="absolute inset-0 -z-10 rounded-[7px] bg-white"
                transition={T.move}
              />
            )}
            <o.icon className={cx('h-4 w-4', active ? 'text-emerald-600' : '')} strokeWidth={2} />
            <span className="whitespace-nowrap">{compact ? o.short : o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function QuickSearch() {
  const { openRecord, version } = useData();
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  const results = term.length >= 2 ? searchRecords(term) : [];
  void version;
  return (
    <div ref={ref} className="relative hidden xl:block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input
        value={term}
        onChange={(e) => { setTerm(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Buscar nº de historia…"
        aria-label="Buscar expediente por número de historia o paciente"
        className="w-56 rounded-[10px] bg-white/[0.05] py-2 pl-9 pr-3 text-[13px] text-white outline-none ring-1 ring-inset ring-white/[0.08] transition-[box-shadow,background-color] placeholder:text-slate-500 focus:bg-white/[0.08] focus:ring-emerald-400/50"
      />
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.ul {...popover} style={{ transformOrigin: 'top right' }} className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl bg-white py-1 shadow-[var(--shadow-pop)]">
            {results.map((r) => (
              <li key={r.id}>
                <button onClick={() => { openRecord(r.id); setOpen(false); setTerm(''); }} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-slate-50 active:scale-100">
                  <span>
                    <span className="block font-mono text-[13px] font-semibold text-slate-900">{r.numero_historia}</span>
                    <span className="block text-xs text-slate-500">{r.paciente} · {r.servicio}</span>
                  </span>
                  <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-medium ring-1', r.estado === 'cerrado' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : r.estado === 'pendiente' ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-rose-50 text-rose-700 ring-rose-200')}>{r.estado}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function Notifications() {
  const { openIncidents, openRecord, kpis } = useData();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  const criticas = openIncidents.filter((i) => i.prioridad === 'critica');
  const unread = Math.max(0, criticas.length - seen);
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => { setOpen((o) => !o); setSeen(criticas.length); }}
        className={cx('relative grid h-10 w-10 place-items-center rounded-[10px] text-slate-400 hover:bg-white/[0.06] hover:text-white', open && 'bg-white/[0.06] text-white')}
        aria-label={`Notificaciones: ${criticas.length} alertas críticas`}
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center">
            <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-rose-500" />
            <span className="relative rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-navy-900">{unread}</span>
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            {...popover}
            style={{ transformOrigin: 'top right' }}
            className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-pop)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Alertas críticas</p>
                <p className="text-xs text-slate-500">{criticas.length} abiertas · {kpis?.resueltasHoy ?? 0} resueltas hoy</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Cerrar notificaciones" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
            </div>
            <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto scroll-thin">
              {criticas.length === 0 && (
                <li className="px-4 py-8 text-center">
                  <p className="text-sm font-medium text-slate-800">Sin alertas críticas</p>
                  <p className="mt-0.5 text-xs text-slate-500">Las historias perdidas y mal archivadas aparecerán aquí.</p>
                </li>
              )}
              {criticas.map((i) => {
                const M = TIPO_META[i.tipo];
                return (
                  <li key={i.id}>
                    <button onClick={() => { openRecord(i.expediente_id); setOpen(false); }} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50 active:scale-100">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600"><M.icon className="h-4 w-4" /></span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold text-slate-900">{M.label} · <span className="font-mono">{i.numero_historia}</span></span>
                        <span className="block truncate text-xs text-slate-500">{i.servicio} · {demora(i.horas_demora)} · {i.ultimo_punto_control}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Profile() {
  const { reset } = useData();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => { setOpen(false); setConfirm(false); });
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menú de perfil" className={cx('flex items-center gap-2.5 rounded-[10px] py-1 pl-1 pr-2 hover:bg-white/[0.06]', open && 'bg-white/[0.06]')}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-[13px] font-semibold text-white">A</span>
        <span className="hidden text-left lg:block">
          <span className="block text-[13px] font-semibold leading-tight text-white">Admin. Principal</span>
          <span className="block text-xs text-slate-400">Gestión</span>
        </span>
        <ChevronDown className={cx('h-4 w-4 text-slate-500 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div {...popover} style={{ transformOrigin: 'top right' }} className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl bg-white p-1.5 shadow-[var(--shadow-pop)]">
            <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Admin. Principal</p>
                <p className="text-xs text-slate-500">Supervisión administrativa</p>
              </div>
            </div>
            <div className="mx-3 flex items-center gap-2 border-t border-line py-2.5 text-xs text-slate-500">
              <Database className="h-3.5 w-3.5" /> SQLite (WASM) · guardado en este navegador
            </div>
            {!confirm ? (
              <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <RotateCcw className="h-4 w-4 text-slate-500" /> Resetear Demo
              </button>
            ) : (
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-xs leading-relaxed text-rose-800">Se descartarán todos los cambios y se restaurará el estado inicial de la base de datos.</p>
                <div className="mt-2.5 flex gap-2">
                  <button onClick={() => setConfirm(false)} className="flex-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-rose-200 hover:bg-rose-50/50">Cancelar</button>
                  <button onClick={() => { void reset(); setOpen(false); setConfirm(false); }} className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">Restablecer</button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Header({ view, onViewChange }: { view: ViewMode; onViewChange: (v: ViewMode) => void }) {
  const { reset } = useData();
  return (
    <header className="relative z-40 shrink-0 border-b border-white/[0.06] bg-navy-900 text-white">
      <div className="flex h-16 items-center gap-3 px-3 sm:px-5 lg:h-[68px] lg:px-7">
        <a href="./" className="flex min-w-0 items-center gap-3 rounded-lg">
          <img src={logo} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-[10px]" />
          <span className="min-w-0">
            <span className="block text-[17px] font-extrabold leading-tight tracking-[-0.02em] lg:text-lg">HOSPITAL<span className="text-emerald-400">DATA</span></span>
            <span className="hidden truncate text-xs text-slate-400 sm:block">Sistema de inteligencia y optimización administrativa</span>
          </span>
        </a>

        <div className="mx-auto hidden md:block">
          <ViewSwitch view={view} onChange={onViewChange} />
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5 md:ml-0">
          <QuickSearch />
          <button onClick={() => void reset()} className="hidden items-center gap-1.5 rounded-[10px] px-3 py-2 text-xs font-medium text-slate-400 ring-1 ring-inset ring-white/[0.08] hover:bg-white/[0.06] hover:text-white lg:flex">
            <RotateCcw className="h-3.5 w-3.5" /> Resetear Demo
          </button>
          <Notifications />
          <Profile />
        </div>
      </div>
      <div className="px-3 pb-3 md:hidden">
        <ViewSwitch view={view} onChange={onViewChange} compact />
      </div>
    </header>
  );
}
