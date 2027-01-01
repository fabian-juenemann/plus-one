// Die Eins und ihr Nachklang gehören dem Raum. Erst danach
// kommen zwei Tritte. Im nächsten Takt antwortet das Blech.
// Alle Zeiten in Schlägen ab der Eins, keine freie Blitzrate.
const ziffer = (spur, i) => (typeof spur === 'string' ? parseInt(spur[i], 16) : spur?.[i]) || 0

// Ersatzwerte in ms für Decks ohne Einzelspuren.
// Vier Ausschnitte je Platte. Nur beständige Abweichungen
// der Höhen von der Kick, je Sechzehntel im Schlag.
const NACHLAUF = {
  quantum: [0, 10, 0, 10],
  'warm-flesh': [0, 0, 4, 0]
}

// Die Pulsdatei hat Sechzehntel. In der Trommelspur sitzt
// die Flanke oft etwas später. Nur um die gewählten Noten
// lesen, bei der Ankündigung und nie in der Bildschleife.
// copyFromChannel kopiert ein kleines Fenster, keine Platte.
function fein(p, i, daten) {
  const spur = p.puffer?.schlagzeug, rate = spur?.sampleRate
  if (!(rate > 0) || !spur.copyFromChannel || !Number.isFinite(p.erster)) {
    return (NACHLAUF[p.id]?.[i & 3] ?? 0) * p.bpm / 60000
  }
  const sek = 60 / p.bpm, mitte = Math.round((p.erster + i * sek / 4) * rate)
  const block = Math.max(4, Math.round(rate * .002))
  const von = mitte - 16 * block
  if (von < 0 || von + daten.length > spur.length) return 0
  // Ein Deck kann beim Wechsel die Spuren schon freigeben.
  try { spur.copyFromChannel(daten, 0, von) } catch { return 0 }
  let vorher = 0, gipfel = 0, bei = 0
  for (let j = 0; j < 38; j++) {
    let hoch = 0
    const ab = j * block
    for (let k = ab + 2; k < ab + block; k += 2) {
      const d = daten[k] - 2 * daten[k - 1] + daten[k - 2]
      hoch += d * d
    }
    const an = hoch - vorher
    if (j >= 4 && an > gipfel) { gipfel = an; bei = j - 16 }
    vorher = vorher * .55 + hoch * .45
  }
  return gipfel / block > .000001 && Math.abs(bei) >= 2 ? bei * block / rate / sek : 0
}

export function partitur(p, noten, start, kurz = false, messen = true) {
  if (!noten?.kick?.length || !Number.isFinite(start) || start < 0 || !(p?.bpm > 0)) return []
  const plan = [], i0 = Math.round(16 * start), phase = i0 / 4 - 4 * start
  const takt = Math.floor(i0 / 16)
  let daten
  function setze(j, spur, antwort, seite) {
    const i = i0 + j, wert = ziffer(noten[spur], i)
    let zeit = j / 4 + phase
    if (spur !== 'kick' && (messen || !p.puffer?.schlagzeug)) {
      const rate = p.puffer?.schlagzeug?.sampleRate
      if (rate > 0 && rate <= 192000 && !daten)
        daten = new Float32Array(38 * Math.max(4, Math.round(rate * .002)))
      if (!rate || daten) zeit += fein(p, i, daten)
    }
    const vor = antwort ? .15 : .26, nach = antwort ? .22 : .32
    plan.push({ zeit, von: zeit - vor, bis: Math.min(8, zeit + nach),
      spur, i, wert, antwort, seite, kraft: (antwort ? .72 : .85) + wert * .018 })
  }
  // Den ersten Takt nicht auf der Eins abschneiden.
  for (let j = 7; j < 16 && plan.length < 2; j++) {
    if (ziffer(noten.kick, i0 + j) < 6 || (plan.length && j / 4 + phase - plan[0].zeit < .749)) continue
    setze(j, 'kick', false, plan.length)
  }
  if (plan.length < 2) return []
  if (kurz) return plan

  // Frage und Antwort kommen aus verschiedenen Stimmen.
  // Eine deutlich hörbare Synkope hat Vorrang vor dem
  // gleichzeitigen Klicken auf einer Viertelnote.
  let paar, best = -Infinity, vorher = 0, jetzt = 0
  const oben = []
  for (let j = 0; j < 32; j++) {
    const i = i0 + j
    for (const spur of ['klatsche', 'hihat']) {
      const wert = ziffer(noten[spur], i)
      if (wert < 6) continue
      if (j < 16) { vorher++; continue }
      jetzt++
      const rang = wert + (i & 1 ? 10 : 0) - (spur === 'hihat' && !(i & 3) ? 5 : 0)
      oben.push({ j, spur, rang })
    }
  }
  const e = p.energieJeTakt, d = p.pegelJeTakt?.schlagzeug
  const zieht = jetzt > vorher && (e?.[takt + 1] - e?.[takt] > .04 ||
    d?.[takt + 1] - d?.[takt] > .8)
  const letzte = plan[1].zeit - phase
  for (const a of oben) {
    if (a.j >= 24 || a.j / 4 - letzte < .95) continue
    const abstand = a.j - Math.round(letzte * 4)
    if (!zieht && abstand < Math.round(4 * (plan[1].zeit - plan[0].zeit))) continue
    for (const b of oben) {
      if (b.j < 24 || b.j - a.j < 4 || a.spur === b.spur) continue
      if (!zieht && b.j - a.j < abstand) continue
      // Zwei gleiche Abstände über mehr als einen Takt
      // ergeben auch bei langsamen Noten wieder ein Raster.
      if (b.j - a.j === abstand && abstand > 8) continue
      const rang = a.rang + b.rang
      if (rang > best) { best = rang; paar = [a, b] }
    }
  }
  if (!paar) return plan
  const [a, b] = paar
  setze(a.j, a.spur, true, 0)
  // Nur bei dichterer UND lauterer Musik noch ein Einsatz.
  // Die Antwort bleibt auf der Gegenseite.
  if (zieht) {
    const ruf = oben.find(n => n.j - a.j >= 3 && b.j - n.j >= 3 &&
      n.spur === a.spur && n.rang >= 9)
    if (ruf) setze(ruf.j, ruf.spur, true, 0)
  }
  setze(b.j, b.spur, true, 1)
  return plan
}

function hoerbar(k, spur, t) {
  const pegel = (k.pegel?.bei(t) ?? 1) * (k.spur?.schlagzeug?.bei(t) ?? 1)
  return pegel >= .15 && (spur !== 'kick' ||
    (k.hochpass?.ziel ?? 10) < 155 && (k.tief?.bei(t) ?? 0) > -22)
}

// 0 lässt das laufende Lichtbuch vollständig durch,
// -1 schließt die Halle, 1 ist genau ein Bühnenbild.
export class Blitzfolge {
  constructor(plan) {
    this.plan = plan
    this.lang = plan.length ? plan.at(-1).bis : 0
    this.fertig = this.dunkel = this.bilder = 0
    this.zuletzt = -Infinity
  }

  get gezeigt() { return this.fertig + Number(this.wert === 1) }

  bild(b, nr, schritt, kanal, t) {
    if (nr !== this.nr) {
      if (this.wert === 1) {
        this.fertig++
        this.letzte = this.note
        this.zuletzt = this.nr
      }
      if (this.wert === -1) this.dunkel++
      this.bilder++
      this.nr = nr
      this.davor = this.bei
      this.wert = 0
    }
    this.bei = b
    // Zwei Lichtaufrufe gehören oft zum selben Bühnenbild.
    // Liegt dazwischen eine lange Lücke, verfällt der Blitz.
    if (this.wert === 1 && b >= this.note.zeit - 1e-6 &&
        b - this.note.zeit <= 1.5 * schritt && hoerbar(kanal, this.note.spur, t)) return 1
    this.wert = 0
    if (b <= this.davor) return 0
    for (const n of this.plan) {
      if (b < n.von) break
      if (b >= n.bis) continue
      if (!hoerbar(kanal, n.spur, t)) break
      this.note = n
      if (b >= n.zeit - 1e-6 && b < n.zeit + schritt &&
          n.zeit > (this.letzte?.zeit ?? -1) && nr > this.zuletzt + 1) {
        this.wert = 1
      } else if (3 * (this.dunkel + 1) < this.bilder) this.wert = -1
      break
    }
    return this.wert
  }
}

// Keine Uhr im Aufbau. Ein Wort gibt die Seite vor.
// Im letzten Viertel zählt jede echte Taste, auch die letzte.
export class Blitzhand {
  constructor(einzeln) {
    this.einzeln = einzeln
    this.woerter = this.fort = this.phase = this.nummer = 0
    this.offen = []
    this.zuletzt = -Infinity
  }

  fortschritt(f) {
    if (Number.isFinite(f)) this.fort = Math.max(this.fort, Math.min(1, f))
  }

  taste(e) {
    if (!e.richtig || e.still || e.geschenkt || this.schluss) return
    if (e.hand === 'l' || e.hand === 'r') this.links = e.hand === 'l'
    const anteil = Math.min(1, Math.max(this.fort, this.woerter / 18))
    this.phase += Math.min(1, .10 + 1.35 * anteil * anteil)
    if (this.einzeln || e.wortEnde || anteil >= .75 || this.phase >= 1) {
      this.offen.push(this.links !== false)
      this.phase = e.wortEnde ? 0 : this.phase % 1
    }
    if (e.wortEnde) this.woerter++
  }

  aus() { this.schluss = true; this.offen.length = 0 }

  an(nr) {
    if (this.schluss) return false
    if (nr === this.zuletzt) return true
    if (!this.offen.length || nr === this.zuletzt + 1) return false
    this.seite = this.offen.shift()
    this.zuletzt = nr
    this.nummer++
    return true
  }
}
