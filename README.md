# Kurukshetra

A browser action RPG set in the age of the Mahabharata.

- Stage 1: movement, combat, day and night, weather.
- Stage 2: a living village. Twelve villagers with daily routines, handwritten talk, shops with moving prices, weapons and armour, six kinds of job, cattle raids on certain days, three save slots.
- Stage 3: Agyaat Varsh. A story in five chapters, told in Roman Hindi. Choices change who trusts you, who fights beside you and how it ends; losing carries the story on. Five side stories, scenes with a moving camera, a journal, rest at any safe hour, and weapons that can be put away.

Controls: WASD move, mouse aim and strike, right click block, Space dodge, E speak or use, Q eat, 1 to 4 weapons, X put away or draw, T rest, J Katha (journal), M map, B bag, L read talk again, Esc pause. In talk: Space for the next line, hold it to go fast.

- `npm install`, then `npm run dev` to play, `npm test` for the rules tests, `npm run build` for `dist/`.
- `src/sim` holds the rules (no graphics, fixed 60 steps a second), `src/render` the picture, `src/audio` the synthesised sound, `src/ui` the overlay.
- `tools/*.py` build every model with Blender: `BLENDER=/path/to/blender tools/run.sh`.
- `src/sim/life.ts` runs the village; `people.ts`, `talk.ts`, `goods.ts` and `jobs.ts` beside it hold the villagers, words, trade and work.
- `src/sim/story.ts` is the quest engine and `scene.ts` the dialogue engine; the five chapters are written in `chapters.ts`, `chapters2.ts` and `chapters3.ts`.
- `test/story.ts` plays the whole story with any set of answers; `test/story.test.ts` also checks every side story branch and the vocabulary (no Persian, Arabic or English words in talk).
- `test/week.ts` is a virtual player that lives whole weeks through the same inputs a person has.
- `npx tsx test/balance.ts` lets bots play all raids with each weapon.
