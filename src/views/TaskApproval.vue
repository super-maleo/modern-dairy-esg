<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>我的审批 <small>{{ scopeText }}</small></h3></div>
    <el-tabs v-model="tab"><el-tab-pane :label="`待审批（${data.filter(a => a.status === '待审批').length}）`" name="待审批" /><el-tab-pane label="已处理" name="done" /></el-tabs>
    <el-table :data="list" border empty-text="暂无待审批事项">
      <el-table-column prop="id" label="单号" width="90" /><el-table-column prop="task" label="填报任务" min-width="200" /><el-table-column prop="org" label="提交单位" width="110" /><el-table-column prop="submitter" label="提交人" width="90" />
      <el-table-column prop="node" label="当前节点" width="120" /><el-table-column prop="time" label="提交时间" width="150" />
      <el-table-column label="校验预警" align="center" width="110"><template #default="{ row }"><span class="pill" :class="row.warn ? 'warn' : ''">{{ row.warn ? row.warn + ' 项警告' : '无' }}</span></template></el-table-column>
      <el-table-column label="状态" align="center" width="90"><template #default="{ row }"><span class="pill" :class="{ err: row.status === '已退回', gray: row.status === '已通过' }">{{ row.status }}</span></template></el-table-column>
      <el-table-column label="操作" width="90"><template #default="{ row }"><span class="link" @click="open(row)">{{ row.status === '待审批' ? '审核' : '查看' }}</span></template></el-table-column>
    </el-table>
  </div>
  <el-drawer v-model="dlg" :title="cur && cur.org + ' · ' + cur.task" size="66%">
    <template v-if="cur">
      <el-steps :active="cur.status === '已通过' && cur.node === '集团复核' ? 4 : cur.node === '集团复核' ? 2 : cur.status === '已通过' ? 2 : 1" finish-status="success" align-center style="margin-bottom:16px"><el-step title="牧场填报" :description="cur.submitter" /><el-step title="运营中心审核" :description="headOf(cur)" /><el-step title="集团复核" description="周婷" /><el-step title="锁定发布" /></el-steps>
      <div class="grid g4" v-if="cur.carbon && cur.taskId.endsWith('2025-12')" style="margin-bottom:12px">
        <div class="kpi" v-for="k in ckpi" :key="k.t"><div class="t">{{ k.t }}</div><div class="v">{{ fmt(k.v, k.p || 0) }}<small>{{ k.u }}</small></div><div class="m">{{ k.m }}</div></div>
      </div>
      <el-alert v-if="!cur.taskId.endsWith('2025-12')" type="info" :closable="false" :title="`${cur.task}：${cur.status}（${cur.time}）`" />
      <el-table v-else :data="rows" size="small" border :row-class-name="({ row }) => row.w ? 'r-warn' : ''">
        <el-table-column :label="cur.carbon ? '排放源 / 活动数据' : '指标'" min-width="180"><template #default="{ row }">{{ row.name || (row.src + ' · ' + row.item) }}</template></el-table-column>
        <el-table-column prop="unit" label="单位" width="64" />
        <el-table-column label="2024年12月" align="right" width="100"><template #default="{ row }">{{ fmt(row.last, row.prec) }}</template></el-table-column>
        <el-table-column label="本期" align="right" width="100"><template #default="{ row }"><b>{{ fmt(row.v, row.prec) }}</b></template></el-table-column>
        <el-table-column label="同比 / 环比" align="right" width="96"><template #default="{ row }"><span v-if="!row.last && row.v > 0" class="tag-up">新增</span><span v-else :class="row.w ? 'tag-up' : ''">{{ row.yoy > 0 ? '+' : '' }}{{ row.yoy.toFixed(1) }}%</span><div class="muted" v-if="row.prev">{{ pct(row.v, row.prev) > 0 ? '+' : '' }}{{ pct(row.v, row.prev).toFixed(1) }}%</div></template></el-table-column>
        <el-table-column v-if="cur.carbon" label="因子" width="100"><template #default="{ row }"><span class="muted">{{ row.fc }}</span></template></el-table-column>
        <el-table-column v-if="cur.carbon" label="tCO₂e" align="right" width="90"><template #default="{ row }">{{ fmt(row.calc(row.v), 1) }}</template></el-table-column>
        <el-table-column label="填报说明 / 佐证" min-width="190"><template #default="{ row }"><span v-if="row.w" class="tag-up">{{ row.note || '季节性/存栏结构变化，已核对源系统' }}</span><span class="link" style="margin-left:6px" @click="$trace(cur.carbon ? ({ diesel: 'E-ENE-002', gas: 'E-ENE-004', milking: 'E-GHG-004', heifer: 'E-GHG-004', herd: 'E-GHG-001', elec: 'E-GHG-002', pv: 'E-ENE-003' }[row.key] || 'E-GHG-003') : row.code, { org: cur.farmId, year: 2026, month: 1 })"><el-icon><Paperclip /></el-icon>溯源</span></template></el-table-column>
      </el-table>
      <div v-if="cur.carbon && rows.length" class="muted" style="font-size:12px;margin-top:6px">范围三另含类别5、6、7：{{ fmt(fm(cur).other, 1) }} tCO₂e。</div>
      <template v-if="cur.status === '待审批' && !store.role.readonly">
        <el-input v-model="opinion" type="textarea" :rows="3" placeholder="审核意见（退回时必填）" style="margin:16px 0" />
        <div class="flex"><el-button type="primary" @click="act('通过')">审核通过</el-button><el-button type="danger" plain @click="act('退回')">退回修改</el-button><el-button @click="act('加签')">加签</el-button></div>
      </template>
    </template>
  </el-drawer>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { approvals, fillRows, carbonRows, fmt, pct, farms, centers, orgName } from '../mock'
import { store, isSubmitted, submittedKey, decisions, decide, liveId } from '../store'
const tab = ref('待审批'), dlg = ref(false), cur = ref(null), opinion = ref('')
const k = store.role.key
const node = k === 'center' ? '运营中心审核' : '集团复核'
const scopeText = k === 'center' ? `${orgName(store.role.orgId)} · 仅辖区牧场 · 审核节点：运营中心审核` : '集团 · 全部运营中心 · 审核节点：集团复核'
const headOf = a => centers.find(c => c.id === a.centerId).head
// 本机演示中牧场填报人刚提交的任务 + 已持久化的审批决定
const D = decisions()
const live = ['T2025-12', 'C2025-12'].filter(t => isSubmitted(t, 'MD-F001')).map(t => {
  const sub = JSON.parse(localStorage.getItem(submittedKey(t, 'MD-F001'))), id = liveId(t), d = D[id]
  const centerDone = d && d.status === '已通过'
  const node = centerDone ? '集团复核' : '运营中心审核'
  const status = !d ? '待审批' : d.node === '集团复核' ? d.status : k === 'center' ? '已通过' : '待审批'
  return { id, taskId: t, task: t.startsWith('C') ? '2025年12月 组织碳活动数据填报' : '2025年12月 ESG月度数据填报', farmId: 'MD-F001', org: '和林牧场', centerId: 'OC01', submitter: '张建国', node, time: sub.at, status, live: sub, centerDone }
})
const inScope = a => k === 'group' ? true : a.centerId === store.role.orgId
const statics = approvals.map(a => D[a.id] ? { ...a, status: D[a.id].status } : a)
const isWarn = r => (r.last ? Math.abs(pct(r.v, r.last)) > 8 : r.v > 0 && r.unit === '起') || (r.prev && r.unit !== '头' && Math.abs(pct(r.v, r.prev)) > 10)
const rowsOf = a => {
  const base = a.taskId.startsWith('C') ? carbonRows(a.farmId).rows : fillRows(a.farmId)
  return base.map((r, i) => { const v = a.live ? a.live.rows[i].v : r.autoVal; return { ...r, v, yoy: r.last ? pct(v, r.last) : 0, w: 0, note: a.live ? a.live.rows[i].n : '' } }).map(r => ({ ...r, w: isWarn(r) }))
}
function warnOf(a) { return rowsOf(a).filter(r => r.w).length }
const data = ref(live.concat(statics).filter(a => inScope(a) && (a.status !== '待审批' || a.node === node) && !(k === 'group' && a.live && !a.centerDone)).map(a => ({ ...a, warn: a.taskId.endsWith('2025-12') ? warnOf(a) : a.warn, carbon: a.taskId.startsWith('C') })))
const list = computed(() => data.value.filter(a => tab.value === '待审批' ? a.status === '待审批' : a.status !== '待审批'))
const rows = computed(() => cur.value && cur.value.taskId.endsWith('2025-12') ? rowsOf(cur.value) : [])
const ckpi = computed(() => {
  const f = farms.find(x => x.id === cur.value.farmId), m = f.m25[11], y = f.m24[11]
  return [{ t: '本月范围一、二合计', v: m.total, u: 'tCO₂e', m: `2024年12月 ${fmt(y.total)}，同比 ${pct(m.total, y.total).toFixed(1)}%` }, { t: '范围一', v: m.s1, u: 'tCO₂e', m: '肠道 ' + fmt(m.ent) }, { t: '范围二', v: m.s2, u: 'tCO₂e', m: '电网因子 v2025' }, { t: '单位矫正乳碳排放强度', v: m.total / m.fpcm, p: 3, u: '', m: `2024年12月 ${(y.total / y.fpcm).toFixed(3)}` }]
})
const fm = a => farms.find(x => x.id === a.farmId).m25[11]
function open(r) { cur.value = r; opinion.value = ''; dlg.value = true }
function act(a) {
  if (a === '退回' && !opinion.value) return ElMessage.warning('退回须填写审核意见')
  if (a === '通过' || a === '退回') { cur.value.status = a === '通过' ? '已通过' : '已退回'; decide(cur.value.id, { status: cur.value.status, node, by: store.role.user, opinion: opinion.value }) }
  if (cur.value.live && a === '退回') localStorage.removeItem(submittedKey(cur.value.taskId, cur.value.farmId))
  dlg.value = false
  ElMessage.success(a === '通过' ? (node === '运营中心审核' ? '已通过，流转至集团复核（周婷）' : '复核通过，数据已锁定') : `已${a}，审批轨迹已留痕`)
}
</script>
<style scoped>:deep(.r-warn){background:var(--c-fffaf0)}</style>
