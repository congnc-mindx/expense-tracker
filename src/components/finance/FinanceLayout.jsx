import { useCallback, useEffect, useMemo, useState } from "react";
import MonthPicker from "../common/MonthPicker";
import YearPicker from "../common/YearPicker";
import { primary } from "./ui";
import BrandMark from "../common/BrandMark";
import HeaderActions from "./HeaderActions";
import NavIcon from "./NavIcon";

const NAV = [
  ["overview", "Tổng quan", "Bức tranh tài chính tổng thể", "▥"],
  ["transactions", "Thu chi", "Ghi nhận và quản lý các khoản thu, chi", "⇄"],
  ["budget", "Ngân sách", "Hạn mức và tiến độ sử dụng", "◎"],
  ["summary", "Tổng kết", "Đối chiếu thu chi theo tháng hoặc năm", "▤"],
  ["plans", "Kế hoạch", "Mục tiêu chi tiêu và việc cần chuẩn bị", "✦"],
  ["social", "Sổ mừng & thăm hỏi", "Các khoản mừng, phúng viếng, thăm hỏi", "♡"],
  ["debts", "Sổ nợ", "Khoản tôi nợ và khoản người khác nợ tôi", "⇆"],
  ["settings", "Cài đặt", "Danh mục, sao lưu và kết nối", "⚙"],
];
// Phone tab bar: the four most used screens + a "Thêm" sheet for the rest.
const TABS = ["overview", "transactions", "budget"];
const MORE = NAV.filter(([id]) => !TABS.includes(id));
const SHORT = { overview: "Tổng quan", transactions: "Thu chi", budget: "Ngân sách" };

function MoreSheet({ open, page, onClose, onNavigate, onSignOut, signingOut, email }) {
  useEffect(() => {
    if (!open) return;
    const escape = (event) => { if (event.key === "Escape") onClose(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("keydown", escape); document.body.style.overflow = overflow; };
  }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Các mục khác">
    <button type="button" aria-hidden="true" tabIndex={-1} className="zwhis-fade absolute inset-0 cursor-default bg-slate-950/50" onClick={onClose} />
    <div className="zwhis-sheet absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-[#dce9df] bg-white px-4 pt-2 shadow-2xl dark:border-slate-800 dark:bg-slate-900" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
      <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
      <div className="mb-3 flex items-center justify-between px-1">
        <p className="text-base font-extrabold">Các mục khác</p>
        <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><NavIcon name="close" size={18} /></button>
      </div>
      <nav className="grid grid-cols-2 gap-2">
        {MORE.map(([id, label, description]) => <button key={id} type="button" onClick={() => { onNavigate(id); onClose(); }} aria-current={page === id ? "page" : undefined}
          className={`flex min-h-[76px] flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition-colors ${page === id ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-200" : "border-[#e3eee6] bg-[#f7faf8] text-[#2b4733] active:bg-emerald-50 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200"}`}>
          <NavIcon name={id} className="text-emerald-600 dark:text-emerald-400" />
          <span className="text-sm font-bold leading-tight">{label}</span>
          <span className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">{description}</span>
        </button>)}
      </nav>
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <span className="min-w-0 flex-1 truncate text-xs text-slate-500 dark:text-slate-400">{email || "Tài khoản"}</span>
        <button type="button" onClick={onSignOut} disabled={signingOut} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
          <NavIcon name="logout" size={18} />{signingOut ? "Đang thoát…" : "Đăng xuất"}
        </button>
      </div>
    </div>
  </div>;
}

export default function FinanceLayout({ page, onNavigate, month, onMonthChange, dark, onThemeChange, summaryMode, summaryYear, onSummaryYearChange, onAdd, addLabel, onSignOut, signingOut, logoutError, user, notifications, onNotificationSelect, children }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = useCallback(() => setMoreOpen(false), []);
  const current = useMemo(() => NAV.find((item) => item[0] === page) || NAV[0], [page]);
  const hasPeriod = ["overview", "transactions", "budget", "summary", "debts"].includes(page);
  const hasAdd = ["overview", "transactions", "social", "plans", "debts", "summary"].includes(page);
  const showYear = page === "summary" && ["year", "twelve"].includes(summaryMode);
  const label = page === "social" ? "+ Ghi nhận khoản" : page === "debts" ? "+ Ghi khoản nợ" : addLabel || "+ Thêm giao dịch";
  // Pages without their own "add" still get a quick way to log a transaction on phones.
  const quickLabel = hasAdd ? label : "+ Thêm giao dịch";
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  const go = (id) => { onNavigate(id); setMoreOpen(false); };
  const actions = { notifications, onNotificationSelect, dark, onThemeChange, onSignOut, signingOut, email: user?.email };
  const navigation = <nav className="grid gap-1.5">{NAV.map(([id, itemLabel]) => <button key={id} type="button" onClick={() => go(id)} aria-current={page === id ? "page" : undefined}
      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${page === id ? "bg-emerald-600 text-white shadow-sm shadow-emerald-800/10" : "text-[#45624c] hover:bg-[#e8f4eb] dark:text-slate-300 dark:hover:bg-slate-800"}`}>
      <NavIcon name={id} size={20} className="shrink-0" /><span className="truncate">{itemLabel}</span>
    </button>)}</nav>;
  const moreActive = !TABS.includes(page);
  const tab = (id, text, active, onClick) => <button key={id} type="button" onClick={onClick} aria-current={active ? "page" : undefined}
    className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-[11px] font-semibold transition-colors ${active ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"}`}>
    <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-emerald-100 dark:bg-emerald-900/50" : ""}`}><NavIcon name={id} size={21} /></span>
    <span className="max-w-full truncate">{text}</span>
  </button>;

  return <div data-zwhis-theme={dark ? "dark" : "light"} className={`${dark ? "dark" : ""} min-h-dvh overflow-x-clip bg-[#f4f8f5] font-sans text-[#263d2f] scheme-light dark:bg-slate-950 dark:text-slate-100 dark:scheme-dark`}>
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-y-auto border-r border-[#dce9df] bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:flex">
      <div className="mb-8 flex items-center gap-3 px-2 pt-3"><BrandMark className="size-11" /><div><p className="text-xl font-extrabold text-[#285e3b] dark:text-slate-100">zWhisFlow</p><p className="text-xs text-slate-500 dark:text-slate-400">Tài chính cá nhân</p></div></div>
      {navigation}
    </aside>
    <div className="min-w-0 lg:pl-64">
      {/* Phone/tablet top bar: brand + page name + quick actions, stays visible while scrolling. */}
      <div className="sticky top-0 z-30 border-b border-[#dce9df]/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 lg:hidden" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="flex h-14 items-center gap-2.5 px-4">
          <BrandMark className="size-9 !rounded-xl" />
          <div className="min-w-0 flex-1"><p className="truncate text-[17px] font-extrabold leading-tight">{current[1]}</p><p className="truncate text-[11px] leading-tight text-slate-500 dark:text-slate-400">zWhisFlow</p></div>
          <HeaderActions {...actions} showSignOut={false} className="!gap-1.5" />
        </div>
      </div>
      <main className="mx-auto w-full min-w-0 max-w-[1600px] px-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-3 sm:p-6 sm:pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-6 xl:p-8">
        <header className={`${hasPeriod ? "" : hasAdd ? "max-sm:!hidden" : "max-lg:!hidden"} mb-3 sm:mb-6 flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between`}>
          <div className="hidden min-w-0 lg:block"><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{current[1]}</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{current[2]}</p></div>
          <h1 className="sr-only lg:hidden">{current[1]}</h1>
          <div className={`flex w-full min-w-0 flex-wrap items-center gap-2 xl:w-auto xl:flex-nowrap`}>
            {hasPeriod && <div className="min-w-0 flex-[1_1_100%] sm:flex-none">
              {showYear ? <YearPicker value={summaryYear} onChange={onSummaryYearChange} className="w-full sm:w-[270px]"/> : <MonthPicker value={month} onChange={onMonthChange} className="w-full sm:w-[420px]"/>}
            </div>}
            {hasAdd && <button type="button" className={`${primary} whitespace-nowrap max-sm:!hidden`} onClick={onAdd}>{label}</button>}
            <HeaderActions {...actions} className="max-lg:!hidden" />
          </div>
        </header>
        {logoutError && <p role="alert" className="mb-4 text-sm text-rose-600 dark:text-rose-400">{logoutError}</p>}
        <div className="min-w-0 max-w-full">{children}</div>
      </main>
    </div>
    {/* Bottom tab bar, thumb reach. Centre button = the current page's main action. */}
    <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dce9df] bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto flex h-16 max-w-xl items-stretch px-1">
        {tab("overview", SHORT.overview, page === "overview", () => go("overview"))}
        {tab("transactions", SHORT.transactions, page === "transactions", () => go("transactions"))}
        <div className="flex flex-1 items-start justify-center">
          <button type="button" onClick={onAdd} aria-label={quickLabel.replace(/^\+\s*/, "")} title={quickLabel}
            className="-mt-5 grid size-14 place-items-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-700/30 ring-4 ring-[#f4f8f5] transition-transform active:scale-95 dark:ring-slate-950">
            <NavIcon name="plus" size={26} />
          </button>
        </div>
        {tab("budget", SHORT.budget, page === "budget", () => go("budget"))}
        {tab("more", "Thêm", moreActive || moreOpen, () => setMoreOpen(true))}
      </div>
    </nav>
    <MoreSheet open={moreOpen} page={page} onClose={closeMore} onNavigate={onNavigate} onSignOut={onSignOut} signingOut={signingOut} email={user?.email} />
  </div>;
}
