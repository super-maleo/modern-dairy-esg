<template>
  <div class="page">
    <div class="card">
      <div class="card-title"><h3>生成盘查报告</h3></div>
      <el-form :model="fm" label-width="90px" class="gen" inline>
        <el-form-item label="报告年度"><el-select v-model="fm.year" style="width:120px"><el-option v-for="y in [2025, 2024, 2023, 2022]" :key="y" :label="y + ' 年'" :value="y" /></el-select></el-form-item>
        <el-form-item label="编制标准"><el-select v-model="fm.std" style="width:220px"><el-option label="ISO 14064-1:2018" value="ISO 14064-1:2018" /><el-option label="GHG Protocol 企业标准" value="GHG Protocol" /></el-select></el-form-item>
        <el-form-item label="组织范围"><el-select v-model="fm.org" style="width:180px"><el-option v-for="o in orgs" :key="o.id" :label="o.name" :value="o.id" /></el-select></el-form-item>
        <el-form-item label="文件格式"><el-radio-group v-model="fm.fmt"><el-radio-button value="doc">Word</el-radio-button><el-radio-button value="csv">碳清册 CSV</el-radio-button></el-radio-group></el-form-item>
        <el-form-item><el-button type="primary" icon="Document" :disabled="ro" @click="gen">生成报告</el-button></el-form-item>
      </el-form>
    </div>
    <div class="card">
      <div class="card-title"><h3>报告记录</h3></div>
      <el-table :data="list" size="small">
        <el-table-column prop="no" label="报告编号" width="170" show-overflow-tooltip /><el-table-column prop="name" label="报告名称" min-width="200" show-overflow-tooltip />
        <el-table-column prop="std" label="编制标准" width="130" show-overflow-tooltip /><el-table-column prop="org" label="组织范围" width="120" show-overflow-tooltip />
        <el-table-column label="审批节点" width="130"><template #default="{ row }"><span class="pill" :class="{ blue: row.node !== '已发布', gray: row.node === '已发布' }">{{ row.node }}</span></template></el-table-column>
        <el-table-column prop="by" label="生成人" width="90" /><el-table-column prop="t" label="生成时间" width="150" />
        <el-table-column label="操作" width="200"><template #default="{ row }">
          <span class="link" @click="download(row)">下载</span>
          <template v-if="row.flow">&nbsp;&nbsp;<span class="link" @click="log = true">审批记录</span><template v-if="canAct">&nbsp;&nbsp;<span class="link" @click="advance">{{ flow[flowIdx].act }}</span></template></template>
        </template></el-table-column>
      </el-table>
    </div>
    <el-drawer v-model="log" title="审批记录" size="460px">
      <el-steps :active="flowIdx" finish-status="success" direction="vertical" style="height:420px"><el-step v-for="(s, k) in flow" :key="s.t" :title="s.t" :description="recs[k] ? recs[k].u + '，' + recs[k].t + '，' + recs[k].c : s.d" /></el-steps>
    </el-drawer>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { farms, farmsOf, centers, orgName, period, fmt, pct, factors, efY, elecFactor } from '../mock'
import { projectSeed, scope3 } from '../carbonMaster'
import { store } from '../store'
import { useList, audit, nowStr } from '../crud'
import { downloadText, toCSV } from '../utils'
const ro = store.role.readonly, log = ref(false)
const orgs = [{ id: 'G', name: orgName('G') }, ...centers.map(c => ({ id: c.id, name: c.name }))]
const fm = ref({ year: 2025, std: 'ISO 14064-1:2018', org: 'G', fmt: 'doc' })
const flow = [
  { t: '编制', d: '集团ESG部', who: '周婷', act: '提交数据冻结', role: 'group' },
  { t: '数据冻结', d: '全部任务锁定、校验无待处理', who: '周婷', act: '确认冻结', role: 'group' },
  { t: '内部审核', d: '环保部', who: '环保部负责人', act: '内部审核通过', role: 'group' },
  { t: '管理层批准', d: '分管副总裁', who: '分管副总裁', act: '管理层批准', role: 'group' },
  { t: '第三方核查', d: 'ISO 14064-3 合理保证', who: '鉴证机构', act: '出具核查意见', role: 'assure' },
  { t: '对外发布', d: 'ESG 报告附件、官网', who: '周婷', act: '发布并归档', role: 'group' }
]
const recs = useList('ghg-report-recs', [{ n: '编制', u: '周婷', t: '2026-01-05 10:12', c: '基于截至 2025-12-31 的核算数据生成初稿' }])
const flowIdx = computed(() => recs.length)
const canAct = computed(() => flowIdx.value < flow.length && store.role.key === flow[flowIdx.value].role)
async function advance() {
  const s = flow[flowIdx.value]
  const { value } = await ElMessageBox.prompt('审批意见', s.act, { inputValue: s.role === 'assure' ? '按 ISO 14064-3 实施合理保证核查，未发现重大错报，出具无保留意见' : '同意' })
  recs.push({ n: s.t, u: `${store.role.user}（${store.role.name}）`, t: nowStr(), c: value }); audit('数据审核', '2025 年度温室气体盘查报告', s.t, '通过')
  ElMessage.success(`${s.t}已完成`)
}
const GF = ['编制', '数据冻结', '内部审核', '管理层批准', '第三方核查', '对外发布']
const seed = [
  { no: 'MD-GHG-2025-ISO', name: '2025 年度温室气体盘查报告', year: 2025, std: 'ISO 14064-1:2018', orgId: 'G', org: orgName('G'), by: '周婷', t: '2026-01-05 10:12', flow: true },
  { no: 'MD-GHG-2024-ISO', name: '2024 年度温室气体盘查报告', year: 2024, std: 'ISO 14064-1:2018', orgId: 'G', org: orgName('G'), by: '周婷', t: '2025-03-06 15:20', node: '已发布' },
  { no: 'MD-GHG-2023-ISO', name: '2023 年度温室气体盘查报告', year: 2023, std: 'ISO 14064-1:2018', orgId: 'G', org: orgName('G'), by: '周婷', t: '2024-03-12 11:05', node: '已发布' }
]
const gens = useList('ghg-reports', seed)
const list = computed(() => gens.map(r => r.flow ? { ...r, node: flowIdx.value >= 6 ? '已发布' : GF[flowIdx.value] } : r))
function gen() {
  const y = fm.value.year, o = fm.value.org, sfx = fm.value.std.startsWith('ISO') ? 'ISO' : 'GHGP'
  const r = { no: `MD-GHG-${y}-${sfx}${o === 'G' ? '' : '-' + o}-${String(gens.length + 1).padStart(2, '0')}`, name: `${y} 年度温室气体${o === 'G' ? '盘查' : '排放'}报告（${orgName(o)}）`, year: y, std: fm.value.std, orgId: o, org: orgName(o), by: store.role.user, t: nowStr(), node: '草稿' }
  gens.unshift(r); download(r, fm.value.fmt); audit('数据导出', '温室气体盘查报告 ' + r.no)
}
const INV = [['范围一', '肠道发酵 CH₄', 'ent'], ['范围一', '粪污管理 CH₄', 'manCH4'], ['范围一', '粪污管理 N₂O', 'manN2O'], ['范围一', '柴油、天然气燃烧', 'fuel'], ['范围二', '外购电力（基于位置）', 's2'], ['范围三', '类别4 上游运输', 'trans'], ['范围三', '类别5 运营废弃物', 'waste'], ['范围三', '类别6 商务差旅', 'travel'], ['范围三', '类别7 员工通勤', 'commute']]
function download(r, kind = 'doc') {
  const y = r.year, list = farmsOf(r.orgId), g = period(list, y), l = y > 2022 ? period(list, y - 1) : null
  if (kind === 'csv') return downloadText(`碳清册_${y}_${r.org}.csv`, toCSV(INV, [[x => x[0], '范围'], [x => x[1], '排放源'], [x => g[x[2]].toFixed(2), y + '年tCO2e'], [x => l ? l[x[2]].toFixed(2) : '', (y - 1) + '年tCO2e']]))
  const t = (h, rows) => `<table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(rw => `<tr>${rw.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`
  const fac = factors.filter(f => /^EF-(ENT|MAN|FUE|TRN)/.test(f.code)).map(f => [f.name, /ENT|MAN-001/.test(f.code) ? efY(f.code, y) : f.value, f.unit, f.source])
  const cs = r.orgId === 'G' ? centers.map(c => { const p = period(farmsOf(c.id), y); return [c.name, farmsOf(c.id).length, fmt(p.total, 1), p.intensity.toFixed(3)] }) : list.map(f => { const p = period([f], y); return [f.name, 1, fmt(p.total, 1), p.intensity.toFixed(3)] })
  const red = projectSeed.filter(p => p.status === '已投运' && list.some(f => f.id === p.farmId)).reduce((a, p) => a + p.e, 0)
  const html = `<h1>${r.name}</h1><p>报告编号：${r.no}　编制标准：${r.std}　报告期：${y} 年 1 月 1 日至 ${y} 年 12 月 31 日</p>
<h2>1 报告摘要</h2><p>${y} 年度，${r.org}温室气体排放总量（范围一、二）为 ${fmt(g.total)} tCO₂e${l ? '，同比 ' + pct(g.total, l.total).toFixed(1) + '%' : ''}；范围三排放量 ${fmt(g.s3)} tCO₂e。单位矫正乳碳排放强度 ${g.intensity.toFixed(2)} kgCO₂e/kg FPCM，单位矫正乳甲烷排放强度 ${g.ch4Int.toFixed(2)} kgCO₂e/kg FPCM。</p>
${t(['项目', '排放量 tCO₂e'], [['范围一', fmt(g.s1, 1)], ['范围二（基于位置）', fmt(g.s2, 1)], ['范围一、二合计', fmt(g.total, 1)], ['范围三', fmt(g.s3, 1)]])}
<h2>2 组织边界与运营边界</h2><p>采用运营控制权法，纳入 ${list.length} 个牧场。范围三纳入类别 ${scope3.filter(c => c.inc === '纳入').map(c => c.c).join('、')}。</p>
<h2>3 量化方法与排放因子</h2>${t(['排放源', '取值', '单位', '来源'], fac)}<p>GWP 取 IPCC AR6：CH₄ 27，N₂O 273；电网排放因子 ${elecFactor(y)} tCO₂/MWh。</p>
<h2>4 排放结果</h2>${t(['范围', '排放源', y + ' 年', l ? (y - 1) + ' 年' : '-'], INV.map(x => [x[0], x[1], fmt(g[x[2]], 1), l ? fmt(l[x[2]], 1) : '-']))}
<h2>5 分组织排放</h2>${t([r.orgId === 'G' ? '运营中心' : '牧场', '牧场数', '范围一、二 tCO₂e', '强度'], cs)}
<h2>6 基准年与目标</h2><p>基准年 2021 年，单位矫正乳碳排放强度 0.91 kgCO₂e/kg FPCM；2025 年目标 0.85，2030 年目标 0.77。已投运减排项目年减排量 ${fmt(red)} tCO₂e。</p>
<h2>7 数据质量管理</h2><p>活动数据来自牛群系统、EAM、SRM 等系统对接，经牧场填报、运营中心审核、集团复核后锁定。</p>`
  downloadText(`${r.no}.doc`, `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><meta charset="utf-8"><style>body{font-family:SimSun,serif}h1{font-size:20pt;text-align:center}h2{font-size:14pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 8px}th{background:#eef5ea}</style><body>${html}</body></html>`, 'application/msword')
}
</script>
<style scoped>
.gen :deep(.el-form-item){margin-bottom:8px}
</style>
