// Der Raum bleibt bis hinter die Platten sichtbar. Der Lichtreflex auf
// dem Vinyl steht still, auch wenn sich das bedruckte Etikett dreht.
export const plattenwahlStil = `
dialog[data-plattenwahl] {
  --papier: #fff3da;
  --gold: #ffcb75;
  --still: #d3c7b5;
  --mono: "Cascadia Mono", Consolas, "Liberation Mono", monospace;
  --rand: clamp(20px, 6vw, 130px);
  --abstand: clamp(14px, min(2.1vw, 3.2vh), 42px);
  position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; max-height: none;
  padding: 0; border: 0; margin: 0; color: var(--papier); background: #100e0c;
  box-sizing: border-box; overflow: auto; overscroll-behavior: contain; color-scheme: dark;
  text-align: left; cursor: auto; letter-spacing: normal;
  font: 500 clamp(15px, min(1.38vw, 2.45vh), 26px)/1.32 "Segoe UI Variable Text","Segoe UI","Helvetica Neue",Arial,"Liberation Sans",sans-serif;
}
dialog[data-plattenwahl]::backdrop { background: #100e0c }
[data-plattenwahl] *, [data-plattenwahl] *::before, [data-plattenwahl] *::after { box-sizing: border-box }
[data-plattenwahl] .pw-rahmen {
  position: relative; isolation: isolate; overflow: hidden; min-height: 100vh; min-height: 100dvh;
  display: grid; grid-template-columns: minmax(0,1fr); background: radial-gradient(ellipse at 86% 28%,#664329,#15120f 65%);
}
[data-plattenwahl] .pw-foto, [data-plattenwahl] .pw-rahmen::after {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 54%; z-index: -2
}
[data-plattenwahl] .pw-rahmen::after {
  content: ""; z-index: -1;
  background: linear-gradient(90deg, #0b0908ea 0%, #110e0baf 36%, #120f0c26 84%),
    linear-gradient(180deg, #100e0c94, #100e0c12 24%, #120e0d47 44%, #0c0b09fa 93%)
}
[data-plattenwahl] .pw-innen {
  width: min(100% - var(--rand) * 2, 66em); min-width: 0; margin: auto;
  display: grid; align-self: stretch; grid-template-columns: minmax(0,1fr); grid-template-rows: auto minmax(min-content,1fr) auto auto;
  gap: var(--abstand); padding: clamp(18px, 4.5vh, 60px) 0; margin-block: 0
}
[data-plattenwahl] button {
  appearance: none; display: inline-flex; align-items: center; justify-content: center;
  font: inherit; font-weight: 650; color: inherit; cursor: pointer; margin: 0; padding: 0;
  background: none; border: 0; border-radius: 5px; letter-spacing: normal;
  min-height: 42px; min-width: 0; text-align: left; touch-action: manipulation;
  transition: background-color .15s, border-color .15s, color .15s
}
[data-plattenwahl] kbd {
  display: inline-grid; place-items: center; font: 600 .87em/1.15 var(--mono);
  min-width: 1.8em; padding: .24em .4em; border: 1px solid #fff3da57;
  border-bottom-width: 2px; border-radius: 4px; background: #ffeecc0c; color: var(--papier)
}
[data-plattenwahl] button:focus-visible { outline: 3px solid #fff; outline-offset: 4px }
[data-plattenwahl] header, [data-plattenwahl] footer {
  display: flex; justify-content: space-between; align-items: center; gap: .75em; flex-wrap: wrap
}
[data-plattenwahl] header button {
  gap: .72em; background: #171410cf; border: 1px solid #eadbc037; padding: .5em .8em; font-size: .88em
}
[data-plattenwahl] header button:hover, [data-plattenwahl] .pw-hoer:hover { background-color: #514338 }
[data-plattenwahl] .pw-kopf { align-self: center; min-width: 0; text-shadow: 0 2px 12px #080604bb }
[data-plattenwahl] .pw-ort {
  display: flex; align-items: center; gap: .6em 1em; flex-wrap: wrap; margin-bottom: .95em;
  font: 650 .85em/1.25 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--gold)
}
[data-plattenwahl] .pw-ort strong { display: inline-flex; align-items: center; gap: .8em }
[data-plattenwahl] .pw-ort strong::before {
  content: ""; width: .56em; height: .56em; border-radius: 50%; background: #ffba55;
  box-shadow: 0 0 .92em #ffab4cc9
}
[data-plattenwahl] .pw-ort span { border-left: 1px solid #fff2d88c; padding-left: 1em; color: var(--papier) }
[data-plattenwahl] h1 {
  margin: 0; max-width: 23ch; font-size: clamp(34px, min(4.05vw, 7.1vh), 86px);
  font-weight: 720; line-height: 1.045; letter-spacing: -.038em; text-wrap: balance;
  overflow-wrap: anywhere; outline: none
}
[data-plattenwahl] .pw-paar { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--abstand); min-width: 0 }
[data-plattenwahl] .pw-huelle {
  --etikett: #ffb456; --scheibe: clamp(105px, min(12vw, 21vh), 225px); --luft: 1em;
  position: relative; display: grid; min-width: 0; color: var(--papier);
  background: linear-gradient(135deg,#312b25fa,#191713fa 70%);
  box-shadow: 0 8px 26px #05040355, inset 0 0 0 1px #f4dec144; border-radius: 9px
}
[data-plattenwahl] .pw-huelle[data-seite="b"] { --etikett: #8edbcf }
[data-plattenwahl] .pw-huelle[data-aktiv="ja"] {
  background: linear-gradient(130deg,#4b3521fa,#231b14fc 72%);
  box-shadow: 0 8px 32px #0007, inset 0 0 0 2px var(--gold), 0 0 1.6em #ffb24c1a
}
[data-plattenwahl] .pw-wahl {
  display: grid; grid-template-columns: var(--scheibe) minmax(0, 1fr); align-items: center;
  grid-template-rows: 1fr auto; gap: .9em 1.1em; padding: var(--luft); border-radius: inherit
}
[data-plattenwahl] .pw-wahl:hover { background: #fff2ce0a }
[data-plattenwahl] .pw-vinyl {
  position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 1;
  border-radius: 50%; background:
    repeating-radial-gradient(circle closest-side, #15141400 0 2.2%, #f5eede19 2.6%, #0b090990 3.2%),
    conic-gradient(from 13deg,#080807,#151212 7%,#565050 12%,#171617 17%,#050506 28%,#0d0c0b 44%,#3a3530 51%,#706962 53%,#121111 59%,#060606 77%,#242424 88%,#080807);
  box-shadow: 0 6px 12px #050100a8, inset 0 0 0 1px #786c5b, inset 0 0 0 4px #0e0d0d
}
[data-plattenwahl] .pw-vinyl::before {
  content: ""; position: absolute; inset: 10%; border: 1px solid #f4e3c31f; border-radius: 50%;
  box-shadow: inset 0 0 0 5px #0908083a
}
[data-plattenwahl] .pw-vinyl span {
  position: relative; display: grid; justify-items: center; align-items: start; width: 42%; aspect-ratio: 1;
  border-radius: 50%; color: #221911; background: var(--etikett); font: 900 1.12em/1 var(--mono);
  padding-top: 6%; box-shadow: 0 0 0 .34em #0d0c0b, inset 0 0 0 2px #241c1329
}
[data-plattenwahl] .pw-vinyl span::before {
  content: ""; position: absolute; inset: 45%; border-radius: 50%; background: #15110c
}
[data-plattenwahl] .pw-vinyl span::after {
  content: ""; position: absolute; bottom: 14%; width: 49%; height: 19%;
  background: repeating-linear-gradient(110deg, #211d18 0 2px, transparent 2px 4px)
}
[data-plattenwahl] [data-ton="spielt"] .pw-vinyl span { animation: pw-umlauf 1.8s linear infinite }
@keyframes pw-umlauf { to { transform: rotate(360deg) } }
[data-plattenwahl] .pw-track { display: block; min-width: 0; overflow-wrap: anywhere; font-weight: 500 }
[data-plattenwahl] .pw-track > * { display: block }
[data-plattenwahl] .pw-tempo { color: var(--etikett); font: 700 .8em/1.2 var(--mono); letter-spacing: .07em }
[data-plattenwahl] .pw-titel { margin: .22em 0 .1em; font-size: 1.47em; font-weight: 760; line-height: 1.09; letter-spacing: -.025em }
[data-plattenwahl] .pw-artist { font-weight: 620; font-size: .98em; line-height: 1.24 }
[data-plattenwahl] .pw-farbe { margin-top: .55em; font-size: .91em; color: var(--still); line-height: 1.29 }
[data-plattenwahl] .pw-wert {
  grid-column: 1 / -1; display: flex; align-items: center; gap: .56em; border-top: 1px solid #f1ddbd2b;
  padding-top: .8em; min-height: calc(44px + .8em); font-size: .9em; color: var(--still)
}
[data-plattenwahl] .pw-wert::before {
  content: ""; width: 1em; height: 1em; border-radius: 50%; border: 1.5px solid currentColor
}
[data-plattenwahl] [data-aktiv="ja"] .pw-wert { color: var(--gold) }
[data-plattenwahl] [data-aktiv="ja"] .pw-wert::before { background: var(--gold); box-shadow: inset 0 0 0 .2em #281e15 }
[data-plattenwahl] .pw-hoer {
  position: absolute; right: var(--luft); bottom: var(--luft); height: 44px;
  padding: 0 .8em; gap: .54em; border: 1px solid #f1ddbd5e; background: #fff6db09
}
[data-plattenwahl] .pw-hoer span { font-size: .86em }
[data-plattenwahl] .pw-hoer i { width: .63em; height: .76em; background: currentColor; clip-path: polygon(0 0,100% 50%,0 100%) }
[data-plattenwahl] [data-ton="spielt"] .pw-hoer i { clip-path: none; width: .65em; height: .65em; background: var(--gold) }
[data-plattenwahl] [data-ton="fehler"] .pw-hoer { color: #ffa78f }
[data-plattenwahl] #pw-hilfe { display: flex; gap: .34em; font-size: .9em; align-items: center; color: var(--still) }
[data-plattenwahl] #pw-hilfe span { margin: 0 .36em }
[data-plattenwahl] #pw-hilfe strong { margin-left: .25em; font-weight: 550 }
[data-plattenwahl] [data-auflegen] {
  color: #1d140b; background: var(--gold); gap: 1.55em; padding: .76em 1.12em;
  border-radius: 6px; font-size: 1.1em; font-weight: 730; box-shadow: 0 5px 25px #ffae4426
}
[data-plattenwahl] [data-auflegen] kbd { color: inherit; border-color: #25150770; background: #fff5da47; font-size: .76em }
[data-plattenwahl] [data-auflegen]:hover { background: #ffda92 }
[data-plattenwahl] .pw-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) }
@media (max-width: 960px) {
  [data-plattenwahl] .pw-innen { width: 94% }
  [data-plattenwahl] .pw-huelle { --luft: .86em; --scheibe: clamp(78px,11vw,105px) }
  [data-plattenwahl] .pw-wahl { gap: .8em }
  [data-plattenwahl] .pw-titel { font-size: 1.28em }
  [data-plattenwahl] .pw-vinyl span { font-size: .85em }
}
@media (max-width: 680px) {
  [data-plattenwahl] .pw-innen { width: calc(100% - 32px); padding: 16px 0 20px; gap: 14px }
  [data-plattenwahl] .pw-huelle { --scheibe: clamp(72px,23vw,115px) }
  [data-plattenwahl] .pw-paar { grid-template-columns: minmax(0,1fr); gap: 12px }
  [data-plattenwahl] .pw-kopf { padding: .7em 0 }
  [data-plattenwahl] .pw-ort { font-size: .8em; letter-spacing: .055em; margin-bottom: .7em }
  [data-plattenwahl] h1 { font-size: clamp(26px,7vw,34px); line-height: 1.09 }
  [data-plattenwahl] .pw-wahl { gap: .5em .85em }
  [data-plattenwahl] .pw-hoer { padding: 0 .58em }
  [data-plattenwahl] .pw-wert { padding-top: .42em; min-height: calc(44px + .42em) }
  [data-plattenwahl] .pw-farbe { margin-top: .25em; font-size: .92em }
  [data-plattenwahl] footer { justify-content: center; gap: 12px }
  [data-plattenwahl] [data-auflegen] { width: 100%; justify-content: space-between }
}
@media (max-width: 360px) {
  [data-plattenwahl] .pw-hoer kbd { display: none }
  [data-plattenwahl] .pw-huelle { --scheibe: 66px; --luft: .75em }
}
@media (max-height: 590px) and (min-width: 681px) {
  [data-plattenwahl] .pw-innen { gap: 12px; padding: 13px 0 }
  [data-plattenwahl] h1 { font-size: 30px; max-width: 34ch }
  [data-plattenwahl] .pw-ort { margin-bottom: .45em }
  [data-plattenwahl] .pw-huelle { --scheibe: 92px; --luft: .76em }
  [data-plattenwahl] .pw-wahl { gap: .6em .85em }
}
@media (prefers-reduced-motion: reduce) {
  [data-plattenwahl] *, [data-plattenwahl] *::before { animation: none !important; transition: none !important }
}
`
