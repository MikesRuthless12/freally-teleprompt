import { expect, test } from "@playwright/test";

import { ipcCalls, lastCall, mockTauri, waitForShell } from "./mock-ipc";

/**
 * "Report this" (owner, 2026-10-01) — the UI's half of `src-tauri/src/report.rs`.
 *
 * A report is offered only beside an error the app made itself, or after a
 * crash, and it opens the product's signed report page — the UI never holds
 * the facts, only the id Rust gave the words it is showing. The mocked bridge
 * mirrors Rust's rules (no id for a refusal, nothing before the agreement); the
 * Rust half — which errors are faults, where they were made, the signing — is
 * covered by the `src-tauri` unit tests.
 */

const SHOTS = "e2e/screenshots";

const LIBRARY = [{ name: "Opening monologue", bytes: 1840, modifiedMs: 1_760_000_000_000 }];

/** The words the mock's `openFails` rejects `scripts_open` with. */
const LOCKED = "could not open: the file is locked";

const CRASH = {
  message: "the len is 3 but the index is 7",
  location: "src-tauri/src/teleprompter.rs:212:17",
  time: 1_759_300_000,
};

test.describe("Report this", () => {
  test("the app's own failure offers Report, which opens it in the app's language", async ({
    page,
  }) => {
    await mockTauri(page, { scripts: LIBRARY, openFails: true, reportable: [LOCKED] });
    await page.goto("/");
    await page.getByRole("button", { name: "Scripts" }).click();
    await page.getByRole("button", { name: "Open", exact: true }).first().click();

    const library = page.getByTestId("script-library");
    await expect(library.getByRole("alert")).toContainText(LOCKED);
    await page.screenshot({ path: `${SHOTS}/report-button.png` });
    await library.getByTestId("report").click();
    await expect.poll(() => lastCall(page, "report_open")).toEqual({ report: 1, lang: "en" });
  });

  test("a refusal of what the operator asked offers none", async ({ page }) => {
    await mockTauri(page, { scripts: LIBRARY, reportable: [LOCKED] });
    await page.goto("/");
    await page.getByRole("button", { name: "Scripts" }).click();
    await page.getByLabel("Name a new script").fill("Opening monologue");
    await page.getByRole("button", { name: "New", exact: true }).click();

    const refusal = "a script called Opening monologue already exists";
    const library = page.getByTestId("script-library");
    await expect(library.getByRole("alert")).toContainText(refusal);
    // Asked, and told no — not simply never asked.
    await expect.poll(() => lastCall(page, "report_find")).toEqual({ message: refusal });
    await expect(library.getByTestId("report")).toHaveCount(0);
  });

  test("a build without a report key offers nothing, even beside a failure", async ({ page }) => {
    await mockTauri(page, { scripts: LIBRARY, openFails: true });
    await page.goto("/");
    await page.getByRole("button", { name: "Scripts" }).click();
    await page.getByRole("button", { name: "Open", exact: true }).first().click();

    const library = page.getByTestId("script-library");
    await expect(library.getByRole("alert")).toContainText(LOCKED);
    await expect.poll(() => lastCall(page, "report_find")).toEqual({ message: LOCKED });
    await expect(library.getByTestId("report")).toHaveCount(0);
  });

  /**
   * A report is filed only from an error the app shows or a crash — the
   * toolbar's hand-written "Report a problem" (GitHub, Gmail, e-mail) is gone.
   */
  test("the toolbar offers no hand-written report", async ({ page }) => {
    await mockTauri(page);
    await page.goto("/");
    await waitForShell(page);
    await expect(page.getByRole("button", { name: "Report a problem" })).toHaveCount(0);
    await expect(page.getByTestId("crash-banner")).toHaveCount(0);
  });
});

test.describe("the crash kept from the last run", () => {
  test("is offered, and Report sends it", async ({ page }) => {
    await mockTauri(page, { pendingCrash: CRASH });
    await page.goto("/");

    const banner = page.getByTestId("crash-banner");
    await expect(banner).toContainText("Freally Teleprompt stopped unexpectedly last time.");
    await page.screenshot({ path: `${SHOTS}/crash-banner.png` });
    await banner.getByRole("button", { name: "Report" }).click();

    await expect.poll(() => lastCall(page, "report_crash")).toEqual({ send: true, lang: "en" });
    await expect(banner).toHaveCount(0);
  });

  test("is dismissed without a report", async ({ page }) => {
    await mockTauri(page, { pendingCrash: CRASH });
    await page.goto("/");

    const banner = page.getByTestId("crash-banner");
    await banner.getByRole("button", { name: "Dismiss" }).click();

    await expect(banner).toHaveCount(0);
    await expect.poll(() => lastCall(page, "report_crash")).toEqual({ send: false, lang: "" });
  });

  /** ⛔ Nothing on, or behind, the agreement: the offer comes once it is accepted. */
  test("waits for the agreement", async ({ page }) => {
    await mockTauri(page, { eulaAccepted: false, pendingCrash: CRASH });
    await page.goto("/");

    await expect(page.getByTestId("eula-gate")).toBeVisible();
    await expect(page.getByTestId("crash-banner")).toHaveCount(0);
    expect((await ipcCalls(page)).map((call) => call.cmd)).not.toContain("report_pending");

    await page.getByRole("button", { name: "I Agree" }).click();
    await expect(page.getByTestId("crash-banner")).toBeVisible();
  });
});
