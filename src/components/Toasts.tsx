import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useData } from '../store/DataContext';
import { cx } from '../lib/ui';
import { EASE_OUT } from '../lib/motion';

/** Toasts: entran y salen por el mismo lado (consistencia espacial), salida más rápida que la entrada. */
export function Toasts() {
  const { toasts, dismissToast } = useData();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex flex-col items-center gap-2 px-4">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'danger' ? XCircle : Info;
          return (
            <motion.div
              key={t.id}
              layout="position"
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: EASE_OUT } }}
              exit={{ opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2, ease: EASE_OUT } }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-navy-900 px-4 py-3 text-white shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_16px_36px_-14px_rgb(2_6_23/0.55)]"
            >
              <Icon className={cx('mt-0.5 h-[18px] w-[18px] shrink-0', t.tone === 'success' ? 'text-emerald-400' : t.tone === 'danger' ? 'text-rose-400' : 'text-slate-300')} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold">{t.title}</p>
                {t.description && <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{t.description}</p>}
              </div>
              <button onClick={() => dismissToast(t.id)} className="-mr-1 grid h-6 w-6 place-items-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Cerrar aviso">
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
