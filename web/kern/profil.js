// Geteiltes Dateiformat der Demo und der lokalen Vollversion.
// Die Prüfsumme entdeckt versehentliche Änderungen. Die inhaltlichen
// Prüfungen laufen unabhängig davon, auch beim lokalen Server.
import { aelter, istLaufbahn } from './karriere.js'
import { gueltig, EIGEN } from './fortsetzung.js'
import { istLesestand } from './lesestellen.js'
import { GERAET } from './gastwerte.js'
import { ORTE, spielart } from './spielarten.js'
import { Grundkurs } from '../anfang/grundkurs.js'
import de from '../layouts/de.js'
import us from '../layouts/us.js'

export const GRENZE = 8 * 1024 * 1024
export const felder = Object.freeze([
  'karriere', 'auftritt', 'lesestellen', 'nacht', 'ort', 'marathon', 'endlos',
  'einstellungen', 'toncheck', 'nachtbuch', 'nachtbuch-heute', 'nachtbuch-neben',
  ...['lernen', 'takt', 'tempo', 'grundkurs'].flatMap(n => [n, n + '-us']),
  ...[...EIGEN, 'takt'].flatMap(n => ['nachtbuch-' + n, 'nachtbuch-' + n + '-neben'])
])
const format = 'plus-one.djstand'
const objekt = d => !!d && typeof d === 'object' && !Array.isArray(d)
const zaehler = x => Number.isSafeInteger(x) && x >= 0
const utf8 = new TextEncoder()
export const groesse = text => utf8.encode(text).byteLength
export function verlange(ok, code = 'datei') {
  if (!ok) throw Object.assign(Error(code), { code })
}
export const gleich = n => n.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('de')
export function nameDJ(n) {
  verlange(typeof n === 'string', 'name')
  n = n.normalize('NFC').trim().replace(/\s+/gu, ' ')
  verlange([...n].length <= 24 && /^[\p{L}\p{M}\p{N} .'-]+$/u.test(n) &&
    /[\p{L}\p{N}]/u.test(n) && !/(^|[^\p{L}\p{M}])\p{M}/u.test(n), 'name')
  return n
}
export function frei(n, liste) {
  const da = new Set(liste.map(x => gleich(x.name)))
  if (!da.has(gleich(n))) return n
  for (let i = 2; ; i++) {
    const ende = ' ' + i
    const v = [...n].slice(0, 24 - ende.length).join('').trimEnd() + ende
    if (!da.has(gleich(v))) return v
  }
}
function baum(x, tiefe = 0) {
  verlange(tiefe <= 48)
  if (typeof x === 'number') verlange(Number.isFinite(x))
  if (!x || typeof x !== 'object') return
  for (const [k, d] of Object.entries(x)) {
    verlange(!['__proto__', 'prototype', 'constructor'].includes(k))
    baum(d, tiefe + 1)
  }
}
function kurs(d, layout) {
  if (!(layout === 'de' || layout === 'us') || d?.layout !== layout || d.v !== 1) return false
  const roh = new Grundkurs({ layout: layout === 'us' ? us : de, stand: d }).zustand()
  return Object.keys(roh).every(k => JSON.stringify(roh[k]) === JSON.stringify(d[k]))
}
function passt(n, d) {
  if (d === null) return n === 'nacht' || n.startsWith('nachtbuch-')
  if (!objekt(d)) return false
  if (n === 'karriere') return istLaufbahn(d)
  if (n === 'lesestellen') return istLesestand(d)
  if (EIGEN.includes(n)) return gueltig(d, n) &&
    (!d.kurs || kurs(d.kurs, d.kurs.layout)) && zaehler(d.beginn) && zaehler(d.folge)
  if (n === 'nacht') return d.v === 1 && ORTE.includes(d.raum) && zaehler(d.nr) &&
    typeof d.adresse === 'string' && (!d.adresse || /^\?[^#\r\n]*$/.test(d.adresse)) &&
    spielart(d.adresse).art === 'nacht' && Array.isArray(d.platten) &&
    [d.zeit, d.gesamt, d.imRaum].every(Number.isFinite)
  if (n === 'einstellungen') return !GERAET.some(k => Object.hasOwn(d, k))
  if (n === 'toncheck') return d.v === 1 && typeof d.uebersprungen === 'boolean'
  if (n === 'nachtbuch') return d.v === 1 && Array.isArray(d.naechte) && d.naechte.every(x => Number.isFinite(x?.von))
  if (n.startsWith('nachtbuch-')) return Number.isFinite(d.von) && (d.v == null || d.v === 1)
  if (n.startsWith('grundkurs')) return kurs(d, n.endsWith('-us') ? 'us' : 'de')
  if (n.startsWith('lernen')) return d.v === 1 && objekt(d.m) && objekt(d.s)
  if (n.startsWith('takt')) return d.v === 1 && objekt(d.rhythmen) && objekt(d.sd)
  if (n.startsWith('tempo')) return Number.isFinite(d.tempo) && d.tempo >= 0
  return false
}
function kontrolliere(daten) {
  verlange(objekt(daten))
  baum(daten)
  for (const [n, d] of Object.entries(daten)) {
    verlange(felder.includes(n) && passt(n, d))
    verlange(JSON.stringify(d).length <= 5e6, 'gross')
  }
  const k = daten.karriere, o = daten.auftritt?.karriere
  // Die eingebettete Kopie kann beim letzten Anschlag die aktuellere sein.
  if (o && (!k || aelter(k, o) && !aelter(o, k))) daten.karriere = o
  if (k && o) verlange(!aelter(k, o) || !aelter(o, k))
}
async function pruefsumme(payload) {
  const hash = await crypto.subtle.digest('SHA-256', utf8.encode(JSON.stringify(payload)))
  return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('')
}
export async function packe({ name, daten }) {
  const p = { format, v: 1, name: nameDJ(name), daten: structuredClone(daten) }
  kontrolliere(p.daten)
  const text = JSON.stringify({ ...p, pruefsumme: await pruefsumme(p) })
  verlange(groesse(text) <= GRENZE, 'gross')
  return text
}
export async function oeffne(text) {
  verlange(typeof text === 'string')
  verlange(groesse(text) <= GRENZE, 'gross')
  const p = JSON.parse(text)
  verlange(objekt(p) && p.format === format)
  verlange(p.v === 1, 'version')
  verlange(Object.keys(p).length === 5 && typeof p.pruefsumme === 'string' && p.name === nameDJ(p.name))
  baum(p)
  const basis = { format, v: 1, name: p.name, daten: p.daten }
  verlange(p.pruefsumme === await pruefsumme(basis), 'summe')
  kontrolliere(p.daten)
  return { v: 1, name: p.name, daten: p.daten }
}
