/**
 * Utilitas ekspor data dashboard ke format Excel (.xlsx)
 */

function sanitizeFilenamePart(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function calculateColumnWidths(rows, headers, minWidth = 6, maxWidth = 45) {
  return headers.map((header) => {
    let maxLen = String(header).length
    for (const row of rows) {
      const val = row[header]
      const len = val !== undefined && val !== null ? String(val).length : 0
      if (len > maxLen) maxLen = len
    }
    const width = Math.min(maxWidth, Math.max(minWidth, maxLen + 3))
    return { wch: width }
  })
}

function formatLocalDateForFilename(date = new Date()) {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function formatLocalDateTime(date = new Date()) {
  const datePart = formatLocalDateForFilename(date)
  const hh = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `${datePart} ${hh}:${min}`
}

/**
 * Mengekspor daftar status penayangan dari modal ke file Excel (.xlsx).
 * Mengembalikan objek berisi workbook, nama file, dan jumlah baris yang diekspor.
 */
export async function exportStatusPenayanganToExcel({
  rows = [],
  summary = {},
  scopeLabel = 'Nasional',
  filterTabLabel = 'Semua',
  searchQuery = '',
  writeToFile = true
} = {}) {
  const XLSX = await import('xlsx')

  const headers = [
    'No',
    'Kabupaten / Kota',
    'Nama BM',
    'Provinsi',
    'Kode BO',
    'Nama BO',
    'Area Manager (AM)',
    'Status Penayangan',
    'Terakhir Diupdate'
  ]

  const dataRows = rows.map((item, index) => ({
    'No': index + 1,
    'Kabupaten / Kota': item.kabupaten || '-',
    'Nama BM': item.namaBm && item.namaBm !== '-' ? item.namaBm : '-',
    'Provinsi': item.provinsi || '-',
    'Kode BO': item.kodeBo || '-',
    'Nama BO': item.namaBo || '-',
    'Area Manager (AM)': item.am || '-',
    'Status Penayangan': item.statusPenayanganMeta?.label || item.statusPenayangan || '-',
    'Terakhir Diupdate': item.penayanganTerakhirDiupdate || '-'
  }))

  // Sheet 1: Data Status Penayangan
  const dataSheet = XLSX.utils.json_to_sheet(dataRows, { header: headers })
  dataSheet['!cols'] = calculateColumnWidths(dataRows, headers)

  // Sheet 2: Ringkasan
  const totalScope = Number(summary.total ?? rows.length) || 0
  const countTayang = Number(summary.tayang ?? 0)
  const countProses = Number(summary.proses ?? 0)
  const countBelum = Number(summary.belum ?? 0)
  const calcPct = (count) => (totalScope > 0 ? `${Math.round((count / totalScope) * 100)}%` : '0%')

  const now = new Date()
  const summaryAoa = [
    ['Rekapitulasi Status Penayangan Wilayah', ''],
    ['', ''],
    ['Informasi Ekspor', 'Keterangan'],
    ['Wilayah / Hak Akses', scopeLabel],
    ['Tab Status Aktif', filterTabLabel],
    ['Kata Kunci Pencarian', searchQuery?.trim() ? searchQuery.trim() : '-'],
    ['Jumlah Baris Diekspor', dataRows.length],
    ['Waktu Ekspor', formatLocalDateTime(now)],
    ['', ''],
    ['Ringkasan Status (Total Terdata)', 'Jumlah', 'Persentase'],
    ['Sudah Tayang', countTayang, calcPct(countTayang)],
    ['Proses', countProses, calcPct(countProses)],
    ['Belum Tayang', countBelum, calcPct(countBelum)],
    ['Total Wilayah Terdata', totalScope, '100%']
  ]

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryAoa)
  summarySheet['!cols'] = [{ wch: 32 }, { wch: 28 }, { wch: 14 }]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Status Penayangan')
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan')

  const safeScope = sanitizeFilenamePart(scopeLabel) || 'Nasional'
  const safeTab = sanitizeFilenamePart(filterTabLabel) || 'Semua'
  const dateStr = formatLocalDateForFilename(now)
  const filename = `Status_Penayangan_${safeScope}_${safeTab}_${dateStr}.xlsx`

  if (writeToFile) {
    XLSX.writeFile(workbook, filename)
  }

  return {
    workbook,
    filename,
    rowCount: dataRows.length
  }
}
