/**
 * Freies Handlicht in Barn. Erst nach Freigabe und Toröffnung anlegen.
 * Statt Regie.tick läuft für diese Zeit ende.tick. Eingabe verarbeitet
 * Sondertasten und unterdrückt gehaltene Tasten vor der Umleitung.
 */
export function bseite({ eingabe, licht, uhr, tafel, bus, sprache, darf }) {
  const en = (sprache?.id ?? sprache) === 'en'
  const text = 'F     J'
  const hinweis = en ? 'Play either light freely · Esc pauses · F9 soft light'
    : 'Spiele links oder rechts · Esc Pause · F9 sanft'
  const zustand = licht.zustand
  let aktiv = true, gezeigt = false, abmelden
  const frei = () => aktiv && (!licht.raum || licht.raum.name === 'barn') && darf()

  function spiele(z) {
    if (!frei() || eingabe.umleitung !== spiele) return
    const k = z === 'F' ? 'f' : z === 'J' ? 'j' : z
    if (k !== 'f' && k !== 'j') return
    const hand = k === 'f' ? 'l' : 'r', finger = hand === 'l' ? 3 : 6
    const s = uhr.schlagAmOhr()
    // Nur an die Lichtquellen. Kein Ereignis an Schreiben, Lernstand,
    // Karriere, Publikum oder Ton. Der normale Blitzschutz läuft weiter.
    zustand.finger[finger] = s
    zustand.hand[hand] = s
    const e = { soll: k, zeichen: k, richtig: true, finger, hand }
    if (licht.buch?.handlicht !== false) zustand.barnHand?.taste(e)
  }

  // Pause, Lichtwahl und Buch setzen dieselbe Eigenschaft und geben sie
  // mit null wieder frei. Auch zwischen zwei Bildern muss die erste Taste
  // beim Licht ankommen. Die bisherigen Sondertasten bleiben unangetastet.
  const alt = Object.getOwnPropertyDescriptor(eingabe, 'umleitung')
  let fremd = eingabe.umleitung
  function lies() { return fremd ?? spiele }
  function setze(wert) {
    fremd = wert === spiele ? null : wert
    if (fremd) gezeigt = false
  }
  function ende() {
    if (!aktiv) return
    aktiv = false
    abmelden?.()
    if (Object.getOwnPropertyDescriptor(eingabe, 'umleitung')?.get === lies) {
      if (alt) Object.defineProperty(eingabe, 'umleitung', alt)
      else delete eingabe.umleitung
      // Keinen gerade geöffneten Dialog schließen oder einen alten wieder aufrufen.
      if (eingabe.umleitung !== fremd) eingabe.umleitung = fremd
    }
    if (!fremd && gezeigt) tafel.zeige(null)
  }
  Object.defineProperty(ende, 'an', { get: () => aktiv })
  ende.tick = () => {
    if (!aktiv) return
    if (licht.raum && licht.raum.name !== 'barn') return ende()
    if (fremd || !frei()) return
    if (!gezeigt || (tafel.vorher === null && tafel.text !== text)) {
      tafel.zeige({ text, pos: text.length, hinweis })
      gezeigt = true
    }
  }
  if (licht.raum && licht.raum.name !== 'barn') {
    aktiv = false
    return ende
  }
  Object.defineProperty(eingabe, 'umleitung', {
    configurable: true, enumerable: alt?.enumerable ?? true, get: lies, set: setze
  })
  abmelden = bus.hoere('moment', e => {
    if (aktiv && (e.nach === 'ende' || e.nach === 'gehen')) {
      // Der Bus durchläuft seine Hörer direkt. Erst danach abmelden.
      if (abmelden) queueMicrotask(abmelden)
      abmelden = null
      ende()
    }
  })
  ende.tick()
  return ende
}
