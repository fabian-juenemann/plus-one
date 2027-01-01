// Die Antwort des Browsers kann erst nach Pause, Esc oder Neustart kommen.
export function bildschirmwache(signal, dienst) {
  let anfrage, sperre
  const frei = w => w?.release().catch(() => {})
  function pause() {
    anfrage = null
    frei(sperre)
    sperre = null
  }
  signal.addEventListener('abort', pause, { once: true })
  async function wach() {
    if (!dienst || signal.aborted || anfrage || sperre && !sperre.released) return
    const nr = anfrage = {}
    try {
      const w = await dienst.request('screen')
      if (anfrage === nr) sperre = w
      else frei(w)
    } catch {
      // Im Hintergrund und ohne Erlaubnis läuft das Spiel auch ohne Sperre.
    } finally { if (anfrage === nr) anfrage = null }
  }
  return { wach, pause }
}
