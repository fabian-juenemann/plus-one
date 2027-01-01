/** Ein Leser für das ganze Spiel. Der Worker bekommt nur Adressen
 * und den jeweils freien Puffer. Er darf dem Renderer nicht vorauseilen.
 * Die Funktion bleibt in sich geschlossen, auch im gebündelten Spiel.
 */
import { begrenze, deckele } from './bild/sonden.js'
import { schritt } from './ladeplan.js'

export function lesedienst(grenze, deckel) {
  const offen = new Map(), stueck = 1920 * 1024
  async function bereich(d) {
    const start = d.pos, end = start + stueck - 1
    const a = d.anfang ? new Response(d.anfang.body, { status: d.anfang.status, headers: d.anfang.headers }) : await fetch(d.url, {
      priority: 'low', signal: d.halt.signal, headers: { Range: 'bytes=' + start + '-' + end }
    })
    d.anfang = null
    if (!a.ok) throw Error(d.url + ': ' + a.status)
    const laenge = a.headers.get('content-length')
    if (a.status === 206) {
      const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(a.headers.get('content-range') ?? '')
      if (!m || +m[1] !== start || +m[2] < start || +m[2] > end || +m[2] >= +m[3] ||
        d.gesamt != null && d.gesamt !== +m[3] || laenge != null && +laenge !== +m[2] - start + 1) {
        throw Error(d.url + ': falscher Dateibereich')
      }
      d.gesamt = +m[3]
      d.bis = +m[2] + 1
    } else {
      // Die Prüfbühne liefert unter Umständen die ganze Datei.
      if (start !== 0) throw Error(d.url + ': Datei hat sich geändert')
      d.gesamt = d.bis = laenge != null ? +laenge : d.erwartet
      if (d.gesamt == null) {
        // Nur bei Fremdservern ohne Angabe der Größe.
        d.rest = new Uint8Array(await a.arrayBuffer())
        d.gesamt = d.bis = d.rest.byteLength
        if (!d.gesamt) throw Error(d.url + ': Datei leer')
        d.leser = { releaseLock() {} }
        return
      }
    }
    if (!Number.isSafeInteger(d.gesamt) || d.gesamt <= 0 || d.erwartet && d.erwartet !== d.gesamt) throw Error(d.url + ': Dateigröße stimmt nicht')
    d.leser = a.body.getReader()
  }
  async function fuelle(d, ziel) {
    if (d.pos + ziel.length > d.gesamt) throw Error(d.url + ': Datei zu kurz')
    for (let i = 0; i < ziel.length;) {
      if (!d.rest?.length) {
        if (d.pos === d.bis) { d.leser.releaseLock(); await bereich(d) }
        const { done, value } = await d.leser.read()
        if (done || value.length > d.bis - d.pos) throw Error(d.url + ': Bereich unvollständig')
        d.rest = value
      }
      const n = Math.min(d.rest.length, ziel.length - i)
      ziel.set(d.rest.subarray(0, n), i)
      d.rest = d.rest.subarray(n)
      d.pos += n
      i += n
    }
  }
  function zu(id) {
    const d = offen.get(id)
    if (!d) return
    offen.delete(id)
    if (d.pos !== d.gesamt) {
      d.halt.abort()
      d.leser?.cancel?.().catch(() => {})
    }
    d.leser?.releaseLock()
  }
  return async ({ art, id, url, erwartet, puffer, von = 0, bytes, alpha, anfang, eigeneFrist }) => {
    if (art === 'zu') { zu(id); return {} }
    if (art === 'teil' && !offen.has(id)) throw Error('Kein offener Datenstrom')
    const d = offen.get(id) ?? { url, erwartet, anfang, pos: 0, halt: new AbortController() }
    if (!d.leser) offen.set(id, d)
    // Diese Frist läuft ausschließlich beim Lesen. Während die
    // Bühne wartet oder der Tab ruht, gibt es keine laufende Uhr.
    const frist = eigeneFrist ? null : setTimeout(() => {
      d.halt.abort()
      d.leser?.cancel?.().catch(() => {})
    }, 30000)
    try {
      if (!d.leser) await bereich(d)
      if (art === 'auf') return { wert: d.gesamt }
      const n = bytes ?? d.gesamt
      if (!puffer && !von && !d.pos && d.rest?.length === n && d.rest.buffer.byteLength === n) {
        // Ohne Größenangabe lag die Datei bereits vollständig vor.
        puffer = d.rest.buffer
        d.pos = n
        d.rest = null
      } else {
        puffer ??= new ArrayBuffer(von + n)
        await fuelle(d, new Uint8Array(puffer, von, n))
      }
      if (d.pos === d.gesamt) zu(id)
      if (art === 'bild') {
        const bild = await createImageBitmap(new Blob([puffer]), { colorSpaceConversion: 'none', premultiplyAlpha: alpha })
        return { wert: bild, transfer: [bild], bytes: n }
      }
      if (art === 'json' || art === 'sonden') {
        const wert = JSON.parse(new TextDecoder().decode(puffer)), transfer = []
        if (art === 'sonden') {
          deckel(grenze(wert))
          for (const k in wert.gruppen) {
            const a = wert.gruppen[k] = Float64Array.from(wert.gruppen[k])
            transfer.push(a.buffer)
          }
        }
        return { wert, transfer, bytes: n }
      }
      return { wert: puffer, transfer: [puffer], bytes: n }
    } catch (e) { zu(id); throw e } finally { clearTimeout(frist) }
  }
}

function arbeit(dienst, grenze, deckel) {
  const lese = dienst(grenze, deckel)
  self.onmessage = async ({ data }) => {
    const { nr, frage } = data
    try {
      if (frage.art === 'plaetze') {
        const modul = await import(frage.modul)
        self.postMessage({ nr, wert: modul.verteile(frage) })
        return
      }
      const { wert, transfer, bytes } = await lese(frage)
      self.postMessage({ nr, wert, bytes }, transfer ?? [])
    } catch (e) { self.postMessage({ nr, fehler: e.message }) }
  }
}

/** Nur laufende Leseaufträge zählen. Die Zeit zwischen zwei Stapeln
 * gehört der Bühne. Im verdeckten Fenster ruhen beide Fristen. */
export function lesefrist(plan, ms, ende) {
  let rest = ms
  return async (lies, abbrechen) => {
    const halt = new AbortController(), { seite } = plan
    const signal = AbortSignal.any([plan.signal, ende, halt.signal])
    signal.throwIfAborted()
    let ab, wecker, einzeln = 30000
    const pause = () => {
      if (ab == null) return
      clearTimeout(wecker)
      const dauer = plan.uhr() - ab
      rest -= dauer; einzeln -= dauer; ab = null
    }
    const weiter = () => {
      if (seite?.hidden) return pause()
      if (ab != null) return
      ab = plan.uhr()
      wecker = setTimeout(() => halt.abort(Error('Lesefrist abgelaufen')), Math.min(einzeln, rest))
    }
    const aus = Promise.withResolvers()
    const endeLesen = () => { abbrechen?.(); aus.reject(signal.reason) }
    signal.addEventListener('abort', endeLesen, { once: true })
    seite?.addEventListener('visibilitychange', weiter)
    try {
      weiter()
      const daten = await Promise.race([lies(signal), aus.promise])
      // Nach einem langen Bild kann die Antwort vor dem fälligen Wecker kommen.
      pause()
      if (rest <= 0 || einzeln <= 0) halt.abort(Error('Lesefrist abgelaufen'))
      signal.throwIfAborted()
      return daten
    } finally {
      pause()
      signal.removeEventListener('abort', endeLesen)
      seite?.removeEventListener('visibilitychange', weiter)
    }
  }
}

class Leser {
  constructor(plan) {
    this.plan = plan
    this.nr = 0
    this.wartet = new Map()
    // Einige Seiten lösen Adressen über ein eigenes fetch auf.
    // Dort muss jeder erste Zugriff dieselbe Auflösung benutzen.
    this.umleitung = !Function.prototype.toString.call(fetch).includes('[native code]')
    if (typeof Worker === 'function') {
      const quelle = URL.createObjectURL(new Blob(['(', arbeit.toString(), ')(', lesedienst.toString(), ',', begrenze.toString(), ',', deckele.toString(), ')'], { type: 'text/javascript' }))
      try {
        this.dienst = new Worker(quelle, { type: 'module' })
        this.dienst.onmessage = ({ data: d }) => {
          const a = this.wartet.get(d.nr)
          if (!a) { d.wert?.close?.(); return }
          this.wartet.delete(d.nr)
          if (d.fehler) a.nein(Error(d.fehler))
          else a.ja(d)
        }
        this.dienst.onerror = e => this.stop(Error(e.message))
      } catch { this.lokal = lesedienst(begrenze, deckele) } finally { URL.revokeObjectURL(quelle) }
    } else this.lokal = lesedienst(begrenze, deckele)
    plan.signal.addEventListener('abort', () => this.stop(plan.signal.reason), { once: true })
  }
  stop(e) {
    this.dienst?.terminate()
    for (const a of this.wartet.values()) a.nein(e)
    this.wartet.clear()
    this.dienst = null
    if (!this.plan.signal.aborted) this.lokal = lesedienst(begrenze, deckele)
  }
  async frage(name, frage, frist) {
    const { plan } = this
    plan.signal.throwIfAborted()
    if (!this.dienst && frage.art === 'plaetze') throw Error('Kein Arbeiter für Plätze')
    if (this.dienst && this.umleitung && frage.url && !frage.anfang) {
      // Bei einem eigenen Seitenleser kommt der erste Bereich von
      // dort. Den Strom übergeben, nicht nochmals dieselbe Datei holen.
      const hole = signal => fetch(frage.url, { priority: 'low', signal, headers: { Range: 'bytes=0-1966079' } })
      const a = await (frist ? frist(hole) : hole(plan.signal))
      if (!a.ok) throw Error(frage.url + ': ' + a.status)
      frage.anfang = { status: a.status, headers: [...a.headers], body: a.body }
      frage.url = a.url || frage.url
      return plan.schritt('Strom/' + frage.url, () => this.frage(name, frage, frist), { kosten: .07 })
    }
    const nr = ++this.nr, ab = plan.uhr()
    if (this.dienst && frage.url && globalThis.document?.baseURI) frage.url = new URL(frage.url, document.baseURI).href
    if (frist) frage.eigeneFrist = true
    const sende = () => this.dienst ? new Promise((ja, nein) => {
      this.wartet.set(nr, { ja, nein })
      try { this.dienst.postMessage({ nr, frage }, frage.puffer ? [frage.puffer] : frage.anfang?.body ? [frage.anfang.body] : []) }
      catch (e) { this.wartet.delete(nr); nein(e) }
    }) : this.lokal(frage)
    const p = frist ? frist(sende, () => {
      this.wartet.delete(nr)
      if (!plan.signal.aborted) this.frage('Abbruch/' + name, { art: 'zu', id: frage.id }).catch(() => {})
    }) : sende()
    const start = plan.uhr()
    // Die Anfrage steckt im Schritt, die Rückgabe des freien
    // Puffers kann aus einer Promise-Fortsetzung kommen.
    if (!plan.imSchritt) plan.buche('Übergabe/' + frage.art, ab)
    try {
      const { wert, bytes } = await p
      plan.notiere(name, bytes ?? 0, 0, 0, { warteMs: plan.uhr() - start })
      return wert
    } catch (e) {
      plan.notiere(name, 0, 0, 0, { fehler: e.message })
      throw e
    }
  }
}
let datei = 0
export const leser = plan => plan.leser ??= new Leser(plan)

/** Vollständige Daten nur für Metadaten, Bilddecoder und Web Audio.
 * Ein Audio-Puffer wechselt beim Dekodieren den Besitzer. */
export function lies(plan, url, art = 'json', alpha = 'none', frist) {
  return schritt(plan, 'Anfrage/' + url, () =>
    leser(plan).frage('Lesen/' + url, { url, art, id: ++datei, alpha }, frist))
}

/** Für Texturen. Der zurückgegebene Puffer ersetzt den übergebenen,
 * der beim Transfer an den Worker vorübergehend abgetrennt wird. */
export async function oeffne(plan, url, erwartet, frist) {
  const id = ++datei
  const gesamt = await schritt(plan, 'Anfrage/' + url, () =>
    leser(plan).frage('Kopf/' + url, { url, erwartet, art: 'auf', id }, frist))
  let pos = 0
  return {
    gesamt,
    async teil(puffer, bytes, von = 0) {
      const b = await plan.schritt('Lesebefehl/' + url, () =>
        leser(plan).frage('Lesen/' + url, { id, art: 'teil', puffer, bytes, von }, frist), { kosten: .04 })
      pos += bytes
      return b
    },
    async zu() {
      if (pos < gesamt && !plan.signal.aborted) await leser(plan).frage('Abbruch/' + url, { id, art: 'zu' })
    }
  }
}
