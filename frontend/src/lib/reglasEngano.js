import { hueco, patron, unir } from './patrones.js'
import { EN_INGLES, EXTORSION_EN_INGLES } from './reglasIngles.js'

const RAIZ_DAR = '(?:pas|mand|envi|reenvi|dict|copi|confirm|inform|facilit|brind|compart|proporcion|indic|indiqu|muestr|mostr|cuent|cont|dec|dig|di|da|d|escrib|respond|contest|adjunt|alcanz|remit|lee?|cant|tir)'
const PODES = unir(
  'podes', 'podras?', 'podrias?', 'puedes?', 'podrian', 'pueden', 'queres', 'quisieras', 'serias? tan amable(?: de)?', 'te animas a', '(?:hay|habria) forma de(?: que)?', 'es posible',
)
const NECESITO = unir(
  'necesito', 'necesitamos', 'necesitaria', 'necesitariamos', 'preciso', 'precisamos', 'quiero', 'requiero', 'requerimos',
  'solicito', 'solicitamos', 'hace falta', 'haria falta', 'me hace falta', 'nos hace falta',
)
const DAR = `${RAIZ_DAR}(?:ar|er|ir)`
const DES = `${RAIZ_DAR}(?:es|as|e|a|en|an)`
const ME_LO_DAS = unir(
  `${RAIZ_DAR}(?:a|e|i|ar|er|ir|an|en|ando|iendo)?(?:me|nos)(?:lo|la|los|las)`,
  `(?:me|nos) (?:lo|la|los|las) ${RAIZ_DAR}(?:as|a|es|e|is|an|en|arias|aria|irias|iria)`,
  `(?:me |nos )?(?:lo |la |los |las )?${PODES} (?:me |nos )?${DAR}(?:me|nos)?(?:lo|la|los|las)?`,
  `${DAR}(?:me|nos) (?:lo que|que) (?:dice|diga|te|le|sale|aparece|pone)`,
  `${RAIZ_DAR}(?:a|e|i)?(?:me|nos) (?:cual es|cuales son|que dice|que numero|lo que (?:dice|diga|te|le|sale|aparece))`,
)

const ANTES_DE_MANDA = '(?<=(?:^|[.,;:!?()\\n-]|(?<![a-z])(?:y|e|o|ahora|despues|luego|favor|porfa|porfis|solo|solamente|primero|entonces|urgente|rapido|hoy|para [^.,;:!?\\n]{2,60}))\\s{0,3})(?<!(?<![a-z])(?:te|le|les|me|nos|se|lo|la|los|las|que|quien|no|nunca|ya|yo) )'
const MANDA_VOS = `${ANTES_DE_MANDA}(?:manda|envia|pasa|reenvia|deci|dicta|informa|indica|adjunta|comparti|remiti|facilita|proporciona)(?:le|les)?(?= (?:ya |ahora |tambien |por \\w+ )?(?:el|la|los|las|un|una|tu|tus|su|sus|foto|fotos|copia|numero|nro|cvv|dni|clave|codigo)(?![a-z]))`

export const PIDE = unir(
  MANDA_VOS,
  `${RAIZ_DAR}(?:a|e|i|ar|er|ir|an|en|ando|iendo)?(?:me|nos)(?:lo|la|los|las)?`,
  `(?:me|nos) (?:lo |la |los |las )?${RAIZ_DAR}(?:as|a|es|e|is|an|en|arias|aria|irias|iria)(?! (?:que|algo|lo mismo|siempre)(?![a-z]))`,
  `(?:me |nos )?(?:lo |la |los |las )?${PODES} (?:me |nos )?${DAR}(?:me|nos)?(?:lo|la|los|las)?`,
  `${NECESITO} (?:que )?(?:vos |usted |ud |cada \\w+ )?(?:me |nos )?(?:lo |la )?${DES}`,
  `${NECESITO}(?: (?:tener|saber|confirmar|verificar|validar|chequear|tambien|urgente|ahora|ya))?`,
  '(?:te|le|les) (?:pido|pedimos|solicito|solicitamos|voy a pedir|vamos a pedir|estoy pidiendo|estamos pidiendo|pediria|pediremos)',
  `(?:tenes|tiene|tienes|debes|debe|deberas|debera|hay|es necesario|tendrias?|va a tener|vas a tener) (?:que )?${DAR}(?:me|nos|le|les)?`,
  '(?<!(?<![a-z])(?:te|le|les|se|ya|yo) )(?:envie|mande|remita|adjunte|presente|enviar|remitir) (?:una? |el |la |su |tu |sus |tus |los |las |foto|copia|numero|nro|por)',
  '(?:responde|responda|contesta|conteste|responder|contestar)(?: (?:a )?(?:este|esta|el|al|la) (?:mensaje|correo|e-?mail|mail|chat|sms|documento|formulario|carta|nota|aviso|solicitud|comunicacion|planilla|pdf|archivo))? (?:con|indicando|informando|adjuntando)',
  `(?:devolve|devuelva|devolver|reenvia|reenvie|remita|remitir)(?: (?:me|nos))?${hueco(40)}con (?=(?:tu|tus|su|sus)(?![a-z]))`,
  '(?:tene|tenga|ten|tener|prepara|prepare) (?:a mano|a la mano|cerca|listo|lista|preparad[oa])',
  '(?:entreg(?:a|ue|uen|ar|ando)|suministr(?:a|e|ar))(?:me|nos)(?:lo|la|los|las)?',
)

const PASALO = unir(
  ME_LO_DAS,
  `(?:${RAIZ_DAR}(?:a|e|i|ar|er|ir|an|en)?|entreg(?:a|ue|uen|ar)|suministr(?:a|e|ar))(?:me|nos)(?:lo|la|los|las)?(?: (?:el|ese|este|dicho|esos|los|la) (?:codigo|codiguito|numero|numerito|token|pin|clave|numeros|numeritos|digitos))`,
)

export const CARGA = unir(
  'ingres(?:a|e|ar|ando|alo|ala)', 'complet(?:a|e|ar|ando|alo|ala)', 'carg(?:a|ue|ar|ando|alo|ala)', 'verifi(?:ca|que|car|cando)',
  'valid(?:a|e|ar|ando)', 'confirm(?:a|e|ar|ando|es|as)', 'actuali(?:za|ce|zar|zando|ces|zas)', 'introdu(?:ci|ce|zca|cir)',
  'coloc(?:a|ar|ando)', 'coloque', 'pon(?:e|ga|er|iendo)', 'revalid(?:a|e|ar)', 'registr(?:a|e|ar)', 'rellen(?:a|e|ar)',
  'llen(?:a|e|ar)', 'escrib(?:i|e|a|ir)', 'renov(?:a|ar|ala|alo)', 'renuev(?:a|e|ela|elo)', 'cambi(?:a|e|ar)', 'restable(?:ce|zca|cer)',
  'recuper(?:a|e|ar)', 'reactiv(?:a|e|ar)', 'chequ(?:ea|ee|ear)', 'normali(?:za|ce|zar)', 'rectifi(?:ca|que|car)', 'inscrib(?:ite|ase|irte|irse|ir)',
)

const LLEGO = unir(
  'lleg(?:o|a|ue|uen|ara|aron|an|aran|ando)', '(?:va|van|tiene que|debe|puede) (?:a )?(?:llegar|entrar|aparecer|caer)', 'acab(?:a|o) de (?:llegar|entrar)', 'esta por (?:llegar|entrar)', 'cayo', 'manda', 'mandan', 'envia', 'envian',
  '(?:enviamos|envie|enviaron|envio|enviare|enviaremos|mandamos|mande|mandaron|mando|mandare|mandaremos)', 'acab(?:o|amos) de (?:enviar|mandar)', 'entro',
)
const RECIBE = unir('recibiste', 'recibio', 'recibis', 'recibiras', 'recibira', 'recibas', 'reciba', 'vas a recibir', 'va a recibir')
const POR_MENSAJE = '(?:por|en|via|al) (?:un |el |tu |su )?(?:sms|mensaje(?: de texto)?|mensajito|whats ?app|wsp|wpp|wasap|celu(?:lar)?|telefono|mail|correo)'
const DIGITOS_SON = '(?:6|seis|4|cuatro|5|cinco|8|ocho)'
const CODIGO_CLARO = unir(
  `(?:codigo|cod|token|pin|clave)s? (?:numerico )?(?:de |del )(?:verificacion|seguridad|confirmacion|activacion|validacion|autenticacion|registro|acceso|autorizacion|whats ?app|wsp|sms|un solo uso|vinculacion|transferencia|operacion|cancelacion|anulacion|${DIGITOS_SON} (?:digitos|numeros|cifras))`,
  `(?:codigo|codiguito|cod|token|pin|clave|numero|numerito|numeros|digitos|sms|mensajito)s? (?:de ${DIGITOS_SON} (?:digitos|numeros|cifras) )?(?:q |que )?(?:recien |ahora |hoy |ya )?(?:(?:te|le|les|os) )?(?:acaba de |acaban de )?(?:${LLEGO}|${RECIBE})`,
  `(?:codigo|token|pin)s? (?:recibido|enviado) ${POR_MENSAJE}|(?:codigo|token|pin)s? (?:${POR_MENSAJE}|recibido|enviado a (?:tu|su))`,
  `los ${DIGITOS_SON} (?:digitos|numeros|numeritos|cifras)`,
  '(?:clave|codigo) (?:token|dinamic[oa]|otp|de un solo uso)',
  '(?:token|otp)',
)
const CODIGO_COMUN = /codigo (?:postal|de (?:barras?|area|descuento|producto|articulo|seguimiento|cliente|referencia|reserva|vestimenta|color|error|la (?:clase|reunion|materia|receta|puerta|alarma)|envio|pedido|entrega|convivencia|etica|aula|classroom|curso|oferta|promo|cupon|invitacion|referido|un amigo))|codigo (?:qr|penal|civil|promocional|fuente|morse|(?:del? )?(?:zoom|meet|classroom|curso|aula|repuesto|modelo|porton|edificio|ascensor|producto|articulo))|github|programa|delivery|repartidor/

const CODIGO_AJENO = new RegExp(`${CODIGO_COMUN.source}|netflix|disney|spotify|hbo|paramount|prime video|la tele(?![a-z])|smart ?tv`)

const DE_QUE = '(?: (?:de|del|para|al) (?:la |el |tu |su )?(?:acceso|ingreso|home ?banking|tarjeta|cuenta|cajero|seguridad social|banca(?: online)?|red ?link|banelco|link|mercado ?pago|whats ?app|gmail|mail|correo|instagram|facebook|token|billetera|banco|usuario|anses|afip|arca|uala|brubank|naranja|icloud|apple(?: id)?|google))'
const CLAVE_CLARA = unir(
  `(?:clave|contrasena|password|passwd|pin)s?(?: (?:actual|secreta|personal|numerica|alfabetica))?${DE_QUE}`,
  '(?:clave|contrasena) (?:fiscal|bancaria|token|dinamica|de la seguridad social)',
  '(?:usuario|user|dni|cuil|cuit|mail|correo)(?: ,)? (?:y|e|y tu|y su|y la) (?:clave|contrasena|pass(?:word)?)',
  'usuario, (?:clave|contrasena)', 'credenciales(?: (?:de|del|bancarias))?', '(?:tu|su|el) usuario y (?:tu |su |la )?(?:clave|contrasena|password)',
)
const CLAVE_SUELTA = '(?:clave|contrasena|password|passwd|pin)s?'
const CLAVE_COMUN = /(?:clave|contrasena|password|pass|pin) (?:de|del|para) (?:la |el |tu |su |los |entrar a la )?(?:wi-?fi|red|internet|netflix|disney|spotify|hbo|max|prime|flow|star|alarma|porton|puerta|zoom|meet|reunion|excel|archivo|pdf|rar|zip|carpeta|compu|pc|notebook|router|modem|tele|smart|depto|departamento|edificio|caja fuerte|candado|bici|valija|sorteo)|wi-?fi|netflix|spotify|disney|clave de sol|palabra clave|palabras clave|punto clave|momento clave|la clave (?:es|esta en|del exito) (?!~|:)[a-z]/

const TARJETA = '(?:plastico|tarjetas?(?: de (?:credito|debito))?)'
const DATO_DE_TARJETA = unir(
  `(?:numeros?|nros?|datos|fotos?|imagen|captura|codigo|vencimiento|fecha de vencimiento|frente(?: y (?:el )?dorso)?|dorso|ambos lados|16 (?:numeros|digitos)|los numeros)(?: (?:completos?|del? frente(?: y (?:el )?dorso)?|de ambos lados|y (?:el )?codigo(?: de (?:seguridad|atras))?|y (?:el )?vencimiento))*,? (?:de|del) (?:la |tu |su |las |tus |sus |una |mi )?${TARJETA}`,
  '(?:tu|su|la|una) (?:numero de )?tarjeta (?:de (?:credito|debito)|bancaria)',
  'cvv2?', 'cvc', 'codigo de seguridad (?:de (?:la |tu |su )?tarjeta|del dorso|de atras|de (?:3|tres) (?:digitos|numeros))',
  'los (?:3|tres|ultimos (?:3|tres|4|cuatro)) (?:numeros|digitos|numeritos)(?: (?:de atras|del dorso|de la parte de atras|que estan atras))?',
  'los (?:16|dieciseis) (?:numeros|digitos)',
)
const SEMILLA = unir(
  '(?:frase|palabras?) (?:semilla|secretas?|de recuperacion|de respaldo)', '(?:12|24|doce|veinticuatro) palabras', 'seed(?: phrase)?', '(?:llave|clave) privada',
)
const IDENTIDAD = unir(
  '(?:(?:foto|fotos|imagen|copia|numero|nro|captura|frente y dorso|ambos lados)(?: de ambos lados| del? frente y (?:del )?dorso)? (?:de|del) )?(?:(?:tu|su|el|la|mi) )?(?:dni|documento(?: de identidad)?|cedula|pasaporte|cuil|cuit)',
  'selfie', '(?:nro|numero) de tramite', 'fecha de nacimiento', '(?:tus|sus|los|algunos|unos|estos|los siguientes) datos(?: (?:personales|bancarios|completos|de (?:contacto|la cuenta|tu cuenta|su cuenta)))?',
  'datos (?:personales|bancarios|de (?:tu|su|la) cuenta|de facturacion|para acreditar)', '(?:tu|su) (?:nombre completo|nombre y apellido|identidad|domicilio|direccion completa)',
  'informacion (?:personal|bancaria|de (?:tu|su) cuenta)',
)
const CUENTA = '(?:tu |su |un |el |nro de |numero de )?(?:cbu|cvu|alias|(?:nro|numero) de cuenta)'
const NO_ES_DESTINO = '(?<!(?<![a-z])(?:al|a|en) (?:(?:el|un|una|la|este|esta|ese|esa|mi|nuestro|siguiente|nuevo|mismo|otro) ){0,3})'

const PLATA = unir('plata', 'dinero', 'guita', 'efectivo', 'pesos', 'dolares', 'fondos')
const AYUDAME = unir(
  `(?:me |nos )?(?:${PODES}) (?:ayudar|dar una mano|hacer (?:un|ese) favor|salvar)(?:me|nos)?`,
  '(?:me|nos) (?:ayudas|ayudan|das una mano|salvas|haces (?:un|ese) favor|bancas)',
  '(?:necesito|necesitamos) (?:que me (?:des una mano|ayudes|hagas un favor)|(?:tu |un )?(?:favor|ayuda)(?: enorme| urgente)?|una mano)',
  'dame una mano', 'haceme (?:un|el) favor', 'ayudame',
)
const MONTO = '(?:(?:\\$|usd|u\\$s|ars|us\\$) ?\\d[\\d,.]*(?: ?(?:mil|millones|k|lucas))?|\\d[\\d,.]* ?(?:mil(?: pesos)?|pesos|dolares|usd|usdt|lucas|luca|k|palos|millones|gambas))'
const CIFRA_GRANDE = '\\d{1,3}(?:[,.]?\\d{3})+'
const NO_ES_UNA_COSA = `(?! atencion| \\d+ (?:minut|segund|hora|rat|dia)| (?:el|la|los|las|tu|tus|su|sus|un|una|unos|unas|ese|esa|esos|esas) (?!${PLATA}|platita|poco|poquito|parte|monto|total|adelanto|lucas?|mangos?|palos?|\\$|\\d))`
const PIDE_PLATA = unir(
  '(?:transferi|transfiere|transfiera|deposita|deposite|gira|gire|adelanta|adelante|dona|done)(?:me|nos)(?:lo|la|los|las)?',
  `(?:presta|preste)(?:me|nos)(?:lo|la|los|las)?${NO_ES_UNA_COSA}`,
  `(?:manda|mande|envia|envie|pasa|pase|gira|gire)(?:me|nos) (?:la |el |los |las |un poco de |algo de |unos? |una )?(?:${PLATA}|${MONTO}|${CIFRA_GRANDE})`,
  '(?:manda|envia|pasa|gira)(?:me|nos) (?:lo que (?:puedas|tengas)|algo(?: de plata)?|unos mangos)(?= (?:a|al|por|para|hasta|y)(?![a-z]))',
  '(?:manda|carga|pasa|hace|envia)(?:me|nos) (?:una |la |un |algo de )?(?:recarga|carga (?:al|de|para el) (?:celu|celular|telefono)|credito (?:al|para el) (?:celu|celular|telefono))',
  `(?:me|nos) (?:cargas|recargas|haces una (?:recarga|carga)|(?:${PODES}) (?:cargar|recargar))${hueco(20)}(?:${MONTO}|${CIFRA_GRANDE}|celu|celular|telefono|credito)`,
  `(?:me|nos) (?:lo |la |los |las )(?:pagues|abones|transfieras|deposites|pague|abone|transfiera|deposite|abonas|abona|paga)`,
  `(?:podes|podrias|puede|podria|necesito que|necesitamos que|tenes que|necesitamos) (?:\\w+ ){0,2}?(?:proces|realiz|efectu|emit|liber|aprob|autori[zc]|sac|hac|hag|cargu|carg|gestion)\\w* (?:\\w+ ){0,2}?(?:el |un |este |ese |la |una |esta )?(?:pago|transferencia|orden de pago|factura|giro)`,
  `(?:${PODES}|necesito que|necesitamos que) (?:\\w+ ){0,2}?(?:proces|realiz|efectu|liber|aprob|autori[zc]|gestion)\\w* (?:\\w+ ){0,1}?(?:el |un |este |ese )?(?:adelanto|anticipo)`,
  '(?:no tengo|sin) (?:como (?:compr|pag|viaj|volver|llegar)\\w*|plata|un peso)[^\\n~]{0,120}?te (?:lo|la|los|las) (?:doy|pago)',
  '(?:mandas|mandame|mandamelo|mandalo|mandarlo|mandar|envias|enviame|envialo|enviarlo|enviar|giras|girame|transferis|pagas|pagame)(?: \\w+){0,5}? (?:por|via|con|a traves de) (?:western union|money ?gram)',
  `(?:me|nos) (?:lo |la |los |las )?(?:pagas|adelantas|bancas|(?:${PODES}) (?:pagar|bancar|cubrir))(?: (?:el|la|los|las|vos|un|una))?`,
  `(?=te (?:lo|la|los|las) (?:devuelv|devolv|reintegr))(?<=(?:${MONTO}|alias|cbu|cvu|transfer\\w*|plata)(?:(?!${MONTO}|alias|cbu|cvu|transfer|plata)[^\\n]){0,120}?)te (?:lo|la|los|las) (?:devuelv|devolv|reintegr)\\w*`,
  `(?:me|nos) (?:mandas|envias|pasas|tiras) (?:unos |como |algo de )?(?:${PLATA}|${MONTO}|${CIFRA_GRANDE})(?![\\d.,]*(?: mil| lucas| pesos)? (?:de |en )?(?:cambio|vuelto))`,
  '(?:necesito|necesitamos|preciso|precisamos|solicito|solicitamos|me urge|nos urge) que (?:me |nos |se )?adelant\\w* (?:la |el |las |los |esta |este )?(?:facturas?|pagos?|saldo|importe|gastos?|honorarios|sellados?|comision|costos?)',
  `(?:quiere|quieren|pide|piden|reclama|reclaman|exige|exigen) (?:que le (?:pague|de|deposite) )?(?:${MONTO}|${CIFRA_GRANDE})[^\\n~]{0,40}?(?:para no|o (?:me|nos|lo|la) |para (?:soltar|liberar|dejar))`,
  'para (?:liberar|retirar|entregar|recibir|completar|finalizar|habilitar|activar|evitar)[^.!?\\n~]{0,60}? (?:falta|resta|queda) (?:solo )?(?:un|el|abonar un|hacer un) (?:pago|saldo|deposito)',
  '(?:restituir|restituya|restituyan|reintegrar|reintegre|devolver|devuelva|devuelvan)(?:lo|la|los|las)?(?: \\w+){0,3}? (?:al|a|en) (?:este |esta |el |la |nuestro |nuestra |siguiente )*(?:alias|cbu|cvu|cuenta)',
  '(?:necesito|necesitamos|preciso|precisamos) que (?:usted |vos |alguien |la familia )?(?:me |nos )?(?:cubra|cubras|costee|costees|abone|abones|pague|pagues) (?:el |la |los |las |un |una )?(?:insumos|gastos|costos?|cirugia|operacion|internacion|protesis|medicamentos|medicacion|estudios|honorarios|traslado|ambulancia|flete|envio)',
  'tenes que (?:cubrir|costear) (?:el |la |los |las )?(?:gastos|costos?|flete|envio|traslado)',
  `(?:me|nos) (?:lo |la |los |las )?(?:transferis|transfieres|transfiere|depositas|deposita|(?:prestas|presta)${NO_ES_UNA_COSA}|giras|adelantas|haces (?:vos )?(?:una|la) transferencia|haces (?:vos )?(?:un|el) (?:deposito|pago|prestamo)|ayudas con (?:una|la|un) (?:transferencia|pago|deposito|plata))`,
  `(?:me |nos )?(?:lo |la |los |las )?${PODES} (?:me |nos )?(?:prestar(?:me|nos)?${NO_ES_UNA_COSA}|(?:prestar|transferir|depositar|girar|adelantar|donar)(?:me|nos)?(?:lo|la|los|las)|(?:transferir|depositar|girar|adelantar|donar)(?:me|nos)?)`,
  `(?:me |nos )?${PODES} (?:me |nos )?(?:hacer|ayudar con|ayudarme con|hacerme)(?:me|nos)? (?:una|la|un|el) (?:transferencia|deposito|pago|prestamo|giro)`,
  '(?:necesito|necesitamos|preciso|precisamos|quiero) (?:que )?(?:me |nos )?(?:transfieras|transfiera|deposites|deposite|prestes|preste|gires|gire|hagas (?:una|la|un|el) (?:transferencia|deposito|pago)|haga (?:una|la|un|el) (?:transferencia|deposito|pago)|ayudes con (?:una|un) (?:transferencia|pago|deposito)|mandes (?:plata|dinero|guita)|envies (?:plata|dinero|guita))',
  `(?:necesito|necesitamos|preciso|precisamos) (?:urgente(?:mente)? )?(?:(?:hacer |realizar |pagar |transferir |que alguien (?:me|nos) )?(?:un|una|el|la|algo)? ?(?:pago|transferencia|deposito|giro|prestamo|anticipo|adelanto)|${PLATA}|(?:juntar |unos )?(?:${MONTO}|${CIFRA_GRANDE}))`,
  `(?:necesito|necesitamos|preciso|precisamos|falta|faltan) (?:comprar|pagar|juntar|cubrir|completar|reunir)${hueco(45)}(?:${MONTO}|${CIFRA_GRANDE})`,
  'hac(?:e|er|es)me (?:una|la|un|el) (?:transferencia|deposito|giro|prestamo)',
  `(?:colabora|ayuda)(?:me|nos)? (?:con )?${hueco(20)}(?:${PLATA}|${MONTO})`,
)
const TRANSFERIR = unir(
  `(?:si|debe|debes|tiene que|tenes que|hay que|deberas?) (?:me |nos |lo |la )?(?:transfier|transfer|deposit|abon|gir)\\w*${hueco(45)}(?:al|a|en|el|la|los|las) (?:\\w+ ){0,2}?(?:cbu|cvu|alias|cuenta|${PLATA}|honorarios|sena|gastos|${MONTO})`,
  `con (?:${MONTO}|${CIFRA_GRANDE}) (?:lo |la |se |te |ya )?(?:arregl|solucion|resolv|larg|solt|cerr|zaf|cubr)\\w*`,
  `(?<!(?:te|le|les|ya|yo|me|nos|se|lo|la) )(?:transferi|transfiere|transfiera|deposita|deposite|transferir|depositar) (?:ya |ahora |hoy |urgente |por favor |el |la |los |las |esos |ese |esa )*(?:a|al|en|${PLATA}|${MONTO}|monto|importe|total|pago)`,
  '(?:realiza|realice|realizar|hace|haga|hacer|efectua|efectue|efectuar|completa|complete|completar) (?:una|la|el|un|tu|su)(?: \\w+)? (?:transferencia|deposito|pago)',
  `(?:envia|envie|enviar|manda|mande|mandar|gira|gire|girar) (?:el |la |los |las |un |una )?(?:${PLATA}|${MONTO}|pago|anticipo|comprobante de pago)`,
  '(?:transferi|transfiera|deposita|deposite) (?:el |la |los |las )?(?:seguro de (?:vida|caucion|credito)|gastos? (?:de|administrativ)\\w*|sellado|tasa|arancel|comision|gestoria)',
  '(?:paguen|abonen|depositen|transfieran)(?:lo|la|los|las)? (?:hoy |ya |ahora )?(?:a|al|en) (?:esta |este |mi |el |la )?(?:cuenta|cbu|cvu|alias)',
  `(?:depositas|pones|invertis|arrancas con|empezas con|entras con) (?:${MONTO}|${CIFRA_GRANDE})`,
  `(?:gestora?|abogad[oa]|contacto|conocido)${hueco(15)}(?:lo|la|te|se) (?:lo |la )?(?:resuelv|solucion|arregl|destrab|gestion)\\w* (?:por|con) ${MONTO}`,
  '(?:solo|solamente|unicamente) (?:por |con |acepto |aceptamos |se acepta |se aceptan )?transferencias?',
)
const PAGAR = '(?:paga|pague|pagar|pagues|pagas|pagando|pagalo|pagala|arregle el pago|arregla el pago|cubri|cubra|cubrir|renova|renove|renueve|renovar|abona|abone|abonar|abones|abonando|abonalo|abonala|cancela|cancele|cancelar|integra|integre|integrar|regulari(?:za|ce|zar|zala|zalo)|salda|salde|saldar|debes pagar|debe pagar)'
const COSA_A_PAGAR = `(?:tasa|arancel|aduana|(?:foto ?)?multas?|infraccion|deuda|impuesto|cargo|costo|gasto|sellado|tarifa|envio|flete|seguro|comision|fianza|rescate|saldo|factura|cuota|importe|monto|tramite|gestion|derechos?|alias|cbu|cvu|${MONTO})`

export const ENTIDAD = 'comisaria|cuenta dni|mi argentina|sube|telecentro|directv|cablevision|swiss medical|osde|registro (?:civil|automotor|de la propiedad)|municipio|escuela|colegio|empresa de (?:luz|gas|agua)|estudio (?:juridico|contable)|banco|mercado ?pago|mercado ?libre|anses|afip|arca|pami|renaper|ministerio|gobierno|municipalidad|policia|fiscalia|juzgado|interpol|correo argentino|edenor|edesur|metrogas|naturgy|aysa|movistar|personal|claro|telecom|fibertel|flow|visa|mastercard|naranja|uala|brubank|whats ?app|microsoft|google|apple|amazon|soporte|hospital|obra social'
const SECTOR = '(?:area|sector|departamento|equipo|centro|oficina) (?:de |del )?(?:seguridad|fraudes?|prevencion(?: de fraudes?)?|cobranzas|legales|soporte(?: tecnico)?|atencion(?: al cliente)?|reclutamiento|recursos humanos|sistemas)'

const NUMERO_COMUN = '\\(?(?!0? ?8\\d\\d)\\+?\\d[\\d ().-]{6,16}\\d'
const NO_ERA_YO = /no (?:era|fui|soy) yo|hice la denuncia|recupere (?:la linea|el numero|la cuenta)|no (?:les |le )?(?:contesten|respondan|transfieran|hagan caso)/
const APARATO = '(?:celu|celular|telefono|cel|iphone|movil|whats ?app|linea)'
const SE_ROMPIO = '(?:rompio|cayo|mojo|robaron|robo|hackearon|quemo|dano|averio|estropeo|ha (?:roto|caido|mojado|quemado|danado|averiado|estropeado|perdido)|han (?:robado|hackeado))'
const SIN_TELEFONO = unir(
  `(?:se me |me )?${SE_ROMPIO} (?:el |mi |la )?${APARATO}`,
  `(?:el|mi) ${APARATO} (?:(?:se )?(?:me )?${SE_ROMPIO}|esta (?:rot[oa]|en reparacion|muert[oa])|dejo de (?:andar|funcionar)|no (?:anda|funciona) mas)`,
  `(?:perdi|rompi|moje|he perdido|he roto) (?:el |mi )${APARATO}`,
)
const ESCRIBIME_ACA = '(?:escrib(?:i|e|a)|habl(?:a|e)|llam(?:a|e)|mand(?:a|e)|envi(?:a|e)|contact(?:a|e)|respond(?:e|a)|contest(?:a|e))me(?: \\w+){0,3}? (?:a|al|en|por|desde) (?:este|ese|mi nuevo) (?:numero|whats ?app|wsp|wpp|celu|celular|telefono|movil|contacto|cel)'

const LLAMA_AL_SOPORTE = `(?:llam(?:a|e|en|ar|anos|enos|ame|eme)|marc(?:a|ar)|marque|comunic(?:ate|arse|arte)|comuniquese|contact(?:a|e|ar|ate|ese|anos|enos))${hueco(20)}(?:soporte|servicio tecnico|centro de (?:ayuda|atencion|soporte)|tecnic[oa]s? (?:de|certificad[oa]s?|oficial(?:es)?|autorizad[oa]s?))${hueco(20)}(?:microsoft|windows|apple|google|android|norton|mcafee|oficial|certificad[oa]s?|autorizad[oa]s?|0 ?800|0 ?810|\\+?\\d[\\d -]{6,})`

const PRESTA_CUENTA = unir('(?:me |nos )?(?:prest|alquil)\\w*', 'necesito', 'necesitamos', 'necesitaria', 'preciso', 'precisamos', 'busco', 'buscamos', '(?:puedo|podemos|podria|podriamos|me dejas|nos dejas|dejame|dejanos) usar(?:te)?', 'us(?:o|amos)')
const CUENTA_PROPIA = '(?:cuenta(?: bancaria)?|mercado ?pago|billetera|uala|cuenta dni)'
const PARA_RECIBIR = unir('para (?:recibir|cobrar|mover)', '(?:para )?que (?:me|nos|le|les) (?:deposit|transfier|gir|pagu|acredit)\\w*', '(?:que |porque |ya que )?(?:me|nos) (?:van a|tienen que) (?:deposit|transfer|gir|pag|acredit)\\w*')
const PARA_MOVER_PLATA = unir(`${CUENTA_PROPIA}${hueco(60)}(?:${PARA_RECIBIR}|para (?:depositar|pasar|transferir) (?:un|una|unos|unas|plata|dinero|fondos))`, `(?:cbu|cvu|alias)${hueco(60)}${PARA_RECIBIR}`)
const TE_LLEVAS = unir(
  `te (?:doy|dejo|pago|damos|dejamos|pagamos|queda|quedas|quedan|llevas|corresponden?) (?:con )?(?:el |la |un |una |unos |tu )?(?:\\d+ ?%|\\w+ por ciento|comision|parte|mitad|${MONTO}|${CIFRA_GRANDE})`,
  '(?:a cambio|por) de una? (?:comision|parte|porcentaje)', '(?:una|tu|buena) comision', '\\d+ ?%', 'por ciento', `ganas (?:un|una|el|${MONTO})`, `pag(?:o|amos) (?:por (?:dia|semana|mes)|semanal|diario|${MONTO})`,
)

const FAMILIA = '(?:hij[oa]|herman[oa]|madre|padre|mama|papa|niet[oa]|abuel[oa]|esposa|marido|familiar|sobrin[oa])'

const BASE = [
  {
    id: 'msj_pide_codigo',
    pide: 'codigo',
    fuerte: true,
    grupo: 'msj_datos',
    peso: 65,
    texto: 'Te pide un código que te llegó. Con ese código entran a tu cuenta: ni el banco ni WhatsApp te lo piden, así que no se lo pases a nadie.',
    patrones: [
      patron(`${PIDE}${hueco(50)}${CODIGO_CLARO}`),
      patron(`(?:${LLEGO}|${RECIBE})${hueco(45)}(?:codigo|codiguito|token|pin|sms|numerito|numeritos|mensajito)[^?\\n]{0,130}?${PASALO}`),
      patron(`(?:codigo|codiguito|token|sms|numerito|numeritos|mensajito)${hueco(40)}(?:te |le |les )?(?:${LLEGO})[^?\\n]{0,110}?${PASALO}`),
      patron(`(?:numeros|digitos|cifras)${hueco(30)}(?:al|en el|por) (?:celu|celular|telefono|sms|mensaje|mensajito|whats ?app)[^?\\n]{0,110}?${PASALO}`),
      patron(`(?:codigo|token|pin)${hueco(50)}(?:pasa|manda|envia|reenvia|deci|dicta|comparti)(?:me|nos)(?:lo|la)`),
      patron(`(?:codigo|token)${hueco(60)}(?:pasa|manda|envia|reenvia|comparti|informa|dicta)(?:selo|sela)`),
    ],
    salvo: CODIGO_AJENO,
  },
  {
    id: 'msj_pide_codigo_suelto',
    pide: 'codigo',
    grupo: 'msj_datos',
    peso: 26,
    texto: 'Te pide un código. Si es uno que te llegó por mensaje para entrar a una cuenta, no lo pases.',
    patrones: [patron(`${PIDE}${hueco(25)}(?:el |ese |un |tu |su |este )?(?:codigo|codiguito|pin)`), patron(`(?:codigo|pin)${hueco(45)}${ME_LO_DAS}`)],
    salvo: /codigo (?:postal|qr|fuente|penal|civil|morse|promocional|del? (?:barras?|area|descuento|producto|articulo|seguimiento|cliente|referencia|reserva|vestimenta|color|error|zoom|meet|classroom|curso|aula|repuesto|modelo|porton|edificio|ascensor|puerta|clase|reunion|materia|receta|alarma|oferta|promo|cupon|invitacion|referido))|github|programa/,
    si: (activas) => !activas.has('msj_pide_codigo'),
  },
  {
    id: 'msj_pide_clave',
    pide: 'clave',
    fuerte: true,
    grupo: 'msj_datos',
    peso: 60,
    texto: 'Te pide la clave de una cuenta. Ningún banco, organismo ni empresa la necesita: no la digas ni la escribas en un mensaje.',
    patrones: [patron(`${PIDE}${hueco(45)}${CLAVE_CLARA}`)],
    salvo: /(?:clave|contrasena|password|pass|pin) (?:de|del|para) (?:la |el |tu |su |los )?(?:wi-?fi|red|netflix|disney|spotify|hbo|max|prime|flow|star|alarma|porton|puerta|zoom|meet|reunion|router|modem|candado|edificio)|(?:netflix|spotify|disney|wi-?fi)/,
  },
  {
    id: 'msj_pide_clave_suelta',
    pide: 'clave',
    grupo: 'msj_datos',
    peso: 32,
    texto: 'Te pide una clave. Si es de una cuenta tuya, no la pases: nadie la necesita para ayudarte.',
    patrones: [patron(`${PIDE}${hueco(45)}${CLAVE_SUELTA}`)],
    salvo: CLAVE_COMUN,
    si: (activas) => !activas.has('msj_pide_clave') && !activas.has('msj_pide_codigo'),
  },
  {
    id: 'msj_carga_clave',
    pide: 'clave',
    grupo: 'msj_datos',
    peso: 18,
    texto: 'Te hace entrar con tu clave desde el mensaje. Si es de verdad, vas a poder entrar igual escribiendo vos la dirección oficial.',
    patrones: [
      patron(`(?:${CARGA}|inici(?:a|e|ar) sesion)${hueco(60)}(?:${CLAVE_CLARA}|${CLAVE_SUELTA})`),
      patron(`(?:inici(?:a|e|ar) sesion|ingres(?:a|e|ar)|acced(?:e|a|er)|entr(?:a|e|ar)|logue(?:ate|ese)) (?:con|usando) (?:tu |su |el |la )?(?:apple id|cuenta|usuario|correo|mail|credenciales|clave)`),
      patron('(?:inici(?:a|e) sesion|ingres(?:a|e)|entr(?:a|e)|logue(?:ate|ese)|conect(?:a|e|ate|ese)|registr(?:ate|ese)) (?:con )?(?:tu |su )(?:cuenta de )?(?:instagram|facebook|face|tik ?tok|twitter|steam|roblox|icloud)(?=[^]{0,140}~)'),
      patron(`(?:${CLAVE_CLARA}|(?:tu|su|la) ${CLAVE_SUELTA}|(?:tu|su) token(?: digital)?|home ?banking)${hueco(30)}(?:vence|expira|caduca|vencio|expiro|caduco|(?:esta|fue|sera|ha sido) (?:por vencer|bloquead|vencid|suspendid|inhabilitad)\\w*)`),
    ],
    salvo: CLAVE_COMUN,
    si: (activas) => !activas.has('msj_pide_clave') && !activas.has('msj_pide_clave_suelta'),
  },
  {
    id: 'msj_pide_tarjeta',
    pide: 'tarjeta',
    fuerte: true,
    grupo: 'msj_datos',
    peso: 60,
    texto: 'Te pide datos de tu tarjeta (el número, el código de atrás o una foto). Con eso pueden comprar en tu nombre.',
    patrones: [
      patron(`${PIDE}${hueco(50)}${DATO_DE_TARJETA}`),
      patron(`${CARGA}${hueco(40)}(?:cvv2?|cvc|codigo de seguridad (?:de (?:la |tu |su )?tarjeta|del dorso)|los (?:16|dieciseis) (?:numeros|digitos))`),
      patron(`(?:numero|numeros|datos) de (?:la |tu |su )?tarjeta${hueco(25)}(?:codigo|clave) de seguridad`),
    ],
    salvo: /tarjeta de (?:cumple|invitacion|felicitacion|navidad|presentacion|embarque|memoria|video|visita|regalo|fin de ano)|tarjeta (?:sube|navidena|personal|roja|amarilla)/,
  },
  {
    id: 'msj_carga_tarjeta',
    pide: 'tarjeta',
    grupo: 'msj_datos',
    peso: 24,
    texto: 'Te manda a cargar los datos de tu tarjeta. Hacelo solo en un sitio al que hayas entrado vos.',
    patrones: [
      patron(`${CARGA}${hueco(40)}(?:${DATO_DE_TARJETA}|(?:tu|su|la) tarjeta|(?:y|e) (?:la |tu |su )?tarjeta)`),
      patron(`(?:agente|asesora?|operadora?|representante|ejecutiv[oa]|gestora?|emplead[oa]|personal|banco)${hueco(30)}(?:llam|comunic|contact)\\w*[^\\n~]{0,80}?(?:tene|tenga|ten|tener|prepara|prepare) (?:tu |su |la )?tarjeta${hueco(25)}(?:a mano|a la mano|cerca|lista|preparada)`),
      patron('(?:actuali[zc]|confirm|verifi[cq]|registr|valid|modifi[cq])\\w* (?:tu |su |el |la )?(?:medio|metodo|forma) de (?:pago|facturacion)(?=[^]{0,120}~)'),
      patron(`(?:paga|pagas|pagando|pagar|abona|abonas|abonando|abonar)${hueco(45)}con (?:tu |la |una )?tarjeta(?=[^]{0,120}~)`),
    ],
    si: (activas) => !activas.has('msj_pide_tarjeta'),
  },
  {
    id: 'msj_pide_semilla',
    pide: 'clave',
    fuerte: true,
    grupo: 'msj_datos',
    peso: 70,
    texto: 'Te pide la frase de recuperación de una billetera cripto. Quien la tiene se lleva todo y no se puede deshacer.',
    patrones: [patron(`${unir(PIDE, CARGA, 'importa(?:r)?', 'conecta(?:r)?', 'sincroniza(?:r)?')}${hueco(60)}${SEMILLA}`)],
  },
  {
    id: 'msj_pide_identidad',
    pide: 'datos',
    grupo: 'msj_datos',
    peso: 14,
    texto: 'Te pide datos personales o una foto del DNI. Con eso pueden sacar créditos o abrir cuentas a tu nombre.',
    patrones: [patron(`${PIDE}${hueco(50)}${IDENTIDAD}`), patron(`(?:escrib|respond|contest|mand|envi)\\w*${hueco(75)}(?:con |adjuntando |indicando )(?:una? |la |tu |su |tus |sus )?${hueco(30)}(?:(?:foto|fotos|copia|numero)(?: del?)? (?:tu |su )?(?:dni|documento|cuil|cedula)|dni|cuil|datos personales)`)],
  },
  {
    id: 'msj_pide_cuenta',
    grupo: 'msj_datos',
    peso: 5,
    texto: 'Te pide tu CBU, CVU o alias. Para que te depositen alcanza con eso: nunca hace falta una clave ni un código.',
    patrones: [patron(`${PIDE}${hueco(35)}${NO_ES_DESTINO}${CUENTA}`), patron(`${CARGA}${hueco(25)}${NO_ES_DESTINO}${CUENTA}`)],
  },
  {
    id: 'msj_datos_por_enlace',
    pide: 'datos',
    grupo: 'msj_datos',
    peso: 14,
    texto: 'Te hace confirmar o actualizar tus datos. Si hace falta de verdad, vas a verlo entrando vos a la app o al sitio oficial.',
    patrones: [
      patron(`${CARGA}${hueco(35)}${IDENTIDAD}`),
      patron(`(?:verifi(?:ca|que|car)|valid(?:a|e|ar)|confirm(?:a|e|ar)|reactiv(?:a|e|ar)|restable(?:ce|zca|cer)|desbloque(?:a|e|ar|es)|habilit(?:a|e|ar))${hueco(20)}(?:tu|su|la|esta) (?:cuenta|identidad|usuario|direccion|acceso|perfil|linea|billetera|tarjeta|compra)`),
      patron(`(?:vincul(?:a|e|ar)|sincroni(?:za|ce|zar)|reactiv(?:a|e|ar))${hueco(20)}(?:tu|su) token`),
      patron(`(?:confirm|actuali[zc]|corrig|corregi)(?:a|e|i|ar|ir|ando|iendo)?${hueco(15)}(?:direccion|domicilio)(?: de (?:envio|entrega))?`),
      patron('(?:direccion|domicilio)(?: de (?:envio|entrega))? (?:incomplet|incorrect|erron)\\w*'),
    ],
    salvo: /(?:trae|traigan|entrega|entreguen|presenta|presenten|lleva|lleven)(?:la|lo|las|los)?(?: \w+){0,3} (?:al|a la|en la|en el) (?:colegio|escuela|jardin|secretaria|direccion|mesa de entradas|club|consultorio|oficina|ventanilla)/,
  },
  {
    id: 'msj_formulario',
    pide: 'datos',
    grupo: 'msj_datos',
    peso: 5,
    texto: 'Te hace completar un formulario. Fijate de quién es la página antes de poner tus datos.',
    patrones: [patron(`(?:${CARGA}|complet\\w+)${hueco(20)}formulario`)],
    si: (activas) => !activas.has('msj_datos_por_enlace'),
  },
  {
    id: 'msj_control_remoto',
    pide: 'control',
    fuerte: true,
    grupo: 'msj_control',
    peso: 65,
    texto: 'Te hace instalar una app para manejar tu pantalla o te pide compartirla. Así ven tus claves y operan en tu banco por vos.',
    patrones: [
      patron('any ?desk', 'team ?viewer', 'quick ?support', 'rust ?desk', 'ultra ?viewer', 'supremo control', 'air ?droid(?: remote)?', 'alpemix', 'screen ?connect'),
      patron(`(?:descarg|instal|baj|abr|necesit|precis|ejecut|autori[zc]|permiti|acept)\\w*${hueco(50)}(?:app|aplicacion|programa|acceso|soporte|asistencia|control) (?:de |para (?:la )?)?(?:asistencia remota|soporte remoto|acceso remoto|control remoto|remot[oa]|asistencia tecnica)`),
      patron(`(?:para que|asi|y) (?:yo |lo |la |te |le |nosotros )?(?:pueda |puedo |podamos |podemos )?(?:entr|acced|manej|control|tom(?:o|ar|amos) (?:el )?control|configur)\\w*${hueco(25)}(?:a |de |en )?(?:tu|su) (?:celu|celular|telefono|compu|computadora|pantalla|equipo|pc|notebook|aparato)`),
      patron('(?:comparti(?:r|me|s|la|mela)?|comparte(?:me|la)?|comparta(?:me|la)?|compartas|activ(?:a|ar|es) (?:el )?compartir) (?:conmigo )?(?:la |tu |su )?pantalla'),
    ],
    salvo: /\b(?:zoom|meet|teams|reunion|presentacion|clase|webinar|discord|exposicion)\b/,
  },
  {
    id: 'msj_falso_soporte',
    pide: 'control',
    fuerte: true,
    grupo: 'msj_control',
    peso: 46,
    texto: 'Dice que tu aparato tiene un virus y te hace llamar a un soporte. Microsoft, Apple y Google no avisan así: no llames ni dejes que entren a tu equipo.',
    patrones: [
      patron(`(?:virus|infectad[oa]|hackead[oa]|en riesgo)[^~]{0,80}?${LLAMA_AL_SOPORTE}`),
      patron(`${LLAMA_AL_SOPORTE}[^~]{0,80}?(?:virus|infectad[oa]|hackead[oa])`),
    ],
    sin: /(?<![a-z])(?:ya|me|nos|los|le) (?:hable|llame|comunique|contacte|hackearon|entro|entraron|infectaron|infecto)(?![a-z])/,
  },
  {
    id: 'msj_cajero',
    pide: 'clave',
    fuerte: true,
    grupo: 'msj_control',
    peso: 60,
    texto: 'Te manda al cajero para sacar una clave o seguir sus pasos. Es una trampa conocida: en el cajero no se cobra ningún bono ni premio.',
    patrones: [
      patron(`(?:anda|andate|vaya|vayas|acerca(?:te|rte)|acerquese|acercarse|dirigi(?:te|rte)|dirijase|dirigirse|pasa|ve|ir|concurri|concurra)${hueco(30)}cajero${hueco(120)}(?:clave|codigo|token|gener|gestion|guio|guiamos|indic|paso a paso|acredit|beneficio|bono|instrucciones)`),
      patron(`(?:anda|andate|vayas|acerques|acerca(?:te|rte)|acerquese|dirigi(?:te|rte)|dirijase|ir|concurri)${hueco(30)}cajero${hueco(60)}(?:y |con )(?:me (?:llam|escrib|avis)|llam|avis|escrib|te (?:digo|explico|guio|indico|voy))\\w*`),
      patron(`(?:gener|obten|saca|gestion|solicit|pedi)\\w*${hueco(30)}(?:clave|codigo|token|usuario|pin)${hueco(40)}(?:en|desde|por) (?:el |un |cualquier )?cajero`),
      patron(`(?:clave|codigo|token)${hueco(40)}(?:emite|entrega|imprime|sale|da) (?:en )?(?:el )?cajero`),
    ],
  },
  {
    id: 'msj_vincular',
    pide: 'codigo',
    fuerte: true,
    grupo: 'msj_control',
    peso: 58,
    texto: 'Te hace vincular tu WhatsApp o escanear un QR para verificarte. Eso le abre tu cuenta en otro aparato.',
    patrones: [
      patron('codigo de vinculacion'),
      patron(`(?:escane|captur|abri|entr|toc|and|ingres|acept)\\w*${hueco(60)}dispositivos? vinculados?`),
      patron(`dispositivos? vinculados?${hueco(60)}(?:escane|acept|vincul|confirm)\\w*`),
      patron(`vincul(?:a|e|ar|es|ando|emos)(?:te|lo|la)? (?:tu |su |el |un |nuestro |este |mi )?(?:whats ?app|dispositivo|cuenta de whats ?app)`),
      patron(`escane\\w*${hueco(30)}(?:qr|codigo)${hueco(40)}(?:votar|voto|que (?:sos|eres|es) (?:mayor|human|una persona|un))`),
    ],
  },
  {
    id: 'msj_desvio',
    pide: 'control',
    fuerte: true,
    grupo: 'msj_control',
    peso: 60,
    texto: 'Te hace marcar un código con asteriscos o numerales. Eso desvía tus llamadas a otra persona, que recibe por vos los códigos del banco.',
    patrones: [/(?:marc|marqu|disc|disqu|llam|tecle|ingres|digit|pon)[a-z]*[^.!?\n]{0,30}[*#]{1,2}(?:21|61|62|67|002|004|72|90)\*/g],
  },
  {
    id: 'msj_cobro_con_tarjeta',
    pide: 'tarjeta',
    fuerte: true,
    grupo: 'msj_plata',
    peso: 48,
    texto: 'Dice que para cobrar tenés que cargar tu tarjeta o escanear un QR. Eso sirve para pagar: para recibir plata alcanza con tu alias.',
    salvo: /(?:en (?:la|una|el)|con el) (?:caja|ventanilla|mostrador|sucursal|posnet|lector|local|totem)|qr del? cliente/,
    patrones: [
      patron(`(?:recib|cobr|acredit)\\w*${hueco(35)}(?:pago|dinero|plata|transferencia|venta)[^\\n~]{0,80}?(?:datos|numeros?) de (?:la |tu |su )?tarjeta`),
      patron(`(?:datos|numeros?) de (?:la |tu |su )?tarjeta${hueco(60)}(?:te (?:deposit|acredit|transfier|pag)|recib|cobr)\\w*`),
      patron(`escane\\w*${hueco(30)}(?:qr|codigo)${hueco(40)}(?:para |y |asi )(?:poder |te )?(?:recib|cobr|acredit|deposit)\\w*`),
      patron(`para (?:poder )?(?:recibir (?:el |la |tu |su )?(?:pago|dinero|plata|transferencia|venta)|cobrar(?:lo|la)?|acreditar(?:lo|la)?)${hueco(50)}escane\\w*`),
    ],
  },
  {
    id: 'msj_debin',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_plata',
    peso: 48,
    texto: 'Te hace aceptar un DEBIN o una solicitud de dinero. Aceptarla es pagar, no cobrar.',
    patrones: [
      patron(`(?:acept|aprob|apruebe|autori[zc]|confirm)\\w*${hueco(30)}(?:debin|solicitud de (?:dinero|pago|transferencia)|pedido de (?:dinero|pago))`),
    ],
  },
  {
    id: 'msj_mula',
    pide: 'cuenta',
    fuerte: true,
    grupo: 'msj_plata',
    peso: 56,
    texto: 'Te ofrece plata por usar tu cuenta para mover la de otros. Suele ser plata de una estafa, y la causa penal puede quedar a tu nombre.',
    patrones: [
      patron(`${PRESTA_CUENTA}${hueco(20)}(?:tu|su|una|un) ${PARA_MOVER_PLATA}(?=[^\\n~]{0,160}?${TE_LLEVAS})`),
      patron(`${TE_LLEVAS}${hueco(60)}${PRESTA_CUENTA}${hueco(20)}(?:tu|su|una|un) ${PARA_MOVER_PLATA}`),
      patron(`(?:me |nos )?(?:prest|alquil)\\w*${hueco(20)}(?:tu|su|una|la) (?:${CUENTA_PROPIA}|cbu|cvu)(?=[^\\n~]{0,160}?${TE_LLEVAS})`),
      patron(`(?:compro|compramos|alquilo|alquilamos|alquila(?:me|nos)|pag(?:o|amos) por)${hueco(12)}(?:tu |su |tus |una |unas )?cuentas? (?:bancarias?|verificadas?|(?:de |en )?(?:mercado ?pago|uala|brubank|naranja|lemon|personal pay|bancos?|cuenta dni))`),
      patron(`(?:recib|cobr)\\w*${hueco(45)}(?:en|a) (?:tu|su|una) (?:cuenta|mercado ?pago|billetera|cbu|cvu|alias|uala|cuenta dni)${hueco(60)}(?:comision|te (?:qued|gan|dej|doy|pag)|por ciento|\\d+ ?%)\\w*`),
    ],
  },
  {
    id: 'msj_cuenta_prestada',
    pide: 'cuenta',
    grupo: 'msj_plata',
    peso: 30,
    texto: 'Te pide que recibas en tu cuenta plata de otras personas. Si viene de una estafa, la que figura es tu cuenta: no aceptes si no conocés bien a quien lo pide.',
    patrones: [
      patron(`${PRESTA_CUENTA}${hueco(20)}(?:tu|su) ${PARA_MOVER_PLATA}`),
      patron(`${PRESTA_CUENTA}${hueco(20)}(?:una|un|alguna|algun) (?:${CUENTA_PROPIA}|cbu|cvu|alias)${hueco(60)}que (?:me|nos|le|les) (?:deposit|transfier|gir|pagu|acredit)\\w*`),
      patron(`(?<!(?:cuando|apenas|una vez que|en cuanto|ni bien) )te (?:depositen|transfieran|giren|acrediten|van a (?:depositar|transferir|girar|acreditar))${hueco(30)}(?:${PLATA}|pagos?|transferencia|${MONTO}|${CIFRA_GRANDE})[^\\n~]{0,60}?(?:me|nos) (?:la|lo|las|los) (?:pas|transfer|transfier|mand|gir|das|den|des|devolv|devuelv|envi)\\w*`),
    ],
    salvo: /debito automatico|debitar/,
    si: (activas) => !activas.has('msj_mula'),
  },
  {
    id: 'msj_tarjetas_regalo',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_plata',
    peso: 58,
    texto: 'Te pide tarjetas de regalo o sus códigos. Es plata que no se puede recuperar: nadie serio cobra así.',
    patrones: [
      patron(`(?:compra(?:me|nos)?|compre(?:me)?|compres|comprar(?:me)?|consegui(?:me)?|consigas|consiga|necesito|necesitamos|pasa(?:me)|manda(?:me)|envia(?:me)|pases|mandes|envies|busca(?:me)?)${hueco(45)}(?:gift ?cards?|tarjetas? (?:de )?(?:regalo|google play|steam|itunes|apple|amazon|playstation|xbox|prepagas?)|codigos? de (?:las )?(?:tarjetas|gift))`),
    ],
    salvo: /ganaste|cumple|te (?:regal|mand|envi)|sorte/,
  },
  {
    id: 'msj_cuenta_segura',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_plata',
    peso: 60,
    texto: 'Te hace pasar tu plata a una "cuenta segura". No existe: ningún banco te pide mover tu plata para protegerla.',
    patrones: [
      patron(`(?:transfer|pas|mov|mand|envi|resguard|deposit|deriv|coloc)\\w*${hueco(60)}(?:cuenta|cbu|cvu|alias)s? (?:segur[oa]s?|de (?:resguardo|seguridad|respaldo|proteccion|custodia)|provisori[oa]|temporal|transitori[oa]|puente|espejo|protegida)`),
      patron(`(?:resguard|proteg|poner a salvo)\\w*${hueco(30)}(?:tu|su|tus|sus|los|el) (?:plata|dinero|fondos|ahorros|saldo)${hueco(60)}(?:transfer|cuenta|cbu|cvu|alias|deposit)`),
    ],
  },
  {
    id: 'msj_extorsion',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_extorsion',
    peso: 70,
    texto: 'Te amenaza con publicar fotos o videos si no pagás. Se manda en masa y casi nunca es cierto: no pagues ni contestes.',
    patrones: [
      patron(`(?:tengo|tenemos|grabe|grabamos|grabado|grabaron|captur\\w+|obtuve|consegui|descargue)${hueco(70)}(?:videos?|fotos?|imagenes|camara|webcam|grabacion(?:es)?|capturas?|conversaciones|historial)`),
      patron(`(?:hackee|hackeamos|hackeado|infecte|infectamos|tengo acceso a|tenemos acceso a|accedi a|obtuve acceso a)${hueco(50)}(?:tu|su|tus|sus|el) (?:dispositivo|celular|telefono|computadora|camara|cuentas?|sistema|contactos)`),
    ],
    con: /(?:public|difund|mand|envi|compart|reenvi|mostr|sub)\w*[^.!?]{0,60}(?:contactos|familia|amigos|redes|conocidos|videos?|fotos?)[^]*(?:si no|\$|usd|bitcoin|btc|plata|dinero|pag|transfer)|(?:si no|\$|usd|bitcoin|btc|plata|dinero|pag|transfer)[^]*(?:public|difund|mand|envi|compart|reenvi|mostr|sub)\w*[^.!?]{0,60}(?:contactos|familia|amigos|redes|conocidos|videos?|fotos?)/,
  },
  {
    id: 'msj_secuestro',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_extorsion',
    peso: 75,
    texto: 'Dice que le pasó algo a alguien de tu familia para que pagues sin pensar. Cortá y llamá a esa persona: casi siempre está bien.',
    patrones: [
      patron(`(?:tenemos|tengo) (?:secuestrad[oa] )?a (?:tu|su) ${FAMILIA}`, `(?:tu|su) ${FAMILIA} (?:esta|fue|ha sido) (?:con nosotros|secuestrad[oa]|en nuestro poder)`, '(?:tu|su) familia(?:r)? (?:esta en peligro|va a pagar)'),
    ],
    con: /no (?:llames|avises|cortes|corte|llame|hables|cuelgues)|policia|plata|dinero|rescate|matar|matamos|lastim|pag(?:a|ar|o|ue|ues)\b|transfer|no (?:lo|la) (?:ves|vas a ver)|instrucciones/,
  },
  {
    id: 'msj_te_transferi_de_mas',
    pide: 'plata',
    grupo: 'msj_historia',
    historia: 'devolucion',
    peso: 36,
    texto: 'Dice que te mandó plata de más o por error y quiere que se la devuelvas. Mirá tu cuenta desde la app: muchas veces el comprobante es falso.',
    patrones: [
      patron(`(?:transferi(?:mos|do)?|deposit(?:e|amos)|gir(?:e|amos)|acredit(?:e|amos)|hic(?:e|imos) (?:una|la|el) (?:transferencia|deposito)|(?:te|le|les) (?:pague|pagamos|hice el pago))(?![a-z])${hueco(60)}(?:de mas|por error|equivoca\\w+|sin querer|doble|dos veces)`),
      patron(`(?:mande|envie|cargue|pase)${hueco(25)}(?:${PLATA}|${MONTO}|recarga|carga)${hueco(50)}(?:de mas|por error|equivoca\\w+|sin querer|doble|dos veces)`, '(?:mande|envie) de mas'),
      patron(`(?:me equivoque|por error|sin querer)${hueco(50)}(?:te|le) (?:transferi|deposite|cargue)`),
      patron('se (?:le|te) (?:acredit|deposit|transfir|gir)\\w* (?:por error|erroneamente|por equivocacion|de mas)', 'se (?:acredit|deposit|transfir|gir)\\w* (?:por error|erroneamente|por equivocacion|de mas)[^\\n~]{0,60}?(?:en|a) (?:su|tu) (?:cuenta|cbu|cvu|alias)'),
      patron(`(?:te|le) (?:transferi|deposite|mande|envie|pase|gire|hice)${hueco(30)}(?:${MONTO}|${CIFRA_GRANDE})${hueco(20)}en (?:vez|lugar) de`),
    ],
  },
  {
    id: 'msj_pide_plata',
    pide: 'plata',
    grupo: 'msj_plata',
    peso: 22,
    texto: 'Te pide plata. Antes de transferir, llamá a esa persona al número de siempre y confirmá que sea ella.',
    patrones: [patron(PIDE_PLATA)],
    salvo: /(?:a la|al|en la) (?:misma )?(?:cuenta|cbu|cvu|alias) de siempre|(?:me|nos) (?:la|lo|las|los) (?:pag|transfer|d|devolv|pas|gir|deposit)\w* cuando (?:puedas|quieras|cobres|tengas|vengas|nos ve)|lo que (?:me|nos) (?:debes|debias|prestaste)|en el trabajo|quien(?:es)? (?:puede|pueden|podria|podrian)/,
  },
  {
    id: 'msj_sena',
    pide: 'plata',
    grupo: 'msj_plata',
    peso: 14,
    texto: 'Te pide una seña o un anticipo. No lo pagues sin ver antes lo que alquilás o comprás, y fijate que el titular de la cuenta coincida.',
    patrones: [
      patron(`(?:${MONTO}|${CIFRA_GRANDE})${hueco(12)}(?:de |por la |para la |como )(?:sena|reserva|anticipo|adelanto)`),
      patron(`(?:sena|anticipo|adelanto|reserva) (?:de|es de|son|por)${hueco(10)}(?:${MONTO}|${CIFRA_GRANDE})`),
      patron(`(?:transfer|deposit|mand|envi|pag|abon|dej)\\w*${hueco(20)}(?:la|una|el|un) (?:sena|anticipo)`),
      patron(`con (?:el|la|un|una) (?:\\d{1,3} ?%|mitad|deposito|anticipo|adelanto)${hueco(40)}(?:te|le|se) (?:lo |la |los |las )?(?:guard|reserv|separ|apart|sen)\\w*`),
      patron('(?:me|nos) (?:la |lo )?(?:senas|senes|sena)', '(?:podes|podrias|queres|hay que|tenes que|puede|debe) senar(?:la|lo|me|nos)?', '(?:sena|reserva|anticipo|adelanto) (?:del?|con el) \\d{1,3} ?%'),
    ],
    salvo: /devolucion de (?:la |tu |su )?(?:sena|reserva|anticipo)|(?:te|le) (?:devuelvo|devolvemos|reintegro|reintegramos) (?:la|tu|su|el) (?:sena|reserva|anticipo)/,
    si: (activas) => !activas.has('msj_pide_plata'),
  },
  {
    id: 'msj_no_se_puede_ver',
    grupo: 'msj_historia',
    historia: 'alquiler',
    peso: 24,
    texto: 'Te pide plata por algo que no te deja ver antes. Así son los alquileres y las ventas que no existen: no señes sin verlo.',
    patrones: [
      patron(`(?:no (?:llego a|puedo|podria|podemos|voy a poder|se puede|hay (?:forma|manera) de)|es imposible|imposible) (?:mostr|visit|ensen|ver)(?:ar|er)?(?:lo|la|los|las|telo|tela)?(?! (?:hoy|manana|ahora|esta|hasta|el (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)))`),
      patron('(?:la|las) llaves? te (?:la|las) (?:mando|envio|mandamos|enviamos|dejo)(?: por (?:correo|encomienda|comisionista))?'),
      patron(`(?:te|se) (?:lo |la |los |las )?(?:guard|reserv|separ|apart)\\w*${hueco(25)}(?:hasta que|para cuando) (?:puedas|puedan|vengas|vengan|lo veas|la veas)`),
    ],
    si: (activas) => activas.has('msj_sena') || activas.has('msj_pide_plata'),
  },
  {
    id: 'msj_colecta',
    pide: 'plata',
    grupo: 'msj_historia',
    historia: 'colecta',
    peso: 20,
    texto: 'Junta plata para ayudar a alguien. Muchas colectas son reales y otras usan fotos ajenas: antes de donar, confirmá con la familia, la escuela o el hospital.',
    patrones: [
      patron('(?:cualquier|toda) (?:ayuda|aporte|colaboracion|monto|donacion) (?:sirve|suma|nos ayuda|ayuda|es (?:bienvenid[oa]|valios[oa]|importante))', '(?:lo que (?:puedas|puedan)|un granito de arena) (?:sirve|suma|ayuda)', '(?:hacemos|estamos (?:haciendo|juntando)|organizamos|abrimos) una (?:colecta|campana|rifa)', '(?:nos|me) (?:ayudan|ayuden|ayudas|ayudes) a (?:juntar|reunir|llegar)', '(?:para|si (?:quieren|pueden|queres|podes)) (?:donar|colaborar|aportar|ayudar)'),
    ],
    con: /^(?=[^]*(?:alias|cbu|cvu|mercado ?pago))(?=[^]*(?:oper(?:ar|acion|en|an)|cirugia|tratamiento|enferm|internad|leucemia|cancer|medicament|protesis|trasplante|terapia|accidente|incendi|perdio todo|perdieron todo|rescat|refugio))/,
    si: (activas) => !activas.has('msj_pide_plata'),
  },
  {
    id: 'msj_transferir',
    pide: 'plata',
    grupo: 'msj_plata',
    peso: 12,
    texto: 'Te hace transferir o depositar. Fijate a nombre de quién está la cuenta y confirmalo por otro lado antes de mandar plata.',
    patrones: [patron(TRANSFERIR)],
    si: (activas) => !activas.has('msj_pide_plata'),
  },
  {
    id: 'msj_pagar',
    pide: 'plata',
    grupo: 'msj_plata',
    peso: 8,
    texto: 'Te hace pagar desde el mensaje. Si la deuda es real, la vas a ver entrando vos al sitio o a la app oficial.',
    patrones: [
      patron(`${PAGAR}${hueco(45)}${COSA_A_PAGAR}`),
      patron(`${PAGAR} ?(?:aca|aqui|ya|ahora|hoy|online|en linea|con descuento)`),
      patron(`${COSA_A_PAGAR}${hueco(30)}(?:para (?:recibir|liberar|retirar|entregar|evitar)|impag[oa]|pendiente de pago)`, '(?:falta|pendiente) de pago', 'pago voluntario', 'no pudimos procesar (?:tu|su|el) pago', '(?:tu|el|su) pago (?:no se completo|fue rechazado|fallo)'),
      patron(`(?:renova|renove|renueve|renovar|reactiva|reactive|activa|active)${hueco(20)}(?:por|a) (?:solo |solamente )?${MONTO}`),
      new RegExp(`(?<![a-z0-9])${PAGAR}${hueco(30)}~`, 'g'),
      patron(`(?:aument|increment|duplic|recarg)\\w*${hueco(20)}(?:multa|deuda|infraccion|importe|monto)`),
    ],
    si: (activas) => !activas.has('msj_pide_plata') && !activas.has('msj_transferir'),
  },
  {
    id: 'msj_pagar_para_cobrar',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_historia',
    historia: 'adelanto',
    peso: 56,
    texto: 'Te hace pagar algo antes de darte plata, un premio o un préstamo. Si es tuyo, no tenés que pagar para cobrarlo.',
    patrones: [
      patron(`(?:para|asi) (?:poder )?(?:cobrar|recibir (?:el|tu|su|los|la) (?:premio|dinero|plata|bono|prestamo|credito|pago|ganancia)|retirar (?:el|tu|su|tus|sus|los|las) (?:dinero|ganancias?|saldo|fondos|premio|comisiones)|liberar (?:el|tu|su|los|tus) (?:dinero|premio|prestamo|credito|fondos|pago|ganancias?)|acreditar(?:te|le)? (?:el|tu|su) (?:premio|prestamo|credito|bono)|desbloquear (?:el|tu|su|tus) (?:saldo|ganancias?|dinero|retiro))${hueco(80)}(?:pag|abon|deposit|transfer|cargo|costo|tasa|arancel|gasto|seguro|${MONTO})\\w*`),
      patron(`(?:pag|abon|deposit|transferi)\\w*${hueco(70)}(?:para|y|asi) (?:te |le |poder )?(?:cobrar|liberar|liberamos|acreditamos|acreditar|desbloquear|desbloqueamos|retirar|enviamos|entregamos|recibir) (?:el |la |tu |su |tus |sus |los |las )?(?:premio|dinero|plata|prestamo|credito|fondos|ganancias?|saldo|bono|retiro|comisiones)`),
      patron(`(?:gastos?|cargo|costo|seguro) (?:administrativos?|de (?:gestion|otorgamiento|liberacion|alta|tramite|activacion))${hueco(80)}(?:prestamo|credito|premio|desembols|acredit)\\w*`),
      patron(`(?:prestamo|credito|premio)${hueco(80)}(?:abon|deposit|pag|transferi)\\w*${hueco(30)}(?:gastos?|seguro|cargo|costo|primera cuota|sellado)`),
      patron(`(?:deposit|pon|invert|transferi|coloc)\\w*${hueco(15)}(?:${MONTO}|${CIFRA_GRANDE})${hueco(25)}(?:recib|cobr|retir|te llev|te devolv|gan)\\w*${hueco(15)}(?:${MONTO}|${CIFRA_GRANDE})`),
    ],
  },
  {
    id: 'msj_numero_nuevo',
    grupo: 'msj_identidad',
    historia: 'familiar',
    peso: 22,
    texto: 'Dice que cambió de número o que perdió el teléfono. Es el comienzo típico del cuento del familiar: llamá al número de siempre.',
    sin: NO_ERA_YO,
    salvo: /es mi (?:numero|celu|celular|whats ?app|telefono|contacto),? (?:por|para) (?:cualquier|lo que|consultas|si |que (?:me|nos) (?:escrib|llam|consult|hable))/,
    patrones: [
      patron(
        '(?:cambie|cambiamos|estoy cambiando|tuve que cambiar|cambio) (?:de |mi |el |la )?(?:numero|celu|celular|telefono|linea|chip|whats ?app)',
        '(?:este|ese|aca) es mi (?:nuevo |otro )?(?:numero|celu|celular|whats ?app|telefono|contacto)(?: (?:nuevo|provisorio|temporal))?',
        '(?:este es|es) (?:mi|el) (?:nuevo|numero nuevo)',
        '(?:mi )?(?:nuevo numero|numero (?:nuevo|provisorio)|nuevo celu(?:lar)?|nuevo whats ?app)',
        'agenda(?:me|lo|te|r)?(?: (?:este|mi|el|en este))?(?: (?:nuevo|otro))? (?:numero|contacto|celu|celular)',
      ),
      patron('(?:te )?(?:escribo|hablo|mando|llamo) (?:desde|del|de) (?:otro|el|un|este) (?:numero|celu|celular|telefono|whats ?app)(?: (?:de un amigo|de una amiga|prestado|nuevo|provisorio|temporal))?'),
    ],
  },
  {
    id: 'msj_escribir_a_otro',
    grupo: 'msj_identidad',
    historia: 'familiar',
    peso: 22,
    texto: 'Dice que se quedó sin teléfono y que le escribas a otro número. Es el comienzo típico del cuento del familiar: llamá al número de siempre.',
    sin: NO_ERA_YO,
    patrones: [patron(`${SIN_TELEFONO}[^\\n~]{0,130}?${ESCRIBIME_ACA}`), patron(`${ESCRIBIME_ACA}[^\\n~]{0,130}?${SIN_TELEFONO}`)],
    si: (activas) => !activas.has('msj_numero_nuevo'),
  },
  {
    id: 'msj_sin_celular',
    grupo: 'msj_identidad',
    historia: 'familiar',
    peso: 10,
    texto: 'Cuenta que perdió el teléfono o que se le rompió. Si después te pide algo, llamá antes al número de siempre.',
    sin: NO_ERA_YO,
    patrones: [patron(SIN_TELEFONO)],
    si: (activas) => !activas.has('msj_numero_nuevo') && !activas.has('msj_escribir_a_otro'),
  },
  {
    id: 'msj_adivina',
    grupo: 'msj_identidad',
    historia: 'familiar',
    peso: 14,
    texto: 'No dice quién es y espera que lo adivines vos. Así consiguen que les des un nombre.',
    patrones: [patron('adivina quien (?:soy|te (?:habla|escribe))', '(?:a que )?no sabes quien (?:soy|te (?:habla|escribe))', '(?:no )?(?:me|te) (?:reconoces|reconociste|acordas de mi)', 'soy yo,? no me reconoces')],
  },
  {
    id: 'msj_conocido',
    grupo: 'msj_identidad',
    historia: 'familiar',
    peso: 10,
    texto: 'Se presenta como alguien de tu familia o un conocido. Hacele una pregunta que solo esa persona pueda contestar.',
    patrones: [patron('soy (?:yo,? )?tu (?:prim[oa]|sobrin[oa]|ti[oa]|hij[oa]|niet[oa]|herman[oa]|cunad[oa]|padrin[oa]|ahijad[oa]|amig[oa]|vecin[oa])', '(?:abu|abuela|abuelo|ma|mama|pa|papa|tia|tio),? soy (?:yo|[a-z]+)(?=[,. ]|$)', 'soy yo,? (?:ma|mama|pa|papa|abu|abuela|tia|tio|tu [a-z]+)')],
  },
  {
    id: 'msj_pide_ayuda',
    grupo: 'msj_ayuda',
    peso: 6,
    texto: 'Te pide un favor o ayuda sin decir para qué. Antes de seguir, comprobá quién es.',
    patrones: [patron(AYUDAME)],
  },
  {
    id: 'msj_valijas',
    grupo: 'msj_historia',
    historia: 'valijas',
    peso: 26,
    texto: 'Cuenta que tiene valijas, regalos o plata retenidos en la aduana. Es un cuento muy usado: después piden que pagues para liberarlos.',
    patrones: [
      patron(`(?:valijas?|equipaje|maletas?|regalos?|joyas|encomienda)[^\\n~]{0,90}?(?:aduana|aeropuerto|ezeiza|migraciones|retenid[oa]s?)`),
      patron(`(?:aduana|aeropuerto|ezeiza|migraciones)[^\\n~]{0,90}?(?:valijas?|equipaje|maletas?|regalos?|joyas|dolares|efectivo)`),
      patron(`(?:caja|valija|maleta|baul|paquete|encomienda|bolso)${hueco(10)}(?:con|de|llen[oa] de) (?:mis |sus |los |unos )?(?:ahorros|oro|dolares|efectivo|joyas|fondos)`, '(?:flete|mensajer[oa]|courier|agente|envio|cargamento) diplomatic[oa]'),
      patron(`(?:soy|trabajo|estoy|sirvo|me encuentro|destinad[oa])${hueco(60)}(?:naciones unidas|onu|ejercito|marina|fuerza aerea|medic[oa] militar|soldad[oa]|cirujan[oa]|general)${hueco(50)}(?:en|desde) (?:mision en )?(?:siria|afganistan|yemen|irak|iraq|ucrania|somalia|sudan|libia|gaza)`),
    ],
    sin: /(?<![a-z])(?:me|nos) (?:venis|vienen|pasas|pasan|podes venir|podes pasar|buscas|buscan)(?: a buscar)?(?![a-z])|(?:perdi|perdimos|perdieron|extravi\w*|despach\w*) (?:el |la |las |una? |mi |nuestra? )?(?:valijas?|equipaje|maletas?)/,
  },
  {
    id: 'msj_venta_falsa',
    grupo: 'msj_historia',
    historia: 'venta',
    peso: 34,
    texto: 'Dice que ya pagó, pero que la plata se libera cuando mandes el producto. Fijate en tu app: si no está acreditada, no entregues nada.',
    patrones: [
      patron(`(?:dinero|pago|plata|transferencia|acreditacion)[^\\n~]{0,60}?(?:retenid[oa]|en espera|pendiente|bloquead[oa]|se (?:libera|acredita)|te lo (?:liberan|acreditan))[^\\n~]{0,60}?(?:hasta que|cuando|al|despues de que|una vez que) (?:lo |me )?(?:envi|mand|despach|entreg|carg)\\w*`),
      patron(`(?:despacha|envia|manda|entrega)(?:lo|la|me|melo|mela)?[^\\n~]{0,60}?(?:asi|y|para que) (?:te )?(?:lo |la )?(?:liberan|libera|liberen|acreditan|acredita|acrediten)`),
      patron(`(?:paga|pagame|pagas|abona)(?:lo)? vos (?:el |la )?(?:envio|flete|cadete|comisionista|traslado)`),
      patron(`(?:deposito|transferencia|pago|plata|dinero|acreditacion) (?:\\w+ ){0,3}?(?:tarda|demora|puede (?:tardar|demorar)|tardan|se demora)(?: \\w+){0,3}? (?:en |un |hasta )?(?:impact|acredit|aparec|reflej|verse|24|48|72|rato|horas)\\w*`),
    ],
  },
  {
    id: 'msj_paga_antes',
    pide: 'plata',
    grupo: 'msj_plata',
    peso: 20,
    texto: 'Te lo manda recién cuando le pagues. Si no conocés a quien vende, pagá al recibirlo o por una app que te devuelva la plata.',
    patrones: [
      patron(`te (?:lo|la|los|las) (?:mando|envio|despacho|mandamos|enviamos|despachamos)${hueco(35)}(?:apenas|cuando|ni bien|una vez que|en cuanto) (?:me |se )?(?:acredit|transfier|transfer|deposit|pagu|impact|entre)\\w*`),
      patron(`(?:apenas|cuando|ni bien|una vez que|en cuanto) (?:me |se )?(?:acredit|transfier|deposit|pagu|impact)\\w*${hueco(30)}te (?:lo|la|los|las) (?:mando|envio|despacho|mandamos|enviamos|despachamos)`),
    ],
    si: (activas) => !activas.has('msj_sena') && !activas.has('msj_pide_plata'),
  },
  {
    id: 'msj_herencia',
    grupo: 'msj_historia',
    historia: 'herencia',
    peso: 34,
    texto: 'Te ofrece una herencia, una donación o un fondo de alguien que no conocés. Es de las estafas más viejas: después piden gastos para liberarlo.',
    patrones: [
      patron(`(?:herencia|heredero|heredera|testamento|donacion|donar|fondo|legado|beneficiari[oa])[^\\n~]{0,110}?(?:${MONTO}|millones|usd|dolares|euros)`),
      patron(`(?:${MONTO}|millones)[^\\n~]{0,80}?(?:herencias?|herederos?|herederas?|testamento|donacion|legado|beneficiari[oa])`),
      patron(`(?:cliente|persona|familiar|empresario|viuda)${hueco(30)}(?:fallecid|difunt|muri)\\w*[^\\n~]{0,120}?(?:${MONTO}|millones|fondos|cuenta bancaria)`),
    ],
    salvo: /caritas|hospital|fundacion|teleton|unicef|comedor|banco de alimentos|gracias por (?:donar|tu donacion)/,
  },
  {
    id: 'msj_emergencia',
    grupo: 'msj_emergencia',
    historia: 'emergencia',
    peso: 8,
    texto: 'Cuenta una emergencia (un accidente, una internación, un robo). Antes de mandar plata, llamá a esa persona o a alguien que esté con ella.',
    patrones: [
      patron(`(?:tenemos|tengo) (?:\\w+ )?(?:demorad|detenid|internad|pres|retenid)[oa] a (?:tu|su|un) ${FAMILIA}`, `(?:tu|su) ${FAMILIA} (?:esta|quedo|fue) (?:demorad|detenid|internad|pres|accidentad)[oa]`, `(?:tu|su) ${FAMILIA} (?:tuvo|sufrio|provoco|causo) (?:un )?(?:accidente|choque)`, `(?:tu|su) ${FAMILIA} (?:necesita|precisa|requiere) (?:una? |de una? )?(?:protesis|cirugia|operacion|medicament|medicacion|tratamiento|transfusion|traslado|insumos)\\w*`),
      patron('(?:estoy|esta|estamos) (?:en|internad[oa] en|camino a) (?:el |la |una |un )?(?:hospital|clinica|guardia|comisaria|sanatorio|terapia)', '(?:tuve|tuvo|tuvimos|sufrio|sufri) (?:un )?(?:accidente|choque)', 'choque (?:con )?(?:el|un) (?:auto|coche|camion)', 'esta internad[oa]', '(?:es |un caso )?de vida o muerte', '(?:quede|quedamos|estoy|estamos) varad[oa]s?', '(?:esta|estoy|quede|quedo) (?:detenid[oa]|pres[oa])', '(?:estoy|me quede) sin (?:plata|dinero|un peso)', 'me asaltaron', 'me robaron (?:todo|la billetera|la mochila|la cartera)'),
    ],
  },
  {
    id: 'msj_dice_ser',
    grupo: 'msj_identidad',
    historia: 'entidad',
    peso: 12,
    texto: 'Dice que es de un banco, un organismo o una empresa. Cualquiera puede escribir eso: comunicate vos por el canal oficial.',
    patrones: [
      patron(`(?:soy|somos|habla|hablo|hablamos|le (?:habla|hablo|escribe|escribo|hablamos|escribimos|saluda)|te (?:habla|hablo|escribe|escribo|hablamos|escribimos|saluda|contacto|contactamos)|me comunico|nos comunicamos|mi nombre es|en nombre|de parte|llamo)${hueco(70)}(?:del?|la|el)(?: la| el)? (?:${ENTIDAD}|${SECTOR})`),
      patron('(?:soy|le habla|te habla|mi nombre es)(?: \\w+){0,4},? (?:(?:el|la|su|tu|un|una) )?(?:asesora?|gestora?|ejecutiv[oa] de cuentas|oficial de cuentas|operadora?|representante|agente|perito|inspectora?|escriban[oa]|abogad[oa])(?: (?:de|del))?'),
      patron(SECTOR),
      patron('(?:un|una|nuestr[oa]) (?:operador|asesor|representante|agente|ejecutiv|gestor)\\w* (?:lo|la|te|se|le) (?:va a |esta por )?(?:llam|contact|comunic|gui|ayud|asist|acompan)\\w*'),
    ],
  },
  {
    id: 'msj_jefe',
    grupo: 'msj_identidad',
    historia: 'jefe',
    peso: 16,
    texto: 'Dice ser un jefe o directivo. Confirmalo en persona o por el teléfono de siempre antes de hacer nada.',
    patrones: [
      patron('(?:soy|te (?:habla|escribe)|le (?:habla|escribe))(?: \\w+){0,2},? (?:el|la|tu|su) (?:director(?:a)?|gerente|jefe|jefa|duen[oa]|presidente|ceo|rector(?:a)?|titular|contador(?:a)?|encargad[oa] general)(?! de recursos)'),
      patron('(?:el|la) (?:director(?:a)?|gerente|jefe|jefa|duen[oa]|presidente|ceo) (?:me|nos) (?:pidio|pide|dijo|autorizo|encargo|solicito)'),
    ],
  },
  {
    id: 'msj_dolares',
    grupo: 'msj_historia',
    historia: 'dolares',
    peso: 32,
    texto: 'Te ofrece dólares. Es lo que mandan desde los WhatsApp robados: llamá a esa persona, porque puede no ser ella.',
    patrones: [
      patron(`(?:vend(?:o|e|iendo|emos|er)|tengo|cambi(?:o|ar)|queres comprar|te interesa(?:n)?(?: comprar)?|(?:pueda|quiera|quiere|necesite) (?:comprar|cambiar)|compras|liquid(?:o|ar))${hueco(35)}(?:dolares|usd|dolar|verdes|dolarucos)(?: (?:cara (?:grande|chica)|billete))?`),
      patron(`(?:dolares|usd|dolar)${hueco(25)}(?:cara (?:grande|chica)|a buen precio|mas barato|a \\$? ?\\d)`),
      patron('(?:dolares|usd|dolar)[^\\n~]{0,30}?tengo \\d[\\d,.]* (?:para (?:vender|cambiar)|disponibles)[^\\n~]{0,30}?(?:buen precio|barat[oa]s?|mejor precio|por debajo)'),
    ],
    salvo: /casa de cambio|cotizacion|dolar (?:blue|oficial|mep)|noticia|a cuanto (?:esta|estan|cotiza)|donde (?:cambio|los cambio|puedo cambiar|conviene)|(?:el|al) dolar (?:esta|estaba|llego|cerro|abrio|subio|bajo|sube|baja|va|se)(?![a-z])/,
  },
  {
    id: 'msj_trabajo_facil',
    grupo: 'msj_historia',
    historia: 'trabajo',
    fuerte: true,
    peso: 56,
    texto: 'Te ofrece plata por tareas muy fáciles, como dar "me gusta". Al principio pagan algo chico y después te piden que pongas plata vos.',
    patrones: [
      patron(`(?:gan|cobr|pag|recib|comision|ingreso|sueldo)\\w*${hueco(80)}(?:(?:dar|dando|da|dale|darle|dejar) (?:un )?(?:me gusta|likes?|corazon)|likes?|(?:completar|completando|hacer|haciendo|realizar|realizando) (?:unas |algunas |pequenas )?tareas|(?:ver|mirar|mirando|viendo) videos|(?:dejar|escribir|hacer|dejando|haciendo) resenas|seguir (?:cuentas|canales|paginas)|calificar (?:hoteles|productos|restaurantes))`),
      patron(`(?:(?:dar|dando|dale|darle) (?:un )?(?:me gusta|likes?)|(?:completa|completar|hace|hacer|realiza|realizar) (?:unas |algunas )?tareas (?:simples|sencillas|faciles|online)|(?:ver|mirar) videos|seguir (?:cuentas|canales)|(?:dejar|hacer) resenas)${hueco(90)}(?:gan|cobr|pag|recib|${MONTO})\\w*`),
    ],
  },
  {
    id: 'msj_reenviar_paquetes',
    grupo: 'msj_historia',
    historia: 'trabajo',
    fuerte: true,
    peso: 46,
    texto: 'Te ofrece plata por recibir paquetes en tu casa y mandarlos a otro lado. Suelen ser cosas compradas con tarjetas robadas, y quien figura sos vos.',
    patrones: [
      patron(`(?:recib|retir)\\w*${hueco(25)}(?:paquetes?|encomiendas?|cajas)${hueco(45)}(?:reenvi|redespach|despach|volver a (?:enviar|mandar))\\w*`),
    ],
    con: /(?<![a-z])(?:pago|pagamos|ganas|gana|cobras|sueldo|comision|por (?:dia|semana|mes|paquete))(?![a-z])/,
  },
  {
    id: 'msj_trabajo',
    grupo: 'msj_historia',
    historia: 'trabajo',
    peso: 28,
    texto: 'Ofrece un trabajo con plata rápida y sin experiencia. Desconfiá si te contactan de la nada o te piden plata o datos para empezar.',
    patrones: [
      patron(`(?:trabajo|empleo|vacantes?|puestos?|oferta laboral|oportunidad laboral|ingresos? extra|medio tiempo|part ?time|tiempo parcial|home ?office|desde (?:tu |su |la )?casa|desde (?:el|tu|su) (?:celular|celu|telefono))[^\\n~]{0,130}?(?:(?:${MONTO}|usd|dolares|pesos)${hueco(20)}(?:por|al|a la|la|cada) (?:dia|hora|semana)|diari[oa]s?|sin experiencia|no hace falta experiencia|sin requisitos)`),
      patron(`(?:gana|ganar|ganas|gane|ganando|genera|generar|generas|cobra|cobras)${hueco(35)}(?:${MONTO}|dinero|plata|ingresos|dolares)${hueco(45)}(?:por (?:dia|hora|semana|tarea)|al dia|diari[oa]s?|desde (?:tu |su |la )?casa|desde (?:el|tu|su) (?:celu|celular|telefono)|semanal(?:es)?|sin (?:hacer nada|esfuerzo|salir de casa))`),
      patron('(?:gerente|asistente|asesora?|equipo|responsable|encargada?) de (?:reclutamiento|contratacion|seleccion)', 'reclutadora?', 'codigo de emplead[oa]'),
    ],
    si: (activas) => !activas.has('msj_trabajo_facil'),
    salvo: /entrevista (?:presencial|en nuestras oficinas|el (?:lunes|martes|miercoles|jueves|viernes))|computrabajo|zonajobs|bumeran|curriculum|tu cv|su cv/,
  },
  {
    id: 'msj_inversion_segura',
    pide: 'plata',
    grupo: 'msj_historia',
    historia: 'inversion',
    fuerte: true,
    peso: 56,
    texto: 'Promete ganancias seguras o muy altas. Ninguna inversión real garantiza eso: después no te dejan sacar la plata.',
    patrones: [
      patron(`(?:duplic|triplic|multiplic)\\w*${hueco(25)}(?:tu|su|el|la|tus) (?:dinero|plata|inversion|capital|ahorros|saldo)`),
      patron(`(?:invert|inversion|trading|cripto|bitcoin|btc|usdt|forex|bot|capital|rendimiento|ganan(?:cia)?)\\w*${hueco(110)}(?:gananc\\w+ (?:garantizad|asegurad|segur|diari)\\w*|garanti[zc]ad\\w+|duplic\\w+|triplic\\w+|\\d+ ?% (?:diari[oa]|semanal|por dia|por semana)|rendimientos? (?:diari|semanal|garanti)\\w*)`),
      patron(`gananc\\w+ (?:garantizad|asegurad|segur)\\w*`),
    ],
  },
  {
    id: 'msj_inversion',
    grupo: 'msj_historia',
    historia: 'inversion',
    peso: 26,
    texto: 'Te invita a invertir. Fijate si la empresa figura en la CNV y no pongas plata porque te lo ofrecieron en un chat.',
    patrones: [
      patron(`(?:invert|inversion|trading|cripto|bitcoin|btc|usdt|forex|token)\\w*${hueco(110)}(?:sin riesgos?|\\d+ ?% (?:mensual|al mes|anual)|retorno|minimo|desde ${MONTO}|preventa|ultima (?:chance|oportunidad)|te enseno|curso|senales|alumnos|en (?:24|48|72) ?(?:h|hs|horas))`),
      patron(`(?:ultima (?:chance|oportunidad)|preventa|capital minimo|te enseno|senales de)${hueco(80)}(?:invert|inversion|trading|cripto|bitcoin|btc|usdt|forex|token)\\w*`),
    ],
    si: (activas) => !activas.has('msj_inversion_segura'),
  },
  {
    id: 'msj_ganancia_ajena',
    grupo: 'msj_historia',
    historia: 'inversion',
    peso: 28,
    texto: 'Muestra cuánto ganó otra persona para tentarte. Así empiezan las falsas inversiones: los primeros pagos son el anzuelo.',
    patrones: [
      patron(`(?:gane|gano|hice|saque|retire|llevo ganad[oa]s?|estoy ganando|cobre) (?:mas de |como |unos )?(?:${MONTO}|${CIFRA_GRANDE})${hueco(40)}(?:en (?:una?|dos|tres|pocas?|pocos|\\d+) (?:semanas?|dias?|horas?|mes(?:es)?|minutos)|por (?:dia|semana)|con (?:esta|una|la|este) (?:app|aplicacion|plataforma|pagina|metodo|sistema|bot))`),
      patron(`(?:meti|puse|inverti|deposite|coloque|arranque con|empece con) (?:\\w+ ){0,2}?(?:${MONTO}|${CIFRA_GRANDE})${hueco(50)}(?:gane|saque|retire|cobre|recib|me (?:devolvi|pagar|dieron)|se (?:hicieron|convirtieron)|tengo)\\w*(?: \\w+){0,3}? (?:${MONTO}|${CIFRA_GRANDE}|\\d+)`),
      patron(`(?:link|enlace|codigo) de (?:referid[oa]s?|invitacion)${hueco(80)}(?:gan|invert|empez|cobr|deposit)\\w*`),
    ],
    si: (activas) => !activas.has('msj_inversion_segura') && !activas.has('msj_inversion'),
  },
  {
    id: 'msj_premio',
    grupo: 'msj_historia',
    historia: 'premio',
    peso: 24,
    texto: 'Te dice que ganaste un premio o que regalan algo. Si no participaste en nada, no ganaste nada.',
    patrones: [
      patron(`(?:ganaste|has ganado|ha ganado|gano|sos (?:el |la |uno de los )?ganadora?|sos uno de los (?:\\w+ ){0,2}(?:elegid|seleccionad|ganador|afortunad)\\w*|(?:tu|su) \\w+(?: \\w+){0,3} (?:salio|resulto|fue) (?:sortead|adjudicad|favorecid|premiad)[oa]|(?:salio|resulto) (?:sortead|adjudicad|favorecid|premiad)[oa] (?:tu|su)|resultaste ganadora?|(?:fuiste|fue|ha sido|has sido) (?:el |la )?(?:ganadora?|seleccionad[oa]|elegid[oa]|sortead[oa]|beneficiad[oa]|premiad[oa])|saliste (?:sortead[oa]|favorecid[oa]|ganadora?))${hueco(70)}(?:premio|sorteo|regalo|iphone|auto|moto|viaje|voucher|cupon|gift ?card|${MONTO}|celular|televisor|smart|bono|beneficio|orden de compra|entradas?|0 ?km|adjudicacion|(?:probar|testear) productos)`),
      patron(`(?:premio|sorteo|regalo|gift ?card|voucher|orden de compra)${hueco(50)}(?:ganaste|ganador|reclam|a tu nombre|a su nombre|te espera|sin retirar|pendiente)\\w*`),
      patron(`(?:regala|regalan|esta regalando|estan regalando|esta dando|entrega gratis|esta entregando|festeja|celebra)${hueco(60)}(?:${MONTO}|gratis|premios?|regalos?|vouchers?|cupones|bonos?|entradas|camisetas|zapatillas|kits?|\\d+ \\w+)`),
      patron(`reclam(?:a|ar|e|alo|ala|en)(?: (?:tu|el|su|la|aca|aqui|ahora|ya))?${hueco(20)}(?:premio|regalo|bono|beneficio|aca|aqui)`),
      /(?<![a-z0-9])reclam(?:a|ar|e|alo|ala|en)[^.!?;~\n]{0,20}?~/g,
    ],
    salvo: /ganaste la apuesta|te toco el|amigo invisible/,
    sin: /(?:mira|miren|ojo con|cuidado con|cuidense de) (?:esta|la|el|este) (?:estafa|cuento|engano|mensaje trucho)|te dicen que (?:ganaste|saliste)/,
  },
  {
    id: 'msj_bono',
    grupo: 'msj_historia',
    historia: 'bono',
    peso: 18,
    texto: 'Habla de un bono, un subsidio o un reintegro a tu favor. Los reales se ven entrando vos al sitio oficial, no por un mensaje.',
    patrones: [
      patron(`(?:bono|subsidio|beneficio|ayuda economica|ife|asignacion|refuerzo|reintegro|devolucion|reembolso|indemnizacion|jubilacion|pension|tarjeta alimentar|potenciar)${hueco(70)}(?:disponibles?|pendientes?|aprobad[oa]|otorgad[oa]|acredit\\w+|cobr\\w+|reclam\\w+|inscri\\w+|solicit\\w+|anotat\\w+|a (?:tu|su) favor|sin cobrar|(?:te|le) corresponde|(?:de |por )?(?:${MONTO}))`),
      patron(`(?:te corresponde|le corresponde|tenes|tiene|tienes|calificas|califica|accede a|accedes a|solicita|inscribite|anotate|anotarse|cobra|cobras)${hueco(40)}(?:bono|subsidio|reintegro|devolucion|reembolso|refuerzo|indemnizacion|ayuda economica)`),
      patron(`(?:esta|estan|estamos|vamos a|van a) (?:devolviendo|devolver|reintegrando|reintegrar|pagando|repartiendo|entregando) (?:la |el |un |una )?(?:${PLATA}|bonos?|subsidios?|beneficios?|ayudas?)`),
      patron(`(?:cuil|cuit|dni|usted|vos|su grupo familiar) (?:resulto|fue|ha sido|quedo|sali[oó]) (?:beneficiari[oa]|seleccionad[oa]|aprobad[oa]|incluid[oa])`, '(?:beneficiari[oa]|titular) del (?:plan|programa|beneficio|bono|subsidio)'),
    ],
  },
  {
    id: 'msj_prestamo',
    grupo: 'msj_historia',
    historia: 'prestamo',
    peso: 20,
    texto: 'Ofrece un préstamo sin requisitos. Suelen pedir primero un "gasto" o tus datos, y la plata nunca llega.',
    patrones: [
      patron(`(?:prestamo|credito)${hueco(25)}(?:otorgad|autorizad|asignad|concedid|adjudicad|listo para|a (?:tu|su) nombre|disponible)\\w*`),
      patron(`(?:prestamos?|creditos?)${hueco(80)}(?:sin (?:veraz|requisitos|garante|recibo|papeles|tramites)|con (?:solo )?(?:tu |el )?dni|al instante|inmediat\\w+|en (?:el dia|minutos|24|el acto)|aprobad[oa]|pre ?aprobad[oa]|hasta (?:${MONTO}))`),
    ],
  },
  {
    id: 'msj_paquete',
    grupo: 'msj_historia',
    historia: 'paquete',
    peso: 16,
    texto: 'Habla de un paquete retenido o una entrega con problemas. Seguilo desde la app o el sitio donde compraste.',
    patrones: [
      patron(`(?:paquete|envio|encomienda|pedido|entrega|correspondencia|bulto)${hueco(90)}(?:retenid[oa]|no (?:se )?(?:ha )?(?:pudo|pudimos|podido|fue posible)|fallid[oa]|aduana|(?:direccion|domicilio) (?:de (?:envio|entrega) )?(?:incomplet|incorrect|erron|equivocad)\\w*|reprogram\\w+|devuelt[oa]|sin entregar|en espera|detenid[oa]|suspendid[oa]|se detuvo|no puede (?:ser )?entreg\\w+)`),
      patron(`(?:no (?:se )?(?:pudo|pudimos|pudieron)|no fue posible|intentamos)${hueco(30)}(?:entregar|dejar|completar)${hueco(20)}(?:paquete|envio|encomienda|pedido|entrega|correspondencia)`),
      patron(`(?:reprograma|reprogramar|reprograme|reagenda|reagendar)${hueco(20)}(?:entrega|visita|envio)`),
    ],
  },
  {
    id: 'msj_voto',
    grupo: 'msj_historia',
    historia: 'voto',
    peso: 24,
    texto: 'Te pide un voto para un concurso. Es una excusa muy usada para robar cuentas de WhatsApp: no pongas tu número ni un código.',
    patrones: [
      patron(`(?:vot(?:a|ar|es|e|en|ando|ame|ala|alo)|tu voto|un voto|su voto)(?![a-z])${hueco(60)}(?:concurso|certamen|competencia|sobrin[oa]|hij[oa]|ahijad[oa]|niet[oa]|alumn[oa]|~|numero|enlace|link)`),
      patron(`(?:concurso|certamen|competencia)${hueco(60)}(?:vot(?:a|ar|es|e|en|ame|ala|alo|o))`),
    ],
    con: /~|numero|enlace|link|(?<![a-z])qr(?![a-z])|codigo|(?<![a-z])(?:entra|ingresa|toca)(?![a-z])/,
    salvo: /eleccion|presidente|intendente|diputad|senador|consorcio|asamblea|dni en mano|mesa de votacion/,
  },
  {
    id: 'msj_cambio_de_billetes',
    pide: 'plata',
    fuerte: true,
    grupo: 'msj_historia',
    historia: 'billetes',
    peso: 46,
    texto: 'Dice que hay que cambiar los billetes y que pasan por tu casa. Ningún banco manda gente a buscar plata: no abras y llamá a alguien de confianza.',
    patrones: [
      patron(`(?:billetes|dolares)${hueco(20)}(?:viejos|anteriores|cara chica)${hueco(40)}(?:nuev|cambi|canje|retir)\\w*`),
      patron(`(?:cambi|canje|reemplaz)\\w*${hueco(15)}billetes${hueco(30)}(?:viejos|nuevos|circulacion)`),
    ],
    con: /domicilio|(?:tu|su) casa|retiramos|(?:va|van|vamos) a pasar|pasara|pasaran|pasamos|pasa un/,
  },
  {
    id: 'msj_pasale_a_otro',
    pide: 'plata',
    grupo: 'msj_historia',
    historia: 'devolucion',
    peso: 36,
    texto: 'Te paga de más y te pide que le pases una parte a otro. El cheque o el comprobante después no tienen fondos y la plata que mandaste es tuya.',
    patrones: [
      patron(`(?:te|le|les) (?:mando|mandamos|deposito|depositamos|transfiero|transferimos|giro|envio|pago|hago)[^\\n~]{0,90}?(?:pas|mand|envi|transfer|transfier|entreg|gir|dan|das|dale|den)\\w*[^\\n~]{0,30}?(?:al?|a la|a un|a mi) (?:gestora?|chofer|transportista|fletero|flete|mudadora?|empresa de mudanzas?|agente|comisionista|representante|despachante)`),
      patron(`(?:para|al) (?:el |la )?(?:gestora?|chofer|transportista|fletero|flete|mudadora?|empresa de mudanzas?|agente|comisionista|representante|despachante)${hueco(30)}(?:se (?:lo|la|los|las) (?:mand|pas|envi|transfer|transfier|entreg|gir|das)\\w* vos)`),
    ],
  },
  {
    id: 'msj_cadena',
    grupo: 'msj_cadena',
    peso: 20,
    texto: 'Te pide que lo reenvíes a tus contactos. Así se reparten las cadenas falsas.',
    patrones: [
      patron(`(?:comparti|comparte|reenvia|manda|envia|pasa)(?:lo|la|r|rlo|selo|sela)?${hueco(50)}(?:\\d+ (?:contactos|amigos|grupos|personas|chats)|(?:todos )?tus contactos|(?:todos )?tus grupos|a todos (?:tus|los))`),
    ],
  },
  {
    id: 'msj_cambio_de_cuenta',
    pide: 'plata',
    grupo: 'msj_plata',
    historia: 'cuenta',
    peso: 34,
    texto: 'Avisa que cambió la cuenta donde pagás. Confirmalo por teléfono con tu contacto de siempre antes de transferir.',
    patrones: [
      patron(`cambi\\w* de (?:banco|cuenta)(?![a-z])[^\\n~]{0,120}?(?:transfer|pag|deposit|abon|mand|gir)\\w*`),
      patron(`cambi\\w* de (?:banco|cuenta)(?![a-z])[^\\n~]{0,120}?(?:a|en) (?:esta|otra|la siguiente) cuenta`),
      patron('(?:a|en) (?:esta|mi|otra) cuenta[^\\n~]{0,40}?(?:porque |que |ya que )(?:la|el) (?:otra |cuenta |cbu |alias )?(?:(?:de|del) (?:la )?\\w+ )?(?:no (?:anda|funciona|esta andando)|esta (?:bloquead|cerrad|inhabilitad|embargad|con problemas))\\w*'),
      patron(`(?:transfer|pag|deposit|abon|mand|gir)\\w*${hueco(50)}(?:a|en) (?:esta otra|otra|la nueva|esta nueva) (?:cuenta|cbu|cvu)`),
      patron(`(?:cambi|actuali[zc]|modific)\\w*${hueco(45)}(?:cuentas? bancarias?|datos (?:bancarios|de (?:la )?cuenta|de pago)|cbu|cvu|cuenta de cobro|cuenta para (?:los )?pagos?)[^\\n~]{0,120}?(?:transfer|pag|deposit|abon|factura|a partir|desde ahora|en adelante|proxim)\\w*`),
      patron(`(?:cuentas?|cbu|cvu)(?: bancarias?)? (?:habitual(?:es)?|anterior(?:es)?|de siempre|actual(?:es)?)${hueco(40)}(?:inhabilitad|cerrad|bloquead|suspendid|embargad|congelad|auditoria|auditad|en revision|con (?:problemas|inconvenientes)|no (?:esta|estan) (?:disponib|operativ|habilitad)|dej|fuera de (?:servicio|uso))\\w*`),
      patron(`(?:transfer|pag|deposit|abon|gir)\\w*${hueco(60)}(?:a|en|al) (?:la siguiente|esta otra|la nueva|otra) cuenta`),
      patron(`(?:nuev[oa]s?) (?:cuenta bancaria|datos bancarios|cbu|cvu|datos de (?:la )?cuenta)[^\\n~]{0,100}?(?:transfer|pag|deposit|abon|factura|a partir|desde ahora|en adelante|proxim)\\w*`),
      patron(`(?:transfer|pag|deposit|abon)\\w*${hueco(80)}(?:nueva cuenta|nuevo cbu|nuevo cvu|nuevo alias|(?:cuenta|cbu|cvu|alias) nuev[oa]|nuevos datos bancarios|otra cuenta porque)`),
    ],
    salvo: /tus datos bancarios|tu cbu|su cbu|sus datos bancarios/,
  },
  {
    id: 'msj_amenaza',
    grupo: 'msj_presion',
    peso: 18,
    texto: 'Te asusta con un bloqueo, una deuda o un problema en tu cuenta para que actúes sin pensar.',
    patrones: [
      patron(`(?:cuentas?|tarjetas?|usuario|acceso|linea|servicio|perfil|clave|whats ?app|beneficio|jubilacion|asignacion|home ?banking|billetera|suscripcion|pagina|token|suministro|fondos|casilla)${hueco(50)}(?:bloque\\w+|suspen\\w+|inhabilit\\w+|cancelad[oa]s?|cancelar\\w*|desactiv\\w+|deshabilit\\w+|restringid\\w+|limitad[oa]|eliminad[oa]|eliminar\\w*|cerrad[oa]|cerrar\\w*|dad[oa] de baja|dar de baja|dara de baja|cortad[oa]|corte|congelad[oa]|retenid[oa]s?|caducad[oa]|alcanzo el limite|reportad[oa]|vence|vencen|vencera|vencio|expira|expirara|caduca|caducara)`),
      patron(`(?:bloque(?:a|ar|aremos|amos|ada|ado|o)|suspend(?:er|eremos|emos|era|ida|ido)|suspension|inhabilit\\w+|desactivar\\w*|deshabilit\\w+|eliminar\\w*|cortar(?:a|an|emos)|corte|congelar\\w*|perder(?:a|as)?|perdida|cierre)${hueco(40)}(?:cuentas?|tarjeta|usuario|acceso|linea|servicio|perfil|whats ?app|beneficio|suministro|suscripcion|ahorros|dinero|mensajes)`),
      patron(`(?:cuentas?|servicio|factura|periodos?|cuotas?|boletas?|expensas|patente)${hueco(40)}(?:periodos? vencid|vencid|impag|adeud|en mora|sin pagar)\\w*`, `(?:frenar|parar|detener|evitar|suspender) (?:el|la) (?:remate|embargo|desalojo|juicio|ejecucion|corte|debito)`),
      patron('embarg(?:o|os|ar|ara|aran|ada|ado)', `(?:(?:foto ?)?multas?|deudas?|infraccion(?:es)?|saldo|factura|cuota)${hueco(30)}(?:impag[oa]s?|pendientes?|vencid[oa]s?|registrad[oa]s?|en mora|sin pagar)`, `(?:registra|registras|tiene|tenes|posee|figura|detectamos|registramos|resultando en)${hueco(20)}(?:una |un |la )?(?:multa|deuda|infraccion|mora|intimacion)`),
      patron('(?:causa|proceso|denuncia|demanda|citacion|orden) (?:penal|judicial|presentada|radicada|de (?:captura|detencion|allanamiento)|en su contra|en tu contra)', '(?:tiene|tenes|existe|registra|pesa) (?:una |varias )?(?:denuncias?|causas?|demandas?|citacion)', '(?:avanzar|seguir|continuar) con la (?:causa|denuncia|demanda)', 'acciones (?:legales|judiciales)', '(?:medidas|instancias?) (?:legales|judiciales)', 'intimacion', 'notificacion judicial'),
      patron(`(?:movimientos?|operaciones?|operacion|compras?|transaccion(?:es)?|transferencias?|accesos?|inicios? de sesion|actividad|consumos?|ingresos?|cargos?|debitos?|dispositivo)${hueco(35)}(?:sospechos[oa]s?|inusual(?:es)?|no (?:reconocid|autorizad|habitual|reconoc)\\w*|extran[oa]s?|irregular(?:es)?|desconocid[oa]s?|fraudulent[oa]s?)`),
      patron('(?:si )?(?:no|usted no|vos no) (?:lo |la |los |las )?(?:reconoce|reconoces|reconocio|realizo|realizaste|hizo|hiciste|fuiste|fue usted|autorizo|autorizaste|lo solicitaste|lo solicito)', '(?:intento|intentaron|intentos)(?: de)? (?:acceso|ingresar|ingreso|acceder|entrar|inicio)', `detect(?:amos|ado|aron|e)${hueco(40)}(?:problema|inconsistencia|irregularidad|actividad|intento|acceso|anomalia|error|virus)`, `(?:equipo|dispositivo|computadora|celular|telefono)${hueco(20)}(?:infectad[oa]|con virus|(?:tiene|hay) (?:\\w+ )?virus|en riesgo)`),
      patron('(?:para|o|y) no (?:perder|quedar(?:te|se)? sin|ser (?:dado|dada|informad[oa]))', 'evita(?:r)? (?:el |la |un |una |su |tu |ser )?(?:bloqueo|suspension|corte|baja|embargo|multa|recargo|cierre|cancelacion|cargo|informad[oa])s?'),
    ],
  },
  {
    id: 'msj_apuro',
    grupo: 'msj_presion',
    peso: 12,
    texto: 'Te apura para que no lo pienses ni lo consultes con nadie.',
    patrones: [
      patron('urgente(?:mente)?', 'urgencia', 'ya mismo', 'ahora mismo', 'cuanto antes', 'lo antes posible', 'lo mas rapido (?:posible|que puedas)', 'de inmediato', 'inmediatamente', 'es para ya', '(?:la|lo|los|las) necesito (?:ya|ahora|hoy)', 'apura(?:te|do|da)', 'no hay tiempo', 'antes de que sea tarde', 'no (?:demores|demore|tardes|tarde|esperes|espere)(?: mas)?'),
      patron('(?:en|dentro de) (?:las |los )?(?:proximas |proximos |siguientes )?(?:\\d{1,2}|una|dos|pocas|pocos|menos de \\w+) ?(?:h|hs|horas?|min|minutos)', '(?:tenes|tiene|tienes|quedan|queda|te quedan) (?:solo |hasta )?(?:\\d{1,2}|unas|pocas) ?(?:h|hs|horas?|min|minutos)', 'antes del (?:mediodia|cierre|fin del dia)', 'antes de que (?:caduque|venza|expire|se (?:agote|pierda|acabe|termine|bloquee|suspenda))', '(?:me la|me lo|te la|te lo) (?:piden|sacan) (?:varios|otros|muchos)', '(?:hay|tengo) (?:varios|muchos|otros) interesados', '(?:hay|tengo|tenemos) (?:mucha|bastante|otra) gente (?:interesada|esperando|preguntando)', 'hay (?:otr[oa]s?|mas) (?:\\w+ ){1,2}?(?:que (?:la|lo|las|los) (?:quiere|quieren)|interesad[oa]s?)', '(?:me|nos) (?:escriben|hablan|preguntan|llaman|estan (?:escribiendo|hablando|preguntando|llamando)) (?:un monton|muchos|varios|mucha gente)', '(?:me|nos) urge', 'o se (?:cancela|pierde|suspende|bloquea|anula|corta|da de baja)', '(?:que )?(?:me |nos )?(?:la|lo|las|los)? ?(?:pagues|abones|transfieras|deposites|mandes|envies) (?:ya|ahora|hoy)', '(?:antes de|hasta) (?:las \\d{1,2}(?:[:,]\\d{2})?(?: ?hs?)?(?: de hoy)?|hoy|medianoche|que (?:venza|expire|cierre|se bloquee))', 'ultim[oa]s? (?:aviso|horas?|dias?|oportunidad|cupos?|notificacion|intimacion|recordatorio|dia para)', '(?:vence|vencen|expira|caduca|finaliza|cierra|vencera) (?:hoy|esta (?:noche|tarde)|en (?:\\d|unas|pocas|breve)|manana|a las \\d)', '(?:hoy mismo|solo (?:por )?hoy|hoy es el ultimo dia|ultimo dia)', '(?:regulari[zc]\\w+|pag\\w+|abon\\w+|confirm\\w+|verifi\\w+|actuali\\w+|respond\\w+|comuni(?:quese|cate)|llam(?:a|e|ame|anos|enos)) (?:hoy|ya|ahora|urgente)', 'antes del (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)'),
    ],
  },
  {
    id: 'msj_llamar_a_este_numero',
    grupo: 'msj_llamada',
    peso: 26,
    texto: 'Te avisa de un cobro o un movimiento y te hace llamar a un número que viene en el mensaje. Llamá al que figura atrás de tu tarjeta o en la app.',
    patrones: [
      patron(`(?:si )?(?:no|usted no|vos no) (?:lo |la |los |las )?(?:reconoc|autoriz|realiz|hiciste|hizo|fuiste|fue)\\w*[^~]{0,70}?(?:llam|marc|marqu|comuni|contact)\\w*${hueco(30)}(?:al|a|con el|con)[^a-z0-9~]{0,3}${NUMERO_COMUN}`),
      patron(`(?:para|si (?:quer[eé]s|desea|necesit\\w+)) (?:cancelar|anular|bloquear|frenar|desconocer|detener|rechazar)[^~]{0,60}?(?:llam|marc|marqu|comuni|contact)\\w*${hueco(30)}(?:al|a|con el|con)[^a-z0-9~]{0,3}${NUMERO_COMUN}`),
    ],
    con: /(?:compra|cargo|consumo|debito|transferencia|operacion|pago|movimiento|ingreso|acceso|prestamo|credito|suscripcion)/,
  },
  {
    id: 'msj_responde_y_llaman',
    grupo: 'msj_llamada',
    peso: 20,
    texto: 'Te avisa de una compra y espera que contestes para llamarte. Si te llaman, no les des ningún dato: cortá y llamá vos al número que figura atrás de tu tarjeta.',
    patrones: [
      patron(`si (?:usted |vos |tu )?no (?:fue|fuiste|(?:lo |la )?(?:hizo|hiciste|realizo|realizaste|reconoce|reconoces|autorizo|autorizaste))(?: usted| vos| tu)?${hueco(40)}(?:respond|contest|escrib|mand|envi)\\w*${hueco(20)}(?:y|que) (?:lo|la|te|le) (?:llam|contact|comunic)\\w*`),
    ],
  },
  {
    id: 'msj_secreto',
    grupo: 'msj_secreto',
    peso: 20,
    texto: 'Te pide que no lo cuentes. Eso es para que nadie te avise que es un engaño.',
    patrones: [
      patron('no (?:se )?(?:le|lo|les|la)? ?(?:se lo )?(?:digas|cuentes|comentes|diga|cuente|comente|menciones|avises|avise)(?: (?:nada|esto|a nadie|a mama|a papa|a tu \\w+|a mi \\w+|a los \\w+|con nadie))+', 'no (?:llames|avises|llame|avise) a (?:la |nadie)(?:policia)?', '(?:que )?quede entre (?:nosotros|vos y yo)', '(?:sin (?:decirle|avisarle|contarle|decirselo) a (?:nadie|tu|mama|papa))', 'no (?:hables|hable) (?:de esto )?con nadie', 'mantene(?:lo|r|rlo)? (?:esto )?(?:en )?(?:secreto|reserva|absoluta reserva)', 'necesito (?:discrecion|tu discrecion|que seas discret[oa])', '(?:es|esto es) (?:algo )?(?:confidencial|un secreto|secreto)', 'con (?:total|absoluta|mucha) discrecion', '(?:operacion|asunto|tema|gestion|tramite) (?:reservad[oa]|confidencial|secret[oa]|delicad[oa])', '(?:todavia )?no se puede (?:hablar|comentar|contar|decir)', 'nadie (?:puede|tiene que|debe) (?:saber|enterarse)', 'que no se (?:entere|enteren)'),
    ],
    salvo: /este (?:mensaje|correo|e-?mail|documento)|informacion (?:contenida|confidencial|privilegiada)|destinatario|codigo|clave|contrasena/,
  },
  {
    id: 'msj_no_llames',
    grupo: 'msj_secreto',
    peso: 14,
    texto: 'Evita hablar por teléfono. Quien te quiere engañar no quiere que le escuches la voz.',
    patrones: [
      patron('no (?:me )?(?:puedo|podes|puede) (?:hablar|atender|recibir llamadas|contestar llamadas|llamar)(?: (?:ahora|por telefono|en este momento))?', 'no (?:me )?llames', 'no me (?:anda|funciona|andan|funcionan) (?:el (?:microfono|audio|parlante|altavoz)|las llamadas|la camara)', 'no (?:corte|cortes|cuelgue|cuelgues)(?: (?:la llamada|el telefono))?', 'no (?:llame|llames|se comunique|te comuniques|vaya|vayas) (?:al|con el|a su|a tu) (?:banco|sucursal)', 'solo (?:puedo )?(?:por )?(?:mensajes?|whats ?app|chat|escribir)', 'no (?:voy a tener|tengo|tendre) (?:senal|telefono|bateria)', '(?:estoy|voy) (?:por|a) (?:entrar|subir|abordar)(?:me)? (?:a|al) (?:un |el )?(?:vuelo|avion|quirofano)', '(?:se me )?rompio el (?:microfono|parlante|audio)', '(?:estoy|entro|entrando|voy a entrar|sigo) (?:en|a) (?:una |la )?(?:reunion|conferencia|audiencia)'),
    ],
  },
  {
    id: 'msj_te_busca_charla',
    grupo: 'msj_historia',
    historia: 'cita',
    peso: 20,
    texto: 'Alguien que no conocés te busca charla y te quiere llevar a otro chat. Así empiezan las estafas de citas y las extorsiones con fotos: no mandes fotos tuyas ni plata.',
    patrones: [patron('vi tu perfil', 'me (?:gusto|encanto) tu (?:perfil|foto)', '(?:te (?:mando|mande|paso|envio)|que te mande) (?:unas |mis )?fotos(?: mias| privadas| intimas| hot)?')],
    con: /^(?=[^]*(?<![a-z])(?:vi tu perfil|me (?:gusto|encanto) tu (?:perfil|foto)))(?=[^]*(?<![a-z])(?:escrib|habl|agreg|contact|mand)\w*[^.!?\n]{0,40}(?:telegram|whats ?app|(?:otro|este|mi) (?:otro |nuevo )?numero|privado))/,
    sin: /linkedin|curriculum|entrevista|busqueda laboral|puesto|vacante|currículum/,
  },
  {
    id: 'msj_ir_a_otro_canal',
    grupo: 'msj_canal',
    peso: 8,
    texto: 'Te lleva a seguir la charla en otro lado, con alguien que no conocés.',
    patrones: [
      patron(`(?:escribi|escriba|agrega|contacta|habla|comunicate|comuniquese|seguimos|continuemos|sumate|unite|pasate|anadi|agende|agenda|contacte|clic|click|toca|unirte|unirse)\\w*${hueco(50)}(?:telegram|(?:al|a) (?:nuestro |mi |este |su |la |el )?(?:otro |nuevo )?(?:whats ?app|numero|asesora?|recepcionista|tutora?|gerente))`),
    ],
  },
  {
    id: 'msj_instalar',
    pide: 'control',
    grupo: 'msj_control',
    peso: 16,
    texto: 'Te hace instalar algo desde el mensaje. Las apps se bajan solo del Play Store o del App Store.',
    patrones: [
      patron('(?:instal|descarg|baj)(?:a|ar|ate|atela|atelo|alo|ala|e|arte|arla|arlo)?(?: \\w+){0,3} (?:esta|la|una|nuestra|este|el|nuestro) (?:nueva |nuevo |siguiente |ultima )?(?:app|aplicacion|programa|actualizacion|version|complemento|certificado|instalador)'),
      patron(`(?:acept|habilit|activ|dale|darle|permit)\\w*${hueco(15)}todos los permisos`),
    ],
    salvo: /play ?store|app ?store|google play|tienda oficial/,
    si: (activas) => !activas.has('msj_control_remoto'),
  },
]

const conAlternativa = (una, otra) => new RegExp(`${una.source}|${otra.source}`)

export const REGLAS = BASE.map((regla) => ({
  ...regla,
  patrones: [...regla.patrones, ...(EN_INGLES[regla.id] ?? [])],
  ...(regla.id === 'msj_extorsion' ? { con: conAlternativa(regla.con, EXTORSION_EN_INGLES) } : {}),
}))
