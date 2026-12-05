import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, pastFirstRun, scratch, test } from "./fixtures";

test("the release app starts, past the agreement and the welcome tour, into the prompter @app.start @app.eula", async ({
  app,
}) => {
  await pastFirstRun(app);
  await expect(app.getByRole("textbox").first()).toBeVisible();
});

test("it runs portable in the leg's scratch folder, never the owner's own @app.portable", async ({
  app,
}) => {
  await pastFirstRun(app);
  expect(existsSync(join(scratch, "freally-portable.txt"))).toBe(true);
  await expect
    .poll(() => existsSync(join(scratch, "FreallyData", "config", "settings.json")))
    .toBe(true);
});

test("the title bar carries the app's name as plain text, no wordmark @app.title-bar", async ({
  app,
}) => {
  await pastFirstRun(app);
  await expect(app.getByTestId("titlebar")).toContainText("Freally Teleprompt");
  await expect(app.locator("[class*='wordmark']")).toHaveCount(0);
});

test("the intro played on this first run and recorded it, so it never plays again @app.intro-first-run", async ({
  app,
}) => {
  await pastFirstRun(app);
  await expect
    .poll(() => existsSync(join(scratch, "FreallyData", "data", "splash.json")))
    .toBe(true);
});
