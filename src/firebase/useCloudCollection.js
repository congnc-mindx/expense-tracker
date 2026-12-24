import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "./client";
import { commitWrite } from "./writes";

const readError = (reason) => reason.code === "permission-denied"
  ? "Tài khoản này chưa được phép đọc dữ liệu. Kiểm tra Firestore Security Rules."
  : "Không đồng bộ được dữ liệu. Kiểm tra kết nối Internet rồi tải lại trang.";

export function useCloudCollection(uid, name) {
  const [state, setState] = useState({ rows: [], loading: true, error: "", ready: false, fromCache: false });
  useEffect(() => {
    if (!uid || !db) return;
    return onSnapshot(collection(db, "users", uid, name), { includeMetadataChanges: true },
      (snapshot) => setState((previous) => {
        const fromCache = snapshot.metadata.fromCache;
        // Metadata-only events (cache → server) keep the same rows, so nothing downstream recomputes.
        const unchanged = previous.ready && snapshot.docChanges().length === 0;
        if (unchanged && previous.fromCache === fromCache && !previous.error) return previous;
        return { rows: unchanged ? previous.rows : snapshot.docs.map((d) => ({ ...d.data(), id: d.id })),
          loading: false, error: "", ready: true, fromCache };
      }),
      // Keep what is already on screen: a dropped listener must not make the ledger look empty.
      (reason) => setState((previous) => ({ ...previous, loading: false, error: readError(reason) })),
    );
  }, [uid, name]);
  async function save(id, data) { return commitWrite(setDoc(doc(db, "users", uid, name, id), data)); }
  async function remove(id) { return commitWrite(deleteDoc(doc(db, "users", uid, name, id))); }
  return { ...state, save, remove };
}
