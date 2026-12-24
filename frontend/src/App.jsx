import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import InstalarApp from './components/InstalarApp.jsx'
import PanelShell from './components/PanelShell.jsx'
import Layout from './components/Layout.jsx'
import PhishGuardAcceso from './components/PhishGuardAcceso.jsx'
import RutaPrivada from './components/RutaPrivada.jsx'
import CargandoPagina from './components/CargandoPagina.jsx'
import ErrorDeCarga from './components/ErrorDeCarga.jsx'
import { conRecarga, exportado } from './lib/cargaDiferida.js'
import { esAppNativa } from './lib/esAppNativa.js'
import { paginaPara } from './lib/precarga.js'
import { destinoRevisar, destinoSafeLink } from './lib/redirecciones.js'
import MetaPagina from './components/MetaPagina.jsx'
import Revelar from './components/Revelar.jsx'

function alAbrir(importar, nombre) {
  const Componente = lazy(conRecarga(nombre ? exportado(importar, nombre) : importar))
  Componente.precargar = () => importar().catch(() => {})
  return Componente
}

const AppShell = alAbrir(() => import('./components/AppShell.jsx'))
const PerfilApp = alAbrir(() => import('./pages/PerfilApp.jsx'))
const PerfilSeccionApp = alAbrir(() => import('./pages/PerfilApp.jsx'), 'PerfilSeccionApp')
const PhishGuard = alAbrir(() => import('./pages/PhishGuard.jsx'))
const SafeLink = alAbrir(() => import('./pages/SafeLink.jsx'))
const Inicio = alAbrir(() => import('./pages/Inicio.jsx'))
const Landing = alAbrir(() => import('./pages/Landing.jsx'))
const Empresas = alAbrir(() => import('./pages/Empresas.jsx'))
const Adquirir = alAbrir(() => import('./pages/Adquirir.jsx'))
const AdquirirVuelta = alAbrir(() => import('./pages/AdquirirVuelta.jsx'))
const Piloto = alAbrir(() => import('./pages/Piloto.jsx'))
const Personas = alAbrir(() => import('./pages/Personas.jsx'))
const Privacidad = alAbrir(() => import('./pages/Privacidad.jsx'))
const Guia = alAbrir(() => import('./pages/Guia.jsx'))
const Terminos = alAbrir(() => import('./pages/Terminos.jsx'))
const Funcion = alAbrir(() => import('./pages/Funcion.jsx'))
const Contacto = alAbrir(() => import('./pages/Contacto.jsx'))
const Ingresar = alAbrir(() => import('./pages/Ingresar.jsx'))
const NoEncontrada = alAbrir(() => import('./pages/NoEncontrada.jsx'))
const Panel = alAbrir(() => import('./pages/Panel.jsx'))
const PanelHistorial = alAbrir(() => import('./pages/Panel.jsx'), 'PanelHistorial')
const PanelQr = alAbrir(() => import('./pages/PanelQr.jsx'))
const Revisar = alAbrir(() => import('./pages/Revisar.jsx'))
const Compartido = alAbrir(() => import('./pages/Compartido.jsx'))
const PanelEmpresa = alAbrir(() => import('./pages/PanelEmpresa.jsx'))
const PanelCampanas = alAbrir(() => import('./pages/PanelCampanas.jsx'))
const PanelTablero = alAbrir(() => import('./pages/PanelTablero.jsx'))
const PanelInforme = alAbrir(() => import('./pages/PanelInforme.jsx'))
const PanelPerfil = alAbrir(() => import('./pages/PanelPerfil.jsx'))
const Simulacion = alAbrir(() => import('./pages/Simulacion.jsx'))
const Reconocimiento = alAbrir(() => import('./pages/Reconocimiento.jsx'))

const PAGINAS_DE_LA_APP = [
  ['/', Inicio],
  ['/safelink', SafeLink],
  ['/safelink/qr', PanelQr],
  ['/phishguard', PhishGuard],
  ['/phishguard/empresa', PanelEmpresa],
  ['/phishguard/campanas', PanelCampanas],
  ['/phishguard/tablero', PanelTablero],
  ['/phishguard/informe', PanelInforme],
  ['/perfil', PerfilApp],
]

if (esAppNativa()) {
  AppShell.precargar()
  paginaPara(window.location.pathname, PAGINAS_DE_LA_APP)?.precargar()
}

function MarcoApp() {
  if (!esAppNativa()) return <Navigate to="/" replace />
  return <AppShell />
}

function AlSafeLink() {
  const { search } = useLocation()
  return <Navigate to={destinoSafeLink(search)} replace />
}

function AlRevisar() {
  const { search } = useLocation()
  return <Navigate to={destinoRevisar(search)} replace />
}

function Entrada() {
  if (esAppNativa()) {
    return (
      <AppShell>
        <Inicio />
      </AppShell>
    )
  }
  return <Landing />
}

function App() {
  const { pathname } = useLocation()
  return (
    <>
      <MetaPagina />
      <Revelar />
      <ErrorDeCarga ruta={pathname}>
        <Suspense fallback={<CargandoPagina />}>
          <Routes>
            <Route path="simulacion/:token" element={<Simulacion />} />
            <Route path="bien/:token" element={<Reconocimiento />} />
            <Route index element={<Entrada />} />
            <Route element={<MarcoApp />}>
              <Route path="phishguard" element={<PhishGuard />} />
              <Route path="safelink" element={<SafeLink />} />
              <Route path="safelink/enlaces" element={<AlSafeLink />} />
              <Route path="safelink/whatsapp" element={<AlSafeLink />} />
              <Route path="safelink/pdf" element={<AlSafeLink />} />
              <Route path="safelink/correo" element={<AlSafeLink />} />
              <Route path="safelink/qr" element={<PanelQr />} />
              <Route element={<PhishGuardAcceso />}>
                <Route path="phishguard/empresa" element={<PanelEmpresa />} />
                <Route path="phishguard/campanas" element={<PanelCampanas />} />
                <Route path="phishguard/tablero" element={<PanelTablero />} />
                <Route path="phishguard/informe" element={<PanelInforme />} />
              </Route>
              <Route element={<RutaPrivada />}>
                <Route path="perfil" element={<PerfilApp />} />
                <Route path="perfil/:seccion" element={<PerfilSeccionApp />} />
              </Route>
            </Route>
            <Route path="empresas" element={<Empresas />} />
            <Route path="piloto" element={<Piloto />} />
            <Route path="adquirir" element={<Adquirir />} />
            <Route path="adquirir/vuelta" element={<AdquirirVuelta />} />
            <Route path="personas" element={<Personas />} />
            <Route path="privacidad" element={<Privacidad />} />
            <Route path="guia" element={<Guia />} />
            <Route path="terminos" element={<Terminos />} />
            <Route path="funcion/:id" element={<Funcion />} />
            <Route path="contacto" element={<Contacto />} />
            <Route path="ingresar" element={<Ingresar />} />

            <Route element={<PanelShell />}>
              <Route path="revisar" element={<Revisar />} />
              <Route path="revisar/qr" element={<PanelQr />} />
              <Route path="panel/enlaces" element={<AlRevisar />} />
              <Route path="panel/whatsapp" element={<AlRevisar />} />
              <Route path="panel/pdf" element={<AlRevisar />} />
              <Route path="panel/correo" element={<AlRevisar />} />
              <Route path="panel/qr" element={<Navigate to="/revisar/qr" replace />} />
              <Route path="panel" element={<RutaPrivada />}>
                <Route index element={<Panel />} />
                <Route path="historial" element={<PanelHistorial />} />
                <Route element={<PhishGuardAcceso />}>
                  <Route path="empresa" element={<PanelEmpresa />} />
                  <Route path="campanas" element={<PanelCampanas />} />
                  <Route path="tablero" element={<PanelTablero />} />
                  <Route path="informe" element={<PanelInforme />} />
                </Route>
                <Route path="perfil" element={<PanelPerfil />} />
              </Route>
            </Route>

            <Route element={<Layout />}>
              <Route path="c/:token" element={<Compartido />} />
            </Route>
            <Route path="*" element={<NoEncontrada />} />
          </Routes>
          <InstalarApp />
        </Suspense>
      </ErrorDeCarga>
    </>
  )
}

export default App
