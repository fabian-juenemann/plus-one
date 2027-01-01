/** Welche Sprache gilt, siehe startwahl.js. */
import de from './de.js'
import en from './en.js'
import { gewaehlt } from '../startwahl.js'
import { LAYOUT } from '../layouts/aktiv.js'

export const SPRACHEN = { de, en }
export const SPRACHE = gewaehlt('sprache', SPRACHEN)
/** Ein Satz mit seinen Einsätzen. Fehlt er in einer Sprache, steht der deutsche da, lieber das als eine leere Tafel. @param {string} name @param {Record<string, string|number>} [werte] */
export const satz = (name, werte = {}, sprache = SPRACHE) => (sprache.saetze[name] ?? de.saetze[name] ?? name).replace(/\{(\w+)\}/g, (roh, n) => werte[n] ?? { f: LAYOUT.fuehlbar[0].toUpperCase(), j: LAYOUT.fuehlbar[1].toUpperCase() }[n] ?? roh)
/** Aus texte/kstreet.txt wird im Englischen texte/en/kstreet.txt. Alles andere bleibt. */
export const textPfad = (p, sprache = SPRACHE) => p.startsWith('texte/') ? sprache.ordner + p.slice(6) : p
