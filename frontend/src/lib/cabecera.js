const ENLACES_WEB = [
  { destino: '/#enfoque', texto: 'Enfoque', activo: (pathname, hash) => pathname === '/' && hash === '#enfoque' },
  { destino: '/personas', texto: 'SafeLink', activo: (pathname) => pathname === '/personas' || pathname.startsWith('/revisar') },
  { destino: '/empresas', texto: 'PhishGuard', activo: (pathname, hash) => pathname === '/empresas' && hash !== '#precios' },
  { destino: '/empresas#precios', texto: 'Precios', activo: (pathname, hash) => pathname === '/empresas' && hash === '#precios' },
  { destino: '/contacto', texto: 'Contacto', activo: (pathname) => pathname === '/contacto' },
]

const ENLACES_APP = [
  { destino: '/', texto: 'Inicio', activo: (pathname) => pathname === '/' },
  { destino: '/safelink', texto: 'SafeLink', activo: (pathname) => pathname.startsWith('/safelink') },
  { destino: '/phishguard', texto: 'PhishGuard', activo: (pathname) => pathname.startsWith('/phishguard') },
  { destino: '/contacto', texto: 'Contacto', activo: (pathname) => pathname === '/contacto' },
]

export function enlacesCabecera(enApp) {
  return enApp ? ENLACES_APP : ENLACES_WEB
}
