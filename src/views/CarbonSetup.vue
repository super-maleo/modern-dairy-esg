<template>
  <div class="page">
    <div class="card">
      <el-tabs v-model="tab">
        <el-tab-pane label="核算边界" name="b">
          <div class="vh"><b>核算边界</b><span class="pill">当前版本 {{ cur.v }}，{{ cur.status }}于 {{ cur.d }}</span></div>
          <el-steps :active="step" finish-status="success" align-center class="steps">
            <el-step v-for="(s, i) in steps" :key="s.t" :title="s.t" :description="s.d" @click="step = i" />
          </el-steps>

          <div v-if="step === 0">
            <h4>第 1 步：选择组织边界合并方法</h4>
            <div class="grid g3">
              <div v-for="c in consolidation" :key="c.k" class="opt" :class="{ on: method === c.k }" @click="!ro && (method = c.k)">
                <div class="flex"><b>{{ c.k }}</b><span v-if="c.rec" class="pill">推荐</span><span class="muted" style="margin-left:auto">{{ c.n }} 家实体纳入</span></div>
                <p class="muted">{{ c.d }}</p>
              </div>
            </div>
          </div>

          <div v-if="step === 1">
            <h4>第 2 步：组织边界（纳入实体） <small class="muted">按 {{ method }}法，{{ ents.filter(e => e.included).length }} 家纳入，{{ ents.filter(e => !e.included).length }} 家不纳入</small></h4>
            <el-table :data="ents" border size="small">
              <el-table-column prop="name" label="实体" min-width="160" /><el-table-column prop="center" label="所属运营中心" width="140" /><el-table-column prop="type" label="类型" width="100" />
              <el-table-column label="持股比例" width="90" align="right"><template #default="{ row }">{{ row.share }}%</template></el-table-column>
              <el-table-column prop="control" label="控制权" width="90" />
              <el-table-column label="纳入范围一、二" width="130" align="center"><template #default="{ row }"><el-switch v-model="row.included" :disabled="ro || row.type === '联营企业' && method !== '股权比例'" size="small" /></template></el-table-column>
              <el-table-column label="计入比例" width="90" align="right"><template #default="{ row }">{{ row.included ? (method === '股权比例' ? row.share : 100) + '%' : '-' }}</template></el-table-column>
              <el-table-column prop="since" label="纳入起始" width="110" /><el-table-column prop="note" label="说明" min-width="260" />
            </el-table>
          </div>

          <div v-if="step === 2">
            <h4>第 3 步：运营边界（范围一、二）</h4>
            <el-table :data="scope12" border size="small">
              <el-table-column prop="scope" label="范围" width="90" /><el-table-column prop="cat" label="排放类别" width="150" /><el-table-column prop="d" label="排放源与方法" min-width="380" />
              <el-table-column label="排放源数" width="90" align="right"><template #default="{ row }">{{ srcCount(row) }}</template></el-table-column>
              <el-table-column label="是否纳入" width="140"><template #default="{ row }"><span class="pill" :class="row.inc === '纳入' ? '' : 'gray'">{{ row.inc }}</span></template></el-table-column>
            </el-table>
            <h4>范围三：GHG Protocol 15 类相关性识别 </h4>
            <el-table :data="s3" border size="small">
              <el-table-column label="类别" width="190"><template #default="{ row }">类别{{ row.c }} {{ row.n }}</template></el-table-column>
              <el-table-column prop="rel" label="相关性" width="80" />
              <el-table-column label="纳入情况" width="150"><template #default="{ row }"><el-select v-if="!ro" v-model="row.inc" size="small"><el-option v-for="o in incOpts" :key="o" :value="o" /></el-select><span v-else>{{ row.inc }}</span></template></el-table-column>
              <el-table-column prop="basis" label="判断依据" min-width="300" /><el-table-column prop="src" label="数据来源" width="130" /><el-table-column prop="dept" label="负责部门" width="110" />
            </el-table>
          </div>

          <div v-if="step === 3">
            <h4>第 4 步：确认发布</h4>
            <div class="grid g4 sum">
              <div class="kpi"><div class="t">合并方法</div><div class="v">{{ method }}</div></div>
              <div class="kpi"><div class="t">纳入实体</div><div class="v">{{ ents.filter(e => e.included).length }}<small>家</small></div><div class="m">3 个运营中心</div></div>
              <div class="kpi"><div class="t">排放源</div><div class="v">{{ srcs.filter(s => s.status === '启用').length }}<small>项</small></div><div class="m">另有 {{ srcs.filter(s => s.status === '待确认').length }} 项待确认</div></div>
              <div class="kpi"><div class="t">范围三纳入类别</div><div class="v">{{ s3.filter(x => x.inc === '纳入' || x.inc.includes('起纳入')).length }}<small>类</small></div><div class="m">{{ s3.filter(x => x.inc.includes('起纳入')).map(x => '类别' + x.c).join('、') }} 自 2026 年起采集</div></div>
            </div>
            <h4>版本记录</h4>
            <el-table :data="vers" border size="small">
              <el-table-column prop="d" label="日期" width="110" /><el-table-column prop="v" label="版本" width="100" /><el-table-column prop="note" label="变更说明" min-width="380" /><el-table-column prop="by" label="发布人" width="90" />
              <el-table-column label="状态" width="90"><template #default="{ row }"><span class="pill" :class="row.status === '已发布' ? '' : 'gray'">{{ row.status }}</span></template></el-table-column>
            </el-table>
            <div class="foot" v-if="canEdit"><el-input v-model="note" placeholder="本次变更说明（必填）" style="width:420px" /><el-button type="primary" icon="Promotion" @click="publish">发布新版本并生成填报任务</el-button></div>
          </div>
          <div class="foot"><el-button v-if="step > 0" @click="step--">上一步</el-button><el-button v-if="step < 3" type="primary" plain @click="step++">下一步</el-button></div>
        </el-tab-pane>

        <el-tab-pane :label="`排放源台账（${srcs.filter(x => inScope(x.farmId)).length}）`" name="s">
          <div class="toolbar">
            <el-select v-model="fFarm" style="width:150px" :disabled="farmsIn.length === 1"><el-option v-if="farmsIn.length > 1" label="全部牧场" value="" /><el-option v-for="f in farmsIn" :key="f.id" :label="f.name" :value="f.id" /></el-select>
            <el-select v-model="fScope" style="width:110px"><el-option label="全部范围" value="" /><el-option v-for="s in ['范围一', '范围二', '范围三']" :key="s" :value="s" /></el-select>
            <el-select v-model="fStatus" style="width:110px"><el-option label="全部状态" value="" /><el-option v-for="s in ['启用', '待确认', '停用']" :key="s" :value="s" /></el-select>
            <el-input v-model="kw" placeholder="排放源名称" prefix-icon="Search" style="width:180px" clearable />
            <span class="muted">{{ list.length }} 项，2025 年范围一、二、三合计 {{ fmt(list.reduce((a, r) => a + r.e25, 0)) }} tCO₂e</span>
            <div style="margin-left:auto" class="flex"><el-button type="primary" icon="Download" @click="exp">导出</el-button><el-button v-if="!ro" type="primary" icon="Plus" @click="edit()">新增排放源</el-button></div>
          </div>
          <el-table :data="page" border size="small">
            <el-table-column label="排放源" min-width="210"><template #default="{ row }"><b>{{ row.name }}</b><div class="muted">{{ row.id }}</div></template></el-table-column>
            <el-table-column prop="farm" label="牧场" width="100" /><el-table-column prop="scope" label="范围" width="70" /><el-table-column prop="cat" label="类别" width="130" /><el-table-column prop="gas" label="气体" width="65" />
            <el-table-column label="默认因子 / 方法" min-width="250"><template #default="{ row }"><span v-if="row.fc !== '-'" class="link" @click="$router.push('/indicator/library?tab=factor')">{{ row.fc }}</span><span v-else class="muted">无因子</span><div class="muted">{{ row.method }}</div></template></el-table-column>
            <el-table-column prop="collect" label="采集方式" width="160" /><el-table-column prop="owner" label="责任人" width="75" />
            <el-table-column label="2025 tCO₂e" width="105" align="right"><template #default="{ row }">{{ fmt(row.e25, 1) }}</template></el-table-column>
            <el-table-column label="状态" width="80"><template #default="{ row }"><span class="pill" :class="{ warn: row.status === '待确认', gray: row.status === '停用' }">{{ row.status }}</span></template></el-table-column>
            <el-table-column label="操作" width="130" fixed="right"><template #default="{ row }">
              <template v-if="isGroup && row.status === '待确认'"><span class="link" @click="confirm(row, '启用')">确认纳入</span> <span class="link" @click="confirm(row, '停用')">排除</span></template>
              <template v-else-if="canRow(row)"><span class="link" @click="edit(row)">编辑</span> <span class="link" @click="toggle(row)">{{ row.status === '停用' ? '启用' : '停用' }}</span></template>
              <span v-else class="link" @click="edit(row, true)">查看</span>
            </template></el-table-column>
          </el-table>
          <el-pagination v-model:current-page="pg" :page-size="20" :total="list.length" layout="total, prev, pager, next" style="margin-top:10px;justify-content:flex-end" />
          
        </el-tab-pane>
      </el-tabs>
    </div>
    <FormDialog v-model="dlg" :title="dlgRo ? '查看排放源' : cur0.id ? '编辑排放源' : '新增排放源'" :fields="fields" :data="cur0" :readonly="dlgRo" @save="save" />
  </div>
</template>
<script setup>
import { ref, computed, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { consolidation, entities, scope12, scope3, boundaryVersions, sourceSeed } from '../carbonMaster'
import { fmt, factors } from '../mock'
import { store, scopeFarms, inScope } from '../store'
import { useList, audit, upsert } from '../crud'
import { downloadText, toCSV } from '../utils'
const ro = store.role.readonly, isGroup = store.role.key === 'group', canEdit = isGroup
const tab = ref('b'), step = ref(0), method = ref('运营控制权'), note = ref('')
const steps = [{ t: '合并方法', d: '确定组织边界方法' }, { t: '组织边界', d: '纳入的牧场与实体' }, { t: '运营边界', d: '范围一、二、三识别' }, { t: '确认发布', d: '生成边界版本与任务' }]
const ents = reactive(JSON.parse(JSON.stringify(entities)))
const s3 = reactive(JSON.parse(JSON.stringify(scope3)))
const incOpts = ['纳入', '2026 年起纳入', '暂不纳入', '不纳入']
const vers = useList('boundary-ver', boundaryVersions)
const cur = computed(() => vers.find(v => v.status === '已发布') || vers[0])
const srcs = useList('sources', sourceSeed)
const srcCount = r => srcs.filter(s => s.scope === r.scope && (r.cat === '固定/移动燃烧' ? /燃烧/.test(s.cat) : s.cat.startsWith(r.cat)) && s.status !== '停用').length
async function publish() {
  if (!note.value) return ElMessage.warning('请填写变更说明')
  await ElMessageBox.confirm('发布后将归档当前版本，并按新边界生成后续月份的碳活动数据填报任务。', '发布核算边界', { type: 'warning' })
  const n = vers.filter(v => v.v.startsWith('V2026')).length + 1, v = `V2026.${n}`
  vers.forEach(x => x.status = '已归档')
  vers.unshift({ v, d: '2026-01-08', note: note.value, by: store.role.user, status: '已发布' })
  audit('配置变更', '组织碳核算边界', cur.value ? vers[1].v : '-', v); note.value = ''
  ElMessage.success(`已发布 ${v}，2026 年 1 月起的碳活动数据填报任务按新边界生成`)
}
// 排放源台账
const farmsIn = scopeFarms()
const fFarm = ref(farmsIn.length === 1 ? farmsIn[0].id : ''), fScope = ref(''), fStatus = ref(''), kw = ref(''), pg = ref(1)
const list = computed(() => srcs.filter(s => farmsIn.some(f => f.id === s.farmId) && (!fFarm.value || s.farmId === fFarm.value) && (!fScope.value || s.scope === fScope.value) && (!fStatus.value || s.status === fStatus.value) && (!kw.value || s.name.includes(kw.value))))
const page = computed(() => list.value.slice((pg.value - 1) * 20, pg.value * 20))
const canRow = r => !ro && (isGroup || (store.role.key === 'farm' && r.farmId === store.role.orgId && r.from !== '模板'))
const cats = { 范围一: ['固定燃烧', '移动燃烧', '肠道发酵', '粪污管理', '制冷剂逸散', '其他'], 范围二: ['外购电力', '外购热力', '可再生电力（披露项）'], 范围三: ['类别1 外购商品', '类别4 上游运输', '类别5 废弃物', '类别6 商务旅行'] }
const fields = [
  { k: 'farmId', label: '所属牧场', type: 'select', required: true, options: () => farmsIn.map(f => ({ label: f.name, value: f.id })) },
  { k: 'name', label: '排放源名称', required: true, ph: '如：备用发电机柴油' },
  { k: 'scope', label: '范围', type: 'select', required: true, options: ['范围一', '范围二', '范围三'] },
  { k: 'cat', label: '排放类别', type: 'select', required: true, options: m => cats[m.scope] || [] },
  { k: 'gas', label: '温室气体', type: 'select', options: ['CO₂', 'CH₄', 'N₂O', 'HFCs', 'CO₂e', '-'], def: 'CO₂' },
  { k: 'unit', label: '活动数据单位', required: true, ph: '吨 / m³ / MWh / 头' },
  { k: 'fc', label: '默认排放因子', type: 'select', options: [{ label: '无因子（披露项或推算）', value: '-' }, ...factors.map(f => ({ label: `${f.code} ${f.name}（${f.value} ${f.unit}）`, value: f.code }))] },
  { k: 'method', label: '计算公式', ph: '如：消耗量 × EF' },
  { k: 'collect', label: '采集方式', type: 'select', create: true, options: ['任务填报（手工）', 'EAM 电表 / 燃气表', 'SRM 出入库单', '牛群系统', '设备维保记录', '系统推算'] },
  { k: 'owner', label: '数据责任人' },
  { k: 'note', label: '说明', type: 'textarea', rows: 2 }
]
const dlg = ref(false), dlgRo = ref(false), cur0 = ref({})
function edit(r, view) { dlgRo.value = !!view; cur0.value = r ? { ...r } : { farmId: fFarm.value || farmsIn[0].id, scope: '范围一', owner: store.role.user, collect: '任务填报（手工）' }; dlg.value = true }
function save(m) {
  const f = farmsIn.find(x => x.id === m.farmId)
  if (!m.id) { const n = srcs.filter(s => s.farmId === m.farmId && s.id.includes('-X')).length + 1; m.id = `${m.farmId}-X${String(n).padStart(2, '0')}`; m.e25 = 0; m.from = isGroup ? '集团新增' : '牧场新增'; m.status = isGroup ? '启用' : '待确认' }
  Object.assign(m, { farm: f.name, centerId: f.centerId })
  upsert(srcs, m); audit('配置变更', `排放源 ${m.id} ${m.name}`, '-', m.status)
  ElMessage.success(m.status === '待确认' ? '已提交，待集团ESG部确认后纳入填报表单' : '已保存')
}
function confirm(r, st) { r.status = st; audit('数据审核', `排放源 ${r.id} ${r.name}`, '待确认', st); ElMessage.success(st === '启用' ? '已确认纳入，下月起出现在该牧场的碳活动数据填报表单' : '已排除，排除理由保留在说明中') }
function toggle(r) { const b = r.status; r.status = r.status === '停用' ? '启用' : '停用'; audit('配置变更', `排放源 ${r.id}`, b, r.status) }
function exp() { downloadText('排放源台账.csv', toCSV(list.value, [['id', '编码'], ['farm', '牧场'], ['scope', '范围'], ['cat', '类别'], ['name', '排放源'], ['gas', '气体'], ['unit', '单位'], ['fc', '因子'], ['method', '公式'], ['collect', '采集方式'], ['owner', '责任人'], [r => r.e25, '2025年tCO2e'], ['status', '状态']])) }
</script>
<style scoped>
.vh{display:flex;align-items:center;gap:10px;margin-bottom:16px}
.steps{margin:6px 0 18px}.steps :deep(.el-step){cursor:pointer}
h4{margin:16px 0 10px;font-size:14px}
.opt{border:1px solid var(--c-line);border-radius:6px;padding:14px;cursor:pointer}.opt.on{border-color:var(--md-act);background:var(--c-f8fbf7)}.opt p{margin:8px 0 0;font-size:13px;line-height:1.7}
.foot{display:flex;gap:10px;justify-content:flex-end;margin-top:14px}
.sum .v{font-size:20px}
.tip{margin-top:8px;font-size:12px}
</style>
