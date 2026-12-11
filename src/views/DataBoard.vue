<template>
  <div class="page"><div class="card">
    <div class="bar-top">
      <el-tabs v-model="tab" class="tb"><el-tab-pane label="我的看板" name="my" /><el-tab-pane label="双碳与资源目标" name="goal" /><el-tab-pane label="环境 E" name="E" /><el-tab-pane label="社会 S" name="S" /><el-tab-pane label="管治 G" name="G" /></el-tabs>
      <div class="flex"><span class="muted">年份</span><el-select v-model="year" style="width:110px"><el-option v-for="y in [2025, 2024, 2023, 2022]" :key="y" :label="y + ' 年'" :value="y" /></el-select><el-button type="primary" icon="Upload" @click="exp">导出</el-button></div>
    </div>

    <div class="kgrid">
      <div class="kc" v-for="k in kpis" :key="k.code" @click="$trace(k.code, { org, year })">
        <div class="kt"><span>{{ k.name }}</span><el-tooltip :content="k.method" placement="top"><el-icon class="q" @click.stop><QuestionFilled /></el-icon></el-tooltip></div>
        <div class="kv">{{ fv(k, k.v) }}<small>{{ k.unit }}</small></div>
        <div class="km"><span>同期 <b>{{ k.l == null ? '-' : fv(k, k.l) }}</b> {{ k.unit }}</span><span v-if="k.t != null">目标 {{ fv(k, k.t) }}</span></div>
        <div class="kp"><span v-if="k.y != null" class="pill" :class="k.better ? '' : 'err'">同比 {{ k.y > 0 ? '+' : '' }}{{ k.y.toFixed(2) }}%</span><span v-if="k.st" class="pill" :class="stCls(k.st)">{{ k.st }}</span></div>
      </div>
    </div>

    <div class="grid g2" style="margin-top:14px">
      <div class="panel"><div class="card-title"><h3>指标状态分布</h3><div class="lg"><span><i style="background:#43b02a"></i>达标</span><span><i style="background:#e6a23c"></i>需关注</span><span><i style="background:#d9534f"></i>异常</span></div></div>
        <div v-for="d in dist" :key="d.n" class="srow"><span class="bn">{{ d.n }}</span>
          <div class="sbar"><i v-if="d.a" :style="{ flex: d.a, background: '#43b02a' }"></i><i v-if="d.b" :style="{ flex: d.b, background: '#e6a23c' }"></i><i v-if="d.c" :style="{ flex: d.c, background: '#d9534f' }"></i></div>
          <span class="bt"><b>{{ d.t }} 项</b><small>达标 {{ d.a }} · 需关注 {{ d.b }} · 异常 {{ d.c }}</small></span></div>
      </div>
      <div class="panel"><div class="card-title"><h3>维度目标达成率</h3></div>
        <div v-for="d in dist" :key="d.n" class="srow"><span class="bn">{{ d.n }}</span>
          <div class="sbar bg"><i :style="{ width: d.r + '%', background: d.r >= 80 ? '#43b02a' : '#e6a23c', flex: 'none' }"></i></div>
          <span class="bt"><b>{{ d.r.toFixed(1) }}%</b><small v-if="d.lr != null">较同期 {{ d.r - d.lr >= 0 ? '+' : '' }}{{ (d.r - d.lr).toFixed(1) }} pct</small></span></div>
      </div>
    </div>

    <div class="grid g2" style="margin-top:14px" v-if="!isFarm">
      <div class="panel" v-for="r in ranks" :key="r.code"><div class="card-title"><h3>{{ r.name }}</h3></div>
        <div v-for="x in (open[r.code] ? r.list : r.list.slice(0, 5))" :key="x.id" class="srow" @click="$trace(r.code, { org: x.id, year })" style="cursor:pointer"><span class="bn" style="width:96px">{{ x.name }}</span>
          <div class="sbar bg"><i :style="{ width: x.v / r.max * 100 + '%', background: stColor(x.st), flex: 'none' }"></i></div>
          <span class="bt"><b>{{ fv(r, x.v) }} {{ r.unit }}</b><small>占比 {{ (x.v / r.sum * 100).toFixed(1) }}% · 同比 {{ x.y == null ? '-' : (x.y > 0 ? '+' : '') + x.y.toFixed(2) + '%' }}</small></span></div>
        <div v-if="r.list.length > 5" class="more"><span class="link" @click="open[r.code] = !open[r.code]">{{ open[r.code] ? '收起' : `查看全部（共 ${r.list.length} 项，其余 ${r.list.length - 5} 项已折叠）` }}</span></div>
      </div>
    </div>
    <div class="panel" style="margin-top:14px" v-else><div class="card-title"><h3>月度温室气体排放（tCO₂e）</h3></div><Chart :option="o3" height="280px" /></div>

    <div class="panel" style="margin-top:14px"><div class="card-title"><h3>牧场明细数据</h3></div>
      <div class="toolbar">
        <span class="muted">指标</span><el-select v-model="ft.code" style="width:220px"><el-option label="全部" value="all" /><el-option v-for="k in kpis" :key="k.code" :label="k.name" :value="k.code" /></el-select>
        <template v-if="centersIn.length > 1"><span class="muted">运营中心</span><el-select v-model="ft.c" style="width:150px"><el-option label="全部" value="all" /><el-option v-for="c in centersIn" :key="c.id" :label="c.name" :value="c.id" /></el-select></template>
        <span class="muted">状态</span><el-select v-model="ft.st" style="width:110px"><el-option v-for="s in ['all', '达标', '需关注', '异常']" :key="s" :label="s === 'all' ? '全部' : s" :value="s" /></el-select>
        <span class="muted">数据状态</span><el-select v-model="ft.ds" style="width:110px"><el-option v-for="s in ['all', '已审核', '待审核']" :key="s" :label="s === 'all' ? '全部' : s" :value="s" /></el-select>
        <el-button type="info" icon="Refresh" @click="ft = { code: 'all', c: 'all', st: 'all', ds: 'all' }">重置</el-button><el-button type="primary" icon="Upload" @click="expD">导出</el-button>
      </div>
      <el-table :data="detail" border size="small" max-height="420" :default-sort="{ prop: 'center', order: 'ascending' }">
        <el-table-column prop="farm" label="牧场名称" width="120" sortable /><el-table-column prop="center" label="所属运营中心" width="130" sortable />
        <el-table-column prop="iname" label="指标名称" min-width="200" sortable />
        <el-table-column prop="v" label="本期值" align="right" width="120" sortable><template #default="{ row }"><span class="link" @click="$trace(row.code, { org: row.fid, year })">{{ fv(row.i, row.v) }}</span></template></el-table-column>
        <el-table-column prop="unit" label="单位" width="120" />
        <el-table-column prop="y" label="同比" align="right" width="100" sortable><template #default="{ row }">{{ row.y == null ? '-' : (row.y > 0 ? '+' : '') + row.y.toFixed(2) + '%' }}</template></el-table-column>
        <el-table-column prop="t" label="目标值" align="right" width="110"><template #default="{ row }">{{ row.t == null ? '-' : fv(row.i, row.t) }}</template></el-table-column>
        <el-table-column prop="st" label="状态" align="center" width="90" sortable><template #default="{ row }"><span v-if="row.st" class="pill" :class="stCls(row.st)">{{ row.st }}</span><span v-else>-</span></template></el-table-column>
        <el-table-column prop="ds" label="数据状态" align="center" width="100" sortable><template #default="{ row }"><span class="pill" :class="row.ds === '已审核' ? '' : 'blue'">{{ row.ds }}</span></template></el-table-column>
        <el-table-column prop="ut" label="更新时间" width="110" sortable />
      </el-table>
      <div class="muted" style="margin-top:8px;font-size:12px">共 {{ detail.length }} 条</div>
    </div>
  </div></div>
</template>
<script setup>
import { ref, computed } from 'vue'
import Chart from '../components/Chart.vue'
import { indicators, fmt, pct, indVal, orgName, centers, farmsOf, MONTHS, farms } from '../mock'
import { indTarget, judge, stCls, lowerBetter, hasTarget } from '../indTargets'
import { store, statusOf } from '../store'
import { downloadText, toCSV } from '../utils'
const tab = ref('my'), year = ref(2025)
const org = store.role.orgId, isFarm = org.startsWith('MD-')
const ind = c => indicators.find(i => i.code === c)
const dp = (i, x) => (i.prec ?? 0) || (Math.abs(x) < 10 ? 2 : 0)
const fv = (i, x) => x == null || isNaN(x) ? '-' : fmt(x, dp(i, x))
const SUBS = JSON.parse(localStorage.getItem('md-esg-subs-' + store.role.key) || 'null') || ['E-GHG-006', 'E-GHG-005', 'E-ENE-001', 'E-WAT-002', 'E-WST-001', 'S-ANI-003']
const card = (code, o = org) => {
  const i = ind(code), y0 = year.value, v = indVal(code, o, y0), l = y0 > 2022 ? indVal(code, o, y0 - 1) : null, t = indTarget(code, o, y0), yy = l ? pct(v, l) : null
  return { ...i, v, l, t, y: yy, st: judge(code, v, t), better: yy == null ? true : lowerBetter(code) ? yy <= 0 : yy >= 0 }
}
const codesOf = k => k === 'my' ? SUBS : k === 'goal' ? ['E-GHG-006', 'E-GHG-005', 'E-GHG-007', 'E-WST-001', 'E-WAT-002'] : indicators.filter(i => i.fn && i.dim === k && hasTarget(i.code)).map(i => i.code)
const kpis = computed(() => codesOf(tab.value).filter(c => ind(c) && ind(c).fn).map(c => card(c)))
// 指标状态分布与达成率（按维度统计有目标的指标）
const statOf = (d, y) => { const l = indicators.filter(i => i.fn && i.dim === d && hasTarget(i.code)).map(i => judge(i.code, indVal(i.code, org, y), indTarget(i.code, org, y))).filter(Boolean); return { a: l.filter(s => s === '达标').length, b: l.filter(s => s === '需关注').length, c: l.filter(s => s === '异常').length, t: l.length } }
const dist = computed(() => ['E', 'S', 'G'].map(d => { const s = statOf(d, year.value), p = year.value > 2022 ? statOf(d, year.value - 1) : null; return { n: { E: '环境 E', S: '社会 S', G: '管治 G' }[d], ...s, r: s.t ? s.a / s.t * 100 : 0, lr: p && p.t ? p.a / p.t * 100 : null } }))
// 牧场排行
const fl = farmsOf(org)
const stColor = s => s === '异常' ? '#d9534f' : s === '需关注' ? '#e6a23c' : '#43b02a'
const open = ref({})
const ranks = computed(() => ['E-GHG-006', 'S-ANI-003'].map(c => { const list = fl.map(f => { const x = card(c, f.id); return { id: f.id, name: f.name, v: x.v, y: x.y, st: x.st } }).sort((a, b) => b.v - a.v); return { ...ind(c), list, max: list[0].v, sum: list.reduce((s, x) => s + x.v, 0) } }))
// 牧场明细
const centersIn = centers.filter(c => fl.some(f => f.centerId === c.id))
const ft = ref({ code: 'all', c: 'all', st: 'all', ds: 'all' })
const dsOf = f => { if (year.value < 2025) return ['已审核', `${year.value + 1}-01-10`]; const s = statusOf(f.id); return [s.idx === 3 ? '已审核' : '待审核', s.submitted ? s.submitted.slice(0, 10) : '2025-12-31'] }
const detail = computed(() => fl.filter(f => ft.value.c === 'all' || f.centerId === ft.value.c).flatMap(f => { const [ds, ut] = dsOf(f); return kpis.value.filter(k => ft.value.code === 'all' || k.code === ft.value.code).map(k => { const x = card(k.code, f.id); return { fid: f.id, farm: f.name, center: f.center, code: k.code, i: k, iname: k.name, v: x.v, unit: k.unit, y: x.y, t: x.t, st: x.st, ds, ut } }) })
  .filter(r => (ft.value.st === 'all' || r.st === ft.value.st) && (ft.value.ds === 'all' || r.ds === ft.value.ds)))
function expD() { downloadText(`牧场明细数据_${orgName(org)}_${year.value}.csv`, toCSV(detail.value, [['farm', '牧场名称'], ['center', '所属运营中心'], ['iname', '指标名称'], [r => (+r.v).toFixed(4), '本期值'], ['unit', '单位'], [r => r.y == null ? '' : r.y.toFixed(2) + '%', '同比'], [r => r.t ?? '', '目标值'], [r => r.st || '', '状态'], ['ds', '数据状态'], ['ut', '更新时间']])) }
function exp() { downloadText(`数据看板_${orgName(org)}_${year.value}.csv`, toCSV(kpis.value, [['code', '指标编码'], ['name', '指标名称'], [r => (+r.v).toFixed(4), year.value + '年'], [r => r.l == null ? '' : (+r.l).toFixed(4), '同期'], [r => r.t ?? '', '目标'], [r => r.y == null ? '' : r.y.toFixed(2) + '%', '同比'], [r => r.st || '', '状态'], ['unit', '单位']])) }
const me = farms.find(f => f.id === org)
const o3 = computed(() => me ? { tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 60, right: 20, top: 20, bottom: 40 }, xAxis: { type: 'category', data: MONTHS }, yAxis: { type: 'value' },
  series: [{ name: String(year.value), type: 'bar', data: me['m' + String(year.value).slice(2)].map(m => Math.round(m.total)), itemStyle: { color: '#2f7fd8' } }, ...(year.value > 2022 ? [{ name: String(year.value - 1), type: 'line', data: me['m' + String(year.value - 1).slice(2)].map(m => Math.round(m.total)), itemStyle: { color: '#c0c4cc' } }] : [])] } : {})
</script>
<style scoped>
.lg{display:flex;gap:14px;font-size:12px;color:var(--md-sub)}.lg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}
.bar-top{display:flex;justify-content:space-between;align-items:center;gap:12px}.tb{flex:1;min-width:0}.tb :deep(.el-tabs__header){margin:0}
.kgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin-top:14px}
.kc{border:1px solid var(--c-line);border-radius:8px;padding:14px 16px;cursor:pointer;background:var(--c-white)}.kc:hover{border-color:var(--md-green)}
.kt{display:flex;justify-content:space-between;font-size:13px;color:var(--c-text-2)}.q{color:var(--md-sub)}
.kv{font-size:26px;font-weight:700;margin:8px 0 6px}.kv small{font-size:12px;color:var(--md-sub);font-weight:400;margin-left:4px}
.km{display:flex;justify-content:space-between;font-size:12px;color:var(--md-sub)}.km b{color:var(--c-ink);font-weight:600}
.kp{display:flex;gap:6px;margin-top:8px}
.srow{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--c-line)}.srow:last-child{border-bottom:none}
.bn{width:70px;font-size:13px;color:var(--c-text-2);flex:none}
.sbar{flex:1;height:10px;display:flex;gap:2px;border-radius:5px;overflow:hidden}.sbar.bg{background:var(--md-bg)}.sbar i{height:100%;border-radius:5px}
.bt{width:200px;text-align:right;display:flex;flex-direction:column;flex:none}.bt b{font-size:13px}.bt small{color:var(--md-sub);font-size:11px}
.more{text-align:right;margin-top:8px;font-size:12px}
</style>
