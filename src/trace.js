import { reactive } from 'vue'
export const trace = reactive({ show: false, code: '', org: '', year: 2025, month: null })
export function openTrace(code, o = {}) { Object.assign(trace, { code, org: o.org || '', year: o.year || 2025, month: o.month ?? null, show: true }) }
