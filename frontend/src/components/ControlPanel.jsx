import { Card, Slider, TextField, Button } from "@mui/material"

function fmt(v) {
  if (v === undefined || v === null || Number.isNaN(v)) return "-"
  if (Math.abs(v) >= 1e4 || Math.abs(v) < 1e-3) return v.toExponential(3)
  return Number(v).toFixed(3)
}

export default function ControlPanel({ name, params, data, onChange, onRefit }) {

  if (!params) return null

  const ys = (data?.y || []).filter(v => v != null)
  const xs = (data?.x || []).filter(v => v > 0)

  const yMin = ys.length ? Math.min(...ys) : 0
  const yMax = ys.length ? Math.max(...ys) : 1

  const cMin = xs.length ? Math.max(1e-9, Math.min(...xs)) : 1e-3
  const cMax = xs.length ? Math.max(...xs) : Math.max(1, cMin)

  const entries = ["A", "B", "C", "D"]

  return (
    <Card className="p-3 m-2 shadow-md">
      <div className="font-bold mb-2">{name}</div>

      {entries.map((k) => {

        if (k === "C") {
          // log slider for C (IC50)
          const logMin = Math.log10(cMin * 0.1)
          const logMax = Math.log10(cMax * 10)
          const curLog = Math.log10(Math.max(1e-12, params[k]))

          return (
            <div key={k} className="mb-3">
              <div className="text-xs">{k} (IC50): {fmt(params[k])}</div>
              <Slider
                value={curLog}
                min={logMin}
                max={logMax}
                step={0.01}
                onChange={(_, v) => onChange(k, Math.pow(10, v))}
              />
              <TextField
                size="small"
                fullWidth
                value={params[k]}
                onChange={(e) => onChange(k, parseFloat(e.target.value) || 0)}
              />
            </div>
          )
        }

        if (k === "B") {
          return (
            <div key={k} className="mb-3">
              <div className="text-xs">{k} (Hill slope): {fmt(params[k])}</div>
              <Slider
                value={params[k]}
                min={-5}
                max={5}
                step={0.01}
                onChange={(_, v) => onChange(k, v)}
              />
              <TextField
                size="small"
                fullWidth
                value={params[k]}
                onChange={(e) => onChange(k, parseFloat(e.target.value) || 0)}
              />
            </div>
          )
        }

        // A and D (top/bottom)
        const rangePad = Math.max(1e-6, (yMax - yMin) * 0.2)
        const minVal = yMin - rangePad
        const maxVal = yMax + rangePad

        return (
          <div key={k} className="mb-3">
            <div className="text-xs">{k}: {fmt(params[k])}</div>
            <Slider
              value={params[k]}
              min={minVal}
              max={maxVal}
              step={(maxVal - minVal) / 1000}
              onChange={(_, v) => onChange(k, v)}
            />
            <TextField
              size="small"
              fullWidth
              value={params[k]}
              onChange={(e) => onChange(k, parseFloat(e.target.value) || 0)}
            />
          </div>
        )
      })}

      <div className="flex gap-2 mt-2">
        <Button size="small" variant="outlined" onClick={() => onRefit && onRefit()}>
          Refit
        </Button>
      </div>

    </Card>
  )
}