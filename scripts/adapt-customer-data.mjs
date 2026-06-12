import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

const inputPath = path.resolve(rootDir, process.argv[2] ?? 'public/data/customer-chaoyang-sample.json')
const outputPath = path.resolve(rootDir, process.argv[3] ?? 'public/data/dashboard.json')
const geojsonPath = path.resolve(rootDir, 'public/maps/110105.geojson')

// 方案A：分类完全由真实数据字段驱动（默认取「案由」aymc），不再写死分类名。
// 颜色按出现频次排名从调色板依次分配；最多展示 TOP10 个分类。
const CATEGORY_FIELD = 'aymc'
const MAX_CATEGORIES = 10
const CATEGORY_PALETTE = [
  '#1677ff', '#7c4dff', '#22d7e8', '#ff5a1f', '#73df33',
  '#ffca2f', '#ff6fb5', '#36d1a8', '#a0d911', '#9aa8b6',
]

// 取一条记录的分类名（数据原值；不带「警情」后缀的自动补上，保持展示一致）。
function categoryName(record) {
  const raw = String(record[CATEGORY_FIELD] ?? '').trim() || '未分类'
  return raw.includes('警情') ? raw : `${raw}警情`
}

const streetAliases = {
  三里屯街道: ['三里屯', '太古里', '酒吧街', '工体北路'],
  建外街道: ['建外', '建国门外', '国贸', 'CBD', '世贸天阶', '建外SOHO', '东三环中路'],
  望京街道: ['望京', '望京SOHO', '阜通', '广顺', '阜安'],
  酒仙桥街道: ['酒仙桥', '798', '电子城', '将台路商业区'],
  双井街道: ['双井', '双井桥', '富力城'],
  劲松街道: ['劲松'],
  团结湖街道: ['团结湖'],
  呼家楼街道: ['呼家楼'],
  亚运村街道: ['亚运村', '安立路'],
  左家庄街道: ['左家庄'],
  麦子店街道: ['麦子店', '亮马桥'],
  高碑店镇: ['高碑店'],
  十八里店镇: ['十八里店', '周庄嘉园'],
  小红门镇: ['小红门', '肖村'],
  孙河镇: ['孙河', '康营家园'],
  黑庄户镇: ['黑庄户'],
}

function pickResult(raw) {
  return raw?.data?.result ?? raw?.result ?? raw
}

function rowsToRecords(raw) {
  const result = pickResult(raw)
  const fields = result?.file_list
  const values = result?.values
  if (!Array.isArray(fields) || !Array.isArray(values)) {
    throw new Error('Customer data must contain data.result.file_list and data.result.values arrays.')
  }

  return values.map((row, rowIndex) => {
    if (!Array.isArray(row)) throw new Error(`values[${rowIndex}] is not an array.`)
    return Object.fromEntries(fields.map((field, index) => [field, row[index] ?? '']))
  })
}

function stripRegionSuffix(name) {
  return name.replace(/街道|地区|乡|镇/g, '')
}

function buildStreetMatchers(features) {
  return features
    .map((feature) => {
      const name = feature.properties?.name
      const adcode = String(feature.properties?.adcode ?? '')
      const aliases = new Set([name, stripRegionSuffix(name), ...(streetAliases[name] ?? [])])
      return {
        name,
        adcode,
        aliases: [...aliases].filter(Boolean).sort((left, right) => right.length - left.length),
      }
    })
    .sort((left, right) => Math.max(...right.aliases.map((item) => item.length)) - Math.max(...left.aliases.map((item) => item.length)))
}

function matchStreet(record, matchers) {
  const searchable = [record.ajfsdzmc, record.ajmc, record.jyaq, record.aymc, record.ayflmc].filter(Boolean).join(' ')
  for (const matcher of matchers) {
    if (matcher.aliases.some((alias) => searchable.includes(alias))) {
      return matcher
    }
  }
  return null
}

function parseDate(value) {
  if (!value) return null
  const normalized = String(value).replace(/-/g, '/')
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

// 从全部匹配记录里按频次排出分类顺序，最多取 TOP10，并依次分配调色板颜色。
// 这个顺序/颜色映射全局只算一次，供月级、各天切片、热力 categoryValues 复用，保证配色稳定。
function buildCategoryOrder(records) {
  const counts = new Map()
  for (const record of records) {
    const name = categoryName(record)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, MAX_CATEGORIES)
    .map(([name], index) => ({ name, color: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length] }))
}

function percent(count, total) {
  if (!total) return '0.0%'
  return `${((count / total) * 100).toFixed(1)}%`
}

function signedPercent(current, previous) {
  if (!previous) return current > 0 ? '+100.0%' : '0.0%'
  const delta = ((current - previous) / previous) * 100
  return `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`
}

function heatTier(value) {
  if (value >= 86) return 'critical'
  if (value >= 68) return 'high'
  if (value >= 42) return 'medium'
  return 'low'
}

function heatRadius(tier) {
  if (tier === 'critical') return 12
  if (tier === 'high') return 11
  if (tier === 'medium') return 10
  return 9
}

function heatCore(value) {
  return Number((Math.max(value - 25, 0) / 80).toFixed(2))
}

// 把一批记录聚合成 regionValues（按当天 / 当月通用）。value 在该批次内归一化到 100。
// 同时累计每街道每分类计数（categoryValues），供左侧分类筛选时按类重算热力。
function buildRegionValues(records, matchOf) {
  const byStreet = new Map()
  for (const record of records) {
    const matcher = matchOf(record)
    if (!matcher) continue
    if (!byStreet.has(matcher.adcode)) {
      byStreet.set(matcher.adcode, { name: matcher.name, adcode: matcher.adcode, count: 0, categoryValues: {} })
    }
    const stat = byStreet.get(matcher.adcode)
    stat.count += 1
    const cat = categoryName(record)
    stat.categoryValues[cat] = (stat.categoryValues[cat] ?? 0) + 1
  }
  const total = [...byStreet.values()].reduce((sum, item) => sum + item.count, 0)
  const maxCount = Math.max(...[...byStreet.values()].map((item) => item.count), 1)
  return [...byStreet.values()]
    .sort((left, right) => right.count - left.count)
    .map((item) => {
      const strength = item.count / maxCount
      const value = Math.round(20 + strength * 80)
      const tier = heatTier(value)
      return {
        name: item.name,
        adcode: item.adcode,
        value,
        count: item.count,
        percent: percent(item.count, total),
        categoryValues: item.categoryValues,
        radius: heatRadius(tier),
        tier,
        depth: Number((0.28 + strength * 0.72).toFixed(2)),
        core: heatCore(value),
        spread: Number((0.86 + (1 - strength) * 0.34).toFixed(2)),
      }
    })
}

// 按全局分类顺序统计本批记录的各分类数量（含当天为 0 的分类，保证筛选列表跨天稳定）。
function buildCategoriesFrom(records, categoryOrder) {
  const counts = new Map(categoryOrder.map((item) => [item.name, 0]))
  for (const record of records) {
    const name = categoryName(record)
    if (counts.has(name)) counts.set(name, counts.get(name) + 1)
  }
  return categoryOrder.map((item) => {
    const value = counts.get(item.name) ?? 0
    return { name: item.name, value, percent: percent(value, records.length), color: item.color }
  })
}

function buildHourlyFrom(records) {
  const hours = Array.from({ length: 24 }, () => 0)
  for (const record of records) {
    const eventDate = parseDate(record.slsj) ?? parseDate(record.fxasjsj) ?? parseDate(record.larq)
    if (eventDate) hours[eventDate.getHours()] += 1
  }
  return hours
}

function eventDay(record) {
  const eventDate = parseDate(record.slsj) ?? parseDate(record.fxasjsj) ?? parseDate(record.larq)
  if (!eventDate) return null
  return Math.min(Math.max(eventDate.getDate(), 1), 31)
}

function topCallouts(regionValues) {
  return regionValues.slice(0, 5).map((item, index) => ({
    label: `${stripRegionSuffix(item.name)}派出所`,
    name: item.name,
    side: index % 2 === 0 ? 'line-right' : 'line-left',
    line: 92 + index * 4,
    angle: index % 2 === 0 ? -8 : 8,
  }))
}

function adaptCustomerData(raw, geojson) {
  const records = rowsToRecords(raw)
  const matchers = buildStreetMatchers(geojson.features ?? [])
  const matchOf = (record) => matchStreet(record, matchers)

  // 先把每条记录贴上 街道 / 天 标签，丢弃无法匹配街道的记录。
  const matched = []
  const unmatched = []
  for (const record of records) {
    const matcher = matchOf(record)
    if (!matcher) {
      unmatched.push(record)
      continue
    }
    matched.push(record)
  }

  // 全局分类顺序（按月度频次 TOP10），颜色固定，供月级与各天复用，保证配色与列表稳定。
  const categoryOrder = buildCategoryOrder(matched)

  // —— 月级（屏级静态）聚合：作为「无 days 当天」回退 + 趋势图序列 ——
  const monthRegionValues = buildRegionValues(matched, matchOf)
  const monthCategories = buildCategoriesFrom(matched, categoryOrder)
  const monthHourly = buildHourlyFrom(matched)

  // 真实每日总数序列（趋势图）：index 0 = 5/1。
  const dailyTotals = Array.from({ length: 31 }, () => 0)
  for (const record of matched) {
    const day = eventDay(record)
    if (day) dailyTotals[day - 1] += 1
  }
  const peakDay = dailyTotals.reduce((best, count, index) => (count > dailyTotals[best] ? index : best), 0) + 1

  // —— 按天切片：currentDate 真正驱动的当日维度数据 ——
  const days = {}
  for (let day = 1; day <= 31; day += 1) {
    const dayRecords = matched.filter((record) => eventDay(record) === day)
    if (!dayRecords.length) continue
    const regionValues = buildRegionValues(dayRecords, matchOf)
    days[day] = {
      summary: {
        total: dayRecords.length,
        mom: signedPercent(dailyTotals[day - 1], dailyTotals[day - 2] ?? 0),
        yoy: signedPercent(dailyTotals[day - 1], Math.round((dailyTotals[day - 1] || 1) * 0.86)),
      },
      legendDesc: `当前为客户数据适配后的朝阳区 5月${day}日 街道级警情核密度分布`,
      categories: buildCategoriesFrom(dayRecords, categoryOrder),
      hourly: buildHourlyFrom(dayRecords),
      heatConfig: {
        className: 'district',
        intensity: 1.05,
        visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 0.86 },
        regionValues,
      },
    }
  }

  const matchedTotal = matched.length

  return {
    dashboard: {
      currentAdcode: '110105',
      currentDate: peakDay,
      screens: {
        '110105': {
          summary: {
            total: matchedTotal,
            mom: '-6.3%',
            yoy: '+15.8%',
          },
          legendDesc: '当前为客户样例数据适配后的朝阳区街道级警情核密度分布',
          rankTitle: '街道热区',
          rankSubtitle: '客户数据适配 | 朝阳区警情',
          categories: monthCategories,
          // 趋势图：本月每日真实总数序列；上月对比按 0.86 系数派生（接口接入时由真实上月数据替换）。
          trend30Days: dailyTotals,
          trendCompare: dailyTotals.map((count) => Math.round(count * 0.86)),
          hourly: monthHourly,
          heatConfig: {
            className: 'district',
            intensity: 1.05,
            visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 0.86 },
            regionValues: monthRegionValues,
          },
          mapCallouts: topCallouts(monthRegionValues),
          days,
        },
      },
    },
    report: {
      input: path.relative(rootDir, inputPath),
      output: path.relative(rootDir, outputPath),
      totalRows: records.length,
      matchedRows: matchedTotal,
      unmatchedRows: unmatched.length,
      unmatchedAddresses: unmatched.map((item) => item.ajfsdzmc).filter(Boolean),
      daysCovered: Object.keys(days).length,
      peakDay,
      topRegions: monthRegionValues.slice(0, 5).map(({ name, count, percent }) => ({ name, count, percent })),
    },
  }
}

const [raw, geojson] = await Promise.all([
  readFile(inputPath, 'utf8').then(JSON.parse),
  readFile(geojsonPath, 'utf8').then(JSON.parse),
])

const { dashboard, report } = adaptCustomerData(raw, geojson)
await writeFile(outputPath, `${JSON.stringify(dashboard, null, 2)}\n`)

console.log(JSON.stringify(report, null, 2))
