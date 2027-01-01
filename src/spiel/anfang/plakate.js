const druck_wiese = (() => {
// Die Schrift liegt auf einem eigenen Druckgang in der Sammlung.
const mal = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('')
const form = (d, farbe) => `<path d="${d}" fill="${farbe}"/>`
const linie = (d, farbe, breite = 2) =>
  `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="butt" stroke-linejoin="miter"/>`
const punkt = (x, y, r, farbe) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farbe}"/>`
const ort = (lage, motiv) => `<g transform="${lage}">${motiv}</g>`
const hier = (x, y, motiv, winkel = 0, k = 1) =>
  ort(`translate(${x} ${y}) rotate(${winkel}) scale(${k})`, motiv)
const papier = farbe => form('M0 0H480V600H0Z', farbe)
const paar = motiv => motiv + ort('translate(480 0) scale(-1 1)', motiv)
const rund = Math.round

// Die selbstgebauten Boxen tragen Schichtholzkanten und einen gefrästen Bassreflexschlitz.
function box(selbst, tinte, leim, rot, hell) {
  const schrauben = mal(8, i => {
    const a = i * Math.PI / 4
    return `M${rund(40 + 29 * Math.sin(a))} ${rund(77 + 29 * Math.cos(a))}h2`
  })
  return form('M-3 -3L19 -15H100V110L81 125H-3Z', tinte)
    + form('M0 0L19 -11H94L79 0Z', hell)
    + form('M82 3L97 -7V108L82 119Z', selbst ? rot : leim)
    + linie('M85 2V114M94 3V107', tinte, 1.5)
    + form('M84 33L95 26V58L84 66Z', tinte)
    + linie('M88 39V56', hell, 2)
    + form('M0 2H79V122H0Z', selbst ? leim : tinte)
    + (selbst
      ? linie('M3 5H76V119H3ZM6 8H73V116H6Z', tinte, 1.5)
        + linie('M7 43Q19 37 37 42T72 40M9 99L19 106M62 105L70 98M12 -3H75L84 -9', rot)
        + form('M9 11H70V37H9ZM13 109H67V115H13Z', tinte)
        + form('M14 15H65L53 24H26Z', rot)
        + linie('M16 33L27 25H52L63 33', hell)
        + linie('M32 22H47', hell, 3)
      : linie('M2 32V4H76V32M2 88V119H76V88', leim)
        + punkt(40, 23, 16, rot) + punkt(40, 23, 12, tinte)
        + punkt(40, 23, 6, hell)
        + linie('M7 10H17M62 10H72M7 113H17M62 113H72', hell, 3))
    + punkt(40, 77, 34, tinte)
    + punkt(40, 77, 31, rot)
    + punkt(40, 77, 27, tinte)
    + punkt(40, 77, 21, leim)
    + form('M19 77Q40 108 61 77L40 88Z', rot)
    + punkt(40, 77, 12, tinte) + punkt(37, 74, 3, hell)
    + linie('M14 77A26 26 0 0 1 40 51', hell, 2)
    + linie(schrauben, tinte)
}

function tanz(j, tinte, licht) {
  const pose = [
    'M-8 -25L-19 -34 -21 -52 -16 -53 -13 -38 -3 -32ZM7 -28L16 -19 20 -29 24 -27 20 -12 7 -17Z',
    'M-5 -22L-18 -26 -15 -44 -11 -42 -11 -31 -3 -30ZM6 -26L19 -43 23 -57 27 -56 24 -40 9 -17Z',
    'M-7 -26L-22 -15 -16 -2 -12 -3 -14 -13 -5 -18ZM7 -26L16 -31 12 -46 17 -49 23 -29 9 -19Z',
    'M-7 -26L-16 -42 -11 -60 -7 -59 -10 -43 -2 -31ZM5 -29L15 -42 10 -53 15 -55 22 -41 8 -20Z'
  ][j % 4]
  return form('M-5 -35H4L5 -30Q15 -30 11 -16L9 -8 16 5H-15L-11 -7Q-17 -27 -5 -29Z' + pose, tinte)
    + punkt(0, -39, j % 3 ? 8 : 10, tinte)
    + linie(j % 2 ? 'M-6 -28L-9 -24 -8 -18' : 'M3 -45L6 -42M9 -30L13 -35', licht, 2.4)
}

function dach(stufe) {
  const [ton, hell, leim, rot, tinte] = [
    ['#ffe797', '#fff9d8', '#ffad27', '#ff4921', '#24162d'],
    ['#ffbcb9', '#fff8d5', '#ffc428', '#f5354a', '#2c144e'],
    ['#ffe9b7', '#fffdf1', '#ffb522', '#fa4b21', '#112e35']
  ][stufe]
  const selbst = stufe === 2
  const links = selbst ? 'translate(32 302) scale(1.13)' : 'translate(38 323) scale(.91)'
  const kabel = 'M-5 215C25 229 9 286 18 347S5 454 111 448C189 440 200 486 270 469C347 450 311 424 254 446S184 482 105 473C39 466 2 471 -20 486'
  const geruest = form('M-14 283L237 196H246L492 279V301L242 216 -12 306Z', tinte)
    + linie('M0 286L241 204 480 284', rot, 3)
    + paar(form('M20 284H40V408H20ZM39 335L102 260H118L39 358ZM105 268L200 311H236L118 258Z', tinte)
      + linie('M25 295V379M40 345L92 281M7 290L108 255', leim))
    + form('M238 210H246V287H238Z', tinte)
    + linie('M0 293L479 285', tinte, 13)
    + linie('M8 290L146 288M260 286L471 283', leim, 1.7)
    + linie('M10 259Q240 356 470 259', tinte, 3)
    + mal(9, i => {
      const x = 56 + 46 * i, t = (i + 1) / 10
      return hier(x, rund(259 + 194 * t * (1 - t)),
        linie('M0 -1V9', tinte) + punkt(0, 15, 11, tinte)
        + punkt(0, 15, 9, i % 2 ? leim : hell)
        + linie('M-6 10H6M-9 15H9M-6 20H6', rot, 1.4))
    })
  const leute = [[139,419,-6], [166,403,12], [198,422,-11], [231,407,4],
    [266,421,9], [298,404,-8], [326,422,13], [350,412,-3]]
  return papier(ton)
    + form('M0 0H124L102 13H0ZM480 600H348L369 586H480Z', rot)
    + form('M0 198L480 243V419L0 473Z', leim)
    + linie(mal(18, j => `M0 ${215 + j * 11}L480 ${198 + j * 12}`), ton, 2.4)
    + punkt(242, 344, 126, rot)
    + punkt(242, 344, 94, hell)
    + linie(mal(10, i => `M126 ${347 + i * 7}H359`), rot, 1.5)
    + form('M0 359L49 374 60 345 106 380 147 366 181 388 219 380 278 399 363 359 407 383 480 352V446L0 453Z', rot)
    + geruest
    + (stufe ? mal(13, j => hier(114 + j * 21, 390 - (j * 7 % 16), tanz(j + 2, rot, leim), (j * 13 % 20) - 10, .71)) : '')
    + leute.map(([x, y, a], j) => hier(x, y, tanz(j, tinte, j % 2 ? leim : rot), a, 1.04)).join('')
    + form('M0 418L74 397 150 406 216 397 308 410 371 394 480 418V452L351 448 284 430 177 439 0 431Z', tinte)
    + linie(mal(38, j => `M${j * 13} ${434 + j % 3 * 3}l${(j % 5) * 2 - 4} -${9 + j * 7 % 14}`), tinte, 4)
    + paar(ort(links, box(selbst, tinte, leim, rot, hell)))
    + (selbst ? hier(68, 308, linie('M-7 0Q-7 -10 0 -10Q8 -10 8 -1M-4 0Q-4 -8 1 -7Q5 -7 5 -1M0 0V-4', rot, 1.7), 12, .8) : '')
    + linie(kabel, ton, 15) + linie(kabel, tinte, 9)
    + linie('M249 448L266 442', rot, 13)
    + linie('M253 442L256 451M259 440L262 449', hell)
    + linie('M348 461L424 465M336 467L384 471', rot, 3)
}

// Die dreieckigen Leuchtstoffröhren über dem Innenraum bilden die Flugschneise.
function flug(crew) {
  const ton = crew ? '#b0ecf4' : '#cbbdff', tinte = '#151032', lila = '#6642ed'
  const rot = crew ? '#ff446e' : '#ff642f', eis = '#82ffef', weiss = '#fffadc'
  const funke = form('M0 -18Q2 -2 14 0Q2 2 0 18Q-2 2 -14 0Q-2 -2 0 -18Z', weiss)
  const schub = form('M-246 0L-92 -18V17Z', rot)
    + form('M-191 -1L-101 -10V10Z', weiss)
    + linie('M-245 -9H-184M-193 12H-140M-238 16H-216', eis, 2.4)
  const duese = form('M-127 -14H-107L-98 -20H5L32 -3 6 16H-100L-107 10H-127Z', tinte)
    + form('M-120 -11H-110V8H-120ZM-103 -10L-96 -16H-37L-88 -10Z', eis)
    + linie(mal(6, i => `M${-96 + i * 6} 9v-12`), ton, 2.8)
    + linie('M-111 1H-121', weiss, 5)
  const vogel =
    hier(2, -33, schub) + hier(2, 33, schub)
    + form('M-101 -104L65 -26 161 0 64 28 -118 119 -96 54 -106 3Z', tinte)
    + form('M-96 -96L74 -15 -63 -22Z', weiss)
    + form('M-89 -88L-42 -66 12 -28 -57 -36Z', lila)
    + form('M-93 -90L-74 -82 -45 -33 -59 -38Z', rot)
    + form('M-110 109L-57 9 110 7Z', ton)
    + form('M-95 96L-52 35 40 30Z', lila)
    + form('M-110 109L-82 49 -65 41 -88 97Z', rot)
    + linie('M-92 85L-32 19M-85 82L-5 24M-77 -71L-7 -26', tinte, 2.5)
    + hier(5, -29, duese) + hier(5, 33, duese)
    + form('M-90 -14L-43 -31H79L160 -7 174 0 109 22 58 26 -91 19Z', tinte)
    + form('M-89 -7L-42 -26H77L160 -4 88 6H-61Z', weiss)
    + form('M-60 6H79L152 -2 104 16 70 21 -70 15Z', lila)
    + form('M26 -16L65 -23 107 -11 78 -4H38ZM-94 -6L-37 -21 1 -21 -25 -5Z', tinte)
    + form('M42 -16L66 -20 81 -15 59 -12Z', eis)
    + form('M122 -10L161 -3 142 6 133 6Z', rot)
    + linie('M-43 1H19M-12 12H74', tinte, 3)
    + linie('M-34 -11L-6 -16M16 9H31M38 9H46M53 9H61', eis, 3)
    + form('M-14 -6L-80 -49H-93L-70 -6Z', rot)
    + form('M-29 -10L-80 -40 -61 -10Z', tinte)
    + linie('M-68 -28L-60 -15H-52', weiss)
  const begleiter = form('M-205 -1L-41 -8V7Z', rot)
    + form('M-130 -1L-41 -4V4Z', eis)
    + form('M-62 -40L26 -6 65 0 27 9 -67 41 -44 0Z', weiss)
    + form('M-64 39L-32 11 35 5Z', lila)
    + form('M-47 -9L-8 -5 22 -6 34 -2 -47 6Z', tinte)
    + form('M-56 -28L-20 -7 -46 -11Z', rot)
  const planet = punkt(0, 0, 39, lila) + punkt(-5, -2, 35, rot)
    + linie(mal(8, i => `M${-31 + i} ${i * 3}h${55 - i * 3}`), tinte, 1.6)
    + form('M-40 -5C-113 -5 -95 23 11 17C94 12 103 -8 39 -8L39 -4C91 -2 53 5 5 7C-61 10 -90 2 -40 -2Z', eis)
    + linie('M-65 19Q-7 32 67 11', ton, 1.2)
  return papier(ton)
    + form('M0 16L222 0H0ZM480 584L260 600H480ZM0 269L342 198H480V385L163 480H0Z', lila)
    + form('M0 302L180 207H480V356L439 450 0 483Z', tinte)
    + form('M0 406L318 236 0 433Z M480 314L156 473 253 465Z', lila)
    + linie(mal(7, i => `M${i * 22 - 109} 441L${i * 14 + 201} 256`), lila, 1.6)
    + linie(mal(7, i => `M${i * 19 + 122} 467L${i * 7 + 443} 307`), lila, 2.5)
    + mal(5, i => hier(395, 254, linie('M-20 -13H57L-42 46Z', rot, 1.2), -9, 1 + .41 * i))
    + form(mal(102, i => {
      const x = 7 + (71 * i + i * i * 11) % 468
      const y = 309 - rund(x * .2) + (97 * i + 21) % 125
      return `M${x} ${y}h2v2h-2Z`
    }), ton)
    + hier(86, 261, planet, -14, .95)
    + hier(44, 368, funke, 11) + hier(369, 429, funke, 9, .8)
    + hier(248, 238, funke, 7, .82) + hier(155, 450, funke, 0, .56)
    + hier(244, 337, vogel, -28, crew ? .78 : .89)
    + (crew ? hier(159, 284, begleiter, -28, .58) + hier(324, 396, begleiter, -28, .63) : '')
    + hier(410, 247, funke, 17, 1.96) + punkt(410, 247, 5, eis)
}

// Im Hof verzweigt sich die Rille der Platte in die Adern der Kastanienblätter.
function hof() {
  const ton = '#ffdbbf', eis = '#fff6db', tinte = '#072f31', blatt = '#007d63'
  const licht = '#d8ff68', rot = '#ff4b37'
  const kastanie = form(
    'M0 0Q-48 18 -59 -6Q-39 -17 -11 -4Q-46 -24 -41 -45Q-12 -43 -3 -12Q-15 -44 0 -66Q18 -49 5 -11Q18 -46 41 -43Q43 -18 13 -4Q46 -17 60 -6Q42 18 0 0Z', blatt)
    + form('M0 0Q-26 7 -55 -6L-7 -2 -39 -43 -4 -10 0 -62 3 -8 39 -42 8 -3 57 -6Q31 8 0 0Z', tinte)
    + linie('M0 9V-50M0 0L-34 -34M0 0L32 -33M0 0L-42 -5M0 0L45 -5', licht, 1.8)
    + form('M-3 -18L-10 -33 -5 -29ZM10 -12L22 -37 18 -22ZM-15 -9L-35 -22 -21 -16Z', eis)
  const rispe = form('M-7 0L-14 -14 -8 -13 -14 -24 -7 -23 -9 -34 -4 -34 0 -48 7 -36 6 -29 12 -23 7 -18 16 -12 7 -11 8 -3Z', rot)
    + linie('M-6 -29L1 -24M3 -15L9 -20M-9 -10L0 -5', eis, 2.4)
  const laub = [
    [124,342,-68,.89], [127,298,-39,.86], [154,307,-7,1.14],
    [205,272,-24,.96], [256,298,11,1.29], [313,290,38,.96],
    [347,327,68,1.12], [313,355,113,.83], [271,318,63,.89],
    [190,338,-34,.93], [174,355,-112,.8]
  ]
  const lampe = linie('M0 -60V-7', tinte, 3.4)
    + form('M-12 -13H12L16 8 34 31H-34L-15 8Z', tinte)
    + form('M-5 -9H6V11L-26 27 -9 5Z', blatt)
    + linie('M-17 19L-7 11V-6', licht)
    + form('M-28 33Q0 17 28 33Q1 52 -28 33Z', tinte)
    + form('M-24 32Q0 23 24 32Q0 43 -24 32Z', licht)
    + punkt(0, 32, 7, eis)
  const dachstuhl = paar(
    form('M-10 294L240 197V211L0 315Z', tinte)
    + linie('M0 285L240 195M0 320L240 217M0 361L240 245M0 405L240 280', blatt, 2.5)
    + linie(mal(6, i => `M${i * 41 - 5} ${309 - i * 16}L240 377`), tinte, 1.5)
    + form('M0 352L124 372V444H0Z', rot)
    + linie(mal(12, i => `M${i * 10} ${352 + rund(i * 1.6)}V443`), tinte, 3)
    + form('M0 337L141 366V376L0 354ZM4 379L76 386V445H4Z', tinte)
    + linie('M0 352L115 370M11 385L62 389', ton, 3))
  const holz =
    form('M165 444Q207 417 209 383Q211 365 187 347L121 319 187 335 157 281 178 295 202 333 232 351 244 299 223 265 250 286 272 248 257 307 264 329 308 289 343 283 312 308 293 328 363 307 327 335Q259 342 253 380Q248 413 301 440L244 449Z', tinte)
    + form('M188 434C260 371 189 343 196 340C274 387 214 402 265 435L233 428 236 439 217 429Z', blatt)
    + linie('M182 440Q249 391 212 356L171 337M247 336L251 296M246 378Q251 346 294 328M226 385Q226 411 208 422', licht, 2.5)
    + linie('M256 423C220 401 271 363 230 358M214 337L172 303M268 345L303 314', ton, 1.8)
  const platte = ort('translate(240 440) scale(1 .191)',
    punkt(0, 0, 226, tinte)
    + linie(mal(13, j => {
      const r = 94 + j * 10
      return `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0`
    }), blatt, 4)
    + form('M-222 0L0 0 -182 -112ZM0 0L210 49 164 138Z', licht)
    + punkt(0, 0, 93, rot) + punkt(0, 0, 79, ton) + punkt(0, 0, 73, rot))
  return papier(ton)
    + form('M0 0H44L0 46ZM480 600H429L480 548Z', blatt)
    + form('M0 305L240 198 480 305V445H0Z', eis)
    + dachstuhl
    + linie('M0 216H480M0 304H480M0 312H480', tinte, 2)
    + paar(form('M47 302L-49 434 156 442 74 302Z', licht)
      + linie('M48 302L-5 418M71 307L140 433', eis, 3))
    + platte
    + form('M99 313Q155 233 220 243Q315 233 375 305L320 351 259 350 196 368Z', tinte)
    + holz
    + laub.map(([x, y, a, k]) => hier(x, y, kastanie, a, k)).join('')
    + hier(129, 297, rispe, -27) + hier(186, 277, rispe, -6, .84)
    + hier(308, 303, rispe, 28, .82) + hier(371, 306, rispe, 33, .77)
    + hier(195, 341, rispe, -41, .67)
    + form('M216 400Q190 433 102 440L184 437 141 452 215 435 197 459 238 440 303 456 269 438 391 445Q290 435 249 405Z', tinte)
    + linie('M127 444L201 432 221 414M216 446L231 434M249 421Q277 443 345 444', ton, 2.5)
    + paar(hier(53, 273, lampe, 0, .95))
}

function wiese(i, variante = 0) {
  if (i === 0) return dach(variante === 2 ? 2 : variante === 1 ? 1 : 0)
  if (i === 1) return flug(variante === 2)
  if (i === 2) return hof()
  return ''
}

  return wiese
})()

const druck_bauten = (() => {
// Pro Druck eine feste Reihenfolge der Farbauszüge. Auch bei einer
// Wiederaufnahme haben Papierkorn, Wellen und Staub dieselbe Lage.
const rund = x => Math.round(x * 10) / 10
const reihe = (n, f) => Array.from({ length: n }, (_, j) => f(j)).join('')
const farbe = (d, ton, deckung = 1) => `<path fill="${ton}" opacity="${deckung}" d="${d}"/>`
const linie = (d, ton, breite, deckung = 1) =>
  `<path d="${d}" fill="none" stroke="${ton}" stroke-width="${breite}" opacity="${deckung}"/>`
const feld = (x, y, b, h) => `M${rund(x)} ${rund(y)}h${b}v${h}h-${b}Z`
const block = (x, y, b, h, ton, d) => farbe(feld(x, y, b, h), ton, d)
const scheibe = (x, y, r, ton) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ton}"/>`
const versatz = (x, y, bild) => `<g transform="translate(${x} ${y})">${bild}</g>`

// Flache Rauten statt eines Bildfilters. Auch kleine Punkte werden
// zusammen in einem einzigen Pfad derselben Druckfarbe ausgegeben.
function korn(zahl, anzahl, x, y, b, h, groesse = 1) {
  return reihe(anzahl, () => {
    const a = rund(x + b * zahl()), s = rund(y + h * zahl())
    const r = rund(groesse * (.3 + zahl() ** 3))
    return `M${a} ${s}l${r} -${r}h${r}l-${r} ${r}Z`
  })
}

function spree(v, zahl) {
  const papier = '#ffac9e', glas = '#ff655b', rot = '#ef2027', klinker = '#af0c1d'
  const tusche = '#440611', licht = '#ffe4d6', tief = '#760315'
  const sonne = v % 2 ? 214 : 272
  let s = block(0, 0, 480, 600, papier)
  // Die schrägen Scheiben im Waterbridge tragen das Punktfeld der Decke.
  s += farbe('M0 0H212L0 286ZM480 0H449L226 292H480Z', glas, .24)
  s += farbe('M0 0H63L0 77ZM469 0H480V197L340 204Z', rot, .20)
  s += linie('M37 0L0 48M196 0L0 263M472 0L277 266', licht, 1.6, .69)
  s += farbe('M0 242L480 193V414H0Z', glas)
  s += farbe('M0 274L480 201V412H0Z', rot)
  s += farbe('M0 327L161 289L480 286V414H0Z', klinker, .48)
  s += scheibe(sonne + 3, 312, 104, klinker)
  s += scheibe(sonne, 310, 104, papier)
  s += scheibe(sonne, 310, 99, licht)
  s += linie(reihe(16, j => `M0 ${313 + j * 5}h480`), rot, 1.4, .45)
  // Ferne Dachlinie und die schlanke Nadel am anderen Spreeufer.
  s += farbe('M0 377V312H28V321H52V308L66 297L80 308V318H101V326H135V363H179V350H207V358H233V344H249V337H252V352H289V341H359V317H392V310H401V273H406V314H421V323H430V302H470V307H480V376Z', klinker)
  s += farbe('M89 323L92 268H95L98 323ZM92 268L93 237H94L95 268Z', tief)
  s += scheibe(93.5, 270, 5, tief)

  let br = ''
  // Untere Brücke mit sechs gemauerten Gewölben und dem hohen
  // Stahlbogen dazwischen. Die Pfeiler haben abgestufte Eisbrecher.
  const spannen = [[-46, 22], [22, 87], [87, 152], [152, 319], [319, 381], [381, 443], [443, 508]]
  let mauer = '', bogen = '', pfeiler = '', fugen = ''
  for (const [a, b] of spannen) {
    const m = (a+b)/2, o = a === 152 ? 356 : 371
    mauer += `M${a} 350H${b}V415H${b-6}V401Q${m} ${2*o-401} ${a+6} 401V415H${a}Z`
    bogen += `M${a+5} 405Q${m} ${2*o-413} ${b-5} 405`
    pfeiler += `M${a-5} 387h10l4 14v15h-18v-15Z`
    fugen += `M${a-7} 396h14M${a-9} 408h18`
  }
  br += versatz(2, 2, farbe(mauer, glas)) + farbe(mauer, tief)
  br += linie(bogen, papier, 2.2) + farbe(pfeiler, tusche) + linie(fugen, rot, 1.8)
  br += block(0, 346, 480, 9, tusche) + block(0, 350, 480, 1.5, glas)
  // Gotische Arkaden der Hochbahn an beiden Ufern.
  for (const x of [-7, 312]) {
    const tor = reihe(10, j => `M${x+17*j} 348v-17q0 -6 6 -10q6 4 6 10v17Z`)
    br += block(x-3, 311, 180, 36, tief) + versatz(1, 0, farbe(tor, rot))
    br += farbe(tor, papier) + linie(reihe(10,j => `M${x+17*j-3} 320v25`), klinker, 1.6)
  }
  br += linie('M150 343Q235 267 320 343M150 348Q235 272 320 348', tusche, 2.6)
  br += linie(reihe(13, j => {
    const t = (j+1)/14
    return `M${rund(150+170*t)} 346V${rund(344-152*t*(1-t))}`
  }), tief, 1.6)
  br += block(0, 308, 480, 6, tusche) + block(0, 314, 480, 2, licht)
  // Der Zug verschwindet hinter den Türmen. Kurze Wagen, Doppeltüren.
  for (let j = 0; j < 5; j++) {
    const x = 26+((v*47)%92)+j*71
    br += versatz(x, 289,
      farbe('M0 18V4Q0 0 5 0H62L69 6V18Z', tusche) +
      block(1, 3, 66, 12, papier) +
      farbe('M3 5H9V12H3ZM12 5H18V12H12ZM23 5H30V12H23ZM32 5H39V12H32ZM44 5H50V12H44ZM53 5H59V12H53ZM62 5H66V12H62Z', tief) +
      linie('M10 4V16M20 3V16M42 3V16M52 4V16M60 4V16', tusche, 1) +
      block(2, 15, 65, 2, rot) + block(12, -2, 26, 2, tief))
  }
  for (const [x, vor] of [[152, true], [319, false]]) {
    const kontur = 'M-19 368V349L-16 345V287H-20V280H-17V268L-13 264L-1 225V217H1V225L13 264L17 268V280H20V287H16V345L19 349V368Z'
    const zinne = reihe(5, j => feld(-17+j*7.5, 275, 4, 6))
    const fenster = reihe(3, j => `M${-10+j*7} 315v-17l3 -4l2 4v17Z`)
    br += versatz(x, 0,
      versatz(-2, -1, farbe(kontur, glas)) + farbe(kontur+zinne, tusche) +
      farbe('M0 226L0 266H-12ZM-14 287H5V347H-14ZM-14 269H12V275H-14Z', klinker) +
      farbe('M-3 243L-10 264H-7ZM-14 288H-12V344H-14Z', glas) +
      linie('M-16 268H15M-19 283H19M-16 289H16M-16 319H16M-19 351H19M-19 364H19', papier, 1.6) +
      farbe(fenster, tusche) + versatz(1, 0, farbe(fenster, vor ? papier : glas)) +
      farbe('M-9 346V333L0 324L9 333V346Z', tusche) +
      linie('M-7 345V334L0 327L7 334V345', rot, 1.6) +
      scheibe(0, 217, 2.4, tusche) +
      linie(vor ? 'M0 217l9 1' : 'M0 217l-8 2', tusche, 1.8))
  }
  s += `<g transform="translate(0 7) skewY(-1.6)">${br}</g>`
  // Reflexionen sind in der Strömung gebrochen, mit langen Lücken
  // unter den beiden Türmen und hellen Kanten im Streiflicht.
  s += farbe('M0 420L480 406V465L0 490Z', tief)
  const spiegel = ['', '', '', '']
  for (let y = 415; y < 483; y += 3) {
    for (let x = -6; x < 480;) {
      const n = Math.round(3+zahl()*32)
      const glanz = Math.abs(x-sonne) < 19+zahl()*50
      const k = glanz ? (zahl() < .72 ? 3 : 1) : Math.floor(zahl()*3)
      if (y < 487-.043*x) spiegel[k] += `M${x} ${y}l${n} -1l-4 ${rund(1.5+zahl()*2)}h-${n}Z`
      x += n + Math.floor(zahl()*8)
    }
  }
  spiegel.forEach((p, i) => { s += farbe(p, [klinker, rot, glas, licht][i]) })
  // Senkrechte Fugen und gebrochene Spiegelungen im roten Glas.
  s += farbe('M0 195H39L109 490H91L0 253ZM411 475L480 291V361L437 473Z', tusche)
  s += farbe('M9 199H22L129 483H110ZM392 472H402L480 240V211Z', rot, .64)
  s += linie('M51 193V485M382 195V467', tief, 3)
  s += linie('M54 193V484M385 195V467', licht, 1, .77)
  for (let j = 0; j < 6; j++) {
    const y = 202+11*j, b = 8-j, h = 3.9-.5*j
    s += farbe(reihe(14, k => `M${rund(k*(32-3*j)+j*22+5)} ${y}h${b}l3 ${rund(h)}h-${b}Z`), licht, .57-j*.072)
  }
  return s + farbe(korn(zahl, 158, 0, 188, 480, 310), papier, .58) +
    farbe(korn(zahl, 140, 0, 0, 480, 600, .8), tief, .28)
}

// Das Heizkraftwerk als nahezu symmetrischer Schwarzabzug.
// Am Fuß steht nur die Schleuse. Oben reicht der Bau in den Himmel.
function kraftwerk(v, zahl) {
  const himmel = '#d9d8cd', weiss = '#f6f3df', asche = '#a8a9a1', beton = '#777c78'
  const kohle = '#141517', schiefer = '#414442', blei = '#252b2b'
  let s = block(0, 0, 480, 600, himmel)
  // Schräg überdrucktes Raster, im Plakatkopf nur der helle Grauauszug.
  s += farbe('M0 0H82L0 270ZM432 0H480V292L457 268Z', asche, .36)
  s += farbe('M0 211L480 193V444H0Z', weiss)
  s += farbe('M0 316L480 205V420H0Z', asche)
  const raster = ['', '', '']
  for (let j = 0; j < 17; j++) for (let i = 0; i < 54; i++) {
    const x = 9*i+j%2*4, y = 206+j*7.5
    if (y < 227 && 85 < x && x < 368) continue
    const r = rund(.6+j*.11)
    raster[j%3] += `M${x} ${y}l${r} ${r}l-${r} ${r}l-${r} -${r}Z`
  }
  raster.forEach((p, i) => { s += farbe(p, beton, .45+i*.08) })
  // Die zurückgesetzten Maschinenhäuser links und rechts.
  for (const [x, y] of [[-11, 312], [375, 285]]) {
    s += block(x, y, 122, 176, schiefer)
    s += block(x+3, y+5, 116, 10, weiss)
    s += block(x-1, y+17, 119, 3, kohle)
    s += farbe(reihe(6, j => feld(x+7+j*19, y+27, 11, 73)), kohle)
    s += linie(reihe(7, j => `M${x+3} ${y+35+9*j}h108`), asche, 1)
    s += farbe(reihe(6, j => feld(x+6+19*j, y+26, 2, 75)), weiss)
    s += block(x, y+105, 121, 3, beton)
    s += farbe(reihe(6, j => feld(x+7+19*j, y+116, 10, 21)), kohle)
  }
  // Blechaufbauten, Antennen und das kurze Geländer hinter der Attika.
  s += farbe('M61 265V245H92V236H126V249H155V241H202V230H241V234H254V237H305V249H327V231H373V240H411V265Z', schiefer)
  s += farbe('M92 235H128V239H92ZM202 230H241V234H202ZM327 231H371V238H327ZM350 239H370V253H350Z', kohle)
  s += linie('M96 247V211M97 216H108M80 224H108M106 224V219M116 243V228M119 230H113M232 233V215M229 225H235M337 233V206M340 233V215M341 221H357M366 231V215', kohle, 1.6)
  s += linie('M96 214L79 249M96 214L120 251M337 210L312 247M338 215L373 235', beton, .8)
  s += linie('M107 247V233H188V245M269 242V229H326M380 244V233H414V254', kohle, 2)
  s += linie(reihe(8, i => `M${120+i*9} 233v12`) + reihe(5, i => `M${277+i*10} 229v18`), schiefer, 1.2)

  // Ein heller Versatz links von der schwarzen Platte und das schwere
  // umlaufende Gesims binden beide Flügel zum einen Kraftwerkskörper.
  const koerper = 'M36 454V258H29V246H66V240H414V246H451V258H444V454Z'
  s += versatz(-4, 2, farbe(koerper, weiss)) + versatz(5, 6, farbe(koerper, kohle))
  s += farbe(koerper, asche)
  s += block(62, 253, 356, 201, himmel)
  s += farbe('M38 259H444V273H414V265H66V273H38ZM29 246H451V251H29ZM67 240H414V243H67Z', kohle)
  s += linie('M30 254H449M38 274H441M43 408H437M38 420H440', weiss, 2)
  s += linie('M29 257H451M41 280H439M43 404H437M39 413H441', beton, 1.5)
  // Die senkrechten Felder sitzen ein Stockwerk über den Türen.
  // Jedes hat seine eigene Folge aus zugemauerten und offenen Scheiben.
  const licht = ['', '', '']
  for (let j = 0; j < 9; j++) {
    const x = 74+38*j
    s += versatz(x, 0,
      farbe('M-3 282H31V399H-3Z', weiss) +
      farbe('M0 285H29V397H0Z', kohle) +
      farbe('M0 285L6 291V391L0 397ZM0 397L6 391H24L29 397Z', beton) +
      farbe('M24 290L29 285V397L24 391Z', schiefer) +
      farbe('M-4 270H31V278H-4ZM-4 401H31V405H-4Z', asche) +
      farbe('M-3 409H29V418H-3ZM0 423H28V441H0Z', schiefer) +
      linie('M7 424V441M14 424V441M21 424V441M0 430H28', kohle, 2))
    for (let k = 0; k < 10; k++) for (let i = 0; i < 3; i++) {
      const n = (j*17+k*13+i*19+v*11)%41
      const stufe = n < 2 ? 2 : n < 8 ? 1 : 0
      licht[stufe] += feld(x+6+i*6, 292+k*9.8, 4.7, 8.3)
    }
  }
  licht.forEach((p, i) => { s += farbe(p, [blei, schiefer, himmel][i]) })
  // Verwitterter Putz und das harte Streiflicht an den Lisenen.
  let fugen = '', loecher = ''
  for (let j = 0; j < 10; j++) {
    const x = 64+j*38
    s += farbe(`M${x} 265h5v142h-5Z`, weiss)
    s += farbe(`M${x+5} 265h4v142h-4Z`, beton)
    for (let k = 0; k < 9; k++) {
      fugen += `M${x} ${279+14*k}h9`
      loecher += feld(x+1.5, 282+14*k, 1.6, 1.3)
    }
  }
  s += linie(fugen, schiefer, .55) + farbe(loecher, schiefer)
  s += farbe('M36 264H61V442H36ZM415 265H444V444H415Z', beton)
  s += farbe('M45 280H55V398H45ZM426 280H436V398H426Z', schiefer)
  s += linie(reihe(10, i => `M37 ${279+13*i}h24M415 ${279+13*i}h28`), asche, 1.3)
  s += linie('M58 262V402L55 414V448M441 262V405L437 418V449', kohle, 2)
  s += farbe('M37 265H62L337 449H37ZM264 265H444V444H433Z', kohle, .27)
  s += farbe('M38 448V327L221 449Z', kohle, .39)
  // Kurz vor der Tür bricht ein heller Keil aus der Masse. Eine
  // schmale Flucht von Absperrungen läuft bis an den unteren Papierrand.
  s += farbe('M0 434L93 444H299L480 427V484H0Z', kohle)
  s += block(126, 419, 231, 33, blei)
  s += farbe('M153 414H318L336 421H131ZM188 421H286V453H188Z', kohle)
  s += block(215, 426, 36, 27, weiss)
  s += farbe('M218 428H246V454H232V438L218 431Z', kohle)
  s += farbe('M215 453H251L395 484H103Z', beton)
  s += farbe('M215 453H225L210 484H173Z', weiss)
  s += linie('M85 435L187 456L55 481M404 432L293 455L444 479M27 441L123 457L0 473M477 444L364 456L480 477', asche, 2)
  s += linie(reihe(8, i => `M${94+12*i} ${437+2.5*i}v13M${394-13*i} ${434+2.5*i}v14`), himmel, 1.2)
  s += linie(reihe(8, i => `M${62+16*i} ${480-3*i}v4M${434-19*i} ${478-3*i}v5`), weiss, 1.4)
  // Schrammen und einzelne trockene Stellen des Schwarzfilms.
  s += farbe(korn(zahl, 370, 18, 245, 444, 231, 1.3), himmel, .46)
  s += farbe(korn(zahl, 230, 0, 204, 480, 276, .9), kohle, .63)
  s += farbe(korn(zahl, 130, 0, 0, 480, 600, .64), kohle, .30)
  return s
}

// Erst die Sonne hinter der Jalousie, dann die Farbbahnen im Raum,
// zuletzt die schwere Kette, auf deren Rändern das Licht hängen bleibt.
function panorama(v, zahl) {
  const papier = '#ffe4a3', warm = '#ffb04e', sonnig = '#fffbd6'
  const rot = '#fc5639', pink = '#f72576', lila = '#842163', dunkel = '#301342', blau = '#3936a3'
  const x = 119+v%3*12, y = 316-v%2*13
  let s = block(0, 0, 480, 600, papier)
  s += farbe('M0 0H93L0 199ZM233 0H303L163 205H68ZM428 0H480V61L322 241H241Z', warm, .19)
  s += farbe('M0 203L480 218V473L0 488Z', dunkel)
  // Abgehängte Deckenfelder, ein Rest Nacht auf der rechten Seite.
  s += farbe('M205 211L480 218V298L213 266ZM225 280L480 314V357Z', lila)
  s += farbe('M311 213L480 218V232L290 229ZM317 249L470 253L448 270L300 266Z', pink)
  s += farbe('M318 249L317 258L303 274L300 266ZM303 274L300 266L448 270L446 278Z', dunkel)
  s += linie('M310 213V248M315 213V247M453 218V252M459 218V251M289 216V296', dunkel, 3)
  s += linie('M296 215V287M333 215V220M464 218V250', rot, 1)
  s += farbe('M0 204L259 231V386L0 449Z', rot)
  s += farbe('M0 212L247 236V381L0 432Z', warm)
  s += scheibe(x+4, y-3, 92, pink)
  s += scheibe(x, y, 92, papier)
  s += scheibe(x, y, 77, sonnig)
  // Die Schienen laufen zum selben Fluchtpunkt wie die Fensterbank.
  s += farbe('M0 431L262 377L480 427V473L0 488Z', lila)
  s += farbe('M0 457L229 404L480 463V473L0 488Z', dunkel)
  s += linie('M0 434L259 382M0 450L261 391', papier, 2)
  const l = j => 213+14.7*j, r = j => 236+9.65*j
  for (let j = 0; j < 15; j++) {
    const a = rund(l(j)), b = rund(r(j))
    const deck = j > 3 && j < 10 ? 5 : 8
    s += farbe(`M0 ${a}L250 ${b}v${deck-2}L0 ${a+deck}Z`, j < 4 || j > 10 ? dunkel : lila)
    s += linie(`M0 ${a}L250 ${b}`, j < 6 ? pink : rot, 1.6)
  }
  s += farbe('M15 203L28 204V430L15 434ZM168 220L181 222V399L168 403ZM243 228L258 230V383L243 386Z', dunkel)
  s += linie('M28 211V431M181 230V398M257 230V381', pink, 2)
  s += linie('M57 219V422M61 220V419M201 233V388M204 233V388', dunkel, 1.3, .7)
  // Licht bricht an den Kanten der Lamellen. Die verschobene zweite
  // Druckfarbe liegt wie ein schmaler Saum über jeder Lichtbahn.
  const bahnen = [
    [0, 211, 480, 330, 353, pink],
    [1, 209, 480, 348, 377, rot],
    [2, 203, 480, 365, 388, warm],
    [3, 190, 480, 380, 403, papier],
    [4, 173, 480, 396, 428, sonnig],
    [5, 147, 480, 422, 446, warm],
    [6, 116, 480, 439, 471, rot],
    [7, 107, 435, 458, 472, pink],
    [8, 92, 361, 459, 475, blau],
    [9, 79, 281, 468, 477, pink],
    [10, 70, 208, 470, 479, rot],
    [11, 58, 158, 474, 481, warm],
    [12, 41, 101, 478, 483, sonnig]
  ]
  for (const [j, start, ende, oben, unten, ton] of bahnen) {
    const h = rund(l(j)+8+(r(j)-l(j)-2)*start/250)
    const kontur = `M${start} ${h}L${ende} ${oben}V${unten}L${start} ${rund(h+3.8)}Z`
    s += versatz(0, 2, farbe(kontur, pink, .62)) + farbe(kontur, ton, j === 4 ? .98 : .84)
    s += linie(`M${start} ${h}L${ende} ${oben}`, sonnig, j === 4 ? 2.4 : .85, .91)
  }
  // Kontur der Sonne brennt die Mitte der Blende aus, ohne Verlauf.
  const schlitze = []
  for (let j = 4; j <= 10; j++) {
    const hoehe = l(j)+(r(j)-l(j))*x/250
    const halbe = Math.sqrt(Math.max(0, 41**2-(hoehe-y)**2))
    if (halbe > 0) schlitze.push(`M${rund(x-halbe)} ${rund(hoehe-(r(j)-l(j))*halbe/250)}l${rund(2*halbe)} ${rund((r(j)-l(j))*2*halbe/250)}`)
  }
  s += linie(schlitze.join(''), sonnig, 6.8)
  s += scheibe(x, y, 23, sonnig)
  s += farbe(`M${x} ${y-54}l2 50l71 11l-70 -4l-3 50l-2 -51l-71 -11l71 4Z`, sonnig)
  // Staub in der Sonne, dichter auf der letzten hellen Bahn.
  const staub = ['', '', '']
  for (let i = 0; i < 288; i++) {
    const u = zahl(), w = zahl(), a = 125+350*u, b = 288+105*u+(w-.5)*(69+124*u)
    const r = rund(.34+zahl()**3*1.7)
    if (b < 465) staub[i%3] += `M${rund(a)} ${rund(b)}l${r} -${r}l${r} ${r}l-${r} ${r}Z`
  }
  staub.forEach((p, i) => { s += farbe(p, [sonnig, papier, warm][i]) })
  s += farbe(korn(zahl, 95, 4, 267, 450, 203, .95), dunkel, .59)
  // Schwere Flacheisenkette, abwechselnd von vorne und von der Seite.
  // Jedes zweite Glied fasst sowohl das obere als auch das untere.
  const glied = 'M0 0C-8 0 -12 6 -12 14V27C-12 37 -7 42 0 42S12 37 12 27V14C12 6 8 0 0 0Z'
  let kette = ''
  for (let i = 0; i < 6; i++) {
    const h = 47*i
    kette += versatz(0, h, linie(glied, dunkel, 7.5) +
      linie('M-3 -1Q-13 1 -13 14V24M9 29Q9 37 1 39', pink, 2) +
      linie('M-9 4Q-12 6 -12 12M-11 30L-10 33', sonnig, 1.6))
    if (i < 5) kette += block(-4, h+31, 8, 28, dunkel) + block(-3, h+33, 2, 20, rot)
  }
  s += `<g transform="translate(405 213) rotate(-3)">${kette}</g>`
  s += farbe(korn(zahl, 186, 0, 0, 480, 600, .92), lila, .24)
  return s
}

function bauten(i, variante = 0) {
  if (i !== 3 && i !== 10 && i !== 11) return ''
  const v = Number.isSafeInteger(variante) ? Math.abs(variante)%997 : 0
  let stand = 811 + 131*i + v*269
  const zahl = () => {
    stand = (Math.imul(stand, 1664525) + 1013904223) >>> 0
    return stand / 4294967296
  }
  return (i === 3 ? spree : i === 10 ? kraftwerk : panorama)(v, zahl)
}

  return bauten
})()

const druck_technik = (() => {
// Drei getrennte Farbauszüge. Alle Koordinaten liegen im Druckformat 480 × 600.
// Eng gesetzte Flächen derselben Farbe teilen sich einen Pfad.
const mal = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('')
const r = x => Math.round(x * 10) / 10
const punkt = (x, y) => r(x) + ' ' + r(y)
const kreis = (x, y, a) => 'M' + punkt(x - a, y) + 'a' + a + ' ' + a + ' 0 1 0 ' + 2 * a + ' 0a' + a + ' ' + a + ' 0 1 0 -' + 2 * a + ' 0Z'
const flaeche = (farbe, d) => '<path fill="' + farbe + '" d="' + d + '"/>'
const strich = (farbe, dicke, d) =>
  '<path fill="none" stroke="' + farbe + '" stroke-width="' + dicke + '" d="' + d + '"/>'
const feld = (farbe, x, y, b, h) => flaeche(farbe, 'M' + punkt(x, y) + 'h' + b + 'v' + h + 'h-' + b + 'Z')
const scheibe = (farbe, x, y, a) => flaeche(farbe, kreis(x, y, a))
const gruppe = (lage, bild) => '<g transform="' + lage + '">' + bild + '</g>'
const ort = (x, y) => 'translate(' + punkt(x, y) + ')'
const papier = farbe => feld(farbe, 0, 0, 480, 600)

// Globe. Die Dreiecke der Akustikwand laufen auf einer gekippten Kugel
// zusammen. An den Polen endet jede Bahn in einer einzelnen Spitze.
function kugel(p, sommer) {
  const { blau, nacht, eis, hell, rot } = p
  const druck = [blau, eis, hell, rot], platten = ['', '', '', '']
  const pol = (j, i) => {
    const b = (j - 5) * Math.PI / 10
    const l = Math.PI * (Math.max(0, Math.min(12, i + ((j % 2) - .5) * .54)) / 12 - .5)
    return punkt(128 * Math.cos(b) * Math.sin(l), 128 * Math.sin(b))
  }
  for (let j = 0; j < 10; j++) for (let i = 0; i < 12; i++) {
    const a = pol(j, i), b = pol(j, i + 1), c = pol(j + 1, i + 1), d = pol(j + 1, i)
    const glanz = (i - 3) ** 2 + (j - 2) ** 2
    const spiegel = (i + 2 * j + sommer) % 7
    const oben = glanz < 3 ? 2 : glanz < 14 || spiegel === 1 ? 1 : 0
    const unten = (j === 5 && i === 9 - sommer) ? 3 : glanz < 3 ? 1 : spiegel < 3 || i + j > 14 ? -1 : 0
    const ecke = j % 2 ? [a, b, c, d] : [b, a, d, c]
    platten[oben] += 'M' + ecke[0] + 'L' + ecke[1] + ' ' + ecke[2] + 'Z'
    if (unten >= 0) platten[unten] += 'M' + ecke[0] + 'L' + ecke[2] + ' ' + ecke[3] + 'Z'
  }
  return scheibe(nacht, 0, 0, 130)
    + platten.map((d, i) => flaeche(druck[i], d)).join('')
    + strich(hell, .8, mal(9, j => {
      const t = Math.PI * (j - 4) / 10
      return 'M' + punkt(-128 * Math.cos(t), 128 * Math.sin(t)) + 'h' + r(256 * Math.cos(t))
    }))
    + strich(nacht, 2.4, kreis(0, 0, 129))
}

function globe(v) {
  const p = { hell: '#fff3d4', nacht: '#141735', blau: v ? '#4527b4' : '#173ec3',
    eis: v ? '#a79cf6' : '#7fbdf2', rot: v ? '#ff5c32' : '#fa4725' }
  const { hell, nacht, blau, eis, rot } = p
  const bogen = v ? 'rotate(-15 240 345)' : 'rotate(13 240 345)'
  const lampe = 'M0 0L107 -16M94 41L153 19M318 9L386 23M389 61L478 36M39 98L131 61M327 84L365 114'
  // Hinter der Kugel zwei gestaffelte Reihen von Hornöffnungen.
  const box = farbe => flaeche(nacht, 'M0 0L79 12V159L0 176Z')
    + flaeche(farbe, 'M79 12L97 27V146L79 159Z')
    + mal(3, j => gruppe(ort(0, 8 + j * 54), flaeche(farbe, 'M0 0L70 4V44L0 49Z')
      + flaeche(nacht, 'M0 6L53 11V31L0 39Z') + flaeche(eis, 'M0 40L53 32L70 42L0 45Z')
      + strich(hell, 1, 'M61 9V35M65 11V33')))
    + flaeche(hell, mal(6, j => kreis(74, 19 + 26 * j, 1.15)))
  return papier(hell)
    + flaeche('#f6dfbd', 'M0 22L228 193L133 193L0 139ZM480 74L355 194H396L480 129Z')
    + strich('#f7cfad', 1.1, mal(6, j => 'M0 ' + (67 + j * 13) + 'L' + (174 - j * 16) + ' 194'))
    + feld(rot, 0, 211, 480, 250)
    + flaeche('#ffa965', 'M0 211H480L364 317H104ZM0 383L146 324H332L480 386V460H0Z')
    + flaeche(nacht, mal(12, j => 'M' + j * 41 + ' 209h15L' + (166 + j * 13) + ' 317h-5Z'))
    + feld(nacht, 0, 247, 480, 5) + feld(nacht, 0, 269, 480, 3)
    + strich(nacht, 2.5, mal(12, j => 'M' + 40 * j + ' 249l40 20m-40 0l40 -20'))
    + feld(blau, 0, 393, 480, 75)
    + flaeche(nacht, mal(3, j => mal(20, i => 'M' + i * 24 + ' ' + (393 + j * 24) + 'l24 24v-24Z')))
    + flaeche(eis, mal(3, j => mal(20, i => 'M' + i * 24 + ' ' + (393 + j * 24) + 'l24 24l-12 -17Z')))
    + gruppe(ort(0, 212), box(blau))
    + gruppe(ort(480, 212) + ' scale(-1 1)', box(blau))
    + strich(nacht, 1.1, 'M37 200V222M86 200V215M120 200V261M351 200V248M436 202V279M359 202V338')
    + gruppe(ort(0, 229), strich(eis, 9, lampe) + strich(hell, 4.5, lampe))
    + gruppe(bogen, strich(nacht, 8, 'M36 345C36 268 444 268 444 345')
      + strich(hell, 3, 'M36 345C36 268 444 268 444 345'))
    + scheibe(rot, 245, 349, 139) + scheibe(hell, 240, 345, 135)
    + gruppe(ort(240, 345) + ' rotate(' + (v ? 26 : -23) + ')', kugel(p, v))
    + gruppe(bogen, strich(nacht, 13, 'M36 345C36 425 444 425 444 345')
      + strich(hell, 8, 'M36 345C36 425 444 425 444 345')
      + strich(rot, 4.5, 'M36 345C36 425 444 425 444 345')
      + scheibe(nacht, 322, 400, 16) + scheibe(rot, 321, 399, 12) + scheibe(hell, 317, 395, 4))
    + strich(nacht, 1.8, 'M0 476H171M309 476H480')
    + strich(rot, 5, 'M0 484H103M377 484H480')
    + strich('#f5cca9', 1.5, mal(5, j => 'M0 ' + (493 + 6 * j) + 'H' + (87 - j * 12) + 'M480 ' + (493 + 6 * j) + 'h-' + (87 - j * 12)))
}

// Trezor. Eine sichtbare Schalung, die Laibung und das Stahlgitter
// sitzen auf zwei verschiedenen Fluchtlinien. Die Poren bleiben ortsfest.
function trezor(v) {
  const schwarz = '#191b1d', eisen = '#434547', staub = '#97968f', kalk = '#ede9d9'
  const glanz = v ? '#ff7234' : '#f13c20', rost = v ? '#b93421' : '#961e1d'
  const licht = '#fff2c9', x = v ? 147 : 208
  const anker = (a, b) => gruppe(ort(a, b), scheibe(kalk, 0, 1, 4)
    + scheibe(eisen, 0, 0, 3.8) + scheibe(schwarz, -.7, -1, 2.4)
    + strich(staub, 1, 'M-2 0L1 -2'))
  // Scharfkantige Lunker und feiner Zuschlag. Der Zufall dient nur dem Satz.
  let saat = 8307 + v
  const rau = () => (saat = saat * 16807 % 2147483647) / 2147483647
  const guss = (b, h, dunkel, hell) => {
    const korn = n => mal(n, () => {
      const t = r(.5 + rau() ** 3 * 3.8)
      return 'M' + punkt(rau() * (b - 5), 3 + rau() * (h - 7)) + 'l' + t + ' -0.5l-.4 ' + r(.5 + rau() * 1.7) + 'Z'
    })
    return flaeche(dunkel, korn(92)) + flaeche(hell, korn(61))
  }
  const front =
    feld(staub, 0, 0, 330, 260)
    + flaeche('#c0bdb0', 'M0 0H330V43H0ZM0 173H84V260H0ZM252 87H330V174H252Z')
    + strich(kalk, 1, 'M0 44H330M0 88H330M0 175H330M0 219H330M85 0V260M253 0V260')
    + strich(eisen, .9, 'M0 43H330M0 87H330M0 174H330M0 218H330M84 0V260M168 0V260M252 0V260')
    + strich(eisen, 1.4, 'M0 18H20L26 12L27 17L32 16L37 21H52L60 28L100 31M45 260L55 247L52 241L69 236L81 222M279 0L262 18L267 22L256 33L257 44')
    + guss(329, 260, eisen, kalk)
    + mal(4, i => anker(14 + i * 84, 11) + anker(69 + i * 84, 33) + anker(14 + i * 84, 230) + anker(69 + i * 84, 248))
    + mal(3, j => anker(14, 62 + 62 * j) + anker(318, 62 + 62 * j))
    + flaeche(rost, 'M40 43H308V219H40Z')
    + flaeche(schwarz, 'M36 40H305V216H36Z')
    + flaeche(eisen, 'M36 40L68 62V198L36 216Z')
    + flaeche(kalk, 'M36 216L68 198H286L305 216Z')
    + feld(rost, 64, 59, 224, 141)
    + flaeche(glanz, 'M64 59H288V121L64 192Z')
    + flaeche(schwarz, 'M64 59H288V75L64 94ZM64 188L288 153V200H64Z')
    + scheibe(glanz, x, 127, 71)
    + scheibe(licht, x + 1, 127, 63)
    + flaeche(glanz, mal(13, j => {
      const y = 6 + j * 4.5, dx = Math.sqrt(63 ** 2 - y ** 2)
      return 'M' + punkt(x + 1 - dx, 127 + y) + 'h' + r(dx * 2) + 'v' + r(.5 + j * .29) + 'h-' + r(dx * 2) + 'Z'
    }))
    + strich(licht, 4.2, 'M64 86L139 103M220 137L288 109M113 65H161')
    + strich(glanz, 2, 'M64 88L143 106M219 142L288 114')
    + mal(12, j => stab(48 + 22 * j))
    + feld(schwarz, 28, 38, 282, 11) + feld(schwarz, 28, 207, 282, 12)
    + strich(glanz, 1.8, 'M28 37H310M28 207H310')
    + strich(eisen, 1.1, 'M28 45H310M28 216H310')
    + flaeche(staub, mal(12, j => kreis(52 + j * 22, 43, 1.9) + kreis(52 + j * 22, 212, 1.9)))
    + feld(schwarz, 76, 118, 52, 33) + feld(eisen, 78, 120, 47, 28)
    + feld(schwarz, 82, 123, 39, 23)
    + flaeche(glanz, 'M80 119H126V147H122V122H80Z')
    + scheibe(staub, 102, 134, 9) + scheibe(schwarz, 102, 134, 6)
    + strich(licht, 1.5, 'M99 137L105 131')
    + strich(schwarz, 4, 'M0 258H330')
  function stab(a) {
    return gruppe(ort(a, 47), feld(schwarz, 0, 0, 10.6, 164)
      + feld(eisen, 2, 0, 1.6, 164) + feld(rost, 9, 0, 2, 164)
      + strich(glanz, 1.4, 'M9 33V109M9 118V146')
      + flaeche(schwarz, 'M-2 0H13V7H-2ZM-2 154H13V164H-2Z'))
  }
  const seite =
    feld(eisen, 0, 0, 150, 260)
    + feld(schwarz, 67, 87, 83, 87)
    + flaeche(staub, 'M0 0H150V7H0ZM0 87H67V90H0ZM0 174H150V177H0Z')
    + guss(149, 259, schwarz, staub)
    + strich(schwarz, 1.9, 'M0 0V260M68 0V260M0 43H150M0 87H150M0 174H150M0 217H150')
    + strich(staub, 1.4, mal(14, j => 'M76 ' + (94 + j * 5.5) + 'h74'))
    + flaeche(glanz, 'M125 97H150V157H125Z')
    + strich(schwarz, 3, mal(10, j => 'M122 ' + (100 + 6 * j) + 'h28'))
    + mal(4, j => anker(16, 23 + j * 71) + anker(50, 23 + j * 71))
    + strich(schwarz, 4, 'M0 258H150')
  return papier(kalk)
    + flaeche('#dedbcf', 'M0 151L330 122V198L0 227ZM330 122L480 149V225L330 198Z')
    + strich('#d2cfc0', 1, 'M0 57L330 28L480 55M330 0V210M167 0V217')
    + flaeche(glanz, 'M0 223L328 195L480 221V237H0Z')
    + flaeche(schwarz, 'M0 482L327 439L480 469V498H0Z')
    + gruppe('translate(330 202.1) skewY(10)', seite)
    + gruppe('translate(0 231) skewY(-5)', front)
    + flaeche(glanz, 'M0 498H480V503H0Z')
    + strich(staub, .9, mal(18, j => 'M' + (282 + 11 * j) + ' 504l-13 9'))
}

// Rombus. Die Teile folgen derselben akustischen Achse. Bei der Zeichnung
// der Gehäusetiefe kommt zur Flucht noch die Neigung der Stirnfläche.
function rombus(v) {
  const papierweiss = '#eef4e9', weiss = '#fcfff3', schwarz = '#101b26'
  const alu = '#9fb9be', glas = '#d4e5e0', pink = v ? '#ff4728' : '#f40078'
  const rosa = v ? '#ffb68f' : '#ff9ec8'
  const achse = d => ort(29 + d, 326 - d * .42) + ' skewY(10)'
  const rahmen = 'M0 8L8 0H116L124 8V120L116 128H8L0 120Z'
  const loch = 'M7 11L11 7H113L117 11V117L113 121H11L7 117Z'
  const halter = (hell, dunkel) => {
    const vier = (d, a) => kreis(d, d, a) + kreis(124 - d, d, a)
      + kreis(124 - d, 128 - d, a) + kreis(d, 128 - d, a)
    return flaeche(hell, vier(11, 3.8)) + flaeche(dunkel, vier(11, 2))
  }
  const mantel = (tiefe, oben, seite) => {
    const h = r(-.5963 * tiefe)
    return flaeche(oben, 'M8 0l' + tiefe + ' ' + h + 'h108l-' + tiefe + ' ' + -h + 'Z')
      + flaeche(seite, 'M116 0l' + tiefe + ' ' + h + 'l8 8v112l-8 8l-' + tiefe + ' ' + -h + 'Z')
      + strich(schwarz, 1.8, 'M8 0l' + tiefe + ' ' + h + 'h108l8 8v112l-8 8l-' + tiefe + ' ' + -h +
        'M124 8l' + tiefe + ' ' + h + 'M124 120l' + tiefe + ' ' + h)
  }
  const kasten = mantel(42, alu, schwarz)
    + strich(schwarz, 1.1, mal(7, j => 'M' + (32 + j * 9) + ' -4l26 -15.5'))
    + strich(alu, 1.3, 'M129 7L161 -12V116L129 135ZM136 41L156 29V76L136 88Z')
    + flaeche(alu, 'M139 44L153 36V40L139 48ZM139 75L153 67V71L139 79Z')
    + flaeche(schwarz, rahmen) + strich(weiss, 1, loch)
    + flaeche(alu, 'M15 19L30 13H95L109 20L88 43H35ZM110 108L94 115H31L15 108L35 86H88Z')
    + strich(weiss, 1.8, 'M16 24L35 44H89L108 24M16 104L35 84H89L108 104M14 30V98M110 30V98')
    + feld(pink, 36, 48, 52, 4) + feld(pink, 36, 76, 52, 4)
    + halter(alu, schwarz)
  const magnet = flaeche(schwarz, 'M0 -32L70 -74Q100 -78 103 -42L103 -34Q103 -10 69 -2L0 37Z')
    + flaeche(alu, 'M0 18L101 -43V-30L0 30Z')
    + strich(weiss, 1.3, 'M0 -27L72 -70M0 -23L73 -66M0 12L103 -49')
    + strich(pink, 4, 'M0 -13L87 -65')
    + strich(schwarz, 2, mal(9, j => 'M' + (55 + 4 * j) + ' ' + r(-13 - 2.4 * j) + 'v11'))
  const rund = (anzahl, bild) => mal(anzahl, j => gruppe('rotate(' + r(j * 360 / anzahl) + ')', bild))
  const korb = scheibe(pink, -3, 3, 74) + scheibe(schwarz, 0, 0, 73)
    + strich(weiss, 1.3, kreis(0, 0, 70) + kreis(0, 0, 59))
    + rund(12, scheibe(alu, 0, -65, 3.1) + scheibe(schwarz, 0, -65, 1.4)
      + strich(alu, 1, 'M5 -65L11 -64M16 -63L22 -61M7 -61L12 -60'))
    + scheibe(pink, 0, 0, 56)
    + strich(schwarz, 1.4, kreis(0, 0, 53) + kreis(0, 0, 50))
    + flaeche(schwarz, 'M-48 0A48 48 0 0 0 48 0Q35 33 0 29Q-35 22 -48 0Z')
    + strich(rosa, 1.2, mal(6, j => kreis(1 + j, -j, 46 - j * 3)))
    + scheibe(schwarz, 8, -8, 24) + strich(weiss, 1.5, kreis(8, -8, 20))
    + flaeche(pink, 'M-8 -7A16 16 0 0 1 23 -10L17 -8A12 12 0 0 0 -8 -7Z')
  // Das Lochblech ist hinten magenta gedruckt. Vorne bleibt die Matrix versetzt.
  const loecher = mal(18, j => mal(16, i =>
    'M' + punkt(16 + i * 6 + j % 2 * 3, 15 + j * 5.5) + 'h3.5l1 2l-1 2h-3.5l-1 -2Z'))
  const blech = mantel(8, pink, schwarz) + flaeche(schwarz, rahmen) + flaeche(alu, loch)
    + flaeche(weiss, 'M12 14H112V114H12Z')
    + flaeche(pink, 'M12 78L112 20V59L12 117Z')
    + flaeche(schwarz, loecher)
    + strich(schwarz, 2.2, 'M12 14H112V114H12Z')
    + halter(schwarz, weiss)
  const fenster = feld(rosa, 0, 0, 132, 72)
    + flaeche(pink, mal(6, i => 'M' + i * 22 + ' 0h19v' + (68 - 6 * i) + 'Z'))
    + strich(papierweiss, 2, 'M0 22H132M0 47H132')
    + strich(schwarz, 2.1, 'M0 0H132V72H0M0 48H132M0 24H132' + mal(5, i => 'M' + (21 + i * 22) + ' 0V72'))
  const flucht = 'M5 376L410 206M5 406L460 215M0 448L480 246M63 481L480 306'
  const buegel = 'M0 215H267M0 235H268' + mal(8, i => 'M' + (32 * i) + ' 215l32 20m-32 0l32 -20')
  return papier(papierweiss)
    + strich(glas, .8, mal(16, j => 'M' + (15 + j * 30) + ' 0V600')
      + mal(20, j => 'M0 ' + (15 + j * 30) + 'H480'))
    + flaeche(glas, 'M0 318L227 206H296L0 365ZM171 486L480 357V398L271 486Z')
    + gruppe('translate(0 231) skewY(11)', fenster)
    + strich(alu, 1, buegel)
    + strich(schwarz, 2.5, 'M0 213H269M0 237H269')
    + strich(schwarz, 1, 'M30 193V213M193 193V213M228 193V213M188 230V266M215 230V260M243 230V246')
    + flaeche(schwarz, 'M180 260H196V272H180ZM206 253H224V266H206ZM236 245H250V257H236Z')
    + strich(alu, 1.1, flucht)
    + strich(pink, 2.1, 'M0 440L480 238M0 443L480 241')
    + gruppe(achse(250), kasten)
    + gruppe(achse(127) + ' translate(62 64)', magnet + korb)
    + gruppe(achse(0), blech)
    + strich(schwarz, .9, 'M322 317L298 408H368L383 420H480M230 423L254 465H455M15 329V474M10 329H20M10 474H20')
    + scheibe(pink, 322, 317, 3.5) + scheibe(schwarz, 230, 423, 3)
    + gruppe(ort(361, 433), strich(schwarz, 1.35, mal(12, j => {
      const t = v ? 11 - j : j
      return 'M' + (j * 8) + ' ' + (-10 - t) + 'l-5 5v' + (10 + 2 * t) + 'l5 5'
    })))
    + strich(schwarz, 1.2, 'M0 489H480')
    + strich(schwarz, 1, mal(81, j => 'M' + 6 * j + ' 489v' + (j % 5 ? 4 : 9)))
    + feld(pink, 308, 481, 144, 5)
}

function technik(i, variante = 0) {
  if (i !== 4 && i !== 5 && i !== 6) return ''
  const v = variante ? 1 : 0
  const druck = i === 4 ? globe(v) : i === 5 ? trezor(v) : rombus(v)
  return '<g stroke-linecap="butt" stroke-linejoin="miter">' + druck + '</g>'
}

  return technik
})()

const druck_licht = (() => {
// Drei Drucke auf 480 × 600. Die Schrift setzt das Nachtbuch nach dem Farbauftrag.
const schwarz = '#19152d'
const weiss = '#fff9df'
const rund = n => Math.round(n * 10) / 10
const folge = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('')
const gruppe = (lage, inhalt) => `<g transform="${lage}">${inhalt}</g>`
const verschiebe = (x, y, bild) => gruppe(`translate(${x} ${y})`, bild)
const form = (d, farbe, rand = 0, stift = schwarz) =>
  `<path d="${d}" fill="${farbe}"${rand ? ` stroke="${stift}" stroke-width="${rand}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`
const strich = (d, breite = 2, farbe = schwarz) => form(d, 'none', breite, farbe)
const oval = (x, y, a, b, farbe, rand = 0, stift = schwarz) =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${farbe}"${rand ? ` stroke="${stift}" stroke-width="${rand}"` : ''}/>`
const punkt = (x, y, r, farbe, rand, stift) => oval(x, y, r, r, farbe, rand, stift)
const polar = (x, y, r, grad, hoehe = 1) => {
  const w = grad * Math.PI / 180
  return rund(x + Math.sin(w) * r) + ' ' + rund(y - Math.cos(w) * r * hoehe)
}
const glanz = (x, y, r, farbe = weiss, rand = 0) =>
  gruppe(`translate(${x} ${y}) scale(${r / 20})`,
    form('M0 -24Q2 -3 19 0Q2 2 0 24Q-2 2 -19 0Q-2 -3 0 -24Z', farbe, rand))

// Die Farbraster laufen unter den Überschriften aus. Der Versatz sitzt nur
// in den Farbplatten, die schwarze Kontur bleibt in allen Auflagen scharf.
function papier(grund, farbe, spiegel) {
  const raster = folge(16, j => folge(7, k => {
    const x = j * 7 + k % 2 * 3, y = 8 * k
    const a = rund(1.7 * (1 - j / 16) * (1 - k / 8))
    return a < .4 ? '' : `M${x} ${y}h${a}v${a}h-${a}Z`
  }))
  return form('M0 0H480V600H0Z', grund)
    + form('M0 200H480V202H0ZM0 477H480V479H0Z', farbe)
    + gruppe(spiegel ? 'translate(480 0) scale(-1 1)' : 'translate(0 0)',
      verschiebe(2, 3, form(raster, farbe))
      + gruppe('translate(478 597) scale(-1 -1)', form(raster, farbe)))
}

function palme(x, y, winkel, laenge, gruen, ader) {
  const blatt = folge(10, i => {
    const t = i / 10, h = rund(-18 - 140 * t), b = rund(39 * Math.sin(.45 + t * 2.45))
    return form(`M0 ${h}q${rund(b * .45)} -24 ${b} -28Q${b} ${h - 8} 0 ${h + 9}Z`, gruen, 1.7)
      + strich(`M3 ${h}l${rund(b - 7)} -22`, 1, ader)
  })
  return gruppe(`translate(${x} ${y}) rotate(${winkel}) scale(${laenge})`,
    blatt + gruppe('scale(-1 1) translate(0 -5)', blatt)
    + form('M-3 0Q-2 -95 0 -180L3 0Z', ader, 1.4))
}

// Orthografische Projektion der einzelnen Spiegel. Das kleine Neigen der
// Breitenkreise und die schmalen Randfacetten geben der Kugel ihr Volumen.
function spiegelkugel(farben, phase) {
  const felder = new Map()
  const ecke = (j, k) => {
    const a = (j / 17 - .5) * Math.PI, b = (k / 18 - .5) * Math.PI
    return rund(109 * Math.sin(b) * Math.cos(a)) + ' ' +
      rund(109 * (.9816 * Math.sin(a) + .191 * Math.cos(b) * Math.cos(a)))
  }
  for (let j = 0; j < 17; j++) for (let k = 0; k < 18; k++) {
    const v = (k * 53 + j * 17 + k * j * 11 + phase * 7) % 37
    const glanzfeld = Math.hypot(j - 5, k - 6) < 3 || Math.hypot(j - 11, k - 14) < 2
    const farbe = glanzfeld && v % 4 ? weiss : (j + k + phase) % 8 === 1 ? schwarz
      : farben[(Math.floor((k + 2 * j) / 4) + (v % 7 < 2 ? 3 : 0) + phase) % farben.length]
    if (farbe === schwarz) continue
    const d = 'M' + ecke(j, k) + 'L' + ecke(j, k + 1) + ' ' + ecke(j + 1, k + 1) + ' ' + ecke(j + 1, k) + 'Z'
    felder.set(farbe, (felder.get(farbe) || '') + d)
  }
  return punkt(0, 0, 115, weiss, 4)
    + punkt(0, 0, 111, schwarz)
    + Array.from(felder, ([farbe, d]) => form(d, farbe, 1.55)).join('')
    + strich('M-97 -34A104 104 0 0 1 -47 -93M42 96A105 105 0 0 0 85 61', 2, weiss)
    + glanz(-56, -42, 33, weiss, 1.4) + glanz(78, 40, 20, weiss, 2)
    + glanz(36, -86, 11) + glanz(-88, 52, 12)
}

function housegarden(v) {
  const rot = '#f04536', gelb = '#ffbe22', blau = '#254bb3', gruen = '#01845e', mint = '#84dfbc'
  const glas = [gelb, rot, mint, gruen, weiss, blau, rot, gelb, mint]
  const fenster = folge(18, j => {
    const e = (r, grad) => polar(240, 355, r, j * 10 - 90 + grad, .622)
    return form(`M${e(111, 0)}L${e(235, 0)} ${e(235, 10)} ${e(111, 10)}Z`, glas[(j + v) % 9], 4)
      + strich(`M${e(166, 0)}L${e(166, 10)}M${e(223, 0)}L${e(223, 10)}`, 3)
      + strich(`M${e(179, 2)}L${e(214, 2)}`, 2, weiss)
  }) + folge(3, j => folge(12, k => {
    const x = 5 + 39 * k, y = 355 + 39 * j
    return form(`M${x} ${y}h39v39h-39Z`, glas[(j * 7 + k * 5 + 2 + v) % 9], 3.8)
      + strich(`M${x + 5} ${y + 22}v-16h16`, 1.6, weiss)
  }))
  const bogen = 'M-15 351H10L240 202L470 351H495M-3 255L112 331M483 255L368 331'
  const kette = folge(4, i => oval(240, 208 + 7 * i, i % 2 ? 1.5 : 4, 6, 'none', 2.5))
  const samen = folge(8, j => gruppe(`rotate(${45 * j})`, oval(0, -8, 3, 7, gelb, 1.3)))
  const blume = (x, y) => verschiebe(x, y, samen + punkt(0, 0, 4, rot, 1))
  return papier('#f9efce', gruen, v)
    + strich(bogen, 8, rot) + strich(bogen, 2)
    + form('M-4 353A244 151 0 0 1 484 353V472H-4Z', schwarz)
    + fenster + strich('M3 354A237 148 0 0 1 477 354', 3, weiss)
    + kette + form('M226 237V226H254V237Z', gelb, 4)
    + punkt(244, 354, 124, schwarz)
    + gruppe(`translate(240 346) rotate(${v ? 13 : -13})`, spiegelkugel([gruen, blau, mint, weiss, rot, gelb, weiss], v))
    + palme(0, 481, 24, 1.22, gruen, mint) + palme(7, 481, 62, .94, mint, schwarz)
    + palme(487, 478, -21, 1.13, mint, schwarz) + palme(478, 478, -61, .98, gruen, mint)
    + blume(53, 420) + blume(422, 450) + blume(114, 462) + blume(447, 390)
    + glanz(93, 298, 26, weiss, 2.4) + glanz(381, 310, 18, weiss, 2.7)
    + glanz(132, 237, 9, rot, 2) + glanz(340, 235, 12, gelb, 2.2)
}

// Dieselben Papierlaternen wie in der Gasse, mit gedruckten Rippen und Quaste.
function lampion(x, y, faktor, rot, gelb) {
  return gruppe(`translate(${x} ${y}) scale(${faktor})`,
    form('M-13 -36H13V34H-13Z', schwarz)
    + oval(0, 0, 26, 31, rot, 3.5)
    + form('M-15 -17Q-5 -32 10 -24Q-10 -23 -12 7Q-24 0 -15 -17Z', gelb)
    + folge(7, j => {
      const t = (j - 3) * 7, b = rund(25 * Math.sqrt(1 - (t / 31) ** 2))
      return strich(`M${-b} ${t}q${b} 6 ${2 * b} 0`, 1.4)
    })
    + strich('M0 34V51M-4 39L-6 51M4 39L6 51', 2.8, rot)
    + punkt(0, 37, 4, gelb, 1.5))
}

function fisch(farbe) {
  return strich('M0 0L14 -13L41 -18L62 -10L85 12V-15L61 9L40 17L15 12Z M26 -9Q34 0 26 9', 3.5, farbe)
    + punkt(15, -3, 3, farbe)
}

function gluecksente(sonne, rot, jade, zwinkern) {
  const orange = '#ff8019'
  // Pfote weit über dem Kopf. Drei abgerundete Krallen, eingeknicktes Handgelenk.
  const winken = form('M-56 43Q-119 54 -120 -57C-130 -65 -124 -87 -113 -87C-109 -99 -95 -101 -88 -92C-73 -99 -60 -84 -65 -71L-64 -51Q-76 -31 -57 -15Z', sonne, 5)
    + form('M-119 -54Q-99 -41 -66 -58L-67 -40Q-96 -25 -117 -37Z', rot, 3)
    + strich('M-114 -85Q-115 -73 -108 -68M-90 -91Q-95 -80 -90 -71M-115 -59Q-97 -64 -84 -59Q-72 -56 -71 -68', 3.5)
    + strich('M-108 -28Q-106 -4 -97 7', 5, weiss)
    + strich('M-133 -60Q-147 -79 -134 -95M-145 -55Q-161 -76 -150 -98', 3.5, weiss)
  const koerper = form('M-54 -7Q-85 12 -86 64Q-97 86 -71 100Q-26 116 38 102Q88 101 91 56Q110 58 122 24Q97 32 77 13Q59 -8 48 -10Z', sonne, 5)
    + form('M77 36Q96 51 110 39Q105 52 89 53Q79 80 37 88L48 50Z', orange)
    + oval(-7, 63, 53, 38, weiss, 2.5)
    + form('M-60 83C-71 81 -88 97 -74 105Q-71 113 -60 110Q-52 119 -39 111L-17 100Q-32 84 -60 83ZM38 86Q20 91 19 102L46 112Q57 116 61 108Q73 111 75 102Q83 92 64 87Z', orange, 4)
    + strich('M-59 110L-53 103M-74 104L-65 99M61 108L56 101M75 102L68 97', 2.5)
  const kopf = form('M-73 -67Q-78 -92 -65 -122Q-46 -119 -23 -100Q2 -111 32 -101L69 -121Q79 -99 76 -71C111 -11 54 19 9 19C-52 20 -95 -5 -73 -67Z', sonne, 5)
    + form('M-65 -84L-61 -111L-39 -98ZM46 -97L65 -111L67 -84Z', rot, 2.8)
    + form('M-18 -89Q-22 -110 2 -120Q-4 -106 6 -106L21 -111Q21 -93 5 -87', sonne, 3.5)
    + strich('M-60 -61Q-54 -76 -36 -81M-33 -83L-26 -84', 5.5, weiss)
    + form('M56 -72Q88 -32 51 -9Q21 9 -34 4Q-2 23 48 9Q105 -12 74 -72Z', orange)
    + oval(-54, -20, 12, 6, rot) + oval(55, -20, 12, 6, rot)
    + strich('M-58 -10L-82 -5M-52 -5L-72 7M56 -10L83 -6M51 -5L71 6', 2.8)
  const auge = oval(0, 0, 8.5, 13, schwarz) + punkt(-2, -5, 3, weiss)
  const blick = verschiebe(-32, -40, auge) + verschiebe(31, -40, zwinkern ? auge : strich('M-10 2Q-1 -13 11 1', 5))
  const schnabel = form('M-36 -14C-42 -5 -14 11 4 9Q28 8 38 -14Z', rot, 4)
    + form('M-42 -16C-43 -24 -20 -21 -12 -29Q-3 -37 12 -28C22 -20 43 -24 42 -15C41 -5 -8 2 -35 -10Q-42 -12 -42 -16Z', orange, 4)
    + strich('M-9 -24L-7 -23M8 -24L10 -23', 3.2)
  const halsband = form('M-64 4Q-6 35 62 3L65 17Q12 48 -65 20Z', rot, 4)
    + punkt(-17, 34, 15, sonne, 3.5)
    + strich('M-31 31H-3M-17 40V48', 2.5) + punkt(-17, 40, 3.3, schwarz)
  const platte = verschiebe(37, 62, punkt(0, 0, 39, schwarz, 3, weiss)
    + folge(4, j => {
      const a = 34 - j * 3
      return strich(`M${-a} 0A${a} ${a} 0 0 1 0 ${-a}M${a} 0A${a} ${a} 0 0 1 0 ${a}`, 1.1, jade)
    }) + punkt(0, 0, 19, sonne) + punkt(0, 0, 14, 'none', 2, orange)
    + form('M-4 -4H4V4H-4Z', schwarz))
  const fluegel = form('M79 21C93 28 93 47 81 60C70 72 56 62 58 51Q46 41 59 32Q62 19 79 21Z', sonne, 4)
    + strich('M59 32L67 31M58 51L66 48', 2.3)
    + strich('M-66 37Q-40 40 -38 55Q-39 74 -61 64M-48 61L-39 59', 3)
  return gruppe('translate(245 353) rotate(-5)', koerper + winken + kopf + blick + schnabel + halsband + platte + fluegel)
}

function kstreet(v) {
  const rot = v ? '#e33e61' : '#f33c34', jade = '#49e2c6', sonne = '#ffdb35', nacht = '#123453'
  const gitter = folge(2, seite => gruppe(seite ? 'translate(480 0) scale(-1 1)' : 'translate(0 0)',
    form('M0 206L196 305V411L0 475Z', nacht)
    + folge(8, i => {
      const x = rund(202 * (1 - .78 ** i))
      return strich(`M${x} ${rund(211 + x * .49)}V${rund(468 - x * .28)}`, 2.5, jade)
    })
    + folge(7, j => strich(`M0 ${213 + 42 * j}L203 ${311 + 16 * j}`, j % 3 ? 1.6 : 4, jade))
    + form('M0 214L188 308L188 318L0 231Z', rot, 3)
    + form('M0 424L201 399V418L0 474Z', rot, 3)
    + strich('M0 438L186 407M0 451L186 414', 2, schwarz)))
  const licht = strich('M0 208Q109 264 249 208Q360 269 480 206', 2, weiss)
    + folge(9, i => punkt(22 + i * 54, 220 + (i % 4 === 2 ? 17 : i % 2 ? 10 : 0), 4, weiss))
    + strich('M41 210V256M428 210V278M370 209V238', 3, weiss)
    + lampion(41, 276, .89, rot, sonne) + lampion(428, 299, 1.09, rot, sonne)
    + lampion(370, 247, .62, sonne, weiss)
  const schild = gruppe('translate(366 364) rotate(-7)',
    form('M-8 -24H112V25H-8Z', schwarz, 2.4, weiss) + fisch(jade))
    + verschiebe(46, 360, punkt(0, 0, 31, schwarz, 2, jade)
      + form('M9 -21A23 23 0 1 0 16 17A22 22 0 0 1 9 -21Z', sonne) + glanz(10, -1, 8))
  const wellen = folge(3, j => strich(`M-12 ${448 + j * 9}l8 0` + 'q14 -10 28 0t28 0'.repeat(9), 3, j === 1 ? rot : jade))
  return papier('#ffeccb', rot, v) + form('M0 205H480V474H0Z', schwarz)
    + gitter + licht + schild + wellen
    + oval(240, 460, 147, 15, schwarz) + oval(240, 458, 119, 8, rot)
    + gluecksente(sonne, rot, jade, v) + glanz(106, 397, 12) + glanz(367, 311, 16)
}

// Granatapfel im Anschnitt. Die hellen Stege trennen die einzelnen Kammern.
function apfel(rot, rosa) {
  const kerne = folge(5, i => gruppe(`rotate(${i * 72})`,
    form('M0 -4Q-34 -25 -19 -35Q0 -47 19 -35Q29 -17 0 -4Z', rot, 1.8)
    + [[0,-14],[-7,-23],[6,-24],[-14,-32],[0,-34],[13,-32]].map(([x,y],j) =>
      oval(x,y,4.6,5.5,j % 3 === 1 ? rosa : '#be124b',1.25) + punkt(x-1,y-2,1.3,weiss)).join('')))
  return form('M-7 -45L-20 -66L-7 -59L-4 -73L5 -60L19 -68L12 -47Z', rot, 3)
    + punkt(0, 0, 51, rot, 4) + punkt(0, 0, 44, weiss, 2.6)
    + kerne + punkt(0, 0, 5, rosa, 2)
}

function trauben(x, y, drehung, farbe, licht) {
  const beeren = folge(5, j => folge(5-j, i => {
    const b = (i * 2 + j - 4) * 10, h = j * 18 + i % 2 * 4
    return punkt(b, h, 12, farbe, 2.8)
      + form(`M${b-7} ${h+6}q13 4 14 -11q6 19 -14 11Z`, schwarz)
      + punkt(b - 4, h - 4, 3, licht)
  }))
  return gruppe(`translate(${x} ${y}) rotate(${drehung})`,
    strich('M-8 9Q14 -9 0 -34Q10 -15 34 -29C55 -39 53 -14 40 -18', 4, farbe)
    + form('M5 -15Q-22 -8 -55 -13L-44 -21L-65 -36L-48 -37L-44 -50Q-12 -52 5 -15Z', licht, 3)
    + strich('M1 -15L-44 -34M-23 -26L-29 -40M-15 -23L-33 -20', 2)
    + beeren)
}

function auge(lila, mint, rot) {
  const oben = 'M-121 -40C-78 -29 -75 -67 -5 -60C59 -61 73 -29 125 -45C95 -28 107 -11 89 -4C49 25 -45 39 -102 -3Z'
  const wimpern = folge(15, j => {
    const t = (j - 7) / 7, x = rund(t * 95), y = rund(-54 + t * t * 32)
    return form(`M${x-7} ${y}q${rund(t * 16)} -8 ${rund(t * 23)} ${j%2 ? -25 : -36}Q${x + 5} ${y-15} ${x+6} ${y}Z`, schwarz)
  })
  const iris = verschiebe(0, -13,
    punkt(0, 0, 35, mint, 4)
    + folge(32, j => gruppe(`rotate(${j * 11.25})`, strich(`M0 -31V${j%3 ? -24 : -18}`, j%2 ? 1.4 : 2.6, lila)))
    + form('M0 -33Q23 0 0 33Q-23 0 0 -33Z', schwarz)
    + glanz(-12, -14, 14) + punkt(17, 7, 4, weiss))
  return verschiebe(240, 351, form(oben, schwarz) + wimpern
    + form('M-95 -16C-42 -68 38 -68 95 -16C46 33 -39 38 -95 -16Z', weiss, 3)
    + iris + strich('M-95 -16C-42 -68 38 -68 95 -16', 6)
    + strich('M-82 6Q-37 34 7 28Q59 23 84 1', 3.5)
    + form('M-96 -19L-74 -19L-85 -10ZM95 -17L73 -17L83 -9Z', rot)
    + folge(7, j => punkt(27 * j - 81, 41 - (j - 3) ** 2 * 2.6, j === 3 ? 5 : 3.2, mint, 1.6)))
}

function kisskat(v) {
  const rot = '#ef1841', lila = v ? '#562bb0' : '#5530de', rosa = '#ff68b1', mint = '#5cf5d4'
  const e = (r, grad) => polar(240, 464, r, grad)
  const segel = folge(2,j => gruppe(j ? 'translate(480 0) scale(-1 1)' : 'translate(0 0)',
    form('M0 204Q97 242 189 205Q85 273 87 365Q41 306 0 304Z', rot, 3)
    + form('M0 206L30 242L86 359ZM99 254L173 213L86 359Z', '#ae105e')
    + strich('M0 209Q64 277 87 357Q90 270 177 213M63 241L87 357', 2, rosa)
    + folge(6,i => strich(`M0 ${312 + 19*i}Q45 ${309 + 22*i} 232 451`, i%2 ? 1.7 : 4, mint))))
  const stoff = folge(16, j => {
    const a = -60 + j * 7.5, b = a + 3.75, c = a + 7.5
    return form(`M${e(69,a)}L${e(240,a)} ${e(247,b)} ${e(240,c)} ${e(69,c)}Z`, j%2 ? rot : '#df114e', 2.6)
      + form(`M${e(70,b)}L${e(245,b)} ${e(239,c)}Z`, rosa)
      + strich(`M${e(71,b)}L${e(244,b)}`, 1.5)
      + strich(`M${e(226,a)}L${e(232,b)} ${e(226,c)}M${e(218,a)}L${e(224,b)} ${e(218,c)}`, 2.4)
      + form(`M${e(230,b)}L${e(239,b-1)} ${e(243,b)} ${e(239,b+1)}Z`, weiss, 1.4)
  })
  const streben = folge(17, j => {
    const a = -60 + 7.5*j
    return form(`M240 464L${e(89,a-1.6)} ${e(89,a+1.6)}Z`, j%2 ? schwarz : lila, 1.8)
      + strich(`M${e(17,a)}L${e(86,a)}`, 1.65, weiss)
  }) + strich(`M${e(240,-60)}L240 464L${e(240,60)}`, 8)
    + strich(`M${e(240,-60)}L240 464L${e(240,60)}`, 2.8, rosa)
    + punkt(240,464,15,mint,4) + punkt(240,464,7,schwarz) + punkt(238,462,2.4,weiss)
  return papier('#ffe4ed', lila, v) + form('M0 204H480V474H0Z', schwarz)
    + form('M0 210L218 466L144 214L238 429L363 211L289 436L480 209V471H0Z', lila)
    + segel + stoff + streben + auge(lila,mint,rot)
    + trauben(34, 398, -17, mint, weiss) + trauben(443, 349, 17, lila, mint)
    + gruppe('translate(390 425) rotate(21)', apfel(rot, rosa))
    + glanz(61, 305, 17, mint, 2) + glanz(422, 293, 22, weiss, 2)
    + glanz(102, 390, 13) + glanz(156, 450, 10, mint, 2)
    + glanz(312, 405, 11) + glanz(455, 451, 17)
}

function licht(i, variante = 0) {
  const v = Number(Boolean(variante))
  if (i === 7) return housegarden(v)
  if (i === 8) return kstreet(v)
  if (i === 9) return kisskat(v)
  return ''
}

  return licht
})()

const druck_kopf = (() => {
// Schwarzdruck und zweite Farbe für die 480 × 600 großen Motive.
// Der Kegelkörper ist 100 Einheiten hoch. Die Breite folgt der Buchstabenform.
const type = {
  A: [72,'M0 100L18 0H54L72 100H47L44 79H27L24 100ZM29 59H42L36 16Z'],
  B: [66,'M0 0H36Q64 0 64 25V31Q64 44 52 48Q66 52 66 69V74Q66 100 38 100H0ZM24 18V40H31Q40 40 40 31V27Q40 18 31 18ZM24 58V82H32Q41 82 41 73V67Q41 58 32 58Z'],
  C: [68,'M68 40H42V29Q42 18 34 18T26 29V71Q26 82 34 82T42 71V57H68V69Q68 100 34 100T0 69V31Q0 0 34 0T68 31Z'],
  D: [68,'M0 0H34Q68 0 68 33V67Q68 100 34 100H0ZM25 20V80H32Q42 80 42 68V32Q42 20 32 20Z'],
  E: [58,'M0 0H58V21H25V39H54V59H25V79H58V100H0Z'],
  F: [58,'M0 0H58V21H25V42H54V63H25V100H0Z'],
  G: [69,'M69 34H43V29Q43 18 34 18Q26 18 26 29V71Q26 82 35 82Q44 82 44 70V61H34V43H69V100H52L50 92Q43 100 29 100Q0 100 0 69V31Q0 0 34 0Q69 0 69 31Z'],
  H: [69,'M0 0H25V39H44V0H69V100H44V60H25V100H0Z'],
  I: [26,'M0 0H26V100H0Z'],
  J: [58,'M33 0H58V73Q58 100 29 100T0 73V57H22V73Q22 81 28 81Q33 81 33 73Z'],
  K: [72,'M0 0H25V40L44 0H71L47 45L72 100H44L29 64L25 71V100H0Z'],
  L: [55,'M0 0H25V78H55V100H0Z'],
  M: [91,'M0 0H35L46 58L57 0H91V100H68V39L56 100H35L23 39V100H0Z'],
  N: [71,'M0 0H26L49 54L48 0H71V100H46L22 45L23 100H0Z'],
  O: [70,'M35 0Q70 0 70 33V67Q70 100 35 100T0 67V33Q0 0 35 0ZM35 19Q26 19 26 30V70Q26 81 35 81T44 70V30Q44 19 35 19Z'],
  P: [66,'M0 0H35Q66 0 66 29V37Q66 67 35 67H25V100H0ZM25 19V48H31Q41 48 41 37V30Q41 19 31 19Z'],
  R: [69,'M0 0H36Q67 0 67 27V34Q67 51 54 57L69 100H43L31 63H25V100H0ZM25 19V44H32Q42 44 42 34V29Q42 19 32 19Z'],
  S: [65,'M63 32H40V26Q40 18 32 18Q25 18 25 25Q25 32 41 40Q65 52 65 72Q65 100 32 100Q0 100 0 72V65H24V72Q24 82 33 82Q40 82 40 75Q40 67 24 59Q1 48 1 27Q1 0 32 0Q63 0 63 26Z'],
  T: [65,'M0 0H65V22H45V100H20V22H0Z'],
  U: [68,'M0 0H25V70Q25 81 34 81T43 70V0H68V70Q68 100 34 100T0 70Z'],
  W: [98,'M0 0H24L31 68L38 0H60L68 68L74 0H98L83 100H55L49 43L42 100H15Z'],
  Y: [70,'M0 0H26L35 35L45 0H70L48 59V100H22V59Z'],
  Z: [65,'M0 0H65V19L29 80H65V100H0V81L36 20H0Z'],
  '-': [44,'M0 42H44V61H0Z'],
  ' ': [24,''],
  '0': [65,'M33 0Q65 0 65 32V68Q65 100 33 100Q0 100 0 68V32Q0 0 33 0ZM33 19Q24 19 24 30V70Q24 81 33 81Q41 81 41 70V30Q41 19 33 19Z'],
  '1': [51,'M0 17L22 0H43V81H51V100H3V81H18V29L0 40Z'],
  '2': [62,'M0 38V28Q0 0 31 0Q62 0 62 26Q62 42 43 63L29 79H62V100H0V82L28 46Q38 33 38 27Q38 19 31 19Q23 19 23 29V38Z'],
  '3': [63,'M0 32V25Q0 0 31 0Q61 0 61 24Q61 42 49 47Q63 51 63 71Q63 100 31 100Q0 100 0 73V65H23V72Q23 82 31 82Q39 82 39 70Q39 57 27 57H20V39H27Q37 39 37 28Q37 18 31 18Q23 18 23 27V32Z'],
  '4': [68,'M0 59L28 0H59V61H68V80H59V100H36V80H0ZM18 61H37V22Z'],
  '5': [63,'M3 0H59V20H24L23 38Q28 33 39 33Q63 33 63 60V72Q63 100 31 100Q0 100 0 72V67H23V73Q23 82 31 82Q39 82 39 73V61Q39 52 31 52Q25 52 23 57H1Z'],
  '6': [63,'M62 29H39Q39 18 32 18Q23 18 23 31V43Q28 37 40 37Q63 37 63 65V71Q63 100 32 100Q0 100 0 68V32Q0 0 32 0Q62 0 62 29ZM32 54Q23 54 23 66V71Q23 82 32 82Q40 82 40 71V66Q40 54 32 54Z'],
  '7': [60,'M0 0H60V18L37 100H10L35 21H0Z'],
  '8': [65,'M32 0Q63 0 63 25Q63 41 51 48Q65 54 65 72Q65 100 32 100Q0 100 0 72Q0 54 13 48Q2 41 2 25Q2 0 32 0ZM32 17Q24 17 24 28Q24 39 32 39Q41 39 41 28Q41 17 32 17ZM32 56Q23 56 23 69Q23 82 32 82Q42 82 42 69Q42 56 32 56Z'],
  '9': [63,'M1 71H24Q24 82 31 82Q40 82 40 69V57Q35 63 23 63Q0 63 0 35V29Q0 0 31 0Q63 0 63 32V68Q63 100 31 100Q1 100 1 71ZM31 46Q40 46 40 34V29Q40 18 31 18Q23 18 23 29V34Q23 46 31 46Z']
}

// Der zweite Schnitt nimmt die Form der abgekanteten Stahlplatten auf.
const eckig = {
  B: 'M0 0H50L64 14V40L55 49L66 59V85L51 100H0ZM24 19V40H40V19ZM24 59V81H42V59Z',
  G: 'M0 13L13 0H55L69 14V34H44V20H25V80H44V62H35V44H69V100H53L49 93L42 100H13L0 87Z',
  O: 'M0 14L14 0H56L70 14V86L56 100H14L0 86ZM25 20V80H45V20Z',
  R: 'M0 0H53L67 14V46L54 58L69 100H43L31 62H25V100H0ZM25 19V44H42V19Z',
  S: 'M1 13L14 0H50L63 13V32H40V19H24V33L65 56V87L52 100H13L0 87V65H24V81H41V68L1 45Z',
  U: 'M0 0H25V79H43V0H68V86L54 100H14L0 86Z'
}

// Jeder Druck übernimmt das dunkle Pigment und eine Farbe aus dem Bild.
const reihe = [
  ['HINTER DER SCHEUNE', '', '#24162d', '#ff4921'],
  ['ELISE INDOOR', '', '#151032', '#ff642f'],
  ['ELISE YARD', '', '#072f31', '#007d63'],
  ['WATERBRIDGE', '', '#440611', '#ef2027'],
  ['GLOBE', 'TREZOR', '#141735', '#fa4725'],
  ['TREZOR', '', '#191b1d', '#f13c20'],
  ['ROMBUS', 'RZO', '#101b26', '#f40078'],
  ['HOUSE GARDEN', 'FANTASTIPHOS', '#19152d', '#01845e'],
  ['K-STREET', 'FANTASTIPHOS', '#19152d', '#f33c34'],
  null,
  ['BERGHALL', '', '#141517', '#777c78'],
  ['SUNRISE', 'BERGHALL', '#301342', '#f72576']
]
const weiss = '#fff8db'
const mal = (anzahl, bild) => Array.from({length: anzahl}, (_, i) => bild(i)).join('')
const r = x => Math.round(x * 10000) / 10000
const gruppe = (lage, s) => `<g transform="${lage}">${s}</g>`
const an = (x, y, s) => gruppe(`translate(${x} ${y})`, s)
const form = (d, f) => `<path fill="${f}" fill-rule="evenodd" d="${d}"/>`
const linie = (d, f, b) => `<path fill="none" stroke="${f}" stroke-width="${b}" d="${d}"/>`
const kreis = (x, y, rad, f) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${f}"/>`
const flach = (x, y, b, h, f) => form(`M${x} ${y}h${b}v${h}h-${b}Z`, f)

// Ein Wort erhält seine tatsächliche Außenbreite, einschließlich der Neigung.
// Die schrägen Paare dürfen ineinandergreifen. Bei kleinem Satz bleibt mehr Luft.
function satz(wort, x, y, b, h, farbe, abstand = 6, neigung = 0, ecken = false) {
  let breite = 0
  const pfade = Array.from(wort, (c, i) => {
    const [mass, d] = type[c]
    const paar = wort.slice(i-1, i+1)
    if (['WA','TA','AT','PA'].includes(paar)) breite -= Math.min(abstand + 2, 8)
    const pfad = d ? an(breite, 0, form(ecken && eckig[c] || d, farbe)) : ''
    breite += mass + abstand
    return pfad
  }).join('')
  const sx = r((b - Math.abs(neigung)) / (breite - abstand))
  const schub = r(-neigung / 100)
  return gruppe(`matrix(${sx} 0 ${schub} ${r(h / 100)} ${x + Math.max(0,neigung)} ${y})`, pfade)
}

function folge(i, v) {
  if (v === 2 && i === 0) return '03A'
  if (v === 2 && i === 1) return '03B'
  if (i === 0 && v === 1) return '01B'
  return String(i + 1).padStart(2, '0')
}

function platte(x, y, radius, tinte, ton) {
  return an(x, y, kreis(0,0,radius,tinte) + kreis(0,0,radius*.46,ton)
    + kreis(0,0,radius*.13,weiss)
    + mal(2, j => {
      const t = r(radius * (.65 + j * .16))
      return linie(`M-${t} 0A${t} ${t} 0 0 1 0 -${t}M${t} 0A${t} ${t} 0 0 1 0 ${t}`, weiss, .85)
    }))
}

function leiste(i, v, club, tinte, ton) {
  const nr = folge(i, v)
  // Der lange Clubname bleibt zwischen Berlin und der Katalognummer.
  const breite = Math.min(163, club.length * 18)
  const mitte = club
    ? satz(club, 240 - breite / 2, 20, breite, 19, tinte, club.length > 9 ? 9 : 14)
    : mal(16, j => {
      const aktiv = (j * 5 + i * 7 + v) % 16 < 5
      const h = aktiv ? 18 : j % 4 === 0 ? 13 : 7
      return flach(166 + j * 9.5, 29 - h/2, 5, h, aktiv ? ton : tinte)
    })
  return platte(31,29,15,tinte,ton)
    + satz('BERLIN', 54, 18, 91, 22, tinte, 11)
    + mitte
    + form('M344 12H465V46H332Z', tinte)
    + satz('N',353,19,15,20,weiss)
    + form('M374 42L383 16H388L379 42Z',ton)
    + satz(nr,397,19,nr.length===3 ? 55 : 39,20,weiss,11)
    + linie('M16 53H464', tinte, 1.8)
}

// Der rote Stempel in K-Street sitzt wie die Leuchtschilder quer zur Gasse.
function titel(i, v, name, tinte, ton) {
  const dick = (farbe, x = 16, y = 65, b = 448, h = 116, abstand = 6, schub = 0, kantig = false) =>
    satz(name,x,y,b,h,farbe,abstand,schub,kantig)
  switch (i) {
    case 0: {
      // Der Ortsname füllt zwei Zeilen. Der gedruckte Schatten folgt der kürzeren Versalhöhe.
      const k = name.lastIndexOf(' ')
      const oben = name.slice(0, k), unten = name.slice(k + 1)
      const reihen = (farbe, x, y) => satz(oben, x, y, 444, 43, farbe, 10, 5)
        + satz(unten, x, y + 49, 444, 69, farbe, unten === 'BARN' ? 16 : 9, 8)
      return reihen(ton, 19, 65) + reihen(tinte, 16, 62)
    }
    case 1:
      return satz('ELISE',16,64,249,120,tinte,5,16)
        + form('M280 64H464L448 184H264Z',tinte)
        + satz('INDOOR',278,87,172,74,weiss,7,10)
        + linie('M289 75H452M276 173H439',ton,4)
    case 2:
      return dick(tinte,16,64,448,118,6,13)
        + linie('M16 188H464',ton,3)
    case 3:
      return dick(weiss,18,68,445,100,6,-5) + dick(tinte,15,64,445,100,6,-5)
        + mal(3,j => flach(16,173+j*5,448,3-j,ton))
    case 4:
      return dick('#173ec3',20,67,443,117,6,0)
        + dick(tinte,15,63,443,117,6,0)
        + kreis(238,122,5.5,ton)
    case 5:
      return dick(tinte,16,65,448,118,5,0,true)
        + flach(15,120,450,3,'#ede9d9')
        + flach(15,124,450,2,ton)
    case 6:
      return dick(ton,23,68,441,116,5,18,true) + dick(tinte,16,63,441,116,5,18,true)
    case 7:
      return dick('#ffbe22',19,68,445,117,8)
        + dick(tinte,16,64,445,117,8)
        + mal(4,j => flach(16+j*112,189,111,3,['#f04536','#ffbe22','#01845e','#254bb3'][j]))
    case 8:
      return dick(tinte,16,64,399,119,6,0,true)
        + flach(425,64,39,119,ton)
        + gruppe('translate(431 175) rotate(-90)',satz('KOREA',0,0,103,26,tinte,10))
    case 10:
      return dick(tinte,16,64,448,118,5,0,true)
        + mal(8,j => flach(16+j*56.5,188,52,3,j%2 ? tinte : ton))
    case 11:
      return satz('SUN',16,63,211,118,tinte,6)
        + flach(236,63,228,118,tinte)
        + satz('RISE',243,77,214,90,weiss,7)
        + linie('M243 70H457M243 174H457',ton,3)
  }
}

// Gerissener Streifen mit vier handgezeichneten Zeichen. Das kleine n und e
// gehören zum Namen und dürfen beim Druck nie in Versalien wechseln.
function band(farbe, tinte, sonder, winkel) {
  const rand = 'M0 4L42 2L97 4L159 0L212 2L209 9L213 15L210 25L214 34L210 41L213 48L209 55L212 63L155 65L103 64L46 67L2 65L5 56L1 50L4 42L0 37L4 31L1 23L4 17L0 12Z'
  const plus = 'M15 29L33 27L36 12L45 13L43 26L59 25L58 34L41 36L38 53L28 54L31 37L14 38Z'
  const o = 'M88 8C108 6 115 18 111 33C108 49 95 59 79 58C65 58 59 47 62 32C65 17 75 9 88 8ZM89 17C81 17 75 24 73 34C71 45 74 50 82 49C91 48 98 41 100 31C102 21 97 16 89 17Z'
  const n = 'M120 23L130 22L128 29Q139 18 149 21C161 25 147 47 154 47L158 45L157 53Q144 61 141 52C138 45 149 29 142 30Q131 31 126 43L123 55L112 56Z'
  const e = 'M171 43C168 53 187 49 196 42L195 51C174 62 155 57 161 38C164 28 174 19 186 19Q203 19 198 30Q194 41 171 43ZM173 36Q186 34 188 28Q178 26 173 36Z'
  return gruppe(`translate(16 513) rotate(${winkel} 107 33)`,
    an(2,3,form(rand,tinte)) + form(rand,farbe)
    + linie('M8 9L41 7M166 5L199 7M10 60L25 61M192 60L205 59',weiss,1.3)
    + form(plus + o + n + e,sonder ? weiss : tinte)
    + linie('M70 62Q122 56 152 60',sonder ? weiss : tinte,1.8))
}

// Das Mittelstück ist ein gekoppeltes Stereopaar mit unterschiedlich
// gesetzten Startmarken. Jeder Raum hat seine eigene Rillenstellung.
function rinne(i, v, tinte, ton) {
  const spur = mal(2, j => {
    const winkel = (23*i + 47*j + v*13) % 120 - 60
    const ringe = mal(4, k => {
      const t = 13 - k*2
      return linie(`M-${t} 0A${t} ${t} 0 1 1 0 ${t}`, j ? ton : tinte,1.4)
    })
    return gruppe(`translate(${253 + j*25} 544) rotate(${winkel})`,
      ringe + kreis(0,0,3,tinte) + form('M-16 -2L-10 2L-16 5Z',tinte))
  })
  return spur + linie('M239 523H292M239 565H292',tinte,1.8)
    + mal(12,j=>flach(239 + j*4.6,569,2.1,j%3===0 ? 7 : 3,tinte))
}

function fuss(i, v, tinte, ton) {
  const sonder = v === 2 && (i === 0 || i === 1)
  const tape = sonder ? tinte : i === 10 ? '#faf6d8' : i === 7 ? '#ffbd22'
    : i === 1 || i === 6 ? '#89ffeb' : i === 8 ? '#49e2c6' : '#ffdc33'
  return band(tape,tinte,sonder,i%2 ? 2 : -2)
    + rinne(i,v,tinte,ton)
    + satz('DJ SET',306,517,158,56,tinte,6,6,i===5 || i===10)
    + flach(306,579,158,3,ton)
}

function kopf(i, variante = 0, sprache = 'de') {
  if (!Number.isInteger(i) || i < 0 || i >= reihe.length || i === 9) return ''
  const v = variante === 2 ? 2 : variante === 1 ? 1 : 0
  const [ort,club,farbe,akzent] = reihe[i]
  const name = i === 0 && sprache === 'en' ? 'BEHIND THE BARN' : ort
  const tinte = i === 0 && v ? (v === 1 ? '#2c144e' : '#112e35') : farbe
  const ton = i === 0 && v === 1 ? '#f5354a' : i === 1 && v === 2 ? '#ff446e' : akzent
  return leiste(i,v,club,tinte,ton) + titel(i,v,name,tinte,ton) + fuss(i,v,tinte,ton)
}

  return kopf
})()

export function druckkunst(i, v, sprache = 'de') {
  if (i === 9) return ''
  return (druck_wiese(i,v) || druck_technik(i,v) || druck_bauten(i,v) || druck_licht(i,v))
    + druck_kopf(i,v,sprache)
}
