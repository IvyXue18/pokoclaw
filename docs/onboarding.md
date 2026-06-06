# Pokoclaw AI 入职 (Onboarding) 指南

本指南用于引导用户从克隆仓库到成功运行本地 Pokoclaw 环境。

## 目标

完成 `~/.pokoclaw/system/` 下的有效配置（包括飞书/Lark 渠道配置），并成功执行 `pnpm start`。

## 规则

- 这是一个交互式的设置助手流程，而非闷头干活的自动迁移智能体。
- 按明显的阶段进行。在每个阶段或重要的设置步骤之后，给用户发送一个简短明确的更新或确认，然后再继续。
- 将面向用户的进度更新视为必须行为，而非可有可无。
- 至少在以下情况给用户发送简短更新：
  - 开始入职流程时
  - 完成一个命名阶段时
  - 准备切换到下一个阶段时
  - 需要用户做决定时
  - 遇到问题或不明确的情况时
- 如果阶段边界发生变化或需要用户做决定，不要长时间静默工作。
- 开场白示例：`我已经阅读了入职指南。我将从阶段 1：仓库设置和环境检查开始。`
- 阶段交接示例：`阶段 1 已完成。在选择导入或全新设置之前，我正在检查是否存在现有的 OpenClaw 设置。`
- 后期交接示例：`LLM 配置步骤已完成。接下来我将进入必要的飞书/Lark 设置。`
- 假设仓库是新克隆的。
- 在进行配置工作之前，务必先完成仓库设置。
- 在开始全新设置之前，先检测是否存在现有的 OpenClaw 配置。
- 如果检测到 OpenClaw，总结哪些内容看起来是可以导入的，并询问用户是想全部导入、部分导入还是不导入。
- 本入职指南已经是主要的运行手册。除非用户要求进行更深入的调查，或者某些内容不明确或损坏，否则通常无需检查大部分代码库。
- 优先遵循这些文档，而非探索性的代码阅读。默认情况下，入职过程中不要阅读无关代码。
- 不要搜索不寻常的系统凭证存储或猜测秘密来源。
- 默认情况下，不要要求用户在聊天中粘贴秘密。
- 如果需要基于文件的秘密，请生成一个带有占位符的 `secrets.toml` 骨架，并请用户填写真实值。
- 只有在用户明确要求的情况下，才将真实秘密写入文件。
- 飞书/Lark 是目前唯一支持的渠道，在启动前必须配置。
- 飞书/Lark 作为一个独立的必选阶段执行：`docs/feishu-lark-setup.md`，阶段 3C：必要的飞书/Lark 设置。
- 对于飞书/Lark，请提醒目前仅支持作为个人助手使用，而非共享团队机器人。
- 尽早询问用户是否需要网页搜索或网页获取功能。如果是，引导他们在入职期间配置 Tavily。
- 告诉用户可以在 `https://www.tavily.com/` 注册免费账号，然后帮助他们获取 API key 并将其关联到 Pokoclaw 配置中。
- 简要解释区别：
  - `web search` (网页搜索) 用于寻找互联网上的最新信息或相关页面。
  - `web fetch` (网页获取) 用于打开已知页面并读取其内容。
  - 示例：使用 `web search` 找到官方文档页面，然后使用 `web fetch` 进行阅读和总结。
- 在选择模型时，积极推荐性能强大的模型。最佳体验：GPT-5 或 Claude Sonnet。最低可接受下限：DeepSeek V4 Pro 或强大的主流模型（如 MiniMax 2.7 系列）。
- 不要将明显较弱的模型作为中立的默认选项。简要解释弱模型通常并不能真正节省 Token 或时间；它们大多只会带来更多的重试、更多的引导和更高的血压。

## 阶段 1：仓库设置

在进行任何配置分支之前执行此操作。

### 1. 进入项目根目录

在 `pokoclaw/` 目录下工作。

### 2. 检查工具链

使用仓库声明的工具：

- Node.js 20+
- `pnpm`
- `package.json` 中的项目脚本

仓库目前声明的版本是 `pnpm@10.15.0`。

### 3. 运行宿主机 doctor

在安装或启动 Pokoclaw 前，先运行宿主机 doctor：

```bash
pnpm doctor
```

如果 `pnpm` 还不可用，但仓库文件已经存在，可以直接运行脚本：

```bash
scripts/doctor.sh
```

doctor 是轻量、无副作用的宿主机检查。它会输出诊断和修复建议，但不应自己安装包、修改文件权限或改动系统安全设置。

当前检查项：

- 通用宿主机检查：
  - Node.js 20+
  - `pnpm`
  - `ripgrep` 提供的 `rg`
- macOS:
  - 目前只执行通用检查
- Linux:
  - 通用检查
  - `bubblewrap` 包提供的 `bwrap`，用于 sandboxed bash
  - `socat`，用于 sandbox-runtime Linux 网络
  - bubblewrap 文件系统 smoke test
  - bubblewrap 网络 namespace smoke test
- 原生 Windows-like shell（`MINGW*`、`MSYS*`、`CYGWIN*`）：
  - 通用检查
  - PowerShell 可用性
  - cmd fallback 可用性
  - 目前还不能使用 sandboxed bash
  - 可运行启动需要明确设置 `[runtime] autopilot = true`，这会让命令直接以 full access 在 Windows 宿主机上运行，没有 Linux 沙箱隔离
- WSL:
  - 目前不支持；doctor 会带着清晰信息退出，并指向 GitHub 仓库

Linux 宿主机必需能力：

- `bwrap` 必须能够创建 Pokoclaw 所需的 namespace。这通常意味着允许 unprivileged user namespaces，或将 `bwrap` binary 配置为 setuid root。仅仅磁盘上存在 `/usr/bin/bwrap` 不够。

入职期间不要安装 `zsh` 等无关便利工具。保持 Linux 宿主机接近普通用户/服务器环境，这样后续兼容性失败才可复现。

在 Debian 或 Ubuntu 上，如果 doctor 报告缺少 Linux 依赖，先征得用户同意，再使用：

```bash
sudo apt-get update
sudo apt-get install -y bubblewrap socat ripgrep
```

在某些 Ubuntu 24.04 服务器上，需要让 `bwrap` setuid 才能通过这些 smoke checks：

```bash
sudo chmod u+s "$(command -v bwrap)"
```

只有在用户明确同意后才执行这个命令，然后重新运行两个 smoke checks。如果用户组织有更严格的安全策略，遵循其批准的 `bubblewrap` / user namespace 设置。

### 4. 安装依赖

```bash
pnpm install
```

### 5. 进行早期环境检查

```bash
pnpm build
```

在安装后使用此命令进行仓库和工具链检查。它在早期很有用，但尚不能验证用户的运行时配置。

### 6. 了解主要命令

```bash
pnpm build
pnpm lint
pnpm test
pnpm start
pnpm dev
pnpm preflight
```

## 阶段 2：检测 OpenClaw

在创建新的 Pokoclaw 配置之前，检查用户是否已有 OpenClaw 配置产物。

### 首先检查这些位置

- `~/.openclaw/openclaw.json`
- `~/.openclaw/.env`
- 仅作为尽力而为的检测手段：legacy `.clawdbot` 路径

不要将其变成激进的文件系统或 OS 凭证存储搜索。

### 如果检测到 OpenClaw

在高层次上总结可见状态：

- 提供商
- 模型或提供商/模型映射
- 渠道存在情况
- 明显的凭证模式

然后询问用户是否想：

- 导入所有相关配置
- 仅导入部分配置
- 跳过导入并手动配置 Pokoclaw

如果他们选择导入，请参考：

- `docs/openclaw-import.md` 获取源端迁移规则
- `docs/configuration.md` 获取目标 Pokoclaw 配置结构

### 如果未检测到 OpenClaw，或者用户拒绝导入

继续执行全新设置，并参考 `docs/configuration.md`。

## 阶段 3A：OpenClaw 导入

详情请参阅 `docs/openclaw-import.md`。执行顺序为：

1. 总结看起来可以导入的内容。
2. 请用户选择全部导入、部分导入或不导入。
3. 仅将选择的部分转换为有效的 Pokoclaw 配置。
4. 在引用明确时保留 `env://...` 引用；否则生成占位符 `secrets.toml` 条目。
5. 继续执行 `docs/feishu-lark-setup.md` 中的“阶段 3C：必要的飞书/Lark 设置”。

## 阶段 3B：全新设置

有关具体配置结构，请参阅 `docs/configuration.md`。

### 1. 选择一个现实的第一个提供商路径

不要停留在“请配置提供商”这一步。帮助用户先选择一条路径：

- 如果适用，使用 Codex 本地认证
- DeepSeek 直接提供商
- OpenRouter
- OpenAI 兼容的 API 提供商
- Anthropic 兼容的 API 提供商

如果用户希望在正常使用期间进行网页搜索或网页获取，也要在入职期间规划 Tavily 提供商，而不是留到以后。

明确说明模型推荐：

- 最佳体验：GPT-5 或 Claude Sonnet。
- 可接受的下限：DeepSeek V4 Pro 或强大的主流模型（如 MiniMax 2.7 系列）。
- DeepSeek V4 Pro 是一个实用的下限推荐，而非最佳体验层级。
- 友好提醒：试图通过弱模型省钱通常并不能真正省事。它通常只会把“哇”变成“为什么我的血压升高了？”

### 2. 创建最小可运行配置

在以下位置编写配置：

- `~/.pokoclaw/system/config.toml`
- 如果需要，编写 `~/.pokoclaw/system/secrets.toml`

对于初始设置，务必编写：

- 至少一个提供商
- 至少一个 `[[models.catalog]]` 条目
- `[models.scenarios]` 中的所有五个场景列表

如果用户需要网页搜索或网页获取，还要编写：

- 一个 Tavily 提供商
- `[tools.web.search]`
- `[tools.web.fetch]`

在入职期间不要启用 `[runtime] autopilot = true`，除非用户明确要求减少审批提示并接受 Pokoclaw 将跳过符合条件的真人审批等待。在原生 Windows 上，因为目前还不能使用 sandboxed bash，这个设置也是启动所需的显式非安全宿主执行 opt-in。

此阶段用于 LLM 配置。请在“阶段 3C：必要的飞书/Lark 设置”中单独完成渠道设置。

默认场景规则：

- 如果用户只有一个模型，则将其用于 `chat`、`task`、`compaction`、`meditationBucket` 和 `meditationConsolidation`。
- 如果用户有一个较强的主模型和一个较便宜或较小的模型，则将较强的模型用于 `chat` 和 `task`，将较便宜或较小的模型用于 `compaction`、`meditationBucket` 和 `meditationConsolidation`。

### 3. 安全处理凭证

- 如果用户已经通过环境变量管理凭证，优先使用 `env://...`。
- 否则，生成一个带有占位符的 `secrets.toml` 骨架。
- 告诉用户具体需要填写哪个文件和哪个字段。
- 除非用户明确希望你写入秘密，否则不要在聊天中要求提供真实的秘密。

## 阶段 3C：必要的飞书/Lark 设置

目前的入职流程必须包括飞书/Lark，因为它是目前唯一支持的渠道。

- 执行 `docs/feishu-lark-setup.md`，“阶段 3C：必要的飞书/Lark 设置”。
- 如果 OpenClaw 已经配置了飞书/Lark，先遵循 `docs/feishu-lark-setup.md` 中的“步骤 3C-1：决定是否复用现有的 OpenClaw 机器人”。
- 推荐默认选项：创建一个新的机器人或应用，而非复用 OpenClaw 的那个。

## 阶段 4：验证与首次运行

在 LLM 配置和飞书/Lark 配置都已存在，且用户已填写任何手动秘密之后：

### 1. 启动 Pokoclaw

```bash
pnpm start
```

`pnpm start` 会先运行宿主机 doctor，然后启动应用。这是最终的入职检查，因为启动过程会从 `~/.pokoclaw/system/` 加载配置。

### 2. 在有用时使用更广泛的仓库检查

如果用户在启动后需要更多验证，请运行以下一个或多个命令：

```bash
pnpm lint
pnpm test
pnpm preflight
```

Pokoclaw 目前在此流程中尚未提供内置的后台服务或自动重启路径。目前，`pnpm start` 是常规的启动路径。

### 常见失败类别

请先检查以下各项：

- TOML 语法错误
- 缺少 `secret://...` 目标
- 缺少 `env://...` 变量
- 不一致的提供商或模型 ID
- 提供商没有可用的模型映射
- 对于本应可运行的设置，场景列表为空
- 在原生 Windows 上，因未设置 `[runtime] autopilot = true` 导致启动失败；启用它意味着命令会直接以 full access 在 Windows 宿主机上运行，没有 Linux 沙箱隔离
- Linux 沙箱设置失败：
  - 缺少 `bwrap`、`socat` 或 `rg`
  - 阶段 1 中的 bubblewrap namespace 或 setuid 失败
  - sandboxed bash 网络/DNS 失败，例如 `curl` exit code 6 或 `Could not resolve host`

对于 Linux 沙箱失败，不要安装无关包或更换 shell。先重新运行阶段 1 的 Linux 宿主机检查；如果宿主机检查通过，再查看 Pokoclaw 启动日志和 sandbox-runtime 初始化。

当某些内容不明确时，解释差距并请用户做决定，而不要猜测。

## 飞书/Lark

在当前产品中，飞书/Lark 不是可选的。每一个可运行的入职流程都必须完成 `docs/feishu-lark-setup.md` 中的“阶段 3C：必要的飞书/Lark 设置”，然后返回此处执行“阶段 4：验证与首次运行”。
