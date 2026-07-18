# 附件图片预览

## 目标 / 非目标

**目标：** 用户消息中的图片附件可缩略图展示，并点击放大预览；刚上传未发送时也能本地预览。

**非目标：** 本期不做 PDF/Office 在线预览；不做无鉴权直链；不改 vision 入模逻辑。

## 成功标准

1. 历史会话中图片附件显示缩略图，点击可全屏/放大预览。
2. 刚上传的图片在输入区 Tag/发送后气泡均可预览（本地 blob 或服务端）。
3. 非图片附件仍为文件卡片，无缩略图。
4. 仅会话所有者可拉取附件字节（鉴权 + 归属校验）。

## 任务步骤

1. Aether：`GET .../attachments/{id}/content` + ApplicationService.readContent
2. Frontend：`fetchAttachmentContent`（Bearer + blob）
3. `MessageAttachments`：图片缩略图 + antd `Image` 预览；blob URL 缓存/回收
4. 上传时保留 `localPreviewUrl`（File → objectURL）

## 风险

- `<img src>` 无法带 Authorization → 必须 fetch blob
- 大图内存：按 id 缓存 blob URL，组件卸载时不盲目 revoke 全局缓存（会话级 Map）

## 设计评审

**结论：通过。** 最小后端只读接口 + 前端 Image 预览；刻意不做其他文件类型预览。
