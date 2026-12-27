import { useState } from "react"
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Checkbox,
  Typography,
  IconButton,
  Stack,
  Chip,
  Divider,
  Button,
  TextField,
} from "@mui/material"
import { ChevronDown, ArrowUp, ArrowDown, Trash2, Pencil, Check, X } from "lucide-react"

export default function CurveSelector({
  tab,
  onToggle,
  onMove,
  onRemove,
  onReset,
  onRefit,
  onParamChange,
  onPointChange,
  onRename,
  onSelectAll,
  onDeselectAll,
}) {

  const order = tab.curveOrder || Object.keys(tab.curves || {})
  const selectedCurves = tab.selectedCurves || []
  const [editingName, setEditingName] = useState(null)
  const [editValue, setEditValue] = useState("")

  return (
    <div className="space-y-2 p-2">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-lg font-semibold">Samples</div>
          <div className="text-sm text-slate-500">折叠查看参数，支持顺序调整与快速 refit</div>
        </div>
        <div className="flex items-center gap-1">
          <button
            className="px-2 py-0.5 text-xs rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
            onClick={onSelectAll}
          >
            All
          </button>
          <button
            className="px-2 py-0.5 text-xs rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
            onClick={onDeselectAll}
          >
            None
          </button>
          <Chip label={`${selectedCurves.length}/${order.length}`} size="small" />
        </div>
      </div>

      {order.map((name, index) => {
        const fit = tab.fits?.[name] || {}
        const visible = selectedCurves.includes(name)

        return (
          <Accordion key={name} disableGutters className="rounded-lg border">
            <AccordionSummary
              expandIcon={<ChevronDown />}
              className="bg-slate-50"
            >
              <Box className="flex items-center gap-2 w-full">
                <Checkbox
                  checked={visible}
                  onClick={(e) => { e.stopPropagation(); onToggle(name) }}
                  onFocus={(e) => e.stopPropagation()}
                />

                <div className="flex-1 min-w-0">
                  {editingName === name ? (
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      <TextField
                        size="small"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            const trimmed = editValue.trim()
                            if (trimmed && trimmed !== name) {
                              onRename(name, trimmed)
                            }
                            setEditingName(null)
                          } else if (e.key === 'Escape') {
                            setEditingName(null)
                          }
                        }}
                        autoFocus
                        sx={{ minWidth: 120 }}
                      />
                      <IconButton size="small" onClick={() => {
                        const trimmed = editValue.trim()
                        if (trimmed && trimmed !== name) onRename(name, trimmed)
                        setEditingName(null)
                      }}>
                        <Check size={14} />
                      </IconButton>
                      <IconButton size="small" onClick={() => setEditingName(null)}>
                        <X size={14} />
                      </IconButton>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-1">
                        <Typography fontWeight={700}>{name}</Typography>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingName(name)
                            setEditValue(name)
                          }}
                          sx={{ opacity: 0.5, '&:hover': { opacity: 1 } }}
                        >
                          <Pencil size={12} />
                        </IconButton>
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        IC50 {Number(fit.ic50).toFixed(4)} · R² {fit.r2?.toFixed?.(4) ?? '-'}
                      </div>
                    </>
                  )}
                </div>

                <Stack direction="row" spacing={0.5} className="!mr-2">
                  <IconButton size="small" onClick={(e) => { e.stopPropagation(); onMove(name, 'up') }}>
                    <ArrowUp size={16} />
                  </IconButton>
                  <IconButton size="small" onClick={(e) => { e.stopPropagation(); onMove(name, 'down') }}>
                    <ArrowDown size={16} />
                  </IconButton>
                </Stack>
              </Box>
            </AccordionSummary>

            <AccordionDetails>
              <Stack spacing={2}>
                <div className="flex flex-wrap gap-2 items-center">
                  <Button size="small" variant="outlined" onClick={() => onRefit(name)}>
                    Refit
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => onReset(name)}>
                    Reset
                  </Button>
                  <Button size="small" color="error" variant="outlined" onClick={() => onRemove(name)}>
                    Remove
                  </Button>
                  <Chip label={`Visible: ${visible ? 'Yes' : 'No'}`} size="small" />
                </div>

                <Divider />

                <Typography className="text-sm font-medium">Parameter controls</Typography>
                {tab.params?.[name] ? (
                  <Box>
                    {['A', 'B', 'C', 'D'].map((key) => (
                      <div key={key} className="mb-4">
                        <div className="text-xs text-slate-500">{key}: {Number(tab.params[name][key]).toFixed(4)}</div>
                        <input
                          type="number"
                          value={tab.params[name][key]}
                          onChange={(e) => onParamChange(name, key, parseFloat(e.target.value) || 0)}
                          className="w-full border rounded px-2 py-1"
                        />
                      </div>
                    ))}
                  </Box>
                ) : (
                  <Typography className="text-xs text-slate-500">当前样品还没有初始化参数</Typography>
                )}

                <Divider />

                <Typography className="text-sm font-medium">数据点</Typography>
                <div className="space-y-2">
                  {tab.curves?.[name]?.x?.map((xPoint, i) => (
                    <div key={i} className="grid grid-cols-2 gap-2 items-center">
                      <input
                        type="number"
                        value={xPoint}
                        onChange={(e) => onPointChange?.(name, 'x', i, e.target.value)}
                        className="w-full border rounded px-2 py-1"
                      />
                      <input
                        type="number"
                        value={tab.curves[name].y?.[i] ?? ''}
                        onChange={(e) => onPointChange?.(name, 'y', i, e.target.value)}
                        className="w-full border rounded px-2 py-1"
                      />
                    </div>
                  ))}
                </div>
              </Stack>
            </AccordionDetails>
          </Accordion>
        )
      })}
    </div>
  )
}
