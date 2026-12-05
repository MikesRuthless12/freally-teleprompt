/**
 * Found 2026-12-05 by the app leg: typed quickly, the editor dropped letters
 * ("Good evening, and welcome…" kept "Goodevei,a loettelgs…"). The editor's
 * `value` is the engine's broadcast of the script, which comes back after every
 * keystroke; an echo of an older keystroke arrived after newer letters were
 * typed, and the editor redrew itself to that older text, losing them. An echo
 * of the editor's own older text never redraws over newer typing; a script
 * from anywhere else (one opened from the library) still replaces it.
 */
import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CaesuraEditor } from "../CaesuraEditor";

function type(root: HTMLElement, text: string) {
  root.textContent = text;
  fireEvent.input(root);
}

describe("the editor and the engine's echo", () => {
  it("an older echo of its own text never undoes newer typing", () => {
    const onChange = vi.fn();
    const view = render(<CaesuraEditor value="" onChange={onChange} caesuraSecs={0.75} />);
    const root = view.getByRole("textbox");
    act(() => root.focus());
    type(root, "G");
    type(root, "Go");
    type(root, "Goo");
    expect(onChange).toHaveBeenLastCalledWith("Goo");
    // The engine's echoes arrive late: first "G", then "Go".
    view.rerender(<CaesuraEditor value="G" onChange={onChange} caesuraSecs={0.75} />);
    expect(root.textContent).toBe("Goo");
    view.rerender(<CaesuraEditor value="Go" onChange={onChange} caesuraSecs={0.75} />);
    expect(root.textContent).toBe("Goo");
    view.rerender(<CaesuraEditor value="Goo" onChange={onChange} caesuraSecs={0.75} />);
    expect(root.textContent).toBe("Goo");
  });

  it("a redraw for the find highlight keeps newer typing too", () => {
    const onChange = vi.fn();
    const view = render(<CaesuraEditor value="" onChange={onChange} caesuraSecs={0.75} />);
    const root = view.getByRole("textbox");
    type(root, "Go");
    view.rerender(<CaesuraEditor value="Go" onChange={onChange} caesuraSecs={0.75} />);
    type(root, "Goo");
    // the engine has not answered "Goo" yet when the find highlight moves
    view.rerender(
      <CaesuraEditor
        value="Go"
        onChange={onChange}
        caesuraSecs={0.75}
        highlight={{ start: 0, end: 1 }}
      />,
    );
    expect(root.textContent).toBe("Goo");
  });

  it("a script from elsewhere still replaces what is shown", () => {
    const onChange = vi.fn();
    const view = render(<CaesuraEditor value="" onChange={onChange} caesuraSecs={0.75} />);
    const root = view.getByRole("textbox");
    type(root, "Act One");
    view.rerender(<CaesuraEditor value="Act Two" onChange={onChange} caesuraSecs={0.75} />);
    expect(root.textContent).toBe("Act Two");
    // and its own old text, sent back again after that, is a real change too
    view.rerender(<CaesuraEditor value="Act One" onChange={onChange} caesuraSecs={0.75} />);
    expect(root.textContent).toBe("Act One");
  });
});
