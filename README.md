# Kurukshetra

A browser action RPG set in the age of the Mahabharata.

- Stage 1: movement, combat, day and night, weather.
- Stage 2: a living village. Twelve villagers with daily routines, handwritten talk, shops with moving prices, weapons and armour, six kinds of job, cattle raids on certain days, three save slots.

Controls: WASD move, mouse aim and strike, right click block, Space dodge, E speak or use, Q eat, 1 to 4 weapons, B bag, M map, J jobs, Esc pause.

- `npm install`, then `npm run dev` to play, `npm test` for the rules tests, `npm run build` for `dist/`.
- `src/sim` holds the rules (no graphics, fixed 60 steps a second), `src/render` the picture, `src/audio` the synthesised sound, `src/ui` the overlay.
- `tools/*.py` build every model with Blender: `BLENDER=/path/to/blender tools/run.sh`.
- `src/sim/life.ts` runs the village; `people.ts`, `talk.ts`, `goods.ts` and `jobs.ts` beside it hold the villagers, words, trade and work.
- `test/week.ts` is a virtual player that lives whole weeks through the same inputs a person has.
- `npx tsx test/balance.ts` lets bots play all raids with each weapon.
