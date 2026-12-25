import { useEffect, useMemo, useRef, useState } from "react";
import FinanceCards from "../components/finance/FinanceCards";
import NavIcon from "../components/finance/NavIcon";
import Meter from "../components/common/Meter";
import SearchInput from "../components/common/SearchInput";
import PageSkeleton from "../components/common/PageSkeleton";
import { panel, muted } from "../components/finance/ui";
import SmartSelect from "../components/common/SmartSelect";
import MobileFilters from "../components/common/MobileFilters";
import LoadMoreButton from "../components/common/LoadMoreButton";
import useIncrementalList from "../components/common/useIncrementalList";
import { formatMoney } from "../utils/money";
import { useToast } from "../components/common/ToastProvider";
import { debtDaysLeft, debtOverview, debtPaidPercent, debtPeople, debtStatus, filterDebts, outstandingDebtAmount, debtPayments } from "../utils/debts";
import DebtFormDialog from "../components/debts/DebtFormDialog";
import DebtDetailsDialog from "../components/debts/DebtDetailsDialog";

const statusLabels = {
  paid: "Đã tất toán", overdue: "Quá hạn", dueSoon: "Sắp đến hạn", active: "Đang theo dõi", undated: "Không có hạn trả",
};
const statusColors = {
  paid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  overdue: "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  dueSoon: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  active: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  undated: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
const displayDate = (date) => date ? date.split("-").reverse().join("/") : "—";
const dueText = (days) => days === 0 ? "hôm nay" : days > 0 ? `còn ${days} ngày` : `quá ${-days} ngày`;
const monthLabel = (value) => `Tháng ${Number(value.slice(5))}/${value.slice(0,4)}`;

function debtMonthSummary(rows, month) {
  return rows.reduce((summary, debt) => {
    if (debt.date?.startsWith(month)) {
      if (debt.direction === "payable") summary.createdPayable += debt.amount;
      else summary.createdReceivable += debt.amount;
    }
    for (const payment of debtPayments(debt)) {
      if (!payment.date?.startsWith(month)) continue;
      if (debt.direction === "payable") summary.paidInMonth += payment.amount;
      else summary.collectedInMonth += payment.amount;
    }
    return summary;
  }, { createdPayable: 0, createdReceivable: 0, paidInMonth: 0, collectedInMonth: 0 });
}

function DebtCard({ debt, today, onOpen }) {
  const remaining = outstandingDebtAmount(debt);
  const percent = debtPaidPercent(debt);
  const status = debtStatus(debt, today);
  const receivable = debt.direction === "receivable";
  const due = debt.dueDate ? `Hẹn trả ${displayDate(debt.dueDate)}${remaining ? `, ${dueText(debtDaysLeft(debt, today))}` : ""}` : "Chưa đặt hạn trả";
  return <button type="button" onClick={() => onOpen(debt.id)}
    aria-label={`Xem khoản ${receivable ? "người khác nợ tôi" : "tôi đang nợ"} của ${debt.person}, còn ${formatMoney(remaining)}`}
    className={`${panel} group flex w-full min-w-0 cursor-pointer flex-col text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:hover:border-slate-700 dark:hover:bg-slate-800/50 sm:!p-5`}>
    <span className="flex w-full min-w-0 items-start gap-3">
      <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${receivable ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"}`}><NavIcon name={receivable ? "in" : "out"} size={20} /></span>
      <span className="min-w-0 flex-1"><span className="block break-words text-base font-bold leading-6">{debt.person}</span>
        <span className="block text-[13px] text-slate-500 dark:text-slate-400">{receivable ? "Nợ tôi" : "Tôi nợ"}</span></span>
      {["overdue", "dueSoon", "paid"].includes(status) && <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${statusColors[status]}`}>{statusLabels[status]}</span>}
    </span>
    <span className="mt-4 flex w-full flex-wrap items-baseline gap-x-1.5 tabular-nums"><strong className={`text-2xl font-extrabold tracking-tight ${!remaining ? "" : receivable ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>{formatMoney(remaining)}</strong>
      <span className="text-sm text-slate-500 dark:text-slate-400">{percent > 0 ? `còn lại trên ${formatMoney(debt.amount)}` : `còn phải ${receivable ? "thu" : "trả"}`}</span></span>
    {percent > 0 && <span className="mt-2.5 block w-full"><Meter value={percent} label={`Đã thanh toán ${percent}%`} /></span>}
    <span className={`mt-2.5 text-[13px] ${status === "overdue" ? "font-semibold text-rose-600 dark:text-rose-400" : "text-slate-600 dark:text-slate-300"}`}>{due}</span>
  </button>;
}

export default function DebtsPage({ store, today, month, addSignal = 0, focusId = null, onFocused }) {
  const toast = useToast();
  const [direction, setDirection] = useState("all");
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const prevSignal = useRef(addSignal);
  useEffect(() => {
    if (addSignal !== prevSignal.current) { setSelectedId(null); setForm({ initialDirection: direction === "receivable" ? "receivable" : "payable" }); }
    prevSignal.current = addSignal;
  }, [addSignal, direction]);
  useEffect(() => {
    if (!focusId) return;
    setForm(null); setSelectedId(focusId); onFocused?.();
  }, [focusId, onFocused]);
  const summary = useMemo(() => debtOverview(store.rows, today), [store.rows, today]);
  const people = useMemo(() => debtPeople(store.rows).filter((row) => row.count > 1), [store.rows]);
  const inMonth = useMemo(() => debtMonthSummary(store.rows, month), [store.rows, month]);
  const filtered = useMemo(() => filterDebts(store.rows, { direction, status, query: search, today }), [store.rows, direction, status, search, today]);
  const moved = [["tôi nợ thêm", inMonth.createdPayable], ["cho vay thêm", inMonth.createdReceivable], ["tôi đã trả", inMonth.paidInMonth], ["đã thu về", inMonth.collectedInMonth]].filter(([, value]) => value > 0);
  const paging = useIncrementalList(filtered, [direction, status, search], 10);
  const selected = store.rows.find((row) => row.id === selectedId);

  async function save(data, id) {
    const savedId = await store.saveDebt(data, id);
    // Never let a new record vanish behind the current filter.
    const doc = { ...data, id: savedId, payments: data.payments || [] };
    if (!filterDebts([doc], { direction, status, query: search, today }).length) { setDirection("all"); setStatus(outstandingDebtAmount(doc) ? "active" : "all"); setSearch(""); }
    toast(id ? "Đã cập nhật khoản nợ" : `Đã ghi khoản nợ: ${data.person} · ${formatMoney(data.amount)}`);
  }
  async function pay(id, payment) {
    const debt = store.rows.find((row) => row.id === id);
    await store.addPayment(id, payment);
    const left = debt ? outstandingDebtAmount(debt) - payment.amount : 0;
    toast(left > 0 ? `Đã ghi ${formatMoney(payment.amount)}, còn ${formatMoney(left)}` : `Đã tất toán khoản của ${debt?.person || "người này"}`);
  }
  async function remove(id) {
    const { id: _id, ...data } = store.rows.find((row) => row.id === id) || {};
    await store.remove(id);
    if (data.person) toast(`Đã xóa khoản nợ của ${data.person}`, { action: { label: "Hoàn tác",
      run: () => store.save(id, data).catch(() => toast("Chưa khôi phục được khoản nợ.", { tone: "error" })) } });
  }

  function edit(debt) {
    setSelectedId(null);
    setForm({ debt });
  }

  return <div className="grid min-w-0 gap-3 sm:gap-5">
    <FinanceCards items={[
      { label: "Tôi còn nợ", value: summary.payable, color: summary.payable ? "amber" : "" },
      { label: "Người khác nợ tôi", value: summary.receivable, color: summary.receivable ? "green" : "" },
      { label: "Quá hạn", value: `${summary.overdueCount} khoản`, color: summary.overdueCount ? "red" : "", hint: [summary.overduePayable && `Phải trả ${formatMoney(summary.overduePayable)}`, summary.overdueReceivable && `Phải thu ${formatMoney(summary.overdueReceivable)}`].filter(Boolean).join(", ") },
      { label: "Đến hạn trong 7 ngày", value: `${summary.dueSoonCount} khoản` },
    ]} />
    {moved.length > 0 && <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{monthLabel(month)}: {moved.map(([label, value], index) => <span key={label}>{index > 0 && ", "}{label} <strong className="tabular-nums text-slate-900 dark:text-white">{formatMoney(value)}</strong></span>)}.</p>}

    <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
      <SearchInput aria-label="Tìm theo người hoặc ghi chú" placeholder="Tìm theo người, ghi chú" value={search} onChange={setSearch} className="sm:col-span-2 lg:col-span-1" />
      <MobileFilters active={(direction !== "all") + (status !== "active")} onReset={() => { setDirection("all"); setStatus("active"); }}>
        <SmartSelect label="Lọc chiều khoản nợ" value={direction} onChange={setDirection} options={[
          { value: "all", label: "Cả hai chiều" }, { value: "payable", label: "Tôi đang nợ" }, { value: "receivable", label: "Người khác nợ tôi" }]} />
        <SmartSelect label="Lọc trạng thái nợ" value={status} onChange={setStatus} options={[
          { value: "active", label: "Chưa tất toán" }, { value: "overdue", label: "Đã quá hạn" },
          { value: "paid", label: "Đã tất toán" }, { value: "all", label: "Tất cả trạng thái" }]} />
      </MobileFilters>
      <span role="status" className="sr-only">{filtered.length} khoản phù hợp</span>
    </div>

    {people.length > 0 && <section className="min-w-0" aria-labelledby="debt-people-title">
      <h2 id="debt-people-title" className="text-base font-bold">Người có nhiều khoản</h2>
      <p className={`text-xs ${muted}`}>Đã bù trừ hai chiều. Bấm để xem các khoản của người đó.</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{people.map((row) => <button key={row.key} type="button"
        className="flex min-h-14 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-sm hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        onClick={() => { setSearch(row.name); setDirection("all"); setStatus("active"); }}>
        <span className="min-w-0"><span className="block truncate font-bold">{row.name}</span><span className="text-xs text-slate-500 dark:text-slate-400">{row.count} khoản</span></span>
        <span className={`shrink-0 text-right text-xs font-semibold ${row.net > 0 ? "text-emerald-700 dark:text-emerald-400" : row.net < 0 ? "text-amber-700 dark:text-amber-400" : "text-slate-500"}`}>{row.net === 0 ? "Hai bên hòa nhau" : <>{row.net > 0 ? "Còn nợ bạn" : "Bạn còn nợ"}<strong className="block text-sm tabular-nums">{formatMoney(Math.abs(row.net))}</strong></>}</span>
      </button>)}</div>
    </section>}

    {store.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{store.error}</p>}
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
    {store.loading ? <PageSkeleton label="Đang tải Sổ nợ…" /> : filtered.length ? <>
      <div className="grid min-w-0 items-stretch gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        {paging.visible.map((debt) => <DebtCard key={debt.id} debt={debt} today={today} onOpen={(id) => { setError(""); setSelectedId(id); }} />)}
      </div>
      <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="khoản" />
    </> : <div className={`${panel} py-12 text-center`}>
      <p className="text-base font-bold">{store.rows.length ? "Không tìm thấy khoản nợ phù hợp" : "Chưa có khoản nợ nào"}</p>
      <p className={`mt-2 ${muted}`}>{store.rows.length ? "Thử thay đổi bộ lọc hoặc từ khóa." : "Bấm Ghi khoản nợ để thêm khoản đầu tiên."}</p>
    </div>}

    {selected && !form && <DebtDetailsDialog debt={selected} onClose={() => setSelectedId(null)} onEdit={() => edit(selected)} onDelete={remove}
      onPayment={pay} onRemovePayment={store.removePayment} />}
    {form && <DebtFormDialog debt={form.debt} initialDirection={form.initialDirection} onSave={save} onClose={() => setForm(null)} />}
  </div>;
}
