import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'

/**
 * Export data as PDF report
 */
export function exportPDF({ title, subtitle, columns, data, fileName = 'report' }) {
  const doc = new jsPDF()

  // Header
  doc.setFontSize(18)
  doc.setTextColor(26, 45, 90)
  doc.text(title, 14, 20)

  if (subtitle) {
    doc.setFontSize(11)
    doc.setTextColor(100)
    doc.text(subtitle, 14, 28)
  }

  // Date
  doc.setFontSize(9)
  doc.setTextColor(150)
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 35)

  // Table
  autoTable(doc, {
    startY: 40,
    head: [columns.map(c => c.header)],
    body: data.map(row => columns.map(c => String(row[c.key] ?? ''))),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [26, 45, 90], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 14, right: 14 },
  })

  // Footer
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`APO Platform — HSSE Risk Management | Page ${i}/${pageCount}`, 14, doc.internal.pageSize.height - 10)
  }

  doc.save(`${fileName}.pdf`)
}

/**
 * Export data as Excel file
 */
export function exportExcel({ title, columns, data, fileName = 'report' }) {
  const wsData = [
    [title],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    columns.map(c => c.header),
    ...data.map(row => columns.map(c => row[c.key] ?? ''))
  ]

  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Set column widths
  ws['!cols'] = columns.map(() => ({ wch: 20 }))

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Report')

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  saveAs(blob, `${fileName}.xlsx`)
}
