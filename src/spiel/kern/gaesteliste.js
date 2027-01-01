import { browserB166 } from './gastwerte.js'
/**
 * Wer legt auf? Jeder Mensch hat seinen eigenen Stand: Können, Buch, Kombo, Geschmack, die unterbrochene Nacht. Der Server führt die Liste (server.mjs) und legt je Mensch einen Ordner an.
 * Jede Anfrage nennt den Menschen, dem diese Seite gehört. So schreibt ein altes Fenster nie in den Stand des nächsten, auch nicht im letzten Augenblick vor einem Wechsel.
 * Solange nur einer auf der Liste steht, merkt er davon nichts. Ab dem zweiten fragt ein neu geöffnetes Fenster an der Tür, wer kommt (bau4/gaesteliste/index.html). Neuladen und Raumwechsel fragen nie.
 * Ohne Liste (Tests, Nachbau, alter Server) bleibt alles bei den Dateien von früher.
 */
import { FRIST } from './wiederkehr.js'
export const TUER = '/gaesteliste/index.html'
import { GERAET, fuege, standPfad } from './gastwerte.js'
export { GERAET, trenne, fuege, standPfad } from './gastwerte.js'
/** Zur Tür, danach geht es an dieser Stelle weiter. */
export function zurTuer(zu, merk, id, nacht) {
  if (merk && id) {
    if (nacht && !nacht.fertig) merk.setItem('weg-' + id, JSON.stringify({ bis: nacht.art ? Number.MAX_SAFE_INTEGER : nacht.zeit + FRIST, suche: nacht.adresse }))
    else merk.removeItem('weg-' + id)
    merk.setItem('gastwechsel', zu)
  }
  return TUER + '?zu=' + encodeURIComponent(zu)
}

/**
 * @param {{holeListe:()=>Promise<{aktiv:string, liste:{id:string, name:string}[]}|null>, merk?:Storage, adresse:string, geh:(a:string)=>void}} o
 * @returns {Promise<{id:string, name:string, allein:boolean}|null>} null: Es gibt keine Liste. Geht es zuerst zur Tür, kommt nie eine Antwort, die Seite wird gerade ersetzt
 */
export async function werLegtAuf({ holeListe, merk, adresse, geh }) {
  const l = await holeListe().catch(() => null), wer = l?.liste?.find(x => x.id === l.aktiv); if (!wer) return null
  if (l.liste.length > 1 && merk && merk.getItem('gast') !== wer.id) { geh(zurTuer(adresse)); return new Promise(() => {}) }
  return { id: wer.id, name: wer.name, allein: l.liste.length === 1, ...(l.fenster ? { fenster: true } : {}) }
}
/** Eine Leitung pro Spiel. Vor der Freigabe wartet der Server auf die letzten Eingaben. */
export class Schreibfenster {
  constructor(wer, Quelle = null, post = (url, o) => browserB166().hole(url, o), warte = 2000) {
    this.id = wer?.id; this.post = post; this.laufend = new Set(); this.gesperrt = this.abgegeben = false
  }
  pfad(name) { return standPfad(name, this.id, this.nr) }
  async #sende(name, daten) {
    // Der Auftritt enthält ebenfalls die Karriere. Der Server vergleicht
    // beide Dateien. Erst das JSON festhalten, dann in Spielreihenfolge senden.
    const body = JSON.stringify(daten), sende = () => this.post(this.pfad(name), { method: 'POST', body })
    const gemeinsam = name === 'karriere' || name === 'auftritt'
    const davor = gemeinsam && this.letzterAuftritt
    const p = davor ? davor.then(sende, sende) : Promise.resolve(sende())
    if (gemeinsam) this.letzterAuftritt = p
    let r
    try { r = await p }
    finally { if (gemeinsam && this.letzterAuftritt === p) this.letzterAuftritt = null }
    if (!r.ok) throw Object.assign(new Error(`Speichern von ${name}: ${r.status}`), { status: r.status })
  }
  async schreibe(name, daten) {
    if (this.gesperrt) return
    const p = this.#sende(name, daten); this.laufend.add(p)
    try { await p } finally { this.laufend.delete(p) }
  }
}
/** Kann der Server die Liste gerade nicht lesen (503), fragt die Seite zwei Sekunden lang nach. Danach spielt man ohne Speichern, und das Spiel sagt es (ohneStand). @returns {Promise<object|null>} */
export async function fragListe(frag = () => browserB166().hole('spieler'), warte = ms => new Promise(r => setTimeout(r, ms))) {
  ohneStand = false
  for (let i = 1; ; i++) {
    try {
      const r = await frag()
      if (r.ok) return await r.json()
      if (r.status === 404) return null
    } catch {} // Eine abgerissene Antwort ist keine fehlende Gästeliste.
    if (i === 5) { ohneStand = true; return null }
    await warte(200 * i)
  }
}
export let ohneStand = false
const imSpiel = typeof location !== 'undefined' && typeof document !== 'undefined'
export const WER = !imSpiel ? null : window.eintritt ? window.eintritt.wer : await werLegtAuf({ holeListe: () => fragListe(), merk: (() => { try { return globalThis.sessionStorage } catch { return null } })(), adresse: location.pathname + location.search, geh: a => location.replace(a) })
/** Ein Stand, der sich nicht lesen lässt, ist kein leerer Stand: dreimal versuchen. Geht es dann noch nicht, sagt sicher false, und niemand schreibt heute darüber. @returns {Promise<{stand:object|null, sicher:boolean}>} */
export async function liesSicher(lies, name, warte = ms => new Promise(r => setTimeout(r, ms))) {
  for (let i = 0; i < 3; i++) { try { return { stand: await lies(name), sicher: true } } catch { if (i < 2) await warte(150 * (i + 1)) } }
  return { stand: null, sicher: false }
}
/** Vor dem ersten Aufteilen dürfen die Gerätewerte beim Menschen nicht verloren gehen. */
export async function liesEinstellungen(lies = async n => { const r = await browserB166().hole(standPfad(n, WER?.id)); if (!r.ok) throw Error(n); return r.json() }, gesperrt = new Set()) {
  const [g, m] = await Promise.all(['geraet', 'einstellungen'].map(n => liesSicher(lies, n)))
  if (!m.sicher || !g.sicher && GERAET.some(k => Object.hasOwn(m.stand ?? {}, k))) gesperrt.add('einstellungen')
  if (!g.sicher || !m.sicher && !g.stand) gesperrt.add('geraet')
  return fuege(g.stand, m.stand)
}
