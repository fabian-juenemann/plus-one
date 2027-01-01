/**
 * Die Bilder zur Tastatur am Pult, einmal gezeichnet: drei beschriebene Klebestreifen und die Zeichen für die leuchtenden Tasten.
 * Rot = Tinte, Grün = Papier, Blau = der fühlbare Strich von F und J. Die Farben und das Licht macht der Shader im Pult.
 */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { KURZ, KURZ_EN } from './finger.js'
import { LAYOUT } from '../layouts/aktiv.js'

export const BLATT = { breite: 1024, hoehe: 640, streifen: 106, zelle: 64, spalten: 16, oben: 212 }
/** Zeichen je Feld. Feld 0 bleibt leer (Leertaste), Feld 1 ist der Pfeil für Umschalt. */
export const ZEICHEN = ['', '⇧', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß0123456789.,;:-_!?"§$%&/()=+*#\'<>@`~^[]{}\\|']
const FELD = new Map(ZEICHEN.map((z, i) => [z, i]))
export const feld = z => FELD.get(z) ?? 0

/** Drei Stücke Klebeband: linke Hand, Daumen, rechte Hand. von und bis sind Finger, x0 und y0 die Lage im Blatt. */
export const STREIFEN = [{ von: 0, bis: 3, x: 0, y: 0, w: 512 }, { von: 4, bis: 5, x: 0, y: 106, w: 280 }, { von: 6, bis: 9, x: 512, y: 0, w: 512 }]

// Kleine Eigenheiten der Handschrift, fest gewürfelt: Drehung, Höhe, Größe
const HAND = [[-.035, 1, 1], [.03, -1, .98], [-.015, 0, 1.02], [.02, 1, 1], [0, 0, 1], [0, 0, 1], [-.03, 0, 1.01], [.025, -1, 1], [-.02, 1, 1], [.03, 3, .74]] // das Ö kleiner und tiefer, damit seine Punkte auf dem Papier Luft nach oben haben

// Die Unterlänge von „pinky“ und „zeige“ darf nicht in die Abrisskante ragen.
// Die Striche über den Zeigefingern enden bei 72, die Papierkante beginnt bei 103.
function fingername(x, name, breite, oben) {
  x.font = '600 35px Tafel, sans-serif'
  const mass = x.measureText(name), auf = mass.actualBoundingBoxAscent ?? 26, ab = mass.actualBoundingBoxDescent ?? 7
  const skala = Math.min(1, (101 - oben) / (auf + ab), breite / mass.width)
  x.font = `600 ${35 * skala}px Tafel, sans-serif`
  x.fillText(name, 0, Math.max(oben + skala * auf, Math.min(95, 101 - skala * ab)), breite)
}

function streifen(x, s, spalten, heim, namen) {
  const h = BLATT.streifen, n = s.bis - s.von + 1; x.save(); x.beginPath(); x.rect(s.x, s.y, s.w, h); x.clip(); x.translate(s.x, s.y); x.globalCompositeOperation = 'lighter'
  // Papier mit gerissenen Enden
  const zack = (i, k) => 3 + 4 * Math.abs(Math.sin(i * 2.3 + k * 5.1 + s.von)) + 2 * Math.abs(Math.sin(i * 7.7 + k))
  x.fillStyle = '#0f0'; x.beginPath(); x.moveTo(zack(0, 1), 2); x.lineTo(s.w - zack(0, 2), 3)
  for (let i = 1; i < 12; i++) x.lineTo(s.w - zack(i, 2), 3 + i / 12 * (h - 6)); x.lineTo(s.w - zack(12, 2), h - 3); x.lineTo(zack(12, 1), h - 2); for (let i = 11; i > 0; i--) x.lineTo(zack(i, 1), 2 + i / 12 * (h - 5)); x.fill()
  x.fillStyle = '#f00'; x.strokeStyle = '#f00'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = x.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const f = s.von + i, m = spalten[f]
    if (s.von === 4) continue
    // Beim US-Semikolon braucht der untere Haken Platz, beim Ö die beiden von Hand gesetzten Punkte.
    const taste = heim[f].toUpperCase(), z = taste === 'Ö' ? 'O' : taste, [dreh, hoch, gross] = HAND[f]
    x.save(); x.translate(m, z === ';' ? 49 : 62 + hoch); x.rotate(dreh); x.font = `640 ${z === ';' ? 79 : 79 * gross}px Tafel, sans-serif`
    x.fillText(z, 0, 0); x.lineWidth = 1.6; x.strokeText(z, 0, 0)
    if (taste === 'Ö') for (const [a, b] of [[-11, -49], [15, -49.5]]) { x.beginPath(); x.arc(a, b, 5.6, 0, 7); x.fill() }
    x.restore()
    const steg = f === 3 || f === 6
    if (steg) { x.fillStyle = '#00f'; x.beginPath(); x.roundRect(m - 14, 66, 28, 6, 3); x.fill(); x.fillStyle = '#f00' }
    const links = i ? (m - spalten[f - 1]) / 2 - 4 : m - 12, rechts = i < n - 1 ? (spalten[f + 1] - m) / 2 - 4 : s.w - m - 12
    x.save(); x.translate(m, 0); fingername(x, namen[f], 2 * Math.min(links, rechts), steg ? 74 : 68); x.restore()
  }
  if (s.von === 4) { // Daumen: ein Wort über beide Bahnen, darunter die lange Leertaste
    const m = (spalten[4] + spalten[5]) / 2; x.save(); x.translate(m, 52); x.rotate(-.012); x.font = '640 44px Tafel, sans-serif'; x.fillText(namen[4], 0, 0); x.lineWidth = 1; x.strokeText(namen[4], 0, 0); x.restore()
    x.lineWidth = 4.5; x.beginPath(); x.moveTo(m - 84, 70); x.lineTo(m - 83, 82); x.lineTo(m + 82, 81); x.lineTo(m + 83, 69); x.stroke()
  }
  x.restore()
}

/** @param {number[][]} spalten je Streifen die Lage der Fader im Blatt, damit jeder Buchstabe genau unter seinem Fader steht */
export function tastenbild(spalten, sprache = 'de', layout = LAYOUT) {
  const B = BLATT, c = new OffscreenCanvas(B.breite, B.hoehe), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, B.breite, B.hoehe)
  STREIFEN.forEach((s, i) => streifen(x, s, spalten[i], layout.heim, sprache === 'en' ? KURZ_EN : KURZ))
  x.fillStyle = x.strokeStyle = '#f00'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'
  ZEICHEN.forEach((z, i) => {
    const m = (i % B.spalten + .5) * B.zelle, o = B.oben + Math.floor(i / B.spalten) * B.zelle; if (!z) return
    if (z === '⇧') { x.lineWidth = 6; x.beginPath(); for (const [a, b] of [[0, 10], [21, 33], [10, 33], [10, 52], [-10, 52], [-10, 33], [-21, 33]]) x.lineTo(m + a, o + b); x.closePath(); x.stroke(); return }
    const punkte = /[ÄÖÜ]/.test(z), g = punkte ? 49 : 60 // mit Punkten kleiner, sonst liegen sie auf dem Rand der Kappe
    x.font = `680 ${g}px Tafel, sans-serif`; const w = x.measureText(z).width; if (w > 52) x.font = `680 ${g * 52 / w}px Tafel, sans-serif`
    x.fillText(z, m, o + (punkte ? 52 : /[;,_]/.test(z) ? 48 : 53))
  })
  const t = new CanvasTexture(c); t.flipY = false; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; return t
}
