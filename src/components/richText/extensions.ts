import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import { AutoDirection } from "./autoDirection";
import { BlockMath, InlineMath } from "./math";

// Rich text (question prompts, correct answers, student answers) is stored as standard Markdown (GitHub-flavored) with LaTeX math
// in `$…$` / `$$…$$`. Everything here maps onto that standard; StarterKit's
// underline is left out because Markdown has no underline.
export function richTextExtensions({ placeholder }: { placeholder?: string } = {}) {
  return [
    StarterKit.configure({
      underline: false,
      link: { openOnClick: false, autolink: true },
    }),
    InlineMath,
    BlockMath,
    AutoDirection,
    // `breaks`: a single newline is a line break, as in GitHub comments — so
    // plain multi-line texts saved before this editor keep their lines.
    Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
    ...(placeholder ? [Placeholder.configure({ placeholder })] : []),
  ];
}

// Texts saved by the old textarea marked an LTR line with invisible Unicode
// isolate characters (U+2066–U+2069). Direction now comes from each
// paragraph's first letter, so drop the marks, and make each line of such an
// text its own paragraph so every line gets its own direction, as before.
// Unmarked old texts are plain text — valid Markdown as they are (a stray `*`
// or `_` may now format, which is accepted).
const ISOLATE_MARKS = /[⁦-⁩]/g;

export function storedTextToMarkdown(value: string): string {
  if (!/[⁦-⁩]/.test(value)) return value;
  return value
    .split("\n")
    .map((line) => line.replace(ISOLATE_MARKS, ""))
    .join("\n\n");
}
