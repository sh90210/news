# How each day's paper is made

The Theo Times has no server and no API key. A scheduled task in Claude writes each paper,
Sung approves it, and only then is it published to this repo (GitHub Pages serves it).

## 1. Writing the draft (scheduled task "Theo Times daily paper", every evening at 10 PM KST)

Write **tomorrow's** paper (date = tomorrow in Asia/Seoul).

**Mix (Sung's rule: always exactly 4 stories)**
- 1 **money** story (section `Money`, or `경제` in Korean): money, prices, saving, jobs, trade, companies.
  Explain the idea behind it simply (supply and demand, interest, why prices go up).
- 1 **sports** story (section `Sports`, or `스포츠` in Korean). Soccer is Theo's favourite, but any
  sport is fine when it's the better story.
- 2 more stories you pick from the day's news, from any other sections: Nature, Science, Space,
  Earth, Weather, World, Korea, Culture, Tech, Health (자연, 과학, 우주, 지구, 날씨, 세계, 한국, 문화,
  기술, 건강).
- Always 2 in English from English-language sources and 2 in Korean from Korean-language sources.
  Money and sports can be in either language; order the four EN, KO, EN, KO.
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
- Mark 2 to 6 hard words with `[[word]]`. They show in bold, and a tap opens a word card. Every
  marked word needs an entry in the story's `words` list:
  ```json
  "words": {
    "species": { "word": "species", "say": "SPEE-sheez",
      "ko": "종: 생김새가 비슷하고 서로 새끼를 낳을 수 있는 생물의 무리",
      "en": "A group of living things that are alike and can have babies together.",
      "example": "Lions and tigers are two different species." }
  }
  ```
  `ko` is the meaning in Korean, `en` the meaning in English (both short and simple for a
  9-year-old), and `example` is a new sentence of your own that uses the word, in the story's
  language. `say` (pronunciation) is for English words only. If the word in the text differs from
  the entry (plural, verb form), write `[[mammals|mammal]]`. `**bold**` is allowed for other key
  words. No HTML.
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
- Write the draft to a file in your own workspace, for example `draft.json`, and run
  `node scripts/validate.mjs draft.json` (from a clone of this repo). Fix every problem it lists.
- Save the validated draft, unchanged, to the project's memory at
  `/channel_private/news-drafts/YYYY-MM-DD.json` with `memory_write`, then read it back once to check
  it saved. This is the copy the morning publish uses: a scheduled run's workspace isn't kept, and
  `/mnt/project-files` isn't available to scheduled runs. If the save fails, say so in the message to
  Sung and list each story's source article, so the same paper can be rebuilt and checked after he
  approves.
- Do **not** publish, commit or push. The draft waits for Sung.

**Message to Sung** (short): the date, then each story as one line (EN/한, headline, one sentence on
what it's about, source name), the Big Ideas, and a closing question asking whether to publish it.

## 2. Publishing (only after Sung approves, in his own words)

1. Clone the repo: `git clone https://github.com/sh90210/news && cd news`.
2. Read `/channel_private/news-drafts/YYYY-MM-DD.json` with `memory_read`. Drop its first line
   (`[updated: …] [version: …]`) and write the rest, unchanged, to `draft.json` in the clone.
3. Run:
   ```
   node scripts/validate.mjs draft.json && node scripts/publish.mjs draft.json
   git add data && git commit -m "Paper for YYYY-MM-DD" && git push origin main
   ```
4. After the push, delete the memory copy with `memory_delete`, so drafts don't pile up.

If the memory copy is missing, rebuild the paper from the sources in the nightly message, validate
it, and publish it as above.

GitHub Pages updates within a couple of minutes. If Sung asks for a change, edit the draft, run the
validator again and show him the changed lines before publishing. If he doesn't approve, nothing is
published and the app keeps showing the last approved paper.
