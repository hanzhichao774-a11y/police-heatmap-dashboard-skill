# Agent Instructions

1. 本项目是 Agent Skill / Template，不是一次性页面。
2. Agent 只应生成 dashboard JSON，不应每次重写 UI。
3. 地图资产按 adcode 加载。
4. 优先使用真实 GeoJSON。
5. 找不到真实数据时使用 fallback GeoJSON，并在索引、GeoJSON metadata 和 UI badge 中明确标注。
6. ECharts 只用于右侧图表。
7. 中间地图使用 GeoJSON/SVG + CSS 连续热力层。
8. 禁止在线地图瓦片、散点、气泡、整图截图。
9. `window.renderDashboard(data)` 是 Skill 的运行时输入接口。
10. `npm install` / `npm run dev` 是验证命令。
11. 地图热度、区域高亮和右侧热区排行必须统一通过 `heatConfig.regionValues` 控制，不要维护第二份业务热点。
12. 地图分局、派出所、警务站标注必须通过 `mapCallouts` 控制，不要写死在 Vue 组件中。
13. 朝阳区下钻目标必须通过 `region-index.json` 的 `drillTargets` 控制，不要在 Vue 组件中写死三里屯或其他街道。
14. 热力深浅、核心强度、扩散和透明度应优先通过 `heatConfig.visualScale` 与 `regionValues.depth/opacity/core/falloff/spread` 控制。
