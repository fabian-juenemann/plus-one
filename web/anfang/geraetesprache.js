import { STANDARD_SPRACHE, normalisiereSprache, SPEICHER_SCHLUESSEL, speichereSprache } from './sprache.js'

function browser(speicher) {
  try {
    const roh = speicher?.getItem(SPEICHER_SCHLUESSEL)
    if (typeof roh === 'string' && /^(de|en)([-_]|$)/i.test(roh.trim())) return normalisiereSprache(roh)
  } catch {}
  return null
}

// Die F2-Wahl ist geräteweit. Ein schon gewähltes DE hat denselben
// Vorrang wie ein EN. Eine ererbte Voreinstellung wird im Browser nie
// als ausdrückliche Wahl gespeichert.
export function geraetesprache(a, speicher) {
  if (speicher === undefined) try { speicher = globalThis.localStorage } catch {}
  const lokal = browser(speicher)
  let wunsch, geraet, folge
  function senden(sprache) {
    if (!geraet) return
    folge = Math.max(Date.now(), folge + 1)
    const p = a.hole('/menuesprache', { method: 'POST', keepalive: true,
      body: JSON.stringify({ v: 1, folge, sprache }) }).catch(() => {})
    a.schreiben = Promise.all([a.schreiben, p]).then(() => {})
  }
  const bereit = a.frage('/menuesprache').then(d => {
    if (d?.v !== 1 || !Number.isSafeInteger(d.folge) || d.folge < 0 ||
        ![null, 'de', 'en'].includes(d.sprache)) return
    geraet = d
    folge = d.folge
    if (wunsch) senden(wunsch)
    else if (lokal && !d.sprache) senden(lokal)
  }).catch(() => {})
  return {
    bereit,
    get sprache() { return wunsch ?? lokal ?? geraet?.sprache ?? STANDARD_SPRACHE },
    waehle(wert) {
      wunsch = speichereSprache(wert, speicher ?? null)
      senden(wunsch)
      return wunsch
    }
  }
}
