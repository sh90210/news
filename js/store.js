// Everything Theo does is kept on this device only (localStorage). No sign-in, no server.
const KEY = 'theo-times-v1';

const blank = () => ({ coins: 0, playDays: [], stories: {}, ideas: {}, think: {}, hidden: [], bonus: {} });

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    return Object.assign(blank(), JSON.parse(raw));
  } catch (e) {
    return blank();
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

export function localDate(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const store = {
  get: () => state,
  coins: () => state.coins,
  addCoins(n) { state.coins += n; save(); },
  story(date, id) {
    const k = `${date}/${id}`;
    if (!state.stories[k]) state.stories[k] = { quiz: {}, quizDone: false, right: 0, act: false };
    return state.stories[k];
  },
  saveStory() { save(); },
  markPlayed() {
    const t = localDate();
    if (!state.playDays.includes(t)) { state.playDays.push(t); state.playDays = state.playDays.slice(-400); save(); }
  },
  streak() {
    const days = new Set(state.playDays);
    const d = new Date();
    if (!days.has(localDate(d))) d.setDate(d.getDate() - 1); // yesterday still counts until today is played
    let n = 0;
    while (days.has(localDate(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  collectIdea(idea, date, storyId, lang, words) {
    if (!idea || !idea.id || state.ideas[idea.id]) return false;
    const used = {};
    (idea.text || []).join(' ').replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, w, k) => { const key = (k && words?.[k]) ? k : w; if (words?.[key]) used[key] = words[key]; });
    state.ideas[idea.id] = { title: idea.title, text: idea.text, date, storyId, lang, words: used };
    save();
    return true;
  },
  setThink(date, id, text) {
    state.think[`${date}/${id}`] = text; save();
  },
  think: (date, id) => state.think[`${date}/${id}`] || '',
  isHidden: (date, id) => state.hidden.includes(`${date}/${id}`),
  setHidden(date, id, on) {
    const k = `${date}/${id}`;
    state.hidden = state.hidden.filter((x) => x !== k);
    if (on) state.hidden.push(k);
    save();
  },
  bonusOnce(key) {
    if (state.bonus[key]) return false;
    state.bonus[key] = true; save(); return true;
  },
  reset() { state = blank(); save(); },
};
