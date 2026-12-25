import NavIcon from "../finance/NavIcon";
import { input } from "../finance/ui";

export default function SearchInput({ value, onChange, className = "", ...props }) {
  return <span className={`relative block min-w-0 ${className}`}>
    <NavIcon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
    <input {...props} type="search" value={value} onChange={(event) => onChange(event.target.value)} className={`${input} !pl-10.5`} />
  </span>;
}
