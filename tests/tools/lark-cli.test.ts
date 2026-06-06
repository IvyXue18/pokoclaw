import { describe, expect, test, vi } from "vitest";
import { DEFAULT_CONFIG } from "@/src/config/defaults.js";
import { ToolRegistry } from "@/src/tools/core/registry.js";
import {
  createLarkBaseTool,
  createLarkCalendarTool,
  createLarkDocTool,
  createLarkTaskTool,
  type LarkCliRunner,
} from "@/src/tools/lark-cli.js";

function createContext() {
  return {
    sessionId: "session_1",
    conversationId: "conversation_1",
    securityConfig: DEFAULT_CONFIG.security,
    storage: {} as never,
    cwd: "/tmp/workspace",
  };
}

describe("lark_doc tool", () => {
  test("runs docs fetch with expected flags", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"ok":true}',
      stderr: "",
    });
    const registry = new ToolRegistry([createLarkDocTool({ runner })]);

    const result = await registry.execute("lark_doc", createContext(), {
      operation: "fetch",
      as: "user",
      options: {
        doc: "https://example.feishu.cn/docx/abc123",
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "docs",
        "+fetch",
        "--as",
        "user",
        "--format",
        "json",
        "--doc",
        "https://example.feishu.cn/docx/abc123",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"ok":true}' }]);
  });

  test("supports docs update with camelCase options", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: "updated",
      stderr: "",
    });
    const tool = createLarkDocTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "update",
      as: "user",
      options: {
        doc: "doc_token",
        mode: "append",
        markdown: "# hello",
        newTitle: "New Title",
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "docs",
        "+update",
        "--as",
        "user",
        "--format",
        "json",
        "--doc",
        "doc_token",
        "--mode",
        "append",
        "--markdown",
        "# hello",
        "--new-title",
        "New Title",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: "updated" }]);
  });

  test("rejects reserved option keys", async () => {
    const tool = createLarkDocTool({ runner: vi.fn<LarkCliRunner>() });

    await expect(
      tool.execute(createContext(), {
        operation: "fetch",
        options: {
          as: "user",
        },
      }),
    ).rejects.toMatchObject({
      kind: "recoverable_error",
      details: { code: "lark_cli_reserved_option" },
    });
  });
});

describe("lark_base tool", () => {
  test("runs table create", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"table_id":"tbl_new"}',
      stderr: "",
    });
    const tool = createLarkBaseTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "table_create",
      as: "user",
      options: {
        baseToken: "app_token",
        tableName: "产出记录",
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "base",
        "+table-create",
        "--as",
        "user",
        "--base-token",
        "app_token",
        "--table-name",
        "产出记录",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"table_id":"tbl_new"}' }]);
  });

  test("accepts alias operation create_table", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"table_id":"tbl_alias"}',
      stderr: "",
    });
    const tool = createLarkBaseTool({ runner });

    await tool.execute(createContext(), {
      operation: "create_table",
      options: {
        baseToken: "app_token",
        tableName: "状态观察",
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: ["base", "+table-create", "--base-token", "app_token", "--table-name", "状态观察"],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
  });

  test("runs record list and expands array options", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"items":[]}',
      stderr: "",
    });
    const tool = createLarkBaseTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "record_list",
      as: "user",
      options: {
        baseToken: "app_token",
        tableId: "tbl_token",
        fieldId: ["Name", "Status"],
        limit: 50,
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "base",
        "+record-list",
        "--as",
        "user",
        "--base-token",
        "app_token",
        "--table-id",
        "tbl_token",
        "--field-id",
        "Name",
        "--field-id",
        "Status",
        "--limit",
        "50",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"items":[]}' }]);
  });

  test("wraps lark-cli execution errors as recoverable", async () => {
    const runner = vi.fn<LarkCliRunner>().mockRejectedValue(
      Object.assign(new Error("command failed"), {
        stderr: "token expired",
      }),
    );
    const tool = createLarkBaseTool({ runner });

    await expect(
      tool.execute(createContext(), {
        operation: "record_upsert",
        options: {
          baseToken: "app_token",
          tableId: "tbl_token",
          json: '{"Name":"Alice"}',
        },
      }),
    ).rejects.toMatchObject({
      kind: "recoverable_error",
      details: { code: "lark_base_failed", operation: "record_upsert" },
    });
  });
});

describe("lark_task tool", () => {
  test("runs task create with params/data payload", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"task_guid":"123"}',
      stderr: "",
    });
    const tool = createLarkTaskTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "create",
      as: "auto",
      params: { user_id_type: "open_id" },
      data: { summary: "Write weekly report" },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "task",
        "tasks",
        "create",
        "--as",
        "auto",
        "--format",
        "json",
        "--params",
        '{"user_id_type":"open_id"}',
        "--data",
        '{"summary":"Write weekly report"}',
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"task_guid":"123"}' }]);
  });

  test("runs get_my_tasks shortcut", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"code":0,"data":{"items":[]}}',
      stderr: "",
    });
    const tool = createLarkTaskTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "get_my_tasks",
      options: {
        complete: false,
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: ["task", "+get-my-tasks", "--format", "json"],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"code":0,"data":{"items":[]}}' }]);
  });
});

describe("lark_calendar tool", () => {
  test("runs calendar update with params/data payload", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"ok":true}',
      stderr: "",
    });
    const tool = createLarkCalendarTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "update",
      params: { calendar_id: "primary", event_id: "evt_123" },
      data: { summary: "New Title" },
      options: { pageLimit: 1 },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "calendar",
        "events",
        "patch",
        "--format",
        "json",
        "--params",
        '{"calendar_id":"primary","event_id":"evt_123"}',
        "--data",
        '{"summary":"New Title"}',
        "--page-limit",
        "1",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"ok":true}' }]);
  });

  test("runs agenda shortcut", async () => {
    const runner = vi.fn<LarkCliRunner>().mockResolvedValue({
      stdout: '{"ok":true,"items":[]}',
      stderr: "",
    });
    const tool = createLarkCalendarTool({ runner });

    const result = await tool.execute(createContext(), {
      operation: "agenda",
      options: {
        start: "2026-05-11T00:00:00+08:00",
        end: "2026-05-11T23:59:59+08:00",
      },
    });

    expect(runner).toHaveBeenCalledWith({
      command: "lark-cli",
      args: [
        "calendar",
        "+agenda",
        "--format",
        "json",
        "--start",
        "2026-05-11T00:00:00+08:00",
        "--end",
        "2026-05-11T23:59:59+08:00",
      ],
      cwd: "/tmp/workspace",
      timeoutMs: 120_000,
    });
    expect(result.content).toEqual([{ type: "text", text: '{"ok":true,"items":[]}' }]);
  });
});
