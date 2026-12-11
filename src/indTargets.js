// 指标目标：数据看板、数据分析、目标管理共用同一套目标口径
import { indicators, indVal, farms, farmsOf, period, targets as t0 } from './mock'
import { useList } from './crud'

// 集团明确承诺的目标（来自 2025 年度 ESG 报告），按适用年度生效
const FIX = {
  'E-GHG-005': { lower: true, y: { 2025: 0.85 } },
  'E-GHG-007': { lower: true, y: { 2025: 0.63 } },
  'E-WST-001': { lower: false, y: { 2024: 100, 2025: 100 } },
  'E-WAT-002': { lower: true, y: { 2025: 109 } },
  // 内部管理标准（各年度适用）
  'S-ANI-001': { lower: true, all: 200 },
  'S-QUA-002': { lower: true, all: 20 },
  'S-ANI-007': { lower: true, all: 5.5 },
  'S-ANI-008': { lower: true, all: 0.6 },
  'S-ANI-009': { lower: true, all: 1.6 },
  'S-SAF-002': { lower: true, all: 0.5 }
}
// 年度预算目标：以上年实际为基数下达（能耗与排放总量压降，产出与投入按增长要求）
const BUD = {
  'E-GHG-006': [true, 0.98], 'E-GHG-001': [true, 0.985], 'E-GHG-002': [true, 0.97], 'E-ENE-001': [true, 0.98], 'E-ENE-005': [true, 0.98],
  'E-ENE-002': [true, 0.97], 'E-WAT-001': [true, 0.98], 'S-ANI-003': [false, 1.04], 'G-INV-001': [false, 1.15], 'S-TRN-001': [false, 1.05],
  'E-ENE-003': [false, 1.1], 'E-BIO-001': [false, 1.0]
}
const sig = v => { if (Math.abs(v) < 1000) return v; const p = 10 ** (Math.floor(Math.log10(Math.abs(v))) - 3); return Math.round(v / p) * p }
const centerOf = id => id.startsWith('MD-') ? farms.find(f => f.id === id).centerId : id
// 运营中心碳强度目标 = 2024 年实际 × 0.96（与减排目标 CT-11/12/13 一致）
const centerInt = id => +(period(farmsOf(id), 2024).intensity * 0.96).toFixed(3)

export const hasTarget = code => !!(FIX[code] || BUD[code])
export const lowerBetter = code => FIX[code] ? FIX[code].lower : BUD[code] ? BUD[code][0] : true

export function indTarget(code, orgId = 'G', year = 2025) {
  const f = FIX[code]
  if (f) {
    if (code === 'E-GHG-005' && year === 2025 && orgId !== 'G') return centerInt(centerOf(orgId))
    if (f.all != null) return f.all
    if (f.y[year] == null) return null
    if (orgId === 'G' && year === 2025) { const e = useList('ind-targets', t0).find(t => t.code === code); if (e) return +e.target }
    return f.y[year]
  }
  const b = BUD[code]
  if (b && year > 2022) {
    // 总量类指标：运营中心、集团目标 = 下属牧场目标之和
    if (!orgId.startsWith('MD-')) { const fs = orgId === 'G' ? farms : farmsOf(orgId); let s = 0; for (const f of fs) { const t = indTarget(code, f.id, year); if (t == null) return null; s += t } return +s.toFixed(4) }
    const l = indVal(code, orgId, year - 1); return l == null ? null : sig(l * b[1])
  }
  return null
}
// 达标：满足目标；需关注：偏离 3% 以内；异常：偏离超过 3%
export function judge(code, v, t) {
  if (t == null || v == null) return null
  const lo = lowerBetter(code), g = lo ? (v - t) / t : (t - v) / t
  return g <= 1e-9 ? '达标' : g <= 0.03 ? '需关注' : '异常'
}
export const stCls = s => s === '达标' ? '' : s === '需关注' ? 'warn' : s === '异常' ? 'err' : 'gray'
export const quantInds = () => indicators.filter(i => i.fn)
