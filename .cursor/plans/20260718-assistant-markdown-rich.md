# 助手 Markdown 富格式增强

## 目标
助手回答支持常见富格式：Markdown GFM、内嵌 HTML（消毒）、Mermaid、JSON/SQL 及主流编程语言高亮。

## 非目标
- 不执行任意 HTML 脚本
- 不做完整 IDE 编辑器

## 方案
- XMarkdown：允许 HTML + DOMPurify；`openLinksInNewTab`
- 代码块：`CodeHighlighter` 全量 Prism（`prismLightMode={false}`）+ lang 别名
- `mermaid` fence → Mermaid 组件（流式未闭合时显示源码）
- `json` 非流式时可 pretty-print（合法 JSON）

## 设计评审
通过。
