import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, browserLocalPersistence, setPersistence, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, onSnapshot } from "firebase/firestore";
import { mindxAuth, mindxConfigured, mindxDb } from "./client";
import { inMindxSyncWindow, validSalaryPeriod } from "./periods";

export function useMindxIncome() {
  const [account, setAccount] = useState(undefined);
  const [state, setState] = useState({ rows: [], loading: false, error: "" });
  useEffect(() => {
    if (!mindxAuth) { setAccount(null); return; }
    return onAuthStateChanged(mindxAuth, setAccount, () => setAccount(null));
  }, []);
  useEffect(() => {
    if (!account?.uid || !mindxDb) { setState({ rows: [], loading: false, error: "" }); return; }
    setState({ rows: [], loading: true, error: "" });
    return onSnapshot(collection(mindxDb, "users", account.uid, "incomeExports"),
      (snapshot) => setState({
        rows: snapshot.docs.map((d) => ({ ...d.data(), period: d.id })).filter(validSalaryPeriod).filter((row) => inMindxSyncWindow(row.period)).sort((a, b) => b.period.localeCompare(a.period)),
        loading: false, error: "",
      }),
      (reason) => setState({ rows: [], loading: false, error: reason?.code === "permission-denied" ? "Salary Tracker chưa cho phép tài khoản này đọc bảng tổng hợp lương." : "Không đọc được dữ liệu lương mindX." }),
    );
  }, [account?.uid]);
  const connect = useCallback(async (email, password) => {
    if (!mindxAuth) throw new Error("Chưa cấu hình Firebase Salary Tracker.");
    await setPersistence(mindxAuth, browserLocalPersistence);
    try {
      await signInWithEmailAndPassword(mindxAuth, email.trim(), password);
    } catch (reason) {
      if (["auth/api-key-not-valid", "auth/invalid-api-key"].includes(reason?.code)) {
        throw new Error("Firebase API key của Salary Tracker không hợp lệ trên bản deploy. Kiểm tra 4 biến VITE_MINDX_FIREBASE_* trong GitHub Actions (lấy từ Firebase Web config của Salary Tracker), rồi build/deploy lại.");
      }
      if (reason?.code === "auth/unauthorized-domain") {
        throw new Error("Tên miền GitHub Pages chưa được cho phép trong Firebase Authentication của Salary Tracker.");
      }
      if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(reason?.code)) {
        throw new Error("Thông tin đăng nhập Salary Tracker chưa đúng hoặc tài khoản chưa được bật Email/Password.");
      }
      throw reason;
    }
  }, []);
  const disconnect = useCallback(() => mindxAuth ? signOut(mindxAuth) : Promise.resolve(), []);
  return { ...state, account: account || null, checkingAuth: account === undefined,
    configured: mindxConfigured, connect, disconnect };
}
