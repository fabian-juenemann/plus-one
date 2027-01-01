/** Eine freiwillige letzte Geste in der Pause. Esc bleibt der schnelle Rückweg. */
export function setende({ sprache, pause, menge, eingabe, darf, sichern, zurueck }) {
  const de = sprache !== 'en'
  let feld, timer, art, aktiv = false, vorbei = false
  function weg() {
    feld?.remove()
    feld = null
    window.removeEventListener('keydown', taste, true)
  }
  async function wahl(wert) {
    if (aktiv || vorbei || !darf()) return
    aktiv = true
    art = wert
    weg()
    sichern(wert)
    await pause(false)
    if (vorbei || !aktiv) return
    eingabe.umleitung = () => {}
    menge.abschied(wert)
    timer = setTimeout(async () => {
      if (vorbei || !aktiv) return
      aktiv = false
      await zurueck()
    }, 3550)
  }
  function taste(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || !['F6', 'F7'].includes(e.key)) return
    if (!darf()) return
    e.preventDefault()
    e.stopImmediatePropagation()
    wahl(e.key === 'F6' ? 'leise' : 'hoch')
  }
  function zeigen(an) {
    weg()
    if (an && aktiv) {
      clearTimeout(timer)
      aktiv = false
    }
    if (!an || vorbei || !darf() || art) return
    feld = document.createElement('section')
    feld.className = 'letzter-griff'
    const titel = document.createElement('strong')
    titel.textContent = de ? 'Set beenden' : 'Close set'
    feld.append(titel)
    for (const [label, wert] of [[de ? 'F6   Sanft ausklingen' : 'F6   Ease out', 'leise'],
                                 [de ? 'F7   Noch einmal hoch' : 'F7   One last lift', 'hoch']]) {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = label
      b.addEventListener('click', () => wahl(wert))
      feld.append(b)
    }
    window.addEventListener('keydown', taste, true)
    document.body.append(feld)
  }
  return {
    pause: zeigen,
    get aktiv() { return aktiv },
    get art() { return art },
    ende() { vorbei = true; weg(); clearTimeout(timer) }
  }
}
