import { reactive } from 'vue'
import { orgName, farmsOf, farmStatus } from './mock'
// 四类演示账号：菜单权限 + 数据范围 + 是否只读
const D = ['/data/lineage']
export const roleList = [
  { key: 'group', name: '集团ESG管理员', user: '周婷', account: 'zhouting', orgId: 'G', readonly: false, menus: '*', deny: ['/task/fill'] },
  { key: 'center', name: '运营中心审核人', user: '刘敏', account: 'liumin', orgId: 'OC01', readonly: false,
    menus: ['/workbench', '/task/board', '/task/approval', '/task/review', '/cockpit', '/analysis/board', '/data/ledger', '/analysis/report', '/analysis/target', '/knowledge', '/carbon/overview', '/carbon/setup', '/carbon/accounting', '/carbon/reduction', '/sys/message', '/task/filling', '/carbon/filling', ...D] },
  { key: 'farm', name: '牧场填报人', user: '张建国', account: 'zhangjg', orgId: 'MD-F001', readonly: false,
    menus: ['/workbench', '/task/fill', '/cockpit', '/analysis/board', '/data/ledger', '/analysis/target', '/knowledge', '/carbon/setup', '/carbon/accounting', '/carbon/reduction', '/sys/message', '/task/filling', '/carbon/filling', ...D] },
  { key: 'assure', name: '第三方鉴证（只读）', user: '陈审', account: 'assure01', orgId: 'G', readonly: true,
    menus: ['/workbench', '/cockpit', '/data/ledger', '/carbon/overview', '/carbon/setup', '/carbon/accounting', '/carbon/report', '/indicator/library', '/report/list', '/report/editor', '/knowledge', '/sys/message', ...D] }
]
roleList.forEach(r => r.org = r.key === 'assure' ? '外部协同方（授权：集团 2025 年度）' : orgName(r.orgId))
const saved = typeof localStorage !== 'undefined' && localStorage.getItem('md-esg-role')
export const store = reactive({ role: roleList.find(r => r.key === saved) || roleList[0], lang: 'zh', collapsed: false })
// 会话：关闭浏览器即失效
const SS = 'md-esg-session'
export const isAuthed = () => typeof sessionStorage !== 'undefined' && !!sessionStorage.getItem(SS)
export const PASSWORD = 'Esg@2025'
export function signIn(key) { setRole(key); sessionStorage.setItem(SS, key) }
export function signOut() { sessionStorage.removeItem(SS) }
export function setRole(key) { store.role = roleList.find(r => r.key === key) || roleList[0]; localStorage.setItem('md-esg-role', store.role.key) }
export function can(path, role = store.role) {
  if (role.menus === '*') return !(role.deny || []).some(m => path === m || path.startsWith(m + '/'))
  return role.menus.some(m => path === m || path.startsWith(m + '/'))
}
export const scopeOrg = () => store.role.orgId
export const inScope = farmId => farmsOf(store.role.orgId).some(f => f.id === farmId)
export const scopeFarms = () => farmsOf(store.role.orgId)
// 跨角色流转：牧场提交后（本机 localStorage）运营中心可在“我的审批”看到
export const submittedKey = (taskId, farmId) => `md-esg-submitted-${taskId}-${farmId}`
export const isSubmitted = (taskId, farmId) => !!localStorage.getItem(submittedKey(taskId, farmId))
// 审批决定（本机持久化）：{ 单号: { status, node, by, at } }
export const decisions = () => JSON.parse(localStorage.getItem('md-esg-decisions') || '{}')
export function decide(id, d) { const all = decisions(); all[id] = d; localStorage.setItem('md-esg-decisions', JSON.stringify(all)) }
export const liveId = taskId => taskId.startsWith('C') ? 'A-4201' : 'A-4200'
export const statusOf = farmId => {
  const s = farmStatus.find(x => x.farmId === farmId)
  if (s.idx === 0 && ['T2025-12', 'C2025-12'].every(t => isSubmitted(t, farmId))) {
    const d = decisions(), st = ['T2025-12', 'C2025-12'].map(t => d[liveId(t)] || {})
    const idx = st.every(x => x.node === '集团复核' && x.status === '已通过') ? 3 : st.every(x => x.status === '已通过') ? 2 : 1
    return { ...s, idx, node: ['牧场填报', '运营中心审核', '集团复核', '已锁定'][idx], progress: 100, submitted: JSON.parse(localStorage.getItem(submittedKey('T2025-12', farmId))).at }
  }
  return s
}
