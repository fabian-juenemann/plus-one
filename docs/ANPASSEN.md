# Das Spiel anpassen

[English](REMIX.md) · [Übersicht](../README.de.md)

Öffne ein Terminal neben `package.json`. Mit Node.js 24.19.0 einmal `npm ci --no-audit --no-fund` ausführen. Die Medien sind schon enthalten. Sichere deinen Spielstand bei Bedarf mit F8.

Probier zunächst **eine** Änderung aus. Speichere die Datei und führe diese drei Befehle nacheinander aus. Bei einer Fehlermeldung halte an.

```sh
node build.mjs probe1
node tools/check.mjs probe1
node tools/server.mjs probe1 --port 51867 --pfad /probe1/
```

Kopiere die angezeigte Adresse `http://127.0.0.1:51867/probe1/` in die Adresszeile eines neuen Tabs. Der eigene Port und Pfad trennen die Probe vom üblichen Spielstand. Lass das Terminal offen. Mit Strg+C stoppst du den Server. Für den nächsten Versuch ersetze `probe1` in den drei Befehlen und in der Adresse durch `probe2`. Der Ausgabeordner muss neu sein. Die bearbeitbaren Dateien bleiben in `web/` und `src/`. Die Prüfung meldet bei der unveränderten Musikauswahl 12 Räume und 60 Katalogeinträge. Kontrolliere die Wirkung deiner Änderung anschließend im Spiel.

## Eine Schaltfläche umbenennen

Öffne [web/anfang/sprache.js](../web/anfang/sprache.js). Ersetze `'start.hilfe': ['Hilfe', 'Help']` durch `'start.hilfe': ['Tipps', 'Tips']`. Lass das Komma am Zeilenende und den eigenen Eintrag `kontext.start.hilfe` stehen. Im Startmenü wechselt F2 zwischen „Tipps“ und „Tips“.

## Den rechten Zeigefinger beginnen lassen

Öffne [src/spiel/anfang/grundkurs.js](../src/spiel/anfang/grundkurs.js). Ersetze in `LEKTIONEN_DE` unter `j` das Paar `['ffjj', 'Erst zweimal links F, dann zweimal rechts J.']` durch `['jjff', 'Erst zweimal rechts J, dann zweimal links F.']`. Ersetze in `HINWEISE_EN` unter `j` den Satz `Two taps on F, then two on J.` durch `Two taps on J, then two on F.`. Beide Tastaturbelegungen teilen sich diese Übung. Starte die erste geführte Nacht mit einem frischen Profil. In der J-Lektion folgt auf `jjjj` die Zeile `jjff`. Vergleiche die Schreibzeile selbst. Das Pult gibt hier oft einen allgemeinen Fingertipp. Behalte die Zeilenlänge und die schon gelernten Tasten bei. Eine neue Taste kann die gesamte Lektion durch Ersatzübungen austauschen.

## Die Papierlampions hinter der Scheune wärmer leuchten lassen

Öffne [src/spiel/licht/barn.js](../src/spiel/licht/barn.js) und ändere nur `PAPIER = [1, .60, .30]` in `PAPIER = [1, .42, .30]`. Die drei Zahlen stehen für Rot, Grün und Blau. Du senkst den Grünanteil. Die Lichterketten behalten ihre eigene Farbe. Vergleiche die leuchtenden Papierlampions im selben Abschnitt der Nacht. Lass die Blitzschutzregeln und die zeitliche Steuerung unverändert.

## Eine eigene Platte einlegen

Verwende eine Aufnahme, die du verarbeiten darfst. Richte Python ab 3.10, NumPy und FFmpeg mit `libopus` nach [Eigene Musik](../werkzeuge/EIGENE-MUSIK.md) ein. Starte `python werkzeuge/platte.py`. Wähle Raum `1` für „Hinter der Scheune“. Trage Titel, Künstlername, die Zeiten und die Nutzungserlaubnis deiner Aufnahme ein. Wähle `mein-set` als neuen Ausgabeordner. Prüfe die Zusammenfassung, bevor du mit `ja` bestätigst. Das Werkzeug baut bereits die Website und speichert die zusätzliche Platte für künftige Bauten in `platten/`.

**Wo ist meine Platte?** `npm start` liefert die Website aus `ausgabe/`. Dort kann noch die frühere Fassung liegen. Stoppe den bisherigen Server mit Strg+C. Prüfe und starte den Ordner, den du beim Import gewählt hast. Ersetze bei einem anderen Namen `mein-set` in den Befehlen und in der Adresse.

Der Test läuft nur auf deinem Rechner. Der Ordner `mein-set/` enthält die ganze Website samt deiner Aufnahme. Dieser Beispielname ist in `.gitignore` ausgenommen. Halte ihn beim Kopieren der Quellen getrennt.

```sh
node tools/check.mjs mein-set
node tools/server.mjs mein-set --port 51867 --pfad /mein-set/
```

Kopiere die angezeigte Adresse `http://127.0.0.1:51867/mein-set/` in die Adresszeile eines neuen Tabs. Mit einer zusätzlichen Aufnahme zählt die Prüfung 65 Katalogeinträge und 63 reguläre Titel. Beginne ein neues Set hinter der Scheune. Bei Bedarf blätterst du mit **Mehr Platten** oder **Bild ab**. Hör die Platte vor, lege sie auf und prüfe über F4 den Titel und den Namen. Vor einer Weitergabe gelten die [Hinweise zu den Rechten](../NOTICE.txt).
