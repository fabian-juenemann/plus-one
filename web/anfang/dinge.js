// Sieben Drucke für den Vorspann. Alle Striche sind lokal, ohne Schrift oder SVG-Verweise.
const russ = '#12100f', papier = '#fff1cc', gelb = '#ffda32', rot = '#fb5827', ocker = '#bb6230'
const frei = 'none'
const gruppe = (lage, bild) => `<g transform="${lage}">${bild}</g>`
const pfad = (d, farbe = russ, dicke = 0, rand = russ) =>
  `<path d="${d}" fill="${farbe}" stroke="${dicke ? rand : frei}" stroke-width="${dicke}"/>`
const strich = (d, dicke = 2, farbe = russ) => pfad(d, frei, dicke, farbe)
const oval = (x, y, a, b, farbe = russ, dicke = 0, rand = russ) =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${farbe}" stroke="${dicke ? rand : frei}" stroke-width="${dicke}"/>`
const kreis = (x, y, r, ...farbe) => oval(x, y, r, r, ...farbe)
const reihe = (anzahl, zeichnen) => Array.from({ length: anzahl }, (_, i) => zeichnen(i)).join('')
const spritzer = (punkte, farbe = russ) => punkte.map(([x, y, r]) => kreis(x, y, r, farbe)).join('')

// Leicht unterschiedlich lange und keilförmig auslaufende Schnitte.
function schnitte(x, y, winkel, n, abstand, laenge, farbe = russ, breite = 1.8) {
  return gruppe(`translate(${x} ${y}) rotate(${winkel})`, pfad(reihe(n, i =>
    `M${i * abstand} 0l${breite} 0 -.5 ${laenge - (i * 7 % 5)}Z`), farbe))
}

export function ding(name) {
  let bild
  switch (name) {
    case 'platte': bild = platte(); break
    case 'boxen': bild = boxen(); break
    case 'heft': bild = heft(); break
    case 'kabel': bild = kabel(); break
    case 'schuhe': bild = schuhe(); break
    case 'lampe': bild = lampe(); break
    case 'band': bild = band(); break
    default: bild = ''
  }
  return `<svg viewBox="0 0 360 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${bild}</svg>`
}

function platte() {
  // Glanzsektoren über der Einlaufrille. Die Stichelspuren folgen den Rillen.
  const sektor = (winkel, weite, farbe, anzahl) => gruppe(`rotate(${winkel})`, reihe(anzahl, i => {
    const r = 83 + i * 4
    const a = (weite - i * 11 % 19) * Math.PI / 180
    return gruppe(`rotate(${i * 3 % 8})`,
      strich(`M${r} 0a${r} ${r} 0 0 1 ${(r * (Math.cos(a) - 1)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`, 1, farbe))
  }))
  const vinyl = kreis(0, 5, 177, russ, 4) + kreis(0, 0, 175, russ, 3, papier)
    + kreis(0, 0, 172, frei, 2, russ) + kreis(0, 0, 166, frei, 1, gelb)
    + reihe(20, i => kreis(0, 0, 84 + 4 * i, frei, i % 5 === 0 ? 1.5 : .6, '#514538'))
    + sektor(201, 49, papier, 21) + sektor(30, 35, rot, 21)
    + sektor(123, 24, gelb, 20) + sektor(-68, 23, papier, 21)
    + pfad('M-159 -39L-83 -17 -154 -51 -103 -30Z M87 21L160 36 157 47Z M59 -62L107 -128 118 -118Z', papier)
    + strich('M-163 8A163 163 0 0 0 -129 100 M-59 -156A167 167 0 0 1 43 -161M139 93Q114 134 54 158', 2, papier)
    + strich('M-52 -118l15 33m-6 -36 2 10M127 -14l11 -2m-42 9 23 -6M-32 119l-6 28', 1, papier)
    + kreis(0, 0, 78, papier, 2, rot) + kreis(0, 0, 71, rot, 2)
    + pfad('M-64 23L-14 3 -66 12 -23 -1 -64 -24 -20 -10 -40 -54 -6 -21 0 -69 12 -19 40 -54 26 -16 67 -21 23 0 69 11 17 10 54 37 10 16 21 62 0 19 -23 63 -14 22 -55 41Z', gelb)
    + kreis(0, 0, 15, papier, 2) + kreis(0, 0, 7, russ) + kreis(-2, -2, 2, papier)
    + strich('M-55 38Q-22 83 32 59M35 57l5 -3', 2.5)
  const kleber = pfad('M-103 -65L-92 -63 49 -65 104 -60 101 -54 106 -50 102 -42 106 -35 102 -28 107 -17 102 -15 104 -7 33 -11 -60 -9 -106 -12 -102 -21 -108 -28 -103 -35 -107 -41 -101 -46 -105 -56 -100 -58Z', gelb, 4)
    + pfad('M-100 -18L14 -15 85 -18 102 -13 100 -9 -18 -12 -103 -13Z M95 -59L101 -55 97 -26Z', rot)
    + strich('M-96 -57l36 1m6 -1h11m88 -2 41 2M90 -35l6 -17', 2, papier)
    + schnitte(-102, -45, -8, 3, 3, 19)
    // MORGEN, mit der breiten Seite eines Filzstifts.
    + gruppe('skewX(-9) translate(-5 0)',
      strich('M-88 -23L-86 -52 -77 -33 -65 -53 -64 -25 M-45 -53C-58 -55 -63 -21 -47 -22C-35 -22 -32 -51 -45 -53Z M-28 -24L-27 -51C-1 -57 -4 -38 -28 -37L-9 -21 M19 -49C9 -60 -8 -40 2 -26Q9 -19 18 -25L19 -37 11 -36 M47 -52L31 -51 30 -24 48 -25M31 -37l12 -1M60 -23L59 -52 78 -22 80 -52', 5.2)
      + pfad('M-72 -17Q21 -24 80 -16L24 -16 -68 -14Z'))
  return gruppe('translate(180 204) rotate(-13)', vinyl + kleber)
}

function schraube(x, y, winkel) {
  return gruppe(`translate(${x} ${y}) rotate(${winkel})`,
    kreis(0, 0, 3.8, papier, 1.8) + strich('M-2 0H2M0 -2V2', 1.6))
}

function bass() {
  return kreis(0, 0, 61, russ, 2) + kreis(0, 0, 57, frei, 1, papier)
    + kreis(0, 0, 52, rot) + kreis(0, 0, 47)
    + reihe(8, i => gruppe(`rotate(${i * 45 + 22})`, schraube(0, 56, i * 27)))
    + kreis(0, 0, 42, '#322720', 1.6, ocker)
    + reihe(28, i => gruppe(`rotate(${i * 4 + 114})`, pfad(`M0 41l2 -${10 + i % 7} 1 10Z`, ocker)))
    + strich('M-45 0A45 45 0 0 1 -11 -43M-4 -45l7 0M-37 -2Q-34 -25 -15 -33', 2, papier)
    + strich('M16 35Q34 25 36 7 M19 30Q28 24 31 16', 1.4, gelb)
    + kreis(0, 0, 23, russ, 2.7, rot) + kreis(0, 0, 19, frei, 1.1, ocker)
    + pfad('M-16 0Q-16 -17 0 -16Q-11 -11 -16 0Z', papier)
    + kreis(-13, 4, 1.6, papier)
}

function kiste(offen) {
  const brett = pfad('M0 0L53 -54H198L145 0Z', gelb, 5)
    + strich('M12 -4L56 -48H186L143 -4ZM18 -4l42 -42M26 -7l39 -39M35 -5l39 -39M129 -5l41 -41M119 -5l40 -41', 1.6)
    + pfad('M37 -10Q65 -37 98 -34L71 -29Q94 -34 124 -31L74 -25Z')
    + pfad('M145 0L198 -54V178L145 232Z', ocker, 5)
    + pfad('M152 0L191 -39 190 172 152 215Z')
    + schnitte(156, 0, -39, 8, 5, 23, rot)
    + strich('M158 25L158 197M164 84l-1 75m22 -181 -2 81M182 135l-1 40', 1.6, gelb)
    + pfad('M158 40L186 12V37L158 65Z', ocker, 1.7, gelb)
    + pfad('M160 42L183 19V31L160 54Z')
    + pfad('M0 0H145V232H0Z', papier, 5)
    + strich('M3 4H140V228H3ZM7 9V224H136V9Z', 1.2)
    + strich('M0 6h5m-5 5h4m-4 4h6M139 218h6m-6 5h6M2 192h4m-5 -4h4', 2)
  if (offen) return brett
    + pfad('M11 12H133V220H11Z', russ, 3)
    + pfad('M12 12L49 13 48 178 12 216Z', ocker) + schnitte(14, 14, 0, 7, 5, 162)
    + pfad('M12 218L49 178H132V218Z', gelb)
    + pfad('M13 120L49 86H133V114L13 134Z', ocker, 3)
    + pfad('M12 122H132V136H12Z', papier, 3)
    + schnitte(20, 125, 0, 17, 6, 11)
    + strich('M72 38C114 53 24 100 79 122S111 222 72 211S61 121 34 153', 4, rot)
    + strich('M74 38C132 66 40 95 92 121S113 217 85 208S76 136 52 159', 2, papier)
    + pfad('M61 32H89V49H61Z', ocker, 2, papier) + kreis(67, 39, 3) + kreis(81, 39, 3, rot)
    + schraube(6, 6, 34) + schraube(138, 6, 11) + schraube(138, 225, 75)
  return brett + pfad('M10 10H135V222H10Z', gelb, 2)
    + pfad('M12 209Q21 194 13 160L17 159Q27 189 12 209 M124 65Q130 53 128 15L133 12V64Z', ocker)
    + strich('M19 11Q16 30 18 42T17 70M122 44l-2 30M19 194l-2 20M130 186v30', 1.3)
    + pfad('M24 19H121V66H24Z', russ, 2)
    + pfad('M31 25L60 35H85L114 25ZM30 60L59 49H87L116 60Z', ocker)
    + strich('M32 29l22 10m37 0 22 -10M32 56l22 -9M94 47l19 9', 1.4, papier)
    + oval(73, 42, 13, 10, russ, 2, gelb) + oval(72, 42, 6, 4, rot)
    + gruppe('translate(72 134)', bass())
    + pfad('M22 200H123V215H22Z') + pfad('M24 213L35 208H120V213Z', ocker)
    + schraube(16, 16, 16) + schraube(129, 16, 73) + schraube(16, 215, 72) + schraube(129, 215, 41)
}

function boxen() {
  const dreher = pfad('M-191 -3L-173 -7 -161 -4H-92V4H-162L-173 7 -191 3Z', papier, 3)
    + strich('M-172 3l18 -3h59', 1.6)
    + pfad('M-103 -14Q-91 -22 -83 -13L-75 -10Q-18 -26 0 -14Q9 0 0 15Q-37 23 -76 10L-85 14Q-93 22 -103 13Z', rot, 4)
    + pfad('M-73 3Q-38 9 2 4L-1 14Q-24 19 -74 10Z')
    + strich('M-68 -6Q-33 -15 -10 -10M-95 -11v5', 3, papier)
    + strich('M-85 -12V12M-68 0Q-32 -6 -11 -3', 3)
  return pfad('M29 301L164 249 356 284 300 354 349 355 247 379 99 393 139 382 8 364Z')
    + gruppe('translate(154 65) scale(.98) skewY(8)', kiste(true))
    + gruppe('translate(8 131) skewY(10)', kiste(false))
    + gruppe('translate(336 328) rotate(-17)', dreher)
    + reihe(3, i => gruppe(`translate(${235 + 32 * i} ${378 - 7 * i}) rotate(${-68 + i * 55})`,
      pfad('M-8 -5V5L-2 3 19 0 -2 -3Z', papier, 2.5) + strich('M1 -3l3 5M6 -3l2 5M11 -2l2 3', 1.4)))
}

function heft() {
  const rand = 'M-116 -151L115 -150Q150 -149 150 -115L149 116Q149 148 116 151H-113Q-148 149 -150 117L-151 -114Q-149 -150 -116 -151Z'
  const deckel = gruppe('translate(1 8)', pfad(rand, ocker, 5))
    + schnitte(-117, 151, 0, 52, 4.5, 9)
    + pfad(rand, papier, 5)
    + gruppe('scale(.944)', strich(rand, 2.2, rot))
    + strich('M-137 -117Q-136 -137 -117 -137L87 -136M-137 -60L-136 106Q-135 135 -114 135H-78M-112 -132h39', 1.4, rot)
    + pfad('M-107 -43C-96 -110 -21 -139 35 -112C-29 -134 -92 -89 -99 -38L-104 -26L-101 -54Z M-95 34Q-62 118 26 97Q51 95 76 63Q16 120 -49 86Q-77 76 -95 34Z', '#efc080')
    + strich('M-98 -71A117 117 0 0 1 98 -43M-104 32Q-75 96 -9 102M46 94l10 -5', 2, '#deac70')
    + spritzer([[-110,-44,3],[-97,-50,1.3],[-106,-56,2],[-114,-26,1.5],[21,107,2],[36,109,3],[30,117,1]], ocker)
  const entwurf = strich('M-74 -89L31 -73 30 88 -76 66Z M-75 -88L-25 -119 79 -104 79 53 30 88M28 -72L79 -104M-66 -80L24 -68 22 78 -69 60Z', 3)
    + strich('M-79 -86L34 -71M-75 -94L-78 69M-71 69L32 90 84 51M75 -107L76 54M-21 -114L69 -101 31 -77 -62 -90ZM36 -69L73 -94 74 48 36 76Z', 1.3)
    + strich('M45 -49L65 -62 66 -47 45 -33Z M47 -47L63 -57 63 -53 46 -42 M-55 -70L14 -60 13 -29 -56 -40Z M-47 -64L9 -56 7 -35 -49 -44Z', 2.2)
    + strich('M-48 -64L-29 -55M-49 -44L-29 -49M9 -56L-16 -53M8 -35L-16 -47', 1.6)
    + oval(-22, -51, 8, 6, frei, 2.5)
    + gruppe('translate(-23 14) skewY(10) scale(.91 1)',
      kreis(0, 0, 43, frei, 3) + kreis(0, 1, 38, frei, 1.4)
      + kreis(1, 0, 33, frei, 2) + kreis(1, 0, 15, frei, 2.8)
      + reihe(8, i => gruppe(`rotate(${i * 45 + 22})`, kreis(0, 40, 1.4)))
      + reihe(13, i => gruppe(`rotate(${i * 8 + 214})`, pfad(`M0 33l2 -${i % 3 + 12} 1 12Z`)))
      + pfad('M-10 4Q2 14 12 0Q7 19 -10 12Z'))
    + pfad('M-60 48L13 61 14 71 -60 57Z')
    + strich('M-56 55L10 67', 1.3, papier)
    + schnitte(40, 61, -36, 8, 5, -24)
    + schnitte(4, -93, 8, 7, 4, -13)
    + strich('M-85 -91l-33 -5M-85 67l-34 -8M-105 -89l-1 144M-81 76l-1 39M29 94v39M-76 100l102 21M87 -106l22 -15M87 49l21 -15M98 -108l-1 141', 1.7)
    + pfad('M-105 -95l-6 15 6 -4 5 5Z M-106 59l-5 -14 5 5 6 -4Z M-79 99l14 -3 -5 5 4 6Z M28 122l-14 -8 3 6 -5 4Z M98 -112l-5 15 5 -4 4 4Z M97 38l-4 -14 4 5 6 -7Z')
    + strich('M-128 22h23l19 -18 13 1M-83 -1l11 6 -11 4M-110 26h-18M-119 31h-9M81 -54l38 -12M110 -70l11 4 -7 8', 2.7, rot)
  const stift = pfad('M-149 0L-110 -12H124Q138 -11 138 -3V5Q138 12 123 12H-110Z', gelb, 4)
    + pfad('M-149 0L-109 -11 -103 -5 -108 0 -102 6 -110 11Z', papier, 1.7)
    + pfad('M-150 0L-132 -5Q-126 0 -132 5Z M-104 5H86V11H-110Z')
    + strich('M-98 -5L88 -6', 3, papier)
    + pfad('M103 -11H128Q137 -10 137 -1V6Q136 12 128 12H103Z', rot, 3)
    + pfad('M85 -12H109V12H85Z', papier, 2.6)
    + strich('M90 -10v19m5 -20v23m9 -23v21M87 6h21', 1.8)
    + strich('M115 -5h11', 3, papier)
  return gruppe('translate(171 183) rotate(-8)', deckel + entwurf)
    + gruppe('translate(243 272) rotate(-47)', gruppe('translate(-3 8)', pfad('M-157 1L-110 -12H131L140 12H-111Z')) + stift)
}

function kabel() {
  const ader = d => strich(d, 27, russ) + strich(d, 22, ocker) + strich(d, 19, russ)
    + `<g transform="translate(-4 -5)" stroke-dasharray="71 7 11 42 129 63 15 9 44 78">${strich(d, 3.2, papier)}</g>`
  const ringe = ader('M18 415C32 300 325 387 325 182C325 3 35 -17 32 180C29 334 292 362 316 200')
    + ader('M316 200C338 20 85 43 48 176C-4 362 307 395 332 196')
    + ader('M332 196C347 33 82 44 31 204C-17 353 284 410 304 220')
    + ader('M304 220C329 87 126 78 78 195C40 288 168 378 228 297Q259 248 188 249C150 247 122 266 94 291')
  const stecker = pfad('M-16 -12L36 -21H70V21H36L-16 12Z', russ, 4)
    + reihe(6, i => strich(`M${-12 + 9 * i} ${-12 - i}q-5 5 -2 ${20 + i * 2}`, 2.6, papier))
    + pfad('M150 -15H289L297 -11 310 -17 330 -7Q337 0 330 7L310 17 297 11 289 15H150Z', papier, 5)
    + pfad('M158 2H285L297 6 311 1 331 2 311 14 298 9 289 12H158Z')
    + pfad('M166 -4L278 -5 241 -1 162 -1Z M300 -6L310 -13 323 -7 310 -8Z', gelb)
    + pfad('M244 -16H254V16H244Z M280 -16H289V16H280Z')
    + strich('M251 -12V-8M287 -12V-8M309 -14Q304 1 309 11M298 -8v15', 2, ocker)
    + pfad('M46 -23L56 -32H143L156 -25H166V25H155L142 32H56L46 23Z', papier, 5)
    + pfad('M48 1L58 5H143L155 0H165V23L156 21 141 31H57L46 20Z')
    + strich('M56 -31V27M143 -29V27M155 -22V21M134 -24v43M127 -23V0', 2.5)
    + strich('M55 19l77 4m9 0 5 -4m10 -1h5', 2, rot)
    + schnitte(60, -26, 0, 15, 4, 18)
    + pfad('M66 -32L111 -36 118 -16 106 -7 115 30 101 27 94 34 85 31 79 35 71 30 64 34 65 4 60 -11 66 -21Z', gelb, 3.6)
    + pfad('M66 4L109 -4 114 28 101 25 94 31 86 28 80 32 72 27 67 31Z', rot)
    + strich('M65 3L113 -11M70 -10l32 -13M72 14l32 8m-11 -6 15 3', 1.8)
    + strich('M73 -26l31 -5M69 -20l19 -4', 2.7, papier)
  const bund = pfad('M46 118Q64 141 109 155L96 168 103 177 82 181 78 192Q49 189 24 164L26 150 20 151 33 134Z', gelb, 4)
    + pfad('M28 144L79 187 49 178 26 162Z', rot)
    + strich('M41 129Q59 152 98 163M29 151l20 19M74 182l8 -6M83 171l9 -3', 2)
    + strich('M49 129Q71 149 96 155', 3, papier)
  return ringe + bund + gruppe('translate(94 291) rotate(-46)', stecker)
}

function schuh(vorn) {
  const leder = vorn ? papier : gelb
  const schlamm = vorn ? '#824326' : '#703720'
  const schaft = pfad('M18 -73C18 -97 -5 -121 12 -128Q24 -134 37 -85Z', rot, 4)
    + strich('M21 -99l-7 -20', 2, papier)
    + pfad('M7 -13L12 -78Q14 -108 30 -110Q43 -109 70 -96L91 -104 104 -131Q113 -151 140 -143L153 -113 213 -63 254 -55Q293 -49 298 -13Q288 6 246 6L68 3Z', leder, 5)
    + pfad('M22 -97Q30 -111 50 -100Q86 -85 103 -120L117 -91Q80 -47 22 -97Z')
    + strich('M32 -93Q70 -66 103 -101', 2.4, ocker)
    + pfad('M103 -115L105 -133Q114 -149 138 -142L152 -111 207 -58 195 -46Z', rot, 4)
    + strich('M113 -131Q120 -139 132 -137L138 -123', 2.5, papier)
    + pfad('M14 -87Q36 -83 60 -52L84 -24 9 -17Z', rot, 3.5)
    + pfad('M14 -74Q33 -73 58 -34L13 -28Z') + schnitte(21, -64, 21, 6, 4, 25, ocker)
    + pfad('M45 -23L70 -60Q93 -67 110 -85L179 -28Z', russ, 3)
    + pfad('M57 -25L77 -54 102 -68 150 -31Z', leder)
    + strich('M69 -27L81 -48 102 -60 131 -36', 1.7)
    + pfad('M86 -31L103 -55 98 -39 117 -43 105 -30Z', rot)
    + pfad('M88 -88L107 -112Q115 -117 132 -110L217 -55 187 -32Z', russ, 3)
    + strich('M96 -89l82 51', 1.6, papier)
  const schnuerung = reihe(5, i => {
    const x = 113 + 18 * i, y = -92 + 11 * i
    return kreis(x, y, 7.3, ocker, 1.4, papier) + kreis(x, y, 4)
      + strich(`M${x} ${y}q11 -23 27 -21`, 10)
      + strich(`M${x} ${y}q11 -23 27 -21`, 5.2, papier)
  })
  const knoten = vorn
    ? 'M133 -117C103 -156 69 -158 80 -139Q90 -119 133 -117C173 -161 195 -130 154 -123L133 -117Q91 -106 80 -71T54 -53M132 -115Q159 -99 173 -89Q193 -76 230 -95'
    : 'M134 -117C106 -139 74 -125 95 -113Q117 -110 134 -117C168 -155 183 -122 158 -121L134 -117Q119 -94 90 -88T72 -60M134 -117Q190 -98 202 -116'
  const spitze = pfad('M184 -26Q196 -56 223 -62Q287 -57 298 -19Q287 -3 241 -3Z', papier, 4)
    + strich('M194 -31Q203 -51 224 -56Q248 -55 259 -49M205 -40l5 -5m4 -3 5 -3', 1.3)
    + pfad('M227 -32L265 -45 250 -37 277 -39 259 -33 283 -33 269 -23Z', ocker)
  const sohle = pfad('M3 -26Q68 -33 142 -26Q258 -11 298 -31L302 -14Q306 9 271 18Q227 28 174 19L128 15 68 19 11 15Q-2 12 3 -26Z', papier, 5)
    + strich('M6 -18Q70 -24 133 -18T228 -11Q273 -8 298 -23', 3.4)
    + pfad('M4 0Q52 10 118 3Q169 2 204 10Q273 18 301 -7L298 7Q271 31 189 21L125 15 57 21 9 16Z')
    + reihe(17, i => pfad(`M${10 + i * 15} ${8 + (i % 3)}l4 14 9 1 4 -14Z`))
    + schnitte(18, -13, -17, 7, 5, 14)
    + schnitte(168, -8, -8, 11, 5, 16)
  const dreck = pfad(vorn
    ? 'M4 -9L10 -48 18 -38 22 -53 29 -41Q41 -33 31 -21L49 -26 45 -16 65 -9 76 -19 83 -7 102 -15 114 4 131 5 99 10 82 6 56 13 43 4 30 9 6 6Z M187 12L194 -5 212 1 218 -12 230 -8 232 -26 240 -36 250 -26 249 -14 260 -22 264 -8 275 -14 283 -8 298 -26 301 -6 290 2 264 13 239 12 228 18Z'
    : 'M3 -5L18 -26 27 -15 40 -17 49 -6 61 -21 71 -16 82 1 102 -8 108 7 65 7 33 12Z M158 13L168 -22 181 -12 193 -25 204 -15 228 -23 231 -6 255 -20 277 -11 297 -29 299 -1 279 9 250 17 241 11 196 17Z', schlamm, 2.5)
    + spritzer(vorn
      ? [[10,-57,4],[32,-57,3],[41,-38,3],[48,-47,5],[64,-24,4],[119,-11,3],[89,-31,2],[77,-36,3],[124,-43,3],[191,-12,4],[216,-28,3],[224,-36,2],[235,-44,3],[276,-25,4]]
      : [[16,-43,4],[39,-27,4],[48,-32,3],[62,-39,3],[67,-29,3],[150,-18,4],[157,-29,3],[183,-35,2],[216,-32,5],[210,-41,2],[240,-28,3],[253,-38,3]], schlamm)
    + strich('M12 -14l11 9 16 -3M64 -4l6 4m153 7 11 2 11 -7m21 2 12 -3', 3.8)
    + strich('M17 -24l5 8M50 -3l3 2M244 -9l-3 6m42 -2 6 -5', 2.6, ocker)
  return schaft + schnuerung + strich(knoten, 9.5) + strich(knoten, 4.5, papier)
    + oval(134, -117, 9, 7, papier, 3) + spitze + sohle + dreck
}

function schuhe() {
  return pfad('M11 202L115 158 346 236 242 290 342 305 319 319 352 319 209 357 179 352 74 379 22 367 54 351Z')
    + gruppe('translate(67 159) rotate(10) scale(.93)', schuh(false))
    + gruppe('translate(27 346) rotate(-9)', schuh(true))
    + spritzer([[19,373,5],[40,383,3],[97,382,4],[109,377,2],[218,353,4],[251,360,3],[271,349,7],[314,339,4],[346,302,5],[336,273,3],[17,302,3]], russ)
}

function lampion(x, y, groesse, winkel, farbe) {
  const bauch = pfad('M-34 -94C-133 -63 -111 73 -33 94Q0 102 33 94C111 73 133 -63 34 -94Z', farbe, 5)
    + pfad('M-32 -91Q-105 -41 -76 38Q-58 73 -27 92C-112 72 -130 -61 -32 -91Z', rot)
    + pfad('M-29 -91Q-77 -63 -67 25Q-57 71 -15 90C-36 37 -31 -57 -10 -93Z', farbe === papier ? gelb : papier)
    + pfad('M34 -91C121 -60 113 69 30 92C83 51 84 -59 34 -91Z', russ)
    + strich('M-33 -93Q-116 -17 -31 92 M-16 -96Q-60 -9 -14 96 M6 -94Q29 2 6 94 M23 -95Q104 -15 25 94', 1.5, ocker)
  const rippen = reihe(19, i => {
    const t = (i - 9) / 10
    const h = Math.round(t * 98)
    const b = Math.round(Math.sqrt(1 - t * t) * (98 - t * 3))
    const bogen = `M${-b} ${h}q${b} ${Math.round(11 - 7 * t)} ${2 * b} 0`
    return strich(bogen, i % 4 === 1 ? 2.8 : 1.4) +
      strich(`M${b - 21} ${h + 2}l18 -2`, 1.7, rot)
  })
  const blech = pfad('M-25 -103Q-19 -140 0 -138Q20 -137 25 -103', frei, 4)
    + pfad('M-38 -102Q0 -112 38 -102V-90Q-3 -83 -38 -90Z M-34 90Q0 96 34 90V101Q0 110 -34 101Z', russ, 3)
    + strich('M-31 -97Q-16 -101 11 -99M-26 97l22 2', 3, papier)
    + pfad('M-7 104L-10 121 0 116 5 124 9 103Z', rot, 3)
  return gruppe(`translate(${x} ${y}) rotate(${winkel}) scale(${groesse})`, bauch + rippen + blech)
}

function zweig() {
  const blatt = (x, y, winkel, faktor) => gruppe(`translate(${x} ${y}) rotate(${winkel}) scale(${faktor})`,
    pfad('M0 0Q-7 -29 25 -42Q36 -46 53 -61Q53 -16 28 -7Q22 -2 0 0Z')
    + pfad('M2 -1Q20 -27 45 -48L24 -23 42 -27 21 -20Z M14 -19L13 -29 18 -22Z', gelb))
  return pfad('M-6 4Q13 23 48 44L81 35 112 8 105 27 143 26 96 35 72 49 48 63 17 74 9 121 -4 142Z')
    + pfad('M0 25L31 50 16 45 45 55 18 52 6 86 8 48Z M45 50L68 44 59 51Z', ocker)
    + strich('M1 34l17 12M6 57L1 95M56 47l17 -6', 2, papier)
    + blatt(54, 46, -47, .71) + blatt(95, 32, 30, .65)
    + blatt(93, 34, 79, .69) + blatt(21, 64, 117, .67)
    + blatt(15, 77, 143, .81) + blatt(67, 48, 62, .62)
}

function lampe() {
  const schnur = strich('M32 44Q171 186 328 40', 6)
    + strich('M31 43Q171 180 324 41', 1.7, papier)
    + strich('M42 54L50 40M48 60l9 -12M306 53l10 10M312 45l11 11', 9)
    + strich('M40 54L49 40M47 58l9 -12M305 53l11 10M312 45l10 11', 3, gelb)
    + strich('M66 74V86M171 114V133M293 69V79', 4)
    + spritzer([[66,74,5],[171,114,5],[293,69,5]])
  const strahlen = 'M34 249l17 10M20 281l34 -2M38 311l25 -13M314 246l-15 10M340 270l-35 5M323 307l-19 -10M133 132l-14 -14M218 135l10 -16'
  return zweig() + gruppe('translate(360 -7) scale(-1 .94)', zweig()) + schnur
    + strich(strahlen, 7) + strich(strahlen, 3, gelb)
    + lampion(61, 164, .57, 4, rot) + lampion(298, 156, .56, -4, papier)
    + lampion(178, 266, .97, -3, gelb)
}

function band() {
  const fleck = pfad('M2 142L49 115 18 97 70 106Q17 16 104 89L80 41Q120 97 129 59L138 10 151 66Q168 98 213 54L276 7 238 73Q221 91 257 87L333 48 294 101 356 88 313 141 357 135 329 175Q307 199 351 221L322 227 357 247 326 254Q302 263 351 310L296 289 325 360 281 322 297 379 235 337 228 393 192 345 143 370 116 335 10 345 39 292 7 306 34 251 8 241 29 221 1 199 25 183Z', rot)
    + spritzer([[46,48,8],[30,40,4],[97,22,4],[205,32,8],[219,17,3],[280,47,5],[321,22,7],[350,65,4],[341,332,5],[333,351,3],[267,379,6],[246,374,3],[20,271,6],[11,163,3]], rot)
    + pfad('M6 95L47 106 53 130 21 117Z M100 30L113 42 129 94Z M305 309L321 319 340 350Z M274 58L308 40 270 73Z')
    + spritzer([[32,73,4],[48,80,2],[68,149,8],[290,348,6],[281,336,3],[277,360,3],[330,287,8],[346,299,4],[316,76,3]])
  const mantel = pfad('M-144 0H144V94C144 144 81 184 0 184S-144 144 -144 94Z', gelb, 6)
    + pfad('M61 69Q120 50 141 -5L141 102Q130 156 56 174L93 150 66 155Z', rot)
    + pfad('M107 53L143 5V99Q132 132 104 150L121 122 104 133Z')
    + pfad('M-142 15L-117 32 -119 138 -142 103Z')
    + pfad('M-47 75L-7 79 -22 180 -30 180 -19 106 -34 173 -46 177Z', papier)
    + schnitte(71, 82, 1, 8, 4, 67)
    + schnitte(118, 45, 0, 4, 5, 58, gelb)
    + strich('M-7 174Q29 174 72 159 M37 166l20 -6 M14 100l-3 33', 2)
  const wicklung = oval(0, 0, 144, 90, gelb, 5)
    + reihe(12, i => oval(0, 0, 139 - i * 4, 87 - i * 2.45, frei, i % 4 === 1 ? 1.8 : .86, i % 3 === 1 ? russ : ocker))
    + pfad('M-135 -12Q-112 -74 -5 -85L-6 -62Q-90 -62 -135 -12Z M75 41L105 58 124 39 83 32Z', papier)
    + strich('M-128 -13Q-110 -59 -22 -74M-76 -49Q-58 -59 -37 -61M107 53l10 -11', 1.6)
    + oval(0, 0, 89, 55, papier, 4)
    + pfad('M-83 -7C-75 -69 73 -69 83 -7L75 18Q35 55 -18 50Q-78 41 -83 -7Z', ocker, 2)
    + pfad('M-82 -5Q-64 -48 14 -47Q-40 -41 -36 38Q-72 26 -82 -5Z')
    + schnitte(-63, -21, 0, 12, 4, 44, papier)
    + strich('M50 -32L54 13M62 -23L66 8M72 -14V4M43 -30l1 20', 2)
    + pfad('M-62 28Q0 -7 63 28Q4 77 -62 28Z', russ, 2)
    + pfad('M-48 34Q0 11 47 34Q2 63 -48 34Z', rot)
    + strich('M-32 31Q-10 23 0 26', 2.4, papier)
  const ende = pfad('M-33 88C-89 84 -106 58 -188 95L-182 106 -187 121 -181 129 -188 136 -181 144 -185 150 -177 161 -182 177C-118 147 -94 176 -37 181Z', gelb, 4)
    + pfad('M-177 166Q-138 147 -105 154L-52 168 -38 163 -37 179Q-123 161 -145 168L-181 175Z M-135 81L-107 78 -126 84 -135 133 -129 83Z', rot)
    + pfad('M-174 98Q-113 77 -68 93L-136 91Z M-94 95L-86 94 -97 152 -111 151Z', papier)
    + strich('M-167 104l30 -7M-164 109l9 -2M-77 152l23 5M-61 106l-8 29', 1.8)
    + schnitte(-177, 115, -12, 5, 4, 28)
  return fleck + gruppe('translate(167 155) rotate(-18)', mantel + wicklung + ende)
}
