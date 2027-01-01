// Ein dynamischer Import kann selbst nach Esc noch das Spielmodul auswerten.
// Pro Belegung genügt ein Import. Er hält weder Ton noch Gastkarte noch DOM.
export function spielpakete(importiere, ort = globalThis) {
  const offen = new Map()
  function loese(eintritt) {
    if (!eintritt || ort.eintritt !== eintritt) return
    if (offen.size) ort.eintritt = [...offen.values()].at(-1).marke
    else delete ort.eintritt
  }
  function hole({ werte, wer }, signal) {
    if (signal.aborted) return Promise.resolve()
    const { layout, sprache } = werte, form = layout + '/' + sprache
    let paket = offen.get(form)
    if (!paket) {
      const marke = { werte: { layout, sprache }, wer }
      paket = { marke, warten: new Set() }
      offen.set(form, paket)
      const fertig = (wie, wert) => {
        offen.delete(form)
        loese(marke)
        for (const w of paket.warten) w[wie](wert)
        paket.warten.clear()
      }
      importiere({ v: marke.werte }, marke).then(bau => fertig('resolve', bau), e => fertig('reject', e))
    }
    paket.marke.wer = wer
    ort.eintritt = paket.marke
    const wartet = Promise.withResolvers()
    paket.warten.add(wartet)
    const ab = () => {
      paket.warten.delete(wartet)
      if (!paket.warten.size) paket.marke.wer = null
      wartet.resolve()
    }
    signal.addEventListener('abort', ab, { once: true })
    return wartet.promise.finally(() => signal.removeEventListener('abort', ab))
  }
  return { hole, loese, setze(eintritt) { ort.eintritt = eintritt } }
}
