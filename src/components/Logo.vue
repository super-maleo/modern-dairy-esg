<template>
  <div class="md-logo" :class="{ mini }">
    <svg viewBox="0 0 64 64" class="mark" aria-label="现代牧业">
      <defs>
        <linearGradient id="mdg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6cc24a"/><stop offset="1" stop-color="#1f8a3a"/></linearGradient>
        <linearGradient id="mdg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3aa0e0"/><stop offset="1" stop-color="#1565b5"/></linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#mdg1)"/>
      <path d="M8 40 C 20 30, 44 30, 56 40 L 56 46 C 50 56, 14 56, 8 46 Z" fill="url(#mdg2)" opacity=".95"/>
      <path d="M32 11 C 25 21, 22 26, 22 31 a10 10 0 0 0 20 0 c0 -5 -3 -10 -10 -20 z" fill="#fff"/>
      <path d="M14 44 C 24 39, 40 39, 50 44" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </svg>
    <div v-if="!mini" class="txt"><b>现代牧业</b><small>Modern Dairy</small></div>
  </div>
</template>
<script setup>defineProps({ mini: Boolean })</script>
<style scoped>
.md-logo{display:flex;align-items:center;gap:10px}
.mark{width:46px;height:46px;flex:none}
.mini .mark{width:36px;height:36px}
.txt{display:flex;flex-direction:column;line-height:1.1}
.txt b{font-size:21px;color:var(--c-1f7a34);letter-spacing:2px;font-weight:800}
.txt small{font-size:12px;color:var(--c-1565b5);letter-spacing:0;font-weight:700;margin-top:3px}
</style>
