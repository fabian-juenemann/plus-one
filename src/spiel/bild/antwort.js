/**
 * Die Pausentafel. Nur beim Aufschlagen und beim Tippen neu zeichnen.
 * Derselbe Strich und dieselben Fingerfarben wie in der laufenden Zeile.
 * Ein Ausschnitt bleibt ein Ausschnitt: keine laufende Uhr im kleinen Bild.
 */
import { SPRACHE } from '../sprachen/aktiv.js'
const en = SPRACHE.id === 'en'

export function maleAntwort(c, F, farben, seite) {
  const { liste, probe, finger, anfang } = seite
  const hell = F.an, warm = F.marke, kuehl = '#a4d6ff', grund = '#0a0e14'
  const text = (s, x, y, g, farbe, breit, gewicht = 560, lage = 'left') => {
    c.font = gewicht + ' ' + g + 'px Tafel, sans-serif'
    c.textAlign = lage; c.fillStyle = farbe; c.fillText(s, x, y, breit)
  }
  const strich = (x, y, w, h, farbe) => { c.fillStyle = farbe; c.fillRect(x, y, w, h) }
  const kreis = (x, y, r, farbe, rand = 0) => {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2)
    if (rand) { c.strokeStyle = farbe; c.lineWidth = rand; c.stroke() }
    else { c.fillStyle = farbe; c.fill() }
  }
  const kurz = (s, x = 0, y = 11, g = 32, farbe = warm, b = 178) => text(s, x, y, g, farbe, b, 640, 'center')
  function zeichen({ id, wert, griff, zeichen, anteil, detail }, y, klein) {
    c.save(); c.translate(138, y)
    if (klein) c.scale(.60, .60)
    const f = griff?.finger ?? 3, farbe = farben[f]
    switch (id) {
      case 'strich': case 'luecke': case 'fehler': case 'anschlag': case 'spur': case 'nachholen': {
        const s = id === 'luecke' ? ' ' : wert ?? 'a'
        kurz(s, 0, 12, 46, id === 'spur' ? farbe : hell)
        if (id !== 'anschlag' && id !== 'spur') strich(-16, 20, 32, id === 'fehler' ? 6 : 3, warm)
        break
      }
      case 'blass': {
        const pos = detail?.find(i => wert[i] !== ' ') ?? detail?.[0] ?? 0
        const von = Math.max(0, pos - 2), wort = wert.slice(von, von+5)
        const frei = detail.filter(i => i >= von && i < von + wort.length).map(i => i-von)
        let weiter = pos-von
        while (frei.includes(weiter)) weiter++
        c.font = '560 42px Tafel, sans-serif'
        zeile(wort, weiter, -Math.min(170,c.measureText(wort).width)/2, 13, 42, 170, frei)
        break
      }
      case 'akzent': {
        let i = 0
        while (i < wert.length && wert[i] === detail[i]) i++
        kurz(wert[i] + '  →  ' + detail[i],0,11,34,hell)
        break
      }
      case 'fluester': case 'ersetzt': case 'grau': case 'umbruch': case 'hinweis': case 'zurueckgezogen':
        kurz(detail?.trim().slice(0,8) || '...', 0, -3, 32, hell)
        if (id !== 'zurueckgezogen') kurz(wert?.trim().slice(0,10) || '...', 0, 24, id === 'umbruch' ? 32 : 26, id === 'umbruch' ? F.aus : F.spaeter)
        break
      case 'welle':
        for (let i=0; i<32; i++) {
          const h = [12,7,5,3,7,2,4,2][i%8]
          strich(i*5-80,16-h,3,2*h,i < 16 ? warm : '#957755')
        }
        kurz(zeichen,0,-6,26,F.aus); break
      case 'taktstrich':
        strich(-86,0,172,2,kuehl)
        for (let i=0;i<5;i++) strich(i*39-78, i%4 ? -15 : -23, i%4 ? 2 : 4, i%4 ? 30 : 46, kuehl)
        break
      case 'strahl':
        c.beginPath(); c.moveTo(-50,26); c.lineTo(22,-30); c.lineTo(28,-30); c.lineTo(-15,26); c.fillStyle=hell; c.fill(); break
      case 'balken': case 'hand': case 'heim': case 'fader': case 'kontur': case 'sicher': case 'neu': case 'wieder': case 'daumen': case 'pfeil': case 'doppel': case 'shift': case 'heben': {
        const klein = id === 'balken'
        for (let i = 0; i < 10; i++) {
          const links = i < 5, x = -81 + 15 * i + (links ? 0 : 16)
          const an = id === 'heim' ? i === 3 || i === 6 : id === 'heben' ? i === wert : i === f || id === 'daumen' && i === 4 || i === griff?.umschalt
          const h = klein ? (an ? 23 : 12) : [25,32,36,32,18,18,32,36,32,25][i]
          const a = id === 'heben' && an ? 11 : i === f && griff?.hoch ? Math.sign(griff.hoch) * 7 : 0
          if (klein) strich(x, 12 - h, 10, h, an ? farben[i] : '#535a65')
          else {
            c.beginPath(); c.roundRect(x, 19 - h - a, 11, h, [5,5,2,2])
            c.lineWidth = 2; c.strokeStyle = an || id === 'heim' ? farben[i] : '#737986'; c.stroke()
            if (an && id !== 'sicher' && id !== 'kontur') { c.fillStyle = id === 'heben' ? '#fff' : farben[i]; c.fill() }
            const umschalt = id === 'shift' && i === griff?.umschalt
            if (umschalt || i === f && (id === 'pfeil' || id === 'doppel')) {
              const dx = umschalt ? 0 : griff.seit * .8, dy = umschalt ? -1 : -Math.sign(griff.hoch)
              c.save(); c.translate(x+5, dy > 0 ? 27 : 12-h-a); c.rotate(Math.atan2(dy,dx))
              c.fillStyle = farben[i]
              for (let j = 0; j < (id === 'doppel' ? 2 : 1); j++) {
                c.beginPath(); c.moveTo(5,0); c.lineTo(-4,-6); c.lineTo(-4,6); c.closePath(); c.fill(); c.translate(8,0)
              }
              c.restore()
            }
          }
        }
        break
      }
      case 'kombo': case 'rohr': case 'gerettet': case 'rettung': case 'nachklang': {
        const stufe = +wert || 2, matt = id === 'rettung'
        c.lineWidth = 2; c.strokeStyle = '#525359'; c.strokeRect(-79, -21, 158, 44)
        if (id !== 'rohr') kurz('x' + stufe, 0, 11, 33, matt ? '#968c7e' : hell)
        const breite = matt || id === 'rohr' ? 160 * (anteil ?? detail ?? .55) : 160
        strich(-breite/2, 21, breite, matt ? 3 : 5, warm)
        if (stufe >= 3) for (const x of [-80,77]) strich(x, -21, 4, 45, warm)
        if (stufe === 4) strich(-80,-22,160,4,hell)
        break
      }
      case 'pads': case 'hut': case 'klatsch': case 'akkord': case 'becken':
        for (let i = 0; i < 8; i++) {
          const an = id === 'pads' ? i < Math.ceil(8 * wert) : i === ({hut:0, klatsch:1, akkord:3, becken:5})[id]
          strich(-80+20*i, -9, 15, 18, an ? warm : '#514d4c')
        }
        break
      case 'taktvor': case 'taktmit': case 'ring': case 'genau': case 'weich': case 'griff': case 'verpasst': case 'taktzahl': case 'einsatz': case 'taktspur': case 'wechselgriff': case 'anlauf': {
        const vor = id === 'taktvor' || id === 'taktmit', leer = id === 'verpasst' || id === 'griff'
        strich(-85, 0, 170, 2, '#4b5c6e')
        if (id === 'einsatz' || id === 'anlauf') {
          const k = id === 'einsatz' ? '#ffdf91' : kuehl
          strich(-54, -27, 4, 54, k); for (const i of [-27,23]) strich(-54, i, 17, 4, k)
        }
        if (id === 'anlauf') for (let x = -36; x < 82; x += 34) kreis(x, 0, 5, kuehl)
        else {
          kreis(0, 0, 24, '#fff', 3)
          if (id === 'genau' || id === 'weich') kreis(0, 0, id === 'genau' ? 34 : 28, farbe, 3)
          if (id === 'taktspur') for (let n = 0; n < detail.length; n++) strich(80 * detail[n] - 5, -36 + n * 5, 10, 3, kuehl)
          const x = leer ? -54 : vor || id === 'ring' || id === 'wechselgriff' ? 57 : 0
          kreis(x, 0, 17, vor ? kuehl : farbe, vor || leer ? 3 : 0)
          if (id === 'taktmit') kreis(x, 26, 4, '#fff')
          if (id === 'taktzahl') kurz(String(wert), 0, 41, 18, hell)
          if (id === 'griff' || id === 'wechselgriff') kurz(String(wert).toUpperCase(), x, 8, 24, leer ? farbe : grund)
        }
        break
      }
      case 'kappe': case 'wahl':
        c.strokeStyle = id === 'wahl' ? warm : farbe; c.lineWidth = 3; c.beginPath(); c.roundRect(-26,-26,52,52,8); c.stroke()
        kurz(String(wert ?? 'f').toUpperCase(), 0, 12, 36, hell); break
      case 'funken': case 'wort': case 'band': case 'loesen': case 'sauber':
        kurz(wert || (en ? 'Light' : 'Licht'), 0, 13, 38, id === 'band' ? '#63f4ff' : hell)
        if (id === 'funken' || id === 'loesen') for (let i = 0; i < 5; i++) kreis(-33+i*16,-20-i%3*5,3,warm)
        break
      default: kurz(zeichen || wert || '·', 0, 11, 31, warm)
    }
    c.restore()
  }
  function zeile(t, pos, x, y, g, b, geschenkt, daneben = false) {
    c.font = '560 ' + g + 'px Tafel, sans-serif'
    const breite = c.measureText(t).width, faktor = Math.min(1, b / (breite || 1))
    if (!geschenkt?.length) {
      const links = c.measureText(t.slice(0, pos)).width * faktor
      if (pos) text(t.slice(0,pos), x, y, g, hell, links)
      if (pos < t.length) {
        const w = c.measureText(t[pos]).width * faktor
        text(t.slice(pos), x + links, y, g, F.aus, b - links)
        strich(x + links, y + 7, Math.max(w,12), daneben ? 6 : 3, warm)
      }
      return
    }
    c.save(); c.translate(x,y); c.scale(faktor,1)
    for (let i = 0; i < t.length; i++) {
      const a = c.measureText(t.slice(0,i)).width, w = c.measureText(t[i]).width, frei = geschenkt?.includes(i)
      text(t[i], a, 0, g, frei ? '#9cb0c5' : i < pos ? hell : F.aus, w + 3, frei ? 300 : 560)
      if (i === pos) strich(a, 7, Math.max(w,12), daneben ? 6 : 3, warm)
      c.font = '560 ' + g + 'px Tafel, sans-serif'
    }
    c.restore()
  }
  c.save(); c.clearRect(0,0,1280,280); c.globalAlpha = 1; c.textBaseline = 'alphabetic'
  c.fillStyle = '#080b10f2'; c.beginPath(); c.roundRect(24, 12, 1232, 256, 12); c.fill()
  if (anfang) {
    zeile(anfang.text, anfang.pos, 88, 133, 52, 1104, anfang.geschenkt)
  } else {
    zeichen(liste[0], 56, false)
    text(liste[0].satz, 249, 68, 38, hell, 967, 630)
    strich(66, 94, 1146, 1, '#46474a')
    for (let i = 1; i < liste.length; i++) {
      const y = 113 + 34 * (i-1)
      zeichen(liste[i], y, true)
      text(liste[i].satz,249,y+9,26,F.aus,966,480)
    }
    if (probe) {
      if (probe.ergebnis) zeichen(probe.ergebnis,232,true)
      zeile(probe.text, probe.pos, 249, 241, 32, 332, probe.geschenkt, probe.daneben)
    }
    zeile(en ? 'Fingers' : 'Finger', finger ? (en ? 7 : 6) : 0, 665, 241, 30, 118)
    zeile(en ? 'View intro' : 'Von vorn', 0, 826, 241, 30, 147)
  }
  text('Enter',1044,241,28,warm,84)
  text(en ? 'resume' : 'weiter',1128,241,28,hell,89)
  c.restore()
}
