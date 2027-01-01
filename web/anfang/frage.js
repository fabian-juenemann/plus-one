/** Hier fragt dieselbe Lichtwahl wie im Spiel. Die Vorgabe „voll“
 * ist keine bereits getroffene Wahl. Die Reihenfolge kommt vom Schild. */
import { Lichtwahl, liesLichtwahl } from '../kern/lichtwahl.js'
import { Warnschild } from '../bild/warnschild.js'

export const ersatz = liesLichtwahl(`mehr: Starkes Blitzlicht und schnelle Farbwechsel können Anfälle auslösen, auch bei Menschen, die noch nie einen hatten.
notfall: Wird dir schwindlig, siehst du komisch oder zuckt etwas: Schau weg, hör sofort auf und geh zum Arzt.
frage: Welches Licht? Tipp das Wort.
hinweis: Sanftes Licht ist nur ruhiger. Ein Schutz bei Epilepsie ist es nicht.
jetzt sanft: Sanftes Licht. Ruhiger, aber kein Schutz bei Epilepsie.
taste: Pfeil rechts schaltet zwischen vollem und sanftem Licht um.`)

export function frage(texte, eltern, fertig, zurueck, gewaehlt = false, escText = 'Esc zurück', bisherSanft = false, englisch = false) {
  const tafel = new Warnschild(eltern)
  const einstellungen = {}, z = {}
  let marke = gewaehlt && bisherSanft === true ? 0 : 1
  const hinweis = englisch ? "Enter confirms the highlighted choice. F9 selects soft lighting." : "Eingabe bestätigt die markierte Wahl. F9 wählt sanftes Licht."
  texte = { ...texte, frage: texte.frage + " " + hinweis }
  const waehle = wort => {
    wahl.wort = null; wahl.pos = 0
    for (const k of wort) if (wahl.offen) wahl.tippe(k)
  }
  const zeige = o => {
    tafel.zeige(o)
    if (!o) return
    tafel.teile.forEach(([an], i) => {
      const w = an.parentElement, wort = o.worte[i].wort
      w.style.cursor = 'pointer'; w.style.padding = '0 .18em .1em'
      w.style.outline = i === marke ? '3px solid #ffda32' : ''
      w.setAttribute('role', 'button'); w.setAttribute('aria-label', wort); w.setAttribute('aria-pressed', String(i === marke))
      w.onclick = () => waehle(wort)
    })
  }
  const wahl = new Lichtwahl({ texte, einstellungen, zustand: () => z, zeige, melde() {}, speichere() {}, jetzt: () => performance.now() / 1000 })
  const zu = () => { tafel.feld.remove() }
  const weg = () => { zu(); zurueck() }
  wahl.beginne(() => { zu(); fertig(einstellungen.sanft) })
  const esc = document.createElement('button')
  esc.style.cssText = 'background:#000;color:#ffda32;font:600 max(26px,2.4vh) Arial,sans-serif;cursor:pointer;align-self:center;border:none;padding:.3em 1em'
  esc.textContent = escText
  esc.onclick = weg
  tafel.feld.append(esc)
  Object.assign(tafel.feld.style, {
    zIndex: '10', cursor: 'auto', overflowY: 'auto', justifyContent: 'safe center', alignItems: 'center',
    fontSize: 'max(26px,2.4vh)', lineHeight: '1.2', padding: '1vh 5vw'
  })
  for (const zeile of tafel.feld.children) {
    zeile.style.maxWidth = '49ch'
    zeile.style.textWrap = 'balance'
    if (zeile.textContent === texte.frage) zeile.style.marginTop = '2vh'
  }
  tafel.feld.children[1].style.fontSize = 'max(26px,3.5vh)'
  tafel.feld.children[1].style.marginBottom = '2vh'
  // Fokus auf der Warnung belassen. Erst eine bewusste Bestätigung speichert die Wahl.
  tafel.feld.setAttribute('aria-modal', 'true')
  tafel.feld.setAttribute('aria-label', texte.frage)
  tafel.feld.tabIndex = -1
  tafel.feld.focus({ preventScroll: true })
  const ziele = [...tafel.teile.map(([an]) => an.parentElement), esc]
  function markiere(i) {
    marke = i < 2 ? i : -1
    ziele.forEach((ziel, n) => { ziel.style.outline = n === i ? '3px solid #ffda32' : ''; if (n < 2) ziel.setAttribute('aria-pressed', String(n === i)) })
    ziele[i].focus()
  }
  // Der Vorraum fängt die Tastatur schon am Fenster ab. Auch Tab kommt
  // über diesen Weg, zusammen mit der Richtung für Umschalt+Tab.
  for (const ziel of ziele) ziel.tabIndex = -1
  return (k, rueck = false) => {
    if (k === 'Tab') {
      const i = ziele.indexOf(document.activeElement)
      const n = ziele.length
      return markiere(i < 0 ? (rueck ? n - 1 : 0) : (i + (rueck ? -1 : 1) + n) % n)
    }
    if (k === 'Escape') return weg()
    if (k === 'F9') return waehle(texte.sanft)
    if (k === 'PageDown' || k === 'PageUp') {
      tafel.feld.scrollTop += tafel.feld.clientHeight * (k === 'PageDown' ? .85 : -.85)
      return
    }
    if (k === 'Enter' && document.activeElement === esc) return weg()
    if (k.startsWith('Arrow')) {
      markiere(['ArrowLeft', 'ArrowUp'].includes(k) ? 0 : 1)
    } else if (k === 'Enter' && marke >= 0) waehle(marke ? texte.voll : texte.sanft)
    else if (k.length === 1) {
      if (marke >= 0 || ziele.includes(document.activeElement)) {
        marke = -1
        ziele.forEach((ziel, n) => { ziel.style.outline = ''; if (n < 2) ziel.setAttribute('aria-pressed', 'false') })
        tafel.feld.focus({ preventScroll: true })
      }
      wahl.tippe(k)
    }
  }
}
