import { readFileSync as liesHinweis } from 'node:fs'
// Plus One im Projektverzeichnis. Dieses Modul läuft nur beim Erzeugen der Website.
// Die Browserfunktionen werden als eigenes klassisches Skript in die Ausgabe aufgenommen.
import assert from 'node:assert/strict'

// Das Menü schreibt beim Schließen ausstehende Änderungen in ein kurzes Journal.
// Nur dieses Verzeichnis eigener Schlüssel wird beim Wiederöffnen durchlaufen.
function speicher(ablage, prefix) {
  const verzeichnis = prefix + '@journal'
  function eintraege() {
    const liste = JSON.parse(ablage.getItem(verzeichnis) ?? '[]')
    if (!Array.isArray(liste) || liste.some(k => typeof k !== 'string' || !k.includes(':ende:'))) {
      throw Error('Ungültiges Spielstandverzeichnis')
    }
    return liste
  }
  function schluessel(k) {
    if (typeof k !== 'string' || !k || k === '@journal') throw Error('Ungültiger Schlüssel')
    return prefix + k
  }
  return Object.freeze({
    get length() { return eintraege().length },
    key(i) { return eintraege()[i] ?? null },
    getItem(k) { return ablage.getItem(schluessel(k)) },
    setItem(k, wert) {
      const ziel = schluessel(k)
      if (k.includes(':ende:')) {
        const liste = eintraege()
        if (!liste.includes(k)) ablage.setItem(verzeichnis, JSON.stringify([...liste, k]))
      }
      ablage.setItem(ziel, wert)
    },
    removeItem(k) {
      ablage.removeItem(schluessel(k))
      if (k.includes(':ende:')) {
        const liste = eintraege().filter(name => name !== k)
        if (liste.length) ablage.setItem(verzeichnis, JSON.stringify(liste))
        else ablage.removeItem(verzeichnis)
      }
    }
  })
}

function projekt(adresse) {
  const ort = new URL(adresse)
  const ordner = new URL('./', ort)
  const pfad = ordner.pathname
  const lokal = ort.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(ort.hostname)
  if ((!lokal && ort.protocol !== 'https:') || ort.username || ort.password ||
      !/^\/(?:[A-Za-z0-9_.-]+\/)+$/.test(pfad) ||
      (ort.pathname !== pfad && ort.pathname !== pfad + 'index.html')) {
    throw Error('Ungültige Projektadresse')
  }
  const prefix = 'plus-one.web.v2:' + encodeURIComponent(pfad) + ':spiel:'
  return { basis: ordner.href, prefix, db: prefix + 'plus-one.voll.b166.v1' }
}

// Ein Spielstand behält die internen Adressen. Nur die URL des Tabs enthält den Projektpfad.
function spieladresse(ziel, basis) {
  if (typeof ziel !== 'string') throw Error('Ungültige Spieladresse')
  if (/^\/gaesteliste\/index\.html(?:\?[^#]*)?$/.test(ziel)) return basis + '#profilwechsel'
  if (['', '/', '/index.html', '/raumwahl/index.html'].includes(ziel)) return basis
  if (!/^\/?(?:index\.html)?\?(?:plan|ort|endlos|auftritt|marathon|takt)=[^#\\\r\n]*$/.test(ziel)) {
    throw Error('Unbekannte Spieladresse')
  }
  const suche = ziel.slice(ziel.indexOf('?'))
  if (new URLSearchParams(suche).has('raeume')) throw Error('Fremde Raumquelle')
  return basis + suche
}

function dateiadresse(ziel, basis, dateien) {
  const url = new URL(ziel, basis)
  const ordner = new URL(basis)
  if (url.origin !== ordner.origin || url.username || url.password || url.protocol !== ordner.protocol) {
    throw Error('Fremde Quelle')
  }
  const intern = url.pathname.slice(ordner.pathname.length)
  const pfad = url.pathname.startsWith(ordner.pathname) && dateien.has(intern)
    ? intern : url.pathname.slice(1)
  if (!dateien.has(pfad)) throw Error('Unbekannte Spieldatei')
  return basis + pfad + url.search
}

function einrichten(pfade) {
  if (!isSecureContext || !crypto.subtle || typeof crypto.randomUUID !== 'function' || window !== window.top) {
    throw Error('HTTPS oder lokaler Webserver erforderlich')
  }
  const { basis, prefix, db } = projekt(location.href)
  if (document.baseURI !== basis) throw Error('Fremdes Verzeichnis')
  const dateien = new Set(pfade)
  const quelle = ziel => dateiadresse(ziel, basis, dateien)
  const pfad = ziel => spieladresse(ziel, basis)
  function bereich2942(prefix){
  const key='modus2942'
  const tab=()=>speicher(window.sessionStorage,prefix)
  let roh=null
  try { roh=JSON.parse(tab().getItem(key)) } catch {}
  const frei=roh?.v===1&&roh.frei===true
  const uebergabe=Object.freeze({
    roh,
    setzen(wert){
      try{
        const ziel=tab(),text=JSON.stringify(wert)
        ziel.setItem(key,text)
        return ziel.getItem(key)===text
      }catch{return false}
    }
  })
  function fluechtig(lokal){
    const daten=new Map()
    const gemeinsam=k=>lokal?k==='taktil.sprache':k==='licht-einlass2945'
    const geraet=()=>lokal?speicher(window.localStorage,prefix):tab()
    return Object.freeze({
      get length(){return daten.size},
      key(i){return [...daten.keys()][i]??null},
      getItem(k){return gemeinsam(k)?geraet().getItem(k):daten.get(k)??null},
      setItem(k,v){if(gemeinsam(k))return geraet().setItem(k,v);daten.set(k,String(v))},
      removeItem(k){if(gemeinsam(k))return geraet().removeItem(k);daten.delete(k)}
    })
  }
  return {uebergabe,lokal:frei?fluechtig(true):null,tab:frei?fluechtig(false):null}
}
  const getrennt=bereich2942(prefix)
  const api = Object.freeze({
    modus2942:getrennt.uebergabe,
    basis, prefix, db, quelle,
    get lokal() { return getrennt.lokal??speicher(window.localStorage, prefix) },
    get tab() { return getrennt.tab??speicher(window.sessionStorage, prefix) },
    virtuell: () => '/' + location.search,
    weg: ziel => location.replace(pfad(ziel)),
    gehe: ziel => location.assign(pfad(ziel)),
    setze: (daten, titel, ziel) => history.replaceState(daten, titel, pfad(ziel)),
    merke: (daten, titel, ziel) => history.pushState(daten, titel, pfad(ziel))
  })
  // Die Spielstand-API bleibt lokal in IndexedDB. Nur Dateien werden angefordert.
  // Range, Priorität und Abbruchsignal bleiben erhalten.
  const holen = window.fetch.bind(window)
  window.fetch = async (wert, optionen = {}) => {
    const anfrage = wert instanceof Request
    const url = quelle(anfrage ? wert.url : String(wert))
    const grund = anfrage ? { method: wert.method, signal: wert.signal, headers: wert.headers } : {}
    const methode = (optionen?.method ?? grund.method ?? 'GET').toUpperCase()
    if (!['GET', 'HEAD'].includes(methode)) throw Error('Nur statisches Lesen')
    return holen(url, {
      ...grund, ...optionen, method: methode,
      mode: 'same-origin', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'
    })
  }
  history.replaceState(null, '', basis + (location.hash === '#profilwechsel' ? location.hash : ''))
  Object.defineProperty(globalThis, '__plus2590', { value: api })
}

function startskript(pfade) {
  const funktionen = [speicher, projekt, spieladresse, dateiadresse, einrichten].join('\n\n')
  return [
    "'use strict'",
    ';(() => {',
    funktionen,
    'try {',
    '  einrichten(' + JSON.stringify(pfade) + ')',
    '} catch (fehler) {',
    "  document.body.textContent = 'Open the game in its project folder over HTTPS. / Öffne das Spiel im Projektordner über HTTPS.'",
    '  throw fehler',
    '}',
    '})()', ''
  ].join('\n')
}

function einmal(text, von, nach) {
  assert.equal(text.split(von).length, 2, 'Genau ein Anschluss erwartet für ' + von)
  return text.replace(von, () => nach)
}

function startseite(text) {
  for (const anker of ['<base href="./">', 'http-equiv="Content-Security-Policy"',
    'data-speicher="browser"', 'data-start="neu"', 'projektpfad.js', '<script src="./projektpfad.js"></script>']) {
    assert.equal(text.split(anker).length, 2, anker)
  }
  assert(!/EventSource|data-plus-one="lokal"|(?:src|href)=["']\//.test(text))
  return text
}

function programm(name, text) {
  if (name.endsWith('.css')) return text.replace(/(url\(["']?)\/anfang\//g, '$1../anfang/')
  if (!name.endsWith('.js') || name.startsWith('quellen/')) return text

  // Relative Modulimporte beginnen am Menümodul. Dokumentadressen dagegen
  // beginnen am Projektordner, unabhängig von der aktuellen Belegung.
  if (name === 'anfang/vorraum.js') {
    text = einmal(text, 'import("/dist/spiel.js")', 'import("../dist/spiel.js")')
    text = einmal(text, 'import("/belegung/"', 'import("../belegung/"')
  }
  text = text
    .replace(/(?:globalThis\.|window\.)?\blocalStorage\b/g, 'globalThis.__plus2590.lokal')
    .replace(/(?:globalThis\.|window\.)?\bsessionStorage\b/g, 'globalThis.__plus2590.tab')
    .replace(/(["'])plus-one\.voll\.b166\.v1\1/g, 'globalThis.__plus2590.db')
    .replaceAll('location.pathname+location.search', 'globalThis.__plus2590.virtuell()')
    .replaceAll('history.pushState(', 'globalThis.__plus2590.merke(')
    .replaceAll('history.replaceState(', 'globalThis.__plus2590.setze(')
    .replaceAll('location.replace(', 'globalThis.__plus2590.weg(')
    .replaceAll('location.assign(', 'globalThis.__plus2590.gehe(')
    .replaceAll('location.origin+"/raeume/"', 'globalThis.__plus2590.basis+"raeume/"')
    .replaceAll('location.origin+"/"+', 'globalThis.__plus2590.basis+')
    .replace(/(["'\x60(])\/(?:spiel\/)?(anfang|bild|daten|licht|musik|mottos|personen|quellen|raeume|schrift|texte|ton)\//g, '$1./$2/')
    .replaceAll("'url(\"./anfang/orte/", "'url(\"'+globalThis.__plus2590.basis+'anfang/orte/")
  if (name !== 'anfang/vorraum.js') text = text.replaceAll('"/dist/spiel.js"', '"./dist/spiel.js"')
  if (name === 'dist/spiel.js' || name === 'ladestrom.js') {
    const quelle = /new URL\((\w+)\.url,\s*document\.baseURI\)\.href/g
    assert.equal([...text.matchAll(quelle)].length, 1, 'Worker-Adresse in ' + name)
    text = text.replace(quelle, 'globalThis.__plus2590.quelle($1.url)')
  }
  return text
}

function pfad(name) {
  return typeof name === 'string' && /^(?:[\w.-]+\/)*[\w.-]+$/.test(name) &&
    name.split('/').every(k => !k.startsWith('.') && !k.endsWith('.')) &&
    !/(?:^|\/)mode-two(?:_t1300)?(?:\.|\/|$)|(?:^|\/)(?:stand|spieler|profil|laufzeit|app|node_modules)(?:\/|$)|roman\/stimmen/i.test(name)
}

/** Erzeugt UTF-8-Quellen für eine statische Website. Nur die zurückgegebenen
 * Medien unter denselben relativen Pfaden bytegleich dazu bereitstellen. */
export function web({code, medien}, {anpassen, hilfe} = {}) {
  assert((!anpassen && !hilfe) || (typeof anpassen === 'function' && typeof hilfe === 'function'))
  const texte = new Map()
  const verwendet = {}
  const namen = new Set()
  function reserviere(name) {
    const klein = name.toLowerCase()
    assert(pfad(name) && !namen.has(klein), 'Unzulässiger oder doppelter Pfad ' + name)
    namen.add(klein)
  }
  function ausgabe(name, text) {
    reserviere(name)
    assert(typeof text === 'string' && text.length > 0, name)
    texte.set(name, text)
  }

  for (const [name, wert] of Object.entries(medien)) {
    if (name === 'package.json') continue
    reserviere(name)
    assert(/\.(?:bc6h|bc7|bin|jpg|json|mp3|ogg|pcm|png|rg8|rgba|svg|ttf|txt|wav|webm|webp|woff2)$/i.test(name), name)
    assert(Array.isArray(wert) && wert.length === 2 && Number.isSafeInteger(wert[0]) &&
      wert[0] > 0 && /^[a-f0-9]{64}$/.test(wert[1]), name)
    verwendet[name] = [...wert]
  }
  if (hilfe) ausgabe('teil2619.js', hilfe(verwendet))
  for (const [name, inhalt] of Object.entries(code)) {
    if (name === 'gaesteliste/index.html' || name === 'index.html') continue
    assert(/\.(?:html|css|js)$/.test(name) && typeof inhalt === 'string', name)
    const s = anpassen ? anpassen(name, inhalt, verwendet) : inhalt
    const text = programm(name, s)
    assert(!/roman\/stimmen|(?:rede|register|absage|rollenTon)858/.test(text), name)
    ausgabe(name, text)
    if (name.startsWith('dist/')) {
      for (const kombination of ['de/de','de/en','us/de','us/en']) {
        ausgabe('belegung/' + kombination + '/' + name, text)
      }
    }
  }
  ausgabe('index.html', startseite(code['index.html']))
  for (const n of ['dist/spiel.js','anfang/vorraum.js','quellen/index.html','quellen/nachweise.js']) {
    assert(texte.has(n), 'Fehlendes Programm ' + n)
  }
  // Copy the licence files without modifying the source or media.
  for (const name of ["licenses/Atkinson.txt","licenses/EMS.txt","licenses/Saira.txt","licenses/Three.txt","licenses/Salt-Engine.txt","licenses/Tatoeba.txt","licenses/OFL.txt","licenses/atkinson-LICENSE.txt","licenses/Apache-2.0.txt","licenses/CC-BY-NC-4.0.txt","licenses/GPL-3.0.txt","LICENSE","NOTICE.txt"]) {
    ausgabe(name, liesHinweis(new URL('./' + name, import.meta.url), 'utf8'))
  }
  // Keep the media guide and the track lists beside the website.
  for (const name of ["docs/MEDIEN.md","docs/MEDIA.md","docs/MUSIK.md","docs/MUSIC.md"]) {
    ausgabe(name, liesHinweis(new URL('./' + name, import.meta.url), 'utf8'))
  }
  const pfade = [...texte.keys(), ...Object.keys(verwendet), 'projektpfad.js'].sort()
  ausgabe('projektpfad.js', startskript(pfade))
  texte.set('.nojekyll', '')
  return { texte, medien: verwendet }
}
