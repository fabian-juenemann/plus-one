// Kurze Einsätze für Tasten, die auch nach dem Kürzen tatsächlich in die
// Hand gehören. Die Spieltexte haben Vorrang. Dieser kleine Vorrat hilft,
// wenn eine Sprache einen Griff kaum kennt oder der Raum ihn nicht anbietet.
import { SPRACHE } from '../../sprachen/aktiv.js'
import { LAYOUT } from '../../layouts/aktiv.js'
import { offeneGriffe, sicher, validiereKoennen } from '../koennen.js'
import { auftrittstext } from './auftrittsgriffe.js'
import { GENUG, STUFEN } from './stufen.js'
import { kennung } from './texte.js'

const en = {
  z: ['Soft jazz', 'A low buzz', 'Blue haze', 'Bass fuzz', 'Jazz on ice', 'Freeze', 'In the zone', 'A dizzy beat'],
  x: ['Mix it', 'Next up', 'Six kicks', 'An extra beat', 'Exit signs', 'Max volume', 'Relax', 'Bass reflex'],
  q: ['Quiet now', 'Quick cut', 'One request', 'The queue', 'Bass quake', 'A quiet room', 'Quick fade', 'So quiet', 'Quieter', 'Equal levels',
    'My shoe squeaks', 'One quick hug', 'Quite a crowd', 'A quiet smile', 'We skip the queue', 'A tiny squeak', 'A quick wave', 'It goes quiet'],
  ja: ['Say ja to Mina', 'Mina says ja', 'A soft ja', 'I say ja'],
  fa: ['Mina sings fa', 'A soft fa', 'One more fa', 'Sing fa with me'],
  y: ['Your turn', 'Stay here', 'Only you', 'Play on', 'My way', 'Easy now', 'Yes please', 'New vinyl'],
  // Auf QWERTZ begegnet die Hand den deutschen Tasten in der Stadt.
  ö: ['From Neukölln', 'To Köpenick', 'Past Görli'],
  ü: ['At Südkreuz', 'To Grünau', 'Near Tegel Süd', 'Grünau'],
  ä: ['Späti run', 'At the Späti', 'Späti lights', 'Späti'],
  ß: ['On Torstraße', 'To Weißensee', 'Up Revaler Straße', 'Torstraße'],
  "'": ["It's on", "Let's go", "That's it", "I'm in"],
  ',': ['Wait, wait', 'One, two', 'Now, go', 'Slow, slow'],
  '?': ['Again?', 'All in?', 'Ready?', 'One more?']
}

const de = {
  z: ['Zwei Beats', 'Kurz still', 'Zum Takt', 'Zeitlupe', 'Jetzt', 'Ein Zug', 'Tanz mit', 'Ganz nah'],
  x: ['Im Mix', 'Sechs Boxen', 'Extra Bass', 'Ein Taxi', 'Im Remix', 'Die Box', 'Ein Mix', 'Maximal',
    'Die Box knackt', 'Das Taxi hupt', 'Ein extra Takt', 'Ganz entspannt im Taxi', 'Ein weicher Mix',
    'Boxen an', 'Die Boxen singen', 'Der Mix sitzt', 'Eine Box summt', 'Noch ein Remix'],
  q: ['Quer im Raum', 'Die Quelle', 'Quer zur Bar', 'Es quietscht', 'Ein Quartett', 'Ein Quadrat',
    'Quasi lautlos', 'Quatsch', 'Frequenz', 'Querfader', 'Mina macht Quatsch', 'Die Sohle quietscht',
    'Quer durch den Saal', 'Ein leises Quak', 'Licht im Quadrat', 'Quer zum Pult', 'Ein Schuh quietscht',
    'Zwei Lichtquadrate', 'Ein Frosch quakt', 'Ein leises Quietschen', 'Die Box quiekt', 'Ein kleiner Querkopf'],
  y: ['Vinyl', 'Ein Synth', 'Die Party', 'Der Rhythmus', 'Das Handy', 'Ein Delay', 'Hey, du', 'Zwei Synths',
    'Vinyl knistert', 'Mein Handy summt', 'Hey, Mina', 'Nur der Rhythmus', 'Schwarzes Vinyl', 'Eine Party',
    'Der Synth singt', 'Handy aus', 'Hey, komm rein', 'Im Rhythmus'],
  ja: ['Ja klar', 'Ja gern', 'Ja und wie', 'Ja bitte'],
  fa: ['Mina singt fa', 'Ein leises fa', 'Noch ein fa', 'Sing ein fa'],
  ö: ['Hör hin', 'Noch höher', 'Die Töne'],
  ü: ['Die Tür', 'Zurück', 'Nur für uns'],
  ä: ['Die Bässe', 'Es trägt', 'Noch näher'],
  ß: ['Ganz heiß', 'Die Straße', 'Fuß im Takt', 'Weißes Licht'],
  "'": ["Los geht's", "Gib's her", "Das war's", "Wie geht's"],
  ',': ['Eins, zwei', 'Ja, jetzt', 'Los, komm', 'Da, genau'],
  '?': ['Noch mal?', 'Bereit?', 'Mehr Bass?', 'Alles klar?']
}

// Erst die seltensten offenen Griffe. Auch nach einem Sprachwechsel oder
// auf der letzten Stufe zählen die bisherigen Versuche auf dieser Tastatur.
// Für die Karriere bleiben die eigenen fehlerfreien Serien maßgeblich.
function ziel(z) {
  if (/^[a-z]$/.test(z)) return GENUG
  if ('äöü'.includes(z) || z === 'ß' && SPRACHE.id === 'en') return 3
  if ("ß.,?'".includes(z)) return 4
  return 0
}

// Nur eine aktuelle, passende Hand darf die Auswahl ergänzen. Das Modell
// der Tastatur bleibt unverändert. Kein Vorschlag verdient eine Freigabe.
export function lernhand(hand, zielNr) {
  if (hand?.v !== 2 || hand.layout !== LAYOUT.id || !validiereKoennen(hand)) return null
  const aktuell = offeneGriffe(hand, zielNr)
  return { sicher: sicher(hand), wort: hand.wort, ...(aktuell ? { aktuell, zielNr } : {}) }
}

export function fehltNoch(modell, stufe, hand, lernt) {
  const neu = STUFEN[stufe]
  const griffe = STUFEN.slice(0, stufe + 1).flat()
    .filter(z => lernt && modell.anzahl(z) < ziel(z) || hand && /^[a-z]$/.test(z) && !hand.sicher.includes(z))
    .sort((a, b) => modell.anzahl(a) - modell.anzahl(b) || Number(neu.includes(b)) - Number(neu.includes(a)))
  if (hand && !hand.wort) griffe.unshift(SPRACHE.id === 'en' ? 'fa' : 'ja')
  // Die Reihenfolge untereinander folgt weiter der bisherigen Seltenheit.
  // Nur bereits offene Zeichen können in die Hand kommen.
  return hand?.aktuell ? griffe.sort((a, b) => Number(hand.aktuell.includes(b)) - Number(hand.aktuell.includes(a))) : griffe
}

export function griffzeilen(z, offen, sprache = SPRACHE.id, zielNr) {
  const ort = auftrittstext(zielNr, z, sprache, offen)
  const liste = (ort ? [ort] : []).concat((sprache === 'en' ? en : de)[z] ?? [])
  return liste.filter(text => [...text.toLowerCase()].every(c => offen.has(c)))
    .map(text => ({ id: kennung(text), art: 'zeile', moment: 'groove', raum: 'ueberall', stamm: [],
      zeilen: [{ text, wirkungen: [] }] }))
}
