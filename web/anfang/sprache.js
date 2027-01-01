/** Reine Sprachdaten und Umschaltlogik für Menü, Untermenüs, Soundcheck und Hinweise.
 * Keine DOM-Abhängigkeit, keine Änderung an Namen, Orten, Buchzeilen oder Plattentiteln.
 * Die Menüsprache bleibt auf diesem Gerät unabhängig von Tastaturbelegung (DE/US) und Spieltext. */

export const SPRACHEN = Object.freeze(['de', 'en'])
export const STANDARD_SPRACHE = 'en'
export const SPEICHER_SCHLUESSEL = 'taktil.sprache'

const WOCHENTAGE = Object.freeze(['Freitag', 'Samstag', 'Sonntag', 'Montag'])

// Gepaarte Tabelle [de, en]: jede Kennung hat immer beide Fassungen nebeneinander.
const PAARE = Object.freeze({
  // Seitentitel (Kopfzeile links)
  'titel.karriere': ['Karriere', 'Career'],
  'titel.comic': ['Comic', 'Comic'],
  'start.karriere': ['Karriere', 'Career'],
  'start.einladung': ['Einladung', 'Invitation'],
  'start.neu': ['Neu', 'New'],
  'start.finale': ['13  Nachspiel', '13  Epilogue'],
  'titel.start': ['Am Pult', 'At the Decks'],
  'titel.nacht': ['Spielarten', 'Modes'],
  'titel.ort': ['Ort', 'Floors'],
  'titel.endlos': ['Endlos', 'Endless'],
  'titel.takt': ['Takt', 'Beat'],
  'titel.buch': ['Buch', 'Logbook'],
  'titel.eintrag': ['Im Buch', 'Log Entry'],
  'titel.hilfe': ['Hilfe', 'Help'],
  'titel.runde': ['Erste Runde', 'Quick Test'],
  'titel.finger': ['Finger', 'Fingers'],
  'titel.bedienung': ['Bedienung', 'Controls'],
  'titel.einstellungen': ['Einstellungen', 'Settings'],
  'titel.licht': ['Licht', 'Light'],
  'titel.spieler': ['Profile', 'Players'],
  'titel.neu': ['Neues Profil', 'New Player'],
  'titel.umbenennen': ['Namen setzen', 'Rename'],
  'titel.frage': ['Gästeliste', 'Guest List'],
  'titel.zahlen': ['Räume', 'Floors'],

  // Druckstock (große gelbe Kopfzeile rechts)
  'druck.buch': ['Buch', 'Log'],
  'druck.licht': ['Licht', 'Light'],
  'druck.layout': ['Tasten', 'Keys'],
  'druck.sprache': ['Sprache', 'Text'],
  'druck.ohneKombo': ['Kombo', 'Combo'],
  'druck.ohneLichter': ['Lichter', 'Lights'],
  'druck.klang': ['Klang', 'Sound'],
  'druck.hilfe': ['Hilfe', 'Help'],
  'druck.runde': ['Dein Pult', 'Your decks'],
  'druck.wer': ['Wer?', 'Who?'],

  // Hauptmenü
  'start.weiter': ['Weiter', 'Continue'],
  'start.neueNacht': ['Neue Nacht', 'New Night'],
  'start.marathon': ['Marathon', 'Marathon'],
  'start.amPult': ['Am Pult', 'At the decks'],
  'start.erstesSet': ['Erstes Set', 'First set'],
  'start.tutorial': ['Tutorial', 'Tutorial'],
  'start.tutorialNeu': ['Hinter der Scheune', 'Behind the Barn'],
  'start.tutorialWeiter': ['Fortsetzen', 'Resume'],
  'start.tutorialNochmal': ['Wiederholen', 'Replay'],
  'start.soundcheck': ['Soundcheck', 'Audio check'],
  'start.soundcheckInfo': ['Optional', 'Optional'],
  'start.spieler': ['Profile', 'Players'],
  'start.spielerInfo': ['+ Neu / wechseln', '+ New / switch'],
  'start.nacht': ['Spielarten', 'Modes'],
  'start.ort': ['Ort', 'Floors'],
  'start.takt': ['Takt', 'Beat'],
  'start.buch': ['Buch', 'Logbook'],
  'start.hilfe': ['Hilfe', 'Help'],
  'start.kuerzel': ['Taste {taste}', '{taste} key'],
  'start.einstellungen': ['Einstellungen', 'Settings'],
  'start.zahlenHinweis': ['1–9 Raum starten · 0 blättern', '1–9 Play floor · 0 Next page'],

  // Kontextzeile im Hauptmenü
  'kontext.start.extraEndlos': ['Endlos · Eingabe', 'Endless · Enter'],
  'kontext.start.extraMarathon': ['Marathon · Eingabe', 'Marathon · Enter'],
  'kontext.start.abend': ['{name} · Eingabe', '{name} · Enter'],
  'kontext.start.tutorialNeu': [
    'Direkt hinter der Scheune. Pfützen, Papierlampen, ohne Zeitdruck.',
    'Start behind the barn. Puddles, paper lanterns, no rush.'
  ],
  'kontext.start.tutorialUebt': [
    'Hier weiterüben. F und J noch mal? Hilfe → Kurzprobe.',
    'Resume here. For another go at F and J, use Help → Quick test.'
  ],
  'kontext.start.soundcheck': [
    'Links und rechts hören, Lautstärke einstellen.',
    'Check left and right channels, set your volume.'
  ],
  'kontext.start.weiterAmPult': [
    'Übe im Raum an deiner letzten Stelle weiter.',
    'Continue in the room where you left off.'
  ],
  'kontext.start.touren': ['Wähle eine Tour durch schon besuchte Floors.', 'Choose a tour of floors you’ve visited.'],
  'kontext.start.nacht': [
    'Kurzer Abend, ganze Nacht, Endlos oder Marathon.',
    'Short evening, full night, Endless or Marathon.'
  ],
  'kontext.start.ort': ['Zwölf Orte. Du wählst einen.', 'Twelve floors. Pick one.'],
  'kontext.start.besucht': ['Spiele ein einzelnes Set auf einem schon besuchten Floor.', 'Play one set on a floor you’ve visited.'],
  'kontext.start.ortFortschritt': [
    '{offen} von {gesamt} Floors frei. Du wählst einen.',
    '{offen} of {gesamt} floors open. Pick one.'
  ],
  'kontext.start.endlos': [
    'Schluss in der Pause mit „letzte platte“.',
    'End in pause mode with "letzte platte".'
  ],
  'kontext.start.marathon': [
    'Freitag bis Montagmittag. Zwölf Orte.',
    'Friday to Monday noon. Twelve floors.'
  ],
  'kontext.start.takt': ['Im Takt tippen · → Ort wählen', 'Type to the beat · → Floors'],
  'kontext.start.buch': ['Deine Abende.', 'Your past nights.'],
  'kontext.start.hilfe': ['Zum ersten Mal am Pult.', 'First time at the decks.'],
  'kontext.start.einstellungen': ['Licht, Ton, Spieltext. F2 wechselt die Menüsprache.', 'Lighting, audio and game text. F2 changes the menu language.'],
  'kontext.start.spieler': [
    '+ für eine neue Karriere.',
    'Press + for a new career.'
  ],

  // Spielarten (nacht)
  'modi.ganzeNacht': ['Ganze Nacht', 'Full Night'],
  'modi.ganzeNachtInfo': ['2 Std.', '2 hr'],
  'modi.minutenKurz': ['{minuten} Min.', '{minuten} min'],
  'modi.endlos': ['Endlos', 'Endless'],
  'modi.endlosInfo': ['Ort wählen', 'Pick a floor'],
  'modi.marathon': ['Marathon', 'Marathon'],
  'modi.marathonInfo': ['Fr bis Mo', 'Fri to Mon'],
  'modi.standardZeile': [
    'K-Street · Rombus · Elise Yard · KissKat · House Garden · Hinter der Scheune',
    'K-Street · Rombus · Elise Yard · KissKat · House Garden · Behind the Barn'
  ],

  // Abend-Routen
  'abend.fantastiphos': ['K-Street, am Feuer, House Garden, Hinter der Scheune', 'K-Street, by the fire, House Garden, Behind the Barn'],
  'abend.berghall-tour': ['Berghall, dann hoch zu Sunrise', 'Berghall, then up to Sunrise'],
  'abend.spree': ['Elise am Nachmittag, Waterbridge bis zum Morgen', 'Elise in the afternoon, Waterbridge until morning'],
  'abend.köpenicker': ['unten Trezor, oben Globe', 'Trezor downstairs, Globe upstairs'],

  // Orte, Endlos, Takt, Zahlen
  'orte.weiterInfo': ['Weiter {uhr}', 'Resume {uhr}'],
  'orte.nurHier': ['Nur hier', 'This floor only'],
  'orte.minuten': ['{minuten} Minuten', '{minuten} minutes'],
  'orte.endlosKontext': ['Bis zur letzten Platte. Du bestimmst das Ende.', 'Until the last record. You decide when to stop.'],
  'orte.taktKontext': ['Im Rhythmus der Platte tippen.', 'Type to the beat of the record.'],
  'orte.zahlenBlatt0': ['Umschalt und 1 bis 5 für einen Raum.', 'Shift and 1 to 5 for a single floor.'],
  'orte.zahlenBlatt1': ['1–3 starten einen Raum. Mit 0 zu Seite 1.', '1–3 play a floor. Press 0 for page 1.'],
  'orte.weitereRaeume': ['0 · Seite wechseln', '0 · Switch pages'],

  // Gesperrte Räume und Club-Fortschritt
  'gesperrt.kurz': ['Gesperrt', 'Locked'],
  'gesperrt.einladung': ['Sicher tippen im Set. Neue Räume über „Einladung“ im Hauptmenü.', 'Type accurately in your set. New floors open via Main menu → Invitation.'],
  'gesperrt.frei': ['Frei', 'Open'],
  'gesperrt.neuFrei': ['Neu frei', 'Unlocked'],
  'gesperrt.startfloor': ['Startfloor', 'First floor'],
  'gesperrt.anzeige': ['ZU', 'LOCK'],
  'gesperrt.standard': ['Spiele zuerst eine Nacht hinter der Scheune.', 'Play a night behind the barn first.'],
  'gesperrt.nachWiese': ['Erst hinter der Scheune spielen.', 'Play behind the barn first.'],
  'gesperrt.einAbend': ['Wird nach einer Nacht frei.', 'Unlocks after one night.'],
  'gesperrt.abende': ['Wird nach {anzahl} Nächten frei.', 'Unlocks after {anzahl} nights.'],
  'gesperrt.nachRaum': ['Wird nach {raum} frei.', 'Unlocks after {raum}.'],
  'gesperrt.meldung': ['{raum} ist noch gesperrt. {hinweis}', '{raum} is still locked. {hinweis}'],
  'gesperrt.a11y': ['{raum}, gesperrt. {hinweis}', '{raum}, locked. {hinweis}'],
  'gesperrt.fortschritt': ['{offen} von {gesamt} Floors frei', '{offen} of {gesamt} floors open'],

  // Buch und Einträge
  'buch.abendFallback': ['Abend', 'Night'],
  'buch.leer': ['Noch kein Abend.', 'No nights yet.'],
  'buch.hierSpielen': ['Hier spielen', 'Play here'],
  'buch.meta': ['{datum} · {minuten} Min.', '{datum} · {minuten} min'],
  'buch.zitat': ['„{zeile}“', '"{zeile}"'],

  // Hilfe, Bedienung, Finger, Erste Runde
  'hilfe.tutorial': ['Tutorial', 'Tutorial'],
  'hilfe.soundcheck': ['Soundcheck', 'Audio check'],
  'hilfe.runde': ['Kurzprobe', 'Quick test'],
  'hilfe.bedienung': ['Bedienung', 'Controls'],
  'hilfe.finger': ['Finger', 'Fingers'],
  'bedienung.titel': ['Anfang tippen.', 'Type to select.'],
  'bedienung.karriere': ['Hauptmenü · T für {kurs}, I für {optionen}.', 'Main menu · T for {kurs}, I for {optionen}.'],
  'bedienung.z1': ['T für Tutorial. O für Ort. I für Einstellungen.', 'T: Tutorial. F: Floors. I or ,: Settings.'],
  'bedienung.z2': ['↑ und ↓ wählen. Eingabe öffnet.', 'Use ↑ and ↓ to move. Enter opens.'],
  'bedienung.z3': ['Ein Klick öffnet direkt.', 'One click opens directly.'],
  'bedienung.z4': ['Esc geht zurück. Im Spiel macht Esc Pause.', 'Esc goes back. In-game, Esc pauses.'],
  'bedienung.z5': ['Im Hauptmenü starten 1–9 direkt im jeweiligen Raum. 0 zeigt Seite 2.', 'In the main menu, 1–9 start play on the matching floor. 0 opens page 2.'],
  'bedienung.z6': ['Nur ein Raum? Umschalt + 1–5 auf Seite 1.', 'Just one floor? Use Shift + 1–5 on page 1.'],
  'bedienung.z7': ['Tab: Profile. +: neu. F2 oder DE / EN: Sprache.', 'Tab: Players. +: new. F2 or DE / EN: language.'],
  'finger.titel': ['Die Grundreihe.', 'The home row.'],
  'finger.hinweis': ['Daumen auf die Leertaste. Probier die Reihe aus.', 'Thumbs on the space bar. Try the home row.'],
  'finger.aktion': ['Erste Runde', 'Quick test'],
  'runde.titelFJ': ['F und J fühlen.', 'Find F and J.'],
  'runde.titelLeer': ['Ein Daumen reicht.', 'One thumb is enough.'],
  'runde.titelJa': ['Übernimmst du?', 'Taking over?'],
  'runde.schritt0': ['Drück F mit dem linken Zeigefinger.', 'Press F with your left index finger.'],
  'runde.schritt1': ['Drück J mit dem rechten Zeigefinger.', 'Press J with your right index finger.'],
  'runde.schritt2': ['Drück die lange Taste unten.', 'Press the space bar with either thumb.'],
  'runde.schritt3': ['Tippe „ja“. Rechts mit J anfangen.', 'Type "ja". Start with your right index finger on J.'],
  'runde.schritt4': ['Links außen. Kleiner Finger auf A.', 'Press A with your left little finger.'],
  'runde.falsch': ['Noch mal.', 'Try again.'],
  'runde.hinweisFJ': ['F und J haben einen kleinen Steg.', 'Feel for the ridge on each key.'],
  'runde.hinweisLeer': ['Leertaste', 'Space bar'],
  'runde.hinweisGelb': ['Die gelbe Taste ist dran.', 'Press the yellow key.'],
  'runde.fertigTitel': ['Du legst auf.', 'You’re on the decks.'],
  'runde.nachtStarten': ['Nacht starten', 'Start night'],
  'runde.barnStarten': ['Hinter der Scheune spielen', 'Play behind the barn'],
  'runde.zurueck': ['Zurück', 'Back'],

  // Finger-Zuordnung
  'finger.leertaste': ['Leertaste · Daumen', 'Space · thumb'],
  'finger.grund': ['Zeigefinger auf F und J.', 'Index fingers on F and J.'],
  'finger.links': ['links', 'left'],
  'finger.rechts': ['rechts', 'right'],
  'finger.klein': ['kleiner Finger', 'little finger'],
  'finger.ring': ['Ringfinger', 'ring finger'],
  'finger.mittel': ['Mittelfinger', 'middle finger'],
  'finger.zeig': ['Zeigefinger', 'index finger'],
  'finger.muster': ['{taste} · {hand}, {finger}', '{taste} · {hand} {finger}'],

  // Einstellungen
  'einstellungen.licht': ['Lichtmodus', 'Lighting mode'],
  'einstellungen.lichtWaehlen': ['Voll (Standard)', 'Full (default)'],
  'einstellungen.lichtSanft': ['Sanft', 'Soft'],
  'einstellungen.lichtVoll': ['Voll', 'Full'],
  'einstellungen.laut': ['Lautstärke', 'Volume'],
  'einstellungen.koerper': ['Bass', 'Bass'],
  'einstellungen.bildbreite': ['3D-Bild', '3D graphics'],
  'einstellungen.bildbreite.auto': ['Auto', 'Auto'],
  'einstellungen.bildbreite.1920': ['Nativ · 1920', 'Native · 1920'],
  'einstellungen.bildbreite.1600': ['Standard · 1600', 'Standard · 1600'],
  'einstellungen.bildbreite.1440': ['Kompakt · 1440', 'Compact · 1440'],
  'einstellungen.bildbreite.1280': ['Sparsam · 1280', 'Low · 1280'],
  'einstellungen.raum': ['Raum', 'Room'],
  'einstellungen.anlage': ['Platz', 'Position'],
  'einstellungen.anlage.mitte': ['Mitte', 'Center'],
  'einstellungen.anlage.nah': ['Nah', 'Close'],
  'einstellungen.anlage.weit': ['Weit', 'Far'],
  'einstellungen.ohneLichter': ['Licht im Takt', 'Beat lights'],
  'einstellungen.ohneKombo': ['Kombo', 'Combo'],
  'einstellungen.an': ['An', 'On'],
  'einstellungen.aus': ['Aus', 'Off'],
  'einstellungen.layout': ['Tastatur', 'Keyboard'],
  'einstellungen.sprache': ['Spieltext', 'Game text'],
  'einstellungen.spracheDe': ['Deutsch', 'Deutsch'],
  'einstellungen.spracheEn': ['English', 'English'],
  'einstellungen.hintLicht': ['Eingabe öffnet die Lichtwahl.', 'Press Enter to choose a lighting mode.'],
  'einstellungen.hintPfeile': ['Mit ← und → ändern.', 'Use ← and → to adjust.'],
  'einstellungen.kontext.licht': ['F9 macht das Licht sofort sanft.', 'F9 switches to soft light immediately.'],
  'einstellungen.kontext.auto': ['Auto passt die 3D-Auflösung an die Fenstergröße an und zielt auf 30 FPS.', 'Auto adjusts 3D resolution to your window size and aims for 30 FPS.'],
  'einstellungen.kontext.bildbreite': ['Beim nächsten Start am Pult. Die Schrift auf der Tafel bleibt gleich.', 'Applies next time you start at the decks. Text on the board stays the same.'],
  'einstellungen.kontext.laut': ['Lautstärke der Platte', 'Record volume'],
  'einstellungen.kontext.koerper': ['Die tiefen Töne', 'Low frequencies'],
  'einstellungen.kontext.raum': ['Raumanteil am Platz in der Mitte', 'Room acoustics at center position'],
  'einstellungen.kontext.anlage': ['Wo stehst du lieber?', 'Where do you prefer to stand?'],
  'einstellungen.kontext.ohneLichter': ['Lichter nach der Platte', 'Lights synced to the record'],
  'einstellungen.kontext.ohneKombo': ['Serie am Pult', 'Streak counter at the decks'],
  'einstellungen.kontext.layoutDe': ['Q W E R T Z', 'Q W E R T Z'],
  'einstellungen.kontext.layoutUs': ['Q W E R T Y', 'Q W E R T Y'],
  'einstellungen.kontext.spracheDe': ['Texte im Spiel', 'In-game text (German)'],
  'einstellungen.kontext.spracheEn': ['Texte im Spiel', 'In-game text (English)'],
  'einstellungen.erhoehen': ['{text} erhöhen', 'Increase {text}'],
  'einstellungen.senken': ['{text} senken', 'Decrease {text}'],

  // Spielerwahl, Neuanlage, Umbenennen, Frage
  'spieler.neuZeile': ['+ Neues Profil', '+ New player'],
  'spieler.aktivInfo': ['Hier', 'Active'],
  'spieler.umbenennenZeile': ['{name} benennen', 'Rename {name}'],
  'spieler.standBehalten': ['Stand behalten', 'Keep progress'],
  'spieler.frageTitel': ['Wer legt heute auf?', 'Who is playing tonight?'],
  'spieler.suchHinweis': ['+ neu · Tippen sucht', '+ new · Type to search'],
  'spieler.leerHinweis': ['Noch kein Profil angelegt. Drück Eingabe.', 'No players yet. Press Enter to create one.'],
  'spieler.neuVorschau': ['+ Neu: {wort}', '+ New: {wort}'],
  'spieler.sucheVorschau': ['Suche: {wort}', 'Search: {wort}'],
  'spieler.kontextNeu': ['Neues Profil mit leerem Stand anlegen.', 'Create a new player with a fresh save.'],
  'spieler.kontextUmbenennen': ['Behält den Stand von {name}.', 'Keeps progress from {name}.'],
  'spieler.kontextAktiv': ['Aktives Profil.', 'Active player.'],
  'spieler.kontextWechsel': ['Wechselt zu {name}.', 'Switch to {name}.'],
  'spieler.neuKontext': ['Max. 24 Zeichen. Umlaute, Leerzeichen und - erlaubt.', 'Max 24 characters. Letters, spaces and - allowed.'],
  'spieler.umbenennenKontextMit': ['{altName} bekommt diesen Namen. Der Stand bleibt.', '{altName} gets this name. Progress stays.'],
  'spieler.umbenennenKontextOhne': ['Der Stand bleibt.', 'Progress stays.'],
  'spieler.umbenennenUntertitel': ['Stand von {alt} behalten.', 'Keep progress from {alt}.'],
  'spieler.eingabeNeu': ['Namen eingeben, dann Eingabe.', 'Enter a name, then press Enter.'],
  'spieler.eingabeUmbenennen': ['Neuen Namen eingeben, dann Eingabe.', 'Enter a new name, then press Enter.'],
  'spieler.loeschen': ['Löschen', 'Delete'],
  'spieler.leer': ['Leer', 'Space'],
  'spieler.fragePrompt': ['Hast du hier schon aufgelegt?', 'Have you played here before?'],
  'spieler.ja': ['Ja', 'Yes'],
  'spieler.nein': ['Nein', 'No'],
  'spieler.neuAnfangen': ['Neu anfangen', 'Start fresh'],
  'spieler.listeZurueck': ['↑ Zurück', '↑ Back'],
  'spieler.listeMehr': ['Mehr ↓', 'More ↓'],

  // Fehler- und Statusmeldungen
  'fehler.nameLeer': ['Bitte einen Namen eingeben.', 'Please enter a name.'],
  'fehler.nameZeichenFehlt': ['Ein Buchstabe oder eine Zahl fehlt.', 'Include at least one letter or number.'],
  'fehler.nameDoppelt': ['„{name}“ gibt es schon. Bitte anderen Namen wählen.', '"{name}" already exists. Choose another name.'],
  'fehler.keinNamenloser': ['Kein Profil ohne Namen vorhanden.', 'No unnamed player to rename.'],
  'fehler.nameZuLang': ['Höchstens 24 Zeichen.', 'Maximum 24 characters.'],
  'fehler.zeichenVerboten': ['Dieses Zeichen ist nicht erlaubt.', 'This character is not allowed.'],
  'fehler.nurHeute': ['Nur für diesen Abend.', 'Saved for tonight only.'],
  'fehler.ohneSpeichern': ['Heute ohne Speichern.', 'Playing without saving today.'],
  'fehler.wechselFehl': ['Der Wechsel ging nicht. Versuch es noch einmal.', 'Could not switch player. Please try again.'],
  'fehler.raumNichtBereit': ['Der Raum ist nicht bereit. Versuch es noch einmal.', 'This floor is not ready. Please try again.'],
  'fehler.uebungLokal': ['Übungsstand nur für diesen Abend.', 'Practice progress saved for tonight only.'],
  'fehler.soundcheckFehl': ['Soundcheck konnte nicht starten. Versuch es noch einmal.', 'Audio check could not start. Please try again.'],
  'fehler.toncheckFehl': ['Toncheck konnte nicht starten. Versuch es noch einmal.', 'Soundcheck could not start. Please try again.'],

  // Fußzeile, Pult-Anzeige, Aktionen
  'fuss.startLinks': ['Tippen oder ↑ ↓', 'Type or ↑ ↓'],
  'fuss.escZurueck': ['Esc zurück', 'Esc back'],
  'fuss.anlegen': ['Anlegen ↵', 'Create ↵'],
  'fuss.namenSetzen': ['Namen setzen ↵', 'Save name ↵'],
  'fuss.neu': ['Neu ↵', 'New ↵'],
  'fuss.benennen': ['Benennen ↵', 'Rename ↵'],
  'fuss.waehlen': ['Wählen ↵', 'Select ↵'],
  'fuss.ueben': ['Üben ↵', 'Practice ↵'],
  'fuss.tasteDruecken': ['Taste drücken', 'Press key'],
  'fuss.eingabe': ['Eingabe ↵', 'Enter ↵'],
  'anzeige.sanft': ['SANFT', 'SOFT'],
  'anzeige.voll': ['VOLL', 'FULL'],
  'anzeige.leer': ['LEER', 'SPACE'],
  'aktion.oeffnen': ['{text} öffnen', 'Open {text}'],
  'aktion.zurueck': ['Zurück', 'Back'],
  'aktion.ortWaehlen': ['Ort wählen', 'Choose floor'],
  'aktion.spielerWechseln': ['Profil wechseln', 'Switch player'],
  'aktion.ortFuerTakt': ['Ort für den Takt', 'Choose floor for beat mode'],
  'aktion.nurOrt': ['Nur {ort}', '{ort} only'],
  'aktion.raeumeNachZahlen': ['Raumliste öffnen. 1 bis 9 starten direkt, 0 zeigt Seite 2.', 'Open the floor list. 1 to 9 start play, 0 opens page 2.'],

  // Soundcheck
  'soundcheck.zurueck': ['← Hauptmenü', '← Main menu'],
  'soundcheck.gastOhneSpeichern': ['Heute ohne Speichern', 'Playing without saving today'],
  'soundcheck.schrittErgebnis': ['Soundcheck   /   Ergebnis', 'Audio check   /   Result'],
  'soundcheck.schritt1': ['Soundcheck   /   1 von 3', 'Audio check   /   1 of 3'],
  'soundcheck.schritt2': ['Soundcheck   /   2 von 3', 'Audio check   /   2 of 3'],
  'soundcheck.schritt3': ['Soundcheck   /   3 von 3', 'Audio check   /   3 of 3'],
  'soundcheck.phaseLinksTitel': ['Linkes Ohr', 'Left ear'],
  'soundcheck.phaseLinksTipp': ['Drück F für einen leisen Klick links.', 'Press F to play a soft click on the left.'],
  'soundcheck.phaseRechtsTitel': ['Rechtes Ohr', 'Right ear'],
  'soundcheck.phaseRechtsTipp': ['Drück J für einen leisen Klick rechts. Danach beginnt der Takt.', 'Press J to play a soft click on the right. The beat starts next.'],
  'soundcheck.phaseTaktTitel': ['Im Takt mitklopfen', 'Tap to the beat'],
  'soundcheck.phaseTaktTipp': ['Drück die Leertaste zu jedem Schlag.', 'Press Space on every beat.'],
  'soundcheck.ergebnisTitel': ['Soundcheck fertig', 'Audio check complete'],
  'soundcheck.ergebnisTipp': ['Du kannst den Versatz für dieses Gerät übernehmen.', 'You can apply the measured offset for this device.'],
  'soundcheck.keinWert': ['Kein verlässlicher Messwert. Mit R erneut versuchen.', 'No reliable reading. Press R to try again.'],
  'soundcheck.keinTonTitel': ['Kein Ton verfügbar', 'No audio available'],
  'soundcheck.keinTonTipp': ['Du kannst auch ohne Ton spielen.', 'You can play without audio too.'],
  'soundcheck.gespeichertOk': ['Für dieses Gerät gespeichert.', 'Saved for this device.'],
  'soundcheck.gespeichertFehl': ['Speichern ist gerade nicht möglich.', 'Could not save right now.'],
  'soundcheck.gespeichertTipp': ['Mit Eingabe kommst du zurück.', 'Press Enter to go back.'],
  'soundcheck.blickTakt': ['Dein Takt', 'Your timing'],
  'soundcheck.blickKlang': ['Dein Klang', 'Your sound'],
  'soundcheck.blickSeiten': ['Links & rechts', 'Left & right'],
  'soundcheck.kurzTakt': [
    'Das Mitklopfen ist freiwillig. Im Spiel kannst du in deinem Tempo schreiben.',
    'Tapping along is optional. In the game you can type at your own pace.'
  ],
  'soundcheck.kurzSeiten': [
    'Beginne leise. Du solltest den ersten Klick links hören, den zweiten rechts. Es wird nichts aufgenommen.',
    'Start at low volume. You should hear the first click on the left and the second on the right. Nothing is recorded.'
  ],
  'soundcheck.infoStumm': ['Der Ton ist aus.', 'Sound is muted.'],
  'soundcheck.tonAnTipp': ['Drück ← oder wähle „Ton an“.', 'Press ← or choose Unmute.'],
  'soundcheck.infoVersatz': ['Geschätzter Versatz für dieses Gerät.', 'Estimated audio offset for this device.'],
  'soundcheck.infoTakt': ['Mit der Leertaste im Takt klopfen.', 'Tap Space along with the beat.'],
  'soundcheck.infoBleibt': ['Deine bisherige Einstellung bleibt erhalten.', 'Your existing setting stays unchanged.'],
  'soundcheck.infoSteuerung': ['↑ lauter    ↓ leiser    ← stumm', '↑ louder    ↓ quieter    ← mute'],
  'soundcheck.tonAus': ['Ton aus', 'Mute'],
  'soundcheck.tonAn': ['Ton an', 'Unmute'],
  'soundcheck.leiser': ['Leiser', 'Quieter'],
  'soundcheck.lauter': ['Lauter', 'Louder'],
  'soundcheck.nochmal': ['Noch einmal', 'Try again'],
  'soundcheck.aufBarn': ['Hinter der Scheune', 'Behind the Barn'],
  'soundcheck.uebernehmen': ['Übernehmen ↵', 'Apply ↵'],
  'soundcheck.hauptmenue': ['Hauptmenü ↵', 'Main menu ↵'],
  'soundcheck.ueberspringen': ['Überspringen ↵', 'Skip ↵'],

  // Lichtwahl-Zusatz
  'licht.escZurueck': ['Esc zurück', 'Esc back'],

  // Sprachschalter #sprache und Barrierefreiheit
  'sprache.titel': ['Menüsprache', 'Menu language'],
  'sprache.option.de': ['Deutsch', 'Deutsch'],
  'sprache.option.en': ['English', 'English'],
  'a11y.nav': ['Am Pult', 'At the Decks'],
  'a11y.spracheGruppe': ['Menüsprache', 'Menu language'],
  'a11y.spracheAktiv': ['Menüsprache: Deutsch.', 'Menu language: English.'],
  'a11y.leertaste': ['Leertaste', 'Space'],

  // Wochentage (Marathon-Stand)
  'wochentag.Freitag': ['Freitag', 'Friday'],
  'wochentag.Samstag': ['Samstag', 'Saturday'],
  'wochentag.Sonntag': ['Sonntag', 'Sunday'],
  'wochentag.Montag': ['Montag', 'Monday']
})

export const TEXTE = Object.freeze({
  de: Object.freeze(Object.fromEntries(Object.entries(PAARE).map(([k, [de]]) => [k, de]))),
  en: Object.freeze(Object.fromEntries(Object.entries(PAARE).map(([k, [, en]]) => [k, en])))
})

function standardSpeicher() {
  try { return globalThis.localStorage ?? null } catch { return null }
}

/** Normalisiert Sprachcodes wie "DE", "en-US" auf "de" oder "en". */
export function normalisiereSprache(wert, ersatz = STANDARD_SPRACHE) {
  const rueckfall = SPRACHEN.includes(ersatz) ? ersatz : STANDARD_SPRACHE
  if (typeof wert !== 'string') return rueckfall
  const kurz = wert.trim().toLowerCase().split(/[-_]/)[0]
  return SPRACHEN.includes(kurz) ? kurz : rueckfall
}

/** Liest die Geräte-Menüsprache unabhängig von Tastaturlayout und Spielerstand. */
export function liesSprache(speicher = standardSpeicher()) {
  try {
    return normalisiereSprache(speicher?.getItem?.(SPEICHER_SCHLUESSEL), STANDARD_SPRACHE)
  } catch {
    return STANDARD_SPRACHE
  }
}

/** Speichert die Menüsprache dauerhaft auf diesem Gerät. */
export function speichereSprache(wert, speicher = standardSpeicher()) {
  const code = normalisiereSprache(wert)
  try { speicher?.setItem?.(SPEICHER_SCHLUESSEL, code) } catch {}
  return code
}

/** Schaltet sofort zwischen DE und EN um und sichert optional auf dem Gerät. */
export function wechsleSprache(aktuell, speicher = standardSpeicher()) {
  const neu = normalisiereSprache(aktuell) === 'de' ? 'en' : 'de'
  return speicher === null ? neu : speichereSprache(neu, speicher)
}

/** Reine Übersetzung mit Platzhalter-Ersetzung; eingesetzte Eigennamen bleiben unverändert. */
export function text(sprache, schluessel, werte = null) {
  const code = normalisiereSprache(sprache)
  const vorlage = TEXTE[code][schluessel] ?? TEXTE[STANDARD_SPRACHE][schluessel] ?? schluessel
  if (!werte) return vorlage
  return vorlage.replace(/\{(\w+)\}/g, (_, k) => (k in werte && werte[k] != null ? String(werte[k]) : ''))
}

export function datumText(sprache, ms, kurz = false) {
  const gebiet = normalisiereSprache(sprache) === 'en' ? 'en-GB' : 'de-DE'
  return kurz
    ? new Date(ms).toLocaleDateString(gebiet, { day: '2-digit', month: '2-digit' })
    : new Date(ms).toLocaleDateString(gebiet)
}

export function prozentText(sprache, n) {
  const z = Math.round(n * 100)
  return normalisiereSprache(sprache) === 'en' ? z + '%' : z + ' %'
}

export function wochentagText(sprache, tag) {
  if (!tag || !WOCHENTAGE.includes(tag)) return tag ?? ''
  return text(sprache, 'wochentag.' + tag)
}

export function abendZeile(sprache, abend) {
  if (!abend) return text(sprache, 'modi.standardZeile')
  const schluessel = 'abend.' + abend.wort
  const code = normalisiereSprache(sprache)
  return schluessel in TEXTE[code] ? TEXTE[code][schluessel] : (abend.zeile ?? text(code, 'modi.standardZeile'))
}

/** Erklärt, warum ein Raum noch gesperrt ist, ohne interne Spielwerte zu verändern. */
export function sperrHinweis(sprache, freischalt, raumLabel = r => r) {
  const code = normalisiereSprache(sprache)
  if (!freischalt || typeof freischalt !== 'object') return text(code, 'gesperrt.standard')
  if (freischalt.nach === 'barn') return text(code, 'gesperrt.nachWiese')
  if (typeof freischalt.nach === 'string' && freischalt.nach) {
    return text(code, 'gesperrt.nachRaum', { raum: raumLabel(freischalt.nach) })
  }
  if (Number.isFinite(freischalt.abende) && freischalt.abende >= 1) {
    return freischalt.abende === 1
      ? text(code, 'gesperrt.einAbend')
      : text(code, 'gesperrt.abende', { anzahl: Math.floor(freischalt.abende) })
  }
  if (typeof freischalt.hinweis === 'string' && freischalt.hinweis.trim()) return freischalt.hinweis.trim()
  return text(code, 'gesperrt.standard')
}

export function fingerText(sprache, layout, taste) {
  const code = normalisiereSprache(sprache)
  if (taste === ' ') return text(code, 'finger.leertaste')
  const reihe = 'asdfjkl' + (layout === 'us' ? ';' : 'ö')
  const i = reihe.indexOf(taste)
  if (i < 0) return text(code, 'finger.grund')
  const hand = text(code, i < 4 ? 'finger.links' : 'finger.rechts')
  const namen = ['finger.klein', 'finger.ring', 'finger.mittel', 'finger.zeig']
  return text(code, 'finger.muster', {
    taste: taste.toUpperCase(),
    hand,
    finger: text(code, namen[Math.min(i, 7 - i)])
  })
}

/** Reiner Zustand des sichtbaren Zwei-Stufen-Schalters #sprache mit Kind-aria-pressed. */
export function sprachschalter(sprache = STANDARD_SPRACHE) {
  const aktiv = normalisiereSprache(sprache)
  return {
    id: 'sprache',
    aktiv,
    gruppeLabel: text(aktiv, 'a11y.spracheGruppe'),
    wechselMeldung: text(aktiv, 'a11y.spracheAktiv'),
    optionen: SPRACHEN.map(code => ({
      code,
      text: code.toUpperCase(),
      aktiv: code === aktiv,
      ariaPressed: code === aktiv ? 'true' : 'false',
      ariaLabel: text(aktiv, 'sprache.option.' + code)
    }))
  }
}

/** Normalisierte Kurzform zum sprachbewussten Tippen im Menü. */
export const kurzWort = t => String(t ?? '')
  .normalize('NFC')
  .trim()
  .replace(/\s+/g, ' ')
  .toLocaleLowerCase('de')
  .replaceAll('ö', 'oe')
  .replaceAll('ü', 'ue')
  .replaceAll('ä', 'ae')
  .replaceAll('ß', 'ss')
  .replace(/[ -]/g, '')

// Der gedruckte Name hat Vorrang. „s“ trifft Spree und „f“ Fantastiphos.
// Die zweite Suche erfasst auch das vollständige Tourkürzel.
export function abendTreffer(abende, eingabe) {
  const w = kurzWort(eingabe)
  if (!w) return
  return abende.find(a => kurzWort(a.name ?? a.wort).startsWith(w))
    ?? abende.find(a => kurzWort(a.wort).startsWith(w))
}

/** Ordnet Tippeingaben im Hauptmenü sprachbewusst stabilen internen IDs zu. */
export function startBefehl(sprache, eingabe, { abende = [], trefferAnzahl = 0 } = {}) {
  const code = normalisiereSprache(sprache)
  const w = kurzWort(eingabe)
  if (!w) return null
  if (w === '?') return { art: 'marke', id: 'hilfe', wort: false }
  const abend = abendTreffer(abende, w)
  if (abend && (kurzWort(abend.name) === w || kurzWort(abend.wort) === w))
    return { art: 'abendSofort', abend }
  if (abend && !trefferAnzahl) return { art: 'abend', abend }

  if (code === 'de') {
    if ('weiter'.startsWith(w)) return { art: 'marke', id: 'weiter' }
    if (w === 't') return { art: 'marke', id: 'tutorial' }
    if (w === 's') return { art: 'marke', id: 'spieler' }
    if (w === 'i' || w === ',') return { art: 'marke', id: 'einstellungen', wort: false }
    if ('nacht'.startsWith(w)) return { art: 'marke', id: 'nacht' }
    for (const id of ['marathon', 'endlos']) {
      if (id.startsWith(w)) return { art: 'extra', id: 'nacht', extra: id }
    }
    return null
  }

  // EN: sichtbare englische Bezeichnungen und kanonische Kurztasten ohne Kollisionen.
  if (w === 'i' || w === ',') return { art: 'marke', id: 'einstellungen', wort: false }
  if (w === 't') return { art: 'marke', id: 'tutorial' }
  if ('continue'.startsWith(w) || 'resume'.startsWith(w)) return { art: 'marke', id: 'weiter' }
  if ('endless'.startsWith(w) || 'endlos'.startsWith(w)) return { art: 'extra', id: 'nacht', extra: 'endlos' }
  if (w.length >= 2 && 'marathon'.startsWith(w)) return { art: 'extra', id: 'nacht', extra: 'marathon' }
  if (!trefferAnzahl && ('nights'.startsWith(w) || 'nacht'.startsWith(w))) return { art: 'marke', id: 'nacht' }
  if (!trefferAnzahl && 'weiter'.startsWith(w)) return { art: 'marke', id: 'weiter' }
  return null
}

/** Erkennt sprachbewusst Bestätigung und Ablehnung auf der Gästelisten-Frage. */
export function frageAntwort(sprache, eingabe) {
  const w = kurzWort(eingabe)
  if (w === 'ja' || w === 'yes') return 'ja'
  if (w === 'nein' || w === 'no') return 'nein'
  return null
}

/** Gebundener Helfer für eine aktive Sprache. */
export function uebersetzer(sprache = STANDARD_SPRACHE) {
  const code = normalisiereSprache(sprache)
  return Object.freeze({
    sprache: code,
    t: (schluessel, werte) => text(code, schluessel, werte),
    datum: (ms, kurz) => datumText(code, ms, kurz),
    prozent: n => prozentText(code, n),
    wochentag: tag => wochentagText(code, tag),
    abendZeile: abend => abendZeile(code, abend),
    sperrHinweis: (freischalt, raumLabel) => sperrHinweis(code, freischalt, raumLabel),
    finger: (layout, taste) => fingerText(code, layout, taste),
    schalter: () => sprachschalter(code)
  })
}
