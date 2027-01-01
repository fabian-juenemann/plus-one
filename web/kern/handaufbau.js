/**
 * Eine Partitur je Bus. Weder die Audio- noch die Bildschleife
 * darf einen Buchstaben hinzufügen. Alle Zeiten sind Schläge.
 */
import { PULSPROFIL } from './pulsprofil.js'

const aktiv = new WeakMap()
const begrenze = x => Math.max(0, Math.min(1, x))

// 0 Taste, 1 Wort, 2 Zeile. Endet ein Wort mit einem Geschenk,
// trägt der letzte eigene Anschlag den Schritt.
export function handplan(zeile, pos, schlange) {
  let plan = ''
  function anhaengen(z, ab) {
    if (!z) return
    const anfang = plan.length
    let wort = 0
    for (let i = ab; i < z.text.length; i++) {
      const leer = /\s/.test(z.text[i])
      if (leer && wort) { plan = plan.slice(0, -1) + '1'; wort = 0 }
      if (z.geschenkt?.includes(i)) continue
      plan += '0'
      if (!leer) wort++
    }
    if (plan.length > anfang) plan = plan.slice(0, -1) + '2'
  }
  anhaengen(zeile, pos ?? 0)
  for (const z of schlange) anhaengen(z, 0)
  return plan
}

// Lautheit der tatsächlich getrennten Spuren in den ersten
// sechzehn Groovetakten. Keine Zufallszahl und kein Raumname.
// 0 offene Achtel, 1 Schlag, 2 Figur, 3 Antwort im Raum.
export function reihenfolge(stueck) {
  const p = stueck?.pegelJeTakt, g = stueck?.groove ?? 0
  const db = name => {
    const a = p?.[name]
    if (!a?.length) return -60
    let summe = 0, n = 0
    for (let i = g; i < g + 16 && i < a.length; i++) {
      if (Number.isFinite(a[i])) { summe += 10 ** (a[i] / 10); n++ }
    }
    return n ? 10 * Math.log10(summe / n + 1e-12) : -60
  }
  const trommel = db('schlagzeug'), bass = db('bass') - trommel, rest = db('rest') - trommel
  if (!p?.schlagzeug?.length) return [0, 1, 2, 3]
  const profil = PULSPROFIL[stueck.id]
  if (profil) {
    // Wo der Schlag schon stark ist, kommt der Rand zuerst.
    // Hat die Figur wenig Platz, trägt ihr Echo die Lücken.
    const [hut, klatsche, dazwischen] = profil
    const gewicht = [
      .85 * hut,
      .87 * klatsche + Math.min(14, Math.max(0, -bass - 6)),
      62 + 2.35 * (rest + 12),
      22 + Math.min(32, .82 * dazwischen) + Math.min(30, Math.max(0, -rest - 12)) + .23 * hut
    ]
    return [0, 1, 2, 3].sort((a, b) => gewicht[b] - gewicht[a])
  }
  if (rest > -12) return [2, 0, 3, 1]
  if (bass > -5) return rest > -20 ? [1, 2, 0, 3] : [0, 3, 1, 2]
  if (bass < -16) return [1, 0, 3, 2]
  return rest < -27 ? [3, 0, 1, 2] : [1, 0, 2, 3]
}

export function handaufbau(bus, uhr) {
  if (aktiv.has(bus)) return aktiv.get(bus)
  const hand = new Handaufbau(bus, uhr)
  aktiv.set(bus, hand)
  return hand
}

class Handaufbau {
  constructor(bus, uhr) {
    this.bus = bus
    this.uhr = uhr
    bus.hoere('stueck-an', e => { this.platte = e.stueck })
    bus.hoere('moment', e => {
      this.moment = e.nach
      this.wirbel = false
      this.ab = e.schlag
      this.f = this.anteil = this.sauber = 0
      this.geschrieben = false
      this.reihe = null
      this.setze(e.handplan)
      this.schritt = 0
    })
    bus.hoere('handplan', p => this.setze(p))
    bus.hoere('zeile-neu', z => { this.zeile = z; this.pos = 0; this.geschrieben = false })
    bus.hoere('fortschritt', f => { if (Number.isFinite(f)) this.anteil = begrenze(f) })
    bus.hoere('taste', e => this.taste(e))
    // Beim Wirbel gibt es Schläge statt geschriebener Wörter.
    // Ein verpasster Ton schiebt die Platte auch hier nicht an.
    bus.hoere('takt-abschnitt', e => { this.wirbel = e.art === 'wirbel' })
    bus.hoere('takt-taste', e => {
      if (!this.wirbel || this.moment !== 'aufbau' || !['genau', 'weich'].includes(e.guete)) return
      this.taste({ richtig: true, finger: e.finger, wortEnde: true })
    })
    bus.hoere('zeile', e => {
      if (this.moment !== 'groove' || !e.sauber || e.zeile?.klopfen || e.zeile?.hinweis || !this.geschrieben) return
      this.geschrieben = false
      this.sauber += (1 - this.sauber) * .58
      bus.sende('zeilenlicht', { schlag: this.zeit(), auf: this.sauber })
    })
  }
  setze(plan) {
    this.plan = plan
    this.pos = this.i = this.worte = this.zeilen = 0
    this.nachwort = false
    this.basis = this.f
    // Der letzte Anschlag schneidet. Davor muss alles da sein.
    const davor = plan?.slice(0, -1) ?? ''
    this.n = Math.max(1, davor.length)
    this.w = (davor.match(/[12]/g) ?? []).length
    this.z = (davor.match(/2/g) ?? []).length
  }
  zeit() { return Math.max(this.ab, this.uhr.naechster(.125, .010)) }
  taste(e) {
    if (!e.richtig || e.geschenkt) return
    if (this.moment === 'groove' && !e.still) this.geschrieben = true
    if (this.moment !== 'aufbau') return
    const pos = this.pos = e.neu ?? this.pos + 1
    const code = this.plan?.[this.i++]
    const zeile = code != null ? code === '2' : !this.wirbel && pos === this.zeile?.text?.length
    const ende = code != null ? code !== '0' : !!e.wortEnde || zeile
    if (ende) this.worte++
    if (zeile) this.zeilen++
    // Die Schreibkorrektur kann zwei Zeichen still nachtragen.
    // Ein darin enthaltenes Wort landet auf dem echten Griff.
    if (e.still) { this.nachwort ||= ende; return }
    const wort = ende || this.nachwort
    this.nachwort = false
    const schlag = this.zeit()
    // Ein reines Ton- oder Lichtpult hat keine Textschlange.
    // Auch dort wird der Stand nur am Anschlag abgenommen.
    if (code != null) {
      const x = this.i / this.n
      const w = this.w ? this.worte / this.w : x
      const z = this.z ? this.zeilen / this.z : x
      this.f = this.basis + (1 - this.basis) * begrenze(.56 * x + .24 * w + .20 * z)
    } else this.f = Math.max(this.f, this.anteil)
    if (!this.reihe) {
      const stueck = this.platte ?? this.stueck?.(schlag)
      this.reihe = reihenfolge(stueck)
      this.faecher = PULSPROFIL[stueck?.id]?.[3] ?? '2031'
    }
    const nr = this.schritt
    if (wort) this.schritt++
    const gruppe = this.reihe[nr % 4]
    this.bus.sende('handgriff', {
      schlag, f: this.f, finger: e.finger, hand: e.hand, wortEnde: e.wortEnde, wort, zeile, gruppe,
      zeichenanteil: this.plan ? begrenze(this.i / this.plan.length) : this.f,
      nr, worte: this.w, zeilen: this.z, stufe: this.zeilen, faecher: this.faecher,
      teil: this.plan ? 1 / this.n : .025, reihe: this.reihe
    })
  }
}
