<template>
  <div class="page"><div class="card">
    <el-tabs v-model="tab">
      <el-tab-pane v-for="t in tabs" :key="t" :label="t" :name="t" />
    </el-tabs>
    <template v-if="tab === '案例库'">
      <div class="flex" style="margin-bottom:10px">
        <el-button type="primary" size="small" icon="Download" @click="tpl">下载模板</el-button><el-button type="primary" size="small" icon="Upload" @click="exp">导出</el-button>
        <template v-if="store.role.key === 'group'"><el-upload :auto-upload="false" :show-file-list="false" accept=".csv" :on-change="impCases"><el-button type="primary" size="small" icon="Download">导入</el-button></el-upload><el-button type="primary" size="small" icon="Delete" :disabled="!sel.length" @click="del(sel)">批量删除</el-button></template>
        <el-button v-if="!store.role.readonly" type="primary" size="small" icon="Plus" @click="open()">添加</el-button>
      </div>
      <div class="toolbar">
        <span>案例名称：</span><el-input v-model="q.name" placeholder="请输入案例名称" style="width:160px" />
        <span>提报单位：</span><el-select v-model="q.org" clearable placeholder="请选择提报单位" style="width:150px"><el-option v-for="o in orgs" :key="o" :label="o" :value="o" /></el-select>
        <span>核心议题：</span><el-select v-model="q.issue" clearable placeholder="请选择核心议题" style="width:160px"><el-option v-for="i in issueNames" :key="i" :label="i" :value="i" /></el-select>
        <span>状态：</span><el-select v-model="q.st" clearable placeholder="请选择状态" style="width:120px"><el-option label="已发布" value="已发布" /><el-option label="草稿" value="草稿" /></el-select>
        <div class="sp"></div><el-button type="primary" icon="Search" @click="qa = { ...q }">查询</el-button><el-button type="info" icon="Refresh" @click="q = {}; qa = {}">重置</el-button>
      </div>
      <el-table :data="list" border @selection-change="s => sel = s">
        <el-table-column type="selection" width="45" /><el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="name" label="案例名称" min-width="220"><template #default="{ row }"><span class="link" @click="view(row)">{{ row.name }}</span></template></el-table-column>
        <el-table-column prop="org" label="提报单位" width="140" /><el-table-column prop="user" label="提报人" width="100" />
        <el-table-column prop="dim" label="案例所属ESG维度" width="140" align="center" /><el-table-column prop="issue" label="核心议题" width="150" />
        <el-table-column prop="src" label="来源" width="100" />
        <el-table-column label="状态" width="90" align="center"><template #default="{ row }"><span class="pill" :class="row.st === '已发布' ? '' : 'gray'">{{ row.st }}</span></template></el-table-column>
        <el-table-column label="操作" width="200"><template #default="{ row }">
          <template v-if="mine(row)"><span class="link" @click="row.st = row.st === '已发布' ? '草稿' : '已发布'"><el-icon><Promotion /></el-icon> {{ row.st === '已发布' ? '撤回' : '发布' }}</span>&nbsp;
          <span class="link" @click="open(row)"><el-icon><Edit /></el-icon> 编辑</span>&nbsp;
          <span class="link" @click="del([row])"><el-icon><Delete /></el-icon> 删除</span></template><span v-else class="link" @click="view(row)">查看</span>
        </template></el-table-column>
      </el-table>
      <div class="flex" style="justify-content:flex-end;margin-top:12px"><span class="muted">共 {{ list.length }} 条</span><el-pagination layout="sizes, prev, pager, next" :total="list.length" :page-sizes="[50]" :page-size="50" /></div>
    </template>
    <template v-else>
      <div class="toolbar"><span>名称：</span><el-input v-model="oq" placeholder="请输入" style="width:200px" clearable /><div class="sp"></div><el-button type="primary" icon="Search" @click="oqa = oq">查询</el-button><el-button v-if="store.role.key === 'group'" type="primary" icon="Plus" @click="oEdit()">添加</el-button></div>
      <el-table :data="(oth[tab] || []).filter(x => !oqa || x.n.includes(oqa))" border>
        <el-table-column type="index" label="序号" width="60" align="center" /><el-table-column prop="n" label="名称" min-width="280" /><el-table-column prop="c" label="分类" width="140" />
        <el-table-column prop="o" label="提报单位" width="160" /><el-table-column prop="d" label="更新时间" width="120" />
        <el-table-column label="操作" width="160"><template #default="{ row }"><span class="link" @click="oView = row">查看</span>&nbsp;&nbsp;<span class="link" @click="oDown(row)">下载</span><template v-if="store.role.key === 'group'">&nbsp;&nbsp;<span class="link" @click="oEdit(row)">编辑</span></template></template></el-table-column>
      </el-table>
    </template>
  </div>

  <el-dialog v-model="dlg" :title="form.id ? '编辑' : '添加'" width="900px" top="4vh">
    <el-form :model="form" label-position="top" class="cf">
      <div class="g3f">
        <el-form-item label="案例名称" required><el-input v-model="form.name" placeholder="请输入案例名称" /></el-form-item>
        <el-form-item label="提报单位" required><el-select v-model="form.org" placeholder="请选择提报单位"><el-option v-for="o in orgs" :key="o" :label="o" :value="o" /></el-select></el-form-item>
        <el-form-item label="联系方式" required><el-input v-model="form.tel" placeholder="请输入联系方式" /></el-form-item>
        <el-form-item label="案例所属ESG维度" required><el-select v-model="form.dim" placeholder="请选择"><el-option v-for="d in ['环境(E)', '社会(S)', '治理(G)']" :key="d" :label="d" :value="d" /></el-select></el-form-item>
        <el-form-item label="核心议题" required><el-select v-model="form.issue" placeholder="请选择核心议题"><el-option v-for="i in issueNames" :key="i" :label="i" :value="i" /></el-select></el-form-item>
        <el-form-item label="项目周期"><el-input v-model="form.period" placeholder="请输入项目周期" /></el-form-item>
        <el-form-item label="核心举措"><el-input v-model="form.act" placeholder="请输入核心举措" /></el-form-item>
        <el-form-item label="量化成果"><el-input v-model="form.result" placeholder="请输入量化成果" /></el-form-item>
        <el-form-item label="创新亮点"><el-input v-model="form.hl" placeholder="请输入创新亮点" /></el-form-item>
        <el-form-item label="社会价值"><el-input v-model="form.val" placeholder="请输入社会价值" /></el-form-item>
        <el-form-item label="来源"><el-input v-model="form.src" placeholder="请输入来源" /></el-form-item>
      </div>
      <el-form-item label="案例内容" required>
        <div class="rte"><div class="rtb"><b @mousedown.prevent="cmd('bold')">B</b><i @mousedown.prevent="cmd('italic')">I</i><u @mousedown.prevent="cmd('underline')">U</u><span @mousedown.prevent="cmd('insertUnorderedList')">• 列表</span><span @mousedown.prevent="cmd('formatBlock', 'h3')">标题</span><label class="img">图片<input type="file" accept="image/*" hidden @change="insImg" /></label><span @mousedown.prevent="insTbl">表格</span></div>
          <div ref="ed" class="rtc" contenteditable="true" v-html="form.content"></div></div>
      </el-form-item>
      <el-form-item label="附件材料" required><el-upload :auto-upload="false" multiple :file-list="(form.files || []).map(n => ({ name: n }))" :on-change="u => (form.files = [...(form.files || []), u.name])" :on-remove="u => (form.files = form.files.filter(n => n !== u.name))"><el-button icon="Upload">上传附件（图片 / Word / PDF）</el-button></el-upload></el-form-item>
    </el-form>
    <template #footer><el-button @click="dlg = false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
  </el-dialog>
  <el-drawer v-model="vd" :title="cur && cur.name" size="50%">
    <template v-if="cur"><div class="flex" style="margin-bottom:12px"><span class="pill">{{ cur.dim }}</span><span class="pill blue">{{ cur.issue }}</span><span class="muted">{{ cur.org }} · {{ cur.user }}</span></div>
      <div v-html="cur.content" class="vc"></div>
      <div v-if="cur.files && cur.files.length" class="muted" style="margin-top:10px">附件：{{ cur.files.join('、') }}</div>
      <div v-if="store.role.key === 'group'" class="flex" style="margin-top:16px"><el-select v-model="refCh" placeholder="选择《2025 ESG报告》章节" style="width:260px"><el-option v-for="c in esgChs" :key="c.id" :label="c.no + ' ' + c.title" :value="c.id" /></el-select><el-button type="primary" :disabled="!refCh" @click="refTo">引用至报告章节</el-button></div></template>
  </el-drawer>
  <el-dialog :model-value="!!oView" @update:model-value="oView = null" :title="oView && oView.n" width="560px" append-to-body>
    <template v-if="oView"><p>分类：{{ oView.c }}　提报单位：{{ oView.o }}　更新时间：{{ oView.d }}</p><p class="muted">{{ oView.desc || '文件已归档，可下载查看原件；归档版本与档案系统一致。' }}</p></template>
  </el-dialog>
  <FormDialog v-model="oDlg" :title="oCur.n ? '编辑' : '添加'" :fields="oFields" :data="oCur" @save="oSave" />
  </div>
</template>
<script setup>
import { ref, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { issues, farms, farmsOf , fillRows, carbonRows, indicators } from '../mock'
import { store } from '../store'
import { downloadText, toCSV, parseCSV } from '../utils'
import FormDialog from '../components/FormDialog.vue'
import { useList, audit } from '../crud'
import { templateSeed } from '../reportMaster'
const mine = row => store.role.key === 'group' || (!store.role.readonly && farmsOf(store.role.orgId).some(f => f.name === row.org) && (store.role.key === 'center' || row.org === store.role.org))
const tabs = ['案例库', '报告数据', '企业制度', '奖项荣誉', '模板工具', '政策法规', '凭证']
const tab = ref('案例库'), q = ref({}), sel = ref([]), dlg = ref(false), vd = ref(false), cur = ref(null), ed = ref(), form = ref({})
const orgs = ['集团ESG部', '公共事务部', '采购中心', '牧业技术部', ...farms.slice(0, 6).map(f => f.name)]
const issueNames = issues.map(i => i.name)
const W5H1 = ['What 案例概述', 'Why 背景与动因', 'Who 参与主体', 'When 实施周期', 'Where 实施范围', 'How 主要做法', '量化成效']
const w5 = v => W5H1.map((h, i) => `<h3>${h}</h3><p>${v[i] || ''}</p>`).join('')
const mk = (name, org, user, dim, issue, src, body) => ({ id: name, name, org, user, dim, issue, src, st: '已发布', content: w5([name, body[0], `${org}，${user}`, '2025 年 1 月至 12 月', org, body[1], body[2]]) })
const casesL = useList('cases', [
  mk('牧场粪污沼气发电与有机肥还田', '和林牧场', '张建国', '环境(E)', '循环农牧业', '内部提报', ['规模化牧场粪污产生量大，处理不当易造成甲烷排放与面源污染。', '建设厌氧发酵罐产沼发电，沼渣制有机肥，沼液经处理后还田。', '年减排约 2.1 万 tCO₂e，粪污综合利用率提升至 98%。']),
  mk('牧场屋顶分布式光伏', '蚌埠牧场', '刘志强', '环境(E)', '双碳行动', '内部提报', ['牧场制冷、挤奶用电负荷高。', '牛舍屋顶建设分布式光伏，自发自用、余电上网。', '年发电约 3,400 MWh，降低范围二排放。']),
  mk('饲料添加剂降低肠道甲烷试点', '察北牧场', '王海涛', '环境(E)', '双碳行动', '内部提报', ['肠道发酵是奶牛养殖最大排放源。', '在部分泌乳牛群试用甲烷抑制添加剂，跟踪单产与甲烷排放。', '试点牛群甲烷排放下降约 25%，单产无显著影响。']),
  mk('奶牛福利评估体系建设', '牧业技术部', '陈刚', '社会(S)', '动物福利', '内部提报', ['客户与投资者对动物福利关注度提升。', '建立卧床舒适度、跛行率、体况评分等指标并定期评估。', '跛行率同比下降 1.8 个百分点。']),
  mk('供应商ESG准入与饲草可持续采购', '采购部', '赵敏', '社会(S)', '可持续采购', '内部提报', ['饲草料采购是范围三排放主要来源。', '在 SRM 中嵌入 ESG 准入问卷，核心饲草供应商分级管理。', '核心供应商 ESG 评估覆盖率达 86.4%。']),
  mk('奶农合作与乡村振兴', '公共事务部', '孙丽', '社会(S)', '乡村振兴', '内部提报', ['牧场周边青贮种植户分散，收入不稳定。', '订单农业收购青贮，提供种植技术培训。', '带动周边约 3,000 户种植户增收。']),
  mk('行业标杆：乳企全产业链碳足迹管理', '集团ESG部', '周婷', '环境(E)', '双碳行动', '行业标杆', ['行业领先企业披露“牧场到餐桌”碳足迹。', '建立产品碳足迹核算模型，对标国际乳业组织方法学。', '可作为本集团产品碳足迹建设参考。']),
  mk('行业标杆：ESG治理架构与董事会监督', '集团ESG部', '周婷', '治理(G)', 'ESG治理', '行业标杆', ['港交所要求董事会对 ESG 事宜负责。', '设立董事会 ESG 委员会，管理层设 ESG 工作小组。', '可作为治理架构披露参考。'])
])
const cases = { get value() { return casesL }, set value(v) { casesL.splice(0, casesL.length, ...v) } }
const qa = ref({})
const list = computed(() => cases.value.filter(c => (!qa.value.name || c.name.includes(qa.value.name)) && (!qa.value.org || c.org === qa.value.org) && (!qa.value.issue || c.issue === qa.value.issue) && (!qa.value.st || c.st === qa.value.st)))
async function impCases(u) {
  const rows = parseCSV(await u.raw.text()).slice(1).filter(r => r[0] && !casesL.some(c => c.name === r[0]))
  rows.forEach(r => casesL.unshift({ id: Date.now() + Math.random(), name: r[0], org: r[1] || '集团ESG部', user: store.role.user, dim: r[2] || '环境(E)', issue: r[3] || issueNames[0], src: '批量导入', st: '草稿', content: w5(r.slice(4)) }))
  audit('数据填报', `导入案例 ${rows.length} 条`); ElMessage.success(`已导入 ${rows.length} 条案例（草稿），请补充内容后发布`)
}
function insImg(e) { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { ed.value.focus(); document.execCommand('insertHTML', false, `<img src="${r.result}" style="max-width:100%">`) }; r.readAsDataURL(f) }
function insTbl() { ed.value.focus(); document.execCommand('insertHTML', false, '<table border="1" style="border-collapse:collapse;width:100%"><tr><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></table>') }
const tplL = useList('rtpl', templateSeed), esgChs = computed(() => (tplL.find(t => t.id === 'TPL-01') || tplL[0]).chapters.filter(c => c.lv === 2)), refCh = ref('')
function refTo() { const c = esgChs.value.find(x => x.id === refCh.value); if (!c.mats.includes(cur.value.name)) c.mats.push(cur.value.name); audit('配置变更', `案例引用至报告 ${c.no}`, '-', cur.value.name); ElMessage.success(`已引用至 ${c.no} ${c.title}，撰写人可在编撰页“写作辅助”中看到`); refCh.value = '' }
function open(row) { form.value = row ? { ...row } : { org: store.role.org === '和林牧场' ? '和林牧场' : '集团ESG部', dim: '环境(E)', content: w5([]) }; dlg.value = true }
function cmd(c, v) { document.execCommand(c, false, v) }
function save() {
  if (!form.value.name || !form.value.issue) return ElMessage.warning('请填写案例名称和核心议题')
  const f = { ...form.value, content: ed.value.innerHTML }
  if (f.id) Object.assign(cases.value.find(c => c.id === f.id), f)
  else cases.value.unshift({ ...f, id: Date.now(), user: store.role.user, src: '内部提报', st: '草稿' })
  dlg.value = false; ElMessage.success('保存成功')
}
function del(rows) { ElMessageBox.confirm(`确定删除 ${rows.length} 条案例？`, '提示', { type: 'warning' }).then(() => { cases.value = cases.value.filter(c => !rows.includes(c)); ElMessage.success('已删除') }).catch(() => {}) }
function view(r) { cur.value = r; vd.value = true }
function exp() { downloadText('案例库.csv', toCSV(list.value, [['name', '案例名称'], ['org', '提报单位'], ['user', '提报人'], ['dim', 'ESG维度'], ['issue', '核心议题'], ['src', '来源'], ['st', '状态']])) }
function tpl() { downloadText('案例导入模板（5W1H）.csv', toCSV([], [['a', '案例名称'], ['b', '提报单位'], ['c', '案例所属ESG维度'], ['d', '核心议题'], ...W5H1.map((h, i) => ['w' + i, h])])) }
const others0 = {
  '报告数据': [{ n: '现代牧业 2024 年环境、社会及管治报告（定稿）', c: '历史报告', o: '集团ESG部', d: '2025-04-28' }, { n: '2024 年度温室气体核查报告', c: '核查报告', o: '集团ESG部', d: '2025-05-10' }, { n: 'MSCI ESG 评级报告 2025', c: '评级报告', o: '董事会办公室', d: '2025-09-12' }],
  '企业制度': [{ n: '现代牧业 ESG 管理办法', c: '管理制度', o: '集团ESG部', d: '2025-03-01' }, { n: '温室气体排放核算与报告管理规定', c: '管理制度', o: '集团ESG部', d: '2025-06-15' }, { n: '动物福利管理规范', c: '技术规范', o: '牧业技术部', d: '2024-11-20' }],
  '奖项荣誉': [{ n: '年度 ESG 优秀实践奖', c: 'ESG', o: '公共事务部', d: '2025-08-30' }, { n: '国家级畜禽养殖标准化示范场', c: '行业', o: '和林牧场', d: '2024-12-10' }],
  '模板工具': [{ n: '牧场 ESG 月度数据填报模板', c: '填报模板', o: '集团ESG部', d: '2025-11-30', k: 'esg' }, { n: '牧场组织碳活动数据填报模板', c: '填报模板', o: '集团ESG部', d: '2025-11-28', k: 'carbon' }, { n: 'ESG 年报数据收集模板（集团职能）', c: '填报模板', o: '集团ESG部', d: '2025-12-01', k: 'annual' }, { n: 'ESG 实践案例模板（5W1H）', c: '案例模板', o: '集团ESG部', d: '2025-12-02', k: 'case' }],
  '政策法规': [{ n: '香港联交所《环境、社会及管治报告守则》（附录C2）', c: '披露规则', o: '集团ESG部', d: '2025-01-01' }, { n: 'IFRS S2 气候相关披露', c: '国际准则', o: '集团ESG部', d: '2023-06-26' }, { n: '畜禽规模养殖污染防治条例', c: '法律法规', o: '环保部', d: '2024-05-01' }],
  '凭证': [{ n: '和林牧场 2025年11月 电费发票', c: '原始凭证', o: '和林牧场', d: '2025-12-03' }, { n: 'SRM 柴油出库单 SRM-OUT-2025120318', c: '原始凭证', o: '和林牧场', d: '2025-12-31' }, { n: '关口电表现场照片（钉钉拍照）', c: '现场照片', o: '和林牧场', d: '2026-01-02' }]
}
const oth = useList('kb-others', others0)
const oq = ref(''), oqa = ref(''), oView = ref(null), oDlg = ref(false), oCur = ref({})
const oFields = [{ k: 'n', label: '名称', required: true, full: true }, { k: 'c', label: '分类', required: true }, { k: 'o', label: '提报单位', type: 'select', create: true, options: orgs }, { k: 'd', label: '更新时间', type: 'date' }, { k: 'files', label: '文件', type: 'file' }, { k: 'desc', label: '说明', type: 'textarea', rows: 2 }]
function oEdit(r) { oCur.value = r ? { ...r, _i: oth[tab.value].indexOf(r) } : { o: '集团ESG部', d: '2026-01-08' }; oDlg.value = true }
function oSave(m) { const l = oth[tab.value] || (oth[tab.value] = []); const i = m._i; delete m._i; if (i >= 0 && i !== undefined) l.splice(i, 1, m); else l.unshift(m); audit('数据填报', `知识库 ${tab.value}：${m.n}`); ElMessage.success('已保存') }
function oDown(r) {
  if (r.k === 'case') { downloadText(r.n + '.doc', `<html><meta charset="utf-8"><body><h1>${r.n}</h1><table border="1" style="border-collapse:collapse;width:100%"><tr><td>案例名称</td><td></td></tr><tr><td>提报单位</td><td></td></tr><tr><td>核心议题</td><td></td></tr>${W5H1.map(h => `<tr><td style="width:160px">${h}</td><td style="height:60px"></td></tr>`).join('')}<tr><td>佐证材料</td><td></td></tr></table></body></html>`, 'application/msword'); return audit('导出', '知识库文件 ' + r.n) }
  if (r.k) { const items = r.k === 'esg' ? fillRows().map(x => [x.code, x.name, x.unit]) : r.k === 'carbon' ? carbonRows().rows.map(x => [x.scope, x.src + '：' + x.item, x.unit]) : indicators.filter(i => /^[SG]-/.test(i.code)).map(i => [i.code, i.name, i.unit]); downloadText(r.n + '.csv', toCSV(items, [[x => x[0], r.k === 'carbon' ? '范围' : '指标编码'], [x => x[1], r.k === 'carbon' ? '排放源' : '指标名称'], [x => x[2], '单位'], [() => '', '本期值'], [() => '', '说明']])); return audit('导出', '知识库文件 ' + r.n) }
  downloadText(r.n.replace(/[\\/:*?"<>|]/g, '_') + (/\.\w{3,4}$/.test(r.n) ? '' : '.txt'), `${r.n}\n分类：${r.c}\n提报单位：${r.o}\n更新时间：${r.d}`); audit('导出', '知识库文件 ' + r.n) }
</script>
<style scoped>
.g3f{display:grid;grid-template-columns:repeat(3,1fr);column-gap:20px}
.g3f :deep(.el-select){width:100%}
.rte{border:1px solid var(--c-dcdfe6);border-radius:4px;width:100%}
.rtb{display:flex;gap:14px;padding:6px 10px;border-bottom:1px solid var(--c-eee);font-size:13px;color:var(--c-text-2);cursor:pointer;user-select:none}
.rtc{min-height:200px;padding:10px 14px;outline:none;line-height:1.8}
.rtc :deep(h3),.vc :deep(h3){font-size:15px;margin:8px 0 4px;color:var(--md-green-d)}
.vc{line-height:1.9}
</style>
