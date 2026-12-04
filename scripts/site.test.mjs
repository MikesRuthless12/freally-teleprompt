/**
 * ⛔ The docs site's gate, run by `node --test` (no dependency).
 *
 * ▶ The site is built by the Freally site kit (`docs/kit/build.mjs`, copied
 * whole from `Freally Bugs/site-kit`), the same format as every Freally site
 * (owner, 2026-10-04). The kit's own `--check` (`npm run site:check`) already
 * fails on drift, a missing translation, a broken link, an inline script, a
 * third-party URL or an edited kit. This holds the OWNER'S rules on top of it,
 * against what the kit actually wrote:
 *
 *  - every relative link and source on every page resolves, and nothing is
 *    requested from a third party (no CDN, analytics, tracker or remote font);
 *  - the green icon on every page (never the old one), at 96px or more in the
 *    home page's hero;
 *  - dark only: no light palette, no colour-scheme query, no theme button;
 *    the Freally lime and ground, pinned;
 *  - the 18 catalogs pass the locale rules (`scripts/lib/locales.mjs`: the same
 *    keys, actually translated, no mojibake), English is exactly what the
 *    pages say, Arabic is right to left, and the ladder's pills are translated;
 *  - the owner's wording: free, forever (2026-11-30: never "free today" or
 *    "may be sold"), free software under the GNU AGPL (2026-12-04), no "Report a
 *    bug" link in the footer, and none of the words that must never be written;
 *  - the ladder and the changelog agree, a planned step never carries a version
 *    number nobody decided on, and the changelog is whole in every language.
 *
 * That nothing offers a download is `check-no-downloads.mjs`'s.
 */

import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { textOf } from "../docs/kit/markdown.mjs";
import { ROOT, SITE as DOCS, walk } from "./lib/common.mjs";
import { CODES, problems } from "./lib/locales.mjs";

const PAGES = [
  "index.html",
  "features.html",
  "documentation.html",
  "changelog.html",
];
const html = Object.fromEntries(
  PAGES.map((p) => [p, readFileSync(join(DOCS, p), "utf8")]),
);
const KIT_JS = readFileSync(join(DOCS, "kit", "kit.js"), "utf8");
const KIT_CSS = readFileSync(join(DOCS, "kit", "kit.css"), "utf8");
const SITE = JSON.parse(readFileSync(join(DOCS, "site.json"), "utf8"));
const LADDER = JSON.parse(
  readFileSync(join(DOCS, "ladder.json"), "utf8"),
).rungs;
const STATES = ["done", "planned", "goal"];

/** Without comments: a comment may name what the code refuses to do. */
const code = (source) => source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");

/** Words that are the same in every language on purpose: names and standards. */
const INVARIANT = [
  "Freally Teleprompt",
  "Freally",
  "Windows",
  "macOS",
  "Linux",
  "BPM",
  "PDF",
  "RTF",
  "Word",
  "Markdown",
  "MIDI",
  "OSC",
  "Vosk",
  "GitHub",
];

/**
 * Strings that are correctly the same as English in one language, each with
 * its reason — per locale and per key, never a blanket word list, and the
 * locale rules fail when an excuse outlives the match it excuses.
 */
const SAME_AS_ENGLISH = {};

/**
 * Changelog blocks that are correctly the same as English in one language,
 * keyed by the block's English, each with its reason.
 */
const CHANGELOG_SAME_AS_ENGLISH = {
  fr: {
    Documentation: '"Documentation" is the French word.',
  },
};

/** The Freally family's ground and lime — the apps' own, and the icon's green. */
const PALETTE = {
  "--bg-base": "#090c09",
  "--accent": "#79d920",
  "--accent-bright": "#8cf523",
};

/** The kit's ladder pills, in English: every other language says them its own way. */
const PILLS = {
  "kit.ladder.done": "Done",
  "kit.ladder.planned": "Planned",
  "kit.ladder.goal": "The goal",
};

/**
 * The three words that must never be written (owner), held as character codes
 * so they never appear literally in this repository — the way Freally
 * Flipcopy's `check-product-names.mjs` holds the word it forbids. The one
 * exception, the instrument whose name begins with the third, is allowed.
 */
const NEVER = [
  [67, 121, 109, 97, 116, 105, 99, 115],
  [66, 101, 110, 122, 111],
  [83, 116, 97, 114, 108, 105, 103, 104, 116],
].map((codes) => String.fromCharCode(...codes));
const FORBIDDEN = new RegExp(
  String.raw`\b(?:${NEVER[0]}|${NEVER[1]}|${NEVER[2]}(?! Piano))\b`,
  "i",
);

/**
 * Every site key on the pages (not the kit's `kit.*`, not the changelog's
 * blocks), with the English the markup holds — normalised exactly as the
 * kit's builder normalises it.
 */
function markupEnglish() {
  const out = new Map();
  for (const source of Object.values(html)) {
    for (const m of source.matchAll(
      /<(\w+)[^>]*?\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1\s*>/g,
    )) {
      out.set(m[2], textOf(m[3]));
    }
    for (const m of source.matchAll(
      /<(\w+)[^>]*?\sdata-i18n-html="([^"]+)"[^>]*>([\s\S]*?)<\/\1\s*>/g,
    )) {
      out.set(m[2], m[3].replace(/\s+/g, " ").trim());
    }
    for (const m of source.matchAll(
      /<\w+[^>]*data-i18n-attr="([^"]+)"[^>]*>/g,
    )) {
      for (const pair of m[1].split(",")) {
        const [attr, key] = pair.split(":").map((s) => s.trim());
        const value = new RegExp(`\\s${attr}="([^"]*)"`).exec(m[0])?.[1] ?? "";
        out.set(key, textOf(value));
      }
    }
  }
  for (const key of [...out.keys()]) {
    if (key.startsWith("kit.") || key.startsWith("changelog.")) out.delete(key);
  }
  return out;
}

const catalog = (c) =>
  JSON.parse(readFileSync(join(DOCS, "i18n", `${c}.json`), "utf8"));

/** A generated `i18n/<code>.js` catalogue script's strings. */
function script(c) {
  const source = readFileSync(join(DOCS, "i18n", `${c}.js`), "utf8");
  return JSON.parse(
    source.slice(source.indexOf("] = ") + 4, source.lastIndexOf(";")),
  );
}

describe("the docs site: files and requests", () => {
  for (const page of PAGES) {
    it(`${page} links only files that exist`, () => {
      const local = [...html[page].matchAll(/\b(?:href|src|poster)="([^"]+)"/g)]
        .map((m) => m[1])
        .filter((url) => !/^[a-z]+:|^\/\/|^#/i.test(url))
        .map((url) => url.replace(/[?#].*$/, ""));
      assert.ok(local.length > 3);
      for (const url of local) assert.ok(existsSync(join(DOCS, url)), url);
    });

    it(`${page} loads nothing from a third party`, () => {
      const loads = [
        ...html[page].matchAll(
          /<(?:script|img|video|source|iframe|link)\b[^>]*>/g,
        ),
      ].map((m) => m[0]);
      const remote = loads.filter((tag) =>
        /\b(?:src|href|poster)="(?:[a-z]+:)?\/\//i.test(tag),
      );
      assert.deepEqual(remote, []);
    });

    it(`${page} wears the green icon, never the old one`, () => {
      assert.equal(SITE.icon, "teleprompt-icon.png");
      assert.match(
        html[page],
        /<img src="teleprompt-icon\.png" alt="" width="28" height="28" \/>/,
      );
      assert.doesNotMatch(html[page], /freally-icon\.png/);
    });
  }

  it("the home page's hero shows the icon at 96px or more, from a file that big", () => {
    const sizes = [
      ...html["index.html"].matchAll(
        /<div class="hero__core"><img src="teleprompt-icon\.png" alt="" width="(\d+)" height="(\d+)" \/>/g,
      ),
    ];
    assert.equal(sizes.length, 1, "the hero has the icon");
    for (const [, w, h] of sizes)
      assert.ok(Number(w) >= 96 && Number(h) >= 96, `${w}×${h}`);
    // The PNG's own size, from its IHDR chunk: a small icon scaled up is blurred.
    const png = readFileSync(join(DOCS, "teleprompt-icon.png"));
    assert.ok(png.readUInt32BE(16) >= 96 && png.readUInt32BE(20) >= 96);
  });

  it("the kit's script builds no absolute URL to load, and nothing fetches", () => {
    for (const [name, source] of [
      ["kit/kit.js", KIT_JS],
      ["search-index.js", readFileSync(join(DOCS, "search-index.js"), "utf8")],
    ]) {
      const body = code(source);
      assert.doesNotMatch(
        body,
        /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/,
        name,
      );
      if (name === "kit/kit.js")
        assert.doesNotMatch(body, /(?:[a-z]+:)?\/\/[\w.-]+\.[a-z]{2,}/i, name);
    }
  });

  it("no page carries a script of its own", () => {
    for (const [page, source] of Object.entries(html)) {
      assert.doesNotMatch(source, /<script(?![^>]*\ssrc=)[^>]*>/, page);
      for (const [, src] of source.matchAll(/<script src="([^"]+)"/g)) {
        // kit/cursor.js: the fleet cursor, part of the kit (owner, 2026-10-23).
        assert.ok(
          ["kit/kit.js", "kit/cursor.js", "search-index.js"].includes(src),
          `${page} loads ${src}`,
        );
      }
    }
  });

  it("the stylesheet imports nothing, and its fonts are served from this site", () => {
    const css = code(KIT_CSS);
    assert.doesNotMatch(css, /@import/);
    for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+)/g)) {
      assert.ok(
        url.startsWith("data:") || !/^(?:[a-z]+:)?\/\//i.test(url),
        url,
      );
    }
    const fonts = [
      ...css.matchAll(/@font-face\s*\{[^}]*?src:\s*url\(([^)]+)\)/g),
    ];
    assert.ok(fonts.length > 0);
    for (const [, url] of fonts)
      assert.ok(existsSync(join(DOCS, "kit", url)), url);
  });

  it("links no private repository: the source code is private", () => {
    for (const file of walk(DOCS, {
      ext: new Set([".html", ".js", ".json"]),
    })) {
      assert.doesNotMatch(
        readFileSync(file, "utf8"),
        /github\.com\/MikesRuthless12/i,
        file,
      );
    }
  });
});

describe("the docs site: dark only", () => {
  it("has no light palette, no colour-scheme query and no theme button", () => {
    const css = code(KIT_CSS);
    assert.doesNotMatch(css, /prefers-color-scheme/);
    assert.doesNotMatch(css, /\[data-theme|\.light\b|theme-toggle/);
    assert.match(css, /:root \{\s*color-scheme: dark;/);
    assert.doesNotMatch(
      code(KIT_JS),
      /prefers-color-scheme|data-theme|setTheme|theme/i,
    );
    for (const [page, source] of Object.entries(html)) {
      assert.match(
        source,
        /<meta name="color-scheme" content="dark" \/>/,
        page,
      );
      assert.doesNotMatch(
        source,
        /prefers-color-scheme|data-theme|class="theme/i,
        page,
      );
    }
  });

  it("uses the Freally family's ground and lime", () => {
    const value = (name) =>
      new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i").exec(KIT_CSS)?.[1];
    for (const [name, hex] of Object.entries(PALETTE))
      assert.equal(value(name), hex, name);
    for (const [page, source] of Object.entries(html)) {
      assert.match(
        source,
        /<meta name="theme-color" content="#090c09" \/>/,
        page,
      );
    }
  });
});

describe("the docs site: the owner's wording", () => {
  // ⛔ Owner, 2026-11-30: free, forever: never "free today" or "may be sold" (this test
  // said the opposite until 2026-12-04); and free software under the GNU AGPL since 2026-12-04.
  it("says free, forever and the GNU AGPL on every page, and never that it is free only today", () => {
    for (const [page, source] of Object.entries(html)) {
      const text = textOf(source);
      assert.ok(
        text.includes(
          "Freally Teleprompt is free, forever: no paid tiers, no ads, nothing to buy.",
        ),
        page,
      );
      assert.ok(
        text.includes(
          "Free software under the GNU AGPL, version 3. © Mike Weaver. Free to use, forever.",
        ),
        page,
      );
      assert.doesNotMatch(
        text,
        /free today|free to use today|may be sold|might not be free|all rights reserved|proprietary/i,
        page,
      );
    }
    // And in every language, through the kit's own sentence.
    for (const c of CODES.filter((x) => x !== "en")) {
      assert.ok(
        script(c)["kit.price"].includes("Freally Teleprompt"),
        `${c}: kit.price`,
      );
    }
  });

  it('has no "Report a bug" link in the footer', () => {
    for (const [page, source] of Object.entries(html)) {
      const footer =
        /<footer class="footer">[\s\S]*?<\/footer>/.exec(source)?.[0] ?? "";
      assert.ok(footer !== "", `${page} has no footer`);
      assert.doesNotMatch(
        footer,
        /report/i,
        `${page}: the footer mentions a report`,
      );
      assert.doesNotMatch(
        footer,
        /href="[^"]*(?:report|bug|issue)/i,
        `${page}: the footer links a report`,
      );
    }
  });

  it("says there are no downloads, on the home page", () => {
    assert.match(
      html["index.html"],
      /data-i18n="kit\.noDownloads">There are no downloads yet/,
    );
  });

  it("never writes the forbidden words, on any page or in any language", () => {
    for (const file of walk(DOCS, {
      ext: new Set([".html", ".js", ".json", ".css", ".mjs"]),
    })) {
      assert.doesNotMatch(readFileSync(file, "utf8"), FORBIDDEN, file);
    }
    assert.doesNotMatch(
      readFileSync(join(ROOT, "CHANGELOG.md"), "utf8"),
      FORBIDDEN,
    );
  });
});

describe("the docs site: 18 languages", () => {
  const english = markupEnglish();
  const catalogs = Object.fromEntries(CODES.map((c) => [c, catalog(c)]));

  it("the picker offers exactly the 18, English first, with Arabic right to left", () => {
    const picker = [...KIT_JS.matchAll(/\{ code: '([\w-]+)'/g)].map(
      (m) => m[1],
    );
    assert.deepEqual(picker, CODES);
    assert.match(KIT_JS, /\{ code: 'ar', name: 'العربية', rtl: true \}/);
    assert.match(KIT_JS, /root\.dir = locale\.rtl === true \? 'rtl' : 'ltr';/);
  });

  it("every page has the picker", () => {
    for (const [page, source] of Object.entries(html)) {
      assert.match(
        source,
        /<select class="locale"[^>]*data-i18n-attr="aria-label:kit\.nav\.language"/,
        page,
      );
    }
  });

  it("en.json is exactly the English on the pages", () => {
    assert.deepEqual(
      Object.keys(catalogs.en).sort(),
      [...english.keys()].sort(),
    );
    for (const [key, value] of english)
      assert.equal(catalogs.en[key], value, key);
  });

  it("every pill is translated, unless it is a name", () => {
    for (const [page, source] of Object.entries(html)) {
      for (const [, list] of source.matchAll(
        /<ul class="chips">([\s\S]*?)<\/ul>/g,
      )) {
        for (const [, attrs, text] of list.matchAll(
          /<li([^>]*)>([^<]*)<\/li>/g,
        )) {
          if (/data-i18n=/.test(attrs)) continue;
          assert.ok(
            INVARIANT.includes(text.trim()),
            `${page}: the pill "${text}" is not translated`,
          );
        }
      }
    }
  });

  it('the ladder says "Done", and says it in every language', () => {
    const done = html["index.html"].match(
      /<span class="state state-done" data-i18n="kit\.ladder\.done">Done<\/span>/g,
    );
    assert.equal(done?.length, LADDER.filter((r) => r.state === "done").length);
    for (const c of CODES.filter((x) => x !== "en")) {
      const strings = script(c);
      for (const [key, english] of Object.entries(PILLS)) {
        assert.equal(typeof strings[key], "string", `${c}: ${key}`);
        assert.notEqual(
          strings[key],
          english,
          `${c}: ${key} is not translated`,
        );
      }
    }
  });

  it("the 18 catalogs pass the locale rules: same keys, translated, no mojibake", () => {
    assert.deepEqual(
      problems(catalogs, new Set(english.keys()), {
        preserved: INVARIANT,
        sameAsEnglish: SAME_AS_ENGLISH,
      }),
      [],
    );
  });

  it("each language but English has the catalogue script kit.js loads", () => {
    assert.ok(KIT_JS.includes("'i18n/' + code + '.js'"));
    for (const c of CODES.filter((x) => x !== "en")) {
      assert.ok(existsSync(join(DOCS, "i18n", `${c}.js`)), `i18n/${c}.js`);
    }
    assert.equal(
      existsSync(join(DOCS, "i18n", "en.js")),
      false,
      "English is the markup",
    );
  });

  // What is published is what git tracks: an untracked old copy on one disk is
  // never served, and is kept, not deleted (the owner's rule, 2026-11-29).
  it("nothing is left of the old hand-built site", () => {
    const tracked = execFileSync("git", ["ls-files", "--", "docs"], {
      cwd: join(DOCS, ".."),
      encoding: "utf8",
    }).split("\n");
    for (const name of ["styles.css", "site.js", "search.js"]) {
      assert.equal(tracked.includes(`docs/${name}`), false, `docs/${name}`);
    }
  });
});

/**
 * ⛔ The ladder and the changelog agree: one changelog section per released
 * rung, and a planned step never carries a version number nobody decided on.
 */
describe("the ladder and the changelog", () => {
  const changelog = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");
  const headings = [...changelog.matchAll(/^## \[([^\]]+)\]/gm)].map(
    (m) => m[1],
  );
  const versions = headings
    .filter((h) => h !== "Unreleased")
    .map((h) => `v${h}`);

  it("every rung has a known state and a unique version, and only a released or goal rung a number", () => {
    const names = LADDER.map((r) => r.version);
    assert.equal(new Set(names).size, names.length);
    for (const rung of LADDER) {
      assert.ok(STATES.includes(rung.state), `${rung.version}: ${rung.state}`);
      assert.equal(typeof rung.summary, "string");
      // ⚠ The kit shows a rung's `version` and keys its summary by it; a planned
      // step's is its name until it ships — never a number nobody decided on.
      if (rung.state === "planned")
        assert.match(rung.version, /^[a-z][a-z-]*$/, rung.version);
      else assert.match(rung.version, /^v\d+\.\d+\.\d+$/, rung.version);
    }
  });

  it("has a changelog section for every rung it calls done, and calls every release done", () => {
    const done = LADDER.filter((r) => r.state === "done").map((r) => r.version);
    for (const version of done)
      assert.ok(versions.includes(version), `CHANGELOG.md has no ${version}`);
    for (const version of versions)
      assert.ok(done.includes(version), `the ladder misses ${version}`);
  });

  it("lists each version once, newest first", () => {
    assert.equal(new Set(versions).size, versions.length);
    const order = (v) =>
      v
        .slice(1)
        .split(".")
        .map((n) => Number.parseInt(n, 10) || 0);
    const sorted = [...versions].sort((a, b) => {
      const [x, y] = [order(a), order(b)];
      for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
      return 0;
    });
    assert.deepEqual(versions, sorted);
  });

  // ⛔ The changelog in every language the site has. The kit keys each block by
  // its English and refuses a language missing one; these hold the page and the
  // translations to it.
  const CHANGELOG_I18N = join(DOCS, "i18n", "changelog");
  const blocks = JSON.parse(
    readFileSync(join(CHANGELOG_I18N, "en.json"), "utf8"),
  );

  it("keys every heading, paragraph and item on the page, and en.json is exactly those", () => {
    const page = html["changelog.html"];
    const body = page.slice(
      page.indexOf('<div class="releases">'),
      page.indexOf("</main>"),
    );
    assert.ok(body.length > 0);
    const unkeyed = [...body.matchAll(/<(h[2-6]|p|li)(\s[^>]*)?>/g)]
      .filter((m) => !/\sdata-i18n-html="/.test(m[2] ?? ""))
      .map((m) => m[0]);
    assert.deepEqual(unkeyed, []);
    const keys = new Set(
      [...body.matchAll(/data-i18n-html="([^"]+)"/g)].map((m) => m[1]),
    );
    assert.deepEqual([...keys].sort(), Object.keys(blocks).sort());
  });

  it("is translated whole in every language, keeping its code, link targets and bold", () => {
    const spans = (s) => (s.match(/`[^`]+`/g) ?? []).sort();
    const targets = (s) =>
      [...s.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).sort();
    const bolds = (s) => (s.match(/\*\*/g) ?? []).length;
    for (const c of CODES.filter((x) => x !== "en")) {
      const translated = JSON.parse(
        readFileSync(join(CHANGELOG_I18N, `${c}.json`), "utf8"),
      );
      assert.deepEqual(
        Object.keys(translated).sort(),
        Object.keys(blocks).sort(),
        `${c}: the keys of en.json`,
      );
      const excused = CHANGELOG_SAME_AS_ENGLISH[c] ?? {};
      for (const [key, english] of Object.entries(blocks)) {
        const text = translated[key];
        assert.equal(typeof text, "string", `${c} ${key}`);
        assert.ok(text.trim() !== "", `${c} ${key} is empty`);
        assert.ok(
          text !== english || english in excused,
          `${c} ${key} is not translated`,
        );
        assert.deepEqual(
          spans(text),
          spans(english),
          `${c} ${key}: code spans`,
        );
        assert.deepEqual(
          targets(text),
          targets(english),
          `${c} ${key}: link targets`,
        );
        assert.equal(bolds(text), bolds(english), `${c} ${key}: bold`);
      }
      for (const english of Object.keys(excused)) {
        const key = Object.keys(blocks).find((k) => blocks[k] === english);
        assert.ok(
          key !== undefined && translated[key] === english,
          `${c}: the excuse for "${english}" is stale`,
        );
      }
    }
  });

  it("is filled by kit.js as HTML, and given back its English", () => {
    assert.ok(KIT_JS.includes("querySelectorAll('[data-i18n-html]')"));
    assert.match(KIT_JS, /strings === null \? englishMarkup :/);
    assert.match(KIT_JS, /\.innerHTML = markup;/);
  });
});
