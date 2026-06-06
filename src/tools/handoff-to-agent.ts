import { type Static, Type } from "@sinclair/typebox";
import { AgentsRepo } from "@/src/storage/repos/agents.repo.js";
import { SessionsRepo } from "@/src/storage/repos/sessions.repo.js";
import { toolInternalError, toolRecoverableError } from "@/src/tools/core/errors.js";
import { defineTool, textToolResult } from "@/src/tools/core/types.js";

export const HANDOFF_TO_AGENT_TOOL_SCHEMA = Type.Object(
  {
    targetAgent: Type.String({
      minLength: 1,
      description:
        "Target Agent display name or id. Use an existing SubAgent/Main Agent name whenever possible.",
    }),
    context: Type.String({
      minLength: 1,
      description:
        "Relevant background and evidence the target Agent needs to understand why this is being handed off.",
    }),
    task: Type.String({
      minLength: 1,
      description: "Concrete task for the target Agent to execute unattended.",
    }),
    expectedOutput: Type.String({
      minLength: 1,
      description:
        "The exact shape of the result that should come back, including decisions, risks, next actions, or memory candidates when relevant.",
    }),
    source: Type.Optional(
      Type.String({
        minLength: 1,
        description:
          "Optional human-readable source label, such as project/customer/topic. Agent/session source is captured automatically.",
      }),
    ),
    returnTo: Type.Optional(
      Type.String({
        minLength: 1,
        description:
          'Optional return destination label. Use "CEO Office", "main", "面包", or similar to return to the main Agent chat. Default returns to the current source session.',
      }),
    ),
  },
  { additionalProperties: false },
);

export type HandoffToAgentToolArgs = Static<typeof HANDOFF_TO_AGENT_TOOL_SCHEMA>;

export function createHandoffToAgentTool() {
  return defineTool({
    name: "handoff_to_agent",
    description:
      "Hand off a concrete task, with context and expected output, to another existing Agent. The target Agent runs the task in its own conversation, and a completion notice returns to this source session/CEO Office.",
    inputSchema: HANDOFF_TO_AGENT_TOOL_SCHEMA,
    async execute(context, args) {
      const targetAgent = args.targetAgent.trim();
      const handoffContext = args.context.trim();
      const task = args.task.trim();
      const expectedOutput = args.expectedOutput.trim();
      const source = args.source?.trim() ?? null;
      const returnTo = args.returnTo?.trim() ?? null;

      if (targetAgent.length === 0) {
        throw toolRecoverableError("handoff_to_agent.targetAgent must not be empty.", {
          code: "handoff_to_agent_empty_target",
        });
      }
      if (handoffContext.length === 0 || task.length === 0 || expectedOutput.length === 0) {
        throw toolRecoverableError(
          "handoff_to_agent requires non-empty context, task, and expectedOutput.",
          {
            code: "handoff_to_agent_empty_payload",
          },
        );
      }

      const sessionsRepo = new SessionsRepo(context.storage);
      const agentsRepo = new AgentsRepo(context.storage);
      const session = sessionsRepo.getById(context.sessionId);
      if (session == null) {
        throw toolInternalError(`Source session not found: ${context.sessionId}`);
      }
      if (session.purpose !== "chat") {
        throw toolRecoverableError("handoff_to_agent is only available in chat sessions.", {
          code: "handoff_to_agent_wrong_session_purpose",
          sessionPurpose: session.purpose,
        });
      }
      if (session.ownerAgentId == null) {
        throw toolRecoverableError("handoff_to_agent requires a session owned by an agent.", {
          code: "handoff_to_agent_missing_owner_agent",
          sessionId: context.sessionId,
        });
      }

      const ownerAgent = agentsRepo.getById(session.ownerAgentId);
      if (ownerAgent == null || (ownerAgent.kind !== "main" && ownerAgent.kind !== "sub")) {
        throw toolRecoverableError("handoff_to_agent is only available to main/sub agents.", {
          code: "handoff_to_agent_wrong_agent_kind",
          agentKind: ownerAgent?.kind ?? null,
        });
      }

      if (context.runtimeControl?.handoffToAgent == null) {
        throw toolInternalError(
          "handoff_to_agent is missing host runtime control to create the cross-agent task run.",
        );
      }

      const started = await context.runtimeControl.handoffToAgent({
        sourceSessionId: context.sessionId,
        ...(context.runId == null ? {} : { sourceRunId: context.runId }),
        targetAgent,
        context: handoffContext,
        task,
        expectedOutput,
        ...(source == null ? {} : { source }),
        ...(returnTo == null ? {} : { returnTo }),
      });

      return textToolResult(
        [
          `Handed off task to "${started.targetAgentName ?? started.targetAgentId}".`,
          `Target agent id: ${started.targetAgentId}`,
          `Task run id: ${started.taskRunId}`,
          `Return target: ${started.returnToLabel}`,
          "The target Agent is now working in its own conversation. Watch for the completion notice before summarizing the result.",
        ].join("\n"),
        started,
      );
    },
  });
}
