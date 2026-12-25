import { useState } from "react";
import MoneyEquivalent from "../common/MoneyEquivalent";
import { input, button } from "../finance/ui";

const cell = `${input} !min-h-10 !py-2 !text-sm`;

/**
 * Checklist of the plan: one compact row per item (done · name · cost · remove).
 * The costs add up to the plan's target; ticking an item counts it as prepared.
 * Parent owns data and persistence.
 */
export default function PlanTaskEditor({ tasks, newTask, onNewTaskChange, newAmount, onNewAmountChange, onAddTask, onChangeTask, onFormatTask, onRemoveTask, total, preparedTotal }) {
  const [expanded, setExpanded] = useState(true);
  const done = tasks.filter((task) => task.done).length;
  const enter = (event) => { if (event.key === "Enter") { event.preventDefault(); onAddTask(); } };
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-700">
      <button type="button" aria-controls="plan-task-content" aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-500 dark:hover:bg-slate-800/50"
        onClick={() => setExpanded((value) => !value)}>
        <span className="min-w-0">
          <span className="block text-sm font-bold">Đầu việc <span className="text-slate-500">({tasks.length})</span></span>
          <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{tasks.length > 0 ? `${done}/${tasks.length} đã xong · tick để tính vào đã chuẩn bị` : "Chi phí các đầu việc sẽ tự cộng thành mục tiêu"}</span>
        </span>
        <span aria-hidden="true" className="shrink-0 text-xl font-light text-slate-500">{expanded ? "−" : "+"}</span>
      </button>
      {expanded && <div id="plan-task-content" className="grid gap-2 border-t border-slate-200 p-2.5 dark:border-slate-700 sm:p-3">
        {tasks.length > 0 && <div className="grid grid-cols-[18px_minmax(0,1fr)_6.5rem_2.5rem] items-center gap-2 px-0.5 text-[11px] font-semibold text-slate-500 sm:grid-cols-[18px_minmax(0,1fr)_8.5rem_2.5rem] dark:text-slate-400">
          <span /><span>Tên đầu việc</span><span className="text-right">Chi phí (nghìn đ)</span><span />
        </div>}
        {tasks.map((task) => <div key={task.id} className="grid grid-cols-[18px_minmax(0,1fr)_6.5rem_2.5rem] items-center gap-2 sm:grid-cols-[18px_minmax(0,1fr)_8.5rem_2.5rem]">
          <input type="checkbox" checked={task.done} className="size-[18px] accent-emerald-600"
            aria-label={`Đã xong ${task.title}`} onChange={(event) => onChangeTask(task.id, { done: event.target.checked })}/>
          <input aria-label="Tên đầu việc" value={task.title} maxLength={150} className={`${cell} font-semibold ${task.done ? "text-slate-500 line-through" : ""}`}
            onChange={(event) => onChangeTask(task.id, { title: event.target.value })}/>
          <input aria-label={`Chi phí dự kiến ${task.title}`} className={`${cell} text-right tabular-nums`} inputMode="decimal" placeholder="0" value={task.estimatedText}
            onChange={(event) => onChangeTask(task.id, { estimatedText: event.target.value })} onBlur={() => onFormatTask?.(task.id)}/>
          <button type="button" className={`${button} !size-10 !min-h-10 !p-0 text-slate-500 hover:!text-rose-600`} aria-label={`Xóa đầu việc ${task.title}`} onClick={() => onRemoveTask(task.id)}>×</button>
        </div>)}

        <div className="mt-1 grid grid-cols-[18px_minmax(0,1fr)_6.5rem_2.5rem] items-center gap-2 border-t border-dashed border-slate-200 pt-3 dark:border-slate-700 sm:grid-cols-[18px_minmax(0,1fr)_8.5rem_2.5rem]">
          <span aria-hidden="true" className="text-center text-slate-300 dark:text-slate-600">+</span>
          <input className={cell} aria-label="Thêm việc cần làm" placeholder="Thêm đầu việc…" value={newTask}
            maxLength={150} onChange={(event) => onNewTaskChange(event.target.value)} onKeyDown={enter} />
          <input className={`${cell} text-right tabular-nums`} aria-label="Chi phí đầu việc mới (nghìn đồng)" inputMode="decimal" placeholder="Chi phí"
            value={newAmount} onChange={(event) => onNewAmountChange(event.target.value)} onKeyDown={enter} />
          <button type="button" className={`${button} !size-10 !min-h-10 !p-0 !text-lg`} aria-label="Thêm đầu việc" disabled={!newTask.trim() || tasks.length >= 40} onClick={onAddTask}>+</button>
        </div>
        {newAmount.trim() && <MoneyEquivalent value={newAmount} className="text-right" />}

        {tasks.length > 0 && <dl className="grid gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs dark:bg-emerald-950/20">
          <div className="flex items-center justify-between gap-2"><dt className="font-semibold">Tổng mục tiêu (tự cộng)</dt><dd className="text-sm font-extrabold tabular-nums">{total}</dd></div>
          <div className="flex items-center justify-between gap-2"><dt>Đã chuẩn bị (các mục đã tick)</dt><dd className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{preparedTotal}</dd></div>
        </dl>}
      </div>}
    </section>
  );
}
