<template>
  <div class="page">
    <div class="card bd"><div class="flex"><el-icon color="#43b02a" size="18"><Medal /></el-icon><b>2025 年度组织温室气体盘查，{{ orgName(org) }}</b><span class="pill">ISO 14064-1:2018</span><span class="pill blue">GHG Protocol</span></div>
      <div class="flex"><el-button v-if="can('/carbon/setup')" icon="Aim" @click="$router.push('/carbon/setup')">核算边界与排放源</el-button><el-button v-if="can('/carbon/report')" icon="Document" @click="$router.push('/carbon/report')">盘查报告</el-button><el-button type="primary" icon="Download" @click="exp">导出碳清册</el-button></div></div>
    <div class="grid g4">
      <div class="kpi" v-for="k in kpis" :key="k.t" @click="$trace(k.code, { org })" style="cursor:pointer"><div class="t">{{ k.t }}</div><div class="v">{{ fmt(k.v) }}<small>tCO₂e</small></div><div class="m">{{ k.m }}</div></div>
    </div>
    <div class="grid" style="grid-template-columns:1fr 1fr;margin-top:12px">
      <div class="card"><div class="card-title"><h3>排放源构成</h3></div><Chart :option="sun" height="340px" /></div>
      <div class="card"><div class="card-title"><h3>温室气体种类</h3></div><Chart :option="gas" height="340px" /></div>
    </div>
    <div class="card"><div class="card-title"><h3>碳清册（按排放源）</h3></div>
      <el-table :data="inv" border show-summary :summary-method="sm">
        <el-table-column prop="scope" label="范围" width="80" /><el-table-column prop="cat" label="类别" width="170" /><el-table-column prop="src" label="排放源" /><el-table-column prop="gas" label="气体" width="70" />
        <el-table-column prop="m" label="核算方法" width="150" /><el-table-column label="2025年 tCO₂e" align="right" width="130"><template #default="{ row }"><b>{{ fmt(row.v) }}</b></template></el-table-column>
        <el-table-column label="2024年 tCO₂e" align="right" width="130"><template #default="{ row }">{{ fmt(row.l) }}</template></el-table-column>
        <el-table-column label="同比" align="right" width="80"><template #default="{ row }">{{ (pct(row.v, row.l)).toFixed(1) }}%</template></el-table-column>
        <el-table-column label="占比" align="right" width="70"><template #default="{ row }">{{ (row.v / g.all * 100).toFixed(1) }}%</template></el-table-column>
      </el-table>
    </div>
  </div>
</template>
<script setup>
import Chart from '../components/Chart.vue'
import { fmt, pct, period, farmsOf, orgName } from '../mock'
import { store, can } from '../store'
import { downloadText, toCSV } from '../utils'
const org = store.role.orgId, list = farmsOf(org)
const g = period(list, 2025), l = period(list, 2024)
const kpis = [{ t: '排放总量（范围一、二）', v: g.total, m: `同比 ${pct(g.total, l.total).toFixed(1)}% · 强度 ${g.intensity.toFixed(3)}（${pct(g.intensity, l.intensity).toFixed(1)}%）`, c: '#1d2129', code: 'E-GHG-006' }, { t: '范围一 直接排放', v: g.s1, m: '占比 ' + (g.s1 / g.total * 100).toFixed(1) + '%', c: '#43b02a', code: 'E-GHG-001' }, { t: '范围二 能源间接', v: g.s2, m: '占比 ' + (g.s2 / g.total * 100).toFixed(1) + '%', c: '#2f7fd8', code: 'E-GHG-002' }, { t: '范围三 其他间接', v: g.s3, m: '为范围一、二的 ' + (g.s3 / g.total * 100).toFixed(1) + '%', c: '#e6a23c', code: 'E-GHG-003' }]
const L = [
  ['范围一', '1.1 固定/移动燃烧', '柴油（TMR车、发电机）、天然气', 'CO₂', '排放因子法', 'fuel'],
  ['范围一', '1.4 农业过程排放', '奶牛肠道发酵', 'CH₄', 'IPCC 2019 Tier 2', 'ent'],
  ['范围一', '1.4 农业过程排放', '粪污管理（含沼气回收扣减）', 'CH₄', 'IPCC 2019 Tier 2', 'manCH4'],
  ['范围一', '1.4 农业过程排放', '粪污管理', 'N₂O', 'IPCC 2019 Tier 1', 'manN2O'],
  ['范围二', '2.1 外购电力', '电网电力（基于位置）', 'CO₂', '电网排放因子', 's2'],
  ['范围三', '类别4 上游运输', '饲料公路运输', 'CO₂e', '吨公里法', 'trans'],
  ['范围三', '类别5 运营废弃物', '病死牛无害化处理及固废处置', 'CO₂e', '处置量 × 系数', 'waste'],
  ['范围三', '类别6、7', '商务差旅、员工通勤', 'CO₂e', '里程法', 'tc']
]
const gv = (o, k) => k === 'tc' ? o.travel + o.commute : o[k]
const inv = L.map(([scope, cat, src, gas, m, k]) => ({ scope, cat, src, gas, m, v: gv(g, k), l: gv(l, k) }))
const sm = ({ columns }) => columns.map((c, i) => i === 0 ? '合计' : i === 5 ? fmt(g.all) : i === 6 ? fmt(l.all) : i === 7 ? pct(g.all, l.all).toFixed(1) + '%' : i === 8 ? '100%' : '')
function exp() { downloadText(`碳清册_2025_${orgName(org)}.csv`, toCSV(inv, [['scope', '范围'], ['cat', '类别'], ['src', '排放源'], ['gas', '气体'], ['m', '方法'], [r => r.v.toFixed(2), '2025年'], [r => r.l.toFixed(2), '2024年']])) }
const sun = { tooltip: { formatter: p => p.name + '：' + fmt(p.value) + ' tCO₂e' }, series: [{ type: 'sunburst', radius: ['15%', '92%'], label: { fontSize: 11, minAngle: 8 }, itemStyle: { borderColor: '#fff', borderWidth: 2 },
  data: [
    { name: '范围一', itemStyle: { color: '#43b02a' }, children: [{ name: '肠道发酵', value: g.ent }, { name: '粪污CH₄', value: g.manCH4 }, { name: '粪污N₂O', value: g.manN2O }, { name: '燃料燃烧', value: g.fuel }] },
    { name: '范围二', itemStyle: { color: '#2f7fd8' }, children: [{ name: '外购电力', value: g.s2 }] },
    { name: '范围三', itemStyle: { color: '#e6a23c' }, children: [{ name: '上游运输', value: g.trans }, { name: '废弃物、差旅与通勤', value: g.other }] }] }] }
const gas = { tooltip: { trigger: 'item' }, legend: { bottom: 0 }, series: [{ type: 'pie', radius: ['45%', '72%'], itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, label: { formatter: '{b}\n{d}%' },
  data: [{ name: 'CH₄', value: Math.round(g.ent + g.manCH4), itemStyle: { color: '#43b02a' } }, { name: 'CO₂', value: Math.round(g.fuel + g.s2), itemStyle: { color: '#2f7fd8' } }, { name: 'N₂O', value: Math.round(g.manN2O), itemStyle: { color: '#3aa6a0' } }, { name: 'CO₂e（范围三）', value: Math.round(g.s3), itemStyle: { color: '#e6a23c' } }] }] }
</script>
<style scoped>.bd{display:flex;justify-content:space-between;align-items:center}</style>
