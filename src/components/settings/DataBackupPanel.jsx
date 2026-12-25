import NavIcon from "../finance/NavIcon";
import { useRef, useState } from "react";
import { button, muted, primary } from "../finance/ui";
import { localDate } from "../../utils/finance";
import { exportBackup, downloadJson } from "../../firebase/backup";
import { validateBackup, prepareRestore, applyRestore } from "../../firebase/restoreBackup";
import { useConfirm } from "../common/ConfirmProvider";
import SmartSelect from "../common/SmartSelect";

const exportYears = (now = new Date().getFullYear()) =>
  Array.from({ length: 5 }, (_, i) => now - i).filter((year) => year >= 2023);

const card = "flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6";

function BackupIcon({ type }) {
  const common = { width: 30, height: 30, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (type === "excel") return <svg {...common} className="text-emerald-600 dark:text-emerald-400"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8M11 11v8"/></svg>;
  if (type === "json") return <svg {...common} className="text-blue-600 dark:text-blue-400"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.65 4.03 3 9 3s9-1.35 9-3V5M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/></svg>;
  return <svg {...common} className="text-violet-600 dark:text-violet-400"><path d="M12 16V3m0 0-5 5m5-5 5 5M4 15v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>;
}

export default function DataBackupPanel({ user, mindx }) {
  const confirm = useConfirm();
  const uploadRef = useRef(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [preview, setPreview] = useState(null);
  const [restoreFile, setRestoreFile] = useState("");
  const [overwrite, setOverwrite] = useState(false);
  const years = exportYears();

  async function backup(asExcel) {
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const data = await exportBackup(user.uid);
      if (asExcel) {
        const { downloadAnnualWorkbook } = await import("../../utils/annualExcel");
        downloadAnnualWorkbook(data, year, mindx?.rows || [], mindx?.account?.uid || "");
        setMessage(`Đã xuất Excel năm ${year}.`);
      } else {
        downloadJson(data, `zwhisflow-${localDate()}.json`);
        setMessage("Đã tải bản sao lưu JSON.");
      }
    } catch (reason) { setError(reason?.message || "Không thể xuất dữ liệu."); }
    finally { setBusy(false); }
  }

  async function selectRestoreFile(event) {
    const file = event.target.files?.[0];
    setPreview(null); setRestoreFile(""); setMessage(""); setError(""); setOverwrite(false);
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setError("Tệp vượt 20 MB. Hãy chọn một bản sao lưu nhỏ hơn.");
      event.target.value = ""; return;
    }
    setBusy(true);
    try {
      const data = JSON.parse(await file.text());
      const valid = validateBackup(data);
      const result = await prepareRestore(user.uid, valid);
      setPreview(result);
      setRestoreFile(file.name);
    } catch (reason) { setError(reason?.message || "Không thể đọc file JSON."); }
    finally { setBusy(false); event.target.value = ""; }
  }

  async function restore() {
    if (!preview || busy) return;
    const count = overwrite ? preview.validated.count : preview.additions;
    if (count === 0) { setMessage("Không có bản ghi mới cần khôi phục."); return; }
    const accepted = await confirm({
      title: overwrite ? "Ghi đè dữ liệu trùng?" : "Khôi phục dữ liệu?",
      message: `Sẽ ghi ${count} bản ghi. Không xóa dữ liệu khác.`,
      confirmLabel: "Khôi phục", destructive: overwrite,
    });
    if (!accepted) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const prior = await exportBackup(user.uid);
      downloadJson(prior, `zwhisflow-before-restore-${localDate()}.json`);
      const refreshed = await prepareRestore(user.uid, preview.validated);
      const result = await applyRestore(user.uid, refreshed, overwrite);
      setMessage(`Đã khôi phục ${result.written} bản ghi. Giữ nguyên ${result.skipped} bản ghi trùng.`);
      setPreview(null); setOverwrite(false); setRestoreFile("");
    } catch (reason) { setError(reason?.message || "Khôi phục chưa thành công. Hãy kiểm tra lại dữ liệu."); }
    finally { setBusy(false); }
  }

  return <div className="grid min-w-0 gap-4">
    <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-3">
      <section className={card}>
        <BackupIcon type="excel" />
        <h2 className="mt-5 text-lg font-extrabold tracking-tight">Xuất Excel theo năm</h2>
        <p className={`mt-2 leading-relaxed ${muted}`}>Báo cáo tổng hợp, thu chi, ngân sách, kế hoạch, Sổ mừng và Sổ nợ. Tối đa 5 năm gần nhất.</p>
        <div className="mt-auto grid gap-3 pt-6">
          <div className="grid gap-1.5 text-sm font-semibold">
            <span>Năm dữ liệu</span>
            <SmartSelect label="Năm xuất Excel" value={String(year)} onChange={(value) => setYear(Number(value))}
              options={years.map((value) => ({ value: String(value), label: `Năm ${value}` }))} showIndicator disabled={busy} />
          </div>
          <button type="button" className={`${primary} w-full`} disabled={busy} onClick={() => backup(true)}>
            <NavIcon name="download" size={18} /> Tải Excel
          </button>
        </div>
      </section>

      <section className={card}>
        <BackupIcon type="json" />
        <h2 className="mt-5 text-lg font-extrabold tracking-tight">Sao lưu toàn bộ JSON</h2>
        <p className={`mt-2 leading-relaxed ${muted}`}>Lưu trữ toàn bộ bản ghi gốc, không giới hạn theo năm. Dùng để đối chiếu và khôi phục về sau.</p>
        <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">File chứa dữ liệu tài chính cá nhân. Hãy lưu ở nơi riêng tư.</p>
        <div className="mt-auto pt-6">
          <button type="button" className={`${button} w-full`} disabled={busy} onClick={() => backup(false)}>
            <NavIcon name="download" size={18} /> Tải bản sao lưu
          </button>
        </div>
      </section>

      <section className={card}>
        <BackupIcon type="restore" />
        <h2 className="mt-5 text-lg font-extrabold tracking-tight">Khôi phục từ JSON</h2>
        <p className={`mt-2 leading-relaxed ${muted}`}>Chọn file, xem trước dữ liệu trùng và xác nhận. Mặc định chỉ bổ sung bản ghi còn thiếu.</p>
        <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">Tự tải bản sao lưu hiện tại trước khi khôi phục; không xóa bản ghi ngoài file.</p>
        <input ref={uploadRef} className="sr-only" type="file" accept=".json,application/json"
          aria-label="Chọn file JSON sao lưu" disabled={busy} onChange={selectRestoreFile} />
        {preview && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/20">
          <p className="break-all font-bold">{restoreFile}</p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {preview.additions} bản ghi mới, {preview.conflicts} bản ghi đã tồn tại
          </p>
          {preview.conflicts > 0 && <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs">
            <input type="checkbox" checked={overwrite} onChange={(event) => setOverwrite(event.target.checked)}
              />
            <span>Ghi đè các bản ghi trùng ID (nâng cao)</span>
          </label>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={`${primary} !min-h-9 flex-1 !px-3 !py-1.5 !text-xs`} disabled={busy || (overwrite ? preview.validated.count : preview.additions) === 0} onClick={restore}>Khôi phục</button>
            <button type="button" className={`${button} !min-h-9 !px-3 !py-1.5 !text-xs`} disabled={busy} onClick={() => { setPreview(null); setOverwrite(false); setRestoreFile(""); }}>Hủy</button>
          </div>
        </div>}
        <div className="mt-auto pt-6">
          <button type="button" className={`${button} w-full`} disabled={busy} onClick={() => uploadRef.current?.click()}>
            <NavIcon name="upload" size={18} /> Chọn file JSON
          </button>
        </div>
      </section>
    </div>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</p>}
    {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{message}</p>}
  </div>;
}
