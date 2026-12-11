<template>
  <div class="page">
    <div class="grid g4"><div class="kpi" v-for="k in kpis" :key="k.t"><div class="t">{{ k.t }}</div><div class="v">{{ k.v }}<small>{{ k.u }}</small></div><div class="m">{{ k.m }}</div></div></div>
    <div class="grid g2" style="margin-top:12px">
      <div class="card"><div class="card-title"><h3>各节点平均耗时（天）</h3></div><Chart :option="o1" height="280px" /></div>
      <div class="card"><div class="card-title"><h3>{{ store.role.key === 'center' ? '本中心与集团平均对比' : '各运营中心按时完成率与一次通过率' }} <small>统计期：2025年11月</small></h3></div><Chart :option="o2" height="280px" /></div>
    </div>
  </div>
</template>
<script setup>
import Chart from '../components/Chart.vue'
import { centers } from '../mock'
import { store } from '../store'
const own = store.role.key === 'center' ? centers.findIndex(c => c.id === store.role.orgId) : -1
const pick = arr => own < 0 ? arr : [arr[own], +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)]
const cats = own < 0 ? centers.map(c => c.name) : [centers[own].name, '集团平均']
const kpis = [{ t: '按时完成率', v: '83.3', u: '%', m: '上期 75.0%' }, { t: '问题一次通过率', v: '91.2', u: '%', m: '上期 86.5%' }, { t: '节点平均耗时', v: '1.6', u: '天', m: '上期 2.3 天' }, { t: '逾期升级次数', v: 2, u: '次', m: '上期 5 次' }]
const o1 = { tooltip: {}, grid: { left: 100, right: 30, top: 10, bottom: 20 }, xAxis: { type: 'value' }, yAxis: { type: 'category', data: ['锁定', '集团复核', '运营中心审核', '牧场填报'] }, series: [{ type: 'bar', data: [0.2, 0.9, 2.1, 3.4], itemStyle: { color: '#43b02a', borderRadius: 4 }, barWidth: 16, label: { show: true, position: 'right' } }] }
const o2 = { tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 40, right: 20, top: 20, bottom: 40 }, xAxis: { type: 'category', data: cats }, yAxis: { type: 'value', max: 100 }, series: [{ name: '按时完成率', type: 'bar', data: pick([92, 75, 83]), itemStyle: { color: '#43b02a' } }, { name: '一次通过率', type: 'bar', data: pick([95, 88, 90]), itemStyle: { color: '#2f7fd8' } }] }
</script>
