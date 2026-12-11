<template>
  <div class="login">
    <svg class="hills" aria-hidden="true" viewBox="0 0 1440 400" preserveAspectRatio="none">
      <path d="M0 260 C 240 180, 480 300, 760 230 S 1200 170, 1440 240 L1440 400 L0 400Z" style="fill:var(--c-cfe9c7)"/>
      <path d="M0 310 C 300 250, 560 350, 860 300 S 1240 260, 1440 300 L1440 400 L0 400Z" style="fill:var(--c-9fd58f)"/>
      <path d="M0 350 C 360 320, 700 390, 1020 350 S 1300 330, 1440 350 L1440 400 L0 400Z" style="fill:var(--c-6cbf55)"/>
    </svg>
    <div class="slogan"><h1>现代牧业 ESG 管理系统</h1></div>
    <div class="box">
      <div class="lg"><Logo /></div>
      <el-form @submit.prevent="login">
        <el-input v-model="acc" size="large" prefix-icon="User" placeholder="请输入账号" autocomplete="username" name="username" />
        <el-input v-model="pwd" size="large" type="password" show-password prefix-icon="Lock" placeholder="请输入密码" autocomplete="current-password" name="password" style="margin-top:16px" @keyup.enter="login" />
        <div v-if="err" class="err">{{ err }}</div>
        <el-button type="primary" size="large" class="btn" native-type="submit" :loading="busy">登 录</el-button>
      </el-form>
      <div class="sso">
        <span class="link" @click="sso('统一身份认证（SSO）')"><el-icon><Key /></el-icon> 统一身份认证（SSO）</span>
        <span class="link" @click="sso('钉钉扫码登录')"><el-icon><Iphone /></el-icon> 钉钉扫码登录</span>
        <span class="link" @click="resetDemo"><el-icon><RefreshLeft /></el-icon> 清除本地缓存</span>
      </div>
      
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import Logo from '../components/Logo.vue'
import { roleList, signIn, store, PASSWORD, signOut } from '../store'
signOut()
const acc = ref(''), pwd = ref(''), err = ref(''), busy = ref(false), router = useRouter(), route = useRoute()
function resetDemo() { Object.keys(localStorage).filter(k => k.startsWith('md-esg-') && k !== 'md-esg-role').forEach(k => localStorage.removeItem(k)); ElMessage.success('本地缓存已清除'); setTimeout(() => location.reload(), 600) }
function login() {
  err.value = ''
  if (!acc.value.trim() || !pwd.value) { err.value = '请输入账号和密码'; return }
  const r = roleList.find(x => x.account === acc.value.trim())
  if (!r || pwd.value !== PASSWORD) { err.value = '账号或密码错误'; return }
  busy.value = true
  setTimeout(() => { signIn(r.key); busy.value = false; const to = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/workbench'; router.replace(to) }, 300)
}
function sso(n) { ElMessage.info(`${n}需在集团内网环境使用，请使用账号密码登录`) }
</script>
<style scoped>
.login{height:100vh;background:linear-gradient(180deg,var(--c-eaf6ff) 0%,var(--c-f6fbf3) 60%);position:relative;overflow:hidden;display:flex;align-items:center;justify-content:flex-end;padding-right:12vw}
.hills{position:absolute;left:0;bottom:0;width:100%;height:42vh}
.slogan{position:absolute;left:10vw;top:28vh}
.slogan h1{font-size:40px;color:var(--c-1f6f2c);margin:0 0 14px;letter-spacing:3px}
.slogan p{font-size:18px;color:var(--md-blue);letter-spacing:4px;margin:0}
.box{position:relative;width:440px;background:var(--c-white);border-radius:8px;padding:36px 40px 24px;box-shadow:0 10px 40px var(--c-a-31-111-44-15)}
.lg{display:flex;justify-content:center;margin-bottom:28px}
.btn{width:100%;margin-top:28px;height:46px;font-size:18px;letter-spacing:8px;border-radius:24px;background:var(--c-4a6b35);border-color:var(--c-4a6b35);box-shadow:0 6px 14px var(--c-a-74-107-53-35)}
.sso{display:flex;justify-content:space-between;margin-top:18px;font-size:13px}
.sso .link{display:flex;align-items:center;gap:4px}
.tip{margin-top:14px;text-align:center}
.err{color:var(--md-err-t);font-size:13px;margin-top:10px}
</style>
