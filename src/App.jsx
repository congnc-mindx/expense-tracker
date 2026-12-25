import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "./firebase/client";
import { useTransactions } from "./hooks/useTransactions";
import useDebts from "./hooks/useDebts";
import { useCloudCollection } from "./firebase/useCloudCollection";
import { needsNetwork, WRITE_FAILED } from "./firebase/writes";
import useHashPage from "./hooks/useHashPage";
import useOnline from "./hooks/useOnline";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { ToastProvider, useToast } from "./components/common/ToastProvider";
import FinanceLayout from "./components/finance/FinanceLayout";
import TransactionModal from "./components/finance/TransactionModal";
import QuickTemplatesDialog from "./components/finance/QuickTemplatesDialog";
import OverviewPage from "./pages/OverviewPage";
import TransactionsWorkspace from "./components/finance/TransactionsWorkspace";
import BudgetPage from "./pages/BudgetPage";
import { localDate, monthRows, shiftMonth } from "./utils/finance";
import { resolveCategoryConfig, validateCategoryConfig } from "./utils/categoryConfig";
import { CategoryProvider } from "./context/CategoryContext";
import { socialLedgerTransactions } from "./utils/socialAccounting";
import { clampYear } from "./utils/dateLimits";
import { categoryIdsInBudgets } from "./utils/budgetEdits";
import { resolveMonthlyBudget } from "./utils/budgetInheritance";
import { ConfirmProvider, useConfirm } from "./components/common/ConfirmProvider";
import { recurringForMonth, recurringTransactionId, validateRecurringRule, recurringType } from "./utils/recurringExpenses";
import { useMindxIncome } from "./integrations/mindx/useMindxIncome";
import { mindxSalaryTransactions, legacyMindxReceiptsExcluded, replacedMindxEntries } from "./integrations/mindx/projection";
import { automaticRecurringExpenses } from "./utils/automaticLedger";
import { buildNotifications } from "./utils/notifications";
import { buildQuickItems, templateKey, validateTemplate } from "./utils/quickTemplates";
import { reviseRecurringRule } from "./utils/recurringRevision";
import { applyTheme, storedDark } from "./utils/theme";
import { formatMoney } from "./utils/money";
import { withPageTransition } from "./utils/viewTransition";
import PageSkeleton from "./components/common/PageSkeleton";
import { button } from "./components/finance/ui";

// Everyday pages ship in the first bundle; the rest is fetched once the browser is idle.
const LAZY = {
  summary: () => import("./pages/SummaryPage"), settings: () => import("./pages/SettingsPage"),
  social: () => import("./pages/SocialLedgerPage"), plans: () => import("./pages/PlansPage"),
  debts: () => import("./pages/DebtsPage"),
};
const SummaryPage = lazy(LAZY.summary);
const SettingsPage = lazy(LAZY.settings);
const SocialLedgerPage = lazy(LAZY.social);
const PlansPage = lazy(LAZY.plans);
const DebtsPage = lazy(LAZY.debts);
const PAGES = ["overview", "transactions", "budget", "summary", "plans", "social", "debts", "settings"];
const loadingCard = "rounded-2xl bg-white p-8 text-center text-slate-500 dark:bg-slate-900 dark:text-slate-400";
const warningBar = "mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200 sm:mb-5";

const stamp = () => Date.now();
function validBudget(budget) {
  return budget && Number.isSafeInteger(budget.total) && budget.total >= 0 && budget.categories &&
    typeof budget.categories === "object" && !Array.isArray(budget.categories) &&
    Object.values(budget.categories).every((value) => Number.isSafeInteger(value) && value >= 0);
}
function FinanceApp({ user, onSignOut, signingOut, logoutError }) {
  const confirm = useConfirm();
  const toast = useToast();
  const online = useOnline();
  const [page, setPage] = useHashPage(PAGES, "overview");
  const [transactionType, setTransactionType] = useState("expense");
  // Compatibility: dashboard shortcuts still navigate using old page IDs.
  function navigate(nextPage) {
    withPageTransition(() => {
      const entries = nextPage === "income" || nextPage === "expense";
      if (entries) setTransactionType(nextPage);
      setPage(entries ? "transactions" : nextPage);
    });
  }
  const [month, setMonth] = useState(() => localDate().slice(0, 7));
  const [today, setToday] = useState(localDate);
  useEffect(() => {
    const refresh = () => setToday((current) => {
      const latest = localDate();
      return current === latest ? current : latest;
    });
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = window.setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(interval);
    };
  }, []);
  const [modal, setModal] = useState(null);
  const [managingQuick, setManagingQuick] = useState(false);
  // A tapped alert opens that very debt or plan, not just its page.
  const [focusItem, setFocusItem] = useState(null);
  const clearFocus = useCallback(() => setFocusItem(null), []);
  useEffect(() => {
    // Back must never leave a form floating over a different page.
    const closeModal = () => { setModal(null); setManagingQuick(false); };
    const failed = (event) => toast(`Một thay đổi không lưu được lên máy chủ: ${event.detail?.code === "permission-denied" ? "không có quyền ghi" : "lỗi đồng bộ"}. Hãy kiểm tra lại.`, { tone: "error", duration: 9000 });
    window.addEventListener("popstate", closeModal);
    window.addEventListener(WRITE_FAILED, failed);
    return () => { window.removeEventListener("popstate", closeModal); window.removeEventListener(WRITE_FAILED, failed); };
  }, [toast]);
  useEffect(() => {
    const timer = window.setTimeout(() => Object.values(LAZY).forEach((load) => load().catch(() => {})), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  const [themeError, setThemeError] = useState("");
  const [summaryMode, setSummaryMode] = useState("month");
  const [summaryYear, setSummaryYear] = useState(() => new Date().getFullYear());
  const [socialAddSignal, setSocialAddSignal] = useState(0);
  const [debtAddSignal, setDebtAddSignal] = useState(0);
  const [planAddSignal, setPlanAddSignal] = useState(0);
  const [goalAddSignal, setGoalAddSignal] = useState(0);
  const [recurringBusy,setRecurringBusy]=useState(false);
  const [recurringError,setRecurringError]=useState("");
  const mindx = useMindxIncome();
  const preferences = useCloudCollection(user.uid, "preferences");
  const dark = preferences.rows.find((item) => item.id === "ui")?.dark ?? storedDark();
  useEffect(() => { applyTheme(dark); }, [dark]);
  const categoryConfig = useMemo(() => resolveCategoryConfig(preferences.rows.find((r) => r.id === "categories")), [preferences.rows]);
  const { transactions, saveTransaction, deleteTransaction, restoreTransaction, saveRecurringPayment, error, loading, ready, fromCache } = useTransactions(user.uid, categoryConfig);
  const recurringRules = useMemo(() => {
    const items = preferences.rows.find((row)=>row.id === "recurringExpenses")?.items;
    return Array.isArray(items) ? items : [];
  }, [preferences.rows]);
  const recurringPreview = useMemo(() => recurringForMonth(recurringRules, month, transactions)
    .filter((item) => !(item.type === "expense" && month <= today.slice(0, 7))),
    [recurringRules, month, transactions, today]);
  // Past revisions still label old months, so their categories count as used too.
  const recurringCategoryIds = useMemo(() => recurringRules.flatMap((rule) => [rule.category, ...(rule.history || []).map((item) => item.category)]), [recurringRules]);
  const socialStore = useCloudCollection(user.uid, "socialEntries");
  const plansStore = useCloudCollection(user.uid, "plans");
  const debtsStore = useDebts(user.uid);
  // A single read-only ledger feeds every financial summary. No duplicate
  // income/expense document is created for mindX projections or recurring costs.
  const mindxLedger = useMemo(() => mindxSalaryTransactions(mindx.rows, mindx.account?.uid,
    transactions, categoryConfig.income.find((c) => c.id === "mindx")?.id || "salary", today),
    [mindx.rows, mindx.account?.uid, transactions, categoryConfig, today]);
  const recurringAccrued = useMemo(() => automaticRecurringExpenses(recurringRules, transactions, today),
    [recurringRules, transactions, today]);
  const combinedTransactions = useMemo(() => [
    ...legacyMindxReceiptsExcluded(transactions, mindx.rows, mindx.account?.uid),
    ...socialLedgerTransactions(socialStore.rows), ...recurringAccrued, ...mindxLedger,
  ], [transactions, mindx.rows, mindx.account?.uid, socialStore.rows, recurringAccrued, mindxLedger]);
  async function saveCategories(data) {
    if (categoryConfig.recovered) throw new Error("Bộ danh mục trên máy chủ đang lỗi. Hãy khôi phục từ bản sao lưu trước khi sửa, nếu không danh mục riêng sẽ bị ghi đè.");
    if (preferences.loading || preferences.error || loading || budgetStore.loading || budgetStore.error) throw new Error(preferences.error || "Dữ liệu chưa tải xong.");
    const clean = validateCategoryConfig(data);
    const nextIds = new Set([...clean.expense, ...clean.income].map((item) => item.id));
    const usedIds = new Set([...transactions.map((tx) => tx.category), ...categoryIdsInBudgets(budgetStore.rows), ...recurringCategoryIds]);
    const missingUsed = [...usedIds].filter((id) => id && !nextIds.has(id));
    if (missingUsed.length) throw new Error("Không thể xóa danh mục đang có giao dịch hoặc hạn mức ngân sách. Hãy dùng Ẩn để bảo vệ lịch sử.");
    await preferences.save("categories", { ...clean, updatedAt: stamp() });
  }
  const budgetStore = useCloudCollection(user.uid, "budgets");
  const resolvedBudget = useMemo(() => resolveMonthlyBudget(budgetStore.rows, month), [budgetStore.rows, month]);
  const budget = resolvedBudget.budget;
  const budgetError = budgetStore.error || (!validBudget(budget) ? "Dữ liệu ngân sách tháng không hợp lệ." : "");
  const rows = useMemo(() => monthRows(combinedTransactions, month), [combinedTransactions, month]);
  // Listed so they can be checked or deleted, but never part of any total.
  const replacedEntries = useMemo(() => replacedMindxEntries(transactions, mindx.rows, mindx.account?.uid).map((tx) => ({ ...tx, replaced: true })), [transactions, mindx.rows, mindx.account?.uid]);
  const listRows = useMemo(() => [...rows, ...monthRows(replacedEntries, month), ...recurringPreview], [rows, replacedEntries, month, recurringPreview]);
  const allRows = useMemo(() => [...combinedTransactions, ...replacedEntries, ...recurringPreview], [combinedTransactions, replacedEntries, recurringPreview]);
  const savedQuick = preferences.rows.find((row) => row.id === "quickTemplates");
  const quickItems = useMemo(() => buildQuickItems({ saved: savedQuick, transactions, today, config: categoryConfig }),
    [savedQuick, transactions, today, categoryConfig]);
  // Alerts for the header bell: derived from data already loaded, never stored.
  // Budget alerts always refer to the CURRENT month, whatever month is being viewed.
  const notifications = useMemo(() => {
    const currentBudget = resolveMonthlyBudget(budgetStore.rows, today.slice(0, 7)).budget;
    const recurring = [shiftMonth(today.slice(0, 7), -1), today.slice(0, 7)].flatMap((key) => recurringForMonth(recurringRules, key, transactions));
    return buildNotifications({
      plans: plansStore.rows,
      debts: debtsStore.rows, today, recurring, transactions: combinedTransactions,
      budget: validBudget(currentBudget) ? currentBudget : null,
      categoryName: (id) => categoryConfig.expense.find((c) => c.id === id)?.name || id,
    });
  }, [debtsStore.rows, budgetStore.rows, combinedTransactions, categoryConfig, today, recurringRules, transactions, plansStore.rows]);
  function openNotification(item) {
    if (item.openId) setFocusItem({ page: item.page, id: item.openId });
    if (item.month) setMonth(item.month);
    navigate(item.page);
  }
  const usedCategoryIds = useMemo(() => [...new Set([...transactions.map((tx) => tx.category).filter(Boolean), ...categoryIdsInBudgets(budgetStore.rows), ...recurringCategoryIds])], [transactions, budgetStore.rows, recurringCategoryIds]);
  // A broken budget only concerns the budget page; the ledger itself stays usable.
  const readError = error || socialStore.error || preferences.error;
  const hasData = ready && socialStore.ready && preferences.ready;
  const waitingFirstSync = !online && fromCache && !transactions.length && !socialStore.rows.length && !preferences.rows.length;
  const busy = loading || budgetStore.loading || socialStore.loading || preferences.loading;
  async function toggleTheme() {
    setThemeError("");
    try { await preferences.save("ui", { dark: !dark, updatedAt: Date.now() }); }
    catch { setThemeError("Chưa đồng bộ được giao diện."); }
  }
  // Firestore transaction prevents two open tabs overwriting one another's schedules.
  async function persistRecurring(transform) {
    if (preferences.loading || preferences.error || recurringBusy) throw new Error(preferences.error || "Chưa thể lưu khoản định kỳ.");
    setRecurringBusy(true); setRecurringError("");
    try {
      const ref = doc(db, "users", user.uid, "preferences", "recurringExpenses");
      await needsNetwork(() => runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(ref);
        const current = snapshot.exists() && Array.isArray(snapshot.data()?.items) ? snapshot.data().items : [];
        const next = transform(current);
        transaction.set(ref, { items: next, updatedAt: Date.now() });
      }));
    } catch (reason) {
      setRecurringError(reason.message || "Không thể lưu khoản định kỳ.");
      throw reason;
    } finally { setRecurringBusy(false); }
  }
  const thisMonth = today.slice(0, 7);
  async function saveRecurringRule(fields, id) {
    const clean = validateRecurringRule(fields, categoryConfig);
    const timestamp = Date.now();
    const createdId = id || crypto.randomUUID();
    await persistRecurring((current) => {
      if (id && !current.some((item) => item.id === id && !item.archived)) throw new Error("Khoản lặp không còn tồn tại.");
      return id ? current.map((rule) => rule.id === id ? reviseRecurringRule(rule, clean, thisMonth) : rule)
        : [...current, { ...clean, id: createdId, createdAt: timestamp, updatedAt: timestamp }];
    });
  }
  async function deleteRecurringRule(rule) {
    if (!await confirm({ title: "Xóa lịch định kỳ?", message: `Ngừng lịch “${rule.title}” từ tháng này. Những tháng trước được giữ.`, confirmLabel: "Xóa lịch", destructive: true })) return;
    await persistRecurring((current) => current.map((item) => item.id === rule.id
      ? { ...reviseRecurringRule(item, { active: false }, thisMonth), archived: true } : item));
  }
  async function toggleRecurringRule(rule) {
    await persistRecurring((current) => current.map((item) => item.id === rule.id
      ? reviseRecurringRule(item, { active: !item.active }, thisMonth) : item));
  }
  async function markRecurringPaid(tx) {
    const rule = recurringRules.find((item) => item.id === tx.recurringId);
    if (!rule || !rule.active || tx.date > localDate() || recurringType(rule) !== tx.type) {
      throw new Error("Khoản thu/chi chưa đến hạn, đã dừng hoặc không còn hợp lệ.");
    }
    await saveRecurringPayment(tx, recurringTransactionId(rule.id, tx.recurringMonth));
  }
  async function saveBudget(next) {
    if (budgetStore.loading || budgetError) throw new Error(budgetError || "Ngân sách chưa tải xong.");
    if (!validBudget(next)) throw new Error("Ngân sách có giá trị không hợp lệ.");
    return budgetStore.save(month, { ...next, updatedAt: Date.now() });
  }
  async function saveEntry(draft, id) {
    const status = await saveTransaction(draft, id);
    const target = draft.date.slice(0, 7);
    const visible = target === month && (page === "overview" || (page === "transactions" && transactionType === draft.type));
    toast(`${status === "queued" ? "Đã lưu trên máy, sẽ đồng bộ khi có mạng" : id ? "Đã cập nhật" : "Đã lưu"}: ${draft.type === "income" ? "+" : "−"}${formatMoney(draft.amount)}`,
      visible ? {} : { action: { label: `Xem T${Number(target.slice(5))}/${target.slice(0, 4)}`, run: () => { setMonth(target); navigate(draft.type); } } });
  }
  /** One tap: the row is in the device cache at once, so confirm now and offer undo. */
  function recordQuick(item, date = today) {
    const id = crypto.randomUUID();
    saveTransaction({ type: item.type, amount: item.amount, category: item.category, note: item.title, date, status: "actual", source: "" }, undefined, id)
      .catch((reason) => toast(reason.message || "Chưa ghi được giao dịch.", { tone: "error" }));
    toast(`Đã ghi ${item.title}: ${item.type === "income" ? "+" : "−"}${formatMoney(item.amount)}`, { action: { label: "Hoàn tác",
      run: () => deleteTransaction(id).catch(() => toast("Chưa hoàn tác được.", { tone: "error" })) } });
  }
  async function saveQuick(next) {
    if (preferences.loading || preferences.error) throw new Error(preferences.error || "Dữ liệu chưa tải xong.");
    return preferences.save("quickTemplates", { ...next, updatedAt: stamp() });
  }
  async function addTemplate(data) {
    try {
      const clean = validateTemplate(data, categoryConfig);
      const items = Array.isArray(savedQuick?.items) ? savedQuick.items : [];
      if (!items.some((item) => templateKey(item) === templateKey(clean)))
        await saveQuick({ items: [...items, clean], hidden: savedQuick?.hidden || [] });
    } catch (reason) { toast(`Giao dịch đã lưu, nhưng chưa tạo được mẫu: ${reason.message}`, { tone: "error" }); }
  }
  async function deleteEntry(id) {
    const removed = await deleteTransaction(id);
    if (removed) toast(`Đã xóa ${formatMoney(removed.amount)}`, { action: { label: "Hoàn tác",
      run: () => restoreTransaction(removed).catch(() => toast("Chưa khôi phục được giao dịch.", { tone: "error" })) } });
  }
  return <CategoryProvider config={categoryConfig}><FinanceLayout notifications={notifications} onNotificationSelect={openNotification} page={page} onNavigate={navigate} month={month} onMonthChange={setMonth} dark={dark} onThemeChange={toggleTheme}
    summaryMode={summaryMode} summaryYear={summaryYear} onSummaryYearChange={(y)=>setSummaryYear(clampYear(y))}
    addLabel={page === "summary" && summaryMode === "twelve" ? "Lập mục tiêu" : page === "plans" ? "Tạo kế hoạch" : page === "transactions" && transactionType === "recurring" ? "Thêm định kỳ" : undefined}
    onAdd={() => page === "summary" && summaryMode === "twelve" ? setGoalAddSignal((n) => n + 1) : page === "plans" ? setPlanAddSignal((n) => n + 1) : page === "social" ? setSocialAddSignal((n) => n + 1) : page === "debts" ? setDebtAddSignal((n) => n + 1) : setModal({ type: page === "transactions" && transactionType !== "recurring" ? transactionType : "expense", recurring: page === "transactions" && transactionType === "recurring" })} onSignOut={onSignOut} signingOut={signingOut} logoutError={logoutError} user={user}>
    {themeError && <p role="alert" className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">{themeError}</p>}
    {!online && <p role="status" className={warningBar}><span>Đang ngoại tuyến. Bạn vẫn xem và thêm giao dịch được; dữ liệu sẽ đồng bộ khi có mạng.</span></p>}
    {categoryConfig.recovered && <p role="alert" className={warningBar}><span>Bộ danh mục đã lưu bị lỗi, đang tạm dùng danh mục mặc định.</span></p>}
    {(mindx.error || mindx.sessionLost) && page !== "settings" && <div role="alert" className={warningBar}>
      <span>{mindx.sessionLost ? "Phiên Salary Tracker đã hết: tổng thu đang thiếu lương mindX." : `${mindx.error} Tổng thu có thể thiếu lương mindX.`}</span>
      <button type="button" className={`${button} !min-h-9 !px-3 !text-xs`} onClick={() => navigate("settings")}>Kiểm tra kết nối</button></div>}
    {readError && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200"><span>{readError}</span>
      <button type="button" className={`${button} !min-h-9 !px-3 !text-xs`} onClick={() => window.location.reload()}>Tải lại</button></div>}
    {busy ? <div aria-busy="true"><PageSkeleton /></div> :
      readError && !hasData ? null : waitingFirstSync ? <div className={loadingCard}>Thiết bị này chưa có dữ liệu. Hãy kết nối Internet để tải lần đầu.</div> :
      <ErrorBoundary resetKey={page}><Suspense fallback={<PageSkeleton label="Đang mở trang…" />}>
        {page === "settings" && <SettingsPage user={user} dark={dark} onThemeChange={toggleTheme} categoryConfig={categoryConfig} onSaveCategories={saveCategories} usedCategoryIds={usedCategoryIds} mindx={mindx} transactions={transactions} />}
        {page === "social" && <SocialLedgerPage store={socialStore} addSignal={socialAddSignal} />}
        {page === "debts" && <DebtsPage store={debtsStore} today={today} month={month} addSignal={debtAddSignal} focusId={focusItem?.page === "debts" ? focusItem.id : null} onFocused={clearFocus} />}
        {page === "plans" && (plansStore.loading ? <PageSkeleton label="Đang tải kế hoạch…" /> : <PlansPage store={plansStore} addSignal={planAddSignal} focusId={focusItem?.page === "plans" ? focusItem.id : null} onFocused={clearFocus} />)}
        {page === "overview" && <OverviewPage rows={rows} allTransactions={combinedTransactions} month={month} today={today} onMonthChange={setMonth} budget={budget} onNavigate={navigate} quickItems={quickItems} onQuick={(item) => recordQuick(item)} onManageQuick={() => setManagingQuick(true)} />}
        {page === "transactions" && <TransactionsWorkspace type={transactionType} onTypeChange={setTransactionType} month={month} rows={listRows} allRows={allRows} recurringRules={recurringRules}
          recurringActions={{save:saveRecurringRule,remove:deleteRecurringRule,toggle:toggleRecurringRule,busy:recurringBusy,error:recurringError}}
          onCreateRecurring={(type) => setModal({ type, recurring: true })} onRecurringPayment={markRecurringPaid} onEdit={({ replaced: _replaced, ...transaction }) => setModal({ type: transaction.type, transaction })} onDelete={deleteEntry} onSocialNavigate={() => navigate("social")} />}
        {page === "budget" && (budgetError ? <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200">{budgetError}</p> : <BudgetPage key={month} budget={budget} sourceMonth={resolvedBudget.sourceMonth} inherited={resolvedBudget.inherited} rows={rows} onSave={saveBudget} />)}
        {page === "summary" && <SummaryPage transactions={combinedTransactions} userId={user.uid} month={month} budget={budget} today={today} mode={summaryMode} onModeChange={setSummaryMode} year={summaryYear} goalAddSignal={goalAddSignal} />}
      </Suspense></ErrorBoundary>}
    {modal && !busy && !waitingFirstSync && !(readError && !hasData) && <TransactionModal defaultType={modal.type} transaction={modal.transaction}
      recurringDefault={Boolean(modal.recurring)} onSave={saveEntry}
      onSaveRecurring={async (rule) => { await saveRecurringRule(rule); toast(`Đã tạo lịch định kỳ: ${rule.title}`); setPage("transactions"); setTransactionType("recurring"); }}
      quickItems={quickItems} onQuick={recordQuick} onManageQuick={() => { setModal(null); setManagingQuick(true); }} onSaveTemplate={addTemplate}
      onClose={() => setModal(null)} />}
    {managingQuick && !busy && <QuickTemplatesDialog items={quickItems} saved={savedQuick} onSave={saveQuick} onClose={() => setManagingQuick(false)} />}
  </FinanceLayout></CategoryProvider>;
}

export default function App(props) {
  return <ErrorBoundary><ToastProvider><ConfirmProvider><FinanceApp {...props} /></ConfirmProvider></ToastProvider></ErrorBoundary>;
}
