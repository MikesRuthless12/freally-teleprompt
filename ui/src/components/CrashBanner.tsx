import { useEffect, useState } from "react";

import { reportCrash, reportPending } from "../api/commands";
import type { PendingCrash } from "../api/types";
import { getLocale, useT } from "../i18n/t";
import { BUTTON, PRIMARY } from "./styles";

/**
 * The crash kept from the last run (owner, 2026-10-01). A dying app is no place
 * to open a browser, so the panic hook only kept it (`freally_report::crash`),
 * and the next launch says so — once the agreement is accepted: this renders
 * inside the operator shell, never over the gate — with **Report**
 * (`report_crash` with `send`: Rust opens the signed report page) and
 * **Dismiss** (forgotten).
 *
 * A strip, not a dialog: it takes no launch slot from the tour or the update
 * check, and the operator can get on with the script with it still there.
 * Nothing is shown in a build that cannot report (`report_pending` answers
 * `null`).
 */
export function CrashBanner() {
  const t = useT();
  const [crash, setCrash] = useState<PendingCrash | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let live = true;
    reportPending().then(
      (pending) => {
        if (live) setCrash(pending ?? null);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);

  if (!crash) return null;

  // Reported is dismissed: Rust forgets the kept crash once its page opened. A
  // page that could not open keeps both, to try again.
  const report = () =>
    reportCrash(true, getLocale()).then(
      () => setCrash(null),
      () => setUnavailable(true),
    );
  // Dismissed is dismissed, whether or not Rust heard.
  const dismiss = () => {
    setCrash(null);
    void reportCrash(false, "").catch(() => undefined);
  };

  return (
    <div
      role="alert"
      data-testid="crash-banner"
      className="flex items-center gap-2 border-b border-white/15 bg-white/5 px-3 py-2 text-[11px]"
    >
      <p className="m-0 flex-1">
        {unavailable ? t("report-unavailable") : t("report-crashed")}
      </p>
      <button
        type="button"
        className={PRIMARY}
        data-testid="crash-report"
        onClick={() => void report()}
      >
        {t("report-button")}
      </button>
      <button type="button" className={BUTTON} data-testid="crash-dismiss" onClick={dismiss}>
        {t("report-dismiss")}
      </button>
    </div>
  );
}
