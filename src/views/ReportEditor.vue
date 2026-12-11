<template>
  <div class="page">
    <div class="ed" :style="{ gridTemplateColumns: (L ? '250px' : '36px') + ' minmax(0, 1fr) ' + (R ? '320px' : '36px') }">
      <Pane side="left" v-model:open="L" title="报告目录"><div class="card dir">
        <div class="card-title"><h3>报告目录</h3></div>
        <div v-for="c in chapters" :key="c.id" class="ti" :class="{ l1: c.lv === 1, on: c.id === cid }" @click="c.lv === 2 && pick(c.id)">
          <span>{{ c.no }} {{ c.title }}</span><i v-if="c.lv === 2" class="dot" :class="cls(state(c))" :title="state(c)"></i>
        </div>
        <div class="legend"><span v-for="s in ['待编撰', '编撰中', '待审核', '已完成']" :key="s"><i class="dot" :class="cls(s)"></i>{{ s }}</span></div>
      </div></Pane>
      <div class="mid">
        <div class="card bar">
          <el-button @click="$router.push('/report/list')">返回</el-button><span class="yr">{{ rep.year }} 年度</span><b class="nm" :title="rep.name">{{ rep.name }}</b><span class="pill nw" :class="{ gray: rep.status === '已定稿' }">{{ rep.status }}</span>
          <span class="muted nw">{{ vers[0] ? vers[0].v : '' }}</span>
          <div class="flex" style="margin-left:auto">
            <el-radio-group v-model="lang" size="small"><el-radio-button value="zh">中文</el-radio-button><el-radio-button value="en">English</el-radio-button></el-radio-group>
            <el-button size="small" icon="Clock" @click="verDlg = true">版本历史</el-button>
            <el-dropdown trigger="click" @command="exportAs"><el-button size="small" type="primary" icon="Download">导出报告</el-button><template #dropdown><el-dropdown-menu><el-dropdown-item command="word">Word（全文）</el-dropdown-item><el-dropdown-item command="pdf">PDF（打印）</el-dropdown-item></el-dropdown-menu></template></el-dropdown>
          </div>
        </div>
        <div class="card paper">
          <div class="ph">
            <div><div class="muted">第 {{ ch.no }} 章，责任人：{{ ch.dept }} {{ ch.owner }}，{{ state(ch) }}</div><h2>{{ ch.title }}</h2></div>
            <div class="flex" v-if="editable"><el-button @click="load">取消</el-button><el-button type="primary" @click="saveDoc()">保存</el-button><el-button v-if="state(ch) !== '待审核' && state(ch) !== '已完成'" @click="submit">提交审核</el-button></div>
            <div class="flex" v-else-if="canReview"><el-button type="primary" @click="review(true)">审核通过</el-button><el-button @click="review(false)">退回修改</el-button></div>
            <span v-else class="pill gray">{{ ro ? '只读，可批注' : rep.status === '已定稿' ? '已定稿' : state(ch) === '已完成' ? '章节已审核完成' : '非本人章节，只读' }}</span>
          </div>
          <div class="tb" v-if="editable">
            <el-button-group size="small"><el-button @click="cmd('bold')"><b>B</b></el-button><el-button @click="cmd('italic')"><i>I</i></el-button><el-button @click="cmd('underline')"><u>U</u></el-button><el-button @click="cmd('formatBlock', 'h3')">标题</el-button><el-button @click="cmd('insertUnorderedList')">• 列表</el-button><el-button @click="cmd('insertOrderedList')">1. 列表</el-button></el-button-group>
            <el-upload :auto-upload="false" :show-file-list="false" accept="image/*" :on-change="insImg"><el-button size="small" icon="Picture">插入图片</el-button></el-upload>
            <el-button size="small" icon="Grid" @click="insTable">插入表格</el-button>
            <el-button size="small" type="primary" plain icon="DataAnalysis" @click="insDlg = true">插入已审核数据</el-button>
            <el-button size="small" icon="Collection" @click="caseDlg = true">插入案例</el-button>
            <el-button-group size="small"><el-button @click="cmd('removeFormat')">清除格式</el-button><el-button @click="cmd('undo')">撤销</el-button><el-button @click="cmd('redo')">重做</el-button></el-button-group>
          </div>
          <div ref="doc" class="doc" :contenteditable="editable" @input="dirty = true"></div>
          <div class="muted foot">{{ dirty ? '有未保存的修改' : '当前内容已保存' }}，最近更新：{{ meta.at || '-' }}{{ meta.by ? '（' + meta.by + '）' : '' }}</div>
        </div>
      </div>
      <Pane side="right" v-model:open="R" title="写作辅助"><div class="card side">
        <el-tabs v-model="sideTab">
          <el-tab-pane label="写作辅助" name="a">
            <div class="sh">披露要求</div><div class="box">{{ ch.map }}</div>
            <div class="sh">写作指引</div><div class="box warn">{{ ch.guide || '模板未配置写作指引' }}</div>
            <div class="sh">关联指标</div>
            <div v-for="i in chInds" :key="i.code" class="ind"><span>{{ i.name }}</span><b>{{ i.value == null ? '定性' : fmt(i.value, i.prec) }}</b><span v-if="editable && i.value != null" class="link" @click="insertInds([i])">插入</span></div>
            <div v-if="!chInds.length" class="muted">无</div>
            <div class="sh">引用案例</div><div v-for="m in ch.mats" :key="m" class="muted">· {{ m }}</div><div v-if="!ch.mats.length" class="muted">无</div>
            <div class="sh">生成提示词</div><el-input v-model="promptTxt" type="textarea" :autosize="{ minRows: 4, maxRows: 10 }" size="small" :readonly="!editable" />
            <el-button v-if="editable" type="primary" style="width:100%;margin-top:10px" icon="MagicStick" @click="draft">按提示词生成初稿</el-button>
            
          </el-tab-pane>
          <el-tab-pane :label="`批注（${chComments.filter(c => !c.done).length}）`" name="c">
            <div class="cin"><el-input v-model="newC" type="textarea" :rows="2" placeholder="对本章节添加批注" /><el-button size="small" type="primary" :disabled="!newC" @click="addC">发表批注</el-button></div>
            <div v-for="c in chComments" :key="c.id" class="ci" :class="{ done: c.done }">
              <div class="flex"><el-avatar :size="22">{{ c.u[0] }}</el-avatar><b>{{ c.u }}</b><span class="muted">{{ c.t }}</span><span v-if="c.done" class="pill gray" style="margin-left:auto">已解决</span></div>
              <p>{{ c.c }}</p>
              <div v-for="r in c.replies" :key="r.t" class="rp"><b>{{ r.u }}</b>：{{ r.c }} <span class="muted">{{ r.t }}</span></div>
              <div v-if="replyId === c.id" class="cin"><el-input v-model="replyTxt" size="small" placeholder="回复内容" /><el-button size="small" @click="doReply(c)">回复</el-button></div>
              <span class="link" @click="replyId = c.id">回复</span><template v-if="!ro && !c.done"> <span class="link" @click="c.done = true">解决</span></template>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div></Pane>
    </div>
    <el-dialog v-model="insDlg" title="插入已审核 ESG 指标数据" width="680px" append-to-body>
      <el-table :data="quant" @selection-change="s => pickI = s" max-height="360" size="small"><el-table-column type="selection" width="40" /><el-table-column prop="code" label="编码" width="110" /><el-table-column prop="name" label="指标" /><el-table-column label="2025 发布值" align="right"><template #default="{ row }">{{ fmt(row.value, row.prec) }} {{ row.unit }}</template></el-table-column></el-table>
      <template #footer><el-button type="primary" :disabled="!pickI.length" @click="insertInds(pickI); insDlg = false">插入数据表</el-button></template>
    </el-dialog>
    <el-dialog v-model="caseDlg" title="插入案例（来自案例库）" width="560px" append-to-body>
      <div v-for="c in caseList" :key="c.t" class="case" @click="insCase(c)"><b>{{ c.t }}</b><div class="muted">{{ c.d }}</div></div>
    </el-dialog>
    <el-drawer v-model="verDlg" title="版本历史" size="400px">
      <el-timeline><el-timeline-item v-for="v in vers" :key="v.v" :timestamp="v.t"><b>{{ v.v }}</b> {{ v.u }}<div class="muted">{{ v.d }}</div><span v-if="!ro && v !== vers[0] && v.snap" class="link" @click="rollback(v)">回滚到此版本</span></el-timeline-item></el-timeline>
    </el-drawer>
  </div>
</template>
<script setup>
import Pane from '../components/Pane.vue'
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { indicators, fmt } from '../mock'
import { templateSeed, reportSeed, chapterStateSeed, contentSeed, commentSeed, versionSeed , defaultPrompt, draftHtml, caseList, indTable as indTableM } from '../reportMaster'
import { store } from '../store'
import { useList, audit, nowStr } from '../crud'
import { downloadText } from '../utils'
const route = useRoute(), ro = store.role.readonly
const tpls = useList('rtpl', templateSeed), reps = useList('reports', reportSeed), chs = useList('chstate', chapterStateSeed)
const contents = useList('rcontent', contentSeed), cms = useList('rcomments', commentSeed), allVers = useList('rversions', { 'R-2025-ESG': versionSeed })
const rep = computed(() => reps.find(r => r.id === (route.query.id || 'R-2025-ESG')) || reps[0])
const chapters = computed(() => (tpls.find(t => t.id === rep.value.tpl) || tpls[0]).chapters)
const vers = computed(() => allVers[rep.value.id] || (allVers[rep.value.id] = []))
const cid = ref(''), lang = ref('zh'), sideTab = ref('a'), doc = ref(), dirty = ref(false)
const ch = computed(() => chapters.value.find(c => c.id === cid.value) || chapters.value.find(c => c.lv === 2) || chapters.value[0])
const state = c => (chs[rep.value.id] || {})[c.id] || (rep.value.status === '已定稿' ? '已完成' : rep.value.issued ? '待编撰' : '未分配')
const cls = s => ({ 已完成: 'ok', 编撰中: 'ing', 待审核: 'rv', 待编撰: 'todo' }[s] || 'todo')
const L = ref(true), R = ref(true)
const isOwner = computed(() => store.role.key === 'group')  // 演示：集团管理员代表本人章节撰写人与审核人
const editable = computed(() => !ro && isOwner.value && rep.value.status !== '已定稿' && state(ch.value) !== '已完成' && state(ch.value) !== '待审核')
const canReview = computed(() => !ro && store.role.key === 'group' && state(ch.value) === '待审核')
const key = (c = ch.value) => `${rep.value.id}|${c.id}|${lang.value}`
const meta = computed(() => contents[key() + '|meta'] || {})
function html(c) { return contents[key(c)] || `<h2>${c.no} ${c.title}</h2><p style="color:#909399">（本章节尚未撰写）</p>` }
function load() { if (doc.value) doc.value.innerHTML = html(ch.value); dirty.value = false }
function pick(id) { if (dirty.value) saveDoc(true); cid.value = id }
watch([cid, lang, () => rep.value.id], () => nextTick(load))
onMounted(() => { cid.value = (chapters.value.find(c => c.id === route.query.ch) || chapters.value.find(c => c.lv === 2 && state(c) === '编撰中') || chapters.value.find(c => c.lv === 2 && state(c) === '待编撰') || ch.value).id; load(); if (route.query.export) exportAs('word') })
function saveDoc(silent) {
  contents[key()] = doc.value.innerHTML; contents[key() + '|meta'] = { at: nowStr().slice(0, 16), by: store.role.user }
  const st = chs[rep.value.id] || (chs[rep.value.id] = {}); if (['待编撰', '未分配', undefined].includes(st[ch.value.id])) st[ch.value.id] = '编撰中'
  const v = vers.value, n = v.length ? +v[0].v.split('.')[1] + 1 : 1
  v.unshift({ v: 'v0.' + n, u: store.role.user, t: nowStr().slice(0, 16), d: `${ch.value.no} ${ch.value.title}${lang.value === 'en' ? '（英文）' : ''} 保存`, snap: { k: key(), h: doc.value.innerHTML } })
  dirty.value = false; audit('数据填报', `报告章节 ${rep.value.name} ${ch.value.no}`, '-', v[0].v); if (!silent) ElMessage.success('已保存为 ' + v[0].v)
}
function submit() { saveDoc(true); chs[rep.value.id][ch.value.id] = '待审核'; ElMessage.success('已提交章节审核') }
async function review(ok) {
  const st = chs[rep.value.id]
  if (ok) { st[ch.value.id] = '已完成'; ElMessage.success('章节审核通过') } else { const { value } = await ElMessageBox.prompt('退回意见', '退回修改', { inputValue: '请补充与 2024 年对比说明' }); st[ch.value.id] = '编撰中'; cms.unshift({ id: Date.now(), ch: ch.value.id, rep: rep.value.id, u: store.role.user, t: nowStr().slice(0, 16), c: '【退回】' + value, replies: [], done: false }) }
  audit('数据审核', `报告章节 ${ch.value.no}`, '待审核', st[ch.value.id])
}
function rollback(v) { contents[v.snap.k] = v.snap.h; vers.value.unshift({ v: 'v0.' + (+vers.value[0].v.split('.')[1] + 1), u: store.role.user, t: nowStr().slice(0, 16), d: '回滚至 ' + v.v, snap: v.snap }); load(); verDlg.value = false; ElMessage.success('已回滚至 ' + v.v + '，并生成新版本') }
// 编辑工具
function cmd(c, v) { document.execCommand(c, false, v); dirty.value = true }
function insert(h) { doc.value.focus(); doc.value.insertAdjacentHTML('beforeend', h); dirty.value = true }
function insImg(u) { const r = new FileReader(); r.onload = () => insert(`<p><img src="${r.result}" style="max-width:100%"></p>`); r.readAsDataURL(u.raw) }
function insTable() { insert('<table class="dt"><thead><tr><th>项目</th><th>2024</th><th>2025</th></tr></thead><tbody><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table><p></p>') }
const quant = indicators.filter(i => i.fn), pickI = ref([]), insDlg = ref(false), caseDlg = ref(false)
const chInds = computed(() => ch.value.inds.map(c => indicators.find(i => i.code === c)).filter(Boolean))
const indTable = l => indTableM(l, lang.value)
function insertInds(l) { insert(indTable(l)); ElMessage.success('已插入数据表，来源链接可追溯至发布值') }
function insCase(c) { insert(`<div class="case-box"><b>案例：${c.t}</b><p>${c.d}</p></div><p></p>`); caseDlg.value = false }
const promptTxt = ref('')
watch(() => ch.value && ch.value.id, () => { promptTxt.value = ch.value.prompt || defaultPrompt(ch.value) }, { immediate: true })
function draft() {
  doc.value.innerHTML = draftHtml({ ...ch.value, prompt: promptTxt.value }, lang.value); dirty.value = true; ElMessage.success('初稿已生成')
}
// 批注
const newC = ref(''), replyId = ref(null), replyTxt = ref('')
const chComments = computed(() => cms.filter(c => c.ch === ch.value.id && (!c.rep || c.rep === rep.value.id)))
function addC() { cms.unshift({ id: Date.now(), ch: ch.value.id, rep: rep.value.id, u: `${store.role.user}${ro ? '（鉴证机构）' : ''}`, t: nowStr().slice(0, 16), c: newC.value, replies: [], done: false }); newC.value = ''; audit('数据审核', `报告批注 ${ch.value.no}`); ElMessage.success('批注已发表，已通知章节撰写人') }
function doReply(c) { if (!replyTxt.value) return; c.replies.push({ u: store.role.user, t: nowStr().slice(0, 16), c: replyTxt.value }); replyTxt.value = ''; replyId.value = null }
// 版本与导出
const verDlg = ref(false)
function full() { return chapters.value.map(c => c.lv === 1 ? `<h1>${c.no}、${c.title}</h1>` : (contents[`${rep.value.id}|${c.id}|${lang.value}`] || `<h2>${c.no} ${c.title}</h2><p>（待撰写）</p>`)).join('') }
function exportAs(t) {
  if (dirty.value) saveDoc(true)
  const css = ':root{--b:#bbb;--h:#f0f9ec}body{font-family:PingFang SC,Microsoft YaHei,sans-serif;line-height:1.8}table{border-collapse:collapse;width:100%}td,th{border:1px solid var(--b);padding:4px 8px}th{background:var(--h)}'
  const body = `<h1 style="text-align:center">${rep.value.name}</h1>${full()}`
  if (t === 'word') downloadText(rep.value.name + '.doc', `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><meta charset="utf-8"><style>${css}</style><body>${body}</body></html>`, 'application/msword')
  else { const w = window.open(''); w.document.write(`<meta charset="utf-8"><title>${rep.value.name}</title><style>${css}body{padding:40px}</style>${body}`); w.document.close(); w.print() }
  audit('导出', `${rep.value.name}（${t === 'word' ? 'Word' : 'PDF'}）`)
}
</script>
<style scoped>
.ed{display:grid;gap:14px;align-items:start}.mid{min-width:0}
.dir{max-height:calc(100vh - 110px);overflow:auto}.ti{display:flex;justify-content:space-between;align-items:center;padding:7px 10px;font-size:13px;border-radius:4px;cursor:pointer}.ti.l1{font-weight:700;cursor:default;margin-top:4px}.ti:not(.l1){padding-left:20px}.ti.on{background:var(--c-f0f9ec);color:var(--md-act);font-weight:700}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}.dot.ok{background:var(--md-act)}.dot.ing{background:var(--c-warn)}.dot.rv{background:var(--md-blue)}.dot.todo{background:var(--c-dcdfe6)}
.legend{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--md-sub);margin-top:12px;padding-top:10px;border-top:1px solid var(--c-line)}.legend span{display:flex;align-items:center;gap:4px}
.bar{display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}.nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.nw{white-space:nowrap}.yr{white-space:nowrap;border:1px solid var(--c-line);border-radius:4px;padding:4px 10px;font-size:13px}
.paper{border-top:3px solid var(--md-act)}.ph{display:flex;justify-content:space-between;align-items:flex-start}.ph h2{margin:4px 0 10px;font-size:22px}
.tb{display:flex;gap:8px;flex-wrap:wrap;padding:8px;background:var(--c-fill);border:1px solid var(--c-line);border-bottom:0}
.doc{min-height:480px;outline:none;padding:16px 26px;line-height:1.9;font-size:14px;border:1px solid var(--c-line)}
.doc :deep(table){border-collapse:collapse;width:100%;margin:10px 0;font-size:13px}.doc :deep(th){background:var(--c-f0f9ec)}.doc :deep(td),.doc :deep(th){border:1px solid var(--c-dcdfe6);padding:6px 8px}
.doc :deep(a){color:var(--md-act)}.doc :deep(.case-box){border-left:3px solid var(--md-act);background:var(--c-f8fbf7);padding:8px 12px;margin:10px 0}
.foot{margin-top:8px;font-size:12px}
.side .sh{font-weight:700;font-size:13px;margin:12px 0 6px}.box{font-size:13px;line-height:1.7;padding:8px 10px;border-radius:4px;background:var(--c-fill)}.box.warn{background:var(--c-fffaf0);border:1px solid var(--c-ffd591)}
.ind{display:flex;gap:6px;font-size:12px;padding:4px 0;border-bottom:1px dashed var(--c-line)}.ind span:first-child{flex:1}
.cin{display:flex;flex-direction:column;gap:6px;align-items:flex-end;margin-bottom:10px}
.ci{padding:10px 0;border-bottom:1px solid var(--c-line);font-size:13px}.ci p{margin:6px 0}.ci.done{opacity:.7}.rp{background:var(--c-fill);padding:4px 8px;margin:4px 0;border-radius:4px;font-size:12px}
.case{padding:10px;border:1px solid var(--c-line);border-radius:6px;margin-bottom:8px;cursor:pointer}.case:hover{border-color:var(--md-act)}
</style>
