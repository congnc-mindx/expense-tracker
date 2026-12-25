import { useState } from "react";
import MoneyEquivalent from "../common/MoneyEquivalent";
import NavIcon from "../finance/NavIcon";
import { button, iconButton, input, well } from "../finance/ui";

const cell = `${input} !min-h-10 sm:!text-sm`;

/**
 * Checklist of the plan: one compact row per item (done · name · cost · remove).
 * The costs add up to the plan's target; ticking an item counts it as prepared.
 * Parent owns data and persistence.
 */
export default function PlanTaskEditor({ tasks, newTask, onNewTaskChange, newAmount, onNewAmountChange, onAddTask, onChangeTask, onFormatTask, onRemoveTask, total, preparedTotal }) {
  const [expanded, setExpanded] = useState(true);
  const done = tasks.filter((task) => task.done).length;
  const enter = (event) => { if (event.key === "Enter") { event.preventDefault(); onAddTask(); } };
  const row = "grid grid-cols-[1.1875rem_minmax(0,1fr)_6.5rem_2.5rem] items-center gap-2 sm:grid-cols-[1.1875rem_minmax(0,1fr)_9rem_2.5rem]";
  return <section className="min-w-0 border-t border-slate-200 pt-3 dark:border-slate-800">
    <button type="button" aria-controls="plan-task-content" aria-expanded={expanded}
      className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-800/60"
      onClick={() => setExpanded((value) => !value)}>
      <span className="min-w-0"><span className="block text-base font-bold">Đầu việc</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{tasks.length > 0 ? `${done}/${tasks.length} đã xong` : "Ghi chi phí từng việc thì mục tiêu tự cộng"}</span></span>
      <NavIcon name="down" size={20} className={`text-slate-500 transition-transform dark:text-slate-400 ${expanded ? "rotate-180" : ""}`} />
    </button>
    {expanded && <div id="plan-task-content" className="mt-2 grid gap-2">
      {tasks.length > 0 && <div className={`${row} text-xs text-slate-500 dark:text-slate-400`}><span /><span>Tên việc</span><span className="text-right">Chi phí (nghìn đồng)</span><span /></div>}
      {tasks.map((task) => <div key={task.id} className={row}>
        <input type="checkbox" checked={task.done} aria-label={`Đã xong ${task.title}`} onChange={(event) => onChangeTask(task.id, { done: event.target.checked })} />
        <input aria-label="Tên đầu việc" value={task.title} maxLength={150} className={`${cell} ${task.done ? "!text-slate-500 line-through" : ""}`} onChange={(event) => onChangeTask(task.id, { title: event.target.value })} />
        <input aria-label={`Chi phí dự kiến ${task.title}`} className={`${cell} text-right tabular-nums`} inputMode="decimal" placeholder="0" value={task.estimatedText}
          onChange={(event) => onChangeTask(task.id, { estimatedText: event.target.value })} onBlur={() => onFormatTask?.(task.id)} />
        <button type="button" className={`${iconButton} hover:!text-rose-600`} aria-label={`Xóa đầu việc ${task.title}`} onClick={() => onRemoveTask(task.id)}><NavIcon name="trash" size={18} /></button>
      </div>)}
      <div className={row}>
        <span />
        <input className={cell} aria-label="Thêm việc cần làm" placeholder="Thêm việc…" value={newTask} maxLength={150} onChange={(event) => onNewTaskChange(event.target.value)} onKeyDown={enter} />
        <input className={`${cell} text-right tabular-nums`} aria-label="Chi phí đầu việc mới (nghìn đồng)" inputMode="decimal" placeholder="Chi phí" value={newAmount} onChange={(event) => onNewAmountChange(event.target.value)} onKeyDown={enter} />
        <button type="button" className={`${button} !size-10 !min-h-10 !p-0`} aria-label="Thêm đầu việc" disabled={!newTask.trim() || tasks.length >= 40} onClick={onAddTask}><NavIcon name="plus" size={18} /></button>
      </div>
      {newAmount.trim() && <MoneyEquivalent value={newAmount} className="text-right" />}
      {tasks.length > 0 && total && <dl className={`${well} mt-1 grid gap-1 px-3.5 py-3 text-[13px]`}>
        <div className="flex items-center justify-between gap-2"><dt>Mục tiêu, tự cộng</dt><dd className="text-base font-bold tabular-nums">{total}</dd></div>
        <div className="flex items-center justify-between gap-2"><dt>Đã chuẩn bị, tính các việc đã tick</dt><dd className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{preparedTotal}</dd></div>
      </dl>}
    </div>}
  </section>;
}
