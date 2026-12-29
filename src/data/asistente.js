// Asistente de títulos: qué se valida en cada paso y a qué estado pasa el título al terminar.
// Los controles salen de chequearTitulo() (los mismos de "Chequear datos para Nación", para que no se contradigan) más
// los propios de este flujo: cursado, último año del plan y título duplicado.
import { D_TituloStep, TOTAL_MATERIAS_PLAN, analiticoDe, chequearTitulo, cursadoDe } from './mockTitulos.js'

export const PASOS = [
  { key: 'alumno', titulo: 'Alumno', comparar: 'el DNI y la partida de nacimiento' },
  { key: 'cursado', titulo: 'Cursado', comparar: 'el legajo y el libro matriz' },
  { key: 'calificaciones', titulo: 'Calificaciones', comparar: 'el libro matriz y las actas de examen' },
  { key: 'plan', titulo: 'Plan y título', comparar: 'la resolución del plan de estudios' },
  { key: 'documentacion', titulo: 'Escuela y documentación', comparar: 'los archivos adjuntos y los datos de la escuela' },
]
export const PASO_RESUMEN = PASOS.length + 1 // 0 es la selección de títulos

// Perfil del asistente. Escuela: revisa el título recién creado antes de mandarlo a la firma (HAprobarTituloEscuela,
// CREADO -> CONFECCIONADO). Dirección de Títulos: revisa lo firmado y lo deja listo para enviar a Nación.
export const PERFIL = {
  escuela: {
    estados: [D_TituloStep.CREADO],
    intro: 'Elegí los títulos creados que querés revisar antes de enviarlos a la dirección para la firma.',
    accion: 'Enviar a la dirección',
    resultado: 'enviados a la dirección para la firma',
    vacio: 'No hay títulos creados pendientes de revisión en tus escuelas.',
  },
  direccion: {
    estados: [D_TituloStep.FIRMADO, D_TituloStep.VERIFICADO],
    intro: 'Elegí los títulos firmados o verificados que querés revisar para dejarlos listos para enviar a Nación.',
    accion: 'Dejar listos para enviar',
    resultado: 'listos para enviar a Nación',
    vacio: 'No hay títulos pendientes ni verificados en tus escuelas.',
  },
}

export const ESTADO_INICIAL = { seleccion: [], paso: 0, activo: null, validados: {}, apartados: {}, resultado: null }
export const idTitulo = (r) => `${r.tituloSerie}-${r.tituloNumero}`

// Cambios que se graban en cada título al confirmar
export function cambiosAlConfirmar(row, perfil, operador) {
  const ahora = new Date()
  const ultimo = { tituloFirmaFecha: ahora, tituloUltimoApeNom: operador }
  if (perfil === 'escuela') return { ...ultimo, tituloStep: D_TituloStep.SIN_FIRMAR }
  // Un título firmado registra los dos pasos: el asistente ya hizo la verificación y el chequeo para Nación
  const verificado = row.tituloStep === D_TituloStep.FIRMADO ? { verificadoPor: operador, verificadoFecha: ahora } : {}
  return { ...ultimo, ...verificado, tituloStep: D_TituloStep.LISTO_ENVIAR, listoPor: operador, listoFecha: ahora }
}

const DE_CURSADO = ['Fecha de egreso', 'Libro matriz y folio']
const DE_PLAN = ['Título']
const mesAbsoluto = (anio, mes, meses) => anio * 12 + meses.indexOf(mes.slice(0, 3))
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

// Controles de cada paso: { [paso]: [{ label, valor, ok, msg, aviso }] }. ok = false impide validar el paso;
// aviso = true no lo impide, solo pide atención. todos = títulos de todas las escuelas, para buscar duplicados.
export function controlesDe(row, todos) {
  const a = analiticoDe(row)
  const cursado = cursadoDe(row)
  const { secciones } = chequearTitulo(row)
  const sec = (titulo) => secciones.find((s) => s.titulo === titulo).items
  const ctl = (label, valor, ok, msg) => ({ label, valor: String(valor), ok, msg: ok ? '' : msg })
  const aviso = (label, valor, msg) => ({ label, valor: String(valor), ok: true, aviso: true, msg })

  const persona = sec('Alumno')
  const doc = String(row.tituloAluDoc)
  const alumno = [
    ...persona.filter((i) => !DE_CURSADO.includes(i.label) && !DE_PLAN.includes(i.label)),
    ctl('Formato del DNI', `${doc.length} dígitos`, /^\d{7,8}$/.test(doc), 'El DNI tiene que tener 7 u 8 dígitos'),
  ]
  if (a.paisNacimiento !== 'ARGENTINA') alumno.push(aviso('Nacido en el exterior', a.paisNacimiento, 'Se envía el país en lugar de la provincia: confirmalo con el DNI'))

  const faltan = a.anios.filter((an) => !cursado.some((c) => c.anio === an.titulo)).map((an) => an.titulo.toLowerCase())
  const ultimo = cursado[cursado.length - 1]
  const cursadoItems = [
    ctl('Años cursados', `${cursado.length} de ${a.anios.length}`, faltan.length === 0, `Sin registro de cursado de ${faltan.join(', ')}`),
    // PcheckOtorgarTitulo: el curso otorga título si su año es igual a la duración de la carrera
    ctl('Último año del plan', ultimo ? `${ultimo.curso}, ciclo ${ultimo.ciclo}` : '', ultimo?.anio === a.anios.at(-1).titulo, 'El último curso no es el último año del plan: no otorga título'),
    ...persona.filter((i) => DE_CURSADO.includes(i.label)),
  ]

  const materias = a.anios.flatMap((an) => an.materias)
  const egreso = mesAbsoluto(a.egreso.anio, a.egreso.mes, MESES)
  const posteriores = materias.filter((m) => m.anio !== '' && mesAbsoluto(m.anio, m.mes, MESES) > egreso)
  const fueraDeRango = materias.filter((m) => m.nota != null && (m.nota < 1 || m.nota > 10))
  const calificaciones = [
    ...sec('Calificaciones'),
    ctl('Escala de notas', fueraDeRango.length ? `${fueraDeRango.length} fuera de escala` : 'Todas entre 1 y 10', fueraDeRango.length === 0, `Fuera de escala: ${fueraDeRango.map((m) => m.nombre).join(', ')}`),
    ctl('Fechas anteriores al egreso', posteriores.length ? `${posteriores.length} posteriores` : 'Todas', posteriores.length === 0, `Aprobadas después del egreso: ${posteriores.map((m) => m.nombre).join(', ')}`),
  ]

  const otros = todos.filter((r) => r.tituloAluID === row.tituloAluID && idTitulo(r) !== idTitulo(row))
  const aprobado = otros.find((r) => r.tituloStep === D_TituloStep.APROBADO) // PTieneTituloValidado
  const enCurso = otros.find((r) => ![D_TituloStep.APROBADO, D_TituloStep.RECHAZADO, D_TituloStep.ANULADO].includes(r.tituloStep))
  const plan = [
    ...persona.filter((i) => DE_PLAN.includes(i.label)),
    ctl('Código de plan', row.planCod, !!row.planCod, 'El título no tiene plan asignado'),
    ctl('Materias del plan', `${materias.length} de ${TOTAL_MATERIAS_PLAN}`, materias.length === TOTAL_MATERIAS_PLAN, 'El analítico no tiene todas las materias del plan'),
    ...sec('Plan y normas'),
    ctl('Título duplicado', aprobado ? `Título ${idTitulo(aprobado)}` : 'El alumno no tiene otro título legalizado', !aprobado, 'El alumno ya tiene un título legalizado'),
  ]
  if (enCurso) plan.push(aviso('Otro título en trámite', `Título ${idTitulo(enCurso)}`, 'El alumno tiene otro título en trámite: confirmá que no sea un duplicado'))

  // Antes de la firma no hay datos del firmante que controlar
  const sinFirmar = row.tituloStep === D_TituloStep.CREADO
  const documentacion = [
    ...sec('Escuela').map((i) => (i.label === 'Nombre' ? { ...i, label: 'Escuela' } : i)),
    ...(sinFirmar ? [] : sec('Firmante').map((i) => ({ ...i, label: `Firmante: ${i.label.replace(/^[A-Z](?=[a-z])/, (l) => l.toLowerCase())}` }))),
    ...sec('Documentación'),
  ]

  return { alumno, cursado: cursadoItems, calificaciones, plan, documentacion }
}

export const problemasDe = (items) => items.filter((i) => !i.ok)
