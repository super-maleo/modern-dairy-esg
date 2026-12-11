<template>
  <div class="page"><div class="card">
    <el-tabs v-model="tab"><el-tab-pane label="填报模板" name="a" /><el-tab-pane label="案例模板" name="b" /></el-tabs>
    <div class="toolbar"><span>模板名称：</span><el-input v-model="kw" placeholder="请输入" style="width:200px" clearable /><div class="sp"></div><el-button type="primary" icon="Search" @click="kwa = kw">查询</el-button><el-button v-if="admin" type="primary" icon="Plus" @click="edit()">新增模板</el-button></div>
    <el-table :data="list" border>
      <el-table-column type="index" label="序号" width="60" /><el-table-column prop="n" label="模板名称" min-width="240" /><el-table-column prop="scope" label="适用组织" /><el-table-column label="指标数" align="center" width="90"><template #default="{ row }">{{ row.items.length }}</template></el-table-column>
      <el-table-column prop="cycle" label="统计周期" width="100" /><el-table-column prop="ref" label="来源" width="140" /><el-table-column prop="t" label="更新时间" width="120" />
      <el-table-column label="操作" width="220"><template #default="{ row }"><span class="link" @click="edit(row, !admin)">{{ admin ? '编辑' : '查看' }}</span><template v-if="admin">&nbsp;&nbsp;<span class="link" @click="copy(row)">复制复用</span><template v-if="row.task">&nbsp;&nbsp;<span class="link" @click="$router.push('/task/manage?tpl=' + encodeURIComponent(row.n))">生成收资任务</span></template></template></template></el-table-column>
    </el-table>
  </div>
  <FormDialog v-model="dlg" :title="ro ? '查看模板' : cur.n ? '编辑模板' : '新增模板'" :fields="fields" :data="cur" :readonly="ro" width="820px" @save="save" />
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { fillRows, carbonRows, indicators } from '../mock'
import { store } from '../store'
import { useList, audit, nowStr } from '../crud'
const admin = store.role.key === 'group'
const esgItems = fillRows().map(r => `${r.code} ${r.name}`), cItems = carbonRows().rows.map(r => `${r.src}：${r.item}`)
const seed = [
  { n: '牧场 ESG 月度数据填报模板', kind: 'a', scope: '全部牧场', items: esgItems, cycle: '月度', ref: '复用 2024 模板', t: '2025-11-30', task: 'esg' },
  { n: '牧场组织碳活动数据模板', kind: 'a', scope: '全部牧场', items: cItems, cycle: '月度', ref: '按排放源台账生成', t: '2025-11-28', task: 'carbon' },
  { n: 'ESG 年报数据收集模板（集团职能）', kind: 'a', scope: '集团职能部门', items: indicators.filter(i => /^[SG]-/.test(i.code)).map(i => `${i.code} ${i.name}`), cycle: '年度', ref: '复用 2024 模板', t: '2025-12-01', task: 'annual' },
  { n: '供应商 ESG 准入问卷', kind: 'a', scope: 'SRM 供应商', items: ['环境管理体系认证', '温室气体排放数据', '用工合规承诺', '安全事故记录', '商业道德承诺'], cycle: '年度', ref: '新建', t: '2025-10-15' },
  { n: 'ESG 实践案例模板（5W1H）', kind: 'b', scope: '全部组织', items: ['案例名称', '提报单位', '核心议题', 'What 案例概述', 'Why 背景与动因', 'Who 参与主体', 'When 实施周期', 'Where 实施范围', 'How 主要做法', '量化成效', '佐证材料'], cycle: '年度', ref: '复用 2024 模板', t: '2025-12-02' }
]
const tpls = useList('fill-tpls', seed)
const tab = ref('a'), kw = ref(''), kwa = ref('')
const list = computed(() => tpls.filter(t => t.kind === tab.value && (!kwa.value || t.n.includes(kwa.value))))
const fields = [{ k: 'n', label: '模板名称', required: true, full: true }, { k: 'scope', label: '适用组织', type: 'select', create: true, options: ['全部牧场', '集团职能部门', 'SRM 供应商', '全部组织'] }, { k: 'cycle', label: '统计周期', type: 'select', options: ['月度', '季度', '年度'] },
  { k: 'items', label: '模板条目', type: 'select', multiple: true, create: true, full: true, options: [...esgItems, ...cItems, ...indicators.map(i => `${i.code} ${i.name}`)] }]
const dlg = ref(false), cur = ref({}), ro = ref(false), orig = ref(null)
function edit(r, view) { ro.value = !!view; orig.value = r || null; cur.value = r ? JSON.parse(JSON.stringify(r)) : { kind: tab.value, scope: '全部牧场', cycle: '月度', items: [] }; dlg.value = true }
function save(m) { m.t = nowStr().slice(0, 10); if (orig.value) Object.assign(orig.value, m); else tpls.push({ ...m, ref: '新建' }); audit('配置变更', '填报模板 ' + m.n, '-', m.items.length + ' 项'); ElMessage.success('模板已保存') }
function copy(r) { tpls.push({ ...JSON.parse(JSON.stringify(r)), n: r.n.replace(/（副本\d*）$/, '') + '（副本）', ref: '复制自 ' + r.n, t: nowStr().slice(0, 10), task: r.task }); ElMessage.success('已复制，可在副本基础上调整条目') }
</script>
