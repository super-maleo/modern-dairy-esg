<template>
  <div class="page"><div class="grid" :style="{ gridTemplateColumns: (pL ? '300px' : '36px') + ' minmax(0, 1fr)' }">
    <Pane side="left" v-model:open="pL" title="角色"><div class="card"><div class="card-title"><h3>角色</h3><el-button size="small" icon="Plus" @click="addDlg = true">新增</el-button></div>
      <div v-for="r in roles" :key="r.name" class="ri" :class="{ on: cur.name === r.name }" @click="cur = r"><b>{{ r.name }}</b><div class="muted">{{ r.level }} · {{ r.users }} 人</div></div>
    </div></Pane>
    <div class="card"><div class="card-title"><h3>{{ cur.name }}</h3><el-button type="primary" size="small" :disabled="!dirty" @click="savePerm">保存</el-button></div>
      <el-tabs model-value="m">
        <el-tab-pane label="菜单与功能权限" name="m">
          <el-table :data="perm" border size="small">
            <el-table-column prop="m" label="菜单" width="180" />
            <el-table-column v-for="f in funcs" :key="f" :label="f" align="center"><template #default="{ row }"><el-checkbox :model-value="get(row, f)" @change="v => set(row, f, v)" /></template></el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="数据权限" name="d">
          <el-form label-width="120px" style="max-width:640px">
            <el-form-item label="组织范围"><el-radio-group :model-value="ds().scope || scope" @change="v => { ds().scope = v; dirty = true }"><el-radio value="all">全集团</el-radio><el-radio value="center">本运营中心及下属牧场</el-radio><el-radio value="farm">仅本牧场</el-radio><el-radio value="auth">授权范围（外部）</el-radio></el-radio-group></el-form-item>
            <el-form-item label="指标范围"><el-select :model-value="ds().dims || ['E', 'S', 'G']" @change="v => { ds().dims = v; dirty = true }" multiple style="width:100%"><el-option label="环境 E" value="E" /><el-option label="社会 S" value="S" /><el-option label="治理 G" value="G" /></el-select></el-form-item>
            <el-form-item label="敏感字段"><el-switch :model-value="ds().mask ?? cur.level !== '集团'" @change="v => { ds().mask = v; dirty = true }" active-text="脱敏显示（金额、个人信息）" /></el-form-item>
            <el-form-item label="已发布数据"><el-tag :type="cur.level === '外部协同' ? 'warning' : 'success'">{{ cur.level === '外部协同' ? '只读，不可修改；可上传鉴证底稿' : '仅可通过期间调整单变更' }}</el-tag></el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="单位级功能开关" name="u">
          <el-table :data="sw" border size="small"><el-table-column prop="o" label="单位" /><el-table-column v-for="f in ['移动填报', '自动取数', '碳核算', '报告协同']" :key="f" :label="f" align="center"><template #default="{ row }"><el-switch :model-value="swv[row.o + f] ?? true" @change="v => { swv[row.o + f] = v; dirty = true }" size="small" /></template></el-table-column></el-table>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
  <FormDialog v-model="addDlg" title="新增角色" :fields="addF" :data="{ level: '集团', from: roles[0].name }" @save="addRole" />
  </div>
</template>
<script setup>
import Pane from '../components/Pane.vue'
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { roles as roles0, centers } from '../mock'
import FormDialog from '../components/FormDialog.vue'
import { useList, audit } from '../crud'
const roles = useList('roles', roles0)
const cur = ref(roles[0])
const pm = useList('role-perm', {}), dsm = useList('role-data', {}), swv = useList('unit-switch', {})
const dirty = ref(false), addDlg = ref(false)
const get = (r, f) => { const o = pm[cur.value.name]; return o && (r.m + '|' + f) in o ? o[r.m + '|' + f] : allow(r, f) }
const set = (r, f, v) => { (pm[cur.value.name] = pm[cur.value.name] || {})[r.m + '|' + f] = v; dirty.value = true }
const ds = () => dsm[cur.value.name] || (dsm[cur.value.name] = {})
function savePerm() { audit('配置变更', '角色权限 ' + cur.value.name, '-', Object.keys(pm[cur.value.name] || {}).length + ' 项调整'); dirty.value = false; ElMessage.success('权限已保存，下次登录生效，变更已记入审计日志') }
const addF = [{ k: 'name', label: '角色名称', required: true }, { k: 'level', label: '层级', type: 'select', options: ['集团', '运营中心', '牧场', '外部协同'] }, { k: 'from', label: '复制权限自', type: 'select', options: roles.map(r => r.name) }]
function addRole(m) { if (roles.some(r => r.name === m.name)) return ElMessage.error('角色已存在'); const src = roles.find(r => r.name === m.from) || roles[0]; roles.push({ ...src, name: m.name, level: m.level, users: 0 }); pm[m.name] = JSON.parse(JSON.stringify(pm[src.name] || {})); cur.value = roles[roles.length - 1]; audit('配置变更', '新增角色 ' + m.name, '-', '复制自 ' + src.name); ElMessage.success('已新增角色，请调整权限后保存') }
const funcs = ['查看', '新增', '编辑', '删除', '导入', '导出', '审批', '发布']
const perm = ['ESG驾驶舱', '指标体系', '数据填报', '数据审核', '数据台账与追溯', '证据包导出', '实质性评估', '组织碳管理', '报告协同编制', '系统配置'].map(m => ({ m }))
const rule = { '集团': () => true, '运营中心': (r, f) => !['删除', '发布'].includes(f) && r.m !== '系统配置', '牧场': (r, f) => ['查看', '新增', '编辑', '导入'].includes(f) && ['数据填报', 'ESG驾驶舱', '组织碳管理', '数据台账与追溯'].includes(r.m), '外部协同': (r, f) => (f === '查看' && r.m !== '系统配置') || (f === '导出' && r.m === '证据包导出') }
const allow = (r, f) => { const l = cur.value.name === '牧场填报人' ? '牧场' : cur.value.level; return (rule[l] || rule['集团'])(r, f) && (cur.value.name !== '报告撰写人' || ['报告协同编制', 'ESG驾驶舱', '数据台账与追溯'].includes(r.m)) }
const scope = computed(() => ({ '集团': 'all', '运营中心': 'center', '牧场': 'farm', '外部协同': 'auth' })[cur.value.level])
const sw = centers.map(c => ({ o: c.name }))
const pL = ref(true)
</script>
<style scoped>.ri{padding:10px 12px;border-radius:4px;cursor:pointer;margin-bottom:4px}.ri:hover{background:var(--c-f5f7f4)}.ri.on{background:var(--c-f0f9ec);border-left:4px solid var(--md-green)}</style>
