/**
 * Sprache und Tastaturlayout stehen fest, bevor irgendein Baustein rechnet. Darum wird die gespeicherte Einstellung hier einmal vorab gelesen, spiel.js liest dieselbe Datei später noch einmal ganz.
 * Reihenfolge: Adresse (?layout=us, ?sprache=en), Umgebungsvariable (für Tests), gespeicherte Einstellung, sonst Deutsch. Ein Wechsel lädt die Seite neu.
 */
import { liesEinstellungen, ohneStand } from './kern/gaesteliste.js'
const imSpiel = typeof location !== 'undefined' && typeof document !== 'undefined', adresse = imSpiel ? new URLSearchParams(location.search) : null
const stand = imSpiel ? globalThis.eintritt?.werte ?? (ohneStand ? null : await liesEinstellungen().catch(() => null)) : null

/** Der erste Wunsch, den es wirklich gibt. @returns {string} im Zweifel 'de' */
export const nimm = (liste, ...wahl) => wahl.find(w => typeof w === 'string' && Object.hasOwn(liste, w)) ?? 'de'
/** @param {'layout'|'sprache'} name */
export const gewaehlt = (name, liste) => liste[nimm(liste, adresse?.get(name), globalThis.process?.env?.[name.toUpperCase()], stand?.[name])]
