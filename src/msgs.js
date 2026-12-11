import { store, statusOf, isSubmitted } from './store'
import { farms } from './mock'
export function messages() {
  const st = farms.map(f => statusOf(f.id))
  const names = (list) => list.map(s => s.name.replace('牧场', '')).join('、')
  const pend = st.filter(s => s.idx === 0), pendC = pend.filter(s => s.centerId === 'OC01'), rev = st.filter(s => s.idx === 2)
  const farmDone = ['T2025-12', 'C2025-12'].every(t => isSubmitted(t, 'MD-F001'))
  const all = [
  { show: pend.length > 0, t: `【催报】2025年12月月报 01-10 截止，${names(pend)}牧场尚未提交`, d: '已通过站内信、钉钉、OA 待办提醒填报人', time: '09:30', i: 'Bell', c: '#e6a23c', ch: ['站内', '钉钉', 'OA'], r: false, to: ['group'] },
  { show: pendC.length > 0, t: `【催报】2025年12月月报 01-10 截止，${names(pendC)}牧场尚未提交`, d: `蒙北运营中心辖区 4 个牧场中 ${4 - pendC.length} 个已提交`, time: '09:30', i: 'Bell', c: '#e6a23c', ch: ['站内', '钉钉', 'OA'], r: false, to: ['center'] },
  { t: farmDone ? '【已提交】2025年12月 ESG月报与碳活动数据（和林牧场）' : '【待填报】2025年12月 ESG月报与碳活动数据（和林牧场）', d: farmDone ? '已流转至运营中心审核（刘敏）' : '截止 2026-01-10，剩余 2 天', time: '09:30', i: 'EditPen', c: '#43b02a', ch: ['站内', '钉钉', 'OA'], r: false, to: ['farm'] },
  { t: '【待审批】塞北牧场 2025年12月 ESG月报与碳活动数据', d: '提交人：李晓峰 · 当前节点：运营中心审核', time: st[1].submitted.slice(5, 10), i: 'Stamp', c: '#2f7fd8', ch: ['站内', '钉钉', 'OA'], r: false, to: ['center'] },
  { show: rev.length > 0, t: `【待复核】${names(rev)}牧场 2025年12月数据已通过运营中心审核`, d: '当前节点：集团复核', time: '01-07', i: 'Stamp', c: '#2f7fd8', ch: ['站内', '钉钉', 'OA'], r: false, to: ['group'] },
  { t: '【鉴证】E-GHG-002 证据包已被鉴证机构调阅', d: '陈审（只读）· 2026-01-06 10:00 · 已记入审计日志', time: '01-06', i: 'View', c: '#909399', ch: ['站内'], r: true, to: ['group'] },
  { t: '【鉴证授权】已开通集团 2025 年度数据只读查阅权限', d: '授权期 2025-12-15 至 2026-03-31，可查阅台账、血缘、证据包与报告', time: '12-15', i: 'Key', c: '#909399', ch: ['站内'], r: true, to: ['assure'] },
  { t: '【调整单】ADJ-2025-0012 已生效：和林牧场 2025年11月外购电力冲减 44 MWh', d: '范围二重算 −23.6 tCO₂e，发布版本升至 v3', time: '12-24', i: 'Edit', c: '#e6a23c', ch: ['站内', '钉钉'], r: true, to: ['group', 'center', 'farm', 'assure'] },
  { t: '【系统】排放因子库更新：全国电网平均排放因子 2025 年起采用 v2025（0.5366）', d: '新期间自动采用新因子，已锁定期间不受影响', time: '2025-01-05', i: 'InfoFilled', c: '#909399', ch: ['站内'], r: true, to: ['group', 'center', 'farm', 'assure'] }
]
  return all.filter(m => m.to.includes(store.role.key) && m.show !== false)
}
export const unread = () => messages().filter(m => !m.r).length
