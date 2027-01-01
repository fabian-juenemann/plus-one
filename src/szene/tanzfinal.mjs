const raumStartwerte = {__proto__:null,"barn":{"folge":849177863,"platz":1989,"wahl":111,"blick":6,"gesicht":127},"elise-indoor":{"folge":-606387195,"platz":3238,"wahl":108,"blick":10,"gesicht":131},"elise-yard":{"folge":616127154,"platz":2612,"wahl":108,"blick":8,"gesicht":125},"waterbridge":{"folge":-1589197253,"platz":2914,"wahl":97,"blick":9,"gesicht":146},"globe":{"folge":674538717,"platz":1986,"wahl":108,"blick":6,"gesicht":121},"trezor":{"folge":1051977046,"platz":1992,"wahl":114,"blick":6,"gesicht":134},"rombus":{"folge":309090172,"platz":1676,"wahl":111,"blick":5,"gesicht":129},"housegarden":{"folge":-1858863407,"platz":3861,"wahl":105,"blick":12,"gesicht":155},"kstreet":{"folge":1055010607,"platz":1995,"wahl":117,"blick":6,"gesicht":134},"kisskat":{"folge":786441743,"platz":1983,"wahl":105,"blick":6,"gesicht":125},"berghall":{"folge":2035040925,"platz":2605,"wahl":101,"blick":8,"gesicht":122},"sunrise":{"folge":-469644521,"platz":3540,"wahl":97,"blick":11,"gesicht":145}};
// Elise Indoor. Blender-Meter, Blick zum Pult entlang -Y. Der Boden bleibt fest.
// Die drei Bildanker sind auf das 1920er Original mit 1333 px Brennweite bezogen.
const vorn = (u, y) => [(u - .5) * 1920 * y / 1333, y]

// Grundfigur, x, Tiefe, Richtung in Ruhe, Freundesgruppe, Reihe.
// Die Einlassfolge füllt jede Ebene. Die Reihen folgen der sichtbaren Tiefe.
// Gruppe 4 steht an der Bar, 5 auf dem Gitter, 12 und 13 auf dem Podest.
// Gruppe 14 steht auf dem freien Streifen zwischen Holz- und Gittertreppe.
const plaetze = [
  // Bildposition und Tiefe der drei Bezugspersonen aus bild/filmleute.js.
  ['pink',     ...vorn(.235, 3.50),  0.24,  0, 1],
  ['zopf',     ...vorn(.590, 2.85),  0.04,  0, 1],
  ['grosser',  ...vorn(.735, 4.10), -0.27,  0, 1],
  // Die ersten zehn verteilen sich bereits auf Tanzboden, Bar und Gitter.
  ['glanz',    -2.32,  4.02,  0.32,  1, 1],
  ['gelb',     -2.65,  4.87,  1.10,  1, 2],
  ['locke',     2.50,  4.38, -0.64,  2, 1],
  ['kette',     0.05,  6.41,  0.84,  3, 4],
  ['tuerkis',   0.86,  6.90, -0.90,  3, 4],
  ['blaumann', -1.90, 10.91, -2.36,  4, 8],
  ['tinte',     4.97,  9.33, -0.47,  5, 8],
  ['flecht',   -3.87,  6.31,  1.26,  6, 4],
  ['muetze',   -2.85,  6.63, -0.44,  6, 4],
  ['gold',      2.32,  5.37, -1.30,  2, 2],
  ['platin',   -0.92,  8.52, -2.36,  7, 6],
  // Zuerst die beiden Seiten, dann die Lücken zwischen den Gruppen.
  ['locke',     5.79,  9.28, -1.47,  5, 8],
  ['gelb',      3.71,  5.97, -0.82, 12, 5],
  ['tinte',    -2.75, 10.93,  2.06,  4, 8],
  ['flecht',   -1.84,  5.25, -0.80,  1, 2],
  ['kette',    -1.94,  6.22, -2.75,  6, 4],
  ['gelb',      0.66,  5.14, -2.39,  8, 3],
  ['glanz',     3.77,  7.01,  0.21, 12, 5],
  ['locke',    -3.84,  7.36,  1.42,  6, 5],
  ['glanz',    -2.97,  7.78,  0.52,  6, 5],
  ['glanz',    -0.46,  7.26,  2.52,  3, 5],
  ['kette',    -2.23,  9.63, -2.31,  9, 7],
  ['tinte',     2.82,  8.98, -1.32, 14, 6],
  ['gelb',     -3.23,  9.78,  0.89,  9, 7],
  ['kette',    -1.10,  4.65,  0.91, 10, 2],
  ['blaumann', -0.22,  4.27, -1.01, 10, 2],
  ['glanz',     1.47,  5.54,  1.03,  2, 3],
  ['flecht',    4.59,  6.90, -1.93, 12, 5],
  ['blaumann', -3.56,  5.47,  2.17,  1, 2],
  ['kette',    -0.55, 10.90, -2.66,  4, 8],
  ['gelb',      0.32,  7.56,  0.71,  3, 5],
  ['blaumann',  0.82,  8.30,  0.39,  7, 6],
  ['blaumann',  4.12,  8.04, -0.47, 13, 6],
  ['kette',    -3.99,  8.34,  1.52, 11, 6],
  ['tinte',    -3.01,  8.84, -1.16, 11, 6],
  ['glanz',    -1.76,  8.89,  2.27,  7, 6],
  ['gelb',     -0.58,  9.84, -1.24,  7, 7],
  ['kette',     1.84,  8.85,  2.65, 14, 6],
  ['locke',    -2.23,  7.18,  0.53,  6, 5],
  ['blaumann', -0.79,  6.27,  1.69, 10, 4],
  ['gelb',      5.44, 10.36, -0.24,  5, 8],
  ['gelb',     -1.39,  7.63, -2.40, 11, 5],
  ['tinte',     2.89,  5.89, -1.73,  2, 3],
  ['tinte',     2.20,  3.47, -0.22,  2, 1],
  ['locke',    -0.16,  5.38, -0.24,  8, 3],
  ['blaumann', -4.01,  9.52,  0.69,  9, 7],
  // Die letzten Plätze bleiben hinter den drei Hauptpersonen.
  ['locke',    -1.42,  9.77, -2.49,  9, 7],
  ['kette',     5.00,  7.73, -1.49, 13, 6],
  ['tinte',     0.00,  8.45,  1.24,  7, 6],
  ['tinte',    -2.69,  5.82, -2.46,  6, 3],
  ['glanz',    -1.04,  5.45, -1.12, 10, 3],
  ['flecht',   -2.27,  8.20,  1.75, 11, 5],
  ['glanz',     0.99,  9.09,  1.37, 14, 6],
  ['locke',    -2.20, 12.30,  0.26,  4, 8],
  ['tinte',    -0.95, 12.33, -0.61,  4, 8],
  ['tinte',     0.72,  5.95, -1.39,  3, 3],
  ['kette',     1.78,  4.79,  0.65,  2, 2],
  ['blaumann',  1.42,  6.32, -1.23,  3, 4],
  ['locke',     1.28,  7.61, -1.23,  3, 5],
  ['flecht',    0.61,  4.33, -0.74,  8, 2],
  ['flecht',   -1.37,  6.81, -2.14,  6, 4]
]

const eins = x => Math.max(0, Math.min(1, x))
const anteil = (i, schritt) => ((i + 1) * schritt) % 1
const impuls = (t, dauer) => t > 0 && t < dauer ? Math.sin(Math.PI * t / dauer) ** 2 : 0
const kraft = { einlass: .1, ankommen: .3, groove: .6, klein: .4, break: .15, aufbau: .35,
  halt: .05, drop: 1, rollen: .85, uebergang: .55, gehen: .1, rast: .1, ausklang: .2, ende: .05 }
const ruhe = [.34, .30, .38, .33, .22, .22, .36, .31, .40, .35] // licht/vermittler.js


// Bildanteil, Abstand, Blickseite nach bild/filmleute.js. Die Figuren
// behalten diese Plätze über das ganze Set, auch bei reduzierter Fülle.
const besetzung = {
  'elise-yard': [['muetze',.17,3.45,1], ['grosser',.255,4.3,-1], ['pink',.57,3.45,1], ['zopf',.66,4.15,-1]],
  waterbridge: [['tuerkis',.285,3.8,1], ['gold',.463,3.4,-1], ['glanz',.67,2.75,1], ['locke',.845,4.1,-1]],
  globe: [['muetze',.25,4.4,1], ['gold',.422,4.5,-1], ['locke',.69,2.95,1], ['zopf',.85,4.2,-1]],
  // Feste Kamera. Die Achsen des Trezor-Gitters sind im Bild rund 117 px
  // voneinander entfernt. Die vier Gesichter stehen jeweils in einem Feld.
  trezor: [['locke',.373,3.45,1], ['pink',.439,4.2,1], ['glanz',.683,4.75,1], ['muetze',.8,3.45,-1]],
  // Der vordere Rand des Rombus liegt bei 3.20. ort() rückt Tinte beim Original um .30 zurück.
  rombus: [['glanz',.16,3.75,1], ['tinte',.38,3.2,-1], ['grosser',.585,4.2,1], ['platin',.68,3.2,-1]],
  housegarden: [['pink',.345,3.45,1], ['zopf',.43,4.25,-1], ['grosser',.725,4.1,1], ['muetze',.81,3.4,-1]],
  kstreet: [['kette',.352,2.8,1], ['muetze',.585,3.7,1], ['zopf',.675,4.45,-1], ['pink',.82,3.75,1]],
  kisskat: [],
  berghall: [['platin',.215,3.8,1], ['tinte',.487,4.7,-1], ['pink',.785,4.5,1], ['zopf',.875,5.1,-1]],
  sunrise: [['locke',.33,4.35,1], ['kette',.462,3.65,-1], ['gold',.67,4.1,1], ['glanz',.79,4,-1]]
}

// Originale Wiesenplätze aus bild/wiese.js. Die letzten Plätze ohne Rolle
// besetzen Nachbarn aus dem 3D-Bestand. Diese lösen keine Storyantwort aus.
const wiese = [
  ['locke',.167,3.32,1], ['glanz',.432,2.97,1], ['pink',.554,4.64,1], ['blaumann',.853,3.66,-1],
  ['grosser',.257,4.8], ['flecht',.342,3.89], ['muetze',.749,4.37], ['kette',.662,5.38]
]
const zweiterAbend = [
  wiese[0], ['glanz',.432,3.36,1], ['pink',.696,4.18,1], wiese[3], ['gold',.536,3.86,-1],
  wiese[4], wiese[5], ['muetze',.770,4.94], ['kette',.621,5.38]
]
const garten = [
  ['locke',.207,3.43,1], ['grosser',.249,5.12,1], ['glanz',.418,3.52,1], ['pink',.559,3.4,1],
  ['muetze',.298,4.19,1], ['blaumann',.793,3.57,-1], ['gold',.673,4.18,-1], ['zopf',.752,5.07,1],
  ['kette',.355,5.43], ['tinte',.605,5.36], ['gelb',.490,4.75], ['flecht',.455,5.69],
  ['tuerkis',.684,5.88], ['tinte',.326,6.60], ['gelb',.398,6.53], ['kette',.514,6.66],
  ['flecht',.273,5.87], ['gelb',.643,6.83]
]
function rollen(id, opt) {
  if (id === 'barn') return opt.eigeneBoxen ? garten : opt.zweiterBarn ? zweiterAbend : wiese
  const plan = besetzung[id]
  if (id === 'sunrise' && opt.fensterplatz) return [['pink',.33,4.35,1], ['locke',.462,3.65,-1], ...plan.slice(2)]
  if (opt.vera === 'vorTreppe' && (id === 'rombus' || id === 'berghall')) return plan.filter(p => p[0] !== 'platin')
  return plan
}

// Grenzen aus raeume/<id>/raum.json und den Standardmaßen aus bild/tanz.js.
// Links, rechts, vorn, hinten, Boden, Rasterabstand, seitliche Neigung der Reihen.
const raeume = {
  barn:        [-1.95, 1.95, 2.60, 11,   0,   .62, -.08],
  'elise-yard':    [-4.90, 4.90, 2.80, 24,   0,  .91, -.22],
  waterbridge:     [-2.45, 2.45, 2.60, 12.4,.25,  .79,  .10],
  globe:        [-2.60, 3.80, 2.75, 9.9, .17,  .77, -.11],
  trezor:        [-2.20, 5.60, 2.40, 12.4,.35,  .89,  .15],
  rombus:         [-4.90, 4.90, 3.20, 27,   0,  .94,  .18],
  housegarden:  [-2.00, 2.00, 2.60, 7,    0,   .524, .02],
  kstreet:        [-1.95, 1.95, 2.60, 11,   0,   .68,  .05],
  kisskat:        [-9.00, 3.60, 2.20, 11.4, 0,   .88, -.16],
  berghall:      [-5.20, 5.20, 3.20, 19.6, 0,  .92, -.16],
  sunrise:   [-3.40, 4.20, 3.30, 10,  .25,  .63, -.13]
}
const sperren = {
  sunrise: [[-3.84,2.46,0.95],[-3.63,3.03,0.95],[-3.43,3.59,0.95],[-3.22,4.15,0.95],[-3.02,4.72,0.95],[-2.81,5.28,0.95],[-2.61,5.84,0.95],[-2.4,6.41,0.95],[-2.2,6.97,0.95],[-1.99,7.54,0.95],[-1.79,8.1,0.95],[-1.58,8.66,0.95],[-1.38,9.23,0.95],[-1.17,9.79,0.95],[-0.97,10.36,0.95],[-0.76,10.92,0.95],[-3.87,7.79,1.1],[-3.59,8.54,1.1],[-3.32,9.3,1.1],[-3.05,10.05,1.1],[-2.77,10.8,1.1],[1.51,11.16,1.3],[2.26,10.88,1.3],[3.01,10.61,1.3],[3.76,10.34,1.3],[4.51,10.06,1.3],[5.27,9.79,1.3],[3.71,1.28,0.3],[5.32,5.7,0.3],[2.78,0.48,0.45],[3.14,1.46,0.45],[5.28,7.34,0.45]],
  kisskat: [[-3.9,7.4,1.05],[4.3,6.9,0.4]],
  trezor: [[4.25,7,0.45],[-1.12,4.75,0.4],[1.72,5.55,0.4]]
}

const dist2 = (p, x, y) => (p.x - x) ** 2 + (p.y - y) ** 2
const bildort = p => p.x / p.y * 1333
function festePlaetze(id, opt) {
  const fix = rollen(id, opt).map(([name, u, y, blick]) => ({
    id: name, x: vorn(u, y)[0], y, blick, rolle: !!blick
  }))
  if (id === 'kisskat') {
    // Äußerer rechter Platz bogen16a gehört bei der Begegnung Vera.
    const vera = opt.vera === 'kisskat'
    fix.push({ id: vera ? 'platin' : 'tinte', x: 1.30, y: 3.30, blick: -1, rolle: vera },
      { id: 'kette', x: .20, y: 3.25, neben: 'bogen21a' }, { id: 'glanz', x: -1.42, y: 3.1 },
      { id: 'flecht', x: .6, y: 3.9, neben: 'bogen17a' }, { id: 'muetze', x: -1.25, y: 4.7 },
      { id: 'gelb', x: 1.7, y: 4.65, neben: 'bogen8a' }, { id: 'zopf', x: -.5, y: 4.65 }, { id: 'grosser', x: -1.9, y: 5 })
  }
  // Hohe Böden. Je eine sichtbare Schulter neben der Lampe und
  // rechts neben den Ankern lässt die Mitte frei, auch bei halber Fülle.
  const rand = {
    waterbridge: [['tinte',305,3.04], ['kette',1810,3.25]],
    globe: [['kette',305,3.35], ['glanz',1810,3.35]],
    trezor: [['zopf',278,3.28]]
  }
  for (const [name,u,y] of rand[id] ?? []) fix.push({id:name,x:(u-960)*y/1333,y})
  return fix
}

function planung(id, fix, abstand) {
  const [links, rechts, vorn, hinten, , , winkel] = raeume[id]
  const eng = id === 'housegarden', gasse = id === 'barn' || id === 'kstreet'
  const lang = hinten > 14
  const anfang = id === 'barn' ? (fix.length === 18 ? 6.96 : 5.61) : vorn + .07
  const saat = (raumStartwerte[id]?.platz ?? id.charCodeAt(1) + id.length * 313)
  const wackeln = eng ? .024 : lang ? .31 : .108
  const moebel = sperren[id] ?? []
  const aus = []
  const minimum = abstand * (eng ? .887 : .9)
  const winkelrand = gasse ? .62 : .665
  for (let k = 0; k < 64; k++) {
    const tiefe = anfang + k * abstand * .878
    if (tiefe > hinten + 1.4) break
    for (let j = 0; j < (rechts - links) / abstand + 2; j++) {
      const nr = saat + k * 53 + j * 7
      const x = links + .035 + (j + (k % 2) * .5 + wackeln * (anteil(nr, .723681) - .5)) * abstand
      const y = tiefe + x * winkel + wackeln * abstand * (anteil(nr, .164133) - .5)
      if (x < links || x > rechts || y < vorn || y > hinten || Math.abs(x) > y * winkelrand) continue
      // Die schwarze Pultlampe überdeckt die linke Vorderkante des Bildes.
      const u = 960 + 1333*x/y
      if (!eng && y < 5.35 && u > 52 && u < 265) continue
      if (id === 'kisskat' && (y < 3 || u > 1630)) continue
      if (moebel.some(([a,b,r]) => (x-a)**2 + (y-b)**2 < (r+.3)**2)) continue
      if (id === 'kisskat' && ((x > 2.26 && y > 8.86) || x > 1.39 && y < 3.84 || x < -6.5 && y > 9.55)) continue
      // Gesicht und Arme der Rollen bekommen in der ersten Reihe einen freien Sichtkegel.
      if (fix.some(p => dist2(p,x,y) < minimum ** 2 ||
        p.rolle && y < p.y && Math.abs(bildort(p) - x / y * 1333) < (eng && p.id === 'pink' ? 200 : 126))) continue
      const mitte = (y - vorn) / (hinten - vorn)
      const ab = anteil(nr, .32169) + (lang ? .68 : .17) * mitte
      aus.push({ x, y, ab, feld: 2 * (k % 2) + j % 2, gruppe: 20 + Math.floor(k / 2) * 16 + Math.floor(j / 3) })
    }
  }
  aus.sort((a,b) => a.ab - b.ab)
  const liste = [...fix]
  for (const p of aus) {
    if (liste.some(q => dist2(q,p.x,p.y) < minimum ** 2)) continue
    liste.push(p)
    if (liste.length === 64) break
  }
  return liste
}
// Lesbare Gesichter vor der Tafel bekommen zuerst Geometrie. Danach gilt
// die sichtbare Entfernung. In den kleinen Räumen wechseln die Stufen enger.
function besetze(id, opt) {
  const fix = festePlaetze(id, opt)
  const [, , , , boden, schritt] = raeume[id]
  const plaetze = planung(id, fix, schritt)
  if (plaetze.length !== 64) throw Error('Fehlende Plätze in ' + id)
  const hang = id === 'kstreet' || id === 'barn'
  const eng = id === 'housegarden'
  const nah = [...plaetze].sort((a,b) => a.y - b.y)
  const beginn = fix.length
  // Die ersten Anker behalten ihren Index. Dahinter werden nah, Mitte
  // und hinten abwechselnd besetzt, auch bei kleinerer Vorschau.
  const rest = nah.filter(p => !p.id)
  const folge = [...fix]
  let a = 0, b = rest.length - 1
  while (a <= b) folge.push(folge.length % 3 ? rest[a++] : rest[b--])
  const stammgaeste = ['blaumann','flecht','gelb','glanz','grosser','kette','locke','tinte','tuerkis','gold','muetze','zopf']
  ;(function imRaum200(id, opt, folge) {
 const rolle=opt.crewPlatz
 if(!rolle)return
 let p,blick
 if(rolle==='fenster'&&id==='waterbridge'){
   p=folge[3]
   if(p?.id!=='locke'||!p.rolle||p.y!==4.1||p.x<=0)return
   p.id='pink'
   // Links bleibt der Gast mit dem gemusterten Hemd erkennbar, rechts sucht
   // Mina den Blick vom Pult. Keiner der 64 Bodenplätze wird versetzt.
   const gast=folge[4]
   if(gast?.id==='tinte'&&gast.x<0&&!gast.neben&&!gast.rolle){
     gast.id='locke';gast.rolle=true;gast.blick=1
   }
   return
 }
 if(rolle==='mina'){
   if(id==='globe'){p=folge[7];blick=-1}
   if(id==='rombus'){
     // Abhängig vom bereits gesehenen Treffen mit Vera ist der erste freie
     // Platz unterschiedlich. Beide Wege behalten die Bezugspersonen links.
     p=folge[4];blick=-1
   }
   if(id==='kisskat'){p=folge[6];blick=1}
 }else if(rolle==='karo'){
   if(id==='elise-yard'){p=folge[5];blick=1}
   if(id==='kstreet'){p=folge[7];blick=-1}
 }
 if(!p||p.neben||p.rolle||p.y>4.8)return
 const figur=rolle==='mina'?'pink':'glanz'
 if(folge.some(q=>q.id===figur&&q.rolle))return
 p.id=figur
 p.rolle=true
 p.blick=blick
})(id,opt,folge)
  const fest = new Set(folge.filter(p => p.rolle).map(p => p.id))
  const wieder = stammgaeste.filter(n => !fest.has(n) && !['tuerkis','gold','muetze','grosser'].includes(n))
  const gartenGaeste = ['flecht','kette','tinte','gelb']
  const nutzung = new Map()
  // Keine Doppelgänger der Bezugspersonen. Bei weiteren Modellen zählt
  // der Abstand im Bild ebenso wie der Abstand auf dem Boden.
  for (const [i,p] of folge.entries()) {
    const platz = bildort(p)
    const rand = Math.abs(platz) >= 461
    const nr = nah.indexOf(p)
    const reihe = p.rolle ? (p.y <= 4.65 ? 1 : 2) :
      nr < 6 ? 1 : nr < 13 ? 2 : nr < 21 ? 3 : nr < 30 ? 4 : nr < 40 ? 5 : nr < 50 ? 6 : nr < 58 ? 7 : 8
    const stufe = Math.min(7, reihe - 1 + Number(rand || reihe >= 3))
    if (!p.id && id === 'barn') p.id = gartenGaeste[p.feld]
    if (!p.id) {
      let bester = -Infinity
      for (const name of stammgaeste) {
        // Die hohe Silhouette und der weiße Schnurrbart sind unverwechselbar.
        // Der ältere Gast bleibt außerhalb der Scheune im Hintergrund.
        const da = nutzung.get(name)
        if (name === 'blaumann' && reihe < 4) continue
        // Der weite Schwung der Brillentänzerin verdeckt in der ersten
        // Reihe Minas Gesicht. Auf dem engen Boden bleibt sie dahinter.
        if (eng && name === 'tuerkis' && p.y < 4.3) continue
        if (name === 'gelb' && p.y < 3.8) continue
        if (fest.has(name) || da && !wieder.includes(name)) continue
        let guete = da ? 4 - .13 * da.length : 6 + anteil((raumStartwerte[id]?.wahl ?? id.charCodeAt(1))+i+name.charCodeAt(1),.26673)
        if (da) {
          if (da.some(q => q.stufe === stufe)) guete += .46
          for (const q of da) {
            const breite = Math.abs(q.platz - platz)
            const d = dist2(q,p.x,p.y)
            guete -= 2 / (.22 + d) + 1.4 / (.15 + breite / 130)
            if (breite < 95 && Math.abs(q.y-p.y) < 2) guete -= 5
            if (d < .81) guete -= 1000
            guete -= 70 * Math.max(0, 1.68 - d)
          }
        }
        if (guete > bester) { bester = guete; p.id = name }
      }
    }
    if (!nutzung.has(p.id)) nutzung.set(p.id, [])
    nutzung.get(p.id).push({x:p.x,y:p.y,platz,stufe})
    const t = anteil(i + (raumStartwerte[id]?.blick ?? id.length), .75487767)
    const nachbar = (Math.floor(p.x / schritt) % 2 ? 1 : -1)
    const pult = Math.atan2(-p.x,p.y)
    const mehrfach = nutzung.get(p.id).length > 1
    // Nachbarn mit ähnlichen Gesichtern drehen sich in kleinen Gruppen
    // zur Seite oder nach hinten. In den ersten Reihen bleibt das Pult im Blick.
    const nachbarblick = (mehrfach || p.id === 'blaumann') && !p.rolle && !p.neben && reihe >= 2 && i >= beginn
    const dreh = nachbarblick && (reihe <= 4 || t > .47 || p.id === 'blaumann')
      ? pult + nachbar * (p.id === 'blaumann' ? 2.18 + .9 * t :
        reihe >= 4 && t > .77 ? 1.9 + t : 1.18 + .48 * t)
      : p.rolle ? .41 * pult + .19 * p.blick :
      pult * .6 + nachbar * (t > .76 && reihe > 3 ? 1.4 + t : .12 + .95 * t)
    const gruppe = p.gruppe ?? 20 + Math.floor(i / 2)
    const g = gast([p.id,p.x,p.y,dreh,gruppe,reihe],i,false)
    const q = g.person
    q.rand = rand
    q.figur = p.rolle ? p.id : null
    if (p.neben) q.rolle = p.neben
    q.z = hang ? -.035 * p.y : boden
    g.nah = p.rolle === true
    if (g.nah) {
      q.tempo = 1
      q.phase = p.id === 'pink' ? 0 : anteil(i, .718) * 4
      q.ton = [1,1,1]
      q.grosse = 1
      g.blick = .95
      g.max = 1
      g.antwort = i * .42
    }
    // Höhere Böden und die niedrige Decke des KissKat begrenzen den
    // Platz für erhobene Arme. Bei Glanz und Kette reichen die Hände auf
    // dem Viertelmeter-Podest besonders nah an die Unterkante der Tafel.
    const tafel = Math.abs(platz) < 685
    if (tafel && boden > 0) {
      q.grosse = Math.min(q.grosse, 1 - .30 * boden)
      if (boden === .25 && p.rolle && p.y < 4 && (p.id === 'glanz' || p.id === 'kette')) q.grosse = .91
      // Höchste Armspitze der drei großen Modelle laut Filmclips 2,165 m.
      if (['grosser','tinte','kette'].includes(p.id))
        q.grosse = Math.min(q.grosse, (2.05 - boden + 49 * p.y / 1333) / 2.165)
      g.max *= .56
    }
    if (eng || id === 'sunrise' || id === 'barn' && i >= beginn) {
      if (!p.rolle) q.grosse *= eng ? .92 : .96
      g.max *= p.rolle ? .93 : .61
    }
    if (id === 'kisskat') g.max *= .75
    if (nachbarblick && Math.abs(g.dreh - pult) > 1.1) g.blick = .17
    // Das Querprofil des Stegs im Globe und das Pult am Fenster
    // reichen höher als die Decks. Kopf und Kinn brauchen Platz.
    if (id === 'globe' && q.figur === 'locke') q.grosse = 1
    if (id === 'sunrise' && q.figur === 'pink') q.grosse = .99
    if (q.figur==='pink'&&((id==='waterbridge'&&opt.crewPlatz==='fenster')||(id==='globe'&&opt.crewPlatz==='mina'))) q.grosse = .99
    if (id === 'kstreet' && p.id === 'pink') q.grosse = 1.05
    if (eng && !p.rolle && p.y < 3.6) q.grosse = Math.max(.99,q.grosse)
    p.gast = g
  }
  if(id==='rombus')vorne417(folge)
  return folge.map(p => p.gast)
}

function gast([id, x, y, dreh, gruppe, reihe], i, elise = true) {
  const oben = gruppe === 5, bar = gruppe === 4, nah = elise && i < 3
  const podest = gruppe === 12 || gruppe === 13
  const bild = 960 + x / y * 1333
  const freieSicht = elise && bild > 614 && bild < 902
  const t = anteil(i, .61803399), r = anteil(i, .75487767), w = anteil(i, .41421356)
  const farbe = .91 + .14 * r, warm = .095 * (2 * t - 1)
  const ton = nah ? [1, 1, 1] : [farbe + warm, farbe + .06 * (w - .5), farbe - warm]
  const person = {
    id, x, y, z: oben ? 2.35 : podest ? .95 : 0, dreh,
    reihe, rand: !nah && Math.abs(bild - 960) >= 461,
    grosse: nah ? 1 : freieSicht || oben || bar || podest ? .905 + .049 * w : .947 + .092 * w,
    tempo: nah ? 1 : oben || bar ? .86 + .11 * r : .974 + .052 * r,
    phase: nah ? [0, .13, 3.92][i] : (i * 3 + gruppe) % 8 + .29 * t,
    drop: 0, ton, alpha: 1, visible: true, oben, figur: nah ? id : null
  }
  return {
    person, gruppe, dreh, nah, r, w, t, pult: Math.atan2(-x, y),
    // Die Bar bleibt sichtbar. Am Podest bleibt Platz zum Geländer.
    max: oben ? .08 : bar ? .045 : freieSicht ? .12 : podest ? .37 : nah ? 1 :
      (.58 + .42 * t) * (reihe >= 6 ? .53 : reihe === 5 ? .78 : 1),
    antwort: nah ? [0, 1, 2.5][i] : .11 + .07 * (y - 2.6) + 2.32 * w ** 3,
    // Wer zum Nachbarn oder zur Bar schaut, dreht sich nur leicht zum Pult.
    blick: nah ? .95 : bar ? .065 : Math.abs(dreh) > 1.65 ? .13 : .31 + .59 * r
  }
}

export function tanzflaeche(anzahl = 64, raum = 'elise-indoor', optionen = {}) {
  const id = typeof raum === 'string' ? raum : raum.id ?? raum.name ?? raum.raum?.name
  const n = Number.isFinite(anzahl) ? Math.min(plaetze.length, Math.max(10, Math.trunc(anzahl))) : 64
  const gaeste = id === 'elise-indoor' ? plaetze.slice(0, n).map((p,i) => gast(p,i)) : besetze(id,optionen).slice(0,n)
  const personen = gaeste.map(g => g.person)
  const fader = ruhe.slice()
  let zuletzt = -Infinity, einsAb = 0, imDrop = false, taste = -Infinity, seite = 0
  let licht = .5
  const wiesenabend = id === 'barn'
  const anker = wiesenabend ? rollen(id,optionen).length : 0
  let dichte
  // Die Wiese erreicht im Spiel höchstens .62. Der kleine Freundeskreis
  // bleibt dort für die einzelnen Abende erhalten. Bei voller Fülle in
  // der Raumansicht sind alle 64 Plätze zu sehen.
  function einlass(wert) {
    const f = eins(wert)
    if (f === dichte) return
    dichte = f
    const belegt = wiesenabend ? anker + (64-anker) * eins((f - .62) / .38) : 64 * f
    for (let i=0; i<personen.length; i++) {
      const p = personen[i]
      const fest = wiesenabend ? i < anker : p.reihe <= 2 || p.figur || p.rolle
      p.alpha = fest ? 1 : eins(belegt - i)
      p.visible = p.alpha > 0
    }
  }

  function update(z, zeit, dt, hell) {
    if (z.moment !== 'gehen') einlass(z.fuelle ?? 1)
    if (!(dt > 0)) return
    const schritt = Math.min(dt, .12)
    const s = Number.isFinite(z.schlag) ? z.schlag : zeit * 2
    const moment = z.moment ?? 'groove'
    const drop = moment === 'drop' || moment === 'rollen' && z.zweiter === true
    if (s < zuletzt) { taste = -Infinity; imDrop = false }
    if (drop && !imDrop) einsAb = Number.isFinite(z.leuteSeit) ? z.leuteSeit : s
    const antw2205 = z.pult2205 && zeit2205(z.pult2205,z,id,s,zuletzt,einsAb)
    zuletzt = s
    imDrop = drop
    const p253=z.tanz260
    const wartet253=drop&&p253?.nachsatz252===true&&p253.raum===id&&p253.schlag===einsAb&&p253.haupt===8
    const seit = s - einsAb - (wartet253?8:0)
    const warten253=wartet253&&seit<0?(.10+.11*eins(1+seit/2)+.18*impuls(seit+8,1.3)):0
    const halt = moment === 'halt'
    const energie = eins(z.energie ?? kraft[moment] ?? .5)
    const vor = halt && Number.isFinite(z.bisDrop) ? eins(1 - z.bisDrop / .75) : 0
    const koennen = eins(((z.stufe ?? 1) - 1) / 3)
    const aufbau = moment === 'aufbau' ? eins(z.fortschritt ?? 0) : 0
    // Ein ansteigender Fingerfader löst einen Blick in Richtung der Hand aus.
    // Halten und der langsame Rücklauf lösen ihn kein zweites Mal aus.
    let anstieg = .055
    for (let j = 0; j < fader.length; j++) {
      const wert = z.fader?.[j] ?? ruhe[j], sprung = wert - fader[j]
      fader[j] = wert
      if (sprung > anstieg && wert > ruhe[j] + .07 && !z.vier) {
        anstieg = sprung
        taste = s
        seite = (j - 4.5) / 4.5
      }
    }
    licht += (eins(Number.isFinite(hell) ? hell : .5) - licht) * (1 - Math.exp(-schritt * 2))
    for (let i = 0; i < gaeste.length; i++) {
      const g = gaeste[i], p = g.person
      const { r, t, w, gruppe } = g
      const tanz = s - g.antwort
      const akzent = impuls(tanz - taste + .82 * g.antwort, 1.3 + .8 * r)
      const zusammen = Math.sin(.33 * zeit + gruppe * 2.41 - .38 * r)
      const laune = eins(.44 + .34 * zusammen + .26 * Math.sin(.57 * zeit + i * 1.71))
      // Auf die Eins antworten erst Mina, dann Zopf und Großer. Andere
      // übernehmen nur einen Teil des Drops und lassen ihn versetzt los.
      let ziel = .026 + energie * (.06 + .13 * laune) + aufbau * .18 * t
      if (drop) {
        const d = seit - g.antwort
        const rein = eins(d * 3 + .12), nach = eins((d - 6 - 6 * r) / 5)
        ziel = warten253?warten253*(.68+.32*laune):.045 + rein * (.87 + .13 * laune) * (1 - nach * (.71 - .43 * t))
      } else if (halt) ziel = vor * .24 * (1 - w)
      else if (moment === 'rollen') ziel += laune * (.3 + .32 * koennen)
      else if (moment === 'groove') ziel += koennen * laune * .29
      if (!halt && !drop) ziel += akzent * g.blick * .28
      if (z.getragen || moment === 'ende') ziel = 0
      ziel = eins(ziel) * g.max
      const tau = ziel > p.drop ? .10 + .085 * r : halt ? .12 : .31 + .21 * w
      p.drop += (ziel - p.drop) * (1 - Math.exp(-schritt / tau))
      if (antw2205) gast2205(antw2205,g,ziel,schritt,tau)

      // Freunde hören einander zu. Bei einem Akzent wenden sie sich kurz
      // nach vorn. Die Drehung bleibt auch im Takt an den Füßen verankert.
      const blick = g.blick * eins(.12 + .16 * licht + .47 * akzent + .64 * p.drop + .39 * vor)
      const hand = seite * akzent * (g.nah ? .17 : .06)
      const schwung = (.026 + .052 * energie) * Math.sin(Math.PI * .5 * tanz + p.phase)
      const paar = (g.nah ? .065 : .125) * zusammen * Math.sign(g.dreh)
      const dreh = g.dreh + (g.pult + hand - g.dreh) * blick + paar * (1 - blick) +
        schwung + (.028 + .049 * w) * Math.sin(zeit * (.65 + t) + i * 2.5)
      p.dreh += (dreh - p.dreh) * (1 - Math.exp(-schritt / (.18 + .19 * w)))
    }
  }
  return { personen, update }
}

function vorne417(folge){
 const alle=folge.map(p=>p.gast),platin=alle.some(g=>g.person.figur==='platin')
 const plaetze=[[.838474,5.084015,-.08,5.6],[2.164165,4.628415,2.95,4.80]]
 if(!platin)plaetze.push([2.080,6.088,1.63,5.48])
 for(const [altX,altY,x,y]of plaetze){
  const g=alle.find(g=>Math.hypot(g.person.x-altX,g.person.y-altY)<.002)
  if(!g||g.nah)continue
  const p=g.person
  if(p.figur||p.rolle||p.oben||p.z!==0)continue
  if(alle.some(({person:q})=>p!==q&&(Math.hypot(x-q.x,y-q.y)<(q.id===p.id?2.10:1.35)||
       q.id===p.id&&Math.hypot(1333*(x/y-q.x/q.y),640*(1/y-1/q.y))<33)))continue
  const zumPult=Math.atan2(-x,y),winkel=zumPult-g.pult
  g.pult=zumPult;g.dreh+=winkel;p.dreh+=winkel
  Object.assign(p,{x,y,rand:Math.abs(1333*x/y)>=461,vorne417:true})
 }
}

function zeit2205(q,z,id,s,letzte,ab){
 if(!q||q.erfasst)return null
 q.erfasst=true
 q.schlag=s
 q.letzte=letzte
 q.seit=ab
 q.fall='unveraendert'
 if(id!=='trezor'||z.moment!=='drop'||z.sanft!==true||z.ruht||z.getragen||z.vier||z.tanz260||
    !Number.isFinite(s)||!(s>=273.96&&s<280)||ab!==272||!(letzte>0&&letzte<272.98)||
    !Number.isFinite(q.rafDavor)||!Number.isFinite(q.beat)||Math.abs(q.beat-s)>.06||
    q.erstes!==(letzte<272))return null
 q.fall=q.erstes?'spaeterErstauftrag':'nachDecke'
 return q
}
function gast2205(q,g,ziel,schritt,tau){
 const p=g.person
 if(q.werte.length>=8||p.figur||p.rolle||p.rolle3d||p.oben||p.visible===false||p.alpha<.995||
    !(p.reihe<=3&&p.y>0&&p.y<6.2&&Math.abs(p.x)<.54*p.y)||
    !(ziel>p.drop&&tau>0&&schritt>0))return
 // Erst hinter der vorhandenen Einlaufkurve (d*3+.12 >= 1).
 // Nur der noch nicht berücksichtigte Teil seit dem eigenen Einsatz zählt.
 const frei=(q.schlag-Math.max(q.letzte,272+g.antwort+.30))*60/136-schritt
 if(!(frei>0))return
 const zeit=Math.min(.08,frei),vor=p.drop
 const zu=Math.min(.12,(ziel-vor)*(1-Math.exp(-zeit/tau)))
 if(!(zu>0))return
 if(q.an){p.drop=Math.min(ziel,vor+zu);q.bewegt++}
 q.werte.push({nr:p.nummer,reihe:p.reihe,x:p.x,y:p.y,antwort:g.antwort,maximum:g.max,
  ziel,zeit,vor,nach:p.drop,menge:zu})
}
