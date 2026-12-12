import { AlertTriangle, FileClock, FileSignature, MapPinOff, SearchX, type LucideIcon } from 'lucide-react';
import type { EstadoServicio, Prioridad, TipoIncidencia } from '../db/queries';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * Paleta contenida: el TIPO de incidencia se distingue por icono y etiqueta (neutros);
 * el color se reserva a la gravedad real: coral = trazabilidad rota, ámbar = flujo retrasado.
 */
export const TIPO_META: Record<TipoIncidencia, { label: string; short: string; icon: LucideIcon; chip: string; tone: 'danger' | 'warn'; text: string }> = {
  informe_pendiente: { label: 'Informe pendiente', short: 'Pendiente', icon: FileClock, chip: 'bg-slate-50 text-slate-700 ring-slate-200', tone: 'warn', text: 'text-amber-600' },
  historia_perdida: { label: 'Historia perdida', short: 'Perdida', icon: SearchX, chip: 'bg-slate-50 text-slate-700 ring-slate-200', tone: 'danger', text: 'text-rose-600' },
  ubicacion_erronea: { label: 'Ubicación errónea', short: 'Mal archivada', icon: MapPinOff, chip: 'bg-slate-50 text-slate-700 ring-slate-200', tone: 'danger', text: 'text-rose-600' },
  falta_firma: { label: 'Falta de firmas', short: 'Sin firma', icon: FileSignature, chip: 'bg-slate-50 text-slate-700 ring-slate-200', tone: 'warn', text: 'text-amber-600' },
};

export const PRIORIDAD_META: Record<Prioridad, { label: string; chip: string }> = {
  critica: { label: 'Crítica', chip: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  alta: { label: 'Alta', chip: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  media: { label: 'Media', chip: 'bg-slate-50 text-slate-600 ring-1 ring-slate-200' },
};

export const ESTADO_META: Record<EstadoServicio, { label: string; hex: string; text: string; bg: string; ring: string; icon: LucideIcon }> = {
  optimo: { label: 'Óptimo', hex: '#10B981', text: 'text-emerald-700', bg: 'bg-emerald-500', ring: 'ring-emerald-200', icon: AlertTriangle },
  advertencia: { label: 'Advertencia', hex: '#F59E0B', text: 'text-amber-700', bg: 'bg-amber-500', ring: 'ring-amber-200', icon: AlertTriangle },
  critico: { label: 'Crítico', hex: '#F43F5E', text: 'text-rose-700', bg: 'bg-rose-500', ring: 'ring-rose-200', icon: AlertTriangle },
};

export const effColor = (e: number) => (e >= 75 ? '#059669' : e >= 50 ? '#D97706' : '#E11D48');

export const fmt = (n: number) => n.toLocaleString('es-ES');

export const demora = (h: number) => (h > 72 ? '> 72 h' : `${h} h`);

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const dayLabel = (iso: string) => DIAS[new Date(iso + 'T12:00:00').getDay()];
export const shortDate = (iso: string) => {
  const d = new Date(iso.replace(' ', 'T'));
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
};
export const dateTime = (iso: string) => {
  const d = new Date(iso.replace(' ', 'T'));
  return d.toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};
