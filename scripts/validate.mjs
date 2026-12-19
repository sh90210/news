// Checks a paper (edition JSON) before it is published. Run: node scripts/validate.mjs <file>
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MONEY = ['money', 'finance', '경제', '돈', '금융'];
const SPORTS = ['sports', '스포츠'];

export function validate(e) {
  const errs = [];
  const need = (cond, msg) => { if (!cond) errs.push(msg); };
  const str = (v) => typeof v === 'string' && v.trim().length > 0;
  need(/^\d{4}-\d{2}-\d{2}$/.test(e.date || ''), 'date must be YYYY-MM-DD');
  need(Array.isArray(e.stories) && e.stories.length === 4, 'need exactly 4 stories');
  const stories = e.stories || [];
  const en = stories.filter((s) => s.lang === 'en').length, ko = stories.filter((s) => s.lang === 'ko').length;
  need(en === 2 && ko === 2, `need 2 English and 2 Korean stories (en ${en}, ko ${ko})`);
  // From Dec 20, 2026 every paper has one money story and one sports story.
  if ((e.date || '') >= '2026-12-20') {
    const sec = stories.map((s) => String(s.section || '').toLowerCase());
    need(sec.filter((x) => MONEY.includes(x)).length === 1, 'need exactly one money story (section Money or 경제)');
    need(sec.filter((x) => SPORTS.includes(x)).length === 1, 'need exactly one sports story (section Sports or 스포츠)');
  }
  const ids = new Set();
  stories.forEach((s, i) => {
    const w = `story ${i + 1}`;
    need(/^[a-z0-9-]{2,40}$/.test(s.id || ''), `${w}: id must be lowercase letters, numbers, dashes`);
    need(!ids.has(s.id), `${w}: duplicate id`); ids.add(s.id);
    need(['en', 'ko'].includes(s.lang), `${w}: lang must be en or ko`);
    ['section', 'title', 'teaser', 'emoji', 'think'].forEach((k) => need(str(s[k]), `${w}: missing ${k}`));
    need(Array.isArray(s.paragraphs) && s.paragraphs.length >= 3 && s.paragraphs.length <= 6, `${w}: need 3 to 6 paragraphs`);
    (s.paragraphs || []).forEach((p, j) => {
      need(str(p) && p.length <= 600, `${w}: paragraph ${j + 1} empty or too long`);
      need((p.match(/\[\[/g) || []).length === (p.match(/\]\]/g) || []).length, `${w}: paragraph ${j + 1} has unbalanced [[ ]]`);
      need(!/<[a-z/]/i.test(p), `${w}: paragraph ${j + 1} must not contain HTML`);
    });
    const taps = [...(s.paragraphs || []).join(' ').matchAll(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g)];
    need(taps.length >= 2 && taps.length <= 6, `${w}: use 2 to 6 [[word]] tap words (has ${taps.length})`);
    const words = s.words || {};
    taps.forEach(([, shown, key]) => {
      const k = key || shown, x = words[k];
      need(x && str(x.ko) && str(x.en) && str(x.example), `${w}: tap word "${shown}" needs a words["${k}"] entry with ko, en and example`);
    });
    const id = s.idea;
    need(id && /^[a-z0-9-]{2,60}$/.test(id.id || '') && str(id.title) && Array.isArray(id.text) && id.text.length >= 1, `${w}: idea needs id, title and text[]`);
    const a = id?.activity;
    if (a) {
      need(['sort', 'truefalse', 'order'].includes(a.type), `${w}: activity type must be sort, truefalse or order`);
      need(str(a.prompt), `${w}: activity needs a prompt`);
      need(Array.isArray(a.items) && a.items.length >= 3 && a.items.length <= 6, `${w}: activity needs 3 to 6 items`);
      if (a.type === 'sort') {
        need(Array.isArray(a.choices) && a.choices.length >= 2 && a.choices.length <= 3, `${w}: sort needs 2-3 choices`);
        (a.items || []).forEach((it, j) => need(str(it.text) && (a.choices || []).includes(it.answer), `${w}: sort item ${j + 1} answer must be one of the choices`));
      }
      if (a.type === 'truefalse') (a.items || []).forEach((it, j) => need(str(it.text) && typeof it.answer === 'boolean', `${w}: truefalse item ${j + 1} needs text and true/false answer`));
      if (a.type === 'order') (a.items || []).forEach((it, j) => need(str(it), `${w}: order item ${j + 1} must be text (list them in the right order)`));
    }
    need(Array.isArray(s.quiz) && s.quiz.length === 3, `${w}: need exactly 3 quiz questions`);
    (s.quiz || []).forEach((q, j) => {
      need(str(q.q) && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4, `${w}: quiz ${j + 1} needs a question and 2-4 options`);
      need(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.options || []).length, `${w}: quiz ${j + 1} answer must be an option index`);
      need(str(q.why), `${w}: quiz ${j + 1} needs a why`);
    });
    need(Array.isArray(s.sources) && s.sources.length >= 1 && s.sources.every((x) => str(x.name) && /^https:\/\//.test(x.url || '')), `${w}: need sources with name and https url`);
  });
  need(e.word && str(e.word.word) && str(e.word.meaning), 'word of the day needs word and meaning');
  need(e.fact && str(e.fact.text), 'fun fact needs text');
  return errs;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = process.argv[2];
  if (!f) { console.error('usage: node scripts/validate.mjs <edition.json>'); process.exit(2); }
  const errs = validate(JSON.parse(readFileSync(f, 'utf8')));
  if (errs.length) { console.error('Problems:\n- ' + errs.join('\n- ')); process.exit(1); }
  console.log('OK: ' + f);
}
