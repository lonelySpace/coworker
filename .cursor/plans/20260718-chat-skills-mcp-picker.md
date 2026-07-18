# 工作台：技能 + 已安装 MCP 双选

## 目标
输入区可同时选择 **Agent 技能** 与 **已安装 MCP（知识库）**，发送时分别带 `skills` / `mcp`。

## 非目标
- 不改后端协议
- 不做 MCP 市场安装流程（仍在 `/mcp` 页）
- 不把 MCP 与技能混进同一个多选（避免 key 冲突）

## 成功标准
1. 两个入口：「选择技能」「选择知识库」
2. 技能 → `GET .../skills`；MCP → `GET .../mcp/installed`
3. 发送 body 含 `skills?: string[]`、`mcp?: Record<serverKey, config>`
4. Tag 区分「技能 ·」「知识库 ·」

## 设计
- **归属**：`features/knowledge-mcp`（API）；组装在 `ChatPanel`
- **MCP payload**：以 `serverKey` 为 map key，值取 installed `config`（transport/url/command…）
- **校验对齐**：后端 `validateMcp` 要求 key ∈ 已安装 serverKey，且 config 有 url 或 command

## 设计评审
通过：双按钮最小改动，契约对齐 ChatDtos。

## 验证
登录 `demo`（已装 EnhancedBing）→ 选知识库 → 发消息 → Network 请求体含 `mcp.EnhancedBing`。
