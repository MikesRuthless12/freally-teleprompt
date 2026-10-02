import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PendingCrash } from "../../api/types";
import { getLocale } from "../../i18n/t";
import { findReport } from "../../lib/report";
import { CrashBanner } from "../CrashBanner";
import { ReportButton } from "../ReportButton";

// The four report commands are the only thing these do to the outside world,
// so they are what is stubbed — each test says what Rust would answer.
const reportFind = vi.fn<(message: string) => Promise<number | null>>();
const reportOpen = vi.fn<(report: number, lang: string) => Promise<void>>();
const reportPending = vi.fn<() => Promise<PendingCrash | null>>();
const reportCrash = vi.fn<(send: boolean, lang: string) => Promise<void>>();
vi.mock("../../api/commands", () => ({
  reportFind: (message: string) => reportFind(message),
  reportOpen: (report: number, lang: string) => reportOpen(report, lang),
  reportPending: () => reportPending(),
  reportCrash: (send: boolean, lang: string) => reportCrash(send, lang),
}));

/** Rust's answer for a ledger holding `faults` (words → id): a refusal is null. */
const ledger = (faults: Record<string, number>) => (message: string) =>
  Promise.resolve(faults[message] ?? null);

beforeEach(() => {
  reportFind.mockReset();
  reportOpen.mockReset();
  reportPending.mockReset();
  reportCrash.mockReset();
  reportFind.mockImplementation(ledger({}));
  reportOpen.mockResolvedValue(undefined);
  reportPending.mockResolvedValue(null);
  reportCrash.mockResolvedValue(undefined);
});

describe("findReport — the id of the words the UI shows", () => {
  it("is Rust's id for an app failure, and null for a refusal or no words", async () => {
    reportFind.mockImplementation(ledger({ "could not save settings: denied": 3 }));
    expect(await findReport("could not save settings: denied")).toBe(3);
    expect(await findReport("a script called Take 1 already exists")).toBeNull();
    expect(await findReport("")).toBeNull();
    expect(await findReport(null)).toBeNull();
    expect(reportFind).toHaveBeenCalledTimes(2);
  });

  it("asks again without the UI's own `Error: ` prefix — and only that prefix", async () => {
    reportFind.mockImplementation(ledger({ "could not open the link": 9 }));
    expect(await findReport("Error: could not open the link")).toBe(9);
    expect(await findReport("Failed: could not open the link")).toBeNull();
  });

  it("never rejects: a lookup that failed is a button that is not drawn", async () => {
    reportFind.mockRejectedValue("no backend");
    expect(await findReport("anything")).toBeNull();
    reportFind.mockResolvedValue("7" as unknown as number);
    expect(await findReport("anything")).toBeNull();
  });
});

/**
 * ⛔ Owner, 2026-10-01: a report is offered beside an error that is the app's
 * own failure — one Rust kept an id for — and never beside a refusal.
 */
describe("ReportButton", () => {
  it("offers nothing beside a refusal, or beside no error at all", async () => {
    const { rerender } = render(<ReportButton message="a script called X already exists" />);
    await waitFor(() => expect(reportFind).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<ReportButton message={null} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(reportFind).toHaveBeenCalledTimes(1);
  });

  it("opens the failure Rust kept under the id it gave, in the app's language", async () => {
    reportFind.mockImplementation(ledger({ "could not save Take 1: denied": 4 }));
    render(<ReportButton message="could not save Take 1: denied" />);
    fireEvent.click(await screen.findByRole("button", { name: "Report" }));
    await waitFor(() => expect(reportOpen).toHaveBeenCalledWith(4, getLocale()));
    expect(screen.queryByText("The report page could not be opened.")).toBeNull();
  });

  it("says so when the report page could not be opened", async () => {
    reportFind.mockImplementation(ledger({ "the importer could not be started": 5 }));
    reportOpen.mockRejectedValue("the report page could not be opened");
    render(<ReportButton message="the importer could not be started" />);
    fireEvent.click(await screen.findByRole("button", { name: "Report" }));
    expect(await screen.findByText("The report page could not be opened.")).toBeInTheDocument();
  });

  /** An id that arrives after the line moved on must not be drawn beside the new error. */
  it("never draws an id beside words it was not found for", async () => {
    let answer: (id: number) => void = () => undefined;
    reportFind.mockImplementation((message) =>
      message === "first failure"
        ? new Promise<number>((resolve) => (answer = resolve))
        : Promise.resolve(null),
    );
    const { rerender } = render(<ReportButton message="first failure" />);
    rerender(<ReportButton message="a later refusal" />);
    await act(async () => answer(1));
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("CrashBanner — the crash kept from the last run", () => {
  const crash: PendingCrash = {
    message: "the len is 3 but the index is 7",
    location: "src-tauri/src/teleprompter.rs:212:17",
    time: 1_759_300_000,
  };

  it("is not offered when nothing was kept, or by a build that cannot report", async () => {
    render(<CrashBanner />);
    await waitFor(() => expect(reportPending).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("crash-banner")).toBeNull();
  });

  it("is offered, and Report sends it (`report_crash` with send)", async () => {
    reportPending.mockResolvedValue(crash);
    render(<CrashBanner />);
    const banner = await screen.findByTestId("crash-banner");
    expect(banner).toHaveAttribute("role", "alert");
    expect(banner).toHaveTextContent("Freally Teleprompt stopped unexpectedly last time.");
    fireEvent.click(screen.getByRole("button", { name: "Report" }));
    await waitFor(() => expect(screen.queryByTestId("crash-banner")).toBeNull());
    expect(reportCrash).toHaveBeenCalledWith(true, getLocale());
  });

  it("is dismissed without a report (`report_crash` without send)", async () => {
    reportPending.mockResolvedValue(crash);
    render(<CrashBanner />);
    fireEvent.click(await screen.findByRole("button", { name: "Dismiss" }));
    expect(screen.queryByTestId("crash-banner")).toBeNull();
    expect(reportCrash).toHaveBeenCalledWith(false, "");
  });

  it("says so, and stays, when the report page could not be opened", async () => {
    reportPending.mockResolvedValue(crash);
    reportCrash.mockRejectedValue("the report page could not be opened");
    render(<CrashBanner />);
    fireEvent.click(await screen.findByRole("button", { name: "Report" }));
    expect(await screen.findByText("The report page could not be opened.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });
});
