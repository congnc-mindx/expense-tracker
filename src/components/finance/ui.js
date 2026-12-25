// Shared surfaces and controls. Change a look here, never at one call site.
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400";
const control = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${focus}`;

export const panel = "min-w-0 max-w-full rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6";
export const input = "min-h-11 w-full min-w-0 max-w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base font-normal text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-slate-500 hover:border-slate-400 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-emerald-500 sm:text-[15px]";
export const button = `${control} border border-transparent bg-slate-100 font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`;
export const primary = `${control} border border-transparent bg-emerald-700 font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700`;
export const danger = `${control} border border-transparent bg-rose-600 font-bold text-white hover:bg-rose-700`;
/** Low-emphasis action: text only until hovered. */
export const ghost = `${control} border border-transparent font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800`;
export const ghostDanger = `${control} border border-transparent font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60`;
export const iconButton = `${ghost} !size-10 !min-h-10 shrink-0 !p-0`;
/** Small preset that fills a field; `chipOn` marks the current one. */
export const chip = `${control} !min-h-9 border border-slate-200 !rounded-lg !px-3 !py-1 !text-[13px] font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800`;
export const chipOn = "!border-emerald-600 !bg-emerald-50 !text-emerald-800 dark:!border-emerald-500 dark:!bg-emerald-950 dark:!text-emerald-300";
export const muted = "text-sm text-slate-500 dark:text-slate-400";
export const alertBox = "rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300";
export const well = "min-w-0 rounded-xl bg-slate-50 dark:bg-slate-950/50";
/** Previous / current / next as one control. */
export const joined = "flex min-h-11 min-w-0 items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900";
/** Section title inside a page. */
export const heading = "text-lg font-bold leading-7 tracking-tight";
