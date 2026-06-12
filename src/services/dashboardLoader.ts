import type { DashboardInput } from '../types/dashboard'
import { defaultDashboard } from '../data/defaultDashboard'
import { mergeDashboard, normalizeDashboard } from '../utils/mergeDashboard'

export async function loadDashboard(): Promise<DashboardInput> {
  try {
    const response = await fetch('/data/dashboard.json', { cache: 'no-cache' })
    if (!response.ok) throw new Error(`dashboard.json ${response.status}`)
    const json = (await response.json()) as Partial<DashboardInput>
    return mergeDashboard(defaultDashboard, json)
  } catch (error) {
    console.warn('[dashboardLoader] Using default dashboard data:', error)
    return normalizeDashboard(defaultDashboard)
  }
}
