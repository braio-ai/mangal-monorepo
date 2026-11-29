import type { APIRoute } from "astro";

import { buildMangalProjectFileJsonSchema } from "@mangal/shared/mangalProjectFile";

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(buildMangalProjectFileJsonSchema(), null, 2)}\n`, {
    headers: { "Content-Type": "application/json" },
  });
