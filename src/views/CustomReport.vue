<template>
  <div class="page">
    <div class="card tabs-card"><el-tabs v-model="tab"><el-tab-pane label="报表分析" name="r" /><el-tab-pane label="可视化分析" name="v" /></el-tabs></div>

    <template v-if="tab === 'r'">
      <div class="card">
        <div class="flex"><el-button type="primary" icon="Upload" @click="exp">导出</el-button><el-button type="primary" icon="Star" @click="saveRpt">保存为常用报表</el-button>
          <el-select v-if="saved.length" :model-value="''" placeholder="常用报表" style="width:200px;margin-left:12px" @change="loadRpt"><el-option v-for="r in saved" :key="r.n" :label="r.n" :value="r.n" /></el-select></div>
        <el-form :inline="true" class="flt" style="margin-top:14px">
          <el-form-item label="年份"><el-select v-model="f.year" style="width:120px"><el-option v-for="y in YRS" :key="y" :label="y + ' 年'" :value="y" /></el-select></el-form-item>
          <el-form-item label="指标"><el-select v-model="f.codes" multiple collapse-tags collapse-tags-tooltip filterable clearable placeholder="请选择指标" style="width:320px">
            <el-option v-for="i in quant" :key="i.code" :value="i.code" :label="i.name"><span>{{ i.name }}</span><span class="opt-u">{{ i.unit }}</span></el-option></el-select></el-form-item>
          <el-form-item label="组织"><el-radio-group v-model="f.lvl"><el-radio-button v-for="l in levels" :key="l.k" :value="l.k">{{ l.n }}</el-radio-button></el-radio-group></el-form-item>
          <el-form-item><el-button type="primary" icon="Search" @click="q = { ...f, codes: [...f.codes] }">查询</el-button><el-button type="info" icon="Refresh" @click="reset">重置</el-button></el-form-item>
        </el-form>
        <el-table :data="pageRows" border>
          <el-table-column prop="name" label="指标" min-width="200" />
          <el-table-column prop="unit" label="单位" width="130" />
          <el-table-column prop="org" label="组织" width="140" />
          <el-table-column v-for="(y, k) in cols" :key="y" :label="y + '年'" align="right" min-width="110">
            <template #default="{ row }"><span v-if="row.v[k] != null" class="link" @click="$trace(row.code, { org: row.oid, year: y })">{{ fv(row, row.v[k]) }}</span><span v-else>-</span></template>
          </el-table-column>
          <el-table-column label="同比" align="right" width="90"><template #default="{ row }">{{ row.yoy == null ? '-' : sg(row.yoy) }}</template></el-table-column>
          <el-table-column :label="q.year + '目标'" align="right" min-width="110"><template #default="{ row }">{{ row.t == null ? '-' : fv(row, row.t) }}</template></el-table-column>
          <el-table-column label="目标差距" align="right" min-width="110"><template #default="{ row }"><span v-if="row.st" class="pill" :class="stCls(row.st)">{{ row.st === '达标' ? '已达成' : gapTxt(row, row.v[2], row.t) }}</span><span v-else>-</span></template></el-table-column>
        </el-table>
        <div class="pg"><span>总数（{{ rows.length }} 条）</span><el-pagination v-model:current-page="pg" :page-size="20" layout="prev, pager, next" :total="rows.length" /></div>
      </div>
    </template>

    <template v-else>
      <div class="card">
        <el-form label-width="80px" class="vf">
          <el-form-item label="对比指标"><el-select v-model="v.codes" multiple :multiple-limit="4" filterable style="width:560px">
            <el-option v-for="i in quant" :key="i.code" :value="i.code" :label="i.name"><span>{{ i.name }}</span><span class="opt-u">{{ i.unit }}</span></el-option></el-select></el-form-item>
          <el-form-item label="年度"><el-select v-model="v.year" style="width:160px"><el-option v-for="y in YRS" :key="y" :label="String(y)" :value="y" /></el-select></el-form-item>
          <el-form-item label="对比层级"><el-radio-group v-model="v.lvl" @change="v.units = unitsOf(v.lvl).map(u => u.id)"><el-radio-button v-for="l in vLevels" :key="l.k" :value="l.k">{{ l.n }}</el-radio-button></el-radio-group>
            <el-select v-model="v.units" multiple :multiple-limit="12" collapse-tags collapse-tags-tooltip :max-collapse-tags="6" style="width:460px;margin-left:10px"><el-option v-for="u in unitsOf(v.lvl)" :key="u.id" :label="u.name" :value="u.id" /></el-select><span class="lim">最多 12 个</span></el-form-item>
          <el-form-item><el-checkbox v-model="v.tgt">显示目标值</el-checkbox></el-form-item>
        </el-form>
      </div>
      <div class="card">
        <div class="vh"><span class="muted">{{ v.codes.length }} 个指标 · {{ v.units.length }} 个{{ v.lvl === 'c' ? '运营中心' : '牧场' }}</span>
          <el-radio-group v-model="v.type" size="small"><el-radio-button value="bar">柱状图</el-radio-button><el-radio-button value="line">折线图</el-radio-button><el-radio-button value="pie">饼图</el-radio-button><el-radio-button value="table">表格</el-radio-button></el-radio-group></div>
        <el-empty v-if="!v.codes.length || !v.units.length" description="请选择对比指标和对比单位" />
        <template v-else>
          <div v-for="c in v.codes" :key="c" class="vc">
            <div class="vt">{{ ind(c).name }}</div>
            <div class="vs">{{ v.type === 'line' ? trendYears[0] + '—' + v.year + ' 年' : v.year + ' 年' }}<template v-if="v.type === 'pie' && additive(c)"> · 占所选单位合计</template> · {{ ind(c).unit }}<span v-if="v.tgt && v.type === 'bar' && vRows(c).some(r => r.t != null)" class="tl">━ 目标</span></div>
            <el-table v-if="v.type === 'table'" :data="vRows(c)" border size="small" style="margin-top:10px">
              <el-table-column prop="name" label="单位" /><el-table-column :label="v.year + '年'" align="right"><template #default="{ row }"><span class="link" @click="$trace(c, { org: row.id, year: v.year })">{{ fv(ind(c), row.v) }}</span></template></el-table-column>
              <el-table-column label="同比" align="right"><template #default="{ row }">{{ row.yoy == null ? '-' : sg(row.yoy) }}</template></el-table-column>
              <el-table-column label="目标" align="right"><template #default="{ row }">{{ row.t == null ? '-' : fv(ind(c), row.t) }}</template></el-table-column>
              <el-table-column label="差距" align="right"><template #default="{ row }"><span v-if="row.st" class="pill" :class="stCls(row.st)">{{ row.st === '达标' ? '已达成' : gapTxt(ind(c), row.v, row.t) }}</span><span v-else>-</span></template></el-table-column>
            </el-table>
            <Chart v-else :option="opt(c)" height="300px" @chart-click="p => clickChart(c, p)" />
          </div>
        </template>
      </div>
    </template>
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import * as XLSX from 'xlsx'
import Chart from '../components/Chart.vue'
import { indicators, centers, fmt, farmsOf, orgName, indVal } from '../mock'
import { indTarget, judge, stCls } from '../indTargets'
import { store } from '../store'
import { openTrace } from '../trace'
import { ElMessage, ElMessageBox } from 'element-plus'
import { audit } from '../crud'
const root = store.role.orgId
const YRS = [2025, 2024, 2023, 2022]
const tab = ref('r')
const quant = indicators.filter(i => i.fn)
const ind = c => indicators.find(x => x.code === c)
const dp = (i, x) => (i.prec ?? 0) || (Math.abs(x) < 10 ? 2 : 0)
const fv = (i, x) => x == null || isNaN(x) ? '-' : fmt(x, dp(i, x))
const sg = x => (x > 0 ? '+' : '') + x.toFixed(2) + '%'
const yoyOf = (code, o, y) => { if (y <= 2022) return null; const a = indVal(code, o, y), b = indVal(code, o, y - 1); return b ? (a / b - 1) * 100 : null }
const gapTxt = (i, x, t) => { const g = x - t; return (g > 0 ? '+' : '') + fmt(g, i.prec ?? (Math.abs(t) < 10 ? 3 : 0)) }
// 组织层级（按账号数据权限）
const centerList = root === 'G' ? centers : root.startsWith('OC') ? centers.filter(c => c.id === root) : []
const farmList = farmsOf(root)
const levels = [...(root === 'G' ? [{ k: 'g', n: '集团' }] : []), ...(centerList.length ? [{ k: 'c', n: '运营中心' }] : []), { k: 'f', n: '牧场' }]
const unitsOf = l => l === 'g' ? [{ id: 'G', name: orgName('G') }] : l === 'c' ? centerList.map(c => ({ id: c.id, name: c.name })) : farmList.map(f => ({ id: f.id, name: f.name }))
// 报表分析
const f = ref({ year: 2025, codes: [], lvl: levels[0].k })
const q = ref({ ...f.value }), pg = ref(1)
const SK = 'md-esg-rpt-' + store.role.key
const saved = ref(JSON.parse(localStorage.getItem(SK) || '[]'))
async function saveRpt() {
  if (!f.value.codes.length) return ElMessage.warning('请先选择指标')
  const r = await ElMessageBox.prompt('报表名称', '保存为常用报表', { inputValue: `${f.value.year} 年 ${levels.find(l => l.k === f.value.lvl).n}指标对比`, inputValidator: x => !!(x && x.trim()) || '请输入名称' }).catch(() => null)
  if (!r) return
  const n = r.value.trim(); saved.value = [...saved.value.filter(x => x.n !== n), { n, f: { ...f.value, codes: [...f.value.codes] } }]
  localStorage.setItem(SK, JSON.stringify(saved.value)); audit('配置变更', '常用报表 ' + n); ElMessage.success('已保存')
}
function loadRpt(n) { const r = saved.value.find(x => x.n === n); if (!r) return; f.value = { ...r.f, codes: [...r.f.codes] }; q.value = { ...f.value, codes: [...f.value.codes] } }
function reset() { f.value = { year: 2025, codes: [], lvl: levels[0].k }; q.value = { ...f.value } }
const cols = computed(() => [q.value.year - 2, q.value.year - 1, q.value.year])
const rows = computed(() => {
  const list = q.value.codes.length ? quant.filter(i => q.value.codes.includes(i.code)) : quant, us = unitsOf(q.value.lvl), y = q.value.year
  return list.flatMap(i => us.map(u => {
    const v = cols.value.map(c => c >= 2022 ? indVal(i.code, u.id, c) : null), t = indTarget(i.code, u.id, y)
    return { ...i, oid: u.id, org: u.name, v, yoy: yoyOf(i.code, u.id, y), t, st: judge(i.code, v[2], t) }
  }))
})
watch(q, () => { pg.value = 1 })
const pageRows = computed(() => rows.value.slice((pg.value - 1) * 20, pg.value * 20))
function exp() {
  const y = q.value.year
  const aoa = [['指标', '单位', '组织', ...cols.value.map(c => c + '年'), '同比%', y + '目标', '目标差距'], ...rows.value.map(r => [r.name, r.unit, r.org, ...r.v.map(x => x == null ? '' : +(+x).toFixed(4)), r.yoy == null ? '' : +r.yoy.toFixed(2), r.t ?? '', r.st ? (r.st === '达标' ? '已达成' : gapTxt(r, r.v[2], r.t)) : ''])]
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), '报表分析'); XLSX.writeFile(wb, `数据分析_${orgName(root)}_${y}.xlsx`)
}
// 可视化分析
const vLevels = levels.filter(l => l.k !== 'g')
const v = ref({ codes: ['E-GHG-006', 'E-GHG-005', 'E-ENE-001', 'E-WAT-001'], year: 2025, lvl: vLevels[0].k, units: unitsOf(vLevels[0].k).map(u => u.id), tgt: true, type: 'bar' })
const uName = id => unitsOf(v.value.lvl).find(u => u.id === id)?.name || orgName(id)
const vRows = c => v.value.units.map(id => { const x = indVal(c, id, v.value.year), t = indTarget(c, id, v.value.year); return { id, name: uName(id), v: x, yoy: yoyOf(c, id, v.value.year), t, st: judge(c, x, t) } })
const additive = c => !/[/%]|千/.test(ind(c).unit)
const trendYears = computed(() => [v.value.year - 2, v.value.year - 1, v.value.year].filter(y => y >= 2022))
const PAL = ['#43b02a', '#2f7fd8', '#e6a23c', '#3aa6a0', '#8a96a8', '#9ccc65', '#6f9bd8', '#d9935b', '#2f7d1c', '#5b7fa6', '#b8c94a', '#a0a7b4']
const r4 = x => +(+x).toFixed(4)
function opt(c) {
  const i = ind(c), rs = vRows(c), nf = x => fmt(x, dp(i, x))
  const type = v.value.type === 'pie' && !additive(c) ? 'bar' : v.value.type
  if (type === 'line') {
    const ys = trendYears.value
    return { tooltip: { trigger: 'axis', valueFormatter: nf }, grid: { left: 70, right: 110, top: 30, bottom: 30 }, xAxis: { type: 'category', data: ys.map(String), boundaryGap: false }, yAxis: { type: 'value', name: i.unit, scale: true },
      series: rs.map((r, k) => ({ name: r.name, type: 'line', symbol: 'emptyCircle', data: ys.map(y => r4(indVal(c, r.id, y))), itemStyle: { color: PAL[k % PAL.length] }, endLabel: { show: true, formatter: '{a}' } })) }
  }
  if (type === 'pie') {
    return { tooltip: { trigger: 'item', formatter: p => `${p.name}<br/>${nf(p.value)} ${i.unit}（${p.percent}%）` }, legend: { type: 'scroll', right: 10, top: 'middle', orient: 'vertical' },
      series: [{ type: 'pie', radius: ['38%', '68%'], center: ['40%', '50%'], data: rs.map((r, k) => ({ name: r.name, value: r4(r.v), itemStyle: { color: PAL[k % PAL.length] } })), label: { formatter: '{b}\n{d}%' } }] }
  }
  const avg = rs.reduce((s, r) => s + r.v, 0) / (rs.length || 1)
  return { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: nf }, grid: { left: 70, right: 100, top: 30, bottom: 40 }, xAxis: { type: 'category', data: rs.map(r => r.name), axisLabel: { interval: 0, rotate: rs.length > 8 ? 30 : 0 } }, yAxis: { type: 'value', name: i.unit, scale: !additive(c) },
    series: [{ name: v.value.year + '年', type: 'bar', barMaxWidth: 46, data: rs.map((r, k) => ({ value: r4(r.v), itemStyle: { color: PAL[k % PAL.length] } })), label: { show: true, position: 'top', formatter: p => nf(p.value) },
      markLine: { symbol: 'none', silent: true, lineStyle: { type: 'dashed', color: '#999' }, label: { formatter: '平均 ' + nf(avg), position: 'end' }, data: [{ yAxis: r4(avg) }] } },
    ...(v.value.tgt && rs.some(r => r.t != null) ? [{ name: '目标', type: 'scatter', symbol: 'rect', symbolSize: [44, 3], itemStyle: { color: '#e6a23c' }, z: 5, data: rs.map(r => r.t == null ? null : r4(r.t)) }] : [])] }
}
function clickChart(c, p) { const r = vRows(c).find(x => x.name === p.name || x.name === p.seriesName); if (r) openTrace(c, { org: r.id, year: v.value.type === 'line' && p.name ? +p.name || v.value.year : v.value.year }) }
</script>
<style scoped>
.tabs-card{padding:4px 16px 0;margin-bottom:12px}.tabs-card :deep(.el-tabs__header){margin:0}
.flt :deep(.el-form-item){margin-bottom:12px;margin-right:18px}
.opt-u{float:right;color:var(--md-sub);font-size:12px;margin-left:16px}
.pg{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:var(--md-sub);font-size:13px}
.vf :deep(.el-form-item){margin-bottom:14px}.lim{color:var(--md-sub);font-size:12px;margin-left:10px}
.vh{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.vc{border:1px solid var(--c-line);border-radius:6px;padding:14px 16px;margin-bottom:12px}
.vt{font-weight:700;font-size:15px}.vs{color:var(--md-sub);font-size:12px;margin-top:4px}.tl{color:var(--c-warn, #e6a23c);margin-left:10px}
.card + .card{margin-top:12px}
</style>
