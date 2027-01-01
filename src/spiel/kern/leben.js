import {suchstand213} from "../../einstellungen.js"
/** Gemeinsamer Vergleich für Bild und Ton, einmal beim Laden. */
export const HEUTE = new URLSearchParams(suchstand213 ?? '').get('leben') === 'alt'
const BELASSEN = new Set(['kisskat', 'housegarden', 'elise-yard', 'waterbridge'])
export const lebt = id => !HEUTE && !BELASSEN.has(id)

