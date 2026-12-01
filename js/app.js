// 화면 렌더링과 라우팅 (해시 기반: #/, #/senior/:id, #/my, #/profile, #/notifications, #/login, #/signup)
(function () {
  const S = window.Store;
  const app = document.getElementById('app');
  const nav = document.getElementById('nav');
  const filters = { q: '', dept: '', day: '', slot: '' };

  // ---------- 도우미 ----------
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slotOf = (id) => S.SLOTS.find((s) => s.id === id);
  const slotText = (id) => (slotOf(id) ? slotOf(id).label : id);
  const sortSlots = (ids) => S.SLOTS.filter((s) => ids.includes(s.id)).map((s) => s.id);
  // 겹치거나 이어지는 2시간 단위 시간대를 하나의 구간으로 합쳐 표시 (예: 11~13, 12~14, 13~15 -> 11:00~15:00)
  function mergeSlotRanges(ids) {
    const slots = S.SLOTS.filter((s) => ids.includes(s.id));
    const ranges = [];
    for (const s of slots) {
      const last = ranges[ranges.length - 1];
      if (last && s.start <= last.end) {
        last.end = Math.max(last.end, s.start + 2);
      } else {
        ranges.push({ start: s.start, end: s.start + 2 });
      }
    }
    return ranges.map((r) => `${r.start}:00~${r.end}:00`);
  }

  function fmtDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    return `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
  }

  function timeAgo(ts) {
    const m = Math.floor((Date.now() - ts) / 6e4);
    if (m < 1) return '방금 전';
    if (m < 60) return `${m}분 전`;
    if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
    return `${Math.floor(m / 1440)}일 전`;
  }

  const STATUS = {
    pending: ['대기 중', 'pending'],
    accepted: ['수락됨', 'accepted'],
    rejected: ['거절됨', 'rejected'],
    expired: ['만료됨', 'muted'],
    cancelled: ['취소됨', 'muted'],
  };
  const badge = (status) => `<span class="badge badge-${STATUS[status][1]}">${STATUS[status][0]}</span>`;
  const chips = (items, kind = '') => items.map((t) => `<span class="chip ${kind}">${esc(t)}</span>`).join('');
  const userLine = (u) => `${esc(u.dept)} · ${esc(u.year)}학번`;
  // 카드용 한 줄: '⭐ 4.5 · 후기 2개 · 😊 친절하고 편했어요'
  const mannerLine = (userId) => {
    const m = S.mannerOf(userId);
    if (!m.count) return '';
    return `<p class="manner-line">⭐ <b>${m.avg.toFixed(1)}</b> · 후기 ${m.count}개${m.tags[0] ? ` · ${esc(m.tags[0].tag)}` : ''}</p>`;
  };
  const stars = (n) => `<span class="stars-view" aria-label="별점 ${n}점">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;

  // 단과대학별로 묶은 학과 선택 상자
  function deptSelect(current) {
    const known = S.DEPTS.includes(current);
    const groups = S.COLLEGES.map(
      (c) => `<optgroup label="${esc(c.name)}">${c.depts
        .map((d) => `<option value="${esc(d)}" ${d === current ? 'selected' : ''}>${esc(d)}</option>`)
        .join('')}</optgroup>`
    ).join('');
    const placeholder = `<option value="" disabled ${current ? '' : 'selected'}>학과를 선택하세요</option>`;
    const legacy = current && !known ? `<option value="${esc(current)}" selected>${esc(current)}</option>` : '';
    return `<select name="dept" required>${placeholder}${legacy}${groups}</select>`;
  }
  // 사용자마다 항상 같은 음식 이모지 아바타 (id로 정해짐)
  const FOODS = ['🍙', '🍜', '🥟', '🍕', '🍔', '🍝', '🍣', '🥪', '🌮', '🍛', '🥞', '🍩', '🍱', '🥗'];
  const hashOf = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const initial = (u) => {
    const h = hashOf(u.id);
    return `<div class="avatar tone-${h % 4}" aria-hidden="true">${FOODS[h % FOODS.length]}</div>`;
  };

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = window.I18n ? window.I18n.text(msg) : msg;
    el.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function formData(form) {
    const fd = new FormData(form);
    const out = {};
    for (const [k, v] of fd.entries()) {
      if (k in out) out[k] = [].concat(out[k], v);
      else out[k] = v;
    }
    return out;
  }
  const asArray = (v) => (v == null ? [] : [].concat(v));

  // ---------- 상단 내비게이션 ----------
  function renderNav(active) {
    const me = S.currentUser();
    const link = (href, label, key, count) =>
      `<a href="${href}" class="${active === key ? 'active' : ''}">${label}${count ? `<span class="count">${count}</span>` : ''}</a>`;
    if (!me) {
      nav.innerHTML =
        link('#/', '선배 찾기', 'list') +
        link('#/friends', '밥친구 찾기', 'friends') +
        link('#/event', '☕ 이벤트', 'event') +
        link('#/login', '로그인', 'login');
      return;
    }
    const pendingReceived = S.requestsOf(me.id).received.filter((r) => r.status === 'pending').length;
    nav.innerHTML =
      link('#/', '선배 찾기', 'list') +
      link('#/friends', '밥친구 찾기', 'friends') +
      link('#/event', '☕ 이벤트', 'event') +
      link('#/my', '내 밥약', 'my', pendingReceived) +
      link('#/notifications', '알림', 'notifications', S.unreadCount(me.id)) +
      link('#/profile', '내 프로필', 'profile') +
      `<button type="button" class="link-btn" data-action="logout">로그아웃</button>`;
  }

  // ---------- 밥친구용 학식 메뉴 · 더치페이 ----------
  const CAFETERIAS = [
    {
      name: '학생복지관',
      hours: '점심 11:00~14:00 · 저녁 17:00~18:30',
      split: true,
      menu: {
        월: { a: ['제육덮밥', '유부장국', '배추김치'], b: ['수제등심돈까스', '크림스프', '양배추샐러드', '단무지'] },
        화: { a: ['김치볶음밥&계란후라이', '어묵국', '깍두기'], b: ['치즈닭갈비정식', '미역국', '마카로니샐러드', '공깃밥'] },
        수: { a: ['카레라이스&소시지', '미소국', '단무지'], b: ['직화불고기뚝배기', '잡채', '계란말이', '공깃밥'] },
        목: { a: ['참치마요덮밥', '콩나물국', '배추김치'], b: ['매콤크림파스타&마늘빵', '치킨텐더', '피클'] },
        금: { a: ['얼큰순두부찌개', '어묵볶음', '공깃밥'], b: ['규동&미니우동 세트', '타코야끼', '초생강'] },
      },
    },
    {
      name: '기숙사 (창의인재원)',
      hours: '조식 07:30~09:00 · 중식 11:30~13:30 · 석식 17:00~18:50',
      price: '5,500원',
      menu: {
        월: ['뼈해장국', '오징어젓갈', '깻잎장아찌', '석박지'],
        화: ['간장찜닭', '시금치된장국', '감자채볶음', '배추김치'],
        수: ['뚝배기불고기', '계란찜', '콩자반', '깍두기'],
        목: ['부대찌개&라면사리', '함박스테이크', '무생채', '배추김치'],
        금: ['삼겹살김치찜', '미역냉국', '두부조림', '열무김치'],
      },
    },
    {
      name: '창의보육원',
      hours: '점심 11:30~13:30',
      price: '6,000원',
      menu: {
        월: ['고등어무조림', '청국장찌개', '시금치나물', '배추김치'],
        화: ['소고기버섯전골', '잡채', '애호박볶음', '깍두기'],
        수: ['오징어볶음&소면', '미역국', '계란말이', '백김치'],
        목: ['닭볶음탕', '북어해장국', '도토리묵무침', '배추김치'],
        금: ['돈사태김치찌개', '동그랑땡전', '숙주나물', '총각김치'],
      },
    },
  ];

  const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
  function splitBill(total, people) {
    if (!(total > 0) || !(people >= 2)) return null;
    const each = Math.ceil(total / people / 10) * 10;
    return { each, extra: each * people - total };
  }
  const dutchText = (total, people, memo) => {
    const s = splitBill(total, people);
    if (!s) return '';
    return `🧾 엔빵: 총 ${won(total)} ÷ ${people}명 = 1인 ${won(s.each)}${s.extra ? ` (올림 때문에 ${won(s.extra)} 남아요)` : ''}${memo ? ` · 송금처: ${memo}` : ''}`;
  };
  function readDutch(box) {
    return {
      total: Number(box.querySelector('[name=dutchTotal]').value),
      people: Number(box.querySelector('[name=dutchPeople]').value),
      memo: box.querySelector('[name=dutchMemo]').value.trim(),
    };
  }
  function updateDutch(box) {
    const { total, people, memo } = readDutch(box);
    const out = dutchText(total, people, memo) || '총 금액과 2명 이상 인원을 입력해 주세요.';
    box.querySelector('.dutch-result').textContent = window.I18n ? window.I18n.text(out) : out;
  }

  function dutchPayCard({ people = 2, chatId = '', standalone = false }) {
    const presets = standalone
      ? `<div class="chips dutch-presets">
           <button type="button" class="preset-btn" data-action="dutch-add" data-amount="4500">+ 복지관 A (4,500원)</button>
           <button type="button" class="preset-btn" data-action="dutch-add" data-amount="6500">+ 복지관 B (6,500원)</button>
           <button type="button" class="preset-btn" data-action="dutch-add" data-amount="5500">+ 기숙사 (5,500원)</button>
           <button type="button" class="preset-btn" data-action="dutch-add" data-amount="6000">+ 창의보육원 (6,000원)</button>
           <button type="button" class="preset-btn muted" data-action="dutch-clear">초기화</button>
         </div>`
      : '';
    const actionBtn = chatId
      ? '<button type="button" class="btn small" data-action="send-dutch">대화방에 보내기</button>'
      : '<button type="button" class="btn ghost small" data-action="copy-dutch">엔빵 결과 복사</button>';
    const body = `
      <div class="dutch-body" data-chat="${esc(chatId)}">
        ${presets}
        <div class="inline two">
          <label>총 금액 (원)<input type="number" name="dutchTotal" min="0" step="100" inputmode="numeric" placeholder="예: 11000"></label>
          <label>인원 (명)<input type="number" name="dutchPeople" min="2" max="20" value="${people}" inputmode="numeric"></label>
        </div>
        <label>송금처 메모 <span class="sub">(선택)</span><input name="dutchMemo" maxlength="40" placeholder="예: 카카오페이 / 토스로 보내주세요"></label>
        <p class="dutch-result note">총 금액과 인원을 입력하면 10원 단위로 올려 1인당 금액을 계산해 드려요.</p>
        ${actionBtn}
      </div>`;
    if (standalone) {
      return `
        <section class="card dutch-card">
          <h2>🧾 더치페이 (엔빵) 계산기</h2>
          <p class="sub">밥친구와 같이 먹고 바로 정산해 보세요. 위 학식 버튼을 눌러 금액을 더할 수도 있어요.</p>
          ${body}
        </section>`;
    }
    return `<details class="dutch"><summary>🧾 엔빵 계산기</summary>${body}</details>`;
  }

  function friendsExtras() {
    const wd = WEEKDAY[new Date().getDay()];
    const day = S.DAYS.includes(wd) ? wd : '월';
    const renderDayMenu = (c, d) => {
      if (c.split) {
        const m = c.menu[d];
        return `
          <div class="menu-panel" data-menu-day="${d}" ${d === day ? '' : 'hidden'}>
            <div class="menu-course">
              <div class="course-head"><span class="course-badge a">A메뉴</span><strong>4,500원</strong></div>
              <ul class="menu">${m.a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
            <div class="menu-course">
              <div class="course-head"><span class="course-badge b">B메뉴</span><strong>6,500원</strong></div>
              <ul class="menu">${m.b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
          </div>`;
      }
      return `
        <div class="menu-panel" data-menu-day="${d}" ${d === day ? '' : 'hidden'}>
          <div class="course-head"><span class="course-badge">오늘의 식단</span><strong>${esc(c.price)}</strong></div>
          <ul class="menu">${c.menu[d].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>`;
    };
    const cards = CAFETERIAS.map(
      (c) => `
        <article class="card cafeteria">
          <h3>🏫 ${esc(c.name)}</h3>
          <p class="sub">${esc(c.hours)}</p>
          <div class="day-tabs" role="tablist">${S.DAYS.map(
            (d) => `<button type="button" role="tab" class="day-tab ${d === day ? 'active' : ''}" data-action="menu-day" data-day="${d}" aria-selected="${d === day}">${d}</button>`
          ).join('')}</div>
          ${S.DAYS.map((d) => renderDayMenu(c, d)).join('')}
        </article>`
    ).join('');
    return `
      <section class="friends-food">
        <div class="section-head">
          <h2>🍱 오늘의 학식 메뉴 <span class="sub">${day}요일 기준 · 예시 식단</span></h2>
          <p class="sub">학생복지관(A 4,500원 / B 6,500원) · 기숙사 · 창의보육원 메뉴를 요일별로 골라 보세요.</p>
        </div>
        <div class="grid cafeteria-grid">${cards}</div>
      </section>
      ${dutchPayCard({ people: 2, standalone: true })}`;
  }

  // ---------- 선배 / 밥친구 목록 ----------
  function viewList(mode = 'seniors') {
    const isFriends = mode === 'friends';
    const seniors = S.publicSeniors();
    const depts = [...new Set(seniors.map((s) => s.user.dept))].sort();
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
    const me = S.currentUser();
    const heroTitle = isFriends ? '동기·후배와 편하게 밥 한 끼!' : '선배, 밥 한 끼 해요!';
    const heroDesc = isFriends
      ? '내 학번 기준 동기·후배 밥친구를 찾고, 오늘의 학식 메뉴와 더치페이 계산기까지 한 번에 써 보세요.'
      : '전공, 진로, 학교생활이 궁금하다면 부담 없이 선배에게 밥약을 신청해 보세요.';
    return `
      <section class="hero">
        <div class="hero-copy">
          <h1>${heroTitle}</h1>
          <p>${heroDesc}</p>
          ${me ? '' : '<p class="hero-cta"><a class="btn" href="#/login">로그인하고 시작하기</a></p>'}
        </div>
        <div class="hero-plate" aria-hidden="true">
          <span class="food f1">🍜</span><span class="food f2">🍙</span><span class="food f3">🥟</span>
        </div>
      </section>
      ${isFriends ? friendsExtras() : eventBanner()}
      <section class="filters" aria-label="검색 필터">
        <input type="search" id="f-q" placeholder="이름, 학과, 소개로 검색" value="${esc(filters.q)}" aria-label="검색어">
        <select id="f-dept" aria-label="학과">${opt('', '전체 학과', filters.dept)}${depts.map((d) => opt(d, d, filters.dept)).join('')}</select>
        <select id="f-day" aria-label="요일">${opt('', '전체 요일', filters.day)}${S.DAYS.map((d) => opt(d, d + '요일', filters.day)).join('')}</select>
        <select id="f-slot" aria-label="시간대">${opt('', '전체 시간대', filters.slot)}${S.SLOTS.map((s) => opt(s.id, s.label, filters.slot)).join('')}</select>
      </section>
      <div id="results" data-mode="${mode}"></div>`;
  }

  function renderResults() {
    const box = document.getElementById('results');
    if (!box) return;
    const mode = box.dataset.mode || 'seniors';
    const isFriends = mode === 'friends';
    const me = S.currentUser();
    const q = filters.q.trim().toLowerCase();
    const list = S.publicSeniors().filter(({ user, profile }) => {
      if (me) {
        if (user.id === me.id) return false;
        const myYear = Number(me.year);
        const targetYear = Number(user.year);
        if (!Number.isNaN(myYear) && !Number.isNaN(targetYear)) {
          if (isFriends ? targetYear < myYear : targetYear >= myYear) return false;
        }
      }
      if (filters.dept && user.dept !== filters.dept) return false;
      if (filters.day && !profile.days.includes(filters.day)) return false;
      if (filters.slot && !profile.slots.includes(filters.slot)) return false;
      if (q && ![user.name, user.dept, profile.bio].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
    const roleLabel = isFriends ? '밥친구' : '선배';
    if (!list.length) {
      box.innerHTML = `<p class="empty">조건에 맞는 ${roleLabel}가 없어요. 필터를 바꿔 보세요.</p>`;
      if (window.I18n) window.I18n.apply(box);
      return;
    }
    const relBadge = (user) => {
      if (!me || !isFriends) return '';
      const diff = Number(user.year) - Number(me.year);
      if (diff === 0) return ' · 동기';
      if (diff > 0) return ' · 후배';
      return '';
    };
    const card = ({ user, profile }, tag) => `
        <a class="card senior-card ${tag ? 'highlight' : ''}" href="#/senior/${esc(user.id)}">
          ${tag ? `<span class="tag">${esc(tag)}</span>` : ''}
          <div class="card-head">${initial(user)}<div><strong>${esc(user.name)}</strong><div class="sub">${userLine(user)}${relBadge(user)}</div></div></div>
          <p class="bio">${esc(profile.bio)}</p>
          ${mannerLine(user.id)}
          <div class="chips">${chips(profile.days, 'day')}${chips(mergeSlotRanges(profile.slots))}</div>
          ${S.supportsEvent(profile) ? '<div class="event-chip">☕ 수요일 공강 밥약 가능</div>' : ''}
        </a>`;
    const section = (title, desc, items, tag, cls) =>
      items.length
        ? `<section class="senior-section ${cls || ''}">
             <h2>${esc(title)} <span class="sub">${items.length}명</span></h2>
             ${desc ? `<p class="sub">${esc(desc)}</p>` : ''}
             <div class="grid">${items.map((x) => card(x, tag)).join('')}</div>
           </section>`
        : '';

    if (!me) {
      box.innerHTML =
        `<p class="note login-hint">${isFriends ? '로그인하면 내 학번 기준 동기·후배 밥친구를 먼저 모아서 보여드려요.' : '로그인하면 우리 학과·단과대 선배를 먼저 모아서 보여드려요.'}</p>` +
        section(`🍚 전체 ${roleLabel}`, '', list, '', '');
      if (window.I18n) window.I18n.apply(box);
      return;
    }
    const myCollege = S.collegeOf(me.dept);
    const sameDept = list.filter((x) => x.user.dept === me.dept);
    const sameCollege = list.filter((x) => x.user.dept !== me.dept && myCollege && S.collegeOf(x.user.dept) === myCollege);
    const others = list.filter((x) => !sameDept.includes(x) && !sameCollege.includes(x));
    const sameDeptDesc = isFriends
      ? '같은 학과 동기·후배와 편하게 밥 한 끼 나눠 보세요.'
      : '같은 학과 선배라 전공 이야기를 바로 나눌 수 있어요.';
    box.innerHTML =
      section(`🍽️ 우리 학과 ${roleLabel} · ${me.dept}`, sameDeptDesc, sameDept, '같은 학과', 'featured') +
      section(`🥢 같은 단과대 ${roleLabel} · ${myCollege}`, '', sameCollege, '같은 단과대', 'featured') +
      section(sameDept.length || sameCollege.length ? `🍚 다른 학과 ${roleLabel}` : `🍚 전체 ${roleLabel}`, '', others, '', '');
    if (window.I18n) window.I18n.apply(box);
  }

  // ---------- 선배 상세 + 신청 ----------
  function viewSenior(id) {
    const user = S.userById(id);
    const profile = S.getProfile(id);
    const me = S.currentUser();
    if (!user || !profile || !profile.isPublic || (me && S.isBlocked(me.id, id))) {
      return `<div class="card"><p>찾을 수 없는 프로필이에요.</p><a class="btn ghost" href="#/">목록으로</a></div>`;
    }
    let action;
    if (!me) {
      action = `<a class="btn" href="#/login?next=${encodeURIComponent('#/senior/' + id)}">로그인하고 신청하기</a>`;
    } else if (me.id === id) {
      action = `<p class="note">내 프로필이에요. <a href="#/profile">수정하기</a></p>`;
    } else if (S.activeRequest(me.id, id)) {
      const r = S.activeRequest(me.id, id);
      action = `<p class="note">이 선배에게 보낸 신청이 ${badge(r.status)} 상태예요. <a href="#/my?tab=sent">내 밥약에서 보기</a></p>`;
    } else if (S.pendingCountFor(id) >= S.MAX_PENDING_PER_SENIOR) {
      action = `<p class="note">이 선배는 지금 신청이 많이 밀려 있어요. 나중에 다시 신청해 주세요.</p>`;
    } else {
      action = requestForm(id, profile);
    }
    const safety =
      me && me.id !== id
        ? `<div class="row-actions quiet">
             <button type="button" class="link-btn" data-action="report" data-id="${esc(id)}">신고하기</button>
             <button type="button" class="link-btn" data-action="block" data-id="${esc(id)}">차단하기</button>
           </div>`
        : '';
    return `
      <a class="back" href="#/">← 선배 목록</a>
      <article class="card">
        <div class="card-head big">${initial(user)}<div><h1>${esc(user.name)}</h1><div class="sub">${userLine(user)}</div></div></div>
        <p class="bio full">${esc(profile.bio)}</p>
        <dl class="facts">
          <dt>가능한 요일</dt><dd><div class="chips">${chips(profile.days.map((d) => d + '요일'), 'day')}</div></dd>
          <dt>가능한 시간대</dt><dd><div class="chips">${chips(mergeSlotRanges(profile.slots))}</div></dd>
        </dl>
        ${safety}
      </article>
      <section class="card">${mannerBlock(id, '아직 받은 후기가 없어요. 밥약 후 첫 후기를 남겨 주세요!')}</section>
      <section class="card">${action}</section>`;
  }

  // ---------- 밥약 후기 · 매너 평가 ----------
  // 받은 후기 요약 + 최근 후기 글. 쓴 사람은 이름 대신 학과·학번만 보여줌
  function mannerBlock(userId, emptyText) {
    const m = S.mannerOf(userId);
    if (!m.count) return `<h2>⭐ 매너 평가</h2><p class="note">${esc(emptyText)}</p>`;
    const tagChips = m.tags.map((t) => `<span class="chip manner">${esc(t.tag)} <b>${t.n}</b></span>`).join('');
    const comments = m.list
      .filter((v) => v.comment)
      .slice(0, 5)
      .map((v) => {
        const w = S.userById(v.fromId);
        return `<li class="review">
            <div class="review-head">${stars(v.rating)}<span class="sub">${w ? `${esc(w.dept)} ${esc(w.year)}학번` : '알 수 없음'} · ${timeAgo(v.createdAt)}</span></div>
            <p>${esc(v.comment)}</p>
          </li>`;
      })
      .join('');
    return `
      <h2>⭐ 매너 평가</h2>
      <div class="manner-summary">
        <div class="manner-score"><b>${m.avg.toFixed(1)}</b>${stars(Math.round(m.avg))}<span class="sub">후기 ${m.count}개</span></div>
        <div class="chips">${tagChips}</div>
      </div>
      ${comments ? `<ul class="reviews">${comments}</ul>` : ''}`;
  }

  // 내 밥약 카드 아래: 후기 남기기 버튼 또는 남긴 후기
  function reviewAction(r) {
    const me = S.currentUser();
    if (r.status !== 'accepted') return '';
    const mine = S.reviewOf(r.id, me.id);
    if (mine) return `<p class="note review-done">내가 남긴 후기 ${stars(mine.rating)}${mine.tags.length ? ` · ${mine.tags.map(esc).join(', ')}` : ''}</p>`;
    if (S.mealDate(r) > S.today()) return `<p class="note">밥약 날(${fmtDate(S.mealDate(r))})이 되면 후기를 남길 수 있어요.</p>`;
    if (S.reviewBlocker(r, me.id)) return '';
    return `<a class="btn small review-btn" href="#/review/${esc(r.id)}">⭐ 후기 남기기</a>`;
  }

  function viewReview(id) {
    const me = S.currentUser();
    const r = S.requestById(id);
    const back = '<a class="btn ghost" href="#/my">내 밥약으로</a>';
    if (!S.isParticipant(r, me.id)) return `<div class="card"><p>후기를 남길 수 없는 밥약이에요.</p>${back}</div>`;
    const blocker = S.reviewBlocker(r, me.id);
    if (blocker) return `<div class="card"><p>${esc(blocker)}</p>${back}</div>`;
    const other = S.userById(r.fromId === me.id ? r.toId : r.fromId);
    const o = r.options[r.chosen];
    const starInputs = [5, 4, 3, 2, 1]
      .map((n) => `<input type="radio" id="star${n}" name="rating" value="${n}" ${n === 5 ? 'checked' : ''}><label for="star${n}" title="${n}점">★</label>`)
      .join('');
    return `
      <a class="back" href="#/my?tab=${r.fromId === me.id ? 'sent' : 'received'}">← 내 밥약</a>
      <section class="card narrow">
        <div class="card-head">${initial(other)}<div><strong>${esc(other.name)}</strong>님과의 밥약 어땠나요?
          <div class="sub">${fmtDate(o.date)} ${esc(slotText(o.slot))}</div></div></div>
        <form data-form="review" data-id="${esc(id)}" class="stack">
          <fieldset><legend>별점</legend><div class="stars-input">${starInputs}</div></fieldset>
          <fieldset><legend>좋았던 점 <span class="sub">(여러 개 골라도 돼요)</span></legend>
            <div class="checks">${S.REVIEW_TAGS.map((t) => `<label class="check"><input type="checkbox" name="tag" value="${esc(t)}"> ${esc(t)}</label>`).join('')}</div>
          </fieldset>
          <label>한 줄 후기 <span class="sub">(선택, ${S.REVIEW_COMMENT_MAX}자 이내)</span>
            <textarea name="comment" rows="3" maxlength="${S.REVIEW_COMMENT_MAX}" placeholder="다른 학생들에게 도움이 되는 후기를 남겨 주세요."></textarea></label>
          <button class="btn" type="submit">후기 남기기</button>
          <p class="note">후기는 ${esc(other.name)}님 프로필에 공개돼요. 다른 사람에게는 이름 대신 학과·학번만 보여요. 한 번 남긴 후기는 고칠 수 없어요.</p>
          <p class="note">약속에 안 나왔거나 불쾌한 일이 있었다면 후기 대신 프로필의 <b>신고하기</b>를 이용해 주세요.</p>
        </form>
      </section>`;
  }

  // ---------- 수요일 공강 커피 이벤트 ----------
  function eventBanner() {
    return `
      <a class="event-banner" href="#/event">
        <span class="event-icon" aria-hidden="true">☕</span>
        <span class="event-text">
          <strong>수요일 공강 밥약 이벤트</strong>
          <span>매주 수요일 13:00~15:00 전체 공강 시간에 밥약을 잡으면 커피 기프티콘 추첨에 자동 응모!</span>
        </span>
        <span class="event-go">자세히 →</span>
      </a>`;
  }

  function viewEvent() {
    const me = S.currentUser();
    const mine = me ? S.eventEntriesOf(me.id) : [];
    const myBox = !me
      ? '<p class="note">로그인하면 내 응모 내역을 볼 수 있어요.</p>'
      : mine.length
        ? `<p><strong>${mine.length}번 응모했어요.</strong></p><ul class="options">${mine
            .map((r) => {
              const other = S.userById(r.fromId === me.id ? r.toId : r.fromId);
              const o = r.options[r.chosen];
              return `<li>${fmtDate(o.date)} ${esc(slotText(o.slot))} · ${esc(other ? other.name : '')}님과 밥약</li>`;
            })
            .join('')}</ul>`
        : '<p class="note">아직 응모한 밥약이 없어요. 수요일 13:00~15:00로 밥약을 잡아 보세요!</p>';
    const seniors = S.publicSeniors().filter((x) => S.supportsEvent(x.profile)).length;
    return `
      <section class="event-hero">
        <div class="event-big" aria-hidden="true">☕</div>
        <h1>수요일 공강 밥약 이벤트</h1>
        <p>매주 수요일 <strong>13:00~15:00</strong>는 우리 학교 전체 공강 시간이에요.<br>이 시간에 밥약을 잡으면 커피 기프티콘 추첨에 자동으로 응모돼요.</p>
        <a class="btn" href="#/">공강 시간 가능한 선배 찾기</a>
      </section>
      <section class="card">
        <h2>참여 방법</h2>
        <ol class="steps">
          <li>선배 목록에서 <span class="event-chip inline-chip">☕ 수요일 공강 밥약 가능</span> 표시가 있는 선배를 찾아요. (지금 ${seniors}명)</li>
          <li>밥약 신청할 때 <strong>수요일</strong> 날짜와 <strong>13:00~15:00</strong> 시간대를 골라요. ☕ 표시가 붙어 있어요.</li>
          <li>선배가 그 일시로 수락하면 <strong>신청한 후배와 선배 모두</strong> 응모돼요.</li>
        </ol>
        <p class="note">밥약이 확정될 때마다 1번씩 응모돼요. 지금까지 전체 ${S.eventEntryCount()}건 응모됐어요.</p>
      </section>
      <section class="card">
        <h2>내 응모 내역</h2>
        ${myBox}
      </section>`;
  }

  // 앞으로 8주 안에서 선배가 가능한 요일에 해당하는 날짜들 (YYYY-MM-DD)
  const WEEKDAY = '일월화수목금토';
  function availableDates(profile) {
    const out = [];
    const d = new Date(S.today() + 'T00:00:00');
    for (let i = 0; i < 56; i++) {
      if (profile.days.includes(WEEKDAY[d.getDay()])) {
        out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      }
      d.setDate(d.getDate() + 1);
    }
    return out;
  }
  const monthKey = (iso) => iso.slice(0, 7);
  const monthLabel = (key) => `${Number(key.slice(5, 7))}월`;
  const dayLabel = (iso) => {
    const wd = WEEKDAY[new Date(iso + 'T00:00:00').getDay()];
    return `${Number(iso.slice(8, 10))}일 (${wd})${wd === S.EVENT.day ? ' ☕' : ''}`;
  };

  // 월을 고르면 그 달의 가능한 날짜만 일(日) 선택지에 채움
  function dayOptions(dates, month) {
    if (!month) return '<option value="">일</option>';
    return dates
      .filter((iso) => monthKey(iso) === month)
      .map((iso) => `<option value="${iso}">${dayLabel(iso)}</option>`)
      .join('');
  }

  function requestForm(id, profile) {
    const slotOpts = sortSlots(profile.slots)
      .map((s) => `<option value="${esc(s)}">${esc(slotText(s))}${s === S.EVENT.slot ? ' ☕ 수요일이면 이벤트' : ''}</option>`)
      .join('');
    const dates = availableDates(profile);
    const months = [...new Set(dates.map(monthKey))];
    const row = (i) => {
      const first = i === 0;
      const monthOpts =
        (first ? '' : '<option value="">선택 안 함</option>') +
        months.map((m) => `<option value="${m}">${monthLabel(m)}</option>`).join('');
      return `
      <div class="option-row">
        <label>희망 일시 ${i + 1}${first ? ' (필수)' : ' (선택)'}</label>
        <div class="date-row">
          <select data-month="${i}" aria-label="희망 월 ${i + 1}">${monthOpts}</select>
          <select name="date${i}" data-day="${i}" aria-label="희망 날짜 ${i + 1}" ${first ? 'required' : 'disabled'}>${dayOptions(dates, first ? months[0] : '')}</select>
          <select name="slot${i}" aria-label="희망 시간대 ${i + 1}" ${first ? '' : 'disabled'}>${slotOpts}</select>
        </div>
      </div>`;
    };
    if (!dates.length) return '<p class="note">선배가 가능한 요일이 아직 등록되지 않았어요.</p>';
    requestForm.dates = dates;
    return `
      <h2>밥약 신청하기</h2>
      <p class="sub">선배가 가능한 요일(${esc(profile.days.join(', '))})의 날짜만 보여요. 월과 일을 눌러 고르고, 후보를 최대 3개까지 넣을 수 있어요.</p>
      ${S.supportsEvent(profile)
        ? '<p class="event-note">☕ 이 선배는 수요일 13:00~15:00 공강 시간에 가능해요. 이 시간으로 확정되면 <a href="#/event">커피 기프티콘 이벤트</a>에 응모돼요!</p>'
        : ''}
      <form data-form="request" data-id="${esc(id)}" class="stack">
        ${row(0)}${row(1)}${row(2)}
        <label for="msg">한마디 (${S.MESSAGE_MAX}자 이내)</label>
        <textarea id="msg" name="message" maxlength="${S.MESSAGE_MAX}" rows="3" placeholder="어떤 이야기를 나누고 싶은지 적어 주세요."></textarea>
        <button class="btn" type="submit">신청 보내기</button>
        <p class="note">선배가 수락하면 서로의 연락처가 공개돼요. ${S.EXPIRE_DAYS}일 동안 응답이 없으면 자동으로 만료돼요.</p>
      </form>`;
  }

  // ---------- 내 밥약 ----------
  function viewMy(params) {
    const me = S.currentUser();
    const tab = params.get('tab') === 'sent' ? 'sent' : 'received';
    const { sent, received } = S.requestsOf(me.id);
    const list = tab === 'sent' ? sent : received;
    const pendingReceived = received.filter((r) => r.status === 'pending').length;
    const tabs = `
      <div class="tabs" role="tablist">
        <a role="tab" href="#/my?tab=received" class="${tab === 'received' ? 'active' : ''}">받은 신청${pendingReceived ? ` <span class="count">${pendingReceived}</span>` : ''}</a>
        <a role="tab" href="#/my?tab=sent" class="${tab === 'sent' ? 'active' : ''}">보낸 신청</a>
      </div>`;
    const empty =
      tab === 'sent'
        ? '<p class="empty">아직 보낸 신청이 없어요. <a href="#/">선배를 찾아보세요.</a></p>'
        : '<p class="empty">아직 받은 신청이 없어요. <a href="#/profile">선배 프로필을 공개</a>하면 후배들이 신청할 수 있어요.</p>';
    return `<h1>내 밥약</h1>${tabs}<div class="stack">${list.length ? list.map((r) => requestCard(r, tab)).join('') : empty}</div>`;
  }

  function requestCard(r, tab) {
    const other = S.userById(tab === 'sent' ? r.toId : r.fromId);
    if (!other) return '';
    const coffee = (o) => (S.isEventOption(o) ? ' ☕' : '');
    const options = r.options
      .map((o, i) => `<li class="${r.chosen === i ? 'chosen' : ''}">${fmtDate(o.date)} ${esc(slotText(o.slot))}${coffee(o)}${r.chosen === i ? ' · 확정' : ''}</li>`)
      .join('');
    let eventLine = '';
    if (r.status === 'accepted' && S.isEventOption(r.options[r.chosen])) {
      eventLine = '<p class="event-note">☕ 수요일 공강 밥약이라 커피 기프티콘 이벤트에 응모됐어요!</p>';
    } else if (r.status === 'pending' && r.options.some(S.isEventOption)) {
      eventLine = `<p class="event-note">${tab === 'received' ? '☕ 표시된 일시로 수락하면' : '선배가 ☕ 표시된 일시로 수락하면'} 두 사람 모두 커피 기프티콘 이벤트에 응모돼요.</p>`;
    }
    let body = '';
    if (r.status === 'accepted') {
      body = `<div class="contact"><strong>${esc(other.name)}님 연락처</strong><span>${esc(other.contact || '등록된 연락처가 없어요.')}</span></div>
              <p class="note">첫 만남은 학생식당 등 교내의 사람이 많은 곳에서 하는 걸 권해요.</p>`;
    } else if (r.status === 'pending' && tab === 'received') {
      body = `
        <form data-form="respond" data-id="${esc(r.id)}" class="stack">
          <fieldset><legend>확정할 일시</legend>
            ${r.options.map((o, i) => `<label class="radio"><input type="radio" name="chosen" value="${i}" ${i === 0 ? 'checked' : ''}> ${fmtDate(o.date)} ${esc(slotText(o.slot))}${coffee(o)}</label>`).join('')}
          </fieldset>
          <div class="inline">
            <button class="btn" type="submit" name="decision" value="accept">수락</button>
            <button class="btn ghost" type="button" data-action="reject" data-id="${esc(r.id)}">거절</button>
          </div>
        </form>`;
    } else if (r.status === 'pending' && tab === 'sent') {
      body = `<div class="inline"><button class="btn ghost" type="button" data-action="cancel" data-id="${esc(r.id)}">신청 취소</button>
              <span class="note">${S.EXPIRE_DAYS}일 안에 응답이 없으면 자동으로 만료돼요.</span></div>`;
    }
    return `
      <article class="card request">
        <div class="card-head">${initial(other)}
          <div class="grow"><strong>${esc(other.name)}</strong> <span class="sub">${userLine(other)}</span>
            <div class="sub">${tab === 'sent' ? '보낸' : '받은'} 신청 · ${timeAgo(r.createdAt)}</div></div>
          ${badge(r.status)}
        </div>
        <ul class="options">${options}</ul>
        ${eventLine}
        ${r.message ? `<blockquote>${esc(r.message)}</blockquote>` : ''}
        ${body}
        ${reviewAction(r)}
        ${chatButton(r)}
      </article>`;
  }

  // ---------- 신청별 대화 ----------
  function chatButton(r) {
    const me = S.currentUser();
    const count = S.messagesOf(r.id).length;
    if (!S.canChat(r) && !count) return '';
    const unread = S.unreadMessages(r.id, me.id);
    const label = S.canChat(r) ? '💬 대화하기' : '💬 지난 대화 보기';
    return `<a class="btn ghost chat-btn" href="#/chat/${esc(r.id)}">${label}${unread ? ` <span class="count">${unread}</span>` : ''}</a>`;
  }

  function msgTime(ts) {
    const d = new Date(ts);
    const hm = `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
    return new Date().toDateString() === d.toDateString() ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
  }

  function viewChat(id) {
    const me = S.currentUser();
    const r = S.requestById(id);
    if (!S.isParticipant(r, me.id)) {
      return '<div class="card"><p>볼 수 없는 대화예요.</p><a class="btn ghost" href="#/my">내 밥약으로</a></div>';
    }
    const other = S.userById(r.fromId === me.id ? r.toId : r.fromId);
    const tab = r.fromId === me.id ? 'sent' : 'received';
    const msgs = S.messagesOf(id);
    S.markMessagesRead(id, me.id);
    const bubbles = msgs.length
      ? msgs
          .map((m) => {
            const mine = m.fromId === me.id;
            return `<div class="bubble-row ${mine ? 'mine' : ''}">
                ${mine ? '' : initial(other)}
                <div class="bubble">${esc(m.text)}</div>
                <span class="bubble-time">${msgTime(m.createdAt)}</span>
              </div>`;
          })
          .join('')
      : `<p class="empty">아직 주고받은 메시지가 없어요.<br>${tab === 'received' ? '신청해 준 후배에게' : '선배에게'} 먼저 인사해 보세요 👋</p>`;
    const composer = S.canChat(r)
      ? `<form data-form="chat" data-id="${esc(id)}" class="composer">
           <textarea name="text" rows="1" maxlength="${S.MESSAGE_TEXT_MAX}" placeholder="메시지를 입력하세요 (Enter로 보내기)" aria-label="메시지" required></textarea>
           <button class="btn" type="submit">보내기</button>
         </form>`
      : '<p class="note center">끝난 신청이라 메시지를 보낼 수 없어요.</p>';
    return `
      <a class="back" href="#/my?tab=${tab}">← 내 밥약</a>
      <section class="card chat">
        <div class="card-head chat-head">${initial(other)}
          <div class="grow"><strong>${esc(other.name)}</strong> <span class="sub">${userLine(other)}</span>
            <div class="sub">${tab === 'sent' ? '내가 보낸' : '내가 받은'} 밥약 신청</div></div>
          ${badge(r.status)}
        </div>
        <div class="messages" id="messages">${bubbles}</div>
        ${composer}
        ${dutchPayCard({ people: 2, chatId: S.canChat(r) ? id : '' })}
        <p class="note">연락처는 밥약이 수락되면 공개돼요. 그 전에는 여기서 편하게 이야기하세요.</p>
      </section>`;
  }

  // ---------- 내 프로필 ----------
  function viewProfile() {
    const me = S.currentUser();
    const p = S.getProfile(me.id) || { bio: '', days: [], slots: [], isPublic: false };
    const check = (name, value, label, on) =>
      `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
    return `
      <h1>내 프로필</h1>
      <section class="card">
        <h2>기본 정보</h2>
        <form data-form="user" class="stack">
          <label>이름<input name="name" value="${esc(me.name)}" required></label>
          <div class="inline two">
            <label>학과${deptSelect(me.dept)}</label>
            <label>학번 (입학년도 두 자리)<input name="year" value="${esc(me.year)}" inputmode="numeric" maxlength="2" required></label>
          </div>
          <label>연락처 <span class="sub">(밥약이 수락된 상대에게만 보여요)</span><input name="contact" value="${esc(me.contact)}" placeholder="예: 카카오톡 오픈채팅 링크 또는 인스타그램 @아이디"></label>
          <button class="btn" type="submit">기본 정보 저장</button>
        </form>
      </section>
      <section class="card">
        <h2>선배 프로필</h2>
        <p class="sub">공개하면 후배들이 목록에서 보고 밥약을 신청할 수 있어요.</p>
        <form data-form="senior" class="stack">
          <label class="switch"><input type="checkbox" name="isPublic" ${p.isPublic ? 'checked' : ''}> 선배 프로필 공개하기</label>
          <label>자기소개 (${S.BIO_MAX}자 이내)<textarea name="bio" rows="4" maxlength="${S.BIO_MAX}" placeholder="전공, 동아리, 나눌 수 있는 이야기를 적어 주세요.">${esc(p.bio)}</textarea></label>
          <fieldset><legend>가능한 요일</legend><div class="checks">${S.DAYS.map((d) => check('days', d, d, p.days.includes(d))).join('')}</div></fieldset>
          <fieldset><legend>가능한 시간대</legend><div class="checks">${S.SLOTS.map((s) => check('slots', s.id, s.label, p.slots.includes(s.id))).join('')}</div></fieldset>
          <button class="btn" type="submit">선배 프로필 저장</button>
        </form>
      </section>
      <section class="card">${mannerBlock(me.id, '아직 받은 후기가 없어요. 밥약이 끝나면 상대가 후기를 남길 수 있어요.')}</section>
      <p class="quiet center"><button type="button" class="link-btn" data-action="reset">데모 데이터 초기화</button></p>`;
  }

  // ---------- 알림 ----------
  function viewNotifications() {
    const me = S.currentUser();
    const list = S.notificationsOf(me.id);
    const html = list.length
      ? `<ul class="notifs">${list
          .map((n) => `<li class="${n.read ? '' : 'unread'}"><a href="${esc(n.link)}">${esc(n.text)}</a><span class="sub">${timeAgo(n.createdAt)}</span></li>`)
          .join('')}</ul>`
      : '<p class="empty">새 알림이 없어요.</p>';
    S.markAllRead(me.id);
    return `<h1>알림</h1>${html}`;
  }

  // ---------- 로그인 / 가입 ----------
  function viewLogin(params) {
    const next = params.get('next') || '#/';
    return `
      <section class="card narrow">
        <h1>로그인</h1>
        <form data-form="login" data-next="${esc(next)}" class="stack">
          <label>아이디<input name="username" autocomplete="username" required></label>
          <label>비밀번호<input name="password" type="password" autocomplete="current-password" required></label>
          <button class="btn" type="submit">로그인</button>
        </form>
        <p class="center sub">처음이신가요? <a href="#/signup?next=${encodeURIComponent(next)}">회원가입</a></p>
      </section>
      <section class="card narrow">
        <h2>데모 계정으로 둘러보기</h2>
        <p class="sub">한 브라우저에서 계정을 바꿔 가며 신청 → 수락 흐름을 확인할 수 있어요.</p>
        <div class="inline wrap">
          <button class="btn ghost" type="button" data-action="demo" data-id="u_j1" data-next="${esc(next)}">후배로 체험 (박정환, 지능형시스템공학과 26학번)</button>
          <button class="btn ghost" type="button" data-action="demo" data-id="u_s1" data-next="${esc(next)}">선배로 체험 (이효민, 지능형시스템공학과 20학번)</button>
        </div>
      </section>`;
  }

  function viewSignup(params) {
    const next = params.get('next') || '#/';
    return `
      <section class="card narrow">
        <h1>회원가입</h1>
        <form data-form="signup" data-next="${esc(next)}" class="stack">
          <label>아이디 <span class="sub">(영문, 숫자, _ 3~20자)</span><input name="username" autocomplete="username" required></label>
          <label>비밀번호 <span class="sub">(4자 이상)</span><input name="password" type="password" autocomplete="new-password" required></label>
          <label>이름<input name="name" required></label>
          <div class="inline two">
            <label>학과${deptSelect('')}</label>
            <label>학번<input name="year" placeholder="25" inputmode="numeric" maxlength="2" required></label>
          </div>
          <label>연락처 <span class="sub">(수락된 상대에게만 공개)</span><input name="contact" placeholder="예: 카카오톡 오픈채팅 링크 또는 인스타그램 @아이디"></label>
          <button class="btn" type="submit">가입하기</button>
          <p class="note">데이터는 이 브라우저에만 저장돼요. 실제 비밀번호는 쓰지 마세요.</p>
        </form>
      </section>`;
  }

  // ---------- 라우터 ----------
  function route() {
    S.expireOld();
    const [path, query] = location.hash.replace(/^#/, '').split('?');
    const parts = (path || '/').split('/').filter(Boolean);
    const params = new URLSearchParams(query || '');
    const me = S.currentUser();
    const needsLogin = ['my', 'profile', 'notifications', 'chat', 'review'];

    if (needsLogin.includes(parts[0]) && !me) {
      location.replace('#/login?next=' + encodeURIComponent(location.hash));
      return;
    }

    let html;
    let active = parts[0] || 'list';
    switch (parts[0]) {
      case undefined: html = viewList('seniors'); break;
      case 'friends': html = viewList('friends'); active = 'friends'; break;
      case 'senior': html = viewSenior(parts[1]); active = 'list'; break;
      case 'my': html = viewMy(params); break;
      case 'profile': html = viewProfile(); break;
      case 'notifications': html = viewNotifications(); break;
      case 'event': html = viewEvent(); break;
      case 'chat': html = viewChat(parts[1]); active = 'my'; break;
      case 'review': html = viewReview(parts[1]); active = 'my'; break;
      case 'login': html = viewLogin(params); break;
      case 'signup': html = viewSignup(params); active = 'login'; break;
      default: html = '<div class="card"><p>없는 페이지예요.</p><a class="btn ghost" href="#/">홈으로</a></div>';
    }
    app.innerHTML = html;
    renderNav(active);
    renderResults();
    if (window.I18n) window.I18n.apply();
    window.scrollTo(0, 0);
    scrollChatToBottom();
  }
  window.rerenderApp = route;

  function scrollChatToBottom() {
    const box = document.getElementById('messages');
    if (box) box.scrollTop = box.scrollHeight;
  }

  // ---------- 이벤트 ----------
  // 대화 입력창: Enter로 보내기, Shift+Enter는 줄바꿈 (한글 조합 중에는 보내지 않음)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    const box = e.target.closest('.composer textarea');
    if (!box) return;
    e.preventDefault();
    box.form.requestSubmit();
  });

  // 신청 폼: 월을 바꾸면 일 선택지를 다시 채우고, '선택 안 함'이면 일·시간대를 끔
  document.addEventListener('change', (e) => {
    const i = e.target.dataset.month;
    if (i == null) return;
    const form = e.target.form;
    const day = form.querySelector(`[data-day="${i}"]`);
    const slot = form.querySelector(`[name="slot${i}"]`);
    const month = e.target.value;
    day.innerHTML = dayOptions(requestForm.dates || [], month);
    day.disabled = !month;
    slot.disabled = !month;
    if (window.I18n) window.I18n.apply(day);
  });

  document.addEventListener('input', (e) => {
    const dutchBox = e.target.closest('.dutch-body');
    if (dutchBox) {
      updateDutch(dutchBox);
      return;
    }
    const map = { 'f-q': 'q', 'f-dept': 'dept', 'f-day': 'day', 'f-slot': 'slot' };
    if (map[e.target.id]) {
      filters[map[e.target.id]] = e.target.value;
      renderResults();
    }
  });

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, id, next } = el.dataset;
    if (action === 'menu-day') {
      const card = el.closest('.cafeteria');
      card.querySelectorAll('.day-tab').forEach((t) => {
        t.classList.toggle('active', t === el);
        t.setAttribute('aria-selected', t === el);
      });
      card.querySelectorAll('.menu-panel').forEach((p) => (p.hidden = p.dataset.menuDay !== el.dataset.day));
      return;
    }
    if (action === 'dutch-add') {
      const box = el.closest('.dutch-body');
      const totalInput = box.querySelector('[name=dutchTotal]');
      totalInput.value = (Number(totalInput.value) || 0) + Number(el.dataset.amount || 0);
      updateDutch(box);
      return;
    }
    if (action === 'dutch-clear') {
      const box = el.closest('.dutch-body');
      box.querySelector('[name=dutchTotal]').value = '';
      box.querySelector('[name=dutchPeople]').value = 2;
      box.querySelector('[name=dutchMemo]').value = '';
      updateDutch(box);
      return;
    }
    if (action === 'copy-dutch') {
      const box = el.closest('.dutch-body');
      const { total, people, memo } = readDutch(box);
      const text = dutchText(total, people, memo);
      if (!text) return toast('총 금액과 2명 이상 인원을 입력해 주세요.');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => toast('엔빵 결과를 복사했어요!')).catch(() => toast(text));
      } else {
        toast(text);
      }
      return;
    }
    if (action === 'send-dutch') {
      const box = el.closest('.dutch-body');
      const { total, people, memo } = readDutch(box);
      const text = dutchText(total, people, memo);
      if (!text) return toast('총 금액과 2명 이상 인원을 입력해 주세요.');
      const err = S.sendMessage(box.dataset.chat, text);
      toast(err || '엔빵 결과를 대화방에 보냈어요.');
      return route();
    }
    let err = null;
    switch (action) {
      case 'logout':
        S.logout();
        toast('로그아웃했어요.');
        go('#/');
        return;
      case 'demo':
        S.loginAs(id);
        toast(`${S.userById(id).name}님으로 로그인했어요.`);
        go(next || '#/');
        return;
      case 'reject':
        if (!confirm('이 신청을 거절할까요?')) return;
        err = S.respond(id, false);
        if (!err) toast('신청을 거절했어요.');
        break;
      case 'cancel':
        if (!confirm('신청을 취소할까요?')) return;
        err = S.cancel(id);
        if (!err) toast('신청을 취소했어요.');
        break;
      case 'report': {
        const reason = prompt('신고 사유를 적어 주세요.');
        if (!reason || !reason.trim()) return;
        S.report(id, reason);
        toast('신고가 접수됐어요.');
        return;
      }
      case 'block':
        if (!confirm('차단하면 서로의 목록에서 보이지 않고, 진행 중인 신청은 취소돼요. 차단할까요?')) return;
        S.block(id);
        toast('차단했어요.');
        go('#/');
        return;
      case 'reset':
        if (!confirm('모든 데이터를 처음 상태로 되돌릴까요? 가입한 계정과 신청 내역이 지워져요.')) return;
        S.reset();
        toast('데모 데이터를 초기화했어요.');
        go('#/');
        return;
      default:
        return;
    }
    if (err) toast(err);
    route();
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const d = formData(form);
    let err = null;
    switch (form.dataset.form) {
      case 'login':
        err = await S.login(d.username || '', d.password || '');
        if (!err) return go(form.dataset.next || '#/');
        break;
      case 'signup':
        err = await S.signup({
          username: d.username || '', password: d.password || '', name: d.name || '',
          dept: d.dept, year: (d.year || '').trim(), contact: d.contact || '',
        });
        if (!err) {
          toast('가입을 환영해요!');
          return go(form.dataset.next || '#/');
        }
        break;
      case 'request': {
        const options = [0, 1, 2]
          .filter((i) => d['date' + i])
          .map((i) => ({ date: d['date' + i], slot: d['slot' + i] }));
        err = S.createRequest(form.dataset.id, options, d.message || '');
        if (!err) {
          toast('밥약 신청을 보냈어요!');
          return go('#/my?tab=sent');
        }
        break;
      }
      case 'chat':
        err = S.sendMessage(form.dataset.id, d.text || '');
        if (!err) {
          route();
          document.querySelector('.composer textarea')?.focus();
          return;
        }
        break;
      case 'review': {
        const r = S.requestById(form.dataset.id);
        err = S.createReview(form.dataset.id, { rating: Number(d.rating), tags: asArray(d.tag), comment: d.comment || '' });
        if (!err) {
          toast('후기를 남겼어요. 고마워요! ⭐');
          return go(`#/my?tab=${r.fromId === S.currentUser().id ? 'sent' : 'received'}`);
        }
        break;
      }
      case 'respond':
        err = S.respond(form.dataset.id, true, Number(d.chosen));
        if (!err) {
          toast('밥약을 수락했어요! 연락처가 공개됐어요.');
          return route();
        }
        break;
      case 'user':
        err = S.updateUser({ name: d.name || '', dept: d.dept, year: (d.year || '').trim(), contact: d.contact || '' });
        if (!err) toast('기본 정보를 저장했어요.');
        break;
      case 'senior':
        err = S.saveProfile({
          bio: d.bio || '', days: asArray(d.days), slots: asArray(d.slots), isPublic: 'isPublic' in d,
        });
        if (!err) toast('선배 프로필을 저장했어요.');
        break;
    }
    if (err) toast(err);
  });

  window.addEventListener('hashchange', route);
  route();
})();
