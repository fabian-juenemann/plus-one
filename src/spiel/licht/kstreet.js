/**
 * Lichtbuch K-Street. Goldene Stunde, dann übernimmt das Neon.
 * Regel: Tagsüber gehört der Raum der Sonne, nachts den Schildern. Volles Licht gibt es nur, wenn es vorher dunkel war.
 */
import { F, mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { Zuege } from './zuege.js'
import { ZUEGE_KSTREET } from './zuege_kstreet.js'

const SCHILDFARBEN = [F.neonrosa, F.neontuerkis, F.neonorange, F.neonblau, F.weiss, F.neongruen, F.neonviolett, F.neongelb]
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }

/** Grundhelligkeit je Moment: [Laternen, Ketten, Neon oben, Schilder, Fenster, Strahler, Kugel, Nebel] */
const BILD = {
  einlass: [0, 0, 0, 0, 0, 0, 0, .7],
  ankommen: [.75, .8, .12, .5, .8, 0, .15, .25], groove: [.55, .6, .38, .75, .6, .25, .25, .35], klein: [.30, .5, .06, .55, .5, .1, .1, .4],
  break: [.10, .10, 0, .10, .14, .55, .5, .6], aufbau: [.05, .03, 0, .06, .06, .2, .1, .75], halt: [0, 0, 0, 0, 0, 0, 0, .8],
  drop: [.35, .5, 1, 1, .35, 1, 1, .62], rollen: [.30, .4, .8, .9, .45, .6, .35, .7], uebergang: [.5, .5, .35, .7, .6, .3, .2, .45]
}

const schild = (seite, tiefe, farbe) => ({ rolle: 'schild', seite, tiefe, farbe, flaeche: .06 })
/** Welche gerechnete Lampengruppe welche Rolle spielt. flaeche: grob geschätzter Anteil am Bild, für den Blitzschutz. */
const ROLLEN = [
  [/^sonne/, { rolle: 'sonne', flaeche: .6, traege: true }], [/^himmel_nacht/, { rolle: 'nacht', flaeche: .7, traege: true }], [/^himmel/, { rolle: 'abend', flaeche: .7, traege: true }],
  [/^laternen_vorn/, { rolle: 'laternen', tiefe: .2, flaeche: .4, traege: true }], [/^laternen/, { rolle: 'laternen', tiefe: .8, flaeche: .25, traege: true }], [/^lichterkette/, { rolle: 'ketten', flaeche: .4, traege: true }],
  [/^neon_oben_1/, { rolle: 'neon_oben', tiefe: 0, flaeche: .5 }], [/^neon_oben_2/, { rolle: 'neon_oben', tiefe: .33, flaeche: .4 }], [/^neon_oben_3/, { rolle: 'neon_oben', tiefe: .66, flaeche: .25 }], [/^neon_oben/, { rolle: 'neon_oben', tiefe: 1, flaeche: .2 }],
  [/^fenster_links/, { rolle: 'fenster', seite: 'l', flaeche: .2, traege: true }], [/^fenster/, { rolle: 'fenster', seite: 'r', flaeche: .2, traege: true }],
  [/tee/, schild('l', .1, [.25, 1, .55])], [/mond/, schild('l', .2, [.40, .68, 1])], [/pfeil/, schild('l', .5, [1, .45, .08])], [/bad/, schild('l', .7, [.8, .92, 1])], [/ente/, schild('l', .8, [1, .7, .1])],
  [/nudeln/, { ...schild('r', .1, [1, .82, .60]), kasten: true }], [/schluessel/, { ...schild('r', .1, [1, .78, .30]), kasten: true }], [/fisch/, schild('r', .2, [.15, .75, 1])], [/offen/, schild('r', .5, [1, .18, .12])], [/teigtaschen/, schild('r', .7, [1, .82, .60])], [/schuhe/, schild('r', .8, [1, .8, .52])],
  [/^kugel_licht/, { rolle: 'kugellicht', flaeche: .12 }], [/^lampions/, { rolle: 'lampions', flaeche: .4 }], [/^drop_vorn/, { rolle: 'dropvorn', flaeche: .5, traege: true }], [/^hoftor/, { rolle: 'hoftor', flaeche: .2, traege: true }],
  [/^pultlicht/, { rolle: 'pult', flaeche: .2 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .05 }], [/^tafel/, { rolle: 'tafel', flaeche: .3 }], [/^tor/, { rolle: 'tor', flaeche: .15, traege: true }]
]

export const kstreet = {
  gegenlicht:z=>an2338&&frei2338(z)?z.nuance2338??null:null,
  gesicht: 1.2, // So viel Mal das Lampenlicht aus dem Groove bekommen die Leute im Drop mindestens (vermittler.js), unter dunklen Dropformen gut die Hälfte davon
  grosseNoten: true, // ein Ladenschild beleuchtet seine halbe Hauswand
  rollen: ROLLEN,
  beginne(z, licht) {
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.farbfolge = 0
    z.farben = licht.gruppen.map((g, i) => g.farbe ?? SCHILDFARBEN[i % SCHILDFARBEN.length])
    z.aufglimmen = licht.gruppen.map(g => g.rolle === 'schild' ? .15 : 1)
    z.links = licht.gruppen.map((g, i) => i).filter(i => licht.gruppen[i].rolle === 'schild' && licht.gruppen[i].seite === 'l')
    z.rechts = licht.gruppen.map((g, i) => i).filter(i => licht.gruppen[i].rolle === 'schild' && licht.gruppen[i].seite === 'r'); z.welchesL = 0; z.welchesR = 0; z.note = licht.gruppen.map(() => -99); z.notenkraft = licht.gruppen.map(() => 1); z.motivSchlag = -99
    z.zuege = new Zuege(licht, ZUEGE_KSTREET)
  },
  moment(z, e) { if (z.plattenRuhe ? (e.von ?? z.vorher) === 'uebergang' : e.nach === 'drop' || e.nach === 'rollen' || e.von === 'uebergang') z.farbfolge++; if (e.nach === 'halt') z.vorHalt = z.seit; if (e.nach === 'drop') z.gipfelAb = e.gipfel ? e.schlag : -1; if (e.nach === 'uebergang' || e.nach === 'gehen') z.gipfelAb = -1 },
  /** Jedes Wort zündet einen Laden. Linke Hand links, rechte Hand rechts. */
  schild(z, e) {
    const links = z.hand.l > z.hand.r, liste = links ? z.links : z.rechts; if (!liste.length) return
    const i = liste[(links ? z.welchesL++ : z.welchesR++) % liste.length]; z.schilder[i].zuletzt = e.schlag; z.schilder[i].staerke = e.sauber ? 1 : .55
    z.aufglimmen[i] = Math.min(1, z.aufglimmen[i] + .3)
  },
  /** Jede Note des Motivs hat ihr Schild: tiefe links, hohe rechts. */
  motiv(z, n) { z.motivSchlag = n.schlag; const l = [...z.links, ...z.rechts]; if (!l.length) return; const i = l[Math.min(l.length - 1, Math.round(n.stufe / 8 * (l.length - 1)))]; z.note[i] = n.schlag; z.notenkraft[i] = n.kraft },
  bild(z, s, setze, licht, t, dt) {
    const tiefe2338=an2338&&frei2338(z)?atem2160(z,s):0
    const k2160=an2160?atem2160(z,s):.12*tiefe2338
    if(an2338){
      if(!frei2338(z))z.letzterBreak2160=0
      z.nuance2338=tiefe2338>0?{reihen:[1-.40*tiefe2338,1-.34*tiefe2338,1-.16*tiefe2338]}:null
    }
    // Treibt der Aufbau, läuft die Kick weiter: Das Licht geht nicht aus, es zieht sich mit jedem Buchstaben auf das Neon zusammen
    // Die Glühlampen brauchen Nachlauf. Der halbe Weg ist vor dem letzten
    // Viertel erreicht, während die Bewegungen der einzelnen Leuchten weiterlaufen.
    const treibt = z.moment === 'aufbau' && z.art === 'treibend', legt = z.moment === 'uebergang', eng = treibt ? z.fortschritt ** 2 : legt ? .5 * weich(z.fortschritt / .70) : 1, m = z.mischung // auch der Plattenwechsel zieht sich zusammen, halb so weit
    const ziel = treibt || legt ? (BILD[z.moment === 'uebergang' ? 'uebergang' : 'groove'] ?? BILD.groove).map((g, i) => g + (BILD.aufbau[i] - g) * eng) : BILD[z.moment] ?? BILD.groove
    // Dunkel wird es schnell genug zum Erschrecken nie: Break atmet aus, Drop ist sofort da
    const tempo = z.moment === 'drop' ? 1e-6 : z.moment === 'halt' ? .05 : z.moment === 'break' ? 1.6 : .9
    for (let i = 0; i < 8; i++) m[i] += (ziel[i] - m[i]) * (1 - Math.exp(-dt / tempo))
    const [lat, ket, neon, sch, fen, str, kug, neb] = m, n = z.nacht, tag = 1 - weich(n * 1.25), dunkel = z.moment === 'halt' ? 0 : 1
    const schlag = s - Math.floor(s), takt = ((s % 4) + 4) % 4, seitDrop = s - z.letzterDrop, f = z.fortschritt
    const ruhig = z.ruht ? .5 : 1, T = z.tausch, luft = s >= T.ab && s < T.schlag ? 1 - .55 * weich((s - T.ab) / 1.5) : 1, neu = s - T.schlag, w = name => { const x = z.wirkung.get(name); return x ? { alt: s - x.schlag, k: x.staerke } : null }
    const lichtAus = w('dunkel'), dimm = lichtAus && z.moment !== 'drop' && z.moment !== 'rollen' ? 1 - .85 * lichtAus.k * huelle(Math.max(0, lichtAus.alt - 4), 6) : luft
    // Die Neonröhren dürfen die Farben wechseln. Das Tageslicht bleibt draußen stehen.
    const buntZiel = z.gipfelAb >= 0 ? 0 : z.moment === 'drop' ? 1 : z.moment === 'rollen' ? .88 : 0; z.bunt = (z.bunt ?? 0) + (buntZiel - (z.bunt ?? 0)) * (1 - Math.exp(-dt / (z.moment === 'drop' ? 1e-6 : 2.5)))
    const bunt = z.bunt, nn = n + (1 - n) * .8 * bunt

    // Nach dem Schlag der Eins tritt der Raum zurück, und die Strahlen stehen davor. Blieb alles hell, sah man im Drop keinen einzigen Strahl (Prüfbild 25.12.). Der Gipfel behält alles
    const tief = z.tief = z.gipfelAb >= 0 ? 0 : z.moment === 'drop' ? weich((seitDrop - 3) / 5) : z.moment === 'rollen' ? .8 : 0, zurueck = x => 1 - x * tief, lebt = z.gipfelAb < 0 && (z.moment === 'drop' || z.moment === 'rollen')

    // Gipfel: vom Ende der Gasse her geht Laden um Laden alles an und bleibt an
    const oben = z.gipfelAb >= 0 ? s - z.gipfelAb : -1, welleBis = tiefe => oben < 0 ? 0 : weich((oben - (1 - (tiefe ?? .5)) * 12) / 2)
    // Solange das Motiv spielt, gehört das Pulsieren ihm: Neon und Strahler stehen, sonst liegen zwei Blitze enger als 350 ms (gemessen: 167)
    const spielt = z.spielt = z.motivSchlag > -99 ? huelle(Math.max(0, s - z.motivSchlag - 6), 4) : 0
    // Wer am Tor klopft, bekommt mit jedem Schlag Licht durch den Spalt, von Wort zu Wort mehr
    const klopf = z.moment === 'einlass' ? (.12 + .3 * f) * huelle(s - Math.max(z.hand.l, z.hand.r), .55) : 0
    const paar289 = z.moment === 'einlass' && licht.paar289?.bild(s)
    const letzte289 = Math.max(z.hand.l, z.hand.r)
    const rest305 = paar289?.rest305
    const vorn289 = rest305 ? .48 * rest305.pegel * huelle(s - rest305.ab, .55) : paar289 && (paar289.l === letzte289 || paar289.r === letzte289) ? .48 * klopf : 0
    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]; let a
      switch (g.rolle) {
        case 'sonne': setze(i, mische([1, .56, .22], [1, .28, .08], weich(n * 1.6)), 1.25 * weich(1 - n * 1.7)*(1-.56*k2160)); break
        case 'abend': setze(i, mische([1, .74, .50], [.42, .46, .80], weich(n * 1.5)), .75 * tag*(1-.46*k2160) + .10); break
        case 'nacht': setze(i, [.42, .56, 1], .55 * weich(n * 1.3 - .2)); break
        case 'laternen': {
          a = lat * (.55 + .45 * n) * dimm; const an = w('laternen_an'), aus = w('laternen_aus')
          if (an) a += .5 * an.k * huelle(an.alt, 24); if (aus && z.moment !== 'drop') a *= 1 - .9 * huelle(Math.max(0, aus.alt - (1 - (g.tiefe ?? 0)) * 6), 16)
          a += .6 * welleBis(g.tiefe); setze(i, F.gluehbirne, a * zurueck(.4) * (1 + .05 * Math.sin(s * .7 + i * 2)));
          if (vorn289>0 && g.name === 'laternen_vorn') {
            setze(i, F.gluehbirne, vorn289)
            if (paar289.akt321===(rest305?.ab??letzte289)) {licht.aus.lampion321=true;licht.aus.fuehrt330=paar289.fuehrt330}
          } break
        }
        case 'ketten': setze(i, F.gluehbirne, ket * zurueck(.3) * (.4 + .6 * n) * dimm * (1 + .10 * huelle(schlag, .8) * (z.moment === 'groove' ? licht.zustand.druck + .3 : 1))); break
        case 'neon_oben': { // Die Welle läuft vom Pult die Gasse hinunter, ein Schlag je Durchgang
          let nachschub = 0; const welle = huelle(((s - (g.tiefe ?? 0) * .75) % 1 + 1) % 1, .9), farbe = this.neonfarbe(z, g.tiefe ?? 0)
          if (neu >= 0 && neu < 10) nachschub = 1.1 * huelle(Math.max(0, neu - (g.tiefe ?? 0) * 3), 3) * (neu < (g.tiefe ?? 0) * 3 ? weich(1 + neu - (g.tiefe ?? 0) * 3) : 1) // die neue Platte läuft als Farbwelle die Gasse hinunter
          a = neon * (.45 + .55 * nn) * (1 + .6 * bunt) * (.35 + .35 * bunt + (.65 - .35 * bunt) * (welle * (1 - spielt) + .45 * spielt) * (.5 + .5 * z.druck)) * ruhig
          if (z.moment === 'aufbau') { const nah = .5 * weich((f - .35) / .5) * huelle(schlag, .7) * (g.tiefe > .5 ? 1 : .3); a = treibt ? a + (nah + .25 * f - a) * eng : nah }
          if (seitDrop >= 0 && seitDrop < 8) a += 1.3 * huelle(Math.max(0, seitDrop - (g.tiefe ?? 0) * .5), 3)
          setze(i, farbe, a * dimm + nachschub); break
        }
        case 'schild': {
          const q = z.schilder[i], alt = s - q.zuletzt, frisch = huelle(alt, 14) * (q.staerke ?? 1)
          z.aufglimmen[i] = Math.max(.12, z.aufglimmen[i] - dt * .012)
          // Zünden: kurz an, kurz weg, dann steht es. Klein genug, um kein Blitz zu sein.
          const zuend = alt >= 0 && alt < .5 ? .75 + .25 * Math.cos(alt * 12.6) : 1
          a = sch * (.25 + .75 * nn) * (z.aufglimmen[i] * .5 + frisch * .8 * zuend)
          if (z.moment === 'aufbau') a = .05 + .5 * frisch * (1 - f)
          // Solange das Motiv spielt, halten die anderen Schilder still und fast dunkel, sonst sieht man die Note nicht (gemessen: 0,06 gegen 1,2)
          a = a * (1 - spielt) + Math.min(a, .06) * spielt + 1.2 * z.notenkraft[i] * huelle(s - z.note[i], 1.3)
          a = Math.max(a, (.45 + .5 * n) * welleBis(g.tiefe), .34 * bunt * (1 - spielt))
          if (g.kasten && lebt) a = Math.max(a * .5, Math.min(a, .8 * z.notenkraft[i] * huelle(s - z.note[i], 1.3))) // zwei Leuchtkästen vorn rechts: heller als die Strahler, und 92 Prozent des Schimmers rechts auf der Tafel (gemessen, Schrift dort 4,8 zu 1, so 7,7). Ein Ton des Spielers bleibt sichtbar
          setze(i, z.farben[i], a * dimm * dunkel); break
        }
        case 'fenster': setze(i, F.gluehbirne, fen * zurueck(.6) * (.5 + .5 * n) * dimm * (1 + (z.moment === 'drop' ? 0 : .12) * huelle(s - (g.seite === 'l' ? z.hand.l : z.hand.r), .8))); break
        case 'pult': setze(i, F.weiss, (.22 + .18 * n) * (z.moment === 'halt' ? .3 : z.moment === 'einlass' ? .25 : 1)); break
        case 'bildschirm': setze(i, F.kalt, .5); break
        case 'tafel': a = z.moment === 'halt' ? .02 : z.moment === 'einlass' ? .05 + .12 * f + .25 * klopf : .30 + .25 * f + .10 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .6); setze(i, z.moment === 'aufbau' ? mische(F.gluehbirne, F.weiss, f) : F.gluehbirne, a); break
        case 'tor': { const x = w('tor'); setze(i, mische([1, .80, .56], [.42, .52, .85], weich(n * 1.4)), (x ? .34 * x.k * huelle(x.alt, 12) : .12 * tag*(1-.35*k2160)) + (z.moment === 'einlass' ? .02 + .5 * f * f + klopf : 0)); break }
        case 'hoftor': setze(i, mische([1, .84, .62], [.42, .52, .85], weich(n * 1.4)), z.moment === 'einlass' ? .5 * f * f + .8 * klopf : .35 * tag*(1-.35*k2160) + .06); break
        case 'kugellicht': setze(i, mische(F.weiss, this.neonfarbe(z, .5), .25), (.2 + 1.1 * kug) * zurueck(.2) * dimm * dunkel); break
        case 'lampions': setze(i, F.weiss, (z.moment === 'drop' ? 1.1 * zurueck(.45) : z.moment === 'rollen' ? .6 : .5 * lat) * dimm * dunkel * (1 + .08 * huelle(schlag, .8))); break
        case 'dropvorn': setze(i, mische([1, .86, .66], mische(this.neonfarbe(z, .35), F.weiss, .26), bunt), z.moment === 'drop' ? (1 - .22 * bunt) * zurueck(.45) : z.moment === 'rollen' ? .35 : 0); break
      }
    }
    // Das eine Weiß im Drop. Selten und verdient.
    const aus = licht.aus, stoss = w('nebel')
    aus.nebel = klemm(neb * (.38 + .62 * weich(n * 1.4)) + (stoss ? .45 * stoss.k * Math.min(1, stoss.alt / 6) * huelle(Math.max(0, stoss.alt - 8), 40) : 0))
    aus.belichtung = 1.03 * (1 + .8 * n)
    aus.biss = .1
    const kw = w('kugel'); aus.kugel.an = Math.min(1, kug * (.25 + .75 * n) + (kw ? .7 * kw.k * huelle(kw.alt, 32) : 0) + (seitDrop >= 0 && seitDrop < 32 ? .6 * huelle(seitDrop, 8) : 0)); // die Punkte fliegen mit in den Drop und verlöschen dort
    aus.kugel.drehung = s * .012; aus.kugel.farbe = z.moment === 'break' ? F.weiss : mische(F.weiss, this.neonfarbe(z, .5), .35)
    this.strahler(z, s, str, aus, licht, w, dimm)
    z.neonNun = this.neonfarbe(z, .5); z.zuege.male(z, s, dt, dimm) // Die Abläufe aus zuege_kstreet.js fahren über das fertige Bild
  },
  neonfarbe(z, tiefe) {
    const folge = [[F.neonorange, F.neonrosa], [F.neonrosa, F.neonviolett], [F.neontuerkis, F.neonblau], [F.neonorange, F.gold], [F.neonviolett, F.neontuerkis]][z.farbfolge % 5]
    return mische(folge[0], folge[1], tiefe)
  },
  strahler(z, s, staerke, aus, licht, w, dimm) {
    const n = aus.strahler.length, x = w('strahl'), weg = w('strahlen_weg'), langsam = z.moment === 'break' || z.moment === 'aufbau'
    for (let i = 0; i < n; i++) {
      const b = aus.strahler[i], phase = i / n * 6.283, seite = i % 2 ? 1 : -1
      if (langsam) { // ein einziger Strahl, der langsam wandert
        b.dreh = .35 * Math.sin(s * .06 + phase); b.neig = -.5 + .15 * Math.sin(s * .041); b.staerke = (i === z.farbfolge % n ? staerke * 1.4 : 0); b.farbe = F.weiss; b.kegel = 5
      } else { // Paare schwenken gegeneinander, neues Bild alle 32 Schläge
        const bild = (Math.floor(s / 32) % 3 + 3) % 3, breit = [.5, .25, .8][bild] // auch im Vorlauf vor Schlag 0 richtig, sonst wird dreh ungültig und das Bild schwarz (25.12.)
        b.dreh = seite * breit * Math.sin(s * Math.PI / 16 + (bild === 1 ? 0 : phase)); b.neig = -.25 - .3 * (.5 + .5 * Math.sin(s * Math.PI / 32 + phase))
        b.staerke = staerke * (.35 + .65 * Math.max(z.nacht, .8 * (z.bunt ?? 0))) * (.6 + .4 * (huelle(((s + i * .5) % 2 + 2) % 2, 1.6) * (1 - z.spielt) + .4 * z.spielt)); b.farbe = this.neonfarbe(z, i / n); b.kegel = 4
      }
      if (x) b.staerke += (i === 0 ? 1.2 : 0) * x.k * huelle(x.alt, 16); if (weg) b.staerke *= 1 - huelle(Math.max(0, weg.alt - 8), 8)
      b.staerke *= dimm; if (z.moment === 'halt') b.staerke = 0
    }
  }
}

function atem2160(z,s){
 if(z.raum!=='kstreet'||!Number.isFinite(s)||!Number.isFinite(z.seit)||s<z.seit||
    z.vier||z.getragen||z.bogen==='handruhe'||z.wasserruhe)return 0
 const glatt=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
 const alter=s-z.seit
 if(z.moment==='break'){
   // Zwei Takte für den Rückzug. Nach sechs Takten wieder öffnen.
   const k=glatt(alter/8)*(1-.4*glatt((alter-24)/8))
   z.letzterBreak2160=k
   return k
 }
 if(z.moment==='aufbau'&&z.vorher==='break'&&alter<8)
   return (z.letzterBreak2160??0)*(1-glatt(alter/8))
 z.letzterBreak2160=0
 return 0
}
const wahl2338=new URLSearchParams(globalThis.location?.search)
const an2338=!wahl2338.has('gasse2160')&&(a=>a.length===1&&a[0]==='1')(wahl2338.getAll('nuance2338'))
const an2160=!wahl2338.has('nuance2338')&&(a=>a.length===1&&a[0]==="1")(new URLSearchParams(globalThis.location?.search).getAll("gasse2160"))

function frei2338(z){
 return z.raum==='kstreet'&&z.sanft===true&&(z.moment==='break'||z.moment==='aufbau'&&z.vorher==='break')&&
   !z.vier&&!z.getragen&&!z.handlicht&&!z.handschluss&&!z.schlaglicht&&!z.wasserruhe&&z.bogen!=='handruhe'
}
