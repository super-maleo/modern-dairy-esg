<template>
  <div class="page"><div class="card">
    <div class="card-title"><h3>消息中心</h3><el-button size="small" @click="list.forEach(m => m.r = true)">全部已读</el-button></div>
    <el-tabs model-value="all"><el-tab-pane label="全部" name="all" /><el-tab-pane label="待办" name="t" /><el-tab-pane label="催办/逾期" name="u" /><el-tab-pane label="系统通知" name="s" /></el-tabs>
    <div v-for="m in list" :key="m.t" class="msg" :class="{ unread: !m.r }" @click="m.r = true">
      <el-icon :color="m.c" size="20"><component :is="m.i" /></el-icon>
      <div class="mb"><b>{{ m.t }}</b><div class="muted">{{ m.d }}</div></div>
      <div class="ch"><span class="pill gray" v-for="c in m.ch" :key="c">{{ c }}</span></div><span class="muted">{{ m.time }}</span>
    </div>
  </div></div>
</template>
<script setup>
import { ref } from 'vue'
import { messages } from '../msgs'
const list = ref(messages())
</script>
<style scoped>.msg{display:flex;align-items:center;gap:14px;padding:14px 10px;border-bottom:1px solid var(--md-bg);cursor:pointer}.msg.unread{background:var(--c-f8fbf7)}.msg.unread b::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--c-err);margin-right:6px;vertical-align:middle}.mb{flex:1}.ch{display:flex;gap:4px}</style>
