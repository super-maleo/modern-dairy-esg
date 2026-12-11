<template>
  <div class="page">
    <div class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="目标设置与跟踪" name="t">
          <div class="grid" style="grid-template-columns:1.3fr 1fr">
            <div><div class="card-title"><h3>集团减排路径 </h3></div><Chart :option="path" height="300px" /></div>
            <div><div class="card-title"><h3>目标完成情况</h3></div>
              <div v-for="t in shownTargets" :key="t.id" class="tk">
                <div class="flex"><b>{{ t.org }} {{ t.year }} 年</b><span class="muted">{{ t.kind }}目标 ≤ {{ t.value }}</span><span class="pill" :class="st(t).c" style="margin-left:auto">{{ st(t).t }}</span></div>
                <el-progress :percentage="st(t).p" :status="st(t).c === 'err' ? 'exception' : st(t).c === '' ? 'success' : 'warning'" :format="() => st(t).a" />
              </div>
            </div>
          </div>
          <div class="card-title" style="margin-top:8px"><h3>减排目标</h3><el-button v-if="isGroup" type="primary" icon="Plus" @click="editT()">新增目标</el-button></div>
          <el-table :data="shownTargets" border size="small">
            <el-table-column prop="org" label="组织" width="150" /><el-table-column prop="kind" label="类型" width="70" /><el-table-column prop="scopeTxt" label="覆盖范围" width="120" /><el-table-column prop="method" label="设定方法" min-width="170" />
            <el-table-column label="基准" width="130" align="right"><template #default="{ row }">{{ row.base }}（{{ row.baseYear }}）</template></el-table-column>
            <el-table-column prop="year" label="目标年" width="75" /><el-table-column label="下降幅度" width="85" align="right"><template #default="{ row }">{{ row.cut }}%</template></el-table-column>
            <el-table-column label="目标值" width="85" align="right"><template #default="{ row }"><b>{{ row.value }}</b></template></el-table-column>
            <el-table-column label="实际" width="85" align="right"><template #default="{ row }">{{ act(row) ? act(row).toFixed(3) : '-' }}</template></el-table-column>
            <el-table-column prop="unit" label="单位" width="140" /><el-table-column label="状态" width="80"><template #default="{ row }"><span class="pill">{{ row.status }}</span></template></el-table-column>
            <el-table-column v-if="isGroup" label="操作" width="100"><template #default="{ row }"><span class="link" @click="editT(row)">编辑</span> <span class="link" @click="delT(row)">删除</span></template></el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane :label="`减排项目（${projs.length}）`" name="p">
          <div class="grid g4" style="margin-bottom:12px">
            <div class="kpi"><div class="t">已投运项目 2025 年减排</div><div class="v">{{ fmt(sumE('已投运')) }}<small>tCO₂e</small></div><div class="m">占{{ scopeName }} 2025 年排放 {{ (sumE('已投运') / P25.total * 100).toFixed(2) }}%</div></div>
            <div class="kpi"><div class="t">实施中 / 待立项 预计年减排</div><div class="v">{{ fmt(sumE('实施中') + sumE('立项审批中')) }}<small>tCO₂e</small></div><div class="m">{{ projs.filter(p => ['实施中', '立项审批中'].includes(p.status)).length }} 个项目</div></div>
            <div class="kpi"><div class="t">累计投资</div><div class="v">{{ fmt(projs.reduce((a, p) => a + p.invest, 0)) }}<small>万元</small></div></div>
            <div class="kpi"><div class="t">平均单位减排成本</div><div class="v">{{ fmt(avgCost) }}<small>元/tCO₂e</small></div><div class="m"></div></div>
          </div>
          <div class="toolbar">
            <el-select v-model="fType" style="width:150px"><el-option label="全部类型" value="" /><el-option v-for="t in projTypes" :key="t" :value="t" /></el-select>
            <el-select v-model="fSt" style="width:130px"><el-option label="全部状态" value="" /><el-option v-for="t in stList" :key="t" :value="t" /></el-select>
            <div style="margin-left:auto" class="flex"><el-button type="primary" icon="Download" @click="expP">导出</el-button><el-button v-if="!ro" type="primary" icon="Plus" @click="editP()">录入减排项目</el-button></div>
          </div>
          <el-table :data="plist" border size="small">
            <el-table-column label="项目" min-width="230"><template #default="{ row }"><span class="link" @click="editP(row, true)">{{ row.name }}</span><div class="muted">{{ row.id }}，关联排放源：{{ row.src }}</div></template></el-table-column>
            <el-table-column prop="farm" label="实施牧场" width="100" /><el-table-column prop="type" label="类型" width="110" />
            <el-table-column label="状态" width="100"><template #default="{ row }"><span class="pill" :class="{ warn: row.status === '立项审批中', blue: row.status === '实施中', gray: row.status === '已退回' }">{{ row.status }}</span></template></el-table-column>
            <el-table-column label="年减排量 tCO₂e" width="120" align="right"><template #default="{ row }"><b>{{ fmt(row.e, 1) }}</b></template></el-table-column>
            <el-table-column label="投资 万元" width="90" align="right"><template #default="{ row }">{{ fmt(row.invest) }}</template></el-table-column>
            <el-table-column label="年运营成本变化" width="120" align="right"><template #default="{ row }"><span :class="row.opex < 0 ? 'tag-down' : 'tag-up'">{{ row.opex > 0 ? '+' : '' }}{{ fmt(row.opex) }} 万元</span></template></el-table-column>
            <el-table-column label="单位减排成本" width="120" align="right"><template #default="{ row }">{{ fmt(unitCost(row)) }} 元/t</template></el-table-column>
            <el-table-column label="回收期" width="80" align="right"><template #default="{ row }">{{ payback(row) ? payback(row).toFixed(1) + ' 年' : '-' }}</template></el-table-column>
            <el-table-column prop="start" label="投运日期" width="100" />
            <el-table-column label="操作" width="140" fixed="right"><template #default="{ row }">
              <template v-if="isGroup && row.status === '立项审批中'"><span class="link" @click="approve(row, true)">批准立项</span> <span class="link" @click="approve(row, false)">退回</span></template>
              <template v-else-if="canP(row)"><span class="link" @click="editP(row)">编辑</span> <span class="link" v-if="row.status === '实施中'" @click="commission(row)">登记投运</span></template>
              <span v-else class="link" @click="editP(row, true)">查看</span>
            </template></el-table-column>
          </el-table>
          
        </el-tab-pane>

        <el-tab-pane label="减排模拟" name="s">
          <div class="grid" style="grid-template-columns:1fr 1fr">
            <div>
              <div class="card-title"><h3>情景参数</h3></div>
              <div class="sim" v-for="s in sims" :key="s.k"><span>{{ s.t }}</span><el-slider v-model="s.v" :max="s.max" :step="s.step" show-input size="small" /></div>
            </div>
            <div>
              <div class="card-title"><h3>模拟结果</h3></div>
              <div class="res"><div><small>预计年减排量</small><b>{{ fmt(simE) }}</b> tCO₂e</div><div><small>占 2025 年排放</small><b>{{ (simE / P25.total * 100).toFixed(2) }}</b> %</div><div><small>模拟后碳强度（2030 年目标 0.77）</small><b>{{ ((P25.total - simE) / P25.fpcm).toFixed(3) }}</b></div></div>
              <el-table :data="simRows" border size="small" style="margin-top:12px">
                <el-table-column prop="t" label="措施" /><el-table-column label="年减排 tCO₂e" align="right"><template #default="{ row }">{{ fmt(row.e) }}</template></el-table-column>
                <el-table-column label="投资 万元" align="right"><template #default="{ row }">{{ fmt(row.capex) }}</template></el-table-column><el-table-column label="单位减排成本 元/t" align="right"><template #default="{ row }">{{ row.e ? fmt(row.cost) : '-' }}</template></el-table-column>
              </el-table>
              <div class="tip"><el-button v-if="!ro" size="small" @click="toProject">转为项目草稿</el-button></div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
    <FormDialog v-model="tDlg" :title="tCur.id ? '编辑减排目标' : '新增减排目标'" :fields="tFields" :data="tCur" @save="saveT" />
    <FormDialog v-model="pDlg" :title="pRo ? '减排项目详情' : pCur.id ? '编辑减排项目' : '录入减排项目'" :fields="pFields" :data="pCur" :readonly="pRo" width="820px" @save="saveP" />
  </div>
</template>
<script setup>
import { ref, computed, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import Chart from '../components/Chart.vue'
import FormDialog from '../components/FormDialog.vue'
import { farms, centers, fmt, period, farmsOf, orgName } from '../mock'
import { BASE_INT, targetSeed, actualIntensity, actualCh4, projectSeed, projTypes, models, unitCost, payback } from '../carbonMaster'
import { store, scopeFarms } from '../store'
import { useList, audit, upsert, nextId } from '../crud'
import { downloadText, toCSV } from '../utils'
const ro = store.role.readonly, isGroup = store.role.key === 'group'
const tab = ref('t'), orgId = store.role.orgId, scopeName = orgName(orgId)
const myFarms = scopeFarms(), P25 = period(myFarms, 2025)
// 目标
const tgts = useList('ctargets', targetSeed)
const shownTargets = computed(() => tgts.filter(t => orgId === 'G' || t.orgId === orgId || (orgId.startsWith('MD') && t.orgId === myFarms[0].centerId) || t.orgId === 'G'))
const act = t => t.kind === '甲烷强度' ? actualCh4(t.orgId, Math.min(t.year, 2025)) : actualIntensity(t.orgId, Math.min(t.year, 2025))
function st(t) {
  if (t.year > 2025) { const a = act(t), need = t.base - t.value, done = t.base - a; const p = Math.max(0, Math.min(100, done / need * 100)); return { t: '进行中', c: 'blue', p: +p.toFixed(0), a: `已完成降幅 ${p.toFixed(0)}%` } }
  const a = act(t); const ok = a <= t.value
  return { t: ok ? '已达成' : '未达成', c: ok ? '' : 'err', p: Math.max(0, Math.min(100, +((t.base - a) / (t.base - t.value) * 100).toFixed(0))), a: `实际 ${a.toFixed(3)}` }
}
const tFields = [
  { k: 'orgId', label: '组织', type: 'select', required: true, options: [{ label: '现代牧业（集团）', value: 'G' }, ...centers.map(c => ({ label: c.name, value: c.id }))] },
  { k: 'kind', label: '目标类型', type: 'radio', options: ['强度', '绝对量'], def: '强度' },
  { k: 'scopeTxt', label: '覆盖范围', type: 'select', options: ['范围一+二', '范围一+二+三'], def: '范围一+二' },
  { k: 'method', label: '设定方法', type: 'select', create: true, options: ['集团目标分解', '较基准年下降', 'SBTi FLAG 路径'], def: '集团目标分解' },
  { k: 'baseYear', label: '基准年', type: 'number', min: 2021, def: 2025 },
  { k: 'base', label: '基准值', type: 'number', prec: 3, step: 0.001, hint: m => { const a = actualIntensity(m.orgId, m.baseYear >= 2022 ? m.baseYear : 2025); return a && m.baseYear >= 2022 ? `系统实际值：${a.toFixed(3)}` : '2021 基准年鉴证值 0.91' } },
  { k: 'year', label: '目标年', type: 'number', min: 2026, def: 2026 },
  { k: 'cut', label: '下降幅度 %', type: 'number', prec: 1, step: 0.5, def: 3 },
  { k: 'unit', label: '单位', def: 'kgCO₂e/kg FPCM' }
]
const tDlg = ref(false), tCur = ref({})
function editT(r) { tCur.value = r ? { ...r } : { orgId: 'OC01', base: +actualIntensity('OC01', 2025).toFixed(3) }; tDlg.value = true }
function saveT(m) { if (!m.id) m.id = nextId(tgts, 'CT-', 2); m.org = orgName(m.orgId); m.value = +(m.base * (1 - m.cut / 100)).toFixed(3); m.status = '已发布'; upsert(tgts, m); audit('配置变更', `减排目标 ${m.org} ${m.year}`, '-', m.value); ElMessage.success(`目标已发布：${m.org} ${m.year} 年 ≤ ${m.value}`) }
async function delT(r) { await ElMessageBox.confirm(`删除 ${r.org} ${r.year} 年目标？`, '删除目标', { type: 'warning' }); tgts.splice(tgts.indexOf(r), 1); audit('配置变更', `减排目标 ${r.org} ${r.year}`, r.value, '已删除') }
const yrs = ['2021', '2022', '2023', '2024', '2025', '2026E', '2027E', '2028E', '2029E', '2030E']
const tg = yrs.map((y, i) => i <= 4 ? +(BASE_INT - (BASE_INT - 0.85) * i / 4).toFixed(3) : +(0.85 - (0.85 - 0.77) * (i - 4) / 5).toFixed(3))
const actual = [BASE_INT, actualIntensity('G', 2022), actualIntensity('G', 2023), actualIntensity('G', 2024), actualIntensity('G', 2025)].map(v => +(+v).toFixed(3))
const path = { tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 50, right: 20, top: 20, bottom: 40 }, xAxis: { type: 'category', data: yrs }, yAxis: { type: 'value', min: 0.7, max: 0.95, name: 'kgCO₂e/kg FPCM' },
  series: [{ name: '实际', type: 'line', data: actual, itemStyle: { color: '#43b02a' }, lineStyle: { width: 3 }, label: { show: true, formatter: p => p.value.toFixed(3) } }, { name: '目标路径', type: 'line', data: tg, lineStyle: { type: 'dashed' }, itemStyle: { color: '#2f7fd8' } }] }
// 项目
const projs0 = useList('projects', projectSeed)
const projs = computed(() => projs0.filter(p => myFarms.some(f => f.id === p.farmId)))
const stList = ['立项审批中', '实施中', '已投运', '已退回']
const fType = ref(''), fSt = ref('')
const plist = computed(() => projs.value.filter(p => (!fType.value || p.type === fType.value) && (!fSt.value || p.status === fSt.value)))
const sumE = s => projs.value.filter(p => p.status === s).reduce((a, p) => a + p.e, 0)
const avgCost = computed(() => { const l = projs.value.filter(p => p.e); return l.reduce((a, p) => a + unitCost(p) * p.e, 0) / l.reduce((a, p) => a + p.e, 0) })
const canP = r => !ro && (isGroup || (myFarms.some(f => f.id === r.farmId) && ['立项审批中', '已退回', '实施中'].includes(r.status)))
const pFields = [
  { k: 'name', label: '项目名称', required: true, full: true },
  { k: 'farmId', label: '实施牧场', type: 'select', required: true, options: myFarms.map(f => ({ label: f.name, value: f.id })) },
  { k: 'type', label: '项目类型', type: 'select', required: true, options: projTypes },
  { k: 'src', label: '关联排放源', type: 'select', create: true, options: ['柴油（TMR车、铲车、备用发电机）', '天然气（锅炉、热水）', '成母牛肠道发酵', '粪污管理 CH₄', '外购电力'] },
  { k: 'param', label: '测算参数', type: 'number', hint: m => m.type ? `${models[m.type].p}；${models[m.type].d}；测算年减排 ${fmt(models[m.type].calc(m.param || 0), 1)} tCO₂e` : '先选择项目类型' },
  { k: 'invest', label: '投资（万元）', type: 'number' },
  { k: 'opex', label: '年运营成本变化（万元）', type: 'number', min: -10000 },
  { k: 'life', label: '设备寿命（年）', type: 'number', min: 1, def: 10 },
  { k: 'start', label: '计划投运日期', type: 'date' },
  { k: 'owner', label: '项目负责人' },
  { k: 'status', label: '状态', type: 'select', options: ['立项审批中', '实施中', '已投运'], when: () => isGroup },
  { k: 'files', label: '附件', type: 'file', tip: '可研报告、测算表、验收单' },
  { k: 'note', label: '备注', type: 'textarea', rows: 2 }
]
const pDlg = ref(false), pRo = ref(false), pCur = ref({})
function editP(r, view) { pRo.value = !!view; pCur.value = r ? { ...r } : { farmId: myFarms[0].id, owner: store.role.user, life: 10 }; pDlg.value = true }
function saveP(m) {
  const f = farms.find(x => x.id === m.farmId)
  m.e = +models[m.type].calc(m.param || 0).toFixed(1); Object.assign(m, { farm: f.name, centerId: f.centerId })
  const isNew = !m.id
  if (isNew) { m.id = nextId(projs0, 'RP-', 3); m.status = isGroup ? (m.status || '实施中') : '立项审批中' } else if (!isGroup && m.status === '已退回') m.status = '立项审批中'
  upsert(projs0, m); audit('数据填报', `减排项目 ${m.id} ${m.name}`, '-', m.status)
  ElMessage.success(m.status === '立项审批中' ? '已提交立项，待集团ESG部审批' : '已保存')
}
async function approve(r, ok) {
  if (!ok) { const { value } = await ElMessageBox.prompt('退回原因', '退回立项', { inputValue: '请补充单产影响评估与试点对照组设计' }); r.note = '退回：' + value }
  const b = r.status; r.status = ok ? '实施中' : '已退回'; audit('数据审核', `减排项目 ${r.id}`, b, r.status); ElMessage.success(ok ? '已批准立项，项目转为实施中' : '已退回申报人')
}
async function commission(r) { await ElMessageBox.confirm(`确认 ${r.name} 已完成验收并投运？投运后其减排量从下月起在活动数据中体现。`, '登记投运'); r.status = '已投运'; r.start = '2026-03-20'; audit('数据填报', `减排项目 ${r.id}`, '实施中', '已投运') }
function expP() { downloadText('减排项目台账.csv', toCSV(plist.value, [['id', '编号'], ['name', '项目'], ['farm', '牧场'], ['type', '类型'], ['status', '状态'], [r => r.e, '年减排tCO2e'], ['invest', '投资万元'], ['opex', '年运营成本变化万元'], [r => unitCost(r).toFixed(0), '单位减排成本元/t'], ['start', '投运日期']])) }
// 模拟
const noBio = myFarms.filter(f => !f.biogas), noPv = myFarms.filter(f => !f.pv)
const sims = reactive([
  { k: 'pv', t: '新增光伏自发自用电量（MWh/年）', type: '可再生能源', v: Math.min(5000, noPv.length ? 5000 : 2000), max: 20000, step: 500, capex: 0.38, u: 'MWh', opex: -0.055 },
  { k: 'bio', t: `新增沼气回收覆盖存栏（头，未建沼气 ${noBio.length} 个牧场共 ${fmt(noBio.reduce((a, f) => a + f.y25.herdAvg, 0))} 头）`, type: '甲烷回收', v: Math.round(Math.min(30000, noBio.reduce((a, f) => a + f.y25.herdAvg, 0)) / 2 / 1000) * 1000, max: Math.max(1000, Math.round(noBio.reduce((a, f) => a + f.y25.herdAvg, 0) / 1000) * 1000), step: 1000, capex: 0.042, u: '头', opex: -0.0021 },
  { k: 'feed', t: '3-NOP 饲料添加剂覆盖成母牛（头）', type: '饲料与营养优化', v: 0, max: Math.round(P25.milkingAvg / 1000) * 1000, step: 1000, capex: 0.015, u: '头', opex: 0.048 }
])
const simRows = computed(() => sims.map(s => { const e = models[s.type].calc(s.v), capex = s.v * s.capex, op = s.v * s.opex; return { t: s.type, e, capex, cost: e ? (capex / (s.k === 'feed' ? 1 : s.k === 'pv' ? 25 : 15) + op) * 10000 / e : 0 } }))
const simE = computed(() => simRows.value.reduce((a, r) => a + r.e, 0))
function toProject() { const s = sims.find(x => x.v > 0) || sims[0]; tab.value = 'p'; editP(); Object.assign(pCur.value, { type: s.type, param: s.v, invest: Math.round(s.v * s.capex), opex: Math.round(s.v * s.opex), name: myFarms[0].name + ' ' + s.type + '项目（情景测算）' }) }
</script>
<style scoped>.sim{margin-bottom:16px}.sim span{font-size:13px;color:var(--c-text-2)}.res{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:var(--c-f0f9ec);padding:14px;border-radius:6px}.res small{display:block;color:var(--md-sub)}.res b{font-size:22px;color:var(--md-green-d)}.tk{padding:10px 0;border-bottom:1px solid var(--c-line)}.tk .flex{margin-bottom:6px;font-size:13px}.tip{margin-top:8px;font-size:12px}</style>
