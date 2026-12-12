import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Header, type ViewMode } from './components/Header';
import { RecordDrawer } from './components/RecordDrawer';
import { Toasts } from './components/Toasts';
import { Loader } from './components/Loader';
import { ExecutiveView } from './views/executive/ExecutiveView';
import { useData } from './store/DataContext';
import { T } from './lib/motion';

const TwinView = lazy(() => import('./views/twin/TwinView'));

const VIEW_KEY = 'hospitaldata:view';

/** Cambio de vista: fundido corto con un leve desenfoque que funde ambos estados (sin desplazar layout). */
const viewMotion = {
  initial: { opacity: 0, filter: 'blur(4px)' },
  animate: { opacity: 1, filter: 'blur(0px)', transition: T.view },
  exit: { opacity: 0, filter: 'blur(2px)', transition: T.viewExit },
};

export default function App() {
  const { ready, error } = useData();
  const [view, setView] = useState<ViewMode>(() => (localStorage.getItem(VIEW_KEY) as ViewMode) || 'twin');

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view);
  }, [view]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-full flex-col">
        <Header view={view} onViewChange={setView} />
        <main className="relative min-h-0 flex-1">
          {error ? (
            <div className="grid h-full place-items-center p-6 text-center">
              <div>
                <p className="font-semibold text-slate-900">No se pudo iniciar la base de datos</p>
                <p className="mt-1 text-sm text-slate-500">{error}. Recarga la página o prueba en otro navegador.</p>
              </div>
            </div>
          ) : !ready ? (
            <Loader label="Preparando la base de datos…" />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {view === 'twin' ? (
                <motion.div key="twin" className="absolute inset-0" {...viewMotion}>
                  <Suspense fallback={<Loader label="Cargando el gemelo digital…" />}>
                    <TwinView />
                  </Suspense>
                </motion.div>
              ) : (
                <motion.div key="exec" className="absolute inset-0 overflow-y-auto scroll-thin" {...viewMotion}>
                  <ExecutiveView />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </main>
        <RecordDrawer />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
