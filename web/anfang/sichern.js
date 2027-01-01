/** Die Datei gehört zum aktuellen Profil. Der Import legt immer ein neues an. */
import { transfer, transferHinweis830 } from './transfer.js'
import { gleich, nameDJ } from '../kern/profil.js'

export async function sichereDatei(a, sprache = 'de') {
  const { datei, dateiname, name, bytes } = await transfer(a, sprache).exportieren()
  const link = document.createElement('a')
  link.download = dateiname
  const url = URL.createObjectURL(datei)
  try {
    link.href = url
    link.hidden = true
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    // Die Übergabe an den Download-Manager ist in manchen Browsern asynchron.
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  return { dateiname, name, bytes }
}

const kurz = (a, en) => a.ohneStand || a.fehler ? (en ? 'Check storage' : 'Speicher prüfen')
  : (en ? 'On this device' : 'Auf diesem Gerät')

export function standKnopf(fuss, a, sprache) {
  const en = sprache === 'en'
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'stand-knopf'
  b.was = { spielstand: true }
  b.setAttribute('aria-haspopup', 'dialog')
  b.setAttribute('aria-keyshortcuts', 'F8')
  b.title = en ? 'Export or import a .djstand file' : '.djstand-Datei exportieren oder importieren'
  b.textContent = en ? 'F8 · Save file' : 'F8 · Spielstand'
  const ort = document.createElement('small')
  ort.textContent = a.ohneStand || a.fehler ? kurz(a,en) : 'Export / Import'
  b.append(ort)
  fuss.append(b)
}

export function spielstand({ el, a, sprache, signal, ende }) {
  const d = document.createElement('dialog')
  d.id = 'stand-transfer'
  d.setAttribute('aria-labelledby','stand-titel')
  d.setAttribute('aria-describedby','stand-ort')
  // Alle Datei- und Profilwerte kommen weiter unten in Textfelder.
  d.innerHTML = `
    <header><span></span><button type="button" data-zurueck aria-keyshortcuts="Escape"></button></header>
    <h1 id="stand-titel"></h1>
    <p id="stand-ort"></p>
    <div class="stand-weg">
      <button type="button" data-sichern></button>
      <button type="button" data-laden></button>
      <input type="file" accept=".djstand,.json" hidden>
    </div>
    <p data-hilfe></p>
    <section hidden aria-labelledby="stand-pruefen">
      <h2 id="stand-pruefen" tabindex="-1"></h2>
      <dl>
        <dt></dt><dd></dd>
        <dt></dt><dd></dd>
        <dt></dt><dd></dd>
        <dt></dt><dd></dd>
      </dl>
      <label for="stand-name"></label>
      <input id="stand-name" type="text" autocomplete="off" spellcheck="false"
        autocapitalize="off" aria-describedby="stand-regel stand-fehler">
      <p id="stand-regel"></p>
      <p id="stand-fehler" role="alert"></p>
      <button type="button" data-anlegen></button>
    </section>
    <p role="status" aria-live="polite"></p>`
  const finde = s => d.querySelector(s)
  const zurueck = finde('[data-zurueck]'), sichern = finde('[data-sichern]'), laden = finde('[data-laden]')
  const wahl = finde('[type=file]'), blatt = finde('section'), name = finde('#stand-name')
  const anlegen = finde('[data-anlegen]'), status = finde('[role=status]'), fehler = finde('#stand-fehler')
  let datei, info, beschaeftigt = '', zu = false
  let en = sprache === 'en', liste = false, belegt = ''
  const t = (de, englisch) => en ? englisch : de
  const ort = s => ['Hinter der Scheune','Behind the Barn'].includes(s) ? t('Hinter der Scheune','Behind the Barn') : s
  const dienst = () => transfer(a, sprache)
  const fest = () => beschaeftigt === 'import' || beschaeftigt === 'export'
  function pruefeName() {
    let n
    try { n = nameDJ(name.value) } catch { n = '' }
    const vergeben = n && (belegt === gleich(n) || a.liste?.liste?.some(g => gleich(g.name) === gleich(n)) ||
      info?.konflikt && gleich(info.name) === gleich(n))
    fehler.textContent = !info ? '' : vergeben ? t('Dieser Name ist schon vergeben.', 'That name is taken.')
      : !n ? t('1 bis 24 Zeichen, davon mindestens ein Buchstabe oder eine Zahl. Erlaubt sind außerdem Leerzeichen, Punkt, Bindestrich und Apostroph.',
        'Use 1 to 24 characters, including a letter or number. Spaces, full stops, hyphens and apostrophes are fine.') : ''
    name.setAttribute('aria-invalid', String(!!fehler.textContent))
    anlegen.disabled = !info || !!beschaeftigt || !!fehler.textContent
    return n
  }
  function male() {
    d.lang = sprache
    finde('header span').textContent = kurz(a,en)
    zurueck.textContent = liste ? t('Zur Profilwahl','Choose profile') : t('Esc · Zurück','Esc · Back')
    finde('h1').textContent = t('Spielstand','Save file')
    finde('#stand-ort').textContent = a.ohneStand
      ? t('Der lokale Speicher ist gerade nicht erreichbar. Öffne das Spiel erneut.', 'Local storage is unavailable. Reopen the game.')
      : a.fehler ? t('Der letzte Speichervorgang ist fehlgeschlagen. Die Datei enthält eventuell einen älteren Stand.',
        'The last save failed. Your file may contain an earlier save.')
      : t('Dein Fortschritt wird automatisch in diesem Browserprofil gespeichert. Exportiere eine .djstand-Datei vor dem Browserwechsel, dem Gerätewechsel oder dem Löschen von Websitedaten. Kopiere die Datei aufs neue Gerät. Wähle dort im Menü F8 und „Importieren“. Ein Import legt ein neues Profil an.',
        'Progress saves automatically in this browser profile. Export a .djstand file before switching browsers, changing devices or clearing site data. Copy the file to your new device. In the menu, press F8 and choose “Import save”. Importing creates a new profile.')
    sichern.textContent = t('Exportieren','Export save')
    laden.textContent = t('Importieren','Import save')
    finde('[data-hilfe]').textContent = info || liste ? '' : [
      a.wer?.name && t('Der Export enthält das aktive Profil „', 'The export includes the active profile “') + a.wer.name + t('“.','”.'),
      t('Beim Import prüfst du zuerst die Datei. Danach kannst du ein neues Profil anlegen.',
        'Review the file before importing it as a new profile.')
    ].filter(Boolean).join(' ')
    blatt.hidden = !info
    if (info) {
      finde('h2').textContent = t('Aus der Datei','From the file')
      const daten = [
        [t('Profil','Profile'), info.name],
        [t('Einladungen','Invitations'), String(info.einladungen)],
        [t('Nächster Floor','Next floor'), ort(info.ort) || t('Alle gespielt','All played')],
        [t('Offenes Set','Unfinished set'), ort(info.fortsetzen) || t('Keines','None')]
      ]
      const werte = blatt.querySelectorAll('dd')
      blatt.querySelectorAll('dt').forEach((dt,i) => {
        dt.textContent = daten[i][0]
        werte[i].textContent = daten[i][1]
      })
      finde('label').textContent = t('Name für das neue Profil','New profile name')
      finde('#stand-regel').textContent = (info.konflikt
        ? t('Den Namen aus der Datei gibt es hier schon. ', 'The name in the file is taken. ') : '') +
        t('Alle bisherigen Profile bleiben erhalten.', 'All existing profiles stay as they are.')
      anlegen.textContent = t('Als neues Profil laden','Load as a new profile')
    }
    zurueck.disabled = fest()
    sichern.disabled = liste || !!beschaeftigt || a.ohneStand || !a.wer?.id
    laden.disabled = liste || !!beschaeftigt || a.ohneStand || !a.wer?.id
    name.disabled = !!beschaeftigt
    pruefeName()
  }
  let meldung830 = null
  function zeige830() {
    const text = meldung830?.() ?? ''
    if (status.textContent !== text) status.textContent = text
  }
  function start(art, meldung) {
    beschaeftigt = art
    meldung830 = meldung
    zeige830()
    male()
  }
  function schliesse(wechsel) {
    if (zu) return
    zu = true
    signal.removeEventListener('abort', abbruch)
    d.close()
    d.remove()
    if (!signal.aborted) ende(wechsel, liste)
  }
  const abbruch = () => schliesse()
  function zurueckZumMenue() { if (!fest()) schliesse() }
  zurueck.onclick = zurueckZumMenue
  d.oncancel = e => { e.preventDefault(); zurueckZumMenue() }
  const grund = e => transferHinweis830(e?.code, sprache) || t('Die Datei konnte nicht verarbeitet werden.', 'Could not process this file.')
  sichern.onclick = async () => {
    if (beschaeftigt || zu) return
    start('export', () => t('Datei wird erstellt …','Preparing file…'))
    try {
      const aus = await sichereDatei(a, sprache)
      if (!zu) start('', () => t('Download gestartet für ', 'Download started for ') + aus.dateiname)
    } catch (e) { if (!zu) start('', () => grund(e)) }
    if (!zu) sichern.focus()
  }
  laden.onclick = () => {
    if (beschaeftigt || zu) return
    wahl.value = ''
    wahl.click()
  }
  wahl.onchange = async () => {
    if (!wahl.files?.length || beschaeftigt || zu) return
    datei = wahl.files[0]
    belegt = ''
    info = null
    start('lesen', () => t('Datei wird geprüft …','Checking file…'))
    try {
      const daten = await dienst().vorschau(datei)
      if (zu) return
      info = daten
      name.value = info.vorschlag
      start('', null)
      finde('h2').focus()
    } catch (e) {
      if (zu) return
      datei = info = null
      start('', () => grund(e))
      laden.focus()
    }
  }
  name.oninput = () => { meldung830 = null; zeige830(); pruefeName() }
  name.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing) return
    e.preventDefault()
    if (!e.repeat && !anlegen.disabled) anlegen.focus()
  }
  anlegen.onclick = async () => {
    if (zu || !info || beschaeftigt) return
    const n = pruefeName()
    if (anlegen.disabled) return name.focus()
    start('import', () => t('Neues Profil wird angelegt …','Creating a new profile…'))
    try {
      const wechsel = await dienst().einlesen(datei, n)
      if (!zu) schliesse(wechsel)
    } catch (e) {
      if (zu) return
      if (e?.code === 'wechsel') {
        // Das neue Profil existiert. Eine erneute Bestätigung würde es duplizieren.
        liste = true
        datei = info = null
        start('', () => grund(e))
        return zurueck.focus()
      }
      if (e?.code === 'konflikt') belegt = gleich(n)
      start('', () => grund(e))
      name.focus()
    }
  }
  const api = {
    art: 'spielstand',
    aktualisiereSprache(neu) {
      sprache = neu
      en = neu === 'en'
      male()
      zeige830()
    }
  }
  male()
  el.append(d)
  signal.addEventListener('abort', abbruch, { once:true })
  d.showModal()
  finde('h1').tabIndex = -1
  finde('h1').focus()
  return api
}
