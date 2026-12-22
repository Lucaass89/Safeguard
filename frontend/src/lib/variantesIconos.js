export const PESOS = ['bold', 'duotone', 'fill', 'light', 'regular', 'thin']

export const DE_FOSFORO = '@phosphor-icons/react/dist/csr/'

const NO_SE = Symbol('no se sabe')
const LARGO_MAXIMO = 8
const EXTENSIONES = ['', '.js', '.jsx', '/index.js', '/index.jsx']
const FUNCIONES = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])
const DE_PASO = new Set(['ParenthesizedExpression', 'ChainExpression'])
const SIN_SALIDA = new Set([
  'BinaryExpression',
  'UnaryExpression',
  'UpdateExpression',
  'ExpressionStatement',
  'TemplateLiteral',
  'IfStatement',
  'WhileStatement',
  'DoWhileStatement',
  'SwitchStatement',
  'SwitchCase',
])
const RECORREN = new Set(['map', 'flatMap', 'forEach', 'filter', 'find', 'findLast', 'some', 'every', 'findIndex', 'findLastIndex'])
const COPIAN = new Set(['slice', 'concat', 'reverse', 'toReversed', 'toSpliced'])
const SACAN_UNO = new Set(['at', 'pop', 'shift'])
const NO_DEVUELVEN = new Set(['indexOf', 'lastIndexOf', 'includes', 'join', 'keys', 'toString'])
const DENTRO_DE_PATRON = new Set(['Property', 'ObjectPattern', 'ArrayPattern', 'AssignmentPattern', 'RestElement', 'VariableDeclarator'])
const REARMAN_ELEMENTOS = ['cloneElement', 'Children', 'isValidElement', 'createElement']

function hijos(nodo) {
  const salida = []
  for (const valor of Object.values(nodo)) {
    if (Array.isArray(valor)) {
      for (const hijo of valor) if (typeof hijo?.type === 'string') salida.push(hijo)
    } else if (typeof valor?.type === 'string') salida.push(valor)
  }
  return salida
}

function prepararModulo(ruta, codigo, parsear) {
  const programa = parsear(codigo)
  const padres = new Map()
  const porNombre = new Map()
  const sueltas = []
  const pila = [[programa, null]]
  while (pila.length) {
    const [nodo, padre] = pila.pop()
    padres.set(nodo, padre)
    if (nodo.type === 'Identifier' || nodo.type === 'JSXIdentifier') {
      if (!porNombre.has(nodo.name)) porNombre.set(nodo.name, [])
      porNombre.get(nodo.name).push(nodo)
    }
    if (nodo.type === 'ImportExpression') sueltas.push({ nodo, fuentes: nodo.source.type === 'Literal' ? [nodo.source.value] : null })
    if (nodo.type === 'CallExpression' && nodo.callee.type === 'MemberExpression' && nodo.callee.object.type === 'MetaProperty') {
      sueltas.push({ nodo, fuentes: fuentesDeGlob(nodo.arguments[0]) })
    }
    for (const hijo of hijos(nodo)) pila.push([hijo, nodo])
  }
  return { ruta, programa, padres, porNombre, sueltas }
}

function fuentesDeGlob(patrones) {
  const lista = patrones?.type === 'ArrayExpression' ? patrones.elements : [patrones]
  if (!lista.every((p) => p?.type === 'Literal' && typeof p.value === 'string')) return null
  return lista
    .map((p) => p.value)
    .filter((p) => !p.startsWith('!') && !p.includes('node_modules'))
    .map((p) => (/[*?{[]/.test(p) ? null : p))
}

function idsDelPatron(patron, salida = []) {
  if (!patron) return salida
  if (patron.type === 'Identifier') salida.push(patron)
  else if (patron.type === 'ObjectPattern') for (const p of patron.properties) idsDelPatron(p.type === 'RestElement' ? p.argument : p.value, salida)
  else if (patron.type === 'ArrayPattern') for (const e of patron.elements) idsDelPatron(e, salida)
  else if (patron.type === 'AssignmentPattern') idsDelPatron(patron.left, salida)
  else if (patron.type === 'RestElement') idsDelPatron(patron.argument, salida)
  return salida
}

function enPatron(patron, nombre) {
  return idsDelPatron(patron).find((id) => id.name === nombre) ?? null
}

function enSentencias(sentencias, nombre) {
  for (const sentencia of sentencias) {
    if (sentencia.type === 'ImportDeclaration') {
      const especificador = sentencia.specifiers.find((e) => e.local.name === nombre)
      if (especificador) return especificador.local
      continue
    }
    const declaracion = sentencia.type.startsWith('Export') ? sentencia.declaration : sentencia
    if (declaracion?.type === 'VariableDeclaration') {
      for (const v of declaracion.declarations) {
        const id = enPatron(v.id, nombre)
        if (id) return id
      }
    }
    if ((declaracion?.type === 'FunctionDeclaration' || declaracion?.type === 'ClassDeclaration') && declaracion.id?.name === nombre) return declaracion.id
  }
  return null
}

function varDentro(raiz, nombre) {
  const pila = [raiz]
  while (pila.length) {
    const nodo = pila.pop()
    if (nodo !== raiz && FUNCIONES.has(nodo.type)) continue
    if (nodo.type === 'VariableDeclaration' && nodo.kind === 'var') {
      for (const v of nodo.declarations) {
        const id = enPatron(v.id, nombre)
        if (id) return id
      }
    }
    pila.push(...hijos(nodo))
  }
  return null
}

function declaradoEn(nodo, nombre) {
  switch (nodo.type) {
    case 'Program':
      return enSentencias(nodo.body, nombre) ?? varDentro(nodo, nombre)
    case 'BlockStatement':
    case 'StaticBlock':
      return enSentencias(nodo.body, nombre)
    case 'SwitchStatement':
      return enSentencias(
        nodo.cases.flatMap((c) => c.consequent),
        nombre,
      )
    case 'ForStatement':
      return nodo.init?.type === 'VariableDeclaration' ? enSentencias([nodo.init], nombre) : null
    case 'ForInStatement':
    case 'ForOfStatement':
      return nodo.left.type === 'VariableDeclaration' ? enSentencias([nodo.left], nombre) : null
    case 'CatchClause':
      return enPatron(nodo.param, nombre)
    case 'FunctionDeclaration':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression': {
      for (const parametro of nodo.params) {
        const id = enPatron(parametro, nombre)
        if (id) return id
      }
      if (nodo.type === 'FunctionExpression' && nodo.id?.name === nombre) return nodo.id
      return varDentro(nodo, nombre)
    }
    case 'ClassExpression':
      return nodo.id?.name === nombre ? nodo.id : null
    default:
      return null
  }
}

function vinculo(modulo, nombre, desde) {
  for (let nodo = modulo.padres.get(desde); nodo; nodo = modulo.padres.get(nodo)) {
    const id = declaradoEn(nodo, nombre)
    if (id) return id
  }
  return null
}

function esLectura(modulo, id) {
  const padre = modulo.padres.get(id)
  switch (padre.type) {
    case 'MemberExpression':
      return padre.object === id || padre.computed
    case 'Property':
      if (padre.value === id) return modulo.padres.get(padre).type !== 'ObjectPattern'
      return padre.computed
    case 'VariableDeclarator':
      return padre.init === id
    case 'FunctionDeclaration':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      return padre.body === id
    case 'AssignmentPattern':
    case 'AssignmentExpression':
      return padre.right === id
    case 'ExportSpecifier':
      return padre.local === id && !modulo.padres.get(padre).source
    case 'MethodDefinition':
    case 'PropertyDefinition':
      return padre.computed && padre.key === id
    case 'ArrayPattern':
    case 'RestElement':
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
    case 'CatchClause':
    case 'ClassDeclaration':
    case 'ClassExpression':
    case 'MetaProperty':
      return false
    default:
      return true
  }
}

function esEtiqueta(modulo, id) {
  const padre = modulo.padres.get(id)
  return (padre.type === 'JSXOpeningElement' && padre.name === id) || (padre.type === 'JSXMemberExpression' && padre.object === id)
}

function lecturasDe(modulo, id) {
  return (modulo.porNombre.get(id.name) ?? []).filter(
    (nodo) =>
      nodo !== id &&
      (nodo.type === 'JSXIdentifier' ? esEtiqueta(modulo, nodo) : esLectura(modulo, nodo)) &&
      vinculo(modulo, nodo.name, nodo) === id,
  )
}

function claveDe(propiedad) {
  if (!propiedad.computed && propiedad.key.type === 'Identifier') return propiedad.key.name
  const valor = propiedad.key.type === 'Literal' ? propiedad.key.value : null
  return typeof valor === 'string' || typeof valor === 'number' ? String(valor) : null
}

function textosDe(valor) {
  if (!valor) return null
  if (valor.type === 'JSXExpressionContainer' || DE_PASO.has(valor.type)) return textosDe(valor.expression)
  if (valor.type === 'Literal') return typeof valor.value === 'string' ? [valor.value] : null
  if (valor.type === 'TemplateLiteral') return valor.expressions.length ? null : [valor.quasis[0].value.cooked]
  if (valor.type !== 'ConditionalExpression') return null
  const si = textosDe(valor.consequent)
  const no = textosDe(valor.alternate)
  return si && no ? [...si, ...no] : null
}

function pesosDeEtiqueta(elemento) {
  if (elemento.attributes.some((a) => a.type === 'JSXSpreadAttribute')) return NO_SE
  const atributo = elemento.attributes.find((a) => a.name.type === 'JSXIdentifier' && a.name.name === 'weight')
  if (!atributo) return ['regular']
  const textos = textosDe(atributo.value)
  return textos?.every((t) => PESOS.includes(t)) ? textos : NO_SE
}

function unir(carpeta, relativa) {
  const partes = carpeta.split('/').filter(Boolean)
  for (const parte of relativa.split('/')) {
    if (parte === '..') partes.pop()
    else if (parte !== '.' && parte !== '') partes.push(parte)
  }
  return partes.join('/')
}

function fuentesDe(modulo) {
  const estaticas = modulo.programa.body.map((s) => s.source?.value).filter((f) => typeof f === 'string')
  return [...estaticas, ...modulo.sueltas.flatMap((s) => s.fuentes ?? [null])]
}

function crearContexto(archivos, parsear, entrada) {
  const textos = new Map(archivos.map(({ ruta, codigo }) => [ruta, codigo]))
  const modulos = new Map()
  const usados = new Set()
  const rutaDe = (desde, fuente) => {
    if (!fuente.startsWith('.') && !fuente.startsWith('/')) return null
    const base = unir(fuente.startsWith('/') ? '' : desde.ruta.split('/').slice(0, -1).join('/'), fuente)
    const extension = EXTENSIONES.find((e) => textos.has(base + e))
    return extension === undefined ? null : base + extension
  }
  const pendientes = [entrada]
  while (pendientes.length) {
    const ruta = pendientes.pop()
    if (!ruta || usados.has(ruta)) continue
    usados.add(ruta)
    if (!/\.jsx?$/.test(ruta)) continue
    const modulo = prepararModulo(ruta, textos.get(ruta), parsear)
    modulos.set(ruta, modulo)
    for (const fuente of fuentesDe(modulo)) {
      if (fuente === null) pendientes.push(...textos.keys())
      else pendientes.push(rutaDe(modulo, fuente))
    }
  }
  const resolver = (desde, fuente) => modulos.get(rutaDe(desde, fuente)) ?? null
  return { modulos, resolver, codigos: [...usados].map((ruta) => textos.get(ruta)) }
}

function nombreDe(nodo) {
  return nodo.name ?? nodo.value
}

function exportadoComo(contexto, modulo, nombre) {
  for (const sentencia of modulo.programa.body) {
    if (sentencia.type === 'ExportDefaultDeclaration' && nombre === 'default') {
      const declaracion = sentencia.declaration
      if (FUNCIONES.has(declaracion.type)) return { modulo, funcion: declaracion }
      const id = declaracion.type === 'Identifier' ? enSentencias(modulo.programa.body, declaracion.name) : null
      return id ? { modulo, id } : null
    }
    if (sentencia.type !== 'ExportNamedDeclaration') continue
    const declaracion = sentencia.declaration
    if (declaracion?.type === 'FunctionDeclaration' && declaracion.id.name === nombre) return { modulo, funcion: declaracion }
    if (declaracion?.type === 'VariableDeclaration') {
      const id = declaracion.declarations.flatMap((v) => idsDelPatron(v.id)).find((i) => i.name === nombre)
      if (id) return { modulo, id }
    }
    const especificador = sentencia.specifiers.find((e) => nombreDe(e.exported) === nombre)
    if (!especificador) continue
    if (sentencia.source) {
      const otro = contexto.resolver(modulo, sentencia.source.value)
      return otro ? exportadoComo(contexto, otro, nombreDe(especificador.local)) : null
    }
    const id = enSentencias(modulo.programa.body, especificador.local.name)
    return id ? { modulo, id } : null
  }
  return null
}

function desenvolver(expresion) {
  if (!expresion) return null
  if (FUNCIONES.has(expresion.type)) return expresion
  if (expresion.type !== 'CallExpression' || expresion.arguments.length !== 1) return null
  const llamada = expresion.callee.type === 'MemberExpression' ? expresion.callee.property.name : expresion.callee.name
  return llamada === 'memo' || llamada === 'forwardRef' ? desenvolver(expresion.arguments[0]) : null
}

function funcionDeVinculo(contexto, modulo, id) {
  const padre = modulo.padres.get(id)
  if (padre.type === 'FunctionDeclaration' && padre.id === id) return { modulo, funcion: padre }
  if (padre.type === 'VariableDeclarator' && padre.id === id) {
    const funcion = desenvolver(padre.init)
    return funcion ? { modulo, funcion } : null
  }
  if (padre.type !== 'ImportSpecifier' && padre.type !== 'ImportDefaultSpecifier') return null
  const fuente = modulo.padres.get(padre).source.value
  if (fuente.startsWith(DE_FOSFORO)) return null
  const otro = contexto.resolver(modulo, fuente)
  const exportado = otro && exportadoComo(contexto, otro, padre.type === 'ImportDefaultSpecifier' ? 'default' : nombreDe(padre.imported))
  if (!exportado) return null
  return exportado.funcion ? exportado : funcionDeVinculo(contexto, exportado.modulo, exportado.id)
}

function funcionDeExpresion(contexto, modulo, expresion) {
  if (FUNCIONES.has(expresion.type)) return { modulo, funcion: expresion }
  const id = expresion.type === 'Identifier' ? vinculo(modulo, expresion.name, expresion) : null
  return id ? funcionDeVinculo(contexto, modulo, id) : null
}

function usaArguments({ modulo, funcion }) {
  return (modulo.porNombre.get('arguments') ?? []).some((id) => {
    for (let nodo = modulo.padres.get(id); nodo; nodo = modulo.padres.get(nodo)) if (nodo === funcion) return true
    return false
  })
}

function nombreDeMetodo(llamada) {
  return llamada.callee.type === 'MemberExpression' && !llamada.callee.computed ? llamada.callee.property.name : null
}

function importadoDeReact(modulo, nodo) {
  const id = nodo.type === 'Identifier' ? vinculo(modulo, nodo.name, nodo) : null
  const especificador = id && modulo.padres.get(id)
  return especificador?.type.startsWith('Import') && modulo.padres.get(especificador).source?.value === 'react' ? especificador : null
}

function esDeReact(modulo, expresion, nombre) {
  if (expresion.type === 'MemberExpression') {
    return !expresion.computed && expresion.property.name === nombre && importadoDeReact(modulo, expresion.object)?.type !== 'ImportSpecifier' && !!importadoDeReact(modulo, expresion.object)
  }
  const especificador = importadoDeReact(modulo, expresion)
  return especificador?.type === 'ImportSpecifier' && nombreDe(especificador.imported) === nombre
}

function exportaVariable(modulo, id) {
  let nodo = modulo.padres.get(id)
  while (DENTRO_DE_PATRON.has(nodo?.type)) nodo = modulo.padres.get(nodo)
  return nodo?.type === 'VariableDeclaration' && modulo.padres.get(nodo)?.type === 'ExportNamedDeclaration'
}

function rearmaElementos(modulo) {
  return REARMAN_ELEMENTOS.some((nombre) =>
    (modulo.porNombre.get(nombre) ?? []).some((id) => {
      const padre = modulo.padres.get(id)
      if (padre.type === 'MemberExpression') return padre.property === id && esDeReact(modulo, padre, nombre)
      return padre.type === 'ImportSpecifier' && modulo.padres.get(padre).source.value === 'react'
    }),
  )
}

function esGlobal(modulo, nodo, nombre) {
  return nodo.type === 'Identifier' && nodo.name === nombre && !vinculo(modulo, nombre, nodo)
}

function seguirIcono(contexto, moduloInicial, vinculoInicial) {
  const pesos = new Set()
  const vistos = new Map()
  const pendientes = []
  let perdido = false

  const noSe = () => {
    perdido = true
  }

  const empujar = (modulo, nodo, ruta, como = 'valor') => {
    if (ruta.length > LARGO_MAXIMO) return noSe()
    const clave = `${como}|${ruta.join('|')}`
    if (!vistos.has(nodo)) vistos.set(nodo, new Set())
    if (vistos.get(nodo).has(clave)) return
    vistos.get(nodo).add(clave)
    pendientes.push([modulo, nodo, ruta, como])
  }

  const dibujado = (modulo, etiqueta, ruta) => {
    const elemento = modulo.padres.get(etiqueta)
    if (ruta.length || elemento.type !== 'JSXOpeningElement') return noSe()
    const encontrados = pesosDeEtiqueta(elemento)
    if (encontrados === NO_SE) return noSe()
    for (const peso of encontrados) pesos.add(peso)
  }

  const aQuienesImportan = (modulo, nombre, ruta) => {
    for (const otro of contexto.modulos.values()) {
      if (otro.sueltas.some(({ fuentes }) => !fuentes || fuentes.some((f) => f === null || contexto.resolver(otro, f) === modulo))) return noSe()
      for (const sentencia of otro.programa.body) {
        const fuente = sentencia.source?.value
        if (typeof fuente !== 'string') continue
        if (fuente.startsWith('@/') || fuente.startsWith('~')) return noSe()
        if (contexto.resolver(otro, fuente) !== modulo) continue
        if (sentencia.type !== 'ImportDeclaration') return noSe()
        for (const especificador of sentencia.specifiers) {
          if (especificador.type === 'ImportNamespaceSpecifier') return noSe()
          const importado = especificador.type === 'ImportDefaultSpecifier' ? 'default' : nombreDe(especificador.imported)
          if (importado === nombre) empujar(otro, especificador.local, ruta, 'vinculo')
        }
      }
    }
  }

  const vincular = (modulo, patron, ruta) => {
    if (patron.type === 'Identifier') {
      if (exportaVariable(modulo, patron)) aQuienesImportan(modulo, patron.name, ruta)
      for (const lectura of lecturasDe(modulo, patron)) {
        if (lectura.type === 'JSXIdentifier') dibujado(modulo, lectura, ruta)
        else empujar(modulo, lectura, ruta)
      }
      return
    }
    if (patron.type === 'AssignmentPattern') return vincular(modulo, patron.left, ruta)
    if (patron.type === 'ArrayPattern') {
      if (ruta[0] !== '[]') return noSe()
      for (const elemento of patron.elements) {
        if (elemento?.type === 'RestElement') vincular(modulo, elemento.argument, ruta)
        else if (elemento) vincular(modulo, elemento, ruta.slice(1))
      }
      return
    }
    if (patron.type !== 'ObjectPattern' || !ruta.length || ruta[0] === '[]') return noSe()
    const [cabeza, ...resto] = ruta
    let tomado = false
    for (const propiedad of patron.properties) {
      if (propiedad.type === 'RestElement') {
        if (!tomado) vincular(modulo, propiedad.argument, ruta)
        continue
      }
      const clave = claveDe(propiedad)
      if (clave === null) return noSe()
      if (`.${clave}` !== cabeza) continue
      tomado = true
      vincular(modulo, propiedad.value, resto)
    }
  }

  const aComponente = (modulo, elemento, ruta) => {
    const nombre = elemento.name
    if (nombre.type !== 'JSXIdentifier' || /^[a-z]/.test(nombre.name)) return noSe()
    const id = vinculo(modulo, nombre.name, nombre)
    const componente = id && funcionDeVinculo(contexto, modulo, id)
    if (!componente) return noSe()
    const props = componente.funcion.params[0]
    if (props) vincular(componente.modulo, props, ruta)
    else if (usaArguments(componente)) noSe()
  }

  const devuelto = (modulo, funcion, ruta) => {
    const padre = modulo.padres.get(funcion)
    if (padre.type === 'CallExpression' && padre.arguments[0] === funcion) {
      const metodo = nombreDeMetodo(padre)
      if (metodo === 'map' || metodo === 'flatMap') {
        empujar(modulo, padre, ['[]', ...ruta])
        if (metodo === 'flatMap' && ruta[0] === '[]') empujar(modulo, padre, ruta)
        return
      }
      if (RECORREN.has(metodo)) return
      if (esDeReact(modulo, padre.callee, 'useMemo')) return empujar(modulo, padre, ruta)
    }
    const declarador = padre.type === 'VariableDeclarator' && padre.init === funcion && padre.id.type === 'Identifier' ? padre : null
    const id = funcion.type === 'FunctionDeclaration' ? funcion.id : declarador?.id
    const exportada = [padre, modulo.padres.get(padre), modulo.padres.get(modulo.padres.get(padre))].some((n) => n?.type?.startsWith('Export'))
    if (!id || exportada) return noSe()
    for (const lectura of lecturasDe(modulo, id)) {
      const llamada = modulo.padres.get(lectura)
      if (lectura.type !== 'Identifier' || llamada.type !== 'CallExpression' || llamada.callee !== lectura) return noSe()
      empujar(modulo, llamada, ruta)
    }
  }

  const metodoDeLista = (modulo, llamada, metodo, ruta) => {
    const resto = ruta.slice(1)
    if (COPIAN.has(metodo)) return empujar(modulo, llamada, ruta)
    if (SACAN_UNO.has(metodo)) return empujar(modulo, llamada, resto)
    if (NO_DEVUELVEN.has(metodo)) return
    if (!RECORREN.has(metodo) || !llamada.arguments[0]) return noSe()
    const callback = funcionDeExpresion(contexto, modulo, llamada.arguments[0])
    if (!callback || usaArguments(callback)) return noSe()
    if (callback.funcion.params[0]) vincular(callback.modulo, callback.funcion.params[0], resto)
    if (metodo === 'filter') empujar(modulo, llamada, ruta)
    if (metodo === 'find' || metodo === 'findLast') empujar(modulo, llamada, resto)
  }

  const leido = (modulo, acceso, ruta) => {
    if (!ruta.length) return noSe()
    const [cabeza, ...resto] = ruta
    const padre = modulo.padres.get(acceso)
    if (acceso.computed) {
      const fija = acceso.property.type === 'Literal' ? String(acceso.property.value) : null
      if (fija === null || cabeza === '[]' || cabeza === `.${fija}`) empujar(modulo, acceso, resto)
      return
    }
    const nombre = acceso.property.name
    if (cabeza === `.${nombre}`) return empujar(modulo, acceso, resto)
    if (cabeza !== '[]' || nombre === 'length') return
    if (padre.type === 'CallExpression' && padre.callee === acceso) return metodoDeLista(modulo, padre, nombre, ruta)
    noSe()
  }

  const pasadoA = (modulo, llamada, nodo, ruta) => {
    const callee = llamada.callee
    if (callee.type === 'MemberExpression' && !callee.computed && esGlobal(modulo, callee.object, 'Object')) {
      const metodo = callee.property.name
      if (metodo === 'keys') return
      if (metodo === 'freeze') return empujar(modulo, llamada, ruta)
      if (!ruta.length || (metodo !== 'values' && metodo !== 'entries')) return noSe()
      return empujar(modulo, llamada, metodo === 'values' ? ['[]', ...ruta.slice(1)] : ['[]', '[]', ...ruta.slice(1)])
    }
    if (nombreDeMetodo(llamada) === 'concat') return empujar(modulo, llamada, ruta[0] === '[]' ? ruta : ['[]', ...ruta])
    if (['Boolean', 'String', 'Number'].some((n) => esGlobal(modulo, callee, n))) return
    const funcion = funcionDeExpresion(contexto, modulo, callee)
    if (!funcion || usaArguments(funcion)) return noSe()
    const parametro = funcion.funcion.params[llamada.arguments.indexOf(nodo)]
    if (parametro?.type === 'RestElement') return noSe()
    if (parametro) vincular(funcion.modulo, parametro, ruta)
  }

  const paso = (modulo, nodo, ruta) => {
    const padre = modulo.padres.get(nodo)
    if (DE_PASO.has(padre.type)) return empujar(modulo, padre, ruta)
    if (SIN_SALIDA.has(padre.type)) return
    switch (padre.type) {
      case 'ConditionalExpression':
        if (padre.test !== nodo) empujar(modulo, padre, ruta)
        return
      case 'LogicalExpression':
        return empujar(modulo, padre, ruta)
      case 'SequenceExpression':
        if (padre.expressions.at(-1) === nodo) empujar(modulo, padre, ruta)
        return
      case 'ArrayExpression':
        return empujar(modulo, padre, ['[]', ...ruta])
      case 'SpreadElement': {
        const contenedor = modulo.padres.get(padre)
        const enLista = contenedor.type === 'ArrayExpression' && ruta[0] === '[]'
        const enObjeto = contenedor.type === 'ObjectExpression' && ruta.length > 0 && ruta[0] !== '[]'
        return enLista || enObjeto ? empujar(modulo, contenedor, ruta) : noSe()
      }
      case 'Property': {
        const objeto = modulo.padres.get(padre)
        const clave = claveDe(padre)
        if (objeto.type !== 'ObjectExpression' || padre.value !== nodo || clave === null) return noSe()
        return empujar(modulo, objeto, [`.${clave}`, ...ruta])
      }
      case 'AssignmentPattern':
        return padre.right === nodo ? vincular(modulo, padre.left, ruta) : noSe()
      case 'VariableDeclarator':
        return padre.init === nodo ? vincular(modulo, padre.id, ruta) : noSe()
      case 'JSXExpressionContainer': {
        const atributo = modulo.padres.get(padre)
        if (atributo.type !== 'JSXAttribute' || atributo.name.type !== 'JSXIdentifier') return noSe()
        return aComponente(modulo, modulo.padres.get(atributo), [`.${atributo.name.name}`, ...ruta])
      }
      case 'JSXSpreadAttribute':
        return aComponente(modulo, modulo.padres.get(padre), ruta)
      case 'MemberExpression':
        return padre.object === nodo ? leido(modulo, padre, ruta) : noSe()
      case 'CallExpression':
        return padre.callee === nodo ? noSe() : pasadoA(modulo, padre, nodo, ruta)
      case 'ReturnStatement': {
        let funcion = padre
        while (funcion && !FUNCIONES.has(funcion.type)) funcion = modulo.padres.get(funcion)
        return funcion ? devuelto(modulo, funcion, ruta) : noSe()
      }
      case 'ArrowFunctionExpression':
        return padre.body === nodo ? devuelto(modulo, padre, ruta) : noSe()
      case 'ExportSpecifier':
        return aQuienesImportan(modulo, nombreDe(padre.exported), ruta)
      case 'ExportDefaultDeclaration':
        return aQuienesImportan(modulo, 'default', ruta)
      default:
        return noSe()
    }
  }

  empujar(moduloInicial, vinculoInicial, [], 'vinculo')
  while (pendientes.length && !perdido) {
    const [modulo, nodo, ruta, como] = pendientes.pop()
    if (como === 'vinculo') vincular(modulo, nodo, ruta)
    else paso(modulo, nodo, ruta)
  }
  return perdido ? NO_SE : pesos
}

function pesosEscritos(codigos) {
  const encontrados = new Set(['regular'])
  const patron = new RegExp(`(['"\`])(${PESOS.join('|')})\\1`, 'g')
  for (const codigo of codigos) for (const [, , peso] of codigo.matchAll(patron)) encontrados.add(peso)
  return encontrados
}

export function variantesDeIconos(archivos, parsear, entrada = 'src/main.jsx') {
  if (!archivos.some((a) => a.ruta === entrada)) return null
  const contexto = crearContexto(archivos, parsear, entrada)
  const comunes = pesosEscritos(contexto.codigos)
  const rearma = [...contexto.modulos.values()].some(rearmaElementos)
  const iconos = new Map()
  for (const modulo of contexto.modulos.values()) {
    for (const sentencia of modulo.programa.body) {
      const fuente = sentencia.source?.value
      if (typeof fuente !== 'string' || !fuente.startsWith('@phosphor-icons/')) continue
      const icono = fuente.slice(DE_FOSFORO.length)
      if (sentencia.type !== 'ImportDeclaration' || !fuente.startsWith(DE_FOSFORO) || !/^\w+$/.test(icono)) return null
      for (const especificador of sentencia.specifiers) {
        const actuales = iconos.get(icono) ?? new Set()
        iconos.set(icono, actuales)
        if (actuales === comunes) continue
        const encontrados = especificador.type === 'ImportSpecifier' && !rearma ? seguirIcono(contexto, modulo, especificador.local) : NO_SE
        if (encontrados === NO_SE) iconos.set(icono, comunes)
        else for (const peso of encontrados) actuales.add(peso)
      }
    }
  }
  for (const [icono, pesos] of iconos) if (!pesos.size) iconos.set(icono, comunes)
  return { comunes, iconos }
}

export function recortarVariantes(codigo, variantes, parsear) {
  const pila = [parsear(codigo)]
  let lista = null
  while (pila.length && !lista) {
    const nodo = pila.pop()
    const esMapa = nodo.type === 'NewExpression' && nodo.callee.type === 'Identifier' && nodo.callee.name === 'Map'
    if (esMapa && nodo.arguments[0]?.type === 'ArrayExpression') lista = nodo.arguments[0]
    else pila.push(...hijos(nodo))
  }
  if (!lista) throw new Error('No encontré las variantes del ícono')
  const entradas = lista.elements.map((elemento) => {
    const [peso, dibujo] = elemento?.type === 'ArrayExpression' ? elemento.elements : []
    if (!dibujo || elemento.elements.length !== 2 || !PESOS.includes(peso?.value)) throw new Error('Una variante del ícono tiene otra forma')
    return { peso: peso.value, texto: codigo.slice(elemento.start, elemento.end) }
  })
  const quedan = entradas.filter((e) => variantes.has(e.peso))
  if (!quedan.length) return codigo
  return `${codigo.slice(0, lista.start)}[${quedan.map((e) => e.texto).join(', ')}]${codigo.slice(lista.end)}`
}
