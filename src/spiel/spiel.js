function eingriff208(bus,schreiben,sprache,frei,jetzt=()=>performance.now()){
  const en=sprache==='en'
  const text=en ? {
    echo:['Echo','Echo on'],hoehen:['High cut','High cut on'],
    drop:['Drop','Drop cued'],tausch:['Next track','Next track cued']
  } : {
    echo:['Echo','Echo an'],hoehen:['Höhen raus','Höhen raus'],
    drop:['Drop','Drop bereit'],tausch:['Trackwechsel','Wechsel bereit']
  }
  function art(z){
    if(!z?.text||typeof z.pult208!=='string'||z.probe||z.klopfen||z.grundkurs||z.gemischt||z.messen||z.wahl||z.oder||
       !ende213(z))return null
    return Object.hasOwn(text,z.pult208)?z.pult208:null
  }
  let taste=null,antwort=null
  let eins337=-Infinity
  bus.hoere('einsatz',e=>{
    if(!Number.isFinite(e?.schlag))return
    eins337=e.schlag
    if(antwort?.klang225&&eins337>=antwort.klang225.ab)
      antwort.eins337=Math.min(antwort.eins337,eins337)
  })
  function wechsel337(e){
    if(!antwort?.klang225)return
    antwort.weg332=true
    antwort.ende337=Number.isFinite(e?.schlag)?Math.min(antwort.ende337,e.schlag):-Infinity
  }
  bus.hoere('tausch',wechsel337)
  bus.hoere('stueck-an',wechsel337)
  // Die Regie leert Schreiben bereits im Zeilenereignis. Deshalb die Identität
  // der Zeile am letzten eigenen Anschlag festhalten, vor halt bzw. tausch.
  bus.hoere('zeile-neu',()=>{taste=null})
  bus.hoere('taste',e=>{
    if(antwort?.klang225&&e.eigen213&&!e.geschenkt&&!e.still&&!e.repeat)antwort.weg332=true
    if(e.geschenkt&&schreiben.zeile?.geschenkt?.includes(e.pos)&&e.pos>=ende213(schreiben.zeile))return
    taste=null
    const z=schreiben.zeile
    if(!z?.pult208||!e.eigen213||!e.richtig||e.geschenkt||e.still||e.repeat||
       e.pos!==e.neu-1||e.zeichen!==z.text[e.pos]||e.neu!==ende213(z)||e.neu!==schreiben.pos)return
    const a=art(z)
    if(!a||!frei())return
    const t=taste={art:a}
    queueMicrotask(()=>{if(taste===t)taste=null})
  })
  function quittiere(a){
    if(!taste||taste.art!==a)return
    taste=null
    antwort={art:a,von:jetzt()}
  }
  bus.hoere('pultklang225',k=>{
    if(!k||k!==bus.klang225||!taste||taste.art!==k.art||!['echo','hoehen'].includes(k.art))return
    taste=null
    antwort={art:k.art,klang225:k,platte337:bus.deck337?.(k.ab),
      eins337:eins337>=k.ab?eins337:Infinity,ende337:Infinity}
  })
  bus.hoere('moment',e=>{
    if(e.nach==='halt')quittiere('drop')
    if(e.neuerRaum||e.nach==='einlass'||e.nach==='ende'||e.nach==='gehen')eins337=-Infinity
    if(e.neuerRaum||e.nach==='gehen'||e.nach==='ende'||e.nach==='rast'||
       e.nach==='einlass'||e.bogen==='handruhe'||e.art==='frei'||e.vier){
      laden248=taste=antwort=null
    }
  })
  let laden248=null
  const ursprung2935=new WeakMap()
  function raeume2935(){
    if(laden248||antwort?.absage2935){
      laden248=null
      if(antwort?.hinweis)antwort=null
    }
  }
  for(const name of ['pause','deckpause249','abbruch','plattenende','radio','stueck-am-ohr','handruhe'])
    bus.hoere(name,raeume2935)
  bus.hoere('zeile-neu',z=>{if(art(z))raeume2935()})
  bus.hoere('decklaedt248',w=>{
    if(taste?.art!=='tausch')return
    ursprung2935.set(w,bus.deck337(bus.ohr225()))
    laden248=w
    taste=null
    antwort={art:'tausch',von:jetzt(),hinweis:en?'Switch requested':'Wechsel angefragt'}
  })
  bus.hoere('deckbleibt248',w=>{
    if(laden248!==w)return
    laden248=null
    const alt=ursprung2935.get(w)
    if(!alt||alt!==bus.deck337(bus.ohr225())){
      if(antwort?.hinweis)antwort=null
      return
    }
    antwort={art:'tausch',absage2935:alt,hinweis:en?'Track stays on':'Platte bleibt'}
  })
  bus.hoere('tausch',e=>{
    if(e?.wartend248){
      if(laden248!==e.wartend248)return
      laden248=null
      if(frei(true))antwort={art:'tausch',von:jetzt()}
      else if(antwort?.hinweis)antwort=null
    }else quittiere('tausch')
  })

  bus.hoere('aufbau2940',()=>{
    if(taste?.art==='drop'||antwort?.art==='drop'){
      taste=null
      antwort={art:'drop',von:jetzt(),hinweis:en?'Build-up':'Aufbau'}
    }
  })
  const anzeige={pult208:true,wort:'',wert:'',stellung:0}
  return ()=>{
    const z=schreiben.zeile
    if(!antwort&&!z?.pult208)return null
    if(!frei(!!antwort)){if(!antwort?.klang225||antwort.klang225!==bus.klang225)antwort=null;return null}
    const a=art(z)
    if(antwort?.klang225){
      const k=antwort.klang225, s=bus.ohr225()
      const passt337=s<antwort.ende337&&(!bus.deck337||!!antwort.platte337&&
        (s<k.ab||antwort.platte337===bus.deck337(s)))
      if(passt337&&k===bus.klang225&&k.bis>k.ab&&s<k.bis&&(s<k.ab||bus.hoerbar225(s))){
        const bevor=s<(k.antwort258??k.ab)||k.art==='echo'&&k.bis-k.antwort258<.145
        anzeige.wort=bevor?(en?'Key':'Taste'):text[k.art][1]
        if(!bevor)antwort.von332??=jetzt()
        anzeige.wert=bevor?'':en?'Now':'Jetzt'
        anzeige.stellung=bevor?0:1
        return anzeige
      }
      if(passt337&&s<antwort.eins337&&k===bus.klang225&&s>=k.bis&&k.bis>k.ab&&!antwort.weg332&&
         (k.art!=='echo'||k.bis-(k.antwort258??k.ab)>=.145)&&
         (!a||schreiben.fertig)&&antwort.von332!=null){
        const seit=jetzt()-antwort.von332
        if(seit>=0&&seit<780&&bus.hoerbar225(s)){
          anzeige.wort=k.art==='echo'?'Echo':en?'High cut':'Höhenfilter'
          anzeige.wert=en?'Played':'Gespielt'
          anzeige.stellung=1
          return anzeige
        }
      }
      antwort=null
    }
    if(antwort?.absage2935&&(a||antwort.absage2935!==bus.deck337(bus.ohr225())))raeume2935()
    if(antwort){
      if(antwort.absage2935)antwort.von??=jetzt()
      const seit=jetzt()-antwort.von
      if(seit>=0&&seit<(a?300:laden248?2400:1080)){
        anzeige.wort=antwort.hinweis??text[antwort.art][1]
        anzeige.wert=antwort.absage2935?(en?'Key accepted':'Taste erkannt'):''
        anzeige.stellung=1
        return anzeige
      }
      antwort=null
    }
    if(!a||schreiben.fertig)return null
    if((a==='echo'||a==='hoehen')&&
       (bus.vorschau258?.(a,z)===false||bus.hoerbar225?.()===false))return null
    const ende348=ende213(z)
    if(schreiben.pos>=ende348)return null
    anzeige.wort=a==='tausch'&&!bus.bereit2935()?(en?'Request switch':'Wechsel anfragen'):text[a][0]
    if(a==='drop'&&bus.ansage2940?.(z)===false)anzeige.wort=en?'Build-up':'Aufbau'
    if(schreiben.pos===ende348-1){
      const buchstabe=z.text[schreiben.pos]
      anzeige.wert=buchstabe==='.'?(en?'Period (.)':'Punkt (.)'):
        buchstabe===','?(en?'Comma (,)':'Komma (,)'):
        buchstabe===' '?(en?'Space':'Leertaste'):(en?'Type ':'Tippe ')+buchstabe
    }else anzeige.wert=en?'Last key':'Letzte Taste'
    anzeige.stellung=Math.max(0,Math.min(1,schreiben.pos/ende213(z)))
    return anzeige
  }
}
import { browserB166, frei2942 } from './kern/gastwerte.js'
import {oeffne177} from './musik/kickkarte.js'
/** Setzt alles zusammen. Hier wird nichts gestaltet, nur verbunden. */
import { Mixer } from "../salt/engine/audio.js"
import { wiesenboxen, boxentest } from './musik/wiesenboxen.js'
import { BinauralRoom, loadBinauralRoom } from "../salt/engine/binaural-room.js"
import { Bus } from './kern/bus.js'
import { Schutz } from './kern/schutz.js'
import { Uhr } from './kern/uhr.js'
import { taktgeber } from './kern/takt.js'
import { Schreiben } from './kern/schreiben.js'
import { Eingabe } from './kern/eingabe.js'
import { Regie, EROEFFNUNG, WIEDER } from './kern/regie.js'
import { stelleHer } from './kern/wiederkehr.js'
import { Karriere, karte, verasAbend, PHRASE } from './kern/karriere.js'
import { Nachtbuch } from './kern/nachtbuch.js'
import { probe as fingerprobe } from './kern/fingerprobe.js'
import { verbindeRueckkehr } from './kern/lernen/adaptiv.js'
import { minasBitte } from './kern/minasbitte.js'
import { bseite } from './kern/bseite.js'
import { unsicher, hilfeFuer, probenreif, probenEcho, probenZeile } from './kern/koennen.js'
import { setende } from './anfang/setende.js'
import { bilanz } from './anfang/bilanz.js'
import { einladung as gastkarte } from './anfang/einladung.js'
import { Einstieg } from './kern/einstieg.js'
import { eigenerBass, zweiStellen } from './kern/boegen.js'
import { LernBoegen } from './kern/lernboegen.js'
import { Kanalprobe } from './kern/kanalprobe.js'
import { verbinde, lernworte } from './kern/lernweg.js'
import { Spieler } from './kern/spieler.js'
import { Grundstellung } from './kern/grundstellung.js'
import { Anschluss } from './kern/lernen/anschluss.js'
import { Motiv } from './musik/motiv.js'
import { Menge } from './musik/menge.js'
import { mitBass, luft } from './musik/bass.js'
import { Tuerbass, hinterlege, nimmZettel } from './musik/tuerbass.js'
import { Tor } from './musik/tor.js'
import { Himmel } from './musik/himmel.js'
import { Kulisse } from './musik/kulisse.js'
import { Zugabe } from './musik/zugabe.js'
import { Kombolagen } from './musik/kombolagen.js'
import { KOMBO } from './kern/kombo.js'
import { Abend } from './kern/abend.js'
import { Pause } from './kern/pause.js'
import { Hilfe } from './kern/hilfe.js'
import { Fuelle } from './kern/fuelle.js'
import { Rast, liesSzenen } from './kern/rast.js'
import { Handruhe } from './kern/handruhe.js'
import { Plattenzeit } from './kern/plattenzeit.js'
import { pausenzeit, pultzeit } from './kern/zeitbild.js'
import { darf, RECHT } from './kern/rechte.js'
import { Momentwahl, platz } from './kern/momentwahl.js'
import { VierTafel } from './kern/vier.js'
import { Auslauf } from './kern/auslauf.js'
import { Vorhin, liesVorhin } from './kern/vorhin.js'
import { Ruhebogen } from './kern/ruhebogen.js'
import { Hof } from './musik/hof.js'
import { Hoerprobe, nachHoerprobe } from './kern/hoerprobe.js'
import { Abgleich } from './kern/abgleich.js'
import { Lernkern, pruefeZustand } from './kern/lernen/lernen.js'
import { ladeVorrat } from './kern/lernen/laden.js'
import { beimLaden } from './ladefortschritt.js'
import { bildschirmwache } from './kern/bildschirmwache.js'
import { standName, LAYOUT } from './layouts/aktiv.js'
import { Pultkurs } from './kern/pultkurs.js'
import { textPfad, SPRACHE } from './sprachen/aktiv.js'
import { Mischer } from './musik/mischer.js'
import { TonRegie } from './musik/tonregie.js'
import { Klang } from './musik/klang.js'
import { Steigung } from './musik/steigung.js'
import { Koffer } from './musik/koffer.js'
import { liesPlattenworte, Plattenwahl, raeumeKofferAuf, schreibbar } from './kern/plattenwahl.js'
import { plattensatz } from './kern/lernen/plattensatz.js'
import { Plattenpaar } from './bild/plattenpaar.js'
import { Licht } from './licht/licht.js'
import { Puls as Puls622 } from './licht/puls.js'
import { BUECHER } from "../licht.js"
import { WER as gast, liesEinstellungen, liesSicher, zurTuer } from './kern/gaesteliste.js'
import { Ladeplan } from './ladeplan.js'
import { vorladen, gangVorbereiten } from './vorladen.js'
import { einmal, entpacke, raumDecoder } from './musik/tonladen.js'
import { Vermittler, rollen, namenAus } from './licht/vermittler.js'
import { tageszeit, stunde, FENSTER, himmel as himmelsstand } from './licht/tageszeit.js'
import { Tafel } from './bild/tafel.js'
import { Lichtwahl, liesLichtwahl } from './kern/lichtwahl.js'
import { Warnschild } from './bild/warnschild.js'
import { Fingerzeig } from './bild/finger.js'
import { Griffanzeige } from './bild/griffanzeige.js'
import { Uebersicht } from './bild/uebersicht.js'
import { zeichenBis } from './kern/lernen/stufen.js'
import { lageVon } from './kern/lernen/anlass.js'
import { Mottos } from './kern/motto.js'
import { MOTTOS } from './mottos/alle.js'
import { BuchUndTakt, sichereStand } from './buchundtakt.js'
import { Raumwechsel, raumliste, raumname } from './kern/raumwechsel.js'
import { besuche } from './kern/abstecher.js'
import { KeinEintritt, pruefeEintritt } from './kern/eintritt.js'
import { RAEUME } from './raumliste.js'
import { Raumtafel, ansage } from './bild/raumtafel.js'

import { spieltor, belegung } from './kern/spieltor.js'
export { belegung, fingerprobe }

const hole = async (p, art = 'json', signal) => { const r = await browserB166().hole(p, {signal}); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r[art]() }
async function optional293(signal,p,art='json'){
  signal.throwIfAborted()
  const halt=new AbortController()
  const frist=setTimeout(()=>halt.abort(),4800)
  try {
    return await hole(p,art,AbortSignal.any([signal,halt.signal]))
  } finally { clearTimeout(frist) }
}
const $ = id => document.getElementById(id)
const klemm = (x, a, b) => Math.min(b, Math.max(a, x))

function passeEin() { const s = Math.min(innerWidth / 1920, innerHeight / 1200); $('buehne').style.transform = `scale(${s}) translate(-50%,-50%)` }
export function starte(eintritt) {
  const tor = spieltor(eintritt, gast, hole)
  tor.ankunft1782 = eintritt?.ankunft1782 ?? wahl1782(globalThis.location?.search)
  tor.eingang2073 = eintritt?.eingang2073
  tor.wand2113=eintritt?.wand2113??new URLSearchParams(globalThis.location?.search).getAll('wand1978')
  tor.einlass1905 = eintritt?.einlass1905 ?? wahl1905(globalThis.location?.search)
  if (['auto',1920,1600,1440,1280].includes(eintritt?.werte?.bildbreite)) tor.menueBreite = eintritt.werte.bildbreite
  tor.menuesprache ??= eintritt?.menuesprache ?? SPRACHE.id
  if (typeof eintritt?.ladefortschritt !== 'function') return tor.starte(lade)
  return beimLaden(eintritt.ladefortschritt, fort => tor.starte(t => einlass3104(t, wache => lade(t, fort, eintritt.grafik887, wache))))
}

async function einlass3104(tor,beginne){
 if(!tor.verdeckt)return beginne()
 const unterbrochen=Promise.withResolvers()
 let canvas=null,gl=null,stage=null,vorher,eigen
 function verloren(){
  return canvas&&tor.verdeckt&&!tor.vorbei&&!tor.signal.aborted&&!stage.disposed&&
   canvas===document.getElementById('raum')&&gl.isContextLost()
 }
 function fehler(){
  return Object.assign(Error('WebGL context lost during entry'),{code:'B1304_LICHT',einlass3104:true})
 }
 function melde(verlust){
  if(verlust===true&&verloren())unterbrochen.reject(fehler())
  vorher?.call(this,verlust)
 }
 function ab(){
  tor.signal.removeEventListener('abort',ab)
  if(stage?.onContext===melde){
   if(eigen)stage.onContext=vorher
   else delete stage.onContext
  }
  canvas=gl=stage=null
 }
 function wache(b){
  if(!b){
   if(verloren())throw fehler()
   ab()
   return
  }
  tor.signal.throwIfAborted()
  const ziel=b.renderer.domElement
  if(!ziel||ziel!==b.stage.canvas||ziel!==document.getElementById('raum'))return
  stage=b.stage
  gl=b.renderer.getContext()
  canvas=ziel
  // Salt meldet den Verlust nach der Freigabe und eine Rückkehr separat.
  vorher=stage.onContext
  eigen=Object.hasOwn(stage,'onContext')
  stage.onContext=melde
  tor.signal.addEventListener('abort',ab,{once:true})
  if(verloren())throw fehler()
 }
 try{
  // Nur das Warten am Tor endet sofort. Der reale Lader behält seinen
  // eigenen finally-Block und gibt erst dort den Renderer frei.
  return await Promise.race([beginne(wache),unterbrochen.promise])
 }catch(e){
  if(!e?.einlass3104&&verloren())throw fehler()
  throw e
 }finally{ab()}
}

async function lade(tor, fort, grafik887, wache3104) {
  let vorabruf1308
  try {
  const { WER, fenster, gesperrt, speicher, liesStand, speichere, ziel, addEventListener, setInterval, setTimeout } = tor
  const q = new URLSearchParams(location.search), BILDER = q.get('raeume') ?? '/raeume/'
  let tuerbass = null
  addEventListener('resize', passeEin); passeEin()
  if (fenster.dran) {
    window.amTor?.close()
    await tor.freigabe()
    tor.signal.throwIfAborted()
    addEventListener('keydown', e => { if (fenster.gesperrt) e.stopImmediatePropagation() }, true)
    addEventListener('pageshow', e => { if (e.persisted) location.reload() })
  }
  const ladeplan = new Ladeplan()
  // Bis verbinde() gehören diese Ressourcen noch keinem fertigen Spiel.
  // Auch eine nach Esc ankommende Antwort bleibt beim alten Aufbau.
  const ladestopp = []
  let aktiv1304 = false, umzug1304 = 0
  const abbrechen = () => {
    for (const ende of ladestopp.reverse()) {
      try { ende() } catch (e) { console.warn('Aufbau', e.message) }
    }
  }
  tor.signal.addEventListener('abort', abbrechen, { once: true })
  ladestopp.push(() => ladeplan.dispose())
  const marken = { anfang: performance.now() }
  let einstieg
  try { einstieg = new Einstieg(q, speicher) } catch { throw new KeinEintritt() }
  const { plan } = einstieg
  tor.setze(einstieg)
  const merk = globalThis.sessionStorage, direkt = !!merk && merk.getItem('raumwechsel') === location.pathname + location.search && (merk.getItem('raumwechsel-wer') ?? '') === (WER?.id ?? '') /* nur für denselben Menschen: Sonst erbte ein anderer die gesehene Strobo-Warnung */; merk?.removeItem('raumwechsel'); let heute = null; try { heute = direkt ? JSON.parse(merk.getItem('heute')) : null } catch {}; merk?.removeItem('heute'); if (heute && Object.hasOwn(heute, 'wer') && heute.wer !== (WER?.id ?? null)) heute = null; const gewarnt = direkt && merk.getItem('gewarnt') === '1'; if (!direkt) merk?.removeItem('gewarnt') // gewarnt: Er hat in diesem Fenster die Stroboskop-Warnung ganz gesehen und sein Licht gewählt. Neu laden oder neu öffnen warnt wieder.
  // Die Zahl gilt einmal und nur für den Gast, der sie gedrückt hat.
  let sprung
  try { sprung = JSON.parse(merk?.getItem('sprung') ?? 'null') } catch {}
  merk?.removeItem('sprung')
  if (sprung?.adresse !== location.pathname + location.search || sprung.wer !== (WER?.id ?? null)) sprung = null
  if (einstieg.eigen && sprung) {
    const nr = plan.findIndex(p => p.raum === sprung.raum)
    if (nr >= 0) einstieg.sprung = nr
  }
  const reise = { merk, wer: WER?.id, hier: location.pathname + location.search }
  tor.prueft = true
  const { wieder, nachtstand, wegstand, bisherigerKurs, rueckweg, zurueck, raumwahl: zahlentafel } =
    await pruefeEintritt(tor, einstieg, reise, direkt, standName('grundkurs'), location.search)
  tor.signal.throwIfAborted()
  if (tor.altstand1437) heute = null
  const START = wieder?.raum ?? zurueck?.raum ?? plan[einstieg.sprung ?? 0].raum
  fort?.fertig('eintritt')
  ansage(raumname(START, tor.menuesprache))
  // Eben mit einer Zahl aus einem anderen Raum gekommen: kein Tor, keine Fragen, gleich hinein wie nach dem Neuladen
  const ctx = tor.kontextFuerSpiel(), summe = new Mixer({ context: ctx, limiter: true, limiterCeiling: -3, volume: 1 })
  // Beim direkten Wechsel hört man die neue Party sofort dumpf hinter der Tür, bis der Raum steht (musik/tuerbass.js)
  const zettel = nimmZettel(merk, location.pathname + location.search, direkt); if (zettel) tuerbass = new Tuerbass({ ctx, ziel: summe.master, zettel, lies: p => hole(p, 'arrayBuffer') })
  const [einst, { stand: lernstand, sicher: lernenSicher }, texte, katalog] = await Promise.all([
    tor.einstellungen(liesEinstellungen(speicher.lies, gesperrt)), liesSicher(async name => {
      const roh = await speicher.lies(name)
      if (roh !== null && !pruefeZustand(roh)) throw Error('Lernstand nicht lesbar')
      return roh
    }, standName('lernen')),
    ladeVorrat(p => hole(textPfad(p), 'text')), tor.katalog ?? hole('musik/katalog.json').then(oeffne175), Tafel.schrift()])
  tor.signal.throwIfAborted()
  if (!lernenSicher) { console.warn('Der Lernstand ließ sich nicht lesen. Heute wird er nicht überschrieben.'); gesperrt.add(standName('lernen')) }
  const ohneKopie = await sichereStand(speicher, einstieg.takt ? null : einstieg.art); if (ohneKopie.length) console.warn('Keine Kopie von', ohneKopie.join(', ')) // Bevor heute etwas am Stand geschrieben wird
  tor.signal.throwIfAborted()
  tor.prueft = false
  fort?.fertig('grundlagen')
  if(bereit1308(q,START,BILDER,globalThis.eintritt?.ladesignal,tor.signal)){
    const signal=globalThis.eintritt.ladesignal
    vorabruf1308=new AbortController()
    const halt=AbortSignal.any([tor.signal,vorabruf1308.signal])
    import('./bild/buehne.js').then(m=>{
      if(!halt.aborted)m.vorabruf1308(START,signal,halt)
    }).catch(()=>{}) // Der reguläre Import meldet einen Modulfehler.
  }
  // Im Endlosabend steht erst kurz vor der Tür fest, wer als Gast mitkommt.
  ladeplan.ziele = new Set((einstieg.art === 'endlos' ? RAEUME : plan.slice(wieder?.nr ?? einstieg.sprung ?? 0)).map(p => p.raum))
  let stuerze = [], vorbei = false; if (wieder && einstieg.normal) { stuerze = [...wieder.stuerze, Date.now()]; speichere('nacht', { ...nachtstand, stuerze }) }
  const direkt1695 = !tor.verdeckt && einstieg.art === 'auftritt' && new URLSearchParams(globalThis.location?.search).get('kurs1695') !== '0'
  if (direkt1695) {
    if (WER && einst && merk?.getItem('sanft') !== '1') {
      const stand1695 = structuredClone(einst)
      tor.trenne1695 = () => speichere('einstellungen', stand1695)
    }
  } else if (WER && einst) speichere('einstellungen', einst) // einmal getrennt ablegen, bevor der Nächste kommt
  const einstellungen = { laut: .55, raum: 1, koerper: .3, ...(einst ?? {}) }; einstellungen.versatz ??= {}; if (merk?.getItem('sanft') === '1') { einstellungen.sanft = true; speichere('einstellungen', einstellungen) } merk?.removeItem('sanft') /* F9 auf dem Weg hierher */; einstellungen.laut = klemm(+einstellungen.laut || .55, .05, 1)
  // Einmal am Einlass wählen. Vorladen und Bühne erhalten dieselbe Besetzung.
  const eintritt200=karte(wegstand)
  const crewPlatz=(function crewPlatz200(k, ort, art, geschichte) {
 if(art!=='auftritt'||geschichte?.warm||geschichte?.ueben||geschichte?.bseite)return ''
 const raum=k.orte.find(r=>r.raum===ort)
 if(!raum?.offen||raum.sets!==0)return ''
 if(ort==='waterbridge')return k.plus===3&&k.buch.wahl[3]===0?'fenster':''
 if(ort==='globe'||ort==='rombus'||ort==='kisskat')return 'mina'
 if(ort==='elise-yard'||ort==='kstreet')return 'karo'
 return ''
})(eintritt200,START,einstieg.art,tor.geschichte)
  const vera = verasAbend(eintritt200, einstieg.art === 'auftritt' ? START : null, tor.geschichte)
  const leuteVorab = (fensterplatz, zweiterBarn = false, eigeneBoxen = false) => {
    if (q.get('bild') !== '0' && q.get('menschen') !== '0')
      import("../szene/publikumhand.mjs").then(m => m.vorab?.({ raum: START, filmEnde: tor.signal, fensterplatz, zweiterBarn, eigeneBoxen, vera, crewPlatz })).catch(() => {})
  }
  if (START !== 'sunrise' && START !== 'barn') leuteVorab(false)
  const spalt = x => $('warten')?.style.setProperty('--spalt', x); spalt(.3)

  // Zeit: Funkkopfhörer melden viel mehr Verzögerung als der eingebaute Lautsprecher, jeder bekommt seinen eigenen Wert
  // Zwei Schwellen, damit ein schwankender Wert nicht hin und her springt. Was Chrome für die Denon meldet, zeigt erst der erste Abend (U20)
  let zuletztWeg = 'kabel'; const gemeldet = () => ctx.outputLatency || ctx.baseLatency, /* Steht der Ton (Pause) oder läuft er gerade erst an, meldet Chrome 0. Das heißt nicht Kabel, dann gilt der letzte Weg. */ weg = () => { if (ctx.state !== 'running' || !ctx.outputLatency) return zuletztWeg; const l = gemeldet(), ab = einstellungen.funkAb ?? .12; return zuletztWeg = l > ab ? 'funk' : l < ab * .75 ? 'kabel' : zuletztWeg }
  // Am Kabel stimmt Chromes Wert fast. Geklopft waren es am 25.12. einmal 125 statt 40 ms, vermutlich nach dem Licht statt nach dem Ton: höchstens 40 ms mehr. In der Pause meldet Chrome nichts, dann gilt der letzte Wert
  let kabelwert = 0; const amKabel = () => kabelwert = ctx.outputLatency || kabelwert || .045
  const versatz = () => { const w = weg(), geklopft = einstellungen.versatz[w]; return geklopft == null ? Math.max(ctx.outputLatency || .045, w === 'funk' ? .2 : .02) : w === 'kabel' ? Math.min(geklopft, amKabel() + .04) : geklopft }
  const bus = new Bus(), uhr = tor.ton?.uhr ?? new Uhr({ jetzt: () => ctx.currentTime, bpm: 126, start: ctx.currentTime + .25 }); uhr.versatz = versatz()
  bus.musikfluss = true
  bus.ankunft1782 = tor.ankunft1782
  bus.wand2113=tor.wand2113
  bus.einlass1905 = tor.einlass1905

  // Ton: Pult -> Raum -> Begrenzer -> Ohr
  const raumton = new BinauralRoom(ctx, { destination: summe.master })
  const regler = ctx.createGain(), mengenregler = ctx.createGain(); regler.gain.value = mengenregler.gain.value = 0; regler.connect(raumton.input); mengenregler.connect(raumton.crowd)
  const mischer = tor.pult(ctx, summe, uhr, Mischer); mischer.summe.connect(regler)
  const klang = new Klang({ ctx, uhr, bus, mischer })
  // Ohne Wahldaten läuft die fällige Platte direkt.
  const wahldaten = q.has('ohneplatten') ? null : await optional293(tor.signal,'musik/wahl.json').then(oeffne177).catch(() => null)
  tor.signal.throwIfAborted()
  const koffer = Koffer.ausStand({
    ctx, katalog, einstellungen, wieder, heute,
    barnset: einstieg.art === 'auftritt' && START === 'barn' && !tor.geschichte?.bseite,
    klang: wahldaten ?? {}, zurWahl: !!wahldaten, tipp: s => schreibbar(s.titel, kern)?.tipp
  })
  const tonregie = new TonRegie({ bus, uhr, mischer, klang, steigung: new Steigung({ ctx, uhr, mischer, klang }), zugabe: (() => {
   let z
   return {
     beginne(s){ (z ??= new Zugabe({ctx,uhr,mischer})).beginne(s) },
     tick(){ z?.tick() },
     ende(s,d){ z?.ende(s,d) }
   }
 })(), folge: wo => koffer.ansDeck(wo ?? (regie.raum === 'weg' ? regie.ziel : regie.raum)) })

  const lagen = KOMBO && !bus.musikfluss ? new Kombolagen({ ctx, uhr, bus, mischer, klang }) : null // was die Musik von der Kombo merkt
  const vergleich1492 = wahl1584(globalThis.location?.search)
  let offen1405 = () => false
  if (START === 'trezor' && ['1','ruf'].includes(vergleich1492) && SPRACHE.id === 'en' && einstieg.art === 'auftritt' && !einstieg.takt)
    rufprobe1405(bus, START, e => offen1405(e))
  const menge = new Menge({ ctx, uhr, bus, klang }); menge.raus.connect(mengenregler); (function auswahl888(menge,suche){
  const flags=new URLSearchParams(suche).getAll('schluss851')
  if(flags.length){
    menge.schluss851=flags.length===1&&flags[0]==='1'
    return
  }
  Object.defineProperty(menge,'schluss851',{get(){
    const p=this.schluss
    if(this.moment!=='ende'||this.frei||this.traum||!p||p.gespielt!==true||
       !(Math.abs(p.applaus-p.letzter-1)<.001&&Math.abs(p.fertig-p.applaus-24)<.001))return false
    const ort=this.raum
    if(!['globe','trezor','rombus','kisskat','sunrise'].includes(ort))return false
    // Fehlende Saalaufnahmen vor der ersten Zufallsziehung erkennen.
    const bank=this.klang.saetze.get('crowd'),satz=bank?.satz
    const da=(name,dauer)=>{
      const idx=satz?.wirkungen?.applaus?.find(i=>satz.klaenge[i]?.name===name)
      const k=satz?.klaenge?.[idx]
      return !!k&&Number.isFinite(k.start)&&k.start>=0&&k.dauer>=dauer-.001&&
        bank.ton?.duration>=k.start+k.dauer-.001
    }
    if(ort==='rombus')return da('lang',5.7)&&da('dank',3.8)
    if(ort==='kisskat'||ort==='trezor')return da('lang',ort==='kisskat'?5.3:6.3)
    return da('dank',ort==='globe'?6.1:8.3)
  }})
})(menge,globalThis.location?.search); menge.leute = (n, o) => buehne?.menschen?.zurufer?.(n, o) ?? []; bus.hoere('zuruf', e => buehne?.menschen?.zuruf?.(e)); new Tor({ bus, uhr, klang, nah: menge.raus }); const himmel = new Himmel({ ctx, uhr, bus, klang, nah: menge.raus, ziel: raumton.sum }), kulisse = new Kulisse({ ctx, uhr, bus, klang, menge, nah: raumton.sum, hall: menge.raus })
  // Auch die direkten Wege beginnen vor der ersten Lautstärkefahrt in Stille.
  himmel.laut.gain.value = kulisse.laut.gain.value = 0
  menge.nah = kulisse.laut
  {
    // Die Stimme kommt aus der ersten Reihe. Ihr kleiner Raumanteil läuft
    // über denselben Regler wie die hinteren Reihen. Beide Wege folgen
    // der Menüblende, der Lautstärke und der Stummschaltung.
    menge.rufNah = ctx.createGain()
    const direkt = ctx.createGain(), raum = ctx.createGain()
    direkt.gain.value = .83
    raum.gain.value = .22
    menge.rufNah.connect(direkt)
    menge.rufNah.connect(raum)
    if (vergleich1492 !== "0") anschluss1584(menge,ctx,direkt,raum)
    direkt.connect(kulisse.laut)
    raum.connect(mengenregler)
  }
  const motiv = tonregie.motiv = new Motiv({ bus, uhr, klang })

  // Schreiben und Regie
  const kern = new Lernkern(texte, { zustand: wieder && lernstand ? { ...lernstand, zeit: Date.now() } : lernstand }), schreiben = new Schreiben(bus), vorrat = new Anschluss({ bus, schreiben, kern })
  // Der erste Raum spricht dieselbe Sprache wie die Übung auf dem Plakat.
  // Ein Abend mit festem Takt bleibt eine ausdrückliche, eigene Wahl.
  // Ein Lesefehler sperrt auch beim direkten Wechsel vom Plakat das Speichern.
  const gastspiel = einstieg.art === 'auftritt'
  kern.adaptiv = !einstieg.takt
  const debuet = gastspiel && START === 'barn'

  let einladungWeg
  const karriere = gastspiel ? new Karriere(wegstand, START, ({ einladung, resident, schluss }) => {
    speichere('karriere', karriere.stand())
    if (regie.moment === 'ende') return
    const en = tor.menuesprache === 'en'
    const nachricht = schluss ? (en ? 'Chapter 13 · Back to the meadow with Mina' : 'Kapitel 13 · Mit Mina zurück auf die Wiese')
      : [resident && (en ? 'Resident at ' : 'Resident im ') + resident,
          einladung && (en ? 'Next gig · ' : 'Einladung · ') + einladung].filter(Boolean).join('   /   ')
    if (einladung && bereit && !ruht && tor.ausgang && !gestuerzt) {
      einladungWeg?.()
      einladungWeg = gastkarte({ raum: einladung, sprache: en ? 'en' : 'de', nachHauptbild: szene?.nachHauptbild })
      // Die zweite Zeile gehört dem Hauptmenü. Die Auszeichnung kann
      // im selben Anschlag eintreffen und bekommt ihre eigene Rückmeldung.
      if (resident) zeige((en ? 'Resident at ' : 'Resident im ') + resident, 5200)
      return
    }
    if (nachricht && bereit && !ruht) zeige(nachricht + (en ? '    Esc twice for menu' : '    2× Esc zum Menü'), 6200)
  }) : null
  const fensterplatz = START === 'sunrise' && karriere?.daten.buch.wahl[10] === 1
  const zweiterBarn = START === 'barn' && karriere?.zweiterBarn === true && !tor.geschichte?.bseite
  const spracheUI = tor.menuesprache === 'en' ? 'en' : 'de'
  const englischUI = spracheUI === 'en'
  const stummHinweis = englischUI ? 'Muted. Press Left to turn sound back on.' : 'Stumm. Pfeil links holt den Ton zurück.'
  const fehlerSpeichern = englischUI ? 'Could not save. Type that again.' : 'Das Speichern ging nicht. Tipp es noch einmal.'
  const lauf = karriere && karte(wegstand, spracheUI, LAYOUT.id)
  const istB = !!(debuet && lauf.alleResident && tor.geschichte?.bseite)
  // Eine veraltete Wahl darf auch kein normales Set auf der Wiese ersetzen.
  if (tor.geschichte?.bseite && !istB) throw new KeinEintritt()
  // Freies Handlicht lässt sowohl das Profil als auch das unterbrochene
  // Set unangetastet. Diese Sperren gehören nur zu diesem Spieltor.
  if (istB) {
    gesperrt.add('karriere')
    gesperrt.add('auftritt')
  }
  const gezielt = !!(lauf && tor.geschichte?.ueben && karriere.ziel && karriere.ort.besucht)
  // Die Wiese ist die einzige Bühne, deren Anlage der Crew gehört.
  // Die erste Zusage wird erst beim Öffnen des Pults gespeichert.
  const plus = karriere?.plus || (!wieder && tor.geschichte?.plus === 1 &&
    tor.geschichte?.entscheidung?.nr === 3 && tor.geschichte.entscheidung.antwort === 0 ? 1 : 0)
  const wiesenAuftritt = debuet && !istB && !gezielt && !tor.geschichte?.warm
  const eigeneBoxen = wiesenAuftritt && plus > 0
  const leihBoxen = wiesenAuftritt && !eigeneBoxen && lauf.barn < 2
  const anlage = wiesenboxen(mischer, { leihBoxen, eigeneBoxen })
  if (START === 'sunrise' || START === 'barn') leuteVorab(fensterplatz, zweiterBarn, eigeneBoxen)
  const ausfall = karriere && START === 'trezor' && !karriere.ort.besucht
  let freiB, abschied, szene
  const heft = karriere && new Nachtbuch(karriere.daten.buch, START, LAYOUT, meldung => {
    if (bereit && !ruht && !kurs?.an) zeige(meldung[spracheUI], 3300)
  })
  const quittung = karriere && !istB && bilanz({ addEventListener, sprache: spracheUI, heft, name: WER?.name,
    karte: lang => karte(karriere.daten, lang, LAYOUT.id),
    zurueck: (nachspiel, spaeter2252) => (nachspiel || spaeter2252 === true) && WER?.id && tor.ausgang
      ? einstieg.zurueck(() => {
          // Erst nach bestätigtem Speichern. Bei einem Fehler bleibt Esc frei fürs Hauptmenü.
          tor.einladung = { nachspiel: true, id: WER.id, ...spaeter2252 === true ? { spaeter2252: true } : {} }
          tor.ausgang()
        })
      : einstieg.zurueck() })
  if (karriere && !istB) {
    kern.lernhand = karriere.daten.koennen
    const zielStufe = karriere.ziel?.stufe ?? karriere.ziel?.nr
    kern.lernzielNr = zielStufe === (karriere.ort.stufe ?? karriere.ort.nr) + 1 ? zielStufe : 0
    vorrat.ankunft = minasBitte(karriere, wieder, tor.geschichte)
    bus.hoere('zeile-neu', z => {
      if (z.gemischt) z.hinweis = probenZeile(karriere.daten.koennen, z, spracheUI, LAYOUT.id)
    })
    bus.hoere('taste', e => {
      if (ruht || vorbei || schreiben.zeile?.klopfen || abschied?.aktiv) return
      heft.anschlag(e)
      const z = schreiben.zeile
      const hand = karriere.daten.koennen
      const schluss = START === 'berghall' && karriere.ziel?.raum === 'sunrise'
      const ende = schluss && z?.gemischt && !z.probenstart && e.richtig && e.pos === z.text.length - 1
      const erstePhrase = schluss && !z?.gemischt && (karriere.s.treffer < PHRASE || !karriere.s.wechsel)
      const vorher = ende ? hand.abschnitte : schluss && !probenreif(hand) ? -1 : null
      const fehler = hand.fehler
      karriere.anschlag({ ...e, layout: LAYOUT.id, textSprache: SPRACHE.id,
        minaWort: z?.grundkurs ? schreiben.kurs?.minaWort : undefined,
        gemischt: !!z?.gemischt, probenstart: !!z?.probenstart && e.pos === 0 && e.erster !== false,
        still: !!e.still && !(z?.gemischt && !e.richtig && e.erster) }, regie)
      const gespielt = erstePhrase && karriere.s.treffer >= PHRASE && karriere.s.wechsel
      if ((vorher != null || gespielt) && bereit && !ruht && tor.ausgang) {
        const hinweis = probenEcho(hand, vorher ?? -1, fehler, ende && !regie.schlange.some(z => z.gemischt), spracheUI)
        if (hinweis) zeige(hinweis, 5200)
      }
    })
    bus.hoere('moment', e => {
      if (ruht || vorbei) return
      karriere.moment(e)
    })
  }
  const kursstand = tor.lehrstand?.layout === LAYOUT.id ? tor.lehrstand : einstieg.kursstand(LAYOUT.id, bisherigerKurs)
  const auffrischen = bisherigerKurs?.fertig === true && kursstand?.fertig === false
  const begleitet = !istB && !einstieg.takt && (tor.leicht || debuet && !kursstand?.fertig || kursstand?.begleitet === true)
  let letzterKurs = null, warte1695 = direkt1695
  const kurs = begleitet ? new Pultkurs({ layout: LAYOUT, stand: kursstand, kern, sprache: tor.menuesprache,
    textSprache: SPRACHE.id, schreiben: wieder?.schreiben,
    melde: (text, ms) => tafel.fluester(text, ms),
    sichere: d => {
      if (auffrischen || speicher.vorEinlass || warte1695) return
      const text = JSON.stringify(d)
      if (text === letzterKurs) return
      letzterKurs = text
      return speicher.schreibe(standName('grundkurs'), d).catch(() => { if (letzterKurs === text) letzterKurs = null })
    } }) : null
  if (kurs) {
    schreiben.kurs = vorrat.kurs = kurs
    bus.hoere('taste', e => kurs.anschlag(e, schreiben.zeile))
    bus.hoere('zeile', e => { if (e.zeile.grundkurs) kurs.merke() })
    if (warte1695) tor.kurs1695 = () => { warte1695 = false; kurs.merke() }
    else kurs.merke()
  }
  // Die eine Stelle für Tempo und Können. Kennt sie ihn noch nicht, aber der Lernkern schon, beginnt sie mit dessen Tempo
  const spieler = new Spieler({ bus, roh: await liesStand(standName('tempo')) ?? (kern.modell.anschlaege > 50 ? { tempo: kern.tempo, genau: kern.modell.genauGesamt } : null) })
  tor.signal.throwIfAborted()
  // Vom zweiten Abend an hat ein Raum ein Motto. Was davon schon dran war, steht in den Einstellungen, nie im Lernstand
  const mottos = new Mottos({ liste: MOTTOS, bus, uhr, kern, klang, lies: p => hole(p, 'text'), merk: einstellungen.mottos ??= {}, merke: () => speichere('einstellungen', einstellungen), rest: () => nacht.rest })
  // Beim ersten Mal mit diesen Ohrhörern klopft man im Takt ans Tor. Daraus wird, wie spät der Ton am Ohr ist.
  const klopfzeile = () => ({ text: Array(12).fill('●').join(' '), hinweis: englischUI ? 'Tap along with the bass. One key per beat.' : 'Klopf den Bass mit. Jede Taste ist ein Schlag.', wirkungen: [], geschenkt: [], klopfen: true, messen: true, klein: true })
  const einlass = vorrat.einlass.bind(vorrat); vorrat.einlass = () => kurs?.an || tor.verdeckt || einstellungen.versatz[weg()] != null || q.has('ohneklopfen') ? einlass() : [klopfzeile(), ...einlass().map((z, i) => i || z.probe ? z : { ...z, hinweis: englischUI ? 'Go at your own pace from here.' : 'Ab jetzt ganz in deinem Tempo.' })]
  // Wie das Gerät heißt, sagt Chrome nur, wenn es nicht erst fragen muss. Sonst bleibt der Name weg
  const warm = !!(lauf && tor.geschichte?.warm && unsicher(lauf.koennen) && karriere.ort.besucht)
  verbindeRueckkehr({ vorrat, kurs, wieder, karriere, istB, gezielt, warm, ausfall, sprache: spracheUI })
  vorrat.ortstimme741 = !wieder && !zurueck && !istB && !gezielt && !warm && !ausfall &&
    !einstieg.takt && !kurs?.an && !tor.geschichte?.ueben && !tor.geschichte?.warm
  if (gezielt || warm || ausfall) {
    const zuerst = vorrat.einlass
    vorrat.einlass = () => {
      const rest = zuerst()
      const griff = gezielt && karriere.ziel ? lauf.orte[karriere.ziel.nr].lernziel : null
      const vor = fingerprobe({ trezor: ausfall, layout: LAYOUT, sprache: spracheUI, oe: !!bisherigerKurs?.fertig,
        warm, schwach: unsicher(lauf.koennen), folge: karriere.daten.folge, tempo: spieler.tempo,
        ueben: griff?.ueben, gemischt: !!griff && !griff.ueben && !griff.erreicht,
        textSprache: SPRACHE.id, hand: lauf.koennen, zielNr: karriere.ziel?.stufe ?? karriere.ziel?.nr,
        bekannt: Array.from('abcdefghijklmnopqrstuvwxyz ').filter((z, i) => lauf.koennen.best[i] > 0).join('') })
      rest.splice(rest[0]?.klopfen ? 1 : 0, 0, ...vor.map(z => ({ ...z, messen: true })))
      return rest
    }
  }
  let geraet = ''; const schauGeraet = () => navigator.mediaDevices?.enumerateDevices?.().then(l => { geraet = l.find(d => d.kind === 'audiooutput' && d.deviceId === 'default')?.label ?? '' }, () => {}); schauGeraet(); tor.hoere(navigator.mediaDevices, 'devicechange', schauGeraet)
  let nochmal = false; new Abgleich({ bus, uhr, tonzeit: t => ctx.currentTime - (performance.now() - t) / 1000, fertig: e => { einstellungen.klopfen = [...(einstellungen.klopfen ?? []), { weg: weg(), zahl: e.zahl, versatz: Math.round(e.versatz * 1000), streuung: Math.round(e.streuung * 1000), gemeldet: Math.round(gemeldet() * 1000), ...(geraet && { geraet }) }].slice(-4)
    if (!(e.sicher && e.versatz < .45)) { speichere('einstellungen', einstellungen); if (!nochmal) { nochmal = true; regie.schiebEin(klopfzeile()) } } // einmal nachfragen, sobald der Bass läuft
    else { if (e.versatz > .13 && weg() === 'kabel' && gemeldet() > .06) { einstellungen.funkAb = Math.round(gemeldet() * 900) / 1000 } einstellungen.gemeldet = { ...einstellungen.gemeldet, [weg()]: Math.round(gemeldet() * 1000) / 1000 }; einstellungen.versatz[weg()] = Math.round(e.versatz * 1000) / 1000; uhr.versatz = versatz(); speichere('einstellungen', einstellungen) } } })
  const regie = new Regie({ bus, uhr, schreiben, texte: vorrat, raum: START, eroeffnung: wieder || direkt || einstieg.takt || istB ? WIEDER : EROEFFNUNG,
    boegen: new LernBoegen({ tempo: () => kern.stuecktempo, lernt: () => kern.lernt, abend: () => kern.stand.abend ?? 1, rest: () => nacht.rest, bpm: () => uhr.bpmBei(uhr.schlagGeplant()), letzter: () => plan.length > 1 && !nacht.danach, einzelzeit: () => plan.length === 1 ? nacht.hier.minuten * 60 : 0, traegt: () => tonregie.stueck?.fliesst ?? 1, basst: () => eigenerBass(tonregie.stueck), ohneBreak: () => !!tonregie.stueck?.ohneBreak, zweite: () => zweiStellen(tonregie.stueck), nur: q.get('boegen')?.split(',') }) })
  verbinde({ bus, regie, kern, spieler }); new Kanalprobe({ bus, uhr, mischer, klang }) // nach Regie und TonRegie: Am Tor gilt, was die Finger aufziehen
  const grundstellung = new Grundstellung({ bus, uhr, kern, schreiben, darf: () => !ruht && !regie.wartet && !rast.an && !ruhe.an && !vierTafel.an && !regie.auslauf?.plan })

  // Der Ton lädt und entpackt sich, während das Bild lädt
  // Jeder Floor hat drei gleich laute Fassungen: wie geliefert, näher an der Anlage, mehr Raum. Welche gilt, hat der Spieler im Soundcheck gewählt (einstellungen.anlage), sie gilt für alle Floors
  const FLOORS = RAEUME.filter(r => r.nah).map(r => r.raum), fassung =(n, wahl = einstellungen.anlage) => FLOORS.includes(n) && ['nah', 'weit'].includes(wahl) ? '_' + wahl : ''
  const antworten = new Map()
  const einlass1459 = schutz1459() ? tor.signal : undefined
  const antwort = (n, wahl, halt1459) => {
    const f = `${n}/raumantwort${fassung(n, wahl)}`
    return einmal(antworten, f, async () => {
      const weg = raumDecoder(ctx, klang.ladeplan, f, halt1459 && (()=>!halt1459.aborted))
      const lade = pfad => antwort1459(weg,pfad,halt1459,klang.ladeplan ? ladeplan : null)
      try { return await lade(`raeume/${f}.json`) }
      catch (e) {
        halt1459?.throwIfAborted()
        if (n === 'hof') return lade('raeume/gang/raumantwort_offen.json')
        if (fassung(n, wahl)) return lade(`raeume/${n}/raumantwort.json`)
        throw e
      }
    })
  }
  let klangort = START; const raumanteil = () => fassung('kstreet') ? 1 : einstellungen.raum // der alte Regler „näher, weiter weg“ gilt weiter, bis jemand eine der beiden Fassungen nimmt
  const stellePlatz = () => { const n = klangort, f = fassung(n); raumton.setAmount(raumanteil()); antwort(n).then(r => { if (n === klangort && f === fassung(n)) raumton.enter(r, { seconds: .2 }) }) }
  const pruefton = !gezielt && !warm && !wieder && !zurueck && (leihBoxen || eigeneBoxen && plus === 1)
    ? boxentest(ctx, anlage, klang.finger) : null
  const barnTon = START === 'barn' && (kurs?.an || pruefton)
    ? import('./musik/barntaktil.js').then(m => m.bereiteBarn({ ctx, ziel: kulisse.laut, regie, schreiben, klang, kurs: !!kurs?.an, pruefton })).catch(() => {})
    : null
  const tonquellen = [barnTon, klang.raum(START,new URLSearchParams(globalThis.location?.search).get('stop1636')==='0'?undefined:einlass1459), antwort(START,undefined,einlass1459).then(r => { einlass1459?.throwIfAborted(); return raumton.enter(r, { seconds: .01 }) }), einstieg.bereite(koffer, START, {
    startplatte: !wieder && (einstieg.art === 'auftritt' || einstieg.art === 'ort') ? tor.startplatte : null,
    startpaar: tor.startpaar,
    kurz2615: !wieder && tor.ohneStand && tor.startplatte ? tor.ton?.sitzung2615?.() : null,
    platte: wieder ? wieder.wahl?.raum === START ? wieder.wahl.id : null : tor.ton?.tuer?.zettel.platte.id ?? zettel?.platte?.id }), klang.lade('gemeinsam').catch(e => console.warn('Menge fehlt', e.message)), klang.lade('crowd').catch(e => console.warn('Stimmen der Crowd fehlen', e.message))]
  const puls622=q.get('puls622')==='0'?null:new Puls622({uhr})
  if(puls622)void tonquellen[3].then(platte=>{
    if(!tor.signal.aborted&&platte?.id)puls622.hole(platte.id,tor.signal)
  }).catch(()=>{})
  const ton = Promise.all(tonquellen); ton.catch(() => {}) // gemeldet wird ein Fehler unten beim Warten
  if (fort) {
    const [, klangsatz, raumantwort, platten] = tonquellen
    fort.folge('klang', klangsatz)
    fort.folge('raumantwort', raumantwort)
    fort.folge('platten', platten)
  }

  // Bild
  const lichtraum = async (raum, daten) => { // Lampengruppen eines Raums mit ihren Rollen, in der Reihenfolge der Bühne
    const d = daten?.raum ?? await hole(`${BILDER}${raum}/raum.json`)
    const s = daten?.schichten ?? (typeof d.schichten === 'string' ? await hole(`${BILDER}${raum}/${d.schichten}`) : d.schichten)
    return { raum: { name: raum, gruppen: rollen(namenAus(s), BUECHER[raum].rollen), strahler: d.strahler }, buch: mottos.buch(raum, BUECHER[raum]) }
  }
  let buehne = null
  if (q.get('bild') !== '0') { const [{ Buehne }, { menschen }, { deko }] = await Promise.all([import('./bild/buehne.js'), import("../szene/publikumhand.mjs"), import('./bild/deko.js')]); tor.signal.throwIfAborted()
    buehne = new Buehne({ ladeplan, deko: haken => deko(haken, { lies: () => mottos.z }), menschen: q.get('menschen') === '0' ? undefined : haken => menschen(haken, { filmEnde: tor.signal, fensterplatz, zweiterBarn, eigeneBoxen, vera, crewPlatz }), canvas: $('raum'), ordner: BILDER, schriften: '/bild/schrift/', takt: +(q.get('takt') ?? 30), innen: tor.menueBreite ?? sparbreite201(q,globalThis) ?? (q.has('innen') ? Math.max(640,Math.min(1920,+q.get('innen')||1600)) : ([1920,1600,1440,1280].includes(einstellungen.bildbreite) ? einstellungen.bildbreite : 'auto')) }); Object.assign(buehne.auge, { strength: .40, brighter: 2.4, darker: 7 })
    try {
      // Bei einem verspäteten Raum bleiben die Daten beim alten Bild.
      // Nach Esc keine Texturen mehr hochladen oder Leute einsetzen.
      wache3104?.(buehne)
      grafikpruefung185(buehne.renderer)
      buehne.signal1304 = tor.signal
      const raum = buehne.bereite(START)
      await raum.laeuft
      tor.signal.throwIfAborted()
      if (raum.fehler) { tor.raumfehler1321 = { ursache: raum.fehler, ort: START }; throw raum.fehler }
      let tonDa887 = false, tonFehler893 = false
      if (grafik887) {
        ton.then(() => { tonDa887 = true }, () => { tonFehler893 = true; grafik887(null) })
        grafik887(n893 => (n893 === 6
          ? !tonFehler893 && buehne.nr === 0 && Number.isFinite(buehne.zeit) && buehne.zeit > 0
          : tonDa887) && !tor.signal.aborted && !raum.fehler && !!buehne.lens &&
          !!buehne.stage && !buehne.stage.lost && !buehne.stage.disposed)
      }
      try { if(q.has('hdr850')){
        const licht1502=q.getAll('licht')
        buehne.voll1502=einstellungen.sanft===false&&
          (licht1502.length===0?!q.has('ohneklopfen')&&!q.has('ohnewahl'):
           licht1502.length===1&&['voll','fragen'].includes(licht1502[0]))
      }
      await buehne.lade(START) } finally { grafik887?.(null) }
      tor.signal.throwIfAborted()
    } finally {
      // Erst entsorgen, wenn der laufende Lader den Renderer freigibt.
      if (tor.signal.aborted) buehne.dispose()
      else ladestopp.push(() => buehne.dispose())
    }
  }
  const lichtDaten = await lichtraum(START, buehne?.raum)
  tor.signal.throwIfAborted()
  const licht = new Licht({ bus, uhr, puls622, ...lichtDaten, regie: q.get('licht') === 'alt' ? 'aus' : q.get('regie') ?? 'an' }), warnschild = new Warnschild(document.body)
  fort?.fertig('licht')
  menge.eigeneBoxen = eigeneBoxen
  const wahl1156 = new URLSearchParams(globalThis.location?.search)
  if(gastspiel && !istB && !gezielt && !tor.geschichte?.warm &&
      START==='barn' && leihBoxen && zweiterBarn &&
      !wahl1156.has('atmo864') && wahl1156.get('nacht1156')!=='0'){
    menge.nacht1156=kulisse.nacht1156=true
  }
  const wahl1159=new URLSearchParams(globalThis.location?.search)
  if(!wahl1159.has('auslauf1156') && !wahl1159.has('atmo864') &&
      START==='barn' && leihBoxen && gastspiel && !istB && !gezielt && !tor.geschichte?.warm){
    menge.ruf1159=true
  }
  if(new URLSearchParams(globalThis.location?.search).get('auslauf1156')==='1' &&
      START==='barn' && leihBoxen && gastspiel && !istB && !gezielt && !tor.geschichte?.warm){
    menge.auslauf1156=true
  }
  if(new URLSearchParams(globalThis.location?.search).get('atmo864')==='1' &&
     gastspiel && !istB && !gezielt && !tor.geschichte?.warm &&
     (leihBoxen || START==='elise-indoor' || START==='elise-yard')){
    menge.atmo864=kulisse.atmo864={raum:START,zwei:leihBoxen&&zweiterBarn}
  }
  licht.zustand.ersterBarn = menge.ersterBarn = kulisse.ersterBarn = !!(debuet && !istB)
  const bauBoxen = buehne && START === 'barn' ? await import('./bild/boxen.js') : null
  tor.signal.throwIfAborted()
  const boxen = bauBoxen?.wiese(buehne, eigeneBoxen)
  if (boxen) ladestopp.push(() => boxen.ende())
  // Im Zweifel sanft. Beim Prüfen mit licht=fragen.
  const PRUEFLICHT = { voll: 'voll', sanft: 'sanft', fragen: null }[q.get('licht') ?? (q.has('ohneklopfen') || q.has('ohnewahl') ? 'sanft' : 'fragen')] ?? null
  const lichttext = await optional293(tor.signal,textPfad('texte/worte/lichtwahl.txt'), 'text').catch(() => '')
  tor.signal.throwIfAborted()
  const lichtwahl = new Lichtwahl({ texte: liesLichtwahl(lichttext), einstellungen, zustand: () => licht.zustand, zeige: z => warnschild.zeige(z), melde: (t, ms) => zeige(t, ms, true), speichere: () => speichere('einstellungen', einstellungen), jetzt: () => ctx.currentTime, wand: () => performance.now() / 1000, fest: PRUEFLICHT,
    // Der erste Griff gibt den Stand schon frei, während das Plakat noch ausblendet.
    // Die kurze Lichtwarnung bekommt ihre volle Zeit erst nach dem Entfernen.
    verdeckt: () => tor.verdeckt || $('einlass')?.isConnected || !bereit || ruht || bt.notizbuch.verdeckt || heim.offen || abend.offen || wechsel.geht || document.hidden || !document.hasFocus(),
    gilt: sanft => { kern.auswahl.ohneMarken = new Set(sanft ? ['strobo'] : []) } }) // Bei sanftem Licht keine Strobozeilen.
  if(q.get('anschluss672')!=='0')deckwecker672(bus,koffer,regie,ctx)
  if (licht.puls) licht.puls.kanal = s => tonregie.kanalBei(s)
  const vorgabe1439=q.getAll('spielgriff1416')
  if(!vorgabe1439.length||vorgabe1439.length===1&&vorgabe1439[0]==='1')
    bus.vorwahl1364=(s,ziel)=>(vorgabe1439.length===1||tonregie.kanalBei(s)?.deck?.schleifen?.takt%4===0)&&fenster1416(tonregie,licht.puls,s,ziel)
  if(q.get('anspiel654')!=='0')bus.hoch654=s=>{
    if(tonregie.uebergang||!licht.puls)return false
    const d=tonregie.kanalBei(s)?.deck,p=licht.puls.da?.get(d?.stueck?.id)
    return hoheFigur654(d,p,s)
  } // Lampen folgen den Schlägen des Stücks, das vorn läuft
  mischer.partitur = id => licht.puls?.hole(id) // dieselbe Klatsche für Licht und Hall
  const vermittler = new Vermittler({ bus, uhr, licht, buehne })
  if(buehne)buehne.ventil408=seite=>menge.nebel408(seite)
  const uebernahme = !wieder && !direkt && !istB && !gezielt && !warm &&
    einstieg.art === 'auftritt' && START !== 'barn' && karriere?.s?.beifall?.length > 0
  const fuelle = new Fuelle(bus, { uebernahme: uebernahme ? START : null })
  const tafel = vermittler.tafel({ canvas: $('tafel'), raum: START, vorschau: () => regie.vorschau(), hilfe: z => kern.hilfe(z),
    sprache: spracheUI, fingerhilfe: karriere ? z => kurs?.an ? null : hilfeFuer(karriere.daten.koennen, z) : null }), zeig = new Fingerzeig({ bus, dran: () => tafel.dran(), hilfe: z => kern.hilfe(z) }); tafel.waermeVor(); if (tor.eingang2073) tafel.erste2073 = {}; if (buehne?.pult) Object.assign(buehne.pult, { sprache: spracheUI, finger: zeig, griffe: new Griffanzeige({ bus }) }) // die nächste Taste: unter dem Buchstaben und am Pult
  const uebersicht = new Uebersicht({ eltern: $('buehne'), offen: () => zeichenBis(kern.stand.stufe) }); bus.hoere('lernweg', () => ruht && uebersicht.zeige(true)) // Tastatur in der Pause. In der Pause kann der Lernweg wechseln
  if (buehne?.pult) buehne.pult.schild.quellen = {
    mischer, uhr, tonregie, puls: licht.puls,
    bereit: () => koffer.da.get(regie.naechsterRaum ?? (regie.raum === 'weg' ? regie.ziel : regie.raum))
  }
  const wahltext = await optional293(tor.signal,textPfad('texte/worte/plattenwahl.txt'), 'text').catch(() => '')
  tor.signal.throwIfAborted()
  const paar = new Plattenpaar(tafel), plattenworte = liesPlattenworte(wahltext,SPRACHE.id)
  if (textPfad('texte/') === 'texte/') vorrat.plattensatz = plattensatz(wahltext, { bus, kern, deck: () => mischer.vorn.deck, schlag: () => uhr.schlagAmOhr() })
  let danebenLiegt; const zeigNaechste = e => { if (e?.nach === 'uebergang') return; const s = koffer.da.get(regie.naechsterRaum ?? (regie.raum === 'weg' ? regie.ziel : regie.raum)); if (s !== danebenLiegt) buehne?.pult?.naechste(danebenLiegt = s) }; bus.hoere('moment', zeigNaechste); for (const n of ['platte-gewaehlt', 'platte-von-selbst']) bus.hoere(n, zeigNaechste) // Kommt sie gerade herein, ist sie schon aus dem Koffer und bleibt stehen. Steht der Raumwechsel fest, liegt schon die Platte des neuen Raums daneben

  marken.bild = performance.now(); spalt(.8); await ton; marken.ton = performance.now()
  tor.signal.throwIfAborted()
  klang.ladeplan = koffer.ladeplan = ladeplan
  let gangklang
  if(['auftritt','ort','takt'].includes(einstieg.art)&&plan.length===1&&plan[0].raum===START&&
     wieder?.regie?.raum!=='weg'&&!wieder?.regie?.naechsterRaum&&tonregie.atem===true&&
     bus.musikfluss&&klang.satz&&klang.saetze.get(START)===klang.satz){
    tonregie.steigung.satz274=klang.satz
  }
  const gangton = () => gangklang ??= gangVorbereiten(einstieg, () => Promise.all([
    antwort('gang').then(r => ladeplan.schritt('Raumklang/gang', () => raumton.prepare?.(r))).catch(e => console.warn('Gangklang fehlt', e.message)),
    klang.lade('weg').catch(e => { if (e?.name !== 'AbortError') console.warn('Wegklang fehlt', e.message) })
  ]).then(() => {}))
  const neu = new Map(), nacht = einstieg.nacht(spieler, { bus, uhr, regie, plan,
    lade: vorladen({ buehne, plan: ladeplan, hat: r => !!BUECHER[r], neu, licht, lichtraum, mottos, antwort, raumton, koffer, klang, gangton, himmel, kulisse, steigung: tonregie.steigung, hier: () => nacht.hier.raum }),
    zieheUm: async raum => {
      const L = neu.get(raum)
      if (!L) return
      ladeplan.notiere('Tür/' + raum)
      umzug1304++
      try {
        await buehne?.lade(raum)
      } catch (e) {
        if (aktiv1304 && tor.signal.aborted) return
        if (!aktiv1304 || e?.code !== 'B1304_LICHT') throw e
        if (einstieg.geht || fenster.gesperrt) return
        console.warn('Raumwechsel', e.message)
        try {
          await einstieg.zurueck(tor.ausgang ? adresse => tor.ausgang(adresse, {
            art: einstieg.art, raum, gast: tor.WER?.id, fortsetzen: true
          }) : undefined)
        }
        catch (grund) { console.warn('Rückkehr', grund?.message) }
        return
      } finally { umzug1304-- }
      if (tor.signal.aborted) return
      await buehne?.schmuecke(raum === 'gang' ? null : mottos.motto(raum)).catch(e => console.warn('Deko fehlt', e.message))
      const ab = ladeplan.uhr()
      licht.setzeRaum(L.raum, L.buch)
      licht.saal = 0
      if (raum !== 'gang') neu.delete(raum)
      ladeplan.buche('Licht einsetzen/' + raum, ab)
    },
    gang: () => neu.has('gang'),
    raumklang: (name, sekunden) => { klangort = name; stelleBass(Math.min(sekunden, 5)); if (!ruht) lautheit(sekunden / 3); antwort(name).then(r => { if (klangort === name) raumton.enter(r, { seconds: sekunden }) }).catch(e => console.warn('Raumantwort fehlt', e.message)); klang.raum(name === 'gang' || name === 'hof' ? 'weg' : name).catch(e => console.warn('Klangsatz fehlt', e.message)) } })
  raumton.setAmount(raumanteil()); raumton.setBody(einstellungen.koerper)

  const kopf = await optional293(tor.signal,'daten/kopfhoerer.json').catch(() => null); let profil = null
  tor.signal.throwIfAborted()
  let neuerWeg = null
  /** Kräftigerer Bass je Raum (musik/bass.js) vor dem Ausgleich der Ohrhörer. */
  const bassIn = (raum, laut) => mitBass(einstellungen.koerper, kopf[profil === 'funk' ? 'denon-perl-pro' : 'neutral'], raum, laut)
  const stelleBass = (sek = .05) => { if (!kopf) return; const b = bassIn(klangort, Math.min(einstellungen.laut, deckel)); raumton.setProfile(b.filter, { preamp: b.preamp, seconds: sek }) }
  const stimmeAb = () => {
    if (profil && (ruht || ctx.state !== 'running' || !ctx.outputLatency)) return // in der Pause meldet Chrome keinen brauchbaren Wert
    const w = weg(), vorher = profil; if (w === profil) { neuerWeg = null; return } if (vorher && neuerWeg !== w) { neuerWeg = w; return } // erst was zweimal hintereinander gilt, zählt
    profil = w; neuerWeg = null; stelleBass()
    if (vorher && w === 'kabel') pause(true) // Ohrhörer weg: nie auf dem Lautsprecher weiterspielen
    else if (vorher && !kurs?.an && einstellungen.versatz.funk == null && !q.has('ohneklopfen')) regie.schiebEin(klopfzeile())
  }

  // Leise anfangen, die gewählte Lautstärke langsam holen.
  let stumm = !!tor.stumm || (tuerbass?.nimmStumm() ?? !!sprung?.stumm), meldung = 0, deckel = direkt ? 1 : .55, ruht = false, bereit = false // Escape erst nach dem Laden
  // Steht die Tonuhr, bleibt die Warnung.
  const warnt = () => Number.isFinite(lichtwahl.vollAb) || ctx.currentTime < lichtwahl.schildBis || lichtwahl.vollAb !== null && lichtwahl.schildBis > 0 // Die Ankündigung wartet noch auf das Ende der kurzen Warnung
  let hinterher = null // was während der Lichtwarnung kam
  const zeige = (t, ms = 1400, licht = false) => {
    if (!licht && warnt()) { hinterher = [t, ms]; return }
    const z = $('zeichen'); z.textContent = t; z.style.opacity = 1; clearTimeout(meldung); if (!warnt()) hinterher = null // was wartet, kommt nach der letzten Warnung
    if (ms < 1e6) meldung = setTimeout(function aus() {
      if (warnt()) meldung = setTimeout(aus, 250)
      else if (hinterher) zeige(...hinterher)
      else z.style.opacity = 0
    }, ms)
  }
  const stelle = (wert, sek, musik = sek) => { if(wert===0)bus.klang225=null; tuerbass?.stelleStumm(wert === 0); for (const g of [regler.gain, mengenregler.gain, himmel.laut.gain, kulisse.laut.gain]) { g.cancelScheduledValues(ctx.currentTime); if (sek === 0) g.setValueAtTime(wert, ctx.currentTime); else g.setTargetAtTime(wert, ctx.currentTime, g === regler.gain ? musik : sek) } }
  const staerke = (l, raum) => l ** 1.7 * luft(einstellungen.koerper, l, raum) // Reglerstellung zu einer Lautstärke
  const lautheit = (sek = .08, musik = sek) => stelle(stumm ? 0 : staerke(Math.min(einstellungen.laut, deckel), klangort), sek, musik)
  const lauter = d => { stumm = false; einstellungen.laut = klemm(Math.round((Math.min(einstellungen.laut, deckel) + d) * 20) / 20, .05, 1); deckel = 1; if (!ruht) lautheit(); stelleBass(); zeige(`${englischUI ? 'Volume' : 'Lautstärke'} ${Math.round(einstellungen.laut * 100)}`); speichere('einstellungen', einstellungen) }
  const tasten = { ArrowUp: () => lauter(.05), ArrowDown: () => lauter(-.05), ArrowLeft: () => { stumm = !stumm; if (!ruht) lautheit(); zeige(stumm ? stummHinweis : (englischUI ? 'Sound on' : 'Ton an'), stumm ? Infinity : 1400) }, ArrowRight: () => lichtwahl.schalte(), F9: () => lichtwahl.sofortSanft(), Tab: () => {}, Escape: () => { if (bereit) bt.notizbuch.offen ? bt.notizbuch.zu() : heim.offen ? (amSchluss = !amSchluss) : pause() } }
  // Raumwechsel: In der Pause stehen die Räume da, ihre Zahl wechselt sofort. Vor der Eingabe angelegt, sonst zählte die Zahl auch als Buchstabe. Nach dem letzten Ton holt Esc sie ebenso
  nacht.rueckweg = rueckweg
  const raeume = raumliste(r => !!BUECHER[r], spracheUI)
  const heimweg = rueckweg && raeume.find(r => r.raum === rueckweg.raum)
  if (heimweg) heimweg.zurueck = true
  const raumtafel = new Raumtafel({ eltern: $('buehne'), liste: raeume, sprache: spracheUI }); let amSchluss = false, pegel = 1
  if (!einstieg.normal) for (const r of raeume) r.adresse = einstieg.ziel(r.raum)
  if (q.get('ladelog') === '1') for (const r of raeume) r.adresse += '&ladelog=1'
  const raumwahl = !frei2942() && zahlentafel && globalThis.history?.state?.gefuehrt !== true
  const wechsel = new Raumwechsel({ ziel, liste: raeume,
    besuche: r => einstieg.normal ? besuche(r, { ...reise, nacht, regie, mottos, licht }) : r.adresse,
    offen: () => raumwahl && !einstieg.geht && !tor.verdeckt && bereit && (ruht || heim.offen && amSchluss) && !bt.notizbuch.offen && !tafel.antwort, laeuft: () => ruht ? regie.raum : null, weiter: () => pause(false), sanft: () => { if (!lichtwahl.gewaehlt) return; lichtwahl.sofortSanft(); merk?.setItem('sanft', '1') }, zeige: r => raumtafel.geht(r), blaettere: s => raumtafel.blaettere(s), geh: a => {
      const r = nacht.rueckweg?.adresse === a ? nacht.rueckweg.raum : wechsel.geht.raum
      if (einstieg.eigen || stumm) merk?.setItem('sprung', JSON.stringify({ adresse: a, wer: WER?.id ?? null, raum: r, stumm }))
      if (regie.moment && regie.moment !== 'einlass') { merk?.setItem('raumwechsel', a); merk?.setItem('raumwechsel-wer', WER?.id ?? '');
      const abgelegt = regie.moment === 'ende' && abend.offen === false && bt.buch.hat(bt.sammler.n)
      merk?.setItem('heute', JSON.stringify(abgelegt ? null : { platten, blatt: einstieg.normal && regie.moment !== 'ende' ? bt.standHeute() : undefined, wer: WER?.id ?? null, hand: handstand(), gefragt: !!vorhin?.schon, abend: { anschlaege: abend.anschlaege, drops: abend.drops, gestellt: abend.gestellt }, gesamt: nacht.gesamt, plattenzeit: regie.plattenzeit?.stand })); const l = Math.min(einstellungen.laut, .55); try { if (r && !q.has('ohnetuer')) hinterlege(merk, { adresse: a, raum: r, stueck: (abgelegt || r === 'kisskat' && koffer.raum === r ? Koffer.ausStand({ katalog, einstellungen, heute: abgelegt ? null : { platten } }) : koffer).waehle(r), laut: staerke(l, r), bass: kopf && bassIn(r, l), stumm }) } catch (e) { console.warn('Kein Bass hinter der Tür:', e.message) } } if (lichtwahl.gewarnt) merk?.setItem('gewarnt', '1'); else merk?.removeItem('gewarnt'); location.replace(a) }, // ersetzt diese Seite, so führt Alt und Pfeil links weiter zur Raumwahl
    vorher: () => {
      if (!raumwahl || fenster.gesperrt || fenster.abgegeben) throw new KeinEintritt()
      const g = summe.master.gain, t = ctx.currentTime; pegel = g.value; g.cancelScheduledValues(t); g.setValueAtTime(pegel, t); g.linearRampToValueAtTime(0, t + .28); einstellungen.raumtaste = true
      vorbei = true // Die gemerkte Nacht gilt nicht mehr. Sonst holte sie den alten Raum zurück, wenn die neue Adresse zufällig dieselbe ist
      const alles = [[standName('lernen'), kern.zustand(Date.now(), !!regie.schreiben.zeile)], ['nacht', null], ['einstellungen', einstellungen], ...(kurs && !auffrischen ? [[standName('grundkurs'), kurs.stand()]] : []), ...bt.stand()].map(([n, d]) => speicher.schreibe(n, d))
      return Promise.race([Promise.all([new Promise(r => setTimeout(r, 300)), ...alles]), new Promise((_, nein) => setTimeout(() => nein(new Error('dauert zu lang')), 5000))]) },
    daneben: e => { console.warn('Raumwechsel:', e.message); vorbei = false; merk?.removeItem('sanft'); const g = summe.master.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(pegel, ctx.currentTime, .05); zeige(englischUI ? 'Could not save. Press the number again.' : 'Das Speichern ging nicht. Drück die Zahl noch einmal.', 5000) } })
  vorrat.horche(ziel, () => bereit && !ruht && !eingabe.umleitung && eingabe.aktiv && !lichtwahl.offen && !bt.wartet); vorrat.anlass.lage = lageVon({ regie, nacht, koffer, uhr, menschen: () => buehne?.menschen }) // was über die nächste Platte und die Leute gesagt wird, muss stimmen
  if (karriere) tasten.Tab = () => {
    if (!bereit || ruht || vorbei || tor.verdeckt || eingabe.umleitung || !schreiben.zeile?.warm || regie.moment !== 'einlass') return
    const rest = regie.schlange.filter(z => !z.warm)
    if (!rest.length) return
    regie.schlange = rest
    regie.gesamt = regie.getippt + rest.reduce((n, z) => n + z.text.length, 0)
    schreiben.setze(regie.schlange.shift())
    sichere()
  }
  const eingabe = new Eingabe({ ziel, schreiben, tasten })
  // Nachtbuch und Takt-Modus
  const bt = await new BuchUndTakt({ speicher, bus, uhr, kern, spieler, regie, schreiben, klang, eingabe, tafel, eltern: $('buehne'), tonzeit: t => ctx.currentTime - (performance.now() - t) / 1000, raum: START, lernstand, einstellungen, anzeige: () => buehne?.pult?.griffe,
    klopfen: () => einstellungen.versatz[weg()] != null || q.has('ohneklopfen') ? null : klopfzeile(), darf: () => !rast.an && !regie.wartet && darf('takt', besetzt()) && !ruhe.an && !vierTafel.an && !regie.auslauf?.plan }).lade(heute?.blatt, spracheUI)
  tor.signal.throwIfAborted()

  stimmeAb(); setInterval(stimmeAb, 500)
  bus.hoere('moment', e => { if (e.nach === 'groove' && deckel < .8) { deckel = .8; stelleBass(5); if (!ruht) lautheit(12) } })
  // Am Feuer tippt fünf Minuten niemand. Auf Akku ginge der Bildschirm nach drei Minuten aus
  const wache = bildschirmwache(tor.signal, navigator.wakeLock)
  const halteWach = () => { if (!ruht) wache.wach() }
  /** Wer selbst Schluss macht, beginnt beim nächsten Mal eine neue Nacht. */
  const heimwaerts = () => {
    if (frei2942()) {
      void einstieg.zurueck()
      return englischUI ? 'Back to free play.' : 'Zurück zum freien Spiel.'
    }
    vorbei = true; Promise.all([bt.schliesse(), speicher.schreibe(standName('lernen'), kern.zustand(Date.now(), !!regie.schreiben.zeile)), speicher.schreibe('nacht', null), ...(karriere ? [speicher.schreibe('karriere', karriere.stand())] : []), ...(kurs && !auffrischen ? [speicher.schreibe(standName('grundkurs'), kurs.stand())] : [])]).then(() => window.close(), () => { vorbei = false; (heim.offen ? heim : pausentafel).auf(fehlerSpeichern) }); return englischUI ? 'Get home safe.' : 'Komm gut heim.' }
  /** Jemand anderes legt auf. Diese Nacht bleibt gemerkt: Kommt derselbe Mensch bald zurück, geht sie weiter. Erst speichern, dann gehen */
  const anDieTuer = () => {
    if (tor.ausgang) {
      tor.spielerwahl = true
      einstieg.zurueck().then(ok => { if (!ok) tor.spielerwahl = false })
      return englischUI ? 'Switching players.' : 'Zur Spielerwahl.'
    }
    const aktuell = wo()
    Promise.all([...bt.stand(), ...(karriere && !einstieg.zusammen1563(aktuell, nacht) ? [['karriere', karriere.stand()]] : []), [standName('lernen'), kern.zustand(Date.now(), !!regie.schreiben.zeile)], ...(kurs && !auffrischen ? [[standName('grundkurs'), kurs.stand()]] : []), ['nacht', aktuell], ['einstellungen', einstellungen]].map(([n, d]) => speicher.schreibe(n, d))).then(() => { merk?.removeItem('gast'); location.assign(zurTuer(location.pathname + location.search, merk, WER.id, aktuell)) }, () => pausentafel.auf(fehlerSpeichern)); return englischUI ? 'Back to the door.' : 'Zur Tür.' }
  const setzeit = () => gastspiel && !istB ? nacht.setzeit : null
  function pausenbild175(z) {
    const tafeltext = pausenzeit(z, setzeit(), spracheUI)
    if (z.frage || !tafeltext.frage || einstieg.art !== 'auftritt' || !pausentafel.worte['zum anfang'] ||
        pausentafel.mehr || pausentafel.hilfe?.offen || bt.notizbuch.offen) return tafeltext
    // Dieselbe Zeilenbreite und Schrift wie Tafel.#wahlreihen und Tafel.#umbruch.
    const c = tafel.c, w = tafel.lage.w
    const tipps = spracheUI === 'en'
      ? ['Type a command · Esc for menu', 'Type a word · Esc for menu', 'Esc for menu']
      : ['Befehl eintippen · Esc zum Menü', 'Wort tippen · Esc zum Menü', 'Esc zum Menü']
    c.save()
    try {
      c.font = '560 50px Tafel, sans-serif'
      const breite = z.worte.reduce((n, wort) => n + Math.ceil(c.measureText(wort).width) + 35, -35)
      c.font = breite > w - 90 ? '560 32px Tafel, sans-serif' : '560 40px Tafel, sans-serif'
      for (const tipp of tipps) {
        const frage = tafeltext.frage + '   ·   ' + tipp
        if (c.measureText(frage).width <= w - 70) return { ...tafeltext, frage }
      }
      return tafeltext
    } finally { c.restore() }
  }
  const pausentafel = new Pause({ zeige: z => tafel.zeige(pausenbild175(z)), worte: {
    weiter: () => { pause(false) }, lauter: () => { lauter(.05); return `${englischUI ? 'Volume' : 'Lautstärke'} ${Math.round(einstellungen.laut * 100)}` }, leiser: () => { lauter(-.05); return `${englischUI ? 'Volume' : 'Lautstärke'} ${Math.round(einstellungen.laut * 100)}` },
    ohren: () => { const steht = schreiben.zeile?.klopfen, imTakt = bt.takt.art === 'modus'; if (!steht && !imTakt) regie.schiebEin(klopfzeile()); pause(false); if (!steht && imTakt) bt.insTakt(klopfzeile()) }, klang: () => { pause(false); if (!lichtwahl.offen && !abend.offen) hoere(['bass', 'platz']) /* Unter dem Warnschild und beim Abschied nähme die Hörprobe sonst die Tasten weg */ }, schluss: () => heimwaerts() } }); lernworte(pausentafel.worte, { kern, vorrat }); const buchworte = () => { bt.worte(pausentafel.worte, { weiter: () => pause(false), auf: () => pausentafel.auf(), tafel: pausentafel }); if (WER && !frei2942()) {
      const w = pausentafel.worte, { schluss } = w
      delete w.spieler
      delete w.schluss
      w.spieler = anDieTuer
      if (schluss) w.schluss = schluss
    } }
  const saetze = await optional293(tor.signal,textPfad('texte/worte/gerade.txt'), 'text').catch(() => '')
  tor.signal.throwIfAborted()
  if (saetze) pausentafel.hilfe = new Hilfe({ bt, uebersicht, weiter: pausentafel.worte.weiter, texte: saetze, schild: buehne?.pult?.schild, verberge: () => { if (!warnt()) $('zeichen').style.opacity = 0 }, sanft: () => lichtwahl.sanft, sichere: () => speichere('einstellungen', einstellungen) })
  // Beim ersten Mal mit diesen Ohrhörern: den Bass einstellen, während die erste Platte läuft. Wo man steht, kommt einmal nach dem ersten Drop, zwischen zwei Zeilen im Groove. Vorher hielte es ihn auf
  const hoerprobe = new Hoerprobe({ werte: einstellungen, zeige: z => tafel.zeige(z), vergleich: () => FLOORS.includes(klangort), laeuft: () => !ruht, stelle: w => { raumton.setBody(w.koerper, { seconds: .3 }); stelleBass(.3); lautheit(.3); stellePlatz() },
    fertig: (werte, { beantwortet }) => {
      regie.wartet = lichtwahl.offen || bt.wartet || mottos.offen; regie.letzteTaste = uhr.jetzt()
      if (bt.wartet) bt.nachPause(); else eingabe.umleitung = nachHoerprobe({ lichtwahl, mottos, abend, rast })
      if (beantwortet && hoerprobe.verglichen) werte.gehoert = { ...werte.gehoert, [weg()]: true }
      speichere('einstellungen', einstellungen); bt.wecke()
    } })
  const hoere = was => { bt.ruhe(); regie.wartet = true; eingabe.umleitung = (z, code) => hoerprobe.tippe(z, code); if (was.includes('platz') && FLOORS.includes(klangort)) for (const w of ['nah', 'weit']) antwort(klangort, w).then(r => raumton.prepare?.(r)).catch(() => {}); hoerprobe.auf(was) }
  // Früher auch über die Prüfadresse:
  // ?platz fragt zum Prüfen schon im ersten Groove
  // Jetzt öffnet nur „klang“ in der Pause beide Vergleiche.
  // Nach dem letzten Ton: bleiben oder heimgehen. Beides sind Wörter.
  const heim = new Pause({ zeige: z => tafel.zeige(z), worte: {
    bleiben: () => { heim.zu(); delete bt.sammler.n.bilanz; eingabe.umleitung = null; tafel.zeige(null); tafel.leere(); nacht.bleibe(20); const s = uhr.naechster(16, .2); tonregie.beginne(s); regie.bleibe(s) },
    buch: () => { bt.schlageAuf(() => heim.auf(englischUI ? 'One more track?' : 'Noch ein Stück?')) }, schluss: () => { heimwaerts() } } })
  const plattenwahl = !wahldaten ? null : new Plattenwahl({ sprache: spracheUI, bus, regie, koffer, kern, uhr, schreiben, worte: plattenworte, wunsch: wieder?.wahl?.raum === START ? wieder.wahl : null, melde: zeige, zeige: z => paar.zeige(z && { ...z, oder: plattenworte.oder }), darf: () => !kurs?.an && !ruht && !regie.wartet && !rast.an && !vierTafel.an && !regie.auslauf?.plan && eingabe.aktiv && !eingabe.umleitung, bleibt: () => nacht.rest > Math.min(140, nacht.hier.minuten * 20) + 120, ohneHand: () => bt.takt?.art === 'modus' }); bt.notizbuch.plattenworte = plattenworte
  if (plattenwahl?.wunsch) bt.sammler.gewaehlt = plattenwahl.wunsch.id
  // Der große Break: am Feuer schreibt sich die Tafel selbst
  // Fünfzig Minuten getippt, und kein Feuer in Sicht: Eine Platte läuft allein, die Hände haben frei. Sie muss noch vor den Gipfel dieses Raums passen
  const tour = karriere && !istB && !gesperrt.has('karriere') ? karriere.auftritt({
    bus, nacht, wieder, beginn: einstieg.beginn, sprache: spracheUI, ueben: gezielt
  }) : null
  const momentnacht = tour?.nacht ?? nacht
  const handVorher = tour ? tour.war : (wieder ?? heute)?.hand
  const handruhe = regie.handruhe = new Handruhe({
    bus, traegt: () => (tonregie.stueck?.fliesst ?? 1) >= .45, war: handVorher,
    nach: +q.get('handruhe') || undefined, darf: () => platz(regie, nacht), eilt: () => !platz(regie, nacht, 300)
  })
  // Die Partitur liegt schon während des Übergangs bereit. Bis die Messung
  // da ist, zieht die Karte nicht. Der Vierertakt des Licht-Ersatzes zählt nie.
  bus.hoere('uebergang', e => { if (regie.raum === 'rombus') licht.puls.hole(e.stueck.id) })
  const vierTafel = new VierTafel({ bus, uhr, tafel })
  const gastNeu = (kern.stand.abend ?? 1) === 1 && (!lernstand || kern.eingestuft?.art === 'neu')
  const besetzt = () =>
    (fenster.gesperrt || vorbei || wechsel.geht ? RECHT.wechsel : 0) |
    (ruht || hoerprobe.offen || bt.notizbuch.offen ? RECHT.pause : 0) |
    (kurs?.an || gastNeu && !nacht.nr && !direkt && momentnacht.gesamt < 25 * 60 ? RECHT.einstieg : 0) | // ein ganzer Abend an einem Ort bliebe sonst ohne Momente
    (bt.takt.an || bt.wartet ? RECHT.takt : 0) |
    (schreiben.zeile?.messen || vorrat.buch || kern.check ? RECHT.messung : 0) |
    (ruhe.an ? RECHT.handruhe : 0) |
    (vierTafel.an || regie.auslauf?.plan ? RECHT.moment : 0)
  licht.belegt = regie.belegt = besetzt
  licht.torLektion288 = () => kurs?.an || schreiben.zeile?.grundkurs || schreiben.zeile?.fingerprobe
  licht.torZeile288 = (e,maske) => {
    const z=schreiben.zeile, id=licht.raum?.name
    const rest303=!e&&z?.probe&&z.messen&&!z.grundkurs&&!z.fingerprobe
    if((id!=='rombus'&&id!=='berghall') || licht.zustand.moment!=='einlass' ||
      vorrat.buch || licht.torLektion288() || z?.klopfen || z?.probe && !rest303 ||
      z?.gemischt || z?.oder || z?.wahl || z?.moment && z.moment!=='einlass')return false
    if((kern.check || (maske & RECHT.messung)) && !rest303 && (z || e) && !(z?.messen===true && z.barnRueckkehr===true &&
      z.moment==='einlass' && z.art==='zeile'))return false
    // Nach dem letzten Anschlag kann die Zeile schon weg sein.
    if(!e)return true
    return !!z && e.eigen213===true && e.richtig===true && !e.still && !e.geschenkt &&
      !e.repeat && !e.maustaste && e.code!=='Enter' && e.code!=='NumpadEnter' &&
      Number.isInteger(e.finger) && e.finger>=0 && e.finger<=9 && e.hand===(e.finger<5?'l':'r') &&
      e.pos>=0 && e.neu===e.pos+1 && schreiben.pos===e.neu &&
      z.text[e.pos]===e.zeichen && !z.geschenkt?.includes(e.pos)
  }
  const momentwahl = regie.momentwahl = new Momentwahl({
    bus, hand: handruhe, regie, nacht: momentnacht, messseite: () => abend.messseite(), platte: () => tonregie.stueck, puls: id => licht.puls.hole(id),
    bereit: v => menge.kannVier && !bt.wartet && !hoerprobe.offen && !eingabe.umleitung &&
      (!buehne?.menschen || !!buehne.menschen.klatschplaetze?.(v)),
    abend: kern.stand.abend ?? 1, war: handVorher,
    gestern: tour ? tour.gestern : einstellungen.momentfolge, belegt: besetzt, sichere: () => sichere(),
    merke: tour ? undefined : orte => {
      einstellungen.momentfolge = orte
      speichere('einstellungen', einstellungen)
    }
  })
  // Auch eine leere Tippuhr trägt noch die Erinnerung an die letzte Szene.
  tour?.verbinde(handruhe, momentwahl)
  const handstand = () => ({ ...(handruhe.stand() ?? { still: 0, zeit: Date.now() }),
    sekunden: handruhe.sekunden, momente: momentwahl.stand() })
  const auslauf = regie.auslauf = new Auslauf({
    regie, nacht: momentnacht, uhr, tonregie, koffer, kern, vorrat, tafel, buch: momentwahl.buch,
    // Die Platzfrage liegt im Menü. Der Grundkurs und eine laufende Messung haben Vorrang.
    messung: () => kurs?.an || abend.messseite(),
    gesperrt: () => ruht || !!eingabe.umleitung || hoerprobe.offen || bt.wartet || bt.takt.an || bt.notizbuch.offen
  })
  const ruhebogen = new Ruhebogen({ bus, uhr, klang, figur: () => bus.musikfluss ? [] : motiv.noten }) // der Raum übernimmt, und im Break kehrt die eigene Figur zurück
  let ruhen = 0; const ruhe = new Rast({ bus, uhr, tafel, szenen: liesSzenen(await optional293(tor.signal,textPfad('texte/handruhe.txt'), 'text').catch(() => '')), abend: () => (kern.stand.abend ?? 1) - 1 + ruhen++, zurueck: () => regie.brichAuf(), wort: 'weiter', wann: e => e.art === 'frei', anfang: 1.5, ende: 29, wartet: () => !schreiben.fertig })
  tor.signal.throwIfAborted()
  // Einmal je Nacht fragt jemand nach einer Platte, die er selbst ausgesucht hat
  const vorhin = regie.vorhin = !wahldaten || q.has('ohnevorhin') ? null : new Vorhin({ bus, regie, kern, saetze: liesVorhin(await optional293(tor.signal,textPfad('texte/worte/vorhin.txt'), 'text').catch(() => '')), worte: plattenworte.worte, zeige: z => tafel.zeige(z), jetzt: () => uhr.jetzt(), nr: () => kern.stand.abend ?? 1, darf: () => !kurs?.an && !ruht && !regie.wartet && !eingabe.umleitung && !vierTafel.an && !regie.auslauf?.plan && bt.takt?.art !== 'modus', schon: !!(wieder ?? heute)?.gefragt })
  tor.signal.throwIfAborted()
  { const wahl = schreiben.ohneZeile; schreiben.ohneZeile = (z, t, extra) => vierTafel.an || !!auslauf.plan || (ruhe.an ? (ruhe.tippe(z), true) : vorhin?.offen ? (vorhin.tippe(z, t, extra), true) : wahl?.(z, t, extra)) }
  const hof = new Hof({ bus, uhr, klang, nah: menge.raus, platte: () => {
    if (regie.raum !== 'weg' || regie.moment !== 'rast' || regie.geplant || !regie.ziel) return null
    const s = koffer.bereit(regie.ziel)
    // Ein Wunsch aus dem alten Raum kann die erste Platte an der Tür noch ersetzen.
    if (!s || regie.wahl?.wunsch && regie.wahl.wunsch.id !== s.id) return null
    return s
  } }), rast = new Rast({ bus, uhr, tafel, szenen: liesSzenen(await optional293(tor.signal,textPfad('texte/hof.txt'), 'text').catch(() => '')), abend: () => (kern.stand.abend ?? 1) - 1, zurueck: () => regie.brichAuf() })
  tor.signal.throwIfAborted()
  bus.hoere('moment', e => { if (ruht) return; if (e.nach === 'rast') eingabe.umleitung = z => rast.tippe(z); else if (e.von === 'rast') eingabe.umleitung = null }) // in der Pause gehören die Tasten der Pausentafel, danach verteilt pause(false) sie neu
  const abend = new Abend({ bus, kern, vorrat, nacht, platten: () => [...new Set(platten)].map(id => katalog.stuecke.find(s => s.id === id)), zeige: z => {
    if (ruht) return
    tafel.zeige(z)
    if (!z) tafel.leere()
  }, fertig: satz => {
    if (nacht.abschluss && quittung) {
      abschied?.ende()
      einladungWeg?.()
      tafel.zeige(null)
      tafel.leere()
      eingabe.umleitung = () => {}
      return quittung.auf(nacht.abschluss, () => bt.schliesse())
    }
    if (ruht) pause(false)
    eingabe.umleitung = z => heim.tippe(z)
    bt.schliesse().finally(() => heim.auf(satz))
  } })
  bus.hoere('moment', e => {
    if (e.nach === 'ende') { bt.sammler.n.bilanz = abend.satz; eingabe.umleitung = () => abend.tippe() }
  }) // eine Taste blättert den Abspann zu
  new Plattenzeit({ regie, tafel, sekunden: () => nacht.gesamt, stand: (wieder ?? heute)?.plattenzeit,
    darf: () => !ruht && !regie.wartet && !eingabe.umleitung })
  async function pause(an = !ruht) {
    if (an) blitzpause(!heim.offen || document.hidden || !document.hasFocus()) // am Ende des Abends gibt es keine Pause, da darf auch das Licht nicht hängen bleiben
    if (an && eingabe.aufwachen) {
      // Neuer Pausenwunsch oder Esc auf dem Weg zurück zur Tür.
      eingabe.aufwachen = null
      pause.seit = { gestoppt: true }
      ctx.suspend().catch(() => {})
    }
    if (wechsel.geht) return
    if (an && !ruht) { bt.vorPause(); lichtwahl.vorPause() }
    if (an === ruht || heim.offen || eingabe.aufwachen) return
    let nachholen
    if (!an && (ctx.state !== 'running' || pause.seit?.gestoppt)) {
      // Die Tafel bleibt zuständig, bis der Browser die Tonuhr freigibt.
      const vorher = eingabe.umleitung
      nachholen = eingabe.aufwachen = []
      let laeuft = false
      try { await ctx.resume(); laeuft = ctx.state === 'running' } catch {}
      if (eingabe.aufwachen !== nachholen) return
      eingabe.aufwachen = null
      if (!laeuft || !ruht || tor.signal?.aborted || einstieg.geht || wechsel.geht ||
          heim.offen || fenster.gesperrt || gestuerzt || eingabe.umleitung !== vorher) return
    }
    ruht = an; bt.pause(an); uebersicht.zeige(an)
    if (an) { nacht.messe?.(false); einladungWeg?.(); szene?.pause() }
    abschied?.pause(an)
    if(an && tonregie.offen248)bus.sende('deckpause249',{})
    const eins = tonregie.landung?.pause(an)
    menge.pause(an, eins)
    kulisse.pause(an)
    himmel.pause(an)
    if (an) {
      if (heft && !istB) heft.ende(abschied?.art)
      if (kurs) kurs.merke()
      // Nur den Abstand über die Pause auslassen. Zeile, Fehler und Serie laufen weiter.
      for (const messung of [bt.spieler, bt.sammler]) if (messung) messung.letzte = null
      bt.kombo?.pause()
      kern.laufVor = undefined; kern.mitschrift?.pause()
      wache.pause(); stelle(0, .12); eingabe.umleitung = (z, code) => pausentafel.tippe(z, code); lernworte(pausentafel.worte, { kern, vorrat }); buchworte(); einstieg.pausenworte(pausentafel); pausentafel.auf(); zeige(`${lichtwahl.texte.taste}  ${lichtwahl.texte['taste sanft']}`, Infinity); const seit = pause.seit = {}; setTimeout(() => {
        if (ruht && seit === pause.seit && !eingabe.aufwachen) {
          seit.gestoppt = true
          ctx.suspend().catch(() => {})
        }
      }, 600)
    }
    else { vorbei = false; pausentafel.zu(); tafel.zeige(null); zeige(stumm ? stummHinweis : '', stumm ? Infinity : 0); abend.nochmal(); vorhin?.nochmal(); eingabe.umleitung = rast.an ? z => rast.tippe(z) : abend.offen ? () => abend.tippe() : null; if (hoerprobe.offen) hoerprobe.auf(), eingabe.umleitung = (z, code) => hoerprobe.tippe(z, code); if (mottos.offen) mottos.nochmal(), eingabe.umleitung = z => mottos.tippe(z); bt.nachPause(); if (lichtwahl.offen) eingabe.umleitung = z => lichtwahl.tippe(z); lichtwahl.nachPause(); halteWach(); lautheit(.4); grundstellung.nachPause() }
    if (!an) blitzpause(document.hidden || !document.hasFocus())
    ruhe.pause(an); rast.pause(an)
    vierTafel.pause(an)
    momentwahl.pause(an)
    auslauf.pause(an)
    if (nachholen) for (const taste of nachholen) {
      if (ruht || einstieg.geht || wechsel.geht || tor.signal?.aborted) break
      taste()
    }
  }
  function blitzpause(an) {
    lichtwahl.ruhe = an
    if (an) { licht.schlaglicht.unterbrich(); licht.wortblitz = null; licht.zustand.wirkung.delete('strobo') }
    lichtwahl.stelle()
  }
  tor.hoere(document, 'visibilitychange', () => { if (document.hidden) pause(true) }) // zurück geht es mit einem Wort, nicht von selbst
  addEventListener('focus', () => { if (!ruht && !document.hidden) blitzpause(false) })
  addEventListener('blur', () => { blitzpause(true); setTimeout(() => { if (!document.hasFocus()) pause(true) }, 1500) }) // ein kleines Fenster davor verdeckt das Spiel nicht, die Tasten sind trotzdem weg
  wache3104?.()
  let sichert3145 = false
  tor.hoere($('raum'), 'webglcontextlost', async e3145 => {
    if (fenster.gesperrt || gestuerzt) return
    if (umzug1304 && buehne) { buehne.verlust1304 = true; return }
    if (aktiv1304 && tor.spiel && !tor.verdeckt && tor.ausgang) {
      // Im Spiel ist der Renderer bereits übergeben. Weder die Testfläche
      // noch die Freigabe durch Esc und auch kein normaler Wechsel zählen.
      if (sichert3145 || tor.vorbei || tor.signal.aborted || einstieg.geht ||
          wechsel.geht || vorbei || tor.einladung || tor.spielerwahl ||
          (fenster.abgegeben && !tor.ohneStand) || !buehne || buehne.stage.disposed ||
          e3145.target !== $('raum') || e3145.target !== buehne.stage.canvas ||
          e3145.target !== buehne.renderer.domElement ||
          !buehne.renderer.getContext().isContextLost()) return
      sichert3145 = true
      const ziel3145 = { art: einstieg.art, gast: tor.WER?.id, raum: regie.raum,
        fortsetzen: !tor.ohneStand && einstieg.art === 'auftritt' }
      // Genau der normale Rückweg. Erst nach bestätigter Übergabe löscht
      // das Tor die Bühne. Die Raumwahl kennt die Lebensdauer freier Gäste.
      try {
        const ok = await einstieg.zurueck(adresse => tor.ausgang(adresse, ziel3145))
        if (!ok && !tor.vorbei && !fenster.gesperrt) zeige(englischUI
          ? 'Graphics interrupted. Could not save. Press Esc to retry.'
          : 'Grafik unterbrochen. Speichern fehlgeschlagen. Mit Esc erneut versuchen.', Infinity)
      } catch {
        // Ein unerwarteter Fehler schon beim Pausieren darf Esc nicht sperren.
        if (!tor.vorbei && !fenster.gesperrt) {
          einstieg.geht = false
          zeige(englischUI ? 'Graphics interrupted. Press Esc to return to the menu.'
            : 'Grafik unterbrochen. Mit Esc zurück ins Menü.', Infinity)
        }
      } finally { sichert3145 = false }
      return
    }
    gestuerzt = true
    // Der verlorene Kontext liefert kein letztes Bild zum Aufräumen.
    setTimeout(() => location.reload(), 1500)
    einladungWeg?.()
    szene?.ende()
  })
  addEventListener('keydown', () => { if (ctx.state === 'suspended' && !ruht) ctx.resume() }, { capture: true })

  // Speichern: nach jeder Zeile. Wo die Nacht steht, auch dazwischen, am Feuer tippt niemand
  const platten = [...((wieder ?? heute)?.platten ?? [])]; let gestuerzt = false
  const wo = () => vorbei && einstieg.normal ? null : einstieg.merke({ nacht, regie, abend, mottos, platten, hand: handstand(), gefragt: !!vorhin?.schon, stuerze, licht, adresse: location.search })
  const sichere = () => {
    if (speicher.vorEinlass || tor.vorbei) return Promise.resolve()
    if (kurs) kurs.merke()
    const stelle1563 = wo()
    if (karriere && !einstieg.zusammen1563(stelle1563, nacht)) speichere('karriere', karriere.stand())
    return speichere('nacht', stelle1563)
  }
  await einstieg.verbinde({ tor, bus, bt, regie, nacht, abend, koffer, tonregie, mottos, fuelle, licht, tafel, klang, rast, ruhe, platten, eingabe, tasten, pausentafel, heim, fenster, pause, sichere, zeige, kern, spieler, lernenSicher, standName, einstellungen, wo, kurs, auffrischen, karriere, heft: istB ? null : heft, bereit: () => bereit, ruht: () => ruht })
  tor.signal.throwIfAborted()
  setInterval(sichere, 20000); bus.hoere('platte-gewaehlt', sichere); bus.hoere('raum', sichere); bus.hoere('moment', e => { if (e.nach === 'ende') sichere() })
  bus.hoere('gipfel-am-ohr', sichere)
  bus.hoere('zeile', () => { speichere(standName('tempo'), spieler.alsJSON()); speichere(standName('lernen'), kern.zustand()); sichere() })
  // Kann auf die nächste Platte schon der Gipfel kommen? Dann braucht sie eine Stelle ohne Kick. Gerechnet wie in Boegen.naechster, eine Platte im Voraus
  const gipfelNah = (r, bpm, tuer, ziel) => {
    const grenze = 140 + 2 * 166 * 240 / bpm
    if (tuer && !['kisskat', 'housegarden', 'elise-yard', 'waterbridge'].includes(r)) return !ziel || nacht.danach.minuten * 60 < grenze
    return !(regie.boegen?.raum === r && regie.boegen.vergeben) && (regie.boegen.letzter() || nacht.rest < grenze)
  }
  function merkeStart2615(koffer, einstellungen, raum, stueck) {
    const einstieg = koffer.angebot2587
    if (!einstieg || koffer.raum != null || einstieg.raum !== raum || einstieg.id !== stueck?.id) return
    const alt = einstellungen.plattenpaar2587
    einstellungen.plattenpaar2587 = {
      ...alt && typeof alt === 'object' && !Array.isArray(alt) ? alt : {},
      [raum]: einstieg.paar
    }
    const kurz = einstieg.kurz2615
    if (kurz) {
      kurz.plattenanfaenge[raum] = [...kurz.plattenanfaenge[raum] ?? [], stueck.id].slice(-3)
      kurz.plattenpaar2587[raum] = [...einstieg.paar]
      kurz.plattenfolge[stueck.id] = ++kurz.nr
    }
    ;(function merkeVier(stand,raum,id,paar) {
  if (!(raum === 'barn' || raum === 'elise-indoor' || raum === 'berghall')) return
  const seite = paar.indexOf(id)
  if (seite !== 0 && seite !== 1) return
  const vorher = stand.plattenrunde2615
  const bisher = vorher?.[raum]
  // Nur vollständig gehörte Übernahmen zählen. Ein absichtlich wiederholter
  // Start ist keine vierte unterschiedliche Platte.
  const starts = Array.isArray(bisher?.starts) && bisher.starts.length < 4
    ? bisher.starts.filter(x => typeof x === 'string') : []
  const tasten = Array.isArray(bisher?.tasten) ? bisher.tasten.slice(-3).filter(t => t === 0 || t === 1) : []
  stand.plattenrunde2615 = {
    ...vorher && typeof vorher === 'object' && !Array.isArray(vorher) ? vorher : {},
    [raum]: {starts:raum === 'barn' ? [id] : [...new Set([...starts,id])], tasten:[...tasten,seite]}
  }
})(kurz ?? einstellungen, raum, einstieg.id, einstieg.paar)
  koffer.angebot2587 = null
  }
  const merkePlatte = (raum, stueck) => {
    if (stueck?.id === 'mode-two') return
    merkeStart2615(koffer, einstellungen, raum, stueck)
    koffer.aufgelegt(raum, stueck, kern.stand.abend ?? 1)
    Object.assign(einstellungen, koffer.stand)
    speichere('einstellungen', einstellungen)
  }
  bus.hoere('radio-am-ohr', ({ stueck }) => merkePlatte('hof', stueck))
  bus.hoere('stueck-am-ohr', ({ stueck, raum, wieder }) => {
    if (stueck?.id === 'mode-two') return
    if (wieder) return
    // Die Tür klingt schon, der Raum wechselt erst am Drop.
    const r = raum ?? (regie.raum === 'weg' ? regie.ziel : regie.raum)
    platten.push(stueck.id); merkePlatte(r, stueck); sichere()
    const bpm = stueck.spieltempo ?? stueck.bpm
    const tuer = raum && regie.raum === 'weg' && nacht.danach?.raum === r, ziel = nacht.plan[nacht.nr + (tuer ? 2 : 1)]
    koffer.packe(r, { bpm, tonart: stueck.tonart, danach: ziel?.rast ? null : ziel?.raum,
      // Bei freiem Schluss kann die laufende Platte jederzeit den letzten Aufbau tragen.
      nachGipfel: !nacht.endlos && !tuer && regie.boegen?.raum === r && regie.boegen.oben,
      schluss: !nacht.endlos && r === nacht.plan.at(-1).raum, mitBreak: gipfelNah(r, bpm, tuer, ziel) }).then(zeigNaechste)
  })
  bus.hoere('stueck-zurueck', ({ stueck }) => { if (koffer.zurueck(regie.raum === 'weg' ? regie.ziel : regie.raum, stueck)) zeigNaechste() })
  for (const name of ['stueck-an', 'radio']) bus.hoere(name, ({ stueck }) => koffer.amPult(stueck))
  let bisher = START
  raeumeKofferAuf(bus, regie, koffer)
  bus.hoere('raum', e => {
    if (bisher !== e.raum) {
      klang.entlade(bisher)
      if (bisher === 'barn') himmel.entlade()
    }
    bisher = e.raum
    for (const f of antworten.keys()) if (!f.startsWith(e.raum + '/') && !f.startsWith('gang/')) antworten.delete(f)
  })
  addEventListener('pagehide', e => {
    if (e.persisted) return
    nacht.verlasse()
    ladeplan.dispose()
  })
  addEventListener('pagehide', () => { if (fenster.abgegeben || (einstieg.geht && !(sichert3145 && einstieg.art === 'auftritt' && !fenster.gesperrt && !tor.vorbei)) || tor.ohneStand || speicher.vorEinlass) return; if (!gestuerzt) stuerze = []
    const paare = []
    const letztes = (name, text) => { if (!gesperrt.has(name) && typeof text === "string") paare.push([name, text]) }
    if (heft && !istB) heft.ende(abschied?.art)
    einstieg.beimSchliessen(letztes)
    browserB166().abschluss(WER?.id, paare)
  })

  // Die Zeit im Raum: eine halbe Stunde goldene Stunde bis Nacht, gemessen an gespielter Musik
  let alt = performance.now(), letzterVersatz = 0, gemessen = false, bilder = 0; const draussen = himmelsstand()
  // Scheitert ein Teil, laufen die anderen weiter: Am 26.12. hielt ein Fehler in der Regie nach einem Absturz auch Ton und Leute an
  const teile = Object.entries({ VierTafel: vierTafel, Regie: istB ? { tick: () => { if (freiB?.an) freiB.tick() } } : regie, Grundstellung: grundstellung, Tonregie: tonregie, Lagen: lagen, Menge: menge, Motiv: motiv, Hof: hof, Rast: rast, Handruhe: ruhe, Ruhebogen: ruhebogen, Vorhin: vorhin, Himmel: himmel, Kulisse: kulisse }).filter(x => x[1]).map(([name, teil]) => [name, () => teil.tick()])
  const tick = () => {
    for (const [name, fn] of teile) schutz.immer(name, fn)
    if (nacht.messe) schutz.immer('Setzeit', () => nacht.messe(bereit && !ruht && !tor.verdeckt &&
      !document.hidden && ctx.state === 'running' && !lichtwahl.offen && !bt.wartet && bt.takt.art !== 'modus' &&
      !regie.wartet && !schreiben.zeile?.klopfen && !hoerprobe.offen && !mottos.offen))
    if (!nacht.ausklang || nacht.abschluss) schutz.immer('Abend', () => abend.tick(uhr.schlagAmOhr()))
    if (!ruht) schutz.immer('Buch und Takt', () => bt.tick())
  }
  if (karriere && !istB && buehne) {
    const { inszenierung } = await import('./abend/inszenierung.js')
    tor.signal.throwIfAborted()
    if (!gestuerzt) szene = inszenierung({ raum: START, buehne, licht, menge, kulisse, uhr, bus, heft, karriere, ctx,
      wahl: momentwahl, sichern: sichere, beginn: einstieg.beginn, wieder,
      einfuehrung: () => kurs?.an && (START !== 'barn' || heft.treffer < 8),
      sperre: () => !bereit || ruht || vorbei || tor.verdeckt || fenster.gesperrt || document.hidden ||
        !document.hasFocus() || wechsel.geht || einstieg.geht || heim.offen || abend.offen ||
        bt.notizbuch.offen || bt.wartet || bt.takt.an || hoerprobe.offen || !!eingabe.umleitung ||
        regie.wartet || regie.letzte || !!regie.auslauf?.plan || abschied?.aktiv || lichtwahl.offen ||
        warnt() || mottos.offen || plattenwahl?.offen || vorhin?.offen || vierTafel.an || ruhe.an ||
        schreiben.zeile?.klopfen || schreiben.zeile?.messen || schreiben.zeile?.warm ||
        schreiben.zeile?.gemischt || einladungWeg?.offen?.() })
  }
  // Text zuerst: Der Raum wird erst gezeichnet, wenn dieses Bild mit dem Text schon abgegeben ist, und erscheint ein Anzeigebild später. So wartet ein Buchstabe nie auf die Grafikkarte
  const raumDanach = q.get('raumdanach') === '1', danach = new MessageChannel(); let offenesBild = null; danach.port1.onmessage = () => { if (offenesBild) { const b = offenesBild; offenesBild = null; schutz.immer('Raum', () => buehne?.zeichne(...b)) } }
  // Jeder Teil steht für sich: Scheitert einer, laufen die anderen weiter, auch die Tafel
  const schutz = new Schutz()
  // Erst nach dem Szenenimport starten. Selbst der erste Takt ist damit geschützt.
  bus.ohr225=()=>uhr.schlagAmOhr()
  bus.deck337=s=>tonregie.kanalBei(s).deck.stueck
  bus.bereit2935=()=>{
    const u=tonregie.uebergang
    return !!(u?.fluss&&u.neu&&u.b?.deck?.stueck===u.neu&&u.ende==null&&
      tonregie.moment==='uebergang'&&!tonregie.auslauf&&!tonregie.landung?.ruht)
  }
  bus.hoerbar225=(s=uhr.schlagGeplant(),id280)=>bereit&&(!id280||tonregie.kanalBei(s).deck.stueck?.id===id280)&&!stumm&&!ruht&&einstellungen.laut>0&&ctx.state==='running'&&
    tonregie.kanalBei(s).deck.laeufe.some(l=>l.ab<=s&&s<l.bis&&l.quellen?.some(q=>q.start226<=uhr.zeitFuer(s)&&uhr.zeitFuer(s)<q.ende227))
  if(buehne?.pult)buehne.pult.zeichen208=eingriff208(bus,schreiben,spracheUI,quittung735=>
    bereit&&!ruht&&!tor.verdeckt&&!kurs?.an&&!eingabe.umleitung&&!lichtwahl.offen&&
    !tafel.probe&&!tafel.ruhe&&!tafel.wahl&&!tafel.paar?.offen&&!tafel.antwort&&
    flaechen754(tafel.leise,schreiben.zeile,quittung735)&&!tafel.vorher&&!tafel.fuehlenBis&&
    !(schild715(besetzt(),RECHT.messung,kern.check,vorrat.buch,schreiben.zeile,quittung735)&(RECHT.wechsel|RECHT.pause|RECHT.messung|RECHT.takt|RECHT.handruhe|RECHT.moment)))
  if(buehne?.pult?.zeichen208)buehne.pult.zeichen208=ziel769(tafel,schreiben,buehne.pult.zeichen208,ende213)
  const halt = taktgeber(25, tick)
  ladestopp.push(() => { halt(); danach.port1.close(); danach.port2.close(); szene?.ende() })
  let letztesLicht, letzterZustand, hinweis1487 = null
  function bild(jetzt) {
    if (tor.vorbei) return
    requestAnimationFrame(bild); if (ladeplan.profil) ladeplan.anzeige(jetzt); schutz.neuerRaum(regie.raum)
    const dt = Math.min(.1, (jetzt - alt) / 1000); alt = jetzt; bilder++
    if (bilder % 60 === 0 && koffer.verklungen.size) ladeplan.schritt('Platte ablegen', () => {
      if (!tonregie.uebergang) koffer.gibFrei(mischer, uhr.schlagAmOhr())
    }).catch(e => { if (!ladeplan.signal.aborted) console.warn('Platte bleibt', e.message) })
    schutz.immer('Takt', () => bt.bild(jetzt)); schutz.immer('Nacht', () => { if (bereit && !ruht) { if (!nacht.messe && bt.takt.art !== 'modus' && !bt.wartet && !lichtwahl.offen) nacht.tick(dt); nacht.stelle(licht.zustand, { anteil: q.has('nacht') ? +q.get('nacht') : undefined, uhr: einstieg.eigen || q.has('plan') }); licht.zustand.druck = klang.druck = regie.druck; vorrat.nacht = nacht.endlos ? nacht.anteil : Math.min(1, nacht.gesamt / nacht.lang) }
    // Das Bild folgt dem Ohr nur, solange der Ton läuft und seine Verspätung meldet. Der erste Wert nach dem Laden gilt sofort, danach in kleinen Schritten
    if (ruht || ctx.state !== 'running' || !ctx.outputLatency) letzterVersatz = jetzt; else if (!gemessen) { gemessen = true; letzterVersatz = jetzt; uhr.versatz = versatz() } else if (jetzt - letzterVersatz > 2000) { letzterVersatz = jetzt; uhr.versatz += klemm(versatz() - uhr.versatz, -.02, .02) }
    vorrat.imRaum = licht.zustand.nacht; vorrat.durch = !licht.zustand.allein // Zeilen über Himmel und Sonne gibt es nur, solange der Raum sie zeigt
    if (bilder % 30 === 0) vorrat.tageszeit = licht.buch?.tageszeit ? licht.buch.tageszeit(licht.zustand) /* die Sunrise: Tag ist dort erst, wenn die Jalousien offen sind */ : FENSTER[regie.raum] ? tageszeit(licht.zustand.stunde ?? stunde({ raum: regie.raum, anteil: licht.zustand.nacht, allein: licht.zustand.allein }), draussen).name : undefined })
    schutz.immer('Lichtwahl', () => lichtwahl.tick())
    if (hinweis1487) hinweis1487 = hinweis1487(dt)
    pultuhr2735()
    schutz.immer('Räume', () => { if (!heim.offen) amSchluss = false; raumtafel.zeige(wechsel.offen(), ruht ? regie.raum : null, wechsel.seite) })
    const l = letztesLicht = schutz.immer('Licht', () => licht.bild(jetzt / 1000, dt), letztesLicht), zustand = letzterZustand = schutz.immer('Vermittler', () => vermittler.bild(l, { energie: energie() }), letzterZustand)
    // Der Basswechsel und die eigene Eins der Platte gelten unabhängig vom Lichtbuch.
    if (zustand) {
      const l = licht.zustand
      zustand.tausch = l.tausch
      zustand.leuteSeit = l.seit
      zustand.zweiter = l.art === 'eigen' && l.moment === 'rollen' && l.vorher !== 'drop'
      const frei = !ruht && !l.frei && !(l.raum === 'waterbridge' && l.wasserruhe) &&
        !(besetzt() & (RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt | RECHT.handruhe | RECHT.moment))
      zustand.landung = frei ? bus.landung ?? null : null
      const folge260=tonregie.landung
      zustand.tanz260=folge260?.tanz260&&l.moment==='drop'&&!ruht&&!l.frei&&
        (frei||kern.check&&!schreiben.zeile?.messen&&!vorrat.buch&&
          !(besetzt()&(RECHT.wechsel|RECHT.pause|RECHT.takt|RECHT.handruhe|RECHT.moment)))?
        folge260.eins260(l.raum,l.seit,zustand.schlag):null
      zustand.schlusshand = !!(frei && l.handschluss && licht.gegriffen && bus.aufbauArt && !l.gipfel)
    }
    if (szene) schutz.immer('Inszenierung', () => szene.bild(zustand))
    if (zustand) schutz.immer('Raum', () => { zustand.fuelle = fuelle.tick(ruht ? 0 : dt); zustand.sanft = lichtwahl.sanft; if(buehne?._weg574)buehne._frei610=zustand.sanft===true&&!ruht&&!ruhe.an&&!tor.verdeckt&&!wechsel.geht&&!zustand.schlaglicht&&!zustand.blitzBand&&!zustand.pixel; if (raumDanach) { offenesBild = [zustand, jetzt]; danach.port2.postMessage(0) } else buehne?.zeichne(zustand, jetzt) })
    schutz.immer('Tafel', () => { const z = schreiben.zeile; if (z && !schreiben.fertig && !ruht && !eingabe.umleitung && (tafel.ruhe || tafel.text !== z.text || tafel.pos !== schreiben.pos /* nie einen anderen Buchstaben zeigen, als gerade zählt */)) tafel.hole(z, schreiben.pos); tafel.bild(performance.now()) })
  }
  const KRAFT = { einlass: .1, ankommen: .3, groove: .6, klein: .4, break: .15, aufbau: .35, halt: .05, drop: 1, rollen: .85, uebergang: .55, gehen: .1, rast: .1, ausklang: .2, ende: .05 }
  const energie = () => KRAFT[licht.zustand.moment] * (.75 + .25 * regie.druck)

  // Die Setuhr läuft im Takt der Musik. Das erste Schild vor dem ersten Bühnenblick setzen.
  let schild2735, sekunde2735, letzte2735, fertig2735
  function pultuhr2735() {
    if (!gastspiel || istB || ruht || !buehne?.pult?.schild) return
    const schild = buehne.pult.schild, sekunde = Math.floor(nacht.imRaum)
    const letzte = !!regie.letzte, fertig = !!nacht.abschluss
    if (schild === schild2735 && Object.is(sekunde, sekunde2735) && letzte === letzte2735 && fertig === fertig2735) return
    schutz.immer('Pultzeit', () => {
      const text = pultzeit(setzeit(), spracheUI)
      if (text !== schild.zeittext) schild.zeit(text)
      schild2735 = schild; sekunde2735 = sekunde; letzte2735 = letzte; fertig2735 = fertig
    })
  }
  pultuhr2735()
  if (tor.verdeckt) {
    // Am Eingang schon besetzen, bevor der erste Blick in den Raum fällt.
    if ((START === 'elise-yard' || START === 'globe') && karriere && !karriere.ort.besucht && !wieder && !direkt) fuelle.einlass()
    if (START === 'elise-indoor' && karriere && !wieder && !direkt && !istB && !gezielt && !warm) fuelle.einlass()
    await tor.ersterBlick(bild, buehne)
    tor.signal.throwIfAborted()
  }
  fort?.fertig('blick')
  marken.bereit = performance.now(); bereit = true
  const spiel1492 = () => ['de','en'].includes(SPRACHE.id) && einstieg.art === 'auftritt' && !einstieg.takt && !!tour && !istB && !gezielt && !warm && !ausfall &&
    !tor.geschichte?.ueben && !tor.geschichte?.warm && !tor.leicht && !kurs?.an &&
    bereit && !ruht && !stumm && !vorbei && !tor.verdeckt && !eingabe.umleitung && !besetzt() &&
    regie.raum === START && regie.moment === 'groove' && menge.moment === 'groove' &&
    !schreiben.zeile?.probe && !schreiben.zeile?.grundkurs && !schreiben.zeile?.gemischt &&
    !schreiben.zeile?.schlussplatte && !schreiben.zeile?.wer && !schreiben.zeile?.geschenkt?.length
  offen1405 = e => SPRACHE.id === 'en' && spiel1492() && menge.pfiffwort === e.text
  menge.groesse1584 = () => besetzung1584(START,schreiben.zeile)
  menge.tor1492 = name => (vergleich1492 === '1' || vergleich1492 === (name === 'klatschen' ? 'hand' : 'ruf')) &&
    !['barn','waterbridge','housegarden'].includes(START) && spiel1492()
  const rueck1801 = wahl1801(globalThis.location?.search, START, vergleich1492)
  if (rueck1801 && einstieg.art === 'auftritt' && !einstieg.takt &&
      ['de','en'].includes(SPRACHE.id) && !!tour && !istB && !gezielt && !warm && !ausfall) {
    raum1651(menge,ctx,kulisse.laut,mengenregler)
    menge.gastAn1801 = rueck1801 === 2
    anschluss1801(menge,regie,schreiben,()=>bereit && !ruht && !stumm && !vorbei && !tor.verdeckt &&
      !tor.geschichte?.ueben && !tor.geschichte?.warm && !tor.leicht && !kurs?.an &&
      !eingabe.umleitung && darf('leiter',besetzt()) && regie.raum === START && !!menge.rufNah,
      (schlag,db,ort)=>menge.gastspiel1651(schlag,db,ort),stufe1651)
  }
  tuerbass ??= tor.ton?.tuer
  const durch = (!wieder || !wieder.art && tor.ton) && !!tuerbass?.passt(koffer.bereit(START), START) // Dieselbe Platte läuft schon hinter der Tür: Die Uhr stellt sich auf ihr Raster
  const plattennaht = !wieder && tor.wechsel(tuerbass, koffer.bereit(START), START)
  if (!durch && !plattennaht) tuerbass?.zu(tor.ton ? .68 : undefined)
  if (koffer.bereit(START)) uhr.stufen = [{ schlag: 0, zeit: durch ? tuerbass.eins : ctx.currentTime + .1, bpm: koffer.bereit(START).spieltempo ?? koffer.bereit(START).bpm }] // Die Nacht beginnt im Tempo der ersten Platte
  // Der Zettel am Tor: Ein Wort nimmt das Motto an, ein anderes tauscht es. Am ersten Abend hängt da nichts. Im Dunkeln wird umgeräumt
  const amTor = async () => { regie.wartet = false; eingabe.umleitung = null; if (!await mottos.lade(START)) return; const [L] = await Promise.all([lichtraum(START,buehne?.raum?.id===START?buehne.raum:undefined), buehne?.schmuecke(mottos.motto(START)).catch(e => console.warn('Deko fehlt', e.message))]); licht.setzeRaum(L.raum, L.buch) }
  // Zuerst die Warnung vor dem Stroboskop, vor allem anderen am Tor. Wer schon gewählt hat, sieht sie kurz und kann gleich tippen
  const warne = weiter => { const vorher = eingabe.umleitung; let gefragt = false; lichtwahl.beginne(() => { if (gefragt) { regie.wartet = false; eingabe.umleitung = vorher } weiter() }, gewarnt || tor.gewarnt); if (lichtwahl.offen) { gefragt = true; regie.wartet = true; eingabe.umleitung = z => lichtwahl.tippe(z) } }
  const eigenerEinlass = await einstieg.einlass(warne, amTor)
  tor.signal.throwIfAborted()
  if (eigenerEinlass) { /* Takt oder fortgesetzter Abend */ }
  else if (wieder) { if (q.has('motto')) mottos.erzwinge(START, q.get('motto')); else mottos.uebernimm(START); stelleHer(wieder, { nacht, regie, abend, mottos, fuelle, licht }); amTor(); warne(() => {}) }
  else if (direkt) { if (heute) { Object.assign(abend, heute.abend); nacht.gesamt = heute.gesamt || 0 } fuelle.schonVoll(START); mottos.uebernimm(START)
    if (zurueck) stelleHer({ ...zurueck, gesamt: nacht.gesamt }, { nacht, regie, abend, mottos, fuelle, licht })
    amTor(); warne(() => {}) } // hier läuft die Nacht schon, ohne das stünde der Raum bis kurz vor dem Drop leer
  else if (kurs?.an) warne(() => { mottos.uebernimm(START); amTor() })
  else warne(() => { if (q.has('motto')) { mottos.erzwinge(START, q.get('motto')); amTor() } else { const nachts = () => { if (mottos.frage(START, { zeige: z => tafel.zeige(z), fertig: amTor })) { regie.wartet = true; eingabe.umleitung = z => mottos.tippe(z) } }; if (einstieg.normal && bt.waehlt && !q.has('ohnewahl')) bt.amTor(nachts); else nachts() } })
  // Der Lichtabend übernimmt die gespeicherte Nacht erst nach der Rückkehr
  // durch die Tür. Die Uhr läuft im Spiel, auch wenn lange niemand tippt.
  if (q.get('licht') !== 'alt' && !einstieg.takt) licht.anlage.abend.binde(abend, platten, {
    nacht, von: bt.sammler?.n?.von, profil: einstellungen,
    sichere: () => { sichere(); speichere('einstellungen', einstellungen) },
    belegt: () => tor.verdeckt || regie.wartet || regie.letzte || regie.naechsterRaum ||
      bt.notizbuch.verdeckt || tafel.paar || tafel.leise || tafel.antwort || eingabe.umleitung ||
      plattenwahl?.offen || vorhin?.offen || mottos.offen || abend.offen || heim.offen ||
      lichtwahl.offen || warnt() || document.hidden || !document.hasFocus() || lerntGerade()
  })
  function lerntGerade() {
    const z = schreiben.zeile
    return z && (z.probe || z.klopfen || z.uebergabe || z.messen || z.platte ||
      z.hinweis || z.grundkurs || z.art === 'soundcheck' || z.art === 'nachtbuch' ||
      (tafel.luft && kern.hilfe(schreiben.erwartet)?.neu &&
        (tafel.geuebt?.get(schreiben.erwartet) ?? 0) < 3))
  }
  const beginn = plattennaht ? plattennaht() : uhr.naechster(4, tor.ton ? .36 : .15); einstieg.beginne(beginn, () => { if (durch) tuerbass.uebergib(mischer.vorn, beginn, uhr, staerke(einstellungen.laut, START)) }); lautheit(stumm ? 0 : 1.2, durch || plattennaht ? .02 : 1.2); if (stumm) zeige(stummHinweis, Infinity); if (!tor.verdeckt) requestAnimationFrame(bild); halteWach(); if (document.hidden) pause(true)
  tor.einsatz(durch, uhr, beginn, mischer, regie, wieder?.art)
  if (heft) {
    if (istB) {
      freiB = bseite({ eingabe, licht, uhr, tafel, bus, sprache: spracheUI,
        darf: () => !tor.verdeckt && bereit && !ruht && !vorbei && !bt.notizbuch.offen && !lichtwahl.offen &&
          !einstieg.geht && !heim.offen && !abend.offen && !document.hidden && document.hasFocus() })
    } else {
      abschied = setende({ sprache: spracheUI, pause, menge, eingabe,
        darf: () => ruht && bereit && !tor.verdeckt && !einstieg.geht && !bt.notizbuch.offen && heft.treffer >= 12,
        sichern: art => { heft.ende(art); karriere.daten.folge++; speichere('karriere', karriere.stand()) },
        zurueck: () => einstieg.zurueck() })
    }
  }
  spalt(1.6); $('warten').style.opacity = 0; setTimeout(() => $('warten')?.remove(), 1000)
  // Erst die Lichtwarnung, danach höchstens ein Hinweis gleichzeitig. Die Hinweise im
  // Kurs stehen direkt unter den Tasten. Speicherfehler und Stummschaltung haben Vorrang.
  const hilfeAb = PRUEFLICHT ? 2500 : 6000
  const hilfe = (f, ms) => setTimeout(() => {
    if (lichtwahl.offen || warnt()) return hilfe(f, 1500)
    if (!ruht && !fenster.gesperrt) f()
  }, ms)
  if (tor.altstand1437) {
    hinweis1487 = (function halte1487(z,zeige,signal,belegt,text) {
  if (!z || signal.aborted) return null
  let vorlauf = 500, rest = 20000, eigen = false
  const sichtbar = () => z.textContent === text && z.style.opacity !== '0'
  const weg = () => {
    if (eigen && sichtbar()) { z.style.opacity = '0'; z.textContent = '' }
    eigen = false
  }
  function ende() {
    weg()
    signal.removeEventListener('abort', ende)
    rest = 0
    return null
  }
  signal.addEventListener('abort', ende, { once: true })
  return function bildhinweis(dt) {
    if (!rest || signal.aborted) return null
    if (eigen && !sichtbar()) { eigen = false; vorlauf = 500 }
    if (belegt() || (!eigen && z.textContent && z.style.opacity !== '0')) {
      weg()
      vorlauf = 500
      return bildhinweis
    }
    const ms = Number.isFinite(dt) ? Math.min(100, Math.max(0, dt * 1000)) : 0
    if (eigen) {
      rest -= ms
      if (rest <= 0) return ende()
    } else if ((vorlauf -= ms) <= 0) {
      zeige(text, Infinity)
      eigen = sichtbar()
    }
    return bildhinweis
  }
})($('zeichen'), zeige, tor.signal, () =>
      !bereit || ruht || vorbei || tor.verdeckt || tor.vorbei || fenster.gesperrt || fenster.abgegeben ||
      einstieg.geht || wechsel.geht || document.hidden || !document.hasFocus() ||
      lichtwahl.offen || warnt() || hinterher || heim.offen || bt.notizbuch.offen || hoerprobe.offen ||
      mottos.offen || plattenwahl?.offen || vorhin?.offen || abend.offen || vierTafel.an ||
      ruhe.an || rast.an || regie.moment === 'rast' || licht.zustand.frei ||
      (licht.zustand.raum === 'waterbridge' && licht.zustand.wasserruhe), englischUI ? 'A track in this save is unavailable. This room will restart without saving. Your save is unchanged.' : 'Eine Platte im Spielstand ist gesperrt. Der Raum startet neu, ohne zu speichern. Dein Stand bleibt erhalten.')
  } else if (tor.ohneStand) {
    hilfe(() => zeige(englischUI ? 'Could not read your progress. Saving is off for now. Try closing and restarting the game.' : 'Dein Stand lässt sich gerade nicht lesen. Heute wird nichts gespeichert. Schließen und neu starten hilft meist.', 20000), 500)
  } else if (!kurs?.an) {
    const kurz = einstieg.takt ? (spracheUI === 'en' ? 'Esc for menu.' : 'Esc zum Menü.') : !raumwahl || einstellungen.raumtaste ? '' : spracheUI === 'en' ? 'Esc and a number to change rooms.' : 'Mit Esc und einer Zahl wechselst du den Raum.'
    const erstesMal = (kern.stand.abend ?? 1) <= 3 && !direkt
    const laut = () => { if (!stumm) zeige(einstieg.takt
      ? (englischUI ? 'Up and Down adjust volume. Left mutes.' : 'Pfeil hoch und runter regeln den Ton. Links ist stumm.')
      : englischUI ? `Up and Down adjust volume. Left mutes. Esc pauses.  ${lichtwahl.texte.taste}`
      : `Pfeil hoch und runter regeln den Ton. Links schaltet stumm. Esc pausiert.  ${lichtwahl.texte.taste}`, 9000) }
    if (kurz || erstesMal) hilfe(() => {
      if (stumm) return
      if (kurz) zeige(kurz, 5000)
      if (erstesMal) kurz ? hilfe(laut, 5400) : laut()
    }, hilfeAb)
  }
  fenster.bereit?.({
    pause: () => { if (!gestuerzt) stuerze = []; pause(true); ctx.suspend().catch(() => {}) },
    stand: () => einstieg.dateien(einstieg.stand()),
    melde: s => {
      if (!fenster.gesperrt) return zeige(s, Infinity)
      halt(); bereit = false; uebersicht.zeige(false); zeige('', 0)
      tafel.zeige({ text: s, pos: s.length, hinweis: '' })
    }
  })
  if (tor.ton) tuerbass = null
  tor.signal.removeEventListener('abort', abbrechen)
  ladestopp.length = 0
  aktiv1304 = true
  return tor.verbinde({ ladeplan, tuerbass, lichtwahl, bt, mottos, ctx, bus, uhr, mischer, klang, menge, kulisse, motiv, koffer, plattenwahl, tonregie, regie, nacht, abend, schreiben, kern, licht, vermittler, tafel, eingabe, wechsel, raumtafel, buehne, raumton, summe, einstellungen, marken, pause, halt, get stumm() { return stumm }, get ruht413() { return ruht }, get bilder() { return bilder } },
    einstieg, () => { if (quittung) quittung.ende(); szene?.ende(); boxen?.ende(); einladungWeg?.(); freiB?.(); abschied?.ende(); bereit = false; danach.port1.close(); danach.port2.close() })
  } finally { vorabruf1308?.abort() }
}
if (!globalThis.eintritt) starte()

async function oeffne175(k) {
  if (!k || !Object.hasOwn(k,'gzip')) { if(!katalog2616(k))throw Error('Titel fehlen'); return k }
  const s=k.gzip
  if (Object.keys(k).length!==1 || typeof s!=='string' || s.length>1966000 || s.length%4)
    throw Error('Kataloghülle ungültig')
  const z=Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s),x=>x.charCodeAt(0))
  if (z.length<18 || z[0]!==31 || z[1]!==139 || z[2]!==8) throw Error('Katalogkopf fehlt')
  const n=new DataView(z.buffer,z.byteOffset,z.length).getUint32(z.length-4,true)
  if (n<2 || n>1966080) throw Error('Kataloggröße ungültig')
  const b=new Uint8Array(n)
  let pos=0
  for await (const x of new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))) {
    b.set(x,pos)
    pos+=x.length
  }
  if (pos!==n) throw Error('Katalog unvollständig')
  const kat=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))
  if (!katalog2616(kat)) throw Error('Titel fehlen')
  return kat
}

function grafikpruefung185(renderer) {
  const gl = renderer.getContext()
  const bptc = gl.getExtension('EXT_texture_compression_bptc')
  const vertex = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)
  // Ein verlorener Kontext liefert ebenfalls null, ist aber keine Auskunft über Hardware.
  if (gl.isContextLost()) throw Error('WebGL context lost')
  if (!bptc || vertex === 0) {
    const code = !bptc ? 'B185_BPTC' : 'B185_VERTEX'
    throw Object.assign(Error(code), { code })
  }
}

function ende213(z){
  let n=z?.text?.length??0
  while(n&&z.geschenkt?.includes(n-1))n--
  return n
}

import {Deck as TraumDeck433} from './musik/deck.js'
export async function traum433({ctx,signal,rahmen,status,teil,wort,griff,werte,katalog,erwache,fehler,ausklang838}){
 signal.throwIfAborted()
 const ort='trezor',id='asymmetric',bpm=136,von=12,E=272,ende=296
 const s=60/bpm,zeit=()=>ctx.currentTime,deckStart=()=>uhr.zeitFuer(0)
 const laut=Math.max(0,Math.min(1,werte.laut??.55)),koerper=werte.koerper??.3
 const bus=new Bus(),plan=new Ladeplan(),uhr=new Uhr({jetzt:zeit,bpm,versatz:ctx.outputLatency||.045})
 const deck=new TraumDeck433(ctx,uhr)
 let b,v,frame=0,aus=false,laedt=true,abgebaut=false,alt,an=false,pausiert=false,bereit=false,treffer=0,letzter=-99
 const modus1643=Number(status.modus1643)
 const pilot1643=[0,1,2,3].includes(modus1643)?(function puffer1643(modus,signal,jetzt=()=>performance.now()){
 const m={modus,versuche:0,angenommen:0,ausgelassen:0,prioritaet:0,
  maxLuecke:0,zaeune:0,fertig:0,fehler:0,maxDauer:0,letzterBeat:null}
 let langsam=0,offen=null
 function markiere(b){
  const token=offen={ab:jetzt()}
  m.zaeune++
  const frei=ok=>{
   if(signal.aborted)return
   if(ok===true)m.fertig++
   else m.fehler++
   m.maxDauer=Math.max(m.maxDauer,jetzt()-token.ab)
   if(offen===token)offen=null
  }
  try{Promise.resolve(b.freigabe1273(signal)).then(frei,()=>frei(false))}
  catch{frei(false)}
 }
 function bild(b,z,ms,davor,beat,erster){
  const dt=Number.isFinite(davor)?Math.max(0,ms-davor):0
  m.maxLuecke=Math.max(m.maxLuecke,dt)
  m.versuche++
  langsam=dt>=350?langsam+1:0
  const pilot=modus>=2&&!m.fehler&&!signal.aborted
  // Die erste Landung darf einen alten Auftrag überholen. Bei Ablehnung
  // durch die Bühne behält 845 seinen unveränderten nächsten Versuch.
  if(pilot&&offen){
   if(!erster){m.ausgelassen++;return false}
   m.prioritaet++
  }
  const ok=b.zeichne(z,ms)
  if(ok===true){
   m.angenommen++
   m.letzterBeat=beat
   if(pilot&&(langsam>=2||offen))markiere(b)
  }
  return ok
 }
 return {bild,werte:()=>({...m,offenMs:offen?jetzt()-offen.ab:null})}
})(modus1643,signal):null
 const raeumeAuf=()=>{
  aus=true;cancelAnimationFrame(frame)
  deck.stumm()
  if(!plan.signal.aborted)plan.dispose()
  if(laedt||abgebaut)return
  abgebaut=true
  if(v){v.kopfVon=null;v.kopf?.weg?.()}
  b?.dispose()
  b=v=null
 }
 signal.addEventListener('abort',raeumeAuf,{once:true})
 const ladeRufe=async()=>{
   const pfad='raeume/crowd/klangsatz'
   const [satz,daten]=await Promise.all([hole(pfad+'.json','json',signal),hole(pfad+'.webm','arrayBuffer',signal)])
   const dekodiere=()=>entpacke(ctx,plan,pfad,daten,()=>!signal.aborted)
   const ton=await (traum1459?warte1459(traum1459,dekodiere):dekodiere())
   signal.throwIfAborted()
   // Nur die beiden Ausschnitte behalten. Der Applaus endet vor dem späten Ruf.
   const schnitt=(art,name,max)=>{
     const i=satz.wirkungen[art]?.find(i=>satz.klaenge[i]?.name===name)
     const k=satz.klaenge[i]
     if(!k)return null
     const ab=Math.round(k.start*ton.sampleRate),n=Math.round(Math.min(k.dauer,max)*ton.sampleRate)
     if(!(ab>=0&&n>.4*ton.sampleRate&&ab+n<=ton.length))return null
     const puffer=ctx.createBuffer(ton.numberOfChannels,n,ton.sampleRate)
     for(let kanal=0;kanal<ton.numberOfChannels;kanal++)
       puffer.copyToChannel(ton.getChannelData(kanal).subarray(ab,ab+n),kanal)
     return puffer
   }
   const antworten=[schnitt('aufschrei','rau',3.5),schnitt('applaus','dank',5.35)]
   if(!(antworten[0]?.duration>3.11&&antworten[1]?.duration>=4.96))throw Error('Missing dream crowd cues')
   return antworten
 }
 const klang433=async()=>{
  const sammlung=katalog??await hole('musik/katalog.json').then(oeffne175)
  const q=sammlung.stuecke.find(t=>t.id===id&&t.raeume.includes(ort))
  if(!q||ctx.sampleRate!==48000)throw Error('Trezor-Platte')
  const k=new Koffer({ctx,katalog:{stuecke:[q]},raum:ort,zurWahl:false})
  k.ladeplan=plan
  await k.bereite(ort,{fortsetzen:id});signal.throwIfAborted()
  const platte=k.ansDeck(ort)
  if(platte?.id!==id||!['schlagzeug','bass','rest'].every(n=>platte.puffer?.[n]))throw Error('Spuren')
  deck.lade(platte)
 }
 let last824
 const traum1459=schutz1459()?signal:undefined
 const saal433=async()=>{
  const [{Buehne},{menschen}]=await Promise.all([import('./bild/buehne.js'),import("../szene/publikumhand.mjs")])
  signal.throwIfAborted()
  const basis824=[1280,1440,1600,1920].includes(werte.bildbreite)?werte.bildbreite:'auto'
  last824=(function wahl824(basis,hash,w,h,dpr){
 if(hash!=='#traumlast824=0'&&hash!=='#traumlast824=1')return null
 const gueltig=[w,h,dpr].every(x=>Number.isFinite(x)&&x>0)
 const breite=gueltig?Math.ceil(Math.min(w,h*1.6)*dpr):null
 const innen=hash==='#traumlast824=1'&&breite!==null&&breite<=1280?1280:basis
 return {basis,breite,innen,wahl:hash.at(-1),aktiv:innen<basis}
})(basis824==='auto'?1600:basis824,globalThis.location?.hash,globalThis.innerWidth,globalThis.innerHeight,globalThis.devicePixelRatio)
  const innen=last824?.innen??basis824
  b=new Buehne({ladeplan:plan,menschen:h=>menschen(h,{filmEnde:signal}),
   canvas:rahmen.querySelector('#raum'),ordner:'/raeume/',schriften:'/bild/schrift/',takt:30,innen})
  status.bildbreite=String(b.innen.breite)
  b.signal1304 = signal
  if(traum1459)b.traum1459=traum1459
  Object.assign(b.auge,{strength:.40,brighter:2.4,darker:7})
  const wahl = wahl1273(globalThis.location?.hash)
  if (wahl) return bereit1273(b, ort, signal, status, wahl)
  return b.lade(ort)
 }
 const antwort433=async()=>{
  const f='trezor/raumantwort'+(['nah','weit'].includes(werte.anlage)?'_'+werte.anlage:'')
  const hole433=f=>antwort1459(raumDecoder(ctx,plan,f,traum1459&&(()=>!traum1459.aborted)),'raeume/'+f+'.json',traum1459)
  try{return await hole433(f)}catch(e){traum1459?.throwIfAborted();if(signal.aborted||f==='trezor/raumantwort')throw e;return hole433('trezor/raumantwort')}
 }
 let raum,antwort,rufe
 try{
  teil(2,wort('Die erste Platte dreht sich.','The first record is spinning.'))
  const warten=await Promise.allSettled([saal433(),antwort433(),ladeRufe().catch(()=>{
   if(!signal.aborted)console.warn('Dream crowd audio unavailable. Continuing with the music.')
   return [null,null]
  }),klang433(),Tafel.schrift()])
  signal.throwIfAborted()
  for(const teil of warten)if(teil.status==='rejected')throw teil.reason
  ;[raum,antwort,rufe]=warten.map(q=>q.value)
 }finally{laedt=false;if(signal.aborted)raeumeAuf()}
 signal.throwIfAborted()
 teil(4,wort('Das Licht geht an.','Lights up.'))
 const gain=(x=1)=>{const a=ctx.createGain();a.gain.value=x;return a}
 const filter=(type,hz)=>{const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=hz;x.Q.value=.55;return x}
 const summe=new Mixer({context:ctx,limiter:true,limiterCeiling:-3,volume:1})
 const master=gain(laut**1.7*luft(koerper,laut,ort)),raumton=new BinauralRoom(ctx,{destination:master})
 master.connect(summe.master)
 await raumton.enter(antwort,{seconds:.01})
 signal.throwIfAborted()
 raumton.setAmount(['nah','weit'].includes(werte.anlage)?1:werte.raum??1);raumton.setBody(koerper)
 const profil=mitBass(koerper,{filter:[],preamp:0},ort,laut)
 raumton.setProfile(profil.filter,{preamp:profil.preamp,seconds:.025})
 const musik=gain(0),tief=filter('highpass',24),hell=filter('highshelf',4800),deckel=filter('lowpass',21200),lage=ctx.createStereoPanner()
 const rutsch=filter('highshelf',2900),bewegung=gain(.93),tasten=gain(0),echo=ctx.createDelay(1),rueck=gain(.42),dunst=filter('lowpass',7400),mitte=filter('highpass',380)
 echo.delayTime.value=s*.75
 const akzent=filter('highshelf',3200)
 deck.spur.schlagzeug.connect(akzent).connect(musik);deck.spur.bass.connect(musik)
 deck.spur.rest.connect(lage).connect(rutsch).connect(bewegung).connect(musik)
 rutsch.connect(tasten).connect(echo).connect(dunst).connect(mitte).connect(musik)
 function nachhall899(ctx,echo,rueck,dunst,filter,gain,s){
 const rechts=ctx.createStereoPanner(),links=ctx.createStereoPanner()
 rechts.pan.value=.64
 links.pan.value=-.64
 const zwei=ctx.createDelay(1),drei=ctx.createDelay(1)
 zwei.delayTime.value=s*.75
 drei.delayTime.value=s*.75
 // Die Mitte antwortet zuerst. Nur das verzögerte Signal wandert.
 // Vor dem Panner abgreifen, damit der letzte Ruf beide Kanäle erhält.
 echo.connect(rueck).connect(zwei)
 zwei.connect(filter('lowpass',5300)).connect(rechts).connect(dunst)
 zwei.connect(gain(.46)).connect(drei)
 drei.connect(filter('lowpass',3800)).connect(links).connect(dunst)
}
 function wurf899(send,t,s,gleite){
 gleite(send,t)
 send.linearRampToValueAtTime(.90,t+.012)
 send.setValueAtTime(.90,t+s*.31)
 send.linearRampToValueAtTime(0,t+s*.51)
}
 nachhall899(ctx,echo,rueck,dunst,filter,gain,s)
function kurven891(){
 const betrag=new Float32Array(4097),abzug=new Float32Array(4097)
 for(let i=0;i<betrag.length;i++){
   const x=i/2048-1
   // Gleichrichtung und Kennlinie liegen ausschließlich im Steuerweg.
   // Unter 0,018 mittlerem Betrag maximal +5,01 dB auf den ersten Ruf.
   // Ab 0,070 entfällt der Zusatz. Beide Übergänge haben Steigung null.
   const u=Math.max(0,Math.min(1,(x-.018)/.052))
   betrag[i]=Math.abs(x)
   abzug[i]=-.78*u*u*(3-2*u)
 }
 return {betrag,abzug}
}
function antwort891(ctx,tasten,echo,dunst,filter,gain,s){
 const {betrag,abzug}=kurven891()
 const messen=ctx.createWaveShaper(),regeln=ctx.createWaveShaper()
 messen.curve=betrag
 regeln.curve=abzug
 // Erst beide Kanäle einzeln gleichrichten. Gegenphasige Höhen dürfen
 // sich in der Messung nicht aufheben oder das Stereobild verschieben.
 const mono=gain(1)
 mono.channelCount=1
 mono.channelCountMode='explicit'
 const ruhig=filter('lowpass',18),vorlauf=ctx.createDelay(1)
 ruhig.Q.value=-6.0206
 // Der Messweg folgt dem Send. Die Hüllkurve sieht den Angriff ein
 // wenig früher als der Rücklauf. Die Audiolaufzeit bleibt 3/4 Schlag.
 vorlauf.delayTime.value=s*.75-.026
 const zusatz=gain(.78)
 tasten.connect(filter('lowpass',7400)).connect(filter('highpass',380))
   .connect(messen).connect(mono).connect(ruhig).connect(vorlauf).connect(regeln).connect(zusatz.gain)
 // Die zwei Folgeantworten zweigen schon vor diesem parallelen Gain ab.
 // Ohne den realen Send aus wurf899 gibt es hier kein Signal.
 echo.connect(zusatz).connect(dunst)
}
 antwort891(ctx,tasten,echo,dunst,filter,gain,s)
 musik.connect(tief).connect(hell).connect(deckel).connect(raumton.input)
 // Die Höhen der Drums antworten, ohne die Kick oder den Bass zu verschieben.
 const oberton=filter('highpass',2450),schimmer=gain(.72)
 deck.spur.schlagzeug.connect(oberton).connect(schimmer).connect(tasten)
 const stimmen=gain(.84)
 stimmen.connect(raumton.crowd)
 const ruf=(buffer,ab,pan,pegel)=>{
  if(!buffer)return
  const a=ctx.createBufferSource(),st=ctx.createStereoPanner(),h=gain(0)
  a.buffer=buffer;st.pan.value=pan
  a.connect(st).connect(h).connect(stimmen)
  h.gain.setValueAtTime(0,ab);h.gain.linearRampToValueAtTime(pegel,ab+.075)
  h.gain.setValueAtTime(pegel,ab+buffer.duration-.32);h.gain.linearRampToValueAtTime(0,ab+buffer.duration-.01)
  a.start(ab)
  return h.gain
 }
 // Die Lichtwelle liegt vor der üblichen Glättung und dem Blitzschutz.
 const buch0=BUECHER.trezor
 // Jede beendete Zeile hat eine hörbare und eine räumliche Antwort.
 let spur=-99,seitemal=1,hub=-99,figur465=-1
 const folge465=[0,0,1,0,2,0,1,0,0,2,1,0,1,0,2,0]
 const griff465=nr=>folge465[nr%folge465.length]
 const buch={...buch0,nachSzene(z,beat,l,dt){
  buch0.nachSzene?.call(this,z,beat,l,dt)
  if(!an||beat<0||pausiert)return
  const seit=beat-E,akzent=beat-spur,zug=beat-hub
  // Vier Schläge bilden eine einzige Figur. Erst die Körper, dann die
  // drei Deckenreihen. Die Frontscheinwerfer hinter dem DJ bleiben aus.
  const spur454=seit>=0&&seit<7
  const frei454=Math.max(0,Math.min(1,(seit-4.1)/2.9))
  const n=seit<0?Math.max(.35,.82-.47*Math.max(0,1+seit/16)):
      spur454?.115+.785*frei454*frei454:.90
  if(spur454)l.aus.nebel*=.58+.42*frei454
  for(let i=0;i<l.gruppen.length;i++){
   const g=l.gruppen[i],k=i*3,lo=g.rolle
   if(['pult','bildschirm','tafel'].includes(lo))continue
   const zone=lo==='menge'?0:lo==='decke'?g.nr:lo==='rohr'?1:-1
   let x=0
   if(zone>=0){
    if(beat<16&&lo==='decke'&&g.nr===2)x=.116*(.7+.3*Math.cos(.58*beat))*Math.min(1,(16-beat)/3)
    const reihe601=lo==='menge'?1:lo==='decke'&&zone===1?0:zone
    const w=seit-.98*reihe601
    if(seit>=0&&w>=0&&w<2.1){
     const peak=lo==='rohr'?.052:reihe601===0?.354:reihe601===1?.315:reihe601===2?.33:.38
     x=peak*Math.min(1,(reihe601===0?.72:.15)+w*3.1)*Math.exp(-Math.max(0,w-.18)*(reihe601===0?3.1:1.96))
    }
    if(seit< -4){
     // Erst vom Pult weg, dann von oben zurück. Die Echoantwort
     // wandert in punktierten Achteln mit dem Delay durch den Keller.
     const echo=figur465===2
     const phase=zug-(echo?.75*zone:.39*(figur465===1?3-zone:zone))
     const laenge=echo?1.52:figur465===1?1.36:2.06
     if(phase>0&&phase<laenge){
      const staerke=echo?.205*(1-zone*.165):figur465===1?.121:.191
      x=Math.max(x,staerke*Math.sin(Math.PI*phase/laenge)**2)
     }
     if(akzent>=0&&akzent<2.1&&lo==='menge'&&g.seite===(seitemal===1?'l':'r'))x=Math.max(x,.23*Math.exp(-akzent*1.35))
    }
   }
   const rueck=figur465===1&&zug>=0&&zug<2.8&&lo==='decke'?1-.45*Math.sin(Math.PI*zug/2.8)**2:1
   const rohr601=lo==='rohr'&&seit>=3&&seit<12
     ?1-.79*Math.min(1,seit-3,(12-seit)/3):1
   const lichtwert=spur454&&lo==='hinten'?n*frei454:n*rohr601*(spur454&&lo==='decke'&&zone>=2&&seit<.98*zone?.06:1)
   for(let c=0;c<3;c++)l.roh[k+c]=Math.max(l.roh[k+c]*lichtwert*rueck,x*(c===0?.61:c===1?.797:1))
  }
 }}
 const licht=new Licht({bus,uhr,raum:{name:ort,gruppen:rollen(namenAus(raum.schichten),buch.rollen),strahler:raum.raum.strahler},buch,regie:'an'})
 const L=licht.zustand
 L.sanft = werte.sanft !== false || werte.traumlicht?.sanft !== false
 if (!L.sanft) werte.traumlicht.ab = () => { L.sanft = true }
 L.druck=.76;L.nacht=.64
 v=new Vermittler({bus,uhr,licht,buehne:b})
 const kanal={deck,hochpass:{get ziel(){return tief.frequency.value}}}
 if(licht.puls){licht.puls.kanal=()=>kanal;await licht.puls.voraus(id,plan)}
 signal.throwIfAborted()
 const hilfe=()=>({staerke:1,neu:true}),sprache=wort('de','en')
 const tafel=v.tafel({canvas:rahmen.querySelector('#tafel'),raum:ort,hilfe,sprache})
 tafel.waermeVor()
 if(b.pult)Object.assign(b.pult,{sprache,finger:new Fingerzeig({bus,dran:()=>tafel.dran(),hilfe}),griffe:new Griffanzeige({bus})})
 const schreiben=new Schreiben(bus)
 let druck,nr=0,phase='spiel',ab=0
 const zeilen=['f','f','j','fj','jf','f j','j f','ff','jj','fjf','fj jf','ff jj','jf fj','jfj','jjff','fjjf']
 const ansage=()=>{
   const ziel=schreiben.erwartet
   status.ziel=ziel||''
   status.wirkung=ziel?['raum','hoehen','echo'][griff465(nr)]:''
   griff.hidden=!ziel||uhr.schlagAmOhr()>=264
   zeige785(tafel,schreiben.zeile,griff.hidden||treffer<5,ende213)
   if(griff.hidden)return
   // Die ersten fünf Fingerhinweise zeichnet die Tafel bereits selbst.
   griff.textContent=ziel===' '?wort('Leertaste · Daumen','Space · thumb'):
       nr===1?wort('F · Noch mal','F · Again'):
       (schreiben.pos+1===schreiben.zeile.text.length?ziel.toUpperCase()+' · ':'')+
       [wort('Höhen rauf','Highs up'),wort('Höhen runter','Highs down'),wort('Echo','Echo')][griff465(nr)]
 }
 const stelle=()=>{
  const text=zeilen[nr<zeilen.length?nr:5+(nr-5)%(zeilen.length-5)]
  schreiben.setze({text,art:'zeile',moment:L.moment,geschenkt:[],wirkungen:[]})
  ansage()
 }
 new Eingabe({ziel:{addEventListener:(name,f)=>{if(name==='keydown')druck=f}},schreiben})
 const gleite=(p,t)=>{if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{const v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t)}}
 bus.hoere('taste',e=>{
  if(!e.richtig||e.geschenkt||e.still)return
  const t=zeit()
  spur=uhr.schlagAmOhr();seitemal=e.hand==='l'?1:-1
  status.treffer=String(++treffer)
  const schlag=akzent.gain;gleite(schlag,t)
  schlag.linearRampToValueAtTime(1.7,t+.031);schlag.linearRampToValueAtTime(0,t+.21)
  const p=lage.pan;gleite(p,t);p.linearRampToValueAtTime(-seitemal*.21,t+.04);p.linearRampToValueAtTime(0,t+.34)
  const x=bewegung.gain;gleite(x,t);x.linearRampToValueAtTime(1.11,t+.024);x.linearRampToValueAtTime(.93,t+.36)
  ansage()
 })
 bus.hoere('zeile',()=>{
  hub=uhr.schlagAmOhr()
  const t=zeit(),typ=griff465(nr),send=tasten.gain,h=rutsch.gain
  figur465=typ;status.gespielt=['raum','hoehen','echo'][typ]
  gleite(h,t)
  const ende=Math.min(uhr.zeitFuer(E)-.05,t+s*3)
  if(typ===2)wurf899(send,t,s,gleite)
  h.linearRampToValueAtTime(typ===1?-8.2:typ===0?2.3:0,t+.10)
  h.linearRampToValueAtTime(0,ende)
  akzent.gain.linearRampToValueAtTime(typ===1?-4.8:typ===0?1.5:0,t+.34)
  akzent.gain.linearRampToValueAtTime(0,ende)
  nr++
 })
 // Ab dem letzten Atemzug zeichnet das echte Deck seinen Pegel auf der Tafel.
 const messung=ctx.createAnalyser()
 messung.fftSize=1024;messung.smoothingTimeConstant=.72;messung.minDecibels=-72;messung.maxDecibels=-6
 deckel.connect(messung)
 const bins=new Uint8Array(messung.frequencyBinCount)
 const linie=new Float32Array(65)
 function band444(beat,ms,dt){
  if(beat<264)return
  const c=tafel.c,w=c.canvas.width,h=c.canvas.height
  const alter=beat-E
  const a=Math.min(1,Math.max(0,(beat-264)*1.25),Math.max(0,(ende-beat)/2))
  messung.getByteFrequencyData(bins)
  c.save();c.clearRect(0,0,w,h)
  c.globalAlpha=a
  const hub=alter>=0?.72+.28*Math.exp(-.32*alter):.48-.21*(beat-264)/8
  const mitte=w*.5,halb=h*.5,schritt=w*.408/65,delta=1-Math.exp(-dt*13)
  for(let i=0;i<65;i++){
   const j=Math.round(1+216*((i+.5)/65)**1.68)
   const wert=(bins[j-1]+2*bins[j]+bins[j+1])/1020
   linie[i]+=(wert-linie[i])*delta
   const laenge=Math.max(2,linie[i]**2*h*.64*hub)
   const farbe=alter>=0?Math.exp(-((i/12-alter)**2)*.61):0
   c.fillStyle=farbe>.18?'#f6dcc0':'#b95138'
   c.globalAlpha=a*(.44+.36*linie[i]+.16*farbe)
   const x=(i+.5)*schritt
   c.fillRect(mitte+x-schritt*.29,halb-laenge*.5,schritt*.58,laenge)
   c.fillRect(mitte-x-schritt*.29,halb-laenge*.5,schritt*.58,laenge)
  }
  c.restore()
 }
 // Zwei aufeinander antwortende Gruppen. Die ganze Reihe springt
 // nicht synchron. Die Laufzeit zu den Nachbarn nimmt zur Tiefe hin zu.
 let rufindex465=0
 const antwort465=[
  [E+.17/s,-.28,2,3.8,0],[E+.63/s,.16,3,4.7,1],[292+.08/s,.40,2,2.8,0]
 ]
 const gruppen475=[]
 const nah521=(function vorn521(menge,E,rufe,status){
 if(!rufe?.[0]||!rufe[1]||typeof menge?.zuruf!=='function')return null
 const gesund=(p,n,id)=>p?.nummer===n&&p.figur===id&&p.rolle3d?.nr===n&&
   !p.leise&&!p.zusatz207&&p.y>0&&Math.abs(p.x/p.y)<.31
 const mina=menge.personen?.[1],glanz=menge.personen?.[2]
 if(!gesund(mina,2,'pink')||!gesund(glanz,3,'glanz'))return null
 const reihe=[{p:mina,ab:E-.68,dauer:2.35},{p:glanz,ab:E,dauer:2.55}]
 let daten
 // Die aktuelle CPU-Tabelle ist allen Gastmaterialien gemeinsam. Im
 // optionalen Fernformat bleiben die vorderen Zeilen unverändert.
 function tabelle(){
   for(const kind of menge.mesh?.children??[]){
     const bild=kind.material?.uniforms?.uSkelett?.value?.image
     if(bild?.width!==106||!(bild.height>=3))continue
     const a=bild.data
     if(a instanceof Float32Array)return a
     if(a instanceof Uint32Array)return new Float32Array(a.buffer,a.byteOffset,a.length)
   }
 }
 // Unterarm gegen Brustkorb. Damit zählen weder Körperdrehung noch
 // das doppelte Vorzeichen einer Quaternion als Armbewegung.
 function arm(p,j){
   const b=(p.nummer-1)*424,i=b+8*j,k=b+4*8,a=daten
   const x=a[i],y=a[i+1],z=a[i+2],w=a[i+3]
   const u=a[k],v=a[k+1],r=a[k+2],s=a[k+3]
   const q=[s*x-u*w-v*z+r*y,s*y-v*w-r*x+u*z,s*z-r*w-u*y+v*x,s*w+u*x+v*y+r*z]
   const n=Math.hypot(...q)
   if(!(n>.99&&n<1.01))return null
   return q.map(x=>x/n)
 }
 function winkel(alt,q){
   if(!q)return 0
   const cos=Math.abs(alt[0]*q[0]+alt[1]*q[1]+alt[2]*q[2]+alt[3]*q[3])
   return Math.acos(Math.min(1,cos))*360/Math.PI
 }
 function vorher(beat){
   for(const g of reihe){
     if(g.bearbeitet||beat<g.ab)continue
     g.bearbeitet=true
     const p=g.p,stand=menge.status
     if(beat-g.ab>.32||!(p.auf>.5&&p.angebot+p.dauer<=g.ab&&stand?.bilder>0&&
        stand.schlag<=beat&&beat-stand.schlag<.5))continue
     daten??=tabelle()
     if(!daten)continue
     g.l=arm(p,7);g.r=arm(p,26)
     if(!g.l||!g.r)continue
     g.bild=stand.bilder
     menge.zuruf({wer:p.nummer,schlag:g.ab,stufe:1,dauer:g.dauer})
     g.laeuft=p.angebot===g.ab&&p.dauer===g.dauer
   }
 }
 function danach(){
   for(const g of reihe){
     if(!g.laeuft)continue
     const {bilder,schlag}=menge.status,p=g.p
     if(p.angebot!==g.ab||schlag>=g.ab+g.dauer){g.laeuft=false;continue}
     if(!(bilder>g.bild&&schlag>g.ab&&p.auf>.5&&p.antwort>.12&&
       p.antwort>p.drop&&p.rolle3d.mischung*p.tanz420>.08))continue
     const grad=Math.max(winkel(g.l,arm(p,7)),winkel(g.r,arm(p,26)))
     if(!(grad>=6))continue
     g.laeuft=false;g.erkannt=true
     status.nah521=reihe.filter(v=>v.erkannt).map(v=>v.p.nummer).join(',')
     if(p===mina)status.mina521=(schlag-E).toFixed(3)
   }
 }
 return {vorher,danach}
})(b.menschen,E,rufe,status)
 function nachbarn465(beat){
  while(rufindex465<antwort465.length&&beat>=antwort465[rufindex465][0]){
   const [schlag,platz,stufe,dauer,clip]=antwort465[rufindex465++]
   if(beat-schlag>dauer||!rufe[clip])continue
   const menge=b.menschen
   if(!menge?.zuruf||!menge.personen)continue
   // Zwei gegenüberliegende Gruppen. Ein späterer Ruf überschreibt keine
   // schon begonnene Bewegung und der erste Sprecher bleibt zu erkennen.
   const wer=menge.personen.filter(p=>p.auf>.5&&!p.zusatz207&&p.y>0&&Math.abs(p.x/p.y)<.64&&
     p.x*platz>0&&!(p.angebot+p.dauer>schlag))
    .sort((a,b)=>Math.abs(a.x/a.y*1.389-platz)+a.y*.024-Math.abs(b.x/b.y*1.389-platz)-b.y*.024)
    .slice(0,stufe===3?9:5)
   if(!wer.length)continue
   const vorher=wer.map(p=>p.angebot)
   menge.zuruf({schlag,platz,stufe:1,dauer,wer:wer.map(p=>p.nummer)})
   const dran=wer.filter((p,i)=>p.angebot!==vorher[i]&&p.angebot>=schlag)
   if(dran.length)gruppen475.push({nr:rufindex465,dran:dran.map(p=>({p,ab:p.angebot,bis:p.angebot+p.dauer})),bild:menge.status.bilder,erkannt:false})
  }
 }
 function sichtbar475(){
  for(const g of gruppen475){
   if(g.erkannt||b.menschen.status.bilder<=g.bild)continue
   const jetzt=b.menschen.status.schlag
   const aktiv=g.dran.filter(({p,ab,bis})=>p.angebot===ab&&jetzt>=ab&&jetzt<bis&&p.auf>.5&&p.antwort>.085)
   if(aktiv.length<2)continue
   g.erkannt=true
   status['gruppe'+g.nr]=aktiv.map(({p})=>p.nummer).join(',')
   status.antworten=String(gruppen475.filter(q=>q.erkannt).length)
  }
 }
 const plan433=[[0,'einlass'],[16,'groove'],[176,'break'],[192,'aufbau'],[208,'groove'],[256,'aufbau'],[264,'halt'],[272,'drop'],[288,'rollen']]
 
 let timer828,gezeichnet828=false,takt845,auftrag869=0
 function still828(){
  auftrag869++
  clearTimeout(timer828)
  timer828=undefined
 }
 signal.addEventListener('abort',still828,{once:true})
 function wechsel828(beat,weg){
  if(beat<E||phase==='drop')return
  still828()
  status.zeit=(beat*s).toFixed(4)
  status.beat=beat.toFixed(3)
  status.dropPhase898=JSON.stringify({weg,beat,zeit:beat*s,ctx:zeit(),ms:performance.now()})
  phase='drop';status.phase=phase
 }

 const geste2205=(function wahl2205(suche){
 const a=new URLSearchParams(suche).getAll('geste2205')
 return a.length===1&&(a[0]==='0'||a[0]==='1')?
  {an:a[0]==='1',erfasst:false,bewegt:0,werte:[]}:null
})(globalThis.location?.search)
 function plane828(beat){
  const ziel=beat<E?E:beat<ende-2?ende-2:ende
  const rest=Math.ceil((ziel-beat)*s*1000)
  const nr=++auftrag869
  timer828=setTimeout(()=>{
   if(nr===auftrag869)wecke828()
  },Math.max(4,beat>=ende-2?Math.min(33,rest):rest))
 }
 function folge869(beat,weg){
  if(beat>=E)wechsel828(beat,weg)
  if(beat>=ende){
   an=false
   still828()
   cancelAnimationFrame(frame)
   status.zeit=(beat*s).toFixed(4)
   status.beat=beat.toFixed(3)
   status.weckUhr869=JSON.stringify({weg,beat,ctx:zeit(),soll:uhr.zeitFuer(ende),versatz:uhr.versatz,ms:performance.now()})
   if(pilot1643)status.bildweg1643=JSON.stringify(pilot1643.werte())
   erwache(true)
   return true
  }
  if(beat>=ende-2){
   if(!status.blendeUhr869)status.blendeUhr869=JSON.stringify({weg,beat,ctx:zeit(),ms:performance.now()})
   ausklang838?.((beat-ende+2)/2)
  }
  if(timer828===undefined)plane828(beat)
  return false
 }
 function wecke828(){
  still828()
  if(!an||aus||pausiert||signal.aborted||document.hidden||ctx.state!=='running')return
  try{folge869(uhr.schlagAmOhr(),'uhr')}catch(e){fehler(e)}
 }
 function fort869(){
  if(timer828===undefined&&an&&!pausiert&&!aus&&!signal.aborted&&!document.hidden&&ctx.state==='running')wecke828()
 }
 document.addEventListener('visibilitychange',fort869,{signal})
 ctx.addEventListener('statechange',fort869,{signal})
 function moment(beat){
  while(ab<plan433.length&&beat>=plan433[ab][0]-.008){
   const [schlag,nach]=plan433[ab]
   if(nach==='drop'&&beat<E)break
   if(nach==='halt'){tafel.leere();status.ziel='';status.wirkung='';griff.hidden=true}
   bus.sende('moment',{von:plan433[ab-1]?.[1]??null,nach,schlag,raum:ort,platte:id,stelle:von+schlag/4,
     ...(nach==='halt'?{drop:E}:{}),...(nach==='drop'?{gipfel:true,nummer:2}:{})})
   ab++
  }
 }
 function bild(ms){
  if(!an||aus||pausiert||signal.aborted)return
  if(document.hidden||ctx.state!=='running'){frame=requestAnimationFrame(bild);return}
  try{
   const dt=Math.max(.001,Math.min(.1,(ms-(alt??ms-16))*.001))
   const davor845=alt;alt=ms
   const beat=uhr.schlagAmOhr()
   const erster828=beat>=E&&beat<ende&&!gezeichnet828
   const vor828=erster828?zeit():0
   if(erster828){
    takt845??={versuche:0,rafDavor:davor845??null,ersterRaf:ms,ersterCtx:vor828}
    takt845.versuche++
    takt845.beginn=performance.now()
   }
   if(folge869(beat,'bild'))return
   if(beat>=264){griff.hidden=true;zeige785(tafel,null,true,ende213)}
   if(ms-letzter>=95||erster828){
    letzter=ms;status.zeit=Math.max(0,beat*s).toFixed(4);status.beat=Math.max(0,beat).toFixed(3)
   }
   moment(erster828?E:beat)
   const vorn=nah521&&beat>=E-.68&&beat<E+2.55
   if(vorn)nah521.vorher(beat)
   nachbarn465(beat)
   L.fortschritt=beat<176?Math.max(0,beat/176):beat<192?(beat-176)/16:beat<208?(beat-192)/16:beat<256?(beat-208)/48:beat<264?(beat-256)/8:Math.min(1,(beat-264)/8)
   const werte=licht.bild(ms/1000,dt)
   const energie=beat<176?.68:beat<192?.27:beat<208?.34+(beat-192)/40:beat<256?.69:beat<264?.48+(beat-256)/27:beat<E?.15:1
   const z=v.bild(werte,{energie})
   Object.assign(z,{fuelle:1,sanft:L.sanft!==false||z.sanft!==false,leuteSeit:L.seit,tausch:L.tausch,gipfel:L.gipfel})
   if(erster828)takt845.aufruf=performance.now()
   if(geste2205&&!geste2205.erfasst&&beat>=273.96&&beat<280){
    geste2205.erstes=erster828
    geste2205.rafDavor=davor845
    geste2205.beat=beat
    z.pult2205=geste2205
   }
   const angenommen845=pilot1643?pilot1643.bild(b,z,ms,davor845,beat,erster828):b.zeichne(z,ms)
   if(geste2205&&geste2205.erfasst&&!geste2205.gemeldet){
    geste2205.gemeldet=true
    status.geste2205=JSON.stringify({...geste2205,ok:angenommen845===true,nr:b.nr,stage:b.stage.frame,
     haende:b.menschen?.status?.haende,gaeste:b.menschen?.status?.sichtbar,raf:ms})
   }
   if(erster828&&angenommen845===true){
    gezeichnet828=true
    status.dropBild898=JSON.stringify({beat,zeit:beat*s,vor:vor828,nach:zeit(),raf:ms,ms:performance.now(),takt845})
   }
   if(vorn)nah521.danach();if(gruppen475.length)sichtbar475();tafel.bild(ms);band444(beat,ms,dt)
   frame=requestAnimationFrame(bild)
  }catch(e){fehler(e)}
 }
 function beginne(griffVorBild1672){
  if(an||aus)return
  b.pruefe1304()
  if(last824){
   const {dimensions:d,output:o}=b.stage
   status.traumlast824=JSON.stringify({...last824,raster:[d.x,d.y],ausgabe:[o.x,o.y]})
  }
  const t=zeit()+.14
  uhr.stufen=[{schlag:0,zeit:t,bpm}]
  deck.springe(0,von)
  const T=schlag=>uhr.zeitFuer(schlag),eins=T(E),bass828=eins-.004,musik828=eins-.002
  status.landung=String(eins-deckStart());status.platte=id;status.treffer='0'
  status.zeit='0';status.beat='0';status.ziel=''
  bus.musikfluss=true
  bus.sende('stueck-an',{stueck:deck.stueck,schlag:0,raum:ort})
  musik.gain.setValueAtTime(0,t).linearRampToValueAtTime(.90,T(3))
   .setValueAtTime(.90,T(240)).linearRampToValueAtTime(.74,T(264))
   .linearRampToValueAtTime(.63,eins-.041).linearRampToValueAtTime(1,musik828)
   .setValueAtTime(1,T(290)).linearRampToValueAtTime(.015,T(296)).linearRampToValueAtTime(0,T(297))
  tief.frequency.setValueAtTime(24,T(232)).exponentialRampToValueAtTime(92,T(256))
   .exponentialRampToValueAtTime(258,eins-.046).exponentialRampToValueAtTime(22,bass828)
  hell.gain.setValueAtTime(0,T(240)).linearRampToValueAtTime(3.2,T(262))
   .linearRampToValueAtTime(-2,T(271.5)).linearRampToValueAtTime(0,eins-.002)
  deckel.frequency.setValueAtTime(21200,T(290)).exponentialRampToValueAtTime(750,T(295.8))
  ruf(rufe[0],eins+.17,-.28,.88);ruf(rufe[1],eins+.63,.16,.78)
  // Ein später Ruf reicht bis in die Küche.
  const ende890=ruf(rufe[0],T(292)+.08,.40,.45)
 if(new URLSearchParams(globalThis.location?.search).getAll("ausklang890").join(",")==="1"){
 function innen1104(ctx,gruppe,buffer,beginn){
 if(!buffer||buffer.duration<4.96)return false
 const a=ctx.createBufferSource(),lage=ctx.createStereoPanner()
 const filter=ctx.createBiquadFilter(),h=ctx.createGain()
 a.buffer=buffer
 lage.pan.value=-.12
 filter.type='lowpass'
 filter.frequency.value=2750
 filter.Q.value=-3
 const t=beginn+125.22
 h.gain.value=0
 h.gain.setValueAtTime(0,t)
 h.gain.linearRampToValueAtTime(.26,t+.65)
 h.gain.linearRampToValueAtTime(.19,t+3.46)
 h.gain.linearRampToValueAtTime(0,t+4.15)
 a.connect(lage).connect(filter).connect(h).connect(gruppe)
 a.start(t,.74,4.16)
 return true
}
 function fern890(ctx,gruppe,innen,jubel,regler,beginn){
  if(!regler||!Number.isFinite(beginn)||!Number.isFinite(ctx.currentTime)||
     !(ctx.currentTime<beginn+125.22&&innen?.duration>=4.96&&jubel?.duration>3.11)||
     innen===jubel)return false
  if(!innen1104(ctx,gruppe,innen,beginn))return false
  const ab=beginn+292*60/136+.08
  regler.cancelScheduledValues(ab-.001)
  regler.setValueAtTime(0,ab)
  for(const [t,g] of [[.28,.052],[.55,.14],[.92,.235],[1.22,.19],[1.64,.13],
    [1.95,.112],[2.46,.092],[3.1,.056],[jubel.duration-.01,0]]){
    regler.linearRampToValueAtTime(g,ab+t)
  }
  return true
}
 fern890(ctx,stimmen,rufe[1],rufe[0],ende890,deckStart())
 }
  status.dropPlan898=JSON.stringify({start:deckStart(),drop:eins,bass:bass828,musik:musik828,hz:ctx.sampleRate,gesetzt:zeit()})
  an=true;bereit=true;wecke828()
  // Erste Zeile und erster Tastendruck sind im selben Bild möglich.
  moment(0);stelle();griffVorBild1672?.();bild(performance.now())
 }
 return {beginne,phase:()=>phase,
  blick1672:()=>(async function blick1672({b,signal,L,licht,v,uhr,zeit,jetzt}){
 signal.throwIfAborted()
 const start=jetzt()
 if(await b.freigabe1273(signal)!==true)throw Error('1672 Aufbau')
 signal.throwIfAborted()
 const vor=jetzt(),alt=uhr.stufen
 let z
 try{
  // Nur der noch unbenutzte visuelle Bezugspunkt für diesen synchronen Aufruf.
  uhr.stufen=[{...alt[0],zeit:zeit()-uhr.versatz,schlag:0}]
  const werte=licht.bild(vor/1000,.016)
  z=v.bild(werte,{energie:.68})
  Object.assign(z,{fuelle:1,sanft:L.sanft!==false||z.sanft!==false,leuteSeit:L.seit,tausch:L.tausch,gipfel:L.gipfel})
 }finally{uhr.stufen=alt}
 if(b.zeichne(z,vor)!==true)throw Error('1672 Einlassbild')
 const nach=jetzt()
 if(await b.freigabe1273(signal)!==true)throw Error('1672 Bildfreigabe')
 signal.throwIfAborted()
 return {start,vor,nach,frei:jetzt()}
})({b,signal,L,licht,v,uhr,zeit,jetzt:()=>performance.now()}),
  ausblenden(){an=false;pausiert=true;still828();cancelAnimationFrame(frame);const t=zeit();gleite(master.gain,t);master.gain.linearRampToValueAtTime(0,t+.18)},
  griff(e){
   if(e.isTrusted===false||!an||aus||pausiert||e.repeat||uhr.schlagAmOhr()>=264||document.hidden||ctx.state!=='running')return
   const taste=e.code==='Space'?' ':e.code==='KeyF'?'f':'j'
   if(schreiben.erwartet!==taste)return
   // Wie beim Toncheck zählt am Anfang die Fingerlage, auch mit Umschalt.
   druck(e.shiftKey?{code:e.code,key:taste,timeStamp:e.timeStamp,shiftKey:false,preventDefault:()=>e.preventDefault()}:e)
   // Die Tafel lässt den letzten Griff beim Zeilenwechsel nachleuchten.
   if(schreiben.fertig&&uhr.schlagAmOhr()<264)stelle()
  },
  ruhe(wert){
   if(aus||!bereit||pausiert===wert)return
   pausiert=wert;still828();cancelAnimationFrame(frame)
   if(!wert){alt=null;wecke828();if(!an)return;if(uhr.schlagAmOhr()<264)ansage();frame=requestAnimationFrame(bild)}
  }}
}

function hoheFigur654(deck,p,s){
 if(!deck?.laeuft||deck.schleifen||!Number.isFinite(s)||!p||!deck.laeufe?.length)return false
 const ab=deck.taktBei(s),anfang=Math.ceil(ab-1e-6)
 if(!Number.isFinite(ab)||ab<0||anfang<0)return false
 const ende=s+4*(anfang+4-ab),lauf=deck.laeufe.at(-1)
 if(lauf.ab>s+1e-6||!(lauf.bis>=ende)||Math.abs(deck.taktBei(ende)-(anfang+4))>1e-5)return false
 const i=16*anfang,g=i+64
 if(!(p.kick?.length>=g&&p.hihat?.length>=g&&p.bass?.length>=g))return false
 for(let j=i;j<g;j+=32){
  let hoch=0,tief=0
  for(let n=j;n<j+32;n+=4){
   if(!(p.kick[n]>=8))return false
   if(p.hihat[n+2]>=8)hoch++
  }
  if(hoch<7)return false
  for(let n=j;n<j+32;n++)if(p.bass[n]>=6)tief++
  if(tief<20)return false
 }
 return true
}

function schild715(bits,messung,check,buch,z,quittung735){
 if(!(bits&messung)||!check||buch)return bits
 if(z==null&&quittung735===true)return bits&~messung
 if(!z?.text||
    z.messen||z.probe||z.klopfen||z.grundkurs||z.gemischt||
    z.wahl||z.oder||z.art==='soundcheck')return bits
 if(quittung735===true&&!z.pult208&&!z.hinweis&&!z.wer&&z.art!=='geschichte')return bits&~messung
 if(z.pult208!=='echo'&&z.pult208!=='hoehen'&&z.pult208!=='tausch'&&z.pult208!=='drop')return bits
 return bits&~messung
}

function flaechen754(leise,z,quittung){
 if(!leise)return true
 if(leise.hinweis754!==true)return false
 if(z==null)return quittung===true
 if(!z.text||z.probe||z.klopfen||z.grundkurs||z.gemischt||z.messen||z.wahl||z.oder||
    z.hinweis||z.wer||z.art==='soundcheck'||z.art==='geschichte'||z.art==='nachtbuch')return false
 return quittung===true||z.pult208==='echo'||z.pult208==='hoehen'||z.pult208==='drop'||z.pult208==='tausch'
}

function ziel769(tafel,schreiben,lesen,ende){
 return function(){
  const schild=lesen()
  const z=schreiben.zeile
  const gilt=schild?.pult208===true&&schild.stellung<1&&!!schild.wert&&!schreiben.fertig&&z?.pult208&&
   !z.wahl&&!z.oder&&!z.klopfen&&!z.grundkurs&&!z.gemischt&&!z.messen&&!z.probe&&!z.hinweis&&!z.wer&&
   z.art!=='soundcheck'&&z.art!=='geschichte'&&z.art!=='nachtbuch'
  const bis=gilt?ende(z):0
  const zeile=bis>schreiben.pos?z:null
  if(tafel.ziel769!==zeile||tafel.bis769!==bis){
   tafel.ziel769=zeile
   tafel.bis769=bis
   tafel.schmutzig=true
  }
  return schild
 }
}

function zeige785(t,z,aus,ende){
 const ziel=aus?null:z
 const bis=ziel?ende(ziel):0
 if(t.ziel769===ziel&&t.bis769===bis)return
 t.ziel769=ziel
 t.bis769=bis
 t.schmutzig=true
}

function deckwecker672(bus,koffer,regie,ctx){
 bus.ladeende672=(frage,fertig)=>{
  const raum=frage?.raum259
  if(!raum||raum!==regie.raum||regie.naechsterRaum)return
  const p=koffer.laeuft.get(raum)
  if(!p)return
  const ziel=koffer.naechste.get(raum)
  if(!ziel?.id)return
  p.then(platte=>{
   if(!platte||platte.id!==ziel.id||koffer.bereit(raum)!==platte||koffer.naechste.get(raum)?.id!==ziel.id||
      raum!==regie.raum||regie.naechsterRaum||regie.moment!=='uebergang'||regie.wartet||
      ctx.state!=='running'||globalThis.document?.hidden||koffer.ladeplan?.signal?.aborted)return
   fertig()
  },()=>{}) // Fehlende Freigabe läuft wie bisher über die normale Absage.
 }
}

function sparbreite201(q,fenster){
  if(q.get('sparbild')!=='1'||q.getAll('sparbild').length!==1||q.has('innen'))return null
  const w=fenster.innerWidth,h=fenster.innerHeight,d=fenster.devicePixelRatio
  const dpr=Number.isFinite(d)&&d>0?d:1
  if(!Number.isFinite(w)||w<=0||!Number.isFinite(h)||h<=0)return 1280
  // passeEin() passt 1920 x 1200 vollständig in die sichtbare Fensterfläche.
  // Gerade Kanten für Stage.resize und ein exaktes Seitenverhältnis von 8:5.
  const bloecke=Math.floor(Math.min(80,w*dpr/16,h*dpr/10))
  return 16*Math.max(1,bloecke)
}

function wahl1273(fragment) {
  return fragment === '#vorhang1273=1' ? 1 : fragment === '#vorhang1273=2' ? 2 : 0
}
async function bereit1273(b, ort, signal, status, wahl, jetzt = () => performance.now()) {
  signal.throwIfAborted()
  const t0 = jetzt()
  b.vorhang1273 = wahl
  const d = await b.lade(ort)
  signal.throwIfAborted()
  const start = jetzt()
  // Nur Arbeit abwarten, die Salt bereits an WebGL übergeben hat. Kein
  // Nachzeichnen, kein Pixelabruf, keine Veränderung der laufenden Deckuhr.
  const bereit = await b.freigabe1273(signal)
  signal.throwIfAborted()
  status.vorhang1273 = JSON.stringify({
    wahl, bereit, runden: b.rahmen882, aufbauMs: start - t0, zaunMs: jetzt() - start
  })
  return d
}

function bereit1308(q,id,ordner,signal,tor){
 const an=q.getAll('vorabruf1308')
 return an.length===1&&an[0]==='1'&&['trezor','elise-indoor','rombus'].includes(id)&&
   ordner==='/raeume/'&&q.get('bild')!=='0'&&q.get('puffer316')!=='0'&&
   globalThis.location?.hostname==='127.0.0.1'&&!(globalThis.navigator?.deviceMemory<4)&&
   signal instanceof AbortSignal&&!signal.aborted&&tor instanceof AbortSignal&&!tor.aborted
}

function puls1364(p,takt){
  if(!Number.isInteger(takt)||takt<0||p?.stimmspur!=='rest')return false
  const i=16*takt,ende=i+64
  for(const a of [p.hihat,p.klatsche,p.kick,p.stimme])
    if(!(a instanceof Uint8Array)||a.length<ende)return false
  let hats=0,klatschen=0,kicks=0,rest=0
  for(let n=i;n<ende;n++){
    if(p.hihat[n]>=4||p.klatsche[n]>=10||p.kick[n]>15||p.stimme[n]>15)return false
    if(p.hihat[n]>=3)hats++
    if(p.klatsche[n]>=5)klatschen++
    if(n%4===0&&p.kick[n]>=8)kicks++
    if(p.stimme[n]>=5)rest++
  }
  return hats<=2&&klatschen>=4&&kicks>=12&&rest>=8
}
function deck1364(ton,puls,s){
  if(!puls?.da||!Number.isFinite(s)||!ton||ton.uebergang||ton.auslauf||ton.leise||
    ton.weg||ton.eintritt||ton.moment!=='rollen'||ton.mischer?.hinten?.deck?.laeuft)return false
  const k=ton.kanalBei(s),d=k?.deck,l=d?.schleifen
  if(k!==ton.mischer?.vorn||!d?.laeuft||l?.laenge!==4||!Number.isInteger(l.takt))return false
  const lauf=d.laeufe?.findLast(x=>x.ab<=s&&s<x.bis)
  if(lauf?.quellen?.length!==3||lauf.takt!==l.takt||lauf.bis<lauf.ab+16||
     !(s-lauf.ab>=0&&s-lauf.ab<16))return false
  return puls1364(puls.da.get(d.stueck?.id),l.takt)
}

function luft1416(p,takt){
 if(!Number.isInteger(takt)||takt<0||p?.stimmspur!=='rest')return false
 const i=takt*16
 for(const a of [p.kick,p.bass,p.stimme,p.klatsche])
   if(!(a instanceof Uint8Array)||a.length<i+16)return false
 let betont=0,klatsche=0
 for(let j=i;j<i+16;j++){
   if(p.stimme[j]>=3||p.bass[j]>15||p.kick[j]>15||p.klatsche[j]>15)return false
   if(j%4===0&&p.kick[j]<8)return false
   if(p.bass[j]>=8)betont++
   if(p.klatsche[j]>=5)klatsche++
 }
 return betont<=4&&klatsche>=1
}
function fenster1416(ton,puls,s,ziel){
 if(!Number.isFinite(ziel)||!(ziel>s&&ziel-s<=13)||!deck1364(ton,puls,s))return false
 const d=ton.kanalBei(s).deck,l=d.schleifen,ort=d.taktBei(s)-l.takt
 if(!(ort>=0&&ort<4))return false
 // ± ein Schlag Toleranz um das erwartete Zeilenende. Die Prognose ist
 // einmalig und bindet nur die Aufgabe. Die reale letzte Taste bleibt frei.
 const takt=(ort+(ziel-s)/4)%4
 const innen=takt-Math.floor(takt)
 if(innen<.25||innen>=.75)return false
 return luft1416(puls.da.get(d.stueck.id),l.takt+Math.floor(takt))
}

function schutz1459(){
 return new URLSearchParams(globalThis.location?.search).get('raumabbruch1459')!=='0'
}
async function warte1459(signal,arbeit){
 signal.throwIfAborted()
 const ende=Promise.withResolvers()
 const stop=()=>ende.reject(signal.reason)
 signal.addEventListener('abort',stop,{once:true})
 try{
  const wert=await Promise.race([ende.promise,Promise.resolve().then(()=>{
   signal.throwIfAborted()
   return arbeit()
  })])
  signal.throwIfAborted()
  return wert
 }catch(e){
  signal.throwIfAborted()
  throw e
 }finally{signal.removeEventListener('abort',stop)}
}
function antwort1459(weg,pfad,signal,plan){
 const lade=()=>{
  if(!signal)return loadBinauralRoom(weg,pfad)
  signal.throwIfAborted()
  return loadBinauralRoom({
   decodeAudioData(bytes){
    signal.throwIfAborted()
    return weg.decodeAudioData(bytes)
   }
  },pfad,{signal,fetch(url,optionen){
   signal.throwIfAborted()
   return fetch(url,optionen)
  }})
 }
 const start=()=>plan?plan.schritt('Antwort/'+pfad,lade):lade()
 return signal?warte1459(signal,start):start()
}

function rufprobe1405(bus,raum,offen) {
  if (!bus.musikfluss || !['sunrise','trezor'].includes(raum)) return
  const pfiff = raum === 'sunrise'
  const satz = pfiff ? /^i hear a whistle\.?$/i : /^shout over the monitors\.?$/i
  let einmal = false, sperre = true
  bus.hoere('zeile-neu', z => {
    sperre = einmal || !satz.test(z.text) || !!(z.wirkungen?.length || z.geschenkt?.length ||
      z.wer || z.grundkurs || z.gemischt || z.probe || z.schlussplatte ||
      z.warm || z.klopfen || z.messen || z.pult || z.wahl)
  })
  bus.hoere('pause', () => { sperre = true })
  bus.hoere('taste', e => {
    if (!sperre && (!e.erster || !e.richtig || e.still || e.geschenkt || e.maustaste || e.repeat)) sperre = true
  })
  // Vor dem bestehenden Wortleser der Menge. Nur dieses frische Ereignis
  // bekommt die Wirkung. Auf die Ortswahl und die Zeile selbst kein Zugriff.
  bus.hoere('wort', e => {
    if (sperre || einmal || !e.sauber || e.wirkung?.length !== 0 ||
        !(pfiff ? e.index === 3 && /^whistle\.?$/i.test(e.text)
                : e.index === 0 && /^shout$/i.test(e.text)) || !offen(e)) return
    e.wirkung.push(pfiff ? 'pfiffe' : 'rufe')
    einmal = true
  })
}

function modus1492(search='') {
  const x=new URLSearchParams(search).getAll('ruf1465')
  return x.length===0?'1':x.length===1&&['hand','ruf','1'].includes(x[0])?x[0]:'0'
}

function wahl1584(search) {
  const q=new URLSearchParams(search)
  const v=q.getAll('ruf1584')
  if(q.get('ruf1465')==='0'||q.get('leben')==='alt')return '0'
  if(!v.length)return modus1492(search)
  return v.length===1&&['1','hand','ruf'].includes(v[0])?v[0]:'0'
}
function besetzung1584(raum,zeile) {
  if(!zeile?.text||zeile.wahl||zeile.klopfen||zeile.pult||zeile.warm)return 0
  if(!['globe','trezor','rombus','kstreet','berghall','sunrise','elise-yard'].includes(raum))return 0
  const t=zeile.text.toLowerCase().replace(/[.,!?]/g,'').trim().replace(/\s+/g,' ')
  if(raum==='kstreet'&&t==='give me a clap from under the lamps')return 2
  if(raum==='elise-yard'&&t==='give me a clap from the benches')return 2
  if(raum==='rombus'&&t==='do the claps reach the smoking area')return 3
  if(raum==='rombus'&&t==='so weit hinten hör ich euch noch klatschen')return 3
  if(raum==='globe'&&t.endsWith('von da hinten hör ich euch klatschen'))return 3
  if(t==='licht weg und irgendwer fängt an zu klatschen')return raum==='kstreet'||raum==='rombus'?3:2
  if(t==='a clap for the people behind the speakers')return 2
  return 0
}
function anschluss1584(m,ctx,direkt,raum) {
  let hand,ruf
  m.weg1584=(p,art)=>{
    const istHand=art==='klatscher'
    let g=istHand?hand:ruf
    if(!g){
      g=ctx.createGain()
      g.gain.value=10**((istHand?6:4.5)/20)
      g.connect(direkt)
      if(istHand)hand=g
      else ruf=g
    }
    p.connect(g)
    p.connect(raum)
  }
}

function an1651(search,raum,vergleich){
 const q=new URLSearchParams(search)
 const frei=q.getAll('stufe1651')
 return frei.length===1&&frei[0]==='1'&&['1','hand'].includes(vergleich)&&
   ['barn','elise-indoor','elise-yard'].includes(raum)&&q.get('leben')!=='alt'&&q.get('ruf1465')!=='0'
}
function raum1651(m,ctx,direkt,antwort){
 let nr=0
 const wege=[]
 m.weg1651=(p,person)=>{
  const i=person.ruf1801||person.nr!==nr?0:person.n===2?2:person.n===1?1:3
  nr=person.nr
  if(!wege[i]){
   const [vorn,hinten]=[[.77,.37],[.57,.63],[.48,.70],[.66,.54]][i]
   const a=ctx.createGain(),b=ctx.createGain()
   a.gain.value=vorn;b.gain.value=hinten
   a.connect(direkt);b.connect(antwort)
   wege[i]=[a,b]
  }
  for(const g of wege[i])p.connect(g)
 }
}
function staffel1651(raum,zweite,folge,abstand,beat){
 const klein=raum==='barn'&&!zweite,hof=raum==='elise-yard',innen=raum==='elise-indoor'
 const seite=(folge%2?-1:1)*(hof?-1:1)
 const streu=Math.sin(folge*2.39+abstand*11)
 const start=.145+.016*streu
 const puls=Math.max(.56*beat,Math.min(1.05*beat,abstand*.62+beat*.38))
 const a=seite*(klein?.19:hof?.45:innen?.30:.23)
 const b=-seite*(hof?.58:innen?.36:.39)
 // [Zeit ab letztem Anschlag, Gast, Seite, Tiefe, Pegel vor Ortskorrektur, Rate]
 const l=[[start,0,a,.13,klein?-9.2:-8.5,.967+.012*streu]]
 if(!klein)l.push([start+(hof?.174:innen?.091:.137)+streu*.013,1,b,hof?.31:.23,-9.6,1.023-.008*streu])
 l.push([start+puls,0,a,.13,klein?-10.7:-9.6,.974-.008*streu])
 if(!klein)l.push([start+puls+(hof?.196:innen?.109:.16)-streu*.018,1,b,hof?.31:.23,-11.2,1.016+.012*streu])
 if(innen&&folge%2===0)l.push([start+2*puls+.055,2,-.08,.44,-12.1,.986])
 return l
}
function stufe1651(m,r,w,an,spiele,notiz=()=>{}){
 const bus=m.bus
 let landung=false,vorrat,los=0
 const ziehen=()=>((los=(Math.imul(los,1664525)+1013904223)>>>0)/4294967296)
 bus.hoere('moment',a=>{if(a.neuerRaum)landung=false;if(a.nach==='drop')landung=true})
 let bereit=null,block=-Infinity,erfolg=0,echte=0,folge=0,zeiten=[],aktiv=null
 const stop=()=>{bereit=aktiv=null;zeiten=[]}
 const erlaubt=()=>an()&&r.texte?.kern?.weg&&!r.texte.kern.check&&(!r.texte.kern.lernt||landung)&&!r.texte.kurs?.an&&bus.musikfluss&&m.eigen&&m.handAn&&!m.traum&&!m.weg&&!m.frei&&!m.vier&&!m.tippause&&!m.menupause&&
  !m.gruppe&&!m.schluss&&!r.wartet&&!r.letzte&&!r.naechsterRaum&&m.raum===r.raum&&
  ['barn','elise-yard','elise-indoor'].includes(m.raum)&&['groove','rollen','klein'].includes(r.moment)&&m.moment===r.moment
 const frei=b=>!(b<m.klatschtBis||b<m.ruftBis||b<m.barBis||b<m.tanztBis||b<m.bittet?.bis)
 for(const k of ['pause','abbruch','tausch','plattenende','abschied','handruhe','kombo-an','wortwechsel','allein','moment'])bus.hoere(k,stop)
 bus.hoere('zeile-neu',()=>{zeiten=[]})
 bus.hoere('taste',e=>{
  if(!e.richtig||!e.erster||e.still||e.geschenkt||e.maustaste||e.repeat||!e.eigen213){zeiten=[];return}
  echte++
  if(e.zeichen===' '){zeiten=[];return}
  if(e.imWort===0)zeiten=[]
  zeiten.push(e.t)
 })
 bus.hoere('raumstufe',e=>{
  const stufe=e.gipfel??e.stufe
  if(stufe<(e.vonGipfel??e.von)){bereit=null;return}
  if(!e.neu||!(stufe>=2&&stufe<=5)||stufe<=erfolg||!erlaubt()||m.ctx.currentTime<block)return
  bereit={stufe,ab:m.ctx.currentTime,raum:m.raum,moment:m.moment}
  notiz('stufe',{...bereit})
 })
 bus.hoere('wort',e=>{
  const z=w.zeile,t=m.ctx.currentTime
  if(!bereit||!e.sauber||e.wirkung?.length||e.text.length<3||zeiten.length!==e.text.length||echte<20||t<16||t<block)return
  if(!z||z.art==='soundcheck'||z.soundcheck||z.probe||z.klopfen||z.grundkurs||z.gemischt||z.messen||z.schlussplatte||z.wer||z.pult||z.pult208||z.wahl||z.warm||z.geschenkt?.length)return
  const b=m.uhr.schlagGeplant()
  if(t-bereit.ab>12||bereit.raum!==m.raum||bereit.moment!==m.moment||!erlaubt()||!frei(b)||!r.momentwahl?.wort(b,false)||!m.kannKlatschen)return
  const beat=60/m.uhr.bpmBei(b),letzte=(zeiten.at(-1)-zeiten.at(-2))/1000
  if(!(beat>.3&&beat<.8&&letzte>0))return
  if(!folge)los=(Math.round(t*1000)^Math.round(letzte*1e6)^echte)>>>0
  const plan=staffel1651(m.raum,m.eigeneBoxen,folge,letzte,beat)
  const marke=aktiv={nr:++folge,stufe:bereit.stufe,wort:e.text,raum:m.raum,moment:m.moment,zeit:t}
  bereit=null;erfolg=marke.stufe;block=t+70
  notiz('wort',{...marke,echte,letzte,beat,plan})
  const gaeste=m.leute?.(8,{klatschen:true})??[]
  for(const [dt,n,pan,tiefe,db,rate] of plan){
   const ab=t+dt,schlag=m.uhr.schlagFuer(ab)
   const wer=gaeste.filter(g=>Number.isFinite(g.platz)&&Math.sign(g.platz)===Math.sign(pan)).sort((a,b)=>Math.abs(a.platz-pan)-Math.abs(b.platz-pan))[0]?.wer??null
   m.plane(schlag,()=>{
    if(aktiv!==marke||m.raum!==marke.raum||m.moment!==marke.moment||!erlaubt()||!frei(schlag)||m.ctx.currentTime>ab+.012)return
    const normal=m.zufall,haende=m.handvorrat
    m.zufall=ziehen;m.handvorrat=vorrat
    m.gast1651={nr:marke.nr,n}
    try{spiele(schlag,db,{pan,tiefe,rate,wer,freunde:true})}finally{m.gast1651=null;vorrat=m.handvorrat;m.handvorrat=haende;m.zufall=normal}
   })
  }
 })
}

function wahl1782(suche){
  const q=new URLSearchParams(suche)
  const werte=[...q.getAll('ankunft1734'),...q.getAll('ankunft1782')]
  if(werte.length===0)return null
  return werte.length===1&&werte[0]==='1'
}

function wahl1801(search,raum,vergleich){
 const q=new URLSearchParams(search),v=q.getAll('ruf1801'),s=q.getAll('stufe1651')
 if(v.length>1||s.length>1||!['1','hand'].includes(vergleich)||!['barn','elise-yard','elise-indoor'].includes(raum)||
    q.get('leben')==='alt'||q.get('ruf1465')==='0'||s.length&&s[0]!=='1')return 0
 if(v[0]==='0')return s[0]==='1'?1:0
 if(v.length&&!['1651','1'].includes(v[0]))return 0
 return raum==='elise-indoor'&&vergleich==='1'&&!s.length&&v[0]!=='1651'?2:1
}
function anschluss1801(m,r,w,an,spiele,stufe,beobachte=()=>{}){
 if(!m.gastAn1801)return stufe(m,r,w,an,spiele,beobachte)
 let ziel=null,genutzt=false
 const stop=()=>{ziel=null}
 for(const k of ['pause','abbruch','tausch','plattenende','abschied','handruhe','kombo-an','wortwechsel','allein','moment'])m.bus.hoere(k,stop)
 m.bus.hoere('wirkung',e=>{if(['rufe','jubel','haende','klatschen','pfiffe','still','raunen','lachen'].includes(e?.name))stop()})
 function merken(k,f){
  beobachte(k,f)
  if(k!=='wort')return
  ziel=null
  if(genutzt||f.nr!==1||f.raum!=='elise-indoor'||f.moment!=='rollen'||f.stufe!==4||f.plan.length!==5||f.echte<20)return
  const [a,b,c]=f.plan,dt=b[0]+.28*f.beat
  if(a[1]!==0||b[1]!==1||a[2]!==.30||a[3]!==.13||b[2]!==-.36||f.plan[4][1]!==2||
     !(dt>.30&&dt<.41&&dt<c[0]-.12)||w.zeile?.fingerprobe)return
  const ab=f.zeit+dt,bis=m.uhr.schlagFuer(ab+1.25)
  if(m.geplant?.some(p=>p.schlag<=bis)||r.geplant?.schlag<=bis)return
  ziel={f,ab,bis,s:m.uhr.schlagFuer(ab),zahl:0}
 }
 function hand(s,db,ort){
  const d=spiele(s,db,ort),z=ziel
  if(!z||!d||z.zahl>=2||m.gast1651?.nr!==z.f.nr||m.gast1651.n!==z.zahl)return d
  const eintrag=z.f.plan[z.zahl]
  if(ort.pan!==eintrag[2]||Math.abs(m.uhr.zeitFuer(s)-z.f.zeit-eintrag[0])>1e-5){stop();return d}
  if(!z.zahl++)z.wer=ort.wer
  if(z.zahl===2)m.plane(z.s,()=>{
   if(ziel!==z||genutzt||!an()||!m.gastAn1801||m.ctx.currentTime>z.ab||m.raum!=='elise-indoor'||r.raum!==m.raum||
      r.moment!=='rollen'||m.moment!==r.moment||!m.bus.musikfluss||!m.eigen||!m.handAn||!m.rufNah||!m.weg1651||
      m.gruppe||m.schluss||m.traum||m.weg||m.frei||m.vier||m.tippause||m.menupause||m.gast1651||
      r.wartet||r.naechsterRaum||r.letzte||r.texte?.kern?.check||r.texte?.kurs?.an||r.geplant?.schlag<=z.bis||
      z.s<m.klatschtBis||z.s<m.ruftBis||z.s<m.barBis||z.s<m.tanztBis||z.s<m.bittet?.bis)return
   const bank=m.klang.saetze.get('crowd'),clip=bank?.satz.klaenge[16]
   if(!bank?.satz.wirkungen.wuhu?.includes(16)||clip?.name!=='mann_2'||clip.start!==32.941||clip.dauer!==1||
      !(bank.ton?.duration>=clip.start+clip.dauer)||m.lief.has('crowd16')||m.lief.has('mann_2'))return
   genutzt=true;ziel=null
   m.gast1651={nr:z.f.nr,n:0,ruf1801:true}
   try{
    m.gastspiel1801(z.s,-5.5,{pan:.30,tiefe:.13,rate:1,nur:['mann_2'],freunde:true,freiImRaum:true,hoechstens:1,wer:z.wer})
   }finally{m.gast1651=null}
  })
  return d
 }
 return stufe(m,r,w,an,hand,merken)
}

function wahl1905(suche){
  const w=new URLSearchParams(suche).getAll('einlass1905')
  return w.length===0||w.length===1&&w[0]==='1'
}

const bestand2629 = [{"id":"paramo2-magdalena","raeume":["kstreet","rombus"]},{"id":"neunziger","raeume":["rombus"]},{"id":"kerfuffle-gil","raeume":["kstreet","waterbridge","globe","sunrise"]},{"id":"stand-your-ground","raeume":["trezor","rombus","berghall","elise-indoor"]},{"id":"last-warning","raeume":["rombus"]},{"id":"neogafric","raeume":["kstreet","trezor"]},{"id":"hotfixx","raeume":["rombus"]},{"id":"bot-10243","raeume":["barn","kstreet"]},{"id":"kairo","raeume":["housegarden"]},{"id":"morovvat","raeume":["kisskat"]},{"id":"arcturus","raeume":["barn"]},{"id":"ag","raeume":["barn"]},{"id":"nightshift","raeume":["kstreet"]},{"id":"cheese-burger","raeume":["kstreet","berghall","trezor","rombus"]},{"id":"hervor","raeume":["housegarden"]},{"id":"sweet-dreams","raeume":["kisskat"]},{"id":"reborn-b","raeume":["rombus"]},{"id":"obsidian-halted","raeume":["kisskat"]},{"id":"heads-earth","raeume":["kisskat"]},{"id":"nu-jazz","raeume":["housegarden","sunrise"]},{"id":"ryko-patry","raeume":["housegarden","globe"]},{"id":"ich-bin-dur","raeume":["hof"]},{"id":"todo-sigue","raeume":["barn"]},{"id":"world-rev-kurz","raeume":["rombus"]},{"id":"envy","raeume":["waterbridge"]},{"id":"white","raeume":["waterbridge"]},{"id":"blossom","raeume":["waterbridge"]},{"id":"mothership","raeume":["waterbridge"]},{"id":"purgatory","raeume":["berghall"]},{"id":"ai-chous","raeume":["kstreet","rombus","waterbridge","elise-yard","elise-indoor"]},{"id":"angular","raeume":["berghall"]},{"id":"carousel-probe","raeume":["globe","waterbridge"]},{"id":"mode-two","raeume":["berghall"]},{"id":"paramo2-brendon","raeume":["berghall"]},{"id":"overfeeding","raeume":["berghall","globe"]},{"id":"infinite","raeume":["housegarden","globe"]},{"id":"iris","raeume":["housegarden","globe"]},{"id":"estate","raeume":["barn"]},{"id":"continuum-mechanics","raeume":["kstreet"]},{"id":"zweitausend","raeume":["kstreet"]},{"id":"torture-chamber","raeume":["rombus"]},{"id":"quantum","raeume":["rombus"]},{"id":"solitary-enzyme","raeume":["rombus"]},{"id":"warm-flesh","raeume":["rombus","trezor"]},{"id":"convex","raeume":["trezor"]},{"id":"regular","raeume":["elise-indoor"]},{"id":"wishes","raeume":["waterbridge"]},{"id":"qayllakuy","raeume":["barn"]},{"id":"prav","raeume":["kisskat"]},{"id":"up-there","raeume":["kisskat"]},{"id":"see-the-abyss","raeume":["kisskat"]},{"id":"asymmetric","raeume":["rombus","trezor"]},{"id":"gameover","raeume":["kstreet"]},{"id":"dance-by-dawn","raeume":["kstreet"]},{"id":"smallface","raeume":["kstreet","elise-yard"]},{"id":"razor","raeume":["elise-yard","kstreet"]},{"id":"bare-en-maind","raeume":["elise-indoor","elise-yard"]},{"id":"borokol","raeume":["globe"]},{"id":"footwork","raeume":["sunrise"]},{"id":"happy-people","raeume":["sunrise"]}]
function grenze2629(katalog,zeilen){
 const s=katalog?.stuecke, extra=katalog?.eigene2616??[]
 if(!Array.isArray(s)||!Array.isArray(extra)||!Array.isArray(zeilen)||!zeilen.length||
    s.length!==zeilen.length+extra.length)return false
 const ids=new Set(),raeume=new Set()
 for(const [i,t] of s.entries()){
  if(typeof t?.id!=='string'||!t.id||ids.has(t.id)||!Array.isArray(t.raeume)||!t.raeume.length||
     !t.dateien||!Object.keys(t.dateien).length)return false
  ids.add(t.id)
  if(i<zeilen.length){
   const z=zeilen[i]
   if(t.id!==z?.id||t.id.startsWith('eigen-')||
      t.raeume.length!==z.raeume?.length||t.raeume.some((r,j)=>r!==z.raeume[j]))return false
   if(t.id==='mode-two'){
    if(Object.keys(t.dateien).length!==3||!['schlagzeug','bass','rest'].every(p=>t.dateien[p]==='stuecke/mode-two_t1300/'+p+'.webm'))return false
    continue
   }
   for(const r of t.raeume)if(r!=='hof')raeume.add(r)
  }else if(t.id!==extra[i-zeilen.length]||!/^eigen-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t.id)||
    t.id.length>64||new Set(t.raeume).size!==t.raeume.length||!t.raeume.every(r=>raeume.has(r))||
    !(t.bpm>=120&&t.bpm<=170)||!Number.isInteger(t.takte)||t.takte<32||
    !Number.isInteger(t.groove)||t.groove<0||t.groove+16>t.takte||
    !Number.isInteger(t.hoehepunkt)||t.hoehepunkt<8||t.hoehepunkt+8>t.takte||
    !Array.isArray(t.mix1)||!Number.isInteger(t.mix1[0])||!(t.mix1[0]>0&&t.mix1[0]<=43200000)||
    !(t.mix1[1]>0&&t.mix1[1]<=1.6)||!Number.isFinite(t.erster)||t.erster<0||
    Math.round(48000*(t.erster+t.takte*240/t.bpm))>t.mix1[0]||
    typeof t.titel!=='string'||!t.titel||typeof t.kuenstler!=='string'||!t.kuenstler||
    t.schluss||t.folgt||!['schlagzeug','bass','rest'].every(p=>t.pegelJeTakt?.[p]?.length===t.takte))return false
 }
 return s.every(t=>!t.folgt||(t.folgt!==t.id&&t.folgt!=='mode-two'&&ids.has(t.folgt)))
}
function katalog2616(k){return grenze2629(k,bestand2629)}
