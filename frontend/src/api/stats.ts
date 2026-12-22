import { http } from './http'
import { mockGetStats, useMock } from '@/mock'
import type { Stats } from '@/types'

/** 平台统计（公开，首页看板） */
export function getStats(): Promise<Stats> {
  if (useMock()) return mockGetStats()
  return http.get<Stats>('/stats')
}
