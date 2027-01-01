import { browserB166 } from '../kern/gastwerte.js'
/** Erst den Namen festhalten, dann den persönlichen Stand lesen.
 * Die Startauskunft ist eine Ansicht. Sie wird nie zurückgeschrieben. */
import { anfang } from '../kern/anfang.js'
import { grundstand } from './menue.js'
import { standPfad, trenne, fuege } from '../kern/gastwerte.js'

const passt = l => Array.isArray(l?.liste) && l.liste.some(g => g?.id === l.aktiv && g.name)
const idVon = l => l?.liste?.find(g => g.id === l.aktiv)
const alt = () => ({ liste: [], aktiv: null })
const kurz = async (f, ms) => {
  const ab = new AbortController()
  let wecker
  const ende = new Promise((_, nein) => {
    wecker = setTimeout(() => { ab.abort(); nein(new Error('Keine Antwort.')) }, ms)
  })
  try { return await Promise.race([f(ab.signal), ende]) } finally { clearTimeout(wecker) }
}
export class Auskunft {
  constructor({ hole = browserB166().hole, merk, frist = 5000 } = {}) {
    Object.assign(this, { hole, merk, frist })
    this.liste = alt()
    this.schreiben = Promise.resolve()
    this.aenderungen = {}
    this.nummer = 0
  }
  frage(url, daten, art = 'json') {
    return kurz(async signal => {
      const o = daten === undefined ? { signal } : { signal, method: 'POST', body: JSON.stringify(daten) }
      if (url === '/spieler' && daten?.name && !daten.id) o.headers = { 'X-Neuer-Spieler': '1' }
      const r = await this.hole(url, o)
      if (!r.ok) throw Object.assign(new Error('Antwort ' + r.status), { status: r.status })
      return r[art]()
    }, daten === undefined ? this.frist : Math.max(1500, this.frist))
  }
  get wer() {
    const m = idVon(this.liste)
    return m ? { id: m.id, name: m.name, allein: this.liste.liste.length === 1, fenster: !!this.liste.fenster } : null
  }
  get fragen() {
    if (this.liste.liste.length < 2) return false
    try { return this.merk?.getItem('gast') !== this.liste.aktiv } catch { return true }
  }
  async lade(wunsch) {
    this.ohneStand = false
    const nr = ++this.nummer
    // Beide Leitungen dürfen gleichzeitig lesen. Bei geänderter
    // Gästeliste wird die Auskunft unten mit dem Namen nachgeholt.
    const gleich = !wunsch && this.frage('/stand/anfang').catch(() => null)
    const liste = wunsch ?? await this.frage('/spieler').catch(() => null)
    if (nr !== this.nummer) return
    this.liste = passt(liste) ? liste : alt()
    const wer = this.wer, name = wer?.name
    const url = '/stand/anfang' + (wunsch && name ? '?name=' + encodeURIComponent(name) : '')
    const roh = await (gleich || this.frage(url).catch(() => null))
    if (nr !== this.nummer) return
    let d = roh
    if (wer && d?.name !== name) {
      // Ein zweites Fenster hat inzwischen den aktiven Gast gewechselt.
      if (d?.name) d = await this.frage('/stand/anfang?name=' + encodeURIComponent(name)).catch(() => null)
      if (d?.name !== name) d = await this.einzeln(wer)
    }
    if (nr !== this.nummer) return
    if (!wer) {
      // Nie den augenblicklich aktiven Gast eines fremden Fensters beschreiben.
      d = grundstand()
      this.ohneStand = true
    }
    this.stand = d
    this.aenderungen = {}
    this.fehler = null
    // Ein Reload kann die Abfrage vor dem F9-Schreibvorgang abbrechen.
    // Nur eine bestätigte Lichtwahl desselben Gasts darf sanfter werden.
    if (!this.ohneStand && wer && wer.name === d?.name && d.lichtGewaehlt && typeof d.einstellungen?.sanft === 'boolean') {
      let offen = false
      try { offen = this.merk?.getItem('licht-sanft-' + wer.id) === '1' } catch {}
      if (offen) {
        d.einstellungen.sanft = true
        this.stelle('sanft', true)
      }
    }
    return { stand: d, liste: this.liste, fragen: this.fragen }
  }
  async einzeln(wer) {
    const daten = {}
    let lesbar = false
    await Promise.all(['einstellungen', 'geraet', 'nacht', 'marathon', 'ort', 'endlos', 'auftritt', 'karriere', 'nachtbuch', 'lernen', 'lernen-us', 'grundkurs', 'grundkurs-us', 'toncheck'].map(async k => {
      try { daten[k] = await this.lies(k, wer.id); lesbar = true } catch {}
    }))
    if (!lesbar && this.wer?.id === wer.id) this.ohneStand = true
    try { return anfang({ gaeste: this.liste, mensch: wer, lies: n => daten[n] }) }
    catch { return grundstand(this.liste) }
  }
  lies(n, id = this.wer?.id) { return id ? this.frage('/' + standPfad(n, id)) : Promise.resolve(null) }
  async geraet(id = this.wer?.id) {
    const da = await this.lies('geraet', id)
    if (da) return da
    const eigen = trenne(await this.lies('einstellungen', id)).geraet
    const erster = this.liste.liste[0]?.id
    if (!erster || erster === id) return eigen
    return { ...trenne(await this.lies('einstellungen', erster)).geraet, ...eigen }
  }
  merkeToncheck(uebersprungen) {
    const wer = this.wer, stand = this.stand, nr = this.nummer
    if (wer?.id && wer.name !== stand.name) return
    if (this.ohneStand) { stand.toncheck = true; return }
    if (!wer?.id) return
    const gilt = () => this.nummer === nr && this.stand === stand && !this.ohneStand &&
      this.wer?.id === wer.id && stand.name === wer.name && this.wer.name === wer.name
    const pfad = '/' + standPfad('toncheck', wer.id)
    this.schreiben = this.schreiben.then(async () => {
      if (!gilt()) return
      await this.frage(pfad, { v: 1, uebersprungen }, 'text')
      if (!gilt()) return
      stand.toncheck = true
      if (this.tonfehler629 && this.fehler === this.tonfehler629) this.fehler = null
      this.tonfehler629 = null
    }).catch(e => { if (gilt()) this.fehler = this.tonfehler629 = e })
    return this.schreiben
  }
  async waehle(wunsch) {
    await this.schreiben
    const l = await this.frage('/spieler', wunsch)
    if (!passt(l) || wunsch.id && wunsch.id !== l.aktiv) throw Error('Name fehlt.')
    try { this.merk?.setItem('gast', l.aktiv) } catch {}
    return this.lade(l)
  }
  // Ein Regler darf nie die Platzfolge, Ohrmessung oder ein fremdes Feld löschen.
  // Auf demselben Gerät bleibt auch eine alte, noch ungeteilte Messung erhalten.
  stelle(k, v) {
    const a = this.stand?.erlaubt?.[k] ?? grundstand().erlaubt[k]
    if (!(Array.isArray(a) ? a.includes(v) : a && Number.isFinite(v) && v >= a.min && v <= a.max)) return
    this.aenderungen[k] = v
    const id = this.wer?.id, nr = this.letzter = {}
    // Keine Einstellungen kopieren. Nur den noch unbestätigten Wechsel
    // zu Sanft bis zum Schreiben festhalten. Eine neue Wahl hat Vorrang.
    if (k === 'sanft' && id && !this.ohneStand) {
      try {
        if (v) this.merk?.setItem('licht-sanft-' + id, '1')
        else this.merk?.removeItem('licht-sanft-' + id)
      } catch {}
    }
    this.schreiben = this.schreiben.then(async () => {
      // Während eines Schreibens dürfen viele Regler weiterlaufen.
      // Nur den jüngsten Satz hinterherschicken, immer in Reihenfolge.
      if (nr !== this.letzter) return
      const werte = { ...this.aenderungen }
      if (!id) throw Error('Ohne Stand.')
      const { geraet, mensch } = trenne(werte)
      if (Object.keys(mensch).length) {
        const jetzt = await this.lies('einstellungen', id)
        await this.frage('/' + standPfad('einstellungen', id), { ...jetzt, ...mensch }, 'text')
        if (mensch.sanft === true && nr === this.letzter) {
          try { this.merk?.removeItem('licht-sanft-' + id) } catch {}
        }
      }
      if (Object.keys(geraet).length) {
        const alt = await this.geraet(id)
        await this.frage('/stand/geraet', { ...alt, ...geraet }, 'text')
      }
      this.fehler = null
    }).catch(e => { this.fehler = e })
    return this.schreiben
  }
  async klang(ziel) {
    const wer = this.wer
    if (!wer) return { einstellungen: this.aenderungen }
    const [e, g, wieder] = await Promise.all(['einstellungen', 'geraet', ...(ziel.fortsetzen ? [ziel.art] : [])]
      .map(k => this.lies(k, wer.id).catch(() => null)))
    return { einstellungen: { ...fuege(g, e), ...this.aenderungen }, wieder }
  }
}
