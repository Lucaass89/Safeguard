# Revisión legal pendiente

Estado al 24/12/2026: **pendiente**. Ningún abogado revisó todavía los Términos (`/terminos`), la Privacidad
(`/privacidad`) ni el convenio de piloto (`frontend/public/convenio-piloto-safeguard.pdf`). La revisión es
requisito antes de cobrar a una organización. Esta lista no es asesoramiento legal: junta lo que hace el producto
para que quien revise sepa qué mirar.

## Qué hace el producto con los datos

- PhishGuard guarda de cada persona del equipo el nombre, el correo, el área y el resultado de la simulación:
  si se abrió la página, si la persona tocó el enlace, si envió el formulario (sin el texto escrito), si terminó
  la lección.
- Desde el 23/12/2026 la página que se abre al tocar el enlace imita la de una marca inventada y no dice de entrada
  que es una práctica. Lo dice, con la lección, cuando la persona envía el formulario, toca Cancelar o vuelve a la
  página. Si la cierra antes no ve la explicación, y quien administra se la puede mandar desde Campañas.
- Quien administra ve esos resultados con nombre, en el tablero y en el informe.
- SafeLink guarda lo que revisa una persona con cuenta (enlace, color y motivo) y sus reportes. Desde el 23/12/2026
  también se puede revisar sin cuenta en la web, como ya pasaba en la app: ahí no se guarda lo que se revisa.
- Con cuenta o sin cuenta, para frenar abusos queda la dirección IP con la fecha y la hora de cada consulta al
  servidor, sin lo que se revisó, y se borra pasados unos dos días.
- De cada pregunta escrita a Faro quedan la respuesta, los tokens usados, la cuenta y la dirección IP.
- SafeLink baja la lista pública de phishing de OpenPhish cada 6 horas. No manda datos de nadie para eso.
- SafeLink lee los mensajes, los correos, los PDF y los demás archivos en el equipo de la persona. No los sube.
- Desde el 22/12/2026, con una cuenta, una función en Vercel abre la dirección revisada y le saca
  una foto para mostrarla. No la guarda. Al sitio le llega solo la dirección, sin cookies y sin la IP de la persona.
- "Cuidar a un familiar" avisa al celular de quien cuida cuando la persona cuidada guarda un análisis rojo.
- Las notificaciones usan Firebase Cloud Messaging (Google).
- Al crear la cuenta o cambiar la contraseña, se consultan en Have I Been Pwned los primeros 5 caracteres de la
  huella SHA-1 de la contraseña.
- Los datos se guardan en Supabase y el sitio está en Vercel, con servidores fuera de la Argentina.
- Los datos no se borran solos: hoy quien administra borra a la persona y la campaña a mano. El plazo previsto es
  de 12 meses desde el cierre de la campaña.
- Desde el 24/12/2026 (en el repositorio, falta publicarlo) una organización nueva empieza con un piloto gratis de 60
  días, hasta 50 personas, que habilita el equipo a mano después de firmar el convenio. Solo puede pagar quien ya tiene
  un piloto o un plan.
- El cobro es con Mercado Pago, en pesos. Cada pago cubre 30 días y no se renueva solo. Cuando termina el piloto o el
  mes, las campañas quedan en pausa hasta que paguen otro. No se borra nada: quien administra sigue viendo el tablero,
  los informes y su equipo.
- A quien toca el enlace le sale solo, tres semanas después, otra práctica un poco más difícil (el refuerzo). La manda
  una tarea de lunes a viernes, entre las 10 y las 12. Quien administra la ve antes en Tus campañas y la puede borrar.
- El formulario de `/piloto` manda los datos de quien lo pide a la casilla de Gmail de SafeGuard. No se guardan en la
  base.

## Lo que ya se corrigió sin abogado

El 29/11/2026 se completó la Privacidad (`/privacidad`, sección 7) con datos que el sistema ya cumplía pero el texto
no decía:

- La base y las funciones están en Supabase, en Estados Unidos (us-west-2). El sitio está en Vercel. También se
  nombran Firebase y Mercado Pago.
- Cómo pedir ver, corregir o borrar los datos, y el borrado de la cuenta desde Perfil.
- El derecho de acceso gratuito cada seis meses (artículo 14, inciso 3 de la Ley 25.326).
- La leyenda de la Agencia de Acceso a la Información Pública como órgano de control.

Eso no reemplaza la revisión: el abogado tiene que confirmar si está bien redactado y si falta algo.

## Preguntas para el abogado

1. **Ley 25.326.**
   - ¿Está bien planteado que la organización es la responsable de los datos y SafeGuard la encargada del
     tratamiento?
   - ¿Hace falta inscribir alguna base de datos ante la AAIP?
   - ¿Cómo se informa la transferencia internacional a Supabase, Vercel y Google?
2. **Relación laboral.**
   - ¿Alcanza con que la organización avise "por un medio interno" que hace simulaciones?
   - ¿Hace falta un consentimiento de cada persona, o una cláusula en el reglamento interno?
   - ¿Qué límites marca la Ley de Contrato de Trabajo para estos controles?
3. **Uso de marcas en las plantillas.** Desde el 29/11/2026 las plantillas usan marcas ficticias o genéricas (Banco
   Ceibo, Agencia de Recaudación, Rutamax, Vitrina), y Cebo también inventa las marcas.
   - ¿Alcanza con eso y con la cláusula 5.2 del convenio?
   - A futuro pensamos un plan en el que una organización use su propia marca en las simulaciones (por ejemplo, una
     empresa entre sus sucursales). ¿Quién de la organización tiene que firmar el permiso de uso de la marca y qué
     tiene que decir esa cláusula (solo simulaciones internas, solo sus empleados, por el plazo del contrato, borrado
     al terminar)?
   - Las marcas de terceros (bancos, organismos públicos, tiendas) no se usan. ¿Hay algún caso en que se pudieran
     usar con una licencia, o conviene descartarlo?
4. **Ley 26.388.** ¿El convenio firmado con la organización cubre bien la autorización para mandar mensajes que imitan
   un engaño?
5. **Defensa del Consumidor.** SafeLink es gratis para personas y PhishGuard se vende a organizaciones que antes
   hicieron un piloto.
   - ¿Aplica la Ley 24.240?
   - ¿Hace falta el botón de arrepentimiento en la compra?
6. **Responsabilidad.** ¿Son válidas las cláusulas de "se entrega tal como está" y la falta de garantía de que no
   haya un incidente real?
7. **Cobro.**
   - ¿Qué condición fiscal hace falta para cobrar y facturar?
   - ¿Qué tienen que decir los términos sobre precio, renovación y baja? Hoy dicen que cada pago cubre 30 días, que nada
     se cobra solo y que al terminar las campañas quedan en pausa.
   - El convenio dice que si la organización quiere contratar después del piloto se firma un contrato aparte (cláusula
     2.2), pero el panel deja pagar sin firmarlo. ¿Alcanza con aceptar los Términos al pagar o hace falta ese contrato?
8. **Plazo de conservación.** ¿Son razonables los 12 meses? ¿Debe borrarse de forma automática antes de cobrar?
   - Al terminar el piloto no borramos nada, para que la organización pueda seguir. El convenio dice que a los [30] días
     se borra o se devuelve todo y se confirma por escrito (cláusula 4.6). ¿Cómo conviene escribirlo para quien sigue y
     para quien no?
9. **Menores.** Los términos excluyen estudiantes y menores de las campañas. ¿Alcanza para una institución educativa?
10. **Lista de OpenPhish.** Desde el 12/12/2026 SafeLink usa la lista pública de phishing de OpenPhish, cuyos términos
    dicen "solo uso no comercial". SafeLink es gratis y es parte de un trabajo académico, pero SafeGuard cobra PhishGuard.
    - ¿Ese uso entra en "no comercial"?
    - Si no entra, hay que sacar la lista (`LISTAS` en `supabase/functions/safelink-listas/listas.js`) o contratar el plan
      comercial antes de cobrar.
11. **Foto del sitio.** Desde el 22/12/2026, SafeLink abre en su servidor el sitio que la
    persona revisó y le muestra una foto. Esa foto puede tener la marca o el contenido de otro, y no se guarda.
    - ¿Hace falta avisar algo en los Términos?
    - ¿Alcanza con lo que ya dice la Privacidad?
12. **La explicación "en el momento".** El convenio (cláusula 5.4) y los Términos dicen que quien toca el enlace o
    ingresa datos ve en el momento que era una simulación. Desde el 23/12/2026 la ve al enviar el formulario, al tocar
    Cancelar o al volver a la página, y quien la cierra antes depende de que quien administra se la mande.
    - ¿Hay que cambiar esas dos frases antes de firmar con una organización?
    - ¿Conviene que el convenio obligue a quien administra a mandar la explicación en un plazo?

13. **El refuerzo automático.** La cláusula 3.1 limita la autorización a las fechas y plantillas de los anexos, y la 5.3
    pide aprobar cada plantilla por escrito. El refuerzo sale solo y el sistema elige la plantilla.
    - ¿Alcanza con anotar en los anexos que a las tres semanas sale un refuerzo y con qué plantillas puede salir?

## El convenio: qué falta completar y qué no coincide con el producto

El convenio (`frontend/public/convenio-piloto-safeguard.pdf`) es un modelo. Antes del primer piloto hay que hacer dos
cosas.

**Completar lo que está entre corchetes:** los apellidos, DNI y domicilios del equipo; si la escuela firma; dónde están
los datos (Supabase, en Estados Unidos, región us-west-2) con la cláusula de transferencia internacional; el plazo de
borrado; los avisos ante un incidente; cuántas personas como mínimo tiene un área para mostrar su resultado; quién ve el
detalle por persona; el límite de responsabilidad; la fecha de fin (60 días) y la jurisdicción.

**Corregir lo que ya no es así:**

| Cláusula | Qué dice | Cómo es hoy |
| --- | --- | --- |
| 3.4 | Solo correo electrónico | El panel también arma los mensajes para mandar por WhatsApp o SMS |
| 4.3 | Se registra si el correo se envió, se abrió, el clic y el reporte | No se sabe si el correo se abrió. Se registra también si envió el formulario (sin lo que escribió) y si terminó la explicación |
| 5.4 | Quien toca el enlace ve la explicación en el momento | La ve al enviar el formulario, al cancelar o al volver a la página (pregunta 12) |
| 6.1 | Los resultados por área van con un mínimo de personas | El tablero muestra todas las áreas, también las de una sola persona |
| Anexo I | Período, días y horas | Sumar los refuerzos, que salen tres semanas después, de lunes a viernes entre las 10 y las 12 |

## Cuando esté hecha

Anotar acá la fecha, quién revisó y qué cambió. Actualizar los textos de `Terminos.jsx`, `Privacidad.jsx` y el
convenio. En la Propuesta, sacar la frase que dice que la revisión está pendiente.
