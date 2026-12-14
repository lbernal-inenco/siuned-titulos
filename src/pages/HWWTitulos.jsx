// Prototipo del Web Panel HWWTitulos ("Trabajar con Titulos") de SIUNED, con el sistema visual
// de "Auditoría de Preinscripciones". La lógica sigue el objeto original de Siuned18.xml:
//   - Conditions: filtros por Serie, Estado (EtapaBuscar), Escuela, fechas, Director, Operador, DNI, adjuntos, nombre
//   - Grid1.Load: estado y acciones disponibles (Confirmar / Rechazar) según TituloStep
// Respecto del original se quitaron los botones "Verificar" y "Update fechas".
// No hay backend: todo opera sobre datos mock en memoria.
import { useEffect, useMemo, useState } from 'react'
import { D_TituloStep } from '../data/mockTitulos.js'
import ChequeoTitulo from '../components/ChequeoTitulo.jsx'
import Analitico from '../components/Analitico.jsx'
import EditarTitulo from '../components/EditarTitulo.jsx'
import HistorialTitulo from '../components/HistorialTitulo.jsx'
import Modal from '../components/Modal.jsx'
import {
  IconBan,
  IconChart,
  IconCheck,
  IconDownload,
  IconEdit,
  IconFile,
  IconHistory,
  IconSort,
  IconClipboardCheck,
  IconX,
} from '../components/Icons.jsx'

const PAGE_ROWS = 10 // Grid1 MaxRows="10"

const ETAPAS = [
  { value: 0, label: 'Todos' },
  { value: 1, label: 'Pendientes' },
  { value: 2, label: 'Verificados' },
  { value: 4, label: 'Legalizados' },
  { value: 3, label: 'Rechazados' },
]

const ETAPA_A_STEP = {
  1: [D_TituloStep.FIRMADO],
  2: [D_TituloStep.VERIFICADO],
  3: [D_TituloStep.RECHAZADO],
  4: [D_TituloStep.APROBADO],
  0: [D_TituloStep.FIRMADO, D_TituloStep.VERIFICADO, D_TituloStep.APROBADO, D_TituloStep.RECHAZADO],
}

// Mock de PgetProcesoDesc
const PROCESO_DESC = {
  [D_TituloStep.FIRMADO]: 'Firmado por director',
  [D_TituloStep.VERIFICADO]: 'Verificado por Títulos',
  [D_TituloStep.APROBADO]: 'Legalizado por Títulos',
  [D_TituloStep.RECHAZADO]: 'Rechazado por Títulos',
}

function fmtDate(d) {
  if (!d) return '—'
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function isoToDate(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const INITIAL_FILTERS = {
  cicloAnio: '',
  etapaBuscar: 2, // Event Start: &EtapaBuscar = 2 cuando el operador no tiene escuelas asignadas
  escuelaNombreCorto: '',
  fechaDesde: '',
  fechaHasta: '',
  director: '',
  operCod: '',
  aluDocNro: '',
  isAdjunto: '',
  aluApeNom: '',
}

// Conditions del Web Panel (sin la de estado, que se aplica aparte para poder contar por estado)
function aplicarCondiciones(rows, f) {
  const ciclo = Number(f.cicloAnio) || 0
  const doc = Number(f.aluDocNro) || 0
  const desde = isoToDate(f.fechaDesde)
  const hasta = isoToDate(f.fechaHasta)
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
    if (desde && r.tituloFechaPrim < desde) return false
    if (hasta && r.tituloFechaPrim > hasta) return false
    if (f.isAdjunto === 'S' && !(r.tituloDocumento > 0)) return false
    if (f.isAdjunto === 'N' && r.tituloDocumento !== 0) return false
    return true
  })
}

// Grid1.Load: estado visible y acciones disponibles por fila
function cargarFila(r) {
  const out = { estado: '', tono: 'gray', confirmar: null, rechazar: false, tituloLink: r.tituloAnaliticoURL || '' }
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
      // &esFirmaDigital = Si (o usuario administrador): el prototipo asume que sí
      Object.assign(out, {
        estado: 'Verificado',
        tono: 'green',
        confirmar: { tip: 'Aprobar el título', pregunta: '¿Confirma que desea aprobar el título?' },
        rechazar: true,
      })
      break
    case D_TituloStep.APROBADO:
      if (r.tituloAnaliticoCod === '10') Object.assign(out, { estado: 'Anulado', tono: 'red', tituloLink: '' })
      else if (r.tituloAnaliticoCod === '11') Object.assign(out, { estado: 'Rechazado', tono: 'red', tituloLink: '' })
      else Object.assign(out, { estado: 'Legalizado', tono: 'blue' })
      break
    case D_TituloStep.RECHAZADO:
      Object.assign(out, { estado: 'Rechazado', tono: 'red', tituloLink: '' })
      break
    default:
      break
  }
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
  { etapa: 4, label: 'Legalizados', tono: 'blue' },
  { etapa: 3, label: 'Rechazados', tono: 'red' },
]

const SORTERS = {
  numero: (r) => r.tituloSerie * 100000 + r.tituloNumero,
  fecha: (r) => r.tituloFechaPrim.getTime(),
  estudiante: (r) => r.tituloAluApeNom,
  escuela: (r) => r.escuelaNombreCorto,
  director: (r) => r.tituloDirector,
  adjuntos: (r) => r.tituloDocumento,
  estado: (r) => r.tituloStep,
  movimiento: (r) => (r.tituloFirmaFecha ? r.tituloFirmaFecha.getTime() : 0),
}

// data / f se reciben de App para conservarlos al navegar a Estadísticas y volver.
export default function HWWTitulos({ data, setData, f, setF }) {
  const [currentPage, setCurrentPage] = useState(1)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(null)
  const [sort, setSort] = useState({ key: 'fecha', dir: 1 }) // Rules: Order(TituloFechaPrim)

  // AUTO_REFRESH = VARS_CHANGE: la grilla se refresca al cambiar cualquier filtro
  const set = (k) => (v) => {
    setF((prev) => ({ ...prev, [k]: v }))
    setCurrentPage(1)
  }

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const base = useMemo(() => aplicarCondiciones(data, f), [data, f])
  const counts = useMemo(() => {
    const c = { 0: base.length }
    for (const etapa of [1, 2, 3, 4]) c[etapa] = base.filter((r) => ETAPA_A_STEP[etapa].includes(r.tituloStep)).length
    return c
  }, [base])

  const rows = useMemo(() => {
    const filtered = base.filter((r) => ETAPA_A_STEP[f.etapaBuscar].includes(r.tituloStep))
    const get = SORTERS[sort.key]
    return [...filtered].sort((a, b) => (get(a) > get(b) ? sort.dir : get(a) < get(b) ? -sort.dir : 0))
  }, [base, f.etapaBuscar, sort])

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
    ]
  }, [rows])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_ROWS))
  const page = Math.min(currentPage, pageCount)
  const pageRows = rows.slice((page - 1) * PAGE_ROWS, page * PAGE_ROWS)

  // Registra el paso con el usuario actual (alimenta también la pantalla de estadísticas)
  const OPERADOR_ACTUAL = 'USUARIO PROTOTIPO'
  const actualizarStep = (row, step, extra = {}) => {
    const ahora = new Date()
    const actor = {
      [D_TituloStep.VERIFICADO]: { verificadoPor: OPERADOR_ACTUAL, verificadoFecha: ahora },
      [D_TituloStep.APROBADO]: { aprobadoPor: OPERADOR_ACTUAL, aprobadoFecha: ahora },
      [D_TituloStep.RECHAZADO]: { rechazadoPor: OPERADOR_ACTUAL, rechazadoFecha: ahora },
    }[step]
    setData((all) =>
      all.map((r) =>
        r === row ? { ...r, tituloStep: step, tituloFirmaFecha: ahora, tituloUltimoApeNom: OPERADOR_ACTUAL, ...actor, ...extra } : r,
      ),
    )
  }

  const onConfirmar = (row, pregunta) => {
    // HAprobarTitulo(&EscuelaCue, &EscuelaAnexo, TituloSerie, TituloNumero, Mensaje)
    if (!window.confirm(pregunta)) return
    if (row.tituloStep === D_TituloStep.FIRMADO) {
      actualizarStep(row, D_TituloStep.VERIFICADO)
      setToast(`Título ${row.tituloSerie}-${row.tituloNumero} verificado (simulado).`)
    } else {
      actualizarStep(row, D_TituloStep.APROBADO, {
        tituloAnaliticoID: String(990000 + row.tituloNumero),
        tituloAnaliticoSerie: `A-${row.tituloSerie}-${row.tituloNumero}`,
        tituloAnaliticoCod: '4',
        tituloAnaliticoDesc: 'LEGALIZADO',
      })
      setToast(`Título ${row.tituloSerie}-${row.tituloNumero} aprobado (simulado).`)
    }
  }

  const onRechazar = (row) => {
    // HRechazarTitulo(&EscuelaCue, &EscuelaAnexo, TituloSerie, TituloNumero, TituloRechazo)
    const motivo = window.prompt('Motivo del rechazo', row.tituloRechazo || '')
    if (motivo === null) return
    actualizarStep(row, D_TituloStep.RECHAZADO, { tituloRechazo: motivo })
    setToast(`Título ${row.tituloSerie}-${row.tituloNumero} rechazado (simulado).`)
  }

  const info = (titulo, texto) => setModal({ tipo: 'info', titulo, texto })

  const Th = ({ k, children, className = '' }) => (
    <th
      className={`sortable ${sort.key === k ? 'sorted' : ''} ${className}`}
      onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : 1 }))}
    >
      {children}
      <span className="sort">
        <IconSort dir={sort.key === k ? sort.dir : 0} />
      </span>
    </th>
  )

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
              <button
                type="button"
                className="btn-pill"
                onClick={() => info('Anular título', 'Aquí se abre HAnularTitulo. No implementado en el prototipo.')}
              >
                <IconBan /> Anular título
              </button>
              <button type="button" className="btn-pill" onClick={() => exportarCsv(rows)}>
                <IconDownload /> Descargar Excel
              </button>
              <a className="btn-pill btn-primary" href="#/estadisticas">
                <IconChart /> Estadísticas por usuario
              </a>
            </div>
          </div>
        </div>

        <p className="periodos">
          {seriesVisibles.length === 0 ? (
            'No hay títulos para los filtros aplicados.'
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
            Fecha envío desde
            <input type="date" className="campo" value={f.fechaDesde} onChange={(e) => set('fechaDesde')(e.target.value)} />
          </label>
          <label className="field">
            Fecha envío hasta
            <input type="date" className="campo" value={f.fechaHasta} onChange={(e) => set('fechaHasta')(e.target.value)} />
          </label>
          <label className="field">
            DNI
            <input className="campo" inputMode="numeric" maxLength={8} value={f.aluDocNro} onChange={(e) => set('aluDocNro')(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className="field">
            Tiene adjuntos
            <select className="campo" value={f.isAdjunto} onChange={(e) => set('isAdjunto')(e.target.value)}>
              <option value="">Todos</option>
              <option value="S">Sí</option>
              <option value="N">No</option>
            </select>
          </label>
          <label className="field span-3">
            Apellido / nombre
            <input className="campo" maxLength={50} value={f.aluApeNom} onChange={(e) => set('aluApeNom')(e.target.value.toUpperCase())} />
          </label>
          <label className="field span-2">
            Director
            <input className="campo" maxLength={20} value={f.director} onChange={(e) => set('director')(e.target.value)} />
          </label>
          <label className="field span-3">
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
            }}
          >
            Limpiar filtros
          </button>
        </div>
      </section>

      {/* ---------- Grilla ---------- */}
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <Th k="numero">N.º</Th>
              <Th k="fecha">Fecha envío</Th>
              <Th k="estudiante">Estudiante</Th>
              <Th k="escuela">Escuela</Th>
              <Th k="director">Director</Th>
              <Th k="adjuntos" className="num">
                Adjuntos
              </Th>
              <Th k="estado">Estado</Th>
              <Th k="movimiento">Último movimiento</Th>
              <th>Título</th>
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
              const ld = cargarFila(r)
              const id = `${r.tituloSerie}-${r.tituloNumero}`
              return (
                <tr key={`${id}-${r.escuelaCue}-${r.tituloAluID}`}>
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
                      {r.tituloRechazo && r.tituloStep === D_TituloStep.RECHAZADO && (
                        <span className="badge badge-purple">{r.tituloRechazo}</span>
                      )}
                    </div>
                    <div className="muted">{PROCESO_DESC[r.tituloStep]}</div>
                  </td>
                  <td style={{ minWidth: 120 }}>
                    <span className="nowrap">{fmtDate(r.tituloFirmaFecha)}</span>
                    <div className="muted">{r.tituloUltimoApeNom}</div>
                  </td>
                  <td>
                    {r.tituloAnaliticoSerie ? (
                      <>
                        {ld.tituloLink ? (
                          <a href={ld.tituloLink} target="_analitico" rel="noreferrer" onClick={(e) => e.preventDefault()}>
                            {r.tituloAnaliticoSerie}
                          </a>
                        ) : (
                          r.tituloAnaliticoSerie
                        )}
                        <div className="muted">
                          ID {r.tituloAnaliticoID} · Estado {r.tituloAnaliticoCod}
                        </div>
                      </>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Editar título"
                        onClick={() => setModal({ tipo: 'editar', row: r })}
                      >
                        <IconEdit />
                      </button>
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

      {modal?.tipo === 'editar' && (
        <EditarTitulo
          row={modal.row}
          onClose={() => setModal(null)}
          onGuardar={(cambios) => {
            setData((all) => all.map((x) => (x === modal.row ? { ...x, ...cambios } : x)))
            setModal(null)
            setToast(`Título ${modal.row.tituloSerie}-${modal.row.tituloNumero} modificado (simulado).`)
          }}
        />
      )}

      {modal?.tipo === 'analitico' && <Analitico row={modal.row} onClose={() => setModal(null)} />}

      {modal?.tipo === 'info' && (
        <Modal title={modal.titulo} onClose={() => setModal(null)}>
          {modal.texto}
        </Modal>
      )}
    </>
  )
}
