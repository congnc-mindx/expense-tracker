import SmartSelect from "../common/SmartSelect";
import MonthPicker from "../common/MonthPicker";
import YearPicker from "../common/YearPicker";
import SearchInput from "../common/SearchInput";
import MobileFilters from "../common/MobileFilters";

const statusOptions = [
  { value: "active", label: "Đang làm" },
  { value: "completed", label: "Hoàn thành" },
  { value: "all", label: "Tất cả trạng thái" },
];
const periodOptions = [
  { value: "all", label: "Mọi kỳ" },
  { value: "month", label: "Theo tháng" },
  { value: "year", label: "Theo năm" },
];

/** Shared finance controls keep filters small and consistent with the Debt page. */
export default function PlanFilters({
  query, onQueryChange, status, onStatusChange,
  periodScope, onPeriodScopeChange, periodMonth, onPeriodMonthChange,
  periodYear, onPeriodYearChange, resultCount,
}) {
  return (
    <section aria-label="Bộ lọc kế hoạch">
      <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <SearchInput aria-label="Tìm kế hoạch" value={query} onChange={onQueryChange} placeholder="Tìm tên, nhóm, đầu việc" className="sm:col-span-2 lg:col-span-1" />
        <MobileFilters active={(status !== "active") + (periodScope !== "all")} onReset={() => { onStatusChange("active"); onPeriodScopeChange("all"); }}>
          <SmartSelect label="Lọc trạng thái kế hoạch" value={status} onChange={onStatusChange} options={statusOptions} />
          <SmartSelect label="Lọc thời gian kế hoạch" value={periodScope} onChange={onPeriodScopeChange} options={periodOptions} />
        </MobileFilters>
      </div>
      {periodScope !== "all" && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-600 dark:text-slate-400">Dự kiến hoàn thành:</span>
          <div className="w-full min-w-0 sm:w-[290px]">
            {periodScope === "month"
              ? <MonthPicker value={periodMonth} onChange={onPeriodMonthChange} className="w-full" />
              : <YearPicker value={periodYear} onChange={onPeriodYearChange} className="w-full" />}
          </div>
        </div>
      )}
      <p role="status" className="sr-only">
        {resultCount} kế hoạch phù hợp
      </p>
    </section>
  );
}
