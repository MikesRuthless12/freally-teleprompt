import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * ⛔⛔ THE NAME IN THE TITLE BAR (the owner, 2026-12-04, a fleet rule): the title
 * bar follows the theme and carries the app's name as plain text, in the app's
 * font and the theme's colours, like any desktop app (*"keep the name inside
 * the titlebar"*; asked how it should look, *"Plain text"*). Teleprompt's bar
 * drew the name in an accent gradient clipped to the letters; it is now the
 * theme's own text colour, and no wordmark anywhere.
 */

const SRC = join(__dirname, "..", "..");
const bar = readFileSync(join(SRC, "components", "TitleBar.tsx"), "utf8");

describe("the title bar's name", () => {
  it("is plain text in the theme's text colour, not a gradient", () => {
    const span = /<span[^>]*>\s*\{t\("app-name"\)\}\s*<\/span>/.exec(bar)?.[0] ?? "";
    expect(span, "the name is a span in the bar").not.toBe("");
    expect(span).toContain("text-havoc-text");
    expect(span).not.toMatch(/text-transparent|bg-clip-text|bg-gradient/);
  });

  it("is the product's name in every language (a brand is not translated)", () => {
    const dir = join(SRC, "i18n", "locales");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".ftl"))) {
      const line = /^app-name = (.*)$/m.exec(readFileSync(join(dir, file), "utf8"))?.[1];
      expect(line, file).toBe("Freally Teleprompt");
    }
  });

  it("has no wordmark anywhere in the window", () => {
    const sources = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? sources(join(dir, e.name))
          : /\.(tsx?|css)$/.test(e.name)
            ? [join(dir, e.name)]
            : [],
      );
    const left = sources(SRC).filter(
      (f) => !f.includes("__tests__") && /wordmark/i.test(readFileSync(f, "utf8")),
    );
    expect(left).toEqual([]);
  });
});
