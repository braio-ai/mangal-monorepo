import {
  MANGAL_PROJECT_FILE_NAME,
  type EnvironmentId,
  type ProjectReadFileResult,
  type MangalProjectFile,
} from "@mangal/contracts";
import { parseMangalProjectFile } from "@mangal/shared/mangalProjectFile";
import { executeAtomQuery } from "@mangal/client-runtime/state/runtime";
import { AsyncResult } from "effect/reactivity";

import {
  getProjectFileQueryAtom,
  resolveProjectFileQueryData,
} from "~/components/files/projectFilesQueryState";
import { appAtomRegistry } from "~/rpc/atomRegistry";

function toMangalProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
  result: ProjectReadFileResult | null,
): MangalProjectFile | null {
  const data = resolveProjectFileQueryData(
    environmentId,
    workspaceRoot,
    MANGAL_PROJECT_FILE_NAME,
    result,
  );
  if (data === null || data.exists === false || data.truncated) return null;
  return parseMangalProjectFile(data.contents);
}

export async function readMangalProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
  signal?: AbortSignal,
): Promise<MangalProjectFile | null> {
  const result = await executeAtomQuery(
    appAtomRegistry,
    getProjectFileQueryAtom(environmentId, workspaceRoot, MANGAL_PROJECT_FILE_NAME),
    { reportDefect: false, reportFailure: false, signal },
  );
  return toMangalProjectFile(
    environmentId,
    workspaceRoot,
    result._tag === "Success" ? result.value : null,
  );
}

/** The project's mangal.json from an earlier read, or `undefined` when none has loaded yet. */
export function peekMangalProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
): MangalProjectFile | null | undefined {
  const result = appAtomRegistry.get(
    getProjectFileQueryAtom(environmentId, workspaceRoot, MANGAL_PROJECT_FILE_NAME),
  );
  return AsyncResult.isSuccess(result)
    ? toMangalProjectFile(environmentId, workspaceRoot, result.value)
    : undefined;
}
