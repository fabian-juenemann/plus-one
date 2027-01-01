/**
 * Deutsch, QWERTZ, Laptop (ISO). Reine Daten, gelesen von kern/lernen/tastatur.js und stufen.js. Ein neues Layout ist eine neue Datei mit denselben Feldern und ein Eintrag in aktiv.js.
 * Finger 0 bis 9 von links nach rechts: 0 kleiner links, 3 Zeigefinger links, 4 und 5 Daumen, 6 Zeigefinger rechts, 9 kleiner rechts.
 */
export default {
  id: 'de', name: 'Deutsch (QWERTZ)',
  /** Je Reihe: Name, Zeile 0 bis 3, Lage der ersten Taste in Tastenbreiten, dann [KeyboardEvent.code, ohne Umschalt, mit Umschalt, Finger] */
  reihen: [
    ['zahlen', 0, 1, [
      ['Digit1', '1', '!', 0], ['Digit2', '2', '"', 1], ['Digit3', '3', '§', 2], ['Digit4', '4', '$', 3], ['Digit5', '5', '%', 3],
      ['Digit6', '6', '&', 6], ['Digit7', '7', '/', 6], ['Digit8', '8', '(', 7], ['Digit9', '9', ')', 8], ['Digit0', '0', '=', 9], ['Minus', 'ß', '?', 9]]],
    ['oben', 1, 1.5, [
      ['KeyQ', 'q', 'Q', 0], ['KeyW', 'w', 'W', 1], ['KeyE', 'e', 'E', 2], ['KeyR', 'r', 'R', 3], ['KeyT', 't', 'T', 3],
      ['KeyY', 'z', 'Z', 6], ['KeyU', 'u', 'U', 6], ['KeyI', 'i', 'I', 7], ['KeyO', 'o', 'O', 8], ['KeyP', 'p', 'P', 9], ['BracketLeft', 'ü', 'Ü', 9], ['BracketRight', '+', '*', 9]]],
    ['mitte', 2, 1.75, [
      ['KeyA', 'a', 'A', 0], ['KeyS', 's', 'S', 1], ['KeyD', 'd', 'D', 2], ['KeyF', 'f', 'F', 3], ['KeyG', 'g', 'G', 3],
      ['KeyH', 'h', 'H', 6], ['KeyJ', 'j', 'J', 6], ['KeyK', 'k', 'K', 7], ['KeyL', 'l', 'L', 8], ['Semicolon', 'ö', 'Ö', 9], ['Quote', 'ä', 'Ä', 9], ['Backslash', '#', "'", 9]]],
    ['unten', 3, 1.25, [
      ['IntlBackslash', '<', '>', 0], ['KeyZ', 'y', 'Y', 0], ['KeyX', 'x', 'X', 1], ['KeyC', 'c', 'C', 2], ['KeyV', 'v', 'V', 3], ['KeyB', 'b', 'B', 3],
      ['KeyN', 'n', 'N', 6], ['KeyM', 'm', 'M', 6], ['Comma', ',', ';', 7], ['Period', '.', ':', 8], ['Slash', '-', '_', 9]]]
  ],
  /** Breite der linken Umschalttaste im Bild. */ umschaltLinks: 1.25,
  /** Worauf jeder Finger ruht. */ heim: ['a', 's', 'd', 'f', ' ', ' ', 'j', 'k', 'l', 'ö'],
  /** Die zwei Tasten mit dem Strich zum Fühlen. */ fuehlbar: ['f', 'j'],
  /**
   * Lehrreihenfolge. Grundlage: TIPP10-Lehrplan 2006 (asdfjkl, en, ri, th, cu, Umschalt, g. om bw z, vp ...), hier: Umschalt erst nach den Umlauten, weil Zeilen in Kleinschreibung im Club nach Plakat aussehen und nicht nach Anfängerkurs.
   * Auswahl und Regeln rechnen mit festen Stufen: Immer 14 Stufen, ab 9 Satzzeichen und Seltenes, auf 10 die Umschalttasten. ⇧l und ⇧r sind Umschalt links und rechts.
   */
  stufen: [
    [...'asdfjklöen '], [...'ri'], [...'th'], [...'cu'], [...'go'], [...'mb'], [...'wz'], [...'pv'], [...'üä'],
    ['ß', '.'], ['⇧l', '⇧r'], [',', '?'], [...'yxq'],
    [...'0123456789', '-', "'", '"', '!', ':'] // Diese Satzzeichen stehen fast nirgends, der Ton ist trocken.
  ],
  /** Tasten der Grundreihe, die in Sätzen nicht vorkommen. Offen von Anfang an, aber niemand wartet auf sie. */ nurTor: '',
  /** Auf diese Buchstaben wartet der Lernweg nur kurz. */ selten: 'jöüäqxy',
  /** Diese kommen für Neue nacheinander und nicht alle in einer Zeile, dazu die Ziffern. */ schonung: 'qxyjäöüß',
  /** Takt-Modus: welche Tasten zuerst, die Fingerläufe, die Tasten zum Mitklopfen. */ taktfolge: 'fjdkslaö', laeufe: ['asdf', 'fdsa', 'jklö', 'ölkj'], klopftasten: ['f', 'j', 'd', 'k']
}
