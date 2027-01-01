/** Kleiner, synchroner Ereignisbus. Reihenfolge der Hörer = Reihenfolge der Anmeldung. */
export class Bus {
  #hoerer = new Map()
  hoere(name, fn) {
    let liste = this.#hoerer.get(name)
    if (!liste) this.#hoerer.set(name, liste = [])
    liste.push(fn)
    return () => { const i = liste.indexOf(fn); if (i >= 0) liste.splice(i, 1) }
  }
  sende(name, daten) {
    const liste = this.#hoerer.get(name)
    if (liste) for (let i = 0; i < liste.length; i++) liste[i](daten)
  }
}
