/** Optionaler Soundcheck (Links/Rechts, Pegel, freiwilliger Taktversatz).
 * Der frühere Vollbild-Klassenraum entfällt; der Einstieg läuft direkt auf Floor Barn.
 * Alle sichtbaren Texte und Bedienhilfen kommen rein aus sprache.js und folgen #sprache sofort. */
import { Klangprobe } from './klangprobe.js'
import { uebernimm } from './kursspeicher.js'
import { uebersetzer } from './sprache.js'

const tastenName = (u, z) => z === ' ' ? u.t('a11y.leertaste') : String(z ?? '').toUpperCase()
const CODE_TASTE = Object.freeze({ KeyF: 'f', KeyJ: 'j', KeyR: 'r', Space: ' ' })

function balken(feld, n, von) {
  feld.hidden = !von
  feld.replaceChildren()
  for (let i = 0; i < von; i++) {
    const b = document.createElement('i')
    b.className = i < n ? 'voll' : ''
    feld.append(b)
  }
}

function setzeText(el, t) {
  if (el.textContent !== t) el.textContent = t
}

/** Öffnet den eigenständigen Soundcheck über dem Plakat. Mit Esc zurück ins Hauptmenü. */
export async function kurstafel({ eltern, a, m, ton, stumm, umschalten, fertig, signal, wechsel }) {
  await a.schreiben
  if (signal.aborted) return
  let u = uebersetzer(m.sprache)
  const el = document.createElement('section')
  el.id = 'pultkurs'
  el.dataset.was = 'soundcheck'
  el.lang = u.sprache
  el.tabIndex = -1
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-modal', 'true')
  el.setAttribute('aria-labelledby', 'kursziel')
  el.setAttribute('aria-describedby', 'klangtipp')
  el.innerHTML = `<header class="leiste">
  <button type="button" data-zurueck aria-keyshortcuts="Escape"></button>
  <span data-name></span>
  <div class="innen-sprache" data-sprachen role="group" aria-keyshortcuts="F2">
    <small>F2</small>
    <button type="button" data-de lang="de">DE</button>
    <button type="button" data-en lang="en">EN</button>
  </div>
</header>
<div class="flaeche">
  <div class="pult">
    <div class="schritt" data-schritt></div>
    <h1 id="kursziel" aria-live="polite"></h1>
    <p class="tipp" id="klangtipp" data-tipp aria-live="polite"></p>
    <div class="folge" data-folge></div>
    <div class="punkte" aria-hidden="true" data-punkte hidden></div>
    <div class="ton" data-regler role="group">
      <button type="button" data-stumm data-pfeil="←" aria-keyshortcuts="ArrowLeft"></button>
      <button type="button" data-leiser data-pfeil="↓" aria-keyshortcuts="ArrowDown"></button>
      <span data-pegel aria-live="polite" aria-atomic="true"></span>
      <button type="button" data-lauter data-pfeil="↑" aria-keyshortcuts="ArrowUp"></button>
    </div>
    <div class="info" role="status" aria-live="polite" data-info></div>
  </div>
  <aside class="motiv">
    <b data-blick></b>
    <p data-kurz></p>
  </aside>
</div>
<footer class="unten">
  <button type="button" data-nochmal hidden></button>
  <button type="button" data-wechsel></button>
  <button type="button" data-weiter class="weiter"></button>
</footer>`
  const $ = id => el.querySelector('[data-' + id + ']')
  const h = el.querySelector('h1')
  let probe = null, schliesst = false, gespeichert = false, speichert = false, rueckmeldungKey = ''
  let leise = stumm || m.v.laut === 0
  const laut = () => leise ? 0 : m.v.laut
  // Die Klangprobe hat einen eigenen Ausgang neben der Vorschau.
  const probelaut = () => document.hidden ? 0 : laut()
  const sicht = () => probe?.stelle(probelaut())
  eltern.append(el)
  const motiv = m.raum
  if (/^[a-z-]+$/.test(motiv) && m.stand.orte?.some(o => o.raum === motiv))
    el.querySelector('.motiv').style.backgroundImage = 'url("/anfang/orte/' + motiv + '.webp")'
  $('sprachen').hidden = !wechsel
  for (const code of ['de', 'en']) $(code).onclick = () => {
    if (!schliesst && wechsel) wechsel(code)
  }
  const fokus = () => el.focus({ preventScroll: true })

  function pegel() {
    $('regler').setAttribute('aria-label', u.t('einstellungen.laut'))
    function beschrifte(id, text) {
      setzeText($(id), text)
      $(id).setAttribute('aria-label', text)
    }
    beschrifte('stumm', u.t(leise ? 'soundcheck.tonAn' : 'soundcheck.tonAus'))
    $('stumm').setAttribute('aria-pressed', String(leise))
    beschrifte('leiser', u.t('soundcheck.leiser'))
    $('leiser').disabled = leise
    beschrifte('lauter', u.t('soundcheck.lauter'))
    $('pegel').textContent = u.prozent(laut())
    ton?.stelle({ ...m.v, laut: 0 })
    sicht()
  }

  function aufraeumen() {
    document.removeEventListener?.('visibilitychange', sicht)
    probe?.ende()
    probe = null
    el.remove()
  }

  function zu(startBarn = false) {
    if (schliesst) return
    schliesst = true
    aufraeumen()
    ton?.griff(0)
    ton?.stelle({ ...m.v, laut: laut() })
    fertig({ start: startBarn, gespeichert: true })
  }

  function starteProbe() {
    probe?.ende()
    probe = null
    rueckmeldungKey = ''
    gespeichert = speichert = false
    ton?.griff(0)
    ton?.stelle({ ...m.v, laut: 0 })
    if (ton?.ctx) {
      try { probe = new Klangprobe({ ctx: ton.ctx, laut: probelaut() }) } catch {}
    }
    pegel()
    male()
    fokus()
  }

  function phasenText(s, done) {
    if (!s || (done && !s.ergebnis && s.taste !== 'r')) {
      return [u.t('soundcheck.keinTonTitel'), u.t('soundcheck.keinTonTipp')]
    }
    if (done) return [u.t('soundcheck.ergebnisTitel'), u.t(s.ergebnis ? 'soundcheck.ergebnisTipp' : 'soundcheck.keinWert')]
    if (s.phase === 'links') return [u.t('soundcheck.phaseLinksTitel'), u.t('soundcheck.phaseLinksTipp')]
    if (s.phase === 'rechts') return [u.t('soundcheck.phaseRechtsTitel'), u.t('soundcheck.phaseRechtsTipp')]
    if (s.phase === 'takt') return [u.t('soundcheck.phaseTaktTitel'), u.t('soundcheck.phaseTaktTipp')]
    return [s.titel || u.t('soundcheck.keinTonTitel'), s.hinweis || u.t('soundcheck.keinTonTipp')]
  }

  function male() {
    const s = probe?.ansicht()
    const done = !s || s.fertig
    const takt = s?.phase === 'takt'
    const e = s?.ergebnis
    const [titelText, tippText] = phasenText(s, done)
    const rueckziel = m.seite === 'hilfe' ? u.t('titel.hilfe') : u.t('soundcheck.zurueck').slice(2)
    setzeText($('zurueck'), 'Esc · ' + rueckziel)
    const schalter = u.schalter()
    $('sprachen').setAttribute('aria-label', schalter.gruppeLabel)
    for (const o of schalter.optionen) {
      $(o.code).setAttribute('aria-pressed', o.ariaPressed)
      $(o.code).setAttribute('aria-label', o.ariaLabel)
    }
    setzeText($('name'), m.stand.name || u.t('soundcheck.gastOhneSpeichern'))
    setzeText($('schritt'), u.t(
      done ? 'soundcheck.schrittErgebnis'
        : takt ? 'soundcheck.schritt3'
        : s.phase === 'links' ? 'soundcheck.schritt1'
        : 'soundcheck.schritt2'
    ))
    setzeText(h, gespeichert && e && rueckmeldungKey ? u.t(rueckmeldungKey) : titelText)
    setzeText($('tipp'), leise && !done ? u.t('soundcheck.tonAnTipp')
      : gespeichert && e ? u.t('soundcheck.gespeichertTipp') : tippText)
    const gross = document.createElement('span')
    gross.className = 'zeichen haken'
    gross.textContent = e ? Math.round(e.versatz * 1000) + ' ms'
      : done ? ' '
      : takt ? '␣  ' + s.n + ' / ' + s.von
      : tastenName(u, s.taste)
    el.dataset.phase = done ? 'fertig' : s.phase
    el.dataset.leise = String(leise)
    const seite = !done && !takt
    if (seite) {
      // Dieselbe Funktion für Maus und Tasten. Die Taste ist genau so lange
      // verfügbar wie die zugehörige Seite. Der Takt bleibt bei der Leertaste.
      const k = s.taste
      const druck = ohrTaste(gross, k, leise, () => {
        if (schliesst || leise || probe?.ansicht()?.taste !== k) return
        fokus()
        taste(k)
      })
      $('folge').replaceChildren(druck)
    } else $('folge').replaceChildren(gross)
    balken($('punkte'), s?.n ?? 0, takt ? s.von : 0)
    setzeText($('blick'), u.t(takt ? 'soundcheck.blickTakt' : done ? 'soundcheck.blickKlang' : 'soundcheck.blickSeiten'))
    if (seite) ohrSchild($('blick'))
    setzeText($('kurz'), u.t(takt || done ? 'soundcheck.kurzTakt' : 'soundcheck.kurzSeiten'))
    // Die Tastenkürzel stehen auf den Reglern. Die eigentliche Anleitung
    // und der Weg aus dem stummen Zustand bleiben über dem Buchstaben.
    setzeText($('info'), done ? u.t(e ? 'soundcheck.infoVersatz' : 'soundcheck.infoBleibt') : '')
    $('nochmal').hidden = !s || s.phase === 'links'
    setzeText($('nochmal'), u.t('soundcheck.nochmal'))
    $('wechsel').hidden = m.frei2944 || m.erster !== 'tutorial'
    setzeText($('wechsel'), m.erstesSet
      ? (u.sprache === 'en' ? 'Story mode' : 'Story-Modus')
      : u.t('soundcheck.aufBarn'))
    $('weiter').disabled = speichert
    setzeText($('weiter'), done && (!e || gespeichert) && m.seite === 'hilfe' ? rueckziel + ' ↵' : u.t(
      e && !gespeichert ? 'soundcheck.uebernehmen'
        : done ? 'soundcheck.hauptmenue'
        : 'soundcheck.ueberspringen'
    ))
  }

  async function weiter() {
    if (schliesst || speichert || $('weiter').disabled) return
    const e = probe?.ansicht()?.ergebnis
    if (!e || gespeichert) return zu(false)
    speichert = true
    $('weiter').disabled = true
    const aktuell = probe
    const ok = await uebernimm(a, e)
    if (schliesst || aktuell !== probe) return
    speichert = false
    gespeichert = true
    rueckmeldungKey = ok ? 'soundcheck.gespeichertOk' : 'soundcheck.gespeichertFehl'
    male()
    fokus()
  }

  function lautstaerke(d) {
    // Beim Absenken von 0 % darf die Probe nicht plötzlich wieder hörbar sein.
    if (leise && d < 0) return
    // F und J werden beim Zeichnen ersetzt. Auch nach Tab und Pfeiltaste
    // soll die nächste Eingabe wieder den Dialog erreichen.
    fokus()
    if (d || m.v.laut === 0) {
      // ↑ erhöht den angezeigten Wert um fünf Punkte, auch ab 0 %.
      // ← stellt bei vorübergehend stummem Ton den alten Wert wieder her.
      m.v.laut = Math.max(.05, Math.min(1, Math.round(20 * (laut() + d)) / 20))
      leise = false
      a.stelle('laut', m.v.laut)
    } else leise = !leise
    umschalten(leise)
    pegel()
    male()
  }

  function taste(k, code) {
    if (k === 'Escape') return zu(false)
    if (k === 'Enter') return weiter()
    if (k === 'ArrowUp') return lautstaerke(.05)
    if (k === 'ArrowDown') return lautstaerke(-.05)
    if (k === 'ArrowLeft') return lautstaerke(0)
    const z = CODE_TASTE[code] ?? (k && [...k].length === 1 ? k.toLowerCase() : '')
    if (!z) return
    if (z === 'r' && probe?.ansicht()?.taste === 'r') return starteProbe()
    if (leise) return
    fokus()
    probe?.tippe(z)
    male()
  }

  for (const [k, fn] of Object.entries({
    zurueck: () => zu(false),
    weiter,
    nochmal: starteProbe,
    wechsel: () => zu(true),
    stumm: () => lautstaerke(0),
    leiser: () => lautstaerke(-.05),
    lauter: () => lautstaerke(.05)
  })) $(k).onclick = () => { fokus(); fn() }

  document.addEventListener?.('visibilitychange', sicht)
  signal.addEventListener('abort', aufraeumen, { once: true })
  starteProbe()
  return {
    art: 'soundcheck',
    taste,
    get tippen() { return false },
    sichere() {},
    aktualisiereSprache(sprache) {
      if (schliesst) return
      u = uebersetzer(sprache)
      el.lang = u.sprache
      pegel()
      male()
      fokus()
    },
    tab(rueck) {
      const t = [...el.querySelectorAll('button:not([hidden]):not(:disabled)')]
      const i = t.indexOf(document.activeElement)
      t[i < 0 && rueck ? t.length - 1 : (i + (rueck ? -1 : 1) + t.length) % t.length].focus()
    }
  }
}

function ohrTaste(zeichen, taste, leise, druecken) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'ohr-taste'
  b.setAttribute('aria-keyshortcuts', taste.toUpperCase())
  b.setAttribute('aria-describedby', 'kursziel')
  b.disabled = leise
  b.append(zeichen)
  b.onclick = druecken
  return b
}

function ohrSchild(el) {
  if (el.firstElementChild) return
  const worte = el.textContent.split(' & ')
  if (worte.length !== 2) return
  const haelften = worte.map(wort => {
    const teil = document.createElement('span')
    teil.textContent = wort
    return teil
  })
  el.replaceChildren(haelften[0], document.createTextNode(' & '), haelften[1])
}
