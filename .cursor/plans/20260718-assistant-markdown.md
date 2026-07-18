# 助手消息 Markdown 渲染

## 目标
工作台助手回复按主流方案渲染 Markdown（标题/列表/代码块/表格等），流式过程中尽量可读。

## 非目标
- 用户气泡暂不 Markdown（与 QwenPaw 历史一致；后续可加）
- 一期不做 Mermaid / 公式（可二期）
- 不引入整套 `@agentscope-ai/chat`

## 成功标准
1. 助手正文经 `@ant-design/x-markdown` 的 `XMarkdown` 渲染
2. 流式中未闭合 fence 不炸布局（用 streaming 相关能力）
3. ToolCallChain 仍在正文上方
4. 默认防 XSS；外链新窗口（若组件支持）

## 方案
对齐 QwenPaw：`XMarkdown` + 现有 Bubble `contentRender`。

## 任务
1. 安装 `@ant-design/x-markdown`（及主题 CSS）
2. `AssistantMarkdown` 组件封装
3. `ChatPanel` ai contentRender 接入；流式传 streaming
4. 基础样式（气泡内表格/代码不溢出）

## 设计评审
通过：与现有 antd/x 栈一致，改动集中在 chat-workbench。
