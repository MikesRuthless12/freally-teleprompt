import { reportFind } from "../api/commands";

/**
 * "Report this" (owner, 2026-10-01): the UI's half of `src-tauri/src/report.rs`.
 *
 * ⛔ **The UI holds an id, never the facts.** An error the UI shows is a
 * sentence; only Rust knows whether that sentence was the app's own failure
 * (`report::fault`) or a refusal of what the operator asked, and where in its
 * code it was made. So the UI asks for the id of the words it is showing
 * (`report_find`) and opens that id (`report_open`); Rust signs what it kept.
 * Nothing the webview says can change where the app failed.
 *
 * ⛔ **Nothing is sent from here, or from Rust.** Opening a report asks the
 * operating system to open the product's report page in the operator's
 * browser, and only they press Send there.
 *
 * ⚠ **A build without a report key offers nothing**: every development, CI and
 * gallery build answers `report_find` with `null`, so no button appears.
 */

/** What `String(new Error(words))` puts before the words. */
const ERROR_PREFIX = "Error: ";

/**
 * The app's failure the UI was shown as `message`: its report id, or `null` —
 * a refusal, a build that cannot report, or a backend that did not answer.
 * ⚠ Never rejects: a lookup that failed is a button that is not drawn, never a
 * second error beside the first.
 */
export async function findReport(message: string | null | undefined): Promise<number | null> {
  if (!message) return null;
  const found = await ask(message);
  // ⚠ A rejection that went through `String(error)` reads `Error: ` and then
  // Rust's words — the prefix is the UI's, so the words are asked again
  // without it. Only `Error`'s own prefix: anything else the UI adds is a
  // sentence of its own, and offering a report beside it would be a guess.
  if (found === null && message.startsWith(ERROR_PREFIX)) {
    return ask(message.slice(ERROR_PREFIX.length));
  }
  return found;
}

async function ask(message: string): Promise<number | null> {
  try {
    const report = await reportFind(message);
    return typeof report === "number" ? report : null;
  } catch {
    return null;
  }
}
