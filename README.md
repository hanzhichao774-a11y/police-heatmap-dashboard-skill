# Police Heatmap Dashboard Skill

`police-heatmap-dashboard-skill` 是一个可复用的 Agent Skill / Template，用于把结构化 dashboard JSON 渲染为公安警情热力图可视化大屏。Agent 后续只需要生成或更新 dashboard JSON，不需要每次重写 UI。

这是模板渲染型 Skill，不是网页生成 Skill。主产物是 `dashboard.json`；不要为一次业务数据新建 `heatmap-dashboard.html`、新的 `/dashboard` 页面，或重写模板 Vue/CSS。

## 运行

```bash
npm install
npm run fetch:maps
npm run dev
```

构建检查：

```bash
npm run build
```

## 客户数据适配

客户现场数据可通过 adapter 转成 dashboard JSON：

```bash
npm run adapt:customer
```

默认输入为 `public/data/customer-chaoyang-sample.json`，默认输出为 `public/data/dashboard.json`。真实文件可直接指定：

```bash
node scripts/adapt-customer-data.mjs /path/to/customer.json public/data/dashboard.json
```

adapter 会把 `file_list` 和 `values` 按下标对应成记录，并用 `ajfsdzmc` 地址字段匹配朝阳街道。输出只维护 `heatConfig.regionValues` 一份热区数据，地图热力、区域高亮和右侧热区排行都会从它派生。详细说明见 `docs/customer-data-adapter.md`。

## Agent 调用方式

在 AgentOS 中使用时，Agent 应写入：

```text
apps/web/public/skill-runs/<taskId>/police-heatmap-dashboard/dashboard.json
```

并返回模板预览 URL：

```text
/skill-templates/police-heatmap-dashboard/index.html?data=/skill-runs/<taskId>/police-heatmap-dashboard/dashboard.json
```

在 KodaX CLI 或没有 AgentOS 右栏上下文时，也应遵守同一契约：生成 dashboard JSON，并明确给出模板页面路径和 data 参数，不要退化为自建 HTML 页面。

浏览器运行后，Agent 或控制台可以调用：

```js
window.renderDashboard({
  currentAdcode: '110105',
  currentDate: 16,
  screens: {
    '110105': {
      summary: { total: 8562, mom: '-6.3%', yoy: '+15.8%' },
      heatConfig: {
        className: 'district',
        intensity: 1.05,
        visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 1 },
        regionValues: [
          { name: '三里屯街道', value: 100, count: 1353, percent: '16.2%', radius: 10.5, tier: 'critical', depth: 1, core: 0.96 },
          { name: '望京街道', value: 96, count: 1189, percent: '14.2%', radius: 12, tier: 'critical', depth: 0.96, core: 0.9 },
          { name: '双井街道', value: 74, count: 757, percent: '9.1%', radius: 12, tier: 'high', depth: 0.74, core: 0.46 },
        ],
      },
      mapCallouts: [
        { label: '三里屯派出所', x: 12, y: 51, side: 'line-right', line: 118, angle: -12 },
      ],
    },
  },
})
```

`window.renderDashboard(data)` 支持局部覆盖 `currentAdcode`、`currentDate`、`screens`，会与默认数据深合并，不会破坏模板结构。

## Dashboard JSON

默认数据入口为 `public/data/dashboard.json`，示例为 `public/data/dashboard.example.json`，协议为 `public/data/dashboard.schema.json` 与 `src/types/dashboard.ts`。

核心字段：

- `currentAdcode`：当前地图层级对应行政区划代码。
- `currentDate`：当前选中日期，范围 1-31。
- `screens`：按 adcode 组织的页面数据，可局部覆盖标题、摘要、图表、排行和热力配置。
- `heatConfig.regionValues`：唯一热区业务入口，同时控制 GeoJSON 区域热度、heatmap.js 核密度热力、右侧热区排行。支持 `name/adcode/x/y/lng/lat/value/count/percent/radius/tier/depth/opacity/core/falloff/spread`。
- `heatConfig.visualScale`：控制热力层整体透明度、半径、核心强度和衰减比例。
- `mapCallouts`：控制地图上的分局、派出所、警务站标注，支持 `label/x/y/lng/lat/adcode/name/side/line/angle/icon`。

新数据只维护 `regionValues`。系统会用 `name/adcode` 匹配当前 GeoJSON feature 的质心生成连续热力，也支持在同一条 `regionValues` 记录里用 `x/y` 或 `lng/lat` 覆盖位置。右侧热区排行从 `regionValues` 排序截取前 5；`hotRank`、`heatPoints`、`hotAreas` 仅保留为旧输入兼容字段。

## 地图资产

地图资产按 `adcode` 管理，并通过 `public/maps/region-index.json` 按需加载：

```text
public/maps/
  region-index.json
  110000.geojson
  110105.geojson
  streets/
    110105001.geojson
    ...
    110105004.geojson
  demo/
    110105.demo.geojson
    110105004.demo.geojson
  china/
  provinces/
  cities/
  districts/
  sources/
    README.md
```

北京市 `110000` 使用 DataV 真实 GeoJSON，本地缓存为 `public/maps/110000.geojson`。朝阳区 `110105` 使用用户确认可打包进项目的付费街道级 GeoJSON，默认源路径为 `/Users/zhichao.han/Downloads/110100/110105.json`，生成结果为 `public/maps/110105.geojson`。朝阳 43 个街道/乡镇都可下钻；第三级地图位于 `public/maps/streets/{adcode}.geojson`，使用真实街道外边界加内部 fallback demo 片区。

## 接入真实 GeoJSON

运行：

```bash
npm run fetch:maps
```

脚本会尝试下载并标准化真实北京 GeoJSON，优先读取本地付费朝阳街道 GeoJSON；如需覆盖源路径，可设置 `CHAOYANG_STREET_GEOJSON=/path/to/110105.json npm run fetch:maps`。如果街道或网格真实数据不可用，会生成 fallback demo 并更新 `region-index.json`。朝阳层级的 `drillTargets` 来自 43 个真实街道 Feature。

后续扩展全国地图时，不要一次性打包全国 GeoJSON 到前端。应将资产放入 `china/`、`provinces/`、`cities/`、`districts/`、`streets/`，并在 `region-index.json` 增加对应 adcode 记录。

## Skill 使用原则

- Agent 只生成 dashboard JSON，不重写 Vue 组件。
- 固定模板页面是可视化入口；独立 HTML、Vue、TSX、CSS、截图或图片都不是本 Skill 的主产物。
- 业务展示数据、地图热度高低和地图标注都应通过 dashboard JSON 或 `window.renderDashboard(data)` 控制。
- 地图资产必须按 adcode 加载。
- 优先使用真实 GeoJSON。
- fallback 必须在索引、GeoJSON 和文档中明确标注。
- ECharts 只用于右侧图表。
- 中间地图使用 GeoJSON/SVG + CSS/SVG 连续热力层。
- 禁止在线地图瓦片、散点、气泡、整图截图。
