# +One

[Play +One](https://fabian-juenemann.github.io/plus-one/) · [Play locally](#play-locally) · [Add music](werkzeuge/YOUR-MUSIC.md) · [GitHub Pages](docs/PAGES.md) · [Credits](#credits) · [Deutsch](README.de.md)

![Waterbridge from the DJ booth with English typing cues and a US keyboard](docs/waterbridge.png)

**Learn to touch type while you DJ.** Start with your index fingers on F and J. As you learn the keyboard, you take your crew from a party behind a barn to the biggest dance floors in town. Each keystroke shapes the lighting. Finish a phrase to cue an effect or bring in the next record.

English and German · QWERTY and QWERTZ · 12 rooms · Desktop browser and keyboard

**Free for anyone learning to touch type. For non-commercial use only with the included media.**

> **Flashing lights**
>
> Flashing lights and quick contrast changes may trigger seizures in people with photosensitive epilepsy. If you are sensitive to these effects, please do not play. Even the softer setting can include rapid brightness changes.

The game opens in English. Press **F2** to switch to German. Your browser remembers the language you choose. Changing the language keeps your keyboard layout and progress intact.

| Choose a mode | Your first steps |
|---|---|
| **Story** · recommended for learning | Press Enter. Your first key in the dream is F. After you wake up, soundcheck guides your fingers to the home row. Play with your crew behind the barn and earn your first invitation. |
| **Free play** · for exploring | Press F, then Enter. Try any of the twelve rooms. Your story progress stays intact. |

Preview both records before choosing one. **Esc** pauses and takes you back one step at a time. **F4** opens the credits and **F9** switches to softer lights.

**3D graphics** defaults to Auto on a new device. It fits the full scene to your window and adjusts the rendering resolution to aim for 30 FPS. If you already chose a fixed resolution, select **Settings → 3D graphics → Auto** before entering a room.

## Play locally

Clone the repository or extract the source ZIP. The game data is already in `media/`. Open a terminal next to `package.json`. Use Node.js 24.19.0 and npm.

```sh
npm ci --no-audit --no-fund --ignore-scripts
npm run dev
```

Paste the displayed URL `http://127.0.0.1:51866/plus-one/` into a new tab’s address bar and keep the terminal open. Your browser needs WebGL 2 with `EXT_texture_compression_bptc` and vertex texture access. Each room loads as you enter. Your progress stays in this browser profile. Back it up with F8 on the main menu before changing your device, profile or site address.

**Privacy** · No game account is needed. The game stores your progress in this browser and lets you export it as a file. The online version is hosted by GitHub Pages. See [GitHub’s privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

## Make your own version

Change the German and English labels for `start.hilfe` in [sprache.js](web/anfang/sprache.js). Press Ctrl+C, restart `npm run dev` and reload the page. Press F2 to see both versions. The preview reads the media in place.

| What would you like to change? | Start here |
|---|---|
| Menu, soundcheck, lights or the first pair of records | [Four examples](docs/REMIX.md) |
| Add recordings and choose their rooms | [Import music](werkzeuge/YOUR-MUSIC.md) |
| Game architecture and the scope of the 3D data | [Developer guide](docs/DEVELOPMENT.md) |
| Build, check and publish your own site | [GitHub Pages](docs/PAGES.md) |

To build a complete site in a fresh checkout, allow about 760 MB of additional space.

```sh
npm run build
npm test
npm start
```

Tests require an up-to-date default build in `ausgabe/` and free ports 51935 and 51936.

The build writes to a new `ausgabe/` folder. Use [separate output folders](docs/REMIX.md) for additional builds.

## Credits

+One is a free, noncommercial typing game. Its story is fictional. Its locations and characters are artistic interpretations of club culture. The project is independent of the clubs it depicts.

- **Game code** · [GNU GPLv3](LICENSE) for our original code. Use the source and build instructions for the matching edition.
- **3D models, graphics and comics** · [CC BY-NC 4.0](licenses/CC-BY-NC-4.0.txt) for original artwork by the Plus One project team. For non-commercial reuse, credit the creators, link to the source and licence and identify changes.
- **Salt Engine** · [Apache 2.0](licenses/Apache-2.0.txt). See [notices and changes](licenses/Salt-Engine.txt) and [other components](NOTICE.txt).
- The [music credits](docs/MUSIC.md) list the recordings and their individual terms. There are 58 tracks for DJ sets and one more recording on the courtyard radio. Credit 35 has no audio file or preview.
- [Artwork, models and sound effects](docs/MEDIA.md) have separate terms. That includes media embedded in source files.

**Recording credits** · The source listed for [Qayllakuy](https://archive.org/metadata/Ayqix-Tarpuymita) is the Internet Archive edition under CC BY-NC-SA 2.5 AR. Other releases can carry different terms. See [credit 49](docs/MUSIC.md#49--qayllakuy) for the source file and the separate label listing.

**Before sharing** a copy, clear outstanding rights for your intended use. This includes sites where visitors play for free. Passing the technical checks does not grant permission to publish.
