import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, pastFirstRun, scratch, test } from "./fixtures";

const file = (name: string) => join(scratch, "FreallyData", "data", "scripts", `${name}.ftscript`);
const openLibrary = async (app: Page) => {
  const library = app.getByTestId("script-library");
  if (!(await library.isVisible()))
    await app.getByRole("button", { name: "Scripts", exact: true }).click();
  await expect(library).toBeVisible();
  return library;
};
// A script's row: the box that holds its name and its own buttons.
const rowOf = (app: Page, name: string) =>
  app
    .getByTestId("script-library")
    .locator("div")
    .filter({
      hasText: new RegExp(`^${name}`),
      has: app.getByRole("button", { name: "Rename", exact: true }),
    })
    .last();

test("the Scripts library makes, renames and deletes a script, in the portable scripts folder @library.scripts", async ({
  app,
}) => {
  await pastFirstRun(app);
  let library = await openLibrary(app);
  await library.getByRole("textbox", { name: "Name a new script" }).fill("Leg script");
  await library.getByRole("button", { name: "New", exact: true }).click();
  // Creating also opens it as the current script; the library stays open.
  await expect.poll(() => existsSync(file("Leg script"))).toBe(true);

  library = await openLibrary(app);
  await rowOf(app, "Leg script").getByRole("button", { name: "Rename", exact: true }).click();
  const field = library.getByRole("textbox", { name: "Rename" });
  await field.fill("Leg script renamed");
  await field.press("Enter");
  await expect.poll(() => existsSync(file("Leg script renamed"))).toBe(true);
  expect(existsSync(file("Leg script"))).toBe(false);

  const renamed = rowOf(app, "Leg script renamed");
  await renamed.getByRole("button", { name: "Delete", exact: true }).click();
  // Asked first: the row now holds the question, not its buttons.
  await library.getByRole("button", { name: "Yes", exact: true }).click();
  await expect.poll(() => existsSync(file("Leg script renamed"))).toBe(false);
  await app.keyboard.press("Escape");
});
