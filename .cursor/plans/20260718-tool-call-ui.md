# 工具调用展示（主流方案）

## 目标
流式 `tool_calls` + `aether.tool_phase` 不再渲染成丑陋的 system 气泡（`▶/■ 工具名`），改为主流「旁路过程块」展示。

## 非目标
- 不解析/展示完整 arguments JSON（后端当前多为空）
- 不改后端 SSE 协议
- 不做工具结果详情面板（无 tool result 载荷时）

## 成功标准
1. 同一 tool call 的 start/end 合并为一步：loading → success
2. 挂在当前助手消息内，不新增独立对话气泡
3. 默认折叠/紧凑；标题可读（友好名 + 原始名）
4. 有工具、尚无正文时也能看到过程块（不只转圈）

## 方案选型（主流共识）
Open WebUI / LobeChat / Claude 类产品：可折叠摘要 + 状态；过程不进正文。  
本仓库已用 `@ant-design/x` → 采用官方 **ThoughtChain**。

## 任务步骤
1. `ChatStreamEvent.tool` 增加可选 `callId`；解析 `delta.tool_calls[].id`
2. `UiMessage` 增加 `tools?: ToolStep[]`；start upsert / end 标 success
3. `ChatPanel`：ai `contentRender` = ThoughtChain（有 tools 时）+ 正文
4. 调整 waitingFirstToken：有 tools 时不整泡 loading 遮挡

## 设计要点
- **边界**：逻辑在 `chat-workbench`；流解析在 `shared/api`
- **数据**：`ToolStep { id, name, status: 'loading'|'success'|'error' }`
- **匹配**：优先 `callId`；无 id 时按 name 找最近一条 loading
- **友好名**：`load_skill_through_path` →「加载技能」等小映射，未知则美化蛇形名

## 设计评审
- 需求对齐：覆盖丑陋展示问题 ✔
- 可行性：ThoughtChain 已依赖 ✔
- 架构：feature 内渲染，shared 只扩事件 ✔
- 复杂性：最小 ✔
- **结论：通过**

## 验证
- 触发技能加载：应见一条 ThoughtChain「加载技能」loading→success，随后正文
- Network 中不应再因 tool 多出 system 气泡对应的独立消息项
