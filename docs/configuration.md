# Pokoclaw AI 配置引导指南

在入职过程中创建或验证 Pokoclaw 配置时使用本文档。每条设置路径最终都应在 `~/.pokoclaw/system/` 下生成有效的配置文件。

## 配置文件

请分别对待这些层级：

- `~/.pokoclaw/system/config.toml`：常规、非敏感配置
- `~/.pokoclaw/system/secrets.toml`：仅限敏感值
- SQLite 运行时状态：运行时数据，不属于常规入职过程中的文件写入范畴

不要将这些内容合并到一个文件中。

## 当前渠道要求

飞书/Lark 是目前唯一支持的渠道。因此，一个可运行的入职设置应包含：

- LLM 提供商和模型配置
- 飞书/Lark 渠道配置

在入职过程中，不要将会话渠道设置视为可选。

在整体流程中，渠道设置是独立完成的，详见 `docs/feishu-lark-setup.md`，阶段 3C：必要的飞书/Lark 设置。

## 支持的凭证模式

### 直接非敏感配置

将普通提供商元数据保留在 `config.toml` 中，例如：

- API 类型 (kind)
- 基础 URL (base URL)
- 模型元数据

### `secret://...` 引用

当值应来自 `secrets.toml` 时，使用 `*_ref` 字段。

```toml
[providers.openrouter]
api = "openai-responses"
baseUrl = "https://openrouter.ai/api/v1"
apiKey_ref = "secret://llm/openrouter/apiKey"
```

```toml
[llm.openrouter]
apiKey = "在此粘贴你的 OpenRouter API Key"
```

### `env://VAR_NAME` 引用

当值应来自环境变量时，使用 `*_ref` 字段。

```toml
[providers.openrouter]
api = "openai-responses"
baseUrl = "https://openrouter.ai/api/v1"
apiKey_ref = "env://OPENROUTER_API_KEY"
```

### `codex-local`

仅在 `api = "openai-codex-responses"` 时使用 `authSource = "codex-local"`。

```toml
[providers.openai_codex]
api = "openai-codex-responses"
authSource = "codex-local"
```

在使用 `codex-local` 时，不要在同一个提供商上设置 `baseUrl` 或 `apiKey`。

## 最小可运行配置

对于首次运行入职，请编写：

- `providers` 中至少有一个提供商
- 至少有一个 `[[models.catalog]]` 条目
- `[models.scenarios]` 中的所有五个列表
- `[channels.lark.installations.<id>]` 下的飞书/Lark 渠道配置

下面的提供商和模型模板首先涵盖了 LLM 部分。所需的渠道部分请在 `docs/feishu-lark-setup.md`（阶段 3C：必要的飞书/Lark 设置）中单独完成。

如果用户需要网页搜索或网页获取功能，还需要配置 Tavily 提供商以及 `[tools.web.search]` 和 `[tools.web.fetch]`。

MCP 是可选能力，不属于必要入职流程。用户明确需要 MCP 工具时，使用 `docs/mcp.md` 中支持的配置形态。

## 项目上下文文件

Pokoclaw 会从配置的工作目录为智能体运行加载项目引导文件：

- 当工作目录位于 git 仓库内时，从仓库根目录加载配置文件，例如 `<repo_root>/AGENTS.md` 和 `<repo_root>/CLAUDE.md`。
- 当工作目录不在 git 仓库内时，从工作目录本身加载配置文件，例如 `<workdir>/AGENTS.md` 和 `<workdir>/CLAUDE.md`。
- 当工作目录嵌套在仓库根目录下时，也会加载 `<workdir>/CLAUDE.md`。

这些文件会被注入到模型的系统提示词中，作为特定项目的上下文。默认最大限制为每个文件 8192 字节，如果文件超过此限制，则会显示截断标记。

```toml
[project_context]
enabled = true
max_bytes = 8192
files = ["AGENTS.md", "CLAUDE.md"]
```

五个场景 (scenario) 键为：

- `chat` (对话)
- `task` (任务)
- `compaction` (摘要/压缩)
- `meditationBucket` (冥想分桶)
- `meditationConsolidation` (冥想巩固)

在入职配置中，不要让它们保持为空。

默认映射规则：

- 如果用户只有一个模型，则在所有五个场景中使用同一个模型。
- 如果用户有两个实用的模型，则将更强大的模型用于 `chat` 和 `task`，将更便宜或更小的模型用于 `compaction`、`meditationBucket` 和 `meditationConsolidation`。

## 入职过程中的模型推荐

请明确说明以下几点，而不是将所有模型一视同仁：

- 最佳体验：GPT-5 或 Claude Sonnet。
- 可接受的下限：DeepSeek V4 Pro 或强大的主流模型（如 MiniMax 2.7 系列）。
- DeepSeek V4 Pro 是一个实用的下限推荐，而非最佳体验层级。
- 对于本项目来说，弱模型是一种虚假的节约。它们通常并不能真正节省精力或 Token；它们大多只会导致更多的重试、更多的引导和更多的挫败感。

在导入或选择模型时，引导用户为 `chat` 和 `task` 选择一个好的主模型。Pokoclaw 的工作流质量严重依赖于工具使用、多步执行以及在不确定性下的判断，因此劣质模型会降低整个产品的质量，而不仅仅是措辞质量。

## 最小模板

### 模板 A：Codex 本地模式，全场景单一模型

这匹配了此仓库在本地工作设置中使用的真实 `codex-local` 模式。

```toml
[providers.openai_codex]
api = "openai-codex-responses"
authSource = "codex-local"

[[models.catalog]]
id = "codex-gpt5.4"
provider = "openai_codex"
upstreamId = "gpt-5.4"
contextWindow = 200000
maxOutputTokens = 16384
supportsTools = true
supportsVision = true
[models.catalog.reasoning]
enabled = true
effort = "high"

[models.scenarios]
chat = ["codex-gpt5.4"]
task = ["codex-gpt5.4"]
compaction = ["codex-gpt5.4"]
meditationBucket = ["codex-gpt5.4"]
meditationConsolidation = ["codex-gpt5.4"]

[channels.lark.installations.default]
enabled = true
appId = "cli_xxx"
appSecret_ref = "secret://channels/lark/default/appSecret"
connectionMode = "websocket"
```

匹配的 `secrets.toml`：

```toml
[channels.lark.default]
appSecret = "在此粘贴你的飞书或 Lark App Secret"
```

要创建快速服务层的 Codex 模型实例，添加一个指向同一上游模型的独立 catalog 条目，并设置 `serviceTier = "fast"`：

```toml
[[models.catalog]]
id = "codex-gpt5.5-fast"
provider = "openai_codex"
upstreamId = "gpt-5.5"
contextWindow = 400000
maxOutputTokens = 16384
supportsTools = true
supportsVision = true
serviceTier = "fast"
[models.catalog.reasoning]
enabled = true
effort = "high"
```

`serviceTier = "fast"` 会在原生 Codex/OpenAI Responses 请求中作为 `service_tier = "priority"` 发送。它和 `reasoning.effort` 一样属于模型实例设置，因此场景可以明确选择普通条目或快速条目。

### 模板 B：通过环境变量使用 OpenRouter

将 `upstreamId` 替换为用户实际需要的 OpenRouter 模型。结构保持不变。

```toml
[providers.openrouter]
api = "openai-responses"
baseUrl = "https://openrouter.ai/api/v1"
apiKey_ref = "env://OPENROUTER_API_KEY"

[[models.catalog]]
id = "openrouter-main"
provider = "openrouter"
upstreamId = "qwen/qwen3-next-80b-a3b-instruct"
contextWindow = 200000
maxOutputTokens = 16384
supportsTools = true
supportsVision = true
[models.catalog.reasoning]
enabled = true

[models.scenarios]
chat = ["openrouter-main"]
task = ["openrouter-main"]
compaction = ["openrouter-main"]
meditationBucket = ["openrouter-main"]
meditationConsolidation = ["openrouter-main"]

[channels.lark.installations.default]
enabled = true
appId = "cli_xxx"
appSecret_ref = "secret://channels/lark/default/appSecret"
connectionMode = "websocket"
```

匹配的 `secrets.toml`：

```toml
[channels.lark.default]
appSecret = "在此粘贴你的飞书或 Lark App Secret"
```

### 模板 C：DeepSeek V4 Pro 直接提供商

这是使用秘密引用的直接 DeepSeek 设置。请替换 `secrets.toml` 中的秘密值；不要将 API key 放在 `config.toml` 中。

```toml
[providers.deepseek]
api = "openai-completions"
baseUrl = "https://api.deepseek.com"
apiKey_ref = "secret://llm/deepseek/apiKey"

[[models.catalog]]
id = "deepseek-v4"
provider = "deepseek"
upstreamId = "deepseek-v4-pro"
contextWindow = 200000
maxOutputTokens = 32000
supportsTools = true
supportsVision = true
[models.catalog.reasoning]
enabled = true

[models.scenarios]
chat = ["deepseek-v4"]
task = ["deepseek-v4"]
compaction = ["deepseek-v4"]
meditationBucket = ["deepseek-v4"]
meditationConsolidation = ["deepseek-v4"]

[channels.lark.installations.default]
enabled = true
appId = "cli_xxx"
appSecret_ref = "secret://channels/lark/default/appSecret"
connectionMode = "websocket"
```

匹配的 `secrets.toml`：

```toml
[llm.deepseek]
apiKey = "在此粘贴你的 DeepSeek API key"

[channels.lark.default]
appSecret = "在此粘贴你的飞书或 Lark App Secret"
```

### 模板 D：使用 Tavily 进行网页搜索和网页获取

当用户希望 Pokoclaw 在正常使用期间能够搜索网页或获取网页内容时，请使用此模板。

Tavily 是目前最实用的路径。告诉用户可以在 `https://www.tavily.com/` 注册免费账号，然后帮助他们获取 API key 并通过 `env://...` 或 `secret://...` 进行关联。

清晰地解释区别：

- `web search` (网页搜索) 用于寻找互联网上的最新信息或定位相关页面。
- `web fetch` (网页获取) 用于打开特定页面并读取其内容。
- 示例：使用 `web search` 查找某个工具最新的官方更新日志，然后使用 `web fetch` 读取该更新日志页面并总结重要变化。

```toml
[providers.tavily]
api = "tavily"
apiKey_ref = "env://TAVILY_API_KEY"

[tools.web.search]
enabled = true
provider = "tavily"

[tools.web.fetch]
enabled = true
provider = "tavily"
```

如果用户更倾向于使用基于文件的秘密：

```toml
[providers.tavily]
api = "tavily"
apiKey_ref = "secret://tools/tavily/apiKey"
```

匹配的 `secrets.toml`：

```toml
[tools.tavily]
apiKey = "在此粘贴你的 Tavily API key"
```

### 运行时审批模式

Pokoclaw 通常会在执行需要额外权限的动作前进行询问。

- **YOLO 模式** 是针对每个所有者智能体的。可以为单个智能体开启，而无需更改全局配置。目前的飞书/Lark 命令是 `/yolo`。
- **Autopilot (自动驾驶) 模式** 是全局的。它在 `config.toml` 中配置并在启动时生效。

这两种模式都会减少审批提示，但它们不会绕过硬拒绝政策或沙箱限制。

要启用 Autopilot：

```toml
[runtime]
autopilot = true
```

更改此值后请重启 Pokoclaw。

在原生 Windows 上，目前还不能使用 sandboxed bash。如果启用了 `[runtime] autopilot = true`，命令会直接以 full access 在 Windows 宿主机上运行，而不是使用 Linux 沙箱隔离。Pokoclaw 在 Windows 上默认使用 PowerShell 语法，只有 PowerShell 不可用时才回退到 cmd。只有在机器和工作区都接受这种信任模型时才启用。

### Runtime 回合上限

`runtime.maxTurns` 限制一次 agent run 中的模型回合数。一个模型回合就是一次模型请求；工具结果可能触发下一回合。

默认值是 `0`，表示不限制回合数：

```toml
[runtime]
maxTurns = 0
```

设置为正整数时，会对普通运行强制施加上限。

### LLM 空输出重试

当模型在产生任何可见输出前超时，或返回没有工具调用的空 assistant 消息时，Pokoclaw 会重试模型响应。默认总共尝试 5 次，包括首次请求。

```toml
[runtime]
maxEmptyOutputLlmAttempts = 5
llmFirstResponseTimeoutMs = 45000
```

Lark run card 会在 footer 中显示重试进度，例如：
`🔁 模型调用出错，正在重试 2/5`.

使用 `llmFirstResponseTimeoutMs` 可以缩短或延长每次尝试等待首个语义模型事件的时间。 本地测试可以设为 `3000`，以快速触发重试路径。

### 如果用户倾向于使用基于文件的秘密

保持 `config.toml` 如下：

```toml
[providers.openrouter]
api = "openai-responses"
baseUrl = "https://openrouter.ai/api/v1"
apiKey_ref = "secret://llm/openrouter/apiKey"
```

并编写如下 `secrets.toml` 骨架：

```toml
[llm.openrouter]
apiKey = "在此粘贴你的 OpenRouter API key"

[channels.lark.default]
appSecret = "在此粘贴你的飞书或 Lark App Secret"
```

### 如果用户拥有一个较强模型和一个较小模型

一旦 `models.catalog` 中已经存在两个模型 ID，这种分工是一个很好的起点：

```toml
[models.scenarios]
chat = ["main-model"]
task = ["main-model"]
compaction = ["small-model"]
meditationBucket = ["small-model"]
meditationConsolidation = ["small-model"]
```

## 秘密处理规则

此规则在入职过程中是强制性的：

- 默认情况下，不要要求用户将真实秘密粘贴到聊天中。
- 当用户已经通过环境变量管理秘密时，优先使用 `env://...`。
- 否则，生成一个带有占位符的 `secrets.toml` 骨架。
- 只有在用户明确要求的情况下，才将真实秘密写入文件中。

## 常见验证问题

请先检查以下各项：

- 缺少 `secret://...` 目标
- 缺少 `env://...` 变量
- 同时存在具体字段和匹配的 `*_ref` 字段
- `codex-local` 与错误的 `api` 配对
- 模型引用了未知的提供商
- 场景引用了未知的模型 ID

在配置变为可理解且可运行之前，不要宣布入职完成。

## 如何与其他文档配合使用

- `docs/onboarding.md` 会告诉你何时使用此文件。
- `docs/openclaw-import.md` 会告诉你从 OpenClaw 导入什么是安全的。
- 本文件告诉你最终的 Pokoclaw 配置应该是什样的。
