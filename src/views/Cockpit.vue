<template>
  <div class="page">
    <div class="ck" ref="ck">
      <div class="ck-head">
        <div class="ck-l">
          <el-breadcrumb separator=">" class="drill">
            <el-breadcrumb-item v-if="root === 'G'"><span class="dl" @click="reset">现代牧业（集团）</span></el-breadcrumb-item>
            <el-breadcrumb-item v-if="center"><span class="dl" @click="farm = rootFarm">{{ center.name }}</span></el-breadcrumb-item>
            <el-breadcrumb-item v-if="farm"><span>{{ farm.name }}</span></el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="ck-title">现代牧业 ESG 数据中心驾驶舱</div>
        <div class="ck-r">
          <el-radio-group v-model="dim" size="small" class="dk">
            <el-radio-button value="ALL">综合</el-radio-button><el-radio-button value="E">环境 E</el-radio-button><el-radio-button value="S">社会 S</el-radio-button><el-radio-button value="G">治理 G</el-radio-button>
          </el-radio-group>
          <el-select v-model="year" size="small" style="width:96px" class="dk"><el-option v-for="y in [2025, 2024, 2023, 2022]" :key="y" :label="y + '年'" :value="y" /></el-select>
          <el-button size="small" class="dkb" @click="full"><el-icon><FullScreen /></el-icon></el-button>
        </div>
      </div>

      <div class="kpis">
        <div v-for="k in kpis" :key="k.t" class="kc" @click="k.code && $trace(k.code, { org: orgOf(), year })">
          <div class="kt">{{ k.t }}<el-icon v-if="k.code" class="dr"><Right /></el-icon></div>
          <div class="kv">{{ k.v }}<small>{{ k.u }}</small></div>
          <div class="km"><span :class="k.good ? 'g' : 'b'">{{ k.d }}</span><span>{{ k.m }}</span></div>
        </div>
      </div>

      <div class="row3">
        <div class="pn">
          <div class="pt">排放结构 · 范围1/2/3</div>
          <Chart theme="" :option="scopeOpt" height="250px" />
          <div class="pt">碳强度对标 · kgCO₂e/kg FPCM</div>
          <Chart theme="" :option="benchOpt" height="200px" @chart-click="onBench" />
        </div>
        <div class="pn">
          <div class="pt">牧场分布与碳强度</div>
          <Chart theme="" :option="mapOpt" height="300px" @chart-click="onFarm" />
          <div class="pt">月度排放趋势 · {{ year }} vs {{ year - 1 }}</div>
          <Chart theme="" :option="trendOpt" height="150px" />
        </div>
        <div class="pn">
          <div class="pt">{{ year }} 年目标达成（实际 / 目标）</div>
          <div class="gauges g3">
            <div v-for="t in targets" :key="t.n" class="gg"><Chart theme="" :option="gauge(t)" height="118px" /><div class="gn">{{ t.n }}</div></div>
          </div>
          <div class="pt">关键 E/S/G 指标</div>
          <div class="keys"><div v-for="k in keyInds" :key="k.code" class="ki" @click="$trace(k.code, { org: orgOf(), year })"><span class="kd" :class="k.dim">{{ k.dim }}</span><span class="kn">{{ k.name }}</span><b>{{ fmt(k.v, k.prec) }}</b><small>{{ k.unit }}</small></div></div>
        </div>
      </div>

      <div class="row2" :style="store.role.readonly ? 'grid-template-columns:1fr' : ''">
        <div class="pn">
          <div class="pt">{{ farm ? farm.name + '，关键指标' : (center ? center.name + '，牧场明细' : '运营中心明细') }}</div>
          <el-table :data="rows" size="small" class="dt" height="230" @row-click="rowClick" :row-class-name="() => 'clk'">
            <el-table-column prop="name" label="组织/指标" min-width="140" />
            <el-table-column v-for="c in cols" :key="c[0]" :label="c[1]" align="right"><template #default="{ row }">{{ row[c[0]] }}</template></el-table-column>
          </el-table>
        </div>
        <div class="pn" v-if="!store.role.readonly">
          <div class="pt">2025年12月数据收集进度（截止 01-10）</div>
          <Chart theme="" :option="progOpt" height="230px" />
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { openTrace } from '../trace'
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import Chart from '../components/Chart.vue'
import { farms, centers, period, fmt, pct, MONTHS, indicators, targets as TG, farmsOf, orgName, sumMonths } from '../mock'
import { indTarget } from '../indTargets'
import { store, statusOf } from '../store'
const router = useRouter()
const root = store.role.orgId
const rootFarm = root.startsWith('MD') ? farms.find(f => f.id === root) : null
const dim = ref('ALL'), year = ref(2025), ck = ref()
const center = ref(root === 'G' ? null : centers.find(c => c.id === (rootFarm ? rootFarm.centerId : root))), farm = ref(rootFarm)
const scope = computed(() => farm.value ? [farm.value] : center.value ? farmsOf(center.value.id) : farms)
const A = computed(() => period(scope.value, year.value))
const curOrg = computed(() => farm.value ? farm.value.id : center.value ? center.value.id : 'G')
const tgOf = (t) => indTarget(t.code, curOrg.value, year.value)
const L = computed(() => year.value > 2022 ? period(scope.value, year.value - 1) : null)
const Y = k => 'y' + String(year.value).slice(2)
const T = '#cfe3ff', AX = { axisLine: { lineStyle: { color: '#35507a' } }, axisLabel: { color: '#9fb6d6', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(80,110,150,.25)' } } }
const d = (a, b, inv) => { if (!b) return { d: '-', good: true }; const v = pct(a, b); return { d: (v > 0 ? '+' : '') + v.toFixed(1) + '%', good: inv ? v >= 0 : v <= 0 } }
const kpis = computed(() => {
  const a = A.value, l = L.value || {}
  const tg = TG.find(t => t.code === 'E-GHG-005'), tm = TG.find(t => t.code === 'E-WST-001')
  return [
    { t: '温室气体排放总量（范围一、二）', v: fmt(a.total / 1e4, 2), u: '万tCO₂e', ...d(a.total, l.total), m: '同比', code: 'E-GHG-006' },
    { t: '单位矫正乳碳排放强度', v: a.intensity.toFixed(3), u: 'kgCO₂e/kg', ...d(a.intensity, l.intensity), m: tgOf(tg) == null ? '同比' : '目标 ≤ ' + tgOf(tg), code: 'E-GHG-005' },
    { t: '奶牛存栏量（期末）', v: fmt(a.herd / 1e4, 2), u: '万头', ...d(a.herd, l.herd, true), m: '成母牛 ' + fmt(a.milking / 1e4, 2) + ' 万头', code: 'S-ANI-002' },
    { t: '生鲜乳产量', v: fmt(a.milk / 1e4, 1), u: '万吨', ...d(a.milk, l.milk, true), m: 'FPCM ' + fmt(a.fpcm / 1e4, 1) + ' 万吨', code: 'S-ANI-003' },
    { t: '外购电力', v: fmt(a.elec / 1e4, 2), u: '万MWh', ...d(a.elec, l.elec), m: '光伏自用 ' + fmt(a.pv / 1e4, 2) + ' 万MWh', code: 'E-ENE-001' },
    { t: '粪污综合利用率', v: a.manureUse.toFixed(1), u: '%', d: l.manureUse ? ((a.manureUse - l.manureUse) > 0 ? '+' : '') + (a.manureUse - l.manureUse).toFixed(1) + 'pct' : '-', good: !l.manureUse || a.manureUse >= l.manureUse, m: '目标 ≥ ' + tm.target + '%', code: 'E-WST-001' }
  ]
})
const scopeOpt = computed(() => {
  const a = A.value
  return {
    tooltip: { trigger: 'item', formatter: p => `${p.name}<br/>${fmt(p.value)} tCO₂e（${p.percent}%）` },
    legend: { orient: 'vertical', right: 0, top: 'middle', textStyle: { color: T, fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
    series: [
      { type: 'pie', radius: ['0', '38%'], center: ['32%', '50%'], label: { position: 'inner', color: '#fff', fontSize: 11, formatter: '{b}\n{d}%' },
        data: [{ name: '范围一', value: Math.round(a.s1), itemStyle: { color: '#43b02a' } }, { name: '范围二', value: Math.round(a.s2), itemStyle: { color: '#2f9bff' } }, { name: '范围三', value: Math.round(a.s3), itemStyle: { color: '#f2b84b' } }] },
      { type: 'pie', radius: ['50%', '70%'], center: ['32%', '50%'], label: { show: false }, itemStyle: { borderColor: '#0e2240', borderWidth: 2 },
        data: [
          { name: '肠道发酵CH₄', value: Math.round(a.ent), itemStyle: { color: '#2e8b2a' } }, { name: '粪污管理CH₄', value: Math.round(a.manCH4), itemStyle: { color: '#58b947' } },
          { name: '粪污管理N₂O', value: Math.round(a.manN2O), itemStyle: { color: '#86d06f' } }, { name: '柴油/天然气', value: Math.round(a.fuel), itemStyle: { color: '#b6e3a3' } },
          { name: '外购电力', value: Math.round(a.s2), itemStyle: { color: '#2f9bff' } }, { name: '上游运输', value: Math.round(a.trans), itemStyle: { color: '#f2b84b' } },
          { name: '运输及其他', value: Math.round(a.trans + a.other), itemStyle: { color: '#f7d48e' } }] }
    ]
  }
})
const benchList = computed(() => {
  if (rootFarm) return [{ name: rootFarm.name + ' ' + year.value, v: rootFarm[Y()].intensity }]
  const list = center.value ? farmsOf(center.value.id).map(f => ({ name: f.name, v: f[Y()].intensity, f })) :
    centers.map(c => ({ name: c.name, v: period(farmsOf(c.id), year.value).intensity, c }))
  return list.sort((x, y) => y.v - x.v)
})
const tInt = computed(() => indTarget('E-GHG-005', 'G', year.value) ?? TG.find(t => t.code === 'E-GHG-005').target)
const benchOpt = computed(() => ({
  grid: { left: 90, right: 40, top: 6, bottom: 6 }, tooltip: {},
  xAxis: { type: 'value', show: false, min: 0.6 },
  yAxis: { type: 'category', data: benchList.value.map(b => b.name), ...AX, axisLabel: { color: T, fontSize: 11 } },
  series: [{ type: 'bar', barWidth: 10, data: benchList.value.map(b => ({ value: +b.v.toFixed(3), itemStyle: { color: b.v > tInt.value ? '#f08a5d' : '#43b02a', borderRadius: 5 } })), label: { show: true, position: 'right', color: T, fontSize: 11, formatter: p => p.value.toFixed(3) },
    markLine: { silent: true, symbol: 'none', lineStyle: { color: '#f2d24b', type: 'dashed' }, label: { color: '#f2d24b', formatter: '目标 ' + tInt.value }, data: [{ xAxis: tInt.value }] } }]
}))
function onBench(p) { const b = benchList.value[p.dataIndex]; if (b.c) center.value = b.c; else if (b.f) farm.value = b.f }
const pos = { '和林牧场': [110.4, 40.0], '塞北牧场': [115.9, 42.7], '察北牧场': [113.9, 41.7], '乌兰察布牧场': [112.0, 42.3], '蚌埠牧场': [115.8, 33.3], '马鞍山牧场': [119.8, 31.3], '肥东牧场': [117.6, 31.9], '五河牧场': [118.9, 33.9], '宝鸡牧场': [107.2, 34.4], '商河牧场': [117.4, 37.1], '洪雅牧场': [103.4, 29.6], '合川牧场': [106.9, 30.8] }
const mapOpt = computed(() => {
  const list = rootFarm ? [rootFarm] : center.value ? farmsOf(center.value.id) : farms
  return {
    grid: { left: 10, right: 10, top: 10, bottom: 10 },
    tooltip: { formatter: p => { const f = p.data.f; if (!f) return ''; const y = f[Y()]; return `<b>${f.name}</b>（${f.center}）<br/>期末存栏：${fmt(y.herd)} 头<br/>排放：${fmt(y.total)} tCO₂e<br/>碳强度：${y.intensity.toFixed(3)} kgCO₂e/kg FPCM` } },
    visualMap: { min: 1.0, max: 1.25, show: true, right: 6, bottom: 6, itemHeight: 70, itemWidth: 10, text: ['高', '低'], textStyle: { color: T }, inRange: { color: ['#43b02a', '#f2d24b', '#f0663f'] }, dimension: 3, seriesIndex: 0 },
    xAxis: { min: 100, max: 125, show: false }, yAxis: { min: 28, max: 44, show: false },
    series: [
      { type: 'effectScatter', rippleEffect: { scale: 2.6, brushType: 'stroke' }, symbolSize: d => Math.sqrt(d[2]) / 4.2,
        data: list.map(f => ({ value: [...pos[f.name], f[Y()].herd, f[Y()].intensity], f, name: f.name })),
        label: { show: true, position: 'right', color: '#e6f0ff', fontSize: 11, formatter: p => p.name.replace('牧场', '') }, labelLayout: { hideOverlap: true },
        itemStyle: { shadowBlur: 12, shadowColor: 'rgba(67,176,42,.6)' } },
      { type: 'lines', coordinateSystem: 'cartesian2d', silent: true, effect: { show: true, symbolSize: 4, color: '#9fe58a', period: 5 }, lineStyle: { color: 'rgba(120,200,255,.18)', width: 1, curveness: .25 },
        data: list.map(f => ({ coords: [pos[f.name], [116.4, 39.9]] })) },
      { type: 'scatter', silent: true, symbol: 'diamond', symbolSize: 14, itemStyle: { color: '#2f9bff' }, data: [[116.4, 39.9, 0, 1]], label: { show: true, formatter: '集团', color: '#7fc3ff', position: 'left', fontSize: 11 } }
    ]
  }
})
function onFarm(p) { if (p.data && p.data.f && !rootFarm) { const f = p.data.f; if (root !== 'G' && f.centerId !== root) return; center.value = centers.find(c => c.id === f.centerId); farm.value = f } }
const mSeries = (y) => MONTHS.map((m, i) => Math.round(scope.value.reduce((s, f) => s + f['m' + String(y).slice(2)][i].total, 0)))
const trendOpt = computed(() => ({
  grid: { left: 50, right: 10, top: 20, bottom: 20 }, tooltip: { trigger: 'axis' }, legend: { right: 0, top: -4, textStyle: { color: T, fontSize: 11 }, itemHeight: 8 },
  xAxis: { type: 'category', data: MONTHS, ...AX }, yAxis: { type: 'value', ...AX, axisLabel: { color: '#9fb6d6', fontSize: 10, formatter: v => v >= 1e4 ? (v / 1e4).toFixed(1) + '万' : v } },
  series: [
    { name: String(year.value), type: 'line', smooth: true, data: mSeries(year.value), symbol: 'none', lineStyle: { color: '#43b02a', width: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(67,176,42,.45)' }, { offset: 1, color: 'rgba(67,176,42,0)' }] } } },
    ...(year.value > 2022 ? [{ name: String(year.value - 1), type: 'line', smooth: true, data: mSeries(year.value - 1), symbol: 'none', lineStyle: { color: '#7fa7d6', width: 1.5, type: 'dashed' } }] : [])
  ]
}))
const targets = computed(() => TG.filter(t => tgOf(t) != null).map(t => {
  const a = A.value, v = { 'E-GHG-005': a.intensity, 'E-GHG-007': a.ch4Int, 'E-WST-001': a.manureUse, 'E-WAT-002': a.waterPerCow }[t.code], tv = tgOf(t)
  const ok = t.lower ? v <= tv : v >= tv
  return { n: `${({ 'E-GHG-005': '碳强度', 'E-GHG-007': '甲烷强度', 'E-WST-001': '粪污综合利用率', 'E-WAT-002': '每头牛日均耗水' })[t.code] || t.name} ${t.lower ? '≤' : '≥'} ${tv}`, v, ok, p: Math.min(100, Math.round((t.lower ? tv / v : v / tv) * 100)), prec: t.code === 'E-WST-001' || t.code === 'E-WAT-002' ? 0 : 2 }
}))
const gauge = t => ({
  series: [{ type: 'gauge', startAngle: 220, endAngle: -40, radius: '92%', min: 0, max: 100, progress: { show: true, width: 8, itemStyle: { color: t.ok ? '#43b02a' : '#f2b84b' } },
    axisLine: { lineStyle: { width: 8, color: [[1, 'rgba(255,255,255,.08)']] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, pointer: { show: false },
    detail: { offsetCenter: [0, 4], fontSize: 16, color: t.ok ? '#9fe58a' : '#f2d24b', formatter: () => t.v.toFixed(t.prec) }, data: [{ value: t.p }] }]
})
const progOpt = computed(() => {
  const byCenter = !center.value
  const st = scope.value.map(f => statusOf(f.id))
  const names = byCenter ? centers.map(c => c.name) : st.map(s => s.name)
  const cnt = (n, f) => st.filter(s => (byCenter ? s.center : s.name) === n && f(s)).length
  return {
    grid: { left: 90, right: 30, top: 10, bottom: 24 }, tooltip: { trigger: 'axis' }, legend: { bottom: -4, textStyle: { color: T, fontSize: 11 }, itemHeight: 8 },
    xAxis: { type: 'value', minInterval: 1, ...AX, name: '牧场数' }, yAxis: { type: 'category', data: names, ...AX, axisLabel: { color: T } },
    series: [['已锁定', '#43b02a', s => s.idx === 3], ['审核中', '#2f9bff', s => s.idx === 1 || s.idx === 2], ['填报中', 'rgba(255,255,255,.25)', s => s.idx === 0]].map(([n, c, f]) => ({ name: n, type: 'bar', stack: 'p', barWidth: 14, itemStyle: { color: c }, data: names.map(x => cnt(x, f)) }))
  }
})
const keyCodes = ['E-GHG-007', 'E-WAT-002', 'S-ANI-001', 'S-ANI-007', 'S-SAF-002', 'S-TRN-002', 'G-INV-001']
const orgOf = () => farm.value ? farm.value.id : center.value ? center.value.id : 'G'
const keyInds = computed(() => indicators.filter(i => keyCodes.includes(i.code) && (dim.value === 'ALL' || i.dim === dim.value)).map(i => ({ ...i, v: i.fn(A.value) })))
const cols = computed(() => farm.value ? [['val', String(year.value)], ['last', String(year.value - 1)], ['yoy', '同比']] : [['herd', '期末存栏(头)'], ['total', '排放(tCO₂e)'], ['int', '碳强度'], ['manure', '粪污利用率']])
const rows = computed(() => {
  if (farm.value) {
    const a = A.value, l = L.value
    return [['范围一排放 tCO₂e', 's1', 0, 'E-GHG-001'], ['范围二排放 tCO₂e', 's2', 0, 'E-GHG-002'], ['范围三排放 tCO₂e', 's3', 0, 'E-GHG-003'], ['外购电力 MWh', 'elec', 0, 'E-ENE-001'], ['柴油 吨', 'diesel', 1, 'E-ENE-002'], ['新鲜水 m³', 'water', 0, 'E-WAT-001'], ['碳强度 kgCO₂e/kg FPCM', 'intensity', 3, 'E-GHG-005']]
      .map(([name, k, p, code]) => ({ name, code, val: fmt(a[k], p), last: l ? fmt(l[k], p) : '-', yoy: l ? d(a[k], l[k]).d : '-' }))
  }
  if (center.value) return farmsOf(center.value.id).map(f => { const y = f[Y()]; return { name: f.name, herd: fmt(y.herd), total: fmt(y.total), int: y.intensity.toFixed(3), manure: y.manureUse.toFixed(1) + '%', f } })
  return centers.map(c => { const a = period(farmsOf(c.id), year.value); return { name: c.name, herd: fmt(a.herd), total: fmt(a.total), int: a.intensity.toFixed(3), manure: a.manureUse.toFixed(1) + '%', c } })
})
function rowClick(r) { if (r.code) openTrace(r.code, { org: orgOf(), year: year.value }); else if (r.f) farm.value = r.f; else if (r.c) center.value = r.c }
function reset() { center.value = null; farm.value = null }
function full() { ck.value.requestFullscreen && ck.value.requestFullscreen() }
</script>
<style scoped>
.ck:fullscreen{height:100vh;min-height:100vh;overflow-y:auto;border-radius:0;padding:16px 20px}
.ck{background:radial-gradient(ellipse at 50% 0%,var(--c-14365e) 0%,var(--c-0b1b33) 55%,var(--c-08142a) 100%);border-radius:8px;padding:12px 14px 14px;color:var(--c-e6f0ff);min-height:calc(100vh - 90px);overflow:auto}
.ck-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:48px;border-bottom:2px solid var(--md-green);background:linear-gradient(90deg,transparent 25%,var(--c-a-67-176-42-18) 50%,transparent 75%)}
.ck-title{font-size:24px;font-weight:800;letter-spacing:2px;color:var(--c-e6f0ff);padding:0 30px}
.ck-r{display:flex;justify-content:flex-end;gap:8px}
.drill :deep(.el-breadcrumb__inner),.drill :deep(.el-breadcrumb__separator){color:var(--c-9fb6d6)}
.dl{cursor:pointer;color:var(--c-7fd36a)}.dl:hover{text-decoration:underline}
.dk :deep(.el-radio-button__inner){background:var(--c-a-255-255-255-06);border-color:var(--c-2c4a73);color:var(--c-cfe3ff)}
.dk :deep(.el-radio-button__original-radio:checked+.el-radio-button__inner){background:var(--md-act);border-color:var(--md-act);color:var(--c-white)}
.dk :deep(.el-select__wrapper){background:var(--c-a-255-255-255-06);box-shadow:0 0 0 1px var(--c-2c4a73) inset}.dk :deep(.el-select__placeholder){color:var(--c-cfe3ff)}
.dkb{background:var(--c-a-255-255-255-06);border-color:var(--c-2c4a73);color:var(--c-cfe3ff)}
.src-tip{text-align:center;font-size:12px;color:var(--c-7f97b8);margin:6px 0 10px}
.kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:10px}
.kc{background:linear-gradient(180deg,var(--c-a-47-155-255-14),var(--c-a-47-155-255-03));border:1px solid var(--c-a-80-140-210-35);border-radius:6px;padding:10px 12px;cursor:pointer;position:relative;transition:.2s}
.kc:hover{border-color:var(--md-green);box-shadow:0 0 14px var(--c-a-67-176-42-35)}
.kc::before{content:'';position:absolute;left:0;top:10px;bottom:10px;width:3px;background:var(--md-green);border-radius:2px}
.kt{font-size:12px;color:var(--c-9fb6d6);display:flex;justify-content:space-between}
.dr{opacity:.5}
.kv{font-size:24px;font-weight:800;margin:6px 0 4px;color:var(--c-white);font-family:var(--md-font-num)}
.kv small{font-size:11px;color:var(--c-9fb6d6);margin-left:4px;font-weight:400}
.km{font-size:11px;color:var(--c-7f97b8);display:flex;gap:8px}.km .g{color:var(--c-6fe05a)}.km .b{color:var(--c-ff8a65)}
.row3{display:grid;grid-template-columns:1fr 1.35fr 1fr;gap:10px;margin-bottom:10px}
.row2{display:grid;grid-template-columns:1.35fr 1fr;gap:10px}
.pn{background:var(--c-a-16-40-74-55);border:1px solid var(--c-a-80-140-210-25);border-radius:6px;padding:8px 12px}
.pt{font-size:14px;font-weight:700;color:var(--c-e6f0ff);padding-left:10px;border-left:3px solid var(--md-green);margin:6px 0 4px;display:flex;justify-content:space-between;align-items:center}
.hint{font-size:11px;color:var(--c-7f97b8);font-weight:400}
.keys{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.ki{display:flex;align-items:center;gap:8px;padding:7px 8px;background:var(--c-a-47-155-255-08);border-radius:4px;cursor:pointer;font-size:12px}
.ki:hover{background:var(--c-a-67-176-42-2)}
.kd{width:18px;height:18px;border-radius:3px;text-align:center;line-height:18px;font-weight:700;color:var(--c-white);background:var(--md-act)}.kd.S{background:var(--md-blue-t)}.kd.G{background:var(--md-warn-t)}
.kn{flex:1;color:var(--c-cfe3ff)}.ki b{color:var(--c-white);font-size:14px}.ki small{color:var(--c-7f97b8)}
.gauges{display:grid;grid-template-columns:repeat(2,1fr)}
.gn{text-align:center;font-size:12px;color:var(--c-9fb6d6);margin-top:-14px}
.dt{--el-table-bg-color:transparent;--el-table-tr-bg-color:transparent;--el-table-header-bg-color:var(--c-a-47-155-255-12);--el-table-text-color:var(--c-dce8f7);--el-table-header-text-color:var(--c-9fb6d6);--el-table-border-color:var(--c-a-80-140-210-2);--el-table-row-hover-bg-color:var(--c-a-67-176-42-18);background:transparent}
.dt :deep(th.el-table__cell){background:var(--c-a-47-155-255-12) !important;color:var(--c-9fb6d6) !important}
.dt :deep(.clk){cursor:pointer}
</style>
