import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import Layout from './components/Layout.vue'
import { can, isAuthed } from './store'
const v = n => () => import(`./views/${n}.vue`)
export const menus = [
  { path: '/workbench', title: '工作台', icon: 'HomeFilled', comp: 'Workbench' },
  { title: '数据填报', icon: 'EditPen', children: [
    { path: '/task/board', title: '任务看板', comp: 'TaskBoard' },
    { path: '/task/manage', title: '任务管理', comp: 'TaskManage' },
    { path: '/task/fill', title: '我的填报任务', comp: 'TaskFillList' },
    { path: '/task/approval', title: '我的审批任务', comp: 'TaskApproval' },
    { path: '/task/review', title: '填报回顾与审批效率', comp: 'TaskReview' } ] },
  { title: '数据分析', icon: 'TrendCharts', children: [
    { path: '/cockpit', title: 'ESG驾驶舱', comp: 'Cockpit' },
    { path: '/analysis/board', title: '数据看板', comp: 'DataBoard' },
    { path: '/data/ledger', title: '数据报表', comp: 'Ledger' },
    { path: '/analysis/report', title: '数据分析', comp: 'CustomReport' } ] },
  { path: '/analysis/target', title: '目标管理', icon: 'Aim', comp: 'Targets' },
  { path: '/knowledge', title: 'ESG知识库', icon: 'Collection', comp: 'Knowledge' },
  { title: '数据管理', icon: 'Files', children: [
    { path: '/materiality/issues', title: '议题管理', comp: 'Issues' },
    { path: '/indicator/library', title: '指标管理', comp: 'IndicatorLib' },
    { path: '/data/templates', title: '模板管理', comp: 'Templates' },
    { path: '/data/rules', title: '验证规则', comp: 'Rules' } ] },
  { title: '碳管理', icon: 'Cloudy', children: [
    { path: '/carbon/overview', title: '碳盘查总览', comp: 'CarbonOverview' },
    { path: '/carbon/setup', title: '盘查准备（边界与排放源）', comp: 'CarbonSetup' },
    { path: '/carbon/accounting', title: '活动数据与核算', comp: 'CarbonAccounting' },
    { path: '/carbon/reduction', title: '减排目标与项目', comp: 'Reduction' },
    { path: '/carbon/report', title: '碳盘查报告', comp: 'CarbonReport' },
    { path: '/carbon/assets', title: '碳资产台账', comp: 'CarbonAssets' } ] },
  { title: '报告管理', icon: 'Document', children: [
    { path: '/report/template', title: '报告模板', comp: 'ReportTemplate' },
    { path: '/report/list', title: 'ESG报告', comp: 'ReportList' } ] },
  { title: '流程管理', icon: 'Share', children: [
    { path: '/sys/flow', title: '流程设计', comp: 'SysFlow' } ] },
  { title: '系统配置', icon: 'Setting', children: [
    { path: '/sys/org', title: '组织架构', comp: 'SysOrg' },
    { path: '/sys/role', title: '角色管理', comp: 'SysRole' },
    { path: '/integration', title: '集成配置', comp: 'Integration' },
    { path: '/sys/message', title: '消息中心', comp: 'SysMessage' },
    { path: '/sys/audit', title: '操作日志', comp: 'SysAudit' } ] }
]
const flat = []
menus.forEach(m => m.children ? m.children.forEach(c => flat.push({ ...c, parent: m.title })) : flat.push(m))
const children = flat.map(m => ({ path: m.path.slice(1), component: v(m.comp), meta: { title: m.title, parent: m.parent } }))
children.push({ path: 'task/filling/:id', component: v('TaskFilling'), meta: { title: '任务填报', parent: '数据填报' } })
children.push({ path: 'carbon/filling/:id', component: v('CarbonFilling'), meta: { title: '组织碳活动数据填报', parent: '数据填报' } })
children.push({ path: 'report/editor', component: v('ReportEditor'), meta: { title: '报告编撰', parent: '报告管理' } })
children.push({ path: '403', component: v('Forbidden'), meta: { title: '无权限' } })
children.push({ path: ':pathMatch(.*)*', component: v('NotFound'), meta: { title: '页面不存在' } })
children.splice(children.length - 1, 0, { path: 'data/lineage/:code', component: v('Lineage'), meta: { title: '数据血缘与证据', parent: '数据分析' } })
const router = createRouter({
  history: import.meta.env.VITE_SITE ? createWebHistory(import.meta.env.BASE_URL) : createWebHashHistory(),
  routes: [
    { path: '/login', component: v('Login') },
    { path: '/', component: Layout, redirect: '/workbench', children }
  ],
  scrollBehavior: () => ({ top: 0 })
})
router.beforeEach(to => {
  if (to.path === '/login') return true
  if (!isAuthed()) return { path: '/login', query: to.fullPath === '/' || to.fullPath === '/workbench' ? {} : { redirect: to.fullPath } }
  if (to.path === '/403' || to.path === '/' || to.meta.title === '页面不存在') return true
  if (!can(to.path)) return { path: '/403', query: { from: to.path } }
})
router.afterEach(to => { document.title = (to.path === '/login' ? '登录' : to.meta.title || '现代牧业ESG管理系统') + ' - 现代牧业ESG管理系统' })
export default router
