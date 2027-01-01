// Der Toncheck bleibt ein Teil der Szene. Die Tastenkappen tragen die
// Orientierung, das Foto darf auch schon beim Offline-Start noch fehlen.
export const toncheckStil = `
dialog[data-toncheck] {
  --pap: #fff3da;
  --gold: #ffc96d;
  --muted: #ccbfa9;
  --mono: "Cascadia Mono", Consolas, "Liberation Mono", monospace;
  --luft: clamp(14px, min(3.2vw, 4.7vh), 60px);
  --regel: 1px solid #e8ceb42e;
  position: fixed;
  inset: 0;
  margin: auto;
  box-sizing: border-box;
  width: min(94vw, 149vh, 1740px);
  max-width: 96vw;
  max-height: 97vh;
  max-height: 97dvh;
  padding: 0;
  color: var(--pap);
  color-scheme: dark;
  background: #171611;
  box-shadow: 0 25px 100px #000b, 0 3px 8px #0008;
  border: 1px solid #f5e1c342;
  border-radius: 6px;
  overflow: auto;
  isolation: isolate;
  font: 500 clamp(14px, min(1.48vw, 2.26vh), 27px)/1.35 "Segoe UI Variable Text","Segoe UI","Helvetica Neue",Arial,"Liberation Sans",sans-serif;
  text-align: left;
  letter-spacing: 0;
  cursor: auto
}
dialog[data-toncheck]::backdrop {
  background: radial-gradient(ellipse at 68% 32%,#30221988,#100e0cd9 84%);
  backdrop-filter: blur(7px)
}
[data-toncheck] * { box-sizing: border-box }
[data-toncheck] header,
[data-toncheck] footer { display: flex; align-items: center; padding: .6em var(--luft); gap: 1em }
[data-toncheck] header {
  color: var(--muted);
  font-size: .86em;
  background: linear-gradient(105deg,#231e18,#171611);
  border-bottom: var(--regel)
}
[data-toncheck] header strong {
  color: var(--pap);
  font: 700 1.05em var(--mono);
  text-transform: uppercase;
  letter-spacing: .14em;
  display: inline-flex; gap: .8em; align-items: center
}
[data-toncheck] header strong::before {
  content: ""; display: block; width: .56em; height: .56em; border-radius: 50%;
  background: #ffb34e; box-shadow: 0 0 .95em #ff9a37aa
}
[data-toncheck] header { flex-wrap: wrap }
[data-toncheck] [data-belegung397] { margin-left: auto; display: flex; gap: .3em; font: 600 .95em var(--mono) }
[data-toncheck] [data-layout397] { border-color: #f0dfc155; padding-inline: .62em }
[data-toncheck] [data-layout397][aria-pressed=true] { border-color: var(--gold); color: var(--gold); background: #ffcb7217 }
@media (max-width: 520px) {
  [data-toncheck] [data-belegung397] { order: 1; width: 100%; justify-content: center }
}
@media (forced-colors: active) {
  [data-toncheck] [data-layout397][aria-pressed=true] { border-color: Highlight; text-decoration: underline }
}
[data-toncheck] button {
  appearance: none; background: none; color: var(--pap); font: inherit;
  font-weight: 600; letter-spacing: 0; cursor: pointer; border: 1px solid transparent;
  padding: .55em .75em; line-height: 1.26; border-radius: 4px; white-space: nowrap; margin: 0
}
[data-toncheck] [data-toncheck-sprache] { border-color: #f0dfc13d }
[data-toncheck] [data-toncheck-skip] { color: #dfd6c6; padding-right: .25em }
[data-toncheck] button:enabled:hover { background-color: #f5d3941c }
[data-toncheck] button:disabled { opacity: .48 }
[data-toncheck] button:focus-visible { outline: 2px solid #fff; outline-offset: 3px }
[data-toncheck] section {
  position: relative; margin: 0; padding: 0;
  background: radial-gradient(ellipse at 90% 30%,#5f412e,#211b15 70%); overflow: hidden
}
[data-toncheck] .tc-photo {
  position: absolute; inset: 0 0 0 61%;
  background-image: url('/anfang/roman/p5.webp');
  background-size: 300% auto;
  background-repeat: no-repeat;
  background-position: 50% 13%;
  mask-image: linear-gradient(90deg, transparent 0, #000 45%);
  opacity: .89
}
[data-toncheck] .tc-text { position: relative; width: 70%; padding: 1.07em var(--luft) .45em }
[data-toncheck] .tc-crew {
  font: 700 .88em var(--mono); letter-spacing: .11em;
  text-transform: uppercase; color: #ffad99
}
[data-toncheck] h1 {
  margin: .13em 0 .21em; padding: 0; font-size: 2.35em; line-height: 1.09;
  letter-spacing: -.035em; font-weight: 700; color: var(--pap); outline: none
}
[data-toncheck] #tc-anleitung {
  margin: 0; text-align: left; min-height: 2.72em;
  line-height: 1.36; font-size: 1.07em; text-wrap: balance; color: #fff3df
}
[data-toncheck] .tc-status { min-height: 1.44em; font-size: .91em; color: var(--gold); padding-top: .13em }
[data-toncheck] .tc-roll {
  line-height: 1;
  background: linear-gradient(#29261f, #1d1c18 50%, #22211d);
  border-top: 1px solid #f8cc943d; border-bottom: 1px solid #0008;
  padding: 1.18em var(--luft) 1.32em;
  box-shadow: inset 0 4px 10px #0003
}
[data-toncheck] .tc-feld {
  --unit: calc(100% / 11.6);
  --rand: .24em;
  position: relative;
  height: 15.1em;
  margin-inline: auto; width: 100%; max-width: 65em; isolation: isolate
}
[data-toncheck] .tc-feld > span {
  position: absolute; left: calc(var(--x)*var(--unit) + var(--rand));
  width: calc(var(--b)*var(--unit) - 2*var(--rand));
  display: grid; place-items: center; white-space: nowrap;
  font: 600 1em/1 "Segoe UI", "Helvetica Neue", Arial, "Liberation Sans",sans-serif
}
[data-toncheck] .tc-feld [data-code] {
  font: 600 1.02em var(--mono); height: 2.25em;
  background: linear-gradient(160deg,#36342f,#2b2a25);
  border: 1px solid #e3c28c1f; border-bottom-color: #0c0b09;
  box-shadow: 0 .1em 0 #11100f, 0 .2em .3em #08070650;
  border-radius: .24em;
  color: #aaa59a
}
[data-toncheck] [data-lage=oben] { top: 0 }
[data-toncheck] .tc-feld [data-fingername] {
  top: 3.32em; font-size: .909em; color: #d7cebe; letter-spacing: .002em;
  --rand: .27em
}
[data-toncheck] .tc-feld [data-lage=mitte][data-code] { top: 4.34em }
[data-toncheck] .tc-feld [data-lage=unten] { top: 8.25em }
[data-toncheck] .tc-feld [data-lage=daumen][data-fingername] { top: 12.35em }
[data-toncheck] .tc-feld [data-lage=daumen][data-code] { top: 12.52em; height: 2.05em }
[data-toncheck] .tc-feld [data-lage=mitte][data-code] { height: 3.35em }
[data-toncheck] .tc-feld [data-heim] {
  background: linear-gradient(155deg,#5b574c,#49463e);
  box-shadow: inset 0 1px 0 #fff4d73b, 0 .17em 0 #24221b, 0 .25em .34em #0007;
  color: #fff5e0; border-top-color: #ffe6bc6e
}
[data-toncheck] .tc-feld [data-heim][data-lage=mitte] { font-size: 1.57em; height: 2.16em; top: 2.88em; --rand: .153em }
[data-toncheck] .tc-feld [data-fingername][data-an] { color: var(--gold); font-weight: 700 }
[data-toncheck] .tc-feld [data-code][data-an] {
  border-color: #ffe1a0;
  color: #211609; background: linear-gradient(160deg, #ffdc91,#ffbe58);
  box-shadow: inset 0 1px 0 #fff0c8, 0 .13em 0 #9e5e25, 0 .24em .44em #0009, 0 0 1em #ffb53926
}
[data-toncheck] [data-steg]::after {
  content: ""; position: absolute; width: 35%; height: .105em; bottom: .28em;
  border-radius: .09em; background: currentColor;
  box-shadow: 0 .06em .025em #fff7, 0 -.04em .04em #0005
}
[data-toncheck][data-ziel=f] [data-code=KeyF],
[data-toncheck][data-ziel=" "] [data-code=Space],
[data-toncheck][data-ziel=j] [data-code=KeyJ] { cursor: pointer }
[data-toncheck] footer { justify-content: space-between; padding-block: .83em; background: #161510 }
[data-toncheck] [data-toncheck-back] { padding-left: .16em; color: #ded4c2; font-size: .94em }
[data-toncheck] .tc-zaehler { display: flex; align-items: center; gap: 1em }
[data-toncheck] .tc-nummer { font: 500 .9em var(--mono); color: var(--muted) }
[data-toncheck] .tc-folge { display: flex; gap: .2em }
[data-toncheck] .tc-folge i { background: #5e5647; height: .25em; width: 1.13em }
[data-toncheck] .tc-folge i[data-an] { background: var(--gold) }
[data-toncheck] [data-toncheck-next] {
  min-width: 11em; border-color: #ffe1a0; padding: .74em 1.15em;
  background: var(--gold); color: #211609; font-weight: 700
}
[data-toncheck] [data-toncheck-next]:enabled:hover { background: #ffdd90 }
@media (max-width: 810px) {
  [data-toncheck] header { gap: .6em }
  [data-toncheck] .tc-text { width: 76% }
  [data-toncheck] .tc-feld { --rand: .13em }
}
@media (max-height: 570px) {
  dialog[data-toncheck] { font-size: clamp(11px,2.4vh,14px) }
  [data-toncheck] .tc-roll { padding-block: .75em }
}
@media (max-width: 670px) {
  dialog[data-toncheck] { width: 97vw; --luft: 2vw }
  [data-toncheck] header span,[data-toncheck] .tc-folge { display:none }
  [data-toncheck] header { gap: .3em; font-size: .83em }
  [data-toncheck] header strong { letter-spacing: .02em }
  [data-toncheck] .tc-text { width: 90% }
  [data-toncheck] .tc-photo { mask-image: linear-gradient(90deg,transparent 11%,#0004) }
  [data-toncheck] .tc-feld { font-size: 2.17vw }
  [data-toncheck] h1 { font-size: 1.86em }
  [data-toncheck] footer { gap: .42em; font-size: .85em }
  [data-toncheck] [data-toncheck-next] { min-width: 0; padding-inline: .5em }
}
@media (forced-colors: active) {
  [data-toncheck] [data-an] { outline: 2px solid Highlight; outline-offset: -2px }
  [data-toncheck] [data-steg]::after { background: ButtonText }
}
`
