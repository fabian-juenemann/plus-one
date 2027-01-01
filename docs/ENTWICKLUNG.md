# +One weiterentwickeln

[English](DEVELOPMENT.md) · [Zurück](../README.de.md) · [Beispiele](ANPASSEN.md)

## Vom ersten Start zur ersten Änderung

Installiere einmal mit `npm ci --no-audit --no-fund --ignore-scripts`. Starte nach jeder Änderung `npm run dev` neu. Der Server lauscht nur auf diesem Computer. Änderungen an Skripten und Musik werden beim Start eingelesen. Beende die Vorschau mit Strg+C. Eine zweite, unabhängige Vorschau erhältst du über `npm run dev -- --port 51867 --pfad /probe/`. Sie nutzt ein eigenes Speicherfach im Browser.

| Frage | Wo du anfängst |
|---|---|
| Wie komme ich vom Startbild zum Set? | [Vorraum](../web/anfang/vorraum.js), [Spiel](../src/spiel/spiel.js) |
| Wie lernen die Finger? | [Toncheck](../src/spiel/anfang/grundkurs.js), [Lernkern](../src/spiel/kern/lernen/lernen.js), [Anpassung](../src/spiel/kern/lernen/adaptiv.js) |
| Wie folgen Einladung und Comic auf ein Set? | [Karriere](../src/spiel/kern/karriere.js), [Comic](../web/anfang/roman.js) |
| Wie geht eine Platte ans Deck? | [Auswahl und Laden](../src/spiel/musik/koffer.js), [Decoder](../src/spiel/musik/tonladen.js), [Deck](../src/spiel/musik/deck.js), [Mischer](../src/spiel/musik/mischer.js), [Regie](../src/spiel/musik/tonregie.js) |
| Was steuert Licht und Menge? | [Scheunenlicht](../src/spiel/licht/barn.js), [Gäste](../src/szene/publikumhand.mjs), [Salt](../src/salt/engine/) |
| Wie funktioniert ein anderer Projektpfad? | [Bau](../build.mjs), [Website](../website.mjs), [Vorschau](../tools/dev.mjs) |

**Zwei Wege zum Klang.** Das Menü verwendet unter anderem `web/musik/`. Der laufende Auftritt lädt sein eigenes Bündel aus `src/spiel/`. Prüfe bei Änderungen an Deck, Mischer oder Klangabgleich beide Wege. Die [Plattenprobe](../web/anfang/plattenprobe.js) spielt einen kurzen Ausschnitt. Die letzte Taste beim Übergang muss im Set die nächste vorbereitete Platte übernehmen.

## Medien und 3D

`media/` enthält die Laufzeitdaten für den vollständigen Bau. Ein Beispiel für einen Raum ist [Rombus](../media/raeume/rombus/raum.json). Daneben liegen Geometrie, Materialdaten und Lichtschichten. [Figuren](../media/personen/) verwenden Beschreibungen, Binärdaten und Texturen. Das Spiel bringt die benötigten Salt-Module direkt mit.

Du kannst Besetzung, Farben, Materialien, Bewegung, Musik, Lernlogik und Storycode verändern. Die exportierten Netze und Lichtschichten sind für den Browser optimiert. Die ursprünglichen Modellierungsdateien, Rohaufnahmen und Werkzeuge zum Neuberechnen der Räume sind nicht enthalten. Sichere Ausgangsdaten separat, wenn du neue 3D-Inhalte erstellst. Aktualisiere die zugehörigen Beschreibungen und Quellen zusammen mit den Dateien.

## Eine eigene Platte ergänzen

Befolge [Deine erste eigene Platte](../werkzeuge/EIGENE-MUSIK.md). Der Importer speichert Beiträge in `platten/`. Die Vorschau und spätere Bauten lesen sie automatisch. Prüfe mindestens Vorhören, Übernahme, Rückkehr zum Menü, Lautstärke und F4. Der Importer akzeptiert einen eigenen Stereomix oder drei zeitgleiche Spuren. Du brauchst Python, NumPy und FFmpeg nur für den Audioimport.

`platten/` bleibt lokal, bis du einen Beitrag mit geklärten Rechten bewusst in deine Kopie übernimmst. Prüfe dafür die Dateien des einzelnen Unterordners einschließlich Credits und den Umfang der Erlaubnis zur Weitergabe. Wenn du Git nutzt, füge nur diesen geprüften Unterordner gezielt hinzu und prüfe die Dateiliste. Allein eine geänderte lokale Website ändert noch keine GitHub-Fassung.

## Prüfen

Baue aus einem frischen Arbeitsverzeichnis mit `npm run build` und starte `npm test`. Der Strukturtest vergleicht Dateiliste, Namenskonflikte, Lizenztexte, Katalog, Räume und Tastaturvarianten. Der HTTP-Test startet beide Servervarianten kurz auf 51935 und 51936 und prüft auch fehlerhafte Anfragen. Verwende für weitere Bauten neue Ordnernamen wie `probe1`, siehe [Beispiele](ANPASSEN.md).

Spiele anschließend einen Story-Start und ein freies Set. Wechsle Sprache, Tastatur und Licht. Verlasse einen Raum, kehre zurück und prüfe, ob die vorderen Gäste wieder sichtbar sind. Teste mit F8 in einem neuen Profil. Ein bestandener Strukturtest sagt nichts über die Bildrate auf deinem Gerät oder die Rechte an neuen Inhalten aus.
