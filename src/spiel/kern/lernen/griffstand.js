// Merkt sich je Taste, wie viel Hilfe sie braucht. Drei Stufen, keine Blende: Einen langsamen Uebergang merkt niemand, einen Schritt schon.
//   ganz da:  neu, oder zuletzt mehrmals daneben. Finger und Taste sind deutlich zu sehen.
//   halb da:  man kennt den Weg, die Taste leuchtet noch leise mit.
//   weg:      sie sitzt. Nichts leuchtet mehr.
// Ein einzelner Ausrutscher auf einer sicheren Taste zeigt nur, wo es hingeht, bis sie getroffen ist. Danach ist wieder Ruhe.

/** So gut (0 bis 1) muss eine Taste gekonnt sein, damit die Hilfe geht, und so viele Treffer muessen zuletzt am Stueck gekommen sein. */ export const SITZT = 0.75, AM_STUECK = 4;
/** Zweimal daneben unter den letzten acht: Der Finger kommt wieder, bis es viermal am Stueck gestimmt hat. */ const BLICK = 8, OFT = 2;
/** Unter diesem Koennen gilt eine Taste als neu. */ const NEU = 0.3;
export const HALB = 0.5;

export class Griffstand {
  /** @param {{koennen:(taste:string)=>number, fest?:string[]}} o koennen: wie sicher die Taste sitzt, 0 bis 1. fest: Tasten, die frueher schon sassen */
  constructor({ koennen, fest = [], leise = [], fenster = () => null }) {
    this.koennen = koennen; this.fenster = fenster; this.tasten = new Map();
    for (const k of fest) this.#von(k).fest = true;
    for (const k of leise) if (!this.#von(k).fest) this.#von(k).leise = true;
  }
  #von(k) { let t = this.tasten.get(k); if (!t) this.tasten.set(k, t = { fest: this.koennen(k) >= SITZT, wieder: 0, sucht: false, zuletzt: [] }); return t; }

  /**
   * Ein eigener Anschlag. @param {string} k Taste, die dran war @param {boolean} richtig @param {boolean} erster erster Versuch an dieser Stelle
   * @returns {'fest'|'wieder'|null} fest: ab jetzt ohne Hilfe. wieder: Die Hilfe kommt gerade zurueck.
   */
  hoere(k, richtig, erster) {
    const t = this.#von(k); if (richtig) t.sucht = false; if (!erster) return null;
    const f = this.fenster(k);
    if (!f) { t.zuletzt.push(richtig); if (t.zuletzt.length > BLICK) t.zuletzt.shift(); }
    if (!richtig) {
      t.sucht = true; if (t.wieder) { t.wieder = AM_STUECK; return null; } const fehler = f ? f.folge.slice(-BLICK).split('x').length - 1 : t.zuletzt.filter((x) => !x).length;
      if (fehler < OFT) return null;
      const da = this.staerkeOhneFehler(k); t.wieder = AM_STUECK; t.fest = false; return da < 1 ? 'wieder' : null;
    }
    if (t.wieder && --t.wieder === 0) t.zuletzt.length = 0;
    if (t.fest && f?.sucht) { t.fest = false; t.leise = true; }
    if (t.fest || t.wieder || this.koennen(k) < SITZT) return null;
    if (!f && (t.zuletzt.length < AM_STUECK || t.zuletzt.slice(-AM_STUECK).includes(false))) return null;
    t.fest = true; t.leise = false; return 'fest';
  }
  staerkeOhneFehler(k) { const t = this.#von(k); return t.wieder ? 1 : t.fest ? 0 : t.leise ? HALB : this.koennen(k) < NEU ? 1 : HALB; }
  /** 1 ganz da, 0.5 leise, 0 weg. */
  staerke(k) { return this.#von(k).sucht ? 1 : this.staerkeOhneFehler(k); }
  /** Zeigt auch die Tafel den Finger? Bei neuen Tasten, und wenn einer wiederkommt. Nicht nach einem einzelnen Ausrutscher. */
  gross(k) { return this.staerkeOhneFehler(k) === 1; }
  kommtWieder(k) { return this.#von(k).wieder > 0; }
  sitzt(k) { return this.#von(k).fest; }
  get leise() { return [...this.tasten].filter(([, t]) => t.leise).map(([k]) => k); }
  /** Alle Tasten ohne Hilfe, zum Speichern. */
  get fest() { return [...this.tasten].filter(([, t]) => t.fest).map(([k]) => k); }
}
