import { SkillStorePanel } from '@/features/skill-store'
import { WorkbenchShell } from '@/features/workbench-shell'

export function SkillsPage() {
  return (
    <WorkbenchShell activeResource="skills">
      <SkillStorePanel />
    </WorkbenchShell>
  )
}
