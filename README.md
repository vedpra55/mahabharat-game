# Kurukshetra

A browser action RPG set in the age of the Mahabharata.

Your village on the border is burned and your little brother Aruna is taken. Go and bring him home. The story is planned in five chapters; Chapters 1, "Agni", 2, "Khoj", 3, "Viratnagar", 4, "Rangabhumi", and 5, "Go-haran", are all ready to play.

- Chapter 1: six parts, each a different activity with one clear rule: a foot race, a first fight, saving five people from a burning village in two minutes, a bigger fight in the square, a chase on foot, and a cart that must not tip over. A lost part starts again at once.
- Chapter 2: follow tracks through a wet forest before the rain, save a hunter girl and win a bow, creep through the raiders' camp at night, open three cages in two minutes and beat the camp chief, then ride out of the forest with riders behind you, up to the hill above the army.
- Chapter 3: chase a thief through the market and over the roofs, earn 200 coins in one day at three jobs (a wild horse, an arrow bet, the cook's pots), buy clothes or a saddle, guard your horse for a night, win a three-round horse race against five riders, and calm a mad elephant. The market, the race road, the crowd and the riders change with every try.
- Chapter 4: the king's contest at the festival of Brahma. Learn to wrestle from Ballav, shoot ten arrows at targets that stand, roll, swing and end with the eye of a turning fish, throw the giant Jimuta, win three sword matches, fight the man who wears your brother's amulet at sunset, and chase his chariot through the night rain. Each win gives one piece of the champion's dress. The arena follows the Mahabharata's own description: measured ground, worship first, a gem-covered royal hall, a ladies' hall, platforms and tents of the citizens, trumpets and drums.
- Chapter 5: the war for the king's cows. Put on armour and blow the conch, charge three walls of shields on a chariot, win a battle by doing three jobs in any order (take the hill of the archers, save Durjaya, set the cows free), hold the enemy back while Ballav breaks the king's chains, fight Ugrajit one last time, decide what happens to him, and go home with your brother.
- A spoken line stays for one minute, or until Space is pressed. Nothing can hurt you and no clock runs while people talk.
- Choose a face, skin, hair, beard and tilak. Clothes come in six pieces (head, shoulder cloth, armour, dhoti, arms, feet) that can be mixed and dyed. You start in a torn dhoti.
- Two languages: simple English and Hindi in Devanagari. Switch on the title screen or in Settings.

Controls: WASD or arrows move, mouse aim, left click hit (hold for a strong hit), right click block, Space dodge, jump or next line, S slide (thief chase), E pick up, Q medicine, F stick or bow, C clothes, Esc pause and settings. On a horse: it gallops, jumps and avoids things by itself; A and D turn, Space in time makes a great jump, left click pushes or hits a rider. On a wild animal and in wrestling: press the key you see.

- `npm install`, then `npm run dev` to play, `npm test` for the rules tests, `npm run build` for `dist/`.
- `src/sim` holds the rules (no graphics, fixed 60 steps a second), `src/render` the picture, `src/audio` the sound (music and weapons made by code, plus recorded voices, animals, forest, rain and camp), `src/ui` the overlay.
- `tools/*.py` build every model with Blender: `BLENDER=/path/to/blender tools/run.sh`.
- `src/sim/agni.ts` runs Chapter 1 `khoj.ts` Chapter 2 and `virat.ts` Chapter 3 (with `derby.ts` for the race and riding, `town.ts` for the city crowd), `ranga.ts` Chapter 4 (with `rangmap.ts` for the arena, `bout.ts` for wrestling, `rath.ts` for the chariot chase), `zones.ts` lays out the forest, the camp and the city (drawn by `src/render/zone.ts`), `crowd.ts` the villagers and cows in the burning village, `road.ts` the race, chase, cart, ride and hill, `look.ts` the clothes; every word on screen is in `src/text.ts` in both languages.
- `src/sim/gohar.ts` runs Chapter 5 (with `charge.ts` for the chariot and the shield walls and `yuddhmap.ts` for the gate and the battlefield). `src/render/yuddh.ts` draws the two armies: real fighters near you, hundreds of simple ones around them. `tools/yuddh.py` makes the models.
- `sounds/` holds the recordings, all CC0 and by real people; see `sounds/CREDITS.md`. `tools/pack.mjs` packs them with the models.
- `test/hero.ts` is a virtual player; `test/seeker.ts`, `test/contender.ts` and `test/champion.ts` are the ones for Chapters 2, 3 and 4. `test/agni.test.ts`, `test/khoj.test.ts`, `test/virat.test.ts` and `test/ranga.test.ts` use them to win, lose and retry every part. `test/warrior.ts` and `test/gohar.test.ts` do the same for Chapter 5.
- The village life (`life.ts`, `people.ts`, `talk.ts`, `goods.ts`, `jobs.ts`) and the older story (`story.ts`, `scene.ts`, `chapters*.ts`) are kept with their tests. Village life will be used again in later chapters; neither is reachable in the game now.
