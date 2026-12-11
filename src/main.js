import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import * as Icons from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import './styles.css'
const app = createApp(App)
for (const [k, c] of Object.entries(Icons)) app.component(k, c)
import { openTrace } from './trace'
app.config.globalProperties.$trace = openTrace
app.use(ElementPlus, { locale: zhCn }).use(router).mount('#app')
window.addEventListener('unhandledrejection', e => { if (e.reason === 'cancel' || e.reason === 'close') e.preventDefault() })
// 退出后浏览器后退：页面从缓存恢复时重新校验登录态
window.addEventListener('pageshow', e => { if (e.persisted && !sessionStorage.getItem('md-esg-session')) location.reload() })
