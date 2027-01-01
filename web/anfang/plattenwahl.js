import { plattenwahlStil } from './plattenwahl-stil.js'
import { RAEUME } from '../raumliste.js'

const texte = {
  de: {
    zurueck: 'Menü', sprache: 'Auf Englisch wechseln', titel: 'Erste Platte', weiter: 'Übernahme',
    los: 'Auflegen', nimm: 'Auswählen', ja: 'Ausgewählt', tasten: 'anhören', oder: 'oder',
    bereit: 'Anhören', laedt: 'Lädt', spielt: 'Stopp', ende: 'Noch mal', fehler: 'Neu versuchen', stumm: 'Stumm',
    live: { laedt: 'Vorschau lädt', spielt: 'Jetzt zu hören', ende: 'Vorschau beendet',
      stumm: 'Ton ist aus', fehler: 'Vorschau nicht verfügbar', bereit: 'Ausgewählt' }
  },
  en: {
    zurueck: 'Menu', sprache: 'Switch to German', titel: 'First record', weiter: 'Taking over',
    los: 'Play set', nimm: 'Select', ja: 'Selected', tasten: 'to preview', oder: 'or',
    bereit: 'Preview', laedt: 'Loading', spielt: 'Stop', ende: 'Replay', fehler: 'Try again', stumm: 'Muted',
    live: { laedt: 'Loading preview', spielt: 'Now playing', ende: 'Preview ended',
      stumm: 'Sound is muted', fehler: 'Preview unavailable', bereit: 'Selected' }
  }
}

function eintrag(katalog, auswahl) {
  const titel = (katalog?.stuecke ?? katalog)?.find?.(s => s.id === auswahl?.id)
  const bpm = titel?.spieltempo ?? titel?.bpm
  if (!titel?.titel || !titel.kuenstler || !(Number.isFinite(bpm) && bpm > 0) ||
      !auswahl?.de || !auswahl.en || !Number.isInteger(auswahl.takt) || auswahl.takt < 0)
    throw new RangeError('Platte fehlt im Katalog')
  return { auswahl, titel: titel.titel, kuenstler: titel.kuenstler, bpm }
}

const seiten = ['a', 'b']
const karte = seite => `
  <div class="pw-huelle" data-seite="${seite}">
    <button type="button" class="pw-wahl" data-wahl="${seite}">
      <span class="pw-vinyl" aria-hidden="true"><span>${seite.toUpperCase()}</span></span>
      <span class="pw-track">
        <span class="pw-tempo"></span>
        <strong class="pw-titel"></strong>
        <span class="pw-artist"></span>
        <span class="pw-farbe"></span>
      </span>
      <span class="pw-wert"></span>
    </button>
    <button type="button" class="pw-hoer" data-hoeren="${seite}">
      <kbd>${seite.toUpperCase()}</kbd><i aria-hidden="true"></i><span></span>
    </button>
  </div>`

// Das Dialogfenster hält nur die aktuelle Markierung. Die Vorschau gehört
// dem Vorraum und die gewählte Katalog-ID erst dem bestätigten Auftritt.
export async function plattenwahl({ paar, katalog, sprache = 'de', wechsel, weiter = false, probe, signal, seite871 = 'a' }) {
  if (signal?.aborted) return { zurueck: true }
  const raum = paar?.raum
  const ort = RAEUME.find(o => o.raum === raum)
  const frage = weiter ? paar?.weiter : paar?.frage
  if (!ort || !frage?.de || !frage.en || paar.a?.id === paar.b?.id)
    throw new RangeError('Kein Plattenpaar für diesen Raum')
  const platten = { a: eintrag(katalog, paar.a), b: eintrag(katalog, paar.b) }
  const vorher = document.activeElement
  const stil = document.createElement('style'), dialog = document.createElement('dialog')
  stil.textContent = plattenwahlStil
  dialog.dataset.plattenwahl = ''
  dialog.dataset.raum = raum
  dialog.dataset.weiter = weiter ? 'ja' : 'nein'
  dialog.setAttribute('aria-labelledby', 'pw-frage')
  dialog.setAttribute('aria-describedby', 'pw-hilfe')
  dialog.innerHTML = `
    <div class="pw-rahmen">
      <img class="pw-foto" alt="" draggable="false">
      <div class="pw-innen">
        <header>
          <button type="button" data-zurueck aria-keyshortcuts="Escape"><kbd>Esc</kbd> <span></span></button>
          <button type="button" data-sprache aria-keyshortcuts="F2"><span></span> <kbd>F2</kbd></button>
        </header>
        <div class="pw-kopf">
          <div class="pw-ort"><strong></strong><span></span></div>
          <h1 id="pw-frage" tabindex="-1" autofocus></h1>
        </div>
        <div class="pw-paar" role="group" aria-labelledby="pw-frage">${seiten.map(karte).join('')}</div>
        <footer>
          <div id="pw-hilfe">
            <kbd>A</kbd><kbd>B</kbd> <span></span> <kbd>←</kbd><kbd>→</kbd> <strong></strong>
          </div>
          <button type="button" data-auflegen aria-keyshortcuts="Enter"><span></span><kbd>Enter</kbd></button>
        </footer>
        <div class="pw-live" role="status" aria-live="polite" aria-atomic="true"></div>
      </div>
    </div>`
  const finde = s => dialog.querySelector(s)
  const fragezeile = finde('h1'), zurueck = finde('[data-zurueck]'), schalter = finde('[data-sprache]')
  const los = finde('[data-auflegen]'), meldung = finde('.pw-live')
  const foto = finde('.pw-foto')
  foto.onerror = () => { foto.hidden = true }
  foto.src = '/anfang/orte/' + raum + '.webp'
  let lang = sprache === 'en' ? 'en' : 'de', aktiv = raum === 'barn' && !weiter && seite871 === 'b' ? 'b' : 'a', status = 'bereit', fertig = false, aufruf = 0
  const knoepfe = {}
  for (const seite of seiten) {
    const huelle = finde('[data-seite="' + seite + '"]')
    const wahl = huelle.querySelector('.pw-wahl'), ton = huelle.querySelector('.pw-hoer')
    const p = platten[seite]
    huelle.querySelector('.pw-titel').textContent = p.titel
    huelle.querySelector('.pw-artist').textContent = p.kuenstler
    ton.setAttribute('aria-keyshortcuts', seite === 'a' ? 'A ArrowLeft' : 'B ArrowRight')
    wahl.onclick = () => { if (aktiv !== seite) { stopp(); aktiv = seite; zeige() } }
    ton.onclick = e => {
      hoere(seite)
      if (e.detail) wahl.focus({ preventScroll: true })
    }
    knoepfe[seite] = { huelle, wahl, ton }
  }
  function zeige() {
    const t = texte[lang]
    dialog.dataset.auswahl = aktiv
    dialog.dataset.ton = status
    for (const seite of seiten) {
      const { huelle, wahl, ton } = knoepfe[seite]
      const an = seite === aktiv, zustand = an ? status : 'bereit'
      const p = platten[seite]
      const name = seite.toUpperCase() + ' · ' + p.titel + ' · ' + p.kuenstler
      const tempo = p.bpm.toLocaleString(lang, { maximumFractionDigits: 2 }) + ' BPM'
      huelle.dataset.aktiv = an ? 'ja' : 'nein'
      huelle.dataset.ton = zustand
      huelle.querySelector('.pw-tempo').textContent = tempo
      huelle.querySelector('.pw-farbe').textContent = p.auswahl[lang]
      huelle.querySelector('.pw-wert').textContent = an ? t.ja : t.nimm
      wahl.setAttribute('aria-pressed', String(an))
      wahl.setAttribute('aria-label', [an ? t.ja : t.nimm, name, tempo, p.auswahl[lang]].join(' · '))
      ton.querySelector('span').textContent = t[zustand]
      ton.setAttribute('aria-label', t[zustand] + ' · ' + name)
    }
    const buchstabe = aktiv.toUpperCase()
    los.querySelector('span').textContent = t.los + ' · ' + buchstabe
    los.setAttribute('aria-label', t.los + ' · ' + buchstabe + ' · ' + platten[aktiv].titel)
    meldung.textContent = [t.live[status], buchstabe, platten[aktiv].titel].join(' · ')
  }
  function beschrifte() {
    const en = lang === 'en', t = texte[lang]
    dialog.lang = lang
    dialog.sprache2616?.()
    finde('.pw-ort strong').textContent = en ? ort.nameEn ?? ort.name : ort.name
    finde('.pw-ort span').textContent = weiter ? t.weiter : t.titel
    fragezeile.textContent = frage[lang]
    zurueck.querySelector('span').textContent = t.zurueck
    schalter.querySelector('span').textContent = en ? 'Deutsch' : 'English'
    schalter.setAttribute('aria-label', t.sprache + ' (F2)')
    finde('#pw-hilfe span').textContent = t.oder
    finde('#pw-hilfe strong').textContent = t.tasten
    zeige()
  }
  function stopp() {
    aufruf++
    status = 'bereit'
    try { probe?.stop() } catch { /* Die Auswahl bleibt auch ohne Vorschau möglich. */ }
  }
  function wechselSprache() {
    stopp()
    lang = lang === 'de' ? 'en' : 'de'
    beschrifte()
    wechsel?.(lang)
  }
  function tonmeldung(wert, id) {
    if (fertig || platten[aktiv].auswahl.id !== id || !['laedt', 'spielt'].includes(status)) return
    status = wert === 'abgebrochen' ? 'bereit' : Object.hasOwn(texte[lang].live, wert) ? wert : 'fehler'
    zeige()
  }
  async function hoere(seite) {
    const aus = aktiv === seite && ['laedt', 'spielt'].includes(status)
    stopp()
    aktiv = seite
    if (aus) return zeige()
    const nr = aufruf, platte = platten[seite].auswahl
    status = 'laedt'
    zeige()
    let ergebnis
    try { ergebnis = await probe?.spiele(platte) } catch { ergebnis = 'fehler' }
    if (!fertig && nr === aufruf && status === 'laedt') tonmeldung(ergebnis, platte.id)
  }
  return new Promise((resolve, reject) => {
    function abbauen() {
      fertig = true
      window.removeEventListener('keydown', taste, true)
      signal?.removeEventListener('abort', abbrechen)
      probe?.setzeWechsel?.(null)
      stopp()
      if (dialog.open) dialog.close()
      dialog.remove()
      stil.remove()
      if (vorher?.isConnected) vorher.focus?.({ preventScroll: true })
    }
    function ende(antwort) {
      if (fertig) return
      abbauen()
      resolve(antwort)
    }
    function abbrechen() { ende({ zurueck: true }) }
    function spielen() {
      const { id, takt } = platten[aktiv].auswahl
      ende({ seite: aktiv, id, takt })
    }
    function taste(e) {
      if (fertig || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.key === 'F5') return
      e.stopImmediatePropagation()
      if (dialog.seite2616?.(e)) return
      const k = e.key
      if (k === 'Tab') {
        const fokus = [...dialog.querySelectorAll('button')]
        const i = fokus.indexOf(document.activeElement)
        if (i < 0 || e.shiftKey && i === 0 || !e.shiftKey && i === fokus.length - 1) {
          e.preventDefault()
          fokus[e.shiftKey ? fokus.length - 1 : 0].focus()
        }
        return
      }
      const knopf = e.target?.closest?.('button')
      if (knopf && (k === ' ' || k === 'Enter' && !knopf.hasAttribute('data-wahl'))) {
        if (e.repeat) e.preventDefault()
        return
      }
      const seite = k === 'ArrowLeft' || k.toLowerCase() === 'a' ? 'a' :
        k === 'ArrowRight' || k.toLowerCase() === 'b' ? 'b' : ''
      if (!seite && !['F2', 'Escape', 'Enter', ' '].includes(k)) return
      e.preventDefault()
      if (e.repeat) return
      if (k === 'Escape') return abbrechen()
      if (k === 'F2') return wechselSprache()
      if (k === 'Enter') {
        if (knopf?.dataset.wahl && knopf.dataset.wahl !== aktiv) return knopf.click()
        return spielen()
      }
      hoere(seite || aktiv)
      knoepfe[aktiv].wahl.focus({ preventScroll: true })
    }
    try {
      zurueck.onclick = abbrechen
      schalter.onclick = e => {
        wechselSprache()
        if (e.detail) fragezeile.focus({ preventScroll: true })
      }
      los.onclick = spielen
      dialog.oncancel = e => { e.preventDefault(); abbrechen() }
      dialog.onclose = abbrechen
      document.head.append(stil)
      document.body.append(dialog)
      beschrifte()
      probe?.setzeWechsel?.(tonmeldung)
      window.addEventListener('keydown', taste, true)
      signal?.addEventListener('abort', abbrechen, { once: true })
      blaettern2616(dialog,paar,platten,s=>eintrag(katalog,s),stopp,()=>{aktiv="a";zeige()})
      dialog.showModal()
      fragezeile.focus({ preventScroll: true })
    } catch (e) { abbauen(); reject(e) }
  })
}

function blaettern2616(dialog,paar,platten,eintrag,stopp,zeige){
 const blatt=paar.blatt2616
 if(!blatt)return
 const b=document.createElement('button')
 b.type='button'
 b.dataset.weiter2616=''
 b.setAttribute('aria-keyshortcuts','PageDown PageUp')
 dialog.querySelector('header').insertBefore(b,dialog.querySelector('[data-sprache]'))
 const beschrifte=()=>{
  const text=dialog.lang==='en'?'More records':'Mehr Platten'
  b.textContent=text+' · '+(blatt.nr+1)+'/'+blatt.seiten.length
  b.setAttribute('aria-label',b.textContent)
 }
 function drehen(richtung){
  stopp()
  blatt.nr=(blatt.nr+richtung+blatt.seiten.length)%blatt.seiten.length
  blatt.aktiv=blatt.seiten[blatt.nr]
  for(const s of ['a','b']){
   const p=platten[s]=eintrag(blatt.aktiv[s])
   const seite=dialog.querySelector('[data-seite="'+s+'"]')
   seite.querySelector('.pw-titel').textContent=p.titel
   seite.querySelector('.pw-artist').textContent=p.kuenstler
  }
  beschrifte()
  zeige()
  dialog.querySelector('[data-seite="a"] .pw-wahl').focus({preventScroll:true})
 }
 b.onclick=()=>drehen(1)
 dialog.seite2616=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||!['PageDown','PageUp'].includes(e.key))return
  e.preventDefault()
  if(!e.repeat)drehen(e.key==='PageUp'?-1:1)
  return true
 }
 dialog.sprache2616=beschrifte
 beschrifte()
}
