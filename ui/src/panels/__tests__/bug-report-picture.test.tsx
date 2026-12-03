import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * ⛔ The owner, 2026-12-03: the same picture in the GitHub issue and the email,
 * copied automatically when the person sends a report. The dialog steps aside,
 * the app's own window goes on the clipboard, and only then is the issue opened;
 * the dialog then says the picture is waiting to be pasted.
 */
const calls: Array<{ cmd: string; args: unknown }> = [];

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (cmd: string, args?: unknown) => {
    calls.push({ cmd, args });
    switch (cmd) {
      case "bug_report_build":
        return Promise.resolve({ text: "the report", url: "https://github.com/x/y/issues/new" });
      case "bug_report_picture":
        return Promise.resolve(true);
      default:
        return Promise.resolve(null);
    }
  },
}));

import { BugReportDialog } from "../BugReport";

describe("Report a problem: a picture of the window", () => {
  beforeEach(() => {
    calls.length = 0;
  });

  it("takes the picture before the issue opens, then says it is waiting", async () => {
    render(
      <BugReportDialog
        open
        pendingCrash={null}
        onCrashDismissed={() => undefined}
        onClose={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open a GitHub issue" }));
    await screen.findByText(/A picture of this window is on your clipboard/);
    await waitFor(() => expect(calls.some((c) => c.cmd === "open_url")).toBe(true));
    const picture = calls.findIndex((c) => c.cmd === "bug_report_picture");
    const build = calls.findIndex(
      (c) => c.cmd === "bug_report_build" && (c.args as { target?: string })?.target === "github",
    );
    expect(picture).toBeGreaterThanOrEqual(0);
    expect(build).toBeGreaterThan(picture);
  });
});
