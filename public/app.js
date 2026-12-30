// Pages and navigation. The scan page has its own file: scan.js
import { icon, art } from './icons.js';
import { MODULES } from './modules.js';
import { loadDiscoveries, saveDiscoveries, progressOf } from './store.js';
import { showScanPage, leaveScanPage } from './scan.js';

const page = document.getElementById('page');

// On phones the menu becomes a tab bar at the bottom, so links also need an icon and a short name.
document.querySelectorAll('nav a[data-icon]').forEach((a) => {
  a.setAttribute('aria-label', a.textContent);
  a.innerHTML = `${icon(a.dataset.icon)}<span class="long">${a.textContent}</span><span class="short">${a.dataset.short}</span>`;
});

// AI text is never trusted as HTML. esc() makes it plain text.
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let toastTimer;
export function toast(message) {
  const box = document.getElementById('toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3500);
}

export function updateLevel() {
  const p = progressOf(loadDiscoveries());
  document.getElementById('level').innerHTML = `Level ${p.level}<small>${p.xp} XP</small>`;
}

const bar = (value, max, label) =>
  `<div class="bar" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><i style="width:${(value / max) * 100}%"></i></div>`;

const imageOf = (d) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.thumb ?? '') ? d.thumb : `img/${d.module}.jpg`);

function discoveryCard(d) {
  if (!MODULES[d.module]) return '';
  const day = new Date(d.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  return `<button class="card find" data-open="${esc(d.id)}"><img src="${imageOf(d)}" alt=""><strong>${esc(d.name)}</strong><small>${MODULES[d.module].name}, ${day}</small></button>`;
}

const emptyState = '<div class="empty corners"><i></i><i></i><i></i><i></i><h3>No discoveries yet</h3><p>Scan an object and save it to see it here</p><a class="btn main" href="#scan">Scan your first object</a></div>';

// Card next to the bottle: your latest discovery, or a clearly marked example.
function latestCard(list) {
  const d = list.at(-1) ?? {
    module: 'eco', name: 'Plastic water bottle',
    details: [{ label: 'Material', value: 'Likely PET plastic (type 1)' }, { label: 'Where it goes', value: 'Blue bin for dry recyclable waste' }],
    actions: [{ title: 'Empty and rinse' }, { title: 'Remove the cap' }],
  };
  return `<aside class="card latest">
    <div><small>${list.length ? 'Your latest discovery' : 'Example result'}</small><h2>${art(d.module)}${esc(d.name)}</h2></div>
    ${(d.details ?? []).slice(0, 2).map((r) => `<div class="line"><small>${esc(r.label)}</small><span>${esc(r.value)}</span></div>`).join('')}
    <ul>${(d.actions ?? []).slice(0, 3).map((a) => `<li>${icon('check')}${esc(a.title)}</li>`).join('')}</ul>
  </aside>`;
}

function playerCard(list) {
  const p = progressOf(list);
  const number = (label, value) => `<div class="num"><b>${value}</b><small>${label}</small></div>`;
  return `<section class="card player" aria-label="Your progress">
    <div class="lvl"><div><strong>Level ${p.level}</strong><small>${p.inLevel} of ${p.perLevel} XP</small></div>${bar(p.inLevel, p.perLevel, 'XP in this level')}</div>
    ${number('Total XP', p.xp)}${number('Discoveries', list.length)}${number(`of ${p.badges.length} badges`, p.badges.filter((b) => b.earned).length)}${number('of 5 modules used', new Set(list.map((d) => d.module)).size)}
  </section>`;
}

const PAGES = {
  home() {
    const list = loadDiscoveries();
    page.innerHTML = `<section class="hero">
      <div>
        <h1>Scan a real object and know what to do next</h1>
        <p class="lead">One photo of a bottle, pothole, plant, food pack or daily object gives you facts and practical steps</p>
        <div class="row"><a class="btn main" href="#scan">${icon('scan')}Start scanning</a><a class="btn" href="#modules">See modules</a><a class="btn only-phone" href="#how">How it works</a></div>
      </div>
      <img class="hero-img" src="img/hero.jpg" alt="Illustration of a plastic bottle inside a scan frame" width="314" height="514">
      ${latestCard(list)}
    </section>
    ${playerCard(list)}
    <h2 class="section">Five modules</h2>
    <section class="tiles">${Object.entries(MODULES).map(([id, m]) => `<a class="card tile" href="#scan/${id}"><img src="img/${id}.jpg" alt="">${art(id)}<strong>${m.name}</strong><span>${m.tag}</span></a>`).join('')}</section>`;
  },

  modules() {
    const list = loadDiscoveries();
    page.innerHTML = `<header class="head"><h1>Modules</h1><p class="lead">Each module is an AI agent with its own instructions</p></header>
    <section class="panel">${Object.entries(MODULES).map(([id, m]) => `<article class="mod">${art(id)}<div><h2>${m.name}</h2><p>${m.about}</p></div><ul>${m.uses.map((u) => `<li>${u}</li>`).join('')}</ul><small>${list.filter((d) => d.module === id).length} saved</small><a class="btn" href="#scan/${id}">Scan with ${m.name}</a></article>`).join('')}</section>`;
  },

  how() {
    const steps = [
      ['Your photo', 'You take or upload a photo. The browser makes it smaller so the scan is faster.'],
      ['Vision Agent', 'Gemini AI looks at the photo and returns the name, category and how sure it is.'],
      ['Router Agent', 'Our own rules read the category and pick one of the five modules. No AI here.'],
      ['Module Agent', 'The chosen module asks Gemini for facts and next steps using its own instructions.'],
    ];
    const notes = [
      ['Dates are counted by code', 'For food, AI only reads the printed date. Normal code counts the days left, because AI can get maths wrong.'],
      ['No fake results', 'If the AI fails or the photo is unclear, you see an error message. We never fill in a made-up answer.'],
      ['Confidence is an estimate', 'High, medium or low is how sure the AI says it is. It is not a measured accuracy score.'],
      ['Your discoveries stay with you', 'Saved items are stored only in this browser. Photos you scan are sent to Google Gemini to be identified.'],
    ];
    page.innerHTML = `<header class="head"><h1>How a scan works</h1><p class="lead">One photo passes through three agents</p></header>
    <ol class="panel steps">${steps.map(([t, d], i) => `<li><small>${i + 1}</small><h2>${t}</h2><p>${d}</p></li>`).join('')}</ol>
    <section class="notes">${notes.map(([t, d]) => `<article><h2>${t}</h2><p>${d}</p></article>`).join('')}</section>
    <a class="btn main wide" href="#scan">${icon('scan')}Try a scan</a>`;
  },

  discoveries(filter) {
    const list = loadDiscoveries().reverse();
    const shown = MODULES[filter] ? list.filter((d) => d.module === filter) : list;
    const tab = (id, label) => `<a href="#discoveries${id ? `/${id}` : ''}" ${(filter ?? '') === id ? 'aria-current="page"' : ''}>${label}</a>`;
    page.innerHTML = `<header class="head"><h1>Discoveries</h1><p class="lead">${list.length} saved in this browser</p></header>
    ${list.length ? `<div class="tabs">${tab('', 'All')}${Object.entries(MODULES).map(([id, m]) => tab(id, m.name)).join('')}</div>
    ${shown.length ? `<section class="finds">${shown.map(discoveryCard).join('')}</section>` : `<p class="lead">Nothing saved in ${MODULES[filter].name} yet</p>`}` : emptyState}`;
  },

  achievements() {
    const list = loadDiscoveries();
    const p = progressOf(list);
    page.innerHTML = `<header class="head"><h1>Achievements</h1><p class="lead">A new object gives 50 XP, a repeat gives 10, and your first scan in a module adds 25</p></header>
    ${playerCard(list)}
    <h2 class="section">Badges</h2>
    <section class="badges">${p.badges.map((b) => `<article class="badge ${b.earned ? 'earned' : ''}">${b.module ? art(b.module) : icon(b.icon)}<div><h3>${b.name}</h3><p>${b.text}</p></div><span ${b.earned ? 'class="ok"' : ''}>${b.earned ? `${icon('check')}Earned` : `${b.done} of ${b.goal}`}</span></article>`).join('')}</section>
    ${list.length ? `<h2 class="section">Recent discoveries</h2><section class="finds">${list.slice(-4).reverse().map(discoveryCard).join('')}</section>` : ''}
    <h2 class="section">Planned</h2>
    <p class="planned">Not built yet: community leaderboard, missions, city issue map and expiry alerts</p>`;
  },

  scan(module) {
    showScanPage(page, MODULES[module] ? module : null);
  },
};

// Pop-up with the full details of one saved discovery.
function openDiscovery(id) {
  const d = loadDiscoveries().find((x) => x.id === id);
  if (!d) return;
  const box = document.createElement('dialog');
  box.className = 'card details';
  box.setAttribute('aria-label', d.name);
  box.innerHTML = `<button class="x" data-close aria-label="Close">${icon('close')}</button>
    <img src="${imageOf(d)}" alt=""><div><small>${MODULES[d.module].name}</small><h2>${esc(d.name)}</h2></div><p>${esc(d.summary)}</p>
    <dl>${(d.details ?? []).map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}${d.expiryDate ? `<div><dt>Expiry date</dt><dd>${esc(d.expiryDate)}</dd></div>` : ''}</dl>
    <h3>Next steps</h3><ul>${(d.actions ?? []).map((a) => `<li><b>${esc(a.title)}.</b> ${esc(a.detail)}</li>`).join('')}</ul>
    <button class="btn" data-delete>${icon('trash')}Delete discovery</button>`;
  box.addEventListener('click', (event) => {
    if (event.target === box || event.target.closest('[data-close]')) return box.close();
    const button = event.target.closest('[data-delete]');
    if (!button) return;
    if (!button.dataset.sure) {
      button.dataset.sure = '1';
      button.textContent = 'Press again to delete (you lose its XP)';
      return;
    }
    saveDiscoveries(loadDiscoveries().filter((x) => x.id !== id));
    box.close();
    show();
    toast('Discovery deleted');
  });
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}

function show(event) {
  const [name, option] = location.hash.slice(1).split('/');
  const current = Object.hasOwn(PAGES, name) ? name : 'home';
  leaveScanPage(); // turns the camera off
  document.querySelectorAll('dialog').forEach((d) => d.close());
  updateLevel();
  page.className = `page-${current}`;
  PAGES[current](option);
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === `#${current}`) {
      a.setAttribute('aria-current', 'page');
      a.scrollIntoView({ block: 'nearest', inline: 'center' });
    } else a.removeAttribute('aria-current');
  });
  if (event) {
    window.scrollTo(0, 0);
    page.focus({ preventScroll: true });
  }
}

page.addEventListener('click', (event) => {
  const card = event.target.closest('[data-open]');
  if (card) openDiscovery(card.dataset.open);
});
window.addEventListener('hashchange', show);
show();

// Tell the user early if the server has no API key.
fetch('/api/health').then((r) => r.json()).then(({ keyConfigured }) => {
  if (keyConfigured) return;
  const banner = document.getElementById('banner');
  banner.textContent = 'Scanning is off: the server has no valid Gemini API key yet. Set GEMINI_API_KEY in Settings > Secrets.';
  banner.hidden = false;
}).catch(() => {});
