import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/app/layout/AppLayout'
import { RequireAuth } from '@/features/auth'
import { EmployeesPage } from '@/pages/EmployeesPage'
import { LoginPage } from '@/pages/LoginPage'
import { McpPage } from '@/pages/McpPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { SkillsPage } from '@/pages/SkillsPage'
import { WorkbenchPage } from '@/pages/WorkbenchPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/" element={<Navigate to="/workbench" replace />} />
          {/* 单一路由，避免 /workbench → /workbench/:id 时重挂载导致流式消息丢失 */}
          <Route path="/workbench/:sessionId?" element={<WorkbenchPage />} />
          <Route path="/mcp" element={<McpPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/workbench" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
