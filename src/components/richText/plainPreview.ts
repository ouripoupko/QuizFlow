// A one-line, plain-text preview of rich text (Markdown + `$…$` math) for
// places like a collapsed question's header, without loading the editor.
// Approximate on purpose: it drops the common Markdown markers and math
// delimiters and keeps the LaTeX source of equations as is.

// Escaped characters (`\*`, `\$`, …) are literal text: they are swapped for
// private-use placeholders while the markers are stripped, then restored.
const ESCAPED = /\\([\\`*_[\]~$#>+-])/g;
const PLACEHOLDER_BASE = 0xe000;

export function plainPreview(markdown: string, maxLength = 80): string {
  const literals: string[] = [];
  const text = markdown
    .replace(ESCAPED, (_, c: string) => String.fromCharCode(PLACEHOLDER_BASE + literals.push(c) - 1))
    .replace(/[\u2066-\u2069]/g, "") // isolate marks in texts saved by the old textarea
    .replace(/```[^\n]*\n?/g, "") // code fences
    .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+[.)]\s+)/gm, "") // heading, quote, list markers
    .replace(/\$\$?/g, "") // math delimiters
    .replace(/(\*\*|__|~~|`)/g, "") // bold, strike, code
    .replace(/(^|\W)[*_](\S)/g, "$1$2") // opening italic marker
    .replace(/(\S)[*_](?=\W|$)/g, "$1") // closing italic marker
    .replace(/[\ue000-\uf8ff]/g, (p) => literals[p.charCodeAt(0) - PLACEHOLDER_BASE] ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
}
