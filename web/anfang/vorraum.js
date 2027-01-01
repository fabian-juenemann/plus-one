import { frei2942, setzeFrei2942, zurueck2942 } from '../kern/gastwerte.js'
let fokus2944 = true
const mit1585=new URLSearchParams(globalThis.location?.search??'').get('fokus1585')==='1'
import {lesestelle as marke448, seiten as bilder448} from './roman.js'
/** Eine Seite, ein Pult. Die Bühne kommt erst mit dem Entschluss.
 * Beim Auflegen bleiben weder Plakat noch Tastenfänger zurück. */
import { Menue } from './menue.js'
import { spielpakete } from './spielpaket.js'
import { kurstafel } from './kurstafel.js'
import { toncheck } from './toncheck.js'
import { toncheckklang } from './toncheckklang.js'
import { warmstart } from './warmstart.js'
import { plattenwahl } from './plattenwahl.js'
import { plattenpaare } from './plattenpaare.js'
import { plattenprobe } from './plattenprobe.js'
import { Auskunft } from './auskunft.js'
import { spielstand, standKnopf } from './sichern.js'
import { TITEL } from './druck.js'
import { erstellePlakatBuehne, renderPlakat, traum } from './plakatansicht.js'
import { archivblatt, erzaehle } from './geschichte.js'
import { lesezeichen } from './lesezeichen.js'
import { blattTon } from './comicton.js'
import { zeigeSammlung } from './sammlung.js'
import { sicher } from '../kern/koennen.js'
import { nachricht, westlichtOffen } from '../kern/nachtbuch.js'
import { kontext } from './bild.js'
import { uebersetzer } from './sprache.js'
import { abreissen, schalte, DAUER, tafel as schrift } from './wechsel.js'
import { frage, ersatz } from './frage.js'
import { liesLichtwahl } from '../kern/lichtwahl.js'
import { geraetesprache } from './geraetesprache.js'
import { STANDARD_SPRACHE, sprachschalter, text } from './sprache.js'

const naechstesBild = () => new Promise(f => requestAnimationFrame(f))
// Zwei Schritte bis zum Spielpaket, acht beim Aufbau, einer bis zur Blende.
// Der Balken zählt erledigte Schritte, die jeweilige Dauer ist unbekannt.
function ladeanzeige(el, m, plan, signal) {
  const { raum } = plan.ziel, en = m.sprache === 'en'
  const feld = document.createElement('section')
  feld.className = 'plakat-aufbau'
  feld.tabIndex = -1
  feld.dataset.foto = 'wartet'
  feld.setAttribute('aria-labelledby', 'aufbau-raum')
  feld.setAttribute('aria-describedby', 'aufbau-status')
  const ort = document.createElement('h2')
  ort.id = 'aufbau-raum'
  ort.textContent = m.raumtitel(raum) || raum
  const balken = document.createElement('progress')
  balken.max = 11
  balken.setAttribute('aria-label', en ? 'Loading progress' : 'Ladefortschritt')
  const status = document.createElement('p')
  status.id = 'aufbau-status'
  status.setAttribute('role', 'status')
  const esc = document.createElement('button')
  esc.type = 'button'
  esc.setAttribute('aria-keyshortcuts', 'Escape')
  esc.textContent = en ? 'Back to menu' : 'Zum Menü'
  feld.append(ort, balken, status, esc)
  el.dataset.raum = raum
  el.append(feld)
  let stand = -1, geduld
  const stopp = () => clearTimeout(geduld)
  // Die kleine Anzeige auf dem leeren Pult folgt den zehn Ladeschritten vor der Übergabe.
  // Sie gehört zum Ladefeld und verschwindet mit ihm, auch beim Abbruch.
  const kanaele = []
  function pultlicht() {
    if (raum === 'kisskat' || raum === 'waterbridge' || plan.abbruch || signal.aborted) return
    const anzeige = document.createElement('span')
    anzeige.className = 'plakat-pultlicht'
    anzeige.setAttribute('aria-hidden', 'true')
    for (let i = -5; i <= 5; i++) {
      const lampe = document.createElement('span')
      const abstand = Math.abs(i)
      if (abstand) {
        lampe.style.height = [0, 62, 94, 41, 58, 24][abstand] + '%'
        kanaele.push({ lampe, abstand })
      } else lampe.className = 'plakat-plus'
      anzeige.append(lampe)
    }
    feld.append(anzeige)
  }
  function schritt(n, de, englisch) {
    if (plan.abbruch || signal.aborted || !feld.parentNode || n <= stand) return
    stand = balken.value = n
    for (const { lampe, abstand } of kanaele) {
      const rest = n - 2 * abstand
      lampe.style.opacity = rest >= 0 ? '1' : rest === -1 ? '.58' : '.2'
    }
    stopp()
    if (n < 11) geduld = setTimeout(() => {
      if (!plan.abbruch && !signal.aborted && feld.isConnected && !feld.hidden)
        {
          if (stand !== n || status.textContent !== text) return
          if ((n === 6 || n === 7) && !plan.paketFehlt && !esc.disabled && esc.isConnected &&
              esc.getAttribute("aria-disabled") !== "true" && plan.grafik887?.(n)) {
            const hinweis = n === 6
              ? (en ? "Your set is still loading. You can wait here or return to the menu."
                  : "Dein Set lädt noch. Du kannst hier warten oder zum Menü zurück.")
              : en ? "Preparing the stage. Esc returns to the menu."
              : "Die Bühne wird vorbereitet. Esc führt zurück ins Menü."
            status.textContent = hinweis
            plan.ende887 = () => {
              plan.ende887 = null
              if (!signal.aborted && !plan.abbruch && feld.isConnected && stand === n &&
                  status.textContent === hinweis) status.textContent = text
            }
            return
          }
          status.textContent = n === 1 ? (en ? 'Still loading. Press F5 to reload the page.' : 'Lädt noch. Mit F5 die Seite neu laden.') : en ? 'Still loading. Retry from the menu.' : 'Lädt noch. Neuer Versuch im Menü.'
        }
    }, 15000)
    balken.setAttribute('aria-valuetext', n + (en ? ' of 11 steps complete' : ' von 11 Schritten abgeschlossen'))
    const text = en ? englisch : de
    if (status.textContent !== text) status.textContent = text
  }
  function abbrechen() {
    if (plan.abbruch) return
    plan.abbruch = true
    stopp()
    esc.setAttribute('aria-disabled', 'true')
    status.textContent = en ? 'Returning to menu' : 'Zurück zum Menü'
    plan.umdrehen?.()
  }
  esc.onclick = abbrechen
  schritt(0, 'Raum wird geöffnet', 'Opening the room')
  feld.focus({ preventScroll: true })
  return {
    feld, esc, abbrechen, schritt, stopp, pultlicht,
    fortschritt(fertig, gesamt, daten) {
      if (gesamt !== 8 || !Number.isInteger(fertig) || fertig < 0 || fertig > gesamt) return
      if (fertig === gesamt) schritt(10, 'Warten auf den Einsatz', 'Waiting for the cue')
      else if (daten?.phase === 'pruefen') schritt(2 + fertig, 'Set wird vorbereitet', 'Preparing your set')
      else schritt(2 + fertig, 'Licht und Ton werden geladen', 'Loading lights and sound')
    }
  }
}
const bild = (raum, leer = false) => {
  const b = new Image()
  b.alt = ''
  b.src = '/anfang/' + (leer ? 'leer/' + raum + '.webp' : 'orte/' + raum + '.webp')
  return b
}
const geladen = b => b.decode().then(() => true, () => false)
// Nur das Zwischenbild hält den Einlass auf. Das Foto im Menü darf
// auch bei einer langsamen Antwort noch erscheinen.
export async function uebergangsbild(b) {
  let timer
  try {
    return await Promise.race([
      geladen(b),
      new Promise(fertig => { timer = setTimeout(() => fertig(false), 3500) })
    ])
  } finally { clearTimeout(timer) }
}
const stelle = (eltern, tag, stil) => {
  const e = document.createElement(tag)
  e.style.cssText = 'position:absolute;inset:0;' + stil
  eltern.append(e)
  return e
}
// Spielpaket richtet sich weiter nach physischer Belegung und Spieltext-Einstellung.
const form = m => m.v.layout + '/' + m.v.sprache
const pakete = spielpakete(async (m, eintritt) => {
  globalThis.eintritt = eintritt
  const normal = await import('/dist/spiel.js')
  // Bei einem anderen Layout müssen auch die bereits ausgewerteten
  // Tastentabellen wechseln. Nur dieses Modulpaket hat eine neue Adresse.
  const bau = normal.belegung() === form(m) ? normal : await import('/belegung/' + form(m) + '/dist/spiel.js')
  return bau
})
const angeschaut = m => {
  const o = m.marke, r = m.raum, art = m.seite === 'start' ? o.id : m.seite
  // Zum ersten Abend hinter der Scheune gehören im Menü, in der Probe und auf dem ersten
  // Blatt dieselben acht Takte. Das freie Spiel behält seine eigene Wahl.
  if (r === 'barn' && (art === 'tutorial' || art === 'soundcheck') && m.erstesSet) return m.weiter
  if (art === 'weiter' || !o?.raum) return m.weiter
  if (m.stand[art]?.raum === r) return { ...m.stand[art], art, fortsetzen: true }
  return { raum: r, art }
}
const wort = (m, was) => {
  if (was.auf) return m.auf(was.auf, { blatt: was.blatt })
  if (was.idMarke) return m.markieren(was.idMarke)
  if (was.id) return m.klick(was.id, was.d)
  return m.taste(was.taste, was)
}
// Die erste Taste gehört dem Pult im Matsch.
const einstiegZiel = m => ({
  art: 'auftritt', raum: 'barn', adresse: '/?auftritt=barn',
  leicht: true, einstieg: true, neu: m.stand.geuebt, fortsetzen: !m.stand.geuebt && m.stand.auftritt?.raum === 'barn'
})

// Der Browser entscheidet über Vollbild. Keine Tastatursperre und keine automatische Aktivierung.
function bewahreBildschirmtasten(win, doc) {
  const feld = Symbol.for('plus-one.bildschirmtasten')
  if (win[feld]) return
  win[feld] = true
  let verlassen = false
  win.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    if (e.key === 'F11') {
      // Das Betriebssystem behält seine übliche F11-Funktion.
      e.stopImmediatePropagation()
      return
    }
    if (e.key !== 'Escape') return
    if (!e.repeat) verlassen = false
    const ganz = doc.fullscreenElement === doc.documentElement
    if (!ganz && !verlassen) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (ganz && !verlassen) {
      verlassen = true
      Promise.resolve(doc.exitFullscreen()).catch(() => { verlassen = false })
    }
  }, true)
  win.addEventListener('keyup', e => { if (e.key === 'Escape') verlassen = false }, true)
  win.addEventListener('blur', () => { verlassen = false })
}

function bildschirmknopf(plakat, an, sprache, bereit, zurueck) {
  const doc = plakat.el.ownerDocument
  const win = doc.defaultView
  const wurzel = doc.documentElement
  const moeglich = () => doc.fullscreenEnabled !== false &&
    typeof wurzel.requestFullscreen === 'function' && typeof doc.exitFullscreen === 'function'
  const gross = () => doc.fullscreenElement === wurzel
  const b = doc.createElement('button')
  b.id = 'vollbild'
  b.type = 'button'
  const ns = 'http://www.w3.org/2000/svg'
  const bild = doc.createElementNS(ns,'svg')
  bild.setAttribute('viewBox','0 0 24 24')
  bild.setAttribute('aria-hidden','true')
  bild.setAttribute('focusable','false')
  const ecken = doc.createElementNS(ns,'path')
  bild.append(ecken)
  const name = doc.createElement('span')
  const hilfe = doc.createElement('span')
  hilfe.className = 'plakat-vollbildhilfe'
  hilfe.setAttribute('role','status')
  hilfe.hidden = true
  b.append(bild,name)
  plakat.werkzeug.append(b,hilfe)
  let timer, wechselt = false

  const aktualisiere = () => {
    const en = sprache() === 'en'
    const an = gross()
    const label = en ? 'Fullscreen' : 'Vollbild'
    b.setAttribute('aria-label',label)
    b.setAttribute('aria-pressed',String(an))
    b.setAttribute('aria-keyshortcuts','Alt+Enter')
    b.title = (an ? (en ? 'Exit fullscreen' : 'Vollbild verlassen') : label) +
      (en ? ' (Alt+Enter)' : ' (Alt+Eingabe)')
    ecken.setAttribute('d',an
      ? 'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6'
      : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6')
    name.textContent = label
    hilfe.hidden = true
  }
  function hinweis() {
    if (!b.isConnected) return
    clearTimeout(timer)
    const en = sprache() === 'en'
    hilfe.textContent = en ? 'Use fullscreen in your browser menu.' : 'Nutze Vollbild im Browsermenü.'
    hilfe.hidden = false
    timer = setTimeout(() => { hilfe.hidden = true }, 4300)
  }
  async function schalte() {
    if (wechselt || !bereit()) return
    if (!moeglich()) { hinweis(); return }
    wechselt = true
    try {
      if (gross()) await doc.exitFullscreen()
      else await wurzel.requestFullscreen()
      aktualisiere()
    } catch { hinweis() }
    finally { wechselt = false }
  }
  an(doc,'fullscreenchange',aktualisiere)
  an(doc,'fullscreenerror',hinweis)
  an(b,'click',e => {
    e.stopPropagation()
    void schalte()
    if (e.detail && b === doc.activeElement) zurueck()
  })
  function taste(e) {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.shiftKey) return false
    const direkt = e.altKey && e.key === 'Enter'
    const fokus = !e.altKey && e.target === b && (e.key === 'Enter' || e.key === ' ')
    if (!direkt && !fokus) return false
    e.stopImmediatePropagation()
    e.preventDefault()
    if (!e.repeat && bereit()) void schalte()
    return true
  }
  bewahreBildschirmtasten(win,doc)
  aktualisiere()
  return { taste, aktualisiere, knopf: b }
}

function ladehilfe188(m, a, paket, ziel, ut) {
  const en = m.sprache === 'en'
  const titel = paket
    ? en ? 'Part of the game couldn’t load.' : 'Ein Teil des Spiels konnte nicht geladen werden.'
    : ut('fehler.raumNichtBereit')
  if (m.frei2944) return [titel, en ? 'Select the room again. Reloading ends this free session.' : 'Wähle den Raum erneut. Neuladen beendet dieses freie Spiel.']
  if (a.ohneStand) return [titel, ut('fehler.ohneSpeichern')]
  if (a.fehler) return [titel, en
    ? 'Before reloading, check your save with F8 in the main menu.'
    : 'Prüfe vor dem Neuladen im Hauptmenü mit F8 deinen Spielstand.']
  if (paket) return [titel, en
    ? 'Check your connection and reload this page in the same browser profile.'
    : 'Prüfe die Verbindung und lade die Seite im selben Browserprofil neu.']
  if (m.seite === 'spieler') return [titel, en
    ? 'Choose your profile again.' : 'Wähle dein Profil erneut.']
  // „Weiter“ kann auch einen neuen Abend beginnen. Nur den passenden Auftritt nennen.
  if (m.seite === 'start' && ziel?.art === 'auftritt' && ziel.raum && ziel.gast && ziel.gast === a.wer?.id) {
    const w = m.weiter
    const erst = m.liste[0]
    if (erst?.modus2943 === 'story' && !erst.gesperrt &&
        (erst.id === 'weiter' && ziel.fortsetzen && w.fortsetzen && w.art === ziel.art && w.raum === ziel.raum ||
         erst.id === 'tutorial' && ziel.raum === 'barn' && m.erstesSet)) return [titel, en
      ? 'Choose Story mode. If you restart, use the same browser profile.'
      : 'Wähle „Story-Modus“. Nutze beim Neustart dasselbe Browserprofil.']
    const sichtbar = (id, name) => m.liste.some(z => z.id === id && !z.gesperrt && z.text === ut(name))
    if (ziel.fortsetzen && w.fortsetzen && w.art === ziel.art && w.raum === ziel.raum &&
        sichtbar('weiter', 'start.weiter')) return [titel, en
      ? 'Choose Continue. If you restart, use the same browser profile.'
      : 'Wähle „Weiter“. Nutze beim Neustart dasselbe Browserprofil.']
    if (ziel.raum === 'barn' && m.erstesSet && sichtbar('tutorial', 'start.erstesSet')) return [titel, en
      ? 'Choose First set. If you restart, use the same browser profile.'
      : 'Wähle „Erstes Set“. Nutze beim Neustart dasselbe Browserprofil.']
  }
  return [titel, en ? 'If you restart, use the same browser profile.'
    : 'Nutze beim Neustart dasselbe Browserprofil.']
}

let ziel188
let raumfehlerOffen = false
let gesehen2945=false

const stil2945="\n#licht2945 {\n  --papier:#fff4db;--akzent:#ffbf7d;--weich:#ace9d7;--rand:#60564d;\n  inset:0;margin:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;\n  box-sizing:border-box;overflow:auto;overscroll-behavior:contain;color-scheme:dark;\n  color:var(--papier);cursor:auto;border:0;background:#141411;\n  background:radial-gradient(ellipse at 86% 0%, #482b20 0,transparent 58%),#121310;\n  font:500 clamp(16px,1.35vw,22px)/1.44 \"Helvetica Neue\",Arial,sans-serif;\n}\n#licht2945::backdrop{background:#121310}\n#licht2945 [hidden]{display:none!important}\n#licht2945 *{box-sizing:border-box;animation:none;transition:none}\n#licht2945 :is(h1,h2,p){margin:0;text-wrap:pretty}\n#licht2945 :is(a,button){font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}\n#licht2945 button{border:1px solid var(--rand);border-radius:3px;padding:.47em .78em;background:#211f1a;min-height:44px}\n#licht2945 button:hover:not(:disabled){border-color:var(--papier)}\n#licht2945 button:disabled{opacity:.6;cursor:wait}\n#licht2945 :is(button,a):focus-visible{outline:3px solid #fff;outline-offset:4px}\n#licht2945 h1:focus{outline:none}\n#licht2945 .blatt{display:flex;flex-direction:column;justify-content:safe center;gap:clamp(16px,3vh,39px);\n  max-width:57em;min-height:100%;margin:auto;padding:clamp(18px,4.2vw,58px)}\n#licht2945 .reihe{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}\n#licht2945 .marke{display:flex;align-items:center;font-size:1.55em;letter-spacing:-.065em;font-weight:900;line-height:1}\n\n#licht2945 .sprachen{display:flex;gap:9px}\n#licht2945 [aria-pressed=true]:not(.wahl){background:var(--papier);color:#171712}\n#licht2945 .nummer{font:650 .83em/1.35 Consolas,monospace;text-transform:uppercase;letter-spacing:.11em;color:var(--akzent)}\n#licht2945 h1{font-size:clamp(2rem,min(6.7vw,9vh),4.8rem);letter-spacing:-.058em;line-height:1.02;\n  font-weight:800;margin:.19em 0 .28em;overflow-wrap:anywhere}\n#licht2945 .warnung{font-size:1.14em;max-width:62ch;line-height:1.4}\n#licht2945 .rat{color:var(--weich);margin-top:.6em;max-width:65ch}\n#licht2945 .wahlpaar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}\n#licht2945 .wahl{display:grid;align-content:start;gap:.45em;text-align:left;padding:.95em 1.15em;color:var(--papier);min-width:0}\n#licht2945 .wahl[aria-pressed=true]{border-color:var(--akzent);box-shadow:inset 4px 0 var(--akzent);background:#37251a}\n#licht2945 #sanft2945[aria-pressed=true]{border-color:var(--weich);box-shadow:inset 4px 0 var(--weich);background:#17302a}\n#licht2945 .wahl strong{display:flex;align-items:center;justify-content:space-between;font-size:1.62em;line-height:1;letter-spacing:-.04em}\n#licht2945 .wahl strong::after{content:\"\";height:.55em;width:.55em;border-radius:100%;border:2px solid currentColor}\n#licht2945 .wahl[aria-pressed=true] strong::after{background:currentColor;box-shadow:inset 0 0 0 3px #201e17}\n#licht2945 .wahl span{font-size:.92em;line-height:1.35}\n#licht2945 .hilfe{margin-top:14px;color:#dfd7c6;font-size:.88em}\n#licht2945 .hilfe p{max-width:56ch}\n#licht2945 .fuss{color:#d8d1c3;font-size:.86em;padding-top:1em;border-top:1px solid var(--rand);display:grid;gap:.48em}\n#licht2945 .fuss a{color:var(--akzent);text-underline-offset:.2em;display:inline-flex;align-items:center;min-height:36px}\n#licht2945 .ende{display:grid;justify-items:start;gap:1em}\n@media(max-width:600px){\n  #licht2945 .blatt{gap:17px}\n  #licht2945 .wahlpaar{grid-template-columns:1fr;gap:10px}\n  #licht2945 .wahl{padding:.8em .95em;gap:.28em}\n  #licht2945 .wahl strong{font-size:1.38em}\n  #licht2945 .warnung{font-size:1.05em}\n}\n@media(max-height:650px){#licht2945 .blatt{gap:15px;padding-block:16px}#licht2945 h1{font-size:2.2em}}\n@media(forced-colors:active){#licht2945 button[aria-pressed=true]{border:4px double ButtonText}}\n"

function lichtstart2945(da,f2,erste){
  const d=document.createElement('dialog'),stil=document.createElement('style')
  d.id='licht2945'
  d.setAttribute('aria-labelledby','titel2945')
  d.setAttribute('aria-describedby','risiko2945 rat2945')
  stil.textContent=stil2945
  d.innerHTML=`
    <div class="blatt">
      <div class="reihe">
        <div class="marke" lang="en">${TITEL}</div>
        <div class="sprachen">
          <button type="button" lang="de" aria-label="Deutsch" aria-keyshortcuts="F2">DE</button>
          <button type="button" lang="en" aria-label="English" aria-keyshortcuts="F2">EN</button>
        </div>
      </div>
      <div class="text">
        <p class="nummer"></p>
        <h1 id="titel2945" tabindex="-1" autofocus></h1>
        <p id="risiko2945" class="warnung"></p>
        <p id="rat2945" class="rat"></p>
      </div>
      <div class="panel">
        <div class="wahlpaar" role="group">
          <button type="button" class="wahl" id="sanft2945" aria-keyshortcuts="F9"><strong></strong><span></span></button>
          <button type="button" class="wahl" id="voll2945"><strong></strong><span></span></button>
        </div>
        <div class="reihe hilfe"><p role="status"></p><button type="button" aria-keyshortcuts="Escape" id="ab2945"></button></div>
      </div>
      <div class="ende" hidden>
        <h2 tabindex="-1" id="ende2945"></h2>
        <p></p><button type="button" id="neu2945"></button>
      </div>
      <div class="fuss"><p></p><p class="herkunft"></p><div class="reihe"><span></span><span class="belege"><span></span></span></div></div>
    </div>`
  const finde=s=>d.querySelector(s)
  const kopf=finde('h1'),leise=finde('#sanft2945'),voll=finde('#voll2945'),aus=finde('#ab2945')
  const de=finde('[lang="de"]'),en=finde('.sprachen [lang="en"]'),erneut=finde('#neu2945')
  const quelle=finde('.belege'),ende=finde('.ende')
  const {promise,resolve,reject}=Promise.withResolvers()
  let sprache=f2.sprache,gewaehlt=false,sanft=erste.some(e=>e.key==='F9'||e.code==='F9')
  let bereit=false,ab=false,zu=false
  const txt=(a,b)=>sprache==='en'?b:a
  function markiere(){
    leise.setAttribute('aria-pressed',String(sanft))
    voll.setAttribute('aria-pressed',String(!sanft))
  }
  function male(){
    document.documentElement.lang = d.lang = sprache
    de.setAttribute('aria-pressed',String(sprache==='de'))
    en.setAttribute('aria-pressed',String(sprache==='en'))
    finde('.nummer').textContent=txt('Einlass  /  Lichtwahl','Doors  /  Lighting')
    kopf.textContent=txt('Achtung, Blitzlicht','Flashing lights')
    finde('.warnung').textContent=txt(
      'Flackerndes Licht und schnelle Kontrastwechsel können bei lichtempfindlichen Menschen epileptische Anfälle auslösen.',
      'Flashing lights and rapid changes in contrast can trigger seizures in people with photosensitive epilepsy.')
    finde('.rat').textContent=txt(
      'Wenn du empfindlich auf Lichtblitze reagierst, spiel bitte nicht. Auch mit sanftem Licht sind schnelle Helligkeitswechsel möglich.',
      'If you’re sensitive to flashing lights, please don’t play. Brightness can change rapidly even in Soft mode.')
    finde('.wahlpaar').setAttribute('aria-label',txt('Licht wählen','Choose lighting'))
    leise.querySelector('strong').textContent=txt('Sanft','Soft')
    leise.querySelector('span').textContent=txt('Ruhigeres Licht. Auch dann sind schnelle Lichtwechsel möglich.','Calmer lighting. Rapid changes in brightness are still possible.')
    voll.querySelector('strong').textContent=txt('Voll','Full')
    voll.querySelector('span').textContent=txt('Clublicht mit Stroboskop','Club lighting with strobe effects')
    leise.disabled=voll.disabled=!bereit
    markiere()
    finde('.hilfe p').textContent=bereit
      ? txt('← → wählen · Enter bestätigt · F9 Sanft · F2 English','← → choose · Enter confirms · F9 Soft · F2 Deutsch')
      : txt('Lichtwahl wird geladen …','Loading lighting settings…')
    aus.textContent=txt('Esc · Abbrechen','Esc · Cancel')
    finde('#ende2945').textContent=txt('Spiel nicht gestartet','Game not started')
    finde('.ende p').textContent=txt('Du kannst diesen Tab schließen.','You can close this tab.')
    erneut.textContent=txt('Zur Lichtwahl','Return to lighting choices')
    finde('.fuss p').textContent=txt(
      'Kostenlos für alle, die Zehnfingerschreiben lernen möchten. Mit den enthaltenen Medien nur zur nichtkommerziellen Nutzung.',
      'Free for everyone learning to touch type. For non-commercial use only with the included media.')
    finde('.herkunft').textContent=txt(
      'Inspiriert von realer Clubkultur. Die Handlung ist frei erfunden. Orte und Figuren sind künstlerisch interpretiert. Es besteht keine offizielle Verbindung zu den Clubs.',
      'Inspired by real club culture. The story is fictional. Venues and characters are artistic interpretations. The game has no official ties to the clubs.')
    finde('.fuss .reihe span').textContent=txt('Nachweise und Lizenzhinweise je Beitrag','Sources and licence details for each contribution')
    quelle.firstElementChild.replaceChildren()
    quellenlink158(quelle,sprache==='en')
  }

  function wechsel(s) {
    gewaehlt=true
    sprache=s
    male()
  }
  function pause(wert) {
    ab=wert
    finde('.text').hidden=finde('.panel').hidden=wert
    ende.hidden=!wert
    d.setAttribute('aria-labelledby',wert?'ende2945':'titel2945')
    if(wert)d.removeAttribute('aria-describedby')
    else d.setAttribute('aria-describedby','risiko2945 rat2945')
    d.scrollTop=0
    ;(wert?erneut:kopf).focus({preventScroll:true})
  }
  function weg(){
    zu=true
    window.removeEventListener('keydown',taste,true)
    if(d.open)d.close()
    d.remove()
    stil.remove()
  }
  function bestaetige(wert){
    if(zu||ab||!bereit||!d.open||document.hidden)return
    weg()
    resolve({sanft:wert,sprache:gewaehlt?sprache:null})
  }
  function taste(e){
    if(zu||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
    if(quellentaste158(e,quelle))return
    const k=e.key
    if(e.repeat&&(k==='Enter'||k===' ')){e.preventDefault();return}
    if(k==='F2'||k==='Escape'){
      e.preventDefault()
      if(!e.repeat){
        if(k==='F2')wechsel(sprache==='de'?'en':'de')
        else pause(true)
      }
      return
    }
    if(ab)return
    if(k==='F9'||e.code==='F9'){
      e.preventDefault()
      if(e.repeat)return
      if(bereit)bestaetige(true)
      else {sanft=true;markiere()}
      return
    }
    if(k==='ArrowLeft'||k==='ArrowRight'){
      e.preventDefault()
      if(bereit){
        sanft=k==='ArrowLeft'
        markiere()
        ;(sanft?leise:voll).focus()
      }
      return
    }
    if((k==='Enter'||k===' ')&&(e.target===kopf||e.target===d)){
      e.preventDefault()
      if(!e.repeat)bestaetige(sanft)
    }
  }
  d.oncancel=e=>{e.preventDefault();pause(true)}
  de.onclick=()=>wechsel('de')
  en.onclick=()=>wechsel('en')
  aus.onclick=()=>pause(true)
  erneut.onclick=()=>pause(false)
  leise.onclick=()=>bestaetige(true)
  voll.onclick=()=>bestaetige(false)
  male()
  document.head.append(stil)
  document.body.append(d)
  d.showModal()
  kopf.focus({preventScroll:true})
  window.addEventListener('keydown',taste,true)
  Promise.all([da,f2.bereit]).then(([daten])=>{
    if(!daten?.stand)throw Error('Auskunft fehlt')
    if(!gewaehlt)sprache=f2.sprache
    sanft=sanft||daten.stand.lichtGewaehlt===true&&daten.stand.einstellungen?.sanft===true
    bereit=true
    male()
  }).catch(fehler=>{weg();reject(fehler)})
  return promise
}

function bereits2945(merk){
  // Ein neu geöffnetes Fenster kann eine Anfangskopie des alten Tab-Speichers erhalten.
  try{
    if(window.opener&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){
      merk?.removeItem('licht-einlass2945')
      return false
    }
    return merk?.getItem('licht-einlass2945')==='gelesen1'
  }catch{return false}
}

function uebergabe2945(wahl,m,a,schreib,profilfrage){
  if(!wahl)return m.stand.lichtGewaehlt===true
  if(profilfrage||a.ohneStand){
    // Bei offener Profilwahl noch keinen Gast beschreiben.
    m.stand.lichtGewaehlt=true
    m.v.sanft=wahl.sanft
  }else if(!m.stand.lichtGewaehlt||m.v.sanft!==wahl.sanft){
    schreib('sanft',wahl.sanft)
  }
  return true
}

export async function oeffne({ erste = [], foto, raum, spieler = false, einladung, stumm = false }) {
  document.title = TITEL
  document.body.style.cursor = 'auto'
  const leben = new AbortController(), { signal } = leben
  const abmelden = []
  const an = (ziel, art, fn) => {
    const optionen = { capture: true }
    ziel.addEventListener(art, fn, optionen)
    abmelden.push(() => ziel.removeEventListener(art, fn, optionen))
  }
  let merk
  try { merk = sessionStorage } catch {}
  const a = new Auskunft({ merk })
  const f2 = geraetesprache(a)
  let lesefach, menueSprache = f2.sprache
  const ut = (k, w) => text(menueSprache, k, w)
  const da = a.lade()
  let wahl2945=null
  if(!gesehen2945&&!bereits2945(merk)){
    wahl2945=await lichtstart2945(da,f2,erste)
    erste=[]
    if(wahl2945.sprache)f2.waehle(wahl2945.sprache)
    menueSprache=f2.sprache
    try{merk?.setItem('licht-einlass2945','gelesen1')}catch{}
  }
  gesehen2945=true
  const spracheTexte = new Map(), gelesen = new Map()
  function texte(lang) {
    if (!spracheTexte.has(lang)) spracheTexte.set(lang, a.frage('/texte/' + (lang === 'en' ? 'en/' : '') + 'worte/lichtwahl.txt', undefined, 'text')
      .then(t => t.trim() ? liesLichtwahl(t) : ersatz).catch(() => ersatz).then(t => { gelesen.set(lang, t); return t }))
    return spracheTexte.get(lang)
  }
  texte(menueSprache)
  if (menueSprache !== 'de') texte('de')
  const tonbaustein = import('./platte.js').catch(() => null)
  const plakat = erstellePlakatBuehne(document.body)
  const { el, druck, licht, vorn, strom, hinweis, sprache: spracheBox, blatt: schalter, leiste: papier } = plakat
  const spracheKnoepfe = [plakat.langDe, plakat.langEn]
  const bildschirm = bildschirmknopf(plakat, an, () => menueSprache,
    () => m.seite === 'start' && !aufbruch && !frageOffen && !kurs && !grenze &&
      !druck.inert && !druck.hidden && !spracheBox.hidden, fokusZurueck)
  const abzugComic = document.createElement('figure')
  abzugComic.className = 'archivblatt'
  const beschriftung = document.createElement('figcaption')
  const seitenzahl = document.createElement('small')
  const blattTitel = document.createElement('span')
  beschriftung.append(seitenzahl, blattTitel)
  abzugComic.append(beschriftung)
  function zeigeArchiv(fach, zusatz) {
    if (fach === 15 && zusatz === 2 && m.wiederImWaterbridge) return abzugComic.remove()
    const nr = fach === 13 ? 0 : fach === 14 || fach === 15 ? 3 : fach
    const seite = archivblatt({ nr, zusatz, fertig857: m.karte.fertig === true, sprache: m.sprache, wahl: m.karte.buch.wahl,
      profil: a.ohneStand ? null : a.wer?.id, speicher: lesefach?.(fach, true) })
    seitenzahl.textContent = seite.zeile
    blattTitel.textContent = seite.titel
    if (abzugComic.dataset.blatt !== seite.bild) {
      const bild = document.createElement('img')
      bild.alt = ''
      bild.onerror = () => {
        if (bild.parentNode !== abzugComic) return
        delete abzugComic.dataset.blatt
        abzugComic.remove()
      }
      bild.src = '/anfang/roman/' + seite.bild + '.webp'
      abzugComic.dataset.blatt = seite.bild
      abzugComic.replaceChildren(beschriftung, bild)
    }
    if (!abzugComic.parentNode) plakat.buehne.append(abzugComic)
  }
  const ansage = document.createElement('div')
  ansage.className = 'sr-nur'
  ansage.setAttribute('role', 'status')
  ansage.setAttribute('aria-live', 'polite')
  el.append(ansage)

  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches
  const vorraumMenue = (stand, liste) => new Menue(stand, liste, { sprache: menueSprache, vorraum: true, frei2944: frei2942() })
  let m = vorraumMenue(), ton, freigabe = false, titelbild, leer, abzug, wartend = [], frageOffen, aufbruch, ersterDruck = true
  let kurs, lehrstand
  // Der Modus gilt für das ganze Dokument. Erst ausstehende Regeländerungen
  // abschließen, dann nur die erlaubten Einstellungen an 2942 übergeben.
  async function wechsel2944(aktiv) {
    if (signal.aborted || grenze || aufbruch || kurs || frageOffen || aktiv === m.frei2944) return
    const schritt = grenze = { wechsel: true }
    druck.inert = true
    try {
      await a.schreiben
      if (signal.aborted || schritt !== grenze) return
      const werte = { ...m.v }
      if (!m.stand.lichtGewaehlt) delete werte.sanft
      if (location.hash || location.search) history.replaceState(null, '', '/')
      if (setzeFrei2942(aktiv, werte) !== true) throw Error('Modus nicht verfügbar')
      location.reload()
    } catch {
      if (signal.aborted || schritt !== grenze) return
      grenze = null
      druck.inert = false
      zeige(true)
      sage(m.sprache === 'en'
        ? 'Could not switch modes. Allow site storage in this tab and try again.'
        : 'Wechsel fehlgeschlagen. Lass in diesem Tab Website-Daten zu und versuche es erneut.')
      fokusZurueck()
    }
  }
  function dateimenue() {
    if (m.frei2944) return
    if (kurs || aufbruch || frageOffen || !['start','spieler'].includes(m.seite)) return
    if (grenze) {
      // Beim Start nur einmal vormerken. Bei einem Gastwechsel verwerfen.
      if (!grenze.wechsel && wartend.length < 48 && !wartend.some(w => w.spielstand))
        wartend.push({ spielstand:true, gepuffert:true })
      return
    }
    druck.inert = true
    if (rueckkehr188) sage('')
    kurs = spielstand({ el, a, sprache:m.sprache, signal,
      ende: async (wechsel, profilwahl) => {
        kurs = null
        druck.inert = false
        if (profilwahl) {
          spieler = true
          return lade(a.lade())
        }
        if (!wechsel) return zeige(true)
        await lade(Promise.resolve(wechsel), true)
        if (signal.aborted || a.wer?.id !== wechsel.id || m.gast?.id !== wechsel.id) return
        const t = (m.sprache === 'en' ? 'New profile active' : 'Neues Profil aktiv') + ' · ' + wechsel.name
        sage(t)
        meldeLeise(t)
      } })
  }
  const hoerwerte = () => stumm ? { ...m.v, laut: 0 } : m.v
  let x = -1, y = -1, umzug, grenze, zeigeBis
  const meldeLeise = t => {
    ansage.textContent = ''
    if (t) ansage.textContent = t
  }
  let sperrOrt
  let rueckkehr188
  const sage = (t, ort = null) => {
    rueckkehr188 = null
    sperrOrt = ort
    clearTimeout(zeigeBis)
    hinweis.style.padding = t ? '.5em .9em' : '0'
    hinweis.textContent = t
    if (t) zeigeBis = setTimeout(() => sage(''), 3500)
  }
  function ladehinweis188(paket, ziel) {
    clearTimeout(zeigeBis)
    sperrOrt = null
    rueckkehr188 = { paket, ziel, seite: m.seite }
    const [titel, rat] = ladehilfe188(m, a, paket, ziel, ut)
    const kopf = document.createElement('span')
    kopf.style.display = 'block'
    kopf.textContent = titel
    hinweis.style.padding = '.5em .9em'
    hinweis.replaceChildren(kopf, rat)
  }
  function syncSprache() {
    const d = sprachschalter(menueSprache)
    el.lang = d.aktiv
    document.documentElement.lang = d.aktiv
    bildschirm.aktualisiere()
    schalter.setAttribute('aria-label', ut('a11y.nav'))
    spracheBox.dataset.sprache = d.aktiv
    spracheBox.setAttribute('aria-label', d.gruppeLabel)
    for (const [i, opt] of d.optionen.entries()) {
      const b = spracheKnoepfe[i]
      b.textContent = opt.text
      b.dataset.wert = opt.code
      b.lang = opt.code
      b.setAttribute('aria-pressed', opt.ariaPressed)
      b.setAttribute('aria-label', opt.ariaLabel)
    }
  }
  function fokusZurueck() {
    if (kurs) {
      el.querySelector('#pultkurs')?.focus({ preventScroll: true })
      return
    }
    schalter.querySelector('[aria-current="true"]')?.focus({ preventScroll: true })
  }
  function waehleSprache(ziel) {
    const neu = f2.waehle(ziel)
    const geaendert = neu !== menueSprache
    menueSprache = neu
    m.setzeSprache(neu)
    m.v.sprache = neu
    syncSprache()
    texte(neu)
    if (geaendert && sperrOrt) sage('')
    if (geaendert && rueckkehr188) ladehinweis188(rueckkehr188.paket, rueckkehr188.ziel)
    if (geaendert) meldeLeise(sprachschalter(neu).wechselMeldung)
    if (kurs) {
      kurs.aktualisiereSprache?.(neu)
      return
    }
    if (!aufbruch && !frageOffen) {
      male()
      fokusZurueck()
    }
  }
  const entferne = () => {
    if (signal.aborted) return
    const spielSprache = m?.v?.sprache || STANDARD_SPRACHE
    for (const ab of abmelden.splice(0)) ab()
    leben.abort()
    clearTimeout(umzug); clearTimeout(zeigeBis)
    performance.clearMarks('plakat-bild'); performance.clearMarks('menue-bereit')

    el.remove()
    document.documentElement.lang = spielSprache
    document.body.style.cursor = ''
    paar336 = null
    ton = foto = leer = titelbild = m = null
  }
  const wecke = () => { freigabe = true; if (!aufbruch?.start413) ton?.wecke() }
  let loese1797
  function male() {
    if (signal.aborted || aufbruch || frageOffen || kurs) return
    const de = m.sprache === 'de', k = m.karte
    const s = m.seite, id = m.f.id
    if (loese1797) { loese1797(); loese1797 = null }
    const wartet1797 = grenze && !grenze.wechsel && (s === 'start' || s === 'karriere')
    if (rueckkehr188 && s !== rueckkehr188.seite) sage('')
    if (sperrOrt && (s !== 'karriere' || id !== sperrOrt)) sage('')
    const raum = k.orte.find(v => v.raum === m.raum)
    const zeigtWeg = (s === 'karriere' && id !== 'comic') || (s === 'start' && (id === 'karriere' || id === 'weiter' && m.weiter.art === 'auftritt'))
    const ziel = s === 'karriere' ? raum : id === 'weiter' ? raum : k.naechster
    const einstieg = s === 'start' && id === 'tutorial'
    const neu = m.erstesSet
    const schilder = uebersetzer(m.sprache)
    const wegtext = () => {
      const hinweis = m.nachklang()
      if (hinweis) return hinweis
      if (s === 'einstellungen' && id === 'sprache')
        return de ? 'Menü und neue Übungen wechseln gemeinsam. Die Tastatur bleibt gleich.'
          : 'Changes the menu and new exercises together. Your keyboard layout stays the same.'
      if (s === 'start' && id === 'ort')
        return de ? 'Freies Spiel auf besuchten Floors. Nur Karrieresets zählen für die Residency.'
          : 'Free play on floors you’ve visited. Only career sets count towards a residency.'
      if (s === 'comic' || id === 'comic') return de ? 'Deine Geschichte. Jedes freigespielte Kapitel bleibt hier.' : 'Your story. Revisit any chapter you have unlocked.'
      if (s === 'karriere' && id === 'sammlung' && k.resident.length)
        return de ? 'Wähle einen Residency-Flyer. Mit R siehst du die Szene noch einmal.'
          : 'Pick a residency flyer. Press R to replay the scene.'
      if (s === 'karriere' && id === 'sammlung' && k.fertig)
        return de ? 'Dein Name auf der Platte vom Sunrise.' : 'That’s your name on the Sunrise record.'
      if (s === 'karriere' && id === 'sammlung') return de ? 'Deine Erinnerungen im Nachtbuch. Plakate, Flyer und die ersten acht Gäste.' : 'Your night book. Posters, flyers and the first eight guests.'
      if (s === 'karriere' && id === 'bseite') return de ? 'Mina legt auf und tanzt. F oder J fürs Licht.' : 'Mina puts a record on and dances. Press F or J for the lights.'
      if (s === 'karriere' && id === 'warm') {
        if (m.weiter.art === 'auftritt' && m.weiter.fortsetzen && m.stand.auftritt?.probe !== 'warm')
          return de ? 'Erst warmspielen, dann dein Set fortsetzen. Tab überspringt das Warm-up.'
            : 'Warm up, then resume your set. Press Tab to skip the warm-up.'
        return de ? 'Deine Griffe zum Warmwerden. Rund 45 Sekunden. Tab überspringt.' : 'Your warm-up. About 45 seconds. Press Tab to skip.'
      }
      if (s === 'karriere' && id === 'fingerprobe') return m.marke.kontext || k.orte.find(v => !v.offen)?.lernziel.hinweis || m.aufgabe(k.naechster)
      if (s === 'start' && (id === 'karriere' || id === 'weiter' && ziel?.raum === 'berghall') &&
          k.naechster.raum === 'berghall' && k.orte.at(-1).lernziel.erreicht)
        return m.aufgabe(k.naechster)
      if (s === 'start' && id === 'karriere' && m.generalprobe) {
        const probe = de ? 'Zweimal Enter für die Generalprobe. ' : 'Press Enter twice for the dress rehearsal. '
        return probe + (m.weiter.fortsetzen
          ? de ? 'Weiter setzt dein Set fort.' : 'Continue resumes your set.'
          : de ? 'Weiter startet ein neues Set.' : 'Continue starts a new set.')
      }
      if (s === 'start' && (id === 'weiter' || id === 'karriere') && k.naechster.raum === 'berghall' &&
          k.naechster.besucht && k.orte.at(-1).lernziel.ueben)
        return (de ? 'Karriere · Gezielt üben · ' : 'Career · Targeted practice · ') + k.orte.at(-1).lernziel.hinweis
      if (s === 'start' && id === 'karriere' && k.begonnen && ziel?.besucht)
        return ziel.club
          ? de ? 'Lust auf eine Residency? Drei ganze Sets im Club, mindestens eins auf jedem Floor.'
            : 'Want a residency? Play three full sets at the club, at least one on each floor.'
          : de ? 'Floor wählen oder ein Kapitel nachlesen.' : 'Choose a floor or revisit a chapter.'
      if (s === 'start' && id === 'weiter' && zeigtWeg && ziel) {
        if (m.weiter.fortsetzen) return de ? 'Hier hast du aufgehört.' : 'Pick up where you left off.'
        if (ziel.gespielt && k.orte.some(v => !v.offen))
          return (de ? 'Nächstes Ziel · ' : 'Next goal · ') + m.aufgabe(ziel)
      }
      if (s === 'karriere' && id === 'sunrise' && m.generalprobe) {
        if (sperrOrt !== id) return m.aufgabe(ziel, false)
        // Nur bis zum nächsten Auswahl- oder Sprachwechsel. Keine zweite Ansage über dem Zähler.
        const runter = m.liste[0].id === 'warm' ? '↓, ' : ''
        return de ? '„Generalprobe“ oben wählen oder Pos1, ' + runter + 'Enter drücken.'
          : 'Choose “Dress rehearsal” above or press Home, ' + runter + 'Enter.'
      }
      if (zeigtWeg && ziel) return m.aufgabe(ziel)
      if (einstieg && neu) return !a.stand?.toncheck ? schon433(m.gast?.id??a.wer?.id??null) ? de?'Weiter mit Mina.':'Continue with Mina.' : m.marke.kontext
        : de ? 'Den Comic öffnen.' : 'Open the comic.'
      return kontext(m, schilder)
    }
    const titel = { [s]: m.seitentitel }
    const kicker = 'BERLIN   /   ' + m.raumtitel(raum?.raum ?? 'barn').toUpperCase()
    const ersteKarriere = neu && s === 'start' && id === 'karriere' && !m.f.fehler && !m.f.extra && !m.f.abend
    const satz = ersteKarriere
      ? de ? 'Zwei Abende auf der Wiese. Sichere Griffe bringen dir die erste Einladung.' : 'Two nights in the meadow. Type accurately to earn your first invite.'
      : k.fertig ? de ? 'Sunrise. Mina ist noch da.' : 'Sunrise. Mina’s still here.'
      : traum(m.sprache)
    const { aktiv } = renderPlakat(plakat, { m, titel: TITEL, sprache: m.sprache, fotoUrl: titelbild?.src, fotoKnoten323: titelbild,
      texte: { titel, kicker, satz: (s === 'start' && nachricht(k.buch, m.sprache)) || satz, kontext: wegtext }, fokus: !wartet1797 && document.activeElement !== bildschirm.knopf && !spracheBox.contains(document.activeElement) })
    if (wartet1797) {
      if (s === 'start') plakat.satz.textContent = traum(m.sprache)
      loese1797 = zeilen1797(plakat, s, !de)
    }
    if (s === 'start') quellenlink158(plakat.fuss, !de)
    if (s === 'start' || s === 'spieler') standKnopf(plakat.fuss, a, m.sprache)
    if (aktiv && !grenze && document.activeElement !== bildschirm.knopf && !spracheBox.contains(document.activeElement)) aktiv.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    if (s === 'comic') zeigeArchiv(Number(id), m.marke.zusatz)
    else abzugComic.remove()
    if (ersterDruck) { ersterDruck = false; performance.mark('menue-bereit') }
  }
  function passeEin() { male()
  }
  let paar336 = new WeakMap(), lauf336 = 0
  function passt336(k, pfad) {
    return k && k.ownerDocument === plakat.doc && k.tagName === 'IMG' &&
      k.complete && k.naturalWidth > 0 && k.src === new URL(pfad, plakat.doc.baseURI).href &&
      (!k.currentSrc || k.currentSrc === k.src)
  }
  function holeFoto(r, sofort) {
    if (signal.aborted) return
    if (abzug === r && !umzug) return
    clearTimeout(umzug)
    const hole = () => {
      umzug = null
      if (signal.aborted || abzug === r) return
      abzug = r
      const nr336 = ++lauf336
      const da336 = [plakat.fotoNeu, plakat.fotoAlt].find(k =>
        paar336.has(k) && k.isConnected && !k.hidden && k.parentNode === plakat.buehne.firstElementChild &&
        passt336(k, '/anfang/orte/' + r + '.webp'))
      const leer336 = paar336.get(da336)
      const passtVorab = foto && (foto.src?.endsWith('/' + r + '.webp') || (!foto.src && r === 'kstreet'))
      const bildNeu = da336 || (passtVorab ? foto : bild(r))
      foto = null
      leer = leer336 && !leer336.parentNode && passt336(leer336, '/anfang/leer/' + r + '.webp')
        ? leer336 : bild(r, true)
      geladen(bildNeu).then(ok => {
        if (!ok || signal.aborted || nr336 !== lauf336 || abzug !== r) return
        const alt336 = plakat.fotoAlt
        titelbild = bildNeu
        male()
        if (signal.aborted) return
        if (alt336 !== plakat.fotoAlt && alt336 !== plakat.fotoNeu) paar336.delete(alt336)
        if (bildNeu === plakat.fotoNeu) paar336.set(bildNeu, leer)
        if (!performance.getEntriesByName('plakat-bild').length) performance.mark('plakat-bild')
      })
    }
    if (sofort || !titelbild) hole()
    else umzug = setTimeout(hole, 125)
  }
  const zeige = (sofort = false, richtung = 0) => {
    if (signal.aborted || aufbruch || frageOffen || kurs) return
    male()
    holeFoto(m.raum, sofort)
    if (!grenze && ton) {
      if (ton.foyer.phase !== 'menue') ton.foyer.wechsel('menue')
      ton.menue(angeschaut(m), hoerwerte())
      const einladung = m.seite === 'start' && m.f.id === 'karriere' ||
        m.seite === 'karriere' && m.f.id === m.raum
      const neu = !!richtung && einladung && !m.marke?.gesperrt && m.karte.begonnen &&
        !m.karte.naechster?.besucht && m.karte.naechster?.raum === m.raum
      ton.foyer.ziel(m.raum, !!neu)
      if (richtung) ton.foyer.fokus(richtung)
    }
  }
  async function schreib(k, v) {
    if (k === 'sprache') return waehleSprache(v)
    if (k === 'sanft') { m.stand.lichtGewaehlt = true; m.v.sanft = v }
    if (k !== 'bildbreite' && kurs?.art !== 'toncheck') ton?.stelle(hoerwerte())
    await a.stelle(k, v)
    if (a.fehler && !signal.aborted) sage(ut('fehler.nurHeute'))
  }
  let gewarnt = false
  async function lichtfrage(ziel, nachComic, weiter) {
    ton?.foyer.wechsel('frage')
    const nr = frageOffen = k => { if (k === 'Escape') { frageOffen = null; spracheBox.hidden = false; zeige() } }
    const wunschSprache = menueSprache
    const t = gelesen.get(wunschSprache) ?? (wunschSprache === 'de' ? ersatz : await texte(wunschSprache))
    if (signal.aborted || frageOffen !== nr) return
    druck.inert = true
    spracheBox.hidden = true
    const zu = () => { frageOffen = null; druck.inert = false; spracheBox.hidden = false }
    frageOffen = frage(t, el, sanft => {
      gewarnt = true
      schreib('sanft', sanft)
      if (weiter) { zu(); weiter() }
      else if (ziel) {
        // Kein gelbes Zwischenbild nach dem schwarzen Warnschild.
        druck.hidden = true
        frageOffen = null
        los(ziel, nachComic)
      } else { zu(); zeige() }
    }, () => { zu(); zeige(true) }, m.stand.lichtGewaehlt, ut('licht.escZurueck'), m.v.sanft, wunschSprache === 'en')
  }
  async function vorDemSet() {
    const jetzt = kurs = { art: 'toncheck' }
    druck.inert = true
    spracheBox.hidden = true
    let klang, fertig = false
    const vorbereiten = () => {
      if (!ton || klang || signal.aborted || kurs !== jetzt) return
      try {
        ton.stelle({ ...m.v, laut: 0 })
        klang = toncheckklang({ ctx: ton.ctx, laut: () => stumm ? 0 : m.v.laut, signal })
      } catch (e) { console.warn('Toncheck ohne Klang', e.message) }
    }
    try {
      // Dialog sofort öffnen. Der erste Griff darf nicht auf den Ton warten.
      if (ton) vorbereiten()
      else anfassen().then(vorbereiten)
      const ergebnis = await toncheck({ sprache: m.sprache, layout: m.v.layout, signal, pausensprache2116: () => m.v.sprache,
        belegung397: layout => {
          if (signal.aborted || kurs !== jetzt || layout === m.v.layout) return
          m.setzeLayout397(layout)
          lehrstand = null
          schreib('layout', m.v.layout)
        },
        wechsel: waehleSprache, aufgriff: taste => klang?.aufgriff(taste) })
      if (signal.aborted || kurs !== jetzt || ergebnis?.zurueck ||
          typeof ergebnis?.uebersprungen !== 'boolean') return false
      a.merkeToncheck(ergebnis.uebersprungen)
      fertig = true
      return true
    } catch (e) {
      if (!signal.aborted) {
        console.warn('Toncheck', e.message)
        sage(ut('fehler.toncheckFehl'))
      }
      return false
    } finally {
      klang?.ende()
      if (!signal.aborted && kurs === jetzt) {
        kurs = null
        druck.inert = false
        spracheBox.hidden = false
        if (!fertig) zeige(true)
      }
    }
  }
  // Die Wahl gilt nur für den neuen Auftritt. Erst das geöffnete Tor darf
  // diesen Abend und die Entscheidung aus dem Comic übernehmen.
  function warteAufPlatten181(jetzt, ziel, rueckweg) {
    const ab = Promise.withResolvers()
    let feld, ort, info, sprache, menue, langsam = false
    const aktiv = () => kurs === jetzt && jetzt.wartet181 && !signal.aborted
    function text181() {
      if (!feld || !aktiv()) return
      const en = m.sprache === 'en'
      feld.lang = m.sprache
      ort.textContent = m.raumtitel(ziel.raum) || ziel.raum
      info.textContent = langsam
        ? en ? 'Still loading. Retry from the menu.' : 'Lädt noch. Neuer Versuch im Menü.'
        : en ? 'Loading records…' : 'Platten werden geladen …'
      sprache.textContent = en ? 'F2 · DE' : 'F2 · EN'
      sprache.setAttribute('aria-label', en ? 'Switch to German (F2)' : 'Auf Englisch wechseln (F2)')
      menue.textContent = en ? 'Back to menu' : 'Zum Menü'
    }
    function schliessen() {
      if (!jetzt.wartet181) return
      jetzt.wartet181 = false
      clearTimeout(auf)
      clearTimeout(hilfe)
      signal.removeEventListener('abort', abbrechen)
      feld?.remove()
      feld = null
    }
    function abbrechen() {
      if (!jetzt.wartet181) return
      schliessen()
      ab.resolve()
      rueckweg(true)
    }
    jetzt.wartet181 = true
    jetzt.aktualisiereSprache = text181
    jetzt.taste = k => { if (k === 'Escape') abbrechen() }
    jetzt.tab = rueck => {
      if (!feld || !aktiv()) return
      const f = document.activeElement
      const knopf = f === menue || f !== sprache && rueck ? sprache : menue
      knopf.focus()
    }
    const auf = setTimeout(() => {
      if (!aktiv()) return
      feld = document.createElement('section')
      feld.className = 'plakat-aufbau'
      feld.dataset.foto = 'wartet'
      feld.dataset.warteton = '181'
      feld.tabIndex = -1
      feld.setAttribute('role', 'dialog')
      feld.setAttribute('aria-modal', 'true')
      feld.setAttribute('aria-labelledby', 'warteton-ort')
      feld.setAttribute('aria-describedby', 'warteton-info')
      ort = document.createElement('h2')
      ort.id = 'warteton-ort'
      info = document.createElement('p')
      info.id = 'warteton-info'
      info.setAttribute('role', 'status')
      info.style.gridColumn = '1 / -1'
      menue = document.createElement('button')
      menue.type = 'button'
      menue.style.justifySelf = 'start'
      menue.style.marginLeft = '-.55em'
      menue.setAttribute('aria-keyshortcuts', 'Escape')
      menue.onclick = abbrechen
      sprache = document.createElement('button')
      sprache.type = 'button'
      sprache.setAttribute('aria-keyshortcuts', 'F2')
      sprache.onclick = () => {
        if (aktiv()) waehleSprache(m.sprache === 'en' ? 'de' : 'en')
      }
      feld.append(ort, info, menue, sprache)
      text181()
      el.append(feld)
      feld.focus({ preventScroll: true })
    }, 150)
    const hilfe = setTimeout(() => { langsam = true; text181() }, 15000)
    signal.addEventListener('abort', abbrechen, { once: true })
    return { bis: p => Promise.race([p, ab.promise]), schliessen }
  }
  let nr3139=null
  function startgruppe3139(){
  const o=globalThis.__plus2590
  if(o?.modus2942?.roh?.v!==1||o.modus2942.roh.frei!==true)return null
  if(nr3139!=null)return nr3139
  const key='erste3139'
  try{
    const wert=o.tab.getItem(key)
    if(typeof wert==='string'&&/^(?:[0-9]|10|11)$/.test(wert))return nr3139=Number(wert)
  }catch{}
  nr3139=Math.floor(Math.random()*12)
  try{o.tab.setItem(key,String(nr3139))}catch{}
  return nr3139
}
  async function erstePlatte(ziel) {
    const geschichte = ziel.geschichte
    if ((ziel.art !== 'auftritt' && ziel.art !== 'ort') || ziel.fortsetzen ||
        (ziel.art === 'ort' && m.stand.ort?.raum === ziel.raum) || geschichte?.bseite ||
        geschichte?.ueben || geschichte?.warm) return {}
    let paar = plattenpaare.find(p => p.raum === ziel.raum)
    if (!paar) return {}
    const jetzt = kurs = { art: 'plattenwahl' }
    clearTimeout(umzug)
    umzug = null
    druck.inert = true
    spracheBox.hidden = true
    let probe, zurueck = false
    function ende181(zurueck) {
      if (!signal.aborted && kurs === jetzt) {
        kurs = null
        druck.inert = false
        spracheBox.hidden = false
        if (zurueck) {
          if (!m.frei2944) {
            do { m.zurueck() } while (m.weg.length && m.seite !== 'start')
          }
          druck.hidden = false
          el.style.background = '#10100f'
          zeige(true)
          fokusZurueck()
        } else if (probe) ton?.stelle(hoerwerte())
      }
    }
    const warten181 = warteAufPlatten181(jetzt, ziel, ende181)
    try {
      await warten181.bis(anfassen())
      if (signal.aborted || kurs !== jetzt) return null
      const katalog = await warten181.bis(ton?.katalog)
      if (signal.aborted || kurs !== jetzt) return null
      const stand2587 = await warten181.bis(a.klang(ziel.art === 'ort' ? { ...ziel, fortsetzen: true } : ziel))
      if (signal.aborted || kurs !== jetzt) return null
      warten181.schliessen()
      // Bei einem alten oder fehlenden Katalog bleibt der normale
      // Spieleinstieg erreichbar, auch wenn zu Hause der Ton aus ist.
      if (!katalog || !stand2587 || (ziel.art === 'ort' &&
          stand2587.wieder?.raum === ziel.raum && !stand2587.wieder.fertig)) return {}
      const gruppe3139 = m.frei2944 === true && ziel.art === 'ort' && !stand2587.wieder &&
        !katalog.eigene2616?.length ? startgruppe3139 : null
      paar = ton.angebot2587(katalog, { ...ziel, erster2587: m.karte.begonnen === false,
        ...(gruppe3139 ? { gruppe3139 } : {}) },
        paar, plattenpaare, stand2587.einstellungen)
      if (!paar) return {}
      if (ziel.art === 'ort') paar = { ...paar, frage: {
        de: 'Welche Platte legst du zuerst auf?', en: 'Which record opens your set?'
      } }
      const weiter = ziel.art === 'auftritt' && ziel.raum !== 'barn' &&
        m.karte.orte.some(o => o.raum === ziel.raum && o.sets > 0)
      ton.stelle({ ...m.v, laut: 0 })
      probe = plattenprobe({ ton, raum: ziel.raum, laut: () => stumm ? 0 : m.v.laut, signal })
      paar=ton.seiten2616(katalog,ziel,paar)
      const angebot884 = ziel.art === 'auftritt' && ziel.raum === 'barn' && paar.raum === 'barn' &&
        !weiter && !ziel.fortsetzen && !ziel.plus && ziel.geschichte?.zweiterBarn === true &&
        !ziel.geschichte.bseite && !ziel.geschichte.warm && !ziel.geschichte.ueben && m.karte.zweiterBarn === true
        ? { ...paar, frage: {
            de: 'Lou kann dich der Elise empfehlen. Womit fängst du an?',
            en: 'Lou can put in a word for you at Elise. Which record first?'
          } }
        : paar
      const wahl = await plattenwahl({ paar: angebot884, katalog, sprache: m.sprache, wechsel: waehleSprache,
        weiter, probe, signal, seite871: anfang871(ziel,m.karte,paar) })
      if (signal.aborted || kurs !== jetzt) return null
      if (wahl?.zurueck) { zurueck = true; return null }
      paar=paar.blatt2616?.aktiv??paar
      if (!['a', 'b'].includes(wahl?.seite) || paar[wahl.seite].id !== wahl.id) return {}
      return { startplatte: wahl.id, startpaar: paar }
    } catch (e) {
      if (signal.aborted || kurs !== jetzt) return null
      console.warn('Erste Platte', e.message)
      return {}
    } finally {
      warten181.schliessen()
      await probe?.ende()
      ende181(zurueck)
    }
  }
  async function los(ziel, nachComic) {
    if (!m.darfStarten(ziel)) return sage(ut('gesperrt.einladung'))
    if (!m.stand.lichtGewaehlt && !nachComic && ziel.art === 'auftritt' && ziel.raum === 'barn')
      return lichtfrage(null, null, () => los(ziel, nachComic))
    if (!m.stand.lichtGewaehlt) {
      ton?.menue(ziel, hoerwerte())
      holeFoto(ziel.raum, true)
      return lichtfrage(ziel, nachComic)
    }
    if (!ziel.plus && !nachComic && ziel.art === 'auftritt' && ziel.raum === 'barn' && !m.karte.begonnen && !m.stand.uebt && !ziel.fortsetzen && !ziel.geschichte?.bseite) return lese(0, m.erstesSet && !a.stand.toncheck ? { ...ziel, zumToncheck: true } : ziel)
    if (!ziel.plus && nachComic && ziel.art === 'auftritt' && ziel.raum === 'barn' &&
        !ziel.fortsetzen && !ziel.geschichte?.bseite &&
        m.erstesSet && !a.stand.toncheck && !await vorDemSet()) return
    const auftakt = await erstePlatte(ziel)
    if (!auftakt || signal.aborted || aufbruch || kurs) return
    const plan = aufbruch = { ziel, vorher: location.pathname + location.search }
    ton?.foyer.wechsel('aufbruch')
    const leicht = ziel.art !== 'takt' && (!!ziel.leicht || (!m.stand.getippt && !ziel.fortsetzen))
    clearTimeout(umzug)
    const g = abzug === ziel.raum && leer ? leer : bild(ziel.raum, true)
    g.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    // Alle Leerfotos außer Elise Indoor tragen ASDF / JKLÖ am unteren Pult.
    if (ziel.raum !== 'elise-indoor' && (m.sprache === 'en' || m.v.sprache === 'en' || m.v.layout === 'us')) {
      if ('maskImage' in g.style) g.style.maskImage = 'linear-gradient(black 92%, transparent 94.5%), linear-gradient(to right, black 29%, transparent 31%, transparent 69%, black 71%)'
      else g.style.clipPath = 'polygon(0 0,100% 0,100% 100%,69% 100%,69% 94.5%,31% 94.5%,31% 100%,0 100%)'
    }
    licht.prepend(g)
    const ok = uebergangsbild(g)
    druck.inert = true
    if (nachComic) druck.hidden = true
    spracheBox.hidden = true
    const laden = plan.laden = ladeanzeige(el, m, plan, signal)
    const tonDa = anfassen().then(() => {
      if (!signal.aborted && !plan.abbruch && aufbruch === plan && ton) {
        if (ton.foyer.phase !== 'aufbruch') ton.foyer.wechsel('aufbruch')
        ton.hoere(auftakt.startplatte ? { ...ziel, ...auftakt } : ziel, hoerwerte(), true)
      }
    })
    const vorher = plan.vorher
    const umkehren = () => {
      if (aufbruch !== plan || signal.aborted) return
      aufbruch = null
      ton?.foyer.wechsel('menue')
      laden.stopp(); laden.feld.remove(); g.remove()
      for (const a of druck.getAnimations()) a.cancel()
      druck.inert = druck.hidden = false
      spracheBox.hidden = false
      el.style.background = '#10100f'
      zeige(true)
    }
    function nachDemTor() {
      for (const id of ['buehne', 'warten', 'warnschild', 'maus']) document.getElementById(id)?.remove()
      history.replaceState(null, '', vorher)


      ton = versuch = null
      umkehren()
      anfassen()
    }
    const aufbau = new AbortController(), zurueck = Promise.withResolvers()
    const bisEsc = abschluss => Promise.race([abschluss, zurueck.promise])
    let s, eintritt
    // Noch kein fertiges Spiel: Die Rückkehr wartet weder auf das Foto
    // noch auf das Netz. Ein bereits verbundenes Spiel nutzt abgeben().
    plan.umdrehen = () => {
      if (aufbruch !== plan || plan.spiel || signal.aborted) return
      aufbau.abort()
      zurueck.resolve()
      pakete.loese(eintritt)
      if (!plan.eingetragen) return umkehren()
      nachDemTor()
    }
    // Von der Taste an fällt das Papier. Die zweite Bewegung wartet
    // auf den ersten tatsächlich gezeichneten Raum.
    const fotoDa = await bisEsc(ok)
    if (plan.abbruch || signal.aborted) return
    if (!fotoDa) g.remove()
    else laden.pultlicht()
    laden.feld.dataset.foto = 'offen'
    laden.schritt(1, 'Spiel wird geladen', 'Loading game')
    const riss = druck.hidden ? null : abreissen(druck, ruhig)
    try {
      await bisEsc(Promise.all([a.schreiben, tonDa]))
      if (plan.abbruch || signal.aborted) return
      const wiederhole = ziel.einstieg && m.stand.geuebt
      eintritt = { wer: a.wer, leicht, ...auftakt, ladesignal: aufbau.signal,
        kapitel: nachComic ? ziel.kapitel ?? (ziel.raum === 'barn' ? 0 : null) : null,
        lehrstand: wiederhole
        ? { v: 1, layout: m.v.layout, fertig: false, nr: 0, pos: 0 } : lehrstand,
        stumm, menuesprache: m.sprache, werte: { ...m.v },
        geschichte: ziel.plus ? { ...ziel.geschichte, plus: ziel.plus,
          ...(ziel.fortsetzen ? { nurWeiter: true } : {}) } : ziel.geschichte,
        einladung: ziel.art === 'auftritt' && !a.ohneStand && m.gast?.id && m.gast.name === m.stand.name
          ? { id: m.gast.id, karriere: m.stand.karriere } : null,
        // Erst beim Eintritt über den normalen Speicherweg des Spieltors übernehmen.
        aenderungen: { ...a.aenderungen, sprache: m.v.sprache,
          ...(m.stand.lichtGewaehlt ? { sanft: m.v.sanft } : {}) }, ton,
        katalog: await bisEsc(ton?.katalog), melde: text => {
          if (!aufbau.signal.aborted && !signal.aborted && aufbruch === plan) sage(text)
        }, ohneStand: a.ohneStand, neu: ziel.neu, einstieg: !!ziel.einstieg, gewarnt }
      if (plan.abbruch || signal.aborted) return
      const bau = await pakete.hole(eintritt, aufbau.signal).catch(e => { plan.paketFehlt = true; throw e })
      if (plan.abbruch || signal.aborted) return
      pakete.setze(eintritt)
      if (ziel.geschichte?.vorlauf) {
        const tempo = await bisEsc(a.lies(m.v.layout === 'us' ? 'tempo-us' : 'tempo').catch(() => null))
        if (plan.abbruch || signal.aborted) return umkehren()
        laden.feld.hidden = true
        const uebung = plan.vorlauf = warmstart({ el, m, tempo: tempo?.tempo, probe: bau.fingerprobe, ziel, signal, vor2805: ton })
        const weiter = await uebung.fertig
        plan.vorlauf = null
        if (!weiter || signal.aborted) return umkehren()
        laden.feld.hidden = false
        laden.feld.focus({ preventScroll: true })
      }
      if (plan.abbruch) return umkehren()
      history.pushState(m.gefuehrt ? { gefuehrt: true } : null, '', ziel.adresse)
      plan.eingetragen = true
      raum()
      document.getElementById('warten').hidden = true
      laden.schritt(2, 'Set wird vorbereitet', 'Preparing your set')
      eintritt.ankunft1782 = wahl1782(new URL(plan.vorher, location.href).search)
      eintritt.eingang2073 = ruhig && wahl2073(new URL(plan.vorher, location.href).search, true)
      eintritt.einlass1905 = wahl1905(new URL(plan.vorher, location.href).search)
      eintritt.ladefortschritt = laden.fortschritt
      const wand2113 = new URL(plan.vorher, location.href).searchParams.getAll('wand1978')
      if(wand2113.length)eintritt.wand2113=wand2113
      eintritt.grafik887 = pruefe => {
        if (!pruefe) { plan.grafik887 = null; plan.ende887?.(); return }
        plan.grafik887 = n893 => aufbruch === plan && !aufbau.signal.aborted &&
          !plan.spiel && !plan.vorlauf && typeof plan.umdrehen === "function" && pruefe(n893)
      }
      try { s = await bau.starte(eintritt) } finally { delete eintritt.grafik887; delete eintritt.ladefortschritt }
      if (aufbau.signal.aborted || signal.aborted) return
      if (s) laden.fortschritt(8, 8)
      plan.spiel = s
      if (plan.sanft) s.lichtwahl.sofortSanft()
      if (riss) await riss.finished
      const tafel = document.getElementById('tafel')
      const zeit413 = s.ctx.currentTime
      do { await naechstesBild() } while (!plan.abbruch && (s.buehne ? !s.buehne.nr : !s.bilder))
      // Die Eins liegt schon auf der Tonuhr. Wenn der Rechner Zeit
      // brauchte, beginnt der zweite Schalter trotzdem erst jetzt.
      await einsatz413(s, plan, signal, m.sprache === 'en', zeit413, ruhig)
      if (signal.aborted || s.tor.vorbei) return
      if (plan.abbruch) return await abgeben()
      laden.schritt(11, 'Bereit', 'Ready')
      laden.feld.remove()
      el.style.background = 'transparent'
      // Nur in dieser Blende neu gewertete Eingaben übernehmen.
      const einstieg = s.tor.einstieg
      const karriere = einstieg?.art === 'auftritt' ? einstieg.spiel?.karriere : null
      const vorherGetippt = karriere?.s?.treffer, fehler = s.schreiben?.fehlerHier
      plan.oeffneJetzt = () => {
        // schalte wartet auf die Saalblende. Auch nach vorgezogener
        // Übergabe soll die Tafel sofort in der Pause lesbar sein.
        for (const a of strom.getAnimations()) a.cancel()
        uebergebe()
      }
      plan.sichtbar = performance.now() + (ruhig ? 0 : DAUER * schrift[1][0])
      // Schreiben, Karriere und Kurs sind nach dem synchronen Ereignis fertig.
      // Der Auftritt kann jetzt gespeichert werden, die Bildblende läuft weiter.
      const ab = karriere && s.bus.hoere('taste', e => {
        if (plan.uebernommen || plan.abbruch || e.maustaste || e.geschenkt) return
        if (karriere.s.treffer > vorherGetippt || s.schreiben.fehlerHier > fehler) {
          queueMicrotask(() => { if (!signal.aborted && !plan.abbruch) uebernimm() })
        }
      })
      try { await schalte(g, vorn, strom, tafel, ziel.raum, ruhig, s.schreiben) } finally { ab?.() }
      if (signal.aborted) return
      if (plan.abbruch) return await abgeben()
      uebergebe()

      function uebergebe() {
        entferne()
        uebernimm()
      }

      function uebernimm() {
        if (plan.uebernommen) return
        plan.uebernommen = true
        s.tor.offen()
        nachComic?.(s.tor)
      }

      async function abgeben() {
        // Noch kein Buchstabe im Spiel. Die Markierung und das
        // angefangene Wort bleiben in genau derselben Liste.
        if (!await s.tor.einstieg.zurueck(() => {})) return uebergebe()
        s.tor.schliesse()
        nachDemTor()
      }
    } catch (e) {
      if (aufbruch !== plan || signal.aborted) return
      const grafik185 = e?.code === 'B185_BPTC' || e?.code === 'B185_VERTEX' || (e?.code === 'B1304_LICHT' && e.einlass3104 === true)
      if (!grafik185) console.error(e)
      if (plan.eingetragen) history.replaceState(null, '', vorher)
      s?.tor?.schliesse()
      if (document.getElementById('buehne')) {
        if (!ton?.foyer?.vorbei && ton?.ctx?.state !== 'closed') ton?.ctx?.close?.().catch(() => {})
        entferne()
        if (grafik185) return globalThis.zumPlakat(false, { grafik185: e.code }, stumm)
        raumfehlerOffen = true
        ziel188 = { art: ziel.art, raum: ziel.raum, fortsetzen: ziel.fortsetzen, gast: a.wer?.id }
        globalThis.zumPlakat()
      } else {
        if (plan.eingetragen || ton?.ctx?.state === 'closed') {
          if (!ton?.foyer?.vorbei && ton?.ctx?.state !== 'closed') {
            ton?.beende()
            ton?.ctx?.close?.().catch(() => {})
          }
          ton = versuch = null
        }
        umkehren()
        if (!ton) anfassen()
        ladehinweis188(!!plan.paketFehlt)
      }
    } finally { laden.stopp(); pakete.loese(eintritt) }
  }
  function zeigeGrafikhilfe185() {
    const code = einladung.grafik185
    einladung = null
    wartend = []
    kurs = grafikhilfeFenster185(el, code, m.sprache, waehleSprache, () => {
      kurs = null
      zeige(true)
      fokusZurueck()
    }, signal)
  }
  async function lade(p, wechsel = false) {
    const nr = grenze = { wechsel }
    if (wechsel) { wartend = []; ton?.foyer.wechsel('gast') }
    let stand
    try { stand = await p; if (!stand) throw Error('Auskunft fehlt') }
    catch {
      if (nr !== grenze) return
      grenze = null
      wartend = []
      papier.style.opacity = ''
      sage(ut('fehler.wechselFehl'))
      zeige()
      if (einladung?.grafik185) return zeigeGrafikhilfe185()
      return
    }
    if (signal.aborted || nr !== grenze) return
    const [fach] = await Promise.all([lesezeichen(a, () => sage(ut('fehler.ohneSpeichern'))), f2.bereit])
    if (signal.aborted || nr !== grenze) return
    lesefach = fach
    if (menueSprache !== f2.sprache) {
      menueSprache = f2.sprache
      syncSprache()
    }
    const gast = vorraumMenue(stand.stand, stand.liste)
    grenze = null
    papier.style.opacity = ''
    m = gast
    if (m.sprache !== menueSprache) m.setzeSprache(menueSprache)
    // Beim Gastwechsel bleibt die Gerätewahl aktiv, die Tasten kommen aus dem Profil.
    m.v.sprache = menueSprache
    gewarnt = uebergabe2945(p===da?wahl2945:null,m,a,schreib,spieler||stand.fragen)
    lehrstand = null
    const anDerTuer = !m.frei2944 && (spieler || stand.fragen) && !wechsel
    if (fokus2944 && !m.frei2944 && !anDerTuer && !wechsel && zurueck2942()) m.markieren('frei2942')
    fokus2944 = false
    if (!anDerTuer && !wechsel && !a.ohneStand && einladung?.nachspiel === true &&
        einladung.spaeter2252 === true && einladung.id && einladung.id === a.wer?.id &&
        einladung.id === m.gast?.id && m.karte.fertig === true) {
      m.spaeter2252 = einladung.id
      if (m.mina2252) m.markieren('mina2252')
    }
    if (anDerTuer) m.auf('spieler', { eingang: true })
    spieler = false
    if (a.ohneStand) sage(ut('fehler.ohneSpeichern'))
    texte(menueSprache)
    zeige(true)
    if (einladung?.grafik185) return zeigeGrafikhilfe185()
    if (!wechsel && einladung?.meldung1321) {
      const ziel = einladung.meldung1321
      einladung = null
      wartend = []
      ladehinweis188(false, ziel)
      fokusZurueck()
      return
    }
    if (raumfehlerOffen) {
      raumfehlerOffen = false
      if (!wechsel) ladehinweis188(false, ziel188)
      ziel188 = null
    }
    const folge = anDerTuer || wechsel ? [] : wartend
    wartend = []
    // Nur der direkte Rückweg vom ersten Sunrise darf das Nachspiel öffnen.
    // Weder Profilwechsel noch ein späteres Laden lösen es nochmals aus.
    if (einladung?.nachspiel === true && !wechsel) {
      const spaeter2252 = einladung.spaeter2252 === true
      const id = einladung.id
      einladung = null
      if (folge.some(w => w.taste === 'F9')) aktion({ taste: 'F9' })
      if (!spaeter2252 && !anDerTuer && !a.ohneStand && id && id === a.wer?.id && id === m.gast?.id && m.karte.fertig) {
        // Der neue Vorraum hat die Taste im Schlussdialog nicht mehr gehört.
        if (!freigabe && !stumm && !document.hidden && (m.v.laut ?? .55) > 0) wecke()
        lese(12, null, 'applaus857')
      }
      return
    }
    // Die Frage selbst muss auf dem Schirm stehen. Vor ihr getippte
    // Buchstaben dürfen weder sanft noch voll wählen.
    for (const w of folge) {
      if (frageOffen || aufbruch || kurs || grenze) break
      aktion(w)
    }
  }
  const getraeumt433=new Set();const schon433=g=>{if(!a.ohneStand&&a.wer?.id&&marke448({profil:a.wer.id,nr:0,archiv:false,offen:false,letzte:bilder448(0).length-1,speicher:lesefach?.(0,false),nurLesen:true}).index>0)return true;try{return getraeumt433.has(g)||sessionStorage.getItem('plusone:traum:'+g)==='wach'}catch{return getraeumt433.has(g)}}
async function vorDemBarn433(ziel,weiter){
 const gast=m.gast?.id??a.wer?.id??null
 if(kurs||aufbruch||grenze||signal.aborted||!m.darfStarten(ziel))return
 const jetzt = kurs = {
   art: 'traum',
   traumlicht: { sanft: !(gewarnt === true && m.stand.lichtGewaehlt === true && m.v.sanft === false) },
   sofortSanft() {
     this.traumlicht.sanft = true
     this.traumlicht.ab?.()
     if (m.stand.lichtGewaehlt === true && m.v.sanft === false) {
       m.v.sanft = true
       a.stelle('sanft', true)
     }
   }
 }
 const en=m.sprache==='en', wort=(de,enText)=>en?enText:de
 const leben=new AbortController(),szenenende=new AbortController(),sprachende475=new AbortController()
 const feld=document.createElement('section')
 feld.setAttribute('role','dialog');feld.setAttribute('aria-modal','true')
 feld.setAttribute('aria-label','Trezor');feld.tabIndex=-1
 feld.dataset.traum='';feld.dataset.phase='laden'
 const status=feld.dataset
 const modus1643=(function wahl1643(hash){
 return ['#traum1643=0','#traum1643=1','#traum1643=2','#traum1643=3'].indexOf(hash)
})(globalThis.location?.hash)
 if(modus1643>=0)status.modus1643=String(modus1643)
 const knopf=wort('Überspringen','Skip')
 feld.innerHTML=`<style>
 [data-traum]{position:fixed;inset:0;isolation:isolate;z-index:3000;overflow:hidden;background:#050609;color:#f8f2e7;font:500 clamp(15px,1.3vw,26px)/1.4 Tafel,"Segoe UI",sans-serif;cursor:default;outline:none}
 [data-traum] [hidden]{display:none!important}
 [data-traum] #buehne{opacity:0}
 [data-traum][data-phase=bereit1672] #buehne{opacity:1}
 [data-traum][data-phase=bereit1672] .warte433{background:transparent;align-content:end;padding-bottom:14vh}
 [data-traum][data-phase=bereit1672] .warte433 strong{display:none}
 [data-traum][data-phase=bereit1672] .warte433 p{padding:.75em 1em;color:white;background:#06070be8}
 [data-traum][data-phase=wach][data-modus1643="1"] #buehne,
 [data-traum][data-phase=wach][data-modus1643="3"] #buehne{display:none!important}
 [data-traum][data-phase=spiel] #buehne,[data-traum][data-phase=drop] #buehne,[data-traum][data-phase=pause] #buehne{opacity:1}
 [data-traum] button{border:1px solid #fff4;background:#090a0d9c;font:inherit;color:#fff4e8;padding:.5em 1em;cursor:pointer;line-height:1.55;border-radius:2px}
 [data-traum] button:hover,[data-traum] button:focus-visible{background:#ffdfb6;color:#111;outline:2px solid #111}
 [data-traum] nav{position:absolute;bottom:3.2%;right:2.4%;display:flex;gap:.5em;align-items:center;font-size:.81em}
 [data-traum] .warte433{position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#05060bee}
 [data-traum] .warte433 p{margin:0 0 1.35em;color:#d4cbbe;letter-spacing:.04em}
 [data-traum] .warte433 strong{font:700 clamp(42px,7vw,144px)/1 Tafel,"Segoe UI",sans-serif;letter-spacing:.065em;margin-bottom:.3em}
 [data-traum] .warte433 progress{width:100%;height:.3em;accent-color:#ffc787}
 [data-traum] .griff433 {position:absolute;left:2.4%;bottom:3.2%;max-width:42%;pointer-events:none;padding:.25em .6em;border-left:2px solid #ffc885;letter-spacing:.055em;font-size:clamp(12px,1.04vw,20px);line-height:1.28;text-shadow:0 1px 3px #000;background:linear-gradient(90deg,#090a0dd9 60%,transparent);color:#fff3e3}
 [data-traum] .kueche433{position:absolute;inset:0;background:#171613;display:flex;align-items:center;justify-content:center;gap:clamp(16px,5vw,120px);padding:4vh 5vw;box-sizing:border-box}
 [data-traum] .kueche433 figure{margin:0;position:relative;overflow:hidden;height:min(87vh,54vw);aspect-ratio:650/800;flex-shrink:0;box-shadow:0 8px 50px #0007}
 [data-traum] .kueche433 img{width:301.86%;height:100%;position:absolute;right:0;top:0}
 [data-traum] .kueche433 article{max-width:38ch;flex-basis:40%}
 [data-traum] .kueche433 h1{font-size:clamp(28px,3.8vw,82px);font-family:Georgia,Cambria,"Liberation Serif",serif;font-weight:400;line-height:1.09;margin:.3em 0 .45em}
 [data-traum] .kueche433 p{color:#d9ccba;margin:1.3em 0 .6em;max-width:35ch;line-height:1.46;text-wrap:pretty}.kueche433 p::before{display:block;content:"";width:2.6em;height:1px;background:#d9ccba70;margin:0 0 .95em}
 [data-traum] .kueche433 small{color:#ffa3a7;letter-spacing:.23em;font-size:.82em;font-weight:650}
 @media(max-aspect-ratio:5/6){[data-traum] .kueche433{flex-direction:column;gap:3vh}[data-traum] .kueche433 figure{height:min(52vh,74vw)}[data-traum] .kueche433 article{flex-basis:auto}[data-traum] nav{font-size:.88em}}
 [data-traum]:not([data-phase=drop]) .kueche433[inert]{display:none}
 [data-traum] .kueche433[inert]{pointer-events:none}
 [data-traum] .kueche433[inert] article{visibility:hidden}
 @media(prefers-reduced-motion:no-preference){[data-traum] .kueche433:not([hidden]):not([data-barn838]){animation:barn433 .5s ease-out both}@keyframes barn433{from{opacity:.94}to{opacity:1}}}
 </style>
 <div class="griff433" hidden></div>
 <div class="warte433"><strong>TREZOR</strong><p aria-live="polite"></p><progress max="5" value="0"></progress><button type="button" hidden data-fort433></button></div>
 <div class="kueche433" hidden><figure><img alt="Mina" src="/anfang/roman/p1.webp"></figure><article><small>MINA</small>
 <h1>${wort('„Na, geträumt?“','“Dreaming, were you?”')}</h1>
 <p>${wort('Eben hab ich noch im Trezor aufgelegt. Mina hat ganz vorne getanzt. Jetzt trommle ich denselben Beat auf unseren WG-Küchentisch.','A second ago I was playing Trezor. Mina was dancing right up front. I’m still tapping out the beat on the kitchen table in our flat.')}</p>
 </article></div>
 <nav><button data-ruhe433 hidden></button><button type="button" data-traum-weiter>${knopf}</button></nav>`
 const finde=q=>feld.querySelector(q),halt=finde('.warte433'),kueche=finde('.kueche433'),text=finde('.warte433 p'),fort=finde('[data-fort433]'),skip=finde('[data-traum-weiter]'),pause=finde('[data-ruhe433]'),griff=finde('.griff433'),lauf=finde('progress')
 const rahmen=document.getElementById('spielfeld').content.querySelector('#buehne').cloneNode(true)
 feld.prepend(rahmen)
 const einpassen=()=>{rahmen.style.transform='scale('+Math.min(innerWidth/1920,innerHeight/1200)+') translate(-50%,-50%)'}
 const teil=(i,t)=>{lauf.value=i;text.textContent=t}
 teil(0,wort('Der Club öffnet.','Opening the club.'))
 fort.textContent=wort('Enter  ·  Weiter','Enter  ·  Continue')
 pause.textContent=wort('Esc  ·  Pause','Esc  ·  Pause')
 const vorher=document.activeElement,entzogen=el.inert
 document.body.append(feld);el.inert=true;einpassen();feld.focus({preventScroll:true})
 const an433=(ort,k,fn,opt={})=>ort.addEventListener(k,fn,{...opt,signal:leben.signal})
 // Die Stimme ist direkt in der Küche. Der Hall der Anlage bleibt im Club.
 let mina444,nah444,bereit444,gesprochen448=false,redeEnde448=0
 const leise444=()=>{if(nah444&&ctx&&ctx.state==='running')nah444.gain.setTargetAtTime(0,ctx.currentTime,.028)}
function sichtzeit869(signal,tonhalt1501){
 let seit=document.hidden?performance.now():null,verborgen=0
 const offen=new Set()
 const jetzt=()=>(seit??performance.now())-verborgen
 function warte(fn,ms){
  const bis=jetzt()+ms
  let id,nr=0
  function stop(){
   nr++
   clearTimeout(id)
   offen.delete(plane)
  }
  function plane(){
   const token=++nr
   clearTimeout(id)
   if(seit!==null||signal.aborted)return
   id=setTimeout(()=>{
    if(token!==nr||signal.aborted||document.hidden)return
    if(tonhalt1501()){wechsel1501();return}
    if(jetzt()<bis){plane();return}
    stop()
    fn()
   },Math.max(0,Math.ceil(bis-jetzt())))
  }
  if(!signal.aborted){offen.add(plane);plane()}
  return stop
 }
 function wechsel1501(){
  if(document.hidden||tonhalt1501())seit??=performance.now()
  else if(seit!==null){verborgen+=performance.now()-seit;seit=null}
  for(const plane of offen)plane()
 }
 document.addEventListener('visibilitychange',wechsel1501,{signal})
 signal.addEventListener('abort',()=>{for(const plane of offen)plane();offen.clear()},{once:true})
 return {jetzt,warte,wechsel1501}
}

 const tonhalt1501=()=>gesprochen448&&!ab&&!sprachende475.signal.aborted&&
  ctx.currentTime<redeEnde448&&(ctx.state==='interrupted'||ctx.state==='suspended')
 const fenster869=sichtzeit869(leben.signal,tonhalt1501)
 // Bis zum Aufwachen bleibt die Pausenlogik von 597/612 allein zuständig.
 // Danach darf das Wort nicht im verborgenen Tab ablaufen. Auch bei einer
 // verspäteten Freigabe gibt es nur die eine Quelle aus stimme444.
 let halt869,wechsel869=0
 an433(document,'visibilitychange',async()=>{
  if(ab||!fertig||!ctx||ctx.state==='closed'||sprachende475.signal.aborted)return
  const nr=++wechsel869
  if(document.hidden){
   halt869=ctx.suspend().catch(()=>{})
   return
  }
  await halt869
  if(nr!==wechsel869||ab||signal.aborted||document.hidden||sprachende475.signal.aborted)return
  if(ctx.state!=='running')await ctx.resume().catch(()=>{})
  if(nr===wechsel869&&fenster869.jetzt()-ankunft869<2500)stimme444()
 })
 let ankunft869=0
 let weiter636=false,stumm636=false,grenze636
 function weckende636(){
  if(!ab&&!signal.aborted&&weiter636){
   if(!document.hidden)return zurueck(true)
   weiter636=false;skip.textContent=wort('Enter  ·  Weiter','Enter  ·  Continue')
  }
 }
 function zumHeft636(){
  if(!fertig||weiter636||stumm636||!ctx||(ctx.state!=='running'&&!tonhalt1501())||sprachende475.signal.aborted||
     !(hoerwerte().laut??.55)||gesprochen448&&ctx.currentTime>=redeEnde448)return zurueck(true)
  weiter636=true
  skip.textContent=wort('Enter  ·  Sofort weiter','Enter  ·  Skip now')
  grenze636=fenster869.warte(weckende636,gesprochen448?2900:850)
 }
 function stimme444(){
  if(document.hidden||signal.aborted||gesprochen448||!mina444||!ctx||ctx.state!=='running'||ab||!fertig||sprachende475.signal.aborted)return
  const quelle=ctx.createBufferSource(),zeit=ctx.currentTime+.19
  quelle.addEventListener('ended',()=>{
   if(!ab&&gesprochen448&&ctx.state==='running'&&ctx.currentTime+.025>=redeEnde448){
    status.gesagt636=en?'en':'de'
    if(weiter636){
     grenze636?.()
     const weg=Math.min(.38,Math.max(.065,(ctx.outputLatency||0)+(ctx.baseLatency||0)+.03))
     grenze636=fenster869.warte(weckende636,Math.ceil(weg*1000))
    }
   }
  },{once:true})
  quelle.buffer=mina444;nah444=ctx.createGain();nah444.gain.value=(Math.min(1,hoerwerte().laut??.55)**1.7)*.91
  quelle.connect(nah444).connect(ctx.destination);quelle.start(zeit)
  gesprochen448=true;redeEnde448=zeit+mina444.duration
  an433(ctx,'statechange',fenster869.wechsel1501)
  if(weiter636){grenze636?.();grenze636=fenster869.warte(weckende636,Math.min(3200,mina444.duration*1000+530))}
  status.stimme=en?'en':'de'
 }
 let ctx,spiel,aktiv=false,ab=false,gestoppt=false,fertig=false,imStart=false,wartet=false,kontextTimer
 const still=()=>{ton?.stelle({...m.v,laut:0})}
 const sauber=()=>{
  kontextTimer?.()
  sprachende475.abort()
  if(!szenenende.signal.aborted)szenenende.abort()
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
 }
 function zurueck(comic){
  if(ab)return
  ab=true;grenze636?.()
  if(spiel&&ctx?.state==='running'&&!szenenende.signal.aborted){spiel.ausblenden();setTimeout(sauber,230)}
  else sauber()
  leise444()
  leben.abort();signal.removeEventListener('abort',ende)
  feld.remove();el.inert=entzogen
  if(signal.aborted||kurs!==jetzt)return
  kurs=null
  ton?.stelle(hoerwerte())
  if(comic&&gast===(m.gast?.id??a.wer?.id??null)&&m.erstesSet&&m.darfStarten(ziel)){
   getraeumt433.add(gast)
   return weiter()
  }
  zeige(true);if(vorher?.isConnected)vorher.focus?.({preventScroll:true})
 }
 function ende(){zurueck(false)}
 const ausklang838=(function barn838(kueche){
 const foto=kueche.querySelector('img')
 const reduziert=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 let offen=false
 return function ausklang838(anteil){
  if(anteil===1){
   if(offen){
    kueche.style.opacity=''
    kueche.inert=false
   }
   return
  }
  if(!offen){
   if(reduziert?.matches||!foto?.complete||!foto.naturalWidth)return
   offen=true
   kueche.dataset.barn838=''
   kueche.inert=true
   kueche.hidden=false
  }
  kueche.style.opacity=String(anteil*anteil*(3-2*anteil))
 }
})(kueche)
 function erwache(natuerlich=false){
  if(ab||fertig)return
  fertig=true;aktiv=false
  getraeumt433.add(gast)
  try{sessionStorage.setItem('plusone:traum:'+gast,'wach')}catch{}
  if(!natuerlich){
   if(spiel&&ctx?.state==='running'&&!szenenende.signal.aborted)spiel.ausblenden()
   else szenenende.abort()
  }
  ausklang838(1);status.phase='wach';griff.hidden=halt.hidden=pause.hidden=true;kueche.hidden=false
  skip.textContent=wort('Enter  ·  Weiter','Enter  ·  Continue')
  finde('article').append(skip);skip.focus({preventScroll:true})
  if(ctx&&!sprachende475.signal.aborted){
   if(ctx.state==='suspended')ctx.resume().then(stimme444).catch(()=>{})
   stimme444()
   // Wenn der Club vor der Sprachdatei fertig war, darf Mina noch einsetzen.
   ankunft869=fenster869.jetzt()
   bereit444?.then(()=>{if(!ab&&fenster869.jetzt()-ankunft869<2500)stimme444()})
   const schliesse=()=>{
    if(ab)return
    if(redeEnde448>ctx.currentTime&&ctx.state==='running'){
     kontextTimer=fenster869.warte(sauber,Math.min(2400,(redeEnde448-ctx.currentTime)*1000+120))
    }else sauber()
   }
   kontextTimer=fenster869.warte(schliesse,Math.max(2600,1000*(mina444?.duration??0)+500))
  }
 }
 let versuch597=0,halt612=null

 let weg1585=false,bereit1585=false
 function hier1585(){
  return !mit1585||!document.hidden&&document.activeElement?.tagName!=='IFRAME'&&
   (typeof document.hasFocus==='function'?document.hasFocus():!weg1585)
 }
 function gilt1585(){
  return !ab&&!fertig&&!leben.signal.aborted&&!szenenende.signal.aborted
 }
 function warte1585(){
  if(!gilt1585()||!spiel)return
  if(aktiv){
   if(!gestoppt||imStart||wartet)ruhe()
   return
  }
  if(imStart||wartet){versuch597++;imStart=false;wartet=false}
  bereit1585=true
  halt.hidden=fort.hidden=skip.hidden=false
  pause.hidden=lauf.hidden=true
  text.textContent=ctx.state==='running'
   ?wort('Trezor ist bereit. Wechsle zurück ins Spiel.','Trezor is ready. Switch back to the game.')
   :wort('Trezor ist bereit. Drücke Enter zum Start.','Trezor is ready. Press Enter to start.')
 }
 function da1585(){
  if(!gilt1585()||!hier1585()||!spiel||imStart)return
  if(bereit1585&&!aktiv){
   if(ctx.state==='running'){los433();return}
   warte1585()
  }
  if((gestoppt||bereit1585)&&!fort.hidden&&document.activeElement!==fort&&
     !(document.activeElement===skip&&!skip.hidden))fort.focus({preventScroll:true})
 }
 if(mit1585){
  an433(window,'blur',e=>{
   if(e.target!==window||!e.isTrusted||!gilt1585())return
   weg1585=true
   warte1585()
  })
  an433(window,'focus',e=>{
   if(e.target!==window||!e.isTrusted)return
   weg1585=false
   da1585()
  })
 }

 function deckHalten597(){
  if(ab||fertig||szenenende.signal.aborted||ctx?.state==='closed')return
  if(!ctx)return
  const p=ctx.suspend().catch(()=>{})
  halt612=p
  p.then(()=>{if(halt612===p)halt612=null})
 }
 function ruhe(){
  if(ab||fertig||szenenende.signal.aborted)return
  // Noch kein Musikstart. Bei der Rückkehr darf der Vorspann wieder anlaufen.
  if(!aktiv){
   if(document.hidden&&(imStart||wartet)){versuch597++;imStart=false;wartet=false;deckHalten597()}
   return
  }
  ++versuch597
  imStart=false;wartet=false
  if(!gestoppt){gestoppt=true;spiel.ruhe(true)}
  // Auch bei einer ausstehenden Freigabe ein nachfolgendes suspend einreihen.
  deckHalten597()
  status.phase='pause';griff.hidden=pause.hidden=lauf.hidden=true
  halt.hidden=fort.hidden=false;skip.hidden=true
  text.textContent=wort('Esc  ·  Zurück ins Menü','Esc  ·  Back to menu')
  if(hier1585())fort.focus({preventScroll:true})
 }
 const pilot1672=status.modus1643===undefined&&globalThis.location?.hash==='#erstgriff1672=1'
 let bild1672
 const sicht1672=()=>status.phase==='bereit1672'&&!aktiv&&!gestoppt&&!ab&&!fertig&&
  !szenenende.signal.aborted&&!document.hidden&&document.hasFocus()&&
  text.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
  rahmen.checkVisibility({opacityProperty:true,visibilityProperty:true})
 const tor1672=(function tor1672(raf,jetzt,sicht,marke){
 let runde=0,ab=Infinity
 function zu(){runde++;ab=Infinity;marke(null)}
 function zeige(){
  zu()
  const n=runde
  raf(()=>{if(n===runde&&sicht())raf(()=>{
   if(n!==runde||!sicht())return
   ab=jetzt()
   marke(ab)
  })})
 }
 function nimm(e){
  if(!(e?.type==='keydown'&&e.code==='KeyF'&&e.isTrusted===true&&!e.repeat&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&Number.isFinite(e.timeStamp)&&
    e.timeStamp>=ab&&e.timeStamp<=jetzt()&&sicht()))return false
  zu()
  return true
 }
 return {zu,zeige,nimm}
})(fn=>requestAnimationFrame(fn),()=>performance.now(),sicht1672,
  t=>{if(t==null)delete status.frei1672;else status.frei1672=String(t)})
 if(pilot1672){
  an433(window,'blur',tor1672.zu)
  an433(window,'focus',()=>{if(sicht1672())tor1672.zeige()})
  an433(document,'visibilitychange',()=>{if(document.hidden)tor1672.zu()})
 }
 async function los433(e1672){
  if(ab||fertig||imStart||szenenende.signal.aborted||!spiel||document.hidden||aktiv&&!gestoppt)return
  if(!hier1585()){warte1585();return}
  bereit1585=false
  const lauf597=++versuch597
  imStart=true
  try{
   while(halt612){
    await halt612
    if(lauf597!==versuch597||ab||fertig||szenenende.signal.aborted)return
    if(document.hidden){ruhe();return}
    if(!hier1585()){warte1585();return}
   }
   if(gestoppt||ctx.state!=='running'){
    const zeige612=fort.hidden
    wartet=true;fort.hidden=false;lauf.hidden=true;skip.hidden=gestoppt
    if(!gestoppt)text.textContent=wort('Drücke Enter, um den Ton zu starten.','Press Enter to start the sound.')
    if(gestoppt||zeige612)fort.focus({preventScroll:true})
    const freigabe597=ctx.resume().then(()=>{
     if(document.hidden||gestoppt&&!wartet&&!imStart)deckHalten597()
    })
    await Promise.race([freigabe597,new Promise(r=>setTimeout(r,420))])
    if(lauf597!==versuch597||ab||fertig||szenenende.signal.aborted)return
    if(document.hidden){ruhe();return}
    if(!hier1585()){warte1585();return}
    if(ctx.state!=='running')return
   }
   wartet=false
   if(gestoppt)spiel.ruhe(false)
   else if(!pilot1672)spiel.beginne()
   else if(!tor1672.nimm(e1672)){
    const messen=await (bild1672??=spiel.blick1672())
    if(lauf597!==versuch597||ab||fertig||szenenende.signal.aborted||document.hidden)return
    status.blick1672=JSON.stringify(messen)
    status.phase='bereit1672';halt.hidden=skip.hidden=false
    fort.hidden=lauf.hidden=pause.hidden=true
    text.textContent=wort('Drücke F für den ersten Beat.','Press F for the first beat.')
    feld.focus({preventScroll:true})
    tor1672.zeige()
    return
   }else{
    status.anschlag1672=String(e1672.timeStamp)
    spiel.beginne(()=>{
     spiel.griff(e1672)
     if(status.treffer!=='1')throw Error('1672 erster Griff')
     status.griff1672=String(performance.now())
    })
   }
   if(ab||fertig||szenenende.signal.aborted)return
   aktiv=true;gestoppt=false
   halt.hidden=true;skip.hidden=pause.hidden=false
   status.phase=spiel.phase();feld.focus({preventScroll:true})
  }catch(e){if(lauf597===versuch597)fehler(e)}
  finally{if(lauf597===versuch597)imStart=false}
 }
 function fehler(e){
  if(ab||fertig)return
  aktiv=wartet=gestoppt=false
  console.warn('Trezor',e?.message)
  sauber();status.phase='fehler';halt.hidden=false;griff.hidden=lauf.hidden=fort.hidden=pause.hidden=true
  text.textContent=wort('Der Club konnte nicht geladen werden.','The club could not load.')
  skip.textContent=wort('Zur Geschichte','Continue to the story');skip.hidden=false
 }
 signal.addEventListener('abort',ende,{once:true})
 an433(window,'resize',einpassen)
 an433(window,'pagehide',ende)
 an433(document,'visibilitychange',()=>{if(document.hidden)ruhe();else if(mit1585&&(gestoppt||bereit1585))da1585();else if(!aktiv&&spiel&&!fertig&&!szenenende.signal.aborted)los433()})
 an433(pause,'click',ruhe);an433(fort,'click',e=>{if(!mit1585||e.isTrusted&&hier1585())los433()})
 an433(skip,'click',()=>fertig?zumHeft636():status.phase==='fehler'?zurueck(true):erwache())
 an433(window,'keydown',e=>{
  if (e.code === 'F9' || e.key === 'F9') {
    e.stopImmediatePropagation()
    e.preventDefault()
    jetzt.sofortSanft()
    return
  }
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.key==='F5'||e.key==='F11')return
  if(e.key==='Tab')return
  if(mit1585&&!fertig&&spiel&&e.key!=='Escape'){
   if(!e.isTrusted||!hier1585())return
   if(!e.repeat&&bereit1585&&ctx.state==='running'&&
      (e.code==='KeyF'||e.code==='KeyJ'))da1585()
  }
  e.stopImmediatePropagation()
  if(e.repeat){e.preventDefault();return}
  if(e.key==='Escape'){e.preventDefault();if(gestoppt||!aktiv||fertig)ende();else ruhe();return}
  if(e.code==='Space'&&aktiv&&!gestoppt&&!ab&&!fertig&&
     !(e.target instanceof HTMLButtonElement&&feld.contains(e.target))){
     e.preventDefault();spiel.griff(e);return
  }
  if(e.key==='Enter'||e.key===' '){
   if(e.target instanceof HTMLButtonElement&&feld.contains(e.target))return
   e.preventDefault()
   if(fertig)zumHeft636()
   else if(gestoppt||wartet||bereit1585)los433()
   return
  }
  if(e.code==='KeyF'||e.code==='KeyJ'){
   if(!ab&&!fertig&&aktiv&&!gestoppt)spiel.griff(e)
   else if(pilot1672&&status.phase==='bereit1672'&&e.code==='KeyF'&&e.isTrusted){
    if(ctx.state!=='running'||halt612){tor1672.zu();los433()}
    else if(status.frei1672)los433(e)
   }
   e.preventDefault()
  }
 },{capture:true})
 try{
  ctx=new AudioContext({latencyHint:'interactive',sampleRate:48000})
  ctx.resume().catch(()=>{})
  still()
  bereit444=(async()=>{
   const datei636='/anfang/roman/mina_wg_'+(en?'en':'de')+'.mp3'
   for(let versuch=0;versuch<2;versuch++){
    if(sprachende475.signal.aborted||ab)return
    try{
     const r=await fetch(datei636,{signal:sprachende475.signal})
     if(r.ok){
      const q=await ctx.decodeAudioData(await r.arrayBuffer())
      if(q?.duration>0){mina444=q;return}
     }else if(r.status<500&&r.status!==408)break
    }catch{}
    if(!versuch&&!sprachende475.signal.aborted)await new Promise(r=>setTimeout(r,180))
   }
   stumm636=true
   weckende636()
  })()
  const eintritt={werte:{...m.v},wer:null}
  const [bau]=await Promise.all([pakete.hole(eintritt,szenenende.signal),anfassen()])
  if(szenenende.signal.aborted)return
  still();teil(1,wort('Das Pult geht an.','Powering up the decks.'))
  const katalog=await ton?.katalog
  if(ab||fertig||szenenende.signal.aborted)return
  spiel=await bau.traum433({ctx,signal:szenenende.signal,rahmen,status,teil,wort,griff,werte:{...hoerwerte(),traumlicht:jetzt.traumlicht},katalog,erwache,fehler,ausklang838})
  if(szenenende.signal.aborted)return
  an433(ctx,'statechange',()=>{
   if(ab||fertig||szenenende.signal.aborted)return
   if(aktiv&&(ctx.state==='suspended'||ctx.state==='interrupted')&&!gestoppt){ruhe();return}
   if(ctx.state!=='running')return
   if(document.hidden){if(aktiv)ruhe();else deckHalten597();return}
   if(gestoppt&&!wartet&&!imStart){deckHalten597();return}
   if(wartet&&!imStart)los433()
  })
  await los433()
 }catch(e){fehler(e)}
}
  function lese(nr, ziel, zusatz, schonWach=false) {
    if(!schonWach&&nr===0&&ziel?.art==='auftritt'&&ziel.raum==='barn'&&!zusatz&&!ziel.fortsetzen&&!ziel.plus&&!ziel.vomSoundcheck&&!ziel.geschichte?.bseite&&!ziel.geschichte?.zweiterBarn&&m.erstesSet&&!a.stand.toncheck&&!schon433(m.gast?.id??a.wer?.id??null)){
      if (!gewarnt || !m.stand.lichtGewaehlt)
        return lichtfrage(null, null, () => lese(nr, ziel, zusatz, schonWach))
      return vorDemBarn433(ziel, () => lese(0, ziel, zusatz, true))
    }
    if (kurs || aufbruch || grenze) return
    // Nur KissKat ist noch eine offene Einladung und erzählt bereits
    // die Folge der früheren Wahl. Der Rückblick startet kein Set.
    if (nr === 12 && m.karte.fertig !== true) return
    const antwort = ziel?.geschichte?.westlicht
    const rueckblick = nr === 9 && ziel?.kapitel === 9 && ziel.raum === 'kisskat' &&
      !m.stand.karriere.besuche.kisskat && antwort == null && westlichtOffen(m.stand.karriere)
    if (rueckblick) {
      nr = 7
      ziel = { ...ziel, rueckblick: true }
    }
    const wahl = antwort == null ? m.karte.buch.wahl : { ...m.karte.buch.wahl, 7: antwort }
    druck.inert = true
    let da = false, epilog = false
    const aus = () => {
      ton?.buchklang()
      ton?.foyer.wechsel('menue')
      signal.removeEventListener('abort', aus)
    }
    if (nr === 0 && ziel?.geschichte?.zweiterBarn) zusatz = 2
    if (nr === 3 && (ziel?.plus === 2 || ziel?.plus === 3)) zusatz = ziel.plus - 1
    const fach = nr === 0 && zusatz === 2 ? 13 : nr === 3 && zusatz ? 13 + zusatz : nr
    const rueck2252 = nr === 12 && !ziel && zusatz === 'applaus857' && m.mina2252
    const seite = kurs = erzaehle({ el, nr, zusatz, fertig857: m.karte.fertig === true, sprache: m.sprache, ziel, signal, wechsel: waehleSprache, wahl,
      profil: rueck2252 || rueckblick || a.ohneStand ? null : a.wer?.id, speicher: rueck2252 || rueckblick ? null : lesefach?.(fach, !ziel),
      umgeblaettert: index => {
        // Nur ein eigener Seitenwechsel nach Sunrise. Die Lesestelle allein zählt nicht.
        epilog = !ziel && nr === 12 && index === 1 && m.karte.fertig === true
        if (da && ton && kurs === seite && !signal.aborted)
          blattTon(ton, nr, seite, ziel, wahl, stumm, epilog)
      },
      ende: (weiter, entscheidung) => {
        aus()
        kurs = null
        druck.inert = false
        if (nr === 12 && !ziel && zusatz === 'applaus857' && m.seite === 'start') {
          if (seite.index < 0 && !a.ohneStand && a.wer?.id && a.wer.id === m.gast?.id) {
            m.spaeter2252 = a.wer.id
            if (m.mina2252) m.markieren('mina2252')
          } else if (rueck2252) {
            m.spaeter2252 = null
            m.markieren('karriere')
          }
        }
        if (weiter && rueckblick && entscheidung?.nr === 7)
          return lese(9, { ...ziel, rueckblick: false,
            geschichte: { ...ziel.geschichte, westlicht: entscheidung.antwort } })
        if (weiter && ziel && !rueckblick) {
          if (entscheidung?.nr === 3 && entscheidung.antwort === 0) {
            // Der Gast tritt erst beim Öffnen des Spieltors fest für Mina ein.
            const wasser = m.karte.orte[3], wiese = m.karte.orte[0]
            if (nr !== 3 || ziel.kapitel !== 3 || ziel.raum !== 'waterbridge' || ziel.fortsetzen ||
                ziel.plus || m.karte.plus || wahl[3] != null || wasser.besucht || !m.darfStarten(ziel))
              return zeige(true)
            ziel = { ...ziel, raum: wiese.raum, adresse: wiese.adresse, neu: true, plus: 1 }
          }
          return los(entscheidung ? { ...ziel, geschichte: { ...ziel.geschichte, entscheidung } } : ziel, seite.uebergeben)
        }
        zeige(true)
      } })
    signal.addEventListener('abort', aus, { once: true })
    anfassen().then(() => {
      if (kurs !== seite || !ton || signal.aborted) return
      // Der freiwillige Soundcheck hatte den Vorhörweg vorübergehend auf null gestellt.
      if (ziel) ton.hoere(ziel, hoerwerte(), true)
      da = true
      blattTon(ton, nr, seite, ziel, wahl, stumm, epilog)
    })
  }
  function sammlung() {
    if (kurs || aufbruch || grenze) return
    ton?.foyer.wechsel('sammlung')
    druck.inert = true
    kurs = zeigeSammlung({ el, sprache: m.sprache, name: m.gast?.name || m.stand.name, karte: m.karte,
      sicher: sicher(m.karte.koennen), signal, wechsel: waehleSprache, zurWidmung: true,
      ende: () => { kurs = null; druck.inert = false; zeige(true) } })
  }
  async function ueben() {
    if (kurs) return
    const kursLeben = new AbortController()
    const stopp = () => kursLeben.abort()
    signal.addEventListener('abort', stopp, { once: true })
    const wartet = kurs = {
      art: 'soundcheck',
      taste(k) {
        if (k !== 'Escape') return
        signal.removeEventListener('abort', stopp)
        kursLeben.abort()
        kurs = null
        druck.inert = false
        zeige(true)
      }
    }
    druck.inert = true
    ton?.griff(0)
    ton?.stelle({ ...m.v, laut: 0 })
    try {
      await anfassen()
      if (signal.aborted || kurs !== wartet) return
      ton?.wecke()
      ton?.griff(0)
      ton?.stelle({ ...m.v, laut: 0 })
      const tafel = await kurstafel({
        eltern: el, a, m, ton, stumm, wechsel: waehleSprache, signal: kursLeben.signal,
        umschalten: wert => { stumm = wert },
        fertig: ({ start, gespeichert }) => {
          signal.removeEventListener('abort', stopp)
          kurs = null
          druck.inert = false
          if (!gespeichert) sage(ut('fehler.uebungLokal'))
          if (!start || m.frei2944) return zeige(true)
          los(einstiegZiel(m))
        }
      })
      if (kurs === wartet) kurs = tafel
    } catch (e) {
      signal.removeEventListener('abort', stopp)
      kursLeben.abort()
      if (kurs !== wartet) return
      console.warn('Soundcheck', e.message)
      el.querySelector('#pultkurs')?.remove()
      kurs = null
      druck.inert = false
      zeige(true)
      sage(ut('fehler.soundcheckFehl'))
    }
  }
  function aktion(w) {
    if (signal.aborted) return
    if (aufbruch) {
      if (aufbruch.vorlauf && w.taste !== 'F9') return aufbruch.vorlauf.taste(w)
      if (w.taste === 'Escape') return aufbruch.laden.abbrechen()
      if (aufbruch.laden.feld.parentNode) {
        const { esc } = aufbruch.laden
        if (w.taste === 'Tab') return esc.focus({ preventScroll: true })
        if (document.activeElement === esc && (w.taste === 'Enter' || w.taste === ' ')) return aufbruch.laden.abbrechen()
      }
      if (w.taste === 'F9') {
        aufbruch.sanft = true
        if (aufbruch.spiel) aufbruch.spiel.lichtwahl.sofortSanft()
        else schreib('sanft', true)
      }
      return
    }
    if (kurs) {
      if (w.taste === 'Tab') return kurs.tab?.(w.shiftKey)
      // 1474. Auch beim Halten eines Pfeils nur ein Blatt im Comic wechseln.
      if (kurs.art === 'comic' && w.repeat && (w.taste === 'ArrowRight' || w.taste === 'ArrowLeft')) return
      if (kurs.art === 'soundcheck' && w.taste === 'ArrowLeft' && w.repeat) return
      if (w.taste === 'F9') {
        if (kurs.art === 'traum') return kurs.sofortSanft()
        if (m.stand.lichtGewaehlt) { m.v.sanft = true; a.stelle('sanft', true) }
        return
      }
      if (w.taste) kurs.taste?.(w.taste, w.code)
      return
    }
    if (frageOffen) {
      if (w.taste === 'Enter' && (w.repeat || w.gepuffert)) return
      return frageOffen(w.taste ?? '', w.shiftKey)
    }
    if (w.spielstand || w.taste === 'F8') return dateimenue()
    if (grenze) {
      if (grenze.wechsel) return
      if (wartend.length < 48) wartend.push({ ...w, gepuffert: true })
      if (!w.id && !['Enter', 'F9'].includes(w.taste)) { wort(m, w); male() }
      else if (w.taste === 'Enter' || w.id) papier.style.opacity = '.76'
      return
    }
    papier.style.opacity = ''
    if (w.taste === 'F9') { if (m.stand.lichtGewaehlt) schreib('sanft', true); return zeige() }
    const vorher = m.f, schritt = vorher.schritt, id = vorher.id
    if (rueckkehr188 && (w.id || ['Escape', 'Enter', ' '].includes(w.taste))) sage('')
    const r = wort(m, w)
    if (typeof r?.wechsel2944 === 'boolean') return wechsel2944(r.wechsel2944)
    if (vorher.seite === 'runde' && (vorher !== m.f || schritt !== m.f.schritt)) ton?.griff(m.f.schritt ?? 0)
    if (r?.sammlung) return sammlung()
    if (Number.isInteger(r?.comic)) return lese(r.comic, null, r.zusatz)
    if (Number.isInteger(r?.spiel?.kapitel)) return lese(r.spiel.kapitel, r.spiel)
    if (r?.kurs === 'tutorial') return los(einstiegZiel(m))
    if (r?.kurs === 'soundcheck') return ueben()
    if (r?.gesperrt) {
      // Die Aufgabe steht schon im Fuß. Hier nur den gewählten Floor bestätigen.
      const ort = m.seite === 'karriere' && m.karte.orte.find(v => v.raum === r.gesperrt && !v.offen)
      if (ort?.raum === 'sunrise' && m.generalprobe) sage('', ort.raum)
      else if (ort) sage(ut('gesperrt.meldung', { raum: m.raumtitel(ort.raum), hinweis: '' }).trim(), ort.raum)
      else {
        sage(r.hinweis)
        meldeLeise(r.hinweis)
      }
      return zeige()
    }
    if (r?.gast) {
      papier.style.opacity = '.76'
      return lade(a.waehle(r.gast), true)
    }
    if (r?.licht) return lichtfrage()
    if (r?.stelle) {
      if (r.stelle === 'laut') stumm = false
      if (r.stelle === 'raum' && m.v.anlage !== 'mitte') {
        m.v.anlage = 'mitte'
        schreib('anlage', 'mitte')
      }
      if (r.stelle === 'layout') lehrstand = null
      schreib(r.stelle, r.wert)
    }
    if (r?.spiel) return los(r.spiel)
    const fokus = !w.repeat && !w.gepuffert && vorher === m.f && id !== m.f.id &&
      ['start', 'karriere', 'ort'].includes(m.seite) && !m.marke?.gesperrt
    zeige(m.f !== vorher, fokus ? (w.taste === 'ArrowUp' ? -1 : w.taste === 'ArrowDown' ? 1 : 0) : 0)
  }
  an(spracheBox, 'click', e => {
    const knopf = e.target.closest('button[data-wert]')
    if (!knopf || aufbruch || frageOffen) return
    e.stopPropagation()
    wecke()
    waehleSprache(knopf.dataset.wert)
  })
  an(window, 'keydown', e => {
    if (e.key === 'F11' || bildschirm.taste(e)) return
    if (taste413(e, aufbruch)) return
    if (!aufbruch?.abbruch && aufbruch?.sichtbar <= performance.now()) {
      // Vor dem ersten Esc des Spiels muss auch der Rückweg frei sein.
      // Die echte Taste erreicht anschließend wie bisher die Eingabe.
      if (e.code === 'Escape' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) aufbruch.oeffneJetzt()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.key === 'F5') return
    if (m.seite === 'start' && !aufbruch && !frageOffen && !kurs && !grenze &&
        !druck.inert && !druck.hidden && quellentaste158(e, plakat.fuss)) return
    wecke()
    // Auch beim Vorhören gilt F9. Die Platte, der Fokus und der Dialog bleiben stehen.
    if (kurs?.art === 'plattenwahl' && !kurs.wartet181 && (e.key === 'F9' || e.code === 'F9')) {
      e.stopImmediatePropagation()
      e.preventDefault()
      if (!e.repeat) aktion({ taste: 'F9' })
      return
    }
    // Der Dialog verarbeitet die Taste selbst, auch bei Fokus auf einem Knopf.
    if (kurs?.art === 'traum' || kurs?.art === 'toncheck' || kurs?.art === 'plattenwahl' && !kurs.wartet181) return
    // Sofortige Sprachumschaltung per Tastatur (F2) bei unverändertem Menüfokus.
    if (e.key === 'F2' && !aufbruch && !frageOffen) {
      e.stopImmediatePropagation()
      e.preventDefault()
      if (!e.repeat) waehleSprache(menueSprache === 'de' ? 'en' : 'de')
      return
    }
    // F2 bleibt im Dialog verfügbar. Tab, Text und Esc gehören dem Dialog.
    if (kurs?.art === 'spielstand') return
    if (e.target?.was?.spielstand && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) dateimenue()
      return
    }
    // Tastaturbedienung direkt auf #sprache; danach sofort weiter mit Pfeilen und Eingabe im Menü.
    if (!aufbruch && !frageOffen && e.target instanceof HTMLElement && spracheBox.contains(e.target)) {
      const b = e.target.closest('button[data-wert]')
      if (b && (e.key === 'Enter' || e.key === ' ')) {
        e.stopImmediatePropagation()
        e.preventDefault()
        if (!e.repeat) waehleSprache(b.dataset.wert)
        return
      }
      if (b && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.stopImmediatePropagation()
        e.preventDefault()
        const idx = spracheKnoepfe.indexOf(b)
        spracheKnoepfe[(idx + 1) % spracheKnoepfe.length].focus({ preventScroll: true })
        return
      }
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        e.preventDefault()
        fokusZurueck()
        return
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.stopImmediatePropagation()
        e.preventDefault()
        fokusZurueck()
        aktion({ taste: e.key, code: e.code, shiftKey: e.shiftKey, repeat: e.repeat })
        return
      }
    }
    if (kurs?.art !== 'comic' && kurs && e.target instanceof HTMLButtonElement && (e.key === 'Enter' || (e.key === ' ' && !kurs.tippen))) {
      if (e.repeat) e.preventDefault()
      return
    }
    e.stopImmediatePropagation()
    e.preventDefault()
    if (e.repeat && !e.key.startsWith('Arrow') && e.key !== 'Backspace') return
    aktion({ taste: e.key, code: e.code, shiftKey: e.shiftKey, repeat: e.repeat })
  })
  an(window, 'popstate', e => {
    if (!aufbruch?.eingetragen) return
    // Nach einem angenommenen Anschlag wie bei Esc sofort übergeben.
    // Derselbe popstate erreicht dann den regulären Rückweg des Spiels.
    if (!aufbruch.abbruch && aufbruch.uebernommen) return aufbruch.oeffneJetzt()
    e.stopImmediatePropagation()
    const vorher = aufbruch.vorher
    aufbruch.laden.abbrechen()
    history.replaceState(null, '', vorher)
  })
  const spielgriff = e => { if (!e.target?.closest?.('a[data-quellen]')) wecke() }
  an(window, 'pointerdown', spielgriff)
  an(window, 'click', spielgriff)
  an(schalter, 'click', e => { const b = e.target.closest('button'); if (b?.was && !b.disabled) aktion(b.was) })
  an(schalter, 'pointermove', e => {
    if (e.pointerType === 'touch' || e.buttons || aufbruch || frageOffen || kurs || grenze || e.clientX === x && e.clientY === y) return
    x = e.clientX; y = e.clientY
    // Beim Weg zur Sprache oder Bestätigung bleibt die laufende Namenssuche erhalten.
    if (m.seite === 'spieler' && m.f.wort && !m.f.frisch) return
    const id = e.target.closest('button')?.was?.id
    if (id && id !== m.f.id) { m.markieren(id); zeige() }
  })
  an(window, 'resize', passeEin)
  an(window, 'pagehide', e => {
    kurs?.sichere?.()
    if (e.persisted) { ton?.foyer.verdeckt(true); ton?.ctx.suspend().catch(() => {}); return }
    ton?.beende()
    ton?.ctx.close?.().catch(() => {})
    entferne()
  })
  an(window, 'pageshow', e => {
    if (!e.persisted) return
    ton?.foyer.verdeckt(document.hidden)
    if (!document.hidden && freigabe) ton?.wecke()
    if (!aufbruch && !grenze && !kurs) {
      lade(a.lade())
      if (m.seite === 'start') plakat.satz.textContent = traum(m.sprache)
      loese1797 = zeilen1797(plakat, m.seite, m.sprache === 'en')
    }
  })
  an(document, 'visibilitychange', () => {
    ton?.foyer.verdeckt(document.hidden)
    if (!document.hidden && freigabe) ton?.wecke()
    else if (document.hidden) kurs?.sichere?.()
  })
  let versuch
  function anfassen() {
    return versuch ??= tonbaustein.then(modul => {
      if (signal.aborted || !modul) return
      ton = new modul.Vorhoeren(a)
      if (freigabe) ton.wecke()
      if (!grenze && !aufbruch && kurs?.art !== 'plattenwahl') {
        ton.menue(angeschaut(m), (kurs?.art === 'soundcheck' || kurs?.art === 'toncheck') ? { ...m.v, laut: 0 } : hoerwerte())
      }
    }).catch(e => console.warn('Hinter der Tür', e.message))
  }
  syncSprache()
  lade(da)
  passeEin()
  // Für neue Gäste lädt direkt die Wiese; für eine vorhandene Nacht der gespeicherte Ort.
  umzug = setTimeout(() => { if (!signal.aborted && !titelbild) holeFoto(m.raum, true) }, 75)

  for (const e of erste) {
    wecke()
    if (e.key === 'F2') waehleSprache(menueSprache === 'de' ? 'en' : 'de')
    else aktion({ ...e, taste: e.key })
  }
  requestAnimationFrame(() => { if (!signal.aborted) setTimeout(anfassen, 0) })
}

function quellenlink158(fuss,en) {
  const a = fuss.ownerDocument.createElement('a')
  a.dataset.quellen = ''
  a.href = en ? '/quellen/index.html?lang=en' : '/quellen/index.html?lang=de'
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.textContent = en ? 'F4 · Sources & licenses' : 'F4 · Quellen & Lizenzen'
  a.title = a.textContent + (en ? ' (opens in a new tab)' : ' (öffnet einen neuen Tab)')
  a.setAttribute('aria-label',a.title)
  a.setAttribute('aria-keyshortcuts','F4')
  fuss.firstElementChild.append(a)
}
function quellentaste158(e,fuss) {
  if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return false
  const link = fuss.querySelector('a[data-quellen]')
  if (!link || !(e.key === 'F4' || e.target === link && (e.key === 'Enter' || e.key === ' '))) return false
  e.preventDefault()
  e.stopImmediatePropagation()
  if (!e.repeat) link.click()
  return true
}

function grafikhilfeFenster185(el, grund, sprache, wechsel, ende, signal) {
  const d = document.createElement('dialog')
  const verlust3104 = grund === 'B1304_LICHT'
  d.dataset.grafikhilfe = verlust3104 ? 'verlust' : grund === 'B185_BPTC' ? 'bptc' : 'vertex'
  d.setAttribute('aria-labelledby', 'grafik185-titel')
  d.setAttribute('aria-describedby', 'grafik185-hilfe')
  d.style.cssText = 'background:#121216;color:var(--plakat-papier);border:1px solid var(--plakat-linie-stark);border-top:3px solid var(--akzent);box-shadow:0 0 0 100vmax #050507ba;width:min(34em,92vw);max-height:90vh;overflow:auto;overflow-wrap:anywhere;padding:clamp(16px,4vmin,44px);font:400 clamp(16px,2vh,24px)/1.45 var(--plakat-grotesk)'
  const titel = document.createElement('h2')
  titel.id = 'grafik185-titel'
  titel.style.cssText = 'font-size:1.55em;line-height:1.13;margin:0;text-wrap:balance'
  const hilfe = document.createElement('p')
  hilfe.id = 'grafik185-hilfe'
  hilfe.style.cssText = 'color:var(--plakat-leise);margin:1em 0 1.4em'
  const fuss = document.createElement('div')
  fuss.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:.6em;flex-wrap:wrap'
  const menue = document.createElement('button'), f2 = document.createElement('button')
  for (const b of [menue, f2]) {
    b.type = 'button'
    b.style.cssText = 'border:1px solid var(--plakat-linie-stark);font:inherit;font-weight:600;cursor:pointer;background:transparent;color:inherit;padding:.55em .9em;outline-offset:3px'
  }
  menue.dataset.menue = ''
  menue.setAttribute('aria-keyshortcuts', 'Enter Escape')
  menue.style.background = 'var(--akzent)'
  menue.style.color = 'var(--plakat-russ)'
  f2.setAttribute('aria-keyshortcuts', 'F2')
  function aktualisiereSprache(lang) {
    d.lang = lang
    const en = lang === 'en'
    if (verlust3104) {
      titel.textContent = en ? 'Graphics interrupted' : 'Grafik unterbrochen'
      hilfe.textContent = en
        ? 'The browser lost the 3D view while loading the room. Go back to the menu and try again.'
        : 'Beim Laden des Raums hat der Browser die 3D-Ansicht verloren. Geh zurück ins Menü und versuche es noch einmal.'
    } else {
    titel.textContent = grund === 'B185_BPTC'
      ? en ? 'BPTC texture compression is unavailable' : 'BPTC-Texturkompression fehlt'
      : en ? 'Vertex shader textures are unavailable' : 'Texturen im Vertex-Shader fehlen'
    hilfe.textContent = en
      ? 'This set needs a graphics feature your browser can’t use right now. Turn on graphics acceleration and restart your browser. If that doesn’t help, try another device.'
      : 'Für das Set braucht dein Browser diese Grafikfunktion. Aktiviere die Grafikbeschleunigung und starte den Browser neu. Falls das nicht hilft, versuche es auf einem anderen Gerät.'
    }
    menue.textContent = en ? 'Back to menu' : 'Zum Menü'
    f2.textContent = en ? 'F2 · DE' : 'F2 · EN'
    f2.setAttribute('aria-label', en ? 'Switch to German (F2)' : 'Auf Englisch wechseln (F2)')
    if (d.open) menue.focus({ preventScroll: true })
  }
  function schliessen() {
    if (!d.open) return
    signal.removeEventListener('abort', schliessen)
    d.close()
    d.remove()
    if (!signal.aborted) ende()
  }
  menue.onclick = schliessen
  f2.onclick = () => wechsel(d.lang === 'en' ? 'de' : 'en')
  d.oncancel = e => { e.preventDefault(); schliessen() }
  signal.addEventListener('abort', schliessen, { once: true })
  aktualisiereSprache(sprache)
  fuss.append(menue, f2)
  d.append(titel, hilfe, fuss)
  el.append(d)
  d.showModal()
  menue.focus()
  return {
    art: 'grafikhilfe185', aktualisiereSprache,
    taste(k) {
      if (!d.open) return
      if (k === 'Escape') return schliessen()
      if (k === 'Enter' || k === ' ') {
        if (document.activeElement === f2) return f2.click()
        schliessen()
      }
    },
    tab() { (document.activeElement === menue ? f2 : menue).focus() }
  }
}

async function einsatz413(s, plan, signal, en, zeit, ruhig1398) {
  const erste2073 = ruhig1398 && s.tafel?.erste2073
  const { ctx } = s, { feld, esc } = plan.laden
  const status = feld.querySelector('#aufbau-status')
  const vorher = status.textContent
  let seit = performance.now(), start
  const aktiv = () => !plan.abbruch && !signal.aborted && !s.tor.vorbei && !s.ruht413
  function weg() {
    if (!start) return
    start.onclick = null
    start.remove()
    start = plan.start413 = null
    status.style.gridColumn = ''
    if (!plan.abbruch) status.textContent = vorher
  }
  function freigabe(e) {
    if (!e.isTrusted || !aktiv() || document.hidden || !start || ctx.state === 'closed') return
    // Nur im echten Klick oder Tastendruck. Ein blockiertes Promise
    // darf weder Esc noch einen späteren Versuch festhalten.
    const knopf = start
    const fehlt = () => {
      if (aktiv() && start === knopf && ctx.state !== 'running')
        status.textContent = en ? 'Allow audio and try again.' : 'Ton zulassen und erneut versuchen.'
    }
    try { ctx.resume().catch(fehlt) } catch { fehlt() }
  }
  try {
    while (aktiv()) {
      if (ctx.state === 'closed') return plan.laden.abbrechen()
      const jetzt = ctx.currentTime
      if (erste2073 && (document.hidden || ctx.state !== "running" || jetzt <= zeit)) erste2073.seit = null
      if (ctx.state === 'running' && jetzt > zeit) {
        weg()
        if (!(jetzt < s.tor.zeit - .35) &&
            !(ruhig1398 && jetzt < s.tor.zeit && s.tor.einstieg?.art === 'auftritt' &&
              !s.tor.einstieg.wieder && (s.buehne?.raum?.id === 'rombus' || s.buehne?.raum?.id === 'kisskat') &&
              s.regie?.moment === 'einlass' && s.regie.schlange?.length > 0 &&
              !s.schreiben?.zeile && !s.eingabe?.umleitung && !s.lichtwahl?.offen && !s.tafel?.vorher)) {
          if (!erste2073 || !fehlt2073(s, erste2073, status, en)) return
        }
        seit = performance.now()
      } else if (!start && !document.hidden && performance.now() - seit >= 450) {
        plan.laden.stopp()
        start = plan.start413 = document.createElement('button')
        start.type = 'button'
        start.textContent = en ? 'Start game · Enter' : 'Spiel starten · Enter'
        start.onclick = freigabe
        status.style.gridColumn = '1 / -1'
        status.textContent = en ? 'Audio has not started yet.' : 'Der Ton läuft noch nicht.'
        feld.insertBefore(start, esc)
        if (document.activeElement !== esc) start.focus({ preventScroll: true })
      }
      zeit = jetzt
      await naechstesBild()
    }
  } finally { weg(); if (erste2073) s.tafel.erste2073 = null }
}
function taste413(e, plan) {
  const start = plan?.start413
  if (!start || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return false
  const esc = plan.laden.esc, zurueck = document.activeElement === esc
  if (!['Tab', 'Enter', ' '].includes(e.key)) return false
  e.preventDefault()
  e.stopImmediatePropagation()
  if (!e.repeat) {
    if (e.key === 'Tab') (zurueck ? start : esc).focus({ preventScroll: true })
    else if (zurueck) plan.laden.abbrechen()
    else start.onclick(e)
  }
  return true
}



function anfang871(ziel,karte,paar) {
  return ziel?.art==='auftritt' && ziel.raum==='barn' && !ziel.fortsetzen && !ziel.plus &&
    !ziel.geschichte?.bseite && !ziel.geschichte?.warm && !ziel.geschichte?.ueben &&
    karte?.begonnen===false && paar?.raum==='barn' &&
    paar.a?.id==='estate' && paar.a.takt===32 &&
    paar.b?.id==='ag' && paar.b.takt===40 ? 'b' : 'a'
}

function wahl1782(suche){
  const q=new URLSearchParams(suche)
  const werte=[...q.getAll('ankunft1734'),...q.getAll('ankunft1782')]
  if(werte.length===0)return null
  return werte.length===1&&werte[0]==='1'
}

function zeilen1797(p,seite,en){
 if(seite!=='start'&&seite!=='karriere')return null
 const start=seite==='start',lade=en?'Loading…':'Lädt …'
 const rueck=[]
 function merke(e,k,w){
  if(!e||e[k]===w)return
  const vorher=e[k]
  rueck.push(()=>{e[k]=vorher})
  e[k]=w
 }
 // Die ursprünglichen Texte setzt renderPlakat beim nächsten Druck selbst.
 // Nur die vorübergehenden Sperren und die Sichtbarkeit müssen wir lösen.
 p.nav.setAttribute('aria-busy','true')
 for(const zeile of p.nav.querySelectorAll('.plakat-reihe')){
  const id=zeile.dataset.id
  if(start&&!['karriere','weiter','tutorial','frei2942','ort','takt'].includes(id))continue
  const taste=zeile.querySelector('button.plakat-zeile')
  const name=zeile.querySelector('.plakat-zeile-name')
  const info=zeile.querySelector('.plakat-zeile-info')
  if(start&&name&&zeile.dataset.modus2943==='story')name.textContent=en?'Story mode':'Story-Modus'
  else if(start&&name){
   if(id==='karriere')name.textContent=lade
   if(id==='tutorial')name.textContent='Tutorial'
   if(id==='weiter')name.textContent=en?'Continue':'Weiter'
  }
  if(info)info.textContent=!start&&zeile.dataset.aktiv==='true'?lade:''
  for(const b of zeile.querySelectorAll('button')){
   merke(b,'disabled',true)
   if(b!==taste)merke(b.style,'visibility','hidden')
  }
 }
 if(start)p.kicker.textContent='BERLIN'
 for(const e of [p.kontext,p.orttafelSlot,p.pultuhr,p.nachricht,!start&&p.vorspann]){
  if(e)merke(e.style,'visibility','hidden')
 }
 for(const b of p.blatt.querySelectorAll('.plakat-titelknopf,button.plakat-fuss-rechts'))merke(b,'disabled',true)
 return ()=>{
  for(const loesen of rueck)loesen()
  p.nav.removeAttribute('aria-busy')
 }
}

function wahl1905(suche){
  const w=new URLSearchParams(suche).getAll('einlass1905')
  return w.length===0||w.length===1&&w[0]==='1'
}

function wahl2073(suche,standard=false) {
  const w=new URLSearchParams(suche).getAll('eingang2073')
  return w.length===0 ? standard : w.length===1 && w[0]==='1'
}
function fehlt2073(s,p,status,en) {
  const r=s.regie,w=s.schreiben,t=s.tafel
  if(s.tor.einstieg?.art!=='auftritt'||s.tor.einstieg.wieder||r?.moment!=='einlass'||
     r.wartet||r.wahl?.offen||r.vorhin?.offen||s.eingabe?.umleitung||s.lichtwahl?.offen||t.vorher||t.wahl||t.liste||
     t.antwort||t.paar?.offen||!w||(!w.zeile&&!r.schlange?.length))return false
  if(document.hidden||s.ctx.currentTime<s.tor.zeit) {
    p.seit=null
    return true
  }
  if(!w.zeile&&!p.tick&&r.uhr.schlagAmOhr()>=r.textAb) {
    p.tick=true
    r.tick()
  }
  const z=w.zeile
  if(z&&(w.fertig||!w.erwartet||w.pos!==0||z.geschenkt?.includes(w.pos)||z.sagt||z.selbst))return false
  if(z) {
    const passt=()=>!t.schmutzig&&!t.ruhe&&!t.vorher&&!t.ruf&&t.text===z.text&&
      t.pos===w.pos&&t.text[t.pos]===w.erwartet&&p.reihe&&p.reihe===t.reihen[t.reihe]
    if(passt())return false
    if(!p.bild&&!t.ruf) {
      p.bild=true
      if(t.ruhe||t.text!==z.text||t.pos!==w.pos)t.hole(z,w.pos)
      t.schmutzig=true
      t.bild(performance.now())
      if(passt())return false
    }
  }
  // Keine zusätzliche Schleife. Nur anhaltendes Fehlen nach dem eigenen
  // Versuch zählt. Für einen einzigen stockenden Bildaufbau kein Abbruch.
  const jetzt=performance.now()
  p.seit??=jetzt
  if(!p.hilfe&&jetzt-p.seit>=5000) {
    status.textContent=en?'First line missing. Esc returns to the menu.':'Erste Zeile fehlt. Esc führt zurück zum Menü.'
    p.hilfe=true
    p.seit=jetzt
  } else if(p.hilfe&&jetzt-p.seit>=10000) {
    // Vorraum stellt die vorherige Adresse wieder her und schließt das Tor.
    throw Error('2073 Einlass ohne gezeichneten Auftrag')
  }
  return true
}
