---
name: Police Heatmap Dashboard Skill
description: Template-rendering skill for police incident heatmap dashboards. Reuse the fixed template page and generate structured dashboard JSON instead of creating standalone HTML pages.
---

# Police Heatmap Dashboard Skill

This is a template-rendering Skill, not a generic webpage-generation Skill. The template page owns the UI, map rendering, heat layer, timeline, and charts. The Agent only generates or updates dashboard JSON.

The fixed template page is the required visualization entry:

```text
/skill-templates/police-heatmap-dashboard/index.html
```

For local CLI development inside this standalone Skill repo, the equivalent template entry is:

```text
dist/index.html
```

Unless the user explicitly asks to maintain the template implementation itself, do not create or rewrite standalone HTML, Vue, TSX, CSS, Canvas pages, screenshots, or images as the main deliverable.

## 适用场景

- 警情分析大屏
- 警情热力图
- 公安警情态势分析
- 区域警情下钻
- 派出所警情分布
- 街道级警情热区
- 治安态势可视化

## 输入

输入为 dashboard JSON。默认文件为：

```text
public/data/dashboard.json
```

Agent 也可以在浏览器运行时调用：

```js
window.renderDashboard(data)
```

Agent 应通过 dashboard JSON 控制业务展示数据、地图热度和地图标注，不应为了新数据重写 Vue 组件或 CSS。地图热区只维护一个业务入口：

- `heatConfig.regionValues`：唯一热区业务入口，同时控制行政区/街道/片区热度分级、heatmap.js 连续核密度热力、右侧热区排行。支持百分比坐标、经纬度或 GeoJSON feature 匹配，也支持 `value/count/percent/radius/tier/depth/opacity/core/falloff/spread`。
- `heatConfig.visualScale`：控制热力整体透明度、半径、核心强度和扩散衰减。
- `mapCallouts`：控制分局、派出所、警务站等地图标注的位置、方向和连接线。

`hotRank`、`heatPoints`、`hotAreas` 仅用于兼容旧输入；新任务不要维护第二份热区或排行数据。

## 强制产物契约

- 主产物必须是 dashboard JSON，而不是新建的网页文件。
- 在 AgentOS 中，预览数据必须写入：

  ```text
  apps/web/public/skill-runs/<taskId>/police-heatmap-dashboard/dashboard.json
  ```

- 在 AgentOS 中，最终回复必须给出模板预览 URL：

  ```text
  /skill-templates/police-heatmap-dashboard/index.html?data=/skill-runs/<taskId>/police-heatmap-dashboard/dashboard.json
  ```

- 若当前运行在 KodaX CLI、没有 AgentOS 右栏或没有浏览器预览上下文，也不要退化为自建 HTML 页面；仍然生成 dashboard JSON，并明确给出模板页面路径和 data 参数。
- 若无法取得 taskId，使用当前任务或 CLI 会话可用的稳定 taskId/slug。

## 输出

输出为可由模板页面渲染的 dashboard JSON。模板渲染出的可交互浏览器大屏包含：

- 北京市 → 朝阳区 → 朝阳 43 个街道/乡镇任一街道三级下钻。
- 时间轴联动。
- 右侧 ECharts 图表。
- GeoJSON/SVG 地图和 CSS/SVG 连续热力层。

最终回复必须包含：

- dashboard JSON 文件路径。
- 模板页面路径。
- 可打开的预览 URL。
- 数据是否真实、是否使用 fallback demo 地图片区。

## 地图机制

通过 `adcode` 从 `public/maps/region-index.json` 找到 GeoJSON，并按需加载地图资产。北京市区县和朝阳区 43 个街道/乡镇使用真实数据；第三级街道地图使用真实外边界与明确标注的 fallback demo 内部片区。找不到真实街道/网格 GeoJSON 时，使用明确标注的 fallback demo GeoJSON。

热力云图由 `heatConfig.regionValues` 转换为 heatmap.js 数据点：整体冷热趋势、高热核心、深浅透明度和扩散衰减都来自同一份 `regionValues` 数据。不要把具体业务热点或视觉深浅写死在 CSS 中。

## 禁止事项

- 不要把本 Skill 当成网页生成 Skill。
- 不要新建 `heatmap-dashboard.html`、新的 `/dashboard` 页面或其他独立 HTML 页面作为业务产物。
- 不要为了一次业务数据重写 Vue、TSX、CSS、Canvas 或地图底层渲染逻辑。
- 不要把大屏生成为图片。
- 不要使用在线瓦片地图。
- 不要用 ECharts geo 渲染中间主地图。
- 不要用散点或气泡替代连续热力层。
