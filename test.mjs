import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1", port: 4199 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(15000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:4199/");
  const click = (id) =>
    page
      .locator('[data-do="' + id + '"]')
      .first()
      .click();
  await page.waitForSelector("nav button");
  await page.evaluate(() => document.fonts.ready);
  if (process.env.QA_DIR)
    await page.screenshot({
      path: process.env.QA_DIR + "/desktop.jpg",
    });
  await page.setViewportSize({ width: 390, height: 844 });
  if (process.env.QA_DIR)
    await page.screenshot({
      path: process.env.QA_DIR + "/phone.jpg",
    });
  await page.touchscreen.tap(180, 342);
  await page.waitForFunction(
    () => JSON.parse(localStorage.glowStudio || "{}").actions?.length === 1,
  );
  await click("Undo");
  await click("menu");
  await click("mode-2");
  await click("close");
  await click("menu");
  await click("mode-1");
  await click("close");
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("menu");
  await click("mode-3");
  const apply = async (name, x, y, end) => {
    await click("goal-" + name);
    const r = await page.locator("canvas").boundingBox();
    await page.mouse.move(
      r.x + (x * r.width) / 1586,
      r.y + (y * r.height) / 992,
    );
    await page.mouse.down();
    await page.mouse.move(
      r.x + (end * r.width) / 1586,
      r.y + (y * r.height) / 992,
      { steps: 16 },
    );
    await page.mouse.up();
  };
  await apply("Lipstick", 669, 525, 820);
  await click("brief");
  await apply("Shadow", 580, 320, 910);
  await click("brief");
  await apply("Blush", 576, 422, 915);
  await click("Undo");
  await click("Redo");
  await click("finish");
  console.log(await page.locator("dialog").innerText());
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  await click("close");
  await click("finish");
  await click("next");
  await click("close");
  await click("shop");
  await click("buy-0");
  await click("close");
  await page.reload();
  await page.waitForSelector("nav button");
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.glowStudio).coins),
    650,
  );
  await click("cat-Hair");
  await click("style-1");
  await click("cat-Extras");
  await click("style-1");
  await click("finish");
  const dl = page.waitForEvent("download");
  await click("download");
  console.log((await dl).suggestedFilename());
} finally {
  await browser.close();
  server.httpServer.close();
}
