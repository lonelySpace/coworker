import { useQuery } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { fetchAgents } from '@/features/agent/api/agentApi'
import { DEFAULT_AGENT_STORAGE_KEY } from '@/shared/config/env'
import type { AgentSummary } from '@/shared/api/types'

type AgentsContextValue = {
  agents: AgentSummary[]
  agentId: string
  setAgentId: (id: string) => void
  isLoading: boolean
  isError: boolean
  error: Error | null
  refetch: () => void
}

const AgentsContext = createContext<AgentsContextValue | null>(null)

export function AgentsProvider({ children }: { children: ReactNode }) {
  const query = useQuery({
    queryKey: ['agents'],
    queryFn: fetchAgents,
  })

  const agents = query.data?.items ?? []
  const [agentId, setAgentIdState] = useState<string>(
    () => localStorage.getItem(DEFAULT_AGENT_STORAGE_KEY) || '',
  )

  useEffect(() => {
    if (!agents.length) return
    const stored = localStorage.getItem(DEFAULT_AGENT_STORAGE_KEY)
    const exists = stored && agents.some((a) => a.id === stored)
    if (exists && stored) {
      setAgentIdState(stored)
      return
    }
    const first = agents[0]?.id
    if (first) {
      localStorage.setItem(DEFAULT_AGENT_STORAGE_KEY, first)
      setAgentIdState(first)
    }
  }, [agents])

  const setAgentId = useCallback((id: string) => {
    localStorage.setItem(DEFAULT_AGENT_STORAGE_KEY, id)
    setAgentIdState(id)
  }, [])

  const value = useMemo<AgentsContextValue>(
    () => ({
      agents,
      agentId,
      setAgentId,
      isLoading: query.isLoading,
      isError: query.isError,
      error: query.error,
      refetch: () => {
        void query.refetch()
      },
    }),
    [agents, agentId, setAgentId, query.isLoading, query.isError, query.error, query.refetch],
  )

  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>
}

export function useAgents() {
  const ctx = useContext(AgentsContext)
  if (!ctx) {
    throw new Error('useAgents must be used within AgentsProvider')
  }
  return ctx
}
