import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { openDatabase, resetDatabase } from '../db/database';
import { ACCIONES, getDeptStats, getIncidents, getKpis, resolveIncident, type DeptStats, type IncidentRow, type Kpis } from '../db/queries';

export interface Toast {
  id: number;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'danger';
}

interface DataState {
  ready: boolean;
  error: string | null;
  version: number;
  stats: DeptStats[];
  kpis: Kpis | null;
  openIncidents: IncidentRow[];
  resolve: (incidentId: number) => Promise<void>;
  reset: () => Promise<void>;
  /** Expediente abierto en la ficha de trazabilidad */
  recordId: number | null;
  openRecord: (id: number | null) => void;
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
  /** Servicio con cambio reciente (para animaciones 3D) */
  pulseDept: string | null;
}

const Ctx = createContext<DataState | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [recordId, setRecordId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pulseDept, setPulseDept] = useState<string | null>(null);

  useEffect(() => {
    openDatabase()
      .then(() => setReady(true))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const stats = useMemo(() => (ready ? getDeptStats() : []), [ready, version]);
  const kpis = useMemo(() => (ready ? getKpis(stats) : null), [ready, stats]);
  const openIncidents = useMemo(() => (ready ? getIncidents({ estado: 'abierta' }) : []), [ready, version]);

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 4200);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((prev) => prev.filter((x) => x.id !== id)), []);

  const resolve = useCallback(
    async (incidentId: number) => {
      const before = getDeptStats();
      const inc = await resolveIncident(incidentId);
      if (!inc) return;
      const after = getDeptStats();
      const b = before.find((s) => s.id === inc.departamento_id);
      const a = after.find((s) => s.id === inc.departamento_id);
      setVersion((v) => v + 1);
      setPulseDept(inc.departamento_id);
      setTimeout(() => setPulseDept(null), 2200);
      const delta = a && b ? a.eficiencia - b.eficiencia : 0;
      pushToast({
        tone: 'success',
        title: ACCIONES[inc.tipo].resultado,
        description: `${inc.codigo} · ${a?.nombre_corto ?? ''} — eficiencia ${a?.eficiencia ?? '-'}%${delta ? ` (${delta > 0 ? '+' : ''}${delta})` : ''}`,
      });
    },
    [pushToast],
  );

  const reset = useCallback(async () => {
    setReady(false);
    await resetDatabase();
    setRecordId(null);
    setReady(true);
    setVersion((v) => v + 1);
    pushToast({ tone: 'info', title: 'Demo restablecida', description: 'La base de datos SQLite ha vuelto a su estado inicial.' });
  }, [pushToast]);

  const value: DataState = {
    ready, error, version, stats, kpis, openIncidents, resolve, reset,
    recordId, openRecord: setRecordId, toasts, pushToast, dismissToast, pulseDept,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useData fuera de DataProvider');
  return c;
}
