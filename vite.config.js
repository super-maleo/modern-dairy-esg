import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
const site = !!process.env.VITE_SITE
export default defineConfig({
  base: site ? (process.env.SITE_BASE || '/') : './',
  plugins: [vue(), ...(process.env.MULTI ? [] : [viteSingleFile()])],
  build: { chunkSizeWarningLimit: 5000, ...(site ? { rollupOptions: { output: { manualChunks: id => id.includes('node_modules') ? (id.includes('echarts') || id.includes('zrender') ? 'vendor-echarts' : id.includes('element-plus') ? 'vendor-element' : id.includes('xlsx') || id.includes('jszip') ? 'vendor-office' : 'vendor') : undefined } } } : {}) }
})
