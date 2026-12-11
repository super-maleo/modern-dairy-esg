<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>审计日志</h3><el-button type="primary" icon="Download" @click="exp">导出审计日志</el-button></div>
    <div class="toolbar"><el-select v-model="type" style="width:140px"><el-option label="全部类型" value="" /><el-option v-for="t in types" :key="t" :label="t" :value="t" /></el-select><el-input v-model="kw" placeholder="操作人 / 对象" style="width:200px" prefix-icon="Search" /><el-date-picker type="daterange" start-placeholder="开始" end-placeholder="结束" style="width:260px" /></div>
    <el-table :data="list" border size="small">
      <el-table-column prop="t" label="时间" width="160" /><el-table-column prop="u" label="操作人" width="200" /><el-table-column prop="type" label="类型" width="100" /><el-table-column prop="obj" label="对象" min-width="200" />
      <el-table-column prop="b" label="前值" width="120" /><el-table-column prop="a" label="后值" width="120" /><el-table-column prop="ip" label="IP / 终端" width="160" />
    </el-table>
  </div></div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { downloadText, toCSV } from '../utils'
import { useList } from '../crud'
const live = useList('audit')
const types = ['登录', '数据填报', '数据审核', '配置变更', '导出', '接口']
const type = ref(''), kw = ref('')
const all = [
  { t: '2026-01-08 13:21:05', u: '周婷（集团ESG管理员）', type: '导出', obj: '证据包 E-GHG-002 2025', b: '-', a: '-', ip: '10.12.3.45 / PC' },
  { t: '2026-01-08 13:02:11', u: '张建国（牧场填报人）', type: '数据填报', obj: '柴油 / 和林牧场 / 2025-12（碳活动数据）', b: '-', a: '95.43 吨', ip: '10.31.2.17 / PC' },
  { t: '2026-01-08 12:55:40', u: '刘敏（运营中心审核人）', type: '数据审核', obj: '2025年12月 ESG月报 / 塞北牧场', b: '待审核', a: '通过', ip: '10.12.8.21 / PC' },
  { t: '2026-01-08 11:30:02', u: '系统管理员', type: '配置变更', obj: '校验规则 R-010 同比阈值', b: '10%', a: '8%', ip: '10.12.0.8 / PC' },
  { t: '2026-01-08 10:00:00', u: 'EAM 接口', type: '接口', obj: '电表读数增量 1,302 条', b: '-', a: '成功', ip: 'MQ' },
  { t: '2026-01-08 09:12:33', u: '鉴证机构-陈审（只读）', type: '登录', obj: 'SSO 登录（外部协同账号）', b: '-', a: '成功', ip: '外网 / PC' },
  { t: '2025-01-05 17:45:09', u: '周婷（集团ESG管理员）', type: '配置变更', obj: '电网排放因子 2025 年起适用版本', b: 'EF-ELE-000 v2024', a: 'EF-ELE-001 v2025', ip: '10.12.3.45 / PC' }
]
const list = computed(() => [...live, ...all].filter(x => (!type.value || x.type === type.value) && (!kw.value || (x.u + x.obj).includes(kw.value))))
function exp() { downloadText('审计日志.csv', toCSV(list.value, [['t', '时间'], ['u', '操作人'], ['type', '类型'], ['obj', '对象'], ['b', '前值'], ['a', '后值'], ['ip', '终端']])) }
</script>
