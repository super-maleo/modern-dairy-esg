import { indicators, fmt } from './mock'
// 报告模板、报告实例与章节内容（报告编制模块共用）
const C = (no, title, lv, o = {}) => ({ id: 'c' + no.replace(/\D/g, '_'), no, title, lv, topic: o.topic || '-', dept: o.dept || '集团ESG部', owner: o.owner || '周婷', map: o.map || '-', inds: o.inds || [], guide: o.guide || '', mats: o.mats || [] })
export const esgChapters = [
  C('一', '报告说明', 1), C('1.1', '报告范围与周期', 2, { map: 'HKEX 汇报原则', guide: '报告期 2025-01-01 至 2025-12-31；组织范围与上年变化；数据来源与口径。' }),
  C('1.2', '编制依据与汇报原则', 2, { map: 'HKEX 附录C2 / GRI', guide: '港交所《环境、社会及管治报告守则》、GRI 标准；重要性、量化、平衡、一致性原则的应用。' }),
  C('1.3', '总裁致辞', 2, { dept: '董事会办公室', owner: '王磊', topic: 'ESG治理', map: 'HKEX 管治架构', guide: '总裁对年度可持续发展进展、FRESH 战略执行与未来承诺的概述。' }),
  C('二', '构建责任管理', 1, { owner: '王磊' }), C('2.1', '可持续发展管理', 2, { owner: '王磊', topic: 'ESG治理', map: 'HKEX 管治架构 / GRI 2-9', inds: ['G-INV-001'], guide: '董事会可持续发展委员会、可持续发展执行委员会、工作小组三级架构；FRESH 战略与 ESG 绩效挂钩薪酬。', mats: ['行业标杆：ESG治理架构与董事会监督'] }),
  C('2.2', '利益相关方沟通与实质性议题', 2, { owner: '王磊', topic: 'ESG治理', map: 'HKEX 汇报原则 / GRI 3', guide: '利益相关方沟通渠道；实质性议题识别流程与议题矩阵。' }),
  C('2.3', '合规与风控', 2, { dept: '法务合规部', owner: '王磊', topic: '合规与风控', map: 'GRI 2-27', guide: '全面风险管理体系、ISO 37301 合规管理体系认证。' }),
  C('2.4', '商业道德', 2, { dept: '法务合规部', owner: '王磊', topic: '商业道德', map: 'HKEX B7 / GRI 205', inds: ['G-ACB-001'], guide: '反贪污、反商业贿赂、ISO 37001 认证；商业道德培训场次与时长；举报与调查。' }),
  C('三', '追求卓越品质', 1, { dept: '质量部', owner: '陈刚' }), C('3.1', '品质领先', 2, { dept: '质量部', owner: '陈刚', topic: '卓越品质', map: 'HKEX B6 / GRI 416', inds: ['S-ANI-003', 'S-ANI-001', 'S-QUA-002'], guide: '生鲜乳菌落总数、体细胞数等关键品质指标；质量管理体系认证；原奶到厂合格率。' }),
  C('3.2', '育好种、养好牛', 2, { dept: '牧业技术部', owner: '陈刚', topic: '动物福利', map: 'GRI 13.11', inds: ['S-ANI-002', 'S-ANI-007', 'S-ANI-008', 'S-ANI-009'], guide: '“五大自由”原则；抗生素使用率、跛行率、乳房炎发病率；动物福利认证牧场。', mats: ['奶牛福利评估体系建设'] }),
  C('3.3', '营养健康', 2, { dept: '质量部', owner: '陈刚', topic: '营养健康', map: 'HKEX B6' }),
  C('四', '践行绿色运营', 1, { owner: '李娜' }), C('4.1', '应对气候变化', 2, { topic: '双碳行动', map: 'HKEX 第 19-23 条 / ISSB S2', inds: ['E-QUA-001'], guide: '气候管治、气候风险与机遇识别、情景分析、财务影响。' }),
  C('4.2', '温室气体排放', 2, { topic: '双碳行动', map: 'HKEX A1.2 / GRI 305-1~4 / ISSB S2', inds: ['E-GHG-006', 'E-GHG-001', 'E-GHG-002', 'E-GHG-003', 'E-GHG-005', 'E-GHG-007'], guide: '披露范围一、二、三排放量与强度，说明组织边界（运营控制权法）、因子来源（IPCC 2019、CPCD、电网因子 v2025）与 GWP（AR6）。范围二注明基于位置法；强度口径为范围一、二。', mats: ['牧场粪污沼气发电与有机肥还田', '饲料添加剂降低肠道甲烷试点'] }),
  C('4.3', '能源与资源管理', 2, { owner: '李娜', topic: '可持续运营', map: 'HKEX A2.1-A2.2 / GRI 302, 303', inds: ['E-ENE-005', 'E-ENE-001', 'E-ENE-002', 'E-ENE-003', 'E-WAT-001', 'E-WAT-002'], mats: ['牧场屋顶分布式光伏'] }),
  C('4.4', '排放物与废弃物管理', 2, { owner: '李娜', topic: '可持续运营', map: 'HKEX A1.1, A1.3-A1.6 / GRI 306', inds: ['E-POL-001', 'E-WST-004'] }),
  C('4.5', '循环农牧业', 2, { owner: '李娜', topic: '循环农牧业', map: 'HKEX A1.4 / GRI 13.8', inds: ['E-WST-001', 'E-BIO-001', 'E-BIO-002'], mats: ['牧场粪污沼气发电与有机肥还田'] }),
  C('4.6', '生物多样性保护', 2, { owner: '李娜', topic: '生物多样性', map: 'GRI 101 / TNFD', inds: ['E-QUA-002'] }),
  C('五', '保障员工福祉', 1, { dept: '人力资源部', owner: '赵敏' }), C('5.1', '人才吸引与保留', 2, { dept: '人力资源部', owner: '赵敏', topic: '员工福祉', map: 'HKEX B1 / GRI 401, 405', inds: ['S-EMP-001', 'S-EMP-002'] }),
  C('5.2', '人才发展与晋升', 2, { dept: '人力资源部', owner: '赵敏', topic: '员工福祉', map: 'HKEX B3 / GRI 404', inds: ['S-TRN-001', 'S-TRN-002'] }),
  C('5.3', '安全与健康', 2, { dept: '安全生产部', owner: '赵敏', topic: '员工福祉', map: 'HKEX B2 / GRI 403', inds: ['S-SAF-002', 'S-SAF-001'] }),
  C('六', '携手社会共进', 1, { dept: '公共事务部', owner: '赵敏' }), C('6.1', '可持续采购', 2, { dept: '采购部', owner: '赵敏', topic: '可持续采购', map: 'HKEX B5 / GRI 308', inds: ['S-SUP-001'], mats: ['供应商ESG准入与饲草可持续采购'] }),
  C('6.2', '社区发展与乡村振兴', 2, { dept: '公共事务部', owner: '赵敏', topic: '乡村振兴', map: 'HKEX B8 / GRI 413', inds: ['S-CAS-001'], mats: ['奶农合作与乡村振兴'] }),
  C('七', '附录', 1), C('7.1', '关键绩效表', 2, { map: 'HKEX 量化原则', inds: ['E-GHG-006', 'E-GHG-005', 'E-ENE-005', 'E-WAT-001', 'S-EMP-001', 'S-SAF-002'] }), C('7.2', '港交所 ESG 指引索引', 2, { map: 'HKEX 附录C2' })
]
const ghgChapters = [C('一', '温室气体盘查报告', 1), ...['报告摘要', '组织边界与运营边界', '量化方法与排放因子', '排放结果', '基准年与目标', '数据质量与核查'].map((t, i) => C('1.' + (i + 1), t, 2, { map: 'ISO 14064-1 第 9 章', inds: i === 3 ? ['E-GHG-001', 'E-GHG-002', 'E-GHG-003'] : i === 0 ? ['E-GHG-006', 'E-GHG-005'] : [] }))]
export const templateSeed = [
  { id: 'TPL-01', name: '2025 年 ESG 报告模板（中英双语）', lang: '中 / 英', fw: '港交所ESG守则 · GRI · ISSB S2', chapters: esgChapters, status: '启用', updated: '2025-12-12 10:20', from: '基于 2024 年报告导入后调整' },
  { id: 'TPL-02', name: '温室气体盘查报告模板（ISO 14064-1）', lang: '中文', fw: 'ISO 14064-1', chapters: ghgChapters, status: '启用', updated: '2025-12-20 15:02', from: '系统内置' },
  { id: 'TPL-00', name: '2024 年 ESG 报告模板（历史）', lang: '中 / 英', fw: '港交所ESG守则 · GRI', chapters: esgChapters.filter(c => !['4.1', '3.2'].includes(c.no)), status: '停用', updated: '2025-02-08 09:11', from: '历史报告导入' }
]
export const reportSeed = [
  { id: 'R-2025-ESG', name: '现代牧业 2025 年环境、社会及管治报告', tpl: 'TPL-01', year: 2025, lang: '中 / 英', status: '编制中', node: '章节撰写', creator: '周婷', created: '2025-12-15 09:30', issued: true, link: '/report/editor?id=R-2025-ESG' },
  { id: 'R-2025-GHG', name: '2025 年度温室气体盘查报告', tpl: 'TPL-02', year: 2025, lang: '中文', status: '编制中', node: '数据冻结', creator: '周婷', created: '2026-01-05 10:12', issued: true, link: '/carbon/report' },
  { id: 'R-2025-CDP', name: 'CDP 气候变化问卷 2025', tpl: 'TPL-02', year: 2025, lang: '英文', status: '编制中', node: '取数', creator: '周婷', created: '2026-01-06 14:00', issued: false },
  { id: 'R-2024-ESG', name: '现代牧业 2024 年环境、社会及管治报告', tpl: 'TPL-00', year: 2024, lang: '中 / 英', status: '已定稿', node: '已归档', creator: '周婷', created: '2025-01-10 09:00', issued: true }
]
// 章节状态：未分配 / 待编撰 / 编撰中 / 待审核 / 已完成
export const chapterStateSeed = { 'R-2025-ESG': { c1_1: '已完成', c1_2: '已完成', c1_3: '待编撰', c2_1: '已完成', c2_2: '已完成', c2_3: '已完成', c2_4: '待审核', c3_1: '编撰中', c3_2: '待编撰', c3_3: '待编撰', c4_1: '已完成', c4_2: '编撰中', c4_3: '编撰中', c4_4: '待编撰', c4_5: '编撰中', c4_6: '待编撰', c5_1: '待编撰', c5_2: '待编撰', c5_3: '待审核', c6_1: '待编撰', c6_2: '待编撰', c7_1: '待编撰', c7_2: '未分配' } }
export const contentSeed = {
  'R-2025-ESG|c4_2|zh': '<h2>4.2 温室气体排放</h2><p>本集团按照 ISO 14064-1 及 GHG Protocol，以运营控制权法确定组织边界，对纳入组织边界的全部牧场开展温室气体盘查。奶牛肠道发酵与粪污管理产生的甲烷是本集团最主要的排放源。</p><p>2025 年，本集团温室气体排放总量（范围一、二）、范围三排放量及单位矫正乳碳排放强度详见下表，数据均来自系统已审核锁定的发布值，可追溯至原始凭证。</p>',
  'R-2025-ESG|c4_2|en': '<h2>4.2 Greenhouse Gas Emissions</h2><p>Following ISO 14064-1 and the GHG Protocol, the Group applies the operational control approach and covers all farms within the organisational boundary. Enteric fermentation and manure management methane are the Group\'s largest emission sources.</p><p>Data below are locked, audited values published from the ESG system and are traceable to source documents.</p>',
  'R-2025-ESG|c1_1|zh': '<h2>1.1 报告范围与周期</h2><p>本报告为现代牧业（集团）发布的第九份环境、社会及管治报告，报告期为 2025 年 1 月 1 日至 2025 年 12 月 31 日。报告范围涵盖集团总部及蒙北、华东、中西部 3 个运营中心下属 12 个牧场，与 2024 年报告范围一致。</p>',
  'R-2025-ESG|c4_3|zh': '<h2>4.3 能源与资源管理</h2><p>本集团能源消耗以外购电力、柴油和天然气为主。2025 年持续推进牛舍屋顶分布式光伏建设，光伏自发自用电量单独披露，不计入范围二排放。</p>'
}
export const commentSeed = [
  { id: 1, ch: 'c4_2', u: '陈审（鉴证机构）', t: '2026-01-06 10:20', c: '范围二请注明采用基于位置法，并补充电网因子版本。', replies: [], done: false },
  { id: 2, ch: 'c4_2', u: '王磊', t: '2025-12-29 09:02', c: '建议增加与 2021 基准年对比。', replies: [{ u: '周婷', t: '2025-12-29 11:30', c: '已在 4.3 减排目标章节增加基准年对比表。' }], done: true },
  { id: 3, ch: 'c4_3', u: '周婷', t: '2025-12-26 16:40', c: '外购电力与范围二请引用最新发布值 v3（ADJ-2025-0012 于 12-24 生效）。', replies: [], done: false }
]
export const versionSeed = [
  { v: 'v0.14', u: '周婷', t: '2026-01-07 16:20', d: '4.2 插入温室气体数据表' }, { v: 'v0.13', u: '李娜', t: '2026-01-06 10:02', d: '第五章初稿' }, { v: 'v0.12', u: '王磊', t: '2026-01-05 18:40', d: '调整报告大纲，新增 4.6 生物多样性保护' }
]

// 章节生成提示词（模板级配置，编撰时可按章节调整）
export const defaultPrompt = c => `你是现代牧业 ESG 报告撰写人。请为“${c.no} ${c.title}”撰写正文，约 500 字。
要求：
1. 对应议题：${c.topic}；披露要求：${c.map}。
2. 按“管理方针、主要举措、绩效表现、下一步计划”组织内容。
3. 数据只能引用系统中已锁定的发布值：${(c.inds || []).join('、') || '无'}，保留单位并与上年对比，不得编造数据。
4. ${c.guide || '遵循写作指引。'}
5. 如配置了案例（${(c.mats || []).join('、') || '无'}），以案例框形式插入。
6. 语气客观、平实，避免宣传性措辞。`
export const caseList = [{ t: '牧场粪污沼气发电与有机肥还田', d: '和林牧场：厌氧发酵产沼发电，沼渣制有机肥还田。' }, { t: '牧场屋顶分布式光伏', d: '蚌埠牧场：牛舍屋顶光伏，自发自用、余电上网。' }, { t: '饲料添加剂降低肠道甲烷试点', d: '察北牧场：在部分泌乳牛群试用甲烷抑制添加剂。' }, { t: '奶牛福利评估体系建设', d: '牧业技术部：卧床舒适度、跛行率、体况评分定期评估。' }, { t: '奶农合作与乡村振兴', d: '公共事务部：订单农业收购青贮，提供种植技术培训。' }, { t: '供应商ESG准入与饲草可持续采购', d: '采购部：一级供应商 ESG 审核，采购无毁林认证大豆。' }]
export const verOf = c => ['E-GHG-002', 'E-ENE-001', 'E-GHG-006', 'E-GHG-005'].includes(c) ? 'v3' : 'v2'
export function indTable(list, lang = 'zh') { const en = lang === 'en'; return `<table class="dt"><thead><tr><th>${en ? 'Indicator' : '指标'}</th><th>${en ? 'Unit' : '单位'}</th><th>2024</th><th>2025</th><th>${en ? 'Source' : '数据来源'}</th></tr></thead><tbody>${list.map(i => `<tr><td>${i.name}</td><td>${i.unit}</td><td style="text-align:right">${fmt(i.last, i.prec)}</td><td style="text-align:right"><b>${fmt(i.value, i.prec)}</b></td><td><a href="#/data/lineage/${i.code}">${i.code} ${verOf(i.code)}</a></td></tr>`).join('')}</tbody></table><p></p>` }
export function draftHtml(c, lang = 'zh') {
  const l = (c.inds || []).map(x => indicators.find(i => i.code === x)).filter(i => i && i.value != null)
  const p = [`<h2>${c.no} ${c.title}</h2>`, '<h3>管理方针</h3>', `<p>本集团将${c.topic && c.topic !== '-' ? '“' + c.topic + '”' : '本议题'}纳入 FRESH 可持续发展战略统筹管理，${c.guide ? c.guide.replace(/。?$/, '。') : '由责任部门制定年度工作计划并跟踪落实。'}</p>`, '<h3>绩效表现</h3>']
  if (l.length) p.push(`<p>2025 年，${l.map(i => `${i.name}为 ${fmt(i.value, i.prec)} ${i.unit}（2024 年 ${fmt(i.last, i.prec)}）`).join('；')}。</p>`, indTable(l, lang))
  else p.push('<p>（待补充定性描述）</p>')
  ;(c.mats || []).forEach(m => { const x = caseList.find(k => k.t === m); if (x) p.push(`<div class="case-box"><b>案例：${x.t}</b><p>${x.d}</p></div>`) })
  p.push('<h3>下一步计划</h3><p>（待撰写人补充）</p>')
  return p.join('')
}
