/** Genau ein offener Decode pro AudioContext. Dahinter stehen
 * gepackte Spuren. Die Wiedergabe läuft weiter auf ihrer eigenen Uhr.
 */
import { VORNE } from '../ladeplan.js'
const ende = new WeakMap()

// Ein Kontext, ein angemeldeter Auftrag. Die erste wartende Platte
// bekommt Vorrang, bei dauerhaftem Andrang wechseln sich die Klassen ab.
function anstellen3443(ctx, plan, name, bytes, gilt, start) {
  const mix = typeof name === 'string' && Number.isSafeInteger(bytes) && bytes > 0 &&
    bytes <= 16777216 && /^[a-zA-Z0-9_-]{1,120}\/mix$/.test(name) &&
    !/^mode-two(?:_t1300)?\//i.test(name)
  let q = ende.get(ctx)
  if (!q) {
    q = { mix: [], sonst: [], kopf: null }
    ende.set(ctx, q)
    queueMicrotask(() => abarbeiten3443(ctx, q))
  }
  return new Promise((ja, nein) => {
    const job = { plan, mix, gilt, start, ja, nein }
    ;(mix ? q.mix : q.sonst).push(job)
    if (mix) hilf3443(q)
  })
}

function hilf3443(q) {
  const k = q.kopf
  if (!k || k.mix || k.begonnen || !k.fn || !q.mix.some(m => m.plan === k.plan)) return
  // Die Arbeit bleibt am bisherigen Platz. Nur die bereits existierende
  // Anmeldung darf über die Reserve anlaufen, solange die Platte noch gilt.
  k.plan.vorgaenger3443?.(k.fn, () => q.kopf === k && !k.begonnen &&
    q.mix.some(m => {
      if (m.plan !== k.plan) return false
      try { return !!m.gilt() } catch { return false }
    }))
}

async function abarbeiten3443(ctx, q) {
  let zuletztMix = false
  while (q.mix.length || q.sonst.length) {
    const mix = q.mix.length && (!zuletztMix || !q.sonst.length)
    const k = q.kopf = (mix ? q.mix : q.sonst).shift()
    zuletztMix = k.mix
    try { k.ja(await k.start(k, q)) }
    catch (e) { k.nein(e) }
    finally { q.kopf = null }
  }
  ende.delete(ctx)
}

export function entpacke(ctx, plan, name, daten, gilt = () => true) {
  if (!plan) return dekodiere175(ctx, daten, gilt)
  const bytes = daten.byteLength
  return anstellen3443(ctx, plan, name, bytes, gilt, async (k, q) => {
    k.fn = () => {
      k.begonnen = true
      if (!gilt()) throw new DOMException('Schon weiter', 'AbortError')
      return dekodiere175(ctx, daten, gilt)
    }
    const p = plan.schritt('Decoder/' + name, k.fn, { rang: VORNE, kosten: .15, bytes })
    hilf3443(q)
    const ton = await p
    plan.notiere('PCM/' + name, ton.length * ton.numberOfChannels * 4)
    return ton
  })
}

/** Der Raumleser der Engine holt selbst den Direktschall und die
 * Antworten. Sein Decoder nimmt an derselben Reihenfolge teil.
 * createBuffer und alle anderen Web-Audio-Methoden behalten ihr this.
 */
export function raumDecoder(ctx, plan, name, gilt1459) {
  
  let nr = 0
  return new Proxy(ctx, {
    get(ziel, k) {
      if (k === 'decodeAudioData') return (daten, ja, nein) => {
        const p = entpacke(ctx, plan, name + '/' + ++nr, daten, gilt1459)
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
