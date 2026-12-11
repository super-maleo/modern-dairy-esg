<template>
  <div class="pane" :class="[side, { closed: !open }]">
    <button class="tg" type="button" :title="open ? '收起' : '展开'" :aria-label="(open ? '收起' : '展开') + title" @click="$emit('update:open', !open)">
      <el-icon><component :is="(side === 'left') === open ? 'DArrowLeft' : 'DArrowRight'" /></el-icon>
    </button>
    <div v-if="!open" class="strip" @click="$emit('update:open', true)">{{ title }}</div>
    <div v-show="open" class="body"><slot /></div>
  </div>
</template>
<script setup>
defineProps({ open: { type: Boolean, default: true }, side: { type: String, default: 'left' }, title: String })
defineEmits(['update:open'])
</script>
<style scoped>
.pane{position:relative;min-width:0}
.tg{position:absolute;top:12px;z-index:3;width:22px;height:22px;border-radius:50%;border:1px solid var(--c-line);background:var(--c-white);color:var(--md-sub);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.tg:hover{color:var(--md-act);border-color:var(--md-act)}
.left .tg{right:-11px}.right .tg{left:-11px}
.closed .tg{left:7px;right:auto}
.strip{background:var(--c-white);border-radius:8px;min-height:320px;padding:44px 0 12px;writing-mode:vertical-rl;letter-spacing:4px;text-align:center;line-height:36px;color:var(--md-sub);cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.04)}
.body{min-width:0}
</style>
