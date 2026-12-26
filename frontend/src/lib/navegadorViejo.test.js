import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alcanzaElNavegador } from './navegadorViejo.js'

test('este navegador alcanza', () => {
  assert.equal(alcanzaElNavegador(), true)
})

test('un iPhone con iOS 16.3 o anterior no entiende las expresiones del detector', () => {
  function SafariViejo() {
    throw new SyntaxError('Invalid regular expression: invalid group specifier name')
  }
  assert.equal(alcanzaElNavegador(SafariViejo), false)
})
