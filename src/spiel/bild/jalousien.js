import {suchstand213} from "../../einstellungen.js"
/**
 * Fahrende Jalousien (Sunrise). Eine kleine Karte sagt je Bildpunkt, welches Fenster ihn beleuchtet (Rot) und wie weit es dafür offen sein muss (Grün). Das Lichtbuch gibt je Bild an, wie weit jedes Fenster offen ist (aus.rollo).
 * raum.json: jalousien { karte, fenster, zeichen }. zeichen: 1 leuchtet, wo es offen ist, -1 nur, wo es noch zu ist. Räume ohne diesen Eintrag kosten nichts.
 */
import { NearestFilter, NoColorSpace, Texture, RGFormat, UnsignedByteType } from 'three'

/** Holt die Karte, während der Raum im Hintergrund lädt. Als Textur des Raums geht sie mit den anderen auf die Grafikkarte und mit ihm auch wieder weg. Fehlt sie, bleibt der Raum spielbar, das Licht blendet dann nur über. */
export async function ladeJalousien(d, ordner, hol = globalThis.fetch, bild = globalThis.createImageBitmap) {
  const J = d.raum.jalousien; if (!J?.karte) return
  try {
    const a = await hol(ordner + J.karte); if (!a.ok) throw Error(a.status); const t = new Texture(await bild(await a.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))
    if (d.id === 'sunrise' && J.karte === 'rollo.png' && t.image.width === 1920 && t.image.height === 1200) {
      const wahl203 = new URLSearchParams(suchstand213 ?? '').getAll('rollo203')
      if (wahl203.length === 1 && wahl203[0] === '1') { t.format = RGFormat; t.type = UnsignedByteType }
    }
    t.flipY = t.generateMipmaps = false; t.minFilter = t.magFilter = NearestFilter; t.colorSpace = NoColorSpace; t.needsUpdate = true; d.texturen.rollo = t
  } catch (e) { console.warn('Jalousien fehlen', e.message) }
}
/** Gleich nach dem Umschalten der Platte, ohne zu warten: Der Raumwechsel geschieht zwischen zwei Bildern. Übersetzt wird nebenher, gebraucht wird es erst, wenn sie fahren. */
export function haengeJalousien(d, plate, renderer) {
  const map = d.texturen.rollo; if (!map) return
  try { plate.setVeil({ map, panels: d.raum.jalousien.fenster.length, signs: d.raum.jalousien.zeichen }) } catch (e) { return console.warn('Jalousien fahren nicht', e.message) }
  plate.warmVeil(renderer).catch(e => console.warn('Jalousien nicht übersetzt', e.message))
}
/** Je Bild: wie weit jedes Fenster offen ist, 0 bis 1. */
export function stelleJalousien(offen, plate) { if (offen) for (let i = 0; i < plate.veilOpen.length; i++) plate.veilOpen[i] = offen[i] ?? 0 }
