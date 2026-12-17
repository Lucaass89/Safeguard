import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import FilaAjuste from '../components/FilaAjuste.jsx'
import TarjetaMetrica, { ListaMetricas } from '../components/TarjetaMetrica.jsx'
import { rutaEnApp } from '../lib/esAppNativa.js'
import { nombreEmpresa } from '../lib/formato.js'
import { elegirPortapapeles, usePortapapeles } from '../lib/portapapeles.js'
import { TEMAS_AVISO, textoEstado } from '../lib/avisos.js'
import { appParaAvisos, cambiarTema, useAvisos } from '../lib/useAvisos.js'
import { useActualizacion } from '../lib/useActualizacion.js'
import { sistemaDelCelular } from '../lib/apk.js'
import { useApk } from '../lib/useApk.js'
import { BotonActualizar } from '../components/ActualizarApp.jsx'
import { textoVersion } from '../lib/actualizarApp.js'
import { supabase } from '../lib/supabase.js'
import { aplicarTema, leerPreferencia } from '../lib/tema.js'
import { useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import './Panel.css'
import { etiquetaRol, fotoDe, metodosDe, ROLES, textoMetodo } from '../lib/cuentaUsuario.js'
import './PerfilWeb.css'
import { LARGO_MINIMO, problemaDeClave } from '../lib/claveSegura.js'
import { CuidadosCuenta, Logros } from '../components/MiProgreso.jsx'
import { alternarEnLista } from '../lib/guardadoLocal.js'
import { leerVistas } from '../lib/lecciones.js'
import { estadoLista, guardarHechas, leerHechas } from '../lib/listaSeguridad.js'
import { calcularLogros } from '../lib/logros.js'
import { nivelProteccion, tonoProteccion } from '../lib/proteccion.js'
import { leerRacha, textoRacha } from '../lib/racha.js'
import { useTotalesPropios } from '../lib/useAnalisisPropios.js'

const AVISO_UNICO_ADMIN =
  'Sos el único administrador de tu empresa. Asigná a otra persona como administrador antes de eliminar tu cuenta.'

function textoEliminar(pertenece) {
  if (pertenece) return 'Se borra tu cuenta y tu historial. La empresa y sus campañas quedan.'
  if (pertenece === false) return 'Se borra tu cuenta y todo tu historial de SafeLink.'
  return null
}

function iniciales(nombre, correo) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  const base = partes.length >= 2
    ? `${partes[0][0]}${partes[partes.length - 1][0]}`
    : (partes[0] || correo.split('@')[0] || '')
  return base.slice(0, 2).toUpperCase() || '·'
}

function PerfilActividad({ usuarioId, variante }) {
  const [conteos, setConteos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError(false)

    Promise.all([
      supabase
        .from('safelink_analisis')
        .select('id', { count: 'exact', head: true })
        .eq('usuario_id', usuarioId),
      supabase
        .from('safelink_reportes')
        .select('id', { count: 'exact', head: true })
        .eq('usuario_id', usuarioId),
    ]).then(([analisis, reportes]) => {
      if (!activo) return
      if (analisis.error || reportes.error) {
        setError(true)
        setConteos(null)
        setCargando(false)
        return
      }
      setConteos({
        analisis: analisis.count ?? 0,
        reportes: reportes.count ?? 0,
      })
      setCargando(false)
    })

    return () => {
      activo = false
    }
  }, [usuarioId, intento])

  const vacio = conteos && conteos.analisis === 0 && conteos.reportes === 0

  return (
    <section className="ajuste perfil-actividad" aria-labelledby="perfil-actividad-titulo" aria-busy={cargando}>
      <div className="ajuste-cabeza">
        <h2 id="perfil-actividad-titulo">Tu actividad</h2>
      </div>
      <div className="ajuste-cuerpo">
        {cargando && <p className="perfil-estado">Cargando tu actividad…</p>}
        {!cargando && error && (
          <>
            <p className="panel-error">No pudimos leer tu actividad. Probá de nuevo en un momento.</p>
            <button type="button" className="panel-boton-borde" onClick={() => setIntento((valor) => valor + 1)}>
              Reintentar
            </button>
          </>
        )}
        {!cargando && !error && vacio && variante !== 'app' && (
          <p className="perfil-estado">Todavía no hay análisis ni reportes.</p>
        )}
        {!cargando && !error && conteos && (variante === 'app' || !vacio) && (
          <ListaMetricas columnas={2}>
            <TarjetaMetrica valor={conteos.analisis} etiqueta="Análisis" />
            <TarjetaMetrica valor={conteos.reportes} etiqueta="Reportes" />
          </ListaMetricas>
        )}
        {!cargando && !error && (
          <Link className="perfil-historial" to={rutaEnApp('/panel/historial')}>
            Ver historial
            {variante === 'app' && (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </Link>
        )}
      </div>
    </section>
  )
}

function PerfilOrganizacion({ organizacionId, rol }) {
  const [nombre, setNombre] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)
  const [intento, setIntento] = useState(0)
  const etiqueta = ROLES[rol] ?? (typeof rol === 'string' && rol.trim() ? rol.trim() : null)

  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true
    setCargando(true)
    setError(false)

    supabase
      .from('organizaciones')
      .select('nombre_empresa')
      .eq('id', organizacionId)
      .maybeSingle()
      .then(({ data, error: fallo }) => {
        if (!activo) return
        if (fallo) {
          setError(true)
          setNombre(null)
          setCargando(false)
          return
        }
        setNombre(nombreEmpresa(data?.nombre_empresa))
        setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [organizacionId, intento])

  return (
    <section className="ajuste perfil-org" aria-labelledby="perfil-org-titulo" aria-busy={cargando}>
      <div className="ajuste-cabeza">
        <h2 id="perfil-org-titulo">Organización</h2>
      </div>
      <div className="ajuste-cuerpo">
        {cargando && <p className="perfil-estado">Cargando tu empresa…</p>}
        {!cargando && error && (
          <>
            <p className="panel-error">No pudimos cargar tu empresa. Probá de nuevo en un momento.</p>
            <button type="button" className="panel-boton-borde" onClick={() => setIntento((valor) => valor + 1)}>
              Reintentar
            </button>
          </>
        )}
        {!cargando && !error && (
          <dl className="perfil-ficha">
            <div>
              <dt>Empresa</dt>
              <dd>{nombre || 'Esta empresa no tiene nombre cargado.'}</dd>
            </div>
            <div>
              <dt>Rol</dt>
              <dd>{etiqueta ? <span className="perfil-rol">{etiqueta}</span> : 'No hay un rol cargado.'}</dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  )
}

function PerfilSeguridad({ usuario }) {
  const navegar = useNavigate()
  const metodos = metodosDe(usuario)
  const texto = textoMetodo(metodos)
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [confirmarCierre, setConfirmarCierre] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const [errorCerrar, setErrorCerrar] = useState(null)
  const dialogo = useRef(null)
  const disparador = useRef(null)

  useEffect(() => {
    if (!confirmarCierre) return undefined
    const nodo = dialogo.current
    nodo?.showModal()
    return () => {
      if (nodo?.open) nodo.close()
    }
  }, [confirmarCierre])

  function abrirCierre() {
    disparador.current = document.activeElement
    setErrorCerrar(null)
    setConfirmarCierre(true)
  }

  function cerrarDialogo() {
    if (cerrando) return
    setConfirmarCierre(false)
    disparador.current?.focus?.()
  }

  async function cambiarClave(evento) {
    evento.preventDefault()
    setError(null)
    setAviso(null)

    if (nueva !== confirmar) {
      setError('La confirmación no coincide con la contraseña nueva.')
      return
    }
    if (nueva === actual) {
      setError('La contraseña nueva tiene que ser distinta de la actual.')
      return
    }

    setGuardando(true)
    const problema = await problemaDeClave(nueva)
    if (problema) {
      setGuardando(false)
      setError(problema)
      return
    }
    const { error: falloActual } = await supabase.auth.signInWithPassword({
      email: usuario.email,
      password: actual,
    })
    if (falloActual) {
      setGuardando(false)
      setError('La contraseña actual no coincide.')
      return
    }

    const { error: falloNueva } = await supabase.auth.updateUser({ password: nueva })
    setGuardando(false)
    if (falloNueva) {
      setError('No se pudo cambiar la contraseña. Probá de nuevo en un momento.')
      return
    }

    setActual('')
    setNueva('')
    setConfirmar('')
    setAviso('Listo. La próxima vez entrá con la contraseña nueva.')
  }

  async function cerrarEnTodos() {
    if (cerrando) return
    setErrorCerrar(null)
    setCerrando(true)
    sessionStorage.removeItem('sg-recibido')
    sessionStorage.removeItem(`sg-acceso:${usuario.id}`)
    const { error: fallo } = await supabase.auth.signOut({ scope: 'global' })
    if (fallo) {
      setCerrando(false)
      setErrorCerrar('No se pudo cerrar la sesión. Probá de nuevo en un momento.')
      return
    }
    navegar('/ingresar?aviso=sesion', { replace: true })
  }

  return (
    <section className="ajuste perfil-seguridad" aria-labelledby="perfil-seguridad-titulo">
      <div className="ajuste-cabeza">
        <h2 id="perfil-seguridad-titulo">Seguridad</h2>
        <p>{texto ?? 'No pudimos ver cómo entrás a la cuenta.'}</p>
      </div>
      <div className="ajuste-cuerpo">
        {metodos?.clave && (
          <form className="perfil-clave" onSubmit={cambiarClave}>
            <h3>Cambiar contraseña</h3>
            <label className="panel-campo">
              <span>Contraseña actual</span>
              <input
                type="password"
                value={actual}
                onChange={(evento) => setActual(evento.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <label className="panel-campo">
              <span>Contraseña nueva (al menos {LARGO_MINIMO} caracteres)</span>
              <input
                type="password"
                value={nueva}
                onChange={(evento) => setNueva(evento.target.value)}
                autoComplete="new-password"
                minLength={LARGO_MINIMO}
                required
              />
            </label>
            <label className="panel-campo">
              <span>Confirmación</span>
              <input
                type="password"
                value={confirmar}
                onChange={(evento) => setConfirmar(evento.target.value)}
                autoComplete="new-password"
                minLength={LARGO_MINIMO}
                required
              />
            </label>
            <div aria-live="polite">
              {error && <p className="panel-error">{error}</p>}
              {aviso && <p className="panel-aviso">{aviso}</p>}
            </div>
            <button type="submit" className="panel-boton" disabled={guardando} aria-busy={guardando}>
              {guardando ? 'Guardando…' : 'Cambiar contraseña'}
            </button>
          </form>
        )}
        <FilaAjuste
          titulo="Sesiones abiertas"
          nota="Si perdiste el celular o entraste desde otro lado, salí de SafeGuard en este dispositivo y en todos los demás."
        >
          <button type="button" className="panel-boton-borde" onClick={abrirCierre}>
            Cerrar sesión en todos los dispositivos
          </button>
        </FilaAjuste>
        {confirmarCierre && (
          <dialog
            ref={dialogo}
            className="perfil-dialogo"
            aria-modal="true"
            aria-labelledby="perfil-cierre-titulo"
            aria-describedby="perfil-cierre-texto"
            onCancel={(evento) => {
              evento.preventDefault()
              cerrarDialogo()
            }}
          >
            <h2 id="perfil-cierre-titulo">¿Cerrar sesión en todos los dispositivos?</h2>
            <p id="perfil-cierre-texto">
              Vas a salir de SafeGuard en este dispositivo y en todos los demás donde entraste. Después tenés que volver a entrar en cada uno.
            </p>
            <div aria-live="polite">
              {errorCerrar && <p className="panel-error">{errorCerrar}</p>}
            </div>
            <div className="perfil-modal-acciones">
              <button type="button" className="panel-boton-borde" onClick={cerrarDialogo} disabled={cerrando}>
                Cancelar
              </button>
              <button type="button" className="panel-boton" onClick={cerrarEnTodos} disabled={cerrando} aria-busy={cerrando}>
                {cerrando ? 'Cerrando…' : 'Cerrar en todos'}
              </button>
            </div>
          </dialog>
        )}
      </div>
    </section>
  )
}

function PreferenciaPortapapeles() {
  const { disponible, preferencia } = usePortapapeles()
  if (!disponible) return null

  return (
    <FilaAjuste
      tocable
      titulo="Detectar enlaces copiados"
      nota="Al abrir SafeGuard, te ofrece revisar el enlace que copiaste. Android avisa cada vez que se lee lo copiado."
    >
      <input
        type="checkbox"
        role="switch"
        className="perfil-interruptor"
        checked={preferencia === 'si'}
        onChange={(evento) => elegirPortapapeles(evento.target.checked)}
      />
    </FilaAjuste>
  )
}

function AppParaAndroid() {
  const apk = useApk()
  const [bajando, setBajando] = useState(false)
  const sistema = sistemaDelCelular(window.navigator.userAgent, window.navigator.platform, window.navigator.maxTouchPoints)
  if (sistema !== 'android') return null

  return (
    <section className="ajuste perfil-preferencias" aria-labelledby="perfil-app-titulo">
      <div className="ajuste-cabeza">
        <h2 id="perfil-app-titulo">App para el celular</h2>
      </div>
      <div className="ajuste-cuerpo">
        <p className="perfil-ayuda">
          {bajando
            ? 'Cuando termine, tocá la notificación de Android y elegí Instalar. Después entrá con la misma cuenta.'
            : 'Con la app revisás QR y lo que te comparten por WhatsApp, y te llegan los avisos al celular.'}
        </p>
        {!bajando && (
          <a className="panel-boton" href={apk} download onClick={() => setBajando(true)}>
            Bajar la app de Android
          </a>
        )}
      </div>
    </section>
  )
}

function VersionApp() {
  const { ultima, hayNueva, estado, instalada, enApp, esWeb } = useActualizacion()
  if (!enApp) return null

  return (
    <FilaAjuste titulo="Versión de la app" nota={textoVersion({ instalada, ultima, estado })} apilado={esWeb}>
      {hayNueva ? <BotonActualizar ultima={ultima} /> : null}
      {esWeb && ultima ? <BotonActualizar ultima={ultima} nueva /> : null}
    </FilaAjuste>
  )
}

function CelularesConAvisos() {
  const avisos = useAvisos()
  const [datos, setDatos] = useState(null)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let activo = true
    supabase.rpc('push_mis_dispositivos').then(({ data, error }) => {
      if (activo && !error) setDatos(Array.isArray(data) ? data[0] : data)
    })
    return () => {
      activo = false
    }
  }, [aviso])

  if (!datos || !datos.cantidad) return null
  const otros = avisos.token ? datos.cantidad - 1 : datos.cantidad

  async function borrarOtros() {
    const { data, error } = await supabase.rpc('push_borrar_otros', { p_token: avisos.token ?? '' })
    setAviso(error ? 'No se pudo. Probá de nuevo en un rato.' : `Listo: ${data} ${data === 1 ? 'celular dejó' : 'celulares dejaron'} de recibir avisos.`)
  }

  return (
    <FilaAjuste
      titulo="Celulares con avisos"
      nota={
        aviso ||
        (datos.cantidad === 1 ? 'Los avisos de tu cuenta llegan a 1 celular.' : `Los avisos de tu cuenta llegan a ${datos.cantidad} celulares.`)
      }
      apilado={otros > 0}
    >
      {otros > 0 && !aviso ? (
        <button type="button" className="panel-boton-borde" onClick={borrarOtros}>
          Dejar de avisar en los demás
        </button>
      ) : null}
    </FilaAjuste>
  )
}

function PreferenciaAvisos() {
  const avisos = useAvisos()
  const app = appParaAvisos()
  if (app === 'web') return null
  if (app === 'pwa') {
    return <FilaAjuste titulo="Avisos al celular" nota="Llegan con la app de Android. Bajala desde Versión de la app." />
  }
  if (app === 'vieja') {
    return <FilaAjuste titulo="Avisos al celular" nota="Para recibir avisos, actualizá la app desde Versión de la app." />
  }

  return (
    <>
      <FilaAjuste
        titulo="Avisos al celular"
        nota={
          avisos.permiso === 'no'
            ? 'Android no dio permiso. Activalos en Ajustes › Aplicaciones › SafeGuard › Notificaciones.'
            : textoEstado(avisos)
        }
      />
      {TEMAS_AVISO.map((tema) => (
        <FilaAjuste key={tema.id} tocable titulo={tema.titulo} nota={tema.nota}>
          <input
            type="checkbox"
            role="switch"
            className="perfil-interruptor"
            checked={avisos.activos && avisos.temas[tema.id]}
            onChange={(evento) => cambiarTema(tema.id, evento.target.checked)}
          />
        </FilaAjuste>
      ))}
    </>
  )
}

const TEMAS = [
  { id: 'claro', etiqueta: 'Claro' },
  { id: 'oscuro', etiqueta: 'Oscuro' },
  { id: 'sistema', etiqueta: 'Sistema' },
]

function PreferenciaTema() {
  const [preferencia, setPreferencia] = useState(leerPreferencia)

  function elegir(siguiente) {
    aplicarTema(siguiente)
    setPreferencia(siguiente)
  }

  return (
    <FilaAjuste titulo="Tema" tituloId="perfil-tema-titulo" apilado>
      <div className="perfil-tema-opciones" role="radiogroup" aria-labelledby="perfil-tema-titulo">
        {TEMAS.map((tema) => (
          <label key={tema.id} className="perfil-tema-opcion">
            <input
              type="radio"
              name="perfil-tema"
              value={tema.id}
              checked={preferencia === tema.id}
              onChange={() => elegir(tema.id)}
            />
            <span>{tema.etiqueta}</span>
          </label>
        ))}
      </div>
    </FilaAjuste>
  )
}

function IconoBajar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
    </svg>
  )
}

function nombreInicial(usuario) {
  const meta = usuario.user_metadata ?? {}
  const nombre = (meta.full_name || meta.name || '').trim()
  if (!nombre || nombre === usuario.email) return ''
  return nombre
}

function AnilloProteccion({ porcentaje }) {
  const radio = 52
  const largo = 2 * Math.PI * radio
  return (
    <span className={`pw-anillo pw-anillo-${tonoProteccion(porcentaje)}`} aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radio} className="pw-anillo-fondo" />
        {porcentaje > 0 ? (
          <circle
            cx="60"
            cy="60"
            r={radio}
            className="pw-anillo-avance"
            strokeDasharray={largo}
            strokeDashoffset={largo * (1 - porcentaje / 100)}
          />
        ) : null}
      </svg>
      <strong>
        {porcentaje}
        <small>%</small>
      </strong>
    </span>
  )
}

function abrirLista() {
  const lista = document.getElementById('prog-lista')
  if (!lista) return
  lista.open = true
  const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  lista.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' })
  lista.querySelector('summary')?.focus({ preventScroll: true })
}

function ProteccionWeb({ nivel }) {
  return (
    <section className="pw-proteccion" aria-labelledby="pw-proteccion-titulo">
      <AnilloProteccion porcentaje={nivel.porcentaje} />
      <div className="pw-proteccion-texto">
        <p className="pw-eti">Tu protección</p>
        <h2 id="pw-proteccion-titulo">{nivel.frase}</h2>
        <p className="visualmente-oculto">Nivel de protección: {nivel.porcentaje} por ciento.</p>
        {nivel.proximo?.id === 'lista' ? (
          <>
            <p>Lo que más suma ahora: {nivel.proximo.consejo}</p>
            <button type="button" className="pw-proteccion-boton" onClick={abrirLista}>
              {nivel.proximo.accion}
            </button>
          </>
        ) : (
          <p>Tenés todo lo importante hecho.</p>
        )}
      </div>
    </section>
  )
}

function CabeceraPerfilWeb({ usuario, nombre, correo, rol, nivel }) {
  const foto = fotoDe(usuario)
  const etiqueta = etiquetaRol(rol)
  const metodo = textoMetodo(metodosDe(usuario))
  return (
    <header className="pw-hero">
      <div className="pw-hero-adentro">
        <div className="pw-persona">
          {foto ? (
            <img className="pw-foto" src={foto} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="pw-foto pw-foto-iniciales" aria-hidden="true">
              {iniciales(nombre, correo)}
            </span>
          )}
          <div className="pw-quien">
            <p className="pw-eti">Tu perfil</p>
            <h1>{nombre || 'Tu cuenta'}</h1>
            {correo ? <p className="pw-correo">{correo}</p> : null}
            <ul className="pw-chips">
              {etiqueta ? <li>{etiqueta}</li> : null}
              {metodo ? <li>{metodo.replace(/\.$/, '')}</li> : null}
            </ul>
          </div>
        </div>
        <ProteccionWeb nivel={nivel} />
      </div>
    </header>
  )
}

function useCantidadReportes(usuarioId) {
  const [cantidad, setCantidad] = useState(null)
  useEffect(() => {
    let activo = true
    supabase
      .from('safelink_reportes')
      .select('id', { count: 'exact', head: true })
      .eq('usuario_id', usuarioId)
      .then(({ count, error }) => {
        if (activo) setCantidad(error ? null : count ?? 0)
      })
    return () => {
      activo = false
    }
  }, [usuarioId])
  return cantidad
}

function ProgresoWeb({ usuarioId, listaCompleta }) {
  const totales = useTotalesPropios()
  const reportes = useCantidadReportes(usuarioId)
  const [racha] = useState(() => leerRacha())
  const [vistas] = useState(() => leerVistas())
  const logros = calcularLogros(
    { peligrosos: totales.peligrosos, total: totales.total, mejorRacha: racha.mejor, listaCompleta, lecciones: vistas.length },
    { enWeb: true },
  )
  const pie = [textoRacha(racha), reportes ? `${reportes} ${reportes === 1 ? 'reporte enviado' : 'reportes enviados'}` : '']
    .filter(Boolean)
    .join(' · ')
  const valor = (numero) => (totales.cargando ? '–' : numero)

  return (
    <div className="pw-progreso">
      <Logros logros={logros} />
      <section className="pw-revisado" aria-labelledby="pw-revisado-titulo" aria-busy={totales.cargando}>
        <div className="pw-revisado-cabeza">
          <h2 id="pw-revisado-titulo">Lo que revisaste</h2>
          <Link to="/panel/historial">Ver historial</Link>
        </div>
        <ul className="pw-luces">
          <li className="pw-luz pw-luz-verde">
            <strong>{valor(totales.seguros)}</strong>
            <span>Seguros</span>
          </li>
          <li className="pw-luz pw-luz-amarillo">
            <strong>{valor(totales.dudosos)}</strong>
            <span>Precaución</span>
          </li>
          <li className="pw-luz pw-luz-rojo">
            <strong>{valor(totales.peligrosos)}</strong>
            <span>Peligrosos</span>
          </li>
        </ul>
        {pie ? <p className="pw-revisado-pie">{pie}</p> : null}
      </section>
    </div>
  )
}

function PanelPerfil({ variante, seccion = null }) {
  const { sesion } = useSesion()
  const { pertenece, cargando: cargandoMembresia, rol, organizacionId, unicoAdmin } = useMembresia()
  const usuario = sesion.user
  const navegar = useNavigate()
  const [nombre, setNombre] = useState(() => nombreInicial(usuario))
  const [guardado, setGuardado] = useState(() => nombreInicial(usuario))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [confirmacion, setConfirmacion] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [errorBorrar, setErrorBorrar] = useState(null)
  const [exportando, setExportando] = useState(false)
  const [errorExportar, setErrorExportar] = useState(null)
  const [confirmarSalir, setConfirmarSalir] = useState(false)
  const [saliendo, setSaliendo] = useState(false)
  const [errorSalir, setErrorSalir] = useState(null)
  const [editando, setEditando] = useState(false)
  const [hechas, setHechas] = useState(() => leerHechas())
  const dialogo = useRef(null)
  const dialogoSalir = useRef(null)
  const campoConfirmar = useRef(null)
  const disparador = useRef(null)
  const campoNombre = useRef(null)
  const botonEditar = useRef(null)
  const volverAlBoton = useRef(false)
  const cambio = nombre.trim() !== guardado
  const correo = usuario.email ?? ''
  const puedeBorrar = confirmacion.trim().toLowerCase() === correo.trim().toLowerCase() && correo !== ''
  const textoBorrar = textoEliminar(pertenece)
  const bloqueado = unicoAdmin === true

  useEffect(() => {
    if (!modalAbierto) return undefined
    const nodo = dialogo.current
    nodo?.showModal()
    campoConfirmar.current?.focus()
    return () => {
      if (nodo?.open) nodo.close()
    }
  }, [modalAbierto])

  useEffect(() => {
    if (editando) {
      campoNombre.current?.focus()
      return
    }
    if (volverAlBoton.current) {
      volverAlBoton.current = false
      botonEditar.current?.focus()
    }
  }, [editando])

  function alternarTarea(id) {
    const nuevas = alternarEnLista(hechas, id)
    setHechas(nuevas)
    guardarHechas(nuevas)
  }

  function alEscribir(evento) {
    setNombre(evento.target.value)
    setError(null)
    setAviso(null)
  }

  function editarNombre() {
    setAviso(null)
    setError(null)
    setEditando(true)
  }

  function cancelarEdicion() {
    if (guardando) return
    setNombre(guardado)
    setError(null)
    volverAlBoton.current = true
    setEditando(false)
  }

  useEffect(() => {
    if (!confirmarSalir) return undefined
    const nodo = dialogoSalir.current
    nodo?.showModal()
    return () => {
      if (nodo?.open) nodo.close()
    }
  }, [confirmarSalir])

  function abrirSalir() {
    setErrorSalir(null)
    setConfirmarSalir(true)
  }

  function cerrarSalir() {
    if (saliendo) return
    setConfirmarSalir(false)
  }

  async function salir() {
    if (saliendo) return
    setErrorSalir(null)
    setSaliendo(true)
    sessionStorage.removeItem('sg-recibido')
    sessionStorage.removeItem(`sg-acceso:${usuario.id}`)
    const { error: fallo } = await supabase.auth.signOut()
    if (fallo) {
      setSaliendo(false)
      setErrorSalir('No se pudo cerrar la sesión. Probá de nuevo en un momento.')
    }
  }

  function abrirBorrado() {
    disparador.current = document.activeElement
    setConfirmacion('')
    setErrorBorrar(null)
    setModalAbierto(true)
  }

  function cerrarBorrado() {
    if (borrando) return
    setModalAbierto(false)
    disparador.current?.focus?.()
  }

  async function guardar(evento) {
    evento.preventDefault()
    setError(null)
    setAviso(null)

    const limpio = nombre.trim()
    if (!limpio) {
      setError('Escribí el nombre con el que querés que te salude el panel.')
      return
    }

    setGuardando(true)
    const { error: fallo } = await supabase.auth.updateUser({
      data: { full_name: limpio, name: limpio },
    })
    setGuardando(false)

    if (fallo) {
      setError('No se pudo guardar el nombre. Probá de nuevo en un momento.')
      return
    }

    setNombre(limpio)
    setGuardado(limpio)
    setAviso('Listo. Así te vamos a saludar cuando entres.')
    if (editando) {
      volverAlBoton.current = true
      setEditando(false)
    }
  }

  async function exportar() {
    setErrorExportar(null)
    setExportando(true)

    const [analisis, reportes] = await Promise.all([
      supabase
        .from('safelink_analisis')
        .select('url_analizada, dominio, nivel_riesgo, explicacion, puntuacion_riesgo, entrada, fecha_analisis')
        .order('fecha_analisis', { ascending: false }),
      supabase
        .from('safelink_reportes')
        .select('dominio, motivo, estado, cierre, origin_type, fecha_reporte')
        .order('fecha_reporte', { ascending: false }),
    ])

    setExportando(false)

    if (analisis.error || reportes.error) {
      setErrorExportar('No se pudieron exportar tus datos. Probá de nuevo en un momento.')
      return
    }

    const datos = {
      cuenta: {
        id: usuario.id,
        correo,
        nombre: nombreInicial(usuario) || null,
        creado_en: usuario.created_at,
      },
      analisis: analisis.data ?? [],
      reportes: reportes.data ?? [],
    }
    const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(archivo)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = 'safeguard-mis-datos.json'
    enlace.click()
    URL.revokeObjectURL(url)
  }

  async function mensajeBorrado(fallo) {
    const respuesta = fallo?.context
    if (respuesta && typeof respuesta.json === 'function') {
      try {
        const cuerpo = await respuesta.json()
        if (cuerpo?.codigo === 'unico_admin') return AVISO_UNICO_ADMIN
      } catch {
        /* el cuerpo no era json */
      }
    }
    return 'No se pudo eliminar la cuenta. Probá de nuevo en un momento.'
  }

  async function eliminarCuenta(evento) {
    evento.preventDefault()
    if (!puedeBorrar || borrando || bloqueado) return

    setErrorBorrar(null)
    setBorrando(true)
    const { error: fallo } = await supabase.functions.invoke('eliminar-cuenta', { method: 'POST' })
    if (fallo) {
      setBorrando(false)
      setErrorBorrar(await mensajeBorrado(fallo))
      return
    }

    sessionStorage.removeItem('sg-recibido')
    sessionStorage.removeItem(`sg-acceso:${usuario.id}`)
    await supabase.auth.signOut({ scope: 'local' })
    navegar('/')
  }

  const enApp = variante === 'app'
  const nombreVisible = guardado.trim()
  const mostrar = (nombre) => !enApp || !seccion || seccion === nombre

  if (!enApp) {
    const lista = estadoLista(hechas, { enWeb: true })
    const nivel = nivelProteccion({ avisos: null, portapapeles: null, app: null, listaListas: lista.listas, listaTotal: lista.total })
    return (
      <div className="panel panel-personas perfil perfil-web">
        <CabeceraPerfilWeb usuario={usuario} nombre={nombreVisible} correo={correo} rol={pertenece ? rol : null} nivel={nivel} />
        <ProgresoWeb usuarioId={usuario.id} listaCompleta={lista.completa} />
        <div className="pw-grid">
          <div className="pw-col pw-tarjeta">
            <section className="ajuste perfil-cuenta" aria-labelledby="perfil-cuenta-titulo">
              <div className="ajuste-cabeza">
                <h2 id="perfil-cuenta-titulo">Cuenta</h2>
              </div>
              <form className="ajuste-cuerpo" onSubmit={guardar}>
                <label className="panel-campo">
                  <span>Nombre</span>
                  <input type="text" value={nombre} onChange={alEscribir} autoComplete="name" required />
                </label>
                <label className="panel-campo">
                  <span>Correo</span>
                  <span className="perfil-correo">
                    <input type="email" value={usuario.email ?? ''} readOnly aria-readonly="true" />
                    <svg className="perfil-candado" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                </label>
                <div aria-live="polite">
                  {error && <p className="panel-error">{error}</p>}
                  {aviso && <p className="panel-aviso">{aviso}</p>}
                </div>
                <button type="submit" className="panel-boton" disabled={!cambio || guardando} aria-busy={guardando}>
                  {guardando ? 'Guardando…' : 'Guardar'}
                </button>
              </form>
            </section>
            {pertenece && <PerfilOrganizacion organizacionId={organizacionId} rol={rol} />}
            <section className="ajuste perfil-preferencias" aria-labelledby="perfil-apariencia-titulo">
              <div className="ajuste-cabeza">
                <h2 id="perfil-apariencia-titulo">Apariencia</h2>
              </div>
              <div className="ajuste-cuerpo">
                <PreferenciaTema />
              </div>
            </section>
            <AppParaAndroid />
            <section className="ajuste perfil-datos" aria-labelledby="perfil-datos-titulo">
              <div className="ajuste-cabeza">
                <h2 id="perfil-datos-titulo">Tus datos</h2>
              </div>
              <div className="ajuste-cuerpo">
                <button type="button" className="perfil-exportar" onClick={exportar} disabled={exportando} aria-busy={exportando}>
                  <IconoBajar />
                  {exportando ? 'Exportando…' : 'Exportar mis datos'}
                </button>
                <div aria-live="polite">
                  {errorExportar && <p className="panel-error">{errorExportar}</p>}
                </div>
              </div>
            </section>
          </div>
          <div className="pw-col">
            <PerfilSeguridad usuario={usuario} />
            <CuidadosCuenta estado={lista} onAlternar={alternarTarea} abiertaAlEmpezar />
            <section className="ajuste perfil-peligro" aria-labelledby="perfil-peligro-titulo">
              <div className="ajuste-cabeza">
                <h2 id="perfil-peligro-titulo">Zona de peligro</h2>
              </div>
              <div className="ajuste-cuerpo">
                <p id="perfil-borrar-ayuda" className="perfil-ayuda">
                  {bloqueado ? AVISO_UNICO_ADMIN : [textoBorrar, 'No se puede deshacer.'].filter(Boolean).join(' ')}
                </p>
                {bloqueado && (
                  <Link className="perfil-asignar" to="/contacto">
                    Pedir que asignemos otro administrador
                  </Link>
                )}
                <button
                  type="button"
                  className="perfil-borrar"
                  onClick={abrirBorrado}
                  disabled={cargandoMembresia || bloqueado}
                  aria-describedby="perfil-borrar-ayuda"
                >
                  Eliminar cuenta
                </button>
              </div>
            </section>
          </div>
        </div>

        {modalAbierto && (
          <dialog
            ref={dialogo}
            className="perfil-modal"
            aria-modal="true"
            aria-labelledby="perfil-borrar-titulo"
            aria-describedby="perfil-borrar-texto"
            onCancel={(evento) => {
              evento.preventDefault()
              cerrarBorrado()
            }}
          >
            <form onSubmit={eliminarCuenta}>
              <h2 id="perfil-borrar-titulo">Eliminar cuenta</h2>
              <p id="perfil-borrar-texto">
                {textoBorrar} No se puede deshacer. Escribí tu correo para confirmar.
              </p>
              <label className="panel-campo">
                <span>Correo</span>
                <input
                  ref={campoConfirmar}
                  type="email"
                  value={confirmacion}
                  onChange={(evento) => setConfirmacion(evento.target.value)}
                  autoComplete="off"
                  aria-describedby="perfil-borrar-texto"
                />
              </label>
              <div aria-live="polite">
                {errorBorrar && <p className="panel-error">{errorBorrar}</p>}
              </div>
              <div className="perfil-modal-acciones">
                <button type="button" className="panel-boton-borde" onClick={cerrarBorrado} disabled={borrando}>
                  Cancelar
                </button>
                <button type="submit" className="perfil-borrar" disabled={!puedeBorrar || borrando} aria-busy={borrando}>
                  {borrando ? 'Eliminando…' : 'Eliminar mi cuenta'}
                </button>
              </div>
            </form>
          </dialog>
        )}

      </div>
    )
  }

  return (
    <div className={enApp ? 'panel panel-personas perfil perfil-app' : 'panel panel-personas perfil'}>
      {mostrar('cuenta') && (
      <header className="panel-header">
        <span className="perfil-avatar" aria-hidden="true">{iniciales(nombreVisible, correo)}</span>
        {enApp && editando ? (
          <form className="perfil-quien perfil-editar" onSubmit={guardar}>
            <label className="panel-campo">
              <span>Nombre</span>
              <input
                ref={campoNombre}
                type="text"
                value={nombre}
                onChange={alEscribir}
                onKeyDown={(evento) => {
                  if (evento.key === 'Escape') cancelarEdicion()
                }}
                autoComplete="name"
                required
              />
            </label>
            <div className="perfil-editar-acciones">
              <button type="button" className="panel-boton-borde" onClick={cancelarEdicion} disabled={guardando}>
                Cancelar
              </button>
              <button type="submit" className="panel-boton" disabled={!cambio || guardando} aria-busy={guardando}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        ) : enApp ? (
          <div className="perfil-quien">
            <h1 id="perfil-cuenta-titulo">{nombreVisible || 'Tu perfil'}</h1>
            {correo && <p>{correo}</p>}
            <button ref={botonEditar} type="button" className="perfil-editar-boton" onClick={editarNombre}>
              {nombreVisible ? 'Editar nombre' : 'Agregar tu nombre'}
            </button>
          </div>
        ) : (
          <h1>Tu perfil</h1>
        )}
      </header>
      )}

      {enApp && mostrar('cuenta') && (
        <div className="perfil-cuenta-estado" aria-live="polite">
          {error && <p className="panel-error">{error}</p>}
          {aviso && <p className="panel-aviso">{aviso}</p>}
        </div>
      )}

      {!enApp && (
        <section className="ajuste perfil-cuenta" aria-labelledby="perfil-cuenta-titulo">
          <div className="ajuste-cabeza">
            <h2 id="perfil-cuenta-titulo">Cuenta</h2>
          </div>
          <form className="ajuste-cuerpo" onSubmit={guardar}>
            <label className="panel-campo">
              <span>Nombre</span>
              <input
                type="text"
                value={nombre}
                onChange={alEscribir}
                autoComplete="name"
                required
              />
            </label>
            <label className="panel-campo">
              <span>Correo</span>
              <span className="perfil-correo">
                <input type="email" value={usuario.email ?? ''} readOnly aria-readonly="true" />
                <svg className="perfil-candado" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </span>
            </label>
            <div aria-live="polite">
              {error && <p className="panel-error">{error}</p>}
              {aviso && <p className="panel-aviso">{aviso}</p>}
            </div>
            <button type="submit" className="panel-boton" disabled={!cambio || guardando} aria-busy={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </form>
        </section>
      )}

      {!seccion && <PerfilActividad usuarioId={usuario.id} variante={variante} />}
      {!seccion && pertenece && <PerfilOrganizacion organizacionId={organizacionId} rol={rol} />}
      {mostrar('seguridad') && <PerfilSeguridad usuario={usuario} />}

      {mostrar('datos') && (
      <section className="ajuste perfil-datos" aria-labelledby="perfil-datos-titulo">
        <div className="ajuste-cabeza">
          <h2 id="perfil-datos-titulo">Tus datos</h2>
        </div>
        <div className="ajuste-cuerpo">
          <button type="button" className="perfil-exportar" onClick={exportar} disabled={exportando} aria-busy={exportando}>
            <IconoBajar />
            {exportando ? 'Exportando…' : 'Exportar mis datos'}
          </button>
          <div aria-live="polite">
            {errorExportar && <p className="panel-error">{errorExportar}</p>}
          </div>
          {enApp && seccion === 'datos' && (
            <p className="perfil-legales">
              <Link to="/privacidad">Política de privacidad</Link>
              <Link to="/terminos">Términos y condiciones</Link>
            </p>
          )}
        </div>
      </section>
      )}

      {enApp && seccion === 'apariencia' && (
        <section className="ajuste perfil-preferencias" aria-labelledby="perfil-apariencia-titulo">
          <div className="ajuste-cabeza">
            <h2 id="perfil-apariencia-titulo">Apariencia</h2>
          </div>
          <PreferenciaTema />
          <PreferenciaPortapapeles />
        </section>
      )}

      {enApp && seccion === 'avisos' && (
        <section className="ajuste perfil-preferencias" aria-labelledby="perfil-avisos-titulo">
          <div className="ajuste-cabeza">
            <h2 id="perfil-avisos-titulo">Avisos al celular</h2>
          </div>
          <PreferenciaAvisos />
          <CelularesConAvisos />
        </section>
      )}

      {enApp && seccion === 'version' && (
        <section className="ajuste perfil-preferencias" aria-labelledby="perfil-version-titulo">
          <div className="ajuste-cabeza">
            <h2 id="perfil-version-titulo">Versión de la app</h2>
          </div>
          <VersionApp />
        </section>
      )}

      {enApp && !seccion && (
        <section className="ajuste perfil-preferencias" aria-labelledby="perfil-preferencias-titulo">
          <div className="ajuste-cabeza">
            <h2 id="perfil-preferencias-titulo">Preferencias</h2>
          </div>
          <PreferenciaTema />
          <PreferenciaPortapapeles />
          <PreferenciaAvisos />
          <VersionApp />
        </section>
      )}

      {enApp && mostrar('cuenta') && (
        <div className="perfil-salir-zona">
          <button type="button" className="perfil-salir" onClick={abrirSalir}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 7V5.5A1.5 1.5 0 0 1 11.5 4h6A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 10 18.5V17" />
              <path d="M13 12H4M6.5 9.5 4 12l2.5 2.5" />
            </svg>
            Cerrar sesión
          </button>
        </div>
      )}

      {enApp && confirmarSalir && (
        <dialog
          ref={dialogoSalir}
          className="perfil-dialogo"
          aria-modal="true"
          aria-labelledby="perfil-salir-titulo"
          aria-describedby="perfil-salir-texto"
          onCancel={(evento) => {
            evento.preventDefault()
            cerrarSalir()
          }}
        >
          <h2 id="perfil-salir-titulo">¿Cerrar sesión?</h2>
          <p id="perfil-salir-texto">Vas a salir de SafeGuard en este dispositivo. En los demás seguís con la sesión abierta.</p>
          <div aria-live="polite">
            {errorSalir && <p className="panel-error">{errorSalir}</p>}
          </div>
          <div className="perfil-modal-acciones">
            <button type="button" className="panel-boton-borde" onClick={cerrarSalir} disabled={saliendo}>
              Cancelar
            </button>
            <button type="button" className="panel-boton" onClick={salir} disabled={saliendo} aria-busy={saliendo}>
              {saliendo ? 'Cerrando…' : 'Cerrar sesión'}
            </button>
          </div>
        </dialog>
      )}

      {mostrar('cuenta') && (
      <section className="ajuste perfil-peligro" aria-labelledby="perfil-peligro-titulo">
        <div className="ajuste-cabeza">
          <h2 id="perfil-peligro-titulo">Zona de peligro</h2>
        </div>
        <div className="ajuste-cuerpo">
          <p id="perfil-borrar-ayuda" className="perfil-ayuda">
            {bloqueado ? AVISO_UNICO_ADMIN : [textoBorrar, 'No se puede deshacer.'].filter(Boolean).join(' ')}
          </p>
          {/* TODO: falta una función para asignar otro administrador; mientras tanto se pide por Contacto. */}
          {bloqueado && (
            <Link className="perfil-asignar" to="/contacto">
              Pedir que asignemos otro administrador
            </Link>
          )}
          <button
            type="button"
            className="perfil-borrar"
            onClick={abrirBorrado}
            disabled={cargandoMembresia || bloqueado}
            aria-describedby="perfil-borrar-ayuda"
          >
            Eliminar cuenta
          </button>
        </div>
      </section>
      )}

      {modalAbierto && (
        <dialog
          ref={dialogo}
          className="perfil-modal"
          aria-modal="true"
          aria-labelledby="perfil-borrar-titulo"
          aria-describedby="perfil-borrar-texto"
          onCancel={(evento) => {
            evento.preventDefault()
            cerrarBorrado()
          }}
        >
          <form onSubmit={eliminarCuenta}>
            <h2 id="perfil-borrar-titulo">Eliminar cuenta</h2>
            <p id="perfil-borrar-texto">
              {textoBorrar} No se puede deshacer. Escribí tu correo para confirmar.
            </p>
            <label className="panel-campo">
              <span>Correo</span>
              <input
                ref={campoConfirmar}
                type="email"
                value={confirmacion}
                onChange={(evento) => setConfirmacion(evento.target.value)}
                autoComplete="off"
                aria-describedby="perfil-borrar-texto"
              />
            </label>
            <div aria-live="polite">
              {errorBorrar && <p className="panel-error">{errorBorrar}</p>}
            </div>
            <div className="perfil-modal-acciones">
              <button type="button" className="panel-boton-borde" onClick={cerrarBorrado} disabled={borrando}>
                Cancelar
              </button>
              <button type="submit" className="perfil-borrar" disabled={!puedeBorrar || borrando} aria-busy={borrando}>
                {borrando ? 'Eliminando…' : 'Eliminar mi cuenta'}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  )
}

export default PanelPerfil
