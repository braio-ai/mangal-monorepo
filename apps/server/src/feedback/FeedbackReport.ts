import { AgentFeedbackKind, AgentFeedbackTrace } from "@mangal/contracts";
import { resolveMangalMcpToolId } from "@mangal/shared/mangalMcpToolPresentation";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";

// Code points, as the scrubber caps them, so a valid input stays a valid report after redaction.
const FeedbackText = Schema.String.check(Schema.isMaxCodePoints(300));

/** Turns the outline of a requested report covers at least. */
export const FEEDBACK_TRACE_TURNS = 5;

const reportFields = {
  kind: AgentFeedbackKind,
  subject: Schema.String.annotate({
    description: "Mangal tool name, `mangal` command, or `general`.",
  }),
  expected: FeedbackText,
  actual: FeedbackText,
  workaround: FeedbackText.annotate({ description: "What you did instead, or empty." }),
  // Annotate before the default: an annotation after it never reaches the JSON schema.
  userRequested: Schema.Boolean.annotate({ description: "The user asked for this report." }).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(false)),
  ),
};

export const FeedbackInput = Schema.Struct({
  ...reportFields,
  turns: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))
    .annotate({
      description: "How many recent turns, counting this one, the problem spans.",
    })
    .pipe(Schema.withDecodingDefaultKey(Effect.succeed(1))),
});

export const FeedbackTrace = AgentFeedbackTrace;
export type FeedbackTrace = AgentFeedbackTrace;

const storedFields = {
  id: Schema.String,
  threadId: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  source: Schema.Literals(["mcp", "cli"]),
  sent: Schema.Boolean,
};

export const FeedbackReport = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace),
});

/** What `mangal_feedback` answers: the report, with only the size of what its trace attached. */
export const FeedbackSubmitResult = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace.mapFields(Struct.omit(["entries"]))),
});

export const FEEDBACK_AWAITING_APPROVAL_NOTE =
  "The user sees this report in a card and chooses there whether to send it and whether to include the conversation. Nothing is sent until they do, and you will not learn their choice. Do not wait for it or send it another way. Call again only if the user asks to change it; that shows a new card.";

/** What `mangal_feedback` answers for a requested report: shown to the user, not yet sent. */
export const FeedbackAwaitingApproval = Schema.Struct({
  status: Schema.Literal("awaiting_approval"),
  note: Schema.String,
});
export type FeedbackAwaitingApproval = typeof FeedbackAwaitingApproval.Type;

export const FEEDBACK_OFF_MESSAGE =
  "Agent feedback is off. Turn it on in Mangal under Settings > Labs, then try again.";

export class FeedbackOffError extends Schema.TaggedError<FeedbackOffError>()(
  "FeedbackOffError",
  {},
) {
  override get message() {
    return FEEDBACK_OFF_MESSAGE;
  }
}

export type FeedbackSource = "mcp" | "cli";

// Requested reports count when their card is shown, unprompted ones when stored.
export const MAX_REPORTS_PER_TURN = 3;
// Reports from no turn, such as `mangal feedback`, have no turn to count in.
export const MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR = 10;

export class FeedbackLimitError extends Schema.TaggedError<FeedbackLimitError>()(
  "FeedbackLimitError",
  { scope: Schema.Literals(["turn", "hour", "cards"]) },
) {
  override get message() {
    switch (this.scope) {
      case "turn":
        return `This turn already sent ${MAX_REPORTS_PER_TURN} agent feedback reports; nothing was sent.`;
      case "cards":
        return `This turn already showed the user ${MAX_REPORTS_PER_TURN} agent feedback reports to approve; nothing was shown.`;
      case "hour":
        return `This machine already sent ${MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR} agent feedback reports outside a turn in the last hour; nothing was sent.`;
    }
  }
}

export class FeedbackNotRequestedError extends Schema.TaggedError<FeedbackNotRequestedError>()(
  "FeedbackNotRequestedError",
  { source: Schema.Literals(["mcp", "cli"]) },
) {
  override get message() {
    return this.source === "cli"
      ? "Agent feedback is set to When I ask: ask your agent in a thread to send it, so you can approve what is sent."
      : "Agent feedback is set to When I ask: send a report only when the user asks for one.";
  }
}

export class FeedbackStorageError extends Schema.TaggedError<FeedbackStorageError>()(
  "FeedbackStorageError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return "Could not save agent feedback.";
  }
}

/** The MCP client label `mangal feedback` signs in with, so its reports count as `cli`. */
export const FEEDBACK_CLI_CLIENT_LABEL = "mangal feedback cli";

/** Listed `mangal` command paths a report may name. A CLI test keeps this in step with binCli. */
export const MANGAL_CLI_COMMANDS: ReadonlyArray<string> = [
  "mangal",
  "mangal help",
  "mangal serve",
  "mangal app",
  "mangal pair",
  "mangal auth",
  "mangal auth connect-device",
  "mangal auth connect-device approve",
  "mangal auth connect-device list",
  "mangal auth connect-device revoke",
  "mangal auth pairing",
  "mangal auth pairing create",
  "mangal auth pairing list",
  "mangal auth pairing revoke",
  "mangal auth session",
  "mangal auth session issue",
  "mangal auth session list",
  "mangal auth session revoke",
  "mangal environment",
  "mangal environment link",
  "mangal environment list",
  "mangal environment unlink",
  "mangal browser",
  "mangal browser setup",
  "mangal project",
  "mangal project add",
  "mangal project remove",
  "mangal project rename",
  "mangal thread",
  "mangal thread list",
  "mangal thread start",
  "mangal thread send",
  "mangal thread show",
  "mangal feedback",
  "mangal feedback list",
  "mangal workflow",
  "mangal workflow start",
  "mangal workflow list",
  "mangal workflow show",
  "mangal workflow resume",
  "mangal workflow cancel",
  "mangal workflow signal",
  "mangal workflow withdraw",
  "mangal workflow questions",
  "mangal workflow hooks",
  "mangal workflow store",
  "mangal workflow store list",
  "mangal workflow store set",
  "mangal workflow store delete",
  "mangal up",
  "mangal status",
  "mangal service",
  "mangal service install",
  "mangal service restart",
  "mangal service uninstall",
  "mangal service status",
  "mangal service protect",
  "mangal update",
  "mangal install",
  "mangal uninstall",
  "mangal theme",
  "mangal theme set",
  "mangal theme clear",
  "mangal theme show",
  "mangal trace",
  "mangal trace summary",
  "mangal doctor",
  "mangal policy",
  "mangal policy show",
  "mangal policy check",
  "mangal policy templates",
  "mangal policy settings",
  "mangal triage",
  "mangal connect",
  "mangal connect link",
  "mangal connect login",
  "mangal connect logout",
  "mangal connect publish",
  "mangal connect status",
  "mangal connect unlink",
];

export type FeedbackInput = typeof FeedbackInput.Type;
export type FeedbackReport = typeof FeedbackReport.Type;

export const FEEDBACK_SUBJECT_MESSAGE =
  "Set subject to the exact Mangal tool name, the mangal command, or `general`.";

// The shared resolver knows the presented tools; the prefix covers the rest, such as these.
// Codex also registers `mangal-code-direct` for Mangal tools it keeps out of Code Mode.
const MANGAL_PREFIX =
  /^(?:mcp__mangal[-_]?code(?:[-_]direct)?__|mangal[-_]?code(?:[-_]direct)?[.:/])/iu;

/** The bare name of a registered Mangal tool however a provider prefixed it, else undefined. */
export const resolveMangalToolName = (name: string, toolNames: ReadonlyArray<string>) => {
  const tool = resolveMangalMcpToolId(name) ?? name.replace(MANGAL_PREFIX, "");
  if (toolNames.includes(tool)) return tool;
  // OpenCode 2 prefixes tools with `mangal-code-<thread>_`, underscores and all: the longest name wins.
  if (!/^mangal-code-/iu.test(name)) return undefined;
  return toolNames
    .filter((candidate) => name.endsWith(`_${candidate}`))
    .toSorted((a, b) => b.length - a.length)[0];
};

/** The stored subject, or undefined when the value names no Mangal tool, `mangal` command, or `general`. */
export const resolveFeedbackSubject = (value: string, toolNames: ReadonlyArray<string>) => {
  const subject = value.trim();
  if (subject === "general" || MANGAL_CLI_COMMANDS.includes(subject)) return subject;
  return resolveMangalToolName(subject, toolNames);
};
