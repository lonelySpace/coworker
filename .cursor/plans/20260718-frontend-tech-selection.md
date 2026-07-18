# 前端技术调研与选型 — AI 智能平台（Coworker）

> 阶段：A 理解需求 → B 计划 → C 可行性（调研）  
> 范围：纯前端；后端服务已有，本期不做后端实现  
> 日期：2026-07-18  
> 参考 UI：`05_参考资料/ui-mock-ai-workbench.png`

---

## 阶段 A — 需求理解（从前端视角）

### 目标

实现「AI 智能平台」Web 前端，首期对齐截图中的 **AI 工作台** 空态/对话入口体验；顶部导航预留另外两个业务模块入口。

### 角色与场景

| 角色 | 场景 |
| --- | --- |
| 未登录 | 需登录后才能使用工作台（后端 `/api/**` 强制鉴权；**前端补充登录页/流程**） |
| 已登录 | 持 Bearer JWT；会话/Agent/MCP/技能等按 `userId` 隔离 |

### 首期页面能力拆解（对照 UI）

1. **应用壳**：顶栏 Logo + 三模块导航 + 用户区（展示当前用户 / 退出；**不做「配置密钥」**）  
1b. **登录**：独立登录页或弹层；对接 `POST /api/auth/token`；登录后拉 `GET /api/auth/me`；未登录拦截受保护路由  
2. **AI 工作台**  
   - 左栏：新建对话、最近会话、资源入口（**知识库 = MCP** / 技能商店）  
   - 主区空态：欢迎语 + 4 个快捷提示卡片  
   - 底部输入：多行输入、选择技能、上传文件（含拖拽）、发送  
3. **预留路由**：AI 员工管理中心、智能项目管理（可先占位页）  
4. **隐含能力（对话开始后必有）**：消息列表、流式输出、Markdown/代码块、停止生成、会话切换、附件展示

### 非目标（本期不做）

- 后端 API / Agent / 模型服务实现  
- **「配置密钥」UI 及 `/api/credentials` 对接**（模型供应商密钥由后端/运维配置，前端不暴露）  
- 真匿名访客聊天（未登录不可调业务 API）  
- 完整员工管理、项目管理业务页（仅路由占位即可）  
- 移动端原生 App、暗色主题（除非后续明确）  
- 国际化多语言（UI 以中文为主）

### 成功标准（调研阶段）

- [x] 明确推荐技术栈及理由  
- [x] 与仓库既有 Cursor rules（React Feature-based）对齐  
- [x] 标明与自有后端对接的关键未知项  
- [ ] 用户确认选型后，进入代码设计（阶段 D）

### 假设

1. 后端为 Aether：会话/流式/技能/MCP 等 API 已存在；截图「知识库」产品语义对应 **MCP**（非传统 RAG 文档库）  
2. 首期以桌面浏览器为主（≥1280px），响应式可后置  
3. 部署形态为静态资源（CDN/Nginx）+ 反向代理到已有后端

### 关键未知项

- ~~流式协议~~ → **过渡：自定义 SSE；续期 BK-06 后单轨 OpenAI 兼容流（测试台同步）**（见 §12 / 后端续期文档）
- ~~知识库~~ → **已确认**：UI「知识库」对接后端 **MCP**（market / installed）
- ~~访客/登录~~ → **已确认**：前端补充登录（见下方 auth）；不做真匿名访客聊天
- 产品层：附件与后端能力不完全一致，需取舍（见 §12）

---

## 阶段 B — 调研计划（已执行）

1. 对照 UI 拆解前端能力与状态面  
2. 对照仓库 `.cursor/rules`（React 架构 / 编码规范）约束选型空间  
3. 对比框架（Vite SPA vs Next.js）、UI 库、数据层、流式对话方案  
4. 给出推荐栈、备选栈、风险与落地顺序  
5. 产出落盘至 `.cursor/plans/` 与 `01_调研资料/`

---

## 阶段 C — 可行性与选型结论

### 0. 仓库既有约束（硬边界）

| 约束来源 | 结论 |
| --- | --- |
| `react-coding-standards` | 默认 **React 18+ + TypeScript + 函数组件 + Hooks** |
| `react-architecture` | **Feature-based** 目录；`pages` 薄组装；服务端数据进 feature `api/` + hooks |
| 现状 | 无现成前端工程，可从零脚手架；项目生命周期目录已就绪 |

→ **框架族已锁定为 React + TS**；不在 Vue/Angular/Svelte 间摇摆。

---

### 1. 应用形态：Vite SPA vs Next.js

| 维度 | Vite + React（SPA） | Next.js（App Router） |
| --- | --- | --- |
| 与「后端已有」契合度 | 高：纯静态托管，CORS/代理对接即可 | 中：易做成 BFF，但易与现有后端职责重叠 |
| SEO | 工作台类产品几乎不需要 | 优势用不上 |
| 流式对话 | `fetch` + `ReadableStream` / SSE 均可 | 同样可以；若用 Route Handler 转发流更方便 |
| 复杂度 | 低，交付快 | 路由/SSR/边缘运行时学习与运维成本更高 |
| 后续扩展 | 可加轻量 BFF；必要时再迁 | 一步到位但偏重 |

**推荐：Vite + React 19 + TypeScript（SPA）**  
理由：用户明确「纯前端 + 后端已有」；首期无 SSR/SEO 诉求；部署与职责边界最清晰。

**备选：Next.js** — 仅当需要同仓 BFF（藏密钥、聚合流式协议、服务端 session）时再选。

---

### 2. UI 组件层：已锁定 Ant Design + Ant Design X

> **用户确认（2026-07-18）：采用 Ant Design。**

Ant Design 本身偏后台组件；对话场景应叠加官方 AI 套件：

| 包 | 职责 |
| --- | --- |
| `antd` | 布局、导航、按钮、Modal、Upload、Form、Table（管理中心）等 |
| **`@ant-design/x`（Ant Design X）** | **专为 AI 对话/LUI 设计的组件库** |
| `@ant-design/icons` | 图标 |
| `@ant-design/x-sdk`（可选） | 模型/Agent 数据流与流式状态管理；若自有后端协议不合，可不用，仅用 UI |
| `@ant-design/x-markdown`（可选） | 流式 Markdown 高性能渲染 |

**Ant Design X 与截图能力映射：**

| 截图区域 | X 组件 |
| --- | --- |
| 「你好，我是你的 Coworker」欢迎区 | `Welcome` |
| 2×2 快捷提示卡片 | `Prompts` |
| 底部输入 + 发送 | `Sender` |
| 选择技能 / 上传文件 | `Sender` 插槽 + `Attachments` |
| 最近会话列表 | `Conversations` |
| 对话气泡 / 流式输出 | `Bubble` / `Bubble.List`（支持 streaming、autoScroll） |
| 思考过程（若后端提供） | `Think` / `ThoughtChain` |
| 消息操作（复制/重试等） | `Actions` |
| 引用/文件卡片 | `Sources` / `FileCard` |
| 全局主题与中文 | `XProvider` + antd `ConfigProvider` locale |

文档：[Ant Design X 介绍](https://x.ant.design/components/introduce/)

**选型结论：** `antd`（壳与管理页）+ `@ant-design/x`（工作台对话）同一设计体系，不再使用 shadcn。

**注意：**

- X SDK 的 `useXChat` 等默认协议未必等于自有后端；**UI 用 X，流式适配仍可自研**，两者解耦。
- 主题用 antd Design Token 微调，尽量贴近 mock（浅蓝顶栏、圆角输入区），避免「纯 Ant Pro 后台感」。

---

### 3. 路由与应用壳

| 选型 | 说明 |
| --- | --- |
| **React Router v7** | SPA 标准；支持布局路由（顶栏壳 + 子页面） |
| 路由草案 | `/workbench`、`/employees`、`/projects`；工作台内会话可用 `/workbench/:conversationId` |

---

### 4. 数据与状态分层

| 类型 | 推荐方案 | 示例 |
| --- | --- | --- |
| 服务端数据 | **TanStack Query (React Query) v5** | 会话列表、MCP（知识库）、技能列表、用户信息 |
| 客户端 UI 状态 | **Zustand**（轻量）或 React Context | 侧栏折叠、当前会话 id、输入草稿 |
| 流式对话中的消息 | **独立 chat store / hook**（勿塞进 Query 缓存逐 token 写） | 进行中的 assistant 消息增量更新 |
| 表单 | React Hook Form + Zod（管理页需要时再加） | 登录等 |

原则（对齐架构规则）：

- Query 管「可缓存的服务端状态」  
- 流式进行中用本地状态；**流结束后**再 `invalidate` 会话列表/详情  
- 可派生数据不入库

---

### 5. 流式对话（最关键）

自有后端场景下，**不要默认绑定 Vercel AI SDK 协议**，除非后端已兼容。

| 方案 | 适用 | 评价 |
| --- | --- | --- |
| **A. 自研 Stream Client**（`fetch` + `ReadableStream` 或 SSE） | 后端自定义协议 | **推荐默认**；完全可控，与现有 API 对齐 |
| **B. `@ai-sdk/react` + Custom Transport** | 后端可输出 AI SDK Data Stream / OpenAI 兼容流 | 省消息状态样板；需协议对齐成本 |
| **C. 纯 WebSocket** | 后端已是 WS 双向推送 | 可行；前端用专用 hook；注意重连与心跳 |

**推荐落地：**

1. 在 `shared/api` 封装 `httpClient`（鉴权头、错误码、超时）  
2. 在 `features/chat-workbench` 实现 `useChatStream`：  
   - abort（停止生成）  
   - 竞态忽略（切换会话）  
   - 增量拼接 + 完成态落库/刷新 Query  
3. 若后端是 OpenAI-compatible `text/event-stream`，优先 SSE 解析；否则按实际 chunk 格式写 parser（协议适配层单独文件，便于换后端）

**刻意不做：** 前端配置/展示模型供应商密钥（`/api/credentials` 本期不对接）。

---

### 6. 内容渲染与附件

| 能力 | 推荐 |
| --- | --- |
| Markdown | `react-markdown` + `remark-gfm` |
| XSS | `rehype-sanitize`（禁止裸 `dangerouslySetInnerHTML`） |
| 代码高亮 | `shiki`（美观）或 `rehype-highlight`（更轻） |
| 文件上传 | 原生拖拽 + `<input type="file">`；上传走后端 multipart；UI 用自研/shadcn 按钮区 |
| 图标 | `lucide-react` |

---

### 7. 工程与质量

| 项 | 推荐 |
| --- | --- |
| 包管理 | pnpm |
| 语言 | TypeScript strict |
| Lint/Format | ESLint + Prettier（或 Biome，二选一，团队定） |
| 路径别名 | `@/` → `src/` |
| 环境变量 | `VITE_API_BASE_URL` |
| 代理 | Vite `server.proxy` 开发期转发，避免 CORS 摩擦 |
| 测试 | Vitest + Testing Library（关键 hook：流式解析、会话切换竞态） |
| 部署 | 静态构建 → Nginx/CDN；`/api` 反代到已有后端 |

---

### 8. 推荐技术栈（结论 · 已按用户选择更新）

```text
Vite 6+ + React 19 + TypeScript
React Router v7
antd（应用壳 / 管理中心）
@ant-design/x（AI 工作台对话组件）
@ant-design/icons
TanStack Query v5
Zustand（全局 UI，可选；会话流式状态优先用 X 组件受控 + feature hook）
自研 Stream Client（SSE / fetch stream，按后端协议适配；X SDK 可选）
流式 Markdown：优先评估 @ant-design/x-markdown，否则 react-markdown + sanitize
pnpm + ESLint/Prettier + Vitest
```

**已否决：** shadcn/ui 作为主 UI 体系（与 antd/X 双轨并存不推荐）。

---

### 9. 建议的前端模块切分（对齐 Feature-based）

```text
src/
  app/                 # Provider、路由、全局 Layout（顶栏）
  pages/               # workbench / employees / projects 薄页面
  features/
    chat-workbench/    # 欢迎空态、消息区、输入框、流式
    conversation-list/ # 最近会话、新建对话
    mcp/               # UI 文案「知识库」；对接 MCP market / installed
    skill-store/       # 技能选择器 / 商店
    auth/              # 登录页、token 存储、路由守卫、顶栏用户区 / 退出
  entities/
    conversation/      # 会话实体类型与基础映射（可选）
    message/
    agent/             # Agent 实体（后端以 agentId 为聊天维度）
    mcp/               # MCP 市场项与已安装记录（可选）
  shared/
    api/               # httpClient、错误类型、Aether SSE 解析
    ui/                # 基于 antd 的通用封装（若有）
    config/            # VITE_API_BASE_URL / 默认 agentId
```

首期实现优先级建议（已按 Aether API 调整）：

1. 应用壳 + 工作台布局（静态还原截图）  
2. Vite proxy + **登录流程**（`POST /api/auth/token` → 存 Bearer；`GET /api/auth/me`；未登录跳转登录）  
3. `GET /api/agents` 选默认 Agent  
4. 会话列表 `GET .../sessions` + 消息历史  
5. 流式对接 `POST .../chat/stream` + cancel（过渡期旧 SSE；BK-06 后 OpenAI 兼容）  
6. 技能选择（`skills` 字段 / market）  
7. 知识库（MCP）：市场列表 / 已安装 / install·uninstall；对话请求可带 `mcp` 配置  
8. 员工管理中心 ↔ Agents CRUD；项目管理可后置占位

---

### 10. 风险与缓解

| 风险 | 缓解 |
| --- | --- |
| 流式协议迁移中 | 后端 BK-06 将**单轨**改为 OpenAI 兼容流（测试台同步）；落地前暂用旧 SSE 适配器，落地后与测试台同一套 OpenAI 流 |
| CORS（后端未开） | 开发用 Vite `proxy`；生产同域反代或后端补 CORS |
| 无「空会话创建」API | 「新建对话」前端本地占位；首条消息后用 `session` 事件回填 id |
| 后端无完整 OAuth/密码体系 | 首期登录以 Aether `POST /api/auth/token` + `userId` 为准（dev 签发 JWT）；UI 做正式登录页，避免依赖长期裸传 `X-User-Id` |
| 截图「上传文件」 | 无聊天 multipart → 首期隐藏或对接工作区文本 API |
| Markdown XSS | sanitize / 评估 x-markdown |
| 流式中切换会话串台 | AbortController + sessionId 校验；停止时调 cancel |

---

### 11. 设计评审（阶段 E 预审 — 选型层）

| 检查项 | 结论 |
| --- | --- |
| 需求对齐 | 工作台主路径可对齐；知识库→MCP；**含登录**；附件需降级；**不做配置密钥** |
| 可行性 | **与 Aether 可对接**（见 §12） |
| 架构规范 | 符合 Feature-based / React TS 规则 |
| 复杂性 | SPA + antd/X + 自研 Aether SSE 适配器 |
| 可测性 | SSE parser / 竞态可单测 |

**选型评审结论：通过**  
流式协议与后端路径已锁定；可进入阶段 D 代码设计（若你确认开始）。

---

### 12. 后端对齐：agentscope-aether（2026-07-18 已核对源码）

| 项 | 结论 |
| --- | --- |
| 后端路径 | `C:\Users\hongc\Documents\AI\agentscope-aether` |
| 技术 | Spring Boot 4 + WebFlux，默认端口 **8090** |
| 聊天流式 | **已对接 BK-06**：OpenAI 兼容 SSE（`web/src/shared/api/aetherStream.ts`） |
| 非流式 | `POST .../chat` → `{ sessionId, reply }` |
| 取消 | `POST .../chat/cancel` + `{ sessionId }`（建议同时 AbortController） |
| 会话 | `GET .../sessions`、`GET .../sessions/{sid}/messages`、`POST .../reset` |
| 鉴权 | `Authorization: Bearer` **或** `X-User-Id`；`/api/**` 需认证 |
| 登录 API | `POST /api/auth/token` body `{ userId }` → `{ accessToken, tokenType, expiresIn, userId }`（dev 可匿名签发）；`GET /api/auth/me` → `{ userId }` |
| CORS | **代码未开**；同源测试台不需要；Vite SPA 需 proxy |
| OpenAI 兼容对外 API | **无**（模型侧才是 OpenAI 兼容） |
| 知识库（产品语义） | **= MCP**：`GET /api/market/mcp`、`GET /api/agents/{id}/mcp/installed`、install/uninstall；聊天 body 可带 `mcp` |
| 聊天 multipart 上传 | **无**（有工作区文本读写） |

**SSE 事件（`StreamEvent`）：** `type` ∈ `session` | `delta` | `tool_start` | `tool_end` | `done` | `error` | `cancelled`；增量文本在 `delta`；新建会话 id 在 `session` 事件的 `sessionId`。

**与 Ant Design X 映射：**

| X 组件 | Aether |
| --- | --- |
| Conversations | `GET .../sessions`（title / lastPreview / updatedAt） |
| Bubble.List | 历史 `messages` + 流式拼 `delta` |
| Sender | `POST .../chat/stream`；停止 → cancel |
| Prompts / Welcome | 前端静态（后端无 prompts API） |
| Attachments | **暂不对齐** |
| 「配置密钥」 | **本期不做**（不对接 `/api/credentials`；顶栏不展示该按钮） |
| 「知识库」 | **MCP**：`/api/market/mcp` + `/api/agents/{id}/mcp/installed` + install/uninstall；侧栏入口进 MCP 管理/选择 |
| 「登录 / 用户区」 | `POST /api/auth/token` + `GET /api/auth/me`；httpClient 统一带 `Authorization: Bearer`；退出清 token |
| 「AI 员工」 | `/api/agents` CRUD |
| 「技能商店」 | `/api/market/skills` + install |

**登录前端约定（首期）：**

1. 路由：`/login`（或 Modal）；未带有效 token 访问业务页 → 重定向登录  
2. 表单：至少 `userId`（与当前后端契约一致；后续若后端加密码/SSO 再扩展）  
3. 成功：持久化 `accessToken`（`localStorage` 或 `sessionStorage`，设计阶段再定）  
4. `shared/api/httpClient`：自动附带 Bearer；401 → 清会话并回登录  
5. 顶栏：展示 `userId` + 退出；截图「访客 / 登录后同步」改为「已登录用户」态

**流式客户端：** BK-06 前过渡用旧 SSE 适配器；BK-06 后与测试台统一为 OpenAI 兼容流。

**对齐总评：主路径可对上；Vite proxy + 流式适配（随 BK-06 切换协议）即可开工。**

---

## 待产品确认（可选，不阻塞阶段 D）

1. 「上传文件」：首期隐藏，还是对接工作区 API？（后端暂无聊天附件 API，见 §13）  
2. Token 存 `localStorage`（刷新保持登录）还是 `sessionStorage`（关页即清）？

---

### 13. 后端能力缺口清单（相对当前前端范围 · 2026-07-18）

> 已整理为后端续期文档：  
> `C:\Users\hongc\Documents\AI\agentscope-aether\docs\需求\Aether-续期能力清单.md`  
> （含 OpenAI 兼容流 BK-06；下文为摘要对照。）

对照：截图工作台 + 已确认范围（登录 / 知识库=MCP / 不做配置密钥）与 Aether 现有 API。

#### A. 前端可绕过（不阻塞开工）

| 缺口 | 现状 | 前端临时方案 |
| --- | --- | --- |
| CORS | 代码未配置跨域 | Vite `proxy`；生产 Nginx 同域反代 |
| 空会话创建 | 仅首次 chat 时建会话 | 「新建对话」本地占位，首条消息后用 `session` 事件回填 |
| 会话重命名 / 删除 | 仅有 list / messages / reset | 首期不做删除重命名；或 reset 当「清空」 |
| 快捷提示 / Welcome 文案 API | 无 | 前端静态 Prompts |
| OpenAI 兼容流 | 续期 BK-06：单轨改造 + 测试台切换 | 落地前临时旧 SSE 适配；落地后走 OpenAI 兼容客户端 |

#### B. 建议后端补齐（体验/产品完整度）

| 优先级 | 缺口 | 建议能力 | 影响 |
| --- | --- | --- | --- |
| P1 | **聊天附件上传** | `multipart` 上传（或明确约定：附件先入 workspace 再引用 path） | 截图有「上传文件」；现仅工作区文本 PUT |
| P1 | **会话删除** | `DELETE /api/agents/{agentId}/sessions/{sessionId}` | 侧栏「最近会话」管理基本操作 |
| P2 | **会话重命名** | `PATCH .../sessions/{sid}` `{ title }` | 列表可读性 |
| P2 | **显式创建空会话** | `POST .../sessions` → `{ id, title }` | 与「新建对话」一一对应，少前端假会话 |
| P2 | **CORS 可配置开关** | 开发环境允许前端源 | 无 proxy 时联调更省事 |
| P3 | **登录加固** | 密码 / SSO / 关 `allow-dev-issue` 的生产策略 | 现 `POST /api/auth/token` + `userId` 仅适合联调；前端登录页可先接，安全靠后端后续 |
| P3 | **会话/消息分页** | `cursor` / `limit` | 历史变长后性能 |
| P3 | **流式中持久化 tool 事件**（可选） | transcript 含 tool 或单独 timeline | 刷新后工具调用过程可回放 |
| 见下 | **用户管理** | 见 §13.E | 现仅有「身份字符串」，无用户实体/注册/角色 |

#### C. 明确不在本期（前后端都可不做）

| 项 | 说明 |
| --- | --- |
| `/api/credentials` 前端暴露 | 已剔除；密钥继续后端/运维配置即可 |
| 传统 RAG「文档知识库」 | 产品「知识库」已映射为 **MCP**，勿再按文档库补 API |
| 智能项目管理完整业务 | 前端占位即可；后端亦无对应域 |
| 真匿名访客 | 前后端都不做 |

#### D. 后端已具备、前端可直接用（缺口对照用）

登录 token/me · Agents CRUD · chat/stream + cancel · sessions/messages/reset · skills · market skills/MCP · MCP installed · workspace 文件 · 子 Agent 编排（后置）

**结论：** 主路径（登录 + 会话 + SSE 聊天 + MCP/技能）**后端已够前端开工**；缺口集中在 **附件上传、会话删除/重命名/空建、CORS、生产级登录**。P1 建议优先补附件约定与会话删除。

#### E. 用户管理：后端现在有没有？要不要补？

| 层次 | Aether 现状 | 说明 |
| --- | --- | --- |
| 用户隔离 | **有** | 会话/Agent 上下文按 `userId`（gateKey）隔离 |
| 鉴权入口 | **有（薄）** | `X-User-Id` 或 JWT；`POST /api/auth/token` 按 `userId` 签发（dev） |
| 用户实体/表 | **无** | 无注册、密码、资料、禁用、角色/权限 CRUD |
| 用户管理后台 API | **无** | 产品需求里「管理员 / 用户管理」标在 P3，尚未落地 |

**结论：**

1. **联调 / 首期前端：** 可以**不先做完整用户管理**。前端登录页填 `userId` → 换 JWT 即可跑通（与后端设计一致）。  
2. **要上生产、多真实用户：** **需要**补用户体系，二选一：  
   - **自建**：用户表 + 注册/登录（密码或验证码）+（可选）角色/管理员 API；关掉 dev 签发；或  
   - **外接 IdP**：企业 SSO / OIDC / 统一认证，Aether 只校验 JWT、读 `sub` 当 `userId`。  
3. **「用户管理」≠「AI 员工管理」**：后者是 `/api/agents`，已有；前者是真人账号体系，目前缺失。

**建议优先级：** 前端开工不阻塞；若产品要对外部用户开放，把「用户注册登录（或 SSO）」提到与 P1 附件同级规划，否则前端「登录」只是联调壳。

下一步：你说「开始做设计 / 开始做」后进入 **阶段 D — 代码设计**。
