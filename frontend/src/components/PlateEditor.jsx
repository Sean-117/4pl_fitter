import { useState } from "react"
import { Button, Typography } from "@mui/material"
import { ROW_LABELS, COL_LABELS } from "../utils/plateUtils"

export default function PlateEditor({ layout = [], conc = [], od = [], direction, onChange, onDirectionChange, onFitSheet }) {
  const [sheet, setSheet] = useState("layout")
  const sheets = { layout, conc, od }
  const currentSheet = sheets[sheet] || []

  const handleValueChange = (row, col, value) => {
    onChange?.(sheet, row, col, value)
  }

  return (
    <div className="p-3 space-y-3">
      <div className="flex flex-wrap gap-2">
        {['layout', 'conc', 'od'].map((name) => (
          <Button
            key={name}
            size="small"
            variant={sheet === name ? 'contained' : 'outlined'}
            onClick={() => setSheet(name)}
          >
            {name.toUpperCase()}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Typography variant="body2" className="font-medium">Direction:</Typography>
        <Button
          size="small"
          variant={direction === 'row' ? 'contained' : 'outlined'}
          onClick={() => onDirectionChange?.('row')}
        >
          Row
        </Button>
        <Button
          size="small"
          variant={direction === 'column' ? 'contained' : 'outlined'}
          onClick={() => onDirectionChange?.('column')}
        >
          Column
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={onFitSheet}
        >
          Fit from Plate
        </Button>
      </div>

      <div className="overflow-auto border rounded bg-white">
        <table className="border-collapse table-fixed min-w-[900px]">
          <colgroup>
            <col className="w-10" />
            {COL_LABELS.map((col) => (
              <col key={col} className="w-[70px]" />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="sticky left-0 z-20 p-2 border bg-slate-100"></th>
              {COL_LABELS.map((col) => (
                <th key={col} className="sticky top-0 z-10 p-2 border bg-slate-100 text-center text-xs">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROW_LABELS.map((rowLabel, rowIndex) => (
              <tr key={rowLabel}>
                <td className="sticky left-0 z-10 p-2 border bg-slate-100 text-xs font-semibold text-center">{rowLabel}</td>
                {COL_LABELS.map((colLabel, colIndex) => (
                  <td key={colLabel} className="p-1 border">
                    <input
                      value={currentSheet?.[rowIndex]?.[colIndex] ?? ""}
                      onChange={(e) => handleValueChange(rowIndex, colIndex, e.target.value)}
                      className="h-8 w-full min-w-0 border rounded px-2 py-1 text-xs font-mono"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
