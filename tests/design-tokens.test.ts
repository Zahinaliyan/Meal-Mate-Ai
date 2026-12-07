import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/*
 * Guards for docs/Design.md:
 * 1. the colour pairs the components rely on meet WCAG AA (re-run when tokens change);
 * 2. components use tokens only: no hex/rgb colours, arbitrary colour or font-size
 *    values, or Tailwind default palette classes.
 */

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]),
);

function luminance(hex: string) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("design token contrast", () => {
  const text = 4.5;
  const nonText = 3;
  const pairs: [fg: string, bg: string, min: number][] = [
    ["forest-900", "cream-50", text],
    ["forest-900", "cream-100", text],
    ["forest-900", "sage-100", text],
    ["forest-700", "cream-50", text],
    ["forest-700", "cream-100", text],
    ["forest-700", "sage-100", text],
    ["muted", "cream-50", text],
    ["muted", "cream-100", text],
    ["white", "forest-700", text],
    ["white", "terracotta-600", text],
    ["success-text", "cream-50", text],
    ["success-text", "cream-100", text],
    ["warning-text", "cream-50", text],
    ["warning-text", "cream-100", text],
    ["danger", "cream-50", text],
    ["danger", "cream-100", text],
    ["sage-600", "cream-50", nonText],
    ["sage-600", "cream-100", nonText],
    ["forest-700", "cream-100", nonText],
  ];

  it.each(pairs)("%s on %s meets %s:1", (fg, bg, min) => {
    expect(tokens[fg], fg).toBeDefined();
    expect(tokens[bg], bg).toBeDefined();
    expect(contrast(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(min);
  });

  it("keeps the documented 'do not use' pairs below AA", () => {
    expect(contrast(tokens["white"]!, tokens["terracotta-500"]!)).toBeLessThan(text);
    expect(contrast(tokens["warning"]!, tokens["cream-50"]!)).toBeLessThan(text);
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx|ts)$/.test(name) ? [path] : [];
  });
}

const PALETTE =
  "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black)";
const FORBIDDEN: [RegExp, string][] = [
  [/#[0-9a-fA-F]{3,8}\b/, "hex colour"],
  [/\brgba?\(|\bhsla?\(|\boklch\(/, "raw colour function"],
  [/\b(?:bg|text|border|ring|outline|fill|stroke|from|to|via|decoration|shadow)-\[/, "arbitrary colour/size value"],
  [new RegExp(`\\b(?:bg|text|border|ring|outline|fill|stroke|from|to|via|decoration)-${PALETTE}(?:-\\d{2,3})?\\b`), "Tailwind default palette"],
  [/\btext-(?:xs|sm|base|lg|xl|[2-9]xl)\b/, "Tailwind default font size (use text-h1…text-caption)"],
  [/\brounded-(?:md|lg|xl|2xl|3xl)\b/, "Tailwind default radius (use rounded-sm/card/section/pill)"],
];

describe("components use design tokens only", () => {
  const files = [...sourceFiles(join(process.cwd(), "src/components")), ...sourceFiles(join(process.cwd(), "src/app"))];

  it("finds files to check", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(FORBIDDEN)("no file uses a %s (%s)", (pattern) => {
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => pattern.test(line) && !line.includes("design-tokens: allow"))
        .map(({ index }) => `${file.replace(process.cwd() + "/", "")}:${index + 1}`),
    );
    expect(offenders).toEqual([]);
  });
});
