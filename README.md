# Kurukshetra

A browser action RPG set in the age of the Mahabharata. Stage 1: movement, combat, day and night, weather.

- `npm install`, then `npm run dev` to play, `npm test` for the rules tests, `npm run build` for `dist/`.
- `src/sim` holds the rules (no graphics, fixed 60 steps a second), `src/render` the picture, `src/audio` the synthesised sound, `src/ui` the overlay.
- `tools/*.py` build every model with Blender: `BLENDER=/path/to/blender tools/run.sh`.
- `npx tsx test/balance.ts` lets bots play all raids with each weapon.
