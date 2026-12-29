// Datos de ejemplo INVENTADOS. Ningún nombre, DNI ni CUE corresponde a la base real.
// Valores del dominio D_TituloStep, tomados del enumerado que serializa el grid real.
export const D_TituloStep = {
  SIN_FIRMAR: 1,
  FIRMADO: 2,
  VERIFICADO: 3,
  APROBADO: 4,
  RECHAZADO: 5,
  // ANULADO es un valor NUEVO propuesto: no existe en el dominio de la KB. Hoy PAnularTitulo deja el título
  // en RECHAZADO con TituloAnaliticoCod = '10', y por eso los anulados no se distinguen de los rechazados.
  ANULADO: 6,
  // LISTO_ENVIAR también es NUEVO (propuesto): paso intermedio entre VERIFICADO y APROBADO. Solo se llega con el
  // chequeo para Nación completo (chequearTitulo sin problemas), y es el único estado desde el que se legaliza.
  LISTO_ENVIAR: 7,
  CREADO: 9,
}

// Urgentes: máximo por escuela (CUE + anexo). Solo cuentan los títulos en trámite (firmados, verificados o listos para enviar).
export const MAX_URGENTES_POR_ESCUELA = 5
export const enTramite = (row) => [D_TituloStep.FIRMADO, D_TituloStep.VERIFICADO, D_TituloStep.LISTO_ENVIAR].includes(row.tituloStep)
export const esUrgente = (row) => !!row.tituloUrgente && enTramite(row)
export const urgentesDeEscuela = (rows, row) =>
  rows.filter((x) => x.escuelaCue === row.escuelaCue && x.escuelaAnexo === row.escuelaAnexo && esUrgente(x)).length

export const ESCUELAS = [
  { cue: '5809001', anexo: '00', nombre: 'ESCUELA DEMO 1' },
  { cue: '5809002', anexo: '00', nombre: 'CPEM 101' },
  { cue: '5809003', anexo: '04', nombre: 'BILINGUE DEMO' },
  { cue: '5809004', anexo: '00', nombre: 'EPET 99' },
  { cue: '5809005', anexo: '00', nombre: 'CPEM 202' },
  { cue: '5809006', anexo: '01', nombre: 'ESC. ARTES DEMO' },
  { cue: '5809007', anexo: '00', nombre: 'CENS 300' },
]

// Datos de la escuela que viajan en el JSON (escuela.*): EscuelaNombre, EdiDom, EdiLocaDsc, EdiCP.
const ESCUELA_DATOS = {
  5809001: { nombre: 'ESCUELA PROVINCIAL DE EJEMPLO N° 1', domicilio: 'AV. DE EJEMPLO 100', localidad: 'NEUQUÉN', cp: '8300' },
  5809002: { nombre: 'CENTRO PROVINCIAL DE ENSEÑANZA MEDIA N° 101', domicilio: 'CALLE DEMO 250', localidad: 'CUTRAL CÓ', cp: '8322' },
  5809003: { nombre: 'INSTITUTO BILINGÜE DE EJEMPLO', domicilio: 'CALLE PRUEBA 77', localidad: 'PLOTTIER', cp: '8316' },
  5809004: { nombre: 'ESCUELA PROVINCIAL DE EDUCACIÓN TÉCNICA N° 99', domicilio: 'RUTA DEMO KM 3', localidad: 'ZAPALA', cp: '8340' },
  5809005: { nombre: 'CENTRO PROVINCIAL DE ENSEÑANZA MEDIA N° 202', domicilio: 'CALLE EJEMPLO 1200', localidad: 'CENTENARIO', cp: '8309' },
  5809006: { nombre: 'ESCUELA DE ARTES DE EJEMPLO', domicilio: 'CALLE DEMO 45', localidad: 'JUNÍN DE LOS ANDES', cp: '8371' },
  5809007: { nombre: 'CENTRO DE EDUCACIÓN DE NIVEL SECUNDARIO N° 300', domicilio: 'CALLE PRUEBA 900', localidad: 'CHOS MALAL', cp: '8353' },
}

const APELLIDOS = ['GOMEZ', 'PEREZ', 'LOPEZ', 'MARTINEZ', 'SOSA', 'DIAZ', 'ROMERO', 'ALVAREZ', 'TORRES', 'RUIZ', 'MOLINA', 'SILVA', 'CASTRO', 'ORTIZ', 'ACOSTA']
const NOMBRES = ['ANA', 'LUCIA', 'MARTIN', 'SOFIA', 'JUAN PABLO', 'CAMILA', 'TOMAS', 'VALENTINA', 'MATEO', 'JULIETA', 'BRUNO', 'MARIA LAURA', 'FRANCO', 'AGUSTINA']
export const DIRECTORES = ['FERNANDEZ LAURA', 'BENITEZ CARLOS', 'NUÑEZ MARIA EUGENIA', 'ROJAS DANIEL', 'VERA SILVINA']
export const OPERADORES = ['OPERADOR DEMO UNO', 'OPERADOR DEMO DOS', 'OPERADOR DEMO TRES', 'USUARIO PRUEBA (PROD)']
const DOC_DESCRIPCIONES = ['DNI', 'Analítico', 'Partida de nacimiento', 'Constancia de egreso', 'Acta de examen']
const MOTIVOS = ['Falta firma del director', 'Datos del DNI no coinciden', 'Analítico incompleto']
const MOTIVOS_ANULACION = ['Error en las calificaciones', 'Error en los datos del alumno', 'Emitido por duplicado']
// Urgentes de ejemplo por escuela (CUE → cantidad). La 5809002 llega al máximo para probar el límite.
const URGENTES_DEMO = { 5809001: 2, 5809002: 5, 5809003: 1, 5809004: 0, 5809005: 3, 5809006: 1, 5809007: 2 }

// Pocos títulos con datos faltantes, uno por tipo, para probar el chequeo para Nación (índice de generación → faltante)
const FALTANTES_DEMO = {
  5: 'firmaApe',
  19: 'nota',
  33: 'cuit',
  48: 'provincia',
  62: 'adjuntos',
  77: 'firmaNom',
  95: 'lugarNac',
  118: 'libroFolio',
}

const PESOS_CUIT = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]

// Validación de CUIT (mock de PCheckCUIT): módulo 11 con pesos 5,4,3,2,7,6,5,4,3,2
export function cuitValido(cuit) {
  const d = String(cuit || '').replace(/\D/g, '')
  if (d.length !== 11) return false
  const suma = PESOS_CUIT.reduce((a, p, i) => a + p * Number(d[i]), 0)
  const dv = 11 - (suma % 11)
  return dv !== 10 && (dv === 11 ? 0 : dv) === Number(d[10])
}

function generarCuit(r, invalido) {
  for (;;) {
    const base = `27${20000000 + Math.floor(r() * 9000000)}`
    const suma = PESOS_CUIT.reduce((a, p, i) => a + p * Number(base[i]), 0)
    let dv = 11 - (suma % 11)
    if (dv === 10) continue
    if (dv === 11) dv = 0
    if (invalido) dv = (dv + 3) % 10
    return `${base.slice(0, 2)}-${base.slice(2)}-${dv}`
  }
}

// Generador pseudoaleatorio determinístico: los mismos datos en cada carga.
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function pick(r, arr) {
  return arr[Math.floor(r() * arr.length)]
}

function fecha(r, anio) {
  const d = new Date(anio, Math.floor(r() * 11), 1 + Math.floor(r() * 27))
  return d
}

function build() {
  const r = rng(20261214)
  const rows = []
  for (let i = 0; i < 137; i++) {
    const esc = pick(r, ESCUELAS)
    const serie = r() < 0.8 ? 2026 : 2025
    const p = r()
    let step = D_TituloStep.VERIFICADO
    if (p < 0.2) step = D_TituloStep.FIRMADO
    else if (p < 0.65) step = D_TituloStep.VERIFICADO
    else if (p < 0.88) step = D_TituloStep.APROBADO
    else step = D_TituloStep.RECHAZADO

    const fechaPrim = fecha(r, serie)
    const fechaMov = new Date(fechaPrim.getTime() + Math.floor(r() * 200) * 86400000)
    const director = pick(r, DIRECTORES)
    // Quién hizo cada paso: generador aparte para no alterar la secuencia del resto de los datos.
    const ra = rng(((i + 1) * 2654435761) % 4294967296) // semillas dispersas: consecutivas darían el mismo primer valor
    ra()
    const verificadoPor = pick(ra, OPERADORES)
    const aprobadoPor = pick(ra, OPERADORES)
    const rechazadoPor = pick(ra, OPERADORES)
    const rechazoTrasVerificar = ra() < 0.5
    const anuladoPor = pick(ra, OPERADORES)
    const motivoAnulacion = pick(ra, MOTIVOS_ANULACION)

    // Para Legalizados (APROBADO), el analítico tiene datos y un código de estado.
    let analitico = { id: '', serie: '', cod: '', desc: '', url: '' }
    if (step === D_TituloStep.APROBADO) {
      const q = r()
      const cod = q < 0.08 ? '10' : q < 0.14 ? '11' : '4'
      analitico = {
        id: String(900000 + i),
        serie: `A-${serie}-${String(10000 + i).slice(1)}`,
        cod,
        desc: cod === '10' ? 'ANULADO' : cod === '11' ? 'RECHAZADO' : 'LEGALIZADO',
        url: cod === '4' ? `https://ejemplo.invalid/analitico/${900000 + i}` : '',
      }
    }
    // Los legalizados que después se anularon (código 10) pasan al estado nuevo ANULADO
    if (analitico.cod === '10') step = D_TituloStep.ANULADO
    const legalizado = step === D_TituloStep.APROBADO || step === D_TituloStep.ANULADO

    rows.push({
      tituloSerie: serie,
      tituloNumero: 100 + Math.floor(r() * 3900),
      escuelaCue: esc.cue,
      escuelaAnexo: esc.anexo,
      escuelaNombreCorto: esc.nombre,
      tituloAluID: 10000 + Math.floor(r() * 890000),
      tituloAluApeNom: `${pick(r, APELLIDOS)} ${pick(r, APELLIDOS)} ${pick(r, NOMBRES)}`,
      tituloAluDoc: 30000000 + Math.floor(r() * 19999999),
      tituloDocumento: Math.floor(r() * 6),
      tituloRechazo: step === D_TituloStep.RECHAZADO ? pick(r, MOTIVOS) : '',
      tituloFechaPrim: fechaPrim,
      tituloDirector: director,
      tituloStep: step,
      // Se consumen los mismos valores aleatorios que antes para conservar el resto del juego de datos;
      // fecha y operador del último movimiento se recalculan abajo a partir de eventosDe().
      tituloFirmaFecha: (r(), fechaMov),
      tituloUltimoApeNom: (r() < 0.3 ? null : pick(r, OPERADORES), ''),
      verificadoPor: step === D_TituloStep.VERIFICADO || legalizado || (step === D_TituloStep.RECHAZADO && rechazoTrasVerificar) ? verificadoPor : '',
      aprobadoPor: legalizado ? aprobadoPor : '',
      rechazadoPor: step === D_TituloStep.RECHAZADO ? rechazadoPor : '',
      anuladoPor: step === D_TituloStep.ANULADO ? anuladoPor : '',
      tituloAnulacion: step === D_TituloStep.ANULADO ? motivoAnulacion : '',
      tituloUrgente: false,
      tituloAnaliticoTieneJson: r() < 0.3,
      tituloAnaliticoID: analitico.id,
      tituloAnaliticoSerie: analitico.serie,
      tituloAnaliticoCod: analitico.cod,
      tituloAnaliticoDesc: analitico.desc,
      tituloAnaliticoURL: analitico.url,
      planCod: String(100 + Math.floor(r() * 100)),
    })
  }
  rows.forEach((row, i) => {
    // Datos del firmante (mock de PbuscarFirmaTitulo para el paso FIRMADO): apellido, nombre, CUIT y cargo.
    const rf = rng(((i + 1) * 40503 + 17) % 4294967296)
    rf()
    row.faltante = FALTANTES_DEMO[i] || ''
    const [ape, ...nom] = row.tituloDirector.split(' ')
    row.firmaApe = row.faltante === 'firmaApe' ? '' : ape
    row.firmaNom = row.faltante === 'firmaNom' ? '' : nom.join(' ')
    // CUIT válido salvo en el título de prueba con dígito verificador incorrecto (lo valida PCheckCUIT)
    row.firmaCuit = generarCuit(rf, row.faltante === 'cuit')
    row.firmaCargo = 'DIRECTOR/A'
    // Todos tienen documentación salvo el título de prueba sin adjuntos
    if (row.faltante === 'adjuntos') row.tituloDocumento = 0
    else if (row.tituloDocumento === 0) row.tituloDocumento = 1 + Math.floor(rf() * 4)
    row.documentos = Array.from({ length: row.tituloDocumento }, (_, k) => ({
      nro: k + 1,
      desc: DOC_DESCRIPCIONES[k % DOC_DESCRIPCIONES.length],
      archivo: `adjunto_${row.tituloSerie}_${row.tituloNumero}_${k + 1}.pdf`,
    }))
    // Una parte de los verificados sin problemas ya está lista para enviar (generador aparte, para no alterar el resto)
    const rl = rng(((i + 1) * 69069 + 5) % 4294967296)
    rl()
    if (row.tituloStep === D_TituloStep.VERIFICADO && rl() < 0.35 && chequearTitulo(row).problemas.length === 0) {
      row.tituloStep = D_TituloStep.LISTO_ENVIAR
      row.listoPor = pick(rl, OPERADORES)
    }
    const ev = eventosDe(row)
    const ultimo = ev[ev.length - 1]
    row.tituloUltimoApeNom = ultimo.operador
    row.tituloFirmaFecha = ultimo.fecha
  })
  // Urgentes de ejemplo: los primeros títulos en trámite de cada escuela, hasta la cantidad de URGENTES_DEMO
  const marcados = {}
  rows.forEach((row) => {
    const n = marcados[row.escuelaCue] || 0
    if (enTramite(row) && n < (URGENTES_DEMO[row.escuelaCue] || 0)) {
      row.tituloUrgente = true
      marcados[row.escuelaCue] = n + 1
    }
  })
  // Rules: Order(TituloFechaPrim)
  return rows.sort((a, b) => a.tituloFechaPrim - b.tituloFechaPrim)
}


const DIA = 86400000

// Pasos del título con el usuario que realizó cada uno (mock de la tabla de firmas/historial).
// Lo usan el popup de historial y la pantalla de estadísticas por usuario.
export function eventosDe(row) {
  const base = row.tituloFechaPrim.getTime()
  const ev = [{ accion: 'FIRMADO', operador: row.tituloDirector, fecha: new Date(base) }]
  let t = base
  const sig = (n) => new Date((t += n * DIA))
  // Hora del movimiento, determinística por título y paso
  const conHora = (e, k) => {
    const d = new Date(e.fecha)
    if (d.getHours() === 0 && d.getMinutes() === 0) d.setHours(8 + ((row.tituloNumero + k * 5) % 10), (row.tituloAluID + k * 17) % 60)
    return { ...e, fecha: d }
  }
  if (row.verificadoPor) ev.push({ accion: 'VERIFICADO', operador: row.verificadoPor, fecha: row.verificadoFecha || sig(4 + (row.tituloNumero % 9)) })
  if (row.listoPor) ev.push({ accion: 'LISTO_ENVIAR', operador: row.listoPor, fecha: row.listoFecha || sig(1 + (row.tituloNumero % 4)) })
  if (row.aprobadoPor) ev.push({ accion: 'APROBADO', operador: row.aprobadoPor, fecha: row.aprobadoFecha || sig(3 + (row.tituloAluID % 11)) })
  if (row.rechazadoPor) ev.push({ accion: 'RECHAZADO', operador: row.rechazadoPor, fecha: row.rechazadoFecha || sig(2 + (row.tituloAluID % 7)) })
  if (row.anuladoPor) ev.push({ accion: 'ANULADO', operador: row.anuladoPor, fecha: row.anuladoFecha || sig(15 + (row.tituloAluID % 20)) })
  return ev.map(conHora)
}

// Mock de HWWTitulosHistorial: una entrada por firma (TituloFirmaStep, TituloFirmaTime, TituloFirmaDsc, cargo y detalle).
export function historialDe(row) {
  const firmante = [row.firmaApe, row.firmaNom].filter(Boolean).join(', ') || row.tituloDirector
  const creado = new Date(row.tituloFechaPrim.getTime() - 2 * DIA)
  creado.setHours(7, 30)
  const detalle = {
    FIRMADO: 'El director firmó el título y lo envió a la Dirección de Títulos.',
    VERIFICADO: 'La Dirección de Títulos verificó los datos del título y del analítico.',
    LISTO_ENVIAR: 'Chequeo para Nación completo: el título quedó listo para enviar.',
    APROBADO: 'Título legalizado y enviado a Nación.',
    RECHAZADO: row.tituloRechazo ? `Motivo: ${row.tituloRechazo}` : 'Título rechazado.',
    ANULADO: `Título anulado en Nación.${row.tituloAnulacion ? ` Motivo: ${row.tituloAnulacion}` : ''}`,
  }
  return [
    { paso: 'CREADO', operador: 'SISTEMA', cargo: 'Proceso automático', fecha: creado, detalle: 'Título generado a partir del egreso del alumno.' },
    ...eventosDe(row).map((e) => ({
      paso: e.accion,
      operador: e.accion === 'FIRMADO' ? firmante : e.operador,
      cargo: e.accion === 'FIRMADO' ? row.firmaCargo || 'DIRECTOR/A' : 'Dirección de Títulos',
      fecha: e.fecha,
      detalle: detalle[e.accion],
      incompleto: e.accion === 'FIRMADO' && (!row.firmaApe || !row.firmaNom),
    })),
  ]
}

export const ES_DIRECTOR = new Set(DIRECTORES)

// ---------- Analítico genérico (mock de HImprimirAnalitico) ----------
const LOCALIDADES = ['NEUQUÉN', 'CUTRAL CÓ', 'ZAPALA', 'CENTENARIO', 'PLOTTIER', 'JUNÍN DE LOS ANDES', 'CHOS MALAL']
const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']
const MES_CORTO = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const NUMEROS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']
const PLAN = [
  ['LENGUA Y LITERATURA', 'MATEMÁTICA', 'HISTORIA', 'GEOGRAFÍA', 'BIOLOGÍA', 'INGLÉS', 'EDUCACIÓN FÍSICA'],
  ['LENGUA Y LITERATURA', 'MATEMÁTICA', 'HISTORIA', 'GEOGRAFÍA', 'FÍSICO-QUÍMICA', 'INGLÉS', 'EDUCACIÓN FÍSICA'],
  ['LENGUA Y LITERATURA', 'MATEMÁTICA', 'HISTORIA', 'FORMACIÓN ÉTICA Y CIUDADANA', 'QUÍMICA', 'INGLÉS', 'EDUCACIÓN ARTÍSTICA'],
  ['LITERATURA', 'MATEMÁTICA', 'ECONOMÍA', 'FÍSICA', 'PSICOLOGÍA', 'INGLÉS', 'EDUCACIÓN FÍSICA'],
  ['LITERATURA', 'MATEMÁTICA', 'FILOSOFÍA', 'SOCIOLOGÍA', 'PROYECTO DE INVESTIGACIÓN', 'INGLÉS', 'EDUCACIÓN FÍSICA'],
]
export const TOTAL_MATERIAS_PLAN = PLAN.flat().length
const ANIOS_TXT = ['PRIMER AÑO', 'SEGUNDO AÑO', 'TERCER AÑO', 'CUARTO AÑO', 'QUINTO AÑO']
const ORIENTACIONES = ['Ciencias Sociales y Humanidades', 'Ciencias Naturales', 'Economía y Administración', 'Comunicación', 'Arte']

export const notaEnLetras = (n) => `${n} (${NUMEROS[n]})`
export function promedioEnLetras(p) {
  const ent = Math.floor(p)
  const dec = Math.round((p - ent) * 100)
  return `${p.toFixed(2)} (${NUMEROS[ent]} con ${String(dec).padStart(2, '0')}/100)`
}
const fechaLarga = (d) => ({ dia: d.getDate(), mes: MESES[d.getMonth()], anio: d.getFullYear() })

const PAISES_EXT = ['BOLIVIA', 'CHILE', 'PARAGUAY']
const PROVINCIAS = ['NEUQUÉN', 'NEUQUÉN', 'NEUQUÉN', 'RÍO NEGRO', 'MENDOZA', 'BUENOS AIRES']

// Orden de las materias dentro de cada año de cursada: por fecha de aprobación (año y mes), de menor a mayor. Con la
// misma fecha se respeta el orden del plan; las que no tienen fecha van al final.
const fechaMateria = (m) => (m.anio === '' ? Number.MAX_SAFE_INTEGER : m.anio * 12 + MES_CORTO.indexOf(m.mes))
const porFecha = (a, b) => fechaMateria(a) - fechaMateria(b)

// Datos del analítico / JSON para Nación (mock de lo que arma PTituloToJson). Unos pocos títulos tienen un
// faltante deliberado (ver FALTANTES_DEMO) para probar el chequeo.
export function analiticoDe(row) {
  const r = rng(row.tituloAluID)
  r()
  const falta = (tipo) => row.faltante === tipo
  // Egreso en diciembre del año anterior al envío (o del mismo año si se envió en diciembre):
  // la cursada, el egreso y el otorgamiento quedan en orden cronológico.
  const envio = row.tituloFechaPrim
  const egresoAnio = envio.getMonth() === 11 ? envio.getFullYear() : envio.getFullYear() - 1
  const total = PLAN.flat().length
  const huecosNota = new Set(falta('nota') ? [row.tituloNumero % total, (row.tituloNumero + 11) % total] : [])
  const huecosFecha = new Set()
  let k = 0
  const anios = PLAN.map((materias, idx) => ({
    titulo: ANIOS_TXT[idx],
    materias: materias.map((nombre) => {
      const n = k++
      const nota = 4 + Math.floor(r() * 7)
      const ultimo = idx === PLAN.length - 1
      // diciembre; en años anteriores al último, algunas en julio o en febrero siguiente (mesa de examen)
      const q = r()
      const mesIdx = ultimo || q < 0.8 ? 11 : q < 0.9 ? 1 : 6
      const anio = egresoAnio - 4 + idx + (mesIdx === 1 ? 1 : 0)
      const condicion = r() < 0.94 ? 'REGULAR' : 'LIBRE'
      const sinNota = huecosNota.has(n)
      const sinFecha = !sinNota && huecosFecha.has(n)
      return {
        nombre,
        nota: sinNota ? null : nota,
        condicion: sinNota ? '' : condicion,
        mes: sinNota || sinFecha ? '' : MES_CORTO[mesIdx],
        anio: sinNota || sinFecha ? '' : anio,
        establecimiento: 'Este Establecimiento',
      }
    }).sort(porFecha),
  }))
  const notas = anios.flatMap((a) => a.materias.map((m) => m.nota)).filter((x) => x != null)
  const promedio = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0
  const nacimiento = new Date(egresoAnio - 18, Math.floor(r() * 12), 1 + Math.floor(r() * 27))
  const egresoFecha = new Date(egresoAnio, 11, 10 + Math.floor(r() * 10))
  const egresoFechaReal = egresoFecha > envio ? envio : egresoFecha
  const esc = ESCUELA_DATOS[row.escuelaCue]
  r() // (antes: domicilio)
  pick(r, LOCALIDADES) // (antes: localidad de la escuela)
  const lugarNacimiento = pick(r, LOCALIDADES)
  const norma = `RES. DE EJEMPLO ${100 + Math.floor(r() * 800)}/20${10 + Math.floor(r() * 10)}`
  const validez = `RME DE EJEMPLO N°${100 + Math.floor(r() * 900)}/${15 + Math.floor(r() * 5)}`
  const libro = 1 + Math.floor(r() * 60)
  const folio = 1 + Math.floor(r() * 200)
  const titulo = `Bachiller con orientación en ${pick(r, ORIENTACIONES)}`

  // Lugar de nacimiento: PerPaisNacimientoCod (200 = Argentina) y PerProvNacimientoCod (99 = sin especificar)
  // Algunos alumnos nacidos en el exterior (no es un error: se envía el país en lugar de la provincia)
  const extranjero = row.tituloAluID % 23 === 0
  const pais = extranjero ? PAISES_EXT[row.tituloAluID % PAISES_EXT.length] : 'ARGENTINA'
  const provSinEspecificar = !extranjero && falta('provincia')
  const provincia = extranjero || provSinEspecificar ? '' : PROVINCIAS[row.tituloAluDoc % PROVINCIAS.length]
  const sinLibroFolio = falta('libroFolio')
  return {
    // escuela
    escuela: row.escuelaNombreCorto,
    escuelaNombre: esc.nombre,
    cue: `${row.escuelaCue}-${row.escuelaAnexo}`,
    domicilio: esc.domicilio,
    localidad: esc.localidad,
    cp: esc.cp,
    nivel: 'MEDIO',
    corresponde: 'Educación Secundaria Completa',
    // alumno
    alumno: row.tituloAluApeNom,
    tipoDoc: 'DNI',
    documento: row.tituloAluDoc,
    sexo: row.tituloAluID % 2 ? 'F' : 'M',
    lugarNacimiento: falta('lugarNac') ? '' : extranjero ? 'CIUDAD DE EJEMPLO' : lugarNacimiento,
    provinciaNacimiento: provincia,
    provinciaCod: extranjero ? null : provSinEspecificar ? 99 : 15,
    paisNacimiento: pais,
    nacimiento: fechaLarga(nacimiento),
    anios,
    promedio,
    norma,
    validez,
    libro: sinLibroFolio ? 0 : libro,
    folio: sinLibroFolio ? 0 : folio,
    titulo,
    egreso: fechaLarga(egresoFechaReal),
    otorgado: fechaLarga(row.tituloFechaPrim),
    director: row.tituloDirector,
  }
}

// Cursado del alumno, un registro por año del plan (mock de lo que muestra HViewCursado). Lo usa el asistente.
export function cursadoDe(row) {
  const a = analiticoDe(row)
  const division = 'ABCD'[row.tituloAluID % 4]
  return a.anios
    .map((an, i) => ({ ciclo: a.egreso.anio - a.anios.length + 1 + i, anio: an.titulo, curso: `${i + 1}° ${division}`, escuela: row.escuelaNombreCorto }))
    .filter((_, i) => !(row.faltante === 'cursado' && i === 2))
}

// ---------- Chequeo previo al envío a Nación ----------
// Reúne:
//   - las validaciones explícitas de SIUnEd: PTituloToJson (apellido y nombre del firmante) y
//     HAprobarTitulo 'validar' (CUIT del firmante con PCheckCUIT, título con documentación cargada);
//   - los datos que PTituloToJson carga en el JSON (escuela, alumno, normas, calificaciones):
//     GeneXus no los valida, si faltan viajan vacíos.
export const ORIGEN_SIUNED = 'Validación de SIUnEd'
export const ORIGEN_JSON = 'Dato del JSON'

export function chequearTitulo(row) {
  const a = analiticoDe(row)
  const firma = eventosDe(row).find((e) => e.accion === 'FIRMADO')
  const vacio = (v) => v == null || String(v).trim() === '' || v === 0
  const item = (label, valor, ok, msg, origen = ORIGEN_JSON) => ({ label, valor: vacio(valor) ? '' : String(valor), ok, msg: ok ? '' : msg, origen })
  const req = (label, valor, msg, origen) => item(label, valor, !vacio(valor), msg || `${label} sin cargar: viaja vacío en el JSON`, origen)
  const fecha = (f) => (f ? `${f.dia} de ${f.mes.toLowerCase()} de ${f.anio}` : '')
  const lista = (ms) => ms.map((m) => `${m.nombre} (${m.anioTxt.toLowerCase()})`).join(', ')

  const materias = a.anios.flatMap((an) => an.materias.map((m) => ({ ...m, anioTxt: an.titulo })))
  const sinNota = materias.filter((m) => m.nota == null)
  const sinFecha = materias.filter((m) => m.nota != null && m.anio === '')
  const argentino = a.paisNacimiento === 'ARGENTINA'

  const secciones = [
    {
      titulo: 'Firmante',
      fuente: 'PbuscarFirmaTitulo, paso FIRMADO',
      items: [
        req('Apellido', row.firmaApe, 'El Apellido del firmante no puede ser vacio', `${ORIGEN_SIUNED} · PTituloToJson`),
        req('Nombre', row.firmaNom, 'El Nombre del firmante no puede ser vacio', `${ORIGEN_SIUNED} · PTituloToJson`),
        vacio(row.firmaCuit)
          ? item('CUIT', '', false, 'Debe informar CUIT del director firmante', `${ORIGEN_SIUNED} · HAprobarTitulo`)
          : item('CUIT', row.firmaCuit, cuitValido(row.firmaCuit), 'CUIT del director firmante incorrecto', `${ORIGEN_SIUNED} · HAprobarTitulo`),
        req('Cargo', row.firmaCargo),
        item('Fecha de firma', firma ? firma.fecha.toLocaleDateString('es-AR') : '', !!firma, 'El título no tiene firma del director'),
      ],
    },
    {
      titulo: 'Escuela',
      fuente: 'Escuela y edificio',
      items: [
        req('Nombre', a.escuelaNombre),
        req('CUE - anexo', a.cue),
        req('Domicilio', a.domicilio),
        req('Localidad', a.localidad),
        req('Código postal', a.cp),
        item('Nivel', a.nivel, !!a.corresponde, 'El nivel no es Secundario ni Superior: "corresponde" viaja vacío'),
      ],
    },
    {
      titulo: 'Alumno',
      fuente: 'Persona y egresado',
      items: [
        req('Apellido y nombre', a.alumno),
        req('Documento', a.documento ? `${a.tipoDoc} ${a.documento}` : ''),
        req('Sexo', a.sexo),
        req('Fecha de nacimiento', fecha(a.nacimiento)),
        req('Lugar de nacimiento', a.lugarNacimiento, 'Sin localidad de nacimiento (PerLugarNac / PerLocalidadNac): viaja vacía en el JSON'),
        argentino
          ? item('Provincia de nacimiento', a.provinciaNacimiento, a.provinciaCod !== 99, 'Provincia sin especificar (código 99): el JSON se envía sin provincia')
          : item('País de nacimiento', a.paisNacimiento, true, ''),
        req('Fecha de egreso', fecha(a.egreso)),
        item('Libro matriz y folio', a.libro && a.folio ? `Libro ${a.libro} · Folio ${a.folio}` : '', !!(a.libro && a.folio), 'Sin libro matriz ni folio: viajan en 0'),
        req('Título', a.titulo, 'El plan no tiene nombre de título (PlanNomTitulo)'),
      ],
    },
    {
      titulo: 'Plan y normas',
      fuente: 'PcalcularNormas y EscuelaPlan',
      items: [req('Norma jurisdiccional', a.norma), req('Validez nacional', a.validez)],
    },
    {
      titulo: 'Calificaciones',
      fuente: "Analítico del alumno (sub 'Cargar')",
      items: [
        item('Materias con calificación', `${materias.length - sinNota.length} de ${materias.length}`, sinNota.length === 0, `Falta la calificación de ${lista(sinNota)}`),
        item('Fecha de aprobación', sinFecha.length ? `${sinFecha.length} sin fecha` : 'Todas informadas', sinFecha.length === 0, `Sin fecha de aprobación: ${lista(sinFecha)}`),
        item('Promedio general', a.promedio ? a.promedio.toFixed(2) : '', a.promedio > 0, 'Sin promedio: viaja en 0'),
      ],
    },
    {
      titulo: 'Documentación',
      fuente: 'Adjuntos del título',
      items: [
        item('Adjuntos', row.tituloDocumento ? `${row.tituloDocumento} documento(s)` : '', row.tituloDocumento > 0, 'Titulo sin Documentacion Cargada', `${ORIGEN_SIUNED} · HAprobarTitulo`),
      ],
    },
  ]
  const problemas = secciones.flatMap((sec) => sec.items.filter((i) => !i.ok))
  return { secciones, problemas, bloqueantes: problemas.filter((p) => p.origen.startsWith(ORIGEN_SIUNED)).length }
}

// Al final del módulo: build() usa eventosDe() y las constantes declaradas arriba.
const EMITIDOS = build()

// Títulos recién creados por la escuela, todavía sin enviar a la firma (estado CREADO). Solo los ve el asistente: la
// grilla y las estadísticas arrancan en FIRMADO, igual que HWWTitulos. Algunos tienen un error para probar cada paso.
const CREADOS_POR_ESCUELA = [5, 4, 3]
const FALTANTES_CREADOS = { 1: 'lugarNac', 3: 'cursado', 6: 'adjuntos', 8: 'nota' }
const CREADO_DUPLICADO = 4 // su alumno ya tiene un título legalizado
function buildCreados() {
  const r = rng(20261229)
  r()
  const escuelas = CREADOS_POR_ESCUELA.flatMap((n, i) => Array(n).fill(i))
  return escuelas.map((e, i) => {
    const esc = ESCUELAS[e]
    const faltante = FALTANTES_CREADOS[i] || ''
    const previo = i === CREADO_DUPLICADO ? EMITIDOS.find((x) => x.escuelaCue === esc.cue && x.tituloStep === D_TituloStep.APROBADO) : null
    const numero = 5001 + i
    const fechaCreado = new Date(2026, 11, 21 + (i % 5), 9, 30)
    const docs = faltante === 'adjuntos' ? 0 : 2 + Math.floor(r() * 3)
    return {
      tituloSerie: 2026,
      tituloNumero: numero,
      escuelaCue: esc.cue,
      escuelaAnexo: esc.anexo,
      escuelaNombreCorto: esc.nombre,
      tituloAluID: previo?.tituloAluID ?? 900001 + i * 37,
      tituloAluApeNom: previo?.tituloAluApeNom ?? `${pick(r, APELLIDOS)} ${pick(r, APELLIDOS)} ${pick(r, NOMBRES)}`,
      tituloAluDoc: previo?.tituloAluDoc ?? 47000000 + Math.floor(r() * 1999999),
      tituloDocumento: docs,
      documentos: Array.from({ length: docs }, (_, k) => ({ nro: k + 1, desc: DOC_DESCRIPCIONES[k], archivo: `adjunto_2026_${numero}_${k + 1}.pdf` })),
      tituloRechazo: '',
      tituloFechaPrim: fechaCreado,
      tituloDirector: DIRECTORES[e],
      tituloStep: D_TituloStep.CREADO,
      tituloFirmaFecha: fechaCreado,
      tituloUltimoApeNom: 'SISTEMA',
      verificadoPor: '',
      aprobadoPor: '',
      rechazadoPor: '',
      anuladoPor: '',
      tituloAnulacion: '',
      tituloUrgente: false,
      tituloAnaliticoTieneJson: true,
      tituloAnaliticoID: '',
      tituloAnaliticoSerie: '',
      tituloAnaliticoCod: '',
      tituloAnaliticoDesc: '',
      tituloAnaliticoURL: '',
      planCod: '120',
      faltante,
      firmaApe: '',
      firmaNom: '',
      firmaCuit: '',
      firmaCargo: '',
    }
  })
}

// Creado o confeccionado: todavía en la escuela, sin la firma del director
export const enEscuela = (row) => row.tituloStep === D_TituloStep.CREADO || row.tituloStep === D_TituloStep.SIN_FIRMAR

export const TITULOS = [...EMITIDOS, ...buildCreados()]
