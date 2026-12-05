import { expect, pastFirstRun, test } from "./fixtures";

/** NOTHING MOVES WHILE IDLE (the fleet's rule): an idle prompter runs no endless animation and no frame loop. */
test("an idle prompter runs no endless animation and asks for no frames @app.still-while-idle", async ({
  app,
}) => {
  await pastFirstRun(app);
  await app.waitForTimeout(1_500);
  const endless = await app.evaluate(() =>
    document
      .getAnimations()
      .filter(
        (a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity,
      )
      .map((a) => (a as CSSAnimation).animationName || String(a.id)),
  );
  expect(endless).toEqual([]);
  const frames = await app.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const original = window.requestAnimationFrame.bind(window);
        let asked = 0;
        window.requestAnimationFrame = (cb) => {
          asked += 1;
          return original(cb);
        };
        setTimeout(() => {
          window.requestAnimationFrame = original;
          resolve(asked);
        }, 2_000);
      }),
  );
  expect(frames).toBe(0);
});
