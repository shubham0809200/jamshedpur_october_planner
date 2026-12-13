# Jamshedpur Weekend Planner

A small offline-friendly HTML/CSS/JS project for planning weekends in Jamshedpur, one month at a time.

## Run
Open `index.html` in Chrome/Safari/Edge, or host it (e.g. GitHub Pages).

No build step and no server required.

## Password lock
All plans are encrypted in `plans.enc.js` (AES-256-GCM, key from PBKDF2-SHA256 over both passwords).
The page asks for **password 1 and password 2, in that order**. Without both, the data can't be read, even from the source code.

- After unlocking, the page stays open on normal reloads (the key is kept in this browser's localStorage).
- A **hard refresh** (Cmd/Ctrl+Shift+R) locks it again. This needs the page served over http(s) (e.g. GitHub Pages); when opened as a local file it stays open until you press **🔒 Lock** in the footer.
- Plain-text plans live in `private/months/` and are git-ignored. Keep a backup of that folder — it's the only readable copy.

## Editing plans / adding a month
1. Edit a file in `private/months/`, or copy `private/months/_template.js` to e.g. `private/months/2027-04.js`.
2. Re-encrypt (asks for both passwords):

```bash
node tools/encrypt.mjs
```

3. Commit `plans.enc.js`. Once there are two or more months, a month picker appears above the week tabs.

## Features
- Switch between months; each month has its own budget, weeks and progress.
- Select each weekend/day.
- Step-by-step itinerary starting from Dimna.
- Walking segments and approximate pacing.
- "Open in Maps" buttons using Google Maps links.
- Check off completed steps.
- Progress is saved in browser localStorage.
- Alcohol-free plans.
- Budget target shown per day.
- Mobile-friendly layout.

## Notes
- Walking distances are intentionally approximate. Use the Maps button and choose a safe pedestrian route.
- Do not force a 5 km walk if your body is not comfortable with it.
- Event details can change; check the event page before leaving.
