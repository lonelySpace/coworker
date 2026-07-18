import { CodeHighlighter } from '@ant-design/x'
import { MarkdownErrorBoundary } from '@/features/chat-workbench/components/MarkdownErrorBoundary'

/** 与 Prism 全量包对齐的常见语言（未知语言一律回退 markdown，避免抛错白屏） */
const PRISM_LANGS = new Set([
  'markup',
  'css',
  'clike',
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'json',
  'json5',
  'yaml',
  'markdown',
  'sql',
  'python',
  'java',
  'c',
  'cpp',
  'csharp',
  'go',
  'rust',
  'ruby',
  'php',
  'swift',
  'kotlin',
  'bash',
  'powershell',
  'docker',
  'diff',
  'graphql',
  'protobuf',
  'ini',
  'toml',
  'properties',
  'less',
  'scss',
  'scala',
  'r',
  'lua',
  'perl',
  'objectivec',
  'wasm',
  'mermaid',
  'latex',
  'plsql',
])

type SafeCodeBlockProps = {
  lang?: string
  code: string
  headerLabel?: string
}

function PlainFallback({ code }: { code: string }) {
  return (
    <pre
      style={{
        margin: '8px 0',
        padding: 12,
        background: '#f6f8fa',
        borderRadius: 8,
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        fontSize: 13,
        lineHeight: 1.55,
      }}
    >
      <code>{code}</code>
    </pre>
  )
}

/** 未知语言回退；高亮异常被 Boundary 吃掉 */
export function SafeCodeBlock({ lang, code, headerLabel }: SafeCodeBlockProps) {
  const raw = (lang || '').trim().toLowerCase() || 'markdown'
  const safeLang = PRISM_LANGS.has(raw) ? raw : 'markdown'
  const text = typeof code === 'string' ? code : String(code ?? '')

  return (
    <MarkdownErrorBoundary resetKey={`${safeLang}:${text.length}`} fallback={<PlainFallback code={text} />}>
      <CodeHighlighter
        lang={safeLang}
        // 全量 Prism：语言已注册，避免 PrismLight 未 register 导致异常
        prismLightMode={false}
        header={
          headerLabel === undefined
            ? undefined
            : headerLabel
              ? (
                  <div style={{ padding: '4px 8px', fontSize: 12, color: '#667085' }}>
                    {headerLabel}
                  </div>
                )
              : false
        }
        style={{ margin: '8px 0', maxWidth: '100%' }}
      >
        {text}
      </CodeHighlighter>
    </MarkdownErrorBoundary>
  )
}
