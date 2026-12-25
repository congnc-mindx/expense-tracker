import Modal from "../common/Modal";
import Meter from "../common/Meter";
import NavIcon from "../finance/NavIcon";
import { button, ghost, ghostDanger, muted, primary, well } from "../finance/ui";
import { formatMoney } from "../../utils/money";
import { planCategory, planFunding, planProgress, planStatus, planUsesFund, planTasksProgress } from "../../utils/plans";
import { planHorizon } from "../../utils/planHorizon";
import PlanSavings from "./PlanSavings";
import ScheduleLine from "./ScheduleLine";

export default function PlanDetailsDialog({ plan, busy, onClose, onEdit, onToggleTask, onToggleCompleted, onMoveHorizon, onRemove, onChangeSavings, error }) {
  const category = planCategory(plan.category);
  const funding = planFunding(plan);
  const progress = planProgress(plan);
  const tasks = planTasksProgress(plan);
  const completed = planStatus(plan) === "completed";
  const horizon = planHorizon(plan);
  return <Modal size="xl" title={plan.title} onClose={onClose} busy={busy} error={error}
    eyebrow={<span className={muted}>{category.label}, {horizon === "long" ? "dài hạn" : "ngắn hạn"}</span>}
    footer={<><button type="button" className={`${ghostDanger} mr-auto -ml-3`} disabled={busy} onClick={() => onRemove(plan)}><NavIcon name="trash" size={18} />Xóa</button>
      <button type="button" className={button} disabled={busy} onClick={() => onEdit(plan)}><NavIcon name="edit" size={18} /><span className="max-sm:sr-only">Sửa kế hoạch</span></button>
      <button type="button" className={completed ? button : primary} disabled={busy} onClick={() => onToggleCompleted(plan, !completed)}><NavIcon name={completed ? "undo" : "check"} size={18} />{completed ? "Mở lại" : "Hoàn thành"}</button></>}>
    <div className="grid gap-5 pt-2">
      <section aria-label="Tiến độ">
        <p className="flex flex-wrap items-baseline gap-x-2"><strong className="text-3xl font-extrabold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">{formatMoney(progress.prepared)}</strong>
          <span className={muted}>trên {formatMoney(plan.targetAmount)}</span></p>
        <Meter className="mt-3" value={progress.width} label={`Đã chuẩn bị ${progress.percentage}%`} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><ScheduleLine plan={plan} />
          {progress.remaining > 0 && <span className="text-[13px] tabular-nums">Còn thiếu <strong>{formatMoney(progress.remaining)}</strong></span>}</div>
      </section>
      {plan.note && <p className={`${well} whitespace-pre-wrap break-words px-3.5 py-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300`}>{plan.note}</p>}
      {!completed && planUsesFund(plan) && <PlanSavings plan={plan} busy={busy} onChange={onChangeSavings} />}
      {(plan.tasks?.length > 0 || horizon === "long") && <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-bold">Đầu việc <span className="font-normal tabular-nums text-slate-500 dark:text-slate-400">{tasks.done}/{tasks.total}</span></h3>
          <span className="text-[13px] tabular-nums text-slate-600 dark:text-slate-300">Tổng chi phí {formatMoney(funding.estimated)}</span>
        </div>
        {plan.tasks?.length ? <div className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">{plan.tasks.map((task) => <label key={task.id} className="-mx-2 flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60">
          <input type="checkbox" checked={Boolean(task.done)} disabled={busy || completed} onChange={(event) => onToggleTask(plan, task.id, event.target.checked)} />
          <span className={`min-w-0 flex-1 break-words font-medium ${task.done ? "text-slate-500 line-through dark:text-slate-400" : ""}`}>{task.title}</span>
          <span className={`shrink-0 font-semibold tabular-nums ${task.done ? "text-emerald-700 dark:text-emerald-400" : ""}`}>{formatMoney(Number(task.estimatedAmount) || 0)}</span>
        </label>)}</div> : <p className={`mt-1 ${muted}`}>Chưa có đầu việc. Bấm Sửa kế hoạch để thêm.</p>}
        {completed && plan.tasks?.length > 0 && <p className={`mt-2 text-xs ${muted}`}>Kế hoạch đã hoàn thành nên danh sách bị khóa. Bấm Mở lại để sửa tiếp.</p>}
        {!completed && plan.tasks?.length > 0 && !planUsesFund(plan) && <p className={`mt-2 text-xs ${muted}`}>Tick một việc để tính chi phí của nó vào “Đã chuẩn bị”.{funding.unallocated > 0 ? ` Có ${formatMoney(funding.unallocated)} nhập tay từ phiên bản cũ.` : ""}</p>}
      </section>}
      <button type="button" disabled={busy} className={`${ghost} -ml-3 justify-self-start`} onClick={() => onMoveHorizon(plan)}><NavIcon name="swap" size={18} />Chuyển sang {horizon === "long" ? "ngắn hạn" : "dài hạn"}</button>
    </div>
  </Modal>;
}
