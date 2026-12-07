import { useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import { setConfirmListener, type ConfirmRequest } from "./confirm";
import styles from "./ConfirmHost.module.scss";

// Shows the requests made with confirm() one at a time, in a native modal
// <dialog>: it traps focus, closes on Escape (= Cancel) and sits above
// everything. Cancel gets the initial focus, as these confirm destructive
// actions.
export function ConfirmHost() {
  const [queue, setQueue] = useState<ConfirmRequest[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const current = queue[0];

  useEffect(() => setConfirmListener((request) => setQueue((q) => [...q, request])), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (current && dialog && !dialog.open) dialog.showModal();
  }, [current]);

  function answer(ok: boolean) {
    if (!current) return;
    dialogRef.current?.close();
    current.resolve(ok);
    setQueue((q) => q.slice(1));
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(e) => {
        e.preventDefault(); // Escape: answer instead of letting it just close
        answer(false);
      }}
    >
      {current && (
        <>
          <p className={styles.message} dir="auto">{current.message}</p>
          <div className={styles.actions}>
            <button type="button" className="btn btn--primary" onClick={() => answer(true)}>
              {t.common.confirm}
            </button>
            <button type="button" className="btn" autoFocus onClick={() => answer(false)}>
              {t.common.cancel}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
