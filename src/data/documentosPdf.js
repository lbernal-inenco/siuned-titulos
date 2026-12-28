// Descarga del título y del analítico en PDF al legalizar. Son dos archivos: uno con el título y otro con el analítico;
// en el envío en lote, cada archivo reúne todos los títulos enviados (una hoja o más por alumno).
// El diseño del título es genérico: el real sale de titulo.jasper / tituloESO.jasper (PTituloToPdf2017), que no
// forman parte del export de la KB. Todos llevan la marca "MODELO SIN VALIDEZ".
// jsPDF se carga recién al descargar, igual que en las estadísticas por escuela.
import { analiticoDe, notaEnLetras, promedioEnLetras } from './mockTitulos.js'

const o = (v) => (v === '' || v == null || v === 0 ? '[sin dato]' : String(v))
const nacidoEn = (a) => o([a.lugarNacimiento, a.provinciaNacimiento, a.paisNacimiento !== 'ARGENTINA' ? a.paisNacimiento : ''].filter(Boolean).join(', '))

function marca(doc, cx, cy, tam) {
  doc.saveGraphicsState()
  doc.setGState(new doc.GState({ opacity: 0.13 }))
  doc.setFont('helvetica', 'bold').setFontSize(tam).setTextColor(185, 28, 28)
  // Con angle, jsPDF no centra el texto: se calcula el origen a mano
  const ang = (30 * Math.PI) / 180
  const w = doc.getTextWidth('MODELO SIN VALIDEZ')
  doc.text('MODELO SIN VALIDEZ', cx - (w / 2) * Math.cos(ang), cy + (w / 2) * Math.sin(ang), { angle: 30 })
  doc.restoreGraphicsState()
  doc.setTextColor(0)
}

function hojaTitulo(doc, row) {
  const a = analiticoDe(row)
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const c = W / 2
  const centrado = (txt, y, tam, estilo = 'normal') => {
    doc.setFont('times', estilo).setFontSize(tam)
    const lineas = doc.splitTextToSize(txt, W - 60)
    doc.text(lineas, c, y, { align: 'center' })
    return y + lineas.length * tam * 0.42
  }

  doc.setDrawColor(43, 62, 76).setLineWidth(1).rect(10, 10, W - 20, H - 20)
  doc.setLineWidth(0.3).rect(13, 13, W - 26, H - 26)

  centrado('PROVINCIA DEL NEUQUÉN', 28, 14, 'bold')
  centrado('Consejo Provincial de Educación', 35, 12)
  let y = centrado(a.escuelaNombre, 47, 15, 'bold')
  centrado(`C.U.E. N° ${a.cue}`, y + 1, 10)
  y = centrado(`Por cuanto ${a.alumno}, DNI N° ${a.documento}, nacido/a en ${nacidoEn(a)} el ${a.nacimiento.dia} de ${a.nacimiento.mes} de ${a.nacimiento.anio}, ha cumplido con los requisitos del plan de estudios, se le otorga el título de`, 72, 13)
  y = centrado(o(a.titulo), y + 10, 24, 'bold')
  centrado(`que se corresponde con ${a.corresponde}`, y, 12)

  doc.setFont('times', 'normal').setFontSize(10)
  doc.text(
    [
      `Fecha de egreso: ${a.egreso.dia} de ${a.egreso.mes} de ${a.egreso.anio}    Libro Matriz N°: ${o(a.libro)}    Folio N°: ${o(a.folio)}`,
      `Norma jurisdiccional: ${o(a.norma)}    Validez nacional: ${o(a.validez)}`,
      `Otorgado en ${a.localidad}, Provincia del Neuquén, República Argentina, el ${a.otorgado.dia} de ${a.otorgado.mes} de ${a.otorgado.anio}.`,
    ],
    24,
    138,
    { lineHeightFactor: 1.6 },
  )

  doc.setLineWidth(0.2).line(W - 104, 176, W - 28, 176)
  doc.text([`${o(row.firmaApe)}, ${o(row.firmaNom)}`, o(row.firmaCargo), `CUIT ${o(row.firmaCuit)}`], W - 66, 181, { align: 'center' })
  doc.text([`Título N° ${row.tituloSerie}-${row.tituloNumero}`, `Serie del analítico: ${o(row.tituloAnaliticoSerie)}`], 24, 181)
  marca(doc, c, H / 2, 64)
}

function hojaAnalitico(doc, autoTable, row) {
  const a = analiticoDe(row)
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 14
  const primera = doc.getNumberOfPages()

  doc.setFont('times', 'bold').setFontSize(11)
  doc.text(['Ley Orgánica de Educación de la Provincia del Neuquén N°2945', 'Consejo Provincial de Educación', 'Dirección Provincial de Educación (ejemplo)'], W / 2, 14, { align: 'center' })
  doc.setFontSize(9)
  const intro = doc.splitTextToSize(
    `La autoridad del establecimiento educativo ${a.escuela} C.U.E. N° ${a.cue} ubicado en ${a.domicilio} de la localidad ${o(a.localidad)} Provincia del NEUQUÉN certifica que ${a.alumno} nacido/a en ${nacidoEn(a)} el día ${a.nacimiento.dia} del mes de ${a.nacimiento.mes} del año ${a.nacimiento.anio} Tipo de Documento DNI N° ${a.documento} acreditó las asignaturas que con sus respectivas calificaciones a continuación se expresan:`,
    W - 2 * M,
  )
  doc.text(intro, M, 32)
  let y = 32 + intro.length * 3.8

  for (const anio of a.anios) {
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M, top: M, bottom: M },
      pageBreak: 'avoid',
      theme: 'grid',
      head: [
        [{ content: anio.titulo, colSpan: 6 }],
        ['ASIGNATURA', 'CALIFICACIÓN', 'CONDICIÓN', 'MES', 'AÑO', 'ESTABLECIMIENTO'],
      ],
      body: anio.materias.map((m) => [m.nombre, m.nota == null ? '[sin dato]' : notaEnLetras(m.nota), m.condicion, m.mes, m.anio, m.establecimiento]),
      styles: { font: 'times', fontSize: 7.5, cellPadding: { vertical: 0.2, horizontal: 1.5 }, halign: 'center', textColor: 0, lineColor: 0, lineWidth: 0.1, fillColor: false },
      headStyles: { fontStyle: 'bold', fillColor: false, textColor: 0 },
      columnStyles: { 0: { halign: 'left', cellWidth: 62 } },
    })
    y = doc.lastAutoTable.finalY + 1.5
  }

  const pie = [
    `PROMEDIO GENERAL: ${promedioEnLetras(a.promedio)}`,
    'Observaciones: -',
    `El/la alumno/a ${a.alumno} con tipo de documento DNI N° ${a.documento} obtuvo el Título de ${o(a.titulo)}, que se corresponde con ${a.corresponde}.`,
    `NORMA JURISDICCIONAL DE APROB. PLAN DE ESTUDIOS: ${o(a.norma)}`,
    `VALIDEZ NACIONAL otorgada por: ${o(a.validez)}.`,
    `Fecha de egreso: ${a.egreso.dia} de ${a.egreso.mes} de ${a.egreso.anio}.    Libro Matriz N°: ${o(a.libro)}  Folio N°: ${o(a.folio)}`,
    `Otorgado en la localidad ${a.localidad} de la Provincia del NEUQUÉN, República Argentina, el día ${a.otorgado.dia} del mes de ${a.otorgado.mes} del año ${a.otorgado.anio}.`,
  ]
  doc.setFont('times', 'bold').setFontSize(8.5)
  const lineas = pie.flatMap((p) => doc.splitTextToSize(p, W - 2 * M))
  const alto = lineas.length * 4.1 + 28
  if (y + 4 + alto > H - 8) {
    doc.addPage()
    y = M
  }
  doc.text(lineas, M, y + 4, { lineHeightFactor: 1.35 })
  doc.text([a.director, 'DIRECTOR/A', a.escuela], M + 8, y + 4 + lineas.length * 4.1 + 16)
  for (let p = primera; p <= doc.getNumberOfPages(); p++) {
    doc.setPage(p)
    marca(doc, W / 2, H / 2, 50)
  }
}

// Un solo PDF con el título y, a continuación, el analítico, para revisarlo en pantalla antes de enviar a Nación
export async function vistaPreviaPdf(row) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  doc.setProperties({ title: `Título ${row.tituloSerie}-${row.tituloNumero}` })
  hojaTitulo(doc, { ...row, tituloAnaliticoSerie: row.tituloAnaliticoSerie || 'se asigna al enviar' })
  doc.addPage('a4', 'portrait')
  hojaAnalitico(doc, autoTable, row)
  return doc.output('blob')
}

// Descarga dos archivos: título(s) y analítico(s). Con un solo título llevan su serie y número en el nombre.
export async function descargarTituloYAnalitico(rows) {
  if (rows.length === 0) return
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const titulos = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const analiticos = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  rows.forEach((row, i) => {
    if (i > 0) {
      titulos.addPage()
      analiticos.addPage()
    }
    hojaTitulo(titulos, row)
    hojaAnalitico(analiticos, autoTable, row)
  })
  const d = new Date()
  const dos = (n) => String(n).padStart(2, '0')
  const lote = `lote_${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}_${dos(d.getHours())}${dos(d.getMinutes())}`
  const id = `${rows[0].tituloSerie}-${rows[0].tituloNumero}`
  titulos.save(rows.length === 1 ? `Titulo_${id}.pdf` : `Titulos_${lote}.pdf`)
  // Pausa breve: algunos navegadores descartan la segunda descarga si se dispara en el mismo instante
  await new Promise((r) => setTimeout(r, 300))
  analiticos.save(rows.length === 1 ? `Analitico_${id}.pdf` : `Analiticos_${lote}.pdf`)
}
