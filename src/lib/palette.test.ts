import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { DEITY_2027, deityColour } from "../data/deity-palette.ts";

/** The 2027 palette is one removable file; these keep it AA-safe and the rollback real. */
const css = readFileSync(join(process.cwd(), "src/app/palette-2027.css"), "utf8");
const globals = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const deities = readFileSync(join(process.cwd(), "src/data/deities.ts"), "utf8");

const tok = (name: string): string => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(m, `palette defines --${name}`);
  return m[1].toLowerCase();
};
const lum = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const AA = 4.5;

test("text tokens clear AA on every light surface", () => {
  for (const bg of ["color-cream", "color-cream-mid", "color-cream-dark", "color-cream-deep"].map(tok).concat("#ffffff")) {
    for (const t of ["color-text", "color-text-light", "color-text-muted", "color-brand", "color-gold-dark", "color-orange", "color-saffron-dark"]) {
      assert.ok(ratio(tok(t), bg) >= AA, `${t} on ${bg} is ${ratio(tok(t), bg).toFixed(2)}`);
    }
  }
});

test("light text clears AA on the dark brand surfaces; bright brass is for dark surfaces only", () => {
  for (const bg of ["color-brand", "color-brand-dark", "color-brand-light", "color-brand-muted"].map(tok)) {
    assert.ok(ratio(tok("color-text-on-dark"), bg) >= AA);
    assert.ok(ratio(tok("color-gold-light"), bg) >= AA, `antique gold on ${bg}`);
  }
  // champagne gold only on the darkest surfaces; on cordovan and rosewood use the antique gold above
  for (const bg of ["color-brand", "color-brand-dark"].map(tok)) assert.ok(ratio(tok("color-gold"), bg) >= AA, `gold on ${bg}`);
});

test("every deity badge colour carries white text at 4.5:1", () => {
  for (const m of deities.matchAll(/--deity-([0-9a-f]{6}),/g)) {
    assert.ok(ratio(tok(`deity-${m[1]}`), "#ffffff") >= AA, `deity ${m[1]} -> ${tok(`deity-${m[1]}`)}`);
  }
});

test("status greens and reds clear AA as text on their own tints", () => {
  for (const f of ["green", "red", "amber"]) assert.ok(ratio(tok(`color-${f}-700`), tok(`color-${f}-50`)) >= AA, f);
});

test("palette is imported once; the previous colours survive as fallbacks", () => {
  assert.equal((globals.match(/@import "\.\/palette-2027\.css"/g) ?? []).length, 1);
  assert.ok(globals.includes("--color-brand: #432326"), "the @theme block carries the same Heritage colours as the fallback");
  assert.ok(/var\(--deity-e8751f, #[0-9A-Fa-f]{6}\)/.test(deities));
});

test("no retired green or teal in any component or page", () => {
  const retired = ["013f47", "025e6a", "012830", "034752", "01303a", "012a30", "003b3b", "daa520", "ff9933", "341d38"];
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(n) ? [p] : [];
    });
  for (const f of walk("src")) {
    const src = readFileSync(f, "utf8").toLowerCase().replace(/%23|#/g, "");
    for (const r of retired) assert.ok(!src.includes(r), `${r} in ${f}`);
  }
});

test("the PDF colour map equals the stylesheet, and resolves deity variables", () => {
  for (const [k, v] of Object.entries(DEITY_2027)) assert.equal(tok(`deity-${k}`), v.toLowerCase());
  assert.equal(deityColour("var(--deity-e8751f, #E8751F)"), DEITY_2027["e8751f"]);
  assert.equal(deityColour(undefined), "#341d38");
});
