import { ABEND, MARKEN, besetzung, zeiten } from '../kern/plattenende.js'
import { biquad, STUFE1, STUFE2 } from './mischer.js'

/** Eine Hand ist ein einzelner Klatscher. Der alte Ersatz aus „gemeinsam“ enthält mehrere Leute. */
export function barBereit(klang) {
  const saetze = klang?.saetze
  if (!saetze) return false
  const hat = (satz, art) => {
    const k = saetze.get(satz)
    return !!k?.ton && !!k.satz?.wirkungen?.[art]?.length
  }
  return hat('crowd', 'klatscher') && hat('kulisse', 'glas') && hat('kulisse', 'reden') &&
    (hat('gemeinsam', 'holz') || hat('kulisse/globe', 'holz') || hat('kulisse', 'holz'))
}

/** Die Tür unten ist zu. Ein paar Takte aus der schon geladenen Schlagzeugspur,
 * mit einer eigenen Phase und Geschwindigkeit, unter zwei Tiefpässen wie beim Türbass.
 * Kein Takt des Hauptdecks und kein eigener Download. */
function unten(mischer, s, ende, eins) {
  const { ctx } = mischer, p = s.puffer.schlagzeug
  // Die Eins unten liegt auf der eigenen Uhr, unabhängig von der Länge der Platte oben.
  const beat = 60 / ABEND.tempo
  const an = Math.floor((ende - 6.37) / beat) * beat, aus = eins + 5.2, dauer = aus - an
  const quelle = ctx.createBufferSource(), pegel = ctx.createGain(), g = 10 ** (ABEND.keller / 20)
  quelle.buffer = p; quelle.playbackRate.value = ABEND.tempo / s.bpm
  // Der Wächter zählt den Raum unabhängig von der Musik, auch wenn beide denselben Vorrat benutzen.
  quelle.raumtonGlobe = true
  const kette = [quelle, biquad(ctx, 'lowpass', 98, STUFE1), biquad(ctx, 'lowpass', 98, STUFE2), pegel]
  kette.reduce((a, b) => a.connect(b)).connect(mischer.summe)
  pegel.gain.setValueAtTime(0, an); pegel.gain.linearRampToValueAtTime(g, an + 3.8)
  pegel.gain.setValueAtTime(g, eins + 1.2); pegel.gain.linearRampToValueAtTime(0, aus)
  quelle.onended = () => kette.forEach(k => k.disconnect())
  quelle.start(an, s.erster + (s.groove ?? 0) * 240 / s.bpm, dauer * quelle.playbackRate.value)
  return quelle
}

/** Vor dem ersten Griff müssen beide Platten ausgepackt sein. Die zweite beginnt selbst dann,
 * wenn zwischen Ausklang und erster Eins kein einziger Aufruf von tick gelingt. */
export function auflegen(ton, ab, bereit, abend) {
  const { mischer: m, uhr } = ton, a = m.vorn, b = m.hinten, s = a.deck.stueck
  if (!ton.thekeBereit || ton.auslauf || ton.uebergang || !a.deck.laeuft || ton.weg || !bereit || uhr.zeitFuer(ab) <= uhr.jetzt() + .04) return null
  const p = zeiten(s, bereit, ab, uhr)
  if (!p) return null
  const neu = ton.folge()
  if (neu !== bereit) { if (neu) ton.bus.sende('stueck-zurueck', { stueck: neu }); return null }
  // Läuft bereits ein passender Abschnitt, bleibt die Nadel genau dort.
  const hier = a.deck.taktBei(ab), bleibt = p.ende - ab - (hier - p.takt) * 4
  if (bleibt >= 64 && bleibt <= 80 && !(a.deck.laeufe.at(-1)?.ab > ab)) {
    p.takt = hier; p.ende = ab + bleibt
    p.eins = ab + 4 * Math.round((bleibt + p.pause * uhr.bpmBei(ab) / 60) / 4)
    p.text = p.eins + 32
  }
  const { ende, eins } = p
  p.haende = besetzung(abend)
  ton.kreis = ton.ziel = null; ton.grenze = Infinity; ton.einsaetze = []
  ton.steigung?.ende(ab); ton.zugabe?.ende(ab); m.pult?.offen(ab); m.pult?.clapZu?.(ab)
  a.offen(ab - .04, .035); a.pegel.auf(1, ab - .04, .035)
  a.deck.schleife(null)
  if (a.deck.laeufe.at(-1)?.ab > ab || Math.abs(a.deck.taktBei(ab) - p.takt) > .001) a.deck.springe(ab, p.takt)
  const marke = MARKEN[s.id]
  for (const { quelle } of a.deck.laeufe.at(-1)?.quellen ?? []) {
    quelle.verklungen = uhr.zeitFuer(ende)
    // Drei Master haben nach mehreren Sekunden Leerraum noch einen unvollständigen Anschlag.
    // Bis in den leeren Vorlauf dieses Fremdtons darf jede Spur unbeeinflusst weiterschwingen.
    if (marke.rand) quelle.stop(quelle.verklungen + (marke.rand - marke.bis) * s.bpm / uhr.bpmBei(ab))
  }
  // Nach dem Start gesetzt. Die Quellen der alten Platte behalten ihre Geschwindigkeit bis zum letzten Sample.
  uhr.setzeTempo(ende, (eins - ende) * 60 / p.pause)
  uhr.setzeTempo(eins, neu.spieltempo ?? neu.bpm)
  b.deck.lade(neu); b.offen(eins - 1); b.pegel.auf(.53, eins - 1)
  b.deck.springe(eins, 0)
  // Der erste gewöhnliche Satz gehört wieder der Hand. Ohne Anschlag bleibt diese Stellung bestehen.
  ton.eintritt = { kanal: b, ab: p.text, n: 0 }
  // Keine künstliche Betonung der Kick und kein Ausweichen der Mitten im Nachhall.
  a.purBis(ab, eins, uhr); b.purBis(eins, p.text, uhr)
  const keller = unten(m, s, uhr.zeitFuer(ende), uhr.zeitFuer(eins))
  ton.auslauf = { p, a, b, keller, neu }
  ton.bus.sende('plattenende', p)
  return p
}

export function uebernimm(ton) {
  const z = ton.auslauf
  if (!z) return
  const { p, a, neu } = z
  if (ton.uhr.schlagGeplant() < p.eins - 1 || z.getauscht) return
  z.getauscht = true
  ton.mischer.tausche(); ton.drops = 0
  ton.uebergang = { a, tausch: p.eins, ende: p.eins + 2 }
  ton.bus.sende('stueck-an', { stueck: neu, schlag: p.eins })
}

/** Die Pause darf in den Taktmodus führen. Ein vorgestartetes, noch nicht gehörtes Deck
 * gehört dann wieder in den Koffer. Die reguläre Übergabe nach acht Takten bleibt unangetastet. */
export function loese(ton, schlag) {
  const z = ton.auslauf
  if (!z) return
  const { p, a, b, keller, neu } = z, { uhr } = ton
  ton.auslauf = null
  if (schlag >= p.text - .001 && z.getauscht) return
  const jetzt = uhr.schlagGeplant(), ab = Math.max(jetzt, Math.min(schlag, p.eins))
  if (!z.getauscht) {
    b.deck.stumm()
    uhr.setzeTempo(ab, uhr.bpmBei(p.ab))
    // Nach dem Ende der alten Aufnahme braucht der Takt sofort wieder einen Boden.
    if (schlag >= p.ende - 4) a.deck.springe(schlag, a.deck.stueck.groove ?? 0)
    ton.bus.sende('stueck-zurueck', { stueck: neu })
  } else b.pegel.auf(1, schlag, 1)
  a.pur = b.pur = null; ton.eintritt = null
  keller.stop(uhr.jetzt() + .03)
  ton.bus.sende('plattenende-aus', { schlag })
}

