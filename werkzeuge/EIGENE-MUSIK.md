# Deine erste eigene Platte

Du brauchst eine Aufnahme, die du im Spiel verwenden darfst. Ein Stereomix reicht. Am besten eignet sich ein Stück im Viervierteltakt mit gleichbleibendem Tempo von 120 bis 170 BPM, mindestens 32 vollständigen Takten und höchstens 15 Minuten Laufzeit.

## Wo deine Aufnahme landet

Deine Platte ergänzt die 58 spielbaren Titel. Die 60 vorhandenen Registerplätze bleiben erhalten, darunter ein Radiotitel im Hof und ein inaktiver Eintrag ohne Aufnahme. Wähle einen oder mehrere der zwölf Floors. Ein Import ersetzt keine bestehende Platte und schaltet den inaktiven Eintrag nicht frei.

Die fertige Website muss einschließlich deiner Beiträge unter 950.000.000 Byte bleiben. Der umgewandelte Mix darf höchstens 8 MiB groß sein. Bei Platzmangel versuche einen kürzeren Schnitt. Ein neuer Ausgabeordner übernimmt auch frühere Beiträge aus `platten/`.

## Einmal einrichten

Öffne das Terminal im Projektordner. Richte das Spiel wie in der [Bauanleitung](../README.de.md) ein. Für den Konverter brauchst du zusätzlich Python ab 3.10 mit NumPy und FFmpeg mit dem Opus-Encoder `libopus`. Mit diesen Befehlen kannst du die Programme prüfen und NumPy im gewählten Python-Umfeld installieren.

```sh
python --version
python -m pip install numpy
ffmpeg -version
node --version
```

Je nach Installation heißt der Python-Befehl unter Windows `py -3` und unter macOS oder Linux `python3`. Halte für die zeitweiligen Dateien mehrere GiB frei. Das Werkzeug arbeitet lokal.

## Eine Aufnahme einlegen

```sh
python werkzeuge/platte.py
```

1. Gib den Pfad zu deiner WAV-, FLAC-, MP3-, Ogg- oder Opus-Datei an. Lass die Originalaufnahme außerhalb von `web` und `media`. Titel und Künstlername erscheinen im Spiel.
2. Wähle die Nummern der Räume, etwa `1, 6` für Barn und Trezor. Eine Platte darf in mehreren Räumen liegen.
3. Spiele die Aufnahme im eigenen Player ab. Notiere die **erste Eins** des ersten vollständigen Takts. Läuft zuerst ein Geräusch, kann sie später als 00:00 liegen.
4. Gib das Tempo ein. Ist es unbekannt, drücke die Eingabetaste. Zähle ab der ersten Eins sechzehnmal vier Schläge und markiere die nächste Eins. Sie ist der Anfang von Takt 17. Liegt die erste Eins bei 00:02,375 und diese nächste Marke bei 00:32,375, ergibt das 128 BPM. Prüfe bei langen Stücken auch weiter hinten, ob die Eins noch stimmt.
5. Wähle eine Zeit im Groove mit mindestens 16 tragenden Takten vor dir. Die Vorhörseite spielt dort vier Takte. Für den Höhepunkt müssen acht Takte davor und acht danach liegen. Zeitangaben wie `01:12,500` werden auf die nächste passende Taktgrenze gerundet. Bei gleichem Abstand zählt die spätere. Eine ganze Zahl ohne Doppelpunkt ist hier eine Taktnummer ab 0.
6. Gib die tatsächliche Lizenz oder Nutzungserlaubnis für diese Aufnahme an. Quelle und weitere Nennung sind optional. Verwende als Quelle nur einen öffentlichen HTTPS-Link ohne Anmeldung oder Suchparameter. Ein lokaler Dateipfad gehört nicht in diese Felder.
7. Wähle einen neuen Ordnernamen wie `mein-set`. Kontrolliere die angezeigten Zeiten und Angaben. Mit `ja` bestätigst du deine Berechtigung zur Verarbeitung und startest den Import. Mit Strg+C kannst du vorher abbrechen.

Der Importer speichert den umgewandelten Beitrag für weitere Bauten unter **platten** im Projekt. Die Website entsteht im neu gewählten Ordner. Öffne diesen über deinen Webserver wie in der Bauanleitung. Starte ein neues Set in einem gewählten Raum. Wenn die Platte im ersten Paar fehlt, wähle **Mehr Platten** oder drücke Bild ab. Höre beide Seiten an und prüfe am Deck den Einstieg, den Bass, den Höhepunkt und den Übergang. Bei nur einer passenden Startplatte entfällt die Paarfrage.

Die Nutzungsangabe wird für das Spiel übernommen. Die Lizenz des Werkzeugcodes bestimmt keine Rechte an deiner Aufnahme. Eine Berechtigung zur Verarbeitung sagt für sich allein nichts über eine Weitergabe aus. Prüfe die Rechte für Werk, Aufnahme, Samples, Bearbeitung und die geplante Weitergabe gesondert. Die Originaldatei bleibt bei dir. Die Website enthält eine abspielbare, umgewandelte Fassung.

## Bei Schwierigkeiten

- **Der Takt verschiebt sich.** Kontrolliere die Eins und das Tempo am Anfang und Ende. Gib möglichst den genauen BPM-Wert aus deiner Produktion ein. Bei einem wechselnden Tempo bereite zuerst eine Fassung mit festem Raster vor.
- **Der Groove ist zu kurz.** Wähle eine frühere Stelle. Die Zusammenfassung zeigt die nötige Mindestlänge. Die Uhrzeit der ersten Eins zählt zur Gesamtdauer hinzu.
- **Ordner oder Kennung belegt.** Ein neuer Ausgabeordner schützt bisherige Websites. Gleiche Quelldaten, Künstlername und Titel erzeugen dieselbe Kennung. Für einen absichtlich getrennten neuen Schnitt kannst du mit `--id eigen-zweiter-schnitt` eine freie Kennung wählen.
- **Die Trennung klingt ungenau.** Bei einem Stereomix schätzt das Werkzeug die Anteile für Schlagzeug, Bass und Rest. Alternativ kannst du drei gleichzeitig exportierte PCM-WAV-Spuren mit 48 kHz, gleicher Länge und gleichem Start verwenden. Bass ist mono, die anderen Spuren sind stereo. Auch dieser Weg liefert einen gemeinsamen Opus-Mix mit steuerbaren Anteilen.

```sh
python werkzeuge/platte.py --schlagzeug drums.wav --bass bass.wav --rest rest.wav
```

Alle Optionen zeigt `python werkzeuge/platte.py --help`. Mit `--ohne-dialog` übergibst du alle Pflichtangaben direkt. Nur in diesem Fall benötigst du die ausdrückliche Bestätigung über `--eigenmaterial` anstelle der letzten Frage.
