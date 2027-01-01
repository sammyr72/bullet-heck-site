# Gib Jam website

The public site and privacy policy for Gib Jam, a mixed-reality game for Meta Quest by Baglunch Games.

The game was called Bullet Heck until 22 December 2026. This repository and its web address keep the old name on purpose: Meta may already hold the address of the privacy policy, so don't rename either.

Plain files with no build step. GitHub Pages serves them from the root of `main`.

| File | What it is |
|---|---|
| `index.html` | The home page |
| `privacy.html` | The privacy policy. Its address goes in the Meta dashboard, so don't rename it |
| `styles.css`, `app.js` | The look, and the small working table at the top |
| `img/`, `og.jpg`, `icon.png` | Pictures from the game (see below) |
| `fonts/` | Overpass, served from here so visitors' browsers contact nobody else (licence in `OFL.txt`) |

## When the store page is live

Paste its address into `STORE_URL` at the top of `app.js`. The button changes from "Coming to Meta Quest" to a link.

## When the game changes

`privacy.html` describes what the game does today. Update it, and its date, **before** releasing a version that adds any of these: online play, accounts, leaderboards, saved scores, purchases, adverts, analytics, the microphone, hand tracking, or reading the headset's saved room layout.

The policy also says exactly what the game measures (the table, and the size of the room for its echoes), that it is kept in memory only, what is in the one file saved on the headset, and which two lines go into the headset's log. If the game starts to measure, keep, log or send anything else, or Meta's or Unity's packages change what they report, change the policy first.

`index.html` counts things: 24 enemies above ground, 28 guns (14 everyday, 8 in the dungeon, 6 below it), 20 super weapons, three acts, eleven floors. What is under the eleventh floor is kept a secret on purpose: no names and no pictures. Check them against the game's own design document.

## Pictures

The dungeon, the acts and the map are from 0.3.1 to 0.4.0. Everything else is from 0.3.0 and has the same models and skins. The monsters and the suit are cut out of the test line-ups, so they look soft on sharp screens. Proper renders on a transparent background at two or three times the size would be better, and so would footage from a headset.

Follow Meta's store rules in any new picture: blood in moderation, no innards and no severed heads.

`img/table.webp` is the sprite sheet for the small table at the top. The position of each figure in it is listed in `app.js`.

## Credit

Keep the SRD 5.2.1 credit in the footer exactly as it is. The licence for the monsters requires it.
