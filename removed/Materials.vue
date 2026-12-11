<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>报告素材库 <small>报告素材、案例、附件统一管理，定稿自动归档至档案系统</small></h3><el-button type="primary" icon="Upload">上传素材</el-button></div>
    <el-table :data="list" border>
      <el-table-column prop="n" label="名称" min-width="240" /><el-table-column prop="t" label="类型" width="100" /><el-table-column prop="from" label="来源" /><el-table-column prop="ch" label="引用章节" />
      <el-table-column label="归档" width="120"><template #default="{ row }"><span class="pill" :class="row.a ? '' : 'gray'">{{ row.a ? '已归档' : '未归档' }}</span></template></el-table-column><el-table-column prop="d" label="更新时间" width="120" />
    </el-table>
  </div></div>
</template>
<script setup>
const list = [{ n: '和林牧场沼气发电站航拍图.jpg', t: '图片', from: '和林牧场', ch: '2.3 减排行动', a: true, d: '2026-01-12' }, { n: '奶牛福利评估报告2025.pdf', t: '附件', from: '牧业技术部', ch: '四、动物福利', a: true, d: '2026-01-20' }, { n: '乡村振兴：青贮种植户帮扶案例', t: '案例', from: '案例征集任务', ch: '五、员工与社区', a: false, d: '2026-02-01' }, { n: '2024年ESG报告（定稿）.docx', t: '历史报告', from: '档案系统', ch: '模板', a: true, d: '2025-04-28' }]
</script>
