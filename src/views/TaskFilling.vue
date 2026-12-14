<template>
  <div class="page">
    <div class="card head">
      <div>
        <h2>{{ farm.name }} 2025年12月 {{ carbon ? '组织碳活动数据填报' : 'ESG月度数据填报' }}</h2>
        <div class="muted">任务编号 {{ taskId }}，填报期间 2025年12月，截止 2026-01-10</div>
        
        
        <div class="btns">
          <el-button @click="$router.back()">返回</el-button>
          <template v-if="editable">
            <el-button type="primary" plain icon="Connection" @click="autoFetch">一键取数（{{ carbon ? 'EAM/SRM/牛群' : '牛群/奶台/EAM/环保/人力' }}）</el-button>
            <el-button type="primary" icon="Upload" @click="importDlg = true">批量导入</el-button>
            <el-button type="primary" icon="Download" @click="exportTpl">下载模板</el-button>
          </template>
          <el-button type="primary" plain icon="Switch" @click="$router.push((carbon ? '/task/filling/T2025-12' : '/carbon/filling/C2025-12') + q)">切换到{{ carbon ? 'ESG月度填报' : '碳活动数据填报' }}</el-button>
        </div>
      </div>
      <div class="right">
        <el-tag :type="editable ? 'success' : 'info'" effect="plain">{{ stateText }}</el-tag>
        <div class="prog" v-if="editable"><span class="muted">完成度</span><el-progress :percentage="done" :stroke-width="10" style="width:180px" /></div>
        <div class="flex" v-if="editable"><el-button @click="saveDraft">保存草稿</el-button><el-button type="primary" @click="submit">正式提交</el-button></div>
        <div class="muted" v-if="draftAt && editable">已离线暂存 {{ draftAt }}</div>
      </div>
    </div>

    <div class="grid g5" v-if="carbon">
      <div class="card kpi" v-for="k in sumCards" :key="k.t"><div class="t">{{ k.t }}</div><div class="v">{{ fmt(k.v, k.p ?? 0) }}<small>{{ k.u }}</small></div><div class="muted">{{ k.s }}</div></div>
    </div>

    <div class="body">
      <div class="card nav">
        <div class="card-title"><h3>{{ carbon ? '排放源导航' : '议题导航' }}</h3></div>
        <div v-for="t in topics" :key="t.n" class="nt" :class="{ on: topic === t.n }" @click="topic = t.n">
          <span>{{ t.n }}</span><span class="cnt" :class="{ done: t.d === t.c }">{{ t.d }}/{{ t.c }}</span>
        </div>
        <div class="legend">
                    <div><span class="pill">正常</span></div>
          <div><span class="pill warn">警告</span></div>
          <div><span class="pill err">阻断</span></div>
        </div>
      </div>
      <div class="card tbl">
        <div class="card-title">
          <h3>{{ carbon ? '活动数据 × 排放因子' : '定量指标填报' }} <small>{{ topic }}</small></h3>
          <el-checkbox v-model="onlyIssue">仅看异常</el-checkbox>
        </div>
        <el-table :data="viewRows" border :row-class-name="rc" :span-method="span">
          <el-table-column v-if="carbon" label="范围 / 排放源" width="104"><template #default="{ row }"><b>{{ row.scope }}</b><div class="muted">{{ row.src }}</div></template></el-table-column>
          <el-table-column :label="carbon ? '活动数据项' : '指标名称'" min-width="150"><template #default="{ row }"><div>{{ carbon ? row.item : row.name }} <span v-if="row.must" class="must">*</span></div><div class="muted" v-if="!carbon">{{ row.code }}</div></template></el-table-column>
          <el-table-column prop="unit" label="单位" width="54" align="center" />
          <el-table-column label="同期 / 上月" width="100" align="right"><template #default="{ row }"><div class="muted">{{ fmt(row.last, row.prec) }}</div><div class="muted">{{ fmt(row.prev, row.prec) }}</div></template></el-table-column>
          <el-table-column label="本期填报" width="132"><template #default="{ row }"><el-input-number v-if="editable" v-model="row.value" :controls="false" :min="0" :precision="row.prec" style="width:100%" placeholder="请输入" @change="onEdit(row)" /><b v-else>{{ fmt(row.value, row.prec) }}</b>
            <div style="margin-top:2px"><span v-if="row.srcTag" class="pill" :class="['手工填报', '手工修正'].includes(row.srcTag) ? 'gray' : row.srcTag === '批量导入' ? 'warn' : 'blue'">{{ row.srcTag }}</span><span v-else-if="row.auto" class="muted sm">{{ row.auto }}</span></div></template></el-table-column>
          <el-table-column label="同比 / 环比" width="92" align="right"><template #default="{ row }"><template v-if="row.value != null"><div :class="Math.abs(yoy(row)) > 8 ? 'tag-up' : ''">{{ sg(yoy(row)) }}</div><div class="muted">{{ sg(mom(row)) }}</div></template></template></el-table-column>
          <template v-if="carbon">
            <el-table-column label="匹配因子 / 公式" min-width="170"><template #default="{ row }"><template v-if="row.fc !== '-'"><span class="link" @click="goFactor">{{ row.fc }}</span> <span class="muted">{{ fac(row.fc).value }} {{ fac(row.fc).unit }} · {{ fac(row.fc).ver }}</span></template><span v-else class="muted">不计排放</span><div class="muted sm">{{ row.formula }}</div></template></el-table-column>
            <el-table-column label="tCO₂e" width="90" align="right"><template #default="{ row }"><b>{{ row.value == null ? '-' : fmt(row.calc(row.value), 1) }}</b></template></el-table-column>
          </template>
          <el-table-column label="校验" width="64" align="center"><template #default="{ row }"><el-tooltip :content="check(row).msg" :disabled="!check(row).msg"><span class="pill" :class="{ warn: check(row).lv === 'warn', err: check(row).lv === 'err', gray: check(row).lv === 'none' }">{{ { ok: '正常', warn: '警告', err: '阻断', none: '待填' }[check(row).lv] }}</span></el-tooltip></template></el-table-column>
          <el-table-column label="说明" min-width="96"><template #default="{ row }"><el-input v-if="check(row).lv === 'warn' && editable" v-model="row.note" size="small" placeholder="波动原因（必填）" :class="{ needs: !row.note }" /><span v-else class="muted">{{ row.note }}</span></template></el-table-column>
          <el-table-column label="佐证" width="64" align="center"><template #default="{ row }"><span class="link" @click="openEvid(row)"><el-icon><Paperclip /></el-icon> {{ row.files.length || (editable ? '上传' : '0') }}</span></template></el-table-column>
        </el-table>
      </div>
    </div>

    <el-dialog v-model="importDlg" title="批量导入（Excel）" width="620px">
      <el-steps :active="impStep" finish-status="success" simple style="margin-bottom:16px"><el-step title="下载模板" /><el-step title="上传文件" /><el-step title="校验预览" /><el-step title="写入" /></el-steps>
      <div v-if="impStep < 2">
        
        <div class="flex" style="margin-bottom:12px"><el-button icon="Download" @click="exportTpl(); impStep = 1">下载填报模板.xlsx</el-button><el-button type="primary" plain @click="loadSample">载入系统导出文件</el-button></div>
        <el-upload drag :auto-upload="false" :show-file-list="false" accept=".xlsx,.xls,.csv" :on-change="onFile">
          <el-icon size="40" color="#43b02a"><UploadFilled /></el-icon><div>将 Excel 拖到此处，或 <em>点击上传</em></div>
        </el-upload>
      </div>
      <div v-else>
        <div class="flex" style="margin-bottom:8px"><span class="pill">解析 {{ impRows.length }} 行</span><span class="pill">匹配 {{ impRows.filter(r => r.ok).length }} 项</span><span class="pill err" v-if="impRows.some(r => !r.ok)">未匹配 {{ impRows.filter(r => !r.ok).length }} 项</span></div>
        <el-table :data="impRows" size="small" max-height="300" border>
          <el-table-column prop="code" label="编码" width="120" /><el-table-column prop="name" label="名称" /><el-table-column prop="value" label="导入值" width="100" align="right" />
          <el-table-column label="结果" width="90"><template #default="{ row }"><span class="pill" :class="row.ok ? '' : 'err'">{{ row.ok ? '可写入' : '未匹配' }}</span></template></el-table-column>
        </el-table>
      </div>
      <template #footer><el-button @click="importDlg = false; impStep = 0">取消</el-button><el-button type="primary" :disabled="impStep < 2" @click="applyImport">确认写入</el-button></template>
    </el-dialog>

    <el-dialog v-model="evidDlg" :title="'佐证材料 · ' + (evRow && (evRow.name || evRow.item))" width="560px">
      <el-upload v-if="editable" :auto-upload="false" multiple :file-list="evRow ? evRow.files : []" :on-change="onFiles" :on-remove="(f, l) => evRow.files = l" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png">
        <el-button type="primary" icon="Upload">上传附件（Word/Excel/PDF/图片）</el-button>
      </el-upload>
      <div v-else class="muted">{{ evRow && evRow.files.length ? evRow.files.map(f => f.name).join('、') : '暂无附件' }}</div>
      <div v-for="o in (evRow && evRow.ocr) || []" :key="o.file" class="ocr">
        <div class="ocr-h"><b>凭证识别：{{ o.doc }}</b><span class="muted">{{ o.file }}</span><span class="pill" :class="o.conf < 0.9 ? 'warn' : ''">置信度 {{ (o.conf * 100).toFixed(0) }}%{{ o.conf < 0.9 ? '，待人工确认' : '' }}</span></div>
        <table class="ocr-t"><tr v-for="f in o.fields" :key="f[0]"><td>{{ f[0] }}</td><td>{{ f[1] }}</td></tr></table>
        <div class="ocr-f">
          <template v-if="evRow.value == null"><span class="muted">识别用量 {{ fmtQ(o.qty) }} {{ evRow.unit }}，本期尚未填报</span><el-button v-if="editable" size="small" type="primary" @click="useOcr(o)">确认并回填</el-button></template>
          <template v-else><span :class="ocrDev(o) > 1 ? 'bad' : 'good'">与填报值比对：{{ ocrDev(o) > 1 ? `偏差 ${ocrDev(o).toFixed(1)}%，请核对后填写说明` : '一致' }}</span><el-button v-if="editable && o.conf < 0.9 && !o.ok" size="small" @click="o.ok = true">人工确认</el-button><span v-if="o.ok" class="pill">已人工确认</span></template>
        </div>
      </div>
      <template #footer><el-button type="primary" @click="evidDlg = false">完成</el-button></template>
    </el-dialog>

    <el-dialog v-model="flowDlg" title="提交成功" width="560px">
      <el-result icon="success" title="已提交至运营中心审核" sub-title="审批待办已推送至 OA 统一待办与钉钉工作通知" />
      <el-steps :active="1" align-center finish-status="success"><el-step title="牧场填报" :description="farm.manager + ' 已提交'" /><el-step title="运营中心审核" :description="centerHead + ' 处理中'" /><el-step title="集团复核" description="周婷" /><el-step title="锁定发布" /></el-steps>
      <template #footer><el-button type="primary" @click="flowDlg = false; $router.push('/task/fill')">返回我的填报任务</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as XLSX from 'xlsx'
import { fillRows, carbonRows, fmt, pct, farms, factors, F, centers , S3_PER_HEAD } from '../mock'
import { useList } from '../crud'
import { sourceSeed } from '../carbonMaster'
import { store, can, inScope, statusOf, submittedKey, isSubmitted } from '../store'
const props = defineProps({ kind: { type: String, default: 'esg' } })
const route = useRoute(), router = useRouter()
const carbon = props.kind === 'carbon'
const taskId = route.params.id
const farmId = route.query.farm || (store.role.key === 'farm' ? store.role.orgId : 'MD-F001')
if (!inScope(farmId)) router.replace({ path: '/403', query: { from: route.fullPath } })
const farm = farms.find(f => f.id === farmId) || farms[0]
const q = route.query.farm ? '?farm=' + farmId : ''
const centerHead = centers.find(c => c.id === farm.centerId).head
const st = statusOf(farm.id)
const open = taskId.endsWith('2025-12') && st.idx === 0 && !isSubmitted(taskId, farm.id)
const editable = computed(() => store.role.key === 'farm' && open)
const stateText = computed(() => open ? (store.role.key === 'farm' ? '填报中' : '牧场填报中（只读查看）') : `已提交 · 当前节点：${isSubmitted(taskId, farm.id) && st.idx === 0 ? '运营中心审核' : st.node}`)
const base = carbon ? carbonRows(farm.id) : { rows: fillRows(farm.id), cur: farm.m25[11] }
// 盘查准备中新增并经集团确认的排放源，自动追加到本牧场碳活动数据表单
if (carbon && open) useList('sources', sourceSeed).filter(x => x.farmId === farm.id && x.status === '启用' && x.from !== '模板').forEach(x => {
  const fc = factors.find(f => f.code === x.fc)
  base.rows.push({ scope: x.scope, src: x.cat, item: x.name + '（新增排放源）', unit: x.unit, key: x.id, auto: null, fc: x.fc, calc: v => fc ? v * fc.value / (/^kg/.test(fc.unit) ? 1000 : 1) : 0, formula: x.method || '-', prec: 2, must: false, last: null, prev: null, autoVal: null, value: null, files: [], note: '', srcTag: '' })
})
const rows = reactive(base.rows.map(r => ({ ...r, srcTag: '', note: '', files: [] })))
// 已提交：展示牧场实际提交值；其他已流转牧场：展示系统归档值
const sub = JSON.parse(localStorage.getItem(submittedKey(taskId, farm.id)) || 'null')
if (sub) rows.forEach((r, i) => { const x = sub.rows[i]; Object.assign(r, { value: x.v, note: x.n, srcTag: x.s, files: (x.f || []).map(name => ({ name })) }) })
else if (!open) rows.forEach(r => { r.value = r.autoVal; r.srcTag = r.auto || '手工填报'; if (Math.abs(pct(r.value, r.last)) > 8) r.note = '季节性/存栏结构变化，已核对源系统' })
const KEY = `md-esg-draft-${taskId}-${farm.id}`
const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
const draftAt = ref(saved ? saved.at : '')
if (saved && open) saved.rows.forEach((s, i) => { const r = rows[i]; if (r) Object.assign(r, { value: s.value, srcTag: s.srcTag, note: s.note, files: (s.f || []).map(name => ({ name })) }) })
const topic = ref('全部'), onlyIssue = ref(false)
const importDlg = ref(false), evidDlg = ref(false), flowDlg = ref(false), impStep = ref(0), impRows = ref([]), evRow = ref(null)
const grp = r => carbon ? r.src : r.topic
const topics = computed(() => [{ n: '全部', c: rows.length, d: rows.filter(r => r.value != null).length },
  ...[...new Set(rows.map(grp))].map(n => ({ n, c: rows.filter(r => grp(r) === n).length, d: rows.filter(r => grp(r) === n && r.value != null).length }))])
const viewRows = computed(() => rows.filter(r => (topic.value === '全部' || grp(r) === topic.value) && (!onlyIssue.value || ['warn', 'err'].includes(check(r).lv))))
const done = computed(() => Math.round(rows.filter(r => r.value != null).length / rows.length * 100))
const yoy = r => r.last ? pct(r.value, r.last) : 0
const mom = r => r.prev ? pct(r.value, r.prev) : 0
const sg = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%'
const fac = c => factors.find(f => f.code === c) || {}
const goFactor = () => can('/indicator/library') ? router.push('/indicator/library?tab=factor') : ElMessage.info('因子库由集团ESG部维护，当前角色仅可查看匹配结果')
function check(r) {
  if (r.value == null || r.value === '') return r.must ? { lv: 'none', msg: '必填项未填写' } : { lv: 'none', msg: '' }
  if (r.key === 'manureUsed') { const g = rows.find(x => x.key === 'manureGen'); if (g && g.value != null && r.value > g.value) return { lv: 'err', msg: '规则 R-031：粪污资源化利用量不得大于粪污产生量' } }
  if (r.key === 'milking') { const h = rows.find(x => x.key === 'herd'); if (h && h.value != null && r.value > h.value) return { lv: 'err', msg: '成母牛存栏不得大于总存栏' } }
  if (!r.last && r.value > 0 && r.unit === '起') return { lv: 'warn', msg: '上年同期为 0，本期新增，请说明事故情况' }
  if (r.max != null && r.value > r.max) return { lv: 'err', msg: `超出阈值上限 ${r.max}` }
  if (r.last && Math.abs(yoy(r)) > 30) return { lv: 'err', msg: `同比 ${sg(yoy(r))}，超过 ±30% 阻断阈值，请核对来源凭证` }
  if (r.last && Math.abs(yoy(r)) > 8) return { lv: 'warn', msg: `同比 ${sg(yoy(r))}，超过 ±8%，请填写说明` }
  if (r.prev && Math.abs(mom(r)) > 10 && r.unit !== '头') return { lv: 'warn', msg: `环比 ${sg(mom(r))}，超过 ±10%（R-012），请填写说明` }
  return { lv: 'ok', msg: '' }
}
const rc = ({ row }) => ({ warn: 'r-warn', err: 'r-err' }[check(row).lv] || '')
const span = ({ row, rowIndex, columnIndex }) => {
  if (!carbon || columnIndex !== 0) return [1, 1]
  const list = viewRows.value
  if (rowIndex > 0 && list[rowIndex - 1].src === row.src) return [0, 0]
  let n = 1; while (list[rowIndex + n] && list[rowIndex + n].src === row.src) n++
  return [n, 1]
}
// 碳核算汇总
const val = k => { const r = rows.find(x => x.key === k); return r && r.value != null ? r.value : 0 }
const derived = computed(() => ({ other: val('herd') * (S3_PER_HEAD.waste + S3_PER_HEAD.travel + S3_PER_HEAD.commute) / 12 }))
const scopeSum = s => rows.filter(r => r.scope === s && r.value != null).reduce((a, r) => a + r.calc(r.value), 0)
const sumCards = computed(() => {
  const s1 = scopeSum('范围一'), s2 = scopeSum('范围二'), s3 = scopeSum('范围三') + derived.value.other, t = s1 + s2
  const fpcm = base.cur.fpcm
  return [{ t: '范围一', v: s1, u: 'tCO₂e', s: '燃料 + 肠道 + 粪污' }, { t: '范围二', v: s2, u: 'tCO₂e', s: '外购电力 × v2025' }, { t: '范围三', v: s3, u: 'tCO₂e', s: '上游运输 + 废弃物 + 差旅通勤' },
    { t: '本月范围一、二合计', v: t, u: 'tCO₂e', s: `2024年12月 ${fmt(farm.m24[11].total)} tCO₂e` + (done.value === 100 ? `，同比 ${sg(pct(t, farm.m24[11].total))}` : '（填齐后计算同比）') }, { t: '单位矫正乳碳排放强度', v: done.value === 100 ? t / fpcm : null, p: 3, u: 'kgCO₂e/kg', s: `FPCM ${fmt(fpcm)} 吨（奶台）` }]
})
function autoFetch() {
  let n = 0
  rows.forEach(r => { if (r.auto && r.value == null) { r.value = r.autoVal; r.srcTag = r.auto; n++ } })
  ElMessage.success(`已从外围系统自动取数 ${n} 项，剩余 ${rows.filter(r => r.value == null).length} 项需手工填报`)
}
const codeOf = r => carbon ? r.fc + ':' + r.key : r.code
function exportTpl() {
  const data = [['编码', '名称', '单位', '组织', '期间', '2024-12同期值', '本期值', '说明'], ...rows.map(r => [codeOf(r), r.name || r.item, r.unit, farm.name, '2025-12', +(r.last || 0).toFixed(r.prec), r.value ?? '', r.note])]
  const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 18 }, { wch: 30 }, { wch: 8 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 30 }]
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '填报模板'); XLSX.writeFile(wb, `${farm.name}_2025-12_${carbon ? '碳活动数据' : 'ESG月报'}模板.xlsx`)
}
function parseAOA(aoa) {
  const h = aoa[0].map(String), ic = h.indexOf('编码'), iv = h.indexOf('本期值'), inm = h.indexOf('名称')
  impRows.value = aoa.slice(1).filter(r => r[ic]).map(r => { const t = rows.find(x => codeOf(x) === String(r[ic]).trim()); return { code: r[ic], name: r[inm] || (t && (t.name || t.item)), value: r[iv] === '' ? null : Number(r[iv]), ok: !!t && r[iv] !== '' && r[iv] != null } })
  impStep.value = 2
}
function onFile(f) {
  const rd = new FileReader()
  rd.onload = e => { const wb = XLSX.read(e.target.result, { type: 'array' }); parseAOA(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' })) }
  rd.readAsArrayBuffer(f.raw)
}
function loadSample() { parseAOA([['编码', '名称', '本期值'], ...rows.map(r => [codeOf(r), r.name || r.item, r.autoVal]), ['E-XXX-999', '不在本任务中的条目', 12]]) }
function applyImport() {
  let n = 0
  impRows.value.filter(r => r.ok).forEach(i => { const r = rows.find(x => codeOf(x) === i.code); r.value = i.value; r.srcTag = '批量导入'; n++ })
  importDlg.value = false; impStep.value = 0; ElMessage.success(`批量导入完成：写入 ${n} 项，已自动执行校验`)
}
function onEdit(r) { if (r.srcTag && !['手工填报', '批量导入', '手工修正'].includes(r.srcTag) && r.value !== r.autoVal) { r.note = r.note || `手工修正：系统取数 ${fmt(r.autoVal, r.prec)}`; r.srcTag = '手工修正' } else r.srcTag = r.srcTag || '手工填报' }
const OK_EXT = /\.(pdf|docx?|xlsx?|jpe?g|png)$/i
function onFiles(f, l) { if (!OK_EXT.test(f.name)) { ElMessage.warning(`不支持的文件类型：${f.name}（仅限 Word/Excel/PDF/图片）`); l.splice(l.indexOf(f), 1) } else recog(evRow.value, f.name); evRow.value.files = l.slice() }
// 凭证识别：按采集项识别单据关键字段，与填报值交叉校核
const fmtQ = v => fmt(v, v != null && Math.abs(v) < 100 ? 2 : 1)
function recog(r, name) {
  const qty = r.autoVal ?? r.last ?? r.value ?? 0, h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), conf = /\.(jpg|png)$/i.test(name) ? 0.84 + (h % 8) / 100 : 0.93 + (h % 6) / 100
  const per = carbon ? '2025-12-01 至 2025-12-31' : '2025 年 12 月', farm = (farms.find(x => x.id === store.role.orgId) || farms[0]).name
  const D = {
    elec: ['电费增值税专用发票', [['购买方', '现代牧业 ' + farm], ['户号', '1505-2287-' + String(h % 9000 + 1000)], ['计费期间', per], ['用电量', fmt(qty * 1000) + ' kWh'], ['价税合计', fmt(qty * 1000 * 0.586, 2) + ' 元']]],
    meter: ['电表读数照片', [['表号', 'GK-' + (h % 900 + 100) + '（关口 1#）'], ['抄表时间', '2025-12-31 24:00'], ['倍率', '2000'], ['本期 − 上期示数', fmt(qty * 1000 / 2000, 1)], ['用电量', fmt(qty * 1000) + ' kWh']]],
    diesel: ['柴油出库单（SRM）', [['出库单号', 'SRM-CK-202512-' + (h % 900 + 100)], ['领用单位', farm], ['期间', per], ['数量', fmtQ(qty) + ' 吨']]],
    gas: ['天然气缴费单', [['用户号', 'NG-' + (h % 90000 + 10000)], ['期间', per], ['用气量', fmt(qty) + ' m³']]],
    water: ['水费发票', [['户号', 'W-' + (h % 90000 + 10000)], ['期间', per], ['用水量', fmt(qty) + ' m³']]],
    milk: ['奶台交售汇总单', [['牧场', farm], ['期间', per], ['交售量', fmtQ(qty) + ' 吨']]]
  }[r.key === 'elec' && /\.(jpg|png)$/i.test(name) ? 'meter' : r.key] || ['业务单据', [['单位', farm], ['期间', per], ['数量', fmtQ(qty) + ' ' + r.unit]]]
  r.ocr = [...(r.ocr || []).filter(o => o.file !== name), { file: name, doc: D[0], fields: D[1], qty, conf, ok: false }]
}
const ocrDev = o => evRow.value.value == null || !o.qty ? 0 : Math.abs(evRow.value.value - o.qty) / Math.abs(o.qty) * 100
function useOcr(o) { evRow.value.value = +(+o.qty).toFixed(evRow.value.prec ?? 2); evRow.value.srcTag = '凭证识别'; ElMessage.success('已按凭证识别结果回填，原件已挂接为凭证') }
function openEvid(r) { evRow.value = r; evidDlg.value = true }
function saveDraft() {
  const at = new Date().toLocaleString('zh-CN', { hour12: false })
  localStorage.setItem(KEY, JSON.stringify({ at, rows: rows.map(r => ({ value: r.value, srcTag: r.srcTag, note: r.note, f: r.files.map(f => f.name) })) }))
  draftAt.value = at; ElMessage.success('草稿已保存（本机离线暂存，断网可续填）')
}
async function submit() {
  const errs = rows.filter(r => check(r).lv === 'err' || (r.must && r.value == null))
  if (errs.length) { topic.value = '全部'; onlyIssue.value = false; return ElMessageBox.alert(errs.map(r => `· ${r.name || r.item}：${check(r).msg || '必填项未填写'}`).join('<br/>'), `阻断级校验未通过（${errs.length} 项）`, { dangerouslyUseHTMLString: true, type: 'error' }) }
  const warns = rows.filter(r => check(r).lv === 'warn' && !r.note)
  if (warns.length) { onlyIssue.value = true; return ElMessageBox.alert(warns.map(r => `· ${r.name || r.item}：${check(r).msg}`).join('<br/>'), `警告级校验须填写说明（${warns.length} 项）`, { dangerouslyUseHTMLString: true, type: 'warning' }) }
  if (carbon) { const e = JSON.parse(localStorage.getItem(submittedKey('T2025-12', farm.id)) || 'null'); if (e) { const eh = e.rows[0].v, em = e.rows[1].v, ch = rows.find(x => x.key === 'herd').value, cm = rows.find(x => x.key === 'milking').value; if (eh !== ch || em !== cm) return ElMessageBox.alert(`ESG 月报已提交：总存栏 ${fmt(eh)} 头、成母牛 ${fmt(em)} 头；本表：总存栏 ${fmt(ch)} 头、成母牛 ${fmt(cm)} 头。请核对一致后提交。`, '存栏交叉校验不一致', { type: 'error' }) } }
  localStorage.removeItem(KEY)
  localStorage.setItem(submittedKey(taskId, farm.id), JSON.stringify({ at: '2026-01-08 ' + new Date().toTimeString().slice(0, 5), rows: rows.map(r => ({ v: r.value, n: r.note, s: r.srcTag, f: r.files.map(f => f.name) })) }))
  flowDlg.value = true
}
</script>
<style scoped>
.head{display:flex;justify-content:space-between;align-items:flex-start}
.ocr{border:1px solid var(--c-line);border-radius:6px;padding:10px 12px;margin-top:12px}.ocr-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.ocr-t{width:100%;border-collapse:collapse;font-size:13px}.ocr-t td{border-bottom:1px solid var(--c-line);padding:5px 4px}.ocr-t td:first-child{color:var(--md-sub);width:30%}.ocr-f{display:flex;gap:10px;align-items:center;margin-top:8px;font-size:13px}.good{color:var(--md-down)}.bad{color:var(--md-err-t)}
.head h2{margin:0 0 6px;font-size:20px}
.btns{margin-top:12px;display:flex;gap:4px;flex-wrap:wrap}
.right{display:flex;flex-direction:column;align-items:flex-end;gap:10px}
.prog{display:flex;align-items:center;gap:8px}
.body{display:grid;grid-template-columns:180px minmax(0,1fr);gap:12px}
.nav{padding:14px 10px}
.nt{display:flex;justify-content:space-between;padding:9px 12px;border-radius:4px;cursor:pointer;font-size:13px}
.nt:hover{background:var(--c-f5f7f4)}.nt.on{background:var(--c-f0f9ec);color:var(--md-green-d);font-weight:700}
.cnt{color:var(--md-sub);font-size:12px}.cnt.done{color:var(--md-act)}
.legend{margin-top:20px;font-size:12px;color:var(--c-text-2);display:flex;flex-direction:column;gap:8px;padding:12px;background:var(--c-fill-2);border-radius:4px}
.must{color:var(--c-red)}
.tbl :deep(.r-warn){background:var(--c-fffaf0)}.tbl :deep(.r-err){background:var(--c-fff3f3)}
.needs :deep(.el-input__wrapper){box-shadow:0 0 0 1px var(--c-warn) inset}
.sm{font-size:12px}
.derived{margin-top:10px;font-size:12px;line-height:1.8}
</style>
