import { assert, it } from "@effect/vitest";

import {
  repositoryPathFromRemoteUrl,
  transportSafeSourceControlErrorValue,
} from "./SourceControlProvider.ts";

it("removes URL credentials, query parameters, and fragments from error transport values", () => {
  assert.strictEqual(
    transportSafeSourceControlErrorValue(
      "https://user:secret@example.test/org/repo/pull/42?token=secret#discussion",
    ),
    "https://example.test/org/repo/pull/42",
  );
});

it.each([
  ["git@github.com:Mangal/mangal.git", "Mangal/mangal"],
  ["git@github.com:/Mangal/mangal.git", "Mangal/mangal"],
  ["github.com:Mangal/mangal.git", "Mangal/mangal"],
  ["github.com:/Mangal/mangal.git", "Mangal/mangal"],
  ["gitlab.com:Mangal/platform/mangal", "Mangal/platform/mangal"],
  ["hg::user@host:Owner/Repo.git", null],
  ["https://github.com/Mangal/mangal.git", "Mangal/mangal"],
  ["https://github.com/Mangal/mangal.git?view=compact", "Mangal/mangal"],
  ["https://github.com/Mangal/mangal.git#section", "Mangal/mangal"],
  ["C:/repos/mangal", null],
  ["file:///tmp/Mangal/mangal.git", null],
])("reads the repository path of %s", (remoteUrl, expected) => {
  assert.strictEqual(repositoryPathFromRemoteUrl(remoteUrl), expected);
});
