// An in-page replacement for window.confirm(). Chrome (notably on Linux)
// sometimes wrongly thinks its window isn't in front and then silently
// suppresses native confirm() boxes, which reads as "Cancel". This dialog is
// drawn by the page itself, so the browser can't suppress it.
//
// Usage: `if (!(await confirm(message))) return;`
// <ConfirmHost /> must be mounted once (see main.tsx).

export interface ConfirmRequest {
  message: string;
  resolve: (ok: boolean) => void;
}

type Listener = (request: ConfirmRequest) => void;

let listener: Listener | null = null;

/** Registers the host that shows the dialog; returns an unregister function. */
export function setConfirmListener(next: Listener): () => void {
  listener = next;
  return () => {
    if (listener === next) listener = null;
  };
}

export function confirm(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (listener) listener({ message, resolve });
    else resolve(window.confirm(message)); // host not mounted: native fallback
  });
}
