// Prototipo del Web Panel HWWTitulos ("Trabajar con Titulos") de SIUNED, con el sistema visual
// de "Auditoría de Preinscripciones". La lógica sigue el objeto original de Siuned18.xml:
//   - Conditions: filtros por Serie, Estado (EtapaBuscar), Escuela, fechas, Director, Operador, DNI, adjuntos, nombre
//   - Grid1.Load: estado y acciones disponibles (Confirmar / Rechazar) según TituloStep
// Respecto del original se quitaron los botones "Verificar" y "Update fechas" y la modificación del título.
// Pedidos de la reunión de diciembre: estado ANULADO, urgentes (máx. 5 por escuela), filtro por tipo de fecha
// y orden por fecha de envío ascendente o descendente. También el estado "Listo para enviar" (entre Verificado y
// Legalizado), la descarga de título y analítico al legalizar y la restricción por escuelas asignadas.
// No hay backend: todo opera sobre datos mock en memoria.
import { useEffect, useMemo, useState } from 'react'
import { D_TituloStep, MAX_URGENTES_POR_ESCUELA, chequearTitulo, enTramite, esUrgente, urgentesDeEscuela } from '../data/mockTitulos.js'
import { descargarTituloYAnalitico } from '../data/documentosPdf.js'
import ChequeoTitulo from '../components/ChequeoTitulo.jsx'
import Analitico from '../components/Analitico.jsx'
import AnularTitulo from '../components/AnularTitulo.jsx'
import HistorialTitulo from '../components/HistorialTitulo.jsx'
import DetalleTitulo from '../components/DetalleTitulo.jsx'
import EnviarNacion from '../components/EnviarNacion.jsx'
import Modal from '../components/Modal.jsx'
import {
  IconBan,
  IconChart,
  IconCheck,
  IconDownload,
  IconEye,
  IconFlag,
  IconSend,
  IconUsers,
  IconSort,
  IconFile,
  IconHistory,
  IconClipboardCheck,
  IconX,
} from '../components/Icons.jsx'

const PAGE_ROWS = 10 // Grid1 MaxRows="10"

const ETAPAS = [
  { value: 0, label: 'Todos' },
  { value: 1, label: 'Pendientes' },
  { value: 2, label: 'Verificados' },
  { value: 6, label: 'Listos para enviar' },
  { value: 4, label: 'Legalizados' },
  { value: 3, label: 'Rechazados' },
  { value: 5, label: 'Anulados' },
]

const ETAPA_A_STEP = {
  1: [D_TituloStep.FIRMADO],
  2: [D_TituloStep.VERIFICADO],
  3: [D_TituloStep.RECHAZADO],
  4: [D_TituloStep.APROBADO],
  5: [D_TituloStep.ANULADO],
  6: [D_TituloStep.LISTO_ENVIAR],
  0: [D_TituloStep.FIRMADO, D_TituloStep.VERIFICADO, D_TituloStep.LISTO_ENVIAR, D_TituloStep.APROBADO, D_TituloStep.RECHAZADO, D_TituloStep.ANULADO],
}

// Mock de PgetProcesoDesc
const PROCESO_DESC = {
  [D_TituloStep.FIRMADO]: 'Firmado por director',
  [D_TituloStep.VERIFICADO]: 'Verificado por Títulos',
  [D_TituloStep.LISTO_ENVIAR]: 'Validado, listo para enviar a Nación',
  [D_TituloStep.APROBADO]: 'Legalizado por Títulos',
  [D_TituloStep.RECHAZADO]: 'Rechazado por Títulos',
  [D_TituloStep.ANULADO]: 'Anulado por Títulos',
}

// Fechas por las que se puede filtrar: solo envío (TituloFechaPrim) y último movimiento (TituloFecha).
// Las fechas de cada estado (verificación, legalización, rechazo, anulación) se quitaron a pedido.
const TIPOS_FECHA = [
  { value: 'envio', label: 'Envío' },
  { value: 'ultimo', label: 'Último movimiento' },
]

function fechaDeTipo(r, tipo) {
  return tipo === 'ultimo' ? r.tituloFirmaFecha : r.tituloFechaPrim
}

const claveTitulo = (r) => `${r.tituloSerie}-${r.tituloNumero}`
// Un verificado pasa a "Listo para enviar" si el chequeo para Nación no tiene problemas; recién ahí se puede legalizar.
// "Enviar a Nación" sobre un verificado hace los dos pasos juntos, con el mismo chequeo.
// (En el original, Grid1.Load habilita "Aprobar el título" directamente desde VERIFICADO.)
const puedeValidar = (r) => r.tituloStep === D_TituloStep.VERIFICADO
const puedeLegalizar = (r) => r.tituloStep === D_TituloStep.LISTO_ENVIAR
const esSeleccionable = (r) => puedeValidar(r) || puedeLegalizar(r)

function fmtDate(d) {
  if (!d) return '—'
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function isoToDate(iso, finDelDia = false) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return finDelDia ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d)
}

const INITIAL_FILTERS = {
  cicloAnio: '',
  etapaBuscar: 2,
  escuelaNombreCorto: '',
  tipoFecha: 'envio',
  fechaDesde: '',
  fechaHasta: '',
  director: '',
  operCod: '',
  aluDocNro: '',
  isAdjunto: '',
  urgente: '',
  aluApeNom: '',
}

// Event Start: arranca en Pendientes si el operador tiene escuelas asignadas y en Verificados si ve todas
export const filtrosIniciales = (asignacion) => ({ ...INITIAL_FILTERS, etapaBuscar: !asignacion || asignacion.todas ? 2 : 1 })

// Conditions del Web Panel (sin la de estado, que se aplica aparte para poder contar por estado)
function aplicarCondiciones(rows, f) {
  const ciclo = Number(f.cicloAnio) || 0
  const doc = Number(f.aluDocNro) || 0
  const desde = isoToDate(f.fechaDesde)
  const hasta = isoToDate(f.fechaHasta, true)
  const esc = f.escuelaNombreCorto.trim().toUpperCase()
  const ape = f.aluApeNom.trim().toUpperCase()
  const dir = f.director.trim().toLowerCase()
  const ope = f.operCod.trim().toLowerCase()

  return rows.filter((r) => {
    if (ciclo !== 0 && r.tituloSerie !== ciclo) return false
    if (ape && !r.tituloAluApeNom.includes(ape)) return false
    if (doc && r.tituloAluDoc !== doc) return false
    // Escuela: por nombre (contiene) o por CUE parcial (empieza con), también con el anexo: 5809001-00
    if (esc && !`${r.escuelaCue}-${r.escuelaAnexo}`.startsWith(esc) && !r.escuelaNombreCorto.includes(esc)) return false
    if (!ETAPA_A_STEP[0].includes(r.tituloStep)) return false
    if (dir && !r.tituloDirector.toLowerCase().includes(dir)) return false
    if (ope && !r.tituloUltimoApeNom.toLowerCase().includes(ope)) return false
    // Rango sobre el tipo de fecha elegido; sin esa fecha (por ejemplo, un título nunca rechazado) queda afuera
    if (desde || hasta) {
      const fecha = fechaDeTipo(r, f.tipoFecha)
      if (!fecha) return false
      if (desde && fecha < desde) return false
      if (hasta && fecha > hasta) return false
    }
    if (f.urgente === 'S' && !esUrgente(r)) return false
    if (f.urgente === 'N' && esUrgente(r)) return false
    if (f.isAdjunto === 'S' && !(r.tituloDocumento > 0)) return false
    if (f.isAdjunto === 'N' && r.tituloDocumento !== 0) return false
    return true
  })
}

// Grid1.Load: estado visible y acciones disponibles por fila. operable = false (directores): solo consulta
function cargarFila(r, operable) {
  const out = { estado: '', tono: 'gray', confirmar: null, rechazar: false, enviar: false, anular: false, descargar: false, tituloLink: r.tituloAnaliticoURL || '' }
  switch (r.tituloStep) {
    case D_TituloStep.SIN_FIRMAR:
      Object.assign(out, { estado: 'Sin firmar', tono: 'amber' })
      break
    case D_TituloStep.FIRMADO:
      Object.assign(out, {
        estado: 'Pendiente',
        tono: 'amber',
        confirmar: { tip: 'Verificar el título', pregunta: '¿Confirma que desea verificar el título?' },
        rechazar: true,
      })
      break
    case D_TituloStep.VERIFICADO:
      Object.assign(out, {
        estado: 'Verificado',
        tono: 'green',
        enviar: true,
      })
      break
    case D_TituloStep.LISTO_ENVIAR:
      // &esFirmaDigital = Si (o usuario administrador): el prototipo asume que sí
      Object.assign(out, {
        estado: 'Listo para enviar',
        tono: 'cyan',
        enviar: true,
      })
      break
    case D_TituloStep.APROBADO:
      if (r.tituloAnaliticoCod === '10') Object.assign(out, { estado: 'Anulado', tono: 'red', tituloLink: '' })
      else if (r.tituloAnaliticoCod === '11') Object.assign(out, { estado: 'Rechazado', tono: 'red', tituloLink: '' })
      else Object.assign(out, { estado: 'Legalizado', tono: 'blue', anular: true, descargar: true })
      break
    case D_TituloStep.ANULADO:
      Object.assign(out, { estado: 'Anulado', tono: 'anulado', tituloLink: '' })
      break
    case D_TituloStep.RECHAZADO:
      Object.assign(out, { estado: 'Rechazado', tono: 'red', tituloLink: '' })
      break
    default:
      break
  }
  if (!operable) Object.assign(out, { confirmar: null, rechazar: false, enviar: false, anular: false })
  return out
}

function exportarCsv(rows) {
  const head = ['Serie', 'Numero', 'CUE', 'Anexo', 'Escuela', 'ID', 'Alumno', 'Documento', 'Fecha Envio', 'Director', 'Proceso', 'Ultimo Operador']
  const lines = rows.map((r) =>
    [r.tituloSerie, r.tituloNumero, r.escuelaCue, r.escuelaAnexo, r.escuelaNombreCorto, r.tituloAluID, r.tituloAluApeNom, r.tituloAluDoc, fmtDate(r.tituloFechaPrim), r.tituloDirector, PROCESO_DESC[r.tituloStep], r.tituloUltimoApeNom]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(';'),
  )
  const blob = new Blob(['﻿' + [head.join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Titulos_mock.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

const STAT_CARDS = [
  { etapa: 0, label: 'Total', tono: 'neutral' },
  { etapa: 1, label: 'Pendientes', tono: 'amber' },
  { etapa: 2, label: 'Verificados', tono: 'green' },
  { etapa: 6, label: 'Listos para enviar', tono: 'cyan' },
  { etapa: 4, label: 'Legalizados', tono: 'blue' },
  { etapa: 3, label: 'Rechazados', tono: 'red' },
  { etapa: 5, label: 'Anulados', tono: 'gray' },
]

// data / f se reciben de App para conservarlos al navegar a Estadísticas y volver. data ya viene limitada a las
// escuelas asignadas al usuario; setData actúa sobre el conjunto completo.
export default function HWWTitulos({ data, setData, f, setF, operador, operable, admin, sinEscuelas, onAsistente }) {
  const [currentPage, setCurrentPage] = useState(1)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(null)
  // Orden por fecha de envío: descendente (más reciente primero) por defecto; el original usa Order(TituloFechaPrim)
  const [ordenFecha, setOrdenFecha] = useState(-1)
  // Títulos marcados para validar o enviar a legalizar en lote (claves serie-número); se conserva al cambiar de página
  const [seleccion, setSeleccion] = useState(() => new Set())

  // AUTO_REFRESH = VARS_CHANGE: la grilla se refresca al cambiar cualquier filtro.
  // Al cambiar un filtro se vacía la selección, para no enviar títulos que ya no se ven.
  const set = (k) => (v) => {
    setF((prev) => ({ ...prev, [k]: v }))
    setCurrentPage(1)
    setSeleccion(new Set())
  }

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const base = useMemo(() => aplicarCondiciones(data, f), [data, f])
  const counts = useMemo(() => {
    const c = { 0: base.length }
    for (const etapa of [1, 2, 3, 4, 5, 6]) c[etapa] = base.filter((r) => ETAPA_A_STEP[etapa].includes(r.tituloStep)).length
    return c
  }, [base])

  const rows = useMemo(() => {
    const filtered = base.filter((r) => ETAPA_A_STEP[f.etapaBuscar].includes(r.tituloStep))
    return filtered.sort((a, b) => ordenFecha * (a.tituloFechaPrim - b.tituloFechaPrim))
  }, [base, f.etapaBuscar, ordenFecha])

  // Series (períodos) presentes en la selección actual, para el texto sobre los indicadores
  const seriesVisibles = useMemo(() => [...new Set(base.map((r) => r.tituloSerie))].sort((a, b) => b - a), [base])
  const seriesDisponibles = useMemo(() => [...new Set(data.map((r) => r.tituloSerie))].sort((a, b) => b - a), [data])

  const chips = useMemo(() => {
    const conAdj = rows.filter((r) => r.tituloDocumento > 0).length
    const series = {}
    rows.forEach((r) => (series[r.tituloSerie] = (series[r.tituloSerie] || 0) + 1))
    return [
      ...Object.keys(series)
        .sort()
        .reverse()
        .map((s) => ({ label: `Serie ${s}`, value: series[s] })),
      { label: 'Con adjuntos', value: conAdj },
      { label: 'Sin adjuntos', value: rows.length - conAdj },
      { label: 'Analítico con JSON', value: rows.filter((r) => r.tituloAnaliticoTieneJson).length },
      { label: 'Urgentes', value: rows.filter(esUrgente).length },
    ]
  }, [rows])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_ROWS))
  const page = Math.min(currentPage, pageCount)
  const pageRows = rows.slice((page - 1) * PAGE_ROWS, page * PAGE_ROWS)

  // Selección en lote: solo cuenta lo que sigue visible y verificado (para validar) o listo para enviar (para legalizar)
  const seleccionables = useMemo(() => (operable ? rows.filter(esSeleccionable) : []), [rows, operable])
  const seleccionados = useMemo(() => seleccionables.filter((r) => seleccion.has(claveTitulo(r))), [seleccionables, seleccion])
  const aValidar = seleccionados.filter(puedeValidar)
  const aLegalizar = seleccionados.filter(puedeLegalizar)
  const seleccionablesPagina = operable ? pageRows.filter(esSeleccionable) : []
  const paginaCompleta = seleccionablesPagina.length > 0 && seleccionablesPagina.every((r) => seleccion.has(claveTitulo(r)))
  const paginaParcial = !paginaCompleta && seleccionablesPagina.some((r) => seleccion.has(claveTitulo(r)))

  const toggleSeleccion = (r) =>
    setSeleccion((prev) => {
      const next = new Set(prev)
      const k = claveTitulo(r)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })

  const toggleSeleccionPagina = () =>
    setSeleccion((prev) => {
      const next = new Set(prev)
      seleccionablesPagina.forEach((r) => (paginaCompleta ? next.delete(claveTitulo(r)) : next.add(claveTitulo(r))))
      return next
    })

  // Registra el paso con el usuario actual (alimenta también la pantalla de estadísticas)
  const actualizarStep = (row, step, extra = {}) => {
    const ahora = new Date()
    const actor = {
      [D_TituloStep.VERIFICADO]: { verificadoPor: operador, verificadoFecha: ahora },
      [D_TituloStep.LISTO_ENVIAR]: { listoPor: operador, listoFecha: ahora },
      [D_TituloStep.APROBADO]: { aprobadoPor: operador, aprobadoFecha: ahora },
      [D_TituloStep.RECHAZADO]: { rechazadoPor: operador, rechazadoFecha: ahora },
      [D_TituloStep.ANULADO]: { anuladoPor: operador, anuladoFecha: ahora },
    }[step]
    // Al salir del trámite (legalizado, rechazado, anulado) el título deja de ser urgente
    const urgente = enTramite({ tituloStep: step }) ? row.tituloUrgente : false
    setData((all) =>
      all.map((r) =>
        r === row
          ? { ...r, tituloStep: step, tituloFirmaFecha: ahora, tituloUltimoApeNom: operador, tituloUrgente: urgente, ...actor, ...extra }
          : r,
      ),
    )
  }

  const onUrgente = (row) => {
    const id = `${row.tituloSerie}-${row.tituloNumero}`
    if (row.tituloUrgente) {
      setData((all) => all.map((r) => (r === row ? { ...r, tituloUrgente: false } : r)))
      setToast(`Título ${id}: se quitó la marca de urgente.`)
      return
    }
    if (urgentesDeEscuela(data, row) >= MAX_URGENTES_POR_ESCUELA) {
      info(
        'Límite de urgentes',
        `La escuela ${row.escuelaNombreCorto} (CUE ${row.escuelaCue}-${row.escuelaAnexo}) ya tiene ${MAX_URGENTES_POR_ESCUELA} títulos urgentes en trámite. Para marcar este, primero hay que quitar la marca de alguno de ellos (filtro Urgentes = Sí).`,
      )
      return
    }
    setData((all) => all.map((r) => (r === row ? { ...r, tituloUrgente: true } : r)))
    setToast(`Título ${id} marcado como urgente.`)
  }

  // PAnularTitulo (propuesto): pasa a ANULADO en lugar de RECHAZADO con TituloAnaliticoCod = '10'
  const onAnular = (row, motivo) => {
    actualizarStep(row, D_TituloStep.ANULADO, {
      tituloAnulacion: motivo,
      tituloAnaliticoCod: '10',
      tituloAnaliticoDesc: 'ANULADO',
      tituloAnaliticoURL: '',
    })
    setModal(null)
    setToast(`Título ${row.tituloSerie}-${row.tituloNumero} anulado (simulado).`)
  }

  // Al legalizar se genera el título: se descargan el título y el analítico. Si la descarga falla, la legalización queda
  // hecha y los documentos se pueden volver a bajar desde la fila.
  const descargar = async (filas) => {
    try {
      await descargarTituloYAnalitico(filas)
    } catch (e) {
      console.error(e)
      info('Descarga', 'No se pudieron generar los PDF. Los títulos legalizados tienen el botón "Descargar título y analítico" para reintentar.')
    }
  }

  // Pendientes: verificar. Los verificados y los listos para enviar se resuelven desde la vista del PDF (onEnviar / onRechazar)
  const onConfirmar = (row, pregunta) => {
    if (!window.confirm(pregunta)) return
    actualizarStep(row, D_TituloStep.VERIFICADO)
    setToast(`Título ${row.tituloSerie}-${row.tituloNumero} verificado (simulado).`)
  }

  // HAprobarTitulo(&EscuelaCue, &EscuelaAnexo, TituloSerie, TituloNumero, Mensaje). Un verificado registra también el
  // paso Listo para enviar, porque el chequeo se cumple en el mismo momento.
  const onEnviar = (row) => {
    if (chequearTitulo(row).problemas.length > 0) return
    const datos = datosLegalizacion(row)
    const paso = puedeValidar(row) ? { listoPor: operador, listoFecha: new Date() } : {}
    actualizarStep(row, D_TituloStep.APROBADO, { ...datos, ...paso })
    setModal(null)
    setToast(`Título ${row.tituloSerie}-${row.tituloNumero} enviado a Nación y legalizado (simulado). Se descargan el título y el analítico.`)
    descargar([{ ...row, ...datos }])
  }

  // Lo que devuelve Nación al legalizar (simulado)
  const datosLegalizacion = (row) => ({
    tituloAnaliticoID: String(990000 + row.tituloNumero),
    tituloAnaliticoSerie: `A-${row.tituloSerie}-${row.tituloNumero}`,
    tituloAnaliticoCod: '4',
    tituloAnaliticoDesc: 'LEGALIZADO',
  })

  // Validación en lote: pasan a Listo para enviar los que no tienen problemas; el resto queda Verificado y se informa
  const onValidarSeleccionados = () => {
    const chequeados = aValidar.map((r) => ({ r, problemas: chequearTitulo(r).problemas }))
    const ok = new Set(chequeados.filter((c) => c.problemas.length === 0).map((c) => claveTitulo(c.r)))
    const conProblemas = chequeados.filter((c) => c.problemas.length > 0)
    const ahora = new Date()
    setData((all) =>
      all.map((r) =>
        ok.has(claveTitulo(r)) && puedeValidar(r)
          ? { ...r, tituloStep: D_TituloStep.LISTO_ENVIAR, tituloFirmaFecha: ahora, tituloUltimoApeNom: operador, listoPor: operador, listoFecha: ahora }
          : r,
      ),
    )
    setSeleccion(new Set())
    if (ok.size > 0) setToast(ok.size === 1 ? '1 título listo para enviar (simulado).' : `${ok.size} títulos listos para enviar (simulado).`)
    if (conProblemas.length > 0) setModal({ tipo: 'validacion', ok: ok.size, conProblemas })
  }

  // Envío a legalizar en lote: el paso LISTO_ENVIAR -> APROBADO (HAprobarTitulo), aplicado a cada título marcado
  const onLegalizarSeleccionados = () => {
    const n = aLegalizar.length
    if (n === 0) return
    if (!window.confirm(`¿Confirma que desea enviar a legalizar ${n === 1 ? 'el título seleccionado' : `los ${n} títulos seleccionados`}? Se descargarán los títulos y los analíticos.`)) return
    const claves = new Set(aLegalizar.map(claveTitulo))
    const ahora = new Date()
    setData((all) =>
      all.map((r) =>
        claves.has(claveTitulo(r)) && puedeLegalizar(r)
          ? {
              ...r,
              tituloStep: D_TituloStep.APROBADO,
              tituloFirmaFecha: ahora,
              tituloUltimoApeNom: operador,
              aprobadoPor: operador,
              aprobadoFecha: ahora,
              tituloUrgente: false, // al legalizar deja de ser urgente
              ...datosLegalizacion(r),
            }
          : r,
      ),
    )
    setSeleccion(new Set())
    setToast(n === 1 ? '1 título enviado a legalizar (simulado).' : `${n} títulos enviados a legalizar (simulado).`)
    descargar(aLegalizar.map((r) => ({ ...r, ...datosLegalizacion(r) })))
  }

  const onRechazar = (row) => {
    // HRechazarTitulo(&EscuelaCue, &EscuelaAnexo, TituloSerie, TituloNumero, TituloRechazo)
    const motivo = window.prompt('Motivo del rechazo', row.tituloRechazo || '')
    if (motivo === null) return
    actualizarStep(row, D_TituloStep.RECHAZADO, { tituloRechazo: motivo })
    setModal(null)
    setToast(`Título ${row.tituloSerie}-${row.tituloNumero} rechazado (simulado).`)
  }

  const info = (titulo, texto) => setModal({ tipo: 'info', titulo, texto })

  const serieTxt = Number(f.cicloAnio) ? `Serie ${f.cicloAnio}` : 'Todas las series'
  const listaSeries = (xs) => (xs.length <= 1 ? String(xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`)
  const etapaTxt = ETAPAS.find((e) => e.value === f.etapaBuscar)?.label

  return (
    <>
      {/* ---------- Resumen ---------- */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Títulos</h2>
            <p className="card-sub">
              {serieTxt} · Estado: {etapaTxt}
            </p>
          </div>
          <div className="total">
            <div className="total-num">{rows.length}</div>
            <div className="total-label">títulos en la selección</div>
            <div className="head-actions">
              {onAsistente && (
                <a className="btn-pill btn-asistente" href="#/asistente">
                  <IconClipboardCheck /> Asistente de títulos
                </a>
              )}
              {admin && (
                <a className="btn-pill" href="#/usuarios">
                  <IconUsers /> Usuarios y escuelas
                </a>
              )}
              {operable && (
                <button type="button" className="btn-pill" onClick={() => setModal({ tipo: 'anular', row: null })}>
                  <IconBan /> Anular título
                </button>
              )}
              <button type="button" className="btn-pill" onClick={() => exportarCsv(rows)}>
                <IconDownload /> Descargar Excel
              </button>
              <a className="btn-pill" href="#/estadisticas-escuelas">
                <IconChart /> Estadísticas por escuela
              </a>
              <a className="btn-pill btn-primary" href="#/estadisticas">
                <IconChart /> Estadísticas por usuario
              </a>
            </div>
          </div>
        </div>

        <p className="periodos">
          {seriesVisibles.length === 0 ? (
            sinEscuelas ? 'No tenés escuelas asignadas. Pedile al administrador que te asigne al menos una.' : 'No hay títulos para los filtros aplicados.'
          ) : (
            <>
              {seriesVisibles.length === 1 ? 'Período visualizado: ' : 'Períodos visualizados: '}
              <b>Serie {listaSeries(seriesVisibles)}</b>
              {!Number(f.cicloAnio) && seriesVisibles.length > 1 && <span className="periodos-nota"> (sin filtro de serie)</span>}
            </>
          )}
        </p>

        <div className="stats">
          {STAT_CARDS.map((s) => (
            <button
              key={s.etapa}
              type="button"
              className={`stat stat-${s.tono} ${f.etapaBuscar === s.etapa ? 'active' : ''}`}
              onClick={() => set('etapaBuscar')(s.etapa)}
              title={`Ver ${s.label.toLowerCase()}`}
            >
              <div className="stat-label">{s.label}</div>
              <div className="stat-num">{counts[s.etapa]}</div>
            </button>
          ))}
        </div>

        <div className="chips">
          {chips.map((c) => (
            <span key={c.label} className="chip">
              {c.label}: <b>{c.value}</b>
            </span>
          ))}
        </div>
      </section>

      {/* ---------- Filtros ---------- */}
      <section className="card">
        <div className="filters">
          <label className="field">
            Serie
            <select className="campo" value={f.cicloAnio} onChange={(e) => set('cicloAnio')(e.target.value)}>
              <option value="">Todas</option>
              {seriesDisponibles.map((s) => (
                <option key={s} value={String(s)}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Estado
            <select className="campo" value={f.etapaBuscar} onChange={(e) => set('etapaBuscar')(Number(e.target.value))}>
              {ETAPAS.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field span-2">
            Escuela (nombre o CUE)
            <input className="campo" maxLength={30} value={f.escuelaNombreCorto} onChange={(e) => set('escuelaNombreCorto')(e.target.value)} />
          </label>
          <label className="field">
            Filtrar por fecha de
            <select className="campo" value={f.tipoFecha} onChange={(e) => set('tipoFecha')(e.target.value)}>
              {TIPOS_FECHA.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Desde
            <input type="date" className="campo" value={f.fechaDesde} onChange={(e) => set('fechaDesde')(e.target.value)} />
          </label>
          <label className="field">
            Hasta
            <input type="date" className="campo" value={f.fechaHasta} onChange={(e) => set('fechaHasta')(e.target.value)} />
          </label>
          <label className="field">
            DNI
            <input className="campo" inputMode="numeric" maxLength={8} value={f.aluDocNro} onChange={(e) => set('aluDocNro')(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className="field">
            Urgentes
            <select className="campo" value={f.urgente} onChange={(e) => set('urgente')(e.target.value)}>
              <option value="">Todos</option>
              <option value="S">Sí</option>
              <option value="N">No</option>
            </select>
          </label>
          <label className="field">
            Tiene adjuntos
            <select className="campo" value={f.isAdjunto} onChange={(e) => set('isAdjunto')(e.target.value)}>
              <option value="">Todos</option>
              <option value="S">Sí</option>
              <option value="N">No</option>
            </select>
          </label>
          <label className="field span-2">
            Apellido / nombre
            <input className="campo" maxLength={50} value={f.aluApeNom} onChange={(e) => set('aluApeNom')(e.target.value.toUpperCase())} />
          </label>
          <label className="field span-2">
            Director
            <input className="campo" maxLength={20} value={f.director} onChange={(e) => set('director')(e.target.value)} />
          </label>
          <label className="field span-2">
            Último operador
            <input className="campo" maxLength={60} value={f.operCod} onChange={(e) => set('operCod')(e.target.value)} />
          </label>
        </div>
        <div className="filters-foot">
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setF({ ...INITIAL_FILTERS, etapaBuscar: 0 })
              setCurrentPage(1)
              setSeleccion(new Set())
            }}
          >
            Limpiar filtros
          </button>
        </div>
      </section>

      {/* ---------- Validación y envío a legalizar en lote ---------- */}
      {seleccionables.length > 0 && (
        <div className={`bulk-bar ${seleccionados.length ? 'activa' : ''}`}>
          <span>
            {seleccionados.length === 0
              ? 'Marcá títulos verificados para validarlos, o listos para enviar para legalizarlos.'
              : `${seleccionados.length} ${seleccionados.length === 1 ? 'título seleccionado' : 'títulos seleccionados'}`}
          </span>
          <div className="bulk-btns">
            {seleccionados.length < seleccionables.length && (
              <button type="button" className="btn-link" onClick={() => setSeleccion(new Set(seleccionables.map(claveTitulo)))}>
                Seleccionar los {seleccionables.length} del filtro
              </button>
            )}
            {seleccionados.length > 0 && (
              <button type="button" className="btn-link" onClick={() => setSeleccion(new Set())}>
                Quitar selección
              </button>
            )}
            <button type="button" className="btn-pill" disabled={aValidar.length === 0} onClick={() => onAsistente(aValidar.map(claveTitulo))}>
              <IconEye /> Revisar con el asistente{aValidar.length ? ` (${aValidar.length})` : ''}
            </button>
            <button type="button" className="btn-pill" disabled={aValidar.length === 0} onClick={onValidarSeleccionados}>
              <IconClipboardCheck /> Validar y pasar a Listo{aValidar.length ? ` (${aValidar.length})` : ''}
            </button>
            <button type="button" className="btn-pill btn-primary" disabled={aLegalizar.length === 0} onClick={onLegalizarSeleccionados}>
              <IconSend /> Enviar a legalizar{aLegalizar.length ? ` (${aLegalizar.length})` : ''}
            </button>
          </div>
        </div>
      )}

      {/* ---------- Grilla ---------- */}
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th className="col-sel">
                <input
                  type="checkbox"
                  aria-label="Seleccionar los verificados y listos para enviar de esta página"
                  title="Seleccionar los verificados y listos para enviar de esta página"
                  disabled={seleccionablesPagina.length === 0}
                  checked={paginaCompleta}
                  ref={(el) => el && (el.indeterminate = paginaParcial)}
                  onChange={toggleSeleccionPagina}
                />
              </th>
              <th>N.º</th>
              <th
                className="sortable sorted"
                onClick={() => {
                  setOrdenFecha((o) => -o)
                  setCurrentPage(1)
                }}
                title={ordenFecha < 0 ? 'Más reciente primero (clic para invertir)' : 'Más antiguo primero (clic para invertir)'}
              >
                Fecha envío
                <span className="sort">
                  <IconSort dir={ordenFecha} />
                </span>
              </th>
              <th>Estudiante</th>
              <th>Escuela</th>
              <th>Director</th>
              <th className="num">
                Adjuntos
              </th>
              <th>Estado</th>
              <th>Último movimiento</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={10} className="empty">
                  No hay títulos que coincidan con los filtros.
                </td>
              </tr>
            )}
            {pageRows.map((r) => {
              const ld = cargarFila(r, operable)
              const id = `${r.tituloSerie}-${r.tituloNumero}`
              return (
                <tr key={`${id}-${r.escuelaCue}-${r.tituloAluID}`} className={operable && seleccion.has(id) && esSeleccionable(r) ? 'seleccionada' : ''}>
                  <td className="col-sel">
                    {operable && esSeleccionable(r) && (
                      <input
                        type="checkbox"
                        aria-label={`Seleccionar el título ${id}`}
                        checked={seleccion.has(id)}
                        onChange={() => toggleSeleccion(r)}
                      />
                    )}
                  </td>
                  <td className="nowrap">
                    <div>{r.tituloNumero}</div>
                    <div className="muted">Serie {r.tituloSerie}</div>
                  </td>
                  <td className="nowrap">{fmtDate(r.tituloFechaPrim)}</td>
                  <td className="w-estudiante">
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        info('Cursado', `Aquí se abre HViewCursado (pestaña Analítico) para ${r.tituloAluApeNom}. No implementado en el prototipo.`)
                      }}
                    >
                      {r.tituloAluApeNom}
                    </a>
                    <div className="muted">
                      DNI {r.tituloAluDoc} · ID {r.tituloAluID}
                    </div>
                  </td>
                  <td className="w-escuela">
                    {r.escuelaNombreCorto}
                    <div className="muted nowrap">
                      CUE {r.escuelaCue}-{r.escuelaAnexo}
                    </div>
                  </td>
                  <td className="w-director">{r.tituloDirector}</td>
                  <td className="num">{r.tituloDocumento || '—'}</td>
                  <td style={{ minWidth: 120 }}>
                    <div className="badges">
                      <span className={`badge badge-${ld.tono}`}>{ld.estado}</span>
                      {esUrgente(r) && <span className="badge badge-urgente">Urgente</span>}
                      {r.tituloRechazo && r.tituloStep === D_TituloStep.RECHAZADO && (
                        <span className="badge badge-purple">{r.tituloRechazo}</span>
                      )}
                      {r.tituloAnulacion && r.tituloStep === D_TituloStep.ANULADO && (
                        <span className="badge badge-purple">{r.tituloAnulacion}</span>
                      )}
                    </div>
                    <div className="muted">{PROCESO_DESC[r.tituloStep]}</div>
                  </td>
                  <td style={{ minWidth: 120 }}>
                    <span className="nowrap">{fmtDate(r.tituloFirmaFecha)}</span>
                    <div className="muted">{r.tituloUltimoApeNom}</div>
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Ver más"
                        aria-label="Ver más"
                        onClick={() => setModal({ tipo: 'detalle', row: r })}
                      >
                        <IconEye />
                      </button>
                      {operable && enTramite(r) && (
                        <button
                          type="button"
                          className={`icon-btn ${r.tituloUrgente ? 'urgente' : ''}`}
                          title={
                            r.tituloUrgente
                              ? 'Quitar la marca de urgente'
                              : `Marcar como urgente (${urgentesDeEscuela(data, r)} de ${MAX_URGENTES_POR_ESCUELA} en la escuela)`
                          }
                          aria-pressed={!!r.tituloUrgente}
                          onClick={() => onUrgente(r)}
                        >
                          <IconFlag filled={!!r.tituloUrgente} />
                        </button>
                      )}
                      <button type="button" className="icon-btn" title="Historial de firmas" onClick={() => setModal({ tipo: 'historial', row: r })}>
                        <IconHistory />
                      </button>
                      <button type="button" className="icon-btn" title="Chequear datos para Nación" onClick={() => setModal({ tipo: 'chequeo', row: r })}>
                        <IconClipboardCheck />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Ver analítico"
                        onClick={() => setModal({ tipo: 'analitico', row: r })}
                      >
                        <IconFile />
                      </button>
                      {ld.descargar && (
                        <button type="button" className="icon-btn" title="Descargar título y analítico" onClick={() => descargar([r])}>
                          <IconDownload />
                        </button>
                      )}
                      {ld.enviar && (
                        <button
                          type="button"
                          className="btn-pill btn-enviar"
                          title="Ver el PDF y enviar o rechazar el título"
                          onClick={() => setModal({ tipo: 'enviar', row: r })}
                        >
                          <IconSend /> Enviar a Nación
                        </button>
                      )}
                      {ld.confirmar && (
                        <button type="button" className="icon-btn ok" title={ld.confirmar.tip} onClick={() => onConfirmar(r, ld.confirmar.pregunta)}>
                          <IconCheck />
                        </button>
                      )}
                      {ld.rechazar && (
                        <button type="button" className="icon-btn ko" title="Rechazar el título" onClick={() => onRechazar(r)}>
                          <IconX />
                        </button>
                      )}
                      {ld.anular && (
                        <button type="button" className="icon-btn ko" title="Anular el título" onClick={() => setModal({ tipo: 'anular', row: r })}>
                          <IconBan />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="pager">
        <span>
          Página {page} de {pageCount} — {rows.length} en total
        </span>
        <div className="pager-btns">
          <button type="button" className="btn-pill" disabled={page <= 1} onClick={() => setCurrentPage(page - 1)}>
            Anterior
          </button>
          <button type="button" className="btn-pill" disabled={page >= pageCount} onClick={() => setCurrentPage(page + 1)}>
            Siguiente
          </button>
        </div>
      </div>

      {toast && (
        <div className="toast" onClick={() => setToast('')}>
          {toast}
        </div>
      )}

      {modal?.tipo === 'historial' && (
        <Modal title={`Historial de firmas · Título ${modal.row.tituloSerie}-${modal.row.tituloNumero}`} onClose={() => setModal(null)}>
          <HistorialTitulo row={modal.row} />
        </Modal>
      )}

      {modal?.tipo === 'chequeo' && <ChequeoTitulo row={modal.row} onClose={() => setModal(null)} />}

      {modal?.tipo === 'enviar' && (
        <EnviarNacion row={modal.row} onClose={() => setModal(null)} onEnviar={onEnviar} onRechazar={onRechazar} />
      )}

      {modal?.tipo === 'anular' && <AnularTitulo data={data} row={modal.row} onClose={() => setModal(null)} onAnular={onAnular} />}

      {modal?.tipo === 'detalle' && (
        <DetalleTitulo
          row={modal.row}
          ld={cargarFila(modal.row, operable)}
          proceso={PROCESO_DESC[modal.row.tituloStep]}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.tipo === 'analitico' &&<Analitico row={modal.row} onClose={() => setModal(null)} />}

      {modal?.tipo === 'validacion' && (
        <Modal title="Resultado de la validación" onClose={() => setModal(null)}>
          <p className="hist-resumen">
            Pasaron a Listo para enviar: <b>{modal.ok}</b>. Siguen Verificados por tener datos con problemas: <b>{modal.conProblemas.length}</b>.
          </p>
          <ul className="val-lista">
            {modal.conProblemas.map(({ r, problemas }) => (
              <li key={claveTitulo(r)}>
                <b>
                  {claveTitulo(r)} · {r.tituloAluApeNom}
                </b>
                {problemas.map((p) => (
                  <div key={p.label} className="falta">
                    {p.msg}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {modal?.tipo === 'info' && (
        <Modal title={modal.titulo} onClose={() => setModal(null)}>
          {modal.texto}
        </Modal>
      )}
    </>
  )
}
