import { expect, it } from "vite-plus/test";

import { buildMangalProjectFileJsonSchema } from "./mangalProjectFile.ts";

// `mangal.json` files point `$schema` at this file on GitHub; regenerate it with `vp test run -u`.
it("publishes the current mangal.json schema", async () => {
  await expect(
    `${JSON.stringify(buildMangalProjectFileJsonSchema(), null, 2)}\n`,
  ).toMatchFileSnapshot("../schema/mangal.json");
});
