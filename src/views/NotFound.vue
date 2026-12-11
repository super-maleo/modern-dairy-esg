<template>
  <div class="page"><div class="card">
    <el-result icon="info" title="页面不存在" :sub-title="$route.fullPath">
      <template #extra><el-button type="primary" @click="$router.push('/workbench')">返回工作台</el-button></template>
    </el-result>
  </div></div>
</template>
