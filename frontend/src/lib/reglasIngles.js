import { hueco, patron } from './patrones.js'

const MONTO = '(?:(?:\\$|usd|us\\$|€|£) ?\\d[\\d,.]*|\\d[\\d,.]* ?(?:dollars|usd|euros|pounds))'

export const EN_INGLES = {
  msj_pide_codigo: [
    patron(`(?:send|give|tell|forward|share|text)${hueco(30)}(?:\\d.digit |verification |security |confirmation |activation )code(?! to)`),
  ],
  msj_carga_clave: [
    patron(
      '(?:keep|confirm|verify|validate|update|reset|re.?enter|enter|change|restore|recover) (?:your |the )?(?:\\w+ ){0,2}?(?:password|passcode|credentials|log.?in(?: details)?|apple id|mailbox|webmail)',
      'your (?:\\w+ ){0,2}?password (?:expires?|expired|will expire|has expired|is about to expire|is expiring)',
      '(?:sign|log).?in (?:with|using) your (?:\\w+ )?(?:email|e.mail|password|account|office|work|company)',
    ),
  ],
  msj_carga_tarjeta: [patron('(?:update|confirm|enter|verify|provide) your (?:\\w+ )?(?:credit card|debit card|card (?:details|number|information)|billing (?:details|information))')],
  msj_datos_por_enlace: [
    patron('(?:confirm|verify|update|validate|unlock|restore|reactivate) your (?!e.?mail)(?:\\w+ )?(?:identity|account|(?:personal )?information|(?:personal )?details|delivery address|payment (?:method|details|information))'),
  ],
  msj_pide_identidad: [
    patron(`(?:send|provide|reply with|forward|submit)${hueco(40)}(?:your )?(?:full names?|passport|id card|date of birth|bank (?:details|account)|social security|copy of your)`),
  ],
  msj_amenaza: [
    patron(
      '(?:your|the|this) (?:\\w+ ){0,3}?(?:account|mailbox|service|subscription|access|profile|membership|domain|storage|card) (?:has been |will be |is |was |have been |has )(?:\\w+ )?(?:suspended|locked|limited|disabled|deactivated|closed|terminated|on hold|restricted|blocked|deleted|cancell?ed)',
      '(?:unusual|suspicious|unauthori[sz]ed) (?:\\w+ )?(?:activity|sign.?in|log.?in|access|transaction|attempt|charge)',
      '(?:avoid|prevent) (?:\\w+ ){0,2}?(?:suspension|losing access|interruption|deactivation|closure|termination)',
      '(?:lose|losing) (?:your )?access', 'legal action', '(?:unpaid|overdue|outstanding) (?:toll|fine|balance|invoice|bill|fee)s?',
    ),
  ],
  msj_apuro: [
    patron(
      'within (?:the next )?(?:\\d+|twenty.four|forty.eight) (?:hours|hrs|minutes|business hours)', 'immediately', 'action (?:is )?required', '(?:immediate|urgent) (?:action|attention|response)',
      'expires? (?:today|tonight|soon|in \\d+ (?:hours|minutes|days?))', '(?:final|last) (?:notice|warning|reminder|chance)', 'as soon as possible', 'urgent(?:ly)?', 'before (?:midnight|it is too late|the end of the day)',
    ),
  ],
  msj_tarjetas_regalo: [patron(`(?:buy|get|purchase|need|pick up|send me)${hueco(50)}(?:gift|steam|google play|itunes|apple|amazon) ?cards?`)],
  msj_extorsion: [patron(`(?:i|we) (?:have |.ve )?(?:recorded|hacked|infected|filmed|installed|gained (?:full )?access to|got (?:full )?access to|(?:full )?access to)${hueco(70)}(?:you|your)`)],
  msj_premio: [
    patron(`you(?:.ve| have)? (?:been (?:selected|chosen)|won)${hueco(70)}(?:prize|gift|reward|iphone|voucher|card|draw|lottery|win|${MONTO})`, 'claim (?:your|the) (?:prize|reward|gift|bonus|winnings)'),
  ],
  msj_bono: [patron(`(?:tax |pending )?refund${hueco(50)}(?:pending|available|approved|waiting|claim|eligible)`, `(?:you are|you.re) (?:eligible|entitled|due)${hueco(50)}(?:refund|payment|compensation|benefit)`)],
  msj_herencia: [patron('next of kin', `(?:inheritance|beneficiary|deceased client|late client|unclaimed (?:funds|estate))${hueco(90)}(?:${MONTO}|million|funds|estate)`)],
  msj_paquete: [
    patron(`(?:package|parcel|shipment|delivery|item)${hueco(80)}(?:on hold|held|customs|failed|could not be delivered|undelivered|unable to deliver|(?:incomplete|incorrect|wrong|missing) (?:address|house number|street))`),
  ],
  msj_transferir: [patron(`(?:wire|transfer|send) (?:the |a |us |me )?(?:payment|funds|money|bitcoin|${MONTO})`)],
  msj_pagar: [patron(`pay (?:now|the|your|a)${hueco(30)}(?:fee|fine|toll|duty|invoice|balance|bill|customs|${MONTO})`)],
  msj_cambio_de_cuenta: [patron(`(?:new|updated|changed|revised) (?:our )?(?:bank(?:ing)? (?:details|account|information)|account details|wire instructions)${hueco(120)}(?:pay|remit|transfer|invoice|future|going forward|from now)`)],
  msj_secreto: [patron('keep (?:this|it) (?:\\w+ )?(?:between us|confidential|a secret|private)', '(?:do not|don.t) (?:tell|discuss|mention)(?: \\w+)? (?:anyone|anybody|this|with)')],
  msj_no_llames: [patron('i(?:.m| am) (?:currently )?in a (?:meeting|conference)', '(?:can.t|cannot|can not|unable to) (?:talk|take calls|receive calls)')],
  msj_pide_ayuda: [patron('(?:i need|can you do me) (?:you to do |your help|a (?:quick )?favou?r|a task)', 'are you (?:available|at your desk|busy)(?: (?:now|right now|today))?')],
}

export const EXTORSION_EN_INGLES =
  /(?:send|share|publish|release|leak|post)[^.!?]{0,60}(?:contacts|family|friends|video|recording)[^]*(?:bitcoin|btc|usd|\$|pay)|(?:bitcoin|btc|usd|\$|pay)[^]*(?:send|share|publish|release|leak|post)[^.!?]{0,60}(?:contacts|family|friends|video|recording)/
