import { expect } from "e2e";

import { test, WEB } from "./mangal.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ mangal, app, screen }) => {
    const project = await mangal.project("demo");
    const thread = await mangal.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await mangal.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
