import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import "mathlive/fonts.css";
import { t } from "@/i18n";
import { richTextExtensions, storedTextToMarkdown } from "./extensions";
import styles from "./RichText.module.scss";

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

/** WYSIWYG rich-text box (prompts, correct answers, student answers). `value` is standard Markdown with LaTeX math
 * (`$…$`, `$$…$$`); each paragraph's direction follows its first letter. */
export function RichTextEditor({ value, onChange, className, placeholder, disabled }: RichTextEditorProps) {
  // The last Markdown this editor emitted — tells our own echo coming back
  // through `value` apart from an outside change (prefill, reset after submit).
  const emitted = useRef(value);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // TipTap compares these options on every render and re-applies them when
  // they differ, so keep them referentially stable. Later content changes go
  // through setContent below, not through the `content` option.
  const extensions = useMemo(() => richTextExtensions({ placeholder }), [placeholder]);
  const editorProps = useMemo(() => ({ attributes: { class: `${styles.content} ${className ?? ""}` } }), [className]);
  const [initialContent] = useState(() => storedTextToMarkdown(value));

  const editor = useEditor({
    extensions,
    content: initialContent,
    contentType: "markdown",
    editable: !disabled,
    // Created after mount, so `editor` is null on the first render (and
    // briefly again whenever it is recreated) — every use below checks it.
    immediatelyRender: false,
    editorProps,
    onUpdate: ({ editor }) => {
      const next = editor.getMarkdown();
      emitted.current = next;
      onChangeRef.current(next);
    },
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(storedTextToMarkdown(value), { contentType: "markdown", emitUpdate: false });
  }, [value, editor]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  if (!editor) return <div className={className} style={{ minBlockSize: "9rem" }} />;

  return (
    <div className={`${styles.wrap} ${disabled ? styles.disabled : ""}`}>
      <Toolbar editor={editor} disabled={!!disabled} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, disabled }: { editor: Editor; disabled: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      code: editor.isActive("code"),
      heading: editor.isActive("heading"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      blockquote: editor.isActive("blockquote"),
      codeBlock: editor.isActive("codeBlock"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
  const L = t.richEditor;
  const run = (fn: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => () => fn(editor.chain().focus()).run();

  const btn = (label: string, onClick: () => void, content: ReactNode, active = false, enabled = true) => (
    <button
      type="button"
      className={`${styles.btn} ${active ? styles.btnActive : ""}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled || !enabled}
      // Keep the editor's selection when clicking a toolbar button.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {content}
    </button>
  );

  return (
    <div className={styles.toolbar} role="toolbar">
      <div className={styles.group}>
        {btn(L.bold, run((c) => c.toggleBold()), <b>B</b>, s.bold)}
        {btn(L.italic, run((c) => c.toggleItalic()), <i>I</i>, s.italic)}
        {btn(L.strike, run((c) => c.toggleStrike()), <s>S</s>, s.strike)}
        {btn(L.code, run((c) => c.toggleCode()), <span className={styles.mono}>{"<>"}</span>, s.code)}
      </div>
      <div className={styles.group}>
        {btn(L.heading, run((c) => c.toggleHeading({ level: 3 })), <b>H</b>, s.heading)}
        {btn(L.bulletList, run((c) => c.toggleBulletList()), "•≡", s.bulletList)}
        {btn(L.orderedList, run((c) => c.toggleOrderedList()), "1≡", s.orderedList)}
        {btn(L.quote, run((c) => c.toggleBlockquote()), "❝", s.blockquote)}
        {btn(L.codeBlock, run((c) => c.toggleCodeBlock()), <span className={styles.mono}>{"{}"}</span>, s.codeBlock)}
      </div>
      <div className={styles.group}>
        {btn(L.inlineMath, run((c) => c.insertInlineMath()), <span className={styles.math}>√x</span>)}
        {btn(L.blockMath, run((c) => c.insertBlockMath()), <span className={styles.math}>∑</span>)}
      </div>
      <div className={styles.group}>
        {btn(L.undo, run((c) => c.undo()), "↶", false, s.canUndo)}
        {btn(L.redo, run((c) => c.redo()), "↷", false, s.canRedo)}
      </div>
    </div>
  );
}
