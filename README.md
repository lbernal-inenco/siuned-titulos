# Prototipo HWWTitulos (SIUNED) — React + Vite

Prototipo **no funcional** del Web Panel `HWWTitulos` ("Trabajar con Titulos") de SIUNED (GeneXus 18 U11, Java, Oracle),
rediseñado con el sistema visual de "Auditoría de Preinscripciones" (preinscripcion-auditoria.neuquen.edu.ar).
Sin backend: todo opera sobre datos mock en memoria (`src/data/mockTitulos.js`). Los datos son inventados.

## Ejecutar

    npm install
    npm run dev        # http://localhost:5173

## Estructura

- `src/components/Layout.jsx`: header (barra institucional con logos + barra verde con título y usuario). Sin footer.
- `src/pages/HWWTitulos.jsx`: resumen con cantidades por estado, filtros y grilla.
- `src/styles.css`: tokens y estilos (tipografía Manrope, colores y radios de la pantalla de referencia).
- `public/brand/`: logos SIUnEd, Provincia del Neuquén y Gobierno del Neuquén, tomados de la pantalla de referencia.

## Qué conserva del objeto GeneXus original

- Filtros: los mismos que las Conditions (Serie, Estado, Escuela por nombre o CUE, rango de fecha de envío, Director,
  Último operador, DNI, Tiene adjuntos, Apellido y nombres). Se aplican al cambiar, como `AUTO_REFRESH = VARS_CHANGE`.
- Estados: Pendientes (FIRMADO), Verificados, Legalizados (APROBADO) y Rechazados, con el mismo mapeo que `&EtapaBuscar`.
- Acciones por fila según `Grid1.Load`: verificar/aprobar y rechazar solo donde el original muestra el link.
- Orden inicial por fecha de envío (`Order(TituloFechaPrim)`), 10 filas por página.

## Cambios respecto del original

- Se quitaron los botones "Verificar" (HVerificaTitulos) y "Update fechas" (PUpdateFecha).
- Las tarjetas de cantidades por estado reemplazan al radio button de Estado (también hay un combo en los filtros).
- El paginado calcula bien la cantidad de páginas; el original usa `(&Registros / 10) + 1`, que suma una de más
  cuando el total es múltiplo de 10.
- Excel descarga un CSV con las filas filtradas.
- Los links a otros objetos (HTTitulo, HViewCursado, HImprimirAnalitico, HAnularTitulo) muestran un aviso.

## Agregados (diciembre 2026)

- **Períodos visualizados**: sobre los indicadores por estado se indica qué series (períodos) incluye la selección actual.
- **Filtro de serie** como lista desplegable con las series existentes (antes era texto libre y filtraba mientras se tipeaba el año a medias).
- **Ver analítico**: abre un certificado analítico genérico con el formato del real (encabezado, tabla por año, promedio, normas, egreso, firma), con datos inventados y marca "MODELO SIN VALIDEZ". Se puede imprimir.
- **Estadísticas por usuario** (`#/estadisticas`, botón en la tarjeta de resumen): cuántos títulos firmó, verificó, legalizó y rechazó cada usuario, con filtros por serie, rol, usuario y rango de fechas, y exportación a CSV. Refleja también lo que se verifica o rechaza en la grilla del prototipo.
- **Historial de firmas** como línea de tiempo vertical (paso, fecha y hora, firmante y cargo, detalle o motivo de rechazo), con la misma información que HWWTitulosHistorial.
- **Chequear datos para Nación** (botón en la grilla): revisa todo lo que PTituloToJson arma en el JSON que se envía a Nación (firmante, escuela, alumno con lugar y provincia de nacimiento, egreso, libro y folio, normas, calificaciones de todas las materias, promedio) y las validaciones explícitas de SIUnEd: apellido y nombre del firmante (PTituloToJson), CUIT del firmante y documentación cargada (HAprobarTitulo). Distingue lo que bloquea la aprobación en SIUnEd de lo que GeneXus no valida y viajaría vacío. El analítico marca los mismos faltantes.
- **Modificar título**: replica HTTitulo → TTitulo en modo Update. Serie, número, escuela, ID de alumno y motivo de rechazo son de solo lectura (noaccept / ReadOnly); se editan apellido y nombre, documento y la grilla de documentación (alta, baja con marcado en rojo y tachado, descripción obligatoria). El plan queda oculto como en el Event Start.
- **Filtro de escuela**: busca por nombre (contiene) o por CUE parcial (empieza con), también con anexo: `5809`, `5809003`, `5809003-04`.
- **Datos de ejemplo con faltantes**: solo 8 títulos tienen un dato faltante cada uno (apellido o nombre del firmante, CUIT inválido, sin adjuntos, notas sin cargar, lugar o provincia de nacimiento, libro y folio), para probar el chequeo.
