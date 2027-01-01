/**
 * Wer da gerade spielt: Künstler und Titel auf den Bildschirmen der beiden Abspieler. Alles kommt aus dem Katalog.
 * Der laufende Abspieler zeigt seine Platte dauernd, der andere die nächste, sobald sie geladen ist. Mit jeder Platte wechselt die Seite, wie bei einem echten Pult.
 * Kommt eine Platte, steht ihr Name acht Takte lang groß und hell auf dem Bildschirm, die Fassung in Klammern darunter in einer eigenen Zeile. Danach ist es wieder ruhig:
 * was nicht hineinpasst, wird am Rand weich dunkel. Nichts läuft durch, das zöge beim Tippen den Blick weg. Neu gemalt wird nur, wenn sich eine Platte ändert.
 */
import { CanvasTexture, LinearFilter, SRGBColorSpace, Vector4 } from 'three'

/** Bildschirm in Bildpunkten des Spiels, danach das Blatt: je Abspieler eine Zeile für den Künstler und eine für den Titel, doppelt so fein wie im ruhigen Bild. */
export const SCHIRM = { b: 300, h: 72, rand: 10 }
const BLATT = { b: 1024, kuenstler: 48, titel: 64, schrift: [36, 46], rechts: 170 }, JE = BLATT.kuenstler + BLATT.titel
// Unter den beiden Titelblättern liegt ein ruhiger Schriftstreifen.
const HOEHE = 2 * JE + 56
/** Schriftgröße und Zeilenmitte in Bildpunkten: ruhig, groß ohne und groß mit einer Fassung in Klammern. */
const RUHIG = { kuenstler: [18, 13], titel: [23, 34] }, GROSS = { kuenstler: [22, 16], titel: [31, 46] }, MIT = { kuenstler: [19, 11.5], titel: [31, 36], fassung: [18, 60.5] }
const LUECKE = 12, DAUER = 32, ENGER = .82 // Leerzeichen vor der Klammer im Blatt, so viele Schläge steht der Name groß, so viel darf eine Zeile schmaler werden, bevor sie ausläuft
const f = x => x.toFixed(4), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

export const SCHILD_GLSL = `
uniform sampler2D schild;uniform vec4 platte[2],breiten[2];uniform float zeitfeld;
vec3 zeitzeile(vec2 uv) {
  // 168 x 26 Bildpunkte, rechts neben der Welle. Die beiden Titel
  // liegen im selben Schriftblatt und behalten ihren ganzen Platz.
  vec2 p=uv*vec2(${f(SCHIRM.b)},${f(SCHIRM.h)})-vec2(122.,45.);
  if(p.x<0.||p.x>168.||p.y<0.||p.y>26.)return vec3(0.);
  return textureLod(schild,(p*2.+vec2(0.,${f(JE * 2 + 2)}))/vec2(${f(BLATT.b)},${f(HOEHE)}),0.).rgb;
}
// Ein Stück einer Zeile des Blatts. p in Bildpunkten des Schirms, g Schriftgröße und Mitte, blatt: Mitte, halbe Höhe und Schriftgröße im Blatt, von bis: welches Stück, links rechts: wohin
vec3 schildzeile(vec2 p,vec2 g,vec3 blatt,float von,float bis,float links,float rechts,float eng){
  float k=blatt.z/g.x,x=(p.x-links)*k/eng+von,y=(p.y-g.y)*k;
  if(abs(y)>=blatt.y-1.||x<=von||x>=bis||p.x>=rechts)return vec3(0.);
  return textureLod(schild,vec2(x/${f(BLATT.b)},(blatt.x+y)/${f(HOEHE)}),0.).rgb*mix(1.,smoothstep(0.,26.,rechts-p.x),step(rechts+1.,links+(bis-von)*eng/k));
}
// platte: wie groß (0 bis 1), ob es eine Fassung gibt, Helligkeit, Schmalheit des Titels. breiten: Künstler, Titel mit Fassung, Feld rechts oben, Titel allein
vec3 schildbild(float deck,vec2 uv){
  int i=deck<.5?0:1;vec4 z=platte[i],b=breiten[i];if(z.z<=0.)return vec3(0.);
  vec2 p=uv*vec2(${f(SCHIRM.b)},${f(SCHIRM.h)});float o=float(i)*${f(JE)},l=${f(SCHIRM.rand)},r=${f(SCHIRM.b - SCHIRM.rand)};
  vec3 K=vec3(o+${f(BLATT.kuenstler / 2)},${f(BLATT.kuenstler / 2)},${f(BLATT.schrift[0])}),T=vec3(o+${f(BLATT.kuenstler + BLATT.titel / 2)},${f(BLATT.titel / 2)},${f(BLATT.schrift[1])});
  vec2 t=mix(vec2(${RUHIG.titel.map(f)}),mix(vec2(${GROSS.titel.map(f)}),vec2(${MIT.titel.map(f)}),z.y),z.x);
  vec3 c=schildzeile(p,mix(vec2(${RUHIG.kuenstler.map(f)}),mix(vec2(${GROSS.kuenstler.map(f)}),vec2(${MIT.kuenstler.map(f)}),z.y),z.x),K,0.,b.x,l,r-b.z*.5*(1.-z.x)-6.,1.)+schildzeile(p,t,T,0.,b.w,l,r,z.w);
  // Die Fassung steht ruhig hinter dem Titel und groß in der dritten Zeile
  if(z.y>0.){
    if(z.x<.5)c+=schildzeile(p,t,T,b.w,b.y,l+b.w*z.w*t.x/T.z,r,z.w)*(1.-2.*z.x);
    if(z.x>.5)c+=schildzeile(p,vec2(${MIT.fassung.map(f)}),T,b.w+${f(LUECKE)},b.y,l,r,1.)*(2.*z.x-1.);
  }
  // rechts oben klein: Tempo der laufenden Platte oder, dass es die nächste ist. Weicht, solange der Name groß steht
  vec2 q=vec2((p.x-r)*2.+${f(BLATT.b - 2)},(p.y-${f(RUHIG.kuenstler[1])})*2.+o+${f(BLATT.kuenstler / 2)});
  if(p.x<=r&&q.x>${f(BLATT.b)}-b.z&&abs(p.y-${f(RUHIG.kuenstler[1])})<11.)c+=textureLod(schild,q/vec2(${f(BLATT.b)},${f(HOEHE)}),0.).rgb*(1.-z.x);
  return c*z.z;
}`

/** Wie schmal eine Zeile dieser Breite im Blatt stehen muss, damit sie in dieser Schriftgröße passt. */
const eng = (lang, groesse) => lang ? klemm((SCHIRM.b - 2 * SCHIRM.rand) * BLATT.schrift[1] / groesse / lang, ENGER, 1) : 1

function b166Anzeige(schild) {
  const q = schild.quellen
  const s = q.uhr.schlagAmOhr()
  const kanaele = q.mischer.kanaele
  const vorne = q.tonregie.kanalBei(s)
  schild.vorn = kanaele[1] === vorne ? 1 : 0
  for (let i = 0; i < 2; i++) {
    const d = kanaele[i].deck
    let lauf = null, geplant = null
    for (let j = d.laeufe.length - 1; j >= 0; j--) {
      const l = d.laeufe[j]
      if (s >= l.ab) { if (s < l.bis) lauf = l; break }
      geplant = l
    }
    const amDeck = (lauf || geplant) && d.stueck?.puffer
    // Ein leerer zweiter Kanal darf die tatsächlich fertig geladene
    // nächste Platte anzeigen. Ein bloßer Katalogeintrag genügt nicht.
    const bereit = !amDeck && i !== schild.vorn ? q.bereit() : null
    const st = amDeck ? d.stueck : bereit?.puffer && bereit.id !== vorne?.deck?.stueck?.id ? bereit : null
    if (!schild.gezeichnet[i] || schild.platten[i] !== st) {
      schild.platten[i] = st
      schild.gezeichnet[i] = true
      schild.druck(i)
    }
    const [k, alles, r, t] = schild.lang[i]
    const an = !!(lauf && amDeck)
    schild.uniforms.breiten.value[i].set(k, alles, r, t)
    schild.uniforms.platte.value[i].set(0, alles > t ? 1 : 0,
      !st ? .32 : an ? (i === schild.vorn ? 1.22 : 1.) : .72, eng(alles, RUHIG.titel[0]))
    const daten = schild.uniforms.bDeck.value[i]
    if (!st) {
      schild.ort[i] = schild.stand[i] = 0
      schild.pulszeile[i] = null
      daten.set(0, 0, 0, -1)
      continue
    }
    const takt = an ? d.taktBei(s) : geplant?.takt ?? st.einstieg ?? 0
    const bpm = an ? q.uhr.bpmBei(s) : st.spieltempo ?? st.bpm
    const sek = (st.erster ?? 0) + takt * 240 / st.bpm
    schild.ort[i] = takt * 4
    schild.stand[i] = st.takte > 0 ? Math.max(0, Math.min(1, takt / st.takte)) : 0
    const p = q.puls?.da?.get(st.id)
    const schritt = takt * 16, start = Math.floor(schritt)
    const echt = !!p?.kick?.length
    if (echt && (schild.pulszeile[i] !== p || schild.erster[i] !== start)) {
      const feld = schild.uniforms.bPegel.value
      for (let j = 0; j < 32; j++) {
        const n = start - 16 + j
        // Eine anhaltende Bassnote soll die Transienten nicht verdecken.
        const k = p.kick[n] ?? 0, b = p.bass?.[n] ?? 0, h = p.hihat?.[n] ?? 0
        const c = p.klatsche?.[n] ?? 0, v = p.stimme?.[n] ?? 0
        const impuls = Math.max(k, b * .6, h * .54, c * .94, v * .55)
        const mittel = .46 * k + .19 * b + .12 * h + .15 * c + .08 * v
        feld[i * 32 + j] = (.38 * impuls + .62 * mittel) / 15
      }
      schild.erster[i] = start
    }
    schild.pulszeile[i] = echt ? p : null
    daten.set(bpm > 0 ? Math.round(bpm * 10) : 0,
      Number.isFinite(sek) ? Math.min(5999, Math.max(0, Math.floor(sek))) : -1,
      an ? 2 : 1, echt ? schritt - start : -1)
  }
}
function b166Ziffern(x) {
  x.save()
  x.fillStyle = '#000'
  x.fillRect(352, 224, 672, 56)
  x.font = '650 44px Tafel, "Segoe UI", sans-serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = '#fff'
  for (let i = 0; i < 12; i++) x.fillText('0123456789.:'[i], 376 + i * 48, 253, 44)
  x.font = '650 36px Tafel, "Segoe UI", sans-serif'
  x.fillText('BPM', 976, 253, 88)
  x.restore()
}
export class Plattenschild {
  druck(i) { this.#male(i) }
  gezeichnet = [false, false]
  stand = [0, 0]
  pulszeile = [null, null]
  erster = [null, null]
  constructor() {
    this._sprache = 'de'
    /** Welcher Abspieler läuft */ this.vorn = 1; this.platten = [null, null]; this.ort = [0, 0]; this.gross = [0, 0]; this.hell = [0, 0]; this.seit = [1e9, 1e9]; this._bis = 0; this._schlag = null; /** Der Tausch, der noch aussteht. @type {{stueck:object, schlag:number}|null} */ this._dran = null
    this.lang = [[0, 0, 0, 0], [0, 0, 0, 0]]; this.uniforms = { bDeck: { value: [new Vector4(), new Vector4()] }, bPegel: { value: new Float32Array(64) }, schild: { value: null }, zeitfeld: { value: 0 }, platte: { value: [new Vector4(), new Vector4()] }, breiten: { value: [new Vector4(), new Vector4()] } }
  }
  set sprache(wert) {
    if (this._sprache === wert) return
    this._sprache = wert
    const hinten = 1 - this.vorn
    if (this.quellen) this.gezeichnet.fill(false); else if (this.platten[hinten]) this.#male(hinten)
  }
  /** Diese Platte läuft, ab diesem Schlag. Bis dahin steht sie als nächste auf dem anderen Abspieler. Ohne Schlag, ohne Platte vorher oder weiter weg als sechzehn Takte: sofort. */
  laeuft(stueck, schlag) {
    if (!stueck) return this; const h = 1 - this.vorn; this._dran = null
    if (!(schlag > this._schlag) || this._schlag == null || schlag - this._schlag > 64 || !this.platten[this.vorn]) return this.#wechsle(stueck)
    this._dran = { stueck, schlag }; if (this.platten[h]?.id !== stueck.id) { this.platten[h] = stueck; this.ort[h] = 0; this.seit[h] = 1e9; this.#male(h) } return this
  }
  /** Stand sie schon auf dem anderen Abspieler bereit, wechselt nur die Seite. */
  #wechsle(stueck) {
    this._dran = null; const neu = this.platten[0] || this.platten[1] ? 1 - this.vorn : 0
    this.vorn = neu; this.seit[neu] = 0; this.seit[1 - neu] = 1e9; this._bis = this.platten[1 - neu] ? 32 : 0 // so lange klingt die alte noch aus
    if (this.platten[neu]?.id !== stueck.id) this.ort[neu] = 0
    this.platten[neu] = stueck; this.#male(neu); return this
  }
  /** Diese Platte liegt bereit. null: der Abspieler ist leer. Solange die alte noch ausklingt oder der Tausch noch aussteht, wartet sie. */
  naechste(stueck) { if (this.quellen) return this; this._bereit = stueck ?? null; this._wechsel = true; return this }

  /** Einmal je Bild. moment 'uebergang': Beide laufen. */
  aktualisiere(schlag = 0, dt = 0, moment) { if (this.quellen) return b166Anzeige(this)
    const d = this._schlag == null ? 0 : klemm(schlag - this._schlag, 0, 1), v = this.vorn, h = 1 - v; this._schlag = schlag; this._bis = Math.max(0, this._bis - d)
    if (this._dran && schlag >= this._dran.schlag) return this.#wechsle(this._dran.stueck).aktualisiere(schlag, dt, moment)
    if (this._wechsel && !this._bis && !this._dran) { this._wechsel = false; if (this._bereit?.id !== this.platten[v]?.id) { this.platten[h] = this._bereit; this.ort[h] = 0; this.seit[h] = 1e9; this.#male(h) } }
    // Die laufende Platte folgt dem Schlag, die andere steht am Anfang, bis sie dran ist
    this.ort[v] += d; const schief = schlag - this.ort[v]; this.ort[v] += schief - Math.round(schief); if (moment === 'uebergang' || this._bis) this.ort[h] += d
    for (let i = 0; i < 2; i++) {
      const [k, alles, r, t] = this.lang[i], g = this.seit[i] < DAUER ? 1 : 0
      this.seit[i] += d; this.gross[i] += (g - this.gross[i]) * (1 - Math.exp(-dt * (g ? 6 : 3))); if (Math.abs(g - this.gross[i]) < .002) this.gross[i] = g
      const G = this.gross[i], x = G * G * (3 - 2 * G), ruhig = eng(alles, RUHIG.titel[0]), gross = eng(t, GROSS.titel[0])
      this.hell[i] += ((!this.platten[i] ? 0 : i === v ? 1 : .5) - this.hell[i]) * (1 - Math.exp(-dt * 4)); if (!this.platten[i] && this.hell[i] < .002) this.hell[i] = 0
      this.uniforms.platte.value[i].set(x, alles > t ? 1 : 0, this.hell[i] * (1 + .9 * x), ruhig + (gross - ruhig) * x); this.uniforms.breiten.value[i].set(k, alles, r, t)
    }
  }
  /** Schläge und Anteil für die Wellenform: [links, rechts]. */
  get schlaege() { return this.ort }
  anteil(i) { if (this.quellen) return this.stand[i]; const s = this.platten[i]; return s?.takte ? klemm((s.einstieg ?? 0) / s.takte + this.ort[i] / (4 * s.takte), 0, .98) : 0 }

  zeit(text) {
    if (text === this.zeittext) return
    this.zeittext = text
    this.uniforms.zeitfeld.value = text ? 1 : 0
    if (!text) return
    const c = this._blatt ??= new OffscreenCanvas(BLATT.b, HOEHE), x = c.getContext('2d')
    x.fillStyle = '#000'
    x.fillRect(0, JE * 2, 336, 56)
    x.font = '650 46px Tafel, sans-serif'
    x.textAlign = 'right'
    x.textBaseline = 'middle'
    x.fillStyle = '#ffe4ba'
    x.fillText(text, 333, JE * 2 + 29, 330)
    this.#hochladen(c)
  }
  #male(i) {
    const s = this.platten[i] ?? (this.quellen ? { kuenstler: 'DECK ' + (i ? 'B' : 'A'), titel: this._sprache === 'en' ? 'Empty' : 'Leer' } : null), c = this._blatt ??= new OffscreenCanvas(BLATT.b, HOEHE), x = c.getContext('2d'), o = i * JE; if (!this.ziffern) { b166Ziffern(x); this.ziffern = true } x.fillStyle = '#000'; x.fillRect(0, o, BLATT.b, JE); this.lang[i] = [0, 0, 0, 0]
    if (s) {
      const zeile = (text, y, px, gewicht, farbe, ab, bis) => { x.font = `${gewicht} ${px}px Tafel, "Segoe UI", sans-serif`; x.fillStyle = farbe; x.fillText(text, ab, y, bis - ab); return Math.min(bis, ab + x.measureText(text).width) }
      x.textBaseline = 'middle'; x.textAlign = 'right'; const rechts = this.quellen ? '' : i === this.vorn ? (s.spieltempo ?? s.bpm)?.toFixed(1) ?? '' : this._sprache === 'en' ? 'NEXT' : 'NÄCHSTE'; x.font = '600 26px Tafel, "Segoe UI", sans-serif'; x.fillStyle = i === this.vorn ? '#8fa3bd' : '#58d68a'; x.fillText(rechts, BLATT.b - 4, o + BLATT.kuenstler / 2 + 1, BLATT.rechts - 8)
      const r = this.quellen ? BLATT.rechts : rechts ? Math.min(BLATT.rechts, x.measureText(rechts).width + 10) : 0; x.textAlign = 'left'
      const k = zeile(s.kuenstler ?? '', o + BLATT.kuenstler / 2 + 1, BLATT.schrift[0], 600, '#ffb84d', 2, BLATT.b - BLATT.rechts - 4)
      // Die Fassung in Klammern steht leiser hinter dem Titel
      const [, titel, dazu = ''] = /^(.+?)(\s*\(.*\))?$/.exec(s.titel ?? '') ?? [, s.titel ?? ''], m = o + BLATT.kuenstler + BLATT.titel / 2 + 1; const t = zeile(titel, m, BLATT.schrift[1], 700, '#ffffff', 2, BLATT.b - 4); let alles = t; if (dazu) alles = zeile(dazu, m, BLATT.schrift[1], 500, '#9fb0c6', t, BLATT.b - 4)
      this.lang[i] = [k + 2, dazu ? alles + 2 : t + 2, r, t + (dazu ? 0 : 2)]
    }
    this.#hochladen(c)
  }
  #hochladen(c) {
    if (!this._bild) { const t = this._bild = new CanvasTexture(c); t.flipY = false; t.colorSpace = SRGBColorSpace; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; this.uniforms.schild.value = t } this._bild.needsUpdate = true
  }
  dispose() { this._bild?.dispose() }
}
