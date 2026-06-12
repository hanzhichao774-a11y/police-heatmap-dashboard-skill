// 一次性生成器：产出稠密的按天客户样例数据（file_list + values 结构，字段与真实接口一致）。
// 用法：node scripts/generate-sample.mjs
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const outPath = path.resolve(rootDir, 'public/data/customer-chaoyang-sample.json')

const file_list = ['aymc', 'ayflmc', 'bjabm', 'ajmc', 'jyaq', 'fxasjsj', 'ajfsdzmc', 'slsj', 'larq', 'sf']

// 街道 → [地址别名, 基础热度权重]。权重越大当天案件越多，形成稳定的热区梯度。
const streets = [
  { name: '三里屯街道', addr: '三里屯街道太古里南区', weight: 6 },
  { name: '望京街道', addr: '望京街道阜通西大街', weight: 6 },
  { name: '建外街道', addr: '建外街道国贸商城', weight: 5 },
  { name: '酒仙桥街道', addr: '酒仙桥街道798艺术区', weight: 4 },
  { name: '双井街道', addr: '双井街道富力城', weight: 4 },
  { name: '劲松街道', addr: '劲松街道劲松路', weight: 3 },
  { name: '团结湖街道', addr: '团结湖街道团结湖路', weight: 3 },
  { name: '呼家楼街道', addr: '呼家楼街道呼家楼北里', weight: 2 },
  { name: '亚运村街道', addr: '亚运村街道安立路', weight: 2 },
  { name: '麦子店街道', addr: '麦子店街道亮马桥', weight: 2 },
  { name: '高碑店镇', addr: '高碑店镇高碑店村', weight: 2 },
  { name: '孙河镇', addr: '孙河镇康营家园', weight: 1 },
]

// 分类 → [aymc, ayflmc, 案件名后缀, 简要经过]
// 故意造 >10 个案由(aymc)，用于演示 adapter 的「分类数据驱动 + 超过10类取TOP10」。
const categories = [
  { aymc: '诈骗', ayflmc: '电信诈骗', suffix: '电诈警情', jyaq: '群众在网络交易中被骗。' },
  { aymc: '盗窃', ayflmc: '入室盗窃', suffix: '盗窃警情', jyaq: '居民报称家中财物被盗。' },
  { aymc: '纠纷', ayflmc: '消费纠纷', suffix: '消费纠纷', jyaq: '商户与顾客因消费金额发生纠纷。' },
  { aymc: '交通', ayflmc: '交通事故', suffix: '交通事故', jyaq: '路口两车发生剐蹭。' },
  { aymc: '治安', ayflmc: '扰序滋事', suffix: '治安警情', jyaq: '公共场所有人酒后滋事。' },
  { aymc: '求助', ayflmc: '群众求助', suffix: '群众求助', jyaq: '老人走失家属报警求助。' },
  { aymc: '火灾', ayflmc: '火情', suffix: '火灾警情', jyaq: '商铺后厨起火已扑灭。' },
  { aymc: '抢劫', ayflmc: '街面抢劫', suffix: '抢劫警情', jyaq: '行人财物被抢。' },
  { aymc: '伤害', ayflmc: '故意伤害', suffix: '伤害警情', jyaq: '两人冲突致一人受伤。' },
  { aymc: '醉酒', ayflmc: '醉酒滋事', suffix: '醉酒警情', jyaq: '醉酒人员需现场处置。' },
  { aymc: '走失', ayflmc: '人员走失', suffix: '走失警情', jyaq: '家属报称亲属走失。' },
  { aymc: '噪音', ayflmc: '噪音扰民', suffix: '噪音警情', jyaq: '居民投诉夜间噪音。' },
]

// 确定性伪随机，保证每次生成结果一致、可复现。
let seed = 20250501
function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
function pick(arr) {
  return arr[Math.floor(rand() * arr.length)]
}

const pad = (n) => String(n).padStart(2, '0')
const values = []
let serial = 0

for (let day = 1; day <= 31; day += 1) {
  // 月中（15-18）形成一个高峰段，其余日常波动。
  const peakBoost = day >= 15 && day <= 18 ? 1.8 : 1
  for (const street of streets) {
    // 当天该街道案件数 = 权重 × 峰值系数 × 随机抖动，至少 0。
    const base = street.weight * peakBoost * (0.4 + rand() * 0.9)
    const count = Math.round(base / 2)
    for (let k = 0; k < count; k += 1) {
      const cat = pick(categories)
      const hour = Math.floor(rand() * 24)
      const min = Math.floor(rand() * 60)
      const slsj = `2025-05-${pad(day)} ${pad(hour)}:${pad(min)}:00`
      const fxasjsj = `2025-05-${pad(day)} ${pad(hour)}:${pad(Math.max(min - 5, 0))}:00`
      const larq = `2025-05-${pad(day)} ${pad(Math.min(hour + 1, 23))}:${pad(min)}:00`
      serial += 1
      values.push([
        cat.aymc,
        cat.ayflmc,
        `CY-AJ-20250${pad(day)}-${pad(serial % 100)}`,
        `${street.name.replace(/街道|镇/g, '')}${cat.suffix}`,
        cat.jyaq,
        fxasjsj,
        `北京市朝阳区${street.addr}`,
        slsj,
        larq,
        '北京',
      ])
    }
  }
}

const payload = { data: { result: { file_list, values } } }
await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`)
console.log(JSON.stringify({ rows: values.length, daysCovered: 31, streets: streets.length }, null, 2))
