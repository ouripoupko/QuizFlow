import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// Per-paragraph direction from the paragraph's first letter — the rule
// behind HTML's dir="auto" (and GitHub's Markdown rendering): a paragraph
// starting with Hebrew/Arabic is RTL and right-aligned, one starting with a
// Latin letter is LTR and left-aligned. Equations don't count: they are atoms
// with no text of their own.
//
// One difference from plain dir="auto": a paragraph with no letters at all
// (empty, or only numbers/equations) keeps the page's direction instead of
// falling back to LTR — otherwise, in a Hebrew page, the caret would jump to
// the left on every new empty line.
//
// Display only: applied as decorations, never stored. The saved text is
// plain Markdown.

const RTL_LETTER = /[֐-ࣿיִ-﷿ﹰ-ﻼ]/;

function firstLetterDir(text: string): "ltr" | "rtl" | null {
  const m = text.match(/\p{L}/u);
  if (!m) return null;
  return RTL_LETTER.test(m[0]) ? "rtl" : "ltr";
}

export const AutoDirection = Extension.create({
  name: "autoDirection",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              let dir: "ltr" | "rtl" | null = null;
              if (node.type.name === "codeBlock") dir = "ltr";
              else if (node.isTextblock || node.type.name === "listItem") dir = firstLetterDir(node.textContent);
              if (dir) decorations.push(Decoration.node(pos, pos + node.nodeSize, { dir }));
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
