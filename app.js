/* 小满 · 日常打卡
 * 纯前端、本地优先。所有数据保存在当前浏览器的 localStorage。
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'xiaoman.state.v1';
  const DAY_MS = 86400000;
  const DAILY_POINTS = 25;
  const DEFAULT_GOAL_POINTS = 5;
  const MAX_NOTE = 240;

  const MOODS = [
    { id: 'light', emoji: '☀️', label: '轻松' },
    { id: 'okay', emoji: '🌤️', label: '还行' },
    { id: 'hard', emoji: '🌧️', label: '有点难' }
  ];

  const QUOTES = [
    '不必每一餐都完美，下一餐继续就好。',
    '身体不是需要被管教的敌人，它只是需要被听见。',
    '慢一点吃，快一点感到满足。',
    '今天少一点勉强，明天就多一点愿意。',
    '真正的自律，是给自己留有余地。',
    '不和别人比进度，只和昨天的自己打个照面。',
    '七分饱，是胃的舒服，也是心的余地。'
  ];

  const PLAN_TEMPLATES = {
    diet: {
      theme: '饮食',
      title: '轻盈饮食计划',
      tagline: '不追求完美，只完成今天',
      icon: 'bowl',
      goals: [
        { icon: 'oil', title: '不吃油炸', detail: '炸鸡、薯条、油条都先放一放' },
        { icon: 'bowl', title: '每餐不超过 600 千卡', detail: '吃到七分饱，慢一点也没关系', limit: 600 },
        { icon: 'moon', title: '睡前 3 小时不进食', detail: '给肠胃留一点休息时间' }
      ]
    },
    sleep: {
      theme: '睡眠',
      title: '早睡早起计划',
      tagline: '把夜晚还给自己',
      icon: 'moon',
      goals: [
        { icon: 'clock', title: '23:00 前上床', detail: '把手机放到伸手够不到的地方' },
        { icon: 'moon', title: '睡前 1 小时不看手机', detail: '换成书、音乐或者发呆' },
        { icon: 'sun', title: '睡够 7 小时', detail: '不追求早起，先睡饱' }
      ]
    },
    read: {
      theme: '阅读',
      title: '每日阅读计划',
      tagline: '每天读一点，世界就宽一点',
      icon: 'book',
      goals: [
        { icon: 'book', title: '阅读 30 分钟', detail: '纸质书或电子书都算' },
        { icon: 'edit', title: '记下一句喜欢的话', detail: '不必写长，留住触动就好' },
        { icon: 'moon', title: '睡前不刷短视频', detail: '把注意力留给完整的东西' }
      ]
    },
    move: {
      theme: '运动',
      title: '每日活动计划',
      tagline: '让身体，先动起来',
      icon: 'sun',
      goals: [
        { icon: 'sun', title: '活动 30 分钟', detail: '走路、跳舞、瑜伽都算' },
        { icon: 'leaf', title: '走到 6000 步', detail: '不赶时间，多走几步' },
        { icon: 'heart', title: '睡前拉伸 5 分钟', detail: '和身体说一声辛苦了' }
      ]
    },
    custom: {
      theme: '自定义',
      title: '我的一段计划',
      tagline: '按自己的节奏来',
      icon: 'leaf',
      goals: [
        { icon: 'leaf', title: '完成今天的小目标', detail: '写下最重要的那一件' },
        { icon: 'heart', title: '留 10 分钟给自己', detail: '什么都不做也可以' },
        { icon: 'moon', title: '睡前简单复盘', detail: '今天有什么值得记住的' }
      ]
    }
  };

  const ICONS = {
    leaf: '<path d="M20 4C12 4 5 8 5 15c0 3 2 5 5 5 7 0 10-9 10-16Z"/><path d="M4 21c3-7 8-11 13-13"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3-1.7-5.1-3.5-6.7-.8-.7-1.7-1.5-2.2-2.5-.5-.9-2-1-2.5-.1-.9 1.6-.2 3.4.7 4.9-1.5-.4-2.8-1.5-3.7-2.8-.4-.6-1.3-.6-1.7 0C4.7 10 5 12.4 6 14.2 7.3 16.7 9.4 22 12 22Z"/>',
    spark: '<path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M14.6 9.2c-.5-.8-1.4-1.2-2.6-1.2-1.5 0-2.5.8-2.5 2s1 1.8 2.5 2.1c1.6.4 2.6 1 2.6 2.2 0 1.3-1.2 2.1-2.7 2.1-1.2 0-2.2-.5-2.7-1.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
    gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5M12 8.5V21"/><path d="M12 8.5H7.8A2.3 2.3 0 1 1 10.1 6c1 1.2 1.9 2.5 1.9 2.5ZM12 8.5h4.2A2.3 2.3 0 1 0 13.9 6c-1 1.2-1.9 2.5-1.9 2.5Z"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    home: '<path d="m3.5 10.5 8.5-7 8.5 7"/><path d="M5.5 9v10a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9"/>',
    chevronLeft: '<path d="m14.5 5-7 7 7 7"/>',
    chevronRight: '<path d="m9.5 5 7 7-7 7"/>',
    arrowRight: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    edit: '<path d="M13.5 5.5 18.5 10.5M4 20l3.8-.8L20 7a2.1 2.1 0 0 0-3-3L4.8 16.2 4 20Z"/>',
    camera: '<path d="M4 8.5h3l1.4-2h7.2l1.4 2h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    shield: '<path d="M12 3c2.8 2 5.4 2.7 8 2.7 0 7.2-2.7 12.6-8 15.3C6.7 18.3 4 12.9 4 5.7 6.6 5.7 9.2 5 12 3Z"/><path d="m8.7 11.8 2.2 2.2 4.5-4.6"/>',
    bowl: '<path d="M3 11h18c0 4.5-3.6 8-9 8s-9-3.5-9-8Z"/><path d="M6.2 7.8c0-1 .8-1.7 1.7-1.7M11.6 7.8c0-1.3 1-2.3 2.3-2.3M17 7.8c0-.9.7-1.7 1.7-1.7"/>',
    moon: '<path d="M20 14.8A8.5 8.5 0 0 1 9.2 4a8.5 8.5 0 1 0 10.8 10.8Z"/>',
    oil: '<path d="M12 3.5S6.5 9.3 6.5 14a5.5 5.5 0 0 0 9.2 4.1"/><path d="M18 13.2c-.4-3-3.1-6.4-6-9.7"/><path d="M4.5 4.5 19.5 19.5"/>',
    heart: '<path d="M20.4 5.6a5 5 0 0 0-7.1 0L12 6.9l-1.3-1.3a5 5 0 1 0-7.1 7.1L12 21l8.4-8.3a5 5 0 0 0 0-7.1Z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H4.5v2A3.5 3.5 0 0 0 8 10.5M16 5h3.5v2A3.5 3.5 0 0 1 16 10.5M12 13v4M8 21h8M9 17h6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    film: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M8 4.5v15M16 4.5v15M3.5 9h4.5M3.5 15h4.5M16 9h4.5M16 15h4.5"/>',
    flower: '<circle cx="12" cy="12" r="2.8"/><path d="M12 9.2c-1.7-3.2-.8-6 0-7.2 1 1.2 1.8 4 .1 7.2M14.8 12c3.2-1.7 6-.8 7.2 0-1.2 1-4 1.8-7.2.1M12 14.8c1.7 3.2.8 6 0 7.2-1-1.2-1.8-4-.1-7.2M9.2 12c-3.2 1.7-6 .8-7.2 0 1.2-1 4-1.8 7.2-.1"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
    spa: '<path d="M12 21c0-5 3-9 8-10-1 5-3.5 8-8 10ZM12 21c0-5-3-9-8-10 1 5 3.5 8 8 10Z"/><path d="M12 21c-2.5-3.5-2.5-7.5 0-12 2.5 4.5 2.5 8.5 0 12Z"/>',
    trash: '<path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-.7 4.5"/><path d="M20 4v7h-7"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.2 2.4-5.5 5.5-5.5s5.5 2.3 5.5 5.5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17 14.8c2.2.5 3.7 2.4 3.7 4.9"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    flag: '<path d="M5 21V4M5 4h11l-1.8 3.5L16 11H5"/>'
  };

  const GOAL_ICON_KEYS = ['leaf', 'bowl', 'moon', 'heart', 'sun', 'clock'];
  const REWARD_ICON_KEYS = ['gift', 'film', 'flower', 'sun', 'book', 'spa'];
  const REWARD_ICON_LABELS = { gift: '礼物', film: '电影', flower: '花', sun: '阳光', book: '书', spa: '放松' };

  /* ---------- Utilities ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function uid(prefix = 'id') {
    if (window.crypto && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function parseKey(key) {
    const [y, m, d] = String(key).split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }

  function keyFromDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function addDays(key, delta) {
    const d = parseKey(key);
    d.setDate(d.getDate() + delta);
    return keyFromDate(d);
  }

  function dayNumber(key) {
    const d = parseKey(key);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
  }

  function diffDays(from, to) {
    return dayNumber(to) - dayNumber(from);
  }

  function weekdayCN(key) {
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][parseKey(key).getDay()];
  }

  function dateCN(key) {
    const d = parseKey(key);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function dateFullCN(key) {
    const d = parseKey(key);
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function shortDate(key) {
    const d = parseKey(key);
    return `${d.getMonth() + 1}.${d.getDate()}`;
  }

  function monthDays(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function sum(list, pick = v => v) {
    return list.reduce((total, item) => total + Number(pick(item) || 0), 0);
  }

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function debounce(fn, wait) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  function icon(name, size = 18, strokeWidth = 1.7) {
    const path = ICONS[name] || ICONS.leaf;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function moodOf(id) {
    return MOODS.find(m => m.id === id) || null;
  }

  /* ---------- State ---------- */
  function makeMilestones() {
    return [
      { day: 1, title: '第一步', desc: '完成第 1 天，给自己一个掌声', bonus: 10, icon: 'spark' },
      { day: 3, title: '节奏感', desc: '连续 3 天，身体开始记住', bonus: 20, icon: 'flame' },
      { day: 7, title: '一周轻盈', desc: '连续 7 天，看见小小的变化', bonus: 50, icon: 'leaf' },
      { day: 14, title: '小满达成', desc: '连续 14 天，把坚持变成习惯', bonus: 100, icon: 'trophy' },
      { day: 21, title: '三周，成习惯', desc: '连续 21 天，把选择过成日常', bonus: 150, icon: 'trophy' }
    ];
  }

  function makeDefaultRewards() {
    return [
      { id: 'movie', title: '完整看一部电影', desc: '不刷手机，安心看完', cost: 30, icon: 'film' },
      { id: 'flowers', title: '买一束喜欢的花', desc: '让房间有一点春天', cost: 80, icon: 'flower' },
      { id: 'afternoon', title: '留一个下午给自己', desc: '散步、发呆，做什么都好', cost: 150, icon: 'sun' },
      { id: 'wish', title: '拆一件小心愿', desc: '收藏夹里放了很久的那件', cost: 240, icon: 'gift' }
    ];
  }

  function createPlanFromTemplate(templateId = 'diet', options = {}) {
    const template = PLAN_TEMPLATES[templateId] || PLAN_TEMPLATES.diet;
    const now = new Date().toISOString();
    const goals = (options.goals || template.goals).map(goal => ({
      id: uid('goal'),
      icon: goal.icon || 'leaf',
      title: goal.title,
      detail: goal.detail || '',
      points: DEFAULT_GOAL_POINTS,
      ...(goal.limit != null ? { limit: Number(goal.limit) } : {})
    }));
    return {
      id: uid('plan'),
      title: options.title || template.title,
      tagline: options.tagline || template.tagline,
      theme: options.theme || template.theme,
      icon: options.icon || template.icon,
      template: options.template || templateId,
      status: options.status || 'active',
      startDate: options.startDate || todayKey(),
      duration: Number(options.duration) || 14,
      mealLimit: goals.find(g => g.limit != null)?.limit || 600,
      goals,
      milestones: makeMilestones(),
      celebrated: [],
      createdAt: now,
      updatedAt: now,
      ...(options.endedAt ? { endedAt: options.endedAt } : {})
    };
  }

  function seedState() {
    const now = new Date().toISOString();
    const initialPlan = createPlanFromTemplate('diet', { status: 'draft' });
    return {
      version: 2,
      createdAt: now,
      plans: [initialPlan],
      entriesByPlan: { [initialPlan.id]: {} },
      journals: {},
      ledger: [],
      rewards: makeDefaultRewards(),
      redemptions: [],
      settings: { name: '' }
    };
  }

  function makeEntrySnapshot(goals) {
    return goals.map(g => ({
      id: g.id, icon: g.icon || 'leaf', title: g.title, detail: g.detail || '', points: Number(g.points) || DEFAULT_GOAL_POINTS
    }));
  }

  function makeDemoState() {
    const now = new Date().toISOString();
    const today = todayKey();
    const diet = createPlanFromTemplate('diet', { status: 'active', startDate: addDays(today, -4) });
    const sleep = createPlanFromTemplate('sleep', { status: 'active', startDate: addDays(today, -2) });
    const state = seedState();
    state.plans = [diet, sleep];
    state.entriesByPlan = { [diet.id]: {}, [sleep.id]: {} };
    state.journals = {};
    state.ledger = [];
    state.redemptions = [];

    function addDemoEntry(plan, key, index, note, mood, bonus) {
      const snapshot = makeEntrySnapshot(plan.goals);
      const results = Object.fromEntries(snapshot.map(g => [g.id, true]));
      const dailyPoints = DAILY_POINTS;
      state.entriesByPlan[plan.id][key] = {
        date: key,
        snapshot,
        results,
        completed: true,
        mood,
        note,
        photo: '',
        dailyPoints,
        bonusPoints: bonus,
        pointsEarned: dailyPoints + bonus,
        createdAt: `${key}T20:30:00`,
        checkedAt: `${key}T20:30:00`
      };
      state.ledger.push({
        id: uid('daily'), planId: plan.id, date: key, sourceDate: key, type: 'daily', delta: dailyPoints, label: `完成第 ${index + 1} 天打卡`, createdAt: `${key}T20:30:00`
      });
      if (bonus) {
        state.ledger.push({
          id: uid('milestone'), planId: plan.id, date: key, sourceDate: key, type: 'milestone', delta: bonus, label: `阶段奖励 · ${plan.title}`, createdAt: `${key}T20:30:00`
        });
      }
      if (!state.journals[key]) state.journals[key] = { mood, note, photo: '' };
    }

    const dietNotes = [
      '第一天比想象中轻松，午饭后没有想找零食。',
      '聚餐时把油炸的那道菜换成了清炒时蔬。',
      '下午有点饿，加了一小把坚果，晚饭吃得很稳。',
      '晚饭吃得很慢，七分饱刚刚好。'
    ];
    const dietMoods = ['light', 'okay', 'light', 'light'];
    for (let i = 0; i < 4; i += 1) {
      const key = addDays(diet.startDate, i);
      let bonus = 0;
      if (i === 0) {
        bonus = 10;
        diet.celebrated.push({ day: 1, date: key });
      }
      if (i === 2) {
        bonus = 20;
        diet.celebrated.push({ day: 3, date: key });
      }
      addDemoEntry(diet, key, i, dietNotes[i], dietMoods[i], bonus);
    }

    const sleepNotes = ['十一点前放下了手机。', '睡够了七个小时，早上没那么挣扎。'];
    for (let i = 0; i < 2; i += 1) {
      const key = addDays(sleep.startDate, i);
      const bonus = i === 0 ? 10 : 0;
      if (i === 0) sleep.celebrated.push({ day: 1, date: key });
      addDemoEntry(sleep, key, i, sleepNotes[i], i === 0 ? 'okay' : 'light', bonus);
    }

    state.redemptions.push({
      id: uid('redemption'), rewardId: 'movie', title: '完整看一部电影', cost: 30, date: addDays(today, -1), createdAt: now
    });
    state.ledger.push({
      id: uid('redeem'), date: addDays(today, -1), sourceDate: addDays(today, -1), type: 'redeem', delta: -30, label: '兑换 · 完整看一部电影', createdAt: now
    });
    return state;
  }

  function normalizeGoal(goal) {
    return {
      ...goal,
      id: goal.id || uid('goal'),
      icon: goal.icon || 'leaf',
      title: String(goal.title || '一件小事'),
      detail: String(goal.detail || ''),
      points: DEFAULT_GOAL_POINTS,
      ...(goal.limit != null ? { limit: Number(goal.limit) || 600 } : {})
    };
  }

  function normalizePlan(rawPlan) {
    const base = createPlanFromTemplate('diet', { status: rawPlan.status || 'active' });
    const plan = { ...base, ...rawPlan };
    plan.id = plan.id || uid('plan');
    plan.title = String(plan.title || base.title);
    plan.tagline = String(plan.tagline || base.tagline);
    plan.theme = String(plan.theme || '自定义');
    plan.icon = plan.icon || 'leaf';
    plan.status = ['draft', 'active', 'ended'].includes(plan.status) ? plan.status : 'active';
    plan.startDate = /^\d{4}-\d{2}-\d{2}$/.test(plan.startDate || '') ? plan.startDate : todayKey();
    plan.duration = Number(plan.duration) || 14;
    plan.goals = Array.isArray(plan.goals) && plan.goals.length
      ? plan.goals.map(normalizeGoal)
      : base.goals;
    plan.milestones = Array.isArray(plan.milestones) && plan.milestones.length
      ? plan.milestones
      : makeMilestones();
    makeMilestones().forEach(baseMilestone => {
      if (!plan.milestones.some(m => m.day === baseMilestone.day)) plan.milestones.push(baseMilestone);
    });
    plan.celebrated = Array.isArray(plan.celebrated) ? plan.celebrated : [];
    plan.mealLimit = Number(plan.mealLimit) || 600;
    plan.createdAt = plan.createdAt || new Date().toISOString();
    plan.updatedAt = plan.updatedAt || plan.createdAt;
    return plan;
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const rawPlans = Array.isArray(raw.plans) && raw.plans.length
      ? raw.plans
      : (raw.plan ? [raw.plan] : null);
    if (!rawPlans) return null;

    const base = seedState();
    const plans = rawPlans.map(normalizePlan);
    const state = {
      ...base,
      ...raw,
      version: 2,
      plans,
      ledger: Array.isArray(raw.ledger) ? raw.ledger : [],
      rewards: Array.isArray(raw.rewards) && raw.rewards.length ? raw.rewards : base.rewards,
      redemptions: Array.isArray(raw.redemptions) ? raw.redemptions : [],
      settings: { ...base.settings, ...(raw.settings || {}) }
    };

    const entriesByPlan = {};
    plans.forEach(plan => {
      const source = raw.entriesByPlan && raw.entriesByPlan[plan.id]
        ? raw.entriesByPlan[plan.id]
        : (plans.length === 1 && raw.entries ? raw.entries : {});
      entriesByPlan[plan.id] = {};
      Object.entries(source || {}).forEach(([date, entry]) => {
        if (!entry || !entry.date) return;
        entriesByPlan[plan.id][date] = { ...entry, planId: plan.id };
      });
    });

    let journals = raw.journals && typeof raw.journals === 'object' ? { ...raw.journals } : {};
    Object.values(entriesByPlan).forEach(entries => {
      Object.values(entries).forEach(entry => {
        if (!journals[entry.date] && (entry.note || entry.photo || entry.mood)) {
          journals[entry.date] = { mood: entry.mood || '', note: entry.note || '', photo: entry.photo || '' };
        }
      });
    });
    if (raw.drafts && typeof raw.drafts === 'object') {
      Object.entries(raw.drafts).forEach(([date, draft]) => {
        if (!journals[date] && (draft.note || draft.photo || draft.mood)) {
          journals[date] = { mood: draft.mood || '', note: draft.note || '', photo: draft.photo || '' };
        }
      });
    }

    state.entriesByPlan = entriesByPlan;
    state.journals = journals;
    state.plans = plans;
    if (plans.length === 1) {
      state.ledger = state.ledger.map(item => (
        item.delta > 0 && !item.planId ? { ...item, planId: plans[0].id } : item
      ));
    }
    delete state.plan;
    delete state.entries;
    delete state.drafts;
    return state;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : null;
    } catch (error) {
      console.warn('读取本地数据失败', error);
      return null;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('保存失败', error);
      toast('存储空间不足，照片可能没有保存。');
      return false;
    }
  }

  const saveSoon = debounce(saveState, 240);

  const params = new URLSearchParams(location.search);
  if (params.get('reset') === '1') {
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* noop */ }
    params.delete('reset');
    const cleanSearch = params.toString();
    try { history.replaceState(null, '', location.pathname + (cleanSearch ? `?${cleanSearch}` : '') + location.hash); } catch (_) { /* noop */ }
  }
  const existing = loadState();
  const state = existing || (params.get('demo') === '1' ? makeDemoState() : seedState());
  if (!existing) saveState();

  state.ui = {
    screen: 'today',
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    planFocusId: null,
    calPlanFilter: 'all',
    focusedDate: null
  };

  let planEditor = null;
  let rewardDraft = null;
  let newPlanDraft = null;
  let lastFocused = null;
  let toastTimer = null;
  let confettiFrame = null;

  const appMain = $('#appMain');
  const tabbar = $('#tabbar');
  const sheetRoot = $('#sheetRoot');
  const celebrationRoot = $('#celebrationRoot');
  const toastEl = $('#toast');

  /* ---------- Derived data ---------- */
  function getPlan(planId = state.ui.planFocusId) {
    return state.plans.find(p => p.id === planId) || state.plans[0];
  }

  const plan = () => getPlan();
  const isDraft = () => state.plans.length === 1 && plan().status === 'draft';

  function getPlanEntries(planId) {
    if (!state.entriesByPlan[planId]) state.entriesByPlan[planId] = {};
    return state.entriesByPlan[planId];
  }

  function getEntry(planId, date = todayKey()) {
    return getPlanEntries(planId)[date] || null;
  }

  function getJournal(date = todayKey()) {
    if (!state.journals[date]) state.journals[date] = { mood: '', note: '', photo: '' };
    return state.journals[date];
  }

  function activeMilestones(planArg = plan()) {
    return planArg.milestones.filter(m => m.day <= (Number(planArg.duration) || 14));
  }

  const balance = () => sum(state.ledger, t => t.delta);
  const totalEarned = () => sum(state.ledger.filter(t => t.delta > 0), t => t.delta);

  function getPlanDayInfo(planArg = plan(), date = todayKey()) {
    const p = typeof planArg === 'string' ? getPlan(planArg) : planArg;
    const diff = diffDays(p.startDate, date) + 1;
    const duration = Number(p.duration) || 14;
    return {
      dayNo: clamp(diff, 1, duration),
      rawDay: diff,
      duration,
      ended: diff > duration,
      beforeStart: diff < 1,
      endDate: addDays(p.startDate, duration - 1)
    };
  }

  function isPlanOnDate(planArg, date) {
    if (!planArg || planArg.status === 'draft' || planArg.status === 'ended') return false;
    const info = getPlanDayInfo(planArg, date);
    if (info.beforeStart || info.ended) return false;
    if (planArg.endedAt && date > String(planArg.endedAt).slice(0, 10)) return false;
    return true;
  }

  function activePlansToday(date = todayKey()) {
    return state.plans.filter(p => p.status === 'active' && isPlanOnDate(p, date));
  }

  function plansOnDate(date) {
    return state.plans.filter(p => isPlanOnDate(p, date));
  }

  function getPlanStatus(planArg = plan()) {
    if (planArg.status === 'draft') return 'draft';
    if (planArg.status === 'ended') return 'ended';
    return getPlanDayInfo(planArg).ended ? 'ended' : 'active';
  }

  function computeStreak(planId = plan().id, date = todayKey()) {
    const p = getPlan(planId);
    const entries = getPlanEntries(p.id);
    let cursor = date;
    if (!entries[cursor] || !entries[cursor].completed) cursor = addDays(cursor, -1);
    let count = 0;
    while (entries[cursor] && entries[cursor].completed && dayNumber(cursor) >= dayNumber(p.startDate)) {
      count += 1;
      cursor = addDays(cursor, -1);
      if (count > 3660) break;
    }
    return count;
  }

  function planEntries(planId = plan().id) {
    const p = getPlan(planId);
    const info = getPlanDayInfo(p);
    return Object.values(getPlanEntries(p.id))
      .filter(e => e.date >= p.startDate && e.date <= info.endDate);
  }

  function countPlanFullDays(planId = plan().id) {
    return planEntries(planId).filter(e => e.completed).length;
  }

  function bestPlanStreak(planId = plan().id) {
    const dates = planEntries(planId).filter(e => e.completed).map(e => e.date).sort();
    let best = 0;
    let running = 0;
    let previous = null;
    dates.forEach(date => {
      running = previous && diffDays(previous, date) === 1 ? running + 1 : 1;
      best = Math.max(best, running);
      previous = date;
    });
    return best;
  }

  function nextMilestone(planArg = plan(), streak = computeStreak(planArg.id)) {
    return activeMilestones(planArg).find(m => m.day > streak) || null;
  }

  function isMilestoneDone(day, planArg = plan()) {
    return planArg.celebrated.some(c => c.day === day);
  }

  function entriesInMonth(year, month, planId = plan().id) {
    const prefix = `${year}-${pad2(month + 1)}-`;
    return Object.values(getPlanEntries(planId))
      .filter(e => e.date.startsWith(prefix))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function allEntriesInMonth(year, month) {
    const prefix = `${year}-${pad2(month + 1)}-`;
    const list = [];
    state.plans.forEach(p => {
      Object.values(getPlanEntries(p.id)).forEach(entry => {
        if (entry.date.startsWith(prefix)) list.push({ planId: p.id, entry });
      });
    });
    return list.sort((a, b) => b.entry.date.localeCompare(a.entry.date));
  }

  function possibleDailyPoints() {
    return DAILY_POINTS;
  }

  function currentMoodLabel(entryOrMood) {
    const mood = typeof entryOrMood === 'string' ? moodOf(entryOrMood) : moodOf(entryOrMood?.mood);
    return mood ? `${mood.emoji} ${mood.label}` : '';
  }

  /* ---------- Tiny view pieces ---------- */
  function topbar() {
    return `
      <header class="topbar">
        <a class="brand" href="#today" aria-label="小满 · 今日">
          <span class="brand__mark">${icon('leaf', 18, 1.8)}</span>
          <span class="brand__name">小满</span>
          <span class="brand__dot" aria-hidden="true"></span>
        </a>
        <button class="points-pill" type="button" data-action="go" data-screen="rewards" aria-label="查看积分和奖励，当前 ${balance()} 积分">
          ${icon('coin', 14, 1.8)}
          <span>${balance()} 积分</span>
        </button>
      </header>`;
  }

  function pageHead(kicker, title, sub = '', action = '') {
    return `
      <div class="page-head">
        <div>
          <p class="eyebrow">${esc(kicker)}</p>
          <h1 class="page-head__title">${title}</h1>
          ${sub ? `<p class="page-head__sub">${esc(sub)}</p>` : ''}
        </div>
        ${action}
      </div>`;
  }

  function sectionHead(title, link = '') {
    return `<div class="section-head"><h2 class="section-head__title">${esc(title)}</h2>${link}</div>`;
  }

  function rewardLine() {
    return activeMilestones().map(m => `
      <div class="reward-dot">
        <span class="reward-dot__day">${m.day}</span>
        <span class="reward-dot__label">${esc(m.title)}</span>
      </div>`).join('');
  }

  function ring(done, total) {
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const ratio = total > 0 ? clamp(done / total, 0, 1) : 0;
    const offset = circumference * (1 - ratio);
    return `
      <div class="hero__ring${total > 0 && done === total ? ' is-checked' : ''}" aria-label="今日计划完成 ${done} / ${total}">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle class="ring-track" cx="50" cy="50" r="${radius}"></circle>
          <circle class="ring-value" cx="50" cy="50" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
        </svg>
        <div class="hero__ring-inner">
          <span class="hero__ring-number">${done}<small style="font-size:12px;color:rgba(248,242,228,.45)">/${total}</small></span>
          <span class="hero__ring-label">今日计划</span>
        </div>
      </div>`;
  }

  function reminderRow(goal) {
    return `
      <div class="reminder-row">
        <span class="reminder-row__icon">${icon(goal.icon || 'leaf', 15)}</span>
        <span class="reminder-row__body">
          <span class="reminder-row__title">${esc(goal.title)}</span>
          ${goal.detail ? `<span class="reminder-row__detail">${esc(goal.detail)}</span>` : ''}
        </span>
      </div>`;
  }

  function moodButtons(selected) {
    return `<div class="moods" role="group" aria-label="今天的状态">${MOODS.map(m => `
      <button type="button" class="mood${selected === m.id ? ' is-selected' : ''}" data-action="mood" data-mood="${m.id}" aria-pressed="${selected === m.id}">
        <span aria-hidden="true">${m.emoji}</span>${m.label}
      </button>`).join('')}</div>`;
  }

  function recordCard() {
    const journal = getJournal();
    const mood = journal.mood || '';
    const note = journal.note || '';
    const photo = journal.photo || '';
    return `
      <section class="section" aria-labelledby="recordTitle">
        ${sectionHead('今天的记录', '<span class="section-head__link">所有计划共用</span>')}
        <div class="soft-card record-card">
          <div class="record-card__head">
            <h3 class="record-card__title" id="recordTitle">此刻的感觉</h3>
            <span class="record-card__hint">自动保存</span>
          </div>
          ${moodButtons(mood)}
          <div class="note-wrap">
            <textarea class="note-input" data-note-input maxlength="${MAX_NOTE}" placeholder="今天有什么想记住的？一点小变化也算。" aria-label="今天的记录">${esc(note)}</textarea>
            <span class="note-count" id="noteCount">${note.length}/${MAX_NOTE}</span>
          </div>
          ${photo ? `
            <div class="photo-preview">
              <img src="${photo}" alt="今天的记录照片">
              <button type="button" class="photo-preview__remove" data-action="remove-photo" aria-label="移除照片">${icon('close', 14, 2)}</button>
            </div>` : ''}
          <div class="record-card__foot">
            <label class="photo-btn">
              ${icon('camera', 15)}
              <span>${photo ? '换一张照片' : '加一张照片'}</span>
              <input type="file" accept="image/*" data-photo-input aria-label="上传今天的照片">
            </label>
            <span class="record-card__hint">只留在这台设备</span>
          </div>
        </div>
      </section>`;
  }

  function quoteCard(date) {
    const text = QUOTES[dayNumber(date) % QUOTES.length];
    return `
      <div class="quote soft-card">
        <span class="quote__mark" aria-hidden="true">“</span>
        <div>
          <p class="quote__text">${esc(text)}</p>
          <p class="quote__by">今日小签</p>
        </div>
      </div>`;
  }

  function planTodayCard(planArg) {
    const date = todayKey();
    const info = getPlanDayInfo(planArg, date);
    const entry = getEntry(planArg.id, date);
    const streak = computeStreak(planArg.id, date);
    const next = nextMilestone(planArg, streak);
    const rules = planArg.goals.map(g => g.title).join(' · ');
    return `
      <article class="plan-card${entry ? ' is-done' : ''}">
        <div class="plan-card__head">
          <span class="plan-card__icon">${icon(planArg.icon || 'leaf', 18)}</span>
          <div class="plan-card__title-wrap">
            <div class="plan-card__title">${esc(planArg.title)}</div>
            <div class="plan-card__meta">第 ${info.dayNo} / ${info.duration} 天 · 连续 ${streak} 天</div>
          </div>
          <span class="plan-card__status">${entry ? '已打卡' : '待打卡'}</span>
        </div>
        <p class="plan-card__rules">${esc(rules)}</p>
        <div class="plan-card__foot">
          <span class="plan-card__hint">${entry
            ? `今日 +${entry.pointsEarned} 积分`
            : next ? `再连续 ${next.day - streak} 天 · ${esc(next.title)}` : '今天打卡 +25 积分'}</span>
          ${entry
            ? `<button type="button" class="plan-card__edit" data-action="undo-checkin" data-plan-id="${planArg.id}">修改</button>`
            : `<button type="button" class="btn btn--coral btn--small" data-action="checkin" data-plan-id="${planArg.id}">打卡 +25</button>`}
        </div>
      </article>`;
  }

  function emptyActivePlans() {
    return `
      <div class="empty">
        <div class="empty__art">${icon('leaf', 27)}</div>
        <h3 class="empty__title">今天没有进行中的计划</h3>
        <p class="empty__text">多份计划可以同时进行。<br>新建一份，或去计划库看看。</p>
        <div class="empty__actions">
          <button type="button" class="btn btn--primary btn--small" data-action="new-plan">新建计划</button>
          <button type="button" class="btn btn--ghost btn--small" data-action="go" data-screen="plan">计划库</button>
        </div>
      </div>`;
  }

  /* ---------- Today ---------- */
  function renderToday() {
    const date = todayKey();
    const plans = activePlansToday(date);
    const total = plans.length;
    const done = plans.filter(p => getEntry(p.id, date)).length;
    const allDone = total > 0 && done === total;
    const title = total === 0
      ? '今天，先给生活<br><em>加一件小事</em>。'
      : allDone
        ? '今天，<em>刚刚好</em>。'
        : done > 0
          ? '今天，<em>继续就好</em>。'
          : '把今天，<em>一件件完成</em>。';
    const heroTitle = total === 0
      ? '从一份计划开始。'
      : allDone ? '全部都完成了，<br>今天很完整。' : '一件一件来，<br>不用着急。';
    const heroSub = total === 0
      ? '没有进行中的计划，今天可以从容一点。'
      : `${total} 个计划 · 已完成 ${done} 个 · 每个计划 +25 积分`;

    return `
      <section class="screen">
        ${topbar()}
        <div class="today-head">
          <p class="today-head__date">${dateCN(date)} · ${weekdayCN(date)} <b>· ${total} 个计划</b></p>
          <h1 class="today-head__title">${title}</h1>
          <p class="today-head__sub">今天也要，按自己的速度来。</p>
        </div>

        <section class="hero" aria-label="今日计划">
          <div class="hero__top">
            <span class="hero__tag">${icon('leaf', 12)} 今日计划</span>
            <span class="hero__day">${done} / ${total} DONE</span>
          </div>
          <div class="hero__main">
            <div>
              <h2 class="hero__title">${heroTitle}</h2>
              <p class="hero__sub">${esc(heroSub)}</p>
            </div>
            ${ring(done, total)}
          </div>
          <div class="hero__streak">
            ${icon('spark', 14)}
            <span>每完成一个计划 +25 积分</span>
          </div>
        </section>

        <div class="section today-plans">
          ${sectionHead('今天要打卡', `<span class="section-head__link">${done} / ${total}</span>`)}
          <div class="plan-cards">
            ${plans.map(planTodayCard).join('') || emptyActivePlans()}
          </div>
        </div>

        ${recordCard()}
        ${quoteCard(date)}
      </section>`;
  }

  /* ---------- Calendar ---------- */
  function entryCard(entry, planArg = null) {
    const d = parseKey(entry.date);
    const journal = state.journals[entry.date] || {};
    const mood = moodOf(journal.mood || entry.mood);
    const note = journal.note || entry.note || '';
    const photo = journal.photo || entry.photo;
    return `
      <button type="button" class="entry-card" data-action="open-day" data-date="${entry.date}">
        <span class="entry-card__date"><b>${d.getDate()}</b><span>${d.getMonth() + 1} 月</span></span>
        <span class="entry-card__body">
          <span class="entry-card__title">${entry.completed ? '已打卡' : '当天记录'} ${mood ? `<span class="entry-card__mood">${mood.emoji} ${mood.label}</span>` : ''}</span>
          <span class="entry-card__text">${esc(note || '这天没有留下文字。')}</span>
          <span class="entry-card__meta">${weekdayCN(entry.date)}${planArg ? ` <i></i> ${esc(planArg.title)}` : ''}${photo ? '<i></i> 有照片' : ''}</span>
        </span>
        <span class="entry-card__points">+${entry.pointsEarned || 0}</span>
      </button>`;
  }

  function daySummaryCard(date, items) {
    const d = parseKey(date);
    const journal = getJournal(date);
    const mood = moodOf(journal.mood);
    const done = items.filter(item => item.entry.completed).length;
    const names = items.map(item => getPlan(item.planId).title).join('、');
    const points = sum(items, item => item.entry.pointsEarned || 0);
    return `
      <button type="button" class="entry-card" data-action="open-day" data-date="${date}">
        <span class="entry-card__date"><b>${d.getDate()}</b><span>${d.getMonth() + 1} 月</span></span>
        <span class="entry-card__body">
          <span class="entry-card__title">${done} 个计划已打卡 ${mood ? `<span class="entry-card__mood">${mood.emoji} ${mood.label}</span>` : ''}</span>
          <span class="entry-card__text">${esc(journal.note || '这天没有留下文字。')}</span>
          <span class="entry-card__meta">${weekdayCN(date)} <i></i> ${esc(names)}${journal.photo ? '<i></i> 有照片' : ''}</span>
        </span>
        <span class="entry-card__points">+${points}</span>
      </button>`;
  }

  function emptyEntries(filterPlan) {
    return `
      <div class="empty">
        <div class="empty__art">${icon('calendar', 27)}</div>
        <h3 class="empty__title">这个月还没有打卡</h3>
        <p class="empty__text">${filterPlan ? `「${esc(filterPlan.title)}」这个月还没有记录。` : '点一下今天，留下第一个格子。<br>一天一次，就算数。'}</p>
        <div class="empty__actions">
          <button type="button" class="btn btn--primary btn--small" data-action="go" data-screen="today">去今天打卡</button>
        </div>
      </div>`;
  }

  function calendarFilterPlan() {
    if (state.ui.calPlanFilter === 'all') return null;
    const found = state.plans.find(p => p.id === state.ui.calPlanFilter);
    if (!found) {
      state.ui.calPlanFilter = 'all';
      return null;
    }
    return found;
  }

  function renderHistory() {
    const year = state.ui.calYear;
    const month = state.ui.calMonth;
    const today = todayKey();
    const filterPlan = calendarFilterPlan();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const totalDays = monthDays(year, month);
    const monthEntries = filterPlan ? entriesInMonth(year, month, filterPlan.id) : [];
    const allMonth = filterPlan ? [] : allEntriesInMonth(year, month);
    const points = filterPlan
      ? sum(monthEntries, e => e.pointsEarned || 0)
      : sum(allMonth, item => item.entry.pointsEarned || 0);
    const todayActive = activePlansToday(today);
    const todayDone = todayActive.filter(p => getEntry(p.id, today));
    const todayFilterEntry = filterPlan ? getEntry(filterPlan.id, today) : null;
    const groups = {};
    if (!filterPlan) {
      allMonth.forEach(item => {
        if (!groups[item.entry.date]) groups[item.entry.date] = [];
        groups[item.entry.date].push(item);
      });
    }
    const groupDays = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    const cells = [];
    let completeDays = 0;

    for (let i = 0; i < offset; i += 1) cells.push('<span class="cal-day is-outside" aria-hidden="true"></span>');
    for (let day = 1; day <= totalDays; day += 1) {
      const key = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      const future = dayNumber(key) > dayNumber(today);
      const isToday = key === today;
      const classes = ['cal-day'];
      let checked = 0;
      let expected = 0;
      let isFull = false;
      let entriesForDay = [];

      if (filterPlan) {
        const entry = getEntry(filterPlan.id, key);
        const onPlan = isPlanOnDate(filterPlan, key);
        expected = onPlan ? 1 : 0;
        checked = entry && entry.completed ? 1 : 0;
        isFull = checked > 0;
        entriesForDay = entry ? [{ planId: filterPlan.id, entry }] : [];
        if (entry && !entry.completed) classes.push('is-partial');
        else if (!entry && onPlan && !future && !isToday) classes.push('is-missed');
      } else {
        const expectedPlans = plansOnDate(key);
        expected = expectedPlans.length;
        const allDayEntries = state.plans
          .map(p => ({ planId: p.id, entry: getEntry(p.id, key) }))
          .filter(item => item.entry);
        entriesForDay = allDayEntries;
        checked = allDayEntries.filter(item => item.entry.completed).length;
        const checkedExpected = expectedPlans.filter(p => getEntry(p.id, key)?.completed).length;
        isFull = expected > 0 ? checkedExpected === expected : checked > 0;
        if (checked > 0 && !isFull) classes.push('is-partial');
        else if (expected > 0 && checkedExpected === 0 && !future && !isToday) classes.push('is-missed');
      }

      if (isFull) { classes.push('is-full'); completeDays += 1; }
      const journal = state.journals[key] || {};
      if (journal.note || journal.photo || entriesForDay.some(item => item.entry.note || item.entry.photo)) classes.push('has-note');
      if (future && checked === 0) classes.push('is-future');
      if (isToday) classes.push('is-today');

      const label = `${month + 1}月${day}日${checked ? `，${checked} 个计划已打卡` : ''}`;
      const checkMark = isFull ? '<span class="cal-check" aria-hidden="true">✓</span>' : '';
      const countMark = !filterPlan && checked > 1 ? `<span class="cal-count" aria-hidden="true">${checked}</span>` : '';
      const inner = `${day}${checkMark}${countMark}`;
      cells.push(entriesForDay.length
        ? `<button type="button" class="${classes.join(' ')}" data-action="open-day" data-date="${key}" aria-label="${label}">${inner}</button>`
        : isToday
          ? `<button type="button" class="${classes.join(' ')}" data-action="go" data-screen="today" aria-label="今天，去打卡">${day}</button>`
          : `<span class="${classes.join(' ')}" aria-label="${label}">${day}</span>`);
    }
    while (cells.length % 7 !== 0) cells.push('<span class="cal-day is-outside" aria-hidden="true"></span>');

    const filterChips = `
      <div class="calendar-filters" role="group" aria-label="按计划筛选日历">
        <button type="button" class="filter-chip${filterPlan ? '' : ' is-active'}" data-action="calendar-filter" data-filter="all">全部</button>
        ${state.plans.filter(p => p.status !== 'draft').map(p => `
          <button type="button" class="filter-chip${filterPlan && filterPlan.id === p.id ? ' is-active' : ''}" data-action="calendar-filter" data-filter="${p.id}">
            ${esc(p.title)}
          </button>`).join('')}
      </div>`;

    let todayStrip = '';
    if (filterPlan) {
      const status = getPlanStatus(filterPlan);
      todayStrip = `
        <div class="calendar-today${todayFilterEntry ? ' is-done' : ''}">
          <span class="calendar-today__icon">${icon(todayFilterEntry ? 'check' : (filterPlan.icon || 'leaf'), 17, 2)}</span>
          <div class="calendar-today__body">
            <b>${esc(filterPlan.title)} · 今天</b>
            <span>${todayFilterEntry ? '今天已经打卡。' : status === 'ended' ? '本期已经结束。' : '今天还没有打卡。'}</span>
          </div>
          ${todayFilterEntry
            ? '<span class="calendar-today__badge">已打卡</span>'
            : status === 'active' && !todayFilterEntry && isPlanOnDate(filterPlan, today)
              ? `<button type="button" class="btn btn--coral btn--small" data-action="checkin" data-plan-id="${filterPlan.id}">去打卡</button>`
              : `<span class="calendar-today__badge">${status === 'ended' ? '已结束' : '未开始'}</span>`}
        </div>`;
    } else {
      const remaining = todayActive.length - todayDone.length;
      todayStrip = `
        <div class="calendar-today${todayActive.length > 0 && remaining === 0 ? ' is-done' : ''}">
          <span class="calendar-today__icon">${icon(remaining === 0 && todayActive.length ? 'check' : 'calendar', 17, 2)}</span>
          <div class="calendar-today__body">
            <b>今天 · ${dateCN(today)} ${weekdayCN(today)}</b>
            <span>${todayActive.length === 0 ? '今天没有进行中的计划。' : `已完成 ${todayDone.length} / ${todayActive.length} 个计划。`}</span>
          </div>
          ${todayActive.length === 0
            ? '<button type="button" class="btn btn--ghost btn--small" data-action="new-plan">新建计划</button>'
            : remaining > 0
              ? '<button type="button" class="btn btn--coral btn--small" data-action="go" data-screen="today">去打卡</button>'
              : '<span class="calendar-today__badge">全部完成</span>'}
        </div>`;
    }

    let stats;
    if (filterPlan) {
      stats = `
        <div class="stat"><span class="stat__num">${monthEntries.filter(e => e.completed).length}<small>天</small></span><span class="stat__label">本月打卡</span></div>
        <div class="stat"><span class="stat__num">${computeStreak(filterPlan.id)}<small>天</small></span><span class="stat__label">当前连续</span></div>
        <div class="stat"><span class="stat__num">${points}<small>分</small></span><span class="stat__label">本月积分</span></div>`;
    } else {
      stats = `
        <div class="stat"><span class="stat__num">${allMonth.filter(item => item.entry.completed).length}<small>次</small></span><span class="stat__label">本月打卡</span></div>
        <div class="stat"><span class="stat__num">${completeDays}<small>天</small></span><span class="stat__label">全部完成</span></div>
        <div class="stat"><span class="stat__num">${points}<small>分</small></span><span class="stat__label">本月积分</span></div>`;
    }

    return `
      <section class="screen">
        ${topbar()}
        ${pageHead('CALENDAR · 日历', '打卡日历', '每一次打卡，都在这里留下一个格子。')}
        ${filterChips}
        ${todayStrip}

        <div class="monthbar">
          <div class="monthbar__now">
            <span class="monthbar__month">${month + 1} 月</span>
            <span class="monthbar__year">${year}</span>
          </div>
          <div class="monthbar__actions">
            ${(year !== new Date().getFullYear() || month !== new Date().getMonth()) ? '<button type="button" class="btn btn--quiet" data-action="current-month">回到本月</button>' : ''}
            <button type="button" class="icon-btn" data-action="month-prev" aria-label="上个月">${icon('chevronLeft', 16)}</button>
            <button type="button" class="icon-btn" data-action="month-next" aria-label="下个月" ${year === new Date().getFullYear() && month === new Date().getMonth() ? 'disabled' : ''}>${icon('chevronRight', 16)}</button>
          </div>
        </div>

        <div class="soft-card calendar-card">
          <div class="calendar-weekdays" aria-hidden="true">
            <span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>
          </div>
          <div class="calendar-grid">${cells.join('')}</div>
          <div class="calendar-legend">
            <span class="legend">已打卡</span>
            ${filterPlan ? '' : '<span class="legend partial">部分计划</span>'}
            <span class="legend today">今天</span>
            <span class="legend note">有记录</span>
          </div>
        </div>

        <div class="month-stats">${stats}</div>

        <div class="section">
          ${sectionHead(filterPlan ? `${filterPlan.title} · 本月记录` : '这个月的打卡', `<span class="section-head__link">${filterPlan ? monthEntries.length : groupDays.length} 天</span>`)}
          <div class="entries">
            ${filterPlan
              ? (monthEntries.map(e => entryCard(e, filterPlan)).join('') || emptyEntries(filterPlan))
              : (groupDays.map(day => daySummaryCard(day, groups[day])).join('') || emptyEntries(null))}
          </div>
        </div>
      </section>`;
  }

  /* ---------- Rewards ---------- */
  function rewardCard(reward) {
    const have = balance();
    const ready = have >= reward.cost;
    const ratio = clamp(have / reward.cost, 0, 1);
    const count = state.redemptions.filter(r => r.rewardId === reward.id).length;
    return `
      <article class="reward-card${ready ? ' is-ready' : ''}">
        <span class="reward-card__icon">${icon(reward.icon || 'gift', 20)}</span>
        <div class="reward-card__body">
          <span class="reward-card__title">${esc(reward.title)}</span>
          <span class="reward-card__desc">${esc(reward.desc || '给自己的一个小小回声')}${count ? ` · 已兑换 ${count} 次` : ''}</span>
          <div class="reward-card__progress" aria-hidden="true"><i style="width:${(ratio * 100).toFixed(1)}%"></i></div>
        </div>
        <div class="reward-card__side">
          <span class="reward-card__cost">${reward.cost}<small> 积分</small></span>
          ${ready
            ? `<button type="button" class="btn btn--primary btn--small" data-action="redeem" data-id="${esc(reward.id)}">兑换</button>`
            : `<span class="section-head__link">还差 ${reward.cost - have}</span>`}
        </div>
      </article>`;
  }

  function renderRewards() {
    const have = balance();
    const nextReward = state.rewards
      .filter(r => r.cost > have)
      .sort((a, b) => a.cost - b.cost)[0];
    const history = [...state.redemptions].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6);

    return `
      <section class="screen">
        ${topbar()}
        ${pageHead('REWARDS · 奖励', '奖励自己，<br>不需要理由。', '积分不是 KPI，是坚持的回声。')}
        <section class="points-hero">
          <p class="points-hero__label">我的小满积分</p>
          <p class="points-hero__number">${have}<small>POINTS</small></p>
          <p class="points-hero__hint">${nextReward
            ? `再攒 <b>${nextReward.cost - have}</b> 分，就能兑换「${esc(nextReward.title)}」。`
            : '每一个心愿，现在都可以兑换了。挑一个，认真享受。'}</p>
          <div class="points-hero__foot">
            <span>${icon('spark', 12)} 累计获得 ${totalEarned()} 分</span>
            <span>已兑换 ${state.redemptions.length} 次</span>
          </div>
        </section>

        <div class="section">
          ${sectionHead('我的心愿', `<button type="button" class="btn btn--quiet" data-action="add-reward">${icon('plus', 13)} 添加</button>`)}
          <div class="rewards-list">
            ${state.rewards.map(rewardCard).join('') || `
              <div class="empty">
                <div class="empty__art">${icon('gift', 27)}</div>
                <h3 class="empty__title">还没有心愿</h3>
                <p class="empty__text">写下一个真正会让你开心的奖励。</p>
              </div>`}
          </div>
        </div>

        ${history.length ? `
          <div class="section">
            ${sectionHead('兑换记录')}
            <div class="soft-card" style="padding:5px 13px">
              <div class="redeem-history">
                ${history.map(r => `
                  <div class="redeem-row">
                    <span>${esc(r.title)}</span>
                    <span class="redeem-row__date">${shortDate(r.date)}</span>
                    <span class="redeem-row__cost">−${r.cost}</span>
                  </div>`).join('')}
              </div>
            </div>
          </div>` : ''}

        <p class="footer-note">积分是给自己的掌声，不是另一张成绩单。<br>兑换后，记得真的去享受它。</p>
      </section>`;
  }

  /* ---------- Plan ---------- */
  function planChip(planArg) {
    const status = getPlanStatus(planArg);
    const active = plan().id === planArg.id;
    return `
      <button type="button" class="plan-chip${active ? ' is-active' : ''}" data-action="focus-plan" data-plan-id="${planArg.id}" aria-pressed="${active}">
        <span class="plan-chip__dot is-${status}" aria-hidden="true"></span>
        <span class="plan-chip__name">${esc(planArg.title)}</span>
      </button>`;
  }

  function renderPlan() {
    const p = plan();
    const info = getPlanDayInfo(p);
    const status = getPlanStatus(p);
    const full = countPlanFullDays(p.id);
    const streak = computeStreak(p.id);
    const ratio = clamp(full / info.duration, 0, 1);
    const next = nextMilestone(p, streak);
    const planPoints = sum(planEntries(p.id), e => e.pointsEarned || 0);
    const statusLabel = status === 'ended' ? '本期已结束' : status === 'draft' ? '待确认' : `进行中 · 第 ${info.dayNo} 天`;
    return `
      <section class="screen">
        ${topbar()}
        ${pageHead('MY PLANS · 计划', '我的计划。', '多份计划可以同时进行，点上方切换查看。')}
        <div class="plan-switcher" role="group" aria-label="切换计划">
          ${state.plans.map(planChip).join('')}
          <button type="button" class="plan-chip plan-chip--add" data-action="new-plan">${icon('plus', 12)} 新建</button>
        </div>

        <section class="plan-hero">
          <div class="plan-hero__top">
            <span class="plan-hero__theme">${esc(p.theme || '日常')} · ${info.duration} DAYS</span>
            <span class="status-chip${status === 'ended' ? ' is-ended' : ''}">${statusLabel}</span>
          </div>
          <h2 class="plan-hero__title">${esc(p.title)}</h2>
          <p class="plan-hero__tagline">${esc(p.tagline)}</p>
          <div class="plan-hero__nums">
            <div class="plan-num"><b>${full}<small style="font-size:11px;color:var(--muted)"> / ${info.duration}</small></b><span>已打卡</span></div>
            <div class="plan-num"><b>${streak}<small style="font-size:11px;color:var(--muted)"> 天</small></b><span>当前连续</span></div>
            <div class="plan-num"><b>${planPoints}<small style="font-size:11px;color:var(--muted)"> 分</small></b><span>本期积分</span></div>
          </div>
          <div class="plan-hero__bar" aria-label="计划进度 ${full} / ${info.duration}"><i style="width:${(ratio * 100).toFixed(1)}%"></i></div>
          <p class="plan-hero__tagline" style="margin-top:8px">${shortDate(p.startDate)} — ${shortDate(info.endDate)} · ${status === 'ended' ? '已结束' : '按自己的速度来'}</p>
        </section>

        <div class="section">
          ${sectionHead('每天的提醒', `<span class="section-head__link">一次打卡 +25 分</span>`)}
          <div class="soft-card rule-list">
            ${p.goals.map(g => `
              <div class="rule-row">
                <span class="rule-row__icon">${icon(g.icon || 'leaf', 16)}</span>
                <div><div class="rule-row__title">${esc(g.title)}</div>${g.detail ? `<div class="rule-row__desc">${esc(g.detail)}</div>` : ''}</div>
              </div>`).join('')}
          </div>
        </div>

        <div class="section">
          ${sectionHead('阶段奖励', `<span class="section-head__link">连续达成</span>`)}
          <div class="timeline">
            ${activeMilestones(p).map(m => {
              const done = isMilestoneDone(m.day, p);
              const current = !done && next && next.day === m.day;
              return `
                <div class="timeline-item${done ? ' is-done' : ''}${current ? ' is-current' : ''}">
                  <span class="timeline-item__dot">${icon(done ? 'check' : m.icon || 'spark', 15, 2)}</span>
                  <div>
                    <div class="timeline-item__title"><small>${m.day} 天</small>${esc(m.title)}</div>
                    <div class="timeline-item__desc">${esc(m.desc)}</div>
                  </div>
                  <span class="timeline-item__bonus${done ? ' is-done' : ''}">${done ? '已点亮' : `+${m.bonus}`}</span>
                </div>`;
            }).join('')}
          </div>
        </div>

        <div class="section">
          ${sectionHead('积分怎么来')}
          <div class="soft-card info-card">
            <div class="info-row">${icon('check', 14)}<span>每个计划每天打卡一次 <b>+25 分</b>，积分在所有计划间共用。</span></div>
            <div class="info-row">${icon('spark', 14)}<span>每个计划连续第 ${activeMilestones(p).map(m => m.day).join(' / ')} 天，会收到阶段庆祝和额外积分。</span></div>
            <div class="info-row">${icon('gift', 14)}<span>积分可以兑换心愿，兑换不会影响任何计划的记录。</span></div>
          </div>
        </div>

        <div class="plan-actions">
          <button type="button" class="btn btn--primary" data-action="edit-plan">${icon('edit', 15)} 调整计划</button>
          <button type="button" class="btn btn--ghost" data-action="go" data-screen="rewards">${icon('gift', 15)} 我的奖励</button>
        </div>
        ${status === 'active' ? `<button type="button" class="btn btn--quiet btn--block" style="margin-top:6px" data-action="end-plan" data-plan-id="${p.id}">结束这一期</button>` : ''}
        ${status === 'ended' ? `<button type="button" class="btn btn--dark btn--block" style="margin-top:8px" data-action="rotate-plan" data-plan-id="${p.id}">${icon('refresh', 15)} 再来一期</button>` : ''}

        <div class="health-card">
          <div class="health-card__title">${icon('shield', 13)} 温和提醒</div>
          <p>这是一份日常记录计划，不替代营养或医疗建议。不要长期低于基础代谢，也不要因为一次破例而惩罚自己。如有慢性病、孕期或进食障碍史，请先咨询专业人士。</p>
        </div>
        <p class="footer-note">${state.plans.length} 份计划 · 记录只保存在这台设备的浏览器里。<br>清除浏览器数据会一并清空，请偶尔回来看望它们。 · 小满 v1.3</p>
      </section>`;
  }

  /* ---------- Onboarding ---------- */
  function renderOnboarding() {
    const p = plan();
    return `
      <section class="onboarding">
        <div class="onboarding__top">
          <a class="brand" href="#today" aria-label="小满">
            <span class="brand__mark">${icon('leaf', 18, 1.8)}</span>
            <span class="brand__name">小满</span>
          </a>
          <span class="draft-label">${icon('edit', 10)} 计划初稿 · 可修改</span>
        </div>

        <p class="onboarding__kicker">HELLO, DAY ONE</p>
        <h1 class="onboarding__title">先照顾好，<br><em>今天的自己</em>。</h1>
        <p class="onboarding__intro">根据你想调整的饮食习惯，我拟了一份 ${p.duration} 天计划。每天只需打一次卡，不逐项考核；把注意力放回每一餐就好。之后还可以添加早睡、阅读、运动等计划，同时进行。</p>

        <article class="proposal">
          <header class="proposal__head">
            <div class="proposal__meta"><span>PLAN 01 · ${esc(p.theme || '饮食')}</span><span>${p.duration} DAYS</span></div>
            <h2 class="proposal__title">${esc(p.title)}</h2>
            <p class="proposal__tagline">${esc(p.tagline)}</p>
          </header>
          <div class="proposal__body">
            <div class="proposal__label"><span>每天做到</span><b>${p.goals.length} 件小事</b></div>
            ${p.goals.map(g => `
              <div class="proposal-goal">
                <span class="proposal-goal__icon">${icon(g.icon || 'leaf', 15)}</span>
                <div>
                  <div class="proposal-goal__title">${esc(g.title)}</div>
                  <div class="proposal-goal__detail">${esc(g.detail || '')}</div>
                </div>
              </div>`).join('')}
            <div class="proposal__label" style="margin-top:12px"><span>阶段奖励</span><b>连续达成</b></div>
            <div class="reward-line">${rewardLine()}</div>
          </div>
        </article>

        <div class="onboarding__features">
          <div class="feature">
            <span class="feature__icon">${icon('check', 15, 2)}</span>
            <span class="feature__title">每天打卡</span>
            <span class="feature__sub">点一次，就算完成</span>
          </div>
          <div class="feature">
            <span class="feature__icon">${icon('flame', 15)}</span>
            <span class="feature__title">连续激励</span>
            <span class="feature__sub">第 ${activeMilestones().map(m => m.day).join(' / ')} 天</span>
          </div>
          <div class="feature">
            <span class="feature__icon">${icon('gift', 15)}</span>
            <span class="feature__title">积分奖励</span>
            <span class="feature__sub">攒分兑换小心愿</span>
          </div>
        </div>

        <div class="health-note">
          ${icon('shield', 13)}
          <span>计划用于日常饮食记录，不替代医疗或营养建议。每餐热量上限可按自己的情况调整，不要长期低于基础代谢。</span>
        </div>

        <div class="cta-dock">
          <div class="cta-dock__row">
            <button type="button" class="btn btn--primary" data-action="start-plan">就用这份计划 ${icon('arrowRight', 15)}</button>
            <button type="button" class="btn btn--ghost" data-action="edit-plan">先调整</button>
          </div>
          <p class="cta-dock__note">确认后从今天开始，共 ${p.duration} 天 · 之后可继续添加其他计划<br><a href="#group" class="onboarding-group-link">先去看看小组 →</a></p>
        </div>
      </section>`;
  }

  function renderGroupScreen() {
    return `
      <section class="screen group-screen">
        ${topbar()}
        <div id="groupApp" class="group-app">
          <div class="group-loading">${icon('users', 24)}<span>正在准备小组…</span></div>
        </div>
      </section>`;
  }

  /* ---------- Tabbar / routing ---------- */
  function renderTabbar() {
    const tabs = [
      { id: 'today', label: '今日', icon: 'home' },
      { id: 'history', label: '日历', icon: 'calendar' },
      { id: 'group', label: '小组', icon: 'users' },
      { id: 'rewards', label: '奖励', icon: 'gift' },
      { id: 'plan', label: '计划', icon: 'list' }
    ];
    tabbar.innerHTML = tabs.map(tab => `
      <a class="tab${state.ui.screen === tab.id ? ' is-active' : ''}" href="#${tab.id}" ${state.ui.screen === tab.id ? 'aria-current="page"' : ''}>
        <span class="tab__icon">${icon(tab.icon, 18)}</span>
        <span class="tab__label">${tab.label}</span>
      </a>`).join('');
    tabbar.classList.toggle('is-hidden', isDraft());
  }

  function validScreen(value) {
    return ['today', 'history', 'group', 'rewards', 'plan'].includes(value) ? value : 'today';
  }

  function screenFromHash() {
    return validScreen((location.hash || '').replace('#', ''));
  }

  function render(options = {}) {
    if (isDraft() && state.ui.screen !== 'group') {
      appMain.innerHTML = renderOnboarding();
    } else {
      const screen = state.ui.screen;
      if (screen === 'history') appMain.innerHTML = renderHistory();
      else if (screen === 'group') appMain.innerHTML = renderGroupScreen();
      else if (screen === 'rewards') appMain.innerHTML = renderRewards();
      else if (screen === 'plan') appMain.innerHTML = renderPlan();
      else appMain.innerHTML = renderToday();
    }
    renderTabbar();
    if (state.ui.screen === 'group') {
      const mount = document.getElementById('groupApp');
      if (mount && window.XiaomanGroup) window.XiaomanGroup.mount(mount);
    }
    if (options.scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function go(screen) {
    const next = validScreen(screen);
    state.ui.screen = next;
    if (location.hash === `#${next}`) {
      render({ scrollTop: true });
    } else {
      location.hash = next;
    }
  }

  function handleHashChange() {
    const next = screenFromHash();
    if (isDraft()) {
      if (next === 'group') {
        state.ui.screen = 'group';
        render({ scrollTop: true });
      } else if (state.ui.screen === 'group') {
        state.ui.screen = 'today';
        render({ scrollTop: true });
      }
      return;
    }
    state.ui.screen = next;
    render({ scrollTop: true });
  }

  /* ---------- Toast ---------- */
  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove('is-show');
  }

  function toast(message, duration = 2400) {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), duration);
  }

  /* ---------- Sheets ---------- */
  function openSheet(content) {
    hideToast();
    lastFocused = document.activeElement;
    sheetRoot.innerHTML = `
      <div class="sheet-backdrop" data-sheet-backdrop>
        <section class="sheet" role="dialog" aria-modal="true" aria-label="操作面板" tabindex="-1">
          <div class="sheet__grip" aria-hidden="true"></div>
          ${content}
        </section>
      </div>`;
    document.body.classList.add('sheet-open');
    requestAnimationFrame(() => {
      const sheet = $('#sheetRoot .sheet');
      if (sheet) sheet.focus({ preventScroll: true });
    });
  }

  function closeSheet({ restoreFocus = true } = {}) {
    sheetRoot.innerHTML = '';
    if (!celebrationRoot.innerHTML) document.body.classList.remove('sheet-open');
    planEditor = null;
    rewardDraft = null;
    newPlanDraft = null;
    if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus({ preventScroll: true }); } catch (_) { /* noop */ }
    }
  }

  function sheetHead(kicker, title, sub = '') {
    return `
      <div class="sheet__head">
        <div>
          <p class="eyebrow">${esc(kicker)}</p>
          <h2 class="sheet__title">${esc(title)}</h2>
          ${sub ? `<p class="sheet__sub">${esc(sub)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn" data-close aria-label="关闭">${icon('close', 16)}</button>
      </div>`;
  }

  function openUndoSheet(planId) {
    const p = getPlan(planId);
    const entry = getEntry(p.id);
    if (!entry) { toast('今天还没有这个计划的打卡。'); return; }
    openSheet(`
      <div class="confirm-center">
        <div class="confirm-illustration" style="color:var(--coral);background:var(--coral-soft)">${icon('refresh', 24)}</div>
        <h2 class="sheet__title">撤回「${esc(p.title)}」？</h2>
        <p class="sheet__sub" style="margin:7px auto 0">这个计划今天获得的 ${entry.pointsEarned} 积分和阶段奖励会一起撤回。其他计划的打卡和共享记录不受影响。</p>
      </div>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>先不改</button>
        <button type="button" class="btn btn--coral" data-action="confirm-undo" data-plan-id="${p.id}">撤回这次打卡</button>
      </div>`);
  }

  function openDayDetail(date) {
    const items = state.plans
      .map(p => ({ plan: p, entry: getEntry(p.id, date) }))
      .filter(item => item.entry);
    if (!items.length) return;
    const journal = state.journals[date] || {};
    const mood = moodOf(journal.mood || items[0].entry.mood);
    const points = sum(items, item => item.entry.pointsEarned || 0);
    const note = journal.note || items[0].entry.note || '';
    const photo = journal.photo || items[0].entry.photo || '';
    openSheet(`
      <div class="sheet__head" style="margin-bottom:12px">
        <div>
          <div class="day-detail__date">${dateFullCN(date)} · ${weekdayCN(date)}</div>
          <h2 class="day-detail__title">${items.length > 1 ? `${items.length} 个计划已打卡` : '已打卡'}</h2>
          ${mood ? `<span class="day-detail__mood">${mood.emoji} ${mood.label}</span>` : ''}
        </div>
        <button type="button" class="icon-btn" data-close aria-label="关闭">${icon('close', 16)}</button>
      </div>
      <div class="day-detail__plans">
        ${items.map(({ plan: p, entry }) => `
          <div class="day-detail__plan">
            <span class="day-detail__plan-icon">${icon(p.icon || 'leaf', 15)}</span>
            <div class="day-detail__plan-body">
              <b>${esc(p.title)}</b>
              <span>第 ${getPlanDayInfo(p, date).dayNo} 天 · ${entry.completed ? '已完成' : '部分记录'}</span>
            </div>
            <span class="day-detail__plan-points">+${entry.pointsEarned || 0}</span>
          </div>`).join('')}
      </div>
      ${photo ? `<div class="day-detail__photo"><img src="${photo}" alt="${dateCN(date)}的照片"></div>` : ''}
      <div class="day-detail__note${note ? '' : ' is-empty'}">${note ? esc(note) : '这天没有留下文字。'}</div>
      <div class="day-detail__foot">
        <span>${items.length > 1 ? `${items.length} 个计划，同一天完成` : '这一天完成了打卡'}</span>
        <b>+${points} 积分</b>
      </div>
      <div class="sheet__actions" style="margin-top:14px">
        <button type="button" class="btn btn--ghost" data-close>收好这一天</button>
      </div>`);
  }

  /* ---------- Plan editor ---------- */
  function openPlanEditor() {
    planEditor = {
      title: plan().title,
      duration: Number(plan().duration) || 14,
      goals: plan().goals.map(g => ({ ...g }))
    };
    renderPlanEditor();
  }

  function renderPlanEditor() {
    const editingActive = plan().status !== 'draft';
    const editingEnded = getPlanStatus(plan()) === 'ended';
    openSheet(`
      ${sheetHead('EDIT PLAN · 调整', '把计划改成你的。', editingEnded ? '本期已经结束，修改规则不会改变已有记录；如需新周期请使用「再来一期」。' : editingActive ? '今天尚未打卡时，新规则会用于今天；已保存的记录不会改变。' : '确认之前，怎么改都可以。')}
      <div class="form-field">
        <label class="form-label" for="planTitle">计划名称</label>
        <input class="input" id="planTitle" data-editor-field="title" maxlength="18" value="${esc(planEditor.title)}" placeholder="给这段日子起个名字">
      </div>
      ${editingActive ? `
        <div class="form-field">
          <span class="form-label">计划周期</span>
          <div class="soft-card" style="padding:11px 13px;font-size:11px;color:var(--ink-soft)">${planEditor.duration} 天 · 从 ${dateCN(plan().startDate)} 开始，${editingEnded ? '本期已结束；新周期请使用「再来一期」' : '修改周期请在本期结束后重新开始'}。</div>
        </div>` : `
        <div class="form-field">
          <span class="form-label">计划周期</span>
          <div class="segmented" role="group" aria-label="计划周期">
            ${[7, 14, 21].map(d => `<button type="button" class="${Number(planEditor.duration) === d ? 'is-active' : ''}" data-action="set-duration" data-days="${d}">${d} 天</button>`).join('')}
          </div>
        </div>`}
      <div class="form-field">
        <span class="form-label">每天的小事</span>
        <div class="editor-rules">
          ${planEditor.goals.map((g, index) => {
            const isCalorie = g.id === 'portion' || g.limit != null;
            return `
              <div class="editor-rule">
                <div class="editor-rule__top">
                  <span class="editor-rule__num">${index + 1}</span>
                  <span style="font-size:9px;color:var(--muted);letter-spacing:.06em">${isCalorie ? '热量规则' : '自定义规则'}</span>
                  ${planEditor.goals.length > 1 ? `<button type="button" class="editor-rule__remove" data-action="remove-rule" data-index="${index}" aria-label="删除这条规则">${icon('trash', 14)}</button>` : ''}
                </div>
                <div class="editor-rule__row">
                  ${isCalorie ? `
                    <div class="unit-input">
                      <input class="input" type="number" min="200" max="3000" step="50" inputmode="numeric" data-goal-index="${index}" data-goal-field="limit" value="${Number(g.limit) || plan().mealLimit || 600}" aria-label="每餐热量上限">
                      <span>千卡 / 餐</span>
                    </div>
                    <input class="input" data-goal-index="${index}" data-goal-field="detail" value="${esc(g.detail || '')}" placeholder="给自己的一句提醒" maxlength="30" aria-label="规则说明">
                  ` : `
                    <input class="input" data-goal-index="${index}" data-goal-field="title" value="${esc(g.title)}" maxlength="16" placeholder="一件小事" aria-label="规则名称">
                    <input class="input" data-goal-index="${index}" data-goal-field="detail" value="${esc(g.detail || '')}" maxlength="30" placeholder="给自己的一句提醒" aria-label="规则说明">
                  `}
                </div>
              </div>`;
          }).join('')}
        </div>
        ${planEditor.goals.length < 5 ? `<button type="button" class="add-rule" data-action="add-rule">${icon('plus', 13)} 再加一条小事</button>` : ''}
      </div>
      <p class="form-help">每天打卡一次得 25 分，连续阶段还有额外奖励。已打卡的过去不会被改写。</p>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>取消</button>
        <button type="button" class="btn btn--primary" data-action="save-plan">保存修改</button>
      </div>`);
  }

  function collectPlanEditorSave() {
    if (!planEditor) return false;
    const title = String(planEditor.title || '').trim();
    if (!title) { toast('给计划起个名字吧。'); return false; }
    if (!planEditor.goals.length) { toast('至少保留一条每日规则。'); return false; }
    const goals = [];
    for (const g of planEditor.goals) {
      const isCalorie = g.id === 'portion' || g.limit != null;
      const limit = Number(g.limit);
      if (isCalorie && (!Number.isFinite(limit) || limit < 200 || limit > 3000)) {
        toast('每餐热量上限请在 200–3000 千卡之间。');
        return false;
      }
      const goalTitle = isCalorie ? `每餐不超过 ${Math.round(limit)} 千卡` : String(g.title || '').trim();
      if (!goalTitle) { toast('每条规则都需要一个名字。'); return false; }
      goals.push({
        id: g.id || uid('goal'),
        icon: g.icon || 'leaf',
        title: goalTitle,
        detail: String(g.detail || '').trim(),
        points: DEFAULT_GOAL_POINTS,
        ...(isCalorie ? { limit: Math.round(limit) } : {})
      });
    }
    plan().title = title;
    plan().duration = Number(planEditor.duration) || plan().duration;
    plan().goals = goals;
    const calorie = goals.find(g => g.limit != null);
    if (calorie) plan().mealLimit = calorie.limit;
    plan().updatedAt = new Date().toISOString();
    saveState();
    closeSheet();
    render();
    toast(isDraft() ? '计划已经改好，确认后就能开始。' : '计划已更新。');
    return true;
  }

  /* ---------- Reward editor / redeem ---------- */
  function openRewardEditor() {
    rewardDraft = { title: '', desc: '', cost: 60, icon: 'gift' };
    renderRewardEditor();
  }

  function renderRewardEditor() {
    openSheet(`
      ${sheetHead('A SMALL WISH · 心愿', '写一个小心愿。', '不用很贵，也不用很合理。只要想到它，会真的开心。')}
      <div class="form-field">
        <label class="form-label" for="rewardTitle">想要什么</label>
        <input class="input" id="rewardTitle" data-reward-field="title" maxlength="20" value="${esc(rewardDraft.title)}" placeholder="比如：买一束洋甘菊">
      </div>
      <div class="form-field">
        <label class="form-label" for="rewardDesc">给自己的一句话（选填）</label>
        <input class="input" id="rewardDesc" data-reward-field="desc" maxlength="30" value="${esc(rewardDraft.desc)}" placeholder="兑换时，想对自己说什么">
      </div>
      <div class="form-field">
        <label class="form-label" for="rewardCost">需要多少积分</label>
        <div class="unit-input">
          <input class="input" id="rewardCost" type="number" min="10" max="999" step="10" inputmode="numeric" data-reward-field="cost" value="${rewardDraft.cost}">
          <span>积分</span>
        </div>
        <p class="form-help">每天打卡一次约得 25 分，连续阶段还有额外奖励。</p>
      </div>
      <div class="form-field">
        <span class="form-label">给它一个图标</span>
        <div class="choice-row">
          ${REWARD_ICON_KEYS.map(k => `<button type="button" class="choice${rewardDraft.icon === k ? ' is-selected' : ''}" data-action="pick-icon" data-icon="${k}" aria-label="${REWARD_ICON_LABELS[k]}" aria-pressed="${rewardDraft.icon === k}">${icon(k, 17)}</button>`).join('')}
        </div>
      </div>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>取消</button>
        <button type="button" class="btn btn--primary" data-action="save-reward">放进心愿单</button>
      </div>`);
  }

  function saveReward() {
    if (!rewardDraft) return;
    const title = String(rewardDraft.title || '').trim();
    const cost = Number(rewardDraft.cost);
    if (!title) { toast('先写下想要什么。'); return; }
    if (!Number.isFinite(cost) || cost < 10 || cost > 999) { toast('积分请在 10–999 之间。'); return; }
    state.rewards.push({
      id: uid('custom'),
      title,
      desc: String(rewardDraft.desc || '').trim(),
      cost: Math.round(cost),
      icon: rewardDraft.icon || 'gift'
    });
    saveState();
    closeSheet();
    render();
    toast('心愿已放进清单。');
  }

  function openRedeem(id) {
    const reward = state.rewards.find(r => r.id === id);
    if (!reward) return;
    const have = balance();
    if (have < reward.cost) {
      toast(`还差 ${reward.cost - have} 积分，再攒一攒。`);
      return;
    }
    openSheet(`
      <div class="confirm-center">
        <div class="confirm-illustration" style="color:#a5792c;background:var(--amber-soft)">${icon(reward.icon || 'gift', 25)}</div>
        <h2 class="sheet__title">兑换「${esc(reward.title)}」？</h2>
        <p class="sheet__sub" style="margin:7px auto 0">会花掉 ${reward.cost} 积分，兑换后记得真的去享受它。这不是浪费，是兑现给自己的承诺。</p>
      </div>
      <div class="soft-card" style="display:flex;align-items:center;justify-content:space-between;padding:14px;margin-top:17px">
        <span style="font-size:10px;color:var(--muted)">兑换后余额</span>
        <strong style="font-family:var(--serif);font-size:22px;color:var(--forest)">${have - reward.cost} <small style="font-family:var(--sans);font-size:9px;color:var(--muted)">积分</small></strong>
      </div>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>再想想</button>
        <button type="button" class="btn btn--primary" data-action="confirm-redeem" data-id="${esc(reward.id)}">确定兑换</button>
      </div>`);
  }

  function redeemReward(id) {
    const reward = state.rewards.find(r => r.id === id);
    if (!reward) return;
    if (balance() < reward.cost) { toast('积分还不够。'); return; }
    const date = todayKey();
    state.ledger.push({
      id: uid('redeem'),
      date,
      sourceDate: date,
      type: 'redeem',
      delta: -reward.cost,
      label: `兑换 · ${reward.title}`,
      createdAt: new Date().toISOString()
    });
    state.redemptions.push({
      id: uid('redemption'),
      rewardId: reward.id,
      title: reward.title,
      cost: reward.cost,
      date,
      createdAt: new Date().toISOString()
    });
    saveState();
    closeSheet();
    render();
    toast(`兑换成功。记得去享受「${reward.title}」。`, 3200);
  }

  /* ---------- Check-in ---------- */
  function doCheckIn(planId) {
    const p = getPlan(planId);
    const date = todayKey();
    if (getEntry(p.id, date)) { toast(`今天已经为「${p.title}」打过卡了。`); return; }
    const goals = makeEntrySnapshot(p.goals);
    const journal = getJournal(date);
    const results = Object.fromEntries(goals.map(g => [g.id, true]));
    const dailyPoints = possibleDailyPoints();
    const info = getPlanDayInfo(p, date);
    let bonus = 0;
    let milestone = null;

    const entry = {
      date,
      planId: p.id,
      snapshot: goals,
      results,
      completed: true,
      mood: journal.mood || '',
      note: String(journal.note || '').slice(0, MAX_NOTE),
      photo: journal.photo || '',
      dailyPoints,
      bonusPoints: 0,
      pointsEarned: dailyPoints,
      createdAt: new Date().toISOString(),
      checkedAt: new Date().toISOString()
    };

    const streakAfter = computeStreakAfter(p, entry);
    const candidate = activeMilestones(p).find(m => m.day === streakAfter && !isMilestoneDone(m.day, p));
    if (candidate) {
      milestone = candidate;
      bonus = Number(candidate.bonus) || 0;
      p.celebrated.push({ day: candidate.day, date });
    }

    entry.bonusPoints = bonus;
    entry.pointsEarned = dailyPoints + bonus;
    getPlanEntries(p.id)[date] = entry;

    state.ledger.push({
      id: uid('daily'),
      planId: p.id,
      date,
      sourceDate: date,
      type: 'daily',
      delta: dailyPoints,
      label: `完成 ${p.title} 第 ${info.dayNo} 天`,
      createdAt: new Date().toISOString()
    });
    if (bonus > 0) {
      state.ledger.push({
        id: uid('milestone'),
        planId: p.id,
        date,
        sourceDate: date,
        type: 'milestone',
        delta: bonus,
        label: `阶段奖励 · ${p.title}`,
        createdAt: new Date().toISOString()
      });
    }

    if (state.ui.screen === 'history') {
      state.ui.calYear = new Date().getFullYear();
      state.ui.calMonth = new Date().getMonth();
    }
    saveState();
    render();
    setTimeout(() => showCelebration({ plan: p, entry, milestone, streak: computeStreak(p.id), info }), 140);
  }

  function computeStreakAfter(planArg, entry) {
    const entries = getPlanEntries(planArg.id);
    let cursor = entry.date;
    let count = 0;
    const virtual = { ...entries, [entry.date]: entry };
    if (!virtual[cursor] || !virtual[cursor].completed) cursor = addDays(cursor, -1);
    while (virtual[cursor] && virtual[cursor].completed && dayNumber(cursor) >= dayNumber(planArg.startDate)) {
      count += 1;
      cursor = addDays(cursor, -1);
      if (count > 3660) break;
    }
    return count;
  }

  function undoCheckIn(planId) {
    const p = getPlan(planId);
    const date = todayKey();
    const entry = getEntry(p.id, date);
    if (!entry) { toast('今天还没有这个计划的打卡。'); return; }
    const earnedToday = sum(state.ledger.filter(t => t.planId === p.id && t.sourceDate === date && t.delta > 0), t => t.delta);
    if (balance() - earnedToday < 0) {
      toast('今天获得的积分已经用于兑换，暂时不能撤回。');
      return;
    }
    state.ledger = state.ledger.filter(t => !(t.planId === p.id && t.sourceDate === date && t.delta > 0));
    p.celebrated = p.celebrated.filter(c => c.date !== date);
    delete getPlanEntries(p.id)[date];
    saveState();
    closeSheet();
    render();
    toast(`已撤回「${p.title}」今天的打卡。`);
  }

  /* ---------- Celebration ---------- */
  function showCelebration({ plan: planArg, entry, milestone, streak, info }) {
    hideToast();
    const day = String(info.dayNo).padStart(2, '0');
    const copy = milestone
      ? ({
        1: ['第一步，<br>已经发生。', '不用等到完美才开始。今天这一次打卡，就是很好的开始。'],
        3: ['节奏，<br>找到了。', '连续三天。身体开始记住这种轻盈的感觉，继续按自己的速度来。'],
        7: ['一周，<br>有迹可循。', '七天不是奇迹，是你每天认真选择的结果。'],
        14: ['十四天，<br>小满达成。', '这一期走完了。不是结束，是你已经拥有了新的节奏。'],
        21: ['三周，<br>成了习惯。', '二十一天。它不再需要被坚持，已经慢慢长进日常里。']
      }[milestone.day] || ['今天，<br>刚刚好。', '把今天认真过完，就已经很了不起。'])
      : ['今天，<br>刚刚好。', '今天已经打卡。给今天一个轻轻的句号。'];

    celebrationRoot.innerHTML = `
      <div class="celebration" role="dialog" aria-modal="true" aria-labelledby="celebrationTitle">
        <div class="celebration__grain" aria-hidden="true"></div>
        <canvas id="confettiCanvas" aria-hidden="true"></canvas>
        <div class="celebration__inner" tabindex="-1">
          <div class="celebration__eyebrow">${icon('spark', 12)} ${esc(planArg.title)} · 今日达成</div>
          <div class="celebration__sun">
            <div class="celebration__day"><small>DAY</small><b>${day}</b></div>
          </div>
          <h2 class="celebration__title" id="celebrationTitle">${copy[0]}</h2>
          <p class="celebration__sub">${copy[1]}</p>
          <div class="celebration__rewards">
            <span class="celebration__chip">${icon('coin', 13)} +${entry.pointsEarned} 积分</span>
            <span class="celebration__chip">${icon('flame', 13)} 连续 ${streak} 天</span>
          </div>
          ${milestone ? `
            <div class="celebration__milestone">
              <small>STAGE REWARD · 阶段奖励</small>
              <b>${esc(milestone.title)} · 连续 ${milestone.day} 天</b>
              <span>${esc(milestone.desc)}，额外 +${milestone.bonus} 积分已存入。</span>
            </div>` : ''}
          <div class="celebration__cta">
            <button type="button" class="btn btn--primary" data-action="close-celebration">收下这份鼓励</button>
          </div>
          <p class="celebration__note">打卡和积分已经保存 · 下一步，去奖励页看看</p>
        </div>
      </div>`;
    document.body.classList.add('sheet-open');
    requestAnimationFrame(() => {
      const panel = $('#celebrationRoot .celebration__inner');
      if (panel) panel.focus({ preventScroll: true });
      launchConfetti();
    });
  }

  function closeCelebration() {
    celebrationRoot.innerHTML = '';
    if (!sheetRoot.innerHTML) document.body.classList.remove('sheet-open');
    if (confettiFrame) cancelAnimationFrame(confettiFrame);
    confettiFrame = null;
  }

  function launchConfetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = $('#confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    const colors = ['#285345', '#d5a344', '#d86c4b', '#b9cfb8', '#e8d3a5', '#f7f1e5'];
    const particles = Array.from({ length: 76 }, () => ({
      x: width * (0.2 + Math.random() * 0.6),
      y: height * (0.12 + Math.random() * 0.18),
      vx: (Math.random() - 0.5) * 5.5,
      vy: -2 - Math.random() * 4.5,
      size: 4 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.2,
      gravity: 0.12 + Math.random() * 0.08,
      life: 1
    }));
    const startedAt = performance.now();
    function frame(now) {
      const elapsed = now - startedAt;
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.995;
        p.rotation += p.spin;
        p.life = Math.max(0, 1 - elapsed / 3300);
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, Math.max(2, p.size / 2));
        ctx.restore();
      });
      if (elapsed < 3400) confettiFrame = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, width, height);
    }
    confettiFrame = requestAnimationFrame(frame);
  }

  /* ---------- Event handlers ---------- */
  function bindGlobalEvents() {
    window.addEventListener('hashchange', handleHashChange);

    document.addEventListener('click', event => {
      const closeButton = event.target.closest('[data-close]');
      if (closeButton) {
        event.preventDefault();
        closeSheet();
        return;
      }
      if (event.target.matches('[data-sheet-backdrop]')) {
        closeSheet();
        return;
      }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      switch (action) {
        case 'go': {
          event.preventDefault();
          go(actionEl.dataset.screen);
          break;
        }
        case 'checkin':
          doCheckIn(actionEl.dataset.planId);
          break;
        case 'undo-checkin':
          openUndoSheet(actionEl.dataset.planId);
          break;
        case 'confirm-undo':
          undoCheckIn(actionEl.dataset.planId);
          break;
        case 'mood': {
          const mood = actionEl.dataset.mood;
          const journal = getJournal();
          journal.mood = journal.mood === mood ? '' : mood;
          $$('.mood', actionEl.parentElement).forEach(btn => {
            const on = btn.dataset.mood === journal.mood;
            btn.classList.toggle('is-selected', on);
            btn.setAttribute('aria-pressed', String(on));
          });
          saveSoon();
          break;
        }
        case 'remove-photo': {
          getJournal().photo = '';
          saveState();
          render();
          toast('照片已移除。');
          break;
        }
        case 'open-day':
          openDayDetail(actionEl.dataset.date);
          break;
        case 'month-prev': {
          state.ui.calMonth -= 1;
          if (state.ui.calMonth < 0) { state.ui.calMonth = 11; state.ui.calYear -= 1; }
          render();
          break;
        }
        case 'month-next': {
          if (state.ui.calYear === new Date().getFullYear() && state.ui.calMonth === new Date().getMonth()) break;
          state.ui.calMonth += 1;
          if (state.ui.calMonth > 11) { state.ui.calMonth = 0; state.ui.calYear += 1; }
          render();
          break;
        }
        case 'current-month':
          state.ui.calYear = new Date().getFullYear();
          state.ui.calMonth = new Date().getMonth();
          render();
          break;
        case 'redeem':
          openRedeem(actionEl.dataset.id);
          break;
        case 'confirm-redeem':
          redeemReward(actionEl.dataset.id);
          break;
        case 'add-reward':
          openRewardEditor();
          break;
        case 'pick-icon':
          if (!rewardDraft) break;
          rewardDraft.icon = actionEl.dataset.icon;
          $$('.choice', actionEl.parentElement).forEach(btn => {
            const on = btn.dataset.icon === rewardDraft.icon;
            btn.classList.toggle('is-selected', on);
            btn.setAttribute('aria-pressed', String(on));
          });
          break;
        case 'save-reward':
          saveReward();
          break;
        case 'edit-plan':
          openPlanEditor();
          break;
        case 'focus-plan':
          state.ui.planFocusId = actionEl.dataset.planId;
          state.ui.screen = 'plan';
          if (location.hash === '#plan') render({ scrollTop: true });
          else location.hash = 'plan';
          break;
        case 'calendar-filter':
          state.ui.calPlanFilter = actionEl.dataset.filter || 'all';
          render();
          break;
        case 'new-plan':
          openNewPlanSheet();
          break;
        case 'pick-template':
          if (!newPlanDraft) break;
          newPlanDraft.template = actionEl.dataset.template;
          newPlanDraft.title = PLAN_TEMPLATES[newPlanDraft.template]?.title || '我的一段计划';
          renderNewPlanSheet();
          break;
        case 'set-new-duration':
          if (!newPlanDraft) break;
          newPlanDraft.duration = Number(actionEl.dataset.days) || 14;
          renderNewPlanSheet();
          break;
        case 'save-new-plan':
          saveNewPlan();
          break;
        case 'end-plan':
          openEndPlanSheet(actionEl.dataset.planId);
          break;
        case 'confirm-end':
          endPlan(actionEl.dataset.planId);
          break;
        case 'set-duration':
          if (!planEditor) break;
          planEditor.duration = Number(actionEl.dataset.days) || 14;
          renderPlanEditor();
          break;
        case 'add-rule':
          if (!planEditor) break;
          if (planEditor.goals.length >= 5) { toast('最多 5 条小规则，够用了。'); break; }
          planEditor.goals.push({
            id: uid('goal'),
            icon: GOAL_ICON_KEYS[planEditor.goals.length % GOAL_ICON_KEYS.length],
            title: '',
            detail: '',
            points: DEFAULT_GOAL_POINTS
          });
          renderPlanEditor();
          break;
        case 'remove-rule':
          if (!planEditor) break;
          planEditor.goals.splice(Number(actionEl.dataset.index), 1);
          renderPlanEditor();
          break;
        case 'save-plan':
          collectPlanEditorSave();
          break;
        case 'start-plan': {
          if (!isDraft()) break;
          const initial = plan();
          initial.status = 'active';
          initial.startDate = todayKey();
          initial.celebrated = [];
          initial.updatedAt = new Date().toISOString();
          state.ui.planFocusId = initial.id;
          saveState();
          state.ui.screen = 'today';
          try { history.replaceState(null, '', '#today'); } catch (_) { location.hash = 'today'; }
          render({ scrollTop: true });
          toast('计划开始。今天，就是第 1 天。', 2800);
          break;
        }
        case 'rotate-plan':
          openRotatePlanSheet(actionEl.dataset.planId);
          break;
        case 'confirm-rotate':
          rotatePlan(actionEl.dataset.planId);
          break;
        case 'close-celebration':
          closeCelebration();
          break;
        default:
          break;
      }
    });

    document.addEventListener('input', event => {
      const target = event.target;
      if (target.matches('[data-note-input]')) {
        const value = target.value.slice(0, MAX_NOTE);
        getJournal().note = value;
        const count = $('#noteCount');
        if (count) count.textContent = `${value.length}/${MAX_NOTE}`;
        saveSoon();
        return;
      }

      if (target.matches('[data-editor-field]') && planEditor) {
        planEditor[target.dataset.editorField] = target.value;
        return;
      }
      if (target.matches('[data-goal-field]') && planEditor) {
        const index = Number(target.dataset.goalIndex);
        const goal = planEditor.goals[index];
        if (!goal) return;
        if (target.dataset.goalField === 'limit') {
          goal.limit = target.value;
          goal.id = goal.id === 'portion' ? 'portion' : goal.id;
        } else {
          goal[target.dataset.goalField] = target.value;
        }
        return;
      }
      if (target.matches('[data-new-field]') && newPlanDraft) {
        newPlanDraft[target.dataset.newField] = target.value;
        return;
      }
      if (target.matches('[data-reward-field]') && rewardDraft) {
        rewardDraft[target.dataset.rewardField] = target.value;
      }
    });

    document.addEventListener('change', event => {
      if (event.target.matches('[data-photo-input]')) {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (file) handlePhoto(file);
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        if (celebrationRoot.innerHTML) { closeCelebration(); return; }
        if (sheetRoot.innerHTML) { closeSheet(); return; }
      }
      if (event.key === 'Tab' && sheetRoot.innerHTML) {
        const focusable = $$('button, input, textarea, select, a[href]', sheetRoot)
          .filter(el => !el.disabled && el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveState();
    });
    window.addEventListener('beforeunload', saveState);
  }


  function openRotatePlanSheet(planId) {
    const p = getPlan(planId);
    openSheet(`
      <div class="confirm-center">
        <div class="confirm-illustration">${icon('refresh', 24)}</div>
        <h2 class="sheet__title">再来一期？</h2>
        <p class="sheet__sub" style="margin:7px auto 0">会新建一份「${esc(p.title)}」，从今天开始 ${p.duration} 天；原来这一期的记录、积分和奖励都会保留。</p>
      </div>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>先不了</button>
        <button type="button" class="btn btn--primary" data-action="confirm-rotate" data-plan-id="${p.id}">从今天开始</button>
      </div>`);
  }

  function rotatePlan(planId) {
    const old = getPlan(planId);
    const fresh = createPlanFromTemplate(old.template || 'custom', {
      status: 'active',
      startDate: todayKey(),
      duration: old.duration,
      title: old.title,
      theme: old.theme,
      tagline: old.tagline,
      icon: old.icon,
      goals: old.goals.map(g => ({ ...g }))
    });
    state.plans.push(fresh);
    state.ui.planFocusId = fresh.id;
    state.ui.calPlanFilter = 'all';
    saveState();
    closeSheet();
    state.ui.screen = 'today';
    try { history.replaceState(null, '', '#today'); } catch (_) { location.hash = 'today'; }
    render({ scrollTop: true });
    toast('新一期开始了。按自己的速度来。', 2800);
  }

  function openEndPlanSheet(planId) {
    const p = getPlan(planId);
    openSheet(`
      <div class="confirm-center">
        <div class="confirm-illustration" style="color:var(--coral);background:var(--coral-soft)">${icon('flag', 24)}</div>
        <h2 class="sheet__title">结束「${esc(p.title)}」？</h2>
        <p class="sheet__sub" style="margin:7px auto 0">结束后，它不会再出现在今天；所有记录、连续数据和已获得的积分都会保留。以后可以从计划页再来一期。</p>
      </div>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>继续坚持</button>
        <button type="button" class="btn btn--coral" data-action="confirm-end" data-plan-id="${p.id}">结束这一期</button>
      </div>`);
  }

  function endPlan(planId) {
    const p = getPlan(planId);
    p.status = 'ended';
    p.endedAt = new Date().toISOString();
    p.updatedAt = new Date().toISOString();
    saveState();
    closeSheet();
    render();
    toast(`「${p.title}」已结束，记录都还在。`);
  }

  function openNewPlanSheet() {
    newPlanDraft = {
      template: 'diet',
      title: PLAN_TEMPLATES.diet.title,
      duration: 14
    };
    renderNewPlanSheet();
  }

  function renderNewPlanSheet() {
    const selectedTemplate = PLAN_TEMPLATES[newPlanDraft.template] || PLAN_TEMPLATES.diet;
    openSheet(`
      ${sheetHead('NEW PLAN · 新计划', '再加一件想做的事。', '多份计划会同时出现在今日，每个计划各自打卡、各自连续。')}
      <div class="form-field">
        <span class="form-label">选择模板</span>
        <div class="template-grid">
          ${Object.entries(PLAN_TEMPLATES).map(([key, template]) => `
            <button type="button" class="template-option${newPlanDraft.template === key ? ' is-selected' : ''}" data-action="pick-template" data-template="${key}" aria-pressed="${newPlanDraft.template === key}">
              <span class="template-option__icon">${icon(template.icon || 'leaf', 17)}</span>
              <span class="template-option__name">${esc(template.title.replace('计划', ''))}</span>
              <span class="template-option__theme">${esc(template.theme)}</span>
            </button>`).join('')}
        </div>
      </div>
      <div class="form-field">
        <label class="form-label" for="newPlanTitle">计划名称</label>
        <input class="input" id="newPlanTitle" data-new-field="title" maxlength="18" value="${esc(newPlanDraft.title)}" placeholder="给这段日子起个名字">
      </div>
      <div class="form-field">
        <span class="form-label">计划周期</span>
        <div class="segmented" role="group" aria-label="计划周期">
          ${[7, 14, 21].map(d => `<button type="button" class="${Number(newPlanDraft.duration) === d ? 'is-active' : ''}" data-action="set-new-duration" data-days="${d}">${d} 天</button>`).join('')}
        </div>
      </div>
      <p class="form-help">创建后从今天开始，规则可以在计划页继续调整。${selectedTemplate.goals.length} 条每日提醒会一起带过来。</p>
      <div class="sheet__actions">
        <button type="button" class="btn btn--ghost" data-close>取消</button>
        <button type="button" class="btn btn--primary" data-action="save-new-plan">创建并开始</button>
      </div>`);
  }

  function saveNewPlan() {
    if (!newPlanDraft) return;
    const title = String(newPlanDraft.title || '').trim();
    if (!title) { toast('给计划起个名字吧。'); return; }
    const created = createPlanFromTemplate(newPlanDraft.template, {
      status: 'active',
      startDate: todayKey(),
      duration: Number(newPlanDraft.duration) || 14,
      title
    });
    state.plans.push(created);
    state.ui.planFocusId = created.id;
    state.ui.calPlanFilter = 'all';
    saveState();
    closeSheet();
    state.ui.screen = 'plan';
    try { history.replaceState(null, '', '#plan'); } catch (_) { location.hash = 'plan'; }
    render({ scrollTop: true });
    toast(`「${created.title}」已创建，从今天开始。`, 2800);
  }

  async function handlePhoto(file) {
    if (!file.type.startsWith('image/')) { toast('请选择一张图片。'); return; }
    toast('正在把照片放进今天…', 1200);
    try {
      const data = await compressImage(file);
      if (!data) throw new Error('compress failed');
      if (data.length > 520000) { toast('这张照片有点大，换一张试试。'); return; }
      const journal = getJournal();
      journal.photo = data;
      if (!saveState()) {
        journal.photo = '';
        return;
      }
      render();
      toast('照片已经留在这天。');
    } catch (error) {
      console.warn(error);
      toast('这张照片没能保存，换一张试试。');
    }
  }

  function compressImage(file, maxSize = 1000, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const image = new Image();
        image.onerror = reject;
        image.onload = () => {
          let width = image.width;
          let height = image.height;
          const scale = Math.min(1, maxSize / Math.max(width, height));
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#f4f0e6';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(image, 0, 0, width, height);
          let data = canvas.toDataURL('image/jpeg', quality);
          if (data.length > 360000) {
            const small = document.createElement('canvas');
            const ratio = Math.min(1, 720 / Math.max(width, height));
            small.width = Math.max(1, Math.round(width * ratio));
            small.height = Math.max(1, Math.round(height * ratio));
            const sctx = small.getContext('2d');
            sctx.fillStyle = '#f4f0e6';
            sctx.fillRect(0, 0, small.width, small.height);
            sctx.drawImage(image, 0, 0, small.width, small.height);
            data = small.toDataURL('image/jpeg', 0.62);
          }
          resolve(data);
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Init ---------- */
  function init() {
    const focused = state.plans.find(p => p.status === 'active' && getPlanDayInfo(p).ended === false)
      || state.plans[0];
    state.ui.planFocusId = focused.id;
    state.ui.calPlanFilter = 'all';
    state.ui.screen = screenFromHash();
    if (isDraft() && state.ui.screen !== 'group') state.ui.screen = 'today';
    if (!isDraft()) {
      try {
        if (location.hash !== `#${state.ui.screen}`) history.replaceState(null, '', `#${state.ui.screen}`);
      } catch (_) { /* noop */ }
    }
    if (existing) saveState();
    bindGlobalEvents();
    render();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline is a bonus */ });
    }
  }

  init();
})();
