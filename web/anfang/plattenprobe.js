// Vorraum, vor der Übergabe des Mischers. Eine Quelle aus dem synchronen
// Vier-Takt-Ausschnitt aller Spuren. Kein Eingriff in Uhr, Koffer oder Stand.
import { GLAS, GLOCKE } from '../musik/abgleich.js'
const decoder = new WeakMap()
const db = x => 10 ** (x / 20)
const fordere = ok => { if (!ok) throw Error('Vorschau nicht verfügbar') }

// Dieselbe K-Bewertung für beide Auszüge. Ein fester Pegel pro Ausschnitt,
// ohne Lautstärkefahrt zwischen den Schlägen. 400-ms-Blöcke, 100-ms-Schritt.
function abgleich(p) {
  const hz = p.sampleRate, schritt = Math.round(hz / 10)
  const energie = new Float64Array(Math.floor(p.length / schritt))
  const k = Math.tan(Math.PI * 1681.97445 / hz), q = k / .70717524
  const a = 1 + q + k * k, h = db(3.99984385), m = h ** .49966677
  const b0 = (h + m * q + k * k) / a, b1 = 2 * (k * k - h) / a
  const b2 = (h - m * q + k * k) / a, a1 = 2 * (k * k - 1) / a, a2 = (1 - q + k * k) / a
  const r = Math.tan(Math.PI * 38.13547 / hz), s = r / .50032704
  const c1 = 2 * (r * r - 1) / (1 + s + r * r), c2 = (1 - s + r * r) / (1 + s + r * r)
  let spitze = 0
  for (const seite of [0, 1]) {
    const x = p.getChannelData(seite)
    let e = 0, f = 0, g = 0, j = 0, summe = 0, bis = schritt
    for (let i = 0; i < x.length; i++) {
      const v = x[i], u = v * b0 + e, w = u + g
      e = v * b1 - a1 * u + f
      f = v * b2 - a2 * u
      g = -2 * u - c1 * w + j
      j = u - c2 * w
      spitze = Math.max(spitze, Math.abs(v))
      summe += w * w
      if (i + 1 === bis) {
        energie[bis / schritt - 1] += summe / schritt
        summe = 0
        bis += schritt
      }
    }
  }
  const block = []
  for (let i = 3; i < energie.length; i++) {
    const w = (energie[i] + energie[i - 1] + energie[i - 2] + energie[i - 3]) / 4
    if (w > 10 ** ((-70 + .691) / 10)) block.push(w)
  }
  fordere(block.length && Number.isFinite(spitze) && spitze > 0)
  const mittel = l => l.reduce((a, b) => a + b, 0) / l.length
  const schwelle = mittel(block) / 10
  const lu = -.691 + 10 * Math.log10(mittel(block.filter(w => w >= schwelle)))
  return Math.min(db(-18 - lu), db(4), .63 / spitze)
}

// Nur der Katalog bestimmt die lokalen Adressen. Die Wahl liefert keine URLs.
// Auch bei raschem A/B-Wechsel darf nur eine große Spur im Decoder liegen.
async function ausschnitt(ton, raum, id, takt, signal) {
  const { ctx } = ton, katalog = await ton.katalog
  signal.throwIfAborted()
  const t = katalog?.stuecke?.find(s => s.id === id && s.raeume?.includes(raum))
  fordere(t && Number.isFinite(t.erster) && t.bpm >= 50 && t.bpm <= 240 &&
    Number.isInteger(takt) && takt >= 0 && takt + 4 <= t.takte && ctx.sampleRate === 48000)
  const basis = mischPfad(t.id)
  const ab = Math.round(48000 * (t.erster + takt * 240 / t.bpm)), n = Math.round(48000 * 960 / t.bpm)
  const hole = (typ, headers) => ton.auskunft.hole(basis + typ, {
    signal, headers, mode: 'same-origin', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error'
  })
  async function meta() {
    if (Array.isArray(t.mix1)) {
      const [n, faktor] = t.mix1
      fordere(Number.isInteger(n) && n > 0 && n <= 43200000 && Number.isFinite(faktor) && faktor > 0 && faktor <= 1.6)
      return { n, faktor }
    }
    signal.throwIfAborted()
    const r = await hole('bin')
    fordere(r.ok && r.status === 200)
    return liesMasken(await r.arrayBuffer())
  }
  const lade = async () => {
    const { n: gesamt, faktor } = await meta()
    signal.throwIfAborted()
    fordere(ab >= 0 && ab + n <= gesamt)
    const mix = await oggFenster(ctx, hole, ab, n, gesamt, signal)
    fordere(mix)
    signal.throwIfAborted()
    for (let k = 0; k < 2; k++) {
      const x = mix.getChannelData(k)
      for (let i = 0; i < n; i++) x[i] *= faktor
    }
    return { mix, faktor: abgleich(mix) }
  }
  const p = (decoder.get(ctx) ?? Promise.resolve()).then(lade)
  decoder.set(ctx, p.then(() => {}, () => {}))
  return p
}
export function plattenprobe({ ton, raum, laut, signal, wechsel } = {}) {
  const ctx = ton?.ctx, ziel = ton?.mischer?.halle
  const seite = globalThis.document
  const cache = new Map()
  let offen = !signal?.aborted, lauf, abklang = Promise.resolve()
  const nutzbar = () => ctx && ziel && !ton.foyer?.vorbei && !ton.foyer?.abgegeben && ctx.state !== 'closed'
  const sichtbar = () => !seite?.hidden && !ton?.foyer?.verborgen
  const pegel = () => {
    const l = laut?.()
    return Number.isFinite(l) && l > 0 ? Math.min(1, l) ** 1.7 * .68 : 0
  }
  const melde = (art, id) => { try { wechsel?.(art, id) } catch {} }
  const setzeWechsel = fn => { wechsel = fn }
  // FoyerTon setzt die Tür und die Comicobjekte nach 8 * 12 ms exakt auf null.
  if (offen && nutzbar()) ton.stelle({ laut: 0 })
  const fruehestens = (ctx?.currentTime ?? 0) + .1

  function stop() {
    const alt = lauf
    if (!alt) return
    lauf = null
    alt.halt.abort()
    if (alt.aus) abklang = alt.aus()
    melde('abgebrochen', alt.id)
  }

  function starte(job, { mix, faktor }, wert) {
    const q = ctx.createBufferSource(), gain = ctx.createGain()
    const t = Math.max(fruehestens, ctx.currentTime + .012), bis = t + mix.duration
    let kerbe, trenner, frist, getrennt = false
    const trenne = () => {
      if (getrennt) return
      getrennt = true
      clearTimeout(frist)
      q.onended = null
      q.disconnect()
      kerbe?.disconnect()
      gain.disconnect()
      trenner?.()
      if (lauf === job) { lauf = null; melde('ende', job.id) }
    }
    const g = gain.gain
    job.aus = () => new Promise(fertig => {
      trenner = fertig
      const jetzt = ctx.currentTime
      try {
        if (ctx.state !== 'running' || jetzt < t || jetzt >= bis) {
          q.stop()
          trenne()
          return
        }
        if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(jetzt)
        else {
          const alt = g.value
          g.cancelScheduledValues(jetzt)
          g.setValueAtTime(alt, jetzt)
        }
        g.linearRampToValueAtTime(0, jetzt + .016)
        q.stop(jetzt + .018)
        frist = setTimeout(trenne, 65)
      } catch { trenne() }
    })
    q.buffer = mix
    if (job.id === GLAS) {
      kerbe = ctx.createBiquadFilter()
      kerbe.type = 'peaking'
      kerbe.frequency.value = GLOCKE[4]
      kerbe.Q.value = GLOCKE[5]
      kerbe.gain.value = GLOCKE[1]
      q.connect(kerbe).connect(gain)
    } else q.connect(gain)
    gain.connect(ziel)
    g.setValueAtTime(0, t)
    g.linearRampToValueAtTime(wert * faktor, t + .008)
    g.setValueAtTime(wert * faktor, bis - .09)
    g.linearRampToValueAtTime(0, bis)
    q.onended = trenne
    q.start(t)
  }

  async function spiele(wahl) {
    const { id, takt } = wahl ?? {}
    stop()
    if (id === 'mode-two' || !offen || !sichtbar()) return 'abgebrochen'
    const job = lauf = { id, halt: new AbortController() }
    const ab = job.halt.signal
    const endeOhneTon = art => {
      if (lauf !== job) return 'abgebrochen'
      lauf = null
      job.halt.abort()
      if (job.aus) abklang = job.aus()
      melde(art, id)
      return art
    }
    let timer
    try {
      if (!pegel()) return endeOhneTon('stumm')
      fordere(nutzbar() && typeof id === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(id) && Number.isInteger(takt))
      ton.wecke()
      const schluss = new Promise((_, nein) => {
        ab.addEventListener('abort', () => nein(Error('Abbruch')), { once: true })
        timer = setTimeout(() => job.halt.abort(), 15000)
      })
      const key = id + '/' + takt
      const laden = async () => {
        if (ctx.state !== 'running') await ctx.resume()
        ab.throwIfAborted()
        fordere(ctx.state === 'running')
        if (cache.has(key)) return cache.get(key)
        const clip = await ausschnitt(ton, raum, id, takt, ab)
        ab.throwIfAborted()
        if (cache.size >= 2) cache.delete(cache.keys().next().value)
        cache.set(key, clip)
        return clip
      }
      const bereit = Promise.race([Promise.all([laden(), abklang]), schluss])
      melde('laedt', id)
      const [clip] = await bereit
      if (lauf !== job) return 'abgebrochen'
      if (ab.aborted) return endeOhneTon('fehler')
      if (!sichtbar()) return endeOhneTon('abgebrochen')
      const wert = pegel()
      if (!wert) return endeOhneTon('stumm')
      fordere(nutzbar() && ctx.state === 'running' && !ton.foyer?.pegel)
      starte(job, clip, wert)
      melde('spielt', id)
      return 'spielt'
    } catch { return endeOhneTon('fehler') }
    finally { clearTimeout(timer) }
  }

  const zustand = () => { if (ctx.state !== 'running') stop() }
  const taste = e => { if (e.key === 'F2' || e.key === 'Escape' || e.key === 'Pause') stop() }
  // Beim Wechsel von der Überschrift zum Knopf bleibt das Fenster aktiv.
  const fokusWeg = e => { if (e.target === globalThis) stop() }
  const bindungen = [
    [globalThis, 'keydown', taste], [globalThis, 'pagehide', stop], [globalThis, 'blur', fokusWeg],
    [seite, 'visibilitychange', stop], [ctx, 'statechange', zustand], [signal, 'abort', ende]
  ]
  function ende() {
    if (offen) {
      offen = false
      for (const [ziel, art, fn] of bindungen) ziel?.removeEventListener?.(art, fn, true)
      stop()
      cache.clear()
      wechsel = null
    }
    return abklang
  }
  if (offen) for (const [ziel, art, fn] of bindungen) ziel?.addEventListener?.(art, fn, true)
  return { spiele, stop, ende, setzeWechsel }
}


function mischPfad(id) {
  if (id === 'mode-two' || typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,120}$/.test(id))
    throw Error('Ungültige Plattenkennung')
  return '/ton/stuecke/' + id + '/mix.'
}
async function liesMasken(bin) {
  if (bin.byteLength >= 18 && new DataView(bin).getUint16(0) === 0x1f8b) {
    const n = new DataView(bin).getUint32(bin.byteLength - 4, true)
    if (n < 16 || n > 16 + 10 * (Math.ceil(48000 * 900 / 1536) + 1)) throw Error('MIX1-Packgröße')
    const strom = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))
    const ziel = new Uint8Array(n)
    let pos = 0
    for await (const x of strom) { ziel.set(x, pos); pos += x.length }
    if (pos !== n) throw Error('MIX1 unvollständig')
    bin = ziel.buffer
  }
  if (bin.byteLength < 16) throw Error('MIX1-Kopf fehlt')
  const v = new DataView(bin), n = v.getUint32(4, true), faktor = v.getFloat32(8, true)
  const frames = v.getUint32(12, true)
  if (v.getUint32(0) !== 0x4d495831 || !n || n > 48000 * 900 ||
      !(faktor > 0 && faktor <= 1.6) || frames !== Math.ceil(n / 1536) + 1 ||
      bin.byteLength !== 16 + 10 * frames) throw Error('Ungültiger MIX1-Kopf')
  const masken = new Uint8Array(bin, 16)
  for (let i = 0; i < masken.length; i++)
    if ((masken[i] >> 4) + (masken[i] & 15) > 15) throw Error('Ungültige MIX1-Anteile')
  return { bin, n, faktor }
}
function opusStart(rand, skip, ende) {
  // Entweder sind beide Schnitte erfolgt oder der Decoder hat einen
  // vollständigen Opus-Rahmen am Ende bzw. den Vorlauf stehen gelassen.
  if (rand === 0 || rand === ende) return 0
  if (rand === skip || rand === skip + ende) return skip
  throw Error('Unbekannter Ogg-Beschnitt (' + rand + ')')
}
async function oggFenster(ctx, hole, ab, n, gesamt, signal) {
  let bytes
  async function bereich(a, b) {
    signal.throwIfAborted()
    const r = await hole('ogg', { Range: 'bytes=' + a + '-' + (b-1) })
    if (r.status !== 206) { await r.body?.cancel(); return null }
    const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(r.headers.get('content-range') ?? '')
    fordere(m && +m[1] === a && +m[2] === b-1 && +m[3] >= b && (!bytes || bytes === +m[3]))
    bytes = +m[3]
    const x = new Uint8Array(await r.arrayBuffer())
    fordere(x.length === b - a)
    return x
  }
  const kopf = await bereich(0, 256)
  if (!kopf) return null
  const v = new DataView(kopf.buffer)
  fordere(v.getUint32(0) === 0x4f676753 && kopf[26] === 1 && kopf[27] === 19 &&
    v.getUint32(28) === 0x4f707573 && v.getUint32(32) === 0x48656164 && kopf[36] === 1 && kopf[37] === 2)
  const serial = v.getUint32(14, true), start = ab + v.getUint16(38, true)
  const erst = Math.max(0, Math.floor(start / 960) - 50), bis = Math.ceil((start + n) / 960)
  const opus = kopf.slice(28, 47)
  const pakete = []
  let pos = Math.round(bytes * ab / gesamt)
  // Die mittlere Datenrate lokal über die Granule-Position korrigieren.
  // Nur vollständige, fortlaufende Ogg-Pakete werden dem Decoder übergeben.
  for (let versuch = 0; versuch < 3; versuch++) {
    const umfang = (192 + 64 * versuch) * 1024
    fordere(umfang < bytes)
    const a = Math.max(0, Math.min(bytes - umfang, pos - (umfang >> 2)))
    const x = await bereich(a, a + umfang)
    if (!x) return null
    const d = new DataView(x.buffer)
    let korrektur, erwartet = erst
    pakete.length = 0
    for (let i = 0; i+27 <= x.length && erwartet < bis; i++) {
      if (x[i] !== 79 || d.getUint32(i) !== 0x4f676753 || x[i+4] ||
          d.getUint32(i+14, true) !== serial || d.getUint32(i+18, true) < 2) continue
      const segmente = x[i+26], daten = i + 27 + segmente
      if (daten > x.length) break
      let ende = daten, zahl = 0
      for (let j = i + 27; j < daten; j++) { ende += x[j]; if (x[j] < 255) zahl++ }
      if (ende > x.length) break
      fordere(!(x[i+5] & 1) && zahl && x[daten-1] < 255)
      let nr = Math.ceil(Number(d.getBigUint64(i+6, true)) / 960) - zahl
      korrektur = a + i + Math.round((erst - nr) * 960 * bytes / gesamt)
      if (nr > erwartet) break
      let p = daten, q = daten
      for (let j = i + 27; j < daten && erwartet < bis; j++) {
        q += x[j]
        if (x[j] === 255) continue
        if (nr === erwartet) { pakete.push(x.subarray(p, q)); erwartet++ }
        nr++
        p = q
      }
      i = ende - 1
    }
    if (erwartet === bis) break
    if (!Number.isFinite(korrektur) || korrektur === pos) return null
    pos = korrektur
  }
  if (pakete.length !== bis - erst) return null
  signal.throwIfAborted()
  if (globalThis.AudioDecoder && globalThis.EncodedAudioChunk) {
    try { return await dekodierePakete(ctx, opus.slice(), pakete, erst, start, n, signal) }
    catch { signal.throwIfAborted() }
  }
  // Auch ohne WebCodecs nur die bereits gelesenen Pakete verwenden.
  const ausschnitt = kurzerOgg(opus, pakete)
  const x = await ctx.decodeAudioData(ausschnitt)
  signal.throwIfAborted()
  fordere(x.numberOfChannels === 2 && x.sampleRate === 48000)
  const skip = v.getUint16(38, true)
  const vor = opusStart(x.length - (pakete.length * 960 - skip), skip, 0)
  const offset = vor + ab - erst * 960
  fordere(offset >= 0 && offset + n <= x.length)
  const mix = ctx.createBuffer(2, n, 48000)
  for (let k = 0; k < 2; k++) x.copyFromChannel(mix.getChannelData(k), k, offset)
  return mix
}
function kurzerOgg(opus, pakete) {
  const tabelle = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let crc = i << 24
    for (let k = 0; k < 8; k++) crc = (crc << 1) ^ (crc < 0 ? 0x04c11db7 : 0)
    tabelle[i] = crc
  }
  const seiten = []
  function seite(liste, position, art) {
    const segmente = []
    let laenge = 0
    for (const p of liste) {
      for (let j = 255; j <= p.length; j += 255) segmente.push(255)
      segmente.push(p.length % 255)
      laenge += p.length
    }
    fordere(segmente.length <= 255)
    const x = new Uint8Array(27 + segmente.length + laenge), d = new DataView(x.buffer)
    d.setUint32(0, 0x4f676753)
    x[5] = art
    d.setBigUint64(6, BigInt(position), true)
    d.setUint32(14, 1, true)
    d.setUint32(18, seiten.length, true)
    x[26] = segmente.length
    x.set(segmente, 27)
    let pos = 27 + segmente.length, crc = 0
    for (const p of liste) { x.set(p, pos); pos += p.length }
    for (let i = 0; i < x.length; i++) crc = (crc << 8) ^ tabelle[(crc >>> 24) ^ x[i]]
    d.setUint32(22, crc, true)
    seiten.push(x)
  }
  seite([opus], 0, 2)
  const tags = new Uint8Array(16)
  tags.set(new TextEncoder().encode('OpusTags'))
  seite([tags], 0, 0)
  for (let i = 0; i < pakete.length; i += 32) {
    const bis = Math.min(i + 32, pakete.length)
    seite(pakete.slice(i, bis), bis * 960, bis === pakete.length ? 4 : 0)
  }
  const y = new Uint8Array(seiten.reduce((n, p) => n + p.length, 0))
  let pos = 0
  for (const p of seiten) { y.set(p, pos); pos += p.length }
  return y.buffer
}
async function dekodierePakete(ctx, opus, pakete, erst, start, n, signal) {
  // Das Nutzfenster zählt den Opus-Vorlauf bereits mit.
  opus[10] = opus[11] = 0
  const mix = ctx.createBuffer(2, n, 48000)
  let fehler = false, kopiert = 0
  const leser = new AudioDecoder({
    error() { fehler = true },
    output(frame) {
      try {
        const offset = Math.round(frame.timestamp * .048) - start
        const ziel = Math.max(0, offset), l = Math.min(n, offset + 960) - ziel
        fordere(frame.numberOfFrames === 960 && frame.numberOfChannels === 2 && frame.sampleRate === 48000)
        if (l <= 0) return
        fordere(ziel === kopiert)
        for (let i = 0; i < 2; i++) frame.copyTo(mix.getChannelData(i).subarray(ziel, ziel+l),
          { planeIndex: i, frameOffset: ziel - offset, frameCount: l, format: 'f32-planar' })
        kopiert += l
      } catch { fehler = true } finally { frame.close() }
    }
  })
  const stopp = () => { if (leser.state !== 'closed') leser.close() }
  signal.addEventListener('abort', stopp, { once: true })
  try {
    signal.throwIfAborted()
    leser.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, description: opus })
    for (let j = 0; j < pakete.length; j++) {
      signal.throwIfAborted()
      leser.decode(new EncodedAudioChunk({ type: 'key', timestamp: (erst+j)*20000,
        duration: 20000, data: pakete[j] }))
    }
    await leser.flush()
    fordere(!fehler && kopiert === n)
    return mix
  } finally { signal.removeEventListener('abort', stopp); stopp() }
}