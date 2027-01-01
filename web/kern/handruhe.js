/**
 * Ruhe für die Hände, als Teil der Musik (AUFTRAG 6.8). Wer den Abend durchspielt, sitzt zur Halbzeit am Feuer. Wer mit einer Zahl von Raum zu Raum springt, käme dort nie an.
 * Darum zählt hier, wie lange die Hände wirklich getippt haben, seit sie das letzte Mal ruhten. Nach rund fünfzig Minuten bekommt die nächste Platte einen eigenen Bogen:
 * Sie läuft erst allein, dann kommt ihr Break, und beides ohne einen Buchstaben. Danach geht es hinauf wie immer. Die Zeit wandert mit, wenn man den Raum wechselt oder neu lädt.
 */
/** Sekunden */ export const NACH = 50 * 60, /** So lange ohne einen Anschlag, und die Hände haben geruht */ GERUHT = 100, /** Eine längere Lücke zwischen zwei Anschlägen ist kein Tippen mehr */ LUECKE = 5
/** 80 Takte ohne Text, bei 130 Schlägen zweieinhalb Minuten. Der Aufbau danach ist kurz, die Finger sind kalt. */
export const RUHE = { name: 'handruhe', ablauf: ['ankommen', 'groove.frei', 'break.frei', 'aufbau', 'drop', 'rollen', 'uebergang'], bogen: { 'groove.frei': { takte: 64, zeilen: 0 }, 'break.frei': { takte: 16, zeilen: 0 }, aufbau: { zeichen: 60 }, rollen: { takte: 24, zeilen: 2 } } }

/** Beim Tausch gleitet das Tempo noch. Wenn 80 Takte länger als 170 Sekunden dauern, kürzen wir vorn, damit der Figur der ganze Break bleibt. */
export function freieTakte(uhr, ab, takte) {
  const ende = uhr.zeitFuer(ab) + 170
  while (takte > 1 && uhr.zeitFuer(ab + 4 * takte) > ende) takte--
  return takte
}

export class Handruhe {
  /** @param {{bus, sichere?:()=>void, jetzt?:()=>number, wand?:()=>number, darf?:()=>boolean, nach?:number, eilt?:()=>boolean, traegt?:()=>boolean, war?:{sekunden:number, still:number, zeit:number}|null}} o eilt: Nach noch einer Platte passt sie hier nicht mehr. Dann kommt sie bis zu zehn Minuten früher, statt viel zu spät im nächsten Raum. jetzt: Sekunden, laufen auch in der Pause weiter. traegt: Hat die Platte genug eigene Geschichte, um ungeschnitten zu laufen? Dann spielt sie ihre eigenen Einsätze, sonst bliebe sie in einer Schleife. darf: Passt sie hier noch vor den Gipfel, und kommt nicht ohnehin gleich das Feuer? war: was stand() vor dem Raumwechsel ergab */
  constructor({ bus, sichere, jetzt = () => performance.now() / 1000, wand = () => Date.now(), darf = () => true, eilt = () => false, traegt = () => false, nach = NACH, war = null }) {
    Object.assign(this, { jetzt, wand, darf, eilt, traegt, nach })
    const her = Number.isFinite(war?.zeit) ? (wand() - war.zeit) / 1000 : -1
    const still = war?.still ?? 0
    this.sekunden = her >= 0 && Number.isFinite(still) && still >= 0 && her + still < GERUHT &&
      Number.isFinite(war?.sekunden) && war.sekunden > 0 ? war.sekunden : 0
    // Nach F4, F5 oder Menü braucht die Tippzeit einen neuen Anfang.
    // Die Stille dagegen zählt weiter ab der letzten wirklichen Taste.
    this.zeitpunkt = this.sekunden ? war.zeit - still * 1000 : null
    this.letzte = this.wandLetzte = null
    bus.hoere('pause', () => { this.letzte = this.wandLetzte = null })
    bus.hoere('taste', e => { if (!e.geschenkt) this.#taste() }); bus.hoere('takt-taste', () => this.#taste())
    bus.hoere('moment', e => { if (e.art === 'frei' && e.nach === 'groove') { this.sekunden = 0; this.zeitpunkt = this.letzte = this.wandLetzte = null; sichere?.() } }) // auch wer gleich „weiter“ tippt, hatte seine Platte
  }
  #still(t, wand) {
    if (this.zeitpunkt == null) return 0
    if (wand < this.zeitpunkt || this.letzte != null && t < this.letzte) return GERUHT
    // Im Schlaf steht die Rechneruhr mitunter still.
    return Math.max(this.letzte == null ? 0 : t - this.letzte, (wand - this.zeitpunkt) / 1000)
  }
  #taste() {
    const t = this.jetzt(), wand = this.wand(), d = this.#still(t, wand)
    if (d >= GERUHT) this.sekunden = 0
    else if (this.letzte != null && d < LUECKE) this.sekunden += t - this.letzte
    this.letzte = t
    this.zeitpunkt = this.wandLetzte = wand
  }
  /** Die Regie fragt vor jeder neuen Platte. @returns {object|null} der Bogen, oder null: noch nicht dran */
  karte() { return this.sekunden >= this.nach * .8 && (this.sekunden >= this.nach || this.eilt()) && this.#still(this.jetzt(), this.wand()) < GERUHT && this.darf() ? { ...RUHE, fliesst: this.traegt(), ablauf: RUHE.ablauf.slice(), bogen: { ...RUHE.bogen } } : null }
  /** Für den nächsten Raum und nach einem Absturz. */
  stand() { const zeit = this.wand(); return this.sekunden ? { sekunden: Math.round(this.sekunden), still: this.#still(this.jetzt(), zeit), zeit } : null }
}
