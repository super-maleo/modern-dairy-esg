import { reactive, watch } from 'vue'
import { store } from './store'
import { DEMO_TODAY } from './mock'
// 本机持久化列表：演示中的新增、编辑、删除在刷新后保留；登录页“重置演示数据”会清空
const cache = {}
export function useList(key, seed = []) {
  if (cache[key]) return cache[key]
  const k = 'md-esg-list-' + key
  let init = seed
  try { const s = localStorage.getItem(k); if (s) init = JSON.parse(s) } catch (e) {}
  const list = reactive(JSON.parse(JSON.stringify(init)))
  watch(list, v => localStorage.setItem(k, JSON.stringify(v)), { deep: true })
  cache[key] = list
  return list
}
export const nowStr = () => { const d = new Date(); const p = n => String(n).padStart(2, '0'); return `${DEMO_TODAY} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` }
export const who = () => `${store.role.user}（${store.role.name}）`
export function audit(type, obj, b = '-', a = '-') {
  useList('audit').unshift({ t: nowStr(), u: who(), type, obj, b, a, ip: store.role.key === 'assure' ? '外网 / PC' : '10.12.3.45 / PC' })
}
export const nextId = (list, prefix, pad = 3) => {
  const n = list.reduce((m, x) => Math.max(m, +String(x.id || '').replace(/\D/g, '').slice(-pad) || 0), 0) + 1
  return prefix + String(n).padStart(pad, '0')
}
export function upsert(list, row, key = 'id') {
  const i = list.findIndex(x => x[key] === row[key])
  if (i >= 0) list.splice(i, 1, { ...row }); else list.unshift({ ...row })
}
