import useModalDialog from "../common/useModalDialog";
import { button, primary, muted } from "../finance/ui";
import { formatMoney } from "../../utils/money";
import { planCategory, planFunding, planProgress, planStatus, planUsesFund, planTasksProgress } from "../../utils/plans";
import { planHorizon } from "../../utils/planHorizon";
import PlanSavings from "./PlanSavings";
import ScheduleLine from "./ScheduleLine";

export default function PlanDetailsDialog({ plan, busy, onClose, onEdit, onToggleTask, onToggleCompleted, onMoveHorizon, onRemove, onChangeSavings, error }) {
  const dialog = useModalDialog(onClose, busy);
  const category = planCategory(plan.category);
  const funding = planFunding(plan);
  const progress = planProgress(plan);
  const tasks = planTasksProgress(plan);
  const completed = planStatus(plan) === "completed";
  const horizon = planHorizon(plan);
  return <dialog ref={dialog.ref} onCancel={dialog.onCancel} aria-labelledby="plan-details-title"
    className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[780px] overflow-hidden rounded-[24px] border border-[#dce9df] bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
    <div className="flex max-h-[90dvh] flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><p className={`text-sm font-semibold ${muted}`}>{category.icon} {category.label} · {horizon === "long" ? "Dài hạn" : "Ngắn hạn"}{completed ? " · Đã hoàn thành" : ""}</p>
            <h2 id="plan-details-title" className="mt-1 break-words text-xl font-extrabold sm:text-2xl">{plan.title}</h2>
            <ScheduleLine plan={plan} className="mt-1.5" />
          </div>
          <button type="button" className={`${button} shrink-0 !size-10 !min-h-10 !px-0`} onClick={onClose} disabled={busy} aria-label="Đóng">✕</button>
        </div>
        {plan.note && <p className="mt-4 whitespace-pre-wrap break-words text-sm text-slate-500 dark:text-slate-400">{plan.note}</p>}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[#f1f8f3] p-3 dark:bg-slate-950/60 sm:gap-3 sm:p-4">
          <div className="min-w-0"><p className="text-xs font-semibold text-slate-500">Mục tiêu</p><p className="mt-1 break-words text-sm font-extrabold tabular-nums sm:text-base">{formatMoney(plan.targetAmount)}</p></div>
          <div className="min-w-0"><p className="text-xs font-semibold text-slate-500">Đã chuẩn bị</p><p className="mt-1 break-words text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 sm:text-base">{formatMoney(progress.prepared)}</p></div>
          <div className="min-w-0"><p className="text-xs font-semibold text-slate-500">Còn thiếu</p><p className="mt-1 break-words text-sm font-extrabold tabular-nums sm:text-base">{formatMoney(progress.remaining)}</p></div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#e5efe7] dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500" style={{width:`${progress.width}%`}} /></div>
          <span className="text-sm font-extrabold tabular-nums">{progress.percentage}%</span>
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
        {!completed && planUsesFund(plan) && <PlanSavings plan={plan} busy={busy} onChange={onChangeSavings} />}
        {(plan.tasks?.length > 0 || horizon === "long") && <><div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold">Các đầu việc · {tasks.done}/{tasks.total}</h3>
          <span className={`text-xs ${muted}`}>Tổng chi phí: {formatMoney(funding.estimated)}</span>
        </div>
        <div className="mt-3 overflow-hidden rounded-xl border border-[#e1ebe4] dark:border-slate-700">
          {plan.tasks?.length ? plan.tasks.map((task) => <div key={task.id} className="flex min-w-0 items-center gap-3 border-b border-[#edf2ee] px-3 py-1.5 last:border-0 dark:border-slate-800">
            <label className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" className="size-[18px] shrink-0 accent-emerald-600" checked={Boolean(task.done)} disabled={busy || completed} onChange={(event) => onToggleTask(plan,task.id,event.target.checked)}/>
              <span className={`min-w-0 break-words ${task.done ? "text-slate-500 line-through" : ""}`}>{task.title}</span>
            </label>
            <span className={`shrink-0 text-sm font-bold tabular-nums ${task.done ? "text-emerald-700 dark:text-emerald-400" : ""}`}>{formatMoney(Number(task.estimatedAmount) || 0)}</span>
          </div>) : <p className={`p-4 text-sm ${muted}`}>Chưa có đầu việc. Bạn có thể thêm trong phần Sửa kế hoạch.</p>}
        </div></>}
        {completed && plan.tasks?.length > 0 && <p className={`mt-2 text-xs ${muted}`}>Kế hoạch đã hoàn thành nên checklist bị khóa. Chọn “Mở lại” để tiếp tục chỉnh.</p>}
        {plan.tasks?.length > 0 && !planUsesFund(plan) && <p className={`mt-3 text-xs ${muted}`}>Tick một đầu việc để tính chi phí của nó vào “Đã chuẩn bị”.{funding.unallocated > 0 ? ` Có ${formatMoney(funding.unallocated)} nhập tay từ phiên bản cũ.` : ""}</p>}
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#e1ebe4] pt-4 text-sm dark:border-slate-700">
          <button type="button" disabled={busy} className="font-semibold text-emerald-700 hover:underline disabled:opacity-50 dark:text-emerald-400" onClick={() => onMoveHorizon(plan)}>
            ⇄ Chuyển sang {horizon === "long" ? "ngắn hạn" : "dài hạn"}</button>
          <button type="button" disabled={busy} className="font-semibold text-rose-600 hover:underline disabled:opacity-50 dark:text-rose-400" onClick={() => onRemove(plan)}>Xóa kế hoạch</button>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-[#e1ebe4] px-5 py-3.5 dark:border-slate-700 sm:flex sm:justify-end sm:px-7">
        <button type="button" className={button} disabled={busy} onClick={() => onToggleCompleted(plan, !completed)}>{completed ? "↺ Mở lại" : "✓ Hoàn thành"}</button>
        <button type="button" className={primary} disabled={busy} onClick={() => onEdit(plan)}>Sửa kế hoạch</button>
      </div>
    </div>
  </dialog>;
}
