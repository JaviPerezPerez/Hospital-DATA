export function Loader({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-slate-50" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-8 w-8">
          <div className="absolute inset-0 rounded-full border-[3px] border-slate-200" />
          <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-emerald-500 [animation-duration:700ms]" />
        </div>
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
      </div>
    </div>
  );
}
