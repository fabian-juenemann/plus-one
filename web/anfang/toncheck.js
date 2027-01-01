// Vor der musikalischen Uhr. Weder Zeitmessung noch Fortschritt oder Speicherung.
import de from '../layouts/de.js'
import us from '../layouts/us.js'
import { toncheckStil } from './toncheck-stil.js'

const belegung = layout => layout === 'us' ? us : de
const zeichen = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Die Layoutdateien enthalten nur Kurstasten. Die umgebenden Blöcke und
// die zwei toten Tasten im ISO-Layout gehören zur Orientierung dazu.
export function toncheckTasten(layout) {
  const feld = belegung(layout), iso = feld === de, alle = []
  function setze(code, name, x, y, b = 1, h = 1, finger = '', oben = '') {
    alle.push({ code, name, x, y, b, h, finger, oben })
  }
  setze('Escape', 'Esc', 0, 0)
  for (let n = 1; n <= 12; n++) setze('F' + n, 'F' + n, 1 + n + Math.floor((n - 1) / 4) * .5, 0)
  for (const [, reihe, x, tasten] of feld.reihen) {
    tasten.forEach(([code, wert, shift, finger], i) => {
      const name = wert === 'ß' ? wert : wert.toUpperCase()
      setze(code, name, x + i, reihe + 1, 1, 1, String(finger), name === shift ? '' : shift)
    })
  }
  if (iso) {
    setze('Backquote', '^', 0, 1, 1, 1, '0', '°')
    setze('Equal', '´', 12, 1, 1, 1, '9', '`')
  }
  setze('Backspace', '⌫', 13, 1, 2)
  setze('Tab', 'Tab', 0, 2, 1.5)
  setze('CapsLock', iso ? '⇩' : 'Caps', 0, 3, 1.75)
  if (iso) setze('Enter', '↵', 13.5, 2, 1.5, 2)
  else setze('Enter', 'Enter', 12.75, 3, 2.25)
  setze('ShiftLeft', '⇧', 0, 4, feld.umschaltLinks)
  setze('ShiftRight', '⇧', 12.25, 4, 2.75)
  const ctrl = iso ? 'Strg' : 'Ctrl'
  setze('ControlLeft', ctrl, 0, 5, 1.25)
  setze('MetaLeft', '◇', 1.25, 5, 1.25)
  setze('AltLeft', 'Alt', 2.5, 5, 1.25)
  setze('Space', iso ? 'Leertaste' : 'Space', 3.75, 5, 6.25, 1, '4 5')
  setze('AltRight', iso ? 'Alt Gr' : 'Alt', 10, 5, 1.25)
  setze('MetaRight', '◇', 11.25, 5, 1.25)
  setze('ContextMenu', '☰', 12.5, 5, 1.25)
  setze('ControlRight', ctrl, 13.75, 5, 1.25)
  const block = (x, y, codes, namen) => codes.forEach((code, i) => setze(code, namen[i], x + i, y))
  block(15.35, 0, ['PrintScreen', 'ScrollLock', 'Pause'], iso ? ['Druck', 'Roll', 'Pause'] : ['PrtSc', 'ScrLk', 'Pause'])
  block(15.35, 1, ['Insert', 'Home', 'PageUp'], iso ? ['Einfg', 'Pos1', 'Bild↑'] : ['Ins', 'Home', 'PgUp'])
  block(15.35, 2, ['Delete', 'End', 'PageDown'], iso ? ['Entf', 'Ende', 'Bild↓'] : ['Del', 'End', 'PgDn'])
  setze('ArrowUp', '↑', 16.35, 4)
  block(15.35, 5, ['ArrowLeft', 'ArrowDown', 'ArrowRight'], ['←', '↓', '→'])
  block(18.7, 1, ['NumLock', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract'], ['Num', '/', '*', '-'])
  for (let n = 1; n <= 9; n++) setze('Numpad' + n, String(n), 18.7 + (n - 1) % 3, 4 - Math.floor((n - 1) / 3))
  setze('NumpadAdd', '+', 21.7, 2, 1, 2)
  setze('NumpadEnter', '↵', 21.7, 4, 1, 2)
  setze('Numpad0', '0', 18.7, 5, 2)
  setze('NumpadDecimal', iso ? ',' : '.', 20.7, 5)
  return alle
}

export function toncheckPlan(sprache, layout) {
  const en = sprache === 'en', iso = layout !== 'us'
  const aussen = iso ? 'Ö' : en ? '“;” (semicolon)' : '„;“ (Semikolon)'
  const texte = en ? [
    ['Find F and J', 'First rest your left index finger on F, your right on J. Feel the bumps or look. Don’t press yet.'],
    ['Left hand', 'Keep your index finger on F. Rest your middle finger on D, ring finger on S and little finger on A.'],
    ['Right hand', 'Keep your index finger on J. Rest your middle finger on K, ring finger on L and little finger on ' + aussen + '.'],
    ['Both thumbs', 'Rest both thumbs lightly on the long space bar. Keep your index fingers on F and J. Don’t press yet.'],
    ['Tap F once', 'Tap F with your left index finger. No Shift (⇧). Listen. There’s no beat to follow.'],
    ['Now tap J', 'Tap J with your right index finger and release it. Listen for the second sound. Your left index stays on F.'],
    ['Tap the space bar', '␣ separates words. Tap the long space bar once with either thumb.'],
    ['Back to F', 'Keep your eyes on the screen. Feel the bump with your left index finger and tap F once.'],
    ['Ready for Behind the Barn?', 'If your hands slip, feel for F and J again. On the meadow, follow the letters at your own pace.']
  ] : [
    ['F und J finden', 'Leg zuerst den linken Zeigefinger auf F, den rechten auf J. Ertaste die Stege oder schau hin. Noch nicht drücken.'],
    ['Linke Hand', 'Der Zeigefinger bleibt auf F. Leg den Mittelfinger auf D, den Ringfinger auf S und den kleinen Finger auf A.'],
    ['Rechte Hand', 'Der Zeigefinger bleibt auf J. Leg den Mittelfinger auf K, den Ringfinger auf L und den kleinen Finger auf ' + aussen + '.'],
    ['Beide Daumen', 'Leg beide Daumen locker auf die lange Leertaste. Die Zeigefinger bleiben auf F und J. Noch nicht drücken.'],
    ['Einmal F tippen', 'Tipp F mit dem linken Zeigefinger. Ohne Umschalt (⇧). Hör hin. Du musst keinen Takt treffen.'],
    ['Jetzt J tippen', 'Drück J kurz mit dem rechten Zeigefinger und lass wieder los. Hör auf den zweiten Klang. Links bleibst du auf F.'],
    ['Einmal die Leertaste', '␣ trennt Wörter. Tipp die lange Leertaste einmal mit einem Daumen an.'],
    ['Zurück zu F', 'Lass den Blick am Bildschirm. Ertaste den Steg mit dem linken Zeigefinger und tippe einmal F.'],
    ['Bereit für „Hinter der Scheune“?', 'Wenn du verrutschst, ertaste wieder F und J. Auf der Wiese tippst du die Buchstaben in deinem Tempo.']
  ]
  const aktiv = [[3, 6], [0, 1, 2, 3], [6, 7, 8, 9], [4, 5], [3], [6], [4, 5], [3], [3, 6]]
  return texte.map(([titel, hinweis], i) => ({ titel, hinweis, aktiv: aktiv[i], ziel: 'fj f'[i - 4] || '' }))
}

// Nur der Ausschnitt, der zum Ablegen gebraucht wird. Die Positionen
// folgen den echten Kurstasten, die Fingerschilder sind keine Tasten.
function tastatur(layout, en) {
  const feld = belegung(layout)
  const namen = en ? ['Little', 'Ring', 'Middle', 'Index', 'Both thumbs']
    : ['Klein', 'Ring', 'Mittel', 'Zeige', 'Beide Daumen']
  return toncheckTasten(layout).filter(t =>
    t.code === 'Space' || (t.finger && t.y >= 2 && t.y <= 4 && t.x < 12.5)
  ).map(({ code, name, x, y, b, finger }) => {
    const lang = code === 'Space'
    const heim = lang || feld.heim[finger]?.toUpperCase() === name
    const steg = code === 'KeyF' || code === 'KeyJ'
    const zeile = y === 2 ? 'oben' : y === 3 ? 'mitte' : lang ? 'daumen' : 'unten'
    const stil = '--x:' + (x - 1.15) + ';--b:' + b
    const id = Number(finger)
    const schild = heim ? '<span data-fingername="' + finger + '" data-lage="' + zeile + '" style="' + stil + '">' +
      namen[lang ? 4 : Math.min(id, 9 - id)] + '</span>' : ''
    return schild + '<span data-code="' + code + '" data-finger="' + finger + '" data-lage="' + zeile + '" style="' + stil + '"' +
      (heim ? ' data-heim' : '') + (steg ? ' data-steg' : '') + '>' +
      (lang ? (en ? 'Space' : 'Leertaste') : zeichen(name)) + '</span>'
  }).join('')
}

export async function toncheck({ sprache, layout, aufgriff, signal, wechsel, belegung397, pausensprache2116 }) {
  if (signal?.aborted) return { zurueck: true }
  let en = sprache === 'en', plan = toncheckPlan(sprache, layout)
  const bisher = document.activeElement
  const stil = document.createElement('style')
  stil.dataset.toncheckStil = ''
  stil.textContent = toncheckStil
  const pult = document.createElement('dialog')
  pult.dataset.toncheck = ''
  pult.lang = en ? 'en' : 'de'
  pult.setAttribute('aria-labelledby', 'tc-name')
  pult.innerHTML = `
    <header>
      <strong id="tc-name"></strong>
      <span></span>
      <div data-belegung397 role="group">
        <button type="button" data-layout397="de">QWERTZ · DE</button>
        <button type="button" data-layout397="us">QWERTY · US</button>
      </div>
      <button type="button" data-toncheck-sprache aria-keyshortcuts="F2"></button>
      <button type="button" data-toncheck-skip></button>
    </header>
    <section>
      <div class="tc-photo" aria-hidden="true"></div>
      <div class="tc-text">
        <div class="tc-crew" aria-hidden="true">Mina</div>
        <h1 tabindex="-1" autofocus aria-describedby="tc-anleitung"></h1>
        <p id="tc-anleitung"></p>
        <div id="tc-ton871" class="tc-status" role="status" aria-atomic="true"></div>
        <div class="tc-status" id="tc-pause" hidden></div>
      </div>
    </section>
    <div class="tc-roll" aria-hidden="true"><div class="tc-feld"></div></div>
    <footer>
      <button type="button" data-toncheck-back></button>
      <div class="tc-zaehler">
        <span class="tc-nummer"></span>
        <div class="tc-folge" aria-hidden="true">${'<i></i>'.repeat(plan.length)}</div>
      </div>
      <button type="button" data-toncheck-next></button>
    </footer>`
  const finde = s => pult.querySelector(s)
  const titel = finde('h1'), anleitung = finde('p'), status = finde('.tc-status')
  const nummer = finde('.tc-nummer'), weiter = finde('[data-toncheck-next]')
  const vorher = finde('[data-toncheck-back]'), skip = finde('[data-toncheck-skip]')
  const spracheKnopf = finde('[data-toncheck-sprache]')
  const belegungen = pult.querySelectorAll('[data-layout397]')
  for (const b of belegungen) b.onclick = () => {
    const neu = b.dataset.layout397
    if (fertig || signal?.aborted) return
    if (neu === layout) return titel.focus({ preventScroll: true })
    belegung397?.(neu)
    layout = neu
    plan = toncheckPlan(en ? 'en' : 'de', layout)
    zeige()
  }
  let nr = 0, frage = false, fertig = false, stumm = false, versuch = 0, korrektur = -1
  const ende = plan.length - 1
  const start861 = plan.findIndex(s => s.ziel)
  let sicher861 = true, los1559 = -1
  const frei861 = () => sicher861 && nr === ende - 1 && !frage
  const warnung = () => stumm
    ? (en ? 'Sound unavailable. Check your volume or continue in silence.' : 'Kein Ton. Prüfe die Lautstärke oder spiel lautlos weiter.')
    : ''
  function tonhinweis175() {
    const text = hinweis()
    const tipp = finde('#tc-pause')
    const da = nr === ende && !frage && !text
    tipp.hidden = !da
    const wort2116 = nr !== ende || frage ? '' : (pausensprache2116?.() ?? (en ? 'en' : 'de')) === 'en' ? 'resume' : 'weiter'
    const pause2116 = en
      ? 'Esc pauses the set. Type “' + wort2116 + '” or press Esc for the main menu.'
      : 'Im Set pausiert Esc. Tipp „' + wort2116 + '“ oder drück Esc fürs Hauptmenü.'
    tipp.textContent = da ? pause2116 : ''
    const ohneTon871 = nr === ende && !frage && !!text
    titel.setAttribute('aria-describedby', da ? 'tc-anleitung tc-pause' : ohneTon871 ? 'tc-anleitung tc-ton871' : 'tc-anleitung')
    status.hidden = da
    status.textContent = ohneTon871
      ? (en ? 'No sound. ' : 'Kein Ton. ') + pause2116
      : text
  }
  function hinweis() {
    if (frage) return ''
    if (korrektur !== nr) return warnung()
    const ziel = plan[nr].ziel
    if (ziel === ' ') return en ? 'Try the long space bar with either thumb.' : 'Probier die lange Leertaste mit einem Daumen.'
    return en
      ? (ziel === 'f' ? 'Try F with your left index finger.' : 'Try J with your right index finger.')
      : (ziel === 'f' ? 'Probier F mit dem linken Zeigefinger.' : 'Probier J mit dem rechten Zeigefinger.')
  }
  function umschalten() {
    en = !en
    const neu = en ? 'en' : 'de'
    plan = toncheckPlan(neu, layout)
    wechsel?.(neu)
    zeige()
  }
  function zeige(fokus894 = true) {
    if (korrektur !== nr) korrektur = -1
    if (los1559 !== nr) los1559 = -1
    pult.lang = en ? 'en' : 'de'
    finde('#tc-name').textContent = en ? 'Soundcheck' : 'Toncheck'
    finde('header span').textContent = en ? 'About 2 min' : 'Etwa 2 Min.'
    spracheKnopf.textContent = en ? 'F2 · DE' : 'F2 · EN'
    spracheKnopf.setAttribute('aria-label', en ? 'Switch to German (F2)' : 'Auf Englisch wechseln (F2)')
    skip.textContent = en ? 'Skip' : 'Kenne ich'
    const feldAnzeige = finde('.tc-feld')
    finde('[data-belegung397]').setAttribute('aria-label', en ? 'Keyboard layout' : 'Tastaturbelegung')
    for (const b of belegungen) b.setAttribute('aria-pressed', String(b.dataset.layout397 === layout))
    if (feldAnzeige.lang !== pult.lang || feldAnzeige.dataset.layout !== layout) {
      feldAnzeige.dataset.layout = layout
      feldAnzeige.lang = pult.lang
      feldAnzeige.innerHTML = tastatur(layout, en)
    }
    const schritt = plan[nr], ziel = frage ? '' : schritt.ziel
    pult.dataset.schritt = String(nr + 1)
    pult.dataset.ziel = ziel
    pult.dataset.skip = frage ? 'ja' : 'nein'
    titel.textContent = frage ? (en ? 'Skip the soundcheck?' : 'Toncheck überspringen?') : schritt.titel
    anleitung.textContent = frage
      ? (en ? 'Go straight to record selection? Press Esc to stay here.' : 'Gleich zur Plattenwahl? Mit Esc bleibst du hier.')
      : los1559 === nr ? (en ? 'Release Shift (⇧). ' : 'Lass Umschalt (⇧) los. ') +
        (ziel === 'j' ? (en ? 'Tap J once with your right index finger. Keep your left on F.'
          : 'Tipp J mit dem rechten Zeigefinger. Links bleibst du auf F.')
        : ziel === ' ' ? schritt.hinweis
        : (en ? 'For a lowercase f, tap F on its own. Take your time.'
          : 'Für ein kleines f drückst du nur F. Lass dir Zeit.'))
      : frei861() ? (en ? 'Keep your eyes on the screen and tap F again.' : 'Schau auf den Bildschirm und tipp noch einmal F.')
      : stumm && nr === start861 ? (en
        ? 'Tap F with your left index finger. No Shift (⇧). There’s no beat to follow.'
        : 'Tipp F mit dem linken Zeigefinger. Ohne Umschalt (⇧). Du musst keinen Takt treffen.')
      : stumm && ziel === 'j' ? (en
        ? 'Tap J with your right index finger and release it. Your left index stays on F.'
        : 'Drück J kurz mit dem rechten Zeigefinger und lass wieder los. Links bleibst du auf F.')
      : schritt.hinweis
    nummer.textContent = (nr + 1) + ' / ' + plan.length
    titel.setAttribute('aria-label', nummer.textContent + ' · ' + titel.textContent)
    tonhinweis175()
    skip.disabled = frage
    vorher.textContent = frage ? (en ? 'Stay here' : 'Hierbleiben')
      : nr === ende ? (en ? 'Listen again' : 'Noch mal hören')
      : nr ? (en ? 'Back' : 'Zurück') : (en ? 'Esc · Exit' : 'Esc · Verlassen')
    weiter.textContent = ziel === ' ' ? (en ? 'Tap Space' : 'Leertaste tippen')
      : ziel ? (en ? 'Play ' + ziel.toUpperCase() : ziel.toUpperCase() + ' spielen')
      : (frage ? (en ? 'Skip' : 'Überspringen')
        : nr === ende ? (en ? 'Choose first record' : 'Erste Platte wählen')
        : en ? 'Continue' : 'Weiter') + '  ↵ Enter'
    pult.querySelectorAll('.tc-folge i').forEach((el, i) => el.toggleAttribute('data-an', i <= nr))
    for (const el of pult.querySelectorAll('[data-heim], [data-fingername]')) {
      if (el.dataset.fingername === '4 5') el.textContent = ziel === ' '
        ? (en ? 'Either thumb' : 'Ein Daumen') : (en ? 'Both thumbs' : 'Beide Daumen')
      const ids = el.dataset.fingername ?? el.dataset.finger
      el.toggleAttribute('data-an', !frage && !frei861() && schritt.aktiv.some(n => ids.includes(n)))
    }
    if (fokus894) finde('.tc-roll').scrollLeft = 0
    if (fokus894 && pult.open) {
      titel.focus({ preventScroll: true })
      pult.scrollTop = 0
    }
  }

  return new Promise((resolve, reject) => {
    function pause894() {
      if (fertig) return
      ++versuch
      if (nr < start861 || nr >= ende) return
      const ohneHilfe = frei861()
      sicher861 = false
      if (ohneHilfe) zeige(false)
    }
    function verdeckt894() { if (document.hidden) pause894() }
    function aufraeumen() {
      fertig = true
      window.removeEventListener('keydown', druck, true)
      window.removeEventListener('blur', pause894)
      document.removeEventListener?.('visibilitychange', verdeckt894)
      signal?.removeEventListener('abort', abbrechen)
      if (pult.open) pult.close()
      pult.remove()
      stil.remove()
      if (bisher?.isConnected) bisher.focus?.({ preventScroll: true })
    }
    function schluss(antwort) {
      if (fertig) return
      aufraeumen()
      resolve(antwort)
    }
    function abbrechen() { schluss({ zurueck: true }) }
    function zurueck() {
      if (frage) frage = false
      else if (!nr) return abbrechen()
      else {
        nr = nr === ende ? start861 : nr - 1
        sicher861 = nr <= start861
      }
      zeige()
    }
    function vor() {
      if (frage || nr === ende) return schluss({ uebersprungen: frage })
      if (plan[nr].ziel) return
      nr++
      zeige()
    }
    function hoeren(ziel, getippt = false) {
      if (!getippt) sicher861 = false
      if (ziel === ' ') {
        // Ein spätes J darf den nächsten Versuch nicht als stumm melden.
        ++versuch
        // Der Daumenkontakt ist optional. Er blockiert weder das zweite F
        // noch die Lautstärkewarnung der beiden Stereokontakte.
        try { Promise.resolve(aufgriff?.(ziel)).catch(() => {}) } catch {}
        nr++; zeige(); return
      }
      const id = ++versuch
      function rueckmeldung(ok) {
        if (fertig || id !== versuch) return
        const anders894 = stumm !== (ok === false)
        stumm = ok === false
        if (!frage && anders894 && (nr === start861 || plan[nr].ziel === 'j')) zeige(false)
        else if (!frage && nr >= 4) tonhinweis175()
      }
      // AudioContext darf die Aktivierung dieses echten Tastendrucks nutzen.
      try { Promise.resolve(aufgriff?.(ziel) ?? false).then(rueckmeldung, () => rueckmeldung(false)) }
      catch { stumm = true }
      if (!fertig) { nr++; zeige() }
    }
    function druck(e) {
      if (fertig) return
      e.stopImmediatePropagation()
      if (e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
      if (e.key === 'F2') {
        e.preventDefault()
        if (!e.repeat) umschalten()
        return
      }
      if (e.key === 'Shift' || e.key === 'CapsLock' || /^F\d+$/.test(e.key)) return
      e.preventDefault()
      if (e.repeat) return
      if (e.key === 'Escape') return frage ? zurueck() : abbrechen()
      if (e.key === 'Enter' || e.key === ' ') {
        const fokus = document.activeElement
        if (pult.contains(fokus) && fokus.tagName === 'BUTTON') return fokus.click()
        if (e.key === 'Enter') return !frage && plan[nr].ziel ? korrigiere861() : vor()
      }
      const ziel = plan[nr].ziel
      if (frage || !ziel) return
      if (e.key.toLowerCase() === ziel) {
        if (e.shiftKey && (ziel === 'f' || ziel === 'j')) {
          los1559 = nr + 1
          sicher861 = false
        }
        return hoeren(ziel, true)
      }
      korrigiere861()
    }
    function korrigiere861() {
      const frei = frei861()
      sicher861 = false
      korrektur = nr
      if (frei) zeige()
      else tonhinweis175()
    }
    try {
      skip.onclick = () => { frage = true; zeige() }
      vorher.onclick = zurueck
      spracheKnopf.onclick = umschalten
      weiter.onclick = () => {
        if (frage || !plan[nr].ziel) return vor()
        hoeren(plan[nr].ziel)
      }
      // Die Tasten sind eine zusätzliche Zeigerfläche für die gleiche Aktion.
      finde('.tc-feld').onclick = e => {
        const ziel = plan[nr].ziel
        const code = e.target.closest('[data-code]')?.dataset.code
        if (frage || !ziel || !code) return
        if (code === (ziel === ' ' ? 'Space' : 'Key' + ziel.toUpperCase())) hoeren(ziel)
        else korrigiere861()
      }
      pult.oncancel = e => { e.preventDefault(); frage ? zurueck() : abbrechen() }
      zeige()
      document.head.append(stil)
      document.body.append(pult)
      window.addEventListener('keydown', druck, true)
      window.addEventListener('blur', pause894)
      document.addEventListener?.('visibilitychange', verdeckt894)
      signal?.addEventListener('abort', abbrechen, { once: true })
      pult.showModal()
      titel.focus({ preventScroll: true })
    } catch (fehler) {
      aufraeumen()
      reject(fehler)
    }
  })
}
