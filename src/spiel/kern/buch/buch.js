/**
 * Nachtbuch und laufende Nacht. Alte Felder dürfen fehlen.
 * Vor dem ersten Eintrag am Tag die Kopie zurücklesen.
 */
import { schluessel } from '../lernen/modell.js'
import { liesSicher } from '../gaesteliste.js'
import { TASTEN, tasteFuer } from '../lernen/tastatur.js'
import { massstab, nachtlichter } from './lichter.js'
import { ergebnis, fall, kuerze, pruefeKombo } from '../kombo.js'

/** So lange nach dem letzten Anschlag gehört ein neuer Start noch zu derselben Nacht. Wie die Nachtpause im Lernkern. */
export const NACHTPAUSE = 5 * 3600e3
const zahl = (x, sonst = null) => Number.isFinite(x) ? x : sonst, text = x => typeof x === 'string' ? x.slice(0, 200) : null, liste = x => Array.isArray(x) ? x : [], obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}
const klemme = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** Macht aus irgendetwas eine Nacht, mit der man rechnen kann, oder null. Was fehlt, ist null und wird nie geschätzt. */
export function pruefeNacht(o) {
  o = obj(o); const von = zahl(o.von); if (von === null) return null; const anschlaege = Math.max(0, zahl(o.anschlaege, 0)); const platten = liste(o.platten).map(p => ({ id: text(obj(p).id), titel: text(obj(p).titel) ?? '', kuenstler: text(obj(p).kuenstler) ?? '', raum: text(obj(p).raum), um: zahl(obj(p).um), lichter: zahl(obj(p).lichter) === null ? null : klemme(p.lichter, 0, 20), quellen: obj(obj(p).quellen), ...(obj(p).gewaehlt === true ? { gewaehlt: true } : {}) }))
  const kombo = pruefeKombo(o.kombo), t = obj(o.takt), anteil = x => zahl(x) === null ? null : klemme(x)
  return { v: 1, von, bis: Math.max(von, zahl(o.bis, von)), ...(text(o.bilanz) ? { bilanz: text(o.bilanz) } : {}), weg: ['lernt', 'frei'].includes(o.weg) ? o.weg : null, anschlaege, genau: anteil(o.genau), tempo: zahl(o.tempo), gleich: zahl(o.gleich), minuten: zahl(o.minuten), geschrieben: zahl(o.geschrieben), laengste: zahl(o.laengste), zeilen: zahl(o.zeilen), saubere: zahl(o.saubere), platten, lichter: nachtlichter(platten).summe,
    raeume: liste(o.raeume).filter(x => text(obj(x).raum)).map(x => ({ raum: x.raum, um: zahl(x.um) })), drop: text(obj(o.drop).raum) ? { wert: zahl(o.drop.wert), um: zahl(o.drop.um), raum: o.drop.raum, id: text(o.drop.id), titel: text(o.drop.titel) } : null, zeile: text(obj(o.zeile).text) ? { text: o.zeile.text.slice(0, 200), um: zahl(o.zeile.um), raum: text(o.zeile.raum) } : null,
    takt: { noten: zahl(t.noten, 0), treffer: zahl(t.treffer, 0), genau: zahl(t.genau, 0), runden: zahl(t.runden, 0) }, tasten: Object.fromEntries(Object.entries(obj(o.tasten)).filter(([k, v]) => tasteFuer(k) && Array.isArray(v) && zahl(v[0], 0) > 0).map(([k, v]) => [k, [v[0], zahl(v[1], 0), zahl(v[2], 0)]])), neu: liste(o.neu).filter(x => typeof x === 'string'), ...(kombo ? { kombo } : {}) }
}

/** Was vor dem Buch war, steht nur als Summe im Lernstand: Anschläge, Tempo, Genauigkeit. Ein Punkt, mehr weiß niemand mehr. null, wenn da nichts ist. */
export function vorher(lernen) {
  let l = liste(obj(lernen).vl).filter(v => Array.isArray(v) && zahl(v[0], 0) > 0 && zahl(v[1]) !== null && zahl(v[2]) !== null)
  // Wer von zwei auf zehn Finger gewechselt hat, war davor ein anderer Spieler: Nur die Blöcke zählen, die ganz auf dem Lernweg liegen
  if (obj(obj(lernen).w).weg === 'lernt' && zahl(obj(obj(obj(lernen.w).ruht).m).a, 0) > 0) { let rest = zahl(obj(lernen.m).a, 0); l = l.toReversed().filter(v => (rest -= v[0]) >= 0) }
  const n = l.reduce((a, v) => a + v[0], 0); if (n < 30) return null
  return { vorher: true, von: zahl(lernen.zeit), anschlaege: n, tempo: l.reduce((a, v) => a + v[0] * v[1], 0) / n, genau: klemme(l.reduce((a, v) => a + v[0] * v[2], 0) / n), minuten: null, geschrieben: null, laengste: null, lichter: null, takt: { noten: 0, treffer: 0 }, platten: [], tasten: {}, neu: [] }
}

/** Ist b wirklich besser als a, oder liegt es im Rauschen? Anteile über den Abstand zweier Quoten, Tempo ab fünf Prozent. */
export const besserAnteil = (a, na, b, nb) => { if (a == null || b == null || na < 100 || nb < 100) return false; const p = (a * na + b * nb) / (na + nb); return (b - a) / Math.sqrt(Math.max(1e-6, p * (1 - p) * (1 / na + 1 / nb))) > 1.64 }
export const besserTempo = (a, na, b, nb) => a != null && b != null && na >= 200 && nb >= 200 && b >= a * 1.05

/** Wie sicher sitzt eine Taste, 0 bis 1: Treffer zuerst, Tempo gegen das eigene Mittel dazu. Bei wenigen Versuchen bleibt sie vorsichtig. */
export function sicherheit(modell, k) {
  const n = modell.anzahl(k); if (!n) return null; const genau = klemme((modell.genau(k) - .7) / .27), zug = klemme(.75 - modell.tempoTaste(k) * .9), da = n / (n + 8); return Math.round(klemme((.7 * genau + .3 * zug) * da) * 100) / 100
}

/**
 * Legt eine Kopie einer Standdatei an, eine je Tag, und liest sie zurück. Eine vorhandene Kopie wird nie überschrieben.
 * @param {{lies, schreibe, wann?:()=>number}} o @returns {Promise<boolean>} ob jetzt geschrieben werden darf: Es gibt eine gleiche Kopie von heute, oder es gab noch gar keine Datei
 */
export async function kopiere({ lies, schreibe, wann = Date.now }, name) {
  try {
    const alt = await lies(name); if (alt === null || alt === undefined) return true; const k = `${name}-kopie-${new Date(wann()).toISOString().slice(0, 10)}`
    if (await lies(k) != null) return true; await schreibe(k, alt); return JSON.stringify(await lies(k)) === JSON.stringify(alt)
  } catch { return false }
}

export class Buch {
  /** @param {{lies:(name:string)=>Promise<any>, schreibe:(name:string, daten:any)=>Promise<any>, wann?:()=>number}} o lies gibt null, wenn es die Datei nicht gibt */
  constructor({ lies, schreibe, wann = Date.now, buchSeit }) { Object.assign(this, { lies, schreibe, wann, buchSeit }); this.naechte = []; this.davor = null; this.heute = null; this.darf = false; this.fremd = null }

  /** @param {any} lernen nur lesen. @returns {Promise<object|null>} Fortsetzung oder null */
  async oeffne(lernen, blatt) {
    const lies = async name => {
      const s = await this.lies(name)
      if (name !== 'nachtbuch' && s != null && (!Number.isFinite(s.von) || s.v != null && s.v !== 1)) throw Error('Blatt nicht lesbar')
      return s
    }
    const [{ stand: roh, sicher }, heute, neben] = await Promise.all(['nachtbuch', 'nachtbuch-heute', 'nachtbuch-neben'].map(n => liesSicher(lies, n))), o = obj(roh)
    // Nur ein gelesenes Blatt darf beschrieben werden. Die jüngste Seite bleibt offen.
    this.datei = heute.sicher ? 'nachtbuch-heute' : neben.sicher ? 'nachtbuch-neben' : null
    // Beim direkten Raumwechsel kennt die vorige Seite auch den ungelesenen Anfang.
    const mit = !heute.sicher || !neben.sicher ? blatt : null
    const seiten = [heute.stand, neben.stand, mit].filter(x => Number.isFinite(x?.von)).sort((a, b) => b.von - a.von || b.bis - a.bis)
    // Ein fortgesetzter Abend kennt sein Blatt auch nach mehreren Tagen.
    // Der Zeitstempel entscheidet weiterhin, welche Abschrift jünger ist.
    if (seiten.length === 2 && seiten[1].von === this.buchSeit && seiten[0].von !== this.buchSeit) seiten.reverse()
    const [h = {}, alt] = seiten
    this.nachholen = seiten.flatMap(x => liste(x.nachholen))
    this.frueher = alt && alt.von !== h.von ? alt : null
    this.zusammen = heute.sicher && neben.sicher && Number.isFinite(neben.stand?.von)
    this.lesefehler = !sicher
    if (roh !== null && !(o.v === 1 && Array.isArray(o.naechte))) this.fremd = roh // unlesbar oder aus einer neueren Fassung: nichts überschreiben
    else this.naechte = liste(o.naechte).map(pruefeNacht).filter(Boolean).sort((a, b) => a.von - b.von)
    this.davor = o.davor?.tempo > 0 ? { ...o.davor, vorher: true, minuten: null, geschrieben: null, laengste: null, platten: [], tasten: {}, neu: [], takt: { noten: 0, treffer: 0 } } : vorher(lernen)
    if (zahl(h.von) === null) return null
    const bis = zahl(h.bis, h.von), seite = this.naechte.find(n => n.von === h.von)
    if (seite) { // Nach „bleiben“ schreibt die Hand auf derselben Seite weiter
      if (this.hat(h, seite)) return null
      this.naechte = this.naechte.filter(n => n.von !== h.von) // die erste Hälfte zählt nicht als frühere Nacht
    }
    // Nach „bleiben“ ist der Zähler weitergelaufen, die Seite also wieder offen.
    const offen = this.buchSeit === undefined ? this.wann() - bis < NACHTPAUSE : this.buchSeit === h.von
    if (offen && h.nachtrag !== h.anschlaege + (h.takt?.noten ?? 0)) return h
    this.rest = h; return null // der Aufrufer schließt sie mit einem Sammler ab und legt sie mit nimm() ins Buch
  }
  hat(h, seite = this.naechte.find(n => n.von === h?.von)) {
    if (!seite) return false
    const a = zahl(h.anschlaege, 0) - seite.anschlaege, t = zahl(h.takt?.noten, 0) - seite.takt.noten
    return zahl(h.bis, h.von) <= seite.bis || a < 0 || t < 0 || a + t === 0
  }
  async #sichere() { return !this.lesefehler && this.fremd === null && (this.darf ||= await kopiere(this, 'nachtbuch')) }
  /** Eine fertige Nacht ins Buch. Zu kurze (unter 60 Anschläge und keine 24 Noten) bleiben draußen. @returns {Promise<boolean>} ob sie steht */
  async nimm(nacht) {
    const n = pruefeNacht(nacht); if (!n || (n.anschlaege < 60 && n.takt.noten < 24)) return false; const l = this.naechte.filter(x => x.von !== n.von); l.push(n); l.sort((a, b) => a.von - b.von); this.naechte = kuerze(l)
    if (!await this.#sichere()) return false; const d = this.davor; await this.schreibe('nachtbuch', { v: 1, naechte: this.naechte, ...(d ? { davor: { von: d.von, anschlaege: d.anschlaege, tempo: d.tempo, genau: d.genau } } : {}) }); return true
  }
  /** Dasselbe Buch mit der laufenden Nacht als jüngster Seite, nur zum Ansehen. */
  blick(heute) { const n = pruefeNacht(heute), b = Object.create(this); b.naechte = !n || (n.anschlaege < 60 && n.takt.noten < 24) ? this.naechte : [...this.naechte.filter(x => x.von !== n.von), n]; return b }
  massstab(weg) { return massstab(this.naechte, weg) }

  /**
   * Was auf der Doppelseite steht. nacht: 0 ist die jüngste, 1 die davor. modell: für die Tastenkarte der jüngsten, ältere nehmen ihre eigenen Zahlen.
   * @param {{nacht?:number, modell?:object|null, offen?:Iterable<string>}} o
   */
  ansicht({ nacht = 0, modell = null, offen = [] } = {}) {
    const l = this.naechte, i = l.length - 1 - nacht, n = l[i]; if (!n) return null; const alle = [...(this.davor ? [this.davor] : []), ...l], stelle = alle.indexOf(n), letzte = alle[stelle - 1] ?? null, erste = stelle > 1 ? alle[0] : null, { zaehlt } = nachtlichter(n.platten)
    const takt = x => x && x.takt.noten >= 24 ? x.takt.treffer / x.takt.noten : null, zeile = (name, art, f, besser) => ({ name, art, erste: erste && f(erste), letzte: letzte && f(letzte), heute: f(n), mehr: !!(letzte ?? erste) && besser(erste ?? letzte, n) })
    const werte = [
      zeile('Anschläge je Minute', 'zahl', x => x.tempo, (a, b) => besserTempo(a.tempo, a.anschlaege, b.tempo, b.anschlaege)), zeile('richtig beim ersten Mal', 'anteil', x => x.genau, (a, b) => besserAnteil(a.genau, a.anschlaege, b.genau, b.anschlaege)),
      zeile('längste Strecke ohne Fehler', 'zahl', x => x.laengste, (a, b) => a.laengste !== null && b.laengste > a.laengste), zeile('auf dem Schlag im Takt', 'anteil', takt, (a, b) => besserAnteil(takt(a), a.takt.noten, takt(b), b.takt.noten)), zeile('Zeit am Pult', 'minuten', x => x.minuten, () => false), zeile('davon geschrieben', 'minuten', x => x.geschrieben, () => false)
    ].filter(w => w.heute !== null || w.letzte !== null || w.erste !== null)
    const punkte = ergebnis(n.kombo, n.tempo), kombo = punkte && { ...punkte,
      ...(n.kombo?.gipfel != null || n.kombo?.hand ? { eigeneHand: true, minutenLetzte: letzte?.kombo?.minute ?? 0 } : {}),
      fall: fall(punkte, l.slice(0, i).some(x => x.kombo?.auf[3] > 0)) } // Nächte von früher haben keine
    const auf = new Set([...offen].map(schluessel)), karte = Object.fromEntries(TASTEN.map(t => { const k = t.klein, v = n.tasten[k]; return [k, modell && !nacht ? (auf.has(k) || modell.anzahl(k) ? sicherheit(modell, k) ?? 0 : null) : v ? Math.round(klemme((v[1] / v[0] - .7) / .27) * v[0] / (v[0] + 8) * 100) / 100 : null] }))
    const finger = Array.from({ length: 10 }, (_, f) => { const t = TASTEN.filter(x => x.finger === f && karte[x.klein] !== null).map(x => [karte[x.klein], n.tasten[x.klein]?.[0] ?? 1]), g = t.reduce((a, [, w]) => a + w, 0); return g ? Math.round(t.reduce((a, [x, w]) => a + x * w, 0) / g * 100) / 100 : null }); finger[4] = finger[5] = finger[4] ?? finger[5]
    const nochNeu = TASTEN.find(t => n.tasten[t.klein]?.[0] > 0 && n.tasten[t.klein][1] === 0)?.klein
    const schwach = TASTEN.filter(t => t.klein !== ' ' && karte[t.klein] !== null && (n.tasten[t.klein]?.[0] ?? 0) >= 6).sort((a, b) => karte[a.klein] - karte[b.klein]).slice(0, 2).filter(t => karte[t.klein] < .75).map(t => t.klein)
    return { nr: i + 1, kombo, ...(n.bilanz ? { bilanz: n.bilanz } : {}), von: n.von, bis: n.bis, lichter: n.lichter, voll: Math.min(5, zaehlt.length) * 20, platten: n.platten.map((p, j) => ({ ...p, zaehlt: zaehlt.includes(j) })), raeume: n.raeume, drop: n.drop, zeile: n.zeile, werte, karte, finger, neu: n.neu, nochNeu, schwach, kurve: { tempo: alle.slice(0, stelle + 1).map(x => x.tempo), genau: alle.slice(0, stelle + 1).map(x => x.genau), davor: !!this.davor }, aeltere: i, juengere: nacht }
  }
}
