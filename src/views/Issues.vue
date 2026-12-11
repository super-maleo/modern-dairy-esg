<template>
  <div class="page"><div class="card">
    <div class="fwbar"><span>指标框架：</span><span v-for="f in fws" :key="f" class="fwp" :class="{ on: fw === f }" @click="fw = f">{{ f }}</span></div>
    <el-tabs v-model="tab">
      <el-tab-pane label="议题清单" name="list">
        <div class="flex" style="margin-bottom:10px" v-if="!ro">
          <el-upload :auto-upload="false" :show-file-list="false" accept=".csv" :on-change="imp"><el-button type="primary" size="small" icon="Upload">导入</el-button></el-upload>
          <el-button type="primary" size="small" icon="Download" @click="exp">导出</el-button><el-button type="primary" size="small" icon="Document" @click="tplDl">下载模板</el-button>
          <el-button type="primary" size="small" icon="Delete" :disabled="!picked.length" @click="del(picked)">批量删除</el-button><el-button type="primary" size="small" icon="Plus" @click="edit()">添加</el-button>
          <el-button size="small" icon="CopyDocument" @click="inhDlg = true">继承 2024 议题</el-button></div>
        <div class="toolbar"><span>议题名称：</span><el-input v-model="q.name" placeholder="请输入议题名称" style="width:180px" clearable /><span>适用指引：</span><el-select v-model="q.g" placeholder="请选择" style="width:150px" clearable><el-option v-for="f in fws.slice(1)" :key="f" :value="f" /></el-select><span>所属板块：</span><el-select v-model="q.dim" placeholder="请选择" style="width:150px" clearable><el-option v-for="(v, k) in DIM" :key="k" :label="v" :value="k" /></el-select><div class="sp"></div><el-button type="primary" icon="Search" @click="qq = { ...q }">查询</el-button><el-button type="info" icon="Refresh" @click="q = { name: '', g: '', dim: '' }; qq = { ...q }">重置</el-button></div>
        <el-table :data="list" border @selection-change="s => picked = s">
          <el-table-column type="selection" width="45" /><el-table-column type="index" label="序号" width="60" /><el-table-column prop="name" label="议题名称" min-width="180" /><el-table-column label="FRESH 支柱" width="110" align="center"><template #default="{ row }">{{ row.pillar || '-' }}</template></el-table-column>
          <el-table-column label="所属板块" width="100" align="center"><template #default="{ row }"><span class="pill" :class="{ blue: row.dim === 'S', warn: row.dim === 'G' }">{{ DIM[row.dim] }}</span></template></el-table-column>
          <el-table-column label="适用指引" min-width="220"><template #default="{ row }">{{ row.guides.join(' · ') }}</template></el-table-column>
          <el-table-column label="财务重要性" width="100" align="center"><template #default="{ row }">{{ row.fin ?? '待评估' }}</template></el-table-column><el-table-column label="影响重要性" width="100" align="center"><template #default="{ row }">{{ row.imp ?? '待评估' }}</template></el-table-column>
          <el-table-column v-if="!ro" label="操作" width="130"><template #default="{ row }"><span class="link" @click="edit(row)">编辑</span>&nbsp;&nbsp;<span class="link" @click="del([row])">删除</span></template></el-table-column>
        </el-table>
      </el-tab-pane>
      <el-tab-pane label="双重实质性评估问卷" name="survey"><Survey class="embed" /></el-tab-pane>
      <el-tab-pane label="实质性矩阵" name="matrix"><Matrix class="embed" /></el-tab-pane>
    </el-tabs>
  </div>
  <FormDialog v-model="dlg" :title="cur.id ? '编辑议题' : '添加议题'" :fields="fields" :data="cur" @save="save" />
  <el-dialog v-model="inhDlg" title="继承 2024 年议题" width="560px" append-to-body>
    
    <el-checkbox-group v-model="inh" style="display:flex;flex-direction:column;gap:6px"><el-checkbox v-for="i in last" :key="i.name" :value="i.name" :disabled="has(i.name)">{{ i.name }}（{{ DIM[i.dim] }}）<span v-if="has(i.name)" class="muted">已存在</span></el-checkbox></el-checkbox-group>
    <template #footer><el-button @click="inhDlg = false">取消</el-button><el-button type="primary" :disabled="!inh.length" @click="doInh">继承所选（{{ inh.length }}）</el-button></template>
  </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { issues } from '../mock'
import FormDialog from '../components/FormDialog.vue'
import { store } from '../store'
import { useList, audit } from '../crud'
import { downloadText, toCSV, parseCSV } from '../utils'
const ro = store.role.readonly
const DIM = { E: '环境', S: '社会', G: '治理' }
const special = ['循环农牧业', '动物福利', '卓越品质', '乡村振兴', '数智化创新']
const gOf = i => [...(special.includes(i.name) ? ['企业特色'] : []), '港交所', 'GRI', ...(i.dim === 'E' ? ['ISSB', 'CDP'] : i.dim === 'S' ? ['MSCI'] : ['上交所']), ...(['双碳行动', '可持续运营', '生物多样性'].includes(i.name) ? ['CSRD'] : []), ...(['乡村振兴', 'ESG治理'].includes(i.name) ? ['国资委'] : [])]
const list0 = useList('issues', issues.map((i, k) => ({ id: 'IS-' + String(k + 1).padStart(2, '0'), ...i, guides: gOf(i) })))
const q = ref({ name: '', g: '', dim: '' }), qq = ref({ ...q.value }), picked = ref([])
const list = computed(() => list0.filter(i => (fw.value === '全部' || i.guides.includes(fw.value)) && (!qq.value.name || i.name.includes(qq.value.name)) && (!qq.value.g || i.guides.includes(qq.value.g)) && (!qq.value.dim || i.dim === qq.value.dim)))
const fields = [{ k: 'name', label: '议题名称', required: true, full: true }, { k: 'pillar', label: 'FRESH 支柱', type: 'select', options: ['未来', '责任', '环境', '社会', '健康'] }, { k: 'dim', label: '所属板块', type: 'radio', options: [{ label: '环境', value: 'E' }, { label: '社会', value: 'S' }, { label: '治理', value: 'G' }], def: 'E' }, { k: 'guides', label: '适用指引', type: 'select', multiple: true, options: ['企业特色', '港交所', 'GRI', 'ISSB', 'MSCI', 'CDP', 'CSRD', '上交所', '国资委'], full: true }, { k: 'desc', label: '议题说明', type: 'textarea' }]
const dlg = ref(false), cur = ref({})
function edit(r) { cur.value = r ? JSON.parse(JSON.stringify(r)) : { guides: ['港交所', 'GRI'] }; dlg.value = true }
function save(m) { if (m.id) Object.assign(list0.find(i => i.id === m.id), m); else list0.push({ ...m, id: 'IS-' + Date.now().toString().slice(-5), fin: null, imp: null }); audit('配置变更', '议题 ' + m.name); ElMessage.success(m.id ? '已保存' : '已添加，评分待本年度双重实质性评估问卷回收后生成') }
async function del(l) { await ElMessageBox.confirm(`删除 ${l.length} 个议题？已用于评估问卷的议题删除后不影响历史评估结果。`, '删除议题', { type: 'warning' }); l.forEach(r => list0.splice(list0.indexOf(r), 1)); audit('配置变更', `删除议题 ${l.length} 项`) }
const H = [['name', '议题名称'], [r => DIM[r.dim], '所属板块'], [r => r.guides.join('/'), '适用指引'], [r => r.fin ?? '', '财务重要性'], [r => r.imp ?? '', '影响重要性']]
const exp = () => downloadText('ESG议题清单_2025.csv', toCSV(list.value, H))
const tplDl = () => downloadText('议题导入模板.csv', toCSV([{ name: '示例：包装材料减量', dim: 'E', guides: ['港交所', 'GRI'] }], H.slice(0, 3)))
async function imp(u) {
  const rows = parseCSV(await u.raw.text()).slice(1), inv = { 环境: 'E', 社会: 'S', 治理: 'G' }
  const add = rows.filter(r => r[0] && !list0.some(i => i.name === r[0])).map(r => ({ id: 'IS-' + Math.random().toString().slice(2, 7), name: r[0].replace(/^示例：/, ''), dim: inv[r[1]] || 'E', guides: (r[2] || '港交所').split('/'), fin: null, imp: null }))
  list0.push(...add); audit('配置变更', `导入议题 ${add.length} 项`); ElMessage.success(`导入 ${add.length} 项，跳过重复 ${rows.length - add.length} 项`)
}
const last = [...issues.map(i => ({ name: i.name, dim: i.dim })), { name: '包装材料减量', dim: 'E' }, { name: '水资源管理', dim: 'E' }]
const has = n => list0.some(i => i.name === n), inhDlg = ref(false), inh = ref([])
function doInh() { inh.value.forEach(n => { const x = last.find(i => i.name === n); list0.push({ id: 'IS-' + Math.random().toString().slice(2, 7), ...x, guides: ['港交所', 'GRI'], fin: null, imp: null }) }); ElMessage.success(`已继承 ${inh.value.length} 项`); inh.value = []; inhDlg.value = false }
import Survey from './Survey.vue'
import Matrix from './Matrix.vue'
const fws = ['全部', '企业特色', '港交所', 'GRI', 'ISSB', 'MSCI', 'CDP', 'CSRD', '上交所', '国资委']
const fw = ref('全部'), tab = ref('list')
</script>
<style scoped>
.fwbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.fwp{padding:4px 12px;border-radius:14px;border:1px solid var(--c-dcdfe6);font-size:12px;cursor:pointer}.fwp.on{background:var(--md-act);color:var(--c-white);border-color:var(--md-act)}
.embed{padding:0 !important}
.embed :deep(.card){box-shadow:none;border:1px solid var(--c-line)}
</style>
