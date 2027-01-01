# Your first record in +One

[Deutsch](EIGENE-MUSIK.md) · [Build and play](../README.md) · [Track credits](../docs/MUSIC.md)

You can add a stereo mix to one room or several. Choose a recording you have permission to use in the game. You'll need **4/4 time, a steady 120 to 170 BPM and at least 32 complete bars** after the first downbeat. The input can run up to 15 minutes. The converted mix must also fit within 8 MiB, so a long recording may need a shorter edit.

## Where your track goes

Your track joins the 58 playable records. All 60 original catalogue entries stay in place, including a courtyard radio track and one inactive entry without audio. Choose one or more of the twelve floors. Importing a track leaves existing records in place and the inactive entry unavailable.

The finished website, including your tracks, must stay below 950,000,000 bytes. If space is tight, try a shorter edit. Each new build includes earlier contributions from `platten/`.

## Set up once

Follow the [build instructions](../README.md) to install the project's Node.js dependencies. For the converter, install Python 3.10 or later and FFmpeg with the `libopus` encoder. Make sure both commands work in your terminal. Install NumPy in the Python environment you plan to use.

```sh
python --version
python -m pip install numpy
ffmpeg -version
node --version
```

If your system uses `py -3` on Windows or `python3` on macOS or Linux, use that command in place of `python` throughout. The converter works locally. Leave several GiB free for temporary audio files.

## Mark three points in your recording

Open the track in your usual player or audio editor. Write down the times from the beginning of the file. A time such as `01:12.500` means one minute and twelve and a half seconds. The converter accepts either a decimal point or a comma.

| Point | What to listen for | Why it matters |
| --- | --- | --- |
| First downbeat | Beat one of the first complete bar. Skip any opening sound that comes before it. | This sets the start of the beat grid. |
| Groove | A clear, steady passage with at least 16 bars ahead. | You hear four bars from here when you preview the record. |
| Peak | The downbeat where the track's high point begins. | Leave at least eight bars on either side. |

**If you don't know the BPM**, mark the first downbeat, count 16 full bars of four beats each, then mark the next downbeat. That's the start of bar 17. For example, from `00:02.375` to `00:32.375` you count 64 beats in 30 seconds, which gives 128 BPM. Check another downbeat near the end. If the grid drifts, use the exact tempo from your music project or prepare a fixed-tempo edit.

## Run the importer

Open a terminal in the project folder and run the following command.

```sh
python werkzeuge/platte.py
```

The prompts are in German. Use this table as you go. Press **Enter** after each answer.

| Prompt | What you enter |
| --- | --- |
| **Pfad deiner Aufnahme** | The path to your WAV, FLAC, MP3, Ogg or Opus file. Keep the original outside `web/` and `media/`. |
| **Titel** and **Künstlername** | The track title and artist name to display. Use up to 96 characters each, without slashes or angle brackets. |
| **Welche Räume** | One room number or a comma-separated selection. For example, `1, 6` adds your track to Barn and Trezor. |
| **Wann beginnt die erste Eins?** | Your first downbeat time. Press Enter for `00:00` if it falls at the very start. |
| **BPM** | The exact tempo. If you leave it blank, enter the start time of bar 17 at **Zeit am Anfang des 17. Takts?** |
| **Wann trägt der Beat** and **Wo setzt der Höhepunkt ein?** | Your groove time, then your peak time. Use minutes and seconds with a colon. A plain integer here means a bar index, with the first full bar numbered **0**. |
| **Lizenz oder Nutzungserlaubnis** | The licence or permission that actually applies to this recording. This is required and will appear in the credits. Use up to 180 characters. |
| **Öffentliche HTTPS-Quelle** | An optional public HTTPS link without login details or query parameters. Leave it blank if you have no public source. |
| **Weitere Nennung** | Any additional credit you need. Keep private details and local file paths out of the credits. |
| **Neuer Ordner** | An unused name for the finished site, such as `my-set`. Stick to letters A to Z, digits, hyphens and underscores. |

Review the summary before you confirm. **Benötigte Spieldauer mindestens** means the minimum length your recording needs. The importer rounds your groove and peak times to the nearest bar, choosing the later bar in a tie. Check the times, rooms and credits. If you're authorised to process the recording and want to proceed, type `ja`. Type `nein` to stop, or press **Ctrl+C** before confirming.

## Hear it in the game

The importer keeps the converted track under `platten/` for future builds. It leaves the base catalogue in `media/` intact. The website contains a playable copy of your track, so check permission for the composition, recording, samples, edits and intended distribution before sharing it. Your confirmation covers processing the recording. The importer’s Apache 2.0 licence covers the standalone tool. Your recording retains its own terms.

If you chose `my-set`, stop any previous local server and run this command.

```sh
node tools/server.mjs ./my-set
```

Open the address in the terminal. Start a **new set** in one of the rooms you chose. If your record isn't in the opening pair, choose **More records** or press **Page Down**. Use **Page Up** to go back. A room with only one eligible opening track skips the two-record choice.

If you see a pair, preview both sides. Listen again at the deck and check the downbeat, bass, peak and transition to the next record. Open **Sources & licenses** with **F4** and check your credit.

## Try a different input

If the drum, bass and other controls bleed into one another, the stereo estimate may be the reason. You can give the converter three separate tracks, also called stems. Export all three from the same start point with exactly the same number of samples. Use 48 kHz PCM WAV. Drums and the remaining mix are stereo, and bass is mono.

```sh
python werkzeuge/platte.py --schlagzeug drums.wav --bass bass.wav --rest rest.wav
```

Both methods produce a single Opus mix with adjustable parts. The separate tracks give the converter better information about each part's contribution to the mix.

## If the import stops

- **Too little music after a marker.** Move the groove or peak earlier. The displayed minimum duration includes any time before the first downbeat.
- **Folder already exists.** Choose a fresh output name. Your previous site stays in its own folder.
- **Track ID already in use.** The same source data, title and artist produce the same ID even if you rename the file. For a deliberately separate version, add a unique ID such as `--id eigen-second-cut`.
- **The new track is missing.** Check the folder you started the server from. The default `npm start` serves `ausgabe/`, which may still be your earlier build.

Run `python werkzeuge/platte.py --help` for all options. With `--ohne-dialog`, supply all required settings on the command line. In that mode, use `--eigenmaterial` to give the same processing confirmation as the final prompt.
