import {
  MANGAL_PROJECT_FILE_NAME,
  type EnvironmentId,
  type MangalProjectFile,
  type MangalProjectFileScript,
} from "@mangal/contracts";
import { parseMangalProjectFile } from "@mangal/shared/mangalProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<MangalProjectFileScript> = [];

export interface MangalProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: MangalProjectFile | null;
  scripts: ReadonlyArray<MangalProjectFileScript>;
  refresh: () => void;
}

export function useMangalProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): MangalProjectFileState {
  const query = useProjectFileQuery(
    environmentId,
    cwd ?? "",
    MANGAL_PROJECT_FILE_NAME,
    cwd !== null,
  );
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  const refresh = query.refresh;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
      refresh,
    } as const;
  }
  const file = parseMangalProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
