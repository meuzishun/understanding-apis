/* Inline markdown ⇄ the three tags the prose actually uses.
   Deliberately not a markdown library: the corpus contains `code`,
   *em* and **strong** and nothing else, and a full parser would start
   reinterpreting the punctuation in code snippets and node labels. */

const toHtml = md => md
  .replace(/`([^`]+)`/g, (_, s) => '<code>' + s + '</code>')
  .replace(/\*\*([^*]+)\*\*/g, (_, s) => '<strong>' + s + '</strong>')
  .replace(/\*([^*]+)\*/g, (_, s) => '<em>' + s + '</em>');

const toMarkdown = html => html
  .replace(/<code>([\s\S]*?)<\/code>/g, (_, s) => '`' + s + '`')
  .replace(/<strong>([\s\S]*?)<\/strong>/g, (_, s) => '**' + s + '**')
  .replace(/<b>([\s\S]*?)<\/b>/g, (_, s) => '**' + s + '**')
  .replace(/<em>([\s\S]*?)<\/em>/g, (_, s) => '*' + s + '*')
  .replace(/<i>([\s\S]*?)<\/i>/g, (_, s) => '*' + s + '*');

export { toHtml, toMarkdown };
