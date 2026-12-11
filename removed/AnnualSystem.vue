<template>
  <div class="page">
    <div class="card">
      <div class="card-title"><h3>年度指标体系配置</h3><div class="flex"><el-button icon="CopyDocument" @click="inherit">继承 2024 年度体系</el-button><el-button type="primary" icon="Promotion" @click="issue" :disabled="store.role.readonly">一键下发至下属组织</el-button></div></div>
      <el-steps :active="step" finish-status="success" simple><el-step title="继承上年体系" /><el-step title="调整指标" /><el-step title="口径变更审批" /><el-step title="下发运营中心/牧场" /></el-steps>
    </div>
    <div class="grid" style="grid-template-columns:1fr 1fr">
      <div class="card"><div class="card-title"><h3>2025 vs 2024 差异</h3></div>
        <el-table :data="diff" size="small" border><el-table-column prop="t" label="变更类型" width="100"><template #default="{ row }"><span class="pill" :class="{ blue: row.t === '新增', warn: row.t === '口径调整', err: row.t === '停用' }">{{ row.t }}</span></template></el-table-column><el-table-column prop="i" label="指标" /><el-table-column prop="r" label="原因" /></el-table>
      </div>
      <div class="card"><div class="card-title"><h3>分级维护</h3></div>
        <el-table :data="lv" size="small" border><el-table-column prop="o" label="组织" /><el-table-column prop="std" label="标准指标" align="center" /><el-table-column prop="own" label="自定义指标" align="center" /><el-table-column prop="s" label="下发状态" align="center"><template #default="{ row }"><span class="pill" :class="row.s === '已下发' ? '' : 'gray'">{{ row.s }}</span></template></el-table-column></el-table>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { store } from '../store'
const step = ref(2)
const diff = [{ t: '新增', i: 'E-GHG-003 范围三排放（外购饲料）', r: 'ISSB S2 / HKEX 气候新规' }, { t: '新增', i: 'S-SUP-001 供应商ESG准入覆盖率', r: 'MSCI 供应链议题' }, { t: '口径调整', i: 'E-GHG-005 单位FPCM碳强度', r: '电网因子更新为 v2025' }, { t: '口径调整', i: 'E-GHG-004 肠道甲烷', r: '泌乳牛由 Tier1 升级 Tier2' }, { t: '停用', i: 'E-ENE-009 燃煤锅炉耗煤量', r: '锅炉煤改气完成' }]
const lv = ref([{ o: '现代牧业（集团）', std: 286, own: 26, s: '已发布' }, { o: '蒙北运营中心', std: 286, own: 4, s: '待下发' }, { o: '华东运营中心', std: 286, own: 3, s: '待下发' }, { o: '中西部运营中心', std: 286, own: 5, s: '待下发' }])
function inherit() { step.value = 1; ElMessage.success('已继承 2024 年度体系 312 项指标，可在此基础上调整') }
function issue() { step.value = 4; lv.value.forEach(l => l.s = '已下发'); ElMessage.success('2025 年度指标体系已下发至 3 个运营中心、12 个牧场') }
</script>
