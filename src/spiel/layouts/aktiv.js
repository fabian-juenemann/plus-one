/** Welche Tastatur gilt, siehe startwahl.js. Layout und Sprache sind zwei Einstellungen: Englisch auf der deutschen Tastatur geht. */
import de from './de.js'
import us from './us.js'
import { gewaehlt } from '../startwahl.js'

export const LAYOUTS = { de, us }
export const LAYOUT = gewaehlt('layout', LAYOUTS)
/** Lernstand und Takt-Können gehören zum Layout: Das z sitzt auf der einen Tastatur woanders als auf der anderen. Deutsch behält die alten Dateien, dort geht nichts verloren. */
export const standName = (name, id = LAYOUT.id) => id === 'de' ? name : `${name}-${id}`
