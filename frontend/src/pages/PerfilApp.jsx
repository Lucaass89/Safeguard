import { BellRinging } from '@phosphor-icons/react/dist/csr/BellRinging'
import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight'
import { Database } from '@phosphor-icons/react/dist/csr/Database'
import { DeviceMobile } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { Flag } from '@phosphor-icons/react/dist/csr/Flag'
import { PaintBrush } from '@phosphor-icons/react/dist/csr/PaintBrush'
import { Question } from '@phosphor-icons/react/dist/csr/Question'
import { ShareNetwork } from '@phosphor-icons/react/dist/csr/ShareNetwork'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { SignOut } from '@phosphor-icons/react/dist/csr/SignOut'
import { User } from '@phosphor-icons/react/dist/csr/User'
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import Confirmar from '../components/Confirmar.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import { DibujoFamilia } from '../components/Ilustraciones.jsx'
import { cerrarSesion } from '../lib/cerrarSesion.js'
import { copiarTexto } from '../lib/copiar.js'
import { etiquetaRol, fotoDe, metodosDe } from '../lib/cuentaUsuario.js'
import {
  avisoDeCuidador,
  codigoValido,
  formatoCodigo,
  minutosRestantes,
  normalizarCodigo,
  nuevoCuidador,
  preguntaAlQuitar,
  textoVinculo,
} from '../lib/familia.js'
import { nombreEmpresa } from '../lib/formato.js'
import { alternarEnLista } from '../lib/guardadoLocal.js'
import { estadoLista, guardarHechas, leerHechas } from '../lib/listaSeguridad.js'
import { mensajeDeError, SIN_CONEXION } from '../lib/mensajeDeError.js'
import { usePortapapeles } from '../lib/portapapeles.js'
import { contarReportes, textoInvitacion } from '../lib/reportesPropios.js'
import { supabase } from '../lib/supabase.js'
import { recibeAvisos, textoEstado } from '../lib/avisos.js'
import { useTotalesPropios } from '../lib/useAnalisisPropios.js'
import { useActualizacion } from '../lib/useActualizacion.js'
import { appParaAvisos, tokenDeAvisos, useAvisos } from '../lib/useAvisos.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import PanelPerfil from './PanelPerfil.jsx'
import CuidadosCuenta from '../components/CuidadosCuenta.jsx'
import MisReportes from '../components/MisReportes.jsx'
import './PerfilApp.css'

function iniciales(nombre, correo) {
  const partes = (nombre || '').trim().split(/\s+/).filter(Boolean)
  const base = partes.length >= 2 ? `${partes[0][0]}${partes.at(-1)[0]}` : partes[0] || correo.split('@')[0] || '·'
  return base.slice(0, 2).toUpperCase()
}

function useEmpresa(organizacionId) {
  const [nombre, setNombre] = useState(undefined)
  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true
    supabase
      .from('organizaciones')
      .select('nombre_empresa')
      .eq('id', organizacionId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (activo) setNombre(error ? undefined : nombreEmpresa(data?.nombre_empresa) || null)
      })
    return () => {
      activo = false
    }
  }, [organizacionId])
  return organizacionId ? nombre : undefined
}

function useResumenCuenta(usuarioId) {
  const [resumen, setResumen] = useState({ reportes: null, familia: null })
  useEffect(() => {
    let activo = true
    Promise.all([
      contarReportes(supabase, usuarioId).then(({ cantidad }) => cantidad),
      supabase.rpc('familia_mis_vinculos').then(({ data, error }) => (error ? null : data ?? [])),
    ]).then(([reportes, familia]) => {
      if (activo) setResumen({ reportes, familia })
    })
    return () => {
      activo = false
    }
  }, [usuarioId])
  return resumen
}

function TarjetaCuenta({ usuario, membresia, empresa }) {
  const meta = usuario.user_metadata ?? {}
  const nombre = (meta.full_name || meta.name || '').trim()
  const foto = fotoDe(usuario)
  const [fotoRota, setFotoRota] = useState(false)
  const metodos = metodosDe(usuario)
  const rol = membresia.pertenece ? etiquetaRol(membresia.rol) : null

  return (
    <section className="pa-cuenta" aria-labelledby="pa-nombre">
      {foto && !fotoRota ? (
        <img className="pa-foto" src={foto} alt="" referrerPolicy="no-referrer" onError={() => setFotoRota(true)} />
      ) : (
        <span className="pa-foto pa-iniciales" aria-hidden="true">
          {iniciales(nombre, usuario.email ?? '')}
        </span>
      )}
      <div className="pa-cuenta-texto">
        <h1 id="pa-nombre">{nombre || 'Tu perfil'}</h1>
        <p>{usuario.email}</p>
        <ul className="pa-chips">
          {rol ? <li>{empresa ? `${rol} · ${empresa}` : rol}</li> : null}
          {metodos?.google ? <li>Entrás con Google</li> : metodos?.clave ? <li>Entrás con contraseña</li> : null}
        </ul>
      </div>
    </section>
  )
}

function Actividad({ totales }) {
  const sinDatos = totales.cargando || totales.error
  return (
    <section className="pa-actividad" aria-labelledby="pa-actividad-titulo" aria-busy={totales.cargando}>
      <div className="pa-fila-titulo">
        <h2 id="pa-actividad-titulo">Lo que revisaste</h2>
        <Link to="/safelink">Ver historial</Link>
      </div>
      <ul className="pa-semaforo">
        {[
          ['verde', totales.seguros, 'Seguros'],
          ['amarillo', totales.dudosos, 'Precaución'],
          ['rojo', totales.peligrosos, 'Peligrosos'],
        ].map(([color, cantidad, etiqueta]) => (
          <li key={color} className={cantidad > 0 ? `pa-foco pa-foco-${color}` : `pa-foco pa-foco-${color} pa-foco-apagado`}>
            <strong>{sinDatos ? '–' : cantidad}</strong>
            <span>{etiqueta}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function FilaMenu({ to, icono, titulo, nota, alerta = false, onClick }) {
  const contenido = (
    <>
      <IconoDuo icono={icono} tono={alerta ? 'rojo' : 'azul'} tamano="chico" />
      <span className="pa-menu-texto">
        <strong>{titulo}</strong>
        {nota ? <span>{nota}</span> : null}
      </span>
      <CaretRight className="pa-menu-ir" weight="bold" aria-hidden="true" />
    </>
  )
  return (
    <li>
      {to ? (
        <Link className="pa-menu-fila" to={to}>
          {contenido}
        </Link>
      ) : (
        <button type="button" className="pa-menu-fila" onClick={onClick}>
          {contenido}
        </button>
      )}
    </li>
  )
}

function PerfilApp() {
  const { sesion } = useSesion()
  const usuario = sesion.user
  const membresia = useMembresia()
  const empresa = useEmpresa(membresia.pertenece ? membresia.organizacionId : null)
  const admin = membresia.pertenece && esAdministrador(membresia.rol)
  const avisos = useAvisos()
  const app = appParaAvisos()
  const portapapeles = usePortapapeles()
  const actualizacion = useActualizacion()
  const totales = useTotalesPropios()
  const [hechas, setHechas] = useState(() => leerHechas())
  const [invitado, setInvitado] = useState('')
  const [saliendo, setSaliendo] = useState(false)
  const { reportes, familia } = useResumenCuenta(usuario.id)

  const lista = estadoLista(hechas, { portapapeles: portapapeles.preferencia === 'si' })

  function alternarTarea(id) {
    const nuevas = alternarEnLista(hechas, id)
    setHechas(nuevas)
    guardarHechas(nuevas)
  }

  async function invitar() {
    const texto = textoInvitacion(usuario.user_metadata?.full_name)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SafeGuard', text: texto })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    setInvitado((await copiarTexto(texto)) ? 'Copiamos el mensaje: pegalo en WhatsApp.' : 'No se pudo compartir desde acá.')
  }

  async function salir() {
    if (saliendo) return
    setSaliendo(true)
    await cerrarSesion(supabase, { usuarioId: usuario.id, token: tokenDeAvisos(), destino: '/' })
  }

  const vinculos = Array.isArray(familia) ? familia.length : 0

  return (
    <div className="pa">
      <TarjetaCuenta usuario={usuario} membresia={membresia} empresa={empresa} />

      {admin && empresa === null ? (
        <Link className="pa-alerta" to="/phishguard/empresa">
          <IconoDuo icono={Buildings} tono="amarillo" tamano="chico" />
          <span>
            <strong>Completá los datos de tu empresa</strong>
            <span>Tu empresa todavía no tiene nombre cargado.</span>
          </span>
        </Link>
      ) : null}

      <CuidadosCuenta estado={lista} onAlternar={alternarTarea} />
      <Actividad totales={totales} />

      <nav className="pa-grupos" aria-label="Ajustes">
        <section className="pa-grupo" aria-labelledby="pa-grupo-0">
          <h2 id="pa-grupo-0" className="pa-grupo-titulo">Seguridad y avisos</h2>
          <ul className="pa-menu">
            <FilaMenu
              to="/perfil/seguridad"
              icono={ShieldCheck}
              titulo="Seguridad"
              nota="Contraseña y sesiones abiertas"
            />
            <FilaMenu
              to="/perfil/avisos"
              icono={BellRinging}
              titulo="Avisos al celular"
              nota={app === 'lista' ? textoEstado(avisos) : app === 'pwa' ? 'Necesitan la app de Android' : 'Actualizá la app para recibirlos'}
            />
            <FilaMenu
              to="/perfil/familia"
              icono={UsersThree}
              titulo="Cuidar a un familiar"
              nota={vinculos > 0 ? `${vinculos} ${vinculos === 1 ? 'persona vinculada' : 'personas vinculadas'}` : 'Avisale a alguien si revisás algo peligroso'}
            />
          </ul>
        </section>
        <section className="pa-grupo" aria-labelledby="pa-grupo-1">
          <h2 id="pa-grupo-1" className="pa-grupo-titulo">Tu actividad</h2>
          <ul className="pa-menu">
            <FilaMenu
              to="/perfil/reportes"
              icono={Flag}
              titulo="Mis reportes"
              nota={reportes === null ? 'Lo que nos avisaste' : `${reportes} ${reportes === 1 ? 'reporte' : 'reportes'}`}
            />
            <FilaMenu icono={ShareNetwork} titulo="Invitar a alguien" nota={invitado || 'Mandale SafeGuard por WhatsApp'} onClick={invitar} />
          </ul>
        </section>
        <section className="pa-grupo" aria-labelledby="pa-grupo-2">
          <h2 id="pa-grupo-2" className="pa-grupo-titulo">La app</h2>
          <ul className="pa-menu">
            <FilaMenu to="/perfil/apariencia" icono={PaintBrush} titulo="Apariencia" nota="Tema y enlaces copiados" />
            {actualizacion.enApp ? (
              <FilaMenu
                to="/perfil/version"
                icono={DeviceMobile}
                titulo="Versión de la app"
                nota={
                  actualizacion.hayNueva
                    ? `Hay una nueva: ${actualizacion.ultima.nombre}`
                    : actualizacion.puedeBajarla
                      ? 'App web · Bajá la de Android'
                      : 'Estás al día'
                }
                alerta={actualizacion.hayNueva}
              />
            ) : null}
            <FilaMenu to="/perfil/datos" icono={Database} titulo="Tus datos y privacidad" nota="Exportar, política y términos" />
          </ul>
        </section>
        <section className="pa-grupo" aria-labelledby="pa-grupo-3">
          <h2 id="pa-grupo-3" className="pa-grupo-titulo">Ayuda y cuenta</h2>
          <ul className="pa-menu">
            <FilaMenu to="/perfil/ayuda" icono={Question} titulo="Ayuda" nota="¿Te pasó algo? Contacto" />
            <FilaMenu to="/perfil/cuenta" icono={User} titulo="Cuenta" nota="Nombre y eliminar la cuenta" />
          </ul>
        </section>
      </nav>

      <button type="button" className="pa-salir" onClick={salir} disabled={saliendo} aria-busy={saliendo}>
        <SignOut weight="bold" aria-hidden="true" />
        {saliendo ? 'Cerrando…' : 'Cerrar sesión'}
      </button>
    </div>
  )
}

const CADA_CUANTO_MIRAR = 15000

function AvisoFamilia({ aviso, donde }) {
  if (aviso?.donde !== donde) return null
  return <AvisoALaVista className="pa-aviso">{aviso.texto}</AvisoALaVista>
}

function Familia() {
  const avisos = useAvisos()
  const app = appParaAvisos()
  const [vinculos, setVinculos] = useState(null)
  const [fallo, setFallo] = useState(false)
  const [codigo, setCodigo] = useState(null)
  const [escrito, setEscrito] = useState('')
  const [aviso, setAviso] = useState(null)
  const [ocupado, setOcupado] = useState('')
  const [aQuitar, setAQuitar] = useState(null)
  const [errorQuitar, setErrorQuitar] = useState('')
  const [version, setVersion] = useState(0)
  const [ahora, setAhora] = useState(() => Date.now())
  const antesDelCodigo = useRef(null)

  useEffect(() => {
    let activo = true
    supabase.rpc('familia_mis_vinculos').then(({ data, error }) => {
      if (!activo) return
      setFallo(Boolean(error))
      if (!error) setVinculos(data ?? [])
    })
    return () => {
      activo = false
    }
  }, [version])

  useEffect(() => {
    if (!codigo) return undefined
    let activo = true

    function verSiLoUsaron() {
      if (document.hidden) return
      setAhora(Date.now())
      supabase.rpc('familia_mis_vinculos').then(({ data, error }) => {
        if (!activo) return
        if (!error) {
          const cuidador = nuevoCuidador(antesDelCodigo.current, data)
          antesDelCodigo.current ??= data ?? []
          setFallo(false)
          setVinculos(data ?? [])
          if (cuidador) {
            setAviso({ donde: 'crear', texto: avisoDeCuidador(cuidador) })
            setCodigo(null)
          }
        }
        if (minutosRestantes(codigo.vence) === 0) setCodigo(null)
      })
    }

    const reloj = window.setInterval(verSiLoUsaron, CADA_CUANTO_MIRAR)
    document.addEventListener('visibilitychange', verSiLoUsaron)
    return () => {
      activo = false
      window.clearInterval(reloj)
      document.removeEventListener('visibilitychange', verSiLoUsaron)
    }
  }, [codigo])

  async function crearCodigo() {
    if (ocupado) return
    setAviso(null)
    setOcupado('crear')
    const { data, error } = await supabase.rpc('familia_crear_codigo')
    setOcupado('')
    if (error) {
      setAviso({ donde: 'crear', texto: mensajeDeError(error, `No se pudo crear el código. ${SIN_CONEXION}`) })
      return
    }
    const fila = Array.isArray(data) ? data[0] : data
    antesDelCodigo.current = vinculos
    setAhora(Date.now())
    setCodigo(fila)
  }

  async function aceptar(evento) {
    evento.preventDefault()
    if (ocupado) return
    if (!codigoValido(escrito)) {
      setAviso({ donde: 'usar', texto: 'El código tiene 6 letras y números, por ejemplo ABC-234.' })
      return
    }
    setAviso(null)
    setOcupado('usar')
    const { data, error } = await supabase.rpc('familia_aceptar', { p_codigo: normalizarCodigo(escrito) })
    setOcupado('')
    if (error) {
      setAviso({ donde: 'usar', texto: mensajeDeError(error, `No se pudo usar el código. ${SIN_CONEXION}`) })
      return
    }
    setEscrito('')
    setAviso({ donde: 'usar', texto: `Listo: ahora cuidás a ${data}. Si revisa algo peligroso, te avisamos al celular.` })
    setVersion((valor) => valor + 1)
  }

  async function quitar() {
    setErrorQuitar('')
    setOcupado('quitar')
    const { error } = await supabase.rpc('familia_quitar', { p_otro: aQuitar.otro_id })
    setOcupado('')
    if (error) {
      setErrorQuitar(mensajeDeError(error, `No se pudo quitar. ${SIN_CONEXION}`))
      return
    }
    setAviso({ donde: 'quitar', texto: `Quitaste a ${aQuitar.nombre}.` })
    setAQuitar(null)
    setVersion((valor) => valor + 1)
  }

  const restante = codigo ? minutosRestantes(codigo.vence, new Date(ahora)) : 0

  return (
    <div className="pa-familia">
      <DibujoFamilia className="pa-familia-dibujo" />
      <p className="pa-intro">
        Si alguien de tu familia revisa algo que da <strong>rojo</strong>, quien lo cuida recibe un aviso al celular con
        el sitio, para llamarlo a tiempo. No se comparte nada más: ni el historial ni los mensajes.
      </p>

      <section className="pa-caja" aria-labelledby="pa-familia-cuidar">
        <h2 id="pa-familia-cuidar">Quiero que me cuiden</h2>
        <p>Creá un código y pasáselo a la persona de confianza. Vence a los 30 minutos.</p>
        {codigo && restante > 0 ? (
          <p className="pa-codigo">
            <strong>{formatoCodigo(codigo.codigo)}</strong>
            <span>Vence en {restante} {restante === 1 ? 'minuto' : 'minutos'}</span>
          </p>
        ) : (
          <button type="button" className="pa-boton" onClick={crearCodigo} disabled={Boolean(ocupado)}>
            {ocupado === 'crear' ? 'Creando…' : 'Crear un código'}
          </button>
        )}
        <AvisoFamilia aviso={aviso} donde="crear" />
      </section>

      <section className="pa-caja" aria-labelledby="pa-familia-cuido">
        <h2 id="pa-familia-cuido">Quiero cuidar a alguien</h2>
        <form className="pa-codigo-form" onSubmit={aceptar}>
          <label htmlFor="pa-codigo-campo">Escribí el código que te pasó</label>
          <div>
            <input
              id="pa-codigo-campo"
              value={formatoCodigo(escrito)}
              onChange={(evento) => setEscrito(normalizarCodigo(evento.target.value))}
              placeholder="ABC-234"
              autoComplete="off"
              autoCapitalize="characters"
              inputMode="text"
              maxLength={7}
            />
            <button type="submit" className="pa-boton" disabled={!codigoValido(escrito) || Boolean(ocupado)}>
              {ocupado === 'usar' ? 'Usando…' : 'Usar'}
            </button>
          </div>
        </form>
        <AvisoFamilia aviso={aviso} donde="usar" />
        {app !== 'lista' ? (
          <p className="pa-nota">Los avisos llegan con la app de Android actualizada.</p>
        ) : recibeAvisos(avisos) ? (
          <p className="pa-nota">Los avisos te llegan a este celular.</p>
        ) : (
          <p className="pa-nota">
            En este celular los avisos están apagados. <Link to="/perfil/avisos">Prendelos</Link> para que te lleguen.
          </p>
        )}
      </section>

      {fallo ? (
        <section className="pa-caja" role="alert">
          <h2>Tus vínculos</h2>
          <p>No pudimos ver a quién cuidás ni quién te cuida. {SIN_CONEXION}</p>
          <button type="button" className="pa-boton" onClick={() => setVersion((valor) => valor + 1)}>
            Probar de nuevo
          </button>
        </section>
      ) : vinculos && vinculos.length > 0 ? (
        <section className="pa-caja" aria-labelledby="pa-familia-lista">
          <h2 id="pa-familia-lista">Tus vínculos</h2>
          <ul className="pa-vinculos">
            {vinculos.map((vinculo) => (
              <li key={`${vinculo.rol}-${vinculo.otro_id}`}>
                <span>
                  <strong>{vinculo.nombre}</strong>
                  <span>{textoVinculo(vinculo)}</span>
                </span>
                <button
                  type="button"
                  className="pa-quitar"
                  aria-label={`Quitar a ${vinculo.nombre}`}
                  onClick={() => {
                    setErrorQuitar('')
                    setAQuitar(vinculo)
                  }}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <AvisoFamilia aviso={aviso} donde="quitar" />

      {aQuitar ? (
        <Confirmar
          {...preguntaAlQuitar(aQuitar)}
          accion="Quitar"
          accionOcupada="Quitando…"
          ocupado={ocupado === 'quitar'}
          error={errorQuitar}
          alConfirmar={quitar}
          alCerrar={() => setAQuitar(null)}
        />
      ) : null}
    </div>
  )
}

function Ayuda() {
  return (
    <ul className="pa-menu">
      <FilaMenu to="/" icono={Question} titulo="¿Te pasó algo?" nota="En Inicio, qué hacer si tocaste un enlace o pasaste datos" />
      <FilaMenu to="/personas" icono={ShieldCheck} titulo="Cómo funciona SafeLink" nota="Los colores y qué revisa" />
      <FilaMenu to="/contacto" icono={Flag} titulo="Contanos un problema" nota="Si algo de la app no anda" />
      <FilaMenu to="/privacidad" icono={Database} titulo="Privacidad" nota="Qué guardamos y para qué" />
    </ul>
  )
}

const SECCIONES = {
  seguridad: 'Seguridad',
  avisos: 'Avisos al celular',
  familia: 'Cuidar a un familiar',
  reportes: 'Mis reportes',
  apariencia: 'Apariencia',
  datos: 'Tus datos y privacidad',
  version: 'Versión de la app',
  ayuda: 'Ayuda',
  cuenta: 'Cuenta',
}

export function PerfilSeccionApp() {
  const { seccion } = useParams()
  if (!SECCIONES[seccion]) return <Navigate to="/perfil" replace />

  const propia = { reportes: <MisReportes />, familia: <Familia />, ayuda: <Ayuda /> }[seccion]

  return (
    <div className="pa pa-sub">
      <Link className="pa-volver" to="/perfil">
        <CaretLeft weight="bold" aria-hidden="true" />
        Perfil
      </Link>
      <h1 className={propia ? 'pa-sub-titulo' : 'visualmente-oculto'}>{SECCIONES[seccion]}</h1>
      {propia ?? <PanelPerfil variante="app" seccion={seccion} />}
    </div>
  )
}

export default PerfilApp
