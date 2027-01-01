// Einmal nach der Übergabe des Pults, solange der Raumregler noch zu ist.
// Zwei gleichphasige Zweige, keine Verzögerung und kein Eingriff in die Uhr.
// Der Raum gibt Barn schon bei 50 Hz reichlich Schub (mitBass).
const PA = {
  leihe: {
    // Die Box gibt im Oberbass nach. Die 50-Hz-Korrektur im Raum
    // soll den Unterschied zum Eigenbau nicht künstlich vergrößern.
    breite: .87, trim: .09,
    filter: [
      ['peaking', 105, 1.28, -2.35],
      ['peaking', 1950, 1.15, 1.1]
    ]
  },
  eigen: {
    breite: 1, trim: 0,
    filter: [
      ['peaking', 104, 1.32, .9],
      ['peaking', 265, .95, -.85],
      ['peaking', 1850, 1.1, -.35],
      ['highshelf', 6900, 1, .32]
    ]
  }
}

const aktiv = new WeakMap()

function weg(ctx, { duckKnoten: von, pegelKnoten: zu }, { breite, trim, filter }) {
  let ein, ende
  for (const [typ, hz, q, db] of filter) {
    const f = ctx.createBiquadFilter()
    f.type = typ
    f.frequency.value = hz
    f.Q.value = q
    f.gain.value = db
    if (ende) ende.connect(f)
    else ein = f
    ende = f
  }
  // M + Breite * S. Die Mitte bleibt beim Zusammenlegen unverändert.
  const faktor = 10 ** (trim / 20)
  if (breite === 1 && faktor === 1) return { von, zu, ein, aus: [ende] }
  const stereo = ctx.createGain()
  const aus = [stereo]
  stereo.gain.value = faktor * breite
  ende.connect(stereo)
  if (breite !== 1) {
    const mitte = ctx.createGain()
    mitte.channelCountMode = 'explicit'
    mitte.channelCount = 1
    mitte.gain.value = faktor * (1 - breite)
    ende.connect(mitte)
    aus.push(mitte)
  }
  return { von, zu, ein, aus }
}

function ab(wege) {
  for (const { von, zu, ein, aus } of wege) {
    von.connect(zu)
    von.disconnect(ein)
    for (const n of aus) n.disconnect()
  }
}

export function wiesenboxen(mischer, { leihBoxen, eigeneBoxen } = {}) {
  const name = eigeneBoxen ? 'eigen' : leihBoxen ? 'leihe' : 'neutral'
  const alt = aktiv.get(mischer)
  if (alt?.name === name) return name
  if (alt) {
    ab(alt.wege)
    aktiv.delete(mischer)
  }
  if (name === 'neutral') return name

  // Erst beide Züge vorbereiten, dann genau die bisherige Verbindung
  // austauschen. Pegelautomation, unabhängige Abgriffe und Halle bleiben.
  const wege = []
  try {
    const neu = mischer.kanaele.map(k => weg(mischer.ctx, k, PA[name]))
    for (const w of neu) {
      w.von.connect(w.ein)
      wege.push(w)
      for (const n of w.aus) n.connect(w.zu)
      w.von.disconnect(w.zu)
    }
  } catch {
    ab(wege)
    return 'neutral'
  }
  aktiv.set(mischer, { name, wege })
  return name
}

// Eine einzelne technische Membranprobe, 205 ms. Gleicher Impuls für
// beide Anlagen, vor dem Einlass berechnet. Kein Takt und kein Nachhall.
function membran(ctx) {
  const hz = ctx.sampleRate, n = Math.round(.205 * hz)
  const p = ctx.createBuffer(1, n, hz), x = p.getChannelData(0)
  for (let i = 0; i < n; i++) {
    const t = i / hz
    const phase = 2 * Math.PI * (54 * t + 2.64 * (1 - Math.exp(-t / .022)))
    const kopf = .18 * Math.sin(2 * Math.PI * 1870 * t) * Math.exp(-t / .0018)
    const haut = Math.sin(phase) + .21 * Math.sin(2 * phase) * Math.exp(-t / .044)
    const h = Math.min(1, t / .0007, (n - 1 - i) / (.018 * hz))
    x[i] = .155 * h * (haut * Math.exp(-t / .075) + kopf)
  }
  return p
}

// Der Deckfilter am Tor ist anfangs fast zu. Ein eigener kurzer Weg
// durch dieselbe Box in den Fingerbus wahrt Pause, Stumm und Raumpegel.
export function boxentest(ctx, anlage, ziel) {
  if (!ziel || !['leihe', 'eigen'].includes(anlage)) return null
  try {
    const q = ctx.createBufferSource()
    q.buffer = membran(ctx)
    // Nur die kurze Membranprobe angleichen. Kein Eingriff in die Decks.
    const profil = anlage === 'eigen' ? { ...PA.eigen, trim: -1.42 } : PA.leihe
    const { ein, aus } = weg(ctx, { duckKnoten: q, pegelKnoten: ziel }, profil)
    const ende = () => {
      q.disconnect()
      for (const n of aus) n.disconnect()
    }
    let bereit = true
    return () => {
      if (!bereit) return false
      bereit = false
      try {
        q.onended = ende
        q.connect(ein)
        for (const n of aus) n.connect(ziel)
        q.start(ctx.currentTime)
        return true
      } catch { ende(); return false }
    }
  } catch { return null }
}
