import MonthFlow from "../components/finance/MonthFlow";
import NavIcon from "../components/finance/NavIcon";
import QuickChips from "../components/finance/QuickChips";
import AnnualCashflowChart from "../components/finance/AnnualCashflowChart";
import TransactionList from "../components/finance/TransactionList";
import { ghost, heading, muted, panel } from "../components/finance/ui";
import { useCategories } from "../context/CategoryContext";
import { isActual, localDate, totals } from "../utils/finance";
import { formatMoney } from "../utils/money.js";

// Colors are assigned by stable group ID: renaming a group does not recolor its history.
const GROUP_COLORS = { essential: "#d98a2b", relationships: "#2f9e73", personal: "#8d6cc7", activities: "#3f8bc0", other: "#8a9a92" };
const EXTRA_COLORS = ["#cf6a5e", "#35989a", "#b0892f"];

function groupBreakdown(rows, groups, getCategoryById) {
  const grouped = new Map();
  for (const tx of rows) {
    if (tx.type !== "expense" || !isActual(tx)) continue;
    const { groupId } = getCategoryById(tx.category);
    const previous = grouped.get(groupId) || { amount: 0, count: 0 };
    grouped.set(groupId, { amount: previous.amount + (Number(tx.amount) || 0), count: previous.count + 1 });
  }
  return groups.map((group, index) => ({ ...group, ...(grouped.get(group.id) || { amount: 0, count: 0 }),
    color: GROUP_COLORS[group.id] || EXTRA_COLORS[index % EXTRA_COLORS.length] }))
    .filter((group) => group.amount > 0).sort((a, b) => b.amount - a.amount);
}

function ExpenseByGroup({ rows, expense, groups, getCategoryById }) {
  const shown = groupBreakdown(rows, groups, getCategoryById);
  return <section className={panel} aria-labelledby="overview-category-title">
    <h2 id="overview-category-title" className={heading}>Tiền đi vào đâu</h2>
    {shown.length ? <>
      <div role="img" aria-label={`Chi tiêu chia theo ${shown.length} nhóm`} className="mt-4 flex h-4 gap-0.5 overflow-hidden rounded-md">
        {shown.map((group) => <span key={group.id} title={`${group.name}: ${formatMoney(group.amount)}`} className="h-full min-w-1 transition-[width] duration-500 ease-out" style={{ width: `${group.amount / expense * 100}%`, background: group.color }} />)}
      </div>
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">{shown.map((group) => <li key={group.id} className="flex min-w-0 items-center gap-3 py-2.5">
        <i aria-hidden="true" className="size-3 shrink-0 rounded-[4px]" style={{ background: group.color }} />
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold" title={group.name}>{group.name}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">{group.count} khoản</span></span>
        <span className="shrink-0 text-right"><span className="block text-sm font-bold tabular-nums">{formatMoney(group.amount)}</span>
          <span className="block text-xs tabular-nums text-slate-500 dark:text-slate-400">{Math.round(group.amount / expense * 100)}%</span></span>
      </li>)}</ul>
    </> : <p className={`py-8 ${muted}`}>Tháng này chưa có khoản chi. Ghi khoản đầu tiên, phần này sẽ tự chia theo nhóm.</p>}
  </section>;
}

function RecentTransactions({ recent, onNavigate }) {
  return <section className={`${panel} min-w-0`} aria-labelledby="overview-recent-title">
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 id="overview-recent-title" className={heading}>Giao dịch gần đây</h2>
      <div className="-mr-2 flex">
        <button type="button" className={`${ghost} !min-h-9 !px-2.5`} onClick={() => onNavigate("expense")}>Khoản chi</button>
        <button type="button" className={`${ghost} !min-h-9 !px-2.5`} onClick={() => onNavigate("income")}>Khoản thu</button>
      </div>
    </div>
    <TransactionList compact rows={recent} onSocialNavigate={() => onNavigate("social")} />
  </section>;
}

export default function OverviewPage({ rows, allTransactions, month, onMonthChange, budget, onNavigate, today = localDate(), quickItems = [], onQuick, onManageQuick }) {
  const { groups, getCategoryById } = useCategories();
  const { income, expense } = totals(rows);
  // Pay that has not been confirmed yet: shown beside the totals, never inside them.
  const expected = rows.filter((tx) => tx.type === "income" && !isActual(tx)).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  // Booked ahead (e.g. rent due on the 28th) counts in the month, but it is not "recent".
  const past = rows.filter((tx) => tx.date <= today);
  const recent = (past.length ? past : [...rows])
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) ||
      Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .slice(0, 6);
  const uncategorized = rows.filter((tx) => tx.type === "expense" && isActual(tx) && tx.category === "other_expense").length;
  const current = month === today.slice(0, 7);
  const daysLeft = current ? new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate() - Number(today.slice(8)) + 1 : 0;

  return <div className="grid min-w-0 gap-3 sm:gap-5">
    <MonthFlow income={income} expense={expense} expected={expected} budget={Number(budget?.total) || 0} daysLeft={daysLeft} onBudget={() => onNavigate("budget")} />

    {onQuick && current && <section aria-labelledby="overview-quick-title" className="grid min-w-0 gap-2">
      <h2 id="overview-quick-title" className="text-sm font-semibold">Ghi nhanh cho hôm nay</h2>
      <QuickChips items={quickItems} onUse={onQuick} onManage={onManageQuick} />
    </section>}

    <div className="grid min-w-0 gap-3 sm:gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
      <AnnualCashflowChart transactions={allTransactions} selectedMonth={month} onMonthChange={onMonthChange} />
      <div className="grid min-w-0 gap-3 max-xl:order-first sm:gap-5 xl:grid-rows-[1fr_auto]">
        <ExpenseByGroup rows={rows} expense={expense} groups={groups} getCategoryById={getCategoryById} />
        {uncategorized > 0 && <button type="button" onClick={() => onNavigate("expense")} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-left text-sm font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-600 dark:bg-amber-950 dark:text-amber-200 dark:hover:bg-amber-900/60">
          <span>{uncategorized} khoản chi đang ở mục Khác. Phân loại lại để báo cáo đúng hơn.</span><NavIcon name="right" size={18} /></button>}
      </div>
    </div>
    <RecentTransactions recent={recent} onNavigate={onNavigate} />
  </div>;
}
