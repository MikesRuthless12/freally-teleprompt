import { expect, pastFirstRun, test } from "./fixtures";

test("Find and replace counts the matches, steps through them and replaces them all @editor.find-replace", async ({
  app,
}) => {
  await pastFirstRun(app);
  const editor = app.getByRole("textbox", { name: "Script" });
  await editor.click();
  await app.keyboard.press("Control+A");
  await app.keyboard.type("Red sky at night. Red sky in the morning. A red flag.");

  await app.getByTestId("toolbar-find").click();
  const panel = app.getByTestId("find-replace");
  await expect(panel).toBeVisible();
  await panel.getByTestId("find-query").fill("red");
  await expect(panel.getByTestId("find-count")).toHaveText("1 of 3");
  await panel.getByTestId("find-next").click();
  await expect(panel.getByTestId("find-count")).toHaveText("2 of 3");

  // Match case: only the lower-case one.
  await panel.getByTestId("find-case").check();
  await expect(panel.getByTestId("find-count")).toHaveText("1 of 1");
  await panel.getByTestId("find-case").uncheck();

  await panel.getByTestId("find-replacement").fill("Blue");
  await panel.getByTestId("find-replace-all").click();
  await expect(panel.getByTestId("find-count")).toHaveText("Replaced 3");
  await expect(editor).toContainText("Blue sky at night. Blue sky in the morning. A Blue flag.");
  await app.keyboard.press("Escape");
});
