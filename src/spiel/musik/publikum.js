import { stimmen } from './publikumsstimmen.js'
import { entpacke } from './tonladen.js'

// Erst der Schritt. Jede Aufnahme kann einzeln ausfallen. Die anderen
// Plätze werden trotzdem bereit, kein Nachladen auf die erste Taste.
export async function bereitePublikum(ctx, klang, vorrat) {
  if (!ctx.decodeAudioData || !ctx.createStereoPanner) return
  for (const [name, text] of Object.entries(stimmen)) {
    try {
      const roh = atob(text), bytes = new Uint8Array(roh.length)
      for (let i = 0; i < roh.length; i++) bytes[i] = roh.charCodeAt(i)
      const ton = await entpacke(ctx, klang.ladeplan, name, bytes.buffer)
      if (ton?.duration > 0) vorrat.set(name, { name, ton, start: 0, dauer: ton.duration })
    } catch { /* Ohne WebM bleibt die bisherige Besetzung. */ }
  }
}

// dB vor dem Mengenregler, inklusive Abstand. Die beiden Stimmen liegen
// in den Vorlagen fast 8 dB über den Händen. Der Schritt hat eine kurze,
// hohe Spitze. Die Jacke dahinter darf leise bleiben.
export const SCHRITT = { name: 'barn_platz_barn', art: 'schritt', db: -12, pan: -.29, tiefe: .14, verzug: .17 }
const KLEIN = { name: 'gruppe_klein_nah', art: 'raunen', db: -14, pan: .36, tiefe: .28, verzug: .25 }
const WARM = { name: 'gruppe_mittel_warm', art: 'lachen', db: -12, pan: -.48, tiefe: .42, verzug: .19 }
const HAENDE = { name: 'publikum_club_voll', art: 'applaus', db: -8, pan: .16, tiefe: .63, verzug: .38 }

export function antwort(raum, name, wort) {
  if (raum === 'kisskat') {
    if (name === 'bass_weg' || name === 'raunen') return KLEIN
    // „Wem ist warm?“ Nur bei dieser Frage tritt das Lachen etwas vor.
    if (name === 'rufe' && /^warm\??$/i.test(wort)) return { ...WARM, db: WARM.db + 1.5 }
    if (name === 'rufe' || name === 'lachen') return WARM
    // Nur eine ausdrückliche Einladung. „Clap“ und die Taktspiele
    // behalten ihre einzelnen Hände auf der Zwei und der Vier.
    if (name === 'klatschen' && /^(applaus|applause)\b/i.test(wort)) return HAENDE
  }
  if (name === 'lachen' && (raum === 'elise-yard' || raum === 'waterbridge')) return WARM
  if (name === 'raunen' && (raum === 'kstreet' || raum === 'sunrise')) return KLEIN
}
