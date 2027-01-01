/**
 * Rahmt die Nacht: früh eine Messseite, im letzten Raum eine gleich schwere zweite, am Schluss ein ehrlicher Satz darüber.
 * Beide Seiten liegen zwischen den anderen Zeilen, niemand merkt eine Prüfung. Behauptet wird nur, was sicher ist.
 */
/** Wer außer den Platten genannt werden muss, weil die Lizenz es verlangt (LIZENZEN.md). */
import { SPRACHE } from '../sprachen/aktiv.js'
import { lebt } from './leben.js'
import { darf } from './rechte.js'
const en = SPRACHE.id === 'en'
export const DAZU = en ? ['Applause: “encore cheering” by tim.kahn, edited and level adjusted, CC BY 4.0, freesound.org/s/191527', 'All records split into stems, edited and mixed for tonight.'] : ['Applaus: „encore cheering“ von tim.kahn, geschnitten, Pegel verändert, CC BY 4.0, freesound.org/s/191527', 'Alle Platten für diesen Abend in Spuren zerlegt, geschnitten und gemischt.']
export const KOPF = en ? 'On the decks tonight' : 'Heute auf den Tellern'
/** Zeichen je Zeile, Zeilen je Seite, und so viele Schläge steht eine Seite */ export const BREITE = 60, ZEILEN = 4, SEITE = 12
/** Schläge: So lange steht mindestens die Bilanz, und so lange am Ende noch einmal der Abschied. */ const BILANZ = 24, SCHLUSS = 12, MINDESTENS = 72
/** „CC BY-SA 3.0 DE“ aus der Adresse der Lizenz. */
export const lizenzname = l => { const m = /licenses\/([a-z-]+)\/([\d.]+)(?:\/([a-z]{2}))?/.exec(l ?? ''); return m ? ['CC', m[1].toUpperCase(), m[2], m[3]?.toUpperCase()].filter(Boolean).join(' ') : /publicdomain\/zero/.test(l ?? '') ? 'CC0 1.0' : '' }
/** Bricht zwischen zwei Wörtern um, ein zu langes Wort mitten darin. „CC BY 4.0“ bleibt zusammen. @returns {string[]} */
export function umbrich(text, breite = BREITE) {
  const l = []; let z = ''
  for (let w of text.split(/ (?!BY\b|\d\.\d|DE\b)/)) { if (z && z.length + 1 + w.length > breite) { l.push(z); z = '' } while (w.length > breite) { l.push(w.slice(0, breite)); w = w.slice(breite) } z = z ? `${z} ${w}` : w }
  return z ? [...l, z] : l
}
/** Der Abspann auf Seiten. Jede Platte einmal, in der Reihenfolge des Abends, und keine wird über zwei Seiten zerrissen. @param {{kuenstler:string, titel:string, lizenz?:string}[]} platten @returns {string[][]} */
export function abspann(platten) {
  const seiten = [[]]
  for (const t of [...new Set(platten.filter(Boolean).map(s => [`${s.kuenstler}: ${s.titel}`, lizenzname(s.lizenz) + (s.id === "ag" ? "? CC BY-NC-SA 4.0? F4 #1" : s.id === "todo-sigue" ? "? F4 #3" : s.id === "ai-chous" ? "? F4 #5" : s.id === "envy" ? "? F4 #28" : s.id === "blossom" ? "? F4 #30" : s.id === "torture-chamber" ? "? F4 #42" : s.id === "solitary-enzyme" ? "? F4 #44" : "")].filter(Boolean).join(', '))), ...DAZU]) { const l = umbrich(t); if (seiten.at(-1).length + l.length > ZEILEN) seiten.push([]); seiten.at(-1).push(...l) }
  return seiten
}
const zahl = n => Math.round(n).toLocaleString(en ? 'en-GB' : 'de-DE')

/** @returns {string} Was die Tafel zum Abschied sagt. */
export function bilanz({ anschlaege, minuten, vergleich, seiten, kurz }) {
  const voran = (a,b) => a?.fortschritt > 0 && Number.isFinite(b?.fortschritt) && b.fortschritt > a.fortschritt && b.genau >= a.genau
  if (kurz?.sicher && voran(kurz.vorher, kurz.nachher)) {
    const satz = en ? `${zahl(anschlaege)} keystrokes. Same moves in ${zahl(kurz.nachher.ms)} vs ${zahl(kurz.vorher.ms)} ms.` : `${zahl(anschlaege)} Anschläge. Gleiche Griffe in ${zahl(kurz.nachher.ms)} statt ${zahl(kurz.vorher.ms)} ms.`
    if (satz.length <= 60) return satz
  }
  const m = Math.round(minuten), h = Math.floor(m / 60), rest = m % 60, zeit = m < 60 ? `${m} Minuten` : `${h} ${h > 1 ? 'Stunden' : 'Stunde'}${rest > 2 ? ` ${rest} Minuten` : ''}`
  const kopf = en ? `${zahl(anschlaege)} keystrokes in ${h ? `${h} h ` : ''}${rest} min.` : `${zahl(anschlaege)} Anschläge in ${zeit}.`; if (!vergleich || !seiten?.vorher) return kopf
  const { tempo, genau, fortschritt } = vergleich, a = seiten.vorher, b = seiten.nachher
  if (voran(a,b) && fortschritt?.sicher && fortschritt.unterschied > 0 && tempo?.sicher && tempo.unterschied > 0 &&
      genau?.unterschied >= 0 && Math.round(b.fortschritt) > Math.round(a.fortschritt)) {
    const satz = en ? `${zahl(anschlaege)} keystrokes. From ${zahl(a.fortschritt)} to ${zahl(b.fortschritt)} characters per minute.` : `${zahl(anschlaege)} Anschläge. Erst ${zahl(a.fortschritt)}, jetzt ${zahl(b.fortschritt)} Zeichen pro Minute.`
    if (satz.length <= 60) return satz
  }
  return kopf
}
export class Abend {
  /** @param {{bus, kern, vorrat, nacht, zeige:(z:{text:string,pos:number,hinweis:string}|null)=>void, fertig:()=>void, reif?:number, platten?:()=>{kuenstler:string, titel:string, lizenz?:string}[]}} o platten: was heute lief. reif: ab dieser Lernstufe sind alle Tasten bekannt genug für eine Messseite */
  constructor({ bus, kern, vorrat, nacht, zeige, fertig, reif = 10, platten = () => [] }) {
    this.anschlaege = 0; this.minuten = 0; this.drops = 0; this.gestellt = {}; this.vergleich = kern.transfer?.vergleich ?? null
    let schreibt = false
    bus.hoere('zeile-neu', z => { schreibt = !!z && !z.klopfen }); bus.hoere('zeile', () => { schreibt = false })
    bus.hoere('taste', e => { if (schreibt && e.richtig && !e.geschenkt && (e.erster || !e.still)) this.anschlaege++ }) // richtig, still und nicht der erste Versuch: ein ausgelassener Buchstabe, den das Spiel ergänzt hat
    bus.hoere('nachtbuch', e => { if (e.vergleich) this.vergleich = e.vergleich })
    // Der Abspann nennt jede Platte nur einmal. Die letzte kann eine Wiederholung sein.
    bus.hoere('stueck-an', ({ stueck }) => { this.letzte = stueck?.titel?.trim() })
    // Dieselbe Frage vor der Wahl und am Anfang des Grooves.
    // Eine abgebrochene Seite hat genau einen zweiten Versuch.
    vorrat.kurzErlaubt = () => !vorrat.kurs?.an && !nacht.endlos && !nacht.regie?.wartet && darf('messung', nacht.regie?.belegt?.() ?? 0)
    this.messseite = () => {
      if (vorrat.kurs?.an || vorrat.buch || kern.lernt && kern.kurz?.stufe != null) return null
      if (!darf('messung', nacht.regie?.belegt?.() ?? 0) || nacht.regie?.wartet || !kern.eingestuft || kern.stand.stufe < reif) return null
      const seiten = kern.transfer?.seiten
      const offen = wann => !seiten?.[wann] && this.gestellt[wann] !== 2 &&
        (!this.gestellt[wann] || kern.transfer && !vorrat.buch)
      if (this.drops && (nacht.endlos || nacht.danach || this.gestellt.vorher) && offen('vorher')) return 'vorher'
      if (!nacht.endlos && !nacht.danach && nacht.nr > 0 && (seiten?.vorher || !kern.transfer && this.gestellt.vorher) && offen('nachher')) return 'nachher'
      return null
    }
    bus.hoere('moment', e => {
      if (e.nach === 'drop') this.drops++
      if (e.nach === 'groove' && !e.freiBis && e.art !== 'frei' && !vorrat.buch) {
        const wann = this.messseite()
        if (wann) {
          const schon = !!this.gestellt[wann]
          this.gestellt[wann] = schon ? 2 : true
          vorrat.nachtbuch(wann, schon)
        }
      }
      if (e.raum) this.ort = e.raum
      if (e.nach === 'ende') {
        this.abschied = nacht.abschied
        this.satz = this.bilanzAmOhr()
        this.seiten = abspann(platten())
        this.ab = e.setende?.fertig ?? e.schlag + Math.max(BILANZ, MINDESTENS - SCHLUSS - this.seiten.length * SEITE)
        this.schluss = this.ab + this.seiten.length * SEITE + SCHLUSS
        this.teil = 0
        this.nochmal()
      }
    })
    this.bilanzAmOhr = () => bilanz({ anschlaege: this.anschlaege, minuten: nacht.gesamt / 60,
      vergleich: this.vergleich, seiten: kern.transfer.seiten, kurz: kern.lernt && kern.kurz?.vergleich() })
    this.fertig = fertig; this.zeige = zeige
  }
  /** Der Abschied auf der Tafel, bis die Wahl kommt: erst Ruhe, dann der Abspann, und „Komm gut heim.“ ist wieder das letzte große Wort. Eine Pause nimmt ihn herunter, danach hängt er hier wieder. */
  nochmal() {
    if (!this.offen) return
    if (!this.teil) { this.zeige(null); return }
    const l = this.seiten[this.teil - 1]
    if (l) return this.zeige({ text: KOPF, pos: KOPF.length, zeilen: l })
    if (this.abschied) {
      const [text, ...zeilen] = this.abschied
      return this.zeige({ text, pos: text.length, zeilen })
    }
    const t = this.teil && lebt(this.ort) && this.letzte || '', kurz = t.length > 38 ? t.replace(/\s+\(.*$/, '') : t
    const titel = [...kurz].length > 38 ? [...kurz].slice(0, 37).join('').trimEnd() + '…' : kurz
    const text = en ? 'Get home safe.' : 'Komm gut heim.'
    this.zeige({ text, pos: text.length, hinweis: titel ? (en ? '“' : '„') + titel + (en ? '”' : '“') : '' })
  }
  get offen() { return !!this.schluss }
  /** Wer beim Abspann eine Taste drückt, hat genug gelesen: Gleich kommt der Abschied. Bei der Bilanz davor zählt noch keine Taste, da tippen die Finger oft noch. */
  tippe() { if (this.seiten?.[this.teil - 1]) this.schluss = Math.min(this.schluss, this.jetzt + SCHLUSS) }
  tick(schlag) {
    if (!this.schluss) return; this.jetzt = schlag
    if (schlag >= this.schluss) { this.schluss = null; this.fertig(this.abschied?.[0] ?? (en ? 'One more track?' : 'Noch ein Stück?')); return }
    const n = this.seiten.length, teil = this.schluss - schlag <= SCHLUSS ? n + 1 : Math.max(0, Math.min(n, 1 + Math.floor((schlag - this.ab) / SEITE))); if (teil !== this.teil) { this.teil = teil; this.nochmal() }
  }
}
