import * as XLSX from "xlsx"

export const ROW_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"]
export const COL_LABELS = Array.from({ length: 12 }, (_, i) => `${i + 1}`)

export function createEmptySheet(rows = 8, cols = 12) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => ""))
}

export function detectDirection(layout) {
  const rowUniques = layout.map((row) => new Set(row.filter((v) => v !== "" && v != null)).size)
  const colUniques = layout[0]?.map((_, colIndex) => new Set(layout.map((row) => row[colIndex]).filter((v) => v !== "" && v != null)).size) || []

  const rowMean = rowUniques.reduce((sum, n) => sum + n, 0) / (rowUniques.length || 1)
  const colMean = colUniques.reduce((sum, n) => sum + n, 0) / (colUniques.length || 1)

  return colMean < rowMean ? "column" : "row"
}

function uniqueName(name, existing) {
  const base = String(name ?? "").trim()
  if (!base) return null

  let candidate = base
  let suffix = 1
  while (existing[candidate]) {
    suffix += 1
    candidate = `${base} (${suffix})`
  }

  return candidate
}

function pairedNumeric(xValues = [], yValues = []) {
  const points = []
  const length = Math.min(xValues.length, yValues.length)

  for (let i = 0; i < length; i += 1) {
    const x = Number(xValues[i])
    const y = Number(yValues[i])
    if (Number.isFinite(x) && Number.isFinite(y) && x > 0) {
      points.push([x, y])
    }
  }

  return {
    x: points.map(([x]) => x),
    y: points.map(([, y]) => y)
  }
}

export function extractCurves(layout, conc, od, mode = "column") {
  const curves = {}

  if (mode === "row") {
    for (let row = 0; row < layout.length; row += 1) {
      const name = uniqueName(layout[row][0], curves)
      if (!name) continue

      const x = conc[row]
      const y = od[row]
      if (!x || !y) continue

      const { x: xVals, y: yVals } = pairedNumeric(x, y)

      if (xVals.length >= 4) {
        curves[name] = { x: xVals, y: yVals }
      }
    }
  } else {
    for (let col = 0; col < (layout[0]?.length || 0); col += 1) {
      const name = uniqueName(layout[0][col], curves)
      if (!name) continue

      const x = layout.map((row) => conc[row]?.[col])
      const y = layout.map((row) => od[row]?.[col])
      const { x: xVals, y: yVals } = pairedNumeric(x, y)

      if (xVals.length >= 4) {
        curves[name] = { x: xVals, y: yVals }
      }
    }
  }

  return curves
}

function buildSheetData(data) {
  const header = ["", ...COL_LABELS]
  return [header, ...data.map((row, rowIndex) => [ROW_LABELS[rowIndex], ...row])]
}

export function createWorkbook(tab) {
  const wb = XLSX.utils.book_new()

  const layoutSheet = XLSX.utils.aoa_to_sheet(buildSheetData(tab.layout || createEmptySheet()))
  const concSheet = XLSX.utils.aoa_to_sheet(buildSheetData(tab.conc || createEmptySheet()))
  const odSheet = XLSX.utils.aoa_to_sheet(buildSheetData(tab.od || createEmptySheet()))

  XLSX.utils.book_append_sheet(wb, layoutSheet, "Layout")
  XLSX.utils.book_append_sheet(wb, concSheet, "Conc")
  XLSX.utils.book_append_sheet(wb, odSheet, "OD")

  const summary = [
    ["Curve", "IC50", "R2", "RMSE", "AIC"],
    ...Object.entries(tab.fits || {}).map(([name, fit]) => [
      name,
      fit.ic50,
      fit.r2,
      fit.rmse,
      fit.aic
    ])
  ]
  const summarySheet = XLSX.utils.aoa_to_sheet(summary)
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary")

  return wb
}
