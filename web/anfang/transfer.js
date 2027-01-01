import { browserB166 } from '../kern/gastwerte.js'
import { frei, GRENZE, nameDJ, oeffne, packe, verlange } from '../kern/profil.js'
import { karte } from '../kern/karriere.js'
import { erledigt } from '../kern/ruf.js'
export { GRENZE }

const hinweise = {
  gross: ['Diese Sicherung ist größer als 8 MiB.', 'This backup exceeds 8 MiB.'],
  datei: ['Die Datei enthält keinen gültigen Spielstand.', 'This file does not contain a valid game save.'],
  summe: ['Die Datei wurde verändert oder beschädigt. Bitte wähle die ursprüngliche Sicherung.', 'This file was changed or damaged. Select the original backup.'],
  version: ['Diese Version der Sicherung wird hier nicht unterstützt.', 'This backup version is not supported here.'],
  name: ['Wähle einen DJ-Namen mit bis zu 24 Zeichen.', 'Choose a DJ name up to 24 characters long.'],
  konflikt: ['Dieser DJ-Name ist schon vergeben. Wähle einen anderen.', 'That DJ name is taken. Choose another one.'],
  voll: ['Kein Platz für ein weiteres Profil.', 'There is no space for another profile.'],
  gast: ['Bitte wähle dein Profil im Hauptmenü erneut aus.', 'Select your profile again in the main menu.'],
  wechsel: ['Das Profil ist bereits gespeichert. Wähle es in der Spielerliste aus.', 'The profile is already saved. Select it from the player list.'],
  speicher: ['Der lokale Speicher ist gerade nicht verfügbar. Versuch es noch einmal.', 'Local storage is unavailable. Please try again.']
}
export function transferHinweis830(code, sprache) {
  return Object.hasOwn(hinweise, code) ? hinweise[code][Number(sprache === 'en')] : null
}
const codeVon = e => Object.hasOwn(hinweise, e?.code) ? e.code :
  e?.status === 409 ? 'konflikt' : e?.status === 507 || e?.name === 'QuotaExceededError' ? 'voll' :
  e?.status === 413 ? 'gross' : e?.status === 400 ? 'datei' : 'speicher'

export function transfer(a, sprache = 'de') {
  const en = sprache === 'en'
  const ort = n => en && n === 'Hinter der Scheune' ? 'Behind the Barn' : n
  const schutz = f => async (...args) => {
    try { return await f(...args) }
    catch (e) {
      const code = codeVon(e)
      throw Object.assign(Error(transferHinweis830(code, sprache)), { code })
    }
  }
  function gast(id) {
    verlange(id && id === a.wer?.id && !a.ohneStand, 'gast')
  }
  async function exportieren() {
    const id = a.wer?.id
    await a.schreiben
    gast(id)
    const text = await packe(await browserB166().auszug(id))
    const { name, v } = await oeffne(text)
    gast(id)
    verlange(name === a.wer.name, 'gast')
    const datei = new Blob([text], { type: 'application/json' })
    return { datei, dateiname: 'plus-one-' + name + '.djstand', name, bytes: datei.size, version: v }
  }
  async function lese(datei) {
    verlange(datei && typeof datei.arrayBuffer === 'function' && Number.isSafeInteger(datei.size) && datei.size > 0)
    verlange(datei.size <= GRENZE, 'gross')
    let p
    try {
      const bytes = await datei.arrayBuffer()
      verlange(bytes.byteLength === datei.size)
      p = await oeffne(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
      verlange(crewBelege832(p.daten))
    } catch (e) {
      if (Object.hasOwn(hinweise, e?.code)) throw e
      verlange(false)
    }
    return p
  }
  async function vorschau(datei) {
    const { name, v, daten } = await lese(datei)
    const l = await a.frage('/spieler')
    verlange(Array.isArray(l?.liste), 'speicher')
    const neu = frei(name, l.liste), k = karte(daten.karriere, sprache)
    const o = daten.auftritt
    const weiter = o && !erledigt(o, k.ruf?.lauf) && k.orte.find(x => x.raum === o.raum && x.offen)
    return { version: v, name, bytes: datei.size, einladungen: k.orte.filter(x => x.offen && x.nr).length,
      ort: ort(k.naechster?.name ?? ''), fortsetzen: weiter ? ort(weiter.name) : '', konflikt: neu !== name, vorschlag: neu }
  }
  async function einlesen(datei, neu) {
    const vorher = a.wer?.id
    const p = await lese(datei), name = nameDJ(neu ?? p.name)
    await a.schreiben
    gast(vorher)
    const id = await browserB166().einlesen(await oeffne(await packe({ ...p, name })), vorher)
    // Nach erfolgreichem POST nie erneut anlegen, auch wenn nur das
    // Rücklesen oder Aktivieren im Menü misslingt.
    try {

      verlange(typeof id === 'string' && id && id !== vorher)
      const wechsel = await a.waehle({ id })
      verlange(!a.ohneStand && wechsel?.liste?.aktiv === id && wechsel?.stand?.name === name)
      return { ...wechsel, id, name }
    } catch { verlange(false, 'wechsel') }
  }
  return { exportieren: schutz(exportieren), vorschau: schutz(vorschau), einlesen: schutz(einlesen) }
}

function crewBelege832(daten) {
  const k = daten.karriere, r = k?.ruf
  // Ältere Reihenfolgen, offene Abende und spätere Kapitel bleiben unangetastet.
  if (k?.route !== 2 || k.vormals || k.vorroute || !r?.barn ||
      r.plus !== 3 || r.bis !== 3 || !r.lauf?.beendet || r.lauf.ueben ||
      k.besuche.waterbridge || daten.auftritt && !erledigt(daten.auftritt, r.lauf)) return true
  const drinnen = k.besuche['elise-indoor']?.beifall
  const hof = k.besuche['elise-yard']?.beifall
  // Ohne beide Listen fehlt der Vergleich. Ab dem dritten Eintrag behält
  // das Spiel nur die ersten drei Belege, spätere Sets bleiben unsichtbar.
  if (!drinnen?.length || drinnen.length >= 3 || !hof?.length) return true
  // Der zweite Crewabend schreibt in derselben Aktion zuerst den Beifall
  // für Indoor und dann die Zusage. Er folgt der ersten Buchung im Yard.
  return drinnen.at(-1) > hof[0]
}
