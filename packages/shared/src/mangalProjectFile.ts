import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { MangalProjectFile, MANGAL_PROJECT_FILE_SCHEMA_URL } from "@mangal/contracts";

import { fromLenientJson } from "./schemaJson.ts";

export const MangalProjectFileFromJson = fromLenientJson(MangalProjectFile);

const decodeMangalProjectFile = Schema.decodeExit(MangalProjectFileFromJson);

export function parseMangalProjectFile(contents: string): MangalProjectFile | null {
  const decoded = decodeMangalProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildMangalProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(MangalProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: MANGAL_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}
