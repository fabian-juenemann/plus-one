/** Regelmäßiger Ruf aus einem Worker. Läuft weiter, wenn der Bildschirm gerade nichts zeichnet. */
export function taktgeber(ms, fn) {
  const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }))); w.onmessage = fn; return () => w.terminate()
}
