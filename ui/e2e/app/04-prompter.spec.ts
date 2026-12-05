import { expect, pastFirstRun, test } from "./fixtures";

// The editor is a rich text box (contenteditable), named by its "Script" label.
const editorOf = (app: import("@playwright/test").Page) =>
  app.getByRole("textbox", { name: "Script" });

test("a script typed into the editor stays there @editor.type", async ({ app }) => {
  await pastFirstRun(app);
  const editor = editorOf(app);
  await editor.click();
  await app.keyboard.press("Control+A");
  await app.keyboard.type("Good evening, and welcome to the leg's own script.");
  await expect(editor).toContainText("welcome to the leg's own script");
});

test("Play starts the prompter and Pause stops it @transport.play-pause", async ({ app }) => {
  await pastFirstRun(app);
  const editor = editorOf(app);
  if (!((await editor.textContent()) ?? "").trim()) {
    await editor.click();
    await app.keyboard.type("A line to scroll, and another.");
  }
  await app.getByRole("button", { name: "Play", exact: true }).first().click();
  await expect(app.getByRole("button", { name: "Pause", exact: true }).first()).toBeVisible();
  await app.getByRole("button", { name: "Pause", exact: true }).first().click();
  await expect(app.getByRole("button", { name: "Play", exact: true }).first()).toBeVisible();
});
