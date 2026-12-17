// Automatic check of the whole app in a phone-sized browser.
// Run: BASE=https://lomdim-mehadaf.vercel.app node tests/smoke.mjs
// Paid AI calls are blocked during the test (answered with "busy"), so it costs nothing.
const PWM = await import(process.env.PW || 'playwright'); const chromium = PWM.chromium || PWM.default.chromium;
const BASE = (process.env.BASE || 'http://localhost:8768').replace(/\/$/, '');
const LIVE = !/localhost|127\.0\.0\.1/.test(BASE);

const fails = [], passes = [];
const check = (ok, name, extra) => { (ok ? passes : fails).push(name + (extra ? ' — ' + extra : '')); console.log((ok ? '✅ ' : '❌ ') + name + (extra ? ' — ' + extra : '')); };
async function step(name, fn){ try { await fn(); check(true, name); } catch (e) { const m = String(e && e.message || e), w = m.match(/waiting for locator\('[^']*'\)|[^\n]*intercepts pointer events/g); check(false, name, m.split('\n')[0] + (w ? ' · ' + [...new Set(w)].slice(0, 2).join(' · ') : '')); } }

const cards = [['dog','כלב'],['cat','חתול'],['horse','סוס'],['rabbit','ארנב'],['turtle','צב'],['lion','אריה']];
const SET = { id: 't1', title: 'בדיקה', termLang: 'en', defLang: 'he', cards: cards.map(([t, d], i) => ({ id: 'c' + i, t, d })),
  mcq: [{ id: 'q1', q: 'Where do they walk?', o: ['To the park', 'To school', 'Home'], a: 0, x: '' }],
  reading: [{ id: 'r1', title: 'Dan', lang: 'en', text: 'Dan has a small brown dog. Every morning they walk to the park. The dog likes to run after birds.', q: [] }] };

// 1. server parts
await step('שרת: מסד הנתונים מחובר (1 על 1, קישורים)', async () => {
  const r = await fetch(BASE + '/api/room?check=1'); const d = await r.json();
  if (LIVE && !d.ok) throw new Error(JSON.stringify(d));
});
await step('שרת: הקבצים הראשיים נטענים', async () => {
  for (const f of ['/', '/app.js', '/style.css', '/sw.js', '/manifest.webmanifest', '/robots.txt', '/sitemap.xml', '/og.jpg']) { const r = await fetch(BASE + f); if (!r.ok) throw new Error(f + ' ' + r.status); }
});

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL', serviceWorkers: 'block' });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e.message || e)));
const TRIVIA = { title: 'חלל', mcq: Array.from({ length: 12 }, (_, i) => ({ q: 'שאלה ' + (i + 1) + ' על החלל?', options: ['נכון', 'לא א', 'לא ב', 'לא ג'], answer: 0, explain: '' })) };
await pg.route('**/api/generate', r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch {}
  if (b.mode === 'trivia') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ result: TRIVIA }) });
  return r.fulfill({ status: 503, contentType: 'application/json', body: '{"code":"busy"}' }); });
await pg.route('**/api/tts', r => r.fulfill({ status: 503, body: '{}' }));
await pg.route('https://fonts.googleapis.com/**', r => r.abort());
pg.setDefaultTimeout(8000);

// 2. first visit
await pg.goto(BASE + '/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
await step('מסך פתיחה: שתי אפשרויות וקופסת קוד', async () => {
  await pg.waitForSelector('.pick[data-a=photo]'); await pg.waitForSelector('.pick[data-a=topic]'); await pg.waitForSelector('#anycode');
  if (await pg.locator('[data-a=example]').count()) throw new Error('סט לדוגמה עדיין מופיע');
});
await step('יצירה: מסך צילום ומסך נושא נפתחים', async () => {
  await pg.click('.pick[data-a=photo]'); await pg.waitForSelector('.seg'); await pg.click('[data-tab=topic]'); await pg.waitForSelector('textarea, input[type=text]');
  await pg.click('[data-a=back]'); await pg.waitForSelector('.pick');
});
await step('קוד שגוי מציג הסבר ולא נתקע', async () => {
  await pg.fill('#anycode', 'abc'); await pg.click('[data-a=opencode]'); await pg.waitForSelector('#toast:not([hidden])');
});

// 3. with a set
await pg.evaluate(s => localStorage.setItem('lomdim_sets_v1', s), JSON.stringify([SET])); await pg.reload();
await step('מסך הבית עם סט', async () => { await pg.waitForSelector('[data-open="t1"]'); });
await step('מחיקה וביטול מחזירים את הסט', async () => {
  await pg.click('[data-a=manage]'); await pg.click('[data-delset="t1"]'); await pg.click('[data-delset="t1"]');
  await pg.waitForSelector('#toast .undo'); await pg.click('#toast .undo'); await pg.waitForSelector('[data-open="t1"]');
  const n = await pg.evaluate(() => JSON.parse(localStorage.getItem('lomdim_sets_v1')).length); if (n !== 1) throw new Error('נשמרו ' + n);
  if (await pg.locator('[data-a=manage]').count()) await pg.click('[data-a=manage]').catch(() => {});
});
await step('העברה לטלפון אחר יוצרת קוד שעובד', async () => {
  await pg.goto(BASE + '/'); await pg.waitForSelector('[data-open="t1"]');
  await pg.click('summary:has-text("העברת")'); await pg.click('[data-a=transfer]'); await pg.waitForSelector('.xcode', { timeout: 12000 });
  const code = (await pg.innerText('.xcode')).trim();
  const p2 = await ctx.newPage(); await p2.route('**/api/generate', r => r.fulfill({ status: 503, body: '{}' }));
  await p2.goto(BASE + '/'); await p2.evaluate(() => localStorage.clear()); await p2.reload();
  await p2.fill('#anycode', code); await p2.click('[data-a=opencode]'); await p2.waitForSelector('[data-open="t1"]', { timeout: 12000 }); await p2.close();
});

async function openSet(){ await pg.goto(BASE + '/'); await pg.click('[data-open="t1"]'); await pg.waitForSelector('.settitle'); }
async function quit(){ const q = pg.locator('[data-a=quit]').first(); if (await q.count()) await q.click(); }
async function game(mode, sel, inGames){
  await step('משחק: ' + mode, async () => {
    await openSet();
    await pg.click(`[data-mode=${mode}]`); await pg.waitForSelector(sel); await pg.waitForTimeout(300); await quit();
  });
}
await game('flash', '.face');
await step('אמריקאיות: עונים עד הסוף', async () => {
  await openSet(); await pg.click('.modes [data-mode=mcq]'); await pg.waitForSelector('.opt');
  for (let i = 0; i < 30 && !(await pg.locator('.result').count()); i++) { await pg.click('[data-o="0"]'); await pg.click('[data-n]'); }
  await pg.waitForSelector('.result');
});
await game('match', '.tile, .mtile, [data-m]');
await game('write', 'input, textarea');
await game('read', 'article.reading, .tw');
await game('balloon', '.letters', true);
await game('sentence', '.spool', true);
await game('catch', '.drop', true);
await step('תפוס את הנכון: נופל לאט מספיק לקריאה', async () => {
  await openSet(); await pg.click('[data-mode=catch]'); await pg.waitForSelector('.drop'); await pg.waitForTimeout(3000);
  const y = await pg.evaluate(() => parseFloat((document.querySelector('.drop').parentElement.style.transform.match(/translateY\(([\d.]+)/) || [0, 0])[1]));
  if (y > 40) throw new Error('אחרי 3 שניות כבר ירד ' + Math.round(y) + '%'); await quit();
});
await step('מסך הסט: לימוד ומשחקים מופרדים, סרטונים בנפרד', async () => {
  await openSet();
  const learn = await pg.locator('.modes:not(.small) [data-mode]').evaluateAll(a => a.map(x => x.dataset.mode));
  const games = await pg.locator('.modes.small [data-mode]').evaluateAll(a => a.map(x => x.dataset.mode));
  if (learn.some(m => ['balloon', 'catch', 'match', 'videos'].includes(m)) || games.some(m => ['flash', 'mcq', 'videos', 'test'].includes(m))) throw new Error(learn + ' | ' + games);
  await pg.waitForSelector('.extras [data-mode=videos]');
});
await step('1 על 1: מסך המשחק נפתח', async () => { await openSet(); await pg.click('[data-mode=vs], [data-a=vs]'); await pg.waitForSelector('#vscode'); });

await step('1 על 1 על נושא אקראי מהמסך הראשי', async () => {
  await pg.goto(BASE + '/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  await pg.click('[data-a=vs]'); await pg.fill('#vsname', 'בודק'); await pg.click('[data-a=dice]');
  if (!(await pg.inputValue('#vstopic'))) throw new Error('הקובייה לא בחרה נושא');
  await pg.click('[data-a=topicgo]'); await pg.waitForSelector('.vscode', { timeout: 12000 });
  const code = (await pg.innerText('.vscode')).trim(); if (!/^\d{4}$/.test(code)) throw new Error('קוד: ' + code);
  const p2 = await ctx.newPage(); await p2.goto(BASE + '/'); await p2.fill('#anycode', code); await p2.click('[data-a=opencode]');
  await p2.fill('#vsname', 'חבר'); await p2.click('[data-a=join]'); await p2.waitForSelector('.vslobby', { timeout: 12000 });
  await pg.waitForSelector('[data-a=start]:not([disabled])', { timeout: 12000 }); await pg.click('[data-a=start]');
  await p2.waitForSelector('.opt, [data-o]', { timeout: 15000 }); await p2.close();
  await pg.goto(BASE + '/'); const n = await pg.evaluate(() => (JSON.parse(localStorage.getItem('lomdim_sets_v1') || '[]')).length); if (n) throw new Error('נשמר סט מיותר');
});

await step('סיפור חדש: אורך והערות נשלחים', async () => {
  let sent = null; const h = r => { try { const b = JSON.parse(r.postData() || '{}'); if (b.mode === 'story') sent = b; } catch {} };
  pg.on('request', h);
  await pg.goto(BASE + '/'); await pg.evaluate(s => localStorage.setItem('lomdim_sets_v1', s), JSON.stringify([SET]));
  await openSet(); await pg.click('.modes [data-mode=read]'); await pg.waitForSelector('[data-a=newstory]'); await pg.click('[data-a=newstory]');
  await pg.click('[data-len="5"]'); await pg.fill('#sidea', 'על כדורגל, רק 3 שאלות'); await pg.click('[data-a=mkstory]');
  for (let i = 0; i < 40 && !sent; i++) await pg.waitForTimeout(100);
  pg.off('request', h);
  if (!sent || sent.lines !== 5 || !/כדורגל/.test(sent.idea)) throw new Error(JSON.stringify(sent));
  await quit();
});
await step('רמקול: לחיצה משמיעה, לחיצה נוספת עוצרת', async () => {
  const rate = 8000, n = rate * 3, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(3000 * Math.sin(i / 8)), 44 + i * 2);
  await pg.unroute('**/api/tts'); await pg.route('**/api/tts', r => r.fulfill({ status: 200, contentType: 'audio/wav', body: buf }));
  await pg.goto(BASE + '/'); await pg.evaluate(s => localStorage.setItem('lomdim_sets_v1', s), JSON.stringify([SET]));
  await openSet(); await pg.click('.modes [data-mode=flash]'); await pg.waitForSelector('.face [data-say]');
  await pg.click('.face [data-say]'); await pg.waitForTimeout(700);
  const playing = await pg.evaluate(() => { const b = document.querySelector('.face [data-say]'); return b.classList.contains('busy'); });
  if (!playing) throw new Error('לא התחיל לנגן');
  await pg.click('.face [data-say]'); await pg.waitForTimeout(300);
  if (await pg.evaluate(() => document.querySelector('.face [data-say]').classList.contains('busy'))) throw new Error('לא עצר');
  await pg.unroute('**/api/tts'); await pg.route('**/api/tts', r => r.fulfill({ status: 503, body: '{}' })); await quit();
});
await step('קטע קריאה: שאלה פתוחה נבדקת, ובלי בודק אפשר לבדוק לבד', async () => {
  const R = { ...SET, id: 't9', reading: [{ id: 'r9', title: 'Dan', lang: 'en', text: SET.reading[0].text, q: [
    { q: 'Is the dog brown?', o: ['True', 'False'], a: 0, x: '' },
    { q: 'Where do they walk?', o: [], a: -1, open: true, ans: 'to the park', x: '' },
    { q: 'What does the dog like?', o: [], a: -1, open: true, ans: 'to run after birds', x: '' }] }] };
  await pg.goto(BASE + '/'); await pg.evaluate(s => localStorage.setItem('lomdim_sets_v1', s), JSON.stringify([R])); await pg.reload();
  const gh = async r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch {}
    if (b.mode === 'grade') return b.q.startsWith('Where') ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ result: { ok: true, note: 'יפה' } }) }) : r.fulfill({ status: 503, body: '{}' });
    return r.fallback(); };
  await pg.route('**/api/generate', gh);
  await pg.click('[data-open="t9"]'); await pg.waitForSelector('.settitle'); await pg.click('.modes [data-mode=read]'); await pg.waitForSelector('.openans');
  await pg.click('[data-qi="0"] [data-o="0"]');
  await pg.fill('[data-qi="1"] .openans', 'the park'); await pg.click('[data-qi="1"] [data-chk]'); await pg.waitForSelector('[data-qi="1"] .note.good');
  await pg.fill('[data-qi="2"] .openans', 'birds'); await pg.click('[data-qi="2"] [data-chk]'); await pg.waitForSelector('[data-qi="2"] [data-self="1"]');
  await pg.click('[data-qi="2"] [data-self="1"]'); await pg.waitForSelector('#rres .score');
  const sc = (await pg.innerText('#rres .score')).trim(); if (sc !== '3/3') throw new Error('ציון ' + sc);
  await pg.unroute('**/api/generate', gh); await quit();
});
await step('אמריקאיות עם תמונות: דגלים, אימוג׳י וויקיפדיה', async () => {
  const P = { id: 'tp', title: 'דגלים', termLang: 'he', defLang: 'he', cards: [], mcq: [
    { id: 'p1', q: 'איזה דגל הוא של צרפת?', o: ['[flag:fr]', '[flag:it]', '[flag:de]', '[flag:es]'], a: 0, x: '' },
    { id: 'p2', q: 'איזו חיה היא האריה?', o: ['[emoji:🦁]', '[emoji:🐯]', '[emoji:🐻]', '[emoji:🐶]'], a: 0, x: '' },
    { id: 'p3', q: 'איזה מבנה הוא מגדל אייפל?', o: ['[wiki:Eiffel Tower]', '[wiki:Big Ben]', '[wiki:Colosseum]', '[wiki:Taj Mahal]'], a: 0, x: '' }] };
  const px = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
  const wh = r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ thumbnail: { source: px } }) });
  await pg.route('https://*.wikipedia.org/**', wh);
  await pg.goto(BASE + '/'); await pg.evaluate(s => localStorage.setItem('lomdim_sets_v1', s), JSON.stringify([P])); await pg.reload();
  await pg.click('[data-open="tp"]'); await pg.waitForSelector('.settitle'); await pg.click('.modes [data-mode=mcq]');
  const seen = new Set();
  for (let i = 0; i < 6 && !(await pg.locator('.result').count()); i++) {
    await pg.waitForSelector('.opts.pics .opic'); const q = await pg.innerText('.q'); seen.add(q);
    if (q.includes('אייפל')) await pg.waitForFunction(() => [...document.querySelectorAll('img[data-wiki]')].every(i => i.src), null, { timeout: 5000 });
    if (await pg.locator('.opts.pics .opic').count() !== 4) throw new Error('לא 4 תמונות: ' + q);
    await pg.click('[data-o="0"]'); await pg.click('[data-n]');
  }
  if (seen.size < 3) throw new Error('נראו ' + seen.size);
  await pg.unroute('https://*.wikipedia.org/**', wh); await quit();
});
await step('יצירה מהירה: התרגול נפתח תוך 10 שניות, והשאר מגיע ברקע', async () => {
  const mk = (n, tag) => ({ title: 'חיות', termLang: 'en', defLang: 'he', cards: Array.from({ length: n }, (_, i) => ({ term: tag + i, def: 'תרגום ' + tag + i })),
    mcq: Array.from({ length: n }, (_, i) => ({ q: 'שאלה ' + tag + i + '?', options: ['א', 'ב', 'ג', 'ד'], answer: 0, explain: '' })) });
  let fullHave = null;
  const gh = async r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch {}
    if (b.mode !== 'text') return r.fallback();
    if (b.quick) { await new Promise(z => setTimeout(z, 1500)); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ result: mk(6, 'q'), model: 'fast' }) }); }
    fullHave = b.have; await new Promise(z => setTimeout(z, 4000)); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ result: mk(15, 'f'), model: 'full' }) }); };
  await pg.route('**/api/generate', gh);
  await pg.goto(BASE + '/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  await pg.click('.pick[data-a=topic]'); await pg.waitForSelector('#topic'); await pg.fill('#topic', 'חיות באנגלית');
  const t0 = Date.now(); await pg.click('[data-a=text]');
  await pg.waitForSelector('.settitle', { timeout: 10000 }); const ms = Date.now() - t0;
  await pg.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('lomdim_sets_v1') || '[]')[0]; return s && s.cards.length >= 21; }, null, { timeout: 15000 });
  if (!fullHave || fullHave.length < 6) throw new Error('החלק המלא לא קיבל את מה שכבר יש');
  console.log('   ⏱ התרגול נפתח אחרי ' + (ms / 1000).toFixed(1) + ' שניות');
  await pg.unroute('**/api/generate', gh);
});
await step('מאמן במסך הבית: מטרה על כמה סטים, משימה, וסימון', async () => {
  const S2 = { ...SET, id: 't2', title: 'סט שני' };
  await pg.goto(BASE + '/'); await pg.evaluate(s => { localStorage.clear(); localStorage.setItem('lomdim_sets_v1', s); }, JSON.stringify([SET, S2])); await pg.reload();
  await pg.waitForSelector('.coachcard.invite'); await pg.click('.coachcard');
  await pg.fill('#cgoal', 'מבחן באנגלית'); await pg.click('[data-min="10"]');
  await pg.click('[data-sid="t1"]'); await pg.click('[data-sid="t2"]'); await pg.click('[data-a=build]'); await pg.waitForSelector('.today .ctask');
  if (await pg.locator('.pnode').count() < 7) throw new Error('הדרך קצרה מדי');
  if (!(await pg.getAttribute('#gcal', 'href')).startsWith('https://calendar.google.com/')) throw new Error('אין קישור ליומן');
  await pg.click('.pnode.next .dot >> nth=1'); await pg.waitForSelector('#toast:not([hidden])'); if (!/לומדים|מתרגלים|בודקים|חזרה|היום הגדול/.test(await pg.innerText('#toast'))) throw new Error('לחיצה על יום בדרך לא הראתה מה יש בו');
  const tx = await pg.innerText('.today'); if (!(tx.includes('בדיקה') && tx.includes('סט שני'))) throw new Error('המשימות לא מתחלקות בין הסטים: ' + tx.replace(/\n/g, ' '));
  const name = await pg.innerText('.ctask strong'); await pg.click('[data-task="0"]');
  for (let i = 0; i < 30; i++) {
    if (await pg.locator('.today').count()) break;
    if (await pg.locator('[data-f=yes]').count()) await pg.click('[data-f=yes]');
    else if (await pg.locator('[data-o]').count()) { await pg.click('[data-o="0"]'); if (await pg.locator('[data-n]').count()) await pg.click('[data-n]'); }
    else if (await pg.locator('[data-a=quit]').count()) await pg.click('[data-a=quit]');
    else if (await pg.locator('[data-r=quit], [data-back]').count()) await pg.click('[data-r=quit], [data-back] >> nth=0');
    await pg.waitForTimeout(60);
  }
  await pg.waitForSelector('.today .ctask.ok', { timeout: 5000 }).catch(() => { throw new Error('המשימה "' + name + '" לא סומנה'); });
  await pg.goto(BASE + '/'); const card = await pg.innerText('.coachcard'); if (!/1\/2/.test(card)) throw new Error('כרטיס הבית: ' + card.replace(/\n/g, ' '));
});
await step('מאמן: "צור סט חדש למטרה" מצרף את הסט החדש', async () => {
  const gh = r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch {}
    if (b.mode !== 'text') return r.fallback();
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ result: { title: 'שברים', cards: [], mcq: Array.from({ length: 6 }, (_, i) => ({ q: 'שבר ' + i + (b.quick ? '' : 'b') + '?', options: ['1', '2', '3'], answer: 0, explain: '' })) } }) }); };
  await pg.route('**/api/generate', gh);
  await pg.goto(BASE + '/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  await pg.click('.coachcard'); await pg.fill('#cgoal', 'מבחן בחשבון'); await pg.click('[data-a=newset]');
  await pg.waitForSelector('#topic'); await pg.fill('#topic', 'שברים'); await pg.click('[data-a=text]'); await pg.waitForSelector('.settitle', { timeout: 10000 });
  await pg.waitForTimeout(800);
  const c = await pg.evaluate(() => JSON.parse(localStorage.getItem('lomdim_coach') || 'null'));
  if (!c || c.sids.length !== 1) throw new Error('הסט לא צורף: ' + JSON.stringify(c && c.sids));
  await pg.goto(BASE + '/'); await pg.click('.coachcard'); await pg.waitForSelector('.today .ctask');
  await pg.unroute('**/api/generate', gh);
});
await step('גודל טקסט: מגדילים, נשמר, וחוזרים ל-100%', async () => {
  await pg.goto(BASE + '/'); await pg.click('#zbtn'); await pg.click('[data-z="1"]'); await pg.click('[data-z="1"]');
  if ((await pg.innerText('#zval')).trim() !== '130%') throw new Error(await pg.innerText('#zval'));
  await pg.reload(); const z = await pg.evaluate(() => document.getElementById('app').style.zoom); if (z !== '1.3') throw new Error('zoom=' + z);
  await pg.click('#zbtn'); await pg.click('[data-z="0"]'); if (await pg.evaluate(() => document.getElementById('app').style.zoom)) throw new Error('לא חזר');
});

await step('בלי אינטרנט: האפליקציה נפתחת והתרגול עובד', async () => {
  const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL' });
  const p = await c2.newPage(); const e2 = []; p.on('pageerror', e => e2.push(String(e.message || e)));
  await p.route('https://fonts.googleapis.com/**', r => r.abort());
  await p.goto(BASE + '/'); await p.evaluate(s => localStorage.setItem('lomdim_sets_v1', s), JSON.stringify([SET]));
  await p.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('אין service worker')), 10000))])); await p.reload(); await p.waitForSelector('[data-open="t1"]');
  await p.waitForFunction(async () => (await caches.keys()).some(k => k.startsWith('lomdim-v')), null, { timeout: 10000 });
  await c2.setOffline(true); await p.reload(); await p.waitForSelector('[data-open="t1"]');
  if (await p.locator('#offline:not([hidden])').count() !== 1) throw new Error('אין הודעת אופליין');
  await p.click('[data-open="t1"]'); await p.waitForSelector('.settitle'); await p.click('.modes [data-mode=mcq]'); await p.waitForSelector('.opt');
  for (let i = 0; i < 30 && !(await p.locator('.result').count()); i++) { await p.click('[data-o="0"]'); await p.click('[data-n]'); }
  await p.waitForSelector('.result'); await c2.close();
  if (e2.length) throw new Error(e2[0]);
});

check(errs.length === 0, 'אין שגיאות קוד בדף', errs.slice(0, 3).join(' | '));
await browser.close();
console.log(`\n${passes.length} עברו, ${fails.length} נכשלו`);
if (fails.length) { console.log('נכשלו:\n- ' + fails.join('\n- ')); process.exit(1); }
