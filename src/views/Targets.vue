<template>
  <div class="page">
    <div class="card"><div class="card-title"><h3>目标拆解与达成</h3><div class="flex"><el-select v-model="ti" style="width:280px"><el-option v-for="(t, i) in targets" :key="t.code" :label="`${t.name} ${t.lower ? '≤' : '≥'} ${t.target} ${t.unit}`" :value="i" /></el-select><el-button v-if="store.role.key === 'group'" icon="Edit" @click="edit(T)">调整当前目标</el-button><el-button v-if="store.role.key === 'group'" type="primary" icon="Plus" @click="edit()">设定目标</el-button></div></div>
      <div class="grid g4" style="margin-bottom:14px">
        <div class="kpi"><div class="t">目标值</div><div class="v">{{ T.lower ? '≤' : '≥' }} {{ rt }}<small>{{ T.unit }}</small></div><div class="m">{{ T.desc }}</div></div>
        <div class="kpi"><div class="t">{{ orgName(root) }} 实际</div><div class="v">{{ fv(actual) }}<small>{{ T.unit }}</small></div><div class="m">2025 年度值 · 2024 年 {{ fv(prev) }}</div></div>
        <div class="kpi"><div class="t">达成情况</div><div class="v" :style="{ color: ok(actual, rt) ? 'var(--md-act)' : 'var(--md-err-t)' }">{{ ok(actual, rt) ? '已达成' : '未达成' }}</div><div class="m">差距 {{ gap(actual, rt) }} {{ T.unit }}</div></div>
        <div class="kpi"><div class="t">预警牧场</div><div class="v" style="color:var(--c-err)">{{ rows.filter(r => !r.ok).length }}<small>/ {{ rows.length }} 个</small></div><div class="m">已推送责任人及上级</div></div>
      </div>
      <el-table :data="tree" row-key="id" default-expand-all border :row-class-name="({ row }) => row.ok === false ? 'warn-row' : ''">
        <el-table-column prop="name" label="组织" min-width="220" /><el-table-column :label="'目标（' + T.unit + '）'" align="right"><template #default="{ row }">{{ row.t }}</template></el-table-column>
        <el-table-column :label="'2025 实际'" align="right"><template #default="{ row }">{{ fv(row.a) }}</template></el-table-column>
        <el-table-column :label="'2024 实际'" align="right"><template #default="{ row }">{{ fv(row.l) }}</template></el-table-column>
        <el-table-column label="差距" align="right"><template #default="{ row }"><span :class="row.ok === false ? 'tag-up' : 'tag-down'">{{ gap(row.a, row.t) }}</span></template></el-table-column>
        <el-table-column label="状态" align="center" width="110"><template #default="{ row }"><span class="pill" :class="row.ok === false ? 'err' : ''">{{ row.ok === false ? '未达标' : '达标' }}</span></template></el-table-column>
        <el-table-column prop="owner" label="责任人" width="100" />
      </el-table>
    </div>
    <FormDialog v-model="dlg" :title="cur.code && targets.some(t => t.code === cur.code) && cur._edit ? '调整目标' : '设定目标'" :fields="fields" :data="cur" @save="save" />
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { centers, farmsOf, targets as t0, indVal, orgName, indicators } from '../mock'
import { indTarget } from '../indTargets'
import { ElMessage } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { useList, audit } from '../crud'
const targets = useList('ind-targets', t0)
import { store } from '../store'
const root = store.role.orgId
const ti = ref(0)
const T = computed(() => targets[ti.value])
const fv = v => v.toFixed(T.value.code === 'E-WST-001' ? 1 : 3)
const ok = (v, t = T.value.target) => T.value.lower ? v <= t : v >= t
const gap = (v, t = T.value.target) => { const g = v - t; return (g > 0 ? '+' : '') + g.toFixed(T.value.code === 'E-WST-001' ? 1 : 3) }
const rt = computed(() => indTarget(T.value.code, root, 2025) ?? T.value.target)
const actual = computed(() => indVal(T.value.code, root)), prev = computed(() => indVal(T.value.code, root, 2024))
const row = (id, name, owner) => { const a = indVal(T.value.code, id), l = indVal(T.value.code, id, 2024), t = indTarget(T.value.code, id, 2025) ?? T.value.target; return { id, name, a, l, t, ok: ok(a, t), owner } }
const rows = computed(() => farmsOf(root).map(f => row(f.id, f.name, f.manager)))
const tree = computed(() => {
  if (root.startsWith('MD')) return rows.value
  return centers.filter(c => root === 'G' || c.id === root).map(c => { const ch = rows.value.filter(r => farmsOf(c.id).some(f => f.id === r.id)); const r = row(c.id, `${c.name}（${ch.filter(x => !x.ok).length} 个牧场预警）`, c.head); return { ...r, children: ch } })
})
const fields = [{ k: 'code', label: '指标', type: 'select', required: true, options: indicators.filter(i => i.fn).map(i => ({ label: `${i.code} ${i.name}（${i.unit}）`, value: i.code })), hint: m => { const v = m.code && indVal(m.code, 'G'); return v != null && m.code ? '集团 2025 年实际：' + (+v).toFixed(3) : '' } }, { k: 'lower', label: '方向', type: 'radio', options: [{ label: '不高于（≤）', value: true }, { label: '不低于（≥）', value: false }], def: true }, { k: 'target', label: '目标值', type: 'number', prec: 3, step: 0.01, required: true }, { k: 'desc', label: '目标说明', full: true, ph: '如：较 2024 年下降 2%' }]
const dlg = ref(false), cur = ref({})
function edit(t) { cur.value = t ? { ...t, _edit: true } : { lower: true }; dlg.value = true }
function save(m) { const i = indicators.find(x => x.code === m.code); const x = { code: m.code, name: i.name, target: m.target, lower: m.lower, unit: i.unit, desc: m.desc || '' }; const k = targets.findIndex(t => t.code === m.code); const b = k >= 0 ? targets[k].target : '-'; if (k >= 0) targets.splice(k, 1, x); else targets.push(x); ti.value = targets.findIndex(t => t.code === m.code); audit('配置变更', '目标 ' + x.name, b, x.target); ElMessage.success('目标已保存，并按集团、运营中心、牧场逐级拆解；工作台订阅指标同步更新') }
</script>
<style scoped>:deep(.warn-row){background:var(--c-fff5f5)}</style>
