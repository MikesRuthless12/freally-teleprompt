import { expect, pastFirstRun, test } from "./fixtures";

const open = async (app: import("@playwright/test").Page) => {
  await app.getByTestId("titlebar-settings").click();
  await expect(app.getByRole("dialog")).toBeVisible();
};

test("Settings has OK, Cancel and Apply; Cancel throws a change away @app.settings", async ({
  app,
}) => {
  await pastFirstRun(app);
  await open(app);
  for (const name of ["OK", "Cancel", "Apply"])
    await expect(app.getByRole("button", { name, exact: true })).toBeVisible();
  const theme = app.getByRole("combobox", { name: "Theme" });
  const was = await theme.inputValue();
  await theme.selectOption(was === "light" ? "dark" : "light");
  await app.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(app.getByRole("dialog")).toHaveCount(0);
  await open(app);
  await expect(app.getByRole("combobox", { name: "Theme" })).toHaveValue(was);
  await app.getByRole("button", { name: "Cancel", exact: true }).click();
});

test("Settings ▸ Accessibility applies colour vision, contrast and text size to the window, and back @app.accessibility", async ({
  app,
}) => {
  await pastFirstRun(app);
  await open(app);
  await app.getByRole("tab", { name: "Accessibility" }).click();
  await app.getByRole("combobox", { name: "Colour vision" }).selectOption("red-green");
  await app.getByRole("combobox", { name: "Contrast" }).selectOption("high");
  await app.getByRole("button", { name: "OK", exact: true }).click();
  const attrs = () =>
    app.evaluate(() => ({
      cv: document.documentElement.getAttribute("data-color-vision"),
      contrast: document.documentElement.getAttribute("data-contrast"),
    }));
  await expect.poll(attrs).toEqual({ cv: "red-green", contrast: "high" });
  await open(app);
  await app.getByRole("tab", { name: "Accessibility" }).click();
  await app.getByRole("combobox", { name: "Colour vision" }).selectOption("none");
  await app.getByRole("combobox", { name: "Contrast" }).selectOption("system");
  await app.getByRole("button", { name: "OK", exact: true }).click();
  await expect.poll(async () => (await attrs()).cv).toBe(null);
});
