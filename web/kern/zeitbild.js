import { setminuten } from './setzeit.js'

// Die Tonregie gibt das Ende vor. Hier läuft keine zweite Uhr.
const letzte = en => en ? 'Last track' : 'Letzte Platte'
const minuten = (n, en) => en ? n + ' min' : n + ' Min.'
const uhr = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')

export function pultzeit(zeit, sprache) {
  if (!zeit || zeit.fertig) return ''
  const en = sprache === 'en'
  if (zeit.letzte) return letzte(en)
  if (!Number.isFinite(zeit.rest)) return ''
  if (zeit.rest <= 0) return minuten(Math.floor(zeit.gespielt / 60), en) + (en ? ' played' : ' gespielt')
  const n = Math.min(zeit.minuten, Math.ceil(zeit.rest / 60))
  return en ? minuten(n, true) + ' left' : 'Noch ' + minuten(n, false)
}

// In der Pause steht der Schätzwert still in der freien Fragezeile.
// Rückmeldungen zu Pegel, Speichern und Profilwechsel gehen vor.
export function pausenzeit(z, zeit, sprache) {
  if (z.frage || !zeit || zeit.fertig || !Number.isFinite(zeit.rest)) return z
  const en = sprache === 'en'
  const rest = uhr(Math.max(1, Math.ceil(zeit.rest)))
  const titel = zeit.letzte ? letzte(en) : 'Set'
  const angabe = zeit.rest <= 0
    ? uhr(Math.floor(zeit.gespielt)) + (en ? ' played' : ' gespielt')
    : en ? 'about ' + rest + ' left' : 'noch ca. ' + rest
  return { ...z, frage: titel + ' · ' + angabe }
}

// Die Auskunft am Eingang enthält nur eine kleine Zusammenfassung.
// Der ursprüngliche Zeitplan älterer Spielstände bleibt unangetastet.
export function setstand(o) {
  const minuten = setminuten(o.raum)
  const rest = Math.max(0, minuten * 60 - o.imRaum)
  return { minuten, gespielt: o.imRaum, rest, letzte: !!o.regie.letzte }
}

export function ausblick(raum, stand, sprache) {
  if (stand?.raum === raum && stand.setzeit) return pultzeit(stand.setzeit, sprache)
  const en = sprache === 'en'
  return (en ? 'About ' : 'Ca. ') + minuten(setminuten(raum), en)
}

export function setkopf(m, sprache) {
  if (m.seite !== 'start') return ''
  const id = m.f?.id
  if (id === 'tutorial' && m.erstesSet) return 'Set · ' + ausblick('barn', null, sprache)
  if (id === 'weiter' && m.weiter?.art === 'auftritt') {
    const w = m.weiter
    return ausblick(w.raum, w.fortsetzen ? w : null, sprache)
  }
  if (id === 'karriere' && m.gefuehrt && !m.generalprobe &&
      m.karte.begonnen && !m.karte.naechster.besucht)
    return 'Set · ' + ausblick(m.karte.naechster.raum, null, sprache)
  return ''
}
