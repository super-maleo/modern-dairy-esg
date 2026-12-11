<template>
  <div class="page">
    <div class="grid g4">
      <div v-for="f in frameworks" :key="f.code" class="card fw" :class="{ on: cur.code === f.code }" @click="cur = f">
        <div class="fl" :style="{ background: f.color }">{{ f.short.slice(0, 4) }}</div>
        <div><div class="fn">{{ f.short }}</div><div class="muted">{{ f.ver }} · {{ f.count }} 条款</div></div>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><h3>{{ cur.name }} <small>章节 · 披露条款 · 释义要求 · 已映射指标</small></h3><el-input v-model="kw" placeholder="关键词检索" prefix-icon="Search" style="width:240px" /></div>
      <el-table :data="clauses" border row-key="id" default-expand-all>
        <el-table-column prop="id" label="条款编号" width="150" /><el-table-column prop="t" label="条款名称" min-width="200" /><el-table-column prop="d" label="释义要求" min-width="320" />
        <el-table-column label="维度" width="70" align="center"><template #default="{ row }"><span class="pill" :class="{ blue: row.dim === 'S', warn: row.dim === 'G' }">{{ row.dim }}</span></template></el-table-column>
        <el-table-column label="已映射指标" min-width="200"><template #default="{ row }"><span v-for="i in row.inds" :key="i.code" class="link" style="margin-right:8px" @click="$router.push('/data/lineage/' + i.code)">{{ i.code }}</span><span v-if="!row.inds.length" class="pill err">未映射</span></template></el-table-column>
      </el-table>
    </div>
  </div>
</template>
<script setup>
import { ref, computed } from 'vue'
import { frameworks, indicators } from '../mock'
const cur = ref(frameworks[0]), kw = ref('')
const base = {
  HKEX: [['A1.1', '排放物种类及相关排放数据', 'E'], ['A1.2', '直接（范围1）及能源间接（范围2）温室气体排放量及密度', 'E'], ['A1.4', '无害废弃物总量及密度', 'E'], ['A2.1', '按类型划分的直接及/或间接能源总耗量及密度', 'E'], ['A2.2', '总耗水量及密度', 'E'], ['A3', '环境及天然资源', 'E'], ['A4.1', '已经及可能会对发行人产生影响的重大气候相关事宜', 'E'], ['B1.1', '按性别、雇佣类型、年龄组别及地区划分的雇员总数', 'S'], ['B2.2', '因工伤损失工作日数', 'S'], ['B3.2', '按性别及雇员类别划分的平均受训时数', 'S'], ['B5.2', '有关聘用供应商的惯例', 'S'], ['B6', '产品责任', 'S'], ['B7.3', '向董事及员工提供的反贪污培训', 'G'], ['B8.1', '专注贡献范畴', 'S']],
  GRI: [['GRI 305-1', '直接（范围1）温室气体排放', 'E'], ['GRI 305-2', '能源间接（范围2）温室气体排放', 'E'], ['GRI 305-3', '其他间接（范围3）温室气体排放', 'E'], ['GRI 305-4', '温室气体排放强度', 'E'], ['GRI 302-1', '组织内部的能源消耗', 'E'], ['GRI 303-3', '取水', 'E'], ['GRI 13.1', '农业部门：排放', 'E'], ['GRI 13.11', '农业部门：动物健康与福利', 'S'], ['GRI 403-9', '工伤', 'S'], ['GRI 205-2', '反腐败政策和程序的传达及培训', 'G']]
}
const clauses = computed(() => (base[cur.value.code] || base.HKEX.map(x => [cur.value.short + ' ' + x[0], x[1], x[2]])).map(([id, t, dim]) => ({
  id, t, dim, d: `披露${t}，说明计算口径、组织边界、数据来源及与上一报告期的可比性。`,
  inds: indicators.filter(i => i.map.some(m => m.includes(id.replace(cur.value.short + ' ', '')))).slice(0, 4)
})).filter(c => !kw.value || (c.id + c.t).includes(kw.value)))
</script>
<style scoped>
.fw{display:flex;gap:12px;align-items:center;cursor:pointer;margin:0;border:1px solid transparent}
.fw.on{border-color:#43b02a;background:#f8fbf7}
.fl{width:46px;height:46px;border-radius:8px;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;text-align:center;flex:none}
.fn{font-weight:700;font-size:15px;margin-bottom:4px}
.grid.g4{margin-bottom:12px}
</style>
