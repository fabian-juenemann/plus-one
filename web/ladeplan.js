/** Eine Uhr für Bild, Leute und Ton. Alle Zeiten in ms.
 * Ein Schritt gibt die Kontrolle synchron zurück. Auf Netz, Decoder
 * und Shader wird außerhalb des Bildbudgets gewartet.
 */
export const WEITER = Symbol('noch ein Stück')
export const VORNE = 0, RAUM = 1, SPAETER = 2
const jetzt = () => performance.now()
const MAX_LOG = 65536
function mitschrieb() {
  if (typeof window === 'undefined' || new URLSearchParams(window.location?.search).get('ladelog') !== '1') return null
  return window.ladelog ??= []
}

/** Höchstens 1,2 ms, nach einem langen Bild deutlich weniger.
 * Verbrauch wird dem nächsten Bild angerechnet. Nach einer Pause
 * gibt es keinen angesparten Schub. */
export function rahmen(abstand) {
  return abstand > 23 ? .28 : abstand > 16 ? .58 : 1.2
}

const aktiv889=new URLSearchParams(globalThis.location?.search).get('deck889')!=='0'
function frist889(name,rang,kosten,bytes,upload){
  if(upload||typeof name!=='string')return 0
  if(rang===VORNE&&kosten===.15&&Number.isSafeInteger(bytes)&&bytes>0&&bytes<=16777216&&
     /^Decoder\/[a-zA-Z0-9_-]{1,120}\/mix$/.test(name))return 2500
  if(rang!==RAUM||!(kosten>0&&kosten<=.08))return 0
  const m=/^(Anfrage|Strom)\/(.*)\/ton\/stuecke\/[a-zA-Z0-9_-]{1,120}\/mix\.(bin|ogg)$/.exec(name)
  return m&&(!m[2]||m[2]===globalThis.location?.origin)?1000:0
}
export class Ladeplan {
  deck889=new Map()
  verdeckt889=null
  _sicht889=()=>{
    if(this.seite?.hidden){
      this.verdeckt889??=this.uhr()
    }else if(this.verdeckt889!=null){
      const pause=Math.max(0,this.uhr()-this.verdeckt889)
      for(const e of this.deck889.values())e.ab+=pause
      this.verdeckt889=null
    }
  }
  _ersatz889(start,rest){
    for(const e of this.deck889.values()){
      if(e.ab<=start&&(e.a.signal.aborted||e.a.kosten<=rest+1e-8))return e
    }
  }
  constructor({ uhr = jetzt, auto = true, log = mitschrieb(), ziel = .18, seite = globalThis.document } = {}) {
    this.uhr = uhr
    this.auto = auto
    this.log = log
    this.ziel = ziel
    this.seite = seite
    this.reihen = [[], [], []]
    this.bildNr = 0
    this.rest = 0
    this.vorher = null
    this.offen = 0
    this.ende = new AbortController()
    this.signal = this.ende.signal
    this._ruf = zeit => { this._wartet = null; this.bild(zeit) }
    this._sicht = () => {
      this.vorher = this.anzeigeAlt = null
      this.rest = 0
      if (this.seite.hidden) this._stop()
      else this._wecke()
    }
    if(aktiv889)seite?.addEventListener?.('visibilitychange',this._sicht889)
    if (auto) seite?.addEventListener?.('visibilitychange', this._sicht)
  }

  _wecke() {
    if (!this.auto || this._wartet != null || !this.offen || this.seite?.hidden || this.signal.aborted) return
    this._wartet = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(this._ruf) : setTimeout(() => this._ruf(this.uhr()), 16)
  }
  _stop() {
    if (this._wartet != null) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this._wartet)
      else clearTimeout(this._wartet)
    }
    this._wartet = null
  }
  /** Die echte Anzeige läuft auch in den Lücken zwischen Dateien.
   * Eine Lücke bei einem aktiven Lader ist noch kein Ursachenbeweis. */
  beginn(id) {
    if (!this.log) return
    this.anzeigeAlt = null
    const l = this.log.raeume ??= []
    if (l.length >= 128) l.shift()
    this.profil = { id, ab: this.uhr(), bilder: 0, luecken33: 0, maxAbstand: 0,
      maxMainMs: 0, mainMs: 0, uploadMs: 0, gesendetMB: 0, mittelMs: 0, zuLang: 0, ladetakte: 0, taktMs: 0 }
    l.push(this.profil)
  }
  anzeige(zeit) {
    const p = this.profil
    if (!p || this.seite?.hidden || zeit === this.anzeigeAlt) return
    p.bilder++
    if (this.anzeigeAlt != null) {
      const ms = zeit - this.anzeigeAlt
      if (ms > p.maxAbstand) p.maxAbstand = ms
      if (ms > 33) {
        p.luecken33++
        this.notiere('Anzeigelücke', 0, 0, 0, { abstand: ms, zeit })
      }
    }
    this.anzeigeAlt = zeit
  }
  abgeschlossen(id, fehler) {
    const p = this.profil
    if (!p || p.id !== id) return
    p.bis = this.uhr()
    p.mittelMs = p.bilder ? p.mainMs / p.bilder : null
    p.mittelAktivMs = p.ladetakte ? p.taktMs / p.ladetakte : null
    if (fehler) p.fehler = fehler.message
    this.notiere('Bilanz/' + id, 0, 0, 0, { bilanz: p })
    this.profil = null
  }
  /** Bereits angefangene, unteilbare Übergaben tragen ihre
   * wirkliche Zeit. Asynchrones Warten darf hier nie hinein. */
  buche(name, ab, bytes = 0) {
    const ms = this.uhr() - ab
    if (!this.imSchritt) {
      this.rest -= ms
      if (this.profil) {
        this.profil.mainMs += ms
        this.profil.maxMainMs = Math.max(this.profil.maxMainMs, ms)
      }
    }
    this.notiere(name, bytes, ms)
  }
  /** Im Log ist uploadMs ein Teil von mainMs. Keine GPU-Wartezeit.
   * Eine fortlaufende Nummer macht auch einen Umlauf erkennbar. */
  notiere(name, bytes = 0, mainMs = 0, uploadMs = 0, mehr) {
    const l = this.log
    if (!l) return
    const nr = l.folge = (l.folge ?? 0) + 1
    l[(nr - 1) % MAX_LOG] = { nr, zeit: this.uhr(), bild: this.bildNr, raum: this.profil?.id, name, mb: bytes / 1e6, mainMs, uploadMs, ...mehr }
  }
  /** kosten ist eine Reservierung, abgerechnet wird die echte Zeit.
   * WEITER setzt denselben Auftrag mit demselben Puffer fort. */
  schritt(name, fn, { rang = RAUM, kosten = .08, bytes = 0, upload = false, signal = this.signal } = {}) {
    if (signal.aborted || this.signal.aborted) return Promise.reject(signal.reason ?? this.signal.reason)
    return new Promise((ja, nein) => {
      this.reihen[rang].push({ name, fn, kosten, minimum: kosten, bytes, upload, signal, ja, nein, ab: this.bildNr })
      const frist=aktiv889&&frist889(name,rang,kosten,bytes,upload)
      if(frist){
        this._sicht889()
        const q=this.reihen[rang],a=q.at(-1)
        // Auch erst während der Pause bestellte Arbeit altert erst ab Rückkehr.
        this.deck889.set(a,{q,a,ab:(this.verdeckt889??this.uhr())+frist})
      }
      this.offen++
      this._wecke()
    })
  }
  _naechste() {
    let q
    for (const r of this.reihen) if (r.length && (!q || r[0].ab + 90 < q[0].ab)) q = r
    return q
  }
  /** Einmal je Anzeigebild, auch bei 30 gezeichneten Bildern/s.
   * Nicht vom Zimmerwechsel, Musik-Timer oder Tab-Timer antreiben. */
  bild(zeit) {
    if(this.deck889.size)this._sicht889()
    if (this.signal.aborted || this.seite?.hidden || !this.offen) return 0
    if (zeit === this.vorher) { this._wecke(); return 0 }
    const abstand = this.vorher == null ? 16.7 : zeit - this.vorher
    this.vorher = zeit
    this.bildNr++
    const grenze = rahmen(abstand)
    this.rest = Math.min(abstand > 100 ? grenze : 1.2, this.rest + this.ziel)
    const budget = Math.min(grenze, this.rest), start = this.uhr()
    let anzahl = 0
    // Auch bei grober Zeitauflösung höchstens zwei Sendungen.
    let sendungen = 0, uploadMs = 0, gesendet = 0
    while (this.offen && anzahl < 8) {
      let q=this._naechste(),a=q[0],index=0
      if(a.signal.aborted){
        this.deck889.delete(a)
        q.shift();this.offen--;a.nein(a.signal.reason);continue
      }
      let vor=this.uhr()
      // Schon der zweite Uhrenaufruf kostet Zeit. Eine Reservierung
      // von exakt der Rahmenlänge würde sonst ewig am Kopf stehen.
      const bedarf = Math.min(grenze * .9, a.kosten)
      if (vor - start + bedarf > budget + 1e-8 || a.upload && sendungen >= 2) {
        // Erst wenn der normale Schritt nicht passt, kann ein fälliger
        // Mix-Befehl den sonst leeren Bildtakt nutzen. Kein zweiter Vorschuss.
        if(anzahl||!this.deck889.size)break
        const rahmen889=Math.min(grenze,.26)
        const e=this._ersatz889(start,rahmen889-(vor-start))
        if(!e)break
        q=e.q;a=e.a;index=q.indexOf(a)
        if(a.signal.aborted){
          this.deck889.delete(a)
          q.splice(index,1);this.offen--;a.nein(a.signal.reason);continue
        }
        vor=this.uhr()
        if(vor-start+a.kosten>rahmen889+1e-8)break
      }
      this.deck889.delete(a)
      if(index)q.splice(index,1)
      else q.shift()
      this.offen--
      anzahl++
      if (a.upload) sendungen++
      let wert, fehler, gescheitert = false
      this.imSchritt = true
      try { wert = a.fn() } catch (e) { fehler = e; gescheitert = true }
      finally { this.imSchritt = false }
      const nach = this.uhr(), dauer = nach - vor
      if (this.log) {
        const bytes = typeof a.bytes === 'function' ? a.bytes() : a.bytes
        if (a.upload) { uploadMs += dauer; gesendet += bytes }
        this.notiere(a.name, bytes, dauer, a.upload ? dauer : 0,
          { budget, abstand, fehler: fehler?.message, ueber: nach - start > budget + 1e-8 })
        if (wert?.then) wert.then(() => this.notiere(a.name + '/fertig', 0, 0, 0, { warteMs: this.uhr() - nach }),
          e => this.notiere(a.name + '/Fehler', 0, 0, 0, { warteMs: this.uhr() - nach, fehler: e?.message }))
      }
      if (gescheitert) a.nein(fehler)
      else if (wert !== WEITER) a.ja(wert)
      else if (this.signal.aborted) a.nein(this.signal.reason)
      else {
        a.kosten = Math.max(a.minimum, a.kosten * .65, Math.min(dauer * 1.15, 1.2))
        a.ab = this.bildNr
        q.push(a)
        this.offen++
      }
      if (nach - start >= budget) break
    }
    const ms = this.uhr() - start
    this.rest -= ms
    if (this.log) {
      const ueber = anzahl > 0 && ms > budget + 1e-8
      this.notiere('Bild', gesendet, ms, uploadMs, { budget, abstand, anzahl, sendungen, ueber, rahmen: zeit })
      const p = this.profil
      if (p) {
        p.mainMs += ms
        p.ladetakte++
        p.taktMs += ms
        p.uploadMs += uploadMs
        p.gesendetMB += gesendet / 1e6
        if (ms > p.maxMainMs) p.maxMainMs = ms
        if (ueber) p.zuLang++
      }
    }
    this._wecke()
    return ms
  }
  dispose() {
    if (this.signal.aborted) return
    if (this.profil) this.abgeschlossen(this.profil.id, Error('Seite verlassen'))
    this.ende.abort()
    this.deck889.clear()
    this.seite?.removeEventListener?.('visibilitychange',this._sicht889)
    this.puffer?.clear()
    this._stop()
    this.seite?.removeEventListener?.('visibilitychange', this._sicht)
    for (const q of this.reihen) while (q.length) q.shift().nein(this.signal.reason)
    this.offen = 0
  }
}

/** Vor dem ersten sichtbaren Bild gibt es noch keinen Bildtakt. */
export function schritt(plan, name, fn, optionen) {
  if (plan) return plan.schritt(name, fn, optionen)
  let wert
  do { wert = fn() } while (wert === WEITER)
  return wert
}
