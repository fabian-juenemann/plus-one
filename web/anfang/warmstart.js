/** Vor dem Spielstart. Keine Spieluhr, kein Schreibfenster, kein eigener Stand. */
import de from '../layouts/de.js'
import us from '../layouts/us.js'
import { unsicher } from '../kern/koennen.js'

export function warmstart({ el, m, tempo, probe, ziel, signal, vor2805 }) {
  const hand = m.karte.koennen
  const layout = m.v.layout === 'us' ? us : de
  const zeilen = probe({ layout, sprache: m.sprache, textSprache: m.v.sprache, warm: true, tempo,
    oe: !!m.stand.geuebt, schwach: unsicher(hand), folge: (m.stand.karriere?.folge ?? 0) + 1,
    bekannt: Array.from('abcdefghijklmnopqrstuvwxyz ').filter((_, i) => hand.best[i] > 0).join('') })
  if (!zeilen.length || signal.aborted) return { fertig: Promise.resolve(!signal.aborted), taste() {} }
  const tasten = new Map(layout.reihen.flatMap(([, , , t]) => t.map(([code, klein]) => [code, klein])))
  tasten.set('Space', ' ')
  const en = m.sprache === 'en', ende = Promise.withResolvers()
  const raum = m.karte.orte.find(v => v.raum === ziel.raum)
  let nr = 0, pos = 0, pause = false, zu = false
  const rueck2805=filtergriff2805(vor2805,ziel.raum)
  function teil(p, tag, klasse, text = '') {
    const k = document.createElement(tag)
    k.className = klasse
    k.textContent = text
    p.append(k)
    return k
  }
  const feld = teil(el, 'section', '')
  feld.id = 'pultkurs'
  feld.tabIndex = -1
  feld.lang = m.sprache
  feld.setAttribute('role', 'dialog')
  feld.setAttribute('aria-modal', 'true')
  feld.setAttribute('aria-labelledby', 'kursziel')
  const leiste = teil(feld, 'header', 'leiste')
  const zurueck = teil(leiste, 'button', '', en ? 'Esc · Back' : 'Esc · Zurück')
  teil(leiste, 'span', '', m.stand.name)
  const flaeche = teil(feld, 'div', 'flaeche')
  const pult = teil(flaeche, 'div', 'pult')
  const schritt = teil(pult, 'div', 'schritt')
  const titel = teil(pult, 'h1', '', 'Warm-up')
  titel.id = 'kursziel'
  const tipp = teil(pult, 'p', 'tipp')
  const folge = teil(pult, 'div', 'folge')
  folge.style.fontSize = 'min(6vw, 8vh)'
  const info = teil(pult, 'div', 'info')
  info.setAttribute('role', 'status')
  const rechts = teil(flaeche, 'aside', 'motiv')
  rechts.style.backgroundImage = 'url("/anfang/orte/' + raum.raum + '.webp")'
  teil(rechts, 'b', '', m.raumtitel(raum.raum))
  const vorabend1217 = ziel.raum === 'sunrise' && ziel.kapitel === 11 && ziel.neu === true &&
    !ziel.fortsetzen && ziel.geschichte?.vorlauf === true
  teil(rechts, 'p', '', vorabend1217
    ? en ? 'Sunrise starts after the warm-up. Take your time.' : 'Sunrise beginnt nach dem Warm-up. Lass dir Zeit.'
    : en ? 'Your set stays paused while you warm up.' : 'Während du dich warmspielst, pausiert dein Set.')
  const unten = teil(feld, 'footer', 'unten')
  const stopp = teil(unten, 'button', '')
  const skip = teil(unten, 'button', 'weiter', en ? 'Tab · Skip warm-up' : 'Tab · Warm-up überspringen')
  const griffe = griffe881(layout, en)
  const skipHinweis = en ? ' · Tab to skip' : ' · Tab überspringt'
  function male() {
    const z = zeilen[nr]
    titel.textContent = pause ? (en ? 'Paused' : 'Pause') : 'Warm-up'
    schritt.textContent = (nr + 1) + ' / ' + zeilen.length
    stopp.textContent = pause ? (en ? 'Enter · Continue' : 'Enter · Weiter') : 'Enter · Pause'
    const griff = griffe.get(z.text[pos])
    const gefuehrt = /^\S · /u.test(z.hinweis) || z.text.includes('ö')
    tipp.textContent = pause ? '' : griff && gefuehrt ? griff + skipHinweis : z.hinweis
    folge.replaceChildren()
    const l = z.text.length
    folge.style.fontSize = 'min(' + Math.min(6, 65 / l) + 'vw, 8vh)'
    if (!pause) for (let i = 0; i < l; i++)
      teil(folge, 'span', i === pos ? 'dran' : i < pos ? 'schon' : '', z.text[i] === ' ' ? '␣' : z.text[i])
    info.textContent = ''
  }
  function schliesse(weiter,ende2805=false) {
    if (zu) return
    if (!ende2805) rueck2805()
    zu = true
    signal.removeEventListener('abort', abbrechen)
    document.removeEventListener('visibilitychange', aussetzen)
    window.removeEventListener('blur', pausieren)
    feld.remove()
    ende.resolve(weiter)
  }
  const abbrechen = () => schliesse(false)
  const pausieren = () => { if (!zu) { rueck2805(); pause = true; male() } }
  const aussetzen = () => { if (document.hidden) pausieren() }
  function taste({ taste: key, code, repeat }) {
    if (zu || repeat) return
    if (key === 'Escape') return abbrechen()
    if (key === 'Tab') return schliesse(true)
    if (key === 'Enter' || key === 'Pause') { rueck2805(); pause = !pause; male(); return }
    if (pause || !key || key.length !== 1) return
    const text = zeilen[nr].text
    if ((tasten.get(code) ?? key.toLowerCase()) !== text[pos]) {
      rueck2805()
      const griff = griffe.get(text[pos])
      info.textContent = griff || (en ? 'Try the highlighted key again.' : 'Versuch die markierte Taste noch einmal.')
      return
    }
    rueck2805(true)
    if (++pos === text.length) {
      pos = 0
      if (++nr === zeilen.length) return schliesse(true,true)
    }
    male()
  }
  signal.addEventListener('abort', abbrechen, { once: true })
  document.addEventListener('visibilitychange', aussetzen)
  window.addEventListener('blur', pausieren)
  zurueck.onclick = abbrechen
  skip.onclick = () => schliesse(true)
  stopp.onclick = () => { rueck2805(); pause = !pause; male(); feld.focus() }
  male()
  feld.focus()
  return { fertig: ende.promise, taste }
}

function griffe881(layout, en) {
  const finger = en
    ? ['left little finger', 'left ring finger', 'left middle finger', 'left index finger',
        '', '', 'right index finger', 'right middle finger', 'right ring finger', 'right little finger']
    : ['linker kleiner Finger', 'linker Ringfinger', 'linker Mittelfinger', 'linker Zeigefinger',
        '', '', 'rechter Zeigefinger', 'rechter Mittelfinger', 'rechter Ringfinger', 'rechter kleiner Finger']
  const reihe = en ? ['number row', 'top row', 'home row', 'bottom row']
    : ['Zahlenreihe', 'obere Reihe', 'Grundreihe', 'untere Reihe']
  const griffe = new Map([[' ', en ? '␣ · press space with your thumb' : '␣ · Leertaste mit dem Daumen']])
  for (const [, y, , tasten] of layout.reihen) {
    for (const [, z, , f] of tasten) {
      const taste = z === 'ß' ? z : z.toUpperCase()
      griffe.set(z, [taste, finger[f], reihe[y]].join(' · '))
    }
  }
  return griffe
}

const griffe2805=new WeakMap()
function filtergriff2805(vor,raum) {
  const ctx=vor?.ctx, p=vor?.platz?.detune, lauf=vor?.abbruch?.signal
  if(!ctx||!p||!lauf||lauf.aborted||vor.platz.type!=='lowpass')return ()=>{}
  const alt=griffe2805.get(p)
  if(!alt&&p.value!==0)return ()=>{}
  alt?.()
  let bis=0
  function still(){
    if(!bis)return
    const t=ctx.currentTime
    try {
      if(t<bis&&ctx.state!=='closed'){
        const jetzt=p.value
        if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t)
        else {p.cancelScheduledValues(t);p.setValueAtTime(jetzt,t)}
        if(ctx.state==='running')p.linearRampToValueAtTime(0,t+.008)
        else p.setValueAtTime(0,t)
      }
    }catch{}
    bis=0
  }
  const zustand=()=>{if(ctx.state!=='running')still()}
  function ende(){
    still()
    ctx.removeEventListener('statechange',zustand)
    lauf.removeEventListener('abort',ende)
  }
  griffe2805.set(p,ende)
  lauf.addEventListener('abort',ende,{once:true})
  ctx.addEventListener('statechange',zustand)
  return function antwort(richtig=false){
    try {
      if(griffe2805.get(p)!==ende)return
      const t=ctx.currentTime, tuer=vor.tuer, hz=vor.menueHz
      if(!richtig||ctx.state!=='running'||document.hidden||lauf.aborted||vor.abbruch?.signal!==lauf||
         !vor.foyer?.offen||vor.foyer.phase!=='aufbruch'||vor.buchHz||vor.wartet||
         !vor.kennung||vor.kennung!==vor.klingt||vor.raum!==raum||
         !tuer?.laeuft||tuer.vorbei||tuer.stumm||tuer.zettel?.raum!==raum||
         !tuer.zettel?.platte?.id||!(t>=tuer.t0)||!(hz>=121&&hz<=255))return still()
      // Unveränderte Grundfrequenz von Vorhoeren.stelle, nur kurz abdunkeln.
      // Bei erneutem Anschlag am aktuellen Wert anschließen, keine Warteschlange.
      const ziel=1200*Math.log2((98+.20*(hz-121))/hz), jetzt=p.value
      if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t)
      else p.cancelScheduledValues(t)
      p.setValueAtTime(jetzt,t)
      bis=t+.108
      p.linearRampToValueAtTime(ziel,t+.018)
      p.linearRampToValueAtTime(0,bis)
    }catch{still()}
  }
}
