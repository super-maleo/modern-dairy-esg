<template>
  <div class="page"><div class="grid" :style="{ gridTemplateColumns: (pL ? '320px' : '36px') + ' minmax(0, 1fr)' }">
    <Pane side="left" v-model:open="pL" title="组织架构"><div class="card"><div class="card-title"><h3>组织架构</h3><el-button v-if="admin" size="small" icon="Plus" @click="addOrg">新增</el-button></div>
      <el-tree :data="tree" default-expand-all highlight-current @node-click="n => cur = n" node-key="id"><template #default="{ data }"><span class="flex"><span class="pill" :class="{ blue: data.level === '运营中心', gray: data.level === '牧场' }">{{ data.level }}</span><span :class="{ off: data.status === '停用' }">{{ data.label }}</span><span v-if="data.status && data.status !== '启用'" class="muted">（{{ data.status }}）</span></span></template></el-tree>
      <div class="ext"><span class="pill warn">外部协同</span> 第三方鉴证机构（受限只读）</div>
    </div></Pane>
    <div class="card"><div class="card-title"><h3>{{ cur.label }}</h3><div class="flex" v-if="admin"><el-button size="small" @click="chgOrg">变更</el-button><el-button size="small" :disabled="cur.level === '集团'" @click="stopOrg">{{ cur.status === '停用' ? '启用' : '停用' }}</el-button><el-button size="small" type="primary" @click="addUser">新增人员</el-button></div></div>
      <div class="grid g3" style="margin-bottom:14px"><div class="kpi"><div class="t">组织编码</div><div class="v" style="font-size:20px">{{ cur.id }}</div><div class="m">主数据统一编码，已同步 IAM</div></div><div class="kpi"><div class="t">层级</div><div class="v" style="font-size:20px">{{ cur.level }}</div><div class="m">{{ cur.status === '停用' ? '已停用，历史数据保留' : cur.status === '筹建' ? '筹建中，尚未纳入核算边界' : '有效期 2021-01-01 起' }}</div></div><div class="kpi"><div class="t">人员</div><div class="v" style="font-size:20px">{{ users.length }}</div><div class="m">来源：统一身份 IAM</div></div></div>
      <el-table :data="users" border size="small"><el-table-column prop="n" label="姓名" /><el-table-column prop="acc" label="账号" /><el-table-column prop="r" label="角色" /><el-table-column label="钉钉绑定" align="center"><template #default="{ row }"><el-icon v-if="row.dd !== false" color="#2b7f1c"><CircleCheck /></el-icon><span v-else class="muted">未绑定</span></template></el-table-column><el-table-column label="状态" align="center"><template #default="{ row }"><span class="pill" :class="{ gray: row.st === '停用' }">{{ row.st || '启用' }}</span></template></el-table-column>
        <el-table-column v-if="admin" label="操作" width="80"><template #default="{ row }"><span class="link" @click="row.st = row.st === '停用' ? '启用' : '停用'; audit('配置变更', '人员 ' + row.n, '-', row.st)">{{ row.st === '停用' ? '启用' : '停用' }}</span></template></el-table-column></el-table>
      
    </div>
  </div>
  <FormDialog v-model="dlg" :title="dlgT" :fields="dlgF" :data="dlgD" @save="dlgSave" />
  </div>
</template>
<script setup>
import Pane from '../components/Pane.vue'
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { orgTree, centers, farms } from '../mock'
import { store } from '../store'
import { useList, audit } from '../crud'
const admin = store.role.key === 'group'
const tree = useList('orgtree', orgTree)
const cur = ref(tree[0])
const base = n => n.level === '集团' ? [{ n: '周婷', acc: 'zhouting', r: '集团ESG管理员' }, { n: '王磊', acc: 'wanglei', r: '报告撰写人' }, { n: '李娜', acc: 'lina', r: '报告撰写人' }, { n: '系统管理员', acc: 'admin', r: '系统管理员' }]
  : n.level === '运营中心' ? [{ n: (centers.find(c => c.id === n.id) || {}).head || '-', acc: n.id.toLowerCase() + '_head', r: '运营中心审核人' }]
  : (f => f ? [{ n: f.manager, acc: n.id === 'MD-F001' ? 'zhangjg' : n.id.toLowerCase(), r: '牧场填报人' }] : [])(farms.find(f => f.id === n.id))
const extraUsers = useList('org-users', {})
const users = computed(() => [...base(cur.value), ...(extraUsers[cur.value.id] || [])])
const dlg = ref(false), dlgT = ref(''), dlgF = ref([]), dlgD = ref({}); let dlgSave = () => {}
function open(t, f, d, fn) { dlgT.value = t; dlgF.value = f; dlgD.value = d; dlgSave = fn; dlg.value = true }
function addOrg() {
  const lv = cur.value.level === '集团' ? '运营中心' : '牧场'
  if (cur.value.level === '牧场') return ElMessage.warning('请先在左侧选择集团或运营中心')
  open(`在“${cur.value.label}”下新增${lv}`, [{ k: 'label', label: '名称', required: true }, { k: 'id', label: '组织编码', required: true }, { k: 'reason', label: '变更原因', type: 'textarea', rows: 2 }], { id: lv === '牧场' ? 'MD-F0' + (13 + (cur.value.children || []).length) : 'OC0' + (tree[0].children.length + 1) }, m => {
    (cur.value.children = cur.value.children || []).push({ id: m.id, label: m.label, level: lv, status: '筹建', children: lv === '运营中心' ? [] : undefined }); audit('配置变更', `新增组织 ${m.id} ${m.label}`, '-', '筹建'); ElMessage.success('已新增（筹建），纳入核算边界需在“盘查准备”发布新边界版本')
  })
}
function chgOrg() { open('组织变更', [{ k: 'label', label: '名称', required: true }, { k: 'reason', label: '变更原因', type: 'textarea', rows: 2, required: true }], { label: cur.value.label }, m => { audit('配置变更', `组织 ${cur.value.id} 名称`, cur.value.label, m.label); cur.value.label = m.label; ElMessage.success('已变更，主数据已同步 IAM 与各集成系统') }) }
async function stopOrg() { const to = cur.value.status === '停用' ? '启用' : '停用'; await ElMessageBox.confirm(`${to}“${cur.value.label}”？停用后不再下发填报任务，历史数据保留。`, to, { type: 'warning' }); audit('配置变更', `组织 ${cur.value.id}`, cur.value.status || '启用', to); cur.value.status = to }
function addUser() { open(`为“${cur.value.label}”新增人员`, [{ k: 'n', label: '姓名', required: true }, { k: 'acc', label: '账号（IAM）', required: true }, { k: 'r', label: '角色', type: 'select', required: true, options: ['集团ESG管理员', '报告撰写人', '运营中心审核人', '牧场填报人', '数据查看'] }, { k: 'dd', label: '绑定钉钉', type: 'switch', def: true }], {}, m => { (extraUsers[cur.value.id] = extraUsers[cur.value.id] || []).push(m); audit('配置变更', `新增人员 ${m.n}（${m.acc}）`, '-', m.r); ElMessage.success('已新增，账号已同步统一身份') }) }
const pL = ref(true)
</script>
<style scoped>.ext{margin-top:14px;padding-top:10px;border-top:1px dashed var(--c-eee);font-size:13px}.off{text-decoration:line-through;color:var(--md-sub)}</style>
