// Takes only the field it reads, so it can be called with a record from disk as easily as a loaded one.

/**
 * The short answer on a stotra page.
 *
 * These pages open with the hymn, in Devanagari. That is right for someone who came to recite it, and it
 * leaves nothing for someone who came to find out what it is, nor for a search result or an assistant
 * trying to quote the page: a block of Sanskrit is not an answer to "what is the Hanuman Chalisa".
 *
 * The answer is already written. Every stotra carries a curated description saying what the text is, whom
 * it addresses and what it is recited for. Nothing new is composed here. The passage that exists is simply
 * found in one place, so the id on the page, the node in the graph and the speakable hint cannot end up
 * describing different words.
 */

export interface StotraShortAnswer {
  /** The opening sentences, which is what gets quoted. */
  text: string;
  /** The whole opening paragraph, which `text` is always a prefix of. */
  paragraph: string;
}

/**
 * The part of a description a machine will actually quote.
 *
 * Cut only at a sentence boundary and always from the beginning, so a quotation is a true extract and can
 * never begin mid-thought. A first sentence longer than the budget is kept whole rather than broken.
 */
export function quotablePassage(paragraph: string, budget = 420): string {
  const sentences = splitSentences(paragraph);
  if (sentences.length === 0) return paragraph.trim();
  let out = "";
  for (const sentence of sentences) {
    const next = out ? `${out} ${sentence}` : sentence;
    if (out && next.length > budget) break;
    out = next;
  }
  return (out || sentences[0]).trim();
}

/**
 * Sentences, split rather than matched.
 *
 * Matching sentences with a pattern that requires a space after the full stop quietly fails on a citation
 * like "Bhagavata Purana 10.40." The full stop inside the number has no space after it, the match from the
 * start of the paragraph fails, and the engine then finds its first match in the middle of the text, so
 * the "first sentence" comes back as "40." That is wrong in a way nothing complains about: the quote is
 * simply a fragment from the middle. Twenty-seven stotras cite a chapter and verse that way.
 *
 * Splitting cannot skip the beginning. A boundary is a terminator followed by space and then something
 * that starts a sentence: a capital, a quotation mark, an opening bracket or Devanagari. A full stop
 * between two digits is never followed by a space, so it is never a boundary.
 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+(?=["'“‘(\[A-Z\u0900-\u097F])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function shortAnswerOf(stotra: { description?: string | null }): StotraShortAnswer | null {
  const description = (stotra.description ?? "").trim();
  if (!description) return null;
  // Descriptions are stored as paragraphs separated by a blank line. The first one says what the text is;
  // the rest give context, which is useful on the page and not what a snippet wants.
  const paragraph = description.split("\n\n")[0].replace(/\s+/g, " ").trim();
  if (!paragraph) return null;
  return { paragraph, text: quotablePassage(paragraph) };
}
