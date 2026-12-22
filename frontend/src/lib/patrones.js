export const hueco = (largo) => `[^.!?;~\\n]{0,${largo}}?`
export const patron = (...partes) => new RegExp(`(?<![a-z0-9])(?:${partes.join('|')})(?![a-z0-9])`, 'g')
export const unir = (...partes) => `(?:${partes.join('|')})`
