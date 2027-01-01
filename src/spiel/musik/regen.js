// Glasdach von Elise Yard. Die Front folgt bild/dachkante.js. Das Wasser der
// bestehenden Kulisse bleibt hinter dem Pult, der Schauer liegt weit vorn.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

// Der gemeinsame Effektsatz enthält Fenster- und Blätterregen samt
// Dachanschlägen. Nur seine nahtlose Region verwenden, nie den Nachbarton.
function dach(klang) {
  const s = klang?.saetze?.get('gemeinsam')
  const k = s?.satz?.klaenge?.[s.satz.wirkungen?.regen?.[0]]
  if (!s?.ton || !k?.schleife || k.wirkung !== 'regen' || !(k.start >= 0 && k.dauer > 0 &&
      k.start + k.dauer <= s.ton.duration)) return null
  return { ton: s.ton, ab: k.start, dauer: k.dauer }
}

// Kleine trockene Kontakte auf der Scheibe. Ohne geladenen Effektsatz
// dient die dichtere Streuung als leiser Ersatz. Keine Spielzufallszahlen.
function streuung(ctx, einzeln) {
  const n = einzeln ? 768 : 4093
  const p = ctx.createBuffer(1, n, 16000), d = p.getChannelData(0)
  let saat = 4027, h = 0, alt = 0
  for (let i = 0; i < n; i++) {
    saat = saat * 16807 % 2147483647
    const x = saat / 2147483647
    if (einzeln) {
      // Ein Anschlag, zwei viel leisere Rückwürfe im Rahmen.
      h = i === 0 ? .92 : i === 117 ? .28 : i === 301 ? .12 : h * .976
    } else {
      h = x < .006 ? .21 : .072 + (h - .072) * .955
    }
    const y = (2 * x - 1) * h
    d[i] = (.71 * y + .29 * alt) * Math.min(1, i / 5, (n - 1 - i) / 18)
    alt = y
  }
  return p
}

// Die ersten Treffer haben Abstände in Sekunden und laufen frei vom Takt.
const TREFFER = [.27, .61, .755, 1.14, 1.39, 1.57]
const RATE = [.89, 1.12, .95, .82, 1.19, 1.04]
const KRAFT = [.060, .049, .029, .042, .027, .023]

export function dachregen({ ctx, ziel, klang }) {
  let fertig = false, lauf = null

  function pause() {
    if (ctx.state !== 'running') aus()
  }

  function stopp(q) {
    if (!q) return
    q.onended = null
    q.stop()
    q.disconnect()
  }

  function trenne(a) {
    stopp(a.tropfen)
    stopp(a.bett)
    for (const k of a.weg) k.disconnect()
  }

  // Nach dem letzten Bild auch dann weich auf Null kommen, wenn der
  // Hauptthread steht. Der Filter liegt vor der gemeinsamen Blende.
  function blende(a, t, bis, erneuern) {
    const g = a.fenster.gain, v = g.value
    g.cancelScheduledValues(t)
    g.setValueAtTime(v, t)
    if (erneuern) {
      if (v !== 1) g.linearRampToValueAtTime(1, t + .012)
      g.setValueAtTime(1, bis - .028)
    }
    g.linearRampToValueAtTime(0, Math.max(t, bis - .003))
    a.bett.stop(bis)
  }

  function aus(abgelaufen = false) {
    if (!lauf) return
    const a = lauf, t = ctx.currentTime
    lauf = null
    ctx.removeEventListener?.('statechange', pause)
    if (abgelaufen || ctx.state !== 'running' || t >= a.frist) return trenne(a)
    a.bett.onended = () => trenne(a)
    blende(a, t, Math.min(t + .028, a.frist), false)
  }

  function an(zeit, ort) {
    const jetzt = ctx.currentTime
    const ab = ctx.createBiquadFilter(), bis = ctx.createBiquadFilter()
    ab.type = 'highpass'
    ab.frequency.value = 340
    ab.Q.value = -3
    bis.type = 'lowpass'
    bis.frequency.value = 3850
    bis.Q.value = -3
    const ortston = ctx.createStereoPanner(), nass = ctx.createGain(), glas = ctx.createGain()
    ortston.pan.value = ort
    nass.gain.value = glas.gain.value = 0
    nass.connect(ab)
    glas.connect(ab)
    const fenster = ctx.createGain()
    ab.connect(bis).connect(fenster).connect(ortston).connect(ziel)

    const fund = dach(klang), bett = ctx.createBufferSource()
    bett.buffer = fund?.ton ?? streuung(ctx, false)
    bett.loop = true
    bett.loopStart = fund?.ab ?? 0
    const dauer = fund?.dauer ?? bett.buffer.duration
    bett.loopEnd = bett.loopStart + dauer
    bett.playbackRate.value = .962
    bett.connect(nass)
    const a = { bett, nass, glas, ortston, fenster, weg: [nass, glas, ab, bis, fenster, ortston],
      zeit, naechster: 0, frist: jetzt, ersatz: !fund }
    // Bei Wiedereinstieg an der aktuellen Stelle einsteigen.
    bett.start(jetzt, bett.loopStart + (zeit * .962 + .31 * dauer) % dauer)
    bett.onended = () => { if (lauf === a) aus(true) }
    ctx.addEventListener?.('statechange', pause)
    return a
  }

  function bild(q) {
    if (fertig) return
    if (q?.raum !== 'elise-yard' || q.variante !== 1 || !(q.seit > 0 && q.seit < 32) ||
        !(q.staerke > 0) || !Number.isFinite(q.zeit) || q.zeit < 0 ||
        (ctx.state && ctx.state !== 'running')) return aus()
    const t = ctx.currentTime, s = q.seit, zeit = q.zeit
    if (lauf && zeit === lauf.zeit) return
    if (lauf && (zeit < lauf.zeit || t >= lauf.frist)) aus()
    if (zeit < TREFFER[0]) return
    const b = s - (q.art === 'eins' ? 0 : 12)
    const boe = weich((b + 3) / 6) * (1 - weich((b - 5) / 8))
    // Bei 37,6 m Abstand sind die 13 m Bewegung nur etwa 20 Grad breit.
    const ort = .32 * weich((b + 2) / 12) - .16
    const a = lauf ??= an(zeit, ort)
    // Ohne neue Bilder bleibt keine Dauerschleife im Audiothread.
    if (t + .25 >= a.frist) {
      a.frist = t + .55
      blende(a, t, a.frist, true)
    }
    a.zeit = zeit
    const gewicht = Math.min(1, q.staerke) * weich((32 - s) / 3)
    const schwall = weich((s - 20.65) / .85) * weich((24 - s) / 2.5)
    const stufe = weich((zeit - .84) / 1.6) * (.034 + .094 * boe + .085 * schwall)
    a.nass.gain.setTargetAtTime(gewicht * stufe, t, .055)
    a.ortston.pan.setTargetAtTime(ort, t, .09)
    if (a.ersatz) a.bett.playbackRate.setTargetAtTime(.90 + .16 * boe + .05 * schwall, t, .18)

    while (a.naechster < TREFFER.length && TREFFER[a.naechster] <= zeit) {
      const i = a.naechster++
      if (zeit - TREFFER[i] > .085) continue
      stopp(a.tropfen)
      const k = ctx.createBufferSource()
      k.buffer = a.korn ??= streuung(ctx, true)
      k.playbackRate.value = RATE[i]
      a.glas.gain.value = KRAFT[i] * gewicht
      k.connect(a.glas)
      a.tropfen = k
      k.onended = () => { k.disconnect(); if (a.tropfen === k) a.tropfen = null }
      k.start(t)
    }
  }

  function ende() {
    fertig = true
    aus()
  }

  return { bild, ende }
}
