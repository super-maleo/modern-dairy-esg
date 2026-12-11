<template>
  <div class="page">
    <div class="toolbar"><el-input placeholder="搜索案例" prefix-icon="Search" style="width:240px" /><el-select placeholder="议题" style="width:160px" /><div class="sp"></div><el-button type="primary" icon="Plus">提交案例</el-button></div>
    <div class="grid g3">
      <div v-for="c in cases" :key="c.t" class="card cs">
        <div class="cv" :style="{ background: c.bg }"><el-icon size="34"><component :is="c.i" /></el-icon></div>
        <div class="ct">{{ c.t }}</div><div class="muted">{{ c.src }} · {{ c.topic }}</div><p>{{ c.d }}</p>
        <div class="flex"><span class="pill">{{ c.tag }}</span><span class="pill blue">可引用至报告</span></div>
      </div>
    </div>
  </div>
</template>
<script setup>
const cases = [
  { t: '牧场粪污沼气发电与有机肥还田', src: '内部案例 · 和林牧场', topic: '粪污资源化', tag: '减排', i: 'Sunny', bg: 'linear-gradient(135deg,#5cbf45,#2f8c1f)', d: '粪污厌氧发酵产沼发电，沼渣制有机肥还田，形成“种养结合”循环。' },
  { t: '饲料添加剂降低肠道甲烷试点', src: '行业标杆', topic: '肠道甲烷管理', tag: '减排', i: 'MagicStick', bg: 'linear-gradient(135deg,#2f9bff,#1565b5)', d: '在部分泌乳牛群开展甲烷抑制添加剂试验，跟踪单产与甲烷减排效果。' },
  { t: '牧场屋顶分布式光伏', src: '内部案例 · 蚌埠牧场', topic: '可再生能源', tag: '能源', i: 'Lightning', bg: 'linear-gradient(135deg,#f2b84b,#d6872b)', d: '牛舍屋顶建设光伏，自发自用、余电上网，降低范围二排放。' },
  { t: '奶牛福利评估体系', src: '行业标杆', topic: '动物福利', tag: '社会', i: 'Star', bg: 'linear-gradient(135deg,#8a5cd6,#5a3aa0)', d: '建立卧床舒适度、跛行率、体况评分等福利指标并定期评估。' },
  { t: '供应商ESG准入与饲草可持续采购', src: '内部案例 · 采购中心', topic: '供应链', tag: '供应链', i: 'ShoppingCart', bg: 'linear-gradient(135deg,#0e8a8a,#086060)', d: '在SRM中嵌入ESG准入问卷，对核心饲草供应商实施分级管理。' },
  { t: '奶农合作与乡村振兴', src: '内部案例 · 品牌公关部', topic: '社区投资', tag: '社会', i: 'House', bg: 'linear-gradient(135deg,#c2484f,#8e2a30)', d: '带动周边青贮种植户增收，开展技能培训与就业帮扶。' }
]
</script>
<style scoped>
.cs{margin:0}.cv{height:110px;border-radius:6px;color:#fff;display:flex;align-items:center;justify-content:center;margin-bottom:12px}
.ct{font-weight:700;font-size:15px;margin-bottom:4px}.cs p{font-size:13px;color:#606266;line-height:1.7}
</style>
