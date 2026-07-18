# Chat body 支持 subagents

## 目标
工作台本轮对话可多选 peer agent，随 `chat/stream` 发送 `subagents: string[]`。

## 契约（后端已有）
- Body：`subagents?: List<String>`（peer agent id）
- `null`：本轮不启用协作；`[]`：显式禁用；非空：白名单
- 校验：须属于 `GET /api/agents/{agentId}/peers` 返回的 items

## 前端
1. `features/orchestration`：`fetchPeers(agentId)`
2. `ChatStreamBody` / `SendOptions` 增加 `subagents`
3. ChatPanel：按钮「选择协作」+ Tag「协作 · id」

## 设计评审
通过；与技能/MCP 双选一致。
