# AI 员工管理中心 — 卡片化 + 创建时装技能/MCP

## 阶段 A — 需求理解

### 目标
重做「AI 员工管理中心」为卡片网格；新建员工时除基本信息外，可勾选安装市场技能与 MCP（知识库）。

### 成功标准
1. 列表为卡片（风格对齐技能/知识库卡），展示名称、描述、模型、启用状态等。
2. 「新建员工」表单含：id / name / description / modelId（必填）/ sysPrompt（可选）+ 技能多选 + MCP 多选。
3. 创建成功后按所选依次调用 install skill / install mcp；部分失败有提示。
4. `pages/EmployeesPage` 薄组装；逻辑在 `features/agent`（或 employee UI 子模块）。

### 非目标
- 不做凭证（credentials）配置 UI
- 不做完整编辑页 / 技能热更新管理（本迭代仅创建时装）
- 不改后端 DTO

### 约束
- `POST /api/agents` 必填 `modelId`（当前前端创建缺此字段，一并补齐）
- 无模型列表 API：`modelId` 用输入 + 从已有员工模型作快捷选项

---

## 阶段 B — 计划

1. 扩展 `agentApi`：create / delete / AgentDetail 类型。
2. 导出 skill-store 的 market/install。
3. `EmployeePanel` + `EmployeeCard` + `CreateEmployeeModal`。
4. `EmployeesPage` 薄组装。
5. 验证创建 → 安装 → 列表刷新。

---

## 阶段 C — 可行性

| 项 | 结论 |
| --- | --- |
| CRUD Agent | 已有 |
| Market list + install | 已有 |
| 创建后串行 install | 前端编排即可 |
| 卡片风格 | 复用技能卡视觉语言 |

可执行。

---

## 阶段 D — 代码设计

### 归属
- `features/agent/api/agentApi.ts` — createAgent / deleteAgent
- `features/agent/components/EmployeePanel.tsx` — 列表+弹窗编排
- `features/agent/components/EmployeeCard.tsx`
- `features/agent/components/CreateEmployeeModal.tsx`
- `pages/EmployeesPage.tsx` — `<EmployeePanel />`

### 创建流程
```text
校验表单 → POST /api/agents
  → for skillId in selectedSkills: POST .../market/skills/{id}/install
  → for mcpId in selectedMcp: POST .../market/mcp/{id}/install
  → 汇总失败项 toast → 关闭弹窗 → invalidate agents
```

### 卡片字段
图标字、名称、启用 Tag、description（2–3 行）、modelId、操作：设为当前并进工作台 / 删除（确认）。

### 刻意不做
编辑弹窗、凭证、沙箱字段。

---

## 阶段 E — 设计评审（自审）

通过：范围闭合、依赖方向合规（agent → skill-store/knowledge-mcp 仅 index）、创建必填 modelId 补齐。

进入 F。

---

## 阶段 F/G/H — 交付记录

- 已实现卡片列表、新建（含技能/MCP 安装）、进入对话、删除。
- 验证：`npm run build` 通过。
- 自审：page 薄组装；创建补齐必填 `modelId`；安装失败部分提示。
