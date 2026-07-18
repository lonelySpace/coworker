import { useId } from 'react'

type BrandMarkProps = {
  size?: number
  title?: string
}

/**
 * Coworker 品牌标：协作节点 + 对话弧线，28px 仍可辨认。
 * 蓝→青绿，避免常见紫渐变 AI 标。
 */
export function BrandMark({ size = 28, title = 'Coworker' }: BrandMarkProps) {
  const uid = useId().replace(/:/g, '')
  const id = `cw-mark-${uid}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      style={{ display: 'block', borderRadius: Math.round(size * 0.28), flexShrink: 0 }}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2F6BFF" />
          <stop offset="0.55" stopColor="#3B8EF0" />
          <stop offset="1" stopColor="#14A3A0" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      {/* 主协作节点 */}
      <circle cx="12.2" cy="13.2" r="4.2" fill="#fff" />
      {/* 次协作节点 */}
      <circle cx="20.6" cy="18.4" r="3.2" fill="#fff" fillOpacity="0.92" />
      {/* 连接弧 — 像对话/协作链路 */}
      <path
        d="M15.6 14.2c1.4.2 2.6 1 3.4 2.2"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      {/* 底部细弧，暗示工作台/底座 */}
      <path
        d="M9.5 22.8c1.8 1.4 4.2 2.1 6.8 2.1 2.2 0 4.2-.5 5.8-1.4"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
    </svg>
  )
}
