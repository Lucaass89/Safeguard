function IconoDuo({ icono: Icono, tono = 'azul', tamano = '', className = '' }) {
  const clases = ['sg-icono-duo', `sg-icono-${tono}`, tamano ? `sg-icono-${tamano}` : '', className].filter(Boolean).join(' ')
  return (
    <span className={clases} aria-hidden="true">
      <Icono weight="duotone" />
    </span>
  )
}

export default IconoDuo
