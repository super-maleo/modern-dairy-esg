<template>
  <div class="page">
    <div class="card">
      <div class="card-title"><h3>报告模板</h3><div class="flex" v-if="!ro"><el-upload :auto-upload="false" :show-file-list="false" accept=".doc,.docx,.pdf" :on-change="importTpl"><el-button type="primary" icon="Upload">导入历史报告模板</el-button></el-upload><el-button type="primary" icon="Plus" @click="editTpl()">新建模板</el-button></div></div>
      <div class="tpls">
        <div v-for="t in tpls" :key="t.id" class="tpl" :class="{ on: t.id === selId }" @click="selId = t.id">
          <div class="flex"><b>{{ t.name }}</b><span class="muted" style="margin-left:auto">{{ t.lang }}</span></div>
          <div class="muted">{{ t.chapters.length }} 个章节，{{ used(t) }} 份报告使用，更新于 {{ t.updated }}</div>
          <div class="muted">{{ t.fw }}，{{ t.from }}</div>
          <div class="stt" :class="t.status === '启用' ? 'ok' : ''">{{ t.status === '启用' ? '启用中' : '已停用' }}</div>
          <div class="ops" v-if="!ro" @click.stop><span class="link" @click="editTpl(t)">编辑</span><span class="link" @click="copyTpl(t)">复制</span><span class="link" @click="t.status = t.status === '启用' ? '停用' : '启用'">{{ t.status === '启用' ? '停用' : '启用' }}</span><span class="link" @click="delTpl(t)">删除</span></div>
        </div>
      </div>
    </div>
    <div class="grid" :style="{ gridTemplateColumns: (pL ? '280px' : '36px') + ' minmax(0, 1fr)' }" v-if="tpl">
      <Pane side="left" v-model:open="pL" title="章节大纲"><div class="card">
        <div class="card-title"><h3>章节大纲</h3></div><div class="muted" style="margin:-6px 0 10px;font-size:12px">{{ tpl.name }}</div>
        <el-button v-if="!ro" size="small" icon="Plus" @click="editCh(null, 1)">一级章节</el-button>
        <div class="tree"><div class="ti" :class="{ on: !chSel }" @click="chSel = ''">全部章节</div>
          <div v-for="c in tpl.chapters" :key="c.id" class="ti" :class="{ l1: c.lv === 1, on: chSel === c.id }" @click="chSel = c.id">{{ c.no }} {{ c.title }}</div></div>
      </div></Pane>
      <div class="card">
        <el-tabs v-model="tab">
          <el-tab-pane label="章节配置" name="c">
            <div class="toolbar" v-if="!ro"><el-button type="primary" icon="Plus" @click="editCh(null, 2)">添加章节</el-button><el-button type="primary" icon="Delete" :disabled="!picked.length" @click="delCh(picked)">批量删除</el-button></div>
            <el-table :data="rows" border size="small" @selection-change="s => picked = s">
              <el-table-column type="selection" width="40" /><el-table-column prop="no" label="序号" width="60" />
              <el-table-column label="章节名称" min-width="170"><template #default="{ row }"><b v-if="row.lv === 1">{{ row.title }}</b><span v-else style="padding-left:12px">{{ row.title }}</span></template></el-table-column>
              <el-table-column prop="topic" label="议题" width="140" /><el-table-column prop="map" label="披露映射" min-width="160" />
              <el-table-column prop="dept" label="责任部门" width="110" /><el-table-column prop="owner" label="撰写人" width="70" />
              <el-table-column label="关联指标" width="80" align="center"><template #default="{ row }">{{ row.inds.length || '-' }}</template></el-table-column>
              <el-table-column v-if="!ro" label="操作" width="170"><template #default="{ row }"><span class="link" @click="editCh(row)">编辑</span> <span class="link" @click="move(row, -1)">上移</span> <span class="link" @click="move(row, 1)">下移</span> <span class="link" @click="delCh([row])">删除</span></template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="写作指引" name="g">
            <el-table :data="rows.filter(r => r.lv === 2)" border size="small">
              <el-table-column label="章节" width="190"><template #default="{ row }">{{ row.no }} {{ row.title }}</template></el-table-column><el-table-column prop="map" label="披露要求" width="190" />
              <el-table-column label="写作指引（编撰时显示在右侧，生成初稿时引用）" min-width="360"><template #default="{ row }"><el-input v-if="!ro" v-model="row.guide" type="textarea" autosize size="small" placeholder="填写本章写作要点、口径说明" /><span v-else>{{ row.guide || '-' }}</span></template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="提示词配置" name="p">
            <el-table :data="rows.filter(r => r.lv === 2)" border size="small">
              <el-table-column label="章节" width="190"><template #default="{ row }">{{ row.no }} {{ row.title }}</template></el-table-column>
              <el-table-column label="生成提示词" min-width="420"><template #default="{ row }"><el-input :model-value="row.prompt || defaultPrompt(row)" @update:model-value="v => (row.prompt = v)" type="textarea" :autosize="{ minRows: 3, maxRows: 9 }" size="small" :readonly="ro" /></template></el-table-column>
              <el-table-column label="操作" width="150"><template #default="{ row }"><span class="link" @click="preview(row)">生成预览</span><template v-if="!ro && row.prompt">&nbsp;&nbsp;<span class="link" @click="row.prompt = ''">恢复默认</span></template></template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="素材与案例" name="m">
            <el-table :data="rows.filter(r => r.lv === 2)" border size="small">
              <el-table-column label="章节" width="190"><template #default="{ row }">{{ row.no }} {{ row.title }}</template></el-table-column>
              <el-table-column label="引用案例（来自案例库）" min-width="380"><template #default="{ row }"><el-select v-if="!ro" v-model="row.mats" multiple size="small" style="width:100%" placeholder="选择案例库中的案例"><el-option v-for="c in caseNames" :key="c" :value="c" /></el-select><span v-else>{{ row.mats.join('、') || '-' }}</span></template></el-table-column>
              <el-table-column label="附件素材" width="200"><template #default="{ row }"><el-upload v-if="!ro" :auto-upload="false" :show-file-list="false" :on-change="u => (row.files = [...(row.files || []), u.name])"><span class="link">上传</span></el-upload><div v-for="f in row.files || []" :key="f" class="muted">{{ f }}</div></template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="数据绑定" name="d">
            <el-table :data="binds" border size="small">
              <el-table-column label="章节" width="200"><template #default="{ row }">{{ row.no }} {{ row.title }}</template></el-table-column><el-table-column prop="code" label="指标编码" width="110" /><el-table-column prop="name" label="指标" min-width="180" />
              <el-table-column label="2025 年度值" align="right" width="150"><template #default="{ row }">{{ row.value == null ? '定性' : fmt(row.value, row.prec) + ' ' + row.unit }}</template></el-table-column>
              <el-table-column label="状态" width="90"><template #default="{ row }"><span class="pill">{{ row.value == null ? '定性素材' : '已锁定' }}</span></template></el-table-column>
              <el-table-column label="追溯" width="70"><template #default="{ row }"><span v-if="row.value != null" class="link" @click="$trace(row.code)">溯源</span></template></el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>
    <el-dialog v-model="pvDlg" :title="pvCh && '生成预览：' + pvCh.no + ' ' + pvCh.title" width="760px"><div class="pv" v-html="pvHtml"></div></el-dialog>
    <FormDialog v-model="tDlg" :title="tCur.id ? '编辑模板' : '新建模板'" :fields="tFields" :data="tCur" @save="saveTpl" />
    <FormDialog v-model="cDlg" :title="cCur.id ? '编辑章节' : '添加章节'" :fields="cFields" :data="cCur" @save="saveCh" />
  </div>
</template>
<script setup>
import Pane from '../components/Pane.vue'
import { issues } from '../mock'
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { templateSeed, reportSeed, esgChapters, defaultPrompt, draftHtml } from '../reportMaster'
import { indicators, fmt } from '../mock'
import { store } from '../store'
import { useList, audit, nowStr } from '../crud'
const ro = store.role.readonly
const tpls = useList('rtpl', templateSeed), reps = useList('reports', reportSeed)
const selId = ref(tpls[0].id), chSel = ref(''), tab = ref('c'), picked = ref([])
const tpl = computed(() => tpls.find(t => t.id === selId.value) || tpls[0])
const used = t => reps.filter(r => r.tpl === t.id).length
const rows = computed(() => { const l = tpl.value.chapters; if (!chSel.value) return l; const i = l.findIndex(c => c.id === chSel.value), c = l[i]; if (c.lv === 2) return [c]; const out = [c]; for (let j = i + 1; j < l.length && l[j].lv === 2; j++) out.push(l[j]); return out })
const binds = computed(() => rows.value.flatMap(c => c.inds.map(code => { const i = indicators.find(x => x.code === code) || {}; return { no: c.no, title: c.title, code, name: i.name, value: i.value, prec: i.prec, unit: i.unit } })))
const caseNames = ['牧场粪污沼气发电与有机肥还田', '牧场屋顶分布式光伏', '饲料添加剂降低肠道甲烷试点', '奶牛福利评估体系建设', '供应商ESG准入与饲草可持续采购', '奶农合作与乡村振兴', '行业标杆：乳企全产业链碳足迹管理', '行业标杆：ESG治理架构与董事会监督']
const tFields = [{ k: 'name', label: '模板名称', required: true, full: true }, { k: 'lang', label: '语言', type: 'select', options: ['中文', '英文', '中 / 英'], def: '中 / 英' }, { k: 'fw', label: '遵循框架', type: 'select', create: true, options: ['港交所ESG守则 · GRI · ISSB S2', 'ISO 14064-1', 'CDP'], def: '港交所ESG守则 · GRI · ISSB S2' }, { k: 'base', label: '章节来源', type: 'select', options: tpls.map(t => ({ label: '复制自：' + t.name, value: t.id })), when: m => !m.id }]
const tDlg = ref(false), tCur = ref({})
function editTpl(t) { tCur.value = t ? { id: t.id, name: t.name, lang: t.lang, fw: t.fw } : { base: tpls[0].id }; tDlg.value = true }
function saveTpl(m) {
  if (m.id) Object.assign(tpls.find(t => t.id === m.id), { name: m.name, lang: m.lang, fw: m.fw, updated: nowStr().slice(0, 16) })
  else { const src = tpls.find(t => t.id === m.base); const id = 'TPL-' + String(tpls.length + 1).padStart(2, '0'); tpls.push({ id, name: m.name, lang: m.lang, fw: m.fw, chapters: JSON.parse(JSON.stringify(src.chapters)), status: '启用', updated: nowStr().slice(0, 16), from: '复制自 ' + src.name }); selId.value = id }
  audit('配置变更', '报告模板 ' + m.name); ElMessage.success('模板已保存')
}
function copyTpl(t) { const id = 'TPL-' + String(tpls.length + 1).padStart(2, '0'); tpls.push({ ...JSON.parse(JSON.stringify(t)), id, name: t.name + '（副本）', status: '停用', updated: nowStr().slice(0, 16), from: '复制自 ' + t.name }); selId.value = id; ElMessage.success('已复制，副本默认停用') }
async function delTpl(t) { if (used(t)) return ElMessage.warning(`有 ${used(t)} 份报告使用该模板，不能删除，可改为停用`); await ElMessageBox.confirm(`删除模板“${t.name}”？`, '删除模板', { type: 'warning' }); tpls.splice(tpls.indexOf(t), 1); selId.value = tpls[0].id }
function importTpl(u) {
  const id = 'TPL-' + String(tpls.length + 1).padStart(2, '0')
  tpls.push({ id, name: u.name.replace(/\.(docx?|pdf)$/i, '') + '（导入）', lang: '中 / 英', fw: '港交所ESG守则 · GRI', chapters: JSON.parse(JSON.stringify(esgChapters)).map(c => ({ ...c, inds: [], guide: '', mats: [] })), status: '停用', updated: nowStr().slice(0, 16), from: '历史报告导入' })
  selId.value = id; audit('配置变更', '导入历史报告模板 ' + u.name)
  ElMessage.success(`已识别 ${esgChapters.length} 个章节标题，请核对责任人与关联指标后启用`)
}
const cFields = [
  { k: 'no', label: '序号', required: true }, { k: 'lv', label: '层级', type: 'radio', options: [{ label: '一级', value: 1 }, { label: '二级', value: 2 }], def: 2 },
  { k: 'title', label: '章节名称', required: true, full: true },
  { k: 'topic', label: '对应议题', type: 'select', create: true, options: issues.map(i => i.name) },
  { k: 'map', label: '披露映射', ph: '如：HKEX A1.2 / GRI 305' }, { k: 'dept', label: '责任部门', type: 'select', create: true, options: ['集团ESG部', '董事会办公室', '牧业技术部', '质量部', '人力资源部', '采购中心', '法务合规部'] },
  { k: 'owner', label: '撰写人', type: 'select', create: true, options: ['周婷', '王磊', '李娜', '陈刚', '赵敏'] },
  { k: 'inds', label: '关联指标', type: 'select', multiple: true, options: indicators.map(i => ({ label: `${i.code} ${i.name}`, value: i.code })), full: true }
]
const cDlg = ref(false), cCur = ref({})
function editCh(c, lv) { cCur.value = c ? JSON.parse(JSON.stringify(c)) : { lv: lv || 2, dept: '集团ESG部', owner: '周婷', topic: '-', inds: [], guide: '', mats: [] }; cDlg.value = true }
function saveCh(m) {
  const l = tpl.value.chapters
  if (m.id) Object.assign(l.find(c => c.id === m.id), m)
  else { m.id = 'c' + Date.now(); const i = chSel.value ? l.findIndex(c => c.id === chSel.value) : l.length - 1; let j = i + 1; while (j < l.length && l[j].lv === 2 && m.lv === 1) j++; l.splice(chSel.value ? j : l.length, 0, m) }
  tpl.value.updated = nowStr().slice(0, 16); audit('配置变更', `报告模板章节 ${m.no} ${m.title}`); ElMessage.success('章节已保存')
}
function move(c, d) { const l = tpl.value.chapters, i = l.indexOf(c), j = i + d; if (j < 0 || j >= l.length) return; l.splice(i, 1); l.splice(j, 0, c) }
async function delCh(list) { await ElMessageBox.confirm(`删除 ${list.length} 个章节？`, '删除章节', { type: 'warning' }); const l = tpl.value.chapters; list.forEach(c => l.splice(l.indexOf(c), 1)); chSel.value = '' }
const pL = ref(true)
const pvDlg = ref(false), pvCh = ref(null), pvHtml = ref('')
function preview(c) { pvCh.value = c; pvHtml.value = draftHtml(c, 'zh'); pvDlg.value = true }
</script>
<style scoped>
.tpls{display:flex;gap:12px;flex-wrap:wrap}
.tpl{width:300px;border:1px solid var(--c-line);border-radius:6px;padding:12px 14px;cursor:pointer;font-size:13px;display:flex;flex-direction:column;gap:6px}
.tpl.on{border-color:var(--md-act);border-left:4px solid var(--md-act);background:var(--c-f8fbf7)}
.stt{padding:4px 8px;border-radius:4px;background:var(--c-f4f4f5);color:var(--md-sub);font-size:12px}.stt.ok{background:var(--c-f0f9ec);color:var(--md-act);border:1px solid var(--c-cfe9c7)}
.ops{display:flex;gap:12px;font-size:12px}
.tree{margin-top:10px;max-height:620px;overflow:auto}.ti{padding:7px 10px;font-size:13px;border-radius:4px;cursor:pointer}.ti.l1{font-weight:700;margin-top:4px}.ti:not(.l1){padding-left:22px}.ti.on{background:var(--c-f0f9ec);color:var(--md-act)}
.pv{line-height:1.9;font-size:14px;max-height:60vh;overflow:auto}.pv :deep(table){border-collapse:collapse;width:100%;font-size:13px}.pv :deep(td),.pv :deep(th){border:1px solid var(--c-line);padding:5px 8px}.pv :deep(.case-box){border-left:3px solid var(--md-act);background:var(--c-f8fbf7);padding:8px 12px;margin:10px 0}
</style>
