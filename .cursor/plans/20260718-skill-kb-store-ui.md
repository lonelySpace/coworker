# 技能商店 / 知识库界面重做

## 阶段 A — 需求理解

### 目标
按设计稿重做「技能商店」「知识库」主内容区：搜索 + 分类/归属筛选 + 卡片网格；侧栏「资源」入口与选中态对齐稿面；保留安装到当前 Agent 能力。

### 角色 / 场景
登录用户在 AI 工作台侧栏进入资源页，浏览市场技能 / MCP 知识库，筛选后安装到当前 Agent。

### 成功标准
1. 技能商店视觉接近稿：搜索、类别 chips、归属 segmented、标题计数、三列卡片（图标字、标题、标签、描述、热度）。
2. 知识库视觉接近稿：返回对话、说明文案、类型 tabs、二级分类、搜索、归属、卡片（图标、标签、归属行、描述、MCP ID、要点、调用量、状态）。
3. `/skills`、`/mcp` 与工作台共用左侧会话+资源侧栏；资源卡有选中态。
4. 数据仍来自 `/api/market/skills`、`/api/market/mcp` 与已安装接口；安装能力保留。
5. `pages` 保持薄组装；逻辑在 `features/skill-store`、`features/knowledge-mcp`。

### 非目标
- 不改顶栏 IA（员工中心/项目管理）
- 不扩展后端 Market DTO（本迭代不做）
- 不做技能/MCP 详情页、上架管理
- 不引入 credentials 配置

### 约束与假设
- 后端 `MarketSkillItem` / `MarketMcpItem` 仅有 id/name/description/version(+skillName|serverKey/config)。
- **假设**：分类、归属、热度、要点等用前端展示层推导/稳定伪数据补齐，仅供筛选与视觉；真实字段以后端为准。
- 市场条目少时卡片少，但布局/筛选控件仍完整展示。

---

## 阶段 B — 计划

1. 抽出 `WorkbenchShell`（侧栏 + children），Workbench / Skills / Mcp 共用。
2. 侧栏 ResourceCard：文案对齐稿；按路由高亮。
3. `skill-store`：market/installed/install API + 展示映射 + `SkillStorePanel`。
4. `knowledge-mcp`：market API 补齐 + 展示映射 + `KnowledgeBasePanel`。
5. `SkillsPage` / `McpPage` 改为薄组装。
6. 手工验证筛选、安装、返回对话、侧栏高亮。

### 风险
- 市场数据稀少 → UI 空但不破版；接受。
- 展示层伪字段可能与真实业务不一致 → 文档标明「展示用」。

### 验证
- 打开 `/skills`、`/mcp`：布局与稿一致量级。
- 筛选/搜索生效；安装成功 toast + 已安装态。
- `tsc` / lint 无新增错误。

---

## 阶段 C — 可行性

| 项 | 结论 |
| --- | --- |
| 路由 `/skills` `/mcp` | 已有，可包 Shell |
| Market API | 已有，字段够做基础卡 |
| 安装 API | SkillsPage/McpPage 已用 |
| 侧栏复用 | ConversationPanel 可抽 activeResource |
| 架构 | feature 组件 + 薄 page，合规 |

计划可执行。

---

## 阶段 D — 代码设计

### 边界归属

| 模块 | 路径 |
| --- | --- |
| 工作台壳 | `features/workbench-shell`（或 `app/layout/WorkbenchShell`） |
| 技能商店 UI | `features/skill-store/components/*` |
| 知识库 UI | `features/knowledge-mcp/components/*` |
| 侧栏资源卡 | `features/conversation-list` 小改 |
| 页面 | `pages/SkillsPage`、`McpPage`、`WorkbenchPage` 只组装 |

### 结构

```text
features/workbench-shell/
  components/WorkbenchShell.tsx
  index.ts

features/skill-store/
  api/skillApi.ts          # + market / installed / install
  model/skillPresentation.ts
  components/SkillStorePanel.tsx
  components/SkillCard.tsx
  hooks/useSkillMarket.ts
  index.ts

features/knowledge-mcp/
  api/mcpApi.ts            # + market / install
  model/mcpPresentation.ts
  components/KnowledgeBasePanel.tsx
  components/McpCard.tsx
  hooks/useMcpMarket.ts
  index.ts
```

### 主流程
1. Shell 拉 sessions，渲染 ConversationPanel；`activeResource`: `skills` | `mcp` | null。
2. SkillStorePanel：拉 market + installed → 映射 `SkillCardView` → 本地 filter → 网格；安装 mutation。
3. KnowledgeBasePanel：同上；顶栏「返回对话」→ `/workbench`。

### 展示映射（刻意前端补齐）

**SkillCardView**：id, name, description, version, skillName, category(`office`|`business`), source(`official`|`maker`), usageLabel, iconChar, iconColor, installed。

**McpCardView**：id, name, description, version, serverKey, kind(`doc`|`system`), source(`official`|`dept`), ownerLine, mcpIdDisplay, highlights[], usageLabel, statusLabel, iconChar, iconColor, installed。

推导规则（稳定、可测）：
- iconChar = name 首字；色从固定调色板按 id hash。
- skill category：名称/描述含「业务|指标|经营」→ business，否则 office。
- skill source：id/name 含 maker/创客 → maker，否则 official。
- mcp kind：含「系统|库表|database」→ system，否则 doc。
- mcp source：含「部门|dept」→ dept，否则 official。
- usageLabel：由 id hash 生成稳定伪热度（如 `1.2w`）。
- highlights：从 description 按句号/分号切最多 3 条；不足则省略块。

### 接口（沿用）
- `GET /api/market/skills`、`GET /api/market/mcp`
- `GET .../market/skills/installed`、`POST .../install`
- `GET .../mcp/installed`、`POST .../market/mcp/{id}/install`

### 失败与安全
- 加载失败 Empty + 重试文案；安装失败 message.error。
- 不渲染 HTML；描述纯文本。

### 测试策略
- 手工：筛选、搜索、安装、返回、侧栏高亮、窄屏换行。
- 类型检查。

### 取舍
- **共用 WorkbenchShell** 而非各自复制侧栏 → 对齐稿且少重复。
- **不改后端 DTO** → 交付快；伪字段仅展示。
- **不内置 15 条假技能** → 避免安装失败；卡片数=真实市场条数。

### 刻意不做
详情抽屉、创建/上架、密钥配置入口、改顶栏。

---

## 阶段 E — 设计评审（自审）

| 检查项 | 结论 |
| --- | --- |
| 需求对齐 | 覆盖稿面主结构与安装；伪字段已声明 |
| 可行性 | 现有 API/路由足够 |
| 架构 | feature 归属与依赖方向合规；page 薄 |
| 复杂性 | Shell 抽取合理；无过度抽象 |
| 风险 | 市场条目少时视觉稀疏——可接受 |
| 可测性 | 手工路径清晰 |

**评审结论：通过。** 进入阶段 F。

---

## 阶段 F/G/H — 交付记录

- 已实现：`WorkbenchShell`、技能商店卡片筛选、知识库卡片筛选、侧栏资源高亮。
- 验证：`npm run build`（tsc + vite）通过。
- 自审：page 薄组装；分类/热度等为前端展示层补齐，未改后端 DTO。
