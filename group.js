/* 小满 · 小组打卡
 * 依赖 Supabase JS、config.js；个人计划仍完全本地。
 */
(() => {
  'use strict';

  const CFG = {
    url: window.XIAOMAN_SUPABASE_URL || '',
    key: window.XIAOMAN_SUPABASE_KEY || ''
  };
  const configured = Boolean(CFG.url && CFG.key && window.supabase && window.supabase.createClient);
  const client = configured
    ? window.supabase.createClient(CFG.url, CFG.key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
    : null;

  const AUTH_RETURN = /access_token|refresh_token|type=magiclink|error_description/.test(location.hash || '');
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const ICONS = {
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.2 2.4-5.5 5.5-5.5s5.5 2.3 5.5 5.5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17 14.8c2.2.5 3.7 2.4 3.7 4.9"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3-1.7-5.1-3.5-6.7-.8-.7-1.7-1.5-2.2-2.5-.5-.9-2-1-2.5-.1-.9 1.6-.2 3.4.7 4.9-1.5-.4-2.8-1.5-3.7-2.8-.4-.6-1.3-.6-1.7 0C4.7 10 5 12.4 6 14.2 7.3 16.7 9.4 22 12 22Z"/>',
    copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/>',
    logout: '<path d="M10 5H5.5A1.5 1.5 0 0 0 4 6.5v11A1.5 1.5 0 0 0 5.5 19H10"/><path d="M14 8l4 4-4 4M9 12h9"/>',
    retry: '<path d="M20 11a8 8 0 1 0-.7 4.5"/><path d="M20 4v7h-7"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>'
  };

  const icon = (name, size = 16, sw = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.users}</svg>`;

  const state = {
    initialized: false,
    initializing: false,
    loading: false,
    busy: false,
    session: null,
    profile: null,
    group: null,
    challenge: null,
    members: [],
    checkins: [],
    nudges: [],
    error: '',
    formError: '',
    authError: '',
    authMessage: '',
    mode: 'create',
    inviteCode: (new URLSearchParams(location.search).get('invite') || '').replace(/\D/g, '').slice(0, 6),
    form: {},
    today: ''
  };

  if (state.inviteCode) {
    state.mode = 'join';
    try { localStorage.setItem('xiaoman.group.invite', state.inviteCode); } catch (_) { /* noop */ }
  } else {
    try { state.inviteCode = (localStorage.getItem('xiaoman.group.invite') || '').replace(/\D/g, '').slice(0, 6); } catch (_) { state.inviteCode = ''; }
    if (state.inviteCode) state.mode = 'join';
  }

  let root = null;
  let channel = null;
  let reloadTimer = null;
  let authSubscription = null;
  let lastAuthUser = null;

  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(d = new Date()) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function addDays(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, m - 1, d, 12);
    date.setDate(date.getDate() + delta);
    return dateKey(date);
  }
  function diffDays(from, to) {
    const a = new Date(`${from}T12:00:00`);
    const b = new Date(`${to}T12:00:00`);
    return Math.round((b - a) / 86400000);
  }
  function displayDate(key) {
    const d = new Date(`${key}T12:00:00`);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  function emailPrefix(email = '') {
    return (email.split('@')[0] || '小满同学').slice(0, 16);
  }
  function avatarColor(id = '') {
    const colors = ['#285345', '#d86c4b', '#d5a344', '#6e8b74', '#7d6a8f', '#3f7180'];
    let n = 0;
    for (const ch of String(id)) n = (n + ch.charCodeAt(0)) % colors.length;
    return colors[n];
  }
  function initials(name = '') {
    return Array.from(name.trim()).slice(0, 1).join('') || '满';
  }
  function toast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(el._groupTimer);
    el.textContent = message;
    el.classList.add('is-show');
    el._groupTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }
  function setRootContent(html) {
    if (root && document.body.contains(root)) root.innerHTML = html;
  }
  function renderLoading() {
    return `<div class="group-loading">${icon('users', 24)}<span>正在准备小组…</span></div>`;
  }
  function pageHead(kicker, title, sub) {
    return `<div class="page-head group-page-head"><div><p class="eyebrow">${esc(kicker)}</p><h1 class="page-head__title">${title}</h1><p class="page-head__sub">${esc(sub)}</p></div></div>`;
  }

  /* ---------- Data ---------- */
  async function loadData(silent = false) {
    if (!client) return;
    const { data: sessionData } = await client.auth.getSession();
    state.session = sessionData.session;
    if (!state.session) {
      state.loading = false;
      state.profile = null;
      state.group = null;
      render();
      return;
    }
    if (!silent) { state.loading = true; render(); }
    state.error = '';
    const user = state.session.user;
    state.today = dateKey();

    try {
      const { data: profile } = await client.from('profiles').select('id, display_name, avatar_color').eq('id', user.id).maybeSingle();
      state.profile = profile || null;

      const { data: membership, error: memberError } = await client.from('group_members')
        .select('group_id, role, joined_at')
        .eq('user_id', user.id)
        .maybeSingle();
      if (memberError) throw memberError;

      if (!membership) {
        state.group = null;
        state.challenge = null;
        state.members = [];
        state.checkins = [];
        state.nudges = [];
        state.loading = false;
        render();
        return;
      }

      const { data: group, error: groupError } = await client.from('groups')
        .select('id, name, invite_code, owner_id, created_at')
        .eq('id', membership.group_id)
        .maybeSingle();
      if (groupError) throw groupError;
      const { data: challenge } = await client.from('group_challenges')
        .select('id, group_id, title, rules, start_date, duration_days')
        .eq('group_id', membership.group_id)
        .maybeSingle();
      const { data: memberRows, error: membersError } = await client.from('group_members')
        .select('user_id, role, joined_at')
        .eq('group_id', membership.group_id);
      if (membersError) throw membersError;

      const ids = (memberRows || []).map(m => m.user_id);
      const { data: profiles } = ids.length
        ? await client.from('profiles').select('id, display_name, avatar_color').in('id', ids)
        : { data: [] };
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      const members = (memberRows || []).map(m => ({
        ...m,
        profile: profileMap.get(m.user_id) || { display_name: emailPrefix(user.email), avatar_color: avatarColor(m.user_id) }
      }));

      const since = addDays(state.today, -100);
      const { data: checkins, error: checkinsError } = await client.from('group_checkins')
        .select('user_id, checkin_date, created_at')
        .eq('group_id', membership.group_id)
        .gte('checkin_date', since);
      if (checkinsError) throw checkinsError;
      const { data: nudges } = await client.from('group_nudges')
        .select('from_user, to_user, nudge_date')
        .eq('group_id', membership.group_id)
        .eq('nudge_date', state.today);

      state.group = group;
      state.challenge = challenge;
      state.members = members;
      state.checkins = checkins || [];
      state.nudges = nudges || [];
      state.loading = false;
      subscribeRealtime(group.id);
      render();
      if (AUTH_RETURN && location.hash !== '#group') location.hash = 'group';
    } catch (error) {
      console.error(error);
      state.loading = false;
      state.error = error.message || '小组数据读取失败';
      render();
    }
  }

  function subscribeRealtime(groupId) {
    if (!client) return;
    if (channel) client.removeChannel(channel);
    channel = client.channel(`xiaoman-group-${groupId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_checkins', filter: `group_id=eq.${groupId}` }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members', filter: `group_id=eq.${groupId}` }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_nudges', filter: `group_id=eq.${groupId}` }, scheduleReload)
      .subscribe();
  }

  function scheduleReload() {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => loadData(true), 450);
  }

  /* ---------- Render ---------- */
  function render() {
    if (!root) return;
    if (!configured) {
      setRootContent(renderUnconfigured());
      return;
    }
    if (!state.initialized) {
      setRootContent(renderLoading());
      return;
    }
    if (!state.session) {
      setRootContent(state.authError ? renderAuth() : renderLoading());
      return;
    }
    if (state.loading) {
      setRootContent(renderLoading());
      return;
    }
    if (state.error) {
      setRootContent(renderError());
      return;
    }
    if (!state.group) {
      setRootContent(renderJoinOrCreate());
      return;
    }
    setRootContent(renderGroup());
  }

  function renderUnconfigured() {
    return `
      ${pageHead('GROUP · 小组', '一起，<br>走得久一点。', '小组功能需要连接云端。')}
      <div class="group-empty-card soft-card">
        ${icon('users', 28)}
        <h3>小组后端还没有配置</h3>
        <p>配置 Supabase URL 和 publishable key 后，就能创建小组、邀请朋友一起打卡。</p>
      </div>`;
  }

  function renderAuth() {
    const invite = state.inviteCode
      ? `<div class="group-invite-hint">${icon('link', 13)} 登录后将加入邀请码 <b>${esc(state.inviteCode)}</b> 的小组</div>`
      : '';
    return `
      ${pageHead('GROUP · 小组', '一起，<br>走得久一点。', '多个人一起打卡，看到彼此今天有没有来。')}
      <section class="group-welcome">
        <div class="group-welcome__orb" aria-hidden="true"></div>
        <div class="group-avatar-stack" aria-hidden="true">
          <span style="background:#285345">满</span>
          <span style="background:#d86c4b">你</span>
          <span style="background:#d5a344">友</span>
        </div>
        <h2>把“我今天做到了”，<br>变成一件有人看见的小事。</h2>
        <p>只共享是否打卡和连续天数，不共享你的日记、照片和具体计划。</p>
      </section>
      ${invite}
      <div class="soft-card group-auth-card">
        <div class="group-card-heading">
          <span class="group-icon-chip">${icon('mail', 16)}</span>
          <div><h3>邮箱登录 / 注册</h3><p>不用密码，收一条登录链接。</p></div>
        </div>
        <form data-group-form="magic-link" class="group-form-row">
          <input class="input" type="email" name="email" placeholder="you@example.com" autocomplete="email" required aria-label="邮箱">
          <button type="submit" class="btn btn--primary" ${state.busy ? 'disabled' : ''}>发送链接 ${icon('arrow', 13)}</button>
        </form>
        ${state.authMessage ? `<div class="group-success-note">${icon('check', 13)} ${esc(state.authMessage)}</div>` : ''}
        <p class="group-fineprint">登录即表示你同意只把打卡状态共享给同组成员。已有个人计划和记录不会被上传。</p>
      </div>
      <div class="group-signin-foot">
        <span>${icon('eye', 12)} 你的邮箱只用于登录，不会展示给组员。</span>
      </div>`;
  }

  function renderJoinOrCreate() {
    const nickname = state.profile?.display_name || emailPrefix(state.session?.user?.email);
    const f = state.form;
    const code = f.code || state.inviteCode || '';
    return `
      ${pageHead('GROUP · 小组', '输入一个码，<br>一起开始。', '新建小组，生成 6 位数字码；朋友输入同一个码就能加入。')}
      <form class="soft-card group-setup-card group-code-card" data-group-form="join">
        <label class="group-field"><span>你的昵称</span><input class="input" id="groupNickname" name="nickname" maxlength="24" value="${esc(f.nickname || nickname)}" placeholder="小满同学" required></label>
        ${state.formError ? `<div class="group-error-inline">${esc(state.formError)}</div>` : ''}
        <div class="group-create-block">
          <div class="group-card-heading">
            <span class="group-icon-chip">${icon('plus', 16)}</span>
            <div><h3>新建小组</h3><p>生成一个 6 位数字小组码，发给朋友。</p></div>
          </div>
          <button type="button" class="btn btn--primary btn--block" data-group-action="create-group" ${state.busy ? 'disabled' : ''}>新建小组并生成码 ${icon('arrow', 14)}</button>
        </div>
        <div class="group-or"><span>或</span></div>
        <label class="group-field"><span>输入 6 位小组码</span><input class="input group-code-input" name="code" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" value="${esc(code)}" placeholder="例如 428 731" autocomplete="one-time-code" required></label>
        <button type="submit" class="btn btn--primary btn--block" ${state.busy ? 'disabled' : ''}>加入小组 ${icon('arrow', 14)}</button>
        <div class="group-recovery-link"><button type="button" data-group-action="recover">${icon('mail', 12)} 换手机了？用邮箱 + 小组码找回</button></div>
      </form>
      <div class="group-signin-foot">
        <span>${icon('eye', 12)} 只共享打卡状态，不共享日记、照片和计划。</span>
      </div>`;
  }

  function renderBindCard() {
    if (!state.session || state.session.user.email) return '';
    return `
      <div class="group-bind-card">
        <span class="group-icon-chip">${icon('mail', 15)}</span>
        <div><b>换手机也能找回</b><p>绑定邮箱，用邮箱 + 小组码登录。</p></div>
        <button type="button" class="group-nudge" data-group-action="bind-email">绑定</button>
      </div>`;
  }

  function memberDates(userId) {
    return new Set(state.checkins.filter(c => c.user_id === userId).map(c => c.checkin_date));
  }

  function streakFor(userId) {
    const dates = memberDates(userId);
    let cursor = state.today;
    if (!dates.has(cursor)) cursor = addDays(cursor, -1);
    let count = 0;
    while (dates.has(cursor)) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  }

  function groupStreak() {
    if (!state.members.length) return 0;
    const sets = state.members.map(m => memberDates(m.user_id));
    let cursor = state.today;
    if (!sets.every(set => set.has(cursor))) cursor = addDays(cursor, -1);
    let count = 0;
    while (sets.every(set => set.has(cursor))) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  }

  function challengeDay() {
    if (!state.challenge) return 0;
    return Math.max(1, diffDays(state.challenge.start_date, state.today) + 1);
  }

  function renderGroup() {
    const me = state.session.user.id;
    const ch = state.challenge;
    const day = challengeDay();
    const total = ch ? Number(ch.duration_days) : 14;
    const ended = day > total;
    const todayChecked = state.members.filter(m => memberDates(m.user_id).has(state.today)).length;
    const mine = memberDates(me).has(state.today);
    const week = Array.from({ length: 7 }, (_, i) => addDays(state.today, i - 6));
    const sorted = [...state.members].sort((a, b) => {
      if (a.user_id === me) return -1;
      if (b.user_id === me) return 1;
      return String(a.joined_at).localeCompare(String(b.joined_at));
    });
    const inviteUrl = `${location.origin}${location.pathname}?invite=${encodeURIComponent(state.group.invite_code)}#group`;

    return `
      ${pageHead('GROUP · 小组', '一起，<br>走得久一点。', '只共享今天有没有来，不比较谁更努力。')}

      <section class="group-hero">
        <div class="group-hero__top">
          <span class="group-hero__label">${icon('users', 12)} 我的小组</span>
          <button type="button" class="group-invite-btn" data-group-action="invite">${icon('link', 13)} 邀请</button>
        </div>
        <h2 class="group-hero__name">${esc(state.group.name)}</h2>
        <p class="group-hero__sub">${state.members.length} 位成员 · 今天 ${todayChecked}/${state.members.length} 人已打卡</p>
        <div class="group-hero__code"><span>小组码</span><b>${esc(state.group.invite_code)}</b><button type="button" data-group-action="invite">分享</button></div>
        <div class="group-hero__progress">
          <strong>${todayChecked}<small>/${state.members.length}</small></strong>
          <span>今日完成</span>
          <div class="group-avatar-stack group-avatar-stack--small">
            ${sorted.slice(0, 5).map(m => `<span title="${esc(m.profile.display_name)}" style="background:${esc(m.profile.avatar_color || avatarColor(m.user_id))}">${esc(initials(m.profile.display_name))}</span>`).join('')}
          </div>
        </div>
        <div class="group-hero__streak">${icon('flame', 13)} 全员连续 ${groupStreak()} 天</div>
      </section>

      ${renderBindCard()}

      <section class="group-challenge-card${mine ? ' is-done' : ''}">
        <div class="group-challenge-card__head">
          <div>
            <span class="eyebrow">共同挑战 · ${ended ? '已结束' : `第 ${day} / ${total} 天`}</span>
            <h3>${esc(ch?.title || '一起坚持')}</h3>
            <p>${state.members.length} 个人，各自完成今天的一次打卡。</p>
          </div>
          <span class="group-challenge-card__mark">${mine ? icon('check', 17, 2.2) : icon('users', 18)}</span>
        </div>
        ${mine
          ? `<div class="group-challenge-card__done">${icon('check', 14, 2.2)} 你今天已经打卡了</div>`
          : `<button type="button" class="btn btn--coral btn--block" data-group-action="checkin" ${ended ? 'disabled' : ''}>${ended ? '本期已结束' : `完成今日小组打卡 ${icon('arrow', 14)}`}</button>`}
      </section>

      <div class="section group-members-section">
        <div class="section-head">
          <h2 class="section-head__title">成员进度</h2>
          <span class="section-head__link">${todayChecked} / ${state.members.length} 已完成</span>
        </div>
        <div class="group-members">
          ${sorted.map(m => renderMember(m, me, week)).join('')}
        </div>
        <div class="group-privacy-note">${icon('eye', 12)} 只同步打卡状态和连续天数。日记、照片和具体计划不会上传。</div>
      </div>

      <div class="group-invite-card soft-card">
        <div>
          <span>邀请朋友加入</span>
          <b>${esc(state.group.invite_code)}</b>
        </div>
        <button type="button" class="btn btn--ghost btn--small" data-group-action="invite">${icon('copy', 13)} 分享</button>
      </div>

      <div class="group-footer-actions">
        ${state.session.user.email
          ? `<button type="button" class="group-text-btn" data-group-action="signout">${icon('logout', 12)} 退出登录</button>`
          : `<span class="group-text-btn">匿名登录 · 绑定邮箱后可找回</span>`}
        <button type="button" class="group-text-btn group-text-btn--danger" data-group-action="leave">退出小组</button>
      </div>
      <p class="footer-note">小组数据会实时同步给成员。<br>今天不想打卡也没关系，明天再来。</p>
      <div class="group-hidden-invite" aria-hidden="true">${esc(inviteUrl)}</div>`;
  }

  function renderMember(member, me, week) {
    const dates = memberDates(member.user_id);
    const checked = dates.has(state.today);
    const isMe = member.user_id === me;
    const nudged = state.nudges.some(n => n.from_user === me && n.to_user === member.user_id);
    const streak = streakFor(member.user_id);
    return `
      <div class="group-member${checked ? ' is-checked' : ''}${isMe ? ' is-me' : ''}">
        <span class="group-member__avatar" style="background:${esc(member.profile.avatar_color || avatarColor(member.user_id))}">${esc(initials(member.profile.display_name))}</span>
        <div class="group-member__body">
          <div class="group-member__name">${esc(member.profile.display_name)}${isMe ? '<small>我</small>' : ''}</div>
          <div class="group-member__meta">${checked ? `今天已打卡 · 连续 ${streak} 天` : streak ? `连续 ${streak} 天，今天还没来` : '今天还没打卡'}</div>
          <div class="group-week" aria-label="最近 7 天打卡">
            ${week.map(d => `<i class="${dates.has(d) ? 'is-on' : ''}" title="${displayDate(d)}${dates.has(d) ? ' 已打卡' : ''}"></i>`).join('')}
          </div>
        </div>
        <div class="group-member__action">
          ${checked
            ? `<span class="group-status group-status--done">${icon('check', 11, 2.4)} 来了</span>`
            : isMe
              ? '<span class="group-status">等你</span>'
              : nudged
                ? '<span class="group-status">已加油</span>'
                : `<button type="button" class="group-nudge" data-group-action="nudge" data-user-id="${member.user_id}" data-name="${esc(member.profile.display_name)}">加油</button>`}
        </div>
      </div>`;
  }

  function renderError() {
    return `
      ${pageHead('GROUP · 小组', '一起，<br>走得久一点。', '小组连接出了点问题。')}
      <div class="group-error-card soft-card">
        ${icon('users', 24)}
        <h3>暂时读不到小组数据</h3>
        <p>${esc(state.error)}</p>
        <button type="button" class="btn btn--primary btn--small" data-group-action="retry">${icon('retry', 13)} 再试一次</button>
        <button type="button" class="group-text-btn" data-group-action="signout">退出登录</button>
      </div>`;
  }

  /* ---------- Actions ---------- */
  async function sendMagicLink(email) {
    if (!client) return;
    state.busy = true;
    state.authMessage = '';
    render();
    try {
      const { error } = await client.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: location.origin + location.pathname
        }
      });
      if (error) throw error;
      state.authMessage = `登录链接已发到 ${email.trim()}。点开邮件里的链接，就会回到小满。`;
    } catch (error) {
      state.authMessage = error.message || '邮件发送失败，请稍后再试。';
    } finally {
      state.busy = false;
      render();
    }
  }

  async function ensureSession() {
    if (!client) return false;
    if (state.session) return true;
    try {
      const { data, error } = await client.auth.signInAnonymously();
      if (error) throw error;
      state.session = data.session;
      lastAuthUser = data.session?.user?.id || null;
      state.authError = '';
      return Boolean(data.session);
    } catch (error) {
      state.authError = error.message || '匿名登录失败';
      return false;
    }
  }

  function entryNickname() {
    const input = document.getElementById('groupNickname');
    return (input?.value || state.form.nickname || state.profile?.display_name || emailPrefix(state.session?.user?.email) || '小满同学').trim().slice(0, 24);
  }

  function watchMembership() {
    let stopped = false;
    let tries = 0;
    const tick = async () => {
      if (stopped || !state.session) return;
      tries += 1;
      try {
        const { data } = await client.from('group_members')
          .select('group_id')
          .eq('user_id', state.session.user.id)
          .maybeSingle();
        if (data) {
          stopped = true;
          state.busy = false;
          location.hash = 'group';
          location.reload();
          return;
        }
      } catch (_) { /* retry */ }
      if (tries >= 20) {
        stopped = true;
        clearInterval(timer);
        state.busy = false;
        state.formError = '网络有点慢。如果小组已经建好，刷新一下就能看到。';
        render();
      }
    };
    const timer = setInterval(tick, 1500);
    tick();
    return () => { stopped = true; clearInterval(timer); };
  }

  async function createGroup() {
    if (!client) return;
    if (!(await ensureSession())) { render(); return; }
    const nickname = entryNickname();
    if (!nickname) { state.formError = '先写一个昵称吧。'; render(); return; }
    state.busy = true;
    state.formError = '';
    state.form = { nickname };
    render();
    const stopWatch = watchMembership();
    try {
      const { error } = await client.rpc('create_group', {
        p_name: `${nickname}的小组`,
        p_display_name: nickname,
        p_challenge_title: '一起坚持 14 天',
        p_duration: 14
      });
      if (error) throw error;
      stopWatch();
      state.inviteCode = '';
      try { localStorage.removeItem('xiaoman.group.invite'); } catch (_) { /* noop */ }
      state.busy = false;
      location.hash = 'group';
      location.reload();
    } catch (error) {
      stopWatch();
      state.formError = friendlyError(error.message);
      state.busy = false;
      render();
    }
  }

  async function joinGroup(form) {
    if (!client) return;
    if (!(await ensureSession())) { render(); return; }
    const nickname = (form.get('nickname') || '').trim().slice(0, 24);
    const code = (form.get('code') || '').replace(/\D/g, '').slice(0, 6);
    state.form = { code, nickname };
    if (!nickname) { state.formError = '先写一个昵称吧。'; render(); return; }
    if (!/^\d{6}$/.test(code)) { state.formError = '小组码是 6 位数字。'; render(); return; }
    state.busy = true;
    state.formError = '';
    render();
    const stopWatch = watchMembership();
    try {
      const { error } = await client.rpc('join_group', {
        p_code: code,
        p_display_name: nickname
      });
      if (error) throw error;
      stopWatch();
      state.inviteCode = '';
      try { localStorage.removeItem('xiaoman.group.invite'); } catch (_) { /* noop */ }
      state.busy = false;
      location.hash = 'group';
      location.reload();
    } catch (error) {
      stopWatch();
      state.formError = friendlyError(error.message);
      state.busy = false;
      render();
    }
  }

  async function recoverPending() {
    if (!state.session?.user?.email) return;
    let code = '';
    try { code = localStorage.getItem('xiaoman.group.recover') || ''; } catch (_) { code = ''; }
    code = code.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(code)) return;
    try {
      const { error } = await client.rpc('join_group', {
        p_code: code,
        p_display_name: emailPrefix(state.session.user.email)
      });
      if (error && !String(error.message).includes('ALREADY_IN_GROUP')) {
        state.authMessage = friendlyError(error.message);
      }
    } catch (_) { /* noop */ }
    try { localStorage.removeItem('xiaoman.group.recover'); } catch (_) { /* noop */ }
  }

  async function sendRecovery(form) {
    if (!client) return;
    const email = (form.get('email') || '').trim();
    const code = (form.get('code') || '').replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(code)) { toast('先输入要找回的 6 位小组码。'); return; }
    state.busy = true;
    try {
      try { localStorage.setItem('xiaoman.group.recover', code); } catch (_) { /* noop */ }
      const { error } = await client.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: location.origin + location.pathname
        }
      });
      if (error) throw error;
      closeModal();
      toast('登录链接已发送。点开邮件后会自动回到小组。');
    } catch (error) {
      toast(friendlyError(error.message));
    } finally {
      state.busy = false;
    }
  }

  async function sendBindEmail(form) {
    if (!client) return;
    const email = (form.get('email') || '').trim();
    state.busy = true;
    try {
      const { error } = await client.auth.updateUser(
        { email },
        { emailRedirectTo: location.origin + location.pathname }
      );
      if (error) throw error;
      closeModal();
      toast('确认邮件已发送，点开确认后就能用邮箱找回。');
    } catch (error) {
      toast(friendlyError(error.message));
    } finally {
      state.busy = false;
    }
  }

  function friendlyError(message = '') {
    if (message.includes('ALREADY_IN_GROUP')) return '你已经在小组里了，刷新一下看看。';
    if (message.includes('INVALID_INVITE_CODE')) return '没有找到这个邀请码，再确认一下。';
    if (message.includes('NOT_AUTHENTICATED')) return '登录状态过期了，请重新登录。';
    if (message.includes('PGRST205') || message.includes('does not exist')) return '小组数据表还没有初始化，请先运行数据库脚本。';
    return message || '操作失败，请稍后再试。';
  }

  async function checkIn() {
    if (!client || !state.group || !state.challenge) return;
    state.busy = true;
    try {
      const { error } = await client.from('group_checkins').insert({
        group_id: state.group.id,
        challenge_id: state.challenge.id,
        user_id: state.session.user.id,
        checkin_date: state.today
      });
      if (error && error.code !== '23505') throw error;
      toast('今日小组打卡完成，成员们会看到。');
      await loadData();
    } catch (error) {
      toast(friendlyError(error.message));
    } finally {
      state.busy = false;
    }
  }

  async function nudge(userId, name) {
    if (!client || !state.group) return;
    try {
      const { error } = await client.from('group_nudges').insert({
        group_id: state.group.id,
        from_user: state.session.user.id,
        to_user: userId,
        nudge_date: state.today
      });
      if (error && error.code !== '23505') throw error;
      toast(`已给 ${name} 加油。`);
      await loadData();
    } catch (error) {
      toast(friendlyError(error.message));
    }
  }

  async function leaveGroup() {
    if (!client) return;
    state.busy = true;
    try {
      const { error } = await client.rpc('leave_group');
      if (error) throw error;
      if (channel) { client.removeChannel(channel); channel = null; }
      state.group = null;
      state.challenge = null;
      state.members = [];
      state.checkins = [];
      state.nudges = [];
      closeModal();
      toast('已退出小组。');
      await loadData();
    } catch (error) {
      toast(friendlyError(error.message));
    } finally {
      state.busy = false;
    }
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
    if (channel) { client.removeChannel(channel); channel = null; }
    state.session = null;
    state.profile = null;
    state.group = null;
    state.challenge = null;
    state.members = [];
    state.checkins = [];
    state.nudges = [];
    state.authMessage = '';
    state.authError = '';
    await ensureSession();
    render();
    toast('已退出登录。');
  }

  async function copyInvite() {
    if (!state.group) return;
    const text = `${location.origin}${location.pathname}?invite=${encodeURIComponent(state.group.invite_code)}#group`;
    try {
      await navigator.clipboard.writeText(text);
      toast('邀请链接已复制，发给朋友吧。');
    } catch (_) {
      toast(`邀请码：${state.group.invite_code}`);
    }
  }

  /* ---------- Modal ---------- */
  function openModal(html) {
    let modal = document.getElementById('groupModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'groupModal';
      document.body.appendChild(modal);
    }
    modal.innerHTML = `<div class="group-modal-backdrop"><div class="group-modal" role="dialog" aria-modal="true">${html}</div></div>`;
    document.body.classList.add('sheet-open');
  }
  function closeModal() {
    const modal = document.getElementById('groupModal');
    if (modal) modal.innerHTML = '';
    document.body.classList.remove('sheet-open');
  }
  function inviteModal() {
    if (!state.group) return;
    const url = `${location.origin}${location.pathname}?invite=${encodeURIComponent(state.group.invite_code)}#group`;
    openModal(`
      <div class="group-modal__head">
        <p class="eyebrow">INVITE · 邀请</p>
        <h3>叫上一个人，一起开始。</h3>
        <button type="button" class="icon-btn" data-group-action="close-modal" aria-label="关闭">×</button>
      </div>
      <div class="group-invite-code">${esc(state.group.invite_code)}</div>
      <p class="group-modal__sub">把这个 6 位数字码发给朋友，或者直接分享链接。对方打开小组页输入就能加入。</p>
      <div class="group-invite-link">${esc(url)}</div>
      <button type="button" class="btn btn--primary btn--block" data-group-action="copy-invite">${icon('copy', 14)} 复制邀请链接</button>
      <button type="button" class="btn btn--ghost btn--block" data-group-action="close-modal" style="margin-top:8px">先不邀请</button>`);
  }
  function leaveModal() {
    openModal(`
      <div class="group-modal__head">
        <p class="eyebrow">LEAVE · 退出</p>
        <h3>确定退出小组？</h3>
        <button type="button" class="icon-btn" data-group-action="close-modal" aria-label="关闭">×</button>
      </div>
      <p class="group-modal__sub">退出后你今天的打卡仍在小组记录里，但将看不到之后的成员进度。如果你是组长，小组会被关闭。</p>
      <button type="button" class="btn btn--coral btn--block" data-group-action="confirm-leave">退出小组</button>
      <button type="button" class="btn btn--ghost btn--block" data-group-action="close-modal" style="margin-top:8px">留下</button>`);
  }

  function recoverModal() {
    openModal(`
      <div class="group-modal__head">
        <p class="eyebrow">RECOVER · 找回</p>
        <h3>用邮箱 + 小组码找回。</h3>
        <button type="button" class="icon-btn" data-group-action="close-modal" aria-label="关闭">×</button>
      </div>
      <p class="group-modal__sub">换手机或清了浏览器后，用绑定过小组的邮箱收一条登录链接。登录后会自动回到这个小组。</p>
      <form data-group-form="recover" class="group-modal-form">
        <label class="group-field"><span>邮箱</span><input class="input" type="email" name="email" placeholder="you@example.com" autocomplete="email" required></label>
        <label class="group-field"><span>6 位小组码</span><input class="input group-code-input" name="code" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" value="${esc(state.inviteCode)}" placeholder="例如 428 731" required></label>
        <button type="submit" class="btn btn--primary btn--block" ${state.busy ? 'disabled' : ''}>发送登录链接 ${icon('arrow', 14)}</button>
      </form>
      <p class="group-fineprint">如果这个邮箱还没有绑定过小组，登录后会以新成员身份加入。</p>`);
  }

  function bindEmailModal() {
    openModal(`
      <div class="group-modal__head">
        <p class="eyebrow">BIND · 绑定邮箱</p>
        <h3>换手机也不怕。</h3>
        <button type="button" class="icon-btn" data-group-action="close-modal" aria-label="关闭">×</button>
      </div>
      <p class="group-modal__sub">绑定后，在新手机用邮箱 + 6 位小组码登录，就能回到这个小组。</p>
      <form data-group-form="bind-email" class="group-modal-form">
        <label class="group-field"><span>邮箱</span><input class="input" type="email" name="email" placeholder="you@example.com" autocomplete="email" required></label>
        <button type="submit" class="btn btn--primary btn--block" ${state.busy ? 'disabled' : ''}>发送确认邮件 ${icon('mail', 14)}</button>
      </form>
      <p class="group-fineprint">确认邮件只用于账号找回，不会展示给组员。</p>`);
  }

  /* ---------- Events ---------- */
  document.addEventListener('submit', event => {
    const form = event.target.closest('[data-group-form]');
    if (!form) return;
    event.preventDefault();
    const type = form.dataset.groupForm;
    const data = new FormData(form);
    if (type === 'magic-link') {
      const email = data.get('email');
      if (email) sendMagicLink(email);
    } else if (type === 'join') {
      joinGroup(data);
    } else if (type === 'recover') {
      sendRecovery(data);
    } else if (type === 'bind-email') {
      sendBindEmail(data);
    }
  });

  document.addEventListener('click', event => {
    if (event.target.classList && event.target.classList.contains('group-modal-backdrop')) {
      closeModal();
      return;
    }
    const target = event.target.closest('[data-group-action]');
    if (!target) return;
    const action = target.dataset.groupAction;
    if (action === 'create-group') {
      createGroup();
    } else if (action === 'recover') {
      recoverModal();
    } else if (action === 'bind-email') {
      bindEmailModal();
    } else if (action === 'retry') {
      loadData();
    } else if (action === 'signout') {
      signOut();
    } else if (action === 'checkin') {
      checkIn();
    } else if (action === 'nudge') {
      nudge(target.dataset.userId, target.dataset.name || '对方');
    } else if (action === 'invite') {
      inviteModal();
    } else if (action === 'copy-invite') {
      copyInvite();
    } else if (action === 'leave') {
      leaveModal();
    } else if (action === 'confirm-leave') {
      leaveGroup();
    } else if (action === 'close-modal') {
      closeModal();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeModal();
  });

  /* ---------- Init ---------- */
  async function initialize() {
    if (state.initialized || state.initializing) return;
    state.initializing = true;
    if (!configured) {
      state.initialized = true;
      render();
      return;
    }
    try {
      let { data } = await client.auth.getSession();
      state.session = data.session;
      lastAuthUser = data.session?.user?.id || null;
      if (!state.session && AUTH_RETURN) {
        await new Promise(resolve => setTimeout(resolve, 850));
        const retry = await client.auth.getSession();
        state.session = retry.data.session;
        lastAuthUser = retry.data.session?.user?.id || null;
      }
      if (!state.session && !AUTH_RETURN) {
        await ensureSession();
      }
      if (state.session) {
        state.authError = '';
        await recoverPending();
        await loadData();
      } else {
        state.initialized = true;
        state.loading = false;
        render();
      }
    } catch (error) {
      console.error(error);
      state.initialized = true;
      state.loading = false;
      state.error = error.message || '登录状态读取失败';
      render();
    }

    if (!authSubscription) {
      authSubscription = client.auth.onAuthStateChange((event, session) => {
        const oldUser = lastAuthUser;
        lastAuthUser = session?.user?.id || null;
        state.session = session;
        if (session && (!oldUser || event === 'SIGNED_IN')) {
          state.loading = true;
          state.authMessage = '';
          state.authError = '';
          render();
          recoverPending().then(() => loadData());
          if (AUTH_RETURN && location.hash !== '#group') {
            setTimeout(() => { location.hash = 'group'; }, 150);
          }
        } else if (session && event === 'USER_UPDATED') {
          loadData();
        } else if (!session && oldUser) {
          state.profile = null;
          state.group = null;
          state.loading = false;
          state.authError = '登录状态已退出，请重新登录。';
          render();
        }
      });
    }
    state.initializing = false;
    state.initialized = true;
    render();
  }

  if (configured) initialize();

  if (AUTH_RETURN) {
    setTimeout(() => {
      if (location.hash !== '#group') location.hash = 'group';
    }, 250);
  }

  window.XiaomanGroup = {
    mount(element) {
      root = element;
      if (!state.initialized) {
        render();
        initialize();
      } else {
        render();
      }
    },
    refresh() {
      if (state.session) loadData();
    }
  };
})();
