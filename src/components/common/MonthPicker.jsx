import { useRef, useState } from "react";
import FloatingPanel from "./FloatingPanel";
import Segmented from "./Segmented";
import YearGrid, { yearPage } from "./YearGrid";
import { MIN_YEAR, MAX_YEAR } from "../../utils/dateLimits";
import { localDate, shiftMonth } from "../../utils/finance";
import NavIcon from "../finance/NavIcon";
import { ghost, iconButton, joined as JOINED } from "../finance/ui";

const MONTHS = Array.from({ length: 12 }, (_, index) => `Tháng ${index + 1}`);
const FIRST_MONTH = `${MIN_YEAR}-01`;
const LAST_MONTH = `${MAX_YEAR}-12`;

/** Shared month/year popover: two explicit selectors, one panel per mode, no numeric spinners. */
export default function MonthPicker({ value, onChange, className = "" }) {
  const anchorRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  const [pageStart, setPageStart] = useState(yearPage(Number(value.slice(0, 4))));
  const [mode, setMode] = useState("months");
  const month = Number(value.slice(5));
  const today = localDate().slice(0, 7);
  function select(nextMonth) {
    onChange(`${year}-${String(nextMonth).padStart(2, "0")}`);
    setOpen(false);
    anchorRef.current?.focus();
  }
  function openPicker() {
    setYear(Number(value.slice(0, 4)));
    setPageStart(yearPage(Number(value.slice(0, 4))));
    setMode("months");
    setOpen((was) => !was);
  }
  return <div className={`${JOINED} ${className}`}>
    <button type="button" aria-label="Tháng trước" disabled={value <= FIRST_MONTH} className={iconButton} onClick={() => onChange(shiftMonth(value, -1))}><NavIcon name="left" size={18} /></button>
    <button type="button" ref={anchorRef} aria-label="Chọn tháng và năm" aria-haspopup="dialog" aria-expanded={open} onClick={openPicker}
      className={`${ghost} min-w-0 flex-1 !px-1 !font-bold !text-slate-900 tabular-nums dark:!text-white`}><span className="truncate">Tháng {month}/{value.slice(0, 4)}</span></button>
    {value !== today && today >= FIRST_MONTH && today <= LAST_MONTH && <button type="button" className={`${ghost} !min-h-9 whitespace-nowrap !px-2 !text-[13px] !text-emerald-700 dark:!text-emerald-400`}
      onClick={() => { onChange(today); setOpen(false); }}>Tháng này</button>}
    <button type="button" aria-label="Tháng sau" disabled={value >= LAST_MONTH} className={iconButton} onClick={() => onChange(shiftMonth(value, 1))}><NavIcon name="right" size={18} /></button>
    <FloatingPanel anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} minWidth={344} maxHeight={420} className="!rounded-2xl !p-3">
      <div role="dialog" aria-label="Chọn tháng và năm" className="grid gap-3">
        <Segmented tabs small label="Chọn loại thời gian" value={mode} onChange={setMode} options={[{ value: "months", label: `Tháng ${month}` }, { value: "years", label: `Năm ${year}` }]} />
        {mode === "years" ? (
          <YearGrid selected={year} pageStart={pageStart} onPageChange={setPageStart} onSelect={(nextYear) => { setYear(nextYear); setMode("months"); }} />
        ) : <>
          <div className="flex items-center justify-between gap-2 px-1">
            <button type="button" aria-label="Năm trước" className="rounded-lg px-3 py-2 text-lg hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700" disabled={year <= MIN_YEAR} onClick={() => setYear((y) => y - 1)}><NavIcon name="left" size={18} /></button>
            <span className="rounded-lg px-2 py-1 text-sm font-bold tabular-nums text-slate-600 dark:text-slate-300">Năm {year}</span>
            <button type="button" aria-label="Năm sau" className="rounded-lg px-3 py-2 text-lg hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700" disabled={year >= MAX_YEAR} onClick={() => setYear((y) => y + 1)}><NavIcon name="right" size={18} /></button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((label, index) => <button type="button" key={label} aria-pressed={year === Number(value.slice(0, 4)) && month === index + 1} onClick={() => select(index + 1)}
              className={`min-h-11 rounded-xl text-sm font-semibold transition-colors ${year === Number(value.slice(0, 4)) && month === index + 1 ? "bg-emerald-700 text-white" : "bg-slate-50 hover:bg-emerald-50 dark:bg-slate-700/60 dark:hover:bg-slate-700"}`}>{label}</button>)}
          </div>
        </>}
      </div>
    </FloatingPanel>
  </div>;
}
