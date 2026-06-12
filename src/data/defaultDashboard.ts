import type { DashboardInput, DashboardScreen } from '../types/dashboard'
import type { RegionRecord } from '../types/map'

const categories = [
  { name: '治安警情', value: 9828, percent: '34.2%', color: '#1677ff' },
  { name: '纠纷警情', value: 6068, percent: '21.1%', color: '#7c4dff' },
  { name: '交通警情', value: 5058, percent: '17.6%', color: '#22d7e8' },
  { name: '刑事警情', value: 3680, percent: '12.8%', color: '#ff5a1f' },
  { name: '求助警情', value: 2472, percent: '8.6%', color: '#73df33' },
  { name: '火灾警情', value: 1035, percent: '3.6%', color: '#ffca2f' },
  { name: '其他警情', value: 623, percent: '2.1%', color: '#9aa8b6' },
]

const trend30Days = [
  980, 1150, 1210, 1430, 1320, 1550, 1710, 1680, 1920, 1810, 1580, 1660, 1880, 2010, 2170,
  2400, 1920, 1680, 1500, 1540, 1600, 1740, 1590, 1800, 1960, 1840, 1710, 1650, 1840, 1980,
]
const trendCompare = [
  720, 820, 940, 1010, 1080, 990, 1120, 1200, 1350, 1420, 1550, 1690, 1760, 1660, 1820, 1940,
  2060, 2110, 1900, 1710, 1640, 1620, 1740, 1880, 2020, 2140, 2200, 2160, 2050, 1980,
]
const hourly = [
  920, 760, 680, 720, 840, 1160, 1620, 2040, 2290, 1980, 1840, 1610, 1450, 1540, 1820, 2110,
  2410, 2300, 2110, 2040, 2160, 1920, 1480, 1040,
]

const cityRegionValues = [
  { name: '东城区', value: 100, count: 1842, percent: '6.4%', radius: 15, tier: 'critical' as const, depth: 1, core: 0.96, spread: 0.92 },
  { name: '西城区', value: 96, count: 1623, percent: '5.6%', radius: 15, tier: 'critical' as const, depth: 0.98, core: 0.92, spread: 0.92 },
  { name: '朝阳区', value: 92, count: 1512, percent: '5.3%', radius: 18, tier: 'critical' as const, depth: 0.94, core: 0.84, spread: 1 },
  { name: '海淀区', value: 86, count: 1298, percent: '4.5%', radius: 17, tier: 'high' as const, depth: 0.88, core: 0.74, spread: 0.98 },
  { name: '丰台区', value: 78, count: 1187, percent: '4.1%', radius: 18, tier: 'high' as const, depth: 0.82, core: 0.64, spread: 1 },
  { name: '昌平区', value: 56, radius: 18, tier: 'medium' as const, depth: 0.5, core: 0.18, spread: 1.08 },
  { name: '通州区', value: 54, radius: 17, tier: 'medium' as const, depth: 0.62, core: 0.3, spread: 1.02 },
  { name: '顺义区', value: 48, radius: 19, tier: 'low' as const, depth: 0.38, core: 0.06, spread: 1.1 },
  { name: '大兴区', value: 46, radius: 18, tier: 'medium' as const, depth: 0.48, core: 0.16, spread: 1.08 },
  { name: '石景山区', value: 42, radius: 16, tier: 'medium' as const, depth: 0.52, core: 0.2, spread: 1.05 },
  { name: '房山区', value: 30, radius: 21, tier: 'low' as const, depth: 0.3, core: 0, spread: 1.16 },
  { name: '门头沟区', value: 24, radius: 20, tier: 'low' as const, depth: 0.3, core: 0, spread: 1.16 },
  { name: '怀柔区', value: 22, radius: 24, tier: 'low' as const, depth: 0.17, core: 0, spread: 1.2 },
  { name: '密云区', value: 20, radius: 24, tier: 'low' as const, depth: 0.16, core: 0, spread: 1.2 },
  { name: '延庆区', value: 18, radius: 24, tier: 'low' as const, depth: 0.16, core: 0, spread: 1.2 },
  { name: '平谷区', value: 18, radius: 24, tier: 'low' as const, depth: 0.14, core: 0, spread: 1.2 },
]

const cityMapCallouts = [
  { label: '昌平分局', x: 22, y: 40, side: 'line-right' as const, line: 88, angle: 6 },
  { label: '海淀分局', x: 10, y: 56, side: 'line-right' as const, line: 92, angle: -7 },
  { label: '朝阳分局', x: 60, y: 62, side: 'line-left' as const, line: 72, angle: -11 },
  { label: '顺义分局', x: 76, y: 46, side: 'line-left' as const, line: 76, angle: 6 },
  { label: '通州分局', x: 76, y: 70, side: 'line-left' as const, line: 76, angle: -9 },
  { label: '房山分局', x: 13, y: 80, side: 'line-right' as const, line: 86, angle: 7 },
  { label: '大兴分局', x: 62, y: 79, side: 'line-left' as const, line: 72, angle: 7 },
]

const districtRegionValues = [
  { name: '三里屯街道', value: 100, count: 1353, percent: '16.2%', radius: 10.5, tier: 'critical' as const, depth: 1, core: 0.96, spread: 0.92 },
  { name: '望京街道', value: 96, count: 1189, percent: '14.2%', radius: 12, tier: 'critical' as const, depth: 0.96, core: 0.9, spread: 0.96 },
  { name: '建外街道', value: 94, count: 1076, percent: '12.9%', radius: 11.5, tier: 'critical' as const, depth: 0.98, core: 0.92, spread: 0.94 },
  { name: '酒仙桥街道', value: 78, count: 871, percent: '10.4%', radius: 12, tier: 'high' as const, depth: 0.68, core: 0.4, spread: 1 },
  { name: '双井街道', value: 74, count: 757, percent: '9.1%', radius: 12, tier: 'high' as const, depth: 0.74, core: 0.46, spread: 1 },
  { name: '劲松街道', value: 72, radius: 12, tier: 'high' as const, depth: 0.7, core: 0.42, spread: 1 },
  { name: '亚运村街道', value: 50, radius: 14, tier: 'medium' as const, depth: 0.44, core: 0.1, spread: 1.08 },
  { name: '团结湖街道', value: 48, radius: 13, tier: 'medium' as const, depth: 0.48, core: 0.14, spread: 1.05 },
  { name: '呼家楼街道', value: 46, radius: 13, tier: 'medium' as const, depth: 0.46, core: 0.12, spread: 1.05 },
  { name: '左家庄街道', value: 44, radius: 13, tier: 'medium' as const, depth: 0.42, core: 0.08, spread: 1.08 },
  { name: '麦子店街道', value: 42, radius: 13, tier: 'medium' as const, depth: 0.4, core: 0.06, spread: 1.08 },
  { name: '高碑店镇', value: 26, radius: 16, tier: 'low' as const, depth: 0.24, core: 0, spread: 1.16 },
  { name: '十八里店镇', value: 24, radius: 16, tier: 'low' as const, depth: 0.22, core: 0, spread: 1.16 },
  { name: '小红门镇', value: 22, radius: 16, tier: 'low' as const, depth: 0.2, core: 0, spread: 1.16 },
  { name: '孙河镇', value: 20, radius: 17, tier: 'low' as const, depth: 0.18, core: 0, spread: 1.18 },
  { name: '黑庄户镇', value: 18, radius: 17, tier: 'low' as const, depth: 0.16, core: 0, spread: 1.18 },
]

const districtMapCallouts = [
  { label: '朝阳分局', x: 23, y: 23, side: 'line-right' as const, line: 92, angle: 12 },
  { label: '三里屯派出所', x: 12, y: 51, side: 'line-right' as const, line: 118, angle: -12 },
  { label: '建国门外派出所', x: 12, y: 76, side: 'line-right' as const, line: 112, angle: 9 },
  { label: '望京派出所', x: 78, y: 18, side: 'line-left' as const, line: 102, angle: 12 },
  { label: '酒仙桥派出所', x: 80, y: 35, side: 'line-left' as const, line: 98, angle: -5 },
  { label: '双井派出所', x: 81, y: 61, side: 'line-left' as const, line: 108, angle: -12 },
]

const streetRegionValues = [
  { name: '太古里南区', x: 55, y: 36, value: 100, count: 342, percent: '24.7%', radius: 15, tier: 'critical' as const, depth: 1, core: 0.96 },
  { name: '酒吧街片区', x: 36, y: 52, value: 92, count: 286, percent: '20.6%', radius: 15, tier: 'critical' as const, depth: 0.92, core: 0.88 },
  { name: '工体北路', x: 67, y: 63, value: 84, count: 238, percent: '17.2%', radius: 14, tier: 'high' as const, depth: 0.84, core: 0.7 },
  { name: '使馆东街', x: 58, y: 72, value: 58, count: 172, percent: '12.4%', radius: 18, tier: 'medium' as const, depth: 0.58, core: 0.42 },
  { name: '幸福三村', x: 28, y: 28, value: 46, count: 146, percent: '10.5%', radius: 20, tier: 'medium' as const, depth: 0.46, core: 0.3 },
]

const streetMapCallouts = [
  { label: '太古里警务站', x: 67, y: 28, side: 'line-left' as const, line: 92, angle: 8 },
  { label: '酒吧街巡控点', x: 22, y: 42, side: 'line-right' as const, line: 96, angle: -8 },
  { label: '工体北路岗组', x: 66, y: 67, side: 'line-left' as const, line: 88, angle: -10 },
]

function shortRegionName(name: string): string {
  return name.replace(/街道|地区|乡|镇/g, '')
}

function createGenericStreetAreaNames(name: string): string[] {
  const shortName = shortRegionName(name)
  return [`${shortName}核心片区`, `${shortName}西部片区`, `${shortName}东部片区`, `${shortName}北部片区`, `${shortName}南部片区`]
}

function streetSeed(adcode: string): number {
  return adcode.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
}

function screen(overrides: Partial<DashboardScreen>): DashboardScreen {
  return {
    level: 'city',
    adcode: '110000',
    name: '北京市',
    title: '警情分析热力图可视化大屏',
    subtitle: '全域感知 · 智能研判 · 精准指挥 · 平安北京',
    breadcrumb: [{ name: '北京市', adcode: '110000', level: 'city' }],
    summary: { total: 28764, mom: '-8.7%', yoy: '+12.4%' },
    legendDesc: '热力图为全部派出所警情核密度分布',
    mapTitle: '北京市警情热力分布',
    rankTitle: '警情热区',
    rankSubtitle: '分本表达 | 全部派出所警情',
    categories,
    trend30Days,
    trendCompare,
    hourly,
    hotRank: [],
    heatConfig: {
      className: 'city',
      hotAreas: ['东城区', '西城区', '朝阳区', '海淀区', '丰台区'],
      regionValues: cityRegionValues,
      visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 1 },
      intensity: 1,
    },
    mapCallouts: cityMapCallouts,
    ...overrides,
  }
}

export const defaultDashboard: DashboardInput = {
  currentAdcode: '110000',
  currentDate: 16,
  screens: {
    '110000': screen({}),
    '110105': screen({
      level: 'district',
      adcode: '110105',
      name: '朝阳区',
      subtitle: '区级下钻 · 街道级研判 · 精准指挥',
      breadcrumb: [
        { name: '北京市', adcode: '110000', level: 'city' },
        { name: '朝阳区', adcode: '110105', level: 'district' },
      ],
      summary: { total: 8562, mom: '-6.3%', yoy: '+15.8%' },
      legendDesc: '当前剖为朝阳区街道级警情核密度分布',
      mapTitle: '朝阳区街道级热区',
      rankTitle: '街道热区',
      rankSubtitle: '街道级表达 | 朝阳区派出所警情',
      categories: categories.map((item, index) => ({
        ...item,
        value: Math.round(item.value * 0.298 + index * 37),
      })),
      trend30Days: trend30Days.map((value, index) => Math.round(value * 0.38 + (index % 5) * 42)),
      trendCompare: trendCompare.map((value, index) => Math.round(value * 0.34 + (index % 4) * 36)),
      hourly: hourly.map((value, index) => Math.round(value * 0.5 + (index > 14 && index < 22 ? 80 : 0))),
      hotRank: [],
      heatConfig: {
        className: 'district',
        hotAreas: ['三里屯街道', '望京街道', '建外街道', '双井街道', '劲松街道', '酒仙桥街道'],
        regionValues: districtRegionValues,
        visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 1 },
        intensity: 0.94,
      },
      mapCallouts: districtMapCallouts,
    }),
    '110105004': screen({
      level: 'street',
      adcode: '110105004',
      name: '三里屯街道',
      subtitle: '街道网格 · 重点部位 · 快速处置',
      breadcrumb: [
        { name: '北京市', adcode: '110000', level: 'city' },
        { name: '朝阳区', adcode: '110105', level: 'district' },
        { name: '三里屯街道', adcode: '110105004', level: 'street' },
      ],
      summary: { total: 1386, mom: '-4.9%', yoy: '+18.6%' },
      legendDesc: '当前剖为三里屯街道重点片区警情核密度分布',
      mapTitle: '三里屯街道网格热区',
      rankTitle: '片区热区',
      rankSubtitle: '网格级表达 | 三里屯街道警情',
      categories: categories.map((item, index) => ({
        ...item,
        value: Math.round(item.value * 0.05 + index * 9),
      })),
      trend30Days: trend30Days.map((value, index) => Math.round(value * 0.07 + (index % 3) * 14)),
      trendCompare: trendCompare.map((value, index) => Math.round(value * 0.06 + (index % 4) * 12)),
      hourly: hourly.map((value, index) => Math.round(value * 0.08 + (index > 18 ? 42 : 0))),
      hotRank: [],
      heatConfig: {
        className: 'street',
        hotAreas: ['太古里南区', '酒吧街片区', '工体北路'],
        regionValues: streetRegionValues,
        visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 1 },
        intensity: 0.88,
      },
      mapCallouts: streetMapCallouts,
    }),
  },
}

export function createFallbackStreetScreen(region: RegionRecord): DashboardScreen {
  const areaNames = createGenericStreetAreaNames(region.name)
  const seed = streetSeed(region.adcode)
  const total = 760 + (seed % 480)
  const areaValues = [92, 76, 68, 54, 42]

  return screen({
    level: 'street',
    adcode: region.adcode,
    name: region.name,
    subtitle: '街道网格 · 重点部位 · 快速处置',
    breadcrumb: [
      { name: '北京市', adcode: '110000', level: 'city' },
      { name: '朝阳区', adcode: '110105', level: 'district' },
      { name: region.name, adcode: region.adcode, level: 'street' },
    ],
    summary: { total, mom: '-5.2%', yoy: '+13.6%' },
    legendDesc: `当前剖为${region.name}重点片区警情核密度分布`,
    mapTitle: `${region.name}网格热区`,
    rankTitle: '片区热区',
    rankSubtitle: `网格级表达 | ${region.name}警情`,
    categories: categories.map((item, index) => ({
      ...item,
      value: Math.round(total * (0.28 - index * 0.028)),
    })),
    trend30Days: trend30Days.map((value, index) => Math.round(value * 0.055 + (seed % 7) * 7 + (index % 4) * 13)),
    trendCompare: trendCompare.map((value, index) => Math.round(value * 0.05 + (seed % 5) * 6 + (index % 3) * 11)),
    hourly: hourly.map((value, index) => Math.round(value * 0.07 + (index > 17 && index < 23 ? 36 : 0) + (seed % 6) * 4)),
    hotRank: [],
    heatConfig: {
      className: 'street',
      regionValues: areaNames.map((name, index) => ({
        name,
        value: areaValues[index],
        count: Math.round(total * [0.24, 0.19, 0.16, 0.12, 0.1][index]),
        percent: `${[24.0, 19.0, 16.0, 12.0, 10.0][index].toFixed(1)}%`,
        radius: [15, 16, 16, 18, 18][index],
        tier: (['critical', 'high', 'high', 'medium', 'medium'] as const)[index],
        depth: [0.92, 0.76, 0.68, 0.54, 0.42][index],
        core: [0.88, 0.62, 0.56, 0.38, 0.3][index],
        falloff: [0.9, 1, 1, 1.1, 1.15][index],
      })),
      visualScale: { opacity: 1, radiusScale: 1, coreScale: 1, falloff: 1 },
      intensity: 0.84,
    },
    mapCallouts: [
      { label: `${shortRegionName(region.name)}警务站`, name: areaNames[0], side: 'line-left', line: 88, angle: 7 },
      { label: `${shortRegionName(region.name)}巡控点`, name: areaNames[1], side: 'line-right', line: 92, angle: -8 },
      { label: `${shortRegionName(region.name)}岗组`, name: areaNames[2], side: 'line-left', line: 84, angle: -9 },
    ],
  })
}
