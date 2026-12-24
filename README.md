# Kurukshetra

A browser action RPG set in the age of the Mahabharata.

Your village on the border is burned and your little brother Aruna is taken. Go and bring him home. The story is planned in five chapters; Chapter 1, "Agni", is ready to play.

- Six parts, each a different activity with one clear rule: a foot race, a first fight, saving five people from a burning village in two minutes, a bigger fight in the square, a chase on foot, and a cart that must not tip over. A lost part starts again at once.
- A spoken line stays for one minute, or until Space is pressed. Nothing can hurt you and no clock runs while people talk.
- Choose a face, skin, hair, beard and tilak. Clothes come in six pieces (head, shoulder cloth, armour, dhoti, arms, feet) that can be mixed and dyed. You start in a torn dhoti.
- Two languages: simple English and Hindi in Devanagari. Switch on the title screen or in Settings.

Controls: WASD or arrows move, mouse aim, left click hit (hold for a strong hit), right click block, Space dodge, jump or next line, E pick up, Q medicine, C clothes, Esc pause and settings.

- `npm install`, then `npm run dev` to play, `npm test` for the rules tests, `npm run build` for `dist/`.
- `src/sim` holds the rules (no graphics, fixed 60 steps a second), `src/render` the picture, `src/audio` the sound (made by code, plus a few recorded voices, cows and fire), `src/ui` the overlay.
- `tools/*.py` build every model with Blender: `BLENDER=/path/to/blender tools/run.sh`.
- `src/sim/agni.ts` runs Chapter 1, `crowd.ts` the villagers and cows in the burning village, `road.ts` the race, chase and cart, `look.ts` the clothes; every word on screen is in `src/text.ts` in both languages.
- `sounds/` holds the recordings, all CC0 and by real people; see `sounds/CREDITS.md`. `tools/pack.mjs` packs them with the models.
- `test/hero.ts` is a virtual player; `test/agni.test.ts` uses it to win, lose and retry every part and to check the pace.
- The village life (`life.ts`, `people.ts`, `talk.ts`, `goods.ts`, `jobs.ts`) and the older story (`story.ts`, `scene.ts`, `chapters*.ts`) are kept with their tests. Village life will be used again in later chapters; neither is reachable in the game now.
