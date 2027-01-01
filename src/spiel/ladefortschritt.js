// Das Fenster umfasst genau den Aufruf von bau.starte. Die Tür, das
// Vorhören und der Import des Spiels gehören zum Vorraum.
const schritte = ['eintritt', 'grundlagen', 'klang', 'raumantwort', 'platten', 'licht', 'blick']
const gesamt = schritte.length + 1

function art(url, ursprung) {
  let u
  try { u = new URL(url) } catch { return }
  if (u.origin !== ursprung || !/^https?:$/.test(u.protocol)) return
  const p = u.pathname.replace(/^\/spiel\//, '/')
  if (/^\/(?:musik\/tuer|raeume\/(?:gang|weg))\//.test(p)) return
  if (/^\/musik\/|^\/raeume\/(?:kulisse|gemeinsam|crowd|dinge|gemurmel)\//.test(p)) return 'tonBytes'
  if (/^\/raeume\/[^/]+\/(?:klangsatz|raumantwort|himmel|aufbau|.*\.(?:webm|wav|ogg)$)/.test(p)) return 'tonBytes'
  if (/^\/(?:raeume|bild|menschen)\//.test(p)) return 'bildBytes'
  if (/^\/(?:(?:belegung\/[a-z]+\/[a-z]+\/)?dist|texte|daten|mottos|schrift)\//.test(p)) return 'sonstigeBytes'
}

export async function beimLaden(melde, starte, ort = globalThis) {
  const aktiv = new Set()
  const daten = { bytes: 0, tonBytes: 0, bildBytes: 0, sonstigeBytes: 0, anfragen: 0 }
  let beobachter, beginn, ursprung
  function stand(schritt, fertig = aktiv.size) {
    const phase = fertig < 2 ? 'pruefen' : fertig < 7 ? 'laden' : fertig < gesamt ? 'einrichten' : 'bereit'
    // Auch ein schon geschlossener Vorraum darf das Set nicht verhindern.
    try { melde?.(fertig, gesamt, { ...daten, phase, schritt }) } catch {}
  }
  function lies(eintraege) {
    const vorher = daten.anfragen
    for (const e of eintraege) {
      if (e.startTime < beginn || e.responseStatus >= 400) continue
      const fach = art(e.name, ursprung)
      if (!fach) continue
      // Nutzlast vor Dekompression, auch bei Cache-Treffern. Keine Header,
      // keine hochgerechneten Gesamtgrößen, keine Pfade im Rückgabewert.
      const n = Number.isSafeInteger(e.encodedBodySize) && e.encodedBodySize > 0 ? e.encodedBodySize : 0
      daten[fach] += n
      daten.bytes += n
      daten.anfragen++
    }
    if (vorher !== daten.anfragen) stand('daten')
  }
  function fertig(name) {
    if (!melde || aktiv.has(name) || !schritte.includes(name)) return
    aktiv.add(name)
    stand(name)
  }
  function folge(name, p) {
    Promise.resolve(p).then(() => fertig(name), () => {}) // Fehler bleiben beim ursprünglichen Promise.all
  }
  // Der Vorraum hält beim Aufruf genau diesen Eintritt bereit. Selbst
  // wenn die letzte Datei nie antwortet, endet seine Messung mit Esc.
  const signal = ort.eintritt?.ladefortschritt === melde ? ort.eintritt?.ladesignal : null
  function beende() {
    try { beobachter?.disconnect() } catch {}
    melde = beobachter = null
  }
  let spiel
  try {
    try {
      ursprung = ort.location.origin
      beginn = ort.performance.now()
      beobachter = new ort.PerformanceObserver(liste => lies(liste.getEntries()))
      beobachter.observe({ entryTypes: ['resource'] })
    } catch {} // Ohne Resource Timing bleiben alle Arbeitsschritte sichtbar.
    if (signal?.aborted) beende()
    else signal?.addEventListener('abort', beende, { once: true })
    stand('start')
    spiel = await starte({ fertig, folge })
    return spiel
  } finally {
    try { if (beobachter) lies(beobachter.takeRecords()) } catch {}
    signal?.removeEventListener('abort', beende)
    if (spiel && aktiv.size === schritte.length) stand('spiel', gesamt)
    beende()
  }
}
