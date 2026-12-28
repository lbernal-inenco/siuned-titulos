// Estadísticas por escuela: cuántos títulos tiene cada escuela (CUE + anexo) en cada estado, cuánto tarda en
// promedio la legalización y cuántos urgentes tiene en trámite. Exporta a Excel (CSV) y a PDF.
// Se calcula sobre los mismos datos mock de la grilla (incluye lo que se verifica, legaliza o rechaza en el prototipo).
import { useMemo, useState } from 'react'
import { D_TituloStep, MAX_URGENTES_POR_ESCUELA, esUrgente, eventosDe } from '../data/mockTitulos.js'
import EstadisticasTabs from '../components/EstadisticasTabs.jsx'
import { IconArrowLeft, IconDownload, IconFile, IconSort } from '../components/Icons.jsx'

// Mismos colores que las estadísticas por usuario y los estados de la grilla
const ESTADOS = [
  { key: 'pendientes', step: D_TituloStep.FIRMADO, label: 'Pendientes', color: '#d97706', tono: 'amber' },
  { key: 'verificados', step: D_TituloStep.VERIFICADO, label: 'Verificados', color: '#16a34a', tono: 'green' },
  { key: 'listos', step: D_TituloStep.LISTO_ENVIAR, label: 'Listos para enviar', color: '#06b6d4', tono: 'cyan' },
  { key: 'legalizados', step: D_TituloStep.APROBADO, label: 'Legalizados', color: '#2563eb', tono: 'blue' },
  { key: 'rechazados', step: D_TituloStep.RECHAZADO, label: 'Rechazados', color: '#dc2626', tono: 'red' },
  { key: 'anulados', step: D_TituloStep.ANULADO, label: 'Anulados', color: '#6b7280', tono: 'gray' },
]

const TIPOS_FECHA = [
  { value: 'envio', label: 'Envío' },
  { value: 'ultimo', label: 'Último movimiento' },
]

const FILTROS_INICIALES = { serie: '', escuela: '', tipoFecha: 'envio', desde: '', hasta: '' }
const DIA = 86400000

function fmtDate(d) {
  return d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'
}
function isoToDate(iso, finDelDia) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return finDelDia ? new Date(y, m - 1, d, 23, 59, 59) : new Date(y, m - 1, d)
}
const isoATexto = (iso) => (iso ? fmtDate(isoToDate(iso)) : '')
const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)
const fmtDias = (d) => (d == null ? '—' : d.toLocaleString('es-AR', { maximumFractionDigits: 1 }))

const SORTERS = {
  escuela: (e) => e.nombre,
  cue: (e) => e.cue,
  ...Object.fromEntries(ESTADOS.map((s) => [s.key, (e) => e[s.key]])),
  total: (e) => e.total,
  pctLegalizado: (e) => pct(e.legalizados, e.total),
  demora: (e) => (e.demora == null ? -1 : e.demora),
  urgentes: (e) => e.urgentes,
  ultimo: (e) => e.ultimo.getTime(),
}

// Texto de los filtros aplicados, para el subtítulo y el encabezado del PDF
function describirFiltros(f) {
  const partes = [f.serie ? `Serie ${f.serie}` : 'Todas las series']
  if (f.escuela.trim()) partes.push(`Escuela: ${f.escuela.trim()}`)
  if (f.desde || f.hasta) {
    const tipo = TIPOS_FECHA.find((t) => t.value === f.tipoFecha).label.toLowerCase()
    partes.push(`Fecha de ${tipo}: ${isoATexto(f.desde) || 'sin límite'} a ${isoATexto(f.hasta) || 'sin límite'}`)
  }
  return partes.join(' · ')
}

function exportarCsv(filas) {
  const head = ['CUE', 'Anexo', 'Escuela', ...ESTADOS.map((s) => s.label), 'Total', '% Legalizado', 'Demora promedio legalizacion (dias)', 'Urgentes en tramite', 'Ultimo movimiento']
  const lines = filas.map((e) =>
    [e.cue, e.anexo, e.nombre, ...ESTADOS.map((s) => e[s.key]), e.total, pct(e.legalizados, e.total), e.demora == null ? '' : fmtDias(e.demora), e.urgentes, fmtDate(e.ultimo)]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(';'),
  )
  const blob = new Blob(['﻿' + [head.join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Estadisticas_escuelas_mock.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

// PDF A4 apaisado: encabezado institucional, filtros, totales y la tabla por escuela con fila de totales.
// jsPDF se carga recién al exportar, para no sumar su peso a la carga inicial del prototipo.
async function exportarPdf(filas, totales, filtros) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const ancho = doc.internal.pageSize.getWidth()
  const alto = doc.internal.pageSize.getHeight()
  const generado = new Date()

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(43, 62, 76)
  doc.text('SIUnEd · Estadísticas de títulos por escuela', 14, 16)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(69, 70, 84)
  doc.text(describirFiltros(filtros), 14, 22)
  doc.text(`Generado el ${fmtDate(generado)} a las ${generado.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`, ancho - 14, 16, { align: 'right' })
  doc.setTextColor(185, 28, 28)
  doc.text('PROTOTIPO · DATOS DE EJEMPLO', ancho - 14, 22, { align: 'right' })

  doc.setTextColor(21, 28, 39)
  doc.setFontSize(10)
  const resumen = [`Escuelas: ${filas.length}`, `Títulos: ${totales.total}`, ...ESTADOS.map((s) => `${s.label}: ${totales[s.key]}`)].join('    ')
  doc.text(resumen, 14, 30)

  autoTable(doc, {
    startY: 35,
    margin: { left: 14, right: 14, bottom: 16 },
    head: [['Escuela', 'CUE', ...ESTADOS.map((s) => s.label), 'Total', '% Legal.', 'Demora prom. (días)', 'Urgentes', 'Último mov.']],
    body: filas.map((e) => [
      e.nombre,
      `${e.cue}-${e.anexo}`,
      ...ESTADOS.map((s) => e[s.key]),
      e.total,
      `${pct(e.legalizados, e.total)} %`,
      e.demora == null ? '-' : fmtDias(e.demora),
      `${e.urgentes} / ${MAX_URGENTES_POR_ESCUELA}`,
      fmtDate(e.ultimo),
    ]),
    foot: [
      [
        'Total',
        '',
        ...ESTADOS.map((s) => totales[s.key]),
        totales.total,
        `${pct(totales.legalizados, totales.total)} %`,
        totales.demora == null ? '-' : fmtDias(totales.demora),
        totales.urgentes,
        '',
      ],
    ],
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.8, lineColor: [197, 197, 214], lineWidth: 0.1, textColor: [21, 28, 39] },
    headStyles: { fillColor: [43, 62, 76], textColor: 255, fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [240, 243, 255], textColor: [21, 28, 39], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [249, 249, 255] },
    columnStyles: {
      0: { cellWidth: 48 },
      1: { halign: 'center', cellWidth: 24 },
      ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => [i, { halign: 'right' }])),
      12: { halign: 'center' },
    },
    didDrawPage: () => {
      doc.setFontSize(8)
      doc.setTextColor(69, 70, 84)
      doc.text(`Página ${doc.getCurrentPageInfo().pageNumber} de {total}`, ancho - 14, alto - 8, { align: 'right' })
      doc.text('Sistema Integral de Unidades Educativas · Provincia del Neuquén', 14, alto - 8)
    },
  })
  doc.putTotalPages('{total}')
  doc.save(`Estadisticas_escuelas_${generado.toISOString().slice(0, 10)}.pdf`)
}

// Encabezado ordenable (fuera del render, para que React no lo recree en cada actualización)
function Th({ k, sort, setSort, children, className = '' }) {
  return (
    <th
      className={`sortable ${sort.key === k ? 'sorted' : ''} ${className}`}
      onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : k === 'escuela' || k === 'cue' ? 1 : -1 }))}
    >
      {children}
      <span className="sort">
        <IconSort dir={sort.key === k ? sort.dir : 0} />
      </span>
    </th>
  )
}

export default function EstadisticasEscuelas({ data }) {
  const [f, setF] = useState(FILTROS_INICIALES)
  const [sort, setSort] = useState({ key: 'total', dir: -1 })
  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }))

  const series = useMemo(() => [...new Set(data.map((r) => r.tituloSerie))].sort((a, b) => b - a), [data])

  // Mismos criterios que la grilla de títulos: serie, escuela por nombre o CUE parcial, y rango sobre la fecha elegida
  const titulos = useMemo(() => {
    const desde = isoToDate(f.desde)
    const hasta = isoToDate(f.hasta, true)
    const esc = f.escuela.trim().toUpperCase()
    const pasos = new Set(ESTADOS.map((s) => s.step))
    return data.filter((r) => {
      if (!pasos.has(r.tituloStep)) return false
      if (f.serie && r.tituloSerie !== Number(f.serie)) return false
      if (esc && !`${r.escuelaCue}-${r.escuelaAnexo}`.startsWith(esc) && !r.escuelaNombreCorto.includes(esc)) return false
      if (desde || hasta) {
        const fecha = f.tipoFecha === 'ultimo' ? r.tituloFirmaFecha : r.tituloFechaPrim
        if (!fecha || (desde && fecha < desde) || (hasta && fecha > hasta)) return false
      }
      return true
    })
  }, [data, f])

  const porEscuela = useMemo(() => {
    const m = new Map()
    for (const r of titulos) {
      const k = `${r.escuelaCue}-${r.escuelaAnexo}`
      if (!m.has(k)) {
        m.set(k, {
          clave: k,
          cue: r.escuelaCue,
          anexo: r.escuelaAnexo,
          nombre: r.escuelaNombreCorto,
          ...Object.fromEntries(ESTADOS.map((s) => [s.key, 0])),
          total: 0,
          urgentes: 0,
          diasLegalizacion: [],
          ultimo: r.tituloFirmaFecha,
        })
      }
      const e = m.get(k)
      e[ESTADOS.find((s) => s.step === r.tituloStep).key]++
      e.total++
      if (esUrgente(r)) e.urgentes++
      if (r.tituloFirmaFecha > e.ultimo) e.ultimo = r.tituloFirmaFecha
      // Demora de legalización: del envío (TituloFechaPrim) a la aprobación
      if (r.tituloStep === D_TituloStep.APROBADO) {
        const aprob = eventosDe(r).find((ev) => ev.accion === 'APROBADO')?.fecha
        if (aprob) e.diasLegalizacion.push((aprob - r.tituloFechaPrim) / DIA)
      }
    }
    const filas = [...m.values()].map((e) => ({
      ...e,
      demora: e.diasLegalizacion.length ? e.diasLegalizacion.reduce((a, b) => a + b, 0) / e.diasLegalizacion.length : null,
    }))
    const get = SORTERS[sort.key]
    return filas.sort((a, b) => (get(a) > get(b) ? sort.dir : get(a) < get(b) ? -sort.dir : 0))
  }, [titulos, sort])

  const totales = useMemo(() => {
    const t = { ...Object.fromEntries(ESTADOS.map((s) => [s.key, 0])), total: 0, urgentes: 0 }
    const dias = []
    porEscuela.forEach((e) => {
      ESTADOS.forEach((s) => (t[s.key] += e[s.key]))
      t.total += e.total
      t.urgentes += e.urgentes
      dias.push(...e.diasLegalizacion)
    })
    t.demora = dias.length ? dias.reduce((a, b) => a + b, 0) / dias.length : null
    return t
  }, [porEscuela])

  const maxTotal = Math.max(1, ...porEscuela.map((e) => e.total))

  return (
    <>
      <EstadisticasTabs activa="escuelas" />

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Títulos por escuela</h2>
            <p className="card-sub">{describirFiltros(f)} · cada título cuenta una vez, en su estado actual</p>
          </div>
          <div className="head-actions" style={{ marginTop: 0 }}>
            <a className="btn-pill" href="#/">
              <IconArrowLeft /> Volver a Títulos
            </a>
            <button type="button" className="btn-pill" onClick={() => exportarCsv(porEscuela)}>
              <IconDownload /> Descargar Excel
            </button>
            <button
              type="button"
              className="btn-pill btn-primary"
              disabled={porEscuela.length === 0}
              onClick={() => exportarPdf(porEscuela, totales, f)}
            >
              <IconFile /> Exportar PDF
            </button>
          </div>
        </div>

        <div className="stats">
          <div className="stat stat-neutral stat-static">
            <div className="stat-label">Escuelas · {totales.total} títulos</div>
            <div className="stat-num">{porEscuela.length}</div>
          </div>
          {ESTADOS.map((s) => (
            <div key={s.key} className={`stat stat-static stat-${s.tono}`}>
              <div className="stat-label">{s.label}</div>
              <div className="stat-num">{totales[s.key]}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="filters">
          <label className="field">
            Serie
            <select className="campo" value={f.serie} onChange={set('serie')}>
              <option value="">Todas</option>
              {series.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="field span-2">
            Escuela (nombre o CUE)
            <input className="campo" maxLength={30} value={f.escuela} onChange={set('escuela')} />
          </label>
          <label className="field">
            Filtrar por fecha de
            <select className="campo" value={f.tipoFecha} onChange={set('tipoFecha')}>
              {TIPOS_FECHA.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Desde
            <input type="date" className="campo" value={f.desde} onChange={set('desde')} />
          </label>
          <label className="field">
            Hasta
            <input type="date" className="campo" value={f.hasta} onChange={set('hasta')} />
          </label>
        </div>
        <div className="filters-foot">
          <button type="button" className="btn-link" onClick={() => setF(FILTROS_INICIALES)}>
            Limpiar filtros
          </button>
        </div>
      </section>

      <div className="leyenda" aria-label="Referencia de colores">
        {ESTADOS.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} /> {s.label}
          </span>
        ))}
      </div>

      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <Th sort={sort} setSort={setSort} k="escuela">Escuela</Th>
              {ESTADOS.map((s) => (
                <Th key={s.key} sort={sort} setSort={setSort} k={s.key} className="num">
                  {s.label}
                </Th>
              ))}
              <Th sort={sort} setSort={setSort} k="total" className="num">
                Total
              </Th>
              <th style={{ width: '20%' }}>Distribución</th>
              <Th sort={sort} setSort={setSort} k="pctLegalizado" className="num">
                % Legal.
              </Th>
              <Th sort={sort} setSort={setSort} k="demora" className="num">
                Demora prom.
              </Th>
              <Th sort={sort} setSort={setSort} k="urgentes" className="num">
                Urgentes
              </Th>
              <Th sort={sort} setSort={setSort} k="ultimo">Último mov.</Th>
            </tr>
          </thead>
          <tbody>
            {porEscuela.length === 0 && (
              <tr>
                <td colSpan={13} className="empty">
                  No hay títulos para los filtros aplicados.
                </td>
              </tr>
            )}
            {porEscuela.map((e) => (
              <tr key={e.clave}>
                <td className="w-escuela">
                  <b>{e.nombre}</b>
                  <div className="muted nowrap">
                    CUE {e.cue}-{e.anexo}
                  </div>
                </td>
                {ESTADOS.map((s) => (
                  <td key={s.key} className="num">
                    {e[s.key] || <span className="muted">0</span>}
                  </td>
                ))}
                <td className="num">
                  <b>{e.total}</b>
                </td>
                <td>
                  <div className="barra" style={{ width: `${(e.total / maxTotal) * 100}%` }}>
                    {ESTADOS.filter((s) => e[s.key] > 0).map((s) => (
                      <span
                        key={s.key}
                        className="barra-seg"
                        style={{ flexGrow: e[s.key], background: s.color }}
                        title={`${e.nombre} · ${s.label}: ${e[s.key]} (${pct(e[s.key], e.total)} %)`}
                      />
                    ))}
                  </div>
                </td>
                <td className="num">{pct(e.legalizados, e.total)} %</td>
                <td className="num nowrap" title="Días promedio entre el envío y la legalización">
                  {e.demora == null ? <span className="muted">—</span> : `${fmtDias(e.demora)} d`}
                </td>
                <td className="num" title={`Urgentes en trámite (máximo ${MAX_URGENTES_POR_ESCUELA} por escuela)`}>
                  {e.urgentes ? `${e.urgentes} / ${MAX_URGENTES_POR_ESCUELA}` : <span className="muted">0</span>}
                </td>
                <td className="nowrap">{fmtDate(e.ultimo)}</td>
              </tr>
            ))}
          </tbody>
          {porEscuela.length > 1 && (
            <tfoot>
              <tr>
                <td>
                  <b>Total</b>
                </td>
                {ESTADOS.map((s) => (
                  <td key={s.key} className="num">
                    <b>{totales[s.key]}</b>
                  </td>
                ))}
                <td className="num">
                  <b>{totales.total}</b>
                </td>
                <td />
                <td className="num">
                  <b>{pct(totales.legalizados, totales.total)} %</b>
                </td>
                <td className="num nowrap">
                  <b>{totales.demora == null ? '—' : `${fmtDias(totales.demora)} d`}</b>
                </td>
                <td className="num">
                  <b>{totales.urgentes}</b>
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  )
}
