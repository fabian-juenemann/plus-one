/** Was am Rechner und an den Kopfhörern hängt und darum für alle gilt. Alles andere in den Einstellungen ist Geschmack oder Gewohnheit und gehört dem Menschen, auch die Lautstärke und die Antwort auf die Stroboskop-Frage. */
export const GERAET = ['versatz', 'funkAb', 'gemeldet', 'klopfen', 'layout', 'bildbreite']

/** @returns {{geraet:object, mensch:object}} */
export function trenne(einstellungen) { const geraet = {}, mensch = {}; for (const [k, v] of Object.entries(einstellungen ?? {})) (GERAET.includes(k) ? geraet : mensch)[k] = v; return { geraet, mensch } }
/** Noch keine Datei für das Gerät: Dann stehen die Werte noch beim ersten Menschen. Ist sie da, gilt nur sie. */
export const fuege = (geraet, mensch) => !geraet ? mensch ?? null : { ...trenne(mensch).mensch, ...trenne(geraet).geraet }
/** Die Adresse einer Standdatei. */
export const standPfad = (name, id = null, nr = null) => 'stand/' + name + (id && (name !== 'geraet' || nr) ? '?spieler=' + id + (nr ? '&fenster=' + nr : '') : '')

import * as speicherKernB166 from './anfang.js'
function standFabrik(kern, trenne) {
  // Direktstart liest die Einstellungen, während das Layout noch geladen wird.
  // Die Prüfregeln sind Live-Bindungen. Erst beim Prüfen des jeweiligen Feldes lesen.
  const KOPF = '@liste'
  const objekt = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  const gleich = n => n.normalize('NFC').toLocaleLowerCase('de')
  const problem = (status, grund) => Object.assign(Error(grund), { status })
  const pruefe = (ok, status = 400) => {
    if (!ok) throw problem(status, status === 409 ? 'Stand inzwischen geändert' : 'Ungültige Standdaten')
  }
  function djName(wort) {
    pruefe(typeof wort === 'string')
    const n = wort.normalize('NFC').trim().replace(/\s+/gu, ' ')
    pruefe([...n].length <= 24 && /^[\p{L}\p{M}\p{N} .'-]+$/u.test(n) &&
      /[\p{L}\p{N}]/u.test(n) && !/(^|[^\p{L}\p{M}])\p{M}/u.test(n))
    return n
  }
  const start = ['einstellungen', 'nacht', 'auftritt', 'marathon', 'ort', 'endlos', 'karriere',
    'nachtbuch', 'nachtbuch-heute', 'lernen', 'lernen-us', 'grundkurs', 'grundkurs-us', 'toncheck']
  const persoenlich = n => /^(?:einstellungen|karriere|lesestellen|toncheck|nacht|auftritt|marathon|ort|endlos|(?:grundkurs|lernen|tempo|takt)(?:-us)?|nachtbuch(?:-(?:heute|neben|(?:auftritt|marathon|ort|endlos|takt)(?:-neben)?))?|(?:(?:auftritt|marathon|ort|endlos|takt)-)?zeitleiste-\d{4}-\d{2}-\d{2}-\d{4})$/.test(n)
  const kopie = /-kopie-\d{4}-\d{2}-\d{2}$/
  function feld(n) {
    pruefe(typeof n === 'string' && n.length <= 60 && persoenlich(n.replace(kopie, '')))
    return n
  }
  const faecher = (id, namen) => namen.map(n => id + '/' + feld(n))
  const apiListe = ({ liste }, aktiv) => ({ aktiv, fenster: false,
    liste: liste.map(({ id, name, zuletzt, namenlos }) => ({ id, name, zuletzt, namenlos: !!namenlos })) })

  // Der allerletzte Auftritt kann die neueste Karriere als einzige Kopie enthalten.
  function beste(k, o) {
    const b = o?.karriere
    return b && (!k || !kern.aelter(b, k) && kern.aelter(k, b)) ? b : k
  }
  function kontrolliere(name, d) {
    const n = name.replace(kopie, '')
    if (n === 'karriere') pruefe(kern.istLaufbahn(d))
    else if (kern.EIGEN.includes(n)) pruefe(kern.gueltig(d, n))
    else if (n === 'lesestellen') pruefe(kern.istLesestand(d))
    else if (n === 'toncheck') pruefe(d?.v === 1 && typeof d.uebersprungen === 'boolean')
    else if (n === 'einstellungen') { pruefe(objekt(d)); return trenne(d).mensch }
    else pruefe(d === null || typeof d === 'object')
    return d
  }
  function eintragen(g, daten, get, put, importieren = false) {
    const namen = new Set(g.faecher)
    for (const [name, wert] of daten) {
      const k = g.id + '/' + feld(name)
      let neu = kontrolliere(name, wert)
      if (!importieren) {
        const alt = get(k)
        if (kopie.test(name)) {
          if (alt != null) { pruefe(JSON.stringify(alt) === JSON.stringify(neu), 409); continue }
        } else if (name === 'lesestellen') {
          neu = kern.trageEin(alt, neu)
          pruefe(neu, 409)
        } else if (name === 'karriere') {
          const vorher = beste(alt, get(g.id + '/auftritt'))
          pruefe(!vorher || !kern.aelter(neu, vorher), 409)
        } else if (kern.EIGEN.includes(name) && alt) {
          pruefe(neu.beginn > alt.beginn || neu.beginn === alt.beginn && neu.folge > alt.folge, 409)
        }
      }
      // Die zuletzt gesicherte Zeile darf selbst beim Ersetzen des Auftritts
      // nicht die einzige aktuelle Karriere mitnehmen.
      if (!importieren && name === 'auftritt') {
        const karte = g.id + '/karriere'
        const aktuell = beste(beste(get(karte), get(k)), neu)
        if (aktuell && aktuell !== get(karte)) {
          put(karte, aktuell)
          namen.add('karriere')
        }
      }
      put(k, neu)
      namen.add(name)
    }
    g.faecher = [...namen]
  }

  // Kein Erfolg vor oncomplete. Prüfung und Schreibvorgang teilen eine Transaktion.
  // Gelesen werden nur das kleine Verzeichnis und die betroffenen Fächer.
  async function indexedAblage(name, idb = globalThis.indexedDB) {
    const db = await new Promise((ok, nein) => {
      const an = idb.open(name, 1)
      an.onupgradeneeded = () => an.result.createObjectStore('stand')
      an.onsuccess = () => ok(an.result)
      an.onerror = () => nein(an.error)
      an.onblocked = () => nein(problem(503, 'Datenbank belegt'))
    })
    db.onversionchange = () => db.close()
    return (namen, arbeit, signal) => new Promise((ok, nein) => {
      const tx = db.transaction('stand', 'readwrite')
      const s = tx.objectStore('stand'), werte = new Map()
      const keys = [...new Set([KOPF, ...namen])]
      let wert, fehler
      const ab = () => { try { tx.abort() } catch {} }
      const fertig = () => signal?.removeEventListener('abort', ab)
      tx.onabort = () => { fertig(); nein(fehler ?? tx.error ?? problem(503, 'Abbruch')) }
      tx.oncomplete = () => { fertig(); ok(wert) }
      if (signal?.aborted) return ab()
      signal?.addEventListener('abort', ab, { once: true })
      for (const key of keys) {
        const q = s.get(key)
        q.onsuccess = () => {
          werte.set(key, q.result)
          if (werte.size !== keys.length) return
          try {
            wert = arbeit(k => werte.get(k), (k, v) => { werte.set(k, v); s.put(v, k) })
          } catch (e) { fehler = e; ab() }
        }
      }
    })
  }

  function gast(name, namenlos = false) {
    return { id: 'dj-' + crypto.randomUUID(), name, namenlos, zuletzt: Date.now(), nr: 0, faecher: [] }
  }
  const benenne = (g, n) => { g.name = n; g.namenlos = false }
  const storage = () => { try { return globalThis.localStorage } catch { return null } }
  const antworte = (obj, status = 200) => Response.json(obj ?? null, { status })

  async function browserStand({ melde = () => {}, bereich = 'plus-one.voll.b166.v1',
    ablage, puffer = storage(), holeDatei = (u, o) => fetch(u, o) } = {}) {
    const tx = ablage ?? await indexedAblage(bereich)
    const fenster = crypto.randomUUID(), praefix = bereich + ':ende:'
    let aktiv, nr, ende = Promise.resolve()
    const laut = e => { try { melde(e) } catch {} }
    function reihe(f) {
      const p = ende.then(f)
      ende = p.then(() => {}, e => {
        if (!e?.status || e.status >= 500) laut(e)
      })
      return p
    }
    function person(l, id) {
      pruefe(l?.v === 1 && Array.isArray(l.liste), 503)
      const g = l.liste.find(x => x.id === id)
      pruefe(g && Array.isArray(g.faecher) && Number.isSafeInteger(g.nr), 409)
      return g
    }
    function eigen(l, id) {
      pruefe(aktiv === id, 409)
      const g = person(l, id)
      pruefe(g.nr === nr, 409)
      return g
    }
    function aendere(l, g, put) {
      g.nr++
      g.fenster = fenster
      put(KOPF, l)
    }
    function binde(g) { aktiv = g.id; nr = g.nr }
    function schreiben(id, daten, signal, rest) {
      const keys = faecher(id, ['auftritt', 'karriere', ...daten.map(([n]) => n)])
      return tx(keys, (get, put) => {
        const l = get(KOPF), g = rest ? person(l, id) : eigen(l, id)
        if (rest) {
          if (g.quittung === rest.quittung) return g
          // Ein früherer Auftrag dieses Fensters kann nach pagehide noch ankommen.
          pruefe(g.nr === rest.nr || g.nr > rest.nr && g.fenster === rest.fenster, 409)
          g.quittung = rest.quittung
        }
        eintragen(g, daten, get, put)
        aendere(l, g, put)
        return g
      }, signal).then(g => { if (aktiv === id && !rest) nr = g.nr })
    }
    // Kleine letzte Kopie vor dem Schließen. Niemals bei einem fremden Profil
    // oder über eine neuere Fassung aus einem zweiten Fenster wieder einspielen.
    function abschluss(id, dateien) {
      if (!id || id !== aktiv || !dateien.length) return false
      const quittung = crypto.randomUUID(), key = praefix + quittung
      const daten = dateien.map(([n, t]) => [feld(n), JSON.parse(t)])
      const rest = { id, nr, fenster, quittung, daten }
      let sicher = false
      try { puffer?.setItem(key, JSON.stringify(rest)); sicher = !!puffer } catch (e) { laut(e) }
      reihe(async () => {
        const g = await schreiben(id, daten, undefined, rest)
        if (id === aktiv) nr = g.nr
        if (sicher) puffer.removeItem(key)
      }).catch(laut)
      return sicher
    }

    await tx([], (get, put) => {
      if (get(KOPF) !== undefined) return
      const g = gast('Resident', true)
      put(KOPF, { v: 1, aktiv: g.id, liste: [g] })
    })
    if (puffer) {
      try {
        const keys = Array.from({ length: puffer.length }, (_, i) => puffer.key(i)).filter(k => k?.startsWith(praefix))
        for (const key of keys) {
          try {
            const rest = JSON.parse(puffer.getItem(key))
            if (!rest) continue
            pruefe(key === praefix + rest.quittung && typeof rest.fenster === 'string' &&
              Number.isSafeInteger(rest.nr) && Array.isArray(rest.daten))
            await schreiben(rest.id, rest.daten, undefined, rest)
            puffer.removeItem(key)
          } catch (e) { laut(e) }
        }
      } catch (e) { laut(e) }
    }
    binde(await tx([], get => person(get(KOPF), get(KOPF)?.aktiv)))

    async function waehle(d, neu, signal) {
      const { l, g } = await tx([], (get, put) => {
        const l = get(KOPF)
        let g = person(l, aktiv)
        if (d !== undefined) {
          pruefe(objekt(d))
          const name = d.name == null ? null : djName(d.name)
          const vorhanden = name && l.liste.find(p => gleich(p.name) === gleich(name))
          if (d.id) {
            g = person(l, d.id)
            if (name) { pruefe((!vorhanden || vorhanden.id === g.id) && g.namenlos, 409); benenne(g, name) }
          } else {
            pruefe(name)
            if (vorhanden) { pruefe(!neu, 409); g = vorhanden }
            else { pruefe(l.liste.length < 200, 507); g = gast(name); l.liste.push(g) }
          }
          g.zuletzt = Date.now()
          l.aktiv = g.id
          put(KOPF, l)
        }
        return { l, g }
      }, signal)
      if (d !== undefined) binde(g)
      return apiListe(l, g.id)
    }
    async function lies(id, n, name, signal) {
      const keys = n === 'anfang' ? start : n === 'karriere' ? ['karriere', 'auftritt'] : [n]
      return tx(['@geraet', ...faecher(id, keys)], get => {
        const l = get(KOPF), g = eigen(l, id)
        if (name) pruefe(gleich(g.name) === gleich(name), 409)
        const roh = k => get(id + '/' + k) ?? null
        const lies = k => k === 'geraet' ? get('@geraet') ?? {} :
          k === 'karriere' ? beste(roh(k), roh('auftritt')) :
          k === 'lesestellen' ? roh(k) ?? { v: 1, stellen: {} } : roh(k)
        if (n !== 'anfang') return lies(n)
        return kern.anfang({ gaeste: apiListe(l, id), mensch: g, lies })
      }, signal)
    }
    function geraet(n, d, signal) {
      const key = '@' + n
      return tx([key], (get, put) => {
        const alt = get(key)
        if (d === undefined) return alt ?? (n === 'menuesprache' ? { v: 1, folge: 0, sprache: null } : {})
        pruefe(objekt(d))
        if (n === 'menuesprache') {
          pruefe(d.v === 1 && Object.keys(d).length === 3 && ['de', 'en'].includes(d.sprache) && Number.isSafeInteger(d.folge))
          pruefe(d.folge > (alt?.folge ?? 0), 409)
          put(key, d)
        } else put(key, { ...alt, ...trenne(d).geraet })
      }, signal)
    }
    async function hole(url, init = {}) {
      const pfad = String(url).replace(/^\/?(?:spiel\/)?(?:belegung\/(?:de|us)\/(?:de|en)\/)?(?:spiel\/)?/, '')
      if (/^(?:profil|da)(?:[?#]|$)/.test(pfad)) return antworte(null, 405)
      if (!/^(?:stand\/|(?:menuesprache|spieler)(?:\?|$))/.test(pfad)) return holeDatei(url, init)
      const { method = 'GET', body, signal } = init
      try {
        return await reihe(async () => {
          signal?.throwIfAborted()
          const [weg, suche] = pfad.split('?', 2), q = new URLSearchParams(suche)
          const schreibenJetzt = method === 'POST'
          pruefe(method === 'GET' || schreibenJetzt, 405)
          if (schreibenJetzt) pruefe(typeof body === 'string' && body.length <= 5e6)
          const d = schreibenJetzt ? JSON.parse(body) : undefined
          if (weg === 'spieler') return antworte(await waehle(d, new Headers(init.headers).get('X-Neuer-Spieler') === '1', signal))
          const n = weg === 'menuesprache' ? weg : weg.slice(6)
          const id = q.get('spieler')
          if (weg === 'menuesprache' || n === 'geraet') {
            if (id) pruefe(id === aktiv, 409)
            const r = await geraet(n, d, signal)
            return schreibenJetzt ? new Response('ok') : antworte(r)
          }
          if (n === 'anfang') {
            pruefe(!schreibenJetzt, 405)
            return antworte(await lies(id ?? aktiv, n, q.get('name'), signal))
          }
          feld(n)
          pruefe(id && id === aktiv, 409)
          if (!schreibenJetzt) return antworte(await lies(id, n, null, signal))
          await schreiben(id, [[n, d]], signal)
          return new Response('ok')
        })
      } catch (e) {
        if (signal?.aborted) throw e
        if (e?.status && e.status < 500 && !pfad.startsWith('spieler')) laut(e)
        return antworte(null, e.status ?? (e instanceof SyntaxError ? 400 : e.name === 'QuotaExceededError' ? 507 : 503))
      }
    }

    function auszug(id = aktiv) {
      return reihe(async () => {
        // Der Auszug ist portabel. Historische Tageskopien und Messreihen
        // bleiben hier. Das Nachtbuch einschließlich Nebenblättern reist mit.
        const namen = await tx([], get => person(get(KOPF), id).faecher
          .filter(n => !kopie.test(n) && !n.includes('zeitleiste-')))
        return tx(faecher(id, namen), get => {
          const g = eigen(get(KOPF), id)
          const daten = Object.fromEntries(namen.map(n => [n, get(id + '/' + n)]))
          if (daten.auftritt?.karriere) daten.karriere = beste(daten.karriere, daten.auftritt)
          return { v: 1, name: g.name, daten }
        })
      })
    }
    async function einlesen(obj, bisher = aktiv) {
      pruefe(objekt(obj))
      const { v, name, daten } = structuredClone(obj)
      return reihe(async () => {
        pruefe((v === undefined || v === 1) && objekt(daten))
        const g = gast(djName(name))
        let json
        try { json = JSON.stringify(daten) } catch { throw problem(400, 'Ungültige Standdaten') }
        pruefe(json.length <= 25e6)
        const paar = Object.entries(JSON.parse(json))
        pruefe(paar.every(([n]) => !kopie.test(n) && !n.includes('zeitleiste-')))
        await tx([], (get, put) => {
          const l = get(KOPF)
          eigen(l, bisher)
          pruefe(l.liste.length < 200, 507)
          pruefe(!l.liste.some(p => gleich(p.name) === gleich(g.name) || g.id === p.id), 409)
          eintragen(g, paar, get, put, true)
          l.liste.push(g)
          l.aktiv = g.id
          aendere(l, g, put)
        })
        binde(g)
        return g.id
      })
    }
    return { hole, warte: () => ende, auszug, einlesen, abschluss }
  }
  return browserStand
}
function werte2942(obj){
  const aus={}
  for(const [k,regel] of Object.entries(speicherKernB166.erlaubt)){
    const x=obj?.[k]
    if(Array.isArray(regel)?regel.includes(x):Number.isFinite(x)&&x>=regel.min&&x<=regel.max)aus[k]=x
  }
  return aus
}
function modus2942(){
  const key=Symbol.for('plus-one.modus2942')
  if(globalThis[key])return globalThis[key]
  const weg=globalThis.__plus2590?.modus2942
  const roh=weg?.roh?.v===1?weg.roh:null
  const frei=roh?.frei===true,zurueck=!!roh&&!frei&&roh.zurueck===true
  const zustand={frei,zurueck,wechsel:false,weg,id:null,
    werte:frei?werte2942(roh.werte):{},aenderung:werte2942(roh?.aenderung)}
  if(zurueck)weg.setzen({v:1,frei:false,aenderung:zustand.aenderung})
  globalThis[key]=zustand
  return zustand
}
function frei2942(){return modus2942().frei}
function zurueck2942(){return modus2942().zurueck}
function freierGast2942(id){
  const m=modus2942()
  return m.frei&&!!id&&id===m.id
}
function setzeFrei2942(aktiv,einstellungen){
  const m=modus2942()
  if(typeof aktiv!=='boolean'||aktiv===m.frei||m.wechsel||!m.weg)return false
  const werte=werte2942(einstellungen)
  const ziel=aktiv?{v:1,frei:true,werte,aenderung:m.aenderung}:
      {v:1,frei:false,zurueck:true,aenderung:m.aenderung}
  if(!m.weg.setzen(ziel))return false
  m.wechsel=true
  return true
}
function merke2942(m,daten){
  if(m.wechsel||!daten)return
  let neu=false
  for(const [k,v] of Object.entries(werte2942(daten))){
    if(m.frei){
      if(m.werte[k]===v)continue
      m.werte[k]=v
      m.aenderung[k]=v
    }else{
      if(!Object.hasOwn(m.aenderung,k))continue
      delete m.aenderung[k]
    }
    neu=true
  }
  if(neu)m.weg?.setzen({v:1,frei:m.frei,werte:m.werte,aenderung:m.aenderung})
}
function gast2942(m,melde){
  let speicher=new Map()
  return {bereich:'freies-spiel',puffer:null,melde,
    async ablage(namen,arbeit,signal){
      signal?.throwIfAborted()
      const daten=new Map(speicher)
      const wert=arbeit(k=>structuredClone(daten.get(k)),(k,v)=>daten.set(k,structuredClone(v)))
      signal?.throwIfAborted()
      if(!speicher.has('@liste')){
        const kopf=daten.get('@liste')
        const {mensch,geraet}=trenne(m.werte)
        daten.set(kopf.aktiv+'/einstellungen',mensch)
        daten.set('@geraet',geraet)
        m.id=kopf.aktiv
      }
      speicher=daten
      return wert
    }}
}
function kern2942(kern,m){
  if(m.frei)return kern
  return {...kern,anfang(daten){
    if(!Object.keys(m.aenderung).length)return kern.anfang(daten)
    const {mensch,geraet}=trenne(m.aenderung)
    return kern.anfang({...daten,lies(name){
      const wert=daten.lies(name)
      const delta=name==='geraet'?geraet:name==='einstellungen'?mensch:null
      return delta&&Object.keys(delta).length?{...wert,...delta}:wert
    }})
  }}
}
async function antwort2942(m,dienst,url,init){
  const pfad=String(url).split('?')[0].split('/').pop()
  const post=init?.method==='POST'
  if(m.frei&&post&&pfad==='spieler')return Response.json(null,{status:403})
  const r=await dienst.hole(url,init)
  if(!r.ok||m.wechsel)return r
  if(post){
    if(pfad==='einstellungen'||pfad==='geraet')merke2942(m,JSON.parse(init.body))
    if(pfad==='spieler'&&!m.frei&&Object.keys(m.aenderung).length){
      m.aenderung={}
      m.weg?.setzen({v:1,frei:false})
    }
    return r
  }
  if(m.frei||!Object.keys(m.aenderung).length||!['einstellungen','geraet'].includes(pfad))return r
  const d=await r.json()
  const {mensch,geraet}=trenne(m.aenderung)
  const zusatz=pfad==='geraet'?geraet:mensch
  return Response.json(Object.keys(zusatz).length?{...d,...zusatz}:d)
}
export { frei2942, zurueck2942, freierGast2942, setzeFrei2942 }
function holeB166(kern, trenne, fabrik) {
  const m2942=modus2942()
  const key = m2942.frei ? Symbol.for('plus-one.freies-spiel.2942') : Symbol.for('plus-one.voll.b166.v1')
  if (globalThis[key]) return globalThis[key]
  let dienst
  function melde(e) {
    if (typeof document === 'undefined') return
    const en = document.documentElement.lang === 'en'
    const voll = e?.status === 507 || e?.name === 'QuotaExceededError'
    const text = e?.status === 409
      ? en ? 'A newer save exists. Reopen this profile to continue.' : 'Ein neuerer Stand liegt vor. Öffne das Profil erneut.'
      : voll
        ? en ? 'Browser storage is full. Your last changes may be missing.' : 'Browserspeicher voll. Die letzten Änderungen fehlen möglicherweise.'
        : en ? 'Could not save reliably in this browser. Check your save with F8 in the menu.'
          : 'Speichern im Browser nicht gesichert. Prüfe deinen Spielstand im Menü mit F8.'
    let box = document.getElementById('b166-speicherwarnung')
    if (!box) {
      box = document.createElement('div')
      box.id = 'b166-speicherwarnung'
      box.setAttribute('role', 'alert')
      box.style.cssText = 'position:fixed;top:.7rem;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:min(42rem,92vw);width:max-content;padding:.6rem 1rem;background:#331918;color:#fff4d6;border:1px solid #ffc680;border-radius:.5rem;font:600 clamp(14px,1.3vw,20px)/1.4 system-ui;cursor:auto'
      const close = document.createElement('button')
      close.type = 'button'
      close.style.cssText = 'margin-left:.65em;color:inherit;background:transparent;border:1px solid currentColor;border-radius:.35em;cursor:pointer;font:inherit'
      close.textContent = '×'
      close.onclick = () => box.remove()
      box.append(document.createElement('span'), close)
      ;(document.body ?? document.documentElement).append(box)
    }
    box.lastElementChild.setAttribute('aria-label', en ? 'Close' : 'Schließen')
    box.firstElementChild.textContent = text
  }
  const bereit = fabrik(kern2942(kern,m2942), trenne)(m2942.frei?gast2942(m2942,melde):{ melde }).then(s => (dienst = s))
  bereit.catch(melde)
  const lokal = {
    async hole(url, init) {
      // Unrelated resources must still load if browser storage is disabled.
      if (!/^\/?(?:spiel\/)?(?:belegung\/(?:de|us)\/(?:de|en)\/)?(?:spiel\/)?(?:stand\/|(?:spieler|menuesprache|profil|da)(?:[?#]|$))/.test(String(url))) return fetch(url, init)
      try { return await antwort2942(m2942,await bereit,url,init) }
      catch (e) {
        if (init?.signal?.aborted) throw e
        melde(e)
        return Response.json(null, { status: 503 })
      }
    },
    abschluss(id, paare) {
      if(m2942.frei)return
      try {
        if (!paare.length) return
        if (!dienst?.abschluss(id, paare)) melde()
      } catch (e) { melde(e) }
    },
    async auszug(id) { if(m2942.frei)throw Object.assign(Error('Freies Spiel'),{code:'gast'}); return (await bereit).auszug(id) },
    async einlesen(daten, id) { if(m2942.frei)throw Object.assign(Error('Freies Spiel'),{code:'gast'}); return (await bereit).einlesen(daten, id) }
  }
  return (globalThis[key] = lokal)
}
export function browserB166() { return holeB166(speicherKernB166, trenne, standFabrik) }
