<template>
  <div class="page">
    <div class="topbar">
      <el-radio-group v-model="mainTab" class="mt"><el-radio-button value="ind">数据指标</el-radio-button><el-radio-button value="item">数据采集项</el-radio-button><el-radio-button value="factor">参数因子</el-radio-button></el-radio-group>
      <div class="flex"><span class="muted">指标体系年度</span><el-select v-model="year" style="width:110px"><el-option v-for="y in [2025, 2024, 2023]" :key="y" :label="y + '年度'" :value="y" /></el-select>
        <span class="pill" :class="issued ? '' : 'warn'">{{ issued ? '已下发至 3 个运营中心 / 12 个牧场' : '编辑中（继承自 2024，新增 2 项、口径调整 2 项）' }}</span>
        <el-button v-if="store.role.key === 'group'" icon="CopyDocument" @click="inherit">继承上年体系</el-button><el-button icon="Tickets" @click="diffDlg = true">年度差异</el-button>
        <el-button v-if="store.role.key === 'group'" type="primary" icon="Promotion" :disabled="issued" @click="issue">一键下发</el-button></div>
    </div>
    <Factors v-if="mainTab === 'factor'" class="embed" />
    <div v-else-if="mainTab === 'item'" class="card">
      <el-table :data="items" border size="small"><el-table-column type="index" label="序号" width="60" /><el-table-column prop="code" label="采集项编码" width="120" /><el-table-column prop="name" label="采集项名称" /><el-table-column prop="unit" label="单位" width="80" /><el-table-column label="必填" width="70" align="center"><template #default="{ row }">{{ row.must ? '是' : '否' }}</template></el-table-column><el-table-column label="自动取数来源" width="160"><template #default="{ row }">{{ row.auto || '手工填报' }}</template></el-table-column><el-table-column prop="topic" label="所属议题" width="160" /></el-table>
    </div>
    <template v-else>
    <div class="card fwbar">
      <span>指标框架：</span>
      <span v-for="f in fwList" :key="f.code" class="fwp" :class="{ on: fw === f.code }" @click="fw = f.code">{{ f.short }} <b>{{ f.count }}</b></span>
    </div>
    <div class="lib" :style="{ gridTemplateColumns: (pL ? '240px' : '36px') + ' minmax(0, 1fr) ' + (pR ? '340px' : '36px') }">
      <Pane side="left" v-model:open="pL" title="指标导航"><div class="card"><div class="card-title"><h3>指标导航</h3></div>
        <el-tree :data="tree" node-key="label" default-expand-all highlight-current @node-click="n => topic = n.topic || null">
          <template #default="{ data }"><span class="tn"><span>{{ data.label }}</span><span class="pill gray" v-if="data.count != null">{{ data.count }}</span></span></template>
        </el-tree>
      </div></Pane>
      <div class="card">
        <div class="flex between" style="margin-bottom:10px">
          <el-radio-group v-model="type" size="small"><el-radio-button value="定量">定量</el-radio-button><el-radio-button value="定性">定性</el-radio-button><el-radio-button value="案例">案例</el-radio-button></el-radio-group>
          <div class="flex"><el-button size="small" type="primary" icon="Clock" @click="hisDlg = true">查看历史版本</el-button><el-button v-if="store.role.key === 'group'" size="small" type="primary" icon="Upload" @click="impDlg = true">导入</el-button><el-button size="small" type="primary" icon="Download" @click="expInd">导出</el-button><el-button v-if="store.role.key === 'group'" size="small" type="primary" icon="CopyDocument" @click="editInd(cur, true)">复制</el-button><el-button v-if="store.role.key === 'group'" size="small" type="primary" icon="Plus" @click="editInd()">添加</el-button></div>
        </div>
        <el-input v-model="kw" placeholder="编号 / 指标名称 / 关键词" prefix-icon="Search" size="small" style="margin-bottom:10px" />
        <el-table :data="list" highlight-current-row @current-change="r => r && (cur = r)" size="small" border>
          <el-table-column type="index" label="序号" width="55" /><el-table-column prop="code" label="编号" width="105" /><el-table-column prop="name" label="指标名称" min-width="170" />
          <el-table-column label="维度" width="60" align="center"><template #default="{ row }">{{ row.dim }}</template></el-table-column><el-table-column prop="ver" label="版本" width="60" />
        </el-table>
      </div>
      <Pane side="right" v-model:open="pR" title="指标详情"><div class="card det">
        <div class="card-title"><h3>指标基本信息</h3><span class="pill">{{ cur.ver }}</span></div>
        <div class="kv" v-for="a in attrs" :key="a[0]"><span>{{ a[0] }}</span><b>{{ a[1] }}</b></div>
        <div class="card-title" style="margin-top:14px"><h3>关联披露框架</h3></div>
        <el-table :data="cur.map.map(m => ({ m }))" size="small" border><el-table-column prop="m" label="框架条目" /></el-table>
        <div class="card-title" style="margin-top:14px"><h3>版本与变更记录</h3></div>
        <el-timeline style="padding-left:2px"><el-timeline-item v-for="c in chgOf(cur.code)" :key="c.id" :timestamp="c.t" :color="c.status === '审批中' ? '#e6a23c' : '#43b02a'">{{ c.v }}：{{ c.reason }}（{{ c.status }}）<span v-if="c.status === '审批中' && store.role.key === 'group'" class="link" @click="approveChg(c)"> 审批通过并生效</span></el-timeline-item><el-timeline-item timestamp="2025-11-20" color="#43b02a">{{ cur.ver }}：更新绑定因子版本（电网因子 v2025）</el-timeline-item><el-timeline-item timestamp="2024-12-02">v1.1：新增 ISSB S2 映射</el-timeline-item><el-timeline-item timestamp="2023-12-10">v1.0：创建</el-timeline-item></el-timeline>
        <el-button v-if="store.role.key === 'group'" type="primary" style="width:100%" :disabled="chgOf(cur.code).some(c => c.status === '审批中')" @click="editInd(cur)">{{ chgOf(cur.code).some(c => c.status === '审批中') ? '口径变更审批中' : '编辑指标（走口径变更审批）' }}</el-button>
      </div></Pane>
    </div>
    </template>
    <FormDialog v-model="indDlg" :title="indCur._mode === 'new' ? '新增自定义指标' : indCur._mode === 'copy' ? '复制指标' : '编辑指标（口径变更申请）'" :fields="indFields" :data="indCur" width="780px" :ok-text="indCur._mode === 'edit' ? '提交口径变更审批' : '保存'" @save="saveInd" />
    <el-dialog v-model="hisDlg" :title="cur.code + ' ' + cur.name + ' 历史版本'" width="720px" append-to-body>
      <el-table :data="history" border size="small"><el-table-column prop="v" label="版本" width="70" /><el-table-column prop="t" label="生效日期" width="110" /><el-table-column prop="what" label="变更内容" min-width="260" /><el-table-column prop="by" label="审批人" width="90" /><el-table-column prop="status" label="状态" width="90" /></el-table>
      
    </el-dialog>
    <el-dialog v-model="impDlg" title="导入指标" width="520px" append-to-body>
      
      <div class="flex"><el-button type="primary" icon="Document" @click="tplInd">下载导入模板</el-button><el-upload :auto-upload="false" :show-file-list="false" accept=".csv" :on-change="impInd"><el-button type="primary" icon="Upload">选择 CSV 文件</el-button></el-upload></div>
    </el-dialog>
    <el-dialog v-model="diffDlg" title="2025 vs 2024 指标体系差异" width="680px">
      <el-table :data="diff" size="small" border><el-table-column prop="t" label="变更类型" width="100"><template #default="{ row }"><span class="pill" :class="{ blue: row.t === '新增', warn: row.t === '口径调整', err: row.t === '停用' }">{{ row.t }}</span></template></el-table-column><el-table-column prop="i" label="指标" /><el-table-column prop="r" label="原因" /></el-table>
      
    </el-dialog>
  </div>
</template>
<script setup>
import Pane from '../components/Pane.vue'
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute } from 'vue-router'
import Factors from './Factors.vue'
import FormDialog from '../components/FormDialog.vue'
import { useList, audit, nowStr } from '../crud'
import { downloadText, toCSV, parseCSV } from '../utils'
import { indicators, indicatorTree, frameworks, fillRows } from '../mock'
import { store } from '../store'
const route = useRoute()
const mainTab = ref(route.query.tab === 'factor' ? 'factor' : 'ind'), year = ref(2025), issued = ref(false), diffDlg = ref(false)
const items = fillRows()
const diff = [{ t: '新增', i: 'E-GHG-007 单位矫正乳甲烷排放强度', r: 'ISSB S2 / 港交所气候新规' }, { t: '新增', i: 'S-SUP-001 供应商ESG准入覆盖率', r: 'MSCI 供应链议题' }, { t: '口径调整', i: 'E-GHG-005 单位矫正乳碳排放强度', r: '电网因子更新为 v2025' }, { t: '口径调整', i: 'E-GHG-004 肠道甲烷', r: '泌乳牛由 Tier1 升级 Tier2' }, { t: '停用', i: 'E-ENE-009 燃煤锅炉耗煤量', r: '锅炉煤改气完成' }]
function inherit() { ElMessage.success('已继承 2024 年度指标体系 312 项，可在此基础上调整') }
function issue() { issued.value = true; ElMessage.success('2025 年度指标体系已一键下发至 3 个运营中心、12 个牧场') }
const fwList = [{ code: 'MD', short: '企业特色（现代牧业）', count: 312 }, ...frameworks]
const fw = ref('MD'), type = ref('定量'), kw = ref(''), topic = ref(null)
const tree = indicatorTree
const list = computed(() => indicators.filter(i => i.type === type.value && (!topic.value || i.topic === topic.value) && (!kw.value || (i.code + i.name).includes(kw.value)) && (fw.value === 'MD' || i.map.some(m => m.startsWith(fw.value === 'ISSB' ? 'IFRS' : fw.value)))))
const cur = ref(indicators[4])
const attrs = computed(() => { const c = cur.value; return [['指标编码', c.code], ['指标名称', c.name], ['所属指标域', ({ E: '环境', S: '社会', G: '治理' })[c.dim] + '—' + c.topic], ['定义与计算方法', c.method], ['计量单位与精度', c.unit + '，' + c.prec + ' 位小数'], ['组织边界', '集团全部牧场（运营控制权法）'], ['数据来源', c.src], ['责任部门与岗位', c.dept + ' / ' + c.owner], ['采集频次', c.freq], ['审核链', c.freq === '年度' ? '集团职能部门填报 → 集团 ESG 部复核 → 锁定发布' : '牧场填报 → 运营中心审核 → 集团 ESG 部复核 → 锁定发布'], ['是否纳入鉴证', c.assure ? '是' : '否'], ['历史数据起始年度', c.start], ['关联因子', /GHG/.test(c.code) ? 'EF-ELE-001 / EF-ENT-001 / GWP-CH4' : '-'], ['指标负责人', c.owner]] })
const custom = useList('custom-inds', []), chg = useList('ind-changes', [])
indicators.push(...custom.filter(c => !indicators.some(i => i.code === c.code)))
const chgOf = code => chg.filter(c => c.code === code)
const hisDlg = ref(false), impDlg = ref(false), indDlg = ref(false), indCur = ref({})
const history = computed(() => [...chgOf(cur.value.code).map(c => ({ v: c.v, t: c.t.slice(0, 10), what: c.reason, by: c.status === '已生效' ? '周婷' : '-', status: c.status })), { v: cur.value.ver, t: '2025-11-20', what: '更新绑定因子版本（电网因子 v2025）', by: '周婷', status: '当前版本' }, { v: 'v1.1', t: '2024-12-02', what: '新增 ISSB S2 映射', by: '周婷', status: '历史版本' }, { v: 'v1.0', t: '2023-12-10', what: '创建', by: '周婷', status: '历史版本' }])
const indFields = [
  { k: 'code', label: '指标编码', required: true }, { k: 'name', label: '指标名称', required: true },
  { k: 'dim', label: '维度', type: 'radio', options: ['E', 'S', 'G'] }, { k: 'topic', label: '所属议题', type: 'select', create: true, options: [...new Set(indicators.map(i => i.topic))] },
  { k: 'method', label: '定义与计算方法', type: 'textarea', rows: 2 }, { k: 'unit', label: '计量单位' }, { k: 'prec', label: '小数位', type: 'number' },
  { k: 'freq', label: '采集频次', type: 'select', options: ['月度', '季度', '年度'] }, { k: 'src', label: '数据来源' }, { k: 'dept', label: '责任部门' }, { k: 'owner', label: '指标负责人' },
  { k: 'map', label: '披露框架映射', type: 'select', multiple: true, create: true, options: [...new Set(indicators.flatMap(i => i.map))], full: true },
  { k: 'reason', label: '变更原因', type: 'textarea', rows: 2, required: true, when: m => m._mode === 'edit' }, { k: 'eff', label: '生效期间', type: 'month', def: '2026-01', when: m => m._mode === 'edit' }
]
function editInd(r, copy) { const b = r ? JSON.parse(JSON.stringify({ ...r, fn: undefined })) : { dim: 'E', prec: 0, freq: '月度', map: [] }; b._mode = !r ? 'new' : copy ? 'copy' : 'edit'; if (copy) { b.code = r.code + '-C'; b.name = r.name + '（副本）' }; indCur.value = b; indDlg.value = true }
function saveInd(m) {
  if (m._mode === 'edit') { const n = +cur.value.ver.replace(/\D/g, '').slice(-1) + 1 + chgOf(m.code).length; chg.unshift({ id: Date.now(), code: m.code, v: 'v1.' + n, t: nowStr().slice(0, 16), reason: m.reason + '（生效 ' + m.eff + '）', status: '审批中', patch: { method: m.method, unit: m.unit, prec: m.prec, src: m.src, dept: m.dept, owner: m.owner, map: m.map } }); audit('配置变更', '口径变更申请 ' + m.code, cur.value.ver, '审批中'); return ElMessage.success('已提交口径变更审批：申请 → 影响分析 → 审批 → 生效登记') }
  if (indicators.some(i => i.code === m.code)) return ElMessage.error('指标编码已存在')
  const x = { ...m, type: '定量', ver: 'v1.0', assure: '否', start: 2026 }; delete x._mode; custom.push(x); indicators.push(x); cur.value = x; audit('配置变更', '新增指标 ' + m.code); ElMessage.success('已新增，下发后进入填报模板')
}
function approveChg(c) { c.status = '已生效'; const i = indicators.find(x => x.code === c.code); Object.assign(i, c.patch, { ver: c.v }); audit('数据审核', '口径变更 ' + c.code, '审批中', c.v + ' 已生效'); ElMessage.success(c.v + ' 已生效，历史版本保留') }
function expInd() { downloadText(`指标清单_${year.value}.csv`, toCSV(list.value, [['code', '编码'], ['name', '名称'], ['dim', '维度'], ['topic', '议题'], ['unit', '单位'], ['method', '定义'], ['freq', '频次'], ['dept', '责任部门'], [r => r.map.join('/'), '披露映射'], ['ver', '版本']])) }
const tplInd = () => downloadText('指标导入模板.csv', toCSV([], [['a', '指标编码'], ['b', '指标名称'], ['c', '维度(E/S/G)'], ['d', '单位'], ['e', '定义与计算方法']]))
async function impInd(u) { const rows = parseCSV(await u.raw.text()).slice(1).filter(r => r[0] && !indicators.some(i => i.code === r[0])); rows.forEach(r => { const x = { code: r[0], name: r[1], dim: r[2] || 'E', unit: r[3] || '', method: r[4] || '', topic: '自定义', type: '定量', ver: 'v1.0', map: [], prec: 0, freq: '年度' }; custom.push(x); indicators.push(x) }); impDlg.value = false; ElMessage.success(`已导入 ${rows.length} 项指标（草稿）`) }
const pL = ref(true), pR = ref(true)
</script>
<style scoped>
.topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px}
.embed{padding:0 !important}
.fwbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 16px}
.fwp{padding:4px 12px;border-radius:14px;border:1px solid var(--c-dcdfe6);font-size:12px;cursor:pointer}.fwp b{color:var(--md-sub);margin-left:4px}
.fwp.on{background:var(--md-act);color:var(--c-white);border-color:var(--md-act)}.fwp.on b{color:var(--c-white)}
.lib{display:grid;gap:14px;align-items:start}.lib > .card{min-width:0}
.tn{display:flex;justify-content:space-between;width:100%;padding-right:6px}
.kv{display:flex;border-bottom:1px solid var(--md-bg);font-size:13px}.kv span{width:120px;background:var(--c-fill);padding:7px 10px;color:var(--c-text-2);flex:none}.kv b{padding:7px 10px;font-weight:500}
</style>
