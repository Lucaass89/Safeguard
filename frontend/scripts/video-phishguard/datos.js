const areas = {
  'Administración': ['Lucía Benítez', 'Martín Herrera', 'Paula Ríos', 'Gonzalo Funes', 'Sofía Aguirre', 'Ramiro Ledesma'],
  'Ventas': ['Valentina Correa', 'Tomás Ibarra', 'Julieta Moreno', 'Nicolás Paz', 'Camila Duarte', 'Federico Sosa', 'Agustina Vera'],
  'Depósito': ['Hernán Quiroga', 'Rocío Medina', 'Matías Ojeda', 'Carolina Luna', 'Diego Acuña', 'Florencia Rey'],
  'Sistemas': ['Ignacio Bravo', 'Milagros Cabral', 'Joaquín Toledo', 'Micaela Giménez', 'Santiago Ferrari'],
}
const emps = []
Object.entries(areas).forEach(([depto, nombres]) => nombres.forEach((n) => {
  const i = emps.length
  emps.push({ id: 'e' + i, nombre: n, email: n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.') + '@ejemplo.com', departamento: depto, estado: 'activo', creado_en: "2026-09-01T12:00:00Z" })
}))
const tpls = [
  { id: 't1', titulo: 'Banco: movimiento no reconocido', categoria: 'BANCO', nivel_dificultad: 'medio', canal: 'email', remitente_falso: 'Banco Ficticio', asunto_mail: 'Detectamos un movimiento en tu cuenta', cuerpo_html: 'Detectamos un consumo de $ 84.300 que no reconocemos. Si no fuiste vos, verificá tu cuenta antes de las 18: {link}' },
  { id: 't2', titulo: 'Paquete retenido', categoria: 'PAQUETE', nivel_dificultad: 'medio', canal: 'whatsapp', remitente_falso: 'Rutamax Envíos', asunto_mail: 'No pudimos entregar tu pedido', cuerpo_html: 'Hola! Intentamos entregar tu pedido y no había nadie. Reprogramá acá antes de que se devuelva: {link}' },
  { id: 't3', titulo: 'El jefe pide una transferencia', categoria: 'CEO', nivel_dificultad: 'alto', canal: 'email', remitente_falso: 'Gerencia General', asunto_mail: 'Necesito que me resuelvas algo ya', cuerpo_html: 'Estoy en una reunión y no puedo atender. Necesito que pagues esta factura hoy. Los datos están acá: {link}' },
  { id: 't4', titulo: 'Sueldo: recibo disponible', categoria: 'RRHH', nivel_dificultad: 'bajo', canal: 'email', remitente_falso: 'Recursos Humanos', asunto_mail: 'Tu recibo de sueldo ya está disponible', cuerpo_html: 'Ya podés descargar tu recibo de noviembre. Entrá con tu usuario de la empresa: {link}' },
  { id: 't5', titulo: 'Clave vencida del correo', categoria: 'CUENTA', nivel_dificultad: 'medio', canal: 'email', remitente_falso: 'Soporte de correo', asunto_mail: 'Tu clave vence hoy', cuerpo_html: 'Tu clave del correo vence hoy. Para no perder el acceso, actualizala acá: {link}' },
]
const cayeron = { c1: [0, 2, 4, 7, 9, 12, 13, 15, 18, 21], c2: [2, 7, 9, 13, 16, 19], c3: [4, 9, 13] }
const camps = [
  { id: 'c1', nombre_campana: 'Banco: movimiento no reconocido · septiembre', canal: 'email', creado_en: '2026-09-15T13:00:00Z', plantilla: tpls[0] },
  { id: 'c2', nombre_campana: 'Paquete retenido · octubre', canal: 'whatsapp', creado_en: '2026-10-20T13:00:00Z', plantilla: tpls[1] },
  { id: 'c3', nombre_campana: 'Sueldo: recibo disponible · noviembre', canal: 'email', creado_en: '2026-11-24T13:00:00Z', plantilla: tpls[3] },
]
const eventos = []
camps.forEach((c, k) => emps.forEach((e, i) => {
  const cayo = cayeron[c.id].includes(i)
  const fecha = new Date(new Date(c.creado_en).getTime() + (i + 1) * 3600e3 * 2).toISOString()
  eventos.push({ id: `${c.id}-${e.id}`, empleado_id: e.id, campana_id: c.id, token_unico: `tok-${c.id}-${i}`, hizo_clic: cayo, ingreso_datos: cayo && i % 3 === 0, completo_capacitacion: cayo && !(k === 2 && i === 13), vio_reconocimiento: !cayo && i % 4 === 1, mail_enviado: c.canal === 'email', pagina_abierta: cayo || i % 5 === 0, fecha_evento: fecha })
}))
const tablero = {
  organizacion: { id: 'o1', nombre_empresa: 'Distribuidora del Sur' },
  empleados: emps.map(({ id, nombre, departamento }) => ({ id, nombre, departamento })),
  eventos: eventos.map(({ id, empleado_id, campana_id, hizo_clic, ingreso_datos, completo_capacitacion, vio_reconocimiento, fecha_evento }) => ({ id, empleado_id, campana_id, hizo_clic, ingreso_datos, completo_capacitacion, vio_reconocimiento, fecha_evento })),
  campanas: camps.map(({ id, nombre_campana, canal, creado_en }) => ({ id, es_refuerzo: false, nombre_campana, canal, creado_en })),
}
const campanasTabla = camps.map((c) => ({
  id: c.id, nombre_campana: c.nombre_campana, estado: 'en_proceso', canal: c.canal, es_refuerzo: false, fecha_inicio: c.creado_en, creado_en: c.creado_en, plantilla_id: c.plantilla.id, extra: null,
  plantillas_phishing: { titulo: c.plantilla.titulo, asunto_mail: c.plantilla.asunto_mail, remitente_falso: c.plantilla.remitente_falso, cuerpo_html: c.plantilla.cuerpo_html },
  eventos_simulacion: eventos.filter((ev) => ev.campana_id === c.id).map((ev) => ({ ...ev, empleados: emps.find((e) => e.id === ev.empleado_id) })),
})).reverse()
const org = { id: 'o1', nombre_empresa: 'Distribuidora del Sur', plan_id: 'pg', estado_suscripcion: 'activa', usuarios_contratados: 25, tipo: 'pyme', cuit: null, responsable: 'Ana Prueba' }
const ficha = { canal: 'email', remitente: 'Recursos Humanos', asunto: 'Tu recibo de sueldo ya está disponible', cuerpo: 'Ya podés descargar tu recibo de noviembre. Entrá con tu usuario de la empresa: {link}', categoria: 'RRHH', leccion: { cuerpo: 'Fijate quién lo manda y adónde lleva el enlace antes de escribir tu clave. Ante la duda, preguntá por otro medio.' }, capacitado: false, refuerzo: false }
function tabla(nombre) {
  return ({ organizaciones: [org], usuarios_admin: [{ rol: 'admin', organizacion_id: 'o1' }], plantillas_phishing: tpls, empleados: emps, campanas: campanasTabla, areas_empresa: Object.keys(areas).map((nombre) => ({ nombre })), amenazas: [] })[nombre] ?? []
}
function rpc(nombre) {
  return ({ phishguard_tablero: tablero, phishguard_ver_simulacion: ficha })[nombre] ?? null
}
export { tabla, rpc }
