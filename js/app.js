import { store } from './store.js';

const view = document.getElementById('view');
const SECTION_COLORS = {
  nature: '#1f9d55', 자연: '#1f9d55', animals: '#1f9d55', 동물: '#1f9d55',
  science: '#1f6feb', 과학: '#1f6feb', space: '#283593', 우주: '#283593',
  earth: '#8a5a2b', 지구: '#8a5a2b', weather: '#0c8f8f', 날씨: '#0c8f8f',
  world: '#d9480f', 세계: '#d9480f', korea: '#c2255c', 한국: '#c2255c', 사회: '#c2255c',
  culture: '#7a4cc2', 문화: '#7a4cc2', money: '#b7791f', 경제: '#b7791f',
  tech: '#495057', 기술: '#495057', sports: '#e8412c', 스포츠: '#e8412c', health: '#2b8a3e', 건강: '#2b8a3e',
};
const colorFor = (s) => SECTION_COLORS[String(s || '').toLowerCase()] || '#1f6feb';

const T = {
  en: { quiz: 'Quick quiz', think: 'What do you think?', idea: 'Big Idea', read: 'Read to me 🔊', stop: 'Stop ⏹', hint: 'Tap a blue word to see what it means.', min: 'min read', from: 'From', placeholder: 'Write your answer…', saved: 'Saved', tru: 'True', fals: 'False', next: 'Next story →', back: '← Today' },
  ko: { quiz: '퀴즈', think: '생각해 보기', idea: '큰 생각', read: '읽어 줘 🔊', stop: '멈춤 ⏹', hint: '파란 단어를 누르면 뜻과 예문이 나와요.', min: '분 읽기', from: '출처', placeholder: '생각을 적어 보세요…', saved: '저장했어요', tru: '맞아요', fals: '아니에요', next: '다음 기사 →', back: '← 오늘 신문' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Story text markup: [[word]] or [[shown|key]] makes a tappable word that opens its card
// from the story's "words" list. **text** is bold.
function rich(s, words = {}) {
  return esc(s)
    .replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, w, k) => {
      const key = (k && words[k]) ? k : w;
      const data = words[key] ? `data-k="${esc(key)}"` : `data-g="${esc(k || '')}"`;
      return `<button class="w0" ${data}>${w}</button>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}
const plain = (s) => String(s ?? '').replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1').replace(/\*\*/g, '');
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ---------- data ----------
let indexCache = null;
const editionCache = new Map();
async function getIndex() {
  if (indexCache) return indexCache;
  const r = await fetch('data/index.json', { cache: 'no-cache' });
  indexCache = await r.json();
  indexCache.editions.sort((a, b) => (a.date < b.date ? 1 : -1));
  return indexCache;
}
async function getEdition(date) {
  if (editionCache.has(date)) return editionCache.get(date);
  const r = await fetch(`data/editions/${date}.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error('missing edition');
  const e = await r.json();
  editionCache.set(date, e);
  return e;
}
const visibleStories = (e) => e.stories.filter((s) => !store.isHidden(e.date, s.id));

function dateLine(date) {
  const d = new Date(date + 'T12:00:00+09:00');
  const en = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Seoul' });
  const ko = d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'Asia/Seoul' });
  return `${en} · ${ko}`;
}

// ---------- shell ----------
function refreshPills() {
  document.getElementById('coins').textContent = store.coins();
  document.getElementById('streak').textContent = store.streak();
}
let toastT;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}
function coin(n, msg) { store.addCoins(n); refreshPills(); toast(msg || `+${n} coin${n > 1 ? 's' : ''}! 🪙`); }
function setTab(name) { document.querySelectorAll('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === name)); }

// ---------- pages ----------
async function frontPage(date) {
  const idx = await getIndex();
  if (!idx.editions.length) { view.innerHTML = `<div class="wrap empty">The first paper is on its way! · 첫 신문이 곧 와요!</div>`; return; }
  const d = date || idx.editions[0].date;
  const e = await getEdition(d);
  const stories = visibleStories(e);
  const allDone = stories.length && stories.every((s) => store.story(d, s.id).quizDone);
  const isToday = d === idx.editions[0].date;
  view.innerHTML = `<div class="wrap">
    <p class="dateline">${esc(dateLine(d))}</p>
    <h1 class="hello">${isToday ? 'Good morning, Theo! · 태오야, 좋은 아침!' : 'From the past papers · 지난 신문'}</h1>
    ${allDone ? `<div class="allDone"><h2>All done! 오늘 신문 끝! 🎉</h2><p>You read every story${isToday ? '. Tomorrow brings a new paper.' : '.'}</p></div>` : ''}
    <div class="cards">${stories.map((s, i) => {
      const p = store.story(d, s.id);
      return `<a class="scard" href="#/story/${d}/${encodeURIComponent(s.id)}" lang="${s.lang}">
        <div class="band" style="background:${colorFor(s.section)}">${esc(s.emoji || '📰')}</div>
        ${p.quizDone ? '<span class="done">✓ Done</span>' : ''}
        <div class="in"><div class="kick"><b>${i + 1}</b><span class="tag" style="background:${colorFor(s.section)}">${esc(s.section)}</span><span class="lang">${s.lang === 'ko' ? '한' : 'EN'}</span></div>
        <h3>${esc(s.title)}</h3><p>${esc(s.teaser || '')}</p></div></a>`;
    }).join('')}</div>
    <div class="extras">
      ${e.word ? `<div class="wotd"><div style="font-weight:800;opacity:.9">Word of the day · 오늘의 단어</div><div class="w">${esc(e.word.word)}</div><div class="p">${esc(e.word.say || '')}${e.word.other ? ' · ' + esc(e.word.other) : ''}</div><p>${esc(e.word.meaning || '')}</p>${e.word.example ? `<p><i>${esc(e.word.example)}</i></p>` : ''}</div>` : ''}
      ${e.fact ? `<div class="fact" lang="${e.fact.lang || 'en'}"><h3>${esc(e.fact.title || 'Did you know? · 알고 있었나요?')}</h3><p>${esc(e.fact.text)}</p></div>` : ''}
    </div>
  </div>`;
}

async function storyPage(date, id) {
  const e = await getEdition(date);
  const stories = visibleStories(e);
  const s = stories.find((x) => x.id === id);
  if (!s) { location.hash = '#/'; return; }
  const t = T[s.lang] || T.en;
  const p = store.story(date, s.id);
  const nextS = stories[stories.indexOf(s) + 1];
  const idx = await getIndex();
  const backHref = date === idx.editions[0]?.date ? '#/' : `#/paper/${date}`;
  view.innerHTML = `<article class="story wrap" lang="${s.lang}">
    <a class="back" href="${backHref}">${t.back}</a>
    <div class="kick"><span class="tag" style="background:${colorFor(s.section)}">${esc(s.section)}</span>${s.place ? `<span>${esc(s.place)}</span>` : ''}<span>· ${esc(s.minutes || 3)}${s.lang === 'ko' ? '' : '-'}${t.min}</span></div>
    <h1>${esc(s.title)}</h1>
    <div class="hero" style="background:${colorFor(s.section)}" aria-hidden="true">${esc(s.emoji || '📰')}${s.emoji2 ? `<span>${esc(s.emoji2)}</span>` : ''}${s.place ? `<small>📍 ${esc(s.place)}</small>` : ''}</div>
    <div class="tools"><button class="btn ghost" id="speak">${t.read}</button><p class="hint">${t.hint}</p></div>
    <div class="body">${s.paragraphs.map((x) => `<p>${rich(x, s.words)}</p>`).join('')}</div>
    ${s.idea ? `<section class="idea"><div class="lab">${t.idea} · ${s.lang === 'ko' ? 'Big Idea' : '큰 생각'}</div><h3>${esc(s.idea.title)}</h3>${(s.idea.text || []).map((x) => `<p>${rich(x, s.words)}</p>`).join('')}<div class="act" id="act"></div></section>` : ''}
    <section class="quiz"><h3>${t.quiz} · ${s.quiz.length}</h3>${s.quiz.map((q, qi) => `<div class="q" data-qi="${qi}"><p>${qi + 1}. ${esc(q.q)}</p><div class="opts">${q.options.map((o, oi) => `<button class="opt" data-oi="${oi}">${esc(o)}</button>`).join('')}</div><p class="why">${esc(q.why || '')}</p></div>`).join('')}</section>
    ${s.think ? `<section class="think"><h3>${t.think}</h3>${esc(s.think)}<textarea id="think" aria-label="${t.think}" placeholder="${t.placeholder}">${esc(store.think(date, s.id))}</textarea><div class="saved" id="saved"></div></section>` : ''}
    ${s.sources?.length ? `<p class="src">${t.from}: ${s.sources.map((x) => /^https:\/\//.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>` : esc(x.name)).join(', ')}</p>` : ''}
    ${nextS ? `<div class="next"><a class="btn" href="#/story/${date}/${encodeURIComponent(nextS.id)}">${t.next}</a></div>` : ''}
  </article>`;
  window.scrollTo(0, 0);

  bindWords(s.words, s.lang);

  // read aloud with the tablet's own voice
  const sp = document.getElementById('speak');
  if (!('speechSynthesis' in window)) sp.remove();
  else sp.addEventListener('click', () => {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); sp.textContent = t.read; return; }
    const u = new SpeechSynthesisUtterance([s.title, ...s.paragraphs].map(plain).join('\n'));
    u.lang = s.lang === 'ko' ? 'ko-KR' : 'en-US'; u.rate = 0.92;
    u.onend = () => { sp.textContent = t.read; };
    speechSynthesis.cancel(); speechSynthesis.speak(u); sp.textContent = t.stop;
  });
  window.addEventListener('hashchange', () => speechSynthesis?.cancel(), { once: true });

  // quiz
  const finishQuiz = () => {
    if (p.quizDone) return;
    if (s.quiz.every((_, qi) => p.quiz[qi]?.done)) {
      p.quizDone = true; store.saveStory(); store.markPlayed();
      if (store.collectIdea(s.idea, date, s.id, s.lang, s.words)) toast(s.lang === 'ko' ? `큰 생각을 모았어요: ${s.idea.title} 💡` : `New Big Idea collected: ${s.idea.title} 💡`);
      const vis = visibleStories(e);
      if (vis.every((x) => store.story(date, x.id).quizDone) && store.bonusOnce('paper-' + date)) setTimeout(() => coin(2, 'Whole paper done! +2 coins 🎉'), 1400);
      refreshPills();
    }
  };
  view.querySelectorAll('.q').forEach((qEl) => {
    const qi = +qEl.dataset.qi, q = s.quiz[qi];
    const st = p.quiz[qi];
    if (st?.done) { qEl.classList.add('done'); qEl.querySelector(`[data-oi="${q.answer}"]`).classList.add('right'); }
    qEl.querySelectorAll('.opt').forEach((o) => o.addEventListener('click', () => {
      const cur = p.quiz[qi] || (p.quiz[qi] = { done: false, miss: false });
      if (cur.done) return;
      if (+o.dataset.oi === q.answer) {
        o.classList.add('right'); qEl.classList.add('done'); cur.done = true;
        if (!cur.miss) { p.right++; coin(1); }
        store.saveStory(); finishQuiz();
      } else { o.classList.add('wrong'); cur.miss = true; store.saveStory(); }
    }));
  });

  // think box
  const ta = document.getElementById('think');
  if (ta) { let tm; ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { store.setThink(date, s.id, ta.value); document.getElementById('saved').textContent = ta.value ? t.saved + ' ✓' : ''; }, 500); }); }

  // big idea activity
  const act = document.getElementById('act');
  if (act && s.idea?.activity) renderActivity(act, s.idea.activity, t, () => {
    if (!p.act) { p.act = true; store.saveStory(); coin(1, s.lang === 'ko' ? '다 했어요! +1 coin 🪙' : 'You did it! +1 coin 🪙'); }
  }, p.act);
}

function renderActivity(el, a, t, onDone, already) {
  const msg = `<p class="msg" aria-live="polite"></p>`;
  if (a.type === 'sort' || a.type === 'truefalse') {
    const choices = a.type === 'truefalse' ? [t.tru, t.fals] : a.choices;
    const answerOf = (it) => (a.type === 'truefalse' ? (it.answer ? t.tru : t.fals) : it.answer);
    el.innerHTML = `<p><b>${esc(a.prompt)}</b></p>` + a.items.map((it, i) => `<div class="row" data-i="${i}"><p>${esc(it.text)}</p><div class="pick">${choices.map((c) => `<button>${esc(c)}</button>`).join('')}</div>${it.why ? `<p class="why2">${esc(it.why)}</p>` : ''}</div>`).join('') + msg;
    let right = 0;
    el.querySelectorAll('.row').forEach((row) => {
      const it = a.items[+row.dataset.i];
      if (already) { row.classList.add('done'); [...row.querySelectorAll('button')].find((b) => b.textContent === answerOf(it))?.classList.add('right'); }
      row.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        if (row.classList.contains('done')) return;
        if (b.textContent === answerOf(it)) {
          b.classList.add('right'); row.classList.add('done'); right++;
          if (right === a.items.length) { el.querySelector('.msg').textContent = a.done || '🎉'; onDone(); }
        } else b.classList.add('wrong');
      }));
    });
    if (already) el.querySelector('.msg').textContent = a.done || '✓';
  } else if (a.type === 'order') {
    const order = shuffle(a.items.map((x, i) => i));
    el.innerHTML = `<p><b>${esc(a.prompt)}</b></p><div class="ord">${order.map((i) => `<button data-i="${i}">${esc(a.items[i])}</button>`).join('')}</div>${msg}<button class="btn ghost" style="margin-top:8px" id="ordReset">↺</button>`;
    let nextI = 0;
    const btns = [...el.querySelectorAll('.ord button')];
    const reset = () => { nextI = 0; btns.forEach((b) => { b.disabled = false; b.className = ''; b.innerHTML = esc(a.items[+b.dataset.i]); }); el.querySelector('.msg').textContent = ''; };
    const markAll = () => btns.forEach((b) => { b.disabled = true; b.classList.add('right'); b.innerHTML = `<span class="n">${+b.dataset.i + 1}</span>${esc(a.items[+b.dataset.i])}`; });
    if (already) { markAll(); el.querySelector('.msg').textContent = a.done || '✓'; }
    btns.forEach((b) => b.addEventListener('click', () => {
      if (b.disabled) return;
      if (+b.dataset.i === nextI) {
        b.disabled = true; b.classList.add('right'); b.innerHTML = `<span class="n">${nextI + 1}</span>${esc(a.items[nextI])}`; nextI++;
        if (nextI === a.items.length) { el.querySelector('.msg').textContent = a.done || '🎉'; onDone(); }
      } else { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600); }
    }));
    el.querySelector('#ordReset').addEventListener('click', () => { if (!already) reset(); });
  }
}

// ---------- word card ----------
const sheet = document.getElementById('sheet');
let sheetLang = 'en';
function openWord(btn, words, lang) {
  const w = words[btn.dataset.k];
  const shown = btn.textContent;
  sheetLang = lang;
  const L = lang === 'ko'
    ? { ko: '한국어 뜻', en: 'English', ex: '예문 · Example' }
    : { ko: '한국어 뜻', en: 'English meaning', ex: 'Example · 예문' };
  document.getElementById('sheetWord').textContent = w?.word || btn.dataset.k || shown;
  document.getElementById('sheetPron').textContent = w?.say || '';
  const rows = w ? [
    ['ko', L.ko, w.ko], ['en', L.en, w.en], ['ex', L.ex, w.example],
  ] : [['ko', lang === 'ko' ? 'English' : '한국어 뜻', btn.dataset.g]];
  const order = rows;
  document.getElementById('sheetBody').innerHTML = order.filter((r) => r && r[2]).map(([k, lab, v]) =>
    `<div class="def ${k === 'ex' ? 'ex' : ''}" ${k === 'ko' ? 'lang="ko"' : k === 'en' ? 'lang="en"' : ''}><div class="lab">${esc(lab)}</div><p>${esc(v)}</p></div>`).join('');
  sheet.hidden = false;
  document.getElementById('sheetClose').focus();
}
function closeWord() { sheet.hidden = true; try { speechSynthesis.cancel(); } catch (e) {} }
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeWord(); });
document.getElementById('sheetClose').addEventListener('click', closeWord);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeWord(); });
document.getElementById('sheetSay').addEventListener('click', () => {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(document.getElementById('sheetWord').textContent);
  u.lang = sheetLang === 'ko' ? 'ko-KR' : 'en-US'; u.rate = 0.85;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
});
window.addEventListener('hashchange', closeWord);
function bindWords(words, lang) { view.querySelectorAll('.w0').forEach((b) => b.addEventListener('click', () => openWord(b, words || {}, lang))); }

async function ideasPage() {
  const ideas = Object.entries(store.get().ideas).sort((a, b) => (a[1].date < b[1].date ? 1 : -1));
  view.innerHTML = `<div class="wrap"><h1 class="hello" style="margin-top:18px">Big Ideas · 큰 생각</h1>
    <p class="count">${ideas.length ? `You've collected ${ideas.length} Big Idea${ideas.length > 1 ? 's' : ''}. · 큰 생각 ${ideas.length}개를 모았어요.` : 'Finish a story quiz to collect its Big Idea. · 기사 퀴즈를 끝내면 큰 생각을 모을 수 있어요.'}</p>
    <div class="list">${ideas.map(([id, x]) => `<details class="item" lang="${x.lang}" data-id="${esc(id)}"><summary><div class="kick"><span>💡</span><span>${esc(x.date)}</span></div><h3>${esc(x.title)}</h3></summary><div class="more">${(x.text || []).map((p) => `<p>${rich(p, x.words)}</p>`).join('')}<a href="#/story/${x.date}/${encodeURIComponent(x.storyId)}">${x.lang === 'ko' ? '기사 다시 보기 →' : 'Read the story again →'}</a></div></details>`).join('')}</div></div>`;
  view.querySelectorAll('details.item').forEach((d) => { const x = store.get().ideas[d.dataset.id]; d.querySelectorAll('.w0').forEach((b) => b.addEventListener('click', (ev) => { ev.preventDefault(); openWord(b, x?.words || {}, x?.lang || 'en'); })); });
}

async function archivePage() {
  const idx = await getIndex();
  const list = idx.editions.slice(0, 30);
  view.innerHTML = `<div class="wrap"><h1 class="hello" style="margin-top:18px">Past papers · 지난 신문</h1>
    <div class="list">${list.map((x) => {
      return `<a class="item" href="#/paper/${x.date}"><div class="kick"><span>${esc(dateLine(x.date))}</span></div><h3>${esc(x.headline || '')}</h3></a>`;
    }).join('')}</div></div>`;
}

async function grownupsPage() {
  const idx = await getIndex();
  const recent = idx.editions.slice(0, 7);
  const rows = [];
  for (const ed of recent) {
    let e; try { e = await getEdition(ed.date); } catch { continue; }
    rows.push(`<h2>${esc(dateLine(e.date))}</h2><table class="gtable"><tr><th>Story</th><th>Quiz</th><th>Activity</th><th>Show</th></tr>` + e.stories.map((s) => {
      const p = store.story(e.date, s.id);
      const th = store.think(e.date, s.id);
      return `<tr><td>${esc(s.title)}${th ? `<div class="ans">💭 ${esc(th)}</div>` : ''}</td><td>${p.quizDone ? `${p.right}/${s.quiz.length} first try` : '–'}</td><td>${p.act ? '✓' : '–'}</td><td><label class="switch"><input type="checkbox" data-d="${e.date}" data-id="${esc(s.id)}" ${store.isHidden(e.date, s.id) ? '' : 'checked'}></label></td></tr>`;
    }).join('') + '</table>');
  }
  view.innerHTML = `<div class="wrap grownups"><h1 class="hello" style="margin-top:18px">Grown-ups · 어른용</h1>
    <p>Coins: <b>${store.coins()}</b> · Streak: <b>${store.streak()}</b> days · Big Ideas: <b>${Object.keys(store.get().ideas).length}</b></p>
    <p class="hint">Untick “Show” to hide a story on this tablet. Everything here stays on this device.</p>
    ${rows.join('')}
    <h2>Reset</h2><button class="btn ghost" id="reset">Reset coins and progress</button></div>`;
  view.querySelectorAll('input[type=checkbox]').forEach((c) => c.addEventListener('change', () => store.setHidden(c.dataset.d, c.dataset.id, !c.checked)));
  document.getElementById('reset').addEventListener('click', () => { if (confirm('Reset all coins, Big Ideas and progress on this tablet?')) { store.reset(); refreshPills(); grownupsPage(); } });
}

// ---------- router ----------
let grownOk = false;
async function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').map(decodeURIComponent);
  try {
    if (parts[0] === 'story') { setTab('today'); await storyPage(parts[1], parts[2]); }
    else if (parts[0] === 'ideas') { setTab('ideas'); await ideasPage(); }
    else if (parts[0] === 'archive') { setTab('archive'); await archivePage(); }
    else if (parts[0] === 'paper') { setTab('archive'); await frontPage(parts[1]); }
    else if (parts[0] === 'grownups' && grownOk) { setTab(''); await grownupsPage(); }
    else { setTab('today'); await frontPage(); }
  } catch (err) {
    view.innerHTML = `<div class="wrap empty">Couldn't load the paper. Check the internet and try again. · 신문을 불러오지 못했어요.</div>`;
  }
  refreshPills();
}

// hold the grown-ups button for 2 seconds
const gb = document.getElementById('grown');
let holdT;
const start = (ev) => { ev.preventDefault(); gb.classList.add('holding'); holdT = setTimeout(() => { gb.classList.remove('holding'); grownOk = true; location.hash = '#/grownups'; route(); }, 2000); };
const stop = () => { clearTimeout(holdT); gb.classList.remove('holding'); };
gb.addEventListener('pointerdown', start);
['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => gb.addEventListener(e, stop));
gb.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
