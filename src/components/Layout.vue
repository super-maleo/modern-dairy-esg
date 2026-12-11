<template>
  <el-container class="layout">
    <el-aside :width="store.collapsed ? '64px' : '220px'" class="aside">
      <div class="logo-box"><Logo :mini="store.collapsed" /></div>
      <el-scrollbar class="menu-scroll">
        <el-menu :default-active="route.path" router :collapse="store.collapsed" :collapse-transition="false" class="side-menu" unique-opened :default-openeds="openeds">
          <template v-for="m in visibleMenus" :key="m.title">
            <el-sub-menu v-if="m.children" :index="m.title">
              <template #title><el-icon><component :is="m.icon" /></el-icon><span>{{ m.title }}</span></template>
              <el-menu-item v-for="c in m.children" :key="c.path" :index="c.path">{{ c.title }}</el-menu-item>
            </el-sub-menu>
            <el-menu-item v-else :index="m.path"><el-icon><component :is="m.icon" /></el-icon><template #title>{{ m.title }}</template></el-menu-item>
          </template>
        </el-menu>
      </el-scrollbar>
    </el-aside>
    <el-container>
      <el-header class="header">
        <el-icon class="fold" @click="store.collapsed = !store.collapsed"><Fold v-if="!store.collapsed" /><Expand v-else /></el-icon>
        <span class="sys-title">现代牧业ESG管理系统</span>
        <el-breadcrumb separator="/" class="crumb">
          <el-breadcrumb-item v-if="route.meta.parent">{{ route.meta.parent }}</el-breadcrumb-item>
          <el-breadcrumb-item>{{ route.meta.title }}</el-breadcrumb-item>
        </el-breadcrumb>
        <div class="sp"></div>
        <el-select v-model="store.lang" size="small" class="lang">
          <el-option label="简体中文" value="zh" /><el-option label="English" value="en" />
        </el-select>
        <span class="org">当前组织：<b>{{ store.role.org }}</b></span>
        <el-dropdown trigger="click" @command="switchRole">
          <span class="role-switch"><el-icon><Switch /></el-icon> {{ store.role.name }}</span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item disabled>切换账号</el-dropdown-item>
              <el-dropdown-item v-for="r in roleList" :key="r.key" :command="r" :class="{ cur: r.key === store.role.key }">{{ r.name }}（{{ r.user }}）· {{ r.org }}</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-badge :value="unreadN" :hidden="!unreadN" class="bell"><el-icon size="18" @click="$router.push('/sys/message')"><Bell /></el-icon></el-badge>
        <span class="welcome">欢迎您，{{ store.role.user }}</span>
        <el-dropdown @command="c => c === 'out' && logout()">
          <el-avatar :size="32" class="avatar">{{ store.role.user.slice(0, 1) }}</el-avatar>
          <template #dropdown><el-dropdown-menu><el-dropdown-item command="out">退出登录</el-dropdown-item></el-dropdown-menu></template>
        </el-dropdown>
      </el-header>
      <el-main class="main">
        <router-view :key="route.fullPath + store.role.key" />
      </el-main>
      <el-drawer v-model="trace.show" title="数据溯源" size="760px" destroy-on-close><TracePanel v-if="trace.show" :code="trace.code" :org="trace.org" :year="trace.year" :month="trace.month" /></el-drawer>
    </el-container>
  </el-container>
</template>
<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import Logo from './Logo.vue'
import TracePanel from './TracePanel.vue'
import { trace } from '../trace'
import { menus } from '../router'
import { store, roleList, signIn, signOut, can } from '../store'
import { unread } from '../msgs'
const route = useRoute(), router = useRouter()
const unreadN = computed(() => (route.fullPath, store.role.key, unread()))
const visibleMenus = computed(() => menus.map(m => m.children ? { ...m, children: m.children.filter(c => can(c.path)) } : m).filter(m => m.children ? m.children.length : can(m.path)))
const openeds = menus.filter(m => m.children && m.children.some(c => route.path.startsWith(c.path.split('/').slice(0, 2).join('/')))).map(m => m.title)
function logout() { signOut(); router.replace('/login') }
function switchRole(r) { signIn(r.key); ElMessage.success(`已切换为「${r.name}」，数据范围：${r.org}`); if (!can(route.path)) router.push('/workbench') }
</script>
<style scoped>
.layout{height:100vh}
.aside{background:var(--c-white);border-right:1px solid var(--c-line);display:flex;flex-direction:column}
.logo-box{height:76px;display:flex;align-items:center;padding:0 18px;flex:none}
.menu-scroll{flex:1}
.side-menu{border-right:none}
.side-menu :deep(.el-menu-item),.side-menu :deep(.el-sub-menu__title){height:48px;line-height:48px;color:var(--md-text)}
.side-menu :deep(.el-menu-item.is-active){background:var(--c-f8fbf7);color:var(--md-green-d);font-weight:700;border-left:7px solid var(--md-green)}
.side-menu :deep(.el-sub-menu .el-menu-item){padding-left:46px !important;min-width:0}
.side-menu :deep(.el-sub-menu .el-menu-item.is-active){padding-left:39px !important}
.header{height:64px;background:var(--c-white);display:flex;align-items:center;gap:14px;border-bottom:1px solid var(--c-line);padding:0 18px}
.fold{font-size:18px;cursor:pointer;color:var(--c-text-2)}
.sys-title{font-size:20px;font-weight:700;color:var(--c-ink);letter-spacing:.5px}
.crumb{margin-left:4px}
.sp{flex:1}
.lang{width:110px}
.lang :deep(.el-select__wrapper){box-shadow:0 0 0 1px var(--md-green) inset;color:var(--md-act)}
.org{font-size:13px;color:var(--md-text)}
.role-switch{cursor:pointer;font-size:13px;color:var(--md-green-d);background:var(--c-f0f9ec);border:1px solid var(--c-d9efd4);padding:4px 10px;border-radius:14px;display:flex;align-items:center;gap:4px}
.bell{cursor:pointer;margin-top:4px}
.welcome{font-size:13px;color:var(--c-text-2)}
.avatar{background:var(--c-cfe9c7);color:var(--md-green-d);cursor:pointer}
.main{background:var(--md-bg);padding:0}
.page-ro{margin:12px 12px 0}
:deep(.cur){color:var(--md-act);font-weight:700}
</style>
