import {suchstand213} from "../../einstellungen.js"
import {darf as darf212} from '../kern/rechte.js'
const front212 = new URLSearchParams(suchstand213).get('front212')==='1'
function pegel212(N,L,s,dt,frei,fort){
  const z=L.zustand,m=z.moment
  const dunkel=s-z.wirkung?.get('dunkel')?.schlag
  const sonder=m==='aufbau'||m==='drop'||m==='rollen'
  if(!frei||z.ruht||z.frei||z.getragen||z.vier||z.handschluss||z.gipfel||
     z.schlaglicht||z.gipfelAb>=0||z.gross>0||L.fort||L.aus.blitz!=null||L.aus.pixel||
     (dunkel>=0&&dunkel<12)||L.anlage?.abend?.bild||
     (sonder&&(L.drops.e||L.anlage?.partitur?.gang))||
     (m==='aufbau'&&!(z.fortschritt>0))||
     !darf212('nah',L.belegt?.()??0)){
    N.pegel212=0
    return
  }
  if(!sonder&&m!=='groove'){
    N.pegel212=N.fahrt208||0
    return
  }
  const max=(N.sanft ? .31 : 1)*Math.min(1,fort)*Math.max(0,Math.min(1,L.saal))
  const alt=Math.min(max,N.pegel212||0)
  const ziel=max*(m==='aufbau' ? .45+.45*z.fortschritt : 1)
  N.pegel212=alt+(ziel-alt)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))/.60))
}
const traverse208 = new URLSearchParams(suchstand213).get('traverse208') === '1'
function freigabe208(N,L,s,dt,frei,fort) {
  const z=L.zustand, m=z.moment
  const normal=m==='einlass'||m==='ankommen'||m==='groove'||m==='klein'||m==='uebergang'
  const dunkel=s-z.wirkung?.get('dunkel')?.schlag
  if(!normal||!frei||z.ruht||z.frei||z.getragen||z.vier||z.handschluss||z.schlaglicht||
     z.gipfel||z.gipfelAb>=0||z.gross>0||L.fort||L.aus.blitz!=null||L.aus.pixel||
     (dunkel>=0&&dunkel<12)||L.anlage?.abend?.bild||
     N.koepfe[4].zielkraft||N.koepfe[5].zielkraft||N.koepfe[4].kraft||N.koepfe[5].kraft){
    N.fahrt208=0
    return
  }
  const f=m==='einlass' ? .60:m==='ankommen' ? .83:m==='klein' ? .56:1
  const max=(N.sanft ? .31:1)*Math.min(1,fort)*Math.max(0,Math.min(1,L.saal))
  const alt=Math.min(max,N.fahrt208||0), ziel=max*f
  const k=1-Math.exp(-Math.max(0,Math.min(.1,dt))/(ziel>alt ? .87:.42))
  N.fahrt208=alt+(ziel-alt)*k
}
const vorderlicht207 = new URLSearchParams(suchstand213).get('vorderlicht207') === '1'
function freigabe207(N, L, s, dt, frei, fort) {
  const z = L.zustand, m = z.moment
  const normal = m === 'einlass' || m === 'ankommen' || m === 'groove' || m === 'klein' || m === 'uebergang'
  const dunkel = s - z.wirkung?.get('dunkel')?.schlag
  if (!normal || !frei || z.ruht || z.frei || z.getragen || z.vier || z.handschluss ||
      z.schlaglicht || z.gipfel || z.gipfelAb >= 0 || z.gross > 0 || L.fort ||
      L.aus.blitz != null || L.aus.pixel || (dunkel >= 0 && dunkel < 12) ||
      L.anlage?.abend?.bild || N.koepfe[6].zielkraft || N.koepfe[7].zielkraft ||
      N.koepfe[6].kraft || N.koepfe[7].kraft) {
    N.vorne207 = 0
    return
  }
  // Kontinuierliche Blende beim Öffnen, auch wenn schon eine Platte läuft.
  // Sanft ab derselben Anzeige herunternehmen, nie in die Gegenrichtung springen.
  const faktor = m === 'einlass' ? .61 : m === 'ankommen' ? .84 : m === 'klein' ? .65 : 1
  const grenze = N.sanft ? .31 : 1
  const soll = faktor * grenze * Math.min(1, fort) * Math.max(0, Math.min(1, L.saal))
  const alt = Math.min(grenze, N.vorne207 || 0)
  const k = 1 - Math.exp(-Math.max(0, Math.min(.1, dt)) / (soll > alt ? .72 : .34))
  N.vorne207 = Math.min(fort * grenze, alt + (soll - alt) * k)
}
/**
 * Die vorderen Geräte stehen das ganze Set über hier.
 * Bühnenachsen in Metern. Die Kamera blickt nach -Z.
 * Immer paarweise, gerade links, ungerade rechts.
 * 0 am Pult, 2 am Turm, 4 Boden, 6 und 8 Traverse.
 */
const paar = (x, h, tiefe) => [[-x, h, -tiefe], [x, h, -tiefe]]
export const ORTE = {
  rombus: [
    ...paar(3.42, 1.52, 2.26), ...paar(4.14, 2.22, 6.64),
    ...paar(3.57, .41, 5.84), ...paar(3.8, 5.45, -.62),
    ...paar(1.58, 5.45, -.62)
  ],
  berghall: [
    ...paar(3.65, 1.44, 2.45), ...paar(4.42, 2.21, 7.12),
    ...paar(4.08, .45, 6.48), ...paar(4.46, 8.36, -.78)
  ]
}
const kalt = [.59, .775, 1], weiss = [.96, .985, 1]
const beton = [1, .51, .21]
const HOEHEN = [0, .13, .29, .16]
const SCHALTUNG = [0, 1, 1, 2, 0, 2]
const still = new Set(['pult', 'tafel', 'bildschirm'])
const satt = x => Math.max(0, Math.min(1, x))
const weich = x => { x = satt(x); return x * x * (3 - 2 * x) }
const fenster = (s, a, b, zeit) => weich((s - a) / zeit) * weich((b - s) / zeit)
const rest = (s, n) => s - n * Math.floor(s / n)
const schritt = (x, ziel, weg) => x + Math.max(-weg, Math.min(weg, ziel - x))

function kopf(ort, i) {
  const x = ort[0] < 0 ? 1 : -1
  const ziel = [x * .9, i < 2 ? 1.66 : i < 4 ? 2.22 : 4.2, i < 2 ? -4 : -14]
  return {
    ort, ziel, soll: [...ziel], farbe: [0, 0, 0], winkel: .02,
    weich: .05, schein: 0, gobo: -1, unschaerfe: 0, drehung: 0,
    kraft: 0, zielkraft: 0, ton: kalt, seite: x
  }
}

/** Die Auswahl liegt vor den beiden Blitzwächtern. */
export class Nahlicht {
  constructor(raum) {
    this.name = raum.name
    this.stahl = raum.name === 'berghall'
    this.koepfe = ORTE[raum.name].map(kopf)
    this.saal = []
    this.wand = []
    this.oben = 3 * raum.gruppen.findIndex(g => g.rolle === 'oben')
    this.pult = 3 * raum.gruppen.findIndex(g => g.rolle === 'pult')
    raum.gruppen.forEach((g, i) => {
      if (!still.has(g.rolle)) this.saal.push(3 * i)
      if (this.stahl && (g.rolle === 'oben' || g.rolle === 'unten')) this.wand.push(3 * i)
    })
    this.worte = this.anteil = this.fertig = this.nr = 0
    this.phrase = this.naechste = 0
    this.links = 0
  }

  moment(z, anfang) {
    if (z.moment === 'groove') {
      this.phrase = this.naechste
      this.naechste++
    }
    if (z.moment === 'aufbau') {
      this.worte = anfang?.worte ?? 0
      this.anteil = satt(anfang?.anteil ?? 0)
      this.fertig = satt(anfang?.fertig ?? 0)
      this.links = this.nr % 2
      this.gesetzt = false
      this.anschlag = null
      if (anfang?.hand) this.griff(anfang.hand)
    }
    if (z.moment === 'drop') {
      this.nr++
      this.gekreuzt = false
    }
  }

  griff(hand) {
    if (this.stahl) this.letzte = hand
    if (this.gesetzt) return
    this.links = hand === 'l' ? 0 : 1
    this.gesetzt = true
  }

  wort(f = this.anteil) {
    this.worte++
    this.fertig = Math.max(this.fertig, satt(f))
  }

  /** Die Pultlampe beleuchtet die zugewandte Wange.
   * Maßgeblich ist die Farbe nach beiden Wächtern.
   * Hinter der zweiten Reihe ist das Pult zu weit weg. */
  vomPult(m, L, w, blende, lampen) {
    if (m.tiefe >= 5.7 || !(blende > .05)) return
    const o = this.pult
    const hellste = o < 0 ? 0 : Math.max(w[o], w[o + 1], w[o + 2])
    const an = Math.min(1, 1.3 * hellste)
    const reihe = weich((5.7 - m.tiefe) / 1.5)
    const nah = reihe / Math.max(.6, blende)
    if (this.kreuz && lampen && !this.sanft) {
      // Auf der Eins bleibt die Beleuchtung des Gesichts
      // aus dem Lichtbuch stehen. Nur die Wand fährt ein.
      const erhalt = 1 + reihe * (this.stahl ? .86 : .66) * (1 / Math.max(.20, this.restlicht) - 1)
      for (let r = 0; r < 24; r += 4) {
        L[r] *= erhalt
        L[r + 1] *= erhalt
        L[r + 2] *= erhalt
      }
    }
    const p = this.gesicht * an * nah
    const innen = m.x < 0 ? 0 : 4
    for (let c = 0; c < 3; c++) {
      // Auf der Pultseite bleibt der Ton der Pultlampe.
      const ton = hellste > 0 ? w[o + c] / hellste : 0
      const hell = p * (.68 * (this.stahl ? kalt[c] : weiss[c]) + .32 * ton)
      L[16 + c] = Math.max(L[16 + c], hell * .63)
      L[innen + c] = Math.max(L[innen + c], hell)
      L[8 + c] = Math.max(L[8 + c], hell * .36)
    }
    // Zwei seitliche Austritte am Pult. Sie hängen an
    // den geprüften Blenden des Kreuzes. Die engere
    // Lichtkante auf der Haut rechnet der Shader.
    if (!this.kreuz || !lampen) return
    for (let i = 0; i < 2; i++) {
      if (!lampen[i]) continue
      const k = this.koepfe[i], farbe = lampen[i].colour
      const x = (m.x - k.ort[0]) * k.seite, z = m.tiefe + k.ort[2]
      if (x <= 0 || z < 0) continue
      const seite = i ? 0 : 4
      const weg = weich(x / .85) * weich((7.9 - x) / 2.2) / (1 + .046 * x * x + .21 * z * z)
      const f = this.kreuz * nah * weg * (i && this.stahl ? .72 : 1) / 260
      for (let c = 0; c < 3; c++) {
        const licht = f * (c === 0 ? farbe.x : c === 1 ? farbe.y : farbe.z)
        L[seite + c] += licht
        L[8 + c] += .15 * licht
        L[16 + c] += .105 * licht
      }
    }
  }

  // Das warme Oberlicht hängt rechts. Sein Streiflicht
  // bleibt an den Wangen, wenn das Kreuz zugeht.
  vonOben(m, L, w, blende) {
    if (this.oben < 0 || !(this.warm > 0) || m.tiefe >= 5.7 || !(blende > .05)) return
    const abstand = 1 + .048 * (3.4 - m.x) ** 2
    const weg = weich((5.7 - m.tiefe) / 1.65) / (abstand * Math.max(.65, blende))
    for (let c = 0; c < 3; c++) {
      const rot = Math.min(this.warm * beton[c], w[this.oben + c])
      const licht = (this.sanft ? 19 : 27) * weg * rot
      L[c] += licht
      L[8 + c] += licht * .33
      L[16 + c] += licht * .14
    }
  }

  /** Ziele in Metern. Das Vorzeichen kommt vom Gerät. */
  stelle(i, x, h, tiefe, kraft, winkel, ton = weiss) {
    const k = this.koepfe[i]
    k.soll[0] = k.seite * x
    k.soll[1] = h
    k.soll[2] = -tiefe
    k.zielkraft = kraft
    k.winkel = winkel
    k.ton = ton
  }

  groove(b, sanft) {
    const st = this.stahl
    const n = this.phrase + Math.floor(b / 32), t = rest(b, 32)
    this.naechste = Math.max(this.naechste, n + 1)
    // Auch nach einem kurzen Groove zählt die nächste
    // Phrase weiter. Zwischen zwei Bahnen liegen 2 oder 3.
    const platz = rest(n, 5)
    if (platz !== 0 && platz !== 2) return
    const nr = 2 * Math.floor(n / 5) + (platz === 2 ? 1 : 0)
    const seite = (Math.floor(nr / 4) + nr + this.nr) & 1
    const ton = st ? kalt : weiss
    const an = fenster(t, 0, st ? 18 : 13, 1.8)
    const gang = weich(t / (st ? 16 : 12))
    if (rest(nr, 8) === 1) {
      // Alle zwanzig Phrasen am Auge vorbei.
      this.stelle(2 + seite, -.72 + 1.34 * weich((t - 21) / 8), 1.78, 0,
        98 * fenster(t, 20, 30, 2), sanft ? .018 : .014, ton)
    } else if (rest(nr, 4) === 0) {
      this.stelle(3 - seite, 2.8, this.koepfe[3 - seite].ort[1], 9.3 + gang * 2.4,
        fenster(t, 0, 16, 2.4) * 112, st ? .031 : .013, ton)
    } else if (rest(nr, 4) === 3) {
      this.stelle(4 + seite, -3.2 + 2.7 * gang, st ? 10 : 8.4,
        17 + 3 * gang, an * 274, st ? .043 : .019, ton)
    } else {
      const nah = st ? 0 : 1 - weich(t / 6)
      this.stelle(seite, .25, 1.62 + .18 * gang + .34 * nah, 3.64 + .86 * gang - .76 * nah,
        an * (st ? 158 : 134), st ? .044 : .021, ton)
    }
    this.restlicht = 1
  }

  aufbau(f, licht, schlag) {
    // Der Anschlag öffnet die Blende. Das Wort rastet ein.
    // Es gibt weder ein Zeitfenster noch einen Rückweg.
    const neu = f > this.anteil
    this.anteil = Math.max(this.anteil, satt(f))
    const p = this.anteil, n = this.worte, l = this.links
    // Ein Teil der Öffnung wartet auf das Wortende.
    // Selbst ein langes Wort trägt die Lampe weiter.
    const ende = Math.max(this.fertig, p - .12)
    const q = .34 * p + .52 * ende + .14 * n / (n + 4)
    const schub = HOEHEN[rest(n, 4)]
    const an = n || p > 0 ? 1 : 0
    this.restlicht = 1 - .55 * (.36 * p + .64 * ende)
    if (this.stahl) {
      // Vor dem ersten Wort gibt die Hand den nahen Lichtsaum weiter.
      // Nur tatsächlicher Schreibfortschritt setzt ihn neu. Die erste
      // Hand bleibt für die spätere große Diagonale gespeichert.
      let seite = l, saum = 1
      const z = licht.zustand
      if (z.handlicht && licht.mitPlan && !n && this.gesetzt && p > 0 && !z.handschluss) {
        if (neu || !this.anschlag) {
          const ab = Math.max(z.seit, z.hand[this.letzte])
          this.anschlag = { seite: this.letzte === 'r' ? 1 : 0, ab }
        }
        seite = this.anschlag.seite
        const alter = licht.uhr.zeitFuer(schlag) - licht.uhr.zeitFuer(this.anschlag.ab)
        // Der Stellweg der Köpfe begrenzt schon den Anstieg.
        // Nach 365 ms steht nur noch die schmale Grundspur.
        saum = .095 + .65 * (1 - weich((alter - .105) / .26))
      }
      this.stelle(seite, .45, 1.6 + .27 * q + schub * .36, 3.85 + .8 * p,
        saum * an * (84 + 228 * q), .034 + .013 * q, kalt)
      this.stelle(5 - l, -3.35 + 2.25 * q, 8.5 + 6.4 * q + schub * 2, 22.8,
        530 * weich((q - .13) / .69), .028 + .016 * q)
      this.stelle(6 + l, -2.72 + .52 * q, 1.5 + schub, 5.9,
        420 * weich((q - .55) / .44), .024, kalt)
    } else {
      // Eine Seite wächst. Die andere wartet auf die Eins.
      // Dieser bleibt bis zum letzten Wort vor den Köpfen.
      // Die schräge Bahn von oben trifft die Gesichter.
      this.stelle(l, .38, 1.89 + .065 * ende + .08 * schub, 2.85 - .12 * ende,
        an * (90 + 172 * q), .019 + .006 * q)
      this.stelle(2 + l, 6.35, 2.22, 15.92 + .4 * schub,
        207 * weich((q - .07) / .38), .014, kalt)
      this.stelle(4 + l, -.3 + q * 1.6, 7.75 + 2 * q, 18.4 + 3 * schub,
        440 * weich((q - .2) / .39), .018)
      this.stelle(6 + l, -1.32 + schub, 1.64, 4.12,
        316 * weich((q - .36) / .36), .017, kalt)
      this.stelle(8 + l, 2.54 - .7 * q + schub, 3.92, 12,
        470 * weich((q - .59) / .34), .012)
    }
    for (const k of this.koepfe) if (k.zielkraft > 0) {
      k.zielkraft *= .76 + .31 * ende * ende
      k.winkel *= .9 + .18 * ende
    }
  }

  drop(b, sanft) {
    const st = this.stahl
    const ende = st ? 8 : 6
    const an = (sanft ? weich(b / 1.6) : 1) * weich((ende - b) / (sanft || st ? 2 : .38))
    const w = weich(b / ende)
    this.oeffnung798 = w
    const takt = Math.floor(b)
    const wechsel = SCHALTUNG[takt] ?? 2
    const seite = this.gesetzt ? this.links : (this.nr - 1) & 1
    const raum = weich((b - .08) / (st ? 3.65 : 3.1))
    const grund = sanft ? .70 : st ? .13 : .27
    this.restlicht = grund + (1 - grund) * raum
    if (an > 0) this.gekreuzt = true
    this.kreuz = (sanft ? .8 : st ? 3.15 : 2.5) * (1 - (st ? .33 : .59) * raum)
    for (let i = 0; i < 2; i++) {
      if (st) {
        // Die zwei Höhen ziehen langsam auseinander.
        this.stelle(i, 2.15, 2.23 + .26 * w, 5.26 + w,
          an * (i === seite ? 202 : 164), .067, kalt)
        if (i === seite) this.stelle(4 + i, 3.7 - 2.3 * w, 14.9, 30.15 - w,
          an * 660, .033)
        else this.stelle(6 + i, -2.25 - 1.15 * w, 1.65, 5.92 + w * 2.6,
          an * 540, .024, kalt)
      } else {
        const a = sanft ? w * 1.8 : wechsel
        const offen = (i === seite ? 1 : -1) * (this.nr % 3 - 1)
        // Die Eins steht vor der Reihe. Danach dürfen
        // die Gesichter und Hände das Kreuz aufschneiden.
        const zurReihe = weich(a)
        const ziel = 3.14 + (2.36 + .42 * a) * zurReihe
        this.stelle(i, 2.28, 2.24 + a * .14 + .055 * offen, ziel,
          an * 154, .065 + .013 * w, kalt)
        this.stelle(4 + i, 3.4 - a * 1.25, 9.86, 19.2 + 1.3 * offen,
          an * 505, .014, kalt)
        this.stelle(6 + i, -1.32 - .19 * a, 1.62 + .09 * offen, 4.26 + .54 * a,
          an * 302, .014)
        if (sanft || wechsel === 2) this.stelle(2 + i, 3.4, 2.22, 12.8,
          an * 168, .012, kalt)
        else if (wechsel === 0) this.stelle(8 + i, 3.05, 4.26, 13.4,
          an * 285, .027, kalt)
      }
    }
  }

  aus() {
    if(front212)this.pegel212=0
    if(traverse208)this.fahrt208=0
    if(vorderlicht207)this.vorne207=0
    this.gesicht = this.warm = this.kreuz = 0
    for (const k of this.koepfe) {
      k.kraft = k.zielkraft = 0
      k.farbe.fill(0)
    }
  }

  bild(licht, schlag, dt) {
    const z = licht.zustand, aus = licht.aus, m = z.moment
    const b = Math.max(0, schlag - z.seit)
    const sanft = !licht.voll
    const zurueck = sanft && this.sanft === false
    this.sanft = sanft
    const aufbau = m === 'aufbau', drop = m === 'drop'
    const P = this.stahl && licht.anlage?.partitur
    const eingang = drop && P?.gang && !z.schlaglicht
    const filter = aufbau && (P?.vorEins || P?.gang) && !z.schlaglicht
    // Das Schlaglicht schaltet die Köpfe erst nach diesem
    // Schritt aus. Zwischen zwei Treffern läuft der Weg weiter.
    const salve = !!aus.schlaglicht || drop && (licht.drops.e?.strobo || aus.blitz != null || aus.pixel)
    const stoss = z.wirkung?.get('strobo')?.schlag
    const blitzwort = !aufbau && licht.voll && schlag >= stoss && schlag < stoss + 4
    const fort = licht.anlage?.strahlen ?? 1
    const schwarz = drop && licht.drops.e?.name === 'Schwarz auf die Eins' && schlag - z.letzterDrop < 8
    const frei = !salve && !blitzwort && !schwarz && !(aufbau && licht.anlage?.lampe)
      && !(this.stahl && z.gross > 0) && fort > 0 && z.raum !== 'weg' && licht.saalZiel > .1
    this.restlicht = 1
    this.kreuz = this.warm = 0
    for (const k of this.koepfe) k.zielkraft = 0
    if (frei && aufbau) this.aufbau(z.fortschritt || 0, licht, schlag)
    const abEins = Math.max(0, schlag - z.letzterDrop)
    // Beim dunklen Gang bleibt das weiße Pultkreuz aus.
    // Die Wangen behalten das Streiflicht vom Pult.
    if (frei && drop && !eingang) this.drop(abEins, sanft)
    if (salve || !(drop || m === 'rollen')) this.gekreuzt = false
    // Beim Wechsel ins Rollen bleibt die Treppe an.
    // Auch nach einer kurzen Dropzeile zählt dieselbe Eins.
    if (frei && this.stahl && this.gekreuzt && aus.blitz == null && !aus.pixel) {
      this.warm = (sanft ? .022 : .089) * weich(abEins / 2.6) * weich((20 - abEins) / 5)
    }
    if (frei && m === 'groove' && !z.ruht && schlag - z.letzterDrop > 12) this.groove(b, sanft)
    let an = false
    const bild = frei && licht.anlage?.abend?.bild
    if (bild) bild.stelle(licht, this)
    if(vorderlicht207)freigabe207(this, licht, schlag, dt, frei, fort)
    if(traverse208)freigabe208(this, licht, schlag, dt, frei, fort)
    if(front212)pegel212(this,licht,schlag,dt,frei,fort)
    const pegel = (sanft ? .31 : 1) * fort
    for (const k of this.koepfe) {
      const bis = k.zielkraft * pegel
      if (zurueck || sanft && drop) k.kraft = Math.min(k.kraft, bis)
      const wartet = aufbau && z.ruht && frei && !zurueck && fort === 1
      const weichAn = sanft || this.stahl && aufbau
      const sofortAus = !frei || m === 'halt' || !(aufbau || drop || m === 'groove' || bild && m === 'rollen')
      const leer = k.kraft < .005
      if (!wartet && (leer || !weichAn || bild)) {
        for (let j = 0; j < 3; j++) k.ziel[j] = k.soll[j]
      } else if (!wartet && bis > 0) {
        // Nur den Weg zum gesetzten Ziel glätten.
        // Gleicher Winkel, auch bei Zielen an der Decke.
        const distanz = Math.max(1, Math.abs(k.soll[2] - k.ort[2]) / 5)
        const v = (aufbau ? (sanft ? .26 : .48) * distanz : .9) * dt
        for (let j = 0; j < 3; j++) k.ziel[j] = schritt(k.ziel[j], k.soll[j], v)
      }
      if (!wartet) k.kraft = sofortAus ? 0 : weichAn ? schritt(k.kraft, bis, dt * (sanft ? 88 : 485)) : bis
      if (k.kraft < .005) k.kraft = 0
      const ton = filter ? P.platte?.farben[k.seite < 0 ? 1 : 0] ?? kalt : k.ton
      for (let j = 0; j < 3; j++) k.farbe[j] = ton[j] * k.kraft * licht.saal
      k.weich = sanft ? .38 : this.stahl ? .085 : .045
      if(drop&&this.kreuz>0&&(k===this.koepfe[0]||k===this.koepfe[1]))k.weich=sanft ? .72 : .62
      if (k.kraft) an = true
    }
    const aktiv = an || frei && (aufbau || drop && sanft && schlag === z.letzterDrop)
    // Das Pult bleibt auch in den leeren Phrasen an.
    // Keine Blende wechselt mit der seltenen Fahrt.
    this.gesicht = frei && m === 'groove' && !z.ruht ? (this.stahl ? .29 : .25)
      : aktiv ? (aufbau ? .155 : .26) : frei && eingang ? .26 : 0
    if (!aktiv) this.kreuz = 0
    if (!aktiv && !this.warm) return null
    // Die Farbe bleibt im Lichtbuch. Alle drei Kanäle
    // gehen zusammen zurück. Auf der Eins zuerst das
    // Kreuz, noch im ersten Takt der volle Saal.
    const w = aus.werte, f = this.restlicht
    if (f < 1) for (const i of this.saal) {
      w[i] *= f
      w[i + 1] *= f
      w[i + 2] *= f
    }
    if (this.warm > 0) for (const i of this.wand) {
      for (let c = 0; c < 3; c++) w[i + c] += beton[c] * this.warm * licht.saal
    }
    return aktiv ? this : null
  }
}
