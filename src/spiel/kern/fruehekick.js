// Nur für die noch offene Hand. Der Aufrufer kennt den Halt und die echte
// Landung. Beide haben Vorrang. Hier werden weder Uhr noch Deck verändert.
// takt ist die aktuelle Dezimalposition auf der Platte. ab und schlaege
// sind Vorlauf und verbleibende Dauer in Schlägen, jeweils ab diesem Griff.
export function fuerFrueheKick({ stueck: s, takt } = {}) {
  const p = s?.pegelJeTakt, d = p?.schlagzeug, b = p?.bass
  if (!Number.isFinite(takt) || takt < 0 || !Number.isInteger(s?.takte) ||
      !Array.isArray(s.drops) || !Array.isArray(s.abschnitte) || !d || !b) return null

  for (const marke of s.drops) {
    const t = marke?.takt, bisKick = 4 * (t - takt)
    if (!Number.isInteger(t) || t < 2 || t + 2 > Math.min(s.takte, s.ausstieg ?? s.takte) ||
        bisKick > 1.5 || bisKick <= -8 || !Number.isFinite(marke.staerke) || marke.staerke < .55) continue
    // Ein Fill im laufenden Groove hat keinen zweiten Drop vorbereitet.
    if (!s.abschnitte.some(a => a?.bis === t && a.von <= t - 2 &&
        (a.art === 'break' || a.art === 'aufbau'))) continue
    if (![t - 2, t - 1, t, t + 1].every(i => Number.isFinite(d[i]) && Number.isFinite(b[i]))) continue
    // Zwei dünne Takte, dann mindestens 12 dB mehr Schlagzeug. Ein bereits
    // tragender Bass oder ein einzelner Schlag reichen nicht als Beleg.
    if (d[t] < -25 || d[t + 1] < d[t] - 4 || Math.max(d[t - 2], d[t - 1]) > d[t] - 12 ||
        Math.max(b[t - 2], b[t - 1]) > d[t] - 9) continue

    // Solange die Kick allein vorläuft und der Aufbau weitergeht, bleibt
    // ihr Tiefenanteil höchstens zwei Takte zurück. Sonst genügt einer.
    const allein = Math.max(b[t], b[t + 1]) < d[t] - 14 &&
      s.abschnitte.some(a => a?.von === t && a.bis >= t + 2 && a.art === 'aufbau')
    const schlaege = (allein ? 8 : 4) + Math.min(0, bisKick)
    if (schlaege > 0) return { takt: t, ab: Math.max(0, bisKick), schlaege }
  }
  return null
}
