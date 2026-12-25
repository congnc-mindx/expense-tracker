/** Pick one of a few options. The thumb slides, so the eye follows what changed.
 * `tabs` = switches a panel (tablist); otherwise it is a plain choice. */
export default function Segmented({ options, value, onChange, label, tabs = false, disabled = false, controls, idPrefix, small = false, className = "" }) {
  const index = options.findIndex((item) => item.value === value);
  return <div role={tabs ? "tablist" : "group"} aria-label={label} className={`zw-seg ${className}`} style={{ "--n": options.length, "--i": Math.max(0, index) }}>
    {index >= 0 && <span aria-hidden="true" className="zw-seg-thumb" />}
    {options.map((item) => {
      const selected = item.value === value;
      return <button key={item.value} type="button" id={idPrefix ? `${idPrefix}-${item.value}` : undefined} title={item.title}
        role={tabs ? "tab" : undefined} aria-selected={tabs ? selected : undefined} aria-pressed={tabs ? undefined : selected} aria-controls={controls}
        disabled={disabled || item.disabled} onClick={() => { if (!selected) onChange(item.value); }}
        className={`relative inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 text-center font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-60 ${small ? "min-h-8 text-[13px]" : "min-h-10 text-sm"} ${selected ? "text-slate-900 dark:text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`}>
        <span className="truncate">{item.label}</span>
        {item.count !== undefined && <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${selected ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-500"}`}>{item.count}</span>}
      </button>;
    })}
  </div>;
}
