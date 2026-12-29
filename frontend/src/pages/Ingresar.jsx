import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { LockSimple } from '@phosphor-icons/react/dist/csr/LockSimple'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import EscenaIngresar from '../components/EscenaIngresar.jsx'
import Marco from '../components/Marco.jsx'
import { errorDeVuelta, puedeReenviar, resultadoAlta, traducirError, vueltaDeConfirmar, vueltaDeGoogle } from '../lib/altaCuenta.js'
import { vigilarCaja } from '../lib/cajaALaVista.js'
import { entrarConClave, LARGO_MINIMO, normalizarClave, problemaDeClave } from '../lib/claveSegura.js'
import { destinoTrasIngreso, rutaEnApp, versionApp } from '../lib/esAppNativa.js'
import { supabase } from '../lib/supabase.js'
import { guardarRevision, recordarRevision, retomarRevision, RUTA_REVISAR, vuelveARevisar } from '../lib/revisionPendiente.js'
import { useSesion } from '../lib/useSesion.js'
import { elegirDestino, guardarVolver, leerVolver, olvidarVolver } from '../lib/volverTrasIngreso.js'
import './Ingresar.css'

const ESPERA_GOOGLE_MS = 2000

const avisosConocidos = {
  sesion: 'Cerramos tu sesión en todos los dispositivos. Volvé a entrar.',
  confirmado: 'Ya confirmamos tu correo. Entrá con tu contraseña, acá o en la app.',
}

function LogoGoogle() {
  return (
    <svg className="logo-google" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.96 10.71a5.41 5.41 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  )
}

function Ingresar() {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [errorAlLlegar] = useState(() => errorDeVuelta(window.location.search, window.location.hash))
  const [error, setError] = useState(errorAlLlegar)
  const [params] = useSearchParams()
  const [modo, setModo] = useState(() => (params.get('crear') === '1' ? 'crear' : 'entrar'))
  const avisoPedido = errorAlLlegar ? null : params.get('aviso')
  const avisoAlLlegar = avisosConocidos[avisoPedido] ?? null
  const [avisoLeido, setAvisoLeido] = useState(avisoPedido)
  const [aviso, setAviso] = useState(avisoAlLlegar)
  if (avisoLeido !== avisoPedido) {
    setAvisoLeido(avisoPedido)
    setAviso(avisoAlLlegar)
  }
  const [acepta, setAcepta] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [abriendoGoogle, setAbriendoGoogle] = useState(false)
  const [reenviar, setReenviar] = useState(null)
  const [reenviando, setReenviando] = useState(false)
  const { sesion, cargando } = useSesion()
  const navegar = useNavigate()

  const crearCuenta = modo === 'crear'
  const [vuelta] = useState(() => elegirDestino(params.get('volver'), leerVolver()))
  const destino = destinoTrasIngreso(vuelta)

  function cerrarIngreso() {
    olvidarVolver()
    if (vuelveARevisar(vuelta)) retomarRevision()
    else recordarRevision()
  }

  async function manejarEnvio(evento) {
    evento.preventDefault()
    setError(null)
    setAviso(null)
    setReenviar(null)
    if (crearCuenta && !acepta) {
      setError('Para crear la cuenta tenés que aceptar los términos y condiciones.')
      return
    }

    setEnviando(true)

    const credenciales = { email: correo.trim().toLowerCase(), password: normalizarClave(clave) }
    if (crearCuenta) {
      const problema = await problemaDeClave(credenciales.password)
      if (problema) {
        setEnviando(false)
        setError(problema)
        return
      }
    }
    const { data, error: fallo } = crearCuenta
      ? await supabase.auth.signUp({ ...credenciales, options: { emailRedirectTo: vueltaDeConfirmar(window.location.origin) } })
      : await entrarConClave(supabase.auth, credenciales.email, clave)

    setEnviando(false)

    if (fallo) {
      setError(traducirError(fallo))
      if (puedeReenviar(fallo)) setReenviar(credenciales.email)
      return
    }

    const resultado = crearCuenta ? resultadoAlta(data, credenciales.email) : { tipo: 'entrar' }
    if (resultado.tipo === 'entrar') {
      cerrarIngreso()
      navegar(destino, { replace: true })
      return
    }
    if (resultado.tipo === 'error') {
      setError(resultado.texto)
      return
    }

    setAviso(resultado.texto)
    setReenviar(credenciales.email)
  }

  async function reenviarCorreo() {
    if (!reenviar) return
    setReenviando(true)
    setError(null)
    const { error: fallo } = await supabase.auth.resend({
      type: 'signup',
      email: reenviar,
      options: { emailRedirectTo: vueltaDeConfirmar(window.location.origin) },
    })
    setReenviando(false)
    if (fallo) {
      setError(traducirError(fallo))
      return
    }
    setAviso(`Te mandamos el correo de nuevo a ${reenviar}. Puede tardar unos minutos.`)
  }

  async function entrarConGoogle() {
    setError(null)
    setAviso(null)
    if (crearCuenta && !acepta) {
      setError('Para crear la cuenta tenés que aceptar los términos y condiciones.')
      return
    }

    setAbriendoGoogle(true)
    setTimeout(() => setAbriendoGoogle(false), ESPERA_GOOGLE_MS)
    guardarVolver(params.get('volver'))
    if (vuelveARevisar(params.get('volver'))) guardarRevision()
    const { error: fallo } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: vueltaDeGoogle(window.location.origin, versionApp()) },
    })

    if (fallo) setError(traducirError(fallo))
  }

  function cambiarModo(nuevoModo) {
    setModo(nuevoModo)
    setError(null)
    setAviso(null)
    setReenviar(null)
    setAcepta(false)
  }

  if (cargando) {
    return (
      <Marco interior>
        <div className="acceso">
          <p className="acceso-estado">Verificando tu sesión…</p>
        </div>
      </Marco>
    )
  }

  if (sesion) {
    cerrarIngreso()
    return <Navigate to={destino} replace />
  }

  return (
    <Marco interior>
    <div className="acceso">
      <aside className="acceso-lado" aria-label="Qué es SafeGuard">
        <h2>Una cuenta para SafeLink y PhishGuard.</h2>
        <EscenaIngresar />
        <ul>
          <li>
            <strong>SafeLink</strong>
            Tu historial de lo que revisaste, la foto de cada sitio y Faro para contestar tus dudas. Gratis.
          </li>
          <li>
            <strong>PhishGuard</strong>
            Las campañas, el tablero y el informe de tu equipo, si tu organización lo usa.
          </li>
        </ul>
        <p>
          <LockSimple weight="duotone" aria-hidden="true" />
          Nunca te vamos a pedir claves ni códigos por mensaje.
        </p>
      </aside>
      <div className="acceso-caja" ref={vigilarCaja}>
        <h1>{crearCuenta ? 'Crear una cuenta' : 'Ingresar'}</h1>
        <p className="acceso-texto">
          {crearCuenta
            ? 'Con cuenta guardás tu historial en SafeLink y administrás las campañas de PhishGuard.'
            : 'Entrá con el correo con el que te registraste.'}
        </p>

        {error && error === errorAlLlegar ? (
          <p className="acceso-error" role="alert">
            {error}
          </p>
        ) : null}
        {aviso && aviso === avisoAlLlegar ? (
          <p className="acceso-aviso" role="status">
            {aviso}
          </p>
        ) : null}

        {crearCuenta && (
          <label className="acceso-acepto">
            <input
              type="checkbox"
              checked={acepta}
              onChange={(evento) => setAcepta(evento.target.checked)}
            />
            <span>
              Acepto los{' '}
              <a href="/terminos" target="_blank" rel="noreferrer">
                términos y condiciones de servicio
              </a>
              .
            </span>
          </label>
        )}

          <button
            type="button"
            className="boton-google"
            onClick={entrarConGoogle}
            disabled={abriendoGoogle || (crearCuenta && !acepta)}
          >
          <LogoGoogle />
          Continuar con Google
        </button>

        <div className="separador">
          <span>o con tu correo</span>
        </div>

        <div className="acceso-pestanas" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!crearCuenta}
            className={!crearCuenta ? 'activa' : undefined}
            onClick={() => cambiarModo('entrar')}
          >
            Ya tengo cuenta
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={crearCuenta}
            className={crearCuenta ? 'activa' : undefined}
            onClick={() => cambiarModo('crear')}
          >
            Crear cuenta
          </button>
        </div>

        <form className="acceso-form" autoCapitalize="none" onSubmit={manejarEnvio}>
          <label htmlFor="correo">Correo</label>
          <input
            id="correo"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="nombre@empresa.com"
          />

          <label htmlFor="clave">Contraseña</label>
          <input
            id="clave"
            name="password"
            type="password"
            autoComplete={crearCuenta ? 'new-password' : 'current-password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            required
            minLength={crearCuenta ? LARGO_MINIMO : 6}
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            placeholder={crearCuenta ? `Al menos ${LARGO_MINIMO} caracteres` : 'Tu contraseña'}
          />

          {error && error !== errorAlLlegar && (
            <AvisoALaVista className="acceso-error" role="alert">
              {error}
            </AvisoALaVista>
          )}
          {aviso && aviso !== avisoAlLlegar && <AvisoALaVista className="acceso-aviso">{aviso}</AvisoALaVista>}
          {reenviar && (
            <button type="button" className="acceso-reenviar" onClick={reenviarCorreo} disabled={reenviando}>
              {reenviando ? 'Mandando…' : 'Mandarme el correo de nuevo'}
            </button>
          )}

          <button
            type="submit"
            className="acceso-boton"
            disabled={enviando || (crearCuenta && !acepta)}
          >
            {enviando
              ? 'Un momento…'
              : crearCuenta
                ? 'Crear cuenta'
                : 'Ingresar'}
          </button>
        </form>
        <p className="acceso-sin-cuenta">
          ¿Solo querés revisar algo?{' '}
          <Link className="sg-enlace" to={rutaEnApp(RUTA_REVISAR)} onClick={cerrarIngreso}>
            Hacelo sin cuenta
          </Link>
        </p>
      </div>
    </div>
    </Marco>
  )
}

export default Ingresar
