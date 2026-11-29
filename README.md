# Christmas After Dark 🎄🔎 — a daily Christmas mystery for Reddit

Every night at midnight something precious disappears in a little Christmas town: the Christmas Star, the Golden Bell, Grandma Pearl's gingerbread recipe… Five townsfolk were out in the snow. One of them took it and hid it somewhere in town. **The whole community gets the same case, and every player is the detective.**

## How to play

1. **Read the case:** what was stolen, and the five suspects. Each suspect has a coat colour, boots, a hat and a height.
2. **Search the town:** Christmas Square, the Toy Store, the Train Station, the Frozen Bridge and Santa's Workshop. Tap the glowing 🔍 spots to find clues (and sometimes a hidden Christmas collectible).
3. **Deduce:** every clue rules something out ("zigzag footprints", "nobody in a top hat", "Clara was with me all night", "the glitter trail leads to the Square or the Workshop"…). In the case file, tap a suspect to cross them out.
4. **Accuse:** choose **who** did it and **where** the object is hidden. You have **3 accusations**, with honest feedback ("right person, wrong place").
5. **The reveal:** a spotlight on the culprit, your points, rank, streak and how the case cracks.

**Win:** the right person and place within 3 accusations (1000 points, −300 per wrong accusation, +100 for the hidden collectible). **Lose:** three wrong accusations close the case and reset your streak.

## Solved together

- **Private witness tips.** Every player gets a different secret tip. Share yours on the **Investigation Board**; it is also posted in the comments (only when you press the button). Nobody needs a tip to solve the case, but tips are real shortcuts, so players help each other.
- **Town Suspicion meter.** Mark your hunch and see, live, who the town suspects. Hunches stop counting once you accuse, and the crowd can be wrong.
- **Live counters, a nightly leaderboard, spoiler-free result sharing.**
- **Streak badges:** 2 nights ❄️ Snowflake, 5 🔎 Christmas Detective, 7 🔔 Golden Bell, 14 🕵️ Master Investigator, 24 🎄 Christmas Hero (shown as user flair). **12 collectibles** to find over the season.

## Fair every night

- Each case is generated from the date, then a **solver proves** that the clues leave **exactly one thief and one hiding place**, that you must combine at least three clues (no two clues give it away), and that every clue matters.
- Suspects are lookalikes that share traits with the thief, so guessing doesn't work.
- The answer never reaches the page before you finish; **the server checks and counts every accusation**.

## Tech

Devvit Web, React 19, Tailwind 4, Vite, Hono, TypeScript. Redis (accusations, results, hunches, tips, leaderboard, streaks, collections), Realtime (live suspicion meter, tips and counters), Scheduler (a new case post every night), install trigger, moderator menu, user actions only on a button press. All art is hand-drawn SVG in code (no image files), so the feed post loads fast. Sound is synthesised and off by default.

Font: Mountains of Christmas (Apache 2.0, `public/fonts/LICENSE-MountainsofChristmas.txt`).

## Fetch Domains

None. No external requests and no AI at runtime.

## For moderators

Install the app and tonight's case is posted automatically; a new one is posted every night. Subreddit menu: **After Dark: post tonight's case**.

## Development

```bash
npm install
npm run test:unit   # 12 engine + server tests
npm run dev         # playtest on Reddit
```

## Licence

MIT. Built from Reddit's devvit-template-react (BSD-3-Clause).
