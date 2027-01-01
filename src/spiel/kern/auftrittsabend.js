import { GERUHT } from './handruhe.js'

// Wie im Lernkern beginnt nach fünf Stunden ein neuer Abend. Eine
// Fortsetzung am selben Pult behält wie bisher ihre gespielten Karten.
const NACHTPAUSE = 5 * 3600e3
const zahl = n => Number.isFinite(n) && n >= 0
const nr = n => Number.isSafeInteger(n) && n > 0
const namen = a => Array.isArray(a) && a.length <= 32 &&
  a.every(s => typeof s === 'string' && s.length <= 96)

function gueltigeMomente(m, gesamt) {
  return nr(m?.abend) && namen(m.gesehen) && namen(m.gestern) && namen(m.heute) &&
    Array.isArray(m.zeiten) && m.zeiten.length <= 2 &&
    m.zeiten.every((t, i) => zahl(t) && t <= gesamt && (!i || t >= m.zeiten[i - 1])) &&
    (m.feuer === null || zahl(m.feuer) && m.feuer <= gesamt) && zahl(m.feuerAb) &&
    (m.besuch === null || typeof m.besuch === 'string' && m.besuch.length <= 32) &&
    typeof m.dazwischen === 'boolean'
}

export function istAuftrittsabend(a) {
  return nr(a?.nr) && zahl(a.gesamt) && zahl(a.sekunden) && zahl(a.still) &&
    zahl(a.zeit) && gueltigeMomente(a.momente, a.gesamt)
}

function momente(m) {
  return { abend: m.abend, gesehen: m.gesehen.slice(), gestern: m.gestern.slice(),
    heute: m.heute.slice(), zeiten: m.zeiten.slice(), feuer: m.feuer,
    feuerAb: m.feuerAb, besuch: m.besuch, dazwischen: m.dazwischen }
}

export function kopiereAbend(a) {
  return { nr: a.nr, gesamt: a.gesamt, zeit: a.zeit, still: a.still,
    sekunden: a.sekunden, momente: momente(a.momente) }
}

/** Ein Auftritt hat eine lokale Spielzeit für Bild, Texte und Abspann.
 * Nur der Stapel der freien Platten sieht alle gespielten Sekunden dieses
 * Abends. Menü, Comic und Ladezeit bewegen diese Uhr nie. */
export class Auftrittsabend {
  constructor(alt, raum, { nacht, wieder, wand = Date.now }) {
    this.wand = wand
    this.nr = alt?.nr ?? 0
    const jetzt = wand()
    const fort = wieder?.art === 'auftritt' && wieder.raum === raum && zahl(wieder.gesamt)
    const lokal = fort ? wieder.gesamt : 0
    // Der Server wählt die neuere Karriere aus Einzeldatei und Auftritt.
    // Nur ein alter Auftritt ohne Abendstand braucht noch seine eigene Hand.
    const a = alt ?? (fort ? wieder.hand : null)
    const dabei = zahl(a?.zeit) && (fort || jetzt - a.zeit < NACHTPAUSE)
    // Eine freie Nacht hat ihre eigene Liste in den Einstellungen.
    // Beim nächsten Kampagnenabend rückt nur dessen Vorgänger nach.
    this.gestern = (dabei ? alt?.momente.gestern : alt?.momente.heute)?.slice() ?? []
    const davor = dabei && alt ? Math.max(0, alt.gesamt - lokal) : 0
    // Beim Laden stellt Einstieg die lokale Uhr erst nach der Momentwahl
    // her. Auch ein Speichern vor diesem Zeitpunkt darf sie nicht verlieren.
    this.nacht = Object.create(nacht, {
      gesamt: { get: () => davor + Math.max(lokal, nacht.gesamt) }
    })
    if (dabei) {
      const seit = jetzt - a.zeit, pause = a.still ?? 0
      const still = seit >= 0 && zahl(pause) ? seit / 1000 + pause : GERUHT
      const sekunden = still < GERUHT && zahl(a.sekunden) ? a.sekunden : 0
      this.war = { zeit: jetzt, still, sekunden }
      if (gueltigeMomente(a.momente, this.nacht.gesamt)) {
        this.war.momente = momente(a.momente)
        if (!fort) this.war.momente.besuch = null
      } else if (!alt) {
        // Vor Momentwahl speicherte der Auftritt nur die freie Platte.
        // Die Umrechnung der alten Namen kennt der Stapel selbst.
        if (Array.isArray(a.frei)) this.war.frei = a.frei.filter(t => zahl(t) && t <= lokal).slice(-2)
        if (a.plattenende === true) this.war.plattenende = true
        if (zahl(a.feuer) && a.feuer <= lokal) this.war.feuer = a.feuer
      }
    }
  }

  verbinde(hand, wahl) {
    this.hand = hand
    this.wahl = wahl
  }

  stand() {
    if (!this.hand) return null
    // Derselbe Ruhezeitpunkt wie im freien Spiel. Die Hand misst auch
    // die Zeit vor dem ersten Griff nach einer Wiederaufnahme.
    const { zeit, still } = this.hand.stand() ?? { zeit: this.wand(), still: 0 }
    const sekunden = still >= GERUHT ? 0 : this.hand.sekunden
    const gesamt = this.nacht.gesamt, momente = this.wahl.stand()
    // Beim F4 gehen zwei Kopien parallel an den Server. Sie müssen sich
    // in jeder Ankunftsreihenfolge vertragen. Die Nummer unterscheidet
    // Spielstände, auch beim Beginn einer Karte ohne weiteren Tastendruck.
    const stand = JSON.stringify([gesamt, sekunden, this.hand.zeitpunkt, momente])
    if (stand !== this.vorher) { this.nr++; this.vorher = stand }
    return { nr: this.nr, gesamt, zeit, still, sekunden, momente }
  }
}
