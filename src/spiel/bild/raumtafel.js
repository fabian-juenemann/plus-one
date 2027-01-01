import { lebt } from '../kern/leben.js'
import { JE_SEITE } from '../kern/raumwechsel.js'
import { RAEUME } from '../raumliste.js'
/** Die Räume in der Pause: ein Streifen aus Bildern mit Zahl und Namen über der Tafel. Er ändert sich nur beim Auf- und Zugehen, dazwischen kostet er nichts. */
const NAME = "position:absolute;left:0;right:0;top:9vh;margin:0;text-align:center;font:600 64px/1.1 'Segoe UI',sans-serif;color:#ece6dc"
/** Nur append und style: Mehr kennt das nachgebaute Fenster der Tests nicht. */
const mach = (art, stil, text) => { const e = document.createElement(art); e.style.cssText = stil; if (text != null) e.textContent = text; return e }

/** Nur die vier geschützten Räume und der Vergleich behalten ihr Foto am Vorhang. */
const dahinter = (e, raum) => { const b = mach('img', 'position:absolute;left:-3%;top:-3%;width:106%;height:106%;object-fit:cover;filter:brightness(.34) blur(7px);opacity:0;transition:opacity .3s;z-index:-1'); b.alt = ''; b.onload = () => { b.style.opacity = 1 }; b.src = '/anfang/orte/' + raum + '.webp'; e.append(b); return b }
let hinten = null

/** Der Name des Raums, während er lädt. Steht an derselben Stelle wie eben auf dem Vorhang, der Wechsel der Seite ist darum kaum zu sehen. */
export function ansage(name) { const w = document.getElementById('warten'); if (!w || !name || w.hidden) return; let b = w.querySelector('b'); if (!b) w.append(b = mach('b', NAME)); if (b.textContent === name) return; b.textContent = name; hinten?.remove(); const r = RAEUME.find(x => x.name === name || x.nameEn === name); hinten = r && !lebt(r.raum) ? dahinter(w, r.raum) : null }

export class Raumtafel {
  /** @param {{eltern:HTMLElement, liste:{raum:string, name:string}[], bilder?:string}} o eltern: die Bühne mit 1920 mal 1200 */
  constructor({ eltern, liste, bilder = '/anfang/orte/', sprache = 'de' }) {
    const en = sprache === 'en'
    this.offen = false; this.laeuft = undefined; this.kacheln = new Map(); this.vorhang = null
    const k = this.kasten = mach('div', 'position:absolute;left:60px;top:26px;width:1800px;pointer-events:none;opacity:0;transition:opacity .25s;font-family:Tafel,sans-serif;color:#ece6dc'); k.id = 'raeume'
    const kopf = 'position:absolute;top:0;font-size:24px;font-weight:600;background:#0a0807cc;padding:6px 14px;border-radius:4px'; k.append(mach('div', kopf + ';left:0', (en ? 'Choose a floor by number' : 'Raum mit Zahl wechseln')), mach('div', kopf + ';right:0', (liste.length > JE_SEITE ? (en ? '0 for more floors · ' : '0 für mehr Räume · ') : '') + (en ? 'Esc to go back' : 'Esc zurück')))
    const breit = Math.min(liste.length, JE_SEITE); this.seiten = Array.from({ length: Math.ceil(liste.length / JE_SEITE) }, (_, s) => { const e = mach('div', `position:absolute;left:0;top:58px;width:1800px;height:186px;display:${s ? 'none' : 'grid'};grid-template-columns:repeat(${breit},1fr);gap:14px`); k.append(e); return e })
    liste.forEach(({ raum, name, zurueck }, i) => {
      const r = mach('div', 'position:relative;overflow:hidden;border-radius:8px;background:#14110e;box-shadow:0 0 0 2px #0a0807'), b = mach('img', 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.55)'); b.alt = ''
      r.append(b, mach('div', 'position:absolute;inset:40% 0 0;background:linear-gradient(#07060500,#070605e8 75%)'), mach('div', 'position:absolute;left:12px;top:12px;width:72px;height:72px;display:grid;place-items:center;font-size:52px;font-weight:640;background:#ece6dc;color:#14110e;border-radius:8px', i % JE_SEITE + 1), mach('div', `position:absolute;left:14px;bottom:10px;font-size:${liste.length > 7 ? 25 : 31}px;font-weight:600`, name))
      if (zurueck) r.append(mach('div', 'position:absolute;left:8px;right:8px;bottom:47px;font-size:18px;text-align:center;background:#f0b45a;color:#14110e;padding:4px 0;border-radius:4px', (en ? 'back to your night' : 'zurück zur Nacht')))
      const hier = mach('div', 'position:absolute;right:10px;top:12px;font-size:22px;font-weight:600;background:#f0b45a;color:#14110e;padding:3px 10px;border-radius:5px;display:none', (en ? 'here' : 'hier')); r.append(hier); this.seiten[Math.floor(i / JE_SEITE)].append(r); this.kacheln.set(raum, { r, b, hier, seite: Math.floor(i / JE_SEITE), foto: bilder + raum + '.webp' })
    }); eltern.append(k)
  }
  /** In jedem Bild rufen. laeuft: Dieser Raum ist markiert, unterwegs keiner. seite: die Seite, auf der die Zahlen gerade gelten. */
  zeige(an, laeuft, seite = 0) {
    if (an && laeuft !== this.laeuft) { this.laeuft = laeuft; for (const [raum, { r, b, hier }] of this.kacheln) { const da = raum === laeuft; hier.style.display = da ? 'block' : 'none'; r.style.boxShadow = da ? '0 0 0 5px #f0b45a' : '0 0 0 2px #0a0807'; b.style.filter = `brightness(${da ? .85 : .55})` } }
    if (an !== this.offen) { this.offen = an; this.kasten.style.opacity = an ? 1 : 0; if (an) this.blaettere(seite) }
  }
  /** Mehr als neun Räume: Die Null zeigt die nächsten. */
  blaettere(seite) {
    this.seiten.forEach((e, s) => { e.style.display = s === seite ? 'grid' : 'none' })
    // Erst die tatsächlich geöffnete Seite anfordern, jede Kachel höchstens einmal.
    if (this.offen) for (const k of this.kacheln.values()) {
      if (k.seite !== seite || !k.foto) continue
      k.b.src = k.foto
      k.foto = null
    }
  }
  /** Die Zahl hat gewirkt: Es wird dunkel, und der Name des neuen Raums steht da. null: doch nicht. */
  geht(r) {
    const alt = this.vorhang; this.vorhang = null; if (alt) alt.remove(); if (!r) return
    const v = this.vorhang = mach('div', 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .22s;z-index:3'); v.append(mach('p', NAME, r.name)); if (!lebt(r.raum)) dahinter(v, r.raum); document.body.append(v); v.getBoundingClientRect(); v.style.opacity = 1
  }
}
