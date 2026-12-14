<template>
  <div class="page">
    <div class="card">
      <div class="card-title"><h3>集成架构</h3></div>
      <div class="arch">
        <div class="col">
          <div v-for="s in left" :key="s.key" class="sys" :class="{ on: cur.key === s.key, warn: s.status !== '正常' }" @click="cur = s"><el-icon><component :is="s.icon" /></el-icon><div><b>{{ s.name }}</b><small>{{ s.mode }}</small></div></div>
        </div>
        <div class="mid">
          <div class="gw">数据集成网关 / 消息队列</div>
          <div class="core"><div class="ct">现代牧业 ESG 平台</div><div class="ms"><span v-for="m in ms" :key="m">{{ m }}</span></div></div>
          <div class="gw">统一身份网关（<abbr>SSO</abbr>）/ 开放 <abbr>API</abbr></div>
        </div>
        <div class="col">
          <div v-for="s in right" :key="s.key" class="sys" :class="{ on: cur.key === s.key, warn: s.status !== '正常' }" @click="cur = s"><el-icon><component :is="s.icon" /></el-icon><div><b>{{ s.name }}</b><small>{{ s.mode }}</small></div></div>
        </div>
      </div>
    </div>
    <div class="grid" style="grid-template-columns:1fr 1.3fr">
      <div class="card"><div class="card-title"><h3>{{ cur.name }}</h3><span class="pill" :class="cur.status === '正常' ? '' : 'warn'">{{ cur.status }}</span></div>
        <div class="kv"><span>集成内容</span><b>{{ cur.content }}</b></div><div class="kv"><span>数据流向</span><b>{{ cur.dir }}</b></div><div class="kv"><span>接口方式</span><b>{{ cur.mode }}</b></div>
        <div class="kv"><span>支撑业务</span><b>{{ cur.use }}</b></div><div class="kv"><span>最近同步</span><b>{{ cur.last }}</b></div><div class="kv"><span>累计记录</span><b>{{ fmt(cur.count) }}</b></div><div class="kv"><span>成功率</span><b>{{ cur.rate }}%</b></div>
        <div class="kv"><span>编码对齐</span><b>组织编码 / 牧场编码 / 指标编码 / 供应商编码 统一映射</b></div>
        <div class="flex" style="margin-top:14px"><el-button type="primary" icon="Refresh" @click="sync">立即同步</el-button><el-button v-if="store.role.key === 'group'" icon="Setting" @click="cfgDlg = true">接口配置</el-button><el-button icon="Document" @click="docDlg = true">接口文档</el-button></div>
      </div>
      <FormDialog v-model="cfgDlg" :title="cur.name + ' 接口配置'" :fields="cfgFields" :data="cfgOf(cur.key)" @save="saveCfg" />
      <el-dialog v-model="docDlg" :title="cur.name + ' 接口文档'" width="680px" append-to-body>
        <p class="muted">方向：{{ cur.dir }}；方式：{{ cur.mode }}；编码按主数据映射表统一转换，失败可重试并留痕。</p>
        <el-table :data="docRows.map(r => ({ m: r[0], p: r[1], d: r[2] }))" border size="small"><el-table-column prop="m" label="方法" width="80" /><el-table-column prop="p" label="接口 / 主题" min-width="220" /><el-table-column prop="d" label="说明" min-width="240" /></el-table>
      </el-dialog>
      <div class="card"><div class="card-title"><h3>同步日志</h3></div>
        <el-table :data="logs" size="small" border>
          <el-table-column prop="t" label="时间" width="170" /><el-table-column prop="msg" label="内容" min-width="220" /><el-table-column prop="n" label="条数" width="70" align="right" />
          <el-table-column label="结果" width="80"><template #default="{ row }"><span class="pill" :class="row.ok ? '' : 'err'">{{ row.ok ? '成功' : '失败' }}</span></template></el-table-column>
          <el-table-column label="操作" width="80"><template #default="{ row }"><span v-if="!row.ok" class="link" @click="row.ok = true; ElMessage.success('重试成功，回执已记录')">重试</span></template></el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { integrations, fmt } from '../mock'
import { store } from '../store'
import FormDialog from '../components/FormDialog.vue'
import { useList, audit, nowStr } from '../crud'
const left = integrations.slice(0, 5), right = integrations.slice(5)
const cur = ref(integrations[1])
const ms = ['指标引擎', '规则引擎', '核算引擎', '流程引擎', '报告引擎', '数据血缘引擎']
const runs = useList('int-runs', [])
const logs = computed(() => [...runs.filter(r => r.key === cur.value.key), 
  { t: '2026-01-08 13:15:02', msg: `${cur.value.key} 增量数据接收：${cur.value.content.split('、')[0]}`, n: 1284, ok: true },
  { t: '2026-01-08 13:00:01', msg: `${cur.value.key} 增量数据接收`, n: 1302, ok: true },
  { t: '2026-01-08 12:45:03', msg: `${cur.value.key} 增量数据接收`, n: 1277, ok: cur.value.status === '正常' },
  { t: '2026-01-08 02:00:00', msg: '主数据同步回执（组织/牧场编码）', n: 15, ok: true },
  { t: '2026-01-07 02:00:00', msg: '全量对账：总量、口径、关键样本比对一致', n: 0, ok: true }
].map(x => ({ ...x })))
function sync() { const n = Math.round(cur.value.count / 400); runs.unshift({ key: cur.value.key, t: nowStr(), msg: `${cur.value.key} 手动触发增量同步`, n, ok: true }); cur.value.last = nowStr().slice(0, 16); audit('接口', `${cur.value.name} 手动同步`, '-', n + ' 条'); ElMessage.success(`${cur.value.name} 同步完成，接收 ${n} 条，已写入同步日志与审计日志`) }
const cfgs = useList('int-cfg', {})
const cfgOf = k => cfgs[k] || { url: { SRM: 'https://srm.md.local/api/v2', EAM: 'mq://eam.md.local/meter', ENV: 'tcp://env.md.local:6001', SAP: 'rfc://sap-prd/ZESG', OA: 'https://iam.md.local/oauth2', ARC: 'sftp://arc.md.local/esg', DD: 'https://oapi.dingtalk.com', HERD: 'jdbc:oracle://herd.md.local/HERD', HR: 'https://hr.md.local/api/v1' }[k], auth: k === 'OA' ? 'OAuth2' : 'API Key + IP 白名单', cron: '0 2 * * *', retry: 3, map: '组织编码、牧场编码、指标编码按主数据映射表转换' }
const cfgDlg = ref(false), docDlg = ref(false)
const cfgFields = [{ k: 'url', label: '接口地址', required: true, full: true }, { k: 'auth', label: '认证方式', type: 'select', options: ['OAuth2', 'API Key + IP 白名单', 'SAML', '双向 TLS'] }, { k: 'cron', label: '同步频率', ph: 'cron 表达式' }, { k: 'retry', label: '失败重试次数', type: 'number' }, { k: 'map', label: '字段映射说明', type: 'textarea', rows: 2 }]
function saveCfg(m) { cfgs[cur.value.key] = m; audit('配置变更', `${cur.value.name} 接口配置`); ElMessage.success('接口配置已保存，下次同步生效') }
const docRows = computed(() => ({ SRM: [['GET', '/purchase/receipts?since=', '饲料入库单（物料编码、数量、牧场编码、日期）'], ['GET', '/stock/out?type=diesel', '柴油出库单'], ['GET', '/supplier/esg', '供应商ESG准入问卷结果']], EAM: [['SUB', 'meter.reading', '电/水/燃气表读数（15 分钟）'], ['SUB', 'pv.inverter', '光伏逆变器发电量']], ENV: [['HJ212', '2011/2051', '锅炉烟气 NOx、SO₂、烟尘实时与日均值']], SAP: [['RFC', 'ZESG_INVEST', '环保与ESG投入'], ['RFC', 'ZESG_POWER_INV', '电费发票']], OA: [['POST', '/todo/push', '推送待办'], ['POST', '/todo/done', '待办办结回传'], ['GET', '/org/sync', '组织人员同步']], ARC: [['PUT', '/archive/{docId}', '定稿与证据归档，返回档案号']], DD: [['POST', '/topapi/message/corpconversation', '工作通知'], ['CB', 'bpms_task_change', '审批回调']], HERD: [['VIEW', 'V_ESG_HERD_DAILY', '存栏结构'], ['VIEW', 'V_ESG_MILK_DAILY', '产奶量与乳成分']], HR: [['GET', '/employees/summary?month=', '员工人数与结构'], ['GET', '/training/hours?month=', '培训时长'], ['GET', '/safety/incidents?month=', '工时与工伤记录']] }[cur.value.key] || []))
</script>
<style scoped>
.arch{display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:24px;align-items:center;padding:6px 10px}
.col{display:flex;flex-direction:column;gap:10px}
.sys{display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--c-line-2);border-radius:6px;cursor:pointer;position:relative;background:var(--c-white);transition:.2s}
.sys .el-icon{font-size:22px;color:var(--md-green)}.sys b{display:block;font-size:13px}.sys small{color:var(--md-sub);font-size:11px}
.sys.on{border-color:var(--md-green);box-shadow:0 2px 10px var(--c-a-67-176-42-2);background:var(--c-f8fbf7)}
.sys.warn::after{content:'告警';position:absolute;right:8px;top:8px;font-size:11px;color:var(--c-warn)}
.mid{display:flex;flex-direction:column;gap:12px}
.gw{text-align:center;padding:10px;border:1px dashed var(--md-blue);color:var(--md-blue-t);border-radius:6px;background:var(--c-f4f9ff);font-size:13px}
.core{background:var(--md-green-d);color:var(--c-white);border-radius:6px;padding:18px;text-align:center}
.ct{font-size:18px;font-weight:800;margin-bottom:10px}.ms{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.ms span{background:var(--c-a-255-255-255-18);padding:3px 8px;border-radius:4px;font-size:12px}
.kv{display:flex;border-bottom:1px solid var(--md-bg);font-size:13px}.kv span{width:100px;background:var(--c-fill);padding:8px 10px;color:var(--c-text-2);flex:none}.kv b{padding:8px 10px;font-weight:500}
</style>
