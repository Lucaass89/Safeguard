import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { File } from '@phosphor-icons/react/dist/csr/File'
import { FileCode } from '@phosphor-icons/react/dist/csr/FileCode'
import { FileImage } from '@phosphor-icons/react/dist/csr/FileImage'
import { FilePdf } from '@phosphor-icons/react/dist/csr/FilePdf'
import { FileText } from '@phosphor-icons/react/dist/csr/FileText'
import { FileVideo } from '@phosphor-icons/react/dist/csr/FileVideo'
import { FileZip } from '@phosphor-icons/react/dist/csr/FileZip'
import { MagnifyingGlassPlus } from '@phosphor-icons/react/dist/csr/MagnifyingGlassPlus'
import { Paperclip } from '@phosphor-icons/react/dist/csr/Paperclip'
import { TerminalWindow } from '@phosphor-icons/react/dist/csr/TerminalWindow'
import { Warning } from '@phosphor-icons/react/dist/csr/Warning'
import { useCallback, useId, useState } from 'react'
import { flushSync } from 'react-dom'
import { sinMoverse } from '../lib/irAlLugar.js'
import { partirFinal } from '../lib/partirFinal.js'
import { armarVistaCorreo, remitenteParaVer } from '../lib/vistaCorreo.js'
import { pesoLegible, vistaDeArchivo } from '../lib/vistaArchivo.js'
import { tramosConPistas } from '../lib/vistaEnlaces.js'
import { hojasDeVista } from '../lib/vistaPdf.js'
import { inicialDe } from '../lib/vistaPrevia.js'
import VisorGrande from './VisorGrande.jsx'
import Zonas from './Zonas.jsx'

const LARGO_CORTO = 420
const ALTO_CORREO = 460

function ConNumero({ texto, numero }) {
  const [inicio, final] = partirFinal(texto)
  return (
    <>
      {inicio}
      <span className="vpr-pegado">
        {final}
        <span className="vpr-numero">{numero}</span>
      </span>
    </>
  )
}

function Tramos({ tramos }) {
  return tramos.map((tramo, indice) => {
    if (!tramo.marcado) return tramo.texto
    const nivel = tramo.enlace?.nivel
    const clases = ['vpr-marca', tramo.enlace ? 'vpr-marca-enlace' : '', nivel ? `vpr-${nivel}` : ''].filter(Boolean).join(' ')
    return (
      <mark key={indice} className={clases}>
        {tramo.numero ? <ConNumero texto={tramo.texto} numero={tramo.numero} /> : tramo.texto}
      </mark>
    )
  })
}

function Seccion({ titulo, children }) {
  const id = useId()
  return (
    <section className="vpr" aria-labelledby={id}>
      <h3 id={id} className="vpr-titulo">
        {titulo}
      </h3>
      {children}
    </section>
  )
}

function Mensaje({ resultado, numeros }) {
  const [entero, setEntero] = useState(false)
  const { texto } = resultado
  const largo = texto.length > LARGO_CORTO || texto.split('\n').length > 11
  return (
    <Seccion titulo="Lo que te mandaron">
      <div className={largo && !entero ? 'vpr-chat vpr-chat-corto' : 'vpr-chat'}>
        <p className="vpr-burbuja">
          <Tramos tramos={tramosConPistas(texto, resultado, numeros)} />
        </p>
      </div>
      {largo ? (
        <button
          type="button"
          className="vpr-ver"
          aria-expanded={entero}
          onClick={(evento) => (entero ? sinMoverse(evento.currentTarget, () => flushSync(() => setEntero(false)), window) : setEntero(true))}
        >
          {entero ? 'Ver menos' : 'Ver el mensaje entero'}
        </button>
      ) : null}
    </Seccion>
  )
}

function ajustarAlto(evento) {
  const marco = evento.currentTarget
  const alto = marco.contentDocument?.documentElement?.scrollHeight
  if (alto) marco.style.height = `${Math.min(alto + 2, ALTO_CORREO)}px`
}

function Direccion({ usuario, dominio, numero }) {
  return (
    <span className={numero ? 'vpr-direccion vpr-direccion-marcada' : 'vpr-direccion'}>
      {usuario}
      <b>{dominio}</b>
      {numero ? <span className="vpr-numero">{numero}</span> : null}
    </span>
  )
}

function Correo({ resultado, numeros }) {
  const vista = armarVistaCorreo(resultado, numeros)
  const quien = remitenteParaVer(resultado, numeros)
  const { adjuntos } = resultado.correo
  return (
    <Seccion titulo="El correo que te llegó">
      <div className="vpr-correo">
        <div className="vpr-correo-cabeza">
          <span className="vpr-avatar" aria-hidden="true">
            {inicialDe(quien.nombre)}
          </span>
          <div className="vpr-correo-quien">
            <p className="vpr-asunto">{vista.asunto.length ? <Tramos tramos={vista.asunto} /> : 'Sin asunto'}</p>
            <p className="vpr-remitente">
              <strong>{quien.nombre}</strong>
              {quien.dominio ? <Direccion usuario={quien.usuario} dominio={quien.dominio} numero={quien.numero} /> : null}
            </p>
            {quien.respuesta ? (
              <p className="vpr-remitente">
                Si contestás, le llega a <Direccion {...quien.respuesta} />
              </p>
            ) : null}
            {quien.verificado ? (
              <p className="vpr-verificado">
                <CheckCircle weight="fill" aria-hidden="true" />
                Salió de verdad de {quien.dominio}
              </p>
            ) : null}
            {quien.fecha ? <p className="vpr-nota">{quien.fecha}</p> : null}
          </div>
        </div>
        <iframe className="vpr-correo-cuerpo" sandbox="allow-same-origin" srcDoc={vista.documento} title="Contenido del correo, sin enlaces que se puedan tocar" onLoad={ajustarAlto} />
        {adjuntos.length ? (
          <ul className="vpr-adjuntos" aria-label="Archivos adjuntos">
            {adjuntos.map((uno, indice) => (
              <li key={`${indice}-${uno.nombre}`} className={`vpr-adjunto vpr-${uno.nivel ?? 'gris'}`}>
                <Paperclip weight="bold" aria-hidden="true" />
                <span>{uno.nombre}</span>
                <small>{[uno.tipo, pesoLegible(uno.tamano)].filter(Boolean).join(' · ')}</small>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="vpr-nota">
        Es una copia para mirar: los enlaces y botones no se pueden tocar.
        {vista.fotosAfuera ? ' No bajamos las imágenes de afuera, porque avisan que abriste el correo.' : ''}
      </p>
    </Seccion>
  )
}

function Hoja({ hoja, alt = '' }) {
  return (
    <span className="vpr-lienzo vpr-de-hoja">
      <img src={hoja.imagen} alt={alt} width={Math.round(hoja.ancho)} height={Math.round(hoja.alto)} />
      <Zonas zonas={hoja.zonas} />
    </span>
  )
}

function Pdf({ resultado, numeros }) {
  const { hojas, total, faltan } = hojasDeVista(resultado, numeros)
  const [abierta, setAbierta] = useState(null)
  const elegida = hojas.find((hoja) => hoja.numero === abierta)
  return (
    <Seccion titulo={total === 1 ? 'Así es el PDF por dentro' : `Así es el PDF por dentro: ${total} páginas`}>
      <ol className={hojas.length === 1 ? 'vpr-hojas vpr-hojas-una' : 'vpr-hojas'}>
        {hojas.map((hoja) => (
          <li key={hoja.numero}>
            <button type="button" className="vpr-hoja" aria-label={`Ver la página ${hoja.numero} en grande`} onClick={() => setAbierta(hoja.numero)}>
              <Hoja hoja={hoja} />
              <span className="vpr-lupa" aria-hidden="true">
                <MagnifyingGlassPlus weight="bold" />
              </span>
            </button>
            {total > 1 ? <span className="vpr-nota">Página {hoja.numero}</span> : null}
          </li>
        ))}
      </ol>
      <p className="vpr-nota">
        Lo abrimos adentro de tu equipo, sin subirlo a ningún lado.
        {faltan > 0 ? ` Te mostramos las primeras ${hojas.length} páginas.` : ''}
      </p>
      {elegida ? (
        <VisorGrande titulo={`Página ${elegida.numero} de ${total}`} tono={resultado.nivel} onCerrar={() => setAbierta(null)}>
          <Hoja hoja={elegida} alt={`Página ${elegida.numero} del PDF`} />
        </VisorGrande>
      ) : null}
    </Seccion>
  )
}

const ICONO_DE_CLASE = {
  programa: TerminalWindow,
  orden: TerminalWindow,
  pagina: FileCode,
  documento: FileText,
  pdf: FilePdf,
  correo: EnvelopeSimple,
  comprimido: FileZip,
  imagen: FileImage,
  medio: FileVideo,
  texto: FileText,
}

const PALABRA = { rojo: 'Peligroso', amarillo: 'Raro', gris: 'Sin revisar' }

function FotoDelArchivo({ foto }) {
  const [rota, setRota] = useState(false)
  const mostrar = useCallback(
    (nodo) => {
      if (!nodo) return undefined
      const direccion = URL.createObjectURL(foto)
      nodo.src = direccion
      return () => URL.revokeObjectURL(direccion)
    },
    [foto],
  )
  return rota ? null : <img ref={mostrar} className="vpr-imagen" alt="La imagen que revisaste" onError={() => setRota(true)} />
}

function Archivo({ resultado }) {
  const vista = vistaDeArchivo(resultado)
  const Icono = ICONO_DE_CLASE[vista.clase] ?? File
  const { visibles, faltan } = vista.adentro
  const alerta = resultado.nivel === 'rojo' || resultado.nivel === 'amarillo'
  return (
    <Seccion titulo="El archivo, por dentro">
      <div className="vpr-archivo">
        {vista.foto ? <FotoDelArchivo foto={vista.foto} /> : null}
        <div className="vpr-archivo-cabeza">
          <span className={alerta ? 'vpr-archivo-icono vpr-archivo-alerta' : 'vpr-archivo-icono'}>
            <Icono weight="duotone" aria-hidden="true" />
          </span>
          <div>
            <p className="vpr-nombre">
              {vista.base}
              {vista.final ? <span className={vista.ejecutable ? 'vpr-final vpr-final-programa' : 'vpr-final'}>{vista.final}</span> : null}
            </p>
            <p className="vpr-nota vpr-tipo">{[vista.tipo, vista.peso].filter(Boolean).join(' · ')}</p>
            {vista.app ? <p className="vpr-nota vpr-mono">{vista.app}</p> : null}
          </div>
        </div>
        {vista.diceSer ? (
          <p className="vpr-aviso">
            <Warning weight="fill" aria-hidden="true" />
            Se hace pasar por {vista.diceSer}, pero es {vista.tipo}.
          </p>
        ) : null}
        {visibles.length ? (
          <div>
            <p className="vpr-rotulo">Lo que trae adentro</p>
            <ul className="vpr-adentro">
              {visibles.map((uno) => (
                <li key={`${uno.indice}-${uno.nombre}`} className={`vpr-${uno.nivel ?? 'gris'}`}>
                  <span className="vpr-punto" aria-hidden="true" />
                  <span className="vpr-adentro-nombre">{uno.nombre}</span>
                  <small>{[PALABRA[uno.nivel], uno.tipo, uno.tamano ? pesoLegible(uno.tamano) : ''].filter(Boolean).join(' · ')}</small>
                </li>
              ))}
            </ul>
            {faltan > 0 ? <p className="vpr-nota">Y {faltan === 1 ? '1 archivo más' : `${faltan} archivos más`}.</p> : null}
          </div>
        ) : null}
        {vista.antivirus ? (
          <p className="vpr-antivirus">
            <a href={vista.antivirus} target="_blank" rel="noreferrer noopener">
              Ver qué dicen los antivirus
              <ArrowSquareOut weight="bold" aria-hidden="true" />
            </a>
            <span className="vpr-nota">Abre VirusTotal y busca la huella del archivo. El archivo no se sube.</span>
          </p>
        ) : null}
      </div>
    </Seccion>
  )
}

const DIBUJOS = { mensaje: Mensaje, correo: Correo, pdf: Pdf, archivo: Archivo }

function VistaRecibido({ tipo, resultado, numeros }) {
  const Dibujo = DIBUJOS[tipo]
  return Dibujo ? <Dibujo resultado={resultado} numeros={numeros} /> : null
}

export default VistaRecibido
