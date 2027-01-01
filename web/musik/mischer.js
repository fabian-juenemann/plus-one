/**
 * Das Mischpult. Zwei Deckzüge mit Spurpegeln, Drei-Band-Klang, Hoch- und Tiefpass, dazu Züge für Fingerklänge, Effekte und Menge.
 * Alles nimmt Schläge, die Uhr macht daraus Zeiten. Ausgang: summe (geht in den Raumklang) und direkt (am Raum vorbei).
 */
import { Deck } from './deck.js'
import { Griffe } from './griffe.js'
import { ABGLEICH, NEUTRAL } from './abgleich.js'

/** Regler, der sich selbst merkt, wo er steht, und ohne Sprünge neue Ziele annimmt. */
export class Regler {
  constructor(param, uhr, { wert = param.value, exp = false } = {}) { this.param = param; this.uhr = uhr; this.exp = exp; this.ziel = wert; this.kurve = [{ ab: -Infinity, bis: -Infinity, von: wert, nach: wert }]; param.value = wert }
  /** Wo der Regler zur Zeit t steht, nach dem, was bisher geplant ist. */
  bei(t) {
    const k = this.kurve.findLast(k => k.ab <= t) ?? this.kurve[0]; if (k.tau) return k.nach + (k.von - k.nach) * Math.exp((k.ab - t) / k.tau); if (t >= k.bis) return k.nach
    const x = (t - k.ab) / (k.bis - k.ab); return this.exp ? k.von * (k.nach / k.von) ** x : k.von + (k.nach - k.von) * x
  }
  #merke(k) { const jetzt = this.uhr.jetzt(), i = this.kurve.findLastIndex(x => x.ab <= jetzt); this.kurve = [...this.kurve.slice(Math.max(0, i)).filter(x => x.ab < k.ab), k] }
  /** Zum Wert ab Schlag, in `dauer` Schlägen. dauer 0 = 5 ms. ab: springt vorher auf diesen Wert, nur für Kanäle, die gerade schweigen. Zwei Befehle auf demselben Schlag gehen nicht, der zweite sähe noch den Wert vor dem ersten. */
  auf(wert, schlag, dauer = 0, ab = null) {
    const p = this.param, t0 = Math.max(this.uhr.zeitFuer(schlag), this.uhr.jetzt()), t1 = Math.max(t0 + 0.005, this.uhr.zeitFuer(schlag + dauer))
    const von = ab ?? this.bei(t0), nach = this.exp ? Math.max(wert, 1e-4) : wert
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t0); else p.cancelScheduledValues(t0)
    p.setValueAtTime(von, t0) // ohne diesen Punkt beginnt die Rampe beim vorigen Ereignis, nicht bei t0
    if (this.exp) p.exponentialRampToValueAtTime(nach, t1); else p.linearRampToValueAtTime(nach, t1)
    this.#merke({ ab: t0, bis: t1, von, nach })
    this.ziel = wert
  }
  /** Weich hinterherlaufen, für Werte, die sich ständig ändern. tau in Sekunden. */
  folge(wert, tau = 0.08) {
    if (Math.abs(wert - this.ziel) < 1e-4 * Math.max(1, Math.abs(wert))) return
    const t = this.uhr.jetzt(), p = this.param
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t)
    const von = this.bei(t); p.setTargetAtTime(wert, t, tau); this.#merke({ ab: t, tau, von, nach: wert }); this.ziel = wert
  }
}

// Güte bei Hoch- und Tiefpass zählt in Web Audio in Dezibel. Zwei Stufen mit diesen Werten ergeben 24 dB je Oktave ohne Buckel.
const FLACH = -3.01
export const STUFE1 = -5.33, STUFE2 = 2.32
export const biquad = (ctx, type, f, q = FLACH, g = 0) => {
  const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g
  for (const p of [b.frequency, b.Q, b.gain, b.detune]) p.automationRate = 'k-rate' // sonst rechnet Chrome die Koeffizienten für jede Probe neu
  return b
}

/**
 * Druck für die Kick: Auf jedem Schlag, auf dem ein Schlagzeug läuft, hebt es sich im Anschlag um so viele Dezibel. 0 schaltet es ab.
 * Grund (26.12., drei blinde Durchgänge durch sieben Räume): Nach dem ersten Schlag des Drops verschwand der Anschlag der Kick im rollenden Bass.
 * Gemessen in vier Räumen: Der Anschlag unter 100 Hz gewinnt 2 bis 3 dB, der Bass über ganze Takte 1,1 bis 1,9 dB, die Spitze bleibt unter -3,2.
 * Blind gegen 0 gehört: 7 zu 2 bei drei Mal gleich, KissKat und Rombus je 3 zu 0. Halb so stark (1,5 und 2,5) war es nicht zu hören, 2 zu 2 bei acht Mal gleich.
 * WEICHT: So viele Dezibel tritt im selben Augenblick alles andere zurück (Spur rest), damit der Anschlag frei steht. 0 schaltet es ab.
 * Verworfen: die Bassspur auf dem Schlag 3,5 dB zurücknehmen. Das änderte unter 100 Hz höchstens 0,1 dB, denn dort trägt die Schlagzeugspur fast alles.
 */
const DRUCK = 3, WEICHT = 7, VOR = .004, HALT = .08, ZURUECK = .06 // Sekunden: Beginn vor dem Schlag, so lange oben, Zeitkonstante der Rückkehr
/** Klingt dieses Deck auf diesem Schlag, nach allem, was schon geplant ist? */
const spielt = (deck, schlag) => deck.laeufe.some(l => l.ab <= schlag + 1e-6 && schlag < l.bis - 1e-6)
export class Kanal {
  constructor(ctx, uhr, ziel) {
    this.deck = new Deck(ctx, uhr)
    // Den freien Eingang und die bisher neutrale Glocke nur
    // in den Rest legen. Tiefen und Hand bleiben gemeinsam.
    const tief = biquad(ctx, 'lowshelf', 140), hoch = biquad(ctx, 'highshelf', 4200)
    this.restPegel = ctx.createGain()
    this.restFilter = biquad(ctx, 'peaking', 1050, .65)
    this.restPegel.connect(this.restFilter).connect(tief)
    // Spuren einzeln regelbar
    this.spur = {}
    this.druck = ctx.createGain(); this.weicht = ctx.createGain(); this.weicht.connect(this.restPegel)
    // Die vorhandene Trommelspur bleibt synchron. Nur ihr oberes
    // Ende öffnet sich an den von der Hand belegten Stellen.
    const blech = biquad(ctx, 'lowpass', ctx.sampleRate / 2)
    this.druck.connect(blech).connect(tief)
    this.blech = new Regler(blech.frequency, uhr, { exp: true })
    for (const [n, g] of Object.entries(this.deck.spur)) { g.connect(n === 'schlagzeug' ? this.druck : n === 'rest' ? this.weicht : tief); this.spur[n] = new Regler(g.gain, uhr) }
    const auf = this.auf = ctx.sampleRate / 2 // ganz offen heißt: der Filter tut nichts
    const hp1 = biquad(ctx, 'highpass', 10, STUFE1), hp2 = biquad(ctx, 'highpass', 10, STUFE2), tp1 = biquad(ctx, 'lowpass', auf, STUFE1), tp2 = biquad(ctx, 'lowpass', auf, STUFE2)
    this.pegelKnoten = ctx.createGain(); this.duckKnoten = ctx.createGain()
    tief.connect(hoch).connect(hp1).connect(hp2).connect(tp1).connect(tp2)
    // Mitte + Breite * (Stereo - Mitte). Bei Breite 1
    // läuft die Platte unverändert durch. Über 1 wird
    // nur die Differenz der Kanäle etwas stärker.
    const mitteMono = ctx.createGain(), stereo = ctx.createGain()
    mitteMono.channelCount = 1; mitteMono.channelCountMode = 'explicit'
    tp2.connect(mitteMono).connect(this.duckKnoten)
    tp2.connect(stereo).connect(this.duckKnoten)
    // Nach den Wiesenboxen und dem Abgriff für den Wurf, nur auf diesem Deck.
    const atem = ctx.createGain()
    this.atem = new Regler(atem.gain, uhr)
    this.duckKnoten.connect(this.pegelKnoten).connect(atem).connect(ziel)
    const mono = new Regler(mitteMono.gain, uhr, { wert: 0 }), seite = new Regler(stereo.gain, uhr)
    this.breite = (wert, schlag, dauer) => {
      mono.auf(1 - wert, schlag, dauer)
      seite.auf(wert, schlag, dauer)
    }
    this.tief = new Regler(tief.gain, uhr); this.hoch = new Regler(hoch.gain, uhr)
    this.pegel = new Regler(this.pegelKnoten.gain, uhr)
    const paar = (a, b, w) => { const x = new Regler(a.frequency, uhr, { exp: true, wert: w }), y = new Regler(b.frequency, uhr, { exp: true, wert: w }); return { auf: (v, s, d) => { x.auf(v, s, d); y.auf(v, s, d) }, folge: (v, t) => { x.folge(v, t); y.folge(v, t) }, get ziel() { return x.ziel } } }
    this.hochpass = paar(hp1, hp2, 10); this.tiefpass = paar(tp1, tp2, auf)
  }
  purBis(ab, bis, uhr) {
    this.pur = { ab, bis }
    // Der Mischer plant anderthalb Schläge vor. Die neue Ruhe kommt erst einen Schlag vorher.
    const t = Math.max(uhr.jetzt(), uhr.zeitFuer(ab) - VOR)
    for (const p of [this.druck.gain, this.weicht.gain]) {
      p.cancelScheduledValues(t)
      p.setTargetAtTime(1, t, .001)
    }
  }
  // Alle Ladewege öffnen das stille Deck vor dem Start.
  // Eine erneute Öffnung im Drop ändert den Abgleich nie.
  #stimmePlatte() {
    const s = this.deck.stueck
    const neu = s?.puffer?.rest && ABGLEICH.get(s.id) || NEUTRAL
    if (neu === this.abgleich) return
    this.abgleich = neu
    const [rest, mitte, hoch, pegel, mitteHz = 1050, guete = .65] = neu
    this.restPegel.gain.value = 10 ** (rest / 20)
    this.restFilter.type = hoch ? 'highshelf' : 'peaking'
    this.restFilter.frequency.value = hoch ? 4800 : mitteHz
    this.restFilter.Q.value = guete
    this.restFilter.gain.value = hoch || mitte
    this.duckKnoten.gain.value = 10 ** (pegel / 20)
  }
  /** Alle Spielregler auf Durchzug. */
  offen(schlag, dauer = 0) {
    this.#stimmePlatte()
    this.atem.auf(1, schlag, dauer)
    for (const s of Object.values(this.spur)) s.auf(1, schlag, dauer)
    this.tief.auf(0, schlag, dauer); this.hoch.auf(0, schlag, dauer)
    this.hochpass.auf(10, schlag, dauer); this.tiefpass.auf(this.auf, schlag, dauer)
    this.blech.auf(this.auf, schlag, dauer); this.breite(1, schlag, dauer)
  }
}

export class Mischer {
  constructor(ctx, uhr) {
    this.ctx = ctx; this.uhr = uhr
    this.summe = ctx.createGain()                    // Musik, geht in den Raum
    this.halle = ctx.createGain(); this.halle.connect(this.summe) // Fingerklänge und Effekte aus der Anlage
    this.dumpfKnoten = biquad(ctx, 'lowpass', ctx.sampleRate / 2)
    const vor = ctx.createGain(), kraft = ctx.createGain(); this.pult = new Griffe(ctx, uhr, vor, this.dumpfKnoten); const boden = biquad(ctx, 'lowshelf', 160); const frei = ctx.createGain()
    // Nur die Platte. Der Kanal der Finger und die Menge bleiben offen.
    // Das kurze Fenster für die eigenen Anschläge liegt im
    // Plattenweg. Es überschreibt weder Aufbau noch Soloregler.
    const fenster = ctx.createGain()
    this.dumpfKnoten.connect(boden).connect(kraft).connect(frei).connect(fenster)
    this.handklang208 = plattenhand208(this, fenster)
    this.fenster = new Regler(fenster.gain, uhr, { wert: 1 })
    this.frei = new Regler(frei.gain, uhr, { wert: 1 })
    this.boden = new Regler(boden.gain, uhr, { wert: 0 })  // Bauch der ganzen Musik, nur für den Aufstieg auf die höchste Kombostufe (kombolagen.js). Bei 0 tut er nichts
    this.kraft = new Regler(kraft.gain, uhr, { wert: 1 })  // Der Groove hält etwas zurück, damit der Drop Platz hat
    this.dumpf = new Regler(this.dumpfKnoten.frequency, uhr, { exp: true, wert: ctx.sampleRate / 2 })
    this.kanaele = [new Kanal(ctx, uhr, vor), new Kanal(ctx, uhr, vor)]
    for (const k of this.kanaele) { // hinter dem Spurregler, vor dem Druck der Kick
      const g = ctx.createGain(); k.deck.spur.schlagzeug.connect(g).connect(this.pult.clap)
      k.clap = new Regler(g.gain, uhr, { wert: 0 })
    }
    this.aktiv = 0
  }
  get vorn() { return this.kanaele[this.aktiv] }
  get hinten() { return this.kanaele[1 - this.aktiv] }
  tausche() { this.aktiv = 1 - this.aktiv }
  /** Falsche Taste: der Klang wird für einen Moment dumpf und geht von selbst wieder auf. */
  fehler() {
    if (this.musikfluss) return // Das Geräusch der falschen Taste bleibt separat.
    const t = this.uhr.jetzt(), p = this.dumpfKnoten.frequency
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t)
    p.setTargetAtTime(700, t, 0.02); p.setTargetAtTime(this.ctx.sampleRate / 2, t + 0.16, 0.12)
  }
  tick(bis) { for (const k of this.kanaele) k.deck.tick(bis); this.#clap(bis); this.#druecke(bis) }
  #clap(bis) {
    const ende = this.pult.bis.hall_clap, jetzt = this.uhr.schlagGeplant()
    if (!(ende > jetzt)) return
    const ab = Math.ceil(Math.max(this.pult.clapAb, jetzt))
    // Zwei und vier der laufenden Platte, auch nach einem Sprung. Ohne Partitur gilt das Raster.
    for (const k of this.kanaele) for (let s = Math.max(ab, (k.geklatscht ?? -Infinity) + 1); s <= bis && s < ende - 1; s++) {
      if (!spielt(k.deck, s)) continue
      const i = Math.round(k.deck.taktBei(s) * 16)
      if (i % 8 !== 4) continue
      k.geklatscht = s
      const p = this.partitur?.(k.deck.stueck?.id)
      if (p?.klatsche?.[i] < 3) continue // wie im Licht: unter einem Fünftel ist kein Anschlag
      // Bei gemeinsamer Kick erst hinter ihrem Klick aufmachen. Vor der nächsten Sechzehntel wieder zu.
      const vor = p?.kick?.[i] < 3 ? 0 : .025, pegel = k.pegel.bei(this.uhr.zeitFuer(s))
      k.clap.auf(Math.min(1, pegel), s + vor); k.clap.auf(0, s + .14, .06)
    }
  }
  #druecke(bis) {
    if (!DRUCK || this.musikfluss) return
    // Je Platte gezählt, und nur Schläge, auf denen sie wirklich spielt: Der Drop startet das Deck erst einen Schlag vorher. Vorher war die Eins da schon abgehakt, und ausgerechnet die erste Kick nach der Stille bekam keinen Druck
    for (const k of this.kanaele) for (let s = Math.max((k.gedrueckt ?? -1e9) + 1, Math.ceil(this.uhr.schlagGeplant() + .05)); s <= bis; s++) {
      if (!spielt(k.deck, s)) continue
      if (k.pur && s >= k.pur.ab && s < k.pur.bis) { k.gedrueckt = s; continue }
      const t = this.uhr.zeitFuer(s); k.gedrueckt = s; if (!(k.spur.schlagzeug.bei(t + .02) > .5)) continue
      const still = !spielt(k.deck, s - .125) // Auf der Eins nach der Stille treten nur die anderen zurück: Die Kick selbst noch 3 dB zu heben, ließ den Begrenzer bis zu 3 dB tiefer greifen (kl_runde23)
      for (const [p, um] of [[k.druck.gain, still ? 0 : DRUCK], [k.weicht.gain, -WEICHT]]) if (um) { p.setTargetAtTime(10 ** (um / 20), t - VOR, .0015); p.setTargetAtTime(1, t + HALT, ZURUECK) }
    }
  }
}

function plattenhand208(m, fenster) {
  const { ctx, uhr } = m
  const oben = biquad(ctx, 'highshelf', 2200), direkt = biquad(ctx, 'highshelf', 370)
  fenster.connect(oben).connect(direkt).connect(m.summe)
  const hoehen = new Regler(oben.gain, uhr), trocken = new Regler(direkt.gain, uhr)
  let echo, ende = -Infinity, leer = -Infinity, sperre = -Infinity
  function echoWeg215() {
  const ein=ctx.createGain(), aus=ctx.createGain()
  const sende=new Regler(ein.gain,uhr,{wert:0}), rueck=new Regler(aus.gain,uhr,{wert:0})
  // Vierpoliger Hochpass nur im Send. Keine Basskopie und keine Rückkopplung.
  let weg=fenster.connect(ein).connect(biquad(ctx,'highpass',275,STUFE1))
    .connect(biquad(ctx,'highpass',275,STUFE2))
  const zeiten=[]
  for(const [hz,pegel] of [[8800,.72],[5900,.50],[3700,.26]]){
    const delay=ctx.createDelay(1), laut=ctx.createGain()
    laut.gain.value=pegel
    weg=weg.connect(biquad(ctx,'lowpass',hz)).connect(delay)
    weg.connect(laut).connect(aus)
    zeiten.push(delay)
  }
  aus.connect(m.summe)
  return {sende,rueck,zeiten,aus}
}
  function akzent217(s) {
  const d=m.vorn?.deck, platte=d?.stueck
  if(!['stand-your-ground','asymmetric','nightshift'].includes(platte?.id) ||
     !d.laeuft || d.schleifen || uhr.wechselNach(s).some(x=>x<s+3.1))return null
  const p=platte.puffer, spuren=[p?.schlagzeug,p?.rest], sr=48000
  const von=Math.round(sr*(platte.erster+d.taktBei(s)*240/platte.bpm))
  const block=Math.round(sr*60/platte.bpm/64), n=50*block
  if(!Number.isInteger(von) || von<0 || !(n>0 && n<=52000) ||
     !spuren.every(a=>a?.sampleRate===sr && a.length>=von+n && a.copyFromChannel))return null

  // Zwei kurze Ausschnitte je Seite, keine Kopie eines ganzen Titels.
  // Anschläge in den Mitten bewerten, tiefe Kick und reines Zischen zurückstellen.
  const a=new Float32Array(n), b=new Float32Array(n), e=new Float64Array(50)
  for(let seite=0;seite<2;seite++){
    spuren[0].copyFromChannel(a,Math.min(seite,spuren[0].numberOfChannels-1),von)
    spuren[1].copyFromChannel(b,Math.min(seite,spuren[1].numberOfChannels-1),von)
    let tief=a[0]+b[0], breit=tief, i=0
    for(let j=0;j<e.length;j++){
      let quadrat=0
      for(const bis=i+block;i<bis;i++){
        const x=a[i]+b[i]
        tief+=.06*(x-tief)
        breit+=.51*(x-breit)
        quadrat+=(breit-tief)**2
      }
      e[j]+=quadrat/(2*block)
    }
  }
  return waehle217(e,block*platte.bpm/(sr*60))
}
function waehle217(e,schritt) {
  let beste=null, maximum=0
  for(let j=2;j<=37;j++){
    const davor=(e[j-2]+e[j-1])/2
    const kopf=(e[j]+e[j+1]+e[j+2]+e[j+3])/4
    let koerper=0
    for(let k=j+4;k<j+12;k++)koerper+=e[k]/8
    const wert=.55*kopf+.27*koerper+.45*Math.max(0,kopf-davor)
    if(wert>maximum){
      const rms=Math.sqrt((kopf+koerper)/2)
      // Leise Motive begrenzt stützen. Starke Anschläge behalten ihren Pegel.
      beste={ab:(j-2)*schritt,rms,faktor:Math.min(1.65,Math.max(1,.060/rms))}
      maximum=wert
    }
  }
  return beste?.rms>.001 ? beste : null
}
function werfen217(s,zeit,platz,punktiert) {
  const wahl=platz>=3.09 ? akzent217(s) : null
  if(!wahl){werfen215(s,zeit,platz,punktiert);return .20}
  echo ??= echoWeg215()
  const {sende,rueck,zeiten}=echo
  // Erst bei Bedarf und ausschließlich im leeren Echoweg. Vor dem nächsten
  // zulässigen Wurf ist die Mitte wieder erreicht, auch nach einem Abbruch.
  if(!echo.pan){
    const pan=ctx.createStereoPanner()
    echo.aus.disconnect(m.summe)
    echo.aus.connect(pan).connect(m.summe)
    echo.pan=new Regler(pan.pan,uhr)
  }
  echo.pan.auf(-.29,s+.05,.42)
  echo.pan.auf(.34,s+1.13,.34)
  echo.pan.auf(-.17,s+1.88,.34)
  echo.pan.auf(0,s+2.63,.18)

  // Den ersten Delay um genau den Vorlauf des gewählten Motivs kürzen.
  // Die Antwort bleibt bei 0,75 / 1,50 / 2,25 Schlägen ab dem Abschluss.
  const vor=uhr.zeitFuer(s+wahl.ab)-zeit
  zeiten.forEach((k,i)=>k.delayTime.setValueAtTime(punktiert-(i===0?vor:0),zeit))
  sende.auf(wahl.faktor,s+wahl.ab,.018)
  sende.auf(0,s+wahl.ab+.19,.19)
  echo.zu=s+wahl.ab+.38
  rueck.auf(1,s,.10)
  rueck.auf(0,s+2.52,.40)
  // Ein zusammenhängender Bogen im oberen Direktsignal, keine drei Pegelhübe.
  trocken.auf(-8,s+.065,.58)
  trocken.auf(-4.8,s+.99,.65)
  trocken.auf(-2.1,s+1.71,.56)
  trocken.auf(0,s+2.32,.56)
  ende=s+2.92
  leer=Math.max(uhr.zeitFuer(echo.zu)+3*punktiert-vor+.05,uhr.zeitFuer(s+2.82))
  return .065
}
function werfen215(s,zeit,platz,punktiert) {
  echo ??= echoWeg215()
  const {sende,rueck,zeiten}=echo
  for(const k of zeiten)k.delayTime.setValueAtTime(punktiert,zeit)
  const dauer=Math.min(3.05,platz), los=Math.min(.32,dauer-1)
  sende.auf(1,s,.014)
  sende.auf(0,s+.45,.15)
  echo.zu=s+.60
  rueck.auf(1,s,.10)
  rueck.auf(0,s+dauer-los,los)
  // Nur die oberen Lagen des Direktsignals antworten im Rhythmus der drei Würfe.
  // Vor dem ersten Wurf zurücknehmen, dazwischen wieder etwas öffnen.
  for(const [ab,db,rampe] of [[.20,-6,.53],[.97,-1,.32],[1.30,-4.5,.18],
                               [1.71,-.5,.30],[2.05,-2.5,.18],[2.46,0,.26]]){
    if(ab+rampe>dauer-los)break
    trocken.auf(db,s+ab,rampe)
  }
  trocken.auf(0,s+dauer-los,los)
  ende=s+dauer
  // Auch bei knapper Reserve bleiben alle gespeicherten Kopien bis zur Leerung gesperrt.
  leer=uhr.zeitFuer(echo.zu)+3*punktiert+.05
}
  // Eingeleitete Wechsel haben Vorrang. Auch ein Echo im Delay bleibt danach stumm.
  let beleg225=null, einsatz257=-Infinity
  function frei(e,vorgeplant=false,natuerlich=false) {
    let s = uhr.schlagGeplant()
    const ab = e?.ab ?? e?.schlag
    const grenze = Number.isFinite(ab) ? Math.max(s, ab) : s
    if(natuerlich&&!e?.eigen)einsatz257=Math.max(einsatz257,grenze)
    else sperre = Math.max(sperre, grenze + 1)
    if (s >= ende) return
    if((vorgeplant||natuerlich) && beleg225 && ende<=grenze-.04+1e-6)return
    if(beleg225&&((vorgeplant&&!e?.neuerRaum)||(natuerlich&&grenze-s<=1.33)))s=Math.max(s,grenze-.22)
    const dauer = Math.max(.025, Math.min(.18, grenze - s - .025, ende - s))
    hoehen.auf(0, s, dauer)
    trocken.auf(0, s, dauer)
    // Das kurze Sendefenster nie durch eine längere Abbruchrampe verlängern.
    if (echo && s + dauer < echo.zu) echo.sende.auf(0, s, dauer)
    echo?.rueck.auf(0, s, dauer)
    ende = s + dauer
    if(beleg225)beleg225.bis=Math.min(beleg225.bis,ende)
  }
  const tabu = ['halt', 'drop', 'uebergang', 'gehen', 'rast', 'ende']
  const griffe = ['echo', 'wurf', 'loop', 'dumpf', 'hoehen_weg', 'hoehen_da']
  return regie => {
    const { bus } = regie
    bus.hoere('moment', e => { if (tabu.includes(e.nach)) frei(e,e.nach==='uebergang'&&!e.neuerRaum) })
    bus.hoere('griff', e => { if (griffe.includes(e.name)) frei(e) })
    for (const name of ['tausch', 'uebergang', 'landung', 'einsatz']) bus.hoere(name, e => frei(e,name==='uebergang',name==='einsatz'&&Number.isFinite(e?.schlag)&&!e.neuerRaum))
    function offen208(art,bis,angebot257=false){
      if(art!=='echo' && art!=='hoehen')return false
      const s=uhr.schlagGeplant()
      if(s<sperre||s<ende||(!angebot257&&s<einsatz257+1)||s<regie.freiAb||regie.uebergang||regie.auslauf||
         tabu.includes(regie.moment)||m.pult.paar||griffe.some(name=>m.pult.bis[name]>s))return false
      const platz=Number.isFinite(bis)?bis-s-.04:Infinity
      if(art==='hoehen')return platz>=.65+warte257(s)
      const d=45/uhr.bpmBei(s)
      return platz>=1.25&&uhr.zeitFuer(s)>=leer&&d>0&&d<=1
    }
    // Beim Höhenfilter den Kick unverändert lassen. Ist die Rampe davor
    // zu kurz, setzt der Filter direkt hinter dem Einschwingvorgang ein.
    function warte257(s){
      const rest=einsatz257-s
      return rest<.69?Math.max(0,rest+.06):0
    }
    bus.pultmoeglich208=offen208
    function bestaetigt225(e,s,vor){
      e.gespielt208=true
      const ab=s+vor
      beleg225={art:e.art,schlag:s,ab,bis:ende,dauer:ende-ab,echoNach:.75-vor}
      e.klang225=beleg225
      bus.klang225=beleg225
    }
    bus.hoere('pultgriff208',e=>{
      if(!offen208(e?.art,e?.bis,e?.angebot257===true))return
      const s=uhr.schlagGeplant(),zeit=uhr.zeitFuer(s)
      const platz=Number.isFinite(e.bis)?e.bis-s-.04:Infinity
      if (e.art === 'hoehen') {
        if (platz < .65) return
        const vor=warte257(s),rest=einsatz257-s
        const dauer = Math.min(3.5, platz-vor, rest>=.69?Math.max(.65,rest-.04):Infinity), los = Math.min(1.35, dauer * .45)
        hoehen.auf(-13, s+vor, Math.min(.28, dauer * .25))
        hoehen.auf(0, s + vor + dauer - los, los)
        ende = s + vor + dauer
        bestaetigt225(e,s,vor)
        return
      }
      const punktiert = 45 / uhr.bpmBei(s)
      if (platz < 1.25 || zeit < leer || !(punktiert > 0 && punktiert <= 1)) return
      const rest=einsatz257-s
      if(e.kurz296||rest>0&&rest<1.29){
        // Eine kurze Antwort aus demselben Send. Bei knappem Abstand
        // punktierte Sechzehntel, sonst die gewohnte punktierte Achtel.
        // Der direkte Plattenweg und der tiefe Anschlag bleiben offen.
        echo ??= echoWeg215()
        const {sende,rueck,zeiten}=echo
        const kurz=e.kurz296||rest>=.62&&rest<1.06, faktor=kurz?.5:1
        const nach=.75*faktor, dauer=nach+(kurz?.19:.25)
        zeiten.forEach(k=>k.delayTime.setValueAtTime(punktiert*faktor,zeit))
        sende.auf(1,s,.014)
        sende.auf(0,s+.10,.09)
        echo.zu=s+.19
        rueck.auf(1,s,.08)
        rueck.auf(0,s+dauer-.11,.11)
        ende=s+dauer
        leer=uhr.zeitFuer(echo.zu)+3*punktiert*faktor+.05
        bestaetigt225(e,s,0)
        e.klang225.echoNach=nach
        e.klang225.antwort258=uhr.schlagFuer(zeit+punktiert*faktor)
        return
      }
      const vor225=werfen217(s,zeit,Math.min(platz,rest>0?Math.max(1.25,rest-.04):Infinity),punktiert)
      bestaetigt225(e,s,vor225)
      // Die erste Kopie liegt bei beiden Sendvarianten auf demselben Punkt.
      // Bei einem kürzeren Rückweg endet der Hinweis schon während „Taste“.
      e.klang225.antwort258=uhr.schlagFuer(zeit+punktiert)
    })
  }
}
