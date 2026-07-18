import { KnowledgeBasePanel } from '@/features/knowledge-mcp'
import { WorkbenchShell } from '@/features/workbench-shell'

export function McpPage() {
  return (
    <WorkbenchShell activeResource="mcp">
      <KnowledgeBasePanel />
    </WorkbenchShell>
  )
}
