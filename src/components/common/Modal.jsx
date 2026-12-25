import { useEffect, useId, useRef } from "react";
import useModalDialog from "./useModalDialog";
import NavIcon from "../finance/NavIcon";
import { alertBox, iconButton } from "../finance/ui";

const WIDTH = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-xl", xl: "max-w-2xl" };

/** Phones: pull the header down to dismiss the sheet. */
function useSheetDrag(dialogRef, handleRef, requestClose) {
  const close = useRef(requestClose);
  useEffect(() => { close.current = requestClose; });
  useEffect(() => {
    const dialog = dialogRef.current, handle = handleRef.current;
    let startY = null, moved = 0, startedAt = 0;
    const reset = () => { dialog.style.transition = ""; dialog.style.translate = ""; startY = null; };
    const down = (event) => {
      if (event.target.closest("button, a, input") || !window.matchMedia("(max-width: 639px)").matches) return;
      startY = event.clientY; moved = 0; startedAt = event.timeStamp;
      handle.setPointerCapture(event.pointerId);
    };
    const move = (event) => {
      if (startY === null) return;
      moved = Math.max(0, event.clientY - startY);
      dialog.style.transition = "none";
      dialog.style.translate = `0 ${moved}px`;
    };
    const up = (event) => {
      if (startY === null) return;
      const flick = moved > 30 && moved / Math.max(1, event.timeStamp - startedAt) > 0.6;
      const leave = event.type === "pointerup" && (moved > 110 || flick);
      reset();
      if (leave) close.current();
    };
    handle.addEventListener("pointerdown", down);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
    return () => {
      handle.removeEventListener("pointerdown", down);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
    };
  }, [dialogRef, handleRef]);
}

/** Every popup: fixed header and footer, only the middle scrolls, one place for errors.
 * With `onSubmit` the whole shell is the form, so Enter and the footer button both submit. */
export default function Modal({ title, eyebrow, description, onClose, busy = false, size = "md", onSubmit, noValidate, headerAction, footer, error, children }) {
  const titleId = useId();
  const modal = useModalDialog(onClose, busy);
  const headerRef = useRef(null);
  useSheetDrag(modal.ref, headerRef, modal.requestClose);
  const Shell = onSubmit ? "form" : "div";
  return <dialog ref={modal.ref} onCancel={modal.onCancel} aria-labelledby={titleId}
    className={`zw-modal fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] ${WIDTH[size]} overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100`}>
    <Shell className="flex max-h-[inherit] flex-col" {...(onSubmit ? { onSubmit, noValidate } : {})}>
      <header ref={headerRef} className="zw-drag shrink-0">
        <span aria-hidden="true" className="zw-grabber" />
        <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4 sm:px-6 sm:pt-5">
          <div className="min-w-0 pt-1">
            {eyebrow && <div className="mb-1 text-[13px] font-semibold">{eyebrow}</div>}
            <h2 id={titleId} className="break-words text-xl font-extrabold leading-7 tracking-tight">{title}</h2>
            {description && <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
          <div className="-mr-2 flex shrink-0 items-center gap-1">
            {headerAction}
            <button type="button" className={iconButton} disabled={busy} onClick={() => modal.requestClose()} aria-label="Đóng"><NavIcon name="close" size={20} /></button>
          </div>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-1 sm:px-6">{children}</div>
      {error && <p role="alert" className={`${alertBox} mx-5 mb-3 shrink-0 sm:mx-6`}>{error}</p>}
      {footer && <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800 sm:px-6">{footer}</footer>}
    </Shell>
  </dialog>;
}
