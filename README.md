# HOSPITALDATA — Sistema de Inteligencia y Optimización Administrativa

Aplicación web (React + TypeScript + Vite + Tailwind) para supervisar la gestión administrativa de altas hospitalarias, con dos vistas:

- **Gemelo Digital 3D** (`three` + `@react-three/fiber` + `drei`): maqueta interactiva del campus. Cada edificio es un servicio con baliza de estado, halo, etiqueta flotante y flujos luminosos hacia Admisión/Archivo. Al hacer clic la cámara enfoca el edificio y se abre un panel *glassmorphism* (o un *bottom sheet* en móvil) con resolución rápida de incidencias.
- **Panel Ejecutivo**: KPIs con sparklines, actividad a 7/30 días, alertas prioritarias, ranking de eficiencia y centro de trazabilidad filtrable y con buscador.

## Datos: SQLite real en el navegador

- `sql.js` (SQLite compilado a WebAssembly), sin dependencias nativas.
- Esquema y datos semilla en [`src/db/seed.sql`](src/db/seed.sql) (162 expedientes, 69 incidencias, 30 días de actividad, 357 eventos de trazabilidad; **todos ficticios**). Se regeneran de forma determinista con `node scripts/generate-seed.mjs`.
- Cada acción (`Reubicar en Archivo Central`, `Marcar como Localizada`, `Cerrar Informe`, `Validar Firma`) ejecuta `UPDATE`/`INSERT` en SQLite, persiste la BD en **IndexedDB** y recalcula al instante KPIs, ranking y estados del 3D.
- El **Índice de Eficiencia Administrativa** se calcula en SQL (`src/db/queries.ts`): 45 % tasa de cierre + 20 % tasa de resolución + 35 % agilidad (tiempo medio) − penalización por incidencias críticas.
- **Resetear Demo** (cabecera o menú de perfil) restaura el script semilla.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc + vite build → dist/
npm run preview
```

## Despliegue en Cloudflare Pages

Desde el panel de Cloudflare Pages (conectando el repositorio):

| Ajuste | Valor |
| --- | --- |
| Framework preset | None / Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |

O con Wrangler desde la terminal:

```bash
npx wrangler pages deploy dist --project-name hospitaldata
```

`wrangler.toml` ya define `pages_build_output_dir = "./dist"`. `public/_headers` sirve el `.wasm` con `Content-Type: application/wasm` y caché inmutable para `/assets/*`. Todas las rutas son relativas (`base: './'`), así que funciona igual en `*.pages.dev` o en un dominio propio.

## Estructura

```
capturas/            capturas de referencia del mockup + favicon original
public/              favicons optimizados, manifest, _headers
scripts/             generador del seed SQL
src/db/              seed.sql · database.ts (sql.js + IndexedDB) · queries.ts
src/store/           DataContext (estado reactivo, toasts, acciones)
src/components/      Header, RecordDrawer (ficha de trazabilidad), Toasts…
src/views/executive/ KPIs, ActivityChart, PriorityAlerts, Ranking, TraceCenter
src/views/twin/      TwinView, HospitalScene, Building, Campus, DeptPanel
```
