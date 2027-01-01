import { pegelFuer } from './klangprobe.js'


// F und J im leeren Raum weiter auseinander, der Daumen leise in der Mitte.
// Relativ zum Höchstpegel der freiwilligen Klangprobe bleiben -18 und -27 dB.
const KONTAKT = {
  f: ['pult_auf', -.72, 10 ** (-18 / 20) / pegelFuer(1), .48],
  j: ['fader_ein', .72, 10 ** (-27 / 20) / pegelFuer(1), .62],
  ' ': ['boden_nah', 0, 10 ** (-32 / 20) / pegelFuer(1), .18]
}

export function toncheckklang({ ctx, ziel = ctx?.destination, laut, signal } = {}) {
  const aktiv = new Map(), puffer = new Map()
  let daumen874 = false, vorbei = false, ausstehend
  const sichtbar = () => !vorbei && !signal?.aborted && !globalThis.document?.hidden &&
    globalThis.document?.hasFocus?.() !== false
  const pegel = () => {
    try { return sichtbar() ? pegelFuer(laut?.()) : 0 } catch { return 0 }
  }
  function still() {
    ausstehend?.()
    ausstehend = null
    for (const { trenne } of aktiv.values()) trenne()
  }
  function stelle() {
    const wert = pegel()
    if (!wert || ctx?.state !== 'running') return still()
    for (const { regler } of aktiv.values())
      regler.gain.setTargetAtTime(wert, ctx.currentTime, .008)
  }
  function zustand() { if (ctx.state !== 'running') still() }
  function ende() {
    if (vorbei) return
    vorbei = true
    still()
    puffer.clear()
    signal?.removeEventListener('abort', ende)
    globalThis.removeEventListener?.('blur', still)
    globalThis.removeEventListener?.('pagehide', still)
    globalThis.document?.removeEventListener?.('visibilitychange', still)
    ctx?.removeEventListener?.('statechange', zustand)
  }

  async function dekodiere(name) {
    try {
      const {geraeusche}=await import('../musik/barngeraeusche.js')
      if(vorbei||signal?.aborted||ctx.state==='closed')return null
      const daten = Uint8Array.from(atob(geraeusche[name]), c => c.charCodeAt(0))
      const ton = await ctx.decodeAudioData(daten.buffer)
      return ton?.duration > .06 ? ton : null
    } catch { return null }
  }
  function spiele(z, ton, wert) {
    const knoten = []
    const neu = k => { knoten.push(k); return k }
    let quelle
    function trenne() {
      aktiv.delete(z)
      if (quelle) {
        quelle.onended = null
        try { quelle.stop() } catch {}
      }
      for (const k of knoten) k.disconnect()
    }
    try {
      aktiv.get(z)?.trenne()
      const [, pan, faktor, dauer] = KONTAKT[z]
      const t = ctx.currentTime, d = Math.min(dauer, ton.duration)
      quelle = neu(ctx.createBufferSource())
      const form = neu(ctx.createGain()), regler = neu(ctx.createGain())
      quelle.buffer = ton
      quelle.connect(form).connect(regler)
      if (ctx.createStereoPanner) {
        const ort = neu(ctx.createStereoPanner())
        ort.pan.value = pan
        regler.connect(ort).connect(ziel)
      } else regler.connect(ziel)
      regler.gain.value = wert
      form.gain.setValueAtTime(0, t)
      form.gain.linearRampToValueAtTime(faktor, t + (z === ' ' ? .006 : .002))
      form.gain.setValueAtTime(faktor, t + Math.min(z === ' ' ? .036 : .14, d * .5))
      form.gain.linearRampToValueAtTime(0, t + d)
      quelle.onended = () => {
        if (aktiv.get(z)?.trenne === trenne) trenne()
      }
      aktiv.set(z, { trenne, regler })
      quelle.start(t, 0, d)
      return true
    } catch { trenne(); return false }
  }

  // resume() im echten Eingabeereignis, vor dem ersten await. Kein Nachholen
  // bei einem anderen Griff, nach einer Pause oder einer späten Freigabe.
  async function aufgriff(z) {
    if (z !== 'f' && z !== 'j' && z !== ' ') return false
    if (z === ' ' && daumen874) return false
    ausstehend?.()
    if (!pegel()) { still(); return false }
    if (!puffer.has(z) || !['suspended', 'running'].includes(ctx.state)) return false
    const beginn = performance.now()
    let timer, abbruch
    const frist = new Promise(ok => {
      ausstehend = abbruch = () => ok(null)
      timer = setTimeout(abbruch, 120)
    })
    try {
      const frei = ctx.state === 'running' ? null : ctx.resume()
      const paar = await Promise.race([Promise.all([puffer.get(z), frei]), frist])
      const wert = pegel()
      if (!paar?.[0] || ausstehend !== abbruch || !wert || ctx.state !== 'running' ||
          performance.now() - beginn > 120) return false
      const an = spiele(z, paar[0], wert)
      if (an && z === ' ') daumen874 = true
      return an
    } catch { return false }
    finally {
      clearTimeout(timer)
      if (ausstehend === abbruch) ausstehend = null
    }
  }

  if (ctx && ziel && ctx.state !== 'closed' && !signal?.aborted) {
    signal?.addEventListener('abort', ende, { once: true })
    globalThis.addEventListener?.('blur', still)
    globalThis.addEventListener?.('pagehide', still)
    globalThis.document?.addEventListener?.('visibilitychange', still)
    ctx.addEventListener?.('statechange', zustand)
    for (const [z, [name]] of Object.entries(KONTAKT)) puffer.set(z, dekodiere(name))
  }
  return { aufgriff, stelle, ende }
}
