/* ==========================================
   ZHAO 个人主页 — script.js
   ========================================== */

// ===================== 全局状态 =====================
let posts = [];
let currentPage = 'home';          // 当前板块
let currentFilter = 'all';         // 作品筛选
let homeDisplayed = 0;
let worksDisplayed = 0;
let diaryDisplayed = 0;
const PAGE_SIZE = 6;

// Lightbox 状态
let lightboxPhotos = [];
let lightboxIndex = 0;

// 音乐播放器状态
let playlist = [];
let currentTrack = 0;
let isPlaying = false;

// ===================== DOM 引用 =====================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const sidebar        = $('#sidebar');
const sidebarOverlay = $('#sidebarOverlay');
const hamburgerBtn   = $('#hamburgerBtn');
const mobileTitle    = $('#mobileTitle');
const mainContent    = $('#mainContent');

const lightbox       = $('#lightbox');
const lightboxImg    = $('#lightboxImg');
const lightboxCounter = $('#lightboxCounter');

const audio          = $('#audio');

// ===================== 初始化 =====================
document.addEventListener('DOMContentLoaded', init);

async function init() {
  initTheme();
  initNavigation();
  initHamburger();
  initLightbox();
  initMusicPlayer();
  loadAbout();
  await loadPosts();
}

// ===================== 数据加载 =====================
async function loadPosts() {
  try {
    const res = await fetch('posts.json');
    if (!res.ok) throw new Error('加载失败');
    posts = await res.json();
    // 按日期倒序
    posts.sort((a, b) => new Date(b.date) - new Date(a.date));
    renderHome();
    renderWorks();
    renderDiary();
  } catch (err) {
    console.error('加载 posts.json 失败:', err);
    $('#homeFeed').innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px;">内容加载失败，请检查 posts.json 文件</p>';
  }
}

function loadAbout() {
  // 关于我：直接写在 HTML 的 aboutContent 里
  // （也可以用 fetch 加载 about.md，但直接写在 HTML 中更简单）
  $('#aboutContent').innerHTML = `
    <h1>关于我</h1>
    <p>你好，我是 ZHAO，一个热爱记录生活的摄影爱好者。</p>
    <p>这里是关于我从小到大的经历——每一段路程都让我成为今天的自己。</p>
    <h2>童年</h2>
    <p>（在这里写下你的童年故事...）小时候就对光影特别敏感，喜欢盯着阳光透过树叶的样子发呆。</p>
    <h2>少年时代</h2>
    <p>（写下你的少年时代...）第一次拿起相机是在中学，那是一台老旧的胶片机，快门声让我着迷。</p>
    <h2>现在</h2>
    <p>（写下现在的状态...）现在，我用镜头记录生活中的每一个温暖时刻。胶片、数码、手机——器材不重要，重要的是留住那些转瞬即逝的光影。</p>
    <h2>器材</h2>
    <p>常用相机：（列出你的相机、镜头、胶卷偏好...）</p>
  `;
}

// ===================== 页面路由 =====================
function initNavigation() {
  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.page;
      switchPage(page);
      closeSidebar();
    });
  });
}

function switchPage(page) {
  currentPage = page;

  // 更新导航激活状态
  $$('.nav-item').forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  // 切换页面内容
  $$('.page-content').forEach(p => p.classList.remove('active'));
  const targetPage = document.getElementById(page);
  if (targetPage) targetPage.classList.add('active');

  // 更新移动端标题
  const titles = { home: '首页', about: '关于我', works: '作品', diary: '日记', contact: '联系' };
  mobileTitle.textContent = titles[page] || '';

  // 滚动到顶部
  mainContent.scrollTop = 0;
}

/** 打开合集/日记详情 */
function openDetail(post) {
  const detail = $('#detail');
  detail.innerHTML = renderDetail(post);
  $$('.page-content').forEach(p => p.classList.remove('active'));
  detail.classList.add('active');
  currentPage = 'detail';

  // 返回按钮
  detail.querySelector('.back-btn').addEventListener('click', () => {
    const returnPage = post.type === 'photo' ? 'works' : 'diary';
    switchPage(returnPage);
    detail.innerHTML = '';
  });

  // 照片 lightbox
  detail.querySelectorAll('.detail-photos img').forEach((img, i) => {
    img.addEventListener('click', () => openLightbox(post.photos, i));
  });

  // 封面也可点开
  const coverImg = detail.querySelector('.detail-cover');
  if (coverImg && post.photos.length > 0) {
    coverImg.addEventListener('click', () => openLightbox(post.photos, 0));
  }
  // 正文中的图片
  detail.querySelectorAll('.detail-caption img').forEach(img => {
    img.addEventListener('click', () => {
      const src = img.src;
      // 找到这个 src 在 post.photos 中的位置
      const idx = post.photos.indexOf(post.photos.find(p => src.endsWith(p)));
      openLightbox(post.photos.length > 0 ? post.photos : [src.replace(/^.*[\\/]/, '')], Math.max(0, idx));
      // 如果不在列表中，单独打开
      if (idx === -1) openSingleLightbox(src);
    });
  });

  // 底部导航
  const allPosts = getPostsForType(post.type);
  const idx = allPosts.findIndex(p => p.id === post.id);
  const prevBtn = detail.querySelector('#detailPrev');
  const nextBtn = detail.querySelector('#detailNext');
  if (prevBtn) {
    prevBtn.disabled = idx <= 0;
    prevBtn.addEventListener('click', () => { if (idx > 0) openDetail(allPosts[idx - 1]); });
  }
  if (nextBtn) {
    nextBtn.disabled = idx >= allPosts.length - 1;
    nextBtn.addEventListener('click', () => { if (idx < allPosts.length - 1) openDetail(allPosts[idx + 1]); });
  }

  mainContent.scrollTop = 0;
}

function getPostsForType(type) {
  if (type === 'photo') return posts.filter(p => p.type === 'photo');
  if (type === 'diary') return posts.filter(p => p.type === 'diary');
  return posts;
}

function renderDetail(post) {
  const typeLabel = post.type === 'photo' ? '作品合集' : '日记';
  const coverHTML = post.cover
    ? `<img class="detail-cover" src="${post.cover}" alt="${post.title}" loading="eager">`
    : '';

  // 照片瀑布
  let photosHTML = '';
  if (post.photos && post.photos.length > 0) {
    photosHTML = `
      <div class="detail-divider"></div>
      <div class="detail-photos">
        ${post.photos.map(p => `<img src="${p}" alt="${post.title}" loading="lazy">`).join('')}
      </div>`;
  }

  const allPosts = getPostsForType(post.type);
  const idx = allPosts.findIndex(p => p.id === post.id);

  return `
    <div class="detail-header">
      <button class="back-btn"><i class="fa-solid fa-arrow-left"></i> 返回${post.type === 'photo' ? '作品' : '日记'}</button>
    </div>
    ${coverHTML}
    <div class="detail-meta">
      <span style="display:inline-block;font-size:0.75rem;padding:3px 10px;border-radius:20px;margin-bottom:10px;${post.type === 'photo' ? 'background:#3b82f620;color:var(--accent)' : 'background:#8b5cf620;color:#a78bfa'}">${typeLabel}</span>
      <h1>${post.title}</h1>
      <span class="detail-date">${post.date}</span>
    </div>
    <div class="detail-caption">${post.caption || ''}</div>
    ${photosHTML}
    <div class="detail-nav">
      <button id="detailPrev" ${idx <= 0 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i> 上一篇</button>
      <button id="detailNext" ${idx >= allPosts.length - 1 ? 'disabled' : ''}>下一篇 <i class="fa-solid fa-chevron-right"></i></button>
    </div>
  `;
}

// ===================== 首页渲染 =====================
function renderHome() {
  homeDisplayed = 0;
  $('#homeFeed').innerHTML = '';
  loadMoreHome();
  setupInfiniteScroll('homeSentinel', 'homeEnd', loadMoreHome);
}

function loadMoreHome() {
  const remaining = posts.slice(homeDisplayed, homeDisplayed + PAGE_SIZE);
  if (remaining.length === 0) {
    $('#homeEnd').style.display = 'block';
    return;
  }
  remaining.forEach(post => {
    $('#homeFeed').appendChild(createPostCard(post));
  });
  homeDisplayed += remaining.length;
}

// ===================== 作品渲染 =====================
function renderWorks() {
  worksDisplayed = 0;
  $('#worksGrid').innerHTML = '';

  // 固定筛选标签：全部 → 人像 → 日常 → 风景
  const filtersDiv = $('#worksFilters');
  const filterTags = [
    { label: '全部', tag: 'all' },
    { label: '人像', tag: '人像' },
    { label: '日常', tag: '日常' },
    { label: '风景', tag: '风景' },
  ];
  filtersDiv.innerHTML = '';
  filterTags.forEach(({ label, tag }) => {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.dataset.tag = tag;
    if (tag === 'all') btn.classList.add('active');
    btn.addEventListener('click', function() {
      filtersDiv.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentFilter = this.dataset.tag;
      worksDisplayed = 0;
      $('#worksGrid').innerHTML = '';
      $('#worksEnd').style.display = 'none';
      loadMoreWorks();
    });
    filtersDiv.appendChild(btn);
  });

  loadMoreWorks();
  setupInfiniteScroll('worksSentinel', 'worksEnd', loadMoreWorks);
}

function loadMoreWorks() {
  const photoPosts = posts.filter(p => p.type === 'photo');
  const filtered = currentFilter === 'all'
    ? photoPosts
    : photoPosts.filter(p => p.tags.includes(currentFilter));

  const remaining = filtered.slice(worksDisplayed, worksDisplayed + PAGE_SIZE);
  if (remaining.length === 0) {
    $('#worksEnd').style.display = 'block';
    return;
  }

  remaining.forEach(post => {
    const div = document.createElement('div');
    div.className = 'masonry-item';
    div.innerHTML = `
      <img src="${post.cover || post.photos[0] || ''}" alt="${post.title}" loading="lazy">
      <div class="masonry-overlay">
        <div class="masonry-title">${post.title}</div>
        <div class="masonry-date">${post.date}</div>
      </div>
    `;
    div.addEventListener('click', () => openDetail(post));
    $('#worksGrid').appendChild(div);
  });

  worksDisplayed += remaining.length;
}

// ===================== 日记渲染 =====================
function renderDiary() {
  diaryDisplayed = 0;
  $('#diaryList').innerHTML = '';
  loadMoreDiary();
  setupInfiniteScroll('diarySentinel', 'diaryEnd', loadMoreDiary);
}

function loadMoreDiary() {
  const diaryPosts = posts.filter(p => p.type === 'diary');
  const remaining = diaryPosts.slice(diaryDisplayed, diaryDisplayed + PAGE_SIZE);
  if (remaining.length === 0) {
    $('#diaryEnd').style.display = 'block';
    return;
  }
  remaining.forEach(post => {
    const card = document.createElement('div');
    card.className = 'diary-card';
    card.innerHTML = `
      <div class="diary-header">
        <span class="diary-title">${post.title}</span>
        <span class="diary-date">${post.date}</span>
      </div>
      <div class="diary-excerpt">${stripHTML(post.caption || '')}</div>
    `;
    card.addEventListener('click', () => openDetail(post));
    $('#diaryList').appendChild(card);
  });
  diaryDisplayed += remaining.length;
}

// ===================== 工具函数 =====================
function createPostCard(post) {
  const card = document.createElement('div');
  card.className = 'post-card' + (post.type === 'diary' && !post.cover ? ' text-card' : '');

  const typeLabel = post.type === 'photo' ? '摄影' : '日记';
  const typeClass = post.type === 'photo' ? 'photo' : 'diary';
  const coverHTML = post.cover
    ? `<img class="card-cover" src="${post.cover}" alt="${post.title}" loading="lazy">`
    : '';

  card.innerHTML = `
    ${coverHTML}
    <div class="card-body">
      <span class="card-type ${typeClass}">${typeLabel}</span>
      <div class="card-title">${post.title}</div>
      <div class="card-date">${post.date}</div>
      <div class="card-excerpt">${stripHTML(post.caption || '')}</div>
    </div>
  `;

  card.addEventListener('click', () => openDetail(post));
  return card;
}

function stripHTML(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

/** 设置无限滚动 */
function setupInfiniteScroll(sentinelId, endId, loadMoreFn) {
  const sentinel = document.getElementById(sentinelId);
  if (!sentinel) return;

  // 移除旧的 observer
  if (sentinel._observer) sentinel._observer.disconnect();

  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      loadMoreFn();
      // 如果已全部加载完，解除监听
      if ($('#' + endId).style.display === 'block') {
        observer.disconnect();
      }
    }
  }, { root: mainContent, rootMargin: '100px' });

  observer.observe(sentinel);
  sentinel._observer = observer;
}

// ===================== Lightbox =====================
function initLightbox() {
  $('#lightboxClose').addEventListener('click', closeLightbox);
  $('#lightboxPrev').addEventListener('click', prevLightbox);
  $('#lightboxNext').addEventListener('click', nextLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') nextLightbox();
    if (e.key === 'ArrowLeft') prevLightbox();
  });
}

function openLightbox(photos, index) {
  if (!photos || photos.length === 0) return;
  lightboxPhotos = photos;
  lightboxIndex = index;
  showLightboxImage();
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function openSingleLightbox(src) {
  lightboxPhotos = [src];
  lightboxIndex = 0;
  showLightboxImage();
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function showLightboxImage() {
  lightboxImg.src = lightboxPhotos[lightboxIndex];
  lightboxCounter.textContent = `${lightboxIndex + 1} / ${lightboxPhotos.length}`;
}

function closeLightbox() {
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}

function nextLightbox() {
  lightboxIndex = (lightboxIndex + 1) % lightboxPhotos.length;
  showLightboxImage();
}

function prevLightbox() {
  lightboxIndex = (lightboxIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length;
  showLightboxImage();
}

// ===================== 汉堡菜单 =====================
function initHamburger() {
  hamburgerBtn.addEventListener('click', toggleSidebar);
  sidebarOverlay.addEventListener('click', closeSidebar);
}

function toggleSidebar() {
  sidebar.classList.toggle('open');
  sidebarOverlay.classList.toggle('active');
}

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('active');
}

// ===================== 主题切换 =====================
function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
  } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  updateThemeIcons();

  $('#themeToggle').addEventListener('click', toggleTheme);
  $('#themeToggleMobile').addEventListener('click', toggleTheme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeIcons();
}

function updateThemeIcons() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const icon = isDark ? 'fa-sun' : 'fa-moon';
  $('#themeToggle i').className = `fa-solid ${icon}`;
  $('#themeToggleMobile i').className = `fa-solid ${icon}`;
}

// ===================== 音乐播放器 =====================
async function initMusicPlayer() {
  try {
    const res = await fetch('music/playlist.json');
    if (!res.ok) return;
    playlist = await res.json();
  } catch {
    // 没有歌单文件就不初始化
    return;
  }

  if (playlist.length === 0) return;

  // 折叠/展开
  $('#musicToggle').addEventListener('click', () => {
    $('#musicPlayer').classList.toggle('collapsed');
  });

  // 播放/暂停
  $('#musicPlay').addEventListener('click', togglePlay);

  // 上一首/下一首
  $('#musicPrev').addEventListener('click', () => {
    currentTrack = (currentTrack - 1 + playlist.length) % playlist.length;
    loadAndPlay(currentTrack);
  });
  $('#musicNext').addEventListener('click', () => {
    currentTrack = (currentTrack + 1) % playlist.length;
    loadAndPlay(currentTrack);
  });

  // 进度条点击
  $('#musicProgressBar').addEventListener('click', (e) => {
    const rect = e.target.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * audio.duration;
    updateProgress();
  });

  // 音量
  const volBtn = $('#musicVolume');
  const volSlider = $('#musicVolumeSlider');
  const volInput = $('#musicVolumeInput');
  volBtn.addEventListener('click', () => {
    volSlider.style.display = volSlider.style.display === 'none' ? 'block' : 'none';
  });
  volInput.addEventListener('input', () => {
    audio.volume = volInput.value / 100;
  });

  // Audio 事件
  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('ended', () => {
    currentTrack = (currentTrack + 1) % playlist.length;
    loadAndPlay(currentTrack);
  });
  audio.addEventListener('loadedmetadata', () => {
    $('#musicDuration').textContent = formatTime(audio.duration);
  });
  audio.addEventListener('play', () => {
    isPlaying = true;
    $('#musicPlay').innerHTML = '<i class="fa-solid fa-pause"></i>';
  });
  audio.addEventListener('pause', () => {
    isPlaying = false;
    $('#musicPlay').innerHTML = '<i class="fa-solid fa-play"></i>';
  });
  audio.addEventListener('error', () => {
    // 跳过无法播放的文件
    currentTrack = (currentTrack + 1) % playlist.length;
    loadAndPlay(currentTrack);
  });

  // 加载第一首（不自动播放，浏览器限制）
  loadTrack(0);
}

function loadTrack(index) {
  if (index < 0 || index >= playlist.length) return;
  currentTrack = index;
  const track = playlist[index];
  audio.src = track.src;
  audio.load();
  $('#musicTitle').textContent = track.title || '未知歌曲';
  $('#musicArtist').textContent = track.artist || '—';
  $('#musicCurrent').textContent = '00:00';
  $('#musicDuration').textContent = '00:00';
  $('#musicProgressFill').style.width = '0%';
}

function loadAndPlay(index) {
  loadTrack(index);
  audio.play().catch(() => {}); // 忽略自动播放限制
}

function togglePlay() {
  if (isPlaying) {
    audio.pause();
  } else {
    if (!audio.src || audio.src === window.location.href) {
      loadTrack(currentTrack);
    }
    audio.play().catch(() => {
      // 浏览器自动播放限制，需要先加载
      loadTrack(currentTrack);
      audio.play().catch(() => {});
    });
  }
}

function updateProgress() {
  if (audio.duration) {
    const ratio = audio.currentTime / audio.duration * 100;
    $('#musicProgressFill').style.width = ratio + '%';
    $('#musicCurrent').textContent = formatTime(audio.currentTime);
  }
}

function formatTime(seconds) {
  if (isNaN(seconds)) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
