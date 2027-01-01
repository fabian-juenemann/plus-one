import { SPRACHE } from './aktiv.js'
import { befehlswort } from './befehlswort.js'

export const befehl = (wort, sprache = SPRACHE.id) => befehlswort(wort, sprache)

// Die bisherige Eingabe bleibt gültig. Ab dem ersten eindeutigen Zeichen
// steht genau die getippte Fassung auf der Tafel, ohne doppelte Einträge.
export function angefangenerBefehl(wort, anfang, sprache = SPRACHE.id) {
  const neu = befehl(wort, sprache)
  return neu.startsWith(anfang) ? neu : wort.startsWith(anfang) ? wort : null
}
