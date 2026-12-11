// Turns plain content text into safe HTML. The only markup is links written as
// [text](/path) or [text](https://...). Everything else is escaped.

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LINK = /\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g;

export function richText(text: string, linkClass = 'text-gold underline underline-offset-4'): string {
  let out = '';
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    out += escapeHtml(text.slice(last, m.index));
    out += `<a href="${escapeHtml(m[2])}" class="${linkClass}">${escapeHtml(m[1])}</a>`;
    last = m.index! + m[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

/** The same text without link markup, for comparisons and plain-text output. */
export const plainText = (text: string) => text.replace(LINK, '$1');
