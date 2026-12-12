// Generador determinista del script semilla SQLite de HOSPITALDATA.
// Uso: node scripts/generate-seed.mjs  →  escribe src/db/seed.sql
// Todos los datos son ficticios.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// PRNG reproducible (mulberry32)
let seed = 20261212;
const rnd = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

const TODAY = new Date('2026-12-12T09:00:00');
const iso = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
const hoursAgo = (h) => new Date(TODAY.getTime() - h * 3600_000);

// ── Departamentos ─────────────────────────────────────────────
// perfil: prob. de incidencia por expediente y sesgo de tipo
const departamentos = [
  { id: 'ADM', nombre: 'Admisión y Documentación Clínica', corto: 'Admisión', responsable: 'Lucía Fernández Ortega', planta: 'Planta 0 · Bloque A', capacidad: 140, n: 26, pInc: 0.55, sesgo: ['informe_pendiente', 'informe_pendiente', 'falta_firma', 'historia_perdida'], cerradoH: [10, 40] },
  { id: 'ARC', nombre: 'Archivo Central', corto: 'Archivo', responsable: 'Tomás Beltrán Ruiz', planta: 'Sótano -1 · Bloque A', capacidad: 220, n: 18, pInc: 0.38, sesgo: ['ubicacion_erronea', 'historia_perdida', 'ubicacion_erronea'], cerradoH: [6, 24] },
  { id: 'CAR', nombre: 'Cardiología', corto: 'Cardiología', responsable: 'Dra. Elena Marín Soler', planta: 'Planta 3 · Bloque B', capacidad: 60, n: 20, pInc: 0.5, sesgo: ['falta_firma', 'falta_firma', 'informe_pendiente', 'historia_perdida'], cerradoH: [14, 48] },
  { id: 'URG', nombre: 'Urgencias', corto: 'Urgencias', responsable: 'Dr. Andrés Quintana Vidal', planta: 'Planta 0 · Bloque C', capacidad: 190, n: 24, pInc: 0.62, sesgo: ['informe_pendiente', 'historia_perdida', 'falta_firma', 'ubicacion_erronea'], cerradoH: [18, 60] },
  { id: 'CIR', nombre: 'Cirugía General', corto: 'Cirugía', responsable: 'Dr. Pablo Herrera Gil', planta: 'Planta 2 · Bloque B', capacidad: 55, n: 18, pInc: 0.36, sesgo: ['falta_firma', 'informe_pendiente'], cerradoH: [10, 36] },
  { id: 'TRA', nombre: 'Traumatología', corto: 'Traumatología', responsable: 'Dra. Carmen Rojas Prieto', planta: 'Planta 2 · Bloque C', capacidad: 50, n: 17, pInc: 0.4, sesgo: ['informe_pendiente', 'ubicacion_erronea', 'falta_firma'], cerradoH: [12, 40] },
  { id: 'MIN', nombre: 'Medicina Interna', corto: 'M. Interna', responsable: 'Dr. Javier Molina Castro', planta: 'Planta 4 · Bloque B', capacidad: 70, n: 22, pInc: 0.48, sesgo: ['ubicacion_erronea', 'ubicacion_erronea', 'informe_pendiente', 'historia_perdida'], cerradoH: [16, 50] },
  { id: 'PED', nombre: 'Pediatría', corto: 'Pediatría', responsable: 'Dra. Sofía Navarro León', planta: 'Planta 1 · Bloque D', capacidad: 45, n: 17, pInc: 0.18, sesgo: ['informe_pendiente', 'falta_firma'], cerradoH: [4, 18] },
];

const nombres = ['María', 'José', 'Carmen', 'Antonio', 'Ana', 'Manuel', 'Laura', 'Francisco', 'Isabel', 'David', 'Pilar', 'Javier', 'Rosa', 'Daniel', 'Elena', 'Miguel', 'Lucía', 'Alejandro', 'Marta', 'Raúl', 'Sara', 'Pedro', 'Cristina', 'Sergio', 'Nuria', 'Hugo', 'Paula', 'Álvaro', 'Irene', 'Adrián'];
const apellidos = ['García', 'Martínez', 'López', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Alonso', 'Gutiérrez', 'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Serrano', 'Blanco', 'Molina', 'Morales', 'Suárez', 'Ortega', 'Delgado'];
const facultativos = {
  ADM: ['Dra. Paula Vidal', 'Dr. Iván Correa'], ARC: ['Dr. Iván Correa', 'Dra. Paula Vidal'],
  CAR: ['Dra. Elena Marín', 'Dr. Óscar Lozano', 'Dra. Begoña Arias'], URG: ['Dr. Andrés Quintana', 'Dra. Noelia Campos', 'Dr. Rubén Saiz'],
  CIR: ['Dr. Pablo Herrera', 'Dra. Inés Calvo'], TRA: ['Dra. Carmen Rojas', 'Dr. Marcos Peña'],
  MIN: ['Dr. Javier Molina', 'Dra. Alba Cuesta', 'Dr. Hugo Ferrer'], PED: ['Dra. Sofía Navarro', 'Dr. Luis Esteban'],
};
const administrativos = ['A. Romero (Adm.)', 'B. Cano (Adm.)', 'C. Ibáñez (Archivo)', 'D. Pardo (Archivo)', 'E. Soto (Secretaría)', 'F. Reyes (Celador)', 'G. Lara (Secretaría)', 'H. Vega (Celador)'];
const turnos = ['Mañana', 'Tarde', 'Noche'];
const diagnosticos = {
  ADM: ['Ingreso programado', 'Traslado interhospitalario', 'Revisión documental'],
  ARC: ['Solicitud de historia', 'Digitalización', 'Préstamo a consulta'],
  CAR: ['Insuficiencia cardíaca', 'Fibrilación auricular', 'IAM sin elevación ST', 'Implante de marcapasos'],
  URG: ['Dolor torácico atípico', 'Politraumatismo leve', 'Crisis asmática', 'Síncope', 'Cólico renal'],
  CIR: ['Colecistectomía laparoscópica', 'Hernioplastia inguinal', 'Apendicectomía'],
  TRA: ['Fractura de cadera', 'Artroplastia de rodilla', 'Fractura de radio distal'],
  MIN: ['Neumonía adquirida en comunidad', 'EPOC reagudizado', 'Infección urinaria complicada', 'Descompensación diabética'],
  PED: ['Bronquiolitis', 'Gastroenteritis aguda', 'Neumonía infantil'],
};

const archivoCorrecto = () => `Archivo Central · Estantería ${pick(['A', 'B', 'C', 'D'])}-${String(int(1, 24)).padStart(2, '0')}`;
const erroneas = {
  ADM: ['Archivo Pasivo B · Caja 112', 'Mostrador Admisión 2'],
  ARC: ['Archivo Pasivo B · Caja 87', 'Archivo Pasivo B · Caja 203', 'Sala de digitalización'],
  CAR: ['Lote Medicina Interna · Planta 4', 'Secretaría Cardiología'],
  URG: ['Box Observación 6', 'Lote Traumatología · Planta 2'],
  CIR: ['Quirófano 3 · Control', 'Lote Traumatología · Planta 2'],
  TRA: ['Lote Cirugía General · Planta 2', 'Consulta Externa 14'],
  MIN: ['Lote Cardiología · Planta 3', 'Archivo Pasivo B · Caja 54', 'Control Enfermería 4ª'],
  PED: ['Secretaría Pediatría'],
};
const puntosControl = {
  ADM: ['Mostrador Admisión 1', 'Recepción Documental'], ARC: ['Muelle de entrada Archivo', 'Carro de préstamos #3'],
  CAR: ['Control Enfermería 3ª', 'Hemodinámica'], URG: ['Triaje', 'Box Observación 4', 'Salida Urgencias'],
  CIR: ['Reanimación (URPA)', 'Control Planta 2B'], TRA: ['Control Planta 2C', 'Rehabilitación'],
  MIN: ['Control Enfermería 4ª', 'Sala de sesiones MI'], PED: ['Control Pediatría'],
};

// ── Generación ────────────────────────────────────────────────
const usados = new Set();
const nuevoHC = () => {
  let n; do { n = int(100, 999); } while (usados.has(n) || n === 842);
  usados.add(n); return `HC-2026-0${n}`;
};

const expedientes = [];
const incidencias = [];
const trazas = [];
let expId = 0, incId = 0;

const textoInc = (tipo, d, exp, extra) => {
  switch (tipo) {
    case 'informe_pendiente': return `Informe de alta emitido por ${exp.facultativo} sin cierre ni codificación administrativa (${extra.horas} h).`;
    case 'historia_perdida': return `Historia sin trazabilidad confirmada desde ${extra.punto}. No registrada su llegada a Archivo Central.`;
    case 'ubicacion_erronea': return `Historia de ${d.corto} archivada en «${extra.actual}» en lugar de Archivo Central.`;
    case 'falta_firma': return pick([`Alta devuelta: falta firma facultativa de ${exp.facultativo}.`, 'Alta devuelta: consentimiento informado sin firmar.', 'Alta devuelta: falta firma en hoja de tratamiento al alta.']);
  }
};
const prioridadDe = (tipo, horas) => {
  if (tipo === 'historia_perdida') return 'critica';
  if (tipo === 'ubicacion_erronea') return horas > 72 ? 'critica' : 'alta';
  if (tipo === 'informe_pendiente') return horas > 72 ? 'alta' : 'media';
  return horas > 48 ? 'alta' : 'media';
};

for (const d of departamentos) {
  for (let i = 0; i < d.n; i++) {
    const forced = d.id === 'CAR' && i === 0; // HC-2026-0842: caso estrella de la demo
    const hc = forced ? 'HC-2026-0842' : nuevoHC();
    const altaH = int(6, 24 * 12);
    const ingresoH = altaH + int(24, 24 * 9);
    const conInc = forced || rnd() < d.pInc;
    const correcta = archivoCorrecto();
    const exp = {
      id: ++expId, hc, paciente: `${pick(nombres)} ${pick(apellidos)} ${pick(apellidos).charAt(0)}.`,
      dep: d.id, ingreso: iso(hoursAgo(ingresoH)), alta: iso(hoursAgo(altaH)),
      facultativo: pick(facultativos[d.id]), diagnostico: pick(diagnosticos[d.id]),
      soporte: rnd() < 0.55 ? 'Físico' : 'Digital', ubicacion_actual: correcta, ubicacion_correcta: correcta,
      estado: 'cerrado', horas: int(d.cerradoH[0], d.cerradoH[1]),
    };
    trazas.push([exp.id, iso(hoursAgo(altaH)), `Alta emitida · ${d.corto}`, exp.facultativo, 'Emisión de informe de alta']);

    if (conInc) {
      const tipo = forced ? 'historia_perdida' : pick(d.sesgo);
      const horas = tipo === 'informe_pendiente' ? int(20, 140) : int(8, 160);
      const punto = pick(puntosControl[d.id]);
      const responsable = pick(administrativos);
      const turno = pick(turnos);
      let actual = correcta;
      if (tipo === 'historia_perdida') actual = `Desconocida · último registro: ${punto}`;
      if (tipo === 'ubicacion_erronea') actual = pick(erroneas[d.id]);
      if (tipo === 'informe_pendiente') actual = `Secretaría ${d.corto} · pendiente de cierre`;
      if (tipo === 'falta_firma') actual = `Devuelta a ${d.corto} · pendiente de firma`;
      // ~22 % de las incidencias ya están resueltas (histórico)
      const resuelta = !forced && rnd() < 0.22;
      exp.horas = horas;
      exp.estado = resuelta ? 'cerrado' : tipo === 'informe_pendiente' ? 'pendiente' : 'incidencia';
      if (!resuelta) exp.ubicacion_actual = actual;
      const det = iso(hoursAgo(Math.min(horas, altaH)));
      incidencias.push({
        id: ++incId, codigo: `INC-${String(4100 + incId)}`, exp: exp.id, dep: d.id, tipo,
        prioridad: prioridadDe(tipo, horas), estado: resuelta ? 'resuelta' : 'abierta',
        descripcion: textoInc(tipo, d, exp, { horas, punto, actual }),
        punto, responsable, turno, actual, correcta: tipo === 'falta_firma' || tipo === 'informe_pendiente' ? correcta : correcta,
        horas, deteccion: det, resolucion: resuelta ? iso(hoursAgo(Math.max(1, Math.min(horas, altaH) - int(4, 30)))) : null,
        accion: resuelta ? { informe_pendiente: 'Informe cerrado y codificado', historia_perdida: 'Historia localizada', ubicacion_erronea: 'Reubicada en Archivo Central', falta_firma: 'Firma validada' }[tipo] : null,
      });
      trazas.push([exp.id, iso(hoursAgo(Math.max(1, altaH - int(1, 6)))), punto, responsable, `Registro en punto de control · turno ${turno}`]);
      if (tipo === 'ubicacion_erronea') trazas.push([exp.id, det, actual, responsable, 'Archivado (ubicación no conforme)']);
      if (tipo === 'historia_perdida') trazas.push([exp.id, det, 'Sistema HOSPITALDATA', 'Auditoría automática', 'Alerta: sin lectura de trazabilidad > 8 h']);
    } else {
      trazas.push([exp.id, iso(hoursAgo(Math.max(1, altaH - exp.horas))), correcta.split(' · ')[0], pick(administrativos), 'Archivado y validado']);
    }
    expedientes.push(exp);
  }
}

// Actividad diaria: 30 días × 8 servicios
const actividad = [];
for (let day = 29; day >= 0; day--) {
  const f = new Date(TODAY.getTime() - day * 86400_000);
  const dow = f.getDay();
  const finde = dow === 0 || dow === 6 ? 0.42 : 1;
  const lunes = dow === 1 ? 1.15 : 1;
  for (const d of departamentos) {
    const base = d.capacidad / 3.2;
    const procesos = Math.round(base * finde * (0.85 + rnd() * 0.3));
    const ingresos = Math.round(base * 0.72 * finde * lunes * (0.85 + rnd() * 0.3));
    const inc = Math.max(0, Math.round(base * d.pInc * 0.16 * lunes * finde * (0.6 + rnd() * 0.8)));
    actividad.push([f.toISOString().slice(0, 10), d.id, procesos, ingresos, inc]);
  }
}

// ── Emisión SQL ──────────────────────────────────────────────
let sql = `-- HOSPITALDATA · Script semilla SQLite (datos 100 % ficticios)
-- Generado por scripts/generate-seed.mjs · fecha de referencia 2026-12-12
PRAGMA foreign_keys = ON;

CREATE TABLE departamentos (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  nombre_corto TEXT NOT NULL,
  responsable TEXT NOT NULL,
  ubicacion TEXT NOT NULL,
  capacidad_diaria INTEGER NOT NULL
);

CREATE TABLE expedientes_alta (
  id INTEGER PRIMARY KEY,
  numero_historia TEXT NOT NULL UNIQUE,
  paciente TEXT NOT NULL,
  departamento_id TEXT NOT NULL REFERENCES departamentos(id),
  fecha_ingreso TEXT NOT NULL,
  fecha_alta TEXT NOT NULL,
  facultativo TEXT NOT NULL,
  diagnostico TEXT NOT NULL,
  soporte TEXT NOT NULL CHECK (soporte IN ('Físico','Digital')),
  estado TEXT NOT NULL CHECK (estado IN ('cerrado','pendiente','incidencia')),
  ubicacion_actual TEXT NOT NULL,
  ubicacion_correcta TEXT NOT NULL,
  horas_tramitacion INTEGER NOT NULL
);

CREATE TABLE incidencias_administrativas (
  id INTEGER PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  expediente_id INTEGER NOT NULL REFERENCES expedientes_alta(id),
  departamento_id TEXT NOT NULL REFERENCES departamentos(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('informe_pendiente','historia_perdida','ubicacion_erronea','falta_firma')),
  prioridad TEXT NOT NULL CHECK (prioridad IN ('critica','alta','media')),
  estado TEXT NOT NULL CHECK (estado IN ('abierta','resuelta')),
  descripcion TEXT NOT NULL,
  ultimo_punto_control TEXT NOT NULL,
  responsable TEXT NOT NULL,
  turno TEXT NOT NULL,
  ubicacion_detectada TEXT NOT NULL,
  ubicacion_correcta TEXT NOT NULL,
  horas_demora INTEGER NOT NULL,
  fecha_deteccion TEXT NOT NULL,
  fecha_resolucion TEXT,
  accion_resolucion TEXT
);

CREATE TABLE actividad_diaria (
  fecha TEXT NOT NULL,
  departamento_id TEXT NOT NULL REFERENCES departamentos(id),
  procesos_completados INTEGER NOT NULL,
  nuevos_ingresos INTEGER NOT NULL,
  incidencias_detectadas INTEGER NOT NULL,
  PRIMARY KEY (fecha, departamento_id)
);

CREATE TABLE trazabilidad (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  expediente_id INTEGER NOT NULL REFERENCES expedientes_alta(id),
  fecha TEXT NOT NULL,
  punto_control TEXT NOT NULL,
  responsable TEXT NOT NULL,
  accion TEXT NOT NULL
);

CREATE INDEX idx_inc_estado ON incidencias_administrativas(estado, tipo);
CREATE INDEX idx_inc_dep ON incidencias_administrativas(departamento_id);
CREATE INDEX idx_exp_dep ON expedientes_alta(departamento_id);
CREATE INDEX idx_traz_exp ON trazabilidad(expediente_id);

`;
sql += 'INSERT INTO departamentos VALUES\n' + departamentos.map((d) => `  (${[d.id, d.nombre, d.corto, d.responsable, d.planta, d.capacidad].map(q).join(', ')})`).join(',\n') + ';\n\n';
sql += 'INSERT INTO expedientes_alta VALUES\n' + expedientes.map((e) => `  (${[e.id, e.hc, e.paciente, e.dep, e.ingreso, e.alta, e.facultativo, e.diagnostico, e.soporte, e.estado, e.ubicacion_actual, e.ubicacion_correcta, e.horas].map(q).join(', ')})`).join(',\n') + ';\n\n';
sql += 'INSERT INTO incidencias_administrativas VALUES\n' + incidencias.map((i) => `  (${[i.id, i.codigo, i.exp, i.dep, i.tipo, i.prioridad, i.estado, i.descripcion, i.punto, i.responsable, i.turno, i.actual, i.correcta, i.horas, i.deteccion, i.resolucion, i.accion].map(q).join(', ')})`).join(',\n') + ';\n\n';
sql += 'INSERT INTO actividad_diaria VALUES\n' + actividad.map((a) => `  (${a.map(q).join(', ')})`).join(',\n') + ';\n\n';
sql += 'INSERT INTO trazabilidad (expediente_id, fecha, punto_control, responsable, accion) VALUES\n' + trazas.sort((a, b) => a[1].localeCompare(b[1])).map((t) => `  (${t.map(q).join(', ')})`).join(',\n') + ';\n';

writeFileSync(resolve(__dirname, '../src/db/seed.sql'), sql, 'utf8');
const abiertas = incidencias.filter((i) => i.estado === 'abierta');
console.log(`OK · ${expedientes.length} expedientes · ${incidencias.length} incidencias (${abiertas.length} abiertas) · ${actividad.length} filas de actividad · ${trazas.length} trazas`);
const byType = {}; abiertas.forEach((i) => (byType[i.tipo] = (byType[i.tipo] || 0) + 1)); console.log(byType);
