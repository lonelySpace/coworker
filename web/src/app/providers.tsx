import { XProvider } from '@ant-design/x'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import type { ReactNode } from 'react'
import { AgentsProvider } from '@/features/agent'
import { AuthProvider } from '@/features/auth'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        locale={zhCN}
        theme={{
          token: {
            colorPrimary: '#3b6ff5',
            borderRadius: 10,
            fontFamily:
              '"Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
          },
        }}
      >
        <XProvider>
          <App>
            <AuthProvider>
              <AgentsProvider>{children}</AgentsProvider>
            </AuthProvider>
          </App>
        </XProvider>
      </ConfigProvider>
    </QueryClientProvider>
  )
}
