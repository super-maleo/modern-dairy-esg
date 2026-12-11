<template>
  <div class="page"><div class="card"><TracePanel :code="code" /></div></div>
</template>
<script setup>
import { useRoute } from 'vue-router'
import TracePanel from '../components/TracePanel.vue'
import { indicators } from '../mock'
const route = useRoute()
const code = indicators.some(i => i.fn && i.code === route.params.code) ? route.params.code : 'E-GHG-006'
</script>
