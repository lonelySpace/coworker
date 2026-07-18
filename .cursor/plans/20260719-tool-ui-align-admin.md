# 工具展示对齐 aether-admin

## 目标
Coworker 工作台工具调用展示对齐 `aether-admin` TestBench：独立 tool 消息、折叠 `ToolCallGroup`、单条 `ToolCallMessage`（状态/名称/耗时），不再用助手内 ThoughtChain。

## 非目标
- 不展示 arguments / tool result（admin 也没有）
- 不改 SSE 协议

## 方案
1. 移植 `ToolCallMessage` / `ToolCallGroup`（含 upsert、place、group、coalesce）
2. `UiMessage.role` 增加 `tool`；去掉 `tools?: ToolStep[]`
3. `useChatStream` 用 `upsertToolMessage` 写独立 tool 消息
4. `ChatPanel`：`placeToolsAfterAssistant` + `groupAdjacentToolMessages` 自定义列表渲染（Bubble 单条 + ToolCallGroup）
5. 历史 hydrate：识别 `role=tool` 并 coalesce

## 设计评审
通过：与 admin 一致、改动集中在 chat-workbench。

## 交付记录
- 已移植 ToolCallMessage / ToolCallGroup；去掉 ThoughtChain。
- 独立 role=tool；列表 place + group；历史 coalesce。
- `npm run build` 通过。
