declare module 'heatmap.js' {
  export interface HeatmapDataPoint {
    x: number
    y: number
    value: number
    radius?: number
  }

  export interface HeatmapData {
    min?: number
    max: number
    data: HeatmapDataPoint[]
  }

  export interface HeatmapInstance {
    setData(data: HeatmapData): void
    configure(config: HeatmapConfig): void
    repaint(): void
  }

  export interface HeatmapConfig {
    container: HTMLElement
    width?: number
    height?: number
    radius?: number
    blur?: number
    minOpacity?: number
    maxOpacity?: number
    gradient?: Record<string, string>
  }

  const h337: {
    create(config: HeatmapConfig): HeatmapInstance
  }

  export default h337
}
