import { ArrowClockwise } from '@phosphor-icons/react/dist/csr/ArrowClockwise'
import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { Bell } from '@phosphor-icons/react/dist/csr/Bell'
import { Cursor } from '@phosphor-icons/react/dist/csr/Cursor'
import { LockSimple } from '@phosphor-icons/react/dist/csr/LockSimple'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { X } from '@phosphor-icons/react/dist/csr/X'
import { useMemo } from 'react'
import {
  avisoFamilia,
  BUSQUEDA_EJEMPLO,
  EJEMPLO_CELULAR,
  resultadoDelEjemplo,
  resultadosConCirculo,
  rutaVisible,
} from '../lib/dibujosPersonas.js'
import Celular from './Celular.jsx'
import FaroPersonaje from './FaroPersonaje.jsx'
import Logo from './Logo.jsx'
import './DibujosPersonas.css'

function PantallaRoja({ resultado, chica = false }) {
  const camino = new URL(EJEMPLO_CELULAR).pathname
  return (
    <div className={chica ? 'dp-app dp-app-chica' : 'dp-app'}>
      <p className="dp-app-cabeza">SafeLink</p>
      <div className="dp-app-veredicto">
        <span className="dp-app-x">
          <X weight="bold" />
        </span>
        <p className="dp-app-nivel">Peligroso</p>
        <p className="dp-app-frase">No lo abras</p>
      </div>
      <div className="dp-app-tarjeta">
        <p className="dp-app-dominio">
          <span className="dp-app-marca">{resultado.dominio}</span>
          {camino}
        </p>
      </div>
      {chica ? (
        <p className="dp-app-consejo">No escribas claves, códigos ni datos de una tarjeta.</p>
      ) : (
        <ol className="dp-app-motivos">
          {resultado.motivos.map((motivo) => (
            <li key={motivo}>{motivo}</li>
          ))}
        </ol>
      )}
      <p className="dp-app-faro">
        <span className="dp-app-faro-cara">
          <FaroPersonaje cara animo="alerta" />
        </span>
        Preguntale a Faro
      </p>
    </div>
  )
}

export function CelularResultado({ className = '' }) {
  const resultado = useMemo(() => resultadoDelEjemplo(), [])
  return (
    <Celular className={`dp-celular-rojo ${className}`}>
      <PantallaRoja resultado={resultado} />
    </Celular>
  )
}

export function NavegadorConCirculos() {
  const resultados = useMemo(() => resultadosConCirculo(), [])
  const rojo = resultados.find((resultado) => resultado.nivel === 'rojo')
  return (
    <figure className="dp-navegador">
      <div className="dp-ventana" aria-hidden="true">
        <div className="dp-ventana-pestanas">
          <span className="dp-ventana-puntos">
            <i />
            <i />
            <i />
          </span>
          <span className="dp-ventana-pestana">
            <MagnifyingGlass weight="bold" />
            {BUSQUEDA_EJEMPLO}
          </span>
        </div>
        <div className="dp-ventana-barra">
          <span className="dp-ventana-flechas">
            <ArrowLeft weight="bold" />
            <ArrowRight weight="bold" />
            <ArrowClockwise weight="bold" />
          </span>
          <span className="dp-ventana-url">
            <LockSimple weight="bold" />
            buscador.com/search?q={BUSQUEDA_EJEMPLO.replaceAll(' ', '+')}
          </span>
          <span className="dp-ventana-extension">
            <Logo />
          </span>
        </div>
        <div className="dp-ventana-pagina">
          <p className="dp-buscar">
            <MagnifyingGlass weight="bold" />
            {BUSQUEDA_EJEMPLO}
          </p>
          <ol className="dp-resultados">
            {resultados.map((resultado) => (
              <li key={resultado.url} className={`dp-resultado dp-resultado-${resultado.nivel}`}>
                <p className="dp-resultado-ruta">{rutaVisible(resultado.url)}</p>
                <p className="dp-resultado-titulo">
                  <span className={`dp-circulo dp-circulo-${resultado.nivel}`} />
                  {resultado.titulo}
                </p>
                <p className="dp-resultado-resumen">{resultado.resumen}</p>
                {resultado === rojo ? (
                  <>
                    <span className="dp-cursor">
                      <Cursor weight="fill" />
                    </span>
                    <p className="dp-globo">{resultado.texto}</p>
                  </>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <figcaption className="dp-pie">
        Así marca los resultados en una búsqueda: el círculo aparece antes del título y, al pasar el mouse, te dice por qué.
      </figcaption>
    </figure>
  )
}

export function ChatFaro() {
  return (
    <div className="dp-chat" aria-hidden="true">
      <div className="dp-chat-cabeza">
        <span className="dp-chat-avatar">
          <FaroPersonaje cara animo="alerta" />
        </span>
        <p>
          <strong>Faro</strong>
          <span>Te explica el resultado</span>
        </p>
        <span className="dp-chat-chip">Rojo</span>
      </div>
      <ol className="dp-chat-mensajes">
        <li className="dp-chat-vos">¿Por qué me dio rojo?</li>
        <li className="dp-chat-faro">
          Porque la dirección usa el nombre de Banco Nación, pero no es su sitio: el oficial es <b>bna.com.ar</b>. No
          pongas tu clave ahí.
        </li>
        <li className="dp-chat-vos">¿Y si ya entré?</li>
        <li className="dp-chat-faro">
          Cerrá la página. Si escribiste la clave, cambiala desde la app oficial del banco y llamá al número que está
          atrás de tu tarjeta.
        </li>
      </ol>
      <p className="dp-chat-escribir">
        <span>Preguntale algo a Faro…</span>
      </p>
    </div>
  )
}

export function FamiliaConAviso() {
  const resultado = useMemo(() => resultadoDelEjemplo(), [])
  const aviso = avisoFamilia('Jorge', resultado.dominio)
  return (
    <div className="dp-familia" aria-hidden="true">
      <div className="dp-familia-lado">
        <Celular className="dp-familia-cel dp-familia-cel-cuidado" hora="10:41" chico>
          <PantallaRoja resultado={resultado} chica />
        </Celular>
        <p className="dp-familia-quien">Jorge revisa un enlace</p>
      </div>
      <div className="dp-familia-linea">
        <span className="dp-familia-campana">
          <Bell weight="fill" />
        </span>
      </div>
      <div className="dp-familia-lado">
        <Celular className="dp-familia-cel dp-familia-cel-cuida" hora="10:42" chico>
          <div className="dp-bloqueo">
            <p className="dp-bloqueo-hora">10:42</p>
            <div className="dp-aviso">
              <p className="dp-aviso-app">
                <span className="dp-aviso-icono">
                  <Logo />
                </span>
                SafeGuard
                <span>ahora</span>
              </p>
              <p className="dp-aviso-titulo">{aviso.titulo}</p>
              <p className="dp-aviso-texto">{aviso.texto}</p>
            </div>
          </div>
        </Celular>
        <p className="dp-familia-quien">A vos te llega el aviso</p>
      </div>
    </div>
  )
}
