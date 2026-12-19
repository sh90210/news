# How each day's paper is made

The Theo Times has no server and no API key. A scheduled task in Claude writes each paper,
Sung approves it, and only then is it published to this repo (GitHub Pages serves it).

## 1. Writing the draft (scheduled task "Theo Times daily paper", every evening at 7:37 PM KST)

Write **tomorrow's** paper (date = tomorrow in Asia/Seoul).

**Mix**
- 4 stories: 2 in English from English-language sources, 2 in Korean from Korean-language sources.
  Order them EN, KO, EN, KO.
- 4 different sections. Rotate through: Nature, Science, Space, Earth, Weather, World, Korea,
  Culture, Money, Tech, Sports, Health (Korean stories use Korean names: 자연, 과학, 우주, 지구, 날씨,
  세계, 한국, 문화, 경제, 기술, 스포츠, 건강). Across a week, include Money, World and Sports (soccer
  is Theo's favourite).
- Prefer news from the last 3 days. Look at the last few papers in `data/editions/` so topics
  and Big Ideas don't repeat.

**Sources to start from**
- English: BBC Newsround, Science News Explores, NASA, university news offices, AP or Reuters for
  big world events.
- Korean: 어린이동아, 어린이조선일보, 소년한국일보, 연합뉴스, 기상청 and regional papers.

**Keep it right for a 9-year-old**
- Skip crime, violence, deaths, accidents, scary health news and celebrity gossip.
- If a very big world event can't be skipped, tell it calmly the way Newsround does: what happened,
  who is helping, no frightening detail.
- Politics: no party fights. A story may explain how something works (elections, laws, trade) in a
  neutral way.
- No photos of real people. Stories use emoji in the picture band.

**Writing**
- Each story is written from one source article (a second source may confirm it). Use your own
  words; never copy sentences.
- 3rd-grade level. Short sentences. 4 or 5 paragraphs, each under about 60 words.
- Use metric units, Korean won and Korea time where it helps ("lighter than a 500-won coin").
- Mark 2 to 6 hard words as `[[word|meaning]]`. In English stories the meaning is Korean; in Korean
  stories it is English. `**bold**` is allowed. No HTML.
- **Big Idea**: the lasting concept behind the news (supply and demand, plate tectonics, air masses,
  what a species is...). 1 to 3 short paragraphs of school-level knowledge, plus one activity:
  - `sort`: 2 or 3 `choices`, 3 to 6 items each with an `answer` that is one of the choices.
  - `truefalse`: 3 to 6 items with `answer` true/false and a short `why`.
  - `order`: 3 to 6 steps listed in the correct order (the app shuffles them).
  If the same concept comes back, reuse its `id` so Theo's collection doesn't double up.
- **Quiz**: exactly 3 questions answered by the story, 3 options each, with a `why`. Vary where the
  right answer sits.
- **Think**: one open, friendly question ("What would you...").
- **Word of the day** (alternate English and Korean days) and **one fun fact**, both from that
  day's sources.

**Fact check (do this for every story)**
Compare every name, number, date and claim in the paragraphs and quiz with the source article.
If anything doesn't match, rewrite that story once. If it still doesn't match, drop it and pick a
different story.

**Output**
- Follow the shape of `data/editions/2026-12-19.json` exactly.
- Save the draft as `/mnt/project-files/news-drafts/YYYY-MM-DD.json`.
- Run `node scripts/validate.mjs /mnt/project-files/news-drafts/YYYY-MM-DD.json` (from a clone of
  this repo) and fix every problem it lists.
- Do **not** publish, commit or push. The draft waits for Sung.

**Message to Sung** (short): the date, then each story as one line (EN/한, headline, one sentence on
what it's about, source name), the Big Ideas, and a closing question asking whether to publish it.

## 2. Publishing (only after Sung approves, in his own words)

```
git clone https://github.com/sh90210/news && cd news
node scripts/publish.mjs /mnt/project-files/news-drafts/YYYY-MM-DD.json
git add data && git commit -m "Paper for YYYY-MM-DD" && git push origin main
```

GitHub Pages updates within a couple of minutes. If Sung asks for a change, edit the draft, run the
validator again and show him the changed lines before publishing. If he doesn't approve, nothing is
published and the app keeps showing the last approved paper.
