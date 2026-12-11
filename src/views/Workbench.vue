<template>
  <div class="page">
    <div class="grid g4">
      <div v-for="q in quick" :key="q.t" class="quick card" @click="$router.push(q.to)">
        <div class="qi"><el-icon size="24"><component :is="q.icon" /></el-icon></div>
        <div><div class="qt">{{ q.t }}</div><div class="muted">{{ q.s }}</div></div>
      </div>
    </div>
    <div class="grid" style="grid-template-columns:2fr 1fr">
      <div class="card">
        <div class="card-title"><h3>我的待办 <span class="pill">统一待办 · 已同步 OA</span></h3><span class="link" @click="$router.push('/sys/message')">查看全部</span></div>
        <el-table :data="todos" :show-header="false" empty-text="暂无待办">
          <el-table-column width="40"><template #default="{ row }"><el-icon :color="row.c"><component :is="row.i" /></el-icon></template></el-table-column>
          <el-table-column prop="t"><template #default="{ row }"><span class="link" @click="$router.push(row.to)">{{ row.t }}</span></template></el-table-column>
          <el-table-column prop="from" width="120"><template #default="{ row }"><span class="muted">{{ row.from }}</span></template></el-table-column>
          <el-table-column width="110"><template #default="{ row }"><span class="pill" :class="row.due.includes('今天') ? 'err' : 'warn'">{{ row.due }}</span></template></el-table-column>
        </el-table>
      </div>
      <div class="card">
        <div class="card-title"><h3>公告</h3></div>
        <div v-for="n in notices" :key="n.t" class="notice" @click="nt = n"><span class="dot"></span><span class="nt link">{{ n.t }}</span><span class="muted">{{ n.d }}</span></div>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><h3>订阅指标 <small>{{ orgName(org) }} · 2025 年度（截至 12-31）</small></h3><el-button size="small" icon="Setting" v-if="!store.role.readonly" @click="openSub">管理订阅</el-button></div>
      <el-table :data="subs">
        <el-table-column label="指标" prop="name" min-width="180"><template #default="{ row }"><span class="link" @click="$trace(row.code, { org })">{{ row.name }}</span></template></el-table-column>
        <el-table-column label="单位" prop="unit" width="140" />
        <el-table-column label="2024年" align="right"><template #default="{ row }">{{ fmt(row.last, row.prec) }}</template></el-table-column>
        <el-table-column label="2025年" align="right"><template #default="{ row }"><b>{{ fmt(row.value, row.prec) }}</b></template></el-table-column>
        <el-table-column label="同比" align="right" width="90"><template #default="{ row }"><span :class="row.good ? 'tag-down' : 'tag-up'">{{ row.yoy > 0 ? '+' : '' }}{{ row.yoy.toFixed(1) }}{{ row.unit === '%' ? 'pct' : '%' }}</span></template></el-table-column>
        <el-table-column label="2025年目标" align="right"><template #default="{ row }">{{ row.target != null ? (row.lower ? '≤ ' : '≥ ') + (row.target >= 1000 ? fmt(row.target) : row.target) : '-' }}</template></el-table-column>
        <el-table-column label="目标差距" align="center" width="100"><template #default="{ row }"><span v-if="row.target == null" class="muted">未设置</span><span v-else-if="row.ok" class="pill">已达成</span><span v-else class="pill err">未达成</span></template></el-table-column>
      </el-table>
    </div>
    <el-dialog v-model="subDlg" title="管理订阅指标" width="760px" append-to-body>
      <div class="flex" style="margin-bottom:10px"><el-input v-model="kw" placeholder="搜索指标名称 / 编码" prefix-icon="Search" style="width:260px" clearable /><el-select v-model="dim" style="width:120px"><el-option label="全部维度" value="" /><el-option v-for="d in ['E', 'S', 'G']" :key="d" :label="d" :value="d" /></el-select><span class="muted">已选 {{ sel.length }} 项，订阅指标展示于工作台，并在数据发布、目标偏离时推送消息</span></div>
      <el-table ref="subTbl" :data="cands" max-height="380" size="small" row-key="code" @selection-change="s => sel = s.map(x => x.code)">
        <el-table-column type="selection" width="40" reserve-selection /><el-table-column prop="code" label="编码" width="110" /><el-table-column prop="name" label="指标" min-width="180" /><el-table-column prop="dim" label="维度" width="60" /><el-table-column prop="unit" label="单位" width="140" />
        <el-table-column label="2025 年" align="right" width="130"><template #default="{ row }">{{ fmt(indVal(row.code, org, 2025), row.prec) }}</template></el-table-column>
      </el-table>
      <template #footer><el-button @click="subDlg = false">取消</el-button><el-button type="primary" :disabled="!sel.length" @click="saveSub">保存订阅</el-button></template>
    </el-dialog>
    <el-dialog :model-value="!!nt" @update:model-value="nt = null" :title="nt && nt.t" width="560px" append-to-body>
      <p class="muted">发布：集团ESG部，{{ nt && nt.d }}</p><p style="line-height:1.9">{{ nt && nt.body }}</p>
    </el-dialog>
  </div>
</template>
<script setup>
import { computed, ref, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { audit, useList } from '../crud'
import { indicators, targets, indVal, fmt, pct, orgName, approvals, farms } from '../mock'
import { indTarget, lowerBetter } from '../indTargets'
import { store, can, isSubmitted, decisions, liveId, statusOf } from '../store'
const org = computed(() => store.role.orgId)
const quick = computed(() => [
  { t: '数据收集', s: store.role.key === 'farm' ? '当期 2025年12月 · 2 张表' : '当期 2025年12月', icon: 'EditPen', to: store.role.key === 'farm' ? '/task/fill' : '/task/board' },
  { t: '数据看板', s: '数据截至 2025-12-31', icon: 'DataBoard', to: '/analysis/board' },
  { t: '数据分析', s: '报表分析 · 可视化分析', icon: 'TrendCharts', to: '/analysis/report' },
  { t: '文档管理', s: '制度、报告、凭证', icon: 'FolderOpened', to: '/knowledge' }
].filter(q => can(q.to)))
const todos = computed(() => {
  const k = store.role.key, D = decisions()
  const pend = a => !D[a.id] && a.status === '待审批'
  const live = ['T2025-12', 'C2025-12'].filter(t => isSubmitted(t, 'MD-F001')).map(t => ({ id: liveId(t), t, d: D[liveId(t)] }))
  const nm = t => t.startsWith('C') ? '2025年12月 组织碳活动数据填报' : '2025年12月 ESG月度数据填报'
  if (k === 'farm') return [
    ...(isSubmitted('T2025-12', 'MD-F001') ? [] : [{ t: '【待填报】2025年12月 ESG月度数据填报（和林牧场）', from: 'ESG系统', due: '剩余 2 天', i: 'EditPen', c: '#43b02a', to: '/task/filling/T2025-12' }]),
    ...(isSubmitted('C2025-12', 'MD-F001') ? [] : [{ t: '【待填报】2025年12月 组织碳活动数据填报（和林牧场）', from: 'ESG系统', due: '剩余 2 天', i: 'Cloudy', c: '#43b02a', to: '/carbon/filling/C2025-12' }]),
    { t: '【案例】2025 年度 ESG 实践案例补充材料', from: '知识库', due: '剩余 10 天', i: 'Collection', c: '#3aa6a0', to: '/knowledge' }]
  if (k === 'center') return live.filter(x => !x.d).map(x => ({ t: `【待审批】和林牧场 · ${nm(x.t)}`, from: 'OA统一待办', due: '剩余 2 天', i: 'Stamp', c: '#2f7fd8', to: '/task/approval' }))
    .concat(approvals.filter(a => pend(a) && a.node === '运营中心审核' && a.centerId === 'OC01').map(a => ({ t: `【待审批】${a.org} · ${a.task}`, from: 'OA统一待办', due: '剩余 2 天', i: 'Stamp', c: '#2f7fd8', to: '/task/approval' })))
    .concat(farms.filter(f => f.centerId === 'OC01').map(f => statusOf(f.id)).filter(s => s.idx === 0).map(s => ({ t: `【催报】${s.name} 尚未提交 2025年12月月报`, from: '任务看板', due: '剩余 2 天', i: 'Bell', c: '#e6a23c', to: '/task/board' })))
  if (k === 'assure') return [
    { t: '【鉴证】2025 年度范围二排放抽样（E-GHG-002）证据包查阅', from: '鉴证问题跟踪', due: '剩余 11 天', i: 'View', c: '#909399', to: '/data/lineage/E-GHG-002' },
    { t: '【鉴证】《2025 ESG报告》4.2 温室气体排放批注回复确认', from: '报告协同', due: '剩余 11 天', i: 'ChatLineSquare', c: '#909399', to: '/report/editor?id=R-2025-ESG&ch=c4_2' }]
  return live.filter(x => x.d && x.d.status === '已通过' && x.d.node === '运营中心审核').map(x => ({ t: `【待复核】和林牧场 · ${nm(x.t)}`, from: 'OA统一待办', due: '剩余 2 天', i: 'Stamp', c: '#2f7fd8', to: '/task/approval' }))
    .concat(approvals.filter(a => pend(a) && a.node === '集团复核').map(a => ({ t: `【待复核】${a.org} · ${a.task}`, from: 'OA统一待办', due: '剩余 2 天', i: 'Stamp', c: '#2f7fd8', to: '/task/approval' })))
    .concat([{ t: '【报告】《2025 环境、社会及管治报告》2.4、5.3 章节待审核', from: '报告协同', due: '剩余 7 天', i: 'Document', c: '#3aa6a0', to: '/report/editor?id=R-2025-ESG&ch=c2_4' }])
})
const notices = [
  { t: '关于报送 2025 年 12 月 ESG 月度数据的通知（截止 1 月 10 日）', d: '2026-01-02', body: '各运营中心、牧场：2025 年 12 月 ESG 月度数据与组织碳活动数据填报任务已下发，请于 1 月 10 日前完成填报并提交运营中心审核。系统已预置同期值与环比值，超出校验阈值的数据须填写说明并上传凭证。' },
  { t: '第三方鉴证机构入场安排（2025 年 12 月 15 日至 2026 年 3 月 31 日）', d: '2025-12-12', body: '鉴证机构将以只读账号登录系统，按授权范围查阅 2025 年已锁定月度数据（年末数据锁定后补充抽样）、下钻凭证并导出证据包。各单位请指定对接人，在 2 个工作日内回复鉴证问题。' },
  { t: '月度数据锁定后变更须走期间调整单', d: '2025-12-10', body: '2025 年 1–11 月数据已按月复核锁定，12 月数据于 1 月 10 日报送截止后复核锁定。锁定后如需更正，请在“数据报表”中发起期间调整单，经审批后重算并保留变更痕迹。' },
  { t: '排放因子库更新：电网因子 2025 年起切换至 v2025', d: '2025-01-05', body: '全国电网平均排放因子更新为 0.5366 tCO₂/MWh（EF-ELE-001 v2025），自 2025 年度核算起适用；2024 年及以前年度仍沿用 v2024（0.5703），历史数据不追溯调整。' }
]
const nt = ref(null)
const DEF = ['E-GHG-006', 'E-GHG-005', 'E-ENE-001', 'E-WAT-002', 'E-WST-001', 'S-ANI-003']
const subKey = () => 'md-esg-subs-' + store.role.key
const pickRef = ref(JSON.parse(localStorage.getItem(subKey()) || 'null') || DEF)
const subDlg = ref(false), kw = ref(''), dim = ref(''), sel = ref([]), subTbl = ref()
const cands = computed(() => indicators.filter(i => i.fn && (!dim.value || i.dim === dim.value) && (!kw.value || (i.name + i.code).includes(kw.value))))
async function openSub() { kw.value = ''; dim.value = ''; subDlg.value = true; await nextTick(); subTbl.value.clearSelection(); indicators.filter(i => pickRef.value.includes(i.code)).forEach(r => subTbl.value.toggleRowSelection(r, true)) }
function saveSub() { pickRef.value = indicators.filter(i => sel.value.includes(i.code)).map(i => i.code); localStorage.setItem(subKey(), JSON.stringify(pickRef.value)); audit('配置变更', '工作台订阅指标', '-', pickRef.value.length + ' 项'); subDlg.value = false; ElMessage.success('订阅已更新') }
const better = { 'E-WST-001': 1, 'S-ANI-003': 1 }
const subs = computed(() => pickRef.value.map(c => {
  const i = indicators.find(x => x.code === c), value = indVal(c, org.value, 2025), last = indVal(c, org.value, 2024), tv = indTarget(c, org.value, 2025), lw = lowerBetter(c)
  const y = i.unit === '%' ? value - last : pct(value, last)
  return { ...i, value, last, yoy: y, good: better[c] ? y >= 0 : y <= 0, target: tv, lower: lw, ok: tv == null ? null : (lw ? value <= tv : value >= tv) }
}))
</script>
<style scoped>
.quick{display:flex;align-items:center;gap:16px;cursor:pointer;transition:.2s;margin-bottom:12px}
.quick:hover{box-shadow:0 4px 16px var(--c-a-67-176-42-18)}
.qi{width:52px;height:52px;border-radius:10px;background:var(--md-act);color:var(--c-white);display:flex;align-items:center;justify-content:center}
.qt{font-size:17px;font-weight:700;margin-bottom:4px}
.notice{cursor:pointer;display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px dashed var(--c-eee);font-size:13px}
.notice .nt{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dot{width:6px;height:6px;border-radius:50%;background:var(--md-green);flex:none}
</style>
