import { XMarkdown, type ComponentProps } from '@ant-design/x-markdown'
import Latex from '@ant-design/x-markdown/plugins/Latex'
import { useMemo, type ReactNode } from 'react'
import { MarkdownErrorBoundary } from '@/features/chat-workbench/components/MarkdownErrorBoundary'
import { MermaidBlock } from '@/features/chat-workbench/components/MermaidBlock'
import { SafeCodeBlock } from '@/features/chat-workbench/components/SafeCodeBlock'
import '@ant-design/x-markdown/themes/light.css'

/** fence 语言别名 → 高亮语言名 */
const LANG_ALIASES: Record<string, string> = {
  js: 'javascript',
  jsx: 'jsx',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'tsx',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  go: 'go',
  golang: 'go',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  bash: 'bash',
  yml: 'yaml',
  yaml: 'yaml',
  md: 'markdown',
  markdown: 'markdown',
  html: 'markup',
  htm: 'markup',
  xml: 'markup',
  svg: 'markup',
  vue: 'markup',
  css: 'css',
  scss: 'scss',
  less: 'less',
  json: 'json',
  jsonc: 'json',
  json5: 'json',
  sql: 'sql',
  mysql: 'sql',
  pgsql: 'sql',
  postgres: 'sql',
  postgresql: 'sql',
  csharp: 'csharp',
  cs: 'csharp',
  cpp: 'cpp',
  'c++': 'cpp',
  cxx: 'cpp',
  c: 'c',
  java: 'java',
  kt: 'kotlin',
  kotlin: 'kotlin',
  swift: 'swift',
  php: 'php',
  dockerfile: 'docker',
  docker: 'docker',
  plaintext: 'markdown',
  text: 'markdown',
  txt: 'markdown',
  conf: 'properties',
  ini: 'ini',
  toml: 'toml',
  graphql: 'graphql',
  gql: 'graphql',
  proto: 'protobuf',
  protobuf: 'protobuf',
  diff: 'diff',
  patch: 'diff',
  mermaid: 'mermaid',
}

function extractText(children: ReactNode): string {
  if (typeof children === 'string') return children
  if (typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(extractText).join('')
  if (children && typeof children === 'object' && 'props' in children) {
    return extractText((children as { props: { children?: ReactNode } }).props.children)
  }
  return ''
}

function normalizeLang(lang?: string) {
  if (!lang) return 'markdown'
  const raw = lang.trim().split(/\s+/)[0]?.toLowerCase() || 'markdown'
  return LANG_ALIASES[raw] || raw
}

function formatJsonIfPossible(code: string, streaming?: boolean) {
  if (streaming) return code
  try {
    return JSON.stringify(JSON.parse(code), null, 2)
  } catch {
    return code
  }
}

function createMarkdownCode(streaming?: boolean) {
  return function MarkdownCode({ children, lang, block, className }: ComponentProps) {
    if (!block) {
      return <code className={className}>{children}</code>
    }

    const code = extractText(children).replace(/\n$/, '')
    const normalized = normalizeLang(lang)

    if (normalized === 'mermaid') {
      if (streaming || !code.trim()) {
        return <SafeCodeBlock lang="markdown" code={code} headerLabel="mermaid" />
      }
      return (
        <MarkdownErrorBoundary
          resetKey={code}
          fallback={<SafeCodeBlock lang="markdown" code={code} headerLabel="mermaid" />}
        >
          <MermaidBlock source={code} />
        </MarkdownErrorBoundary>
      )
    }

    const display = normalized === 'json' ? formatJsonIfPossible(code, streaming) : code
    return <SafeCodeBlock lang={normalized} code={display} />
  }
}

type AssistantMarkdownProps = {
  content: string
  streaming?: boolean
}

/**
 * 助手富文本：Markdown/HTML/LaTeX/Mermaid/多语言代码。
 *
 * 注意：不要对 XMarkdown 开 `streaming.hasNextChunk`。
 * 该模式在 components 引用变化时会触发 useStreaming 死循环（Maximum update depth）。
 */
export function AssistantMarkdown({ content, streaming }: AssistantMarkdownProps) {
  const markdownCode = useMemo(() => createMarkdownCode(streaming), [streaming])
  const components = useMemo(() => ({ code: markdownCode }), [markdownCode])
  const latexExtensions = useMemo(() => Latex(), [])

  if (!content) return null

  // 流式光标自行追加，避免启用 XMarkdown 内部 streaming cache
  const displayContent = streaming ? `${content}▍` : content

  return (
    <MarkdownErrorBoundary
      resetKey={content}
      fallback={
        <pre
          style={{
            margin: 0,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontSize: 14,
            lineHeight: 1.65,
          }}
        >
          {displayContent}
        </pre>
      }
    >
      <div className="coworker-assistant-md">
        <XMarkdown
          content={displayContent}
          openLinksInNewTab
          escapeRawHtml={false}
          config={streaming ? undefined : { extensions: latexExtensions }}
          components={components}
        />
      </div>
    </MarkdownErrorBoundary>
  )
}
