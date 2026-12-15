/* ==========================================================================
   第七史诗 · 个人攻略知识库
   Pure front-end SPA. No framework, no build step, no backend.
   - Text records: localStorage
   - Hero images: IndexedDB (Blob), referenced by Hero.imageIds
   ========================================================================== */
(function () {
  'use strict';

  const APP_NAME = '第七史诗 · 个人攻略知识库';
  const APP_VERSION = '1.5.0';
  const SCHEMA_VERSION = 1;
  const STORAGE_KEY = 'e7kb.state.v1';
  const THEME_KEY = 'e7kb.theme.v1';
  const DB_NAME = 'e7kb-media';
  const DB_VERSION = 1;
  const IMAGE_STORE = 'images';
  const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
  const MAX_IMPORT_BYTES = 250 * 1024 * 1024;
  const MAX_DOCX_XML_BYTES = 30 * 1024 * 1024;
  const MAX_DOCX_IMAGE_TOTAL_BYTES = 400 * 1024 * 1024;
  const DOCX_WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const DOCX_REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  const ALLOWED_IMAGE_MIME = new Set([
    'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
    'image/bmp', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'
  ]);

  const STATUS = {
    current: { label: '当前有效', cls: 'status-current' },
    pending: { label: '待验证', cls: 'status-pending' },
    outdated: { label: '已过时', cls: 'status-outdated' }
  };
  const STATUS_KEYS = ['current', 'pending', 'outdated'];

  const ELEMENTS = ['火焰', '寒气', '自然', '光明', '黑暗'];
  const CLASSES = ['战士', '骑士', '盗贼', '魔导士', '精灵师', '射手'];
  const HERO_CUSTOM_OPTION = '__hero_custom__';
  const ACQUISITIONS = ['圣约召唤', '神秘召唤', '月光召唤', '月光缘分', '限定召唤', '活动赠送', '转职', '初始', '其他'];
  const TEAM_MODES = ['RTA', 'GVG', 'PVE'];
  const ROLE_SUGGESTIONS = ['主C', '副C', '拉条手', '破甲手', '夹击触发器', '保护位', '解控 / 驱散位', '控制手', '治疗位', '复活位', '反击位', '自由人'];

  const MECHANIC_TAGS = [
    '拉条', '破甲', '夹击触发器', '反击惩罚', '免疫/护盾', '禁被动', '追加回合', '灭亡',
    '驱散', '冷却重置', '反击', '复活', '不死', '控制', '解控', '治疗', '夹击'
  ];
  const THREAT_TAGS = [
    '反击+夹击', '高速核爆', '复活+不死', '免疫+护盾', '高速控制', '单点爆发',
    '持续消耗', '速度压制', '禁被动', '灭亡'
  ];
  const SET_STAT_TYPES = [
    '攻击', '防御', '生命', '速度', '暴击', '暴击伤害', '效果命中', '效果抗性',
    '穿透', '反击', '吸血', '免疫', '护盾', '其他'
  ];
  const SET_TAGS = ['输出', '生存', '速度', '控制', '辅助', '反击', '吸血', '免疫', '功能'];

  const GAP_RULES = [
    { key: 'speedUp', label: '拉条', tagsAny: ['拉条'], missing: '缺拉条', detail: '队伍缺少行动条推进，抢速与连动能力不足。' },
    { key: 'defBreak', label: '破甲', tagsAny: ['破甲'], missing: '缺破甲', detail: '没有破甲手段，对高防御目标的击杀效率会下降。' },
    { key: 'antiCounter', label: '反击 / 被动处理', tagsAny: ['反击惩罚', '禁被动'], missing: '无人处理反击', detail: '没有反击惩罚或禁被动，面对反击与被动核心时缺少直接解法。' },
    { key: 'protect', label: '保护 / 解控', tagsAny: ['免疫/护盾', '驱散', '解控'], missing: '缺保护与解控', detail: '缺少免疫 / 护盾、驱散或解控，容易被控制链与减益压制。' }
  ];

  const THRESHOLD_FIELDS = [
    { key: 'speedLine', label: '速度线 ≥', placeholder: '如 250', type: 'number' },
    { key: 'effectHit', label: '效果命中 ≥', placeholder: '如 150', type: 'number', suffix: '%' },
    { key: 'critRate', label: '暴击率 ≥', placeholder: '如 100', type: 'number', suffix: '%' },
    { key: 'hpMin', label: '生命下限 ≥', placeholder: '如 12000', type: 'number' },
    { key: 'defMin', label: '防御下限 ≥', placeholder: '如 1000', type: 'number' },
    { key: 'other', label: '其他门槛', placeholder: '如 抵抗 ≥ 150', type: 'text' }
  ];

  const HERO_TIER_ORDER = ['high', 'mid', 'low'];
  const HERO_TIERS = [
    { key: 'high', label: '高配', cls: 'tier-high', summary: '更严格的属性门槛与完整套装，适合高难或主力对局。' },
    { key: 'mid', label: '中配', cls: 'tier-mid', summary: '在获取成本与实战表现之间取平衡。' },
    { key: 'low', label: '低配', cls: 'tier-low', summary: '低门槛过渡，适合日常或资源不足时使用。' }
  ];
  const HERO_THRESHOLD_FIELDS = [
    { key: 'attackMin', label: '攻击', placeholder: '如 4000', type: 'number' },
    { key: 'defenseMin', label: '防御', placeholder: '如 1200', type: 'number' },
    { key: 'hpMin', label: '生命', placeholder: '如 14000', type: 'number' },
    { key: 'speedMin', label: '速度', placeholder: '如 250', type: 'number' },
    { key: 'critRateMin', label: '暴击率', placeholder: '如 100', type: 'number', suffix: '%' },
    { key: 'critDamageMin', label: '暴击伤害', placeholder: '如 300', type: 'number', suffix: '%' },
    { key: 'effectHitMin', label: '效果命中', placeholder: '如 150', type: 'number', suffix: '%' },
    { key: 'effectResistanceMin', label: '效果抗性', placeholder: '如 150', type: 'number', suffix: '%' },
    { key: 'other', label: '其他', placeholder: '如 抵抗 ≥ 150', type: 'text' }
  ];

  const TAG_TONES = {
    '拉条': 'gold', '破甲': 'red', '夹击触发器': 'purple', '反击惩罚': 'orange',
    '免疫/护盾': 'teal', '禁被动': 'purple', '追加回合': 'gold', '灭亡': 'red',
    '驱散': 'blue', '冷却重置': 'blue', '反击': 'orange', '复活': 'green',
    '不死': 'green', '控制': 'purple', '解控': 'blue', '治疗': 'green', '夹击': 'purple',
    '反击+夹击': 'orange', '高速核爆': 'red', '复活+不死': 'green', '免疫+护盾': 'teal',
    '高速控制': 'purple', '单点爆发': 'red', '持续消耗': 'orange', '速度压制': 'gold',
    '输出': 'red', '生存': 'green', '速度': 'gold', '辅助': 'blue', '吸血': 'red',
    '免疫': 'teal', '功能': 'purple', '泛用': 'neutral'
  };
  const ELEMENT_TONES = { '火焰': 'red', '寒气': 'blue', '自然': 'green', '光明': 'gold', '黑暗': 'purple' };
  const MODE_TONES = { RTA: 'purple', GVG: 'gold', PVE: 'green' };
  const RANK_TIERS = [
    { key: 't0', label: 'T0', name: '版本核心', desc: '强度与泛用性最高，优先投入资源。' },
    { key: 't05', label: 'T0.5', name: '版本强势', desc: '强度突出，是多数阵容的优先选项。' },
    { key: 't1', label: 'T1', name: '主流主力', desc: '表现稳定，适合作为常用选择。' },
    { key: 't2', label: 'T2', name: '针对性选择', desc: '适合特定阵容、副本或对策场景。' },
    { key: 't3', label: 'T3', name: '特定场景', desc: '强度有限，或在少数场景才有发挥。' }
  ];
  const RANK_TIER_MAP = Object.fromEntries(RANK_TIERS.map((tier) => [tier.key, tier]));

  const NAV_ITEMS = [
    { key: 'overview', label: '总览', href: '#/overview', icon: 'compass' },
    { key: 'heroes', label: '英雄库', href: '#/heroes', icon: 'helmet', count: 'heroes' },
    { key: 'rankings', label: '角色排行', href: '#/rankings', icon: 'trending-up', count: 'rankings' },
    { key: 'sets', label: '套装图鉴', href: '#/sets', icon: 'layers', count: 'sets' },
    { key: 'teams', label: '配队方案', href: '#/teams', icon: 'swords', count: 'teams' },
    { key: 'counters', label: '对策笔记', href: '#/counters', icon: 'shield', count: 'counters' },
    { key: 'data', label: '数据中心', href: '#/data', icon: 'database' }
  ];
  const BOTTOM_ITEMS = ['overview', 'heroes', 'rankings', 'sets', 'teams', 'counters'];
  const STATUS_TYPES = [
    { key: 'heroes', label: '英雄' },
    { key: 'sets', label: '套装' },
    { key: 'teams', label: '配队' },
    { key: 'counters', label: '对策' }
  ];
  const PAGE_TITLES = {
    overview: '总览', heroes: '英雄库', rankings: '角色排行', sets: '套装图鉴', teams: '配队方案',
    counters: '对策笔记', data: '数据中心'
  };

  /* ------------------------------------------------------------------------
     Small utilities
     ------------------------------------------------------------------------ */

  function text(value) {
    return value === null || value === undefined ? '' : String(value);
  }

  function esc(value) {
    return text(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function clean(value) {
    return text(value).trim();
  }

  function uniq(values) {
    const seen = new Set();
    const result = [];
    for (const value of values) {
      if (value === null || value === undefined || seen.has(value)) continue;
      seen.add(value);
      result.push(value);
    }
    return result;
  }

  function splitList(value) {
    return uniq(text(value).split(/[,，、;；\n]+/).map((item) => item.trim()).filter(Boolean));
  }

  function cleanStringArray(value) {
    if (!Array.isArray(value)) return [];
    return uniq(value.map((item) => clean(item)).filter(Boolean));
  }

  function newId(prefix) {
    return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }

  function isoNow() {
    return new Date().toISOString();
  }

  function todayISO() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function normalizeDate(value) {
    const raw = clean(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '';
  }

  function formatVerified(value) {
    const date = normalizeDate(value);
    return date || '未验证';
  }

  function formatSavedAt(value) {
    if (!value) return '本地自动保存';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '本地自动保存';
    return `已保存 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function formatBytes(value) {
    const size = Number(value) || 0;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(size < 10240 ? 1 : 0)} KB`;
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }

  function compactDate(value) {
    return normalizeDate(value) || '未验证';
  }

  function lower(value) {
    return text(value).toLowerCase();
  }

  function matchesQuery(haystack, query) {
    const tokens = lower(query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return true;
    const h = lower(haystack);
    return tokens.every((token) => h.includes(token));
  }

  function toNumberOrNull(value) {
    if (value === '' || value === null || value === undefined) return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  }

  function clampInt(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num)));
  }

  function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function formatThresholds(thresholds) {
    if (!thresholds) return '';
    const parts = [];
    if (thresholds.speedLine !== null && thresholds.speedLine !== undefined && thresholds.speedLine !== '') parts.push(`速度 ≥ ${thresholds.speedLine}`);
    if (thresholds.effectHit !== null && thresholds.effectHit !== undefined && thresholds.effectHit !== '') parts.push(`命中 ≥ ${thresholds.effectHit}%`);
    if (thresholds.critRate !== null && thresholds.critRate !== undefined && thresholds.critRate !== '') parts.push(`暴击 ≥ ${thresholds.critRate}%`);
    if (thresholds.hpMin !== null && thresholds.hpMin !== undefined && thresholds.hpMin !== '') parts.push(`生命 ≥ ${thresholds.hpMin}`);
    if (thresholds.defMin !== null && thresholds.defMin !== undefined && thresholds.defMin !== '') parts.push(`防御 ≥ ${thresholds.defMin}`);
    if (clean(thresholds.other)) parts.push(clean(thresholds.other));
    return parts.join(' · ');
  }

  function statusLabel(status) {
    return (STATUS[status] || STATUS.current).label;
  }

  function statusBadge(status) {
    const info = STATUS[status] || STATUS.current;
    return `<span class="status-badge ${info.cls}">${esc(info.label)}</span>`;
  }

  function tagTone(tag) {
    if (TAG_TONES[tag]) return TAG_TONES[tag];
    const tones = ['gold', 'purple', 'green', 'blue', 'teal', 'orange'];
    let hash = 0;
    for (const char of text(tag)) hash = (hash * 31 + char.codePointAt(0)) | 0;
    return tones[Math.abs(hash) % tones.length];
  }

  function tagChip(tag, extraClass = '') {
    return `<span class="chip chip-${tagTone(tag)} ${extraClass}">${esc(tag)}</span>`;
  }

  function tagChips(tags, limit = 0, extraClass = '') {
    const list = Array.isArray(tags) ? tags : [];
    const shown = limit > 0 ? list.slice(0, limit) : list;
    const html = shown.map((tag) => tagChip(tag, extraClass)).join('');
    if (limit > 0 && list.length > limit) {
      return `${html}<span class="chip chip-muted">+${list.length - limit}</span>`;
    }
    return html || `<span class="chip chip-muted">暂无标签</span>`;
  }

  function elementChip(element) {
    if (!element) return '';
    return `<span class="chip chip-${ELEMENT_TONES[element] || 'neutral'}">${esc(element)}</span>`;
  }

  function modeChips(modes) {
    const list = Array.isArray(modes) ? modes : [];
    if (!list.length) return '<span class="chip chip-muted">模式未指定</span>';
    return list.map((mode) => `<span class="chip chip-${MODE_TONES[mode] || 'neutral'}">${esc(mode)}</span>`).join('');
  }

  function optionTags(values, selected, placeholder = '全部') {
    const selectedValue = text(selected);
    const list = [...values];
    if (selectedValue && !list.includes(selectedValue)) list.push(selectedValue);
    return [`<option value="">${esc(placeholder)}</option>`]
      .concat(list.map((value) => `<option value="${esc(value)}"${value === selectedValue ? ' selected' : ''}>${esc(value)}</option>`))
      .join('');
  }

  function showToast(message, tone = 'info', duration = 3400) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    while (root.children.length >= 3) root.firstElementChild.remove();
    const icons = { info: 'info', success: 'circle-check', error: 'alert-triangle', warning: 'alert-triangle' };
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.innerHTML = `${icon(icons[tone] || 'info', 16)}<span>${esc(message)}</span>`;
    root.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('is-leaving');
      window.setTimeout(() => el.remove(), 220);
    }, duration);
  }

  function handleAsyncError(error) {
    console.error(error);
    showToast(error && error.message ? error.message : '操作失败，请稍后重试。', 'error', 5200);
  }

  function safeRun(fn) {
    try {
      const result = fn();
      if (result && typeof result.catch === 'function') result.catch(handleAsyncError);
    } catch (error) {
      handleAsyncError(error);
    }
  }

  /* ------------------------------------------------------------------------
     Inline SVG icons (all original path data, no external assets)
     ------------------------------------------------------------------------ */

  const ICON_PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
    helmet: '<path d="M4 15a8 8 0 0 1 16 0v2H4z"/><path d="M9 17v-3M15 17v-3M12 7v4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="m5 14-2 2 5 5 2-2"/>',
    shield: '<path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
    download: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>',
    'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
    'arrow-down': '<path d="M12 5v14M5 12l7 7 7-7"/>',
    'arrow-left': '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    'arrow-right': '<path d="M5 12h14M12 5l7 7-7 7"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    'zoom-in': '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-4M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2"/>',
    'external-link': '<path d="M14 3h7v7M21 3l-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    'circle-check': '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    'alert-triangle': '<path d="M10.3 3.6 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    filter: '<path d="M3 5h18l-7 8v5l-4 2v-7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2z"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    sparkles: '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 14l.6 1.6L7 16l-1.4.6L5 18l-.6-1.4L3 16l1.4-.4z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    flag: '<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>',
    'file-text': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h8"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    'book-open': '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 0 2 22z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5A2.5 2.5 0 0 1 22 22z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    'trending-up': '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    'shield-off': '<path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m4 4 16 16"/>'
  };

  function icon(name, size = 18, extraClass = '') {
    const body = ICON_PATHS[name] || ICON_PATHS.info;
    return `<svg class="icon ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ------------------------------------------------------------------------
     In-memory state
     ------------------------------------------------------------------------ */

  let state = { heroes: [], sets: [], teams: [], counters: [], rankings: emptyRankings() };
  let imageCache = new Map();
  let dbPromise = null;
  let mediaAvailable = true;
  let dbOpenFailed = false;

  const filters = {
    heroes: { q: '', element: '', tag: '', status: '' },
    sets: { q: '', pieces: '', statType: '', tag: '', status: '' },
    teams: { q: '', mode: '', tag: '', status: '' },
    counters: { q: '', tag: '', status: '' }
  };

  const searchState = { query: '', type: 'all', status: '', mode: '' };
  let lookupState = null;
  let lightboxState = null;
  let modalOnClose = null;
  let filePickerHandler = null;
  let teamEditor = { mode: 'none', id: null, draft: null };
  let heroTierEditor = null;
  let importPayload = null;
  let docxImportPayload = null;
  let lastSavedAt = '';

  const sidebarEl = document.getElementById('sidebar');
  const topbarEl = document.getElementById('topbar');
  const mainEl = document.getElementById('main');
  const bottomNavEl = document.getElementById('bottom-nav');
  const modalRoot = document.getElementById('modal-root');
  const lightboxRoot = document.getElementById('lightbox-root');
  const filePicker = document.getElementById('file-picker');

  /* ------------------------------------------------------------------------
     Data normalization
     ------------------------------------------------------------------------ */

  function normalizeStatus(value) {
    return Object.prototype.hasOwnProperty.call(STATUS, value) ? value : 'current';
  }

  function normalizeModes(value) {
    let list = [];
    if (Array.isArray(value)) list = value;
    else if (typeof value === 'string') list = value.split(/[,\s/|]+/);
    return uniq(list.map((mode) => clean(mode).toUpperCase()).filter((mode) => TEAM_MODES.includes(mode)));
  }

  function normalizeHero(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const now = isoNow();
    const imageIds = Array.isArray(r.imageIds) ? uniq(r.imageIds.map(clean).filter(Boolean)) : [];
    // Hero builds are manually added plans. Multiple plans may share a tier;
    // keep them grouped in high → mid → low order while preserving creation order.
    const builds = sortHeroBuildList((Array.isArray(r.builds) ? r.builds : []).map(normalizeHeroBuild));
    return {
      id: clean(r.id) || newId('hero'),
      nickname: clean(r.nickname ?? r.nickName ?? r.alias),
      name: clean(r.name ?? r.formalName),
      element: clean(r.element),
      className: clean(r.className ?? r.class),
      acquisition: clean(r.acquisition),
      mechanicTags: cleanStringArray(r.mechanicTags ?? r.tags),
      notes: text(r.notes),
      imageIds,
      builds,
      status: normalizeStatus(r.status),
      patchVersion: clean(r.patchVersion ?? r.version),
      lastVerified: normalizeDate(r.lastVerified),
      createdAt: clean(r.createdAt) || now,
      updatedAt: clean(r.updatedAt) || clean(r.createdAt) || now
    };
  }

  function normalizeSet(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const now = isoNow();
    return {
      id: clean(r.id) || newId('set'),
      name: clean(r.name),
      pieces: Number(r.pieces) === 4 ? 4 : 2,
      statType: clean(r.statType) || '其他',
      bonus: text(r.bonus ?? r.effect ?? r.description),
      value: text(r.value),
      roleNotes: text(r.roleNotes ?? r.notes),
      tags: cleanStringArray(r.tags),
      status: normalizeStatus(r.status),
      patchVersion: clean(r.patchVersion ?? r.version),
      lastVerified: normalizeDate(r.lastVerified),
      createdAt: clean(r.createdAt) || now,
      updatedAt: clean(r.updatedAt) || clean(r.createdAt) || now
    };
  }

  function normalizeBuildSet(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
      setId: clean(r.setId ?? r.setRef ?? r.refId) || null,
      name: clean(r.name ?? r.setName),
      pieces: Number(r.pieces) === 4 ? 4 : 2,
      bonus: text(r.bonus ?? r.effect),
      value: text(r.value)
    };
  }

  function normalizeHeroTierThresholds(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const thresholds = {};
    for (const field of HERO_THRESHOLD_FIELDS) {
      thresholds[field.key] = field.key === 'other' ? text(r.other).trim() : toNumberOrNull(r[field.key]);
    }
    return thresholds;
  }

  function normalizeHeroBuild(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const now = isoNow();
    return {
      id: clean(r.id) || newId('hero_build'),
      tier: HERO_TIER_ORDER.includes(r.tier) ? r.tier : 'mid',
      name: clean(r.name),
      sets: (Array.isArray(r.sets) ? r.sets : [])
        .map(normalizeBuildSet)
        .filter((entry) => entry.setId || entry.name || entry.bonus),
      thresholds: normalizeHeroTierThresholds(r.thresholds ?? r),
      notes: text(r.notes),
      createdAt: clean(r.createdAt) || now,
      updatedAt: clean(r.updatedAt) || clean(r.createdAt) || now
    };
  }

  function sortHeroBuildList(builds) {
    return (Array.isArray(builds) ? builds : []).slice().sort((a, b) => {
      const tierDelta = HERO_TIER_ORDER.indexOf(a.tier) - HERO_TIER_ORDER.indexOf(b.tier);
      if (tierDelta !== 0) return tierDelta;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
  }

  function normalizeThresholds(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
      speedLine: toNumberOrNull(r.speedLine),
      effectHit: toNumberOrNull(r.effectHit),
      critRate: toNumberOrNull(r.critRate),
      hpMin: toNumberOrNull(r.hpMin),
      defMin: toNumberOrNull(r.defMin),
      other: text(r.other).trim()
    };
  }

  function normalizeBuild(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const now = isoNow();
    const artifacts = Array.isArray(r.artifacts)
      ? r.artifacts
      : (r.artifactName || r.artifactReason ? [{ name: r.artifactName, reason: r.artifactReason }] : []);
    return {
      id: clean(r.id) || newId('build'),
      name: clean(r.name),
      modes: normalizeModes(r.modes ?? r.mode),
      sets: Array.isArray(r.sets) ? r.sets.map(normalizeBuildSet) : [],
      thresholds: normalizeThresholds(r.thresholds ?? r),
      artifacts: artifacts.map((artifact) => {
        if (typeof artifact === 'string') return { name: artifact.trim(), reason: '' };
        const a = artifact && typeof artifact === 'object' ? artifact : {};
        return { name: clean(a.name), reason: text(a.reason) };
      }),
      notes: text(r.notes)
    };
  }

  function emptySlot(actionOrder) {
    return { heroId: '', role: '', actionOrder };
  }

  function normalizeTeam(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const now = isoNow();
    let slots = Array.isArray(r.slots)
      ? r.slots.slice(0, 4).map((slot, index) => {
          const s = slot && typeof slot === 'object' ? slot : {};
          return {
            heroId: clean(s.heroId ?? s.hero ?? s.id),
            role: clean(s.role ?? s.position ?? s.roleNote),
            actionOrder: Number.isFinite(Number(s.actionOrder ?? s.speedOrder ?? s.order))
              ? Number(s.actionOrder ?? s.speedOrder ?? s.order)
              : index + 1
          };
        })
      : [];
    if (!slots.length) slots = [1, 2, 3, 4].map(emptySlot);
    if (slots.length < 3) {
      while (slots.length < 3) slots.push(emptySlot(slots.length + 1));
    }
    slots = slots.map((slot, index) => ({ ...slot, _index: index }));
    slots.sort((a, b) => (a.actionOrder - b.actionOrder) || (a._index - b._index));
    slots = slots.map((slot, index) => ({
      heroId: slot.heroId, role: slot.role, actionOrder: index + 1
    }));
    // speedChain is derived from each slot's actionOrder, never trusted from stale input.
    const speedChain = slots.map((slot) => slot.heroId).filter(Boolean);
    return {
      id: clean(r.id) || newId('team'),
      name: clean(r.name),
      modes: normalizeModes(r.modes ?? r.mode),
      size: slots.length === 4 ? 4 : 3,
      slots,
      speedChain,
      speedNotes: text(r.speedNotes),
      synergies: text(r.synergies),
      weaknesses: text(r.weaknesses),
      builds: Array.isArray(r.builds) ? r.builds.map(normalizeBuild) : [],
      patchVersion: clean(r.patchVersion ?? r.version),
      lastVerified: normalizeDate(r.lastVerified),
      status: normalizeStatus(r.status),
      createdAt: clean(r.createdAt) || now,
      updatedAt: clean(r.updatedAt) || clean(r.createdAt) || now
    };
  }

  function normalizeCounter(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const now = isoNow();
    return {
      id: clean(r.id) || newId('counter'),
      title: clean(r.title ?? r.name),
      threatTags: cleanStringArray(r.threatTags ?? r.tags),
      enemyExamples: cleanStringArray(r.enemyExamples ?? r.enemies),
      counterTeamIds: cleanStringArray(r.counterTeamIds ?? r.teamIds ?? r.teams),
      keyCards: cleanStringArray(r.keyCards ?? r.cards),
      judgment: text(r.judgment ?? r.condition),
      bpNotes: text(r.bpNotes ?? r.bp),
      patchVersion: clean(r.patchVersion ?? r.version),
      lastVerified: normalizeDate(r.lastVerified),
      status: normalizeStatus(r.status),
      createdAt: clean(r.createdAt) || now,
      updatedAt: clean(r.updatedAt) || clean(r.createdAt) || now
    };
  }

  function emptyRankings() {
    return RANK_TIERS.reduce((result, tier) => {
      result[tier.key] = [];
      return result;
    }, {});
  }

  function normalizeRankings(raw) {
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const result = emptyRankings();
    const seen = new Set();
    for (const tier of RANK_TIERS) {
      result[tier.key] = cleanStringArray(source[tier.key]).filter((id) => {
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    }
    return result;
  }

  function rankingHeroIds(rankings = state.rankings) {
    const seen = new Set();
    for (const tier of RANK_TIERS) {
      for (const id of rankings && Array.isArray(rankings[tier.key]) ? rankings[tier.key] : []) {
        if (id) seen.add(id);
      }
    }
    return [...seen];
  }

  function normalizeState(raw) {
    const data = raw && typeof raw === 'object' && raw.data && typeof raw.data === 'object' ? raw.data : (raw || {});
    const list = (key) => (Array.isArray(data[key]) ? data[key] : []);
    const heroes = list('heroes').map(normalizeHero);
    const heroIds = new Set(heroes.map((hero) => hero.id));
    const rankings = normalizeRankings(data.rankings);
    for (const tier of RANK_TIERS) rankings[tier.key] = rankings[tier.key].filter((id) => heroIds.has(id));
    return {
      heroes,
      sets: list('sets').map(normalizeSet),
      teams: list('teams').map(normalizeTeam),
      counters: list('counters').map(normalizeCounter),
      rankings
    };
  }

  function emptyState() {
    return { heroes: [], sets: [], teams: [], counters: [], rankings: emptyRankings() };
  }

  function demoState() {
    const demo = window.E7KB_DEMO_DATA;
    if (!demo) return emptyState();
    return normalizeState(deepClone(demo));
  }

  function findHero(id) {
    return state.heroes.find((hero) => hero.id === id) || null;
  }
  function findSet(id) {
    return state.sets.find((set) => set.id === id) || null;
  }
  function findTeam(id) {
    return state.teams.find((team) => team.id === id) || null;
  }
  function findCounter(id) {
    return state.counters.find((counter) => counter.id === id) || null;
  }

  function heroTitle(hero) {
    if (!hero) return '未知英雄';
    return hero.nickname || hero.name || '未命名英雄';
  }

  function heroFormalName(hero) {
    if (!hero || !hero.name || hero.name === hero.nickname) return '';
    return hero.name;
  }

  function heroFullLabel(hero) {
    if (!hero) return '未知英雄';
    const formal = heroFormalName(hero);
    return formal ? `${heroTitle(hero)}（${formal}）` : heroTitle(hero);
  }

  function counterTitle(counter) {
    if (!counter) return '未命名对策';
    return counter.title || counter.threatTags.slice(0, 2).join(' / ') || '未命名对策';
  }

  function heroHref(id) {
    return `#/heroes/${encodeURIComponent(id)}`;
  }
  function teamHref(id) {
    return `#/teams/${encodeURIComponent(id)}`;
  }
  function counterHref(id) {
    return `#/counters/${encodeURIComponent(id)}`;
  }

  function sortedByUpdated(list) {
    return [...list].sort((a, b) => text(b.updatedAt).localeCompare(text(a.updatedAt)));
  }

  /* ------------------------------------------------------------------------
     localStorage persistence
     ------------------------------------------------------------------------ */

  function loadStateFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { state: null, error: null };
      const parsed = JSON.parse(raw);
      return { state: normalizeState(parsed), error: null, updatedAt: clean(parsed && parsed.updatedAt) };
    } catch (error) {
      console.error('读取本地数据失败', error);
      return { state: null, error };
    }
  }

  function persistState(options = {}) {
    const { silent = false } = options;
    try {
      const payload = {
        schemaVersion: SCHEMA_VERSION,
        updatedAt: isoNow(),
        heroes: state.heroes,
        sets: state.sets,
        teams: state.teams,
        counters: state.counters,
        rankings: state.rankings
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      lastSavedAt = payload.updatedAt;
      updateSaveIndicator(payload.updatedAt);
      return true;
    } catch (error) {
      console.error('保存本地数据失败', error);
      if (!silent) showToast('保存失败：浏览器本地存储可能已满或被禁用。请先导出备份。', 'error', 6000);
      return false;
    }
  }

  function updateSaveIndicator(iso) {
    const el = document.getElementById('save-state-text');
    if (el) el.textContent = formatSavedAt(iso || isoNow());
  }

  /* ------------------------------------------------------------------------
     IndexedDB image store
     ------------------------------------------------------------------------ */

  function openMediaDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('当前浏览器不支持 IndexedDB'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(IMAGE_STORE)) db.createObjectStore(IMAGE_STORE, { keyPath: 'id' });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          dbPromise = null;
          dbOpenFailed = true;
          reject(request.error || new Error('IndexedDB 打开失败'));
        };
        request.onblocked = () => {
          dbPromise = null;
          reject(new Error('IndexedDB 被其他标签页占用'));
        };
      });
    }
    return dbPromise;
  }

  function requestToPromise(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB 请求失败'));
    });
  }

  function transactionDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB 事务失败'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB 事务已中止'));
    });
  }

  async function dbGetAllImages() {
    const db = await openMediaDB();
    const tx = db.transaction(IMAGE_STORE, 'readonly');
    return requestToPromise(tx.objectStore(IMAGE_STORE).getAll());
  }

  function stripImageForStore(record) {
    const copy = { ...record };
    delete copy.url;
    return copy;
  }

  async function dbPutImage(record, dbOverride) {
    const db = dbOverride || await openMediaDB();
    const tx = db.transaction(IMAGE_STORE, 'readwrite');
    tx.objectStore(IMAGE_STORE).put(stripImageForStore(record));
    await transactionDone(tx);
  }

  async function dbPutImages(records) {
    if (!records.length) return;
    const db = await openMediaDB();
    const tx = db.transaction(IMAGE_STORE, 'readwrite');
    const store = tx.objectStore(IMAGE_STORE);
    for (const record of records) store.put(stripImageForStore(record));
    await transactionDone(tx);
  }

  async function dbDeleteImage(id) {
    const db = await openMediaDB();
    const tx = db.transaction(IMAGE_STORE, 'readwrite');
    tx.objectStore(IMAGE_STORE).delete(id);
    await transactionDone(tx);
  }

  async function dbReplaceAllImages(records) {
    const db = await openMediaDB();
    const tx = db.transaction(IMAGE_STORE, 'readwrite');
    const store = tx.objectStore(IMAGE_STORE);
    store.clear();
    for (const record of records) store.put(stripImageForStore(record));
    await transactionDone(tx);
  }

  function revokeAllImageUrls() {
    for (const record of imageCache.values()) {
      if (record.url) URL.revokeObjectURL(record.url);
    }
    imageCache.clear();
  }

  async function loadImageCache() {
    revokeAllImageUrls();
    try {
      const records = await dbGetAllImages();
      for (const record of records) {
        if (!record || !record.id || !(record.blob instanceof Blob)) continue;
        const mime = normalizeImageMime(record.mime || record.blob.type);
        if (!ALLOWED_IMAGE_MIME.has(mime)) continue;
        const url = URL.createObjectURL(record.blob);
        imageCache.set(record.id, { ...record, mime, url });
      }
      mediaAvailable = true;
      dbOpenFailed = false;
      return true;
    } catch (error) {
      console.error('读取图片库失败', error);
      mediaAvailable = false;
      return false;
    }
  }

  function normalizeImageMime(mime) {
    const value = clean(mime).toLowerCase().split(';')[0];
    if (value === 'image/jpg' || value === 'image/pjpeg') return 'image/jpeg';
    return value;
  }

  function validateImageFile(file) {
    if (!file) return '没有选择文件。';
    if (!(file instanceof Blob)) return '无效的图片文件。';
    const mime = normalizeImageMime(file.type);
    if (!ALLOWED_IMAGE_MIME.has(mime)) return `不支持的图片格式：${file.type || '未知类型'}`;
    if (file.size > MAX_IMAGE_BYTES) return `图片过大（${formatBytes(file.size)}），单张图片上限为 ${formatBytes(MAX_IMAGE_BYTES)}。`;
    if (file.size === 0) return '图片文件为空。';
    return '';
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error || new Error('图片读取失败'));
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const value = text(dataUrl).trim();
    const match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(value);
    if (!match) throw new Error('图片数据不是有效的 data URL');
    const mime = normalizeImageMime(match[1] || 'application/octet-stream');
    if (!ALLOWED_IMAGE_MIME.has(mime)) throw new Error(`不支持的图片格式：${mime}`);
    let bytes;
    if (match[2]) {
      const base64 = match[3].replace(/\s/g, '');
      const binary = atob(base64);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    } else {
      bytes = new TextEncoder().encode(decodeURIComponent(match[3]));
    }
    return new Blob([bytes], { type: mime });
  }

  function pickFiles(options, handler) {
    filePickerHandler = handler;
    filePicker.multiple = Boolean(options && options.multiple);
    filePicker.accept = (options && options.accept) || '';
    filePicker.value = '';
    filePicker.click();
  }

  /* ------------------------------------------------------------------------
     Entity helpers, relational lookups and team analysis
     ------------------------------------------------------------------------ */

  function getImage(id) {
    return imageCache.get(id) || null;
  }

  function heroThumb(hero, size = 'md', extraClass = '') {
    if (!hero) {
      return `<span class="hero-thumb thumb-${size} is-missing ${extraClass}" data-element="未知">?</span>`;
    }
    const firstImage = (hero.imageIds || []).map((id) => imageCache.get(id)).find(Boolean);
    const title = heroTitle(hero);
    if (firstImage) {
      return `<span class="hero-thumb thumb-${size} ${extraClass}"><img src="${firstImage.url}" alt="${esc(title)}" loading="lazy"></span>`;
    }
    const initial = title.trim().slice(0, 1) || '?';
    return `<span class="hero-thumb thumb-${size} ${extraClass}" data-element="${esc(hero.element || '未知')}" aria-hidden="true">${esc(initial)}</span>`;
  }

  function heroImageCount(hero) {
    if (!hero) return 0;
    return (hero.imageIds || []).filter((id) => imageCache.has(id)).length;
  }

  function colorForMode(mode) {
    return MODE_TONES[mode] || 'neutral';
  }

  function allHeroTags() {
    return uniq([...MECHANIC_TAGS, ...state.heroes.flatMap((hero) => hero.mechanicTags)]);
  }

  function allHeroElements() {
    return uniq([...ELEMENTS, ...state.heroes.map((hero) => clean(hero.element)).filter(Boolean)]);
  }

  function allSetTags() {
    return uniq([...SET_TAGS, ...state.sets.flatMap((set) => set.tags)]);
  }

  function allCounterThreatTags() {
    return uniq([...THREAT_TAGS, ...state.counters.flatMap((counter) => counter.threatTags)]);
  }

  function teamMechanicTags(team) {
    const result = [];
    const seen = new Set();
    const slots = [...(team.slots || [])].sort((a, b) => a.actionOrder - b.actionOrder);
    for (const slot of slots) {
      const hero = findHero(slot.heroId);
      if (!hero) continue;
      for (const tag of hero.mechanicTags) {
        if (!seen.has(tag)) {
          seen.add(tag);
          result.push(tag);
        }
      }
    }
    return result;
  }

  function analyzeTeam(team) {
    const tags = new Set(teamMechanicTags(team));
    return GAP_RULES.map((rule) => {
      const covered = rule.tagsAny.some((tag) => tags.has(tag));
      return { ...rule, covered };
    });
  }

  function teamsUsingHero(heroId) {
    return state.teams.filter((team) => team.slots.some((slot) => slot.heroId === heroId));
  }

  function countersUsingTeam(teamId) {
    return state.counters.filter((counter) => counter.counterTeamIds.includes(teamId));
  }

  function setReferences(setId) {
    const refs = [];
    state.teams.forEach((team) => {
      team.builds.forEach((build, buildIndex) => {
        build.sets.forEach((entry, setIndex) => {
          if (entry.setId === setId) refs.push({ team, build, buildIndex, entry, setIndex });
        });
      });
    });
    return refs;
  }

  function heroSetReferences(setId) {
    const refs = [];
    state.heroes.forEach((hero) => {
      (hero.builds || []).forEach((build, buildIndex) => {
        (build.sets || []).forEach((entry, setIndex) => {
          if (entry.setId === setId) refs.push({ hero, build, buildIndex, entry, setIndex });
        });
      });
    });
    return refs;
  }

  function resolveBuildSet(entry) {
    const catalog = entry.setId ? findSet(entry.setId) : null;
    if (catalog) {
      return {
        exists: true,
        catalog,
        name: catalog.name,
        pieces: catalog.pieces,
        bonus: catalog.bonus,
        value: catalog.value
      };
    }
    return {
      exists: false,
      catalog: null,
      name: entry.name || '未命名套装',
      pieces: entry.pieces,
      bonus: entry.bonus,
      value: entry.value
    };
  }

  function referencedImages() {
    const seen = new Set();
    const result = [];
    for (const hero of state.heroes) {
      for (const id of hero.imageIds || []) {
        if (seen.has(id)) continue;
        seen.add(id);
        const record = imageCache.get(id);
        if (record) result.push({ record, hero });
      }
    }
    return result;
  }

  function getOrderedSlots(team) {
    return [...(team.slots || [])].sort((a, b) => a.actionOrder - b.actionOrder);
  }

  function uniqueBuildSetNames(team) {
    const names = [];
    for (const build of team.builds || []) {
      for (const entry of build.sets || []) {
        const resolved = resolveBuildSet(entry);
        if (resolved.name) names.push(resolved.name);
      }
    }
    return uniq(names);
  }

  function teamHeroNames(team) {
    return getOrderedSlots(team)
      .map((slot) => findHero(slot.heroId))
      .filter(Boolean)
      .map((hero) => heroTitle(hero));
  }

  function statusCounts() {
    const counts = { current: 0, pending: 0, outdated: 0 };
    for (const type of ['heroes', 'sets', 'teams', 'counters']) {
      for (const item of state[type]) counts[normalizeStatus(item.status)] += 1;
    }
    return counts;
  }

  function collectAllRecords() {
    const items = [];
    for (const hero of state.heroes) {
      items.push({ type: 'heroes', typeLabel: '英雄', record: hero, title: heroTitle(hero), href: heroHref(hero.id) });
    }
    for (const set of state.sets) {
      items.push({ type: 'sets', typeLabel: '套装', record: set, title: set.name || '未命名套装', href: '#/sets' });
    }
    for (const team of state.teams) {
      items.push({ type: 'teams', typeLabel: '配队', record: team, title: team.name || '未命名配队', href: teamHref(team.id) });
    }
    for (const counter of state.counters) {
      items.push({ type: 'counters', typeLabel: '对策', record: counter, title: counterTitle(counter), href: counterHref(counter.id) });
    }
    return items;
  }

  /* ------------------------------------------------------------------------
     Chrome: sidebar, topbar, bottom navigation
     ------------------------------------------------------------------------ */

  function navCount(key) {
    if (key === 'rankings') return rankingHeroIds().length;
    return Array.isArray(state[key]) ? state[key].length : 0;
  }

  function renderSidebar(activeKey) {
    const nav = NAV_ITEMS.map((item) => {
      const count = item.count ? navCount(item.count) : null;
      return `<a class="nav-item${item.key === activeKey ? ' is-active' : ''}" href="${item.href}"${item.key === activeKey ? ' aria-current="page"' : ''}>
        <span class="nav-icon">${icon(item.icon, 19)}</span>
        <span class="nav-label">${esc(item.label)}</span>
        ${count !== null ? `<span class="nav-count">${count}</span>` : ''}
      </a>`;
    }).join('');
    sidebarEl.innerHTML = `<div class="sidebar-inner">
      <a class="brand" href="#/overview" aria-label="返回总览">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-text"><strong>第七史诗</strong><small>个人攻略知识库</small></span>
      </a>
      <div class="sidebar-section-label">知识库</div>
      <nav class="nav-list">${nav}</nav>
      <div class="sidebar-foot">
        <div class="save-state"><span class="dot"></span><span id="save-state-text">${esc(lastSavedAt ? formatSavedAt(lastSavedAt) : '本地自动保存')}</span></div>
        <div class="sidebar-tip"><strong>只属于你的攻略库</strong>文本记录在 localStorage，英雄图片在 IndexedDB。请定期到数据中心导出 JSON 备份。</div>
      </div>
    </div>`;
  }

  function renderTopbar() {
    const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    topbarEl.innerHTML = `<div class="topbar-inner">
      <a class="mobile-brand" href="#/overview" aria-label="返回总览">
        <span class="brand-mark" aria-hidden="true"></span>
        <span>第七史诗</span>
      </a>
      <button class="search-trigger" type="button" data-action="open-search" aria-label="打开全局搜索">
        ${icon('search', 18)}
        <span class="search-trigger-text">搜索英雄昵称、标签、套装、配队、对策…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <div class="topbar-actions">
        <button class="icon-btn" type="button" data-action="toggle-theme" title="切换到${theme === 'dark' ? '浅色' : '深色'}外观" aria-label="切换外观">${icon(theme === 'dark' ? 'sun' : 'moon', 18)}</button>
        <a class="icon-btn" id="topbar-data" href="#/data" title="数据中心" aria-label="数据中心">${icon('database', 18)}</a>
      </div>
    </div>`;
  }

  function renderBottomNav(activeKey) {
    bottomNavEl.innerHTML = BOTTOM_ITEMS.map((key) => {
      const item = NAV_ITEMS.find((entry) => entry.key === key);
      return `<a class="bottom-item${item.key === activeKey ? ' is-active' : ''}" href="${item.href}"${item.key === activeKey ? ' aria-current="page"' : ''}>
        ${icon(item.icon, 20)}
        <span>${esc(item.label.replace('方案', ''))}</span>
      </a>`;
    }).join('');
  }

  function renderChrome(activeKey) {
    renderSidebar(activeKey);
    renderTopbar();
    renderBottomNav(activeKey);
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (error) { /* ignore */ }
    const meta = document.getElementById('theme-color-meta');
    if (meta) meta.setAttribute('content', next === 'light' ? '#f3f0e8' : '#0d0f16');
    renderTopbar();
  }

  /* ------------------------------------------------------------------------
     Modal + confirm + lightbox system
     ------------------------------------------------------------------------ */

  function updateBodyLock() {
    const locked = Boolean(modalRoot.innerHTML) || Boolean(lightboxState);
    document.body.classList.toggle('modal-open', locked);
  }

  function openModal(html, options = {}) {
    const { className = '', onClose = null, staticBackdrop = false, initialFocus = null } = options;
    modalOnClose = onClose;
    modalRoot.innerHTML = `<div class="modal-backdrop"${staticBackdrop ? ' data-static="true"' : ''}>
      <div class="modal ${className}" role="dialog" aria-modal="true">${html}</div>
    </div>`;
    updateBodyLock();
    const focusTarget = initialFocus
      ? modalRoot.querySelector(initialFocus)
      : modalRoot.querySelector('[autofocus]') || modalRoot.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea') || modalRoot.querySelector('button');
    // Focus synchronously so a delayed focus cannot steal input from a fast user or automation.
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function closeModal(result) {
    if (!modalRoot.innerHTML) return;
    const callback = modalOnClose;
    modalOnClose = null;
    modalRoot.innerHTML = '';
    updateBodyLock();
    if (typeof callback === 'function') callback(result);
  }

  function confirmDialog(options = {}) {
    const {
      title = '请确认操作', message = '', confirmText = '确认', cancelText = '取消',
      tone = 'danger'
    } = options;
    return new Promise((resolve) => {
      openModal(`<div class="modal-head">
          <div class="modal-head-copy">
            <h2 class="modal-title">${esc(title)}</h2>
          </div>
          <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
        </div>
        <div class="modal-body">
          <div class="confirm-body">
            <div class="confirm-icon${tone === 'danger' ? ' is-danger' : ''}">${icon(tone === 'danger' ? 'alert-triangle' : 'info', 20)}</div>
            <div class="confirm-copy">
              <p class="confirm-title">${esc(title)}</p>
              <p class="confirm-message">${esc(message)}</p>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="modal-cancel">${esc(cancelText)}</button>
          <button class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}" type="button" data-action="confirm-yes">${esc(confirmText)}</button>
        </div>`, {
        className: 'modal-sm',
        onClose: (result) => resolve(result === true)
      });
    });
  }

  function setFormError(form, message, focusEl) {
    if (!form) return;
    const box = form.querySelector('[data-form-error]');
    if (box) {
      box.textContent = message;
      box.classList.add('is-visible');
    }
    if (focusEl && typeof focusEl.focus === 'function') {
      focusEl.focus();
      if (typeof focusEl.scrollIntoView === 'function') focusEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } else if (box && typeof box.scrollIntoView === 'function') {
      box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function clearFormError(form) {
    const box = form && form.querySelector('[data-form-error]');
    if (box) {
      box.textContent = '';
      box.classList.remove('is-visible');
    }
  }

  function openConfirmModalFromAction(options) {
    return confirmDialog(options).then((confirmed) => {
      if (confirmed) options.onConfirm();
    });
  }

  function renderLightbox() {
    if (!lightboxState) {
      lightboxRoot.innerHTML = '';
      updateBodyLock();
      return;
    }
    const { heroId, ids, index } = lightboxState;
    const hero = findHero(heroId);
    const record = imageCache.get(ids[index]);
    if (!record) {
      closeLightbox();
      return;
    }
    const title = hero ? heroTitle(hero) : '英雄图片';
    const total = ids.length;
    lightboxRoot.innerHTML = `<div class="lightbox" role="dialog" aria-modal="true" aria-label="图片放大查看">
      <div class="lightbox-top">
        <div class="lightbox-title">${esc(title)} · 图片 <span class="lightbox-count">${index + 1} / ${total}</span></div>
        <button class="lightbox-close" type="button" data-action="close-lightbox" aria-label="关闭大图">${icon('x', 20)}</button>
      </div>
      <div class="lightbox-stage">
        ${total > 1 ? `<button class="lightbox-nav prev" type="button" data-action="lightbox-prev" aria-label="上一张">${icon('chevron-left', 24)}</button>` : ''}
        <div class="lightbox-image-wrap"><img src="${record.url}" alt="${esc(record.caption || `${title} 图片 ${index + 1}`)}"></div>
        ${total > 1 ? `<button class="lightbox-nav next" type="button" data-action="lightbox-next" aria-label="下一张">${icon('chevron-right', 24)}</button>` : ''}
      </div>
      <div class="lightbox-caption">${esc(record.caption || '')}</div>
    </div>`;
    updateBodyLock();
  }

  function openLightbox(heroId, imageId) {
    const hero = findHero(heroId);
    if (!hero) return;
    const ids = hero.imageIds.filter((id) => imageCache.has(id));
    if (!ids.length) {
      showToast('这张图片暂不可用，请重新上传。', 'warning');
      return;
    }
    let index = ids.indexOf(imageId);
    if (index < 0) index = 0;
    lightboxState = { heroId, ids, index };
    renderLightbox();
  }

  function closeLightbox() {
    lightboxState = null;
    renderLightbox();
  }

  function stepLightbox(delta) {
    if (!lightboxState) return;
    const total = lightboxState.ids.length;
    if (total <= 1) return;
    lightboxState.index = (lightboxState.index + delta + total) % total;
    renderLightbox();
  }

  function openImageLightboxFromAction(element) {
    openLightbox(element.dataset.heroId, element.dataset.imageId);
  }

  /* ------------------------------------------------------------------------
     Overview page
     ------------------------------------------------------------------------ */

  function renderOverviewPage() {
    const heroCount = state.heroes.length;
    const setCount = state.sets.length;
    const teamCount = state.teams.length;
    const counterCount = state.counters.length;
    const imageCount = referencedImages().length;
    const set2 = state.sets.filter((set) => set.pieces === 2).length;
    const set4 = state.sets.filter((set) => set.pieces === 4).length;
    const teamsCurrent = state.teams.filter((team) => team.status === 'current').length;
    const counterTags = uniq(state.counters.flatMap((counter) => counter.threatTags));
    const allRecords = collectAllRecords();
    const latest = [...allRecords].sort((a, b) => text(b.record.updatedAt).localeCompare(text(a.record.updatedAt))).slice(0, 6);

    const statusRank = { outdated: 0, pending: 1, current: 2 };
    const reviewItems = allRecords
      .filter((item) => item.record.status !== 'current' || !item.record.lastVerified)
      .sort((a, b) => {
        const rankDiff = (statusRank[a.record.status] ?? 2) - (statusRank[b.record.status] ?? 2);
        if (rankDiff) return rankDiff;
        return text(a.record.lastVerified).localeCompare(text(b.record.lastVerified));
      })
      .slice(0, 6);

    const status = statusCounts();
    const threatCounts = new Map();
    state.counters.forEach((counter) => {
      counter.threatTags.forEach((tag) => threatCounts.set(tag, (threatCounts.get(tag) || 0) + 1));
    });
    const topThreats = [...threatCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN')).slice(0, 10);

    const latestHtml = latest.length
      ? `<div class="review-list">${latest.map((item) => `<div class="review-item">
          <span class="review-type">${esc(item.typeLabel)}</span>
          <div class="review-copy">
            <a class="review-title" href="${item.href}">${esc(item.title)}</a>
            <span class="review-meta">${esc(item.record.patchVersion || '未填写版本')} · ${esc(formatVerified(item.record.lastVerified))}</span>
          </div>
          ${statusBadge(item.record.status)}
        </div>`).join('')}</div>`
      : '';

    const reviewHtml = reviewItems.length
      ? `<div class="review-list">${reviewItems.map((item) => `<div class="review-item">
          <span class="review-type">${esc(item.typeLabel)}</span>
          <div class="review-copy">
            <a class="review-title" href="${item.href}">${esc(item.title)}</a>
            <span class="review-meta">${item.record.lastVerified ? `最后验证 ${esc(item.record.lastVerified)}` : '尚未填写最后验证日期'}</span>
          </div>
          ${statusBadge(item.record.status)}
        </div>`).join('')}</div>`
      : `<div class="empty-state" style="padding:28px 18px">
          <div class="empty-icon">${icon('circle-check', 22)}</div>
          <h3 class="empty-title">没有待复核条目</h3>
          <p class="empty-desc">所有条目的状态都是「当前有效」，并且已经填写最后验证日期。</p>
        </div>`;

    const threatHtml = topThreats.length
      ? `<div class="threat-quick">${topThreats.map(([tag, count]) => `<a class="filter-chip" href="#/counters?tag=${encodeURIComponent(tag)}">${esc(tag)}<span class="count">${count}</span></a>`).join('')}</div>`
      : `<p class="section-desc">还没有对策记录。创建第一条对策后，这里会按威胁标签汇总。</p>`;

    const onboardingHtml = `<div class="onboarding-grid">
      <a class="card card-hover onboarding-card" href="#/heroes/new">
        <span class="onboarding-step">STEP 01</span>
        <h3>先建英雄</h3>
        <p>记下昵称和机制标签，再进入详情上传自己的英雄面板或装备截图。</p>
        <span class="text-link">新建英雄 ${icon('arrow-right', 14)}</span>
      </a>
      <a class="card card-hover onboarding-card" href="#/sets">
        <span class="onboarding-step">STEP 02</span>
        <h3>整理套装</h3>
        <p>把常用套装的件数、加成和数值收进图鉴，配装时随时引用。</p>
        <span class="text-link">打开图鉴 ${icon('arrow-right', 14)}</span>
      </a>
      <a class="card card-hover onboarding-card" href="#/teams/new">
        <span class="onboarding-step">STEP 03</span>
        <h3>搭一个配队</h3>
        <p>选择英雄后自动带出机制标签，并提示拉条、破甲等结构性缺口。</p>
        <span class="text-link">新建配队 ${icon('arrow-right', 14)}</span>
      </a>
      <a class="card card-hover onboarding-card" href="#/counters/new">
        <span class="onboarding-step">STEP 04</span>
        <h3>写对策笔记</h3>
        <p>按威胁标签归档判断条件、BP 思路，并关联推荐配队。</p>
        <span class="text-link">新建对策 ${icon('arrow-right', 14)}</span>
      </a>
    </div>`;

    return `<div class="page">
      <section class="banner">
        <div class="banner-copy">
          <div class="eyebrow">EPIC SEVEN · PERSONAL KNOWLEDGE BASE</div>
          <h1 class="banner-title">把每一场对局，<br>变成<em>可复用的判断</em>。</h1>
          <p class="banner-desc">英雄图片资料、套装加成、配队门槛与威胁对策，全部保存在你这台设备的浏览器里。无需登录，也没有服务器。先记录，再在 BP 和配装时快速翻回来。</p>
          <div class="banner-actions">
            <a class="btn btn-primary" href="#/teams/new">${icon('plus', 16)}新建配队</a>
            <button class="btn btn-secondary" type="button" data-action="open-search">${icon('search', 16)}全局搜索</button>
            <a class="btn btn-ghost" href="#/data">${icon('database', 16)}导入 / 导出</a>
          </div>
        </div>
        <div class="banner-art" aria-hidden="true">
          <span class="sigil-orbit"></span>
          <span class="sigil"></span>
        </div>
      </section>

      <div class="stat-grid">
        <a class="card card-hover stat-card" href="#/heroes">
          <span class="stat-icon">${icon('helmet', 20)}</span>
          <span class="stat-copy"><strong class="stat-value">${heroCount}</strong><span class="stat-label">英雄</span><span class="stat-note">${imageCount} 张图片资料</span></span>
        </a>
        <a class="card card-hover stat-card" href="#/sets">
          <span class="stat-icon">${icon('layers', 20)}</span>
          <span class="stat-copy"><strong class="stat-value">${setCount}</strong><span class="stat-label">套装</span><span class="stat-note">${set2} 个 2 件套 · ${set4} 个 4 件套</span></span>
        </a>
        <a class="card card-hover stat-card" href="#/teams">
          <span class="stat-icon">${icon('swords', 20)}</span>
          <span class="stat-copy"><strong class="stat-value">${teamCount}</strong><span class="stat-label">配队</span><span class="stat-note">${teamsCurrent} 套当前有效</span></span>
        </a>
        <a class="card card-hover stat-card" href="#/counters">
          <span class="stat-icon">${icon('shield', 20)}</span>
          <span class="stat-copy"><strong class="stat-value">${counterCount}</strong><span class="stat-label">对策</span><span class="stat-note">${counterTags.length} 个威胁标签</span></span>
        </a>
      </div>

      ${!allRecords.length ? `${onboardingHtml}
        <div class="section">
          <div class="card panel" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
            <div><h2 class="section-title">想先看看完整效果？</h2><p class="section-desc">数据中心可以一键载入不包含任何官方图片的示例数据，也可以导入你自己的备份。</p></div>
            <div class="action-row"><button class="btn btn-primary" type="button" data-action="load-demo">载入示例数据</button><a class="btn btn-secondary" href="#/data">打开数据中心</a></div>
          </div>
        </div>` : `<div class="overview-grid">
        <section class="card overview-panel">
          <div class="section-head">
            <div><h2 class="section-title">最近更新</h2><p class="section-desc">英雄、套装、配队和对策中最近变动的内容。</p></div>
          </div>
          ${latestHtml || '<p class="section-desc">还没有记录。</p>'}
        </section>
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
          <section class="card overview-panel">
            <div class="section-head">
              <div><h2 class="section-title">需要复核</h2><p class="section-desc">待验证、已过时或缺少验证日期的条目。</p></div>
            </div>
            ${reviewHtml}
          </section>
          <section class="card overview-panel">
            <div class="section-head">
              <div><h2 class="section-title">状态概览</h2><p class="section-desc">所有记录的状态分布。</p></div>
            </div>
            <div class="status-summary">
              <span class="status-summary-item">${icon('circle-check', 14)}当前有效 <strong>${status.current}</strong></span>
              <span class="status-summary-item">${icon('clock', 14)}待验证 <strong>${status.pending}</strong></span>
              <span class="status-summary-item">${icon('alert-triangle', 14)}已过时 <strong>${status.outdated}</strong></span>
            </div>
            <h3 class="section-title" style="margin-top:16px">威胁速查</h3>
            <p class="section-desc" style="margin-bottom:2px">点击标签，直接进入对策笔记的对应筛选。</p>
            ${threatHtml}
          </section>
        </div>
      </div>`}
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Hero library + hero detail
     ------------------------------------------------------------------------ */

  function heroTierMeta(tier) {
    return HERO_TIERS.find((item) => item.key === tier) || HERO_TIERS[1];
  }

  function getHeroBuildById(hero, buildId) {
    if (!hero || !Array.isArray(hero.builds) || !buildId) return null;
    return hero.builds.find((build) => build.id === buildId) || null;
  }

  function getHeroBuildsByTier(hero, tier) {
    if (!hero || !Array.isArray(hero.builds)) return [];
    return hero.builds.filter((build) => build.tier === tier);
  }

  function heroThresholdList(thresholds) {
    if (!thresholds) return [];
    const items = [];
    for (const field of HERO_THRESHOLD_FIELDS) {
      if (field.key === 'other') {
        if (clean(thresholds.other)) items.push(`其他：${clean(thresholds.other)}`);
        continue;
      }
      const value = thresholds[field.key];
      if (value !== null && value !== undefined && value !== '') {
        items.push(`${field.label} ≥ ${value}${field.suffix || ''}`);
      }
    }
    return items;
  }

  function heroBuildHasContent(build) {
    if (!build) return false;
    return Boolean(
      clean(build.name)
      || (Array.isArray(build.sets) && build.sets.length)
      || heroThresholdList(build.thresholds).length
      || clean(build.notes)
    );
  }

  function heroBuildSearchText(hero) {
    return (hero.builds || []).map((build) => {
      const meta = heroTierMeta(build.tier);
      const setText = (build.sets || []).map((entry) => {
        const resolved = resolveBuildSet(entry);
        return `${resolved.name} ${resolved.bonus} ${resolved.value}`;
      }).join(' ');
      return [meta.label, build.name, setText, heroThresholdList(build.thresholds).join(' '), build.notes].join(' ');
    }).join(' ');
  }

  function heroThresholdDraft() {
    return normalizeHeroTierThresholds({});
  }

  function emptyHeroTierDraft(tier) {
    const now = isoNow();
    return {
      id: newId('hero_build'),
      tier,
      name: '',
      sets: [null],
      thresholds: heroThresholdDraft(),
      notes: '',
      createdAt: now,
      updatedAt: now
    };
  }

  function heroTierDraftFromBuild(build) {
    const draft = deepClone(build);
    const count = Math.max(1, Array.isArray(draft.sets) ? draft.sets.length : 0);
    const sets = Array.isArray(draft.sets) ? draft.sets : [];
    draft.sets = Array.from({ length: count }, (_, index) => sets[index] || null);
    draft.thresholds = normalizeHeroTierThresholds(draft.thresholds);
    return draft;
  }

  function heroSearchText(hero) {
    return [
      hero.nickname, hero.name, hero.element, hero.className, hero.acquisition,
      hero.mechanicTags.join(' '), hero.notes, hero.patchVersion, statusLabel(hero.status),
      heroBuildSearchText(hero)
    ].join(' ');
  }

  function heroMatches(hero, f) {
    if (f.q && !matchesQuery(heroSearchText(hero), f.q)) return false;
    if (f.element && hero.element !== f.element) return false;
    if (f.tag && !hero.mechanicTags.includes(f.tag)) return false;
    if (f.status && hero.status !== f.status) return false;
    return true;
  }

  function renderHeroCard(hero) {
    const formal = heroFormalName(hero);
    const note = clean(hero.notes).replace(/\s+/g, ' ');
    return `<a class="card card-hover hero-card" href="${heroHref(hero.id)}">
      ${heroThumb(hero, 'lg')}
      <span class="hero-card-main">
        <span class="hero-card-top">
          <span style="min-width:0">
            <span class="hero-card-name" style="display:block">${esc(heroTitle(hero))}</span>
            ${formal ? `<span class="hero-card-formal" style="display:block">${esc(formal)}</span>` : ''}
          </span>
          ${statusBadge(hero.status)}
        </span>
        <span class="hero-card-meta">${elementChip(hero.element)}${hero.className ? `<span class="chip chip-neutral">${esc(hero.className)}</span>` : ''}${hero.acquisition ? `<span class="chip chip-muted">${esc(hero.acquisition)}</span>` : ''}${(hero.builds || []).length ? `<span class="chip chip-gold">${icon('layers', 11)} 配装 ${(hero.builds || []).length} 套</span>` : ''}</span>
        <span class="hero-card-tags">${tagChips(hero.mechanicTags, 5)}</span>
        <span class="hero-card-note" style="display:-webkit-box">${esc(note || '还没有备注。点击卡片进入详情，上传并管理英雄图片资料。')}</span>
      </span>
      ${icon('chevron-right', 18, 'hero-card-arrow')}
    </a>`;
  }

  function renderHeroResultsHtml() {
    const f = filters.heroes;
    const list = sortedByUpdated(state.heroes.filter((hero) => heroMatches(hero, f)));
    const hasFilter = Boolean(clean(f.q) || f.element || f.tag || f.status);
    const activeBits = [];
    if (clean(f.q)) activeBits.push(`关键词「${esc(clean(f.q))}」`);
    if (f.element) activeBits.push(`属性「${esc(f.element)}」`);
    if (f.tag) activeBits.push(`标签「${esc(f.tag)}」`);
    if (f.status) activeBits.push(`状态「${esc(statusLabel(f.status))}」`);
    const summary = `<div class="filter-summary">
      <div>共 <strong>${list.length}</strong> 位英雄${activeBits.length ? ` · ${activeBits.join(' · ')}` : ''}</div>
      ${hasFilter ? `<button class="btn btn-ghost btn-sm" type="button" data-action="clear-hero-filters">${icon('x', 14)}清除筛选</button>` : ''}
    </div>`;
    if (!list.length) {
      if (!state.heroes.length) {
        return summary + `<div class="empty-state">
          <div class="empty-icon">${icon('helmet', 24)}</div>
          <h2 class="empty-title">英雄库还是空的</h2>
          <p class="empty-desc">先创建一位英雄，填写昵称与机制标签；保存后进入详情页，就能上传你自己的英雄资料图片。</p>
          <a class="btn btn-primary" href="#/heroes/new">${icon('plus', 16)}新建英雄</a>
        </div>`;
      }
      return summary + `<div class="empty-state">
        <div class="empty-icon">${icon('search', 24)}</div>
        <h2 class="empty-title">没有符合条件的英雄</h2>
        <p class="empty-desc">搜索会匹配昵称、正式名、机制标签、获取方式、备注与英雄配装。可以换个关键词，或清除筛选后再试。</p>
        <button class="btn btn-secondary" type="button" data-action="clear-hero-filters">清除筛选</button>
      </div>`;
    }
    return summary + `<div class="hero-grid">${list.map(renderHeroCard).join('')}</div>`;
  }

  function renderHeroesPage() {
    const f = filters.heroes;
    return `<div class="page">
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">HERO LIBRARY</div>
          <h1 class="page-title">英雄库</h1>
          <p class="page-subtitle">先记下昵称和基础字段，再点击卡片进入详情：管理英雄图片资料，以及可手动添加的多套配装方案（高配 / 中配 / 低配）与各项属性达标标准。</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-primary" href="#/heroes/new">${icon('plus', 16)}新建英雄</a>
        </div>
      </div>
      <div class="filter-bar">
        <div class="filter-field is-search">
          <label for="hero-q">搜索昵称 / 标签 / 配装 / 备注</label>
          <div class="input-affix">${icon('search', 16)}<input class="input" id="hero-q" type="search" data-filter="heroes.q" value="${esc(f.q)}" placeholder="例如：木飞剑、破甲、高配、速度套…" autocomplete="off"></div>
        </div>
        <div class="filter-field">
          <label for="hero-element">属性</label>
          <select class="select" id="hero-element" data-filter="heroes.element">${optionTags(allHeroElements(), f.element, '全部属性')}</select>
        </div>
        <div class="filter-field">
          <label for="hero-tag">机制标签</label>
          <select class="select" id="hero-tag" data-filter="heroes.tag">${optionTags(allHeroTags(), f.tag, '全部标签')}</select>
        </div>
        <div class="filter-field">
          <label for="hero-status">版本状态</label>
          <select class="select" id="hero-status" data-filter="heroes.status">
            <option value="">全部状态</option>
            ${STATUS_KEYS.map((key) => `<option value="${key}"${f.status === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="hero-results">${renderHeroResultsHtml()}</div>
    </div>`;
  }

  function selectOptions(values, selected, placeholder) {
    const current = clean(selected);
    const list = current && !values.includes(current) ? [...values, current] : values;
    return [`<option value="">${esc(placeholder)}</option>`]
      .concat(list.map((value) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(value)}</option>`))
      .join('');
  }

  function heroFieldBaseValues(field) {
    return field === 'element' ? ELEMENTS : CLASSES;
  }

  function heroCustomFieldValues(field) {
    const base = heroFieldBaseValues(field);
    return uniq(state.heroes.map((hero) => clean(hero[field]))
      .filter((value) => value && value !== HERO_CUSTOM_OPTION && !base.includes(value)))
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }

  function heroSelectOptions(field, selected) {
    const base = heroFieldBaseValues(field);
    const current = clean(selected);
    const custom = heroCustomFieldValues(field);
    if (current && current !== HERO_CUSTOM_OPTION && !base.includes(current) && !custom.includes(current)) custom.push(current);
    custom.sort((a, b) => a.localeCompare(b, 'zh-CN'));
    return [
      `<option value="">未指定</option>`,
      ...base.map((value) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(value)}</option>`),
      custom.length ? `<optgroup label="自定义">${custom.map((value) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(value)}</option>`).join('')}</optgroup>` : '',
      `<option value="${HERO_CUSTOM_OPTION}">自定义…</option>`
    ].join('');
  }

  function heroCustomFieldError(form) {
    for (const [field, label] of [['element', '属性'], ['className', '职业']]) {
      const select = form.querySelector(`[data-hero-custom-select="${field}"]`);
      if (!select || select.value !== HERO_CUSTOM_OPTION) continue;
      const input = form.querySelector(`[data-hero-custom-input="${field}"]`);
      if (!input || !clean(input.value)) {
        return { message: `请填写自定义${label}，或切换回已有选项。`, input };
      }
    }
    return null;
  }

  function handleHeroCustomSelect(select) {
    const field = select.dataset.heroCustomSelect;
    const fieldBox = select.closest('.field');
    const input = fieldBox ? fieldBox.querySelector(`[data-hero-custom-input="${field}"]`) : null;
    if (!input) return;
    const isCustom = select.value === HERO_CUSTOM_OPTION;
    input.classList.toggle('hidden', !isCustom);
    if (isCustom) input.focus();
  }

  function heroFormFields(hero = {}) {
    const tags = Array.isArray(hero.mechanicTags) ? hero.mechanicTags : [];
    const selectedTags = new Set(tags);
    const customTags = tags.filter((tag) => !MECHANIC_TAGS.includes(tag));
    const currentStatus = normalizeStatus(hero.status);
    return `<div class="form-stack">
      <div class="form-section">
        <h3 class="form-section-title">身份与基础字段</h3>
        <div class="form-grid two">
          <div class="field">
            <label class="field-label" for="hero-nickname">昵称 / 外号 <small>必填，用于列表展示与搜索</small></label>
            <input class="input" id="hero-nickname" name="nickname" value="${esc(hero.nickname || '')}" placeholder="例如：木飞剑" required autocomplete="off" autofocus>
          </div>
          <div class="field">
            <label class="field-label" for="hero-name">正式名 <small>可选</small></label>
            <input class="input" id="hero-name" name="name" value="${esc(hero.name || '')}" placeholder="例如：伊赛丽亚" autocomplete="off">
          </div>
          <div class="field">
            <label class="field-label" for="hero-element">属性 <small>可选择或自定义</small></label>
            <select class="select" id="hero-element" name="element" data-hero-custom-select="element">${heroSelectOptions('element', hero.element || '')}</select>
            <input class="input hero-custom-input hidden" id="hero-element-custom" data-hero-custom-input="element" type="text" placeholder="输入自定义属性，例如：无属性" aria-label="自定义属性" autocomplete="off">
          </div>
          <div class="field">
            <label class="field-label" for="hero-class">职业 <small>可选择或自定义</small></label>
            <select class="select" id="hero-class" name="className" data-hero-custom-select="className">${heroSelectOptions('className', hero.className || '')}</select>
            <input class="input hero-custom-input hidden" id="hero-class-custom" data-hero-custom-input="className" type="text" placeholder="输入自定义职业，例如：特殊支援" aria-label="自定义职业" autocomplete="off">
          </div>
          <div class="field">
            <label class="field-label" for="hero-acquisition">获取方式</label>
            <input class="input" id="hero-acquisition" name="acquisition" list="acquisition-options" value="${esc(hero.acquisition || '')}" placeholder="例如：圣约召唤 / 月光缘分" autocomplete="off">
            <datalist id="acquisition-options">${ACQUISITIONS.map((item) => `<option value="${esc(item)}"></option>`).join('')}</datalist>
          </div>
        </div>
      </div>
      <div class="form-section">
        <h3 class="form-section-title">版本与状态</h3>
        <div class="form-grid three">
          <div class="field">
            <label class="field-label" for="hero-status-field">状态</label>
            <select class="select" id="hero-status-field" name="status">
              ${STATUS_KEYS.map((key) => `<option value="${key}"${currentStatus === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="hero-patch">适用版本</label>
            <input class="input" id="hero-patch" name="patchVersion" value="${esc(hero.patchVersion || '')}" placeholder="例如：2026.12">
          </div>
          <div class="field">
            <label class="field-label" for="hero-verified">最后验证日期</label>
            <input class="input" id="hero-verified" name="lastVerified" type="date" value="${esc(hero.lastVerified || '')}">
          </div>
        </div>
      </div>
      <div class="form-section">
        <h3 class="form-section-title">机制标签</h3>
        <div class="tag-picker">
          ${MECHANIC_TAGS.map((tag) => `<label class="check-chip"><input type="checkbox" name="mechanicTags" value="${esc(tag)}"${selectedTags.has(tag) ? ' checked' : ''}><span>${esc(tag)}</span></label>`).join('')}
        </div>
        <div class="field">
          <label class="field-label" for="hero-custom-tags">自定义标签 <small>用逗号分隔，例如：高速、反击队针对</small></label>
          <input class="input" id="hero-custom-tags" name="customTags" value="${esc(customTags.join('、'))}" placeholder="填写列表里没有的标签">
          <p class="field-hint">机制标签会用于搜索、筛选，以及配队页的结构缺口分析。未勾选「反击惩罚」或「禁被动」时，配队分析会提示「无人处理反击」。</p>
        </div>
      </div>
      <div class="form-section">
        <h3 class="form-section-title">备注</h3>
        <div class="field">
          <label class="field-label" for="hero-notes">使用笔记 / 机制说明 <small>可选</small></label>
          <textarea class="textarea" id="hero-notes" name="notes" rows="4" placeholder="例如：技能循环、使用手感、当前版本注意点…">${esc(hero.notes || '')}</textarea>
        </div>
      </div>
    </div>`;
  }

  function readHeroForm(form) {
    const data = new FormData(form);
    const tags = Array.from(form.querySelectorAll('input[name="mechanicTags"]:checked')).map((input) => input.value);
    tags.push(...splitList(data.get('customTags')));
    const readChoice = (field) => {
      const select = form.querySelector(`[data-hero-custom-select="${field}"]`);
      if (select && select.value === HERO_CUSTOM_OPTION) {
        const input = form.querySelector(`[data-hero-custom-input="${field}"]`);
        return clean(input ? input.value : '');
      }
      return clean(data.get(field));
    };
    return {
      nickname: clean(data.get('nickname')),
      name: clean(data.get('name')),
      element: readChoice('element'),
      className: readChoice('className'),
      acquisition: clean(data.get('acquisition')),
      mechanicTags: uniq(tags),
      notes: text(data.get('notes')),
      status: normalizeStatus(data.get('status')),
      patchVersion: clean(data.get('patchVersion')),
      lastVerified: normalizeDate(data.get('lastVerified'))
    };
  }

  function renderHeroNewPage() {
    return `<div class="page">
      <a class="back-link" href="#/heroes">${icon('arrow-left', 15)}返回英雄库</a>
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">NEW HERO</div>
          <h1 class="page-title">新建英雄</h1>
          <p class="page-subtitle">先编辑名称和基础字段。保存后会进入英雄详情页，在那里上传、替换、删除、排序你的英雄资料图片。</p>
        </div>
      </div>
      <form class="card panel" data-form="hero-new" novalidate>
        <div class="form-error" data-form-error role="alert"></div>
        ${heroFormFields({ status: 'current' })}
        <div class="form-actions" style="margin-top:18px">
          <a class="btn btn-ghost" href="#/heroes">取消</a>
          <button class="btn btn-primary" type="submit">${icon('save', 16)}保存并进入详情</button>
        </div>
      </form>
    </div>`;
  }

  function renderHeroBuildCard(hero, plan) {
    const actionButtons = `<div class="hero-tier-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-action="edit-hero-build" data-hero-id="${esc(hero.id)}" data-build-id="${esc(plan.id)}">${icon('edit', 14)}编辑</button>
      <button class="btn btn-danger btn-sm" type="button" data-action="delete-hero-build" data-hero-id="${esc(hero.id)}" data-build-id="${esc(plan.id)}">${icon('trash', 14)}删除</button>
    </div>`;
    const planSets = Array.isArray(plan.sets) ? plan.sets : [];
    const setsHtml = planSets.length
      ? `<div class="hero-tier-set-list">${planSets.map((entry) => {
          const resolved = resolveBuildSet(entry);
          return `<div class="hero-tier-set-item">
            <div class="hero-tier-set-head">
              <span class="pieces-badge"><strong>${resolved.pieces}</strong>件</span>
              <span class="hero-tier-set-name">${esc(resolved.name || '未命名套装')}</span>
              ${resolved.exists ? '' : '<span class="chip chip-orange">快照</span>'}
            </div>
            <div class="hero-tier-set-bonus">${resolved.value ? `${esc(resolved.value)} · ` : ''}${esc(resolved.bonus || '未填写加成描述')}</div>
          </div>`;
        }).join('')}</div>`
      : '<p class="hero-tier-muted">未配置套装组合。</p>';
    const thresholdItems = heroThresholdList(plan.thresholds);
    const thresholdHtml = thresholdItems.length
      ? `<div class="hero-tier-stats">${thresholdItems.map((item) => `<span class="hero-stat-chip">${esc(item)}</span>`).join('')}</div>`
      : '<p class="hero-tier-muted">未填写属性达标标准。</p>';
    const totalPieces = planSets.reduce((sum, entry) => sum + (resolveBuildSet(entry).pieces || 0), 0);
    const piecesClass = totalPieces === 0 ? 'is-empty' : (totalPieces === 6 ? '' : 'is-warn');
    const piecesText = totalPieces === 0 ? '尚未配置套装' : `套装合计 ${totalPieces} / 6 件`;
    return `<article class="card hero-tier-card">
      <div class="hero-tier-head">
        <div class="hero-tier-heading">
          <h3 class="hero-tier-plan-name">${esc(plan.name || '未命名方案')}</h3>
        </div>
        ${actionButtons}
      </div>
      <div class="hero-tier-block">
        <h4 class="hero-tier-block-title">${icon('layers', 13)}套装组合</h4>
        ${setsHtml}
      </div>
      <div class="hero-tier-block">
        <h4 class="hero-tier-block-title">${icon('target', 13)}属性达标标准</h4>
        ${thresholdHtml}
      </div>
      ${clean(plan.notes) ? `<p class="hero-tier-notes">${esc(plan.notes)}</p>` : ''}
      <div class="hero-tier-foot">
        <span class="pieces-meter ${piecesClass}">${icon('layers', 12)}${esc(piecesText)}</span>
      </div>
    </article>`;
  }

  function renderHeroTierSection(hero) {
    const tiersHtml = HERO_TIERS.map((tier) => {
      const plans = getHeroBuildsByTier(hero, tier.key);
      return `<section class="hero-build-column ${tier.cls}">
        <div class="hero-build-column-head">
          <div class="hero-build-column-title">
            <span class="tier-badge ${tier.cls}">${esc(tier.label)}</span>
            <span class="hero-build-count">${plans.length} 套</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-action="add-hero-build" data-hero-id="${esc(hero.id)}" data-tier="${tier.key}">${icon('plus', 14)}添加</button>
        </div>
        <p class="hero-build-column-desc">${esc(tier.summary)}</p>
        ${plans.length
          ? `<div class="hero-build-list">${plans.map((plan) => renderHeroBuildCard(hero, plan)).join('')}</div>`
          : `<p class="hero-tier-empty">还没有${esc(tier.label)}方案。点击「添加」手动创建一套，填写套装组合与属性达标标准。</p>`}
      </section>`;
    }).join('');
    return `<section class="section" id="hero-tier-section">
      <div class="section-head">
        <div>
          <h2 class="section-title">配装方案与属性达标标准</h2>
          <p class="section-desc">可以手动添加多套配装方案，每套选择高配 / 中配 / 低配档位。方案内可添加多组套装（如 4+2、2+2+2）并填写各项属性下限；套装引用套装图鉴后自动显示加成。</p>
        </div>
        <div class="section-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="add-hero-build" data-hero-id="${esc(hero.id)}" data-tier="high">${icon('plus', 14)}添加配装方案</button>
        </div>
      </div>
      <div class="hero-build-grid">${tiersHtml}</div>
    </section>`;
  }

  function renderHeroDetailPage(hero) {
    const teams = teamsUsingHero(hero.id);
    const images = (hero.imageIds || []).map((id) => ({ id, record: imageCache.get(id) || null })).filter((entry) => entry.record || entry.id);
    const galleryHtml = images.length
      ? `<div class="gallery-grid">
          ${images.map((entry, index) => {
            if (!entry.record) {
              return `<figure class="gallery-card">
                <div class="gallery-view"><div class="gallery-missing">图片文件缺失（${esc(entry.id)}）</div></div>
                <figcaption class="gallery-body">
                  <div class="gallery-meta"><span class="gallery-order">#${String(index + 1).padStart(2, '0')}</span><span>缺失</span></div>
                  <div class="gallery-actions"><button class="btn btn-danger btn-sm" type="button" data-action="delete-image" data-hero-id="${esc(hero.id)}" data-image-id="${esc(entry.id)}">${icon('trash', 14)}移除引用</button></div>
                </figcaption>
              </figure>`;
            }
            const img = entry.record;
            return `<figure class="gallery-card">
              <button class="gallery-view" type="button" data-action="open-lightbox" data-hero-id="${esc(hero.id)}" data-image-id="${esc(entry.id)}" aria-label="放大查看第 ${index + 1} 张图片">
                <img src="${img.url}" alt="${esc(img.caption || `${heroTitle(hero)} 图片 ${index + 1}`)}" loading="lazy">
              </button>
              <figcaption class="gallery-body">
                <div class="gallery-meta">
                  <span class="gallery-order">#${String(index + 1).padStart(2, '0')}</span>
                  <span>${esc(img.name || '图片')} · ${formatBytes(img.size)}</span>
                </div>
                <input class="input input-sm gallery-caption" type="text" data-image-caption data-image-id="${esc(entry.id)}" value="${esc(img.caption || '')}" placeholder="添加图片说明，例如：面板 / 装备 / 技能…" aria-label="第 ${index + 1} 张图片的说明">
                <div class="gallery-actions">
                  <button class="btn btn-ghost btn-sm" type="button" data-action="move-image" data-direction="up" data-hero-id="${esc(hero.id)}" data-image-id="${esc(entry.id)}"${index === 0 ? ' disabled' : ''} aria-label="前移">${icon('arrow-up', 14)}前移</button>
                  <button class="btn btn-ghost btn-sm" type="button" data-action="move-image" data-direction="down" data-hero-id="${esc(hero.id)}" data-image-id="${esc(entry.id)}"${index === images.length - 1 ? ' disabled' : ''} aria-label="后移">${icon('arrow-down', 14)}后移</button>
                  <button class="btn btn-ghost btn-sm" type="button" data-action="replace-image" data-hero-id="${esc(hero.id)}" data-image-id="${esc(entry.id)}">${icon('refresh', 14)}替换</button>
                  <button class="btn btn-danger btn-sm" type="button" data-action="delete-image" data-hero-id="${esc(hero.id)}" data-image-id="${esc(entry.id)}">${icon('trash', 14)}删除</button>
                </div>
              </figcaption>
            </figure>`;
          }).join('')}
          <div class="gallery-card gallery-add-card">
            <button class="upload-drop" type="button" data-action="upload-hero-images" data-hero-id="${esc(hero.id)}">
              <span class="upload-icon">${icon('image', 22)}</span>
              <strong>继续添加图片</strong>
              <span>支持一次选择多张，图片会保存在本机 IndexedDB。</span>
            </button>
          </div>
        </div>`
      : `<div class="upload-drop">
          <span class="upload-icon">${icon('image', 24)}</span>
          <strong>还没有图片资料</strong>
          <span>把你自己的英雄面板、装备、技能说明等图片传上来。<br>支持一次选择多张，可添加说明、替换、删除、排序，点击可放大查看。不会内置任何官方图片。</span>
          <button class="btn btn-primary" type="button" data-action="upload-hero-images" data-hero-id="${esc(hero.id)}">${icon('upload', 16)}上传图片</button>
        </div>`;

    const notes = clean(hero.notes);
    return `<div class="page">
      <a class="back-link" href="#/heroes">${icon('arrow-left', 15)}返回英雄库</a>
      <section class="card detail-hero">
        ${heroThumb(hero, 'xl')}
        <div class="detail-identity">
          <div class="eyebrow">HERO PROFILE</div>
          <h1 class="detail-title">${esc(heroTitle(hero))}</h1>
          ${heroFormalName(hero) ? `<p class="detail-formal">${esc(hero.name)}</p>` : ''}
          <div class="detail-tags">
            ${statusBadge(hero.status)}
            ${hero.element ? elementChip(hero.element) : ''}
            ${hero.className ? `<span class="chip chip-neutral">${esc(hero.className)}</span>` : ''}
            ${hero.acquisition ? `<span class="chip chip-muted">${esc(hero.acquisition)}</span>` : ''}
            <span class="chip chip-muted">${icon('image', 12)} ${heroImageCount(hero)} 张图</span>
          </div>
        </div>
        <div class="detail-actions">
          <button class="btn btn-secondary" type="button" data-action="edit-hero" data-hero-id="${esc(hero.id)}">${icon('edit', 15)}编辑资料</button>
          <button class="btn btn-danger" type="button" data-action="delete-hero" data-hero-id="${esc(hero.id)}">${icon('trash', 15)}删除英雄</button>
        </div>
      </section>

      <div class="detail-info">
        <div class="info-item"><span class="info-key">正式名</span><span class="info-value${hero.name ? '' : ' empty'}">${esc(hero.name || '未填写')}</span></div>
        <div class="info-item"><span class="info-key">获取方式</span><span class="info-value${hero.acquisition ? '' : ' empty'}">${esc(hero.acquisition || '未填写')}</span></div>
        <div class="info-item"><span class="info-key">适用版本</span><span class="info-value${hero.patchVersion ? '' : ' empty'}">${esc(hero.patchVersion || '未填写')}</span></div>
        <div class="info-item"><span class="info-key">最后验证</span><span class="info-value">${esc(formatVerified(hero.lastVerified))}</span></div>
      </div>

      <div class="section card panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">机制标签与备注</h2>
            <p class="section-desc">配队页会自动带出这里的标签，用来提示结构性缺口。</p>
          </div>
        </div>
        <div class="tag-row" style="margin-bottom:12px">${tagChips(hero.mechanicTags)}</div>
        <p class="section-desc" style="white-space:pre-wrap">${esc(notes || '暂无备注。')}</p>
      </div>

      ${renderHeroTierSection(hero)}

      <section class="section">
        <div class="section-head">
          <div>
            <h2 class="section-title">英雄图片资料 <span style="color:var(--faint);font-weight:500">（${heroImageCount(hero)}）</span></h2>
            <p class="section-desc">基本信息以你上传的图片呈现。点击图片放大查看；图片说明会自动保存。</p>
          </div>
          <div class="section-actions">
            ${images.length ? `<button class="btn btn-primary btn-sm" type="button" data-action="upload-hero-images" data-hero-id="${esc(hero.id)}">${icon('upload', 15)}上传图片</button>` : ''}
          </div>
        </div>
        ${galleryHtml}
      </section>

      <section class="section card panel related-panel">
        <div class="section-head" style="margin-bottom:4px">
          <div>
            <h2 class="section-title">出场配队</h2>
            <p class="section-desc">引用这位英雄的配队。英雄本体不保存定位，定位写在各自的配队英雄位里。</p>
          </div>
        </div>
        <div class="related-list">
          ${teams.length ? teams.map((team) => `<a class="team-link-chip" href="${teamHref(team.id)}">${icon('swords', 13)}${esc(team.name || '未命名配队')}</a>`).join('') : `<span class="section-desc">还没有配队引用这位英雄。</span>`}
        </div>
      </section>
    </div>`;
  }

  function rankingTierForHero(heroId) {
    return RANK_TIERS.find((tier) => (state.rankings[tier.key] || []).includes(heroId)) || null;
  }

  function renderRankHeroCard(hero) {
    const formal = heroFormalName(hero);
    const metaParts = [formal, hero.element, hero.className].filter(Boolean);
    return `<a class="rank-hero" href="${heroHref(hero.id)}">
      ${heroThumb(hero, 'sm')}
      <span class="rank-hero-copy">
        <strong>${esc(heroTitle(hero))}</strong>
        <small>${esc(metaParts.join(' · ') || '基础信息未填写')}</small>
      </span>
    </a>`;
  }

  function renderRankingsPage() {
    const rankedIds = new Set(rankingHeroIds());
    const rankedCount = rankedIds.size;
    const unrankedCount = state.heroes.length - rankedCount;
    const pageHead = `<div class="page-head">
      <div class="page-head-copy">
        <div class="eyebrow">ROLE RANKING</div>
        <h1 class="page-title">角色排行</h1>
        <p class="page-subtitle">用 T0 / T0.5 / T1 / T2 / T3 五档记录你当前环境里的角色优先级。每位英雄只归入一档；点击「编辑本档」可以添加、移除或调整档位。</p>
      </div>
    </div>`;
    if (!state.heroes.length) {
      return `<div class="page">
        ${pageHead}
        <div class="empty-state">
          <div class="empty-icon">${icon('trending-up', 24)}</div>
          <h2 class="empty-title">还没有可排行的英雄</h2>
          <p class="empty-desc">先到英雄库创建英雄，再回来安排 T0 到 T3 的档位。</p>
          <a class="btn btn-primary" href="#/heroes/new">${icon('plus', 16)}新建英雄</a>
        </div>
      </div>`;
    }
    const tiersHtml = RANK_TIERS.map((tier) => {
      const heroes = (state.rankings[tier.key] || []).map(findHero).filter(Boolean);
      return `<section class="card rank-tier" data-rank-tier="${tier.key}" aria-labelledby="rank-${tier.key}-title">
        <div class="rank-tier-badge" aria-hidden="true">${esc(tier.label)}</div>
        <div class="rank-tier-main">
          <div class="rank-tier-head">
            <div>
              <h2 class="rank-tier-title" id="rank-${tier.key}-title"><span class="rank-tier-label">${esc(tier.label)}</span>${esc(tier.name)}</h2>
              <p class="rank-tier-desc">${esc(tier.desc)}</p>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" data-action="edit-rank-tier" data-tier="${tier.key}">${icon('edit', 14)}编辑本档</button>
          </div>
          ${heroes.length
            ? `<div class="rank-hero-grid">${heroes.map(renderRankHeroCard).join('')}</div>`
            : `<p class="rank-empty">${icon('info', 15)}<span>这一档还没有英雄，点击「编辑本档」添加。</span></p>`}
        </div>
      </section>`;
    }).join('');
    return `<div class="page">
      ${pageHead}
      <div class="rank-summary">
        <div class="rank-summary-count"><strong>${rankedCount}</strong><span>已分档英雄</span></div>
        <div class="rank-summary-count"><strong>${unrankedCount}</strong><span>未分档英雄</span></div>
        <p class="rank-summary-hint">${icon('info', 14)}<span>每位英雄只出现在一个档位；修改后点击保存即可生效。</span></p>
      </div>
      <div class="rank-board">${tiersHtml}</div>
      ${unrankedCount ? `<p class="rank-footnote">${icon('info', 14)}<span>还有 ${unrankedCount} 位英雄尚未分档，可以在对应档位点击「编辑本档」加入。</span></p>` : ''}
    </div>`;
  }

  function updateRankPickCount() {
    const countEl = modalRoot.querySelector('[data-rank-selected-count]');
    if (!countEl) return;
    countEl.textContent = String(modalRoot.querySelectorAll('[data-rank-pick]:checked').length);
  }

  function filterRankPickRows(input) {
    const query = clean(input.value).toLowerCase();
    let visible = 0;
    modalRoot.querySelectorAll('[data-rank-pick-row]').forEach((row) => {
      const match = !query || text(row.dataset.rankSearch).toLowerCase().includes(query);
      row.hidden = !match;
      if (match) visible += 1;
    });
    const noResult = modalRoot.querySelector('[data-rank-noresult]');
    if (noResult) noResult.hidden = visible > 0;
  }

  function openRankTierEditModal(tierKey) {
    const tier = RANK_TIER_MAP[tierKey];
    if (!tier) {
      showToast('排行档位不存在。', 'error');
      return;
    }
    if (!state.heroes.length) {
      showToast('英雄库为空，请先创建英雄。', 'info');
      return;
    }
    const currentIds = new Set(state.rankings[tierKey] || []);
    const heroRows = sortedByUpdated(state.heroes).map((hero) => {
      const current = rankingTierForHero(hero.id);
      const searchText = [heroTitle(hero), heroFormalName(hero), hero.element, hero.className, hero.mechanicTags.join(' ')].join(' ').toLowerCase();
      return `<label class="rank-pick-row" data-rank-pick-row data-rank-search="${esc(searchText)}">
        <input type="checkbox" name="rankPick" value="${esc(hero.id)}" data-rank-pick${currentIds.has(hero.id) ? ' checked' : ''}>
        ${heroThumb(hero, 'sm')}
        <span class="rank-pick-main">
          <span class="rank-pick-name">${esc(heroTitle(hero))}</span>
          <span class="rank-pick-meta">${esc([heroFormalName(hero), hero.element, hero.className].filter(Boolean).join(' · ') || '基础信息未填写')}</span>
        </span>
        ${current ? `<span class="rank-pick-badge" data-rank-tier="${current.key}">${esc(current.label)}${current.key === tierKey ? ' · 本档' : ''}</span>` : ''}
      </label>`;
    }).join('');
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">编辑 ${esc(tier.label)} 排行</h2>
          <p class="modal-subtitle">${esc(tier.name)}：${esc(tier.desc)}</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div class="form-stack">
          <div class="field">
            <label class="field-label" for="rank-search">搜索英雄</label>
            <div class="input-affix">${icon('search', 16)}<input class="input" id="rank-search" type="search" data-rank-search placeholder="搜索昵称 / 正式名 / 属性 / 职业 / 标签" autocomplete="off"></div>
            <p class="field-hint">勾选要放入 ${esc(tier.label)} 档的英雄。勾选其他档位的英雄会把它移到本档；取消勾选会从本档移除。</p>
          </div>
          <div class="rank-pick-list" data-rank-pick-list>${heroRows}</div>
          <p class="field-hint rank-pick-noresult" data-rank-noresult hidden>没有匹配的英雄。</p>
        </div>
      </div>
      <div class="modal-foot">
        <span class="rank-pick-count">已选择 <strong data-rank-selected-count>${currentIds.size}</strong> 位</span>
        <button class="btn btn-ghost" type="button" data-action="modal-cancel">取消</button>
        <button class="btn btn-primary" type="button" data-action="save-rank-tier" data-tier="${esc(tier.key)}">${icon('save', 16)}保存本档</button>
      </div>`, {
      className: 'modal-lg',
      initialFocus: '[data-rank-search]'
    });
  }

  function saveRankTierFromModal(tierKey) {
    const tier = RANK_TIER_MAP[tierKey];
    if (!tier) return;
    const selected = new Set(Array.from(modalRoot.querySelectorAll('[data-rank-pick]:checked')).map((input) => input.value));
    const previousRankings = state.rankings;
    const nextRankings = normalizeRankings(state.rankings);
    const currentTargetOrder = (nextRankings[tierKey] || []).filter((id) => selected.has(id));
    const heroOrder = sortedByUpdated(state.heroes).map((hero) => hero.id);
    const targetIds = [...currentTargetOrder];
    for (const id of heroOrder) {
      if (selected.has(id) && !targetIds.includes(id)) targetIds.push(id);
    }
    for (const item of RANK_TIERS) {
      if (item.key === tierKey) nextRankings[item.key] = targetIds;
      else nextRankings[item.key] = nextRankings[item.key].filter((id) => !selected.has(id));
    }
    state.rankings = nextRankings;
    if (!persistState()) {
      state.rankings = previousRankings;
      return;
    }
    const count = nextRankings[tierKey].length;
    closeModal();
    refreshPage({ preserveScroll: true, chrome: true });
    showToast(`已保存 ${tier.label} 排行：${count} 位英雄。`, 'success', 3200);
  }

  function openHeroEditModal(heroId) {
    const hero = findHero(heroId);
    if (!hero) {
      showToast('英雄不存在，可能已被删除。', 'error');
      return;
    }
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">编辑英雄资料</h2>
          <p class="modal-subtitle">${esc(heroTitle(hero))} · 图片不会受此处编辑影响</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <form data-form="hero-edit" data-hero-id="${esc(hero.id)}" novalidate>
        <div class="modal-body">
          <div class="form-error" data-form-error role="alert"></div>
          ${heroFormFields(hero)}
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="modal-cancel">取消</button>
          <button class="btn btn-primary" type="submit" data-save-button>${icon('save', 16)}确定保存</button>
        </div>
      </form>`, { className: 'modal-lg', staticBackdrop: true });
  }

  function heroTierLiveSetHtml(entry) {
    const resolved = resolveBuildSet(entry);
    return `<b>${esc(resolved.name || '未命名套装')} · ${resolved.pieces} 件</b>
      <span class="hero-tier-set-bonus">${resolved.value ? `${esc(resolved.value)} · ` : ''}${esc(resolved.bonus || '未填写加成描述')}${resolved.exists ? '' : '（图鉴中已移除，使用快照）'}</span>`;
  }

  function heroTierPiecesInfo(draft) {
    let total = 0;
    for (const entry of (draft.sets || [])) {
      if (!entry) continue;
      total += resolveBuildSet(entry).pieces || 0;
    }
    return {
      total,
      cls: total === 0 ? 'is-empty' : (total === 6 ? '' : 'is-warn'),
      text: total === 0
        ? '尚未配置套装'
        : (total === 6 ? '套装件数合计 6 / 6' : `套装件数合计 ${total} / 6 · 通常需要 6 件装备`)
    };
  }

  function renderHeroTierPiecesMeter(draft) {
    const info = heroTierPiecesInfo(draft);
    return `<span class="pieces-meter hero-tier-total ${info.cls}" data-hero-tier-total>${icon('layers', 13)}${esc(info.text)}</span>`;
  }

  function updateHeroTierPiecesMeter() {
    if (!heroTierEditor) return;
    const meter = document.querySelector('#hero-tier-form [data-hero-tier-total]');
    if (!meter) return;
    const info = heroTierPiecesInfo(heroTierEditor.draft);
    meter.className = `pieces-meter hero-tier-total ${info.cls}`;
    meter.innerHTML = `${icon('layers', 13)}${esc(info.text)}`;
  }

  function renderHeroTierSetRows(draft) {
    return (draft.sets || []).map((entry, index) => {
      const mode = !entry ? 'none' : (entry.setId ? 'catalog' : 'manual');
      const options = [
        `<option value=""${mode === 'none' ? ' selected' : ''}>请选择套装…</option>`,
        `<option value="__manual__"${mode === 'manual' ? ' selected' : ''}>手动填写套装</option>`,
        ...state.sets.map((set) => `<option value="${esc(set.id)}"${entry && entry.setId === set.id ? ' selected' : ''}>${esc(set.name)} · ${set.pieces} 件${set.value ? ` · ${esc(set.value)}` : ''}</option>`),
        entry && entry.setId && !findSet(entry.setId) ? `<option value="${esc(entry.setId)}" selected>已删除的套装（使用快照）</option>` : ''
      ].join('');
      const manualPieces = entry && entry.pieces === 4 ? '4' : '2';
      return `<div class="hero-tier-set-row" data-hero-set-row="${index}">
        <div class="hero-tier-set-row-head">
          <span class="hero-tier-set-slot">套装 ${index + 1}</span>
          <select class="select select-sm hero-tier-set-select" data-hero-set-select="${index}" aria-label="套装 ${index + 1} 选择">${options}</select>
          <button class="btn btn-ghost btn-sm hero-tier-set-remove" type="button" data-action="remove-hero-build-set" data-set-index="${index}" aria-label="移除套装 ${index + 1}" title="移除这组套装">${icon('x', 14)}</button>
        </div>
        <div class="hero-tier-set-manual${mode === 'manual' ? '' : ' hidden'}" data-hero-set-manual="${index}">
          <input class="input input-sm" data-hero-set-name="${index}" value="${esc(entry && mode === 'manual' ? entry.name : '')}" placeholder="手动填写套装名称" autocomplete="off" aria-label="套装 ${index + 1} 名称">
          <select class="select select-sm" data-hero-set-pieces="${index}" aria-label="套装 ${index + 1} 件数">
            <option value="2"${manualPieces !== '4' ? ' selected' : ''}>2 件</option>
            <option value="4"${manualPieces === '4' ? ' selected' : ''}>4 件</option>
          </select>
          <input class="input input-sm hero-tier-set-bonus-input" data-hero-set-bonus="${index}" value="${esc(entry && mode === 'manual' ? entry.bonus : '')}" placeholder="加成描述（可选）" autocomplete="off" aria-label="套装 ${index + 1} 加成描述">
        </div>
        <div class="hero-tier-set-live${mode === 'catalog' ? '' : ' hidden'}" data-hero-set-live="${index}">${mode === 'catalog' ? heroTierLiveSetHtml(entry) : ''}</div>
      </div>`;
    }).join('');
  }

  function renderHeroTierSetList(focusIndex) {
    if (!heroTierEditor) return;
    const list = document.querySelector('#hero-tier-form .hero-tier-set-list-edit');
    if (!list) return;
    list.innerHTML = renderHeroTierSetRows(heroTierEditor.draft);
    updateHeroTierPiecesMeter();
    if (focusIndex !== undefined && focusIndex >= 0) {
      const select = list.querySelector(`[data-hero-set-select="${focusIndex}"]`);
      if (select) select.focus();
    }
  }

  function addHeroTierSetRow() {
    if (!heroTierEditor) return;
    if (!Array.isArray(heroTierEditor.draft.sets)) heroTierEditor.draft.sets = [];
    heroTierEditor.draft.sets.push(null);
    renderHeroTierSetList(heroTierEditor.draft.sets.length - 1);
  }

  function removeHeroTierSetRow(index) {
    if (!heroTierEditor || !Array.isArray(heroTierEditor.draft.sets)) return;
    if (!Number.isInteger(index) || index < 0 || index >= heroTierEditor.draft.sets.length) return;
    heroTierEditor.draft.sets.splice(index, 1);
    renderHeroTierSetList();
  }

  function updateHeroTierSetRow(index) {
    if (!heroTierEditor) return;
    const row = document.querySelector(`#hero-tier-form [data-hero-set-row="${index}"]`);
    if (!row) return;
    const entry = heroTierEditor.draft.sets[index] || null;
    const manualBox = row.querySelector('.hero-tier-set-manual');
    const liveBox = row.querySelector('.hero-tier-set-live');
    const isManual = Boolean(entry && !entry.setId);
    const isCatalog = Boolean(entry && entry.setId);
    manualBox.classList.toggle('hidden', !isManual);
    liveBox.classList.toggle('hidden', !isCatalog);
    if (isManual) {
      const nameInput = row.querySelector('[data-hero-set-name]');
      const piecesSelect = row.querySelector('[data-hero-set-pieces]');
      const bonusInput = row.querySelector('[data-hero-set-bonus]');
      if (nameInput) nameInput.value = entry.name || '';
      if (piecesSelect) piecesSelect.value = entry.pieces === 4 ? '4' : '2';
      if (bonusInput) bonusInput.value = entry.bonus || '';
    }
    if (isCatalog) liveBox.innerHTML = heroTierLiveSetHtml(entry);
    updateHeroTierPiecesMeter();
  }

  function handleHeroTierChange(element) {
    if (!heroTierEditor) return false;
    const draft = heroTierEditor.draft;
    if (element.matches('[data-hero-build-tier]')) {
      if (element.checked) draft.tier = element.value;
      return true;
    }
    if (element.matches('[data-hero-set-select]')) {
      const index = Number(element.dataset.heroSetSelect);
      const value = element.value;
      const previous = draft.sets[index] || null;
      if (!value) {
        draft.sets[index] = null;
      } else if (value === '__manual__') {
        draft.sets[index] = previous
          ? { ...previous, setId: null }
          : { setId: null, name: '', pieces: 2, bonus: '', value: '' };
      } else {
        const set = findSet(value);
        draft.sets[index] = set
          ? { setId: set.id, name: set.name, pieces: set.pieces, bonus: set.bonus, value: set.value }
          : { ...(previous || {}), setId: value, name: previous?.name || '', pieces: previous?.pieces || 2, bonus: previous?.bonus || '', value: previous?.value || '' };
      }
      updateHeroTierSetRow(index);
      return true;
    }
    if (element.matches('[data-hero-set-pieces]')) {
      const index = Number(element.dataset.heroSetPieces);
      const entry = draft.sets[index];
      if (entry) entry.pieces = Number(element.value) === 4 ? 4 : 2;
      updateHeroTierPiecesMeter();
      return true;
    }
    return false;
  }

  function updateHeroTierDraftFromControl(element) {
    if (!heroTierEditor) return;
    const draft = heroTierEditor.draft;
    const dataset = element.dataset;
    if (dataset.heroTierField !== undefined) {
      draft[dataset.heroTierField] = element.value;
      return;
    }
    if (dataset.heroThreshold !== undefined) {
      const key = dataset.heroThreshold;
      draft.thresholds[key] = key === 'other' ? element.value : (element.value === '' ? null : toNumberOrNull(element.value));
      return;
    }
    if (dataset.heroSetName !== undefined) {
      const entry = draft.sets[Number(dataset.heroSetName)];
      if (entry && !entry.setId) entry.name = element.value;
      return;
    }
    if (dataset.heroSetBonus !== undefined) {
      const entry = draft.sets[Number(dataset.heroSetBonus)];
      if (entry && !entry.setId) entry.bonus = element.value;
    }
  }

  function renderHeroTierModal(hero, draft, editing) {
    const thresholdFieldsHtml = HERO_THRESHOLD_FIELDS.map((field) => {
      const rawValue = draft.thresholds ? draft.thresholds[field.key] : '';
      const value = rawValue === null || rawValue === undefined ? '' : rawValue;
      const attrs = field.type === 'number'
        ? 'type="number" inputmode="decimal" min="0" step="any"'
        : 'type="text"';
      const inputHtml = `<input class="input" id="hero-tier-${field.key}" ${attrs} data-hero-threshold="${field.key}" value="${esc(value)}" placeholder="${esc(field.placeholder)}" autocomplete="off">`;
      return `<div class="threshold-field">
        <label for="hero-tier-${field.key}">${field.key === 'other' ? esc(field.label) : `${esc(field.label)} ≥`}</label>
        ${field.suffix ? `<div class="input-affix has-suffix">${inputHtml}<span class="input-suffix">${esc(field.suffix)}</span></div>` : inputHtml}
      </div>`;
    }).join('');
    const tierOptions = HERO_TIERS.map((tier) => `<label class="check-chip">
      <input type="radio" name="heroBuildTier" value="${esc(tier.key)}" data-hero-build-tier${draft.tier === tier.key ? ' checked' : ''}>
      <span>${esc(tier.label)}</span>
    </label>`).join('');
    return `<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">${editing ? '编辑' : '添加'}配装方案</h2>
          <p class="modal-subtitle">${esc(heroTitle(hero))} · 可手动添加多套方案，并选择高配 / 中配 / 低配档位</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <form id="hero-tier-form" data-form="hero-tier-edit" data-hero-id="${esc(hero.id)}" novalidate>
        <div class="modal-body">
          <div class="form-error" data-form-error role="alert"></div>
          <div class="form-stack">
            <div class="form-section">
              <h3 class="form-section-title">方案信息</h3>
              <div class="field">
                <span class="field-label">配装档位 <small>保存后会归类到所选档位，同一档可以有多套方案</small></span>
                <div class="tag-picker" role="radiogroup" aria-label="配装档位">${tierOptions}</div>
              </div>
              <div class="field">
                <label class="field-label" for="hero-tier-name">方案名称 <small>可选，留空会自动命名；例如：先手速攻 / 后手反打</small></label>
                <input class="input" id="hero-tier-name" data-hero-tier-field="name" value="${esc(draft.name || '')}" placeholder="给这套方案起个名字" autocomplete="off">
              </div>
            </div>
            <div class="form-section">
              <h3 class="form-section-title">套装组合</h3>
              <p class="field-hint">按需添加多组套装（如 4+2 或 2+2+2）。选择图鉴套装会自动显示加成；也可以改为手动填写。</p>
              <div class="hero-tier-set-list hero-tier-set-list-edit">${renderHeroTierSetRows(draft)}</div>
              <div class="hero-tier-set-actions">
                <button class="btn btn-ghost btn-sm" type="button" data-action="add-hero-build-set">${icon('plus', 14)}添加套装组合</button>
                ${renderHeroTierPiecesMeter(draft)}
              </div>
            </div>
            <div class="form-section">
              <h3 class="form-section-title">各项属性达标标准</h3>
              <p class="field-hint">数值表示面板下限（≥）。全部留空表示这套方案不设该项要求。</p>
              <div class="hero-threshold-grid">${thresholdFieldsHtml}</div>
            </div>
            <div class="form-section">
              <h3 class="form-section-title">备注</h3>
              <div class="field">
                <label class="field-label" for="hero-tier-notes">配装思路 / 替换建议 <small>可选</small></label>
                <textarea class="textarea" id="hero-tier-notes" data-hero-tier-field="notes" rows="3" placeholder="例如：先保证速度线，再补效果命中；缺少某套装时的替换…">${esc(draft.notes || '')}</textarea>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="modal-cancel">取消</button>
          <button class="btn btn-primary" type="submit">${icon('save', 16)}保存配装方案</button>
        </div>
      </form>`;
  }

  function openHeroTierModal(heroId, buildId = '', defaultTier = 'high') {
    const hero = findHero(heroId);
    if (!hero) {
      showToast('英雄不存在，可能已被删除。', 'error');
      return;
    }
    let existing = null;
    if (buildId) {
      existing = getHeroBuildById(hero, buildId);
      if (!existing) {
        showToast('配装方案不存在，可能已被删除。', 'error');
        return;
      }
    }
    const tierKey = existing
      ? existing.tier
      : (HERO_TIER_ORDER.includes(defaultTier) ? defaultTier : 'high');
    heroTierEditor = {
      heroId: hero.id,
      buildId: existing ? existing.id : null,
      draft: existing ? heroTierDraftFromBuild(existing) : emptyHeroTierDraft(tierKey)
    };
    openModal(renderHeroTierModal(hero, heroTierEditor.draft, Boolean(existing)), {
      className: 'modal-lg hero-tier-modal',
      staticBackdrop: true,
      initialFocus: '[data-hero-tier-field="name"]',
      onClose: () => { heroTierEditor = null; }
    });
  }

  function heroBuildSuggestedName(hero, tierKey, excludeId) {
    const tier = heroTierMeta(tierKey);
    const takenNames = new Set((hero.builds || [])
      .filter((build) => build.id !== excludeId)
      .map((build) => clean(build.name)));
    let index = 1;
    while (takenNames.has(`${tier.label}方案 ${index}`)) index += 1;
    return `${tier.label}方案 ${index}`;
  }

  function saveHeroTierFromForm(form) {
    if (!heroTierEditor) return;
    clearFormError(form);
    const hero = findHero(heroTierEditor.heroId);
    if (!hero) {
      closeModal();
      showToast('英雄不存在，可能已被删除。', 'error');
      return;
    }
    const draft = heroTierEditor.draft;
    const tier = heroTierMeta(draft.tier);
    const sets = (draft.sets || []).filter(Boolean).map((entry) => normalizeBuildSet(entry))
      .filter((entry) => entry.setId || clean(entry.name) || clean(entry.bonus));
    const thresholds = normalizeHeroTierThresholds(draft.thresholds);
    const existing = heroTierEditor.buildId ? getHeroBuildById(hero, heroTierEditor.buildId) : null;
    if (heroTierEditor.buildId && !existing) {
      closeModal();
      showToast('配装方案不存在，可能已被删除。', 'error');
      return;
    }
    const hasContent = Boolean(
      sets.length
      || heroThresholdList(thresholds).length
      || clean(draft.notes)
    );
    let buildName = clean(draft.name);
    if (!buildName && !hasContent) {
      const message = '请至少填写方案名称、套装组合、一项属性达标标准或备注，再保存这套方案。';
      setFormError(form, message, form.querySelector('[data-hero-tier-field="name"]'));
      showToast(message, 'warning', 4200);
      return;
    }
    if (!buildName) buildName = heroBuildSuggestedName(hero, tier.key, existing ? existing.id : null);
    const now = isoNow();
    const next = normalizeHeroBuild({
      ...draft,
      name: buildName,
      tier: tier.key,
      sets,
      thresholds,
      updatedAt: now
    });
    if (existing) {
      next.id = existing.id;
      next.createdAt = existing.createdAt;
    } else {
      next.createdAt = now;
    }
    next.updatedAt = now;
    const previousBuilds = hero.builds;
    const previousUpdatedAt = hero.updatedAt;
    const nextBuilds = (hero.builds || []).filter((build) => build.id !== next.id);
    nextBuilds.push(next);
    hero.builds = sortHeroBuildList(nextBuilds);
    hero.updatedAt = isoNow();
    if (!persistState()) {
      hero.builds = previousBuilds;
      hero.updatedAt = previousUpdatedAt;
      return;
    }
    closeModal();
    refreshPage({ preserveScroll: true, chrome: true });
    showToast(`${tier.label}方案已保存。`, 'success');
  }

  async function deleteHeroTier(heroId, buildId) {
    const hero = findHero(heroId);
    if (!hero) return;
    const build = getHeroBuildById(hero, buildId);
    if (!build) return;
    const tier = heroTierMeta(build.tier);
    const confirmed = await confirmDialog({
      title: `删除${tier.label}方案？`,
      message: `「${heroTitle(hero)}」的${tier.label}方案（${build.name || '未命名方案'}）会被移除，里面的套装与属性达标标准也会一起删除。`,
      confirmText: '删除方案',
      tone: 'danger'
    });
    if (!confirmed) return;
    const previousBuilds = hero.builds;
    const previousUpdatedAt = hero.updatedAt;
    hero.builds = (hero.builds || []).filter((item) => item.id !== build.id);
    hero.updatedAt = isoNow();
    if (!persistState()) {
      hero.builds = previousBuilds;
      hero.updatedAt = previousUpdatedAt;
      return;
    }
    refreshPage({ preserveScroll: true, chrome: true });
    showToast(`${tier.label}方案已删除。`, 'success');
  }

  function saveNewHeroFromForm(form) {
    clearFormError(form);
    const data = readHeroForm(form);
    if (!data.nickname) {
      setFormError(form, '请填写昵称 / 外号。昵称是列表展示和搜索时优先使用的名称。', form.querySelector('[name="nickname"]'));
      return;
    }
    const customError = heroCustomFieldError(form);
    if (customError) {
      setFormError(form, customError.message, customError.input);
      return;
    }
    const now = isoNow();
    const hero = normalizeHero({
      id: newId('hero'), ...data, imageIds: [], createdAt: now, updatedAt: now
    });
    state.heroes.push(hero);
    if (!persistState()) {
      state.heroes.pop();
      return;
    }
    showToast('英雄已创建，现在可以在详情页上传图片资料。', 'success');
    navigate(heroHref(hero.id));
  }

  function saveHeroEditFromForm(form) {
    clearFormError(form);
    const heroId = form.dataset.heroId;
    const hero = findHero(heroId);
    if (!hero) {
      closeModal();
      showToast('英雄不存在，可能已被删除。', 'error');
      return;
    }
    const data = readHeroForm(form);
    if (!data.nickname) {
      setFormError(form, '请填写昵称 / 外号。', form.querySelector('[name="nickname"]'));
      return;
    }
    const customError = heroCustomFieldError(form);
    if (customError) {
      setFormError(form, customError.message, customError.input);
      return;
    }
    const previous = deepClone(hero);
    Object.assign(hero, data, { updatedAt: isoNow() });
    if (!persistState()) {
      state.heroes = state.heroes.map((item) => (item.id === heroId ? previous : item));
      return;
    }
    closeModal();
    refreshPage({ preserveScroll: true, chrome: true });
    showToast('英雄资料已保存。', 'success');
  }

  function newImageRecord(file, heroId) {
    const now = isoNow();
    const mime = normalizeImageMime(file.type);
    return {
      id: newId('img'),
      heroId,
      blob: file,
      mime,
      name: file.name || '未命名图片',
      size: file.size,
      caption: '',
      createdAt: now,
      updatedAt: now
    };
  }

  async function uploadHeroImages(heroId, files) {
    const hero = findHero(heroId);
    if (!hero) {
      showToast('英雄不存在，无法上传图片。', 'error');
      return;
    }
    if (!mediaAvailable) {
      showToast('图片存储（IndexedDB）当前不可用，无法上传图片。请检查浏览器隐私设置后重试。', 'error', 5200);
      return;
    }
    const accepted = [];
    const rejected = [];
    for (const file of files) {
      const error = validateImageFile(file);
      if (error) rejected.push(`${file.name || '图片'}：${error}`);
      else accepted.push(file);
    }
    if (rejected.length) {
      showToast(`${rejected.length} 个文件未上传：${rejected[0]}${rejected.length > 1 ? ' 等' : ''}`, 'warning', 5200);
    }
    if (!accepted.length) return;
    const records = accepted.map((file) => newImageRecord(file, heroId));
    try {
      await dbPutImages(records);
    } catch (error) {
      console.error(error);
      mediaAvailable = false;
      showToast('图片写入本机失败，请检查浏览器存储空间后重试。', 'error', 5200);
      return;
    }
    const previousImageIds = hero.imageIds.slice();
    const previousUpdatedAt = hero.updatedAt;
    for (const record of records) {
      imageCache.set(record.id, { ...record, url: URL.createObjectURL(record.blob) });
      hero.imageIds.push(record.id);
    }
    hero.updatedAt = isoNow();
    if (!persistState()) {
      hero.imageIds = previousImageIds;
      hero.updatedAt = previousUpdatedAt;
      for (const record of records) {
        const cached = imageCache.get(record.id);
        if (cached && cached.url) URL.revokeObjectURL(cached.url);
        imageCache.delete(record.id);
        dbDeleteImage(record.id).catch(() => {});
      }
      return;
    }
    refreshPage({ preserveScroll: true, chrome: true });
    showToast(`已添加 ${records.length} 张图片。`, 'success');
  }

  async function replaceHeroImage(heroId, imageId, file) {
    const error = validateImageFile(file);
    if (error) {
      showToast(error, 'warning');
      return;
    }
    const hero = findHero(heroId);
    const record = imageCache.get(imageId);
    if (!hero || !record || !hero.imageIds.includes(imageId)) {
      showToast('找不到要替换的图片。', 'error');
      return;
    }
    if (!mediaAvailable) {
      showToast('图片存储当前不可用，无法替换图片。', 'error');
      return;
    }
    const oldRecord = { ...record };
    const newRecord = {
      ...stripImageForStore(record),
      blob: file,
      mime: normalizeImageMime(file.type),
      name: file.name || record.name || '未命名图片',
      size: file.size,
      updatedAt: isoNow()
    };
    try {
      await dbPutImage(newRecord);
    } catch (dbError) {
      console.error(dbError);
      showToast('替换图片失败，原图片仍然保留。', 'error');
      return;
    }
    if (record.url) URL.revokeObjectURL(record.url);
    imageCache.set(imageId, { ...newRecord, url: URL.createObjectURL(file) });
    const previousUpdatedAt = hero.updatedAt;
    hero.updatedAt = isoNow();
    if (!persistState()) {
      hero.updatedAt = previousUpdatedAt;
      // The new blob is already in IndexedDB. Put the old one back so the UI and storage stay aligned.
      try {
        await dbPutImage(oldRecord);
        const current = imageCache.get(imageId);
        if (current && current.url) URL.revokeObjectURL(current.url);
        imageCache.set(imageId, { ...oldRecord, url: URL.createObjectURL(oldRecord.blob) });
      } catch (restoreError) {
        console.error(restoreError);
      }
      return;
    }
    refreshPage({ preserveScroll: true, chrome: true });
    showToast('图片已替换。', 'success');
  }

  async function deleteHeroImage(heroId, imageId) {
    const hero = findHero(heroId);
    if (!hero) return;
    const record = imageCache.get(imageId);
    const otherHeroUses = state.heroes.some((item) => item.id !== heroId && item.imageIds.includes(imageId));
    const label = heroTitle(hero);
    const message = otherHeroUses
      ? `这张图片还被其他英雄引用。只会从「${label}」的图片列表中移除，不会删除图片文件。`
      : `会从「${label}」的图片列表中移除，并删除本机保存的图片文件。此操作不可撤销。`;
    const confirmed = await confirmDialog({
      title: '删除这张图片？',
      message,
      confirmText: '删除图片',
      tone: 'danger'
    });
    if (!confirmed) return;
    if (!otherHeroUses) {
      try {
        await dbDeleteImage(imageId);
      } catch (error) {
        console.error(error);
        showToast('删除图片文件失败，请稍后重试。', 'error');
        return;
      }
      if (record && record.url) URL.revokeObjectURL(record.url);
      imageCache.delete(imageId);
    }
    const previousUpdatedAt = hero.updatedAt;
    const previousImageIds = hero.imageIds.slice();
    hero.imageIds = hero.imageIds.filter((id) => id !== imageId);
    hero.updatedAt = isoNow();
    if (!persistState()) {
      hero.imageIds = previousImageIds;
      hero.updatedAt = previousUpdatedAt;
      return;
    }
    refreshPage({ preserveScroll: true, chrome: true });
    showToast('图片已删除。', 'success');
  }

  function moveHeroImage(heroId, imageId, direction) {
    const hero = findHero(heroId);
    if (!hero) return;
    const index = hero.imageIds.indexOf(imageId);
    const target = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= hero.imageIds.length) return;
    const previousImageIds = hero.imageIds.slice();
    const previousUpdatedAt = hero.updatedAt;
    [hero.imageIds[index], hero.imageIds[target]] = [hero.imageIds[target], hero.imageIds[index]];
    hero.updatedAt = isoNow();
    if (!persistState()) {
      hero.imageIds = previousImageIds;
      hero.updatedAt = previousUpdatedAt;
      return;
    }
    refreshPage({ preserveScroll: true, chrome: true });
  }

  async function saveImageCaption(input) {
    const imageId = input.dataset.imageId;
    const record = imageCache.get(imageId);
    if (!record) {
      input.value = '';
      showToast('图片文件缺失，无法保存说明。', 'error');
      return;
    }
    const nextCaption = input.value;
    if (nextCaption === (record.caption || '')) return;
    const previousCaption = record.caption || '';
    record.caption = nextCaption;
    record.updatedAt = isoNow();
    try {
      await dbPutImage(record);
      showToast('图片说明已保存。', 'success', 2200);
    } catch (error) {
      console.error(error);
      record.caption = previousCaption;
      input.value = previousCaption;
      showToast('保存图片说明失败，请重试。', 'error');
    }
  }

  function collectHeroImageIdsForDeletion(hero) {
    const otherRefs = new Set(
      state.heroes.filter((item) => item.id !== hero.id).flatMap((item) => item.imageIds)
    );
    const ids = uniq([
      ...hero.imageIds,
      ...Array.from(imageCache.values()).filter((record) => record.heroId === hero.id).map((record) => record.id)
    ]);
    return ids.filter((id) => !otherRefs.has(id));
  }

  async function deleteHero(heroId) {
    const hero = findHero(heroId);
    if (!hero) return;
    const teams = teamsUsingHero(heroId);
    const imageIds = collectHeroImageIdsForDeletion(hero);
    const wasRanked = rankingHeroIds().includes(heroId);
    const messageParts = [`英雄「${heroTitle(hero)}」将从英雄库中删除。`];
    if (imageIds.length) messageParts.push(`同时删除 ${imageIds.length} 张仅属于该英雄的图片文件。`);
    if (wasRanked) messageParts.push('该英雄在角色排行中的档位也会被移除。');
    if (teams.length) messageParts.push(`${teams.length} 支配队中该英雄的位置会被清空（定位与出手顺序保留），需要重新选择英雄。`);
    const confirmed = await confirmDialog({
      title: '删除英雄？',
      message: messageParts.join('\n'),
      confirmText: '删除英雄',
      tone: 'danger'
    });
    if (!confirmed) return;

    const previousHeroes = state.heroes;
    const previousTeams = state.teams;
    const previousRankings = state.rankings;
    const now = isoNow();
    state.heroes = state.heroes.filter((item) => item.id !== heroId);
    const nextRankings = normalizeRankings(state.rankings);
    for (const tier of RANK_TIERS) nextRankings[tier.key] = nextRankings[tier.key].filter((id) => id !== heroId);
    state.rankings = nextRankings;
    state.teams = state.teams.map((team) => {
      if (!team.slots.some((slot) => slot.heroId === heroId)) return team;
      const next = normalizeTeam({
        ...team,
        slots: team.slots.map((slot) => (slot.heroId === heroId ? { ...slot, heroId: '' } : slot)),
        updatedAt: now
      });
      next.createdAt = team.createdAt;
      next.updatedAt = now;
      return next;
    });
    if (!persistState()) {
      state.heroes = previousHeroes;
      state.teams = previousTeams;
      state.rankings = previousRankings;
      return;
    }

    let failedImages = 0;
    for (const id of imageIds) {
      const record = imageCache.get(id);
      try {
        await dbDeleteImage(id);
      } catch (error) {
        console.error(error);
        failedImages += 1;
      }
      if (record && record.url) URL.revokeObjectURL(record.url);
      imageCache.delete(id);
    }
    navigate('#/heroes');
    showToast(failedImages ? `英雄已删除；有 ${failedImages} 张图片文件未能从本机清除。` : '英雄已删除。', failedImages ? 'warning' : 'success', failedImages ? 5000 : 3200);
  }

  /* ------------------------------------------------------------------------
     Set catalog
     ------------------------------------------------------------------------ */

  function setSearchText(set) {
    return [
      set.name, set.statType, set.bonus, set.value, set.roleNotes, set.tags.join(' '),
      set.patchVersion, statusLabel(set.status), `${set.pieces}件`
    ].join(' ');
  }

  function setMatches(set, f) {
    if (f.q && !matchesQuery(setSearchText(set), f.q)) return false;
    if (f.pieces && String(set.pieces) !== String(f.pieces)) return false;
    if (f.statType && set.statType !== f.statType) return false;
    if (f.tag && !set.tags.includes(f.tag)) return false;
    if (f.status && set.status !== f.status) return false;
    return true;
  }

  function renderSetCard(set) {
    return `<article class="card card-hover set-card">
      <div class="set-card-head">
        <div class="set-title-wrap">
          <h3 class="set-name">${esc(set.name || '未命名套装')}</h3>
          <span class="pieces-badge"><strong>${set.pieces}</strong>件套</span>
          <span class="chip chip-${tagTone(set.statType)}">${esc(set.statType)}</span>
        </div>
      </div>
      <div class="set-stat-row">
        <span class="set-value">${esc(set.value || '未填写数值')}</span>
      </div>
      <p class="set-bonus">${esc(set.bonus || '未填写属性加成描述。')}</p>
      <p class="set-role">${esc(set.roleNotes || '暂无适用定位或备注。')}</p>
      <div class="tag-row">${tagChips(set.tags)}</div>
      <div class="set-foot">
        <div class="meta-line">
          ${statusBadge(set.status)}
          <span class="meta-item">${esc(set.patchVersion || '未填写版本')}</span>
          <span class="meta-item">最后验证 ${esc(formatVerified(set.lastVerified))}</span>
        </div>
        <div class="set-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-action="edit-set" data-set-id="${esc(set.id)}">${icon('edit', 14)}编辑</button>
          <button class="btn btn-danger btn-sm" type="button" data-action="delete-set" data-set-id="${esc(set.id)}">${icon('trash', 14)}删除</button>
        </div>
      </div>
    </article>`;
  }

  function renderSetResultsHtml() {
    const f = filters.sets;
    const list = state.sets
      .filter((set) => setMatches(set, f))
      .sort((a, b) => a.pieces - b.pieces || text(a.name).localeCompare(text(b.name), 'zh-CN'));
    const hasFilter = Boolean(clean(f.q) || f.pieces || f.statType || f.tag || f.status);
    const summary = `<div class="filter-summary">
      <div>共 <strong>${list.length}</strong> 个套装${hasFilter ? ' · 已应用筛选' : ''}</div>
      ${hasFilter ? `<button class="btn btn-ghost btn-sm" type="button" data-action="clear-set-filters">${icon('x', 14)}清除筛选</button>` : ''}
    </div>`;
    if (!list.length) {
      if (!state.sets.length) {
        return summary + `<div class="empty-state">
          <div class="empty-icon">${icon('layers', 24)}</div>
          <h2 class="empty-title">套装图鉴还是空的</h2>
          <p class="empty-desc">把常用套装的件数、加成描述和具体数值收进来。配队编辑时，可以从图鉴里速查并直接引用套装。</p>
          <button class="btn btn-primary" type="button" data-action="new-set">${icon('plus', 16)}新增套装</button>
        </div>`;
      }
      return summary + `<div class="empty-state">
        <div class="empty-icon">${icon('search', 24)}</div>
        <h2 class="empty-title">没有符合条件的套装</h2>
        <p class="empty-desc">可以按套装名、效果关键词、件数、属性类型或标签检索。清除筛选后再看看。</p>
        <button class="btn btn-secondary" type="button" data-action="clear-set-filters">清除筛选</button>
      </div>`;
    }
    return summary + `<div class="set-grid">${list.map(renderSetCard).join('')}</div>`;
  }

  function renderSetsPage() {
    const f = filters.sets;
    return `<div class="page">
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">SET CATALOG</div>
          <h1 class="page-title">套装图鉴</h1>
          <p class="page-subtitle">快速查阅套装的件数要求、属性加成和具体数值。配队编辑页的「套装速查」会直接读取这里的数据，引用后加成会实时显示。</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" type="button" data-action="new-set">${icon('plus', 16)}新增套装</button>
        </div>
      </div>
      <div class="filter-bar">
        <div class="filter-field is-search">
          <label for="set-q">搜索名称 / 效果关键词</label>
          <div class="input-affix">${icon('search', 16)}<input class="input" id="set-q" type="search" data-filter="sets.q" value="${esc(f.q)}" placeholder="例如：暴击、速度、反击、穿透…" autocomplete="off"></div>
        </div>
        <div class="filter-field">
          <label for="set-pieces">件数</label>
          <select class="select" id="set-pieces" data-filter="sets.pieces">
            <option value="">全部件数</option>
            <option value="2"${f.pieces === '2' ? ' selected' : ''}>2 件套</option>
            <option value="4"${f.pieces === '4' ? ' selected' : ''}>4 件套</option>
          </select>
        </div>
        <div class="filter-field">
          <label for="set-stat">属性类型</label>
          <select class="select" id="set-stat" data-filter="sets.statType">
            ${optionTags(SET_STAT_TYPES, f.statType, '全部属性')}
          </select>
        </div>
        <div class="filter-field">
          <label for="set-tag">标签</label>
          <select class="select" id="set-tag" data-filter="sets.tag">${optionTags(allSetTags(), f.tag, '全部标签')}</select>
        </div>
        <div class="filter-field">
          <label for="set-status">版本状态</label>
          <select class="select" id="set-status" data-filter="sets.status">
            <option value="">全部状态</option>
            ${STATUS_KEYS.map((key) => `<option value="${key}"${f.status === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="set-results">${renderSetResultsHtml()}</div>
    </div>`;
  }

  function setFormFields(set = {}) {
    const tags = Array.isArray(set.tags) ? set.tags : [];
    const selectedTags = new Set(tags);
    const customTags = tags.filter((tag) => !SET_TAGS.includes(tag));
    return `<div class="form-stack">
      <div class="form-section">
        <h3 class="form-section-title">套装信息</h3>
        <div class="form-grid two">
          <div class="field">
            <label class="field-label" for="set-name-field">套装名称 <small>必填</small></label>
            <input class="input" id="set-name-field" name="name" value="${esc(set.name || '')}" placeholder="例如：速度套" required autocomplete="off" autofocus>
          </div>
          <div class="field">
            <label class="field-label" for="set-pieces-field">件数要求</label>
            <select class="select" id="set-pieces-field" name="pieces">
              <option value="2"${Number(set.pieces) !== 4 ? ' selected' : ''}>2 件套</option>
              <option value="4"${Number(set.pieces) === 4 ? ' selected' : ''}>4 件套</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="set-stat-field">属性类型</label>
            <select class="select" id="set-stat-field" name="statType">${selectOptions(SET_STAT_TYPES, set.statType || '其他', '请选择')}</select>
          </div>
          <div class="field">
            <label class="field-label" for="set-value-field">具体数值 / 百分比</label>
            <input class="input" id="set-value-field" name="value" value="${esc(set.value || '')}" placeholder="例如：暴击率 +12%" autocomplete="off">
          </div>
        </div>
      </div>
      <div class="form-section">
        <h3 class="form-section-title">加成与适用场景</h3>
        <div class="field">
          <label class="field-label" for="set-bonus-field">属性加成描述</label>
          <textarea class="textarea" id="set-bonus-field" name="bonus" rows="2" placeholder="例如：2 件套：暴击率提升 12%。">${esc(set.bonus || '')}</textarea>
        </div>
        <div class="field">
          <label class="field-label" for="set-role-field">适用定位或备注 <small>可选</small></label>
          <textarea class="textarea" id="set-role-field" name="roleNotes" rows="3" placeholder="适合哪些角色、与哪些套装搭配、使用注意点…">${esc(set.roleNotes || '')}</textarea>
        </div>
      </div>
      <div class="form-section">
        <h3 class="form-section-title">标签</h3>
        <div class="tag-picker">
          ${SET_TAGS.map((tag) => `<label class="check-chip"><input type="checkbox" name="setTags" value="${esc(tag)}"${selectedTags.has(tag) ? ' checked' : ''}><span>${esc(tag)}</span></label>`).join('')}
        </div>
        <div class="field">
          <label class="field-label" for="set-custom-tags">自定义标签 <small>用逗号分隔</small></label>
          <input class="input" id="set-custom-tags" name="customTags" value="${esc(customTags.join('、'))}" placeholder="例如：抢速、高难专用">
        </div>
      </div>
      <div class="form-section">
        <h3 class="form-section-title">版本与状态</h3>
        <div class="form-grid three">
          <div class="field">
            <label class="field-label" for="set-status-field">状态</label>
            <select class="select" id="set-status-field" name="status">
              ${STATUS_KEYS.map((key) => `<option value="${key}"${normalizeStatus(set.status) === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="set-patch-field">适用版本</label>
            <input class="input" id="set-patch-field" name="patchVersion" value="${esc(set.patchVersion || '')}" placeholder="例如：2026.12">
          </div>
          <div class="field">
            <label class="field-label" for="set-verified-field">最后验证日期</label>
            <input class="input" id="set-verified-field" name="lastVerified" type="date" value="${esc(set.lastVerified || '')}">
          </div>
        </div>
      </div>
    </div>`;
  }

  function readSetForm(form) {
    const data = new FormData(form);
    const tags = Array.from(form.querySelectorAll('input[name="setTags"]:checked')).map((input) => input.value);
    tags.push(...splitList(data.get('customTags')));
    return {
      name: clean(data.get('name')),
      pieces: Number(data.get('pieces')) === 4 ? 4 : 2,
      statType: clean(data.get('statType')) || '其他',
      bonus: text(data.get('bonus')),
      value: clean(data.get('value')),
      roleNotes: text(data.get('roleNotes')),
      tags: uniq(tags),
      status: normalizeStatus(data.get('status')),
      patchVersion: clean(data.get('patchVersion')),
      lastVerified: normalizeDate(data.get('lastVerified'))
    };
  }

  function openSetEditModal(setId = null) {
    const set = setId ? findSet(setId) : null;
    if (setId && !set) {
      showToast('找不到要编辑的套装。', 'error');
      return;
    }
    const editing = Boolean(set);
    const draft = set || { pieces: 2, statType: '其他', status: 'current' };
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">${editing ? '编辑套装' : '新增套装'}</h2>
          <p class="modal-subtitle">${editing ? '修改后，配队方案中引用它的位置会显示最新加成。' : '录入件数、加成描述与数值，配装时即可速查引用。'}</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <form data-form="set-edit" data-set-id="${esc(set ? set.id : '')}" novalidate>
        <div class="modal-body">
          <div class="form-error" data-form-error role="alert"></div>
          ${setFormFields(draft)}
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="modal-cancel">取消</button>
          <button class="btn btn-primary" type="submit" data-save-button>${icon('save', 16)}确定保存</button>
        </div>
      </form>`, { className: 'modal-lg', staticBackdrop: true });
  }

  function saveSetFromForm(form) {
    clearFormError(form);
    const setId = clean(form.dataset.setId);
    const data = readSetForm(form);
    if (!data.name) {
      setFormError(form, '请填写套装名称。', form.querySelector('[name="name"]'));
      return;
    }
    const existing = setId ? findSet(setId) : null;
    if (setId && !existing) {
      closeModal();
      showToast('套装不存在，可能已被删除。', 'error');
      return;
    }
    const now = isoNow();
    if (existing) {
      const previous = deepClone(existing);
      Object.assign(existing, data, { updatedAt: now });
      if (!persistState()) {
        state.sets = state.sets.map((item) => (item.id === setId ? previous : item));
        return;
      }
    } else {
      const next = normalizeSet({ id: newId('set'), ...data, createdAt: now, updatedAt: now });
      state.sets.push(next);
      if (!persistState()) {
        state.sets.pop();
        return;
      }
    }
    closeModal();
    refreshPage({ preserveScroll: true, chrome: true });
    showToast(existing ? '套装已更新。' : '套装已新增。', 'success');
  }

  async function deleteSet(setId) {
    const set = findSet(setId);
    if (!set) return;
    const teamRefs = setReferences(setId);
    const heroRefs = heroSetReferences(setId);
    const refTeams = uniq(teamRefs.map((ref) => ref.team.name || '未命名配队'));
    const refHeroes = uniq(heroRefs.map((ref) => heroTitle(ref.hero)));
    const referenceCount = teamRefs.length + heroRefs.length;
    const referenceGroups = [];
    if (refTeams.length) referenceGroups.push(`配队：${refTeams.join('、')}`);
    if (refHeroes.length) referenceGroups.push(`英雄配装：${refHeroes.join('、')}`);
    const message = referenceCount
      ? `「${set.name || '未命名套装'}」被 ${referenceCount} 处配装引用（${referenceGroups.join('；')}）。\n删除后，这些引用会保留当前名称、件数与加成快照，但不再随图鉴更新。`
      : `「${set.name || '未命名套装'}」没有被任何配装引用，删除后不可恢复。`;
    const confirmed = await confirmDialog({
      title: '删除套装？',
      message,
      confirmText: '删除套装',
      tone: 'danger'
    });
    if (!confirmed) return;
    const previousSets = state.sets;
    const previousTeams = state.teams;
    const previousHeroes = state.heroes;
    const now = isoNow();
    if (teamRefs.length) {
      state.teams = state.teams.map((team) => {
        const matched = teamRefs.filter((ref) => ref.team.id === team.id);
        if (!matched.length) return team;
        const next = deepClone(team);
        for (const ref of matched) {
          const targetEntry = next.builds[ref.buildIndex].sets[ref.setIndex];
          targetEntry.setId = null;
          targetEntry.name = set.name;
          targetEntry.pieces = set.pieces;
          targetEntry.bonus = set.bonus;
          targetEntry.value = set.value;
        }
        next.updatedAt = now;
        return next;
      });
    }
    if (heroRefs.length) {
      state.heroes = state.heroes.map((hero) => {
        const matched = heroRefs.filter((ref) => ref.hero.id === hero.id);
        if (!matched.length) return hero;
        const next = deepClone(hero);
        for (const ref of matched) {
          const targetEntry = next.builds[ref.buildIndex].sets[ref.setIndex];
          targetEntry.setId = null;
          targetEntry.name = set.name;
          targetEntry.pieces = set.pieces;
          targetEntry.bonus = set.bonus;
          targetEntry.value = set.value;
        }
        next.updatedAt = now;
        return next;
      });
    }
    state.sets = state.sets.filter((item) => item.id !== setId);
    if (!persistState()) {
      state.sets = previousSets;
      state.teams = previousTeams;
      state.heroes = previousHeroes;
      return;
    }
    refreshPage({ preserveScroll: true, chrome: true });
    showToast(referenceCount ? `套装已删除，${referenceCount} 处引用已转为手动快照。` : '套装已删除。', 'success', 4000);
  }

  /* ------------------------------------------------------------------------
     Set quick lookup (used inside the team editor)
     ------------------------------------------------------------------------ */

  function openSetLookupModal(buildIndex) {
    if (!teamEditor.draft || !teamEditor.draft.builds[buildIndex]) {
      showToast('请先添加一个配装方案。', 'warning');
      return;
    }
    lookupState = { buildIndex, q: '', pieces: '', statType: '' };
    const planName = teamEditor.draft.builds[buildIndex].name || `方案 ${buildIndex + 1}`;
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">套装速查</h2>
          <p class="modal-subtitle">为「${esc(planName)}」引用套装 · 数据来自套装图鉴，引用后加成会实时更新</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div class="filter-bar" style="margin-bottom:12px">
          <div class="filter-field is-search">
            <label for="lookup-q">搜索套装</label>
            <div class="input-affix">${icon('search', 16)}<input class="input" id="lookup-q" type="search" data-lookup-filter="q" placeholder="名称或效果关键词…" autocomplete="off"></div>
          </div>
          <div class="filter-field">
            <label for="lookup-pieces">件数</label>
            <select class="select" id="lookup-pieces" data-lookup-filter="pieces">
              <option value="">全部件数</option>
              <option value="2">2 件套</option>
              <option value="4">4 件套</option>
            </select>
          </div>
          <div class="filter-field">
            <label for="lookup-stat">属性类型</label>
            <select class="select" id="lookup-stat" data-lookup-filter="statType">${optionTags(SET_STAT_TYPES, '', '全部属性')}</select>
          </div>
        </div>
        <div id="lookup-results"></div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" type="button" data-action="modal-cancel">关闭</button>
      </div>`, { className: 'modal-lg', initialFocus: '[data-lookup-filter="q"]' });
    renderLookupResults();
  }

  function filterLookupSets() {
    if (!lookupState) return [];
    return state.sets
      .filter((set) => {
        if (lookupState.q && !matchesQuery(setSearchText(set), lookupState.q)) return false;
        if (lookupState.pieces && String(set.pieces) !== String(lookupState.pieces)) return false;
        if (lookupState.statType && set.statType !== lookupState.statType) return false;
        return true;
      })
      .sort((a, b) => a.pieces - b.pieces || text(a.name).localeCompare(text(b.name), 'zh-CN'));
  }

  function renderLookupResults() {
    const container = document.getElementById('lookup-results');
    if (!container || !lookupState) return;
    const list = filterLookupSets();
    if (!state.sets.length) {
      container.innerHTML = `<div class="empty-state" style="padding:32px 18px">
        <div class="empty-icon">${icon('layers', 22)}</div>
        <h3 class="empty-title">套装图鉴还是空的</h3>
        <p class="empty-desc">请先关闭速查，到套装图鉴新增套装；也可以直接在配装中手动填写套装名称与件数。</p>
      </div>`;
      return;
    }
    if (!list.length) {
      container.innerHTML = `<div class="empty-state" style="padding:32px 18px">
        <div class="empty-icon">${icon('search', 22)}</div>
        <h3 class="empty-title">没有符合条件的套装</h3>
        <p class="empty-desc">换一个关键词或清除速查筛选后再试。</p>
      </div>`;
      return;
    }
    container.innerHTML = `<div class="lookup-list">${list.map((set) => `<div class="lookup-item">
      <div class="lookup-item-main">
        <div class="lookup-item-title">${esc(set.name)} <span class="pieces-badge"><strong>${set.pieces}</strong>件</span><span class="chip chip-${tagTone(set.statType)}">${esc(set.statType)}</span></div>
        <p class="lookup-item-desc">${esc(set.value || '未填写数值')} · ${esc(set.bonus || '未填写加成描述')}</p>
      </div>
      <button class="btn btn-soft btn-sm" type="button" data-action="lookup-add-set" data-build-index="${lookupState.buildIndex}" data-set-id="${esc(set.id)}">${icon('plus', 14)}加入方案</button>
    </div>`).join('')}</div>`;
  }

  function lookupAddSetFromAction(element) {
    if (!lookupState || !teamEditor.draft) return;
    const set = findSet(element.dataset.setId);
    const buildIndex = Number(element.dataset.buildIndex);
    const build = teamEditor.draft.builds[buildIndex];
    if (!set || !build) {
      showToast('套装或方案不存在。', 'error');
      return;
    }
    build.sets.push({
      setId: set.id, name: set.name, pieces: set.pieces, bonus: set.bonus, value: set.value
    });
    closeModal();
    refreshTeamEditor();
    showToast(`已将「${set.name}」加入 ${build.name || `方案 ${buildIndex + 1}`}。`, 'success', 2800);
  }

  /* ------------------------------------------------------------------------
     Team library
     ------------------------------------------------------------------------ */

  function allTeamMechanicTags() {
    return uniq([...MECHANIC_TAGS, ...state.teams.flatMap((team) => teamMechanicTags(team))]);
  }

  function teamSearchText(team) {
    const heroText = team.slots.map((slot) => {
      const hero = findHero(slot.heroId);
      return hero ? `${heroTitle(hero)} ${hero.name} ${hero.mechanicTags.join(' ')}` : '';
    }).join(' ');
    const buildText = team.builds.map((build) => {
      const setText = build.sets.map((entry) => {
        const resolved = resolveBuildSet(entry);
        return `${resolved.name} ${resolved.bonus} ${resolved.value}`;
      }).join(' ');
      const artifactText = build.artifacts.map((artifact) => `${artifact.name} ${artifact.reason}`).join(' ');
      return `${build.name} ${build.modes.join(' ')} ${setText} ${artifactText} ${formatThresholds(build.thresholds)}`;
    }).join(' ');
    return [
      team.name, team.modes.join(' '), team.synergies, team.weaknesses, team.speedNotes,
      team.patchVersion, statusLabel(team.status), teamHeroNames(team).join(' '), heroText, buildText
    ].join(' ');
  }

  function teamMatches(team, f) {
    if (f.q && !matchesQuery(teamSearchText(team), f.q)) return false;
    if (f.mode && !team.modes.includes(f.mode)) return false;
    if (f.tag && !teamMechanicTags(team).includes(f.tag)) return false;
    if (f.status && team.status !== f.status) return false;
    return true;
  }

  function renderRosterMini(slot) {
    const hero = findHero(slot.heroId);
    return `<div class="roster-mini">
      ${heroThumb(hero, 'sm')}
      <div class="roster-mini-copy">
        <span class="roster-mini-name">${hero ? esc(heroTitle(hero)) : '未选择英雄'}</span>
        <span class="roster-mini-role">${esc(slot.role || '未填写定位')} · 第 ${slot.actionOrder} 手</span>
      </div>
    </div>`;
  }

  function renderSpeedChainInline(team) {
    const slots = getOrderedSlots(team).filter((slot) => slot.heroId);
    if (!slots.length) return `<span class="speed-row-label">速度链</span><span>尚未选择英雄</span>`;
    return `<span class="speed-row-label">速度链</span>${slots.map((slot, index) => {
      const hero = findHero(slot.heroId);
      return `${index ? `<span class="speed-arrow">→</span>` : ''}<span class="speed-step"><b>${index + 1}速</b>${esc(hero ? heroTitle(hero) : '未知英雄')}</span>`;
    }).join('')}`;
  }

  function renderTeamCard(team) {
    const counters = countersUsingTeam(team.id);
    const setNames = uniqueBuildSetNames(team);
    return `<article class="card card-hover team-card">
      <div class="team-card-head">
        <div style="min-width:0">
          <h3 class="team-card-title"><a href="${teamHref(team.id)}">${esc(team.name || '未命名配队')}</a></h3>
          <div class="team-mode-row" style="margin-top:7px">${modeChips(team.modes)}<span class="chip chip-muted">${team.size} 人队</span></div>
        </div>
        <div class="team-side-meta">${statusBadge(team.status)}<span class="meta-line" style="font-size:11px">${esc(formatVerified(team.lastVerified))}</span></div>
      </div>
      <div class="team-roster">${getOrderedSlots(team).map(renderRosterMini).join('')}</div>
      <div class="speed-row">${renderSpeedChainInline(team)}</div>
      <div>
        <div class="team-summary-line"><span>${icon('layers', 13)} 配装 <strong>${team.builds.length}</strong> 套</span>${team.patchVersion ? `<span>· 版本 ${esc(team.patchVersion)}</span>` : ''}</div>
        ${setNames.length ? `<div class="team-build-chips">${setNames.slice(0, 5).map((name) => `<span class="chip chip-muted">${esc(name)}</span>`).join('')}${setNames.length > 5 ? `<span class="chip chip-muted">+${setNames.length - 5}</span>` : ''}</div>` : ''}
      </div>
      <div class="team-card-foot">
        <div class="counter-refs">
          <span class="counter-refs-label">对策引用</span>
          ${counters.length
            ? `${counters.slice(0, 2).map((counter) => `<a class="counter-ref-chip" href="${counterHref(counter.id)}">${icon('shield', 12)}${esc(counterTitle(counter))}</a>`).join('')}${counters.length > 2 ? `<span class="counter-refs-label">+${counters.length - 2}</span>` : ''}`
            : '<span class="counter-refs-label">暂无</span>'}
        </div>
        <a class="btn btn-ghost btn-sm" href="${teamHref(team.id)}">${icon('edit', 14)}打开编辑</a>
      </div>
    </article>`;
  }

  function renderTeamResultsHtml() {
    const f = filters.teams;
    const list = sortedByUpdated(state.teams.filter((team) => teamMatches(team, f)));
    const hasFilter = Boolean(clean(f.q) || f.mode || f.tag || f.status);
    const summary = `<div class="filter-summary">
      <div>共 <strong>${list.length}</strong> 支配队${hasFilter ? ' · 已应用筛选' : ''}</div>
      ${hasFilter ? `<button class="btn btn-ghost btn-sm" type="button" data-action="clear-team-filters">${icon('x', 14)}清除筛选</button>` : ''}
    </div>`;
    if (!list.length) {
      if (!state.teams.length) {
        return summary + `<div class="empty-state">
          <div class="empty-icon">${icon('swords', 24)}</div>
          <h2 class="empty-title">还没有配队方案</h2>
          <p class="empty-desc">选择 3 个或 4 个英雄，填写每人的定位和出手顺序。配队页会自动带出英雄的机制标签，并提示结构性缺口；配装方案里可以引用套装图鉴。</p>
          <a class="btn btn-primary" href="#/teams/new">${icon('plus', 16)}新建配队</a>
        </div>`;
      }
      return summary + `<div class="empty-state">
        <div class="empty-icon">${icon('search', 24)}</div>
        <h2 class="empty-title">没有符合条件的配队</h2>
        <p class="empty-desc">可按配队名、英雄昵称、机制标签、配装内容搜索，也可按模式、机制标签和状态筛选。</p>
        <button class="btn btn-secondary" type="button" data-action="clear-team-filters">清除筛选</button>
      </div>`;
    }
    return summary + `<div class="team-grid">${list.map(renderTeamCard).join('')}</div>`;
  }

  function renderTeamsPage() {
    const f = filters.teams;
    return `<div class="page">
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">TEAM PLANS</div>
          <h1 class="page-title">配队方案</h1>
          <p class="page-subtitle">每套配队记录 3 或 4 个英雄位、速度链、协同与脆弱点。英雄定位只写在这里，不写进英雄本体；对策笔记引用某套配队后，卡片和编辑页都会显示反向引用。</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-primary" href="#/teams/new">${icon('plus', 16)}新建配队</a>
        </div>
      </div>
      <div class="filter-bar">
        <div class="filter-field is-search">
          <label for="team-q">搜索配队 / 英雄 / 配装</label>
          <div class="input-affix">${icon('search', 16)}<input class="input" id="team-q" type="search" data-filter="teams.q" value="${esc(f.q)}" placeholder="例如：木飞剑、RTA、速度套…" autocomplete="off"></div>
        </div>
        <div class="filter-field">
          <label for="team-mode">适用模式</label>
          <select class="select" id="team-mode" data-filter="teams.mode">
            <option value="">全部模式</option>
            ${TEAM_MODES.map((mode) => `<option value="${mode}"${f.mode === mode ? ' selected' : ''}>${mode}</option>`).join('')}
          </select>
        </div>
        <div class="filter-field">
          <label for="team-tag">机制标签</label>
          <select class="select" id="team-tag" data-filter="teams.tag">${optionTags(allTeamMechanicTags(), f.tag, '全部标签')}</select>
        </div>
        <div class="filter-field">
          <label for="team-status">版本状态</label>
          <select class="select" id="team-status" data-filter="teams.status">
            <option value="">全部状态</option>
            ${STATUS_KEYS.map((key) => `<option value="${key}"${f.status === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="team-results">${renderTeamResultsHtml()}</div>
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Team editor
     ------------------------------------------------------------------------ */

  function createEmptyTeamDraft() {
    const now = isoNow();
    return normalizeTeam({
      id: newId('team'),
      name: '',
      modes: [],
      slots: [1, 2, 3, 4].map(emptySlot),
      builds: [],
      status: 'current',
      createdAt: now,
      updatedAt: now
    });
  }

  function loadTeamDraftForRoute(route) {
    const sub = route.parts[1];
    if (sub === 'new') {
      teamEditor = { mode: 'new', id: null, draft: createEmptyTeamDraft() };
      return true;
    }
    if (sub) {
      const team = findTeam(sub);
      if (!team) {
        teamEditor = { mode: 'missing', id: sub, draft: null };
        return false;
      }
      teamEditor = { mode: 'edit', id: team.id, draft: normalizeTeam(deepClone(team)) };
      return true;
    }
    teamEditor = { mode: 'none', id: null, draft: null };
    return false;
  }

  function refreshTeamEditor() {
    if (!teamEditor.draft) return;
    const scrollY = window.scrollY;
    mainEl.innerHTML = renderTeamEditorPage();
    window.scrollTo({ top: scrollY, behavior: 'auto' });
  }

  function renderSlotCard(team, slot, index) {
    const selectedHero = findHero(slot.heroId);
    const usedElsewhere = new Set(
      team.slots.filter((item, itemIndex) => itemIndex !== index).map((item) => item.heroId).filter(Boolean)
    );
    const availableHeroes = state.heroes
      .filter((hero) => hero.id === slot.heroId || !usedElsewhere.has(hero.id))
      .sort((a, b) => heroTitle(a).localeCompare(heroTitle(b), 'zh-CN'));
    const missing = Boolean(slot.heroId) && !selectedHero;
    const heroOptions = [
      '<option value="">选择英雄…</option>',
      missing ? `<option value="${esc(slot.heroId)}" selected>已删除或未知英雄</option>` : '',
      ...availableHeroes.map((hero) => `<option value="${esc(hero.id)}"${slot.heroId === hero.id ? ' selected' : ''}>${esc(heroTitle(hero))}${heroFormalName(hero) ? ` · ${esc(heroFormalName(hero))}` : ''}</option>`)
    ].join('');
    const tagsHtml = selectedHero
      ? (selectedHero.mechanicTags.length
          ? selectedHero.mechanicTags.map((tag) => `<span class="chip chip-${tagTone(tag)}">${esc(tag)}</span>`).join('')
          : '<span class="slot-tags-empty">该英雄暂未填写机制标签</span>')
      : (missing
          ? '<span class="chip chip-orange">英雄已删除，请重新选择</span>'
          : '<span class="slot-tags-empty">选择英雄后会自动带出机制标签。</span>');
    return `<div class="slot-card${slot.heroId ? '' : ' is-empty'}">
      <div class="slot-head">
        <span class="slot-title"><span class="slot-index">${index + 1}</span>英雄位 ${index + 1}</span>
        <label class="slot-order">出手顺序
          <select class="select select-sm" data-slot-order="${index}" aria-label="英雄位 ${index + 1} 的出手顺序">
            ${Array.from({ length: team.size }, (_, orderIndex) => `<option value="${orderIndex + 1}"${slot.actionOrder === orderIndex + 1 ? ' selected' : ''}>第 ${orderIndex + 1} 手</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="slot-main-grid">
        <div class="field">
          <label class="field-label" for="slot-hero-${index}">英雄</label>
          <select class="select" id="slot-hero-${index}" data-slot-hero="${index}">${heroOptions}</select>
        </div>
        <div class="field">
          <label class="field-label" for="slot-role-${index}">定位 <small>仅属于本配队</small></label>
          <input class="input" id="slot-role-${index}" data-slot-role="${index}" list="role-suggestions" value="${esc(slot.role)}" placeholder="如：主C / 破甲手" autocomplete="off">
        </div>
      </div>
      <div class="slot-tags">${tagsHtml}</div>
    </div>`;
  }

  function renderAnalysisPanel(team) {
    const tags = teamMechanicTags(team);
    const rules = analyzeTeam(team);
    const hasHero = team.slots.some((slot) => Boolean(slot.heroId));
    const tagsHtml = tags.length
      ? tags.map((tag) => tagChip(tag)).join('')
      : `<p class="analysis-sub">${hasHero ? '已选英雄暂无机制标签，可以在英雄详情里补充。' : '选择英雄后，这里会自动带出队伍的全部机制标签。'}</p>`;
    const rulesHtml = hasHero
      ? rules.map((rule) => `<div class="rule-item ${rule.covered ? 'is-covered' : 'is-gap'}">
          <span class="rule-icon">${icon(rule.covered ? 'circle-check' : 'alert-triangle', 16)}</span>
          <span class="rule-copy">
            <span class="rule-name">${rule.covered ? `${esc(rule.label)}已覆盖` : esc(rule.missing)}</span>
            <span class="rule-desc">${rule.covered ? `已具备「${esc(rule.tagsAny.join(' / '))}」相关机制。` : esc(rule.detail)}</span>
          </span>
        </div>`).join('')
      : `<div class="rule-item"><span class="rule-icon">${icon('info', 16)}</span><span class="rule-copy"><span class="rule-name">先选择英雄</span><span class="rule-desc">选择至少一位英雄后，会检查拉条、破甲、反击 / 被动处理以及保护 / 解控的覆盖情况。</span></span></div>`;
    return `<aside class="card analysis-panel">
      <div>
        <h3 class="analysis-title">${icon('sparkles', 16)}自动带出的机制标签</h3>
        <p class="analysis-sub">来自已选英雄的机制标签，随英雄选择实时更新。</p>
      </div>
      <div class="analysis-tags">${tagsHtml}</div>
      <div class="analysis-divider"></div>
      <div>
        <h3 class="analysis-title">${icon('target', 16)}结构性缺口</h3>
        <p class="analysis-sub">仅根据英雄已填写的标签分析，用来提醒补位，不替代实际 BP 判断。</p>
      </div>
      <div class="rule-list">${rulesHtml}</div>
      <div class="analysis-divider"></div>
      <p class="analysis-sub">定位只保存在配队英雄位里，不写入英雄本体；同一个英雄在不同配队中可以有不同的定位。</p>
    </aside>`;
  }

  function renderBuildSetRows(build, buildIndex) {
    if (!build.sets.length) {
      return `<div class="set-empty-line">还没有配置套装。点击「添加套装」手动填写，或用「套装速查」从图鉴引用。</div>`;
    }
    return `<div class="set-rows">${build.sets.map((entry, setIndex) => {
      const catalog = entry.setId ? findSet(entry.setId) : null;
      const resolved = resolveBuildSet(entry);
      const optionList = [
        `<option value=""${!entry.setId ? ' selected' : ''}>手动填写 / 不引用图鉴</option>`,
        ...state.sets.map((set) => `<option value="${esc(set.id)}"${entry.setId === set.id ? ' selected' : ''}>${esc(set.name)} · ${set.pieces} 件${set.value ? ` · ${esc(set.value)}` : ''}</option>`),
        entry.setId && !catalog ? `<option value="${esc(entry.setId)}" selected>已删除的套装（使用快照）</option>` : ''
      ].join('');
      if (!entry.setId) {
        return `<div class="set-row is-manual">
          <input class="input input-sm set-row-name" data-set-name="${buildIndex}.${setIndex}" value="${esc(entry.name || '')}" placeholder="手动填写套装名" autocomplete="off" aria-label="套装名称">
          <select class="select select-sm select-pieces" data-set-pieces="${buildIndex}.${setIndex}" aria-label="套装件数">
            <option value="2"${entry.pieces !== 4 ? ' selected' : ''}>2 件</option>
            <option value="4"${entry.pieces === 4 ? ' selected' : ''}>4 件</option>
          </select>
          <input class="input input-sm set-row-bonus-input" data-set-bonus="${buildIndex}.${setIndex}" value="${esc(entry.bonus || '')}" placeholder="加成描述（可选）" autocomplete="off" aria-label="加成描述">
          <button class="btn btn-ghost btn-icon btn-sm set-row-remove" type="button" data-action="remove-build-set" data-build-index="${buildIndex}" data-set-index="${setIndex}" aria-label="移除这行套装">${icon('x', 16)}</button>
        </div>`;
      }
      return `<div class="set-row">
        <select class="select select-sm set-row-select" data-set-select="${buildIndex}.${setIndex}" aria-label="引用套装">${optionList}</select>
        <div class="set-row-live${resolved.exists ? '' : ' is-missing'}">
          <b>${esc(resolved.name || '未命名套装')} · ${resolved.pieces} 件</b>
          <span class="set-row-bonus">${resolved.value ? `${esc(resolved.value)} · ` : ''}${esc(resolved.bonus || '未填写加成描述')}${resolved.exists ? '' : '（图鉴中已移除，使用快照）'}</span>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm set-row-remove" type="button" data-action="remove-build-set" data-build-index="${buildIndex}" data-set-index="${setIndex}" aria-label="移除这个套装">${icon('x', 16)}</button>
      </div>`;
    }).join('')}</div>`;
  }

  function renderBuildCard(build, buildIndex) {
    const totalPieces = build.sets.reduce((sum, entry) => sum + (resolveBuildSet(entry).pieces || 0), 0);
    const piecesClass = totalPieces === 0 ? 'is-empty' : (totalPieces === 6 ? '' : 'is-warn');
    const piecesText = totalPieces === 0
      ? '尚未配置套装'
      : `套装件数合计 ${totalPieces} / 6${totalPieces === 6 ? '' : ' · 通常需要 6 件装备'}`;
    return `<article class="card build-card">
      <div class="build-head">
        <div class="build-head-left">
          <span class="build-index">方案 ${buildIndex + 1}</span>
          <input class="input input-sm build-name" data-build-name="${buildIndex}" value="${esc(build.name || '')}" placeholder="方案名称，如：RTA 抢速" aria-label="方案 ${buildIndex + 1} 名称" autocomplete="off">
          <div class="build-modes" aria-label="方案适用模式">
            ${TEAM_MODES.map((mode) => `<label class="check-chip"><input type="checkbox" data-build-mode="${buildIndex}" value="${mode}"${build.modes.includes(mode) ? ' checked' : ''}><span>${mode}</span></label>`).join('')}
          </div>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" type="button" data-action="remove-build" data-build-index="${buildIndex}" aria-label="删除方案 ${buildIndex + 1}" title="删除这个配装方案">${icon('trash', 16)}</button>
      </div>
      <div class="build-body">
        <div class="build-block">
          <div class="build-block-head">
            <h4 class="build-block-title">${icon('layers', 15)}套装组合</h4>
            <div class="build-block-actions">
              <button class="btn btn-soft btn-sm" type="button" data-action="open-set-lookup" data-build-index="${buildIndex}">${icon('book-open', 14)}套装速查</button>
              <button class="btn btn-ghost btn-sm" type="button" data-action="add-build-set" data-build-index="${buildIndex}">${icon('plus', 14)}添加套装</button>
            </div>
          </div>
          ${renderBuildSetRows(build, buildIndex)}
          <span class="pieces-meter ${piecesClass}">${icon('layers', 13)}${piecesText}</span>
        </div>

        <div class="build-block">
          <div class="build-block-head">
            <h4 class="build-block-title">${icon('target', 15)}关键属性门槛</h4>
            <span class="field-hint">留空表示不设门槛</span>
          </div>
          <div class="threshold-grid">
            ${THRESHOLD_FIELDS.map((field) => {
              const rawValue = build.thresholds ? build.thresholds[field.key] : '';
              const value = rawValue === null || rawValue === undefined ? '' : rawValue;
              const attrs = field.type === 'number'
                ? 'type="number" inputmode="decimal" min="0" step="any"'
                : 'type="text"';
              const inputHtml = `<input class="input" id="threshold-${buildIndex}-${field.key}" ${attrs} data-threshold="${buildIndex}" data-threshold-key="${field.key}" value="${esc(value)}" placeholder="${esc(field.placeholder)}" autocomplete="off">`;
              return `<div class="threshold-field">
                <label for="threshold-${buildIndex}-${field.key}">${esc(field.label)}</label>
                ${field.suffix ? `<div class="input-affix has-suffix">${inputHtml}<span class="input-suffix">${esc(field.suffix)}</span></div>` : inputHtml}
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="build-block">
          <div class="build-block-head">
            <h4 class="build-block-title">${icon('sparkles', 15)}神器及理由</h4>
            <button class="btn btn-ghost btn-sm" type="button" data-action="add-build-artifact" data-build-index="${buildIndex}">${icon('plus', 14)}添加神器</button>
          </div>
          ${build.artifacts.length
            ? `<div class="artifact-rows">${build.artifacts.map((artifact, artifactIndex) => `<div class="artifact-row">
                <input class="input artifact-name" data-artifact-name="${buildIndex}.${artifactIndex}" value="${esc(artifact.name || '')}" placeholder="神器名称" autocomplete="off" aria-label="神器名称">
                <input class="input artifact-reason" data-artifact-reason="${buildIndex}.${artifactIndex}" value="${esc(artifact.reason || '')}" placeholder="携带理由 / 适用场景" autocomplete="off" aria-label="神器理由">
                <button class="btn btn-ghost btn-icon btn-sm" type="button" data-action="remove-build-artifact" data-build-index="${buildIndex}" data-artifact-index="${artifactIndex}" aria-label="移除这个神器">${icon('x', 16)}</button>
              </div>`).join('')}</div>`
            : `<div class="set-empty-line">还没有填写神器。点击「添加神器」记录神器名称与携带理由。</div>`}
        </div>

        <div class="field">
          <label class="field-label" for="build-notes-${buildIndex}">方案备注 <small>可选</small></label>
          <textarea class="textarea build-notes" id="build-notes-${buildIndex}" data-build-notes="${buildIndex}" placeholder="例如：适用于什么对局、需要怎样微调速度、替换装备时的注意点…">${esc(build.notes || '')}</textarea>
        </div>
      </div>
    </article>`;
  }

  function renderTeamEditorPage() {
    const team = teamEditor.draft;
    if (!team) return renderNotFoundPage();
    const isNew = teamEditor.mode === 'new';
    const counters = isNew ? [] : countersUsingTeam(team.id);
    const orderedSlots = getOrderedSlots(team);
    const selectedHeroCount = team.slots.filter((slot) => slot.heroId).length;
    const speedChainHtml = orderedSlots
      .filter((slot) => slot.heroId)
      .map((slot, index) => {
        const hero = findHero(slot.heroId);
        return `${index ? '<span class="speed-arrow">→</span>' : ''}<span class="speed-step"><b>${index + 1}速</b>${esc(hero ? heroTitle(hero) : '未知英雄')}</span>`;
      }).join('') || '<span class="muted">选择英雄后会自动生成速度链。</span>';
    return `<div class="page">
      <a class="back-link" href="#/teams">${icon('arrow-left', 15)}返回配队列表</a>
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">${isNew ? 'NEW TEAM' : 'TEAM EDITOR'}</div>
          <h1 class="page-title">${isNew ? '新建配队' : '编辑配队'}</h1>
          <p class="page-subtitle">选择英雄后自动带出机制标签与结构缺口。英雄定位、出手顺序与配装方案都属于这套配队，不会写回英雄本体。</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-ghost" href="#/teams">取消</a>
          ${isNew ? '' : `<button class="btn btn-danger" type="button" data-action="delete-team">${icon('trash', 15)}删除配队</button>`}
          <button class="btn btn-primary" type="button" data-action="save-team">${icon('save', 16)}保存配队</button>
        </div>
      </div>

      <form id="team-form" data-form="team-editor" novalidate>
        <div class="form-error" data-form-error role="alert"></div>
        ${!state.heroes.length ? `<div class="root-warning" style="margin-bottom:14px">${icon('alert-triangle', 16)}<span>英雄库还是空的。可以先保存草稿，但至少需要一位英雄才能保存为完整配队；推荐先到英雄库创建英雄。</span></div>` : ''}

        <div class="card editor-meta-card">
          <div class="field">
            <label class="field-label" for="team-name-field">配队名称 <small>必填</small></label>
            <input class="editor-title-input" id="team-name-field" data-team-field="name" value="${esc(team.name)}" placeholder="给这套配队起个名字，例如：木飞剑速攻" autocomplete="off">
          </div>
          <div class="editor-subgrid">
            <div class="editor-meta-fields">
              <div class="field">
                <span class="field-label">适用模式 <small>至少选择一项</small></span>
                <div class="tag-picker">
                  ${TEAM_MODES.map((mode) => `<label class="check-chip"><input type="checkbox" data-team-mode value="${mode}"${team.modes.includes(mode) ? ' checked' : ''}><span>${mode}</span></label>`).join('')}
                </div>
              </div>
            </div>
            <div class="field">
              <span class="field-label">英雄位数量</span>
              <div class="segmented" role="group" aria-label="英雄位数量">
                <button type="button" class="${team.size === 3 ? 'is-active' : ''}" data-action="set-team-size" data-size="3">3 人队</button>
                <button type="button" class="${team.size === 4 ? 'is-active' : ''}" data-action="set-team-size" data-size="4">4 人队</button>
              </div>
            </div>
          </div>
          <div class="editor-field-row">
            <div class="field narrow">
              <label class="field-label" for="team-status-field">状态</label>
              <select class="select" id="team-status-field" data-team-field="status">
                ${STATUS_KEYS.map((key) => `<option value="${key}"${team.status === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
              </select>
            </div>
            <div class="field narrow">
              <label class="field-label" for="team-patch-field">适用版本</label>
              <input class="input" id="team-patch-field" data-team-field="patchVersion" value="${esc(team.patchVersion || '')}" placeholder="例如：2026.12">
            </div>
            <div class="field narrow">
              <label class="field-label" for="team-verified-field">最后验证日期</label>
              <input class="input" id="team-verified-field" type="date" data-team-field="lastVerified" value="${esc(team.lastVerified || '')}">
            </div>
          </div>
        </div>

        <section class="section">
          <div class="section-head">
            <div>
              <h2 class="section-title">出战英雄与速度链</h2>
              <p class="section-desc">已选择 ${selectedHeroCount} / ${team.size} 个英雄位。出手顺序决定速度链顺序，选择英雄后会自动带出机制标签。</p>
            </div>
          </div>
          <div class="team-top-grid">
            <div>
              <div class="slot-list">${orderedSlots.map((slot, index) => renderSlotCard(team, slot, index)).join('')}</div>
              <div class="speed-chain-panel">
                <div class="speed-chain-line"><span class="speed-row-label">速度链顺序</span>${speedChainHtml}</div>
                <div class="field">
                  <label class="field-label" for="team-speed-notes">速度链说明 <small>可选，可记录具体速度线</small></label>
                  <textarea class="textarea" id="team-speed-notes" data-team-field="speedNotes" rows="2" placeholder="例如：1速拉条 > 2速破甲 > 3速主C；一速需要至少 250。">${esc(team.speedNotes || '')}</textarea>
                </div>
              </div>
            </div>
            ${renderAnalysisPanel(team)}
          </div>
        </section>

        <section class="section logic-grid">
          <div class="card logic-card">
            <h3 class="logic-card-head">${icon('sparkles', 16)}协同逻辑说明</h3>
            <textarea class="textarea" data-team-field="synergies" rows="4" placeholder="这套配队怎么赢？谁先手、谁补什么、核心连动是什么…">${esc(team.synergies || '')}</textarea>
          </div>
          <div class="card logic-card is-weak">
            <h3 class="logic-card-head">${icon('alert-triangle', 16)}脆弱点说明</h3>
            <textarea class="textarea" data-team-field="weaknesses" rows="4" placeholder="怕什么？被抢一速、被反击、被禁被动、缺少解控…">${esc(team.weaknesses || '')}</textarea>
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <div>
              <h2 class="section-title">配装方案 <span style="color:var(--faint);font-weight:500">（${team.builds.length}）</span></h2>
              <p class="section-desc">每套方案可单独设置模式、套装组合、属性门槛与神器。套装可引用套装图鉴，加成会实时显示。</p>
            </div>
            <div class="section-actions">
              <button class="btn btn-secondary btn-sm" type="button" data-action="add-build">${icon('plus', 15)}添加配装方案</button>
            </div>
          </div>
          ${team.builds.length
            ? `<div class="build-list">${team.builds.map((build, index) => renderBuildCard(build, index)).join('')}</div>`
            : `<div class="build-empty">
                <span>还没有配装方案。可以按对局场景，分别建立了 RTA、GVG 或 PVE 的套装与属性门槛。</span>
                <button class="btn btn-soft btn-sm" type="button" data-action="add-build">${icon('plus', 14)}添加配装方案</button>
              </div>`}
        </section>

        <section class="section card panel">
          <div class="section-head" style="margin-bottom:6px">
            <div>
              <h2 class="section-title">被以下对策引用</h2>
              <p class="section-desc">对策笔记关联这套配队后，会在这里反向显示。</p>
            </div>
          </div>
          ${counters.length
            ? `<div class="tag-row">${counters.map((counter) => `<a class="team-link-chip" href="${counterHref(counter.id)}">${icon('shield', 13)}${esc(counterTitle(counter))}</a>`).join('')}</div>`
            : `<p class="section-desc">${isNew ? '保存后，就可以在新建或编辑对策时关联这套配队。' : '暂时没有对策引用这套配队。'}</p>`}
        </section>

        <div class="save-bar">
          <div class="save-bar-hint">编辑中的更改需要点击「保存配队」才会写入本机。保存后仍然可以继续修改。</div>
          <div class="save-bar-actions">
            ${isNew ? '' : `<button class="btn btn-danger btn-sm" type="button" data-action="delete-team">${icon('trash', 14)}删除配队</button>`}
            <button class="btn btn-primary" type="button" data-action="save-team">${icon('save', 16)}保存配队</button>
          </div>
        </div>
      </form>
      <datalist id="role-suggestions">${ROLE_SUGGESTIONS.map((role) => `<option value="${esc(role)}"></option>`).join('')}</datalist>
    </div>`;
  }

  function toggleArrayValue(array, value, enabled) {
    const index = array.indexOf(value);
    if (enabled && index < 0) array.push(value);
    if (!enabled && index >= 0) array.splice(index, 1);
  }

  function pairIndexes(value) {
    return text(value).split('.').map((part) => Number(part));
  }

  function handleTeamSpecialChange(el) {
    if (!teamEditor.draft) return false;
    const draft = teamEditor.draft;
    if (el.matches('[data-team-mode]')) {
      toggleArrayValue(draft.modes, el.value, el.checked);
      return true;
    }
    if (el.matches('[data-slot-hero]')) {
      const index = Number(el.dataset.slotHero);
      if (draft.slots[index]) draft.slots[index].heroId = el.value;
      refreshTeamEditor();
      return true;
    }
    if (el.matches('[data-slot-order]')) {
      const index = Number(el.dataset.slotOrder);
      // The select stores the human-facing order (1-based), while the array index is 0-based.
      const target = clampInt(Number(el.value) - 1, 0, draft.slots.length - 1, index);
      if (target !== index) {
        const [moved] = draft.slots.splice(index, 1);
        draft.slots.splice(target, 0, moved);
      }
      draft.slots.forEach((slot, slotIndex) => { slot.actionOrder = slotIndex + 1; });
      refreshTeamEditor();
      return true;
    }
    if (el.matches('[data-build-mode]')) {
      const build = draft.builds[Number(el.dataset.buildMode)];
      if (build) toggleArrayValue(build.modes, el.value, el.checked);
      return true;
    }
    if (el.matches('[data-set-select]')) {
      const [buildIndex, setIndex] = pairIndexes(el.dataset.setSelect);
      const entry = draft.builds[buildIndex] && draft.builds[buildIndex].sets[setIndex];
      if (!entry) return true;
      if (!el.value) {
        entry.setId = null;
      } else {
        const set = findSet(el.value);
        if (set) {
          entry.setId = set.id;
          entry.name = set.name;
          entry.pieces = set.pieces;
          entry.bonus = set.bonus;
          entry.value = set.value;
        } else {
          entry.setId = el.value;
        }
      }
      refreshTeamEditor();
      return true;
    }
    if (el.matches('[data-set-pieces]')) {
      const [buildIndex, setIndex] = pairIndexes(el.dataset.setPieces);
      const entry = draft.builds[buildIndex] && draft.builds[buildIndex].sets[setIndex];
      if (entry) entry.pieces = Number(el.value) === 4 ? 4 : 2;
      refreshTeamEditor();
      return true;
    }
    return false;
  }

  function updateTeamDraftFromControl(el) {
    if (!teamEditor.draft) return;
    const draft = teamEditor.draft;
    const ds = el.dataset;
    if (ds.teamField !== undefined) {
      if (el.type !== 'checkbox') draft[ds.teamField] = el.value;
      return;
    }
    if (ds.slotRole !== undefined) {
      const slot = draft.slots[Number(ds.slotRole)];
      if (slot) slot.role = el.value;
      return;
    }
    if (ds.slotHero !== undefined || ds.slotOrder !== undefined) return;
    if (ds.buildName !== undefined) {
      const build = draft.builds[Number(ds.buildName)];
      if (build) build.name = el.value;
      return;
    }
    if (ds.buildNotes !== undefined) {
      const build = draft.builds[Number(ds.buildNotes)];
      if (build) build.notes = el.value;
      return;
    }
    if (ds.threshold !== undefined) {
      const build = draft.builds[Number(ds.threshold)];
      if (!build) return;
      const key = ds.thresholdKey;
      if (key === 'other') build.thresholds.other = el.value;
      else build.thresholds[key] = el.value === '' ? null : toNumberOrNull(el.value);
      return;
    }
    if (ds.setName !== undefined) {
      const [buildIndex, setIndex] = pairIndexes(ds.setName);
      const entry = draft.builds[buildIndex] && draft.builds[buildIndex].sets[setIndex];
      if (entry) entry.name = el.value;
      return;
    }
    if (ds.setBonus !== undefined) {
      const [buildIndex, setIndex] = pairIndexes(ds.setBonus);
      const entry = draft.builds[buildIndex] && draft.builds[buildIndex].sets[setIndex];
      if (entry) entry.bonus = el.value;
      return;
    }
    if (ds.artifactName !== undefined) {
      const [buildIndex, artifactIndex] = pairIndexes(ds.artifactName);
      const artifact = draft.builds[buildIndex] && draft.builds[buildIndex].artifacts[artifactIndex];
      if (artifact) artifact.name = el.value;
      return;
    }
    if (ds.artifactReason !== undefined) {
      const [buildIndex, artifactIndex] = pairIndexes(ds.artifactReason);
      const artifact = draft.builds[buildIndex] && draft.builds[buildIndex].artifacts[artifactIndex];
      if (artifact) artifact.reason = el.value;
    }
  }

  function addBuildToDraft() {
    if (!teamEditor.draft) return;
    const draft = teamEditor.draft;
    const index = draft.builds.length;
    draft.builds.push({
      id: newId('build'),
      name: `方案 ${index + 1}`,
      modes: draft.modes.slice(),
      sets: [],
      thresholds: normalizeThresholds({}),
      artifacts: [],
      notes: ''
    });
    refreshTeamEditor();
    window.setTimeout(() => {
      const input = mainEl.querySelector(`[data-build-name="${index}"]`);
      if (input) input.focus();
    }, 40);
  }

  async function removeBuildFromDraft(buildIndex) {
    if (!teamEditor.draft) return;
    const build = teamEditor.draft.builds[buildIndex];
    if (!build) return;
    const hasContent = build.sets.length || build.artifacts.length || clean(formatThresholds(build.thresholds)) || clean(build.notes);
    if (hasContent) {
      const confirmed = await confirmDialog({
        title: '删除这个配装方案？',
        message: `「${build.name || `方案 ${buildIndex + 1}`}」里的套装、属性门槛与神器都会一起移除。`,
        confirmText: '删除方案',
        tone: 'danger'
      });
      if (!confirmed) return;
    }
    teamEditor.draft.builds.splice(buildIndex, 1);
    refreshTeamEditor();
  }

  function addBuildSetRow(buildIndex) {
    if (!teamEditor.draft) return;
    const build = teamEditor.draft.builds[buildIndex];
    if (!build) return;
    const setIndex = build.sets.length;
    build.sets.push({ setId: null, name: '', pieces: 2, bonus: '', value: '' });
    refreshTeamEditor();
    window.setTimeout(() => {
      const input = mainEl.querySelector(`[data-set-name="${buildIndex}.${setIndex}"]`);
      if (input) input.focus();
    }, 40);
  }

  function removeBuildSetRow(buildIndex, setIndex) {
    if (!teamEditor.draft) return;
    const build = teamEditor.draft.builds[buildIndex];
    if (!build || !build.sets[setIndex]) return;
    build.sets.splice(setIndex, 1);
    refreshTeamEditor();
  }

  function addBuildArtifactRow(buildIndex) {
    if (!teamEditor.draft) return;
    const build = teamEditor.draft.builds[buildIndex];
    if (!build) return;
    const artifactIndex = build.artifacts.length;
    build.artifacts.push({ name: '', reason: '' });
    refreshTeamEditor();
    window.setTimeout(() => {
      const input = mainEl.querySelector(`[data-artifact-name="${buildIndex}.${artifactIndex}"]`);
      if (input) input.focus();
    }, 40);
  }

  function removeBuildArtifactRow(buildIndex, artifactIndex) {
    if (!teamEditor.draft) return;
    const build = teamEditor.draft.builds[buildIndex];
    if (!build || !build.artifacts[artifactIndex]) return;
    build.artifacts.splice(artifactIndex, 1);
    refreshTeamEditor();
  }

  async function switchTeamSize(size) {
    if (!teamEditor.draft) return;
    const nextSize = Number(size) === 3 ? 3 : 4;
    const draft = teamEditor.draft;
    if (draft.size === nextSize) return;
    if (nextSize === 3) {
      const extra = draft.slots[3];
      if (extra && (extra.heroId || clean(extra.role))) {
        const hero = extra.heroId ? findHero(extra.heroId) : null;
        const confirmed = await confirmDialog({
          title: '切换为 3 人队？',
          message: `第 4 个英雄位${hero ? `（${heroTitle(hero)}）` : ''}的定位与出手顺序会被移除。已填写的英雄选择无法恢复。`,
          confirmText: '切换为 3 人队',
          tone: 'danger'
        });
        if (!confirmed) return;
      }
      draft.slots = draft.slots.slice(0, 3).map((slot, index) => ({ ...slot, actionOrder: index + 1 }));
      draft.size = 3;
    } else {
      draft.slots.push(emptySlot(draft.slots.length + 1));
      draft.slots = draft.slots.map((slot, index) => ({ ...slot, actionOrder: index + 1 }));
      draft.size = 4;
    }
    refreshTeamEditor();
  }

  function validateTeamDraftForSave() {
    const draft = teamEditor.draft;
    if (!draft) return { message: '当前没有可保存的配队。', selector: '' };
    if (!clean(draft.name)) return { message: '请填写配队名称。', selector: '[data-team-field="name"]' };
    if (!draft.modes.length) return { message: '请至少选择一个适用模式（RTA / GVG / PVE）。', selector: '[data-team-mode]' };
    if (draft.slots.length !== 3 && draft.slots.length !== 4) return { message: '配队必须有 3 个或 4 个英雄位。', selector: '' };
    const emptyIndex = draft.slots.findIndex((slot) => !slot.heroId);
    if (emptyIndex >= 0) {
      return {
        message: `请为全部 ${draft.slots.length} 个英雄位选择英雄；如果只想用 3 人，请先切换为 3 人队。`,
        selector: `[data-slot-hero="${emptyIndex}"]`
      };
    }
    const missingHeroIndex = draft.slots.findIndex((slot) => !findHero(slot.heroId));
    if (missingHeroIndex >= 0) {
      return { message: `英雄位 ${missingHeroIndex + 1} 引用的英雄已不存在，请重新选择。`, selector: `[data-slot-hero="${missingHeroIndex}"]` };
    }
    const ids = draft.slots.map((slot) => slot.heroId);
    if (new Set(ids).size !== ids.length) {
      return { message: '同一套配队里不能重复选择同一个英雄。', selector: '[data-slot-hero]' };
    }
    const missingRoleIndex = draft.slots.findIndex((slot) => !clean(slot.role));
    if (missingRoleIndex >= 0) {
      return {
        message: `请为英雄位 ${missingRoleIndex + 1} 填写定位，例如主C、破甲手或保护位。定位只属于这套配队。`,
        selector: `[data-slot-role="${missingRoleIndex}"]`
      };
    }
    return null;
  }

  function saveTeamDraft() {
    if (!teamEditor.draft) return;
    const form = document.getElementById('team-form');
    clearFormError(form);
    const validation = validateTeamDraftForSave();
    if (validation) {
      setFormError(form, validation.message, validation.selector ? form.querySelector(validation.selector) : null);
      showToast(validation.message, 'warning', 4200);
      return;
    }
    const source = deepClone(teamEditor.draft);
    source.name = clean(source.name);
    source.builds = source.builds.map((build, index) => ({
      ...build,
      name: clean(build.name) || `方案 ${index + 1}`,
      sets: build.sets.filter((entry) => entry.setId || clean(entry.name) || clean(entry.bonus)),
      artifacts: build.artifacts.filter((artifact) => clean(artifact.name) || clean(artifact.reason))
    }));
    const next = normalizeTeam(source);
    const now = isoNow();
    if (teamEditor.mode === 'new') {
      next.createdAt = now;
      next.updatedAt = now;
      state.teams.push(next);
      if (!persistState()) {
        state.teams.pop();
        return;
      }
      teamEditor = { mode: 'edit', id: next.id, draft: normalizeTeam(deepClone(next)) };
      showToast('配队已创建。', 'success');
      navigate(teamHref(next.id));
      return;
    }
    const index = state.teams.findIndex((team) => team.id === next.id);
    if (index < 0) {
      showToast('这套配队已不存在，无法保存。', 'error');
      return;
    }
    const previous = state.teams[index];
    next.createdAt = previous.createdAt;
    next.updatedAt = now;
    state.teams[index] = next;
    if (!persistState()) {
      state.teams[index] = previous;
      return;
    }
    teamEditor = { mode: 'edit', id: next.id, draft: normalizeTeam(deepClone(next)) };
    refreshPage({ preserveScroll: true, chrome: true });
    showToast('配队已保存。', 'success');
  }

  async function deleteCurrentTeam() {
    if (teamEditor.mode === 'new') {
      navigate('#/teams');
      return;
    }
    const team = findTeam(teamEditor.id);
    if (!team) {
      navigate('#/teams');
      return;
    }
    const linked = countersUsingTeam(team.id);
    const messageParts = [`配队「${team.name || '未命名配队'}」将被删除。`];
    if (linked.length) messageParts.push(`有 ${linked.length} 条对策（${linked.map(counterTitle).join('、')}）引用了它，删除后会从这些对策的推荐配队中一并移除。`);
    const confirmed = await confirmDialog({
      title: '删除配队？',
      message: messageParts.join('\n'),
      confirmText: '删除配队',
      tone: 'danger'
    });
    if (!confirmed) return;
    const previousTeams = state.teams;
    const previousCounters = state.counters;
    const now = isoNow();
    state.teams = state.teams.filter((item) => item.id !== team.id);
    if (linked.length) {
      state.counters = state.counters.map((counter) => {
        if (!counter.counterTeamIds.includes(team.id)) return counter;
        return {
          ...counter,
          counterTeamIds: counter.counterTeamIds.filter((id) => id !== team.id),
          updatedAt: now
        };
      });
    }
    if (!persistState()) {
      state.teams = previousTeams;
      state.counters = previousCounters;
      return;
    }
    teamEditor = { mode: 'none', id: null, draft: null };
    navigate('#/teams');
    showToast(linked.length ? `配队已删除，并已从 ${linked.length} 条对策中移除引用。` : '配队已删除。', 'success', 3800);
  }

  /* ------------------------------------------------------------------------
     Counter notes
     ------------------------------------------------------------------------ */

  function counterSearchText(counter) {
    const teamText = counter.counterTeamIds.map((id) => {
      const team = findTeam(id);
      return team ? `${team.name} ${team.modes.join(' ')} ${teamHeroNames(team).join(' ')}` : '';
    }).join(' ');
    return [
      counter.title, counter.threatTags.join(' '), counter.enemyExamples.join(' '), counter.keyCards.join(' '),
      counter.judgment, counter.bpNotes, counter.patchVersion, statusLabel(counter.status), teamText
    ].join(' ');
  }

  function counterMatches(counter, f) {
    if (f.q && !matchesQuery(counterSearchText(counter), f.q)) return false;
    if (f.tag && !counter.threatTags.includes(f.tag)) return false;
    if (f.status && counter.status !== f.status) return false;
    return true;
  }

  function renderCounterCard(counter) {
    const teams = counter.counterTeamIds.map((id) => ({ id, team: findTeam(id) }));
    return `<article class="card card-hover counter-card">
      <div class="counter-head">
        <div style="min-width:0">
          <h3 class="counter-title"><a href="${counterHref(counter.id)}">${esc(counterTitle(counter))}</a></h3>
          <div class="counter-tags">${counter.threatTags.length ? counter.threatTags.map((tag) => tagChip(tag)).join('') : '<span class="chip chip-muted">未设置威胁标签</span>'}</div>
        </div>
        ${statusBadge(counter.status)}
      </div>
      ${clean(counter.judgment) ? `<blockquote class="counter-judgment">${esc(counter.judgment)}</blockquote>` : ''}
      ${counter.enemyExamples.length ? `<div class="counter-section">
        <span class="counter-label">敌方示例</span>
        <div class="counter-content"><div class="tag-row">${counter.enemyExamples.map((name) => `<span class="chip chip-neutral">${esc(name)}</span>`).join('')}</div></div>
      </div>` : ''}
      ${counter.keyCards.length ? `<div class="counter-section">
        <span class="counter-label">关键对策</span>
        <div class="counter-content"><div class="tag-row">${counter.keyCards.map((name) => `<span class="chip chip-gold">${esc(name)}</span>`).join('')}</div></div>
      </div>` : ''}
      <div class="counter-section">
        <span class="counter-label">推荐配队</span>
        <div class="counter-content">
          ${teams.length
            ? `<div class="counter-team-links">${teams.map(({ id, team }) => team
                ? `<a class="team-link-chip" href="${teamHref(team.id)}">${icon('swords', 13)}${esc(team.name || '未命名配队')}</a>`
                : `<span class="chip chip-orange">未知配队（${esc(id)}）</span>`).join('')}</div>`
            : '<span class="faint">尚未关联推荐配队</span>'}
        </div>
      </div>
      ${clean(counter.bpNotes) ? `<div class="counter-section">
        <span class="counter-label">BP 思路</span>
        <div class="counter-content">
          <details class="counter-bp">
            <summary>展开 BP / 选人思路</summary>
            <div class="counter-bp-body">${esc(counter.bpNotes)}</div>
          </details>
        </div>
      </div>` : ''}
      <div class="counter-card-foot">
        <div class="meta-line">
          <span class="meta-item">${icon('clock', 13)} ${esc(formatVerified(counter.lastVerified))}</span>
          <span class="meta-item">${esc(counter.patchVersion || '未填写版本')}</span>
        </div>
        <a class="btn btn-ghost btn-sm" href="${counterHref(counter.id)}">${icon('edit', 14)}编辑对策</a>
      </div>
    </article>`;
  }

  function renderCounterResultsHtml() {
    const f = filters.counters;
    const list = sortedByUpdated(state.counters.filter((counter) => counterMatches(counter, f)));
    const hasFilter = Boolean(clean(f.q) || f.tag || f.status);
    const bits = [];
    if (f.tag) bits.push(`威胁标签「${esc(f.tag)}」`);
    if (clean(f.q)) bits.push(`关键词「${esc(clean(f.q))}」`);
    if (f.status) bits.push(`状态「${esc(statusLabel(f.status))}」`);
    const summary = `<div class="filter-summary">
      <div>共 <strong>${list.length}</strong> 条对策${bits.length ? ` · ${bits.join(' · ')}` : ''}</div>
      ${hasFilter ? `<button class="btn btn-ghost btn-sm" type="button" data-action="clear-counter-filters">${icon('x', 14)}清除筛选</button>` : ''}
    </div>`;
    if (!list.length) {
      if (!state.counters.length) {
        return summary + `<div class="empty-state">
          <div class="empty-icon">${icon('shield', 24)}</div>
          <h2 class="empty-title">还没有对策笔记</h2>
          <p class="empty-desc">先想清楚「遇到什么威胁」，再写下判断条件和 BP 思路，并把推荐配队关联进来。之后就可以按威胁标签快速翻到这条笔记。</p>
          <a class="btn btn-primary" href="#/counters/new">${icon('plus', 16)}新建对策</a>
        </div>`;
      }
      return summary + `<div class="empty-state">
        <div class="empty-icon">${icon('search', 24)}</div>
        <h2 class="empty-title">没有符合条件的对策</h2>
        <p class="empty-desc">换个威胁标签，或清除关键词与状态筛选后再试。威胁标签是主要检索入口，敌方英雄、关键卡和配队名也能被搜索到。</p>
        <button class="btn btn-secondary" type="button" data-action="clear-counter-filters">清除筛选</button>
      </div>`;
    }
    return summary + `<div class="counter-grid">${list.map(renderCounterCard).join('')}</div>`;
  }

  function renderCounterThreatCloud() {
    const counts = new Map();
    state.counters.forEach((counter) => {
      counter.threatTags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
    });
    if (!counts.size) {
      return '<p class="threat-panel-empty">还没有威胁标签。新建第一条对策后，这里会出现可点击的标签入口。</p>';
    }
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'));
    return `<div class="threat-cloud">
      <button class="filter-chip is-all${!filters.counters.tag ? ' is-active' : ''}" type="button" data-action="filter-counter-tag" data-tag="">全部威胁<span class="count">${state.counters.length}</span></button>
      ${entries.map(([tag, count]) => `<button class="filter-chip${filters.counters.tag === tag ? ' is-active' : ''}" type="button" data-action="filter-counter-tag" data-tag="${esc(tag)}">${esc(tag)}<span class="count">${count}</span></button>`).join('')}
    </div>`;
  }

  function renderCountersPage() {
    const f = filters.counters;
    return `<div class="page">
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">COUNTER NOTES</div>
          <h1 class="page-title">对策笔记</h1>
          <p class="page-subtitle">先从敌方核心威胁标签进入，而不是只按英雄记忆。每条对策记录一句话判断条件、关键对策卡 / 神器、BP 思路，并可关联推荐应对配队。</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-primary" href="#/counters/new">${icon('plus', 16)}新建对策</a>
        </div>
      </div>
      <section class="threat-panel">
        <div class="threat-panel-head">
          <div>
            <h2 class="threat-panel-title">${icon('target', 16)}按威胁标签进入</h2>
            <p class="threat-panel-sub">点击敌方核心威胁，直接筛选出对应的判断条件与推荐配队；再次点击「全部威胁」即可取消。</p>
          </div>
        </div>
        ${renderCounterThreatCloud()}
      </section>
      <div class="filter-bar">
        <div class="filter-field is-search">
          <label for="counter-q">补充搜索</label>
          <div class="input-affix">${icon('search', 16)}<input class="input" id="counter-q" type="search" data-filter="counters.q" value="${esc(f.q)}" placeholder="搜索敌方英雄、判断条件、关键卡或配队…" autocomplete="off"></div>
        </div>
        <div class="filter-field">
          <label for="counter-status">版本状态</label>
          <select class="select" id="counter-status" data-filter="counters.status">
            <option value="">全部状态</option>
            ${STATUS_KEYS.map((key) => `<option value="${key}"${f.status === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="counter-results">${renderCounterResultsHtml()}</div>
    </div>`;
  }

  function counterThreatTagPicker(tags) {
    const selected = new Set(tags || []);
    const custom = (tags || []).filter((tag) => !THREAT_TAGS.includes(tag));
    return `<div class="tag-picker">
        ${THREAT_TAGS.map((tag) => `<label class="check-chip"><input type="checkbox" name="threatTags" value="${esc(tag)}"${selected.has(tag) ? ' checked' : ''}><span>${esc(tag)}</span></label>`).join('')}
      </div>
      <div class="field">
        <label class="field-label" for="counter-custom-tags">自定义威胁标签 <small>用逗号分隔，例如：开局免疫、双复活</small></label>
        <input class="input" id="counter-custom-tags" name="customTags" value="${esc(custom.join('、'))}" placeholder="填写列表里没有的威胁标签">
        <p class="field-hint">威胁标签是对策页的主要检索入口。选择多个标签时，按任一标签即可筛出这条对策。</p>
      </div>`;
  }

  function renderCounterTeamChoices(selectedIds) {
    const known = sortedByUpdated(state.teams);
    const missing = (selectedIds || []).filter((id) => !findTeam(id));
    if (!known.length && !missing.length) {
      return `<p class="section-desc">还没有可关联的配队。可以先保存这条对策，之后创建配队再回来编辑关联。</p>`;
    }
    const choice = (id, team) => {
      const checked = (selectedIds || []).includes(id);
      return `<label class="team-choice${checked ? ' is-checked' : ''}">
        <input type="checkbox" name="counterTeams" value="${esc(id)}"${checked ? ' checked' : ''}>
        <span class="team-choice-copy">
          <span class="team-choice-name">${team ? esc(team.name || '未命名配队') : '未知配队（可能已删除）'}</span>
          <span class="team-choice-meta">${team ? `${esc(team.modes.join(' / ') || '模式未指定')} · ${esc(teamHeroNames(team).join('、') || '未选择英雄')}` : '保留这个引用，保存时可手动取消'}</span>
        </span>
      </label>`;
    };
    return `<div class="team-choice-list">${known.map((team) => choice(team.id, team)).join('')}${missing.map((id) => choice(id, null)).join('')}</div>`;
  }

  function renderCounterForm(counter, isNew) {
    const value = counter || {
      id: '', title: '', threatTags: [], enemyExamples: [], counterTeamIds: [],
      keyCards: [], judgment: '', bpNotes: '', status: 'current', patchVersion: '', lastVerified: ''
    };
    return `<form id="counter-form" data-form="counter-edit" data-counter-id="${esc(isNew ? '' : value.id)}" novalidate>
      <div class="form-error" data-form-error role="alert"></div>
      <div class="section card panel">
        <div class="form-stack">
          <div class="form-section">
            <h3 class="form-section-title">威胁标签与一句话判断</h3>
            <div class="field">
              <label class="field-label" for="counter-title-field">对策标题 <small>可选，不填则用威胁标签作为标题</small></label>
              <input class="input" id="counter-title-field" name="title" value="${esc(value.title || '')}" placeholder="例如：禁被动 + 灭亡拆反击复活" autocomplete="off" autofocus>
            </div>
            ${counterThreatTagPicker(value.threatTags)}
            <div class="field">
              <label class="field-label" for="counter-judgment-field">一句话判断条件 <small>必填</small></label>
              <input class="input" id="counter-judgment-field" name="judgment" value="${esc(value.judgment || '')}" placeholder="例如：敌方同时有反击与复活时，优先禁被动 + 灭亡核心。" autocomplete="off">
            </div>
          </div>
          <div class="form-section">
            <h3 class="form-section-title">敌方示例与关键对策卡</h3>
            <div class="form-grid two">
              <div class="field">
                <label class="field-label" for="counter-enemies-field">敌方示例英雄 <small>用逗号分隔</small></label>
                <input class="input" id="counter-enemies-field" name="enemyExamples" value="${esc((value.enemyExamples || []).join('、'))}" placeholder="例如：蕾姆、律荷、光之天使安洁莉卡" autocomplete="off">
              </div>
              <div class="field">
                <label class="field-label" for="counter-cards-field">关键对策卡 / 神器 <small>用逗号分隔</small></label>
                <input class="input" id="counter-cards-field" name="keyCards" value="${esc((value.keyCards || []).join('、'))}" placeholder="例如：禁被动、灭亡效果、驱散" autocomplete="off">
              </div>
            </div>
          </div>
          <div class="form-section">
            <h3 class="form-section-title">推荐应对配队</h3>
            ${renderCounterTeamChoices(value.counterTeamIds)}
            <p class="field-hint">被勾选的配队在卡片和编辑页会显示「被以下对策引用」，可以反向查看。</p>
          </div>
          <div class="form-section">
            <h3 class="form-section-title">BP / 选人思路</h3>
            <div class="field">
              <label class="field-label" for="counter-bp-field">BP 与选人思路 <small>可选</small></label>
              <textarea class="textarea" id="counter-bp-field" name="bpNotes" rows="6" placeholder="1. 先确认对方的核心威胁…&#10;2. 我方需要保留哪些针对位…&#10;3. 抢速 / 后手的选择条件…">${esc(value.bpNotes || '')}</textarea>
            </div>
          </div>
          <div class="form-section">
            <h3 class="form-section-title">版本与状态</h3>
            <div class="form-grid three">
              <div class="field">
                <label class="field-label" for="counter-status-field">状态</label>
                <select class="select" id="counter-status-field" name="status">
                  ${STATUS_KEYS.map((key) => `<option value="${key}"${normalizeStatus(value.status) === key ? ' selected' : ''}>${esc(STATUS[key].label)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="counter-patch-field">适用版本</label>
                <input class="input" id="counter-patch-field" name="patchVersion" value="${esc(value.patchVersion || '')}" placeholder="例如：2026.12">
              </div>
              <div class="field">
                <label class="field-label" for="counter-verified-field">最后验证日期</label>
                <input class="input" id="counter-verified-field" name="lastVerified" type="date" value="${esc(value.lastVerified || '')}">
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="form-actions" style="margin-top:16px">
        <a class="btn btn-ghost" href="#/counters">取消</a>
        <button class="btn btn-primary" type="submit">${icon('save', 16)}${isNew ? '保存对策' : '保存修改'}</button>
      </div>
    </form>`;
  }

  function renderCounterNewPage() {
    return `<div class="page">
      <a class="back-link" href="#/counters">${icon('arrow-left', 15)}返回对策笔记</a>
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">NEW COUNTER</div>
          <h1 class="page-title">新建对策</h1>
          <p class="page-subtitle">用威胁标签给对策分类，再写下一句话判断条件和 BP 思路。保存后可以在配队页面看到反向引用。</p>
        </div>
      </div>
      ${renderCounterForm(null, true)}
    </div>`;
  }

  function renderCounterEditPage(counter) {
    return `<div class="page">
      <a class="back-link" href="#/counters">${icon('arrow-left', 15)}返回对策笔记</a>
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">COUNTER EDITOR</div>
          <h1 class="page-title">编辑对策</h1>
          <p class="page-subtitle">${esc(counterTitle(counter))}</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-danger" type="button" data-action="delete-counter" data-counter-id="${esc(counter.id)}">${icon('trash', 15)}删除对策</button>
          <button class="btn btn-primary" type="submit" form="counter-form">${icon('save', 16)}保存修改</button>
        </div>
      </div>
      ${renderCounterForm(counter, false)}
    </div>`;
  }

  function readCounterForm(form) {
    const data = new FormData(form);
    const tags = Array.from(form.querySelectorAll('input[name="threatTags"]:checked')).map((input) => input.value);
    tags.push(...splitList(data.get('customTags')));
    const teams = Array.from(form.querySelectorAll('input[name="counterTeams"]:checked')).map((input) => input.value);
    return {
      title: clean(data.get('title')),
      threatTags: uniq(tags),
      enemyExamples: splitList(data.get('enemyExamples')),
      keyCards: splitList(data.get('keyCards')),
      counterTeamIds: uniq(teams),
      judgment: clean(data.get('judgment')),
      bpNotes: text(data.get('bpNotes')),
      status: normalizeStatus(data.get('status')),
      patchVersion: clean(data.get('patchVersion')),
      lastVerified: normalizeDate(data.get('lastVerified'))
    };
  }

  function saveCounterFromForm(form) {
    clearFormError(form);
    const counterId = clean(form.dataset.counterId);
    const data = readCounterForm(form);
    if (!data.threatTags.length) {
      setFormError(form, '请至少选择一个威胁标签（也可以填写自定义威胁标签）。', form.querySelector('input[name="threatTags"]'));
      showToast('请至少选择一个威胁标签。', 'warning');
      return;
    }
    if (!data.judgment) {
      setFormError(form, '请填写一句话判断条件。', form.querySelector('[name="judgment"]'));
      showToast('请填写一句话判断条件。', 'warning');
      return;
    }
    const now = isoNow();
    if (counterId) {
      const existing = findCounter(counterId);
      if (!existing) {
        showToast('这条对策已不存在，无法保存。', 'error');
        return;
      }
      const previous = deepClone(existing);
      Object.assign(existing, data, { updatedAt: now });
      if (!persistState()) {
        state.counters = state.counters.map((item) => (item.id === counterId ? previous : item));
        return;
      }
      refreshPage({ preserveScroll: true, chrome: true });
      showToast('对策已保存。', 'success');
      return;
    }
    const next = normalizeCounter({
      id: newId('counter'), ...data, createdAt: now, updatedAt: now
    });
    state.counters.push(next);
    if (!persistState()) {
      state.counters.pop();
      return;
    }
    showToast('对策已创建。', 'success');
    navigate(counterHref(next.id));
  }

  async function deleteCounter(counterId) {
    const counter = findCounter(counterId);
    if (!counter) return;
    const linkedTeams = counter.counterTeamIds.map((id) => findTeam(id)).filter(Boolean);
    const confirmed = await confirmDialog({
      title: '删除这条对策？',
      message: `「${counterTitle(counter)}」将被删除。${linkedTeams.length ? `它会从 ${linkedTeams.map((team) => team.name).join('、')} 的引用关系中移除。` : ''}`,
      confirmText: '删除对策',
      tone: 'danger'
    });
    if (!confirmed) return;
    const previous = state.counters;
    state.counters = state.counters.filter((item) => item.id !== counterId);
    if (!persistState()) {
      state.counters = previous;
      return;
    }
    navigate('#/counters');
    showToast('对策已删除。', 'success');
  }

  /* ------------------------------------------------------------------------
     Global search modal
     ------------------------------------------------------------------------ */

  const SEARCH_TYPES = [
    { key: 'all', label: '全部' },
    { key: 'heroes', label: '英雄' },
    { key: 'sets', label: '套装' },
    { key: 'teams', label: '配队' },
    { key: 'counters', label: '对策' }
  ];

  function openSearchModal() {
    searchState.query = '';
    searchState.type = 'all';
    searchState.status = '';
    searchState.mode = '';
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">全局搜索</h2>
          <p class="modal-subtitle">按昵称、正式名、标签、模式、状态与文本内容，同时搜索英雄、套装、配队和对策。</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div class="search-box">
          ${icon('search', 18)}
          <input class="input" type="search" data-search-input value="" placeholder="输入昵称、标签、配队名、威胁标签…" autocomplete="off" spellcheck="false" aria-label="全局搜索关键词">
        </div>
        <div class="search-tabs" id="search-tabs">
          ${SEARCH_TYPES.map((type) => `<button class="search-tab${type.key === 'all' ? ' is-active' : ''}" type="button" data-action="search-type" data-search-type="${type.key}">${esc(type.label)}</button>`).join('')}
        </div>
        <div class="search-filters">
          <select class="select select-sm" data-search-filter="status" aria-label="按状态筛选">
            <option value="">全部状态</option>
            ${STATUS_KEYS.map((key) => `<option value="${key}">${esc(STATUS[key].label)}</option>`).join('')}
          </select>
          <select class="select select-sm" data-search-filter="mode" aria-label="按配队模式筛选">
            <option value="">全部配队模式</option>
            ${TEAM_MODES.map((mode) => `<option value="${mode}">${mode}</option>`).join('')}
          </select>
          <span class="field-hint">模式筛选只作用于配队；状态筛选作用于全部类型。</span>
        </div>
        <div class="search-results" id="search-results"></div>
      </div>`, {
      className: 'search-modal',
      initialFocus: '[data-search-input]'
    });
    renderSearchResults();
  }

  function searchHasFilter() {
    return Boolean(searchState.status || searchState.mode || searchState.type !== 'all');
  }

  function searchAllGroups() {
    const q = clean(searchState.query);
    const status = searchState.status;
    const mode = searchState.mode;
    const type = searchState.type;
    const groups = [];
    const wants = (key) => type === 'all' || type === key;

    if (mode) {
      if (type !== 'all' && type !== 'teams') return { groups: [], modeRestricted: true };
      if (!wants('teams')) return { groups: [], modeRestricted: false };
      const items = sortedByUpdated(state.teams.filter((team) => {
        if (!team.modes.includes(mode)) return false;
        if (status && team.status !== status) return false;
        return matchesQuery(teamSearchText(team), q);
      }));
      if (items.length) groups.push({ key: 'teams', label: '配队', items });
      return { groups, modeRestricted: false };
    }

    if (wants('heroes')) {
      const items = sortedByUpdated(state.heroes.filter((hero) => {
        if (status && hero.status !== status) return false;
        return matchesQuery(heroSearchText(hero), q);
      }));
      if (items.length) groups.push({ key: 'heroes', label: '英雄', items });
    }
    if (wants('sets')) {
      const items = state.sets.filter((set) => {
        if (status && set.status !== status) return false;
        return matchesQuery(setSearchText(set), q);
      }).sort((a, b) => text(a.name).localeCompare(text(b.name), 'zh-CN'));
      if (items.length) groups.push({ key: 'sets', label: '套装', items });
    }
    if (wants('teams')) {
      const items = sortedByUpdated(state.teams.filter((team) => {
        if (status && team.status !== status) return false;
        return matchesQuery(teamSearchText(team), q);
      }));
      if (items.length) groups.push({ key: 'teams', label: '配队', items });
    }
    if (wants('counters')) {
      const items = sortedByUpdated(state.counters.filter((counter) => {
        if (status && counter.status !== status) return false;
        return matchesQuery(counterSearchText(counter), q);
      }));
      if (items.length) groups.push({ key: 'counters', label: '对策', items });
    }
    return { groups, modeRestricted: false };
  }

  function searchResultItemHtml(groupKey, item) {
    if (groupKey === 'heroes') {
      return {
        href: heroHref(item.id),
        iconHtml: `<span class="search-result-icon">${heroThumb(item, 'sm')}</span>`,
        title: `${heroFullLabel(item)} · ${statusLabel(item.status)}`,
        desc: `${item.mechanicTags.join(' / ') || '暂无标签'}${(item.builds || []).length ? ` · 配装 ${(item.builds || []).length} 套` : ''}${item.patchVersion ? ` · ${item.patchVersion}` : ''}${item.notes ? ` · ${clean(item.notes).replace(/\s+/g, ' ').slice(0, 52)}` : ''}`
      };
    }
    if (groupKey === 'sets') {
      return {
        href: `#/sets?q=${encodeURIComponent(item.name)}`,
        iconHtml: `<span class="search-result-icon">${icon('layers', 17)}</span>`,
        title: `${item.name} · ${item.pieces} 件套 · ${statusLabel(item.status)}`,
        desc: `${item.value || '未填写数值'}${item.bonus ? ` · ${clean(item.bonus).replace(/\s+/g, ' ').slice(0, 64)}` : ''}`
      };
    }
    if (groupKey === 'teams') {
      return {
        href: teamHref(item.id),
        iconHtml: `<span class="search-result-icon">${icon('swords', 17)}</span>`,
        title: `${item.name || '未命名配队'} · ${item.modes.join(' / ') || '模式未指定'} · ${statusLabel(item.status)}`,
        desc: `${teamHeroNames(item).join(' / ') || '未选择英雄'} · ${item.builds.length} 套配装`
      };
    }
    return {
      href: counterHref(item.id),
      iconHtml: `<span class="search-result-icon">${icon('shield', 17)}</span>`,
      title: `${counterTitle(item)} · ${statusLabel(item.status)}`,
      desc: `${item.threatTags.join(' / ') || '未设置威胁标签'}${item.judgment ? ` · ${clean(item.judgment).replace(/\s+/g, ' ').slice(0, 56)}` : ''}`
    };
  }

  function renderSearchResults() {
    const container = document.getElementById('search-results');
    if (!container) return;
    document.querySelectorAll('#search-tabs .search-tab').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.searchType === searchState.type);
    });
    const q = clean(searchState.query);
    if (!q && !searchHasFilter()) {
      container.innerHTML = `<div class="search-hint">
        <strong>从这里开始查</strong><br>可以搜昵称「木飞剑」、机制「破甲」、模式「RTA」、威胁「反击+夹击」，也可以只选状态筛选。
        <div class="search-quick">
          <button class="filter-chip" type="button" data-action="search-suggestion" data-query="破甲">破甲</button>
          <button class="filter-chip" type="button" data-action="search-suggestion" data-query="反击+夹击">反击+夹击</button>
          <button class="filter-chip" type="button" data-action="search-suggestion" data-query="RTA">RTA</button>
          <button class="filter-chip" type="button" data-action="search-suggestion" data-query="速度">速度</button>
        </div>
      </div>`;
      return;
    }
    const { groups, modeRestricted } = searchAllGroups();
    if (modeRestricted) {
      container.innerHTML = `<div class="search-empty"><strong>当前只搜索配队</strong>已设置配队模式筛选。请把类型切回「全部」或「配队」，或清除配队模式筛选。</div>`;
      return;
    }
    if (!groups.length) {
      container.innerHTML = `<div class="search-empty"><strong>没有找到匹配内容</strong>试试更短的关键词，或调整状态、配队模式筛选。</div>`;
      return;
    }
    container.innerHTML = groups.map((group) => {
      const shown = group.items.slice(0, 8);
      const more = group.items.length - shown.length;
      return `<section class="search-group">
        <h3 class="search-group-title">${esc(group.label)}<span class="chip chip-muted">${group.items.length}</span></h3>
        ${shown.map((item) => {
          const info = searchResultItemHtml(group.key, item);
          return `<a class="search-result" href="${info.href}">
            ${info.iconHtml}
            <span class="search-result-main">
              <span class="search-result-title">${esc(info.title)}</span>
              <span class="search-result-desc">${esc(info.desc)}</span>
            </span>
            ${icon('chevron-right', 16)}
          </a>`;
        }).join('')}
        ${more > 0 ? `<div class="field-hint" style="padding:4px 10px 0">还有 ${more} 条结果，输入更精确的关键词可以缩小范围。</div>` : ''}
      </section>`;
    }).join('');
  }

  /* ------------------------------------------------------------------------
     Data center: export, import, demo data, local storage
     ------------------------------------------------------------------------ */

  function missingImageReferences() {
    return uniq(
      state.heroes.flatMap((hero) => hero.imageIds || []).filter((id) => !imageCache.has(id))
    );
  }

  function fileStamp() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  }

  function downloadBlob(blob, fileName, mime = 'application/octet-stream') {
    const typedBlob = blob instanceof Blob && blob.type ? blob : new Blob([blob], { type: mime });
    const url = URL.createObjectURL(typedBlob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function formatImportTime(value) {
    if (!value) return '未记录导出时间';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return text(value);
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  async function exportAllData() {
    try {
      const refs = referencedImages();
      const missing = missingImageReferences();
      const images = [];
      for (const { record, hero } of refs) {
        const dataUrl = await blobToDataURL(record.blob);
        images.push({
          id: record.id,
          heroId: record.heroId || hero.id,
          caption: record.caption || '',
          name: record.name || '',
          mime: record.mime || record.blob.type || 'image/png',
          size: record.size || record.blob.size || 0,
          createdAt: record.createdAt || '',
          updatedAt: record.updatedAt || '',
          dataUrl
        });
      }
      const payload = {
        format: 'e7-personal-kb',
        formatVersion: 1,
        app: APP_NAME,
        appVersion: APP_VERSION,
        exportedAt: isoNow(),
        data: {
          heroes: state.heroes,
          sets: state.sets,
          teams: state.teams,
          counters: state.counters,
          rankings: state.rankings
        },
        images
      };
      const json = JSON.stringify(payload, null, 2);
      downloadBlob(new Blob([json], { type: 'application/json;charset=utf-8' }), `e7-kb-${fileStamp()}.json`);
      showToast(`已导出 ${state.heroes.length + state.sets.length + state.teams.length + state.counters.length} 条记录与 ${images.length} 张图片。`, 'success', 4200);
      if (missing.length) {
        showToast(`有 ${missing.length} 个图片引用在本机找不到文件，未写入导出包。请先在英雄详情里处理缺失图片。`, 'warning', 6000);
      }
    } catch (error) {
      console.error(error);
      showToast(`导出失败：${error.message || '未知错误'}`, 'error', 5400);
    }
  }

  function validateImportPayload(input, fileName) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { error: 'JSON 顶层必须是一个对象，未找到可导入的数据。' };
    }
    const format = clean(input.format);
    if (format && format !== 'e7-personal-kb') {
      return { error: `不支持的数据格式：${format}。请选择由本应用导出的 JSON 备份。` };
    }
    const data = input.data && typeof input.data === 'object' && !Array.isArray(input.data) ? input.data : input;
    const keys = ['heroes', 'sets', 'teams', 'counters'];
    for (const key of keys) {
      if (key in data && !Array.isArray(data[key])) {
        return { error: `字段 ${key} 应该是数组，当前不是，无法导入。` };
      }
    }
    if (data.rankings !== undefined) {
      if (!data.rankings || typeof data.rankings !== 'object' || Array.isArray(data.rankings)) {
        return { error: '字段 rankings 应该是对象（包含 t0 / t05 / t1 / t2 / t3 数组）。' };
      }
      for (const tier of RANK_TIERS) {
        const ids = data.rankings[tier.key];
        if (ids !== undefined && !Array.isArray(ids)) {
          return { error: `字段 rankings.${tier.key} 应该是数组，当前不是，无法导入。` };
        }
      }
    }
    if (!keys.some((key) => Array.isArray(data[key]) || key in data) && !('rankings' in data)) {
      return { error: '没有找到 heroes / sets / teams / counters / rankings 数据，无法导入。' };
    }
    let rawImages = [];
    if (input.images !== undefined) {
      if (!Array.isArray(input.images)) return { error: '字段 images 应该是数组。' };
      rawImages = input.images;
    } else if (Array.isArray(data.images)) {
      rawImages = data.images;
    }
    const nextState = normalizeState({
      data: {
        heroes: Array.isArray(data.heroes) ? data.heroes : [],
        sets: Array.isArray(data.sets) ? data.sets : [],
        teams: Array.isArray(data.teams) ? data.teams : [],
        counters: Array.isArray(data.counters) ? data.counters : [],
        rankings: data.rankings
      }
    });
    const imageIds = new Set(rawImages.map((image) => clean(image && image.id)).filter(Boolean));
    const referenced = uniq(nextState.heroes.flatMap((hero) => hero.imageIds));
    const missingRefIds = referenced.filter((id) => !imageIds.has(id));
    const withoutData = rawImages.filter((image) => !image || (!image.dataUrl && !image.data && !image.dataURL)).length;
    return {
      fileName: fileName || '未命名文件',
      format: format || '未声明格式',
      formatVersion: input.formatVersion || input.schemaVersion || '',
      exportedAt: clean(input.exportedAt),
      state: nextState,
      images: rawImages,
      counts: {
        heroes: nextState.heroes.length,
        sets: nextState.sets.length,
        teams: nextState.teams.length,
        counters: nextState.counters.length,
        rankings: rankingHeroIds(nextState.rankings).length,
        images: rawImages.length
      },
      missingRefIds,
      imagesWithoutData: withoutData
    };
  }

  function handleImportFilePick() {
    pickFiles({ multiple: false, accept: '.json,application/json' }, async (files) => {
      const file = files[0];
      if (!file) return;
      if (file.size > MAX_IMPORT_BYTES) {
        showToast(`文件过大（${formatBytes(file.size)}），导入文件上限为 ${formatBytes(MAX_IMPORT_BYTES)}。`, 'error', 5200);
        return;
      }
      let parsed;
      try {
        const rawText = await file.text();
        parsed = JSON.parse(rawText);
      } catch (error) {
        console.error(error);
        showToast('读取失败：这个文件不是有效的 JSON，或文件已损坏。', 'error', 5200);
        return;
      }
      const result = validateImportPayload(parsed, file.name);
      if (result.error) {
        showToast(result.error, 'error', 5600);
        return;
      }
      openImportPreview(result);
    });
  }

  /* ------------------------------------------------------------------------
     Word (.docx) hero template import
     ------------------------------------------------------------------------ */

  const DOCX_FIELD_LABELS = new Map([
    ['昵称/外号', 'nickname'],
    ['昵称', 'nickname'],
    ['外号', 'nickname'],
    ['正式名', 'name'],
    ['正式名称', 'name'],
    ['属性', 'element'],
    ['元素', 'element'],
    ['职业', 'className'],
    ['获取方式', 'acquisition'],
    ['机制标签', 'tags'],
    ['自定义标签', 'tags'],
    ['标签', 'tags'],
    ['状态', 'status'],
    ['适用版本', 'patchVersion'],
    ['版本', 'patchVersion'],
    ['最后验证日期', 'lastVerified'],
    ['验证日期', 'lastVerified'],
    ['备注', 'notes'],
    ['使用笔记', 'notes'],
    ['使用笔记/机制说明', 'notes']
  ]);
  const DOCX_IGNORED_LABELS = new Set(['字段', '项目', '内容', '值']);
  const DOCX_SKIP_XML_NAMES = new Set([
    'pPr', 'rPr', 'tblPr', 'trPr', 'tcPr', 'sectPr', 'del', 'moveFrom',
    'instrText', 'delText', 'bookmarkStart', 'bookmarkEnd', 'commentRangeStart',
    'commentRangeEnd', 'proofErr', 'sdtPr'
  ]);

  function docxNormalizeLabel(label) {
    let result = clean(label).replace(/\u00a0/g, ' ');
    result = result.replace(/[:：]+\s*$/g, '').trim();
    result = result.replace(/[（(]\s*(?:必填|选填|可选)\s*[)）]\s*$/g, '').trim();
    result = result.replace(/[\s:：]+$/g, '').replace(/\s+/g, '').toLowerCase();
    return result;
  }

  function docxLabelInfo(label) {
    const normalized = docxNormalizeLabel(label);
    return {
      normalized,
      key: DOCX_FIELD_LABELS.get(normalized) || '',
      ignored: !normalized || DOCX_IGNORED_LABELS.has(normalized)
    };
  }

  function docxFirstElementByLocalName(root, localName) {
    if (!root) return null;
    const elements = root.getElementsByTagName('*');
    for (let index = 0; index < elements.length; index += 1) {
      if (elements[index].localName === localName) return elements[index];
    }
    return null;
  }

  function docxDirectChildren(parent, localName) {
    if (!parent) return [];
    const result = [];
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 1 && node.localName === localName) result.push(node);
    }
    return result;
  }

  function docxFindZipEnd(bytes, view) {
    const minimum = Math.max(0, bytes.length - 65557);
    for (let offset = bytes.length - 22; offset >= minimum; offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054b50) return offset;
    }
    return -1;
  }

  function docxReadZip(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 22) throw new Error('文件不是有效的 .docx 文档。');
    const view = new DataView(buffer);
    const endOffset = docxFindZipEnd(bytes, view);
    if (endOffset < 0) throw new Error('文件不是有效的 .docx 文档（未找到 ZIP 目录）。');
    const disk = view.getUint16(endOffset + 4, true);
    const directoryDisk = view.getUint16(endOffset + 6, true);
    const entryCount = view.getUint16(endOffset + 10, true);
    const directorySize = view.getUint32(endOffset + 12, true);
    const directoryOffset = view.getUint32(endOffset + 16, true);
    if (disk !== 0 || directoryDisk !== 0) throw new Error('不支持分卷压缩的 Word 文档。');
    if (entryCount === 0xffff || directorySize === 0xffffffff || directoryOffset === 0xffffffff) {
      throw new Error('暂不支持 ZIP64 格式的 Word 文档。');
    }
    if (directoryOffset + directorySize > bytes.length) throw new Error('Word 文档目录不完整。');
    const entries = new Map();
    let offset = directoryOffset;
    for (let index = 0; index < entryCount; index += 1) {
      if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) {
        throw new Error('Word 文档目录已损坏。');
      }
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const uncompressedSize = view.getUint32(offset + 24, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff || localOffset === 0xffffffff) {
        throw new Error('暂不支持 ZIP64 格式的 Word 文档。');
      }
      if (offset + 46 + nameLength > bytes.length) throw new Error('Word 文档目录已损坏。');
      const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLength);
      const name = new TextDecoder('utf-8').decode(nameBytes).replace(/\\/g, '/').replace(/^\/+/, '');
      if (nameLength && !name.endsWith('/')) {
        entries.set(name.toLowerCase(), { name, method, compressedSize, uncompressedSize, localOffset });
      }
      offset += 46 + nameLength + extraLength + commentLength;
    }
    return { bytes, view, entries };
  }

  async function docxExtractZipEntry(zip, entry) {
    if (entry.localOffset + 30 > zip.bytes.length) throw new Error('Word 文档内部文件不完整。');
    if (zip.view.getUint32(entry.localOffset, true) !== 0x04034b50) throw new Error('Word 文档内部文件头损坏。');
    const flags = zip.view.getUint16(entry.localOffset + 6, true);
    if (flags & 0x0001) throw new Error('不支持加密的 Word 文档。');
    const nameLength = zip.view.getUint16(entry.localOffset + 26, true);
    const extraLength = zip.view.getUint16(entry.localOffset + 28, true);
    const dataStart = entry.localOffset + 30 + nameLength + extraLength;
    const dataEnd = dataStart + entry.compressedSize;
    if (dataEnd > zip.bytes.length) throw new Error('Word 文档内部文件不完整。');
    const compressed = zip.bytes.subarray(dataStart, dataEnd);
    if (entry.method === 0) {
      const copy = compressed.slice();
      return copy.buffer;
    }
    if (entry.method !== 8) throw new Error('Word 文档使用了不支持的压缩方式。');
    if (typeof DecompressionStream !== 'function') {
      throw new Error('当前浏览器不支持解压 Word 文档所需的 DecompressionStream，请升级浏览器。');
    }
    let stream;
    try {
      stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    } catch (error) {
      throw new Error('当前浏览器不支持解压 Word 文档所需的 deflate-raw 格式，请升级浏览器。');
    }
    return new Response(stream).arrayBuffer();
  }

  function docxParseXml(buffer, description) {
    const xml = new TextDecoder('utf-8').decode(new Uint8Array(buffer));
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error(`${description}不是有效的 XML。`);
    return doc;
  }

  function docxZipPath(path) {
    const parts = [];
    for (const rawPart of text(path).replace(/\\/g, '/').split('/')) {
      const part = clean(rawPart);
      if (!part || part === '.') continue;
      if (part === '..') {
        parts.pop();
        continue;
      }
      parts.push(part);
    }
    return parts.join('/');
  }

  function docxResolveTarget(target) {
    let value = clean(target).replace(/\\/g, '/');
    try { value = decodeURIComponent(value); } catch (error) { /* keep the raw path */ }
    if (value.startsWith('/')) return docxZipPath(value.slice(1));
    return docxZipPath(`word/${value}`);
  }

  function docxDetectImageMime(bytes) {
    const len = bytes.length;
    if (len >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
      bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A) return 'image/png';
    if (len >= 3 && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'image/jpeg';
    if (len >= 6) {
      const head = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5]);
      if (head === 'GIF87a' || head === 'GIF89a') return 'image/gif';
    }
    if (len >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
    if (len >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4D) return 'image/bmp';
    if (len >= 4 && bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0) return 'image/x-icon';
    if (len >= 12) {
      const boxType = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      if (boxType === 'ftyp' && (brand === 'avif' || brand === 'avis')) return 'image/avif';
    }
    if (len && (bytes[0] === 0x3C || bytes[0] === 0xEF)) {
      try {
        const head = new TextDecoder('utf-8').decode(bytes.subarray(0, Math.min(len, 8192))).trimStart();
        if (/^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return 'image/svg+xml';
      } catch (error) { /* not SVG text */ }
    }
    return '';
  }

  function docxCollectParagraph(paragraph) {
    const result = { text: '', images: [] };
    function walk(node) {
      if (!node || node.nodeType !== 1) return;
      const local = node.localName;
      if (local === 'AlternateContent') {
        const children = Array.from(node.childNodes).filter((child) => child.nodeType === 1);
        const selected = children.find((child) => child.localName === 'Choice') ||
          children.find((child) => child.localName === 'Fallback');
        if (selected) walk(selected);
        return;
      }
      if (DOCX_SKIP_XML_NAMES.has(local)) return;
      if (local === 'blip' || local === 'imagedata') {
        const attribute = local === 'blip' ? 'embed' : 'id';
        const relId = clean(node.getAttributeNS(DOCX_REL_NS, attribute) || node.getAttribute(`r:${attribute}`) || '');
        if (relId) result.images.push(relId);
        return;
      }
      if (node.namespaceURI === DOCX_WORD_NS) {
        if (local === 't') {
          result.text += node.textContent || '';
          return;
        }
        if (local === 'tab') {
          result.text += '\t';
          return;
        }
        if (local === 'br' || local === 'cr') {
          result.text += '\n';
          return;
        }
        if (local === 'noBreakHyphen') {
          result.text += '-';
          return;
        }
        if (local === 'softHyphen') return;
      }
      for (const child of Array.from(node.childNodes)) walk(child);
    }
    walk(paragraph);
    return result;
  }

  function docxCellText(cell) {
    return docxDirectChildren(cell, 'p')
      .map((paragraph) => docxCollectParagraph(paragraph).text.replace(/\u00a0/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
  }

  function docxParseStatus(value) {
    const raw = clean(value).toLowerCase();
    if (!raw) return '';
    if (Object.prototype.hasOwnProperty.call(STATUS, raw)) return raw;
    if (['当前有效', '有效', '现行', 'current'].includes(raw)) return 'current';
    if (['待验证', '待确认', 'pending'].includes(raw)) return 'pending';
    if (['已过时', '过时', '过期', 'outdated'].includes(raw)) return 'outdated';
    return '';
  }

  function docxNormalizeDate(value) {
    let raw = clean(value).replace(/\u00a0/g, ' ');
    if (!raw) return '';
    raw = raw.replace(/[年./]/g, '-').replace(/月/g, '-').replace(/日/g, '').replace(/\s+/g, '');
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
    if (match) raw = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    return normalizeDate(raw);
  }

  async function parseDocxHeroTemplate(file) {
    if (!file || typeof file.arrayBuffer !== 'function') throw new Error('无法读取所选文件。');
    const buffer = await file.arrayBuffer();
    const zip = docxReadZip(buffer);
    const documentEntry = zip.entries.get('word/document.xml');
    if (!documentEntry) throw new Error('不是有效的 Word .docx 文档：缺少 word/document.xml。');
    if (documentEntry.uncompressedSize > MAX_DOCX_XML_BYTES) throw new Error('Word 文档正文过大，无法导入。');
    const documentDoc = docxParseXml(await docxExtractZipEntry(zip, documentEntry), 'Word 文档正文');
    const body = docxFirstElementByLocalName(documentDoc, 'body');
    if (!body) throw new Error('Word 文档缺少正文内容。');

    const relationships = new Map();
    const relationshipsEntry = zip.entries.get('word/_rels/document.xml.rels');
    if (relationshipsEntry) {
      if (relationshipsEntry.uncompressedSize > MAX_DOCX_XML_BYTES) throw new Error('Word 文档图片关系文件过大。');
      const relationshipsDoc = docxParseXml(await docxExtractZipEntry(zip, relationshipsEntry), 'Word 文档图片关系文件');
      const nodes = relationshipsDoc.getElementsByTagName('*');
      for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index];
        if (node.localName !== 'Relationship') continue;
        const id = clean(node.getAttribute('Id'));
        if (!id) continue;
        relationships.set(id, {
          target: clean(node.getAttribute('Target')),
          mode: lower(node.getAttribute('TargetMode'))
        });
      }
    }

    const warnings = [];
    const warningSet = new Set();
    const addWarning = (message) => {
      const note = clean(message);
      if (!note || warningSet.has(note)) return;
      warningSet.add(note);
      warnings.push(note);
    };
    const cards = [];
    let currentCard = null;
    let loadedImageBytes = 0;

    function startCard() {
      currentCard = {
        nickname: '',
        name: '',
        element: '',
        className: '',
        acquisition: '',
        patchVersion: '',
        lastVerified: '',
        hasStatus: false,
        status: 'current',
        mechanicTags: [],
        notes: '',
        images: []
      };
      cards.push(currentCard);
      return currentCard;
    }

    async function loadImage(relId) {
      const rel = relationships.get(relId);
      if (!rel) {
        addWarning('文档中有图片关系缺失，已跳过对应图片。');
        return null;
      }
      if (rel.mode === 'external') {
        addWarning('文档包含链接到外部文件的图片；外部链接图片无法导入，请插入本地图片文件。');
        return null;
      }
      const path = docxResolveTarget(rel.target);
      const entry = zip.entries.get(lower(path));
      if (!entry) {
        addWarning(`文档中缺少图片文件：${clean(rel.target) || path || '未知路径'}`);
        return null;
      }
      if (entry.uncompressedSize > MAX_IMAGE_BYTES) {
        addWarning(`图片 ${entry.name} 超过 ${formatBytes(MAX_IMAGE_BYTES)}，已跳过。`);
        return null;
      }
      if (loadedImageBytes + (entry.uncompressedSize || 0) > MAX_DOCX_IMAGE_TOTAL_BYTES) {
        addWarning('文档内图片总大小超过导入上限，剩余图片已跳过。');
        return null;
      }
      let imageBuffer;
      try {
        imageBuffer = await docxExtractZipEntry(zip, entry);
      } catch (error) {
        addWarning(`图片 ${entry.name} 读取失败，已跳过。`);
        return null;
      }
      if (imageBuffer.byteLength > MAX_IMAGE_BYTES) {
        addWarning(`图片 ${entry.name} 超过 ${formatBytes(MAX_IMAGE_BYTES)}，已跳过。`);
        return null;
      }
      if (loadedImageBytes + imageBuffer.byteLength > MAX_DOCX_IMAGE_TOTAL_BYTES) {
        addWarning('文档内图片总大小超过导入上限，剩余图片已跳过。');
        return null;
      }
      const bytes = new Uint8Array(imageBuffer);
      const mime = docxDetectImageMime(bytes);
      if (!mime || !ALLOWED_IMAGE_MIME.has(mime)) {
        addWarning(`图片 ${entry.name} 的格式不受支持，已跳过。`);
        return null;
      }
      loadedImageBytes += bytes.byteLength;
      return {
        blob: new Blob([bytes], { type: mime }),
        mime,
        name: entry.name.split('/').pop() || `image.${extensionForMime(mime)}`,
        size: bytes.byteLength,
        caption: ''
      };
    }

    async function processParagraph(paragraph) {
      const collected = docxCollectParagraph(paragraph);
      const paragraphText = collected.text.replace(/\u00a0/g, ' ').trim();
      if (/^英雄资料(?:\s*#?\s*\d+)?\s*[:：]?$/.test(paragraphText)) startCard();
      const images = [];
      for (const relId of collected.images) {
        const image = await loadImage(relId);
        if (image) images.push(image);
      }
      if (images.length) {
        if (!currentCard) addWarning('文档开头有图片没有对应的英雄资料，已跳过。');
        else currentCard.images.push(...images);
      }
      if (!currentCard) return;
      const captionMatch = /^(?:图片说明|说明)\s*[:：]\s*([\s\S]+)$/.exec(paragraphText);
      if (captionMatch) {
        const target = images.length ? images[images.length - 1] : currentCard.images[currentCard.images.length - 1];
        if (target) {
          const caption = clean(captionMatch[1]);
          if (caption) target.caption = target.caption ? `${target.caption}\n${caption}` : caption;
        }
      }
    }

    function processTable(table) {
      const entries = [];
      for (const row of docxDirectChildren(table, 'tr')) {
        const cells = docxDirectChildren(row, 'tc').map((cell) => docxCellText(cell));
        if (cells.length < 2) continue;
        const label = clean(cells[0]);
        const value = cells.slice(1).join('\n').trim();
        if (!label) continue;
        const info = docxLabelInfo(label);
        if (info.ignored) continue;
        if (!info.key) {
          addWarning(`未识别的字段「${label}」已忽略。`);
          continue;
        }
        entries.push({ key: info.key, value, single: value.replace(/\s+/g, ' ').trim() });
      }
      if (!entries.length) return;
      if (!currentCard) startCard();
      const card = currentCard;
      for (const entry of entries) {
        if (!entry.value) continue;
        switch (entry.key) {
          case 'nickname': card.nickname = entry.single; break;
          case 'name': card.name = entry.single; break;
          case 'element': card.element = entry.single; break;
          case 'className': card.className = entry.single; break;
          case 'acquisition': card.acquisition = entry.single; break;
          case 'patchVersion': card.patchVersion = entry.single; break;
          case 'tags':
            card.mechanicTags = uniq([...card.mechanicTags, ...splitList(entry.value)]);
            break;
          case 'notes':
            card.notes = card.notes ? `${card.notes}\n${entry.value}` : entry.value;
            break;
          case 'lastVerified': {
            const date = docxNormalizeDate(entry.single);
            if (date) card.lastVerified = date;
            else addWarning(`最后验证日期「${entry.single}」格式无法识别，已忽略（建议使用 YYYY-MM-DD）。`);
            break;
          }
          case 'status': {
            const status = docxParseStatus(entry.single);
            if (status) {
              card.status = status;
              card.hasStatus = true;
            } else {
              addWarning(`状态「${entry.single}」无法识别，已忽略。`);
            }
            break;
          }
          default: break;
        }
      }
    }

    async function walkBlocks(parent) {
      for (const node of Array.from(parent.childNodes)) {
        if (node.nodeType !== 1) continue;
        const local = node.localName;
        if (local === 'p') await processParagraph(node);
        else if (local === 'tbl') processTable(node);
        else if (local === 'sdt') {
          const content = docxDirectChildren(node, 'sdtContent')[0];
          if (content) await walkBlocks(content);
        } else if (local === 'customXml') {
          await walkBlocks(node);
        }
      }
    }
    await walkBlocks(body);

    const heroes = [];
    cards.forEach((card, index) => {
      const rawNickname = clean(card.nickname);
      const rawName = clean(card.name);
      const nickname = rawNickname || rawName;
      if (!nickname) {
        const hasContent = Boolean(rawNickname || rawName || clean(card.element) || clean(card.className) ||
          clean(card.acquisition) || clean(card.patchVersion) || clean(card.notes) ||
          card.mechanicTags.length || card.images.length);
        if (hasContent) addWarning(`第 ${index + 1} 个英雄资料缺少昵称或正式名，已跳过。`);
        return;
      }
      heroes.push({
        nickname,
        hasNickname: Boolean(rawNickname),
        name: rawName,
        element: clean(card.element),
        className: clean(card.className),
        acquisition: clean(card.acquisition),
        mechanicTags: uniq(card.mechanicTags),
        notes: text(card.notes).trim(),
        images: card.images,
        status: card.hasStatus ? card.status : 'current',
        hasStatus: card.hasStatus,
        patchVersion: clean(card.patchVersion),
        lastVerified: card.lastVerified
      });
    });
    if (!heroes.length) {
      throw new Error('文档中没有识别到英雄资料。请使用模板，并确保字段表中至少填写了「昵称 / 外号」或「正式名」。');
    }
    const imageCount = heroes.reduce((sum, hero) => sum + hero.images.length, 0);
    return { fileName: file.name || '未命名文档.docx', heroes, warnings, imageCount };
  }

  function handleDocxTemplateFilePick() {
    pickFiles({
      multiple: false,
      accept: '.docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword'
    }, async (files) => {
      const file = files[0];
      if (!file) return;
      if (/\.doc$/i.test(file.name || '')) {
        showToast('暂不支持旧版 .doc 文件，请在 Word / WPS 中另存为 .docx 后再导入。', 'error', 6200);
        return;
      }
      if (file.size > MAX_IMPORT_BYTES) {
        showToast(`文件过大（${formatBytes(file.size)}），导入文件上限为 ${formatBytes(MAX_IMPORT_BYTES)}。`, 'error', 5200);
        return;
      }
      let payload;
      try {
        payload = await parseDocxHeroTemplate(file);
      } catch (error) {
        console.error(error);
        showToast(`导入失败：${error.message || 'Word 文档解析失败。'}`, 'error', 6400);
        return;
      }
      openDocxImportPreview(payload);
    });
  }

  function openImportPreview(payload) {
    importPayload = payload;
    const { counts, missingRefIds, imagesWithoutData } = payload;
    const warnings = [];
    if (missingRefIds.length) warnings.push(`有 ${missingRefIds.length} 个英雄图片引用在这份 JSON 中找不到对应图片；导入后这些图片位置会显示为缺失。`);
    if (imagesWithoutData) warnings.push(`有 ${imagesWithoutData} 张图片记录未包含 dataUrl / data 数据，无法恢复。`);
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">导入 JSON 备份</h2>
          <p class="modal-subtitle">先确认文件内容，再选择替换或合并。</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div class="form-stack">
          <div class="import-preview-head">
            ${icon('file-text', 20)}
            <div>
              <p class="import-preview-title">${esc(payload.fileName)}</p>
              <p class="import-preview-sub">格式 ${esc(payload.format)}${payload.formatVersion ? ` · 版本 ${esc(payload.formatVersion)}` : ''} · 导出时间 ${esc(formatImportTime(payload.exportedAt))}</p>
            </div>
          </div>
          <div class="import-count-grid">
            <div class="import-count"><strong>${counts.heroes}</strong><span>英雄</span></div>
            <div class="import-count"><strong>${counts.sets}</strong><span>套装</span></div>
            <div class="import-count"><strong>${counts.teams}</strong><span>配队</span></div>
            <div class="import-count"><strong>${counts.counters}</strong><span>对策</span></div>
            <div class="import-count"><strong>${counts.rankings}</strong><span>排行</span></div>
            <div class="import-count"><strong>${counts.images}</strong><span>图片</span></div>
          </div>
          ${warnings.length ? `<div class="import-warning">${warnings.map((warning) => `<div>${icon('alert-triangle', 14)} ${esc(warning)}</div>`).join('')}</div>` : ''}
          <div class="field">
            <span class="field-label">导入方式</span>
            <div class="import-radio-list">
              <label class="radio-card">
                <input type="radio" name="importMode" value="replace" checked>
                <span><strong>替换现有数据（推荐用于完整恢复）</strong><small>清空当前全部记录与图片，再载入这份备份。导入后状态、关联、图片引用与图片说明都以备份为准。</small></span>
              </label>
              <label class="radio-card">
                <input type="radio" name="importMode" value="merge">
                <span><strong>合并导入</strong><small>保留当前有、备份中没有的记录；相同 id 的记录与图片以备份为准；排行中同一英雄的档位以备份为准。适合把另一台设备上的新增内容合进来。</small></span>
              </label>
            </div>
          </div>
          <p class="field-hint">图片会从 JSON 中的 Base64 dataUrl 还原为 Blob，再写入 IndexedDB；英雄记录只保存图片引用，不会把大图写入 localStorage。</p>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" type="button" data-action="modal-cancel">取消</button>
        <button class="btn btn-primary" type="button" data-action="confirm-import">${icon('upload', 16)}开始导入</button>
      </div>`, {
      className: 'modal-lg',
      onClose: () => { importPayload = null; }
    });
  }

  function extensionForMime(mime) {
    const map = {
      'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
      'image/avif': 'avif', 'image/bmp': 'bmp', 'image/svg+xml': 'svg'
    };
    return map[mime] || 'img';
  }

  async function convertImportImages(rawImages) {
    const warnings = [];
    const records = new Map();
    for (let index = 0; index < rawImages.length; index += 1) {
      const raw = rawImages[index];
      try {
        if (!raw || typeof raw !== 'object') throw new Error('记录不是对象');
        const id = clean(raw.id);
        if (!id) throw new Error('缺少图片 id');
        const dataUrl = raw.dataUrl || raw.data || raw.dataURL;
        if (!dataUrl) throw new Error('缺少 dataUrl 图片数据');
        const blob = dataUrlToBlob(dataUrl);
        const mime = normalizeImageMime(blob.type);
        if (!ALLOWED_IMAGE_MIME.has(mime)) throw new Error(`不支持的图片类型 ${mime}`);
        const now = isoNow();
        if (records.has(id)) warnings.push(`图片 ID 重复：${id}，以最后一条为准。`);
        records.set(id, {
          id,
          heroId: clean(raw.heroId),
          blob,
          mime,
          name: clean(raw.name) || `${id}.${extensionForMime(mime)}`,
          size: blob.size,
          caption: text(raw.caption),
          createdAt: clean(raw.createdAt) || now,
          updatedAt: clean(raw.updatedAt) || clean(raw.createdAt) || now
        });
      } catch (error) {
        warnings.push(`第 ${index + 1} 张图片无法恢复：${error.message}`);
      }
    }
    return { records: Array.from(records.values()), warnings };
  }

  function mergeById(existing, incoming) {
    const map = new Map();
    existing.forEach((item) => map.set(item.id, item));
    incoming.forEach((item) => map.set(item.id, item));
    return Array.from(map.values());
  }

  function mergeStates(existing, incoming) {
    const heroes = mergeById(existing.heroes, incoming.heroes);
    const heroIds = new Set(heroes.map((hero) => hero.id));
    const rankings = normalizeRankings(existing.rankings);
    const incomingRankings = normalizeRankings(incoming.rankings);
    const incomingRankedIds = new Set(rankingHeroIds(incomingRankings));
    for (const tier of RANK_TIERS) {
      rankings[tier.key] = rankings[tier.key].filter((id) => !incomingRankedIds.has(id));
      rankings[tier.key] = rankings[tier.key].concat(incomingRankings[tier.key]);
      rankings[tier.key] = rankings[tier.key].filter((id) => heroIds.has(id));
    }
    return {
      heroes,
      sets: mergeById(existing.sets, incoming.sets),
      teams: mergeById(existing.teams, incoming.teams),
      counters: mergeById(existing.counters, incoming.counters),
      rankings
    };
  }

  async function confirmImportFromModal() {
    const payload = importPayload;
    if (!payload) return;
    const confirmButton = modalRoot.querySelector('[data-action="confirm-import"]');
    if (confirmButton) {
      confirmButton.disabled = true;
      confirmButton.textContent = '正在导入…';
    }
    const modeInput = modalRoot.querySelector('input[name="importMode"]:checked');
    const mode = modeInput && modeInput.value === 'merge' ? 'merge' : 'replace';
    try {
      const { records, warnings } = await convertImportImages(payload.images);
      const nextState = mode === 'replace' ? payload.state : mergeStates(state, payload.state);
      const previousState = state;
      const previousSavedAt = lastSavedAt;
      const previousRawState = localStorage.getItem(STORAGE_KEY);
      state = nextState;
      if (!persistState()) {
        state = previousState;
        lastSavedAt = previousSavedAt;
        if (confirmButton) {
          confirmButton.disabled = false;
          confirmButton.innerHTML = `${icon('upload', 16)}开始导入`;
        }
        return;
      }
      try {
        if (mode === 'replace') await dbReplaceAllImages(records);
        else await dbPutImages(records);
      } catch (dbError) {
        console.error(dbError);
        state = previousState;
        lastSavedAt = previousSavedAt;
        // Restore the exact previous text snapshot; the image transaction was rolled back by IndexedDB.
        try {
          if (previousRawState === null) localStorage.removeItem(STORAGE_KEY);
          else localStorage.setItem(STORAGE_KEY, previousRawState);
        } catch (restoreError) {
          console.error(restoreError);
          persistState({ silent: true });
        }
        updateSaveIndicator(previousSavedAt);
        if (confirmButton) {
          confirmButton.disabled = false;
          confirmButton.innerHTML = `${icon('upload', 16)}开始导入`;
        }
        showToast('导入失败：图片写入 IndexedDB 时出错，原有数据已保留。', 'error', 5600);
        return;
      }
      await loadImageCache();
      const missingAfter = missingImageReferences();
      closeModal();
      refreshPage({ preserveScroll: true, chrome: true });
      const totalRecords = nextState.heroes.length + nextState.sets.length + nextState.teams.length + nextState.counters.length;
      showToast(`导入完成：${totalRecords} 条记录，${records.length} 张图片。`, 'success', 4400);
      if (warnings.length) showToast(`有 ${warnings.length} 条图片数据未恢复：${warnings[0]}${warnings.length > 1 ? ' 等' : ''}`, 'warning', 6000);
      if (missingAfter.length) showToast(`仍有 ${missingAfter.length} 个图片引用缺少文件，请在对应英雄详情里检查。`, 'warning', 6000);
    } catch (error) {
      console.error(error);
      if (confirmButton) {
        confirmButton.disabled = false;
        confirmButton.innerHTML = `${icon('upload', 16)}开始导入`;
      }
      showToast(`导入失败：${error.message || '未知错误'}`, 'error', 5400);
    }
  }

  function openDocxImportPreview(payload) {
    docxImportPayload = payload;
    const { heroes, warnings, fileName, imageCount } = payload;
    const previewHtml = heroes.map((hero) => {
      const chips = [];
      if (hero.element) chips.push(elementChip(hero.element));
      if (hero.className) chips.push(`<span class="chip chip-neutral">${esc(hero.className)}</span>`);
      if (hero.hasStatus) chips.push(statusBadge(hero.status));
      chips.push(tagChips(hero.mechanicTags, 6));
      const meta = [];
      if (hero.acquisition) meta.push(`获取方式：${esc(hero.acquisition)}`);
      if (hero.patchVersion) meta.push(`适用版本：${esc(hero.patchVersion)}`);
      if (hero.lastVerified) meta.push(`最后验证：${esc(hero.lastVerified)}`);
      const captions = hero.images.map((image) => clean(image.caption)).filter(Boolean);
      return `<div class="docx-preview-item">
        <div class="docx-preview-item-head">
          <div class="docx-preview-title"><strong>${esc(hero.nickname)}</strong>${hero.name && hero.name !== hero.nickname ? `<span>${esc(hero.name)}</span>` : ''}</div>
          ${hero.images.length ? `<span class="chip chip-green">${hero.images.length} 张图片</span>` : '<span class="chip chip-muted">无图片</span>'}
        </div>
        <div class="docx-preview-tags">${chips.join('')}</div>
        ${meta.length ? `<p class="docx-preview-meta">${meta.join(' · ')}</p>` : ''}
        ${hero.notes ? `<p class="docx-preview-note">备注：${esc(hero.notes)}</p>` : ''}
        ${captions.length ? `<p class="docx-preview-captions">图片说明：${esc(captions.join(' / '))}</p>` : ''}
      </div>`;
    }).join('');
    openModal(`<div class="modal-head">
        <div class="modal-head-copy">
          <h2 class="modal-title">导入 Word 英雄资料</h2>
          <p class="modal-subtitle">先确认识别结果，再选择新增或按昵称 / 正式名更新。</p>
        </div>
        <button class="modal-close" type="button" data-action="modal-cancel" aria-label="关闭">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div class="form-stack">
          <div class="import-preview-head">
            ${icon('file-text', 20)}
            <div>
              <p class="import-preview-title">${esc(fileName)}</p>
              <p class="import-preview-sub">识别到 ${heroes.length} 位英雄、${imageCount} 张图片${warnings.length ? `、${warnings.length} 条提示` : ''}。</p>
            </div>
          </div>
          <div class="import-count-grid is-three">
            <div class="import-count"><strong>${heroes.length}</strong><span>英雄</span></div>
            <div class="import-count"><strong>${imageCount}</strong><span>图片</span></div>
            <div class="import-count"><strong>${warnings.length}</strong><span>提示</span></div>
          </div>
          ${warnings.length ? `<div class="import-warning docx-preview-warnings">${warnings.map((warning) => `<div>${icon('alert-triangle', 14)} ${esc(warning)}</div>`).join('')}</div>` : ''}
          <div class="docx-preview-list">${previewHtml}</div>
          <div class="field">
            <span class="field-label">导入方式</span>
            <div class="import-radio-list">
              <label class="radio-card">
                <input type="radio" name="docxImportMode" value="add" checked>
                <span><strong>新增全部英雄（推荐）</strong><small>每位识别到的英雄都会新建一条记录，不覆盖现有内容。文档不会包含配装方案与配队引用。</small></span>
              </label>
              <label class="radio-card">
                <input type="radio" name="docxImportMode" value="update">
                <span><strong>按昵称 / 正式名更新已有英雄</strong><small>匹配到已有英雄时，只更新文档里填写的字段，保留原有配装方案与图片顺序，并把文档里的图片追加到图片资料末尾；匹配不到时新建。</small></span>
              </label>
            </div>
          </div>
          <p class="field-hint">点击导入后先写入文本，再写入本机图片库；任何一步失败都会保留导入前的数据。属性、职业可填写自定义文字。</p>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" type="button" data-action="modal-cancel">取消</button>
        <button class="btn btn-primary" type="button" data-action="confirm-docx-import">${icon('upload', 16)}开始导入</button>
      </div>`, {
      className: 'modal-lg',
      onClose: () => { docxImportPayload = null; }
    });
  }

  async function confirmDocxImportFromModal() {
    const payload = docxImportPayload;
    if (!payload) return;
    const confirmButton = modalRoot.querySelector('[data-action="confirm-docx-import"]');
    const setBusy = (busy) => {
      if (!confirmButton) return;
      confirmButton.disabled = busy;
      if (busy) confirmButton.textContent = '正在导入…';
      else confirmButton.innerHTML = `${icon('upload', 16)}开始导入`;
    };
    setBusy(true);
    const modeInput = modalRoot.querySelector('input[name="docxImportMode"]:checked');
    const mode = modeInput && modeInput.value === 'update' ? 'update' : 'add';
    try {
      const now = isoNow();
      const nextState = deepClone(state);
      const existingByKey = new Map();
      if (mode === 'update') {
        nextState.heroes.forEach((hero) => {
          for (const key of [lower(hero.nickname), lower(hero.name)]) {
            if (key && !existingByKey.has(key)) existingByKey.set(key, hero);
          }
        });
      }
      const imageRecords = [];
      let added = 0;
      let updated = 0;
      for (const card of payload.heroes) {
        let target = null;
        if (mode === 'update') {
          for (const key of [lower(card.nickname), lower(card.name)]) {
            if (key && existingByKey.has(key)) {
              target = existingByKey.get(key);
              break;
            }
          }
        }
        const heroId = target ? target.id : newId('hero');
        const imageIds = [];
        for (const image of card.images) {
          const id = newId('img');
          imageIds.push(id);
          imageRecords.push({
            id,
            heroId,
            blob: image.blob,
            mime: image.mime,
            name: image.name,
            size: image.size,
            caption: image.caption,
            createdAt: now,
            updatedAt: now
          });
        }
        if (target) {
          if (card.hasNickname && card.nickname) target.nickname = card.nickname;
          if (card.name) target.name = card.name;
          if (card.element) target.element = card.element;
          if (card.className) target.className = card.className;
          if (card.acquisition) target.acquisition = card.acquisition;
          if (card.patchVersion) target.patchVersion = card.patchVersion;
          if (card.lastVerified) target.lastVerified = card.lastVerified;
          if (card.notes) target.notes = card.notes;
          if (card.hasStatus) target.status = card.status;
          if (card.mechanicTags.length) {
            target.mechanicTags = uniq([...(target.mechanicTags || []), ...card.mechanicTags]);
          }
          if (imageIds.length) target.imageIds = uniq([...(target.imageIds || []), ...imageIds]);
          target.updatedAt = now;
          updated += 1;
        } else {
          const hero = normalizeHero({
            id: heroId,
            nickname: card.nickname,
            name: card.name,
            element: card.element,
            className: card.className,
            acquisition: card.acquisition,
            mechanicTags: card.mechanicTags,
            notes: card.notes,
            imageIds,
            builds: [],
            status: card.status,
            patchVersion: card.patchVersion,
            lastVerified: card.lastVerified,
            createdAt: now,
            updatedAt: now
          });
          nextState.heroes.push(hero);
          if (mode === 'update') {
            for (const key of [lower(hero.nickname), lower(hero.name)]) {
              if (key && !existingByKey.has(key)) existingByKey.set(key, hero);
            }
          }
          added += 1;
        }
      }
      const previousState = state;
      const previousSavedAt = lastSavedAt;
      const previousRawState = localStorage.getItem(STORAGE_KEY);
      state = nextState;
      if (!persistState()) {
        state = previousState;
        lastSavedAt = previousSavedAt;
        setBusy(false);
        return;
      }
      try {
        if (imageRecords.length) await dbPutImages(imageRecords);
      } catch (dbError) {
        console.error(dbError);
        state = previousState;
        lastSavedAt = previousSavedAt;
        try {
          if (previousRawState === null) localStorage.removeItem(STORAGE_KEY);
          else localStorage.setItem(STORAGE_KEY, previousRawState);
        } catch (restoreError) {
          console.error(restoreError);
          persistState({ silent: true });
        }
        updateSaveIndicator(previousSavedAt);
        setBusy(false);
        showToast('导入失败：图片写入本机图片库时出错，原有数据已保留。', 'error', 5600);
        return;
      }
      await loadImageCache();
      closeModal();
      refreshPage({ preserveScroll: true, chrome: true });
      showToast(`导入完成：新增 ${added} 位英雄，更新 ${updated} 位英雄，写入 ${imageRecords.length} 张图片。`, 'success', 4600);
      if (payload.warnings.length) {
        showToast(`文档中有 ${payload.warnings.length} 条提示：${payload.warnings[0]}${payload.warnings.length > 1 ? ' 等' : ''}`, 'warning', 6200);
      }
    } catch (error) {
      console.error(error);
      setBusy(false);
      showToast(`导入失败：${error.message || '未知错误'}`, 'error', 5600);
    }
  }

  async function loadDemoData() {
    const hasData = state.heroes.length + state.sets.length + state.teams.length + state.counters.length > 0;
    if (hasData) {
      const confirmed = await confirmDialog({
        title: '载入示例数据？',
        message: '这会替换当前全部记录与角色排行，并清空本机浏览器中已保存的英雄图片。示例数据不包含任何游戏官方图片。',
        confirmText: '替换为示例数据',
        tone: 'danger'
      });
      if (!confirmed) return;
    }
    const previousState = state;
    const previousSavedAt = lastSavedAt;
    state = demoState();
    if (!persistState()) {
      state = previousState;
      lastSavedAt = previousSavedAt;
      return;
    }
    try {
      await dbReplaceAllImages([]);
    } catch (error) {
      console.error(error);
      showToast('示例数据已载入，但清理旧图片时出错；旧图片可能仍占用本机空间。', 'warning', 5400);
    }
    await loadImageCache();
    navigate('#/overview');
    showToast('已载入示例数据。所有示例内容都可以自由编辑或删除。', 'success', 4200);
  }

  async function clearAllData() {
    const total = state.heroes.length + state.sets.length + state.teams.length + state.counters.length;
    const confirmed = await confirmDialog({
      title: '清空全部数据？',
      message: `当前 ${total} 条记录、角色排行以及本机保存的全部英雄图片都会被删除，无法撤销。建议先在数据中心导出 JSON 备份。`,
      confirmText: '清空全部数据',
      tone: 'danger'
    });
    if (!confirmed) return;
    const previousState = state;
    const previousSavedAt = lastSavedAt;
    state = emptyState();
    if (!persistState()) {
      state = previousState;
      lastSavedAt = previousSavedAt;
      return;
    }
    try {
      await dbReplaceAllImages([]);
    } catch (error) {
      console.error(error);
      showToast('记录已清空，但图片库清理失败；旧图片文件可能仍占用本机空间。', 'warning', 5200);
    }
    await loadImageCache();
    navigate('#/overview');
    showToast('全部记录已清空。', 'success');
  }

  function renderDataPage() {
    const totalRecords = state.heroes.length + state.sets.length + state.teams.length + state.counters.length;
    const rankedCount = rankingHeroIds().length;
    const refs = referencedImages();
    const missing = missingImageReferences();
    const totalImageBytes = refs.reduce((sum, { record }) => sum + (record.size || record.blob?.size || 0), 0);
    const formatExample = {
      format: 'e7-personal-kb',
      formatVersion: 1,
      app: APP_NAME,
      appVersion: APP_VERSION,
      exportedAt: '2026-12-14T12:00:00.000Z',
      data: {
        heroes: ['...'],
        sets: ['...'],
        teams: ['...'],
        counters: ['...'],
        rankings: {
          t0: ['hero_xxxx'],
          t05: [],
          t1: [],
          t2: [],
          t3: []
        }
      },
      images: [{
        id: 'img_xxxx',
        heroId: 'hero_xxxx',
        caption: '英雄面板截图',
        name: 'panel.png',
        mime: 'image/png',
        dataUrl: 'data:image/png;base64,...'
      }]
    };
    return `<div class="page">
      <div class="page-head">
        <div class="page-head-copy">
          <div class="eyebrow">DATA & BACKUP</div>
          <h1 class="page-title">数据中心</h1>
          <p class="page-subtitle">所有数据只保存在当前浏览器。JSON 导出会完整包含文本记录、角色排行、图片引用、图片说明与 Base64 图片数据；Word 模板可以批量导入英雄资料与嵌入图片，导入前都会先预览。</p>
        </div>
      </div>
      <div class="data-grid">
        <section class="card data-card">
          <div class="data-card-head">
            <span class="data-card-icon">${icon('download', 20)}</span>
            <div>
              <h2 class="data-card-title">导出 JSON 备份</h2>
              <p class="data-card-desc">含英雄图片 Base64 数据与角色排行，可用于完整恢复或迁移设备。</p>
            </div>
          </div>
          <div class="data-card-body">
            导出会包含全部 ${totalRecords} 条文本记录、角色排行（已分配 ${rankedCount} 位英雄）、英雄 <code>imageIds</code> 引用顺序、图片说明与 ${refs.length} 张图片的 Base64 数据。图片文件不会写进 localStorage。
          </div>
          <div class="data-facts">
            <div class="data-fact"><span>文本记录</span><strong>${totalRecords} 条</strong></div>
            <div class="data-fact"><span>英雄图片</span><strong>${refs.length} 张</strong></div>
            <div class="data-fact"><span>图片占用</span><strong>${formatBytes(totalImageBytes)}</strong></div>
            <div class="data-fact"><span>图片引用缺失</span><strong>${missing.length ? `${missing.length} 个` : '无'}</strong></div>
          </div>
          <div class="action-row">
            <button class="btn btn-primary" type="button" data-action="export-json">${icon('download', 16)}导出全部数据</button>
          </div>
        </section>

        <section class="card data-card">
          <div class="data-card-head">
            <span class="data-card-icon">${icon('upload', 20)}</span>
            <div>
              <h2 class="data-card-title">从 JSON 导入恢复</h2>
              <p class="data-card-desc">选择本应用导出的备份，先预览再决定替换或合并。</p>
            </div>
          </div>
          <div class="data-card-body">
            导入前会先校验数组结构、角色排行与图片数据，并显示英雄 / 套装 / 配队 / 对策 / 排行 / 图片数量。选择「替换」可完整恢复图片、引用与说明；选择「合并」会按 id 合并，排行以导入数据中的档位为准。
          </div>
          <div class="import-box">
            <p class="field-hint" style="margin-bottom:9px">支持导出格式与包含 heroes / sets / teams / counters / rankings 的原始对象。图片需以 dataUrl 形式包含在 JSON 的 images 数组中。</p>
            <div class="action-row">
              <button class="btn btn-primary" type="button" data-action="import-json">${icon('file-text', 16)}选择 JSON 文件</button>
              <a class="btn btn-ghost" href="samples/example-data.json" download>${icon('download', 15)}下载示例 JSON</a>
            </div>
          </div>
        </section>

        <section class="card data-card is-wide">
          <div class="data-card-head">
            <span class="data-card-icon">${icon('file-text', 20)}</span>
            <div>
              <h2 class="data-card-title">从 Word 模板导入英雄</h2>
              <p class="data-card-desc">用 .docx 文档批量录入英雄资料和图片资料，导入前先预览识别结果。</p>
            </div>
          </div>
          <div class="docx-import-layout">
            <div class="docx-import-copy">
              <div class="data-card-body">模板使用「字段名 | 填写内容」的两列表格记录英雄文本，在「英雄图片资料」标题后插入本地图片；图片下方另起一段写「说明：图片说明」即可保存图片说明。支持一次导入多位英雄，可新增或按昵称 / 正式名更新。</div>
              <ul class="data-note-list">
                <li>${icon('circle-check', 15)}<span>支持 <code>昵称 / 外号</code>、<code>正式名</code>、<code>属性</code>、<code>职业</code>、<code>获取方式</code>、标签、状态、版本、验证日期和备注；属性与职业可以填写自定义文字。</span></li>
                <li>${icon('circle-check', 15)}<span>Word 文件在本机浏览器内解析，图片会写入本机 IndexedDB，不会上传到服务器。</span></li>
                <li>${icon('circle-check', 15)}<span>仅导入英雄资料和图片，不包含配装方案、套装、配队或对策；支持 .docx，不支持旧版 .doc。</span></li>
              </ul>
            </div>
            <div class="import-box">
              <p class="field-hint">下载模板编辑后保存为 .docx；示例文档包含两位示例英雄和占位图片，可直接导入体验。</p>
              <div class="action-row">
                <button class="btn btn-primary" type="button" data-action="import-docx">${icon('file-text', 16)}选择 Word 文件</button>
                <a class="btn btn-ghost" href="samples/hero-import-template.docx" download>${icon('download', 15)}下载空白模板</a>
                <a class="btn btn-ghost" href="samples/hero-import-example.docx" download>${icon('download', 15)}下载示例文档</a>
              </div>
            </div>
          </div>
        </section>

        <section class="card data-card">
          <div class="data-card-head">
            <span class="data-card-icon">${icon('sparkles', 20)}</span>
            <div>
              <h2 class="data-card-title">示例数据</h2>
              <p class="data-card-desc">不包含任何游戏官方图片，仅用于演示字段与页面效果。</p>
            </div>
          </div>
          <div class="data-card-body">示例包含 4 位英雄、12 个套装、2 套配队、2 条对策和一份五档角色排行示例。首次打开应用时会自动载入；也可以在这里重新载入。示例中的配队会展示结构缺口，图片全部为空，等待你上传自己的资料。</div>
          <div class="action-row">
            <button class="btn btn-secondary" type="button" data-action="load-demo">${icon('refresh', 16)}载入示例数据</button>
          </div>
        </section>

        <section class="card data-card">
          <div class="data-card-head">
            <span class="data-card-icon">${icon('database', 20)}</span>
            <div>
              <h2 class="data-card-title">本机存储</h2>
              <p class="data-card-desc">文本在 localStorage，图片 Blob 在 IndexedDB。</p>
            </div>
          </div>
          <div class="data-facts">
            <div class="data-fact"><span>记录总数</span><strong>${totalRecords}</strong></div>
            <div class="data-fact"><span>图片库</span><strong>${imageCache.size} 个文件</strong></div>
            <div class="data-fact"><span>IndexedDB</span><strong>${mediaAvailable ? '可用' : '不可用'}</strong></div>
            <div class="data-fact"><span>最后保存</span><strong>${esc(lastSavedAt ? formatSavedAt(lastSavedAt) : '本次会话')}</strong></div>
          </div>
          <div class="action-row">
            <button class="btn btn-danger" type="button" data-action="clear-data">${icon('trash', 16)}清空全部数据</button>
          </div>
        </section>

        <section class="card data-card is-wide">
          <div class="data-card-head">
            <span class="data-card-icon">${icon('file-text', 20)}</span>
            <div>
              <h2 class="data-card-title">JSON 导出格式</h2>
              <p class="data-card-desc">首版导出的文件结构如下；导入时会兼容直接包含四个数组的原始对象（rankings 可省略）。</p>
            </div>
          </div>
          <pre class="format-pre">${esc(JSON.stringify(formatExample, null, 2))}</pre>
          <ul class="data-note-list">
            <li>${icon('circle-check', 15)}<span>Hero 记录里的 <code>imageIds</code> 只保存图片引用与显示顺序；图片说明和 Blob 存在于 IndexedDB / 导出文件的 <code>images</code> 中。</span></li>
            <li>${icon('circle-check', 15)}<span><code>rankings</code> 使用 <code>t0</code> / <code>t05</code> / <code>t1</code> / <code>t2</code> / <code>t3</code> 五个数组保存英雄 id；同一英雄只出现在一个档位，合并导入时以备份中的档位为准。</span></li>
            <li>${icon('circle-check', 15)}<span>Word 模板导入只写入英雄字段与嵌入图片；配装方案、套装、配队和对策仍需在应用内编辑，或通过 JSON 备份导入。</span></li>
            <li>${icon('circle-check', 15)}<span>首次版本不包含只读分享链接，也不包含爬取全英雄图鉴、自动胜率推荐、伤害计算器、装备 OCR 或社区投稿投票。</span></li>
            <li>${icon('circle-check', 15)}<span>导入的图片数据只接受常见图片 MIME，并会校验 Base64 结构；图片仍只保存在当前浏览器。</span></li>
          </ul>
        </section>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Routing and page building
     ------------------------------------------------------------------------ */

  function renderNotFoundPage() {
    return `<div class="page">
      <div class="not-found">
        <div class="not-found-code">404</div>
        <h1>没有找到这个页面</h1>
        <p>这条记录可能已被删除，或链接已经失效。</p>
        <a class="btn btn-primary" href="#/overview">${icon('compass', 16)}返回总览</a>
      </div>
    </div>`;
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [pathPart, queryPart = ''] = raw.split('?');
    const parts = pathPart.split('/').filter(Boolean).map((part) => {
      try { return decodeURIComponent(part); } catch (error) { return part; }
    });
    if (!parts.length) parts.push('overview');
    return { parts, query: new URLSearchParams(queryPart) };
  }

  function applyRouteFilters(route) {
    const top = route.parts[0];
    if (top === 'sets' && route.query.has('q')) {
      filters.sets = { q: route.query.get('q') || '', pieces: '', statType: '', tag: '', status: '' };
    }
    if (top === 'heroes' && route.query.has('tag')) {
      filters.heroes = { q: '', element: '', tag: route.query.get('tag') || '', status: '' };
    }
    if (top === 'teams' && route.query.has('mode')) {
      const mode = normalizeModes([route.query.get('mode') || ''])[0] || '';
      filters.teams = { q: '', mode, tag: '', status: '' };
    }
    if (top === 'counters' && route.query.has('tag')) {
      filters.counters = { q: '', tag: route.query.get('tag') || '', status: '' };
    }
  }

  function buildPage(route) {
    const [top, sub] = route.parts;
    const hasExtra = route.parts.length > 2;
    if (top === 'overview' && !sub) {
      return { title: '总览', activeKey: 'overview', html: renderOverviewPage() };
    }
    if (top === 'rankings' && !sub) {
      return { title: '角色排行', activeKey: 'rankings', html: renderRankingsPage() };
    }
    if (top === 'heroes' && !hasExtra) {
      if (!sub) return { title: '英雄库', activeKey: 'heroes', html: renderHeroesPage() };
      if (sub === 'new') return { title: '新建英雄', activeKey: 'heroes', html: renderHeroNewPage() };
      const hero = findHero(sub);
      if (!hero) return { title: '英雄不存在', activeKey: 'heroes', html: renderNotFoundPage() };
      return { title: heroTitle(hero), activeKey: 'heroes', html: renderHeroDetailPage(hero) };
    }
    if (top === 'sets' && !sub) {
      return { title: '套装图鉴', activeKey: 'sets', html: renderSetsPage() };
    }
    if (top === 'teams' && !hasExtra) {
      if (!sub) return { title: '配队方案', activeKey: 'teams', html: renderTeamsPage() };
      if (sub === 'new') {
        return { title: '新建配队', activeKey: 'teams', html: renderTeamEditorPage() };
      }
      if (teamEditor.mode !== 'edit' || teamEditor.id !== sub) {
        const team = findTeam(sub);
        if (!team) return { title: '配队不存在', activeKey: 'teams', html: renderNotFoundPage() };
        teamEditor = { mode: 'edit', id: team.id, draft: normalizeTeam(deepClone(team)) };
      }
      return { title: teamEditor.draft.name || '编辑配队', activeKey: 'teams', html: renderTeamEditorPage() };
    }
    if (top === 'counters' && !hasExtra) {
      if (!sub) return { title: '对策笔记', activeKey: 'counters', html: renderCountersPage() };
      if (sub === 'new') return { title: '新建对策', activeKey: 'counters', html: renderCounterNewPage() };
      const counter = findCounter(sub);
      if (!counter) return { title: '对策不存在', activeKey: 'counters', html: renderNotFoundPage() };
      return { title: '编辑对策', activeKey: 'counters', html: renderCounterEditPage(counter) };
    }
    if (top === 'data' && !sub) {
      return { title: '数据中心', activeKey: 'data', html: renderDataPage() };
    }
    return { title: '页面不存在', activeKey: '', html: renderNotFoundPage() };
  }

  function setDocumentTitle(page) {
    document.title = page.title ? `${page.title} · ${APP_NAME}` : APP_NAME;
  }

  function handleRoute() {
    closeLightbox();
    closeModal();
    const route = parseRoute();
    applyRouteFilters(route);
    if (route.parts[0] === 'teams' && route.parts.length === 2) {
      loadTeamDraftForRoute(route);
    }
    const page = buildPage(route);
    renderChrome(page.activeKey);
    setDocumentTitle(page);
    mainEl.innerHTML = page.html;
    window.scrollTo({ top: 0, behavior: 'auto' });
    mainEl.focus({ preventScroll: true });
  }

  function refreshPage(options = {}) {
    const { preserveScroll = true, chrome = false } = options;
    const route = parseRoute();
    if (route.parts[0] === 'teams' && route.parts.length === 2 && !teamEditor.draft) {
      loadTeamDraftForRoute(route);
    }
    const page = buildPage(route);
    setDocumentTitle(page);
    mainEl.innerHTML = page.html;
    if (chrome) renderChrome(page.activeKey);
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigate(hash) {
    if (location.hash === hash) handleRoute();
    else location.hash = hash;
  }

  /* ------------------------------------------------------------------------
     Filter, form and action handlers
     ------------------------------------------------------------------------ */

  function applyFilterControl(element) {
    const [group, field] = text(element.dataset.filter).split('.');
    if (!filters[group] || field === undefined) return;
    filters[group][field] = element.value;
    if (group === 'heroes') {
      const container = document.getElementById('hero-results');
      if (container) container.innerHTML = renderHeroResultsHtml();
    } else if (group === 'sets') {
      const container = document.getElementById('set-results');
      if (container) container.innerHTML = renderSetResultsHtml();
    } else if (group === 'teams') {
      const container = document.getElementById('team-results');
      if (container) container.innerHTML = renderTeamResultsHtml();
    } else if (group === 'counters') {
      const container = document.getElementById('counter-results');
      if (container) container.innerHTML = renderCounterResultsHtml();
    }
  }

  function clearFilterGroup(group) {
    if (group === 'heroes') filters.heroes = { q: '', element: '', tag: '', status: '' };
    else if (group === 'sets') filters.sets = { q: '', pieces: '', statType: '', tag: '', status: '' };
    else if (group === 'teams') filters.teams = { q: '', mode: '', tag: '', status: '' };
    else if (group === 'counters') filters.counters = { q: '', tag: '', status: '' };
    const route = parseRoute();
    if (group === 'heroes' && route.parts[0] === 'heroes') history.replaceState(null, '', '#/heroes');
    if (group === 'sets' && route.parts[0] === 'sets') history.replaceState(null, '', '#/sets');
    if (group === 'teams' && route.parts[0] === 'teams') history.replaceState(null, '', '#/teams');
    if (group === 'counters' && route.parts[0] === 'counters') history.replaceState(null, '', '#/counters');
    refreshPage({ preserveScroll: true });
  }

  function updateLookupFilter(element) {
    if (!lookupState) return;
    lookupState[element.dataset.lookupFilter] = element.value;
    renderLookupResults();
  }

  const ACTIONS = {
    'open-search': () => openSearchModal(),
    'toggle-theme': () => toggleTheme(),
    'modal-cancel': () => closeModal(false),
    'close-modal': () => closeModal(),
    'confirm-yes': () => closeModal(true),
    'close-lightbox': () => closeLightbox(),
    'lightbox-prev': () => stepLightbox(-1),
    'lightbox-next': () => stepLightbox(1),

    'clear-hero-filters': () => clearFilterGroup('heroes'),
    'edit-rank-tier': (element) => openRankTierEditModal(element.dataset.tier),
    'save-rank-tier': (element) => saveRankTierFromModal(element.dataset.tier),
    'upload-hero-images': (element) => pickFiles({ multiple: true, accept: 'image/*' }, (files) => uploadHeroImages(element.dataset.heroId, files)),
    'edit-hero': (element) => openHeroEditModal(element.dataset.heroId),
    'add-hero-build': (element) => openHeroTierModal(element.dataset.heroId, '', element.dataset.tier || 'high'),
    'edit-hero-build': (element) => openHeroTierModal(element.dataset.heroId, element.dataset.buildId),
    'delete-hero-build': (element) => deleteHeroTier(element.dataset.heroId, element.dataset.buildId),
    'add-hero-build-set': () => addHeroTierSetRow(),
    'remove-hero-build-set': (element) => removeHeroTierSetRow(Number(element.dataset.setIndex)),
    'delete-hero': (element) => deleteHero(element.dataset.heroId),
    'open-lightbox': (element) => openImageLightboxFromAction(element),
    'move-image': (element) => moveHeroImage(element.dataset.heroId, element.dataset.imageId, element.dataset.direction),
    'replace-image': (element) => pickFiles({ multiple: false, accept: 'image/*' }, (files) => replaceHeroImage(element.dataset.heroId, element.dataset.imageId, files[0])),
    'delete-image': (element) => deleteHeroImage(element.dataset.heroId, element.dataset.imageId),

    'new-set': () => openSetEditModal(),
    'edit-set': (element) => openSetEditModal(element.dataset.setId),
    'delete-set': (element) => deleteSet(element.dataset.setId),
    'clear-set-filters': () => clearFilterGroup('sets'),
    'lookup-add-set': (element) => lookupAddSetFromAction(element),

    'clear-team-filters': () => clearFilterGroup('teams'),
    'save-team': () => saveTeamDraft(),
    'delete-team': () => deleteCurrentTeam(),
    'set-team-size': (element) => switchTeamSize(Number(element.dataset.size)),
    'add-build': () => addBuildToDraft(),
    'remove-build': (element) => removeBuildFromDraft(Number(element.dataset.buildIndex)),
    'add-build-set': (element) => addBuildSetRow(Number(element.dataset.buildIndex)),
    'remove-build-set': (element) => removeBuildSetRow(Number(element.dataset.buildIndex), Number(element.dataset.setIndex)),
    'add-build-artifact': (element) => addBuildArtifactRow(Number(element.dataset.buildIndex)),
    'remove-build-artifact': (element) => removeBuildArtifactRow(Number(element.dataset.buildIndex), Number(element.dataset.artifactIndex)),
    'open-set-lookup': (element) => openSetLookupModal(Number(element.dataset.buildIndex)),

    'clear-counter-filters': () => clearFilterGroup('counters'),
    'filter-counter-tag': (element) => {
      const tag = element.dataset.tag || '';
      filters.counters = { q: '', tag, status: '' };
      history.replaceState(null, '', tag ? `#/counters?tag=${encodeURIComponent(tag)}` : '#/counters');
      refreshPage({ preserveScroll: true });
    },
    'delete-counter': (element) => deleteCounter(element.dataset.counterId),

    'search-type': (element) => {
      searchState.type = element.dataset.searchType || 'all';
      renderSearchResults();
    },
    'search-suggestion': (element) => {
      searchState.query = element.dataset.query || '';
      const input = modalRoot.querySelector('[data-search-input]');
      if (input) {
        input.value = searchState.query;
        input.focus();
      }
      renderSearchResults();
    },

    'export-json': () => exportAllData(),
    'import-json': () => handleImportFilePick(),
    'confirm-import': () => confirmImportFromModal(),
    'import-docx': () => handleDocxTemplateFilePick(),
    'confirm-docx-import': () => confirmDocxImportFromModal(),
    'load-demo': () => loadDemoData(),
    'clear-data': () => clearAllData()
  };

  function handleDocumentClick(event) {
    const actionElement = event.target.closest('[data-action]');
    if (actionElement) {
      const handler = ACTIONS[actionElement.dataset.action];
      if (handler) {
        event.preventDefault();
        safeRun(() => handler(actionElement, event));
      }
      return;
    }
    const link = event.target.closest('a[href^="#/"]');
    if (link && link.getAttribute('href') === location.hash) {
      event.preventDefault();
      closeModal();
      closeLightbox();
      handleRoute();
    }
  }

  function handleDocumentSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.dataset.form) return;
    event.preventDefault();
    const kind = form.dataset.form;
    if (kind === 'hero-new') saveNewHeroFromForm(form);
    else if (kind === 'hero-edit') saveHeroEditFromForm(form);
    else if (kind === 'hero-tier-edit') saveHeroTierFromForm(form);
    else if (kind === 'set-edit') saveSetFromForm(form);
    else if (kind === 'team-editor') saveTeamDraft();
    else if (kind === 'counter-edit') saveCounterFromForm(form);
  }

  function handleDocumentInput(event) {
    const element = event.target;
    if (!(element instanceof HTMLElement)) return;
    if (element.matches('[data-filter]') && element.tagName !== 'SELECT') {
      applyFilterControl(element);
      return;
    }
    if (element.matches('[data-search-input]')) {
      searchState.query = element.value;
      renderSearchResults();
      return;
    }
    if (element.matches('[data-lookup-filter]') && element.tagName !== 'SELECT') {
      updateLookupFilter(element);
      return;
    }
    if (element.matches('[data-rank-search]')) {
      filterRankPickRows(element);
      return;
    }
    if (element.closest('#team-form') && element.tagName !== 'SELECT'
      && !element.matches('input[type="checkbox"], input[type="radio"]')) {
      updateTeamDraftFromControl(element);
      return;
    }
    if (element.closest('#hero-tier-form') && element.tagName !== 'SELECT'
      && !element.matches('input[type="checkbox"], input[type="radio"]')) {
      updateHeroTierDraftFromControl(element);
    }
  }

  function handleDocumentChange(event) {
    const element = event.target;
    if (!(element instanceof HTMLElement)) return;
    if (element.matches('[data-filter]')) {
      if (element.tagName === 'SELECT') applyFilterControl(element);
      return;
    }
    if (element.matches('[data-search-filter]')) {
      searchState[element.dataset.searchFilter] = element.value;
      renderSearchResults();
      return;
    }
    if (element.matches('[data-lookup-filter]')) {
      if (element.tagName === 'SELECT') updateLookupFilter(element);
      return;
    }
    if (element.matches('[data-hero-custom-select]')) {
      handleHeroCustomSelect(element);
      return;
    }
    if (element.matches('[data-image-caption]')) {
      saveImageCaption(element);
      return;
    }
    if (element.matches('[data-rank-pick]')) {
      updateRankPickCount();
      return;
    }
    if (element.closest('#team-form')) {
      if (handleTeamSpecialChange(element)) return;
      if (element.tagName === 'SELECT' || element.matches('input[type="checkbox"], input[type="radio"]')) {
        updateTeamDraftFromControl(element);
      }
      return;
    }
    if (element.closest('#hero-tier-form')) {
      if (handleHeroTierChange(element)) return;
      if (element.tagName === 'SELECT' || element.matches('input[type="checkbox"], input[type="radio"]')) {
        updateHeroTierDraftFromControl(element);
      }
    }
  }

  function handleDocumentKeydown(event) {
    if (lightboxState) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
      }
      return;
    }
    if (event.key === 'Escape' && modalRoot.innerHTML) {
      event.preventDefault();
      closeModal(false);
      return;
    }
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!modalRoot.innerHTML) openSearchModal();
      return;
    }
    if (event.key === '/' && !typing && !modalRoot.innerHTML) {
      event.preventDefault();
      openSearchModal();
    }
  }

  function installGlobalListeners() {
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('submit', handleDocumentSubmit);
    document.addEventListener('input', handleDocumentInput);
    document.addEventListener('change', handleDocumentChange);
    document.addEventListener('keydown', handleDocumentKeydown);
    window.addEventListener('hashchange', handleRoute);

    modalRoot.addEventListener('click', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.classList.contains('modal-backdrop') && target.dataset.static !== 'true') {
        closeModal(false);
      }
    });
    lightboxRoot.addEventListener('click', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.classList.contains('lightbox')) closeLightbox();
    });
    filePicker.addEventListener('change', () => {
      const files = Array.from(filePicker.files || []);
      const handler = filePickerHandler;
      filePickerHandler = null;
      filePicker.value = '';
      if (!handler || !files.length) return;
      safeRun(() => handler(files));
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */

  function applyThemeMeta() {
    const meta = document.getElementById('theme-color-meta');
    if (meta) meta.setAttribute('content', document.documentElement.dataset.theme === 'light' ? '#f3f0e8' : '#0d0f16');
    renderTopbar();
  }

  async function init() {
    installGlobalListeners();
    applyThemeMeta();

    const stored = loadStateFromStorage();
    let seededDemo = false;
    let storageFailed = false;
    if (stored.state) {
      state = stored.state;
      lastSavedAt = stored.updatedAt || '';
    } else if (stored.error) {
      storageFailed = true;
      state = emptyState();
    } else {
      const demo = demoState();
      if (demo.heroes.length || demo.sets.length || demo.teams.length || demo.counters.length) {
        state = demo;
        seededDemo = true;
        lastSavedAt = isoNow();
        persistState({ silent: true });
      }
    }

    await loadImageCache();

    if (!location.hash) history.replaceState(null, '', '#/overview');
    handleRoute();
    document.getElementById('app')?.setAttribute('aria-busy', 'false');

    if (storageFailed) {
      window.setTimeout(() => showToast('本地数据读取失败。为了避免覆盖可恢复的数据，本次没有自动写入示例数据；请到数据中心导入 JSON 备份。', 'error', 7000), 500);
    } else if (seededDemo) {
      window.setTimeout(() => showToast('已载入示例数据；示例不含任何官方图片，可在数据中心清空或导入你的备份。', 'info', 5200), 650);
    }
    if (!mediaAvailable) {
      window.setTimeout(() => showToast('IndexedDB 图片存储不可用：文字记录仍可正常使用，但英雄图片无法上传或恢复。', 'warning', 6000), 950);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init().catch(handleAsyncError); });
  } else {
    init().catch(handleAsyncError);
  }
})();
