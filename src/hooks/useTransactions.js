import { doc, runTransaction } from "firebase/firestore";
import { needsNetwork } from "../firebase/writes";
import { db } from "../firebase/client";
import { useCloudCollection } from "../firebase/useCloudCollection";
import { defaultCategoryConfig } from "../utils/categoryConfig.js";
import { validDate } from "../utils/finance";

export function validateTransaction(tx, config = defaultCategoryConfig()) {
  const categories = tx.type === "expense" ? config.expense : tx.type === "income" ? config.income : [];
  const amount = Number(tx.amount);
  if (!Number.isSafeInteger(amount) || amount <= 0 || !validDate(tx.date) || !categories.some((c) => c.id === tx.category))
    throw new Error("Giao dịch không hợp lệ. Kiểm tra số tiền, ngày và danh mục.");
  if (!["actual", "planned"].includes(tx.status)) throw new Error("Trạng thái không hợp lệ.");
  return { type: tx.type, amount, date: tx.date, category: tx.category, status: tx.status,
    note: String(tx.note || "").trim().slice(0, 500), source: String(tx.source || "").trim().slice(0, 100) };
}
export function useTransactions(uid, config) {
  const store = useCloudCollection(uid, "transactions");
  const transactions = store.rows;
  async function saveTransaction(draft, id, newId) {
    const clean = validateTransaction(draft, config);
    if (store.loading || store.error) throw new Error(store.error || "Dữ liệu chưa tải xong.");
    if (id && !transactions.some((tx) => tx.id === id)) throw new Error("Giao dịch không tồn tại hoặc đã bị xóa.");
    const existing = id ? transactions.find((tx) => tx.id === id) : null;
    return store.save(id || newId || crypto.randomUUID(), { ...clean,
      ...(existing?.recurringId ? {recurringId:existing.recurringId,recurringMonth:existing.recurringMonth} : {}),
      // Dropping these on edit would count a mindX salary twice (see legacyMindxReceiptsExcluded).
      ...(existing?.mindxPeriod ? {mindxPeriod:existing.mindxPeriod,mindxSourceUid:existing.mindxSourceUid || ""} : {}),
      createdAt: existing?.createdAt || Date.now(), updatedAt: Date.now() });
  }
  async function saveRecurringPayment(tx, id) {
    if (store.loading || store.error) throw new Error(store.error || "Giao dịch chưa tải xong.");
    if (transactions.some(item=>item.id===id)) throw new Error("Khoản này đã được ghi nhận trong tháng.");
    const clean=validateTransaction({type:tx.type,date:tx.date,category:tx.category,amount:tx.amount,status:"actual",note:tx.note,source:""},config);
    // Atomic create: even two browser tabs cannot record the same installment twice.
    await needsNetwork(() => runTransaction(db, async (transaction) => {
      const ref=doc(db,"users",uid,"transactions",id);
      const existing=await transaction.get(ref);
      if(existing.exists()) throw new Error("Khoản này đã được ghi nhận trong tháng.");
      transaction.set(ref,{...clean,recurringId:tx.recurringId,recurringMonth:tx.recurringMonth,createdAt:Date.now(),updatedAt:Date.now()});
    }));
  }
  async function deleteTransaction(id) {
    if (store.loading || store.error) throw new Error(store.error || "Dữ liệu chưa tải xong.");
    const row = transactions.find((tx) => tx.id === id);
    await store.remove(id);
    return row;
  }
  /** Undo of a delete: writes the exact document back under its original id. */
  async function restoreTransaction(row) {
    const { id, ...data } = row;
    return store.save(id, data);
  }
  return { transactions, saveTransaction, deleteTransaction, restoreTransaction, saveRecurringPayment, error: store.error, loading: store.loading, ready: store.ready, fromCache: store.fromCache };
}
