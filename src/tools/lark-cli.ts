import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { promisify } from "node:util";
import { type Static, Type } from "@sinclair/typebox";
import { toolRecoverableError } from "@/src/tools/core/errors.js";
import { defineTool, textToolResult } from "@/src/tools/core/types.js";

const execFileAsync = promisify(execFile);
const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_RESULT_MAX_CHARS = 48_000;

const LARK_CLI_OUTPUT_FORMAT_SCHEMA = Type.Union([
  Type.Literal("json"),
  Type.Literal("pretty"),
  Type.Literal("table"),
  Type.Literal("ndjson"),
  Type.Literal("csv"),
]);

const LARK_CLI_IDENTITY_SCHEMA = Type.Union([Type.Literal("user"), Type.Literal("bot")]);
const LARK_CLI_API_IDENTITY_SCHEMA = Type.Union([
  Type.Literal("user"),
  Type.Literal("bot"),
  Type.Literal("auto"),
]);
const LARK_CLI_API_OUTPUT_FORMAT_SCHEMA = Type.Union([
  Type.Literal("json"),
  Type.Literal("table"),
  Type.Literal("ndjson"),
  Type.Literal("csv"),
]);

const LARK_CLI_OPTION_VALUE_SCHEMA = Type.Union([
  Type.String(),
  Type.Number(),
  Type.Boolean(),
  Type.Array(Type.Union([Type.String(), Type.Number(), Type.Boolean()])),
]);

const LARK_CLI_OPTIONS_SCHEMA = Type.Record(Type.String(), LARK_CLI_OPTION_VALUE_SCHEMA);

export const LARK_DOC_TOOL_SCHEMA = Type.Object(
  {
    operation: Type.Union([
      Type.Literal("create"),
      Type.Literal("fetch"),
      Type.Literal("update"),
      Type.Literal("search"),
    ]),
    options: Type.Optional(LARK_CLI_OPTIONS_SCHEMA),
    as: Type.Optional(LARK_CLI_IDENTITY_SCHEMA),
    profile: Type.Optional(Type.String({ minLength: 1 })),
    format: Type.Optional(LARK_CLI_OUTPUT_FORMAT_SCHEMA),
    jq: Type.Optional(Type.String()),
    dryRun: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const LARK_BASE_TOOL_SCHEMA = Type.Object(
  {
    operation: Type.Union([
      Type.Literal("create_table"),
      Type.Literal("table_create"),
      Type.Literal("list_tables"),
      Type.Literal("table_list"),
      Type.Literal("get_table"),
      Type.Literal("table_get"),
      Type.Literal("update_table"),
      Type.Literal("table_update"),
      Type.Literal("delete_table"),
      Type.Literal("table_delete"),
      Type.Literal("create_field"),
      Type.Literal("field_create"),
      Type.Literal("list_fields"),
      Type.Literal("field_list"),
      Type.Literal("get_field"),
      Type.Literal("field_get"),
      Type.Literal("update_field"),
      Type.Literal("field_update"),
      Type.Literal("delete_field"),
      Type.Literal("field_delete"),
      Type.Literal("create_record"),
      Type.Literal("record_create"),
      Type.Literal("list_records"),
      Type.Literal("record_list"),
      Type.Literal("get_record"),
      Type.Literal("record_get"),
      Type.Literal("search_records"),
      Type.Literal("record_search"),
      Type.Literal("upsert_record"),
      Type.Literal("record_upsert"),
      Type.Literal("batch_create_records"),
      Type.Literal("record_batch_create"),
      Type.Literal("batch_update_records"),
      Type.Literal("record_batch_update"),
      Type.Literal("delete_record"),
      Type.Literal("record_delete"),
    ]),
    options: Type.Optional(LARK_CLI_OPTIONS_SCHEMA),
    as: Type.Optional(LARK_CLI_IDENTITY_SCHEMA),
    profile: Type.Optional(Type.String({ minLength: 1 })),
    format: Type.Optional(LARK_CLI_OUTPUT_FORMAT_SCHEMA),
    jq: Type.Optional(Type.String()),
    dryRun: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const LARK_TASK_TOOL_SCHEMA = Type.Object(
  {
    operation: Type.Union([
      Type.Literal("create"),
      Type.Literal("get"),
      Type.Literal("update"),
      Type.Literal("delete"),
      Type.Literal("list"),
      Type.Literal("search"),
      Type.Literal("get_my_tasks"),
    ]),
    params: Type.Optional(Type.Unknown()),
    data: Type.Optional(Type.Unknown()),
    options: Type.Optional(LARK_CLI_OPTIONS_SCHEMA),
    as: Type.Optional(LARK_CLI_API_IDENTITY_SCHEMA),
    profile: Type.Optional(Type.String({ minLength: 1 })),
    format: Type.Optional(LARK_CLI_API_OUTPUT_FORMAT_SCHEMA),
    jq: Type.Optional(Type.String()),
    dryRun: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const LARK_CALENDAR_TOOL_SCHEMA = Type.Object(
  {
    operation: Type.Union([
      Type.Literal("create"),
      Type.Literal("get"),
      Type.Literal("update"),
      Type.Literal("delete"),
      Type.Literal("list"),
      Type.Literal("search"),
      Type.Literal("agenda"),
    ]),
    params: Type.Optional(Type.Unknown()),
    data: Type.Optional(Type.Unknown()),
    options: Type.Optional(LARK_CLI_OPTIONS_SCHEMA),
    as: Type.Optional(LARK_CLI_API_IDENTITY_SCHEMA),
    profile: Type.Optional(Type.String({ minLength: 1 })),
    format: Type.Optional(LARK_CLI_API_OUTPUT_FORMAT_SCHEMA),
    jq: Type.Optional(Type.String()),
    dryRun: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export type LarkDocToolArgs = Static<typeof LARK_DOC_TOOL_SCHEMA>;
export type LarkBaseToolArgs = Static<typeof LARK_BASE_TOOL_SCHEMA>;
export type LarkTaskToolArgs = Static<typeof LARK_TASK_TOOL_SCHEMA>;
export type LarkCalendarToolArgs = Static<typeof LARK_CALENDAR_TOOL_SCHEMA>;

export interface LarkCliToolDetails {
  group: "docs" | "base" | "task" | "calendar";
  operation: string;
  command: string;
  args: string[];
}

export type LarkCliRunner = (input: {
  command: string;
  args: string[];
  cwd?: string;
  timeoutMs: number;
}) => Promise<{ stdout: string; stderr: string }>;

export function createLarkDocTool(input: { runner?: LarkCliRunner } = {}) {
  const runner = input.runner ?? runLarkCli;

  return defineTool({
    name: "lark_doc",
    description:
      "Read and update Feishu/Lark documents through lark-cli. Supports create/fetch/update/search operations.",
    inputSchema: LARK_DOC_TOOL_SCHEMA,
    getInvocationTimeoutMs: () => DEFAULT_TIMEOUT_MS,
    getResultMaxChars: () => DEFAULT_RESULT_MAX_CHARS,
    async execute(context, args) {
      const operationCommand = resolveDocOperation(args.operation);
      const cliArgs = buildLarkCliArgs({
        group: "docs",
        operationCommand,
        format: args.format ?? "json",
        ...(args.options == null ? {} : { options: args.options }),
        ...(args.as == null ? {} : { as: args.as }),
        ...(args.profile == null ? {} : { profile: args.profile }),
        ...(args.jq == null ? {} : { jq: args.jq }),
        ...(args.dryRun == null ? {} : { dryRun: args.dryRun }),
      });
      const command = resolveLarkCliCommand();
      try {
        const output = await runner({
          command,
          args: cliArgs,
          ...(context.cwd == null ? {} : { cwd: context.cwd }),
          timeoutMs: DEFAULT_TIMEOUT_MS,
        });

        return textToolResult(
          normalizeCliOutput({
            stdout: output.stdout,
            stderr: output.stderr,
            emptyFallback: "(lark-cli returned no output)",
          }),
          {
            group: "docs",
            operation: args.operation,
            command,
            args: cliArgs,
          } satisfies LarkCliToolDetails,
        );
      } catch (error) {
        throw toLarkCliRecoverableError(error, {
          code: "lark_doc_failed",
          operation: args.operation,
        });
      }
    },
  });
}

export function createLarkBaseTool(input: { runner?: LarkCliRunner } = {}) {
  const runner = input.runner ?? runLarkCli;

  return defineTool({
    name: "lark_base",
    description:
      "Read and update Feishu/Lark Base (Bitable) through lark-cli. Supports table/field/record operations.",
    inputSchema: LARK_BASE_TOOL_SCHEMA,
    getInvocationTimeoutMs: () => DEFAULT_TIMEOUT_MS,
    getResultMaxChars: () => DEFAULT_RESULT_MAX_CHARS,
    async execute(context, args) {
      const operationCommand = resolveBaseOperation(args.operation);
      const cliArgs = buildLarkCliArgs({
        group: "base",
        operationCommand,
        ...(args.format == null ? {} : { format: args.format }),
        ...(args.options == null ? {} : { options: args.options }),
        ...(args.as == null ? {} : { as: args.as }),
        ...(args.profile == null ? {} : { profile: args.profile }),
        ...(args.jq == null ? {} : { jq: args.jq }),
        ...(args.dryRun == null ? {} : { dryRun: args.dryRun }),
      });
      const command = resolveLarkCliCommand();
      try {
        const output = await runner({
          command,
          args: cliArgs,
          ...(context.cwd == null ? {} : { cwd: context.cwd }),
          timeoutMs: DEFAULT_TIMEOUT_MS,
        });

        return textToolResult(
          normalizeCliOutput({
            stdout: output.stdout,
            stderr: output.stderr,
            emptyFallback: "(lark-cli returned no output)",
          }),
          {
            group: "base",
            operation: args.operation,
            command,
            args: cliArgs,
          } satisfies LarkCliToolDetails,
        );
      } catch (error) {
        throw toLarkCliRecoverableError(error, {
          code: "lark_base_failed",
          operation: args.operation,
        });
      }
    },
  });
}

export function createLarkTaskTool(input: { runner?: LarkCliRunner } = {}) {
  const runner = input.runner ?? runLarkCli;

  return defineTool({
    name: "lark_task",
    description:
      "Create/read/update/delete Feishu/Lark tasks through lark-cli task APIs, with list/search helpers and get_my_tasks shortcut.",
    inputSchema: LARK_TASK_TOOL_SCHEMA,
    getInvocationTimeoutMs: () => DEFAULT_TIMEOUT_MS,
    getResultMaxChars: () => DEFAULT_RESULT_MAX_CHARS,
    async execute(context, args) {
      const operationSegments = resolveTaskOperation(args.operation);
      const cliArgs = buildLarkCliApiArgs({
        operationSegments,
        format: args.format ?? "json",
        ...(args.params == null ? {} : { params: args.params }),
        ...(args.data == null ? {} : { data: args.data }),
        ...(args.options == null ? {} : { options: args.options }),
        ...(args.as == null ? {} : { as: args.as }),
        ...(args.profile == null ? {} : { profile: args.profile }),
        ...(args.jq == null ? {} : { jq: args.jq }),
        ...(args.dryRun == null ? {} : { dryRun: args.dryRun }),
      });
      const command = resolveLarkCliCommand();

      try {
        const output = await runner({
          command,
          args: cliArgs,
          ...(context.cwd == null ? {} : { cwd: context.cwd }),
          timeoutMs: DEFAULT_TIMEOUT_MS,
        });
        return textToolResult(
          normalizeCliOutput({
            stdout: output.stdout,
            stderr: output.stderr,
            emptyFallback: "(lark-cli returned no output)",
          }),
          {
            group: "task",
            operation: `task.${args.operation}`,
            command,
            args: cliArgs,
          } satisfies LarkCliToolDetails,
        );
      } catch (error) {
        throw toLarkCliRecoverableError(error, {
          code: "lark_task_failed",
          operation: args.operation,
        });
      }
    },
  });
}

export function createLarkCalendarTool(input: { runner?: LarkCliRunner } = {}) {
  const runner = input.runner ?? runLarkCli;

  return defineTool({
    name: "lark_calendar",
    description:
      "Create/read/update/delete Feishu/Lark calendar events through lark-cli calendar APIs, with list/search helpers and agenda shortcut.",
    inputSchema: LARK_CALENDAR_TOOL_SCHEMA,
    getInvocationTimeoutMs: () => DEFAULT_TIMEOUT_MS,
    getResultMaxChars: () => DEFAULT_RESULT_MAX_CHARS,
    async execute(context, args) {
      const operationSegments = resolveCalendarOperation(args.operation);
      const cliArgs = buildLarkCliApiArgs({
        operationSegments,
        format: args.format ?? "json",
        ...(args.params == null ? {} : { params: args.params }),
        ...(args.data == null ? {} : { data: args.data }),
        ...(args.options == null ? {} : { options: args.options }),
        ...(args.as == null ? {} : { as: args.as }),
        ...(args.profile == null ? {} : { profile: args.profile }),
        ...(args.jq == null ? {} : { jq: args.jq }),
        ...(args.dryRun == null ? {} : { dryRun: args.dryRun }),
      });
      const command = resolveLarkCliCommand();

      try {
        const output = await runner({
          command,
          args: cliArgs,
          ...(context.cwd == null ? {} : { cwd: context.cwd }),
          timeoutMs: DEFAULT_TIMEOUT_MS,
        });
        return textToolResult(
          normalizeCliOutput({
            stdout: output.stdout,
            stderr: output.stderr,
            emptyFallback: "(lark-cli returned no output)",
          }),
          {
            group: "calendar",
            operation: `calendar.${args.operation}`,
            command,
            args: cliArgs,
          } satisfies LarkCliToolDetails,
        );
      } catch (error) {
        throw toLarkCliRecoverableError(error, {
          code: "lark_calendar_failed",
          operation: args.operation,
        });
      }
    },
  });
}

function resolveDocOperation(operation: LarkDocToolArgs["operation"]): string {
  switch (operation) {
    case "create":
      return "+create";
    case "fetch":
      return "+fetch";
    case "update":
      return "+update";
    case "search":
      return "+search";
  }
}

function resolveBaseOperation(operation: LarkBaseToolArgs["operation"]): string {
  const normalized = normalizeBaseOperationAlias(operation);
  switch (normalized) {
    case "table_create":
      return "+table-create";
    case "table_list":
      return "+table-list";
    case "table_get":
      return "+table-get";
    case "table_update":
      return "+table-update";
    case "table_delete":
      return "+table-delete";
    case "field_create":
      return "+field-create";
    case "field_list":
      return "+field-list";
    case "field_get":
      return "+field-get";
    case "field_update":
      return "+field-update";
    case "field_delete":
      return "+field-delete";
    case "record_create":
      return "+record-batch-create";
    case "record_list":
      return "+record-list";
    case "record_get":
      return "+record-get";
    case "record_search":
      return "+record-search";
    case "record_upsert":
      return "+record-upsert";
    case "record_batch_create":
      return "+record-batch-create";
    case "record_batch_update":
      return "+record-batch-update";
    case "record_delete":
      return "+record-delete";
  }

  throw toolRecoverableError(`Unsupported lark_base operation: ${normalized}`, {
    code: "lark_base_invalid_operation",
    operation: normalized,
  });
}

function normalizeBaseOperationAlias(operation: LarkBaseToolArgs["operation"]): string {
  switch (operation) {
    case "create_table":
      return "table_create";
    case "table_create":
      return "table_create";
    case "list_tables":
      return "table_list";
    case "table_list":
      return "table_list";
    case "get_table":
      return "table_get";
    case "table_get":
      return "table_get";
    case "update_table":
      return "table_update";
    case "table_update":
      return "table_update";
    case "delete_table":
      return "table_delete";
    case "table_delete":
      return "table_delete";
    case "create_field":
      return "field_create";
    case "field_create":
      return "field_create";
    case "list_fields":
      return "field_list";
    case "field_list":
      return "field_list";
    case "get_field":
      return "field_get";
    case "field_get":
      return "field_get";
    case "update_field":
      return "field_update";
    case "field_update":
      return "field_update";
    case "delete_field":
      return "field_delete";
    case "field_delete":
      return "field_delete";
    case "create_record":
      return "record_create";
    case "record_create":
      return "record_create";
    case "list_records":
      return "record_list";
    case "record_list":
      return "record_list";
    case "get_record":
      return "record_get";
    case "record_get":
      return "record_get";
    case "search_records":
      return "record_search";
    case "record_search":
      return "record_search";
    case "upsert_record":
      return "record_upsert";
    case "record_upsert":
      return "record_upsert";
    case "batch_create_records":
      return "record_batch_create";
    case "record_batch_create":
      return "record_batch_create";
    case "batch_update_records":
      return "record_batch_update";
    case "record_batch_update":
      return "record_batch_update";
    case "delete_record":
      return "record_delete";
    case "record_delete":
      return "record_delete";
  }

  throw toolRecoverableError(`Unsupported lark_base operation: ${String(operation)}`, {
    code: "lark_base_invalid_operation",
    operation: String(operation),
  });
}

function resolveTaskOperation(operation: LarkTaskToolArgs["operation"]): string[] {
  switch (operation) {
    case "create":
      return ["task", "tasks", "create"];
    case "get":
      return ["task", "tasks", "get"];
    case "update":
      return ["task", "tasks", "patch"];
    case "delete":
      return ["task", "tasks", "delete"];
    case "list":
      return ["task", "tasks", "list"];
    case "search":
      return ["task", "+search"];
    case "get_my_tasks":
      return ["task", "+get-my-tasks"];
  }
}

function resolveCalendarOperation(operation: LarkCalendarToolArgs["operation"]): string[] {
  switch (operation) {
    case "create":
      return ["calendar", "events", "create"];
    case "get":
      return ["calendar", "events", "get"];
    case "update":
      return ["calendar", "events", "patch"];
    case "delete":
      return ["calendar", "events", "delete"];
    case "list":
      return ["calendar", "events", "instance_view"];
    case "search":
      return ["calendar", "events", "search"];
    case "agenda":
      return ["calendar", "+agenda"];
  }
}

function buildLarkCliArgs(input: {
  group: "docs" | "base";
  operationCommand: string;
  options?: Record<string, string | number | boolean | Array<string | number | boolean>>;
  as?: "user" | "bot";
  profile?: string;
  format?: "json" | "pretty" | "table" | "ndjson" | "csv";
  jq?: string;
  dryRun?: boolean;
}): string[] {
  const args: string[] = [];
  if (input.profile != null) {
    args.push("--profile", input.profile);
  }
  args.push(input.group, input.operationCommand);
  if (input.as != null) {
    args.push("--as", input.as);
  }
  if (input.format != null) {
    args.push("--format", input.format);
  }
  if (input.jq != null) {
    args.push("--jq", input.jq);
  }
  if (input.dryRun) {
    args.push("--dry-run");
  }

  if (input.options != null) {
    const reservedKeys = new Set(["as", "profile", "format", "jq", "dry-run", "dryRun"]);
    for (const [rawKey, rawValue] of Object.entries(input.options)) {
      if (reservedKeys.has(rawKey)) {
        throw toolRecoverableError(`Reserved option key is not allowed in options: ${rawKey}`, {
          code: "lark_cli_reserved_option",
          key: rawKey,
        });
      }
      const flagName = `--${normalizeOptionKey(rawKey)}`;
      appendOptionValue(args, flagName, rawValue);
    }
  }
  return args;
}

function buildLarkCliApiArgs(input: {
  operationSegments: string[];
  params?: unknown;
  data?: unknown;
  options?: Record<string, string | number | boolean | Array<string | number | boolean>>;
  as?: "user" | "bot" | "auto";
  profile?: string;
  format?: "json" | "table" | "ndjson" | "csv";
  jq?: string;
  dryRun?: boolean;
}): string[] {
  const args: string[] = [];
  if (input.profile != null) {
    args.push("--profile", input.profile);
  }
  args.push(...input.operationSegments);
  if (input.as != null) {
    args.push("--as", input.as);
  }
  if (input.format != null) {
    args.push("--format", input.format);
  }
  if (input.jq != null) {
    args.push("--jq", input.jq);
  }
  if (input.dryRun) {
    args.push("--dry-run");
  }
  if (input.params !== undefined) {
    args.push("--params", stringifyJsonFlagValue(input.params, "params"));
  }
  if (input.data !== undefined) {
    args.push("--data", stringifyJsonFlagValue(input.data, "data"));
  }
  if (input.options != null) {
    const reservedKeys = new Set([
      "as",
      "profile",
      "format",
      "jq",
      "dry-run",
      "dryRun",
      "params",
      "data",
    ]);
    for (const [rawKey, rawValue] of Object.entries(input.options)) {
      if (reservedKeys.has(rawKey)) {
        throw toolRecoverableError(`Reserved option key is not allowed in options: ${rawKey}`, {
          code: "lark_cli_reserved_option",
          key: rawKey,
        });
      }
      const flagName = `--${normalizeOptionKey(rawKey)}`;
      appendOptionValue(args, flagName, rawValue);
    }
  }
  return args;
}

function appendOptionValue(
  args: string[],
  flagName: string,
  value: string | number | boolean | Array<string | number | boolean>,
): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      appendOptionValue(args, flagName, item);
    }
    return;
  }

  if (typeof value === "boolean") {
    if (value) {
      args.push(flagName);
    }
    return;
  }

  args.push(flagName, String(value));
}

function normalizeOptionKey(key: string): string {
  if (key.includes("-")) {
    return key.toLowerCase();
  }
  const withUnderscoresReplaced = key.replaceAll("_", "-");
  return withUnderscoresReplaced.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function stringifyJsonFlagValue(value: unknown, fieldName: "params" | "data"): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      throw toolRecoverableError(`lark-cli ${fieldName} cannot be empty.`, {
        code: "lark_cli_invalid_json_payload",
        field: fieldName,
      });
    }
    return value;
  }

  try {
    return JSON.stringify(value);
  } catch {
    throw toolRecoverableError(`lark-cli ${fieldName} must be JSON-serializable.`, {
      code: "lark_cli_invalid_json_payload",
      field: fieldName,
    });
  }
}

function resolveLarkCliCommand(): string {
  return process.env.POKOCLAW_LARK_CLI_COMMAND?.trim() || "lark-cli";
}

async function runLarkCli(input: {
  command: string;
  args: string[];
  cwd?: string;
  timeoutMs: number;
}): Promise<{ stdout: string; stderr: string }> {
  const env = {
    ...process.env,
    PATH: `${homedir()}/.npm-global/bin:${homedir()}/.bun/bin:${process.env.PATH ?? ""}`,
  };
  const result = await execFileAsync(input.command, input.args, {
    ...(input.cwd == null ? {} : { cwd: input.cwd }),
    env,
    timeout: input.timeoutMs,
    maxBuffer: 4 * 1024 * 1024,
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

function normalizeCliOutput(input: {
  stdout: string;
  stderr: string;
  emptyFallback: string;
}): string {
  const parts = [input.stdout.trim(), input.stderr.trim()].filter((part) => part.length > 0);
  if (parts.length === 0) {
    return input.emptyFallback;
  }
  return parts.join("\n");
}

function toLarkCliRecoverableError(
  error: unknown,
  input: {
    code: "lark_doc_failed" | "lark_base_failed" | "lark_task_failed" | "lark_calendar_failed";
    operation: string;
  },
) {
  const message = extractLarkCliErrorMessage(error);
  return toolRecoverableError(`Lark CLI ${input.operation} failed: ${message}`, {
    code: input.code,
    operation: input.operation,
  });
}

function extractLarkCliErrorMessage(error: unknown): string {
  if (error == null) {
    return "unknown error";
  }

  if (error instanceof Error) {
    const withOutput = error as Error & { stdout?: string; stderr?: string };
    const stdout = withOutput.stdout?.trim() ?? "";
    const stderr = withOutput.stderr?.trim() ?? "";
    if (stderr.length > 0) {
      return stderr;
    }
    if (stdout.length > 0) {
      return stdout;
    }
    return error.message;
  }

  return String(error);
}
