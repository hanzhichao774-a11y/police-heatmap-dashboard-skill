# Customer Data Adapter

本项目提供 `scripts/adapt-customer-data.mjs`，用于把客户现场的表格型 JSON 转为 dashboard 输入。

## 输入结构

客户数据格式为：

```json
{
  "data": {
    "result": {
      "file_list": ["aymc", "ayflmc", "bjabm", "ajmc", "jyaq", "fxasjsj", "ajfsdzmc", "slsj", "larq", "sf"],
      "values": [["诈骗", "电诈原因经过", "..."]]
    }
  }
}
```

adapter 会按数组下标把 `file_list` 和 `values` zip 成对象数组。

## 地址匹配

真实数据通常没有经纬度，因此 adapter 使用 `ajfsdzmc`、`ajmc`、`jyaq` 中的地址和关键词匹配朝阳区街道：

- 优先匹配真实 GeoJSON Feature 的 `name`，例如 `三里屯街道`。
- 再匹配去后缀简称，例如 `三里屯`、`望京`。
- 最后匹配内置别名，例如 `太古里 -> 三里屯街道`、`国贸 -> 建外街道`、`798 -> 酒仙桥街道`。

未匹配地址会在命令行报告中输出，不会写入地图热力。

## 输出结构

输出为 dashboard JSON，默认写入：

```text
public/data/dashboard.json
```

输出采用**按天数据切片**契约（方案A）：屏级保留月度静态字段（趋势序列、月度聚合，用作回退），`days` 下挂每一天的当日数据。时间轴切换 `currentDate` 时，热力图、街道热区榜单、态势分析（顶部总数 + 趋势高亮）、警情分类构成、24h 分布**全部联动刷新为当天数据**，口径统一。

```json
{
  "currentAdcode": "110105",
  "currentDate": 17,
  "screens": {
    "110105": {
      "summary": { "total": 582, "mom": "-6.3%", "yoy": "+15.8%" },
      "categories": [{ "name": "刑事警情", "value": 120, "percent": "20.6%", "color": "#ff5a1f" }],
      "trend30Days": [16, 18, 18, "...本月每日真实总数"],
      "trendCompare": [13, 15, "...上月每日对比"],
      "hourly": ["...月度 24h 分布"],
      "heatConfig": { "className": "district", "regionValues": ["...月度聚合热区"] },
      "mapCallouts": ["..."],
      "days": {
        "17": {
          "summary": { "total": 35, "mom": "+40.0%", "yoy": "..." },
          "legendDesc": "当前为客户数据适配后的朝阳区 5月17日 街道级警情核密度分布",
          "categories": ["...当天分类，扇区之和 = 当天总数"],
          "hourly": ["...当天 24h"],
          "heatConfig": { "regionValues": ["...当天街道热区，value 当天归一化到 100"] }
        }
      }
    }
  }
}
```

字段维度约定：

| 字段 | 维度 | 说明 |
| --- | --- | --- |
| `summary.total` / `categories` / `hourly` / `heatConfig.regionValues` | **当日**（在 `days[day]` 内） | 切天联动，缺省回退屏级 |
| `trend30Days` / `trendCompare` | 月度（屏级） | 趋势图序列，切天只高亮当天数据点，不重算 |
| `hotRank` | 当日派生 | 由当天 `regionValues` 自动派生（`normalizeDashboard`），无需手填 |
| `summary.mom` | 环比前一日 | adapter 用真实每日总数计算 |

> 注意：右侧所有指标均为**当日口径**（顶部大数字文案为「当日警情总数」）；趋势图为本月每日序列、仅高亮当天。已彻底移除旧版 `dateFactor` 伪乘数与地图日期抖动，保证页面所有数据与交互口径一致，可直接对接真实接口。

## 使用方式

使用内置朝阳样例（稠密按天样例）：

```bash
npm run adapt:customer
```

重新生成稠密演示样例（可选，已随仓库提供）：

```bash
node scripts/generate-sample.mjs
```

指定真实客户 JSON 和输出文件：

```bash
node scripts/adapt-customer-data.mjs /path/to/customer.json public/data/dashboard.json
```

运行后报告示例：

```json
{
  "totalRows": 582,
  "matchedRows": 582,
  "unmatchedRows": 0,
  "daysCovered": 31,
  "peakDay": 17,
  "topRegions": [
    { "name": "三里屯街道", "count": 93, "percent": "16.0%" }
  ]
}
```

> 接真实接口数据时，只要保持 `file_list + values` 结构与时间字段（`slsj`/`fxasjsj`/`larq`），adapter 会自动按天切分并产出上述按天切片，页面交互无需改动。
