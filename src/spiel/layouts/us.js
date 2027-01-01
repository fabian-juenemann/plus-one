/** Amerikanisch, QWERTY (ANSI). Felder und Regeln: siehe de.js. Von Hand eingetragen, freie Layoutdaten mit Fingern haben wir keine gefunden (25.12.2026). Die 6 gehört hier dem rechten Zeigefinger, Kurse sind sich darin nicht einig. */
export default {
  id: 'us', name: 'English (QWERTY)',
  reihen: [
    ['zahlen', 0, 0, [
      ['Backquote', '`', '~', 0], ['Digit1', '1', '!', 0], ['Digit2', '2', '@', 1], ['Digit3', '3', '#', 2], ['Digit4', '4', '$', 3], ['Digit5', '5', '%', 3],
      ['Digit6', '6', '^', 6], ['Digit7', '7', '&', 6], ['Digit8', '8', '*', 7], ['Digit9', '9', '(', 8], ['Digit0', '0', ')', 9], ['Minus', '-', '_', 9], ['Equal', '=', '+', 9]]],
    ['oben', 1, 1.5, [
      ['KeyQ', 'q', 'Q', 0], ['KeyW', 'w', 'W', 1], ['KeyE', 'e', 'E', 2], ['KeyR', 'r', 'R', 3], ['KeyT', 't', 'T', 3],
      ['KeyY', 'y', 'Y', 6], ['KeyU', 'u', 'U', 6], ['KeyI', 'i', 'I', 7], ['KeyO', 'o', 'O', 8], ['KeyP', 'p', 'P', 9], ['BracketLeft', '[', '{', 9], ['BracketRight', ']', '}', 9], ['Backslash', '\\', '|', 9]]],
    ['mitte', 2, 1.75, [
      ['KeyA', 'a', 'A', 0], ['KeyS', 's', 'S', 1], ['KeyD', 'd', 'D', 2], ['KeyF', 'f', 'F', 3], ['KeyG', 'g', 'G', 3],
      ['KeyH', 'h', 'H', 6], ['KeyJ', 'j', 'J', 6], ['KeyK', 'k', 'K', 7], ['KeyL', 'l', 'L', 8], ['Semicolon', ';', ':', 9], ['Quote', "'", '"', 9]]],
    ['unten', 3, 2.25, [
      ['KeyZ', 'z', 'Z', 0], ['KeyX', 'x', 'X', 1], ['KeyC', 'c', 'C', 2], ['KeyV', 'v', 'V', 3], ['KeyB', 'b', 'B', 3],
      ['KeyN', 'n', 'N', 6], ['KeyM', 'm', 'M', 6], ['Comma', ',', '<', 7], ['Period', '.', '>', 8], ['Slash', '/', '?', 9]]]
  ],
  umschaltLinks: 2.25,
  heim: ['a', 's', 'd', 'f', ' ', ' ', 'j', 'k', 'l', ';'], fuehlbar: ['f', 'j'],
  // Vorläufig, eigene Reihenfolge: Grundreihe mit e und n, damit gleich Wörter gehen, dann nach Häufigkeit im Englischen und immer beide Hände. Ob sie trägt, zeigt erst eine Simulation mit englischen Zeilen
  stufen: [
    [...'asdfjkl;en '], [...'th'], [...'ir'], [...'ou'], [...'gc'], [...'mw'], [...'py'], [...'bv'], [...'xz'],
    ['.', "'"], ['⇧l', '⇧r'], [',', '?'], ['q'],
    [...'0123456789', '-', '"', '!', ':']
  ],
  nurTor: ';', selten: 'jqxz', schonung: 'qxzj', taktfolge: 'fjdksla', laeufe: ['asdf', 'fdsa', 'jkl;', ';lkj'], klopftasten: ['f', 'j', 'd', 'k']
}
