# 飞书/Lark 设置指南

在用户进行 Pokoclaw 入职（onboarding）时使用此指南。飞书/Lark 是目前唯一支持的渠道，因此在启动前必须完成此设置。

## 阶段 3C：必要的飞书/Lark 设置

此阶段独立于：

- `docs/onboarding.md`，阶段 3A：OpenClaw 导入
- `docs/onboarding.md`，阶段 3B：全新设置

无论走哪条路径，在执行 `pnpm start` 之前都必须完成此阶段。

## 产品边界

在设置开始前，请明确说明以下几点：

- 目前飞书/Lark 仅支持作为个人助手使用。
- 用户应连接个人账号，或另一个完全受其个人控制的账号。
- 共享团队账号或共享机器人账号目前不是常规设置目标。
- 强烈建议为 Pokoclaw 创建一个专用的新机器人，而不是复用其他产品的机器人。
- 复用现有机器人容易出错，因为权限、通知路由和长连接归属权可能会以难以调试的方式发生冲突。

## 当前设置模式

对于常规入职：

- 使用长连接（WebSocket）模式。
- 不要将 Webhook 模式作为默认路径。

## 设置步骤

### 3C-1. 决定是否复用现有的 OpenClaw 机器人

如果用户当前的 OpenClaw 已经配置了飞书/Lark：

- 不要静默地将该机器人配置复制到 Pokoclaw 中。
- 首先询问他们是想复用同一个机器人还是创建一个新的。
- 强烈建议为 Pokoclaw 创建一个新的专用机器人或应用。
- 如果他们仍然坚持复用，请解释具体风险：一个渠道有两个活跃的后端可能会导致冲突或行为混乱。

如果用户明确选择复用同一个机器人，请确保他们理解风险，并且不要将其作为默认路径。

### 3C-2. 选择正确的平台

使用对应的开发者控制台：

- 飞书：<https://open.feishu.cn/app>
- Lark：<https://open.larksuite.com/app>

如果用户不确定，请询问他们使用的是中国版飞书租户还是国际版 Lark 租户。

### 3C-3. 创建应用

在开发者控制台中：

1. 点击 **创建企业自建应用**。
2. 填写应用名称和描述。
3. 选择一个应用图标。

### 3C-4. 收集凭证

在 **凭证与基础信息** 中，收集：

- **App ID**
- **App Secret**

默认情况下不要要求用户将 App Secret 粘贴到聊天窗口中。

### 3C-5. 配置权限

在 **权限管理** 中，使用 **批量导入** 并粘贴以下权限集：

```json
{
  "scopes": {
    "tenant": [
      "aily:file:read",
      "aily:file:write",
      "application:application.app_message_stats.overview:readonly",
      "application:application:self_manage",
      "application:bot.menu:write",
      "cardkit:card:read",
      "cardkit:card:write",
      "cardkit:template:read",
      "contact:user.employee_id:readonly",
      "corehr:file:download",
      "event:ip_list",
      "im:app_feed_card:write",
      "im:biz_entity_tag_relation:read",
      "im:biz_entity_tag_relation:write",
      "im:chat",
      "im:chat.access_event.bot_p2p_chat:read",
      "im:chat.announcement:read",
      "im:chat.announcement:write_only",
      "im:chat.chat_pins:read",
      "im:chat.chat_pins:write_only",
      "im:chat.collab_plugins:read",
      "im:chat.collab_plugins:write_only",
      "im:chat.managers:write_only",
      "im:chat.members:bot_access",
      "im:chat.members:read",
      "im:chat.members:write_only",
      "im:chat.menu_tree:read",
      "im:chat.menu_tree:write_only",
      "im:chat.moderation:read",
      "im:chat.tabs:read",
      "im:chat.tabs:write_only",
      "im:chat.widgets:read",
      "im:chat.widgets:write_only",
      "im:chat:create",
      "im:chat:delete",
      "im:chat:moderation:write_only",
      "im:chat:operate_as_owner",
      "im:chat:read",
      "im:chat:readonly",
      "im:chat:update",
      "im:datasync.feed_card.time_sensitive:write",
      "im:message",
      "im:message.group_at_msg:readonly",
      "im:message.group_msg",
      "im:message.p2p_msg:readonly",
      "im:message.pins:read",
      "im:message.pins:write_only",
      "im:message.reactions:read",
      "im:message.reactions:write_only",
      "im:message.urgent",
      "im:message.urgent.status:write",
      "im:message.urgent:phone",
      "im:message.urgent:sms",
      "im:message:readonly",
      "im:message:recall",
      "im:message:send_as_bot",
      "im:message:send_multi_depts",
      "im:message:send_multi_users",
      "im:message:send_sys_msg",
      "im:message:send_user_msg",
      "im:message:update",
      "im:resource",
      "im:tag:read",
      "im:tag:write",
      "im:url_preview.update",
      "im:user_agent:read"
    ],
    "user": [
      "aily:file:read",
      "aily:file:write",
      "im:chat.access_event.bot_p2p_chat:read"
    ]
  }
}
```

SubAgent 群创建使用机器人/应用的 tenant token。请把创建群聊和成员管理相关权限保留在 `tenant` scopes 中；只把 `im:chat.members:write_only` 放在 `user` scopes 里，不足以让 Pokoclaw 把用户加入 SubAgent 群。

如果平台 UI 或权限名称发生了变化，请仔细适配，而不是假定旧列表是完全准确的。

### 3C-6. 启用机器人能力

在 **应用能力** > **机器人** 中：

1. 启用机器人能力。
2. 设置机器人名称。

### 3C-7. 配置事件订阅

在 **事件与回调** 的 **事件配置** 页签中：

1. 选择 **使用长连接接收事件**。
2. 添加 `im.message.receive_v1`（接收普通文本消息）。
3. 如果未来需要文档评论工作流，可以稍后添加 `drive.notice.comment_add_v1`。

### 3C-7A. 配置卡片回调

在 **事件与回调** 的 **回调配置** 页签中：

1. 选择 **使用长连接接收回调**。
2. 点击 **添加回调**。
3. 选择 **卡片** 类别。
4. 启用 **卡片回传交互**，对应 Pokoclaw 使用的 `card.action.trigger` 回调。

`card.action.trigger` 是必需项。缺少它时，用户点击卡片按钮通常会看到“请稍后重试 / code: 200340”，但后台不会真正执行对应动作。

配置完成后，请在飞书/Lark 开发者后台保存配置，并完成当前版本发布，确保新增事件订阅已生效。

在常规入职过程中，不要引导用户进入 Webhook 模式。

### 3C-8. 发布应用

1. 在 **版本管理与发布** 中创建一个版本。
2. 提交审核并发布。
3. 如果租户需要审批，请等待审批通过。

### 3C-9. 配置 Pokoclaw

这是可运行入职过程的必要环节，而不是可选的集成步骤。

像这样编写 `config.toml`：

```toml
[channels.lark.installations.default]
enabled = true
appId = "cli_xxx"
appSecret_ref = "secret://channels/lark/default/appSecret"
connectionMode = "websocket"
```

像这样编写 `secrets.toml`：

```toml
[channels.lark.default]
appSecret = "在此处粘贴你的飞书或 Lark App Secret"
```

只有在用户明确要求的情况下，才将真实的 App Secret 写入文件中。

### 3C-10. 启动 Pokoclaw

执行：

```bash
pnpm build
pnpm start
```

`pnpm build` 是仓库和工具链检查。`pnpm start` 是真实的配置和启动检查。

Pokoclaw 在此设置流程中尚未提供内置的后台服务或自动重启路径，因此 `pnpm start` 是常规的启动路径。

### 3C-10A. 启用文档/多维表格/任务/日历工具（lark-cli）

如果你希望 Agent 直接读写飞书文档、多维表格（Base）、任务与日历，还需要在运行机器上完成 `lark-cli` 登录授权：

```bash
lark-cli auth login
lark-cli auth status
```

检查点：

- `tokenStatus` 不应是 `needs_refresh`。
- scope 中应包含文档和 Base 相关权限（例如 `docs:*`、`docx:*`、`base:*`）。

说明：

- 这一步是本地运行时依赖，与 `config.toml` 里的机器人 `appId/appSecret` 是两套认证路径。
- 如果 `lark-cli` 令牌过期，`lark_doc` / `lark_base` / `lark_task` / `lark_calendar` 工具会报错；先执行登录或刷新后再重试。

### 3C-11. 返回常规入职流程

一旦 Pokoclaw 成功启动，请继续阅读 `docs/onboarding.md`，阶段 4：验证与首次运行。
