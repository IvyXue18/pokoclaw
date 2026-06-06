import { describe, expect, test, vi } from "vitest";

import { DEFAULT_CONFIG } from "@/src/config/defaults.js";
import { ToolRegistry } from "@/src/tools/core/registry.js";
import { createGbrainPutTool, createGbrainTool, type GbrainRunner } from "@/src/tools/gbrain.js";

function createContext() {
  return {
    sessionId: "session_1",
    conversationId: "conversation_1",
    securityConfig: DEFAULT_CONFIG.security,
    storage: {} as never,
    cwd: "/tmp/workspace",
  };
}

describe("gbrain_search tool", () => {
  test("runs a semantic query against gbrain", async () => {
    const runner = vi.fn<GbrainRunner>().mockResolvedValue({
      stdout: "memory result",
      stderr: "",
    });
    const registry = new ToolRegistry([createGbrainTool({ runner })]);

    const result = await registry.execute("gbrain_search", createContext(), {
      query: "what is my working style?",
      noExpand: true,
    });

    expect(runner).toHaveBeenCalledWith({
      command: "gbrain",
      args: ["query", "what is my working style?", "--no-expand"],
      cwd: "/tmp/workspace",
      timeoutMs: 60_000,
    });
    expect(result.content).toEqual([{ type: "text", text: "memory result" }]);
  });

  test("runs keyword search against gbrain", async () => {
    const runner = vi.fn<GbrainRunner>().mockResolvedValue({
      stdout: "keyword result",
      stderr: "",
    });
    const tool = createGbrainTool({ runner });

    const result = await tool.execute(createContext(), {
      mode: "search",
      query: "approval",
    });

    expect(runner).toHaveBeenCalledWith({
      command: "gbrain",
      args: ["search", "approval"],
      cwd: "/tmp/workspace",
      timeoutMs: 60_000,
    });
    expect(result.content).toEqual([{ type: "text", text: "keyword result" }]);
  });

  test("reads an exact gbrain page by slug", async () => {
    const runner = vi.fn<GbrainRunner>().mockResolvedValue({
      stdout: "# Profile",
      stderr: "",
    });
    const tool = createGbrainTool({ runner });

    const result = await tool.execute(createContext(), {
      mode: "get",
      slug: "brain/self/profile",
    });

    expect(runner).toHaveBeenCalledWith({
      command: "gbrain",
      args: ["get", "brain/self/profile"],
      cwd: "/tmp/workspace",
      timeoutMs: 60_000,
    });
    expect(result.content).toEqual([{ type: "text", text: "# Profile" }]);
  });

  test("requires a query for search modes", async () => {
    const tool = createGbrainTool({ runner: vi.fn<GbrainRunner>() });

    await expect(tool.execute(createContext(), { mode: "query" })).rejects.toMatchObject({
      kind: "recoverable_error",
      details: { code: "gbrain_query_required" },
    });
  });
});

describe("gbrain_put tool", () => {
  test("writes content to a gbrain page", async () => {
    const runner = vi.fn<GbrainRunner>().mockResolvedValue({
      stdout: "ok",
      stderr: "",
    });
    const tool = createGbrainPutTool({ runner });

    const result = await tool.execute(createContext(), {
      slug: "projects/pokoclaw/lessons",
      content: "---\ntype: lesson\n---\n\n# Lesson 1\nAlways lint before deploy.",
    });

    expect(runner).toHaveBeenCalledWith({
      command: "gbrain",
      args: [
        "put",
        "projects/pokoclaw/lessons",
        "--content",
        "---\ntype: lesson\n---\n\n# Lesson 1\nAlways lint before deploy.",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 60_000,
    });
    expect(result.content).toEqual([{ type: "text", text: "ok" }]);
  });

  test("returns default message when gbrain produces no output", async () => {
    const runner = vi.fn<GbrainRunner>().mockResolvedValue({
      stdout: "",
      stderr: "",
    });
    const tool = createGbrainPutTool({ runner });

    const result = await tool.execute(createContext(), {
      slug: "brain/lessons",
      content: "---\ntype: lesson\n---\nsome content",
    });

    expect(result.content).toEqual([
      { type: "text", text: "Written to gbrain page: brain/lessons" },
    ]);
  });

  test("requires a non-empty slug", async () => {
    const tool = createGbrainPutTool({ runner: vi.fn<GbrainRunner>() });

    await expect(
      tool.execute(createContext(), { slug: "  ", content: "hello" }),
    ).rejects.toMatchObject({
      kind: "recoverable_error",
      details: { code: "gbrain_slug_required" },
    });
  });

  test("requires non-empty content", async () => {
    const tool = createGbrainPutTool({ runner: vi.fn<GbrainRunner>() });

    await expect(
      tool.execute(createContext(), { slug: "brain/test", content: "   " }),
    ).rejects.toMatchObject({
      kind: "recoverable_error",
      details: { code: "gbrain_content_required" },
    });
  });

  test("wraps CLI errors as recoverable", async () => {
    const runner = vi.fn<GbrainRunner>().mockRejectedValue(new Error("connection refused"));
    const tool = createGbrainPutTool({ runner });

    await expect(
      tool.execute(createContext(), { slug: "brain/test", content: "hello" }),
    ).rejects.toMatchObject({
      kind: "recoverable_error",
      details: { code: "gbrain_put_failed", slug: "brain/test" },
    });
  });
});
