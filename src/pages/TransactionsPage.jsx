import { useState } from "react";
import SmartSelect from "../components/common/SmartSelect";
import FinanceCards from "../components/finance/FinanceCards";
import TransactionList from "../components/finance/TransactionList";
import { panel, input, muted } from "../components/finance/ui";
import { useCategories } from "../context/CategoryContext";
import { isActual, normalize } from "../utils/finance";
import { formatMoney } from "../utils/money.js";
import useIncrementalList from "../components/common/useIncrementalList";
import LoadMoreButton from "../components/common/LoadMoreButton";
import MobileFilters from "../components/common/MobileFilters";

export default function TransactionsPage({ type, rows, allRows = rows, onEdit, onDelete, onSocialNavigate, onRecurringPayment }) {
  const { expense: EXPENSE_CATEGORIES, income: INCOME_CATEGORIES, getCategoryById } = useCategories();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [everyMonth, setEveryMonth] = useState(false);
  const categories =
    type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES.filter((item) => !item.locked);
  const all = rows.filter((tx) => tx.type === type);
  const actual = all
    .filter((tx) => isActual(tx))
    .reduce((sum, tx) => sum + tx.amount, 0);
  const planned = all
    .filter((tx) => !isActual(tx))
    .reduce((sum, tx) => sum + tx.amount, 0);
  const source = everyMonth ? allRows.filter((tx) => tx.type === type && tx.date) : all;
  const filtered = source
    .filter(
      (tx) =>
        (category === "all" || tx.category === category) &&
        (status === "all" || (status === "actual") === isActual(tx)) &&
        normalize(
          `${tx.note} ${tx.source || ""} ${getCategoryById(tx.category).name}`,
        ).includes(normalize(query)),
    )
    .sort((a,b) => {
      const plannedA = !isActual(a);
      const plannedB = !isActual(b);
      if (plannedA !== plannedB) return plannedA ? 1 : -1;
      // Paid: newest first. Upcoming: nearest due date first.
      return plannedA ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date) || (b.createdAt || 0)-(a.createdAt || 0);
    });
  const paging = useIncrementalList(filtered, [type, query, category, status, everyMonth], 10);
  return (
    <div className="grid gap-3 sm:gap-6">
      <FinanceCards compact columns={3}
        items={[
          {
            label:
              type === "income" ? "Đã nhận trong tháng" : "Đã chi trong tháng",
            value: actual,
            color: type === "income" ? "green" : "red",
          },
          { label: "Dự kiến", value: planned, color: "amber" },
          { label: "Số khoản trong tháng", value: `${all.length} khoản`, desktopOnly: true },
        ]}
      />
      <section className={panel}>
        <div className="mb-3 grid gap-2 sm:mb-5 sm:gap-3 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr]">
          <label className={`grid gap-2 ${muted} sm:col-span-2 md:col-span-1`}>
            <span className="sr-only sm:not-sr-only">Tìm giao dịch</span>
            <input
              type="search"
              value={query}
              placeholder="Ghi chú, danh mục…"
              onChange={(e) => setQuery(e.target.value)}
              className={input}
            />
          </label>
          <MobileFilters active={(category !== "all") + (status !== "all")} onReset={() => { setCategory("all"); setStatus("all"); }}>
          <label className={`grid gap-2 ${muted}`}>
            Danh mục
            <SmartSelect label="Danh mục" value={category} onChange={(v) => {setCategory(v);}} options={[{value:"all",label:"Tất cả danh mục"}, ...categories.filter((cat)=>!cat.hidden || all.some((tx)=>tx.category===cat.id)).map((cat)=>({value:cat.id,label:getCategoryById(cat.id).name}))]}/>
          </label>
          <label className={`grid gap-2 ${muted}`}>
            Trạng thái
            <SmartSelect label="Trạng thái" value={status} onChange={(v)=>{setStatus(v);}} options={[{value:"all",label:"Tất cả trạng thái"},{value:"actual",label:type === "income" ? "Đã nhận" : "Đã chi"},{value:"planned",label:"Dự kiến / chưa đến ngày"}]}/>
          </label>
          </MobileFilters>
        </div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span role="status">{filtered.length} khoản{everyMonth ? " trong mọi tháng" : " trong tháng"}{query || category !== "all" || status !== "all" ? ` · tổng ${formatMoney(filtered.reduce((sum, tx) => sum + tx.amount, 0))}` : ""}</span>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <input type="checkbox" className="size-4 accent-emerald-600" checked={everyMonth} onChange={(event) => setEveryMonth(event.target.checked)} />Tìm mọi tháng
          </label>
        </div>
        <TransactionList
          rows={paging.visible}
          onEdit={onEdit}
          onDelete={onDelete} onSocialNavigate={onSocialNavigate} onRecurringPayment={onRecurringPayment}
        />
        <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="giao dịch" />
      </section>
    </div>
  );
}
