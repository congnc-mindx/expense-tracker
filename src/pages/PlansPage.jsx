import useIncrementalList from "../components/common/useIncrementalList";
import PlanFilters from "../components/plans/PlanFilters";
import FinanceCards from "../components/finance/FinanceCards";
import { PLAN_HORIZONS, filterPlansByHorizon, planHorizon } from "../utils/planHorizon";
import { filterPlansByPeriod } from "../utils/planPeriods";
import { localDate } from "../utils/finance";
import LoadMoreButton from "../components/common/LoadMoreButton";
import { useEffect, useMemo, useRef, useState } from "react";
import { panel, button, primary, muted } from "../components/finance/ui";
import { useConfirm } from "../components/common/ConfirmProvider";
import { formatMoney } from "../utils/money";
import { useToast } from "../components/common/ToastProvider";
import { filteredPlans, planCategory, planDocument, planProgress, planSavingsPatch, planStatus, planUsesFund, planSummary, planTasksProgress } from "../utils/plans";
import PlanDialog from "../components/plans/PlanDialog";
import CelebrationDialog from "../components/plans/CelebrationDialog";
import PlanDetailsDialog from "../components/plans/PlanDetailsDialog";
import ScheduleLine from "../components/plans/ScheduleLine";

function PlanCard({ plan, busy, onView, onEdit, onToggleCompleted, onToggleTask }) {
  const progress = planProgress(plan);
  const tasks = planTasksProgress(plan);
  const completed = planStatus(plan) === "completed";
  const category = planCategory(plan.category);
  const ready = !completed && progress.remaining === 0;
  return <article className={`${panel} flex min-w-0 flex-col gap-3.5 ${completed ? "opacity-80" : ""}`}>
    <button type="button" className="flex min-w-0 items-start gap-3 text-left focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-600" onClick={() => onView(plan)}>
      <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl text-xl ${completed ? "bg-emerald-700 text-white" : "bg-[#eef6ef] text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"}`}>{completed ? "✓" : category.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">{category.label}
          {ready && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">Đủ tiền</span>}
        </span>
        <span className={`mt-0.5 block break-words text-base font-extrabold leading-snug sm:text-lg ${completed ? "line-through decoration-slate-400" : ""}`}>{plan.title}</span>
      </span>
    </button>

    <div className="grid gap-2">
      <div className="flex items-end justify-between gap-2">
        <p className="min-w-0 text-sm tabular-nums"><strong className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">{formatMoney(progress.prepared)}</strong>
          <span className="text-slate-500 dark:text-slate-400"> / {formatMoney(plan.targetAmount)}</span></p>
        <span className="shrink-0 text-sm font-extrabold tabular-nums">{progress.percentage}%</span>
      </div>
      <div role="progressbar" aria-label={`Tiến độ chuẩn bị tiền cho ${plan.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.width} className="h-2.5 overflow-hidden rounded-full bg-[#e5efe7] dark:bg-slate-800">
        <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${progress.width}%` }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <ScheduleLine plan={plan} />
        {!completed && progress.remaining > 0 && <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">Còn thiếu {formatMoney(progress.remaining)}</span>}
        {!completed && planUsesFund(plan) && <button type="button" disabled={busy} className="min-h-9 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400" onClick={() => onView(plan)}>+ Để dành</button>}
      </div>
    </div>

    {plan.tasks?.length > 0 && <div className="grid gap-1.5 border-t border-[#edf2ee] pt-3 dark:border-slate-800">
      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Việc cần làm · {tasks.done}/{tasks.total}</p>
      {plan.tasks.slice(0, 3).map((task) => <label key={task.id} className="flex min-h-9 min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-sm">
        <input type="checkbox" checked={Boolean(task.done)} disabled={busy || completed} onChange={(event) => onToggleTask(plan, task.id, event.target.checked)} className="size-[18px] shrink-0 accent-emerald-600" />
        <span className={`min-w-0 flex-1 truncate ${task.done ? "text-slate-500 line-through" : ""}`}>{task.title}</span>
        {Number(task.estimatedAmount) > 0 && <span className={`shrink-0 text-xs tabular-nums ${task.done ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"}`}>{formatMoney(Number(task.estimatedAmount))}</span>}
      </label>)}
      {plan.tasks.length > 3 && <button type="button" className="text-left text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400" onClick={() => onView(plan)}>+{plan.tasks.length - 3} việc khác</button>}
    </div>}

    <div className="mt-auto grid grid-cols-[1fr_auto_auto] gap-2 border-t border-[#edf2ee] pt-3 dark:border-slate-800">
      <button type="button" disabled={busy} onClick={() => onToggleCompleted(plan, !completed)}
        className={`${completed ? button : ready ? primary : button} !min-h-10 !px-3 ${!completed && !ready ? "!text-emerald-700 dark:!text-emerald-400" : ""}`}>
        {completed ? "↺ Mở lại" : "✓ Hoàn thành"}
      </button>
      <button type="button" disabled={busy} className={`${button} !min-h-10 !px-3`} onClick={() => onEdit(plan)}>Sửa</button>
      <button type="button" className={`${button} !min-h-10 !px-3`} onClick={() => onView(plan)}>Xem chi tiết</button>
    </div>
  </article>;
}

export default function PlansPage({ store, addSignal = 0, focusId = null, onFocused }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [filter, setFilter] = useState("active");
  const [horizon, setHorizon] = useState("short");
  const [query, setQuery] = useState("");
  const [periodScope, setPeriodScope] = useState("all");
  const [periodMonth, setPeriodMonth] = useState(() => localDate().slice(0, 7));
  const [periodYear, setPeriodYear] = useState(() => Number(localDate().slice(0, 4)));
  const [editing, setEditing] = useState(undefined);
  const [viewingId, setViewingId] = useState(null);
  const lastSignal = useRef(addSignal);
  useEffect(() => {
    if (addSignal !== lastSignal.current) { lastSignal.current = addSignal; setViewingId(null); setEditing(null); }
  }, [addSignal]);
  useEffect(() => {
    if (!focusId) return;
    setEditing(undefined); setViewingId(focusId); onFocused?.();
  }, [focusId, onFocused]);
  const [celebration, setCelebration] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const periodPlans = useMemo(() => filterPlansByPeriod(store.rows, {
    scope: periodScope, month: periodMonth, year: periodYear,
  }), [store.rows, periodScope, periodMonth, periodYear]);
  // Tab badges follow the status filter, so "Ngắn hạn 3" means 3 cards will show.
  const horizonCounts = useMemo(() => Object.fromEntries(PLAN_HORIZONS.map(({ value }) => [value,
    filterPlansByHorizon(periodPlans, value).filter((plan) => filter === "all" || planStatus(plan) === filter).length])), [periodPlans, filter]);
  const horizonPlans = useMemo(() => filterPlansByHorizon(periodPlans, horizon), [periodPlans, horizon]);
  const horizonLabel = PLAN_HORIZONS.find((item) => item.value === horizon).label.toLowerCase();
  const plans = useMemo(() => filteredPlans(horizonPlans, { filter, query }), [horizonPlans, filter, query]);
  const paging = useIncrementalList(plans, [filter, horizon, query, periodScope, periodMonth, periodYear], 10);
  const summary = useMemo(() => planSummary(horizonPlans), [horizonPlans]);
  const viewingPlan = store.rows.find((item) => item.id === viewingId);
  const filtersActive = query.trim() || filter !== "active" || periodScope !== "all";

  function resetFilters() { setQuery(""); setFilter("active"); setPeriodScope("all"); }

  /** After saving, make sure the plan is visible instead of silently vanishing behind a tab or filter. */
  function reveal(doc) {
    setHorizon(doc.horizon);
    if (filter !== "all" && filter !== doc.status) setFilter(doc.status);
    const hiddenByPeriod = filterPlansByPeriod([doc], { scope: periodScope, month: periodMonth, year: periodYear }).length === 0;
    const hiddenByQuery = query.trim() && filteredPlans([doc], { filter: "all", query }).length === 0;
    setNotice(hiddenByPeriod || hiddenByQuery ? `Đã lưu “${doc.title}”, nhưng kế hoạch đang bị ẩn bởi bộ lọc hiện tại.` : "");
  }

  async function savePlan(next, id) {
    if (store.loading || store.error) throw new Error(store.error || "Kế hoạch chưa tải xong.");
    const original = id ? store.rows.find((item) => item.id === id) : null;
    if (id && !original) throw new Error("Kế hoạch không còn tồn tại.");
    const doc = planDocument(next, original);
    await store.save(id || crypto.randomUUID(), doc);
    setError("");
    toast(id ? "Đã cập nhật kế hoạch" : `Đã tạo kế hoạch: ${doc.title}`);
    reveal(doc);
  }

  /** Every quick action writes a fully validated document (see planDocument). */
  async function persist(plan, patch, failure) {
    if (busyId) return false;
    setBusyId(plan.id); setError(""); setNotice("");
    try {
      const { id: documentId } = plan;
      await store.save(documentId, planDocument(patch, plan));
      return true;
    } catch (reason) { setError(reason?.message || failure); return false; }
    finally { setBusyId(null); }
  }

  async function toggleCompleted(plan, checked) {
    if (busyId) return;
    if (checked) {
      const progress = planProgress(plan);
      const tasks = planTasksProgress(plan);
      const missing = [progress.remaining > 0 && `còn thiếu ${formatMoney(progress.remaining)}`, tasks.done < tasks.total && `${tasks.total - tasks.done} việc chưa xong`].filter(Boolean);
      if (missing.length && !await confirm({ title: "Đánh dấu hoàn thành?", message: `“${plan.title}” ${missing.join(" và ")}. Vẫn đánh dấu là đã hoàn thành?`, confirmLabel: "Vẫn hoàn thành" })) return;
    }
    const saved = await persist(plan, { status: checked ? "completed" : "active" }, "Chưa cập nhật được kế hoạch.");
    if (!saved) return;
    if (checked) setCelebration({ id: plan.id, title: plan.title });
  }

  async function toggleTask(plan, taskId, checked) {
    await persist(plan, { tasks: plan.tasks.map((task) => task.id === taskId ? { ...task, done: checked } : task) }, "Chưa lưu được đầu việc.");
  }

  async function changeSavings(plan, delta) {
    let patch;
    try { patch = planSavingsPatch(plan, delta); } catch (reason) { setError(reason.message); return false; }
    const saved = await persist(plan, patch, "Chưa lưu được số tiền để dành.");
    if (saved) toast(`${delta > 0 ? "Đã để dành thêm" : "Đã rút"} ${formatMoney(Math.abs(delta))}, tổng ${formatMoney(patch.savedAmount)}`);
    return saved;
  }

  async function moveHorizon(plan) {
    const next = planHorizon(plan) === "long" ? "short" : "long";
    if (await persist(plan, { horizon: next }, "Chưa chuyển được kế hoạch.")) setHorizon(next);
  }

  async function removePlan(plan) {
    if (busyId || !await confirm({ title: "Xóa kế hoạch?", message: `Xóa “${plan.title}” và các đầu việc?`, confirmLabel: "Xóa kế hoạch", destructive: true })) return;
    setBusyId(plan.id); setError("");
    const { id, ...data } = plan;
    try {
      await store.remove(plan.id); setViewingId(null);
      toast(`Đã xóa kế hoạch: ${plan.title}`, { action: { label: "Hoàn tác",
        run: () => store.save(id, data).catch(() => toast("Chưa khôi phục được kế hoạch.", { tone: "error" })) } });
    }
    catch (reason) { setError(reason?.message || "Chưa xóa được kế hoạch."); }
    finally { setBusyId(null); }
  }

  return <div className="grid min-w-0 gap-3 sm:gap-5">
    {(error || store.error) && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error || store.error}</p>}
    {notice && <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
      <span>{notice}</span><button type="button" className="shrink-0 font-bold underline" onClick={() => { resetFilters(); setNotice(""); }}>Bỏ lọc</button></p>}
    <div role="tablist" aria-label="Loại kế hoạch" className="flex min-w-0 w-full gap-2 sm:w-auto">
      {PLAN_HORIZONS.map(({ value, label, description }) => {
        const selected = horizon === value;
        return <button key={value} id={`plan-tab-${value}`} type="button" role="tab" aria-selected={selected} aria-controls="plan-panel" title={description}
          onClick={() => setHorizon(value)} className={`${selected ? primary : button} flex-1 sm:min-w-36 sm:flex-none`}>
          {label}
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${selected ? "bg-white/25 text-white" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"}`}>{horizonCounts[value]}</span>
        </button>;
      })}
    </div>
    <div id="plan-panel" role="tabpanel" aria-labelledby={`plan-tab-${horizon}`} className="grid min-w-0 gap-3 sm:gap-5">
      <FinanceCards compact items={[
        { label: "Kế hoạch đã hoàn thành", value: `${summary.completedCount}/${summary.activeCount + summary.completedCount}`, color: "green", symbol: "✓" },
        { label: "Cần chuẩn bị", value: summary.target, color: "blue", symbol: "◎" },
        { label: "Tổng chi phí đã chuẩn bị", value: summary.prepared, color: "green", symbol: "↗" },
        { label: "Còn thiếu", value: summary.remaining, color: "amber", symbol: "◔" },
      ]} />
      <PlanFilters
        query={query} onQueryChange={setQuery}
        status={filter} onStatusChange={setFilter}
        periodScope={periodScope} onPeriodScopeChange={setPeriodScope}
        periodMonth={periodMonth} onPeriodMonthChange={setPeriodMonth}
        periodYear={periodYear} onPeriodYearChange={setPeriodYear}
        resultCount={plans.length}
      />
      {store.rows.length === 0 ? <section className={`${panel} grid justify-items-center gap-3 py-12 text-center`}>
        <span className="grid size-16 place-items-center rounded-2xl bg-emerald-50 text-3xl text-emerald-700 dark:bg-emerald-950/40">✦</span>
        <h2 className="text-lg font-extrabold">Một kế hoạch bắt đầu từ hôm nay</h2>
        <p className={`max-w-md ${muted}`}>Tạo mục tiêu đầu tiên, ước tính số tiền và ngày muốn hoàn thành. Bạn có thể chia mục tiêu thành những đầu việc nhỏ.</p>
        <button type="button" className={primary} onClick={() => setEditing(null)}>+ Tạo kế hoạch đầu tiên</button>
      </section> : plans.length === 0 ? <section className={`${panel} grid justify-items-center gap-3 py-10 text-center`}>
        <h2 className="text-base font-extrabold">{filtersActive ? "Không có kế hoạch phù hợp với bộ lọc" : `Chưa có kế hoạch ${horizonLabel} đang thực hiện`}</h2>
        {filtersActive && <p className={muted}>Thử bỏ lọc để xem toàn bộ kế hoạch {horizonLabel}.</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {filtersActive && <button type="button" className={button} onClick={resetFilters}>Bỏ lọc</button>}
          <button type="button" className={primary} onClick={() => setEditing(null)}>+ Tạo kế hoạch {horizonLabel}</button>
        </div>
      </section> :
        <div className="grid min-w-0 items-stretch gap-3 sm:gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {paging.visible.map((plan) => <PlanCard key={plan.id} plan={plan} busy={busyId !== null}
            onView={(item) => setViewingId(item.id)} onEdit={setEditing}
            onToggleCompleted={toggleCompleted} onToggleTask={toggleTask} />)}
        </div>}
    </div>
    <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="kế hoạch" />
    <p className={`text-xs ${muted}`}>Các kế hoạch và tiền đã chuẩn bị là số liệu theo dõi riêng; chỉ giao dịch thật trong Thu nhập/Chi tiêu mới ảnh hưởng đến báo cáo tài chính.</p>
    {viewingPlan && <PlanDetailsDialog plan={viewingPlan} busy={busyId !== null} onClose={() => setViewingId(null)} onEdit={(p) => { setViewingId(null); setEditing(p); }}
      onToggleTask={toggleTask} onToggleCompleted={toggleCompleted} onMoveHorizon={moveHorizon} onChangeSavings={changeSavings} error={error} onRemove={removePlan} />}
    {editing !== undefined && <PlanDialog plan={editing} horizon={horizon} onSave={savePlan} onClose={() => setEditing(undefined)} />}
    {celebration && <CelebrationDialog plan={celebration} onClose={() => setCelebration(null)} />}
  </div>;
}
