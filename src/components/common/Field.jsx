import MoneyEquivalent from "./MoneyEquivalent";
import { sanitizeThousandsInput } from "../../utils/moneyInput";
import { input } from "../finance/ui";

/** Label + control + help on fixed rows, so neighbouring fields always line up.
 * `group`: the control is a button (date, dropdown), which must not sit inside a <label>. */
export function Field({ label, note, help, group = false, className = "", children }) {
  const Tag = group ? "div" : "label";
  return <Tag className={`grid min-w-0 content-start gap-1.5 text-sm font-semibold ${className}`}>
    <span className="flex min-w-0 items-baseline gap-1.5 leading-5"><span className="truncate">{label}</span>
      {note && <span className="shrink-0 text-xs font-normal text-slate-500 dark:text-slate-400">{note}</span>}</span>
    {children}
    {help && <span className="text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">{help}</span>}
  </Tag>;
}

/** The only amount input: typed in thousands, unit shown inside the box, full amount echoed below. */
export function MoneyField({ label, note, value, onChange, allowZero = false, large = false, autoFocus = false, inputRef, className = "", placeholder = "0", ...props }) {
  return <Field label={label} note={note} className={className}>
    <span className="relative block">
      <input {...props} ref={inputRef} data-autofocus={autoFocus || undefined} inputMode="decimal" autoComplete="off" placeholder={placeholder} value={value}
        onChange={(event) => onChange(sanitizeThousandsInput(event.target.value))}
        className={`${input} !pr-26 tabular-nums ${large ? "!min-h-14 !text-2xl !font-bold tracking-tight" : "!font-semibold"}`} />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[13px] font-normal text-slate-500 dark:text-slate-400">nghìn đồng</span>
    </span>
    <MoneyEquivalent value={value} allowZero={allowZero} />
  </Field>;
}
