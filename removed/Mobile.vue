<template>
  <div class="page">
    <div class="card"><div class="card-title"><h3>钉钉移动端（H5）<small>待办审批 · 移动填报 · 现场拍照取证 · 消息推送 · 离线暂存断网续填，与 PC 端双向同步</small></h3></div>
      <div class="phones">
        <div class="ph"><div class="scr">
          <div class="dt-h">工作台 · 现代牧业ESG</div>
          <div class="m-card hi"><div>待办 <b>3</b></div><div>待审批 <b>2</b></div><div>预警 <b>1</b></div></div>
          <div class="m-t">我的待办</div>
          <div class="m-i" v-for="t in todos.slice(0, 4)" :key="t.title" @click="tab = t.type === 'approve' ? 2 : 1"><span>{{ t.title }}</span><small>{{ t.due }}</small></div>
          <div class="m-msg"><el-icon><ChatDotRound /></el-icon> 钉钉工作通知：您有 1 条数据被退回，请及时整改</div>
        </div><div class="cap">① 钉钉工作台 · 待办</div></div>
        <div class="ph"><div class="scr">
          <div class="dt-h"><el-icon><ArrowLeft /></el-icon> 12月月度填报 · 和林牧场</div>
          <div class="m-f" v-for="r in rows" :key="r.code"><div class="lb">{{ r.name }}<small>{{ r.unit }}</small></div><el-input v-model="r.v" size="small" /><div class="muted">上期 {{ r.last }} · {{ r.auto ? '已从' + r.auto + '取数' : '手工填报' }}</div></div>
          <div class="cam" @click="shot = true"><el-icon size="22"><Camera /></el-icon><span>拍照上传凭证（电表/出库单）</span></div>
          <div v-if="shot" class="shot">📷 IMG_20260102_0947.jpg 已上传 · 水印 GPS 已校验</div>
          <div class="off"><el-icon><Connection /></el-icon> 当前离线，已暂存 3 项，联网后自动同步并校验</div>
          <el-button type="primary" style="width:100%;margin-top:8px">提交</el-button>
        </div><div class="cap">② 移动填报 + 拍照取证</div></div>
        <div class="ph"><div class="scr">
          <div class="dt-h"><el-icon><ArrowLeft /></el-icon> 审批 · 塞北牧场 11月碳数据</div>
          <div class="m-flow"><span class="d">牧场填报</span>→<span class="c">运营中心审核</span>→<span>集团复核</span></div>
          <div class="m-i"><span>外购电力 2,214 MWh</span><small class="tag-up">+9.1%</small></div>
          <div class="m-i"><span>说明：新增挤奶厅投运</span><small>📎 2</small></div>
          <div class="m-i"><span>柴油 26.8 吨</span><small>正常</small></div>
          <div class="m-i"><span>肠道甲烷（核算）9,860 tCO₂e</span><small>正常</small></div>
          <el-input type="textarea" :rows="2" placeholder="审批意见" style="margin:10px 0" />
          <div class="flex"><el-button type="primary" style="flex:1" @click="ElMessage.success('已同意，结果同步至 PC 端与 OA 统一待办')">同意</el-button><el-button type="danger" plain style="flex:1">退回</el-button></div>
        </div><div class="cap">③ 移动审批</div></div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { todos, fillRows } from '../mock'
const tab = ref(0), shot = ref(false)
const rows = reactive(fillRows().slice(1, 5).map(r => ({ ...r, v: r.autoVal ?? '' })))
</script>
<style scoped>
.phones{display:flex;gap:40px;justify-content:center;padding:10px 0 20px;flex-wrap:wrap}
.ph{width:300px}
.scr{height:600px;border:10px solid #1d2129;border-radius:36px;background:#f5f6f8;overflow:auto;padding:0 0 14px;position:relative}
.cap{text-align:center;margin-top:10px;font-weight:700;color:#2f7d1c}
.dt-h{background:#3296fa;color:#fff;padding:26px 14px 12px;font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px;position:sticky;top:0;z-index:2}
.m-card{margin:12px;background:#fff;border-radius:10px;padding:14px;display:flex;justify-content:space-around;text-align:center;font-size:12px;color:#606266}
.m-card b{display:block;font-size:22px;color:#43b02a}
.m-t{padding:4px 14px;font-weight:700;font-size:13px}
.m-i{margin:8px 12px;background:#fff;border-radius:8px;padding:10px 12px;font-size:12px;display:flex;justify-content:space-between;gap:6px;cursor:pointer}
.m-i small{color:#e6a23c;flex:none}
.m-msg{margin:12px;background:#ecf5ff;color:#2f7fd8;border-radius:8px;padding:10px;font-size:12px;display:flex;gap:6px}
.m-f{margin:8px 12px;background:#fff;border-radius:8px;padding:10px 12px;font-size:12px}
.lb{font-weight:600;margin-bottom:6px;display:flex;justify-content:space-between}
.cam{margin:10px 12px;border:1px dashed #43b02a;color:#2f7d1c;border-radius:8px;padding:14px;display:flex;align-items:center;gap:8px;justify-content:center;font-size:13px;cursor:pointer;background:#f8fbf7}
.shot{margin:0 12px;font-size:12px;color:#2f7d1c}
.off{margin:10px 12px;font-size:12px;color:#ad6800;background:#fff7e6;padding:8px;border-radius:6px;display:flex;gap:4px}
.scr .el-button{margin:0 12px;width:calc(100% - 24px) !important}
.scr .flex{padding:0 12px}.scr .flex .el-button{margin:0;width:auto !important}
.m-flow{margin:12px;font-size:12px;display:flex;gap:6px;align-items:center;color:#909399}.m-flow span{padding:3px 8px;border-radius:10px;background:#eee}.m-flow .d{background:#d9efd4;color:#2f7d1c}.m-flow .c{background:#3296fa;color:#fff}
.scr :deep(.el-textarea){margin:10px 12px !important;width:calc(100% - 24px)}
</style>
