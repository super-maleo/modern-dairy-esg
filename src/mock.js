// 现代牧业 ESG 演示站 —— 模拟数据（一套前后自洽的数据模型）
// 原则：所有指标均由「牧场 × 月度」活动数据推算；集团/运营中心值 = 牧场汇总；年度值 = 月度汇总；
//       排放 = 活动数据 × 因子库对应版本因子（2024 年数据用 2024 版电网因子，2025 年起用 2025 版）。
let seed = 20261215
export function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const r = (a, b) => a + (b - a) * rnd()
export const fmt = (v, d = 0) => v == null || v === '' || isNaN(v) ? '-' : Number(v).toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d })
export const pct = (a, b) => b ? (a / b - 1) * 100 : 0

// ---------------- 演示时点 ----------------
// 统一数据时点：数据截止 2025-12-31。2025 年 1–11 月数据已按月锁定，12 月月报处于填报审核期（截止 2026-01-10）；
// 年度值 = 1–12 月汇总，填报、台账、报表、分析、看板、报告均取同一口径。
export const DATA_CUTOFF = '2025-12-31'
export const DEMO_TODAY = '2026-01-08'
export const YEAR = 2025
export const CUR_PERIOD = '2025-12'
export const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

// ---------------- 组织：集团 — 运营中心 — 牧场 ----------------
const centerDefs = [
  { id: 'OC01', name: '蒙北运营中心', head: '刘敏', farms: ['和林牧场', '塞北牧场', '察北牧场', '乌兰察布牧场'] },
  { id: 'OC02', name: '华东运营中心', head: '黄磊', farms: ['蚌埠牧场', '马鞍山牧场', '肥东牧场', '五河牧场'] },
  { id: 'OC03', name: '中西部运营中心', head: '何静', farms: ['宝鸡牧场', '商河牧场', '洪雅牧场', '合川牧场'] }
]
export const centers = centerDefs.map(c => ({ id: c.id, name: c.name, head: c.head }))
const managers = ['张建国', '李晓峰', '王海涛', '赵立新', '刘志强', '陈亮', '杨帆', '孙伟', '周涛', '吴昊', '郑磊', '冯军']

// ---------------- 排放因子库 ----------------
export const factors = [
  { code: 'EF-ENT-001', name: '成母牛肠道发酵 CH₄ 排放因子', cat: '甲烷参数', value: 141.4, unit: 'kg CH₄/头·年', source: 'IPCC 2019 Refinement Vol.4 Ch.10 式 10.21（按牧场单产、乳脂率测算的 Tier 2 值）', tier: 'Tier 2', year: '2019', region: '亚洲', gas: 'CH₄', ver: 'v2.1', status: '启用' },
  { code: 'EF-ENT-002', name: '后备牛肠道发酵 CH₄ 排放因子', cat: '甲烷参数', value: 63.9, unit: 'kg CH₄/头·年', source: 'IPCC 2019 Refinement Vol.4 Ch.10 式 10.21（Tier 2）', tier: 'Tier 2', year: '2019', region: '亚洲', gas: 'CH₄', ver: 'v2.0', status: '启用' },
  { code: 'EF-MAN-001', name: '粪污管理 CH₄ 排放因子', cat: '甲烷参数', value: 48.4, unit: 'kg CH₄/头·年', source: 'IPCC 2019 Refinement 式 10.23（液态贮存 MCF 修正）', tier: 'Tier 2', year: '2019', region: '温带', gas: 'CH₄', ver: 'v1.3', status: '启用' },
  { code: 'EF-MAN-002', name: '粪污管理 N₂O 直接排放因子', cat: '粪污管理', value: 1.4, unit: 'kg N₂O/头·年', source: 'IPCC 2019 Refinement Table 10.21', tier: 'Tier 1', year: '2019', region: '全球', gas: 'N₂O', ver: 'v1.2', status: '启用' },
  { code: 'EF-MAN-003', name: '厌氧消化沼气回收甲烷削减系数', cat: '甲烷参数', value: 0.28, unit: '-', source: 'IPCC 2019 Refinement Table 10.17（MCF 修正）', tier: 'Tier 2', year: '2019', region: '全球', gas: 'CH₄', ver: 'v1.0', status: '启用' },
  { code: 'EF-ELE-001', name: '全国电网平均排放因子', cat: '电力', value: 0.5366, unit: 'tCO₂/MWh', source: '生态环境部公布的全国电力平均 CO₂ 排放因子', tier: '-', year: '2025起', region: '中国', gas: 'CO₂', ver: 'v2025', status: '启用' },
  { code: 'EF-ELE-000', name: '全国电网平均排放因子', cat: '电力', value: 0.5703, unit: 'tCO₂/MWh', source: '生态环境部公布的全国电力平均 CO₂ 排放因子', tier: '-', year: '2024', region: '中国', gas: 'CO₂', ver: 'v2024', status: '历史版本' },
  { code: 'EF-ELE-00A', name: '全国电网平均排放因子', cat: '电力', value: 0.5810, unit: 'tCO₂/MWh', source: '生态环境部公布的全国电力平均 CO₂ 排放因子', tier: '-', year: '2022-2023', region: '中国', gas: 'CO₂', ver: 'v2022', status: '历史版本' },
  { code: 'EF-FUE-001', name: '柴油燃烧排放因子', cat: '燃料', value: 3.0959, unit: 'tCO₂/t', source: 'IPCC 2006 Vol.2 / GB/T 32150', tier: 'Tier 1', year: '2006', region: '全球', gas: 'CO₂', ver: 'v1.0', status: '启用' },
  { code: 'EF-FUE-002', name: '天然气燃烧排放因子', cat: '燃料', value: 2.162, unit: 'kgCO₂/m³', source: 'CPCD 中国产品全生命周期温室气体排放系数库', tier: 'Tier 2', year: '2022', region: '中国', gas: 'CO₂', ver: 'v1.1', status: '启用' },
  { code: 'EF-FED-001', name: '玉米青贮（外购）', cat: '饲料', value: 0.098, unit: 'tCO₂e/t', source: 'CPCD 饲料类排放系数', tier: 'Tier 2', year: '2023', region: '中国', gas: 'CO₂e', ver: 'v1.0', status: '启用' },
  { code: 'EF-FED-002', name: '苜蓿干草（外购）', cat: '饲料', value: 0.312, unit: 'tCO₂e/t', source: 'CPCD + 运输段修正', tier: 'Tier 2', year: '2023', region: '中国', gas: 'CO₂e', ver: 'v1.0', status: '启用' },
  { code: 'EF-FED-003', name: '精补料（玉米/豆粕混合）', cat: '饲料', value: 0.586, unit: 'tCO₂e/t', source: 'CPCD 饲料类排放系数', tier: 'Tier 2', year: '2023', region: '中国', gas: 'CO₂e', ver: 'v1.1', status: '启用' },
  { code: 'EF-TRN-001', name: '公路货运排放因子', cat: '运输', value: 0.000078, unit: 'tCO₂e/t·km', source: 'CPCD 交通运输排放系数', tier: 'Tier 1', year: '2022', region: '中国', gas: 'CO₂e', ver: 'v1.0', status: '启用' },
  { code: 'GWP-CH4', name: 'CH₄ 全球增温潜势 GWP100', cat: 'GWP', value: 27, unit: '-', source: 'IPCC AR6（非化石来源）', tier: '-', year: '2021', region: '全球', gas: 'CH₄', ver: 'AR6', status: '启用' },
  { code: 'GWP-N2O', name: 'N₂O 全球增温潜势 GWP100', cat: 'GWP', value: 273, unit: '-', source: 'IPCC AR6', tier: '-', year: '2021', region: '全球', gas: 'N₂O', ver: 'AR6', status: '启用' }
]
export const F = Object.fromEntries(factors.map(f => [f.code, f.value]))
export const elecFactor = year => year >= 2025 ? F['EF-ELE-001'] : year === 2024 ? F['EF-ELE-000'] : F['EF-ELE-00A']
export const elecFactorCode = year => year >= 2025 ? 'EF-ELE-001' : year === 2024 ? 'EF-ELE-000' : 'EF-ELE-00A'
export const YEARS = [2022, 2023, 2024, 2025]
// 范围三：按 2025 年度 ESG 报告口径纳入类别 4（上游运输）、5（运营废弃物）、6（商务差旅）、7（员工通勤）；类别 1 外购饲料单独测算、暂不纳入
export const S3_PER_HEAD = { waste: 0.118, travel: 0.0028, commute: 0.0122 }

// ---------------- 月度季节系数（和为 12） ----------------
const norm = a => { const s = a.reduce((x, y) => x + y, 0); return a.map(x => x / s * 12) }
const SEAS = {
  milk: norm([1.02, 0.95, 1.04, 1.04, 1.05, 0.99, 0.94, 0.93, 0.97, 1.02, 1.01, 1.04]),
  elec: norm([1.05, 0.98, 0.94, 0.9, 0.96, 1.08, 1.18, 1.17, 1.0, 0.91, 0.93, 1.0]),
  diesel: norm([1.06, 0.92, 1.0, 1.0, 1.02, 1.0, 0.98, 0.98, 1.02, 1.05, 0.98, 0.99]),
  gas: norm([1.55, 1.4, 1.15, 0.8, 0.6, 0.5, 0.5, 0.5, 0.6, 0.9, 1.2, 1.5]),
  water: norm([0.88, 0.82, 0.92, 0.98, 1.05, 1.12, 1.18, 1.16, 1.04, 0.98, 0.94, 0.93]),
  pv: norm([0.7, 0.8, 1.0, 1.15, 1.25, 1.2, 1.2, 1.15, 1.05, 0.95, 0.8, 0.75])
}
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

// ---------------- 牧场月度活动数据 → 排放核算 ----------------
function calcMonth(a, year, biogas) {
  const k = 1 / 12
  const ent = (a.milking * F['EF-ENT-001'] + a.heifer * F['EF-ENT-002']) * k / 1000 * F['GWP-CH4']
  const manCH4 = a.herd * F['EF-MAN-001'] * k / 1000 * F['GWP-CH4'] * (biogas ? 1 - F['EF-MAN-003'] : 1)
  const manN2O = a.herd * F['EF-MAN-002'] * k / 1000 * F['GWP-N2O']
  const dieselE = a.diesel * F['EF-FUE-001'], gasE = a.gas * F['EF-FUE-002'] / 1000
  const fuel = dieselE + gasE
  const s1 = ent + manCH4 + manN2O + fuel
  const s2 = a.elec * elecFactor(year)
  const feedE = a.silage * F['EF-FED-001'] + a.alfalfa * F['EF-FED-002'] + a.conc * F['EF-FED-003']
  const trans = (a.silage * 150 + a.alfalfa * 1800 + a.conc * 900) * F['EF-TRN-001']
  const waste = a.herd * S3_PER_HEAD.waste / 12, travel = a.herd * S3_PER_HEAD.travel / 12, commute = a.herd * S3_PER_HEAD.commute / 12
  const other = waste + travel + commute
  const s3 = trans + other
  const tce = (a.elec + a.pv) * 0.1229 + a.diesel * 1.4571 + a.gas * 0.0012143 + a.bio * 0.000714
  return { ...a, ent, manCH4, manN2O, dieselE, gasE, fuel, s1, s2, feedE, trans, waste, travel, commute, other, s3, tce, ch4: ent + manCH4, total: s1 + s2, all: s1 + s2 + s3 }
}
const STOCK = ['herd', 'milking', 'heifer', 'staff', 'female']
const SUMS = ['milk', 'fpcm', 'elec', 'pv', 'diesel', 'gas', 'silage', 'alfalfa', 'conc', 'water', 'manureGen', 'manureUsed', 'injuries', 'trainH', 'invest', 'bio', 'bioE', 'haz', 'nox', 'hours', 'tce', 'ch4', 'waste', 'travel', 'commute', 'all', 'ent', 'manCH4', 'manN2O', 'dieselE', 'gasE', 'fuel', 's1', 's2', 'feedE', 'trans', 'other', 's3', 'total']
export function sumMonths(ms) {
  const o = {}
  SUMS.forEach(k => o[k] = ms.reduce((s, m) => s + (m[k] || 0), 0))
  STOCK.forEach(k => o[k] = ms[ms.length - 1][k])
  o.herdAvg = ms.reduce((s, m) => s + m.herd, 0) / ms.length
  o.milkingAvg = ms.reduce((s, m) => s + m.milking, 0) / ms.length
  o.fat = ms.reduce((s, m) => s + m.fat * m.milk, 0) / o.milk
  o.prot = ms.reduce((s, m) => s + m.prot * m.milk, 0) / o.milk
  ;['abx', 'lame', 'mast', 'tbc'].forEach(k => o[k] = ms.reduce((s, m) => s + m[k] * m.milk, 0) / o.milk)
  o.scc = ms.reduce((s, m) => s + m.scc * m.milk, 0) / o.milk
  o.trainCover = ms.reduce((s, m) => s + m.trainCover, 0) / ms.length
  o.months = ms.length
  o.days = ms.reduce((d, m) => d + DAYS[m.mi], 0)
  return derive(o)
}
function derive(o) {
  o.intensity = o.total / o.fpcm
  o.ch4Int = o.ch4 / o.fpcm
  o.manureUse = o.manureUsed / o.manureGen * 100
  o.waterPerMilk = o.water / o.milk
  o.waterPerCow = o.water * 1000 / (o.herdAvg || o.herd) / (o.days || 365)
  o.ltir = o.injuries / o.hours * 1e6
  o.femaleShare = o.female / o.staff * 100
  o.trainPer = o.trainH / o.staff
  o.yieldPerCow = o.milk / (o.milkingAvg || o.milking) * (12 / (o.months || 12))
  return o
}
const fpcmOf = (milk, fat, prot) => milk * (0.1226 * fat + 0.0776 * prot + 0.2534)

export const farms = []
const h32 = str => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 10000) / 10000 }
// 肠道发酵与粪污 CH₄ 采用 Tier 2 年度参数：按当年单产、饲料消化率重算排放因子
export const efY = (code, year) => +(F[code] * YK[year].ch4 / YK[2025].ch4).toFixed(1)
// 年度效率修正（饲料转化率提升、低甲烷日粮推广、能效改造），使集团强度与 2022–2025 年度报告披露趋势一致
const YK = { 2022: { ch4: 0.982, herd: 0.82, yield: 0.95, eff: 1.06 }, 2023: { ch4: 0.999, herd: 0.9, yield: 0.97, eff: 1.04 }, 2024: { ch4: 1.004, herd: 0.965, yield: 0.985, eff: 1.02 }, 2025: { ch4: 0.966, herd: 1, yield: 1, eff: 1 }, 2026: { ch4: 0.953, herd: 1.03, yield: 1.015, eff: 0.985 } }
centerDefs.forEach((c, ci) => c.farms.forEach((name, fi) => {
  const idx = ci * 4 + fi
  const herd25 = Math.round(r(11000, 24000) / 100) * 100
  const f = {
    id: `MD-F${String(idx + 1).padStart(3, '0')}`, name, centerId: c.id, center: c.name, manager: managers[idx],
    pv: rnd() > 0.35, biogas: rnd() > 0.3,
    p: { milkingRatio: r(0.53, 0.57), yield: r(10.9, 12.1), fat: r(3.85, 4.1), prot: r(3.25, 3.45), elecHead: r(1.51, 1.74), pvShare: r(0.08, 0.16), dieselHead: r(0.026, 0.034), gasHead: r(0.2, 0.9), water: r(33, 38), silage: r(6.6, 7.4), alfalfa: r(0.95, 1.25), conc: r(2.9, 3.3), manureKg: r(44, 50), use: r(0.985, 1), scc: r(125, 155), tbc: r(6, 10), abx: r(4.0, 5.3), lame: r(0.35, 0.55), mast: r(1.1, 1.5), staffRatio: r(50, 57), female: r(0.27, 0.35), bio: r(560, 680), invest: r(320, 900) }
  }
  if (idx === 0) { f.pv = true; f.biogas = true }
  const build = (year, months) => {
    const k0 = YK[year], jt = 1 + (year === 2025 ? 0 : (h32(f.id + year) - 0.5) * 0.03), k = { ...k0, ch4: k0.ch4 / YK[2025].ch4 * jt, eff: k0.eff * (1 + (h32(f.id + 'e' + year) - 0.5) * 0.04) }, gh = k0.herd ** (0.45 + h32(f.id + 'h') * 0.3)
    return months.map(i => {
      const herd = Math.round(herd25 * gh * (0.985 + 0.0015 * i) / 10) * 10
      const milking = Math.round(herd * f.p.milkingRatio)
      const milk = milking * f.p.yield * k.yield / 12 * SEAS.milk[i]
      const fat = f.p.fat + (i >= 5 && i <= 7 ? -0.08 : 0.02), prot = f.p.prot + (i >= 5 && i <= 7 ? -0.04 : 0.01)
      const elecGross = herd * f.p.elecHead * k.eff / 12 * SEAS.elec[i]
      const pv = f.pv ? elecGross * f.p.pvShare * SEAS.pv[i] * (year <= 2023 ? 0.5 : year === 2024 ? 0.8 : 1) : 0
      const manureGen = herd * f.p.manureKg / 1000 * DAYS[i]
      const staff = Math.round(herd / f.p.staffRatio)
      const bio = f.biogas ? herd * f.p.bio / 12 : 0
      const a = {
        mi: i, herd, milking, heifer: herd - milking, milk, fat, prot, fpcm: fpcmOf(milk, fat, prot),
        elec: elecGross - pv, pv, diesel: herd * f.p.dieselHead * k.eff / 12 * SEAS.diesel[i], gas: herd * f.p.gasHead / 12 * SEAS.gas[i],
        silage: herd * f.p.silage / 12, alfalfa: herd * f.p.alfalfa / 12, conc: herd * f.p.conc / 12 * (SEAS.milk[i] * 0.5 + 0.5),
        water: herd * f.p.water / 12 * SEAS.water[i] * k.eff, manureGen, manureUsed: manureGen * (year >= 2024 ? 1 : Math.min(1, f.p.use + (year - 2024) * 0.004)),
        bio, bioE: bio * 0.00062, haz: herd * 0.00081 / 12 * (0.8 + 0.4 * rnd()), nox: herd * 0.087 / 12 / 1000 * (0.85 + 0.3 * rnd()),
        scc: f.p.scc * (0.93 + 0.14 * rnd()) * (i >= 5 && i <= 7 ? 1.08 : 1), tbc: f.p.tbc * (0.9 + 0.2 * rnd()) * (i >= 5 && i <= 7 ? 1.12 : 1),
        abx: f.p.abx * (year === 2024 ? 1.04 : 1) * (0.92 + 0.16 * rnd()), lame: f.p.lame * (0.9 + 0.2 * rnd()), mast: f.p.mast * (0.9 + 0.2 * rnd()) * (i >= 5 && i <= 7 ? 1.15 : 1),
        injuries: rnd() > 0.986 ? 1 : 0, hours: staff * 2000 / 12, trainH: staff * r(2.25, 2.5), trainCover: r(0.96, 1), staff, female: Math.round(staff * f.p.female), invest: f.p.invest / 12 * (year === 2024 ? 0.85 : 1) * r(0.6, 1.4)
      }
      const m = calcMonth(a, year, f.biogas)
      const adj = k.ch4 - 1
      m.ent *= k.ch4; m.manCH4 *= k.ch4; m.ch4 = m.ent + m.manCH4; m.s1 += (m.ent + m.manCH4) * adj / k.ch4; m.total = m.s1 + m.s2; m.all = m.total + m.s3
      return m
    })
  }
  const all = [...Array(12).keys()]
  f.m22 = build(2022, all); f.m23 = build(2023, all)
  f.m24 = build(2024, all)
  f.m25 = build(2025, all)
  build(2026, [0, 1]) // 不产出数据，仅保持随机序列稳定（各年校准值依赖该序列）
  f.y22 = sumMonths(f.m22); f.y23 = sumMonths(f.m23)
  f.y24 = sumMonths(f.m24); f.y25 = sumMonths(f.m25)
  const y = f.y25
  Object.assign(f, {
    herd: y.herd, milking: y.milking, heifer: y.heifer, milk: y.milk, fpcm: y.fpcm, elec: y.elec, pvGen: y.pv, diesel: y.diesel, gas: y.gas,
    feedSilage: y.silage, feedAlfalfa: y.alfalfa, feedConc: y.conc, water: y.water, manureUse: y.manureUse, scc: y.scc,
    employees: y.staff, safety: y.injuries, training: y.trainH, s1: { ent: y.ent, manCH4: y.manCH4, manN2O: y.manN2O, fuel: y.fuel, total: y.s1 },
    s2: y.s2, s3: { trans: y.trans, waste: y.waste, travel: y.travel, commute: y.commute, other: y.other, total: y.s3 }, total: y.total, intensity: y.intensity,
    monthly: f.m25.map(m => m.total / y.total), lastYear: { total: f.y24.total, elec: f.y24.elec, intensity: f.y24.intensity }
  })
  farms.push(f)
}))
export const orgTree = [{
  id: 'G', label: '现代牧业（集团）', level: '集团', children: centers.map(c => ({
    id: c.id, label: c.name, level: '运营中心',
    children: farms.filter(f => f.centerId === c.id).map(f => ({ id: f.id, label: f.name, level: '牧场' }))
  }))
}]
export const farmsOf = orgId => !orgId || orgId === 'G' ? farms : orgId.startsWith('OC') ? farms.filter(f => f.centerId === orgId) : farms.filter(f => f.id === orgId)
export const orgName = orgId => !orgId || orgId === 'G' ? '现代牧业（集团）' : (centers.find(c => c.id === orgId) || farms.find(f => f.id === orgId) || {}).name
// 期间汇总：year 2022–2025；months 为月份下标数组（缺省全年）
export function period(list, year = 2025, months) {
  const key = 'm' + String(year).slice(2)
  const per = list.map(f => sumMonths(months ? months.map(i => f[key][i]).filter(Boolean) : f[key]))
  const o = {}
  SUMS.forEach(k => o[k] = per.reduce((s, p) => s + p[k], 0))
  STOCK.forEach(k => o[k] = per.reduce((s, p) => s + p[k], 0))
  o.herdAvg = per.reduce((s, p) => s + p.herdAvg, 0)
  o.milkingAvg = per.reduce((s, p) => s + p.milkingAvg, 0)
  o.fat = per.reduce((s, p) => s + p.fat * p.milk, 0) / o.milk
  o.prot = per.reduce((s, p) => s + p.prot * p.milk, 0) / o.milk
  ;['abx', 'lame', 'mast', 'tbc'].forEach(k => o[k] = per.reduce((s, p) => s + p[k] * p.milk, 0) / o.milk)
  o.scc = per.reduce((s, p) => s + p.scc * p.milk, 0) / o.milk
  o.trainCover = per.reduce((s, p) => s + p.trainCover * p.staff, 0) / o.staff
  o.months = per[0].months
  o.days = per[0].days
  return derive(o)
}
export function agg(list, year = 2025) {
  const p = period(list, year)
  return { ...p, pvGen: p.pv, feed: p.feedE, lastTotal: period(list, year - 1).total, employees: p.staff, training: p.trainH, safety: p.injuries }
}
export const group = agg(farms)
export const centerAgg = centers.map(c => ({ ...c, ...agg(farmsOf(c.id)) }))

// ---------------- 披露框架 ----------------
export const frameworks = [
  { code: 'HKEX', name: '港交所《环境、社会及管治报告守则》', short: '港交所 ESG守则', count: 96, ver: '附录C2', color: '#43b02a' },
  { code: 'ISSB', name: 'IFRS S1 / S2 可持续披露准则', short: 'ISSB', count: 76, ver: '2023', color: '#2f7fd8' },
  { code: 'GRI', name: 'GRI 可持续发展报告标准', short: 'GRI', count: 180, ver: '2021 + GRI 13 农业', color: '#0e8a8a' },
  { code: 'CDP', name: 'CDP 气候变化问卷', short: 'CDP', count: 142, ver: '2025', color: '#8a5cd6' },
  { code: 'MSCI', name: 'MSCI ESG 评级关键议题', short: 'MSCI', count: 204, ver: '2025', color: '#d6872b' },
  { code: 'CSRD', name: 'ESRS 欧洲可持续发展报告准则', short: 'CSRD/ESRS', count: 128, ver: 'Set 1', color: '#c2484f' },
  { code: 'SSE', name: '上交所《可持续发展报告指引》', short: '上交所指引', count: 82, ver: '2024', color: '#566a7f' },
  { code: 'SASAC', name: '国资委央企ESG披露参考指标', short: '国资委', count: 132, ver: '2023', color: '#a07a3d' }
]

// ---------------- 指标库（14 项属性），取值统一由 indVal 计算 ----------------
const IND = [
  ['E-GHG-006', '温室气体排放总量（范围一、二）', 'E', '双碳行动', 'tCO₂e', 0, '月度', '范围一 + 范围二', '碳核算引擎', '集团ESG部', '碳排放管理员', ['HKEX A1.2', 'GRI 305-1/2', 'CDP C6'], true, 2021, 'v2.0', p => p.total],
  ['E-GHG-001', '范围一温室气体排放量', 'E', '双碳行动', 'tCO₂e', 0, '月度', '肠道发酵 + 粪污管理 + 化石燃料燃烧', '碳核算引擎', '集团ESG部', '碳排放管理员', ['HKEX A1.2', 'GRI 305-1', 'IFRS S2 29(a)', 'CDP C6.1'], true, 2021, 'v1.3', p => p.s1],
  ['E-GHG-002', '范围二温室气体排放量（基于位置）', 'E', '双碳行动', 'tCO₂e', 0, '月度', '外购电力 × 电网排放因子（按期间版本）', 'EAM电表 + 电费发票', '集团ESG部', '碳排放管理员', ['HKEX A1.2', 'GRI 305-2', 'IFRS S2 29(a)', 'CDP C6.3'], true, 2021, 'v1.2', p => p.s2],
  ['E-GHG-003', '范围三温室气体排放量', 'E', '双碳行动', 'tCO₂e', 0, '月度', '类别4 上游运输 + 类别5 运营废弃物 + 类别6 商务差旅 + 类别7 员工通勤', 'SRM采购 + 费控 + 人力', '集团ESG部', '碳排放管理员', ['GRI 305-3', 'IFRS S2 29(a)', 'CDP C6.5'], true, 2023, 'v1.1', p => p.s3],
  ['E-GHG-005', '单位矫正乳碳排放强度（范围一、二）', 'E', '双碳行动', 'kgCO₂e/kg FPCM', 2, '月度', '（范围一 + 范围二）÷ FPCM 产量', '排放核算结果、奶台乳成分', '集团ESG部', '碳排放管理员', ['HKEX A1.2', 'IFRS S2', 'GRI 305-4', 'CDP C6.10'], true, 2021, 'v2.0', p => p.intensity],
  ['E-GHG-007', '单位矫正乳甲烷排放强度', 'E', '双碳行动', 'kgCO₂e/kg FPCM', 2, '月度', '（肠道发酵 CH₄ + 粪污管理 CH₄）÷ FPCM 产量', '排放核算结果、奶台乳成分', '集团ESG部', '碳排放管理员', ['GRI 13.1', 'CDP C-AC6.8'], true, 2021, 'v1.0', p => p.ch4Int],
  ['E-GHG-004', '肠道发酵甲烷排放量', 'E', '双碳行动', 'tCO₂e', 0, '月度', '存栏 × EF(Tier 2) × GWP', '牛群系统 + 因子库', '牧业技术部', '牧场兽医主管', ['HKEX A1.1', 'GRI 13.1', 'CDP C-AC6.8'], true, 2021, 'v1.1', p => p.ent],
  ['E-ENE-005', '综合能源消耗量', 'E', '可持续运营', '吨标煤', 0, '月度', '电力（含光伏）× 0.1229 + 柴油 × 1.4571 + 天然气 × 1.2143‰ + 沼气 × 0.714‰', '计算指标', '设备能源部', '能源管理员', ['HKEX A2.1', 'GRI 302-1'], true, 2021, 'v1.0', p => p.tce],
  ['E-ENE-001', '外购电力消耗量', 'E', '可持续运营', 'MWh', 0, '月度', '关口电表读数汇总（不含光伏自发自用）', 'EAM / 电费发票', '设备能源部', '能源管理员', ['HKEX A2.1', 'GRI 302-1'], true, 2021, 'v1.0', p => p.elec],
  ['E-ENE-002', '柴油消耗量', 'E', '可持续运营', '吨', 1, '月度', '出库/加油记录汇总', 'SRM出入库 + 加油小票', '设备能源部', '能源管理员', ['HKEX A2.1', 'GRI 302-1'], true, 2021, 'v1.0', p => p.diesel],
  ['E-ENE-004', '天然气消耗量', 'E', '可持续运营', 'm³', 0, '月度', '燃气表读数汇总', 'EAM燃气表', '设备能源部', '能源管理员', ['HKEX A2.1', 'GRI 302-1'], true, 2021, 'v1.0', p => p.gas],
  ['E-ENE-003', '光伏发电量', 'E', '可持续运营', 'MWh', 0, '月度', '光伏逆变器读数', 'EAM', '设备能源部', '能源管理员', ['HKEX A2.1', 'GRI 302-1', 'CDP C8.2'], false, 2022, 'v1.0', p => p.pv],
  ['E-WAT-001', '新鲜水消耗量', 'E', '可持续运营', 'm³', 0, '月度', '取水水表读数汇总', 'EAM水表', '设备能源部', '能源管理员', ['HKEX A2.2', 'GRI 303-5'], true, 2021, 'v1.0', p => p.water],
  ['E-WAT-002', '每头牛日均耗水量', 'E', '可持续运营', 'kg/头·天', 0, '月度', '新鲜水消耗量 ÷ 平均存栏 ÷ 天数', '计算指标', '设备能源部', '能源管理员', ['HKEX A2.2', 'GRI 303-5'], false, 2022, 'v1.0', p => p.waterPerCow],
  ['E-WST-004', '有害废弃物处置量', 'E', '可持续运营', '吨', 2, '月度', '医疗废弃物、废机油等危废转移联单汇总', '危废转移联单', '环保部', '环保专员', ['HKEX A1.3', 'GRI 306-4'], false, 2021, 'v1.0', p => p.haz],
  ['E-POL-001', '锅炉废气氮氧化物排放量', 'E', '可持续运营', '吨', 2, '月度', '在线监测排放浓度 × 烟气量', '环保在线监测', '环保部', '环保专员', ['HKEX A1.1'], false, 2022, 'v1.0', p => p.nox],
  ['E-WST-001', '粪污综合利用率', 'E', '循环农牧业', '%', 1, '月度', '粪污资源化利用量 ÷ 粪污产生量', '环保台账', '环保部', '环保专员', ['HKEX A1.4', 'GRI 306-4', 'GRI 13.8'], true, 2021, 'v1.1', p => p.manureUse],
  ['E-BIO-001', '沼气产生量', 'E', '循环农牧业', 'm³', 0, '月度', '沼气流量计读数', 'EAM流量计', '环保部', '环保专员', ['HKEX A2.1', 'GRI 302-1'], false, 2021, 'v1.0', p => p.bio],
  ['E-BIO-002', '沼气发电量', 'E', '循环农牧业', 'MWh', 0, '月度', '沼气发电机组电表读数', 'EAM电表', '环保部', '环保专员', ['HKEX A2.1', 'CDP C8.2'], false, 2021, 'v1.0', p => p.bioE],
  ['S-ANI-003', '生鲜乳产量', 'S', '卓越品质', '吨', 0, '月度', '奶台计量汇总', '奶台 / LIMS', '牧业技术部', '牧场统计员', ['GRI 13.10'], false, 2021, 'v1.0', p => p.milk],
  ['S-ANI-001', '生鲜乳体细胞数（均值）', 'S', '卓越品质', '千个/mL', 0, '月度', '奶台/LIMS检测值按奶量加权', '奶台 / LIMS', '质量部', '质量主管', ['HKEX B6', 'GRI 13.10'], false, 2021, 'v1.0', p => p.scc],
  ['S-QUA-002', '生鲜乳菌落总数（均值）', 'S', '卓越品质', '千CFU/mL', 1, '月度', 'LIMS检测值按奶量加权', '奶台 / LIMS', '质量部', '质量主管', ['HKEX B6'], false, 2021, 'v1.0', p => p.tbc],
  ['S-ANI-002', '奶牛存栏量（期末）', 'S', '动物福利', '头', 0, '月度', '牛群系统期末存栏', '牛群管理系统', '牧业技术部', '牧场统计员', ['GRI 13.11'], false, 2021, 'v1.0', p => p.herd],
  ['S-ANI-007', '抗生素使用率', 'S', '动物福利', '%', 2, '月度', '用药牛头次 ÷ 存栏头数', '牛群管理系统', '牧业技术部', '牧场兽医主管', ['GRI 13.11', 'FAIRR'], true, 2022, 'v1.0', p => p.abx],
  ['S-ANI-008', '跛行率', 'S', '动物福利', '%', 2, '月度', '跛行评分 ≥3 头数 ÷ 成母牛头数', '牛群管理系统', '牧业技术部', '牧场兽医主管', ['GRI 13.11'], false, 2022, 'v1.0', p => p.lame],
  ['S-ANI-009', '乳房炎发病率', 'S', '动物福利', '%', 2, '月度', '临床乳房炎头数 ÷ 泌乳牛头数', '牛群管理系统', '牧业技术部', '牧场兽医主管', ['GRI 13.11'], false, 2022, 'v1.0', p => p.mast],
  ['S-EMP-001', '员工总数', 'S', '员工福祉', '人', 0, '月度', '期末在册人数', '人力系统', '人力资源部', 'HRBP', ['HKEX B1.1', 'GRI 2-7'], false, 2021, 'v1.0', p => p.staff],
  ['S-EMP-002', '女性员工占比', 'S', '员工福祉', '%', 1, '月度', '女性员工 ÷ 员工总数', '人力系统', '人力资源部', 'HRBP', ['HKEX B1.1', 'GRI 405-1'], false, 2021, 'v1.0', p => p.femaleShare],
  ['S-SAF-002', '百万工时损工率', 'S', '员工福祉', '起/百万工时', 2, '月度', '损工事故起数 ÷ 总工时 × 10⁶', 'EHS台账 + 考勤', '安全生产部', '安全主管', ['HKEX B2.1', 'GRI 403-9'], true, 2021, 'v1.0', p => p.ltir],
  ['S-SAF-001', '损工事故起数', 'S', '员工福祉', '起', 0, '月度', '安全事故台账', 'EHS台账', '安全生产部', '安全主管', ['HKEX B2.2', 'GRI 403-9'], true, 2021, 'v1.0', p => p.injuries],
  ['S-TRN-001', '员工培训总时长', 'S', '员工福祉', '小时', 0, '月度', '培训台账汇总', '人力系统', '人力资源部', 'HRBP', ['HKEX B3.2', 'GRI 404-1'], false, 2021, 'v1.0', p => p.trainH],
  ['S-TRN-002', '人均培训时长', 'S', '员工福祉', '小时/人', 2, '月度', '培训总时长 ÷ 员工总数', '人力系统', '人力资源部', 'HRBP', ['HKEX B3.2', 'GRI 404-1'], false, 2021, 'v1.0', p => p.trainPer],
  ['G-INV-001', '环保与ESG投入金额', 'G', 'ESG治理', '万元', 1, '月度', '财务科目（环保设施、节能改造、ESG咨询）汇总', 'SAP 财务', '财务部', '财务BP', ['HKEX A3', 'IFRS S2 29(e)'], true, 2021, 'v1.0', p => p.invest],
  ['G-ACB-001', '反贪污培训覆盖率', 'G', '商业道德', '%', 1, '年度', '参训人数 ÷ 员工总数', '人力系统', '审计监察部', '合规专员', ['HKEX B7.3', 'GRI 205-2'], false, 2021, 'v1.0', p => p.trainCover * 100]
]
export const indicators = IND.map(([code, name, dim, topic, unit, prec, freq, method, src, dept, owner, map, assure, start, ver, fn]) => ({ code, name, dim, topic, type: '定量', unit, prec, freq, method, src, dept, owner, map, assure, start, ver, fn }))
indicators.push(
  { code: 'E-QUA-001', name: '气候相关风险与机遇识别及应对', dim: 'E', topic: '双碳行动', type: '定性', unit: '-', prec: 0, freq: '年度', method: '定性描述', src: '填报', dept: '集团ESG部', owner: 'ESG经理', map: ['HKEX A4.1', 'IFRS S2 10'], assure: false, start: 2022, ver: 'v1.0' },
  { code: 'E-QUA-002', name: '生物多样性保护举措', dim: 'E', topic: '生物多样性', type: '定性', unit: '-', prec: 0, freq: '年度', method: '定性描述', src: '填报', dept: '环保部', owner: '环保专员', map: ['GRI 101', 'TNFD'], assure: false, start: 2024, ver: 'v1.0' },
  { code: 'S-CAS-001', name: '乡村振兴与社区发展案例', dim: 'S', topic: '社区发展', type: '案例', unit: '-', prec: 0, freq: '年度', method: '案例模板（5W1H）', src: '填报', dept: '公共事务部', owner: '公关经理', map: ['HKEX B8.1', 'GRI 413-1'], assure: false, start: 2021, ver: 'v1.0' },
  { code: 'S-SUP-001', name: '完成 ESG 审核的一级供应商数量', dim: 'S', topic: '可持续采购', type: '定量', unit: '家', prec: 0, freq: '年度', method: '供应商 ESG 审核台账', src: 'SRM', dept: '采购部', owner: '采购经理', map: ['HKEX B5.2', 'GRI 308-1'], assure: false, start: 2023, ver: 'v1.0' }
)
export function indVal(code, orgId = 'G', year = 2025, months) {
  const i = indicators.find(x => x.code === code)
  if (!i || !i.fn) return null
  return i.fn(period(farmsOf(orgId), year, months))
}
indicators.forEach(i => { if (i.fn) { i.value = indVal(i.code, 'G', 2025); i.last = indVal(i.code, 'G', 2024) } })
export const indicatorTree = [
  { label: '环境(E)', dim: 'E', children: ['双碳行动', '可持续运营', '循环农牧业', '生物多样性'] },
  { label: '社会(S)', dim: 'S', children: ['卓越品质', '动物福利', '员工福祉', '可持续采购', '社区发展'] },
  { label: '治理(G)', dim: 'G', children: ['ESG治理', '商业道德'] }
].map(n => ({ label: n.label, dim: n.dim, children: n.children.map(c => ({ label: c, topic: c, count: indicators.filter(i => i.topic === c).length })) }))
// 2021 基准年强度来自 2025 年度 ESG 报告披露值；2025 年目标较基准下降 7%，2030 年下降 15%
export const BASE_2021 = { intensity: 0.91, ch4Int: 0.67 }
export const targets = [
  { code: 'E-GHG-005', name: '单位矫正乳碳排放强度', target: 0.85, lower: true, unit: 'kgCO₂e/kg FPCM', desc: '较 2021 年基准 0.91 下降 7%' },
  { code: 'E-GHG-007', name: '单位矫正乳甲烷排放强度', target: 0.63, lower: true, unit: 'kgCO₂e/kg FPCM', desc: '较 2021 年基准 0.67 下降 5.8%' },
  { code: 'E-WST-001', name: '粪污综合利用率', target: 100, lower: false, unit: '%', desc: '自产粪污全量化利用' },
  { code: 'E-WAT-002', name: '每头牛日均耗水量', target: 109, lower: true, unit: 'kg/头·天', desc: '2025–2030 年每头牛日耗水不高于 109 kg' }
]

// ---------------- 填报任务与状态（当期 2025-12） ----------------
const flowNodes = ['牧场填报', '运营中心审核', '集团复核', '已锁定']
const nodeIdx = [0, 1, 3, 2, 3, 1, 2, 0, 3, 1, 3, 0]
export const farmStatus = farms.map((f, i) => ({ farmId: f.id, name: f.name, centerId: f.centerId, center: f.center, manager: f.manager, node: flowNodes[nodeIdx[i]], idx: nodeIdx[i], progress: nodeIdx[i] > 0 ? 100 : [0, 0, 0, 0, 0, 0, 0, 62, 0, 0, 0, 35][i], submitted: nodeIdx[i] > 0 ? `2026-01-${String(nodeIdx[i] === 3 ? 2 + (i % 3) : nodeIdx[i] === 2 ? 5 + (i % 2) : 7).padStart(2, '0')} ${9 + (i % 8)}:${String(10 + i * 3).padStart(2, '0')}` : null }))
export const tasks = [
  { id: 'T2025-12', name: '2025年12月 ESG月度数据填报', kind: 'esg', year: 2025, months: '12', deadline: '2026-01-10', flow: '牧场填报→运营中心审核→集团复核→锁定' },
  { id: 'C2025-12', name: '2025年12月 组织碳活动数据填报', kind: 'carbon', year: 2025, months: '12', deadline: '2026-01-10', flow: '牧场填报→运营中心审核→集团复核→锁定' },
  { id: 'T2025-11', name: '2025年11月 ESG月度数据填报', kind: 'esg', year: 2025, months: '11', deadline: '2025-12-10', flow: '牧场填报→运营中心审核→集团复核→锁定', done: true },
  { id: 'C2025-11', name: '2025年11月 组织碳活动数据填报', kind: 'carbon', year: 2025, months: '11', deadline: '2025-12-10', flow: '牧场填报→运营中心审核→集团复核→锁定', done: true }
]
export const approvals = farmStatus.filter(s => s.idx === 1 || s.idx === 2).flatMap((s, k) => [
  { id: 'A-' + (4100 + k * 2), taskId: 'T2025-12', task: '2025年12月 ESG月度数据填报', farmId: s.farmId, org: s.name, centerId: s.centerId, submitter: s.manager, node: s.idx === 1 ? '运营中心审核' : '集团复核', time: s.submitted, warn: k % 3, status: '待审批' },
  { id: 'A-' + (4101 + k * 2), taskId: 'C2025-12', task: '2025年12月 组织碳活动数据填报', farmId: s.farmId, org: s.name, centerId: s.centerId, submitter: s.manager, node: s.idx === 1 ? '运营中心审核' : '集团复核', time: s.submitted, warn: (k + 1) % 2, status: '待审批' }
]).concat([
  { id: 'A-4001', taskId: 'T2025-11', task: '2025年11月 ESG月度数据填报', farmId: 'MD-F002', org: '塞北牧场', centerId: 'OC01', submitter: '李晓峰', node: '运营中心审核', time: '2025-12-05 15:20', warn: 1, status: '已通过' },
  { id: 'A-4002', taskId: 'T2025-11', task: '2025年11月 ESG月度数据填报', farmId: 'MD-F005', org: '蚌埠牧场', centerId: 'OC02', submitter: '刘志强', node: '运营中心审核', time: '2025-12-06 09:41', warn: 3, status: '已退回' }
])

// ESG 月度填报（非碳类指标；能源与饲料在碳活动数据中填报一次，ESG 指标自动引用，避免重复填报）
export function fillRows(farmId = 'MD-F001') {
  const f = farms.find(x => x.id === farmId)
  const cur = f.m25[11], yoy = f.m24[11], mom = f.m25[10]
  const row = (code, name, unit, key, opts = {}) => ({ code, name, unit, key, must: opts.must !== false, topic: opts.topic, last: yoy[key], prev: mom[key], value: null, auto: opts.auto || null, autoVal: +cur[key].toFixed(opts.prec ?? 0), prec: opts.prec ?? 0, max: opts.max, min: 0, files: [], note: '', src: '' })
  return [
    row('S-ANI-002', '期末奶牛存栏量', '头', 'herd', { topic: '动物福利', auto: '牛群系统' }),
    row('S-ANI-004', '期末成母牛存栏', '头', 'milking', { topic: '动物福利', auto: '牛群系统' }),
    row('S-ANI-003', '生鲜乳产量', '吨', 'milk', { topic: '卓越品质', auto: '奶台/LIMS', prec: 1 }),
    row('S-ANI-005', '乳脂率（月均）', '%', 'fat', { topic: '卓越品质', auto: '奶台/LIMS', prec: 2, max: 6 }),
    row('S-ANI-006', '乳蛋白率（月均）', '%', 'prot', { topic: '卓越品质', auto: '奶台/LIMS', prec: 2, max: 5 }),
    row('S-ANI-001', '生鲜乳体细胞数（月均）', '千个/mL', 'scc', { topic: '卓越品质', auto: '奶台/LIMS', max: 400 }),
    row('S-QUA-002', '生鲜乳菌落总数（月均）', '千CFU/mL', 'tbc', { topic: '卓越品质', auto: '奶台/LIMS', prec: 1, max: 100 }),
    row('S-ANI-007', '抗生素使用率', '%', 'abx', { topic: '动物福利', auto: '牛群系统', prec: 2, max: 20 }),
    row('S-ANI-008', '跛行率', '%', 'lame', { topic: '动物福利', auto: '牛群系统', prec: 2, max: 10 }),
    row('S-ANI-009', '乳房炎发病率', '%', 'mast', { topic: '动物福利', auto: '牛群系统', prec: 2, max: 10 }),
    row('E-WAT-001', '新鲜水消耗量', 'm³', 'water', { topic: '可持续运营', auto: 'EAM水表' }),
    row('E-WST-004', '有害废弃物处置量', '吨', 'haz', { topic: '可持续运营', prec: 2 }),
    row('E-WST-002', '粪污产生量', '吨', 'manureGen', { topic: '循环农牧业' }),
    row('E-WST-003', '粪污资源化利用量', '吨', 'manureUsed', { topic: '循环农牧业' }),
    row('E-BIO-001', '沼气产生量', 'm³', 'bio', { topic: '循环农牧业', auto: 'EAM流量计', must: false }),
    row('S-SAF-001', '损工事故起数', '起', 'injuries', { topic: '员工福祉' }),
    row('S-EMP-001', '期末在岗员工数', '人', 'staff', { topic: '员工福祉', auto: '人力系统' }),
    row('S-TRN-001', '员工培训时长', '小时', 'trainH', { topic: '员工福祉', auto: '人力系统', must: false })
  ]
}
// 组织碳活动数据填报（按排放源 × 因子匹配 × 实时核算）
export function carbonRows(farmId = 'MD-F001') {
  const f = farms.find(x => x.id === farmId)
  const cur = f.m25[11], yoy = f.m24[11], mom = f.m25[10]
  const rows = [
    { scope: '范围一', src: '化石燃料燃烧', item: '柴油（TMR车、铲车、备用发电机）', unit: '吨', key: 'diesel', auto: 'SRM出库单', fc: 'EF-FUE-001', calc: v => v * F['EF-FUE-001'], formula: '消耗量 × 3.0959', prec: 2 },
    { scope: '范围一', src: '化石燃料燃烧', item: '天然气（锅炉、热水）', unit: 'm³', key: 'gas', auto: 'EAM燃气表', fc: 'EF-FUE-002', calc: v => v * F['EF-FUE-002'] / 1000, formula: '消耗量 × 2.162 ÷ 1000', prec: 0 },
    { scope: '范围一', src: '肠道发酵', item: '成母牛存栏（当月）', unit: '头', key: 'milking', auto: '牛群系统', fc: 'EF-ENT-001', calc: v => v * efY('EF-ENT-001', 2025) / 12 / 1000 * F['GWP-CH4'], formula: `头数 × ${efY('EF-ENT-001', 2025)} ÷ 12 ÷ 1000 × GWP 27`, prec: 0 },
    { scope: '范围一', src: '肠道发酵', item: '后备牛存栏（当月）', unit: '头', key: 'heifer', auto: '牛群系统', fc: 'EF-ENT-002', calc: v => v * efY('EF-ENT-002', 2025) / 12 / 1000 * F['GWP-CH4'], formula: `头数 × ${efY('EF-ENT-002', 2025)} ÷ 12 ÷ 1000 × GWP 27`, prec: 0 },
    { scope: '范围一', src: '粪污管理', item: '总存栏（当月，粪污 CH₄）', unit: '头', key: 'herd', auto: '牛群系统', fc: 'EF-MAN-001', calc: v => v * efY('EF-MAN-001', 2025) / 12 / 1000 * F['GWP-CH4'] * (f.biogas ? 1 - F['EF-MAN-003'] : 1), formula: f.biogas ? `头数 × ${efY('EF-MAN-001', 2025)} ÷ 12 ÷ 1000 × 27 ×（1 − 0.28 沼气回收）` : `头数 × ${efY('EF-MAN-001', 2025)} ÷ 12 ÷ 1000 × 27`, prec: 0 },
    { scope: '范围一', src: '粪污管理', item: '总存栏（当月，粪污 N₂O）', unit: '头', key: 'herd', auto: '牛群系统', fc: 'EF-MAN-002', calc: v => v * F['EF-MAN-002'] / 12 / 1000 * F['GWP-N2O'], formula: '头数 × 1.4 ÷ 12 ÷ 1000 × GWP 273', prec: 0 },
    { scope: '范围二', src: '外购电力', item: '外购电力（关口表，不含光伏自用）', unit: 'MWh', key: 'elec', auto: 'EAM电表', fc: 'EF-ELE-001', calc: v => v * F['EF-ELE-001'], formula: '电量 × 0.5366（v2025）', prec: 1 },
    { scope: '范围二', src: '外购电力', item: '光伏自发自用电量（仅记录，不计排放）', unit: 'MWh', key: 'pv', auto: 'EAM逆变器', fc: '-', calc: () => 0, formula: '零排放', prec: 1, must: false },
    { scope: '范围三', src: '上游运输（类别4）', item: '玉米青贮入库量（运距 150 km）', unit: '吨', key: 'silage', auto: 'SRM入库', fc: 'EF-TRN-001', calc: v => v * 150 * F['EF-TRN-001'], formula: `入库量 × 150 km × ${F['EF-TRN-001']}`, prec: 0 },
    { scope: '范围三', src: '上游运输（类别4）', item: '苜蓿干草入库量（运距 1,800 km）', unit: '吨', key: 'alfalfa', auto: 'SRM入库', fc: 'EF-TRN-001', calc: v => v * 1800 * F['EF-TRN-001'], formula: `入库量 × 1,800 km × ${F['EF-TRN-001']}`, prec: 0 },
    { scope: '范围三', src: '上游运输（类别4）', item: '精补料入库量（运距 900 km）', unit: '吨', key: 'conc', auto: 'SRM入库', fc: 'EF-TRN-001', calc: v => v * 900 * F['EF-TRN-001'], formula: `入库量 × 900 km × ${F['EF-TRN-001']}`, prec: 0 }
  ]
  return { farm: f, cur, rows: rows.map(x => ({ ...x, must: x.must !== false, last: yoy[x.key], prev: mom[x.key], autoVal: +cur[x.key].toFixed(x.prec), value: null, files: [], note: '', srcTag: '' })) }
}

// ---------------- 凭证与变更记录（和林牧场 2025年11月，外购电力；12 月已发生期间调整） ----------------
const _f = farms[0], _nov = _f.m25[10]
export const vouchers = [
  { id: 'V-ELE-202511-001', farmId: 'MD-F001', type: '电费发票', name: '供电公司电费 增值税专用发票 2025年11月', sys: '财务SAP / 档案系统', size: '286 KB', fmt: 'PDF', hash: 'a3f9…c21e', time: '2025-12-03 10:21' },
  { id: 'V-ELE-202511-002', farmId: 'MD-F001', type: '电表读数', name: 'EAM 关口电表读数记录（1#、2#变压器）', sys: 'EAM', size: '42 KB', fmt: 'JSON', hash: '7be0…9a44', time: '2025-12-01 00:05' },
  { id: 'V-ELE-202511-003', farmId: 'MD-F001', type: '现场照片', name: '1#变压器关口电表现场照片（钉钉拍照上传）', sys: '钉钉', size: '1.8 MB', fmt: 'JPG', hash: '51cd…07e2', time: '2025-12-02 09:47' },
  { id: 'V-ELE-202511-004', farmId: 'MD-F001', type: '冲红发票', name: '施工临电电费红字发票（调整单 ADJ-2025-0012 依据）', sys: '财务SAP', size: '198 KB', fmt: 'PDF', hash: 'c08b…1f3a', time: '2025-12-22 16:30' }
]
export const DEC_ELEC = _nov.elec, PRE_ADJ = _nov.elec + 44, ADJ_MONTH = 10
const PUB_V2 = farms.reduce((a, f) => a + f.m25.slice(0, 11).reduce((x, m) => x + m.s2, 0), 0) + 44 * F['EF-ELE-001']
export const changeLog = [
  { time: '2025-12-04 14:32', user: '张建国（和林牧场·填报人）', action: '填报', field: '外购电力 2025-11', before: '-', after: fmt(PRE_ADJ, 1) + ' MWh', reason: 'EAM 自动取数后人工确认', ver: 'v1' },
  { time: '2025-12-04 14:33', user: '系统校验', action: '预警', field: '外购电力 2025-11', before: '-', after: `环比 +${pct(PRE_ADJ, _f.m25[9].elec).toFixed(1)}%（警告级）`, reason: '规则 R-012：环比波动超过 ±10%，要求填写说明', ver: 'v1' },
  { time: '2025-12-04 14:40', user: '张建国（和林牧场·填报人）', action: '说明', field: '外购电力 2025-11', before: '-', after: '入冬犊牛舍保温、水暖加热负荷上升；另含施工临电', reason: '警告级校验说明', ver: 'v1' },
  { time: '2025-12-06 09:40', user: '刘敏（蒙北运营中心·审核人）', action: '审核通过', field: '整表', before: '-', after: '-', reason: '初审通过', ver: 'v1' },
  { time: '2025-12-10 10:02', user: '周婷（集团ESG部·复核人）', action: '复核通过并锁定', field: '2025-11 月度数据', before: '-', after: '已锁定', reason: '月度数据锁定发布', ver: 'v2' },
  { time: '2025-12-22 16:40', user: '张建国（和林牧场·填报人）', action: '调整申请', field: '外购电力 2025-11', before: '-', after: '-', reason: '财务冲红施工临电发票（V-ELE-202511-004），申请调整单 ADJ-2025-0012', ver: 'v2' },
  { time: '2025-12-23 10:15', user: '刘敏（蒙北运营中心·审核人）', action: '调整审核', field: 'ADJ-2025-0012', before: '-', after: '同意', reason: '核对红字发票与施工合同，临电不属于组织边界', ver: 'v2' },
  { time: '2025-12-24 16:45', user: '周婷（集团ESG部·复核人）', action: '期间调整单', field: '外购电力 2025-11', before: fmt(PRE_ADJ, 1) + ' MWh', after: fmt(DEC_ELEC, 1) + ' MWh', reason: 'ADJ-2025-0012 审批通过并生效：施工临电 44 MWh 不属于组织边界，重算范围二（−23.6 tCO₂e）', ver: 'v3' },
  { time: '2025-12-24 16:46', user: '系统', action: '重算发布', field: 'E-GHG-002 集团 1–11 月发布值', before: fmt(PUB_V2, 1) + ' tCO₂e', after: fmt(PUB_V2 - 44 * F['EF-ELE-001'], 1) + ' tCO₂e', reason: '联动更新 E-ENE-001 / E-GHG-006 / E-GHG-005，发布版本 v2 → v3', ver: 'v3' },
]

// ---------------- 双重实质性议题 ----------------
// FRESH 可持续发展战略：未来(F)、责任(R)、环境(E)、社会(S)、健康(H) 五大支柱下的重要议题
export const issues = [
  { name: '数智化创新', dim: 'G', pillar: '未来', fin: 3.9, imp: 3.2 }, { name: 'ESG治理', dim: 'G', pillar: '责任', fin: 4.1, imp: 3.6 },
  { name: '合规与风控', dim: 'G', pillar: '责任', fin: 4.2, imp: 3.4 }, { name: '商业道德', dim: 'G', pillar: '责任', fin: 3.8, imp: 3.5 },
  { name: '双碳行动', dim: 'E', pillar: '环境', fin: 4.6, imp: 4.8 }, { name: '循环农牧业', dim: 'E', pillar: '环境', fin: 3.7, imp: 4.5 },
  { name: '可持续运营', dim: 'E', pillar: '环境', fin: 3.6, imp: 4.0 }, { name: '生物多样性', dim: 'E', pillar: '环境', fin: 2.6, imp: 3.6 },
  { name: '可持续采购', dim: 'S', pillar: '社会', fin: 3.9, imp: 3.8 }, { name: '员工福祉', dim: 'S', pillar: '社会', fin: 3.3, imp: 4.0 },
  { name: '社区发展', dim: 'S', pillar: '社会', fin: 2.5, imp: 3.4 }, { name: '乡村振兴', dim: 'S', pillar: '社会', fin: 2.8, imp: 3.9 },
  { name: '卓越品质', dim: 'S', pillar: '健康', fin: 4.9, imp: 4.6 }, { name: '动物福利', dim: 'S', pillar: '健康', fin: 4.2, imp: 4.4 },
  { name: '营养健康', dim: 'S', pillar: '健康', fin: 3.6, imp: 3.7 }
]

// ---------------- 集成对象 ----------------
export const integrations = [
  { key: 'SRM', name: 'SRM 采购系统', icon: 'ShoppingCart', content: '饲料入库与领料、柴油出库、供应商主数据与ESG准入', mode: 'REST API · 每日增量', dir: 'SRM → ESG', status: '正常', last: '2026-01-08 02:00', count: 18342, rate: 99.96, use: '范围一燃料、范围三上游运输核算' },
  { key: 'EAM', name: 'EAM 设备资产', icon: 'Odometer', content: '电表/水表/燃气表/光伏逆变器计量、设备运行', mode: 'MQ 订阅 · 15分钟', dir: 'EAM → ESG', status: '正常', last: '2026-01-08 13:15', count: 452116, rate: 99.99, use: '能耗与碳核算' },
  { key: 'ENV', name: '环保在线监测', icon: 'Monitor', content: '锅炉烟气 NOx、SO₂、烟尘，沼气工程运行', mode: 'HJ 212 协议 · 实时', dir: '监测平台 → ESG', status: '告警', last: '2026-01-08 13:20', count: 98620, rate: 98.7, use: '废气排放、沼气利用' },
  { key: 'SAP', name: '财务系统 SAP', icon: 'Money', content: '环保与ESG投入、碳相关支出、电费发票', mode: 'RFC/BAPI · 月结触发', dir: 'SAP ⇄ ESG', status: '正常', last: '2026-01-05 06:00', count: 2318, rate: 100, use: '财务重要性判断、投入指标' },
  { key: 'OA', name: '统一身份 / OA / 统一待办', icon: 'User', content: 'SSO 单点登录、组织人员、待办分发与回传', mode: 'OAuth2/SAML + REST', dir: 'IAM ⇄ ESG ⇄ OA', status: '正常', last: '2026-01-08 13:18', count: 6230, rate: 99.98, use: '统一身份、审批轨迹' },
  { key: 'ARC', name: '档案系统', icon: 'FolderOpened', content: '报告定稿、证据凭证、鉴证底稿归档', mode: '文件交换 + 回执', dir: 'ESG → 档案', status: '正常', last: '2026-01-07 22:00', count: 1290, rate: 100, use: '自动归档与全文检索' },
  { key: 'DD', name: '钉钉', icon: 'Iphone', content: '待办审批、消息推送、现场拍照取证', mode: '钉钉开放平台 · 事件回调', dir: 'ESG ⇄ 钉钉', status: '正常', last: '2026-01-08 13:20', count: 25871, rate: 99.9, use: 'PC/移动双向联动' },
  { key: 'HERD', name: '牛群 / 奶台 / LIMS', icon: 'DataLine', content: '存栏结构、产奶量、乳成分、体细胞、菌落总数、用药与疾病记录', mode: '数据库视图 · 每日', dir: '牛群/奶台 → ESG', status: '正常', last: '2026-01-08 03:00', count: 36512, rate: 99.95, use: 'FPCM、品质与动物福利指标' },
  { key: 'HR', name: '人力资源系统', icon: 'Avatar', content: '员工人数与结构、培训时长、工时与工伤记录、薪酬福利汇总', mode: 'REST API · 每日增量', dir: '人力 → ESG', status: '正常', last: '2026-01-08 02:30', count: 18406, rate: 99.98, use: '雇佣、培训、健康与安全指标' }
]

export const roles = [
  { name: '集团ESG管理员', level: '集团', desc: '指标体系、任务下达、复核锁定、发布', users: 6 },
  { name: '运营中心审核人', level: '运营中心', desc: '辖区牧场数据初审、问题派发、查看', users: 9 },
  { name: '牧场填报人', level: '牧场', desc: '本牧场数据填报、凭证上传、整改', users: 48 },
  { name: '报告撰写人', level: '集团', desc: '报告章节撰写、引用已审核数据', users: 12 },
  { name: '第三方鉴证（只读）', level: '外部协同', desc: '授权范围只读查阅、下载证据包、上传鉴证底稿', users: 4 },
  { name: '系统管理员', level: '集团', desc: '组织、账号、角色、流程、集成配置', users: 2 }
]
