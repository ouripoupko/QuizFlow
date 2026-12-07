import { Node, mergeAttributes, type Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import { MathfieldElement } from "mathlive";

// Fonts come from "mathlive/fonts.css", imported by the components (Vite
// bundles them); stop MathLive from also fetching them from its own default
// path, which doesn't exist once bundled, and from loading keypress sounds.
MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;

// Two math nodes with the standard Markdown-math syntax (as in GitHub,
// Jupyter, Pandoc, and the official @tiptap/extension-mathematics, whose node
// names and Markdown rules these mirror): `$…$` inline, `$$…$$` as a block.
// Edited WYSIWYG through a MathLive <math-field>, so students never type LaTeX.

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    math: {
      insertInlineMath: () => ReturnType;
      insertBlockMath: () => ReturnType;
    };
  }
}

const latexAttribute = {
  latex: {
    default: "",
    parseHTML: (el: HTMLElement) => el.getAttribute("data-latex") ?? "",
    renderHTML: (attrs: Record<string, unknown>) => ({ "data-latex": attrs.latex }),
  },
};

function mathNodeView(block: boolean) {
  return ({ node: initialNode, getPos, editor }: { node: PMNode; getPos: () => number | undefined; editor: Editor }) => {
    let node = initialNode;
    const dom = document.createElement(block ? "div" : "span");
    dom.className = block ? "rich-math rich-math--block" : "rich-math";
    // Math always reads left to right — and an element with its own `dir`
    // is skipped when the surrounding paragraph's direction is worked out.
    dom.setAttribute("dir", "ltr");

    const mf = new MathfieldElement();
    mf.value = node.attrs.latex as string;
    mf.readOnly = !editor.isEditable;
    dom.appendChild(mf);

    const posOf = () => {
      const pos = getPos();
      return typeof pos === "number" ? pos : null;
    };

    // Leaving the equation with an arrow key / Tab puts the caret back in the text.
    mf.addEventListener("move-out", (e) => {
      const pos = posOf();
      if (pos === null) return;
      e.preventDefault();
      const forward = e.detail.direction === "forward" || e.detail.direction === "downward";
      const { state, view } = editor;
      const $pos = state.doc.resolve(forward ? pos + node.nodeSize : pos);
      view.dispatch(state.tr.setSelection(Selection.near($pos, forward ? 1 : -1)));
      view.focus();
    });

    mf.addEventListener("input", () => {
      const pos = posOf();
      if (pos === null || mf.value === node.attrs.latex) return;
      editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { latex: mf.value }));
    });

    // MathLive treats a plain Enter as "commit" and does nothing visible.
    // Instead: in an equation on its own line, Enter starts a new line of the
    // equation (MathLive's addRowAfter — the same as its Ctrl/Alt+Enter —
    // saved as the standard `\displaylines{… \\ …}`, or a new row inside an
    // aligned/matrix environment); in an equation within a text line, Enter
    // leaves the equation and continues the text after it. Registered in the
    // capture phase so it runs before MathLive's own key handling.
    mf.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
        e.preventDefault();
        e.stopPropagation();
        if (block) {
          mf.executeCommand("addRowAfter");
          return;
        }
        const pos = posOf();
        if (pos === null) return;
        const { state, view } = editor;
        view.dispatch(state.tr.setSelection(Selection.near(state.doc.resolve(pos + node.nodeSize), 1)));
        view.focus();
      },
      { capture: true },
    );

    // Backspace/Delete in an already-empty equation removes it.
    mf.addEventListener("keydown", (e) => {
      if ((e.key === "Backspace" || e.key === "Delete") && mf.value === "") {
        const pos = posOf();
        if (pos === null) return;
        e.preventDefault();
        editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
      }
    });

    // A new (empty) equation gets the cursor. Empty equations are never
    // saved, so this only happens right after the student inserts one.
    if (editor.isEditable && node.attrs.latex === "") requestAnimationFrame(() => mf.focus());

    return {
      dom,
      update(updated: PMNode) {
        if (updated.type !== node.type) return false;
        node = updated;
        if (mf.value !== updated.attrs.latex) mf.value = updated.attrs.latex as string;
        mf.readOnly = !editor.isEditable;
        return true;
      },
      selectNode() {
        mf.focus();
      },
      // The <math-field> handles its own keyboard and mouse input.
      stopEvent: () => true,
      ignoreMutation: () => true,
    };
  };
}

export const InlineMath = Node.create({
  name: "inlineMath",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes: () => latexAttribute,
  parseHTML: () => [{ tag: 'span[data-type="inline-math"]' }],
  renderHTML: ({ HTMLAttributes }) => ["span", mergeAttributes(HTMLAttributes, { "data-type": "inline-math" })],

  parseMarkdown: (token) => ({ type: "inlineMath", attrs: { latex: token.latex } }),
  // An empty equation is dropped rather than saved as a meaningless "$$".
  renderMarkdown: (node) => {
    const latex = ((node.attrs?.latex as string) ?? "").trim();
    return latex ? `$${latex}$` : "";
  },
  // Pandoc's rule for `$…$` (tex_math_dollars): the opening $ must be followed
  // by a non-space, the closing $ preceded by a non-space and not followed by
  // a digit — so prices like "$5 and $6" stay text.
  markdownTokenizer: {
    name: "inlineMath",
    level: "inline",
    start: (src) => src.indexOf("$"),
    tokenize: (src) => {
      const match = src.match(/^\$(?![\s$])((?:\\.|[^\\$])+?)\$(?![\d$])/);
      if (!match || /\s$/.test(match[1])) return;
      return { type: "inlineMath", raw: match[0], latex: match[1] };
    },
  },

  addCommands() {
    return {
      insertInlineMath:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { latex: "" } }),
    };
  },

  addNodeView: () => mathNodeView(false),
});

export const BlockMath = Node.create({
  name: "blockMath",
  group: "block",
  atom: true,
  selectable: true,

  addAttributes: () => latexAttribute,
  parseHTML: () => [{ tag: 'div[data-type="block-math"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "block-math" })],

  parseMarkdown: (token) => ({ type: "blockMath", attrs: { latex: token.latex } }),
  renderMarkdown: (node) => (node.attrs?.latex ? `$$\n${node.attrs.latex}\n$$` : ""),
  markdownTokenizer: {
    name: "blockMath",
    level: "block",
    start: (src) => src.indexOf("$$"),
    tokenize: (src) => {
      const match = src.match(/^\$\$([^$]+)\$\$/);
      if (!match) return;
      return { type: "blockMath", raw: match[0], latex: match[1].trim() };
    },
  },

  addCommands() {
    return {
      insertBlockMath:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { latex: "" } }),
    };
  },

  addNodeView: () => mathNodeView(true),
});
