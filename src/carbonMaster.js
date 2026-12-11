// 组织碳主数据：核算边界、排放源台账、减排目标与项目（与 mock.js 的月度活动数据同源，排放量均由同一套公式算出）
import { farms, centers, period, F, fmt } from './mock'

// ---------- 核算边界 ----------
export const consolidation = [
  { k: '运营控制权', rec: true, d: '对拥有运营控制权的牧场 100% 计入，无控制权的不计入。ISO 14064-1 与 GHG Protocol 推荐，与集团财务合并口径一致。', n: farms.length },
  { k: '财务控制权', d: '对能主导财务和经营政策的实体 100% 计入。本集团 12 个牧场均为全资或控股，结果与运营控制权一致。', n: farms.length },
  { k: '股权比例', d: '按持股比例计入，适用于合营较多的企业。采用后需把联营饲草公司按 30% 计入范围一、二。', n: farms.length + 1 }
]
export const entities = [
  ...farms.map(f => ({ id: f.id, name: f.name, center: f.center, centerId: f.centerId, type: '全资牧场', share: 100, control: '运营控制', included: true, since: '2021-01-01', note: '' })),
  { id: 'AS-001', name: '赛罕饲草种植有限公司', center: '（联营企业）', centerId: '', type: '联营企业', share: 30, control: '无', included: false, since: '-', note: '运营控制权法下不纳入范围一、二；其向集团供应青贮的运输排放在范围三类别4 中计入' }
]
export const scope12 = [
  { scope: '范围一', cat: '固定/移动燃烧', d: '柴油（TMR车、铲车、备用发电机）、天然气（锅炉、热水）', inc: '纳入' },
  { scope: '范围一', cat: '肠道发酵', d: '成母牛、后备牛肠道发酵 CH₄（IPCC 2019 Tier 2，GWP 取 AR6）', inc: '纳入' },
  { scope: '范围一', cat: '粪污管理', d: '粪污 CH₄、N₂O；沼气回收牧场按削减系数 0.28 扣减', inc: '纳入' },
  { scope: '范围一', cat: '制冷剂逸散', d: '挤奶厅奶罐制冷机组 R404A 补充量；经测算 < 总排放 0.1%，按重要性原则排除并披露', inc: '排除（< 0.1%）' },
  { scope: '范围二', cat: '外购电力', d: '关口电表电量 × 全国电网平均排放因子（基于位置法）；光伏自发自用单独披露，不计排放', inc: '纳入' }
]
export const scope3 = [
  { c: 1, n: '外购商品和服务', rel: '相关', inc: '暂不纳入', basis: '外购饲料按采购量 × CPCD 因子单独测算，供应商实测数据完善后纳入', src: 'SRM 入库单', dept: '采购部' },
  { c: 2, n: '资本品', rel: '相关', inc: '暂不纳入', basis: '牛舍、设备购置，支出法数据口径尚未建立', src: '财务 SAP', dept: '财务部' },
  { c: 3, n: '燃料和能源相关活动', rel: '相关', inc: '暂不纳入', basis: '外购电上游及线损', src: '-', dept: '设备能源部' },
  { c: 4, n: '上游运输和配送', rel: '相关', inc: '纳入', basis: '饲料公路运输，入库量 × 平均运距（青贮 150 km、苜蓿 1,800 km、精补料 900 km）× 公路货运因子', src: 'SRM + 运距表', dept: '采购部' },
  { c: 5, n: '运营中产生的废弃物', rel: '相关', inc: '纳入', basis: '病死牛无害化处理、医疗废弃物及一般固废委外处置', src: '环保台账', dept: '环保部' },
  { c: 6, n: '商务旅行', rel: '相关', inc: '纳入', basis: '差旅平台机票、火车、酒店记录', src: '差旅平台', dept: '人力资源部' },
  { c: 7, n: '员工通勤', rel: '相关', inc: '纳入', basis: '班车里程与员工通勤调查', src: '人力系统', dept: '人力资源部' },
  { c: 8, n: '上游租赁资产', rel: '不相关', inc: '不纳入', basis: '无租入且未计入范围一、二的资产', src: '-', dept: '-' },
  { c: 9, n: '下游运输和配送', rel: '不相关', inc: '不纳入', basis: '原奶由乳品企业奶罐车自提', src: '-', dept: '-' },
  { c: 10, n: '售出产品加工', rel: '不相关', inc: '不纳入', basis: '盘查边界为从摇篮到农场大门', src: '-', dept: '-' },
  { c: 11, n: '售出产品使用', rel: '不相关', inc: '不纳入', basis: '乳制品消费阶段不在边界内', src: '-', dept: '-' },
  { c: 12, n: '售出产品报废处理', rel: '不相关', inc: '不纳入', basis: '同上', src: '-', dept: '-' },
  { c: 13, n: '下游租赁资产', rel: '不相关', inc: '不纳入', basis: '无对外出租资产', src: '-', dept: '-' },
  { c: 14, n: '特许经营', rel: '不相关', inc: '不纳入', basis: '无特许经营', src: '-', dept: '-' },
  { c: 15, n: '投资', rel: '相关', inc: '暂不纳入', basis: '联营饲草公司按 30% 持股，排放低于重要性阈值', src: '联营企业报送', dept: '投资管理部' }
]
export const boundaryVersions = [
  { v: 'V2025.2', d: '2025-12-26', note: '年度复核：2026 年组织边界与排放源沿用，生成 2026 年月度碳活动数据填报任务', by: '周婷', status: '已发布' },
  { v: 'V2025.1', d: '2025-01-08', note: '12 个牧场全部纳入；范围三纳入类别4、5、6、7；电网因子切换至 v2025', by: '周婷', status: '已归档' },
  { v: 'V2024.1', d: '2024-01-10', note: '新增五河牧场（2023 年底投产）', by: '周婷', status: '已归档' }
]

// ---------- 排放源台账（每个牧场按同一模板生成，2025 年排放量与“活动数据与核算”一致） ----------
const T = [
  { k: 'S1-01', scope: '范围一', cat: '移动燃烧', name: '柴油（TMR车、铲车、备用发电机）', gas: 'CO₂', unit: '吨', fc: 'EF-FUE-001', method: '消耗量 × EF', collect: 'SRM 出库单（月度）', e: y => y.dieselE },
  { k: 'S1-02', scope: '范围一', cat: '固定燃烧', name: '天然气（锅炉、热水）', gas: 'CO₂', unit: 'm³', fc: 'EF-FUE-002', method: '消耗量 × EF ÷ 1000', collect: 'EAM 燃气表（月度）', e: y => y.gasE },
  { k: 'S1-03', scope: '范围一', cat: '肠道发酵', name: '成母牛肠道发酵', gas: 'CH₄', unit: '头（月均）', fc: 'EF-ENT-001', method: `头数 × ${F['EF-ENT-001']} ÷ 1000 × GWP 27`, collect: '牛群系统（月度存栏）', e: y => y.ent * (y.milkingAvg * F['EF-ENT-001']) / (y.milkingAvg * F['EF-ENT-001'] + (y.herdAvg - y.milkingAvg) * F['EF-ENT-002']) },
  { k: 'S1-04', scope: '范围一', cat: '肠道发酵', name: '后备牛肠道发酵', gas: 'CH₄', unit: '头（月均）', fc: 'EF-ENT-002', method: `头数 × ${F['EF-ENT-002']} ÷ 1000 × GWP 27`, collect: '牛群系统（月度存栏）', e: y => y.ent * ((y.herdAvg - y.milkingAvg) * F['EF-ENT-002']) / (y.milkingAvg * F['EF-ENT-001'] + (y.herdAvg - y.milkingAvg) * F['EF-ENT-002']) },
  { k: 'S1-05', scope: '范围一', cat: '粪污管理', name: '粪污管理 CH₄', gas: 'CH₄', unit: '头（月均）', fc: 'EF-MAN-001', method: `头数 × ${F['EF-MAN-001']} ÷ 1000 × GWP 27`, methodBio: `头数 × ${F['EF-MAN-001']} × (1 − 0.28) ÷ 1000 × GWP 27（沼气回收）`, collect: '牛群系统（月度存栏）', e: y => y.manCH4 },
  { k: 'S1-06', scope: '范围一', cat: '粪污管理', name: '粪污管理 N₂O', gas: 'N₂O', unit: '头（月均）', fc: 'EF-MAN-002', method: '头数 × 1.4 ÷ 1000 × GWP 273', collect: '牛群系统（月度存栏）', e: y => y.manN2O },
  { k: 'S2-01', scope: '范围二', cat: '外购电力', name: '外购电力（关口表）', gas: 'CO₂', unit: 'MWh', fc: 'EF-ELE-001', method: '电量 × 电网因子（基于位置）', collect: 'EAM 电表 + 电费结算单', e: y => y.s2 },
  { k: 'S2-02', scope: '范围二', cat: '可再生电力（披露项）', name: '光伏自发自用电量', gas: '-', unit: 'MWh', fc: '-', method: '零排放，单独披露，不计入范围二', collect: 'EAM 逆变器', pv: true, e: () => 0 },
  { k: 'S3-01', scope: '范围三', cat: '类别4 上游运输', name: '饲料公路运输', gas: 'CO₂e', unit: '吨·公里', fc: 'EF-TRN-001', method: '入库量 × 运距 × EF', collect: 'SRM 入库单 × 运距表', e: y => y.trans },
  { k: 'S3-02', scope: '范围三', cat: '类别5 运营废弃物', name: '病死牛无害化处理及固废委外处置', gas: 'CO₂e', unit: '吨', fc: '-', method: '处置量 × 处置方式排放系数', collect: '环保台账', e: y => y.waste },
  { k: 'S3-03', scope: '范围三', cat: '类别6 商务差旅', name: '员工差旅（机票、火车、住宿）', gas: 'CO₂e', unit: '人·公里', fc: '-', method: '差旅里程 × 交通方式因子', collect: '差旅平台', e: y => y.travel },
  { k: 'S3-04', scope: '范围三', cat: '类别7 员工通勤', name: '班车及员工通勤', gas: 'CO₂e', unit: '公里', fc: '-', method: '班车油耗 + 通勤调查推算', collect: '人力系统', e: y => y.commute }
]
export const sourceSeed = farms.flatMap(f => {
  const y = period([f], 2025)
  return T.filter(t => !t.pv || f.pv).map(t => ({
    id: `${f.id}-${t.k}`, farmId: f.id, farm: f.name, centerId: f.centerId, scope: t.scope, cat: t.cat, name: t.name, gas: t.gas, unit: t.unit, fc: t.fc,
    method: t.k === 'S1-05' && f.biogas ? t.methodBio : t.method, collect: t.collect, owner: f.manager, status: '启用', e25: +t.e(y).toFixed(1), from: '模板'
  }))
}).concat([{ id: 'MD-F001-S1-07', farmId: 'MD-F001', farm: '和林牧场', centerId: 'OC01', scope: '范围一', cat: '制冷剂逸散', name: '奶罐制冷机组 R404A 补充', gas: 'HFCs', unit: 'kg', fc: '-', method: '补充量 × GWP ÷ 1000', collect: '设备维保记录', owner: '张建国', status: '待确认', e25: 0, from: '行业模板识别', note: '2025 年补充 6 kg，约 23.6 tCO₂e，占牧场排放 < 0.1%，建议按重要性排除' }])

// ---------- 减排目标 ----------
export const BASE_YEAR = 2021, BASE_INT = 0.91
const cBase = c => period(farms.filter(f => f.centerId === c.id), 2024).intensity
export const targetSeed = [
  { id: 'CT-01', org: '现代牧业（集团）', orgId: 'G', kind: '强度', scopeTxt: '范围一+二', base: BASE_INT, baseYear: 2021, year: 2025, value: 0.85, cut: 7, unit: 'kgCO₂e/kg FPCM', method: '较基准年下降', status: '已发布' },
  { id: 'CT-02', org: '现代牧业（集团）', orgId: 'G', kind: '强度', scopeTxt: '范围一+二', base: BASE_INT, baseYear: 2021, year: 2030, value: 0.77, cut: 15, unit: 'kgCO₂e/kg FPCM', method: '较基准年下降', status: '已发布' },
  { id: 'CT-03', org: '现代牧业（集团）', orgId: 'G', kind: '甲烷强度', scopeTxt: '肠道发酵 + 粪污 CH₄', base: 0.67, baseYear: 2021, year: 2030, value: 0.58, cut: 13, unit: 'kgCO₂e/kg FPCM', method: '较基准年下降', status: '已发布' },
  ...centers.map((c, i) => { const b = cBase(c); return { id: 'CT-1' + (i + 1), org: c.name, orgId: c.id, kind: '强度', scopeTxt: '范围一+二', base: +b.toFixed(3), baseYear: 2024, year: 2025, value: +(b * 0.96).toFixed(3), cut: 4, unit: 'kgCO₂e/kg FPCM', method: '集团目标分解', status: '已发布' } })
]
export const actualCh4 = (orgId, year) => {
  const l = !orgId || orgId === 'G' ? farms : orgId.startsWith('OC') ? farms.filter(f => f.centerId === orgId) : farms.filter(f => f.id === orgId)
  return year <= 2025 && year >= 2022 ? period(l, year).ch4Int : null
}
export const actualIntensity = (orgId, year) => {
  const l = !orgId || orgId === 'G' ? farms : orgId.startsWith('OC') ? farms.filter(f => f.centerId === orgId) : farms.filter(f => f.id === orgId)
  return year <= 2025 && year >= 2022 ? period(l, year).intensity : null
}

// ---------- 减排项目 ----------
export const bioCut = f => f.y25.herdAvg * F['EF-MAN-001'] / 1000 * F['GWP-CH4'] * F['EF-MAN-003']
export const projTypes = ['甲烷回收', '可再生能源', '节能改造', '燃料替代', '饲料与营养优化']
// 测算模型：按类型给出参数与年减排量公式（与核算口径一致）
export const models = {
  '甲烷回收': { p: '覆盖存栏（头）', calc: v => v * F['EF-MAN-001'] / 1000 * F['GWP-CH4'] * F['EF-MAN-003'], d: `存栏 × ${F['EF-MAN-001']} kgCH₄ × 削减系数 0.28 × GWP 27 ÷ 1000` },
  '可再生能源': { p: '年自用电量（MWh）', calc: v => v * F['EF-ELE-001'], d: '自用电量 × 电网因子 0.5366' },
  '节能改造': { p: '年节电量（MWh）', calc: v => v * F['EF-ELE-001'], d: '节电量 × 电网因子 0.5366' },
  '燃料替代': { p: '年替代柴油（吨）', calc: v => v * (F['EF-FUE-001'] - 0) - v * 4.3 * F['EF-ELE-001'], d: '替代柴油 × 3.0959 − 新增用电（每吨柴油约 4.3 MWh）× 0.5366' },
  '饲料与营养优化': { p: '覆盖成母牛（头）', calc: v => v * F['EF-ENT-001'] * 0.2 / 1000 * F['GWP-CH4'], d: `成母牛 × ${F['EF-ENT-001']} kgCH₄ × 削减 20% × GWP 27 ÷ 1000` }
}
const pvSum = f => f.y25.pv
export const projectSeed = [
  ...farms.filter(f => f.biogas).map((f, i) => ({ id: 'RP-' + String(i + 1).padStart(3, '0'), name: f.name + '粪污厌氧发酵沼气回收', farmId: f.id, farm: f.name, centerId: f.centerId, type: '甲烷回收', status: '已投运', param: Math.round(f.y25.herdAvg), e: +bioCut(f).toFixed(1), invest: Math.round(f.y25.herdAvg * 0.042), opex: -Math.round(f.y25.herdAvg * 0.0021), life: 15, start: '2022-06-30', owner: f.manager, src: '粪污管理 CH₄', files: ['沼气工程竣工验收报告.pdf'], note: '' })),
  ...farms.filter(f => f.pv).map((f, i) => ({ id: 'RP-1' + String(i + 1).padStart(2, '0'), name: f.name + '屋顶分布式光伏', farmId: f.id, farm: f.name, centerId: f.centerId, type: '可再生能源', status: '已投运', param: Math.round(pvSum(f)), e: +(pvSum(f) * F['EF-ELE-001']).toFixed(1), invest: Math.round(pvSum(f) * 0.38), opex: -Math.round(pvSum(f) * 0.055), life: 25, start: '2023-09-30', owner: f.manager, src: '外购电力', files: ['光伏并网验收单.pdf'], note: '' })),
  { id: 'RP-201', name: '察北牧场饲料添加剂降低肠道甲烷试点', farmId: 'MD-F003', farm: '察北牧场', centerId: 'OC01', type: '饲料与营养优化', status: '立项审批中', param: 2000, e: +(2000 * F['EF-ENT-001'] * 0.2 / 1000 * F['GWP-CH4']).toFixed(1), invest: 30, opex: 96, life: 1, start: '2026-06-30', owner: '王海涛', src: '成母牛肠道发酵', files: ['试点方案.docx'], note: '先在 2,000 头成母牛中试点 12 个月，跟踪单产与乳成分' },
  { id: 'RP-202', name: '塞北牧场 TMR 车与铲车电动化（一期）', farmId: 'MD-F002', farm: '塞北牧场', centerId: 'OC01', type: '燃料替代', status: '实施中', param: 120, e: +(120 * F['EF-FUE-001'] - 120 * 4.3 * F['EF-ELE-001']).toFixed(1), invest: 260, opex: -38, life: 8, start: '2026-09-30', owner: '李晓峰', src: '柴油（TMR车、铲车、备用发电机）', files: [], note: '' }
]
export const unitCost = p => p.e ? ((p.invest / (p.life || 1) + p.opex) * 10000 / p.e) : 0
export const payback = p => p.opex < 0 ? p.invest / -p.opex : null
export { fmt }
