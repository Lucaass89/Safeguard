export const PREGUNTAS_FARO = [
  {
    id: 'quien',
    pregunta: '¿Quién sos?',
    respuesta:
      'Soy Faro, la mascota de SafeGuard. Cuando revisás algo con SafeLink, te explico con palabras simples por qué dio ese color y qué conviene hacer.',
    animo: 'feliz',
    brazos: 'saluda',
  },
  {
    id: 'rojo',
    pregunta: '¿Por qué dio rojo?',
    respuesta:
      'Porque el detector encontró señales fuertes de engaño, como el nombre de un banco en una dirección que no es la suya. Yo te cuento cuáles son, una por una.',
    animo: 'alerta',
    brazos: null,
  },
  {
    id: 'clic',
    pregunta: '¿Y si ya lo toqué?',
    respuesta:
      'Tranqui. No completes nada en esa página. Si escribiste una clave, cambiala desde el sitio oficial, entrando vos.',
    animo: 'contento',
    brazos: 'senala',
  },
  {
    id: 'verde',
    pregunta: '¿Verde es seguro?',
    respuesta:
      'Verde quiere decir que no vimos señales de engaño en la dirección. Igual fijate quién te lo manda: si no lo esperabas, no des datos.',
    animo: 'dudando',
    brazos: null,
  },
  {
    id: 'claves',
    pregunta: '¿Me vas a pedir mi clave?',
    respuesta:
      'Nunca. Ni yo ni nadie de SafeGuard te va a pedir claves ni códigos. Si alguien te los pide en nuestro nombre, es un engaño.',
    animo: 'guino',
    brazos: null,
  },
]

export function preguntaFaro(id) {
  return PREGUNTAS_FARO.find((pregunta) => pregunta.id === id) ?? PREGUNTAS_FARO[0]
}
