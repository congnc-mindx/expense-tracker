import { useEffect, useRef } from "react";
import { useConfirm } from "./ConfirmProvider";

/** Native dialog focus trap + click-outside-close, shared by all forms.
 * Typed content is never thrown away by a stray tap or Escape: it asks first.
 */
export default function useModalDialog(onClose, busy = false) {
  const ref = useRef(null);
  const callback = useRef(onClose);
  const busyRef = useRef(busy);
  const dirty = useRef(false);
  const confirm = useConfirm();
  useEffect(() => {
    callback.current = onClose;
    busyRef.current = busy;
  });
  async function requestClose() {
    if (busyRef.current) return;
    if (dirty.current && !await confirm({ title: "Bỏ nội dung đang nhập?", message: "Nội dung bạn vừa nhập chưa được lưu.", confirmLabel: "Bỏ nội dung", cancelLabel: "Nhập tiếp", destructive: true })) return;
    leave();
  }
  /** Let the closing transition play, then hand over to React. */
  function leave() {
    const dialog = ref.current;
    if (!dialog || "closing" in dialog.dataset) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { callback.current(); return; }
    dialog.dataset.closing = "";
    window.setTimeout(() => callback.current(), 140);
  }
  const request = useRef(requestClose);
  useEffect(() => { request.current = requestClose; });
  useEffect(() => {
    const dialog = ref.current;
    const focused = document.activeElement;
    const overflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    // showModal() focuses the first control (often ×); forms want their first field.
    dialog.querySelector("[data-autofocus]")?.focus();
    document.body.style.overflow = "hidden";
    function pointerDown(event) {
      if (busyRef.current || event.target.closest?.("[data-floating-panel]"))
        return;
      const bounds = dialog.getBoundingClientRect();
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      ) {
        if (!dirty.current) { request.current(); return; }
        // Let this tap finish first, or its click would land on (and dismiss) the question.
        window.addEventListener("pointerup", () => window.setTimeout(() => request.current(), 60), { once: true });
      }
    }
    const typed = () => { dirty.current = true; };
    const submitted = () => { dirty.current = false; };
    // Browsers may force-close a dialog (second Escape / Back): keep React in step.
    const closed = () => callback.current();
    dialog.addEventListener("pointerdown", pointerDown);
    dialog.addEventListener("input", typed);
    dialog.addEventListener("submit", submitted);
    dialog.addEventListener("close", closed);
    return () => {
      dialog.removeEventListener("pointerdown", pointerDown);
      dialog.removeEventListener("input", typed);
      dialog.removeEventListener("submit", submitted);
      dialog.removeEventListener("close", closed);
      if (dialog.open) dialog.close();
      document.body.style.overflow = overflow;
      focused?.focus?.();
    };
  }, []);
  return {
    ref,
    requestClose,
    onCancel: (event) => {
      event.preventDefault();
      requestClose();
    },
  };
}
