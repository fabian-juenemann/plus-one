let schliesseVorige

// Dezente Einladung am Bildrand. Kein Fokuswechsel und keine Umleitung der Spieleingabe.
export function einladung({ raum, sprache, nachHauptbild }) {
  if (typeof window === 'undefined' || typeof window.HTMLElement !== 'function' ||
      !(window.document?.body instanceof window.HTMLElement)) return () => {}

  schliesseVorige?.()
  const en = sprache === 'en'
  const gast = document.createElement('aside')
  gast.className = 'karo-einladung'
  gast.lang = en ? 'en' : 'de'
  gast.setAttribute('aria-label', en ? 'Invitation from Karo' : 'Einladung von Karo')
  // Nur fester Satz. Der Raum bleibt Klartext.
  gast.innerHTML = `<div class="karo-text" role="status" aria-atomic="true">
    <div class="karo-gruss"><b>Karo</b><span></span></div>
    <div class="karo-ziel"><strong></strong> · ${en ? 'Invitation in the main menu' : 'Einladung im Hauptmenü'}</div>
  </div>`
  // Die Einladung belegt das Lernziel, auch wenn zuletzt nur der
  // Buchstabenwechsel fehlte. Keine Behauptung über die letzte Taste.
  const satz = {
    'Elise Indoor': ['Da ist jemand für dich am Telefon.', 'Someone’s on the phone for you.'],
    'Elise Yard': ['Jetzt wollen sie dich auch draußen.', 'Now they want you outside too.'],
    Waterbridge: ['K wie Karo. Das sitzt.', 'K for Karo. You’ve got it.'],
    Globe: ['Zwölf Tasten im Griff. Respekt.', 'Twelve keys down. I’m impressed.'],
    Trezor: ['Sag bloß, die dritte Aufnahme?', 'Wait, was it take three?'],
    Rombus: ['Gilt mein Pfiff als Einladung?', 'Does my whistle count as an invite?'],
    'House Garden': ['Mina hat das Mikro dabei. Kommst du mit?', 'Mina’s got the mic. Coming along?'],
    'K-Street': ['Hast du mein Foto gesehen?', 'Did you see my photo?'],
    KissKat: ['Bring die Platte mit. Beide Seiten.', 'Bring the record. Both sides.'],
    Berghall: ['Hast du gesehen, wie sie sich umgedreht hat?', 'Did you see her turn back?'],
    'Sunrise': ['Alle drei Texte geschafft. Kommst du mit hoch?', 'All three texts. Coming upstairs?']
  }
  gast.querySelector('span').textContent = Object.hasOwn(satz, raum)
    ? satz[raum][Number(en)]
    : en ? 'I saved you a slot.' : 'Ich hab dir ein Set freigehalten.'
  gast.querySelector('strong').textContent = raum

  // Die Freischaltung steht schon in der Karriere. Die Nachricht nimmt
  // weder Klicks noch Tasten an. Auch vor dem ersten Bild bleibt das Set aktiv.
  let aktiv = true, sichtbar = false, timer
  function zeigen() {
    if (!aktiv || sichtbar) return
    sichtbar = true
    document.body.append(gast)
    timer = window.setTimeout(zu, 10000)
  }
  function zu() {
    if (!aktiv) return
    aktiv = sichtbar = false
    if (timer != null) window.clearTimeout(timer)
    window.removeEventListener('keydown', taste, vorEingabe)
    window.removeEventListener('pagehide', zu)
    gast.remove()
    schliesseVorige = undefined
  }
  function taste(e) {
    if (e.key === 'Escape' || e.code === 'Escape') zu()
  }
  const vorEingabe = { capture: true }
  schliesseVorige = zu
  window.addEventListener('keydown', taste, vorEingabe)
  window.addEventListener('pagehide', zu, { once: true })
  zu.offen = () => sichtbar
  if (nachHauptbild) nachHauptbild(zeigen)
  else zeigen()
  return zu
}

// Die Crew meldet sich am Plakat. Die kurze Karte im laufenden Set
// bleibt den normalen Einladungen vorbehalten.
export function crewgruss(k, sprache) {
  const ziel = k.naechster
  const en = sprache === 'en'
  if (k.plus === 1 && ziel.raum === 'barn')
    return en ? 'Mina · Ready to hear what we built?' : 'Mina · Wollen wir hören, was wir da gebaut haben?'
  if (k.plus === 2 && ziel.raum === 'elise-indoor')
    return en ? 'Karo · All three names on the flyer this time.' : 'Karo · Diesmal stehen wir alle drei auf dem Flyer.'
  if (k.plus === 3 && ziel.raum === 'waterbridge' && !ziel.besucht)
    return en ? 'Karo · Waterbridge called back!' : 'Karo · Das Waterbridge hat wieder angerufen!'
  return ''
}
