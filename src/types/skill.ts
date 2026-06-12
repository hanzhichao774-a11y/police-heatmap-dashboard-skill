import type { DashboardInput } from './dashboard'

declare global {
  interface Window {
    renderDashboard?: (data: Partial<DashboardInput>) => void
  }
}

export {}
