<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>校验规则</h3><el-button v-if="store.role.key === 'group'" type="primary" icon="Plus" @click="edit()">新增规则</el-button></div>
    <el-table :data="rules.value" border>
      <el-table-column prop="code" label="规则编码" width="110" /><el-table-column prop="name" label="规则名称" min-width="180" /><el-table-column prop="type" label="类型" width="110" />
      <el-table-column label="级别" width="90" align="center"><template #default="{ row }"><span class="pill" :class="row.lv === '阻断' ? 'err' : 'warn'">{{ row.lv }}</span></template></el-table-column>
      <el-table-column prop="expr" label="表达式" min-width="260" /><el-table-column prop="scope" label="适用范围" /><el-table-column prop="hit" label="本期命中" align="center" width="90" />
      <el-table-column label="启用" width="80" align="center"><template #default="{ row }"><el-switch v-model="row.on" :disabled="store.role.key !== 'group'" @change="v => audit('配置变更', '校验规则 ' + row.code, v ? '停用' : '启用', v ? '启用' : '停用')" /></template></el-table-column>
      <el-table-column v-if="store.role.key === 'group'" label="操作" width="70"><template #default="{ row }"><span class="link" @click="edit(row)">编辑</span></template></el-table-column>
    </el-table>
  </div>
  <FormDialog v-model="dlg" :title="cur.code ? '编辑规则 ' + cur.code : '新增规则'" :fields="fields" :data="cur" @save="save" />
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { store } from '../store'
import { useList, audit } from '../crud'
const rules = { value: null }
const seed = ([
  { code: 'R-001', name: '必填项校验', type: '完整性', lv: '阻断', expr: 'value != null', scope: '全部必填指标', hit: 3, on: true },
  { code: 'R-002', name: '非负校验', type: '完整性', lv: '阻断', expr: 'value >= 0', scope: '全部定量指标', hit: 0, on: true },
  { code: 'R-010', name: '同比波动警告', type: '波动', lv: '警告', expr: 'abs(value / last_year - 1) > 8%', scope: '能耗、排放类', hit: 7, on: true },
  { code: 'R-011', name: '同比波动阻断', type: '波动', lv: '阻断', expr: 'abs(value / last_year - 1) > 30%', scope: '能耗、排放类', hit: 1, on: true },
  { code: 'R-012', name: '环比波动预警', type: '波动', lv: '警告', expr: 'abs(value / last_month - 1) > 10%', scope: '能耗、排放、产量类月度指标', hit: 4, on: true },
  { code: 'R-020', name: '抗生素使用率阈值', type: '阈值', lv: '警告', expr: 'S-ANI-007 <= 6%', scope: '动物福利', hit: 0, on: true },
  { code: 'R-030', name: '单产合理性', type: '逻辑', lv: '警告', expr: '生鲜乳产量 / 成母牛 ∈ [0.8, 1.3] 吨/月', scope: '牧场', hit: 1, on: true },
  { code: 'R-031', name: '粪污利用量 ≤ 产生量', type: '逻辑', lv: '阻断', expr: 'E-WST-003 <= E-WST-002', scope: '牧场', hit: 0, on: true },
  { code: 'R-040', name: '柴油与 SRM 出库单比对', type: '凭证比对', lv: '警告', expr: 'abs(柴油 - SRM出库单数量) / SRM出库单数量 <= 3%', scope: '柴油', hit: 1, on: true },
  { code: 'R-041', name: '外购电力与电费发票、电表读数比对', type: '凭证比对', lv: '阻断', expr: 'abs(外购电力 - 电费发票用电量) / 电费发票用电量 <= 1% 且 abs(外购电力 - 电表读数) / 电表读数 <= 1%', scope: '外购电力', hit: 1, on: true }
])
rules.value = useList('rules', seed)
const fields = [{ k: 'name', label: '规则名称', required: true }, { k: 'type', label: '类型', type: 'select', options: ['完整性', '波动', '阈值', '逻辑', '凭证比对'], def: '阈值' }, { k: 'lv', label: '级别', type: 'radio', options: ['警告', '阻断'], def: '警告' }, { k: 'scope', label: '适用范围', required: true }, { k: 'expr', label: '表达式', required: true, full: true, ph: '如：abs(value / last_year - 1) > 8%' }]
const dlg = ref(false), cur = ref({})
function edit(r) { cur.value = r ? { ...r } : {}; dlg.value = true }
function save(m) { const l = rules.value; if (m.code) { const r = l.find(x => x.code === m.code); audit('配置变更', '校验规则 ' + m.code, r.expr, m.expr); Object.assign(r, m) } else { m.code = 'R-' + String(Math.max(...l.map(x => +x.code.slice(2))) + 1).padStart(3, '0'); l.push({ ...m, hit: 0, on: true }); audit('配置变更', '新增校验规则 ' + m.code) } ElMessage.success('规则已保存，下次填报校验即时生效，无需发版') }
</script>
