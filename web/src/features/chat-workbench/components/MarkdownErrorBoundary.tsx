import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  fallback?: ReactNode
  /** 仅当业务内容变化时重置错误，避免每帧 children 新引用导致反复重试死循环 */
  resetKey?: string | number
}

type State = {
  error: Error | null
}

/** 吞掉 Markdown/高亮/图表渲染异常，避免整页白屏 */
export class MarkdownErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('[AssistantMarkdown]', error, info.componentStack)
  }

  componentDidUpdate(prevProps: Props) {
    if (
      this.state.error &&
      prevProps.resetKey !== this.props.resetKey &&
      this.props.resetKey !== undefined
    ) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return this.props.fallback ?? (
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
          }}
        >
          {String(this.state.error.message || '内容渲染失败')}
        </pre>
      )
    }
    return this.props.children
  }
}
