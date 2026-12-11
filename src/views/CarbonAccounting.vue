<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>活动数据与核算</h3>
      <div class="flex"><el-button v-if="can('/carbon/setup')" size="small" icon="List" @click="$router.push('/carbon/setup')">排放源台账</el-button><el-select v-model="fid" style="width:160px" :disabled="list.length === 1"><el-option v-for="f in list" :key="f.id" :label="f.name" :value="f.id" /></el-select>
        <el-select v-model="per" style="width:150px"><el-option label="2025 年度" value="2025" /><el-option label="2025年12月（当期）" value="2025-12" /></el-select></div></div>
    <el-steps :active="4" finish-status="success" simple style="margin-bottom:14px"><el-step title="活动数据" /><el-step title="因子匹配" /><el-step title="核算" /><el-step title="强度计算" /><el-step title="复核" /><el-step title="锁定" /></el-steps>
    <el-table :data="rows" border show-summary :summary-method="sm">
      <el-table-column prop="scope" label="范围" width="80" /><el-table-column prop="src" label="排放源" min-width="150" />
      <el-table-column label="活动数据" align="right" width="130"><template #default="{ row }">{{ fmt(row.ad, row.p ?? 1) }}</template></el-table-column><el-table-column prop="adu" label="单位" width="90" />
      <el-table-column label="排放因子" min-width="220"><template #default="{ row }"><span v-if="row.fc" class="link" @click="goF">{{ row.fc }}</span> · {{ row.fv }} {{ row.fu }}</template></el-table-column>
      <el-table-column label="GWP" width="70" align="center" prop="gwp" />
      <el-table-column label="公式" min-width="200"><template #default="{ row }"><code>{{ row.formula }}</code></template></el-table-column>
      <el-table-column label="排放量 tCO₂e" align="right" width="130"><template #default="{ row }"><b>{{ fmt(row.e, 1) }}</b></template></el-table-column>
      <el-table-column label="追溯" width="70"><template #default="{ row }"><span class="link" @click="$trace(row.code, per === '2025' ? { org: fid, year: 2025 } : { org: fid, year: 2025, month: 11 })">溯源</span></template></el-table-column>
    </el-table>
  </div></div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fmt, period, F, elecFactor, elecFactorCode , S3_PER_HEAD, efY } from '../mock'
import { store, scopeFarms, can } from '../store'
const router = useRouter()
const list = scopeFarms()
const fid = ref(list[0].id), per = ref('2025')
const f = computed(() => list.find(x => x.id === fid.value))
const P = computed(() => per.value === '2025' ? period([f.value], 2025) : period([f.value], 2025, [11]))
const goF = () => can('/indicator/library') ? router.push('/indicator/library?tab=factor') : ElMessage.info('因子库由集团ESG部维护，当前角色仅可查看')
const entShare = x => x.milkingAvg * F['EF-ENT-001'] / (x.milkingAvg * F['EF-ENT-001'] + (x.herdAvg - x.milkingAvg) * F['EF-ENT-002'])
const rows = computed(() => { const x = P.value, mo = x.months, yr = 2025; return [
  { scope: '范围一', src: '成母牛肠道发酵', ad: x.milkingAvg, p: 0, adu: '头（月均）', fc: 'EF-ENT-001', fv: efY('EF-ENT-001', yr), fu: 'kgCH₄/头·年', gwp: 27, formula: `头数 × ${efY('EF-ENT-001', yr)} × ${mo}/12 ÷ 1000 × 27`, e: x.ent * entShare(x), code: 'E-GHG-004' },
  { scope: '范围一', src: '后备牛肠道发酵', ad: x.herdAvg - x.milkingAvg, p: 0, adu: '头（月均）', fc: 'EF-ENT-002', fv: efY('EF-ENT-002', yr), fu: 'kgCH₄/头·年', gwp: 27, formula: `头数 × ${efY('EF-ENT-002', yr)} × ${mo}/12 ÷ 1000 × 27`, e: x.ent * (1 - entShare(x)), code: 'E-GHG-004' },
  { scope: '范围一', src: '粪污管理 CH₄', ad: x.herdAvg, p: 0, adu: '头（月均）', fc: 'EF-MAN-001', fv: efY('EF-MAN-001', yr), fu: 'kgCH₄/头·年', gwp: 27, formula: f.value.biogas ? `头数 × ${efY('EF-MAN-001', yr)} × (1 − 0.28 沼气回收) × GWP` : `头数 × ${efY('EF-MAN-001', yr)} ÷ 1000 × GWP`, e: x.manCH4, code: 'E-GHG-001' },
  { scope: '范围一', src: '粪污管理 N₂O', ad: x.herdAvg, p: 0, adu: '头（月均）', fc: 'EF-MAN-002', fv: 1.4, fu: 'kgN₂O/头·年', gwp: 273, formula: '头数 × 1.4 ÷ 1000 × GWP', e: x.manN2O, code: 'E-GHG-001' },
  { scope: '范围一', src: '柴油燃烧', ad: x.diesel, adu: '吨', fc: 'EF-FUE-001', fv: F['EF-FUE-001'], fu: 'tCO₂/t', gwp: 1, formula: '消耗量 × EF', e: x.dieselE, code: 'E-ENE-002' },
  { scope: '范围一', src: '天然气燃烧', ad: x.gas, p: 0, adu: 'm³', fc: 'EF-FUE-002', fv: F['EF-FUE-002'], fu: 'kgCO₂/m³', gwp: 1, formula: '消耗量 × EF ÷ 1000', e: x.gasE, code: 'E-ENE-004' },
  { scope: '范围二', src: '外购电力', ad: x.elec, adu: 'MWh', fc: elecFactorCode(yr), fv: elecFactor(yr), fu: 'tCO₂/MWh', gwp: 1, formula: '电量 × 电网因子', e: x.s2, code: 'E-GHG-002' },
  { scope: '范围三', src: '类别4 饲料上游运输', ad: x.silage * 150 + x.alfalfa * 1800 + x.conc * 900, p: 0, adu: '吨·公里', fc: 'EF-TRN-001', fv: F['EF-TRN-001'], fu: 'tCO₂e/t·km', gwp: '-', formula: '周转量 × EF', e: x.trans, code: 'E-GHG-003' },
  { scope: '范围三', src: '类别5 运营废弃物', ad: x.herdAvg, p: 0, adu: '头（月均）', fc: '', fv: S3_PER_HEAD.waste, fu: 'tCO₂e/头·年', gwp: '-', formula: '处置量 × 处置排放系数', e: x.waste, code: 'E-GHG-003' },
  { scope: '范围三', src: '类别6、7 差旅与通勤', ad: x.staff, p: 0, adu: '人', fc: '', fv: '-', fu: '-', gwp: '-', formula: '里程 × 交通方式因子', e: x.travel + x.commute, code: 'E-GHG-003' }
] })
const sm = ({ columns }) => columns.map((c, i) => i === 0 ? '合计' : i === 7 ? fmt(rows.value.reduce((a, r) => a + r.e, 0), 1) : '')
</script>
<style scoped>code{background:var(--c-f4f4f5);padding:2px 6px;border-radius:3px;font-size:12px}.int{margin-top:14px;padding:12px 14px;background:var(--c-f0f9ec);border-left:3px solid var(--md-green);font-size:13px}</style>
