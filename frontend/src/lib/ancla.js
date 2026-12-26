export function idDelAncla(hash) {
  const crudo = typeof hash === 'string' && hash.startsWith('#') ? hash.slice(1) : ''
  try {
    return decodeURIComponent(crudo)
  } catch {
    return crudo
  }
}
