/** Genau ein offener Decode pro AudioContext. Dahinter stehen
 * gepackte Spuren. Die Wiedergabe läuft weiter auf ihrer eigenen Uhr.
 */
import { VORNE } from '../ladeplan.js'
const ende = new WeakMap()

export function entpacke(ctx, plan, name, daten, gilt = () => true) {
  if (!plan) return dekodiere175(ctx, daten, gilt)
  const bytes = daten.byteLength
  const p = (ende.get(ctx) ?? Promise.resolve()).then(async () => {
    const ton = await plan.schritt('Decoder/' + name, () => {
      if (!gilt()) throw new DOMException('Schon weiter', 'AbortError')
      return dekodiere175(ctx, daten, gilt)
    }, { rang: VORNE, kosten: .15, bytes })
    plan.notiere('PCM/' + name, ton.length * ton.numberOfChannels * 4)
    return ton
  })
  // Die Warteschlange darf kein AudioBuffer halten, auch nach Fehlern.
  ende.set(ctx, p.then(() => {}, () => {}))
  return p
}

/** Der Raumleser der Engine holt selbst den Direktschall und die
 * Antworten. Sein Decoder nimmt an derselben Reihenfolge teil.
 * createBuffer und alle anderen Web-Audio-Methoden behalten ihr this.
 */
export function raumDecoder(ctx, plan, name) {
  
  let nr = 0
  return new Proxy(ctx, {
    get(ziel, k) {
      if (k === 'decodeAudioData') return (daten, ja, nein) => {
        const p = entpacke(ctx, plan, name + '/' + ++nr, daten)
        if (ja || nein) p.then(ja, nein)
        return p
      }
      const wert = Reflect.get(ziel, k, ziel)
      return typeof wert === 'function' ? wert.bind(ziel) : wert
    }
  })
}

/** Das Promise liegt schon beim ersten Zugriff im Vorrat. Bei
 * Fehlern darf eine spätere Anfrage dieselbe Datei erneut versuchen. */
export function einmal(vorrat, name, hole) {
  let p = vorrat.get(name)
  if (!p) {
    p = Promise.resolve().then(hole)
    vorrat.set(name, p)
    p.catch(() => { if (vorrat.get(name) === p) vorrat.delete(name) })
  }
  return p
}

async function dekodiere175(ctx, daten, gilt) {
  const b = new DataView(daten)
  if (b.byteLength < 2 || b.getUint16(0) !== 0x1f8b) return ctx.decodeAudioData(daten)
  const n = b.byteLength >= 18 ? b.getUint32(b.byteLength - 4, true) : 0
  if (n < 44 || n > 524288) throw Error('Unplausible Größe der Raumantwort')
  const roh = new Uint8Array(n)
  const leser = new Response(daten).body.pipeThrough(new DecompressionStream('gzip')).getReader()
  let pos = 0
  for (;;) {
    const { done, value } = await leser.read()
    if (done) break
    if (pos + value.length > n) {
      await leser.cancel()
      throw Error('Zu lange Raumantwort')
    }
    roh.set(value, pos)
    pos += value.length
  }
  const wav = new DataView(roh.buffer)
  if (pos !== n || wav.getUint32(0) !== 0x52494646 ||
      wav.getUint32(4, true) !== n - 8 || wav.getUint32(8) !== 0x57415645) {
    throw Error('Ungültige Raumantwort')
  }
  if (!gilt()) throw new DOMException('Schon weiter', 'AbortError')
  return ctx.decodeAudioData(roh.buffer)
}
