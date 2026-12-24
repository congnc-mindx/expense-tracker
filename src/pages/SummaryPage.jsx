import YearSummaryPage from "./YearSummaryPage";
import { isActual, localDate } from "../utils/finance";
import { useCategories } from "../context/CategoryContext";
import { formatMoney } from "../utils/money.js";
import { monthlyAnalytics } from "../utils/summaryAnalytics";
import { CategoryVisual } from "../components/analytics/FinanceVisuals";
import { BudgetPace, CashflowCard, IncomeSources, PeriodHero, SpendingCalendar, TopExpenses } from "../components/analytics/SummaryVisuals";

const tab = (on) => `min-h-9 rounded-lg px-4 text-sm font-bold transition ${on ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300" : "text-slate-600 hover:text-slate-900 dark:text-slate-300"}`;

export default function SummaryPage({
  transactions,
  userId,
  month,
  mode,
  onModeChange,
  year,
  goalAddSignal = 0,
  budget = null,
  today = localDate(),
}) {
  const { getCategoryById } = useCategories();
  const analytics = monthlyAnalytics(transactions, month);
  const previousMonth = Number(month.slice(5)) === 1 ? 12 : Number(month.slice(5)) - 1;
  const ongoing = month === today.slice(0, 7);
  const daysSoFar = ongoing ? Number(today.slice(8)) : analytics.daily.length;
  const activeDays = analytics.daily.filter((d) => d.expense > 0).length;
  return (
    <div className="grid gap-3 sm:gap-5">
      <div role="group" aria-label="Chế độ tổng kết" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/60 p-1 sm:w-fit dark:bg-slate-800">
        <button type="button" aria-pressed={mode === "month"} className={tab(mode === "month")} onClick={() => onModeChange("month")}>Theo tháng</button>
        <button type="button" aria-pressed={mode === "year"} className={tab(mode === "year")} onClick={() => onModeChange("year")}>Theo năm</button>
        <button type="button" aria-pressed={mode === "twelve"} className={tab(mode === "twelve")} onClick={() => onModeChange("twelve")}>Mục tiêu</button>
      </div>
      {["year", "twelve"].includes(mode) ? (
        <YearSummaryPage
          transactions={transactions.filter((tx) => isActual(tx))}
          userId={userId}
          year={year}
          view={mode === "twelve" ? "table" : "analytics"}
          goalAddSignal={goalAddSignal}
        />
      ) : (
        <>
          <PeriodHero income={analytics.income} expense={analytics.expense}
            previousIncome={analytics.previousIncome} previousExpense={analytics.previousExpense} compareLabel={ongoing ? `so với cả T${previousMonth}` : `so với T${previousMonth}`}
            extra={[
              { label: "Giao dịch thực tế", value: `${analytics.count} khoản` },
              { label: "Ngày có chi", value: `${activeDays}/${analytics.daily.length} ngày` },
              { label: "Chi trung bình/ngày", value: formatMoney(Math.round(analytics.expense / daysSoFar / 1000) * 1000) },
              { label: "Chi nhiều nhất", value: analytics.categories.length ? getCategoryById(analytics.categories[0].id).name : "—" },
            ]} />
          <BudgetPace total={budget?.total || 0} spent={analytics.expense} month={month} today={today} />
          <div className="grid min-w-0 items-start gap-3 sm:gap-5 xl:grid-cols-2">
            <CashflowCard title="Dòng tiền trong tháng"
              rows={analytics.periods.map((p) => ({ ...p, title: `Ngày ${p.label}` }))} accumulated={analytics.daily} />
            <SpendingCalendar month={month} daily={analytics.daily} firstWeekday={analytics.firstWeekday} today={today} />
          </div>
          <div className="grid min-w-0 items-start gap-3 sm:gap-5 xl:grid-cols-2">
            <CategoryVisual title="Chi tiêu theo danh mục" categories={analytics.categories} previous={analytics.previousCategories} getCategoryById={getCategoryById} />
            <div className="grid min-w-0 gap-3 sm:gap-5">
              <TopExpenses items={analytics.topExpenses} getCategoryById={getCategoryById} />
              <IncomeSources items={analytics.incomeSources} getCategoryById={getCategoryById} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
