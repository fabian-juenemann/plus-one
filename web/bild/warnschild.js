/**
 * Das große Warnschild vor dem ersten Tippen: ein ruhiger schwarzer Bildschirm, kein Raum dahinter, nichts bewegt sich. Die Tafel im Raum zeigt nur zwei Zeilen, dort würde die Warnung abgeschnitten.
 * Bekommt von kern/lichtwahl.js {texte, worte} oder null.
 */
const FARBE = { text: '#efe4d2', leise: '#c9bba5', an: '#ffb35c', aus: '#8d8172' }

export class Warnschild {
  /** @param {HTMLElement} eltern */
  constructor(eltern) {
    const d = this.feld = document.createElement('div'); d.id = 'warnschild'; d.setAttribute('role', 'alertdialog')
    d.style.cssText = `position:fixed;inset:0;z-index:3;display:none;flex-direction:column;justify-content:center;background:#000;color:${FARBE.text};font:400 clamp(18px,2.3vh,30px)/1.45 Tafel,'Segoe UI',sans-serif;text-align:center;padding:4vh 12vw;box-sizing:border-box`; eltern.append(d); this.teile = null
    const z = document.getElementById('zeichen'); if (z) { z.style.width = 'max-content'; z.style.maxWidth = '90%'; z.style.textAlign = 'center' } // die kurze Warnung oben in einer Zeile, sonst bricht sie bei halber Breite um
  }
  zeige(z) {
    if (!z) { this.feld.style.display = 'none'; return }
    if (this.fuer !== z.texte) { this.fuer = z.texte; this.#baue(z) }
    z.worte.forEach(({ wort, getippt }, i) => { const [an, dran, aus] = this.teile[i]; an.textContent = wort.slice(0, getippt); dran.textContent = wort.slice(getippt, getippt + 1); aus.textContent = wort.slice(getippt + 1) }); this.feld.style.display = 'flex'
  }
  #baue({ texte: t, worte }) {
    const zeile = (text, stil) => { const e = document.createElement('div'); e.textContent = text; e.style.cssText = stil; this.feld.append(e); return e }, i = t.schild.indexOf('.') + 1, kopf = i > 0 && i < t.schild.length ? t.schild.slice(0, i) : ''
    this.feld.textContent = ''; if (kopf) zeile(kopf, 'font-weight:600;font-size:clamp(34px,5.6vh,72px);margin-bottom:2.5vh')
    zeile(t.schild.slice(kopf.length).trim(), 'font-weight:560;font-size:clamp(24px,3.5vh,46px);line-height:1.3;margin-bottom:4vh'); for (const k of ['mehr', 'notfall']) if (t[k]) zeile(t[k], `color:${FARBE.leise};margin-bottom:1.6vh`)
    zeile(t.frage, 'margin-top:5vh;margin-bottom:1vh'); const reihe = zeile('', 'display:flex;justify-content:center;gap:9vw;font-weight:560;font-size:clamp(34px,5.4vh,70px)')
    this.teile = worte.map(({ wort }) => { const w = document.createElement('span'), [an, dran, aus] = [0, 1, 2].map(() => document.createElement('span')); w.setAttribute('data-licht', wort); w.style.cursor = 'pointer'; an.style.color = FARBE.an; dran.style.borderBottom = `.07em solid ${FARBE.an}`; w.append(an, dran, aus); reihe.append(w); return [an, dran, aus] }) // der Strich wie auf der Tafel: Dieser Buchstabe ist dran
    if (t.hinweis) zeile(t.hinweis, `color:${FARBE.leise};margin-top:1.5vh`)
  }
}
