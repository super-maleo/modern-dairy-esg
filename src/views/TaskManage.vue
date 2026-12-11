<template>
  <div class="page"><div class="card">
    <div class="toolbar"><span>任务名称：</span><el-input v-model="kw" placeholder="请输入" style="width:200px" clearable /><span>年度：</span><el-select v-model="yr" style="width:110px"><el-option label="2026" :value="2026" /><el-option label="2025" :value="2025" /></el-select><div class="sp"></div><el-button type="primary" icon="Search" @click="q = { kw, yr }">查询</el-button><el-button v-if="store.role.key === 'group'" type="primary" icon="Promotion" @click="open()">新建并下发任务</el-button></div>
    <el-table :data="list" border>
      <el-table-column type="index" label="序号" width="60" /><el-table-column prop="name" label="任务名称" min-width="220" /><el-table-column prop="tpl" label="使用模板" min-width="180" /><el-table-column prop="range" label="下发范围" width="110" />
      <el-table-column label="统计周期" width="100"><template #default="{ row }">{{ row.year }}-{{ String(row.months).padStart(2, '0') }}</template></el-table-column><el-table-column prop="deadline" label="截止时间" width="110" />
      <el-table-column label="完成情况（已提交/12）" width="200"><template #default="{ row }"><el-progress v-if="row.p != null" :percentage="row.p" /><span v-else class="muted">{{ row.open }} 开放填报</span></template></el-table-column>
      <el-table-column label="操作" width="120"><template #default="{ row }"><span v-if="row.p != null" class="link" @click="$router.push('/task/board')">进度</span><span v-else-if="store.role.key === 'group'" class="link" @click="revoke(row)">撤回</span></template></el-table-column>
    </el-table>
  </div>
  <FormDialog v-model="dlg" title="新建收资任务" :fields="fields" :data="cur" ok-text="下发" @save="issue" />
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { tasks, farms, centers } from '../mock'
import { statusOf, store } from '../store'
import { useList, audit } from '../crud'
const route = useRoute()
const kw = ref(''), yr = ref(2025), q = ref({ kw: '', yr: 2025 })
const sub = farms.filter(f => statusOf(f.id).idx > 0).length
const extra = useList('tasks-extra', [])
const base = tasks.map(t => ({ ...t, tpl: t.kind === 'carbon' ? '牧场组织碳活动数据模板' : '牧场 ESG 月度数据填报模板', range: '12 个牧场', p: t.done ? 100 : Math.round(sub / 12 * 100) }))
const list = computed(() => [...extra, ...base].filter(t => t.year === q.value.yr && (!q.value.kw || t.name.includes(q.value.kw))))
const tplL = useList('fill-tpls', [])
const fields = [
  { k: 'name', label: '任务名称', required: true, full: true },
  { k: 'tpl', label: '使用模板', type: 'select', required: true, options: () => (tplL.length ? tplL.filter(t => t.kind === 'a').map(t => t.n) : ['牧场 ESG 月度数据填报模板', '牧场组织碳活动数据模板']) },
  { k: 'range', label: '下发范围', type: 'select', options: ['12 个牧场', ...centers.map(c => c.name + '（4 个牧场）'), '集团职能部门'], def: '12 个牧场' },
  { k: 'months', label: '统计月份', type: 'number', min: 1, max: 12, def: 1 },
  { k: 'flow', label: '审批流程', type: 'select', options: ['牧场填报 → 运营中心审核 → 集团复核 → 锁定', '职能部门填报 → 集团复核 → 锁定'], def: '牧场填报 → 运营中心审核 → 集团复核 → 锁定' },
  { k: 'deadline', label: '截止时间', type: 'date', def: '2026-02-10' }
]
const dlg = ref(false), cur = ref({})
function open(tpl) { cur.value = { tpl: tpl || '牧场 ESG 月度数据填报模板', name: '2026年1月 ' + ((tpl || '').includes('碳') ? '组织碳活动数据填报' : 'ESG月度数据填报') }; dlg.value = true }
onMounted(() => { if (route.query.tpl && store.role.key === 'group') open(route.query.tpl) })
function issue(m) {
  if ([...extra, ...base].some(t => t.name === m.name)) return ElMessage.warning('同名任务已存在')
  extra.unshift({ ...m, id: 'X' + Date.now(), year: 2026, p: null, open: +m.months >= 12 ? '2027-01-01' : `2026-${String(+m.months + 1).padStart(2, '0')}-01` })
  audit('数据填报', '下发收资任务 ' + m.name, '-', m.range)
  ElMessage.success(`任务已下发至 ${m.range}，将于 ${extra[0].open} 月度结账后开放填报，待办同步推送 OA 与钉钉`)
}
async function revoke(r) { await ElMessageBox.confirm(`撤回“${r.name}”？尚未开放，撤回后不会推送待办。`, '撤回任务', { type: 'warning' }); extra.splice(extra.indexOf(r), 1); audit('数据填报', '撤回收资任务 ' + r.name) }
</script>
