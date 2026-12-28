// Estadísticas por usuario: cuántos títulos firmó, verificó, legalizó (aprobó) o rechazó cada usuario.
// Se calcula sobre los mismos datos mock de la grilla (incluye lo que se verifica o rechaza en el prototipo).
import { useMemo, useState } from 'react'
import { ES_DIRECTOR, eventosDe } from '../data/mockTitulos.js'
import { IconArrowLeft, IconDownload, IconSort } from '../components/Icons.jsx'
import EstadisticasTabs from '../components/EstadisticasTabs.jsx'

// Colores alineados con los estados de la grilla; validados con el script de la skill dataviz
// (separación CVD en la franja 6–8, por eso cada valor también va como número en su columna).
const ACCIONES = [
  { key: 'FIRMADO', label: 'Firmados', color: '#d97706' },
  { key: 'VERIFICADO', label: 'Verificados', color: '#16a34a' },
  { key: 'LISTO_ENVIAR', label: 'Listos para enviar', color: '#06b6d4' },
  { key: 'APROBADO', label: 'Legalizados', color: '#2563eb' },
  { key: 'RECHAZADO', label: 'Rechazados', color: '#dc2626' },
  { key: 'ANULADO', label: 'Anulados', color: '#6b7280' },
]

function fmtDate(d) {
  return d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'
}
function isoToDate(iso, finDelDia) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return finDelDia ? new Date(y, m - 1, d, 23, 59, 59) : new Date(y, m - 1, d)
}

const FILTROS_INICIALES = { serie: '', rol: '', usuario: '', desde: '', hasta: '' }

const SORTERS = {
  usuario: (u) => u.usuario,
  rol: (u) => u.rol,
  FIRMADO: (u) => u.FIRMADO,
  VERIFICADO: (u) => u.VERIFICADO,
  LISTO_ENVIAR: (u) => u.LISTO_ENVIAR,
  APROBADO: (u) => u.APROBADO,
  RECHAZADO: (u) => u.RECHAZADO,
  ANULADO: (u) => u.ANULADO,
  total: (u) => u.total,
  ultimo: (u) => u.ultimo.getTime(),
}

function exportarCsv(filas) {
  const head = ['Usuario', 'Rol', ...ACCIONES.map((a) => a.label), 'Total', 'Ultimo movimiento']
  const lines = filas.map((u) =>
    [u.usuario, u.rol, ...ACCIONES.map((a) => u[a.key]), u.total, fmtDate(u.ultimo)].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'),
  )
  const blob = new Blob(['﻿' + [head.join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Estadisticas_usuarios_mock.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function EstadisticasUsuarios({ data }) {
  const [f, setF] = useState(FILTROS_INICIALES)
  const [sort, setSort] = useState({ key: 'total', dir: -1 })
  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }))

  const series = useMemo(() => [...new Set(data.map((r) => r.tituloSerie))].sort((a, b) => b - a), [data])

  const eventos = useMemo(() => {
    const desde = isoToDate(f.desde)
    const hasta = isoToDate(f.hasta, true)
    const busca = f.usuario.trim().toLowerCase()
    return data
      .filter((r) => !f.serie || r.tituloSerie === Number(f.serie))
      .flatMap((r) => eventosDe(r))
      .map((e) => ({ ...e, rol: ES_DIRECTOR.has(e.operador) ? 'Director/a' : 'Operador/a' }))
      .filter((e) => !f.rol || e.rol === f.rol)
      .filter((e) => !busca || e.operador.toLowerCase().includes(busca))
      .filter((e) => (!desde || e.fecha >= desde) && (!hasta || e.fecha <= hasta))
  }, [data, f])

  const porUsuario = useMemo(() => {
    const m = new Map()
    for (const e of eventos) {
      if (!m.has(e.operador)) m.set(e.operador, { usuario: e.operador, rol: e.rol, FIRMADO: 0, VERIFICADO: 0, LISTO_ENVIAR: 0, APROBADO: 0, RECHAZADO: 0, ANULADO: 0, total: 0, ultimo: e.fecha })
      const u = m.get(e.operador)
      u[e.accion]++
      u.total++
      if (e.fecha > u.ultimo) u.ultimo = e.fecha
    }
    const get = SORTERS[sort.key]
    return [...m.values()].sort((a, b) => (get(a) > get(b) ? sort.dir : get(a) < get(b) ? -sort.dir : 0))
  }, [eventos, sort])

  const totales = useMemo(() => {
    const t = { FIRMADO: 0, VERIFICADO: 0, LISTO_ENVIAR: 0, APROBADO: 0, RECHAZADO: 0, ANULADO: 0 }
    eventos.forEach((e) => t[e.accion]++)
    return t
  }, [eventos])

  const maxTotal = Math.max(1, ...porUsuario.map((u) => u.total))

  const Th = ({ k, children, className = '' }) => (
    <th
      className={`sortable ${sort.key === k ? 'sorted' : ''} ${className}`}
      onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : k === 'usuario' || k === 'rol' ? 1 : -1 }))}
    >
      {children}
      <span className="sort">
        <IconSort dir={sort.key === k ? sort.dir : 0} />
      </span>
    </th>
  )

  return (
    <>
      <EstadisticasTabs activa="usuarios" />

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Actividad de los usuarios sobre los títulos</h2>
            <p className="card-sub">
              {f.serie ? `Serie ${f.serie}` : `Series ${series.join(', ')}`} · cada título cuenta una vez por paso que el usuario realizó
            </p>
          </div>
          <div className="head-actions" style={{ marginTop: 0 }}>
            <a className="btn-pill" href="#/">
              <IconArrowLeft /> Volver a Títulos
            </a>
            <button type="button" className="btn-pill" onClick={() => exportarCsv(porUsuario)}>
              <IconDownload /> Descargar Excel
            </button>
          </div>
        </div>

        <div className="stats">
          <div className="stat stat-neutral stat-static">
            <div className="stat-label">Usuarios con actividad</div>
            <div className="stat-num">{porUsuario.length}</div>
          </div>
          {ACCIONES.map((a, i) => (
            <div key={a.key} className={`stat stat-static stat-${['amber', 'green', 'cyan', 'blue', 'red', 'gray'][i]}`}>
              <div className="stat-label">{a.label}</div>
              <div className="stat-num">{totales[a.key]}</div>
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
          <label className="field">
            Rol
            <select className="campo" value={f.rol} onChange={set('rol')}>
              <option value="">Todos</option>
              <option value="Director/a">Directores</option>
              <option value="Operador/a">Operadores</option>
            </select>
          </label>
          <label className="field span-2">
            Usuario
            <input className="campo" value={f.usuario} onChange={set('usuario')} />
          </label>
          <label className="field">
            Movimiento desde
            <input type="date" className="campo" value={f.desde} onChange={set('desde')} />
          </label>
          <label className="field">
            Movimiento hasta
            <input type="date" className="campo" value={f.hasta} onChange={set('hasta')} />
          </label>
          <div className="field span-2" style={{ justifyContent: 'flex-end', alignItems: 'flex-end' }}>
            <button type="button" className="btn-link" style={{ height: 34 }} onClick={() => setF(FILTROS_INICIALES)}>
              Limpiar filtros
            </button>
          </div>
        </div>
      </section>

      <div className="leyenda" aria-label="Referencia de colores">
        {ACCIONES.map((a) => (
          <span key={a.key}>
            <i style={{ background: a.color }} /> {a.label}
          </span>
        ))}
      </div>

      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <Th k="usuario">Usuario</Th>
              <Th k="rol">Rol</Th>
              {ACCIONES.map((a) => (
                <Th key={a.key} k={a.key} className="num">
                  {a.label}
                </Th>
              ))}
              <Th k="total" className="num">
                Total
              </Th>
              <th style={{ width: '28%' }}>Distribución</th>
              <Th k="ultimo">Último movimiento</Th>
            </tr>
          </thead>
          <tbody>
            {porUsuario.length === 0 && (
              <tr>
                <td colSpan={11} className="empty">
                  No hay movimientos para los filtros aplicados.
                </td>
              </tr>
            )}
            {porUsuario.map((u) => (
              <tr key={u.usuario}>
                <td className="nowrap">
                  <b>{u.usuario}</b>
                </td>
                <td>
                  <span className={`badge ${u.rol === 'Director/a' ? 'badge-gray' : 'badge-purple'}`}>{u.rol}</span>
                </td>
                {ACCIONES.map((a) => (
                  <td key={a.key} className="num">
                    {u[a.key] || <span className="muted">0</span>}
                  </td>
                ))}
                <td className="num">
                  <b>{u.total}</b>
                </td>
                <td>
                  <div className="barra" style={{ width: `${(u.total / maxTotal) * 100}%` }}>
                    {ACCIONES.filter((a) => u[a.key] > 0).map((a) => (
                      <span
                        key={a.key}
                        className="barra-seg"
                        style={{ flexGrow: u[a.key], background: a.color }}
                        title={`${u.usuario} · ${a.label}: ${u[a.key]} (${Math.round((u[a.key] / u.total) * 100)} %)`}
                      />
                    ))}
                  </div>
                </td>
                <td className="nowrap">{fmtDate(u.ultimo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
