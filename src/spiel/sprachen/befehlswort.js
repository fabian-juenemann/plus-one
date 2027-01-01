// Beim Einlesen der Startauskunft ist noch kein Gast bestätigt.
// Die Rast trägt ihre Sprache selbst und braucht keine Startwahl.
// Die Schlüssel bleiben auch in englischen Partien die Namen der Aktionen.
// So können Einstieg und Spiel die verfügbare Auswahl jederzeit ändern.
const WORTE = new Map(Object.entries({
  weiter: 'resume', lauter: 'louder', leiser: 'quieter', ohren: 'sync', klang: 'sound',
  schluss: 'quit', spieler: 'switch player', 'zum anfang': 'menu', 'letzte platte': 'last record',
  buch: 'book', nacht: 'night', takt: 'rhythm', lichter: 'lights', kombo: 'combo',
  mehr: 'more', lernen: 'learn', alles: 'all keys', bleiben: 'stay', hilfe: 'help',
  passt: 'ok', 'mehr bass': 'more bass', 'weniger bass': 'less bass',
  'wie immer': 'as usual', 'lieber mond': 'moon', 'lieber lametta': 'tinsel',
  'wieder rein': 'back inside', zurück: 'back'
}))

export const befehlswort = (wort, sprache) => sprache === 'en' ? WORTE.get(wort) ?? wort : wort
