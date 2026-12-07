import { Component, lazy, Suspense, type ReactNode } from "react";
import type { RichTextEditorProps } from "./RichTextEditor";

// TipTap + MathLive are large; load them only on pages that show rich text.
const LazyEditor = lazy(() => import("./RichTextEditor").then((m) => ({ default: m.RichTextEditor })));
const LazyView = lazy(() => import("./RichTextView").then((m) => ({ default: m.RichTextView })));

/** If the rich editor/view ever throws (or its chunk fails to load), show the
 * plain fallback instead of letting the error blank the whole page. */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("Rich text component failed; showing plain text instead.", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function RichTextEditor(props: RichTextEditorProps) {
  const plain = (
    <textarea
      className={props.className}
      value={props.value}
      placeholder={props.placeholder}
      disabled={props.disabled}
      rows={6}
      dir="auto"
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
  return (
    <Fallback fallback={plain}>
      <Suspense fallback={<div className={props.className} style={{ minBlockSize: "9rem" }} />}>
        <LazyEditor {...props} />
      </Suspense>
    </Fallback>
  );
}

export function RichTextView(props: { value: string; className?: string }) {
  const plain = (
    <div className={props.className} dir="auto" style={{ whiteSpace: "pre-wrap" }}>
      {props.value}
    </div>
  );
  return (
    <Fallback fallback={plain}>
      <Suspense fallback={plain}>
        <LazyView {...props} />
      </Suspense>
    </Fallback>
  );
}
