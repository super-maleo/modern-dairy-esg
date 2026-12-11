<template>
  <div class="page">
    <div class="card tabs-card"><el-tabs v-model="tab"><el-tab-pane label="定量数据" name="q" /><el-tab-pane label="定性数据" name="l" /></el-tabs></div>
    <div class="lay" :style="{ gridTemplateColumns: (pL ? '240px' : '36px') + ' minmax(0, 1fr)' }">
      <Pane side="left" v-model:open="pL" title="指标体系导航"><div class="card nav">
        <div class="card-title"><h3>指标体系导航</h3></div>
        <el-tree :data="tree" node-key="id" :default-expanded-keys="['E', 'S', 'G']" highlight-current :expand-on-click-node="false" @node-click="n => (topic = n.topic || '', dim = n.dim || '')" />
        <div v-if="topic || dim" class="clr"><span class="link" @click="topic = ''; dim = ''">清除筛选</span></div>
      </div></Pane>

      <div class="card main">
        <div class="rowx">
          <el-radio-group v-if="tab === 'q'" v-model="kind"><el-radio-button value="d">披露指标</el-radio-button><el-radio-button value="f">填报指标</el-radio-button></el-radio-group>
          <el-radio-group v-else v-model="qk"><el-radio-button value="g">一般指标</el-radio-button><el-radio-button value="c">案例指标</el-radio-button></el-radio-group>
          <div class="flex">
            <el-button v-if="!store.role.readonly && store.role.key !== 'group'" icon="Key" @click="authDlg = true">跨单位数据查阅申请</el-button>
            <el-button type="primary" icon="Upload" @click="exp">导出</el-button>
            <el-button v-if="store.role.key === 'group' && tab === 'q'" type="primary" icon="Promotion" @click="publish">数据发布</el-button>
          </div>
        </div>
        <div class="guide"><span class="muted">适用指引：</span><span v-for="g in GUIDES" :key="g" class="chip" :class="{ on: guide === g }" @click="guide = g">{{ g }}</span></div>
        <el-form :inline="true" class="flt">
          <el-form-item label="年份"><el-select v-model="f.year" style="width:110px"><el-option v-for="y in [2025, 2024, 2023, 2022]" :key="y" :label="String(y)" :value="y" /></el-select></el-form-item>
          <el-form-item label="填报单位"><el-select v-model="f.org" style="width:170px"><el-option v-for="o in orgs" :key="o.id" :label="o.name" :value="o.id" /></el-select></el-form-item>
          <el-form-item label="指标编码"><el-input v-model="f.kw" clearable placeholder="编码或名称" style="width:150px" /></el-form-item>
          <el-form-item v-if="tab === 'q'" label="颗粒度"><el-select v-model="f.gr" style="width:100px"><el-option label="全部" value="all" /><el-option label="按年" value="y" /><el-option label="按月" value="m" /></el-select></el-form-item>
          <el-form-item><el-button type="primary" icon="Search" @click="q = { ...f }; pg = 1">查询</el-button><el-button type="info" icon="Refresh" @click="reset">重置</el-button></el-form-item>
        </el-form>

        <template v-if="tab === 'q'">
          <el-table :data="pageRows" border size="small">
            <el-table-column label="序号" width="56" align="center" fixed><template #default="{ $index }">{{ (pg - 1) * 15 + $index + 1 }}</template></el-table-column>
            <el-table-column prop="y" label="年份" width="60" align="center" />
            <el-table-column prop="org" label="填报单位" width="130" show-overflow-tooltip />
            <el-table-column prop="code" label="指标编码" width="110" />
            <el-table-column prop="name" label="指标名称" min-width="180" show-overflow-tooltip />
            <el-table-column prop="per" label="时间范围" width="84" align="center" />
            <el-table-column label="指标值" align="right" width="110"><template #default="{ row }"><b>{{ fv(row) }}</b></template></el-table-column>
            <el-table-column prop="unit" label="单位" width="110" />
            <el-table-column label="颗粒度" width="64" align="center"><template #default="{ row }">{{ row.m == null ? '按年' : '按月' }}</template></el-table-column>
            <el-table-column label="适用指引" min-width="130" show-overflow-tooltip><template #default="{ row }">{{ row.gs }}</template></el-table-column>
            <el-table-column label="状态" width="96" align="center"><template #default="{ row }"><span class="pill" :class="row.st === '已锁定' ? '' : row.st === '审核中' ? 'blue' : 'warn'">{{ row.st }}</span></template></el-table-column>
            <el-table-column label="操作" width="124" fixed="right"><template #default="{ row }"><span class="link" @click="$trace(row.tc, { org: row.oid, year: row.y, month: row.oid.startsWith('MD-') ? row.m : null })">数据溯源</span><template v-if="store.role.key === 'group' && row.st === '已锁定'">&nbsp;&nbsp;<span class="link" @click="adj(row)">调整单</span></template></template></el-table-column>
          </el-table>
          <div class="pg"><span>共计 {{ rows.length }} 条记录</span><el-pagination v-model:current-page="pg" :page-size="15" layout="prev, pager, next" :total="rows.length" /></div>
        </template>

        <template v-else>
          <div v-for="r in qual" :key="r.code + r.y" class="qc">
            <div class="qh"><b>{{ r.code }}</b><span class="qn">{{ r.name }}</span><span class="link" @click="ex[r.code + r.y] = !ex[r.code + r.y]">{{ ex[r.code + r.y] ? '收起' : '展开' }}</span></div>
            <div class="qm"><span>所属议题：{{ r.topic }}</span><span>填报单位：{{ r.org }}</span><span>填报年份：{{ r.y }}</span><span>适用指引：{{ r.map.join('；') }}</span><span>月份范围：1～12</span></div>
            <div v-if="ex[r.code + r.y]" class="qb"><p v-for="(p, k) in r.body" :key="k"><b v-if="p[0]">{{ p[0] }}</b>{{ p[1] }}</p></div>
          </div>
          <el-empty v-if="!qual.length" description="暂无数据" />
          <div class="pg"><span>共计 {{ qual.length }} 条记录</span></div>
        </template>

        <div v-if="myApps.length && tab === 'q'" style="margin-top:16px"><div class="card-title"><h3>{{ store.role.key === 'group' ? '期间调整单' : '我的查阅申请' }}</h3></div>
          <el-table :data="myApps" size="small" border><el-table-column prop="id" label="单号" width="130" /><el-table-column prop="obj" label="对象" min-width="200" /><el-table-column prop="reason" label="原因" min-width="260" /><el-table-column prop="time" label="提交时间" width="150" /><el-table-column label="状态" width="110"><template #default="{ row }"><span class="pill" :class="row.st === '已生效' || row.st === '已通过' ? '' : 'blue'">{{ row.st }}</span></template></el-table-column></el-table></div>
      </div>
    </div>

    <el-dialog v-model="authDlg" title="跨单位数据查阅申请" width="560px">
      <el-form label-width="90px"><el-form-item label="申请组织"><el-input :model-value="store.role.org" disabled /></el-form-item>
        <el-form-item label="查阅对象"><el-select v-model="ap.org" style="width:100%"><el-option v-for="c in centers.filter(c => c.id !== store.role.orgId)" :key="c.id" :label="c.name + '（含下属牧场）'" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="指标范围"><el-select v-model="ap.codes" multiple style="width:100%"><el-option v-for="i in quant" :key="i.code" :label="i.name" :value="i.code" /></el-select></el-form-item>
        <el-form-item label="有效期"><el-date-picker v-model="ap.range" type="daterange" value-format="YYYY-MM-DD" style="width:100%" start-placeholder="开始" end-placeholder="结束" /></el-form-item>
        <el-form-item label="申请理由"><el-input v-model="ap.reason" type="textarea" /></el-form-item></el-form>
      <template #footer><el-button type="primary" @click="apply">提交审批</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import Pane from '../components/Pane.vue'
import { indicators, indicatorTree, fmt, indVal, orgName, centers, farms, farmsOf, MONTHS } from '../mock'
import { store, statusOf } from '../store'
import { audit } from '../crud'
import { downloadText, toCSV } from '../utils'
const root = store.role.orgId
const tab = ref('q'), kind = ref('d'), qk = ref('g'), pL = ref(false), authDlg = ref(false)
const topic = ref(''), dim = ref(''), guide = ref('全部')
const quant = indicators.filter(i => i.fn)
const tree = indicatorTree.map(n => ({ id: n.dim, label: n.label, dim: n.dim, children: n.children.map(c => ({ id: c.topic, label: `${c.label}（${c.count}）`, topic: c.topic })) }))
const orgs = [{ id: root, name: orgName(root) }, ...(root === 'G' ? centers : []).map(c => ({ id: c.id, name: c.name })), ...(root.startsWith('MD') ? [] : farmsOf(root).map(f => ({ id: f.id, name: f.name })))]
const f = ref({ year: 2025, org: root, kw: '', gr: 'all' }), q = ref({ ...f.value }), pg = ref(1)
function reset() { f.value = { year: 2025, org: root, kw: '', gr: 'all' }; q.value = { ...f.value }; pg.value = 1 }
watch([kind, tab, topic, dim, guide], () => { pg.value = 1 })
// 适用指引
const GUIDES = ['全部', '企业特色', '港交所', 'GRI', 'ISSB', 'CDP']
const SPEC = /^(E-GHG-00[457]|E-WAT-002|E-WST|E-BIO|S-ANI|S-QUA)/
const guidesOf = i => [SPEC.test(i.code) ? '企业特色' : null, i.map.some(m => m.startsWith('HKEX')) ? '港交所' : null, i.map.some(m => m.startsWith('GRI')) ? 'GRI' : null, i.map.some(m => m.startsWith('IFRS')) ? 'ISSB' : null, i.map.some(m => m.startsWith('CDP')) ? 'CDP' : null].filter(Boolean)
const okInd = i => (!dim.value || i.dim === dim.value) && (!topic.value || i.topic === topic.value) && (guide.value === '全部' || guidesOf(i).includes(guide.value))
// 状态：2025 年 1–11 月按月锁定，12 月及年度值审核中
const ADJ = ['E-GHG-002', 'E-ENE-001', 'E-GHG-006', 'E-GHG-005']
const stOf = (code, oid, y, m) => {
  if (y < 2025) return '已锁定'
  if (m === 11 || m == null) { if (oid.startsWith('MD-')) return statusOf(oid).idx === 3 ? '已锁定' : '审核中'; return '审核中' }
  if (m === 10 && ADJ.includes(code) && farmsOf(oid).some(x => x.id === 'MD-F001')) return '已调整 v3'
  return '已锁定'
}
// 填报指标（牧场按月填报的采集项）
const FILL = [['S-ANI-002', '期末奶牛存栏量', '头', 'herd'], ['S-ANI-004', '期末成母牛存栏', '头', 'milking', 'S-ANI-002'], ['S-ANI-003', '生鲜乳产量', '吨', 'milk'], ['S-ANI-005', '乳脂率（月均）', '%', 'fat', 'S-ANI-003', 2], ['S-ANI-006', '乳蛋白率（月均）', '%', 'prot', 'S-ANI-003', 2],
  ['S-ANI-001', '生鲜乳体细胞数（月均）', '千个/mL', 'scc'], ['S-QUA-002', '生鲜乳菌落总数（月均）', '千CFU/mL', 'tbc', null, 1], ['S-ANI-007', '抗生素使用率', '%', 'abx', null, 2], ['S-ANI-008', '跛行率', '%', 'lame', null, 2], ['S-ANI-009', '乳房炎发病率', '%', 'mast', null, 2],
  ['E-WAT-001', '新鲜水消耗量', 'm³', 'water'], ['E-WST-004', '有害废弃物处置量', '吨', 'haz', null, 2], ['E-WST-002', '粪污产生量', '吨', 'manureGen', 'E-WST-001'], ['E-WST-003', '粪污资源化利用量', '吨', 'manureUsed', 'E-WST-001'], ['E-BIO-001', '沼气产生量', 'm³', 'bio'],
  ['S-SAF-001', '损工事故起数', '起', 'injuries'], ['S-EMP-001', '期末在岗员工数', '人', 'staff'], ['S-TRN-001', '员工培训时长', '小时', 'trainH'],
  ['AD-DSL', '柴油消耗量', '吨', 'diesel', 'E-ENE-002', 2], ['AD-GAS', '天然气消耗量', 'm³', 'gas', 'E-ENE-004'], ['AD-ELE', '外购电力（关口表）', 'MWh', 'elec', 'E-ENE-001', 1], ['AD-PV', '光伏自发自用电量', 'MWh', 'pv', 'E-ENE-003', 1],
  ['AD-SIL', '玉米青贮入库量', '吨', 'silage', 'E-GHG-003'], ['AD-ALF', '苜蓿干草入库量', '吨', 'alfalfa', 'E-GHG-003'], ['AD-CON', '精补料入库量', '吨', 'conc', 'E-GHG-003']]
  .map(([code, name, unit, key, tc, prec]) => { const i = indicators.find(x => x.code === (tc || code)); return { code, name, unit, key, tc: tc || code, prec: prec ?? 0, dim: i.dim, topic: i.topic, map: i.map } })
const rows = computed(() => {
  const { year: y, org: o, kw, gr } = q.value, kwOk = i => !kw || (i.code + i.name).includes(kw)
  if (kind.value === 'd') {
    return quant.filter(i => okInd(i) && kwOk(i)).flatMap(i => [...(gr !== 'm' ? [null] : []), ...(gr !== 'y' ? [...Array(12).keys()] : [])].map(m => ({
      ...i, tc: i.code, y, oid: o, org: orgName(o), m, per: m == null ? String(y) : `${y}-${String(m + 1).padStart(2, '0')}`, v: indVal(i.code, o, y, m == null ? undefined : [m]), gs: guidesOf(i).join('；'), st: stOf(i.code, o, y, m) })))
  }
  const fl = farmsOf(o), key = 'm' + String(y).slice(2)
  return FILL.filter(i => okInd(i) && kwOk(i)).flatMap(i => fl.flatMap(fm => (gr === 'y' ? [] : [...Array(12).keys()]).map(m => ({
    ...i, y, oid: fm.id, org: fm.name, m, per: `${y}-${String(m + 1).padStart(2, '0')}`, v: fm[key][m][i.key], gs: guidesOf(i).join('；'), st: stOf(i.tc, fm.id, y, m) }))))
})
const pageRows = computed(() => rows.value.slice((pg.value - 1) * 15, pg.value * 15))
const fv = r => r.v == null || isNaN(r.v) ? '-' : fmt(r.v, (r.prec ?? 0) || (Math.abs(r.v) < 10 ? 2 : 0))
// 定性数据（年度填报）
const QUAL = [
  { code: 'E-QUA-001', y: 2025, k: 'g', body: [['风险识别：', '实体风险包括夏季持续高温导致奶牛热应激、单产下降，以及干旱影响青贮玉米与苜蓿供应；转型风险包括甲烷排放监管趋严与下游客户对低碳原奶的采购要求。'], ['机遇：', '粪污厌氧发酵沼气发电、牧场屋顶分布式光伏、低碳原奶溢价。'], ['应对：', '推广牛舍喷淋与风机降温、饲草多元化采购与储备；以 2021 年为基准设定单位矫正乳碳排放强度 2025 年下降 7%、2030 年下降 15% 的目标，2025 年强度降至 0.82 kgCO₂e/kg FPCM，提前达成 2025 年目标。']] },
  { code: 'E-QUA-002', y: 2025, k: 'g', body: [['举措：', '牧场选址避开生态保护红线与自然保护地；配套饲草基地推行轮作与保护性耕作，粪肥还田替代部分化肥；在牧场周边开展防护林与草地植被恢复。'], ['管理：', '新建、扩建项目开展环境影响评价，将生物多样性影响纳入评估范围。']] },
  { code: 'S-CAS-001', y: 2025, k: 'c', body: [['Who（谁）：', '现代牧业与牧场周边合作社、种植户。'], ['What（做什么）：', '订单式青贮玉米种植与粪肥还田，带动农户稳定增收。'], ['When（何时）：', '2025 年全年。'], ['Where（在哪里）：', '内蒙古、安徽等牧场周边县域。'], ['Why（为什么）：', '保障饲草稳定供应，消纳牧场粪肥，助力乡村振兴。'], ['How（怎么做）：', '签订保底收购协议，提供种植技术指导与粪肥运输服务，按质论价结算。']] },
  { code: 'E-QUA-001', y: 2024, k: 'g', body: [['风险识别：', '识别高温热应激、饲草价格波动与碳排放监管三类主要气候相关风险。'], ['应对：', '完成牧场降温设施改造评估，启动范围一、二温室气体排放月度核算。']] }
]
const qual = computed(() => QUAL.filter(r => r.y === q.value.year && r.k === qk.value).map(r => ({ ...r, ...indicators.find(i => i.code === r.code), y: r.y, org: orgName('G') }))
  .filter(r => okInd(r) && (!q.value.kw || (r.code + r.name).includes(q.value.kw))))
const ex = ref({})
// 导出、发布
function exp() {
  if (tab.value === 'l') return downloadText(`定性数据_${q.value.year}.csv`, toCSV(qual.value, [['code', '指标编号'], ['name', '指标名称'], ['topic', '所属议题'], ['org', '填报单位'], ['y', '填报年份'], [r => r.body.map(p => p.join('')).join(' '), '填报内容']]))
  downloadText(`数据报表_${kind.value === 'd' ? '披露指标' : '填报指标'}_${orgName(q.value.org)}_${q.value.year}.csv`, toCSV(rows.value, [['y', '年份'], ['org', '填报单位'], ['code', '指标编码'], ['name', '指标名称'], ['per', '时间范围'], [r => r.v == null ? '' : (+r.v).toFixed(4), '指标值'], ['unit', '单位'], [r => r.m == null ? '按年' : '按月', '颗粒度'], ['gs', '适用指引'], ['st', '状态']]))
}
async function publish() {
  const y = q.value.year, pend = y === 2025 ? farmsOf(root).filter(x => statusOf(x.id).idx !== 3).length : 0
  const ok = await ElMessageBox.confirm(pend ? `${y} 年 12 月仍有 ${pend} 个牧场未完成集团复核。本次发布 ${y} 年 1–11 月已锁定数据，12 月数据锁定后自动补充发布。` : `发布 ${y} 年度已锁定数据？`, '数据发布', { confirmButtonText: '确认发布' }).catch(() => null)
  if (!ok) return
  audit('数据审核', `数据发布 ${orgName(root)} ${y}`, '-', pend ? '1–11 月' : '全年'); ElMessage.success('已发布，数据看板、驾驶舱与报告引用同步更新')
}
// 期间调整单与跨单位查阅
const LK = 'md-esg-apps-' + store.role.key
const myApps = ref(JSON.parse(localStorage.getItem(LK) || 'null') || (store.role.key === 'group' ? [{ id: 'ADJ-2025-0012', obj: '外购电力 / 和林牧场 / 2025-11（−44 MWh）', reason: '施工临电不属于组织边界，红字发票冲红', time: '2025-12-22 16:40', st: '已生效' }] : []))
const saveApps = () => localStorage.setItem(LK, JSON.stringify(myApps.value))
const now = () => '2026-01-08 ' + new Date().toTimeString().slice(0, 5)
const ap = ref({ org: 'OC02', codes: ['E-GHG-005', 'E-ENE-001'], range: null, reason: '运营中心间碳强度对标分析' })
function apply() {
  if (!ap.value.org || !ap.value.codes.length || !ap.value.range || !ap.value.reason) return ElMessage.warning('请完整填写查阅对象、指标范围、有效期和申请理由')
  myApps.value.unshift({ id: 'DAR-2026-' + String(31 + myApps.value.length).padStart(4, '0'), obj: centers.find(c => c.id === ap.value.org).name + ' · ' + ap.value.codes.join('、') + ` · ${ap.value.range[0]} 至 ${ap.value.range[1]}`, reason: ap.value.reason, time: now(), st: '待审批' }); saveApps()
  audit('数据审核', '跨单位数据查阅申请 ' + ap.value.org); authDlg.value = false; ElMessage.success('申请已提交，审批人：被查阅单位负责人 + 集团ESG部；通过后按授权范围、有效期开放只读查阅')
}
function adj(r) {
  ElMessageBox.prompt(`「${r.name}」${r.org} ${r.per} 调整原因`, '发起期间调整单', { inputPlaceholder: '请填写调整原因', inputValidator: v => !!v || '请填写调整原因' }).then(({ value }) => {
    myApps.value.unshift({ id: 'ADJ-2026-' + String(1 + myApps.value.filter(x => x.id.startsWith('ADJ-2026')).length).padStart(4, '0'), obj: `${r.name} / ${r.org} / ${r.per}`, reason: value, time: now(), st: '审批中' }); saveApps()
    audit('数据填报', `期间调整单 ${r.code} ${r.org} ${r.per}`, '-', value); ElMessage.success('调整单已提交，审批通过后重算并生成新发布版本')
  }).catch(() => {})
}
</script>
<style scoped>
.tabs-card{padding:4px 16px 0;margin-bottom:12px}.tabs-card :deep(.el-tabs__header){margin:0}
.lay{display:grid;gap:12px;align-items:start}
.nav{min-height:420px}.clr{margin-top:10px;font-size:12px}
.rowx{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.guide{margin:14px 0 6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.chip{padding:3px 12px;border-radius:14px;border:1px solid var(--c-line);font-size:12px;cursor:pointer;color:var(--c-text-2)}.chip.on{background:var(--md-act);border-color:var(--md-act);color:var(--c-white)}
.flt{margin-top:8px}.flt :deep(.el-form-item){margin-bottom:12px;margin-right:16px}
.pg{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:var(--md-sub);font-size:13px}
.qc{border:1px solid var(--c-line);border-radius:6px;padding:12px 16px;margin-bottom:10px}
.qh{display:flex;gap:12px;align-items:center}.qn{flex:1;font-weight:600}
.qm{display:flex;flex-wrap:wrap;gap:6px 22px;color:var(--md-sub);font-size:12px;margin-top:8px}
.qb{margin-top:10px;background:var(--md-bg);border-radius:6px;padding:10px 14px;line-height:1.9;font-size:13px}.qb p{margin:2px 0}
</style>
