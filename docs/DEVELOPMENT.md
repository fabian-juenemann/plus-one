# Developing +One

[Deutsch](ENTWICKLUNG.md) · [Overview](../README.md) · [Examples](REMIX.md)

## Start editing

Install once with `npm ci --no-audit --no-fund --ignore-scripts`. Run `npm run dev` after each change. The server listens only on this computer and reads scripts and music at startup. Stop with Ctrl+C. Use `npm run dev -- --port 51867 --pfad /probe/` for an independent preview with separate browser storage.

| What to change | Where to start |
|---|---|
| From the main menu to the set | [Lobby](../web/anfang/vorraum.js), [game](../src/spiel/spiel.js) |
| Touch typing | [Soundcheck](../src/spiel/anfang/grundkurs.js), [learning](../src/spiel/kern/lernen/lernen.js), [adaptation](../src/spiel/kern/lernen/adaptiv.js) |
| Invitations and story | [Career](../src/spiel/kern/karriere.js), [comic](../web/anfang/roman.js) |
| How a track reaches the decks | [Record selection and loading](../src/spiel/musik/koffer.js), [decoding](../src/spiel/musik/tonladen.js), [deck](../src/spiel/musik/deck.js), [mixer](../src/spiel/musik/mischer.js), [timing](../src/spiel/musik/tonregie.js) |
| Lights and crowd | [Barn lights](../src/spiel/licht/barn.js), [dancers](../src/szene/publikumhand.mjs), [Salt](../src/salt/engine/) |
| Project path | [Build](../build.mjs), [site](../website.mjs), [preview](../tools/dev.mjs) |

**Two audio paths.** The menu uses modules in `web/musik/`. The set loads its own bundle from `src/spiel/`. Check both paths when editing decks, mixing or EQ. The [preview](../web/anfang/plattenprobe.js) plays a short excerpt. In a live set the final key of a transition must hand the music over to the next prepared record.

## Media and 3D

`media/` contains the runtime data for a complete build. See [Rombus](../media/raeume/rombus/raum.json) and its adjacent geometry, materials and lighting layers. [Dancers](../media/personen/) use descriptors, binary data and textures. The required Salt modules are included.

You can change crowd placement, colours, materials, movement, music, typing lessons and story code. Meshes and lighting layers are browser exports. Original modelling projects, studio recordings and the tools for baking room lighting are outside this repository. Keep your originals when creating new 3D content. Update descriptors and credits with the files.

## Add a record

Follow [Your Music](../werkzeuge/YOUR-MUSIC.md). The importer stores contributions in `platten/`. Both the preview and future builds pick them up. Check preview, handover, menu return, levels and F4 credits. You can import your own stereo mix or three aligned stems. Only the importer requires Python, NumPy and FFmpeg.

`platten/` stays local by default. To share a cleared contribution in your own copy, review the individual folder, credits and permissions. If using Git, explicitly include only that reviewed contribution and check the staged files. A local build alone does not update your GitHub copy.

## Tests

In a fresh checkout run `npm run build` then `npm test`. Checks include file lists, name collisions, licence texts, catalogue entries, rooms and keyboard variants. The HTTP tests run both servers briefly on ports 51935 and 51936 and include invalid requests. Use new output folders such as `probe1` for further builds, as shown in [Examples](REMIX.md).

Play a story start and a free set. Change language, keyboard and lights. Leave the room and return to check the dancers in the front rows. Test F8 in a fresh profile. Structural tests do not establish frame rate or rights to share new content.
