(function(){
'use strict';
const app = document.getElementById('app');
/* offline: a small notice; everything already saved keeps working */
function netState(){ const el = document.getElementById('offline'); if (el) el.hidden = navigator.onLine !== false; }
window.addEventListener('online', netState); window.addEventListener('offline', netState); netState();
// while online, keep the pictures of a set's questions on the phone, for practice without internet
function warmPics(s){
  if (navigator.onLine === false) return;
  const os = [...s.mcq, ...s.reading.flatMap(r => r.q)].flatMap(m => m.o || []);
  os.forEach(o => { const p = picOf(o); if (!p) return;
    if (p.k === 'flag' && /^[a-z]{2}(-[a-z]{2,3})?$/i.test(p.v)) { const im = new Image(); im.src = `https://flagcdn.com/w320/${p.v.toLowerCase()}.png`; }
    else if (p.k === 'wiki') wikiThumb(p.v).then(src => { if (src) { const im = new Image(); im.src = src; } });
  });
}
/* text size for every page: one button, steps in percent, remembered on this phone */
const ZOOMS = [80, 90, 100, 115, 130, 150, 175, 200];
function applyZoom(z){
  z = ZOOMS.includes(z) ? z : 100;
  app.style.zoom = z === 100 ? '' : String(z / 100);
  const v = document.getElementById('zval'); if (v) v.textContent = z + '%';
  try { localStorage.setItem('lomdim_zoom', String(z)); } catch(e){}
  return z;
}
let zoomNow = 100; try { zoomNow = Number(localStorage.getItem('lomdim_zoom')) || 100; } catch(e){}
zoomNow = applyZoom(zoomNow);
(function(){
  const btn = document.getElementById('zbtn'), panel = document.getElementById('zpanel'); if (!btn) return;
  btn.onclick = () => { panel.hidden = !panel.hidden; btn.setAttribute('aria-expanded', String(!panel.hidden)); };
  panel.onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; const d = Number(b.dataset.z);
    const i = ZOOMS.indexOf(zoomNow); zoomNow = applyZoom(d === 0 ? 100 : ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + d))]); };
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('#zoom')) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
})();

/* ---------------- helpers ---------------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rid = () => Math.random().toString(36).slice(2, 10);
const SUBJECTS = ['מתמטיקה', 'אנגלית', 'עברית ולשון', 'מדעים', 'פיזיקה', 'כימיה', 'ביולוגיה', 'היסטוריה', 'גאוגרפיה', 'תנ״ך', 'אזרחות', 'ספרות', 'ערבית', 'צרפתית', 'ספרדית', 'מחשבים ותכנות', 'תזונה ובריאות', 'ידע כללי'];
const LEVELS = ['כיתה א׳', 'כיתה ב׳', 'כיתה ג׳', 'כיתה ד׳', 'כיתה ה׳', 'כיתה ו׳', 'כיתה ז׳', 'כיתה ח׳', 'כיתה ט׳', 'כיתה י׳', 'כיתה י״א', 'כיתה י״ב', 'אוניברסיטה', 'מבוגרים'];
const LANGS = [['he', 'עברית'], ['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español'], ['ru', 'Русский'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['am', 'አማርኛ'], ['zh', '中文'], ['ja', '日本語']];
const isRtl = s => /[֐-׿؀-ۿ]/.test(s);
const lettersOnly = /^\p{L}{2,14}$/u;
let toastT;
function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }
let cleanup = null;
function leave(){
  app.onchange = null; app.onsubmit = null;
  if (cleanup) { try { cleanup(); } catch(e){} cleanup = null; }
  stopSpeech();
  window.scrollTo(0, 0);
}
function tint(c){ if (c === undefined || c === null) delete app.dataset.c; else app.dataset.c = String(c); }

const I = {
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l2-3h8l2 3h3v11H3z"/><circle cx="12" cy="13" r="4"/></svg>',
  img:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  say:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
  cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 012 2v12"/></svg>',
  abc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="7" r="2.5"/><path d="M11 7h10M11 17h10"/><circle cx="6" cy="17" r="2.5"/></svg>',
  match:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h4a3 3 0 013 3V14" stroke-linecap="round"/></svg>',
  scr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="8" width="6" height="8" rx="1.5"/><rect x="9" y="8" width="6" height="8" rx="1.5"/><rect x="16" y="8" width="6" height="8" rx="1.5"/></svg>',
  pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
  Aa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 19l5-14 5 14M4 14h6"/><circle cx="17.5" cy="15.5" r="3.5"/><path d="M21 12v7"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7M8 11h5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>'
};

/* ---------------- the app's pencil friend ---------------- */
/* ---------------- the app's little friends: a different one for each subject ---------------- */
// all drawn here, same friendly face: pencil (general), apple with a muscle (nutrition and sport),
// flask (science), calculator (math), book (Hebrew, Bible, history, literature), globe (geography),
// speech bubble (languages), robot (computers)
function mascotFace(dy, mood){
  const eyes = mood === 'happy' ? '<path d="M24 41q3-4 6 0M34 41q3-4 6 0" stroke="#2a2f3d" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    : mood === 'think' ? '<circle cx="27" cy="39" r="3" fill="#2a2f3d"/><circle cx="37" cy="39" r="3" fill="#2a2f3d"/><circle cx="28" cy="38" r="1" fill="#fff"/><circle cx="38" cy="38" r="1" fill="#fff"/>'
    : '<circle cx="27" cy="41" r="3.2" fill="#2a2f3d"/><circle cx="37" cy="41" r="3.2" fill="#2a2f3d"/><circle cx="28.2" cy="39.8" r="1.1" fill="#fff"/><circle cx="38.2" cy="39.8" r="1.1" fill="#fff"/>';
  const mouth = mood === 'think' ? '<ellipse cx="32" cy="50" rx="2.6" ry="2.2" fill="#2a2f3d"/>' : mood === 'happy' ? '<path d="M25 48q7 9 14 0z" fill="#2a2f3d"/><path d="M28 51q4 3 8 0" fill="#ff7a8a"/>' : '<path d="M26 49q6 6 12 0" stroke="#2a2f3d" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  return `<g transform="translate(0 ${dy})"><circle cx="22" cy="48" r="3" fill="#ff8fab" opacity=".55"/><circle cx="42" cy="48" r="3" fill="#ff8fab" opacity=".55"/>${eyes}${mouth}</g>`;
}
const MASCOT_BODY = {
  pencil: ['<rect x="17" y="4" width="30" height="14" rx="6" fill="#ff8fab"/><rect x="17" y="15" width="30" height="8" fill="#c7cdd9"/><rect x="17" y="17.5" width="30" height="2" fill="#aab2c2"/><rect x="17" y="23" width="30" height="50" fill="#ffc93c"/><rect x="27" y="23" width="10" height="50" fill="#ffd866"/><path d="M17 73h30l-15 25z" fill="#f3cf9c"/><path d="M27.5 90.5h9L32 98z" fill="#3a3f4b"/>', 0],
  apple: ['<path d="M32 30c-4-6-14-7-20 0-8 9-6 28 3 38 5 6 11 7 17 3 6 4 12 3 17-3 9-10 11-29 3-38-6-7-16-6-20 0z" fill="#ff5d6c"/><path d="M20 40c-2 4-3 9-2 13" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45" fill="none"/><path d="M32 30c0-6 1-10 4-14" stroke="#7a4b2a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M36 18c6-6 13-5 15-2-4 5-10 6-15 2z" fill="#3cc46f"/><path d="M49 58h7c3 0 4-3 3-6l-1-9" stroke="#ff5d6c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="55" cy="53" rx="5" ry="4" fill="#ff5d6c"/><circle cx="58" cy="40" r="4.8" fill="#ff5d6c"/><path d="M51 52q4-4 8-1" stroke="#e8404f" stroke-width="1.8" fill="none" stroke-linecap="round"/>', 12],
  flask: ['<rect x="25" y="8" width="14" height="6" rx="2" fill="#aab2c2"/><path d="M27 14h10v22l17 46c2 6-2 12-8 12H18c-6 0-10-6-8-12l17-46z" fill="#e8f4ff" stroke="#b9cbe0" stroke-width="2"/><path d="M15 70h34l5 12c2 6-2 12-8 12H18c-6 0-10-6-8-12z" fill="#4fd0e3"/><circle cx="26" cy="78" r="3" fill="#fff" opacity=".7"/><circle cx="38" cy="84" r="2" fill="#fff" opacity=".7"/><circle cx="30" cy="4" r="2.5" fill="#4fd0e3" opacity=".8"/><circle cx="37" cy="1" r="1.6" fill="#4fd0e3" opacity=".6"/>', 14],
  calc: ['<rect x="12" y="10" width="40" height="84" rx="9" fill="#7a48dc"/><rect x="17" y="16" width="30" height="16" rx="4" fill="#d9f7e3"/><text x="44" y="28.5" font-size="10" font-family="monospace" text-anchor="end" fill="#2a2f3d">123</text>' + [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${18 + c * 10}" y="${66 + r * 9}" width="7" height="6" rx="2" fill="${c === 2 && r === 2 ? '#ffc93c' : '#b9a3f0'}"/>`).join('')).join('') + '<rect x="17" y="34" width="30" height="28" rx="6" fill="#ffd866"/>', 6],
  book: ['<rect x="10" y="16" width="44" height="76" rx="6" fill="#2f55e4"/><rect x="14" y="20" width="40" height="68" rx="4" fill="#5a7bf0"/><rect x="10" y="16" width="8" height="76" rx="3" fill="#2242b8"/><rect x="50" y="22" width="4" height="64" fill="#f5f0e6"/><rect x="24" y="74" width="22" height="4" rx="2" fill="#ffc93c"/>', 10],
  globe: ['<path d="M18 92h28" stroke="#7a4b2a" stroke-width="5" stroke-linecap="round"/><path d="M32 82v10" stroke="#7a4b2a" stroke-width="4"/><path d="M8 50a26 26 0 0 0 48 12" stroke="#c7cdd9" stroke-width="3" fill="none"/><circle cx="32" cy="50" r="26" fill="#4fa8ff"/><path d="M14 40c6-6 12-4 14 2s-4 10-10 8-8-6-4-10zM38 26c8 2 14 8 14 14-6 0-10-4-14-2s-6-8 0-12zM40 62c6-2 10 2 8 8s-10 4-10-2z" fill="#3cc46f"/>', 10],
  bubble: ['<path d="M10 20h44a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H30l-14 14 2-14h-8a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8z" fill="#ff8fab"/><path d="M14 26h10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/><text x="51" y="72" font-size="11" font-weight="800" font-family="sans-serif" text-anchor="end" fill="#fff" opacity=".9">Aa</text>', 6],
  robot: ['<path d="M32 6v10" stroke="#aab2c2" stroke-width="3"/><circle cx="32" cy="6" r="4" fill="#ff5d6c"/><rect x="10" y="16" width="44" height="54" rx="12" fill="#c7d3e6"/><rect x="15" y="24" width="34" height="38" rx="9" fill="#f3f7fc"/><rect x="4" y="34" width="6" height="16" rx="3" fill="#aab2c2"/><rect x="54" y="34" width="6" height="16" rx="3" fill="#aab2c2"/><rect x="18" y="72" width="28" height="22" rx="6" fill="#4fa8ff"/><circle cx="32" cy="83" r="4" fill="#ffc93c"/>', 2]
};
function mascotKind(s, text){
  const t = [s && s.folder, s && s.title, text].filter(Boolean).join(' ');
  if (/מתמטיקה|חשבון|גאומטר|גיאומטר|אלגבר|משווא|שברים|math/i.test(t)) return 'calc';
  if (/תזונה|בריאות|ספורט|כושר|אימון|שריר|גוף האדם|nutrition|sport/i.test(t)) return 'apple';
  if (/מדע|פיזיקה|כימיה|ביולוגיה|טבע|science|physics|chemistry|biology/i.test(t)) return 'flask';
  if (/מחשב|תכנות|קוד|computer|coding/i.test(t)) return 'robot';
  if (/גאוגרפ|גיאוגרפ|מפה|יבשות|geograph/i.test(t)) return 'globe';
  if (/היסטוריה|תנ״ך|תנ"ך|תנך|ספרות|אזרחות|עברית|לשון|history|literature/i.test(t)) return 'book';
  if (/אנגלית|ערבית|צרפתית|ספרדית|רוסית|גרמנית|english|arabic|french|spanish/i.test(t) || (s && s.cards && learnCode(s) !== 'he')) return 'bubble';
  return 'pencil';
}
function mascot(mood, kind){
  const [body, dy] = MASCOT_BODY[kind] || MASCOT_BODY.pencil;
  return `<svg class="mascot ${mood || ''} m-${kind || 'pencil'}" viewBox="0 0 64 104" aria-hidden="true">${body}${mascotFace(dy, mood)}</svg>`;
}
function confetti(){
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch(e){}
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: 40 }, (_, i) => `<i data-c="${i % 6}" style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random()}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
}


/* ---------------- picture answers: "[flag:fr]", "[emoji:🦁]", "[wiki:Eiffel Tower]" ---------------- */
const PIC_RE = /^\[(flag|emoji|wiki):([^\]]{1,80})\]$/;
const picOf = o => { const m = String(o || '').trim().match(PIC_RE); return m ? { k: m[1], v: m[2].trim() } : null; };
function picText(o){
  const p = picOf(o); if (!p) return String(o);
  if (p.k === 'flag') return /^[a-z]{2}$/i.test(p.v) ? String.fromCodePoint(...[...p.v.toUpperCase()].map(c => 0x1F1A5 + c.charCodeAt(0))) : p.v;
  return p.v;
}
function optSpan(o){
  const p = picOf(o);
  if (!p) return `<span dir="auto">${esc(o)}</span>`;
  if (p.k === 'flag' && /^[a-z]{2}(-[a-z]{2,3})?$/i.test(p.v)) return `<span class="opic"><img src="https://flagcdn.com/w320/${esc(p.v.toLowerCase())}.png" alt="דגל" loading="lazy" onerror="this.replaceWith(document.createTextNode('${picText(o)}'))"></span>`;
  if (p.k === 'emoji') return `<span class="opic oemo" aria-hidden="true">${esc(p.v)}</span>`;
  if (p.k === 'wiki') { setTimeout(loadWikiPics, 0); return `<span class="opic"><img data-wiki="${esc(p.v)}" alt="תמונה"></span>`; }
  return `<span dir="auto">${esc(p.v)}</span>`;
}
const allPics = os => os.length > 1 && os.every(o => picOf(o));
const wikiCache = (() => { try { return JSON.parse(localStorage.getItem('lomdim_wiki') || '{}') || {}; } catch(e){ return {}; } })();
async function wikiThumb(title){
  if (title in wikiCache) return wikiCache[title];
  let src = '';
  for (const host of ['en', 'he']) {
    try { const r = await fetch(`https://${host}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`); if (!r.ok) continue;
      const d = await r.json(); src = (d.thumbnail && d.thumbnail.source) || (d.originalimage && d.originalimage.source) || ''; if (src) break; } catch(e){}
  }
  wikiCache[title] = src; try { localStorage.setItem('lomdim_wiki', JSON.stringify(wikiCache)); } catch(e){}
  return src;
}
function loadWikiPics(){
  document.querySelectorAll('img[data-wiki]:not([data-w])').forEach(img => {
    img.dataset.w = '1';
    wikiThumb(img.dataset.wiki).then(src => { if (src) img.src = src; else img.replaceWith(document.createTextNode(img.dataset.wiki)); });
  });
}
/* ---------------- speech ---------------- */
// A natural voice made on the server (Gemini text-to-speech, kept on the phone after the first time),
// and the phone's own best voice when the server voice is not available.
const canSpeak = (() => { try { return 'speechSynthesis' in window || typeof Audio !== 'undefined'; } catch(e){ return false; } })();
function guessLang(text, hint){
  if (hint) return String(hint).slice(0, 2).toLowerCase();
  const t = String(text);
  if (/[؀-ۿ]/.test(t)) return 'ar'; if (/[֐-׿]/.test(t)) return 'he';
  if (/[Ѐ-ӿ]/.test(t)) return 'ru'; if (/[぀-ヿ]/.test(t)) return 'ja';
  if (/[一-鿿]/.test(t)) return 'zh'; if (/[ሀ-፿]/.test(t)) return 'am';
  return 'en';
}
let voices = [];
try { const lv = () => { voices = speechSynthesis.getVoices() || []; }; lv(); speechSynthesis.onvoiceschanged = lv; } catch(e){}
function bestVoice(lang){
  const score = v => (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/enhanced|premium|siri/i.test(v.name) ? 3 : 0) + (v.localService === false ? 1 : 0);
  return voices.filter(v => String(v.lang).toLowerCase().replace('_', '-').startsWith(lang)).sort((x, y) => score(y) - score(x))[0] || null;
}
function speakLocal(text, lang){
  try {
    if (!('speechSynthesis' in window)) return Promise.resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = .92;
    const v = bestVoice(lang); if (v) u.voice = v;
    return new Promise(res => { u.onend = u.onerror = () => res(); speechSynthesis.speak(u); setTimeout(res, 60000); });
  } catch(e){ return Promise.resolve(); }
}
let player = null, speakSeq = 0, ttsFails = 0;
function stopSpeech(){ speakSeq++; try { speechSynthesis.cancel(); } catch(e){} if (player) { try { player.pause(); player.onended && player.onended(); } catch(e){} player = null; } document.querySelectorAll('[data-say].busy').forEach(b => b.classList.remove('busy')); }
function chunksOf(text){
  const out = []; let cur = '';
  for (const piece of String(text).replace(/([.!?…؟。\n])\s+/g, '$1\u0001').split('\u0001')) {
    if (cur && (cur + ' ' + piece).length > 380) { out.push(cur); cur = ''; }
    cur = cur ? cur + ' ' + piece : piece;
    while (cur.length > 420) { out.push(cur.slice(0, 400)); cur = cur.slice(400); }
  }
  if (cur.trim()) out.push(cur);
  return out;
}
async function ttsBlob(text, lang){
  const key = new Request(location.origin + '/__tts/' + lang + '/' + encodeURIComponent(text).slice(0, 1800));
  let cache = null;
  try { cache = await caches.open('lomdim-tts2'); const hit = await cache.match(key); if (hit) return await hit.blob(); } catch(e){}
  if (ttsFails >= 3 || navigator.onLine === false) return null;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), text.length < 60 ? 5000 : 9000);
  try {
    const r = await fetch('/api/tts', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang }) });
    if (!r.ok) { ttsFails++; return null; }
    const blob = await r.blob(); ttsFails = 0;
    try { if (cache) await cache.put(key, new Response(blob, { headers: { 'content-type': 'audio/wav' } })); } catch(e){}
    return blob;
  } catch(e) { ttsFails++; return null; } finally { clearTimeout(t); }
}
// one audio element for the whole app: it is "unlocked" inside the tap itself, so phones let it play
// even when the sound arrives from the server a moment later
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
let audioEl = null;
function unlockAudio(){
  try {
    if (!audioEl) { audioEl = new Audio(); audioEl.preload = 'auto'; }
    if (!audioEl.dataset.ok) { audioEl.src = SILENT; const p = audioEl.play(); if (p && p.then) p.then(() => { audioEl.dataset.ok = '1'; }).catch(() => {}); }
  } catch(e){}
}
function playBlob(blob){
  return new Promise(res => {
    if (!audioEl) audioEl = new Audio();
    const url = URL.createObjectURL(blob), a = audioEl; player = a;
    let fin = false; const done = ok => { if (fin) return; fin = true; a.onended = a.onerror = null; URL.revokeObjectURL(url); res(ok); };
    a.onended = () => done(true); a.onerror = () => done(false);
    a.src = url;
    const p = a.play(); if (p && p.catch) p.catch(() => done(false));
  });
}
async function speak(text, lang){
  if (!canSpeak || !String(text).trim()) return;
  ttsUsed = true;
  speakSeq++; try { speechSynthesis.cancel(); } catch(e){} if (player) { try { player.pause(); } catch(e){} } const my = speakSeq;
  lang = guessLang(text, lang);
  const parts = chunksOf(text);
  let next = ttsBlob(parts[0], lang);
  for (let i = 0; i < parts.length; i++) {
    const blob = await next;
    if (my !== speakSeq) return;
    if (i + 1 < parts.length) next = ttsBlob(parts[i + 1], lang);
    if (!blob || !(await playBlob(blob))) { if (my === speakSeq) return speakLocal(parts.slice(i).join(' '), lang); return; }
    if (my !== speakSeq) return;
  }
}
const sayBtn = (text, lang, cls = 'iconbtn') => canSpeak ? `<button class="${cls} say" type="button" data-say="${esc(text)}" data-lang="${esc(lang || '')}" aria-label="השמע">${I.say}</button>` : '';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]'); if (!b) return;
  e.stopPropagation(); e.preventDefault();
  if (b.classList.contains('busy')) return stopSpeech();
  unlockAudio(); try { speechSynthesis.resume(); } catch(err){}
  stopSpeech(); b.classList.add('busy'); b.setAttribute('aria-label', 'עצור');
  speak(b.dataset.say, b.dataset.lang).finally(() => { b.classList.remove('busy'); b.setAttribute('aria-label', 'השמע'); });
}, true);
// any first tap anywhere unlocks sound for the automatic readings (dictation)
document.addEventListener('pointerdown', () => unlockAudio(), { once: true, capture: true });

/* ---------------- storage (on this device) ---------------- */
const LKEY = 'lomdim_sets_v1', CODEKEY = 'lomdim_access_code';
function lget(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lset(k, v){ try { localStorage.setItem(k, v); return true; } catch(e){ return false; } }
let sets = [];
// if loading ever fails, keep a copy of what was saved so nothing is lost when the app saves again
sets = (() => { try { return (JSON.parse(lget(LKEY) || '[]') || []).map(fixSet); } catch(e){ const raw = lget(LKEY); if (raw) lset(LKEY + '_rescue', raw); return []; } })();
sets.sort((a, b) => (b.updated || 0) - (a.updated || 0));
function persist(){
  if (lset(LKEY, JSON.stringify(sets))) return true;
  // the phone's storage is full: drop what can be made again, then try once more
  sets.forEach(x => { delete x.nextStory; x.wordTr = {}; x.sentInfo = {}; x.reading.forEach(r => { delete r.gloss; }); if (x.reading.length > 5) x.reading = x.reading.slice(-5); });
  if (lset(LKEY, JSON.stringify(sets))) { toast('הטלפון כמעט מלא: פיניתי מקום (סיפורים ישנים ותרגומים). כדאי למחוק סטים שלא צריך.'); return true; }
  alert('אין מספיק מקום בטלפון כדי לשמור. שמור גיבוי במסך הבית ומחק סטים שלא צריך, אחרת השינויים האחרונים לא יישמרו.');
  return false;
}
function saveSet(s){
  coachAdopt(s); s.updated = Date.now(); if (!sets.includes(s)) sets.unshift(s); persist(); }
let saveT; function saveSoon(s){ clearTimeout(saveT); saveT = setTimeout(() => saveSet(s), 700); }
function removeSet(s){ sets = sets.filter(x => x !== s); persist(); }
function getSet(id){ return sets.find(s => s.id === id); }
function fixSet(s){
  s = s || {};
  const arr = v => Array.isArray(v) ? v : [];
  if (Array.isArray(s.mcq)) cleanQs(s.mcq);
  if (Array.isArray(s.reading)) s.reading.forEach(r => r && Array.isArray(r.q) && cleanQs(r.q));
  return { id: s.id || ('s' + rid()), title: s.title || 'סט ללא שם', created: s.created || Date.now(), updated: s.updated || Date.now(),
    color: Number.isInteger(s.color) ? Math.abs(s.color) % 6 : sets.length % 6,
    termLang: s.termLang || '', defLang: s.defLang || '', alphabet: !!s.alphabet, example: !!s.example,
    cards: arr(s.cards), mcq: arr(s.mcq), scr: arr(s.scr), topics: arr(s.topics), lesson: arr(s.lesson), reading: arr(s.reading),
    known: s.known && typeof s.known === 'object' ? s.known : {}, best: s.best && typeof s.best === 'object' ? s.best : {},
    srs: s.srs && typeof s.srs === 'object' ? s.srs : {}, folder: typeof s.folder === 'string' ? s.folder.slice(0, 40) : '', last: typeof s.last === 'string' ? s.last : '', nextStory: s.nextStory && s.nextStory.r ? s.nextStory : undefined, vok: s.vok && typeof s.vok === 'object' ? s.vok : {}, wordTr: s.wordTr && typeof s.wordTr === 'object' ? s.wordTr : {}, sentInfo: s.sentInfo && typeof s.sentInfo === 'object' ? s.sentInfo : {}, level: typeof s.level === 'string' ? s.level.slice(0, 30) : '', learn: typeof s.learn === 'string' ? s.learn.slice(0, 5) : '', challenge: s.challenge && typeof s.challenge === 'object' ? s.challenge : null };
}

/* An option like "five (חמש)" gives the answer away: drop a bracketed part written in another script than the option itself. */
// function declarations, not consts: fixSet() uses these while saved sets load at startup
function scriptOf(t){ return /[\u0590-\u05FF]/.test(t) ? 'he' : /[\u0600-\u06FF]/.test(t) ? 'ar' : /\p{L}/u.test(t) ? 'x' : ''; }
// no answer keeps a bracketed part at its end (a translation or hint there gives the answer away);
// in math, brackets are part of the answer, so there only a bracket in another language is removed
function cleanOpt(o){
  const m = String(o).match(/^(.*?\S)(\s*)[(（]([^()（）]+)[)）]\s*$/);
  if (!m || !/[\p{L}\p{N}]/u.test(m[3])) return o;
  const math = /[=+\-×÷*/^²³√<>≤≥]|\d\s*[a-z]\b/i.test(o), a = scriptOf(m[1]), b = scriptOf(m[3]), other = a && b && a !== b;
  return other || (!math && m[2]) ? m[1] : o;
}
function cleanQs(qs){ qs.forEach(m => { if (m && Array.isArray(m.o)) m.o = m.o.map(cleanOpt); }); }
/* ---------------- shaping the AI answer ---------------- */
function normalize(r){
  const o = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const str = v => typeof v === 'string' ? v.trim() : (typeof v === 'number' ? String(v) : '');
  const arr = v => Array.isArray(v) ? v : [];
  return {
    title: str(o.title).slice(0, 60),
    termLang: str(o.termLang).slice(0, 12), defLang: str(o.defLang).slice(0, 12), alphabet: o.alphabet === true,
    cards: arr(o.cards).map(c => ({ t: str(c && c.term), d: str(c && c.def) })).filter(c => c.t && c.d),
    mcq: arr(o.mcq).map(m => { const opts = arr(m && m.options).map(str).map(cleanOpt).filter(Boolean); return { q: str(m && m.q), o: opts, a: Number(m && m.answer), x: str(m && m.explain) }; })
      .filter(m => m.q && m.o.length >= 2 && m.o.length <= 6 && Number.isInteger(m.a) && m.a >= 0 && m.a < m.o.length),
    scr: arr(o.scramble).map(s => ({ w: str(s && s.word), h: str(s && s.hint) })).filter(s => lettersOnly.test(s.w)),
    topics: arr(o.topics).map(t => ({ name: str(t && t.name).slice(0, 80), q: str(t && t.query).slice(0, 120) })).filter(t => t.name && t.q),
    lesson: arr(o.lesson).map(x => ({ h: str(x && x.title).slice(0, 100), b: str(x && x.body).slice(0, 3000) })).filter(x => x.h && x.b),
    reading: (Array.isArray(o.reading) ? o.reading : (o.reading ? [o.reading] : [])).map(r => ({
      title: str(r && r.title).slice(0, 100), lang: str(r && r.lang).slice(0, 12), text: str(r && r.text).slice(0, 6000), instr: str(r && r.instructions).slice(0, 300),
      q: arr(r && r.questions).map(m => {
          const ans = str(m && (m.answer_text || (m.open && typeof m.open === 'string' ? m.open : '')));
          if (m && m.open && ans) return { q: str(m.q), o: [], a: -1, open: true, ans: ans.slice(0, 300), x: str(m.explain) };
          const opts = arr(m && m.options).map(str).map(cleanOpt).filter(Boolean); return { q: str(m && m.q), o: opts, a: Number(m && m.answer), x: str(m && m.explain) }; })
        .filter(m => m.q && (m.open || (m.o.length >= 2 && m.o.length <= 6 && Number.isInteger(m.a) && m.a >= 0 && m.a < m.o.length)))
    })).filter(r => r.text.length > 40)
  };
}
function mergeInto(s, p){
  if (!s.title || s.title === 'סט ללא שם') s.title = p.title || s.title;
  s.termLang = s.termLang || p.termLang; s.defLang = s.defLang || p.defLang; s.alphabet = s.alphabet || p.alphabet;
  const ck = new Set(s.cards.map(c => c.t.toLowerCase()));
  (p.cards || []).forEach(c => { const k = c.t.toLowerCase(); if (!ck.has(k)) { ck.add(k); s.cards.push({ id: 'c' + rid(), t: c.t, d: c.d }); } });
  const qk = new Set(s.mcq.map(m => m.q));
  (p.mcq || []).forEach(m => { if (!qk.has(m.q)) { qk.add(m.q); s.mcq.push({ id: 'q' + rid(), q: m.q, o: m.o, a: m.a, x: m.x }); } });
  const sk = new Set(s.scr.map(x => x.w.toLowerCase()));
  (p.scr || []).forEach(x => { const k = x.w.toLowerCase(); if (!sk.has(k)) { sk.add(k); s.scr.push({ id: 'w' + rid(), w: x.w, h: x.h }); } });
  const tk = new Set(s.topics.map(t => t.name));
  (p.topics || []).forEach(t => { if (!tk.has(t.name)) { tk.add(t.name); s.topics.push(t); } });
  (p.lesson || []).forEach(x => s.lesson.push(x));
  (p.reading || []).forEach(r => s.reading.push({ id: 'r' + rid(), ...r }));
}

/* ---------------- server calls ---------------- */
const ERR = {
  need_code:'צריך קוד גישה כדי ליצור סטים.',
  rate:'היו הרבה בקשות בזמן קצר. נסה שוב בעוד כמה דקות.',
  busy:'השירות עמוס כרגע. נסה שוב בעוד דקה.',
  bad_json:'התשובה הגיעה משובשת. לחץ שוב על "צור תרגול".',
  too_big:'התמונות גדולות מדי. נסה פחות דפים בבת אחת.',
  no_key:'האפליקציה עוד לא הוגדרה: חסר מפתח API בשרת.',
  offline:'אין חיבור לאינטרנט. התרגול עובד גם בלי אינטרנט, אבל יצירת סט צריכה חיבור.',
  no_server:'לא נמצא שרת. האפליקציה צריכה לרוץ מכתובת האתר שלה, לא כקובץ מקומי.'
};
const errText = e => ERR[e && e.code] || 'משהו השתבש. נסה שוב.';
async function callApi(payload, signal){
  let r;
  try {
    r = await fetch('/api/generate', { method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-access-code': lget(CODEKEY) || '' }, body: JSON.stringify(payload) });
  } catch(e) {
    if (e && e.name === 'AbortError') throw e;
    const err = new Error('net'); err.code = navigator.onLine === false ? 'offline' : 'no_server'; throw err;
  }
  let data = null; try { data = await r.json(); } catch(e){}
  if (!r.ok) {
    const err = new Error('api'); err.code = (data && data.code) || (r.status === 404 ? 'no_server' : r.status === 413 ? 'too_big' : 'server'); throw err;
  }
  return data;
}
function blobToB64(blob){ return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob); }); }
async function prepImage(file){
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const max = 1600, s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .82));
    if (blob) return { type: 'image/jpeg', data: await blobToB64(blob) };
  } catch(e){}
  return { type: /^image\/(jpeg|png|webp|gif)$/.test(file.type) ? file.type : 'image/jpeg', data: await blobToB64(file) };
}

/* ---------------- photo check and editing ---------------- */
async function loadBitmap(file){
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch(e) { return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
}
// sharpness: how much the brightness changes between neighbouring pixels (Laplacian variance) on a small copy
async function blurScore(file){
  try {
    const bmp = await loadBitmap(file), w = 360, h = Math.max(1, Math.round(bmp.height * w / bmp.width));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, w, h);
    const px = cx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = .299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2];
    let sum = 0, sq = 0, n = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
      sum += l; sq += l * l; n++;
    }
    const m = sum / n; return sq / n - m * m;
  } catch(e) { return null; }
}
const BLURRY = 70;
function checkPage(p){ blurScore(p.file).then(v => { p.blurry = v != null && v < BLURRY; if (curView === 'create' && typeof redrawPages === 'function') redrawPages(); }); }
let redrawPages = null;

/* ---------------- share links (the whole set travels inside the link) ---------------- */
function b64url(bytes){ let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64url(str){ str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const b = atob(str); const out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
async function encodeSet(s){
  const slim = { t: s.title, tl: s.termLang, dl: s.defLang, a: s.alphabet ? 1 : 0, k: s.color,
    c: s.cards.map(c => [c.t, c.d]), q: s.mcq.map(m => [m.q, m.o, m.a, m.x]), w: s.scr.map(x => [x.w, x.h]),
    tp: s.topics.map(t => [t.name, t.q]), l: s.lesson.map(x => [x.h, x.b]),
    r: s.reading.map(r => [r.title, r.lang, r.text, r.q.map(m => m.open ? [m.q, [], -1, m.x, m.ans] : [m.q, m.o, m.a, m.x]), r.instr || '']),
    ch: { n: lget('lomdim_name') || '', m: s.best.matchTime || null, t: s.best.test == null ? null : s.best.test }, f: s.folder || '' };
  const bytes = new TextEncoder().encode(JSON.stringify(slim));
  if ('CompressionStream' in window) {
    try { const st = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'z' + b64url(new Uint8Array(await new Response(st).arrayBuffer())); } catch(e){}
  }
  return 'j' + b64url(bytes);
}
async function packJson(obj){
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if ('CompressionStream' in window) {
    try { const st = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'z' + b64url(new Uint8Array(await new Response(st).arrayBuffer())); } catch(e){}
  }
  return 'j' + b64url(bytes);
}
async function unpackJson(str){
  const kind = str[0], bytes = unb64url(str.slice(1));
  let raw;
  if (kind === 'z') { const st = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')); raw = new Uint8Array(await new Response(st).arrayBuffer()); }
  else raw = bytes;
  return JSON.parse(new TextDecoder().decode(raw));
}
async function decodeSet(str){ return setFromSlim(await unpackJson(str)); }
function setFromSlim(o){
  const arr = v => Array.isArray(v) ? v : [];
  const s = fixSet({ title: String(o.t || 'סט משותף').slice(0, 60), termLang: o.tl, defLang: o.dl, alphabet: !!o.a, color: Number.isInteger(o.k) ? o.k : 0, folder: String(o.f || '') });
  if (o.ch && (o.ch.m || o.ch.t != null)) s.challenge = { n: String(o.ch.n || '').slice(0, 30), m: typeof o.ch.m === 'number' ? o.ch.m : null, t: typeof o.ch.t === 'number' ? o.ch.t : null };
  mergeInto(s, normalize({
    cards: arr(o.c).map(x => ({ term: x[0], def: x[1] })), mcq: arr(o.q).map(x => ({ q: x[0], options: x[1], answer: x[2], explain: x[3] })),
    scramble: arr(o.w).map(x => ({ word: x[0], hint: x[1] })), topics: arr(o.tp).map(x => ({ name: x[0], query: x[1] })), lesson: arr(o.l).map(x => ({ title: x[0], body: x[1] })),
    reading: arr(o.r).map(x => ({ title: x[0], lang: x[1], text: x[2], instructions: x[4] || '', questions: arr(x[3]).map(m => m[4] ? { q: m[0], open: true, answer_text: m[4], explain: m[3] } : { q: m[0], options: m[1], answer: m[2], explain: m[3] }) }))
  }));
  return s;
}
async function shareSet(s){
  if (!lget('lomdim_name')) { const n = prompt('איך לקרוא לך באתגר? (החבר יראה את השם ואת השיאים שלך)', ''); if (n && n.trim()) lset('lomdim_name', n.trim().slice(0, 30)); }
  let url, data;
  try { data = await encodeSet(s); url = location.origin + '/#s=' + data; } catch(e) { return toast('לא הצלחתי ליצור קישור'); }
  // a short link (the set is kept on the server under a 6-letter code); the long link still works without it
  try { const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'put', data }) });
    const d = await r.json(); if (r.ok && d.code) url = location.origin + '/#k=' + d.code; } catch(e){}
  const chText = (s.best.test != null || s.best.matchTime) ? ' · נסה לשבור את השיא שלי!' : '';
  if (navigator.share) { try { await navigator.share({ title: s.title, text: 'סט לתרגול: ' + s.title + chText, url }); return; } catch(e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } catch(e) { prompt('העתק את הקישור:', url); }
}

/* ---------------- install to home screen ---------------- */
let installEvt = null;
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (curView === 'home') viewHome(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('האפליקציה הותקנה'); if (curView === 'home') viewHome(); });
function installHtml(){
  if (isStandalone() || lget('lomdim_install_hide')) return '';
  if (installEvt) return `<div class="install"><img src="/icon-192.png" alt=""><div class="grow"><strong>התקן את האפליקציה</strong><p class="small muted">אייקון במסך הבית, פותח במסך מלא.</p></div><button class="btn primary" data-a="install">התקן</button></div>`;
  if (isIOS) return `<div class="install"><img src="/icon-192.png" alt=""><div class="grow"><strong>הוסף למסך הבית</strong><p class="small muted">ב-Safari: כפתור השיתוף ואז "הוסף למסך הבית".</p></div><button class="iconbtn" data-a="hideinstall" aria-label="סגור">${I.close}</button></div>`;
  return '';
}

/* ---------------- file pickers ---------------- */
let onPicked = null;
['pickCam', 'pickGal'].forEach(id => {
  const el = document.getElementById(id);
  el.addEventListener('change', () => { const files = [...(el.files || [])]; el.value = ''; if (onPicked && files.length) onPicked(files); });
});
let onPickedJson = null;
(() => { const el = document.createElement('input'); el.type = 'file'; el.accept = '.json,application/json'; el.id = 'pickJson'; el.className = 'vh'; el.tabIndex = -1;
  el.addEventListener('change', () => { const f = el.files && el.files[0]; el.value = ''; if (f && onPickedJson) onPickedJson(f); }); document.body.appendChild(el); })();
function openPicker(which){ const el = document.getElementById(which === 'cam' ? 'pickCam' : 'pickGal'); el.value = ''; el.click(); }


/* ---------------- mini games while waiting ---------------- */
const GAMES = [['bub', 'בועות'], ['math', 'חשבון מהיר'], ['simon', 'זיכרון צבעים']];
function gameZone(){
  let last = lget('lomdim_game') || 'bub';
  if (!GAMES.some(g => g[0] === last)) last = 'bub';
  return `<section class="gamezone" id="gz">
    <div class="row between"><strong>משחק בזמן שמחכים</strong><span class="small muted count" id="gscore"></span></div>
    <div class="gtabs" role="tablist">${GAMES.map(([id, n], i) => `<button type="button" role="tab" data-c="${[1, 3, 4][i]}" data-g="${id}" aria-selected="${id === last}">${n}</button>`).join('')}</div>
    <div class="garea" id="garea"></div>
  </section>`;
}
function startGames(){
  const gz = document.getElementById('gz'); if (!gz) return () => {};
  const area = document.getElementById('garea'), scoreEl = document.getElementById('gscore');
  let stopCur = () => {};
  const best = id => +(lget('lomdim_best_' + id) || 0);
  function show(score, id){
    if (score > best(id)) lset('lomdim_best_' + id, String(score));
    scoreEl.textContent = 'ניקוד ' + score + ' · שיא ' + Math.max(best(id), score);
  }
  function run(id){
    stopCur(); lset('lomdim_game', id);
    gz.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.g === id)));
    area.innerHTML = ''; area.onclick = null;
    stopCur = ({ bub: gameBubbles, math: gameMath, simon: gameSimon })[id](area, sc => show(sc, id));
  }
  gz.addEventListener('click', e => { const t = e.target.closest('[data-g]'); if (t) run(t.dataset.g); });
  run(lget('lomdim_game') && GAMES.some(g => g[0] === lget('lomdim_game')) ? lget('lomdim_game') : 'bub');
  return () => stopCur();
}
function gameBubbles(area, report){
  let score = 0; report(0);
  area.classList.add('bubbles');
  const spawn = () => {
    const b = document.createElement('button');
    const size = 38 + Math.random() * 34;
    b.type = 'button'; b.className = 'bubble'; b.dataset.c = String(Math.random() * 6 | 0);
    b.style.width = b.style.height = size + 'px';
    b.style.left = Math.random() * (area.clientWidth - size) + 'px';
    b.style.animationDuration = (3.2 + Math.random() * 2.5) + 's';
    b.style.setProperty('--y', (10 + Math.random() * 70) + '%');
    b.setAttribute('aria-label', 'בועה');
    b.onclick = () => { score++; report(score); b.classList.add('pop'); setTimeout(() => b.remove(), 180); };
    area.appendChild(b);
    setTimeout(() => b.remove(), 6500);
  };
  const iv = setInterval(spawn, 650); spawn();
  return () => { clearInterval(iv); area.classList.remove('bubbles'); area.innerHTML = ''; };
}
function gameMath(area, report){
  let score = 0, streak = 0, stopped = false, t = 0; report(0);
  function next(){
    if (stopped) return;
    const lvl = Math.min(4, 1 + Math.floor(streak / 4));
    const ops = lvl < 2 ? ['+', '−'] : ['+', '−', '×'];
    const op = ops[Math.random() * ops.length | 0];
    let a = 1 + (Math.random() * (5 * lvl + 5) | 0), b = 1 + (Math.random() * (5 * lvl + 5) | 0);
    if (op === '×') { a = 2 + (Math.random() * (3 + 2 * lvl) | 0); b = 2 + (Math.random() * 8 | 0); }
    if (op === '−' && b > a) [a, b] = [b, a];
    const ans = op === '+' ? a + b : op === '−' ? a - b : a * b;
    const opts = new Set([ans]);
    while (opts.size < 3) { const d = ans + ((Math.random() * 7 | 0) - 3 || 1); if (d >= 0) opts.add(d); }
    const list = shuffle([...opts]);
    area.innerHTML = `<div class="mq" dir="ltr">${a} ${op} ${b} = ?</div><div class="mopts">${list.map(v => `<button type="button" data-v="${v}">${v}</button>`).join('')}</div><div class="small muted mstreak">${streak ? 'רצף ' + streak : 'כמה זה?'}</div>`;
    area.onclick = e => {
      const btn = e.target.closest('[data-v]'); if (!btn) return;
      if (+btn.dataset.v === ans) { score++; streak++; report(score); btn.classList.add('right'); }
      else { streak = 0; btn.classList.add('wrong'); area.querySelector(`[data-v="${ans}"]`).classList.add('right'); }
      area.onclick = null; t = setTimeout(next, 450);
    };
  }
  next();
  return () => { stopped = true; clearTimeout(t); area.onclick = null; area.innerHTML = ''; };
}
function gameSimon(area, report){
  let seq = [], pos = 0, busy = true, timers = [];
  area.innerHTML = `<div class="simon">${[0, 1, 2, 3].map(i => `<button type="button" data-p="${i}" data-c="${[0, 1, 3, 2][i]}" aria-label="צבע ${i + 1}"></button>`).join('')}</div><div class="small muted mstreak" id="smsg">הסתכל וחזור על הסדר</div>`;
  const pads = [...area.querySelectorAll('[data-p]')], msg = area.querySelector('#smsg');
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const flash = i => { pads[i].classList.add('lit'); later(() => pads[i].classList.remove('lit'), 320); };
  function round(){
    seq.push(Math.random() * 4 | 0); pos = 0; busy = true; msg.textContent = 'שלב ' + seq.length;
    seq.forEach((p, k) => later(() => flash(p), 600 + k * 520));
    later(() => { busy = false; msg.textContent = 'תורך'; }, 600 + seq.length * 520);
  }
  area.onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b || busy) return;
    const i = +b.dataset.p; flash(i);
    if (i !== seq[pos]) { busy = true; msg.textContent = 'אופס! מתחילים מחדש'; report(0); seq = []; later(round, 1100); return; }
    pos++;
    if (pos === seq.length) { report(seq.length); busy = true; later(round, 700); }
  };
  report(0); round();
  return () => { timers.forEach(clearTimeout); area.onclick = null; area.innerHTML = ''; };
}


/* ---------------- progress: spaced review, points, streak, badges ---------------- */
const DAY = 86400000, BOX_DAYS = [0, 1, 2, 4, 7, 15];
const today = (d = new Date()) => d.toLocaleDateString('en-CA');
function srsOf(s){ if (!s.srs || typeof s.srs !== 'object') s.srs = {}; return s.srs; }
function srsMark(s, id, ok){
  if (!id) return;
  const r = srsOf(s), cur = r[id] || { b: 0, d: 0 };
  const b = ok ? Math.min(5, cur.b + 1) : 1;
  r[id] = { b, d: Date.now() + (ok ? BOX_DAYS[b] * DAY : 5 * 60000) };
}
function dueIds(s){
  const r = srsOf(s), now = Date.now(), ids = new Set([...s.cards.map(c => c.id), ...s.mcq.map(m => m.id)]);
  return Object.keys(r).filter(id => ids.has(id) && r[id].d <= now);
}
const SKEY = 'lomdim_stats';
function stats(){ try { const o = JSON.parse(lget(SKEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch(e){ return {}; } }
function saveStats(st){ lset(SKEY, JSON.stringify(st)); }
function streakOf(st){
  const days = st.days || {}; let n = 0; const d = new Date();
  if (!days[today(d)]) d.setDate(d.getDate() - 1);
  while (days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const BADGES = [
  ['first', '🌱', 'תשובה ראשונה', st => (st.answers || 0) >= 1],
  ['c50', '⭐', '50 תשובות נכונות', st => (st.correct || 0) >= 50],
  ['c250', '🏅', '250 תשובות נכונות', st => (st.correct || 0) >= 250],
  ['c1000', '🏆', '1000 תשובות נכונות', st => (st.correct || 0) >= 1000],
  ['s3', '🔥', '3 ימים ברצף', st => streakOf(st) >= 3],
  ['s7', '🚀', 'שבוע ברצף', st => streakOf(st) >= 7],
  ['s30', '💎', 'חודש ברצף', st => streakOf(st) >= 30],
  ['perfect', '🎯', 'מבחן מושלם', st => (st.perfect || 0) >= 1],
  ['sets5', '📚', '5 סטים', () => sets.length >= 5],
  ['win', '🥇', 'ניצחון באתגר', st => (st.wins || 0) >= 1]
];
function award(ok, extra){
  const st = stats();
  st.answers = (st.answers || 0) + 1;
  if (ok) st.correct = (st.correct || 0) + 1;
  st.points = (st.points || 0) + (ok ? 10 : 2);
  st.days = st.days || {}; st.days[today()] = (st.days[today()] || 0) + 1;
  if (extra) Object.keys(extra).forEach(k => st[k] = (st[k] || 0) + extra[k]);
  st.badges = st.badges || [];
  BADGES.forEach(([id, icon, name, test]) => { if (!st.badges.includes(id) && test(st)) { st.badges.push(id); setTimeout(() => toast('תג חדש: ' + icon + ' ' + name), 300); } });
  saveStats(st);
}
function bump(extra){ const st = stats(); Object.keys(extra).forEach(k => st[k] = (st[k] || 0) + extra[k]); st.badges = st.badges || [];
  BADGES.forEach(([id, icon, name, test]) => { if (!st.badges.includes(id) && test(st)) { st.badges.push(id); toast('תג חדש: ' + icon + ' ' + name); } }); saveStats(st); }
function statsBar(){
  const st = stats(), sk = streakOf(st), pts = st.points || 0, earned = BADGES.filter(b => (st.badges || []).includes(b[0]));
  if (!st.answers) return '';
  return `<div class="statsbar"><span class="pill">🔥 ${sk} ${sk === 1 ? 'יום' : 'ימים'} ברצף</span><span class="pill">⭐ ${pts.toLocaleString('he-IL')} נקודות</span></div>
    ${earned.length ? `<div class="badges">${earned.map(b => `<span class="badge" title="${esc(b[2])}">${b[1]} ${esc(b[2])}</span>`).join('')}</div>` : ''}`;
}

/* ---------------- mixed quiz runner: review, test, dictation ---------------- */
const normAns = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-֑ͯ-ׇ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// one wrong, missing or extra letter (two in long words) is "almost": the answer is shown with the wrong spot marked
function editDist(a, b){
  const m = [...a], n = [...b], d = Array.from({ length: m.length + 1 }, (_, i) => [i, ...Array(n.length).fill(0)]);
  for (let j = 1; j <= n.length; j++) d[0][j] = j;
  for (let i = 1; i <= m.length; i++) for (let j = 1; j <= n.length; j++) d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (m[i-1] === n[j-1] ? 0 : 1));
  return d[m.length][n.length];
}
function checkAns(given, want){
  const a = normAns(given), b = normAns(want);
  if (a === b) return 'ok';
  const len = [...b].length, dist = editDist(a, b);
  return len >= 4 && (dist === 1 || (len >= 9 && dist === 2)) ? 'almost' : 'no';
}
// the right spelling, with the letters the student missed or got wrong highlighted
function spellDiff(given, want){
  const a = [...String(given).trim().toLowerCase()], w = [...String(want)], b = w.map(c => c.toLowerCase());
  const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i+1][j+1] + 1 : Math.max(L[i+1][j], L[i][j+1]);
  const keep = new Set(); let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { keep.add(j); i++; j++; } else if (L[i+1][j] >= L[i][j+1]) i++; else j++; }
  return w.map((c, k) => keep.has(k) ? esc(c) : `<mark>${esc(c)}</mark>`).join('');
}
function answerNote(res, given, want){
  if (res === 'ok') return '<p class="note good">נכון!</p>';
  if (res === 'almost') return `<p class="note almost">כמעט! 🤏 שים לב לאיות: <strong dir="auto">${spellDiff(given, want)}</strong></p>`;
  return `<p class="note bad">התשובה: <strong dir="auto">${esc(want)}</strong></p><button class="btn ghost" type="button" data-mine="1" data-w="mine">צדקתי, זו רק שגיאת הקלדה</button>`;
}
function itemsOf(s){ return [...s.cards.map(c => ({ s, id: c.id, kind: 'card', c })), ...s.mcq.map(m => ({ s, id: m.id, kind: 'mcq', m }))]; }
function shapeQ(it, prefer){
  if (it.kind === 'mcq') return { ...it, type: 'mcq', q: it.m.q, o: it.m.o, a: it.m.a, x: it.m.x };
  const c = it.c, s = it.s, types = ['flash', 'write'];
  if (s.cards.length >= 4) types.push('mcq', 'mcq');
  if (canSpeak && c.t.length <= 40) types.push('dict');
  const t = prefer && types.includes(prefer) ? prefer : types[Math.random() * types.length | 0];
  if (t === 'mcq') {
    const others = shuffle(s.cards.filter(o => o !== c && o.d !== c.d)).slice(0, 3).map(o => o.d);
    const o = shuffle([c.d, ...others]);
    return { ...it, type: 'mcq', q: c.t, o, a: o.indexOf(c.d), x: '', say: true };
  }
  return { ...it, type: t };
}
function runQuiz(title, qs, back, opts){
  opts = opts || {};
  leave(); curView = 'practice';
  if (!qs.length) { toast('אין שאלות כרגע'); return back(); }
  let i = 0, right = 0, answered = false; const wrong = [];
  const base = qs.length;
  function record(q, ok){
    if (answered) return; answered = true;
    if (q.again) { srsMark(q.s, q.id, ok); award(ok); saveSoon(q.s); return; }
    if (ok) right++; else { wrong.push(q); if (q.type === 'mcq') qs.push({ ...q, again: true }); }
    srsMark(q.s, q.id, ok);
    if (q.kind === 'card') { if (ok) q.s.known[q.id] = true; else delete q.s.known[q.id]; }
    award(ok); saveSoon(q.s);
  }
  function nextBtn(){ return `<button class="btn primary wide" type="button" data-n="1">${i + 1 < qs.length ? 'הבא' : 'לתוצאה'}</button>`; }
  function draw(){
    const q = qs[i], s = q.s; answered = false; tint(s.color);
    let body = '';
    if (q.type === 'mcq') body = `<div class="panel stack">${q.again ? '<span class="eyebrow">🔁 עוד הזדמנות לשאלה שטעית בה</span>' : ''}<div class="row" style="align-items:flex-start"><p class="q grow bi">${bi(q.q)}</p>${q.say ? sayBtn(q.q, s.termLang) : ''}</div></div>
      <div class="opts${allPics(q.o) ? ' pics' : ''}">${q.o.map((o, j) => `<button class="opt" data-c="${OPT_C[j % 5]}" data-o="${j}"><span class="k">${'אבגדהו'[j]}</span>${optSpan(o)}</button>`).join('')}</div>`;
    else if (q.type === 'flash') body = `<div class="panel stack qflash"><span class="eyebrow">אתה יודע מה זה?</span><p class="q" dir="auto">${esc(q.c.t)}</p>${sayBtn(q.c.t, s.termLang)}
      <div id="rev" hidden><p class="explain" dir="auto">${esc(q.c.d)}</p></div>
      <button class="btn wide" type="button" data-show="1">הצג תשובה</button></div>
      <div class="row" id="fl" hidden><button class="btn grow big no" data-f="no">לא ידעתי</button><button class="btn grow big yes" data-f="yes">ידעתי ✓</button></div>`;
    else body = `<div class="panel stack">${q.type === 'dict'
        ? `<span class="eyebrow">הקשב וכתוב</span><button class="btn colored wide dictbtn" type="button" data-say="${esc(q.c.t)}" data-lang="${esc(s.termLang || '')}">${I.say} השמע שוב</button>`
        : `<span class="eyebrow">כתוב את המילה שמתאימה</span><p class="q" dir="auto">${esc(q.c.d)}</p>`}</div>
      <form id="qf" class="stack"><input type="text" id="ans" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="התשובה שלך" placeholder="התשובה שלך">
      <button class="btn primary wide" type="submit" id="chk">בדוק</button></form>`;
    app.innerHTML = `${topbar(title, (i + 1) + '/' + qs.length)}<div class="bar"><i style="width:${i / qs.length * 100}%"></i></div>${body}<div id="after"></div>`;
    if (q.type === 'dict') setTimeout(() => speak(q.c.t, s.termLang), 250);
    const nq = qs[i + 1]; if (nq && nq.c) prefetchSay(nq.c.t, nq.s.termLang, nq.type === 'dict');
    if (q.type === 'write' || q.type === 'dict') setTimeout(() => { const inp = document.getElementById('ans'); if (inp) inp.focus(); }, 60);
  }
  function finish(){
    const pct = Math.round(right / base * 100);
    if (opts.onDone) opts.onDone(pct, right);
    const extra = wrong.length ? '<button class="btn" data-r="extra">חזרה על הטעויות</button>' : '';
    resultView(opts.home ? null : qs[0].s, title, opts.test ? pct + '%' : `${right}/${base}`, pct === 100 ? 'מושלם! 🎉' : `${right} נכונות מתוך ${base}`,
      only => only ? runQuiz(title, shuffle(wrong).map(q => shapeQ(q, q.type)), back, { home: opts.home }) : (opts.again ? opts.again() : back()), extra);
  }
  draw();
  app.onsubmit = ev => {
    ev.preventDefault();
    const q = qs[i], inp = document.getElementById('ans'); if (answered || !inp || !inp.value.trim()) return;
    const res = checkAns(inp.value, q.c.t), ok = res !== 'no'; record(q, ok);
    if (res === 'almost') srsMark(q.s, q.id, false); // counts, but comes back for review
    inp.readOnly = true; inp.style.borderColor = res === 'ok' ? 'var(--ok)' : res === 'almost' ? 'var(--warn,#c98a00)' : 'var(--bad)'; document.getElementById('chk').hidden = true;
    document.getElementById('after').innerHTML = `<div class="stack">${answerNote(res, inp.value, q.c.t)}${nextBtn()}</div>`;
  };
  app.onclick = async e => {
    if (e.target.closest('[data-a="quit"]')) return back();
    const q = qs[i];
    if (e.target.closest('[data-n]')) { i++; return i >= qs.length ? finish() : draw(); }
    if (e.target.closest('[data-mine]')) { right++; wrong.pop(); srsMark(q.s, q.id, true); q.s.known[q.id] = true; award(true); e.target.closest('[data-mine]').remove(); return; }
    if (e.target.closest('[data-show]')) { document.getElementById('rev').hidden = false; document.getElementById('fl').hidden = false; e.target.closest('[data-show]').remove(); return; }
    const f = e.target.closest('[data-f]');
    if (f && !answered) { record(q, f.dataset.f === 'yes'); i++; return i >= qs.length ? finish() : draw(); }
    const why = e.target.closest('[data-why]');
    if (why) { why.disabled = true; why.textContent = 'חושב…'; const out = await explainWhy(q, +why.dataset.why); why.replaceWith(Object.assign(document.createElement('p'), { className: 'explain', dir: 'auto', textContent: out })); return; }
    const o = e.target.closest('[data-o]'); if (!o || answered || q.type !== 'mcq') return;
    const pick = +o.dataset.o, ok = pick === q.a; record(q, ok);
    app.querySelectorAll('.opt').forEach((b, j) => { if (j === q.a) b.classList.add('right'); else if (j === pick) b.classList.add('wrong'); b.disabled = true; });
    document.getElementById('after').innerHTML = `<div class="stack">${q.x ? `<p class="explain" dir="auto">${esc(q.x)}</p>` : ''}${!ok && !q.x ? `<button class="btn ghost" type="button" data-why="${pick}">🤔 למה זו התשובה?</button>` : ''}${nextBtn()}</div>`;
  };
}
// "why is this the answer?": a question made from the flashcards is explained at once from the cards themselves;
// other questions ask the server, but never wait longer than a few seconds
async function explainWhy(q, pick, set){
  const right = q.o[q.a], chosen = q.o[pick], st = set || q.s;
  if (st && (q.say || q.kind === 'card')) {
    const card = st.cards.find(c => c.t === q.q) || {}, other = st.cards.find(c => cleanOpt(c.d) === chosen);
    return `«${q.q}» פירושו «${right}».` + (other ? ` «${chosen}» זה הפירוש של «${other.t}».` : '');
  }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try {
    const data = await callApi({ mode: 'explain', q: q.q, options: q.o, correct: right, chosen }, ctl.signal);
    return String((data && data.result && data.result.explain) || 'התשובה הנכונה: ' + picText(right));
  } catch(e) { return e && e.code === 'need_code' ? 'צריך קוד גישה כדי לקבל הסבר.' : 'התשובה הנכונה: ' + picText(right); }
  finally { clearTimeout(t); }
}
function modeReview(s){ const ids = new Set(dueIds(s)); runQuiz('חזרה להיום', shuffle(itemsOf(s).filter(it => ids.has(it.id))).slice(0, 20).map(it => shapeQ(it)), () => viewSet(s)); }
function modeTest(s){
  runQuiz('מבחן', shuffle(itemsOf(s)).slice(0, 15).map(it => shapeQ(it)), () => viewSet(s), { test: true, again: () => modeTest(s), onDone: pct => {
    if (pct === 100) bump({ perfect: 1 });
    if (!s.best.test || pct > s.best.test) { s.best.test = pct; saveSoon(s); }
    if (s.challenge && s.challenge.t != null && pct > s.challenge.t && !s.challenge.wonT) { s.challenge.wonT = 1; bump({ wins: 1 }); setTimeout(() => toast('🥇 ניצחת את ' + (s.challenge.n || 'החבר') + ' במבחן!'), 400); }
  } });
}
function modeDict(s){ runQuiz('הכתבה', shuffle(s.cards.filter(c => c.t.length <= 40)).slice(0, 10).map(c => shapeQ({ s, id: c.id, kind: 'card', c }, 'dict')), () => viewSet(s), { again: () => modeDict(s) }); }
function dailyReview(){
  const all = [];
  sets.forEach(s => { const ids = new Set(dueIds(s)); itemsOf(s).forEach(it => { if (ids.has(it.id)) all.push(it); }); });
  runQuiz('חזרה יומית', shuffle(all).slice(0, 25).map(it => shapeQ(it)), () => viewHome(), { home: true });
}
function totalDue(){ return sets.reduce((n, s) => n + dueIds(s).length, 0); }

/* ---------------- one code box: a friend's game (4 digits) or a set / transfer code (6 letters) ---------------- */
function codeRow(){
  return `<div class="coderow"><label for="anycode" class="small muted">יש לך קוד מחבר?</label>
    <div class="row"><input type="text" id="anycode" maxlength="40" placeholder="הקלד קוד" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr" class="grow">
    <button class="btn" type="button" data-a="opencode">פתח</button></div></div>`;
}
function openCode(){
  const el = document.getElementById('anycode'); let v = (el && el.value || '').trim().toLowerCase();
  const m = v.match(/#k=([a-z0-9]{6})/) || v.match(/#vs=(\d{4})/); if (m) v = m[1];
  v = v.replace(/[^a-z0-9]/g, '');
  if (/^\d{4}$/.test(v)) return vsHome({ code: v });
  if (/^[a-z0-9]{6}$/.test(v)) return openShortLink(v);
  toast('הקוד צריך להיות 4 ספרות (משחק) או 6 תווים (סט)'); if (el) el.focus();
}
function undoToast(msg, undo){
  const t = document.getElementById('toast'); t.innerHTML = ''; t.append(msg + ' ');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'undo'; b.textContent = 'בטל';
  b.onclick = () => { clearTimeout(toastT); t.hidden = true; undo(); }; t.append(b);
  t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 6000);
}
async function makeTransfer(btn){
  const box = document.getElementById('xfer'); if (btn) btn.disabled = true;
  box.innerHTML = '<p class="small muted center">יוצר קוד…</p>';
  try {
    const slim = sets.map(x => { const c = { ...x }; delete c.nextStory; delete c.wordTr; delete c.sentInfo; return c; });
    const data = await packJson({ app: 'lomdim-all', v: 1, sets: slim, stats: stats() });
    if (data.length > 300000) throw new Error('big');
    const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'put', data }) });
    const d = await r.json(); if (!r.ok || !d.code) throw new Error('srv');
    box.innerHTML = `<div class="xcode" dir="ltr">${esc(d.code)}</div><p class="small muted center">בטלפון השני: פותחים את האפליקציה ← "יש לך קוד מחבר?" ← מקלידים את הקוד.</p>`;
  } catch(e) {
    box.innerHTML = `<p class="note bad">${e && e.message === 'big' ? 'יש יותר מדי סטים לקוד אחד. השתמש ב"שמור לקובץ".' : 'לא הצלחתי ליצור קוד. בדוק את האינטרנט ונסה שוב.'}</p>`;
  }
  if (btn) btn.disabled = false;
}
function importAll(o){
  let added = 0;
  (o.sets || []).forEach(x => { const s = fixSet(x), cur = getSet(s.id); if (!cur) { sets.push(s); added++; } else if ((s.updated || 0) > (cur.updated || 0)) { Object.assign(cur, s); added++; } });
  if (o.stats && typeof o.stats === 'object') { const st = stats(); if ((o.stats.points || 0) > (st.points || 0)) saveStats({ ...o.stats, ...st, points: o.stats.points, correct: Math.max(o.stats.correct || 0, st.correct || 0), answers: Math.max(o.stats.answers || 0, st.answers || 0), days: { ...(o.stats.days || {}), ...(st.days || {}) }, badges: [...new Set([...(o.stats.badges || []), ...(st.badges || [])])] }); }
  persist(); return added;
}

/* ---------------- backup ---------------- */
function backupNow(){
  const data = JSON.stringify({ app: 'lomdim-mehadaf', v: 1, at: new Date().toISOString(), sets, stats: stats() });
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lomdim-backup-' + today() + '.json';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('הגיבוי נשמר בתיקיית ההורדות');
}
function restoreFrom(file){
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const o = JSON.parse(fr.result); if (!o || !Array.isArray(o.sets)) throw 0;
      const added = importAll(o); toast(added ? 'שוחזרו ' + added + ' סטים' : 'כל הסטים כבר קיימים'); viewHome();
    } catch(e) { toast('הקובץ הזה לא נראה כמו גיבוי של האפליקציה'); }
  };
  fr.readAsText(file);
}

/* ---------------- views ---------------- */
let curView = '';
let pages = [], createTarget = null;

function setStats(s){
  const p = [];
  if (s.cards.length) p.push(s.cards.length + ' כרטיסיות');
  if (s.mcq.length) p.push(s.mcq.length + ' שאלות');
  if (s.reading.length) p.push(s.reading.length === 1 ? 'קטע קריאה' : s.reading.length + ' קטעי קריאה');
  if (s.lesson.length) p.push('שיעור');
  return p.join(' · ') || 'ריק';
}
const knownCount = s => s.cards.filter(c => s.known[c.id]).length;

let homeFolder = '', manageSets = false, delArmId = '';
let createTab = 'photo';
function startCreate(tab){ createTarget = null; pages = []; createTab = tab || 'photo'; viewCreate(); }
function viewHome(){
  if (coachTick()) return viewCoach();
  leave(); curView = 'home'; tint(null);
  const due = totalDue(), folders = [...new Set(sets.map(s => s.folder).filter(Boolean))].sort();
  if (homeFolder && !folders.includes(homeFolder)) homeFolder = '';
  const shown = homeFolder ? sets.filter(s => s.folder === homeFolder) : sets;
  const st = stats(), sk = streakOf(st), nb = BADGES.filter(b => (st.badges || []).includes(b[0])).length;
  app.innerHTML = `
    <header class="hero${sets.length ? ' compact' : ''}">
      <div class="row herorow">${sets.length ? '' : mascot('')}<h1>לומדים מהדף</h1></div>
      ${sets.length ? '' : '<p class="muted">מצלמים דף או כותבים נושא, ומקבלים תרגול.</p>'}
    </header>
    ${installHtml()}
    ${sets.length ? `
      ${st.answers ? `<div class="statsbar"><span class="pill">🔥 ${sk} ${sk === 1 ? 'יום' : 'ימים'} ברצף</span><span class="pill">⭐ ${(st.points || 0).toLocaleString('he-IL')}</span>${nb ? `<button type="button" class="pill" data-a="badges">🏅 ${nb} תגים</button>` : ''}</div>` : ''}
      ${coachHomeCard()}
      ${due ? `<button class="btn colored wide big" data-c="3" data-a="daily">🔁 חזרה יומית <small>${due} פריטים מחכים לך</small></button>` : ''}
      <div class="newrow">
        <button class="btn primary grow big" data-a="photo">${I.cam} צלם דף</button>
        <button class="btn primary grow big alt" data-a="topic">${I.pen} כתוב נושא</button>
      </div>
      <div class="row between"><h2>הסטים שלי</h2><button class="btn ghost" data-a="manage">${manageSets ? 'סיום' : '🗑️ מחיקה'}</button></div>
      ${folders.length > 1 ? `<div class="chips">${['', ...folders].map(f => `<button type="button" class="chip" data-folder="${esc(f)}" aria-pressed="${homeFolder === f}">${esc(f || 'הכול')}</button>`).join('')}</div>` : ''}
      <div class="sets">${shown.map(s => {
        const k = knownCount(s), n = s.cards.length, d = dueIds(s).length;
        const cont = s.last && s.last !== 'go' && MODE_NAME[s.last] ? 'המשך: ' + MODE_NAME[s.last] : d ? d + ' לחזרה' : 'תרגל';
        return `<div class="setcard" data-c="${s.color}">
          <button class="setopen" data-open="${esc(s.id)}">
            <h3 dir="auto">${esc(s.title)}</h3>
            ${n ? `<div class="row" style="width:100%"><div class="meter grow"><i style="width:${Math.round(k / n * 100)}%"></i></div><span class="small count">${k}/${n}</span></div>` : `<span class="muted small">${esc(setStats(s))}</span>`}
          </button>
          ${manageSets ? `<button class="setdel" data-delset="${esc(s.id)}">${delArmId === s.id ? 'בטוח?<br>לחץ שוב' : '🗑️<br>מחק'}</button>`
            : `<button class="setplay" data-play="${esc(s.id)}" aria-label="${esc(cont)}"><span class="pl">${I.play}</span><span class="small">${esc(cont)}</span></button>`}
        </div>`; }).join('')}</div>
      <button class="btn wide" data-a="vs">⚔️ שחק מול חבר</button>`
    : `
      <h2 class="pickq">מה רוצים ללמוד?</h2>
      <div class="pick2">
        <button class="pick" data-c="0" data-a="photo"><span class="ci">${I.cam}</span><strong>צלם דף</strong><span>דף עבודה, סיכום או רשימת מילים</span></button>
        <button class="pick" data-c="1" data-a="topic"><span class="ci">${I.pen}</span><strong>כתוב נושא</strong><span>למשל: מילים באנגלית לכיתה ה׳</span></button>
      </div>
      <button class="btn wide" data-a="vs">⚔️ שחק מול חבר</button>
      ${coachHomeCard()}`}
    ${codeRow()}
    ${sets.length ? `<details class="more">
      <summary>📲 העברת הסטים לטלפון אחר</summary>
      <p class="muted small">הסטים שמורים רק בטלפון הזה. כדי להעביר אותם, צור קוד והקלד אותו בטלפון השני.</p>
      <button class="btn primary wide" type="button" data-a="transfer">צור קוד העברה</button>
      <div id="xfer"></div>
      <p class="small muted center">אין אינטרנט? <button class="linkbtn" type="button" data-a="backup">שמור לקובץ</button> · <button class="linkbtn" type="button" data-a="restore">טען מקובץ</button></p>
    </details>` : ''}`;
  const ci = document.getElementById('anycode'); if (ci) ci.onkeydown = e => { if (e.key === 'Enter') openCode(); };
  app.onclick = async e => {
    const o = e.target.closest('[data-open]'); if (o) { manageSets = false; return viewSet(getSet(o.dataset.open)); }
    const ds = e.target.closest('[data-delset]');
    if (ds) { const id = ds.dataset.delset; if (delArmId === id) { const x = getSet(id); delArmId = ''; if (x) { const at = sets.indexOf(x); removeSet(x); undoToast('הסט נמחק', () => { sets.splice(Math.min(at, sets.length), 0, x); persist(); if (curView === 'home') viewHome(); }); } if (!sets.length) manageSets = false; } else { delArmId = id; setTimeout(() => { if (delArmId === id) { delArmId = ''; if (curView === 'home') viewHome(); } }, 3500); } return viewHome(); }
    const pl = e.target.closest('[data-play]'); if (pl) { const s = getSet(pl.dataset.play); return startMode(s, s.last && MODE_NAME[s.last] ? s.last : 'go'); }
    const fo = e.target.closest('[data-folder]'); if (fo) { homeFolder = fo.dataset.folder; return viewHome(); }
    const a = e.target.closest('[data-a]'); if (!a) return;
    switch (a.dataset.a) {
      case 'photo': return startCreate('photo');
      case 'topic': return startCreate('topic');
      case 'transfer': return makeTransfer(a);
      case 'opencode': return openCode();
      case 'install': if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch(err){} installEvt = null; } return viewHome();
      case 'hideinstall': lset('lomdim_install_hide', '1'); return viewHome();
      case 'daily': return dailyReview();
      case 'coach': return viewCoach();
      case 'vs': return vsHome();
      case 'manage': manageSets = !manageSets; delArmId = ''; return viewHome();
      case 'badges': return toast(BADGES.filter(b => (st.badges || []).includes(b[0])).map(b => b[1] + ' ' + b[2]).join(' · '));
      case 'backup': return backupNow();
      case 'restore': onPickedJson = f => restoreFrom(f); return document.getElementById('pickJson').click();
    }
  };
}

function viewCreate(errMsg){
  leave(); curView = 'create';
  const target = createTarget ? getSet(createTarget) : null;
  tint(target ? target.color : 0);
  const maxPages = 15, tab = createTab;
  const tabs = [['photo', '📷 צילום'], ['topic', '✏️ נושא'], ['list', '⌨️ רשימה שלי']];
  app.innerHTML = `
    <div class="topbar"><button class="iconbtn" data-a="back" aria-label="חזרה">${I.back}</button><div class="grow">${target ? 'הוספה ל: ' + esc(target.title) : 'תרגול חדש'}</div></div>
    <div class="seg" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
    <div id="msg">${errMsg ? `<p class="note bad">${esc(errMsg)}</p>` : ''}</div>
    ${tab === 'photo' ? `
    <section class="panel stack">
      <p class="muted small">צלם דף אחד או כמה דפים. האפליקציה קוראת אותם ובונה תרגול.</p>
      <div class="pages" id="pages"></div><div id="pgtip"></div>
      <div class="row">
        <button class="btn primary grow" type="button" data-a="cam">${I.cam} צלם</button>
        <button class="btn grow" type="button" data-a="gal">${I.img} מהגלריה</button>
      </div>
      <details class="more inner"><summary>הוסף הערה (לא חובה)</summary>
        <textarea id="note" rows="2" placeholder="למשל: רק המילים באנגלית, או: שאלות ברמה של כיתה ח׳"></textarea></details>
      <button class="btn colored wide big" data-c="2" id="go" type="button" data-a="go">✨ צור תרגול <small id="pc"></small></button>
    </section>` : tab === 'topic' ? `
    <section class="panel stack">
      <label class="stack" for="topic" style="gap:6px"><span>על מה תרצה לתרגל?</span>
        <textarea id="topic" rows="3" placeholder="למשל: מילים באנגלית על חיות&#10;או: משוואות עם נעלם אחד&#10;או הדבק כאן סיכום"></textarea></label>
      <label class="stack" for="lvl" style="gap:6px"><span class="small muted">כיתה</span>
        <select id="lvl"><option value="">לא משנה</option>${LEVELS.map(x => `<option>${x}</option>`).join('')}</select></label>
      <details class="more inner"><summary>אפשרויות נוספות</summary>
        <div class="pickrow two">
          <label for="subj"><span class="small muted">מקצוע</span><select id="subj"><option value="">כל נושא</option>${SUBJECTS.map(x => `<option>${x}</option>`).join('')}</select></label>
          <label for="lng"><span class="small muted">שפה</span><select id="lng">${LANGS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
        </div>
        <label class="row small" for="wantread" style="gap:8px"><input type="checkbox" id="wantread"> הוסף סיפור לקריאה עם שאלות</label>
      </details>
      <button class="btn colored wide big" data-c="2" type="button" data-a="text">✨ צור תרגול</button>
    </section>` : `
    <section class="panel stack">
      <label class="stack" for="manual" style="gap:6px"><span>כתוב את המילים שלך, שורה לכל מילה</span>
        <textarea id="manual" rows="7" placeholder="apple - תפוח&#10;river - נהר&#10;כוח - מסה כפול תאוצה"></textarea></label>
      <p class="small muted">בכל שורה: המילה, מקף, והפירוש.</p>
      <button class="btn colored wide big" data-c="2" type="button" data-a="manual">✨ צור תרגול</button>
    </section>`}`;
  const pagesEl = document.getElementById('pages'), pc = document.getElementById('pc'), go = document.getElementById('go');
  function drawPages(){
    if (!pagesEl) return;
    pagesEl.innerHTML = pages.map((p, i) => `<div class="thumb${p.blurry ? ' blurry' : ''}"><img src="${p.url}" alt="דף ${i + 1}"><b>${i + 1}</b>${p.blurry ? '<span class="warn" title="מטושטש">⚠️</span>' : ''}<button type="button" data-rm="${i}" aria-label="הסר דף ${i + 1}">×</button></div>`).join('')
      + (pages.length && pages.length < maxPages ? `<button class="addtile" type="button" data-a="gal">${I.plus}<span>עוד דף</span></button>` : '');
    pagesEl.hidden = !pages.length;
    const bl = pages.map((p, i) => p.blurry ? i + 1 : 0).filter(Boolean), tip = document.getElementById('pgtip');
    if (tip) tip.innerHTML = !pages.length ? '' : bl.length ? `<p class="note almost">⚠️ ${bl.length === 1 ? 'דף ' + bl[0] + ' נראה מטושטש' : 'הדפים ' + bl.join(', ') + ' נראים מטושטשים'}. כדאי לצלם שוב, מקרוב ובאור טוב, כדי שהשאלות ייצאו מדויקות.</p>` : '';
    pc.textContent = pages.length ? (pages.length === 1 ? 'מדף אחד' : 'מ-' + pages.length + ' דפים') : '';
    go.disabled = !pages.length;
  }
  pages.forEach(p => { if (p.blurry === undefined) { p.blurry = false; checkPage(p); } });
  drawPages(); redrawPages = drawPages;
  onPicked = files => {
    for (const f of files) {
      if (pages.length >= maxPages) { toast('אפשר עד ' + maxPages + ' דפים בבת אחת'); break; }
      if (!f.type || f.type.startsWith('image/')) { const p = { file: f, url: URL.createObjectURL(f) }; pages.push(p); checkPage(p); }
    }
    if (curView === 'create') drawPages();
  };
  app.onclick = e => {
    const tb = e.target.closest('[data-tab]'); if (tb) { createTab = tb.dataset.tab; return viewCreate(); }
    const rm = e.target.closest('[data-rm]');
    if (rm) { const i = +rm.dataset.rm; URL.revokeObjectURL(pages[i].url); pages.splice(i, 1); return drawPages(); }
    const a = e.target.closest('[data-a]'); if (!a) return;
    switch (a.dataset.a) {
      case 'back': return target ? viewSet(target) : viewHome();
      case 'cam': return openPicker('cam');
      case 'gal': return openPicker('gal');
      case 'go': return generate(target, (document.getElementById('note') || {}).value?.trim() || '');
      case 'text': {
        const t = document.getElementById('topic').value.trim();
        const opts = { subject: document.getElementById('subj').value, level: document.getElementById('lvl').value,
          lang: document.getElementById('lng').value, reading: document.getElementById('wantread').checked };
        if (t.length < 3 && !opts.subject && (!opts.lang || opts.lang === 'he')) return toast('כתוב על מה תרצה לתרגל');
        return generateText(target, t, opts);
      }
      case 'manual': {
        const lines = document.getElementById('manual').value.split('\n').map(l => l.trim()).filter(Boolean);
        const cards = lines.map(l => { const m = l.split(/\s+[-–—:=]\s+|\t|\s*[–—=]\s*/); return m.length >= 2 ? { t: m[0].trim(), d: m.slice(1).join(' - ').trim() } : null; }).filter(c => c && c.t && c.d);
        if (!cards.length) return toast('כתוב כל מילה בשורה: מילה - פירוש');
        const s = target || fixSet({ title: 'הרשימה שלי' });
        mergeInto(s, { cards }); saveSet(s); return viewSet(s);
      }
    }
  };
}

function viewNeedCode(retry){
  leave(); curView = 'code'; tint(0);
  app.innerHTML = `
    <div class="topbar"><button class="iconbtn" data-a="back" aria-label="חזרה">${I.back}</button><div class="grow">קוד גישה</div></div>
    <form class="panel stack" id="cf">
      <h3>צריך קוד גישה</h3>
      <p class="muted small">מי שהתקין את האפליקציה נתן לה קוד, כדי שרק מי שמכיר אותו יוכל ליצור סטים מצילום. תרגול של סטים קיימים לא צריך קוד.</p>
      <input type="password" id="code" autocomplete="off" aria-label="קוד גישה" placeholder="הקוד">
      <button class="btn primary wide" type="submit">המשך</button>
    </form>`;
  app.onclick = e => { if (e.target.closest('[data-a="back"]')) viewCreate(); };
  app.onsubmit = e => { e.preventDefault(); const v = document.getElementById('code').value.trim(); if (!v) return; lset(CODEKEY, v); retry(); };
}

// fast first part: a few questions from the quickest model, so practice opens within seconds; null when it is not there in time
async function quickPart(payload, outer){
  const ctl = new AbortController(), stop = () => ctl.abort(), t = setTimeout(stop, QUICK_MS);
  outer.addEventListener('abort', stop);
  try { return await callApi({ ...payload, quick: true }, ctl.signal); }
  catch(e) { if (outer.aborted) throw e; if (e && ['need_code', 'offline', 'no_server'].includes(e.code)) throw e; return null; }
  finally { clearTimeout(t); outer.removeEventListener('abort', stop); }
}
const QUICK_MS = 10000;
const haveOf = s => [...s.cards.map(c => c.t), ...s.mcq.map(m => m.q)].slice(0, 60);
// what the rest of the set added, said in one short line
function addedNote(before, s){ const n = s.cards.length + s.mcq.length - before; return n > 0 ? `נוספו עוד ${n} שאלות וכרטיסיות ✨` : ''; }

async function generateText(target, text, opts){
  opts = opts || {};
  const label = [opts.subject, opts.level, text].filter(Boolean).join(' · ') || 'תרגול חדש';
  leave(); curView = 'working';
  app.innerHTML = `
    <div class="panel working">
      ${mascot('think', mascotKind(target, [opts.subject, opts.lang && opts.lang !== 'he' ? 'english' : '', text].join(' ')))}
      <h2>בונה תרגול</h2>
      <p class="muted" dir="auto">${esc(label.length > 80 ? label.slice(0, 78) + '…' : label)}</p>
      <p class="small muted" id="wait">עוד כמה שניות…</p>
      <button class="btn" type="button" data-a="stop">עצור</button>
    </div>${gameZone()}`;
  cleanup = startGames();
  const ctl = new AbortController();
  app.onclick = e => { if (e.target.closest('[data-a="stop"]')) ctl.abort(); };
  // a long text is sent in parts, two at a time, and everything goes into one set
  const chunks = [];
  if (text.length <= 11000) chunks.push(text);
  else { let cur = ''; for (const para of text.split(/\n+/)) { if (cur && (cur + '\n' + para).length > 10000) { chunks.push(cur); cur = ''; } cur = cur ? cur + '\n' + para : para; while (cur.length > 10000) { chunks.push(cur.slice(0, 10000)); cur = cur.slice(10000); } } if (cur.trim()) chunks.push(cur); }
  const base = k => ({ mode: 'text', text: chunks[k], subject: opts.subject || '', level: opts.level || '', lang: opts.lang || '', reading: !!opts.reading && k === 0 });
  const finish = (s, data) => {
    if (!s.title || s.title === 'סט ללא שם') s.title = label.slice(0, 40);
    if (!target && opts.subject && !s.folder) s.folder = opts.subject;
    if (opts.level) s.level = opts.level;
    if (opts.lang && opts.lang !== 'he') s.learn = opts.lang;
  };
  const check = raw => {
    if (raw && raw.blocked) throw { code: 'blocked' };
    if (raw && raw.unclear) throw { code: 'unclear', suggest: Array.isArray(raw.suggest) ? raw.suggest.map(x => String(x).slice(0, 60)).filter(Boolean).slice(0, 3) : [] };
  };
  // the full set: every part of the text, told what the set already has so nothing repeats
  async function full(s, signal, onStep){
    const results = new Array(chunks.length); let nxt = 0, done = 0;
    const work = async () => { while (nxt < chunks.length) { const k = nxt++;
      results[k] = await callApi({ ...base(k), have: haveOf(s) }, signal); done++; if (onStep) onStep(done); } };
    await Promise.all([work(), work()]);
    const data = results[0], part = normalize(data && data.result);
    results.slice(1).forEach(d => { const p2 = normalize(d && d.result); ['cards', 'mcq', 'scr', 'topics', 'reading', 'lesson'].forEach(f => part[f].push(...p2[f])); });
    return { data, part };
  }
  try {
    const s = target || fixSet({ title: '' });
    // 1) a fast first part, so practice starts within seconds
    const q = await quickPart(base(0), ctl.signal);
    if (q) {
      check(q.result);
      const p1 = normalize(q.result);
      if (p1.cards.length + p1.mcq.length >= 3) {
        mergeInto(s, p1); finish(s, q); saveSet(s); viewSet(s); nikudNote(q);
        toast('אפשר להתחיל! עוד שאלות בדרך…');
        // 2) the rest arrives in the background and is checked by a second AI
        job('more:' + s.id, async () => {
          const before = s.cards.length + s.mcq.length;
          try { const { data, part } = await full(s, new AbortController().signal); if (!sets.includes(s)) return;
            mergeInto(s, part); saveSet(s); verifySet(s, data && data.model);
            const note = addedNote(before, s); if (note) { toast(note); if (curView === 'set' && shownSet === s) viewSet(s); } }
          catch(e) { verifySet(s, q.model); }
        });
        return;
      }
    }
    // no fast part in time: wait for the full set
    const st = document.getElementById('wait'); if (st) st.textContent = chunks.length > 1 ? `טקסט ארוך: עובד על ${chunks.length} חלקים` : 'עוד רגע…';
    const { data, part } = await full(s, ctl.signal, d => { if (st && chunks.length > 1) st.textContent = `טקסט ארוך: ${d} מתוך ${chunks.length} חלקים מוכנים`; });
    check(data && data.result);
    if (!(part.cards.length || part.mcq.length || part.reading.length)) throw { code: 'empty' };
    mergeInto(s, part); finish(s, data);
    saveSet(s); viewSet(s); nikudNote(data); verifySet(s, data && data.model);
  } catch(e) {
    if (e && e.name === 'AbortError') return viewCreate();
    if (e && e.code === 'need_code') return viewNeedCode(() => generateText(target, text, opts));
    if (e && e.code === 'blocked') return viewCreate('הנושא הזה לא מתאים לתרגול באפליקציה. נסה נושא לימודי, למשל מדעים, שפות או היסטוריה.');
    if (e && e.code === 'unclear') {
      viewCreate('לא הבנתי על מה לתרגל. כתוב נושא לימודי, למשל אחד מאלה:');
      const msg = document.getElementById('msg');
      if (msg) msg.insertAdjacentHTML('beforeend', `<div class="chips wrap">${(e.suggest.length ? e.suggest : ['מילים באנגלית על חיות', 'שברים לכיתה ה׳', 'מערכת השמש']).map(x => `<button type="button" class="chip" data-sug="${esc(x)}">${esc(x)}</button>`).join('')}</div>`);
      app.addEventListener('click', ev => { const c = ev.target.closest('[data-sug]'); if (c) { const ta = document.getElementById('topic'); if (ta) { ta.value = c.dataset.sug; ta.focus(); } } });
      return;
    }
    viewCreate(e && e.code === 'empty' ? 'לא הצלחתי לבנות תרגול מהטקסט. נסה לנסח את הנושא אחרת.' : errText(e));
    const ta = document.getElementById('topic'); if (ta) ta.value = text;
  }
}

async function generate(target, note){
  if (!pages.length) return;
  leave(); curView = 'working';
  app.innerHTML = `
    <div class="panel working">
      ${mascot('think', mascotKind(target, note))}
      <h2>קורא את הדפים</h2>
      <p class="muted" id="st">מכין את התמונות…</p>
      <p class="small muted">התרגול נפתח תוך כמה שניות.</p>
      <button class="btn" type="button" data-a="stop">עצור</button>
    </div>${gameZone()}`;
  cleanup = startGames();
  const st = document.getElementById('st');
  const ctl = new AbortController();
  app.onclick = e => { if (e.target.closest('[data-a="stop"]')) ctl.abort(); };
  let prepared;
  try { prepared = await Promise.all(pages.map(p => prepImage(p.file))); }
  catch(e) { return viewCreate('לא הצלחתי לקרוא את התמונות. נסה לצלם שוב.'); }
  // chunks: up to 3 images and about 3MB per request
  const chunks = []; let cur = [], size = 0;
  prepared.forEach(img => { if (cur.length && (cur.length >= 3 || size + img.data.length > 3e6)) { chunks.push(cur); cur = []; size = 0; } cur.push(img); size += img.data.length; });
  if (cur.length) chunks.push(cur);
  const s = target || fixSet({ title: '' });
  const starts = []; let k = 1; chunks.forEach(c => { starts.push(k); k += c.length; });
  const req = (i, extra) => ({ mode: 'pages', images: chunks[i], note, from: starts[i], to: starts[i] + chunks[i].length - 1, total: pages.length, first: i === 0, ...extra });
  // two requests at a time, so many pages don't wait for each other; results are merged in page order
  async function runAll(signal, onStep){
    let ok = 0, lastErr = null, cancelled = false, stop = false, finished = 0, next = 0, usedModel = '';
    const parts = new Array(chunks.length);
    async function worker(){
      while (!stop && next < chunks.length) {
        const i = next++;
        if (signal.aborted) { cancelled = true; stop = true; return; }
        try {
          const data = await callApi(req(i, { have: haveOf(s) }), signal);
          const part = normalize(data && data.result);
          if (part.cards.length || part.mcq.length || part.scr.length || part.lesson.length) { parts[i] = part; ok++; usedModel = (data && data.model) || usedModel; }
          else lastErr = { code: data && data.result && data.result.blocked ? 'blocked' : data && data.result && data.result.notstudy ? 'notstudy' : 'empty' };
        } catch(e) {
          if (e && e.name === 'AbortError') { cancelled = true; stop = true; return; }
          lastErr = e;
          if (['need_code','rate','no_key','offline','no_server'].includes(e && e.code)) { stop = true; return; }
        }
        finished++; if (onStep) onStep(finished);
      }
    }
    await Promise.all([worker(), worker()]);
    parts.forEach(p => { if (p) mergeInto(s, p); });
    return { ok, lastErr, cancelled, usedModel };
  }
  const done = () => { if (!s.title || s.title === 'סט ללא שם') s.title = 'סט חדש'; pages.forEach(p => URL.revokeObjectURL(p.url)); pages = []; };
  // 1) a fast first part from the first pages, so practice opens within seconds
  st.textContent = pages.length > 1 ? `קורא ${pages.length} דפים · עוד כמה שניות…` : 'קורא את הדף · עוד כמה שניות…';
  let q = null;
  try { q = await quickPart(req(0), ctl.signal); }
  catch(e) { if (e && e.name === 'AbortError') return viewCreate(''); if (e && e.code === 'need_code') return viewNeedCode(() => generate(target, note)); return viewCreate(errText(e)); }
  const qr = q && q.result;
  if (qr && qr.notstudy && chunks.length === 1) return viewCreate('זה לא נראה כמו דף לימוד. צלם דף עבודה, סיכום או רשימת מילים, מקרוב ובאור טוב.');
  if (qr && qr.blocked && chunks.length === 1) return viewCreate('התוכן בתמונה לא מתאים לתרגול באפליקציה.');
  const p1 = normalize(qr);
  if (p1.cards.length + p1.mcq.length >= 3) {
    mergeInto(s, p1); done(); saveSet(s); viewSet(s);
    toast('אפשר להתחיל! עוד שאלות בדרך…');
    // 2) the full reading of every page arrives in the background, then a second AI checks it
    job('more:' + s.id, async () => {
      const before = s.cards.length + s.mcq.length;
      try { const r = await runAll(new AbortController().signal); if (!sets.includes(s)) return;
        saveSet(s); verifySet(s, r.usedModel || q.model);
        const n = addedNote(before, s); if (n) { toast(n); if (curView === 'set' && shownSet === s) viewSet(s); } }
      catch(e) { verifySet(s, q.model); }
    });
    return;
  }
  // no fast part in time: read every page and wait
  const show = f => { st.textContent = pages.length > 1 ? `קורא ${pages.length} דפים · ${f}/${chunks.length} מוכנים` : 'קורא את הדף · עוד רגע…'; };
  show(0);
  const r = await runAll(ctl.signal, show);
  if (r.lastErr && r.lastErr.code === 'need_code' && !r.ok) return viewNeedCode(() => generate(target, note));
  if (r.ok) {
    done(); saveSet(s); viewSet(s); verifySet(s, r.usedModel);
    if (r.cancelled) toast('נעצר. מה שכבר נוצר נשמר');
    else if (r.ok < chunks.length) toast('חלק מהדפים לא נקראו, השאר נשמרו');
  } else {
    const le = r.lastErr;
    viewCreate(r.cancelled ? '' : le && le.code === 'notstudy' ? 'זה לא נראה כמו דף לימוד. צלם דף עבודה, סיכום או רשימת מילים, מקרוב ובאור טוב.' : le && le.code === 'blocked' ? 'התוכן בתמונה לא מתאים לתרגול באפליקציה.' : (le && le.code === 'empty' ? 'לא מצאתי בדפים חומר לתרגול. נסה צילום חד יותר, מקרוב ובאור טוב.' : errText(le)));
  }
}

/* ---------------- second opinion ---------------- */
// After a set is made, another model checks it in the background while the student already practises.
// Wrong answers are corrected, questions with no single right answer are removed, wrong translations fixed.
async function verifySet(s, model){
  const v = s.vok || (s.vok = {});
  const qs = s.mcq.filter(m => !v[m.id]).map(m => ({ id: m.id, q: m.q, o: m.o, a: m.a }));
  const texts = [];
  s.reading.forEach(r => {
    if (!r.id) r.id = 'r' + rid();
    const todo = r.q.map((m, i) => ({ m, i })).filter(({ m, i }) => !m.open && !v[r.id + '_' + i]);
    if (!todo.length) return;
    texts.push({ id: r.id, text: r.text });
    todo.forEach(({ m, i }) => qs.push({ id: r.id + '_' + i, q: m.q, o: m.o, a: m.a, ctx: r.id }));
  });
  const cards = s.cards.filter(c => !v[c.id]).map(c => ({ id: c.id, t: c.t, d: c.d }));
  if (!qs.length && !cards.length) return;
  let d;
  try { d = await callApi({ mode: 'verify', model: model || '', level: s.level || '', qs: qs.slice(0, 45), cards: cards.slice(0, 45), texts: texts.slice(0, 4) }); }
  catch(e) { return; } // no second opinion this time; nothing changes
  const ch = (d && d.changes) || {}, fixedQ = [], dropped = [];
  (ch.q || []).forEach(c => {
    const m = s.mcq.find(x => x.id === c.id);
    const [rid_, qi] = String(c.id).split('_'), r = !m && s.reading.find(x => x.id === rid_);
    const list = m ? s.mcq : r ? r.q : null, item = m || (r && r.q[+qi]);
    if (!item) return;
    if (c.drop) dropped.push({ list, item });
    else if (Number.isInteger(c.a) && c.a >= 0 && c.a < item.o.length) { item.a = c.a; item.x = ''; fixedQ.push(item); }
  });
  dropped.forEach(({ list, item }) => { const i = list.indexOf(item); if (i >= 0) list.splice(i, 1); });
  let fixedC = 0;
  (ch.cards || []).forEach(c => { const card = s.cards.find(x => x.id === c.id); if (card && c.d) { card.d = c.d; fixedC++; } });
  qs.slice(0, 45).forEach(q => { v[q.id] = 1; }); cards.slice(0, 45).forEach(c => { v[c.id] = 1; });
  if (sets.includes(s)) saveSet(s);
  const n = fixedQ.length + dropped.length + fixedC;
  toast(n ? `🔎 בדיקה שנייה: תיקנתי ${n} ${n === 1 ? 'פריט' : 'פריטים'} בסט "${s.title}"` : `🔎 בדיקה שנייה: הכל בסט נכון ✓`);
}

/* ---------------- set screen ---------------- */
function scrItems(s){
  const m = new Map();
  s.scr.forEach(x => m.set(x.w.toLowerCase(), { w: x.w, h: x.h }));
  s.cards.forEach(c => { if (lettersOnly.test(c.t) && !m.has(c.t.toLowerCase())) m.set(c.t.toLowerCase(), { w: c.t, h: c.d }); });
  return [...m.values()];
}
/* "big and small letters" in the set's own language. Languages without case get their own version:
   Hebrew final letters, Arabic letter forms, Japanese hiragana ↔ katakana. */
// answer options never use green or red, those mean right and wrong
const OPT_C = [0, 1, 2, 4, 5];
const ABC = {
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', fr: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÉÈÊÀÂÇÎÔÙÛË', es: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚÜ',
  de: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ', it: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÀÈÉÌÒÙ', pt: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÂÃÀÇÉÊÍÓÔÕÚ',
  ru: 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', el: 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'
};
const AR_JOIN = 'بتثجحخسشصضطظعغفقكلمنهي', AR_END = 'اأإآدذرزوة';
const HIRA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const SCRIPTS = { lat: /\p{Script=Latin}/u, cyr: /\p{Script=Cyrillic}/u, grk: /\p{Script=Greek}/u, heb: /\p{Script=Hebrew}/u, ara: /\p{Script=Arabic}/u, kana: /[\p{Script=Hiragana}\p{Script=Katakana}]/u, han: /\p{Script=Han}/u, eth: /\p{Script=Ethiopic}/u };
const BYLANG = { en:'lat', fr:'lat', es:'lat', de:'lat', it:'lat', pt:'lat', ru:'cyr', el:'grk', ar:'ara', ja:'kana', zh:'han', am:'eth' };
const LANG_SUBJ = ['אנגלית', 'ערבית', 'צרפתית', 'ספרדית'];
const kata = ch => String.fromCharCode(ch.charCodeAt(0) + 0x60);
// Only for sets that teach a foreign language, and always in that language, never in Hebrew (the app's language).
function caseInfo(s){
  const hide = { pairs: [], hide: true };
  if (s.folder && SUBJECTS.includes(s.folder) && !LANG_SUBJ.includes(s.folder)) return hide;
  const code = [s.termLang, s.defLang, ...s.reading.map(r => r.lang)].map(x => String(x || '').slice(0, 2).toLowerCase()).find(x => BYLANG[x]) || '';
  const fields = [...s.cards.flatMap(c => [c.t, c.d]), ...s.scr.map(x => x.w)].map(w => String(w || '').trim()).filter(Boolean);
  const tokens = [...new Set(fields.join(' ').match(/\p{L}{2,}/gu) || [])].filter(w => !/\p{Script=Hebrew}/u.test(w));
  const count = {}; tokens.forEach(w => { for (const k in SCRIPTS) if (SCRIPTS[k].test(w)) { count[k] = (count[k] || 0) + 1; break; } });
  const top = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  const sc = code && (count[BYLANG[code]] || !top) ? BYLANG[code] : top;
  const inSc = w => [...w].every(ch => SCRIPTS[sc].test(ch));
  if (!sc || (!(count[sc] >= 3) && !(code && s.alphabet))) return hide;
  const raw = [...new Set(tokens.filter(inSc))];
  const tl = code && BYLANG[code] === sc ? code : '';
  if (sc === 'lat' || sc === 'cyr' || sc === 'grk') {
    const re = SCRIPTS[sc], loc = tl || undefined;
    const up = w => { try { return w.toLocaleUpperCase(loc); } catch(e){ return w.toUpperCase(); } };
    const low = w => { try { return w.toLocaleLowerCase(loc); } catch(e){ return w.toLowerCase(); } };
    const words = [...new Set(raw.filter(w => w.length <= 12).map(low))].filter(w => up(w) !== w).slice(0, 30);
    let letters = [...new Set([...words.join('')].map(up))].filter(L => L.length === 1 && low(L) !== L);
    const abc = ABC[tl] || (sc === 'cyr' ? ABC.ru : sc === 'grk' ? ABC.el : ABC.en);
    if (letters.length < 8 && (s.alphabet || words.length)) letters = [...new Set([...letters, ...shuffle([...abc]).slice(0, 10 - letters.length)])];
    const sample = [...letters.slice(0, 2), ...words.slice(0, 1)].map(x => up(x) + ' ↔ ' + low(x)).join(' · ');
    return { pairs: [...letters.map(L => [L, low(L)]), ...words.map(w => [up(w), w])], name: 'גדולות וקטנות', sub: sample };
  }
  if (sc === 'ara') {
    const used = [...new Set([...raw.join('')].filter(ch => AR_JOIN.includes(ch) || AR_END.includes(ch)))];
    let letters = used.length >= 6 ? used : [...new Set([...used, ...shuffle([...AR_JOIN]).slice(0, 8)])];
    const form = ch => AR_END.includes(ch) ? 'ـ' + ch : ['بـ', 'ـبـ', 'ـب'][Math.floor(Math.random() * 3)].replace(/ب/g, ch);
    return { pairs: letters.map(ch => [ch, form(ch)]), name: 'צורות האותיות', sub: 'ب ↔ بـ ـبـ ـب · אות בודדת ואות בתוך מילה' };
  }
  if (sc === 'kana') {
    const toK = w => [...w].map(ch => /\p{Script=Hiragana}/u.test(ch) ? kata(ch) : ch).join('');
    const hira = raw.map(w => [...w].map(ch => /\p{Script=Katakana}/u.test(ch) && ch.charCodeAt(0) >= 0x30A1 && ch.charCodeAt(0) <= 0x30F6 ? String.fromCharCode(ch.charCodeAt(0) - 0x60) : ch).join(''));
    const words = [...new Set(hira.filter(w => /^\p{Script=Hiragana}{2,6}$/u.test(w)))];
    let letters = [...new Set([...words.join('')].filter(ch => HIRA.includes(ch)))];
    if (letters.length < 8) letters = [...new Set([...letters, ...shuffle([...HIRA]).slice(0, 10 - letters.length)])];
    return { pairs: [...letters.map(ch => [ch, kata(ch)]), ...words.map(w => [w, toK(w)])], name: 'הירגנה ↔ קטקנה', sub: 'あ ↔ ア · ねこ ↔ ネコ' };
  }
  return hide;
}
const casePool = s => caseInfo(s).pairs;
function mcqPool(s){
  const letterQ = m => !s.alphabet && m.o.every(o => /^\s*\p{L}\s*$/u.test(cleanOpt(o)));
  const out = s.mcq.filter(m => !letterQ(m)).map(m => ({ id: m.id, q: m.q, o: m.o.map(cleanOpt), a: m.a, x: m.x }));
  // questions from the flashcards: not for single letters ("z" → "זד" teaches nothing),
  // and the wrong answers are written in the same language as the right one
  const usable = s.cards.filter(c => !/^\s*\p{L}\s*$/u.test(String(c.t)) && !/^\s*\p{L}\s*$/u.test(cleanOpt(c.d)));
  if (usable.length >= 4) usable.forEach(c => {
    const right = cleanOpt(c.d), sc = scriptOf(right);
    const pool = s.cards.filter(o => o !== c && cleanOpt(o.d) !== right).map(o => cleanOpt(o.d));
    const same = pool.filter(d => scriptOf(d) === sc);
    const others = shuffle([...new Set(same.length >= 2 ? same : pool)]).slice(0, 3);
    if (others.length < 2) return;
    const o = shuffle([right, ...others]);
    out.push({ id: c.id, q: c.t, o, a: o.indexOf(right), x: '', say: true });
  });
  return out;
}

const MODE_NAME = { balloon:'הצל את הבלון', sentence:'בנה משפט', catch:'תפוס את הנכון', flash:'כרטיסיות', mcq:'אמריקאיות', match:'התאמת זוגות', write:'כתיבה', read:'קטע קריאה', scr:'סידור אותיות', dict:'הכתבה', case:'גדולות וקטנות', test:'מבחן', review:'חזרה' };
let shownSet = null;
function viewSet(s){
  if (s && coachTick()) return viewCoach();
  shownSet = s;
  setTimeout(() => { try { warmPics(s); } catch(e){} }, 1500);
  leave(); curView = 'set';
  if (!s) return viewHome();
  tint(s.color);
  const n = s.cards.length, k = knownCount(s), scr = scrItems(s), ci = caseInfo(s), cp = ci.pairs, mp = mcqPool(s);
  const due = dueIds(s).length, speakable = canSpeak && n > 0, any = n + s.mcq.length > 0;
  // learning first (what really teaches), then games, then extras
  const main = [
    { id:'flash', c:0, ic:I.cards, name:'כרטיסיות', ok: n > 0 },
    { id:'mcq', c:1, ic:I.abc, name:'אמריקאיות', ok: mp.length > 0 },
    { id:'write', c:5, ic:I.pen, name:'כתיבה', ok: n > 0 },
    { id:'dict', c:0, ic:I.say, name:'הכתבה', ok: speakable },
    { id:'read', c:3, ic:I.book, name:'קטע קריאה', ok: true },
    { id:'lesson', c:4, ic:I.book, name:'שיעור קצר', ok: any },
    { id:'test', c:2, ic:I.abc, name: 'מבחן' + (s.best.test != null ? ' · ' + s.best.test + '%' : ''), ok: any }
  ].filter(m => m.ok);
  const more = [
    { id:'match', c:2, ic:I.match, name:'התאמת זוגות', ok: n >= 3 },
    { id:'balloon', c:1, ic:'<span class="emo">🎈</span>', name:'הצל את הבלון', ok: balloonWords(s).length >= 3 },
    { id:'catch', c:3, ic:'<span class="emo">🧺</span>', name:'תפוס את הנכון', ok: mp.length >= 3 },
    { id:'sentence', c:5, ic:'<span class="emo">🧩</span>', name:'בנה משפט', ok: sentencesOf(s).length >= 3 },
    { id:'scr', c:3, ic:I.scr, name:'סידור אותיות', ok: scr.length > 0 },
    { id:'case', c:4, ic:I.Aa, name: ci.name, ok: cp.length >= 3 && !ci.hide }
  ].filter(m => m.ok);
  const tile = m => `<button class="mode" data-c="${m.c}" data-mode="${m.id}">${m.ic}<strong>${m.name}</strong></button>`;
  app.innerHTML = `
    <div class="topbar"><button class="iconbtn" data-a="home" aria-label="לכל הסטים">${I.back}</button><div class="grow"></div>
      <button class="iconbtn" data-a="share" aria-label="שתף">${I.share}</button><button class="iconbtn" data-a="edit" aria-label="עריכה">${I.pen}</button></div>
    <div class="stack" style="gap:6px">
      <div class="row settop">${mascot('', mascotKind(s))}<h1 class="settitle grow" dir="auto">${esc(s.title)}</h1></div>
      ${n ? `<div class="row"><div class="meter grow"><i style="width:${Math.round(k / n * 100)}%"></i></div><span class="small count">יודע ${k} מתוך ${n}</span></div>` : ''}
      ${challengeHtml(s)}
    </div>
    ${coachOn() && coachGet().sids.includes(s.id) ? `<button class="coachcard slim" data-a="coach"><span class="cc-ic">🎯</span><span class="cc-tx"><strong>המשימה של היום</strong><span class="small" dir="auto">${esc(coachGet().goal)} · עוד ${dayDiff(today(), coachGet().date)} ימים</span></span><span class="cc-pr">›</span></button>` : ''}
    ${any ? `<button class="btn colored wide big" data-c="2" data-a="go">▶ התחל לתרגל${due ? ` <small>${due} מילים לחזרה היום</small>` : ''}</button>` : ''}
    <h2 class="sech">📚 ללמוד ולתרגל</h2>
    <div class="modes">${main.map(tile).join('')}</div>
    ${more.length ? `<h2 class="sech">🎮 משחקים</h2><div class="modes small">${more.map(tile).join('')}</div>` : ''}
    <div class="row extras">${mp.length >= 4 ? `<button class="btn grow" data-mode="vs">⚔️ מול חבר</button>` : ''}<button class="btn grow" data-mode="videos">🎬 סרטונים בנושא</button></div>`;
  app.onclick = e => {
    const m = e.target.closest('[data-mode]');
    if (m) return startMode(s, m.dataset.mode);
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'home') return viewHome();
    if (a.dataset.a === 'share') return shareSet(s);
    if (a.dataset.a === 'edit') return viewEditSet(s);
    if (a.dataset.a === 'go') return startMode(s, 'go');
    if (a.dataset.a === 'coach') return viewCoach();
  };
  prepareAhead(s);
}

// one screen for everything that changes a set: name, words, questions, folder, color, more pages, delete
function viewEditSet(s){
  leave(); curView = 'edit'; tint(s.color);
  const w = JSON.parse(JSON.stringify({ title: s.title, folder: s.folder || '', color: s.color, cards: s.cards, mcq: s.mcq }));
  let delArm = 0;
  const pull = () => {
    w.title = (document.getElementById('title').value.trim() || w.title).slice(0, 60);
    w.folder = document.getElementById('folder').value.trim().slice(0, 40);
    w.cards.forEach(c => { const t = document.getElementById('t_' + c.id), d = document.getElementById('d_' + c.id); if (t) c.t = t.value.trim() || c.t; if (d) c.d = d.value.trim() || c.d; });
    const nt = document.getElementById('t_new'), nd = document.getElementById('d_new');
    if (nt && nd && nt.value.trim() && nd.value.trim()) { w.cards.push({ id: 'c' + rid(), t: nt.value.trim(), d: nd.value.trim() }); nt.value = ''; nd.value = ''; }
  };
  function draw(){
    app.innerHTML = `
      <div class="topbar"><button class="iconbtn" data-a="back" aria-label="חזרה בלי לשמור">${I.back}</button><div class="grow">עריכה</div>
        <button class="btn primary" data-a="save">שמור</button></div>
      <section class="panel stack">
        <label class="stack" for="title" style="gap:4px"><span class="small muted">שם</span><input id="title" type="text" value="${esc(w.title)}" dir="auto"></label>
        <label class="stack" for="folder" style="gap:4px"><span class="small muted">📁 תיקייה</span><input type="text" id="folder" list="folderlist" value="${esc(w.folder)}" placeholder="למשל: אנגלית" dir="auto"><datalist id="folderlist">${[...new Set([...SUBJECTS, ...sets.map(x => x.folder).filter(Boolean)])].map(f => `<option value="${esc(f)}">`).join('')}</datalist></label>
        <div class="swatches" role="group" aria-label="צבע">${[0,1,2,3,4,5].map(c => `<button type="button" data-c="${c}" data-color="${c}" aria-pressed="${w.color === c}" aria-label="צבע ${c + 1}"></button>`).join('')}</div>
      </section>
      <section class="panel stack">
        <h3>מילים</h3>
        <div class="list">${w.cards.map(c => `<div class="li"><input type="text" id="t_${c.id}" value="${esc(c.t)}" dir="auto" aria-label="מילה"><input type="text" id="d_${c.id}" value="${esc(c.d)}" dir="auto" aria-label="פירוש"><button class="x" type="button" data-del="${c.id}" aria-label="מחק">×</button></div>`).join('')}
          <div class="li"><input type="text" id="t_new" placeholder="מילה חדשה" dir="auto" aria-label="מילה חדשה"><input type="text" id="d_new" placeholder="פירוש" dir="auto" aria-label="פירוש חדש"><button class="x add" type="button" data-a="addrow" aria-label="הוסף">+</button></div></div>
        ${w.mcq.length ? `<h3>שאלות</h3><div class="list">${w.mcq.map(m => `<div class="qitem"><div dir="auto">${esc(m.q)}<br><span class="small muted" dir="auto">תשובה: ${esc(picText(m.o[m.a]))}</span></div><button class="x" type="button" data-delq="${m.id}" aria-label="מחק שאלה">×</button></div>`).join('')}</div>` : ''}
      </section>
      <button class="btn wide" data-a="add">${I.plus} הוסף עוד דפים או נושא</button>
      <div class="row">${knownCount(s) ? '<button class="btn ghost" data-a="reset">אפס התקדמות</button>' : ''}<span class="grow"></span><button class="btn ghost danger" data-a="del">מחק את הסט</button></div>`;
  }
  draw();
  app.onclick = e => {
    const col = e.target.closest('[data-color]');
    if (col) { w.color = +col.dataset.color; tint(w.color); app.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(b === col))); return; }
    const d = e.target.closest('[data-del]'); if (d) { pull(); w.cards = w.cards.filter(c => c.id !== d.dataset.del); return draw(); }
    const dq = e.target.closest('[data-delq]'); if (dq) { pull(); w.mcq = w.mcq.filter(q => q.id !== dq.dataset.delq); return draw(); }
    const a = e.target.closest('[data-a]'); if (!a) return;
    switch (a.dataset.a) {
      case 'back': return viewSet(s);
      case 'addrow': pull(); draw(); { const t = document.getElementById('t_new'); if (t) t.focus(); } return;
      case 'save': {
        pull();
        const gone = new Set(s.cards.map(c => c.id).filter(id => !w.cards.some(c => c.id === id)));
        gone.forEach(id => delete s.known[id]);
        Object.assign(s, { title: w.title, folder: w.folder, color: w.color, cards: w.cards, mcq: w.mcq });
        saveSet(s); toast('נשמר'); return viewSet(s);
      }
      case 'add': createTarget = s.id; pages = []; createTab = 'photo'; return viewCreate();
      case 'reset': s.known = {}; s.srs = {}; saveSet(s); toast('ההתקדמות אופסה'); return draw();
      case 'del':
        if (Date.now() - delArm < 3500) { removeSet(s); toast('הסט נמחק'); return viewHome(); }
        delArm = Date.now(); a.textContent = 'בטוח? לחץ שוב'; setTimeout(() => { if (a.isConnected) a.textContent = 'מחק את הסט'; }, 3500); return;
    }
  };
}

function challengeHtml(s){
  const c = s.challenge; if (!c) return '';
  const parts = [c.t != null ? 'מבחן ' + c.t + '%' : '', c.m ? 'התאמת זוגות ' + c.m + '″' : ''].filter(Boolean).join(' · ');
  return `<div class="challenge">🏁 <strong>${esc(c.n || 'חבר')}</strong> מאתגר אותך: ${esc(parts)}</div>`;
}
function viewImport(s){
  leave(); curView = 'import'; tint(s.color);
  app.innerHTML = `
    <header class="hero"><span class="eyebrow">שיתפו איתך סט</span><h2 dir="auto" style="color:var(--k)">${esc(s.title)}</h2><p class="muted">${esc(setStats(s))}</p></header>
    ${challengeHtml(s)}
    <div class="panel stack">
      <p>הסט יישמר במכשיר שלך ותוכל לתרגל אותו גם בלי אינטרנט.</p>
      <button class="btn primary wide" data-a="add">שמור אצלי והתחל לתרגל</button>
      <button class="btn ghost" data-a="skip">לא עכשיו</button>
    </div>`;
  app.onclick = e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    history.replaceState(null, '', location.pathname);
    if (a.dataset.a === 'add') { saveSet(s); return viewSet(s); }
    viewHome();
  };
}

/* ---------------- practice ---------------- */
function topbar(title, count){
  return `<div class="topbar"><button class="iconbtn" data-a="quit" aria-label="סיום">${I.close}</button><div class="grow">${esc(title)}</div><span class="count" id="cnt">${count || ''}</span></div>`;
}
function resultView(s, title, big, line, again, extra){
  const b = String(big), m1 = b.match(/^(\d+)%$/), m2 = b.match(/^(\d+)\/(\d+)$/);
  const pct = m1 ? +m1[1] : m2 && +m2[2] ? Math.round(+m2[1] / +m2[2] * 100) : null;
  const stars = pct == null ? 3 : pct >= 90 ? 3 : pct >= 60 ? 2 : 1;
  const cheer = pct == null ? 'כל הכבוד!' : pct === 100 ? 'מושלם!' : pct >= 90 ? 'מצוין!' : pct >= 60 ? 'יפה מאוד!' : 'עוד קצת אימון ותצליח!';
  app.innerHTML = `${topbar(title)}<div class="panel result">
    ${mascot(pct != null && pct < 60 ? '' : 'happy', s ? mascotKind(s) : 'pencil')}
    <div class="stars" aria-label="${stars} כוכבים">${[1, 2, 3].map(k => `<span class="${k <= stars ? 'on' : ''}" style="animation-delay:${k * .12}s">★</span>`).join('')}</div>
    <h2>${cheer}</h2>
    <div class="score">${b}</div><p class="muted">${line.replace('מושלם! 🎉', '').trim() || '&nbsp;'}</p>
    <button class="btn primary wide big" data-r="quit">המשך</button>
    <div class="row center">${extra || ''}<button class="btn ghost" data-r="again">🔁 שוב</button></div></div>`;
  if (pct === 100) confetti();
  app.onclick = e => {
    const r = e.target.closest('[data-r]'), q = e.target.closest('[data-a="quit"]');
    if (q || (r && r.dataset.r === 'quit')) return s ? viewSet(s) : viewHome();
    if (r && r.dataset.r === 'again') return again();
    if (r && r.dataset.r === 'extra') return again(true);
  };
}
function startMode(s, mode){
  leave(); curView = 'practice';
  if (!['vs', 'videos', 'lesson'].includes(mode)) { s.last = mode; saveSoon(s); }
  if (mode === 'go') return dueIds(s).length ? modeReview(s) : modeTest(s);
  ({ flash: modeFlash, mcq: modeMcq,
     match: () => modeMatch(s, s.cards.map(c => [c.t, c.d]), 'התאמת זוגות', 'match'),
     case: () => { const ci = caseInfo(s); return modeMatch(s, ci.pairs, ci.name, 'case'); },
     scr: modeScr, write: modeWrite, balloon: modeBalloon, sentence: modeSentence, catch: modeCatch, lesson: modeLesson, videos: modeVideos, read: modeReadPick, vs: s => vsHome({ set: s }), review: modeReview, test: modeTest, dict: modeDict })[mode](s);
}

function modeFlash(s, onlyUnknown, reverse){
  leave();
  let deck = shuffle(onlyUnknown ? s.cards.filter(c => !s.known[c.id]) : s.cards);
  if (!deck.length) deck = shuffle(s.cards);
  let i = 0, flipped = false, right = 0; const missed = [];
  function draw(){
    const c = deck[i]; if (deck[i + 1]) prefetchSay(deck[i + 1].t, s.termLang);
    const front = reverse ? c.d : c.t, back = reverse ? c.t : c.d;
    const fl = reverse ? s.defLang : s.termLang, bl = reverse ? s.termLang : s.defLang;
    app.innerHTML = `${topbar('כרטיסיות', (i + 1) + '/' + deck.length)}
      <div class="bar"><i style="width:${i / deck.length * 100}%"></i></div>
      <div class="flip ${flipped ? 'flipped' : ''}" id="flip"><div class="flip-in" role="button" tabindex="0" aria-label="הפוך כרטיס">
        <div class="face">${sayBtn(front, fl)}<div class="big" dir="auto">${esc(front)}</div><span class="hint">הקש כדי להפוך</span></div>
        <div class="face back">${sayBtn(back, bl)}<div class="big" dir="auto">${esc(back)}</div></div>
      </div></div>
      <div class="row"><button class="btn grow big no" data-f="no">עוד לא</button><button class="btn grow big yes" data-f="yes">יודע ✓</button></div>
      <div class="row center"><button class="btn ghost small" data-f="rev">הפוך צדדים</button></div>`;
  }
  function next(knew){
    const c = deck[i];
    if (knew) { s.known[c.id] = true; right++; } else { delete s.known[c.id]; missed.push(c); }
    srsMark(s, c.id, knew); award(knew);
    saveSoon(s); i++; flipped = false;
    if (i >= deck.length) return resultView(s, 'כרטיסיות', `${right}/${deck.length}`, right === deck.length ? 'ידעת הכול!' : `נשארו ${missed.length} לתרגל`,
      only => modeFlash(s, !!only, reverse), missed.length ? '<button class="btn" data-r="extra">רק מה שלא ידעתי</button>' : '');
    draw();
  }
  draw();
  const onKey = e => { if ((e.key === ' ' || e.key === 'Enter') && document.activeElement && document.activeElement.closest('#flip')) { e.preventDefault(); flipped = !flipped; document.getElementById('flip').classList.toggle('flipped', flipped); } };
  document.addEventListener('keydown', onKey); cleanup = () => document.removeEventListener('keydown', onKey);
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const f = e.target.closest('[data-f]');
    if (f) { if (f.dataset.f === 'rev') { reverse = !reverse; flipped = false; return draw(); } return next(f.dataset.f === 'yes'); }
    if (e.target.closest('#flip')) { flipped = !flipped; document.getElementById('flip').classList.toggle('flipped', flipped); }
  };
}

function modeMcq(s){
  leave();
  const qs = shuffle(mcqPool(s)).slice(0, 10), base = qs.length;
  let i = 0, right = 0, answered = false;
  function draw(){
    const q = qs[i];
    app.innerHTML = `${topbar('אמריקאיות', (i + 1) + '/' + qs.length)}
      <div class="bar"><i style="width:${i / qs.length * 100}%"></i></div>
      <div class="panel stack">${q.again ? '<span class="eyebrow">🔁 עוד הזדמנות לשאלה שטעית בה</span>' : ''}<div class="row" style="align-items:flex-start"><p class="q grow bi">${bi(q.q)}</p>${q.say ? sayBtn(q.q, s.termLang) : ''}</div></div>
      <div class="opts${allPics(q.o) ? ' pics' : ''}">${q.o.map((o, j) => `<button class="opt" data-c="${OPT_C[j % 5]}" data-o="${j}"><span class="k">${'אבגדהו'[j]}</span>${optSpan(o)}</button>`).join('')}</div>
      <div id="after"></div>`;
    answered = false;
  }
  draw();
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const why = e.target.closest('[data-why]');
    if (why) { why.disabled = true; why.textContent = 'חושב…'; explainWhy(qs[i], +why.dataset.why, s).then(t => why.replaceWith(Object.assign(document.createElement('p'), { className: 'explain', dir: 'auto', textContent: t }))); return; }
    if (e.target.closest('[data-n]')) {
      i++;
      if (i >= qs.length) {
        const pct = Math.round(right / base * 100);
        if (!s.best.mcq || pct > s.best.mcq) { s.best.mcq = pct; saveSoon(s); }
        return resultView(s, 'אמריקאיות', pct + '%', `${right} נכונות בניסיון הראשון מתוך ${base}`, () => modeMcq(s));
      }
      return draw();
    }
    const o = e.target.closest('[data-o]'); if (!o || answered) return;
    answered = true;
    const q = qs[i], pick = +o.dataset.o;
    app.querySelectorAll('.opt').forEach((b, j) => { if (j === q.a) b.classList.add('right'); else if (j === pick) b.classList.add('wrong'); b.disabled = true; });
    if (pick === q.a && !q.again) right++;
    if (pick !== q.a && !q.again) qs.push({ ...q, again: true }); // asked once more at the end of the round
    srsMark(s, q.id, pick === q.a); award(pick === q.a); saveSoon(s);
    document.getElementById('after').innerHTML = `<div class="stack">${q.x ? `<p class="explain" dir="auto">${esc(q.x)}</p>` : ''}${pick !== q.a && !q.x ? `<button class="btn ghost" type="button" data-why="${pick}">🤔 למה זו התשובה?</button>` : ''}<button class="btn primary wide" data-n="1">${i + 1 < qs.length ? 'הבא' : 'לתוצאה'}</button></div>`;
  };
}

function modeMatch(s, allPairs, title, key){
  leave();
  const pairs = shuffle(allPairs.filter(p => p[0] && p[1] && p[0] !== p[1])).slice(0, 6);
  const tiles = shuffle(pairs.flatMap((p, k) => [{ k, txt: p[0], side: 0 }, { k, txt: p[1], side: 1 }]));
  let sel = null, done = 0, errs = 0; const t0 = Date.now();
  app.innerHTML = `${topbar(title, '0.0')}<p class="muted small">הקש על שני כרטיסים שמתאימים זה לזה.</p>
    <div class="tiles">${tiles.map((t, i) => `<button class="tile" data-c="${i % 6}" data-t="${i}" dir="auto">${esc(t.txt.length > 70 ? t.txt.slice(0, 68) + '…' : t.txt)}</button>`).join('')}</div>`;
  const cnt = document.getElementById('cnt');
  const iv = setInterval(() => { cnt.textContent = ((Date.now() - t0) / 1000).toFixed(1); }, 100);
  cleanup = () => clearInterval(iv);
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const b = e.target.closest('[data-t]'); if (!b || b.classList.contains('gone')) return;
    const i = +b.dataset.t, els = app.querySelectorAll('.tile');
    if (sel === null) { sel = i; b.classList.add('sel'); return; }
    if (sel === i) { b.classList.remove('sel'); sel = null; return; }
    const a = tiles[sel], c = tiles[i], ea = els[sel];
    if (a.k === c.k && a.side !== c.side) {
      ea.classList.add('gone'); b.classList.add('gone'); ea.classList.remove('sel'); done++; award(true);
      if (done === pairs.length) {
        clearInterval(iv); cleanup = null;
        const sec = (Date.now() - t0) / 1000, bk = key + 'Time', best = s.best[bk];
        const isBest = !best || sec < best; if (isBest) { s.best[bk] = Math.round(sec * 10) / 10; saveSoon(s); }
        if (key === 'match' && s.challenge && s.challenge.m && sec < s.challenge.m && !s.challenge.wonM) { s.challenge.wonM = 1; saveSoon(s); bump({ wins: 1 }); setTimeout(() => toast('🥇 ניצחת את ' + (s.challenge.n || 'החבר') + ' בהתאמת זוגות!'), 500); }
        setTimeout(() => resultView(s, title, sec.toFixed(1) + '″', (isBest ? 'שיא חדש! ' : `השיא שלך ${best}″. `) + (errs ? `${errs} טעויות` : 'בלי טעויות'), () => modeMatch(s, allPairs, title, key)), 350);
      }
    } else {
      errs++; ea.classList.remove('sel');
      [ea, b].forEach(x => { x.classList.add('no', 'shake'); setTimeout(() => x.classList.remove('no', 'shake'), 450); });
    }
    sel = null;
  };
}

function modeScr(s){
  leave();
  const items = shuffle(scrItems(s)).slice(0, 10);
  let i = 0, firstTry = 0, tries = 0, letters, placed;
  function setup(){
    const w = items[i].w; let arr, guard = 0;
    do { arr = shuffle(w.split('')); } while (arr.join('') === w && guard++ < 20);
    letters = arr.map(ch => ({ ch, used: false })); placed = []; tries = 0; draw();
  }
  function draw(state){
    const it = items[i], rtl = isRtl(it.w);
    app.innerHTML = `${topbar('סידור אותיות', (i + 1) + '/' + items.length)}
      <div class="bar"><i style="width:${i / items.length * 100}%"></i></div>
      <div class="panel stack" style="text-align:center"><span class="eyebrow">סדר את האותיות למילה</span><p class="q" dir="auto">${esc(it.h || '…')}</p></div>
      <div class="slots ${state || ''}" dir="${rtl ? 'rtl' : 'ltr'}">${it.w.split('').map((_, k) => `<button class="slot" data-s="${k}" aria-label="מקום ${k + 1}">${placed[k] ? esc(placed[k].ch) : ''}</button>`).join('')}</div>
      <div class="letters" dir="${rtl ? 'rtl' : 'ltr'}">${letters.map((l, k) => `<button class="letter ${l.used ? 'used' : ''}" data-l="${k}">${esc(l.ch)}</button>`).join('')}</div>
      <div class="row center">${state === 'no' || tries >= 2 ? '<button class="btn ghost" data-x="show">הצג תשובה</button>' : ''}${sayBtn(it.w, s.termLang, 'btn ghost')}<button class="btn ghost" data-x="skip">דלג</button></div>`;
  }
  function check(){
    const w = items[i].w, got = placed.map(p => p.ch).join('');
    if (got === w) { if (tries === 0) firstTry++; draw('ok'); setTimeout(advance, 800); }
    else { tries++; draw('no'); app.querySelector('.slots').classList.add('shake'); }
  }
  function advance(){
    i++;
    if (i >= items.length) return resultView(s, 'סידור אותיות', `${firstTry}/${items.length}`, 'מילים שסידרת נכון בניסיון הראשון', () => modeScr(s));
    setup();
  }
  setup();
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const l = e.target.closest('[data-l]'), sl = e.target.closest('[data-s]'), x = e.target.closest('[data-x]');
    const len = items[i].w.length;
    if (l) {
      const L = letters[+l.dataset.l]; if (L.used) return;
      const k = [...Array(len).keys()].find(k => !placed[k]); if (k === undefined) return;
      placed[k] = L; L.used = true;
      if (placed.filter(Boolean).length === len) return check();
      return draw();
    }
    if (sl) { const k = +sl.dataset.s; if (placed[k]) { placed[k].used = false; placed[k] = null; draw(); } return; }
    if (x && x.dataset.x === 'skip') return advance();
    if (x && x.dataset.x === 'show') { letters.forEach(L => L.used = true); placed = items[i].w.split('').map(ch => ({ ch })); tries = 9; draw('ok'); setTimeout(advance, 1600); }
  };
}

/* ---------------- learning games ---------------- */
// Save the balloon: spell a word letter by letter from its meaning. Each wrong letter lets some air out.
const ABC_OF = { lat: 'abcdefghijklmnopqrstuvwxyz', heb: 'אבגדהוזחטיכלמנסעפצקרשת', cyr: 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя', ara: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي' };
function balloonWords(s){
  return s.cards.map(c => ({ c, w: String(c.t).trim() })).filter(x => /^[\p{L}' -]{3,14}$/u.test(x.w) && (x.w.match(/\p{L}/gu) || []).length >= 3);
}
function balloonSvg(left, max){
  const k = .55 + .45 * left / max;
  return `<svg class="balloon" viewBox="0 0 120 170" aria-hidden="true">
    <path d="M60 116 C58 130 66 140 58 168" stroke="#8a90a0" stroke-width="2" fill="none"/>
    <g style="transform:scale(${k});transform-origin:60px 116px;transition:transform .35s">
      <ellipse cx="60" cy="62" rx="44" ry="54" fill="var(--k)"/><ellipse cx="44" cy="40" rx="10" ry="16" fill="#fff" opacity=".35"/>
      <path d="M54 114 L66 114 L60 122 Z" fill="var(--k)"/></g></svg>`;
}
function modeBalloon(s){
  leave();
  const items = shuffle(balloonWords(s)).slice(0, 6), MAX = 6;
  let i = 0, saved = 0, guessed, miss;
  function setup(){ guessed = new Set(); miss = 0; draw(); }
  function keys(w){
    const low = w.toLowerCase(), sc = /\p{Script=Hebrew}/u.test(low) ? 'heb' : /\p{Script=Cyrillic}/u.test(low) ? 'cyr' : /\p{Script=Arabic}/u.test(low) ? 'ara' : 'lat';
    const need = [...new Set([...low].filter(ch => /\p{L}/u.test(ch)))];
    const extra = shuffle([...ABC_OF[sc]].filter(ch => !need.includes(ch))).slice(0, Math.max(4, 14 - need.length));
    return shuffle([...need, ...extra]);
  }
  let kb = [];
  function draw(state){
    const it = items[i], w = it.w, low = w.toLowerCase();
    const done = [...low].every(ch => !/\p{L}/u.test(ch) || guessed.has(ch));
    if (!state) kb = kb.length && kb.w === w ? kb : Object.assign(keys(w), { w });
    app.innerHTML = `${topbar('הצל את הבלון', (i + 1) + '/' + items.length)}
      <div class="bar"><i style="width:${i / items.length * 100}%"></i></div>
      <div class="balloonbox" data-c="${i % 6}">${state === 'lost' ? '<div class="pop">💥</div>' : balloonSvg(MAX - miss, MAX)}${mascot(state === 'won' ? 'happy' : state === 'lost' ? '' : 'think', mascotKind(s))}</div>
      <div class="panel stack center"><span class="eyebrow">איזו מילה זו?</span><p class="q" dir="auto">${esc(it.c.d)}</p></div>
      <div class="slots ${state === 'won' ? 'ok' : state === 'lost' ? 'no' : ''}" dir="auto">${[...w].map(ch => /\p{L}/u.test(ch) ? `<span class="slot">${guessed.has(ch.toLowerCase()) || state === 'lost' ? esc(ch) : ''}</span>` : `<span class="gap">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('')}</div>
      ${state ? `${sayBtn(w, s.termLang, 'btn ghost')}<button class="btn primary wide big" data-x="next">${i + 1 < items.length ? 'למילה הבאה' : 'לתוצאה'}</button>`
        : `<div class="letters" dir="auto">${kb.map(ch => `<button class="letter ${guessed.has(ch) ? (low.includes(ch) ? 'used good' : 'used bad') : ''}" data-l="${esc(ch)}" ${guessed.has(ch) ? 'disabled' : ''}>${esc(ch)}</button>`).join('')}</div>
        <p class="small muted center">נשארו ${MAX - miss} ניסיונות</p>`}`;
    if (!state && done) finish(true);
  }
  function finish(won){
    const it = items[i];
    if (won) saved++;
    srsMark(s, it.c.id, won && miss <= 2); award(won); saveSoon(s);
    draw(won ? 'won' : 'lost');
  }
  setup();
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    if (e.target.closest('[data-x="next"]')) { i++; if (i >= items.length) return resultView(s, 'הצל את הבלון', `${saved}/${items.length}`, 'בלונים שהצלת', () => modeBalloon(s)); kb = []; return setup(); }
    const l = e.target.closest('[data-l]'); if (!l || l.disabled) return;
    const ch = l.dataset.l; guessed.add(ch);
    if (!items[i].w.toLowerCase().includes(ch)) { miss++; if (miss >= MAX) return finish(false); }
    draw();
  };
}

// Build the sentence: the words of a sentence from the set's stories, mixed up; put them back in order.
function sentencesOf(s){
  const out = [];
  s.reading.forEach(r => String(r.text).replace(/([.!?؟])\s+/g, '$1\u0001').split(/\u0001|\n+/).forEach(t => {
    t = t.trim(); const n = t.split(/\s+/).length;
    if (n >= 4 && n <= 10 && !/[֐-׿]/.test(t)) out.push({ t, lang: r.lang });
  }));
  s.cards.forEach(c => { const n = String(c.t).trim().split(/\s+/).length; if (n >= 4 && n <= 10) out.push({ t: c.t.trim(), lang: s.termLang, hint: c.d }); });
  return out;
}
// the meaning of each sentence and the other correct word orders, asked once for the whole set and kept
function sentJob(s){
  const list = sentencesOf(s).filter(x => !(s.sentInfo && s.sentInfo[x.t])).slice(0, 20);
  if (!list.length) return Promise.resolve();
  return job(s.id + ':sents', async () => {
    const d = await callApi({ mode: 'sents', sentences: list.map(x => x.t), lang: (list[0].lang || s.termLang || 'en').slice(0, 2) });
    const items = d && d.result && Array.isArray(d.result.items) ? d.result.items : null;
    if (!items) throw { code: 'bad_json' };
    s.sentInfo = s.sentInfo || {};
    list.forEach((x, k) => { const it = items[k] || {}; s.sentInfo[x.t] = { tr: String(it.tr || '').slice(0, 300), alts: (Array.isArray(it.alts) ? it.alts : []).map(a => String(a).slice(0, 200)).slice(0, 6) }; });
    if (sets.includes(s)) saveSet(s);
  });
}
function modeSentence(s){
  leave();
  const items = shuffle(sentencesOf(s)).slice(0, 6);
  let i = 0, firstTry = 0, tries, pool, line, showTr = false, done = false;
  const norm = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, '').replace(/\s+/g, ' ').trim();
  // a chip shows the word without its punctuation, and the first word without its capital letter
  // (unless it is "I" or a name), so neither gives away where it goes
  const names = new Set(), text = s.reading.map(r => r.text).join(' ');
  // a capitalized word in the middle of a sentence is a name (no lookbehind: older phones don't support it)
  text.replace(/([^.!?\n\s])\s+(\p{Lu}\p{Ll}+)/gu, (m, p1, w) => { names.add(w); return m; });
  const chip = (w, k) => { let c = w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ''); if (k === 0 && c !== 'I' && !names.has(c)) c = c.charAt(0).toLowerCase() + c.slice(1); return c; };
  sentJob(s).catch(() => {});
  function setup(){
    const words = items[i].t.split(/\s+/).map((w, k) => ({ w: chip(w, k), k })); let mixed, guard = 0;
    do { mixed = shuffle(words); } while (mixed.map(x => x.k).join() === words.map(x => x.k).join() && guard++ < 20);
    pool = mixed; line = []; tries = 0; showTr = false; done = false; draw();
  }
  function draw(state){
    const it = items[i], rtl = isRtl(it.t), info = (s.sentInfo || {})[it.t];
    const meaning = it.hint || (info && info.tr);
    app.innerHTML = `${topbar('בנה משפט', (i + 1) + '/' + items.length)}
      <div class="bar"><i style="width:${i / items.length * 100}%"></i></div>
      <div class="panel stack center"><span class="eyebrow">סדר את המילים למשפט</span>
        ${it.hint || showTr || state ? (meaning ? `<p class="q" dir="auto">${esc(meaning)}</p>` : '<p class="muted small">מתרגם…</p>') : '<button class="btn ghost" data-x="tr">💡 מה המשפט אומר?</button>'}</div>
      <div class="sline ${state || ''}" dir="${rtl ? 'rtl' : 'ltr'}">${line.length ? line.map((x, k) => `<button class="chip word" data-back="${k}">${esc(x.w)}</button>`).join('') : '<span class="muted small">לחץ על המילים לפי הסדר</span>'}</div>
      <div class="spool" dir="${rtl ? 'rtl' : 'ltr'}">${pool.map((x, k) => `<button class="chip word" data-take="${k}">${esc(x.w)}</button>`).join('')}</div>
      ${state === 'ok' ? `<p class="note good">נכון! 🎉</p>${sayBtn(it.t, it.lang, 'btn ghost')}<button class="btn primary wide big" data-x="next">${i + 1 < items.length ? 'למשפט הבא' : 'לתוצאה'}</button>`
        : state === 'show' ? `<p class="note">ככה המשפט נבנה. נסה לזכור אותו לפעם הבאה 🙂</p>${sayBtn(it.t, it.lang, 'btn ghost')}<button class="btn primary wide big" data-x="next">${i + 1 < items.length ? 'למשפט הבא' : 'לתוצאה'}</button>`
        : `<div class="row center">${tries >= 1 ? '<button class="btn ghost" data-x="show">הצג תשובה</button>' : ''}<button class="btn ghost" data-x="clear">התחל מחדש</button></div>`}`;
  }
  async function check(){
    const it = items[i], got = norm(line.map(x => x.w).join(' '));
    // a sentence can have more than one right order; wait a moment for the list of them if it is still coming
    if (got !== norm(it.t) && !((s.sentInfo || {})[it.t]) && jobs.has(s.id + ':sents')) { try { await jobs.get(s.id + ':sents'); } catch(e){} }
    const alts = (((s.sentInfo || {})[it.t]) || {}).alts || [];
    if (got === norm(it.t) || alts.some(a => norm(a) === got)) { done = true; if (!tries) firstTry++; award(true); return draw('ok'); }
    tries++; award(false); draw('no'); app.querySelector('.sline').classList.add('shake');
  }
  setup();
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const tk = e.target.closest('[data-take]'), bk = e.target.closest('[data-back]'), x = e.target.closest('[data-x]');
    if (!done && tk) { line.push(pool.splice(+tk.dataset.take, 1)[0]); return pool.length ? draw() : check(); }
    if (!done && bk) { pool.push(line.splice(+bk.dataset.back, 1)[0]); return draw(); }
    if (!x) return;
    if (x.dataset.x === 'tr') { showTr = true; draw(); if (!((s.sentInfo || {})[items[i].t])) sentJob(s).then(() => { if (curView === 'practice' && showTr) draw(); }).catch(() => {}); return; }
    if (x.dataset.x === 'clear') { pool = [...pool, ...line]; line = []; return draw(); }
    if (x.dataset.x === 'show') { done = true; tries = 9; line = items[i].t.split(/\s+/).map((w, k) => ({ w: chip(w, k), k })); pool = []; return draw('show'); }
    if (x.dataset.x === 'next') { i++; if (i >= items.length) return resultView(s, 'בנה משפט', `${firstTry}/${items.length}`, 'משפטים שסידרת נכון בניסיון הראשון', () => modeSentence(s)); return setup(); }
  };
}

// Catch the right one: the answers fall in three lanes; tap a lane to move the basket under the right answer.
function modeCatch(s){
  leave();
  const qs = shuffle(mcqPool(s)).slice(0, 12).map(m => {
    const others = shuffle(m.o.filter((_, j) => j !== m.a)).slice(0, 2), o = shuffle([m.o[m.a], ...others]);
    return { ...m, o, a: o.indexOf(m.o[m.a]) };
  });
  let i = 0, right = 0, lives = 3, lane = 1, raf = 0, y = 0, speed = 0, last = 0, busy = false;
  app.innerHTML = `${topbar('תפוס את הנכון', '')}
    <div class="catchtop"><span id="hearts"></span><span class="pill">⭐ <b id="cscore">0</b></span></div>
    <div class="panel stack center"><p class="q bi" id="cq"></p></div>
    <div class="catch" id="field">${[0, 1, 2].map(k => `<div class="lane" data-lane="${k}"></div>`).join('')}
      <div class="drops" id="drops"></div><div class="basket" id="basket">🧺</div></div>
    <p class="small muted center">לחץ על המסלול שבו נופלת התשובה הנכונה</p>`;
  const field = document.getElementById('field'), drops = document.getElementById('drops'), basket = document.getElementById('basket');
  const hearts = () => { document.getElementById('hearts').textContent = '❤️'.repeat(lives) + '🤍'.repeat(3 - lives); };
  const placeBasket = () => { basket.style.insetInlineStart = `calc(${lane * 33.333 + 16.666}% - 28px)`; };
  function round(){
    if (i >= qs.length || lives <= 0) return end();
    const q = qs[i]; busy = false;
    document.getElementById('cq').innerHTML = bi(q.q); document.getElementById('cnt').textContent = (i + 1) + '/' + qs.length;
    drops.innerHTML = q.o.map((o, k) => `<div class="drop" data-c="${OPT_C[(i + k) % 5]}" style="inset-inline-start:${k * 33.333}%">${optSpan(o)}</div>`).join('');
    y = 0; speed = 78 / Math.max(6500, Math.min(13000, 8000 + String(q.q).length * 70 + q.o.join('').length * 25) - i * 200); last = performance.now(); raf = requestAnimationFrame(tick);
  }
  function tick(t){
    const dt = Math.min(50, t - last); last = t; y += speed * dt;
    drops.style.transform = `translateY(${y}%)`;
    if (y >= 78) return land();
    raf = requestAnimationFrame(tick);
  }
  function land(){
    if (busy) return; busy = true; cancelAnimationFrame(raf);
    const q = qs[i], ok = lane === q.a, els = drops.querySelectorAll('.drop');
    els.forEach((el, k) => el.classList.add(k === q.a ? 'right' : k === lane ? 'wrong' : 'fade'));
    if (ok) { right++; document.getElementById('cscore').textContent = right; basket.classList.add('yay'); } else { lives--; hearts(); field.classList.add('shake'); }
    srsMark(s, q.id, ok); award(ok); saveSoon(s);
    setTimeout(() => { basket.classList.remove('yay'); field.classList.remove('shake'); i++; round(); }, ok ? 650 : 1300);
  }
  function end(){ cancelAnimationFrame(raf); resultView(s, 'תפוס את הנכון', `${right}/${qs.length}`, lives > 0 ? 'תשובות שתפסת' : 'נגמרו הלבבות, נסה שוב!', () => modeCatch(s)); }
  cleanup = () => cancelAnimationFrame(raf);
  hearts(); placeBasket(); round();
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const ln = e.target.closest('[data-lane], .drop'); if (!ln || busy) return;
    lane = ln.dataset.lane != null ? +ln.dataset.lane : [...drops.children].indexOf(ln); placeBasket();
  };
}

function modeWrite(s){
  leave();
  const items = shuffle(s.cards).slice(0, 10);
  const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-֑ͯ-ׇ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  let i = 0, right = 0, answered = false;
  function draw(){
    const c = items[i];
    app.innerHTML = `${topbar('כתיבה', (i + 1) + '/' + items.length)}
      <div class="bar"><i style="width:${i / items.length * 100}%"></i></div>
      <div class="panel stack"><span class="eyebrow">כתוב את המילה שמתאימה</span><p class="q" dir="auto">${esc(c.d)}</p></div>
      <form id="wf" class="stack"><input type="text" id="ans" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="התשובה שלך" placeholder="התשובה שלך">
      <button class="btn primary wide" type="submit" id="chk">בדוק</button></form><div id="after"></div>`;
    answered = false; setTimeout(() => { const inp = document.getElementById('ans'); if (inp) inp.focus(); }, 50);
  }
  function go(){ i++; if (i >= items.length) return resultView(s, 'כתיבה', `${right}/${items.length}`, 'תשובות נכונות', () => modeWrite(s)); draw(); }
  draw();
  app.onsubmit = ev => {
    ev.preventDefault();
    if (answered) return go();
    const inp = document.getElementById('ans'), c = items[i], v = inp.value; if (!v.trim()) return;
    answered = true; const res = checkAns(v, c.t), ok = res !== 'no';
    if (ok) { right++; if (res === 'ok') s.known[c.id] = true; saveSoon(s); }
    srsMark(s, c.id, res === 'ok'); award(ok);
    inp.readOnly = true; inp.style.borderColor = res === 'ok' ? 'var(--ok)' : res === 'almost' ? 'var(--warn,#c98a00)' : 'var(--bad)';
    document.getElementById('chk').hidden = true;
    document.getElementById('after').innerHTML = `<div class="stack">${answerNote(res, v, c.t)}
      <button class="btn primary wide" type="button" data-w="next">${i + 1 < items.length ? 'הבא' : 'לתוצאה'}</button></div>`;
  };
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const w = e.target.closest('[data-w]'); if (!w) return;
    if (w.dataset.w === 'mine') { right++; s.known[items[i].id] = true; saveSoon(s); w.remove(); return; }
    if (w.dataset.w === 'next') go();
  };
}

/* lesson: an explanation written from the pages; made on demand for sets that don't have one */
function materialText(s){
  const parts = [];
  s.cards.forEach(c => parts.push(c.t + ' — ' + c.d));
  s.mcq.forEach(m => parts.push('שאלה: ' + m.q + ' | תשובה: ' + m.o[m.a]));
  return parts.join('\n').slice(0, 12000);
}
/* ---------------- getting ready ahead of time ---------------- */
// Slow things (the short lesson, the next story, the voice of the next word) are prepared in the background
// while the student is busy with something else, so they open at once when asked for.
const jobs = new Map();
function job(key, fn){ if (!jobs.has(key)) jobs.set(key, fn().finally(() => jobs.delete(key))); return jobs.get(key); }
function lessonJob(s){
  return job(s.id + ':lesson', async () => {
    const data = await callApi({ mode: 'lesson', title: s.title, material: materialText(s) });
    const p = normalize(data && data.result);
    if (!p.lesson.length) throw { code: 'bad_json' };
    s.lesson = p.lesson;
    const tk = new Set(s.topics.map(t => t.name)); p.topics.forEach(t => { if (!tk.has(t.name)) s.topics.push(t); });
    if (sets.includes(s)) saveSet(s);
  });
}
const STORY_LEN = [[0, 'לפי הכיתה'], [5, 'קצר · 5 שורות'], [10, 'בינוני · 10 שורות'], [20, 'ארוך · 20 שורות']];
const storyDefaults = s => ({ genre: '', level: s.level || 'כיתה ז׳', lang: s.learn || 'he', idea: '' });
const sameStory = (a, b) => !!(a && b && a.genre === b.genre && a.level === b.level && a.lang === b.lang && !a.idea && !b.idea && !a.lines && !b.lines);
async function fetchStory(s, o, signal){
  const words = s.cards.map(c => c.t).filter(t => !isRtl(t)).slice(0, 30).join(', ');
  const data = await callApi({ mode: 'story', lang: o.lang, level: o.level, genre: o.genre, idea: o.idea, lines: o.lines || 0, words, avoid: [...s.reading.map(r => r.title), s.nextStory && s.nextStory.r.title].filter(Boolean) }, signal);
  const r = normalize(data && data.result).reading[0];
  if (!r) throw { code: 'bad_json' };
  r.lang = r.lang || o.lang; r.genre = o.genre; r.id = 'r' + rid();
  return { r, model: data && data.model, nikud: data && data.nikud };
}
function storyJob(s){
  return job(s.id + ':story', async () => { const o = storyDefaults(s); const got = await fetchStory(s, o); s.nextStory = { ...got, o }; if (sets.includes(s)) saveSet(s); });
}
// the prepared story becomes a real one
function useNextStory(s){
  const n = s.nextStory; if (!n) return null;
  delete s.nextStory; s.reading.push(n.r); if (s.reading.length > 40) s.reading.shift();
  saveSet(s); if (n.nikud === false) nikudNote({ nikud: false }); verifySet(s, n.model);
  prepareAhead(s, 6000);
  return n.r;
}
const wantsStories = s => s.reading.length > 0 || learnCode(s) !== 'he';
let aheadT = null;
function prepareAhead(s, delay = 2500){
  clearTimeout(aheadT);
  aheadT = setTimeout(async () => {
    if (!s || !sets.includes(s) || navigator.onLine === false) return;
    for (const r of s.reading) { try { await glossJob(s, r); } catch(e){} }
    try { if (sentencesOf(s).length >= 3) await sentJob(s); } catch(e){}
    try { if (!s.lesson.length && s.cards.length + s.mcq.length) await lessonJob(s); } catch(e){}
    try { if (!s.nextStory && wantsStories(s)) await storyJob(s); } catch(e){}
    try { if (s.nextStory) await glossJob(s, s.nextStory.r); } catch(e){}
  }, delay);
}
// every word of a foreign-language story gets its meaning in one request, before anyone taps it
const wordKey = w => String(w).toLowerCase().replace(/^[’'"“”]+|[’'"“”.,!?;:]+$/g, '');
const isForeign = r => (r.lang || '').slice(0, 2) !== 'he' && !/[֐-׿]/.test(String(r.text).slice(0, 200));
function glossJob(s, r){
  if (!r || r.gloss || !isForeign(r)) return Promise.resolve();
  return job(s.id + ':gloss:' + r.id, async () => {
    const d = await callApi({ mode: 'gloss', text: String(r.text).slice(0, 4000), lang: (r.lang || s.termLang || 'en').slice(0, 2) });
    const w = d && d.result && d.result.w;
    if (!w || typeof w !== 'object') throw { code: 'bad_json' };
    s.wordTr = s.wordTr || {};
    Object.keys(w).forEach(k => { const key = wordKey(k), tr = String(w[k] || '').slice(0, 80); if (key && tr && !s.wordTr[key]) s.wordTr[key] = { tr }; });
    r.gloss = true; if (sets.includes(s)) saveSet(s);
  });
}
let ttsUsed = false;
function prefetchSay(text, lang, force){ if ((ttsUsed || force) && text) ttsBlob(chunksOf(text)[0], guessLang(text, lang)).catch(() => {}); }

async function makeLesson(s){
  leave(); curView = 'lesson-gen'; tint(s.color);
  app.innerHTML = `${topbar('שיעור קצר')}<div class="panel working">
    ${mascot('think', mascotKind(s))}
    <h2>כותב שיעור על החומר</h2><p class="muted">עוד כמה שניות.</p></div>${gameZone()}`;
  cleanup = startGames();
  app.onclick = e => { if (e.target.closest('[data-a="quit"]')) viewSet(s); };
  try { await lessonJob(s); if (curView === 'lesson-gen') modeLesson(s); }
  catch(e) {
    if (curView !== 'lesson-gen') return;
    if (e && e.code === 'need_code') return viewNeedCode(() => makeLesson(s));
    viewSet(s); toast(errText(e));
  }
}
function modeLesson(s){
  if (!s.lesson.length) return makeLesson(s);
  leave(); curView = 'practice'; tint(s.color);
  app.innerHTML = `${topbar('שיעור קצר')}
    <h2 dir="auto" style="color:var(--k)">${esc(s.title)}</h2>
    <div class="lesson">${s.lesson.map((x, i) => `<section data-c="${i % 6}"><h3 dir="auto">${esc(x.h)}</h3>${x.b.split(/\n+/).filter(Boolean).map(p => `<p dir="auto">${esc(p)}</p>`).join('')}</section>`).join('')}</div>
    <div class="row"><button class="btn colored grow" data-c="1" data-a="videos">${I.play} סרטונים על הנושא</button><button class="btn grow" data-a="quit2">לתרגול</button></div>`;
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]') || e.target.closest('[data-a="quit2"]')) return viewSet(s);
    if (e.target.closest('[data-a="videos"]')) return modeVideos(s);
  };
}
function modeReadPick(s){
  if (!s.reading.length && s.nextStory) return modeRead(s, useNextStory(s));
  if (!s.reading.length) return modeStoryNew(s);
  if (s.reading.length === 1) return modeRead(s, s.reading[0]);
  leave(); curView = 'practice'; tint(s.color);
  app.innerHTML = `${topbar('קטעי קריאה')}<button class="btn primary wide" data-a="newstory">📖 סיפור חדש</button>
    <div class="stack">${s.reading.map((r, i) => `<button class="vid" data-c="${i % 6}" data-r="${i}"><span class="play">${I.book}</span><span class="grow"><strong dir="auto">${esc(r.title || 'קטע ' + (i + 1))}</strong><span class="small muted">${r.q.length} שאלות${r.genre ? ' · ' + esc((GENRES.find(g => g[0] === r.genre) || ['', ''])[1]) : ''}</span></span></button>`).reverse().join('')}</div>`;
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    if (e.target.closest('[data-a="newstory"]')) return modeStoryNew(s);
    const b = e.target.closest('[data-r]'); if (b) modeRead(s, s.reading[+b.dataset.r]);
  };
}
const GENRES = [['', '🎲 הפתע אותי'], ['adventure', '🗺️ הרפתקה'], ['funny', '😂 מצחיק'], ['animals', '🐾 חיות'], ['sport', '⚽ ספורט'], ['science', '🔬 מדע וטבע'], ['mystery', '🕵️ מסתורין'], ['daily', '🏠 יום-יום'], ['fantasy', '🐉 פנטזיה']];
const SCRIPT_LANG = { lat: 'en', cyr: 'ru', ara: 'ar', kana: 'ja', han: 'zh', eth: 'am' };
// the language the student is learning; Hebrew only when the set has no foreign language at all
function learnCode(s){
  if (s.learn) return s.learn;
  const code = [...s.reading.map(r => r.lang), s.termLang, s.defLang].map(x => String(x || '').slice(0, 2).toLowerCase()).find(x => x && x !== 'he' && LANGS.some(l => l[0] === x));
  if (code) return code;
  const txt = s.cards.map(c => c.t + ' ' + c.d).join(' ').replace(/\p{Script=Hebrew}/gu, '');
  for (const k of ['cyr', 'ara', 'kana', 'han', 'eth', 'lat']) if ((txt.match(new RegExp(SCRIPTS[k].source, 'gu')) || []).length >= 6) return SCRIPT_LANG[k];
  return 'he';
}
function modeStoryNew(s){
  leave(); curView = 'practice'; tint(s.color);
  let genre = '', lines = 0;
  const lang = 'he', level = s.level || 'כיתה ז׳'; // Hebrew unless the student picks another language
  app.innerHTML = `${topbar('סיפור חדש')}
    <section class="panel stack">
      <span class="small muted">איזה סיפור?</span>
      <div class="chips wrap" role="group" aria-label="סוג הסיפור">${GENRES.map(g => `<button type="button" class="chip" data-g="${g[0]}" aria-pressed="${g[0] === genre}">${g[1]}</button>`).join('')}</div>
      <div class="pickrow two">
        <label for="slvl"><span class="small muted">רמה</span><select id="slvl">${LEVELS.map(x => `<option ${x === level ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label for="slng"><span class="small muted">שפה</span><select id="slng">${LANGS.map(([v, n]) => `<option value="${v}" ${v === lang ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <span class="small muted">אורך</span>
      <div class="chips wrap" role="group" aria-label="אורך הסיפור">${STORY_LEN.map(([v, n]) => `<button type="button" class="chip" data-len="${v}" aria-pressed="${v === lines}">${n}</button>`).join('')}</div>
      <label class="stack" for="sidea" style="gap:6px"><span class="small muted">הערות ובקשות (לא חובה)</span><textarea id="sidea" maxlength="300" rows="2" placeholder="למשל: על ילד שמוצא חתול בגשם, עם הרבה דיאלוג, רק 3 שאלות" dir="auto"></textarea></label>
      <button class="btn primary wide" type="button" data-a="mkstory">📖 צור סיפור</button>
      ${s.reading.length ? `<button class="btn wide" type="button" data-a="list">לסיפורים הקודמים (${s.reading.length})</button>` : ''}
    </section>`;
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    if (e.target.closest('[data-a="list"]')) return s.reading.length === 1 ? modeRead(s, s.reading[0]) : modeReadPick(s);
    const g = e.target.closest('[data-g]');
    if (g) { genre = g.dataset.g; app.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', String(b === g))); return; }
    const ln = e.target.closest('[data-len]');
    if (ln) { lines = Number(ln.dataset.len); app.querySelectorAll('[data-len]').forEach(b => b.setAttribute('aria-pressed', String(b === ln))); return; }
    if (e.target.closest('[data-a="mkstory"]')) {
      const lv = document.getElementById('slvl').value, lg = document.getElementById('slng').value;
      s.level = lv; if (lg !== 'he') s.learn = lg; saveSoon(s);
      makeStory(s, { genre, level: lv, lang: lg, lines, idea: document.getElementById('sidea').value.trim() });
    }
  };
}
// the server leaves a text without nikud rather than with nikud it could not get from the vocalizer
const nikudNote = d => { if (d && d.nikud === false) setTimeout(() => toast('הניקוד לא היה זמין הפעם, אז הטקסט בלי ניקוד. נסה סיפור חדש בעוד רגע.'), 400); };
async function makeStory(s, o){
  leave(); curView = 'story-gen'; tint(s.color);
  app.innerHTML = `${topbar('סיפור חדש')}<div class="panel working">
    ${mascot('think', mascotKind(s))}
    <h2>כותב לך סיפור</h2><p class="muted">${esc((GENRES.find(g => g[0] === o.genre) || GENRES[0])[1])} · ${esc(o.level)}</p></div>${gameZone()}`;
  cleanup = startGames();
  const ctl = new AbortController();
  app.onclick = e => { if (e.target.closest('[data-a="quit"]')) { ctl.abort(); modeStoryNew(s); } };
  try {
    // the story prepared in the background fits this choice: use it (or wait for it if it is still being written)
    if (!(s.nextStory && sameStory(s.nextStory.o, o)) && jobs.has(s.id + ':story') && sameStory(storyDefaults(s), o)) { try { await jobs.get(s.id + ':story'); } catch(e){} }
    if (curView !== 'story-gen') return;
    if (s.nextStory && sameStory(s.nextStory.o, o)) { const r = useNextStory(s); return modeRead(s, r); }
    const got = await fetchStory(s, o, ctl.signal), r = got.r;
    s.reading.push(r); if (s.reading.length > 40) s.reading.shift();
    saveSet(s); if (curView === 'story-gen') modeRead(s, r); nikudNote(got); verifySet(s, got.model);
  } catch(e) {
    if (e && e.name === 'AbortError') return;
    if (e && e.code === 'need_code') return viewNeedCode(() => makeStory(s, o));
    modeStoryNew(s); toast(errText(e));
  }
}
// "Question? (תרגום)" → question on one line, Hebrew translation under it
function bi(t){
  const m = String(t).match(/^([\s\S]*?)\s*\(([^()]*[\u0590-\u05FF][^()]*)\)\s*\.?$/);
  if (!m || !m[1].trim() || isRtl(m[1])) return `<span dir="auto">${esc(t)}</span>`;
  return `<span dir="auto">${esc(m[1])}</span><span class="tr" dir="rtl">${esc(m[2])}</span>`;
}
// every word of a foreign-language passage can be tapped for its meaning
function tapWords(p){
  return esc(p).replace(/(\p{L}[\p{L}\p{M}'’]*)/gu, w => /[\u0590-\u05FF]/.test(w) ? w : `<span class="tw" role="button" tabindex="0">${w}</span>`);
}
async function wordSheet(s, r, el){
  const word = el.textContent.replace(/[’']+$/, ''), key = word.toLowerCase(), para = el.closest('p'), lang = (r.lang || s.termLang || 'en').slice(0, 2);
  app.querySelectorAll('.tw.on').forEach(x => x.classList.remove('on')); el.classList.add('on');
  let sh = document.getElementById('wsheet');
  if (!sh) { sh = document.createElement('div'); sh.id = 'wsheet'; sh.className = 'wsheet'; app.appendChild(sh); }
  const draw = tr => { sh.innerHTML = `<strong dir="auto" class="ww">${esc(word)}</strong><p class="wtr" dir="auto">${tr ? esc(tr) : '<span class="muted">מתרגם…</span>'}</p>`; };
  s.wordTr = s.wordTr || {};
  const k2 = wordKey(word), find = () => s.wordTr[key] || s.wordTr[k2];
  let hit = find();
  draw(hit && hit.tr); sh.hidden = false;
  sh.onclick = () => { sh.hidden = true; el.classList.remove('on'); };
  if (hit) return;
  const pending = jobs.get(s.id + ':gloss:' + r.id);
  if (pending) { try { await pending; } catch(e){} hit = find(); if (hit) { if (!sh.hidden && el.classList.contains('on')) draw(hit.tr); return; } }
  try {
    const sentence = (para ? para.textContent : '').replace(/([.!?])\s+/g, '$1\u0001').split('\u0001').find(x => x.includes(word)) || (para ? para.textContent.slice(0, 300) : '');
    const d = await callApi({ mode: 'word', word, sentence, lang });
    const res = d && d.result || {};
    if (!res.tr) throw 0;
    s.wordTr[key] = { tr: String(res.tr).slice(0, 80), base: String(res.base || '').slice(0, 60) }; saveSoon(s);
    if (!sh.hidden && el.classList.contains('on')) draw(s.wordTr[key].tr);
  } catch(e) { if (!sh.hidden) sh.querySelector('.wtr').textContent = 'לא הצלחתי לתרגם עכשיו'; }
}
function modeRead(s, r){
  leave(); curView = 'practice'; tint(s.color);
  let right = 0, done = 0;
  const foreign = isForeign(r);
  if (foreign && !r.gloss) glossJob(s, r).catch(() => {});
  app.innerHTML = `${topbar('קטע קריאה', r.q.length ? '0/' + r.q.length : '')}
    <article class="panel stack reading" lang="${esc(r.lang || '')}">
      <div class="row between" style="align-items:flex-start"><h2 class="grow" dir="auto">${esc(r.title)}</h2>${sayBtn(r.text, r.lang)}</div>
      ${r.instr ? `<p class="explain bi">${bi(r.instr)}</p>` : ''}
      ${foreign ? '<p class="small muted">💡 לא מבין מילה? לחץ עליה</p>' : ''}
      ${r.text.split(/\n+/).filter(Boolean).map((p, pi) => `<p dir="auto" data-pi="${pi}">${foreign ? tapWords(p) : esc(p)}</p>`).join('')}
    </article>
    ${r.q.length ? `<h3>שאלות הבנה</h3>` : ''}
    <div class="stack">${r.q.map((m, i) => `<div class="panel stack" data-qi="${i}"><p class="q bi">${m.open ? '<span class="qtag">✍️ שאלה פתוחה</span> ' : ''}${bi(m.q)}</p>
      ${m.open ? `<textarea class="openans" rows="2" maxlength="400" dir="auto" placeholder="כתוב את התשובה שלך"></textarea><button class="btn primary" type="button" data-chk="${i}">בדוק</button>`
        : `<div class="opts${allPics(m.o) ? ' pics' : ''}">${m.o.map((o, j) => `<button class="opt" data-c="${OPT_C[j % 5]}" data-o="${j}"><span class="k">${'אבגדהו'[j]}</span>${optSpan(o)}</button>`).join('')}</div>`}
      <div class="after"></div></div>`).join('')}</div>
    <div id="rres"></div>
    <div class="row"><button class="btn colored grow" data-c="5" data-a="newstory">📖 סיפור חדש</button>${s.reading.length > 1 ? `<button class="btn grow" data-a="allst">כל הסיפורים (${s.reading.length})</button>` : ''}</div>`;
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    const tw = e.target.closest('.tw'); if (tw) return wordSheet(s, r, tw);
    const open = document.getElementById('wsheet'); if (open && !open.hidden && !e.target.closest('#wsheet')) { open.hidden = true; app.querySelectorAll('.tw.on').forEach(x => x.classList.remove('on')); }
    if (e.target.closest('[data-a="newstory"]')) return modeStoryNew(s);
    if (e.target.closest('[data-a="allst"]')) return modeReadPick(s);
    if (e.target.closest('[data-r2]')) return modeRead(s, r);
    if (e.target.closest('[data-back]')) return viewSet(s);
    const finishQ = ok => {
      if (ok) right++; done++;
      document.getElementById('cnt').textContent = done + '/' + r.q.length;
      if (done === r.q.length) document.getElementById('rres').innerHTML = `<div class="panel result"><div class="score">${right}/${r.q.length}</div><p>תשובות נכונות</p><div class="row center"><button class="btn primary" data-r2="1">שוב</button><button class="btn" data-back="1">חזרה לסט</button></div></div>`;
    };
    const self = e.target.closest('[data-self]');
    if (self) { const box = self.closest('[data-qi]'); if (!box || box.dataset.done) return; box.dataset.done = '1'; box.querySelectorAll('[data-self]').forEach(b => b.disabled = true); return finishQ(self.dataset.self === '1'); }
    const chk = e.target.closest('[data-chk]');
    if (chk) {
      const box = chk.closest('[data-qi]'); if (!box || box.dataset.done || chk.disabled) return;
      const m = r.q[+box.dataset.qi], ta = box.querySelector('.openans'), mine = ta.value.trim();
      if (!mine) { ta.focus(); return toast('כתוב קודם תשובה'); }
      chk.disabled = true; chk.textContent = 'בודק…'; ta.readOnly = true;
      const after = box.querySelector('.after');
      const model = `<p class="explain" dir="auto"><strong>תשובה לדוגמה:</strong> ${esc(m.ans)}</p>${m.x ? `<p class="small muted" dir="auto">${esc(m.x)}</p>` : ''}`;
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
      callApi({ mode: 'grade', text: r.text, lang: r.lang || '', q: m.q, ans: m.ans, mine }, ctl.signal).then(d => {
        const g = (d && d.result) || {}; if (typeof g.ok !== 'boolean') throw 0;
        if (box.dataset.done) return; box.dataset.done = '1'; chk.remove();
        ta.classList.add(g.ok ? 'right' : 'wrong');
        after.innerHTML = `<p class="note ${g.ok ? 'good' : 'bad'}" dir="auto">${g.ok ? '✅ נכון!' : '❌ לא מדויק.'} ${esc(String(g.note || '').slice(0, 300))}</p>${model}`;
        finishQ(g.ok);
      }).catch(() => {
        // no checker right now: show the model answer and let the student decide
        if (box.dataset.done) return; chk.remove();
        after.innerHTML = `${model}<p class="small muted">התשובה שלך דומה לזו?</p><div class="row"><button class="btn grow" type="button" data-self="1">✅ כן, צדקתי</button><button class="btn grow" type="button" data-self="0">❌ לא</button></div>`;
      }).finally(() => clearTimeout(t));
      return;
    }
    const o = e.target.closest('[data-o]'); if (!o) return;
    const box = o.closest('[data-qi]'); if (!box || box.dataset.done) return;
    box.dataset.done = '1';
    const m = r.q[+box.dataset.qi], pick = +o.dataset.o;
    box.querySelectorAll('.opt').forEach((b, j) => { if (j === m.a) b.classList.add('right'); else if (j === pick) b.classList.add('wrong'); b.disabled = true; });
    if (m.x) box.querySelector('.after').innerHTML = `<p class="explain" dir="auto">${esc(m.x)}</p>`;
    finishQ(pick === m.a);
  };
}

function modeVideos(s){
  leave(); curView = 'practice'; tint(s.color);
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  const topics = s.topics.length ? s.topics : [{ name: s.title, q: s.title + ' הסבר' }];
  app.innerHTML = `${topbar('סרטונים')}
    <p class="muted">לכל נושא בסט יש חיפוש מוכן ביוטיוב. הסרטונים נפתחים ביוטיוב.</p>
    <div class="stack">${topics.map((t, i) => `<a class="vid" data-c="${i % 6}" href="${yt(t.q)}" target="_blank" rel="noopener"><span class="play">${I.play}</span><span class="grow"><strong dir="auto">${esc(t.name)}</strong><span class="small muted" dir="auto">${esc(t.q)}</span></span></a>`).join('')}</div>
    ${!s.topics.length && (s.cards.length || s.mcq.length) ? '<button class="btn wide" data-a="mk">מצא נושאים מדויקים מתוך החומר</button>' : ''}`;
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewSet(s);
    if (e.target.closest('[data-a="mk"]')) { s.lesson = []; return makeLesson(s); }
  };
}

/* ---------------- example ---------------- */
function exampleSet(){
  const s = fixSet({ title: 'דוגמה: חיות באנגלית', termLang: 'en', defLang: 'he', example: true, color: 2 });
  mergeInto(s, {
    cards: [['dog','כלב'],['cat','חתול'],['horse','סוס'],['rabbit','ארנב'],['turtle','צב'],['eagle','נשר'],['whale','לווייתן'],['monkey','קוף'],['lion','אריה'],['sheep','כבשה']].map(([t, d]) => ({ t, d })),
    mcq: [
      { q: 'What is the plural of "sheep"?', o: ['sheep','sheeps','sheepes','shoop'], a: 0, x: 'המילה sheep נשארת אותו דבר ברבים.' },
      { q: 'Which animal can fly?', o: ['whale','turtle','eagle','horse'], a: 2, x: 'eagle הוא נשר, והוא עוף.' },
      { q: 'A baby cat is called a…', o: ['puppy','kitten','calf','cub'], a: 1, x: 'kitten הוא גור חתולים.' },
      { q: 'Which word has 6 letters?', o: ['lion','horse','monkey','dog'], a: 2, x: 'monkey: m-o-n-k-e-y, שש אותיות.' }
    ],
    topics: [{ name: 'חיות באנגלית לילדים', q: 'animals in English for kids' }, { name: 'רבים חריגים באנגלית', q: 'irregular plurals english sheep mice' }],
    lesson: [
      { h: 'שמות של חיות', b: 'באנגלית לכל חיה יש מילה משלה: dog הוא כלב, cat הוא חתול, horse הוא סוס.\nכדאי לומר את המילה בקול כשמתרגלים, כך קל יותר לזכור איך היא נשמעת.' },
      { h: 'רבים רגילים וחריגים', b: 'ברוב המילים מוסיפים s ברבים: dog → dogs, cat → cats.\nיש מילים חריגות: sheep נשאר sheep, ו-mouse הופך ל-mice.' }
    ]
  });
  return s;
}

/* ---------------- one on one between two phones ---------------- */
// Both phones get the same questions; each one answers at its own pace with a timer,
// and every second they read each other's score from /api/room.
const VS_SEC = 20, VS_N = 10;
async function roomApi(payload){
  let r;
  try { r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }); }
  catch(e) { const err = new Error('net'); err.code = navigator.onLine === false ? 'offline' : 'no_server'; throw err; }
  let d = null; try { d = await r.json(); } catch(e){}
  if (!r.ok) { const err = new Error('room'); err.code = (d && d.code) || (r.status === 404 ? 'no_server' : 'server'); throw err; }
  return d;
}
const VS_ERR = {
  no_db: 'המשחק מול חבר עוד לא הופעל בשרת (חסר מסד נתונים ב-Vercel).',
  not_found: 'המשחק עם הקוד הזה כבר נגמר או שהקוד לא נכון. בקש מהחבר קוד חדש, או צור משחק משלך למטה.',
  full: 'במשחק הזה כבר יש שני שחקנים.',
  few_questions: 'צריך לפחות 4 שאלות בסט כדי לשחק.'
};
const vsErr = e => VS_ERR[e && e.code] || errText(e);
function vsQuestions(s){
  return shuffle(mcqPool(s)).slice(0, VS_N).map(m => {
    const o = shuffle(m.o.map((t, i) => ({ t, ok: i === m.a })));
    return { q: m.q, o: o.map(x => x.t), a: o.findIndex(x => x.ok), x: m.x || '' };
  });
}
function vsPoll(g, onData, ms){
  let stop = false, t, fails = 0;
  const tick = async () => {
    if (stop) return;
    try { const d = await roomApi({ action: 'poll', code: g.code }); fails = 0; g.offset = d.now - Date.now(); if (!stop) onData(d); }
    catch(e) {
      if (stop) return;
      if (e.code === 'not_found') { stop = true; vsHome(g.set && !g.set.temp ? { set: g.set } : {}); return toast('המשחק הזה כבר נגמר. אפשר ליצור משחק חדש כאן.'); }
      if (++fails === 4) toast('החיבור חלש, ממשיך לנסות…');
    }
    if (!stop) t = setTimeout(tick, ms);
  };
  tick();
  return () => { stop = true; clearTimeout(t); };
}
const vsOther = (g, d) => (d && d[g.role === 'h' ? 'g' : 'h']) || null;

function vsHome(opt){
  opt = opt || {};
  leave(); curView = 'vs'; tint(opt.set ? opt.set.color : 4);
  const playable = sets.filter(s => mcqPool(s).length >= 4);
  app.innerHTML = `${topbar('⚔️ אחד על אחד')}
    <p class="muted">משחק מול חבר, כל אחד בטלפון שלו. שניכם מקבלים את אותן ${VS_N} שאלות, ומי שעונה נכון ומהר יותר מנצח.</p>
    <label class="stack panel" for="vsname" style="gap:6px"><span class="small muted">השם שלך במשחק</span>
      <input type="text" id="vsname" maxlength="20" value="${esc(lget('lomdim_name') || '')}" placeholder="למשל: נועה" dir="auto"></label>
    <section class="panel stack">
      <h3>הצטרפות למשחק של חבר</h3>
      <div class="row"><input type="text" id="vscode" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="קוד בן 4 ספרות" value="${esc(opt.code || '')}" class="grow vsin" aria-label="קוד המשחק">
      <button class="btn primary" type="button" data-a="join">הצטרף</button></div>
    </section>
    <section class="panel stack">
      <h3>משחק על נושא</h3>
      <div class="row"><input type="text" id="vstopic" maxlength="80" placeholder="למשל: חלל, כדורגל, היסטוריה" dir="auto" class="grow" aria-label="נושא המשחק">
      <button class="btn" type="button" data-a="dice" aria-label="נושא אקראי">🎲</button></div>
      <button class="btn colored wide" data-c="4" type="button" data-a="topicgo">צור משחק</button>
      <p class="small muted">לא יודעים על מה? לחצו 🎲 ונבחר נושא בשבילכם.</p>
    </section>
    ${playable.length || opt.set ? `    <section class="panel stack">
      <h3>או משחק על סט שלך</h3>
      ${opt.set ? `<button class="btn colored wide" data-c="${opt.set.color}" data-vs="${esc(opt.set.id)}">צור משחק על: ${esc(opt.set.title)}</button>
        <p class="small muted">או בחר סט אחר:</p>` : ''}
      ${playable.length ? `<div class="stack">${playable.filter(s => s !== opt.set).map(s => `<button class="vid" data-c="${s.color}" data-vs="${esc(s.id)}"><span class="play">⚔️</span><span class="grow"><strong dir="auto">${esc(s.title)}</strong><span class="small muted">${esc(setStats(s))}</span></span></button>`).join('')}</div>`
        : ''}
    </section>` : ''}`;
  const nameOk = () => {
    const n = document.getElementById('vsname').value.trim();
    if (!n) { toast('כתוב קודם את השם שלך'); document.getElementById('vsname').focus(); return null; }
    lset('lomdim_name', n.slice(0, 20)); return n.slice(0, 20);
  };
  app.onclick = async e => {
    if (e.target.closest('[data-a="quit"]')) return opt.set ? viewSet(opt.set) : viewHome();
    const c = e.target.closest('[data-vs]');
    if (c) { const name = nameOk(); if (!name) return; return vsCreate(getSet(c.dataset.vs), name); }
    if (e.target.closest('[data-a="dice"]')) { const el = document.getElementById('vstopic'); let t; do { t = VS_TOPICS[Math.floor(Math.random() * VS_TOPICS.length)]; } while (t === el.value && VS_TOPICS.length > 1); el.value = t; return; }
    if (e.target.closest('[data-a="topicgo"]')) {
      const name = nameOk(); if (!name) return;
      const el = document.getElementById('vstopic'); let t = el.value.trim();
      if (!t) { t = VS_TOPICS[Math.floor(Math.random() * VS_TOPICS.length)]; el.value = t; }
      return vsTopicGame(t, name);
    }
    if (e.target.closest('[data-a="join"]')) {
      const name = nameOk(); if (!name) return;
      const code = document.getElementById('vscode').value.replace(/\D/g, '');
      if (code.length !== 4) return toast('הקוד הוא 4 ספרות');
      return vsJoin(code, name);
    }
  };
}
const VS_TOPICS = ['חלל וכוכבי לכת', 'חיות בטבע', 'גוף האדם', 'מדינות ובירות', 'כדורגל', 'אולימפיאדה וספורט', 'ממציאים והמצאות', 'דינוזאורים', 'אוקיינוסים וים', 'מזג אוויר', 'היסטוריה של ישראל', 'מצרים העתיקה', 'יוון העתיקה', 'מוזיקה וכלי נגינה', 'מחשבים ואינטרנט', 'מכוניות ותחבורה', 'אוכל מרחבי העולם', 'צבעים ואמנות', 'ציפורים', 'חרקים', 'הרים והרי געש', 'נהרות ואגמים', 'מבנים מפורסמים בעולם', 'שפות העולם', 'מתמטיקה מסביב לנו', 'אנרגיה וחשמל', 'צמחים ופרחים', 'מדע בבית', 'חגי ישראל', 'סרטים מצוירים', 'יבשות העולם', 'ירושלים', 'ארץ ישראל: מקומות לטייל', 'כימיה בחיים', 'האדם הראשון על הירח', 'מספרים ושיאים', 'רובוטים', 'בעלי חיים בים', 'ספורט אתגרי', 'ספרים וסופרים מפורסמים'];
async function vsTopicGame(topic, name){
  leave(); curView = 'vs'; tint(4);
  app.innerHTML = `${topbar('⚔️ אחד על אחד')}<div class="panel working">${mascot('think')}<h2>מכין שאלות על</h2><p class="muted" dir="auto">${esc(topic)}</p><p class="small muted">כמה שניות…</p></div>`;
  const ctl = new AbortController(); let gone = false;
  app.onclick = e => { if (e.target.closest('[data-a="quit"]')) { gone = true; ctl.abort(); vsHome(); } };
  try {
    const d = await callApi({ mode: 'trivia', topic }, ctl.signal);
    if (gone || curView !== 'vs') return;
    const r = d && d.result;
    if (r && r.unclear) { vsHome(); const el = document.getElementById('vstopic'); if (el) el.value = topic; return toast('לא הבנתי את הנושא. נסה נושא אחר, או לחץ 🎲'); }
    const s = fixSet({ title: String(r && r.title || topic).slice(0, 40), color: 4 });
    mergeInto(s, normalize({ mcq: (r && Array.isArray(r.mcq) ? r.mcq : []) }));
    if (mcqPool(s).length < 4) throw { code: 'empty' };
    s.temp = true;
    return vsCreate(s, name);
  } catch(e) { if (gone || (e && e.name === 'AbortError')) return; vsHome(); toast(vsErr(e)); }
}
function vsBusy(text){ app.innerHTML = `${topbar('⚔️ אחד על אחד')}<div class="panel working"><h2>${esc(text)}</h2></div>`; app.onclick = e => { if (e.target.closest('[data-a="quit"]')) viewHome(); }; }
async function vsCreate(s, name){
  leave(); curView = 'vs'; tint(s.color); vsBusy('פותח משחק…');
  const questions = vsQuestions(s);
  try {
    const d = await roomApi({ action: 'create', questions, title: s.title, name, sec: VS_SEC });
    if (curView === 'vs') vsLobby({ code: d.code, role: 'h', name, title: s.title, questions, set: s, sec: VS_SEC, offset: d.now - Date.now() });
    return d.code;
  } catch(e) { vsHome(s.temp ? {} : { set: s }); toast(vsErr(e)); }
}
async function vsJoin(code, name){
  leave(); curView = 'vs'; vsBusy('מצטרף למשחק…');
  try {
    const d = await roomApi({ action: 'join', code, name });
    if (curView === 'vs') vsLobby({ code, role: 'g', name, title: d.state.title, questions: d.questions, sec: d.state.sec || VS_SEC, offset: d.now - Date.now() });
  } catch(e) { vsHome({ code }); toast(vsErr(e)); }
}
function vsLobby(g){
  leave(); curView = 'vs'; tint(g.set ? g.set.color : 4);
  const host = g.role === 'h', link = location.origin + '/#vs=' + g.code;
  app.innerHTML = `${topbar('⚔️ אחד על אחד')}
    <div class="panel stack center vslobby">
      <span class="eyebrow" dir="auto">${esc(g.title)} · ${g.questions.length} שאלות</span>
      ${host ? `<p class="muted">הקוד של המשחק:</p><div class="vscode" dir="ltr">${g.code}</div>
        <button class="btn primary wide" data-a="send">שלח לחבר</button>
        <p class="small muted">החבר פותח את הקישור, או נכנס לאפליקציה ← ⚔️ אחד על אחד ← מקליד את הקוד.</p>` : ''}
      <div id="opp" class="vsopp"></div>
      ${host ? '<button class="btn colored wide" data-c="2" data-a="start" disabled>התחל משחק</button>' : ''}
    </div>`;
  const oppEl = document.getElementById('opp'), startBtn = app.querySelector('[data-a="start"]');
  cleanup = vsPoll(g, d => {
    const o = vsOther(g, d);
    if (host) {
      oppEl.innerHTML = o ? `<strong>✅ ${esc(o.name)} הצטרף!</strong>` : '<span class="muted">⏳ מחכה שהחבר יצטרף…</span>';
      startBtn.disabled = !o;
    } else oppEl.innerHTML = `<strong>✅ נכנסת למשחק של ${esc(o ? o.name : 'החבר')}</strong><span class="muted">⏳ מחכה שיתחיל…</span>`;
    if (d.state.st === 'play' && d.state.start) vsPlay(g, d.state.start, o ? o.name : 'החבר');
  }, 1200);
  app.onclick = async e => {
    if (e.target.closest('[data-a="quit"]')) return viewHome();
    if (e.target.closest('[data-a="send"]')) {
      const text = `בוא נשחק אחד על אחד ב"לומדים מהדף": ${g.title}. הקוד: ${g.code}`;
      if (navigator.share) { try { await navigator.share({ title: 'אחד על אחד', text, url: link }); return; } catch(err) { if (err && err.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text + '\n' + link); toast('הקישור הועתק, הדבק אותו לחבר'); } catch(err) { prompt('העתק ושלח לחבר:', link); }
    }
    if (e.target.closest('[data-a="start"]') && !startBtn.disabled) {
      startBtn.disabled = true;
      try { const d = await roomApi({ action: 'start', code: g.code }); vsPlay(g, d.state.start, (oppEl.textContent.match(/✅ (.+) הצטרף/) || [, 'החבר'])[1]); }
      catch(err) { startBtn.disabled = false; toast(vsErr(err)); }
    }
  };
}
function vsPlay(g, start, oppName){
  leave(); curView = 'vs-play'; tint(g.set ? g.set.color : 4);
  const n = g.questions.length, sec = g.sec || VS_SEC;
  const me = { name: g.name, idx: 0, score: 0, right: 0, done: false };
  let opp = { name: oppName, idx: 0, score: 0, done: false, t: Date.now() }, tq = null, locked = false, qStart = 0, ended = false;
  app.innerHTML = `${topbar('⚔️ אחד על אחד')}
    <div class="vsbar">
      <div class="vsp me"><span dir="auto">${esc(me.name)}</span><b id="mys">0</b><div class="dots" id="myd"></div></div>
      <span class="vsx">VS</span>
      <div class="vsp"><span dir="auto" id="opn">${esc(opp.name)}</span><b id="ops">0</b><div class="dots" id="opd"></div></div>
    </div>
    <div id="vsmain"></div>`;
  const main = document.getElementById('vsmain');
  const dots = (k, done) => Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('');
  const drawBar = () => {
    document.getElementById('mys').textContent = me.score; document.getElementById('ops').textContent = opp.score;
    document.getElementById('myd').innerHTML = dots(me.idx); document.getElementById('opd').innerHTML = dots(opp.idx);
    document.getElementById('opn').textContent = opp.name + (opp.done ? ' ✓' : '');
  };
  drawBar();
  const send = () => roomApi({ action: 'me', code: g.code, role: g.role, ...me }).catch(() => {});
  const stopPoll = vsPoll(g, d => {
    const o = vsOther(g, d); if (o) { opp = o; drawBar(); }
    if (me.done && !ended && (opp.done || Date.now() + (g.offset || 0) - (opp.t || 0) > 45000)) finish(!opp.done);
  }, 1000);
  cleanup = () => { stopPoll(); clearTimeout(tq); clearInterval(cd); };
  // countdown to the shared start time
  let cd = setInterval(() => {
    const left = Math.ceil((start - (g.offset || 0) - Date.now()) / 1000);
    if (left > 0) { main.innerHTML = `<div class="panel center vsgo"><p class="muted">מתחילים בעוד</p><div class="score">${left}</div></div>`; return; }
    clearInterval(cd); showQ();
  }, 200);
  function showQ(){
    const q = g.questions[me.idx]; locked = false; qStart = Date.now();
    main.innerHTML = `<div class="tbar"><i style="--d:${sec}s"></i></div>
      <div class="panel stack"><span class="eyebrow">שאלה ${me.idx + 1} מתוך ${n}</span><p class="q bi">${bi(q.q)}</p></div>
      <div class="opts${allPics(q.o) ? ' pics' : ''}">${q.o.map((o, j) => `<button class="opt" data-c="${OPT_C[j % 5]}" data-o="${j}"><span class="k">${'אבגדהו'[j]}</span>${optSpan(o)}</button>`).join('')}</div>
      <div id="vsfb"></div>`;
    tq = setTimeout(() => answer(-1), sec * 1000);
  }
  function answer(pick){
    if (locked) return; locked = true; clearTimeout(tq);
    const q = g.questions[me.idx], ok = pick === q.a, ms = Date.now() - qStart;
    const gain = ok ? 100 + Math.round(100 * Math.max(0, sec * 1000 - ms) / (sec * 1000)) : 0;
    me.score += gain; if (ok) me.right++; me.idx++; me.done = me.idx >= n;
    award(ok); send(); drawBar();
    main.querySelectorAll('.opt').forEach((b, j) => { if (j === q.a) b.classList.add('right'); else if (j === pick) b.classList.add('wrong'); b.disabled = true; });
    const tb = main.querySelector('.tbar i'); if (tb) tb.style.animationPlayState = 'paused';
    document.getElementById('vsfb').innerHTML = `<p class="explain" dir="auto">${ok ? '✅ +' + gain : pick < 0 ? '⏰ נגמר הזמן' : '❌ לא נכון'}${!ok && q.x ? ' · ' + esc(q.x) : ''}</p>`;
    setTimeout(() => {
      if (curView !== 'vs-play') return;
      if (!me.done) return showQ();
      main.innerHTML = `<div class="panel center vsgo"><h2>סיימת! 🎉</h2><p class="muted" dir="auto">מחכה ש-${esc(opp.name)} יסיים…</p></div>`;
      if (opp.done) finish(false);
    }, ok ? 900 : 1600);
  }
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) { if (confirm('לצאת מהמשחק?')) viewHome(); return; }
    const o = e.target.closest('[data-o]'); if (o && !locked) answer(+o.dataset.o);
  };
  function finish(left){ if (ended) return; ended = true; vsResult(g, me, opp, left); }
}
function vsResult(g, me, opp, left){
  leave(); curView = 'vs-end';
  const win = me.score > opp.score, tie = me.score === opp.score;
  if (win) bump({ wins: 1 });
  app.innerHTML = `${topbar('⚔️ אחד על אחד')}
    <div class="panel result">
      <div class="score">${win ? '🏆' : tie ? '🤝' : '💪'}</div>
      <h2 dir="auto">${win ? 'ניצחת!' : tie ? 'תיקו!' : esc(opp.name) + ' ניצח הפעם'}</h2>
      ${left ? `<p class="small muted" dir="auto">${esc(opp.name)} יצא מהמשחק באמצע.</p>` : ''}
      <div class="vsfinal">
        <div><span dir="auto">${esc(me.name)}</span><b>${me.score}</b><small>${me.right}/${g.questions.length} נכונות</small></div>
        <div><span dir="auto">${esc(opp.name)}</span><b>${opp.score}</b><small>${opp.right || 0}/${g.questions.length} נכונות</small></div>
      </div>
      <div class="row center">${g.role === 'h' && g.set ? '<button class="btn primary" data-a="again">משחק חוזר</button>' : '<span class="small muted" id="wait">אם ' + esc(opp.name) + ' יפתח משחק חוזר, תיכנס אליו לבד.</span>'}
        <button class="btn" data-a="home">יציאה</button></div>
    </div>`;
  if (g.role === 'g') cleanup = vsPoll(g, d => { if (d.state.next) vsJoin(d.state.next, g.name); }, 1500);
  app.onclick = async e => {
    if (e.target.closest('[data-a="quit"]') || e.target.closest('[data-a="home"]')) return viewHome();
    if (e.target.closest('[data-a="again"]')) {
      const old = g.code, next = await vsCreate(g.set, g.name);
      if (next) roomApi({ action: 'next', code: old, next }).catch(() => {});
    }
  };
}

async function openShortLink(code){
  leave(); curView = 'import'; app.innerHTML = '<div class="panel working"><h2>פותח את הסט ששלחו לך…</h2></div>';
  try {
    const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'get', code }) });
    const d = await r.json(); if (!r.ok || !d.data) throw 0;
    const o = await unpackJson(d.data);
    if (o && o.app === 'lomdim-all') { const n = importAll(o); history.replaceState(null, '', location.pathname); viewHome(); return toast(n ? 'הועברו ' + n + ' סטים 🎉' : 'כל הסטים כבר נמצאים כאן'); }
    return viewImport(setFromSlim(o));
  } catch(e) { history.replaceState(null, '', location.pathname); viewHome(); toast('הקישור הזה כבר לא פעיל. בקש מהחבר לשלוח את הסט שוב.'); }
}
/* ---------------- coach: one goal on the home screen, a path of days to it, and today's tasks ---------------- */
// The goal covers one set or several. Everything is computed on the phone from the goal date and what the sets have,
// so it works offline and costs nothing. Each day's plan is worked out from the days left: a missed day just shows grey.
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY);
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return today(x); };
const COACH_MINS = [5, 10, 15, 20], CKEY = 'lomdim_coach';
const CHEER = ['כל יום קטן מקרב אותך למטרה 💪', 'עוד צעד אחד, ואתה שם!', 'מתאמנים קצת, מצליחים הרבה ⭐', 'הראש שלך כבר מתחמם 🔥', 'רצף זה כוח. ממשיכים!', 'אתה בדרך הנכונה 🚀'];
function coachGet(){ try { const c = JSON.parse(lget(CKEY) || 'null'); return c && /^\d{4}-\d{2}-\d{2}$/.test(c.date || '') ? c : null; } catch(e){ return null; } }
function coachSave(c){ if (c) lset(CKEY, JSON.stringify(c)); else { try { localStorage.removeItem(CKEY); } catch(e){} } }
const coachSets = c => (c && Array.isArray(c.sids) ? c.sids : []).map(getSet).filter(Boolean);
const coachOn = () => { const c = coachGet(); return !!c && dayDiff(today(), c.date) >= 0; };
function coachPhase(c, day){
  const left = dayDiff(day, c.date), total = Math.max(1, dayDiff(c.start, c.date)), passed = total - left;
  if (left < 0) return 'past';
  if (left === 0) return 'goal';
  if (left === 1) return 'final';
  // the last part (at least 2 days) is for testing yourself, the first third for learning, practice in between
  if (left <= Math.max(2, Math.round(total * 0.25))) return 'test';
  return passed < Math.max(1, Math.round(total * 0.3)) ? 'learn' : 'practice';
}
const PHASE = { learn: ['📖', 'לומדים'], practice: ['✏️', 'מתרגלים'], test: ['📝', 'בודקים את עצמנו'], final: ['⭐', 'חזרה אחרונה'], goal: ['🎯', 'היום הגדול'], past: ['✔️', ''] };
// the tasks one set can offer on a day of this phase, best first
function setTasks(s, ph, idx, mins){
  const n = s.cards.length, mp = mcqPool(s).length, any = n + s.mcq.length > 0;
  if (!any) return [];
  const games = [['match', '🧩', 'התאמת זוגות', n >= 3], ['balloon', '🎈', 'הצל את הבלון', balloonWords(s).length >= 3], ['catch', '🧺', 'תפוס את הנכון', mp >= 3], ['sentence', '🧱', 'בנה משפט', sentencesOf(s).length >= 3]].filter(g => g[3]);
  const game = games.length ? games[idx % games.length] : null;
  const T = (mode, icon, name, goal) => ({ mode, icon, name, goal, sid: s.id });
  const per = Math.max(5, Math.round(mins * 0.9));
  let list;
  if (ph === 'goal') list = [T('go', '🔁', 'חזרה קצרה לפני', 6)];
  else if (ph === 'final') list = [T('test', '📝', 'מבחן מסכם', 10), T('go', '🔁', 'חזרה על מה שקשה', per)];
  else if (ph === 'learn') list = [idx === 0 && s.lesson.length ? T('lesson', '📘', 'שיעור קצר', 0) : null, n ? T('flash', '🃏', 'כרטיסיות', per) : T('mcq', '🔤', 'אמריקאיות', per), game && T(game[0], game[1], game[2], per)];
  else if (ph === 'practice') list = [dueIds(s).length ? T('go', '🔁', 'חזרה על מה שקשה לך', per) : null, mp ? T('mcq', '🔤', 'אמריקאיות', per) : null, n && idx % 2 ? T('write', '✍️', 'כתיבה', per) : null, game && T(game[0], game[1], game[2], per)];
  else list = [T('test', '📝', 'מבחן', 10), T('go', '🔁', 'חזרה על מה שקשה', per), game && T(game[0], game[1], game[2], per)];
  list = list.filter(Boolean);
  // a goal the set can actually reach (a small set has fewer cards than minutes)
  const cap = { flash: n, write: n, match: n, balloon: balloonWords(s).length, mcq: mp, catch: mp, sentence: sentencesOf(s).length, go: n + s.mcq.length, test: n + s.mcq.length };
  list.forEach(t => { if (t.goal) t.goal = Math.max(3, Math.min(t.goal, cap[t.mode] || t.goal)); });
  return list;
}
// today's tasks: shared between the goal's sets, a different set leading each day
function coachTasks(c, day){
  const ph = coachPhase(c, day); if (ph === 'past') return [];
  const ss = coachSets(c).filter(s => s.cards.length + s.mcq.length > 0); if (!ss.length) return [];
  const idx = Math.max(0, dayDiff(c.start, day)), many = ph === 'goal' ? 1 : c.mins <= 5 ? 1 : c.mins <= 10 ? 2 : 3;
  const lists = ss.map(s => setTasks(s, ph, idx, c.mins / Math.min(many, ss.length)));
  // different kinds of practice in one day where possible, then any task still missing
  const out = [];
  const fresh = [t => !out.some(o => o.sid === t.sid || o.mode === t.mode), t => !out.some(o => o.mode === t.mode), t => !out.some(o => o.sid === t.sid && o.mode === t.mode)];
  for (const ok of fresh)
    for (let r = 0; out.length < many && r < 6; r++) for (let j = 0; j < ss.length && out.length < many; j++) {
      const t = lists[(idx + j) % ss.length][r]; if (t && !out.includes(t) && ok(t)) out.push(t);
    }
  return out;
}
const coachLog = (c, day) => { c.log = c.log || {}; return c.log[day] || (c.log[day] = { done: [] }); };
const dayDone = (c, day) => { const t = coachTasks(c, day), l = (c.log || {})[day]; return t.length > 0 && !!l && t.every((_, i) => l.done.includes(i)); };
function coachStreak(c){
  let n = 0, d = today();
  if (!dayDone(c, d)) d = addDays(d, -1);
  while (dayDiff(c.start, d) >= 0 && dayDone(c, d)) { n++; d = addDays(d, -1); }
  return n;
}
// a task counts as done when the student answered enough after starting it from the coach (or read for a while)
let coachRun = null;
function coachTick(){
  if (!coachRun) return false;
  const r = coachRun, c = coachGet(); coachRun = null;
  if (!c) return false;
  const gained = (stats().answers || 0) - r.ans0, secs = (Date.now() - r.t0) / 1000;
  const ok = r.goal === 0 ? secs >= 40 : gained >= r.goal || (gained >= 4 && secs >= 120);
  if (!ok) { if (gained > 0 || secs > 20) setTimeout(() => toast(`עוד קצת! ענית על ${gained} מתוך ${r.goal}`), 200); return true; }
  const l = coachLog(c, r.day); if (!l.done.includes(r.i)) l.done.push(r.i);
  coachSave(c);
  setTimeout(() => toast(dayDone(c, r.day) ? '🎉 סיימת את המשימה של היום! 🔥 ' + coachStreak(c) + ' ברצף' : '✅ משימה הושלמה!'), 250);
  return true;
}
function coachStart(i){
  const c = coachGet(); if (!c) return; const t = coachTasks(c, today())[i], s = t && getSet(t.sid); if (!s) return;
  coachRun = { day: today(), i, goal: t.goal, ans0: stats().answers || 0, t0: Date.now() };
  startMode(s, t.mode);
}
// on the home screen: today's task, or an invitation to set a goal
function coachHomeCard(){
  const c = coachGet();
  if (!c || dayDiff(today(), c.date) < 0) return `<button class="coachcard invite" data-a="coach"><span class="cc-ic">🎯</span><span class="cc-tx"><strong>המאמן שלי</strong><span class="small">${c ? 'המטרה הקודמת הסתיימה. מציבים חדשה?' : 'הצב מטרה, ואבנה לך דרך עם משימה קטנה כל יום'}</span></span><span class="cc-pr">›</span></button>`;
  const d = today(), t = coachTasks(c, d), l = (c.log || {})[d] || { done: [] }, done = t.filter((_, i) => l.done.includes(i)).length, left = dayDiff(d, c.date), sk = coachStreak(c);
  const all = t.length && done === t.length;
  return `<button class="coachcard${all ? ' alldone' : ''}" data-a="coach">
    <span class="cc-ic">${all ? '✅' : '🎯'}</span>
    <span class="cc-tx"><strong>${all ? 'סיימת להיום!' : t.length ? 'המשימה של היום' : 'המאמן שלי'}</strong>
      <span class="small" dir="auto">${esc(c.goal)} · ${left === 0 ? 'היום!' : 'עוד ' + left + (left === 1 ? ' יום' : ' ימים')}</span></span>
    <span class="cc-pr">${t.length ? done + '/' + t.length : '›'}${sk ? `<small>🔥 ${sk}</small>` : ''}</span>
  </button>`;
}
let coachAddNew = null, coachAddT = 0; // set ids that existed when "new set for the goal" was pressed
function coachAdopt(s){
  if (!coachAddNew || Date.now() - coachAddT > 15 * 60000) { coachAddNew = null; return; }
  if (coachAddNew.has(s.id)) return;
  coachAddNew = null; const c = coachGet(); if (!c) return;
  if (!c.sids.includes(s.id)) { c.sids.push(s.id); coachSave(c); setTimeout(() => toast('🎯 הסט נוסף למטרה'), 600); }
}
function viewCoachSetup(){
  leave(); curView = 'coach-setup'; tint(2);
  const c = coachGet() || {}, min = addDays(today(), 1);
  let mins = c.mins || 10;
  const chosen = new Set(c.sids || (sets.length === 1 ? [sets[0].id] : []));
  app.innerHTML = `${topbar('🎯 המאמן שלי')}
    <div class="panel stack">
      <div class="row">${mascot('happy')}<p class="grow">אני אבנה לך דרך עד המטרה, ואגיד כל יום מה לעשות. קצר, וכל יום.</p></div>
      <label class="stack" style="gap:6px" for="cgoal"><span class="small muted">מה המטרה?</span>
        <input id="cgoal" type="text" maxlength="60" dir="auto" placeholder="למשל: מבחן באנגלית" value="${esc(c.goal || '')}"></label>
      <label class="stack" style="gap:6px" for="cdate"><span class="small muted">עד מתי?</span>
        <input id="cdate" type="date" min="${min}" value="${esc(c.date && c.date >= min ? c.date : addDays(today(), 7))}"></label>
      <span class="small muted">כמה זמן ביום?</span>
      <div class="chips wrap" role="group" aria-label="דקות ביום">${COACH_MINS.map(m => `<button type="button" class="chip" data-min="${m}" aria-pressed="${m === mins}">${m} דק׳</button>`).join('')}</div>
      <span class="small muted">על מה לומדים? אפשר לסמן כמה</span>
      ${sets.length ? `<div class="chips wrap" role="group" aria-label="סטים">${sets.map(s => `<button type="button" class="chip" data-sid="${esc(s.id)}" aria-pressed="${chosen.has(s.id)}" dir="auto">${esc(s.title)}</button>`).join('')}</div>` : '<p class="small muted">עוד אין לך סטים.</p>'}
      <button class="btn" type="button" data-a="newset">➕ צור סט חדש למטרה</button>
      <label class="stack" style="gap:6px" for="ctime"><span class="small muted">באיזו שעה להזכיר לך?</span>
        <input id="ctime" type="time" value="${esc(c.time || '17:00')}"></label>
      <button class="btn colored wide big" data-c="2" type="button" data-a="build">${c.date ? 'עדכן את הדרך' : 'בנה לי דרך'}</button>
      ${c.date ? '<button class="btn ghost" type="button" data-a="stopcoach">בטל את המטרה</button>' : ''}
    </div>`;
  const read = () => {
    const goal = document.getElementById('cgoal').value.trim(), date = document.getElementById('cdate').value, time = document.getElementById('ctime').value || '17:00';
    if (!goal) { toast('כתוב מה המטרה'); document.getElementById('cgoal').focus(); return null; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < min) { toast('בחר תאריך מחר או אחר כך'); document.getElementById('cdate').focus(); return null; }
    return { goal: goal.slice(0, 60), date, mins, time, sids: [...chosen].filter(getSet), start: c.start && c.start <= today() && c.date ? c.start : today(), log: c.log || {} };
  };
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return coachGet() ? viewCoach() : viewHome();
    const m = e.target.closest('[data-min]');
    if (m) { mins = +m.dataset.min; app.querySelectorAll('[data-min]').forEach(b => b.setAttribute('aria-pressed', String(b === m))); return; }
    const ch = e.target.closest('[data-sid]');
    if (ch) { const id = ch.dataset.sid; chosen.has(id) ? chosen.delete(id) : chosen.add(id); ch.setAttribute('aria-pressed', String(chosen.has(id))); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'stopcoach') { coachSave(null); toast('המטרה בוטלה'); return viewHome(); }
    if (a.dataset.a === 'newset') { const nc = read(); if (!nc) return; coachSave(nc); coachAddNew = new Set(sets.map(s => s.id)); coachAddT = Date.now(); createTarget = null; pages = []; createTab = 'topic'; return viewCreate(); }
    if (a.dataset.a === 'build') {
      const nc = read(); if (!nc) return;
      if (!nc.sids.length) return toast(sets.length ? 'סמן לפחות סט אחד, או צור סט חדש למטרה' : 'צור סט חדש למטרה');
      coachSave(nc); return viewCoach(true);
    }
  };
}
function calLinks(c){
  const ymd = d => d.replace(/-/g, ''), hm = (c.time || '17:00').replace(':', '') + '00';
  const end = (() => { const [h, m] = (c.time || '17:00').split(':').map(Number), t = h * 60 + m + c.mins; return String(Math.floor(t / 60) % 24).padStart(2, '0') + String(t % 60).padStart(2, '0') + '00'; })();
  const first = c.time && new Date() > new Date(today() + 'T' + c.time) ? addDays(today(), 1) : today();
  const title = '🎯 לומדים מהדף: ' + c.goal, url = location.origin + '/';
  const details = `${c.mins} דקות של המשימה היומית. פותחים את האפליקציה ← המשימה של היום.\n${url}`;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jerusalem';
  const g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&details=' + encodeURIComponent(details)
    + '&dates=' + ymd(first) + 'T' + hm + '/' + ymd(first) + 'T' + end + '&ctz=' + encodeURIComponent(tz) + '&recur=' + encodeURIComponent('RRULE:FREQ=DAILY;UNTIL=' + ymd(c.date) + 'T235959Z');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//lomdim//coach//HE', 'BEGIN:VEVENT', 'UID:coach-' + c.start + '@lomdim', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
    'DTSTART:' + ymd(first) + 'T' + hm, 'DTEND:' + ymd(first) + 'T' + end, 'RRULE:FREQ=DAILY;UNTIL=' + ymd(c.date) + 'T235959Z', 'SUMMARY:' + title, 'DESCRIPTION:' + details.replace(/\n/g, '\\n'), 'URL:' + url,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + title, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return { g, ics };
}
function viewCoach(fresh){
  coachTick();
  const c = coachGet();
  if (!c || dayDiff(today(), c.date) < 0) return viewCoachSetup();
  leave(); curView = 'coach'; tint(2);
  const d = today(), left = dayDiff(d, c.date), tasks = coachTasks(c, d), log = (c.log || {})[d] || { done: [] }, sk = coachStreak(c), ss = coachSets(c);
  const allDone = tasks.length && tasks.every((_, i) => log.done.includes(i)), ph = coachPhase(c, d);
  // the path: every day from the start to the goal (long goals: the last week and the next three weeks)
  const total = Math.max(0, dayDiff(c.start, c.date));
  let from = 0, to = total; if (total > 28) { from = Math.max(0, dayDiff(c.start, d) - 7); to = Math.min(total, from + 27); }
  const days = []; for (let i = from; i <= to; i++) days.push(addDays(c.start, i));
  const node = day => {
    const off = dayDiff(d, day), done = dayDone(c, day), p = coachPhase(c, day), cls = off === 0 ? 'now' : off < 0 ? (done ? 'ok' : 'miss') : 'next';
    const lbl = off === 0 ? 'היום' : new Date(day + 'T12:00:00').toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric' });
    return `<li class="pnode ${cls}" style="--x:${[0, 34, 52, 34, 0, -34, -52, -34][dayDiff(c.start, day) % 8]}px"><button type="button" class="dot" data-day="${day}" aria-label="${lbl}">${done ? '✓' : day === c.date ? '🏁' : off >= 0 ? PHASE[p][0] : ''}</button><span class="small">${lbl}</span></li>`;
  };
  app.innerHTML = `${topbar('🎯 ' + c.goal)}
    <div class="panel stack coachhead">
      <div class="row">${mascot(allDone ? 'happy' : '')}
        <div class="grow stack" style="gap:2px"><strong dir="auto">${esc(c.goal)}</strong>
          <span class="small muted">${left === 0 ? 'היום! בהצלחה 🍀' : 'עוד ' + left + (left === 1 ? ' יום' : ' ימים') + ' · ' + new Date(c.date + 'T12:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}</span>
          <span class="small">${sk ? '🔥 ' + sk + (sk === 1 ? ' יום' : ' ימים') + ' ברצף' : esc(CHEER[dayDiff(c.start, d) % CHEER.length])}</span></div></div>
      <div class="chips wrap">${ss.map(s => `<span class="chip" dir="auto">${esc(s.title)}</span>`).join('')}</div>
    </div>
    <div class="panel stack today">
      <div class="row between"><h2>${allDone ? '✅ סיימת להיום!' : 'המשימה של היום'}</h2><span class="small muted">${PHASE[ph][0]} ${PHASE[ph][1]} · ${c.mins} דק׳</span></div>
      ${tasks.map((t, i) => { const ok = log.done.includes(i), s = getSet(t.sid); return `<div class="ctask${ok ? ' ok' : ''}"><span class="emo">${t.icon}</span>
        <span class="grow"><strong>${esc(t.name)}</strong><span class="small muted" dir="auto">${ss.length > 1 && s ? esc(s.title) + ' · ' : ''}${t.goal ? t.goal + ' תשובות' : 'כמה דקות'}</span></span>
        ${ok ? '<span class="tick">✓</span>' : `<button class="btn primary" type="button" data-task="${i}">התחל</button>`}</div>`; }).join('')
        || `<p class="muted">${ss.length ? 'אין משימות היום.' : 'אין עדיין סט במטרה.'}</p><button class="btn" type="button" data-a="setup">➕ הוסף סט למטרה</button>`}
      ${allDone ? `<p class="small muted center">${esc(CHEER[(dayDiff(c.start, d) + 3) % CHEER.length])} מחר ממשיכים.</p>` : ''}
    </div>
    <h2 class="sech">הדרך שלך</h2>
    <ol class="path">${days.map(node).join('')}</ol>
    <div class="panel stack">
      <strong>⏰ תזכורת כל יום ב-${esc(c.time || '17:00')}</strong>
      <span class="small muted">מוסיפים פעם אחת, והיומן של הטלפון יזכיר לך עד ${new Date(c.date + 'T12:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}.</span>
      <div class="row"><a class="btn grow" id="gcal" target="_blank" rel="noopener">📅 יומן גוגל</a><button class="btn grow" type="button" data-a="ics">🍎 יומן אחר / אייפון</button></div>
    </div>
    <button class="btn ghost wide" type="button" data-a="setup">שנה מטרה, תאריך, סטים או זמן</button>`;
  const L = calLinks(c); document.getElementById('gcal').href = L.g;
  const nowNode = app.querySelector('.pnode.now'); if (nowNode && !fresh) setTimeout(() => nowNode.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150);
  if (fresh) toast('הדרך מוכנה! מתחילים במשימה של היום 💪');
  app.onclick = e => {
    if (e.target.closest('[data-a="quit"]')) return viewHome();
    const t = e.target.closest('[data-task]'); if (t) return coachStart(+t.dataset.task);
    const dd = e.target.closest('[data-day]');
    if (dd) {
      const day = dd.dataset.day, off = dayDiff(today(), day), p = coachPhase(c, day), list = coachTasks(c, day).map(x => x.icon + ' ' + x.name).join(' · ');
      if (off === 0) return app.querySelector('.today').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (off < 0) return toast(dayDone(c, day) ? '✓ ביום הזה סיימת את המשימה' : 'ביום הזה לא תרגלת. לא נורא, ממשיכים!');
      return toast(day === c.date ? '🏁 היום הגדול: ' + c.goal : PHASE[p][0] + ' ' + PHASE[p][1] + (list ? ': ' + list : ''));
    }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'setup') return viewCoachSetup();
    if (a.dataset.a === 'ics') { const u = URL.createObjectURL(new Blob([L.ics], { type: 'text/calendar' })), x = document.createElement('a'); x.href = u; x.download = 'tizkoret.ics'; document.body.append(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  };
}

/* ---------------- boot ---------------- */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
(async function boot(){
  const h = location.hash;
  if (/^#k=[a-z0-9]{6}$/.test(h)) return openShortLink(h.slice(3));
  if (/^#vs=\d{4}$/.test(h)) { history.replaceState(null, '', location.pathname); return vsHome({ code: h.slice(4) }); }
  if (h.startsWith('#s=')) {
    try { return viewImport(await decodeSet(h.slice(3))); }
    catch(e) { history.replaceState(null, '', location.pathname); toast('הקישור לסט לא תקין'); }
  }
  viewHome();
})();
window.addEventListener('hashchange', async () => {
  if (/^#k=[a-z0-9]{6}$/.test(location.hash)) return openShortLink(location.hash.slice(3));
  if (/^#vs=\d{4}$/.test(location.hash)) { const c = location.hash.slice(4); history.replaceState(null, '', location.pathname); return vsHome({ code: c }); }
  if (location.hash.startsWith('#s=')) { try { viewImport(await decodeSet(location.hash.slice(3))); } catch(e){ toast('הקישור לסט לא תקין'); } }
});
})();
