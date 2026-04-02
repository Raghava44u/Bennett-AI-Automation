/* ===================================================
   SoAI Dashboard — Bennett University
   script.js · API-connected · Vanilla JS
   =================================================== */

'use strict';

// ═══════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════
const API_BASE = 'http://localhost:3001/api';

// ═══════════════════════════════════════════════
// API CLIENT
// Central fetch wrapper with error handling
// ═══════════════════════════════════════════════
const api = {
  async request(method, path, body = null) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts.body = JSON.stringify(body);

    try {
      const res = await fetch(`${API_BASE}${path}`, opts);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      return json;
    } catch (err) {
      if (err instanceof TypeError && err.message.includes('fetch')) {
        throw new Error('Cannot reach the backend server. Is it running on port 3001?');
      }
      throw err;
    }
  },

  get:    (path)        => api.request('GET',    path),
  post:   (path, body)  => api.request('POST',   path, body),
  put:    (path, body)  => api.request('PUT',    path, body),
  delete: (path)        => api.request('DELETE', path),
};

// ═══════════════════════════════════════════════
// APP STATE
// ═══════════════════════════════════════════════
const state = {
  currentPage:    'dashboard',
  filterPlatform: '',
  filterPillar:   '',
  filterStatus:   '',
  viewMode:       'table',
  calYear:        new Date().getFullYear(),
  calMonth:       new Date().getMonth(),
  selectedPost:   null,
  posts:          [],           // ← populated from API
  stats:          {},
  loading:        false,
};

// ═══════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  initNavigation();
  initSidebar();
  initTopbar();
  initModals();
  initCalendar();
  initPostFilters();
  initViewToggle();
  initDrawer();
  initSearch();

  // Boot sequence: load data then render dashboard
  loadInitialData();
});

async function loadInitialData() {
  try {
    await Promise.all([fetchPosts(), fetchStats()]);
    initDashboard();
  } catch (err) {
    showToast('⚠️ ' + err.message, 'error');
    // Render empty state so UI doesn't hang
    initDashboard();
  }
}

// ═══════════════════════════════════════════════
// DATA FETCHING
// ═══════════════════════════════════════════════

/** Fetch all posts from the API and store in state.posts */
async function fetchPosts(filters = {}) {
  const params = new URLSearchParams();
  if (filters.platform) params.set('platform', filters.platform);
  if (filters.pillar)   params.set('pillar',   filters.pillar);
  if (filters.status)   params.set('status',   filters.status);
  if (filters.search)   params.set('search',   filters.search);

  const query = params.toString() ? `?${params}` : '';
  const json = await api.get(`/posts${query}`);
  state.posts = json.data;
  return state.posts;
}

/** Fetch aggregated stats from the API */
async function fetchStats() {
  const json = await api.get('/posts/stats');
  state.stats = json.data;
  return state.stats;
}

// ═══════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════
function initNavigation() {
  document.querySelectorAll('.nav-item:not(.disabled)').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const page = item.dataset.page;
      if (page) navigateTo(page);
    });
  });
}

function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.remove('hidden');

  const navItem = document.querySelector(`[data-page="${page}"]`);
  if (navItem) navItem.classList.add('active');

  const labels = { dashboard: 'Dashboard', calendar: 'Calendar', posts: 'Post Manager', settings: 'Settings' };
  document.getElementById('breadcrumb').textContent = labels[page] || page;

  state.currentPage = page;
  document.getElementById('sidebar').classList.remove('mobile-open');

  if (page === 'posts')    renderPostsPage();
  if (page === 'calendar') renderCalendar();
}

// ═══════════════════════════════════════════════
// SIDEBAR
// ═══════════════════════════════════════════════
function initSidebar() {
  const toggle      = document.getElementById('sidebarToggle');
  const sidebar     = document.getElementById('sidebar');
  const mainWrapper = document.getElementById('mainWrapper');

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    mainWrapper.classList.toggle('expanded');
  });

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    sidebar.classList.toggle('mobile-open');
  });

  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768) {
      if (!sidebar.contains(e.target) && !document.getElementById('mobileMenuBtn').contains(e.target)) {
        sidebar.classList.remove('mobile-open');
      }
    }
  });
}

// ═══════════════════════════════════════════════
// TOPBAR
// ═══════════════════════════════════════════════
function initTopbar() {
  const avatarBtn       = document.getElementById('avatarBtn');
  const profileDropdown = document.getElementById('profileDropdown');
  const notifBtn        = document.getElementById('notifBtn');
  const notifPanel      = document.getElementById('notifPanel');

  avatarBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    profileDropdown.classList.toggle('open');
    notifPanel.classList.remove('open');
  });

  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    notifPanel.classList.toggle('open');
    profileDropdown.classList.remove('open');
  });

  document.addEventListener('click', () => {
    profileDropdown.classList.remove('open');
    notifPanel.classList.remove('open');
  });
}

// ═══════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════
function initDashboard() {
  renderStats();
  renderActivityFeed();
  renderPlatformDonut();
  renderPillarList();
}

function renderStats() {
  const s = state.stats;
  // Remove skeleton immediately
  document.querySelectorAll('.skeleton-card').forEach(c => c.classList.remove('skeleton-card'));

  animateCount('statTotal',  Number(s.total    || 0));
  animateCount('statDrafts', Number(s.drafts   || 0));
  animateCount('statReady',  Number(s.ready    || 0));
  animateCount('statWeek',   Number(s.this_week || 0));
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let count = 0;
  const duration = 800;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    count = Math.min(count + step, target);
    el.textContent = Math.floor(count);
    if (count >= target) clearInterval(timer);
  }, 16);
}

function renderActivityFeed() {
  const list   = document.getElementById('activityList');
  const recent = [...state.posts]
    .sort((a, b) => new Date(b.date || b.created_at) - new Date(a.date || a.created_at))
    .slice(0, 6);

  if (!recent.length) {
    list.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted); font-size:13px;">No posts yet — create your first one!</div>`;
    return;
  }

  list.innerHTML = recent.map(post => `
    <div class="activity-item" onclick="openDrawer(${post.id})">
      <div class="activity-platform-icon ${post.platform === 'Instagram' ? 'ig' : 'li'}">
        ${post.platform === 'Instagram' ? 'IG' : 'in'}
      </div>
      <div class="activity-info">
        <div class="activity-title">${escapeHtml(post.title)}</div>
        <div class="activity-meta">
          <span>${post.pillar}</span>
          <span>·</span>
          <span>${formatDate(post.date)}</span>
        </div>
      </div>
      <div class="activity-right">
        <span class="status-badge status-${post.status.toLowerCase()}">${post.status}</span>
      </div>
    </div>
  `).join('');
}

function renderPlatformDonut() {
  const ig    = state.posts.filter(p => p.platform === 'Instagram').length;
  const li    = state.posts.filter(p => p.platform === 'LinkedIn').length;
  const total = state.posts.length;

  document.getElementById('legendIg').textContent    = `${ig} posts`;
  document.getElementById('legendLi').textContent    = `${li} posts`;
  document.getElementById('donutTotal').textContent  = total;

  if (total === 0) return;

  const circumference = 2 * Math.PI * 45;
  const igDash = circumference * (ig / total);
  const liDash = circumference * (li / total);

  setTimeout(() => {
    const donutIg = document.getElementById('donutIg');
    const donutLi = document.getElementById('donutLi');
    if (donutIg) {
      donutIg.style.strokeDasharray  = `${igDash} ${circumference - igDash}`;
      donutIg.style.transition       = 'stroke-dasharray 1s ease';
    }
    if (donutLi) {
      donutLi.style.strokeDasharray  = `${liDash} ${circumference - liDash}`;
      donutLi.style.strokeDashoffset = `-${igDash}`;
      donutLi.style.transition       = 'stroke-dasharray 1s ease, stroke-dashoffset 1s ease';
    }
  }, 300);
}

function renderPillarList() {
  const pillars = {};
  state.posts.forEach(p => { pillars[p.pillar] = (pillars[p.pillar] || 0) + 1; });
  const max = Math.max(...Object.values(pillars), 1);
  const colors = {
    Education: '#818cf8', Research: '#c084fc', Community: '#10b981',
    Career: '#f59e0b',    Innovation: '#3b82f6',
  };

  const list = document.getElementById('pillarList');
  if (!Object.keys(pillars).length) {
    list.innerHTML = `<div style="font-size:12px; color:var(--text-muted);">No data yet</div>`;
    return;
  }

  list.innerHTML = Object.entries(pillars)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => `
      <div class="pillar-item">
        <span class="pillar-name">${name}</span>
        <div class="pillar-bar-wrap">
          <div class="pillar-bar" style="width:0%; background:${colors[name] || '#818cf8'}"
               data-width="${(count / max) * 100}%"></div>
        </div>
        <span class="pillar-count">${count}</span>
      </div>
    `).join('');

  setTimeout(() => {
    document.querySelectorAll('.pillar-bar').forEach(bar => {
      bar.style.width = bar.dataset.width;
    });
  }, 200);
}

// ═══════════════════════════════════════════════
// CALENDAR
// ═══════════════════════════════════════════════
function initCalendar() {
  renderCalendar();

  document.getElementById('calPrev').addEventListener('click', () => {
    state.calMonth--;
    if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
    renderCalendar();
  });
  document.getElementById('calNext').addEventListener('click', () => {
    state.calMonth++;
    if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
    renderCalendar();
  });

  document.getElementById('calDayClose').addEventListener('click', () => closeModal('calDayOverlay'));
  document.getElementById('calDayOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('calDayOverlay')) closeModal('calDayOverlay');
  });
}

function renderCalendar() {
  const months = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];
  document.getElementById('calMonthLabel').textContent = `${months[state.calMonth]} ${state.calYear}`;

  const grid       = document.getElementById('calGrid');
  const firstDay   = new Date(state.calYear, state.calMonth, 1).getDay();
  const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
  const today      = new Date();

  // Build post map
  const postMap = {};
  state.posts.forEach(p => {
    if (!p.date) return;
    const d = new Date(p.date);
    if (d.getFullYear() === state.calYear && d.getMonth() === state.calMonth) {
      const day = d.getDate();
      postMap[day] = postMap[day] || [];
      postMap[day].push(p);
    }
  });

  let html = '';
  for (let i = 0; i < firstDay; i++) {
    html += `<div class="cal-day empty"><span class="cal-day-num">·</span></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday  = (d === today.getDate() && state.calMonth === today.getMonth() && state.calYear === today.getFullYear());
    const posts    = postMap[d] || [];
    const hasPosts = posts.length > 0;

    html += `
      <div class="cal-day ${isToday ? 'today' : ''} ${hasPosts ? 'has-posts' : ''}"
        ${hasPosts ? `onclick="openCalDay(${d})"` : ''}>
        <span class="cal-day-num">${d}</span>
        ${hasPosts ? `<span class="cal-posts-count">${posts.length}</span>` : ''}
      </div>`;
  }
  grid.innerHTML = html;
}

function openCalDay(day) {
  const months = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];
  const posts = state.posts.filter(p => {
    if (!p.date) return false;
    const d = new Date(p.date);
    return d.getDate() === day && d.getMonth() === state.calMonth && d.getFullYear() === state.calYear;
  });

  document.getElementById('calDayTitle').textContent = `${months[state.calMonth]} ${day}`;
  document.getElementById('calDayCount').textContent = `${posts.length} post${posts.length !== 1 ? 's' : ''} scheduled`;

  document.getElementById('calDayBody').innerHTML = posts.map(p => `
    <div class="activity-item" onclick="openDrawer(${p.id}); closeModal('calDayOverlay');"
         style="border:1px solid var(--border); border-radius:12px; margin-bottom:8px;">
      <div class="activity-platform-icon ${p.platform === 'Instagram' ? 'ig' : 'li'}">
        ${p.platform === 'Instagram' ? 'IG' : 'in'}
      </div>
      <div class="activity-info">
        <div class="activity-title">${escapeHtml(p.title)}</div>
        <div class="activity-meta"><span>${p.platform}</span><span>·</span><span>${p.pillar}</span></div>
      </div>
      <span class="status-badge status-${p.status.toLowerCase()}">${p.status}</span>
    </div>
  `).join('');

  openModal('calDayOverlay');
}

// ═══════════════════════════════════════════════
// POSTS PAGE
// ═══════════════════════════════════════════════
function renderPostsPage() {
  applyFilters();
}

function initPostFilters() {
  document.getElementById('filterPlatform').addEventListener('change', e => { state.filterPlatform = e.target.value; applyFilters(); });
  document.getElementById('filterPillar').addEventListener('change',   e => { state.filterPillar   = e.target.value; applyFilters(); });
  document.getElementById('filterStatus').addEventListener('change',   e => { state.filterStatus   = e.target.value; applyFilters(); });
  document.getElementById('clearFilters').addEventListener('click', clearFilters);
}

function applyFilters() {
  let filtered = [...state.posts];
  if (state.filterPlatform) filtered = filtered.filter(p => p.platform === state.filterPlatform);
  if (state.filterPillar)   filtered = filtered.filter(p => p.pillar   === state.filterPillar);
  if (state.filterStatus)   filtered = filtered.filter(p => p.status   === state.filterStatus);

  const count = document.getElementById('filterCount');
  count.textContent = filtered.length !== state.posts.length
    ? `${filtered.length} of ${state.posts.length} posts`
    : `${state.posts.length} posts`;

  if (state.viewMode === 'table') renderTable(filtered);
  else renderCards(filtered);
}

function clearFilters() {
  state.filterPlatform = '';
  state.filterPillar   = '';
  state.filterStatus   = '';
  ['filterPlatform','filterPillar','filterStatus'].forEach(id => {
    document.getElementById(id).value = '';
  });
  applyFilters();
}

function renderTable(posts) {
  const tbody = document.getElementById('postsTableBody');
  if (!posts.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-muted);">No posts match your filters</td></tr>`;
    return;
  }
  tbody.innerHTML = posts.map(post => `
    <tr onclick="openDrawer(${post.id})">
      <td class="post-title-cell">${escapeHtml(post.title)}</td>
      <td><span class="platform-badge ${post.platform === 'Instagram' ? 'ig' : 'li'}">${post.platform === 'Instagram' ? '📷' : '💼'} ${post.platform}</span></td>
      <td><span class="pillar-tag">${post.pillar}</span></td>
      <td><span class="status-badge status-${post.status.toLowerCase()}">${post.status}</span></td>
      <td>${formatDate(post.date)}</td>
      <td>
        <div style="display:flex;gap:6px;align-items:center;" onclick="event.stopPropagation()">
          <button class="action-btn" onclick="openDrawer(${post.id})">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg> View
          </button>
          <button class="action-btn" style="color:var(--red);border-color:rgba(239,68,68,0.2);"
                  onclick="deletePostById(${post.id})">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderCards(posts) {
  const grid = document.getElementById('postsCardGrid');
  if (!posts.length) {
    grid.innerHTML = `<div style="text-align:center;padding:60px;color:var(--text-muted);grid-column:1/-1;">No posts match your filters</div>`;
    return;
  }
  grid.innerHTML = posts.map(post => `
    <div class="post-card" onclick="openDrawer(${post.id})">
      <div class="post-card-top">
        <div class="post-card-title">${escapeHtml(post.title)}</div>
        <span class="status-badge status-${post.status.toLowerCase()}">${post.status}</span>
      </div>
      <div class="post-card-meta">
        <span class="platform-badge ${post.platform === 'Instagram' ? 'ig' : 'li'}">${post.platform === 'Instagram' ? '📷' : '💼'} ${post.platform}</span>
        <span class="pillar-tag">${post.pillar}</span>
      </div>
      <div class="post-card-footer">
        <span class="post-card-date">${formatDate(post.date)}</span>
        <div style="display:flex;gap:6px;" onclick="event.stopPropagation()">
          <button class="action-btn" onclick="openDrawer(${post.id})">View →</button>
          <button class="action-btn" style="color:var(--red);border-color:rgba(239,68,68,0.2);"
                  onclick="deletePostById(${post.id})">✕</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ═══════════════════════════════════════════════
// DELETE POST
// ═══════════════════════════════════════════════
async function deletePostById(id) {
  if (!confirm('Delete this post? This cannot be undone.')) return;
  try {
    await api.delete(`/posts/${id}`);
    state.posts = state.posts.filter(p => p.id !== id);
    showToast('Post deleted', 'success');
    applyFilters();
    renderActivityFeed();
    renderPlatformDonut();
    renderPillarList();
    await fetchStats();
    renderStats();
  } catch (err) {
    showToast('Delete failed: ' + err.message, 'error');
  }
}

// ═══════════════════════════════════════════════
// UPDATE POST STATUS
// ═══════════════════════════════════════════════
async function updatePostStatus(id, status) {
  try {
    const json = await api.put(`/posts/${id}`, { status });
    // Update local state
    const idx = state.posts.findIndex(p => p.id === id);
    if (idx !== -1) state.posts[idx] = json.data;
    showToast(`Status updated to ${status}`, 'success');
    applyFilters();
    await fetchStats();
    renderStats();
  } catch (err) {
    showToast('Update failed: ' + err.message, 'error');
  }
}

// ═══════════════════════════════════════════════
// VIEW TOGGLE
// ═══════════════════════════════════════════════
function initViewToggle() {
  document.getElementById('tableViewBtn').addEventListener('click', () => setView('table'));
  document.getElementById('cardViewBtn').addEventListener('click',  () => setView('card'));
}

function setView(mode) {
  state.viewMode = mode;
  document.getElementById('tableView').classList.toggle('hidden', mode !== 'table');
  document.getElementById('cardView').classList.toggle('hidden',  mode !== 'card');
  document.getElementById('tableViewBtn').classList.toggle('active', mode === 'table');
  document.getElementById('cardViewBtn').classList.toggle('active',  mode === 'card');
  applyFilters();
}

// ═══════════════════════════════════════════════
// DRAWER (Post Detail)
// ═══════════════════════════════════════════════
function initDrawer() {
  document.getElementById('drawerClose').addEventListener('click', closeDrawer);
  document.getElementById('drawerOverlay').addEventListener('click', closeDrawer);

  // Status toggle in drawer
  document.getElementById('drawerEditBtn').addEventListener('click', () => {
    if (!state.selectedPost) return;
    const post    = state.selectedPost;
    const newStatus = post.status === 'Ready' ? 'Draft' : 'Ready';
    updatePostStatus(post.id, newStatus).then(() => {
      // Re-open drawer with updated post
      const updated = state.posts.find(p => p.id === post.id);
      if (updated) openDrawer(updated.id);
    });
  });

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      btn.classList.add('active');
      document.getElementById(`tab-${tabId}`).classList.remove('hidden');
    });
  });
}

function openDrawer(postId) {
  const post = state.posts.find(p => p.id === postId);
  if (!post) return;
  state.selectedPost = post;

  document.getElementById('drawerTitle').textContent = post.title;
  document.getElementById('drawerMeta').innerHTML = `
    <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap;">
      <span class="platform-badge ${post.platform === 'Instagram' ? 'ig' : 'li'}">${post.platform}</span>
      <span class="pillar-tag">${post.pillar}</span>
      <span class="status-badge status-${post.status.toLowerCase()}">${post.status}</span>
      ${post.tone ? `<span class="pillar-tag">${post.tone}</span>` : ''}
    </div>`;

  document.getElementById('drawerCaptionIg').textContent = post.captionIg || 'No Instagram caption generated yet.';
  document.getElementById('drawerCaptionLi').textContent = post.captionLi || 'No LinkedIn caption generated yet.';
  document.getElementById('drawerHashtags').innerHTML  = (post.hashtags || []).map(h => `<span class="hashtag">${h}</span>`).join('');
  document.getElementById('drawerCta').textContent     = post.cta || '';

  // Image preview
  const preview = document.querySelector('.visual-preview');
  if (post.image_url) {
    preview.innerHTML = `<img src="${post.image_url}" alt="Post visual" style="width:100%;height:160px;object-fit:cover;border-radius:12px;" />`;
  } else {
    preview.innerHTML = `
      <div class="preview-placeholder">
        <i data-lucide="image" size="28"></i>
        <span>Visual placeholder</span>
        <span class="preview-hint">Upload or generate image</span>
        <button class="btn btn-ghost btn-sm" style="margin-top:8px;" onclick="generateImageForPost(${post.id})">
          <i data-lucide="sparkles" size="12"></i> Generate image
        </button>
      </div>`;
  }

  // Reset tabs
  document.querySelectorAll('.tab-btn').forEach((b, i)  => b.classList.toggle('active', i === 0));
  document.querySelectorAll('.tab-panel').forEach((p, i) => p.classList.toggle('hidden', i !== 0));

  document.getElementById('drawerEditBtn').textContent = post.status === 'Ready' ? '↩ Set Draft' : '✓ Mark Ready';

  document.getElementById('drawerOverlay').classList.add('open');
  document.getElementById('detailDrawer').classList.add('open');
  document.body.style.overflow = 'hidden';

  lucide.createIcons();
}

function closeDrawer() {
  document.getElementById('drawerOverlay').classList.remove('open');
  document.getElementById('detailDrawer').classList.remove('open');
  document.body.style.overflow = '';
}

// ── Generate image for a post ─────────────────────────────────
async function generateImageForPost(postId) {
  const post = state.posts.find(p => p.id === postId);
  if (!post) return;

  showToast('🖼️ Generating image…', 'info');
  try {
    const json = await api.post('/generate-image', { topic: post.title, post_id: postId });
    const image_url = json.data.image_url;

    // Update local state
    const idx = state.posts.findIndex(p => p.id === postId);
    if (idx !== -1) state.posts[idx].image_url = image_url;

    // Re-open drawer to show image
    openDrawer(postId);
    showToast('✅ Image generated!', 'success');
  } catch (err) {
    showToast('Image generation failed: ' + err.message, 'error');
  }
}

// ═══════════════════════════════════════════════
// CREATE POST MODAL
// ═══════════════════════════════════════════════
function initModals() {
  document.getElementById('createPostBtnDash').addEventListener('click',  () => openModal('createModalOverlay'));
  document.getElementById('createPostBtnPosts').addEventListener('click', () => openModal('createModalOverlay'));
  document.getElementById('createModalClose').addEventListener('click',   () => closeModal('createModalOverlay'));
  document.getElementById('cancelCreate').addEventListener('click',       () => closeModal('createModalOverlay'));
  document.getElementById('createModalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('createModalOverlay')) closeModal('createModalOverlay');
  });

  document.getElementById('generateBtn').addEventListener('click', handleGenerate);

  // Set default date to today
  document.getElementById('newDate').value = new Date().toISOString().split('T')[0];
}

function openModal(overlayId) {
  document.getElementById(overlayId).classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(overlayId) {
  document.getElementById(overlayId).classList.remove('open');
  document.body.style.overflow = '';
}

// ── Main generate handler ─────────────────────────────────────
async function handleGenerate() {
  const topic = document.getElementById('newTopic').value.trim();
  if (!topic) {
    document.getElementById('newTopic').focus();
    document.getElementById('newTopic').style.borderColor = 'var(--red)';
    setTimeout(() => document.getElementById('newTopic').style.borderColor = '', 2000);
    return;
  }

  const btn     = document.getElementById('generateBtn');
  const btnText = document.getElementById('generateBtnText');
  const loader  = document.getElementById('btnLoader');

  btn.disabled = true;
  btnText.textContent = 'Generating…';
  loader.classList.remove('hidden');

  try {
    const platform = document.getElementById('newPlatform').value;
    const pillar   = document.getElementById('newPillar').value;
    const tone     = document.querySelector('input[name="tone"]:checked').value;
    const date     = document.getElementById('newDate').value || new Date().toISOString().split('T')[0];

    // Step 1: Generate captions via AI
    btnText.textContent = 'Calling AI…';
    const genJson = await api.post('/generate', { topic, platform, pillar, tone });
    const generated = genJson.data;

    // Step 2: Save the post to MySQL
    btnText.textContent = 'Saving…';
    const createJson = await api.post('/posts', {
      title:              topic,
      platform:           platform === 'Both' ? 'Instagram' : platform,
      pillar,
      status:             'Draft',
      date,
      tone,
      instagram_caption:  generated.instagram_caption,
      linkedin_caption:   generated.linkedin_caption,
      hashtags:           generated.hashtags,
      cta:                generated.cta,
    });

    const newPost = createJson.data;
    state.posts.unshift(newPost);

    // Reset form
    document.getElementById('newTopic').value = '';
    closeModal('createModalOverlay');

    // Refresh dashboard widgets
    await fetchStats();
    renderStats();
    renderActivityFeed();
    renderPlatformDonut();
    renderPillarList();
    renderCalendar();
    if (state.currentPage === 'posts') applyFilters();

    lucide.createIcons();

    showToast(`✅ Post created via ${generated.provider || 'AI'}!`, 'success');

    // Open the drawer for the new post
    setTimeout(() => openDrawer(newPost.id), 300);

  } catch (err) {
    showToast('❌ ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btnText.textContent = 'Generate with AI';
    loader.classList.add('hidden');
  }
}

// ═══════════════════════════════════════════════
// GLOBAL SEARCH
// ═══════════════════════════════════════════════
function initSearch() {
  const searchInput = document.getElementById('globalSearch');

  searchInput.addEventListener('input', debounce(async (e) => {
    const query = e.target.value.trim().toLowerCase();
    if (!query) {
      if (state.currentPage === 'posts') applyFilters();
      return;
    }

    if (state.currentPage !== 'posts') navigateTo('posts');

    const filtered = state.posts.filter(p =>
      p.title.toLowerCase().includes(query)    ||
      p.pillar.toLowerCase().includes(query)   ||
      p.platform.toLowerCase().includes(query) ||
      (p.captionIg || '').toLowerCase().includes(query)
    );

    document.getElementById('filterCount').textContent = `${filtered.length} results for "${query}"`;
    if (state.viewMode === 'table') renderTable(filtered);
    else renderCards(filtered);
  }, 300));

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key === 'Escape') {
      closeDrawer();
      closeModal('createModalOverlay');
      closeModal('calDayOverlay');
    }
  });
}

// ═══════════════════════════════════════════════
// TOAST NOTIFICATIONS
// ═══════════════════════════════════════════════
function showToast(message, type = 'info') {
  const existing = document.getElementById('soai-toast');
  if (existing) existing.remove();

  const colors = { success: '#10b981', error: '#ef4444', info: '#818cf8' };
  const toast = document.createElement('div');
  toast.id = 'soai-toast';
  toast.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 9999;
    background: var(--bg-elevated); border: 1px solid ${colors[type] || colors.info}40;
    border-left: 3px solid ${colors[type] || colors.info};
    color: var(--text-primary); padding: 12px 18px;
    border-radius: 12px; font-size: 13.5px; font-weight: 500;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    transform: translateY(80px); opacity: 0;
    transition: all 0.3s cubic-bezier(0.34,1.56,0.64,1);
    max-width: 340px; backdrop-filter: blur(20px);
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity   = '1';
  });

  setTimeout(() => {
    toast.style.transform = 'translateY(80px)';
    toast.style.opacity   = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ═══════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
