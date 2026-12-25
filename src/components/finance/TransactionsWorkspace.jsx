import TransactionsPage from "../../pages/TransactionsPage";
import Segmented from "../common/Segmented";
import RecurringManager from "../recurring/RecurringManager";

/** One destination for both income and expense, using the existing ledger CRUD. */
export default function TransactionsWorkspace({ type, onTypeChange, month, rows, allRows, onEdit, onDelete, onSocialNavigate, recurringRules = [], recurringActions, onRecurringPayment, onCreateRecurring }) {
  return (
    <div className="grid min-w-0 gap-3 sm:gap-6">
      <Segmented tabs label="Chọn loại giao dịch" idPrefix="transaction-tab" controls="transaction-panel" value={type} onChange={onTypeChange} className="w-full sm:w-96"
        options={[{ value: "expense", label: "Khoản chi" }, { value: "income", label: "Khoản thu" }, { value: "recurring", label: "Định kỳ" }]} />
      <div id="transaction-panel" role="tabpanel" aria-labelledby={`transaction-tab-${type}`} className="min-w-0">
        {type === "recurring" ? <RecurringManager month={month} rules={recurringRules} onSave={recurringActions.save}
          onRemove={recurringActions.remove} onToggle={recurringActions.toggle} onCreate={onCreateRecurring}
          busy={recurringActions.busy} error={recurringActions.error} />
          : <div className="grid gap-4">
            <TransactionsPage key={`${type}:${month}`} type={type} rows={rows} allRows={allRows} onEdit={onEdit}
              onDelete={onDelete} onSocialNavigate={onSocialNavigate} onRecurringPayment={onRecurringPayment} />
          </div>}
      </div>
    </div>
  );
}
