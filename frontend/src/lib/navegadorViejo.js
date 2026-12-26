export function alcanzaElNavegador(Expresion = RegExp) {
  try {
    return new Expresion('(?<=a)b').test('ab')
  } catch {
    return false
  }
}
