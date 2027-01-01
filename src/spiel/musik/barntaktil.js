import { geraeusche } from './barngeraeusche.js'

// Je ein Kontakt pro Taste. Der erste Einlass kann nur aus F bestehen.
// J und der Daumen kommen dann erst in den folgenden Zeilen am Pult.
const KONTAKTE = [
  ['f', 'pult_auf', -.24, -18],
  ['j', 'fader_ein', .24, -27],
  [' ', 'boden_nah', 0, -26]
]
const ANFANG = new Set(['einlass', 'ankommen', 'groove', 'klein', 'break'])

// Schon beim Laden verdrahten. Die Lautstärke der nahen Kulisse folgt
// Stumm, Pause und Raumpegel, auch wenn am Tor die Welt noch still ist.
async function kontakt(ctx, ziel, name, seite, db) {
  const bytes = Uint8Array.from(atob(geraeusche[name]), c => c.charCodeAt(0))
  const ton = await ctx.decodeAudioData(bytes.buffer)
  const quelle = ctx.createBufferSource(), laut = ctx.createGain()
  const ort = seite && ctx.createStereoPanner ? ctx.createStereoPanner() : null
  quelle.buffer = ton
  quelle.connect(laut)
  if (ort) { ort.pan.value = seite; laut.connect(ort) }
  const ausgang = ort ?? laut
  const fertig = () => { quelle.disconnect(); laut.disconnect(); ort?.disconnect() }
  quelle.onended = fertig
  const g = laut.gain, pegel = 10 ** (db / 20)
  return () => {
    try {
      const t = ctx.currentTime, ende = t + ton.duration
      g.setValueAtTime(0, t)
      g.linearRampToValueAtTime(pegel, t + .002)
      // Nach dem ersten Kontakt Platz für die nächste Taste lassen.
      // Die Aufnahme läuft vollständig aus.
      g.setValueAtTime(pegel, t + .14)
      g.linearRampToValueAtTime(pegel * .22, t + .48)
      g.linearRampToValueAtTime(0, ende)
      ausgang.connect(ziel)
      quelle.start(t)
      return true
    } catch { fertig(); return false }
  }
}

export async function bereiteBarn({ ctx, ziel, regie, schreiben, klang, kurs = true, pruefton }) {
  if (regie.raum !== 'barn' || klang.anschlag === false) return
  const offen = new Map(), gespielt = new WeakSet()
  if (kurs && ziel && ctx?.decodeAudioData) for (const [taste, ...werte] of KONTAKTE) {
    try { offen.set(taste, await kontakt(ctx, ziel, ...werte)) }
    catch { /* Nur für diese Taste bleibt der gewöhnliche Fingerklang. */ }
  }
  if (!offen.size && !pruefton) return
  klang.barntaktil = {
    // Klang und Kanalprobe erhalten synchron dasselbe Ereignis.
    ersetzt: e => gespielt.has(e),
    taste(e) {
      if (!e.richtig || e.still || e.geschenkt || regie.raum !== 'barn') return false
      const z = schreiben.zeile
      if (!z) return false
      if (pruefton && !['einlass', 'ankommen', 'groove'].includes(regie.moment)) pruefton = null
      const test = pruefton && !z.warm && !z.klopfen && z.art !== 'nachtbuch' && !z.wahl && /^\p{L}$/u.test(e.zeichen)
      if (!test && (!z.grundkurs || !ANFANG.has(regie.moment) || !offen.has(e.zeichen))) return false
      // Enter darf das Wort trennen. Der einmalige Kontakt gehört dem Daumen.
      if (e.zeichen === ' ' && (e.code === 'Enter' || e.code === 'NumpadEnter')) return false
      const spiele = test ? pruefton : offen.get(e.zeichen)
      if (test) pruefton = null
      offen.delete(e.zeichen)
      if (!offen.size && !pruefton) queueMicrotask(() => { klang.barntaktil = null })
      if (klang.anschlag === false || ctx.state === 'closed' || !spiele()) return false
      gespielt.add(e)
      return true
    }
  }
}
