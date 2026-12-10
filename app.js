/* ===== Skill Swap: shared helpers =====
   Data is saved in the browser (localStorage). Login of a tab is kept in sessionStorage,
   so two tabs can be logged in as two different students for testing. */
const K_USERS = 'ss_users_v2';
const K_REQ = 'ss_requests_v2';
const K_ME = 'ss_me';

function load(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; } }
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
const getUsers = () => load(K_USERS);
const getReqs = () => load(K_REQ);
const setMe = (id) => sessionStorage.setItem(K_ME, id);
function getMe() {
  const id = sessionStorage.getItem(K_ME);
  return getUsers().find(u => u.id === id) || null;
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function escA(s) { return esc(s).replace(/"/g, '&quot;'); }

/* ---------- auth ---------- */
async function hashPw(email, pw) {
  const text = email.toLowerCase() + ':' + pw;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381;
  for (const c of text) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return 'f' + h;
}
function logout() { sessionStorage.removeItem(K_ME); location.href = 'index.html'; }
function flash(msg) { sessionStorage.setItem('ss_msg', msg); }
function requireLogin() {
  const me = getMe();
  if (!me) { flash('Please log in first'); location.replace('login.html'); return null; }
  return me;
}
function requireProfile() {
  const me = requireLogin();
  if (!me) return null;
  if (!me.profileDone) { flash('Complete your profile first'); location.replace('profile.html'); return null; }
  return me;
}
function updateUser(id, fn) {
  const users = getUsers();
  const u = users.find(x => x.id === id);
  if (u) { fn(u); save(K_USERS, users); }
}

/* ---------- small helpers ---------- */
function parseSkills(text) {
  const seen = new Set();
  return text.split(',').map(s => s.trim()).filter(s => {
    const k = s.toLowerCase();
    if (!s || seen.has(k)) return false;
    seen.add(k); return true;
  });
}
/* crop to a centered square and shrink, so the photo stays small in localStorage */
function resizeImage(file, size) {
  size = size || 200;
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => reject(new Error('Not an image'));
    img.src = url;
  });
}
function avatarHTML(u, big) {
  return `<div class="avatar ${big ? 'lg' : ''}">${u.photo ? `<img src="${escA(u.photo)}" alt="">` : esc((u.name || '?')[0].toUpperCase())}</div>`;
}

/* rating of a teacher = all stars given to them after finished swaps */
function ratingOf(userId) {
  const list = getReqs().filter(r => r.toId === userId && r.rating).map(r => r.rating);
  const total = list.reduce((a, b) => a + b, 0);
  return { count: list.length, total: total, avg: list.length ? total / list.length : 0 };
}
function stars(n) { const r = Math.round(n); return '★'.repeat(r) + '☆'.repeat(5 - r); }
function ratingBlock(u) {
  const r = ratingOf(u.id);
  return `<div class="ratebox">
    <div><span class="big">${r.avg.toFixed(1)}</span> <span class="muted">average rating</span><div class="stars">${stars(r.avg)}</div></div>
    <div><span class="big">${r.total}</span> <span class="muted">total stars</span><div class="hint">from ${r.count} ${r.count === 1 ? 'rating' : 'ratings'}</div></div>
  </div>`;
}

function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2800);
}

function renderNav(active) {
  const me = getMe();
  let links, right;
  if (me) {
    const pending = getReqs().filter(r => r.toId === me.id && r.status === 'pending').length;
    links = [['index.html', 'Home', 'home'], ['search.html', 'Find skills', 'search'],
             ['requests.html', 'Requests', 'requests'], ['profile.html', 'Profile', 'profile']];
    right = `<button class="out" onclick="logout()">Log out</button>`;
    links = links.map(l => `<a class="link ${active === l[2] ? 'active' : ''}" href="${l[0]}">${l[1]}${l[2] === 'requests' && pending ? `<span class="dot">${pending}</span>` : ''}</a>`);
  } else {
    links = [`<a class="link ${active === 'home' ? 'active' : ''}" href="index.html">Home</a>`];
    right = `<a class="link ${active === 'login' ? 'active' : ''}" href="login.html">Log in</a><a class="pill" href="signup.html">Sign up</a>`;
  }
  document.getElementById('nav').innerHTML = `<div class="nav"><div class="nav-in">
    <a class="logo" href="index.html">Skill<b>Swap</b></a>${links.join('')}${right}</div></div>`;
  const msg = sessionStorage.getItem('ss_msg');
  if (msg) { sessionStorage.removeItem('ss_msg'); toast(msg); }
}

/* demo students (password for all: demo123) so you can test alone */
async function seedDemo() {
  const users = getUsers();
  const demo = [
    { name: 'Aarav Patil', email: 'aarav@campus.edu', bio: 'Play guitar since school.', skills: ['Guitar', 'Photoshop'] },
    { name: 'Neha Kulkarni', email: 'neha@campus.edu', bio: 'Love coding contests.', skills: ['Python', 'C++', 'Public speaking'] },
    { name: 'Rohan Deshmukh', email: 'rohan@campus.edu', bio: 'Video editing is my thing.', skills: ['Video editing', 'Excel', 'Python'] },
    { name: 'Sneha More', email: 'sneha@campus.edu', bio: 'Can teach Canva and calligraphy.', skills: ['Canva', 'Calligraphy', 'Guitar'] }
  ];
  let added = 0;
  for (const d of demo) {
    if (!users.some(u => u.email === d.email)) {
      users.push({ id: uid(), name: d.name, email: d.email, passHash: await hashPw(d.email, 'demo123'),
                   bio: d.bio, skills: d.skills, photo: '', profileDone: true });
      added++;
    }
  }
  save(K_USERS, users);
  return added;
}