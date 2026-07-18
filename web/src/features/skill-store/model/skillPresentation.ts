import type { MarketSkill } from '@/features/skill-store/api/skillApi'

export type SkillCategory = 'office' | 'business'
export type SkillSource = 'official' | 'maker'

export type SkillCardView = {
  id: string
  name: string
  description: string
  version?: string
  skillName?: string
  category: SkillCategory
  source: SkillSource
  usageLabel: string
  iconChar: string
  iconColor: string
  installed: boolean
}

const ICON_COLORS = ['#3b6ff5', '#7c5cfc', '#13a8a8', '#52c41a', '#eb2f96', '#fa8c16', '#1677ff']

function hash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0
  }
  return h
}

function inferCategory(name: string, description: string): SkillCategory {
  const text = `${name} ${description}`.toLowerCase()
  if (/业务|指标|经营|风控|贷|审批|合同/.test(text)) return 'business'
  return 'office'
}

function inferSource(id: string, name: string): SkillSource {
  const text = `${id} ${name}`.toLowerCase()
  if (/maker|创客|community|社区/.test(text)) return 'maker'
  return 'official'
}

function usageLabelFromId(id: string): string {
  const n = hash(id) % 120
  if (n > 90) return `${(n / 10).toFixed(1)}w+`
  if (n > 40) return `${(n / 10).toFixed(1)}w`
  return String(20 + (n % 80))
}

export function toSkillCardView(item: MarketSkill, installedIds: Set<string>): SkillCardView {
  const name = item.name?.trim() || item.id
  const description = item.description?.trim() || '暂无描述'
  return {
    id: item.id,
    name,
    description,
    version: item.version,
    skillName: item.skillName,
    category: inferCategory(name, description),
    source: inferSource(item.id, name),
    usageLabel: usageLabelFromId(item.id),
    iconChar: name.charAt(0) || '技',
    iconColor: ICON_COLORS[hash(item.id) % ICON_COLORS.length],
    installed: installedIds.has(item.id),
  }
}

export const SKILL_CATEGORY_LABEL: Record<SkillCategory, string> = {
  office: '通用办公技能',
  business: '业务技能',
}

export const SKILL_SOURCE_LABEL: Record<SkillSource, string> = {
  official: '官方',
  maker: '创客',
}
