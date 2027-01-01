/** Eine Tonuhr vor und hinter der Tür. Bis das Deck fertig ist, laufen
 * die acht tiefen Takte dieser Platte über den Halleneingang des Pults.
 * Im Koffer zählt erst die wirkliche Übernahme. */
import { Uhr } from '../kern/uhr.js'
import { Mischer, biquad } from '../musik/mischer.js'
import { Tuerbass } from '../musik/tuerbass.js'
import { Koffer } from '../musik/koffer.js'
import { lesedienst } from '../ladestrom.js'
import { luft } from '../musik/bass.js'
import { FoyerTon } from './foyerton.js'

const barnset = ziel => ziel.raum === 'barn' && !ziel.geschichte?.bseite &&
  (ziel.art === 'auftritt' || ziel.art === 'karriere')

export function herausnehmen(katalog, ziel, { einstellungen = {}, wieder } = {}) {
  const k = Koffer.ausStand({ katalog, einstellungen, wieder, barnset: barnset(ziel) })
  if (!wieder && !ziel.fortsetzen && (ziel.art === 'auftritt' || ziel.art === 'ort') &&
      ziel.startplatte && !ziel.geschichte?.bseite) {
    const s = k.start2587(ziel.raum, ziel)
    if (s) return s
  }
  const id = wieder?.ton?.id ?? (wieder?.wahl?.raum === ziel.raum ? wieder.wahl.id : null)
  return k.nachId.get(id) ?? k.waehle(ziel.raum)
}
const zettel = (s, raum) => ({ raum, laut: 1, platte: {
  id: s.id, bpm: s.bpm, tempo: s.spieltempo ?? s.bpm,
  groove: s.groove ?? s.einstieg ?? 0, erster: s.erster
} })
const anteilig = (x, sonst = 0) => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : sonst
/** Dieselben Abschnitte zu höchstens 1920 KiB wie beim Raumwechsel.
 * Diese eine Antwort genügt später auch dem Spiel. */
function leseKatalog(a) { return leseRoh175(a).then(oeffne175) }
async function leseRoh175(a) {
  const url = '/musik/katalog.json'
  const anfang = await a.hole(url, { signal: AbortSignal.timeout(3500), headers: { Range: 'bytes=0-1966079' } })
  if (!anfang.ok) return null
  if (anfang.status !== 206) return anfang.json()
  return (await lesedienst()({ id: 1, art: 'json', url, anfang })).wert
}
const vorhoerdaten = (function vorrat() {
  let liste
  const dateien = new Map()
  function katalog(a) {
    return liste ??= leseKatalog(a).catch(() => null).then(k => {
      if (!k) liste = null
      return k
    })
  }
  function probe(a, pfad) {
    const alt = dateien.get(pfad)
    if (alt) return alt
    // Bei Esc bleibt ein angefangener kleiner Abruf für die Rückkehr
    // nutzbar. Die Wiedergabefreigabe gilt nur für den aktuellen Aufruf.
    const job = Promise.resolve().then(async () => {
      const r = await a.hole('/' + pfad, { signal: AbortSignal.timeout(1800) })
      if (!r.ok || r.status === 204) return null
      const b = await r.arrayBuffer()
      return b.byteLength >= 552 && b.byteLength <= 200552 ? b : null
    }).catch(() => null).then(b => {
      if (!b && dateien.get(pfad) === job) dateien.delete(pfad)
      return b
    })
    dateien.set(pfad, job)
    return job
  }
  return { katalog, probe, verwerfe: pfad => dateien.delete(pfad) }
})()
// Zusätzliche Einstiege je Raum. Jede Kennung durchläuft die reguläre Kofferprüfung.

const farben2587 = {
  "barn": [
    "arcturus"
  ],
  "elise-indoor": [
    "ai-chous",
    "stand-your-ground"
  ],
  "elise-yard": [
    "smallface",
    "bare-en-maind"
  ],
  "waterbridge": [
    "white",
    "blossom",
    "wishes",
    "kerfuffle-gil",
    "ai-chous"
  ],
  "globe": [
    "infinite",
    "iris",
    "kerfuffle-gil"
  ],
  "trezor": [
    "neogafric",
    "asymmetric",
    "cheese-burger"
  ],
  "rombus": [
    "quantum",
    "torture-chamber",
    "solitary-enzyme",
    "reborn-b",
    "world-rev-kurz",
    "neunziger",
    "last-warning",
    "stand-your-ground",
    "cheese-burger",
    "ai-chous"
  ],
  "housegarden": [
    "nu-jazz",
    "infinite",
    "iris",
    "ryko-patry"
  ],
  "kstreet": [
    "nightshift",
    "zweitausend",
    "gameover",
    "dance-by-dawn",
    "cheese-burger",
    "kerfuffle-gil",
    "razor",
    "ai-chous",
    "paramo2-magdalena",
    "bot-10243"
  ],
  "kisskat": [
    "see-the-abyss",
    "morovvat",
    "sweet-dreams",
    "obsidian-halted",
    "up-there"
  ],
  "berghall": [
    "cheese-burger",
    "stand-your-ground"
  ],
  "sunrise": [
    "nu-jazz",
    "kerfuffle-gil"
  ]
}

const extra2587 = [
  {
    "id": "neunziger",
    "takt": 72,
    "de": "Federnder Beat, kurze Akkorde",
    "en": "Bouncy beat, short chords"
  },
  {
    "id": "kerfuffle-gil",
    "takt": 64,
    "de": "Hohle Doppelschläge",
    "en": "Hollow double taps"
  },
  {
    "id": "last-warning",
    "takt": 40,
    "de": "Rollender Bass, metallische Hats",
    "en": "Rolling bass, metallic hats"
  },
  {
    "id": "bot-10243",
    "takt": 152,
    "de": "Kick wie ein Herzschlag",
    "en": "A kick like a heartbeat"
  },
  {
    "id": "morovvat",
    "takt": 136,
    "de": "Klicks über rollenden Trommeln",
    "en": "Clicks over rolling drums"
  },
  {
    "id": "nightshift",
    "takt": 120,
    "de": "Tiefbass, geisterhafte Akkorde",
    "en": "Deep bass, ghostly chords"
  },
  {
    "id": "cheese-burger",
    "takt": 8,
    "de": "Tiefes Grollen, versetzte Schläge",
    "en": "Low rumble, offbeat hits"
  },
  {
    "id": "sweet-dreams",
    "takt": 56,
    "de": "Gehauchte Stimmen und Klicks",
    "en": "Breathy vocals and clicks"
  },
  {
    "id": "reborn-b",
    "takt": 168,
    "de": "Galoppierende Trommeln",
    "en": "Galloping drums"
  },
  {
    "id": "obsidian-halted",
    "takt": 104,
    "de": "Tiefer Bass, flüsternde Hats",
    "en": "Deep bass, whispering hats"
  },
  {
    "id": "nu-jazz",
    "takt": 88,
    "de": "Warme Tasten, rollender Rhythmus",
    "en": "Warm keys, rolling percussion"
  },
  {
    "id": "world-rev-kurz",
    "takt": 16,
    "de": "Harte Kick, schnappendes Metall",
    "en": "Heavy kick, metallic snaps"
  },
  {
    "id": "white",
    "takt": 160,
    "de": "Rauchige Akkorde, helle Hats",
    "en": "Smoky chords, shimmering hats"
  },
  {
    "id": "blossom",
    "takt": 128,
    "de": "Runder Puls, fließende Arpeggien",
    "en": "Round pulse, flowing arpeggios"
  },
  {
    "id": "infinite",
    "takt": 128,
    "de": "Verspielter Bass, warme Akkorde",
    "en": "Playful bass, warm chords"
  },
  {
    "id": "iris",
    "takt": 128,
    "de": "Rollender Bass, ferne Stimmen",
    "en": "Rolling bass, distant voices"
  },
  {
    "id": "zweitausend",
    "takt": 96,
    "de": "Hohle Trommeln, unheimliche Echos",
    "en": "Hollow drums, eerie echoes"
  },
  {
    "id": "torture-chamber",
    "takt": 144,
    "de": "Stampfender Beat, Metallechos",
    "en": "Pounding beat, metallic echoes"
  },
  {
    "id": "quantum",
    "takt": 64,
    "de": "Rollender Bass, weite Echos",
    "en": "Rolling bass, spacious echoes"
  },
  {
    "id": "solitary-enzyme",
    "takt": 96,
    "de": "Schwere Kick, hohles Rasseln",
    "en": "Heavy kick, hollow rattles"
  },
  {
    "id": "wishes",
    "takt": 96,
    "de": "Runde Kick, wehmütige Flächen",
    "en": "Round kick, wistful pads"
  },
  {
    "id": "up-there",
    "takt": 232,
    "de": "Bass treibt, Akkorde schimmern",
    "en": "Driving bass, shimmering chords"
  },
  {
    "id": "see-the-abyss",
    "takt": 264,
    "de": "Dunkler, pulsierender Bass",
    "en": "Dark, pulsing bass"
  },
  {
    "id": "gameover",
    "takt": 72,
    "de": "Hohle Trommeln, rollender Bass",
    "en": "Hollow drums, rolling bass"
  },
  {
    "id": "dance-by-dawn",
    "takt": 136,
    "de": "Tiefe Toms, Klopfen auf Holz",
    "en": "Deep toms, woody knocks"
  },
  {
    "id": "arcturus",
    "takt": 8,
    "de": "Gleichmäßiger Puls bei 124 BPM",
    "en": "Steady pulse at 124 BPM"
  }
]

function anspielbar2587(s,t) {
 const [n,f]=Array.isArray(s?.mix1)?s.mix1:[]
 if(!s?.titel||!s.kuenstler||!Number.isFinite(s.erster)||!(s.bpm>=50&&s.bpm<=240)
   ||!Number.isInteger(t)||t<0||!(t+4<=s.takte)||!Number.isInteger(n)||!(n>0&&n<=43200000)
   ||!Number.isFinite(f)||!(f>0&&f<=1.6))return false
 const ab=Math.round(48000*(s.erster+t*240/s.bpm))
 return ab>=0 && ab+Math.round(48000*960/s.bpm)<=n
}

function seiten2615(seiten,start,alt,wahl) {
 const [a,b]=seiten
 if(seiten.length<3||start.length<2||!Array.isArray(alt)||alt.length!==2||!alt.includes(start.at(-1)))
   return wahl(a,b)
 const rechts=alt[1]===start.at(-1)
 const bAelter=start.lastIndexOf(b)<start.lastIndexOf(a)
 return rechts===bAelter?wahl(a,b):wahl(b,a)
}

function paar2587(k,basis,alle,stand,ziel){
 const pool={}
 const p=grund2882(k,basis,alle,stand,ziel,pool),r=ziel.raum
 if(!p||p.raum!==r||!['ort','auftritt'].includes(ziel.art)||r==='barn'||r==='kisskat'||
    !stand?.plattenfolge||!pool.seiten||p.blatt2616)return p
 const start=ort=>k.anfaenge[ort]?.at(-1)
 let nr=0,id=null
 for(const [titel,n] of Object.entries(stand.plattenfolge)){
  if(!Number.isSafeInteger(n)||n<0)return p
  if(n>nr){nr=n;id=titel}
  else if(n===nr)id=null
 }
 if(!id||id!==p.a.id&&id!==p.b.id)return p
 let von=stand.plattenraum
 if(von==null&&stand.nr===nr){
  // Im Gastmodus gibt es nur die Startfolge dieser Sitzung. Mehrdeutige
  // letzte Orte liefern keine belastbare Entscheidung.
  const orte=Object.keys(k.anfaenge).filter(x=>start(x)===id)
  if(orte.length===1)von=orte[0]
 }
 if(!von||von===r||!k.nachId.get(id)?.raeume.includes(von))return p
 if(k.stuecke.some(t=>t.id.startsWith('eigen-')&&(t.raeume.includes(von)||t.raeume.includes(r))))return p
 const hier=start(r),links=p.a.id===id,bleibt=links?p.b:p.a
 const vorher=stand.plattenpaar2587?.[r]
 const gezeigt=t=>Number(Array.isArray(vorher)&&vorher.includes(t))
 const alter=t=>k.gespielt[t]??-1
 const frei=pool.seiten.filter(t=>t!==id&&t!==bleibt.id)
 frei.sort((a,b)=>Number(a===hier)-Number(b===hier)||gezeigt(a)-gezeigt(b)||alter(a)-alter(b))
 for(const t of frei){
  const karte=pool.zeilen.get(t)
  if(!karte?.de||!karte.en||!anspielbar2587(k.nachId.get(t),karte.takt))continue
  const wahl=links?{...p,a:karte}:{...p,b:karte}
  if(![karte,bleibt].every(x=>k.start2587(r,{startplatte:x.id,startpaar:wahl})))continue
  // Ist nur noch die letzte lokale Platte frei, bleibt sie auf der
  // anderen Seite als bei der letzten bestätigten Wahl in diesem Raum.
  if(Array.isArray(vorher)&&vorher.length===2&&vorher[0]!==vorher[1]&&
     ((vorher[0]===hier&&wahl.a.id===hier)||(vorher[1]===hier&&wahl.b.id===hier)))
    return {...wahl,a:wahl.b,b:wahl.a}
  return wahl
 }
 // Gibt es nur zwei erlaubte Karten, beide behalten. Die örtliche Rotation
 // hat Vorrang. Beim ersten Besuch dieselbe Taste auf die andere Platte legen.
 if(hier||start(von)!==id)return p
 const alt=stand.plattenpaar2587?.[von]
 if(!Array.isArray(alt)||alt.length!==2||alt[0]===alt[1]||
    !alt.every(t=>k.nachId.get(t)?.raeume.includes(von)))return p
 return alt[Number(!links)]===id?{...p,a:p.b,b:p.a}:p
}

function gastpaar3139(k,basis,ziel,stand,seiten,wahl){
  if(ziel.art!=='ort'||ziel.geschichte||ziel.plus||typeof ziel.gruppe3139!=='function'||
     !stand||stand.plattenraum!=null||stand.nr>0||seiten.length<3||
     ['gespielt','plattenfolge','plattenanfaenge','plattenpaar2587','plattenrunde2615']
       .some(key=>Object.keys(stand[key]??{}).length))return basis
  const nr=ziel.gruppe3139()
  if(!Number.isInteger(nr)||nr<1||nr>11)return basis
  const r=basis.raum,n=seiten.length,i=nr%n
  if(!i)return basis
  let a,b
  if(r==='kisskat'){
    const platz=id=>k.nachId.get(id)?.platz?.kisskat
    if(!seiten.every(id=>platz(id)>0)||new Set(seiten.map(platz)).size!==n)return basis
    const ring=seiten.slice().sort((x,y)=>platz(x)-platz(y))
    const weiter=id=>ring[(ring.indexOf(id)+i)%n]
    a=weiter(basis.a.id)
    b=weiter(basis.b.id)
  }else if(n===4&&(r==='elise-indoor'||r==='berghall')){
    const j=[0,2,1,3][i]
    a=seiten[j]
    b=seiten[j^1]
  }else{
    a=seiten[i]
    b=seiten[(i+1)%n]
  }
  const paar=wahl(a,b)
  return [a,b].every(startplatte=>k.start2587(r,{startplatte,startpaar:paar}))?paar:basis
}

function grund2882(k,basis,alle,stand,ziel,pool) {
 const r=basis.raum
 if(ziel.fortsetzen||ziel.geschichte?.bseite||ziel.geschichte?.ueben||ziel.geschichte?.warm
   ||ziel.raum!==r||k.raum!=null||k.vorn||!Object.hasOwn(farben2587,r))return null
 const original=[basis.a.id,basis.b.id]
 const zeilen=new Map([...alle.flatMap(p=>[p.a,p.b]),...extra2587].map(x=>[x.id,x]))
 const start=k.anfaenge[r]??[], zuletzt=start.at(-1), alt=stand?.plattenpaar2587?.[r]
 const seiten=[...new Set([...original,...farben2587[r]])].filter(id=>{
   const seite=zeilen.get(id), s=k.nachId.get(id)
   if(!seite?.de||!seite.en||!anspielbar2587(s,seite.takt)||s.spaeter?.includes(r))return false
   const b=id===basis.a.id?basis.b:basis.a
   return !!k.start2587(r,{startplatte:id,startpaar:{raum:r,a:seite,b}})
 })
 if(seiten.length<2)return null
 const voll=original.every(id=>seiten.includes(id))
 const erster=!zuletzt || r==='barn' && ziel.art==='auftritt' && !ziel.plus &&
   !ziel.geschichte?.zweiterBarn && ziel.erster2587
 const wahl=(a,b)=>({...basis,a:zeilen.get(a),b:zeilen.get(b)})
 pool.seiten=seiten.slice()
 pool.zeilen=zeilen
 if(voll && erster)return gastpaar3139(k,basis,ziel,stand,seiten,wahl)

 // Die zweite Wiese behält den noch nicht gewählten Einstieg neben Arcturus.
 // Dieselbe Frage bleibt bei älteren oder unvollständigen Ständen spielbar.
 if(r==='barn'&&ziel.art==='auftritt'&&ziel.geschichte?.zweiterBarn&&!ziel.plus&&voll
   &&original.includes(zuletzt)&&seiten.includes('arcturus'))
   return wahl(original.find(id=>id!==zuletzt),'arcturus')

 // Bestehende Spielstände kennen die beiden Seiten noch nicht.
 // Falls der letzte Einstieg zur Originalkarte gehörte, ist sie der Vergleich.
 const davor=Array.isArray(alt)&&alt.length===2&&new Set(alt).size===2&&alt.includes(zuletzt)
   &&alt.every(id=>seiten.includes(id))?alt:original.includes(zuletzt)?original:[zuletzt]
 const war=id=>Number(davor.includes(id)), folge=id=>k.gespielt[id]??-1
 const jung=id=>Number(id===zuletzt), anfang=id=>start.lastIndexOf(id)
 if(r==='kisskat') {
   const platz=id=>k.nachId.get(id)?.platz?.kisskat??0
   const ring=seiten.filter(id=>platz(id)>0).sort((a,b)=>platz(a)-platz(b))
   if(ring.length<2)return null
   const i=ring.findIndex(id=>platz(id)>platz(zuletzt))
   const kreis=i>0?[...ring.slice(i),...ring.slice(0,i)]:ring
   // Im bestehenden Kreis vorwärts, die eben gezeigten Seiten erst am Ende.
   const frei=kreis.filter(id=>!war(id))
   const aus=frei.length>=2?frei:kreis
   const sprung=kreis.length>3&&kreis.length%2===0&&aus.includes(kreis[2])&&kreis[2]!==aus[0]
   return wahl(aus[0],sprung?kreis[2]:aus[1])
 }
 // Zwei andere Seiten, wenn vier zulässig sind. Innerhalb einer Gruppe
 // zuerst die noch nicht gehörten, dann die am längsten zurückliegenden.
 seiten.sort((a,b)=>jung(a)-jung(b)||war(a)-war(b)||folge(a)-folge(b)||anfang(a)-anfang(b))
 const vier2615 = (function waehleVier(stand,raum,seiten,start,alt,wahl) {
  if (!(raum === 'barn' && seiten.length === 3) && !(seiten.length === 4 && (raum === 'elise-indoor' || raum === 'berghall'))) return null
  const letzte = start.at(-1), runde = stand?.plattenrunde2615?.[raum]
  if (!Array.isArray(alt) || alt.length !== 2 || !alt.includes(letzte) ||
      !alt.every(id => seiten.includes(id)) || alt[0] === alt[1] ||
      !Array.isArray(runde?.starts) || !runde.starts.includes(letzte) ||
      runde.starts.length > 4 || new Set(runde.starts).size !== runde.starts.length ||
      !runde.starts.every(id => seiten.includes(id)) || !Array.isArray(runde.tasten) ||
      runde.tasten.length < 2 || runde.tasten.length > 4 || !runde.tasten.every(t => t === 0 || t === 1)) return null
  // Bei A oder AB bleibt die Hand derselben Paarhälfte bestehen.
  // Bei ABBA wechselt sie alle zwei Entscheidungen. Nur die Anordnung
  // der angebotenen Seiten folgt diesem Muster.
  const davor = runde.tasten.at(-2), frueher = runde.tasten.at(-4)
  const hand = frueher != null && davor !== frueher ? 1 - davor : davor
  const nachHand = (frisch, andere) => hand === 0 ? wahl(frisch,andere) : wahl(andere,frisch)
  if (raum === 'barn') {
    // Der zweite Kampagnenabend wurde bereits vor diesem Abschnitt gewählt.
    const [a,b] = seiten.filter(id => id !== letzte)
    return start.at(-2) === a ? nachHand(b,a) : nachHand(a,b)
  }
  const frei = seiten.filter(id => !alt.includes(id))
  const alter = id => start.lastIndexOf(id)
  if (runde.starts.length === 4) {
    // Der einzige Überhang ist die tatsächlich ungewählte Seite. Die Ergänzung
    // ist der ältere der zwei übrigen Starts, damit X-Y-X vermieden wird.
    const erneut = alt.find(id => id !== letzte)
    const partner = frei.slice().sort((a,b) => alter(a)-alter(b))[0]
    return nachHand(erneut,partner)
  }
  // Innerhalb jeder Gruppe bilden die beiden nicht gezeigten Seiten das Paar.
  const bekannt = id => Number(runde.starts.includes(id))
  frei.sort((a,b) => bekannt(a)-bekannt(b) || alter(a)-alter(b))
  return nachHand(frei[0],frei[1])
})(stand,r,seiten,start,alt,wahl)
 if (vier2615) return vier2615
 return seiten2615(seiten,start,alt,wahl)
}

// Nur bei ausdrücklich flüchtigem Spiel, getrennt nach Gast und Dokument.
const kurz2615 = new Map()
function auswahl2616(katalog,ziel,basis,koffer){
 if(!basis||!['auftritt','ort'].includes(ziel?.art)||ziel.raum!==basis.raum||ziel.fortsetzen||
    ziel.geschichte?.bseite||ziel.geschichte?.ueben||ziel.geschichte?.warm)return basis
 const raum=basis.raum, bereit=new Set([basis.a.id,basis.b.id])
 const neu=[]
 for(const id of katalog.eigene2616??[]){
  const t=koffer.nachId.get(id)
  if(!t?.raeume?.includes(raum)||bereit.has(id))continue
  const a={id,takt:t.groove,de:'Eigene Platte',en:'Your record'}
  if(!koffer.start2587(raum,{startplatte:id,startpaar:{raum,a,b:basis.a}}))continue
  bereit.add(id)
  neu.push(a)
 }
 if(!neu.length)return basis
 const seiten=[basis]
 for(let i=0;i<neu.length;i+=2){
  const paar={...basis,a:neu[i],b:neu[i+1]??basis.a}
  if(![paar.a,paar.b].every(t=>koffer.start2587(raum,{startplatte:t.id,startpaar:paar})))
   throw Error('Ungültige Plattenwahl')
  seiten.push(paar)
 }
 return {...basis,blatt2616:{seiten,nr:0,aktiv:basis}}
}
export class Vorhoeren {
  seiten2616(katalog,ziel,basis) {
    if (!katalog?.eigene2616?.length) return basis
    const k=Koffer.ausStand({katalog,einstellungen:{},barnset:barnset(ziel)})
    return auswahl2616(katalog,ziel,basis,k)
  }
  sitzung2615() {
    if (this.auskunft?.ohneStand !== true) return null
    const gast = this.auskunft.wer?.id ?? null
    if (!kurz2615.has(gast)) kurz2615.set(gast, {
      plattenanfaenge: {}, plattenpaar2587: {}, plattenfolge: {}, nr: 0
    })
    return kurz2615.get(gast)
  }
  angebot2587(katalog, ziel, basis, alle, stand) {
    stand = this.sitzung2615() ?? stand
    const k = Koffer.ausStand({ katalog, einstellungen: stand ?? {}, barnset: barnset(ziel) })
    return paar2587(k, basis, alle, stand, ziel)
  }
  constructor(auskunft, ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 })) {
    this.ctx = ctx
    this.auskunft = auskunft
    this.uhr = new Uhr({ jetzt: () => ctx.currentTime })
    const mischer = this.mischer = new Mischer(ctx, this.uhr)
    const laut = this.laut = ctx.createGain()
    laut.gain.value = 0
    this.bass = biquad(ctx, 'lowshelf', 110)
    this.platz = biquad(ctx, 'lowpass', 210)
    this.foyer = new FoyerTon(ctx, mischer.halle)
    laut.connect(this.bass).connect(this.platz).connect(this.foyer.tuer)
    mischer.summe.connect(ctx.destination)
    this.nr = 0
  }
  get katalog() {
    if (!this.auskunft) return null
    return vorhoerdaten.katalog(this.auskunft)
  }
  wecke() {
    if (this.foyer.vorbei) return
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    this.foyer.wecke()
  }
  stelle(v) {
    if (this.foyer.abgegeben || this.foyer.vorbei || this.ctx.state === 'closed') return
    const l = anteilig(v.laut), koerper = anteilig(v.koerper, .3)
    const anteil = v.anlage === 'nah' ? 0 : v.anlage === 'weit' ? 1 : anteilig(v.raum, 1) * .55
    const stand = [this.raum, koerper, anteil, l].join('/')
    if (stand === this.zuletzt) return
    this.zuletzt = stand
    const t = this.ctx.currentTime
    const wert = l ** 1.7 * luft(koerper, l, this.raum) * .68
    this.foyer.laut(wert)
    this.laut.gain.setTargetAtTime(wert, t, .055)
    this.bass.gain.setTargetAtTime((koerper - .3) * 9, t, .07)
    this.menueHz = 255 - anteil * 134
    this.platz.frequency.setTargetAtTime(this.buchHz || this.menueHz, t, .09)
  }
  buchklang(nr, index) {
    // Die vorhandenen acht Takte der gewählten Platte bleiben durchgehend
    // auf derselben Uhr. Beide Filterstufen müssen die Mitten durchlassen.
    const hz = nr === 0 && this.foyer.zweite ? [820, 650, 1480][index]
      : nr === 0 ? [640, 870, 1170, 910, 760, 1740, 1050][index]
        : nr > 0 && nr < 12 && nr !== 5 ? 790 : 0
    if ((!hz && !this.buchHz) || this.foyer.abgegeben || this.foyer.vorbei || this.ctx.state === 'closed') return
    this.buchHz = hz || 0
    this.platz.frequency.setTargetAtTime(this.buchHz || this.menueHz || 210, this.ctx.currentTime, .14)
    if (this.tuer?.laeuft && !this.tuer.vorbei)
      for (const f of this.tuer.tiefpass) f.folge(this.buchHz || 155, .14)
  }
  griff(n) {
    if (!this.tuer?.laeuft || this.tuer.vorbei) return
    for (const f of this.tuer.tiefpass) f.folge(n ? 155 + 70 * n : 155, .07)
  }
  menue(ziel, v) {
    if (this.foyer.abgegeben || this.foyer.vorbei || this.ctx.state === 'closed') return
    if (this.kennung || this.tuer) {
      this.nr++
      this.abbruch?.abort()
      this.tuer?.zu(.08)
      this.kennung = this.klingt = this.tuer = this.bereit = this.abbruch = null
      this.wartet = false
    }
    this.gast = this.auskunft.wer?.id
    this.raum = ziel.raum
    this.stelle(v)
    if (this.raum === 'barn' && v.laut > 0) this.foyer.vorbereiten()
    this.foyer.angekommen(this.raum)
  }
  hoere(ziel, v, sofort = false) {
    if (this.foyer.abgegeben || this.foyer.vorbei || this.ctx.state === 'closed') return
    this.raum = ziel.raum
    this.stelle(v)
    if (this.raum === 'barn' && v.laut > 0) this.foyer.vorbereiten()
    const gast = this.auskunft.wer?.id
    if (this.gast !== gast && this.tuer) {
      // Nach der Personenwahl gehört auch das Vorhören dem neuen Gast.
      this.tuer.zu(.06)
      this.tuer = null
      this.foyer.angekommen(null)
    }
    this.gast = gast
    const kennung = [gast, ziel.raum, ziel.fortsetzen ? ziel.art : barnset(ziel) ? 'barnset' : '',
      ...!ziel.fortsetzen && ziel.startplatte ? [ziel.startplatte] : []].join('/')
    if (this.kennung === kennung && (!sofort || !this.wartet)) return this.bereit
    this.kennung = kennung
    const nr = ++this.nr
    this.abbruch?.abort()
    const halt = this.abbruch = new AbortController()
    const beginne = async () => {
      if (!sofort) {
        this.wartet = true
        await new Promise(f => { const t = setTimeout(f, 380); halt.signal.addEventListener('abort', () => { clearTimeout(t); f() }, { once: true }) })
      }
      if (nr !== this.nr) return
      this.wartet = false
      const [k, d] = await Promise.all([this.katalog, this.auskunft.klang(ziel)])
      if (nr !== this.nr || !k) return
      const s = herausnehmen(k, ziel, d)
      if (!s) return
      if (this.tuer?.passt(s, ziel.raum)) { this.klingt = kennung; return }
      const tuer = new Tuerbass({ ctx: this.ctx, ziel: this.laut, zettel: zettel(s, ziel.raum), fenster: null, plakat: true,
        lies: async p => {
          const b = await vorhoerdaten.probe(this.auskunft, p)
          return nr === this.nr && !halt.signal.aborted ? b : null
        } })
      if (!await tuer.bereit || nr !== this.nr) {
        if (nr === this.nr) vorhoerdaten.verwerfe('musik/tuer/' + s.id + '.pcm')
        tuer.zu()
        return
      }
      this.tuer?.zu(.12)
      this.tuer = tuer
      if (this.buchHz) for (const f of tuer.tiefpass) f.folge(this.buchHz, .14)
      this.klingt = kennung
      this.foyer.angekommen(ziel.raum)
    }
    this.bereit = beginne().catch(() => {}).finally(() => {
      if (nr === this.nr && this.klingt !== kennung) this.kennung = null
    })
    return this.bereit
  }
  /** Ab jetzt sitzt der Begrenzer des Spiels am Ausgang. Die Vorhörquelle
   * bleibt auf dem gleichen Takt, der erste volle Schlag kommt vom Deck. */
  abgeben(summe) {
    if (this.foyer.abgegeben || this.foyer.vorbei) return
    // Kein verspäteter Wechsel nach der Übergabe. Das Deck darf nur die
    // zum ausgewählten Gast und Raum bestätigte Platte übernehmen.
    this.nr++
    this.abbruch?.abort()
    if (this.klingt !== this.kennung && this.tuer) {
      this.tuer.zu(.12)
      this.tuer = null
    }
    this.mischer.summe.disconnect(this.ctx.destination)
    this.foyer.abgeben(summe.master)
  }
  beende() {
    if (this.foyer.vorbei) return
    this.nr++
    this.abbruch?.abort()
    this.tuer?.zu(.1)
    if (!this.foyer.abgegeben) this.mischer.summe.disconnect(this.ctx.destination)
    this.foyer.ende()
    this.platz.disconnect()
    this.bass.disconnect()
    this.laut.disconnect()
    this.tuer = this.auskunft = null
  }
}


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
