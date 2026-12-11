<template>
  <div class="page">
    <div class="grid" style="grid-template-columns:260px 1fr">
      <div class="card"><div class="card-title"><h3>核心流程</h3></div>
        <div v-for="f in flows" :key="f.n" class="fi" :class="{ on: cur.n === f.n }" @click="cur = f"><b>{{ f.n }}</b><div class="muted">{{ f.v }} · 运行中 {{ f.run }}</div></div>
      </div>
      <div class="card"><div class="card-title"><h3>{{ cur.n }}</h3><div class="flex"><el-button size="small" icon="Clock" @click="verDlg = true">版本 {{ cur.v }}</el-button><el-button type="primary" size="small" v-if="store.role.key === 'group'" :disabled="!dirty" @click="publish">发布</el-button></div></div>
        <div class="canvas">
          <template v-for="(n, i) in cur.nodes" :key="i">
            <div class="node" :class="n.t" @click="editNode(n)" title="点击编辑节点"><div class="nt">{{ n.n }}</div><div class="nr">{{ n.r }}</div><div v-if="n.tag" class="tag">{{ n.tag }}</div></div>
            <div v-if="i < cur.nodes.length - 1" class="arr"><el-icon><Right /></el-icon></div>
          </template>
        </div>
        
        <div class="back"><el-icon><RefreshLeft /></el-icon> 退回：任一审核节点可驳回至指定节点；超时 24h 提醒，48h 逾期升级至上级并记入进度看板</div>
        <el-table :data="cfg" border size="small" style="margin-top:14px">
          <el-table-column prop="n" label="节点" /><el-table-column prop="who" label="审批人规则" /><el-table-column prop="perm" label="节点权限" /><el-table-column prop="time" label="时限" width="90" /><el-table-column prop="mode" label="方式" width="100" />
        </el-table>
      </div>
    </div>
    <FormDialog v-model="nDlg" title="编辑流程节点" :fields="nF" :data="nCur" @save="saveNode" />
    <el-drawer v-model="verDlg" :title="cur.n + ' 版本记录'" size="380px"><el-timeline><el-timeline-item v-for="v in vers(cur)" :key="v.v" :timestamp="v.t"><b>{{ v.v }}</b> {{ v.d }}</el-timeline-item></el-timeline></el-drawer>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { store } from '../store'
import { useList, audit, nowStr } from '../crud'
const flows0 = [
  { n: '年度填报报送', v: 'v3', run: 12, nodes: [{ n: '集团下达任务', r: '集团ESG管理员', t: 'start' }, { n: '牧场填报', r: '牧场填报人', tag: '阻断/警告校验' }, { n: '运营中心审核', r: '运营中心审核人' }, { n: '集团复核', r: '集团ESG部', tag: '会签' }, { n: '锁定 · 汇总', r: '系统', t: 'end' }] },
  { n: '月度碳核算', v: 'v2', run: 12, nodes: [{ n: '月度结账触发', r: '系统', t: 'start' }, { n: '活动数据采集', r: '牧场/接口' }, { n: '因子匹配 · 核算', r: '核算引擎' }, { n: '强度计算 · 复核', r: '碳排放管理员' }, { n: '锁定', r: '系统', t: 'end' }] },
  { n: '数据问题整改', v: 'v1', run: 3, nodes: [{ n: '校验命中问题', r: '规则引擎', t: 'start' }, { n: '问题派发', r: '运营中心' }, { n: '责任单位整改', r: '牧场' }, { n: '复核', r: '运营中心' }, { n: '关闭', r: '系统', t: 'end' }] },
  { n: '口径变更审批', v: 'v1', run: 1, nodes: [{ n: '变更申请', r: '指标负责人', t: 'start' }, { n: '影响分析', r: '系统', tag: '影响范围' }, { n: '审批', r: 'ESG委员会', tag: '会签' }, { n: '生效登记', r: '系统' }, { n: '保留历史版本', r: '系统', t: 'end' }] },
  { n: '报告编制审批', v: 'v2', run: 2, nodes: [{ n: '章节分工', r: '报告负责人', t: 'start' }, { n: '撰写', r: '撰写人', tag: '并行' }, { n: '批注 · 版本比对', r: '审阅人' }, { n: '节点审批', r: '分管领导' }, { n: '定稿归档', r: '档案系统', t: 'end' }] },
  { n: '鉴证问题跟踪', v: 'v1', run: 5, nodes: [{ n: '鉴证发现登记', r: '鉴证机构（受限）', t: 'start' }, { n: '分派', r: '集团ESG部' }, { n: '整改', r: '责任单位' }, { n: '复核', r: '集团ESG部' }, { n: '关闭', r: '鉴证机构确认', t: 'end' }] },
  { n: '期间调整单', v: 'v1', run: 1, nodes: [{ n: '锁定后变更申请', r: '集团ESG部', t: 'start' }, { n: '说明原因', r: '申请人' }, { n: '审批', r: 'ESG负责人' }, { n: '关联原始记录', r: '系统' }, { n: '重算生效', r: '核算引擎', t: 'end' }] },
  { n: '临时任务（评级问卷/监管问询）', v: 'v1', run: 1, nodes: [{ n: '追加任务', r: '集团ESG部', t: 'start' }, { n: '取数', r: '数据服务' }, { n: '生成草稿', r: '报告引擎' }, { n: '审批', r: '分管领导' }, { n: '提交', r: '系统', t: 'end' }] }
]
const flows = useList('flows', flows0)
const cur = ref(flows[0]), dirty = ref(false), verDlg = ref(false), nDlg = ref(false), nCur = ref({})
const vh = useList('flow-vers', {})
const vers = f => [...(vh[f.n] || []), ...Array.from({ length: +f.v.slice(1) - (vh[f.n] || []).length }, (_, i) => ({ v: 'v' + (+f.v.slice(1) - (vh[f.n] || []).length - i), t: ['2025-12-20', '2025-06-10', '2024-12-01', '2024-03-15'][i] || '2023-12-10', d: i === 0 ? '调整节点时限与提醒规则' : '初始版本' }))]
const nF = [{ k: 'n', label: '节点名称', required: true }, { k: 'r', label: '审批人规则', required: true, type: 'select', create: true, options: ['集团ESG管理员', '运营中心审核人', '牧场填报人', '分管领导', 'ESG委员会', '系统'] }, { k: 'tag', label: '节点特性', type: 'select', create: true, options: ['', '会签', '并行', '条件分支', '加签', '阻断/警告校验'] }]
let nRef = null
function editNode(n) { if (store.role.key !== 'group') return; nRef = n; nCur.value = { ...n }; nDlg.value = true }
function saveNode(m) { Object.assign(nRef, m); dirty.value = true; ElMessage.info('节点已修改，发布后生效') }
function publish() { const nv = 'v' + (+cur.value.v.slice(1) + 1); (vh[cur.value.n] = vh[cur.value.n] || []).unshift({ v: nv, t: nowStr().slice(0, 10), d: '节点配置调整（' + store.role.user + '）' }); audit('配置变更', '流程 ' + cur.value.n, cur.value.v, nv); cur.value.v = nv; dirty.value = false; ElMessage.success(`已发布 ${nv}，运行中实例按原版本继续执行`) }
const cfg = computed(() => cur.value.nodes.map((n, i) => ({ n: n.n, who: n.r, perm: i === 1 ? '填报、上传凭证' : i === 0 ? '发起' : n.t === 'end' ? '自动' : '审核、退回、加签、转办', time: n.t ? '-' : '48 小时', mode: n.tag === '会签' ? '会签' : n.tag === '并行' ? '并行' : '串行' })))
</script>
<style scoped>
.fi{padding:10px 12px;border-radius:4px;cursor:pointer}.fi:hover{background:var(--c-f5f7f4)}.fi.on{background:var(--c-f0f9ec);border-left:4px solid var(--md-green)}
.canvas{display:flex;align-items:center;padding:36px 20px;background:var(--c-fafbfc) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><circle cx='1' cy='1' r='1' fill='%23dfe3e8'/></svg>");border-radius:6px;overflow-x:auto}
.node{cursor:pointer;min-width:130px;padding:14px 12px;background:var(--c-white);border:2px solid var(--md-green);border-radius:8px;text-align:center;position:relative;box-shadow:0 2px 8px var(--c-a-0-0-0-05)}
.node.start,.node.end{border-radius:30px;border-color:var(--md-blue)}
.nt{font-weight:700;font-size:13px}.nr{font-size:12px;color:var(--md-sub);margin-top:4px}
.tag{position:absolute;top:-10px;right:-6px;background:var(--c-warn);color:var(--c-white);font-size:11px;padding:1px 6px;border-radius:8px}
.arr{color:var(--md-green);font-size:20px;padding:0 8px}
.back{margin-top:10px;font-size:12px;color:var(--c-err);display:flex;gap:4px;align-items:center}
</style>
