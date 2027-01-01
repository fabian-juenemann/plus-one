import {suchstand213} from "../../einstellungen.js"
/**
 * Wo in jedem Raum die Nebelmaschine steht und wie die Luft dort zieht. Alle Orte in Metern wie in raum.json: rechts, in die Tiefe, nach oben.
 * Die Strömung selbst rechnet engine/engine/stage-fog.js, wann jemand den Knopf drückt, sagt spiel/licht/nebelmaschine.js.
 */
/** Schalter für die ganze Nebelmaschine samt Strömung. Aus heißt: der Dunst rechnet wie bisher mit HazeField. In der Adresse geht beides, ?nebelmaschine=1 oder =0. */
const AN = false // die einzige Stelle, an der zwischen altem Dunst und neuem Nebel umgeschaltet wird
export const NEBELMASCHINE = (new URLSearchParams(suchstand213 ?? '').get('nebelmaschine') ?? (AN ? '1' : '0')) === '1'
export const NEBELRAEUME = {
  // Gasse, leicht abschüssig, hinten offen. Zwei Düsen über den Köpfen, rechts am Vordach des Nudelladens und links weiter hinten unter dem Balkon.
  // Vom Pult aus sieht man nur, was über den Schultern der Leute steht, darum kommt der Nebel dort heraus und sinkt zwischen sie
  kstreet: {
    from: [-3.1, 1.2, -.9], size: [6.2, 23, 6.2], open: { near: true, far: true, up: false },
    nozzles: [{ at: [2.6, 6.2, 2.15], way: [-1, .30, .02], speed: 4.2, radius: .16, output: 34 }, { at: [-2.6, 10.5, 2.3], way: [1, -.15, 0], speed: 4, radius: .16, output: 34 }],
    wind: [0, -.06, .01], sink: .28, floor: { x: [-2.4, 2.4], away: [2.6, 15], heads: 1.55 }
  },
  // Halle: zwei Maschinen auf den Traversenfüßen links vorn und rechts weiter hinten. Hohe Decke, der Nebel braucht länger und hängt länger
  rombus: {
    from: [-6.2, 1.4, 0], size: [12.4, 28, 7], open: { near: true, far: true, up: false },
    nozzles: [{ at: [-5.4, 7.5, 2.4], way: [1, .35, .04], speed: 5.5, radius: .22, output: 44 }, { at: [5.4, 13.5, 2.6], way: [-1, -.2, .02], speed: 5.5, radius: .22, output: 44 }],
    wind: [.02, -.07, .01], sink: .26, life: [85, 45], floor: { x: [-4.9, 4.9], away: [3.2, 27], heads: 1.6 }
  },
  // Kleiner, niedriger Raum: eine Düse genügt, sie bläst unter der Decke quer über die Tanzfläche
  kisskat: {
    from: [-3, 1.2, 0], size: [6, 10.5, 3.5], open: { near: true, far: false, up: false },
    nozzles: [{ at: [2.6, 5.6, 2.35], way: [-1, .25, -.02], speed: 3.4, radius: .13, output: 26 }],
    wind: [-.03, -.05, .01], sink: .24, floor: { x: [-2.7, 1.7], away: [2.6, 9.6], heads: 1.6 }
  },
  // Glashaus am Abend: nur ein Hauch, damit das Licht durch die Scheiben Kanten bekommt
  housegarden: {
    from: [-2.8, 1.2, 0], size: [5.6, 8.6, 4.6], open: { near: true, far: false, up: false },
    nozzles: [{ at: [-2.5, 6.8, 2.2], way: [1, -.1, .05], speed: 2.8, radius: .12, output: 18 }],
    wind: [.02, -.04, .02], sink: .20, life: [60, 35], floor: { x: [-2, 2], away: [2.6, 7], heads: 1.55 }
  },
  // Niedrig und lang, unter der Lichtdecke. Eine Düse links hinter dem Träger genügt, der Nebel zieht quer unter den Punkten durch
  waterbridge: {
    from: [-5.2, 1.2, .25], size: [10.4, 14.4, 3.7], open: { near: true, far: false, up: false },
    nozzles: [{ at: [-3.0, 6.6, 2.3], way: [1, -.1, .02], speed: 3.6, radius: .14, output: 28 }],
    wind: [.02, -.05, .01], sink: .24, floor: { x: [-2.4, 2.4], away: [2.6, 12], heads: 1.85 }
  },
  // Im Freien: Die Morgenluft nimmt ihn schnell mit, nach oben und zur Seite
  barn: {
    from: [-4, 1.4, 0], size: [8, 15, 5.4], open: { left: true, right: true, near: true, far: true, up: true },
    nozzles: [{ at: [3, 7.5, 1.9], way: [-1, .15, .02], speed: 3.2, radius: .14, output: 24 }],
    wind: [-.16, .05, .03], sink: .20, life: [38, 20], floor: { x: [-2.6, 2.6], away: [2.6, 9], heads: 1.55 }
  },
  // Elise Indoor: Der Nebel ist hier das Merkmal. Er wächst über Minuten mit Menge und Energie, bis hinten fast nur noch Strahlen und Lichtlinien zu sehen sind,
  // vorn bleibt er dünner, im Break zieht er zum Teil ab. Zwei Maschinen am Boden hinter der Menge.
  // Alle zehn Köpfe schauen zum Pult, das Lichtbuch führt sie allein, darum kein eigenes Gegenlicht
  'elise-indoor': {
    from: [-4.9, 1.4, 0], size: [8.15, 11.6, 4.7], open: { near: true, far: false, up: false },
    nozzles: [{ at: [3, 10.8, .35], way: [-.95, -.3, .1], speed: 3.6, radius: .18, output: 26 }, { at: [-3.6, 12.3, .35], way: [.55, -.82, .1], speed: 3.6, radius: .18, output: 26 }],
    wind: [.01, -.03, .02], sink: .3, life: [110, 80], corners: .4, floor: { x: [-4.5, 2.8], away: [2, 12], heads: 1.6 },
    fuellen: { minuten: 5, hoch: .6, break: .3 }, gegenlicht: false, bild: { front: [3, 9], ambient: .45, halo: 1 }
  }
}
export const nebelraum = id => NEBELRAEUME[id] ?? null
/** Wie der Nebel in diesem Raum aussieht. front: davor dünn, dahinter ganz da. ambient: wie viel er vom Licht des Raums zurückwirft. halo: wie weit Lampen darin glühen. */
export const nebelbild = id => ({ front: [2.2, 4.6], ambient: .25, halo: .8, ...NEBELRAEUME[id]?.bild })

/**
 * Passt auf, dass der Nebel den Rechner nicht überfordert. Kommen über mehrere Sekunden die meisten Bilder zu spät, geht die Maschine aus:
 * Der Rest zieht in acht Sekunden ab, danach steht nur noch der Dunst von früher in der Luft. Einzelne Ruckler zählen nicht.
 * Solange ein Raum lädt und auf dem Weg zum nächsten schaut sie nicht hin, dort kommen immer Bilder zu spät.
 * Im nächsten Raum darf sie es noch einmal versuchen, nach dem zweiten Mal bleibt sie den ganzen Abend aus.
 */
export class Nebelwacht {
  /** @param spaet ab dem Wievielfachen der Bildzeit ein Bild zu spät ist @param sekunden so lange wird geschaut @param anteil so viele Bilder davon müssen zu spät sein @param schonzeit Sekunden nach dem Laden, die nicht zählen */
  constructor({ spaet = 1.25, sekunden = 4, anteil = .6, schonzeit = 5 } = {}) { Object.assign(this, { spaet, sekunden, anteil, schonzeit }); this.rueckfaelle = 0; this.raum() }
  /** Ein neuer Raum ist geladen. */
  raum() { this.letzte = []; this.summe = 0; this.zuSpaet = 0; this.seit = 0; this.ruht = this.rueckfaelle > 1; return this }
  /** Nach jedem gezeichneten Bild. @param ms Abstand zum Bild davor @param takt gewünschte Bilder je Sekunde @param laedt true, solange ein Raum lädt oder gewechselt wird. Gibt true zurück, wenn die Maschine ruhen soll */
  bild(ms, takt = 30, laedt = false) {
    if (this.ruht || !(ms > 0)) return this.ruht
    if (laedt || ms > 1500) { this.letzte = []; this.summe = this.zuSpaet = 0; if (laedt) this.seit = 0; return false } // ms: Das Fenster war verdeckt oder der Rechner schlief
    this.seit += ms / 1000; if (this.seit < this.schonzeit) return false
    const lang = ms > this.spaet * 1000 / (takt > 0 ? takt : 30) ? 1 : 0; this.letzte.push([ms, lang]); this.summe += ms; this.zuSpaet += lang
    while (this.summe - this.letzte[0][0] >= this.sekunden * 1000) { const [m, l] = this.letzte.shift(); this.summe -= m; this.zuSpaet -= l }
    if (this.summe >= this.sekunden * 1000 && this.zuSpaet > this.anteil * this.letzte.length) { this.ruht = true; this.rueckfaelle++ }
    return this.ruht
  }
}
