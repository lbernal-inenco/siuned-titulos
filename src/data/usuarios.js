// Usuarios de demostración y asignación de escuelas. Los operadores y directores son los mismos que ya figuran
// en los datos mock (y en Estadísticas por usuario); se agrega un administrador, que es quien asigna.
//
// IMPORTANTE: es un ingreso SIMULADO. Todo corre en el navegador, así que no protege los datos: en el sistema real
// tanto la validación del usuario como el filtro por escuela tienen que resolverse en el servidor.
//
// Diferencia con SIUnEd: hoy PoperadorEscuelas devuelve vacío para un operador sin escuelas y HWWTitulos le muestra
// TODAS ("when not null(&Escuelas)"). Acá, sin escuelas asignadas no se ve ningún título; el acceso total se da
// de forma explícita con "Todas las escuelas".
import { DIRECTORES, ESCUELAS, OPERADORES } from './mockTitulos.js'

export const ROL = { ADMIN: 'Administrador/a', OPERADOR: 'Operador/a', DIRECTOR: 'Director/a', ESCUELA: 'Títulos de escuela' }
export const CLAVE_DEMO = 'demo'

const usuario = (cod, nombre, rol) => ({ cod, nombre, rol })
export const USUARIOS = [
  usuario('admin', 'ADMINISTRADOR DEMO', ROL.ADMIN),
  ...OPERADORES.map((n, i) => usuario(`operador${i + 1}`, n, ROL.OPERADOR)),
  ...DIRECTORES.map((n, i) => usuario(`director${i + 1}`, n, ROL.DIRECTOR)),
  usuario('escuela1', 'TITULOS ESCUELA UNO', ROL.ESCUELA),
  usuario('escuela2', 'TITULOS ESCUELA DOS', ROL.ESCUELA),
]

export const claveEscuela = (cue, anexo) => `${cue}-${anexo}`
export const ESCUELAS_ASIGNABLES = ESCUELAS.map((e) => ({ clave: claveEscuela(e.cue, e.anexo), nombre: e.nombre }))

export const esAdmin = (u) => u.rol === ROL.ADMIN
// Verificar, legalizar, rechazar y anular son pasos de la Dirección de Títulos: el director y la escuela solo consultan
export const puedeOperar = (u) => u.rol === ROL.ADMIN || u.rol === ROL.OPERADOR
// Con qué perfil usa el asistente de títulos (ver PERFIL en asistente.js); null: no lo usa
export const perfilAsistente = (u) => (puedeOperar(u) ? 'direccion' : u.rol === ROL.ESCUELA ? 'escuela' : null)

export function autenticar(cod, clave) {
  const u = USUARIOS.find((x) => x.cod === cod.trim().toLowerCase())
  return u && clave === CLAVE_DEMO ? u : null
}

// ---------- Asignaciones: { [cod]: { todas: boolean, escuelas: ['CUE-anexo'] } } ----------
const SIN_ESCUELAS = { todas: false, escuelas: [] }
const algunas = (...idx) => ({ todas: false, escuelas: idx.map((i) => ESCUELAS_ASIGNABLES[i].clave) })
const ASIGNACIONES_INICIALES = {
  operador1: algunas(0, 1),
  operador2: algunas(2, 3, 4),
  operador3: algunas(5, 6),
  operador4: { todas: true, escuelas: [] },
  director1: algunas(0),
  director2: algunas(1),
  director3: algunas(2),
  director4: algunas(3),
  director5: algunas(4),
  escuela1: algunas(0),
  escuela2: algunas(1, 2),
}

export const asignacionDe = (asignaciones, u) => (esAdmin(u) ? { todas: true, escuelas: [] } : asignaciones[u.cod] || SIN_ESCUELAS)

export function titulosVisibles(rows, asignacion) {
  if (asignacion.todas) return rows
  const permitidas = new Set(asignacion.escuelas)
  return rows.filter((r) => permitidas.has(claveEscuela(r.escuelaCue, r.escuelaAnexo)))
}

// ---------- Persistencia en el navegador (si está bloqueada, el prototipo funciona igual sin recordar) ----------
const K_ASIGNACIONES = 'siuned.asignaciones'
const K_SESION = 'siuned.sesion'

export function leerAsignaciones() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(K_ASIGNACIONES))
    return { ...ASIGNACIONES_INICIALES, ...guardadas }
  } catch {
    return ASIGNACIONES_INICIALES
  }
}
export function guardarAsignaciones(a) {
  try {
    localStorage.setItem(K_ASIGNACIONES, JSON.stringify(a))
  } catch {
    // sin almacenamiento: queda solo en memoria
  }
}
export function leerSesion() {
  try {
    return USUARIOS.find((u) => u.cod === sessionStorage.getItem(K_SESION)) || null
  } catch {
    return null
  }
}
export function guardarSesion(u) {
  try {
    if (u) sessionStorage.setItem(K_SESION, u.cod)
    else sessionStorage.removeItem(K_SESION)
  } catch {
    // sin almacenamiento: la sesión dura hasta recargar
  }
}
