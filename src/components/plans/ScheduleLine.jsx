import { formatMoney } from "../../utils/money";
import { localDate } from "../../utils/finance";
import { planSchedule } from "../../utils/plans";

const dateText = (iso) => iso.split("-").reverse().join("/");

/** One line that answers "am I on track?": deadline state + money needed per month. */
export default function ScheduleLine({ plan, className = "" }) {
  const schedule = planSchedule(plan, localDate());
  if (schedule.state === "completed") return <p className={`text-[13px] text-emerald-700 dark:text-emerald-400 ${className}`}>Đã hoàn thành{plan.completedAt ? ` ngày ${new Date(plan.completedAt).toLocaleDateString("vi-VN")}` : ""}</p>;
  if (schedule.state === "none") return <p className={`text-[13px] text-slate-500 dark:text-slate-400 ${className}`}>Chưa đặt ngày dự kiến</p>;
  const tone = schedule.state === "overdue" ? "text-rose-600 dark:text-rose-400" : schedule.state === "today" || schedule.state === "soon" ? "text-amber-700 dark:text-amber-400" : "text-slate-500 dark:text-slate-400";
  const when = schedule.state === "overdue" ? `Quá hạn ${-schedule.daysLeft} ngày` : schedule.state === "today" ? "Đến hạn hôm nay" : `Còn ${schedule.daysLeft} ngày`;
  return <p className={`text-[13px] ${className}`}>
    <span className={`font-semibold ${tone}`}>{when}</span>
    <span className="text-slate-500 dark:text-slate-400"> ({dateText(plan.targetDate)})</span>
    {schedule.monthlyNeeded && schedule.daysLeft > 30 && <span className="text-slate-500 dark:text-slate-400">, cần khoảng <strong className="font-bold text-slate-700 dark:text-slate-200">{formatMoney(schedule.monthlyNeeded)}</strong> mỗi tháng</span>}
  </p>;
}

