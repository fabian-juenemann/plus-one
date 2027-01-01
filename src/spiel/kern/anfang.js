/** Die ganze Auskunft für die Tür. Keine Gastnummern, Anschlagfolgen,
 * Gerätemeldungen oder Dateinamen verlassen sie. */
import { laufbahn } from './karriere.js'
import { erledigt } from './ruf.js'
import { setstand } from './zeitbild.js'
import { freigabe } from './freigabe.js'
export { istLaufbahn, aelter } from './karriere.js'
export { istLesestand, trageEin } from './lesestellen.js'
import { stunde } from '../licht/tageszeit.js'
import { finde } from './wiederkehr.js'
import { ANFANG, spielart, tageslauf } from './spielarten.js'
import { abende, raumliste, raumname } from './raumwechsel.js'
import { gueltig } from './fortsetzung.js'
export { gueltig, EIGEN } from './fortsetzung.js'
export { ANFANG, spielart } from './spielarten.js'

const TAG = ['Freitag', 'Samstag', 'Sonntag', 'Montag']
const zweistellig = n => String(n).padStart(2, '0')
const uhr = h => { const m = Math.floor(((h % 24 + 24) % 24) * 60 + 1e-7); return zweistellig(Math.floor(m / 60)) + ':' + zweistellig(m % 60) }
const werte = { laut: .55, raum: 1, koerper: .3, anlage: 'mitte', sanft: false, ohneLichter: false, ohneKombo: false, sprache: 'de', layout: 'de', bildbreite: 'auto' }
const jaNein = [true, false]
export const erlaubt = {
  laut: { min: .05, max: 1, schritt: .05 }, raum: { min: 0, max: 1 }, koerper: { min: 0, max: 1 },
  anlage: ['mitte', 'nah', 'weit'], sanft: jaNein, ohneLichter: jaNein, ohneKombo: jaNein, sprache: ['de', 'en'], layout: ['de', 'us'], bildbreite: ['auto', 1920, 1600, 1440, 1280]
}
const orte = raumliste().map(({ raum, name, adresse }) => ({ raum, name, adresse, ort: '/?ort=' + raum, endlos: '/?endlos=' + raum, takt: '/?takt=' + raum }))
const abendwahl = abende()

function zeit(o, plan) {
  const p = plan[o.nr], a = o.verlaengert ? 1 : Math.min(1, o.imRaum / ((o.minuten || p.minuten) * 60))
  return p.zeit ? p.zeit[0] + (p.zeit[1] - p.zeit[0]) * a : stunde({ raum: p.raum, anteil: a, allein: plan.length === 1 })
}
// Ein Abstecher kann bei der Rückkehr den gesamten Plan ersetzen.
function rueckwegFrei(weg, frei) {
  if (weg == null) return true
  if (!frei.plan(weg.plan) || !Number.isInteger(weg.nr) || weg.plan[weg.nr]?.raum !== weg.raum ||
      typeof weg.adresse !== 'string' || !/^\/(?:index\.html)?(?:\?[^#\r\n]*)?$/.test(weg.adresse)) return false
  try {
    const w = spielart(weg.adresse.replace(/^\/(?:index\.html)?/, ''))
    return w.art === 'nacht' && frei.wahl(w) && frei.raum(weg.raum)
  } catch { return false }
}

function heute(o, jetzt, frei) {
  if (typeof o?.adresse !== 'string' || o.adresse && !/^\?[^#\r\n]*$/.test(o.adresse)) return null
  let w
  try { w = spielart(o.adresse) } catch { return null }
  const stand = w.art === 'nacht' && frei.wahl(w) && finde(o, { plan: w.plan, adresse: o.adresse, jetzt })
  if (!stand || !frei.raum(stand.raum) || !rueckwegFrei(stand.rueckweg, frei)) return null
  return { raum: stand.raum, name: raumname(stand.raum), uhr: uhr(zeit(stand, w.plan)), adresse: '/' + o.adresse }
}
function weiter(o, art, frei) {
  if (!gueltig(o, art) || o.fertig || !frei.raum(o.raum) && !(art === 'auftritt' && o.raum === 'barn')) return null
  const w = spielart(o.adresse)
  if (art !== 'auftritt' && !frei.wahl(w)) return null
  const h = art === 'endlos' ? tageslauf(o.gesamt) : zeit(o, w.plan)
  return { raum: o.raum, name: raumname(o.raum), uhr: uhr(h), adresse: '/' + o.adresse,
    ...(o.regie.raum === 'weg' ? { unterwegs: { raum: o.regie.moment === 'rast' ? 'hof' : 'gang', nach: o.regie.ziel } } : {}),
    ...(art === 'marathon' ? { tag: TAG[Math.floor(h / 24)], nr: o.nr + 1, von: w.plan.length } : {}) }
}
const zahl = n => Number.isFinite(n) ? n : null
const text = s => typeof s === 'string' ? s.slice(0, 60) : null
function eintrag(n) {
  return { von: n.von, bis: zahl(n.bis), anschlaege: zahl(n.anschlaege), minuten: zahl(n.minuten), tempo: zahl(n.tempo),
    raum: text(n.raeume?.at?.(-1)?.raum), platte: text(n.platten?.at?.(-1)?.titel), zeile: text(n.zeile?.text) }
}
const getippt = l => !!(l?.m?.a > 0 || l?.w?.ruht?.m?.a > 0 || Array.isArray(l?.vl) && l.vl.some(v => v?.[0] > 0))

export function anfang({ gaeste, mensch, lies, jetzt = Date.now() }) {
  const e = lies('einstellungen') ?? {}, g = lies('geraet'), einstellungen = {}
  for (const [k, standard] of Object.entries(werte)) {
    const v = k === 'bildbreite' ? g?.bildbreite : k === 'layout' && g?.layout !== undefined ? g.layout : e[k], a = erlaubt[k]
    einstellungen[k] = Array.isArray(a) ? a.includes(v) ? v : standard : Number.isFinite(v) ? Math.min(a.max, Math.max(a.min, v)) : standard
  }
  const buch = lies('nachtbuch'), l = Array.isArray(buch?.naechte) ? buch.naechte.filter(n => Number.isFinite(n?.von)) : []
  const offen = lies('nachtbuch-heute'), n = lies('nacht'), m = lies('marathon'), endlos = lies('endlos'), ort = lies('ort')
  const karriere = laufbahn(lies('karriere')), gastspiel = lies('auftritt')
  // Nur Fortsetzungen sind hier wählbar. Den Erstbesuch führt das Menü
  // über die Einladung, auch wenn ein alter Abend noch im Speicher liegt.
  const frei = freigabe(karriere)
  const auftritt = erledigt(gastspiel, karriere.ruf?.lauf) ? null : weiter(gastspiel, 'auftritt', frei)
  if (auftritt) auftritt.setzeit = setstand(gastspiel)
  if (auftritt && gastspiel.regie.moment === 'einlass') {
    // Der nächste Takt kann zwischen zwei Zeilen gespeichert worden sein.
    const { zeile, pos = 0 } = gastspiel.schreiben
    const uebung = z => z?.fingerprobe && !z.trezor && !z.bseite
    const z = uebung(zeile) && pos < zeile.text.length ? zeile : gastspiel.regie.schlange.find(uebung)
    if (z) auftritt.probe = z.warm ? 'warm' : z.gemischt ? 'generalprobe' : 'ueben'
  }
  const kursFuer = layout => lies(layout === 'us' ? 'grundkurs-us' : 'grundkurs') ??
    (auftritt && !gastspiel.auffrischen && gastspiel.kurs?.layout === layout ? gastspiel.kurs : null)
  const kurs = kursFuer(einstellungen.layout)
  const anderer = kursFuer(einstellungen.layout === 'us' ? 'de' : 'us')
  const kursanzeige = k => ({
    uebt: k?.v === 1 && !k.fertig,
    amPult: k?.v === 1 && k.amPult === true && k.begleitet === true,
    geuebt: k?.v === 1 && k.fertig === true
  })
  const zuletzt = gaeste.liste.find(x => x.id === gaeste.aktiv)?.name ?? null
  const toncheck = lies('toncheck')
  return {
    ...(toncheck?.v === 1 && typeof toncheck.uebersprungen === 'boolean' ? { toncheck: true } : {}),
    spieler: gaeste.liste.map(x => x.name), zuletzt, name: mensch.name, anfang: ANFANG,
    karriere, auftritt,
    nacht: heute(n, jetzt, frei), marathon: weiter(m, 'marathon', frei),
    endlos: weiter(endlos, 'endlos', frei), ort: weiter(ort, 'ort', frei),
    buch: l.slice(-3).reverse().map(eintrag), einstellungen, erlaubt, lichtGewaehlt: typeof e.sanft === 'boolean',
    getippt: getippt(lies('lernen')) || getippt(lies('lernen-us')) || l.some(n => n.anschlaege > 0) || offen?.anschlaege > 0 ||
      [n, m, endlos, ort, gastspiel].some(x => x?.abend?.anschlaege > 0) || karriere.besuche.barn?.treffer > 0,
    ...kursanzeige(kurs),
    ...(anderer?.v === 1 ? { andererKurs: kursanzeige(anderer) } : {}),
    orte: orte.map(o => ({ ...o, gesperrt: !frei.raum(o.raum) })),
    abende: abendwahl.map(a => ({ ...a, gesperrt: !frei.wahl(spielart(a.adresse.slice(1))) }))
  }
}
