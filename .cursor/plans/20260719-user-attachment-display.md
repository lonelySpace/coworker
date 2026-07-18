# 用户消息附件展示优化

## 目标 / 非目标

**目标：** 用户气泡中不再展示后端拼进正文的原始附件元数据（`[Attachments]`、id/type/bytes、vision 注记），改为结构化附件卡片（文件名、类型、可读大小）。

**非目标：** 不做附件下载/预览 URL（后端暂无 content GET）；不改后端 `buildOutboundMessage` 格式；不改助手侧 Markdown。

## 成功标准

1. 历史消息：含 `[Attachments]` 的用户气泡只显示干净正文 + 附件卡片。
2. 本轮发送：乐观 UI 用卡片展示待发附件，不再追加 `\n[附件 N 个]` 纯文本。
3. 不向用户展示 `id=`、`bytes=`、`(image inlined…)` 等内部说明。

## 任务步骤

1. `messageAttachments.ts`：解析/拆分正文与附件；`formatFileSize` / `isImageContentType`
2. `MessageAttachments.tsx`：附件卡片 UI
3. `UiMessage` / `SendOptions`：增加 `attachments?: MessageAttachment[]`；stream 仍传 id 列表
4. `ChatPanel`：用户气泡 `contentRender`；发送携带元数据；上传保留 contentType/size
5. `WorkbenchPage` hydrate：对 user 消息 `splitUserMessageContent`

## 风险

- 后端格式微调会导致解析失败 → 失败时退回原文展示（有 MARKER 时仍尽量剥掉尾部）
- 无预览 URL，图片仅图标区分，不做缩略图

## 验证方式

- 手工：上传图片发「提取文字」，气泡为卡片而非 raw 元数据；刷新会话后历史同样干净
- `npm run build` 通过

## 设计要点

| 维度 | 内容 |
| --- | --- |
| 边界 | `features/chat-workbench`：model 解析 + MessageAttachments；页面 hydrate 组装 |
| 主流程 | hydrate/send → UiMessage.attachments + 干净 content → Bubble contentRender |
| 取舍 | 前端解析 vs 改后端：选前端，零后端耦合、可独立上线 |

## 设计评审

**结论：通过。** 最小改动、符合 Feature 归属；刻意不做缩略图（无下载 API）。
