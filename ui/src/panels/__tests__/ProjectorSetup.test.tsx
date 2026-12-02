import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DisplayInfo } from "../../api/types";
import { ProjectorSetup } from "../ProjectorSetup";

const h = vi.hoisted(() => ({
  displays: [] as DisplayInfo[],
  projectorOpen: vi.fn<(title: string, index: number | null, fill: boolean) => Promise<void>>(() =>
    Promise.resolve(),
  ),
}));
vi.mock("../../api/commands", () => ({
  listDisplays: () => Promise.resolve(h.displays),
  projectorOpen: (title: string, index: number | null, fill: boolean) =>
    h.projectorOpen(title, index, fill),
  teleprompterSetMirror: () => Promise.resolve(),
}));

const screenOf = (index: number): DisplayInfo => ({
  index,
  name: `Monitor ${index}`,
  width: 1920,
  height: 1080,
  primary: index === 0,
});

// Gemini's review, B-12 (2026-12-01): a monitor chosen before, then unplugged
// before the dialog was opened again, left its index chosen while the list
// showed "Windowed", and Open sent the projector to a display that was gone.
describe("ProjectorSetup — a display no longer plugged in", () => {
  beforeEach(() => h.projectorOpen.mockClear());

  it("goes back to Windowed when the chosen display is gone", async () => {
    h.displays = [screenOf(0), screenOf(1)];
    const view = render(<ProjectorSetup open={true} mirror={false} onClose={() => {}} />);
    await act(async () => {});
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } });

    view.rerender(<ProjectorSetup open={false} mirror={false} onClose={() => {}} />);
    h.displays = [screenOf(0)];
    view.rerender(<ProjectorSetup open={true} mirror={false} onClose={() => {}} />);
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    expect(h.projectorOpen).toHaveBeenCalledTimes(1);
    expect(h.projectorOpen.mock.calls[0][1]).toBeNull();
  });
});
