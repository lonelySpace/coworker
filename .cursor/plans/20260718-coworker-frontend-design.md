# Coworker 前端代码设计（阶段 D）

| 项 | 内容 |
| --- | --- |
| 日期 | 2026-07-18 |
| 依据 | `20260718-frontend-tech-selection.md` + Aether 续期清单 |
| 状态 | 设计评审通过（自审）→ 进入开发 |

---

## 1. 目标与边界

**做：** 登录、应用壳、AI 工作台（会话列表 / 欢迎+Prompts / 消息+流式发送）、MCP/技能入口占位跳转、员工/项目占位页。  
**不做：** 配置密钥、真匿名访客、完整项目管理、附件上传（首期隐藏按钮或灰显）。

**成功标准：**

1. 未登录进业务页 → `/login`；登录后 Bearer 调 Aether  
2. 工作台视觉对齐 mock（antd + @ant-design/x）  
3. 可选中 Agent、列会话、发消息流式显示（过渡期旧 SSE）  
4. `pnpm build` 通过  

---

## 2. 技术栈（锁定）

Vite + React 19 + TS · React Router 7 · antd + @ant-design/x · TanStack Query · 轻量 auth store（module/localStorage）· Vite proxy → `http://localhost:8090`

---

## 3. 目录与 Feature 归属

工程根目录：`web/`（Vite 应用）。

```text
web/src/
  app/                 # main、providers、router、AppLayout
  pages/               # LoginPage、WorkbenchPage、EmployeesPage、ProjectsPage、McpPage、SkillsPage
  features/
    auth/              # login form、token 存取、RequireAuth、useAuth
    chat-workbench/    # Welcome/Prompts/Bubble/Sender、useChatStream
    conversation-list/ # Conversations + 新建
    agent/             # 当前 agent 选择（hooks + api）
    mcp/               # 列表页（market/installed）——可二期加厚
    skill-store/       # 列表页——可二期加厚
  entities/
    conversation/
    message/
    agent/
  shared/
    api/               # httpClient、aetherStream（旧 SSE）、types、errors
    config/            # env
    ui/                # 若有薄封装
```

依赖方向：`pages → features → entities → shared`。

---

## 4. 路由

| 路径 | 页面 | 鉴权 |
| --- | --- | --- |
| `/login` | LoginPage | 否 |
| `/` | → `/workbench` | 是 |
| `/workbench` | 工作台（可无 session） | 是 |
| `/workbench/:sessionId` | 工作台+会话 | 是 |
| `/mcp` | 知识库（MCP） | 是 |
| `/skills` | 技能商店 | 是 |
| `/employees` | AI 员工占位/列表 | 是 |
| `/projects` | 项目管理占位 | 是 |

---

## 5. API 契约（首期）

| 用途 | 方法 |
| --- | --- |
| 登录 | `POST /api/auth/token` `{ userId }` |
| 当前用户 | `GET /api/auth/me` |
| Agents | `GET /api/agents` |
| 会话列表 | `GET /api/agents/{id}/sessions` |
| 消息 | `GET /api/agents/{id}/sessions/{sid}/messages` |
| 流式 | `POST /api/agents/{id}/chat/stream` body `{ message, sessionId? }` |
| 取消 | `POST /api/agents/{id}/chat/cancel` `{ sessionId }` |

Token：`localStorage` key `coworker.accessToken`（刷新保持登录）。

流式：解析自定义 SSE；BK-06 后替换 `shared/api/aetherStream.ts`。

---

## 6. 主流程

```mermaid
sequenceDiagram
  participant U as User
  participant L as Login
  participant W as Workbench
  participant A as Aether

  U->>L: 输入 userId
  L->>A: POST /auth/token
  A-->>L: accessToken
  L->>W: 进入工作台
  W->>A: GET agents / sessions
  U->>W: 发送消息
  W->>A: POST chat/stream
  A-->>W: SSE delta...
  W->>U: Bubble 增量
```

新建对话：清空本地 sessionId + 消息；首条 stream 的 `session` 事件回填并 `navigate`。

---

## 7. 关键组件组装

- `AppLayout`：顶栏 Logo、菜单（工作台/员工/项目）、用户区  
- `WorkbenchPage`：左 `ConversationPanel` + 资源入口；右 `ChatPanel`  
- `ChatPanel`：无消息 → Welcome+Prompts；有消息 → Bubble.List；底 Sender（隐藏上传）

---

## 8. 测试策略

- 手工：登录 → 列会话 → 发送 → 流式 → 停止  
- `pnpm build` + tsc  
- 流式 parser 可单测（有时间补）

---

## 9. 设计评审（自审）

| 项 | 结论 |
| --- | --- |
| 需求对齐 | 覆盖已确认范围；密钥/附件不做 |
| 架构 | Feature-based 合规 |
| 可行性 | 对接现有 Aether；proxy 解 CORS |
| 风险 | 后端未启动时仅 UI；流式随 BK-06 替换 |

**评审结论：通过。** 进入阶段 F。

---

## 10. 推进记录（2026-07-18 续）

已完成增量：

- 输入区「选择技能」：拉取 `GET /api/agents/{id}/skills`，多选后随 chat/stream 的 `skills` 白名单发送
- 会话菜单「清空对话」：对接 `POST .../sessions/{id}/reset`
- 工作台 UI：最近会话标题、资源卡片、Welcome/Prompts 样式贴近 mock

### 10.1 后端 BK-01/02/06 对接（同日）

| 项 | 前端改动 |
| --- | --- |
| BK-06 OpenAI 单轨流 | `aetherStream.ts` 解析 `data:` chunk / `[DONE]` / `X-Aether-Session-Id` / `aether.*`；下线自定义 event SSE |
| BK-02 会话删除 | 菜单「删除会话」→ `DELETE .../sessions/{id}`；新建对话改为 `POST .../sessions` |
| BK-01 附件 | `Upload` + `onPasteFile` → multipart `file`；chat body 带 `attachments: id[]`；无会话时先创建空会话 |

验收：`npm run build` 通过。
