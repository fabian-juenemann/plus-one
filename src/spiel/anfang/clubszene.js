import { clubtext } from './clubtexte.js'
import { ding } from './dinge.js'

// Je ein Feld eines Abzugs aus dem Roman. Die zweite Seite ist genau der
// persönliche Druck der Sammlung. Die Szene hat keinen eigenen Spielstand.
const abzug = new Map([
  // Club              Raum             Blatt   Ausschnitt    Motiv    Papier
  ['Elise',        ['elise-yard',        'hof',    'left',     'lampe',  '#ffc18c']],
  ['Waterbridge',  ['waterbridge',       'x3',     'right',    'platte', '#98e5de']],
  ['Trezor',       ['trezor',          '05',     'center',   'boxen',  '#ffcf58']],
  ['RZO',          ['rombus',           'b09',    'center',   'kabel',  '#ccafff']],
  ['Fantastiphos', ['kstreet',          '08',     'right',    'band',   '#ff9cce']],
  ['KissKat',      ['kisskat',          '09',     'left',     'platte', '#d2dde1']],
  ['Berghall',     ['sunrise',     'b11',    'center',   'heft',   '#ffac90']]
])

export function clubszene({ club, name, karte, sprache, wechsel, ende, signal,
                            wiederholung = false, zuMina2015 = false, clubdruck, jetzt = () => performance.now() }) {
  if (signal?.aborted || !abzug.has(club) || !karte?.resident?.includes(club)) return null
  let lang = sprache === 'en' ? 'en' : 'de'
  let antwort = false, zu = false, gesperrtBis = 0
  const [raum, bild, position, motiv, farbe] = abzug.get(club)
  const wahl = karte.buch?.wahl
  const d = document.createElement('dialog')
  d.className = 'clubszene'
  d.dataset.club = club
  d.style.setProperty('--club-farbe', farbe)
  d.style.setProperty('--club-ort', 'url("/anfang/orte/' + raum + '.webp")')
  d.setAttribute('aria-labelledby', 'club-ort club-titel')
  d.setAttribute('aria-describedby', 'club-text')
  d.innerHTML = `<article>
    <figure>
      <div class="club-abzug" aria-hidden="true">
        <img alt="" draggable="false">
        <i></i>
      </div>
      <svg class="club-druck" viewBox="0 0 480 600" role="img"
           stroke-linecap="round" stroke-linejoin="round"></svg>
    </figure>
    <section>
      <header id="club-ort"></header>
      <h1 id="club-titel"></h1>
      <p id="club-text" aria-live="polite" aria-atomic="true"></p>
      <footer>
        <button type="button" class="club-aktion" autofocus><span></span><kbd>Enter</kbd></button>
        <div>
          <button type="button"><kbd>Esc</kbd><span></span></button>
          <button type="button"><kbd>F2</kbd><span></span></button>
        </div>
      </footer>
    </section>
  </article>`
  const finde = s => d.querySelector(s)
  const foto = finde('img'), flyer = finde('.club-druck')
  const knoepfe = [...d.querySelectorAll('button')]
  const [aktion, ausgang, f2] = knoepfe
  finde('i').innerHTML = ding(motiv)
  // Karos Blick bei Westlicht und Minas Blick zum Fenster beim Soloset.
  foto.style.objectPosition = club === 'Fantastiphos' && wahl?.[7] === 1 ? 'left'
    : club === 'Berghall' && wahl?.[10] === 1 ? 'right' : position
  foto.onerror = () => { foto.hidden = true }
  foto.src = '/anfang/roman/' + bild + '.webp'

  function zeige() {
    const en = lang === 'en'
    const text = clubtext(club, karte, en)
    const sammlung = en ? 'Collection' : 'Sammlung'
    const treppe2015 = !wiederholung && club === 'Berghall' && zuMina2015 === true
    d.lang = lang
    d.dataset.seite = antwort ? 'flyer' : 'abzug'
    finde('header').textContent = club + '  ·  Residency'
    finde('h1').textContent = text.titel
    finde('p').textContent = text.absaetze[Number(antwort)]
    aktion.querySelector('span').textContent = !antwort ? text.aktion
      : wiederholung ? sammlung : treppe2015 ? en ? 'Recap, then back to Mina' : 'Zur Bilanz, dann zu Mina'
      : en ? 'Continue' : 'Weiter'
    ausgang.querySelector('span').textContent = wiederholung ? sammlung
      : treppe2015 ? en ? 'Main menu · see Mina later' : 'Hauptmenü · später zu Mina'
      : en ? 'Main menu' : 'Hauptmenü'
    f2.querySelector('span').textContent = en ? 'Deutsch' : 'English'
    f2.lang = en ? 'de' : 'en'
    if (antwort) {
      // Erst im sichtbaren SVG kann die Sammlung die Schriftbreite messen.
      const wer = name || (en ? 'You' : 'Du')
      flyer.setAttribute('aria-label', [club, 'Resident DJ', wer].join(' · '))
      clubdruck(flyer, club, wer, en, karte)
    }
  }

  function aktualisiereSprache(neu) {
    if (zu || neu === lang) return
    lang = neu === 'en' ? 'en' : 'de'
    zeige()
  }
  function umschalten() {
    if (zu) return
    const neu = lang === 'en' ? 'de' : 'en'
    wechsel(neu)
    aktualisiereSprache(neu)
  }
  function schliesse() {
    if (zu) return
    zu = true
    signal?.removeEventListener('abort', schliesse)
    foto.onerror = null
    d.close()
    d.remove()
  }
  function verlassen(esc) {
    if (zu) return
    schliesse()
    ende(esc)
  }
  function weiter() {
    if (zu || jetzt() < gesperrtBis) return
    if (antwort) return verlassen(false)
    // Ein Doppelklick oder eine zweite schnelle Eingabe lässt das Blatt liegen.
    gesperrtBis = jetzt() + 350
    antwort = true
    zeige()
  }
  function tab(rueckwaerts) {
    if (zu) return
    const n = knoepfe.length
    const i = knoepfe.indexOf(document.activeElement)
    const start = i < 0 && rueckwaerts ? 0 : i
    knoepfe[(start + (rueckwaerts ? n - 1 : 1)) % n].focus()
  }
  // Die Bilanz bzw. der Vorraum behalten das Tastaturtor, auch für F9.
  function taste(key, code) {
    if (zu) return
    switch (key || code) {
      case 'Escape': return verlassen(true)
      case 'F2': return umschalten()
      case 'PageUp': d.scrollTop -= d.clientHeight * .85; break
      case 'PageDown': d.scrollTop += d.clientHeight * .85; break
      case 'Enter':
      case ' ':
      case 'Space':
        if (document.activeElement === f2) return umschalten()
        if (document.activeElement === ausgang) return verlassen(true)
        weiter()
    }
  }
  aktion.onclick = e => { if (e.detail <= 1) weiter() }
  ausgang.onclick = () => verlassen(true)
  f2.onclick = umschalten
  d.addEventListener('cancel', e => { e.preventDefault(); verlassen(true) })
  signal?.addEventListener('abort', schliesse, { once: true })
  zeige()
  document.body.append(d)
  d.showModal()
  return { taste, tab, aktualisiereSprache, schliesse }
}
