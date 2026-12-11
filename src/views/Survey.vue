<template>
  <div class="page">
    <div class="grid g4">
      <div class="kpi" v-for="k in kpis" :key="k.t"><div class="t">{{ k.t }}</div><div class="v">{{ k.v }}<small>{{ k.u }}</small></div><div class="m">{{ k.m }}</div></div>
    </div>
    <div class="grid" style="grid-template-columns:1.2fr 1fr;margin-top:12px">
      <div class="card"><div class="card-title"><h3>问卷作答进度（按利益相关方）</h3><el-button size="small" type="primary" icon="Bell" @click="remind">提醒未作答</el-button></div>
        <el-table :data="groups" size="default"><el-table-column prop="g" label="利益相关方" /><el-table-column prop="type" label="类型" width="80" /><el-table-column prop="n" label="发放" align="center" width="70" /><el-table-column prop="d" label="回收" align="center" width="70" />
          <el-table-column label="回收率" width="200"><template #default="{ row }"><el-progress :percentage="Math.round(row.d / row.n * 100)" /></template></el-table-column><el-table-column prop="w" label="权重" width="70" align="center" /></el-table>
      </div>
      <div class="card"><div class="card-title"><h3>评估表单配置</h3><el-button size="small" @click="pv = true">预览问卷</el-button></div>
        <div class="dm"><b>财务重要性</b><div class="muted">维度：发生可能性 × 财务影响程度（收入、成本、资产、融资）；分值 1 至 5</div></div>
        <div class="dm"><b>影响重要性</b><div class="muted">维度：规模 × 范围 × 不可补救性 × 可能性；分值 1 至 5</div></div>
        <div class="dm"><b>阈值设置</b><div class="muted">任一维度 ≥ 3.5 为重大议题；两维度均 ≥ 3.5 为双重重大议题</div></div>
        <div class="dm"><b>佐证材料</b><div class="muted">支持评估人上传依据文件（访谈纪要、风险清单、财务测算）</div></div>
      </div>
    </div>
    <el-dialog v-model="pv" title="2025 ESG 双重实质性评估问卷（预览）" width="640px">
      <div v-for="i in issues.slice(0, 4)" :key="i.name" class="q"><b>{{ i.name }}</b>
        <div class="qr"><span>财务影响</span><el-rate :model-value="Math.round(i.fin)" /></div><div class="qr"><span>对外影响</span><el-rate :model-value="Math.round(i.imp)" /></div></div>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { issues } from '../mock'
import { audit } from '../crud'
const remind = () => { audit('数据填报', '实质性评估问卷催办', '-', '未作答相关方'); ElMessage.success('已向未作答相关方发送提醒（短信、邮件、钉钉），已记入审计日志') }
const pv = ref(false)
const kpis = [{ t: '问卷发放', v: 486, u: '份', m: '内部 312 · 外部 174' }, { t: '已回收', v: 431, u: '份', m: '回收率 88.7%' }, { t: '评估议题', v: 18, u: '项', m: 'E 7 · S 7 · G 4' }, { t: '截止时间', v: '12-20', u: '', m: '剩余 12 天' }]
const groups = [{ g: '董事会及管理层', type: '内部', n: 26, d: 26, w: 0.2 }, { g: '员工（牧场/职能）', type: '内部', n: 286, d: 251, w: 0.15 }, { g: '投资者与分析师', type: '外部', n: 40, d: 31, w: 0.2 }, { g: '客户（乳企）', type: '外部', n: 18, d: 16, w: 0.15 }, { g: '供应商（饲草/设备）', type: '外部', n: 76, d: 69, w: 0.1 }, { g: '政府与监管机构', type: '外部', n: 12, d: 9, w: 0.1 }, { g: '社区与NGO', type: '外部', n: 28, d: 29 > 28 ? 28 : 29, w: 0.1 }]
</script>
<style scoped>.dm{padding:12px;background:var(--c-fill);border-radius:4px;margin-bottom:10px}.dm b{display:block;margin-bottom:4px}.q{padding:10px 0;border-bottom:1px solid var(--c-eee)}.qr{display:flex;gap:14px;align-items:center;margin-top:6px;font-size:13px}</style>
