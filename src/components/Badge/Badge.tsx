import './Badge.css'
import type { ReactNode } from 'react'
import type { BadgeTone } from '@/constants/ads'

interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
}

export default function Badge({ tone = 'info', children }: BadgeProps) {
  return <span className={`badge badge--${tone}`}>{children}</span>
}
