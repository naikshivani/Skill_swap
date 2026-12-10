/* ===== Skill Swap: shared helpers (data lives in the browser's localStorage) ===== */
const K_USERS = 'ss_users';
const K_REQ = 'ss_requests';

function load(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; } }
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
const getUsers = () => load(K_USERS);
const getReqs = () => load(K_REQ);
const setMe = (id) => sessionStorage.setItem('ss_me', id);
const getMe = () => {
  const id = sessionStorage.getItem('ss_me');
  return getUsers().find(u => u.id === id) || null;
};
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

/* rating of a teacher = all stars given to them in finished swaps */
function ratingOf(userId) {
  const list = getReqs().filter(r => r.toId === userId && r.rating).map(r => r.rating);
  const total = list.reduce((a, b) => a + b, 0);
  return { count: list.length, total: total, avg: list.length ? total / list.length : 0 };
}
function stars(n) { const r = Math.round(n); return '★'.repeat(r) + '☆'.repeat(5 - r); }

function profileCard(u) {
  const r = ratingOf(u.id);
  const text = r.count
    ? `${r.avg.toFixed(1)} average, ${r.total} stars total from ${r.count} ${r.count === 1 ? 'rating' : 'ratings'}`
    : 'No ratings yet';
  return `<article class="card profile">
    <div class="avatar">${esc(u.name[0].toUpperCase())}</div>
    <div>
      <h3>${esc(u.name)}</h3>
      <p class="muted">${esc(u.branch)}</p>
      <p class="rating"><span class="stars">${stars(r.avg)}</span> ${text}</p>
      ${u.bio ? `<p>${esc(u.bio)}</p>` : ''}
      <div class="chips">${u.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
    </div>
  </article>`;
}

function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2600);
}

function renderNav(active) {
  const users = getUsers(), me = getMe();
  const pending = me ? getReqs().filter(r => r.toId === me.id && r.status === 'pending').length : 0;
  const links = [['index.html', 'Home', 'home'], ['profile.html', 'Profile', 'profile'],
                 ['search.html', 'Find skills', 'search'], ['requests.html', 'Requests', 'requests']];
  const opts = users.map(u => `<option value="${u.id}" ${me && me.id === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('');
  document.getElementById('nav').innerHTML = `<div class="nav"><div class="nav-in">
    <a class="logo" href="index.html">Skill<b>Swap</b></a>
    ${links.map(l => `<a class="link ${active === l[2] ? 'active' : ''}" href="${l[0]}">${l[1]}${l[2] === 'requests' && pending ? `<span class="dot">${pending}</span>` : ''}</a>`).join('')}
    ${users.length ? `<select id="switch" aria-label="Switch account"><option value="" ${me ? '' : 'selected'} disabled>Choose account</option>${opts}</select>` : ''}
  </div></div>`;
  const sw = document.getElementById('switch');
  if (sw) sw.onchange = () => { setMe(sw.value); location.reload(); };
}

/* demo students so you can test alone */
function seedDemo() {
  const users = getUsers();
  const demo = [
    { name: 'Aarav Patil', email: 'aarav@campus.edu', branch: 'Computer, 2nd year', bio: 'Play guitar since school.', skills: ['Guitar', 'Photoshop'] },
    { name: 'Neha Kulkarni', email: 'neha@campus.edu', branch: 'Mechanical, 3rd year', bio: 'Love coding contests.', skills: ['Python', 'C++', 'Public speaking'] },
    { name: 'Rohan Deshmukh', email: 'rohan@campus.edu', branch: 'E&TC, 2nd year', bio: 'Video editing is my thing.', skills: ['Video editing', 'Excel', 'Python'] },
    { name: 'Sneha More', email: 'sneha@campus.edu', branch: 'IT, 1st year', bio: 'Can teach basic Hindi calligraphy and Canva.', skills: ['Canva', 'Calligraphy', 'Guitar'] }
  ];
  let added = 0;
  demo.forEach(d => {
    if (!users.some(u => u.email === d.email)) { users.push(Object.assign({ id: uid() }, d)); added++; }
  });
  save(K_USERS, users);
  return added;
}