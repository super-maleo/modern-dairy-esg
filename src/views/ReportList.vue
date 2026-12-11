<template>
  <div class="page"><div class="card">
    <div class="toolbar" v-if="!ro"><el-button type="primary" icon="Plus" @click="edit()">添加</el-button><el-button type="primary" icon="Delete" :disabled="!picked.length" @click="del(picked)">批量删除</el-button></div>
    <div class="toolbar">
      <span>报告名称</span><el-input v-model="q.name" placeholder="请输入报告名称" style="width:200px" clearable />
      <span>报告模板</span><el-select v-model="q.tpl" style="width:220px"><el-option label="全部" value="" /><el-option v-for="t in tpls" :key="t.id" :label="t.name" :value="t.id" /></el-select>
      <span>年份</span><el-select v-model="q.year" style="width:90px"><el-option label="全部" value="" /><el-option v-for="y in [2025, 2024]" :key="y" :value="y" /></el-select>
      <span>状态</span><el-select v-model="q.st" style="width:100px"><el-option label="全部" value="" /><el-option v-for="s in ['编制中', '审批中', '已定稿']" :key="s" :value="s" /></el-select>
      <el-button type="primary" icon="Search" @click="qq = { ...q }">查询</el-button><el-button type="info" icon="Refresh" @click="reset">重置</el-button>
    </div>
    <el-table :data="list" border @selection-change="s => picked = s">
      <el-table-column v-if="!ro" type="selection" width="40" /><el-table-column type="index" label="序号" width="60" />
      <el-table-column label="报告名称" min-width="240"><template #default="{ row }"><span class="link" @click="open(row)">{{ row.name }}</span></template></el-table-column>
      <el-table-column label="报告模板" min-width="200"><template #default="{ row }">{{ tplName(row.tpl) }}</template></el-table-column>
      <el-table-column prop="year" label="年份" width="70" /><el-table-column prop="lang" label="语言" width="80" />
      <el-table-column label="状态" width="90"><template #default="{ row }"><span class="pill" :class="{ gray: row.status === '已定稿', blue: row.status === '审批中' }">{{ row.status }}</span></template></el-table-column>
      <el-table-column prop="node" label="当前节点" width="100" />
      <el-table-column label="章节完成" width="140"><template #default="{ row }"><el-progress :percentage="prog(row).p" :format="() => prog(row).t" /></template></el-table-column>
      <el-table-column label="章节下发" width="80"><template #default="{ row }">{{ row.issued ? '是' : '否' }}</template></el-table-column>
      <el-table-column prop="creator" label="创建人" width="70" /><el-table-column prop="created" label="创建时间" width="140" />
      <el-table-column label="操作" width="220" fixed="right"><template #default="{ row }">
        <span class="link" @click="open(row)">{{ row.status === '已定稿' || ro ? '查看' : '编撰' }}</span>
        <template v-if="!ro && row.status !== '已定稿'"> <span class="link" @click="edit(row)">编辑</span> <span class="link" @click="issue(row)">{{ row.issued ? '重新下发' : '章节下发' }}</span></template>
        <span class="link" @click="exp(row)"> 导出</span>
        <span v-if="!ro && row.status !== '已定稿'" class="link" @click="del([row])"> 删除</span>
      </template></el-table-column>
    </el-table>
  </div>
  <FormDialog v-model="dlg" :title="cur.id ? '编辑报告' : '添加报告'" :fields="fields" :data="cur" @save="save" />
  <el-dialog v-model="issueDlg" title="章节下发" width="720px" append-to-body>
    
    <el-table :data="issueRows" border size="small" max-height="380"><el-table-column label="章节" min-width="200"><template #default="{ row }">{{ row.no }} {{ row.title }}</template></el-table-column><el-table-column prop="dept" label="责任部门" width="120" /><el-table-column prop="owner" label="撰写人" width="90" /><el-table-column label="截止日期" width="120">2026-04-10</el-table-column></el-table>
    <template #footer><el-button @click="issueDlg = false">取消</el-button><el-button type="primary" @click="doIssue">确认下发（{{ issueRows.length }} 个章节）</el-button></template>
  </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { templateSeed, reportSeed, chapterStateSeed } from '../reportMaster'
import { store } from '../store'
import { useList, audit, nowStr } from '../crud'
import { downloadText } from '../utils'
const router = useRouter(), ro = store.role.readonly
const tpls = useList('rtpl', templateSeed), reps = useList('reports', reportSeed), chs = useList('chstate', chapterStateSeed)
const q = ref({ name: '', tpl: '', year: '', st: '' }), qq = ref({ ...q.value }), picked = ref([])
const reset = () => { q.value = { name: '', tpl: '', year: '', st: '' }; qq.value = { ...q.value } }
const ghgN = () => { try { return JSON.parse(localStorage.getItem('md-esg-list-ghg-report-recs')).length } catch (e) { return 3 } }
const GF = ['编制', '数据冻结', '内部审核', '管理层批准', '第三方核查', '对外发布']
reps.forEach(r => { if (r.id === 'R-2025-GHG') { const n = ghgN(); r.node = n >= 6 ? '已发布' : GF[n]; r.status = n >= 6 ? '已定稿' : '审批中' } })
const list = computed(() => reps.filter(r => (!qq.value.name || r.name.includes(qq.value.name)) && (!qq.value.tpl || r.tpl === qq.value.tpl) && (!qq.value.year || r.year === qq.value.year) && (!qq.value.st || r.status === qq.value.st)))
const tplOf = id => tpls.find(t => t.id === id), tplName = id => (tplOf(id) || {}).name || '-'
function prog(r) {
  const l = ((tplOf(r.tpl) || {}).chapters || []).filter(c => c.lv === 2), st = chs[r.id] || {}
  const done = ['已定稿', '审批中'].includes(r.status) ? l.length : l.filter(c => st[c.id] === '已完成').length
  return { p: l.length ? Math.round(done / l.length * 100) : 0, t: `${done} / ${l.length}` }
}
const open = r => router.push(r.link || '/report/editor?id=' + r.id)
const fields = [{ k: 'name', label: '报告名称', required: true, full: true }, { k: 'tpl', label: '报告模板', type: 'select', required: true, options: () => tpls.filter(t => t.status === '启用').map(t => ({ label: t.name, value: t.id })) }, { k: 'year', label: '报告年份', type: 'number', min: 2020, def: 2025 }, { k: 'lang', label: '语言', type: 'select', options: ['中文', '英文', '中 / 英'], def: '中 / 英' }]
const dlg = ref(false), cur = ref({})
function edit(r) { cur.value = r ? { ...r } : { tpl: 'TPL-01' }; dlg.value = true }
function save(m) {
  if (m.id) Object.assign(reps.find(r => r.id === m.id), m)
  else { m.id = 'R-' + Date.now().toString().slice(-6); reps.unshift({ ...m, status: '编制中', node: '待下发', creator: store.role.user, created: nowStr().slice(0, 16), issued: false }); chs[m.id] = {} }
  audit('配置变更', '报告 ' + m.name); ElMessage.success('已保存，下一步请“章节下发”分配撰写任务')
}
const issueDlg = ref(false), issueRow = ref(null)
const issueRows = computed(() => issueRow.value ? ((tplOf(issueRow.value.tpl) || {}).chapters || []).filter(c => c.lv === 2) : [])
function issue(r) { issueRow.value = r; issueDlg.value = true }
function doIssue() {
  const r = issueRow.value, st = chs[r.id] || (chs[r.id] = {})
  issueRows.value.forEach(c => { if (!st[c.id] || st[c.id] === '未分配') st[c.id] = '待编撰' })
  Object.assign(r, { issued: true, node: '章节撰写' }); issueDlg.value = false
  audit('数据填报', '报告章节下发 ' + r.name, '-', issueRows.value.length + ' 个章节')
  ElMessage.success(`已向 ${new Set(issueRows.value.map(c => c.owner)).size} 位撰写人推送 ${issueRows.value.length} 个章节任务（同步 OA 统一待办）`)
}
function exp(r) { if (r.link === '/carbon/report') return open(r); router.push('/report/editor?id=' + r.id + '&export=1') }
async function del(l) { await ElMessageBox.confirm(`删除 ${l.length} 份报告？已定稿报告不可删除。`, '删除', { type: 'warning' }); l.filter(r => r.status !== '已定稿').forEach(r => reps.splice(reps.indexOf(r), 1)) }
</script>
