import { useRef, useState } from "react";
import FloatingPanel from "../common/FloatingPanel";
import { button } from "./ui";

const icon = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
// Each icon keeps its own colour (stroke + soft tinted fill) so the cluster reads at a glance.
const soft = { fill: "currentColor", fillOpacity: 0.18 };
const BellIcon = () => <svg {...icon}><path {...soft} d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>;
const SunIcon = () => <svg {...icon}><circle {...soft} cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>;
const MoonIcon = () => <svg {...icon}><path {...soft} d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>;
const LogoutIcon = () => <svg {...icon}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>;

const iconButton = `${button} relative !w-11 !shrink-0 !px-0`;
const tone = {
  bell: "!text-sky-500 hover:!border-sky-300 hover:!bg-sky-50 dark:!text-sky-300 dark:hover:!border-sky-700 dark:hover:!bg-sky-950/40",
  sun: "!text-amber-500 hover:!border-amber-300 hover:!bg-amber-50 dark:!text-amber-300 dark:hover:!border-amber-700 dark:hover:!bg-amber-950/40",
  moon: "!text-indigo-500 hover:!border-indigo-300 hover:!bg-indigo-50 dark:!text-indigo-300 dark:hover:!border-indigo-700 dark:hover:!bg-indigo-950/40",
  logout: "!text-rose-500 hover:!border-rose-300 hover:!bg-rose-50 dark:!text-rose-300 dark:hover:!border-rose-700 dark:hover:!bg-rose-950/40",
};
const dot = { danger: "bg-rose-500", warning: "bg-amber-500" };

function NotificationBell({ notifications, onSelect }) {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const count = notifications.length;
  return <>
    <button ref={anchor} type="button" className={`${iconButton} ${tone.bell}`} aria-haspopup="dialog" aria-expanded={open}
      aria-label={count ? `Thông báo: ${count} mục cần chú ý` : "Thông báo"} title="Thông báo" onClick={() => setOpen((v) => !v)}>
      <BellIcon />
      {count > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white dark:ring-slate-950">{count > 9 ? "9+" : count}</span>}
    </button>
    <FloatingPanel anchorRef={anchor} open={open} onClose={() => setOpen(false)} minWidth={320} maxHeight={420}>
      <div role="dialog" aria-label="Thông báo">
        <p className="px-2.5 pb-1.5 pt-1 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Thông báo</p>
        {count === 0 ? <p className="px-2.5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có mục nào cần chú ý.</p>
          : <ul className="grid gap-0.5">{notifications.map((item) => <li key={item.id}>
            <button type="button" onClick={() => { setOpen(false); onSelect?.(item); }}
              className="flex w-full min-w-0 cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-700">
              <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${dot[item.tone] || dot.warning}`} />
              <span className="min-w-0"><span className="block text-sm font-semibold">{item.title}</span>
                <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{item.detail}</span></span>
            </button></li>)}</ul>}
      </div>
    </FloatingPanel>
  </>;
}

/** Header cluster: notifications, theme and sign-out as equal icon buttons. */
export default function HeaderActions({ notifications = [], onNotificationSelect, dark, onThemeChange, onSignOut, signingOut, email, showSignOut = true, className = "" }) {
  return <div className={`ml-auto flex items-center gap-2 ${className}`}>
    <NotificationBell notifications={notifications} onSelect={onNotificationSelect} />
    <button type="button" className={`${iconButton} ${dark ? tone.sun : tone.moon}`} onClick={onThemeChange} aria-label={dark ? "Bật giao diện sáng" : "Bật giao diện tối"} title={dark ? "Giao diện sáng" : "Giao diện tối"}>{dark ? <SunIcon /> : <MoonIcon />}</button>
    {showSignOut && <button type="button" className={`${iconButton} ${tone.logout}`} onClick={onSignOut} disabled={signingOut} aria-label="Đăng xuất" title={email ? `Đăng xuất (${email})` : "Đăng xuất"}><LogoutIcon /></button>}
  </div>;
}
