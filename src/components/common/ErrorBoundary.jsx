import { Component } from "react";

/** One broken record or page must not blank the whole app. Change `resetKey` to recover. */
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("zWhisFlow:", error); }
  componentDidUpdate(previous) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <section role="alert" className="mx-auto my-6 grid max-w-md gap-3 rounded-2xl border border-rose-200 bg-white p-6 text-center text-slate-800 dark:border-rose-900 dark:bg-slate-900 dark:text-slate-100">
      <h2 className="text-lg font-extrabold">Trang này gặp lỗi khi hiển thị</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400">Dữ liệu của bạn không bị mất. Hãy tải lại, hoặc mở một mục khác.</p>
      <button type="button" className="mx-auto min-h-11 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-800" onClick={() => window.location.reload()}>Tải lại trang</button>
    </section>;
  }
}
