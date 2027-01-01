import { RECHT } from '../kern/rechte.js'

// Zusatz zur Einlassfarbe. Die linke Seite, die Fächer und der versetzte
// zweite Kopf bleiben vollständig beim Lichtbuch.
const sperren = RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt |
  RECHT.handruhe | RECHT.moment | RECHT.schlag | RECHT.leiter
const anteil = x => Math.max(0, Math.min(1, x))
const folge = (ist, ziel, dt, auf, ab) =>
  ist + (ziel - ist) * (1 - Math.exp(-dt / (ziel > ist ? auf : ab)))

// Vorgerenderte RGB-Bilder tragen die Farbe im Motiv. Der vorhandene
// Farbton hat Vorrang. In einer bereits hellen Schicht bleibt wenig Platz.
function reflex(w, i, zug) {
  if (i < 0 || !(zug > .0001)) return
  const r = w[i], g = w[i + 1], b = w[i + 2], m = Math.max(r, g, b)
  if (m >= 1 || r > 1.5 * Math.max(g, b)) return
  if (!m) {
    w[i] = w[i + 1] = w[i + 2] = zug
  } else {
    const k = 1 + zug * (1 - m) / m
    w[i] *= k
    w[i + 1] *= k
    w[i + 2] *= k
  }
}

function blau(w, i, k) {
  if (i < 0 || !(w[i + 2] > 0) || w[i] > 1.5 * Math.max(w[i + 1], w[i + 2])) return
  w[i] *= 1 - k * .78
  w[i + 1] *= 1 - k
}

export function rechteHand(L) {
  let punkte, tuch, vorn, aktiv, ruhe, alter, rand, dicht, oben, aussen, nah
  // Zwei verschiedene rechte Tasten. Keine neue Lampe, nur ein kurzer
  // Übergang von Türkis zu Blau auf der gemalten Traube.
  let vor, zeitVor, ab, zeit, bogen, grad, wechsel, saum
  function leer() {
    vor = null
    ab = -Infinity
    bogen = zeit = grad = saum = 0
    aktiv = false
    alter = rand = dicht = oben = aussen = nah = 0
  }
  function neu() {
    leer()
    ruhe = false
    punkte = 3 * L.gruppen.findIndex(g => g.name === 'punkte_rechts')
    tuch = 3 * L.gruppen.findIndex(g => g.name === 'tuch_a')
    vorn = L.raum.strahler?.findIndex(o => o?.vorn > 0) ?? -1
  }
  function frei(z, s) {
    return L.raum?.name === 'kisskat' && !ruhe && !L.beginn && !z.ruht &&
      !z.handschluss && !z.frei && !z.getragen && !z.vier && !z.gipfel &&
      !(z.gipfelAb >= 0) && !z.schlaglicht && !L.aus?.schlaglicht &&
      !L.schlaglicht?.nach && !L.drops?.e && !(L.saalZiel < .98) &&
      !z.tausch && !(s - z.tauschAb < 16) && !(L.belegt?.() & sperren) &&
      z.art !== 'frei' && z.art !== 'eigen' && z.art !== 'vier' &&
      (z.moment === 'einlass' || z.moment === 'ankommen' || z.moment === 'groove' ||
        z.moment === 'rollen' && s - z.letzterDrop >= 8)
  }
  // Einmal je Lichtinstanz. Es gibt keinen zweiten Tastaturpfad.
  L.bus.hoere('pause', leer)
  L.bus.hoere('stueck', e => { ruhe = e.bogen === 'handruhe'; leer() })
  L.bus.hoere('moment', e => {
    vor = null
    bogen = 0
    if (e.bogen === 'handruhe') ruhe = true
    if (ruhe || e.nach !== 'ankommen' && e.nach !== 'groove') leer()
  })
  L.bus.hoere('taste', e => {
    const davor = vor
    vor = null
    // Nur einen laufenden Zusatz vom zuletzt gezeigten Stand abblenden.
    // Der originale Griff und seine Nachleuchtzeit bleiben unangetastet.
    if (bogen > 0 && !wechsel && zeit < .265 && e.hand === 'l' && Number.isInteger(e.finger) &&
        e.finger >= 0 && e.finger < 5 && e.richtig === true && e.zeichen === e.soll &&
        e.code && e.zeichen && !e.still && !e.geschenkt && !e.repeat && !e.maustaste) {
      bogen = grad
      zeit = 0
      wechsel = true
    }
    if (e.hand !== 'r' || !Number.isInteger(e.finger) || e.finger < 5 || e.finger > 9 ||
        e.richtig !== true || e.still || e.geschenkt || e.repeat || e.maustaste ||
        e.code === 'Enter' || e.code === 'NumpadEnter' ||
        !frei(L.zustand, L.uhr.schlagAmOhr())) return
    if (L.zustand.sanft === false && L.zustand.moment !== 'einlass' && e.erster === true && e.zeichen === e.soll &&
        Number.isFinite(e.t) && e.code && e.zeichen && !L.inszenierung?.hauptbild) {
      const ms = e.t - zeitVor
      if (e.finger > 5 && davor && davor !== e.code && ms > 65 && ms < 185 && e.t - ab >= 680) {
        bogen = Math.min(1, (ms - 65) / 25, (185 - ms) / 45)
        zeit = 0
        wechsel = false
        grad = 0
        ab = e.t
      }
      vor = e.code
      zeitVor = e.t
    }
    // Nachladen ohne Warteschlange. Der Daumen liegt innen, der kleine
    // Finger näher am bemalten Tuch. Kein Finger verliert den ersten Punkt.
    dicht = aktiv ? Math.min(1, dicht + .44 * anteil(1 - alter / .55)) : 0
    rand = (e.finger - 5) * .25
    alter = 0
    aktiv = true
  })

  function bild(z, s, dt, kraft) {
    if (!aktiv) return
    if (!frei(z, s) || !(kraft > .001) || !L.roh || alter >= 1.65) return leer()
    const q = L.inszenierung?.hauptbild
    if (q || z.sanft !== false) { vor = null; bogen = 0; saum = 0 }
    // Die Szene kennt ihre Stärke erst nach vorGlatt. Verdeckte Griffe
    // dürfen in ihrer Schlussblende keine verspätete Antwort auslösen.
    if (q?.art === 'eins' || q?.staerke >= 1) return leer()
    const sanft = z.sanft !== false, einlass = z.moment === 'einlass'
    const ziel = Math.exp(-Math.max(0, alter - .060) / .145) * (1 - .36 * dicht)
    alter += dt
    dicht *= Math.exp(-dt / .52)
    const auf = sanft ? .078 : .048, ab = sanft ? .155 : .115
    oben = folge(oben, ziel * (1 - .20 * rand), dt, auf, ab)
    aussen = folge(aussen, ziel * (.56 + .44 * rand), dt, auf, ab)
    nah = folge(nah, oben, dt, sanft ? .107 : .078, .16)
    const freiheit = 1 - anteil(q?.staerke ?? 0)
    const pegel = anteil(kraft) * freiheit * (sanft ? .60 : 1)
    reflex(L.roh, punkte, pegel * (einlass ? .16 : .22) * oben)
    // Der Einlass hat bereits seinen eigenen Tuchgriff.
    if (einlass) return
    reflex(L.roh, tuch, pegel * .105 * aussen)
    if (bogen > 0) {
      zeit += dt
      const bis = wechsel ? .055 : .32
      const x = anteil(wechsel ? 1 - zeit / bis :
        Math.min(zeit / .063, (bis - zeit) / .21))
      grad = bogen * x * x * (3 - 2 * x)
      saum = .455 * anteil(kraft) * grad
      if (zeit >= bis) bogen = 0
    }

    // Nur Streulicht des bereits brennenden rechten Kopfes auf den
    // Fotogästen. Seine Farbe, der eigentliche Kegel und die Bewegungen
    // bleiben beim Lichtbuch. Dieses setzt den Schein je Bild auf 10.
    const b = L.aus?.strahler?.[vorn]
    if (vorn >= 0 && b?.schein === 10 && !b.fremd && b.staerke > 0 &&
        b.ort === L.raum.strahler[vorn].ort) {
      b.schein += 5.5 * pegel * nah
    }
  }
  // Nur im fertigen Bild. Der nächste Takt geht wieder vom Grundlicht aus.
  function nachGlatt(z, s, w) {
    const k = saum
    saum = 0
    if (z.sanft === false && k > 0 && frei(z,s) && !L.inszenierung?.hauptbild) blau(w, tuch, k)
  }
  return { neu, bild, nachGlatt }
}
