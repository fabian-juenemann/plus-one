import { druckkunst } from './plakate.js'
/** Die Sammlung ist eine Ansicht der Laufbahn, ohne eigenes Speichern. */
import { CLUBS } from '../kern/karriere.js'
import { aufgabe } from '../kern/nachtbuch.js'
import { ding } from './dinge.js'
import { clubszene } from './clubszene.js'

const tinte = '#15121b', creme = '#fff1cb', gelb = '#ffdb35', rot = '#ff5932'
const drucke = [
  ["boxen","#ffc49e"],
  ["heft","#f695a7"],
  ["schuhe","#ff8746"],
  ["platte","#61d8ee"],
  ["boxen","#ff6437"],
  ["band","#beef69"],
  ["platte","#c4a4fd"],
  ["lampe","#fb72b1"],
  ["kabel","#a8d7dc"],
  ["platte","#ffc33d"],
  ["band","#f66f52"],
  ["platte","#ffc7ce"]
]
const residencies = [
  ["lampe","#ffa755"],
  ["platte","#7fe5e2"],
  ["boxen","#fbc436"],
  ["kabel","#b193ff"],
  ["band","#ff69af"],
  ["platte","#b8c5cb"],
  ["heft","#ff694b"]
]
const nr = n => String(n).padStart(2, '0')
const reihe = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const gruppe = (lage, bild) => `<g transform="${lage}">${bild}</g>`
const weg = (d, farbe = tinte, rand = 0, stift = tinte) =>
  `<path fill="${farbe}" stroke="${stift}" stroke-width="${rand}" d="${d}"/>`
const linie = (d, dicke = 2, farbe = tinte) => weg(d, 'none', dicke, farbe)
const kreis = (x, y, r, farbe = tinte) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farbe}"/>`
const motiv = (art, lage) => gruppe(lage, ding(art).replace('<svg ', '<svg width="360" height="400" '))

// Auch der Name auf dem Gaffastreifen wird erst als Textknoten eingesetzt.
// Nur wenn die verfügbare Breite nicht reicht, wird der Satz schmaler.
function schrift(svg, text, x, y, groesse, platz, stil = '', farbe = tinte) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  t.setAttribute('x', x)
  t.setAttribute('y', y)
  t.setAttribute('font-size', groesse)
  t.setAttribute('fill', farbe)
  t.setAttribute('class', stil)
  t.setAttribute('direction', 'ltr')
  t.append(document.createTextNode(text))
  if (text === '+One') t.style?.setProperty?.('text-transform', 'none', 'important')
  svg.append(t)
  const breite = t.getComputedTextLength?.()
  if (breite > platz) {
    if (stil === 'sa-block') t.setAttribute('font-size', groesse * Math.max(.58, Math.sqrt(platz / breite)))
    t.setAttribute('textLength', platz)
    t.setAttribute('lengthAdjust', 'spacingAndGlyphs')
  }
  return t
}

function muster(n, farbe) {
  switch (n % 7) {
    case 0: return reihe(24, i => gruppe(`rotate(${i * 15} 240 298)`, weg('M240 298L208 -55H252Z', farbe)))
    case 1: return reihe(26, i => linie(`M-12 ${i * 23}q125 -98 252 0t252 0`, 10, farbe))
    case 2: return reihe(12, i => gruppe(`rotate(${i * 4} 240 300) translate(240 300) scale(${1 - i * .064})`,
      linie('M-234 -280H234V280H-234Z', 11, farbe)))
    case 3: return reihe(15, i => linie(`M${-330 + i * 58} -8l365 632`, 24, farbe))
    case 4: return reihe(18, i => gruppe(`rotate(${i * 10} 240 282)`,
      linie('M-55 282Q240 116 535 282Q240 448 -55 282Z', 6, farbe)))
    case 5: return reihe(14, i => reihe(11, j => kreis(48 * j + i % 2 * 24, 48 * i, 9 + j, farbe)))
    default: return reihe(16, i => gruppe(`translate(238 305) rotate(${8 * i})`,
      linie(`M${-90 - i * 24} 0l${90 + i * 24} -300 ${90 + i * 24} 300 ${-90 - i * 24} 300Z`, 9, farbe)))
  }
}

// Minas Streifen auf der ersten Box taucht auf dem Etikett eurer Platte wieder auf.
function klebestreifen(svg, lage) {
  const tape = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  tape.setAttribute('transform', lage)
  tape.setAttribute('data-motiv', 'erste-box')
  tape.innerHTML = weg('M1 1L110 0 107 7 110 13 107 21 110 26 107 32 109 40 1 39 4 33 0 26 4 19 1 13 4 8Z', gelb, 2.4)
    + linie('M10 6L34 5M91 34H100', 2, creme)
    + linie('M16 34Q47 31 84 34', 1.7)
  svg.append(tape)
  schrift(tape, '+One', 13, 30, 30, 84, 'sa-stift')
}

function plakatMitMotiv(svg, seite, name, en) {
  const { nr, plus, zweiterBarn, widmung, wahl7 } = seite
  if (nr === 9) {
    svg.innerHTML = '<image x="0" y="0" width="480" height="600" preserveAspectRatio="xMidYMid meet" href="/anfang/druck/kisskat.webp"/>'
    return
  }
  svg.innerHTML = druckkunst(nr, plus ? 2 : zweiterBarn ? 1 : 0, en ? 'en' : 'de')
  const zeile = plus ? name + ' · Mina · Karo' : name
  const flag = plus ? seite.stempel.toUpperCase()
    : nr === 0 ? (en ? 'BRING ONE PERSON' : 'BRING EINE PERSON MIT')
    : nr === 7 && (wahl7 === 0 || wahl7 === 1) ? 'KARO · ' + (wahl7 === 1 ? '+1' : en ? 'ORGANISER' : 'ORGA')
    : widmung ? widmung + ' Mina' : ''
  const f = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  f.setAttribute('transform', 'translate(0 482)')
  f.innerHTML = weg('M0 0H480V26H0Z', tinte)
  svg.append(f)
  schrift(f, zeile, 16, 19, 17, flag ? 218 : 446, 'sa-mono', creme)
  if (flag) schrift(f, flag, 464, 19, 15, 219, 'sa-mono', gelb).setAttribute('text-anchor','end')
}
function plakat(svg, seite, name, en) {
  if (seite.art === 'plakat') return plakatMitMotiv(svg, seite, name, en)
  if (seite.art === 'resident') auszeichnung(svg, seite, name, en)
}

// Szene und Sammlung benutzen denselben Druck, auch für frühere Clubtitel.
function clubblatt(club, stand) {
  const nr = CLUBS.indexOf(club)
  if (nr < 0 || !stand?.resident?.includes(club)) return null
  const seite = { art: 'resident', nr, titel: club }
  const wahl = stand.buch?.wahl?.[7]
  if (club === 'Fantastiphos' && [0, 1].includes(wahl)) seite.wahl7 = wahl
  return seite
}

export function clubdruck(svg, club, name, en = false, stand) {
  const seite = clubblatt(club, stand)
  if (!seite) return false
  auszeichnung(svg, seite, name || (en ? 'You' : 'Du'), en)
  return true
}

// Sieben Erinnerungsstücke. Nur die bereits verdiente Clubseite kommt hier an.
// Bildteile bestehen aus lokalen Pfaden. Personennamen gehen immer durch schrift().
function auszeichnung(svg, seite, name, en) {
  const { nr: i, titel, wahl7 } = seite
  const [objekt, farbe] = residencies[i]
  const klub = titel.toLocaleUpperCase(en ? 'en' : 'de')
  const nummer = 'R / ' + nr(i + 1)
  const text = (wort, x, y, em, platz, stil = 'sa-mono', f = tinte, lage = '') => {
    const t = schrift(svg, wort, x, y, em, platz, stil, f)
    if (lage) t.setAttribute('transform', lage)
    if (stil === 'sa-block' && f !== tinte) t.style?.setProperty?.('stroke', 'none')
    return t
  }
  const mitte = (wort, y, em, platz, stil, f) =>
    text(wort, 240, y, em, platz, stil, f).setAttribute('text-anchor', 'middle')
  const grund = f => weg('M0 0H480V600H0Z', f)
  const druck = (bild, art) => {
    svg.innerHTML = '<g data-motiv="' + objekt + '" data-residenz="' + art + '">' + bild + '</g>'
  }
  const nadel = (x, y) => kreis(x+2, y+3, 7, tinte) + kreis(x, y, 7, creme)
    + kreis(x, y, 5, rot) + kreis(x-1, y-2, 1.6, creme)
  const rippen = (x, y, n, dx, dy, h, f) => reihe(n, j =>
    linie('M' + (x+j*dx) + ' ' + (y+j*dy) + 'v' + h, 1.6, f))
  const satz = 'sa-block', mono = 'sa-mono'

  switch (i) {
    case 0: {
      // Elise. Vor der roten Hauswand hängt noch die erste Lampenkette.
      // Unter dem abgezogenen Gaffa steht der Name jetzt im Papier.
      const ziegel = '#943426', jade = '#003d3d'
      const fenster = (x, y) => gruppe('translate(' + x + ' ' + y + ')',
        weg('M0 0H63V98H0Z', jade) + weg('M7 7H56V90H7Z', farbe)
        + weg('M7 7H56L7 72Z', creme)
        + linie('M31 4V93M3 32H60', 5, jade) + linie('M-3 101H67', 4, ziegel))
      druck(grund(creme)
        + weg('M0 125L480 107V396H0Z', farbe)
        + kreis(244,251,119,creme)
        + weg('M0 154L121 208V377H0ZM480 134L359 214V377H480Z', ziegel)
        + linie('M0 143L128 201M352 207L480 121', 5, jade)
        + fenster(16,226) + fenster(401,226)
        + weg('M0 333L176 361L480 326V405H0Z', jade)
        + reihe(14,j => linie('M' + (12+j*34) + ' 362l16 -7', 1.6, farbe))
        + motiv(objekt, 'translate(113 111) scale(.71)')
        + weg('M0 384L58 386L246 376L480 380V600H0Z', creme)
        + weg('M27 395L105 384L132 386L154 406L52 424L53 416L25 414Z', farbe)
        + linie('M34 401L99 390M126 389L140 403', 2, creme)
        + weg('M28 526H452V566H28Z', jade), 'hof')
      text('BERLIN', 24, 33, 17, 100, mono, ziegel)
      text('RESIDENCY', 182, 33, 17, 150, mono, ziegel)
      text(nummer, 375, 33, 17, 86, mono, ziegel)
      mitte(klub,110,93,430,satz,jade)
      mitte(name,498,82,428,satz)
      mitte('RESIDENT DJ',554,23,368,mono,creme)
    } break

    case 1: {
      // Waterbridge. Der Rand einer Schallplatte wird zur Abendsonne.
      // Zwischen den Lichtstreifen der Spree liest man denselben Namen kopfüber.
      const nacht = '#081e36', himmel = '#d5f7ea', lachs = '#ff6551'
      const bruecke = weg('M0 216L64 212L98 219H225L281 210H480V268H461Q426 197 372 268H343Q278 192 221 268H195Q139 194 83 268H62Q33 226 0 247Z', nacht)
        + linie('M0 207H480M0 195H480', 3, nacht) + rippen(3,196,40,12,0,9,nacht)
      const glanz = reihe(35,j => {
        const x = (j*83)%450, y = 418 + (j*47)%112
        return linie('M' + x + ' ' + y + 'l' + (12+(j*19)%72) + ' -1', j%3 + 1, j%4 ? farbe : lachs)
      })
      druck(grund(himmel) + kreis(244,239,135,nacht)
        + reihe(16,j => linie('M'+(122+j*4)+' 239a'+(122-j*4)+' '+(122-j*4)+' 0 0 1 '+(244-j*8)+' 0', j%5 ? .7 : 1.8, farbe))
        + kreis(244,239,67,lachs) + kreis(244,239,21,himmel)
        + bruecke + weg('M0 265H480V600H0Z',nacht)
        + reihe(18,j => linie('M'+(154+(j*73)%110)+' '+(417+j*7)+'h'+(106-j*4), j%4+1, lachs))
        + glanz + linie('M22 351H458M22 549H458',1.8,farbe), 'spree')
      mitte(klub,80,74,443,satz,nacht)
      mitte(name,336,59,431,satz,himmel)
      const spiegel = text(name,240,336,59,431,satz,farbe,'translate(0 664) scale(1 -.88)')
      spiegel.setAttribute('text-anchor','middle')
      spiegel.setAttribute('opacity','.61')
      spiegel.setAttribute('aria-hidden','true')
      const welle = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      welle.innerHTML = reihe(7,j => linie('M0 '+(373+j*5)+'q97 -4 237 0t250 0',j%3+.8,nacht))
      svg.append(welle)
      text('BERLIN',22,123,17,85,mono,nacht)
      text(nummer,377,123,17,83,mono,nacht)
      text('RESIDENCY',22,581,21,181,mono,farbe)
      text('RESIDENT DJ',297,581,21,160,mono,himmel)
    } break

    case 2: {
      // Trezor. Zwei Druckplatten, eine gezahnte Fuge von oben bis zum Gitter.
      const metall = '#253034', weiss = '#f9f4e3'
      const stufen = 'h-34v32'.repeat(7)
      const loch = (x,y) => kreis(x,y,9,tinte) + kreis(x-1,y,6,metall)
        + linie('M'+(x-3)+' '+(y+3)+'l6 -6',2,weiss)
      druck(grund(farbe)
        + weg('M480 120h-24'+stufen+'H0V600H480Z',tinte)
        + reihe(8,j => linie('M'+(447-j*34)+' '+(130+j*32)+'H479', 2,metall))
        + reihe(10,j => linie('M'+(15+j*50)+' 360V600', 15,metall))
        + reihe(3,j => linie('M0 '+(378+j*82)+'H480',9,metall))
        + gruppe('translate(117 227)', kreis(0,0,88,tinte) + kreis(0,0,83,farbe)
          + reihe(7,j=>linie('M0 -83Q'+(j*40-120)+' 0 0 83',2,tinte))
          + reihe(5,j=>linie('M-74 '+(j*19-38)+'Q0 '+(j*29-58)+' 74 '+(j*19-38),2,tinte)))
        + motiv(objekt,'translate(199 118) scale(.74)')
        + weg('M25 400H455V573H25Z',weiss,4)
        + linie('M26 522H453',2) + loch(43,418)+loch(436,418)+loch(43,554)+loch(436,554)
        + reihe(17,j=>kreis(16+j*28,586,3,farbe)), 'gitter')
      text(klub,19,100,105,441,satz)
      mitte(name,497,70,386,satz)
      text('BERLIN',34,138,17,92)
      text(nummer,355,134,17,78)
      text('RESIDENCY',70,555,20,157)
      text('RESIDENT DJ',257,555,20,158)
    } break
    case 3: {
      // RZO. Der Aushang steckt schon wieder an der schweren Hallentür.
      // Das aufgerollte Kabel hängt am Haken, der nächste Abriss ist noch da.
      const lack = '#202133', schwarz = '#101123', schaubild = '#e9e4ff'
      const schlitze = reihe(6,j => weg('M346 '+(32+j*17)+'h111l-7 9h-104Z', schwarz)
        + linie('M348 '+(33+j*17)+'h104',1.5,farbe))
      const scharnier = y => gruppe('translate(0 '+y+')', weg('M-3 0H69V47H-3Z', lack, 2, schwarz)
        + kreis(56,12,4,schwarz)+kreis(56,34,4,schwarz)+linie('M36 3V44',7,schwarz))
      const winkel = 'rotate(-3 253 467)'
      druck(grund(lack)
        + weg('M28 0H36V600H28ZM461 0H467V600H461Z', schwarz)
        + schlitze + scharnier(200) + scharnier(532)
        + reihe(7,j=>linie('M407 '+(201+j*17)+'h35',j===3 ? 5 : 2,farbe))
        + weg('M122 171L295 122L416 303L143 428L69 269Z',farbe)
        + linie('M287 192v-45q0 -19 20 -19h42',8,schwarz)
        + motiv(objekt, 'translate(113 119) scale(.74)')
        + gruppe(winkel, weg('M54 386H442V565H54Z', schwarz)
          + weg('M44 376H432V555H44Z',schaubild)
          + weg('M44 376H432V418H44Z',farbe)
          + nadel(67,396) + nadel(409,396)
          + reihe(24,j=>linie('M'+(54+16*j)+' 507h8',1.6))
          + reihe(8,j=>linie('M'+(80+46*j)+' 524v31',1.6))), 'hallentuer')
      text(klub,29,133,145,272,satz,farbe)
      text('BERLIN',356,160,20,105,mono,schaubild)
      text(nummer,356,186,20,105,mono,schaubild)
      text('RESIDENCY',97,404,21,142,mono,tinte,winkel)
      text('RESIDENT DJ',236,404,21,150,mono,tinte,winkel)
      text(name,237,484,63,347,satz,tinte,winkel).setAttribute('text-anchor','middle')
    } break

    case 4: {
      // Fantastiphos. Ein Stück Glasdach und ein in der Tasche getrockneter
      // Papierbogen. Der Abriss folgt ausschließlich der bestätigten Wahl.
      const blau = '#123b42', dunkel = '#06292c', mint = '#c9efd3'
      const orga = wahl7 === 0, plus = wahl7 === 1
      const blatt = (x,y,w) => gruppe('translate('+x+' '+y+') rotate('+w+')',
        weg('M0 0Q-62 -93 0 -151Q55 -112 0 0Z', mint)
        + linie('M0 10Q-9 -81 0 -143', 3, blau)
        + reihe(6,j => linie('M-3 '+(-34-j*15)+'l-20 -21m22 24l21 -20',2,blau)))
      const abriss = 'translate(81 415) rotate(-5 164 44)'
      const zacke = orga ? 'M0 0l6 8 -5 7 6 9 -7 8 6 7 -6 8 5 7 -4 10 5 6 -4 8 4 9H327V0Z'
        : 'M0 0H327V34a9 9 0 0 0 0 18V87H0V52a9 9 0 0 0 0 -18Z'
      const feld = weg(zacke,creme,2.4)
        + reihe(10,j=>linie('M72 '+(4+j*8)+'v3',1.6))
        + kreis(37,44,21,plus ? '#b93436' : dunkel)
        + weg('M259 24h39v39h-39Z',creme,2)
        + (orga ? linie('M259 42l15 18 33 -51',5,blau) : '')
      druck(grund(blau)
        + weg('M0 0H480V125L242 89L0 125Z',farbe)
        + linie('M0 152L240 114L480 152',7,mint)
        + reihe(7,j => linie('M240 114L'+(j*100-60)+' 344', 3,mint))
        + reihe(4,j => linie('M0 '+(187+j*52)+'Q248 '+(107+j*52)+' 480 '+(187+j*52),3,mint))
        + blatt(0,387,22) + blatt(4,395,61) + blatt(475,377,-25) + blatt(448,429,-56)
        + weg('M0 321Q143 311 247 326T480 318V600H0Z',dunkel)
        + weg('M11 174H101V205H11ZM371 174H469V205H371Z',blau)
        + motiv(objekt, 'translate(151 125) scale(.51)')
        + weg('M0 348Q53 330 155 343T345 341T480 339V600H0Z',farbe)
        + weg('M0 525Q58 485 101 515T185 542Q104 576 0 560Z', '#d4549a')
        + weg('M0 527Q58 488 101 518T185 545Q104 580 0 563Z',farbe)
        + (orga || plus ? gruppe(abriss, feld) : linie('M75 466Q233 500 401 449',2,blau))
        + linie('M23 530H457',1.8,blau), 'abriss')
      mitte(klub,77,62,440,satz,dunkel)
      text('BERLIN',20,195,17,100,mono,creme)
      text(nummer,384,195,17,80,mono,creme)
      mitte(name,405,56,425,satz,dunkel)
      if (orga || plus) {
        text('K',30,52,22,25,mono,creme,abriss)
        text('KARO',92,38,29,139,satz,tinte,abriss)
        text(plus ? '+1' : en ? 'ORGANISER' : 'ORGA',92,68,22,148,mono,tinte,abriss)
      }
      text('RESIDENCY',24,574,22,167,mono,blau)
      text('RESIDENT DJ',286,574,22,168,mono,blau)
    } break

    case 5: {
      // KissKat. Die Silberplatte steckt noch halb in der roten Hülle.
      // Auf dem Rand bleiben Karos Bleistiftstriche bis zur letzten Rille.
      const wein = '#5c0824', kuss = '#e82b44', gold = '#ffdda3'
      const frucht = (x,y,r) => kreis(x,y,r,wein)+kreis(x,y,r-2,kuss)
        + weg('M'+(x-r+3)+' '+(y+3)+'q'+r+' '+r+' '+(2*r-6)+' -4q-'+r+' '+(2*r-4)+' -'+(2*r-6)+' 4Z',wein)
        + kreis(x-r*.36,y-r*.36,r*.19,creme)
      const lippe = gruppe('translate(234 243) rotate(-11)',
        weg('M-92 0Q-27 -44 -14 -34L0 -27L12 -34Q33 -46 94 0Q55 48 0 45Q-52 46 -92 0Z',kuss,2,wein)
        + weg('M-82 0Q-56 4 -24 -8Q0 3 19 -8Q59 7 82 0Q11 19 -82 0Z',wein)
        + weg('M-63 13Q-18 44 31 30Q-15 52 -63 13Z',gold)
        + linie('M-40 -21l17 -7 9 2M0 17l-2 7M11 16l2 5M24 13l1 5',2,creme))
      druck(grund(wein)
        + kreis(238,254,182,farbe) + kreis(238,254,177,tinte) + kreis(238,254,173,farbe)
        + reihe(20,j=>linie('M'+(73+j*3)+' 254a'+(165-j*3)+' '+(165-j*3)+' 0 1 1 '+(330-j*6)+' 0',j%3 ? .8 : 2,wein))
        + weg('M87 176L128 125L176 166L146 205ZM363 136L396 189L330 220L321 195Z',creme)
        + kreis(238,254,105,wein) + kreis(238,254,101,gold) + lippe
        + weg('M0 291H139C156 391 322 391 337 291H480V600H0Z',kuss)
        + linie('M0 302H130C156 401 318 401 346 302H480',2,gold)
        + linie('M330 297Q393 314 452 245M385 299Q379 312 404 324',5,wein)
        + weg('M426 275Q411 236 465 216Q474 263 426 275Z',gold)
        + frucht(378,309,20) + frucht(418,311,21) + frucht(401,340,19) + frucht(434,341,16) + frucht(415,363,15)
        + weg('M0 392H480V496H0Z',wein)
        + gruppe('translate(36 329) rotate(-12)',rippen(0,0,4,13,0,35,wein) + linie('M-7 26L49 4',3,wein))
        + linie('M29 514H451',2,wein), 'letzter-titel')
      mitte(klub,66,73,407,satz,gold)
      mitte(name,468,75,431,satz,creme)
      text(nummer,29,547,20,116,mono,tinte)
      text('BERLIN',368,547,20,95,mono,tinte)
      text('RESIDENCY',29,577,21,171,mono,tinte)
      text('RESIDENT DJ',294,577,21,163,mono,tinte)
    } break
    case 6: {
      // Berghall. Zwei gebrochene Falze laufen vom Hallenfenster durch
      // das Blatt. Das Heft vom Küchentisch liegt noch auf der unteren Ecke.
      const stein = '#28282d', grau = '#dad4c3', licht = '#fff6db'
      const fenster = (x,h) => gruppe('translate('+x+' 0)',
        weg('M0 158h64v'+h+'H0Z',licht)
        + weg('M0 158h64l-64 '+h+'Z',farbe)
        + reihe(5,j=>linie('M0 '+(180+j*25)+'h64',3,stein))
        + linie('M22 158v'+h+'M44 158v'+h,3,stein))
      druck(grund(grau)
        + weg('M0 0H480V146H0Z',farbe)
        + weg('M0 134H480V313H0Z',stein)
        + reihe(6,j=>fenster(12+j*78,143))
        + weg('M0 343L480 299V411H0Z',licht)
        + weg('M0 362H47V345H94V328H141V311H188V294H235V277H282V260H329V243H376V226H423V209H480V376H0Z',stein)
        + linie('M18 331L460 172',3,stein)
        + weg('M267 366L480 242V364L332 401Z',farbe)
        + weg('M0 390H480V556H0Z',licht)
        + linie('M25 506H455',2,stein)
        + motiv(objekt,'translate(298 207) scale(.46)')
        + linie('M238 0L239 600M0 299L480 297',1.8,'#968c7e')
        + linie('M240 0L241 600M0 301L480 299',1.2,licht)
        + weg('M438 600L480 560V600Z',stein)
        + weg('M438 600L480 560L439 559Z',farbe), 'falz')
      mitte(klub,110,93,433,satz)
      mitte(name,477,76,415,satz)
      text('RESIDENCY',29,539,21,168)
      text('RESIDENT DJ',284,539,21,171)
      text('BERLIN',29,585,17,94)
      text(nummer,316,585,17,110)
    } break
  }
}

// Festes Gruppenbild. Jede Person behält Haarschnitt, Kleidung und Platz.
const gaeste = [
  [78,146,-8,creme,'M-23 4Q-36 -4 -28 -15Q-29 -29 -16 -27Q-10 -40 2 -32Q12 -40 22 -28Q37 -27 29 -15Q36 0 21 5L14 -10Q4 -6 -2 -13Q-9 -6 -14 -11Z'],
  [177,124,9,creme,'M-24 8Q-33 -34 3 -32Q31 -27 24 11L13 -12 -9 -12Z'],
  [262,143,5,gelb,'M-30 17Q-44 4 -29 -16Q-22 -35 1 -31Q20 -43 32 -17Q42 3 26 21L18 -2 0 -12 -20 2Z'],
  [366,133,-6,'#89dfd7','M-22 8Q-36 -27 3 -29L10 -41Q32 -42 29 -21L21 -15 25 4 17 -8 3 -3 -12 -10Z'],
  [138,219,8,'#26222c','M-20 -7Q-12 -30 11 -19Q21 -14 22 -4Q-2 -15 -20 -7Z'],
  [219,198,-8,'#ff7327','M-24 4L-29 -14 -23 -25 -15 -19 -4 -36 2 -23 20 -30 20 -19 30 -14 22 5 10 -10 -4 -4 -13 -8Z'],
  [307,226,6,creme,'M-21 -10Q0 -31 24 -7L23 10 17 -2Q-8 -16 -22 5Z'],
  [398,206,-6,'#a8bdce','M-21 7L-29 -8L-26 -21L-17 -17Q-5 -29 13 -19L23 -22L29 -8L21 7L15 -8Q-4 -14 -17 -6Z']
]

function gast([x, y, winkel, jacke, haar], i) {
  const haut = i === 4 ? '#90523b' : [creme, '#d98259', '#ad5843', '#f8ad74'][i % 4]
  const arm = (seite, an) => gruppe(`scale(${seite} 1)`, an
    ? weg('M21 45L36 5 32 -18 27 -29 30 -34 36 -29 37 -42 41 -41 44 -32 51 -36 54 -25 49 -16 57 16 43 70Z', haut, 4)
      + (i === 5 && seite === -1
        ? linie('M34 -15l14 -3M34 -11l14 -3', 1.8) + reihe(3, j => gruppe('translate(0 ' + (j * 7) + ')', weg('M36 -6L40 -1L44 -7L48 -3L50 -8Z')))
        : linie('M35 -13l13 -3', 6, jacke))
    : weg('M29 36Q59 40 56 94H29Z', haut, 4))
  return gruppe(`translate(${x} ${y}) rotate(${winkel}) scale(${i < 4 ? .8 : 1})`,
    arm(-1, [0,2,4,5,7].includes(i)) + arm(1, [0,1,3].includes(i))
    + weg('M-51 108L-46 46Q-43 34 -12 29L-11 13H10L12 29Q44 32 48 53L55 108Z', jacke, 4)
    + weg('M-20 29Q0 60 17 30L8 16 -9 16Z', haut, 3)
    + weg('M-41 47L-29 85 -7 78 -15 89 34 85 43 55 54 109H-51Z')
    + linie('M-31 50L-16 67M24 50l-15 10', 3)
    + weg('M-20 -9Q-14 -27 11 -19Q28 -13 21 9Q13 30 -2 28Q-20 24 -20 -9Z', haut, 3)
    + weg(haar, i === 5 ? '#ff2584' : i === 7 ? '#fff7ea' : tinte, i === 5 || i === 7 ? 2 : 0)
    + (i === 0 ? reihe(5, j => kreis(-31 + 15 * j, 48 + j % 2 * 15, 5, j % 2 ? '#197eb4' : '#f67325')) : '')
    + (i === 3 || i === 6 ? weg('M-21 -2H21L15 10 6 11 0 2 -5 11 -16 10Z')
      : linie('M-15 2l6 1 4 -3M5 0l6 3 4 -2', 2.8))
    + weg('M-9 13Q1 16 10 11Q2 28 -9 13Z')
    + (i === 7 || i === 0 ? weg('M-16 16Q-11 7 0 10Q11 7 16 16L4 15L0 13L-4 15Z', i === 7 ? '#fff7ea' : tinte, 1.5) : '')
    + (i === 4 || i === 5 || i === 0 ? linie('M-19 9a5 6 0 1 1 -6 -1M20 9a5 6 0 1 0 6 -1', 2.4, gelb) : '')
    + (i === 4 ? kreis(-14, 9, 1.6, creme) + kreis(-10, 7, 1, creme) + linie('M-3 8a3 3 0 0 0 6 0', 1.5, creme) : '')
    + (i === 1 ? weg('M-28 -11Q-29 -36 4 -35Q24 -35 28 -10Z', gelb, 3) + linie('M-25 -14L29 -10', 5) : ''))
}

// Die Kamera steht an deinem Platz. Nur die acht Gäste sind im Bild.
function pult() {
  const teller = x => kreis(x, 408, 76, '#675260') + kreis(x, 408, 68) + kreis(x, 408, 42, rot)
    + kreis(x, 408, 30, gelb) + kreis(x, 408, 6)
    + linie(`M${x - 60} 408q0 -40 38 -54m-31 54q0 -37 27 -44`, 2, creme)
  // Zwei tastbare Stege unter F und J, unabhängig von der Belegung.
  const grundreihe = reihe(10, i => gruppe(`translate(${103 + 28 * i} 453)`,
    weg('M0 0H22L24 25H-2Z', creme)
      + (i === 3 || i === 6 ? linie('M4 19H18', 4) : '')))
  return weg('M0 337L480 322V500H0Z', tinte)
    + teller(124) + teller(389)
    + reihe(5, i => gruppe(`translate(${214 + i * 22} 350)`,
      kreis(0, 0, 7, creme) + kreis(0, 18, 7, i === 2 ? rot : gelb)
      + linie('M0 32V96', 2, creme) + weg(`M-8 ${40 + (i * 13) % 46}h16v9h-16Z`, creme)))
    + grundreihe
}

function polaroid(svg, ende, name, en, stand) {
  const himmel = ende ? '#ffa858' : '#a29ecb'
  const bild = weg('M0 0H480V460H0Z', himmel)
    + kreis(251, ende ? 63 : 104, 55, gelb)
    + weg('M0 29L47 76 129 63 182 110 310 95 360 66 391 93 480 69V450H0Z', '#9c5250')
    + weg('M0 157L182 171 288 161 480 183V450H0Z', '#55334a')
    + weg('M0 0H39L27 19 67 24 60 40 98 62 37 53 22 168H0Z M480 0H451L446 21 405 30 394 47 420 41 451 60 455 138H480Z')
    + linie('M20 24Q238 115 452 13', 4)
    + reihe(9, i => {
      const t = (i + 1) / 10, x = 20 + 436 * t - 4 * t * t, y = 24 + 182 * t - 193 * t * t
      return gruppe(`translate(${x} ${y})`, linie('M0 0V12', 3)
        + kreis(0, 16, 10, i % 2 ? rot : gelb) + linie('M-7 16h14M-5 11h10M-5 21h10', 1.5))
    })
    // Die erste Aufnahme zeigt die Tasten, beim Wiedersehen hebt sich der Blick.
    + gruppe(ende ? 'translate(0 34)' : 'translate(0 -24)', gaeste.map(gast).join('') + pult())
  svg.innerHTML = weg('M0 0H480V600H0Z', creme)
    + `<svg x="17" y="17" width="446" height="428" viewBox="0 0 480 460" overflow="hidden">${bild}</svg>`
  schrift(svg, name, 25, 508, 54, 425, 'sa-stift').setAttribute('transform', 'rotate(-2 25 508)')
  schrift(svg, ende ? 'SUNRISE' : (en ? 'FIRST NIGHT' : 'ERSTE NACHT'),
    25, 544, 24, 430, 'sa-mono')
  schrift(svg, stand, 25, 578, 20, 430, 'sa-mono')
}

const notizen = [
  ['„Mein Plus One hat ein Plus One mitgebracht. Genau so soll’s doch sein.“ Mina klebt „+One“ auf die erste Box. Karo schreibt „Bring eine Person mit“ auf den Flyer.', '“My plus one brought a plus one. That’s the whole point, isn’t it?” Mina sticks “+One” on the first speaker. Karo writes “Bring one person” on the flyer.'],
  ['Über einem durchgestrichenen Namen klebt deiner. Hinten hast du mit Bleistift „Sunrise“ geschrieben.', 'Your name is taped over one that’s been crossed out. You’ve pencilled “Sunrise” on the back.'],
  ['Im Hof ist dein Name zum ersten Mal mitgedruckt. Karo dreht den Flyer um und sucht Platz für ihren.', 'Out in the yard your name’s in print for the first time. Karo turns the flyer over and looks for room for hers.'],
  ['Du hältst den Flyer gegen das Licht über dem Wasser. Die Farbe scheint durch.', 'You hold the flyer up to the light over the water. The ink shines through.'],
  ['Der Flyer steckt unter dem Griff der linken Box. Mina zieht ihn vorsichtig heraus.', 'The flyer is tucked under the handle of the left speaker. Mina eases it out.'],
  ['Deine dritte Aufnahme, die Zusage vom Trezor. Später fühlst du im Dunkeln die Löcher im Flyer.', 'Take three, then a yes from Trezor. Later, in the dark, you feel the holes in the flyer.'],
  ['+One auf dem Flyer und auf eurer ersten Platte. Karo dreht die Hülle um. Auf der Rückseite stehen alle drei Namen.', '+One on the flyer and on your first record. Karo turns the sleeve over. All three names are on the back.'],
  ['Zwei Flyer in deiner Tasche. Auf einem steht dein Name. Auf dem anderen steht, wer Samstag die Tür macht.', 'Two flyers in your pocket. One has your name on it. The other says who’s working the door on Saturday.'],
  ['Karo drückt dir das Foto vom vollen Saal in die Hand. „Dreh mal um.“ Hinten steht der Termin für den Abbau.', 'Karo hands you the photo of the packed hall. “Turn it over.” The load-out time is on the back.'],
  ['Dein Name steht ganz oben. Karo hat am Rand einen Strich für jede Platte gemacht, die du gespielt hast.', 'Your name is at the top. In the margin Karo made a mark for every record you played.'],
  ['Karo legt das Plakat neben den ersten Zettel vom Küchentisch. Diesmal streicht sie die Adresse nicht durch.', 'Karo lays the poster beside that first list from the kitchen table. This time she leaves the address uncrossed.'],
  ['Das Plakat hängt auf dem Absatz zwischen Berghall und Sunrise. Von der letzten Stufe aus siehst du die Fenster.', 'The poster hangs on the landing between Berghall and Sunrise. From the last step you can see the windows.']
]

// Der Druck kommt mit der Einladung. Was an diesem Abend passiert,
// steht erst nach dem ersten Besuch daneben, auch bei einer früheren Wahl.
const einladungen = {
  'elise-indoor': ['Über einem durchgestrichenen Namen klebt deiner.', 'Your name is taped over one that’s been crossed out.'],
  globe: ['Der Flyer steckt unter dem Griff des Plattenkoffers.',
    'The flyer is tucked under the handle of the record case.'],
  trezor: ['Du hältst den Flyer vors Fenster. Durch die kleinen Löcher fällt Licht auf deine Hand.',
    'You hold the flyer up to the window. Light falls through the little holes onto your hand.'],
  rombus: ['Der Flyer ist zu breit für die Tasche. Karo faltet ihn knapp neben deinem Namen.',
    'The flyer’s too wide for your pocket. Karo folds it just beside your name.'],
  housegarden: ['Auf der Rückseite ist noch Platz für die Gästeliste.',
    'There’s still room on the back for the guest list.'],
  kstreet: ['Die Ecke vom Flyer schaut aus Karos Jackentasche.',
    'One corner of the flyer sticks out of Karo’s coat pocket.'],
  kisskat: ['Karo steckt den Flyer in die Plattenhülle. „Die kommt mit.“',
    'Karo slips the flyer inside the record sleeve. “We’re taking this one.”'],
  berghall: notizen[10]
}

const randnotizen = [
  ['Drinnen stand dein Name auf Klebeband. Draußen war er gedruckt. Jetzt steht darunter „Resident“.', 'Inside, your name was on tape. Outside, it was in print. Now it says “Resident” underneath.'],
  ['Mina hält den Flyer über das Geländer. Im Wasser steht dein Name auf dem Kopf.', 'Mina holds the flyer over the railing. Your name is upside down in the water.'],
  ['Ein Flyer oben im Globe und einer unten am Gitter im Trezor. Karo zählt die Stufen dazwischen.', 'One flyer upstairs in Globe and one on the bars downstairs in Trezor. Karo counts the steps between them.'],
  ['Der letzte Gast ist weg. An der Hallentür hängt schon dein nächster Termin.', 'The last guest has gone. Your next date is already up on the hall door.'],
  ['Vor dem House Garden ist der Flyer nass geworden. In der K-Street trocknet er in deiner Jackentasche.', 'The flyer got wet outside House Garden. At K-Street, it dries in your jacket pocket.'],
  ['Karo legt den Flyer auf die Plattenhülle. Ihr zählt nach, wie lange Vera geblieben ist. Bis zum letzten Stück.', 'Karo lays the flyer on the record sleeve. You count how long Vera stayed. Right to the last track.'],
  ['Mina faltet den Flyer zweimal und steckt ihn zu den Platten. „Für die nächste Nacht.“', 'Mina folds the flyer twice and slips it in with the records. “For the next night.”']
]

// Nur bestätigte Entscheidungen verändern die Notiz.
const fantastiphos = [
  [
    "Neben „Karo“ steht „Orga“. Den zweiten Abschnitt hat sie abgerissen. „Der ist für den, der noch keinen hat.“",
    "“Karo” and “Organiser”. She’s torn off the other stub. “This is for someone who hasn’t got one yet.”"
  ],
  [
    "Auf dem Abschnitt steht immer noch „Karo · +1“. Ihr Name ist der einzige ohne Haken.",
    "The stub still reads “Karo · +1”. Hers is the only name without a tick."
  ]
]
const erinnerungen = {
  4: [3,
    ["Neben deinem Abdruck im Lack hat Mina den Flyer festgeklemmt. Eine Ecke klebt noch.","Mina tucked the flyer next to your thumbprint in the paint. One corner is still sticky."],
    ["Das geflickte Kabel liegt auf dem Flyer. Du schreibst „Morgen, neun“ auf die Rückseite.","The patched cable lies on the flyer. You write “Tomorrow, nine” on the back."]],
  7: [7,
    ["Auf der Rückseite des Flyers für House Garden plant ihr den Abend bei Lou. Karo schreibt „Orga“ hinter ihren Namen und reicht dir den Stift.","You plan the night at Lou’s on the back of the House Garden flyer. Karo writes “Organiser” beside her name and hands you the pen."],
    ["Auf der Gästeliste steht „Karo · +1“. Du hast ihr Neid vorgeworfen. Den Abend bei Lou hat sie organisiert.","The guest list reads “Karo · +1”. You called her jealous. She organised the night at Lou’s."]],
  8: [7,
    ["Auf dem Flyer ist der verwischte Stempelabdruck vom Samstag. Du hast an der Tür getanzt, als Karo ihre erste Platte aufgelegt hat.","The flyer has Saturday’s smudged stamp on it. You were dancing at the door when Karo played her first record."],
    ["Du gibst Karo den Schlüssel zurück. Auf dem Flyer steht jetzt „Sonntag, sechs Uhr“. Diesmal kümmerst du dich um den Abbau.","You give Karo the key back. The flyer now reads “Sunday, six in the morning”. You’re helping with load-out this time."]],
  9: [7,
    ["Zwei Abdrücke auf dem Papier. Die ganze Bar hat auf eure A-Seite geantwortet.","Two dents in the paper. The whole bar tapped along to your A-side."],
    ["Karo hat den letzten Ton als krumme Note an den Rand gemalt. Du hast sie gleichzeitig auf der Platte und neben dir gehört.","Karo drew a crooked note in the margin for the last sound. You heard her on the record and beside you at the same time."]],
  10: [7,
    ["Du drehst Minas Flyer um. Auf die Rückseite schreibst du dir die Kanäle fürs Mischpult. Heute machst du den Ton für sie.","You turn over Mina’s flyer and write down the mixer channels on the back. Tonight you’re running sound for her."],
    ["Der Vertrag mit Westlicht ist abgelaufen. Mina spielt zum ersten Mal unter ihrem Namen. Du faltest ihren Flyer für deine Schicht an der Tür.","Your Westlicht contract is over. Mina’s playing under her own name for the first time. You fold up her flyer for your shift at the door."]]
}

// Die Zähler umfassen alle Besuche des jeweiligen Orts. Für den Abend
// auf dem ersten Foto ist kein eigener damaliger Lernstand gespeichert.
// Die persönliche Pressung liegt lose in der Sammlung. Auf die Rillen
// fallen zwei Streifen Morgenlicht. Das Etikett trägt den Namen des Sets.
function pressung(svg, name, widmung, en) {
  const kupfer = '#e79063', blau = '#474461'
  const bogen = (r, a, b, farbe, dicke) => {
    const punkt = winkel => [Math.cos(winkel) * r, Math.sin(winkel) * r].join(' ')
    return linie('M' + punkt(a) + ' A' + r + ' ' + r + ' 0 0 1 ' + punkt(b), dicke, farbe)
  }
  const rillen = reihe(43, i => {
    const r = 99 + i * 2.67, band = i === 9 || i === 21 || i === 34
    const rand = i % 4 * .013
    return bogen(r, .02, Math.PI, band ? kupfer : blau, band ? 1.3 : .8)
      + bogen(r, Math.PI, 6.28, band ? kupfer : blau, band ? 1.3 : .8)
      + bogen(r, 3.42 + rand, 3.96 - rand, i % 3 ? creme : kupfer, 1.1)
      + bogen(r, .52 - rand, .93 + rand, i % 4 ? kupfer : creme, 1.15)
      + bogen(r, 5.86, 5.98 - rand, blau, 1.7)
  })
  const etikett = kreis(0,0,95,kupfer) + kreis(0,0,91,tinte) + kreis(0,0,88,gelb)
    + weg('M-87 -4Q-70 84 6 88L58 65 84 24 65 54 28 69 -13 67 -51 44Z',rot)
    + reihe(7, i => gruppe('rotate(' + ((i-3) * 10) + ')',linie('M0 -79V-70',3.3)))
    + linie('M-62 -10H62 M-62 11H62',1.8)
    + kreis(0,0,8,tinte) + kreis(0,0,4,creme)
  svg.innerHTML = weg('M0 0H480V600H0Z',creme)
    + weg('M0 0H480V48H0Z M0 501H480V600H0Z')
    + gruppe('translate(240 273)', kreis(2,5,220,kupfer) + kreis(0,0,218)
      + kreis(0,0,215,kupfer) + kreis(0,0,213) + rillen + etikett)
    + linie('M17 509H463',2,kupfer)
  schrift(svg, 'BERLIN', 19, 34, 24, 132, 'sa-mono', creme)
  schrift(svg, 'SUNRISE', 461, 34, 24, 136, 'sa-mono', gelb).setAttribute('text-anchor', 'end')
  schrift(svg, '+One', 188, 250, 42, 105, 'sa-stift')
  const zeile = schrift(svg, widmung ? widmung + ' Mina' : 'Mina · Karo', 240, 310, 24, 134, 'sa-stift')
  zeile.setAttribute('text-anchor','middle')
  const kuenstler = schrift(svg, name, 240, 560, 49, 420, 'sa-stift', creme)
  kuenstler.setAttribute('text-anchor','middle')
  const ort = schrift(svg, en ? 'FIRST PRESSING  ·  01 / 01' : 'ERSTPRESSUNG  ·  01 / 01', 240, 589, 18, 437, 'sa-mono', gelb)
  ort.setAttribute('text-anchor', 'middle')
}

export function blaetter(karte, sicher = '', sprache = 'de') {
  const en = sprache === 'en'
  const t = (de, englisch) => en ? englisch : de
  const zahl = new Intl.NumberFormat(en ? 'en-GB' : 'de-DE')
  const summe = orte => orte.reduce((n, v) => n + v.treffer, 0)
  const stand = (ort, n) => ort + ' · ' + zahl.format(n) +
    t(' Treffer bisher', n === 1 ? ' hit so far' : ' hits so far')
  const barn = karte.orte.find(v => v.raum === 'barn')
  const ortstitel = v => en ? v.nameEn ?? v.name : v.name
  const seiten = karte.orte.filter(v => v.offen).map(v => {
    const titel = ortstitel(v)
    const seite = { art: 'plakat', nr: v.nr, titel, stand: v.treffer ? stand(titel, v.treffer) : '' }
    if (v.besucht === false && einladungen[v.raum]) {
      seite.text = einladungen[v.raum][Number(en)]
      return seite
    }
    // Zwei Abende, ein Platz in der Sammlung. Die zweite Auflage behält das +1.
    if (v.raum === 'barn' && karte.barn >= 1) {
      seite.zweiterBarn = true
      seite.text = t('Auf dem zweiten Flyer steht wieder „Bring eine Person mit“.', 'The second flyer says “Bring one person” again.')
      if (karte.barn >= 2) seite.text += t(' Der Mann im bunten Hemd hat Lou mitgebracht.', ' The man in the loud shirt has brought Lou.')
    }
    const erinnerung = erinnerungen[v.nr]
    if (erinnerung) {
      const antwort = karte.buch?.wahl?.[erinnerung[0]]
      if (antwort === 0 || antwort === 1) seite.text = erinnerung[antwort + 1][Number(en)]
    }
    if (v.raum === 'housegarden' && [0,1].includes(karte.buch?.wahl?.[7])) seite.wahl7 = karte.buch.wahl[7]
    const wahl = karte.buch?.wahl?.[10]
    if (v.raum === 'sunrise' && karte.fertig && (wahl === 0 || wahl === 1)) {
      seite.widmung = wahl === 0 ? t('Mit', 'With') : t('Für', 'For')
      seite.text = wahl === 0
        ? t('Karo hat „Mit“ doppelt unterstrichen. „Ihr macht auf vier genau dasselbe Gesicht.“',
            'Karo underlined “With” twice. “You both pull the same face on four.”')
        : t('Karo hat „Für“ doppelt unterstrichen. „Mina hat mir gezeigt, wo sie am Fenster stand.“',
            'Karo underlined “For” twice. “Mina showed me where she stood by the window.”')
    }
    return seite
  })
  // Die beiden Drucke gehören in die Chronologie vor Waterbridge.
  // Nur eine tatsächlich begonnene Abzweigung besitzt diese Seiten.
  if (karte.plus >= 1) {
    const flyer = [{ art: 'plakat', nr: 0, plus: 1, titel: ortstitel(barn), stand: '',
      stempel: t('Selbst gebaut', 'Handmade'),
      text: t('Der Deckel der Kaffeebüchse hat eine Kerbe in den Flyer gedrückt. Die Leihboxen sind längst zurück. Diese hier bleiben.',
        'The lid of the coffee tin left a crease in the flyer. The hired speakers went back long ago. These are ours.') }]
    if (karte.plus >= 2) {
      // 03B ist zunächst die Einladung. Erst der Applaus in der Elise bestätigt den Mitschnitt.
      const gespielt = karte.plus === 3
      flyer.push({ art: 'plakat', nr: 1, plus: 2, titel: 'Elise Indoor', stand: '',
        stempel: gespielt ? t('Mitschnitt', 'Recorded live') : '',
        text: gespielt
          ? t('Karo hat die Gage auf der Rückseite durch drei geteilt. Unter der Rechnung steht in Minas Schrift „Noch mal?“',
              'Karo divided the fee by three on the back. Under the sum, in Mina’s handwriting, “Again?”')
          : t('Karo zeigt auf „+One“. „Die Elise hat uns eingeladen. Alle drei.“',
              'Karo points to “+One”. “Elise wants us to play. All three of us.”') })
    }
    seiten.splice(3, 0, ...flyer)
  }
  for (const club of CLUBS) {
    const seite = clubblatt(club, karte)
    if (!seite) continue
    const orte = karte.orte.filter(v => v.club === club)
    seite.stand = stand(club, summe(orte))
    if (seite.wahl7 !== undefined) seite.text = fantastiphos[seite.wahl7][Number(en)]
    if (club === 'KissKat' && ![0, 1].includes(karte.buch?.wahl?.[7]))
      seite.text = t('Karo legt den Flyer auf die Plattenhülle. Die Bleistiftstriche am Rand reichen bis zur letzten Rille.',
        'Karo lays the flyer on the record sleeve. The pencil marks along the edge reach the last groove.')
    seiten.push(seite)
  }

  const anfang = !barn.treffer
    ? t('Acht Leute vor deinem Pult. Herr Seidel hat zwei Stühle dabei. Das Kabel reicht von seinem Fenster bis zur Wiese.',
      'Eight people in front of the decks. Mr Seidel brought two chairs. The cable reaches the field from his window.')
    : aufgabe(karte.buch, 'barn').erledigt
      ? t('Du schaust auf deine Hände. Acht Leute vor dir tanzen schon. Mit vier Treffern auf der Grundreihe hast du das erste Licht angeknipst.',
        'You’re looking down at your hands. Eight people in front of you are already dancing. Your four hits on the home row turned on the first light.')
      : t('Acht Leute vor deinem Pult. Du schaust auf deine Hände. Links im Bild tanzt einer im bunten Hemd.',
        'Eight people in front of the decks. You’re looking down at your hands. On the left, someone in a loud shirt is dancing.')
  seiten.push({ art: 'foto', nr: 0, text: anfang,
    stand: barn.treffer ? stand(ortstitel(barn), barn.treffer)
      : ortstitel(barn) + t(' · Dein erster Treffer steht noch aus', ' · Your first hit is still to come') })
  if (!karte.fertig) return seiten

  // Bei übernommenen Karrieren können die Tastennachweise fehlen.
  const n = sicher.length
  let beleg
  if (!n) {
    beleg = t('Mina hat „Sunrise“ an den Rand geschrieben.', 'Mina wrote “Sunrise” in the margin.')
  } else {
    const tasten = n <= 4
      ? new Intl.ListFormat(en ? 'en-GB' : 'de-DE').format([...sicher.toUpperCase()])
      : t((n === 26 ? 'alle ' : '') + n + ' Buchstaben', (n === 26 ? 'all ' : '') + n + ' letters')
    beleg = t('Für ' + tasten + ' hast du die höchste Stufe erreicht.', 'You’ve reached the top level on ' + tasten + '.')
  }
  seiten.push({ art: 'foto', nr: 1,
    text: t('Dieselben acht Leute im Gras. Diesmal schaust du hoch. ', 'The same eight people in the grass. This time you look up. ') + beleg,
    stand: stand(t('Deine Laufbahn', 'Your career'), summe(karte.orte)) })

  const wahl = karte.buch?.wahl?.[10]
  const widmung = wahl === 0 ? t('Mit','With') : wahl === 1 ? t('Für','For') : ''
  const text = wahl === 0
    ? t('In der Hülle steckt der Zettel aus der Elise. „Sunrise“. Mina zählt bis vier. Ihr verzieht beide den Mund.',
        'The note from Elise is in the sleeve. “Sunrise.” Mina counts to four. You both pull a face.')
    : wahl === 1
      ? t('In der Hülle steckt der Zettel aus der Elise. „Sunrise“. Am Fenster dreht sich Mina noch einmal.',
          'The note from Elise is in the sleeve. “Sunrise.” By the window Mina spins one more time.')
      : t('Mina hält die Platte gegen das Fenster. Karo dreht sie, bis das Licht auf deinen Namen fällt.',
          'Mina holds the record up to the window. Karo turns it until the light falls on your name.')
  seiten.push({ art: 'platte', nr: 0, widmung, titel: t('Erstpressung','First pressing'),
    text, stand: t('Berghall · Dein erstes Set im Sunrise', 'Berghall · Your first set at Sunrise') })
  return seiten
}

export function zeigeSammlung({ el, sprache, name, karte, sicher = '', signal, ende, wechsel, zurWidmung = false }) {
  let seiten, index = zurWidmung ? null : 0, zu = false, szene = null
  const h = document.createElement('section')
  h.id = 'sammlung'
  h.setAttribute('role', 'dialog')
  h.setAttribute('aria-modal', 'true')
  h.setAttribute('aria-labelledby', 'sa-titel')
  h.tabIndex = -1
  h.innerHTML = `
    <div class="sa-kopf">
      <h1 id="sa-titel"></h1>
      <div class="sa-sprache"><small>F2</small>
        <button type="button" lang="de" aria-label="Deutsch">DE</button>
        <button type="button" lang="en" aria-label="English">EN</button>
      </div>
      <button type="button" class="sa-esc"></button>
    </div>
    <div class="sa-innen">
      <div class="sa-stapel">
        <svg viewBox="0 0 480 600" role="img" stroke-linecap="round" stroke-linejoin="round"></svg>
      </div>
      <div class="sa-seite">
        <div class="sa-notiz" aria-live="polite" aria-atomic="true">
          <small class="sa-nummer"></small>
          <h2></h2>
          <p></p>
          <strong></strong>
        </div>
        <div class="sa-register">
          <button type="button" class="sa-szene" aria-keyshortcuts="R" hidden disabled></button>
          <button type="button" data-fach="plakat"></button>
          <button type="button" data-fach="resident"></button>
          <button type="button" data-fach="foto"></button>
          ${karte.fertig ? '<button type="button" data-fach="platte" hidden disabled></button>' : ''}
        </div>
      </div>
    </div>
    <div class="sa-fuss">
      <button type="button" class="sa-zurueck"></button>
      <span class="sa-stand"></span>
      <button type="button" class="sa-vor"></button>
    </div>`
  const finde = s => h.querySelector(s)
  const svg = finde('svg'), fach = [...h.querySelectorAll('[data-fach]')]
  const de = finde('[lang="de"]'), en = finde('[lang="en"]')
  const replay = finde('.sa-szene')
  const t = (d, e) => sprache === 'en' ? e : d

  function zeige(i) {
    if (zu) return
    index = (i + seiten.length) % seiten.length
    const s = seiten[index], foto = s.art === 'foto', resident = s.art === 'resident'
    const wer = name || t('Du', 'You')
    const titel = foto ? (s.nr ? 'Sunrise' : t('Erste Nacht', 'First night'))
      : s.titel
    const platte = s.art === 'platte'
    const rubrik = platte ? t('Platte','Record') : foto ? 'Polaroid' : resident ? 'Residency' : t('Plakat', 'Poster')
    if (platte) pressung(svg, wer, s.widmung, sprache === 'en')
    else if (foto) polaroid(svg, s.nr === 1, wer, sprache === 'en', s.stand)
    else plakat(svg, s, wer, sprache === 'en')
    const info = s.art === 'plakat' && karte.orte.find(v => v.nr === s.nr)
    const haus = info?.club && !titel.startsWith(info.club) ? info.club : ''
    const beschriftung = [rubrik, haus, titel, s.art === 'plakat' && s.nr === 9 ? '' : wer]
    if (platte) beschriftung.push('Plus One', 'Sunrise', s.widmung ? '' : 'Mina · Karo')
    if (s.plus) beschriftung.push('Plus One · Mina · Karo', s.stempel)
    else if (s.art === 'plakat' && s.nr === 0)
      beschriftung.push(t('Plus One · Bring eine Person mit', 'Plus One · Bring one person'))
    if (s.art === 'plakat' && [6, 11].includes(s.nr)) beschriftung.push('Plus One')
    if (s.wahl7 === 0 || s.wahl7 === 1)
      beschriftung.push('Karo · ' + (s.wahl7 === 1 ? '+1' : t('Orga', 'Organiser')))
    if (s.widmung) beschriftung.push(s.widmung + ' Mina')
    svg.setAttribute('aria-label', beschriftung.filter(Boolean).join(' · '))
    finde('.sa-nummer').textContent = rubrik + ' / ' + (s.plus ? (s.plus === 1 ? '03A' : '03B') : nr(s.nr + 1))
    finde('h2').textContent = titel
    finde('p').textContent = s.text ?? (resident ? randnotizen : notizen)[s.nr][Number(sprache === 'en')]
    finde('strong').textContent = s.stand
    finde('.sa-stand').textContent = nr(index + 1) + ' / ' + nr(seiten.length)
    if (!resident && document.activeElement === replay) h.focus({ preventScroll: true })
    replay.hidden = replay.disabled = !resident
    if (replay.style) replay.style.display = resident ? '' : 'none'
    replay.textContent = t('R · Szene wiederholen', 'R · Replay scene')
    const titelFach = [t('Plakate', 'Posters'), t('Residency-Flyer', 'Residency flyers'), 'Polaroids', t('Deine Platte','Your record')]
    fach.forEach((b, j) => {
      const n = seiten.filter(v => v.art === b.dataset.fach).length
      if (b.dataset.fach === 'platte') {
        b.hidden = !n
        if (b.style) b.style.display = n ? '' : 'none'
      }
      b.textContent = titelFach[j]
      const zahl = document.createElement('span')
      zahl.textContent = n + ' / ' + [karte.orte.length + (karte.plus ? 2 : 0), CLUBS.length, 2, 1][j]
      b.append(zahl)
      b.disabled = !n
      b.setAttribute('aria-current', String(s.art === b.dataset.fach))
    })
  }

  function aktualisiereSprache(neu) {
    if (zu) return
    h.lang = sprache = neu === 'en' ? 'en' : 'de'
    seiten = blaetter(karte, sicher, sprache)
    // Nur beim Öffnen Karos Hinweis folgen. F2 lässt auch Blatt 1 liegen.
    index ??= seiten.at(-1)?.art === 'platte' ? seiten.length - 1 : Math.max(0, seiten.findIndex(s => s.widmung))
    de.setAttribute('aria-pressed', String(sprache === 'de'))
    en.setAttribute('aria-pressed', String(sprache === 'en'))
    finde('h1').textContent = t('Sammlung', 'Collection')
    finde('.sa-esc').textContent = t('Esc · Karriere', 'Esc · Career')
    finde('.sa-zurueck').textContent = t('← Zurück', '← Previous')
    finde('.sa-vor').textContent = t('Weiter →', 'Next →')
    zeige(index)
    szene?.aktualisiereSprache(sprache)
  }
  function wiederhole() {
    const s = seiten[index]
    if (s.art !== 'resident' || szene || zu) return
    const zurueck = () => {
      szene = null
      if (zu) return
      h.inert = false
      replay.focus({ preventScroll: true })
    }
    h.inert = true
    szene = clubszene({ club: s.titel, name, karte, sprache, wechsel, ende: zurueck,
      signal, wiederholung: true, clubdruck })
    if (!szene) zurueck()
  }
  function schliesse() {
    zu = true
    signal.removeEventListener('abort', schliesse)
    szene?.schliesse()
    szene = null
    h.onclick = null
    h.remove()
  }
  function taste(k, code) {
    if (zu) return
    if (szene) return szene.taste(k, code)
    switch (k || code) {
      case 'r':
      case 'R':
      case 'KeyR': wiederhole(); break
      case 'Escape': schliesse(); ende(); break
      case 'Home': zeige(0); break
      case 'End': zeige(seiten.length - 1); break
      case 'ArrowUp':
      case 'ArrowLeft': zeige(index - 1); break
      case 'Enter':
      case 'ArrowDown':
      case 'ArrowRight': zeige(index + 1); break
    }
  }
  function tab(rueckwaerts) {
    if (zu) return
    if (szene) return szene.tab(rueckwaerts)
    const liste = [...h.querySelectorAll('button:enabled')]
    const i = liste.indexOf(document.activeElement)
    const ziel = rueckwaerts ? Math.max(i, 0) - 1 : i + 1
    liste[(ziel + liste.length) % liste.length].focus()
  }
  const api = { art: 'sammlung', taste, tab, aktualisiereSprache }
  if (signal.aborted) { zu = true; return api }
  signal.addEventListener('abort', schliesse, { once: true })
  h.onclick = e => {
    const b = e.target.closest('button')
    if (!b || zu || szene) return
    if (b === replay) wiederhole()
    else if (b === de || b === en) {
      wechsel(b.lang)
      if (sprache !== b.lang) aktualisiereSprache(b.lang)
    } else if (b.dataset.fach) zeige(seiten.findIndex(v => v.art === b.dataset.fach))
    else if (b === finde('.sa-esc')) taste('Escape')
    else zeige(index + (b === finde('.sa-zurueck') ? -1 : 1))
  }
  el.append(h)
  aktualisiereSprache(sprache)
  h.focus({ preventScroll: true })
  return api
}
