# +One

[English](README.md) · [+One spielen](https://fabian-juenemann.github.io/plus-one/) · [Lokal spielen](#lokal-spielen) · [Eigene Musik](werkzeuge/EIGENE-MUSIK.md) · [GitHub Pages](docs/PAGES.de.md) · [Quellen](#quellen)

![Waterbridge vom DJ-Pult aus mit englischen Tipphinweisen und US-Tastatur](docs/waterbridge.png)

**Lerne mit zehn Fingern zu tippen, während du auflegst.** Du spürst die kleinen Erhebungen auf F und J. Die Zeigefinger finden ihren Platz, ohne dass du nach unten schaust. Vor dir hebt Mina die Hand. Jetzt gehört dir das Pult.

Deutsch und Englisch · QWERTZ und QWERTY · 12 Räume · Desktop-Browser mit Tastatur

**Kostenlos für alle, die Zehnfingerschreiben lernen möchten. Mit den enthaltenen Medien nur zur nichtkommerziellen Nutzung.**

> **Lichtwarnung**
>
> Lichtblitze und schnelle Kontrastwechsel können bei Menschen mit lichtempfindlicher Epilepsie Anfälle auslösen. Wenn du empfindlich auf solche Reize reagierst, spiel bitte nicht. Auch die sanfte Einstellung kann schnelle Helligkeitswechsel enthalten.

Das Spiel startet beim ersten Besuch auf Englisch. Mit **F2** wechselst du zu Deutsch. Der Browser merkt sich deine Wahl. Tastaturbelegung und Spielstand bleiben erhalten.

| Dein Einstieg | So geht es los |
|---|---|
| **Story-Modus** · empfohlen zum Lernen | Drücke Eingabe. Dein erster Anschlag im Traum ist F. Nach dem Aufwachen zeigt dir der Toncheck, wo die Finger liegen. Mit deiner Crew spielst du hinter der Scheune und erarbeitest dir die erste Einladung. |
| **Freies Spiel** · zum Ausprobieren | Drücke F und dann Eingabe. Alle zwölf Räume sind offen. Dein Story-Stand bleibt erhalten. |

Auf einem neuen Gerät ist **3D-Bild** auf **Auto** gestellt. Die Automatik passt die ganze Szene ins Fenster ein und regelt die Auflösung mit dem Ziel von 30 Bildern pro Sekunde. Eine feste Auflösung bleibt gespeichert. Unter **Einstellungen → 3D-Bild → Auto** kannst du vor dem nächsten Auftritt wechseln.

Jeder richtige Anschlag bewegt das Licht. Das letzte Zeichen gibt den musikalischen Eingriff frei. Bei der Plattenwahl kannst du beide Vorschläge vorhören. Mit Esc pausierst du und gelangst schrittweise zurück. F2 wechselt die Sprache, F4 öffnet die Quellen und F9 schaltet auf sanftes Licht.

## Lokal spielen

Kopiere das Repository oder entpacke das Quell-ZIP. Alle benötigten Spieldaten sind im Ordner `media/` enthalten. Öffne ein Terminal im Ordner mit `package.json`. Verwende Node.js 24.19.0 und npm.

```sh
npm ci --no-audit --no-fund --ignore-scripts
npm run dev
```

Kopiere die angezeigte Adresse `http://127.0.0.1:51866/plus-one/` in die Adresszeile eines neuen Tabs und lass das Terminal offen. Du brauchst WebGL 2 mit `EXT_texture_compression_bptc` und Texturzugriffen im Vertex-Shader. Jeder Raum lädt beim Betreten. Deine Fortschritte bleiben im Browserprofil. Sichere sie mit F8 im Hauptmenü vor einem Geräte-, Profil- oder Adresswechsel.

**Datenschutz** · Du brauchst kein Spielkonto. Das Spiel speichert deinen Fortschritt in diesem Browser. Du kannst ihn als Datei exportieren. Die Onlineversion läuft auf GitHub Pages. Informationen zum Hosting findest du in der [Datenschutzerklärung von GitHub](https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement).

## Weiterentwickeln

Ändere die deutsche und englische Beschriftung von `start.hilfe` in [sprache.js](web/anfang/sprache.js). Beende den Server mit Strg+C, starte `npm run dev` erneut und lade die Seite neu. Mit F2 siehst du beide Fassungen. Die Vorschau liest die Medien direkt und legt keine zweite Kopie an.

| Was möchtest du ändern? | Einstieg |
|---|---|
| Menü, Toncheck, Licht oder erste Plattenwahl | [Vier Beispiele](docs/ANPASSEN.md) |
| Eigene Tracks und ihre Räume | [Musik importieren](werkzeuge/EIGENE-MUSIK.md) |
| Aufbau des Spiels und Grenzen der enthaltenen 3D-Daten | [Entwicklungsleitfaden](docs/ENTWICKLUNG.md) |
| Eine eigene Website bauen, prüfen und freigeben | [GitHub Pages](docs/PAGES.de.md) |

Für eine komplette Website in einem frischen Projektordner brauchst du zusätzlich rund 760 MB.

```sh
npm run build
npm test
npm start
```

Der Test braucht einen aktuellen Standardbau in `ausgabe/` und die freien Ports 51935 und 51936.

Der Bau schreibt in einen neuen Ordner `ausgabe/`. Für weitere Fassungen nutze [getrennte Ausgabeordner](docs/ANPASSEN.md).

## Quellen

+One ist ein kostenloses, nichtkommerzielles Lernspiel. Die Handlung ist erfunden. Orte und Figuren sind künstlerische Interpretationen der Clubkultur. Es besteht keine offizielle Verbindung zu den dargestellten Clubs.

- **Spielcode** · [GNU GPLv3](LICENSE) für den eigenen Code. Quelltext und Bauanleitung gehören zur gleichen Ausgabe.
- **3D-Modelle, Grafiken und Comics** · [CC BY-NC 4.0](licenses/CC-BY-NC-4.0.txt) für die eigenen Werke des Plus One Projektteams. Bei nichtkommerzieller Weiterverwendung bitte Quelle, Urheber, Lizenz und Änderungen angeben.
- **Salt Engine** · [Apache 2.0](licenses/Apache-2.0.txt). [Hinweise und Änderungen](licenses/Salt-Engine.txt) und [weitere Komponenten](NOTICE.txt).
- Die [Musiknachweise](docs/MUSIK.md) nennen die Aufnahmen und ihre jeweiligen Bedingungen. 58 Titel stehen am Pult bereit. Eine weitere Aufnahme läuft im Hofradio. Nr. 35 bleibt ohne Audiodatei und Vorschau im Verzeichnis.
- Für [Bilder, Modelle und Geräusche](docs/MEDIEN.md) gelten eigene Bedingungen. Das schließt Medien ein, die in Programmdateien stecken.

**Musiknachweise** · Für „Qayllakuy“ ist die [Archivfassung](https://archive.org/metadata/Ayqix-Tarpuymita) mit CC BY-NC-SA 2.5 AR dokumentiert. Andere Ausgaben können abweichende Bedingungen haben. [Nr. 49](docs/MUSIK.md#49--qayllakuy) nennt die Quelldatei und verweist auf den getrennten Eintrag des Labels.

**Vor einer Weitergabe** müssen die offenen Rechte für die jeweilige Nutzung geklärt sein. Das gilt auch für eine kostenlose Website. Eine bestandene technische Prüfung erteilt keine Erlaubnis zur Veröffentlichung.
