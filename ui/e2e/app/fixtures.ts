/**
 * The app leg's one fixture: the release app's main window, over CDP, with the
 * guard. Every test fails on a console error, an uncaught exception or an
 * unhandled rejection in the window, named, so nothing slips through.
 */
import { chromium, expect, test as base, type Page } from "@playwright/test";

const port = process.env.TELEPROMPT_CDP_PORT;
export const scratch = process.env.TELEPROMPT_APP_SCRATCH ?? "";

/** The window that is the prompter (not the intro, not the projector). */
async function mainWindow(): Promise<Page> {
  if (!port)
    throw new Error("TELEPROMPT_CDP_PORT is not set: run the leg through scripts/e2e-app.mjs");
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const deadline = Date.now() + 30_000;
  for (;;) {
    for (const context of browser.contexts()) {
      for (const page of context.pages()) {
        const url = page.url();
        if (
          /index\.html|tauri\.localhost\/?$|localhost\/?$/.test(url) &&
          !/splash|projector/.test(url)
        )
          return page;
      }
    }
    if (Date.now() > deadline) {
      const seen = browser.contexts().flatMap((c) => c.pages().map((p) => p.url()));
      throw new Error(`no main window among: ${seen.join(", ")}`);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}

export const test = base.extend<{ app: Page }>({
  // Playwright reads a fixture's needs from its first parameter's pattern: none here.
  // eslint-disable-next-line no-empty-pattern
  app: async ({}, provide, info) => {
    const page = await mainWindow();
    const faults: string[] = [];
    const onConsole = (m: { type(): string; text(): string }) => {
      if (m.type() === "error") faults.push(`console: ${m.text()}`);
    };
    const onError = (e: Error) => faults.push(`uncaught: ${e.message}`);
    page.on("console", onConsole);
    page.on("pageerror", onError);
    await provide(page);
    page.off("console", onConsole);
    page.off("pageerror", onError);
    if (faults.length && info.status === "passed") {
      throw new Error(`the guard caught ${faults.length} fault(s):\n${faults.join("\n")}`);
    }
  },
});

export { expect };

/** Past the first-run gates (the agreement, then the welcome tour), once. */
export async function pastFirstRun(app: Page): Promise<void> {
  const agree = app.getByRole("button", { name: "I Agree" });
  if (await agree.isVisible().catch(() => false)) {
    // I Agree waits for the reader to reach the end: every scrolling box is
    // read to its foot (Teleprompt's gate is a plain one, not yet the kit's).
    await expect
      .poll(async () => {
        await app.evaluate(() => {
          for (const el of Array.from(document.querySelectorAll<HTMLElement>("*"))) {
            if (
              el.scrollHeight > el.clientHeight + 1 &&
              getComputedStyle(el).overflowY !== "visible"
            ) {
              el.scrollTop = el.scrollHeight;
              el.dispatchEvent(new Event("scroll"));
            }
          }
        });
        return agree.isEnabled();
      })
      .toBe(true);
    await agree.click();
  }
  const skip = app.getByRole("button", { name: "Skip", exact: true });
  if (await skip.isVisible({ timeout: 3_000 }).catch(() => false)) await skip.click();
  await expect(app.getByTestId("titlebar")).toBeVisible();
}
