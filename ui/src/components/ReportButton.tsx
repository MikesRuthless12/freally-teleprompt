import { useEffect, useState } from "react";

import { reportOpen } from "../api/commands";
import { getLocale, useT } from "../i18n/t";
import { findReport } from "../lib/report";
import { REPORT_BUTTON } from "./styles";

/**
 * "Report this" (owner, 2026-10-01): a small button beside an error the app
 * made itself — and nothing at all beside a refusal of what the operator asked
 * for.
 *
 * It goes inside an error line, given the exact words that line shows. It asks
 * Rust whether those words were the app's own failure (`report_find`); only
 * then does it draw, and pressing it asks Rust to open the signed report page
 * (`report_open`) in the operator's language. ⛔ The UI holds the id, never the
 * facts: where the app failed stays in Rust, and nothing is sent — the page
 * opens in the browser, and only the operator presses Send there.
 *
 * ⚠ **Renders nothing until Rust says yes**, so a line whose error is a
 * refusal — the common case, and every case in a build without a report key or
 * before the agreement is accepted — reads exactly as it did before this
 * existed.
 */
export function ReportButton({ message }: { message: string | null | undefined }) {
  const t = useT();
  // ⚠ Kept WITH the words it was found for: an id that arrives after the line
  // moved on to another error must never be drawn beside the new one.
  const [found, setFound] = useState<{ message: string; report: number } | null>(null);
  const [unavailable, setUnavailable] = useState<number | null>(null);

  useEffect(() => {
    if (!message) return;
    let live = true;
    void findReport(message).then((report) => {
      if (live && report !== null) setFound({ message, report });
    });
    return () => {
      live = false;
    };
  }, [message]);

  if (!message || found === null || found.message !== message) return null;
  const { report } = found;

  return (
    <>
      <button
        type="button"
        className={REPORT_BUTTON}
        data-testid="report"
        onClick={() => {
          void reportOpen(report, getLocale()).then(
            () => setUnavailable(null),
            () => setUnavailable(report),
          );
        }}
      >
        {t("report-button")}
      </button>
      {/* Said beside the button, in the line's own colour — it is part of the
          same error, not a second one. */}
      {unavailable === report && (
        <span className="ms-2" data-testid="report-unavailable">
          {t("report-unavailable")}
        </span>
      )}
    </>
  );
}
