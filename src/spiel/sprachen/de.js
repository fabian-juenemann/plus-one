/**
 * Alles Deutsche, das im Code gebraucht wird. Die Zeilen der Nacht stehen in texte/. Wer hier etwas ändert, ändert nur den Wortlaut: Die Namen links gehören dem Code.
 * {f} und {j} sind die fühlbaren Tasten der Tastatur, andere geschweifte Namen setzt der Code ein.
 */
export default {
  id: 'de', name: 'Deutsch', ordner: 'texte/',
  saetze: {
    'genau so': 'Genau so.', 'im takt': 'Im Takt.',
    'finger hin': 'Grundreihe · Zeigefinger auf {f} und {j}, die Tasten mit den Stegen.',
    'alle tasten offen': 'Alle Tasten sind offen. Mit lernen geht es zurück.', 'zehn finger': 'Zehn Finger, von der Grundreihe an. Mit alles sind wieder alle Tasten offen.',
    'hör zu': 'Erst hören, dann du mit {taste}.', 'erst hören': 'Erst hören, dann du.', 'gleich du': 'Gleich du.', 'einsatz': 'Gleich du. Bei jedem Kreis {taste}.', 'jetzt du': 'Jetzt du.', 'jeder kreis': 'Jetzt du. Bei jedem Kreis {taste}.', 'alle zusammen': 'Alle zusammen.', 'noch mal': 'Noch mal, alle zusammen.',
    'sitzt': 'Sitzt.', 'läuft': 'Läuft.', 'etwas früh': 'Läuft. Du bist dem Bass voraus.', 'etwas spät': 'Läuft. Du lehnst dich zurück.', 'jetzt rechts': 'Jetzt die andere Hand.', 'gleich weiter': 'Gleich geht es weiter.', 'der wirbel': 'Der Wirbel.'
  },
  /** Kurze Wörter aus dieser Welt für den Takt-Modus, alle klein. Gespielt wird nur, was mit den offenen Tasten geht. */
  taktworte: ('da ja das saal fall falls lass alle nadel kanal laden sand land lade kelle kasse leise lande jede ende danke dank skala ' +
    'leder linie rille regler leiser drei drin freien linse kleid riss ried tal takt halt hall tanz teller hast laut licht nacht luft tief dreh hut hand ' +
    'kick deck clap snare echo dicht sound gong ton hoch loop drop tor sog gold bass beat nebel pult platte treppe zwei wand welle').split(' ')
}
