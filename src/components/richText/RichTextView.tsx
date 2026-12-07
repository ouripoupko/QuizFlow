import { useEffect, useMemo, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import "mathlive/fonts.css";
import { richTextExtensions, storedTextToMarkdown } from "./extensions";
import styles from "./RichText.module.scss";

/** Read-only display of stored rich text, rendered by the same editor schema
 * as RichTextEditor — so it looks the same, and only content the schema
 * knows (no raw HTML, no unsafe link protocols) ever reaches the page. */
export function RichTextView({ value, className }: { value: string; className?: string }) {
  // TipTap compares these options on every render and re-applies them when
  // they differ, so keep them referentially stable. Later content changes go
  // through setContent below, not through the `content` option.
  const extensions = useMemo(() => richTextExtensions(), []);
  const editorProps = useMemo(() => ({ attributes: { class: `${styles.content} ${styles.view} ${className ?? ""}` } }), [className]);
  const [initialContent] = useState(() => storedTextToMarkdown(value));

  const editor = useEditor({
    extensions,
    content: initialContent,
    contentType: "markdown",
    editable: false,
    // Created after mount, so `editor` is null on the first render (and
    // briefly again whenever it is recreated) — every use below checks it.
    immediatelyRender: false,
    editorProps,
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.commands.setContent(storedTextToMarkdown(value), { contentType: "markdown", emitUpdate: false });
  }, [value, editor]);

  return <EditorContent editor={editor} />;
}
