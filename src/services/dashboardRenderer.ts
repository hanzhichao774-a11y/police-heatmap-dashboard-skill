import type { DashboardInput } from '../types/dashboard'
import '../types/skill'

type RenderHandler = (data: Partial<DashboardInput>) => void

const pendingRenders: Partial<DashboardInput>[] = []

if (typeof window !== 'undefined') {
  window.renderDashboard = (data: Partial<DashboardInput>) => {
    pendingRenders.push(data)
  }
}

export function registerDashboardRenderer(handler: RenderHandler): void {
  const queuedRenders = pendingRenders.splice(0)
  window.renderDashboard = (data: Partial<DashboardInput>) => {
    handler(data)
  }
  queuedRenders.forEach(handler)
}
