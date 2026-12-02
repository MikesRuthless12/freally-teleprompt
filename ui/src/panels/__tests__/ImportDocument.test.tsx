import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ImportResult } from "../../api/types";
import { ImportDocument } from "../ImportDocument";

const h = vi.hoisted(() => ({
  scriptsCreate: vi.fn<(name: string) => Promise<void>>(),
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: () => Promise.resolve("C:/docs/talk.txt"),
}));
vi.mock("../../api/commands", () => ({
  importDocument: (): Promise<ImportResult> =>
    Promise.resolve({
      text: "Good evening.",
      suggestedName: "talk",
      report: {
        format: "txt",
        chars: 13,
        paragraphs: 1,
        dropped: [],
        truncated: false,
        itemised: true,
      } as unknown as ImportResult["report"],
    }),
  scriptsCreate: (name: string) => h.scriptsCreate(name),
  scriptsSave: () => Promise.resolve(),
  scriptsOpen: () => Promise.resolve(),
  scriptsDelete: () => Promise.resolve(),
}));

// Gemini's review, B-11 (2026-12-01): Enter in the name field imported
// without checking an import was already under way, so a second Enter made a
// second `scriptsCreate`, which failed with "already exists" over a script
// that had in fact been made.
describe("ImportDocument — Enter pressed twice", () => {
  beforeEach(() => {
    h.scriptsCreate.mockReset();
    // The first import is still being written when the second Enter comes.
    h.scriptsCreate.mockReturnValue(new Promise(() => {}));
  });

  it("imports once", async () => {
    render(<ImportDocument open={true} onClose={() => {}} onImported={() => {}} />);
    fireEvent.click(screen.getByTestId("import-choose"));
    await act(async () => {});
    const field = screen.getByTestId("import-name");
    fireEvent.keyDown(field, { key: "Enter" });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(h.scriptsCreate).toHaveBeenCalledTimes(1);
  });
});
