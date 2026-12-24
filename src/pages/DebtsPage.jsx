import { useEffect, useMemo, useRef, useState } from "react";
import { panel, input, muted } from "../components/finance/ui";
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

function Stat({ title, value, subtitle, tone }) {
  return <section className={`${panel} !p-3 sm:!p-4`}>
    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{title}</p>
    <p className={`mt-2 break-words text-lg font-extrabold tabular-nums sm:text-xl ${tone}`}>{value}</p>
    {subtitle && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
  </section>;
}

function DebtCard({ debt, today, onOpen }) {
  const remaining = outstandingDebtAmount(debt);
  const percent = debtPaidPercent(debt);
  const status = debtStatus(debt, today);
  const receivable = debt.direction === "receivable";
  return <button type="button" onClick={() => onOpen(debt.id)}
    aria-label={`Xem khoản ${receivable ? "người khác nợ tôi" : "tôi đang nợ"} của ${debt.person}, còn ${formatMoney(remaining)}`}
    className={`${panel} group flex w-full min-w-0 flex-col gap-4 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:hover:border-emerald-600`}
  >
    <div className="flex w-full min-w-0 items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl text-xl font-bold ${receivable ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"}`}>{receivable ? "↙" : "↗"}</span>
        <div className="min-w-0">
          <p className="break-words text-base font-extrabold sm:text-lg">{debt.person}</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{receivable ? "Người khác nợ tôi" : "Tôi đang nợ"}</p>
        </div>
      </div>
      <span className={`max-w-32 shrink-0 rounded-full px-2.5 py-1 text-center text-[11px] font-bold ${statusColors[status]}`}>{statusLabels[status]}</span>
    </div>
    <div className="w-full rounded-xl bg-[#f6f9f7] p-3 dark:bg-slate-950/45">
      <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400"><span>Còn phải {receivable ? "thu" : "trả"}</span><span>Gốc: {formatMoney(debt.amount)}</span></div>
      <p className={`mt-1 break-words text-xl font-extrabold tabular-nums sm:text-2xl ${remaining ? (receivable ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400") : "text-slate-700 dark:text-slate-200"}`}>{formatMoney(remaining)}</p>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"><span>Đã thanh toán</span><span className="font-semibold tabular-nums">{percent}%</span></div>
      <div role="progressbar" aria-label={`Tỷ lệ đã thanh toán của ${debt.person}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }}/>
      </div>
    </div>
    <div className="mt-auto flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
      <span className={status === "overdue" ? "font-bold text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}>{debt.dueDate ? `Hẹn trả ${displayDate(debt.dueDate)}${remaining ? ` · ${dueText(debtDaysLeft(debt, today))}` : ""}` : "Chưa đặt ngày hẹn trả"}</span>
      <span className="shrink-0 font-bold text-emerald-700 group-hover:underline dark:text-emerald-400">Xem chi tiết ›</span>
    </div>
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
    <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
      <Stat title="Tôi còn nợ" value={formatMoney(summary.payable)} subtitle="Số phải trả" tone="text-amber-700 dark:text-amber-400" />
      <Stat title="Người khác nợ tôi" value={formatMoney(summary.receivable)} subtitle="Số chờ thu hồi" tone="text-emerald-700 dark:text-emerald-400" />
      <Stat title="Quá hạn" value={`${summary.overdueCount} khoản`} subtitle={summary.overdueCount ? [summary.overduePayable && `Phải trả ${formatMoney(summary.overduePayable)}`, summary.overdueReceivable && `Phải thu ${formatMoney(summary.overdueReceivable)}`].filter(Boolean).join(" · ") : "Không có"} tone={summary.overdueCount ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-slate-100"} />
      <Stat title="Sắp đến hạn" value={`${summary.dueSoonCount} khoản`} subtitle="Trong 7 ngày tới" tone="text-slate-800 dark:text-slate-100" />
    </div>

    <section className={`${panel} !p-3 sm:!p-4`}>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#f6f9f7] px-3 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
        <span className="rounded-full bg-white px-2.5 py-1 dark:bg-slate-900">Kỳ đang xem: {monthLabel(month)}</span>
        <span>Phát sinh tôi nợ: <strong className="text-amber-700 dark:text-amber-400">{formatMoney(inMonth.createdPayable)}</strong></span>
        <span>Phát sinh nợ tôi: <strong className="text-emerald-700 dark:text-emerald-400">{formatMoney(inMonth.createdReceivable)}</strong></span>
        <span>Tôi đã trả: <strong>{formatMoney(inMonth.paidInMonth)}</strong></span>
        <span>Đã thu về: <strong>{formatMoney(inMonth.collectedInMonth)}</strong></span>
      </div>
      <div className="mt-2 grid min-w-0 gap-2 sm:gap-3 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_190px_190px]">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold"><span className="sr-only sm:not-sr-only">Tìm theo người hoặc ghi chú</span>
          <input type="search" className={input} placeholder="Tìm khoản nợ…" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <MobileFilters active={(direction !== "all") + (status !== "active")} onReset={() => { setDirection("all"); setStatus("active"); }}>
        <div className="grid min-w-0 gap-1.5 text-sm font-semibold">
          <span>Chiều khoản nợ</span>
          <SmartSelect label="Lọc chiều khoản nợ" value={direction} onChange={setDirection} options={[
            { value: "all", label: "Tất cả" },
            { value: "payable", label: "Tôi đang nợ" },
            { value: "receivable", label: "Người khác nợ tôi" },
          ]}/>
        </div>
        <div className="grid min-w-0 gap-1.5 text-sm font-semibold">
          <span>Trạng thái</span>
          <SmartSelect label="Lọc trạng thái nợ" value={status} onChange={setStatus} options={[
            { value: "active", label: "Chưa tất toán" }, { value: "overdue", label: "Đã quá hạn" },
            { value: "paid", label: "Đã tất toán" }, { value: "all", label: "Tất cả trạng thái" },
          ]}/>
        </div>
        </MobileFilters>
      </div>
      <p className={`mt-3 text-xs ${muted}`}>{filtered.length} khoản phù hợp · Nhấn vào thẻ để xem lịch sử trả nợ, sửa hoặc xóa.</p>
    </section>

    {people.length > 0 && <section className={`${panel} !p-3 sm:!p-4`} aria-labelledby="debt-people-title">
      <h2 id="debt-people-title" className="text-sm font-extrabold">Người có nhiều khoản</h2>
      <p className={`text-xs ${muted}`}>Đã bù trừ hai chiều. Bấm để xem các khoản của người đó.</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{people.map((row) => <button key={row.key} type="button"
        className="flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-left text-sm hover:border-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700"
        onClick={() => { setSearch(row.name); setDirection("all"); setStatus("active"); }}>
        <span className="min-w-0"><span className="block truncate font-bold">{row.name}</span><span className="text-xs text-slate-500 dark:text-slate-400">{row.count} khoản</span></span>
        <span className={`shrink-0 text-right text-xs font-semibold ${row.net > 0 ? "text-emerald-700 dark:text-emerald-400" : row.net < 0 ? "text-amber-700 dark:text-amber-400" : "text-slate-500"}`}>{row.net === 0 ? "Hai bên hòa nhau" : <>{row.net > 0 ? "Còn nợ bạn" : "Bạn còn nợ"}<strong className="block text-sm tabular-nums">{formatMoney(Math.abs(row.net))}</strong></>}</span>
      </button>)}</div>
    </section>}

    {store.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{store.error}</p>}
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
    {store.loading ? <div className={`${panel} text-center text-sm text-slate-500`}>Đang tải Sổ nợ…</div> : filtered.length ? <>
      <div className="grid min-w-0 items-stretch gap-3 lg:grid-cols-2">
        {paging.visible.map((debt) => <DebtCard key={debt.id} debt={debt} today={today} onOpen={(id) => { setError(""); setSelectedId(id); }} />)}
      </div>
      <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="khoản" />
    </> : <div className={`${panel} py-12 text-center`}>
      <p className="text-base font-bold">{store.rows.length ? "Không tìm thấy khoản nợ phù hợp" : "Chưa có khoản nợ nào"}</p>
      <p className={`mt-2 ${muted}`}>{store.rows.length ? "Thử thay đổi bộ lọc hoặc từ khóa." : "Bắt đầu bằng nút + để ghi khoản đầu tiên."}</p>
    </div>}

    {selected && !form && <DebtDetailsDialog debt={selected} onClose={() => setSelectedId(null)} onEdit={() => edit(selected)} onDelete={remove}
      onPayment={pay} onRemovePayment={store.removePayment} />}
    {form && <DebtFormDialog debt={form.debt} initialDirection={form.initialDirection} onSave={save} onClose={() => setForm(null)} />}
  </div>;
}
