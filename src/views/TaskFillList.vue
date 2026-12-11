<template>
  <div class="page"><div class="card">
    <el-tabs v-model="tab"><el-tab-pane label="待填报" name="a" /><el-tab-pane label="已填报" name="b" /></el-tabs>
    <div class="toolbar"><span>填报单位：</span><el-select :model-value="farm.name" disabled style="width:160px" /><span>填报年度：</span><el-select v-model="yr" style="width:120px"><el-option label="2026" :value="2026" /><el-option label="2025" :value="2025" /></el-select><div class="sp"></div><el-button type="primary" icon="Search" @click="yra = yr">查询</el-button><el-button type="info" icon="Refresh" @click="yr = yra = 2025">重置</el-button></div>
    <el-table :data="list" border>
      <el-table-column type="index" label="序号" width="60" align="center" />
      <el-table-column prop="name" label="填报任务" min-width="220" />
      <el-table-column label="表单类型" width="140"><template #default="{ row }"><span class="pill" :class="row.kind === 'carbon' ? 'blue' : ''">{{ row.kind === 'carbon' ? '碳活动数据（按排放源）' : 'ESG 月度指标' }}</span></template></el-table-column>
      <el-table-column label="填报单位" width="110"><template #default>{{ farm.name }}</template></el-table-column>
      <el-table-column label="期间" width="100" align="center"><template #default="{ row }">{{ row.year }}年{{ row.months }}月</template></el-table-column>
      <el-table-column prop="deadline" label="截止时间" width="110" align="center" />
      <el-table-column label="条目数" width="80" align="center"><template #default="{ row }">{{ row.kind === 'carbon' ? 11 : 13 }}</template></el-table-column>
      <el-table-column label="任务状态" width="140" align="center"><template #default="{ row }"><span class="pill" :class="{ gray: row.st === '待填报', blue: row.st.startsWith('审核') }">{{ row.st }}</span></template></el-table-column>
      <el-table-column label="操作" width="120"><template #default="{ row }"><span v-if="row.notOpen" class="muted">{{ row.notOpen }} 开放</span><span v-else class="link" @click="$router.push((row.kind === 'carbon' ? '/carbon/filling/' : '/task/filling/') + row.id)"><el-icon><Edit /></el-icon> {{ row.st === '待填报' ? '填报' : '查看' }}</span></template></el-table-column>
    </el-table>
  </div></div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { tasks, farms } from '../mock'
import { store, isSubmitted, decisions, liveId } from '../store'
import { useList } from '../crud'
const tab = ref('a'), yr = ref(2025), yra = ref(2025)
const extra = useList('tasks-extra', [])
const farm = computed(() => farms.find(f => f.id === store.role.orgId) || farms[0])
const stage = id => { const d = decisions()[liveId(id)]; return !d ? '审核中（运营中心）' : d.node === '集团复核' ? '已锁定' : '审核中（集团复核）' }
const list = computed(() => [...extra.filter(t => !t.range.includes('职能') && (t.range.startsWith('12') || t.range.startsWith(farm.value.center))).map(t => ({ ...t, kind: t.tpl.includes('碳') ? 'carbon' : 'esg', st: '未开始', notOpen: t.open })), ...tasks.map(t => ({ ...t, st: t.done ? '已锁定' : isSubmitted(t.id, farm.value.id) ? stage(t.id) : '待填报' }))].filter(t => t.year === yra.value && (tab.value === 'a') === (t.st === '待填报' || t.st === '未开始')))
</script>
