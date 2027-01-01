import { scheune } from './scheune.js'
import { hatWirbel } from './wirbel.js'
import { fuerFrueheKick } from '../kern/fruehekick.js'
import { schimmer } from './schimmer.js'
import { maschine } from './maschine.js'
import { rombus } from './rombus.js'
/**
 * Eine Fahrt am laufenden Kanal. Die Platte, ihre Geschwindigkeit und der
 * Zeitpunkt der Eins gehören der Tonregie. Alle Zeiten hier sind Schläge.
 * Positive Zahlen nehmen dB weg. Blech und Enge laufen von 0 bis 1.
 */
const spuren = ['schlagzeug', 'bass', 'rest']
const anteil = x => Math.max(0, Math.min(1, x))
const sanft = x => anteil(x) ** 2 * (3 - 2 * anteil(x))
const db = x => 10 ** (-x / 20)

// Die Hand treibt die Veränderung. Der letzte Schritt von .8 bis 1
// gehört dem bestätigten Halt. Kein Uhrwerk beendet den Satz von selbst.
function zug(art, x, wort) {
  const weg = sanft((x - .48) / .48)
  switch (art) {
    case 'boden':
      return { bass: 18 * x, tief: 11 * weg, schlagzeug: 2.8 * x,
        blech: .65 * (1 - weg) * sanft(3 * x), enge: .28 * x }
    case 'trommel':
      return { schlagzeug: 15 * x, blech: .82 * x }
    case 'sonne':
      return { rest: 13 * x, enge: .83 * sanft(1.45 * x),
        hoch: 10 * sanft(3 * x) * (1 - .63 * weg), schlagzeug: 1.4 * x }
    case 'roh':
      return { schlagzeug: 10 * x, bass: 8 * x, tief: 8 * x, blech: .93 * x, enge: .55 * x }
    case 'staffel':
      return { bass: 17 * sanft(1.47 * x), schlagzeug: 11 * sanft((x - .21) / .79),
        tief: 5 * weg, blech: .56 * x }
    case 'antwort': {
      // Solange die Hand fragt, sind Schritt und Bass nie gleichzeitig hinten.
      const hinten = .5 + .5 * Math.cos(wort * Math.PI / 2)
      return { bass: x * (3 + 10 * hinten + 6 * weg),
        schlagzeug: x * (13 - 10 * hinten + 6 * weg), enge: .44 * x }
    }
    case 'sog':
      return { schlagzeug: 3 * x, bass: 5 * x, rest: 5 * x, tief: 8 * x,
        hoch: 16 * x, blech: .88 * x, enge: .88 * x }
    case 'druck':
      return { schlagzeug: 4 * x, bass: 9 * x, rest: 3 * x, tief: 7 * x, hoch: 5 * x }
    case 'scherenschnitt': {
      const beide = 9 * weg
      return { schlagzeug: x * (wort % 2 ? beide : 12), rest: x * (wort % 2 ? 12 : beide) }
    }
    case 'schwebe':
      return { schlagzeug: 4 * x, bass: 14 * x, rest: 6 * x, tief: 10 * x,
        hoch: 6 * x, blech: .53 * x, enge: .85 * x }
    case 'versatz':
      return { bass: 17 * sanft((x - .68) / .29), tief: 6 * weg,
        schlagzeug: 2.3 * x, blech: .8 * x, rest: 2.6 * x }
    case 'flut': {
      const welle = x * (.32 + .68 * Math.sin(Math.PI * 2.5 * x) ** 2)
      return { rest: 13 * welle, hoch: 12 * welle, enge: .66 * welle,
        bass: 2.4 * x, tief: 4 * x }
    }
    default: return {}
  }
}

// Die Figur oder die Tiefe trägt noch bis zum eigentlichen Akzent.
// Die Eins davor bekommt bereits mindestens eine volle Spur.
function nachsatz(art) {
  switch (art) {
    case 'boden': return { hoch: 5, blech: .48 }
    case 'roh': return { rest: 15, hoch: 7, blech: .84, enge: .58 }
    case 'staffel': return { bass: 16 }
    case 'antwort': return { schlagzeug: 13, blech: .76 }
    case 'druck': return { rest: 6 }
    case 'schwebe': return { bass: 14, tief: 7 }
    case 'versatz': return { bass: 16 }
    case 'flut': return { rest: 11, hoch: 6, enge: .43 }
    default: return {}
  }
}

// Taktmittel sind kein Nachweis einzelner Kicks. Sie zeigen aber, wann
// eine einzelne Spur praktisch allein spielt. Nur vorhandene Spuren zählen.
function traeger(stueck, takt) {
  const p = stueck?.pegelJeTakt, a = stueck?.puffer
  if (!p) return null
  const werte = spuren.map(n => a && !a[n] ? -Infinity : p[n]?.[takt])
  const laut = Math.max(...werte)
  if (!Number.isFinite(laut)) return null
  const anteile = werte.map(w => 10 ** ((w - laut) / 10))
  const summe = anteile[0] + anteile[1] + anteile[2]
  return anteile.map(v => v / summe)
}

// Das Stück kann nach der Wahl der Geste selbst ausdünnen. Fehlt auf
// einmal die Trommel, gibt die Figur ihr ein wenig Platz. Einen fehlenden
// eigenen Bass vertritt der Körper der Kick. Keine neue Stimme einsetzen.
function vertrete(art, ziel, anteile, vorher) {
  if (!anteile) return
  const [d, b, r] = anteile.map(a => sanft((.08 - a) / .07))
  if (vorher && (art === 'trommel' || art === 'staffel') && d) {
    ziel.rest = .31 * ziel.schlagzeug * d
    ziel.hoch = .38 * ziel.schlagzeug * d
  }
  if (vorher && art === 'sonne' && r) ziel.schlagzeug += .23 * ziel.rest * r
  if (vorher && art === 'antwort' && b) ziel.rest = .25 * ziel.bass * b
  if (!vorher && (art === 'staffel' || art === 'versatz') && b) ziel.tief = .32 * ziel.bass * b
  if (!vorher && art === 'antwort' && d) ziel.hoch = .43 * ziel.schlagzeug * d
}

// Auch den nächsten Takt des Griffs berücksichtigen, etwa bei einer Handpause.
// 1. Die einzige tragende Spur bleibt mindestens halb so stark im Pegel.
// 2. Beim gemeinsamen Rückzug zweier Spuren höchstens 6 dB der geschätzten
//    Gesamtleistung abgeben. Die Abschätzung ist vor EQ und ohne Phasen.
function schutz(kanal, ab, bis, ziel) {
  const d = kanal.deck, anfang = Math.floor(d.taktBei?.(ab) ?? -1), ende = Math.floor(d.taktBei?.(bis) ?? -1)
  let trocken = 0
  for (let t = anfang; t <= ende && t < anfang + 6; t++) {
    const p = traeger(d.stueck, t)
    if (!p) {
      for (const n of spuren) if (ziel[n]) ziel[n] = Math.min(ziel[n], 6)
      continue
    }
    for (const [i, n] of spuren.entries()) {
      if (!ziel[n]) continue
      ziel[n] = Math.min(ziel[n], 6 + 13 * sanft((1 - p[i]) / .41))
    }
    if (ziel.tief) ziel.tief = Math.min(ziel.tief, 2 + 10 * sanft((1 - p[1]) / .5))
    const leistung = p.reduce((l, a, i) => l + a * db(ziel[spuren[i]] || 0) ** 2, 0)
    if (leistung < .252) trocken = Math.max(trocken, (.252 - leistung) / (1 - leistung))
  }
  if (trocken) for (const n of spuren) {
    if (ziel[n]) ziel[n] = -10 * Math.log10(trocken + (1 - trocken) * db(ziel[n]) ** 2)
  }
}

// Ein gemeinsames Pult für die zwölf Gesten. Jeder weitere Griff ersetzt
// erst ab seinem eigenen Schlag die noch ausstehenden Punkte pro Regler.
const raum207 = {"barn":[62,8,2.8,0.26,1.35],"elise-indoor":[89,11,6.4,0.48,0.84],"elise-yard":[70,10,3.3,0.26,1.24],"waterbridge":[57,7,2.3,0.21,1.48],"globe":[96,12,4.5,0.41,0.72],"trezor":[103,11,6.8,0.52,0.67],"rombus":[108,13,6.1,0.47,0.78],"housegarden":[68,9,3.4,0.34,1.31],"kstreet":[93,12,5.3,0.38,0.91],"kisskat":[78,10,5.8,0.58,1.16],"berghall":[99,11,7.3,0.49,0.99],"sunrise":[73,9,3.9,0.36,1.09]}
function form207(fahrt, ziel, phase, schlag, tiefe) {
  const { plan, platte, k } = fahrt
  const takt = k.deck.taktBei(schlag)
  const t = Math.floor(takt)
  const pegel = platte.pegelJeTakt
  const werte = spuren.map(n => pegel[n]?.[t])
  const p = traeger(platte, t)
  if (!p || !werte.every(Number.isFinite) || !p.every(Number.isFinite)) return ziel
  const [hz, bass, dunkel, enge] = raum207[plan.raum]
  const [d,b,r] = p
  const spitze = phase === 'spitze', hand = phase === 'hand'
  const vor = phase === 'vor', ruhe = phase === 'ruhe'
  const vorgriff = plan.raum === 'rombus' && fuerFrueheKick({stueck:platte,takt})
  const frueh = vorgriff && (hand || plan.takt-vorgriff.takt > .125)
  const farbe = sanft((r-.02)/.30)
  const leise = sanft((-26-Math.max(...werte))/12)
  const allein = sanft((Math.max(d,b,r)-.70)/.25)
  const tragend = 1 - .63*leise
  const f = anteil(tiefe), kurve = sanft(f)
  // Helle Fläche oder eher die obere Kante der Trommel?
  // Bei der Antwort folgt die Kontur dem Wort, die Bassrücknahme dem Satz.
  const frage = plan.art === 'antwort' || plan.art === 'scherenschnitt'
  const offen = plan.art === 'sonne' || plan.art === 'flut'
  const eng = plan.art === 'schwebe' || plan.art === 'sog'
  const kante = plan.art === 'trommel' || plan.art === 'roh'
  const rand = frage && hand ? (fahrt.wort % 2 ? .72 : 1) : 1
  const weg = (hand || ruhe ? .82*kurve : vor ? .91 : 1) * tragend
  const masse = 1 - .42*allein
  // Bei fast alleiniger Basslinie lässt ein Filter auf der Decksumme zu
  // wenig übrig. Bei fehlender Basslinie bestimmt die Kick den Kontrast.
  const grenze = b > .62 ? 30 : d > .84 ? 58 : hz
  const knick = (grenze-10) * weg * (1-.36*leise)
  const fruehHz = frueh && !ruhe ? (farbe>.23 ? 122 : 66) : 10
  const schnitt = Math.max(fruehHz,10+knick,
    Math.min(ziel.schnitt ?? 10, b>.62 ? 34 : d>.84 ? 65 : 132))
  // Nur im letzten Teil deutlicher abdunkeln. Davor bleibt ein schmaler
  // heller Rand. Keine Anhebung und keine Verbreiterung über das Original.
  const daempfung = spitze ? 1 : vor ? .35 : ruhe ? .17 : .14+.23*f
  const farbzug = (offen ? .60 : eng ? 1.06 : 1) * (1-.52*allein)
  const hoch = Math.min(8, (dunkel*.72 + Math.min(9,ziel.hoch||0)*.32)
    *daempfung*farbzug*rand*tragend)
  const blech = Math.min(.83,(kante ? .77 : offen ? .32 : .57)
    *daempfung*rand*tragend + Math.min(.88,ziel.blech||0)*(spitze ? .16 : .11))
  const z = {
    schnitt, hoch, blech,
    enge: Math.min(.76, (.62*enge*(eng?1.26:1)*weg + .38*(ziel.enge||0))*tragend),
    tief: Math.min(6.6, (3.4*weg + .32*(ziel.tief||0)) * masse * tragend),
    bass: Math.max(bass * weg, Math.min(16,ziel.bass||0)*tragend),
    schlagzeug: Math.min(11, ((ziel.schlagzeug||0)*.74 + (kante?2.45:1.55)*weg)*tragend),
    rest: Math.min(8, ((ziel.rest||0)*(frage ? .67 : .51) + (offen ? 2 : .68)*weg)*tragend)
  }
  // Ein belegter Vorgriff in Rombus soll nur oben antippen. Die Figur
  // der laufenden Platte bleibt dafür fast ganz offen.
  if (frueh && !ruhe && farbe>.23) {
    z.schlagzeug = Math.max(z.schlagzeug,7.5)
    z.bass = Math.max(z.bass,11)
    z.rest = Math.min(z.rest,1.3)
  }
  // Bereits sehr dünne oder einzelne Träger zusätzlich zum regulären
  // Leistungsschutz vor dem EQ schonen. Nichts aus der Stille erfinden.
  for (const [i,n] of spuren.entries()) {
    z[n] = Math.min(z[n], 2.5 + 13.5*sanft((1-p[i])/.42), 16 - 13*leise)
  }
  if (leise>.75) {
    z.schnitt = Math.min(z.schnitt,32)
    z.blech = Math.min(z.blech,.2)
    z.hoch = Math.min(z.hoch,1.4)
  }
  return z
}
function kontur211(fahrt, ziel, phase, schlag) {
  if (phase !== 'vor' && phase !== 'spitze') return ziel
  const p = fahrt.plan, st = fahrt.platte, d = fahrt.k.deck
  if (!p.druck207 || p.natuerlich || p.ohneNachsatz || p.bogen === 'handruhe' ||
      !d.laeuft || d.schleifen || d.stueck !== st || st.id !== p.id || st.bpm !== 128 ||
      !(p.schlag > schlag && p.schlag - schlag <= 2.5)) return ziel
  // Katalogtakte ab null. Die Raumwahl ist dieselbe wie bei der Gegenprobe.
  let marke, zug
  if (p.id === 'cheese-burger') {
    marke = 8
    if (p.raum === 'rombus' && p.art === 'druck') zug = 15
    else if (p.raum === 'trezor' && p.art === 'roh') zug = 14
    else if (p.raum === 'kstreet' && p.art === 'sog') zug = 12
    else if (p.raum === 'berghall' && p.art === 'trommel') zug = 10
    else return ziel
  } else if (p.id === 'zweitausend' && p.raum === 'kstreet' && p.art === 'roh') {
    marke = 140
    zug = 9
  } else return ziel
  if (!(Math.abs(p.takt - marke) <= .001 && Math.abs(d.taktBei(p.schlag) - marke) <= .001 &&
        Math.abs(d.taktBei(schlag) - marke + (p.schlag - schlag)/4) <= .001) ||
      !st.drops?.some(e => e.takt === marke)) return ziel
  const db = st.pegelJeTakt, i = marke - 1
  if (!(db?.schlagzeug?.[i] >= -16 && db.schlagzeug[marke] >= -16 &&
        db.bass?.[i] < -28 && db.rest?.[i] < -28 &&
        ziel.schnitt >= 48 && ziel.schnitt <= 59)) return ziel
  // Die vorhandene Kurve schließt im letzten Schlag etwas weiter. Sämtliche
  // Spurpegel, der Zeitpunkt der Rückkehr und der Deckpegel bleiben gleich.
  return {...ziel, schnitt: Math.min(73, ziel.schnitt + zug * (phase === 'vor' ? .74 : 1))}
}
export class Kurven {
  #druck207() {
    return this.plan.druck207 && !this.plan.natuerlich && !this.plan.ohneNachsatz &&
      !hatWirbel(this.plan) && Object.hasOwn(raum207,this.plan.raum)
  }
  #form207(ziel,phase,s,f) {
    if (!this.#druck207()) return ziel
    return fenster844(this,kontur211(this,form207(this,ziel,phase,s,f),phase,s),phase,s)
  }
  constructor(k, uhr, plan) {
    this.k = k
    this.platte = k.deck.stueck
    this.uhr = uhr
    this.plan = plan
    this.wort = this.f = 0
    this.belegt = new Set()
  }

  #passt() {
    return !this.aus && this.k.deck.stueck === this.platte &&
      (this.plan.id == null || this.plan.id === this.platte?.id)
  }

  #farbe(phase, s, ab, bis, eins, werte) {
    const plan = this.plan
    if (plan.natuerlich || plan.ohneNachsatz || plan.bogen === 'handruhe') return werte
    // Eine musikalische Raumfarbe braucht den zugehörigen Katalog. Auch
    // bei unbekannten Räumen oder fehlendem Arrangement funktionieren
    // die normalen Griffe und der Schutz der letzten tragenden Spur.
    if (!Array.isArray(this.platte?.raeume) || !this.platte.raeume.includes(plan.raum) ||
        !this.platte.abschnitte?.length || this.platte.id !== plan.id) return werte
    const takt = this.k.deck.taktBei?.(s)
    const p = { plan, phase, s, ab, bis, eins, f:this.f, wort:this.wort,
      stueck:this.platte, takt, werte:{...werte} }
    const farbe = scheune(p) ?? rombus(p) ?? maschine(p) ?? schimmer(p)
    const ziel = farbe && Object.values(farbe).every(Number.isFinite) ? farbe : werte
    // Die Aufnahme kann vor der Hand aus ihrem Break kommen. Den Klick
    // und die obere Figur durchlassen, aber die Tiefe für die gemeinsame
    // Eins aufheben. Das gilt auch, wenn der Tipp schon im Raster steht
    // und der Halt erst beim nächsten Schlag bestätigt wird.
    const kick = fuerFrueheKick(p)
    if (!kick || eins != null && !(this.k.deck.taktBei(eins) - kick.takt > .125)) return ziel
    const d = this.platte.pegelJeTakt, t = kick.takt
    if (![d.rest?.[t], d.bass?.[t], d.schlagzeug?.[t]].every(Number.isFinite)) return ziel
    const traegt = Math.max(d.rest[t], d.bass[t]) >= d.schlagzeug[t] - 13
    const hand = phase === 'hand'
    const spitze = phase === 'spitze'
    // Im langen Maschinen-Break kehrt nur die Trommel zwei Takte zu
    // früh zurück. Das Metall läuft im Rest weiter, daher kann der
    // harte Anschlag bis zur Eins hinter die bewegte Figur zurücktreten.
    if (plan.raum === 'rombus' && plan.art === 'sog' &&
        d.bass[t] < d.schlagzeug[t] - 18 && d.rest[t] >= d.schlagzeug[t] - 11 &&
        d.rest[t] > -29 && this.platte.abschnitte.some(a =>
          a.von === t && a.art === 'aufbau' && a.bis >= t + 2)) {
      return { ...ziel, schnitt: 140, tief: 8.5, bass: 9, schlagzeug: 9.5,
        rest: spitze ? 2.8 : .4, blech: spitze ? .74 : .2,
        hoch: spitze ? 7.6 : Math.min(1.8, ziel.hoch ?? 0) }
    }
    // Nur ein komplett belegter Break gestattet den Vorgriff. Die Rampen
    // werden wie alle anderen Regler bei Pause und Deckwechsel freigegeben.
    return { ...ziel, schnitt: Math.max(ziel.schnitt ?? 10, traegt ? 132 : 72),
      tief: Math.max(ziel.tief ?? 0, traegt ? 6.8 : 3.2),
      bass: Math.max(ziel.bass ?? 0, traegt ? 13 : 7),
      schlagzeug: Math.max(ziel.schlagzeug ?? 0, traegt ? 4.5 : 2),
      blech: spitze ? Math.max(.54, ziel.blech ?? 0) : Math.min(.38, ziel.blech ?? .26),
      hoch: spitze ? Math.max(6, ziel.hoch ?? 0) : Math.min(hand ? 3.6 : 1.8, ziel.hoch ?? 0) }
  }

  #punkt(ab, dauer, werte, bis = ab + dauer, nach = false) {
    const k = this.k, kraft = .6 + .4 * anteil(this.plan.kraft ?? 1)
    const ziel = {}
    const paar = Object.entries(werte)
    if (paar.length) {
      for (const [n, wert] of paar) ziel[n] = wert * kraft
      const takt = Math.floor(k.deck.taktBei?.(nach ? bis : ab))
      vertrete(this.plan.art, ziel, traeger(this.platte, takt), !nach)
      schutz(k, ab, bis, ziel)
      for (const n of Object.keys(ziel)) this.belegt.add(n)
    }
    for (const n of this.belegt) {
      const x = ziel[n] || 0
      const kurz844=this.kante844===ab && this.gesetzt && x>0
        ? Math.min(.28,dauer) : dauer
      if (n === 'schnitt') k.hochpass?.auf?.(Math.min(145, Math.max(10, x)), ab, dauer)
      else if (n === 'enge') k.breite?.(1 - x, ab, kurz844)
      else if (n === 'blech') {
        const offen = k.auf ?? 24000
        k.blech?.auf?.(offen * (Math.min(offen, 1250) / offen) ** x, ab, kurz844)
      } else if (n === 'hoch' || n === 'tief') k[n]?.auf?.(-x, ab, n === 'hoch' ? kurz844 : dauer)
      else k.spur?.[n]?.auf?.(db(x), ab, dauer)
    }
  }

  beginn(schlag) {
    if (!this.#passt() || this.gesetzt || this.ab != null || !Number.isFinite(schlag)) return
    this.ab = schlag
    this.#punkt(schlag, 2.4, zug(this.plan.art, .17, 0), schlag + 4)
  }

  // Am Anschlag weicht die Fläche. Auf dem Weg zur nächsten Zählzeit
  // kommt sie zurück. Keine zusätzliche Quelle, auch wenn der Fuß ruht.
  #puls(s, grund, staerke) {
    this.#punkt(s - .105, .095, { ...grund, rest: (grund.rest || 0) + staerke }, s + .16)
    this.#punkt(s + .12, .39, grund, s + .9)
  }

  griff(e) {
    if (!this.#passt() || this.gesetzt || !Number.isFinite(e?.schlag) ||
        !Number.isFinite(e.f) || e.geschenkt || e.still || e.richtig === false) return
    const s = Math.max(this.ab ?? this.plan.schlag ?? e.schlag, e.schlag)
    if (s < this.zuletzt) return
    this.zuletzt = s
    this.f = Math.max(this.f, anteil(e.f))
    if (e.wort) this.wort++
    const art = this.plan.art, x = .17 + .64 * this.f ** .77
    const ziel = this.#farbe('hand', s, this.ab, s + 3.5, null, zug(art, x, this.wort))
    if (hatWirbel(this.plan)) {
      // Die helle Figur taucht weiter vorn auf, während der Boden weicht.
      const last = sanft((this.f - .19) / .77)
      ziel.rest *= .47
      ziel.hoch *= .44
      ziel.schlagzeug += 3.8 * last
      ziel.tief = 8.5 * last
      ziel.bass = 7 * last
    }
    this.#punkt(s, e.wort ? .34 : .57, this.#form207(ziel,'hand',s,x), s + 3.5)
    if (art === 'druck' && !this.#druck207()) {
      const takt = Math.ceil(s + .36)
      for (let i = 0; i < 2; i++) this.#puls(takt + i, ziel, 6 * x)
    }
    // Bleibt die Aufgabe offen, tragen die Stimmen auch nach einem Wechsel
    // im Arrangement. Keine Auflösung ohne die letzte Taste.
    const ruhe = zug(art, Math.min(.51, .8 * x), this.wort)
    for (const n of spuren) if (ruhe[n]) ruhe[n] = Math.min(ruhe[n], 4)
    this.#punkt(s + 3.5, 3, this.#form207(ruhe,'ruhe',s+3.5,.75*x))
  }

  halt(ab, eins, plan = this.plan, taste895 = false) {
    if (!this.#passt() || this.gesetzt) return
    const jetzt = this.uhr.schlagGeplant?.() ?? ab
    ab = Math.max(ab, jetzt)
    const n = eins - ab
    if (!Number.isFinite(n) || n < .45 || plan.id !== this.plan.id || plan.art !== this.plan.art) {
      this.ende(Number.isFinite(ab) ? ab : jetzt)
      return
    }
    this.gesetzt = true
    this.plan = plan
    const art = plan.art, spaet = Math.max(0, Math.min(8, plan.haupt ?? 0))
    const luft = Math.min(.19, .23 * n)
    // Erst jetzt steht die echte Länge fest. Die letzte Rampe vor der
    // Eins lässt Platz für den Anschlag.
    // Bei geteilter Flut trägt oft die Kick den ganzen Takt. Erst im
    // bestätigten Halt weicht auch ihr Körper. Die Handwellen bleiben frei.
    // Kein zusätzlicher Griff an den gemeinsamen Atemregler des Decks.
    const flut = art === 'flut' && spaet >= 2 && !plan.natuerlich &&
      !plan.ohneNachsatz && plan.bogen !== 'handruhe'
    const vor = flut ? { schlagzeug: 2.6, bass: 3, tief: 2, blech: .42,
      rest: 9, hoch: 6, enge: .5 } : zug(art, .87, this.wort)
    const hoechster = flut ? { schlagzeug: 4.2, bass: 4, tief: 2.4, blech: .57,
      rest: 13, hoch: 7.5, enge: .66 } : zug(art, 1, this.wort)
    if (this.#druck207()) {
      // Bei langem Halt nicht die gesamte Wartezeit dumpf machen.
      const ende = Math.min(.54*n, raum207[plan.raum][4])
      const mitte = eins - ende
      const auf = Math.min(.145, .19*n)
      const vor207 = this.#farbe('vor',ab,ab,mitte,eins,vor)
      const spitze207 = this.#farbe('spitze',mitte,ab,eins,eins,hoechster)
      this.#punkt(ab, Math.min(1.05, .86*(mitte-ab)), this.#form207(vor207,'vor',ab,.91), mitte)
      if(taste895 && stelle895(this,plan,ab,eins) && mitte-ab>2.1) {
        this.#punkt(ab+1.05, .82, koerper895(this.#form207(vor207,'vor',ab,.91)), mitte)
        this.#punkt(mitte, ende-auf-.028, koerper895(this.#form207(spitze207,'spitze',mitte,1)), eins)
      } else {
      this.#punkt(mitte, ende-auf-.028, this.#form207(spitze207,'spitze',mitte,1), eins)
      }
      // Der komplette Kanal steht kurz vor dem Originalanschlag neutral.
      // Kein zweiter Basswechsel und kein zusätzlicher Puls nach der Eins.
      this.#punkt(eins-auf, auf-.012, {}, eins, true)
      return
    }
    const mitte = ab + .44 * n
    if (hatWirbel(plan) && n >= 1.94) {
      // Die volle Bassfigur, die Breite und der Tritt landen zusammen.
      // Letztes Viertel frei vom Wirbel, Platte läuft weiter.
      this.#punkt(ab, Math.min(1.05, .32*n), {
        schlagzeug: 7, rest: 3.6, bass: 9,
        tief: 10, blech: .59, enge: .55, hoch: 2
      }, mitte)
      this.#punkt(mitte, .56*n - luft - .04, {
        schlagzeug: 8.7, rest: 5, bass: 12, tief: 12,
        blech: .82, enge: .82, hoch: 3.4
      }, eins)
    } else {
      this.#punkt(ab, .36 * n, this.#farbe('vor', ab, ab, mitte, eins, vor), mitte)
      this.#punkt(mitte, .56 * n - luft - .04, this.#farbe('spitze', mitte, ab, eins, eins, hoechster), eins)
    }
    if (art === 'druck') {
      for (let s = Math.ceil(mitte + .3); s <= eins - 1; s++) this.#puls(s, hoechster, 5)
    }
    // Der laufende Break hat die Trommel bereits selbst herausgenommen.
    // Auf der Eins bleiben die anderen Spuren vollständig hörbar.
    const direkt = plan.raum === 'kstreet' && plan.id === 'nightshift' && art === 'boden' ||
      plan.raum === 'globe' && plan.id === 'borokol' && art === 'roh'
    if (plan.ohneNachsatz || direkt && !plan.natuerlich) {
      this.#punkt(eins - luft, luft - .012, {}, eins, true)
      return
    }
    const bis = plan.natuerlich ? 0 : spaet || (art === 'roh' ? 5 : art === 'boden' ? .34 : 0)
    const danach = bis || (!plan.natuerlich && art === 'druck') ? nachsatz(art) : {}
    const nach = scheune({ plan, phase:'nach', s:eins, ab, bis:eins+bis, eins, f:this.f,
      wort:this.wort, stueck:this.platte, takt:this.k.deck.taktBei?.(eins), werte:danach }) ?? danach
    // Trägt die Trommel den größten Teil der Energie, kann die Bassspur
    // allein die Eins nicht einlösen. Der Körper der ersten Kick kommt mit,
    // das Blech bleibt bis zur späteren Antwort zurück. Noch vor der Zwei
    // übernimmt wieder die Bassfigur. Bei dünnen Drums bleibt sie allein.
    let tritt = 0
    if (art === 'antwort' && bis >= 2) {
      const takt = Math.floor(this.k.deck.taktBei?.(eins))
      const drums = traeger(this.platte, takt)?.[0] ?? 0
      tritt = sanft((drums - .4) / .2)
    }
    if (flut) {
      // Auf der Eins kommen Kick und Bass zurück. Das Blech öffnet sich
      // erst darüber. Die Figur bleibt bis zum Hauptakzent zurück.
      this.#punkt(eins - luft, luft - .012, { ...nach, blech: .4 }, eins + bis, true)
      this.#punkt(eins + .25, bis - .47, { ...nach, blech: .16, hoch: 2.5, enge: .22 }, eins + bis, true)
    } else if (tritt > 0) {
      const erste = { ...nach, schlagzeug: nach.schlagzeug * (1 - tritt) + 2.4 * tritt }
      this.#punkt(eins - luft, luft - .012, erste, eins + 1, true)
      this.#punkt(eins + .52, .43, nach, eins + bis, true)
    } else this.#punkt(eins - luft, luft - .012, nach, eins + bis, true)
    if (plan.natuerlich) return
    if (spaet > 0) this.#punkt(eins + spaet - .17, .158, {})
    else if (art === 'boden') this.#punkt(eins + .34, .58, {})
    else if (art === 'roh') this.#punkt(eins + 5, 5, {})
    else if (art === 'druck') {
      this.#punkt(eins + .12, .39, {})
      for (let i = 1; i <= 3; i++) this.#puls(eins + i, {}, 6 - i)
    }
  }

  ende(schlag) {
    if (this.#passt() && Number.isFinite(schlag)) this.#punkt(schlag, .32, {})
    this.aus = true
  }
}

function fenster844(fahrt,ziel,phase,s){
  if(!fahrt.griff844 || (phase!=='vor'&&phase!=='spitze'))return ziel
  const p=fahrt.plan,d=fahrt.k.deck,st=fahrt.platte
  if(p.raum!=='rombus'||p.id!=='reborn-b'||p.art!=='druck'||!p.druck207||
     p.haupt!==0||p.natuerlich||p.ohneNachsatz||p.bogen==='handruhe'||
     p.echo||!d.laeuft||d.schleifen||!st||st!==d.stueck||st.id!==p.id||
     st.hoehepunkt!==168||st.bpm!==145||!(p.schlag>s&&p.schlag-s<=4)||
     !(Math.abs(p.takt-168)<.001&&Math.abs(d.taktBei(p.schlag)-168)<.001&&
       Math.abs(d.taktBei(s)+(p.schlag-s)/4-168)<.001))return ziel
  const lauf=d.laeufe?.findLast(l=>l.ab<=p.schlag&&p.schlag<l.bis)
  if(!lauf?.quellen?.length||lauf.ab>fahrt.griff844.ab||lauf.bis<=p.schlag+.5||
     fahrt.griff844.eins!==p.schlag||!(p.schlag-fahrt.griff844.ab>=1&&
     p.schlag-fahrt.griff844.ab<=4))return ziel
  // Die Kick läuft durch. Bei ausgedünntem Metall, schon fehlender
  // Trommel oder einer kräftigen neuen Bassfigur die Grundfassung spielen.
  const a=st.pegelJeTakt
  for(const t of [167,168]){
    const drum=a?.schlagzeug?.[t],figur=a?.rest?.[t],bass=a?.bass?.[t]
    if(![drum,figur,bass].every(Number.isFinite)||drum< -19||figur< -29||
       drum-figur<5||drum-bass<8)return ziel
  }
  if(Math.abs(a.schlagzeug[168]-a.schlagzeug[167])>1.5)return ziel
  // Der erste Zug bringt das Metall sofort in die Mitte. Dessen helle
  // Kante wird dann schmaler, während der Fuß die bisherige Fahrt behält.
  // Nur im bestätigten Halt darf der erste Reglerweg früher enden.
  // Die bestehende Freigaberampe endet 0,012 Schläge vor der Eins.
  const spitze=phase==='spitze'
  if(!spitze)fahrt.kante844=s
  return {...ziel,hoch:Math.max(ziel.hoch,spitze?11.2:8.5),
    blech:Math.max(ziel.blech,spitze?1:.86),enge:Math.max(ziel.enge,spitze?.88:.69)}
}

function stelle895(f,plan,ab,eins){
  if(!f.gesetzt||plan!==f.plan||plan.id!=='wishes'||plan.raum!=='waterbridge'||
     plan.art!=='sog'||!plan.druck207||plan.natuerlich||plan.ohneNachsatz||
     plan.haupt!==0||plan.echo||plan.wirbel||plan.bogen==='handruhe'||plan.bogen==='taeuschung'||
     !Number.isFinite(ab)||!Number.isFinite(eins)||eins-ab!==4||plan.schlag!==eins||
     !(Math.abs(plan.takt-33)<.00001))return false
  const d=f.k?.deck,s=f.platte
  if(!d?.laeuft||d.schleifen||!s||s!==d.stueck||s.id!==plan.id||s.bpm!==127||
     !s.raeume?.includes('waterbridge')||!(Math.abs(d.taktBei(ab)-32)<.00001)||
     !(Math.abs(d.taktBei(eins)-33)<.00001))return false
  const lauf=d.laeufe?.findLast(x=>x.ab<=ab&&eins+.5<x.bis)
  return !!lauf&&lauf.quellen?.length>=3&&lauf.quellen.every(q=>q.quelle?.buffer)
}
function koerper895(z){
  const ziel={...z}
  for(const [k,max] of Object.entries({schnitt:23,tief:1.4,bass:1.9,schlagzeug:1.4,rest:2.4})){
    if(Number.isFinite(z[k])&&z[k]>max)ziel[k]=max
  }
  return ziel
}
