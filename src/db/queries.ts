import { all, one, run, persist } from './database';

export type TipoIncidencia = 'informe_pendiente' | 'historia_perdida' | 'ubicacion_erronea' | 'falta_firma';
export type Prioridad = 'critica' | 'alta' | 'media';
export type EstadoServicio = 'optimo' | 'advertencia' | 'critico';

export interface DeptStats {
  id: string;
  nombre: string;
  nombre_corto: string;
  responsable: string;
  ubicacion: string;
  total_exp: number;
  cerrados: number;
  abiertas: number;
  pendientes: number;
  perdidas: number;
  mal_archivadas: number;
  sin_firma: number;
  criticas: number;
  resueltas: number;
  total_inc: number;
  tiempo_medio: number;
  tasa_resolucion: number;
  tasa_cierre: number;
  eficiencia: number;
  estado: EstadoServicio;
  rank: number;
}

export interface Kpis {
  totalExp: number;
  pendientes: number;
  perdidasMal: number;
  perdidas: number;
  malArchivadas: number;
  sinFirma: number;
  abiertas: number;
  criticas: number;
  eficienciaGlobal: number;
  tiempoMedio: number;
  resueltasHoy: number;
}

export interface ActivityPoint {
  fecha: string;
  procesos: number;
  ingresos: number;
  incidencias: number;
}

export interface IncidentRow {
  id: number;
  codigo: string;
  expediente_id: number;
  numero_historia: string;
  paciente: string;
  departamento_id: string;
  servicio: string;
  tipo: TipoIncidencia;
  prioridad: Prioridad;
  estado: 'abierta' | 'resuelta';
  descripcion: string;
  ultimo_punto_control: string;
  responsable: string;
  turno: string;
  ubicacion_detectada: string;
  ubicacion_correcta: string;
  horas_demora: number;
  fecha_deteccion: string;
  fecha_resolucion: string | null;
  accion_resolucion: string | null;
}

export interface RecordDetail {
  id: number;
  numero_historia: string;
  paciente: string;
  departamento_id: string;
  servicio: string;
  fecha_ingreso: string;
  fecha_alta: string;
  facultativo: string;
  diagnostico: string;
  soporte: string;
  estado: string;
  ubicacion_actual: string;
  ubicacion_correcta: string;
  horas_tramitacion: number;
}

export interface TraceEvent {
  id: number;
  fecha: string;
  punto_control: string;
  responsable: string;
  accion: string;
}

/** Índice de Eficiencia Administrativa calculado íntegramente en SQLite. */
const DEPT_STATS_SQL = `
WITH e AS (
  SELECT departamento_id d, COUNT(*) total_exp,
         SUM(estado = 'cerrado') cerrados,
         AVG(horas_tramitacion) tiempo_medio
  FROM expedientes_alta GROUP BY departamento_id
), i AS (
  SELECT departamento_id d,
    COUNT(*) total_inc,
    SUM(estado = 'resuelta') resueltas,
    SUM(estado = 'abierta') abiertas,
    SUM(estado = 'abierta' AND tipo = 'informe_pendiente') pendientes,
    SUM(estado = 'abierta' AND tipo = 'historia_perdida') perdidas,
    SUM(estado = 'abierta' AND tipo = 'ubicacion_erronea') mal_archivadas,
    SUM(estado = 'abierta' AND tipo = 'falta_firma') sin_firma,
    SUM(estado = 'abierta' AND prioridad = 'critica') criticas
  FROM incidencias_administrativas GROUP BY departamento_id
), base AS (
  SELECT dp.id, dp.nombre, dp.nombre_corto, dp.responsable, dp.ubicacion,
    e.total_exp, e.cerrados,
    COALESCE(i.abiertas,0) abiertas, COALESCE(i.pendientes,0) pendientes,
    COALESCE(i.perdidas,0) perdidas, COALESCE(i.mal_archivadas,0) mal_archivadas,
    COALESCE(i.sin_firma,0) sin_firma, COALESCE(i.criticas,0) criticas,
    COALESCE(i.resueltas,0) resueltas, COALESCE(i.total_inc,0) total_inc,
    ROUND(e.tiempo_medio, 1) tiempo_medio,
    ROUND(100.0 * (COALESCE(i.resueltas,0) + 1) / (COALESCE(i.total_inc,0) + 1), 1) tasa_resolucion,
    ROUND(100.0 * e.cerrados / e.total_exp, 1) tasa_cierre
  FROM departamentos dp JOIN e ON e.d = dp.id LEFT JOIN i ON i.d = dp.id
)
SELECT *,
  CAST(MAX(0, MIN(100, ROUND(
      0.45 * tasa_cierre
    + 0.20 * tasa_resolucion
    + 0.35 * MAX(0, 100 - tiempo_medio * 0.6)
    - 2.0 * criticas
  ))) AS INTEGER) eficiencia
FROM base`;

export function getDeptStats(): DeptStats[] {
  const rows = all<Omit<DeptStats, 'estado' | 'rank'>>(DEPT_STATS_SQL);
  const sorted = [...rows].sort((a, b) => b.eficiencia - a.eficiencia);
  return rows.map((r) => ({
    ...r,
    rank: sorted.findIndex((s) => s.id === r.id) + 1,
    estado: r.criticas >= 4 || (r.criticas > 0 && r.eficiencia < 40) ? 'critico' : r.abiertas > 0 && r.eficiencia < 80 ? 'advertencia' : 'optimo',
  }));
}

export function getKpis(stats: DeptStats[]): Kpis {
  const sum = (k: keyof DeptStats) => stats.reduce((acc, s) => acc + (s[k] as number), 0);
  const totalExp = sum('total_exp');
  const resueltasHoy = one<{ n: number }>(`SELECT COUNT(*) n FROM trazabilidad WHERE responsable = 'Admin. Principal'`)?.n ?? 0;
  const tm = one<{ t: number }>(`SELECT ROUND(AVG(horas_tramitacion),1) t FROM expedientes_alta`)?.t ?? 0;
  return {
    totalExp,
    pendientes: sum('pendientes'),
    perdidas: sum('perdidas'),
    malArchivadas: sum('mal_archivadas'),
    perdidasMal: sum('perdidas') + sum('mal_archivadas'),
    sinFirma: sum('sin_firma'),
    abiertas: sum('abiertas'),
    criticas: sum('criticas'),
    // ponderado por volumen de expedientes
    eficienciaGlobal: Math.round((stats.reduce((a, s) => a + s.eficiencia * s.total_exp, 0) / Math.max(1, totalExp)) * 10) / 10,
    tiempoMedio: tm,
    resueltasHoy,
  };
}

export function getActivity(days: number, deptId?: string): ActivityPoint[] {
  const rows = all<ActivityPoint>(
    `SELECT fecha, SUM(procesos_completados) procesos, SUM(nuevos_ingresos) ingresos, SUM(incidencias_detectadas) incidencias
     FROM actividad_diaria
     WHERE fecha > (SELECT date(MAX(fecha), '-' || ? || ' days') FROM actividad_diaria)
       ${deptId ? 'AND departamento_id = ?' : ''}
     GROUP BY fecha ORDER BY fecha`,
    deptId ? [days, deptId] : [days],
  );
  return rows;
}

export function getIncidents(opts: { estado?: 'abierta' | 'resuelta' | 'todas'; deptId?: string } = {}): IncidentRow[] {
  const where: string[] = [];
  const params: string[] = [];
  if (opts.estado !== 'todas') {
    where.push('i.estado = ?');
    params.push(opts.estado ?? 'abierta');
  }
  if (opts.deptId) {
    where.push('i.departamento_id = ?');
    params.push(opts.deptId);
  }
  return all<IncidentRow>(
    `SELECT i.*, e.numero_historia, e.paciente, d.nombre servicio
     FROM incidencias_administrativas i
     JOIN expedientes_alta e ON e.id = i.expediente_id
     JOIN departamentos d ON d.id = i.departamento_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY i.estado = 'resuelta', CASE i.prioridad WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 ELSE 2 END, i.horas_demora DESC`,
    params,
  );
}

export function getRecord(expedienteId: number) {
  const record = one<RecordDetail>(
    `SELECT e.*, d.nombre servicio FROM expedientes_alta e JOIN departamentos d ON d.id = e.departamento_id WHERE e.id = ?`,
    [expedienteId],
  );
  const incidents = all<IncidentRow>(
    `SELECT i.*, e.numero_historia, e.paciente, d.nombre servicio FROM incidencias_administrativas i
     JOIN expedientes_alta e ON e.id = i.expediente_id JOIN departamentos d ON d.id = i.departamento_id
     WHERE i.expediente_id = ? ORDER BY i.estado`,
    [expedienteId],
  );
  const trace = all<TraceEvent>(`SELECT * FROM trazabilidad WHERE expediente_id = ? ORDER BY fecha DESC, id DESC`, [expedienteId]);
  return { record, incidents, trace };
}

export function searchRecords(term: string) {
  return all<{ id: number; numero_historia: string; paciente: string; servicio: string; estado: string }>(
    `SELECT e.id, e.numero_historia, e.paciente, d.nombre_corto servicio, e.estado FROM expedientes_alta e
     JOIN departamentos d ON d.id = e.departamento_id
     WHERE e.numero_historia LIKE ? OR e.paciente LIKE ? ORDER BY e.numero_historia LIMIT 8`,
    [`%${term}%`, `%${term}%`],
  );
}

export const ACCIONES: Record<TipoIncidencia, { label: string; resultado: string; traza: string }> = {
  informe_pendiente: { label: 'Cerrar Informe', resultado: 'Informe cerrado y codificado', traza: 'Informe de alta cerrado, codificado y validado' },
  historia_perdida: { label: 'Marcar como Localizada', resultado: 'Historia localizada', traza: 'Historia localizada y trazabilidad restablecida' },
  ubicacion_erronea: { label: 'Reubicar en Archivo Central', resultado: 'Reubicada en Archivo Central', traza: 'Reubicada en su ubicación correcta' },
  falta_firma: { label: 'Validar Firma', resultado: 'Firma validada', traza: 'Firma facultativa validada y alta cerrada' },
};

/** Resuelve una incidencia ejecutando UPDATE reales en SQLite y persiste. */
export async function resolveIncident(incidentId: number): Promise<IncidentRow | undefined> {
  const inc = one<IncidentRow>(`SELECT * FROM incidencias_administrativas WHERE id = ? AND estado = 'abierta'`, [incidentId]);
  if (!inc) return undefined;
  const accion = ACCIONES[inc.tipo];
  const d = new Date();
  const now = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' ');
  run(
    `UPDATE incidencias_administrativas SET estado = 'resuelta', fecha_resolucion = ?, accion_resolucion = ? WHERE id = ?`,
    [now, accion.resultado, incidentId],
  );
  run(
    `UPDATE expedientes_alta SET
       ubicacion_actual = ubicacion_correcta,
       estado = CASE WHEN (SELECT COUNT(*) FROM incidencias_administrativas WHERE expediente_id = ? AND estado = 'abierta') = 0 THEN 'cerrado' ELSE estado END
     WHERE id = ?`,
    [inc.expediente_id, inc.expediente_id],
  );
  run(`INSERT INTO trazabilidad (expediente_id, fecha, punto_control, responsable, accion) VALUES (?, ?, ?, ?, ?)`, [
    inc.expediente_id,
    now,
    inc.tipo === 'ubicacion_erronea' || inc.tipo === 'historia_perdida' ? inc.ubicacion_correcta : 'Administración · HOSPITALDATA',
    'Admin. Principal',
    accion.traza,
  ]);
  run(
    `UPDATE actividad_diaria SET procesos_completados = procesos_completados + 1
     WHERE departamento_id = ? AND fecha = (SELECT MAX(fecha) FROM actividad_diaria)`,
    [inc.departamento_id],
  );
  await persist();
  return inc;
}

export function hoursLabel(h: number) {
  if (h >= 72) return `> 72 h · ${h} h`;
  if (h >= 24) return `${Math.floor(h / 24)} d ${h % 24} h`;
  return `${h} h`;
}
