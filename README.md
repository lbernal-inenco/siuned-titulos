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
- Orden fijo por fecha de envío (sin ordenamiento por columna), 10 filas por página. El original ordena ascendente (`Order(TituloFechaPrim)`); acá va el más reciente primero.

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

## Cambios pedidos en la reunión (diciembre 2026)

- **Analítico parcial**: el analítico tiene un selector Completo / Parcial; el parcial se ve e imprime sin el renglón de PROMEDIO GENERAL.
- **Orden por fecha de envío**: clic en el encabezado "Fecha envío" alterna entre más reciente primero (por defecto) y más antiguo primero.
- **Filtro por tipo de fecha**: "Filtrar por fecha de" (Envío o Último movimiento) con Desde / Hasta. Las fechas de cada estado (verificación, legalización, rechazo, anulación) se quitaron a pedido.
- **Enviar a legalizar en lote**: casilla por título verificado (y en el encabezado, para los de la página), opción para marcar todos los verificados del filtro y botón "Enviar a legalizar (N)" (desde el 28/12/2026 parte de "Listo para enviar", ver abajo); la selección se vacía al cambiar un filtro.
- **Estadísticas por escuela** (`#/estadisticas-escuelas`, pestaña junto a "Por usuario" y botón en la tarjeta de resumen): títulos de cada escuela (CUE + anexo) por estado actual, total, % legalizado, demora promedio entre envío y legalización, urgentes en trámite y último movimiento, con fila de totales. Filtros por serie, escuela (nombre o CUE) y fecha de envío o de último movimiento. Exporta a Excel (CSV) y a **PDF** (A4 apaisado, con filtros aplicados, totales y numeración de páginas; usa `jspdf` + `jspdf-autotable`, que se cargan recién al exportar).
- **Urgentes**: marca por título (ícono de bandera en Acciones) con un máximo de 5 por escuela (CUE + anexo). Solo aplica a títulos en trámite (pendientes o verificados): al legalizar, rechazar o anular se quita la marca. Filtro "Urgentes" y chip con la cantidad.
- **Se quitó "Modificar título"** (`EditarTitulo.jsx`, recuperable desde el historial de git).
- **Estado ANULADO**: valor nuevo de `D_TituloStep` (6, propuesto; no existe en la KB). Tarjeta y filtro "Anulados", motivo en la grilla, paso en el historial y columna en estadísticas. La anulación replica `HAnularTitulo` (buscar por serie y número, verificar DNI, observación) desde el botón del encabezado o desde la fila de un título legalizado.
  Hoy `PAnularTitulo` deja el título en RECHAZADO con `TituloAnaliticoCod = '10'`, por eso los anulados se mezclan con los rechazados.

## Listo para enviar, descarga de documentos y escuelas por usuario (28/12/2026)

- **Estado LISTO PARA ENVIAR**: valor nuevo de `D_TituloStep` (7, propuesto; no existe en la KB), entre VERIFICADO y APROBADO (legalizado). Un verificado pasa a este estado (con "Validar y pasar a Listo", sobre los títulos marcados) solo si "Chequear datos para Nación" no encuentra **ningún** problema (ni los que bloquean en SIUnEd ni los que viajarían vacíos en el JSON); si hay problemas, sigue Verificado y se informa cuáles son. Ningún título se legaliza sin pasar ese chequeo. Tiene tarjeta, filtro, paso en el historial y columna en las estadísticas.
- **Enviar a Nación** (`EnviarNacion.jsx`): en los verificados y listos para enviar, un único botón reemplaza a los de aprobar y rechazar. Abre el PDF (título y analítico) con los botones "Enviar" y "Rechazar" debajo. Un verificado sin problemas se legaliza directamente y su historial registra también el paso Listo para enviar; si tiene problemas, se listan y "Enviar" queda deshabilitado. Los pendientes conservan los botones de verificar y rechazar en la grilla. El envío en lote no muestra los PDF.
- **Descarga al legalizar**: al enviar a legalizar se descargan dos PDF, el título y el analítico. En lote también son dos archivos, cada uno con todos los títulos enviados. Los legalizados tienen un botón para volver a descargarlos. El diseño del título es genérico (el real es `titulo.jasper`, que no está en el export) y lleva la marca "MODELO SIN VALIDEZ".
- **Orden del analítico**: dentro de cada año de cursada, las materias van por fecha de aprobación (año y mes) de menor a mayor, en pantalla y en los PDF. Con la misma fecha se respeta el orden del plan; las que no tienen fecha quedan al final.
- **Ingreso** (`src/pages/Login.jsx`): simulado, con los usuarios que ya estaban en los datos más `admin`; la contraseña de todos es `demo`. No es seguridad real: los datos viajan completos al navegador. Los pasos se registran con el nombre del usuario que ingresó.
- **Usuarios y escuelas** (`#/usuarios`, solo administrador): asigna escuelas (CUE + anexo) o "Todas las escuelas" a cada usuario. Cada uno ve solo los títulos y estadísticas de sus escuelas; sin escuelas asignadas no ve ninguno. Se guarda en el navegador (`localStorage`).
  Diferencia con el original: `HWWTitulos` + `PoperadorEscuelas` muestran **todas** las escuelas al operador que no tiene ninguna, y comparan solo por CUE, sin anexo.
- **Directores**: solo consultan (no verifican, legalizan, rechazan, anulan ni marcan urgentes).

## Asistente de títulos (29/12/2026)

`#/asistente`, desde el botón "Asistente de títulos" o "Revisar con el asistente" sobre los verificados marcados. Permite revisar uno o varios títulos antes de emitirlos. No existe en SIUnEd: es una propuesta.

- **Pasos**: Títulos (selección) → Alumno → Cursado → Calificaciones → Plan y título → Escuela y documentación → Confirmación. En cada paso hay que validar título por título ("Los datos coinciden"); no se avanza con títulos sin validar.
- **Controles automáticos** (`src/data/asistente.js`): los mismos de "Chequear datos para Nación", más formato del DNI, un registro de cursado por año, último año del plan (`PcheckOtorgarTitulo`), notas entre 1 y 10, materias aprobadas antes del egreso, cantidad de materias del plan y alumno sin otro título legalizado (`PTieneTituloValidado`). Con un control en falla, el paso no se puede validar.
- **Apartar**: un título con errores se aparta con el motivo y no frena al resto; conserva su estado y se puede reincorporar. Al final se descarga el listado de títulos a corregir (CSV). El asistente no modifica datos.
- **Dos perfiles**:
  - *Dirección de Títulos* (operadores y administrador): toma pendientes y verificados y los deja Listos para enviar. Un pendiente registra también el paso Verificado.
  - *Títulos de escuela* (rol nuevo, usuarios `escuela1` y `escuela2`): toma los títulos CREADOS de sus escuelas y los envía a la dirección para la firma (CREADO → CONFECCIONADO, como `HAprobarTituloEscuela`). En el resto de las pantallas solo consulta.
- **Datos de ejemplo**: 12 títulos CREADOS, 5 con un error distinto cada uno. La grilla y las estadísticas no los muestran, porque arrancan en FIRMADO como el original.
- El avance se conserva al cambiar de pantalla, pero se pierde al recargar o cambiar de usuario.
- **Sin definir**: nota mínima de aprobación (no se controla).
