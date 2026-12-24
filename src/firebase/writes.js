/**
 * Firestore resolves a write only after the SERVER acknowledges it. Offline that never
 * happens, so forms used to stay on "Đang lưu…" forever. The local cache already holds
 * the write at that point, so the UI may continue and Firestore syncs it later.
 */
const WAIT_MS = 4000;
export const WRITE_FAILED = "zwhis:write-failed";
const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/** Returns "synced", or "queued" when the write is stored locally and waits for the network. */
export function commitWrite(write, waitMs = WAIT_MS) {
  let handedOff = false;
  let timer;
  const synced = write.then(() => "synced", (reason) => {
    // The form is already closed: a late rejection must still reach the user.
    if (handedOff && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(WRITE_FAILED, { detail: reason }));
    if (!handedOff) throw reason;
    return "failed";
  });
  const queued = new Promise((resolve) => {
    timer = setTimeout(() => { handedOff = true; resolve("queued"); }, offline() ? 0 : waitMs);
  });
  return Promise.race([synced, queued]).finally(() => clearTimeout(timer));
}

const NEEDS_NETWORK = "Thao tác này cần kết nối mạng để tránh ghi đè dữ liệu. Hãy thử lại khi có Internet.";
/** Firestore transactions read the server first, so they cannot be queued offline. */
export async function needsNetwork(run) {
  if (offline()) throw new Error(NEEDS_NETWORK);
  try { return await run(); }
  catch (reason) {
    if (reason?.code === "unavailable") throw new Error(NEEDS_NETWORK, { cause: reason });
    throw reason;
  }
}
