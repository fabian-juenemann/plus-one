# Remix the game

[Deutsch](ANPASSEN.md) · [Overview](../README.md)

Open a terminal next to `package.json`. Use Node.js 24.19.0. Run `npm ci --no-audit --no-fund` once. The media are already included. Back up your game with F8.

Try **one** change first. Save the file and run these three commands in order. Stop if a command reports an error.

```sh
node build.mjs probe1
node tools/check.mjs probe1
node tools/server.mjs probe1 --port 51867 --pfad /probe1/
```

Paste the displayed URL `http://127.0.0.1:51867/probe1/` into a new tab’s address bar. The separate port and path keep your test apart from your usual save. Leave the terminal open. Press Ctrl+C to stop the server. For your next build, replace `probe1` with `probe2` in all three commands and in the address. Each build needs an unused output folder. Keep editing the source files in `web/` and `src/`. With the original music selection the check reports 12 rooms and 60 catalogue entries. Check the effect of your edit in the game.

## Rename a button

Open [web/anfang/sprache.js](../web/anfang/sprache.js). Replace `'start.hilfe': ['Hilfe', 'Help']` with `'start.hilfe': ['Tipps', 'Tips']`. Keep the trailing comma and leave the separate `kontext.start.hilfe` entry alone. Press F2 in the main menu to switch between “Tipps” and “Tips”.

## Let the right index finger go first

Open [src/spiel/anfang/grundkurs.js](../src/spiel/anfang/grundkurs.js). Under `j` in `LEKTIONEN_DE`, replace `['ffjj', 'Erst zweimal links F, dann zweimal rechts J.']` with `['jjff', 'Erst zweimal rechts J, dann zweimal links F.']`. Under `j` in `HINWEISE_EN`, replace `Two taps on F, then two on J.` with `Two taps on J, then two on F.`. Both keyboard layouts share this exercise. Start the first guided night with a fresh profile. In the J lesson, `jjjj` should lead to `jjff`. Check the typing line itself. The console often shows a general finger placement tip here. Keep the line length and use only keys already taught. Introducing a new key can cause the game to substitute exercises for the entire lesson.

## Give the Barn lanterns a redder glow

Open [src/spiel/licht/barn.js](../src/spiel/licht/barn.js) and change only `PAPIER = [1, .60, .30]` to `PAPIER = [1, .42, .30]`. The numbers stand for red, green and blue. You are lowering the green component. The string lights keep their own colour. Compare the paper lanterns while they are lit at the same point in the night. Leave the flashing light safeguards and timing unchanged.

## Add your own record

Choose a recording you have permission to process. Follow [Your Music](../werkzeuge/YOUR-MUSIC.md) to set up Python 3.10 or later, NumPy and FFmpeg with `libopus`. Run `python werkzeuge/platte.py`. The English guide translates the German prompts. Pick room `1` for Behind the Barn. Enter your track title, artist, timing and permission details. Choose `mein-set` as the new output folder. Review the summary before typing `ja` to confirm. The importer builds the site and saves the extra record in `platten/` for future builds.

**Where is my record?** `npm start` serves `ausgabe/`, which may still contain your earlier build. Stop the previous server with Ctrl+C. Check and serve the folder you chose during import. If you named it `my-set`, replace `mein-set` in the commands and the address below with `my-set`.

This test runs only on your computer. The `mein-set/` folder contains the whole site, including your recording. This example name is excluded by `.gitignore`. Keep it separate when copying the source files.

```sh
node tools/check.mjs mein-set
node tools/server.mjs mein-set --port 51867 --pfad /mein-set/
```

Paste the displayed URL `http://127.0.0.1:51867/mein-set/` into a new tab’s address bar. With one additional recording the check should report 65 catalogue entries and 63 regular floor tracks. Start a new set at Behind the Barn. If needed, use **More records** or **Page Down**. Preview your record, play it and check the title and artist via F4. Read the [rights notice](../NOTICE.txt) before sharing.
