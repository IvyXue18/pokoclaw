import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { promisify } from "node:util";
import { type Static, Type } from "@sinclair/typebox";
import { toolRecoverableError } from "@/src/tools/core/errors.js";
import { defineTool, textToolResult } from "@/src/tools/core/types.js";

const execFileAsync = promisify(execFile);
const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_RESULT_MAX_CHARS = 32_000;

export const GBRAIN_PUT_SCHEMA = Type.Object(
  {
    slug: Type.String({
      minLength: 1,
      description: "GBrain page slug to write to (e.g. 'projects/pokoclaw/lessons').",
    }),
    content: Type.String({
      minLength: 1,
      description:
        "Full markdown content (with YAML frontmatter) to write. Overwrites the existing page.",
    }),
  },
  { additionalProperties: false },
);

export type GbrainPutArgs = Static<typeof GBRAIN_PUT_SCHEMA>;

export interface GbrainPutToolDetails {
  command: string;
  args: string[];
}

export const GBRAIN_TOOL_SCHEMA = Type.Object(
  {
    mode: Type.Optional(
      Type.Union([Type.Literal("query"), Type.Literal("search"), Type.Literal("get")], {
        default: "query",
        description:
          "How to use GBrain: query for semantic/hybrid recall, search for keyword lookup, get for an exact page slug.",
      }),
    ),
    query: Type.Optional(
      Type.String({
        minLength: 1,
        description: "Question or search text. Required for mode=query and mode=search.",
      }),
    ),
    slug: Type.Optional(
      Type.String({
        minLength: 1,
        description: "Exact GBrain page slug. Required for mode=get.",
      }),
    ),
    noExpand: Type.Optional(
      Type.Boolean({
        default: false,
        description: "For mode=query, skip LLM query expansion when true.",
      }),
    ),
  },
  { additionalProperties: false },
);

export type GbrainToolArgs = Static<typeof GBRAIN_TOOL_SCHEMA>;

export interface GbrainToolDetails {
  mode: "query" | "search" | "get";
  command: string;
  args: string[];
}

export type GbrainRunner = (input: {
  command: string;
  args: string[];
  cwd?: string;
  timeoutMs: number;
}) => Promise<{ stdout: string; stderr: string }>;

export function createGbrainTool(input: { runner?: GbrainRunner } = {}) {
  const runner = input.runner ?? runGbrainCli;

  return defineTool({
    name: "gbrain_search",
    description:
      "Query the user's long-term GBrain memory. Use this when current context is insufficient and you need personal/project memory, stable lessons, working style, or cross-session knowledge.",
    inputSchema: GBRAIN_TOOL_SCHEMA,
    getInvocationTimeoutMs: () => DEFAULT_TIMEOUT_MS,
    getResultMaxChars: () => DEFAULT_RESULT_MAX_CHARS,
    async execute(context, args) {
      const mode = args.mode ?? "query";
      const cliArgs = buildGbrainArgs(mode, args);
      const command = resolveGbrainCommand();
      const runnerInput = {
        command,
        args: cliArgs,
        ...(context.cwd === undefined ? {} : { cwd: context.cwd }),
        timeoutMs: DEFAULT_TIMEOUT_MS,
      };

      try {
        const result = await runner(runnerInput);
        const output = normalizeGbrainOutput(result.stdout, result.stderr);
        return textToolResult(output || "(gbrain returned no output)", {
          mode,
          command,
          args: cliArgs,
        } satisfies GbrainToolDetails);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw toolRecoverableError(`GBrain lookup failed: ${message}`, {
          code: "gbrain_lookup_failed",
          mode,
        });
      }
    },
  });
}

export function createGbrainPutTool(input: { runner?: GbrainRunner } = {}) {
  const runner = input.runner ?? runGbrainCli;

  return defineTool({
    name: "gbrain_put",
    description:
      "Write or update a page in the user's GBrain long-term memory. Use this to persist stable lessons, SOPs, or project context that have been reviewed and approved.",
    inputSchema: GBRAIN_PUT_SCHEMA,
    getInvocationTimeoutMs: () => DEFAULT_TIMEOUT_MS,
    getResultMaxChars: () => DEFAULT_RESULT_MAX_CHARS,
    async execute(context, args) {
      const slug = args.slug.trim();
      if (!slug) {
        throw toolRecoverableError("gbrain_put requires a non-empty slug.", {
          code: "gbrain_slug_required",
        });
      }
      const content = args.content;
      if (!content.trim()) {
        throw toolRecoverableError("gbrain_put requires non-empty content.", {
          code: "gbrain_content_required",
        });
      }

      const command = resolveGbrainCommand();
      const cliArgs = ["put", slug, "--content", content];
      const runnerInput = {
        command,
        args: cliArgs,
        ...(context.cwd === undefined ? {} : { cwd: context.cwd }),
        timeoutMs: DEFAULT_TIMEOUT_MS,
      };

      try {
        const result = await runner(runnerInput);
        const output = normalizeGbrainOutput(result.stdout, result.stderr);
        return textToolResult(output || `Written to gbrain page: ${slug}`, {
          command,
          args: cliArgs,
        } satisfies GbrainPutToolDetails);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw toolRecoverableError(`GBrain put failed: ${message}`, {
          code: "gbrain_put_failed",
          slug,
        });
      }
    },
  });
}

function buildGbrainArgs(mode: "query" | "search" | "get", args: GbrainToolArgs): string[] {
  if (mode === "get") {
    if (!args.slug?.trim()) {
      throw toolRecoverableError("GBrain get requires a slug.", {
        code: "gbrain_slug_required",
      });
    }
    return ["get", args.slug.trim()];
  }

  if (!args.query?.trim()) {
    throw toolRecoverableError(`GBrain ${mode} requires a query.`, {
      code: "gbrain_query_required",
    });
  }

  const cliArgs = [mode, args.query.trim()];
  if (mode === "query" && args.noExpand === true) {
    cliArgs.push("--no-expand");
  }
  return cliArgs;
}

function resolveGbrainCommand(): string {
  return process.env.POKOCLAW_GBRAIN_COMMAND?.trim() || "gbrain";
}

async function runGbrainCli(input: {
  command: string;
  args: string[];
  cwd?: string;
  timeoutMs: number;
}): Promise<{ stdout: string; stderr: string }> {
  const env = {
    ...process.env,
    PATH: `${homedir()}/.bun/bin:${process.env.PATH ?? ""}`,
  };
  const result = await execFileAsync(input.command, input.args, {
    cwd: input.cwd,
    env,
    timeout: input.timeoutMs,
    maxBuffer: 1024 * 1024,
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

function normalizeGbrainOutput(stdout: string, stderr: string): string {
  const parts = [stdout.trim(), stderr.trim()].filter(Boolean);
  return parts.join("\n");
}
