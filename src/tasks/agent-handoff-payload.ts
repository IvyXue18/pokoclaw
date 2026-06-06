export interface AgentHandoffPayload {
  kind: "agent_handoff";
  version: 1;
  targetAgentId: string;
  targetAgentName: string | null;
  source: {
    agentId: string;
    agentName: string | null;
    sessionId: string;
    conversationId: string;
    runId: string | null;
    project: string | null;
  };
  returnTo: {
    sessionId: string;
    conversationId: string;
    label: string;
  };
  context: string;
  task: string;
  expectedOutput: string;
}

export function buildAgentHandoffPayload(input: AgentHandoffPayload): string {
  return JSON.stringify({
    kind: "agent_handoff",
    version: 1,
    targetAgentId: input.targetAgentId,
    targetAgentName: input.targetAgentName,
    source: input.source,
    returnTo: input.returnTo,
    context: input.context.trim(),
    task: input.task.trim(),
    expectedOutput: input.expectedOutput.trim(),
  } satisfies AgentHandoffPayload);
}

export function parseAgentHandoffPayload(
  inputJson: string | null | undefined,
): AgentHandoffPayload | null {
  if (inputJson == null) {
    return null;
  }
  const trimmed = inputJson.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed == null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    if (record.kind !== "agent_handoff" || record.version !== 1) {
      return null;
    }

    const targetAgentId = readRequiredString(record.targetAgentId);
    const source = readObject(record.source);
    const returnTo = readObject(record.returnTo);
    const context = readRequiredString(record.context);
    const task = readRequiredString(record.task);
    const expectedOutput = readRequiredString(record.expectedOutput);
    if (
      targetAgentId == null ||
      source == null ||
      returnTo == null ||
      context == null ||
      task == null ||
      expectedOutput == null
    ) {
      return null;
    }

    const sourceAgentId = readRequiredString(source.agentId);
    const sourceSessionId = readRequiredString(source.sessionId);
    const sourceConversationId = readRequiredString(source.conversationId);
    const returnToSessionId = readRequiredString(returnTo.sessionId);
    const returnToConversationId = readRequiredString(returnTo.conversationId);
    const returnToLabel = readRequiredString(returnTo.label);
    if (
      sourceAgentId == null ||
      sourceSessionId == null ||
      sourceConversationId == null ||
      returnToSessionId == null ||
      returnToConversationId == null ||
      returnToLabel == null
    ) {
      return null;
    }

    return {
      kind: "agent_handoff",
      version: 1,
      targetAgentId,
      targetAgentName: readOptionalString(record.targetAgentName),
      source: {
        agentId: sourceAgentId,
        agentName: readOptionalString(source.agentName),
        sessionId: sourceSessionId,
        conversationId: sourceConversationId,
        runId: readOptionalString(source.runId),
        project: readOptionalString(source.project),
      },
      returnTo: {
        sessionId: returnToSessionId,
        conversationId: returnToConversationId,
        label: returnToLabel,
      },
      context,
      task,
      expectedOutput,
    };
  } catch {
    return null;
  }
}

function readObject(value: unknown): Record<string, unknown> | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readRequiredString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readOptionalString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
