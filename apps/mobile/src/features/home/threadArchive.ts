import {
  threadRuntimeCanArchive,
  type ThreadRuntimeSummary,
} from "@mangal/client-runtime/state/models";

export function threadCanArchive(runtime: ThreadRuntimeSummary | null | undefined): boolean {
  return threadRuntimeCanArchive(runtime);
}
