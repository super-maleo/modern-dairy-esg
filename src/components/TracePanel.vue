<template>
  <div class="tp" v-if="ind">
    <div class="hd">
      <div>
        <div class="nm">{{ ind.name }} <span class="cd">{{ ind.code }}</span></div>
        <div class="vv"><b>{{ fv(value) }}</b><span>{{ ind.unit }}</span><span class="pill" :class="open ? 'blue' : isMonth && adjAt(org, month) ? 'warn' : ''">{{ open ? '12 月审核中' : isMonth && adjAt(org, month) ? '已调整 v3' : '已锁定' }}</span></div>
      </div>
      <div class="ops">
        <el-select v-model="year" size="small" style="width:120px" @change="month = null"><el-option v-for="y in years" :key="y" :label="y + ' 年'" :value="y" /></el-select>
        <el-button size="small" type="primary" icon="Download" :loading="zipping" @click="exportPack">导出证据包</el-button>
      </div>
    </div>
    <el-descriptions :column="2" size="small" border class="meta">
      <el-descriptions-item label="计算口径">{{ ind.method }}</el-descriptions-item>
      <el-descriptions-item label="数据来源">{{ ind.src }}</el-descriptions-item>
      <el-descriptions-item label="披露映射">{{ ind.map.join('、') }}</el-descriptions-item>
      <el-descriptions-item label="上年同期">{{ fv(lastV) }} {{ ind.unit }}<span v-if="lastV" class="muted">（{{ sg(pct(value, lastV)) }}）</span></el-descriptions-item>
    </el-descriptions>

    <el-breadcrumb separator="›" class="path">
      <el-breadcrumb-item v-for="(p, i) in path" :key="p.id + i"><span :class="{ link: i < path.length - 1 }" @click="i < path.length - 1 && goPath(i)">{{ p.name }}</span></el-breadcrumb-item>
    </el-breadcrumb>

    <el-table v-if="!isMonth" :data="rows" size="small" class="clk" @row-click="down" :row-class-name="({ row }) => row.adj ? 'hl' : ''">
      <el-table-column prop="name" :label="levelName" min-width="120" />
      <el-table-column :label="year + ' 年'" align="right"><template #default="{ row }"><b>{{ fv(row.v) }}</b></template></el-table-column>
      <el-table-column label="上年同期" align="right"><template #default="{ row }">{{ fv(row.l) }}</template></el-table-column>
      <el-table-column label="同比" align="right" width="80"><template #default="{ row }">{{ row.l ? sg(pct(row.v, row.l)) : '-' }}</template></el-table-column>
      <el-table-column label="状态" align="center" width="110"><template #default="{ row }"><span class="pill" :class="row.adj ? 'warn' : ''">{{ row.adj ? '调整单已生效' : rowOpen(row) ? '审核中' : '已锁定' }}</span></template></el-table-column>
      <el-table-column width="60"><template #default><el-icon><ArrowRight /></el-icon></template></el-table-column>
    </el-table>

    <template v-else>
      <el-table v-if="acts.length" :data="acts" size="small" border>
        <el-table-column prop="n" label="活动数据" min-width="140" /><el-table-column label="数量" align="right"><template #default="{ row }">{{ fmt(row.a, 1) }} {{ row.u }}</template></el-table-column>
        <el-table-column prop="f" label="因子 / 方法" min-width="150" /><el-table-column label="结果" align="right"><template #default="{ row }">{{ row.r == null ? '-' : fmt(row.r, 2) }}</template></el-table-column>
      </el-table>
      <div class="sub">原始凭证</div>
      <div v-for="v in vlist" :key="v.id" class="vc">
        <span class="vi" :class="v.fmt">{{ v.fmt }}</span>
        <div class="vb"><div>{{ v.name }}</div><div class="muted">{{ v.id }}，{{ v.sys }}，{{ v.time }}，SHA-256 {{ v.hash }}</div></div>
        <el-button size="small" @click="pv = v">预览</el-button>
      </div>
      <div class="sub">审核记录</div>
      <el-timeline>
        <el-timeline-item v-for="c in proc" :key="c.time + c.action" :timestamp="c.time" :color="/预警|调整/.test(c.action) ? '#e6a23c' : '#43b02a'"><b>{{ c.action }}</b>，{{ c.user }}<div class="muted">{{ c.after }} {{ c.reason }}</div></el-timeline-item>
      </el-timeline>
    </template>
    <el-dialog :model-value="!!pv" @update:model-value="pv = null" :title="pv && pv.name" width="680px" append-to-body><div class="doc" v-html="pv && voucherHtml(pv)"></div></el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import JSZip from 'jszip'
import { indicators, centers, farms, farmsOf, orgName, indVal, sumMonths, fmt, pct, MONTHS, changeLog, vouchers, PRE_ADJ, DEC_ELEC, ADJ_MONTH, F, efY, elecFactor } from '../mock'
import { store } from '../store'
import { audit } from '../crud'
import { downloadText, toCSV, sha256 } from '../utils'
const props = defineProps({ code: String, org: String, year: Number, month: Number })
const ind = computed(() => indicators.find(i => i.code === props.code && i.fn))
const years = [2025, 2024, 2023, 2022]
const home = store.role.orgId
const inScope = id => id === home || home === 'G' || (home.startsWith('OC') && (id.startsWith('MD-') ? farms.find(f => f.id === id).centerId === home : false))
const org = ref(props.org && inScope(props.org) ? props.org : home)
const year = ref(props.year || 2025), month = ref(props.month ?? null)
watch(() => [props.code, props.org, props.year, props.month], () => { org.value = props.org && inScope(props.org) ? props.org : home; year.value = props.year || 2025; month.value = props.month ?? null })
const MS = () => undefined
const val = (o, y, m) => m != null ? ind.value.fn(sumMonths([farms.find(f => f.id === o)['m' + String(y).slice(2)][m]])) : indVal(props.code, o, y, MS(y))
const lastOf = (o, y, m) => y > 2022 ? val(o, y - 1, m) : null
const open = computed(() => year.value === 2025 && (month.value == null || month.value === 11))
const rowOpen = r => year.value === 2025 && (!isFarm.value || r.id === 11)
const isFarm = computed(() => org.value.startsWith('MD-')), isMonth = computed(() => isFarm.value && month.value != null)
const value = computed(() => val(org.value, year.value, month.value)), lastV = computed(() => lastOf(org.value, year.value, month.value))
const fv = v => v == null || isNaN(v) ? '-' : fmt(v, ind.value.prec ?? 0)
const sg = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%'
const ADJ = ['E-GHG-002', 'E-ENE-001', 'E-GHG-006', 'E-GHG-005']
const adjAt = (o, m) => ADJ.includes(props.code) && year.value === 2025 && o === 'MD-F001' && m === ADJ_MONTH
const levelName = computed(() => org.value === 'G' ? '运营中心' : org.value.startsWith('OC') ? '牧场' : '月份')
const rows = computed(() => {
  const y = year.value
  if (org.value === 'G') return centers.map(c => ({ id: c.id, name: c.name, v: val(c.id, y), l: lastOf(c.id, y) }))
  if (org.value.startsWith('OC')) return farmsOf(org.value).map(f => ({ id: f.id, name: f.name, v: val(f.id, y), l: lastOf(f.id, y), adj: adjAt(f.id, ADJ_MONTH) }))
  return (MS(y) || [...Array(12).keys()]).map(i => ({ id: i, name: MONTHS[i], v: val(org.value, y, i), l: lastOf(org.value, y, i), adj: adjAt(org.value, i) }))
})
const path = computed(() => {
  const p = [], o = org.value, f = farms.find(x => x.id === o)
  if (home === 'G') p.push({ id: 'G', name: orgName('G') })
  if (o.startsWith('OC') || f) { const c = o.startsWith('OC') ? o : f.centerId; if (home === 'G' || home === c) p.push({ id: c, name: orgName(c) }) }
  if (f) p.push({ id: f.id, name: f.name })
  if (isMonth.value) p.push({ id: 'm', name: year.value + ' 年' + MONTHS[month.value] })
  return p
})
function goPath(i) { const t = path.value[i]; if (t.id === 'm') return; org.value = t.id; month.value = null }
function down(r) { if (isFarm.value) month.value = r.id; else org.value = r.id }
// 月度明细：活动数据 × 因子
const mrec = computed(() => isMonth.value ? farms.find(f => f.id === org.value)['m' + String(year.value).slice(2)][month.value] : null)
const acts = computed(() => {
  const m = mrec.value, c = props.code, y = year.value
  if (!m) return []
  const A = {
    'E-GHG-002': [['外购电力', m.elec, 'MWh', '电网因子 ' + elecFactor(y), m.s2]],
    'E-ENE-001': [['外购电力', m.elec, 'MWh', '关口电表', null]],
    'E-GHG-004': [['成母牛存栏', m.milking, '头', `${efY('EF-ENT-001', y)} kgCH₄/头·年 × GWP 27`, null], ['后备牛存栏', m.heifer, '头', `${efY('EF-ENT-002', y)} kgCH₄/头·年 × GWP 27`, null], ['肠道发酵 CH₄', null, '', '合计', m.ent]],
    'E-GHG-001': [['柴油', m.diesel, '吨', '3.0959 tCO₂/t', m.dieselE], ['天然气', m.gas, 'm³', '2.162 kgCO₂/m³', m.gasE], ['肠道发酵', m.herd, '头', 'Tier 2', m.ent], ['粪污 CH₄', m.herd, '头', 'Tier 2', m.manCH4], ['粪污 N₂O', m.herd, '头', '1.4 kgN₂O/头·年 × 273', m.manN2O]],
    'E-GHG-003': [['饲料入库（运输周转）', m.silage * 150 + m.alfalfa * 1800 + m.conc * 900, '吨·公里', F['EF-TRN-001'] + ' tCO₂e/t·km', m.trans], ['运营废弃物', m.herd, '头', '处置量 × 系数', m.waste], ['差旅与通勤', m.staff, '人', '里程法', m.travel + m.commute]],
    'E-GHG-005': [['范围一 + 范围二', m.total, 'tCO₂e', '÷ FPCM', null], ['FPCM 产量', m.fpcm, '吨', '奶量 × 乳脂、乳蛋白折算', null]],
    'E-GHG-006': [['范围一', m.s1, 'tCO₂e', '', m.s1], ['范围二', m.s2, 'tCO₂e', '', m.s2]],
    'E-GHG-007': [['肠道 + 粪污 CH₄', m.ch4, 'tCO₂e', '÷ FPCM', null], ['FPCM 产量', m.fpcm, '吨', '', null]],
    'E-ENE-002': [['柴油', m.diesel, '吨', 'SRM 出库单', null]],
    'E-WAT-002': [['新鲜水', m.water, 'm³', '÷ 存栏 ÷ 天数', null], ['期末存栏', m.herd, '头', '', null]],
    'E-WST-001': [['粪污产生量', m.manureGen, '吨', '', null], ['资源化利用量', m.manureUsed, '吨', '', null]]
  }[c]
  return (A || []).map(([n, a, u, f, r]) => ({ n, a, u, f, r }))
})
const VT = c => ({ 'E-GHG-002': ['电费发票', '电表读数', '现场照片'], 'E-ENE-001': ['电费发票', '电表读数'], 'E-ENE-002': ['出库单'], 'E-GHG-001': ['存栏报表', '出库单'], 'E-GHG-003': ['入库汇总', '处置联单'], 'E-GHG-004': ['存栏报表'], 'E-GHG-005': ['存栏报表', '奶台报表'], 'E-GHG-007': ['存栏报表', '奶台报表'], 'E-GHG-006': ['存栏报表', '电费发票'], 'S-ANI-002': ['存栏报表'], 'S-ANI-003': ['奶台报表'], 'S-ANI-001': ['奶台报表'], 'S-QUA-002': ['奶台报表'], 'E-WST-004': ['处置联单'] }[c] || ['系统回执'])
const SYS = { 电费发票: ['财务SAP / 档案系统', 'PDF'], 电表读数: ['EAM', 'JSON'], 现场照片: ['钉钉', 'JPG'], 出库单: ['SRM', 'PDF'], 入库汇总: ['SRM', 'XLSX'], 处置联单: ['环保台账', 'PDF'], 存栏报表: ['牛群管理系统', 'XLSX'], 奶台报表: ['奶台 / LIMS', 'XLSX'], 系统回执: [null, 'JSON'] }
const h32 = (s, seed) => { let h = 2166136261 ^ seed; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0).toString(16).padStart(8, '0') }
const mm = i => String(i + 1).padStart(2, '0')
function vouchersOf(fid, y, i) {
  const f = farms.find(x => x.id === fid)
  const adj = adjAt(fid, i) ? vouchers.map(v => ({ ...v, f, y, i })) : []
  if (adj.length && ['E-GHG-002', 'E-ENE-001'].includes(props.code)) return adj
  const t = i === 11 ? `${y + 1}-01-05 10:21` : `${y}-${mm(i + 1)}-05 10:21`
  return [...adj, ...VT(props.code).filter(ty => !adj.some(v => v.type === ty)).map((ty, k) => { const id = `V-${fid}-${y}${mm(i)}-${k + 1}`; return { id, type: ty, name: `${ty}（${f.name} ${y} 年${MONTHS[i]}）`, sys: SYS[ty][0] || ind.value.src, fmt: SYS[ty][1], hash: h32(id, 1).slice(0, 4) + '…' + h32(id, 7).slice(-4), time: t, f, y, i } })]
}
const vlist = computed(() => isMonth.value ? vouchersOf(org.value, year.value, month.value) : [])
const proc = computed(() => {
  const f = farms.find(x => x.id === org.value), i = month.value, y = year.value
  if (adjAt(org.value, i)) return changeLog
  const d = i === 11 ? `${y + 1}-01` : `${y}-${mm(i + 1)}`, head = centers.find(c => c.id === f.centerId).head
  return [
    { time: `${d}-06 14:32`, user: `${f.manager}（${f.name}）`, action: '填报', after: fv(value.value) + ' ' + ind.value.unit, reason: '' },
    { time: `${d}-06 14:33`, user: '系统校验', action: '校验通过', after: '', reason: '规则 R-010 / R-012' },
    { time: `${d}-08 09:40`, user: `${head}（${f.center}）`, action: '审核通过', after: '', reason: '' },
    ...(y === 2025 && i === 11 ? [{ time: '2026-01-08', user: '周婷（集团ESG部）', action: '待集团复核', after: '', reason: '' }] : [{ time: `${d}-10 10:02`, user: '周婷（集团ESG部）', action: '复核通过并锁定', after: '', reason: `${y}-${mm(i)} 月度数据锁定` }])
  ]
})
const pv = ref(null)
function voucherHtml(v) {
  const f = v.f, i = v.i, m = f['m' + String(v.y).slice(2)][i], mo = `${v.y} 年${MONTHS[i]}`
  const elec = (f.id === 'MD-F001' && v.y === 2025 && i === ADJ_MONTH && ['电费发票', '电表读数'].includes(v.type)) ? PRE_ADJ : m.elec
  const body = {
    电费发票: `<h3>增值税专用发票</h3><table><tr><td>购买方</td><td>现代牧业 ${f.name}</td><td>项目</td><td>电费（${mo}）</td></tr><tr><td>数量</td><td>${fmt(elec * 1000)} kWh</td><td>税率</td><td>13%</td></tr></table>`,
    冲红发票: `<h3>红字增值税专用发票</h3><table><tr><td>购买方</td><td>现代牧业 ${f.name}</td><td>项目</td><td>施工临电电费冲红</td></tr><tr><td>数量</td><td colspan="3">−44,000 kWh（${fmt(PRE_ADJ * 1000)} → ${fmt(DEC_ELEC * 1000)} kWh）</td></tr></table>`,
    电表读数: `<h3>关口电表读数</h3><table><tr><td>表号</td><td>${f.id}-M01</td><td>期间</td><td>${v.y}-${mm(i)}</td></tr><tr><td>用电量</td><td>${fmt(elec * 1000)} kWh</td><td>光伏自用</td><td>${fmt(m.pv * 1000)} kWh</td></tr></table>`,
    现场照片: `<div class="ph">关口电表现场照片<br/>${f.name}，GPS 已校验</div>`,
    出库单: `<h3>SRM 出库单（${mo}）</h3><table><tr><td>0# 柴油</td><td>${fmt(m.diesel, 2)} 吨</td></tr></table>`,
    入库汇总: `<h3>SRM 饲料入库汇总（${mo}）</h3><table><tr><td>玉米青贮</td><td>${fmt(m.silage)} 吨</td></tr><tr><td>苜蓿干草</td><td>${fmt(m.alfalfa)} 吨</td></tr><tr><td>精补料</td><td>${fmt(m.conc)} 吨</td></tr></table>`,
    处置联单: `<h3>废弃物转移联单（${mo}）</h3><table><tr><td>危险废物</td><td>${fmt(m.haz, 2)} 吨</td></tr><tr><td>接收单位</td><td>有资质处置单位</td></tr></table>`,
    存栏报表: `<h3>月末存栏结构（${mo}）</h3><table><tr><td>总存栏</td><td>${fmt(m.herd)}</td><td>成母牛</td><td>${fmt(m.milking)}</td></tr><tr><td>后备牛</td><td>${fmt(m.heifer)}</td><td>统计时点</td><td>月末 24:00</td></tr></table>`,
    奶台报表: `<h3>奶台计量汇总（${mo}）</h3><table><tr><td>生鲜乳</td><td>${fmt(m.milk, 1)} 吨</td><td>乳脂率</td><td>${m.fat.toFixed(2)}%</td></tr><tr><td>乳蛋白率</td><td>${m.prot.toFixed(2)}%</td><td>体细胞</td><td>${fmt(m.scc)} 千个/mL</td></tr></table>`,
    系统回执: `<h3>源系统接口回执</h3><table><tr><td>指标</td><td>${props.code}</td><td>期间</td><td>${v.y}-${mm(i)}</td></tr><tr><td>取值</td><td>${ind.value.fn(sumMonths([m])).toFixed(4)}</td><td>来源</td><td>${ind.value.src}</td></tr></table>`
  }[v.type]
  return `<div class="vd">${body}<p class="vf">${v.id}，${v.sys}，归档 ${v.time}</p></div>`
}
const zipping = ref(false)
async function exportPack() {
  zipping.value = true
  const scope = orgName(org.value) + (isMonth.value ? '_' + year.value + mm(month.value) : '_' + year.value)
  const zip = new JSZip(), root = zip.folder(`证据包_${props.code}_${scope}`), files = []
  const add = async (n, c) => { root.file(n, c); files.push([n, await sha256(c)]) }
  await add('01_指标值.json', JSON.stringify({ 指标: props.code + ' ' + ind.value.name, 组织: orgName(org.value), 期间: isMonth.value ? `${year.value}-${mm(month.value)}` : String(year.value), 值: +(+value.value).toFixed(4), 单位: ind.value.unit, 口径: ind.value.method, 来源: ind.value.src }, null, 2))
  if (!isMonth.value) await add('02_明细.csv', toCSV(rows.value, [['name', levelName.value], [r => (+r.v).toFixed(4), String(year.value)], [r => r.l == null ? '' : (+r.l).toFixed(4), '上年同期']]))
  const fl = isMonth.value ? [[org.value, month.value]] : farmsOf(org.value).flatMap(f => (MS(year.value) || [...Array(12).keys()]).map(i => [f.id, i]))
  for (const [fid, i] of fl) for (const v of vouchersOf(fid, year.value, i)) await add(`03_原始凭证/${v.f.name}/${v.id}_${v.type}.html`, `<!doctype html><meta charset="utf-8"><style>table{border-collapse:collapse;width:100%}td{border:1px solid #ccc;padding:6px}</style>${voucherHtml(v)}`)
  root.file('00_SHA256清单.csv', toCSV(files, [[r => r[0], '文件'], [r => r[1], 'SHA-256']]))
  downloadText(`证据包_${props.code}_${scope}.zip`, await zip.generateAsync({ type: 'blob' }))
  audit('数据导出', `证据包 ${props.code} ${scope}`)
  zipping.value = false
  ElMessage.success(`证据包已导出，共 ${files.length + 1} 个文件`)
}
</script>
<style scoped>
.hd{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.nm{font-size:16px;font-weight:700}.cd{font-size:12px;color:var(--md-sub);font-weight:400;margin-left:6px}
.vv{display:flex;align-items:baseline;gap:8px;margin-top:6px}.vv b{font-size:28px}.vv span{color:var(--md-sub)}
.ops{display:flex;gap:8px}
.meta{margin:14px 0}
.path{margin:6px 0 10px}
.clk :deep(tr){cursor:pointer}.clk :deep(.hl){background:var(--c-fdf6ec)}
.sub{font-weight:700;margin:16px 0 8px}
.vc{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--c-line);border-radius:6px;margin-bottom:6px}
.vi{width:40px;height:40px;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--c-white);background:var(--md-sub);flex:none}
.vi.PDF{background:var(--c-e0574f)}.vi.JPG{background:var(--md-blue)}.vi.XLSX{background:var(--c-2e9b3f)}.vi.JSON{background:var(--c-8a5cd6)}
.vb{flex:1;min-width:0}
.doc :deep(table){border-collapse:collapse;width:100%}.doc :deep(td){border:1px solid var(--c-ddd);padding:8px}
.doc :deep(.ph){height:200px;border-radius:6px;background:var(--c-4a6b35);color:var(--c-white);display:flex;align-items:center;justify-content:center;text-align:center}
.doc :deep(.vf){color:var(--md-sub);font-size:12px;margin-top:12px}
</style>
