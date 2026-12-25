const TONE = { emerald: "bg-emerald-500", amber: "bg-amber-500", rose: "bg-rose-500", slate: "bg-slate-400" };

/** Progress bar used everywhere: same height, same motion, spoken label. */
export default function Meter({ value, label, tone = "emerald", barClass, className = "" }) {
  const width = Math.max(0, Math.min(100, Number(value) || 0));
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)}
    className={`h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${className}`}>
    <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${barClass || TONE[tone]}`} style={{ width: `${width}%` }} />
  </div>;
}
