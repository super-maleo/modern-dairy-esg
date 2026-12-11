<template><div ref="el" :style="{ height: height, width: '100%' }"></div></template>
<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as echarts from 'echarts'
const props = defineProps({ option: Object, height: { type: String, default: '300px' }, theme: { type: String, default: 'md' } })
const emit = defineEmits(['chart-click'])
if (!window.__mdTheme) { window.__mdTheme = 1; echarts.registerTheme('md', { color: ['#43b02a', '#2f7fd8', '#e6a23c', '#3aa6a0', '#8a96a8', '#9ccc65', '#6f9bd8', '#d9935b'], textStyle: { fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif' }, legend: { textStyle: { color: '#606266', fontSize: 12 } }, categoryAxis: { axisLine: { lineStyle: { color: '#dcdfe6' } }, axisLabel: { color: '#606266', fontSize: 12 }, axisTick: { show: false } }, valueAxis: { axisLabel: { color: '#606266', fontSize: 12 }, splitLine: { lineStyle: { color: '#ebeef5' } }, nameTextStyle: { color: '#909399', fontSize: 12 } } }) }
const el = ref(); let chart, ro
onMounted(() => {
  chart = echarts.init(el.value, props.theme || null)
  chart.setOption(props.option)
  chart.on('click', p => emit('chart-click', p))
  ro = new ResizeObserver(() => chart && chart.resize()); ro.observe(el.value)
})
watch(() => props.option, o => chart && chart.setOption(o, true), { deep: true })
onBeforeUnmount(() => { ro && ro.disconnect(); chart && chart.dispose() })
</script>
