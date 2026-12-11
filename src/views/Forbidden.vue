<template>
  <div class="page"><div class="card" style="padding:60px 0">
    <el-result icon="warning" title="无访问权限" :sub-title="`当前角色「${store.role.name}」未被授权访问该功能（${$route.query.from || ''}）`">
      <template #extra><el-button type="primary" @click="$router.push('/workbench')">返回工作台</el-button></template>
    </el-result>
  </div></div>
</template>
<script setup>import { store } from '../store'</script>
