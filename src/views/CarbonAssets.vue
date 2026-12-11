<template>
  <div class="page">
    <div class="grid g3"><div class="kpi" v-for="k in kpis" :key="k.t"><div class="t">{{ k.t }}</div><div class="v">{{ k.v }}<small>{{ k.u }}</small></div><div class="m">{{ k.m }}</div></div></div>
    <div class="card" style="margin-top:12px"><div class="card-title"><h3>碳资产台账</h3><el-button v-if="admin" type="primary" icon="Plus" size="small" @click="edit()">登记资产</el-button></div>
      <el-table :data="list" border>
        <el-table-column prop="id" label="编号" width="150" /><el-table-column prop="t" label="类型" width="80" /><el-table-column prop="n" label="名称" min-width="240" /><el-table-column label="数量" align="right" width="100"><template #default="{ row }">{{ fmt(row.q) }}</template></el-table-column><el-table-column prop="u" label="单位" width="80" />
        <el-table-column prop="y" label="年份" width="70" /><el-table-column label="状态" width="90"><template #default="{ row }"><span class="pill" :class="row.s === '已注销' ? 'gray' : row.s === '签发中' ? 'warn' : ''">{{ row.s }}</span></template></el-table-column><el-table-column prop="use" label="用途" min-width="160" />
        <el-table-column v-if="admin" label="操作" width="120"><template #default="{ row }"><span class="link" @click="edit(row)">编辑</span> <span v-if="row.s === '持有'" class="link" @click="retire(row)">注销</span><span v-if="row.s === '签发中'" class="link" @click="row.s = '持有'; audit('数据填报', '碳资产 ' + row.id, '签发中', '持有')">登记签发</span></template></el-table-column>
      </el-table>
    </div>
    <FormDialog v-model="dlg" :title="cur.id ? '编辑碳资产' : '登记碳资产'" :fields="fields" :data="cur" @save="save" />
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { fmt } from '../mock'
import { store } from '../store'
import { useList, audit } from '../crud'
const admin = store.role.key === 'group'
const list = useList('assets', [{ id: 'GEC-2025-0012', t: '绿证', n: '内蒙古风电绿证（批次A）', q: 8000, u: '张', y: 2025, s: '持有', use: '2026 年绿电使用声明储备' }, { id: 'GEC-2025-0031', t: '绿证', n: '外购风电绿证（批次B）', q: 4600, u: '张', y: 2025, s: '已注销', use: '2025 年度绿电使用声明（市场法范围二）' }, { id: 'CCER-MD-001', t: 'CCER', n: '和林牧场粪污沼气回收利用项目（2023 至 2025 监测期）', q: 9800, u: 'tCO₂e', y: 2025, s: '签发中', use: '储备' }, { id: 'CCER-MD-002', t: 'CCER', n: '察北牧场粪污沼气回收利用项目（2023 至 2024 监测期）', q: 7200, u: 'tCO₂e', y: 2024, s: '持有', use: '储备' }])
const sum = (t, s) => list.filter(x => x.t === t && (!s || s.includes(x.s))).reduce((a, x) => a + x.q, 0)
const kpis = computed(() => [{ t: '绿证持有', v: fmt(sum('绿证', ['持有'])), u: '张', m: `对应绿电 ${fmt(sum('绿证', ['持有']))} MWh` }, { t: 'CCER 储备', v: fmt(sum('CCER', ['持有', '签发中'])), u: 'tCO₂e', m: `持有 ${fmt(sum('CCER', ['持有']))}，签发中 ${fmt(sum('CCER', ['签发中']))}（沼气回收方法学）` }, { t: '已注销绿证', v: fmt(sum('绿证', ['已注销'])), u: '张', m: '用于绿电使用声明，不抵减基于位置的范围二' }])
const fields = [{ k: 't', label: '类型', type: 'radio', options: ['绿证', 'CCER', '其他'], def: '绿证' }, { k: 'id', label: '编号', required: true }, { k: 'n', label: '名称', required: true, full: true }, { k: 'q', label: '数量', type: 'number', required: true }, { k: 'u', label: '单位', type: 'select', options: ['张', 'tCO₂e'], def: '张' }, { k: 'y', label: '年份', type: 'number', def: 2026 }, { k: 's', label: '状态', type: 'select', options: ['持有', '签发中', '已注销'], def: '持有' }, { k: 'use', label: '用途', def: '储备' }, { k: 'files', label: '证明文件', type: 'file' }]
const dlg = ref(false), cur = ref({}); let orig = null
function edit(r) { orig = r || null; cur.value = r ? { ...r } : {}; dlg.value = true }
function save(m) { if (orig) Object.assign(orig, m); else { if (list.some(x => x.id === m.id)) return ElMessage.error('编号已存在'); list.push(m) } audit('数据填报', '碳资产 ' + m.id, '-', m.q + ' ' + m.u); ElMessage.success('已登记') }
async function retire(r) { const { value } = await ElMessageBox.prompt('注销用途', '注销 ' + r.id, { inputValue: '2026 年度绿电使用声明' }); r.s = '已注销'; r.use = value; audit('数据填报', '碳资产注销 ' + r.id, '持有', '已注销') }
</script>
