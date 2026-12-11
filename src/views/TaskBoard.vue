<template>
  <div class="page">
    <div class="grid g4">
      <div class="kpi" v-for="k in kpis" :key="k.t"><div class="t">{{ k.t }}</div><div class="v">{{ k.v }}<small>{{ k.u }}</small></div><div class="m">{{ k.m }}</div></div>
    </div>
    <div class="card" style="margin-top:12px"><div class="card-title"><h3>{{ store.role.key === 'group' ? '各运营中心' : '辖区牧场' }}报送进度 <small>2025年12月月度任务 · 截止 01-10</small></h3><el-button size="small" type="primary" icon="Bell" :disabled="!pending.length" @click="urge">一键催报（{{ pending.length }}）</el-button></div><Chart :option="bar" height="280px" /></div>
    <div class="card"><div class="card-title"><h3>牧场填报明细</h3></div>
      <el-table :data="rows" border size="small">
        <el-table-column prop="name" label="牧场" /><el-table-column prop="center" label="运营中心" /><el-table-column prop="manager" label="填报人" />
        <el-table-column label="填报进度" width="200"><template #default="{ row }"><el-progress :percentage="row.progress" :status="row.progress === 100 ? 'success' : ''" /></template></el-table-column>
        <el-table-column label="当前节点" prop="node" /><el-table-column label="提交时间" prop="submitted" width="150" />
        <el-table-column label="操作" width="160"><template #default="{ row }"><span class="link" @click="$router.push('/task/filling/T2025-12?farm=' + row.farmId)">ESG表</span>&nbsp;&nbsp;<span class="link" @click="$router.push('/carbon/filling/C2025-12?farm=' + row.farmId)">碳表</span></template></el-table-column>
      </el-table>
    </div>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import Chart from '../components/Chart.vue'
import { centers } from '../mock'
import { store, scopeFarms, statusOf } from '../store'
const rows = computed(() => scopeFarms().map(f => statusOf(f.id)))
const pending = computed(() => rows.value.filter(r => r.idx === 0))
const kpis = computed(() => {
  const n = rows.value.length, sub = n - pending.value.length, lock = rows.value.filter(r => r.idx === 3).length
  return [{ t: '本期任务', v: n, u: '个牧场', m: '每个牧场 2 张表（ESG + 碳）' }, { t: '已提交', v: sub, u: '个', m: `提交率 ${(sub / n * 100).toFixed(1)}%` }, { t: '已锁定', v: lock, u: '个', m: '完成集团复核' }, { t: '未提交', v: pending.value.length, u: '个', m: '距截止还有 2 天' }]
})
const bar = computed(() => {
  const g = store.role.key === 'group'
  const cats = g ? centers.map(c => c.name) : rows.value.map(r => r.name)
  const pick = (cat, f) => rows.value.filter(r => (g ? r.center : r.name) === cat && f(r)).length
  return { tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 40, right: 20, top: 20, bottom: 40 }, xAxis: { type: 'category', data: cats }, yAxis: { type: 'value', name: '牧场数', minInterval: 1 },
    series: [['已锁定', '#43b02a', r => r.idx === 3], ['审核中', '#2f7fd8', r => r.idx === 1 || r.idx === 2], ['填报中', '#e6a23c', r => r.idx === 0]].map(([n, c, f]) => ({ name: n, type: 'bar', stack: 's', data: cats.map(x => pick(x, f)), itemStyle: { color: c }, barWidth: 40 })) }
})
function urge() { ElMessage.success(`已向 ${pending.value.map(r => r.name).join('、')} 发送催报：站内信 + 钉钉工作通知 + OA 待办`) }
</script>
