import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { shortAnswerOf, quotablePassage } from "./short-answer.ts";

/**
 * The short answer on a stotra page.
 *
 * Someone searching "what is the Hanuman Chalisa" lands on a page that opens with the hymn itself, in
 * Devanagari. The answer to their question is further down, under "About", and it is already written:
 * every one of the 930 stotras carries a curated description that says what the text is, who it is to and
 * what it is recited for.
 *
 * It reaches no machine. There is no TL;DR node in the graph and no speakable hint anywhere in this
 * repository, so a search result or an assistant has nothing to quote from a page that is mostly Sanskrit
 * it cannot read. Nothing new is written here: the passage that exists is given an id, a node and a hint.
 */

// Read the records off disk rather than through the loader: the loader imports without file extensions,
// which the test runner cannot resolve, and the records are the thing under test either way.
const STOTRA_DIR = join(process.cwd(), "src/data/stotras");
const stotras = readdirSync(STOTRA_DIR)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(STOTRA_DIR, f), "utf8")) as { slug: string; description?: string; isPublished?: boolean })
  .filter((s) => s.isPublished !== false);

test("every published stotra already carries an answer worth quoting", () => {
  assert.ok(stotras.length > 900, `only ${stotras.length} stotras loaded`);
  const without = stotras.filter((s) => !shortAnswerOf(s)).map((s) => s.slug);
  assert.deepEqual(without, [], `these have no description to answer with:\n  ${without.join("\n  ")}`);
});

test("the quoted passage is a true extract, cut only where a sentence ends", () => {
  const bad: string[] = [];
  for (const s of stotras) {
    const a = shortAnswerOf(s);
    if (!a) continue;
    if (a.text.length < 80) bad.push(`${s.slug}: only ${a.text.length} characters`);
    if (!a.paragraph.startsWith(a.text.slice(0, 60)))
      bad.push(`${s.slug}: the passage is not the start of the description`);
    const sentences = (a.text.match(/[.?!]+(\s|$)/g) ?? []).length;
    if (a.text.length > 560 && sentences > 1)
      bad.push(`${s.slug}: ${a.text.length} characters over ${sentences} sentences`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `\n  ${bad.join("\n  ")}`);
});

test("a one-sentence description is kept whole rather than broken", () => {
  assert.equal(quotablePassage("One sentence that runs on and on and on and on.", 10),
    "One sentence that runs on and on and on and on.");
  assert.equal(quotablePassage("First one. Second one. Third one.", 25), "First one. Second one.");
});

test("the passage is addressable and named for machines where machines read", () => {
  const content = readFileSync(join(process.cwd(), "src/components/stotra/StotraContent.tsx"), "utf8");
  assert.match(content, /id="tldr"/, "the About block cannot be pointed at by a selector");
  const schema = readFileSync(join(process.cwd(), "src/lib/schema/creativeWork.ts"), "utf8");
  assert.match(schema, /#tldr/, "no TL;DR node in the stotra graph");
  assert.match(schema, /SpeakableSpecification/, "no speakable hint on a page that is mostly Sanskrit");
});

test("the graph quotes the same passage the page renders, from the same function", () => {
  // The builder is checked by what it reads rather than by running it: this repository's modules import
  // without file extensions and cannot be loaded by the test runner. That the two agree in practice is
  // verified against the deployed page after release, not asserted here.
  const schema = readFileSync(join(process.cwd(), "src/lib/schema/creativeWork.ts"), "utf8");
  assert.match(schema, /shortAnswerOf/, "the graph composes its own answer instead of reading the page's");
  assert.match(schema, /name: "TL;DR"/, "the node is not named for the machines that read it");
  assert.match(schema, /cssSelector: "#tldr"/, "the node does not say which element holds the words");
});
