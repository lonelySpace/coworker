# Coworker Web

AI 智能平台前端（Vite + React + Ant Design / Ant Design X），对接 [agentscope-aether](../../agentscope-aether)。

## 开发

1. 启动 Aether：`http://localhost:8090`
2. 本目录：

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:5173`。`/api` 已代理到 `8090`。

登录使用 `POST /api/auth/token`（填写 userId，如 `demo`）。

已对接 Aether：

- 流式：OpenAI 兼容 SSE（`POST .../chat/stream`）；**开发环境直连 `http://127.0.0.1:8090`**（绕过 Vite 代理缓冲）
- 会话：创建 / 清空 / 删除
- 附件：`multipart` 上传后随消息 `attachments` 引用

可选环境变量：`VITE_AETHER_ORIGIN`（默认开发为 `http://127.0.0.1:8090`）

## 脚本

- `npm run dev` — 开发
- `npm run build` — 类型检查 + 构建
- `npm run preview` — 预览构建产物
