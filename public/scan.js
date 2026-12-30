// The scan page: camera or upload -> send photo -> show result -> save.
import { icon, art } from './icons.js';
import { MODULES } from './modules.js';
import { loadDiscoveries, saveDiscoveries, progressOf } from './store.js';
import { esc, toast, updateLevel } from './app.js';

let root, stream, request, photo, result, chosen;
let visit = 0; // goes up when the user leaves, so late answers from an old page are ignored
const $ = (selector) => root.querySelector(selector);

export function leaveScanPage() {
  visit++;
  stopCamera();
  request?.abort();
  request = photo = result = null;
}

export function showScanPage(element, module) {
  root = element;
  chosen = module;
  root.innerHTML = `<header class="head"><h1>Scan</h1><p class="lead">Keep one object in the frame, close and well lit</p></header>
  <section class="scanner">
    <div class="viewer" id="viewer">
      <video id="video" playsinline muted hidden></video><img id="photo" alt="Photo being scanned" hidden>
      <div class="frame corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="beam" aria-hidden="true"></div>
      <div class="status" id="status" role="status" aria-live="polite"></div>
    </div>
    <div class="controls" id="controls"></div>
    <aside class="card picker"><h2>Module</h2><p>Auto lets the Router Agent decide</p><div id="picker"></div></aside>
    <aside class="card actions" id="actions"></aside>
  </section>
  <input type="file" id="file" accept="image/*" hidden>
  <section id="result" aria-live="polite"></section>`;
  $('#file').addEventListener('change', (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) usePhoto(file); });
  $('#controls').addEventListener('click', onControl);
  $('#picker').addEventListener('click', onPick);
  $('#result').addEventListener('click', onResultClick);
  drawIdle();
}

const CONTROLS = {
  camera: ['camera', 'Open camera'], upload: ['upload', 'Upload photo'], capture: ['scan', 'Capture and scan'],
  cancel: ['close', 'Cancel'], again: ['scan', 'Scan another'], retry: ['scan', 'Try again'],
};

function setControls(...names) {
  $('#controls').innerHTML = names.map((n, i) => `<button class="btn ${i ? '' : 'main'}" data-do="${n}">${icon(CONTROLS[n][0])}${CONTROLS[n][1]}</button>`).join('');
}

function setView(state, message = '') {
  $('#viewer').dataset.state = state; // idle | live | scanning | done | error
  $('#video').hidden = state !== 'live';
  $('#photo').hidden = !photo || state === 'live' || state === 'idle';
  if (photo) $('#photo').src = photo;
  $('#status').innerHTML = message;
}

function drawPicker() {
  const active = result?.module ?? chosen;
  const option = (id, name, tag) => `<button class="pick ${id}" data-module="${id}" aria-pressed="${(active ?? '') === id}">${id ? art(id) : icon('route')}<span>${name}<small>${tag}</small></span>${(active ?? '') === id ? icon('check') : ''}</button>`;
  $('#picker').innerHTML = option('', 'Auto', 'Router Agent decides') + Object.entries(MODULES).map(([id, m]) => option(id, m.name, m.tag)).join('');
}

function drawActions() {
  $('#actions').innerHTML = `<h2>Next steps</h2>${result
    ? result.actions.map((a) => `<div class="step">${icon('check')}<div><b>${esc(a.title)}</b><p>${esc(a.detail)}</p></div></div>`).join('')
    : '<p>They appear here after a scan</p>'}`;
}

function drawIdle() {
  stopCamera();
  photo = result = null;
  $('#result').innerHTML = '';
  setView('idle', `${icon('scan')}<b>Ready to scan</b><span>Open the camera or upload a photo</span>`);
  setControls('camera', 'upload');
  drawPicker();
  drawActions();
}

function onControl(event) {
  const action = event.target.closest('[data-do]')?.dataset.do;
  if (action === 'camera') openCamera();
  if (action === 'upload') $('#file').click();
  if (action === 'capture') capture();
  if (action === 'retry') scan();
  if (action === 'again') drawIdle();
  if (action === 'cancel') { request?.abort(); request = null; drawIdle(); }
}

function onPick(event) {
  const button = event.target.closest('[data-module]');
  if (!button || request) return;
  chosen = button.dataset.module || null;
  if (result) { result = null; scan(); } // same photo, different module
  else drawPicker();
}

async function openCamera() {
  const now = visit;
  if (!navigator.mediaDevices?.getUserMedia) return cameraFailed('This browser cannot open the camera here. Use Upload photo.');
  setControls('cancel');
  setView('idle', '<b>Opening camera...</b><span>Allow camera access if the browser asks</span>');
  try {
    const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    // The user may have left or pressed Cancel while the permission box was open.
    if (now !== visit || $('#viewer').dataset.state !== 'idle' || !$('[data-do=cancel]')) return media.getTracks().forEach((t) => t.stop());
    stream = media;
    $('#video').srcObject = stream;
    await $('#video').play();
    setView('live', '<span class="live">Live camera</span>');
    setControls('capture', 'cancel');
  } catch (error) {
    if (now !== visit) return;
    stopCamera();
    cameraFailed(error.name === 'NotAllowedError' ? 'Camera permission is blocked. Allow it in the browser, or use Upload photo.'
      : error.name === 'NotFoundError' ? 'No camera found. Use Upload photo.' : 'The camera could not start. Another app may be using it.');
  }
}

function cameraFailed(message) {
  setView('error', `${icon('alert')}<b>Camera not available</b><span>${message}</span>`);
  setControls('upload', 'camera');
}

function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}

// Makes a photo smaller (longest side = max) so it uploads fast and stays under the size limit.
function shrink(source, width, height, max, quality) {
  const scale = Math.min(1, max / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent PNGs get a white background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

function capture() {
  const video = $('#video');
  if (!video.videoWidth) return toast('The camera is still starting');
  photo = shrink(video, video.videoWidth, video.videoHeight, 1536, 0.88);
  stopCamera();
  scan();
}

async function usePhoto(file) {
  const now = visit;
  request?.abort();
  request = null;
  stopCamera();
  result = null;
  try {
    const bitmap = await createImageBitmap(file);
    if (now !== visit) return;
    photo = shrink(bitmap, bitmap.width, bitmap.height, 1536, 0.88);
    bitmap.close();
  } catch {
    if (now === visit) showError('This file could not be opened. Use a JPG, PNG or WebP photo.', false);
    return;
  }
  scan();
}

async function scan() {
  const mine = new AbortController();
  request = mine;
  result = null;
  $('#result').innerHTML = '';
  setView('scanning', `<b>Scanning...</b><span>Identify, pick a module, find next steps</span>`);
  setControls('cancel');
  drawPicker();
  drawActions();
  try {
    const response = await fetch('/api/scan', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: mine.signal,
      body: JSON.stringify({ image: photo, module: chosen }),
    });
    const json = await response.json().catch(() => null);
    if (request !== mine) return;
    request = null;
    if (!response.ok || !json) return showError(json?.error ?? 'The server gave no answer. Please scan again.');
    result = json;
    drawResult();
  } catch {
    if (request !== mine) return; // cancelled by the user
    request = null;
    showError('Could not reach the DEXVERSE server. Is it still running?');
  }
}

function showError(message, canRetry = true) {
  setView('error', `${icon('alert')}<b>Scan failed</b><span>${esc(message)}</span>`);
  if (canRetry) setControls('retry', 'again');
  else setControls('upload', 'camera');
}

function drawResult() {
  const r = result;
  const m = MODULES[r.module];
  setView('done', `<span class="tag">${art(r.module)}${esc(r.name)}</span>`);
  setControls('again', 'upload');
  drawPicker();
  drawActions();
  const stat = (label, value, extra = '') => `<div class="stat ${extra}"><small>${label}</small><b>${esc(value)}</b></div>`;
  const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
  $('#result').innerHTML = `
    <div class="stats">
      ${stat("AI's own confidence", r.confidence[0].toUpperCase() + r.confidence.slice(1), `conf-${esc(r.confidence)}`)}
      ${stat('Module', m.name)}
      ${r.expiry ? stat(r.expiry.date ? `Expiry ${r.expiry.date}` : 'Expiry', r.expiry.label, `exp-${r.expiry.state}`) : ''}
      <button class="btn main" data-save>${icon('bookmark')}Save discovery</button>
    </div>
    ${r.confidence === 'low' ? `<p class="note">${icon('alert')}The AI is not sure about this one. Try a closer, brighter photo.</p>` : ''}
    ${r.warning ? `<p class="note">${icon('alert')}${esc(r.warning)}</p>` : ''}
    <div class="info">
      <article class="card"><h2>${esc(r.name)}</h2><p>${esc(r.summary)}</p>
        <dl>${r.details.map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`).join('')}</dl>
        ${r.expiry?.calculated ? '<small>Expiry worked out from the manufacturing date and shelf life on the pack.</small>' : ''}</article>
      <article class="card"><h2>Facts</h2><ul>${r.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        ${r.complaint ? `<h2>Complaint draft</h2><p class="draft">${esc(r.complaint)}</p><button class="btn" data-copy>${icon('copy')}Copy complaint</button><small>DEXVERSE does not send it. Fill in the [brackets] and send it yourself.</small>` : ''}</article>
      <article class="card trail"><h2>What each agent did</h2><ol>
        <li>${icon('eye')}<div><b>Vision Agent</b> <small>${seconds(r.timing.visionMs)}</small><p>${esc(r.evidence)}</p></div></li>
        <li>${icon('route')}<div><b>Router Agent</b><p>${esc(r.routeReason)}</p></div></li>
        <li>${icon('bolt')}<div><b>${m.name} Agent</b> <small>${seconds(r.timing.moduleMs)}</small><p>Wrote the facts and next steps with ${esc(r.model)}.</p></div></li></ol></article>
    </div>`;
}

async function onResultClick(event) {
  if (event.target.closest('[data-copy]')) {
    try { await navigator.clipboard.writeText(result.complaint); toast('Complaint copied'); } catch { toast('Copy failed. Select the text and copy it.'); }
  }
  const button = event.target.closest('[data-save]');
  if (button && result) save(button);
}

async function save(button) {
  button.disabled = true;
  const r = result;
  const now = visit;
  const image = new Image();
  image.src = photo;
  await image.decode();
  if (now !== visit) return;
  const before = loadDiscoveries();
  const after = [...before, {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, savedAt: Date.now(),
    name: r.name, module: r.module, summary: r.summary, details: r.details, actions: r.actions, expiryDate: r.expiry?.date ?? null,
    thumb: shrink(image, image.naturalWidth, image.naturalHeight, 320, 0.7),
  }];
  try {
    saveDiscoveries(after);
  } catch {
    button.disabled = false;
    return toast('Browser storage is full. Delete some discoveries first.');
  }
  const [a, b] = [progressOf(before), progressOf(after)];
  const unlocked = b.badges.filter((x, i) => x.earned && !a.badges[i].earned).map((x) => x.name);
  button.innerHTML = `${icon('check')}Saved`;
  updateLevel();
  toast(`+${b.xp - a.xp} XP${unlocked.length ? `. Badge unlocked: ${unlocked.join(', ')}` : ''}${b.level > a.level ? `. Level ${b.level}!` : ''}`);
}
