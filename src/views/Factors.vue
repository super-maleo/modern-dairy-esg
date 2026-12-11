<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>排放因子库 <small>内置 <abbr>IPCC</abbr>、<abbr>CPCD</abbr> 等国际国内因子库，支持版本管理与自定义因子</small></h3><div class="flex"><el-upload v-if="store.role.key === 'group'" :auto-upload="false" :show-file-list="false" accept=".csv" :on-change="imp"><el-button type="primary" icon="Upload">导入因子</el-button></el-upload><el-button type="primary" icon="Download" @click="exp">导出</el-button><el-button v-if="store.role.key === 'group'" type="primary" icon="Plus" @click="edit()">新增自定义因子</el-button></div></div>
    <div class="toolbar"><el-radio-group v-model="cat" size="small"><el-radio-button v-for="c in cats" :key="c" :value="c">{{ c }}</el-radio-button></el-radio-group><div class="sp"></div><el-select v-model="srcF" size="small" style="width:150px"><el-option label="全部来源" value="" /><el-option v-for="x in ['IPCC', 'CPCD', '生态环境部', '自定义']" :key="x" :value="x" /></el-select></div>
    <el-table :data="list" border :row-class-name="({ row }) => row.status === '历史版本' ? 'old' : ''">
      <el-table-column prop="code" label="因子编码" width="120" /><el-table-column prop="name" label="因子名称" min-width="200" /><el-table-column prop="cat" label="分类" width="90" />
      <el-table-column label="因子值" align="right" width="100"><template #default="{ row }"><b>{{ row.value }}</b></template></el-table-column><el-table-column prop="unit" label="单位" width="130" />
      <el-table-column prop="source" label="来源" min-width="240" /><el-table-column prop="tier" label="方法层级" width="90" /><el-table-column prop="year" label="适用年度" width="90" /><el-table-column prop="region" label="地域" width="70" />
      <el-table-column prop="ver" label="版本" width="80" /><el-table-column label="状态" width="90"><template #default="{ row }"><span class="pill" :class="row.status === '启用' ? '' : 'gray'">{{ row.status }}</span></template></el-table-column>
      <el-table-column v-if="store.role.key === 'group'" label="操作" width="130"><template #default="{ row }"><span class="link" @click="edit(row, true)">新版本</span> <span v-if="row.custom" class="link" @click="row.status = row.status === '启用' ? '停用' : '启用'">{{ row.status === '启用' ? '停用' : '启用' }}</span></template></el-table-column>
    </el-table>
    <FormDialog v-model="dlg" :title="cur.code ? '新增因子版本：' + cur.code : '新增自定义因子'" :fields="fields" :data="cur" @save="save" />
    
  </div></div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { factors } from '../mock'
import { store } from '../store'
import { ElMessage } from 'element-plus'
import FormDialog from '../components/FormDialog.vue'
import { useList, audit } from '../crud'
import { downloadText, toCSV, parseCSV } from '../utils'
const cats = ['全部', '电力', '燃料', '饲料', '氮肥', '甲烷参数', 'GWP', '自定义']
const cat = ref('全部'), srcF = ref('')
const extra = useList('factors-extra', [])
const all = computed(() => [...extra, ...factors])
const list = computed(() => all.value.filter(f => (cat.value === '全部' || f.cat === cat.value) && (!srcF.value || (srcF.value === '自定义' ? f.custom : f.source.includes(srcF.value)))))
const fields = [{ k: 'name', label: '因子名称', required: true, full: true }, { k: 'cat', label: '分类', type: 'select', options: cats.slice(1), def: '自定义' }, { k: 'gas', label: '气体', type: 'select', options: ['CO₂', 'CH₄', 'N₂O', 'CO₂e', 'HFCs'], def: 'CO₂e' }, { k: 'value', label: '因子值', type: 'number', prec: 6, step: 0.001, required: true }, { k: 'unit', label: '单位', required: true }, { k: 'source', label: '来源（必填，可追溯）', required: true, full: true }, { k: 'tier', label: '方法层级', type: 'select', options: ['Tier 1', 'Tier 2', 'Tier 3', '-'], def: 'Tier 2' }, { k: 'year', label: '适用年度', def: '2026起' }, { k: 'region', label: '地域', def: '中国' }]
const dlg = ref(false), cur = ref({})
function edit(r, ver) { cur.value = r ? { ...r, _base: r.code, year: '2026起' } : {}; dlg.value = true }
function save(m) {
  if (m._base) { const old = all.value.filter(f => f.code === m._base); const n = old.length; const v = 'v' + (n + 1) + '.0'; extra.unshift({ ...m, code: m._base, ver: v, status: '启用', custom: true }); old.forEach(f => { if (f.custom) f.status = '历史版本' }); audit('配置变更', `排放因子 ${m._base} 新版本`, '-', v); return ElMessage.success(`已发布 ${m._base} ${v}，仅对 2026 年起的新期间生效，已锁定期间仍按原版本`) }
  const code = 'EF-CUS-' + String(extra.filter(f => f.code.startsWith('EF-CUS')).length + 1).padStart(3, '0')
  extra.unshift({ ...m, code, ver: 'v1.0', status: '启用', custom: true }); audit('配置变更', '新增自定义因子 ' + code); ElMessage.success('已新增 ' + code)
}
const H = [['code', '因子编码'], ['name', '因子名称'], ['cat', '分类'], ['value', '因子值'], ['unit', '单位'], ['source', '来源'], ['tier', '方法层级'], ['year', '适用年度'], ['ver', '版本'], ['status', '状态']]
const exp = () => downloadText('排放因子库.csv', toCSV(list.value, H))
async function imp(u) { const rows = parseCSV(await u.raw.text()).slice(1).filter(r => r[1] && r[3]); rows.forEach((r, i) => extra.unshift({ code: r[0] || 'EF-IMP-' + String(i + 1).padStart(3, '0'), name: r[1], cat: r[2] || '自定义', value: +r[3], unit: r[4] || '', source: r[5] || '导入', tier: r[6] || '-', year: r[7] || '2026起', region: '中国', ver: r[8] || 'v1.0', status: '启用', custom: true })); audit('配置变更', `导入排放因子 ${rows.length} 条`); ElMessage.success(`已导入 ${rows.length} 条因子`) }
</script>
<style scoped>:deep(.old){color:var(--c-aaa)}</style>
