<template>
  <el-dialog :model-value="modelValue" @update:model-value="v => emit('update:modelValue', v)" :title="title" :width="width" destroy-on-close append-to-body>
    <el-form ref="fm" :model="m" label-width="110px" :disabled="readonly">
      <el-row :gutter="12">
        <el-col v-for="f in shown" :key="f.k" :span="f.span || (f.type === 'textarea' || f.full ? 24 : 12)">
          <el-form-item :label="f.label" :prop="f.k" :rules="f.required ? [{ required: true, message: '请填写' + f.label, trigger: ['blur', 'change'] }] : []">
            <el-select v-if="f.type === 'select'" v-model="m[f.k]" :multiple="f.multiple" filterable :allow-create="f.create" style="width:100%" :placeholder="'请选择' + f.label">
              <el-option v-for="o in opts(f)" :key="o.value ?? o" :label="o.label ?? o" :value="o.value ?? o" />
            </el-select>
            <el-input-number v-else-if="f.type === 'number'" v-model="m[f.k]" :min="f.min ?? 0" :precision="f.prec ?? 0" :step="f.step || 1" controls-position="right" style="width:100%" />
            <el-date-picker v-else-if="f.type === 'date'" v-model="m[f.k]" type="date" value-format="YYYY-MM-DD" style="width:100%" />
            <el-date-picker v-else-if="f.type === 'month'" v-model="m[f.k]" type="month" value-format="YYYY-MM" style="width:100%" />
            <el-radio-group v-else-if="f.type === 'radio'" v-model="m[f.k]"><el-radio v-for="o in opts(f)" :key="o.value ?? o" :value="o.value ?? o">{{ o.label ?? o }}</el-radio></el-radio-group>
            <el-switch v-else-if="f.type === 'switch'" v-model="m[f.k]" />
            <div v-else-if="f.type === 'file'" class="fu">
              <el-upload :auto-upload="false" :show-file-list="false" multiple :on-change="u => addFile(f.k, u)"><el-button icon="Upload">选择文件</el-button></el-upload>
              <el-tag v-for="(x, i) in (m[f.k] || [])" :key="x + i" closable @close="m[f.k].splice(i, 1)" style="margin:4px 4px 0 0">{{ x }}</el-tag>
              <div class="muted" v-if="f.tip">{{ f.tip }}</div>
            </div>
            <el-input v-else v-model="m[f.k]" :type="f.type === 'textarea' ? 'textarea' : 'text'" :rows="f.rows || 3" :placeholder="f.ph || ('请输入' + f.label)" />
            <div class="muted hint" v-if="f.hint && f.type !== 'file'">{{ typeof f.hint === 'function' ? f.hint(m) : f.hint }}</div>
          </el-form-item>
        </el-col>
      </el-row>
      <slot :m="m" />
    </el-form>
    <template #footer><el-button @click="emit('update:modelValue', false)">{{ readonly ? '关闭' : '取消' }}</el-button><el-button v-if="!readonly" type="primary" @click="ok">{{ okText }}</el-button></template>
  </el-dialog>
</template>
<script setup>
import { ref, reactive, watch, computed } from 'vue'
const props = defineProps({ modelValue: Boolean, title: String, fields: Array, data: Object, width: { type: String, default: '720px' }, okText: { type: String, default: '保存' }, readonly: Boolean })
const emit = defineEmits(['update:modelValue', 'save'])
const fm = ref(), m = reactive({})
watch(() => props.modelValue, v => { if (v) { Object.keys(m).forEach(k => delete m[k]); Object.assign(m, JSON.parse(JSON.stringify(props.data || {}))); props.fields.forEach(f => { if (m[f.k] === undefined) m[f.k] = f.def !== undefined ? f.def : f.type === 'file' || f.multiple ? [] : f.type === 'number' ? 0 : '' }) } }, { immediate: true })
const shown = computed(() => props.fields.filter(f => !f.when || f.when(m)))
const opts = f => typeof f.options === 'function' ? f.options(m) : f.options || []
const addFile = (k, u) => { (m[k] = m[k] || []).push(u.name) }
async function ok() { await fm.value.validate(); emit('save', JSON.parse(JSON.stringify(m))); emit('update:modelValue', false) }
</script>
<style scoped>.hint{font-size:12px;line-height:1.5;margin-top:2px}.fu{width:100%}</style>
