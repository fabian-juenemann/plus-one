// dB je Platte: Rest, Glocke oder Höhen, Abgleich am Ohr.
// Spalte vier gilt nur für dieses Deck. Optional folgen Frequenz und Güte.
// Im Vorschau-Mix und auf der Instrumentalspur dieselbe Glocke benutzen.
export const GLAS = 'todo-sigue'
export const GLOCKE = [0, -5.5, 0, 0, 2050, 1.45]
// Je Platte ein Filter. Die Hand behält den Höhenregler.
export const ABGLEICH = new Map([
  // Kennung                 Rest   Mitte  Höhen  Deck
  [GLAS, GLOCKE],
  ['stand-your-ground',      [1.50,  0.00,  0.80, -0.03]],
  ['hotfixx',                [2.50,  1.50,  0.00, -0.04]],
  ['nightshift',             [1.35,  1.00,  0.00, -0.05]],
  ['cheese-burger',          [2.50,  1.35,  0.00, -0.08]],
  ['ag',                     [1.25,  1.00,  0.00, -0.06]],
  ['purgatory',              [2.75,  1.50,  0.00, -0.01]],
  ['warm-flesh',             [2.75,  1.50,  0.00,  0.00]],
  ['continuum-mechanics',    [1.75,  1.20,  0.00,  0.00]],
  ['zweitausend',            [2.50,  1.25,  0.00, -0.06]],
  ['paramo2-brendon',        [1.50,  0.90,  0.00, -0.03]]
])

export const NEUTRAL = [0, 0, 0, 0]
