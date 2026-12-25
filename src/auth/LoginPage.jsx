import { useState } from "react";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "../firebase/client";
import BrandMark from "../components/common/BrandMark";
import { input, primary } from "../components/finance/ui";

const authErrors = {
  "auth/invalid-credential": "Email hoặc mật khẩu chưa chính xác.",
  "auth/wrong-password": "Email hoặc mật khẩu chưa chính xác.",
  "auth/user-not-found": "Không tìm thấy tài khoản này.",
  "auth/invalid-email": "Email không đúng định dạng.",
  "auth/too-many-requests": "Có quá nhiều lần thử. Vui lòng thử lại sau.",
  "auth/network-request-failed": "Không có kết nối mạng. Hãy kiểm tra Internet rồi thử lại.",
  "auth/user-disabled": "Tài khoản đã bị vô hiệu hóa.",
  "auth/operation-not-allowed": "Chưa bật Email/Password trong Firebase Authentication.",
  "auth/unauthorized-domain": "Tên miền hiện tại chưa được cấp phép trong Firebase Authentication.",
  "auth/invalid-api-key": "Cấu hình Firebase chưa đúng. Kiểm tra file .env.",
  "auth/missing-email": "Vui lòng nhập email để tiếp tục.",
};
const friendlyError = (error) => authErrors[error?.code] || "Có lỗi khi kết nối tài khoản. Vui lòng thử lại.";

export default function LoginPage({ configError = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!auth || busy || resetBusy || configError) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
    } catch (reason) {
      setError(friendlyError(reason));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!auth || busy || resetBusy || configError) return;
    if (!email.trim()) {
      setError("Hãy nhập email của bạn trước khi chọn Quên mật khẩu.");
      return;
    }
    setResetBusy(true);
    setError("");
    setNotice("");
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice("Nếu email có tài khoản hợp lệ, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.");
    } catch (reason) {
      setError(friendlyError(reason));
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-5 py-10 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3"><BrandMark className="size-11 !rounded-xl" /><p className="text-xl font-extrabold tracking-tight">zWhisFlow</p></div>
        <h1 className="mt-10 text-3xl font-extrabold leading-10 tracking-tight">Đăng nhập</h1>
        <p className="mb-7 mt-1 text-[15px] leading-6 text-slate-600 dark:text-slate-300">Sổ thu chi, kế hoạch và sổ mừng của bạn.</p>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-semibold">Địa chỉ email
            <input type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="email@example.com" className={`${input} !min-h-12`} />
          </label>
          <label className="grid gap-2 text-sm font-semibold">Mật khẩu
            <span className="relative block"><input type={showPassword ? "text" : "password"} autoComplete="current-password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Nhập mật khẩu" className={`${input} !min-h-12 !pr-16`} />
              <button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-4 text-sm font-semibold text-emerald-700 dark:text-emerald-400">{showPassword ? "Ẩn" : "Hiện"}</button>
            </span>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />Ghi nhớ đăng nhập</label>
            <button type="button" disabled={busy || resetBusy || Boolean(configError)} onClick={resetPassword} className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400 disabled:opacity-50">{resetBusy ? "Đang gửi…" : "Quên mật khẩu?"}</button>
          </div>
          {(configError || error) && <p role="alert" className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">{configError || error}</p>}
          {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{notice}</p>}
          <button type="submit" disabled={busy || resetBusy || Boolean(configError)} className={`${primary} mt-1 !min-h-12 w-full !text-base`}>{busy ? "Đang xác thực…" : "Đăng nhập"}</button>
        </form>
        <p className="mt-8 border-t border-slate-200 pt-4 text-[13px] leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">Chỉ tài khoản được cấp sẵn mới đăng nhập được.</p>
      </div>
    </main>
  );
}
