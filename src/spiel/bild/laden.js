import {geometriedaten,lichtAuspacken} from "../../szene/lichtpass198.mjs"
/** Holt die Daten eines Raums und macht daraus Texturen. Hochgeladen wird stückweise, damit beim Raumwechsel nichts ruckelt. */
import { raumabruf } from './raumabruf.js'
import { measurePlate, PLATE_MAP } from "../../salt/engine/relight-plate.js"
import { CompressedArrayTexture, CompressedTexture, DataArrayTexture, DataTexture, HalfFloatType, ImageBitmapLoader, LinearFilter, NearestFilter, RGBAFormat, RGBA_BPTC_Format, RGB_BPTC_UNSIGNED_Format, RGBFormat, RGFormat, SRGBColorSpace, NoColorSpace, Texture, UnsignedByteType, UnsignedInt5999Type, Vector3 } from 'three'

/** Blender (x rechts, y Tiefe, z oben) nach three.js (x rechts, y oben, -z Tiefe). */
export const achse = ([x, y, z]) => new Vector3(x, z, -y)

function feld(daten, b, h, format) {
  const je = Math.ceil(b / 4) * Math.ceil(h / 4) * 16, n = Math.round(daten.length / je)
  const t = new CompressedArrayTexture([{ data: daten, width: b, height: h }], b, h, n, format)
  t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; t.colorSpace = NoColorSpace; t.needsUpdate = true; t.schichten = n; t.jeSchicht = je; return t
}
function flach(daten, b, h, raum = NoColorSpace) {
  const t = new CompressedTexture([{ data: daten, width: b, height: h }], b, h, RGBA_BPTC_Format, UnsignedByteType)
  t.minFilter = t.magFilter = LinearFilter; t.colorSpace = raum; t.needsUpdate = true; return t
}
function roh(daten, b, h) {
  const t = new DataTexture(daten, b, h, RGFormat, UnsignedByteType); t.minFilter = t.magFilter = NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t
}

/** Rundumsicht der Spiegelkugel: je Lichtgruppe ein kleines Feld, als halbe Kommazahlen (rgba16f) oder mit gemeinsamem Exponenten (rgb9e5). */
function rundumsicht(d, R) {
  const klein = R.datei.endsWith('.rgb9e5'), t = new DataTexture(klein ? new Uint32Array(d.buffer) : new Uint16Array(d.buffer), R.breite * R.spalten, d.length / (klein ? 4 : 8) / (R.breite * R.spalten), klein ? RGBFormat : RGBAFormat, klein ? UnsignedInt5999Type : HalfFloatType)
  t.minFilter = t.magFilter = NearestFilter; t.colorSpace = NoColorSpace; t.needsUpdate = true; return t
}

/**
 * Die Räume legen Normalen verschieden ab: z vom Pult weg (Blickachsen von Cycles) oder zum Pult hin (Weltachsen). Die Tafel schaut immer zum Pult,
 * an ihr sieht man, welche Art es ist. "normalen": "view" oder "world" in raum.json geht vor.
 */
function normalenraum(n, b, h, raum) {
  if (raum.normalen) return raum.normalen
  const T = raum.tafel; if (!T) return 'view'
  const e = T.ecken ?? [[T.x, T.y], [T.x + T.breite, T.y + T.hoehe]], mitte = k => (Math.min(...e.map(q => q[k])) + Math.max(...e.map(q => q[k]))) / 2, o = 2 * (Math.round(mitte(1)) * b + Math.round(mitte(0)))
  return 1 - Math.abs(n[o] / 127.5 - 1) - Math.abs(n[o + 1] / 127.5 - 1) > 0 ? 'world' : 'view'
}
function stapel(daten, b, h, n) {
  const t = new DataArrayTexture(daten, b, h, n); t.minFilter = t.magFilter = LinearFilter; t.colorSpace = NoColorSpace; t.needsUpdate = true; t.schichten = n; t.jeSchicht = b * h * 4; return t
}

/**
 * Lichtsonden: liegt ein Punkt zufällig genau in einem schmalen Sonnenstreifen, würden alle Menschen bis zu den Nachbarpunkten zu hell.
 * Werte über 1, die mehr als doppelt so hell sind wie jeder Nachbar, werden mitsamt ihrer Farbe zurückgenommen. Schilder in der Nähe bleiben.
 */
export function begrenze(S) {
  const nx = S.x.length, ny = S.y.length, nr = S.richtungen.length
  for (const G of Object.values(S.gruppen)) {
    const hell = Float64Array.from({ length: nx * ny * nr }, (_, i) => Math.max(G[3 * i], G[3 * i + 1], G[3 * i + 2]))
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (let r = 0; r < nr; r++) {
      const i = (y * nx + x) * nr + r; if (hell[i] <= 1) continue; let um = 0
      for (let b = Math.max(0, y - 1); b <= Math.min(ny - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(nx - 1, x + 1); a++) if (a !== x || b !== y) um = Math.max(um, hell[(b * nx + a) * nr + r])
      const f = Math.max(1, 2 * um) / hell[i]; if (f < 1) for (let c = 0; c < 3; c++) G[3 * i + c] *= f
    }
  }
  return S
}

/** Liest raum.json und alle Dateien dazu. Ergebnis ist fertig für RelightPlate und HazeField, noch nichts liegt auf der Grafik. */
export async function ladeRaum(ordner, traum1459) {
  return raumabruf(async (json, roh, signal, pult494) => {const bytes=async p=>lichtAuspacken(await roh(p));const [n,g3]=await Promise.all([raumdaten(ordner,json,bytes,signal,pult494),geometriedaten(ordner,roh,signal)]);n.g3=g3;return n},fetch,traum1459,!!traum1459)
}
async function raumdaten(ordner, json, bytes, signal, pult494) {
  const raum = await json(ordner + '/raum.json'), s = typeof raum.schichten === 'string' ? await json(`${ordner}/${raum.schichten}`) : raum.schichten
  const neb = raum.nebel ? await json(`${ordner}/${raum.nebel}`) : null, { breite: b, hoehe: h } = s, grau = s.grau?.length > 0
  if (typeof raum.decke === 'string' && raum.decke.endsWith('.json')) raum.decke = await json(`${ordner}/${raum.decke}`)
  if (typeof raum.sonden === 'string') raum.sonden = begrenze(await json(`${ordner}/${raum.sonden}`))
  const pultOrdner=ordner.replace(/[^/]+$/, 'gemeinsam/pult'), kp = raum.pult?.kappen, fo = raum.feuer ? ordner.replace(/[^/]+$/, 'gemeinsam/feuer') : null, [folge, flD, fuD] = fo ? await Promise.all([json(fo + '/flamme.json'), bytes(fo + '/flamme.bc6h'), bytes(fo + '/flamme.rgba')]) : []
  const R = raum.kugel?.rundum, [rgb, gr, ton, alb, tie, nor, neD, siD, kappen, kappenNormale, ruD] = await Promise.all([bytes(ordner + '/rgb.bc6h'), grau ? bytes(ordner + '/grau.bc6h') : null, grau ? bytes(ordner + '/ton.bc7') : null,
    bytes(ordner + '/albedo.bc7'), bytes(ordner + '/tiefe.rg8'), bytes(ordner + '/normale.rg8'), neb?.gruppen ? bytes(ordner + '/nebel.bc6h') : null, neb?.sicht ? bytes(ordner + '/sicht.bc7') : null,
    kp ? bild(`${pultOrdner}/${kp.bild ?? 'kappen.png'}`, SRGBColorSpace, pult494) : null, kp ? bild(`${pultOrdner}/${kp.normale ?? 'kappen_normale.png'}`, NoColorSpace, pult494) : null, R ? bytes(`${ordner}/${R.datei}`).catch(e => { signal?.throwIfAborted(); console.warn('Spiegelkugel ohne Rundumsicht', e.message); return null }) : null])
  signal?.throwIfAborted()
  const gruppen = []
  s.rgb.forEach((g, i) => gruppen.push({ name: g.name, kind: 'coloured', layer: i, channel: 0, scale: g.faktor }))
  s.grau?.forEach((t, i) => t.forEach((g, k) => gruppen.push({ name: g.name, kind: 'grey', layer: i, channel: k, scale: g.faktor })))
  const t = { coloured: feld(rgb, b, h, RGB_BPTC_UNSIGNED_Format), grey: gr && feld(gr, b, h, RGB_BPTC_UNSIGNED_Format), tint: ton && flach(ton, b, h), albedo: flach(alb, b, h, SRGBColorSpace), depth: roh(tie, b, h), normal: roh(nor, b, h),
    nebel: neD && feld(neD, neb.breite, neb.hoehe, RGB_BPTC_UNSIGNED_Format), sicht: siD && feld(siD, neb.sicht.breite, neb.sicht.hoehe, RGBA_BPTC_Format), kappen, kappenNormale, flamme: flD && feld(flD, folge.breite, folge.hoehe, RGB_BPTC_UNSIGNED_Format), fluss: fuD && stapel(fuD, folge.breite / 4, folge.hoehe / 4, folge.bilder), rundum: ruD && rundumsicht(ruD, R) }
  const k = s.kamera, n = {
    id: ordner.split('/').at(-1), raum, schichten: s, breite: b, hoehe: h, gruppen, texturen: t,
    kamera: { ort: achse(k.position), blick: achse(k.blick), fov: 2 * Math.atan(k.sensor_breite_mm * k.aufloesung[1] / k.aufloesung[0] / 2 / k.brennweite_mm) * 180 / Math.PI, nah: s.tiefe_nah ?? k.nah, fern: k.fern },
    plate: { groups: gruppen, coloured: t.coloured, grey: t.grey, tint: t.tint, albedo: t.albedo, normal: t.normal, normalSpace: normalenraum(nor, b, h, raum), depth: t.depth, depthNear: s.tiefe_nah ?? k.nah, depthFar: k.fern, seen: t.sicht },
    dunst: neD ? { layers: t.nebel, baked: neb.streuung, distances: neb.fern, groups: gruppen.map(g => { const q = neb.gruppen.find(e => e.name === g.name); return { name: g.name, scale: q?.faktor ?? [0, 0, 0, 0, 0], platz: q?.platz ?? 0 } }) } : { groups: [] },
    strahler: (raum.strahler ?? []).map((l, i) => ({ ...l, ort: achse(l.ort), ziel: l.ziel ? achse(l.ziel) : null, sicht: neb?.sicht ? i : -1 })),
    kugel: raum.kugel ? { ...raum.kugel, ort: achse(raum.kugel.ort), sicht: neb?.sicht?.kugel ?? -1, von: raum.kugel.strahler?.map(l => achse(l.ort).sub(achse(raum.kugel.ort)).toArray()),
      rundum: ruD ? { texture: t.rundum, width: R.breite, height: R.hoehe, columns: R.spalten, fields: gruppen.map(g => raum.gruppen.findIndex(q => q.name === g.name)) } : null } : null,
    feuer: fo ? { ...raum.feuer, ort: achse(raum.feuer.ort), folge } : null,
    neonplaetze: (raum.neonplaetze ?? []).map(p => ({ ...p, ecke: achse(p.ecke), rechts: achse(p.rechts).normalize(), hoch: achse(p.hoch).normalize() }))
  }
  // Neonwörter müssen immer ganz zu lesen sein: von jedem Platz bleibt das größte Rechteck, das vom Pult aus frei zu sehen ist
  const vor = n.kamera.blick.clone().sub(n.kamera.ort).normalize(), rechts = new Vector3().crossVectors(vor, new Vector3(0, 1, 0)).normalize(), auf = new Vector3().crossVectors(rechts, vor), brenn = h / 2 / Math.tan(n.kamera.fov * Math.PI / 360)
  // Für den Blitzwächter: je Feld seines Rasters ein Punkt auf der Fläche dahinter, mittlere Tiefe aus neun Stellen
  const [FX, FY] = PLATE_MAP, punkte = n.felder = new Float32Array(FX * FY * 3)
  for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) {
    const tiefen = []; for (let s = 0; s < 9; s++) { const o = 2 * (Math.floor((j + (Math.floor(s / 3) + .5) / 3) * h / FY) * b + Math.floor((i + (s % 3 + .5) / 3) * b / FX)); tiefen.push(n.kamera.nah / Math.max((tie[o] * 256 + tie[o + 1]) / 65535, 1e-6)) }
    const z = Math.min(n.kamera.fern, tiefen.sort((a, b) => a - b)[4]); new Vector3().copy(n.kamera.ort).addScaledVector(vor, z).addScaledVector(rechts, ((i + .5) / FX - .5) * b / brenn * z).addScaledVector(auf, (.5 - (j + .5) / FY) * h / brenn * z).toArray(punkte, 3 * (j * FX + i))
  }
  const NX = 56, NY = 18, q = new Vector3()
  for (const p of n.neonplaetze) {
    const zu = new Int32Array((NX + 1) * (NY + 1)); let frei = 0
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      q.copy(p.ecke).addScaledVector(p.rechts, p.breite * (i + .5) / NX).addScaledVector(p.hoch, p.hoehe * (j + .5) / NY).sub(n.kamera.ort); const t = q.dot(vor), x = Math.round(b / 2 + q.dot(rechts) / t * brenn), y = Math.round(h / 2 - q.dot(auf) / t * brenn)
      let da = x >= 6 && y >= 6 && x < b - 6 && y < h - 6; if (da) { const o = 2 * (y * b + x); da = n.kamera.nah / Math.max((tie[o] * 256 + tie[o + 1]) / 65535, 1e-6) > t - .05 } if (da) frei++
      const k = (j + 1) * (NX + 1) + i + 1; zu[k] = zu[k - 1] + zu[k - NX - 1] - zu[k - NX - 2] + (da ? 0 : 1)
    }
    let best = 0, r = null; const m = p.breite / NX, g = p.hoehe / NY
    for (let j0 = 0; j0 < NY; j0++) for (let j1 = j0 + 4; j1 <= NY; j1++) for (let i0 = 0; i0 < NX; i0++) for (let i1 = i0 + 12; i1 <= NX; i1++) {
      const w = i1 - i0, hh = j1 - j0, f = zu[j1 * (NX + 1) + i1] - zu[j0 * (NX + 1) + i1] - zu[j1 * (NX + 1) + i0] + zu[j0 * (NX + 1) + i0]; if (f > .035 * w * hh || w * m < .5 || hh * g < .17) continue   // eine dünne Kette darf davor hängen
      const wert = w * m * Math.min(hh * g, w * m * .4) ** .8; if (wert > best) { best = wert; r = [i0, j0, w, hh] }
    }
    p.frei = frei / (NX * NY); p.ganz = { ecke: p.ecke, breite: p.breite, hoehe: p.hoehe }; p.lesbar = !!r
    if (r && p.frei < .985) { p.ecke = p.ecke.clone().addScaledVector(p.rechts, r[0] * m).addScaledVector(p.hoch, r[1] * g); p.breite = r[2] * m; p.hoehe = r[3] * g }
    // Bildpunkte je Meter an diesem Platz: danach suchen sich Wörter Platz und Schrift
    p.dichte = 600 / Math.tan(n.kamera.fov * Math.PI / 360) / Math.max(.5, p.ecke.clone().addScaledVector(p.rechts, p.breite / 2).sub(n.kamera.ort).dot(n.kamera.blick.clone().sub(n.kamera.ort).normalize()))
  }
  // Die Tafel hält Strahlen auf: ihre Ecken in Bildpunkten und die Tiefe des Fotos dahinter ergeben ein Rechteck im Raum
  const T = raum.tafel; if (T && k.position[2] === k.blick[2]) {
    const e = T.ecken ?? [[T.x, T.y], [T.x + T.breite, T.y + T.hoehe]], x = e.map(q => q[0]), y = e.map(q => q[1]), i = 2 * (Math.round((Math.min(...y) + Math.max(...y)) / 2) * b + Math.round((Math.min(...x) + Math.max(...x)) / 2)), z = n.kamera.nah / ((tie[i] * 256 + tie[i + 1]) / 65535), m = z * Math.tan(n.kamera.fov * Math.PI / 360) / (h / 2), rand = .06
    n.schirm = { x0: k.position[0] + (Math.min(...x) - b / 2) * m - rand, x1: k.position[0] + (Math.max(...x) - b / 2) * m + rand, y0: k.position[2] - (Math.max(...y) - h / 2) * m - rand, y1: k.position[2] - (Math.min(...y) - h / 2) * m + rand, z: -(k.position[1] + z) }
    // Dieselbe Tafel in Bildanteilen von unten links
    n.tafelfeld = [Math.min(...x) / b, 1 - Math.max(...y) / h, Math.max(...x) / b, 1 - Math.min(...y) / h]
  }
  // Nebelschichten liegen in der Reihenfolge der Datei, HazeField will die der Gruppen
  if (neD) { const d = n.dunst; d.groups = neb.gruppen.map(q => ({ name: q.name, scale: q.faktor })); n.dunstVon = neb.gruppen.map(q => gruppen.findIndex(g => g.name === q.name)) }
  return n
}
async function bild(u, raum, pult494) {
  const optionen = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }
  const normal = () => new ImageBitmapLoader().setOptions(optionen).loadAsync(u)
  const b = await (pult494 ? pult494(u, optionen, normal) : normal()), t = new Texture(b)
  t.colorSpace = raum; t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}

/** Lädt höchstens rund 2,4 MB je Aufruf hoch, bei großen Bildern also eine Schicht. Gibt true zurück, wenn alles oben ist. */
export function hochladen(renderer, n) {
  const l = n._liste ??= Object.values(n.texturen).filter(Boolean).flatMap(t => { if (!(t.schichten > 1)) return [[t, -1]]; const k = Math.max(1, Math.floor(2.4e6 / t.jeSchicht)); return Array.from({ length: Math.ceil(t.schichten / k) }, (_, i) => [t, i * k, Math.min(t.schichten, (i + 1) * k)]) })
  const [t, i, bis] = l[n._stelle ??= 0] ?? []
  if (!t) { const m = n._stelle - l.length; if (m < n.gruppen.length) { n._stelle++; measurePlate(renderer, n.plate, m).then(() => { n._gemessen = (n._gemessen ?? 0) + 1 }, grund => {
      n._messfehler1304 ??= Object.assign(Error('Lichtmessung fehlgeschlagen, Gruppe ' + m, { cause: grund }), { code: 'B1304_LICHT' })
    }) } return n._gemessen === n.gruppen.length }   // zuletzt, wie hell jede Lichtgruppe ist, für das Auge
  if (i >= 0) { t.clearLayerUpdates(); for (let k = i; k < bis; k++) t.addLayerUpdate(k); t.needsUpdate = true }
  renderer.initTexture(t); n._stelle++
  if (i < 0 || bis === t.schichten) for (const m of t.mipmaps ?? []) m.data = null   // auf der Grafik, im Arbeitsspeicher nicht mehr nötig
  return false
}
export function raeumeWeg(n) { n.g3?.dispose(); for (const t of Object.values(n.texturen)) t?.dispose() }
