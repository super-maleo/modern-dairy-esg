<template>
  <div class="page">
    <div class="grid" style="grid-template-columns:1.4fr 1fr">
      <div class="card"><div class="card-title"><h3>双重实质性矩阵 </h3><div class="flex"><el-button type="primary" size="small" icon="Download" @click="exp">导出 Excel</el-button><el-button type="primary" size="small" icon="Printer" @click="print">导出 PDF</el-button></div></div>
        <Chart :option="opt" height="520px" />
      </div>
      <div class="card"><div class="card-title"><h3>议题优先级排序</h3></div>
        <el-table :data="sorted" size="small" height="520">
          <el-table-column type="index" label="排序" width="56" /><el-table-column prop="name" label="议题" />
          <el-table-column prop="fin" label="财务" width="60" align="center" /><el-table-column prop="imp" label="影响" width="60" align="center" />
          <el-table-column label="结论" width="100"><template #default="{ row }"><span class="pill" :class="row.lvl === '双重重大' ? 'err' : row.lvl === '重大' ? 'warn' : 'gray'">{{ row.lvl }}</span></template></el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>
<script setup>
import Chart from '../components/Chart.vue'
import { issues } from '../mock'
import { downloadText, toCSV } from '../utils'
const C = { E: '#43b02a', S: '#2f7fd8', G: '#e6a23c' }
const sorted = issues.map(i => ({ ...i, s: +(i.fin * 0.5 + i.imp * 0.5).toFixed(2), lvl: i.fin >= 3.5 && i.imp >= 3.5 ? '双重重大' : (i.fin >= 3.5 || i.imp >= 3.5) ? '重大' : '一般' })).sort((a, b) => b.s - a.s)
const opt = {
  tooltip: { formatter: p => `${p.data.name}<br/>财务重要性 ${p.data.value[0]}<br/>影响重要性 ${p.data.value[1]}` },
  legend: { data: ['环境', '社会', '治理'], top: 0 },
  grid: { left: 50, right: 30, top: 40, bottom: 50 },
  xAxis: { name: '财务重要性', nameLocation: 'middle', nameGap: 30, min: 2, max: 5, splitLine: { show: false } },
  yAxis: { name: '影响重要性', nameLocation: 'middle', nameGap: 34, min: 2, max: 5, splitLine: { show: false } },
  series: ['E', 'S', 'G'].map(d => ({
    name: { E: '环境', S: '社会', G: '治理' }[d], type: 'scatter', symbolSize: 18, itemStyle: { color: C[d], opacity: .9 },
    label: { show: true, position: 'right', fontSize: 11, formatter: p => p.data.name, color: '#303133' },
    data: issues.filter(i => i.dim === d).map(i => ({ name: i.name, value: [i.fin, i.imp] })),
    markArea: d === 'E' ? { silent: true, itemStyle: { color: 'rgba(67,176,42,.07)' }, data: [[{ xAxis: 3.5, yAxis: 3.5 }, { xAxis: 5, yAxis: 5 }]], label: { show: true, position: 'insideTopRight', formatter: '双重重大议题', color: '#2f7d1c' } } : undefined,
    markLine: d === 'E' ? { silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: '#c0c4cc' }, data: [{ xAxis: 3.5 }, { yAxis: 3.5 }], label: { show: false } } : undefined
  }))
}
function exp() { downloadText('双重实质性评估结果_2025.csv', toCSV(sorted, [['name', '议题'], ['dim', '分类'], ['fin', '财务重要性'], ['imp', '影响重要性'], ['s', '综合得分'], ['lvl', '结论']])) }
function print() { window.print() }
</script>
