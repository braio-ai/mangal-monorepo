import { expect } from "e2e";

import { test, WEB } from "./mangal.ts";

test("An invalid host filter keeps the Issues page open", WEB, async ({ mangal, app, browser }) => {
  await mangal.project("demo");
  await mangal.open("/issues?host=true");

  await app.screenshot("issues-invalid-host");
  await expect(browser.locator("h1")).toHaveText("Issues");
});
