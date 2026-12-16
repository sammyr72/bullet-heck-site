# Bullet Heck website

The public site and privacy policy for Bullet Heck, a mixed-reality game for Meta Quest by Baglunch Games.

Plain files with no build step. GitHub Pages serves them from the root of `main`.

| File | What it is |
|---|---|
| `index.html` | The home page |
| `privacy.html` | The privacy policy. Its address goes in the Meta dashboard, so don't rename it |
| `styles.css`, `app.js` | The look, and the small working table at the top |
| `img/`, `og.jpg`, `icon.png` | Pictures rendered from the game |
| `fonts/` | Overpass, served from here so visitors' browsers contact nobody else (licence in `OFL.txt`) |

## When the store page is live

Paste its address into `STORE_URL` at the top of `app.js`. The button changes from "Coming to Meta Quest" to a link.

## When the game changes

`privacy.html` describes what the game does today. Update it, and its date, **before** releasing a version that adds any of these: online play, accounts, leaderboards, saved scores, purchases, adverts, analytics, the microphone, hand tracking, or room scanning.

Keep the SRD 5.2.1 credit in the footer exactly as it is. The licence for the monsters requires it.
