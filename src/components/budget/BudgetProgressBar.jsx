import { getBudgetProgress } from "../../utils/budgetProgress";
import Meter from "../common/Meter";

export default function BudgetProgressBar({ spent, limit, title = "Tiến độ ngân sách" }) {
  const status = getBudgetProgress(spent, limit);
  return <div className="min-w-0">
    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs font-semibold">
      <span className={status.textClass}>{limit > 0 ? status.label : "Chưa đặt hạn mức"}</span>
      <span className={`tabular-nums ${status.textClass}`}>{limit > 0 ? `${status.percentage}%` : "—"}</span>
    </div>
    <Meter value={limit > 0 ? status.percentage : 0} label={title} barClass={status.barClass} />
  </div>;
}
